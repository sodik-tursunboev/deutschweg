'use client';

import { useEffect, useState } from 'react';
import { LEVELS, getStoredLevel, setStoredLevel } from '@/lib/level';

export default function LevelSelector({ onChange }) {
  const [level, setLevel] = useState('A1');
  const [open, setOpen] = useState(false);

  useEffect(() => { setLevel(getStoredLevel()); }, []);

  const choose = (id) => {
    setLevel(id);
    setStoredLevel(id);
    setOpen(false);
    onChange?.(id);
  };

  const current = LEVELS.find((l) => l.id === level) || LEVELS[0];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="btn btn-outline btn-sm"
      > {current.label}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-52 rounded-[20px] card p-2 z-40 space-y-1 animate-pop">
            {LEVELS.map((l) => (
              <button
                key={l.id}
                onClick={() => choose(l.id)}
                className={`w-full flex items-center gap-2 rounded-2xl px-3 py-2 text-[13px] font-semibold transition-colors ${
 l.id === level ? 'bg-ink text-white' : 'text-ink hover:bg-mist'
 }`}
              >
                <span className="font-bold">{l.label}</span>
                <span className={l.id === level ? 'opacity-80' : 'text-sub'}>· {l.ru}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
