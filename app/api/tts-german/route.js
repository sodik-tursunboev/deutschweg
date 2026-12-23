import { guard } from '@/lib/serverAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Real German text-to-speech, server-proxied. Primary voice source, because
// browser voices are too inconsistent across devices to guarantee a correct
// German accent. No API key needed.
export async function GET(req) {
  try {
    const denied = await guard(req);
    if (denied) return denied;

    const { searchParams } = new URL(req.url);
    const text = (searchParams.get('text') || '').trim();
    if (!text) return Response.json({ error: 'Нужен текст.' }, { status: 400 });
    if (text.length > 250) return Response.json({ error: 'Текст слишком длинный.' }, { status: 400 });

    const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=de&client=tw-ob&q=${encodeURIComponent(text)}`;
    const res = await fetch(ttsUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
      },
    });
    if (!res.ok) return Response.json({ error: 'Озвучка временно недоступна.' }, { status: 502 });

    const audioBuffer = await res.arrayBuffer();
    return new Response(audioBuffer, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch (err) {
    console.error('tts-german error', err);
    return Response.json({ error: 'Ошибка озвучки.' }, { status: 500 });
  }
}
