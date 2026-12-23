// The LED screens: face and chest. Everything is drawn from plain numbers, so
// any expression can blend smoothly into any other.
import { CanvasTexture, SRGBColorSpace } from 'three';
import { LOOK } from '../look';

const L = LOOK.led;

const TAU = Math.PI * 2;

// w/h eye size, low = smile lid from below (0..1), top = upper lid (0..1),
// tilt = inner/outer slant of the upper lid, curve = mouth curve, mw = mouth
// width, open = mouth opening, dx/dy = gaze offset.
const E = { w: 0.152, h: 0.212, low: 0, top: 0, tilt: 0, curve: 0.6, mw: 0.088, open: 0, dx: 0, dy: 0, wink: 0, hue: 0 };
export const FACES = {
  idle: { ...E },
  happy: { ...E, w: 0.16, h: 0.19, low: 0.62, curve: 1, mw: 0.12, open: 0.2 },
  sad: { ...E, h: 0.18, top: 0.34, tilt: 0.42, curve: -0.8, mw: 0.075, dy: 0.05 },
  thinking: { ...E, h: 0.165, top: 0.18, curve: 0.05, mw: 0.045, dx: 0.12, dy: -0.12 },
  listening: { ...E, w: 0.15, h: 0.21, curve: 0.3, mw: 0.04 },
  talking: { ...E, curve: 0.5, mw: 0.085 },
  surprised: { ...E, w: 0.165, h: 0.225, curve: 0, mw: 0.045, open: 0.75 },
  sleepy: { ...E, h: 0.17, top: 0.8, curve: 0.15, mw: 0.05, dy: 0.07 },
  wink: { ...E, wink: 1, curve: 0.9, mw: 0.09 },
  proud: { ...E, h: 0.18, top: 0.3, tilt: -0.2, low: 0.2, curve: 0.9, mw: 0.095 },
  love: { ...E, curve: 1, mw: 0.12, open: 0.15 },
  star: { ...E, curve: 1, mw: 0.125, open: 0.35 },
  dizzy: { ...E, curve: -0.2, mw: 0.08, open: 0.2 },
};
// Moods whose eyes are a symbol instead of the usual LED ovals.
const SYMBOL = { love: 'heart', star: 'star', dizzy: 'spiral' };

function heart(x, s) {
  x.beginPath();
  x.moveTo(0, s * 0.95);
  x.bezierCurveTo(-s * 1.5, -s * 0.1, -s * 0.85, -s * 1.15, 0, -s * 0.38);
  x.bezierCurveTo(s * 0.85, -s * 1.15, s * 1.5, -s * 0.1, 0, s * 0.95);
  x.fill();
}
function star(x, s) {
  x.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? s * 0.5 : s * 1.12;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  x.closePath();
  x.lineJoin = 'round';
  x.lineWidth = s * 0.22;
  x.fill();
  x.stroke();
}
function spiral(x, s, t) {
  x.beginPath();
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60) * TAU * 2.2 + t * 7;
    const r = (i / 60) * s * 1.05;
    x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  x.lineWidth = s * 0.2;
  x.lineCap = 'round';
  x.stroke();
}

export function makeFace() {
  const W = 640, H = 422;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  const texture = new CanvasTexture(c);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;

  const eye = (side, f, mood, blink, t) => {
    const cx = W * (0.5 + side * 0.2 + f.dx * 0.9);
    const cy = H * (0.43 + f.dy);
    const w = f.w * W * 0.5, h = f.h * W * 0.5;
    const shut = Math.max(blink, side < 0 ? f.wink : 0);
    x.save();
    x.translate(cx, cy);
    const g = x.createLinearGradient(0, -h, 0, h);
    g.addColorStop(0, L[0]);
    g.addColorStop(0.45, L[1]);
    g.addColorStop(1, L[2]);
    x.fillStyle = g;
    x.strokeStyle = g;
    x.shadowColor = L[2];
    x.shadowBlur = 26;
    if (SYMBOL[mood] && blink < 0.5) {
      const pulse = 1 + 0.08 * Math.sin(t * 9);
      if (mood === 'love') { x.fillStyle = '#FF7A9C'; x.shadowColor = '#FF3D6E'; heart(x, h * 0.92 * pulse); }
      else if (mood === 'star') { x.fillStyle = x.strokeStyle = '#E4FF6B'; x.shadowColor = '#C6FF1F'; star(x, h * 0.86 * pulse); }
      else spiral(x, h, t * side);
      x.restore();
      return;
    }
    const hh = h * (1 - 0.93 * shut);
    // Lids are cut out of the light, on a layer of their own shape.
    x.beginPath();
    const r = Math.min(w, hh);
    x.roundRect(-w, -hh, w * 2, hh * 2, r);
    const lids = f.low > 0.02 || f.top > 0.02;
    x.fill();
    x.shadowBlur = 0;
    if (lids && shut < 0.6) {
      x.fillStyle = '#000';
      if (f.low > 0.02) {
        const ry = hh * 1.7 * f.low;
        x.beginPath();
        x.ellipse(0, hh * 1.32, w * 1.42, ry * 1.12, 0, 0, TAU);
        x.fill();
      }
      if (f.top > 0.02) {
        x.save();
        x.rotate(side * f.tilt);
        x.fillRect(-w * 2.2, -hh * 2.9, w * 4.4, hh * (1.9 + 2 * f.top));
        x.restore();
      }
    } else if (shut < 0.3) {
      // sparkle
      x.fillStyle = 'rgba(255,255,255,0.95)';
      x.beginPath();
      x.ellipse(-w * 0.3, -hh * 0.42, w * 0.25, hh * 0.19, -0.4, 0, TAU);
      x.fill();
    }
    // Lashes: three soft strokes at the outer corner, following the lid.
    if (mood !== 'sleepy') {
      x.strokeStyle = L[1];
      x.lineWidth = 8.5;
      x.lineCap = 'round';
      x.shadowColor = L[2];
      x.shadowBlur = 12;
      const lid = hh * (1 - 1.1 * f.top);
      for (let i = 0; i < 3; i++) {
        const a = [0.3, 0.72, 1.12][i];
        const px = side * Math.cos(a) * w * 1.02, py = -Math.sin(a) * lid * 0.98 - (shut > 0.6 ? 2 : 0);
        const len = [21, 23, 18][i];
        x.beginPath();
        x.moveTo(px, py);
        x.quadraticCurveTo(px + side * len * 0.75, py - len * 0.25, px + side * len * Math.cos(a * 0.7), py - len * (0.35 + Math.sin(a)));
        x.stroke();
      }
    }
    x.restore();
  };

  const draw = (f, mood, blink, talk, t) => {
    x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#000';
    x.fillRect(0, 0, W, H);
    eye(-1, f, mood, blink, t);
    eye(1, f, mood, blink, t);

    // Mouth
    const mx = W * (0.5 + f.dx * 0.75);
    const my = H * (0.765 + f.dy * 0.7);
    const mw = f.mw * W * (1 - 0.12 * talk);
    const open = Math.max(f.open * 0.8, talk);
    x.save();
    x.translate(mx, my);
    x.shadowColor = L[2];
    x.shadowBlur = 18;
    x.strokeStyle = x.fillStyle = L[1];
    x.lineWidth = 11;
    x.lineCap = x.lineJoin = 'round';
    const bend = f.curve * 17;
    x.beginPath();
    x.moveTo(-mw / 1.3, -bend * 0.5);
    x.quadraticCurveTo(0, bend, mw / 1.3, -bend * 0.5);
    if (open > 0.06) {
      x.quadraticCurveTo(0, bend + 74 * open, -mw / 1.3, -bend * 0.5);
      x.closePath();
      x.fill();
    }
    x.stroke();
    x.restore();

    if (mood !== 'sad' && mood !== 'dizzy') {
      x.save();
      x.fillStyle = `rgba(255,110,150,${mood === 'happy' || mood === 'love' || mood === 'proud' ? 0.5 : 0.24})`;
      x.shadowColor = '#FF5C8A';
      x.shadowBlur = 24;
      for (const s of [-1, 1]) {
        x.beginPath();
        x.ellipse(W * (0.5 + s * 0.315 + f.dx * 0.8), H * (0.63 + f.dy), 27, 13, 0, 0, TAU);
        x.fill();
      }
      x.restore();
    }
    texture.needsUpdate = true;
  };
  return { texture, draw };
}

export function makeChest() {
  const S = 160;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  const texture = new CanvasTexture(c);
  texture.colorSpace = SRGBColorSpace;

  const draw = (mood, talk, t) => {
    x.fillStyle = '#000';
    x.fillRect(0, 0, S, S);
    x.save();
    x.translate(S / 2, S / 2);
    x.lineCap = x.lineJoin = 'round';
    x.strokeStyle = x.fillStyle = L[1];
    x.shadowColor = L[2];
    x.shadowBlur = 12;
    x.lineWidth = 11;
    if (talk > 0.02 || mood === 'listening' || mood === 'talking') {
      for (let i = -2; i <= 2; i++) {
        const a = 10 + 26 * Math.abs(Math.sin(t * 8 + i * 1.3)) * (mood === 'listening' ? 0.6 + 0.3 * Math.sin(t * 3) : 1);
        x.beginPath(); x.moveTo(i * 19, -a); x.lineTo(i * 19, a); x.stroke();
      }
    } else if (mood === 'thinking') {
      for (let i = -1; i <= 1; i++) {
        x.globalAlpha = 0.35 + 0.65 * Math.max(0, Math.sin(t * 5 - i));
        x.beginPath(); x.arc(i * 28, 0, 10, 0, TAU); x.fill();
      }
    } else if (mood === 'happy' || mood === 'star' || mood === 'proud') {
      x.strokeStyle = LOOK.badge; x.shadowColor = L[2]; x.lineWidth = 14;
      x.beginPath(); x.moveTo(-28, 2); x.lineTo(-8, 22); x.lineTo(30, -22); x.stroke();
    } else if (mood === 'love') {
      x.fillStyle = '#FF7A9C'; x.shadowColor = '#FF3D6E'; heart(x, 32 + 4 * Math.sin(t * 9));
    } else if (mood === 'sleepy') {
      x.globalAlpha = 0.5 + 0.3 * Math.sin(t * 1.6);
      x.beginPath(); x.moveTo(-18, -20); x.lineTo(18, -20); x.lineTo(-18, 20); x.lineTo(18, 20); x.stroke();
    } else if (mood === 'sad') {
      x.globalAlpha = 0.75;
      x.beginPath(); x.moveTo(-28, 12); x.quadraticCurveTo(0, -16, 28, 12); x.stroke();
    } else if (mood === 'surprised' || mood === 'dizzy') {
      x.strokeStyle = x.fillStyle = '#FFC24B'; x.shadowColor = '#FF9900'; x.lineWidth = 13;
      x.beginPath(); x.moveTo(0, -30); x.lineTo(0, 6); x.stroke();
      x.beginPath(); x.arc(0, 28, 8, 0, TAU); x.fill();
    } else {
      // Her badge at rest: the first letter of the owner's name.
      x.fillStyle = LOOK.badge; x.shadowColor = L[2];
      x.globalAlpha = 0.88 + 0.12 * Math.sin(t * 2.2);
      x.font = '700 82px Manrope, system-ui, sans-serif';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      if (LOOK.letter) x.fillText(LOOK.letter, 0, 5);
      else heart(x, 27 + 1.5 * Math.sin(t * 2.2));
    }
    x.restore();
    texture.needsUpdate = true;
  };
  return { texture, draw };
}
