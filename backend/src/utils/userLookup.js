/* ==========================================================================
   Shared helpers: short player UIDs and avatar storage.
   Short UID = "AX" + first 6 hex chars of the account UUID (no dashes).
   Avatars live in a public Supabase Storage bucket, one file per account,
   so the same picture shows on every device the player signs in on.
   ========================================================================== */

const { supabaseAdmin } = require('../config/supabase');

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const AVATAR_BUCKET = 'arenax-public';

function shortUidOf(id) {
  const raw = String(id || '');
  if (!raw) return '';
  if (raw.length <= 8 && !raw.includes('-')) return raw.toUpperCase();
  return ('AX' + raw.replace(/-/g, '').slice(0, 6)).toUpperCase();
}

// Short UID ("AXA3637A") or full UUID -> { id, username } or null.
async function resolveUser(uidStr) {
  const norm = String(uidStr || '').trim();
  if (!norm) return null;

  if (UUID_RE.test(norm)) {
    const { data } = await supabaseAdmin.from('users').select('id, username').eq('id', norm).maybeSingle();
    return data || null;
  }

  if (/^AX[0-9A-F]{6}$/i.test(norm)) {
    const prefix = norm.slice(2).toLowerCase();
    // uuid columns can't be ILIKE'd through PostgREST everywhere, so use a range on the text form.
    const { data: r, error } = await supabaseAdmin
      .from('users').select('id, username')
      .filter('id::text', 'ilike', prefix + '%')
      .limit(2);
    if (!error && r && r.length === 1) return r[0];

    const { data: all } = await supabaseAdmin.from('users').select('id, username').limit(5000);
    const hits = (all || []).filter(u => String(u.id).replace(/-/g, '').toLowerCase().startsWith(prefix));
    return hits.length ? hits[0] : null;
  }
  return null;
}

let bucketReady = null;
function ensureAvatarBucket() {
  if (!bucketReady) {
    bucketReady = (async () => {
      const { data, error } = await supabaseAdmin.storage.getBucket(AVATAR_BUCKET);
      if (data && !error) return true;
      const { error: cErr } = await supabaseAdmin.storage.createBucket(AVATAR_BUCKET, {
        public: true,
        fileSizeLimit: 1024 * 1024
      });
      if (cErr && !/exists/i.test(cErr.message || '')) throw cErr;
      return true;
    })().catch(err => { bucketReady = null; throw err; });
  }
  return bucketReady;
}

function avatarPath(id) { return `avatars/${id}.jpg`; }

function avatarPublicUrl(id, updatedAt) {
  const { data } = supabaseAdmin.storage.from(AVATAR_BUCKET).getPublicUrl(avatarPath(id));
  const v = updatedAt ? Date.parse(updatedAt) || 0 : 0;
  return data.publicUrl + (v ? `?v=${v}` : '');
}

// Map of account id -> avatar URL for every uploaded avatar (or only `ids`).
async function avatarMap(ids) {
  const out = {};
  try {
    const opts = { limit: 1000, sortBy: { column: 'name', order: 'asc' } };
    if (ids && ids.length === 1) opts.search = ids[0];
    const { data, error } = await supabaseAdmin.storage.from(AVATAR_BUCKET).list('avatars', opts);
    if (error || !data) return out;
    const want = ids ? new Set(ids.map(String)) : null;
    for (const f of data) {
      const id = String(f.name || '').replace(/\.jpg$/, '');
      if (!id || (want && !want.has(id))) continue;
      out[id] = avatarPublicUrl(id, f.updated_at || f.created_at);
    }
  } catch (_) { /* no bucket yet: nobody has an avatar */ }
  return out;
}

async function avatarFor(id) {
  const m = await avatarMap([String(id)]);
  return m[String(id)] || null;
}

module.exports = {
  UUID_RE, AVATAR_BUCKET, shortUidOf, resolveUser,
  ensureAvatarBucket, avatarPath, avatarPublicUrl, avatarMap, avatarFor
};
