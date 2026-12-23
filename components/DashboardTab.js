'use client';

import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import RobotMascot from './RobotMascot';
import PlayerCard, { Missions, Awards } from './PlayerCard';
import { SaraAvatar } from './Sara';
import Confetti from './Confetti';
import { supabase } from '@/lib/supabaseClient';
import { getDailyTip } from '@/lib/dailyTips';

const BADGES = [
  { id: 'streak3', label: '3 дня подряд', art: 'flame', test: (s) => s.streak >= 3 },
  { id: 'streak7', label: '7 дней подряд', art: 'star', test: (s) => s.streak >= 7 },
  { id: 'words10', label: '10 слов', art: 'books', test: (s) => s.wordCount >= 10 },
  { id: 'words30', label: '30 слов', art: 'grad', test: (s) => s.wordCount >= 30 },
  { id: 'sessions10', label: '10 занятий', art: 'crown', test: (s) => s.sessionCount >= 10 },
  { id: 'sessions25', label: '25 занятий', art: 'trophy', test: (s) => s.sessionCount >= 25 },
];

const CARD = { streak: ['день подряд', 'дня подряд', 'дней подряд'], words: ['слово', 'слова', 'слов'], sessions: ['занятие', 'занятия', 'занятий'], level: 'Уровень', again: 'Продолжить', first: 'Начать первый урок' };
const MILESTONES = [3, 7, 14, 30, 60, 100];
const SEEN_KEY = 'deStreakMilestones';

function computeStreak(dates) {
  if (!dates || dates.length === 0) return 0;
  const days = [...new Set(dates.map((d) => new Date(d).toDateString()))].map((d) => new Date(d)).sort((a, b) => b - a);
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();
  if (days[0].toDateString() !== today && days[0].toDateString() !== yesterday) return 0;
  let streak = 1;
  for (let i = 1; i < days.length; i++) {
    const diff = Math.round((days[i - 1] - days[i]) / 86400000);
    if (diff === 1) streak++;
    else break;
  }
  return streak;
}

function last7Days(dates) {
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const label = d.toLocaleDateString('ru-RU', { weekday: 'short' });
    const count = dates.filter((x) => new Date(x).toDateString() === d.toDateString()).length;
    out.push({ label, sessions: count });
  }
  return out;
}

function lineFor(streak, today) {
  if (today) return `Сегодня уже есть занятие. Ещё одно?`;
  if (streak) return 'Одно занятие сегодня, и серия не прервётся.';
  return 'Выбери урок. Пяти минут хватит.';
}

export default function DashboardTab({ name, tabs, onOpen }) {
  const [streak, setStreak] = useState(0);
  const [wordCount, setWordCount] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  const [chartData, setChartData] = useState([]);
  const [recentWords, setRecentWords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [milestone, setMilestone] = useState(null);
  const [confetti, setConfetti] = useState(false);
  const tip = getDailyTip();

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    setError('');
    if (!supabase) { setError('Ключи Supabase не настроены.'); setLoading(false); return; }
    try {
      const { data: sessions, error: sErr } = await supabase.from('practice_sessions').select('created_at, type');
      if (sErr) throw sErr;
      const clean = (sessions || []).filter((s) => !s.type?.startsWith('probe_') && s.type !== 'debug_test');
      setSessionCount(clean.length);
      const dates = clean.map((s) => s.created_at);
      const newStreak = computeStreak(dates);
      setStreak(newStreak);
      setChartData(last7Days(dates));

      if (MILESTONES.includes(newStreak)) {
        try {
          const seen = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]');
          if (!seen.includes(newStreak)) {
            localStorage.setItem(SEEN_KEY, JSON.stringify([...seen, newStreak]));
            setMilestone(newStreak);
            setConfetti(true);
            setTimeout(() => setConfetti(false), 2500);
          }
        } catch {
          // milestone celebration is a bonus, fine if it fails silently
        }
      }

      const { data: vocab } = await supabase.from('vocabulary').select('word, created_at').order('created_at', { ascending: false });
      setWordCount((vocab || []).length);
      setRecentWords((vocab || []).slice(0, 6).map((v) => v.word));
    } catch (err) {
      setError(err.message || 'Не удалось загрузить данные.');
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="space-y-4 sm:space-y-5">
      <Confetti show={confetti} />

      {milestone && (
        <div className="fixed inset-0 z-[65] flex items-center justify-center bg-ink/60 px-4">
          <div className="w-full max-w-sm card p-7 text-center space-y-3 animate-pop">
            <RobotMascot inline mood="happy" size={90} />
            <h2 className="h-display text-xl text-ink">{milestone} дней подряд!</h2>
            <p className="text-[15px] text-ink">Сара гордится тобой, Анна! Продолжай в том же духе!</p>
            <button onClick={() => setMilestone(null)} className="btn btn-primary">
              Спасибо!
            </button>
          </div>
        </div>
      )}

      <PlayerCard
        name={name}
        line={lineFor(streak, chartData[chartData.length - 1]?.sessions > 0)}
        streak={streak}
        words={wordCount || 0}
        sessions={sessionCount || 0}
        loading={loading}
        onStart={() => onOpen(sessionCount ? tabs[1 + (new Date().getDate() % (tabs.length - 1))].id : tabs[1].id)}
        t={CARD}
      />

      {error && (
        <div className="card p-4">
          <p className="text-[13px] text-bad">{error}</p>
        </div>
      )}

      <section className="rounded-[24px] bg-pop p-4 sm:p-5 flex items-start gap-3.5">
        <SaraAvatar size={48} mood="happy" className="!bg-white" />
        <div>
          <p className="text-[15px] font-extrabold">Совет Сары</p>
          <p className="text-[15px] leading-snug mt-0.5">{tip.text}</p>
        </div>
      </section>

      <Missions tabs={tabs} home="dashboard" onOpen={onOpen} title="Уроки" />


      <Awards badges={BADGES} have={{ streak, wordCount: wordCount || 0, sessionCount: sessionCount || 0 }} title="Награды" />

      {chartData.some((d) => d.sessions > 0) && (
        <section className="card p-5 space-y-3">
          <h2 className="h-display text-[18px]">Эта неделя</h2>
          <div style={{ width: '100%', height: 170 }}>
            <ResponsiveContainer>
            <BarChart data={chartData}>
              <XAxis dataKey="label" tick={{ fontSize: 13, fontWeight: 600, fill: '#785166' }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 13, fontWeight: 600, fill: '#785166' }} axisLine={false} tickLine={false} width={24} />
              <Tooltip cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
              <Bar dataKey="sessions" fill="#CF1B60" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          </div>
        </section>
      )}

      {recentWords.length > 0 && (
        <section className="card p-5 space-y-3">
          <h2 className="h-display text-[18px]">Недавние слова</h2>
          <div className="flex flex-wrap gap-2">
            {recentWords.map((w, i) => <span key={i} className="chip bg-mist !h-9 !px-3.5 !text-[15px]">{w}</span>)}
          </div>
        </section>
      )}
    </div>
  );
}
