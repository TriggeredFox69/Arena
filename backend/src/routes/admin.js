/* ==========================================================================
   ARENAX - SUPER ADMIN API
   POST /api/admin/login  { password } -> { token }   (12 h admin session)
   GET  /api/admin/stats  Bearer <admin token>  -> platform-wide numbers
   GET  /api/admin/users?q=&limit=  -> player search

   Password: ADMIN_PASSWORD env var if set, otherwise the built-in one whose
   scrypt hash is below (the plain password is never stored in the repo).
   ========================================================================== */

const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const router = express.Router();
const { supabaseAdmin } = require('../config/supabase');
const { shortUidOf } = require('../utils/userLookup');

const BUILTIN_HASH = 'b22ae242cb834ec6860f0ec967cb12f0:247d2353e7f0708261961f8b016b604507e01f67f5cdacafafadcfd42fcf97a8';
const PKT_OFFSET_MS = 5 * 3600 * 1000; // days are counted in Pakistan time

function checkPassword(pw) {
  pw = String(pw || '');
  if (!pw) return false;
  if (process.env.ADMIN_PASSWORD) {
    const a = Buffer.from(pw), b = Buffer.from(process.env.ADMIN_PASSWORD);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  const [salt, hex] = BUILTIN_HASH.split(':');
  const got = crypto.scryptSync(pw, salt, 32);
  return crypto.timingSafeEqual(got, Buffer.from(hex, 'hex'));
}

const attempts = new Map(); // ip -> { n, until }
router.post('/login', (req, res) => {
  const ip = String(req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim();
  const a = attempts.get(ip) || { n: 0, until: 0 };
  if (a.until > Date.now()) return res.status(429).json({ success: false, error: 'Too many tries. Wait a minute.' });
  if (!checkPassword(req.body && req.body.password)) {
    a.n += 1;
    if (a.n >= 5) { a.until = Date.now() + 60000; a.n = 0; }
    attempts.set(ip, a);
    return res.status(401).json({ success: false, error: 'Wrong password' });
  }
  attempts.delete(ip);
  const token = jwt.sign({ role: 'superadmin' }, process.env.JWT_SECRET, { expiresIn: '12h' });
  return res.json({ success: true, token });
});

function requireAdmin(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
  try {
    const d = jwt.verify(token, process.env.JWT_SECRET);
    if (d && d.role === 'superadmin') return next();
  } catch (_) { /* fall through */ }
  return res.status(401).json({ success: false, error: 'Admin session expired. Log in again.' });
}

// Run a query; a missing table or column just yields null instead of failing the page.
async function safe(fn) {
  try {
    const { data, error, count } = await fn();
    if (error) return null;
    return count !== undefined && count !== null && data === null ? count : (data ?? count ?? null);
  } catch (_) { return null; }
}
const countOf = (table, build) => safe(() => {
  let q = supabaseAdmin.from(table).select('*', { count: 'exact', head: true });
  if (build) q = build(q);
  return q;
});
const sum = (rows, k) => (rows || []).reduce((s, r) => s + (Number(r[k]) || 0), 0);

function pktDayKey(ts) {
  return new Date(Date.parse(ts) + PKT_OFFSET_MS).toISOString().slice(0, 10);
}

router.get('/stats', requireAdmin, async (req, res) => {
  try {
    const now = Date.now();
    const todayStartPkt = new Date(Math.floor((now + PKT_OFFSET_MS) / 86400000) * 86400000 - PKT_OFFSET_MS);
    const since = d => new Date(now - d * 86400000).toISOString();

    let users = await safe(() => supabaseAdmin.from('users')
      .select('id, username, email, balance, escrow_ax, wins, losses, created_at').limit(20000));
    if (!users) users = await safe(() => supabaseAdmin.from('users')
      .select('id, username, email, balance, wins, losses, created_at').limit(20000));
    users = users || [];

    const [matches, orders, trades, disputesOpen, transfers, chatTotal, chat24, friendRows, pool, matches24] = await Promise.all([
      safe(() => supabaseAdmin.from('matches').select('user_id, game_key, wager, pot, status, created_at').gte('created_at', since(30)).limit(20000)),
      safe(() => supabaseAdmin.from('p2p_orders').select('side, status, remaining_ax, price_pkr').limit(20000)),
      safe(() => supabaseAdmin.from('p2p_trades').select('ref, status, amount_ax, total_pkr, maker_username, taker_username, payment_method, created_at').order('created_at', { ascending: false }).limit(20000)),
      countOf('p2p_disputes', q => q.eq('status', 'open')),
      safe(() => supabaseAdmin.from('transfers').select('amount_ax, created_at').limit(20000)),
      countOf('chat_messages'),
      countOf('chat_messages', q => q.gte('created_at', since(1))),
      countOf('friends', q => q.eq('status', 'accepted')),
      safe(() => supabaseAdmin.from('axlite_pool').select('total_supply, farmed, updated_at').limit(1)),
      countOf('matches', q => q.gte('created_at', since(1)))
    ]);
    const matchesAll = await countOf('matches');

    // Signups per day for the last 14 days (Pakistan time).
    const days = [];
    for (let i = 13; i >= 0; i--) days.push(pktDayKey(new Date(now - i * 86400000).toISOString()));
    const perDay = Object.fromEntries(days.map(d => [d, 0]));
    users.forEach(u => { const k = u.created_at && pktDayKey(u.created_at); if (k in perDay) perDay[k]++; });

    const t = trades || [];
    const tradeStatus = {};
    t.forEach(x => { tradeStatus[x.status] = (tradeStatus[x.status] || 0) + 1; });
    const done = t.filter(x => x.status === 'completed' || x.status === 'released');

    const o = orders || [];
    const openAds = o.filter(x => x.status === 'active' || x.status === 'open');

    const games = {};
    (matches || []).forEach(m => {
      const k = m.game_key || 'other';
      const g = games[k] || (games[k] = { matches: 0, wagered: 0 });
      g.matches++; g.wagered += Number(m.wager) || 0;
    });
    const active24 = new Set((matches || []).filter(m => Date.parse(m.created_at) >= now - 86400000).map(m => m.user_id)).size;

    const pub = u => ({
      uid: shortUidOf(u.id), username: u.username, email: u.email || '',
      balance: Number(u.balance) || 0, escrow: Number(u.escrow_ax) || 0,
      games: (Number(u.wins) || 0) + (Number(u.losses) || 0), wins: Number(u.wins) || 0,
      joined: u.created_at
    });

    return res.json({
      success: true,
      generatedAt: new Date().toISOString(),
      users: {
        total: users.length,
        today: users.filter(u => u.created_at && new Date(u.created_at) >= todayStartPkt).length,
        week: users.filter(u => u.created_at && u.created_at >= since(7)).length,
        month: users.filter(u => u.created_at && u.created_at >= since(30)).length,
        active24h: active24,
        signupsByDay: days.map(d => ({ day: d, count: perDay[d] }))
      },
      economy: {
        circulatingAx: sum(users, 'balance'),
        escrowAx: sum(users, 'escrow_ax'),
        holders: users.filter(u => Number(u.balance) > 0).length,
        transfers: (transfers || []).length,
        transferredAx: sum(transfers, 'amount_ax')
      },
      games: {
        matchesTotal: matchesAll,
        matches24h: matches24,
        matches30d: (matches || []).length,
        wagered30d: sum(matches, 'wager'),
        gamesPlayedByPlayers: users.reduce((s, u) => s + (Number(u.wins) || 0) + (Number(u.losses) || 0), 0),
        byGame: Object.entries(games).map(([key, v]) => ({ key, ...v })).sort((a, b) => b.matches - a.matches)
      },
      p2p: {
        ads: o.length,
        openAds: openAds.length,
        openSellAx: sum(openAds.filter(x => x.side === 'sell'), 'remaining_ax'),
        trades: t.length,
        tradesByStatus: tradeStatus,
        completedTrades: done.length,
        volumeAx: sum(done, 'amount_ax'),
        volumePkr: sum(done, 'total_pkr'),
        openDisputes: disputesOpen,
        recentTrades: t.slice(0, 12)
      },
      social: {
        friendships: friendRows == null ? null : Math.round(friendRows / 2),
        chatMessages: chatTotal,
        chat24h: chat24
      },
      airdrop: pool && pool[0] ? pool[0] : null,
      recentUsers: users.slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 25).map(pub),
      topHolders: users.slice().sort((a, b) => (Number(b.balance) || 0) - (Number(a.balance) || 0)).slice(0, 10).map(pub)
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    return res.status(500).json({ success: false, error: 'Failed to load stats' });
  }
});

// GET /api/admin/ledger: recent transfers, trades and disputes for the security check (read-only).
router.get('/ledger', requireAdmin, async (req, res) => {
  try {
    const [transfers, trades, disputes, negative] = await Promise.all([
      safe(() => supabaseAdmin.from('transfers').select('from_user_id, to_user_id, amount_ax, created_at')
        .order('created_at', { ascending: false }).limit(500)),
      safe(() => supabaseAdmin.from('p2p_trades').select('ref, status, amount_ax, price_pkr, total_pkr, payment_method, buyer_id, seller_id, created_at, paid_at, completed_at')
        .order('created_at', { ascending: false }).limit(300)),
      safe(() => supabaseAdmin.from('p2p_disputes').select('trade_id, reporter_id, accused_id, reason, status, created_at')
        .order('created_at', { ascending: false }).limit(50)),
      safe(() => supabaseAdmin.from('users').select('id, balance').lt('balance', 0).limit(100))
    ]);
    const ids = new Set();
    (transfers || []).forEach(t => ids.add(t.from_user_id).add(t.to_user_id));
    (trades || []).forEach(t => ids.add(t.buyer_id).add(t.seller_id));
    (disputes || []).forEach(d => ids.add(d.reporter_id).add(d.accused_id));
    (negative || []).forEach(u => ids.add(u.id));
    const list = [...ids].filter(Boolean), names = new Map();
    for (let i = 0; i < list.length; i += 100) {
      const rows = await safe(() => supabaseAdmin.from('users').select('id, username, created_at').in('id', list.slice(i, i + 100)));
      (rows || []).forEach(u => names.set(u.id, `${u.username} (${shortUidOf(u.id)}, joined ${String(u.created_at || '').slice(0, 10)})`));
    }
    const who = id => names.get(id) || (id ? shortUidOf(id) : 'unknown');
    return res.json({
      success: true,
      generatedAt: new Date().toISOString(),
      missing: Object.entries({ transfers, trades, disputes, negative }).filter(([, v]) => !v).map(([k]) => k),
      transfers: (transfers || []).map(t => ({ from: who(t.from_user_id), to: who(t.to_user_id), amount: Number(t.amount_ax) || 0, at: t.created_at })),
      trades: (trades || []).map(t => ({
        ref: t.ref, status: t.status, buyer: who(t.buyer_id), seller: who(t.seller_id), amount: Number(t.amount_ax) || 0,
        pricePkr: Number(t.price_pkr) || 0, totalPkr: Number(t.total_pkr) || 0, method: t.payment_method, at: t.created_at, paidAt: t.paid_at, completedAt: t.completed_at
      })),
      disputes: (disputes || []).map(d => ({ trade: d.trade_id, reporter: who(d.reporter_id), accused: who(d.accused_id), reason: d.reason, status: d.status, at: d.created_at })),
      negativeBalances: (negative || []).map(u => ({ player: who(u.id), balance: Number(u.balance) || 0 }))
    });
  } catch (err) {
    console.error('Admin ledger error:', err);
    return res.status(500).json({ success: false, error: 'Failed to load the ledger' });
  }
});

// GET /api/admin/diag?uid=AXxxxxxx: what the server holds for one player (read-only).
router.get('/diag', requireAdmin, async (req, res) => {
  const { resolveUser, avatarFor, AVATAR_BUCKET } = require('../utils/userLookup');
  const out = { checks: {} };
  try {
    const probe = await supabaseAdmin.from('friends').select('id, user_id, friend_id, status, created_at').limit(1);
    out.checks.friendsTable = probe.error ? ('ERROR: ' + probe.error.message) : 'ok';
    const b = await supabaseAdmin.storage.getBucket(AVATAR_BUCKET);
    out.checks.avatarBucket = b.error ? ('missing: ' + b.error.message) : 'ok';
    if (req.query.uid) {
      const u = await resolveUser(req.query.uid);
      out.user = u ? { id: u.id, uid: shortUidOf(u.id), username: u.username } : null;
      if (u) {
        const { data, error } = await supabaseAdmin.from('friends').select('user_id, friend_id, status, created_at')
          .or(`user_id.eq.${u.id},friend_id.eq.${u.id}`);
        out.friendRows = error ? ('ERROR: ' + error.message) : (data || []).map(r => ({
          from: shortUidOf(r.user_id), to: shortUidOf(r.friend_id), status: r.status, at: r.created_at
        }));
        out.avatarUrl = await avatarFor(u.id);
      }
      // ?probe=AXyyyy: insert a pending row uid -> probe, report the result, delete it again.
      const other = u && req.query.probe ? await resolveUser(req.query.probe) : null;
      if (u && other) {
        const ins = await supabaseAdmin.from('friends').insert({ user_id: u.id, friend_id: other.id, status: 'pending' }).select('id');
        out.probeInsert = ins.error ? ('ERROR: ' + ins.error.message + ' | ' + (ins.error.details || '') + ' | ' + (ins.error.hint || '') + ' | code ' + ins.error.code) : 'ok';
        if (!ins.error && ins.data && ins.data[0]) await supabaseAdmin.from('friends').delete().eq('id', ins.data[0].id);
      }
    }
    return res.json({ success: true, ...out });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message, ...out });
  }
});

router.get('/users', requireAdmin, async (req, res) => {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    let rows = await safe(() => supabaseAdmin.from('users')
      .select('id, username, email, balance, escrow_ax, wins, losses, created_at')
      .order('created_at', { ascending: false }).limit(20000));
    if (!rows) rows = await safe(() => supabaseAdmin.from('users')
      .select('id, username, email, balance, wins, losses, created_at')
      .order('created_at', { ascending: false }).limit(20000));
    rows = rows || [];
    if (q) rows = rows.filter(u =>
      String(u.username || '').toLowerCase().includes(q) ||
      String(u.email || '').toLowerCase().includes(q) ||
      shortUidOf(u.id).toLowerCase().includes(q));
    const limit = Math.min(500, Number(req.query.limit) || 100);
    return res.json({
      success: true, total: rows.length,
      users: rows.slice(0, limit).map(u => ({
        uid: shortUidOf(u.id), username: u.username, email: u.email || '',
        balance: Number(u.balance) || 0, escrow: Number(u.escrow_ax) || 0,
        games: (Number(u.wins) || 0) + (Number(u.losses) || 0), wins: Number(u.wins) || 0,
        joined: u.created_at
      }))
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Failed to load players' });
  }
});

module.exports = router;
