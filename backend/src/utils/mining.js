'use strict';
/* AXLITE rules. Prices, plans and rewards are all set here.
   Pure functions only, so the numbers can be tested without a database. */

const HOUR = 36e5, DAY = 24 * HOUR;
const PKT = 5 * HOUR; // days and weeks turn over at midnight in Pakistan

const PER_AX = 1000; // every plan mines 1,000 AXLITE for each AX it costs
const FREE = Object.freeze({ rate: 20, storeHours: 8 }); // AXLITE per hour; stops when full
const PLANS = Object.freeze([
  { id: 'spark', name: 'Spark', price: 10, days: 7 },
  { id: 'mini', name: 'Mini', price: 25, days: 7 },
  { id: 'bronze', name: 'Bronze', price: 50, days: 15 },
  { id: 'silver', name: 'Silver', price: 100, days: 15 },
  { id: 'gold', name: 'Gold', price: 250, days: 30 },
  { id: 'platinum', name: 'Platinum', price: 500, days: 30 },
  { id: 'diamond', name: 'Diamond', price: 1000, days: 30 },
  { id: 'titan', name: 'Titan', price: 2500, days: 30 }
].map(p => Object.freeze({ ...p, total: p.price * PER_AX })));
const MAX_ACTIVE = 20;           // plans running at the same time
const MIN_COLLECT = 10 * 60e3;   // wait between two collects

const CHECKIN = Object.freeze([100, 150, 200, 250, 300, 400, 600]); // day 1 to 7, then day 7 again
const BOX = Object.freeze([[50, 30], [100, 28], [150, 20], [250, 14], [500, 6], [1000, 2]]); // [prize, chance in 100]
const INVITE_BONUS = 1000, INVITE_LIMIT = 50, INVITE_WINDOW = 7 * DAY;
const COMMISSION = 10; // percent of what an invited friend mines, paid on top

const GAMES = Object.freeze([['pool', '8 Ball Pool'], ['ludo', 'Ludo'], ['carrom', 'Carrom'], ['chess', 'Chess'], ['checkers', 'Checkers'], ['hockey', 'Glow Hockey']]);
const gameOf = key => (GAMES.find(g => String(key || '').toLowerCase().includes(g[0])) || [''])[0];

const planById = id => PLANS.find(p => p.id === id) || null;
const dayKey = ms => new Date(ms + PKT).toISOString().slice(0, 10);
const dayStart = ms => Date.parse(dayKey(ms) + 'T00:00:00Z') - PKT;
function weekStart(ms) { // Monday
  const d = dayStart(ms), dow = new Date(d + PKT).getUTCDay();
  return d - ((dow + 6) % 7) * DAY;
}
const gameOfDay = ms => GAMES[Math.floor((dayStart(ms) + PKT) / DAY) % GAMES.length];

const DAILY = [
  { id: 'play3', name: 'Play 3 games', target: 3, reward: 150, icon: 'game-controller', go: 'games' },
  { id: 'win1', name: 'Win a match', target: 1, reward: 200, icon: 'trophy-fill', go: 'games' },
  { id: 'online2', name: 'Play 2 online matches', target: 2, reward: 300, icon: 'sword', go: 'games' },
  { id: 'mix3', name: 'Play 3 different games', target: 3, reward: 250, icon: 'shuffle', go: 'games' },
  { id: 'collect1', name: 'Collect from your miner', target: 1, reward: 50, icon: 'lightning-fill', go: '' }
];
const WEEKLY = [
  { id: 'play20', name: 'Play 20 games', target: 20, reward: 1000, icon: 'fire-fill', go: 'games' },
  { id: 'win10', name: 'Win 10 matches', target: 10, reward: 1500, icon: 'medal', go: 'games' },
  { id: 'checkin5', name: 'Check in on 5 days', target: 5, reward: 1000, icon: 'calendar-check', go: '' },
  { id: 'invite1', name: 'Invite a friend', target: 1, reward: 1000, icon: 'user-plus', go: '' }
];
const tasksAt = ms => [
  { id: 'spot', period: 'day', name: 'Game of the day: ' + gameOfDay(ms)[1], target: 1, reward: 300, icon: 'star-fill', go: 'games' },
  ...DAILY.map(t => ({ ...t, period: 'day' })),
  { id: 'all', period: 'day', name: 'Finish all of today\'s challenges', target: DAILY.length + 1, reward: 500, icon: 'gift', go: '' },
  ...WEEKLY.map(t => ({ ...t, period: 'week' }))
];

// Purchases -> plans. Totals come from the purchase, so a later price change never alters a sold plan.
const contractsOf = rows => rows
  .map(r => r.details || {})
  .map(d => ({ id: d.plan, name: (planById(d.plan) || {}).name || 'Plan', total: Number(d.total), start: Number(d.start), end: Number(d.end) }))
  .filter(c => c.total > 0 && c.end > c.start);
// AXLITE a plan has mined by time t. Differences of this always add up to exactly its total.
const minedBy = (c, t) => Math.floor(c.total * Math.min(1, Math.max(0, (t - c.start) / (c.end - c.start))));

// What the miner holds at `now`, last emptied at `start`. Only the free part stops when full.
function accrued(start, now, contracts) {
  const fullAt = start + FREE.storeHours * HOUR;
  const free = Math.floor(Math.max(0, Math.min(now, fullAt) - start) / HOUR * FREE.rate);
  return { amount: free + contracts.reduce((n, c) => n + minedBy(c, now) - minedBy(c, start), 0), fullAt };
}

// Days checked in, in a row, ending today or yesterday.
function streakOf(days, now) {
  const today = days.has(dayKey(now));
  let n = 0;
  for (let t = today ? now : now - DAY; days.has(dayKey(t)); t -= DAY) n++;
  return { streak: n, today };
}
const checkinReward = streak => CHECKIN[Math.min(Math.max(streak, 1), CHECKIN.length) - 1];
function boxPrize(roll) { // roll: 0 to 99
  for (const [prize, chance] of BOX) { if (roll < chance) return prize; roll -= chance; }
  return BOX[0][0];
}

module.exports = {
  HOUR, DAY, PER_AX, FREE, PLANS, MAX_ACTIVE, MIN_COLLECT, CHECKIN, BOX, INVITE_BONUS, INVITE_LIMIT, INVITE_WINDOW, COMMISSION,
  gameOf, gameOfDay, tasksAt, planById, dayKey, dayStart, weekStart, contractsOf, minedBy, accrued, streakOf, checkinReward, boxPrize
};
