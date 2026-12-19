/* ==========================================================================
   ARENAX - PRIVATE MESSAGES BETWEEN FRIENDS + READ MARKS
   GET  /api/messages            my messages (sent and received) and read marks
   POST /api/messages/send       { id, toUid, text }   accepted friends only
   POST /api/messages/read       { key }  friend UID, or 'global' for the arena chat
   POST /api/messages/avatars    { ids }  account ids -> picture URLs

   Stored in user_activity, which only the server can read (the chat_messages
   table is open to every browser, so private messages never go there).
   One row for the receiver ('dm') and one for the sender ('dm_sent').
   ========================================================================== */

const express = require('express');
const router = express.Router();
const { supabaseAdmin } = require('../config/supabase');
const authMiddleware = require('../middleware/auth');
const { UUID_RE, shortUidOf, resolveUser, avatarMap } = require('../utils/userLookup');

router.use(authMiddleware);

const fail = (res, error, status = 400) => res.status(status).json({ success: false, error });

async function readRow(userId) {
  const { data, error } = await supabaseAdmin.from('user_activity').select('id, details').eq('user_id', userId).eq('action', 'dm_read')
    .order('created_at', { ascending: false }).limit(10);
  if (error) throw error;
  if (!data || !data.length) return null;
  // Two devices can create the first row at the same moment: the latest mark of each wins.
  const details = {};
  for (const r of data) for (const [k, v] of Object.entries(r.details || {})) details[k] = Math.max(details[k] || 0, Number(v) || 0);
  return { id: data[0].id, details };
}

router.get('/', async (req, res) => {
  try {
    const [msgs, mark] = await Promise.all([
      supabaseAdmin.from('user_activity').select('action, details, created_at').eq('user_id', req.userId).in('action', ['dm', 'dm_sent'])
        .order('created_at', { ascending: false }).limit(300),
      readRow(req.userId)
    ]);
    if (msgs.error) throw msgs.error;
    const messages = (msgs.data || []).map(m => ({
      id: m.details.id, fromUid: m.details.fromUid, fromName: m.details.fromName, toUid: m.details.toUid,
      text: m.details.text, at: Date.parse(m.created_at)
    })).reverse();
    return res.json({ success: true, messages, read: (mark && mark.details) || {} });
  } catch (err) {
    console.error('Messages error:', err.message);
    return fail(res, 'Could not load your messages', 500);
  }
});

router.post('/send', async (req, res) => {
  try {
    const { id, toUid } = req.body || {}, text = String((req.body && req.body.text) || '').trim();
    if (!/^dm-[\w-]{6,48}$/.test(String(id || ''))) return fail(res, 'Message id is missing');
    if (!text || text.length > 1000) return fail(res, 'Write a message of up to 1000 characters.');
    const to = await resolveUser(toUid);
    if (!to || to.id === req.userId) return fail(res, 'No player with that UID', 404);

    const { data: pair, error } = await supabaseAdmin.from('friends').select('id').eq('status', 'accepted')
      .or(`and(user_id.eq.${req.userId},friend_id.eq.${to.id}),and(user_id.eq.${to.id},friend_id.eq.${req.userId})`).limit(1);
    if (error) throw error;
    if (!pair || !pair.length) return fail(res, 'You can only chat with accepted friends', 403);

    const details = { id, fromUid: shortUidOf(req.userId), fromName: req.user.username, toUid: shortUidOf(to.id), text };
    const { error: saveErr } = await supabaseAdmin.from('user_activity').insert([
      { user_id: to.id, action: 'dm', details }, { user_id: req.userId, action: 'dm_sent', details }
    ]);
    if (saveErr) throw saveErr;
    return res.json({ success: true });
  } catch (err) {
    console.error('Message send error:', err.message);
    return fail(res, 'Could not send the message', 500);
  }
});

router.post('/read', async (req, res) => {
  try {
    const key = String((req.body && req.body.key) || '').toLowerCase() === 'global' ? 'global' : String((req.body && req.body.key) || '').toUpperCase();
    if (key !== 'global' && !/^AX[0-9A-F]{6}$/.test(key)) return fail(res, 'Invalid UID');
    const row = await readRow(req.userId), read = { ...((row && row.details) || {}), [key]: Date.now() };
    const { error } = row
      ? await supabaseAdmin.from('user_activity').update({ details: read }).eq('id', row.id)
      : await supabaseAdmin.from('user_activity').insert({ user_id: req.userId, action: 'dm_read', details: read });
    if (error) throw error;
    return res.json({ success: true, read });
  } catch (err) {
    console.error('Read mark error:', err.message);
    return fail(res, 'Could not save the read mark', 500);
  }
});

router.post('/avatars', async (req, res) => {
  const ids = [...new Set(Array.isArray(req.body && req.body.ids) ? req.body.ids.map(String) : [])].filter(i => UUID_RE.test(i)).slice(0, 60);
  return res.json({ success: true, avatars: ids.length ? await avatarMap(ids) : {} });
});

module.exports = router;
