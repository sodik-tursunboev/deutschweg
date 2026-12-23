// Browser-side stand-in for the Supabase client. It has the same query shape, but every call goes
// to /api/data, where the server checks the signed session and a table whitelist. No database
// key ever reaches the browser.
function query(table) {
  const q = { table, op: 'select', columns: '*' };
  const api = {
    select(columns = '*') { q.columns = columns; return api; },
    insert(values) { q.op = 'insert'; q.values = values; return api; },
    delete() { q.op = 'delete'; return api; },
    eq(column, value) { q.eq = [column, value]; return api; },
    order(column, { ascending = true } = {}) { q.order = [column, ascending]; return api; },
    limit(n) { q.limit = n; return api; },
    then(ok, fail) { return run(q).then(ok, fail); },
  };
  return api;
}

async function run(q) {
  try {
    const res = await fetch('/api/data', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(q) });
    const json = await res.json();
    return res.ok ? { data: json.data, error: null } : { data: null, error: { message: json.error || 'Request failed' } };
  } catch (err) {
    return { data: null, error: { message: String(err?.message || err) } };
  }
}

export const supabase = { from: query };
