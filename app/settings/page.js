'use client';

import { useState } from 'react';
import Link from 'next/link';
import { KeyRound, ArrowLeft, Sparkles } from '@/components/ui/icons';
import RobotMascot from '@/components/RobotMascot';

export default function SettingsPage() {
  const [currentUser, setCurrentUser] = useState('');
  const [currentPass, setCurrentPass] = useState('');
  const [newUser, setNewUser] = useState('');
  const [newPass, setNewPass] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError('');
    setMsg('');
    if (!currentUser || !currentPass || !newUser || !newPass) {
      setError('Заполните все поля.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/change', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentUser, currentPass, newUser, newPass }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      localStorage.setItem('deutschweg_username', newUser);
      setMsg('Обновлено! В следующий раз используйте новые данные');
      setCurrentUser(''); setCurrentPass(''); setNewUser(''); setNewPass('');
    } catch (err) {
      setError(err.message || 'Не удалось обновить.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-md mx-auto min-h-screen px-4 py-6">
      <Link href="/" className="inline-flex items-center gap-1.5 text-[15px] text-ink hover:text-ink mb-4">
        <ArrowLeft className="w-4 h-4" /> Назад
      </Link>

      <div className="card p-6 space-y-4">
        <h1 className="h-display text-[18px] text-ink flex items-center gap-2">
          <KeyRound className="w-5 h-5" /> Настройки аккаунта
        </h1>
        <p className="text-[13px] text-sub">Обновите имя пользователя и пароль</p>

        <div className="space-y-2">
          <p className="text-[13px] font-bold text-sub">Текущие данные</p>
          <input value={currentUser} onChange={(e) => setCurrentUser(e.target.value)} placeholder="Текущее имя пользователя" className="input" autoCapitalize="none" />
          <input type="password" value={currentPass} onChange={(e) => setCurrentPass(e.target.value)} placeholder="Текущий пароль" className="input" />
        </div>

        <div className="space-y-2">
          <p className="text-[13px] font-bold text-sub">Новые данные</p>
          <input value={newUser} onChange={(e) => setNewUser(e.target.value)} placeholder="Новое имя пользователя" className="input" autoCapitalize="none" />
          <input type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)} placeholder="Новый пароль" className="input" />
        </div>

        {error && <p className="text-[13px] text-bad">{error}</p>}
        {msg && <p className="text-[13px] text-ink flex items-center gap-1"><Sparkles className="w-3 h-3" /> {msg}</p>}

        <button onClick={submit} disabled={loading} className="btn btn-primary w-full">
          {loading ? 'Сохраняем…' : 'Сохранить'}
        </button>
      </div>
      <RobotMascot />
    </main>
  );
}
