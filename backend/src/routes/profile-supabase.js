/* ==========================================================================
   ARENAX - PROFILE ROUTES
   GET  /api/profile/me      fresh account data + avatar URL (any device)
   POST /api/profile/avatar  { dataUrl } upload a new profile picture
   DELETE /api/profile/avatar remove it
   ========================================================================== */

const express = require('express');
const router = express.Router();
const { supabaseAdmin } = require('../config/supabase');
const authMiddleware = require('../middleware/auth');
const {
  AVATAR_BUCKET, shortUidOf, ensureAvatarBucket, avatarPath, avatarPublicUrl, avatarFor
} = require('../utils/userLookup');

router.use(authMiddleware);

router.get('/me', async (req, res) => {
  try {
    const { data: u, error } = await supabaseAdmin.from('users')
      .select('id, username, email, balance, wins, losses, created_at')
      .eq('id', req.userId).single();
    if (error) throw error;
    const avatarUrl = await avatarFor(req.userId);
    return res.json({
      success: true,
      user: {
        id: u.id, uid: shortUidOf(u.id), username: u.username, email: u.email,
        coins: u.balance, balance: u.balance, wins: u.wins, losses: u.losses,
        gamesPlayed: (u.wins || 0) + (u.losses || 0), joinedDate: u.created_at
      },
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

module.exports = router;
