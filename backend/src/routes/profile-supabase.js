/* ==========================================================================
   ARENAX - PROFILE ROUTES
   GET  /api/profile/me      fresh account data + avatar URL (any device)
   POST /api/profile/avatar  { dataUrl } upload a new profile picture
   DELETE /api/profile/avatar remove it
   POST /api/profile/language { lang: 'en' | 'ur' }
   POST /api/profile/ai-match { game, won }  XP only, never moves AX (pages opened before ai-start existed)
   POST /api/profile/ai-start { game, wager }          takes the stake of a match against the AI
   POST /api/profile/ai-end   { matchId, result }      win | draw | loss, settles it once
   POST /api/profile/password { current, next }
   ========================================================================== */

const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const { supabaseAdmin } = require('../config/supabase');
const authMiddleware = require('../middleware/auth');
const {
  AVATAR_BUCKET, shortUidOf, ensureAvatarBucket, avatarPath, avatarPublicUrl, avatarFor
} = require('../utils/userLookup');
const { statsFor, lastActivity } = require('../utils/playerStats');

const LANGS = ['en', 'ur'];

router.use(authMiddleware);

router.get('/me', async (req, res) => {
  try {
    const { data: u, error } = await supabaseAdmin.from('users')
      .select('id, username, email, phone, balance, wins, losses, created_at')
      .eq('id', req.userId).single();
    if (error) throw error;
    const [avatarUrl, stats, language, joined] = await Promise.all([
      avatarFor(req.userId), statsFor(u), lastActivity(req.userId, 'language'), lastActivity(req.userId, 'register')
    ]);
    return res.json({
      success: true,
      user: {
        id: u.id, uid: shortUidOf(u.id), username: u.username, email: u.email,
        phone: u.phone || '', coins: u.balance, balance: u.balance, wins: stats.counts.wins + stats.counts.aiWins,
        losses: stats.counts.played - stats.counts.wins + stats.counts.ai - stats.counts.aiWins,
        gamesPlayed: stats.counts.played + stats.counts.ai, joinedDate: u.created_at
      },
      level: stats.level,
      language: language && LANGS.includes(language.lang) ? language.lang : null,
      google: !!(joined && joined.method === 'google'),
      avatarUrl
    });
  } catch (err) {
    console.error('Profile me error:', err);
    return res.status(500).json({ success: false, error: 'Failed to load profile' });
  }
});

router.post('/avatar', async (req, res) => {
  try {
    const dataUrl = String((req.body && req.body.dataUrl) || '');
    const m = dataUrl.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!m) return res.status(400).json({ success: false, error: 'Send the picture as a JPG, PNG or WebP image' });
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length > 900 * 1024) return res.status(400).json({ success: false, error: 'Picture is too large' });

    await ensureAvatarBucket();
    const { error } = await supabaseAdmin.storage.from(AVATAR_BUCKET).upload(avatarPath(req.userId), buf, {
      contentType: m[1] === 'png' ? 'image/png' : m[1] === 'webp' ? 'image/webp' : 'image/jpeg',
      cacheControl: '60',
      upsert: true
    });
    if (error) throw error;
    return res.json({ success: true, avatarUrl: avatarPublicUrl(req.userId, new Date().toISOString()) });
  } catch (err) {
    console.error('Avatar upload error:', err);
    return res.status(500).json({ success: false, error: 'Could not save the picture' });
  }
});

router.delete('/avatar', async (req, res) => {
  try {
    await supabaseAdmin.storage.from(AVATAR_BUCKET).remove([avatarPath(req.userId)]);
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Could not remove the picture' });
  }
});

router.post('/language', async (req, res) => {
  const lang = String((req.body && req.body.lang) || '');
  if (!LANGS.includes(lang)) return res.status(400).json({ success: false, error: 'Unknown language' });
  const { error } = await supabaseAdmin.from('user_activity').insert({ user_id: req.userId, action: 'language', details: { lang } });
  if (error) return res.status(500).json({ success: false, error: 'Could not save the language' });
  return res.json({ success: true, language: lang });
});

// The browser reports these itself, so they are worth little XP and are limited:
// one every 20 seconds, 40 a day.
const AI_GAMES = ['pool', 'ludo', 'carrom', 'chess', 'checkers', 'glowhockey'];
router.post('/ai-match', async (req, res) => {
  try {
    const raw = String((req.body && req.body.game) || '').toLowerCase();
    const game = raw === '8ball-pool' ? 'pool' : raw === 'glow-hockey' || raw === 'hockey' ? 'glowhockey' : raw;
    if (!AI_GAMES.includes(game)) return res.status(400).json({ success: false, error: 'Unknown game' });
    const { data: today, error } = await supabaseAdmin.from('matches').select('created_at').eq('user_id', req.userId).eq('mode', 'ai')
      .gte('created_at', new Date(Date.now() - 864e5).toISOString()).order('created_at', { ascending: false }).limit(40);
    if (error) throw error;
    const last = today.length ? Math.max(...today.map(m => Date.parse(m.created_at))) : 0;
    if (today.length >= 40 || Date.now() - last < 20000) return res.json({ success: true, counted: false });
    const { error: saveErr } = await supabaseAdmin.from('matches').insert({ user_id: req.userId, game_key: game, mode: 'ai', wager: 0, pot: 0, status: 'settled', result: req.body.won === true ? 'WIN' : 'LOSS' });
    if (saveErr) throw saveErr;
    return res.json({ success: true, counted: true });
  } catch (err) {
    console.error('AI match error:', err.message);
    return res.status(500).json({ success: false, error: 'Could not record the match' });
  }
});

// ---- Matches against the AI, played for AX ----
// The stake is taken when the match starts and only a reported win or draw brings
// anything back, so leaving, refreshing or closing the page simply loses it.
// The browser reports the result and could lie, so what the AI can pay one player
// in a day is limited. Real opponents have no such limit.
const AI_DAILY_WIN = Math.max(0, parseInt(process.env.AI_DAILY_WIN_LIMIT, 10) || 100);
const AI_MIN_MATCH_MS = 8000;
const gameOf = v => { const g = String(v || '').toLowerCase(); return g === '8ball-pool' || g === '8ballpool' ? 'pool' : /hockey/.test(g) ? 'glowhockey' : g; };
const fail = (status, error, extra) => Object.assign(new Error(error), { status, extra });
const rows = ({ data, error }) => { if (error) throw error; return data || []; };
const balanceOf = async id => Number((rows(await supabaseAdmin.from('users').select('balance').eq('id', id).limit(1))[0] || {}).balance) || 0;

// Adds (or takes) AX only if nothing else changed the balance since it was read.
async function moveAx(id, amount) {
  for (let i = 0; i < 8; i++) {
    const from = await balanceOf(id);
    if (from + amount < 0) throw fail(400, 'Insufficient balance', { balance: from });
    if (rows(await supabaseAdmin.from('users').update({ balance: from + amount }).eq('id', id).eq('balance', from).select('id')).length === 1) return from + amount;
  }
  throw fail(409, 'Your balance is changing right now. Try again.');
}
const logAx = async row => { const { error } = await supabaseAdmin.from('transactions').insert(row); if (error) console.warn('[ai match] log:', error.message); };
const send = fn => async (req, res) => {
  try { return res.json({ success: true, ...(await fn(req)) }); } catch (err) {
    if (err.status) return res.status(err.status).json({ success: false, error: err.message, ...err.extra });
    console.error('AI match error:', err.message);
    return res.status(500).json({ success: false, error: 'Could not reach your wallet. Try again.' });
  }
};

router.post('/ai-start', send(async req => {
  const id = req.userId, game = gameOf(req.body && req.body.game), wager = Number(req.body && req.body.wager);
  if (!AI_GAMES.includes(game)) throw fail(400, 'Unknown game');
  if (!Number.isInteger(wager) || wager < 5 || wager > 1000) throw fail(400, 'Choose a table between 5 and 1000 AX');
  const won = rows(await supabaseAdmin.from('matches').select('wager').eq('user_id', id).eq('mode', 'ai').eq('result', 'WIN')
    .gte('created_at', new Date(Date.now() - 864e5).toISOString()).limit(1000)).reduce((s, m) => s + (Number(m.wager) || 0), 0);
  const left = Math.max(0, AI_DAILY_WIN - won);
  if (wager > left) {
    throw fail(400, left >= 5 ? `You can win ${left} more AX from the AI today. Pick a smaller table, or play online with no limit.`
      : `You reached today's limit of ${AI_DAILY_WIN} AX won from the AI. Play online with no limit.`, { code: 'AI_LIMIT', left });
  }
  const balance = await moveAx(id, -wager);
  try {
    // One AI match at a time: anything still open was left behind, so it is lost.
    rows(await supabaseAdmin.from('matches').update({ status: 'settled', result: 'LOSS', settled_at: new Date().toISOString() })
      .eq('user_id', id).eq('mode', 'ai').eq('status', 'active').select('id'));
    const match = rows(await supabaseAdmin.from('matches').insert({ user_id: id, game_key: game, mode: 'ai', wager, pot: wager * 2, status: 'active' }).select('id'))[0];
    if (!match) throw new Error('match row missing');
    await logAx({ user_id: id, type: 'wager', game, description: `Match against the AI: ${game}`, wager, pot: wager * 2 });
    return { matchId: match.id, balance };
  } catch (err) {
    await moveAx(id, wager).catch(e => console.error('[ai match] REFUND FAILED', id, wager, e.message));
    throw err;
  }
}));

router.post('/ai-end', send(async req => {
  const id = req.userId, matchId = String((req.body && req.body.matchId) || '').slice(0, 60), result = String((req.body && req.body.result) || '').toUpperCase();
  if (!['WIN', 'DRAW', 'LOSS'].includes(result)) throw fail(400, 'Unknown result');
  const mine = () => supabaseAdmin.from('matches');
  const match = rows(await mine().select('id, game_key, wager, pot, status, created_at').eq('id', matchId).eq('user_id', id).eq('mode', 'ai').limit(1))[0];
  if (!match) throw fail(404, 'Match not found');
  if (match.status !== 'active') return { balance: await balanceOf(id), already: true };
  if (result === 'WIN' && Date.now() - Date.parse(match.created_at) < AI_MIN_MATCH_MS) throw fail(400, 'That match was too short to count');
  // Whoever closes the row first settles it; a repeated report changes nothing.
  const closed = rows(await mine().update({ status: 'settled', result, settled_at: new Date().toISOString() }).eq('id', match.id).eq('status', 'active').select('id'));
  if (!closed.length) return { balance: await balanceOf(id), already: true };
  const back = result === 'WIN' ? Number(match.pot) || 0 : result === 'DRAW' ? Number(match.wager) || 0 : 0;
  let balance;
  try { balance = back ? await moveAx(id, back) : await balanceOf(id); } catch (err) {
    if (back) await mine().update({ status: 'active', result: null, settled_at: null }).eq('id', match.id); // let the page report it again
    throw err;
  }
  await logAx({ user_id: id, type: result === 'WIN' ? 'win' : result === 'DRAW' ? 'refund' : 'loss', game: match.game_key, description: `${result === 'WIN' ? 'Won' : result === 'DRAW' ? 'Drew' : 'Lost'} against the AI: ${match.game_key}`, wager: match.wager, pot: match.pot, result: result.toLowerCase() });
  return { balance, paid: back };
}));

router.post('/password', async (req, res) => {
  try {
    const current = String((req.body && req.body.current) || ''), next = String((req.body && req.body.next) || '');
    if (next.length < 6 || next.length > 72) return res.status(400).json({ success: false, error: 'Use at least 6 characters for your password.' });
    const { data: u, error } = await supabaseAdmin.from('users').select('password_hash').eq('id', req.userId).single();
    if (error) throw error;
    const right = await bcrypt.compare(current, u.password_hash || '').catch(() => false);
    if (!right) return res.status(400).json({ success: false, error: 'Your current password is not right.' });
    const { error: saveErr } = await supabaseAdmin.from('users').update({ password_hash: await bcrypt.hash(next, 10) }).eq('id', req.userId);
    if (saveErr) throw saveErr;
    return res.json({ success: true });
  } catch (err) {
    console.error('Password change error:', err);
    return res.status(500).json({ success: false, error: 'Could not change the password' });
  }
});

module.exports = router;
