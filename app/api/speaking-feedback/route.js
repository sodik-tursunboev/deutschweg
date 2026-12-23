import { guard } from '@/lib/serverAuth';
import { generateText, stripJsonFences } from '@/lib/aiProvider';
import { safeLevel } from '@/lib/levelGuide';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SYSTEM = (level) => `You are a warm, encouraging German teacher giving feedback to Anna, a Russian-speaking learner at ${level} level, based on a speech-to-text transcript of her spoken German.
The transcript may contain small speech-recognition errors — be forgiving of obvious transcription glitches and focus on her actual language use.
Write ALL feedback in Russian.

Respond with ONLY a raw JSON object:
{
  "corrected": "a natural, correct German version of what she was trying to say",
  "strengths": "1-2 sentences in Russian on what she did well",
  "improvements": "1-2 sentences in Russian on the single most useful thing to fix",
  "encouragement": "one short encouraging sentence in Russian with an emoji"
}`;

export async function POST(req) {
  try {
    const denied = await guard(req);
    if (denied) return denied;
    const { topic, transcript, level } = await req.json();
    if (!transcript || transcript.trim().length < 3) {
      return Response.json({ error: 'Речь не распознана. Попробуйте ещё раз. 🎤' }, { status: 400 });
    }

    const raw = await generateText({
      system: SYSTEM(safeLevel(level)),
      messages: [{ role: 'user', content: `Тема: ${topic}\n\nЧто сказала Анна: ${transcript}` }],
      temperature: 0.5,
      maxTokens: 700,
    });
    return Response.json(JSON.parse(stripJsonFences(raw)));
  } catch (err) {
    console.error('speaking-feedback error', err);
    return Response.json({ error: 'Не удалось проверить ответ.', details: process.env.NODE_ENV === 'production' ? undefined : err.attempts || [err.message] }, { status: 500 });
  }
}
