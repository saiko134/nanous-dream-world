/**
 * Fridge Dreams — what the shops in the high street sell, part one: the toy
 * shop and the boutique. Same rules as models.ts: one cell = 1 unit, standing on
 * y = 0, front towards +z, and whatever others may stand on is flat and exactly
 * as high as its cells.
 */
import { heartShape, roundRectShape, starShape } from '../../three/builder';
import { tint } from '../dreamrooms/items/kit';
import type { ShopGoodId } from './goods';
import { INK, STEEL, fold, on } from './homeModels';
import { GOLD, LEAF, PINK, RED, W, disc, icon, leafShape, pawIcon, v3, type B } from './parts';

export const SHOP_COLORS: Record<ShopGoodId, string[]> = {
  cube: ['#ffffff'],
  block: ['#ef5a5a', '#4fa8e8', '#ffc22e', '#5fbf72'],
  ball: ['#ef4a5e', '#3f9be8', '#ffb52e'],
  spinTop: ['#ff7fa8', '#5fb8e8'],
  octopus: ['#b48af0', '#ff9fb8', '#6fd0c0'],
  robot: ['#6fb8e8', '#ff8f7a', '#a6d86a'],
  jackBox: ['#8f6fe8', '#ef5a6a'],
  stackRings: ['#ffc22e'],
  bunny: ['#f7e9da', '#ffc4d4', '#c8d4f0'],
  rocket: ['#ef4a5e', '#3f8fe8'],
  giraffe: ['#ffcf5c'],
  toyCar: ['#ef4a4a', '#3f9be8', '#ffc22e'],
  crayons: ['#ffd23a', '#7fc8f0'],
  drum: ['#ef4a5e', '#3f7fd8'],
  train: ['#4fae6a', '#e8504a'],
  xylophone: ['#e0a860'],
  dino: ['#6fcf7a', '#5fc0e0', '#ffa04f'],
  dollhouse: ['#ffb8d0', '#a6dcf0'],
  toyChest: ['#5fb8d8', '#ff9f7a'],
  blockTower: ['#ef5a5a', '#5fbf72'],
  blockSteps: ['#ffc22e', '#b48af0'],
  toyCastle: ['#a8b8d8', '#f0c8a0'],
  truck: ['#ffb52e', '#5fb86a'],

  shades: ['#ff7fa8', '#3a3148', '#5fc0c8'],
  ringBox: ['#5fb8c0', '#c9405f', '#5a4a9a'],
  socks: ['#ff8fa8', '#6fb8e0', '#ffd05c'],
  beanie: ['#ef5a6a', '#4f9fc8', '#f0b03e'],
  bust: ['#3a3f5e', '#e8a8b8'],
  shopBag: ['#ff8fb4', '#6fc8d8', '#ffd05c', '#a98ae8'],
  umbrella: ['#ef4a5e', '#4fa8e0', '#ffc22e'],
  shoeBox: ['#ff9f7a', '#6fb8e0', '#a98ae0', '#7fc88a'],
  sneakers: ['#ff6f8f', '#4fa8e8', '#ffb52e'],
  heels: ['#e8354a', '#8f5fd8', '#f0a8c0'],
  sweater: ['#ff9f9a', '#7fb8d8', '#f0c86a', '#a6cf9a'],
  jeans: ['#4f7fb8', '#3a4f7f'],
  sunHat: ['#f0d08a', '#ffe8c0', '#e8b87a'],
  tieBox: ['#3a3f5e', '#7a3f4a'],
  handbag: ['#e8504a', '#c98a4a', '#ff9fc0', '#5fb0a8'],
  hatBox: ['#ffb8cc', '#8fc8e8', '#f0d08a'],
  boots: ['#b8733f', '#3a3148', '#ff8fae'],
  mannequin: ['#ff7fa8', '#6fb8e8', '#ffc85c'],
  suitcase: ['#5fb8c0', '#e8735a', '#7f6fd0'],
  shoeStairs: ['#ff9fb8', '#8fc8a8'],
  hatTower: ['#ffc8d8', '#a6d0f0'],
  jewelChest: ['#c96f8f', '#5f8fb8'],
};

type Make = (b: B, c: string, d: number, v: number) => void;
const PI = Math.PI;
const CANDY = ['#ef5a5a', '#ffc22e', '#4fa8e8', '#5fbf72', '#b48af0', '#ff8f4f'];

/** a wooden toy block standing on y, with a picture on it */
function toyBlock(b: B, x: number, y: number, s: number, h: number, d: number, c: string, k: number) {
  on(b, s, h, d, x, y, c, { r: 0.05, finish: 'satin' });
  on(b, s * 0.78, h * 0.78, 0.02, x, y + h * 0.11, '#fff4dc', { z: d / 2 + 0.002, r: 0.02 });
  const p = [heartShape(0.42 * h), starShape(0.24 * h, 0.11 * h), leafShape(0.52 * h), disc(0.2 * h)][k % 4];
  icon(b, p, x, y + h / 2, d / 2 + 0.02, c);
}
/** a wheel facing the front */
function wheel(b: B, x: number, y: number, z: number, r: number, c = INK, hub = W) {
  b.cyl(r, r, 0.12, { x, y, z, rx: PI / 2, color: c, finish: 'satin', seg: 20 });
  b.cyl(r * 0.5, r * 0.5, 0.14, { x, y, z, rx: PI / 2, color: hub, finish: 'gloss', seg: 14 });
}
/** a friendly pair of eyes and a smile */
export function smile(b: B, x: number, y: number, z: number, k = 1, c = INK) {
  for (const s of [-1, 1]) b.sphere(0.035 * k, { x: x + s * 0.1 * k, y, z, sz: 0.5, color: c, finish: 'gloss', seg: 8 });
  b.torus(0.05 * k, 0.012 * k, { x, y: y - 0.05 * k, z, arc: PI, rz: PI, color: c, seg: 10 });
}
/** a round hat box standing on y */
function drumBox(b: B, x: number, y: number, r: number, h: number, c: string, stripe: string, bow = 0) {
  b.cyl(r * 0.96, r * 0.96, h - 0.2, { x, y: y + (h - 0.2) / 2, color: c, finish: 'satin', seg: 32 });
  const n = Math.round(r * 18);
  for (let i = 0; i < n; i++) {
    const a = ((i - (n - 1) / 2) / n) * PI * 1.1;
    b.box(0.05, h - 0.2, 0.02, { x: x + Math.sin(a) * r * 0.965, y: y + (h - 0.2) / 2, z: Math.cos(a) * r * 0.965, ry: a, color: stripe, r: 0 });
  }
  b.cyl(r, r, 0.24, { x, y: y + h - 0.12, color: tint(c, 0.1), finish: 'satin', seg: 34 });
  b.cyl(r * 1.004, r * 1.004, 0.05, { x, y: y + h - 0.21, color: stripe, finish: 'satin', seg: 34 });
  if (bow) {
    for (const s of [-1, 1]) b.sphere(0.16 * bow, { x: x + s * 0.17 * bow, y: y + h - 0.16, z: r + 0.02, sx: 1.2, sy: 0.75, sz: 0.45, rz: s * 0.3, color: stripe, finish: 'gloss', seg: 12 });
    b.sphere(0.08 * bow, { x, y: y + h - 0.17, z: r + 0.07, color: tint(stripe, -0.05), finish: 'gloss', seg: 9 });
  }
}
/** a shoe box lying on y with a little shoe on the label */
function shoes(b: B, w: number, h: number, d: number, x: number, y: number, c: string, k = 0) {
  on(b, w - 0.05, h * 0.74, d * 0.95, x, y, tint(c, 0.1), { r: 0.02, finish: 'satin' });
  on(b, w, h * 0.32, d, x, y + h * 0.68 - 0.008, c, { r: 0.025, finish: 'satin' });
  const z = d * 0.475 + 0.005;
  on(b, 0.62, h * 0.46, 0.02, x - w * 0.18, y + h * 0.13, W, { z, r: 0.02 });
  // the shoe on the label
  on(b, 0.4, h * 0.1, 0.02, x - w * 0.18, y + h * 0.24, tint(c, -0.12), { z: z + 0.012, r: 0.015 });
  b.sphere(0.1 * h * 1.4, { x: x - w * 0.18 + 0.1, y: y + h * 0.36, z: z + 0.012, sx: 1.2, sy: 0.7, sz: 0.1, color: c, seg: 10 });
  on(b, 0.13, h * 0.2, 0.02, x - w * 0.18 - 0.12, y + h * 0.3, c, { z: z + 0.012, r: 0.02 });
  icon(b, k % 2 ? starShape(0.12, 0.055) : heartShape(0.2), x + w * 0.27, y + h * 0.36, z, tint(c, -0.08), { d: 0.015 });
}

export const SHOP_MODELS: Record<ShopGoodId, Make> = {
  /* ================= toys ================= */
  cube(b) {
    on(b, 0.92, 0.975, 0.86, 0, 0, INK, { r: 0.05, finish: 'gloss' });
    const cs = ['#ef4a5e', '#ffd23a', '#3f9be8', '#4fbf6a', '#ff8f3e', '#ffffff'];
    const pick = [0, 1, 4, 2, 0, 3, 5, 4, 1];
    for (let i = 0; i < 9; i++) {
      const x = ((i % 3) - 1) * 0.29;
      const y = 0.4875 + (Math.floor(i / 3) - 1) * 0.305;
      b.box(0.25, 0.265, 0.03, { x, y, z: 0.435, color: cs[pick[i]], r: 0.03, finish: 'gloss' });
      b.box(0.03, 0.265, 0.24, { x: 0.465, y, z: x, color: cs[pick[(i * 2 + 1) % 9]], r: 0.03, finish: 'gloss' });
      b.box(0.25, 0.012, 0.24, { x, y: 0.978, z: (Math.floor(i / 3) - 1) * 0.28, color: cs[pick[(i * 4 + 2) % 9]], r: 0.004, finish: 'gloss' });
    }
  },
  block(b, c, _d, v) {
    toyBlock(b, 0, 0, 0.94, 0.98, 0.86, c, v);
  },
  ball(b, c) {
    b.sphere(0.45, { y: 0.45, color: c, finish: 'gloss', seg: 26 });
    b.lathe(
      [
        [0.452, 0.36],
        [0.455, 0.45],
        [0.452, 0.54],
      ],
      { color: W, finish: 'gloss', seg: 28 },
    );
    b.shape(starShape(0.2, 0.09), 0.05, { y: 0.62, z: 0.405, rx: -0.4, color: '#ffe27a', finish: 'gloss', bevel: 0.02 });
    for (const s of [-1, 1]) b.sphere(0.07, { x: s * 0.26, y: 0.2, z: 0.28, sz: 0.4, color: W, finish: 'gloss', seg: 9 });
  },
  spinTop(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.05, 0.02],
        [0.12, 0.14],
        [0.42, 0.42],
        [0.45, 0.5],
        [0.38, 0.62],
        [0.12, 0.72],
        [0, 0.72],
      ],
      { color: c, top: tint(c, 0.1), finish: 'gloss', seg: 30 },
    );
    for (const [r, y, k] of [
      [0.452, 0.49, '#ffe27a'],
      [0.29, 0.29, W],
      [0.32, 0.65, '#7fe0c0'],
    ] as const)
      b.torus(r, 0.022, { y, rx: PI / 2, color: k, finish: 'gloss', seg: 30 });
    b.cyl(0.05, 0.06, 0.18, { y: 0.79, color: '#e0b078', finish: 'satin', seg: 12 });
    b.sphere(0.09, { y: 0.89, color: RED, finish: 'gloss', seg: 12 });
  },
  octopus(b, c) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2 + 0.2;
      b.sphere(0.12, { x: Math.sin(a) * 0.32, y: 0.11, z: Math.cos(a) * 0.3, sy: 0.85, color: i % 2 ? c : tint(c, 0.08), finish: 'fabric', seg: 11 });
    }
    b.sphere(0.38, { y: 0.5, sy: 0.98, color: c, top: tint(c, 0.08), finish: 'fabric', seg: 22 });
    smile(b, 0, 0.5, 0.375, 1.25);
    for (const s of [-1, 1]) b.sphere(0.055, { x: s * 0.23, y: 0.42, z: 0.32, sz: 0.4, color: PINK, seg: 8 });
    for (const [x, y] of [
      [-0.14, 0.76],
      [0.1, 0.8],
      [0.22, 0.68],
    ])
      b.sphere(0.045, { x, y, z: 0.22, sz: 0.5, color: tint(c, 0.16), finish: 'fabric', seg: 8 });
  },
  robot(b, c) {
    for (const s of [-1, 1]) {
      on(b, 0.26, 0.16, 0.42, s * 0.2, 0, INK, { r: 0.05, finish: 'satin' });
      b.cyl(0.08, 0.08, 0.24, { x: s * 0.2, y: 0.26, color: STEEL, finish: 'metal', seg: 12 });
      b.capsule(0.07, 0.34, { x: s * 0.41, y: 0.68, rz: s * 0.12, color: STEEL, finish: 'metal' });
      b.sphere(0.09, { x: s * 0.42, y: 0.44, color: RED, finish: 'gloss', seg: 10 });
    }
    on(b, 0.68, 0.68, 0.5, 0, 0.36, c, { r: 0.09, seg: 3, finish: 'gloss' });
    on(b, 0.44, 0.32, 0.03, 0, 0.58, '#fff4dc', { z: 0.25, r: 0.03 });
    for (let i = 0; i < 3; i++) b.sphere(0.05, { x: -0.13 + i * 0.13, y: 0.81, z: 0.27, sz: 0.5, color: CANDY[i], finish: 'gloss', seg: 9 });
    b.box(0.32, 0.05, 0.02, { y: 0.67, z: 0.27, color: LEAF, r: 0.01 });
    b.cyl(0.12, 0.12, 0.1, { y: 1.08, color: STEEL, finish: 'metal', seg: 14 });
    on(b, 0.62, 0.5, 0.46, 0, 1.12, tint(c, 0.06), { r: 0.12, seg: 3, finish: 'gloss' });
    b.shape(roundRectShape(0.46, 0.28, 0.1), 0.03, { y: 1.37, z: 0.23, color: INK, bevel: 0.01, finish: 'gloss' });
    for (const s of [-1, 1]) {
      b.sphere(0.065, { x: s * 0.11, y: 1.39, z: 0.27, sz: 0.4, color: '#7fffe0', finish: 'glow', seg: 10 });
      b.cyl(0.07, 0.07, 0.08, { x: s * 0.33, y: 1.38, rz: PI / 2, color: RED, finish: 'gloss', seg: 12 });
    }
    b.cyl(0.02, 0.02, 0.18, { y: 1.7, color: STEEL, finish: 'metal', seg: 6 });
    b.sphere(0.06, { y: 1.82, color: '#ffe27a', finish: 'glow', seg: 9 });
  },
  jackBox(b, c) {
    on(b, 0.88, 0.88, 0.84, 0, 0, c, { r: 0.05, finish: 'satin' });
    for (const [x, y] of [
      [-1, 0.03],
      [1, 0.03],
      [-1, 0.79],
      [1, 0.79],
    ])
      b.sphere(0.055, { x: x * 0.4, y: y + 0.02, z: 0.41, color: GOLD, finish: 'metal', seg: 8 });
    b.shape(starShape(0.28, 0.13), 0.03, { y: 0.44, z: 0.43, color: '#ffe27a', bevel: 0.012, finish: 'gloss' });
    b.box(0.86, 0.06, 0.8, { y: 1.16, z: -0.5, rx: -1.25, color: tint(c, 0.1), r: 0.02, finish: 'satin' });
    for (let i = 0; i < 4; i++) b.torus(0.17, 0.03, { y: 0.93 + i * 0.09, rx: PI / 2 + 0.1, color: i % 2 ? '#ffe27a' : RED, finish: 'gloss', seg: 18 });
    b.sphere(0.25, { y: 1.42, color: '#ffe0c8', finish: 'satin', seg: 18 });
    smile(b, 0, 1.46, 0.245, 0.95);
    b.sphere(0.05, { y: 1.41, z: 0.26, color: RED, finish: 'gloss', seg: 9 });
    for (const s of [-1, 1]) {
      b.cone(0.14, 0.38, { x: s * 0.2, y: 1.72, rz: -s * 0.7, color: s > 0 ? '#ffd23a' : '#5fc0f0', finish: 'satin', seg: 12 });
      b.sphere(0.055, { x: s * 0.33, y: 1.86, color: GOLD, finish: 'metal', seg: 8 });
      b.sphere(0.1, { x: s * 0.13, y: 1.2, z: 0.12, sy: 0.6, color: s > 0 ? '#5fc0f0' : '#ffd23a', finish: 'satin', seg: 9 });
    }
    b.torus(0.08, 0.025, { x: 0.47, y: 0.5, ry: PI / 2, color: STEEL, finish: 'metal', seg: 12 });
  },
  stackRings(b, c) {
    b.sphere(0.42, { y: 0.02, sy: 0.4, theta: [0, PI / 2], color: c, finish: 'gloss', seg: 24 });
    b.cyl(0.07, 0.09, 1.5, { y: 0.85, color: '#e8bf8a', finish: 'satin', seg: 12 });
    CANDY.slice(0, 5).forEach((k, i) => b.torus(0.31 - i * 0.042, 0.13 - i * 0.008, { y: 0.27 + i * 0.245, rx: PI / 2, color: k, finish: 'gloss', seg: 28 }));
    b.sphere(0.19, { y: 1.62, color: '#ff8fae', finish: 'gloss', seg: 16 });
    smile(b, 0, 1.64, 0.185, 0.75);
  },
  bunny(b, c) {
    const l = tint(c, 0.08);
    b.sphere(0.35, { y: 0.36, sy: 1, color: c, finish: 'fabric', seg: 18 });
    b.sphere(0.22, { y: 0.34, z: 0.19, sz: 0.7, color: l, finish: 'fabric', seg: 14 });
    b.sphere(0.32, { y: 0.93, z: 0.03, sx: 1.08, sy: 0.95, color: c, finish: 'fabric', seg: 20 });
    for (const s of [-1, 1]) {
      b.capsule(0.095, 0.42, { x: s * 0.14, y: 1.45, z: -0.03, rz: -s * 0.12, sz: 0.6, color: c, finish: 'fabric' });
      b.capsule(0.05, 0.34, { x: s * 0.14, y: 1.44, z: 0.03, rz: -s * 0.12, sz: 0.5, color: '#ffb0c4', finish: 'fabric' });
      b.sphere(0.13, { x: s * 0.21, y: 0.12, z: 0.27, sy: 0.75, sz: 1.2, color: c, finish: 'fabric', seg: 11 });
      b.capsule(0.08, 0.16, { x: s * 0.31, y: 0.5, z: 0.16, rz: s * 0.6, color: c, finish: 'fabric' });
      b.sphere(0.04, { x: s * 0.12, y: 0.98, z: 0.32, color: INK, finish: 'gloss', seg: 8 });
      b.sphere(0.05, { x: s * 0.21, y: 0.88, z: 0.27, sz: 0.4, color: PINK, seg: 8 });
    }
    b.sphere(0.035, { y: 0.92, z: 0.345, sx: 1.3, color: PINK, seg: 7 });
    for (const s of [-1, 1]) b.sphere(0.1, { x: s * 0.11, y: 0.66, z: 0.27, sx: 1.2, sy: 0.75, sz: 0.4, rz: s * 0.3, color: '#5fb8e8', finish: 'satin', seg: 9 });
  },
  rocket(b, c) {
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + PI / 4;
      b.box(0.08, 0.62, 0.26, { x: Math.sin(a) * 0.3, y: 0.36, z: Math.cos(a) * 0.3, ry: a, rx: 0, color: c, r: 0.03, finish: 'gloss' });
      b.sphere(0.07, { x: Math.sin(a) * 0.36, y: 0.06, z: Math.cos(a) * 0.36, color: GOLD, finish: 'metal', seg: 8 });
    }
    b.cyl(0.18, 0.24, 0.2, { y: 0.2, color: STEEL, finish: 'metal', seg: 18 });
    b.lathe(
      [
        [0, 0.3],
        [0.27, 0.3],
        [0.37, 0.8],
        [0.36, 1.5],
        [0.26, 2.1],
        [0, 2.1],
      ],
      { color: '#f6f8ff', finish: 'gloss', seg: 28 },
    );
    b.lathe(
      [
        [0.262, 2.08],
        [0.17, 2.45],
        [0.06, 2.72],
        [0, 2.76],
      ],
      { color: c, finish: 'gloss', seg: 26 },
    );
    b.sphere(0.06, { y: 2.8, color: GOLD, finish: 'metal', seg: 9 });
    for (const y of [0.62, 1.86])
      b.lathe(
        [
          [y < 1 ? 0.335 : 0.312, y],
          [y < 1 ? 0.35 : 0.298, y + 0.08],
        ],
        { color: c, finish: 'gloss', seg: 28 },
      );
    b.torus(0.17, 0.04, { y: 1.42, z: 0.34, color: GOLD, finish: 'metal', seg: 22 });
    b.sphere(0.16, { y: 1.42, z: 0.34, sz: 0.3, color: '#8fdcff', finish: 'gloss', seg: 16 });
    b.sphere(0.075, { y: 1.4, z: 0.37, sz: 0.4, color: INK, seg: 10 });
    for (const s of [-1, 1]) b.cone(0.03, 0.06, { x: s * 0.045, y: 1.475, z: 0.38, color: INK, seg: 4 });
    b.shape(starShape(0.13, 0.06), 0.03, { y: 0.95, z: 0.37, color: c, bevel: 0.01 });
  },
  giraffe(b, c) {
    const o = '#d98a3a';
    for (const [x, z] of [
      [-0.2, 0.18],
      [0.2, 0.18],
      [-0.2, -0.18],
      [0.2, -0.18],
    ]) {
      b.capsule(0.09, 0.42, { x, y: 0.32, z, color: c, finish: 'fabric' });
      b.cyl(0.1, 0.11, 0.12, { x, y: 0.06, z, color: '#8a5332', finish: 'fabric', seg: 10 });
    }
    b.sphere(0.36, { y: 0.78, sy: 0.8, color: c, finish: 'fabric', seg: 18 });
    b.capsule(0.13, 1.1, { x: 0, y: 1.55, z: 0.1, color: c, top: tint(c, 0.06), finish: 'fabric' });
    b.sphere(0.24, { y: 2.3, z: 0.14, color: c, finish: 'fabric', seg: 16 });
    b.sphere(0.16, { y: 2.2, z: 0.32, sx: 1.15, sy: 0.8, color: '#fff0cf', finish: 'fabric', seg: 14 });
    for (const s of [-1, 1]) {
      b.capsule(0.03, 0.18, { x: s * 0.09, y: 2.6, z: 0.08, rz: -s * 0.15, color: c, finish: 'fabric' });
      b.sphere(0.055, { x: s * 0.11, y: 2.74, z: 0.08, color: '#8a5332', finish: 'fabric', seg: 8 });
      b.sphere(0.09, { x: s * 0.27, y: 2.38, z: 0.08, sy: 0.6, rz: s * 0.4, color: c, finish: 'fabric', seg: 9 });
      b.sphere(0.036, { x: s * 0.12, y: 2.36, z: 0.35, color: INK, finish: 'gloss', seg: 8 });
      b.sphere(0.018, { x: s * 0.05, y: 2.24, z: 0.47, color: '#8a5332', seg: 6 });
    }
    for (const [x, y, z, r] of [
      [-0.16, 0.86, 0.29, 0.1],
      [0.15, 0.72, 0.31, 0.09],
      [0.02, 0.98, 0.22, 0.08],
      [-0.06, 1.3, 0.215, 0.065],
      [0.06, 1.55, 0.215, 0.06],
      [-0.05, 1.8, 0.215, 0.055],
      [0.06, 2.0, 0.2, 0.05],
    ])
      b.sphere(r, { x, y, z, sz: 0.3, color: o, finish: 'fabric', seg: 8 });
    for (const s of [-1, 1]) b.sphere(0.12, { x: s * 0.13, y: 1.16, z: 0.24, sx: 1.2, sy: 0.75, sz: 0.4, rz: s * 0.3, color: RED, finish: 'satin', seg: 10 });
  },
  toyCar(b, c, _d, v) {
    on(b, 1.84, 0.4, 0.84, 0, 0.16, c, { r: 0.16, seg: 4, finish: 'gloss' });
    on(b, 1.02, 0.42, 0.72, -0.06, 0.48, tint(c, 0.05), { r: 0.17, seg: 4, finish: 'gloss' });
    for (const x of [-0.3, 0.18]) b.shape(roundRectShape(0.38, 0.24, 0.08), 0.03, { x, y: 0.68, z: 0.36, color: '#cff0ff', bevel: 0.01, finish: 'gloss' });
    for (const x of [-0.56, 0.56]) wheel(b, x, 0.2, 0.4, 0.2, INK, STEEL);
    for (const x of [-0.56, 0.56]) wheel(b, x, 0.2, -0.4, 0.2, INK, STEEL);
    b.sphere(0.07, { x: 0.9, y: 0.4, z: 0.26, color: '#fff2a8', finish: 'glow', seg: 9 });
    b.sphere(0.055, { x: -0.91, y: 0.4, z: 0.28, color: RED, finish: 'glow', seg: 8 });
    on(b, 1.5, 0.06, 0.02, 0, 0.33, W, { z: 0.425, r: 0.01, finish: 'gloss' });
    if (v === 0) b.cyl(0.13, 0.13, 0.015, { x: 0, y: 0.42, z: 0.43, rx: PI / 2, color: W, seg: 18 });
    if (v === 2) {
      on(b, 0.34, 0.07, 0.2, -0.06, 0.89, INK, { r: 0.02 });
      for (let i = 0; i < 5; i++) on(b, 0.09, 0.07, 0.015, -0.5 + i * 0.25, 0.41, i % 2 ? INK : W, { z: 0.43, r: 0 });
    }
  },
  crayons(b, c, d) {
    on(b, 1.92, 0.975, d * 0.9, 0, 0, c, { r: 0.03, finish: 'satin' });
    on(b, 1.93, 0.1, d * 0.91, 0, 0.8, tint(c, -0.12), { r: 0.02, finish: 'satin' });
    const z = d * 0.45;
    on(b, 1.6, 0.6, 0.02, 0, 0.12, '#fffaf0', { z: z + 0.002, r: 0.03 });
    CANDY.forEach((k, i) => {
      const x = -0.62 + i * 0.25;
      on(b, 0.17, 0.32, 0.06, x, 0.18, k, { z: z + 0.03, r: 0.03, finish: 'satin' });
      b.cone(0.075, 0.14, { x, y: 0.57, z: z + 0.03, sz: 0.5, color: tint(k, 0.05), seg: 10 });
      on(b, 0.17, 0.05, 0.065, x, 0.28, W, { z: z + 0.03, r: 0 });
    });
  },
  drum(b, c) {
    b.cyl(0.84, 0.84, 0.72, { y: 0.49, color: c, finish: 'gloss', seg: 36 });
    for (const y of [0.09, 0.88]) b.cyl(0.9, 0.9, 0.17, { y, color: GOLD, finish: 'metal', seg: 36 });
    b.cyl(0.84, 0.84, 0.03, { y: 0.965, color: '#fff8ea', finish: 'satin', seg: 36 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI * 2 + 0.26;
      const e = a + PI / 12;
      const p = v3(Math.sin(a) * 0.865, 0.2, Math.cos(a) * 0.865);
      const q = v3(Math.sin(e) * 0.865, 0.78, Math.cos(e) * 0.865);
      const m = v3(Math.sin(a - PI / 12) * 0.865, 0.78, Math.cos(a - PI / 12) * 0.865);
      b.tube([p, q], 0.02, { color: '#fff4dc', seg: 1 });
      b.tube([p, m], 0.02, { color: '#fff4dc', seg: 1 });
    }
  },
  train(b, c) {
    // an engine and a wagon on wheels
    on(b, 1.34, 0.12, 0.8, -0.76, 0.18, INK, { r: 0.03 });
    b.cyl(0.27, 0.27, 0.72, { x: -1.02, y: 0.55, rz: PI / 2, color: c, finish: 'gloss', seg: 22 });
    b.cyl(0.29, 0.29, 0.07, { x: -1.4, y: 0.55, rz: PI / 2, color: GOLD, finish: 'metal', seg: 22 });
    on(b, 0.56, 0.56, 0.74, -0.42, 0.3, tint(c, -0.04), { r: 0.05, finish: 'gloss' });
    on(b, 0.68, 0.08, 0.84, -0.42, 0.86, RED, { r: 0.03, finish: 'gloss' });
    b.shape(roundRectShape(0.3, 0.26, 0.06), 0.02, { x: -0.42, y: 0.66, z: 0.375, color: '#cff0ff', bevel: 0.006, finish: 'gloss' });
    b.cyl(0.1, 0.07, 0.18, { x: -1.16, y: 0.87, color: INK, finish: 'satin', seg: 14 });
    b.sphere(0.08, { x: -0.88, y: 0.82, color: GOLD, finish: 'metal', seg: 10 });
    on(b, 0.2, 0.06, 0.1, 0, 0.24, STEEL, { r: 0.02, finish: 'metal' });
    on(b, 1.3, 0.12, 0.8, 0.78, 0.18, INK, { r: 0.03 });
    on(b, 1.28, 0.36, 0.78, 0.78, 0.28, '#4fa8e8', { r: 0.04, finish: 'gloss' });
    CANDY.slice(0, 4).forEach((k, i) => on(b, 0.27, 0.27, 0.27, 0.34 + i * 0.29, 0.6, k, { z: i % 2 ? 0.12 : -0.05, ry: i * 0.4, r: 0.04, finish: 'satin' }));
    for (const x of [-1.16, -0.76, -0.4, 0.42, 1.14]) wheel(b, x, 0.16, 0.38, 0.16, INK, '#ffd23a');
    on(b, 1.0, 0.05, 0.02, 0.78, 0.44, W, { z: 0.395, r: 0.01 });
  },
  xylophone(b, c) {
    for (const s of [-1, 1]) b.box(2.76, 0.18, 0.13, { y: 0.24, z: s * 0.32, ry: s * 0.09, color: c, r: 0.04, finish: 'satin' });
    for (const x of [-1.2, 1.2]) on(b, 0.13, 0.16, 0.9, x, 0, tint(c, -0.1), { r: 0.04, finish: 'satin' });
    [...CANDY, '#ff8fc0', '#6fe0d0'].forEach((k, i) => {
      b.box(0.28, 0.09, 1.12 - i * 0.075, { x: -1.2 + i * 0.343, y: 0.39, color: k, r: 0.04, finish: 'gloss' });
      for (const s of [-1, 1]) b.sphere(0.03, { x: -1.2 + i * 0.343, y: 0.44, z: s * (0.4 - i * 0.025), color: W, seg: 6 });
    });
    for (const [z, r] of [
      [0.16, 0.12],
      [-0.12, -0.1],
    ]) {
      b.capsule(0.028, 1.5, { x: 0.1, y: 0.53, z, rz: PI / 2 + r * 0.4, ry: r, color: '#e8bf8a', finish: 'satin' });
      b.sphere(0.12, { x: -0.72, y: 0.58 + r * 0.3, z: z - r * 0.7, color: RED, finish: 'gloss', seg: 12 });
    }
  },
  dino(b, c) {
    const l = tint(c, 0.14);
    b.sphere(0.6, { x: 0.1, y: 0.68, sx: 1.05, sy: 0.95, sz: 0.85, color: c, top: tint(c, 0.05), finish: 'fabric', seg: 22 });
    b.sphere(0.44, { x: 0, y: 0.58, z: 0.24, sz: 0.75, color: l, finish: 'fabric', seg: 18 });
    b.capsule(0.24, 0.5, { x: -0.38, y: 1.18, rz: 0.35, color: c, finish: 'fabric' });
    b.sphere(0.36, { x: -0.5, y: 1.55, z: 0.05, sx: 1.12, sy: 0.9, color: c, finish: 'fabric', seg: 20 });
    b.sphere(0.2, { x: -0.68, y: 1.45, z: 0.2, sy: 0.75, color: l, finish: 'fabric', seg: 14 });
    b.tube([v3(0.55, 0.5, -0.1), v3(0.8, 0.28, -0.02), v3(0.94, 0.4, 0.1)], 0.13, { color: c, finish: 'fabric', seg: 10 });
    for (const [x, z] of [
      [-0.3, 0.38],
      [0.38, 0.4],
      [-0.3, -0.3],
      [0.4, -0.3],
    ])
      b.sphere(0.2, { x, y: 0.17, z, sy: 0.85, color: tint(c, -0.05), finish: 'fabric', seg: 13 });
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      b.cone(0.11, 0.22, { x: -0.36 + t * 1.12, y: 1.9 - t * 1.02 - Math.sin(t * PI) * 0.12, z: -0.04, rz: -0.35 - t * 0.7, color: '#ffb03e', finish: 'fabric', seg: 8 });
    }
    b.sphere(0.055, { x: -0.6, y: 1.65, z: 0.35, color: INK, finish: 'gloss', seg: 10 });
    b.sphere(0.017, { x: -0.62, y: 1.67, z: 0.4, color: W, seg: 5 });
    b.torus(0.07, 0.014, { x: -0.68, y: 1.45, z: 0.36, arc: PI, rz: PI, color: INK, seg: 10 });
    for (const [x, y] of [
      [0.36, 0.98],
      [0.5, 0.72],
      [0.2, 1.08],
    ])
      b.sphere(0.08, { x, y, z: 0.4, sz: 0.3, color: tint(c, -0.1), finish: 'fabric', seg: 8 });
  },
  dollhouse(b, c) {
    on(b, 1.84, 0.1, 1.6, 0, 0, '#8fd07a', { r: 0.03 });
    on(b, 1.7, 1.85, 1.3, 0, 0.08, c, { r: 0.03, finish: 'satin' });
    // a roof with tiles
    for (const s of [-1, 1]) b.box(1.36, 0.12, 1.56, { x: s * 0.49, y: 2.34, rz: -s * 0.74, color: '#e8604f', r: 0.03, finish: 'satin' });
    const g = new Array(5).fill(0);
    g.forEach((_, i) => on(b, 1.56 - i * 0.32, 0.19, 1.28, 0, 1.92 + i * 0.155, tint(c, 0.05), { r: 0 }));
    on(b, 0.26, 0.42, 0.26, 0.5, 2.38, '#d8a07a', { z: -0.2, r: 0.02 });
    b.cyl(0.17, 0.17, 0.03, { y: 2.28, z: 0.66, rx: PI / 2, color: '#fff2a8', finish: 'glow', seg: 18 });
    b.torus(0.17, 0.03, { y: 2.28, z: 0.67, color: W, seg: 20 });
    const z = 0.65;
    for (const [x, y] of [
      [-0.48, 1.24],
      [0.48, 1.24],
      [0.48, 0.42],
    ]) {
      on(b, 0.48, 0.48, 0.05, x, y, W, { z, r: 0.03 });
      on(b, 0.38, 0.38, 0.06, x, y + 0.05, '#fff2a8', { z, r: 0.02, finish: 'glow' });
      on(b, 0.03, 0.38, 0.08, x, y + 0.05, W, { z, r: 0 });
      on(b, 0.38, 0.03, 0.08, x, y + 0.225, W, { z, r: 0 });
      on(b, 0.5, 0.1, 0.12, x, y - 0.06, '#8fd07a', { z: z + 0.03, r: 0.04 });
      for (let i = 0; i < 4; i++) b.sphere(0.045, { x: x - 0.17 + i * 0.11, y: y + 0.03, z: z + 0.09, color: [RED, '#ffe27a', PINK, W][i], seg: 7 });
    }
    b.shape(roundRectShape(0.44, 0.8, 0.2), 0.05, { x: -0.44, y: 0.48, z, color: '#5fb8d8', bevel: 0.015, finish: 'gloss' });
    b.sphere(0.04, { x: -0.3, y: 0.46, z: z + 0.07, color: GOLD, finish: 'metal', seg: 7 });
    icon(b, heartShape(0.18), -0.44, 0.66, z + 0.05, W);
    on(b, 1.74, 0.06, 0.05, 0, 1.03, W, { z, r: 0.01 });
  },
  toyChest(b, c, d) {
    on(b, 2.8, 1.36, d * 0.84, 0, 0.12, c, { r: 0.05, finish: 'satin' });
    for (const s of [-1, 1]) for (const q of [-1, 1]) b.sphere(0.15, { x: s * 1.22, y: 0.11, z: q * d * 0.34, sy: 0.8, color: RED, finish: 'gloss', seg: 12 });
    on(b, 2.94, 0.2, d * 0.92, 0, 1.44, tint(c, -0.1), { r: 0.05, finish: 'satin' });
    on(b, 2.9, 0.36, d * 0.9, 0, 1.615, tint(c, 0.1), { r: 0.07, finish: 'satin' });
    const z = d * 0.42;
    CANDY.slice(0, 5).forEach((k, i) => icon(b, [starShape(0.2, 0.09), heartShape(0.34), disc(0.16), leafShape(0.4), starShape(0.2, 0.09)][i], -1.05 + i * 0.525, 0.78 + (i % 2) * 0.12, z + 0.01, k));
    b.capsule(0.05, 0.5, { y: 1.78, z: d * 0.46, rz: PI / 2, color: '#e8bf8a', finish: 'satin' });
    on(b, 2.6, 0.06, 0.02, 0, 0.34, W, { z, r: 0.01 });
  },
  blockTower(b, c, d, v) {
    for (let i = 0; i < 3; i++) toyBlock(b, i - 1, 0, 0.95, 0.985, d * 0.72, CANDY[(i * 2 + v + 1) % 6], i + v);
    toyBlock(b, 0, 0.99, 0.95, 0.985, d * 0.72, c, v + 3);
  },
  blockSteps(b, c, d, v) {
    toyBlock(b, -0.5, 0, 0.95, 0.985, d * 0.74, c, v);
    toyBlock(b, 0.5, 0, 0.95, 0.985, d * 0.74, CANDY[v ? 3 : 2], v + 1);
    toyBlock(b, 0.5, 0.99, 0.95, 0.985, d * 0.74, CANDY[v ? 5 : 0], v + 2);
  },
  toyCastle(b, c, d) {
    const dd = d * 0.8;
    on(b, 2.9, 0.985, dd * 0.86, 0, 0, c, { r: 0.03, finish: 'satin' });
    for (const s of [-1, 1]) {
      on(b, 0.92, 1.82, dd, s, 0, tint(c, 0.05), { r: 0.04, finish: 'satin' });
      on(b, 0.98, 0.18, dd + 0.06, s, 1.795, tint(c, -0.08), { r: 0.03, finish: 'satin' });
      for (let i = 0; i < 3; i++) on(b, 0.22, 0.09, dd + 0.08, s + (i - 1) * 0.33, 1.885, tint(c, 0.12), { r: 0.015, finish: 'satin' });
      b.shape(roundRectShape(0.24, 0.44, 0.12), 0.03, { x: s, y: 1.32, z: dd / 2, color: '#5f6f9a', bevel: 0.008 });
      b.shape(roundRectShape(0.24, 0.44, 0.12), 0.03, { x: s, y: 0.52, z: dd / 2, color: '#5f6f9a', bevel: 0.008 });
      b.box(0.52, 0.2, 0.03, { x: s, y: 0.94, z: dd / 2 + 0.02, color: s > 0 ? RED : '#4fa8e8', r: 0.02, finish: 'fabric' });
    }
    b.shape(roundRectShape(0.62, 0.76, 0.28), 0.05, { y: 0.38, z: dd * 0.43, color: '#a5663a', bevel: 0.01, finish: 'satin' });
    for (const x of [-0.15, 0, 0.15]) on(b, 0.02, 0.62, 0.02, x, 0.05, '#7a4526', { z: dd * 0.43 + 0.055, r: 0 });
    b.sphere(0.04, { x: 0.18, y: 0.36, z: dd * 0.43 + 0.07, color: GOLD, finish: 'metal', seg: 7 });
    for (let i = 0; i < 9; i++) on(b, 0.2, 0.08, 0.015, -1.2 + ((i * 0.7) % 2.6), 0.18 + ((i * 0.37) % 1) * 0.6, tint(c, -0.09), { z: dd / 2 + 0.002, r: 0.01 });
  },
  truck(b, c, d) {
    const dd = d * 0.72;
    on(b, 2.86, 0.18, dd * 0.9, 0, 0.2, INK, { r: 0.04 });
    // the box at the back is flat, the cabin at the right is one higher
    on(b, 1.88, 0.62, dd, -0.5, 0.36, c, { r: 0.05, finish: 'gloss' });
    on(b, 1.92, 0.08, dd + 0.04, -0.5, 0.905, tint(c, 0.1), { r: 0.02, finish: 'gloss' });
    for (let i = 0; i < 4; i++) on(b, 0.07, 0.48, 0.03, -1.22 + i * 0.47, 0.42, tint(c, -0.1), { z: dd / 2, r: 0.02, finish: 'gloss' });
    const e = '#4fa8e8';
    on(b, 0.92, 1.6, dd, 0.98, 0.3, e, { r: 0.12, seg: 3, finish: 'gloss' });
    on(b, 0.94, 0.1, dd * 0.98, 0.98, 1.885, tint(e, 0.14), { r: 0.04, finish: 'gloss' });
    b.shape(roundRectShape(0.62, 0.52, 0.1), 0.03, { x: 0.98, y: 1.42, z: dd / 2, color: '#d6f4ff', bevel: 0.01, finish: 'gloss' });
    b.sphere(0.13, { x: 0.92, y: 1.3, z: dd / 2 + 0.03, sz: 0.2, color: INK, seg: 12 });
    for (const s of [-1, 1]) b.cone(0.05, 0.1, { x: 0.92 + s * 0.08, y: 1.43, z: dd / 2 + 0.03, sz: 0.3, color: INK, seg: 4 });
    on(b, 0.5, 0.12, 0.03, 0.98, 0.82, W, { z: dd / 2, r: 0.03, finish: 'gloss' });
    b.sphere(0.08, { x: 1.41, y: 0.62, z: dd * 0.3, color: '#fff2a8', finish: 'glow', seg: 9 });
    for (const x of [-1.06, -0.4, 0.98]) wheel(b, x, 0.25, dd / 2 - 0.02, 0.25, INK, '#ffd23a');
    icon(b, starShape(0.18, 0.08), -0.5, 0.64, dd / 2 + 0.01, W);
  },

  /* ================= boutique ================= */
  shades(b, c) {
    on(b, 0.86, 0.3, 0.64, 0, 0, tint(c, 0.16), { r: 0.13, seg: 3, finish: 'satin' });
    on(b, 0.88, 0.05, 0.66, 0, 0.13, GOLD, { r: 0.02, finish: 'metal' });
    for (const s of [-1, 1]) {
      b.torus(0.18, 0.045, { x: s * 0.23, y: 0.56, z: 0.18, sy: 0.95, color: c, finish: 'gloss', seg: 24 });
      b.sphere(0.175, { x: s * 0.23, y: 0.56, z: 0.18, sy: 0.95, sz: 0.16, color: '#5a5078', top: '#c890c8', finish: 'gloss', seg: 18 });
      b.box(0.1, 0.025, 0.02, { x: s * 0.23 - 0.05, y: 0.63, z: 0.215, rz: 0.6, color: W, r: 0.005 });
      b.box(0.04, 0.05, 0.5, { x: s * 0.42, y: 0.6, z: -0.05, rx: 0.12, color: c, r: 0.015, finish: 'gloss' });
    }
    b.torus(0.06, 0.025, { y: 0.6, z: 0.18, arc: PI, color: c, finish: 'gloss', seg: 10 });
  },
  ringBox(b, c) {
    on(b, 0.88, 0.62, 0.84, 0, 0, c, { r: 0.09, seg: 3, finish: 'satin' });
    on(b, 0.88, 0.36, 0.84, 0, 0.615, tint(c, 0.08), { r: 0.08, seg: 3, finish: 'satin' });
    on(b, 0.9, 0.05, 0.86, 0, 0.59, GOLD, { r: 0.02, finish: 'metal' });
    b.torus(0.13, 0.03, { y: 0.32, z: 0.43, color: GOLD, finish: 'metal', seg: 20 });
    b.shape(starShape(0.11, 0.07, 6), 0.05, { y: 0.49, z: 0.44, color: '#d8f4ff', bevel: 0.025, finish: 'gloss' });
  },
  socks(b, c) {
    on(b, 0.9, 0.5, 0.8, 0, 0, c, { r: 0.13, seg: 3, finish: 'fabric' });
    on(b, 0.9, 0.485, 0.8, 0, 0.49, tint(c, 0.07), { r: 0.13, seg: 3, finish: 'fabric' });
    for (const [y, k] of [
      [0.18, W],
      [0.68, W],
    ] as const)
      for (const q of [0, 0.12]) on(b, 0.91, 0.055, 0.81, 0, y + q, k, { r: 0.02, finish: 'fabric' });
    on(b, 0.36, 0.99, 0.83, 0, 0, '#fff4dc', { r: 0.02, finish: 'satin' });
    pawIcon(b, 0, 0.5, 0.42, 0.42, tint(c, -0.08));
  },
  beanie(b, c) {
    b.sphere(0.4, { y: 0.26, sy: 1.02, theta: [0, PI / 2], color: c, top: tint(c, 0.06), finish: 'fabric', seg: 24 });
    b.lathe(
      [
        [0.38, 0],
        [0.445, 0.03],
        [0.45, 0.25],
        [0.39, 0.29],
      ],
      { color: tint(c, -0.08), finish: 'fabric', seg: 26 },
    );
    for (let i = 0; i < 20; i++) b.capsule(0.022, 0.18, { x: Math.sin(i * 0.314) * 0.45, y: 0.145, z: Math.cos(i * 0.314) * 0.45, color: tint(c, 0.05), finish: 'fabric' });
    b.lathe(
      [
        [0.402, 0.36],
        [0.396, 0.46],
      ],
      { color: W, finish: 'fabric', seg: 24 },
    );
    b.sphere(0.17, { y: 0.77, color: W, finish: 'fabric', seg: 14 });
    for (let i = 0; i < 10; i++) b.sphere(0.055, { x: Math.sin(i * 2.4) * 0.14, y: 0.77 + Math.cos(i * 1.7) * 0.12, z: Math.cos(i * 2.4) * 0.14, color: '#f6f2ff', finish: 'fabric', seg: 7 });
  },
  bust(b, c) {
    b.cyl(0.3, 0.34, 0.08, { y: 0.04, color: GOLD, finish: 'metal', seg: 22 });
    b.lathe(
      [
        [0, 0.08],
        [0.16, 0.08],
        [0.2, 0.26],
        [0.42, 0.62],
        [0.44, 0.94],
        [0.3, 1.2],
        [0.15, 1.34],
        [0.14, 1.68],
        [0.11, 1.74],
        [0, 1.74],
      ],
      { sz: 0.72, color: c, top: tint(c, 0.08), finish: 'fabric', seg: 26 },
    );
    // a string of pearls with a pendant
    for (let i = 0; i < 15; i++) {
      const a = ((i - 7) / 7) * 1.25;
      b.sphere(0.042, { x: Math.sin(a) * 0.26, y: 0.94 + (1 - Math.cos(a)) * 0.62, z: 0.3 - (1 - Math.cos(a)) * 0.24, color: '#fffaf0', finish: 'gloss', seg: 9 });
    }
    b.shape(heartShape(0.24), 0.05, { y: 0.79, z: 0.29, color: RED, bevel: 0.025, finish: 'gloss' });
    b.torus(0.035, 0.012, { y: 0.92, z: 0.32, color: GOLD, finish: 'metal', seg: 10 });
  },
  shopBag(b, c, _d, v) {
    on(b, 0.86, 1.4, 0.56, 0, 0, c, { r: 0.02, finish: 'satin' });
    on(b, 0.87, 0.12, 0.57, 0, 1.29, tint(c, 0.12), { r: 0.015, finish: 'satin' });
    for (const s of [-1, 1]) b.torus(0.2, 0.024, { y: 1.42, z: s * 0.2, sy: 1.5, arc: PI, color: '#fff4dc', finish: 'satin', seg: 18 });
    for (const [x, z, r, k] of [
      [-0.18, 0.02, 0.3, W],
      [0.16, 0.05, -0.35, '#ffe9f0'],
      [0, -0.08, 0, W],
    ] as const)
      b.cone(0.17, 0.34, { x, y: 1.48, z, rx: PI, rz: r, color: k, finish: 'fabric', seg: 7 });
    b.cyl(0.29, 0.29, 0.02, { y: 0.72, z: 0.285, rx: PI / 2, color: W, seg: 26 });
    if (v % 2) pawIcon(b, 0, 0.71, 0.295, 0.62, c);
    else icon(b, heartShape(0.34), 0, 0.72, 0.295, c);
    for (let i = 0; i < 5; i++) for (const y of [0.16, 1.16]) b.sphere(0.032, { x: -0.32 + i * 0.16, y, z: 0.28, sz: 0.4, color: tint(c, 0.18), seg: 6 });
  },
  umbrella(b, c) {
    b.cyl(0.26, 0.3, 0.12, { y: 0.06, color: STEEL, finish: 'metal', seg: 20 });
    b.cone(0.05, 0.2, { y: 0.2, rx: PI, color: STEEL, finish: 'metal', seg: 10 });
    b.lathe(
      [
        [0.03, 0.24],
        [0.17, 0.9],
        [0.26, 1.75],
        [0.18, 1.92],
        [0, 1.95],
      ],
      { color: c, finish: 'fabric', seg: 14 },
    );
    for (let i = 0; i < 7; i++)
      b.capsule(0.05, 1.3, {
        x: Math.sin(i * 0.9) * 0.15,
        y: 1.1,
        z: Math.cos(i * 0.9) * 0.15,
        rz: -Math.sin(i * 0.9) * 0.1,
        rx: Math.cos(i * 0.9) * 0.1,
        color: i % 2 ? tint(c, 0.12) : tint(c, -0.05),
        finish: 'fabric',
      });
    b.lathe(
      [
        [0.265, 1.32],
        [0.275, 1.42],
      ],
      { color: W, finish: 'satin', seg: 20 },
    );
    b.cyl(0.035, 0.035, 0.62, { y: 2.2, color: STEEL, finish: 'metal', seg: 10 });
    b.tube([v3(0, 2.4, 0), v3(0, 2.72, 0), v3(0.12, 2.88, 0), v3(0.27, 2.82, 0), v3(0.3, 2.62, 0)], 0.06, { color: '#a5663a', finish: 'gloss', seg: 18 });
  },
  shoeBox(b, c, d, v) {
    shoes(b, 1.94, 0.983, d * 0.94, 0, 0, c, v);
  },
  sneakers(b, c) {
    const shoe = (x: number, y: number, z: number, ry: number) =>
      b.within(1, [x, y, z], (q) => {
        const f = (dx: number, dy: number, dz = 0) => ({ x: Math.cos(ry) * dx + Math.sin(ry) * dz, y: dy, z: -Math.sin(ry) * dx + Math.cos(ry) * dz, ry });
        q.box(1.5, 0.17, 0.46, { ...f(0, 0.085), color: W, r: 0.08, seg: 3, finish: 'satin' });
        q.box(1.46, 0.05, 0.47, { ...f(0, 0.12), color: tint(c, -0.1), r: 0.02 });
        q.sphere(0.27, { ...f(0.42, 0.24), sx: 1.15, sy: 0.75, sz: 0.82, color: W, finish: 'satin', seg: 16 });
        q.box(0.92, 0.38, 0.42, { ...f(-0.2, 0.33), color: c, r: 0.13, seg: 3, finish: 'fabric' });
        q.box(0.5, 0.32, 0.42, { ...f(-0.46, 0.55), color: tint(c, 0.05), r: 0.12, seg: 3, finish: 'fabric' });
        for (let i = 0; i < 3; i++) q.box(0.05, 0.05, 0.34, { ...f(-0.12 + i * 0.13, 0.55 - i * 0.045), color: W, r: 0.02, finish: 'fabric' });
        q.box(0.42, 0.07, 0.02, { ...f(-0.24, 0.33, 0.215), rz: 0.35, color: W, r: 0.02 });
      });
    shoe(0.08, 0, 0.27, 0.06);
    shoe(-0.08, 0, -0.27, -0.1);
  },
  heels(b, c) {
    const shoe = (x: number, z: number, ry: number) => {
      const at = (dx: number, dy: number) => ({ x: x + Math.cos(ry) * dx, y: dy, z: z - Math.sin(ry) * dx, ry });
      b.tube([v3(x - 0.5, 0.62, z + Math.sin(ry) * 0.5), v3(x - 0.2, 0.48, z + Math.sin(ry) * 0.2), v3(x + 0.12, 0.14, z - Math.sin(ry) * 0.12), v3(x + 0.62, 0.08, z - Math.sin(ry) * 0.62)], 0.11, {
        color: c,
        finish: 'gloss',
        seg: 14,
      });
      b.sphere(0.21, { ...at(0.5, 0.17), sx: 1.35, sy: 0.62, sz: 0.85, color: c, top: tint(c, 0.1), finish: 'gloss', seg: 16 });
      b.sphere(0.2, { ...at(-0.5, 0.68), sx: 0.8, sy: 0.95, sz: 0.85, color: c, finish: 'gloss', seg: 14 });
      b.cone(0.1, 0.62, { ...at(-0.56, 0.31), rx: PI, color: tint(c, -0.12), finish: 'gloss', seg: 10 });
      b.sphere(0.075, { ...at(0.42, 0.31), color: GOLD, finish: 'metal', seg: 9 });
    };
    shoe(0.06, 0.24, 0.05);
    shoe(-0.04, -0.28, -0.08);
  },
  sweater(b, c, d, v) {
    fold(b, 1.86, 0.33, d * 0.92, 0, 0, tint(c, -0.05), tint(c, 0.05));
    fold(b, 1.86, 0.33, d * 0.92, 0, 0.325, c, tint(c, 0.08));
    fold(b, 1.84, 0.335, d * 0.9, 0, 0.65, tint(c, 0.06), W);
    const z = d * 0.46;
    for (let i = 0; i < 7; i++) icon(b, [heartShape(0.14), starShape(0.075, 0.035), disc(0.05), leafShape(0.15)][v], -0.72 + i * 0.24, 0.49, z, W, { d: 0.018 });
    on(b, 0.22, 0.16, 0.02, 0.62, 0.74, '#fff4dc', { z: z + 0.01, r: 0.01 });
  },
  jeans(b, c, d) {
    fold(b, 1.86, 0.5, d * 0.9, 0, 0, c, tint(c, 0.06));
    fold(b, 1.86, 0.49, d * 0.9, 0, 0.49, tint(c, 0.05), tint(c, 0.1));
    const z = d * 0.45 + 0.012;
    for (const y of [0.12, 0.36, 0.6, 0.86]) for (let i = 0; i < 14; i++) on(b, 0.07, 0.016, 0.01, -0.84 + i * 0.13, y, '#f0a83e', { z: z - 0.004, r: 0 });
    on(b, 0.42, 0.28, 0.03, 0.46, 0.6, '#b8733f', { z, r: 0.02, finish: 'satin' });
    pawIcon(b, 0.46, 0.73, z + 0.015, 0.3, '#ffe0a8');
    b.sphere(0.05, { x: -0.5, y: 0.74, z, sz: 0.5, color: GOLD, finish: 'metal', seg: 8 });
  },
  sunHat(b, c) {
    b.lathe(
      [
        [0.5, 0.2],
        [0.78, 0.13],
        [0.94, 0.03],
        [0.95, 0.0],
        [0.7, 0.05],
        [0.45, 0.12],
      ],
      { color: c, top: tint(c, 0.05), finish: 'satin', seg: 40 },
    );
    b.lathe(
      [
        [0.52, 0.16],
        [0.5, 0.52],
        [0.4, 0.7],
        [0.2, 0.77],
        [0, 0.78],
      ],
      { color: c, top: tint(c, 0.07), finish: 'satin', seg: 32 },
    );
    for (const [r, y] of [
      [0.86, 0.09],
      [0.76, 0.14],
      [0.65, 0.17],
    ])
      b.torus(r, 0.014, { y, rx: PI / 2, color: tint(c, -0.1), seg: 40 });
    b.lathe(
      [
        [0.527, 0.19],
        [0.52, 0.36],
      ],
      { color: PINK, finish: 'fabric', seg: 32 },
    );
    for (const [x, y, r] of [
      [0.24, 0.3, 0.09],
      [0.08, 0.27, 0.075],
      [0.38, 0.27, 0.07],
    ]) {
      for (let k = 0; k < 5; k++)
        b.sphere(r * 0.62, { x: x + Math.sin(k * 1.257) * r * 0.8, y: y + Math.cos(k * 1.257) * r * 0.8, z: 0.52 - x * 0.2, sz: 0.4, color: x === 0.24 ? W : '#fff0a8', seg: 7 });
      b.sphere(r * 0.4, { x, y, z: 0.55 - x * 0.2, color: '#ffb52e', seg: 6 });
    }
  },
  tieBox(b, c, d) {
    on(b, 2.9, 0.8, d * 0.9, 0, 0, c, { r: 0.04, finish: 'satin' });
    on(b, 2.94, 0.2, d * 0.94, 0, 0.785, tint(c, 0.08), { r: 0.03, finish: 'satin' });
    const z = d * 0.45;
    on(b, 2.6, 0.6, 0.02, 0, 0.1, '#fff6e6', { z: z + 0.002, r: 0.03 });
    CANDY.forEach((k, i) => {
      const x = -1.06 + i * 0.425;
      b.sphere(0.14, { x, y: 0.4, z: z + 0.02, sx: 1.05, sy: 1.5, sz: 0.55, color: k, finish: 'satin', seg: 14 });
      for (const y of [0.3, 0.42, 0.54]) b.box(0.24, 0.035, 0.02, { x, y, z: z + 0.095, rz: 0.45, color: i % 2 ? W : '#fff0a8', r: 0 });
    });
  },
  handbag(b, c, _d, v) {
    b.box(1.56, 1.1, 0.72, { y: 0.56, color: c, top: tint(c, 0.05), r: 0.2, seg: 4, finish: 'satin' });
    on(b, 1.3, 0.14, 0.62, 0, 0, tint(c, -0.14), { r: 0.05, finish: 'satin' });
    b.shape(roundRectShape(1.46, 0.62, 0.24), 0.07, { y: 0.86, z: 0.34, color: tint(c, 0.08), bevel: 0.025, finish: 'satin' });
    b.sphere(0.12, { y: 0.6, z: 0.46, sz: 0.5, color: GOLD, finish: 'metal', seg: 14 });
    for (const s of [-1, 1]) {
      b.torus(0.09, 0.026, { x: s * 0.48, y: 1.14, z: 0.14, color: GOLD, finish: 'metal', seg: 14 });
      b.torus(0.48, 0.055, { y: 1.16, z: s * 0.14, sy: 1.42, arc: PI, color: tint(c, -0.1), finish: 'satin', seg: 26 });
    }
    // a little charm
    b.capsule(0.012, 0.2, { x: 0.5, y: 0.98, z: 0.44, color: GOLD, finish: 'metal' });
    if (v % 2) b.shape(starShape(0.14, 0.065), 0.04, { x: 0.5, y: 0.78, z: 0.44, color: '#ffe27a', bevel: 0.015, finish: 'gloss' });
    else icon(b, heartShape(0.26), 0.5, 0.78, 0.44, v ? RED : W);
    for (let i = 0; i < 9; i++) b.box(0.07, 0.016, 0.01, { x: -0.56 + i * 0.14, y: 0.2, z: 0.365, color: tint(c, 0.16), r: 0 });
  },
  hatBox(b, c, _d, v) {
    drumBox(b, 0, 0, 0.92, 1.98, c, [W, '#fff4dc', '#ef6a7a'][v], 1.5);
  },
  boots(b, c) {
    for (const [x, z] of [
      [-0.44, 0.06],
      [0.44, -0.02],
    ]) {
      on(b, 0.74, 0.12, 0.96, x, 0, tint(c, -0.25), { z: z + 0.08, r: 0.05, finish: 'satin' });
      b.sphere(0.34, { x, y: 0.3, z: z + 0.3, sy: 0.72, sz: 1, color: c, top: tint(c, 0.08), finish: 'gloss', seg: 18 });
      on(b, 0.66, 0.52, 0.66, x, 0.08, c, { z: z - 0.06, r: 0.16, seg: 3, finish: 'gloss' });
      b.lathe(
        [
          [0.33, 0.4],
          [0.32, 0.9],
          [0.38, 1.62],
          [0.33, 1.62],
          [0.28, 1.2],
          [0, 1.15],
        ],
        { x, z: z - 0.06, color: c, top: tint(c, 0.06), finish: 'gloss', seg: 22 },
      );
      b.torus(0.36, 0.055, { x, y: 1.62, z: z - 0.06, rx: PI / 2, color: W, finish: 'fabric', seg: 24 });
      b.torus(0.345, 0.03, { x, y: 0.72, z: z - 0.06, rx: PI / 2, color: tint(c, -0.15), finish: 'satin', seg: 24 });
      b.torus(0.07, 0.022, { x, y: 0.72, z: z + 0.3, color: GOLD, finish: 'metal', seg: 12 });
    }
  },
  mannequin(b, c, _d, v) {
    b.cyl(0.48, 0.52, 0.09, { y: 0.045, color: '#8a5332', finish: 'gloss', seg: 24 });
    b.cyl(0.05, 0.05, 0.62, { y: 0.36, color: GOLD, finish: 'metal', seg: 12 });
    // a dress with a flared skirt
    b.lathe(
      [
        [0, 0.55],
        [0.88, 0.5],
        [0.84, 0.62],
        [0.5, 1.2],
        [0.33, 1.56],
        [0, 1.56],
      ],
      { sz: 0.82, color: c, top: tint(c, 0.06), finish: 'fabric', seg: 34 },
    );
    for (let i = 0; i < 12; i++)
      b.capsule(0.05, 0.62, {
        x: Math.sin(i * 0.5236) * 0.62,
        y: 0.9,
        z: Math.cos(i * 0.5236) * 0.51,
        rz: Math.sin(i * 0.5236) * 0.48,
        rx: -Math.cos(i * 0.5236) * 0.44,
        color: tint(c, 0.05),
        finish: 'fabric',
      });
    b.torus(0.855, 0.04, { y: 0.54, rx: PI / 2, sy: 0.82, color: W, finish: 'fabric', seg: 40 });
    b.lathe(
      [
        [0.33, 1.52],
        [0.36, 1.72],
        [0.44, 2.05],
        [0.4, 2.28],
        [0.26, 2.4],
        [0, 2.42],
      ],
      { sz: 0.74, color: c, top: tint(c, 0.1), finish: 'fabric', seg: 28 },
    );
    b.lathe(
      [
        [0.345, 1.5],
        [0.35, 1.62],
      ],
      { sz: 0.8, color: v === 2 ? '#e8604f' : '#ffe27a', finish: 'satin', seg: 28 },
    );
    b.lathe(
      [
        [0.17, 2.38],
        [0.13, 2.5],
        [0.13, 2.72],
        [0.1, 2.78],
        [0, 2.78],
      ],
      { color: '#f4e0c8', finish: 'satin', seg: 18 },
    );
    b.sphere(0.075, { y: 2.84, color: GOLD, finish: 'metal', seg: 10 });
    for (const s of [-1, 1]) b.sphere(0.15, { x: s * 0.4, y: 2.18, sy: 0.85, color: tint(c, 0.12), finish: 'fabric', seg: 12 });
    for (let i = 0; i < 9; i++)
      b.sphere(0.045, { x: Math.sin((i - 4) * 0.36) * (0.5 + (i % 2) * 0.17), y: 1.12 - (i % 2) * 0.34, z: Math.cos((i - 4) * 0.36) * (0.44 + (i % 2) * 0.13), color: W, seg: 7 });
  },
  suitcase(b, c, d, v) {
    on(b, 2.86, 1.98, d * 0.6, 0, 0, c, { r: 0.16, seg: 4, finish: 'gloss' });
    on(b, 2.5, 0.05, d * 0.5, 0, 1.935, tint(c, 0.05), { r: 0.02, finish: 'gloss' });
    const z = d * 0.3;
    for (const x of [-0.9, 0.9]) on(b, 0.24, 1.985, d * 0.61, x, 0, '#b8733f', { r: 0.12, seg: 3, finish: 'satin' });
    for (const x of [-0.9, 0.9]) {
      on(b, 0.34, 0.24, 0.06, x, 1.3, GOLD, { z: z + 0.02, r: 0.03, finish: 'metal' });
      on(b, 0.14, 0.12, 0.07, x, 1.36, '#b8733f', { z: z + 0.03, r: 0.02 });
    }
    for (const [sx, sy] of [
      [-1, 0],
      [1, 0],
      [-1, 1],
      [1, 1],
    ])
      b.sphere(0.15, { x: sx * 1.33, y: sy ? 1.84 : 0.14, z: z - 0.05, color: '#8a5332', finish: 'satin', seg: 10 });
    b.torus(0.24, 0.05, { y: 1.34, z: z + 0.05, sy: 0.6, color: '#8a5332', finish: 'satin', seg: 18 });
    // stickers from everywhere
    icon(b, disc(0.24), -0.36, 0.66, z + 0.01, '#fff4dc');
    icon(b, [heartShape(0.28), starShape(0.17, 0.08), leafShape(0.32)][v], -0.36, 0.66, z + 0.04, RED);
    b.box(0.52, 0.34, 0.02, { x: 0.32, y: 0.62, z: z + 0.015, rz: 0.16, color: '#8fdcff', r: 0.03 });
    b.sphere(0.1, { x: 0.38, y: 0.66, z: z + 0.03, sz: 0.2, color: '#ffe27a', seg: 10 });
    b.box(0.5, 0.09, 0.02, { x: 0.33, y: 0.51, z: z + 0.03, rz: 0.16, color: LEAF, r: 0 });
  },
  shoeStairs(b, c, d, v) {
    // three boxes below, two on top at the left
    const ks = [c, '#fff0d0', v ? '#ffc8a0' : '#a6d0f0', '#d8c0f8', c];
    for (let i = 0; i < 3; i++) shoes(b, 0.96, 0.985, d * 0.9, i - 1, 0, ks[i], i);
    shoes(b, 1.94, 0.985, d * 0.92, -0.5, 0.99, ks[3], 1);
  },
  hatTower(b, c, d, v) {
    on(b, 2.92, 0.09, d * 0.8, 0, 0, '#a5663a', { r: 0.03, finish: 'satin' });
    for (const s of [-1, 1]) drumBox(b, s, 0.09, 0.47, 0.895, s < 0 ? '#fff0d0' : v ? '#ffd0a8' : '#c8b8f8', s < 0 ? c : W, 0.6);
    drumBox(b, 0, 0.09, 0.47, 0.895, c, W);
    drumBox(b, 0, 0.99, 0.48, 0.985, v ? '#ffb8cc' : '#8fc8e8', W, 0.8);
  },
  jewelChest(b, c, d) {
    // a tower of drawers at the right, a flat tray with a ring dish at the left
    const e = tint(c, 0.12);
    on(b, 0.94, 2.86, d * 0.8, 0.5, 0, c, { r: 0.05, finish: 'satin' });
    on(b, 0.97, 0.13, d * 0.84, 0.5, 2.85, e, { r: 0.04, finish: 'satin' });
    const z = d * 0.4;
    for (let i = 0; i < 4; i++) {
      on(b, 0.8, 0.52, 0.05, 0.5, 0.2 + i * 0.65, e, { z, r: 0.04, finish: 'satin' });
      b.sphere(0.06, { x: 0.5, y: 0.46 + i * 0.65, z: z + 0.06, color: GOLD, finish: 'metal', seg: 9 });
      for (const s of [-1, 1]) icon(b, heartShape(0.12), 0.5 + s * 0.24, 0.46 + i * 0.65, z + 0.03, W, { d: 0.012 });
    }
    on(b, 0.98, 0.985, d * 0.78, -0.5, 0, c, { r: 0.05, finish: 'satin' });
    on(b, 0.8, 0.52, 0.05, -0.5, 0.22, e, { z: z - 0.01, r: 0.04, finish: 'satin' });
    b.shape(heartShape(0.4), 0.05, { x: -0.5, y: 0.48, z: z + 0.03, color: '#d8f4ff', bevel: 0.03, finish: 'gloss' });
    b.capsule(0.03, 1.2, { x: 0.02, y: 1.5, z: z - 0.02, color: GOLD, finish: 'metal' });
  },
};
