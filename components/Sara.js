'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { LINES, TAPS } from '@/lib/saraLines';

/*
 * Sara, live in 3D (lib/sara3d, Three.js). A still picture of her (public/sara)
 * shows until the engine has loaded, and stays if the device has no WebGL.
 *
 * She looks at the pointer and at the field being typed in, types along, dozes
 * off when nobody is there, and can be tapped, petted and spun around.
 */

const RATIO = 1.244; // height / width of the full-body box
// Must match BLEED in lib/sara3d/stage.js: the picture is larger than its box,
// so raised arms and jumps are never cut off.
const BLEED = {
  full: { left: '-50%', width: '200%', top: '-30%', height: '139%' },
  head: { left: 0, width: '100%', top: 0, height: '100%' },
};
const IDLE_MS = 90000;
const STILLS = ['idle', 'happy', 'sad', 'listening'];
const still = (crop, mood) => `/sara/${crop}-${STILLS.includes(mood) ? mood : ['love', 'star', 'proud', 'wink'].includes(mood) ? 'happy' : 'idle'}.webp`;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const rand = (a, b) => a + Math.random() * (b - a);

export default function Sara({ size = 160, crop = 'full', alive = true, talk = true, mood: fixed, greet, className = '', bubbleSide = 'left', onTap, label = 'Sara' }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const api = useRef(null);
  const timers = useRef({});
  const field = useRef(null);
  const press = useRef(null);
  const [ready, setReady] = useState(false);
  const [reaction, setReaction] = useState(null);
  const [bubble, setBubble] = useState(null);
  const [asleep, setAsleep] = useState(false);
  const [chatty, setChatty] = useState(false);

  const mood = reaction || fixed || (asleep ? 'sleepy' : 'idle');
  const moodRef = useRef(mood);

  useEffect(() => {
    let gone = false;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    import('@/lib/sara3d/stage')
      .then(({ mountSara }) => {
        if (gone || !canvasRef.current) return;
        api.current = mountSara(canvasRef.current, {
          crop, calm,
          onReady: () => { if (!gone) { setReady(true); if (greet) api.current?.play(greet); } },
          onLost: () => { api.current = null; if (!gone) setReady(false); },
        });
        api.current.set({ mood: moodRef.current });
      })
      .catch(() => { /* no WebGL: the still picture stays */ });
    return () => { gone = true; api.current?.destroy(); api.current = null; };
  }, [crop, greet]);

  useEffect(() => { moodRef.current = mood; api.current?.set({ mood }); }, [mood]);
  useEffect(() => { api.current?.set({ talking: chatty }); }, [chatty]);

  const say = useCallback((text, ms = 3400) => {
    if (!talk || !text) return;
    setBubble(text);
    setChatty(true);
    clearTimeout(timers.current.bubble);
    clearTimeout(timers.current.chatty);
    timers.current.bubble = setTimeout(() => setBubble(null), ms);
    timers.current.chatty = setTimeout(() => setChatty(false), Math.min(ms, 500 + text.length * 45));
  }, [talk]);

  const react = useCallback(({ mood: m, gesture, text, ms = 2400 }) => {
    clearTimeout(timers.current.react);
    setReaction(m || 'idle');
    if (gesture) api.current?.play(gesture);
    if (text) say(text, Math.max(ms, 3000));
    if (ms > 0) timers.current.react = setTimeout(() => setReaction(null), ms);
  }, [say]);

  // Pointer, focus, typing, time away
  useEffect(() => {
    if (!alive) return undefined;
    let frame = 0;
    let at = null;
    let typed = 0;
    const lookAt = (x, y) => {
      const r = wrapRef.current?.getBoundingClientRect();
      if (!r) return;
      const dx = x - (r.left + r.width / 2);
      const dy = y - (r.top + r.height * (crop === 'head' ? 0.5 : 0.27));
      const d = Math.max(1, Math.hypot(dx, dy));
      const k = Math.min(1, d / 240);
      api.current?.set({ look: { x: (dx / d) * k, y: (dy / d) * k } });
    };
    const lookAtField = () => {
      const r = field.current?.getBoundingClientRect();
      if (r) lookAt(r.left + Math.min(r.width, 260) / 2 + rand(-40, 40), r.top + r.height / 2);
    };
    const wake = () => {
      clearTimeout(timers.current.idle);
      setAsleep((was) => {
        if (was) setTimeout(() => react({ mood: 'surprised', gesture: 'wave', text: LINES.back }), 0);
        return false;
      });
      timers.current.idle = setTimeout(() => setAsleep(true), IDLE_MS);
    };
    const onMove = (e) => {
      at = { x: e.clientX, y: e.clientY };
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; if (!field.current) lookAt(at.x, at.y); });
      wake();
    };
    const onFocus = (e) => { if (/^(INPUT|TEXTAREA)$/.test(e.target?.tagName || '')) { field.current = e.target; lookAtField(); } };
    const onBlur = () => { field.current = null; };
    const onInput = () => {
      wake();
      lookAtField();
      if (Date.now() - typed > 1000) { typed = Date.now(); api.current?.play('type', 1.3); }
    };
    const on = (e) => react(e.detail);
    const opt = { passive: true };
    window.addEventListener('pointermove', onMove, opt);
    window.addEventListener('pointerdown', onMove, opt);
    window.addEventListener('scroll', wake, opt);
    window.addEventListener('focusin', onFocus);
    window.addEventListener('focusout', onBlur);
    window.addEventListener('input', onInput);
    window.addEventListener('sara:react', on);
    wake();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      window.removeEventListener('scroll', wake);
      window.removeEventListener('focusin', onFocus);
      window.removeEventListener('focusout', onBlur);
      window.removeEventListener('input', onInput);
      window.removeEventListener('sara:react', on);
    };
  }, [alive, crop, react]);

  // Small moves of her own between events
  useEffect(() => {
    if (!alive) return undefined;
    const id = setInterval(() => {
      if (moodRef.current !== 'idle' || field.current || press.current) return;
      const roll = Math.random();
      if (roll < 0.12) react({ mood: 'wink', ms: 900 });
      else if (roll < 0.2) react({ mood: 'happy', gesture: 'twirl', ms: 1700 });
      else if (roll < 0.28) react({ mood: 'happy', gesture: 'curtsy', ms: 1900 });
      else if (roll < 0.36) react({ mood: 'proud', gesture: 'hips', ms: 2200 });
      else if (roll < 0.7) api.current?.set({ look: { x: rand(-0.9, 0.9), y: rand(-0.5, 0.4) } });
    }, 6500);
    return () => clearInterval(id);
  }, [alive, react]);

  useEffect(() => { const ts = timers.current; return () => Object.values(ts).forEach(clearTimeout); }, []);

  // Touching her
  const onPointerDown = (e) => {
    if (!alive || e.button > 0) return;
    press.current = { x: e.clientX, id: e.pointerId, moved: 0, held: false };
    timers.current.hold = setTimeout(() => {
      const p = press.current;
      if (!p || p.moved > 6) return;
      p.held = true;
      react({ mood: 'love', gesture: 'giggle', text: LINES.pet });
    }, 550);
  };
  const onPointerMove = (e) => {
    const p = press.current;
    if (!p) return;
    const dx = e.clientX - p.x;
    p.moved += Math.abs(dx);
    p.x = e.clientX;
    if (p.moved > 6 && !p.held) {
      try { e.currentTarget.setPointerCapture(p.id); } catch { /* pointer already gone */ }
      api.current?.drag(dx * (1.9 / size));
    }
  };
  const release = () => {
    const p = press.current;
    press.current = null;
    clearTimeout(timers.current.hold);
    if (!p || (p.moved <= 6 && !p.held)) return;
    timers.current.noClick = Date.now();
    if (!p.held && ((api.current?.drop() || 0) > 9 || p.moved > size * 3.5)) react({ mood: 'dizzy', gesture: 'shrug', text: LINES.dizzy });
  };
  const onClick = () => {
    if (Date.now() - (timers.current.noClick || 0) < 350) return;
    react({ mood: pick(['happy', 'love', 'proud']), gesture: pick(['wave', 'twirl', 'kiss', 'clap', 'hop', 'curtsy']), text: pick(TAPS) });
    onTap?.();
  };

  const layer = { position: 'absolute', maxWidth: 'none', ...BLEED[crop] };
  return (
    <div ref={wrapRef} className={`relative inline-block ${className}`} style={{ width: size, height: crop === 'head' ? size : size * RATIO }}>
      {talk && bubble && (
        <div role="status" className={`absolute z-40 bottom-[88%] w-max max-w-[210px] pointer-events-none text-left bg-white text-ink text-[14px] font-semibold leading-snug rounded-2xl px-3.5 py-2.5 shadow-lift animate-pop ${bubbleSide === 'left' ? 'right-[45%] rounded-br-md' : 'left-[45%] rounded-bl-md'}`}>{bubble}</div>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {!ready && <img src={still(crop, mood)} alt="" draggable={false} className="pointer-events-none select-none" style={layer} />}
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none" style={{ ...layer, opacity: ready ? 1 : 0 }} />
      {alive && (
        <button
          type="button"
          onClick={onClick}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={release}
          onPointerCancel={release}
          onContextMenu={(e) => press.current && e.preventDefault()}
          aria-label={label}
          style={{ touchAction: 'pan-y', WebkitTouchCallout: 'none' }}
          className="absolute inset-0 select-none cursor-grab active:cursor-grabbing"
        />
      )}
    </div>
  );
}

/** Her face in a circle: a plain picture, so lists of messages stay light. */
export function SaraAvatar({ size = 40, mood, className = '' }) {
  return (
    <span className={`inline-flex rounded-full overflow-hidden shrink-0 bg-pop ${className}`} style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={still('head', mood || 'idle')} alt="" width={size} height={size} draggable={false} className="select-none w-full h-full" />
    </span>
  );
}
