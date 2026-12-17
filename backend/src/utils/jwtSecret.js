/* ==========================================================================
   ARENAX BACKEND - JWT SECRET RESOLUTION
   This repo is public, so a hardcoded fallback secret would let anyone forge
   a login token. When JWT_SECRET is missing (or still a known placeholder),
   derive one from the Supabase service role key, which is server-only and
   already required. It is stable across serverless instances.
   ========================================================================== */

const crypto = require('crypto');

// Values that have been published in this repo and must never sign tokens.
const PUBLIC_VALUES = new Set([
  'dev_secret_change_me',
  'your_secure_jwt_secret_at_least_32_chars',
  'your_jwt_secret_key_change_this_in_production'
]);

function ensureJwtSecret() {
  const current = (process.env.JWT_SECRET || '').trim();
  if (current && !PUBLIC_VALUES.has(current)) return process.env.JWT_SECRET;

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) {
    throw new Error('Set JWT_SECRET (or SUPABASE_SERVICE_ROLE_KEY) in environment variables.');
  }

  console.warn('[auth] JWT_SECRET is missing or a placeholder; deriving one from the service role key.');
  process.env.JWT_SECRET = crypto
    .createHmac('sha256', serviceKey)
    .update('arenax-jwt-secret-v1')
    .digest('hex');
  return process.env.JWT_SECRET;
}

module.exports = { ensureJwtSecret };
