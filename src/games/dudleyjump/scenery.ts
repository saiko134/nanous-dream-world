/**
 * The places Dudley jumps to: seven landmarks that wait far above him and come
 * closer with every hop, and two little islands that drift by in every world.
 * Only the photographer uses these models (studio.ts).
 *
 * A landmark stands on y = 0, is about 4.4 wide and 4.6 high and faces +Z.
 */
import * as THREE from 'three';
import { mulberry32 } from '../../core/util';
import type { ModelBuilder } from '../../three/builder';
import { face, heartShape, starShape } from '../dreamwars/models';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
type B = ModelBuilder;

/* ---------------- parts ---------------- */

/** a floating island: a soft top and a rock that ends in a point */
function island(b: B, r: number, o: { top: string; light: string; rock: string; pale: string; deep?: number; seed?: number; z?: number; crystals?: string }) {
  const rnd = mulberry32(o.seed ?? 1);
  const deep = o.deep ?? 1.02;
  const flat = o.z ?? 0.55;
  b.sphere(r, { y: -0.06, sy: 0.13, sz: flat, color: o.top, top: o.light, finish: 'fabric', seg: 44 });
  const n = r > 1.6 ? 17 : 12;
  for (let ring = 0; ring < 6; ring++) {
    const k = ring / 5.6;
    const R = r * (0.95 - Math.pow(k, 0.8) * 0.86);
    const count = Math.max(3, Math.round(n * (1 - k * 0.8)));
    for (let i = 0; i < count; i++) {
      const a = (i / count) * PI * 2 + ring * 0.7;
      const s = r * (r > 1.6 ? 0.15 : 0.19) * (0.8 + rnd() * 0.45);
      b.add(new THREE.DodecahedronGeometry(s, 0), {
        x: Math.cos(a) * R * 0.92,
        y: -0.1 - s * 1.1 - k * deep - rnd() * 0.06,
        z: Math.sin(a) * R * flat * 0.9,
        sy: 1.2 + rnd() * 0.3,
        ry: rnd() * 3,
        rz: rnd() - 0.5,
        color: ring > 3 ? o.rock : i % 3 ? o.rock : o.pale,
        top: o.pale,
        finish: 'satin',
      });
    }
  }
  b.cone(r * 0.86, deep * 1.15, { y: -0.12 - deep * 0.56, rz: PI, sz: flat, color: o.rock, top: o.rock, finish: 'satin' });
  b.add(new THREE.DodecahedronGeometry(r * 0.13, 0), { y: -0.24 - deep, sy: 1.9, color: o.rock, top: o.pale, finish: 'satin' });
  if (o.crystals)
    for (const [x, y] of [
      [-0.42, 0.42],
      [0.36, 0.55],
      [0.06, 0.78],
    ])
      b.add(new THREE.OctahedronGeometry(0.13 * r, 0), { x: x * r, y: -0.2 - y * deep, z: r * flat * 0.6, sy: 1.8, rz: x, color: o.crystals, top: '#ffffff', finish: 'gloss' });
  // tufts that hang over the edge
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * PI + 0.1;
    b.sphere(r * (0.075 + rnd() * 0.04), { x: Math.cos(a) * r * 0.95, y: -0.13 - rnd() * 0.05, z: Math.sin(a) * r * flat * 0.95, color: o.top, top: o.light, finish: 'fabric', seg: 14 });
  }
}
function puffs(b: B, list: [number, number, number, number][], color = '#e8dcff', top = '#ffffff') {
  for (const [x, y, z, s] of list)
    for (const [dx, dy, k] of [
      [-0.8, -0.1, 0.62],
      [0, 0.12, 0.9],
      [0.8, -0.06, 0.66],
      [0.36, -0.24, 0.6],
      [-0.4, -0.24, 0.6],
    ])
      b.sphere(k * s, { x: x + dx * s, y: y + dy * s, z, sy: 0.82, color, top, finish: 'fabric', seg: 22 });
}
const glowWindow = (b: B, x: number, y: number, z: number, w = 0.13, h = 0.2, frame = '#fff4e4') => {
  b.box(w + 0.05, h + 0.05, 0.03, { x, y, z, color: frame, r: 0.012 });
  b.box(w, h, 0.03, { x, y, z: z + 0.012, color: '#ffc65c', top: '#ffedaa', r: 0.012, finish: 'glow' });
  b.box(0.014, h, 0.012, { x, y, z: z + 0.032, color: frame, r: 0 });
  b.box(w, 0.014, 0.012, { x, y, z: z + 0.032, color: frame, r: 0 });
};
const roundWindow = (b: B, x: number, y: number, z: number, r = 0.1, frame = '#fff4e4') => {
  b.cyl(r, r, 0.03, { x, y, z, rx: PI / 2, color: '#ffc65c', top: '#ffedaa', finish: 'glow', seg: 24 });
  b.torus(r, 0.026, { x, y, z: z + 0.012, color: frame, seg: 24 });
  b.box(0.014, r * 2, 0.012, { x, y, z: z + 0.024, color: frame, r: 0 });
  b.box(r * 2, 0.014, 0.012, { x, y, z: z + 0.024, color: frame, r: 0 });
};
/** a little house with a steep roof; `y` is the floor */
function house(b: B, x: number, y: number, z: number, o: { w?: number; h?: number; d?: number; wall: string; roof: string; tip: string; ry?: number; chimney?: boolean; door?: string }) {
  const w = o.w ?? 0.62;
  const h = o.h ?? 0.6;
  const d = o.d ?? 0.55;
  b.within(
    1,
    [x, y, z],
    () => {
      b.box(w, h, d, { y: h / 2, color: o.wall, top: '#ffffff', r: 0.025 });
      const s = new THREE.Shape();
      s.moveTo(-w * 0.62, 0);
      s.lineTo(0, w * 0.82);
      s.lineTo(w * 0.62, 0);
      s.closePath();
      b.shape(s, d + 0.12, { y: h - 0.02, color: o.roof, top: o.tip, finish: 'satin', bevel: 0.025 });
      for (const k of [-0.6, 0, 0.6]) b.box(0.018, h, 0.012, { x: k * w * 0.72, y: h / 2, z: d / 2 + 0.004, color: '#b98a6a', r: 0 });
      b.box(w, 0.02, 0.012, { y: h * 0.52, z: d / 2 + 0.004, color: '#b98a6a', r: 0 });
      glowWindow(b, -w * 0.24, h * 0.74, d / 2 + 0.012, 0.1, 0.13);
      glowWindow(b, w * 0.24, h * 0.74, d / 2 + 0.012, 0.1, 0.13);
      roundWindow(b, 0, h + w * 0.24, d / 2 + 0.1, 0.065);
      if (o.door) {
        b.box(0.15, 0.24, 0.03, { x: 0, y: 0.12, z: d / 2 + 0.012, color: o.door, r: 0.02 });
        b.sphere(0.016, { x: 0.045, y: 0.12, z: d / 2 + 0.035, color: '#ffd45c' });
      } else glowWindow(b, 0, h * 0.28, d / 2 + 0.012, 0.12, 0.14);
      if (o.chimney) {
        b.box(0.1, 0.3, 0.1, { x: w * 0.3, y: h + w * 0.5, z: 0, color: '#c9795f', r: 0.012 });
        b.box(0.14, 0.04, 0.14, { x: w * 0.3, y: h + w * 0.5 + 0.16, z: 0, color: '#fff1e0', r: 0.012 });
      }
    },
    o.ry ?? 0,
  );
}
function lampPost(b: B, x: number, z: number, h = 0.5, y = 0) {
  b.cyl(0.018, 0.026, h, { x, y: y + h / 2, z, color: '#4a3a6c' });
  b.sphere(0.07, { x, y: y + h + 0.05, z, color: '#fff0a8', top: '#ffffff', finish: 'glow' });
  b.cone(0.075, 0.06, { x, y: y + h + 0.13, z, color: '#4a3a6c' });
}
function pine(b: B, x: number, y: number, z: number, s: number, color: string, top: string, snow?: string) {
  b.cyl(0.06 * s, 0.08 * s, 0.3 * s, { x, y: y + 0.12 * s, z, color: '#8a5a3c' });
  for (let i = 0; i < 3; i++) {
    b.cone((0.36 - i * 0.085) * s, 0.42 * s, { x, y: y + (0.4 + i * 0.25) * s, z, color, top, finish: 'fabric', seg: 20 });
    if (snow) b.cone((0.25 - i * 0.06) * s, 0.24 * s, { x, y: y + (0.5 + i * 0.25) * s, z, color: snow, finish: 'fabric', seg: 20 });
  }
}
function bush(b: B, x: number, y: number, z: number, s: number, color: string, top: string) {
  for (const [dx, dy, k] of [
    [-0.6, 0.3, 0.55],
    [0, 0.5, 0.75],
    [0.6, 0.3, 0.55],
  ])
    b.sphere(k * s, { x: x + dx * s, y: y + dy * s, z, color, top, finish: 'fabric', seg: 18 });
}
function flag(b: B, x: number, y: number, z: number, h: number, color: string, top = color) {
  b.cyl(0.016, 0.02, h, { x, y: y + h / 2, z, color: '#f6cd6a', finish: 'metal' });
  b.sphere(0.035, { x, y: y + h, z, color: '#ffe08a', finish: 'metal' });
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.14, 0.08, 0.34, -0.03);
  s.lineTo(0.27, -0.11);
  s.lineTo(0.35, -0.2);
  s.quadraticCurveTo(0.14, -0.12, 0, -0.2);
  b.shape(s, 0.02, { x: x + 0.01, y: y + h - 0.03, z, color, top, finish: 'satin', bevel: 0.008 });
}
/** a cat sitting upright, all in one colour: for on roofs and pillars */
export function catStatue(b: B, x: number, y: number, z: number, s: number, color: string, top: string, finish: 'metal' | 'gloss' | 'satin' = 'metal', eyes = '#4bd8c0') {
  b.within(s, [x, y, z], () => {
    b.sphere(0.42, { y: 0.34, sy: 0.9, sz: 0.85, color, top, finish, seg: 28 });
    b.sphere(0.31, { y: 0.72, z: 0.05, sy: 1.25, sz: 0.85, color, top, finish, seg: 26 });
    b.sphere(0.37, { y: 1.27, z: 0.1, sx: 1.1, sz: 0.88, color, top, finish, seg: 30 });
    for (const k of [-1, 1]) {
      b.cone(0.15, 0.34, { x: k * 0.24, y: 1.6, z: 0.08, rz: -k * 0.24, sz: 0.55, color, top, finish });
      b.cone(0.085, 0.21, { x: k * 0.24, y: 1.58, z: 0.14, rz: -k * 0.24, sz: 0.4, color: '#ff9cc4' });
      b.capsule(0.085, 0.5, { x: k * 0.13, y: 0.34, z: 0.32, color, top, finish });
      b.sphere(0.11, { x: k * 0.14, y: 0.06, z: 0.4, sz: 1.3, sy: 0.7, color, top, finish });
      b.sphere(0.2, { x: k * 0.36, y: 0.2, z: 0.12, sy: 0.9, sz: 1.4, color, top, finish });
      b.sphere(0.075, { x: k * 0.145, y: 1.3, z: 0.41, sy: 1.25, sz: 0.4, color: eyes, finish: 'glow' });
      b.sphere(0.02, { x: k * 0.145 - 0.025, y: 1.34, z: 0.44, color: '#ffffff', finish: 'glow' });
    }
    b.sphere(0.035, { y: 1.19, z: 0.44, color: '#ff8fb0', finish: 'gloss' });
    b.torus(0.26, 0.045, { y: 1.0, z: 0.06, rx: PI / 2, color: '#ff4f7f', finish: 'gloss' });
    b.sphere(0.075, { y: 0.93, z: 0.33, color: '#ffe08a', finish: 'metal' });
    b.tube([V(0.32, 0.12, -0.1), V(0.68, 0.1, 0.05), V(0.78, 0.4, 0.05), V(0.62, 0.62, 0.05), V(0.74, 0.8, 0.05)], 0.075, { color, top, finish, seg: 40 });
  });
}
function stars(b: B, list: [number, number, number, number, string][]) {
  for (const [x, y, z, s, c] of list) b.shape(starShape(5, s, s * 0.48), s * 0.3, { x, y, z, rz: x, color: c, top: '#ffffff', finish: 'gloss' });
}

/* ---------------- the seven landmarks ---------------- */

export const LANDMARKS: ((b: B) => void)[] = [
  // 1. The Clock Tower above the rooftops, windows lit, all its cats at home
  (b) => {
    island(b, 2.1, { top: '#7fae7a', light: '#c0e09a', rock: '#8a6fa8', pale: '#c9aed6', seed: 3 });
    const tower = '#ffe6cf';
    b.box(0.98, 2.1, 0.9, { y: 1.05, color: '#f2c9a8', top: tower, r: 0.04 });
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) b.box(0.16, 0.11, 0.05, { x: s * (0.45 - (i % 2) * 0.03), y: 0.16 + i * 0.25, z: 0.45, color: '#d98f7a', top: '#eeb09a', r: 0.02 });
    b.box(1.16, 0.12, 1.06, { y: 2.12, color: '#e8708f', top: '#ffa9bd', r: 0.04, finish: 'satin' });
    b.box(1.04, 0.84, 0.96, { y: 2.58, color: '#ffe0c4', top: '#fff6e8', r: 0.05 });
    // the clock
    b.cyl(0.42, 0.42, 0.08, { y: 2.6, z: 0.5, rx: PI / 2, color: '#e8a83a', top: '#ffe08a', finish: 'metal', seg: 44 });
    b.cyl(0.36, 0.36, 0.1, { y: 2.6, z: 0.51, rx: PI / 2, color: '#fff6da', finish: 'glow', seg: 44 });
    for (let i = 0; i < 12; i++) b.sphere(i % 3 ? 0.018 : 0.032, { x: Math.sin((i / 12) * PI * 2) * 0.29, y: 2.6 + Math.cos((i / 12) * PI * 2) * 0.29, z: 0.57, color: '#5a3a7c' });
    b.capsule(0.022, 0.2, { x: 0.06, y: 2.69, z: 0.59, rz: -0.6, color: '#5a3a7c' });
    b.capsule(0.018, 0.27, { x: -0.1, y: 2.64, z: 0.59, rz: 1.2, color: '#5a3a7c' });
    b.sphere(0.04, { y: 2.6, z: 0.6, color: '#ff5f8f', finish: 'gloss' });
    b.box(1.2, 0.1, 1.1, { y: 3.04, color: '#e8708f', top: '#ffa9bd', r: 0.04, finish: 'satin' });
    // the bell room
    for (const x of [-0.36, 0.36]) for (const z of [-0.32, 0.32]) b.cyl(0.055, 0.065, 0.52, { x, y: 3.34, z, color: '#fff1e0', finish: 'satin' });
    b.lathe(
      [
        [0.001, 0.24],
        [0.1, 0.22],
        [0.16, 0.08],
        [0.24, -0.1],
        [0.27, -0.14],
        [0.001, -0.14],
      ],
      { y: 3.36, color: '#d99a2c', top: '#ffe08a', finish: 'metal' },
    );
    b.sphere(0.05, { y: 3.2, color: '#a46f22', finish: 'metal' });
    b.cone(0.86, 0.92, { y: 4.02, seg: 4, ry: PI / 4, color: '#4f8fb8', top: '#9fdcec', finish: 'satin' });
    b.box(1.18, 0.08, 1.06, { y: 3.6, color: '#fff1e0', r: 0.03 });
    b.cyl(0.02, 0.02, 0.26, { y: 4.52, color: '#e8a83a', finish: 'metal' });
    catStatue(b, 0, 4.42, 0, 0.13, '#3a2f5c', '#5a4a8c', 'gloss', '#ffe45c');
    glowWindow(b, 0, 1.62, 0.46, 0.2, 0.32);
    glowWindow(b, -0.2, 0.98, 0.46);
    glowWindow(b, 0.2, 0.98, 0.46);
    b.box(0.34, 0.48, 0.06, { y: 0.26, z: 0.45, color: '#8a4f6c', top: '#b86a8c', r: 0.05 });
    b.torus(0.17, 0.035, { y: 0.5, z: 0.47, arc: PI, color: '#fff1e0' });
    // the town around it
    house(b, -1.02, -0.02, 0.12, { w: 0.74, h: 0.86, wall: '#ffd3dc', roof: '#6f7fd8', tip: '#a9b8ff', chimney: true, door: '#5fa8a0' });
    house(b, 1.04, -0.02, 0.1, { w: 0.76, h: 0.7, wall: '#d8ecff', roof: '#e8708f', tip: '#ffa9bd', door: '#e8955c' });
    house(b, -1.56, -0.03, -0.2, { w: 0.56, h: 0.54, wall: '#fff1c9', roof: '#e88a5c', tip: '#ffc09a', ry: 0.2 });
    house(b, 1.6, -0.03, -0.18, { w: 0.54, h: 0.6, wall: '#e6dcff', roof: '#4fa89a', tip: '#a0e6d2', ry: -0.2, chimney: true });
    house(b, -0.62, 0.0, -0.42, { w: 0.6, h: 1.24, wall: '#ffe9d0', roof: '#a86ab8', tip: '#dca6e8' });
    house(b, 0.68, 0.0, -0.42, { w: 0.6, h: 1.16, wall: '#d9f4e4', roof: '#d8607f', tip: '#ff9fb4', chimney: true });
    lampPost(b, -0.42, 0.86);
    lampPost(b, 0.5, 0.88);
    pine(b, -1.72, 0, 0.34, 0.62, '#4f9a72', '#94d69a');
    pine(b, 1.78, 0, 0.36, 0.56, '#4f9a72', '#94d69a');
    bush(b, 0.98, -0.02, 0.76, 0.17, '#5aa86a', '#a8e08a');
    bush(b, -0.92, -0.02, 0.8, 0.15, '#5aa86a', '#a8e08a');
    // bunting from the tower to the houses
    for (const s of [-1, 1]) {
      const p = Array.from({ length: 9 }, (_, i) => V(s * (0.5 + (i / 8) * 0.86), 2.05 - (i / 8) * 0.72 - Math.sin((i / 8) * PI) * 0.16, 0.5));
      b.tube(p, 0.01, { color: '#fff6ea' });
      p.forEach((q, i) => i % 2 && b.cone(0.05, 0.12, { x: q.x, y: q.y - 0.07, z: q.z, rz: PI, sz: 0.3, color: ['#ff7fae', '#ffd45c', '#7fc4ff', '#8fe0a8'][Math.floor(i / 2) % 4] }));
    }
    puffs(
      b,
      [
        [-1.5, -0.7, 0.75, 0.34],
        [1.45, -0.62, 0.8, 0.38],
        [0.1, -1.0, 0.8, 0.3],
      ],
      '#f0d4ec',
      '#ffffff',
    );
    puffs(
      b,
      [
        [1.2, 1.5, -0.1, 0.1],
        [1.32, 1.76, -0.1, 0.13],
      ],
      '#ffffff',
      '#ffffff',
    );
  },

  // 2. Cupcake Castle: good enough to eat
  (b) => {
    island(b, 2.1, { top: '#ff9cc8', light: '#ffe0ee', rock: '#b06a3c', pale: '#e6a869', seed: 5 });
    // the cake itself, in a paper cup
    const cup: [number, number][] = [
      [0.001, 0],
      [0.92, 0],
      [1.16, 1.02],
      [0.001, 1.02],
    ];
    b.lathe(cup, { color: '#5fc4e8', top: '#b4ecff', finish: 'satin', seg: 52 });
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * PI * 2;
      b.capsule(0.05, 1.0, { x: Math.cos(a) * 1.06, y: 0.51, z: Math.sin(a) * 1.06, rx: Math.sin(a) * 0.23, rz: -Math.cos(a) * 0.23, color: '#8fdcf5', top: '#e4faff', finish: 'satin' });
    }
    for (let i = 0; i < 5; i++) {
      const R = 1.16 - i * 0.24;
      b.torus(Math.max(0.05, R * 0.72), 0.27 - i * 0.022, { y: 1.16 + i * 0.31, rx: PI / 2 + 0.06, rz: i, color: '#ff86bb', top: '#ffd3e6', finish: 'gloss', seg: 48 });
      b.cyl(R * 0.72, R * 0.78, 0.32, { y: 1.12 + i * 0.31, color: '#ff9cc8', top: '#ffc9e0', finish: 'gloss', seg: 40 });
    }
    b.cone(0.22, 0.4, { y: 2.74, color: '#ff9cc8', top: '#ffe4f0', finish: 'gloss' });
    b.sphere(0.25, { y: 3.0, color: '#d8203f', top: '#ff6f7f', finish: 'gloss', seg: 28 });
    b.sphere(0.06, { x: -0.09, y: 3.1, z: 0.19, color: '#ffffff', finish: 'glow' });
    b.tube([V(0, 3.2, 0), V(0.06, 3.42, 0), V(0.22, 3.56, 0)], 0.022, { color: '#5fa84a' });
    const r = mulberry32(3);
    for (let i = 0; i < 46; i++) {
      const u = r();
      const a = r() * PI;
      const R = 1.1 - u * 0.86;
      b.capsule(0.02, 0.07, {
        x: Math.cos(a) * R,
        y: 1.2 + u * 1.3,
        z: Math.sin(a) * R + 0.06,
        rx: r() * 3,
        rz: r() * 3,
        color: ['#ffd45c', '#ffffff', '#7fe0b0', '#8f7bff', '#5cc8ff'][i % 5],
        finish: 'gloss',
      });
    }
    // the gate between two candy canes
    b.box(0.46, 0.62, 0.12, { y: 0.32, z: 1.06, color: '#8a4a34', top: '#b8694a', r: 0.05 });
    b.torus(0.23, 0.05, { y: 0.62, z: 1.1, arc: PI, color: '#ffffff', finish: 'gloss' });
    b.shape(heartShape(0.1), 0.05, { y: 0.44, z: 1.14, color: '#ff5f8f', finish: 'gloss' });
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) b.cyl(0.055, 0.055, 0.105, { x: s * 0.36, y: 0.05 + i * 0.1, z: 1.12, color: i % 2 ? '#ffffff' : '#ff4f6d', finish: 'gloss' });
    for (const s of [-1, 1]) b.torus(0.09, 0.05, { x: s * 0.27, y: 0.84, z: 1.12, arc: PI, color: '#ff4f6d', finish: 'gloss' });
    glowWindow(b, -0.62, 0.62, 0.92, 0.15, 0.2);
    glowWindow(b, 0.62, 0.62, 0.92, 0.15, 0.2);
    // towers of ice cream
    for (const [x, z, h, c, t, w] of [
      [-1.42, 0.02, 1.35, '#8f7bff', '#d8ccff', '#ffd45c'],
      [1.42, 0.0, 1.62, '#5fd8a8', '#c8ffe4', '#ff9cc8'],
      [-0.98, -0.62, 2.2, '#ffcf4a', '#fff4b8', '#8fdcf5'],
      [1.02, -0.62, 1.95, '#ff7f8f', '#ffc9cf', '#fff0a8'],
    ] as const) {
      b.cyl(0.3, 0.33, h, { x, y: h / 2, z, color: '#d9964f', top: '#f8d08f', seg: 28 });
      for (let k = 0; k < 5; k++) b.torus(0.32, 0.018, { x, y: 0.12 + (k * h) / 5, z, rx: PI / 2 + 0.24, color: '#b8763a' });
      b.sphere(0.42, { x, y: h + 0.16, z, sy: 0.9, color: c, top: t, finish: 'gloss', seg: 28 });
      for (let k = 0; k < 7; k++)
        b.sphere(0.11, { x: x + Math.cos((k / 7) * PI * 2) * 0.35, y: h - 0.02 - (k % 2) * 0.05, z: z + Math.sin((k / 7) * PI * 2) * 0.35, sy: 1.3, color: c, top: t, finish: 'gloss' });
      b.sphere(0.27, { x, y: h + 0.52, z, color: c, top: t, finish: 'gloss', seg: 24 });
      b.sphere(0.09, { x, y: h + 0.82, z, color: w, finish: 'gloss' });
      roundWindow(b, x, h * 0.64, z + 0.31, 0.09);
    }
    // a garden of sweets
    for (const [x, z, s, c] of [
      [-1.78, 0.44, 0.9, '#ff6f9f'],
      [1.82, 0.42, 0.8, '#5cb8ff'],
      [-0.86, 1.0, 0.6, '#ffc83a'],
      [0.9, 1.02, 0.66, '#a88bff'],
    ] as const) {
      b.cyl(0.024, 0.024, 0.7 * s, { x, y: 0.34 * s, z, color: '#ffffff' });
      b.cyl(0.22 * s, 0.22 * s, 0.07, { x, y: 0.82 * s, z, rx: PI / 2, color: c, top: c, finish: 'gloss', seg: 30 });
      b.torus(0.13 * s, 0.025 * s, { x, y: 0.82 * s, z: z + 0.04, arc: 4.6, color: '#ffffff', finish: 'gloss' });
    }
    for (const [x, z, c] of [
      [-1.3, 0.76, '#7fe0a0'],
      [1.34, 0.74, '#ffb45c'],
      [0.5, 1.12, '#ff7fae'],
      [-0.52, 1.14, '#7fc8ff'],
    ] as const)
      b.sphere(0.13, { x, y: 0.02, z, theta: [0, PI / 2], sy: 1.25, color: c, top: '#ffffff', finish: 'gloss' });
    flag(b, 0, 3.5, 0, 0.62, '#ff5f8f', '#ffa9c4');
    puffs(
      b,
      [
        [-1.5, -0.72, 0.75, 0.36],
        [1.5, -0.66, 0.78, 0.36],
        [0, -1.05, 0.8, 0.34],
      ],
      '#ffe0f0',
      '#ffffff',
    );
  },

  // 3. The Great Dream Tree, with somebody living in it
  (b) => {
    island(b, 2.1, { top: '#4fa866', light: '#a4e88a', rock: '#7a5a6c', pale: '#b89aa0', seed: 8 });
    // a trunk that grew with a twist
    b.lathe(
      [
        [0.001, 0],
        [0.92, 0],
        [0.62, 0.22],
        [0.48, 0.7],
        [0.46, 1.3],
        [0.56, 1.85],
        [0.66, 2.2],
        [0.001, 2.3],
      ],
      { color: '#8a5638', top: '#c08a5c', finish: 'satin', seg: 36 },
    );
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2 + 0.2;
      b.tube(
        [
          V(Math.cos(a) * 1.05, -0.02, Math.sin(a) * 0.62),
          V(Math.cos(a) * 0.62, 0.16, Math.sin(a) * 0.5),
          V(Math.cos(a + 0.3) * 0.46, 0.8, Math.sin(a + 0.3) * 0.44),
          V(Math.cos(a + 0.7) * 0.44, 1.5, Math.sin(a + 0.7) * 0.42),
          V(Math.cos(a + 0.8) * 0.62, 2.1, Math.sin(a + 0.8) * 0.5),
        ],
        0.1,
        { color: '#7a4a30', top: '#a8734a', finish: 'satin', seg: 30 },
      );
    }
    for (const [x, y, z, tx, ty] of [
      [-0.4, 1.7, 0.1, -1.3, 2.5],
      [0.42, 1.6, 0.1, 1.34, 2.36],
      [0.1, 1.9, 0.2, 0.4, 2.9],
    ])
      b.tube([V(x, y, z), V((x + tx) / 2, (y + ty) / 2 - 0.12, z), V(tx, ty, z)], 0.13, { color: '#8a5638', top: '#b8804f', seg: 24 });
    // a crown of blossom
    const r = mulberry32(17);
    const crown: [number, number, number, number, number][] = [
      [0, 3.4, -0.2, 0.98, 0],
      [-0.86, 3.02, -0.1, 0.78, 1],
      [0.88, 3.06, -0.1, 0.8, 2],
      [-1.46, 2.56, 0, 0.6, 0],
      [1.48, 2.5, 0, 0.62, 1],
      [-0.5, 2.62, 0.42, 0.56, 2],
      [0.56, 2.6, 0.42, 0.58, 0],
      [0, 3.02, 0.52, 0.62, 1],
      [-0.62, 3.72, 0, 0.54, 2],
      [0.62, 3.74, 0, 0.56, 1],
      [0.02, 4.1, 0, 0.5, 2],
      [-1.06, 2.32, 0.36, 0.42, 1],
      [1.1, 2.28, 0.36, 0.44, 2],
    ];
    const pink: [string, string][] = [
      ['#e8609c', '#ffb0d0'],
      ['#f084b4', '#ffd0e4'],
      ['#c86ad8', '#f0b8ff'],
    ];
    for (const [x, y, z, s, c] of crown) {
      b.sphere(s, { x, y, z, sy: 0.88, color: pink[c][0], top: pink[c][1], finish: 'fabric', seg: 26 });
      for (let i = 0; i < 9; i++) {
        const a = r() * PI * 2;
        const u = 0.2 + r() * 0.75;
        b.sphere(s * 0.27, { x: x + Math.cos(a) * s * u, y: y + (r() - 0.25) * s, z: z + Math.sqrt(1 - u * u) * s * 0.88, color: pink[c][0], top: pink[(c + 1) % 3][1], finish: 'fabric', seg: 12 });
      }
    }
    // somebody is at home
    b.box(0.4, 0.6, 0.1, { y: 0.34, z: 0.56, color: '#4f8f9c', top: '#7fc4c8', r: 0.05 });
    b.torus(0.21, 0.05, { y: 0.62, z: 0.58, arc: PI, color: '#ffe0a8' });
    b.sphere(0.03, { x: 0.12, y: 0.34, z: 0.63, color: '#ffd45c', finish: 'metal' });
    roundWindow(b, 0, 1.16, 0.5, 0.15, '#ffe0a8');
    roundWindow(b, -0.26, 1.64, 0.5, 0.1, '#ffe0a8');
    roundWindow(b, 0.3, 1.58, 0.5, 0.1, '#ffe0a8');
    for (let i = 0; i < 4; i++) b.cyl(0.3 - i * 0.02, 0.34 - i * 0.02, 0.07, { x: (i - 1.5) * 0.04, y: 0.02 - i * 0.05 + 0.1, z: 0.78 + i * 0.1, sz: 0.5, color: '#c8b8cc', top: '#f0e8f4' });
    // lanterns, a swing and a ring of toadstools
    for (const [x, y, l, c] of [
      [-1.42, 2.1, 0.34, '#ffe45c'],
      [-0.8, 2.06, 0.5, '#ffb45c'],
      [0.86, 2.02, 0.46, '#8ff0c8'],
      [1.5, 2.04, 0.36, '#ffe45c'],
    ] as const) {
      b.cyl(0.01, 0.01, l, { x, y: y - l / 2, z: 0.46, color: '#5a3a4c' });
      b.sphere(0.11, { x, y: y - l - 0.08, z: 0.46, sy: 1.15, color: c, top: '#fffbe0', finish: 'glow' });
      b.cyl(0.05, 0.05, 0.03, { x, y: y - l + 0.05, z: 0.46, color: '#8a5a3c' });
    }
    for (const x of [1.0, 1.36]) b.cyl(0.012, 0.012, 1.5, { x, y: 1.42, z: 0.3, color: '#f4dcb0' });
    b.box(0.46, 0.05, 0.18, { x: 1.18, y: 0.68, z: 0.3, color: '#c98a4e', top: '#f0bc80', r: 0.02 });
    for (const [x, z, s, c] of [
      [-1.34, 0.6, 1.1, '#e8405f'],
      [-1.02, 0.84, 0.7, '#ff8f5c'],
      [-1.66, 0.3, 0.8, '#b86ae0'],
      [0.72, 0.92, 0.8, '#e8405f'],
      [1.62, 0.5, 0.9, '#ff8f5c'],
    ] as const) {
      b.cyl(0.07 * s, 0.1 * s, 0.32 * s, { x, y: 0.15 * s, z, color: '#fff3df', finish: 'satin' });
      b.sphere(0.24 * s, { x, y: 0.3 * s, z, theta: [0, PI / 2], sy: 0.85, color: c, top: '#ffc0b0', finish: 'gloss' });
      for (const [dx, dy] of [
        [-0.1, 0.1],
        [0.08, 0.13],
        [0.0, 0.04],
      ])
        b.sphere(0.035 * s, { x: x + dx * s, y: (0.3 + dy) * s, z: z + 0.18 * s, color: '#ffffff' });
    }
    for (let i = 0; i < 16; i++) b.sphere(0.028, { x: -1.9 + r() * 3.8, y: 0.3 + r() * 1.7, z: 0.9, color: '#fff6a0', finish: 'glow' });
    puffs(
      b,
      [
        [-1.5, -0.7, 0.75, 0.32],
        [1.5, -0.7, 0.78, 0.34],
        [0.1, -1.04, 0.8, 0.3],
      ],
      '#d8f4e4',
      '#ffffff',
    );
  },

  // 4. The Shell Palace, with the sea running off its edges
  (b) => {
    island(b, 2.1, { top: '#f0cf8a', light: '#fff2c8', rock: '#5f8fa8', pale: '#a8d4d8', seed: 12 });
    // water around it, and two falls
    b.sphere(1.86, { y: 0.0, sy: 0.06, sz: 0.56, color: '#2fb4c8', top: '#9ff4ec', finish: 'gloss', seg: 44 });
    for (const x of [-1.24, 1.3]) {
      b.box(0.5, 1.5, 0.12, { x, y: -0.72, z: 0.86, color: '#5fd4e8', top: '#c8fbff', r: 0.055, seg: 3, finish: 'gloss' });
      for (const k of [-0.15, 0, 0.14]) b.capsule(0.022, 1.0, { x: x + k, y: -0.74, z: 0.94, color: '#ffffff', finish: 'satin' });
      puffs(b, [[x, -1.4, 0.9, 0.2]], '#e4ffff', '#ffffff');
    }
    // the great spiral
    const shell = (x: number, z: number, R: number, h: number, c: string, t: string, y = 0) => {
      const n = 7;
      let yy = y;
      for (let i = 0; i < n; i++) {
        const k = i / n;
        const r = R * (1 - k * 0.92);
        b.torus(r * 0.66, r * 0.42, { x: x + Math.sin(i * 1.4) * r * 0.05, y: yy + r * 0.4, z, rx: PI / 2 + 0.14, rz: i * 0.8, color: i % 2 ? c : t, top: t, finish: 'gloss', seg: 40 });
        b.cyl(r * 0.6, r * 0.8, r * 0.6, { x, y: yy + r * 0.34, z, color: c, top: t, finish: 'gloss' });
        yy += (h / n) * (1.5 - k);
      }
      b.cone(R * 0.2, h * 0.16, { x, y: yy + h * 0.05, z, color: c, top: '#ffffff', finish: 'gloss' });
      return yy + h * 0.13;
    };
    const tip = shell(0, -0.1, 1.0, 2.9, '#ff9ab4', '#ffe4dc');
    b.sphere(0.16, { y: tip + 0.12, z: -0.1, color: '#fff2ff', top: '#ffffff', finish: 'gloss' });
    shell(-1.3, -0.16, 0.52, 1.55, '#8f9cf0', '#e0e4ff');
    shell(1.32, -0.16, 0.54, 1.75, '#5fc8b8', '#d8fff0');
    shell(-0.86, -0.6, 0.42, 2.0, '#ffb86a', '#fff0c8');
    shell(0.92, -0.6, 0.42, 2.2, '#c88be8', '#f4dcff');
    // a scallop for a gate, with a pearl in it
    for (let i = -4; i <= 4; i++)
      b.capsule(0.105, 0.52, { x: Math.sin(i * 0.27) * 0.56, y: 0.3 + Math.cos(i * 0.27) * 0.36, z: 0.9, rz: -i * 0.27, color: '#ff7f9f', top: '#fff0e4', finish: 'gloss' });
    b.sphere(0.34, { y: 0.28, z: 0.94, sz: 0.4, color: '#7a3f6c' });
    b.sphere(0.17, { y: 0.22, z: 1.06, color: '#fff0fa', top: '#ffffff', finish: 'gloss' });
    b.sphere(0.04, { x: -0.06, y: 0.29, z: 1.2, color: '#ffffff', finish: 'glow' });
    for (const [x, y, z] of [
      [-0.42, 1.16, 0.72],
      [0.4, 1.2, 0.72],
      [0, 1.9, 0.46],
      [-1.3, 0.62, 0.34],
      [1.32, 0.66, 0.36],
    ])
      roundWindow(b, x, y, z, 0.1, '#ffe9c0');
    // palms, coral and a starfish
    for (const [x, z, h, lean] of [
      [-1.78, 0.34, 1.1, -0.24],
      [1.82, 0.3, 0.95, 0.22],
    ]) {
      b.tube([V(x, 0, z), V(x + lean * 0.3, h * 0.5, z), V(x + lean, h, z)], 0.05, { color: '#b07a4a', top: '#dcac74', seg: 18 });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * PI * 2;
        b.tube([V(x + lean, h, z), V(x + lean + Math.cos(a) * 0.3, h + 0.14, z + Math.sin(a) * 0.2), V(x + lean + Math.cos(a) * 0.56, h - 0.14, z + Math.sin(a) * 0.34)], 0.045, {
          color: '#3fa86a',
          top: '#9fe884',
          seg: 14,
        });
      }
      for (const k of [-0.06, 0.07]) b.sphere(0.06, { x: x + lean + k, y: h - 0.06, z: z + 0.06, color: '#8a5a3c' });
    }
    for (const [x, z, c] of [
      [-0.86, 0.94, '#ff7f8f'],
      [0.82, 0.98, '#ffa85c'],
      [1.5, 0.62, '#ff7fc0'],
    ] as const)
      for (const [dx, h, rz] of [
        [-0.09, 0.2, 0.4],
        [0, 0.32, 0],
        [0.09, 0.22, -0.4],
      ])
        b.capsule(0.04, h, { x: x + dx, y: h / 2, z, rz, color: c, top: '#ffd0c8', finish: 'satin' });
    b.shape(starShape(5, 0.15, 0.075), 0.05, { x: -1.42, y: 0.08, z: 0.74, rx: -0.7, color: '#ff8a4c', top: '#ffc08a', bevel: 0.025 });
    puffs(
      b,
      [
        [0.05, -1.05, 0.8, 0.3],
        [-1.86, -0.4, 0.5, 0.24],
        [1.9, -0.44, 0.5, 0.24],
      ],
      '#d8f6ff',
      '#ffffff',
    );
  },

  // 5. The Crystal Palace on the highest peak
  (b) => {
    island(b, 2.1, { top: '#d8e8ff', light: '#ffffff', rock: '#5f74b8', pale: '#a9c4f0', seed: 21, crystals: '#8fe4ff' });
    const spire = (x: number, z: number, r: number, h: number, c: string, t: string, y = 0) => {
      b.cyl(r, r * 1.12, h * 0.66, { x, y: y + h * 0.33, z, seg: 6, color: c, top: t, finish: 'gloss' });
      b.cone(r, h * 0.42, { x, y: y + h * 0.66 + h * 0.21, z, seg: 6, color: t, top: '#ffffff', finish: 'gloss' });
      b.torus(r * 1.02, r * 0.09, { x, y: y + h * 0.65, z, rx: PI / 2, color: '#e8f6ff', finish: 'gloss', seg: 6 });
      b.capsule(r * 0.07, h * 0.4, { x: x - r * 0.42, y: y + h * 0.36, z: z + r * 0.84, color: '#ffffff', finish: 'glow' });
    };
    spire(0, -0.1, 0.62, 3.7, '#5f9cf0', '#c4ecff');
    spire(-0.72, -0.06, 0.42, 2.6, '#7f8cf4', '#dcdcff');
    spire(0.74, -0.06, 0.42, 2.86, '#4fbce0', '#c8fff8');
    spire(-1.28, -0.12, 0.33, 1.8, '#8f7bee', '#e8d8ff');
    spire(1.3, -0.12, 0.33, 2.0, '#6f9cf4', '#d0ecff');
    spire(-0.36, -0.7, 0.34, 3.0, '#8f7bee', '#e8d8ff');
    spire(0.4, -0.7, 0.34, 3.2, '#5fa8f0', '#d0f4ff');
    spire(-1.7, 0.1, 0.2, 1.05, '#4fbce0', '#c8fff8');
    spire(1.7, 0.12, 0.2, 1.15, '#8f7bee', '#e8d8ff');
    // the hall, with an arch of light
    b.box(1.5, 0.78, 0.6, { y: 0.39, z: 0.32, color: '#8fc0f8', top: '#e4f8ff', r: 0.06, seg: 3, finish: 'gloss' });
    b.box(1.64, 0.12, 0.72, { y: 0.82, z: 0.32, color: '#ffffff', r: 0.05, seg: 3, finish: 'fabric' });
    for (let i = 0; i < 9; i++) b.cone(0.05, 0.18, { x: -0.72 + i * 0.18, y: 0.7, z: 0.66, rz: PI, seg: 6, color: '#e4f8ff', top: '#ffffff', finish: 'gloss' });
    b.box(0.34, 0.5, 0.06, { y: 0.26, z: 0.62, color: '#fff0b8', top: '#ffffff', r: 0.05, finish: 'glow' });
    b.torus(0.19, 0.045, { y: 0.5, z: 0.65, arc: PI, color: '#ffffff', finish: 'gloss' });
    for (const x of [-0.5, 0.5]) glowWindow(b, x, 0.42, 0.62, 0.15, 0.28, '#ffffff');
    glowWindow(b, 0, 1.5, 0.52, 0.17, 0.34, '#ffffff');
    glowWindow(b, -0.72, 1.12, 0.34, 0.12, 0.24, '#ffffff');
    glowWindow(b, 0.74, 1.16, 0.34, 0.12, 0.24, '#ffffff');
    // a star of ice on top
    b.shape(starShape(6, 0.32, 0.14), 0.08, { y: 4.16, z: -0.1, color: '#8ff0ff', top: '#ffffff', finish: 'gloss' });
    b.sphere(0.09, { y: 4.16, z: 0, color: '#ffffff', finish: 'glow' });
    // steps, pines and a snowman who keeps watch
    for (let i = 0; i < 4; i++) b.box(0.62 + i * 0.12, 0.07, 0.16, { y: 0.06 - i * 0.045 + 0.05, z: 0.76 + i * 0.12, color: '#c9e4ff', top: '#ffffff', r: 0.02 });
    pine(b, -1.24, 0, 0.62, 0.86, '#3f8a8c', '#7fc8b8', '#ffffff');
    pine(b, -1.68, 0, 0.42, 0.6, '#3f8a8c', '#7fc8b8', '#ffffff');
    pine(b, 1.62, 0, 0.5, 0.78, '#3f8a8c', '#7fc8b8', '#ffffff');
    for (const [y, s] of [
      [0.15, 0.2],
      [0.42, 0.15],
      [0.64, 0.115],
    ])
      b.sphere(s, { x: 0.98, y, z: 0.74, color: '#eef6ff', top: '#ffffff', finish: 'fabric' });
    b.cone(0.024, 0.13, { x: 0.98, y: 0.64, z: 0.9, rx: PI / 2, color: '#ff9a3c' });
    for (const k of [-0.04, 0.04]) b.sphere(0.016, { x: 0.98 + k, y: 0.69, z: 0.85, color: '#2a1a3c' });
    b.torus(0.11, 0.035, { x: 0.98, y: 0.53, z: 0.74, rx: PI / 2, color: '#ff5f7f', finish: 'fabric' });
    b.cyl(0.07, 0.08, 0.1, { x: 0.98, y: 0.77, z: 0.74, color: '#5a4aa8' });
    b.cyl(0.13, 0.13, 0.02, { x: 0.98, y: 0.73, z: 0.74, color: '#5a4aa8' });
    puffs(
      b,
      [
        [-1.5, -0.7, 0.75, 0.36],
        [1.5, -0.64, 0.78, 0.36],
        [0, -1.05, 0.8, 0.32],
      ],
      '#d8e8ff',
      '#ffffff',
    );
  },

  // 6. The Moon Palace: a town of domes on a sleepy moon
  (b) => {
    // the moon himself
    b.sphere(1.62, { y: -0.18, color: '#e8b84a', top: '#fff0b0', finish: 'satin', seg: 56, sz: 0.62 });
    for (const [x, y, s] of [
      [-1.0, 0.16, 0.24],
      [1.08, 0.02, 0.28],
      [0.96, -0.82, 0.2],
      [-1.02, -0.72, 0.26],
      [0.52, -1.24, 0.15],
      [-0.36, -1.36, 0.11],
    ] as const) {
      const y0 = y + 0.18;
      const z = Math.sqrt(Math.max(0.05, 1 - (x / 1.62) ** 2 - (y0 / 1.62) ** 2));
      // lying flat on his cheeks
      const n = new THREE.Vector3(x / 1.62 ** 2, y0 / 1.62 ** 2, z).normalize();
      const turn = { rx: -Math.atan2(n.y, n.z), ry: Math.asin(n.x) };
      b.sphere(s, { x, y, z: z - 0.01, sz: 0.16, ...turn, color: '#d8a03c' });
      b.torus(s, 0.035, { x, y, z, ...turn, color: '#fff2bc' });
    }
    face(b, { y: -0.34, z: 1.0, s: 1.5, gap: 0.42, mood: 'happy', cheek: '#ff9f7a', ink: '#8a4f24' });
    const dome = (x: number, y: number, z: number, r: number, h: number, c: string, t: string) => {
      b.cyl(r * 0.86, r * 0.92, h, { x, y: y + h / 2, z, color: '#e4dcff', top: '#ffffff', finish: 'satin', seg: 30 });
      b.torus(r * 0.9, r * 0.09, { x, y: y + h, z, rx: PI / 2, color: '#e8a83a', finish: 'metal' });
      b.lathe(
        [
          [r * 0.88, 0],
          [r * 1.06, r * 0.34],
          [r * 0.98, r * 0.72],
          [r * 0.56, r * 1.1],
          [r * 0.16, r * 1.4],
          [0.001, r * 1.7],
        ],
        { x, y: y + h, z, color: c, top: t, finish: 'gloss', seg: 36 },
      );
      b.sphere(r * 0.13, { x, y: y + h + r * 1.78, z, color: '#ffe08a', finish: 'metal' });
      b.cyl(0.014, 0.014, r * 0.5, { x, y: y + h + r * 2.0, z, color: '#ffe08a', finish: 'metal' });
      b.shape(starShape(5, r * 0.24, r * 0.11), 0.04, { x, y: y + h + r * 2.36, z, color: '#ffe45c', top: '#ffffff', finish: 'gloss' });
    };
    dome(0, 1.14, -0.05, 0.64, 1.0, '#6a4ad8', '#c4a8ff');
    dome(-0.82, 0.98, 0.0, 0.36, 0.8, '#e0609c', '#ffc0dc');
    dome(0.84, 0.98, 0.0, 0.36, 0.92, '#2f8fd8', '#a8e0ff');
    dome(-1.3, 0.62, 0.02, 0.25, 0.62, '#2fa8a0', '#a8f4e0');
    dome(1.32, 0.6, 0.02, 0.25, 0.54, '#e88a3c', '#ffd8a0');
    dome(-0.46, 1.3, -0.5, 0.28, 1.62, '#2f8fd8', '#a8e0ff');
    dome(0.48, 1.3, -0.5, 0.28, 1.46, '#e0609c', '#ffc0dc');
    b.box(0.38, 0.52, 0.06, { y: 1.44, z: 0.52, color: '#3a2a7c', r: 0.05 });
    b.torus(0.2, 0.045, { y: 1.68, z: 0.55, arc: PI, color: '#ffe08a', finish: 'metal' });
    for (const [x, y, z] of [
      [-0.34, 1.86, 0.44],
      [0.34, 1.86, 0.44],
      [0, 2.0, 0.54],
      [-0.82, 1.52, 0.33],
      [0.84, 1.56, 0.33],
      [-1.3, 1.02, 0.25],
      [1.32, 0.96, 0.25],
    ])
      roundWindow(b, x, y, z, 0.085, '#ffe9b0');
    // ringed friends, a rocket on its way and stars all around
    b.sphere(0.24, { x: -1.72, y: 2.86, z: 0, color: '#ff8f7a', top: '#ffd3b0', finish: 'satin' });
    b.torus(0.4, 0.045, { x: -1.72, y: 2.86, z: 0, rx: 1.25, ry: 0.3, color: '#ffe9b0', finish: 'gloss', seg: 40 });
    b.sphere(0.17, { x: 1.86, y: 2.3, z: 0, color: '#4fb8c8', top: '#c4fff0', finish: 'satin' });
    b.within(0.42, [1.62, 3.3, 0.1], () => {
      b.lathe(
        [
          [0.001, 1.1],
          [0.3, 0.7],
          [0.38, 0.1],
          [0.28, -0.5],
          [0.001, -0.5],
        ],
        { color: '#f0f2fc', top: '#ffffff', finish: 'gloss' },
      );
      b.cone(0.29, 0.5, { y: 0.92, color: '#ff4f6d', top: '#ff9fae', finish: 'gloss' });
      b.sphere(0.14, { y: 0.3, z: 0.3, sz: 0.5, color: '#5cc8ff', finish: 'gloss' });
      for (const k of [-1, 1]) b.cone(0.16, 0.5, { x: k * 0.38, y: -0.38, rz: k * 0.3, color: '#ff4f6d', finish: 'gloss' });
      b.cone(0.2, 0.6, { y: -0.84, rz: PI, color: '#ff9a3c', top: '#fff0a0', finish: 'glow' });
    });
    stars(b, [
      [-1.95, 1.7, 0, 0.13, '#ffe45c'],
      [1.98, 1.4, 0, 0.11, '#ffe45c'],
      [-1.1, 3.6, 0, 0.13, '#8df0ff'],
      [0.98, 3.9, 0, 0.1, '#ff9fdc'],
      [-2.0, 0.5, 0, 0.09, '#ff9fdc'],
      [2.05, 0.4, 0, 0.1, '#8df0ff'],
    ]);
    puffs(
      b,
      [
        [-1.35, -1.12, 0.6, 0.3],
        [1.35, -1.1, 0.6, 0.32],
      ],
      '#b8a8f4',
      '#f0e8ff',
    );
  },

  // 7. The Golden Cat Temple under a rainbow
  (b) => {
    island(b, 2.1, { top: '#8fd87a', light: '#dcffa8', rock: '#c98fb8', pale: '#ffd4e8', seed: 27, crystals: '#ffe45c' });
    ['#ff6f8f', '#ffa84a', '#ffe45c', '#7fe6a0', '#6fb8ff', '#b48cff'].forEach((c, i) =>
      b.torus(2.12 - i * 0.13, 0.075, { y: 0.3, z: -0.75, arc: PI, sy: 1.62, color: c, top: c, finish: 'satin', seg: 60 }),
    );
    // three broad steps of marble
    for (let i = 0; i < 3; i++) {
      b.box(2.9 - i * 0.34, 0.16, 1.2 - i * 0.12, { y: 0.08 + i * 0.16, z: 0.1, color: '#e6daf4', top: '#ffffff', r: 0.04, seg: 3, finish: 'satin' });
      b.box(2.94 - i * 0.34, 0.04, 1.22 - i * 0.12, { y: 0.15 + i * 0.16, z: 0.1, color: '#e8a83a', top: '#ffe08a', r: 0.015, finish: 'metal' });
    }
    b.box(1.86, 1.08, 0.6, { y: 1.02, z: -0.05, color: '#ffd9ec', top: '#fff4fa', r: 0.04 });
    for (let i = 0; i < 6; i++) {
      const x = -1.0 + i * 0.4;
      b.cyl(0.095, 0.11, 0.98, { x, y: 1.0, z: 0.5, color: '#f0e4fa', top: '#ffffff', finish: 'satin' });
      b.box(0.27, 0.08, 0.27, { x, y: 1.5, z: 0.5, color: '#e8a83a', top: '#ffe08a', r: 0.03, finish: 'metal' });
      b.box(0.27, 0.07, 0.27, { x, y: 0.52, z: 0.5, color: '#e8a83a', top: '#ffe08a', r: 0.03, finish: 'metal' });
    }
    b.box(2.5, 0.18, 1.2, { y: 1.64, z: 0.06, color: '#fff0f8', top: '#ffffff', r: 0.05, seg: 3, finish: 'satin' });
    const gable = new THREE.Shape();
    gable.moveTo(-1.34, 0);
    gable.lineTo(0, 0.62);
    gable.lineTo(1.34, 0);
    gable.closePath();
    b.shape(gable, 1.1, { y: 1.74, z: 0.06, color: '#e8a83a', top: '#ffe79a', finish: 'metal', bevel: 0.05 });
    b.shape(heartShape(0.17), 0.06, { y: 1.97, z: 0.68, color: '#ff4f8f', top: '#ffa9c8', finish: 'gloss' });
    for (const s of [-1, 1]) b.add(new THREE.OctahedronGeometry(0.08, 0), { x: s * 0.44, y: 1.88, z: 0.68, sy: 1.3, color: '#4bb0ff', top: '#d8f2ff', finish: 'gloss' });
    // the golden cat
    b.box(0.98, 0.16, 0.8, { y: 2.42, z: 0, color: '#fff0f8', top: '#ffffff', r: 0.05, finish: 'satin' });
    catStatue(b, 0, 2.5, 0, 0.98, '#e09a24', '#ffe98f', 'metal', '#3fe0c0');
    const crown: [number, number][] = [
      [-0.14, 0.2],
      [0, 0.28],
      [0.14, 0.2],
    ];
    for (const [x, h] of crown) b.cone(0.075, h, { x, y: 4.14 + h / 2, z: 0.05, color: '#ff5f9f', top: '#ffd0e4', finish: 'gloss' });
    // the door, two small guards and pools of light
    b.box(0.36, 0.72, 0.06, { y: 0.86, z: 0.28, color: '#8a4ad0', top: '#c49cff', r: 0.06 });
    b.torus(0.19, 0.04, { y: 1.18, z: 0.31, arc: PI, color: '#ffe08a', finish: 'metal' });
    for (const s of [-1, 1]) {
      b.box(0.34, 0.24, 0.34, { x: s * 1.66, y: 0.1, z: 0.46, color: '#f0e4fa', top: '#ffffff', r: 0.03 });
      catStatue(b, s * 1.66, 0.22, 0.46, 0.4, '#f0e8fa', '#ffffff', 'satin', '#ff8fc4');
      flag(b, s * 1.42, 1.72, 0, 0.8, s < 0 ? '#ff6f9f' : '#6f9cff', '#ffffff');
      lampPost(b, s * 0.5, 0.94, 0.4, 0);
      bush(b, s * 1.16, 0, 0.8, 0.16, '#5fc06a', '#c4f88a');
      b.sphere(0.05, { x: s * 1.02, y: 0.17, z: 0.86, color: '#ff7fae' });
    }
    stars(b, [
      [-1.5, 2.9, 0.1, 0.13, '#ffe45c'],
      [1.52, 3.0, 0.1, 0.13, '#ffe45c'],
      [-0.98, 3.7, 0.1, 0.09, '#ffffff'],
      [1.0, 3.66, 0.1, 0.1, '#ffffff'],
    ]);
    puffs(
      b,
      [
        [-1.6, -0.62, 0.75, 0.4],
        [1.6, -0.6, 0.78, 0.4],
        [0, -1.05, 0.8, 0.34],
      ],
      '#ffe4f4',
      '#ffffff',
    );
    puffs(
      b,
      [
        [-2.0, 0.28, -0.6, 0.24],
        [2.0, 0.28, -0.6, 0.24],
      ],
      '#ffffff',
      '#ffffff',
    );
  },
];

/* ---------------- islands that drift by ---------------- */

const grass = { top: '#6fb86a', light: '#c4ee94', rock: '#8a6fa8', pale: '#c9aed6' };
export const ISLANDS: Record<string, (b: B) => void> = {
  '0a': (b) => {
    island(b, 1.15, { ...grass, deep: 0.7, seed: 2 });
    house(b, -0.12, 0, -0.05, { w: 0.82, h: 0.68, wall: '#fff1d8', roof: '#e8708f', tip: '#ffb0c4', chimney: true, door: '#5f8fc8' });
    pine(b, 0.7, 0, 0.1, 0.8, '#4f9a72', '#94d69a');
    lampPost(b, -0.76, 0.3, 0.42);
    puffs(
      b,
      [
        [0.22, 1.72, 0, 0.1],
        [0.36, 1.94, 0, 0.13],
      ],
      '#ffffff',
      '#ffffff',
    );
  },
  '0b': (b) => {
    // a hot-air balloon with stripes
    const c = ['#ff7f9f', '#fff4e4', '#7f8fe8', '#fff4e4'];
    for (let i = 0; i < 12; i++) b.sphere(0.92, { y: 1.04, sy: 1.08, phi: [(i / 12) * PI * 2, PI / 6 + 0.01], color: c[i % 4], finish: 'satin', seg: 40 });
    b.cone(0.5, 0.42, { y: 0.02, rz: PI, color: '#e8a83a', top: '#ffe08a', finish: 'satin' });
    b.torus(0.86, 0.045, { y: 0.74, rx: PI / 2, color: '#ffd45c', finish: 'metal' });
    for (const x of [-0.28, 0.28]) b.cyl(0.014, 0.014, 0.62, { x, y: -0.34, z: 0.1, color: '#a46f42' });
    b.cyl(0.32, 0.26, 0.4, { y: -0.82, color: '#b8763a', top: '#e8b070', finish: 'fabric' });
    b.torus(0.32, 0.05, { y: -0.62, rx: PI / 2, color: '#8a5230' });
    b.sphere(0.12, { y: -0.36, color: '#ffb23c', top: '#fff2a8', finish: 'glow' });
    b.shape(heartShape(0.26), 0.05, { y: 1.1, z: 0.94, color: '#ff4f7f', finish: 'gloss' });
  },
  '1a': (b) => {
    // a doughnut to fly through
    const rx = -0.62;
    const at = (x: number, y: number, z: number) => ({ x, y: 0.42 + y * Math.cos(rx) - z * Math.sin(rx), z: y * Math.sin(rx) + z * Math.cos(rx) });
    b.torus(0.76, 0.42, { ...at(0, 0, 0), rx, color: '#c98242', top: '#f0bc7a', finish: 'satin', seg: 56 });
    b.torus(0.76, 0.4, { ...at(0, 0, 0.09), rx, color: '#ff6fae', top: '#ffb8d6', finish: 'gloss', seg: 56 });
    const r = mulberry32(8);
    for (let i = 0; i < 52; i++) {
      const a = r() * PI * 2;
      const q = 0.76 + (r() - 0.5) * 0.56;
      b.capsule(0.026, 0.1, {
        ...at(Math.cos(a) * q, Math.sin(a) * q, 0.1 + Math.sqrt(0.16 - (q - 0.76) ** 2)),
        rx: r() * 3,
        rz: r() * 3,
        color: ['#ffd45c', '#ffffff', '#7fe0b0', '#8f7bff', '#5cc8ff'][i % 5],
        finish: 'gloss',
      });
    }
    puffs(
      b,
      [
        [-0.75, -0.62, 0.3, 0.36],
        [0.7, -0.66, 0.34, 0.4],
      ],
      '#ffdff0',
      '#ffffff',
    );
    stars(b, [
      [-1.2, 1.35, 0, 0.12, '#ffe45c'],
      [1.24, 1.2, 0, 0.1, '#ff9fdc'],
    ]);
  },
  '1b': (b) => {
    // three scoops on a cone
    b.cone(0.62, 1.35, { y: -0.55, rz: PI, color: '#d9964f', top: '#f8d08f', seg: 30 });
    for (let i = 0; i < 4; i++) b.torus(0.6 - i * 0.14, 0.022, { y: 0.02 - i * 0.3, rx: PI / 2 + 0.3, color: '#b8763a' });
    for (const [x, y, s, c, t] of [
      [-0.38, 0.42, 0.56, '#ff8fb8', '#ffd8e8'],
      [0.38, 0.42, 0.56, '#7fdcc0', '#d4fff0'],
      [0, 1.1, 0.56, '#fff0c0', '#ffffff'],
    ] as const) {
      b.sphere(s, { x, y, color: c, top: t, finish: 'gloss', seg: 32 });
      for (let k = 0; k < 6; k++) b.sphere(0.15, { x: x + Math.cos((k / 6) * PI) * s * 0.84, y: y - s * 0.55, z: Math.sin((k / 6) * PI) * s * 0.8, color: c, top: t, finish: 'gloss' });
    }
    b.sphere(0.17, { y: 1.76, color: '#d8203f', top: '#ff6f7f', finish: 'gloss' });
    b.box(0.13, 0.9, 0.13, { x: 0.52, y: 1.3, z: -0.1, rz: -0.5, color: '#8a5230', top: '#c98a5c', r: 0.03 });
    face(b, { y: 1.14, z: 0.52, s: 0.8, gap: 0.2, mood: 'happy' });
  },
  '2a': (b) => {
    island(b, 1.1, { top: '#4fa866', light: '#a4e88a', rock: '#7a5a6c', pale: '#b89aa0', deep: 0.7, seed: 4 });
    b.lathe(
      [
        [0.001, 0],
        [0.46, 0],
        [0.4, 0.3],
        [0.34, 0.9],
        [0.001, 0.9],
      ],
      { color: '#f4dcbc', top: '#fff8ea', finish: 'satin' },
    );
    b.sphere(0.96, { y: 0.8, theta: [0, PI / 2], sy: 0.9, color: '#d8304f', top: '#ff8f8f', finish: 'gloss', seg: 40 });
    b.cyl(0.94, 0.4, 0.12, { y: 0.75, color: '#ffe8d0', seg: 40 });
    for (const [x, y, z, s] of [
      [0, 1.26, 0.72, 0.17],
      [-0.52, 1.1, 0.62, 0.13],
      [0.54, 1.14, 0.6, 0.15],
      [-0.26, 1.54, 0.36, 0.11],
      [0.3, 1.56, 0.32, 0.1],
    ])
      b.sphere(s, { x, y, z, sz: 0.5, color: '#ffffff', finish: 'satin' });
    b.box(0.22, 0.36, 0.06, { y: 0.2, z: 0.4, color: '#5a8f5c', top: '#8fc87f', r: 0.05 });
    roundWindow(b, 0.0, 0.58, 0.39, 0.085, '#c98a5c');
    bush(b, -0.72, 0, 0.28, 0.17, '#4fa866', '#b0f08a');
    for (const [x, c] of [
      [0.6, '#ffd45c'],
      [0.78, '#ff8fc4'],
      [-0.5, '#ff8fc4'],
    ] as const)
      b.sphere(0.055, { x, y: 0.12, z: 0.42, color: c });
  },
  '2b': (b) => {
    island(b, 1.05, { top: '#4fa866', light: '#a4e88a', rock: '#7a5a6c', pale: '#b89aa0', deep: 0.75, seed: 9 });
    b.tube([V(0, 0, 0), V(0.12, 0.5, 0), V(-0.06, 1.0, 0)], 0.13, { color: '#8a5638', top: '#c08a5c', seg: 20 });
    for (const [x, y, z, s] of [
      [-0.5, 1.2, 0, 0.46],
      [0.44, 1.24, 0, 0.48],
      [0, 1.56, 0, 0.52],
      [0, 1.16, 0.3, 0.42],
    ])
      b.sphere(s, { x, y, z, color: '#b85ad0', top: '#f4b8ff', finish: 'fabric', seg: 24 });
    for (const [x, l] of [
      [-0.6, 0.3],
      [0.62, 0.4],
      [0.18, 0.24],
    ]) {
      b.cyl(0.012, 0.012, l, { x, y: 0.8 - l / 2, z: 0.3, color: '#5a3a4c' });
      b.sphere(0.1, { x, y: 0.72 - l, z: 0.3, color: '#ffe45c', top: '#fffbe0', finish: 'glow' });
    }
    b.shape(heartShape(0.1), 0.03, { x: -0.6, y: 0.1, z: 0.4, color: '#ff8fc4' });
  },
  '3a': (b) => {
    island(b, 1.15, { top: '#f0cf8a', light: '#fff2c8', rock: '#5f8fa8', pale: '#a8d4d8', deep: 0.7, seed: 6 });
    b.tube([V(-0.3, 0, 0), V(-0.36, 0.7, 0), V(-0.06, 1.42, 0)], 0.085, { color: '#b07a4a', top: '#dcac74', seg: 20 });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * PI * 2;
      b.tube([V(-0.06, 1.42, 0), V(-0.06 + Math.cos(a) * 0.46, 1.66, Math.sin(a) * 0.36), V(-0.06 + Math.cos(a) * 0.86, 1.26, Math.sin(a) * 0.6)], 0.07, { color: '#2f9a62', top: '#a4ec84', seg: 16 });
    }
    for (const k of [-0.1, 0.08]) b.sphere(0.1, { x: -0.06 + k, y: 1.32, z: 0.12, color: '#8a5a3c' });
    // a parasol and a towel
    b.cyl(0.02, 0.02, 0.86, { x: 0.56, y: 0.42, z: 0.1, rz: -0.16, color: '#fff6ea' });
    for (let i = 0; i < 8; i++)
      b.sphere(0.42, { x: 0.63, y: 0.78, z: 0.1, sy: 0.5, theta: [0, PI / 2], phi: [(i / 8) * PI * 2, PI / 4 + 0.01], color: i % 2 ? '#ffffff' : '#ff6f8f', finish: 'satin', seg: 30 });
    b.box(0.5, 0.03, 0.28, { x: 0.34, y: 0.1, z: 0.36, color: '#5cb8ff', top: '#a8e0ff', r: 0.012 });
    b.sphere(0.12, { x: -0.62, y: 0.16, z: 0.34, color: '#ffcf3d', top: '#ffffff', finish: 'gloss' });
  },
  '3b': (b) => {
    // a whale asleep on a cloud
    b.sphere(0.95, { y: 0.42, sx: 1.18, sy: 0.82, sz: 0.8, color: '#4f8fd8', top: '#a4d8ff', finish: 'gloss', seg: 44 });
    b.sphere(0.8, { x: -0.06, y: 0.16, z: 0.2, sx: 1.18, sy: 0.7, sz: 0.8, color: '#e8f8ff', top: '#ffffff', finish: 'satin', seg: 36 });
    b.tube([V(0.9, 0.5, 0), V(1.24, 0.8, 0), V(1.2, 1.12, 0)], 0.17, { color: '#4f8fd8', top: '#7fbcf0', finish: 'gloss' });
    for (const s of [-1, 1]) b.sphere(0.3, { x: 1.2 + s * 0.22, y: 1.22, sy: 0.36, rz: s * 0.5, color: '#4f8fd8', top: '#a4d8ff', finish: 'gloss' });
    face(b, { x: -0.3, y: 0.66, z: 0.86, s: 0.9, gap: 0.34, mood: 'happy', cheek: '#ff9fc0' });
    for (const [x, y, s] of [
      [-0.12, 1.4, 0.08],
      [0.05, 1.6, 0.1],
      [-0.26, 1.66, 0.1],
      [0.26, 1.5, 0.08],
    ])
      b.sphere(s, { x, y, color: '#c8f4ff', finish: 'gloss' });
    b.capsule(0.05, 0.26, { x: -0.04, y: 1.26, color: '#c8f4ff', finish: 'gloss' });
    puffs(
      b,
      [
        [-0.6, -0.42, 0.3, 0.44],
        [0.5, -0.46, 0.34, 0.46],
      ],
      '#cfe8f8',
      '#ffffff',
    );
  },
  '4a': (b) => {
    island(b, 1.15, { top: '#d8e8ff', light: '#ffffff', rock: '#5f74b8', pale: '#a9c4f0', deep: 0.7, seed: 7, crystals: '#8fe4ff' });
    b.sphere(0.72, { x: -0.12, y: 0, theta: [0, PI / 2], color: '#c9e4ff', top: '#ffffff', finish: 'satin', seg: 34 });
    for (const [y, R] of [
      [0.2, 0.7],
      [0.42, 0.59],
      [0.6, 0.42],
    ])
      b.torus(R, 0.014, { x: -0.12, y, rx: PI / 2, color: '#9fc4ec' });
    b.cyl(0.3, 0.3, 0.42, { x: -0.12, y: 0.06, z: 0.66, rx: PI / 2, color: '#b8d8fa', top: '#ffffff', finish: 'satin' });
    b.cyl(0.21, 0.21, 0.44, { x: -0.12, y: 0.06, z: 0.67, rx: PI / 2, color: '#ffc65c', finish: 'glow' });
    // a penguin in the snow
    b.sphere(0.23, { x: 0.76, y: 0.26, z: 0.2, sy: 1.25, color: '#2f3a6c', top: '#4a5a9c', finish: 'gloss' });
    b.sphere(0.17, { x: 0.76, y: 0.22, z: 0.3, sy: 1.25, color: '#ffffff' });
    b.sphere(0.17, { x: 0.76, y: 0.6, z: 0.2, color: '#2f3a6c', top: '#4a5a9c', finish: 'gloss' });
    for (const k of [-0.06, 0.06]) b.sphere(0.032, { x: 0.76 + k, y: 0.64, z: 0.35, color: '#ffffff', finish: 'gloss' });
    b.cone(0.05, 0.1, { x: 0.76, y: 0.58, z: 0.4, rx: PI / 2, color: '#ff9a3c' });
    b.torus(0.14, 0.04, { x: 0.76, y: 0.48, z: 0.2, rx: PI / 2, color: '#ff5f7f', finish: 'fabric' });
    pine(b, -0.86, 0, 0.0, 0.8, '#3f8a8c', '#7fc8b8', '#ffffff');
  },
  '4b': (b) => {
    island(b, 1.05, { top: '#d8e8ff', light: '#ffffff', rock: '#5f74b8', pale: '#a9c4f0', deep: 0.8, seed: 14 });
    pine(b, -0.36, 0, -0.1, 1.5, '#3f8a8c', '#7fc8b8', '#ffffff');
    pine(b, 0.42, 0, 0.1, 1.05, '#3f8a8c', '#7fc8b8', '#ffffff');
    b.shape(starShape(5, 0.15, 0.07), 0.05, { x: -0.36, y: 1.74, color: '#ffd45c', finish: 'gloss' });
    for (const [x, y, c] of [
      [-0.56, 0.52, '#ff5f7f'],
      [-0.16, 0.6, '#ffd45c'],
      [-0.42, 0.88, '#5cb8ff'],
      [-0.24, 1.18, '#ff5f7f'],
      [0.32, 0.46, '#ffd45c'],
      [0.56, 0.42, '#ff5f7f'],
    ] as const)
      b.sphere(0.055, { x, y, z: 0.42 - y * 0.12, color: c, finish: 'glow' });
    b.box(0.24, 0.2, 0.24, { x: 0.02, y: 0.12, z: 0.44, color: '#ff6f8f', top: '#ffa9bd', r: 0.02 });
    b.box(0.05, 0.205, 0.245, { x: 0.02, y: 0.12, z: 0.44, color: '#fff0a8', r: 0 });
  },
  '5a': (b) => {
    b.sphere(0.84, { y: 0.4, color: '#c85aa8', top: '#ffc0a0', finish: 'satin', seg: 44 });
    for (const [y, c] of [
      [0.66, '#ffd8c0'],
      [0.24, '#a83f94'],
    ] as const)
      b.torus(Math.sqrt(0.84 ** 2 - (y - 0.4) ** 2) - 0.02, 0.05, { y, rx: PI / 2, color: c, seg: 48 });
    for (const [R, c, w] of [
      [1.24, '#ffe9b0', 0.075],
      [1.08, '#ff9fc4', 0.05],
      [1.38, '#b8a0ff', 0.04],
    ] as const)
      b.torus(R, w, { y: 0.4, rx: 1.42, ry: 0.16, color: c, top: '#ffffff', finish: 'gloss', seg: 70 });
    face(b, { y: 0.74, z: 0.78, s: 0.8, gap: 0.24, mood: 'happy' });
    stars(b, [
      [-1.2, 1.6, 0, 0.12, '#ffe45c'],
      [1.1, 1.72, 0, 0.09, '#8df0ff'],
      [0.9, -0.9, 0, 0.1, '#ff9fdc'],
    ]);
  },
  '5b': (b) => {
    // a rocket that has landed on a rock
    island(b, 0.95, { top: '#a594d8', light: '#e4dcff', rock: '#5a4a94', pale: '#8f7fc8', deep: 0.6, seed: 16 });
    b.lathe(
      [
        [0.001, 1.72],
        [0.16, 1.56],
        [0.36, 1.1],
        [0.4, 0.66],
        [0.3, 0.22],
        [0.001, 0.22],
      ],
      { color: '#e8ecfa', top: '#ffffff', finish: 'gloss', seg: 36 },
    );
    b.lathe(
      [
        [0.001, 1.8],
        [0.15, 1.6],
        [0.28, 1.28],
        [0.001, 1.28],
      ],
      { color: '#ff4f6d', top: '#ff9fae', finish: 'gloss', seg: 36 },
    );
    b.torus(0.16, 0.04, { y: 0.92, z: 0.36, color: '#ffd45c', finish: 'metal' });
    b.sphere(0.15, { y: 0.92, z: 0.32, sz: 0.5, color: '#5cc8ff', top: '#c8f4ff', finish: 'gloss' });
    for (const k of [-1, 1]) b.cone(0.17, 0.62, { x: k * 0.4, y: 0.24, rz: k * 0.36, sz: 0.4, color: '#ff4f6d', top: '#ff9fae', finish: 'gloss' });
    flag(b, 0.7, 0.04, 0.2, 0.7, '#8df0ff', '#ffffff');
    for (const [x, s] of [
      [-0.62, 0.13],
      [0.36, 0.09],
    ])
      b.torus(s, 0.03, { x, y: 0.06, z: 0.36, rx: PI / 2 - 0.3, color: '#e4dcff' });
  },
  '6a': (b) => {
    island(b, 1.05, { top: '#8fd87a', light: '#dcffa8', rock: '#c98fb8', pale: '#ffd4e8', deep: 0.7, seed: 18, crystals: '#ffe45c' });
    b.box(0.78, 0.13, 0.6, { y: 0.07, color: '#f0e4fa', top: '#ffffff', r: 0.03 });
    b.cyl(0.24, 0.28, 0.72, { y: 0.48, color: '#f0e4fa', top: '#ffffff', finish: 'satin' });
    b.box(0.64, 0.12, 0.54, { y: 0.88, color: '#e8a83a', top: '#ffe08a', r: 0.03, finish: 'metal' });
    catStatue(b, 0, 0.94, 0, 0.62, '#e09a24', '#ffe98f', 'metal');
    bush(b, -0.66, 0, 0.2, 0.2, '#5fc06a', '#c4f88a');
    bush(b, 0.68, 0, 0.16, 0.18, '#5fc06a', '#c4f88a');
    for (const [x, c] of [
      [-0.62, '#ff7fae'],
      [0.72, '#ffd45c'],
      [-0.8, '#ffffff'],
    ] as const)
      b.sphere(0.055, { x, y: 0.22, z: 0.4, color: c });
  },
  '6b': (b) => {
    // the end of the rainbow
    ['#ff6f8f', '#ffa84a', '#ffe45c', '#7fe6a0', '#6fb8ff', '#b48cff'].forEach((c, i) =>
      b.torus(1.32 - i * 0.12, 0.066, { x: -0.1, y: 0.1, z: -0.3, arc: PI, color: c, top: c, finish: 'satin', seg: 50 }),
    );
    b.lathe(
      [
        [0.001, 0],
        [0.34, 0],
        [0.5, 0.24],
        [0.48, 0.5],
        [0.4, 0.62],
        [0.001, 0.62],
      ],
      { x: 0.72, y: -0.16, color: '#3a2f5c', top: '#6a5a9c', finish: 'gloss', seg: 32 },
    );
    b.torus(0.42, 0.07, { x: 0.72, y: 0.46, rx: PI / 2, color: '#4a3f74', finish: 'gloss' });
    const r = mulberry32(5);
    for (let i = 0; i < 16; i++)
      b.cyl(0.11, 0.11, 0.04, { x: 0.72 + (r() - 0.5) * 0.6, y: 0.52 + r() * 0.2, z: (r() - 0.3) * 0.4, rx: r() * 1.4, rz: r() * 1.4, color: '#f0a81c', top: '#ffe98a', finish: 'metal' });
    puffs(
      b,
      [
        [-1.1, -0.12, 0.1, 0.36],
        [0.76, -0.3, 0.2, 0.44],
      ],
      '#ffe4f4',
      '#ffffff',
    );
  },
};
