// One WebGL renderer for the whole app. Every <Sara/> on screen is a "view": a
// plain 2D canvas with its own pose. Each frame the single 3D robot takes the
// view's pose, is rendered once, and the picture is copied into that canvas.
// So changing screens costs nothing and phones never run out of GL contexts.
import { NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Raycaster, Vector2, WebGLRenderer } from 'three';
import { buildSara } from './model';
import { FACES } from './face';
import { LOOK } from '../look';

const FOV = 22;
const TAN = Math.tan((FOV / 2) * (Math.PI / 180));
const TAU = Math.PI * 2;

// The canvas is larger than the layout box, so raised arms and jumps are never cut.
export const BLEED = { full: { top: 0.3, side: 0.5, bottom: 0.09 }, head: { top: 0, side: 0, bottom: 0 } };
const FRAME = { full: { from: -0.03, to: LOOK.tall }, head: { from: 1.2, to: LOOK.tall + 0.28 } };

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sin = Math.sin;
const REST = { z: 0.17, x: 0, ez: 0, ex: -0.22, wz: 0, curl: 0.45 };
const both = (a, b) => [{ ...REST, ...a }, { ...REST, ...(b || a) }];

/** Gestures. t = seconds since start, v = the view. arms: [left, right] of the screen. */
const GESTURES = {
  rest: { s: 0 },
  wave: { s: 1.8, f: (t) => ({ arms: both({}, { z: 1.75, ez: 0.95 + 0.42 * sin(t * 10), curl: 0 }), roll: -0.09, lean: 0.03 }) },
  cheer: { s: 2.2, f: (t) => ({ arms: both({ z: 2.05, ez: 0.45 + 0.25 * sin(t * 13), curl: 1 }), y: 0.3 * Math.abs(sin(t * 6.2)), pitch: -0.16 }) },
  point: { s: 1.8, f: (t, v) => { const a = { x: -1.25, z: 0.5, ex: -0.1, curl: 0.1 }; return { arms: v.look.x < 0 ? both(a, {}) : both({}, a), pitch: 0.04 }; } },
  think: { s: 2.4, f: (t) => ({ arms: both({ z: 0.1, x: -0.45, ex: -1.15, curl: 0.7 }, { z: 0.02, x: -0.95, ex: -1.75, ez: -0.35, curl: 0.8 }), roll: 0.12 + 0.03 * sin(t * 2), pitch: -0.05 }) },
  clap: { s: 1.8, f: (t) => { const k = 0.22 * sin(t * 17); return { arms: both({ x: -0.95, z: 0.02 + k * 0.5, ex: -0.75, ez: -0.42 + k, curl: 0 }), y: 0.05 * Math.abs(sin(t * 8)) }; } },
  dance: { s: 4.2, f: (t) => { const b = sin(t * 7.6); return { arms: both({ z: 1.0 + 0.85 * b, ez: 0.9, curl: 1 }, { z: 1.0 - 0.85 * b, ez: 0.9, curl: 1 }), y: 0.12 * Math.abs(sin(t * 7.6)), roll: 0.14 * b, sway: 0.16 * b, twist: 0.35 * sin(t * 3.8) }; } },
  flex: { s: 2, f: (t) => ({ arms: both({ z: 1.45, ez: 1.75 + 0.12 * sin(t * 12), curl: 1 }), pitch: -0.08, lean: -0.05 }) },
  hips: { s: 2.4, f: () => ({ arms: both({ z: 0.85, ez: -1.45, curl: 0.9 }), pitch: -0.1 }) },
  highfive: { s: 1.3, f: (t) => ({ arms: both({}, { x: -1.9, z: 0.55, ex: -0.25 - 0.5 * Math.max(0, sin(t * 7)), curl: 0 }), y: 0.1 * Math.max(0, sin(t * 7)) }) },
  curtsy: { s: 1.9, f: (t) => { const k = Math.sin(Math.min(1, t / 1.7) * Math.PI); return { arms: both({ z: 0.75, x: -0.1, ez: -0.5, ex: -0.2, curl: 0.9 }), lean: 0.3 * k, pitch: 0.16 * k, y: 0, sway: 0.05 * sin(t * 3) }; } },
  twirl: { s: 1.7, f: (t) => { const u = clamp(t / 1.5, 0, 1); return { arms: both({ z: 1.25, ez: 0.35, curl: 0.2 }), y: 0.1 * Math.abs(sin(t * 4)), turn: TAU * u * u * (3 - 2 * u) }; } },
  kiss: { s: 1.8, f: (t) => ({ arms: both({}, t < 0.7 ? { z: 0.1, x: -1.15, ex: -1.5, ez: -0.3, curl: 0.2 } : { z: 0.95, x: -0.9, ex: -0.2, curl: 0 }), roll: 0.12, lean: t < 0.7 ? 0 : 0.06 }) },
  shrug: { s: 1.8, f: () => ({ arms: both({ z: 0.62, ex: -1.25, ez: 0.5, curl: 0 }), roll: 0.14, y: 0.02 }) },
  hear: { s: 2.4, f: () => ({ arms: both({}, { z: 1.3, x: -0.25, ez: 1.75, curl: 0.15 }), roll: 0.14, lean: 0.05 }) },
  type: { s: 1.2, f: (t) => ({ arms: both({ x: -0.6, z: 0.05, ex: -1.0 + 0.16 * sin(t * 22), curl: 0.3 }, { x: -0.6, z: 0.05, ex: -1.0 - 0.16 * sin(t * 22), curl: 0.3 }) }) },
  giggle: { s: 1.5, f: (t) => ({ arms: both({ x: -0.55, z: -0.05, ex: -1.25, ez: -0.35, curl: 0.4 }), y: 0.03 * Math.abs(sin(t * 20)), roll: 0.07 * sin(t * 20), pitch: 0.1 }) },
  hop: { s: 0.75, f: (t) => ({ arms: both({ z: 0.75, curl: 0.2 }), y: 0.42 * Math.max(0, sin(t * 4.3)) }) },
  nod: { s: 0.75, f: (t) => ({ pitch: 0.2 * sin(t * 13) * Math.max(0, 1 - t) + 0.05 }) },
  shake: { s: 0.9, f: (t) => ({ yaw: 0.34 * sin(t * 13) * Math.max(0, 1 - t) }) },
  slump: { s: 2.4, f: () => ({ arms: both({ z: 0.06, x: -0.12, ex: -0.1, curl: 0.2 }), pitch: 0.2, lean: 0.1 }) },
  spin: { s: 1.1, f: (t) => ({ arms: both({ z: 1.1, ez: 0.2 }), y: 0.2 * Math.max(0, sin(t * 3.2)), turn: TAU * clamp(t / 0.95, 0, 1) ** 2 * (3 - 2 * clamp(t / 0.95, 0, 1)) }) },
};

/** How each mood holds the body when no gesture is playing. */
const POSTURE = {
  sad: { pitch: 0.17, lean: 0.08, arms: both({ z: 0.07 }) },
  sleepy: { pitch: 0.26, roll: 0.1, lean: 0.07, arms: both({ z: 0.09, curl: 0.3 }) },
  listening: { roll: 0.13, lean: 0.06 },
  thinking: { roll: 0.1, pitch: -0.08 },
  surprised: { pitch: -0.12, lean: -0.05, arms: both({ z: 0.5, curl: 0 }) },
  proud: { pitch: -0.1, arms: both({ z: 0.85, ez: -1.45, curl: 0.9 }) },
};

let S = null; // the shared stage
let failed = false;

function stage() {
  if (S) return S;
  if (failed) throw new Error('no webgl');
  try {
    const canvas = document.createElement('canvas');
    const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(1);
    renderer.toneMapping = NeutralToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.setClearColor(0, 0);
    const bot = buildSara(renderer);
    S = {
      canvas, renderer, bot, views: new Set(), raf: 0, w: 0, h: 0,
      camera: new PerspectiveCamera(FOV, 1, 1, 60), ray: new Raycaster(),
      ratio: 2, slow: 0, frames: 0, last: 0,
    };
    canvas.addEventListener('webglcontextlost', (e) => {
      // Views fall back to the still pictures.
      e.preventDefault();
      failed = true;
      const dead = S;
      S = null;
      cancelAnimationFrame(dead.raf);
      dead.views.forEach((v) => v.onLost?.());
    });
    return S;
  } catch (err) {
    failed = true;
    throw err;
  }
}

/** Under-damped spring towards a target: gives the moves their weight. */
function spring(o, key, target, dt, k = 120, c = 15) {
  const vk = `_${key}`;
  const v = o[vk] || 0;
  const cur = o[key] ?? target;
  const nv = v + (k * (target - cur) - c * v) * dt;
  o[vk] = nv;
  o[key] = cur + nv * dt;
  return o[key];
}

function step(v, now, dt) {
  const p = v.pose;
  const t = now - v.born;
  const calm = v.calm;
  const g = GESTURES[v.gesture] || GESTURES.rest;
  let gt = now - v.gestureAt;
  if (g.f && gt > v.gestureFor) { v.gesture = 'rest'; }
  if (calm) gt = 0.16;
  const move = v.gesture !== 'rest' && g.f ? g.f(gt, v) : {};
  const posture = POSTURE[v.mood] || {};
  const amp = calm ? 0 : v.mood === 'sleepy' ? 0.6 : 1;
  const breathe = sin(t * (v.mood === 'sleepy' ? 1.3 : 2.1)) * amp;

  const talking = v.talking && !calm;
  const talk = talking ? clamp(0.22 + 0.5 * Math.abs(sin(t * 11.3) * sin(t * 4.7 + 1)) + 0.25 * sin(t * 17.9), 0.03, 0.85) : 0;
  p.talk = (p.talk || 0) + (talk - (p.talk || 0)) * Math.min(1, dt * 26);

  // Head and body follow whatever she is looking at.
  const lx = v.mood === 'sleepy' ? 0 : v.look.x;
  const ly = v.mood === 'sleepy' ? 0 : v.look.y;
  spring(p, 'yaw', lx * 0.52 + (move.yaw || 0) + sin(t * 0.7) * 0.04 * amp, dt, 95, 14);
  spring(p, 'pitch', ly * 0.3 + (move.pitch ?? posture.pitch ?? 0) + breathe * 0.012 + p.talk * 0.05, dt, 95, 14);
  spring(p, 'roll', (move.roll ?? posture.roll ?? 0) - lx * 0.05 + sin(t * 0.9) * 0.02 * amp, dt, 80, 12);
  spring(p, 'lean', (move.lean ?? posture.lean ?? 0) + ly * 0.03, dt, 70, 13);
  spring(p, 'twist', lx * 0.17 + (move.twist || 0), dt, 60, 12);
  spring(p, 'sway', (move.sway || 0) + sin(t * 0.8) * 0.034 * amp, dt, 70, 12);

  // Jump: stiff on the way up, squash when the feet land.
  const y0 = p.y || 0;
  p.y = Math.max(0, y0 + ((calm ? 0 : move.y || 0) - y0) * Math.min(1, dt * 24));
  if (y0 > 0.05 && p.y <= 0.05) p._sq = -1.5;
  spring(p, 'sq', 0, dt, 190, 13);

  // Free spin by dragging; settles on the nearest full turn.
  if (v.dragging) {
    p.turn = (p.turn || 0) + v.dragBy;
    p._turn = v.dragBy / Math.max(dt, 0.008);
    v.dragBy = 0;
  } else {
    const home = Math.round(((p.turn || 0) + (p._turn || 0) * 0.32) / TAU) * TAU;
    const fast = Math.abs(p._turn || 0) > 7;
    spring(p, 'turn', fast ? (p.turn || 0) + p._turn : home, dt, fast ? 0 : 26, fast ? 1.5 : 6.5);
  }

  const arms = move.arms || posture.arms || both({});
  for (let i = 0; i < 2; i++) {
    const a = p.arms[i];
    const to = arms[i];
    spring(a, 'z', to.z + breathe * 0.02 + p.y * 0.5, dt, 130, 15);
    spring(a, 'x', to.x + (move.arms ? 0 : sin(t * 0.8 + i * 2.4) * 0.05 * amp), dt, 130, 15);
    spring(a, 'ez', to.ez, dt, 190, 17);
    spring(a, 'ex', to.ex, dt, 190, 17);
    spring(a, 'curl', to.curl, dt, 160, 20);
  }

  // Face numbers glide to the mood's expression.
  const f = p.face;
  const target = FACES[v.mood] || FACES.idle;
  for (const k in target) f[k] += (target[k] - f[k]) * Math.min(1, dt * 15);
  f.dx += ((target.dx || lx * 0.085) - f.dx) * Math.min(1, dt * 12);
  f.dy += ((target.dy || ly * 0.09) - f.dy) * Math.min(1, dt * 12);

  // Blink on her own clock.
  if (now > v.blinkAt) { v.blinkFrom = now; v.blinkAt = now + (Math.random() < 0.18 ? 0.32 : 2 + Math.random() * 3.6); }
  const b = (now - (v.blinkFrom ?? -9)) / 0.17;
  p.blink = b < 1 ? sin(b * Math.PI) : 0;
  p.breathe = breathe;
  p.turnShown = (p.turn || 0) + (calm ? 0 : move.turn || 0);
  p.t = t;
}

function applyPose(v) {
  const r = S.bot;
  const p = v.pose;
  r.root.position.y = p.y;
  r.root.rotation.y = p.turnShown;
  const sq = 1 + p.sq * 0.9;
  r.root.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  r.hips.rotation.set(p.lean, p.twist, -p.sway);
  r.hips.position.x = p.sway * 0.5;
  r.torso.scale.setScalar(1 + p.breathe * 0.006);
  r.neck.rotation.set(p.pitch * 0.3, p.yaw * 0.25, 0);
  r.head.rotation.set(p.pitch * 0.8 - p.lean * 0.6, p.yaw * 0.85, p.roll + p.sway * 0.6);
  r.head.position.y = 0.7 + p.breathe * 0.012;
  r.arms.forEach((arm, i) => {
    const a = p.arms[i];
    arm.shoulder.rotation.set(a.x, 0, arm.s * a.z);
    arm.elbow.rotation.set(a.ex, 0, arm.s * a.ez);
    arm.fingers.forEach((f) => { f.rotation.x = -a.curl * 1.3; });
    arm.thumb.rotation.x = -a.curl * 0.7;
  });
  r.legs.forEach((l) => {
    l.leg.rotation.z = p.sway * 0.25;
    l.leg.rotation.x = p.y * 0.5;
    l.foot.rotation.x = p.y * 0.7;
  });
  const lift = clamp(1 - p.y * 1.1, 0.45, 1);
  r.blob.scale.setScalar(lift);
  r.blob.material.opacity = lift * lift;
  r.face.draw(p.face, v.mood, p.blink, p.talk, p.t);
  r.chest.draw(v.mood, p.talk, p.t);
}

function aim(v) {
  const cam = S.camera;
  const fr = FRAME[v.crop];
  const bl = BLEED[v.crop];
  const unit = fr.to - fr.from;
  const from = fr.from - unit * bl.bottom;
  const to = fr.to + unit * bl.top;
  cam.aspect = v.w / v.h;
  const mid = (from + to) / 2;
  const dist = (to - from) / 2 / TAN;
  cam.position.set(0, mid, dist + 0.5);
  cam.rotation.set(0, 0, 0);
  cam.updateProjectionMatrix();
}

function paint(v) {
  const { renderer, canvas, bot } = S;
  if (v.w > S.w || v.h > S.h) {
    S.w = Math.max(S.w, v.w);
    S.h = Math.max(S.h, v.h);
    renderer.setSize(S.w, S.h, false);
  }
  applyPose(v);
  aim(v);
  bot.blob.visible = v.crop === 'full';
  renderer.setViewport(0, 0, v.w, v.h);
  renderer.render(bot.scene, S.camera);
  v.ctx.clearRect(0, 0, v.w, v.h);
  v.ctx.drawImage(canvas, 0, S.h - v.h, v.w, v.h, 0, 0, v.w, v.h);
}

function fit(v) {
  const r = Math.min(window.devicePixelRatio || 1, S.ratio);
  const w = Math.max(2, Math.round(v.canvas.clientWidth * r));
  const h = Math.max(2, Math.round(v.canvas.clientHeight * r));
  if (w !== v.w || h !== v.h) { v.canvas.width = v.w = w; v.canvas.height = v.h = h; }
}

function tick(ms) {
  if (!S) return;
  S.raf = 0;
  const now = ms / 1000;
  let busy = false;
  let any = false;
  for (const v of S.views) {
    if (!v.visible || document.hidden) continue;
    any = true;
    // Full speed while something is happening, half speed at rest (battery).
    const live = v.gesture !== 'rest' || v.dragging || v.talking || Math.abs(v.pose._turn || 0) > 0.2 || now < v.liveUntil;
    if (now - v.at < (v.calm ? 0.1 : live ? 0.012 : 0.03)) continue;
    busy = busy || live;
    const dt = clamp(now - v.at, 0.001, 0.05);
    v.at = now;
    // Two half steps keep the springs stable at low frame rates.
    step(v, now, dt / 2);
    step(v, now, dt / 2);
    fit(v);
    paint(v);
    if (!v.shown) { v.shown = true; v.onReady?.(); }
  }
  // Slow device: fewer pixels first, then no shadows.
  if (busy) {
    const gap = now - S.last;
    if (gap < 0.25) {
      S.frames += 1;
      S.slow += gap > 0.03 ? 1 : 0;
      if (S.frames >= 50) {
        if (S.slow > 30) {
          if (S.ratio > 1.25) S.ratio = S.ratio > 1.5 ? 1.5 : 1.25;
          else S.bot.key.castShadow = false;
        }
        S.frames = S.slow = 0;
      }
    }
  }
  S.last = now;
  if (any) S.raf = requestAnimationFrame(tick);
}

function kick() {
  if (S && !S.raf && !document.hidden) S.raf = requestAnimationFrame(tick);
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', kick);

/** Puts Sara into a canvas. Throws when WebGL is unavailable. */
export function mountSara(canvas, { crop = 'full', calm = false, onReady, onLost } = {}) {
  stage();
  const now = performance.now() / 1000;
  const v = {
    canvas, ctx: canvas.getContext('2d'), crop, calm, onReady, onLost,
    w: 0, h: 0, visible: false, at: 0, born: now - Math.random() * 6, liveUntil: 0,
    mood: 'idle', gesture: 'rest', gestureAt: 0, gestureFor: 0, look: { x: 0, y: 0 }, talking: false,
    dragging: false, dragBy: 0, blinkAt: now + 1.5,
    pose: { y: 0, sq: 0, turn: 0, arms: both({}), face: { ...FACES.idle }, blink: 0 },
  };
  S.views.add(v);
  const io = new IntersectionObserver(([e]) => { v.visible = e.isIntersecting; if (v.visible) kick(); });
  io.observe(canvas);
  const wake = () => { v.liveUntil = performance.now() / 1000 + 0.8; kick(); };
  return {
    set({ mood, look, talking }) {
      if (mood && FACES[mood]) v.mood = mood;
      if (look) v.look = look;
      if (talking !== undefined) v.talking = talking;
      wake();
    },
    play(name, seconds) {
      if (!GESTURES[name]) return;
      v.gesture = name;
      v.gestureAt = performance.now() / 1000;
      v.gestureFor = seconds ?? GESTURES[name].s;
      wake();
    },
    drag(by) { v.dragging = true; v.dragBy += by; wake(); },
    drop() { v.dragging = false; wake(); return Math.abs(v.pose._turn || 0); },
    /** Which part of her is under this point: head, face, ear, belly, arm, hand, foot, body or null. */
    partAt(clientX, clientY) {
      if (!S) return null;
      const r = canvas.getBoundingClientRect();
      if (!r.width || !v.w) return null;
      applyPose(v);
      aim(v);
      S.camera.updateMatrixWorld();
      S.bot.scene.updateMatrixWorld();
      S.ray.setFromCamera(new Vector2(((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2), S.camera);
      const hit = S.ray.intersectObject(S.bot.root, true).find((h) => h.object.userData.part);
      return hit ? hit.object.userData.part : null;
    },
    destroy() { io.disconnect(); S?.views.delete(v); },
  };
}
export const GESTURE_NAMES = Object.keys(GESTURES);
