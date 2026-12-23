'use client';

import { useEffect, useRef, useState } from 'react';
import { Lightbulb, CheckCircle2, Mic, MicOff, Shuffle, Search, Loader2, Volume2, Award } from '@/components/ui/icons';
import RobotMascot from './RobotMascot';
import { logSession } from '@/lib/logSession';

import { speakGerman } from '@/lib/speech';
import { friendlyError } from '@/lib/friendlyError';

export default function SpeakingTab({ level }) {
  const [question, setQuestion] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [topic, setTopic] = useState('');
  const [recent, setRecent] = useState([]);
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [grading, setGrading] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  const recognitionRef = useRef(null);
  const transcriptRef = useRef('');

  // Switching level should never leave a mismatched-level question on screen.
  useEffect(() => { setQuestion(null); setFeedback(null); setTranscript(''); setError(''); }, [level]);
  const recordingRef = useRef(false);

  const generate = async () => {
    setLoading(true); setError(''); setFeedback(null); setTranscript(''); transcriptRef.current = '';
    try {
      const res = await fetch('/api/speaking', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hint: topic.trim(), avoid: recent, level }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(friendlyError(json, 'speaking question', res.status));
      setQuestion(json);
      setRecent((p) => [json.question, ...p].slice(0, 4));
    } catch (err) {
      setError(err.message || 'Не удалось создать вопрос.');
    } finally { setLoading(false); }
  };

  const startRecording = () => {
    const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SR) { setUnsupported(true); return; }
    const recognition = new SR();
    recognition.lang = 'de-DE';
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) {
          transcriptRef.current += ' ' + e.results[i][0].transcript;
          setTranscript(transcriptRef.current.trim());
        }
      }
    };
    recognition.onerror = () => { recordingRef.current = false; setRecording(false); };
    // Browsers stop recognition after a short silence. Restart while the user
    // still has the mic open, otherwise a natural pause mid-answer silently
    // ends the recording and their speech is lost. Uses a ref because the
    // handler closes over the render-time value of `recording`.
    recognition.onend = () => {
      if (recordingRef.current) {
        try { recognition.start(); } catch { /* already restarting */ }
      }
    };
    recognitionRef.current = recognition;
    transcriptRef.current = '';
    setTranscript('');
    setFeedback(null);
    recordingRef.current = true;
    setRecording(true);
    try { recognition.start(); } catch {}
  };

  const stopAndGrade = async () => {
    recordingRef.current = false;
    setRecording(false);
    recognitionRef.current?.stop();
    const text = transcriptRef.current.trim();
    if (!text) { setError('Речь не распознана. Попробуйте ещё раз.'); return; }
    setGrading(true); setError('');
    try {
      const res = await fetch('/api/speaking-feedback', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: question?.question, transcript: text, level }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(friendlyError(json, 'speaking feedback', res.status));
      setFeedback(json);
      await logSession({ type: 'speaking', topic: question?.question?.slice(0, 120) || null, level });
    } catch (err) {
      setError(err.message || 'Не удалось проверить ответ.');
    } finally { setGrading(false); }
  };

  return (
    <div className="card p-5 space-y-4">

      <div className="flex gap-2">
        <input value={topic} onChange={(e) => setTopic(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && generate()} placeholder="Любая тема… например, хобби, работа" className="input" />
        <button onClick={generate} disabled={loading} className="btn btn-primary btn-icon"><Search className="w-4 h-4" /></button>
      </div>

      {!question && !loading && (
        <button onClick={generate} className="btn btn-primary">
          <Shuffle className="w-4 h-4" /> Получить вопрос
        </button>
      )}

      {loading && <p className="text-[15px] text-sub animate-pulse">Придумываем вопрос…</p>}
      {error && <p className="text-[13px] text-bad">{error}</p>}

      {question && !loading && (
        <div className="space-y-3">
          <div className="rounded-[20px] bg-mist p-4 space-y-2">
            <p className="text-ink font-semibold">{question.question}</p>
            {Array.isArray(question.helperWords) && question.helperWords.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {question.helperWords.map((w, i) => (
                  <button key={i} onClick={() => speakGerman(String(w).split('—')[0].trim())} className="text-[13px] bg-white text-ink rounded-full px-2.5 py-1 hover:bg-mist flex items-center gap-1">
                    <Volume2 className="w-3 h-3" /> {w}
                  </button>
                ))}
              </div>
            )}
          </div>

          {unsupported ? (
            <p className="text-[13px] text-sub text-center">Запись голоса не поддерживается в этом браузере — попробуйте Chrome.</p>
          ) : (
            <button onClick={recording ? stopAndGrade : startRecording} disabled={grading}
              className={`flex items-center gap-2 rounded-full px-5 py-3 text-[15px] font-semibold transition-all ${recording ? 'bg-ink text-white animate-pulseMic' : 'bg-white border border-brand text-ink hover:bg-mist'} disabled:opacity-50`}>
              {grading ? <Loader2 className="w-4 h-4 animate-spin" /> : recording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {grading ? 'Проверяем…' : recording ? 'Закончить и проверить' : 'Записать ответ'}
            </button>
          )}

          {transcript && <p className="text-[13px] text-sub italic">Записано: «{transcript.slice(0, 120)}{transcript.length > 120 ? '…' : ''}»</p>}

          {feedback && (
            <div className="rounded-2xl bg-good-soft p-4 space-y-2 animate-pop">
              <div className="flex justify-center"><RobotMascot inline size={64} mood="happy" /></div>
              <p className="text-[13px] font-bold text-ink flex items-center justify-center gap-1"><Award className="w-3.5 h-3.5 text-brand" /> Отличная практика!</p>
              {feedback.corrected && (
                <div className="rounded-xl bg-white px-3 py-2 space-y-1">
                  <p className="text-[13px] font-bold text-sub">Правильный вариант:</p>
                  <div className="flex items-center gap-2">
                    <p className="text-[13px] text-ink flex-1">{feedback.corrected}</p>
                    <button onClick={() => speakGerman(feedback.corrected)} className="w-7 h-7 rounded-full border border-line bg-white flex items-center justify-center shrink-0"><Volume2 className="w-3 h-3" /></button>
                  </div>
                </div>
              )}
              <p className="text-[13px] text-ink"><CheckCircle2 className='inline w-4 h-4 -mt-0.5 mr-1 text-good' />{feedback.strengths}</p>
              <p className="text-[13px] text-ink"><Lightbulb className='inline w-4 h-4 -mt-0.5 mr-1 text-brand' />{feedback.improvements}</p>
              {feedback.encouragement && <p className="text-[13px] text-ink font-semibold text-center">{feedback.encouragement}</p>}
            </div>
          )}

          <button onClick={generate} className="btn btn-outline">
            <Shuffle className="w-4 h-4" /> Новый вопрос
          </button>
        </div>
      )}
    </div>
  );
}
