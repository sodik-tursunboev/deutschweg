'use client';

import { useEffect, useRef, useState } from 'react';
import Sara from './Sara';
import { useHero } from '@/lib/saraBus';

/**
 * Sara at home: the room (day or night by the clock) with her standing on the rug, live in 3D.
 * It fills its parent. floor: where the rug's middle sits, in % from the bottom.
 */
export default function Room({ size = 190, greet = 'wave', className = '', mood, at = '50%' }) {
  const ref = useRef(null);
  const [night, setNight] = useState(false);
  useHero(ref);
  useEffect(() => {
    const h = new Date().getHours();
    setNight(h >= 19 || h < 7);
  }, []);
  // The room leans a little against the pointer, so it has depth behind her.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const move = (e) => {
      const r = ref.current?.getBoundingClientRect();
      if (r && r.bottom > 0) ref.current.style.setProperty('--lean', `${(-((e.clientX / window.innerWidth) * 2 - 1) * 7).toFixed(1)}px`);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);
  return (
    <div ref={ref} className={`absolute inset-0 overflow-hidden ${className}`}>
      <div
        aria-hidden="true"
        className="absolute -inset-x-3 inset-y-0 bg-cover transition-transform duration-500 ease-out"
        style={{ backgroundImage: `url(/art/room-${night ? 'night' : 'day'}.webp)`, backgroundPosition: '50% 88%', transform: 'translateX(var(--lean, 0px))' }}
      />
      <div className="absolute bottom-[5%] -translate-x-1/2" style={{ left: at }}>
        <Sara size={size} greet={greet} mood={mood} />
      </div>
    </div>
  );
}
