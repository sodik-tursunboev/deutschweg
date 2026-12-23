// Sara in 3D: every part is generated here (no model files to download).
// Her colours and what she wears come from lib/look.js.
// Units: feet stand on y = 0, the top of the head is near y = 2.95.
import {
  BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CapsuleGeometry, CatmullRomCurve3,
  Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight, LatheGeometry, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, PMREMGenerator, Scene, SphereGeometry, SRGBColorSpace,
  TorusGeometry, TubeGeometry, Vector2, Vector3, DoubleSide, ExtrudeGeometry, Shape,
} from 'three';
import { LOOK } from '../look';
import { makeFace, makeChest } from './face';

const spow = (v, e) => Math.sign(v) * Math.abs(v) ** e;

/** Superellipsoid with exact normals. n = 2 is an ellipsoid, higher = boxier. */
function squircle(a, b, c, n = 2.6, { seg = 64, taper = 0 } = {}) {
  const g = new SphereGeometry(1, seg, Math.round(seg * 0.75));
  const p = g.attributes.position;
  const nor = g.attributes.normal;
  const v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = (Math.abs(v.x / a) ** n + Math.abs(v.y / b) ** n + Math.abs(v.z / c) ** n) ** (-1 / n);
    const x = v.x * k, y = v.y * k, z = v.z * k;
    const s = 1 + taper * (y / b); // taper > 0: narrower at the bottom
    p.setXYZ(i, x * s, y, z * s);
    v.set(spow(x / a, n - 1) / (a * s), spow(y / b, n - 1) / b, spow(z / c, n - 1) / (c * s));
    v.y -= (taper / b) * (Math.abs(x / a) ** n + Math.abs(z / c) ** n) / s;
    v.normalize();
    nor.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

/** Front z of a squircle surface at (x, y). */
const surfaceZ = (x, y, a, b, c, n) => c * Math.max(0, 1 - Math.abs(x / a) ** n - Math.abs(y / b) ** n) ** (1 / n);

/** A glass panel that hugs a squircle's front. uv covers the panel's box. */
function panel({ w, h, e, on, lift, dome, rings = 22, seg = 80, cy = 0 }) {
  const pos = [], uv = [], idx = [];
  for (let r = 0; r <= rings; r++) {
    const k = r / rings;
    for (let s = 0; s <= seg; s++) {
      const t = (s / seg) * Math.PI * 2;
      const x = w * spow(Math.cos(t), 2 / e) * k;
      const y = h * spow(Math.sin(t), 2 / e) * k;
      pos.push(x, y + cy, surfaceZ(x, y + cy, ...on) + lift + dome * (1 - k ** 3) - 0.022 * k ** 14);
      uv.push(0.5 + x / (2 * w), 0.5 + y / (2 * h));
    }
  }
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < seg; s++) {
      const a = r * (seg + 1) + s, b = a + seg + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Tube that follows a panel's outline. */
function rim({ w, h, e, on, lift, radius, cy = 0 }) {
  const pts = [];
  for (let i = 0; i < 72; i++) {
    const t = (i / 72) * Math.PI * 2;
    const x = w * spow(Math.cos(t), 2 / e);
    const y = h * spow(Math.sin(t), 2 / e) + cy;
    pts.push(new Vector3(x, y, surfaceZ(x, y, ...on) + lift));
  }
  return new TubeGeometry(new CatmullRomCurve3(pts, true), 144, radius, 12, true);
}

/** Lathe around the x axis, for ear pods. profile: [[radius, x], …] */
function turned(profile) {
  const g = new LatheGeometry(profile.map(([r, x]) => new Vector2(r, x)), 56);
  g.rotateZ(-Math.PI / 2);
  return g;
}

/** Studio: big soft boxes in a dim room, which gives the shell its gloss. */
function studio() {
  const s = new Scene();
  const room = new Mesh(new SphereGeometry(10, 32, 16), new MeshBasicMaterial({ color: new Color(...LOOK.room), side: BackSide }));
  s.add(room);
  const box = (x, y, z, w, h, r, g, b) => {
    const m = new Mesh(new BoxGeometry(w, h, 0.1), new MeshBasicMaterial({ color: new Color(r, g, b) }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  box(-4, 6, 5, 5, 3.4, 9, 9, 9);      // key, upper left
  box(6, 2, 3, 1.4, 6, 4, 4.4, 5.2);   // tall strip, right
  box(-7, 0, -1, 2, 7, 4.2, 2.6, 3.4); // rosy side fill
  box(0, 8, -3, 7, 3, 5, 5, 5);        // top
  box(5, 1, -7, 3, 5, 6, 2.6, 4);    // pink kicker from behind
  box(0, -7, 1, 12, 6, 0.12, 0.13, 0.17); // dark floor
  return s;
}

function blobTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(6,9,18,0.62)');
  g.addColorStop(0.45, 'rgba(6,9,18,0.34)');
  g.addColorStop(1, 'rgba(6,9,18,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** A soft heart, facing +z, about 1 unit wide. */
function heartGeo(depth = 0.16) {
  const h = new Shape();
  h.moveTo(0, -0.46);
  h.bezierCurveTo(-0.62, -0.02, -0.5, 0.46, -0.2, 0.42);
  h.bezierCurveTo(-0.08, 0.41, 0, 0.3, 0, 0.22);
  h.bezierCurveTo(0, 0.3, 0.08, 0.41, 0.2, 0.42);
  h.bezierCurveTo(0.5, 0.46, 0.62, -0.02, 0, -0.46);
  const g = new ExtrudeGeometry(h, { depth, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.08, bevelSegments: 8, curveSegments: 24 });
  g.center();
  return g;
}

/** One loop of a bow: a puffed teardrop that starts at x = 0 and opens to +x. */
function bowLoop(len = 1, h = 0.62, d = 0.3) {
  const g = new SphereGeometry(1, 48, 32);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const u = (x + 1) / 2;
    const open = 0.16 + 0.95 * Math.sin(Math.min(1, u * 0.95) * Math.PI * 0.62) ** 1.25;
    const fold = 1 - 0.2 * Math.exp(-((y / 0.22) ** 2)) * Math.sin(Math.PI * Math.min(1, u * 1.25));
    p.setXYZ(i, u * len, y * h * open, z * d * open * fold + 0.03 * Math.sin(y * 9) * (1 - u));
  }
  g.computeVertexNormals();
  return g;
}

/** Pleated skirt: a lathe whose hem waves. */
function skirtGeo(top, bottom, height, folds = 11, wave = 0.06) {
  const pr = [];
  for (let i = 0; i <= 22; i++) {
    const t = i / 22;
    pr.push(new Vector2(top + (bottom - top) * t ** 0.72, -height * t));
  }
  const g = new LatheGeometry(pr, 176);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const t = -y / height;
    const a = Math.atan2(z, x);
    const k = 1 + wave * t * Math.cos(a * folds);
    p.setXYZ(i, x * k, y + 0.018 * t * Math.cos(a * folds), z * k);
  }
  g.computeVertexNormals();
  return g;
}

export function buildSara(renderer) {
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio(), 0.035).texture;
  scene.environmentIntensity = 0.5;
  pmrem.dispose();

  const key = new DirectionalLight(0xffffff, 1.5);
  key.position.set(-2.4, 5.2, 4.2);
  key.target.position.set(0, 1.4, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.025;
  Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, top: 2.4, bottom: -2.4, near: 1, far: 12 });
  const back = new DirectionalLight(LOOK.kicker, 1.4);
  back.position.set(3.4, 2.6, -3.6);
  scene.add(key, key.target, back, new HemisphereLight(0xffffff, 0x8f9bb5, 0.25));

  // ---- Materials ----
  const shell = new MeshPhysicalMaterial({ color: LOOK.shell, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.07 });
  const dark = new MeshPhysicalMaterial({ color: LOOK.dark, roughness: 0.42, metalness: 0.15, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  const rubber = new MeshStandardMaterial({ color: LOOK.joint, roughness: 0.7 });
  const pop = new MeshPhysicalMaterial({ color: LOOK.pop, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.15 });
  const satin = new MeshPhysicalMaterial({ color: LOOK.satin, roughness: 0.42, sheen: 1, sheenRoughness: 0.35, sheenColor: new Color(LOOK.sheen), clearcoat: 0.25, side: DoubleSide });
  const cloth = new MeshPhysicalMaterial({ color: LOOK.cloth, roughness: 0.6, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new Color(0xffffff), side: DoubleSide });
  const gold = new MeshPhysicalMaterial({ color: 0xf2b84b, roughness: 0.24, metalness: 0.85, clearcoat: 0.6 });
  const pearl = new MeshPhysicalMaterial({ color: 0xfff6ee, roughness: 0.16, clearcoat: 1, sheen: 0.8, sheenColor: new Color(0xffc9dc) });
  const glow = new MeshBasicMaterial({ color: new Color(...LOOK.glow), toneMapped: false });
  const face = makeFace();
  const chest = makeChest();
  const glass = (map) => new MeshPhysicalMaterial({
    color: 0x06080d, roughness: 0.12, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03,
    emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 1.25, envMapIntensity: 0.75,
  });

  const mesh = (geo, mat, parent, part, x = 0, y = 0, z = 0) => {
    const m = new Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.part = part;
    parent.add(m);
    return m;
  };
  const group = (parent, x = 0, y = 0, z = 0) => {
    const g = new Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };

  // ---- Skeleton ----
  const root = group(scene);           // jump, spin
  const hips = group(root, 0, 0.62, 0); // sway, squash
  const torso = group(hips);
  const neck = group(torso, 0, 0.92, 0);
  const head = group(neck, 0, 0.7, 0);

  // ---- Head ----
  const H = [0.93, 0.735, 0.76, 2.75];
  mesh(squircle(...H, { seg: 96 }), shell, head, 'head');
  const V = { w: 0.735, h: 0.485, e: 3.1, on: H, cy: -0.03 };
  mesh(rim({ ...V, w: V.w + 0.03, h: V.h + 0.03, lift: 0.004, radius: 0.036 }), dark, head, 'face');
  mesh(panel({ ...V, w: V.w + 0.035, h: V.h + 0.035, lift: 0.026, dome: 0.04 }), glass(face.texture), head, 'face').castShadow = false;
  // What she wears on her head.
  const hat = group(head);
  const bow = (parent, x, y, z, size, tilt, mat, tails = true) => {
    const g = group(parent, x, y, z);
    g.rotation.z = tilt;
    g.scale.setScalar(size);
    for (const s of [-1, 1]) {
      const loop = mesh(bowLoop(1, 0.5, 0.3), mat, g, 'bow');
      loop.scale.x = s;
      loop.rotation.set(0, s * 0.32, s * 0.24);
      if (tails) {
        const tail = mesh(squircle(0.17, 0.36, 0.06, 2.6, { seg: 28, taper: -0.35 }), mat, g, 'bow', s * 0.32, -0.36, -0.05);
        tail.rotation.z = s * 0.55;
      }
    }
    mesh(squircle(0.19, 0.22, 0.2, 2.5, { seg: 28 }), mat, g, 'bow', 0, 0, 0.1);
    return g;
  };
  if (LOOK.hat === 'bow') {
    bow(hat, 0.36, 0.74, 0.2, 0.56, -0.3, satin);
  } else if (LOOK.hat === 'kokoshnik') {
    // A tall crescent behind the face, with a pearl edge and a gold stone.
    const k = new Shape();
    k.moveTo(-0.95, 0);
    k.bezierCurveTo(-0.98, 0.42, -0.5, 0.62, 0, 1.02);
    k.bezierCurveTo(0.5, 0.62, 0.98, 0.42, 0.95, 0);
    k.bezierCurveTo(0.6, 0.36, -0.6, 0.36, -0.95, 0);
    const crown = group(hat, 0, 0.36, -0.02);
    crown.rotation.x = -0.16;
    mesh(new ExtrudeGeometry(k, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 5, curveSegments: 40 }), satin, crown, 'bow', 0, 0, -0.05);
    const edge = k.getSpacedPoints(76);
    edge.forEach((q, i) => {
      if (q.y < 0.33 && Math.abs(q.x) < 0.86) return;
      if (i % 2) return;
      mesh(new SphereGeometry(0.043, 18, 14), pearl, crown, 'bow', q.x, q.y, 0.075);
    });
    for (const [x, y, z] of [[0, 0.62, 0.17], [-0.36, 0.45, 0.13], [0.36, 0.45, 0.13], [-0.64, 0.31, 0.1], [0.64, 0.31, 0.1]]) {
      const st = mesh(heartGeo(0.1), gold, crown, 'bow', x, y, 0.08);
      st.scale.setScalar(z);
    }
  } else {
    // Graduation cap, a little to one side.
    const cap = group(hat, 0.04, 0.66, -0.02);
    cap.rotation.set(0.1, 0.42, -0.12);
    mesh(new CylinderGeometry(0.5, 0.56, 0.26, 48), satin, cap, 'bow', 0, 0.04, 0);
    mesh(squircle(0.74, 0.045, 0.74, 7, { seg: 72 }), satin, cap, 'bow', 0, 0.2, 0);
    mesh(new SphereGeometry(0.055, 20, 14), pop, cap, 'bow', 0, 0.255, 0);
    const cord = new CatmullRomCurve3([new Vector3(0, 0.26, 0), new Vector3(0.3, 0.265, 0.36), new Vector3(0.56, 0.25, 0.7), new Vector3(0.58, 0.08, 0.745), new Vector3(0.58, -0.1, 0.75)]);
    mesh(new TubeGeometry(cord, 40, 0.017, 8), pop, cap, 'bow');
    mesh(new CapsuleGeometry(0.05, 0.03, 6, 14), pop, cap, 'bow', 0.58, -0.12, 0.75);
    mesh(squircle(0.062, 0.12, 0.062, 2.6, { seg: 24, taper: -0.3 }), pop, cap, 'bow', 0.58, -0.25, 0.75);
  }

  const ears = [-1, 1].map((s) => {
    const ear = group(head, s * 0.9, -0.02, -0.02);
    ear.scale.x = s;
    mesh(turned([[0, -0.08], [0.31, -0.08], [0.335, -0.05], [0.335, 0.05], [0.315, 0.08], [0.25, 0.085], [0.25, 0.1]]), rubber, ear, 'ear');
    mesh(turned([[0.27, 0.07], [0.27, 0.15], [0.255, 0.18], [0.225, 0.2], [0.19, 0.2], [0.185, 0.17], [0, 0.17]]), dark, ear, 'ear');
    const ring = mesh(new TorusGeometry(0.205, 0.018, 10, 48), glow, ear, 'ear', 0.196, 0, 0);
    ring.rotation.y = Math.PI / 2;
    ring.castShadow = false;
    const cap = mesh(heartGeo(0.12), pop, ear, 'ear', 0.185, 0, 0);
    cap.rotation.y = Math.PI / 2;
    cap.scale.setScalar(0.26);
    return ear;
  });

  // ---- Neck ----
  mesh(new CylinderGeometry(0.17, 0.2, 0.2, 32), rubber, neck, 'body', 0, 0, 0);
  for (const y of [-0.04, 0.02]) {
    mesh(new TorusGeometry(0.185, 0.022, 10, 36), dark, neck, 'body', 0, y, 0).rotation.x = Math.PI / 2;
  }

  // ---- Torso ----
  const T = [0.52, 0.45, 0.42, 2.4];
  const body = mesh(squircle(...T, { taper: 0.17 }), shell, torso, 'belly', 0, 0.44, 0);
  mesh(new TorusGeometry(0.245, 0.045, 14, 44), dark, torso, 'body', 0, 0.87, 0).rotation.x = Math.PI / 2;
  const C = { w: 0.225, h: 0.225, e: 2.3, on: T, cy: 0.07 };
  mesh(rim({ ...C, w: 0.243, h: 0.243, lift: 0.03, radius: 0.026 }), dark, body, 'belly');
  mesh(panel({ ...C, w: 0.246, h: 0.246, lift: 0.045, dome: 0.024, rings: 14, seg: 56 }), glass(chest.texture), body, 'belly').castShadow = false;
  // Volt stripes on both sides of the chest.
  for (const s of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const y = -0.2 + i * 0.045;
      const x = s * (0.37 + 0.028 * Math.sin((i / 10) * Math.PI));
      const k = 1 + 0.17 * (y / T[1]);
      pts.push(new Vector3(x * k, y, surfaceZ(x, y, ...T) * k + 0.002));
    }
    mesh(new TubeGeometry(new CatmullRomCurve3(pts), 30, 0.017, 8), pop, body, 'belly');
  }
  // Waist + pelvis
  mesh(new CylinderGeometry(0.33, 0.33, 0.16, 40), rubber, hips, 'body', 0, 0.0, 0);
  mesh(squircle(0.42, 0.17, 0.34, 2.6), shell, hips, 'body', 0, -0.1, 0);

  // Skirt, with a petticoat edge and a sash.
  mesh(skirtGeo(0.34, 0.7, 0.35, 11, 0.07), satin, hips, 'skirt', 0, 0.1, 0);
  mesh(skirtGeo(0.33, 0.67, 0.395, 13, 0.09), cloth, hips, 'skirt', 0, 0.085, 0);
  const sash = mesh(new TorusGeometry(0.35, 0.05, 14, 56), pop, hips, 'body', 0, 0.1, 0);
  sash.rotation.x = Math.PI / 2;
  if (LOOK.apron) {
    const ap = new LatheGeometry([...Array(15)].map((_, i) => new Vector2(0.375 + 0.335 * (i / 14) ** 0.72, -0.3 * (i / 14))), 48, -0.62, 1.24);
    mesh(ap, cloth, hips, 'skirt', 0, 0.09, 0.012);
    bow(hips, 0.2, 0.1, 0.36, 0.17, 0, pop);
  } else {
    bow(hips, 0, 0.1, -0.42, 0.42, 0, pop);
  }

  // ---- Arms ----
  const arms = [-1, 1].map((s) => {
    const shoulder = group(torso, s * 0.575, 0.67, 0);
    mesh(new SphereGeometry(0.155, 32, 24), rubber, shoulder, 'arm');
    const pad = mesh(squircle(0.205, 0.17, 0.2, 2.2, { seg: 40 }), satin, shoulder, 'arm', s * 0.05, 0.015, 0);
    pad.scale.set(1, 0.96, 1);
    mesh(new CapsuleGeometry(0.085, 0.16, 8, 24), dark, shoulder, 'arm', s * 0.03, -0.2, 0);
    const elbow = group(shoulder, s * 0.03, -0.36, 0);
    mesh(new SphereGeometry(0.105, 26, 18), rubber, elbow, 'arm');
    const fore = mesh(squircle(0.138, 0.22, 0.138, 2.4, { seg: 40, taper: -0.12 }), shell, elbow, 'arm', 0, -0.2, 0);
    fore.castShadow = true;
    const band = mesh(new TorusGeometry(0.146, 0.026, 12, 40), pop, elbow, 'arm', 0, -0.29, 0);
    band.rotation.x = Math.PI / 2;
    const wrist = group(elbow, 0, -0.42, 0);
    mesh(new CylinderGeometry(0.075, 0.09, 0.08, 24), rubber, wrist, 'hand');
    const palm = group(wrist, 0, -0.12, 0);
    palm.scale.setScalar(1.18);
    mesh(squircle(0.12, 0.115, 0.08, 2.5, { seg: 32 }), dark, palm, 'hand');
    const fingers = [-0.074, 0, 0.074].map((fx, i) => {
      const f = group(palm, fx, -0.085, 0);
      f.rotation.z = fx * 1.8;
      mesh(new CapsuleGeometry(0.036, i === 1 ? 0.105 : 0.085, 6, 14), shell, f, 'hand', 0, -0.055, 0);
      return f;
    });
    const thumb = group(palm, -s * 0.105, 0.0, 0.02);
    thumb.rotation.z = -s * 0.85;
    mesh(new CapsuleGeometry(0.037, 0.07, 6, 14), shell, thumb, 'hand', 0, -0.05, 0);
    return { s, shoulder, elbow, wrist, fingers, thumb };
  });

  // ---- Legs ----
  const legs = [-1, 1].map((s) => {
    const leg = group(root, s * 0.2, 0.5, 0);
    mesh(new CylinderGeometry(0.105, 0.115, 0.22, 24), rubber, leg, 'foot', 0, -0.08, 0);
    const shin = mesh(squircle(0.145, 0.15, 0.15, 2.4, { seg: 36 }), shell, leg, 'foot', 0, -0.23, 0);
    shin.castShadow = true;
    const foot = group(leg, 0, -0.4, 0.05);
    mesh(squircle(0.18, 0.115, 0.26, 2.5, { seg: 44 }), satin, foot, 'foot', 0, 0.02, 0.02);
    mesh(squircle(0.19, 0.04, 0.275, 3, { seg: 40 }), cloth, foot, 'foot', 0, -0.06, 0.02);
    const tick = mesh(new CapsuleGeometry(0.02, 0.13, 6, 10), pop, foot, 'foot', 0, 0.118, 0.17);
    tick.rotation.set(0, 0, Math.PI / 2);
    tick.rotation.x = 0.35;
    return { s, leg, foot };
  });

  // Soft contact shadow
  const blob = new Mesh(new PlaneGeometry(2.3, 1.5), new MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.set(0.04, 0.012, 0.03);
  scene.add(blob);

  return { scene, root, hips, hat, torso, neck, head, ears, arms, legs, blob, glow, key, face, chest };
}
