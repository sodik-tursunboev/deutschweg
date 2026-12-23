import { supabase } from './supabaseClient';

const FAIL_KEY = 'lastLogFailure';

/** Logs one completed practice activity. */
export async function logSession({ type, score = null, total = null, topic = null, level = null }) {
  if (!supabase) return;
  try {
    const { error } = await supabase.from('practice_sessions').insert({ type, score, total, topic, level });
    if (error) {
      try { localStorage.setItem(FAIL_KEY, error.message); } catch {}
      return;
    }
    try { localStorage.removeItem(FAIL_KEY); } catch {}
  } catch (err) {
    try { localStorage.setItem(FAIL_KEY, String(err?.message || err)); } catch {}
  }
}

export function getLastLogFailure() {
  try { return localStorage.getItem(FAIL_KEY); } catch { return null; }
}
