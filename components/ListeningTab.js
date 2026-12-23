'use client';

import { useEffect, useState } from 'react';
import { Check, X,  Headphones, RefreshCw, CheckCircle2, Volume2, Square, FileText, Search, Gauge } from '@/components/ui/icons';
import RobotMascot from './RobotMascot';
import Confetti from './Confetti';
import { logSession } from '@/lib/logSession';
import { supabase } from '@/lib/supabaseClient';

import { speakGerman, stopSpeaking } from '@/lib/speech';
import { friendlyError } from '@/lib/friendlyError';

function reaction(score, total) {
  const pct = score / total;
  if (pct === 1) return { emoji: '', text: 'Отличный результат, Анна!' };
  if (pct >= 0.75) return { emoji: '', text: 'Прекрасно! Почти идеально!' };
  if (pct >= 0.5) return { emoji: '', text: 'Хорошая попытка! Ещё немного практики!' };
  return { emoji: '', text: 'Неплохо! Послушаем ещё раз?' };
}

export default function ListeningTab({ level }) {
  const [data, setData] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [showText, setShowText] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [playCount, setPlayCount] = useState(0);
  const [topic, setTopic] = useState('');
  const [recent, setRecent] = useState([]);
  const [confetti, setConfetti] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');

  useEffect(() => () => stopSpeaking(), []);

  // Switching level should never leave a mismatched-level clip on screen.
  useEffect(() => { stopSpeaking(); setData(null); setSubmitted(false); setAnswers({}); setError(''); }, [level]);

  const generate = async () => {
    stopSpeaking();
    setLoading(true); setError(''); setSubmitted(false); setAnswers({}); setShowText(false); setPlayCount(0); setVoiceNote('');
    try {
      const res = await fetch('/api/listening', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topic.trim(), avoid: recent, level }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(friendlyError(json, 'listening generate', res.status));
      setData(json);
      setRecent((p) => [json.title, ...p].slice(0, 4));
    } catch (err) {
      setError(err.message || 'Не удалось загрузить аудио.');
    } finally { setLoading(false); }
  };

  const play = async () => {
    if (!data) return;
    setVoiceNote('');
    setSpeaking(true);
    setPlayCount((c) => c + 1);
    const result = await speakGerman(data.script, speed);
    if (!result.ok) setVoiceNote(result.reason || 'Озвучка недоступна.');
    setSpeaking(false);
  };

  const stop = () => { stopSpeaking(); setSpeaking(false); };

  const submit = async () => {
    stop();
    setSubmitted(true);
    const score = data.questions.filter((q, i) => answers[i] === q.answerIndex).length;
    if (score === data.questions.length) { setConfetti(true); setTimeout(() => setConfetti(false), 2000); }
    await logSession({ type: 'listening', score, total: data.questions.length, topic: data.title, level });
    if (supabase) {
      const wrong = data.questions.map((q, i) => ({ q, i })).filter(({ q, i }) => answers[i] !== q.answerIndex)
        .map(({ q, i }) => ({ type: 'listening', question: q.question, correct_answer: q.options[q.answerIndex], user_answer: answers[i] !== undefined ? q.options[answers[i]] : '(нет ответа)' }));
      if (wrong.length > 0) await supabase.from('mistakes').insert(wrong);
    }
  };

  const score = data && submitted ? data.questions.filter((q, i) => answers[i] === q.answerIndex).length : 0;
  const answeredAll = data ? data.questions.every((_, i) => answers[i] !== undefined) : false;

  return (
    <div className="card p-5 space-y-4">
      <Confetti show={confetti} />

      <div className="flex gap-2">
        <input value={topic} onChange={(e) => setTopic(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && generate()} placeholder="Любая тема… например, кафе, дорога" className="input" />
        <button onClick={generate} disabled={loading} className="btn btn-primary btn-icon"><Search className="w-4 h-4" /></button>
      </div>

      {!data && !loading && (
        <button onClick={generate} className="btn btn-primary">
          <RefreshCw className="w-4 h-4" /> Создать аудио
        </button>
      )}

      {loading && (
        <div className="flex flex-col items-center gap-1">
          <RobotMascot inline size={64} mood="listening" />
          <p className="text-[15px] text-sub animate-pulse">Готовим аудио…</p>
        </div>
      )}
      {error && <p className="text-[13px] text-bad">{error}</p>}

      {data && !loading && (
        <div className="space-y-4">
          <div className="rounded-[20px] bg-mist p-4 space-y-3 text-center">
            <p className="font-semibold text-ink text-[15px]">{data.title}</p>
            <div className="flex justify-center gap-2 flex-wrap">
              {!speaking ? (
                <button onClick={play} className="btn btn-primary">
                  <Volume2 className="w-4 h-4" /> {playCount > 0 ? 'Слушать снова' : 'Слушать'}
                </button>
              ) : (
                <button onClick={stop} className="flex items-center gap-2 rounded-full bg-ink text-white px-4 py-2 text-[15px] font-semibold">
                  <Square className="w-4 h-4" /> Стоп
                </button>
              )}
              <button onClick={() => setShowText((s) => !s)} className="btn btn-outline">
                <FileText className="w-4 h-4" /> {showText ? 'Скрыть' : 'Показать'} текст
              </button>
            </div>

            <div className="flex items-center justify-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-sub" />
              {[0.75, 1, 1.25].map((s) => (
                <button key={s} onClick={() => setSpeed(s)} className={`rounded-full px-2.5 py-1 text-[13px] font-semibold border transition-colors ${speed === s ? 'bg-ink text-white border-ink' : 'bg-white text-ink border-line hover:bg-mist'}`}>{s}x</button>
              ))}
            </div>

            {showText && (
              <div className="text-left pt-2 border-t border-line space-y-1">
                <p className="text-[13px] text-ink whitespace-pre-line">{data.script}</p>
                {data.translation && <p className="text-[13px] text-sub italic whitespace-pre-line">{data.translation}</p>}
              </div>
            )}
            {voiceNote && <p className="text-[13px] text-sub">{voiceNote}</p>}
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
            <RefreshCw className="w-4 h-4" /> Новое аудио
          </button>
        </div>
      )}
    </div>
  );
}
