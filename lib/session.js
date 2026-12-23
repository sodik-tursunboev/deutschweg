// Signed, expiring session tokens. Works in both the Edge middleware and
// Node API routes (Web Crypto only, no Node-specific modules).
//
// Token: "<kind>.<expiresUnix>.<base64url HMAC-SHA256 of "kind.expires">"
// A cookie can no longer be forged by typing `deutschweg_auth=1` in devtools.

export const SESSION_COOKIE = 'deutschweg_auth';
export const DEV_COOKIE = 'dev_auth';
export const SESSION_TTL = 60 * 60 * 24 * 14; // 14 days
export const DEV_TTL = 60 * 60 * 12;

const enc = new TextEncoder();
let keyPromise = null;

/** Server-only secret. AUTH_SECRET is preferred; otherwise derived from other
 *  server-only secrets so existing deployments keep working. */
function secretMaterial() {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  const parts = [
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.GEMINI_API_KEY,
    process.env.GROQ_API_KEY,
    process.env.DEV_PIN,
  ].filter(Boolean);
  return parts.length ? `derived:${parts.join('|')}` : null;
}

function getKey() {
  if (!keyPromise) {
    const material = secretMaterial();
    if (!material) return null;
    keyPromise = crypto.subtle.importKey('raw', enc.encode(material), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  }
  return keyPromise;
}

function b64url(buf) {
  let s = '';
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function sign(payload) {
  const key = await getKey();
  if (!key) throw new Error('AUTH_SECRET is not configured');
  return b64url(await crypto.subtle.sign('HMAC', key, enc.encode(payload)));
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function createToken(kind, ttlSeconds) {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${kind}.${exp}`;
  return `${payload}.${await sign(payload)}`;
}

export async function verifyToken(token, kind) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== kind) return false;
  const exp = Number(parts[1]);
  if (!Number.isFinite(exp) || exp < Date.now() / 1000) return false;
  try {
    return safeEqual(parts[2], await sign(`${parts[0]}.${parts[1]}`));
  } catch {
    return false;
  }
}

export function cookieHeader(name, value, maxAge) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${name}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure}`;
}

export function readCookie(req, name) {
  const header = req.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() !== name) continue;
    try { return decodeURIComponent(part.slice(idx + 1).trim()); } catch { return null; }
  }
  return null;
}
