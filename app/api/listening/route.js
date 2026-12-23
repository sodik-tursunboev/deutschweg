import { guard } from '@/lib/serverAuth';
import { generateText, stripJsonFences } from '@/lib/aiProvider';
import { guideFor, safeLevel } from '@/lib/levelGuide';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SYSTEM = (level) => `You create short German listening scripts for Anna, a Russian-speaking learner at ${level} level.
${guideFor(level)}
Length: A1 40-60 words, A2 60-90, B1 90-130, B2 130-180.
The "script" field must be ENTIRELY IN GERMAN — it will be read aloud by text-to-speech, so no Russian inside it.

Respond with ONLY a raw JSON object (no markdown fences):
{
  "title": "short title in German with Russian translation in parentheses",
  "script": "the German script only, natural spoken style",
  "translation": "full Russian translation of the script",
  "questions": [
    {"question": "a comprehension question in Russian", "options": ["four options in Russian"], "answerIndex": 0}
  ]
}
Always exactly 4 questions.`;

export async function POST(req) {
  try {
    const denied = await guard(req);
    if (denied) return denied;
    const body = await req.json().catch(() => ({}));
    const level = safeLevel(body?.level);
    const topic = (body?.topic || '').trim() || 'простая повседневная ситуация (знакомство, заказ еды, дорога, магазин)';
    const avoid = Array.isArray(body?.avoid) ? body.avoid.filter(Boolean) : [];
    const avoidText = avoid.length ? ` Do NOT reuse these recent titles: ${avoid.join(' | ')}.` : '';

    const raw = await generateText({
      system: SYSTEM(level),
      messages: [{ role: 'user', content: `Topic: ${topic}.${avoidText} (random seed: ${Math.random()})` }],
      temperature: 1,
      maxTokens: 1400,
    });
    return Response.json(JSON.parse(stripJsonFences(raw)));
  } catch (err) {
    console.error('listening route error', err);
    return Response.json({ error: 'Не удалось создать аудио.', details: process.env.NODE_ENV === 'production' ? undefined : err.attempts || [err.message] }, { status: 500 });
  }
}
