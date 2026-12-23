import { DEV_COOKIE, DEV_TTL, createToken, cookieHeader } from '@/lib/session';
import { clientIp, hit, reset, tooMany } from '@/lib/rateLimit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function digest(s) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
}

/** Constant-time comparison (hash first so lengths always match). */
async function samePin(a, b) {
  const [x, y] = await Promise.all([digest(a), digest(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

export async function POST(req) {
  const ip = clientIp(req);
  const limit = hit('dev', ip, { limit: 5, windowMs: 30 * 60 * 1000 });
  if (!limit.ok) return tooMany(limit.retryAfter);

  try {
    const { pin } = await req.json().catch(() => ({}));
    const real = process.env.DEV_PIN;
    if (!real) return Response.json({ error: 'DEV_PIN не настроен на сервере.' }, { status: 500 });
    if (!(await samePin(String(pin ?? ''), String(real)))) return Response.json({ error: 'Неверный PIN.' }, { status: 401 });

    reset('dev', ip);
    const res = Response.json({ ok: true });
    res.headers.set('Set-Cookie', cookieHeader(DEV_COOKIE, await createToken('dev', DEV_TTL), DEV_TTL));
    return res;
  } catch (err) {
    console.error('dev-auth error', err);
    return Response.json({ error: 'Ошибка.' }, { status: 500 });
  }
}
