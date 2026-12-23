import { guard } from '@/lib/serverAuth';
import { generateText, stripJsonFences } from '@/lib/aiProvider';
import { guideFor, safeLevel } from '@/lib/levelGuide';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SYSTEM = (level) => `You create a German vocabulary topic for Anna, a Russian-speaking learner at ${level} level.
${guideFor(level)}
Respond with ONLY a raw JSON object (no markdown fences):
{
  "de_title": "topic name in German",
  "ru_title": "topic name in Russian",
  "emoji": "one relevant emoji",
  "items": [{"de": "German word WITH its article if it's a noun (e.g. 'der Tisch')", "ru": "Russian meaning", "phonetic": "simple Cyrillic pronunciation guide"}]
}
Include exactly 10 items. Always include der/die/das for nouns — this matters enormously in German and learners must memorise it with the word.`;

export async function POST(req) {
  try {
    const denied = await guard(req);
    if (denied) return denied;
    const body = await req.json().catch(() => ({}));
    const level = safeLevel(body?.level);
    const existing = Array.isArray(body?.avoid) ? body.avoid.filter(Boolean) : [];
    const avoidText = existing.length
      ? `\n\nThese topics ALREADY EXIST — do NOT generate any of these or anything closely similar: ${existing.join(', ')}.\nPick something genuinely different.`
      : '';

    const raw = await generateText({
      system: SYSTEM(level),
      messages: [{ role: 'user', content: `Generate one new topic for level ${level}.${avoidText}\n(random seed: ${Math.random()})` }],
      temperature: 1.1,
      maxTokens: 1400,
    });

    const parsed = JSON.parse(stripJsonFences(raw));
    if (!parsed.de_title || !Array.isArray(parsed.items)) throw new Error('Неверный формат ответа AI.');
    return Response.json(parsed);
  } catch (err) {
    console.error('vocab-topic error', err);
    return Response.json({ error: 'Не удалось создать тему.', details: process.env.NODE_ENV === 'production' ? undefined : err.attempts || [err.message] }, { status: 500 });
  }
}
