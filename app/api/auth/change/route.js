import { serverDb } from '@/lib/supabaseServer';
import { isLoggedIn, unauthorized } from '@/lib/serverAuth';
import { clientIp, hit, tooMany } from '@/lib/rateLimit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  if (!(await isLoggedIn(req))) return unauthorized();
  const limit = hit('change', clientIp(req), { limit: 6 });
  if (!limit.ok) return tooMany(limit.retryAfter);

  try {
    const body = await req.json().catch(() => ({}));
    const currentUser = String(body.currentUser || '').trim();
    const currentPass = String(body.currentPass || '');
    const newUser = String(body.newUser || '').trim();
    const newPass = String(body.newPass || '');
    if (!currentUser || !currentPass || !newUser || !newPass) {
      return Response.json({ error: 'Заполни все поля.' }, { status: 400 });
    }
    if (newUser.length > 100 || newPass.length > 200) return Response.json({ error: 'Слишком длинно.' }, { status: 400 });
    if (newPass.length < 6) return Response.json({ error: 'Новый пароль — минимум 6 символов.' }, { status: 400 });

    const db = serverDb();
    if (!db) return Response.json({ error: 'Сервер не настроен.' }, { status: 500 });

    const { data: ok, error } = await db.rpc('change_login', {
      p_current_user: currentUser,
      p_current_pass: currentPass,
      p_new_user: newUser,
      p_new_pass: newPass,
    });
    if (error) {
      console.error('change_login failed', error.message);
      return Response.json({ error: 'Не удалось обновить данные.' }, { status: 500 });
    }
    if (!ok) return Response.json({ error: 'Текущие логин или пароль неверны.' }, { status: 401 });
    return Response.json({ ok: true });
  } catch (err) {
    console.error('auth change error', err);
    return Response.json({ error: 'Что-то пошло не так.' }, { status: 500 });
  }
}
