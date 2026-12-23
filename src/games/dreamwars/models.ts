/**
 * Everything that flies through Dream Wars, built from the same soft shapes as
 * the rest of the dream world. Only the photographer uses these models
 * (studio.ts); the game itself shows the pictures.
 *
 * A model is about 1 unit in radius and looks at the camera (+Z), up is +Y.
 */
import * as THREE from 'three';
import { ModelBuilder } from '../../three/builder';
import { mulberry32 } from '../../core/util';
import type { SpriteName } from './sheet';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const PI = Math.PI;

type Mood = 'angry' | 'grumpy' | 'happy' | 'scared' | 'sleepy' | 'evil';

/** Two shiny eyes, brows, cheeks and a mouth. `z`: how far the face sticks out. */
function face(b: ModelBuilder, o: { y?: number; x?: number; z: number; s?: number; gap?: number; mood: Mood; ink?: string; cheek?: string | null; brow?: string; white?: boolean; tilt?: number }) {
  const s = o.s ?? 1;
  const x0 = o.x ?? 0;
  const y = o.y ?? 0;
  const gap = (o.gap ?? 0.36) * 1;
  const ink = o.ink ?? '#2a1a3c';
  for (const k of [-1, 1]) {
    const x = x0 + k * gap;
    const z = o.z - 0.05;
    if (o.mood === 'sleepy') b.torus(0.13 * s, 0.035 * s, { x, y: y + 0.04, z: z + 0.06, arc: PI, rz: PI, color: ink, finish: 'gloss' });
    else if (o.mood === 'happy') b.torus(0.13 * s, 0.045 * s, { x, y: y - 0.04, z: z + 0.06, arc: PI, color: ink, finish: 'gloss' });
    else {
      if (o.white !== false) {
        b.sphere(0.215 * s, { x, y, z, sz: 0.45, color: '#fffdf8', finish: 'gloss' });
        b.sphere(0.125 * s, { x: x - k * 0.035 * s, y: y - 0.02 * s, z: z + 0.07 * s, sz: 0.45, color: ink, finish: 'gloss' });
      } else b.sphere(0.17 * s, { x, y, z: z + 0.02, sy: 1.15, sz: 0.45, color: ink, finish: 'gloss' });
      b.sphere(0.042 * s, { x: x - 0.045 * s, y: y + 0.06 * s, z: z + 0.135 * s, color: '#ffffff', finish: 'glow' });
      if (o.mood === 'angry' || o.mood === 'evil' || o.mood === 'grumpy')
        b.capsule(0.05 * s, 0.26 * s, { x: x + k * 0.01, y: y + (o.mood === 'grumpy' ? 0.2 : 0.21) * s, z: z + 0.13 * s, rz: PI / 2 + k * (o.mood === 'grumpy' ? 0.24 : 0.52), color: o.brow ?? ink, finish: 'satin' });
      else b.capsule(0.03 * s, 0.12 * s, { x: x + k * 0.03, y: y + 0.33 * s, z: z + 0.04, rz: PI / 2 - k * 0.4, color: o.brow ?? ink, finish: 'satin' });
    }
    if (o.cheek !== null) b.sphere(0.12 * s, { x: x0 + k * (gap + 0.17 * s), y: y - 0.24 * s, z: z - 0.03, sz: 0.3, sy: 0.7, color: o.cheek ?? '#ff8fb0' });
  }
  const my = y - 0.33 * s;
  const mz = o.z + 0.02;
  if (o.mood === 'scared') b.sphere(0.13 * s, { x: x0, y: my, z: mz - 0.05, sy: 1.25, sz: 0.4, color: '#4a1838', finish: 'gloss' });
  else if (o.mood === 'evil') {
    // a wide grin with teeth
    b.sphere(0.27 * s, { x: x0, y: my + 0.06 * s, z: mz - 0.07, sz: 0.4, color: '#4a1030', theta: [PI / 2, PI / 2] });
    for (const k of [-1, 0, 1]) b.cone(0.055 * s, 0.13 * s, { x: x0 + k * 0.13 * s, y: my + 0.005, z: mz + 0.045 * s, rz: PI, sz: 0.5, color: '#fffaf0', finish: 'gloss' });
  } else b.torus(0.13 * s, 0.036 * s, { x: x0, y: my - (o.mood === 'happy' ? -0.05 : 0.1) * s, z: mz, arc: PI, rz: o.mood === 'happy' ? PI : 0, color: ink, finish: 'gloss' });
}

/** a ball that is not quite round */
function lump(seed: number, rough: number, detail = 5, flat = 1): THREE.BufferGeometry {
  const r = mulberry32(seed);
  const waves = Array.from({ length: 9 }, () => ({ d: V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), f: 2 + r() * 4, p: r() * 6 }));
  const g = new THREE.SphereGeometry(1, detail * 10, detail * 7);
  const p = g.getAttribute('position');
  const v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let h = 0;
    for (const w of waves) h += Math.sin(v.dot(w.d) * w.f + w.p);
    v.multiplyScalar(1 + (h / 9) * rough);
    p.setXYZ(i, v.x, v.y, v.z * flat);
  }
  g.computeVertexNormals();
  return g;
}

/** dents: a dark floor with a soft rim */
function craters(b: ModelBuilder, list: [x: number, y: number, size: number][], floor: string, rim: string) {
  for (const [x, y, s] of list) {
    const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), V(x, y, z));
    const e = new THREE.Euler().setFromQuaternion(q);
    b.sphere(s, { x: x * 0.985, y: y * 0.985, z: z * 0.985, rx: e.x, ry: e.y, rz: e.z, sz: 0.16, color: floor });
    b.torus(s, 0.045, { x: x * 0.99, y: y * 0.99, z: z * 0.99, rx: e.x, ry: e.y, rz: e.z, color: rim });
  }
}

function wool(b: ModelBuilder, light: string, dark: string, tail = false) {
  b.sphere(0.93, { color: dark, top: light, finish: 'fabric', seg: 36 });
  const r = mulberry32(4);
  // strands wound in three directions
  for (const [rx, ry, n] of [[0.5, 0.35, 7], [1.75, -0.5, 6], [0.9, 1.25, 6]] as const)
    for (let i = 0; i < n; i++) {
      const o = ((i + 0.5) / n - 0.5) * 1.62;
      const R = Math.sqrt(Math.max(0.02, 0.945 * 0.945 - o * o));
      const axis = V(0, 0, 1).applyEuler(new THREE.Euler(rx, ry, 0));
      b.torus(R, 0.062, { x: axis.x * o, y: axis.y * o, z: axis.z * o, rx, ry, seg: 48, color: r() < 0.5 ? light : dark, top: light, finish: 'fabric' });
    }
  if (tail) b.tube([V(0.55, -0.7, 0.3), V(0.95, -0.98, 0.3), V(1.25, -0.75, 0.25), V(1.1, -0.45, 0.2), V(1.38, -0.3, 0.15)], 0.06, { color: light, finish: 'fabric', seg: 40 });
}

const starShape = (n: number, R: number, r: number) => {
  const s = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) {
    const a = PI / 2 + (i / (n * 2)) * PI * 2;
    const q = i % 2 ? r : R;
    if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    else s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  s.closePath();
  return s;
};
const heartShape = (s: number) => {
  const h = new THREE.Shape();
  h.moveTo(0, -0.85 * s);
  h.bezierCurveTo(-0.5 * s, -0.45 * s, -1.05 * s, -0.05 * s, -0.95 * s, 0.4 * s);
  h.bezierCurveTo(-0.85 * s, 0.85 * s, -0.25 * s, 0.9 * s, 0, 0.42 * s);
  h.bezierCurveTo(0.25 * s, 0.9 * s, 0.85 * s, 0.85 * s, 0.95 * s, 0.4 * s);
  h.bezierCurveTo(1.05 * s, -0.05 * s, 0.5 * s, -0.45 * s, 0, -0.85 * s);
  return h;
};
const boltShape = () => {
  const s = new THREE.Shape();
  s.moveTo(0.25, 1.35);
  s.lineTo(-0.62, -0.1);
  s.lineTo(-0.08, -0.1);
  s.lineTo(-0.3, -1.35);
  s.lineTo(0.62, 0.28);
  s.lineTo(0.08, 0.28);
  s.closePath();
  return s;
};

function bat(b: ModelBuilder, up: boolean) {
  const wing = new THREE.Shape();
  wing.moveTo(0, 0.28);
  wing.quadraticCurveTo(0.6, 0.72, 1.4, 0.5);
  wing.quadraticCurveTo(1.22, 0.16, 1.28, -0.2);
  wing.quadraticCurveTo(1, -0.02, 0.82, -0.36);
  wing.quadraticCurveTo(0.6, -0.12, 0.36, -0.42);
  wing.quadraticCurveTo(0.2, -0.2, 0, -0.3);
  for (const k of [-1, 1]) b.shape(wing, 0.08, { x: k * 0.55, y: up ? 0.12 : -0.12, z: -0.15, sx: k, rz: k * (up ? 0.42 : -0.5), color: '#6a3fae', top: '#a274e8', finish: 'satin', bevel: 0.04 });
  b.sphere(0.82, { color: '#54308f', top: '#8a5ad6', finish: 'fabric', seg: 32 });
  b.sphere(0.5, { y: -0.3, z: 0.42, sz: 0.7, color: '#c7a5f5', finish: 'fabric' });
  for (const k of [-1, 1]) {
    b.cone(0.26, 0.55, { x: k * 0.45, y: 0.82, rz: -k * 0.3, sz: 0.6, color: '#7346bd', finish: 'fabric' });
    b.cone(0.15, 0.36, { x: k * 0.45, y: 0.8, z: 0.1, rz: -k * 0.3, sz: 0.6, color: '#ff9cc4' });
    b.cone(0.06, 0.17, { x: k * 0.13, y: -0.33, z: 0.8, rz: PI, color: '#ffffff', finish: 'gloss' });
  }
  face(b, { y: 0.12, z: 0.8, s: 1.05, gap: 0.3, mood: 'angry', brow: '#2e1758', cheek: '#ff8fc0' });
}

/** the little toy plane; the big one gets its colours from Duddley's outfit */
export interface Paint {
  main: string;
  light: string;
  trim: string;
  nose: string;
}
export function planeHull(b: ModelBuilder, c: Paint, far = 1) {
  void far;
  // body: a chubby drop, nose up
  b.lathe([[0.001, -1.38], [0.2, -1.32], [0.4, -1.02], [0.66, -0.42], [0.76, 0.1], [0.72, 0.62], [0.56, 1.0], [0.36, 1.2], [0.001, 1.24]], { sz: 0.8, color: c.main, top: c.light, finish: 'gloss', seg: 44 });
  b.torus(0.635, 0.05, { y: 0.84, rx: PI / 2, sy: 0.8, color: c.trim, finish: 'gloss' });
  b.torus(0.47, 0.045, { y: -0.86, rx: PI / 2, sy: 0.8, color: c.trim, finish: 'gloss' });
  // nose and propeller
  b.sphere(0.27, { y: 1.24, sy: 0.95, color: c.nose, finish: 'gloss' });
  // wings
  const wing = new THREE.Shape();
  wing.moveTo(0.3, 0.42);
  wing.quadraticCurveTo(1.1, 0.42, 1.52, 0.16);
  wing.quadraticCurveTo(1.72, -0.02, 1.5, -0.24);
  wing.quadraticCurveTo(1.1, -0.36, 0.3, -0.3);
  const tail = new THREE.Shape();
  tail.moveTo(0.1, 0.24);
  tail.quadraticCurveTo(0.55, 0.22, 0.74, -0.02);
  tail.quadraticCurveTo(0.72, -0.2, 0.5, -0.2);
  tail.lineTo(0.1, -0.14);
  for (const k of [-1, 1]) {
    b.shape(wing, 0.1, { sx: k, y: 0.16, z: -0.08, color: c.main, top: c.light, finish: 'gloss', bevel: 0.06 });
    b.capsule(0.055, 0.44, { x: k * 1.24, y: 0.15, z: 0.02, rz: 0.12 * k, color: c.trim, finish: 'gloss' });
    b.shape(tail, 0.08, { sx: k, y: -1.08, z: 0, color: c.main, top: c.light, finish: 'gloss', bevel: 0.05 });
    // guns that look like lollipops
    b.capsule(0.07, 0.34, { x: k * 0.94, y: 0.56, z: 0, color: '#fff6ea', finish: 'gloss' });
    b.sphere(0.12, { x: k * 0.94, y: 0.8, z: 0, color: c.nose, finish: 'gloss' });
  }
  b.box(0.09, 0.42, 0.4, { y: -1.1, z: 0.3, r: 0.04, color: c.trim, finish: 'gloss' });
}

type Make = (b: ModelBuilder) => void;

export const MODELS: Record<SpriteName, Make> = {
  /* ---------------- rocks ---------------- */
  rock0: (b) => {
    b.add(lump(3, 0.16), { color: '#5d4f8c', top: '#b9a6e6', finish: 'satin' });
    craters(b, [[-0.5, 0.62, 0.17], [0.42, 0.72, 0.12], [0.02, 0.62, 0.09], [0.76, 0.42, 0.13], [-0.82, 0.1, 0.1], [-0.62, -0.52, 0.16], [0.66, -0.5, 0.18], [0.12, -0.8, 0.12]], '#44376f', '#bba9ea');
    face(b, { y: 0.06, z: 1.0, s: 1.15, gap: 0.34, mood: 'grumpy', brow: '#3a2c66' });
  },
  rock1: (b) => {
    wool(b, '#ffa3c6', '#e0598f');
    face(b, { y: 0.06, z: 1.02, s: 1.15, gap: 0.34, mood: 'angry', brow: '#8c1f4e', cheek: '#ff5f8f' });
  },
  rock2: (b) => {
    // a lump of rock candy: facets that catch the light
    const g = new THREE.IcosahedronGeometry(1.02, 1).toNonIndexed();
    const p = g.getAttribute('position');
    const seen = new Map<string, number>();
    const r = mulberry32(12);
    for (let i = 0; i < p.count; i++) {
      const k = [p.getX(i), p.getY(i), p.getZ(i)].map((q) => q.toFixed(2)).join();
      if (!seen.has(k)) seen.set(k, 0.88 + r() * 0.24);
      const q = seen.get(k)!;
      p.setXYZ(i, p.getX(i) * q, p.getY(i) * q, p.getZ(i) * q);
    }
    g.computeVertexNormals();
    b.add(g, { color: '#2f9fd6', top: '#b8f4ff', finish: 'gloss' });
    for (const [x, y, z, s, rz] of [[-0.72, 0.62, 0.2, 0.3, 0.7], [0.78, 0.5, 0.3, 0.26, -0.8], [0.66, -0.7, 0.3, 0.28, -2.4], [-0.75, -0.55, 0.35, 0.22, 2.3]] as const)
      b.add(new THREE.ConeGeometry(s, s * 2, 5), { x, y, z, rz, color: '#5fd0f2', top: '#e9fdff', finish: 'gloss' });
    face(b, { y: 0.04, z: 0.98, s: 1.15, gap: 0.34, mood: 'grumpy', ink: '#123a66', cheek: '#ff9cc4' });
  },
  rock3: (b) => {
    // a cookie that got too hot
    b.add(lump(21, 0.1, 5, 0.62), { color: '#a8622c', top: '#eab56c', finish: 'fabric' });
    const r = mulberry32(5);
    let n = 0;
    for (let i = 0; i < 200 && n < 13; i++) {
      const a = r() * PI * 2;
      const d = 0.25 + r() * 0.62;
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d;
      if (Math.abs(x) < 0.62 && y > -0.5 && y < 0.42) continue;
      b.sphere(0.085 + r() * 0.05, { x, y, z: Math.sqrt(1 - d * d) * 0.6 + 0.02, sz: 0.7, color: '#4a2413', finish: 'gloss' });
      n++;
    }
    face(b, { y: 0.06, z: 0.68, s: 1.15, gap: 0.34, mood: 'grumpy', ink: '#3a1a10', cheek: '#ff8a70' });
  },
  comet: (b) => {
    const flame = (s: number, y: number, c1: string, c2: string, z: number) => b.lathe([[0.001, 1.55], [0.2, 1.1], [0.46, 0.7], [0.82, 0.25], [0.92, -0.2], [0.6, -0.75], [0.001, -0.95]], { sx: s, sy: s, sz: s * 0.7, y, z, color: c1, top: c2, finish: 'glow' });
    flame(1.16, 0.42, '#ff5a7a', '#ffc3dd', -0.5);
    flame(0.96, 0.25, '#ff9a3c', '#ffe58a', -0.1);
    for (const k of [-1, 1]) b.lathe([[0.001, 1], [0.16, 0.6], [0.3, 0.2], [0.2, -0.1], [0.001, -0.2]], { x: k * 0.72, y: 0.55, z: -0.35, rz: -k * 0.3, sz: 0.6, color: '#ff7a5c', top: '#ffd0a8', finish: 'glow' });
    b.sphere(0.8, { y: -0.18, color: '#ff8f2e', top: '#ffe27a', finish: 'satin', seg: 32 });
    face(b, { y: -0.12, z: 0.78, s: 1.05, gap: 0.3, mood: 'evil', brow: '#a02a14', cheek: '#ff5f5f' });
  },
  yarn: (b) => {
    wool(b, '#ff6f6a', '#c22b45', true);
    face(b, { y: 0.08, z: 1.02, s: 1.25, gap: 0.36, mood: 'evil', brow: '#6d0d24', cheek: '#ff4f78' });
  },

  /* ---------------- nightmares ---------------- */
  bat0: (b) => bat(b, true),
  bat1: (b) => bat(b, false),
  ghost: (b) => {
    const g = new THREE.SphereGeometry(1, 48, 36);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      let y = p.getY(i);
      const z = p.getZ(i);
      if (y < 0.1) {
        const a = Math.atan2(z, x);
        const k = (0.1 - y) / 1.1;
        const flare = 1 / Math.max(0.35, Math.sqrt(Math.max(0.05, 1 - y * y)));
        y = 0.1 - k * 1.28 - Math.max(0, k - 0.55) * Math.cos(a * 6) * 0.42;
        p.setXYZ(i, x * Math.min(1.55, flare) * (0.98 - k * 0.12), y, z * Math.min(1.55, flare) * 0.95);
      }
    }
    g.computeVertexNormals();
    b.add(g, { color: '#c9b6ff', top: '#ffffff', finish: 'satin' });
    for (const k of [-1, 1]) b.sphere(0.26, { x: k * 0.98, y: -0.18, z: 0.3, sx: 1.2, sy: 0.8, rz: -k * 0.5, color: '#e6dcff', finish: 'satin' });
    face(b, { y: 0.18, z: 1.0, s: 1.15, gap: 0.33, mood: 'scared', white: false, brow: '#7a62d1' });
    // a night cap
    b.cone(0.72, 0.95, { x: 0.08, y: 1.12, rz: -0.28, color: '#7f6ae0', top: '#b8a8ff', finish: 'fabric' });
    b.torus(0.66, 0.13, { y: 0.74, rx: PI / 2, rz: 0, color: '#fff6ea', finish: 'fabric' });
    b.sphere(0.17, { x: 0.42, y: 1.56, color: '#ffe08a', finish: 'fabric' });
  },
  cloud: (b) => {
    for (const [x, y, s, z] of [[-0.95, -0.12, 0.56, 0], [0.98, -0.1, 0.58, 0], [-0.45, 0.42, 0.62, -0.1], [0.38, 0.55, 0.7, -0.15], [0, -0.1, 0.86, 0.1], [-0.55, -0.36, 0.52, 0.12], [0.58, -0.36, 0.54, 0.12]] as const)
      b.sphere(s, { x, y, z, color: '#4c5488', top: '#a5b0e6', finish: 'fabric', seg: 28 });
    b.shape(boltShape(), 0.14, { x: 0.72, y: -0.82, z: 0.2, sx: 0.42, sy: 0.42, rz: -0.12, color: '#ffc22e', top: '#fff3a0', finish: 'gloss' });
    b.shape(boltShape(), 0.14, { x: -0.68, y: -0.84, z: 0.2, sx: 0.36, sy: 0.36, rz: 0.12, color: '#ffc22e', top: '#fff3a0', finish: 'gloss' });
    face(b, { y: 0.04, z: 0.95, s: 1.25, gap: 0.36, mood: 'angry', brow: '#262a58', cheek: '#ff8fc0' });
  },
  ufo: (b) => {
    b.lathe([[0.001, -0.62], [0.55, -0.55], [1.0, -0.34], [1.55, -0.08], [1.6, 0.02], [1.5, 0.12], [0.95, 0.3], [0.7, 0.34], [0.001, 0.34]], { color: '#d2568a', top: '#ffc3dd', finish: 'gloss', seg: 48 });
    b.torus(1.56, 0.07, { rx: PI / 2, color: '#ffe08a', finish: 'gloss', seg: 48 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * PI * 2 + 0.3;
      b.sphere(0.13, { x: Math.cos(a) * 1.22, y: -0.27, z: Math.sin(a) * 1.22, color: ['#8df0ff', '#fff08a', '#b8ff9c'][i % 3], finish: 'glow' });
    }
    // the pilot: a sour green pea
    b.sphere(0.52, { y: 0.62, z: 0.05, color: '#5fb84a', top: '#c6f59a', finish: 'satin', seg: 28 });
    b.within(0.62, [0, 0.66, 0.05], (q) => face(q as ModelBuilder, { z: 0.86, s: 1.3, gap: 0.33, mood: 'angry', brow: '#235a1e', cheek: '#ff9c9c' }));
    for (const k of [-1, 1]) {
      b.capsule(0.03, 0.2, { x: k * 0.2, y: 1.14, rz: -k * 0.4, color: '#5fb84a' });
      b.sphere(0.08, { x: k * 0.27, y: 1.28, color: '#ffe08a', finish: 'glow' });
    }
    b.sphere(0.78, { y: 0.42, z: 0, sy: 1.12, theta: [0, PI / 2], color: '#d6f6ff', finish: 'glass', seg: 32 });
    b.torus(0.78, 0.07, { y: 0.36, rx: PI / 2, color: '#fff1d1', finish: 'gloss' });
  },
  gold: (b) => {
    b.shape(starShape(5, 1.08, 0.64), 0.42, { color: '#ffa51c', top: '#fff28a', finish: 'gloss', bevel: 0.2, y: -0.04 });
    face(b, { y: 0.1, z: 0.44, s: 1.1, gap: 0.27, mood: 'happy', ink: '#7a4a08', cheek: '#ff9c5a' });
  },
  clock: (b) => {
    b.cyl(1, 1, 0.5, { rx: PI / 2, color: '#3f8fd6', top: '#9fdcff', finish: 'gloss', seg: 40 });
    b.torus(0.96, 0.12, { z: 0.24, color: '#ffe08a', finish: 'gloss', seg: 44 });
    b.cyl(0.84, 0.84, 0.06, { rx: PI / 2, z: 0.27, color: '#fffaf0', finish: 'satin', seg: 40 });
    for (let i = 0; i < 12; i++) b.sphere(0.045, { x: Math.sin((i / 6) * PI) * 0.7, y: Math.cos((i / 6) * PI) * 0.7, z: 0.31, color: '#3f6fb4' });
    face(b, { y: 0.12, z: 0.34, s: 1.05, gap: 0.3, mood: 'scared', brow: '#24467c' });
    for (const k of [-1, 1]) {
      b.sphere(0.4, { x: k * 0.62, y: 1.0, rz: -k * 0.55, theta: [0, PI / 2], color: '#ff6f8f', top: '#ffc3d2', finish: 'gloss' });
      b.sphere(0.08, { x: k * 0.85, y: 1.34, color: '#ffe08a', finish: 'gloss' });
      b.capsule(0.09, 0.26, { x: k * 0.62, y: -0.98, rz: k * 0.45, color: '#ffe08a', finish: 'gloss' });
    }
    b.torus(0.3, 0.06, { y: 1.1, arc: PI, color: '#ffe08a', finish: 'gloss' });
  },
  crate: (b) => {
    b.sphere(0.86, { y: 1.8, sy: 1.12, color: '#ff7fae', top: '#ffd0e2', finish: 'gloss', seg: 36 });
    b.sphere(0.13, { x: -0.36, y: 2.2, z: 0.68, sy: 1.6, rz: -0.5, color: '#ffffff', finish: 'glow' });
    b.cone(0.13, 0.17, { y: 0.8, color: '#ff6fa2', finish: 'gloss' });
    b.capsule(0.025, 0.5, { y: 0.58, color: '#fff6ea' });
    b.box(1.5, 1.2, 1.2, { y: -0.34, r: 0.14, seg: 3, color: '#6f5bd6', top: '#b9a6ff', finish: 'satin' });
    b.box(1.62, 0.34, 1.32, { y: 0.24, r: 0.1, seg: 3, color: '#8a76ea', top: '#cdbfff', finish: 'satin' });
    b.box(0.32, 1.42, 1.36, { y: -0.25, r: 0.05, color: '#ffd45c', finish: 'gloss' });
    for (const k of [-1, 1]) b.torus(0.2, 0.09, { x: k * 0.25, y: 0.55, z: 0.12, sx: 1.25, rz: k * 0.35, color: '#ffd45c', finish: 'gloss' });
    b.sphere(0.13, { y: 0.5, z: 0.18, color: '#ffe89a', finish: 'gloss' });
    // a question mark would be too serious: a paw
    b.sphere(0.15, { x: -0.45, y: -0.52, z: 0.6, sz: 0.3, color: '#fff6ea' });
    b.sphere(0.15, { x: 0.45, y: -0.52, z: 0.6, sz: 0.3, color: '#fff6ea' });
    for (const k of [-1, 1]) for (const j of [-1, 0, 1]) b.sphere(0.06, { x: k * 0.45 + j * 0.13, y: -0.3 - Math.abs(j) * 0.05, z: 0.6, sz: 0.4, color: '#fff6ea' });
  },

  /* ---------------- bosses ---------------- */
  vacuum: (b) => {
    // a fat vacuum cleaner with far too many teeth
    b.sphere(0.98, { sy: 0.92, y: 0.05, color: '#1f8f9c', top: '#8df0e6', finish: 'gloss', seg: 48 });
    b.torus(0.97, 0.09, { y: 0.02, rx: PI / 2, color: '#ffe08a', finish: 'gloss', seg: 56 });
    b.box(0.6, 0.2, 0.4, { y: 0.96, z: 0, r: 0.08, color: '#ff6f8f', finish: 'gloss' });
    b.torus(0.34, 0.075, { y: 0.98, arc: PI, color: '#ff6f8f', finish: 'gloss' });
    for (const k of [-1, 1]) {
      // wheels
      b.cyl(0.42, 0.42, 0.24, { x: k * 0.95, y: -0.56, z: 0.12, rz: PI / 2, ry: -k * 0.85, color: '#3a2c66', top: '#5a4a96', finish: 'satin', seg: 36 });
      b.cyl(0.24, 0.24, 0.3, { x: k * 0.96, y: -0.56, z: 0.13, rz: PI / 2, ry: -k * 0.85, color: '#ffe08a', finish: 'gloss', seg: 28 });
      b.cyl(0.1, 0.1, 0.36, { x: k * 0.96, y: -0.56, z: 0.14, rz: PI / 2, ry: -k * 0.85, color: '#ff6f8f', finish: 'gloss', seg: 20 });
      // headlight eyes
      b.cyl(0.33, 0.33, 0.16, { x: k * 0.4, y: 0.36, z: 0.8, rx: PI / 2, color: '#ffe08a', finish: 'gloss', seg: 30 });
      b.sphere(0.29, { x: k * 0.4, y: 0.36, z: 0.85, sz: 0.42, color: '#fff7c8', finish: 'glow' });
      b.sphere(0.13, { x: k * 0.35, y: 0.33, z: 0.97, sz: 0.4, color: '#6d0d24', finish: 'gloss' });
      b.sphere(0.045, { x: k * 0.35 - 0.05, y: 0.4, z: 1.02, color: '#ffffff', finish: 'glow' });
      b.box(0.62, 0.14, 0.16, { x: k * 0.4, y: 0.64, z: 0.9, rz: k * 0.38, r: 0.06, color: '#14535e', finish: 'gloss' });
    }
    // the mouth is the nozzle
    b.box(1.3, 0.56, 0.5, { y: -0.36, z: 0.75, r: 0.2, seg: 4, color: '#ff6f8f', top: '#ffb3c6', finish: 'gloss' });
    b.box(1.04, 0.32, 0.3, { y: -0.37, z: 0.9, r: 0.13, seg: 3, color: '#3a0a22' });
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.165;
      b.cone(0.075, 0.17, { x, y: -0.27, z: 1.06, rz: PI, color: '#fffaf0', finish: 'gloss' });
      b.cone(0.075, 0.15, { x: x + 0.08 * (i < 5 ? 1 : -1), y: -0.47, z: 1.06, color: '#fffaf0', finish: 'gloss' });
    }
    // the hose and the plug
    b.tube([V(-0.6, 0.8, -0.2), V(-1.0, 1.22, -0.2), V(-1.32, 0.9, -0.1), V(-1.22, 0.4, 0.05), V(-1.34, 0.02, 0.1)], 0.1, { color: '#5a4a96', finish: 'satin', seg: 50 });
    b.tube([V(0.6, 0.8, -0.2), V(1.0, 1.2, -0.2), V(1.3, 0.85, -0.1), V(1.16, 0.38, 0)], 0.055, { color: '#3a2c66', finish: 'satin', seg: 40 });
    b.box(0.22, 0.24, 0.18, { x: 1.16, y: 0.26, r: 0.05, color: '#ffe08a', finish: 'gloss' });
    for (const k of [-1, 1]) b.capsule(0.025, 0.12, { x: 1.16 + k * 0.05, y: 0.08, color: '#d8dbe8', finish: 'metal' });
  },
  cucumber: (b) => {
    // every cat's worst dream
    b.capsule(0.72, 1.0, { color: '#2f8a3a', top: '#8fdc66', finish: 'gloss', y: -0.02 });
    const r = mulberry32(7);
    for (let i = 0; i < 46; i++) {
      const a = r() * PI * 2;
      const y = -1.0 + r() * 1.7;
      const R = Math.abs(y) < 0.5 ? 0.72 : Math.sqrt(Math.max(0, 0.72 ** 2 - (Math.abs(y) - 0.5) ** 2));
      if (Math.sin(a) > 0.55 && y > -0.62 && y < 0.55) continue;
      b.sphere(0.05, { x: Math.cos(a) * R, y, z: Math.sin(a) * R, color: '#c9f59a', finish: 'gloss' });
    }
    // sash with medals
    b.torus(0.76, 0.09, { y: -0.52, rx: PI / 2 - 0.28, ry: 0.25, color: '#e4435f', finish: 'fabric', seg: 48 });
    for (const [x, y, c] of [[-0.3, -0.62, '#ffd45c'], [0.02, -0.7, '#9fdcff'], [0.33, -0.62, '#ffd45c']] as const) {
      b.shape(starShape(5, 0.15, 0.08), 0.05, { x, y, z: 0.82, color: c, finish: 'metal' });
    }
    face(b, { y: 0.22, z: 0.72, s: 1.4, gap: 0.3, mood: 'angry', brow: '#174a1e', cheek: '#ffb05c' });
    // moustache
    for (const k of [-1, 1]) b.tube([V(0, -0.1, 0.82), V(k * 0.2, -0.05, 0.84), V(k * 0.42, -0.17, 0.74), V(k * 0.6, 0.0, 0.62)], 0.075, { color: '#174a1e', finish: 'satin' });
    // commander's cap
    b.cyl(0.86, 0.66, 0.3, { y: 0.98, z: 0, color: '#23366e', top: '#3f5cae', finish: 'fabric', seg: 40 });
    b.cyl(0.9, 0.86, 0.1, { y: 1.17, color: '#3f5cae', finish: 'fabric', seg: 40 });
    b.cyl(0.67, 0.67, 0.14, { y: 0.8, color: '#e4435f', finish: 'satin', seg: 40 });
    b.sphere(0.7, { y: 0.74, z: 0.18, sy: 0.12, sz: 1.05, color: '#141c3c', finish: 'gloss' });
    b.shape(starShape(5, 0.2, 0.1), 0.08, { y: 1.02, z: 0.8, color: '#ffd45c', finish: 'metal' });
    // arms on the hips, epaulettes
    for (const k of [-1, 1]) {
      b.tube([V(k * 0.68, 0.02, 0.1), V(k * 1.12, -0.16, 0.18), V(k * 0.8, -0.52, 0.36)], 0.1, { color: '#4aa648', finish: 'gloss' });
      b.sphere(0.16, { x: k * 0.8, y: -0.52, z: 0.38, color: '#fffaf0', finish: 'satin' });
      b.sphere(0.24, { x: k * 0.7, y: 0.1, z: 0.1, sy: 0.5, color: '#ffd45c', finish: 'gloss' });
      b.sphere(0.2, { x: k * 0.32, y: -1.16, z: 0.24, sz: 1.4, sy: 0.7, color: '#141c3c', finish: 'gloss' });
    }
  },
  moon: (b) => {
    b.add(lump(9, 0.05, 6), { color: '#f0982a', top: '#ffee86', finish: 'satin' });
    craters(b, [[-0.86, 0.12, 0.12], [0.88, 0.02, 0.11], [-0.72, -0.5, 0.15], [0.74, -0.46, 0.13], [-0.36, -0.82, 0.12], [0.42, -0.78, 0.15], [0.05, -0.88, 0.08]], '#d07c22', '#ffe48a');
    // heavy eyelids, a big nose and a sulky lip
    for (const k of [-1, 1]) {
      b.sphere(0.27, { x: k * 0.36, y: 0.12, z: 0.86, sz: 0.45, color: '#fffdf8', finish: 'gloss' });
      b.sphere(0.145, { x: k * 0.31, y: 0.06, z: 0.98, sz: 0.4, color: '#3a1a5c', finish: 'gloss' });
      b.sphere(0.05, { x: k * 0.31 - 0.05, y: 0.12, z: 1.05, color: '#ffffff', finish: 'glow' });
      b.sphere(0.3, { x: k * 0.36, y: 0.15, z: 0.86, sz: 0.5, theta: [0, PI * 0.42], color: '#e8b04e', finish: 'satin', rx: 0.25, rz: k * 0.25 });
      b.capsule(0.075, 0.42, { x: k * 0.38, y: 0.46, z: 0.9, rz: PI / 2 + k * 0.42, color: '#a5622a', finish: 'fabric' });
      b.sphere(0.17, { x: k * 0.66, y: -0.24, z: 0.72, sz: 0.3, sy: 0.75, color: '#ff8f7a' });
    }
    b.sphere(0.2, { y: -0.12, z: 1.02, sx: 1.05, color: '#f2b04a', top: '#ffe59a', finish: 'satin' });
    b.tube([V(-0.34, -0.56, 0.84), V(-0.14, -0.42, 0.95), V(0.14, -0.42, 0.95), V(0.34, -0.56, 0.84)], 0.06, { color: '#8a3a2a', finish: 'gloss' });
    // night cap, slipping to one side
    b.sphere(0.84, { y: 0.52, x: 0.05, sy: 0.72, theta: [0, PI / 2], rz: -0.18, color: '#4a3bb0', top: '#8a7af0', finish: 'fabric' });
    b.tube([V(0.2, 1.05, 0), V(0.62, 1.32, 0.05), V(1.05, 1.18, 0.15), V(1.24, 0.78, 0.25)], 0.22, { color: '#5a49c8', finish: 'fabric', seg: 40 });
    b.sphere(0.2, { x: 1.24, y: 0.62, z: 0.28, color: '#ffffff', finish: 'fabric' });
    b.torus(0.83, 0.13, { y: 0.55, x: 0.05, rx: PI / 2, ry: 0.18, color: '#fff6ea', finish: 'fabric', seg: 48 });
    for (const [x, y, z] of [[-0.3, 0.98, 0.5], [0.3, 0.92, 0.62], [0.02, 1.1, 0.25]] as const) b.shape(starShape(5, 0.12, 0.06), 0.03, { x, y, z, rx: -0.6, color: '#ffe08a', finish: 'glow' });
  },
  woof: (b) => {
    // a grumpy bulldog in a flying barrel with two propellers
    b.lathe([[0.001, -1.12], [0.5, -1.08], [0.86, -0.8], [1.0, -0.4], [0.96, -0.12], [0.9, -0.08], [0.001, -0.1]], { color: '#a8323f', top: '#ff7f86', finish: 'gloss', seg: 48 });
    b.torus(0.97, 0.08, { y: -0.12, rx: PI / 2, color: '#ffe08a', finish: 'gloss', seg: 48 });
    b.torus(0.88, 0.06, { y: -0.78, rx: PI / 2, color: '#ffe08a', finish: 'gloss', seg: 48 });
    b.sphere(0.2, { y: -0.52, z: 0.94, sz: 0.3, color: '#fff6ea' });
    for (const j of [-1.5, -0.5, 0.5, 1.5]) b.sphere(0.075, { x: j * 0.13, y: -0.24 - Math.abs(j) * 0.05, z: 0.97, sz: 0.3, color: '#fff6ea' });
    for (const k of [-1, 1]) {
      b.capsule(0.08, 0.5, { x: k * 1.08, y: -0.42, rz: PI / 2 - k * 0.3, color: '#5a4a96', finish: 'satin' });
      b.sphere(0.13, { x: k * 1.32, y: -0.3, color: '#ffe08a', finish: 'gloss' });
      b.sphere(0.32, { x: k * 1.32, y: -0.16, sy: 0.07, sx: 0.75, color: '#dfe8ff', finish: 'glass' });
      b.capsule(0.03, 0.34, { x: k * 1.32, y: -0.17, rz: PI / 2, color: '#fff6ea', finish: 'gloss' });
    }
    // the head
    b.sphere(0.76, { y: 0.4, sx: 1.08, sy: 0.96, color: '#b9793f', top: '#f0bd80', finish: 'fabric', seg: 40 });
    for (const k of [-1, 1]) {
      b.sphere(0.32, { x: k * 0.27, y: 0.1, z: 0.6, sy: 0.9, sz: 0.8, color: '#fff1dc', finish: 'fabric' });
      b.lathe([[0.001, 0.42], [0.18, 0.3], [0.25, 0], [0.18, -0.32], [0.001, -0.44]], { x: k * 0.84, y: 0.52, z: 0.02, rz: k * 0.32, sz: 0.5, color: '#7a4a24', finish: 'fabric' });
      b.sphere(0.22, { x: k * 0.31, y: 0.48, z: 0.62, sz: 0.45, color: '#fffdf8', finish: 'gloss' });
      b.sphere(0.125, { x: k * 0.27, y: 0.45, z: 0.71, sz: 0.4, color: '#2a1a3c', finish: 'gloss' });
      b.sphere(0.042, { x: k * 0.27 - 0.045, y: 0.5, z: 0.77, color: '#ffffff', finish: 'glow' });
      b.capsule(0.06, 0.3, { x: k * 0.32, y: 0.7, z: 0.68, rz: PI / 2 + k * 0.42, color: '#5a3216', finish: 'fabric' });
      b.cone(0.08, 0.2, { x: k * 0.3, y: 0.02, z: 0.84, color: '#ffffff', finish: 'gloss' });
      // paws on the rim
      b.sphere(0.2, { x: k * 0.56, y: -0.08, z: 0.76, sy: 0.75, color: '#f0bd80', finish: 'fabric' });
    }
    b.sphere(0.16, { y: 0.26, z: 0.86, sx: 1.25, sy: 0.85, color: '#33202e', finish: 'gloss' });
    b.sphere(0.25, { y: -0.06, z: 0.62, sz: 0.7, sy: 0.55, color: '#8a2a3c' });
    // the captain's hat
    b.lathe([[0.001, 0.4], [0.34, 0.36], [0.5, 0.12], [0.54, -0.1], [0.001, -0.1]], { y: 1.06, color: '#2a3a86', top: '#5a78d8', finish: 'fabric' });
    const brim = new THREE.Shape();
    brim.moveTo(-0.92, -0.08);
    brim.quadraticCurveTo(-0.5, 0.5, 0, 0.42);
    brim.quadraticCurveTo(0.5, 0.5, 0.92, -0.08);
    brim.quadraticCurveTo(0, 0.22, -0.92, -0.08);
    b.shape(brim, 0.16, { y: 0.98, z: 0.42, rx: -0.12, color: '#2a3a86', top: '#5a78d8', finish: 'fabric', bevel: 0.06 });
    b.capsule(0.12, 0.09, { y: 1.18, z: 0.62, rz: PI / 2, color: '#fff6ea', finish: 'gloss' });
    for (const k of [-1, 1]) for (const j of [-1, 1]) b.sphere(0.075, { x: k * 0.17, y: 1.18 + j * 0.06, z: 0.64, color: '#fff6ea', finish: 'gloss' });
  },

  /* ---------------- what they throw ---------------- */
  slice: (b) => {
    b.cyl(1, 1, 0.3, { rx: PI / 2, color: '#2f8a3a', finish: 'gloss', seg: 40 });
    b.cyl(0.86, 0.86, 0.34, { rx: PI / 2, color: '#d9f7a8', finish: 'gloss', seg: 40 });
    for (let i = 0; i < 6; i++) b.sphere(0.12, { x: Math.cos((i / 3) * PI) * 0.46, y: Math.sin((i / 3) * PI) * 0.46, z: 0.16, rz: (i / 3) * PI, sx: 1.6, sz: 0.3, color: '#8fcf5a', finish: 'gloss' });
  },
  bone: (b) => {
    b.capsule(0.27, 1.2, { rz: PI / 2, color: '#fff1d8', top: '#ffffff', finish: 'gloss' });
    for (const k of [-1, 1]) for (const j of [-1, 1]) b.sphere(0.36, { x: k * 0.86, y: j * 0.29, color: '#fff1d8', top: '#ffffff', finish: 'gloss' });
  },
  bunny: (b) => {
    b.add(lump(14, 0.3, 5), { sx: 0.95, sy: 0.88, sz: 0.9, color: '#8f8aa8', top: '#e2deee', finish: 'fabric' });
    const r = mulberry32(3);
    for (let i = 0; i < 26; i++) {
      const a = r() * PI * 2;
      const q = 0.7 + r() * 0.3;
      b.sphere(0.17 + r() * 0.1, { x: Math.cos(a) * q, y: Math.sin(a) * q * 0.9, z: (r() - 0.5) * 0.7, color: '#a7a2bd', top: '#e2deee', finish: 'fabric' });
    }
    for (const k of [-1, 1]) {
      b.capsule(0.17, 0.5, { x: k * 0.36, y: 1.12, rz: -k * 0.22, color: '#b9b4cc', finish: 'fabric' });
      b.capsule(0.085, 0.36, { x: k * 0.36, y: 1.12, z: 0.13, rz: -k * 0.22, color: '#ffb3cf' });
    }
    face(b, { y: 0.05, z: 0.92, s: 1.2, gap: 0.34, mood: 'angry', cheek: '#ff9cc4' });
  },
  shard: (b) => {
    const m = new THREE.Shape();
    m.absarc(0, 0, 1, PI * 0.3, PI * 1.7, false);
    m.absarc(0.55, 0, 0.82, PI * 1.6, PI * 0.4, true);
    b.shape(m, 0.34, { color: '#f0a020', top: '#fff6b8', finish: 'gloss', bevel: 0.12, rz: 0.3, x: 0.1 });
  },
  ball: (b) => {
    b.sphere(1, { color: '#a8c21f', top: '#eaff6a', finish: 'fabric', seg: 36 });
    for (const k of [-1, 1]) b.torus(0.8, 0.065, { x: k * 0.5, z: 0.33, ry: k * 0.98, color: '#ffffff', finish: 'fabric', seg: 44 });
  },
  zap: (b) => b.shape(boltShape(), 0.3, { color: '#ffae1c', top: '#fffbc0', finish: 'gloss', bevel: 0.1 }),

  /* ---------------- Duddley's side ---------------- */
  salmon: (b) => {
    // a fish with a rocket in its tail
    b.lathe([[0.001, 1.4], [0.34, 1.15], [0.58, 0.55], [0.56, -0.05], [0.3, -0.75], [0.12, -0.95], [0.001, -0.95]], { sz: 0.75, color: '#ff7f5c', top: '#ffd0b0', finish: 'gloss' });
    const t = new THREE.Shape();
    t.moveTo(0, 0.2);
    t.quadraticCurveTo(0.7, -0.1, 0.75, -0.72);
    t.quadraticCurveTo(0.35, -0.5, 0, -0.42);
    t.quadraticCurveTo(-0.35, -0.5, -0.75, -0.72);
    t.quadraticCurveTo(-0.7, -0.1, 0, 0.2);
    b.shape(t, 0.12, { y: -0.85, color: '#ff5f7a', top: '#ffb3a0', finish: 'gloss' });
    for (const k of [-1, 1]) {
      b.sphere(0.3, { x: k * 0.62, y: 0.1, sx: 1.1, sy: 0.55, sz: 0.2, rz: -k * 0.7, color: '#ff5f7a', finish: 'gloss' });
      b.sphere(0.17, { x: k * 0.3, y: 0.86, z: 0.3, color: '#ffffff', finish: 'gloss' });
      b.sphere(0.09, { x: k * 0.3, y: 0.9, z: 0.44, color: '#2a1a3c', finish: 'gloss' });
    }
    b.torus(0.5, 0.05, { y: 0.32, rx: PI / 2, sy: 0.75, color: '#fff1d8', finish: 'gloss' });
  },
  wingman: (b) => {
    b.within(0.92, [0, 0, 0], (q) => planeHull(q as ModelBuilder, { main: '#ffb02e', light: '#fff0a0', trim: '#fff6ea', nose: '#ff6f8f' }));
    // a chick at the stick
    b.sphere(0.5, { y: 0.05, z: 0.62, color: '#ffd23c', top: '#fff29a', finish: 'fabric' });
    b.cone(0.13, 0.22, { y: 0.0, z: 1.12, rx: PI / 2, color: '#ff8a2e', finish: 'gloss' });
    for (const k of [-1, 1]) {
      b.sphere(0.085, { x: k * 0.2, y: 0.14, z: 1.03, color: '#2a1a3c', finish: 'gloss' });
      b.torus(0.17, 0.04, { x: k * 0.2, y: 0.36, z: 0.93, rx: -0.4, color: '#8a5a3c', finish: 'gloss' });
    }
    b.torus(0.47, 0.06, { y: 0.3, z: 0.6, rx: PI / 2 - 0.4, color: '#8a5a3c', finish: 'satin' });
  },
  dust: (b) => {
    b.shape(starShape(5, 1.0, 0.56), 0.3, { color: '#ff5fc0', top: '#ffe66a', finish: 'gloss', bevel: 0.18 });
  },
  dPower: (b) => {
    // up, up!
    for (const y of [0.32, -0.36]) {
      const c = new THREE.Shape();
      c.moveTo(0, 0.52);
      c.lineTo(0.78, -0.14);
      c.lineTo(0.5, -0.42);
      c.lineTo(0, 0.0);
      c.lineTo(-0.5, -0.42);
      c.lineTo(-0.78, -0.14);
      c.closePath();
      b.shape(c, 0.3, { y, color: '#ff5a3c', top: '#ffd24a', finish: 'gloss', bevel: 0.09 });
    }
  },
  dLaser: (b) => {
    ['#ff5f6d', '#ff9a3c', '#ffe04a', '#6fdc6a', '#5ab4ff', '#a97bff'].forEach((c, i) => b.torus(0.92 - i * 0.125, 0.068, { y: -0.36, arc: PI, color: c, finish: 'gloss', seg: 40 }));
    for (const k of [-1, 1]) for (const [x, y, s] of [[0, 0, 0.26], [0.22, -0.05, 0.2], [-0.22, -0.05, 0.2]] as const) b.sphere(s, { x: k * 0.6 + x, y: -0.42 + y, z: 0.12, color: '#ffffff', finish: 'fabric' });
  },
  dFish: (b) => b.within(0.7, [0, 0, 0], (q) => MODELS.salmon(q as ModelBuilder), 0),
  dWing: (b) => b.within(0.66, [0, -0.02, 0], (q) => MODELS.wingman(q as ModelBuilder), 0),
  dShield: (b) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.92);
    s.quadraticCurveTo(0.4, 0.68, 0.8, 0.66);
    s.quadraticCurveTo(0.86, -0.36, 0, -0.94);
    s.quadraticCurveTo(-0.86, -0.36, -0.8, 0.66);
    s.quadraticCurveTo(-0.4, 0.68, 0, 0.92);
    b.shape(s, 0.24, { color: '#ffd45c', top: '#fff3b8', finish: 'gloss', bevel: 0.1 });
    b.shape(s, 0.3, { sx: 0.76, sy: 0.76, z: 0.06, color: '#3f8fe0', top: '#a5e4ff', finish: 'gloss', bevel: 0.06 });
    b.shape(heartShape(0.34), 0.12, { z: 0.3, y: 0.05, color: '#ffffff', finish: 'gloss', bevel: 0.05 });
  },
  dMagnet: (b) => {
    b.torus(0.56, 0.24, { y: 0.16, arc: PI, color: '#e4435f', top: '#ff8f9f', finish: 'gloss', seg: 40 });
    for (const k of [-1, 1]) {
      b.cyl(0.24, 0.24, 0.42, { x: k * 0.56, y: -0.05, color: '#e4435f', finish: 'gloss' });
      b.cyl(0.245, 0.245, 0.36, { x: k * 0.56, y: -0.44, color: '#eef1fa', finish: 'gloss' });
    }
  },
  dSlow: (b) => {
    // a snail: nobody is slower
    b.capsule(0.21, 1.02, { x: -0.02, y: -0.62, rz: PI / 2, color: '#e8a86a', top: '#ffdca8', finish: 'satin' });
    b.capsule(0.2, 0.42, { x: -0.64, y: -0.3, rz: 0.24, color: '#e8a86a', top: '#ffdca8', finish: 'satin' });
    b.sphere(0.62, { x: 0.2, y: 0.02, sz: 0.62, color: '#5a8fe8', top: '#b0dcff', finish: 'gloss' });
    b.torus(0.4, 0.075, { x: 0.2, y: 0.02, z: 0.31, color: '#ffffff', finish: 'gloss' });
    b.torus(0.17, 0.07, { x: 0.2, y: 0.02, z: 0.39, color: '#ffffff', finish: 'gloss' });
    for (const k of [-1, 1]) {
      b.capsule(0.045, 0.22, { x: -0.72 + k * 0.13, y: 0.14, z: k * 0.05, rz: -k * 0.25, color: '#e8a86a' });
      b.sphere(0.13, { x: -0.72 + k * 0.18, y: 0.32, z: k * 0.05 + 0.03, color: '#ffffff', finish: 'gloss' });
      b.sphere(0.065, { x: -0.74 + k * 0.18, y: 0.32, z: k * 0.05 + 0.14, color: '#2a1a3c', finish: 'gloss' });
    }
  },
  dBomb: (b) => {
    b.sphere(0.76, { y: -0.18, color: '#33265c', top: '#7a66c2', finish: 'gloss', seg: 36 });
    b.cyl(0.24, 0.24, 0.22, { x: 0.32, y: 0.5, rz: -0.52, color: '#5a4a96', finish: 'gloss' });
    b.tube([V(0.38, 0.6, 0), V(0.52, 0.86, 0), V(0.76, 0.84, 0)], 0.05, { color: '#fff1d8' });
    b.shape(starShape(6, 0.3, 0.14), 0.08, { x: 0.8, y: 0.84, z: 0.05, color: '#ff9a2e', top: '#fff29a', finish: 'glow' });
    face(b, { y: -0.12, z: 0.76, s: 1, gap: 0.27, mood: 'happy', ink: '#ffffff', cheek: '#ff8fc0' });
  },
  dHeart: (b) => {
    b.shape(heartShape(0.84), 0.34, { color: '#e8345c', top: '#ff9cb4', finish: 'gloss', bevel: 0.2, y: -0.02 });
    b.sphere(0.12, { x: -0.42, y: 0.4, z: 0.4, sy: 0.6, rz: 0.6, color: '#ffffff', finish: 'glow' });
  },
};
