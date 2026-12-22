'use strict';
/* AXLITE mining rules. Prices, rates and rewards are all set here.
   Pure functions only, so the numbers can be tested without a database. */

const HOUR = 36e5, DAY = 24 * HOUR;
const PKT = 5 * HOUR; // days and weeks turn over at midnight in Pakistan

const FREE = Object.freeze({ rate: 500, storeHours: 8 });
// price in AX for 30 days, rate in AXLITE per hour
const PLANS = Object.freeze([
  { id: 'starter', name: 'Starter', price: 100, rate: 1500, storeHours: 24 },
  { id: 'pro', name: 'Pro', price: 300, rate: 5000, storeHours: 24 },
  { id: 'elite', name: 'Elite', price: 1000, rate: 20000, storeHours: 24 }
]);
const TERM = 30 * DAY;
const MAX_AHEAD = 60 * DAY;      // how far ahead a plan can be paid
const MIN_COLLECT = 10 * 60e3;   // wait between two collects

const CHECKIN_BASE = 5000, CHECKIN_STEP = 1000, CHECKIN_MAX = 7;
const INVITE_BONUS = 10000, INVITE_LIMIT = 50, INVITE_WINDOW = 7 * DAY;
const TASKS = Object.freeze([
  { id: 'play3', period: 'day', name: 'Play 3 games', target: 3, reward: 2500, icon: 'game-controller', go: 'games' },
  { id: 'win1', period: 'day', name: 'Win a match', target: 1, reward: 5000, icon: 'trophy-fill', go: 'games' },
  { id: 'collect1', period: 'day', name: 'Collect from your miner', target: 1, reward: 1500, icon: 'lightning-fill', go: '' },
  { id: 'win10', period: 'week', name: 'Win 10 matches', target: 10, reward: 25000, icon: 'sword', go: 'games' },
  { id: 'checkin5', period: 'week', name: 'Check in on 5 days', target: 5, reward: 20000, icon: 'calendar-check', go: '' },
  { id: 'invite1', period: 'week', name: 'Invite a friend', target: 1, reward: 15000, icon: 'user-plus', go: '' }
]);

const planById = id => PLANS.find(p => p.id === id) || null;
const dayKey = ms => new Date(ms + PKT).toISOString().slice(0, 10);
const dayStart = ms => Date.parse(dayKey(ms) + 'T00:00:00Z') - PKT;
function weekStart(ms) { // Monday
  const d = dayStart(ms), dow = new Date(d + PKT).getUTCDay();
  return d - ((dow + 6) % 7) * DAY;
}

// Purchases -> periods that never overlap: a newer purchase replaces the older one.
function periodsOf(rows) {
  const list = rows
    .map(r => ({ id: r.id, plan: planById(r.details && r.details.plan), start: Number(r.details && r.details.start), end: Number(r.details && r.details.end) }))
    .filter(p => p.plan && p.end > p.start)
    .sort((a, b) => a.start - b.start);
  list.forEach((p, i) => { if (list[i + 1]) p.end = Math.min(p.end, list[i + 1].start); });
  return list.filter(p => p.end > p.start);
}
const activeAt = (periods, now) => periods.find(p => p.start <= now && now < p.end) || null;

// What the miner holds at `now`, having last been emptied at `start`.
function accrued(start, now, periods) {
  const paid = periods.some(p => p.start < now && p.end > start);
  const storeHours = paid ? Math.max(...periods.filter(p => p.start < now && p.end > start).map(p => p.plan.storeHours)) : FREE.storeHours;
  const fullAt = start + storeHours * HOUR, end = Math.min(now, fullAt);
  let paidMs = 0, total = 0;
  for (const p of periods) {
    const ms = Math.min(end, p.end) - Math.max(start, p.start);
    if (ms > 0) { paidMs += ms; total += ms * p.plan.rate; }
  }
  total += Math.max(0, end - start - paidMs) * FREE.rate;
  return { amount: Math.floor(total / HOUR), fullAt, storeHours };
}

// What buying `id` costs right now, or why it cannot be bought.
function quote(id, periods, now) {
  const plan = planById(id);
  if (!plan) return { error: 'Unknown plan' };
  const cur = activeAt(periods, now);
  if (!cur) return { kind: 'new', plan, price: plan.price, credit: 0, start: now, end: now + TERM };
  const left = cur.end - now;
  if (cur.plan.id === id) {
    if (left + TERM > MAX_AHEAD) return { error: 'This plan is already paid well ahead' };
    return { kind: 'extend', plan, price: plan.price, credit: 0, start: now, end: cur.end + TERM };
  }
  if (plan.rate < cur.plan.rate) return { error: 'You can switch to a smaller plan when this one ends' };
  // Unused days on the old plan come off the price.
  const credit = Math.min(plan.price, Math.floor(left / TERM * cur.plan.price));
  return { kind: 'upgrade', plan, price: plan.price - credit, credit, start: now, end: now + TERM };
}

// Days checked in, in a row, ending today or yesterday.
function streakOf(days, now) {
  const today = days.has(dayKey(now));
  let n = 0;
  for (let t = today ? now : now - DAY; days.has(dayKey(t)); t -= DAY) n++;
  return { streak: n, today };
}
const checkinReward = streak => CHECKIN_BASE + Math.min(Math.max(streak, 1), CHECKIN_MAX) * CHECKIN_STEP;

module.exports = {
  HOUR, DAY, FREE, PLANS, TERM, MIN_COLLECT, TASKS, INVITE_BONUS, INVITE_LIMIT, INVITE_WINDOW, CHECKIN_MAX,
  dayKey, dayStart, weekStart, periodsOf, activeAt, accrued, quote, streakOf, checkinReward
};
