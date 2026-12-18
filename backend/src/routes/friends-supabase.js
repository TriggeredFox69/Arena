/* ==========================================================================
   ARENAX - FRIENDS ROUTES (Supabase)
   The friends table is the single source of truth, so a friend added on one
   device shows on every device. Players are addressed by short UID (AXxxxxxx)
   or full UUID.
   ========================================================================== */

const express = require('express');
const router = express.Router();
const { supabaseAdmin } = require('../config/supabase');
const authMiddleware = require('../middleware/auth');
const { shortUidOf, resolveUser, avatarMap } = require('../utils/userLookup');

router.use(authMiddleware);

function errorRes(res, message, status = 400) {
  return res.status(status).json({ success: false, error: message });
}

// Every friends row between me and `otherId`, in either direction.
async function pairRows(me, otherId) {
  const { data, error } = await supabaseAdmin
    .from('friends')
    .select('id, status, user_id, friend_id')
    .or(`and(user_id.eq.${me},friend_id.eq.${otherId}),and(user_id.eq.${otherId},friend_id.eq.${me})`);
  if (error) throw error;
  return data || [];
}

async function target(req, res) {
  const raw = req.body && (req.body.friendUid || req.body.uid);
  if (!raw) { errorRes(res, 'Friend UID is required'); return null; }
  const other = await resolveUser(raw);
  if (!other) { errorRes(res, 'No player with that UID', 404); return null; }
  if (other.id === req.userId) { errorRes(res, 'You can\'t add yourself'); return null; }
  return other;
}

// Make me and `otherId` friends: one accepted row in each direction.
async function makeFriends(me, otherId) {
  const rows = await pairRows(me, otherId);
  const mine = rows.find(r => r.user_id === me);
  const theirs = rows.find(r => r.user_id === otherId);
  if (mine) {
    if (mine.status !== 'accepted') await supabaseAdmin.from('friends').update({ status: 'accepted' }).eq('id', mine.id);
  } else {
    await supabaseAdmin.from('friends').insert({ user_id: me, friend_id: otherId, status: 'accepted' });
  }
  if (theirs) {
    if (theirs.status !== 'accepted') await supabaseAdmin.from('friends').update({ status: 'accepted' }).eq('id', theirs.id);
  } else {
    await supabaseAdmin.from('friends').insert({ user_id: otherId, friend_id: me, status: 'accepted' });
  }
}

async function buildState(me) {
  const { data, error } = await supabaseAdmin
    .from('friends')
    .select('id, status, user_id, friend_id, created_at')
    .or(`user_id.eq.${me},friend_id.eq.${me}`);
  if (error) throw error;
  const rows = data || [];

  const otherIds = [...new Set(rows.map(r => (r.user_id === me ? r.friend_id : r.user_id)))];
  const names = {};
  if (otherIds.length) {
    const { data: us } = await supabaseAdmin.from('users').select('id, username').in('id', otherIds);
    (us || []).forEach(u => { names[u.id] = u.username; });
  }
  const avatars = otherIds.length ? await avatarMap(null) : {};

  const byOther = {};
  for (const r of rows) {
    const other = r.user_id === me ? r.friend_id : r.user_id;
    const s = byOther[other] || (byOther[other] = { accepted: false, outgoing: false, incoming: false, blocked: false, at: r.created_at });
    if (r.status === 'accepted') s.accepted = true;
    else if (r.status === 'blocked') s.blocked = true;
    else if (r.status === 'pending') { if (r.user_id === me) s.outgoing = true; else s.incoming = true; }
  }

  const friends = [], incoming = [];
  for (const [id, s] of Object.entries(byOther)) {
    if (s.blocked) continue;
    const entry = { id, uid: shortUidOf(id), name: names[id] || ('Player_' + shortUidOf(id).slice(-4)), avatar: avatars[id] || null };
    if (s.accepted) friends.push({ ...entry, pending: false, since: s.at });
    else if (s.outgoing) friends.push({ ...entry, pending: true, since: s.at });
    else if (s.incoming) incoming.push({ ...entry, at: Date.parse(s.at) || Date.now() });
  }
  friends.sort((a, b) => (a.pending - b.pending) || a.name.localeCompare(b.name));
  return { friends, incoming };
}

// GET /api/friends/state: friends (accepted + requests I sent) and requests sent to me.
router.get('/state', async (req, res) => {
  try {
    return res.json({ success: true, ...(await buildState(req.userId)) });
  } catch (err) {
    console.error('Friends state error:', err);
    return errorRes(res, 'Failed to load friends', 500);
  }
});

// GET /api/friends/list: accepted friends only (kept for older callers).
router.get('/list', async (req, res) => {
  try {
    const st = await buildState(req.userId);
    return res.json({ success: true, friends: st.friends.filter(f => !f.pending) });
  } catch (err) {
    console.error('Friends list error:', err);
    return errorRes(res, 'Failed to fetch friends list', 500);
  }
});

// GET /api/friends/requests: incoming pending requests.
router.get('/requests', async (req, res) => {
  try {
    const st = await buildState(req.userId);
    return res.json({ success: true, requests: st.incoming });
  } catch (err) {
    console.error('Friend requests error:', err);
    return errorRes(res, 'Failed to fetch requests', 500);
  }
});

// POST /api/friends/add { friendUid }: send a request (auto-accepts if they already asked me).
router.post('/add', async (req, res) => {
  try {
    const other = await target(req, res);
    if (!other) return;
    const rows = await pairRows(req.userId, other.id);
    if (rows.some(r => r.status === 'blocked')) return errorRes(res, 'Cannot add this player');
    if (rows.some(r => r.status === 'accepted')) {
      await makeFriends(req.userId, other.id);
      return res.json({ success: true, status: 'accepted', friend: { uid: shortUidOf(other.id), name: other.username }, message: 'Already friends' });
    }
    if (rows.some(r => r.status === 'pending' && r.user_id === other.id)) {
      await makeFriends(req.userId, other.id);
      return res.json({ success: true, status: 'accepted', friend: { uid: shortUidOf(other.id), name: other.username }, message: 'You are now friends' });
    }
    if (!rows.some(r => r.status === 'pending' && r.user_id === req.userId)) {
      const { error } = await supabaseAdmin.from('friends').insert({ user_id: req.userId, friend_id: other.id, status: 'pending' });
      if (error) throw error;
    }
    return res.json({ success: true, status: 'pending', friend: { uid: shortUidOf(other.id), name: other.username }, message: 'Friend request sent' });
  } catch (err) {
    console.error('Add friend error:', err);
    return errorRes(res, 'Failed to send friend request', 500);
  }
});

// POST /api/friends/accept { friendUid }
router.post('/accept', async (req, res) => {
  try {
    const other = await target(req, res);
    if (!other) return;
    const rows = await pairRows(req.userId, other.id);
    if (!rows.some(r => r.user_id === other.id && (r.status === 'pending' || r.status === 'accepted'))) {
      return errorRes(res, 'No pending request from this player', 404);
    }
    await makeFriends(req.userId, other.id);
    return res.json({ success: true, friend: { uid: shortUidOf(other.id), name: other.username }, message: 'Friend request accepted' });
  } catch (err) {
    console.error('Accept friend error:', err);
    return errorRes(res, 'Failed to accept request', 500);
  }
});

// POST /api/friends/decline { friendUid }
router.post('/decline', async (req, res) => {
  try {
    const other = await target(req, res);
    if (!other) return;
    const { error } = await supabaseAdmin.from('friends').delete()
      .eq('user_id', other.id).eq('friend_id', req.userId).eq('status', 'pending');
    if (error) throw error;
    return res.json({ success: true, message: 'Friend request declined' });
  } catch (err) {
    console.error('Decline friend error:', err);
    return errorRes(res, 'Failed to decline request', 500);
  }
});

// POST /api/friends/remove { friendUid }: unfriend or cancel a request (both directions).
router.post('/remove', async (req, res) => {
  try {
    const other = await target(req, res);
    if (!other) return;
    const { error } = await supabaseAdmin.from('friends').delete()
      .or(`and(user_id.eq.${req.userId},friend_id.eq.${other.id}),and(user_id.eq.${other.id},friend_id.eq.${req.userId})`)
      .neq('status', 'blocked');
    if (error) throw error;
    return res.json({ success: true, message: 'Friend removed' });
  } catch (err) {
    console.error('Remove friend error:', err);
    return errorRes(res, 'Failed to remove friend', 500);
  }
});

// POST /api/friends/import { friends: [{ uid, pending }] }
// One-time move of friends that older app versions kept only in the browser.
router.post('/import', async (req, res) => {
  try {
    const list = Array.isArray(req.body && req.body.friends) ? req.body.friends.slice(0, 100) : [];
    let added = 0;
    for (const f of list) {
      const other = await resolveUser(f && f.uid);
      if (!other || other.id === req.userId) continue;
      const rows = await pairRows(req.userId, other.id);
      if (rows.length) continue;
      if (f.pending) {
        await supabaseAdmin.from('friends').insert({ user_id: req.userId, friend_id: other.id, status: 'pending' });
      } else {
        await makeFriends(req.userId, other.id);
      }
      added++;
    }
    return res.json({ success: true, added, ...(await buildState(req.userId)) });
  } catch (err) {
    console.error('Import friends error:', err);
    return errorRes(res, 'Failed to import friends', 500);
  }
});

// POST /api/friends/block { friendUid }
router.post('/block', async (req, res) => {
  try {
    const other = await target(req, res);
    if (!other) return;
    await supabaseAdmin.from('friends').delete()
      .or(`and(user_id.eq.${req.userId},friend_id.eq.${other.id}),and(user_id.eq.${other.id},friend_id.eq.${req.userId})`);
    const { error } = await supabaseAdmin.from('friends').insert({ user_id: req.userId, friend_id: other.id, status: 'blocked' });
    if (error) throw error;
    return res.json({ success: true, message: 'Player blocked' });
  } catch (err) {
    console.error('Block friend error:', err);
    return errorRes(res, 'Failed to block player', 500);
  }
});

module.exports = router;
