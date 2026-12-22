'use strict';
/* ==========================================================================
   AXLITE airdrop: miner, cloud mining plans, check-in, lucky box, challenges,
   invites with commission, leaderboard.
     GET  /api/airdrop/health
     GET  /api/airdrop/status
     POST /api/airdrop/collect
     POST /api/airdrop/subscribe { plan, key, price }   pays in AX
     POST /api/airdrop/checkin
     POST /api/airdrop/box
     POST /api/airdrop/task      { id }
     POST /api/airdrop/invite    { code }
   The server works out every reward. The browser never sends an amount.

   Storage: everything is a row in user_activity, which only the server can
   read, so no new table is needed. A reward's row id is made from the player
   and the reward's key, so the database itself refuses to pay it twice.
   ========================================================================== */

const express = require('express');
const crypto = require('crypto');
const authMiddleware = require('../middleware/auth');
const { supabaseAdmin } = require('../config/supabase');
const { shortUidOf, resolveUser } = require('../utils/userLookup');
const M = require('../utils/mining');

const router = express.Router();
const TOTAL_SUPPLY = 10_000_000_000;
const TABLE = 'user_activity', LEDGER = 'axlite';

// Public and read-only: says whether the tables this page needs answer, never what is in them.
router.get('/health', async (req, res) => {
  const probe = async (table, cols) => {
    try { const { error } = await supabaseAdmin.from(table).select(cols).limit(1); return error ? String(error.code || 'error') : 'ok'; } catch (_) { return 'unreachable'; }
  };
  const [activity, matches, transactions] = await Promise.all([
    probe(TABLE, 'id, user_id, action, details, created_at'), probe('matches', 'game_key, mode, result, created_at'), probe('transactions', 'type, created_at')
  ]);
  res.set('Cache-Control', 'no-store');
  res.json({ version: 2, activity, matches, transactions });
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
const at = r => Date.parse(r.created_at);

/* ---------- ledger ---------- */
const rowId = (...parts) => { // the same parts always give the same id
  const h = crypto.createHash('sha256').update(parts.join('|')).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
// false = this row is already there
async function addOnce(id, userId, action, details) {
  const { error } = await supabaseAdmin.from(TABLE).insert({ id, user_id: userId, action, details });
  if (error && error.code === '23505') return false;
  if (error) throw error;
  return true;
}
async function pages(query) {
  const all = [];
  for (let from = 0; ; from += 1000) {
    const rows = must(await query().order('created_at', { ascending: true }).order('id', { ascending: true }).range(from, from + 999)) || [];
    all.push(...rows);
    if (rows.length < 1000) return all;
  }
}
const activityOf = (userId, action) => pages(() => supabaseAdmin.from(TABLE).select('id, details, created_at').eq('user_id', userId).eq('action', action));
const eventsOf = async userId => (await activityOf(userId, LEDGER)).map(r => ({ ...r.details, created_at: r.created_at }));

// Everyone's totals, kept in memory. Only rows added since the last look are read.
const sums = { by: new Map(), farmed: 0, upto: '1970-01-01T00:00:00.000Z', checked: 0, work: null };
function totals() {
  if (Date.now() - sums.checked < 20e3) return Promise.resolve(sums);
  return sums.work || (sums.work = (async () => {
    const to = new Date(Date.now() - 10e3).toISOString(); // leave a gap for rows still being written
    if (to > sums.upto) {
      const rows = await pages(() => supabaseAdmin.from(TABLE).select('id, user_id, details, created_at').eq('action', LEDGER).gte('created_at', sums.upto).lt('created_at', to));
      for (const r of rows) { const a = Number(r.details && r.details.amount) || 0; sums.farmed += a; sums.by.set(r.user_id, (sums.by.get(r.user_id) || 0) + a); }
      sums.upto = to;
    }
    sums.checked = Date.now();
    return sums;
  })().finally(() => { sums.work = null; }));
}

async function pay(userId, source, key, amount, extra) {
  const left = TOTAL_SUPPLY - (await totals()).farmed;
  amount = Math.min(Math.floor(amount), left);
  if (!(amount > 0)) return 0;
  return (await addOnce(rowId(userId, source, key), userId, LEDGER, { source, key, amount, ...extra })) ? amount : 0;
}

let board = { at: 0, top: [] };
async function leaders(userId, mine) {
  const t = await totals();
  if (Date.now() - board.at > 60e3) {
    const top = [...t.by].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const names = top.length ? must(await supabaseAdmin.from('users').select('id, username').in('id', top.map(x => x[0]))) || [] : [];
    const nameOf = id => (names.find(n => n.id === id) || {}).username;
    board = { at: Date.now(), top: top.filter(x => nameOf(x[0])).map(([id, amount]) => ({ id, name: nameOf(id), amount })) };
  }
  let above = 0;
  for (const [id, a] of t.by) if (id !== userId && a > mine) above++;
  return { top: board.top.map(x => ({ name: x.name, amount: x.amount, me: x.id === userId })), rank: mine > 0 ? above + 1 : 0 };
}

/* ---------- one player's state ---------- */
const isMine = e => e.source === 'mine';
const isFriend = e => e.source === 'referral' && String(e.key).startsWith('ref:');

async function load(userId) {
  const [events, planRows, starts] = await Promise.all([eventsOf(userId), activityOf(userId, 'mining_plan'), activityOf(userId, 'mining_start')]);
  const mined = events.filter(isMine);
  // The first visit switches the free miner on.
  let start = mined.length ? Math.max(...mined.map(e => Number(e.to))) : starts.length ? at(starts[0]) : 0;
  if (!start) {
    start = Date.now();
    await addOnce(rowId(userId, 'mining_start'), userId, 'mining_start', {});
  }
  return { events, contracts: M.contractsOf(planRows), start };
}

async function progressOf(userId, events, now) {
  const day = M.dayStart(now), week = M.weekStart(now), since = new Date(week).toISOString();
  const [matches, wins] = await Promise.all([
    supabaseAdmin.from('matches').select('game_key, mode, result, created_at').eq('user_id', userId).gte('created_at', since).order('created_at', { ascending: false }).limit(1000),
    supabaseAdmin.from('transactions').select('created_at').eq('user_id', userId).eq('type', 'win').gte('created_at', since).order('created_at', { ascending: false }).limit(1000)
  ]);
  const m = matches.data || [], won = (wins.data || []).concat(m.filter(x => x.mode === 'ai' && x.result === 'WIN'));
  const today = r => at(r) >= day, thisWeek = r => at(r) >= week, played = m.filter(today);
  const done = {
    spot: played.filter(x => M.gameOf(x.game_key) === M.gameOfDay(now)[0]).length,
    play3: played.length,
    win1: won.filter(today).length,
    online2: played.filter(x => x.mode !== 'ai').length,
    mix3: new Set(played.map(x => M.gameOf(x.game_key)).filter(Boolean)).size,
    collect1: events.filter(e => isMine(e) && today(e)).length,
    play20: m.length,
    win10: won.length,
    checkin5: events.filter(e => e.source === 'checkin' && thisWeek(e)).length,
    invite1: events.filter(e => isFriend(e) && thisWeek(e)).length
  };
  done.all = M.tasksAt(now).filter(t => t.period === 'day' && t.id !== 'all' && done[t.id] >= t.target).length;
  return done;
}
const taskKey = (t, now) => t.id + ':' + M.dayKey(t.period === 'day' ? now : M.weekStart(now));
const checkinsOf = events => new Set(events.filter(e => e.source === 'checkin').map(e => e.key));
const has = (events, source, key) => events.some(e => e.source === source && e.key === key);

async function statusOf(req) {
  const id = req.userId, now = Date.now();
  const [s, t] = await Promise.all([load(id), totals()]);
  const mine = s.events.reduce((n, e) => n + Number(e.amount || 0), 0);
  const [done, ranks] = await Promise.all([progressOf(id, s.events, now), leaders(id, mine)]);
  const farmed = Math.min(t.farmed, TOTAL_SUPPLY);
  const hold = M.accrued(s.start, now, s.contracts), { streak, today } = M.streakOf(checkinsOf(s.events), now);
  const running = s.contracts.filter(c => c.end > now).sort((a, b) => a.end - b.end), friends = s.events.filter(isFriend);
  const box = s.events.find(e => e.source === 'box' && e.key === M.dayKey(now));
  return {
    now,
    pool: { totalSupply: TOTAL_SUPPLY, farmed, remaining: TOTAL_SUPPLY - farmed, closed: farmed >= TOTAL_SUPPLY, personalFarmed: mine },
    mining: {
      amount: hold.amount, freeRate: M.FREE.rate, start: s.start, fullAt: hold.fullAt, collectAt: s.start + M.MIN_COLLECT,
      running: running.map(c => ({ name: c.name, total: c.total, start: c.start, end: c.end }))
    },
    plans: M.PLANS, perAx: M.PER_AX, plansFull: running.length >= M.MAX_ACTIVE,
    checkin: { streak, today, reward: M.checkinReward(streak + (today ? 0 : 1)), days: M.CHECKIN },
    box: { got: box ? Number(box.amount) : 0, min: M.BOX[0][0], max: M.BOX[M.BOX.length - 1][0] },
    tasks: M.tasksAt(now).map(x => ({ ...x, current: Math.min(done[x.id], x.target), claimed: has(s.events, 'task', taskKey(x, now)) })),
    resets: { day: M.dayStart(now) + M.DAY, week: M.weekStart(now) + 7 * M.DAY },
    invite: {
      code: shortUidOf(id), bonus: M.INVITE_BONUS, percent: M.COMMISSION, count: friends.length,
      earned: s.events.filter(e => e.source === 'commission' || isFriend(e)).reduce((n, e) => n + Number(e.amount || 0), 0),
      canUse: !has(s.events, 'referral', 'invited') && now - Date.parse(req.user.createdAt || 0) < M.INVITE_WINDOW
    },
    board: ranks
  };
}

/* ---------- actions ---------- */
router.get('/status', wrap(statusOf));

router.post('/collect', wrap(async req => {
  const s = await load(req.userId), now = Date.now(), { amount } = M.accrued(s.start, now, s.contracts);
  if (now - s.start < M.MIN_COLLECT) throw fail(400, 'Your miner was just emptied. Come back in a few minutes.');
  // One key per filling: two taps, or two phones, can't collect it twice.
  const got = await pay(req.userId, 'mine', String(s.start), amount, { to: now });
  if (!got) throw fail(409, 'Nothing new to collect.');
  const inviter = (s.events.find(e => e.source === 'referral' && e.key === 'invited') || {}).by;
  if (inviter) await pay(inviter, 'commission', req.userId + ':' + s.start, got * M.COMMISSION / 100).catch(e => console.error('[airdrop] commission', e.message || e));
  return { got, ...(await statusOf(req)) };
}));

router.post('/checkin', wrap(async req => {
  const now = Date.now(), { streak, today } = M.streakOf(checkinsOf(await eventsOf(req.userId)), now);
  const got = today ? 0 : await pay(req.userId, 'checkin', M.dayKey(now), M.checkinReward(streak + 1));
  if (!got) throw fail(409, 'Already checked in today');
  return { got, ...(await statusOf(req)) };
}));

router.post('/box', wrap(async req => {
  const got = await pay(req.userId, 'box', M.dayKey(Date.now()), M.boxPrize(crypto.randomInt(100)));
  if (!got) throw fail(409, 'You already opened today\'s box');
  return { got, ...(await statusOf(req)) };
}));

router.post('/task', wrap(async req => {
  const now = Date.now(), task = M.tasksAt(now).find(t => t.id === (req.body && req.body.id));
  if (!task) throw fail(400, 'Unknown challenge');
  const done = await progressOf(req.userId, await eventsOf(req.userId), now);
  if (done[task.id] < task.target) throw fail(400, 'This challenge is not finished yet');
  const got = await pay(req.userId, 'task', taskKey(task, now), task.reward);
  if (!got) throw fail(409, 'This reward was already claimed');
  return { got, ...(await statusOf(req)) };
}));

router.post('/invite', wrap(async req => {
  const mine = await eventsOf(req.userId);
  if (has(mine, 'referral', 'invited')) throw fail(409, 'You already used an invite code');
  if (Date.now() - Date.parse(req.user.createdAt || 0) >= M.INVITE_WINDOW) throw fail(400, 'Invite codes only work in your first 7 days');
  const friend = await resolveUser(req.body && req.body.code);
  if (!friend) throw fail(404, 'No player has this code');
  if (friend.id === req.userId) throw fail(400, 'You cannot use your own code');
  if (has(mine, 'referral', 'ref:' + friend.id)) throw fail(400, 'You invited this player');
  // The new player's row comes first: it decides who the one inviter is.
  const got = await pay(req.userId, 'referral', 'invited', M.INVITE_BONUS, { by: friend.id });
  if (!got) throw fail(409, 'You already used an invite code');
  if ((await eventsOf(friend.id)).filter(isFriend).length < M.INVITE_LIMIT) await pay(friend.id, 'referral', 'ref:' + req.userId, M.INVITE_BONUS);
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
  const plan = M.planById(req.body.plan), row = rowId(id, 'mining_plan', key);
  if (!plan) throw fail(400, 'Unknown plan');
  const s = await load(id);
  // The same purchase sent again (slow network) must not charge again.
  if ((must(await supabaseAdmin.from(TABLE).select('id').eq('id', row).limit(1)) || []).length) return { newBalance: await balanceOf(id), ...(await statusOf(req)) };
  if (Number(req.body.price) !== plan.price) throw fail(409, 'The price changed. Check it and try again.');
  const now = Date.now();
  if (s.contracts.filter(c => c.end > now).length >= M.MAX_ACTIVE) throw fail(400, 'You already run the most plans allowed. Wait for one to end.');
  if (TOTAL_SUPPLY - (await totals()).farmed < plan.total) throw fail(400, 'The pool is almost empty, so plans are closed');

  const balance = await balanceOf(id);
  if (balance < plan.price) throw fail(400, 'Not enough AX');
  if (!(await moveAx(id, balance, balance - plan.price))) throw fail(409, 'Your balance just changed. Try again.');
  let added = false;
  try {
    added = await addOnce(row, id, 'mining_plan', { plan: plan.id, paid: plan.price, total: plan.total, start: now, end: now + plan.days * M.DAY });
  } catch (e) {
    await refund(id, plan.price);
    throw e;
  }
  if (!added) await refund(id, plan.price); // two copies of one purchase at the same moment
  else {
    const log = await supabaseAdmin.from('transactions').insert({ user_id: id, type: 'mining', description: `${plan.name} cloud mining, ${plan.days} days`, wager: plan.price, result: 'paid' });
    if (log && log.error) console.warn('[airdrop/subscribe] log:', log.error.message);
  }
  return { newBalance: await balanceOf(id), ...(await statusOf(req)) };
}));

// Old open pages still send amounts here.
router.post('/farm', (req, res) => res.status(410).json({ success: false, message: 'The airdrop was updated. Refresh the page.' }));

module.exports = router;
