import { SESSION_COOKIE, cookieHeader } from '@/lib/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST() {
  const res = Response.json({ ok: true });
  res.headers.set('Set-Cookie', cookieHeader(SESSION_COOKIE, '', 0));
  return res;
}
