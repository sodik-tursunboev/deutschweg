'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { getStoredLevel } from '@/lib/level';
import { useRouter } from 'next/navigation';
import { BookOpen, BookOpenText, GraduationCap, Headphones, LayoutDashboard, MessageCircle, Mic, PenLine, X } from '@/components/ui/icons';
import RobotMascot from '@/components/RobotMascot';
import LevelSelector from '@/components/LevelSelector';
import BasicsTab from '@/components/BasicsTab';
import ChatTab from '@/components/ChatTab';
import ReadingTab from '@/components/ReadingTab';
import ListeningTab from '@/components/ListeningTab';
import SpeakingTab from '@/components/SpeakingTab';
import WritingTab from '@/components/WritingTab';
import VocabTab from '@/components/VocabTab';
import AppShell from '@/components/AppShell';

// Browser only: the tip, weekdays and lesson of the day come from today's date,
// and a page prepared at build time would carry the date of the build.
const DashboardTab = dynamic(() => import('@/components/DashboardTab'), { ssr: false, loading: () => <div className="min-h-screen" /> });

const TABS = [
  { id: 'dashboard', title: 'Главная', sub: '', icon: LayoutDashboard },
  { id: 'basics', title: 'Основы', sub: 'Алфавит, звуки, первые фразы', icon: GraduationCap },
  { id: 'chat', title: 'Чат с Сарой', sub: 'Пиши по-немецки, она ответит', icon: MessageCircle },
  { id: 'reading', title: 'Чтение', sub: 'Короткий текст и вопросы', icon: BookOpenText },
  { id: 'listening', title: 'Аудирование', sub: 'Послушай и ответь', icon: Headphones },
  { id: 'speaking', title: 'Говорение', sub: 'Ответь вслух, Сара оценит', icon: Mic },
  { id: 'writing', title: 'Письмо', sub: 'Пара фраз с разбором ошибок', icon: PenLine },
  { id: 'vocab', title: 'Словарь', sub: 'Карточки, тест и свои слова', icon: BookOpen },
];

const T = { back: 'Назад', settings: 'Настройки', logout: 'Выйти', lesson: 'Урок', about: 'О приложении' };

export default function HomePage() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [level, setLevel] = useState('A1');
  const [username, setUsername] = useState('Анна');
  const [showAbout, setShowAbout] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const stored = localStorage.getItem('deutschweg_username');
    if (stored) setUsername(stored);
    setLevel(getStoredLevel());
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeTab]);

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  return (
    <>

      {showAbout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 px-4" onClick={() => setShowAbout(false)}>
          <div className="w-full max-w-sm card p-6 text-center space-y-3 relative" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setShowAbout(false)} className="absolute right-4 top-4 text-sub hover:text-ink"><X className="w-5 h-5" /></button>
            <RobotMascot inline size={80} />
            <h2 className="h-display text-[18px] text-ink">О приложении</h2>
            <p className="text-[15px] text-ink leading-relaxed">
              Это приложение создано Содиком Турсунбоевым, чтобы помочь тебе выучить немецкий язык с нуля до уровня B2.
            </p>
            <p className="text-[13px] text-sub">Сделано с большой заботой.</p>
          </div>
        </div>
      )}
      <AppShell
        brand="Deutschweg"
        tabs={TABS}
        active={activeTab}
        home="dashboard"
        onOpen={setActiveTab}
        onLogout={logout}
        onAbout={() => setShowAbout(true)}
        level={<LevelSelector onChange={setLevel} />}
        t={T}
      >
        {activeTab === 'dashboard' && <DashboardTab name={username} tabs={TABS} onOpen={setActiveTab} />}
        {activeTab === 'basics' && <BasicsTab />}
        {activeTab === 'chat' && <ChatTab />}
        {activeTab === 'reading' && <ReadingTab level={level} />}
        {activeTab === 'listening' && <ListeningTab level={level} />}
        {activeTab === 'speaking' && <SpeakingTab level={level} />}
        {activeTab === 'writing' && <WritingTab level={level} />}
        {activeTab === 'vocab' && <VocabTab level={level} />}
      </AppShell>
    </>
  );
}
