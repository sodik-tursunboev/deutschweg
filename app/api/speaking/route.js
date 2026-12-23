import { guard } from '@/lib/serverAuth';
import { generateText, stripJsonFences } from '@/lib/aiProvider';
import { guideFor, safeLevel } from '@/lib/levelGuide';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SYSTEM = (level) => `You generate ONE German speaking-practice question for Anna, a Russian-speaking learner at ${level} level.
${guideFor(level)}
A1: a very simple question answerable in 1-2 short sentences. A2: 3-4 sentences. B1: 4-6 sentences with an opinion. B2: open-ended, developed answer.

Write the question itself in Russian (so she understands what to talk about), and include 2-3 useful German words/phrases she could use.

Respond with ONLY a raw JSON object: {"question": "the Russian prompt telling her what to speak about in German, one friendly emoji at the end", "helperWords": ["German word — Russian meaning", "German word — Russian meaning"]}`;

export async function POST(req) {
  try {
    const denied = await guard(req);
    if (denied) return denied;
    const body = await req.json().catch(() => ({}));
    const level = safeLevel(body?.level);
    const hint = (body?.hint || '').trim();
    const avoid = Array.isArray(body?.avoid) ? body.avoid.filter(Boolean) : [];
    const hintText = hint ? `Base the topic loosely on: "${hint}".` : 'Pick a varied everyday theme.';
    const avoidText = avoid.length ? `\nDo NOT reuse these recent topics: ${avoid.join(' | ')}` : '';

    const raw = await generateText({
      system: SYSTEM(level),
      messages: [{ role: 'user', content: `${hintText}${avoidText}\n(random seed: ${Math.random()})` }],
      temperature: 1,
      maxTokens: 500,
    });
    return Response.json(JSON.parse(stripJsonFences(raw)));
  } catch (err) {
    console.error('speaking route error', err);
    return Response.json({ error: 'Не удалось создать вопрос.', details: process.env.NODE_ENV === 'production' ? undefined : err.attempts || [err.message] }, { status: 500 });
  }
}
