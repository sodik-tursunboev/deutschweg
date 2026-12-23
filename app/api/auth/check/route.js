import { serverDb } from '@/lib/supabaseServer';
import { SESSION_COOKIE, SESSION_TTL, createToken, cookieHeader } from '@/lib/session';
import { clientIp, hit, reset, tooMany } from '@/lib/rateLimit';
import { parseUserAgent } from '@/lib/parseUserAgent';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function logVisit(db, req) {
  try {
    const ua = req.headers.get('user-agent') || '';
    const { device, browser, os } = parseUserAgent(ua);
    const city = req.headers.get('x-vercel-ip-city');
    await db.from('login_history').insert({
      device, browser, os,
      city: city ? decodeURIComponent(city) : null,
      country: req.headers.get('x-vercel-ip-country') || null,
      ip: clientIp(req),
      user_agent: ua.slice(0, 400),
    });
  } catch (err) {
    console.error('login_history insert failed', err?.message);
  }
}

export async function POST(req) {
  const ip = clientIp(req);
  const limit = hit('login', ip);
  if (!limit.ok) return tooMany(limit.retryAfter);

  try {
    const body = await req.json().catch(() => ({}));
    const username = String(body.username || '').trim().slice(0, 100);
    const password = String(body.password || '').slice(0, 200);
    if (!username || !password) return Response.json({ error: 'Введи логин и пароль.' }, { status: 400 });
    // Second limit per account, so rotating IPs can't brute-force one user.
    const userLimit = hit('login-user', username.toLowerCase(), { limit: 20 });
    if (!userLimit.ok) return tooMany(userLimit.retryAfter);

    const db = serverDb();
    if (!db) return Response.json({ error: 'На сервере не настроены ключи Supabase.' }, { status: 500 });

    const { data: isValid, error } = await db.rpc('check_login', { p_username: username, p_password: password });
    if (error) {
      console.error('check_login failed', error.message);
      return Response.json({ error: 'Вход ещё не настроен в базе данных. Запусти supabase_setup.sql.' }, { status: 500 });
    }
    if (!isValid) return Response.json({ error: 'Неверное имя пользователя или пароль.' }, { status: 401 });

    reset('login', ip);
    reset('login-user', username.toLowerCase());
    await logVisit(db, req);
    const token = await createToken('user', SESSION_TTL);
    const res = Response.json({ ok: true, username });
    res.headers.set('Set-Cookie', cookieHeader(SESSION_COOKIE, token, SESSION_TTL));
    return res;
  } catch (err) {
    console.error('auth check error', err);
    const msg = /AUTH_SECRET/.test(err?.message) ? 'На сервере не задан AUTH_SECRET.' : 'Что-то пошло не так. Попробуй снова.';
    return Response.json({ error: msg }, { status: 500 });
  }
}
