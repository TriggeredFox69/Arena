/* ArenaX levels 1 to 100. One file for the server and the browser.
   XP is always worked out from what the account has really done (matches, AX bought,
   friends, active days, chat), so it cannot be lost or counted twice.
   Change RULES or need() here to rebalance: every player is recalculated. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.AxLevels = make();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const MAX = 100;

  // xp: points for one, cap: how many count in total
  const RULES = [
    { key: 'wins', icon: 'trophy', label: 'Win against a real player', xp: 40 },
    { key: 'played', icon: 'game-controller', label: 'Play a real player', xp: 20 },
    { key: 'aiWins', icon: 'medal', label: 'Beat the AI', xp: 15 },
    { key: 'ai', icon: 'robot', label: 'Play the AI', xp: 10 },
    { key: 'bought', icon: 'coins', label: 'Every AX you buy in the market', xp: 1 },
    { key: 'trades', icon: 'handshake', label: 'Complete a market trade', xp: 25 },
    { key: 'friends', icon: 'users-three', label: 'Add a friend', xp: 50, cap: 200 },
    { key: 'days', icon: 'fire', label: 'Daily check-in', xp: 30 },
    { key: 'messages', icon: 'chats-circle', label: 'Chat message', xp: 1, cap: 1000 }
  ];

  const RANKS = [
    { id: 'rookie', name: 'Rookie', at: 1, icon: 'shield-check-fill' },
    { id: 'contender', name: 'Contender', at: 10, icon: 'lightning-fill' },
    { id: 'veteran', name: 'Veteran', at: 25, icon: 'star-fill' },
    { id: 'elite', name: 'Elite', at: 50, icon: 'fire-fill' },
    { id: 'legend', name: 'Legend', at: 100, icon: 'crown-simple-fill' }
  ];

  // XP to go from level l to l + 1. Level 1 needs 50, level 50 about 2,950, level 99 about 9,700.
  const need = l => l >= MAX ? 0 : Math.round((50 + 20 * (l - 1) + 0.8 * (l - 1) * (l - 1)) / 5) * 5;

  function fromXp(xp) {
    xp = Math.max(0, Math.floor(Number(xp) || 0));
    let level = 1, left = xp;
    while (level < MAX && left >= need(level)) { left -= need(level); level++; }
    const n = need(level);
    return { level, xp, into: level >= MAX ? 0 : left, need: n, pct: level >= MAX ? 100 : Math.floor(left / n * 100), max: level >= MAX };
  }

  function fromCounts(c) {
    const parts = RULES.map(r => {
      const n = Math.max(0, Math.floor(Number(c && c[r.key]) || 0)), used = r.cap ? Math.min(n, r.cap) : n;
      return { key: r.key, count: n, xp: used * r.xp };
    });
    return Object.assign(fromXp(parts.reduce((s, p) => s + p.xp, 0)), { parts });
  }

  const xpFor = level => { let s = 0; for (let l = 1; l < Math.min(level, MAX); l++) s += need(l); return s; };
  const rankOf = level => RANKS.filter(r => level >= r.at).pop();
  const nextRank = level => RANKS.find(r => r.at > level) || null;

  return { MAX, RULES, RANKS, need, fromXp, fromCounts, xpFor, rankOf, nextRank };
});
