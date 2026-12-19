/* What a player has done, counted from the live tables, and the level that gives.
   Every count is optional: a missing table or a slow query counts as 0 instead of
   breaking the profile. */
const { supabaseAdmin } = require('../config/supabase');
const AxLevels = require('../../../js/levels.js');

const safe = async (fn, fallback) => {
  try { const r = await fn(); return r && !r.error ? r : fallback; } catch (_) { return fallback; }
};
const rowsOf = r => (r && Array.isArray(r.data) ? r.data : []);
const countOf = r => (r && Number.isFinite(r.count) ? r.count : rowsOf(r).length);

async function statsFor(user) {
  const id = user.id;
  const count = (table, col) => safe(() => supabaseAdmin.from(table).select('id', { count: 'exact', head: true }).eq(col, id), null);
  const [matches, trades, friends, days, messages] = await Promise.all([
    safe(() => supabaseAdmin.from('matches').select('result').eq('user_id', id).eq('mode', 'ai').limit(1000), null),
    safe(() => supabaseAdmin.from('p2p_trades').select('buyer_id, seller_id, amount_ax').eq('status', 'completed').or(`buyer_id.eq.${id},seller_id.eq.${id}`).limit(1000), null),
    safe(() => supabaseAdmin.from('friends').select('user_id, friend_id').eq('status', 'accepted').or(`user_id.eq.${id},friend_id.eq.${id}`).limit(1000), null),
    safe(() => supabaseAdmin.from('axlite_farm_events').select('created_at').eq('user_id', id).eq('source', 'checkin').order('created_at', { ascending: false }).limit(1000), null),
    count('chat_messages', 'user_id')
  ]);
  const wins = Math.max(0, Number(user.wins) || 0), losses = Math.max(0, Number(user.losses) || 0);
  const done = rowsOf(trades).filter(t => t.buyer_id !== t.seller_id);
  const counts = {
    wins, played: wins + losses, // against real players
    ai: rowsOf(matches).length, aiWins: rowsOf(matches).filter(m => m.result === 'WIN').length,
    bought: done.filter(t => t.buyer_id === id).reduce((s, t) => s + (Number(t.amount_ax) || 0), 0),
    trades: done.length,
    friends: new Set(rowsOf(friends).map(f => (f.user_id === id ? f.friend_id : f.user_id))).size,
    days: new Set(rowsOf(days).map(d => String(d.created_at).slice(0, 10))).size,
    messages: countOf(messages)
  };
  return { counts, level: AxLevels.fromCounts(counts) };
}

// Language choice and sign-in method are kept in user_activity, so no new column is needed.
async function lastActivity(userId, action) {
  const r = await safe(() => supabaseAdmin.from('user_activity').select('details, created_at').eq('user_id', userId).eq('action', action).order('created_at', { ascending: false }).limit(1), null);
  return (rowsOf(r)[0] || {}).details || null;
}

module.exports = { statsFor, lastActivity };
