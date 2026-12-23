// Server-only Supabase client. Uses SUPABASE_SERVICE_ROLE_KEY, which never
// reaches the browser; the database refuses every other key (see supabase_setup.sql).
import { createClient } from '@supabase/supabase-js';

let client;

export function serverDb() {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) {
    client = null;
    return client;
  }
  client = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}
