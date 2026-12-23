import { guard } from '@/lib/serverAuth';
import { generateText, stripJsonFences } from '@/lib/aiProvider';
import { guideFor, safeLevel } from '@/lib/levelGuide';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SYSTEM_TRANSLATE = (level) => `You write ONE German practice sentence for a Russian-speaking learner at level ${level}, for a TRANSLATION exercise.
${guideFor(level)}
Respond with ONLY a raw JSON object: {"de": "the German sentence", "ru": "accurate Russian translation", "hint": "one short grammar or vocabulary note in Russian"}`;

const SYSTEM_COMPOSE = (level) => `You give a Russian-speaking German learner at level ${level} ONE short writing prompt, asking them to compose their own original German sentence or short paragraph.
${guideFor(level)}
Respond with ONLY a raw JSON object: {"promptRu": "instructions in Russian describing what to write in German", "mustInclude": ["1-2 German words/phrases to use"], "hint": "one short helpful note in Russian"}`;

export async function POST(req) {
  try {
    const denied = await guard(req);
    if (denied) return denied;
    const body = await req.json().catch(() => ({}));
    const level = safeLevel(body?.level);
    const mode = body?.mode === 'compose' ? 'compose' : 'translate';
    const system = mode === 'compose' ? SYSTEM_COMPOSE(level) : SYSTEM_TRANSLATE(level);

    const raw = await generateText({
      system,
      messages: [{ role: 'user', content: `Generate one, level ${level}. (random seed: ${Math.random()})` }],
      temperature: 1,
      maxTokens: 500,
    });
    const parsed = JSON.parse(stripJsonFences(raw));
    return Response.json({ ...parsed, mode, level });
  } catch (err) {
    console.error('writing route error', err);
    return Response.json({ error: 'Не удалось создать задание.', details: process.env.NODE_ENV === 'production' ? undefined : err.attempts || [err.message] }, { status: 500 });
  }
}
