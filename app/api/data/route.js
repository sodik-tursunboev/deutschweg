import { serverDb } from '@/lib/supabaseServer';
import { guard } from '@/lib/serverAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// The only tables and columns the browser may touch, through a signed session.
const TABLES = {
  'vocabulary': ['id', 'word', 'meaning', 'created_at'],
  'mistakes': ['id', 'type', 'question', 'correct_answer', 'user_answer', 'created_at'],
  'chat_messages': ['id', 'role', 'text', 'created_at'],
  'practice_sessions': ['id', 'type', 'score', 'total', 'topic', 'level', 'created_at'],
  'vocab_topics': ['id', 'de_title', 'ru_title', 'emoji', 'level', 'items', 'created_at'],
};
const bad = (error) => Response.json({ error }, { status: 400 });

export async function POST(req) {
  const denied = await guard(req, 'db');
  if (denied) return denied;
  const q = await req.json().catch(() => null);
  const allowed = q && Object.prototype.hasOwnProperty.call(TABLES, q.table) ? TABLES[q.table] : null;
  if (!allowed) return bad('Unknown table.');
  const known = (c) => typeof c === 'string' && allowed.includes(c);
  if (q.eq && !(Array.isArray(q.eq) && known(q.eq[0]) && ['string', 'number'].includes(typeof q.eq[1]))) return bad('Bad filter.');

  const db = serverDb();
  if (!db) return Response.json({ error: 'Supabase is not configured.' }, { status: 503 });

  let run;
  if (q.op === 'select') {
    const columns = q.columns === '*' ? allowed : String(q.columns).split(',').map((c) => c.trim());
    if (!columns.every(known)) return bad('Unknown column.');
    run = db.from(q.table).select(columns.join(', '));
    if (q.eq) run = run.eq(q.eq[0], q.eq[1]);
    if (q.order) {
      if (!Array.isArray(q.order) || !known(q.order[0])) return bad('Bad order.');
      run = run.order(q.order[0], { ascending: q.order[1] !== false });
    }
    run = run.limit(Math.min(Math.max(1, Number(q.limit) || 1000), 1000));
  } else if (q.op === 'insert') {
    const rows = Array.isArray(q.values) ? q.values : [q.values];
    if (!rows.length || rows.length > 50) return bad('Bad rows.');
    const clean = [];
    for (const row of rows) {
      if (!row || typeof row !== 'object' || !Object.keys(row).every((k) => known(k) && k !== 'id' && k !== 'created_at')) return bad('Unknown column.');
      clean.push(Object.fromEntries(Object.entries(row).map(([k, v]) => [k, typeof v === 'string' ? v.slice(0, 8000) : ['number', 'boolean'].includes(typeof v) ? v : null])));
    }
    run = db.from(q.table).insert(clean);
  } else if (q.op === 'delete') {
    if (!q.eq) return bad('A delete needs a filter.');
    run = db.from(q.table).delete().eq(q.eq[0], q.eq[1]);
  } else return bad('Unknown operation.');

  const { data, error } = await run;
  if (error) {
    console.error(`data ${q.op} ${q.table} failed`, error.message);
    return Response.json({ error: 'Database error.' }, { status: 500 });
  }
  return Response.json({ data: data ?? null });
}
