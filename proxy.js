import { NextResponse } from 'next/server';
import { SESSION_COOKIE, verifyToken } from '@/lib/session';

// Paths reachable without the learner's session. /login-history has its own
// developer PIN; /api/login-history checks the signed developer cookie itself.
const PUBLIC = ['/art', '/sara', '/login', '/login-history', '/api/auth/check', '/api/dev-auth', '/api/login-history', '/icon', '/icons', '/apple-icon', '/manifest', '/favicon'];

export async function proxy(req) {
  const { pathname } = req.nextUrl;

  // CSRF belt-and-braces (cookies are already SameSite=Lax): a state-changing
  // API call must come from this site's own pages.
  if (pathname.startsWith('/api/') && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const origin = req.headers.get('origin');
    if (origin) {
      let sameSite = false;
      try { sameSite = new URL(origin).host === req.headers.get('host'); } catch { /* malformed */ }
      if (!sameSite) return NextResponse.json({ error: 'Запрос с чужого сайта заблокирован.' }, { status: 403 });
    }
  }
  if (PUBLIC.some((p) => pathname === p || pathname.startsWith(`${p}/`) || pathname.startsWith(`${p}.`))) {
    return NextResponse.next();
  }

  const ok = await verifyToken(req.cookies.get(SESSION_COOKIE)?.value, 'user');
  if (ok) return NextResponse.next();

  // APIs get a real 401 so the app can say "session expired" instead of
  // trying to parse the login page as JSON.
  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Требуется вход в систему.' }, { status: 401 });
  }
  const res = NextResponse.redirect(new URL('/login', req.url));
  if (req.cookies.get(SESSION_COOKIE)) res.cookies.delete(SESSION_COOKIE);
  return res;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image).*)'],
};
