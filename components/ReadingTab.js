'use client';

import { useEffect, useState } from 'react';
import { Check, X,  BookOpenText, RefreshCw, CheckCircle2, Search, Volume2 } from '@/components/ui/icons';
import RobotMascot from './RobotMascot';
import Confetti from './Confetti';
import { logSession } from '@/lib/logSession';
import { supabase } from '@/lib/supabaseClient';

import { speakGerman } from '@/lib/speech';
import { friendlyError } from '@/lib/friendlyError';

// The passage mixes German with Russian in two different ways depending on
// level: A1/A2 put a full Russian translation on its own line under each
// German sentence; B1/B2 put small (word) glosses INSIDE a German sentence.
// A naive "drop any line with Cyrillic" filter breaks B1/B2 completely —
// it would delete every sentence just for containing one bracketed gloss.
// Fix: strip bracketed Cyrillic glosses first, THEN only drop a line if
// what's left is still mostly Cyrillic (a genuine standalone translation).
function germanOnly(passage) {
  const lines = String(passage || '').split('\n');
  const kept = [];

  for (const rawLine of lines) {
    // Remove (текст на русском) or [текст на русском] glosses, wherever
    // they appear in the line — this is what B1/B2 uses.
    const stripped = rawLine.replace(/[([][^)\]]*[а-яё][^)\]]*[)\]]/gi, '').replace(/\s{2,}/g, ' ').trim();
    if (!stripped) continue;

    const cyrillic = (stripped.match(/[а-яё]/gi) || []).length;
    const latin = (stripped.match(/[a-zäöüß]/gi) || []).length;
    // If, after removing bracketed glosses, the line is still majority
    // Cyrillic, it was a full standalone translation line (A1/A2 style) —
    // skip it. Otherwise it's a real German sentence, keep it.
    if (cyrillic > 0 && cyrillic >= latin) continue;

    kept.push(stripped);
  }
  return kept.join(' ').trim();
}

function reaction(score, total) {
  const pct = score / total;
  if (pct === 1) return { emoji: '', text: 'Отличный результат, Анна! Ты молодец!' };
  if (pct >= 0.75) return { emoji: '', text: 'Прекрасная работа! Почти идеально!' };
  if (pct >= 0.5) return { emoji: '', text: 'Хорошая попытка! Ещё немного практики — и всё получится!' };
  return { emoji: '', text: 'Неплохо! Давай прочитаем ещё раз и заметим больше деталей!' };
}

export default function ReadingTab({ level }) {
  const [data, setData] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [topic, setTopic] = useState('');
  const [recent, setRecent] = useState([]);
  const [confetti, setConfetti] = useState(false);

  // Switching level should never leave a mismatched-level passage on screen.
  useEffect(() => { setData(null); setSubmitted(false); setAnswers({}); setError(''); }, [level]);

  const generate = async () => {
    setLoading(true); setError(''); setSubmitted(false); setAnswers({});
    try {
      const res = await fetch('/api/reading', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topic.trim(), avoid: recent, level }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(friendlyError(json, 'reading generate', res.status));
      setData(json);
      setRecent((p) => [json.title, ...p].slice(0, 4));
    } catch (err) {
      setError(err.message || 'Не удалось загрузить текст.');
    } finally { setLoading(false); }
  };

  const submit = async () => {
    setSubmitted(true);
    const score = data.questions.filter((q, i) => answers[i] === q.answerIndex).length;
    if (score === data.questions.length) { setConfetti(true); setTimeout(() => setConfetti(false), 2000); }
    await logSession({ type: 'reading', score, total: data.questions.length, topic: data.title, level });
    if (supabase) {
      const wrong = data.questions.map((q, i) => ({ q, i })).filter(({ q, i }) => answers[i] !== q.answerIndex)
        .map(({ q, i }) => ({ type: 'reading', question: q.question, correct_answer: q.options[q.answerIndex], user_answer: answers[i] !== undefined ? q.options[answers[i]] : '(нет ответа)' }));
      if (wrong.length > 0) await supabase.from('mistakes').insert(wrong);
    }
  };

  const score = data && submitted ? data.questions.filter((q, i) => answers[i] === q.answerIndex).length : 0;
  const answeredAll = data ? data.questions.every((_, i) => answers[i] !== undefined) : false;

  return (
    <div className="card p-5 space-y-4">
      <Confetti show={confetti} />

      <div className="flex gap-2">
        <input value={topic} onChange={(e) => setTopic(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && generate()} placeholder="Любая тема… например, семья, еда" className="input" />
        <button onClick={generate} disabled={loading} className="btn btn-primary btn-icon"><Search className="w-4 h-4" /></button>
      </div>

      {!data && !loading && (
        <button onClick={generate} className="btn btn-primary">
          <RefreshCw className="w-4 h-4" /> Создать текст
        </button>
      )}

      {loading && <p className="text-[15px] text-sub animate-pulse">Готовим текст для вас…</p>}
      {error && <p className="text-[13px] text-bad">{error}</p>}

      {data && !loading && (
        <div className="space-y-4">
          <div className="rounded-[20px] bg-mist p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-ink text-[15px]">{data.title}</p>
              <button onClick={() => speakGerman(germanOnly(data.passage) || data.passage)} className="w-8 h-8 rounded-full border border-line bg-white flex items-center justify-center shrink-0 hover:border-ink">
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-[15px] text-ink whitespace-pre-line leading-relaxed">{data.passage}</p>
          </div>

          <div className="space-y-3">
            {data.questions.map((q, i) => (
              <div key={i} className="rounded-2xl bg-mist p-3 space-y-1.5">
                <p className="text-[15px] font-semibold text-ink">{i + 1}. {q.question}</p>
                <div className="grid gap-1.5">
                  {q.options.map((opt, oi) => {
                    const sel = answers[i] === oi;
                    const ok = submitted && oi === q.answerIndex;
                    const bad = submitted && sel && oi !== q.answerIndex;
                    return (
                      <button key={oi} disabled={submitted} onClick={() => setAnswers((p) => ({ ...p, [i]: oi }))}
                        className={`text-left text-[13px] rounded-xl px-3 py-2 border transition-colors ${ok ? 'bg-good-soft border-good' : bad ? 'bg-bad-soft border-bad' : sel ? 'bg-brand-soft border-brand' : 'bg-white border-line'}`}>
                        {opt} {ok ? <Check className='inline w-4 h-4 text-good' /> : bad ? <X className='inline w-4 h-4 text-bad' /> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {!submitted ? (
            <div className="space-y-1.5">
              <button onClick={submit} disabled={!answeredAll} className="btn btn-primary">
                <CheckCircle2 className="w-4 h-4" /> Проверить ответы
              </button>
              {!answeredAll && <p className="text-[13px] text-sub">Сначала ответьте на все {data.questions.length} вопроса</p>}
            </div>
          ) : (
            <div className="rounded-2xl bg-good-soft p-4 text-center space-y-2 animate-pop">
              <div className="flex justify-center">
                <RobotMascot inline size={70} mood={score / data.questions.length >= 0.75 ? 'happy' : score / data.questions.length < 0.5 ? 'comfort' : 'idle'} />
              </div>
              <p className="text-[15px] text-ink font-bold">{reaction(score, data.questions.length).text}</p>
              <p className="text-[13px] text-sub">Правильных ответов: {score}/{data.questions.length}</p>
            </div>
          )}

          <button onClick={generate} className="btn btn-outline">
            <RefreshCw className="w-4 h-4" /> Новый текст
          </button>
        </div>
      )}
    </div>
  );
}
