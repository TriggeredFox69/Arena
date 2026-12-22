'use strict';
/* ==========================================================================
   AXLITE airdrop: miner, cloud mining plans, check-in, missions, invites.
     GET  /api/airdrop/status
     POST /api/airdrop/collect
     POST /api/airdrop/subscribe { plan, key, price }   pays in AX
     POST /api/airdrop/checkin
     POST /api/airdrop/task      { id }
     POST /api/airdrop/invite    { code }
   The server works out every reward. The browser never sends an amount.

   Storage: rewards are rows in axlite_farm_events, written by farm_axlite(),
   which pays each event key once and stops at the 10B supply. Plans and the
   first start of a miner are rows in user_activity, so no new table is needed.
   ========================================================================== */

const express = require('express');
const authMiddleware = require('../middleware/auth');
const { supabaseAdmin } = require('../config/supabase');
const { shortUidOf, resolveUser } = require('../utils/userLookup');
const M = require('../utils/mining');

const router = express.Router();
const TOTAL_SUPPLY = 10_000_000_000;

// Public and read-only: says whether the tables this page needs exist, never what is in them.
router.get('/health', async (req, res) => {
  const probe = async (table, cols) => {
    try { const { error } = await supabaseAdmin.from(table).select(cols).limit(1); return error ? String(error.code || 'error') : 'ok'; } catch (_) { return 'unreachable'; }
  };
  const [pool, events, activity, matches, transactions] = await Promise.all([
    probe('axlite_pool', 'id, total_supply, farmed'), probe('axlite_farm_events', 'id, source, event_key, amount, created_at'),
    probe('user_activity', 'id, details, created_at'), probe('matches', 'mode, result, created_at'), probe('transactions', 'type, created_at')
  ]);
  res.set('Cache-Control', 'no-store');
  res.json({ pool, events, activity, matches, transactions });
});

router.use(authMiddleware);

const fail = (status, message) => Object.assign(new Error(message), { status });
const wrap = fn => async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    return res.json({ success: true, ...(await fn(req)) });
  } catch (e) {
    if (!e.status) console.error('[airdrop' + req.path + ']', e.message || e);
    return res.status(e.status || 503).json({ success: false, message: e.status ? e.message : 'The airdrop is temporarily unavailable. Try again in a minute.' });
  }
};
const must = ({ data, error }) => { if (error) throw error; return data; };

async function eventsOf(userId) {
  const all = [];
  for (let from = 0; from < 50000; from += 1000) {
    const rows = must(await supabaseAdmin.from('axlite_farm_events').select('source, event_key, amount, created_at')
      .eq('user_id', userId).order('id', { ascending: true }).range(from, from + 999)) || [];
    all.push(...rows);
    if (rows.length < 1000) break;
  }
  return all;
}
const activityOf = async (userId, action) => must(await supabaseAdmin.from('user_activity').select('id, details, created_at')
  .eq('user_id', userId).eq('action', action).order('created_at', { ascending: true }).limit(500)) || [];

const poolRowOf = async () => must(await supabaseAdmin.from('axlite_pool').select('total_supply,farmed').eq('id', 1).single());

async function pay(userId, source, key, amount) {
  const pool = must(await supabaseAdmin.rpc('farm_axlite', { p_user_id: userId, p_source: source, p_event_key: key, p_amount: amount }));
  return Number(pool && pool.accepted) || 0;
}

const isMine = e => e.source === 'task' && String(e.event_key).startsWith('mine:');
const at = r => Date.parse(r.created_at);

async function load(userId) {
  const [events, planRows, starts] = await Promise.all([eventsOf(userId), activityOf(userId, 'mining_plan'), activityOf(userId, 'mining_start')]);
  const mined = events.filter(isMine);
  // The first visit switches the free miner on.
  let start = mined.length ? Math.max(...mined.map(at)) : starts.length ? at(starts[0]) : 0;
  if (!start) {
    start = Date.now();
    must(await supabaseAdmin.from('user_activity').insert({ user_id: userId, action: 'mining_start', details: {} }));
  }
  return { events, planRows, periods: M.periodsOf(planRows), start };
}

async function progressOf(userId, events, now) {
  const day = M.dayStart(now), week = M.weekStart(now), since = new Date(week).toISOString();
  const [matches, wins] = await Promise.all([
    supabaseAdmin.from('matches').select('mode, result, created_at').eq('user_id', userId).gte('created_at', since).order('created_at', { ascending: false }).limit(1000),
    supabaseAdmin.from('transactions').select('created_at').eq('user_id', userId).eq('type', 'win').gte('created_at', since).order('created_at', { ascending: false }).limit(1000)
  ]);
  const m = matches.data || [], won = (wins.data || []).concat(m.filter(x => x.mode === 'ai' && x.result === 'WIN'));
  const today = r => at(r) >= day, thisWeek = r => at(r) >= week;
  return {
    play3: m.filter(today).length,
    win1: won.filter(today).length,
    collect1: events.filter(e => isMine(e) && today(e)).length,
    win10: won.length,
    checkin5: events.filter(e => e.source === 'checkin' && thisWeek(e)).length,
    invite1: events.filter(e => e.source === 'referral' && String(e.event_key).startsWith('ref:') && thisWeek(e)).length
  };
}
const taskKey = (t, now) => t.id + ':' + M.dayKey(t.period === 'day' ? now : M.weekStart(now));
const checkinsOf = events => new Set(events.filter(e => e.source === 'checkin').map(e => String(e.event_key).replace('checkin:', '')));

async function statusOf(req) {
  const id = req.userId, now = Date.now();
  const [poolRow, s] = await Promise.all([
    poolRowOf(),
    load(id)
  ]);
  const done = await progressOf(id, s.events, now);
  const totalSupply = Number(poolRow.total_supply || TOTAL_SUPPLY), farmed = Math.min(Number(poolRow.farmed || 0), totalSupply);
  const cur = M.activeAt(s.periods, now), hold = M.accrued(s.start, now, s.periods), { streak, today } = M.streakOf(checkinsOf(s.events), now);
  const keys = new Set(s.events.map(e => e.source + '|' + e.event_key));
  const invites = s.events.filter(e => e.source === 'referral' && String(e.event_key).startsWith('ref:'));
  return {
    now,
    pool: { totalSupply, farmed, remaining: totalSupply - farmed, closed: farmed >= totalSupply, personalFarmed: s.events.reduce((n, e) => n + Number(e.amount || 0), 0) },
    mining: {
      amount: hold.amount, rate: cur ? cur.plan.rate : M.FREE.rate, freeRate: M.FREE.rate,
      start: s.start, fullAt: hold.fullAt, storeHours: hold.storeHours, collectAt: s.start + M.MIN_COLLECT,
      plan: cur ? { id: cur.plan.id, name: cur.plan.name, end: cur.end } : null
    },
    plans: M.PLANS.map(p => {
      const q = M.quote(p.id, s.periods, now);
      return { ...p, days: M.TERM / M.DAY, times: p.rate / M.FREE.rate, total: p.rate * M.TERM / M.HOUR, kind: q.kind || null, pay: q.price, credit: q.credit || 0, until: q.end, blocked: q.error || '' };
    }),
    checkin: { streak, today, reward: M.checkinReward(streak + (today ? 0 : 1)), days: Array.from({ length: M.CHECKIN_MAX }, (_, i) => M.checkinReward(i + 1)) },
    tasks: M.TASKS.map(t => ({ ...t, current: Math.min(done[t.id], t.target), claimed: keys.has('task|' + taskKey(t, now)) })),
    resets: { day: M.dayStart(now) + M.DAY, week: M.weekStart(now) + 7 * M.DAY },
    invite: {
      code: shortUidOf(id), bonus: M.INVITE_BONUS, count: invites.length,
      canUse: !keys.has('referral|invited') && now - Date.parse(req.user.createdAt || 0) < M.INVITE_WINDOW
    }
  };
}

async function collect(userId, s, early) {
  const now = Date.now(), { amount } = M.accrued(s.start, now, s.periods);
  if (!early && now - s.start < M.MIN_COLLECT) throw fail(400, 'Your miner was just emptied. Come back in a few minutes.');
  if (amount < 1) return 0;
  // One key per filling: two taps, or two phones, can't collect it twice.
  return pay(userId, 'task', 'mine:' + s.start, amount);
}

router.get('/status', wrap(statusOf));

router.post('/collect', wrap(async req => {
  const got = await collect(req.userId, await load(req.userId));
  if (!got) throw fail(409, 'Nothing new to collect.');
  return { got, ...(await statusOf(req)) };
}));

router.post('/checkin', wrap(async req => {
  const now = Date.now(), { streak, today } = M.streakOf(checkinsOf(await eventsOf(req.userId)), now);
  if (today) throw fail(409, 'Already checked in today');
  const got = await pay(req.userId, 'checkin', 'checkin:' + M.dayKey(now), M.checkinReward(streak + 1));
  if (!got) throw fail(409, 'Already checked in today');
  return { got, ...(await statusOf(req)) };
}));

router.post('/task', wrap(async req => {
  const task = M.TASKS.find(t => t.id === (req.body && req.body.id)), now = Date.now();
  if (!task) throw fail(400, 'Unknown mission');
  const done = await progressOf(req.userId, await eventsOf(req.userId), now);
  if (done[task.id] < task.target) throw fail(400, 'This mission is not finished yet');
  const got = await pay(req.userId, 'task', taskKey(task, now), task.reward);
  if (!got) throw fail(409, 'This reward was already claimed');
  return { got, ...(await statusOf(req)) };
}));

router.post('/invite', wrap(async req => {
  const mine = await eventsOf(req.userId), has = k => mine.some(e => e.source === 'referral' && e.event_key === k);
  if (has('invited')) throw fail(409, 'You already used an invite code');
  if (Date.now() - Date.parse(req.user.createdAt || 0) >= M.INVITE_WINDOW) throw fail(400, 'Invite codes only work in your first 7 days');
  const friend = await resolveUser(req.body && req.body.code);
  if (!friend) throw fail(404, 'No player has this code');
  if (friend.id === req.userId) throw fail(400, 'You cannot use your own code');
  if (has('ref:' + friend.id)) throw fail(400, 'You invited this player');
  const theirs = (await eventsOf(friend.id)).filter(e => String(e.event_key).startsWith('ref:'));
  // The friend is paid first: if the second step fails, trying again finishes it.
  if (theirs.length < M.INVITE_LIMIT) await pay(friend.id, 'referral', 'ref:' + req.userId, M.INVITE_BONUS);
  const got = await pay(req.userId, 'referral', 'invited', M.INVITE_BONUS);
  return { got, friend: friend.username, ...(await statusOf(req)) };
}));

const balanceOf = async id => Number(must(await supabaseAdmin.from('users').select('balance').eq('id', id).single()).balance || 0);
// Changes the balance only if nothing else changed it since it was read.
async function moveAx(id, from, to) {
  return (must(await supabaseAdmin.from('users').update({ balance: to }).eq('id', id).eq('balance', from).select('id')) || []).length === 1;
}
async function refund(id, amount) {
  for (let i = 0; i < 8; i++) { const b = await balanceOf(id); if (await moveAx(id, b, b + amount)) return true; }
  console.error('[airdrop] REFUND FAILED', id, amount, 'AX');
  return false;
}

router.post('/subscribe', wrap(async req => {
  const id = req.userId, key = String((req.body && req.body.key) || '').slice(0, 60);
  if (!key) throw fail(400, 'Missing purchase key');
  const s = await load(id);
  // The same purchase sent again (slow network) must not charge again.
  if (s.planRows.some(r => r.details && r.details.key === key)) return { newBalance: await balanceOf(id), ...(await statusOf(req)) };

  const now = Date.now(), q = M.quote(req.body && req.body.plan, s.periods, now);
  if (q.error) throw fail(400, q.error);
  // The credit for an old plan shrinks by the minute. Never charge more than was shown.
  const shown = Math.floor(Number(req.body.price));
  if (!(q.price <= shown + 1)) throw fail(409, 'The price changed. Check it and try again.');
  q.price = Math.min(q.price, shown);
  const pool = await poolRowOf();
  if (Number(pool.total_supply) - Number(pool.farmed) < q.plan.rate * M.TERM / M.HOUR) throw fail(400, 'The pool is almost empty, so plans are closed');

  const balance = await balanceOf(id);
  if (balance < q.price) throw fail(400, 'Not enough AX');
  await collect(id, s, true); // bank what is stored so the new rate starts from now
  if (q.price && !(await moveAx(id, balance, balance - q.price))) throw fail(409, 'Your balance just changed. Try again.');

  let row;
  try {
    row = must(await supabaseAdmin.from('user_activity').insert({
      user_id: id, action: 'mining_plan', details: { plan: q.plan.id, paid: q.price, credit: q.credit, kind: q.kind, start: Date.now(), end: q.end, key }
    }).select('id'))[0];
    // Two copies of one purchase at the same moment: the first one stands.
    const same = (await activityOf(id, 'mining_plan')).filter(r => r.details && r.details.key === key).sort((a, b) => at(a) - at(b) || String(a.id).localeCompare(String(b.id)));
    if (same.length > 1 && same[0].id !== row.id) {
      must(await supabaseAdmin.from('user_activity').delete().eq('id', row.id));
      await refund(id, q.price);
      return { newBalance: await balanceOf(id), ...(await statusOf(req)) };
    }
  } catch (e) {
    if (!row) await refund(id, q.price);
    throw e;
  }
  const log = await supabaseAdmin.from('transactions').insert({ user_id: id, type: 'mining', description: `${q.plan.name} cloud mining, 30 days`, wager: q.price, result: 'paid' });
  if (log && log.error) console.warn('[airdrop/subscribe] log:', log.error.message);
  return { newBalance: balance - q.price, ...(await statusOf(req)) };
}));

// Old open pages still send amounts here.
router.post('/farm', (req, res) => res.status(410).json({ success: false, message: 'The airdrop was updated. Refresh the page.' }));

module.exports = router;
