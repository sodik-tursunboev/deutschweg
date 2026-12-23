// Server-side session checks for API routes. Cookies are signed tokens
// (lib/session.js), so they can't be forged by hand.
import { clientIp, hit, tooMany } from './rateLimit';
import { SESSION_COOKIE, DEV_COOKIE, verifyToken, readCookie } from './session';

export async function isLoggedIn(req) {
  return verifyToken(readCookie(req, SESSION_COOKIE), 'user');
}

export async function isDeveloper(req) {
  return verifyToken(readCookie(req, DEV_COOKIE), 'dev');
}

export function unauthorized() {
  return Response.json({ error: 'Требуется вход в систему.' }, { status: 401 });
}

// Per-route budgets for AI work. Generous for a real learner, but a stuck
// loop or a leaked cookie can't burn the whole free AI quota.
const BUDGETS = {
  ai: { limit: 40, windowMs: 60 * 1000 },
  tts: { limit: 240, windowMs: 60 * 1000 },
  word: { limit: 90, windowMs: 60 * 1000 },
  db: { limit: 300, windowMs: 60 * 1000 },
};

/** Login + rate limit. Returns a Response to send back, or null if allowed. */
export async function guard(req, scope = 'ai') {
  if (!(await isLoggedIn(req))) return unauthorized();
  const b = BUDGETS[scope] || BUDGETS.ai;
  const r = hit(`budget-${scope}`, clientIp(req), b);
  return r.ok ? null : tooMany(r.retryAfter);
}
