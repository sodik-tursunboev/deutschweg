// German pronunciation.
//
// Primary source is the server TTS proxy (/api/tts-german) — a real German
// voice engine that sounds the same on every device. Browser voices are only
// an offline fallback, since their availability varies wildly by device/OS.
//
// IMPORTANT: the underlying TTS engine only accepts ~200 characters per
// request. Listening scripts are far longer than that, so long text is split
// into sentence-sized chunks and played back-to-back. Without this, every
// listening exercise failed outright.

const audioCache = new Map();
let currentAudio = null;
let playToken = 0; // invalidates an in-flight sequence when the user hits stop

const MAX_CHUNK = 180;

/** Splits text into ≤MAX_CHUNK pieces, breaking at sentence ends where
 *  possible so the speech doesn't cut mid-thought. */
export function chunkText(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= MAX_CHUNK) return [clean];

  const sentences = clean.match(/[^.!?]+[.!?]*\s*/g) || [clean];
  const chunks = [];
  let buffer = '';

  for (const sentence of sentences) {
    if ((buffer + sentence).length <= MAX_CHUNK) {
      buffer += sentence;
      continue;
    }
    if (buffer) chunks.push(buffer.trim());
    if (sentence.length <= MAX_CHUNK) {
      buffer = sentence;
    } else {
      // A single sentence longer than the limit — split on word boundaries.
      let rest = sentence;
      while (rest.length > MAX_CHUNK) {
        let cut = rest.lastIndexOf(' ', MAX_CHUNK);
        if (cut <= 0) cut = MAX_CHUNK;
        chunks.push(rest.slice(0, cut).trim());
        rest = rest.slice(cut);
      }
      buffer = rest;
    }
  }
  if (buffer.trim()) chunks.push(buffer.trim());
  return chunks.filter(Boolean);
}

function getVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  return window.speechSynthesis.getVoices();
}

function findGermanVoice(voices) {
  return (
    voices.find((v) => v.lang?.toLowerCase().replace('_', '-') === 'de-de') ||
    voices.find((v) => v.lang?.toLowerCase().startsWith('de')) ||
    voices.find((v) => /german|deutsch/i.test(v.name || '')) ||
    null
  );
}

function waitForVoices() {
  return new Promise((resolve) => {
    const existing = getVoices();
    if (existing.length > 0) return resolve(existing);
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return resolve([]);
    let settled = false;
    const finish = (list) => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.onvoiceschanged = null;
      clearTimeout(timer);
      resolve(list);
    };
    window.speechSynthesis.onvoiceschanged = () => finish(getVoices());
    const timer = setTimeout(() => finish(getVoices()), 1500);
  });
}

export function warmUpGermanVoice() {
  waitForVoices();
}

export function stopSpeaking() {
  playToken += 1; // any running sequence sees a stale token and halts
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel();
}

async function fetchChunkUrl(text) {
  const cached = audioCache.get(text);
  if (cached) return cached;
  const res = await fetch(`/api/tts-german?text=${encodeURIComponent(text)}`);
  if (!res.ok) throw new Error('tts unavailable');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  audioCache.set(text, url);
  return url;
}

function playUrl(url, rate) {
  return new Promise((resolve, reject) => {
    const audio = new Audio(url);
    audio.playbackRate = rate;
    currentAudio = audio;
    audio.onended = resolve;
    audio.onerror = () => reject(new Error('playback failed'));
    audio.play().catch(reject);
  });
}

async function speakWithBrowser(text, rate) {
  const voices = await waitForVoices();
  const voice = findGermanVoice(voices);
  if (!voice) return { ok: false, reason: 'На этом устройстве не найден немецкий голос. Попробуйте браузер Chrome.' };
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'de-DE';
  utter.rate = rate * 0.9;
  utter.voice = voice;
  window.speechSynthesis.speak(utter);
  return { ok: true };
}

/**
 * Speaks German text with a real German accent. Handles text of any length
 * by chunking. Returns { ok, reason } so callers can tell the user honestly
 * rather than failing silently.
 */
export async function speakGerman(text, rate = 1) {
  const chunks = chunkText(text);
  if (chunks.length === 0) return { ok: false, reason: 'Нет текста для озвучки.' };

  stopSpeaking();
  const myToken = playToken;

  try {
    for (const chunk of chunks) {
      if (myToken !== playToken) return { ok: true }; // user pressed stop
      const url = await fetchChunkUrl(chunk);
      if (myToken !== playToken) return { ok: true };
      await playUrl(url, rate);
    }
    return { ok: true };
  } catch {
    if (myToken !== playToken) return { ok: true };
    return speakWithBrowser(chunks.join(' '), rate);
  }
}
