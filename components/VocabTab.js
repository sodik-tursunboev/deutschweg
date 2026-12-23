'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, X,  BookOpen, Sparkles, Loader2, Volume2, Layers, ListChecks, Trash2, Plus } from '@/components/ui/icons';
import RobotMascot from './RobotMascot';
import Confetti from './Confetti';
import { supabase } from '@/lib/supabaseClient';
import { logSession } from '@/lib/logSession';
import { speakGerman } from '@/lib/speech';
import { SEED_TOPICS } from '@/lib/seedVocab';
import { friendlyError } from '@/lib/friendlyError';

export default function VocabTab({ level }) {
  const [topics, setTopics] = useState([]);
  const [active, setActive] = useState(null);
  const [mode, setMode] = useState(null); // null | 'cards' | 'quiz'
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  // flashcards
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // quiz
  const [quizItems, setQuizItems] = useState([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);
  const [confetti, setConfetti] = useState(false);

  // personal vault
  const [vault, setVault] = useState([]);
  const [newWord, setNewWord] = useState('');
  const [newMeaning, setNewMeaning] = useState('');

  useEffect(() => { load(); }, []);

  // Auto-generate a topic for the current level the first time that level has
  // nothing of its own — so switching to B1 doesn't leave the learner staring
  // at A1-only content with nothing to do.
  //
  // attemptedLevels guards against an infinite loop: generateTopic() calls
  // load(), which updates `topics`, which re-runs this effect. If the insert
  // silently failed (or Supabase isn't configured) the level would still have
  // no topics and it would fire again forever, burning AI quota. One attempt
  // per level per session is enough.
  const attemptedLevels = useRef(new Set());
  useEffect(() => {
    if (loading || generating) return;
    if (attemptedLevels.current.has(level)) return;
    const hasForLevel = topics.some((t) => t.level === level);
    if (!hasForLevel && topics.length > 0) {
      attemptedLevels.current.add(level);
      generateTopic();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, topics]);

  const load = async () => {
    setLoading(true);
    let dbTopics = [];
    if (supabase) {
      const { data } = await supabase.from('vocab_topics').select('*').order('created_at', { ascending: false }).limit(30);
      dbTopics = (data || []).map((t) => ({ ...t, items: JSON.parse(t.items) }));
      const { data: v } = await supabase.from('vocabulary').select('*').order('created_at', { ascending: false }).limit(200);
      setVault(v || []);
    }
    // Seed topics always exist so an absolute beginner never sees an empty
    // screen on first launch. AI-generated topics stack on top of them.
    setTopics([...SEED_TOPICS, ...dbTopics]);
    setLoading(false);
  };

  const generateTopic = async () => {
    setGenerating(true); setError('');
    try {
      const res = await fetch('/api/vocab-topic', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ level, avoid: topics.map((t) => t.de_title) }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(friendlyError(json, 'vocab topic', res.status));
      if (supabase) {
        await supabase.from('vocab_topics').insert({
          de_title: json.de_title, ru_title: json.ru_title, emoji: json.emoji || '',
          level, items: JSON.stringify(json.items),
        });
      }
      await load();
    } catch (err) {
      setError(err.message || 'Не удалось создать тему.');
    } finally { setGenerating(false); }
  };

  const addWord = async () => {
    if (!newWord.trim() || !supabase) return;
    await supabase.from('vocabulary').insert({ word: newWord.trim(), meaning: newMeaning.trim() || null });
    setNewWord(''); setNewMeaning('');
    load();
  };

  const removeWord = async (id) => {
    if (!supabase) return;
    setVault((p) => p.filter((w) => w.id !== id));
    await supabase.from('vocabulary').delete().eq('id', id);
  };

  const startCards = (t) => { setActive(t); setMode('cards'); setCardIndex(0); setFlipped(false); };
  const startQuiz = (t) => {
    setActive(t);
    setQuizItems([...t.items].sort(() => Math.random() - 0.5));
    setQuizIndex(0); setQuizScore(0); setQuizDone(false); setSelected(null); setMode('quiz');
  };

  const buildOptions = (correct) => {
    const others = active.items.filter((i) => i.de !== correct.de);
    const wrong = others.sort(() => Math.random() - 0.5).slice(0, 3).map((i) => i.ru);
    return [...wrong, correct.ru].sort(() => Math.random() - 0.5);
  };

  const answerQuiz = (opt, correctRu) => {
    if (selected) return;
    setSelected(opt);
    if (opt === correctRu) setQuizScore((s) => s + 1);
    setTimeout(() => {
      if (quizIndex + 1 < quizItems.length) { setQuizIndex((i) => i + 1); setSelected(null); }
      else {
        setQuizDone(true);
        const finalScore = quizScore + (opt === correctRu ? 1 : 0);
        if (finalScore === quizItems.length) { setConfetti(true); setTimeout(() => setConfetti(false), 2000); }
        logSession({ type: 'vocabulary', score: finalScore, total: quizItems.length, topic: active.de_title, level });
      }
    }, 900);
  };

  if (loading) return <p className="text-[15px] text-sub animate-pulse">Загружаем…</p>;

  // --- Flashcards ---
  if (mode === 'cards' && active) {
    const item = active.items[cardIndex];
    return (
      <div className="card p-5 space-y-4">
        <button onClick={() => setMode(null)} className="text-[15px] text-sub hover:text-ink">← Назад</button>
        <div className="flex items-center gap-3">
          <div className="flex-1 h-2 bg-mist rounded-full overflow-hidden">
            <div className="h-full bg-ink rounded-full transition-all" style={{ width: `${((cardIndex + 1) / active.items.length) * 100}%` }} />
          </div>
          <span className="text-[13px] font-extrabold text-sub">{cardIndex + 1}/{active.items.length}</span>
        </div>

        <div className="cursor-pointer" onClick={() => setFlipped((f) => !f)} style={{ perspective: '1400px' }}>
          <div className="relative w-full h-56 transition-transform duration-500" style={{ transformStyle: 'preserve-3d', transform: flipped ? 'rotateY(180deg)' : 'none' }}>
            <div className="absolute inset-0 rounded-[24px] bg-white border border-line flex flex-col items-center justify-center p-6 text-center" style={{ backfaceVisibility: 'hidden' }}>
              <p className="text-[13px] font-extrabold text-sub mb-3">Немецкий</p>
              <p className="h-display text-3xl text-ink">{item.de}</p>
              {item.phonetic && <p className="text-[15px] text-sub italic mt-2">{item.phonetic}</p>}
            </div>
            <div className="absolute inset-0 rounded-[24px] bg-ink text-white flex flex-col items-center justify-center p-6 text-center" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
              <p className="text-[13px] font-extrabold opacity-60 mb-3">Русский</p>
              <p className="h-display text-3xl">{item.ru}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-3">
          <button onClick={(e) => { e.stopPropagation(); speakGerman(item.de); }} className="w-10 h-10 rounded-full border border-line bg-white flex items-center justify-center hover:border-ink">
            <Volume2 className="w-4 h-4" />
          </button>
          <p className="text-[13px] text-sub font-bold">Нажмите на карточку, чтобы перевернуть</p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button onClick={() => { if (cardIndex > 0) { setCardIndex((i) => i - 1); setFlipped(false); } }} disabled={cardIndex === 0} className="rounded-xl bg-white border border-line text-ink font-bold py-3 disabled:opacity-40">← Назад</button>
          <button onClick={() => { if (cardIndex + 1 < active.items.length) { setCardIndex((i) => i + 1); setFlipped(false); } else setMode(null); }} className="btn btn-primary">
            {cardIndex + 1 < active.items.length ? 'Далее →' : 'Готово'}
          </button>
        </div>
      </div>
    );
  }

  // --- Quiz ---
  if (mode === 'quiz' && active) {
    if (quizDone) {
      return (
        <div className="card p-6 text-center space-y-3">
          <Confetti show={confetti} />
          <div className="flex justify-center">
            <RobotMascot inline size={80} mood={quizScore / quizItems.length >= 0.75 ? 'happy' : quizScore / quizItems.length < 0.5 ? 'comfort' : 'idle'} />
          </div>
          <p className="h-display text-4xl text-ink">{quizScore}/{quizItems.length}</p>
          <p className="text-[15px] text-sub">правильных ответов</p>
          <div className="flex gap-2.5 justify-center">
            <button onClick={() => startQuiz(active)} className="rounded-xl border border-line px-5 py-2.5 font-bold text-[15px] text-ink">Ещё раз</button>
            <button onClick={() => setMode(null)} className="btn btn-primary">Готово</button>
          </div>
        </div>
      );
    }
    const q = quizItems[quizIndex];
    return (
      <div className="card p-5 space-y-4">
        <button onClick={() => setMode(null)} className="text-[15px] text-sub hover:text-ink">← Назад</button>
        <div className="flex items-center gap-3">
          <div className="flex-1 h-2 bg-mist rounded-full overflow-hidden">
            <div className="h-full bg-ink rounded-full transition-all" style={{ width: `${((quizIndex + 1) / quizItems.length) * 100}%` }} />
          </div>
          <span className="text-[13px] font-extrabold text-sub">{quizIndex + 1}/{quizItems.length}</span>
        </div>

        <div className="text-center space-y-3">
          <p className="text-[13px] font-extrabold text-brand">Что означает это слово?</p>
          <div className="flex items-center justify-center gap-2">
            <p className="h-display text-2xl text-ink">{q.de}</p>
            <button onClick={() => speakGerman(q.de)} className="w-8 h-8 rounded-full border border-line bg-white flex items-center justify-center shrink-0"><Volume2 className="w-3.5 h-3.5" /></button>
          </div>
          <div className="grid gap-2">
            {buildOptions(q).map((opt) => {
              const ok = opt === q.ru;
              const sel = selected === opt;
              let cls = 'bg-white border-line hover:border-ink';
              if (selected) {
                if (ok) cls = 'bg-good-soft border-good';
                else if (sel) cls = 'bg-bad-soft border-bad';
              }
              return (
                <button key={opt} onClick={() => answerQuiz(opt, q.ru)} disabled={!!selected} className={`text-left rounded-xl border px-4 py-3 text-[15px] font-semibold text-ink transition-colors ${cls}`}>
                  {opt} {selected && ok ? <Check className='inline w-4 h-4 text-good' /> : selected && sel ? <X className='inline w-4 h-4 text-bad' /> : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // --- Topic list + vault ---
  return (
    <div className="space-y-4">
      <div className="card p-5 space-y-4">

        <button onClick={generateTopic} disabled={generating} className="btn btn-primary">
          {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {generating ? 'Создаём…' : 'Новая тема от AI'}
        </button>
        {error && <p className="text-[13px] text-bad">{error}</p>}

        {topics.length === 0 && !generating && (
          <div className="text-center py-6 space-y-2">
            <RobotMascot inline size={70} />
            <p className="text-[15px] text-sub">Пока нет тем. Нажмите кнопку выше, чтобы создать первую!</p>
          </div>
        )}

        <div className="grid gap-2.5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
          {topics.map((t) => (
            <div key={t.id} className="rounded-2xl bg-white border border-line p-4 space-y-2">
              <div className="flex items-start gap-2">
                <BookOpen className="w-6 h-6 text-brand shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="h-display text-ink text-[15px]">{t.de_title}</p>
                  <p className="text-[13px] text-sub">{t.ru_title} · {t.level}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button onClick={() => startCards(t)} className="rounded-xl bg-mist text-ink text-[13px] font-bold py-2 flex items-center justify-center gap-1 hover:bg-mist">
                  <Layers className="w-3 h-3" /> Карточки
                </button>
                <button onClick={() => startQuiz(t)} className="rounded-xl bg-mist text-ink text-[13px] font-bold py-2 flex items-center justify-center gap-1 hover:bg-mist">
                  <ListChecks className="w-3 h-3" /> Тест
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card p-5 space-y-3">
        <h3 className="h-display text-base text-ink">Мои слова</h3>
        <div className="flex gap-2">
          <input value={newWord} onChange={(e) => setNewWord(e.target.value)} placeholder="Слово (der Tisch)" className="input" />
          <input value={newMeaning} onChange={(e) => setNewMeaning(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addWord()} placeholder="Перевод" className="input" />
          <button onClick={addWord} className="btn btn-primary btn-icon"><Plus className="w-4 h-4" /></button>
        </div>
        <div className="space-y-1.5 max-h-64 overflow-y-auto scrollbar-thin">
          {vault.length === 0 && <p className="text-[13px] text-sub text-center py-3">Пока пусто — добавьте своё первое слово!</p>}
          {vault.map((w) => (
            <div key={w.id} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2">
              <button onClick={() => speakGerman(w.word)} className="w-7 h-7 rounded-full border border-line flex items-center justify-center shrink-0"><Volume2 className="w-3 h-3" /></button>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold text-ink">{w.word}</p>
                {w.meaning && <p className="text-[13px] text-sub">{w.meaning}</p>}
              </div>
              <button onClick={() => removeWord(w.id)} className="text-sub hover:text-ink shrink-0"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
