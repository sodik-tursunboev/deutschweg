'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, History, Smartphone, Monitor, Tablet, MapPin, RefreshCw, Lock } from '@/components/ui/icons';

function deviceIcon(device) {
  if (device === 'Mobile') return Smartphone;
  if (device === 'Tablet') return Tablet;
  return Monitor;
}

function formatWhen(iso) {
  const d = new Date(iso);
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();
  const time = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === today) return `Сегодня, ${time}`;
  if (d.toDateString() === yesterday) return `Вчера, ${time}`;
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }) + `, ${time}`;
}

export default function LoginHistoryPage() {
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [logins, setLogins] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [debugInfo, setDebugInfo] = useState(null);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/login-history?t=${Date.now()}`, { cache: 'no-store' });
      if (res.status === 401) { setUnlocked(false); setLoading(false); return; }
      const data = await res.json();
      if (data.debug) setDebugInfo(data.debug);
      if (!res.ok) throw new Error(data.error);
      setLogins(data.logins || []);
      setUnlocked(true);
    } catch (err) {
      setError(err.message || 'Не удалось загрузить.');
    } finally {
      setLoading(false);
    }
  };

  const unlock = async () => {
    if (!pin.trim()) return;
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch('/api/dev-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setPin('');
      await load();
    } catch (err) {
      setAuthError(err.message || 'Неверный PIN.');
    } finally {
      setAuthLoading(false);
    }
  };

  if (!unlocked) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="w-full max-w-sm card p-6 text-center space-y-4">
          <Lock className="w-7 h-7 text-sub mx-auto" />
          <h1 className="h-display text-[18px] text-ink">Доступ разработчика</h1>
          <p className="text-[13px] text-sub">Эта страница только для разработчика. Введите PIN.</p>
          <input type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && unlock()} placeholder="PIN" className="input" />
          {authError && <p className="text-[13px] text-bad">{authError}</p>}
          <button onClick={unlock} disabled={authLoading} className="w-full rounded-full bg-ink text-white py-2.5 text-[15px] font-semibold disabled:opacity-50">
            {authLoading ? 'Проверяем…' : 'Войти'}
          </button>
          <Link href="/" className="block text-[13px] text-sub hover:text-ink">← Назад в приложение</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-2xl mx-auto min-h-screen px-4 py-6">
      <div className="flex items-center justify-between mb-4">
        <Link href="/" className="inline-flex items-center gap-1.5 text-[15px] text-ink hover:text-ink">
          <ArrowLeft className="w-4 h-4" /> Назад
        </Link>
        <button onClick={load} className="rounded-full bg-white p-2 text-sub hover:text-ink hover:bg-mist transition-colors">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="card p-5 text-center space-y-1 mb-4">
        <History className="w-6 h-6 text-brand mx-auto" />
        <h1 className="h-display text-xl text-ink">История входов</h1>
        <p className="text-[15px] text-sub">Каждый визит — когда, откуда и с какого устройства</p>
        {error && <p className="text-[13px] text-bad pt-1">{error}</p>}
      </div>

      {debugInfo && (
        <div className="rounded-[20px] bg-ink text-white text-[13px] font-mono px-4 py-3 mb-4 space-y-1 break-all">
          <p>База: {debugInfo.connectedTo}</p>
          <p>Записей: {debugInfo.rowsReturned}</p>
          <p>Загружено: {debugInfo.fetchedAt}</p>
        </div>
      )}

      <div className="space-y-2">
        {loading && <p className="text-[15px] text-sub animate-pulse text-center">Загрузка…</p>}
        {!loading && logins.length === 0 && (
          <div className="card p-6 text-center">
            <p className="text-[15px] text-sub">Пока нет записей — они появятся автоматически.</p>
          </div>
        )}
        {logins.map((l) => {
          const Icon = deviceIcon(l.device);
          return (
            <div key={l.id} className="rounded-[20px] card px-4 py-3 flex items-center gap-3">
              <div className="rounded-2xl bg-mist p-2.5 shrink-0"><Icon className="w-5 h-5 text-brand" /></div>
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-semibold text-ink">{formatWhen(l.created_at)}</p>
                <p className="text-[13px] text-sub">{l.browser || '—'} · {l.os || '—'} · {l.device || '—'}</p>
              </div>
              {(l.city || l.country) && (
                <div className="flex items-center gap-1 text-[13px] text-sub shrink-0">
                  <MapPin className="w-3.5 h-3.5" /> {[l.city, l.country].filter(Boolean).join(', ')}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
}
