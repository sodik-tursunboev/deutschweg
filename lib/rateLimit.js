// Small in-memory limiter for password/PIN guessing. Per server instance, so
// it is a speed bump rather than a wall, but it turns a script that tries
// thousands of passwords a minute into a few per quarter hour. The database
// functions are also locked to the server key (supabase_setup.sql), so the
// limiter can't be bypassed by calling Supabase directly.
const buckets = new Map();

export function clientIp(req) {
  const h = (n) => req.headers.get(n);
  return (h('x-vercel-forwarded-for') || h('x-forwarded-for') || h('x-real-ip') || 'local').split(',')[0].trim();
}

/** Returns { ok, retryAfter } and counts this attempt. */
export function hit(scope, key, { limit = 8, windowMs = 15 * 60 * 1000 } = {}) {
  const now = Date.now();
  const id = `${scope}:${key}`;
  const b = buckets.get(id);
  if (!b || b.reset < now) {
    buckets.set(id, { count: 1, reset: now + windowMs });
    if (buckets.size > 5000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
    return { ok: true, retryAfter: 0 };
  }
  b.count += 1;
  return b.count <= limit ? { ok: true, retryAfter: 0 } : { ok: false, retryAfter: Math.ceil((b.reset - now) / 1000) };
}

export function reset(scope, key) {
  buckets.delete(`${scope}:${key}`);
}

export function tooMany(retryAfter) {
  const min = Math.max(1, Math.ceil(retryAfter / 60));
  return Response.json(
    { error: `Слишком много попыток. Подожди ${min} мин. и попробуй снова.` },
    { status: 429, headers: { 'Retry-After': String(retryAfter) } }
  );
}
