/**
 * Everything Dudley jumps on, catches and bumps into, built from the same soft
 * shapes as the rest of the dream world. Only the photographer uses these
 * models (studio.ts); the game shows the pictures.
 */
import * as THREE from 'three';
import { mulberry32 } from '../../core/util';
import type { ModelBuilder } from '../../three/builder';
import { MODELS as FOES, face, heartShape, starShape } from '../dreamwars/models';
import type { SpriteName } from './sheet';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
type Make = (b: ModelBuilder) => void;

/** a slab with a soft edge; the top lies at y = 0 */
const slab = (b: ModelBuilder, color: string, top: string, h = 0.3, w = 2.1, d = 0.95) => b.box(w, h, d, { y: -h / 2, color, top, r: Math.min(0.13, h / 2.1), seg: 4, finish: 'satin' });
/** icing, snow or moss that runs over the edge */
function drip(b: ModelBuilder, color: string, top: string, seed: number, long = 1, finish: 'satin' | 'gloss' | 'fabric' = 'gloss') {
  const r = mulberry32(seed);
  b.box(2.18, 0.13, 1.02, { y: -0.03, color, top, r: 0.062, seg: 4, finish });
  for (let i = 0; i < 9; i++) {
    const x = -0.98 + i * 0.245;
    b.capsule(0.095 + r() * 0.03, (0.04 + r() * 0.24) * long, { x, y: -0.1 - r() * 0.05 * long, z: 0.46, color, top, finish });
  }
}
function flower(b: ModelBuilder, x: number, y: number, z: number, s: number, petal: string, heart = '#ffd45c') {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2 + 0.3;
    b.sphere(0.55 * s, { x: x + Math.cos(a) * 0.62 * s, y: y + Math.sin(a) * 0.62 * s, z, sz: 0.4, color: petal, finish: 'satin', seg: 12 });
  }
  b.sphere(0.45 * s, { x, y, z: z + 0.2 * s, sz: 0.6, color: heart, finish: 'gloss', seg: 12 });
}
const lamp = (b: ModelBuilder, x: number, y: number, z: number) => {
  b.box(0.13, 0.17, 0.13, { x, y, z, color: '#ffe48a', top: '#fff6cf', r: 0.03, finish: 'glow' });
  b.cone(0.12, 0.09, { x, y: y + 0.12, z, seg: 4, ry: PI / 4, color: '#4a3a6c' });
};
const gem = (b: ModelBuilder, x: number, y: number, z: number, s: number, color: string, top: string) => b.add(new THREE.OctahedronGeometry(s, 0), { x, y, z, sy: 1.3, color, top, finish: 'gloss' });

/* ---------------- a step for every world, in three kinds ---------------- */

const STEPS: ((b: ModelBuilder, v: number) => void)[] = [
  // Cozy Rooftops: a slice of roof with a window box
  (b, v) => {
    const tile = ['#e8708f', '#7f8fe0', '#e88a5c'][v];
    const light = ['#ffa9bd', '#b3c0ff', '#ffbf94'][v];
    b.box(2.06, 0.16, 0.9, { y: -0.08, color: '#fff1e0', top: '#ffffff', r: 0.06, seg: 3, finish: 'satin' });
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 9 - row; i++)
        b.sphere(0.135, { x: -0.96 + i * 0.24 + row * 0.12, y: -0.2 - row * 0.13, z: 0.4 - row * 0.05, sz: 0.55, color: (i + row) % 4 === 1 ? light : tile, top: light, finish: 'satin', seg: 16 });
    b.box(1.5, 0.3, 0.6, { y: -0.36, z: -0.05, color: tile, r: 0.05 });
    if (v === 0) {
      lamp(b, -0.72, -0.62, 0.3);
      lamp(b, 0.72, -0.62, 0.3);
      b.tube([V(-0.72, -0.42, 0.42), V(0, -0.62, 0.46), V(0.72, -0.42, 0.42)], 0.018, { color: '#6a4a7c' });
    } else if (v === 1)
      for (const [x, c] of [
        [-0.8, '#ff7fae'],
        [-0.55, '#ffd45c'],
        [0.62, '#ff9a6a'],
        [0.86, '#ff7fae'],
      ] as const)
        flower(b, x, 0.08, 0.42, 0.13, c);
    else {
      b.box(0.24, 0.34, 0.24, { x: 0.72, y: 0.15, z: -0.22, color: '#c9795f', top: '#f0a585', r: 0.03 });
      b.box(0.32, 0.08, 0.32, { x: 0.72, y: 0.33, z: -0.22, color: '#fff1e0', r: 0.03 });
    }
  },
  // Candy Clouds: wafer, doughnut and cake
  (b, v) => {
    if (v === 0) {
      for (let i = 0; i < 3; i++) b.box(2.0, 0.12, 0.86, { y: -0.2 - i * 0.17, color: '#d9964f', top: '#f5c483', r: 0.03, seg: 2 });
      for (let i = 0; i < 2; i++) b.box(1.94, 0.09, 0.82, { y: -0.285 - i * 0.17, color: '#ff9cc8', r: 0.03, finish: 'gloss' });
      drip(b, '#ff8fc2', '#ffc9e2', 3);
    } else if (v === 1) {
      b.capsule(0.3, 1.45, { y: -0.36, rz: PI / 2, sz: 1.4, color: '#c98242', top: '#efb877', finish: 'satin' });
      drip(b, '#8fdcf5', '#d8f7ff', 8);
    } else {
      slab(b, '#ffe3a8', '#fff2cf', 0.5, 2, 0.86);
      b.box(2.03, 0.1, 0.89, { y: -0.3, color: '#ff6f8f', r: 0.03, finish: 'gloss' });
      drip(b, '#fff6ea', '#ffffff', 5);
      for (const x of [-0.72, 0, 0.72]) b.sphere(0.12, { x, y: 0.09, z: 0.28, color: '#e8304f', top: '#ff7f8f', finish: 'gloss' });
    }
    const r = mulberry32(20 + v);
    if (v < 2)
      for (let i = 0; i < 22; i++)
        b.capsule(0.022, 0.07, { x: -1 + r() * 2, y: 0.035, z: -0.2 + r() * 0.66, rx: PI / 2, rz: r() * 3, color: ['#ffd45c', '#ffffff', '#7fe0b0', '#c79bff', '#ff5f8f'][i % 5], finish: 'gloss' });
  },
  // Fairy Forest: a log, a leaf and a mossy stone
  (b, v) => {
    if (v === 0) {
      b.capsule(0.26, 1.5, { y: -0.34, rz: PI / 2, sz: 1.35, color: '#8a5a3c', top: '#c08a5c', finish: 'satin' });
      for (const s of [-1, 1]) {
        b.cyl(0.25, 0.25, 0.05, { x: s * 0.98, y: -0.34, rz: PI / 2, sz: 1.3, color: '#f0cf9a', seg: 24 });
        b.torus(0.13, 0.02, { x: s * 1.01, y: -0.34, ry: PI / 2, color: '#b98a54' });
      }
      drip(b, '#5fb060', '#a4e07a', 14, 0.8, 'fabric');
    } else if (v === 1) {
      const leaf = new THREE.Shape();
      leaf.moveTo(-1.12, 0);
      leaf.bezierCurveTo(-0.6, 0.62, 0.5, 0.62, 1.12, 0);
      leaf.bezierCurveTo(0.5, -0.62, -0.6, -0.62, -1.12, 0);
      b.shape(leaf, 0.1, { y: -0.08, rx: -PI / 2 + 0.16, color: '#4fae66', top: '#9fe884', finish: 'satin', bevel: 0.05 });
      b.capsule(0.03, 2.0, { y: 0.0, z: 0.06, rz: PI / 2, color: '#d8ffb0' });
      for (let i = -3; i <= 3; i++) if (i) for (const s of [-1, 1]) b.capsule(0.016, 0.28, { x: i * 0.27, y: 0.0, z: 0.06 + s * 0.16, rx: PI / 2, ry: s * 0.5, color: '#c8f7a0' });
      b.sphere(0.12, { x: 0.62, y: 0.06, z: 0.2, color: '#e8f8ff', finish: 'glass' });
      b.tube([V(-0.4, -0.12, 0), V(-0.3, -0.45, 0.05), V(0.05, -0.7, 0)], 0.05, { color: '#3f8f52' });
    } else {
      b.sphere(1, { y: -0.36, sy: 0.36, sz: 0.5, color: '#7a7096', top: '#b0a6cc', finish: 'satin', seg: 26 });
      drip(b, '#6fbf62', '#bdf08a', 31, 0.6, 'fabric');
      for (const [x, s] of [
        [-0.78, 0.8],
        [0.8, 1],
        [0.58, 0.6],
      ] as const) {
        b.cyl(0.05 * s, 0.07 * s, 0.2 * s, { x, y: 0.1 * s, z: 0.3, color: '#fff3df' });
        b.sphere(0.16 * s, { x, y: 0.2 * s, z: 0.3, theta: [0, PI / 2], color: '#e8405f', top: '#ff7f8f', finish: 'gloss' });
        for (const k of [-0.08, 0.05]) b.sphere(0.028 * s, { x: x + k * s, y: 0.29 * s, z: 0.3 + 0.1 * s, color: '#ffffff' });
      }
    }
    if (v < 2)
      for (const [x, c] of [
        [-0.86, '#ffffff'],
        [0.42, '#ffd0ec'],
        [0.88, '#ffffff'],
      ] as const)
        flower(b, x, 0.07, 0.44, 0.11, c);
  },
  // Sky Lagoon: a shell, coral and a sandbank
  (b, v) => {
    if (v === 0) {
      for (let i = -5; i <= 5; i++) {
        const [x0, x1, y0, y1] = [i * 0.05, i * 0.2, -0.56, -0.16];
        b.capsule(0.115, Math.hypot(x1 - x0, y1 - y0), {
          x: (x0 + x1) / 2,
          y: (y0 + y1) / 2,
          z: 0.3 - Math.abs(i) * 0.03,
          rz: -Math.atan2(x1 - x0, y1 - y0),
          sz: 0.8,
          color: i % 2 ? '#ff7f9f' : '#ff9fb4',
          top: '#ffd9e2',
          finish: 'gloss',
        });
      }
      b.box(2.1, 0.12, 0.8, { y: -0.06, z: -0.1, color: '#ffc2d0', top: '#fff0f2', r: 0.05, seg: 3, finish: 'gloss' });
      b.sphere(0.13, { y: -0.56, z: 0.42, color: '#fff6ff', top: '#ffffff', finish: 'gloss' });
    } else if (v === 1) {
      slab(b, '#f2cf8f', '#fff0c4', 0.34, 2.08, 0.92);
      b.sphere(0.85, { y: -0.34, sy: 0.3, sz: 0.45, color: '#e0b070', top: '#f8dca4' });
      b.shape(starShape(5, 0.24, 0.12), 0.05, { x: -0.7, y: -0.18, z: 0.5, rz: 0.3, color: '#ff8a5c', top: '#ffb48a', bevel: 0.03 });
      b.cone(0.09, 0.26, { x: 0.74, y: 0.1, z: 0.2, rz: 0.4, color: '#ffe0f0', top: '#ff9cc8', finish: 'gloss' });
      b.sphere(0.07, { x: 0.4, y: 0.04, z: 0.34, color: '#ffffff', finish: 'gloss' });
    } else {
      slab(b, '#48c4c8', '#a8fff0', 0.24, 2.1, 0.92);
      for (const [x, h, c] of [
        [-0.8, 0.5, '#ff7f9f'],
        [-0.42, 0.34, '#ffb45c'],
        [0.1, 0.44, '#c78bff'],
        [0.52, 0.32, '#ff7f9f'],
        [0.86, 0.48, '#ffb45c'],
      ] as const) {
        b.capsule(0.07, h, { x, y: -0.2 - h / 2, z: 0.2, color: c, finish: 'satin' });
        for (const s of [-1, 1]) b.capsule(0.045, h * 0.34, { x: x + s * 0.1, y: -0.24 - h * 0.5, z: 0.2, rz: s * 0.7, color: c, finish: 'satin' });
      }
    }
    if (v !== 1) for (const x of [-0.9, 0.9]) b.sphere(0.06, { x, y: 0.05, z: 0.34, color: '#ffffff', finish: 'gloss' });
  },
  // Aurora Peaks: ice and snow
  (b, v) => {
    const ice = ['#5fb4f0', '#8a8cf0', '#4fc8d8'][v];
    const light = ['#c9f0ff', '#dcd8ff', '#c4fff4'][v];
    const g = new THREE.CylinderGeometry(1.04, 0.8, 0.46, 9, 1).toNonIndexed();
    b.add(g, { y: -0.28, sz: 0.46, ry: 0.2 + v, color: ice, top: light, finish: 'gloss' });
    const r = mulberry32(50 + v);
    for (let i = 0; i < 7; i++) b.cone(0.09, 0.24 + r() * 0.26, { x: -0.8 + i * 0.27, y: -0.46 - r() * 0.08, z: 0.24, rz: PI, seg: 6, color: ice, top: light, finish: 'gloss' });
    drip(b, '#e4f2ff', '#ffffff', 60 + v, 0.6, 'fabric');
    if (v === 1)
      for (const [x, s] of [
        [-0.82, 0.17],
        [-0.6, 0.11],
        [0.84, 0.15],
      ] as const)
        gem(b, x, 0.08 + s * 0.4, 0.26, s, '#a78bff', '#f0e4ff');
    if (v === 2) {
      b.sphere(0.13, { x: 0.76, y: 0.1, z: 0.2, color: '#ffffff', finish: 'fabric' });
      b.sphere(0.095, { x: 0.76, y: 0.28, z: 0.2, color: '#ffffff', finish: 'fabric' });
      b.cone(0.025, 0.09, { x: 0.76, y: 0.28, z: 0.31, rx: PI / 2, color: '#ff9a3c' });
    }
  },
  // Starry Space: moon rock, a satellite and a slab of night
  (b, v) => {
    if (v === 0) {
      b.sphere(1.04, { y: -0.34, sy: 0.36, sz: 0.5, color: '#7d6cb8', top: '#cbbcf4', finish: 'satin', seg: 30 });
      b.box(1.96, 0.14, 0.86, { y: -0.07, color: '#b6a4ea', top: '#e6dcff', r: 0.06, seg: 4 });
      for (const [x, y, s] of [
        [-0.55, -0.32, 0.15],
        [0.1, -0.44, 0.12],
        [0.6, -0.3, 0.17],
      ] as const) {
        b.sphere(s, { x, y, z: 0.44, sz: 0.2, color: '#5a4a94' });
        b.torus(s, 0.025, { x, y, z: 0.45, color: '#d8ccff' });
      }
    } else if (v === 1) {
      slab(b, '#dfe4f4', '#ffffff', 0.26, 1.1, 0.8);
      for (const s of [-1, 1]) {
        b.box(0.5, 0.1, 0.86, { x: s * 0.82, y: -0.06, color: '#2f55c8', top: '#6f9cff', r: 0.03, finish: 'gloss' });
        for (const z of [-0.2, 0.15]) b.box(0.5, 0.012, 0.02, { x: s * 0.82, y: 0.0, z, color: '#c9dcff', r: 0 });
        for (const x of [-0.12, 0.12]) b.box(0.02, 0.012, 0.86, { x: s * 0.82 + x, y: 0.0, color: '#c9dcff', r: 0 });
      }
      b.sphere(0.3, { y: -0.3, theta: [PI / 2, PI / 2], color: '#ffb45c', top: '#ffd98a', finish: 'gloss' });
      b.sphere(0.07, { y: -0.62, color: '#ff5f7f', finish: 'glow' });
      b.sphere(0.06, { x: 0.36, y: -0.13, z: 0.41, color: '#7fffb0', finish: 'glow' });
      b.sphere(0.06, { x: -0.36, y: -0.13, z: 0.41, color: '#ffe48a', finish: 'glow' });
    } else {
      slab(b, '#2c2470', '#7a5fe0', 0.32, 2.08, 0.92);
      const r = mulberry32(9);
      for (let i = 0; i < 16; i++) b.sphere(0.022 + r() * 0.03, { x: -0.95 + r() * 1.9, y: -0.05 - r() * 0.24, z: 0.47, color: '#fff2b8', finish: 'glow' });
      for (const s of [-1, 1]) gem(b, s * 0.55, -0.44, 0.1, 0.2, '#8df0ff', '#e4ffff');
      gem(b, 0, -0.5, 0.14, 0.26, '#ff8fe0', '#ffe0fa');
      b.torus(0.98, 0.03, { y: -0.03, rx: PI / 2, sy: 0.45, color: '#f6cd6a', finish: 'metal', seg: 40 });
    }
  },
  // Rainbow Kingdom: marble with gold, and a slice of rainbow
  (b, v) => {
    if (v === 1) {
      ['#ff6f8f', '#ffa84a', '#ffe45c', '#7fe6a0', '#7fc4ff', '#b48cff'].forEach((c, i) =>
        b.box(2.04 - i * 0.1, 0.105, 0.88 - i * 0.05, { y: -0.17 - i * 0.095, color: c, r: 0.045, seg: 2, finish: 'gloss' }),
      );
      b.box(2.12, 0.14, 0.96, { y: -0.06, color: '#fff4fa', top: '#ffffff', r: 0.06, seg: 4, finish: 'satin' });
      for (const x of [-0.9, 0.9])
        for (const [dx, dy, s] of [
          [-0.12, 0, 0.13],
          [0.06, 0.03, 0.16],
          [0.2, -0.02, 0.11],
        ])
          b.sphere(s, { x: x + dx * Math.sign(-x), y: dy, z: 0.36, color: '#ffffff' });
    } else {
      slab(b, '#eadcf4', '#ffffff', 0.32, 2.06, 0.9);
      b.box(2.14, 0.09, 0.97, { y: -0.05, color: '#e8a83a', top: '#ffe08a', r: 0.04, seg: 3, finish: 'metal' });
      b.box(1.7, 0.09, 0.8, { y: -0.36, color: '#e8a83a', top: '#ffe08a', r: 0.04, seg: 3, finish: 'metal' });
      b.box(1.98, 0.04, 0.84, { y: 0.0, color: v ? '#ffd3e8' : '#d8e8ff', top: '#ffffff', r: 0.02 });
      if (v === 0) {
        gem(b, 0, -0.2, 0.46, 0.13, '#ff4f8f', '#ffc0dc');
        for (const s of [-1, 1]) {
          gem(b, s * 0.52, -0.2, 0.46, 0.09, '#4bb0ff', '#c8ecff');
          b.shape(heartShape(0.1), 0.04, { x: s * 0.84, y: -0.2, z: 0.46, color: '#ffb82e', top: '#ffe07a', finish: 'gloss' });
        }
        b.cone(0.2, 0.26, { y: -0.5, rz: PI, color: '#e8a83a', top: '#ffe08a', finish: 'metal' });
      } else
        for (const x of [-0.6, 0, 0.6]) {
          b.shape(starShape(5, 0.15, 0.07), 0.04, { x, y: -0.2, z: 0.46, color: '#ffb82e', top: '#ffe07a', finish: 'gloss' });
          b.sphere(0.07, { x, y: -0.48, z: 0.1, color: '#fff6ff', finish: 'gloss' });
        }
    }
  },
];

/** half a cookie, along a jagged crack */
function cookie(b: ModelBuilder, side: -1 | 0 | 1) {
  const s = new THREE.Shape();
  const crack = [0.0, 0.12, -0.08, 0.1, -0.06, 0.08];
  const R = 1.06;
  if (side === 0) s.absellipse(0, 0, R, 0.52, 0, PI * 2, false, 0);
  else {
    const from = side < 0 ? PI / 2 : -PI / 2;
    for (let i = 0; i <= 18; i++) {
      const a = from + (i / 18) * PI;
      const x = Math.cos(a) * R;
      const y = Math.sin(a) * 0.52;
      if (i) s.lineTo(x, y);
      else s.moveTo(x, y);
    }
    const down = side < 0 ? -1 : 1;
    crack.forEach((c, i) => s.lineTo(c, down * -0.52 + ((i + 0.5) / 6) * 1.04 * down * 1));
    s.closePath();
  }
  b.shape(s, 0.24, { y: -0.17, rx: -PI / 2 + 0.12, color: '#c07a3a', top: '#eeb46c', finish: 'satin', bevel: 0.06, curveSeg: 24 });
  const r = mulberry32(6);
  for (let i = 0; i < 17; i++) {
    const a = r() * PI * 2;
    const q = Math.sqrt(r()) * 0.86;
    const x = Math.cos(a) * q;
    if (side && Math.sign(x) !== side) continue;
    b.sphere(0.07 + r() * 0.035, { x, y: 0.02, z: Math.sin(a) * q * 0.45, sy: 0.6, color: '#5a2f24', top: '#8a4f38', finish: 'gloss', seg: 12 });
  }
  for (let i = 0; i < 6; i++) {
    const x = -0.85 + i * 0.34;
    if (side && Math.sign(x) !== side) continue;
    b.sphere(0.07, { x, y: -0.2 - (i % 2) * 0.05, z: 0.46 - Math.abs(x) * 0.2, sz: 0.5, color: '#5a2f24', finish: 'gloss', seg: 12 });
  }
}

/** one balloon with a knot and a shine */
function balloon(b: ModelBuilder, x: number, y: number, z: number, s: number, color: string, top: string) {
  b.sphere(0.6 * s, { x, y, z, sy: 1.18, color, top, finish: 'gloss', seg: 30 });
  b.cone(0.11 * s, 0.15 * s, { x, y: y - 0.75 * s, z, color, finish: 'gloss' });
  b.sphere(0.1 * s, { x: x - 0.24 * s, y: y + 0.32 * s, z: z + 0.5 * s, sy: 1.6, sz: 0.4, rz: -0.5, color: '#ffffff', finish: 'glow' });
}
/** a salmon that would rather be a rocket; its nose points up */
function fishRocket(b: ModelBuilder, x: number, s: number) {
  b.within(s, [x, 0, 0], () => {
    b.lathe(
      [
        [0.001, 1.15],
        [0.22, 0.98],
        [0.4, 0.6],
        [0.46, 0.1],
        [0.38, -0.42],
        [0.2, -0.78],
        [0.001, -0.82],
      ],
      { color: '#ff8a6a', top: '#ffb99a', finish: 'gloss', seg: 30 },
    );
    b.sphere(0.3, { y: -0.05, z: 0.24, sy: 1.7, sz: 0.7, color: '#fff0e2', finish: 'satin' });
    for (const k of [-1, 1]) {
      const fin = new THREE.Shape();
      fin.moveTo(0, 0.3);
      fin.quadraticCurveTo(0.5, 0.1, 0.52, -0.42);
      fin.quadraticCurveTo(0.2, -0.3, 0, -0.28);
      b.shape(fin, 0.07, { x: k * 0.36, y: -0.28, sx: k, color: '#ff5f6f', top: '#ff9a8a', finish: 'gloss' });
      b.sphere(0.11, { x: k * 0.17, y: 0.55, z: 0.34, sz: 0.5, color: '#ffffff', finish: 'gloss' });
      b.sphere(0.06, { x: k * 0.17, y: 0.56, z: 0.4, sz: 0.5, color: '#2a1a3c', finish: 'gloss' });
    }
    b.torus(0.08, 0.025, { y: 0.36, z: 0.42, arc: PI, rz: PI, color: '#8f2f3f' });
    b.cyl(0.24, 0.3, 0.16, { y: -0.86, color: '#8a94b8', top: '#dfe4f4', finish: 'metal' });
  });
}

export const MODELS: Record<SpriteName, Make> = {
  ...(Object.fromEntries(STEPS.flatMap((make, w) => [0, 1, 2].map((v) => [`pad${w}${v}`, (b: ModelBuilder) => make(b, v)]))) as Record<`pad${0 | 1 | 2 | 3 | 4 | 5 | 6}${0 | 1 | 2}`, Make>),

  /** the big bed between two worlds */
  gate: (b) => {
    b.box(9.5, 0.4, 1.2, { y: -0.62, color: '#b98af0', top: '#d8bcff', r: 0.16, seg: 4, finish: 'satin' });
    b.box(9.3, 0.42, 1.16, { y: -0.22, color: '#fff0f8', top: '#ffffff', r: 0.18, seg: 4, finish: 'fabric' });
    // a quilt with pockets, in every colour of the rainbow
    const cols = ['#ff8fb4', '#ffb877', '#ffe07a', '#a4e88f', '#8fd4ff', '#b9a0ff'];
    for (let i = 0; i < 12; i++) {
      const x = -3.3 + i * 0.6;
      b.box(0.58, 0.2, 1.24, { x, y: -0.09, color: cols[i % 6], top: '#ffffff', r: 0.095, seg: 4, finish: 'fabric' });
      b.box(0.58, 0.44, 0.16, { x, y: -0.32, z: 0.58, color: cols[i % 6], r: 0.075, seg: 4, finish: 'fabric' });
      b.shape(starShape(5, 0.12, 0.055), 0.03, { x, y: -0.33, z: 0.68, color: '#ffffff', finish: 'satin' });
    }
    for (const s of [-1, 1]) {
      // pillows and golden bedposts
      b.sphere(0.5, { x: s * 4.05, y: 0.1, z: 0.05, sy: 0.46, sz: 0.9, color: '#ffe4f0', top: '#ffffff', finish: 'fabric', seg: 26 });
      b.cyl(0.1, 0.13, 1.5, { x: s * 4.72, y: -0.15, color: '#d99a2c', top: '#ffe08a', finish: 'metal' });
      b.sphere(0.17, { x: s * 4.72, y: 0.62, color: '#ffd45c', top: '#fff0b0', finish: 'metal' });
      b.shape(starShape(5, 0.34, 0.16), 0.1, { x: s * 4.72, y: 1.0, rz: s * -0.12, color: '#ffc83a', top: '#fff0a0', finish: 'gloss' });
    }
    // tassels of soft cloud below it
    const r = mulberry32(4);
    for (let i = 0; i < 17; i++) b.sphere(0.26 + r() * 0.13, { x: -4.4 + i * 0.55, y: -0.82 - r() * 0.06, z: 0.12 + r() * 0.2, sy: 0.72, color: '#e4d8ff', top: '#ffffff' });
  },

  cookie: (b) => cookie(b, 0),
  crumbL: (b) => cookie(b, -1),
  crumbR: (b) => cookie(b, 1),

  /** a cushion of water in a skin of soap */
  bubble: (b) => {
    b.sphere(1.05, { y: -0.36, sy: 0.4, sz: 0.55, color: '#6fc8ff', top: '#d8f8ff', finish: 'gloss', seg: 34 });
    b.sphere(1.12, { y: -0.36, sy: 0.44, sz: 0.6, color: '#e4f6ff', finish: 'glass', seg: 34 });
    b.sphere(0.2, { x: -0.55, y: -0.16, z: 0.42, sx: 1.7, sy: 0.55, rz: 0.35, sz: 0.4, color: '#ffffff', finish: 'glow' });
    b.sphere(0.07, { x: -0.2, y: -0.06, z: 0.48, color: '#ffffff', finish: 'glow' });
    for (const [x, y, s] of [
      [0.5, -0.42, 0.13],
      [0.75, -0.3, 0.08],
      [0.2, -0.55, 0.09],
      [-0.7, -0.56, 0.1],
      [0.45, -0.74, 0.11],
      [-0.1, -0.78, 0.08],
    ]) {
      b.sphere(s, { x, y, z: 0.45, color: '#bdeeff', finish: 'gloss' });
      b.sphere(s * 0.3, { x: x - s * 0.35, y: y + s * 0.35, z: 0.45 + s * 0.8, color: '#ffffff', finish: 'glow' });
    }
  },

  /** starlight: now you see it, now you do not */
  blink: (b) => {
    b.box(2.04, 0.2, 0.8, { y: -0.12, color: '#ffd45c', top: '#fff6c8', r: 0.095, seg: 4, finish: 'gloss' });
    b.box(1.84, 0.06, 0.66, { y: 0.0, color: '#fffbe4', r: 0.03, finish: 'glow' });
    b.shape(starShape(5, 0.42, 0.2), 0.14, { y: -0.32, z: 0.36, color: '#ffbe3a', top: '#ffe98a', finish: 'gloss' });
    for (const s of [-1, 1]) {
      b.shape(starShape(5, 0.24, 0.11), 0.1, { x: s * 0.72, y: -0.3, z: 0.36, rz: s * 0.3, color: '#ffbe3a', top: '#ffe98a', finish: 'gloss' });
      b.sphere(0.05, { x: s * 0.42, y: -0.42, z: 0.36, color: '#ffffff', finish: 'glow' });
    }
  },

  /** the soft cloud that waits under him after a flight */
  puffy: (b) => {
    const r = mulberry32(12);
    b.box(3.2, 0.42, 1, { y: -0.24, color: '#f0e8ff', top: '#ffffff', r: 0.2, seg: 4, finish: 'fabric' });
    for (let i = 0; i < 9; i++) b.sphere(0.3 + r() * 0.13, { x: -1.42 + i * 0.355, y: -0.34 - r() * 0.12, z: 0.3 + r() * 0.12, color: '#d8ccf8', top: '#ffffff', finish: 'fabric' });
    for (let i = 0; i < 6; i++) b.sphere(0.24 + r() * 0.1, { x: -1.0 + i * 0.4, y: -0.62 - r() * 0.1, z: 0.1, color: '#c9bcf4', top: '#f4eeff', finish: 'fabric' });
    face(b, { y: -0.3, z: 0.76, s: 0.62, gap: 0.2, mood: 'happy', white: false });
  },

  /** one wing of a flying step */
  wing: (b) => {
    for (const [i, len, w] of [
      [0, 1.0, 0.26],
      [1, 0.86, 0.23],
      [2, 0.64, 0.19],
    ] as const)
      b.capsule(w, len, { x: 0.52 - i * 0.05, y: 0.42 - i * 0.42, z: -i * 0.06, rz: -1.05 - i * 0.22, sz: 0.42, color: '#dfe6ff', top: '#ffffff', finish: 'satin' });
    b.sphere(0.3, { x: 0.02, y: 0.02, sz: 0.6, color: '#ffffff', finish: 'satin' });
  },
  /** a balloon that keeps a step in the air */
  lifter: (b) => {
    balloon(b, 0, 0.3, 0, 1, '#ff6f9f', '#ffb3cc');
    b.tube([V(0, -0.5, 0), V(0.08, -1, 0), V(-0.05, -1.6, 0)], 0.035, { color: '#fff6ea' });
  },

  spring0: (b) => spring(b, 0.42),
  spring1: (b) => spring(b, 1.5),
  tramp: (b) => {
    for (const s of [-1, 1]) for (const z of [-0.26, 0.26]) b.cyl(0.05, 0.05, 0.42, { x: s * 0.82, y: 0.16, z, rz: s * 0.18, color: '#8a94b8', top: '#e4e8f8', finish: 'metal' });
    b.torus(0.86, 0.11, { y: 0.44, rx: PI / 2, sy: 0.5, color: '#ff5f8f', top: '#ffa0c0', finish: 'gloss', seg: 44 });
    b.sphere(0.82, { y: 0.44, sy: 0.05, sz: 0.48, color: '#3a2f86', top: '#5b4cc0', finish: 'satin', seg: 30 });
    b.shape(starShape(5, 0.3, 0.14), 0.02, { y: 0.49, rx: -PI / 2, sy: 0.7, color: '#ffe07a', finish: 'glow' });
    for (let i = 0; i < 7; i++) b.sphere(0.055, { x: -0.75 + i * 0.25, y: 0.36 - (3 - Math.abs(i - 3)) * 0.012, z: 0.42 - Math.abs(i - 3) * 0.05, color: '#fff2b0', finish: 'glow' });
  },

  /* ---------------- presents in the sky ---------------- */
  balloon: (b) => {
    balloon(b, -0.42, 0.4, -0.1, 0.86, '#ff6f8f', '#ffb0c4');
    balloon(b, 0.42, 0.42, -0.1, 0.86, '#5cb0ff', '#b4dcff');
    balloon(b, 0, 0.56, 0.3, 0.9, '#ffcf3d', '#fff0a8');
    for (const x of [-0.42, 0, 0.42]) b.tube([V(x, -0.2, 0), V(x * 0.5, -0.7, 0), V(0, -1.1, 0)], 0.03, { color: '#fff6ea' });
    b.sphere(0.13, { y: -1.12, color: '#ff8fbd', finish: 'gloss' });
  },
  rocket: (b) => {
    fishRocket(b, 0, 1);
    b.cone(0.22, 0.44, { y: -1.12, rz: PI, color: '#ff9a3c', top: '#ffe45c', finish: 'glow' });
  },
  shield: (b) => {
    b.sphere(0.72, { color: '#7fc4ff', top: '#d8f0ff', finish: 'gloss', seg: 32 });
    b.shape(heartShape(0.42), 0.12, { y: 0.02, z: 0.68, color: '#ffffff', finish: 'gloss' });
    b.sphere(0.96, { color: '#e4f6ff', finish: 'glass', seg: 32 });
    b.sphere(0.13, { x: -0.46, y: 0.56, z: 0.66, sx: 1.6, rz: 0.7, sy: 0.6, color: '#ffffff', finish: 'glow' });
  },
  magnet: (b) => {
    b.torus(0.56, 0.24, { y: 0.02, arc: PI, rz: PI, color: '#ff4f6d', top: '#ff8f9f', finish: 'gloss', seg: 36 });
    for (const s of [-1, 1]) {
      b.cyl(0.24, 0.24, 0.34, { x: s * 0.56, y: 0.18, color: '#ff4f6d', finish: 'gloss' });
      b.cyl(0.245, 0.245, 0.3, { x: s * 0.56, y: 0.5, color: '#e8ecf8', finish: 'metal' });
      b.shape(starShape(5, 0.2, 0.09), 0.06, { x: s * 0.56, y: 0.92, z: 0.1, rz: s * 0.3, color: '#ffd45c', finish: 'gloss' });
    }
  },
  /** bunny slippers with a spring under them */
  shoes: (b) => {
    for (const s of [-1, 1]) {
      const x = s * 0.56;
      for (let i = 0; i < 4; i++) b.torus(0.3, 0.06, { x, y: -0.95 + i * 0.14, rx: PI / 2 + 0.14, color: '#aab4d8', top: '#f0f4ff', finish: 'metal' });
      b.sphere(0.5, { x, y: -0.12, z: 0.06, sy: 0.7, sz: 1.1, color: '#ffa9cc', top: '#ffd9ea', finish: 'fabric' });
      for (const k of [-1, 1]) {
        b.capsule(0.11, 0.42, { x: x + k * 0.17, y: 0.5, rz: -k * 0.16, color: '#ffb9d6', top: '#ffe4f0', finish: 'fabric' });
        b.sphere(0.055, { x: x + k * 0.15, y: 0.0, z: 0.58, color: '#3a2348', finish: 'gloss' });
      }
      b.sphere(0.05, { x, y: -0.1, z: 0.62, color: '#ff6f9f', finish: 'gloss' });
    }
  },
  cloud: (b) => {
    for (const [x, y, s] of [
      [-0.7, -0.15, 0.42],
      [0.7, -0.15, 0.42],
      [-0.3, 0.2, 0.5],
      [0.36, 0.26, 0.46],
      [0, -0.22, 0.6],
    ])
      b.sphere(s, { x, y, sz: 0.8, color: '#cfe4ff', top: '#ffffff', finish: 'fabric', seg: 26 });
    face(b, { y: 0.0, z: 0.5, s: 0.85, gap: 0.26, mood: 'happy' });
  },
  fish: (b) => {
    b.sphere(0.72, { x: 0.12, sx: 1.18, sy: 0.82, sz: 0.55, color: '#ff9a1c', top: '#ffe04a', finish: 'gloss', seg: 32 });
    const tail = new THREE.Shape();
    tail.moveTo(0, 0);
    tail.quadraticCurveTo(-0.5, 0.6, -0.68, 0.56);
    tail.quadraticCurveTo(-0.46, 0, -0.68, -0.56);
    tail.quadraticCurveTo(-0.5, -0.6, 0, 0);
    b.shape(tail, 0.12, { x: -0.58, color: '#ff8a1c', top: '#ffd45c', finish: 'gloss' });
    b.shape(tail, 0.1, { x: 0.05, y: 0.42, rz: -PI / 2, sx: 0.5, sy: 0.5, color: '#ff8a1c', top: '#ffd45c', finish: 'gloss' });
    b.sphere(0.17, { x: 0.52, y: 0.14, z: 0.32, sz: 0.5, color: '#ffffff', finish: 'gloss' });
    b.sphere(0.1, { x: 0.55, y: 0.14, z: 0.4, sz: 0.5, color: '#2a1a3c', finish: 'gloss' });
    b.sphere(0.034, { x: 0.52, y: 0.19, z: 0.46, color: '#ffffff', finish: 'glow' });
    for (let i = 0; i < 5; i++) b.torus(0.13, 0.025, { x: -0.26 + (i % 3) * 0.2, y: 0.14 - Math.floor(i / 3) * 0.24, z: 0.38, arc: PI, rz: PI / 2, color: '#ffc02e', finish: 'gloss' });
    b.sphere(0.09, { x: 0.36, y: -0.1, z: 0.38, sz: 0.3, color: '#ff8f8f' });
    for (const [x, y] of [
      [1.0, 0.6],
      [-0.9, 0.78],
      [0.5, -0.86],
    ])
      b.shape(starShape(4, 0.16, 0.04), 0.03, { x, y, z: 0.3, color: '#fffbe0', finish: 'glow' });
  },

  /* ---------------- what he wears on a flight ---------------- */
  bunch: (b) => {
    const all: [number, number, number, number, string, string][] = [
      [-0.68, 0.5, -0.2, 0.92, '#ff6f8f', '#ffb0c4'],
      [0.7, 0.55, -0.2, 0.92, '#5cb0ff', '#b4dcff'],
      [-0.28, 0.98, -0.1, 0.95, '#a98bff', '#dccfff'],
      [0.34, 0.92, 0.1, 0.95, '#6fdc9a', '#c4f8d4'],
      [0, 0.38, 0.4, 1, '#ffcf3d', '#fff0a8'],
    ];
    for (const [x, y, z, s, c, t] of all) {
      balloon(b, x, y, z, s, c, t);
      b.tube([V(x, y - 0.8 * s, z), V(x * 0.4, -0.9, z * 0.4), V(0, -2, 0)], 0.022, { color: '#fff6ea' });
    }
  },
  jet: (b) => {
    fishRocket(b, -1.02, 0.95);
    fishRocket(b, 1.02, 0.95);
    b.box(1.5, 0.18, 0.2, { y: 0.05, z: -0.1, color: '#8a5ad6', r: 0.08 });
  },

  /* ---------------- clouds to fly past ---------------- */
  cloudA: (b) => {
    for (const [x, y, z, s] of [
      [-1.1, -0.25, 0, 0.44],
      [-0.55, 0.1, -0.1, 0.62],
      [0.18, 0.28, -0.1, 0.68],
      [0.8, 0.02, 0, 0.56],
      [1.24, -0.3, 0, 0.36],
      [-0.4, -0.36, 0.2, 0.42],
      [0.36, -0.34, 0.24, 0.46],
    ])
      b.sphere(s, { x, y, z, sy: 0.9, color: '#d3c6f4', top: '#ffffff', finish: 'fabric', seg: 30 });
  },
  cloudB: (b) => {
    for (const [x, y, z, s] of [
      [-0.8, -0.22, 0, 0.4],
      [-0.22, 0.16, -0.1, 0.6],
      [0.42, 0.0, 0, 0.52],
      [0.88, -0.28, 0, 0.34],
      [0.04, -0.34, 0.2, 0.42],
    ])
      b.sphere(s, { x, y, z, sy: 0.9, color: '#d3c6f4', top: '#ffffff', finish: 'fabric', seg: 30 });
  },

  twinkle: (b) => {
    b.shape(roundStar(0.95, 0.52), 0.24, { color: '#ffb52e', top: '#fff08a', finish: 'gloss', bevel: 0.14 });
    b.sphere(0.13, { x: -0.26, y: 0.3, z: 0.3, sx: 1.5, rz: 0.7, sy: 0.7, color: '#ffffff', finish: 'glow' });
  },
  bigstar: (b) => {
    b.shape(roundStar(0.98, 0.56), 0.34, { color: '#ffa81c', top: '#fff29a', finish: 'gloss', bevel: 0.17 });
    face(b, { y: 0.02, z: 0.4, s: 0.78, gap: 0.24, mood: 'happy', cheek: '#ff8f7f' });
  },
  bat0: FOES.bat0,
  bat1: FOES.bat1,
  ghost: FOES.ghost,
  ufo: FOES.ufo,
};

/** a star without a single sharp corner */
function roundStar(R: number, r: number) {
  const s = new THREE.Shape();
  const n = 60;
  for (let i = 0; i <= n; i++) {
    const a = PI / 2 + (i / n) * PI * 2;
    const k = (Math.cos((i / n) * PI * 10) + 1) / 2;
    const q = r + (R - r) * Math.pow(k, 1.25);
    if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    else s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  return s;
}
/** a toadstool on a spring: `h` is how far it is stretched */
function spring(b: ModelBuilder, h: number) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60) * PI * 8;
    pts.push(V(Math.cos(a) * 0.42, 0.06 + (i / 60) * h, Math.sin(a) * 0.42));
  }
  b.tube(pts, 0.085, { color: '#8f9ac8', top: '#f4f6ff', finish: 'metal', seg: 200 });
  b.cyl(0.62, 0.7, 0.13, { y: 0.02, color: '#fff3df', top: '#ffffff', finish: 'satin' });
  b.sphere(1.15, { y: h + 0.02, sy: 0.55, theta: [0, PI / 2], color: '#e8304f', top: '#ff8f9a', finish: 'gloss', seg: 34 });
  b.cyl(1.12, 0.5, 0.12, { y: h - 0.03, color: '#fff0dc', seg: 34 });
  for (const [x, y, z, s] of [
    [0, 0.5, 0.62, 0.17],
    [-0.62, 0.32, 0.66, 0.14],
    [0.66, 0.34, 0.6, 0.15],
    [0.3, 0.6, 0.1, 0.12],
    [-0.36, 0.58, 0.2, 0.13],
  ])
    b.sphere(s, { x, y: h + y, z, sz: 0.55, color: '#ffffff', finish: 'satin' });
}
