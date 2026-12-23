import { guard } from '@/lib/serverAuth';
import { generateText, stripJsonFences } from '@/lib/aiProvider';
import { guideFor, safeLevel } from '@/lib/levelGuide';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SYSTEM = (level) => `You create short German reading lessons for Anna, a Russian-speaking learner at ${level} level.
${guideFor(level)}
Length: A1 60-90 words, A2 90-130, B1 130-180, B2 180-240.

Respond with ONLY a raw JSON object (no markdown fences):
{
  "title": "short title in German, with Russian translation in parentheses",
  "passage": "the German reading text, formatted with Russian translations as described above",
  "questions": [
    {"question": "a comprehension question written in Russian", "options": ["four short answer options in Russian"], "answerIndex": 0}
  ]
}
Always exactly 4 questions, each with exactly 4 options and one correct answerIndex (0-3).`;

export async function POST(req) {
  try {
    const denied = await guard(req);
    if (denied) return denied;
    const body = await req.json().catch(() => ({}));
    const level = safeLevel(body?.level);
    const topic = (body?.topic || '').trim() || 'повседневная жизнь (семья, еда, дом, работа, покупки)';
    const avoid = Array.isArray(body?.avoid) ? body.avoid.filter(Boolean) : [];
    const avoidText = avoid.length ? ` Do NOT reuse or closely resemble these recent titles: ${avoid.join(' | ')}.` : '';

    const raw = await generateText({
      system: SYSTEM(level),
      messages: [{ role: 'user', content: `Topic: ${topic}.${avoidText} (random seed: ${Math.random()})` }],
      temperature: 1,
      maxTokens: 1600,
    });
    return Response.json(JSON.parse(stripJsonFences(raw)));
  } catch (err) {
    console.error('reading route error', err);
    return Response.json({ error: 'Не удалось создать текст.', details: process.env.NODE_ENV === 'production' ? undefined : err.attempts || [err.message] }, { status: 500 });
  }
}
