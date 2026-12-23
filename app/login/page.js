'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Room from '@/components/Room';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [remembered, setRemembered] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const stored = localStorage.getItem('deutschweg_username');
    if (stored) {
      setUsername(stored);
      setRemembered(true);
    }
  }, []);

  const switchUser = () => {
    setRemembered(false);
    setUsername('');
    setError('');
  };

  const submit = async () => {
    if (!username || !password || loading) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Неверное имя пользователя или пароль.');
      localStorage.setItem('deutschweg_username', data.username || username);
      router.push('/');
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen md:grid md:grid-cols-2 bg-ink">
      <div className="relative h-[44vh] min-h-[300px] md:h-auto">
        <Room size={196} className="md:hidden" />
        <Room size={300} className="hidden md:block" />
      </div>
      <div className="relative z-10 -mt-7 md:mt-0 rounded-t-[28px] md:rounded-none bg-paper min-h-[calc(56vh+28px)] md:min-h-screen px-5 pt-8 pb-12 flex flex-col md:justify-center">
        <form className="w-full max-w-sm mx-auto space-y-3" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <p className="text-[15px] font-bold text-brand">Deutschweg</p>
          <h1 className="h-display text-[clamp(28px,7.5vw,40px)] leading-[1.05] text-balance break-words">{remembered ? `С возвращением, ${username}` : 'Привет!'}</h1>
          <p className="text-[16px] text-sub !mb-5">{remembered ? 'Введи пароль, и продолжим.' : 'Введи имя и пароль, и начнём.'}</p>

          {!remembered && (
            <label className="block text-[14px] font-bold">
              Имя пользователя
              <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" className="input mt-1.5" />
            </label>
          )}
          <label className="block text-[14px] font-bold">
            Пароль
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" autoFocus={remembered} className="input mt-1.5" />
          </label>

          {error && <p role="alert" className="text-[15px] font-semibold text-bad">{error}</p>}

          <button type="submit" disabled={loading} className="btn btn-primary w-full !mt-5">{loading ? 'Проверяем…' : 'Войти'}</button>
          {remembered && <button type="button" onClick={switchUser} className="block mx-auto min-h-[44px] text-[15px] font-semibold text-sub underline underline-offset-4 decoration-line hover:text-ink">Сменить пользователя</button>}
        </form>
      </div>
    </main>
  );
}
