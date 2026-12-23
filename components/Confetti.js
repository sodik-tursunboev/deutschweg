'use client';

import { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { CONFETTI } from '@/lib/look';
import { saraReact } from '@/lib/saraBus';

export default function Confetti({ show }) {
  useEffect(() => {
    if (!show) return;
    saraReact({ mood: 'star', gesture: 'twirl' });
    const heart = confetti.shapeFromPath({ path: 'M167 72c19,-38 37,-56 75,-56 42,0 76,33 76,75 0,76 -76,151 -151,227 -76,-76 -151,-151 -151,-227 0,-42 33,-75 75,-75 38,0 57,18 76,56z' });
    const base = { colors: CONFETTI, shapes: [heart, 'circle'], disableForReducedMotion: true, zIndex: 70 };
    confetti({ ...base, particleCount: 46, angle: 62, spread: 58, startVelocity: 48, origin: { x: 0, y: 0.75 } });
    confetti({ ...base, particleCount: 46, angle: 118, spread: 58, startVelocity: 48, origin: { x: 1, y: 0.75 } });
  }, [show]);
  return null;
}
