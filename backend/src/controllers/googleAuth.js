/* Continue with Google.
 * The browser gets an ID token from Google Identity Services and posts it here.
 * We check it with Google, then:
 *   mode 'signup': create the player if the Gmail is new, otherwise just sign them in;
 *   mode 'login' : sign in only if an ArenaX account already uses this Gmail.
 * Needs GOOGLE_CLIENT_ID (the Web client ID from Google Cloud) in the environment. */
const crypto = require('crypto');
const { normalizeEmail } = require('validator');
const User = require('../models/User');
const { generateToken } = require('../utils/jwt');
const { recordActivity } = require('../utils/activity');

// The Web client ID is public (every browser receives it). An env var still overrides it.
const DEFAULT_CLIENT_ID = '579951423050-0bb05tngkbhakreej4b6v3ds7jj6vhil.apps.googleusercontent.com';
const clientId = () => (process.env.GOOGLE_CLIENT_ID || DEFAULT_CLIENT_ID).trim();

exports.googleConfig = (req, res) => {
  res.json({ success: true, clientId: clientId() || null });
};

async function verifyIdToken(idToken) {
  const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken));
  if (!r.ok) return null;
  const t = await r.json();
  const issOk = t.iss === 'accounts.google.com' || t.iss === 'https://accounts.google.com';
  const fresh = Number(t.exp) * 1000 > Date.now();
  const verified = t.email_verified === true || t.email_verified === 'true';
  if (t.aud !== clientId() || !issOk || !fresh || !verified || !t.email) return null;
  return t;
}

async function findByEmail(raw) {
  const lower = String(raw).trim().toLowerCase();
  const normal = normalizeEmail(lower) || lower; // same rule the email sign-up form uses
  return (await User.findOne({ email: normal })) || (normal !== lower ? await User.findOne({ email: lower }) : null);
}

async function freeUsername(seed) {
  let base = String(seed || '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20);
  if (base.length < 3) base = 'player';
  if (!(await User.findOne({ username: base }))) return base;
  for (let i = 0; i < 8; i++) {
    const name = base.slice(0, 20) + Math.floor(100 + Math.random() * 9900);
    if (!(await User.findOne({ username: name }))) return name;
  }
  return base.slice(0, 16) + Date.now().toString(36).slice(-6);
}

exports.googleAuth = async (req, res, next) => {
  try {
    if (!clientId()) return res.status(503).json({ success: false, message: 'Google sign-in is not set up yet.' });
    const { credential, mode } = req.body || {};
    if (!credential) return res.status(400).json({ success: false, message: 'Missing Google credential.' });

    const g = await verifyIdToken(credential);
    if (!g) return res.status(401).json({ success: false, message: 'Google could not confirm this account. Try again.' });

    let user = await findByEmail(g.email);
    let created = false;

    if (!user) {
      if (mode !== 'signup') {
        return res.status(404).json({ success: false, code: 'NO_ACCOUNT', message: 'No ArenaX account uses this Gmail yet. Sign up with Google first.' });
      }
      const email = normalizeEmail(g.email.toLowerCase()) || g.email.toLowerCase();
      const username = await freeUsername(g.given_name || g.name || g.email.split('@')[0]);
      // Google players never type a password; store a random one so the column stays filled.
      user = await User.create({ username, email, phone: null, password: crypto.randomBytes(24).toString('hex') });
      created = true;
    }
    if (!user.isActive) return res.status(403).json({ success: false, message: 'Account has been deactivated' });

    recordActivity(user.id, created ? 'register' : 'login', { username: user.username, email: user.email, method: 'google' });
    res.status(created ? 201 : 200).json({
      success: true,
      created,
      message: created ? 'Account created' : 'Login successful',
      token: generateToken(user._id),
      user: user.getPublicProfile()
    });
  } catch (error) {
    next(error);
  }
};
