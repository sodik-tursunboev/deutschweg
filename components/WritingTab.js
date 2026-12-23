'use client';

import { useEffect, useState } from 'react';
import { Lightbulb, PenLine, RefreshCw, CheckCircle2, Loader2, Volume2, Languages } from '@/components/ui/icons';
import RobotMascot from './RobotMascot';
import Confetti from './Confetti';
import { logSession } from '@/lib/logSession';

import { speakGerman } from '@/lib/speech';
import { friendlyError } from '@/lib/friendlyError';

export default function WritingTab({ level }) {
  const [mode, setMode] = useState('translate');
  const [item, setItem] = useState(null);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [confetti, setConfetti] = useState(false);

  // Switching level should never leave a mismatched-level task on screen.
  useEffect(() => { setItem(null); setFeedback(null); setAnswer(''); setError(''); }, [level]);

  const generate = async (nextMode = mode) => {
    setLoading(true); setError(''); setFeedback(null); setAnswer('');
    try {
      const res = await fetch('/api/writing', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: nextMode, level }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(friendlyError(json, 'writing generate', res.status));
      setItem(json);
    } catch (err) {
      setError(err.message || 'Не удалось создать задание.');
    } finally { setLoading(false); }
  };

  const check = async () => {
    if (!answer.trim() || !item) return;
    setChecking(true); setError('');
    try {
      const res = await fetch('/api/writing-check', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: item.mode,
          targetDe: item.de,
          targetRu: item.ru || item.promptRu,
          mustInclude: item.mustInclude,
          userAnswer: answer,
          level,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(friendlyError(json, 'writing check', res.status));
      setFeedback(json);
      if (json.correct) { setConfetti(true); setTimeout(() => setConfetti(false), 2000); }
      await logSession({ type: 'writing', score: json.score ?? null, total: 100, level });
    } catch (err) {
      setError(err.message || 'Не удалось проверить.');
    } finally { setChecking(false); }
  };

  const switchMode = (m) => { setMode(m); setItem(null); setFeedback(null); setAnswer(''); };

  return (
    <div className="card p-5 space-y-4">
      <Confetti show={confetti} />

      <div className="grid grid-cols-2 gap-2.5">
        <button onClick={() => switchMode('translate')} className={`rounded-2xl p-4 text-center flex flex-col items-center gap-1.5 border transition-all ${mode === 'translate' ? 'bg-brand-soft border-brand' : 'bg-white border-line hover:bg-mist'}`}>
          <Languages className="w-5 h-5 text-bad" />
          <p className="font-extrabold text-[15px] text-ink">Перевод</p>
          <p className="text-[13px] text-sub">Переведите на немецкий</p>
        </button>
        <button onClick={() => switchMode('compose')} className={`rounded-2xl p-4 text-center flex flex-col items-center gap-1.5 border transition-all ${mode === 'compose' ? 'bg-mist border-brand' : 'bg-white border-line hover:bg-mist'}`}>
          <PenLine className="w-5 h-5 text-brand" />
          <p className="font-extrabold text-[15px] text-ink">Своё письмо</p>
          <p className="text-[13px] text-sub">Напишите сами</p>
        </button>
      </div>

      {!item && !loading && (
        <button onClick={() => generate()} className="btn btn-primary">
          <RefreshCw className="w-4 h-4" /> Начать
        </button>
      )}

      {loading && <p className="text-[15px] text-sub animate-pulse">Готовим задание…</p>}
      {error && <p className="text-[13px] text-bad">{error}</p>}

      {item && !loading && (
        <div className="space-y-3">
          {item.mode === 'translate' ? (
            <div className="rounded-[20px] bg-mist p-4 space-y-2 text-center">
              <p className="text-[13px] font-extrabold text-bad">Переведите на немецкий</p>
              <p className="h-display text-[18px] text-ink">{item.ru}</p>
              {item.hint && <p className="text-[13px] text-sub italic"><Lightbulb className='inline w-4 h-4 -mt-0.5 mr-1 text-brand' />{item.hint}</p>}
            </div>
          ) : (
            <div className="rounded-[20px] bg-mist p-4 space-y-2 text-center">
              <p className="text-[13px] font-extrabold text-brand">Напишите свой текст по-немецки</p>
              <p className="h-display text-base text-ink">{item.promptRu}</p>
              {Array.isArray(item.mustInclude) && item.mustInclude.length > 0 && (
                <p className="text-[13px] text-sub">Используйте: <span className="font-bold">{item.mustInclude.join(', ')}</span></p>
              )}
              {item.hint && <p className="text-[13px] text-sub italic"><Lightbulb className='inline w-4 h-4 -mt-0.5 mr-1 text-brand' />{item.hint}</p>}
            </div>
          )}

          <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} rows={4} placeholder="Пишите по-немецки здесь…" className="input resize-none" />

          {!feedback ? (
            <button onClick={check} disabled={checking || !answer.trim()} className="btn btn-primary">
              {checking ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              {checking ? 'Проверяем…' : 'Проверить'}
            </button>
          ) : (
            <div className={`rounded-2xl p-4 space-y-2.5 animate-pop ${feedback.correct ? 'bg-good-soft' : 'bg-bad-soft'}`}>
              <div className="flex justify-center">
                <RobotMascot inline size={64} mood={feedback.correct ? 'happy' : 'comfort'} />
              </div>
              <div className="flex items-center justify-between">
                <p className={`font-extrabold text-[15px] ${feedback.correct ? 'text-ink' : 'text-bad'}`}>
                  {feedback.correct ? 'Правильно!' : 'Ещё одна попытка'}
                </p>
                {typeof feedback.score === 'number' && <p className="text-[13px] font-bold text-sub">{feedback.score}/100</p>}
              </div>
              <p className="text-[15px] text-ink">{feedback.feedbackRu}</p>
              {feedback.correctedDe && (
                <div className="rounded-xl bg-white px-3 py-2 space-y-1">
                  <p className="text-[13px] font-bold text-sub">Правильный вариант:</p>
                  <div className="flex items-center gap-2">
                    <p className="text-[15px] text-ink h-display flex-1">{feedback.correctedDe}</p>
                    <button onClick={() => speakGerman(feedback.correctedDe)} className="w-7 h-7 rounded-full border border-line bg-white flex items-center justify-center shrink-0"><Volume2 className="w-3 h-3" /></button>
                  </div>
                </div>
              )}
            </div>
          )}

          <button onClick={() => generate()} className="btn btn-outline">
            <RefreshCw className="w-4 h-4" /> Новое задание
          </button>
        </div>
      )}
    </div>
  );
}
