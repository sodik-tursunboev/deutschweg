// Shared text generation: Gemini first (generous free quota), Groq as an
// automatic fallback. Both failures are collected so API routes can report
// exactly which provider failed and why.

async function callGemini({ apiKey, system, messages, temperature = 0.8, maxTokens = 800 }) {
  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents,
        systemInstruction: { parts: [{ text: system }] },
        generationConfig: { temperature, maxOutputTokens: maxTokens },
      }),
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${data?.error?.message || 'request failed'}`);
  const candidate = data?.candidates?.[0];
  const text = candidate?.content?.parts?.[0]?.text?.trim();
  if (!text) throw new Error(`Gemini returned no text (finishReason: ${candidate?.finishReason || 'unknown'})`);
  return text;
}

async function callGroq({ apiKey, system, messages, temperature = 0.8, maxTokens = 800 }) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: 'openai/gpt-oss-120b',
      messages: [{ role: 'system', content: system }, ...messages],
      temperature,
      max_tokens: maxTokens,
      // GPT-OSS emits "reasoning" text by default, which eats the token
      // budget and corrupts JSON parsing. Turning it down/off is required.
      reasoning_effort: 'low',
      include_reasoning: false,
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Groq ${res.status}: ${data?.error?.message || 'request failed'}`);
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('Groq returned an empty response.');
  return text;
}

function isTransient(message) {
  // Rate limits and server-side hiccups are often gone a second later —
  // worth one quick retry before giving up on a provider entirely. Auth
  // failures (401/403) and bad-request errors (400/404) are NOT transient —
  // retrying a wrong API key just wastes time.
  return /\b(429|500|502|503|504)\b/.test(message || '');
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callWithRetry(fn, args, label, attempts) {
  try {
    return await fn(args);
  } catch (err) {
    if (isTransient(err.message)) {
      await sleep(900);
      try {
        return await fn(args);
      } catch (err2) {
        attempts.push(`${label}: ${err2.message} (после повторной попытки)`);
        console.error(`${label} failed twice`, err2.message);
        return null;
      }
    }
    attempts.push(`${label}: ${err.message}`);
    console.error(`${label} failed`, err.message);
    return null;
  }
}

/**
 * Tries Gemini, retries once on a transient error (rate limit / server
 * error), then falls back to Groq with the same retry behaviour. Only
 * throws if every attempt — including both retries — genuinely fails.
 */
export async function generateText({ system, messages, temperature, maxTokens }) {
  const geminiKey = process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;
  const attempts = [];

  if (!geminiKey && !groqKey) {
    const err = new Error('AI service not configured.');
    err.attempts = ['GEMINI_API_KEY: not set', 'GROQ_API_KEY: not set'];
    throw err;
  }

  if (geminiKey) {
    const args = { apiKey: geminiKey, system, messages, temperature, maxTokens };
    const result = await callWithRetry(callGemini, args, 'Gemini', attempts);
    if (result) return result;
  } else {
    attempts.push('Gemini: GEMINI_API_KEY not set');
  }

  if (groqKey) {
    const args = { apiKey: groqKey, system, messages, temperature, maxTokens };
    const result = await callWithRetry(callGroq, args, 'Groq', attempts);
    if (result) return result;
  } else {
    attempts.push('Groq: GROQ_API_KEY not set');
  }

  const finalErr = new Error('Both AI providers failed after retries.');
  finalErr.attempts = attempts;
  throw finalErr;
}

/** Extracts the real JSON object/array even if the model wrapped it in
 *  fences or added stray prose around it. */
export function stripJsonFences(text) {
  let cleaned = text.replace(/```json|```/g, '').trim();
  const fb = cleaned.indexOf('{');
  const fbr = cleaned.indexOf('[');
  let start = -1;
  if (fb === -1) start = fbr;
  else if (fbr === -1) start = fb;
  else start = Math.min(fb, fbr);
  if (start === -1) return cleaned;
  const closer = cleaned[start] === '{' ? '}' : ']';
  const end = cleaned.lastIndexOf(closer);
  if (end === -1 || end < start) return cleaned;
  return cleaned.slice(start, end + 1);
}
