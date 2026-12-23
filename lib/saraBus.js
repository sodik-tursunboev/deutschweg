// Tiny event bus so any screen can make Sara react.
//   saraReact({ mood: 'happy', gesture: 'twirl', text: '…', ms: 2500 })
// mood: idle | happy | sad | thinking | listening | talking | surprised | sleepy | wink | proud | love | star
// gesture: a move from lib/sara3d/stage.js. ms: 0 = until the next reaction.
import { useEffect, useSyncExternalStore } from 'react';

export function saraReact(detail) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('sara:react', { detail: detail || {} }));
}

// Is the big Sara on screen right now? The small one in the corner hides while she is.
let heroes = 0;
const subs = new Set();
const change = (by) => { heroes += by; subs.forEach((f) => f()); };
const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
export const useHeroVisible = () => useSyncExternalStore(subscribe, () => heroes > 0, () => true);

export function useHero(ref) {
  useEffect(() => {
    if (!ref.current) return undefined;
    let on = false;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting !== on) { on = e.isIntersecting; change(on ? 1 : -1); }
    }, { rootMargin: '-90px 0px 0px 0px' });
    io.observe(ref.current);
    return () => { io.disconnect(); if (on) change(-1); };
  }, [ref]);
}
