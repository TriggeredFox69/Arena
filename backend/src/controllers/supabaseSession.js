/* ==========================================================================
   Supabase session bridge.

   ArenaX logs players in with its own JWT, but the P2P market (orders,
   escrow, trade chat, receipts) runs on Supabase Row Level Security and
   SECURITY DEFINER functions keyed on auth.uid(). This endpoint gives the
   signed-in player a real Supabase session for the SAME user id:

     1. make sure an auth.users row exists with id = public.users.id
        (created once, with a placeholder address; no email is ever sent)
     2. mint a one-time magic-link token for it with the service role
     3. redeem that token for a session and hand the tokens to the browser

   The browser then calls supabase.auth.setSession(), and every P2P call is
   authorised by the database exactly as the migration intends.
   ========================================================================== */

const { createClient } = require('@supabase/supabase-js');
const { supabaseAdmin } = require('../config/supabase');

const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function anonClient() {
  return createClient(url, anonKey || process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false }
  });
}

async function ensureAuthUser(id, username) {
  const { data, error } = await supabaseAdmin.auth.admin.getUserById(id);
  if (!error && data && data.user) return data.user;

  const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
    id,
    email: `u-${id}@players.arenax.local`,
    email_confirm: true,
    user_metadata: { username }
  });
  if (createErr) throw createErr;
  return created.user;
}

async function supabaseSession(req, res) {
  try {
    const authUser = await ensureAuthUser(req.userId, req.username);
    if (!authUser.email) throw new Error('Auth user has no email to sign in with');

    const { data: link, error: linkErr } = await supabaseAdmin.auth.admin.generateLink({
      type: 'magiclink',
      email: authUser.email
    });
    if (linkErr) throw linkErr;
    const tokenHash = link && link.properties && link.properties.hashed_token;
    if (!tokenHash) throw new Error('No token returned');

    const { data: verified, error: verifyErr } = await anonClient().auth.verifyOtp({
      type: 'magiclink',
      token_hash: tokenHash
    });
    if (verifyErr) throw verifyErr;
    const session = verified && verified.session;
    if (!session) throw new Error('No session returned');

    return res.json({
      success: true,
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      expires_at: session.expires_at,
      user_id: session.user.id
    });
  } catch (err) {
    console.error('supabase-session error:', err && err.message ? err.message : err);
    return res.status(500).json({ success: false, message: 'Could not open a trading session' });
  }
}

module.exports = { supabaseSession };
