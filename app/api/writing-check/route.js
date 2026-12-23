import { guard } from '@/lib/serverAuth';
import { generateText, stripJsonFences } from '@/lib/aiProvider';
import { safeLevel } from '@/lib/levelGuide';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SYSTEM = (level) => `You are a warm, patient German teacher checking a Russian-speaking learner's (level ${level}) attempt at German writing.
Write ALL feedback in Russian. Be encouraging but honest about real mistakes (cases, word order, articles, verb position).

Respond with ONLY a raw JSON object:
{
  "correct": true or false,
  "correctedDe": "a natural, correct German version",
  "feedbackRu": "1-3 short sentences in Russian: what was right, what to fix, kindly",
  "score": 0 to 100
}`;

export async function POST(req) {
  try {
    const denied = await guard(req);
    if (denied) return denied;
    const body = await req.json().catch(() => ({}));
    const { targetDe, targetRu, mustInclude, userAnswer, mode, level } = body || {};
    if (!userAnswer || !userAnswer.trim()) {
      return Response.json({ error: 'Ответ не введён.' }, { status: 400 });
    }
    if (userAnswer.length > 1500) {
      return Response.json({ error: 'Ответ слишком длинный.' }, { status: 400 });
    }

    const context = mode === 'compose'
      ? `The learner was asked to write their own German text. Expected to include: ${(mustInclude || []).join(', ')}.\nTask (in Russian): ${targetRu || ''}`
      : `The learner was asked to translate this Russian sentence into German: "${targetRu}"\nReference German translation: "${targetDe}"`;

    const raw = await generateText({
      system: SYSTEM(safeLevel(level)),
      messages: [{ role: 'user', content: `${context}\n\nLearner's German attempt: "${userAnswer.trim()}"` }],
      temperature: 0.5,
      maxTokens: 700,
    });
    return Response.json(JSON.parse(stripJsonFences(raw)));
  } catch (err) {
    console.error('writing-check error', err);
    return Response.json({ error: 'Не удалось проверить.', details: process.env.NODE_ENV === 'production' ? undefined : err.attempts || [err.message] }, { status: 500 });
  }
}
