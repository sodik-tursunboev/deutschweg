import { serverDb } from '@/lib/supabaseServer';
import { isDeveloper } from '@/lib/serverAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

// force-dynamic alone doesn't stop Vercel's edge CDN from caching the HTTP
// response — these explicit headers are what actually prevent stale data.
const NO_CACHE = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
  Pragma: 'no-cache',
  Expires: '0',
};

export async function GET(req) {
  if (!(await isDeveloper(req))) {
    return Response.json({ error: 'Требуется доступ разработчика.' }, { status: 401, headers: NO_CACHE });
  }

  const db = serverDb();
  if (!db) return Response.json({ error: 'Supabase не настроен.' }, { status: 500, headers: NO_CACHE });

  const { data, error } = await db.rpc('get_login_history');
  const debug = {
    serviceKey: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
    rpcError: error ? error.message : null,
    rowsReturned: data ? data.length : 0,
    fetchedAt: new Date().toISOString(),
  };
  if (error) return Response.json({ error: error.message, debug }, { status: 500, headers: NO_CACHE });
  return Response.json({ logins: data || [], debug }, { headers: NO_CACHE });
}
