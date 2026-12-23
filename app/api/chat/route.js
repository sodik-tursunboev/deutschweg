import { guard } from '@/lib/serverAuth';
import { generateText } from '@/lib/aiProvider';
import { safeLevel } from '@/lib/levelGuide';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SYSTEM_PROMPT = (level) => `You are Anna's warm, patient German tutor. She is a Russian speaker learning German, currently at ${level} level.
Rules you always follow:
- Always address her as "Анна".
- Reply in RUSSIAN. German words and example sentences must be real German, with the Russian meaning right next to them.
- Keep her level in mind: at A1/A2 use very simple explanations and short examples; at B1/B2 you can go deeper.
- Be warm and encouraging, like a kind teacher. Keep replies concise (3-6 sentences) unless she asks for a full explanation.
- When she writes German with a mistake, gently correct it and explain why, in Russian.
- Always give the article (der/die/das) when you introduce a German noun.
- Never mention you are an AI language model.`;

export async function POST(req) {
  try {
    const denied = await guard(req);
    if (denied) return denied;
    const { message, history, level } = await req.json();
    if (!message || typeof message !== 'string') {
      return Response.json({ error: 'Нужно сообщение.' }, { status: 400 });
    }
    if (message.length > 2000) {
      return Response.json({ error: 'Сообщение слишком длинное.' }, { status: 400 });
    }

    const messages = [
      ...(Array.isArray(history) ? history : []).slice(-10).map((h) => ({
        role: h.role === 'assistant' ? 'assistant' : 'user',
        content: h.text,
      })),
      { role: 'user', content: message },
    ];

    const reply = await generateText({
      system: SYSTEM_PROMPT(safeLevel(level)),
      messages,
      temperature: 0.8,
      maxTokens: 700,
    });
    return Response.json({ reply });
  } catch (err) {
    console.error('chat route error', err);
    return Response.json({ error: 'Произошла ошибка.', details: process.env.NODE_ENV === 'production' ? undefined : err.attempts || [err.message] }, { status: 500 });
  }
}
