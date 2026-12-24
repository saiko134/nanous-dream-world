/**
 * Fridge Dreams — what the shops in the high street sell, part two: the pet
 * shop (Dudley's favourite) and the garden shop. Same rules as models.ts: one
 * cell = 1 unit, standing on y = 0, front towards +z, and whatever others may
 * stand on is flat and exactly as high as its cells.
 */
import { heartShape, roundRectShape } from '../../three/builder';
import { tint } from '../dreamrooms/items/kit';
import type { PetGoodId } from './goods';
import { INK, STEEL, frond, on } from './homeModels';
import { smile } from './shopModels';
import { BROWN, GOLD, LEAF, LEAF_D, PINK, RED, W, disc, fishShape, icon, leafShape, pawIcon, v3, type B } from './parts';

export const PET_COLORS: Record<PetGoodId, string[]> = {
  catTin: ['#ef5a6a', '#4fa8d8', '#ffb52e', '#7fbf5a'],
  toyMouse: ['#b8bcd0', '#ffb0c4', '#c98a5a'],
  bellBall: ['#ff7fa8', '#5fc0e8', '#a6d85a'],
  treatJar: ['#ff9f5c', '#7fc8d8'],
  snackBag: ['#8f6fe0', '#ff7f5c', '#3fae8a'],
  catMilk: ['#5fb0f0', '#ff9fb8'],
  feather: ['#ff6fa0', '#4fb8e8', '#ffc22e'],
  petBowl: ['#ef5a6a', '#4fa8d8', '#7fcfa0'],
  fishSnacks: ['#4f9fe0', '#ff8f7a'],
  bone: ['#fff0d8', '#f4c890'],
  petBed: ['#8fb8e8', '#ffa8b8', '#c8b088'],
  catTunnel: ['#ff8f7a', '#7f9ff0'],
  kibble: ['#ffb03e', '#5fb8d8', '#ef7f9a'],
  fishBowl: ['#ff8a3e', '#ffd23a'],
  catCave: ['#a98ae0', '#8fb0b8', '#ff9f9a'],
  aquarium: ['#4fc0e8'],
  carrier: ['#5fb8d8', '#ff8fae', '#8fcf7a'],
  scratchPost: ['#d9b88a', '#a6c8e0', '#f0a8b8'],
  birdcage: ['#ffd23a', '#7fd0a0'],
  petSteps: ['#d8b890', '#a8b8d8'],
  tinTower: ['#4fa8d8', '#ef5a6a'],

  seeds: ['#ff8f5c', '#7fbf5a', '#b48af0'],
  clayPots: ['#d9774a', '#7fa8b8'],
  succulent: ['#fff4e6', '#ffb8a8', '#a8c8d8'],
  bulbs: ['#c98a5a', '#b06a8a'],
  tulips: ['#ff5f7f', '#ffc22e', '#b48af0', '#ff9f5c'],
  gnome: ['#e8434f', '#3f8fd0', '#4fa85a'],
  sprayer: ['#5fc0a8', '#ff8fae', '#6fb0f0'],
  lantern: ['#3a4058', '#c9803e', '#e8eef4'],
  orchid: ['#e88ad0', '#ffffff', '#ffd05c'],
  sunflower: ['#ffc22e'],
  seedTray: ['#4a5068', '#c9774a'],
  gardenTools: ['#d9a05c', '#8fb8a0'],
  hose: ['#4fae6a', '#ff9f3e'],
  flowerBox: ['#d9774a', '#5f9fb8', '#fff4e6'],
  wateringCan: ['#5fb8c8', '#ff8f7a', '#8fcf6a'],
  bonsai: ['#3f6f9a', '#b85a4a'],
  terrarium: ['#8fd8c0'],
  fern: ['#fff0dc', '#c96f4a'],
  soilBag: ['#7a4f34', '#3f7f5a', '#5f6fa8'],
  birdhouse: ['#ff9f7a', '#7fb8e0', '#ffd05c'],
  barrow: ['#4fae6a', '#e8604f'],
  potPyramid: ['#d9774a', '#6f9fb0'],
  potSteps: ['#c98a52', '#8f9fb0'],
};

type Make = (b: B, c: string, d: number, v: number) => void;
const PI = Math.PI;
const CLAY = '#d9774a';

/** a flat tin of cat food standing on y */
function tinAt(b: B, x: number, y: number, r: number, h: number, c: string, k = 0) {
  b.cyl(r * 0.97, r * 0.97, h, { x, y: y + h / 2, color: c, finish: 'gloss', seg: 28 });
  for (const q of [0.03, h - 0.03]) b.cyl(r, r, 0.06, { x, y: y + q, color: STEEL, finish: 'metal', seg: 28 });
  b.torus(r * 0.72, 0.014, { x, y: y + h + 0.001, rx: PI / 2, sz: 0.4, color: tint(STEEL, -0.12), finish: 'metal', seg: 24 });
  b.shape(roundRectShape(r * 1.1, h * 0.56, 0.08), 0.02, { x, y: y + h / 2, z: r * 0.97, color: '#fffaf0', bevel: 0.006 });
  if (k % 2) icon(b, fishShape(r * 0.8), x, y + h / 2, r * 0.97 + 0.025, tint(c, -0.05));
  else pawIcon(b, x, y + h * 0.48, r * 0.97 + 0.025, r * 0.95, tint(c, -0.05));
}
/** a cat's head seen from the front */
function catFace(b: B, x: number, y: number, z: number, k: number, c = INK) {
  b.sphere(0.3 * k, { x, y, z, sy: 0.88, sz: 0.25, color: c, finish: 'satin', seg: 18 });
  for (const s of [-1, 1]) {
    b.cone(0.12 * k, 0.22 * k, { x: x + s * 0.18 * k, y: y + 0.27 * k, z, sz: 0.3, rz: -s * 0.15, color: c, seg: 4 });
    b.sphere(0.066 * k, { x: x + s * 0.12 * k, y: y + 0.03 * k, z: z + 0.066 * k, sz: 0.35, color: '#ffe27a', finish: 'gloss', seg: 10 });
    b.sphere(0.034 * k, { x: x + s * 0.12 * k, y: y + 0.03 * k, z: z + 0.088 * k, sx: 0.55, sz: 0.3, color: '#1c1626', seg: 7 });
  }
  b.sphere(0.028 * k, { x, y: y - 0.06 * k, z: z + 0.08 * k, sx: 1.3, sz: 0.5, color: PINK, seg: 7 });
}
/** a flower pot standing on y: open side up, or upside down with a flat top */
function clayPot(b: B, x: number, y: number, r: number, h: number, c: string, z = 0) {
  b.lathe(
    [
      [0, y],
      [r * 0.7, y],
      [r * 0.9, y + h * 0.76],
      [0, y + h * 0.76],
    ],
    { x, z, color: tint(c, -0.03), top: tint(c, 0.04), finish: 'satin', seg: 24 },
  );
  b.cyl(r, r * 0.97, h * 0.26, { x, y: y + h * 0.87, z, color: tint(c, 0.05), finish: 'satin', seg: 24 });
}
function potDown(b: B, x: number, y: number, r: number, h: number, c: string, face = false) {
  b.cyl(r, r, h * 0.28, { x, y: y + h * 0.14, color: tint(c, 0.05), finish: 'satin', seg: 28 });
  b.cyl(r * 0.76, r * 0.92, h * 0.72, { x, y: y + h * 0.64, color: c, top: tint(c, 0.06), finish: 'satin', seg: 28 });
  b.cyl(r * 0.12, r * 0.12, 0.01, { x, y: y + h + 0.001, color: tint(c, -0.3), seg: 12 });
  if (face) smile(b, x, y + h * 0.66, r * 0.84, 1);
  else
    b.lathe(
      [
        [r * 0.875, h * 0.5 + y],
        [r * 0.85, h * 0.6 + y],
      ],
      { x, color: '#fff4dc', seg: 28 },
    );
}
/** a daisy-like flower that looks to the front */
function bloom(b: B, x: number, y: number, z: number, r: number, c: string, heart = '#ffd84a', n = 6) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2;
    b.sphere(r * 0.46, { x: x + Math.sin(a) * r * 0.62, y: y + Math.cos(a) * r * 0.62, z, sz: 0.42, color: c, top: tint(c, 0.08), finish: 'satin', seg: 8 });
  }
  b.sphere(r * 0.36, { x, y, z: z + r * 0.2, sz: 0.6, color: heart, finish: 'satin', seg: 8 });
}
/** loose leaves around a middle */
function tuft(b: B, x: number, y: number, z: number, r: number, h: number, n: number, c: string) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4;
    const k = 0.72 + ((i * 0.37) % 1) * 0.42;
    frond(b, x + Math.sin(a) * r * 0.32, y, z + Math.cos(a) * r * 0.32, h * k, -Math.sin(a) * 0.62, i % 2 ? c : tint(c, -0.08), Math.cos(a) * 0.5);
  }
}

export const PET_MODELS: Record<PetGoodId, Make> = {
  /* ================= pet shop ================= */
  catTin(b, c, _d, v) {
    tinAt(b, 0, 0, 0.45, 0.488, c, v);
    tinAt(b, 0, 0.488, 0.45, 0.488, tint(c, 0.07), v + 1);
  },
  toyMouse(b, c) {
    b.sphere(0.34, { x: 0.05, y: 0.31, sx: 1.15, sy: 0.9, sz: 0.95, color: c, top: tint(c, 0.06), finish: 'fabric', seg: 20 });
    b.sphere(0.2, { x: -0.26, y: 0.28, z: 0.1, color: c, finish: 'fabric', seg: 14 });
    b.sphere(0.055, { x: -0.44, y: 0.29, z: 0.16, color: PINK, finish: 'gloss', seg: 9 });
    for (const [z, x] of [
      [0.24, -0.1],
      [-0.14, -0.16],
    ]) {
      b.sphere(0.16, { x, y: 0.64, z, sz: 0.35, ry: -0.4, color: c, finish: 'fabric', seg: 13 });
      b.sphere(0.1, { x: x - 0.02, y: 0.64, z: z + 0.045, sz: 0.3, ry: -0.4, color: '#ffc4d0', finish: 'fabric', seg: 10 });
    }
    b.sphere(0.036, { x: -0.32, y: 0.38, z: 0.25, color: INK, finish: 'gloss', seg: 8 });
    b.tube([v3(0.4, 0.2, 0), v3(0.48, 0.42, 0.08), v3(0.36, 0.62, 0.04), v3(0.44, 0.82, 0)], 0.028, { color: PINK, finish: 'fabric', seg: 16 });
    for (let i = 0; i < 4; i++) b.box(0.06, 0.02, 0.01, { x: 0.04 + i * 0.07, y: 0.3 + i * 0.03, z: 0.325 - i * 0.02, rz: 0.9, color: W, r: 0 });
  },
  bellBall(b, c) {
    for (let i = 0; i < 4; i++) b.torus(0.37, 0.062, { y: 0.43, ry: (i * PI) / 4 + 0.2, color: i % 2 ? c : tint(c, 0.12), finish: 'gloss', seg: 26 });
    b.torus(0.37, 0.062, { y: 0.43, rx: PI / 2, color: tint(c, -0.06), finish: 'gloss', seg: 26 });
    b.sphere(0.18, { y: 0.41, color: GOLD, finish: 'metal', seg: 14 });
    b.torus(0.175, 0.02, { y: 0.41, rx: PI / 2, color: tint(GOLD, -0.14), finish: 'metal', seg: 18 });
    for (const y of [0.06, 0.8]) b.sphere(0.1, { y, sy: 0.6, color: W, finish: 'gloss', seg: 10 });
  },
  treatJar(b, c, _d, v) {
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4;
      const p = { x: Math.sin(a) * 0.26, y: 0.1 + Math.floor(i / 6) * 0.2, z: Math.cos(a) * 0.26 };
      if (v) b.sphere(0.1, { ...p, color: ['#c98a4a', '#e8b06a', '#a8653a'][i % 3], seg: 8 });
      else b.shape(fishShape(0.26), 0.06, { ...p, rz: a, ry: a, color: ['#e8a85a', '#d98a4a', '#f0c07a'][i % 3], bevel: 0.02 });
    }
    b.lathe(
      [
        [0, 0],
        [0.42, 0],
        [0.44, 0.05],
        [0.44, 0.66],
        [0.36, 0.74],
      ],
      { color: '#eef9ff', finish: 'glass', seg: 26 },
    );
    b.cyl(0.42, 0.42, 0.23, { y: 0.86, color: c, top: tint(c, 0.1), finish: 'gloss', seg: 26 });
    b.cyl(0.425, 0.425, 0.05, { y: 0.78, color: tint(c, -0.12), seg: 26 });
    pawIcon(b, 0, 0.36, 0.44, 0.62, W);
  },
  snackBag(b, c, _d, v) {
    b.box(0.84, 1.36, 0.46, { y: 0.74, color: c, r: 0.16, seg: 3, finish: 'gloss' });
    for (const [y, h] of [
      [1.56, 0.26],
      [0.06, 0.12],
    ])
      b.box(0.86, h, 0.1, { y, color: tint(c, 0.1), r: 0.02, finish: 'gloss' });
    for (let i = 0; i < 8; i++) b.box(0.05, 0.2, 0.11, { x: -0.35 + i * 0.1, y: 1.57, color: tint(c, 0.02), r: 0 });
    b.cyl(0.05, 0.05, 0.12, { y: 1.6, rx: PI / 2, color: W, seg: 12 });
    b.cyl(0.3, 0.3, 0.03, { y: 0.9, z: 0.235, rx: PI / 2, color: '#fffaf0', seg: 24 });
    if (v === 1) icon(b, fishShape(0.44), 0, 0.9, 0.255, c);
    else catFace(b, 0, 0.88, 0.26, 0.68, v ? '#e88a3a' : INK);
    for (const [x, r] of [
      [-0.18, 0.4],
      [0.04, -0.2],
      [0.24, 0.3],
    ])
      b.shape(fishShape(0.2), 0.03, { x, y: 0.4, z: 0.23, rz: r, color: '#ffd08a', bevel: 0.01 });
  },
  catMilk(b, c, d) {
    on(b, 0.9, 1.97, d * 0.92, 0, 0, W, { r: 0.03, finish: 'satin' });
    on(b, 0.91, 0.62, d * 0.93, 0, 0, c, { r: 0.02, finish: 'satin' });
    for (let i = 0; i < 4; i++) b.sphere(0.13, { x: -0.34 + i * 0.225, y: 0.62, z: d * 0.462, sz: 0.1, color: c, seg: 12 });
    on(b, 0.91, 0.14, d * 0.93, 0, 1.7, c, { r: 0.02, finish: 'satin' });
    catFace(b, 0, 1.16, d * 0.47, 0.88);
    b.sphere(0.12, { x: 0, y: 0.32, z: d * 0.468, sy: 1.2, sz: 0.15, color: W, seg: 12 });
  },
  feather(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.34, 0],
        [0.36, 0.05],
        [0.16, 0.2],
        [0.1, 0.34],
        [0, 0.34],
      ],
      { color: '#8a6ad8', top: tint('#8a6ad8', 0.1), finish: 'gloss', seg: 24 },
    );
    b.capsule(0.035, 1.5, { x: 0.02, y: 1.05, rz: -0.03, color: '#e8bf8a', finish: 'satin' });
    b.sphere(0.1, { x: 0.05, y: 1.86, color: GOLD, finish: 'metal', seg: 12 });
    for (const [x, r, k, h] of [
      [-0.18, 0.42, c, 0.86],
      [0.08, -0.04, W, 1.0],
      [0.28, -0.44, tint(c, 0.14), 0.84],
    ] as const) {
      frond(b, x * 0.4 + 0.04, 1.86, x * 0.2, h, r, k);
      b.capsule(0.012, h * 0.7, { x: x * 0.4 + 0.04 - Math.sin(r) * h * 0.45, y: 1.86 + Math.cos(r) * h * 0.45, z: x * 0.2 + 0.03, rz: r, color: tint(k, -0.18) });
    }
    for (const s of [-1, 1]) b.sphere(0.07, { x: s * 0.13 + 0.04, y: 1.72, z: 0.05, color: s > 0 ? '#ffe27a' : '#7fe0c0', finish: 'gloss', seg: 9 });
  },
  petBowl(b, c, _d, v) {
    b.lathe(
      [
        [0, 0],
        [0.88, 0],
        [0.92, 0.06],
        [0.74, 0.58],
        [0.68, 0.6],
        [0.6, 0.4],
        [0, 0.34],
      ],
      { sz: 0.7, color: c, top: tint(c, 0.08), finish: 'gloss', seg: 36 },
    );
    b.lathe(
      [
        [0.93, 0.03],
        [0.92, 0.1],
      ],
      { sz: 0.7, color: tint(c, -0.15), seg: 36 },
    );
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4;
      const r = Math.sqrt(i / 24) * 0.55;
      b.sphere(0.1, { x: Math.sin(a) * r, y: 0.55 + (1 - r) * 0.17, z: Math.cos(a) * r * 0.7, sy: 0.7, color: ['#b8733f', '#d99a5a', '#9a5a30'][i % 3], finish: 'satin', seg: 8 });
    }
    if (v === 1) for (const s of [-1, 0, 1]) icon(b, fishShape(0.32), s * 0.36, 0.28, 0.575 - Math.abs(s) * 0.06, W, { rz: 0 });
    else pawIcon(b, 0, 0.28, 0.585, 0.85, W);
  },
  fishSnacks(b, c, d) {
    on(b, 1.92, 0.975, d * 0.92, 0, 0, c, { r: 0.03, finish: 'satin' });
    on(b, 1.93, 0.22, d * 0.93, 0, 0, tint(c, 0.16), { r: 0.02, finish: 'satin' });
    const z = d * 0.46;
    b.shape(roundRectShape(0.9, 0.52, 0.22), 0.02, { x: -0.36, y: 0.6, z: z + 0.002, color: '#fffaf0', bevel: 0.006 });
    icon(b, fishShape(0.7), -0.34, 0.6, z + 0.025, tint(c, -0.06));
    b.sphere(0.03, { x: -0.56, y: 0.65, z: z + 0.06, color: W, seg: 6 });
    catFace(b, 0.55, 0.5, z + 0.02, 0.82);
    for (let i = 0; i < 4; i++) b.shape(fishShape(0.2), 0.02, { x: -0.72 + i * 0.27, y: 0.12, z: z + 0.012, color: W, bevel: 0.004 });
  },
  bone(b, c) {
    b.capsule(0.17, 0.9, { y: 0.36, rz: PI / 2, color: c, top: tint(c, 0.04), finish: 'fabric' });
    for (const s of [-1, 1]) for (const q of [-1, 1]) b.sphere(0.25, { x: s * 0.66, y: 0.36 + q * 0.14 + 0.01, z: q * 0.06, sz: 0.85, color: c, finish: 'fabric', seg: 15 });
    for (const s of [-1, 1]) b.sphere(0.17, { x: s * 0.17, y: 0.5, z: 0.16, sx: 1.25, sy: 0.8, sz: 0.5, rz: s * 0.35, color: '#4fa8e0', finish: 'satin', seg: 12 });
    b.sphere(0.08, { y: 0.48, z: 0.24, color: '#3f8fc8', finish: 'satin', seg: 9 });
    b.box(0.16, 0.42, 0.38, { y: 0.36, color: '#4fa8e0', r: 0.08, seg: 2, finish: 'satin' });
  },
  petBed(b, c) {
    b.torus(0.72, 0.27, { y: 0.3, rx: PI / 2, sx: 1.55, sy: 1.02, sz: 1.02, color: c, finish: 'fabric', seg: 44 });
    b.sphere(0.72, { y: 0.2, sx: 1.5, sy: 0.24, color: '#fff4e4', finish: 'fabric', seg: 26 });
    // somebody is asleep in it
    b.sphere(0.46, { x: 0.2, y: 0.42, sx: 1.25, sy: 0.68, sz: 0.95, color: INK, finish: 'satin', seg: 22 });
    b.sphere(0.27, { x: -0.42, y: 0.46, z: 0.18, sy: 0.88, color: INK, finish: 'satin', seg: 18 });
    for (const s of [-1, 1]) {
      b.cone(0.1, 0.2, { x: -0.42 + s * 0.15, y: 0.71, z: 0.16, rz: -s * 0.2, color: INK, seg: 4 });
      b.torus(0.045, 0.011, { x: -0.42 + s * 0.1, y: 0.47, z: 0.445, arc: PI, rz: PI, color: '#ffe27a', seg: 9 });
    }
    b.sphere(0.024, { x: -0.42, y: 0.41, z: 0.46, color: PINK, seg: 6 });
    b.tube([v3(0.66, 0.4, 0.1), v3(0.6, 0.42, 0.5), v3(0.1, 0.42, 0.62), v3(-0.2, 0.42, 0.56)], 0.075, { color: INK, finish: 'satin', seg: 14 });
    for (let i = 0; i < 7; i++) pawIcon(b, -1.05 + i * 0.35, 0.29, 1.0 - Math.pow(Math.abs(i - 3) / 3, 2) * 0.42, 0.34, W);
  },
  catTunnel(b, c) {
    for (let i = 0; i < 9; i++) b.torus(0.4, 0.08, { x: -1.2 + i * 0.3, y: 0.48, ry: PI / 2, color: i % 2 ? '#fff4dc' : c, finish: 'fabric', seg: 26 });
    b.cyl(0.42, 0.42, 2.5, { y: 0.48, rz: PI / 2, color: tint(c, -0.03), finish: 'fabric', seg: 26 });
    b.cyl(0.36, 0.36, 0.03, { x: 1.27, y: 0.48, rz: PI / 2, color: '#4a3a5c', seg: 22 });
    // a round window with a face in it
    b.torus(0.25, 0.045, { x: 0, y: 0.52, z: 0.42, color: GOLD, finish: 'satin', seg: 24 });
    b.cyl(0.25, 0.25, 0.02, { x: 0, y: 0.52, z: 0.42, rx: PI / 2, color: '#4a3a5c', seg: 22 });
    catFace(b, 0, 0.47, 0.43, 0.6, '#ffb86a');
    b.tube([v3(-1.28, 0.8, 0.2), v3(-1.36, 0.62, 0.24), v3(-1.34, 0.4, 0.24)], 0.015, { color: W, seg: 8 });
    b.sphere(0.09, { x: -1.34, y: 0.34, z: 0.24, color: RED, finish: 'fabric', seg: 10 });
  },
  kibble(b, c, d, v) {
    b.box(1.84, 1.76, d * 0.62, { y: 0.89, color: c, r: 0.2, seg: 4, finish: 'satin' });
    on(b, 1.88, 0.24, d * 0.64, 0, 1.745, tint(c, 0.12), { r: 0.06, finish: 'satin' });
    const z = d * 0.31;
    on(b, 1.86, 0.34, 0.03, 0, 1.36, tint(c, -0.12), { z: z - 0.012, r: 0.02 });
    b.cyl(0.52, 0.52, 0.04, { y: 0.8, z, rx: PI / 2, color: '#fffaf0', seg: 32 });
    if (v === 1) {
      icon(b, fishShape(0.76), 0, 0.82, z + 0.03, '#ff9f5c');
      b.sphere(0.035, { x: -0.24, y: 0.88, z: z + 0.07, color: INK, seg: 7 });
    } else catFace(b, 0, 0.76, z + 0.03, 1.25, v ? '#f0f0f6' : INK);
    for (let i = 0; i < 6; i++) b.sphere(0.075, { x: -0.68 + i * 0.27, y: 0.17 + (i % 2) * 0.05, z: z + 0.01, sz: 0.4, color: '#a8653a', finish: 'satin', seg: 9 });
    for (let i = 0; i < 3; i++) icon(b, heartShape(0.2), -0.45 + i * 0.45, 1.53, z + 0.012, W);
  },
  fishBowl(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.42, 0],
        [0.5, 0.05],
        [0.42, 0.1],
        [0, 0.1],
      ],
      { color: '#4fa8d8', finish: 'gloss', seg: 28 },
    );
    b.sphere(0.74, { y: 0.8, sy: 0.92, theta: [PI * 0.36, PI], color: '#9fe4ff', finish: 'glass', seg: 32 });
    b.cyl(0.66, 0.66, 0.02, { y: 1.06, color: '#c8f2ff', finish: 'glass', seg: 30 });
    for (let i = 0; i < 26; i++)
      b.sphere(0.075, {
        x: Math.sin(i * 2.4) * Math.sqrt(i / 26) * 0.42,
        y: 0.23 + ((i * 7) % 3) * 0.03,
        z: Math.cos(i * 2.4) * Math.sqrt(i / 26) * 0.42,
        color: ['#ff9fc0', '#ffe27a', '#8fd0ff', W][i % 4],
        finish: 'gloss',
        seg: 7,
      });
    tuft(b, 0.34, 0.24, -0.1, 0.2, 0.72, 5, LEAF);
    // the fish
    b.sphere(0.23, { x: -0.12, y: 0.74, z: 0.2, sx: 1.2, sy: 0.85, sz: 0.6, color: c, top: tint(c, 0.1), finish: 'gloss', seg: 18 });
    for (const s of [-1, 1]) b.sphere(0.13, { x: 0.25, y: 0.74 + s * 0.1, z: 0.2, sx: 1.2, sy: 0.6, sz: 0.25, rz: s * 0.7, color: tint(c, 0.08), finish: 'gloss', seg: 10 });
    b.sphere(0.1, { x: -0.1, y: 0.95, z: 0.2, sx: 1.2, sy: 0.7, sz: 0.25, color: tint(c, 0.08), seg: 9 });
    b.sphere(0.048, { x: -0.26, y: 0.79, z: 0.31, color: W, seg: 8 });
    b.sphere(0.028, { x: -0.275, y: 0.79, z: 0.345, color: INK, seg: 7 });
    for (const [x, y, r] of [
      [-0.42, 0.9, 0.04],
      [-0.38, 1.0, 0.028],
    ])
      b.sphere(r, { x, y, z: 0.22, color: W, finish: 'glass', seg: 8 });
    b.sphere(0.78, { y: 0.82, sy: 0.96, theta: [PI * 0.24, PI], color: '#eefaff', finish: 'glass', seg: 34 });
    b.torus(0.54, 0.05, { y: 1.38, rx: PI / 2, color: '#dff4ff', finish: 'gloss', seg: 34 });
  },
  catCave(b, c) {
    b.sphere(0.9, { y: 0.08, sy: 1.72, sz: 0.92, theta: [0, PI / 2], color: c, top: tint(c, 0.08), finish: 'fabric', seg: 34 });
    b.cyl(0.93, 0.95, 0.12, { y: 0.06, sz: 0.93, color: tint(c, -0.1), finish: 'fabric', seg: 34 });
    b.sphere(0.5, { y: 0.6, z: 0.52, sy: 1.02, sz: 0.55, color: '#3f3352', finish: 'fabric', seg: 26 });
    b.torus(0.5, 0.075, { y: 0.61, z: 0.68, rx: -0.12, color: W, finish: 'fabric', seg: 34 });
    for (const s of [-1, 1]) {
      b.cone(0.23, 0.42, { x: s * 0.46, y: 1.55, rz: -s * 0.42, sz: 0.6, color: c, finish: 'fabric', seg: 14 });
      b.cone(0.13, 0.26, { x: s * 0.46, y: 1.53, z: 0.09, rz: -s * 0.42, sz: 0.4, color: '#ffc4d0', finish: 'fabric', seg: 12 });
      // two eyes in the dark
      b.sphere(0.075, { x: s * 0.16, y: 0.64, z: 0.79, sz: 0.4, color: '#ffe27a', finish: 'glow', seg: 12 });
      b.sphere(0.035, { x: s * 0.16, y: 0.64, z: 0.82, sx: 0.5, sz: 0.4, color: '#1c1626', seg: 7 });
    }
    b.sphere(0.5, { y: 0.17, z: 0.5, sy: 0.2, sz: 0.5, color: '#fff4e4', finish: 'fabric', seg: 18 });
    icon(b, heartShape(0.24), 0, 1.36, 0.6, W, { rz: 0 });
  },
  aquarium(b, c, d) {
    on(b, 2.9, 0.2, d * 0.84, 0, 0, '#3a4058', { r: 0.04, finish: 'satin' });
    on(b, 2.76, 1.34, d * 0.72, 0, 0.2, c, { r: 0.02, finish: 'glass' });
    on(b, 2.7, 1.32, 0.04, 0, 0.2, '#3f9fd0', { z: -d * 0.34, r: 0 });
    for (let i = 0; i < 30; i++)
      b.sphere(0.11, { x: -1.25 + ((i * 0.618) % 1) * 2.5, y: 0.25 + ((i * 3) % 4) * 0.015, z: -0.4 + ((i * 0.377) % 1) * 1.05, sy: 0.6, color: ['#ffe0a8', '#ffd08a', '#fff0d0'][i % 3], seg: 7 });
    tuft(b, -1.02, 0.28, 0, 0.3, 0.95, 7, LEAF);
    tuft(b, 1.12, 0.28, -0.1, 0.24, 0.72, 6, '#8fcf4a');
    // a little castle and three fish
    for (const [x, h] of [
      [0.32, 0.5],
      [0.66, 0.68],
    ]) {
      b.cyl(0.15, 0.17, h, { x, y: 0.26 + h / 2, z: -0.1, color: '#d8c0f0', finish: 'satin', seg: 14 });
      b.cone(0.2, 0.26, { x, y: 0.39 + h, z: -0.1, color: '#ff8fae', finish: 'satin', seg: 14 });
      b.sphere(0.05, { x, y: 0.3 + h * 0.7, z: 0.05, sz: 0.4, color: '#5f4a7a', seg: 8 });
    }
    for (const [x, y, z, k, col] of [
      [-0.42, 1.02, 0.4, 1, '#ff8a3e'],
      [0.42, 1.28, 0.3, 0.75, '#ffe23a'],
      [-0.1, 0.62, 0.5, 0.7, '#ff7fae'],
    ] as const) {
      b.sphere(0.19 * k, { x, y, z, sx: 1.25, sy: 0.85, sz: 0.5, color: col, finish: 'gloss', seg: 14 });
      for (const s of [-1, 1]) b.sphere(0.1 * k, { x: x + 0.29 * k, y: y + s * 0.07 * k, z, sx: 1.2, sy: 0.6, sz: 0.3, rz: s * 0.7, color: tint(col, 0.1), finish: 'gloss', seg: 9 });
      b.box(0.05 * k, 0.28 * k, 0.03, { x: x + 0.03, y, z: z + 0.085 * k, color: W, r: 0.01 });
      b.sphere(0.032 * k, { x: x - 0.14 * k, y: y + 0.04 * k, z: z + 0.08 * k, color: INK, seg: 7 });
    }
    for (const [x, y] of [
      [-0.75, 0.9],
      [-0.7, 1.12],
      [-0.78, 1.32],
      [1.0, 1.2],
    ])
      b.sphere(0.04, { x, y, z: 0.45, color: W, finish: 'glass', seg: 8 });
    on(b, 2.9, 0.46, d * 0.84, 0, 1.52, '#3a4058', { r: 0.05, finish: 'satin' });
    on(b, 2.3, 0.05, 0.03, 0, 1.6, '#bff0ff', { z: d * 0.42, r: 0.02, finish: 'glow' });
    for (let i = 0; i < 3; i++) b.sphere(0.04, { x: 0.9 + i * 0.13, y: 1.82, z: d * 0.42, color: ['#7fe08a', '#ffd23a', RED][i], finish: 'glow', seg: 8 });
  },
  carrier(b, c, d) {
    const dd = d * 0.72;
    on(b, 2.8, 0.86, dd, 0, 0.02, tint(c, -0.03), { r: 0.17, seg: 4, finish: 'gloss' });
    on(b, 2.72, 0.92, dd * 0.94, 0, 0.92, W, { r: 0.2, seg: 4, finish: 'gloss' });
    on(b, 2.86, 0.09, dd + 0.05, 0, 0.86, tint(c, -0.16), { r: 0.03, finish: 'gloss' });
    // a flat rack on top so other things can stand on it
    on(b, 2.7, 0.1, dd * 0.9, 0, 1.88, c, { r: 0.04, finish: 'gloss' });
    const z = dd / 2;
    b.shape(roundRectShape(1.12, 1.22, 0.2), 0.05, { x: -0.62, y: 0.96, z: z - 0.02, color: '#4a3f60', bevel: 0.012 });
    catFace(b, -0.62, 0.78, z + 0.04, 1.2);
    for (let i = 0; i < 5; i++) b.capsule(0.026, 1.1, { x: -1.06 + i * 0.22, y: 0.96, z: z + 0.15, color: STEEL, finish: 'metal' });
    for (const y of [0.56, 1.36]) b.capsule(0.026, 1.0, { x: -0.62, y, z: z + 0.15, rz: PI / 2, color: STEEL, finish: 'metal' });
    b.sphere(0.07, { x: -0.1, y: 0.96, z: z + 0.15, color: RED, finish: 'gloss', seg: 9 });
    for (let k = 0; k < 4; k++) b.box(0.05, 0.3, 0.03, { x: 0.42 + k * 0.24, y: 1.62, z: z - 0.02, color: tint(W, -0.16), r: 0.02 });
    pawIcon(b, 0.78, 0.5, z + 0.005, 1.0, W);
    icon(b, heartShape(0.26), 0.78, 1.22, z - 0.02, c);
  },
  scratchPost(b, c) {
    on(b, 1.7, 0.16, 1.5, 0, 0, c, { r: 0.07, finish: 'fabric' });
    b.cyl(0.24, 0.24, 1.62, { y: 0.95, color: '#e0b878', finish: 'fabric', seg: 20 });
    for (let i = 0; i < 17; i++) b.torus(0.245, 0.032, { y: 0.22 + i * 0.09, rx: PI / 2, color: i % 2 ? '#d9ab66' : '#ecca92', finish: 'fabric', seg: 22 });
    b.cyl(0.74, 0.74, 0.16, { y: 1.82, color: c, finish: 'fabric', seg: 32 });
    b.torus(0.7, 0.1, { y: 1.92, rx: PI / 2, color: tint(c, 0.1), finish: 'fabric', seg: 32 });
    // the cat on top
    b.sphere(0.36, { x: 0.08, y: 2.14, sx: 1.2, sy: 0.8, color: INK, finish: 'satin', seg: 20 });
    b.sphere(0.25, { x: -0.18, y: 2.48, z: 0.16, color: INK, finish: 'satin', seg: 18 });
    for (const s of [-1, 1]) {
      b.cone(0.09, 0.18, { x: -0.18 + s * 0.14, y: 2.72, z: 0.14, rz: -s * 0.2, color: INK, seg: 4 });
      b.sphere(0.052, { x: -0.18 + s * 0.09, y: 2.51, z: 0.385, sz: 0.4, color: '#ffe27a', finish: 'gloss', seg: 9 });
      b.sphere(0.026, { x: -0.18 + s * 0.09, y: 2.51, z: 0.405, sx: 0.5, sz: 0.4, color: '#1c1626', seg: 6 });
    }
    b.sphere(0.022, { x: -0.18, y: 2.44, z: 0.405, color: PINK, seg: 6 });
    b.tube([v3(0.48, 2.1, 0), v3(0.72, 1.8, 0.2), v3(0.66, 1.42, 0.3), v3(0.76, 1.22, 0.26)], 0.055, { color: INK, finish: 'satin', seg: 16 });
    b.tube([v3(-0.6, 1.78, 0.3), v3(-0.62, 1.5, 0.32), v3(-0.6, 1.16, 0.3)], 0.013, { color: W, seg: 6 });
    b.sphere(0.13, { x: -0.6, y: 1.06, z: 0.3, color: RED, finish: 'fabric', seg: 12 });
  },
  birdcage(b, c) {
    b.cyl(0.8, 0.84, 0.22, { y: 0.11, color: '#fff4dc', top: W, finish: 'gloss', seg: 36 });
    b.torus(0.82, 0.05, { y: 0.24, rx: PI / 2, color: GOLD, finish: 'metal', seg: 38 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * PI * 2;
      const s = Math.sin(a);
      const k = Math.cos(a);
      b.tube([v3(s * 0.78, 0.22, k * 0.78), v3(s * 0.78, 1.7, k * 0.78), v3(s * 0.58, 2.24, k * 0.58), v3(s * 0.05, 2.55, k * 0.05)], 0.019, { color: GOLD, finish: 'metal', seg: 12 });
    }
    for (const [y, r] of [
      [0.95, 0.78],
      [1.7, 0.78],
    ])
      b.torus(r, 0.03, { y, rx: PI / 2, color: GOLD, finish: 'metal', seg: 38 });
    b.torus(0.13, 0.035, { y: 2.74, color: GOLD, finish: 'metal', seg: 18 });
    b.sphere(0.09, { y: 2.57, color: GOLD, finish: 'metal', seg: 12 });
    // a singing bird on its swing
    for (const s of [-1, 1]) b.capsule(0.014, 1.1, { x: s * 0.3, y: 1.55, color: '#e8bf8a' });
    b.capsule(0.035, 0.62, { y: 1.0, rz: PI / 2, color: '#e8bf8a', finish: 'satin' });
    b.sphere(0.25, { y: 1.24, sy: 1.1, color: c, top: tint(c, 0.08), finish: 'satin', seg: 18 });
    b.sphere(0.19, { y: 1.55, z: 0.05, color: c, finish: 'satin', seg: 16 });
    b.cone(0.055, 0.14, { y: 1.54, z: 0.27, rx: PI / 2, color: '#ff8a2e', seg: 8 });
    for (const s of [-1, 1]) {
      b.sphere(0.03, { x: s * 0.09, y: 1.61, z: 0.21, color: INK, finish: 'gloss', seg: 7 });
      b.sphere(0.15, { x: s * 0.22, y: 1.22, sx: 0.45, sy: 1.1, color: tint(c, -0.1), finish: 'satin', seg: 10 });
    }
    for (const r of [-0.35, 0, 0.35]) frond(b, 0, 1.7, 0, 0.17, r, tint(c, -0.06));
  },
  petSteps(b, c, d) {
    // two high at the left, one at the right, covered with carpet
    const dd = d * 0.86;
    on(b, 2.92, 0.9, dd, 0, 0, '#fff4e4', { r: 0.04, finish: 'satin' });
    on(b, 1.92, 0.95, dd, -0.5, 0.92, '#fff4e4', { r: 0.04, finish: 'satin' });
    on(b, 0.98, 0.1, dd + 0.05, 0.98, 0.885, c, { r: 0.04, finish: 'fabric' });
    on(b, 1.98, 0.12, dd + 0.05, -0.49, 1.86, c, { r: 0.04, finish: 'fabric' });
    const z = dd / 2;
    b.shape(roundRectShape(0.86, 1.1, 0.4), 0.04, { x: -0.72, y: 0.62, z, color: '#4a3f60', bevel: 0.01 });
    b.torus(0.12, 0.028, { x: -0.72, y: 1.42, z: z + 0.02, color: GOLD, finish: 'metal', seg: 16 });
    catFace(b, -0.72, 0.44, z + 0.05, 0.98);
    pawIcon(b, 0.62, 0.46, z + 0.005, 0.95, c);
    icon(b, heartShape(0.24), 0.08, 1.42, z + 0.005, PINK);
    for (const [x, y] of [
      [0.2, 0.36],
      [1.12, 0.62],
      [1.18, 0.2],
    ])
      pawIcon(b, x, y, z + 0.005, 0.36, tint(c, 0.12));
  },
  tinTower(b, c, _d, v) {
    // three big tins at the left, one at the right
    const e = v ? '#ffb52e' : '#ef7f9a';
    tinAt(b, -0.5, 0, 0.47, 0.985, c, 0);
    tinAt(b, -0.5, 0.99, 0.47, 0.985, e, 1);
    tinAt(b, -0.5, 1.98, 0.47, 0.985, '#7fbf6a', 0);
    tinAt(b, 0.5, 0, 0.47, 0.985, v ? '#8f7fe0' : '#5fc0b0', 1);
  },

  /* ================= garden shop ================= */
  seeds(b, c, d, v) {
    on(b, 0.9, 0.62, d * 0.9, 0, 0, '#d9a870', { r: 0.03, finish: 'satin' });
    on(b, 0.82, 0.36, d * 0.8, 0, 0.6, '#fffaf0', { r: 0.01 });
    on(b, 0.92, 0.05, d * 0.92, 0, 0.925, '#c98f58', { r: 0.02, finish: 'satin' });
    const z = d * 0.45;
    on(b, 0.62, 0.78, 0.04, 0, 0.08, c, { z: z + 0.015, r: 0.02, finish: 'satin' });
    on(b, 0.5, 0.44, 0.02, 0, 0.14, '#fffaf0', { z: z + 0.035, r: 0.02 });
    if (v === 1) {
      b.cone(0.1, 0.26, { y: 0.32, z: z + 0.06, rx: PI, sz: 0.4, color: '#ff8a2e', seg: 10 });
      for (const r of [-0.4, 0, 0.4]) frond(b, 0, 0.44, z + 0.06, 0.13, r, LEAF);
    } else bloom(b, 0, 0.36, z + 0.05, 0.14, v ? '#ff8fc0' : '#ffd23a', v ? '#ffe27a' : BROWN, 7);
    on(b, 0.4, 0.07, 0.015, 0, 0.7, W, { z: z + 0.035, r: 0 });
  },
  clayPots(b, c) {
    for (let i = 0; i < 3; i++) b.cyl(0.45 - i * 0.005, 0.445, 0.115, { y: 0.065 + i * 0.14, color: i % 2 ? tint(c, 0.12) : tint(c, 0.04), finish: 'satin', seg: 28 });
    b.cyl(0.33, 0.42, 0.55, { y: 0.7, color: c, top: tint(c, 0.06), finish: 'satin', seg: 28 });
    b.cyl(0.06, 0.06, 0.01, { y: 0.977, color: tint(c, -0.3), seg: 12 });
    smile(b, 0, 0.72, 0.375, 1);
  },
  succulent(b, c, _d, v) {
    clayPot(b, 0, 0, 0.36, 0.46, c);
    const g = ['#6fbf9a', '#8fc86a', '#a88fd0'][v];
    for (let ring = 0; ring < 3; ring++) {
      const n = [9, 7, 4][ring];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * PI * 2 + ring * 0.4;
        const r = [0.27, 0.17, 0.07][ring];
        b.sphere(0.125 - ring * 0.02, {
          x: Math.sin(a) * r,
          y: 0.52 + ring * 0.11,
          z: Math.cos(a) * r,
          sx: 0.72,
          sy: 1.15,
          sz: 0.55,
          ry: a,
          rx: 0.85 - ring * 0.3,
          color: g,
          top: tint(g, ring === 2 ? 0.2 : 0.1),
          finish: 'satin',
          seg: 9,
        });
      }
    }
    b.sphere(0.05, { y: 0.82, color: tint(g, 0.2), seg: 7 });
  },
  bulbs(b, c) {
    for (const [x, y, z, k] of [
      [-0.22, 0.2, 0.16, 1],
      [0.2, 0.19, 0.2, 0.95],
      [0, 0.2, -0.2, 1],
      [-0.02, 0.46, 0.1, 1.05],
      [0.24, 0.44, -0.08, 0.85],
      [-0.26, 0.45, -0.1, 0.85],
    ]) {
      b.sphere(0.2 * k, { x, y, z, sy: 0.95, color: c, top: tint(c, 0.12), finish: 'satin', seg: 13 });
      b.cone(0.07 * k, 0.17 * k, { x, y: y + 0.23 * k, z, color: '#a6cf6a', seg: 8 });
    }
    for (let i = 0; i < 10; i++)
      b.tube(
        [
          v3(Math.sin(i * 0.628) * 0.36, 0.03, Math.cos(i * 0.628) * 0.36),
          v3(Math.sin(i * 0.628 + 0.3) * 0.44, 0.34, Math.cos(i * 0.628 + 0.3) * 0.42),
          v3(Math.sin(i * 0.628 + 0.6) * 0.05, 0.74, Math.cos(i * 0.628 + 0.6) * 0.05),
        ],
        0.012,
        { color: '#ff7f5c', seg: 8 },
      );
    b.cyl(0.07, 0.07, 0.07, { y: 0.76, color: GOLD, finish: 'metal', seg: 10 });
    b.box(0.4, 0.2, 0.03, { y: 0.86, color: W, r: 0.02 });
    b.shape(leafShape(0.16), 0.02, { y: 0.86, z: 0.02, rz: 1.1, color: LEAF, bevel: 0.004 });
  },
  tulips(b, c) {
    clayPot(b, 0, 0, 0.36, 0.52, '#fff4e6');
    b.lathe(
      [
        [0.312, 0.16],
        [0.328, 0.28],
      ],
      { color: c, seg: 24 },
    );
    b.cyl(0.3, 0.3, 0.02, { y: 0.5, color: BROWN, seg: 18 });
    for (const [x, z, h, r] of [
      [-0.2, 0.08, 1.35, 0.14],
      [0.18, 0.1, 1.25, -0.16],
      [0, -0.08, 1.6, 0],
      [0.03, 0.2, 1.08, 0.02],
    ]) {
      b.capsule(0.024, h - 0.55, { x: x * 0.75, y: 0.5 + (h - 0.5) / 2, z, rz: r, color: LEAF });
      for (let k = 0; k < 4; k++)
        b.sphere(0.12, {
          x: x + Math.sin(k * 1.571) * 0.055,
          y: h + 0.03,
          z: z + Math.cos(k * 1.571) * 0.055,
          sx: 0.8,
          sy: 1.35,
          sz: 0.8,
          color: tint(c, k % 2 ? 0.06 : -0.02),
          top: tint(c, 0.14),
          finish: 'satin',
          seg: 10,
        });
    }
    for (const [x, r] of [
      [-0.12, 0.42],
      [0.14, -0.44],
      [0, 0.08],
    ])
      frond(b, x, 0.5, 0.18, 0.72, r, x ? LEAF : LEAF_D);
  },
  gnome(b, c) {
    for (const s of [-1, 1]) b.sphere(0.16, { x: s * 0.15, y: 0.1, z: 0.12, sy: 0.65, sz: 1.35, color: BROWN, finish: 'gloss', seg: 12 });
    b.lathe(
      [
        [0, 0.1],
        [0.36, 0.1],
        [0.38, 0.3],
        [0.26, 0.82],
        [0, 0.86],
      ],
      { color: tint(c, 0.12), finish: 'gloss', seg: 24 },
    );
    b.lathe(
      [
        [0.383, 0.34],
        [0.358, 0.46],
      ],
      { color: BROWN, finish: 'gloss', seg: 24 },
    );
    b.sphere(0.055, { y: 0.4, z: 0.37, color: GOLD, finish: 'metal', seg: 8 });
    b.sphere(0.24, { y: 0.95, color: '#ffd8bc', finish: 'satin', seg: 18 });
    b.sphere(0.25, { y: 0.78, z: 0.13, sy: 1.15, sz: 0.65, color: W, finish: 'satin', seg: 18 });
    b.cone(0.17, 0.34, { y: 0.54, z: 0.2, rx: PI, sz: 0.55, color: W, finish: 'satin', seg: 14 });
    b.sphere(0.07, { y: 0.96, z: 0.26, color: '#ffb098', finish: 'gloss', seg: 10 });
    for (const s of [-1, 1]) {
      b.sphere(0.03, { x: s * 0.1, y: 1.03, z: 0.215, color: INK, finish: 'gloss', seg: 7 });
      b.sphere(0.1, { x: s * 0.09, y: 0.88, z: 0.265, sy: 0.55, sz: 0.5, rz: -s * 0.3, color: W, finish: 'satin', seg: 10 });
      b.capsule(0.08, 0.26, { x: s * 0.34, y: 0.62, z: 0.08, rz: s * 0.35, color: tint(c, 0.12), finish: 'gloss' });
    }
    b.lathe(
      [
        [0.3, 1.02],
        [0.29, 1.12],
        [0.15, 1.5],
        [0.02, 1.84],
        [0, 1.85],
      ],
      { color: c, top: tint(c, 0.08), finish: 'gloss', seg: 24 },
    );
    b.torus(0.29, 0.035, { y: 1.05, rx: PI / 2, color: tint(c, -0.1), finish: 'gloss', seg: 24 });
    b.sphere(0.055, { y: 1.86, color: GOLD, finish: 'metal', seg: 8 });
  },
  sprayer(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.33, 0],
        [0.38, 0.06],
        [0.38, 0.72],
        [0.24, 1.02],
        [0.15, 1.12],
        [0, 1.12],
      ],
      { color: tint(c, 0.12), top: tint(c, 0.2), finish: 'gloss', seg: 24 },
    );
    b.lathe(
      [
        [0.384, 0.22],
        [0.384, 0.62],
      ],
      { color: '#fffaf0', seg: 24 },
    );
    for (const r of [-0.6, 0, 0.6]) frond(b, 0, 0.3, 0.385, 0.27, r, LEAF);
    b.cyl(0.17, 0.17, 0.14, { y: 1.18, color: c, finish: 'gloss', seg: 18 });
    b.box(0.52, 0.22, 0.24, { x: -0.06, y: 1.42, color: c, r: 0.07, seg: 2, finish: 'gloss' });
    b.cyl(0.07, 0.09, 0.14, { x: -0.38, y: 1.44, rz: PI / 2, color: '#ff8f3e', finish: 'gloss', seg: 12 });
    b.box(0.08, 0.34, 0.12, { x: -0.2, y: 1.2, rz: 0.35, color: '#ff8f3e', r: 0.03, finish: 'gloss' });
    b.box(0.26, 0.1, 0.2, { x: 0.14, y: 1.56, rz: -0.25, color: tint(c, -0.08), r: 0.04, finish: 'gloss' });
  },
  lantern(b, c) {
    const f = c === '#c9803e' ? ('metal' as const) : ('satin' as const);
    on(b, 0.82, 0.14, 0.78, 0, 0, c, { r: 0.03, finish: f });
    for (const [x, z] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ])
      on(b, 0.07, 1.32, 0.07, x * 0.34, 0.12, c, { z: z * 0.32, r: 0.015, finish: f });
    on(b, 0.64, 1.24, 0.6, 0, 0.14, '#fff6d8', { r: 0.01, finish: 'glass' });
    b.cyl(0.18, 0.18, 0.56, { y: 0.42, color: '#fff0d8', finish: 'satin', seg: 18 });
    b.sphere(0.075, { y: 0.84, sy: 1.8, color: '#ffc23e', finish: 'glow', seg: 10 });
    b.capsule(0.012, 0.06, { y: 0.72, color: INK });
    on(b, 0.84, 0.13, 0.8, 0, 1.42, c, { r: 0.03, finish: f });
    b.cyl(0.27, 0.5, 0.26, { y: 1.67, ry: PI / 4, color: c, finish: f, seg: 4 });
    on(b, 0.62, 0.19, 0.6, 0, 1.79, tint(c, 0.08), { r: 0.04, finish: f });
    for (const x of [-0.17, 0.17]) b.capsule(0.014, 1.1, { x, y: 0.78, z: 0.32, color: c, finish: f });
  },
  orchid(b, c) {
    clayPot(b, 0, 0, 0.38, 0.62, '#7fb0c8');
    b.lathe(
      [
        [0.32, 0.2],
        [0.34, 0.32],
      ],
      { color: W, seg: 24 },
    );
    b.cyl(0.32, 0.32, 0.02, { y: 0.6, color: BROWN, seg: 18 });
    for (const [r, k] of [
      [0.95, LEAF_D],
      [-0.95, LEAF],
      [0.5, LEAF],
      [-0.45, LEAF_D],
    ] as const)
      frond(b, 0, 0.6, 0.1, 0.58, r, k);
    for (const s of [-1, 1]) {
      const h = s > 0 ? 2.7 : 2.35;
      b.tube([v3(s * 0.05, 0.6, 0), v3(s * 0.12, 1.5, 0), v3(s * 0.02, h - 0.2, 0.06), v3(-s * 0.26, h, 0.12)], 0.024, { color: '#6faf5a', seg: 18 });
      for (let i = 0; i < 4; i++) {
        const x = s * (0.16 - i * 0.12);
        const y = h - 0.72 + i * 0.2;
        for (let k = 0; k < 5; k++)
          b.sphere(0.1, { x: x + Math.sin(k * 1.257) * 0.095, y: y + Math.cos(k * 1.257) * 0.095, z: 0.12 + i * 0.02, sz: 0.3, color: c, top: tint(c, 0.08), finish: 'satin', seg: 9 });
        b.sphere(0.052, { x, y: y - 0.02, z: 0.17 + i * 0.02, color: c === '#ffd05c' ? '#e8504f' : '#d8307f', seg: 8 });
      }
    }
  },
  sunflower(b, c) {
    clayPot(b, 0, 0, 0.36, 0.6, '#4fa0b0');
    b.lathe(
      [
        [0.305, 0.2],
        [0.325, 0.32],
      ],
      { color: '#ffe27a', seg: 24 },
    );
    b.cyl(0.3, 0.3, 0.02, { y: 0.58, color: BROWN, seg: 18 });
    b.capsule(0.05, 1.5, { y: 1.35, color: LEAF });
    for (const [y, r, k] of [
      [0.92, 0.95, 0.5],
      [1.2, -0.95, 0.52],
      [1.5, 0.9, 0.42],
    ])
      frond(b, 0, y, 0.06, k, r, y > 1.1 ? LEAF : LEAF_D);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * PI * 2;
      b.shape(leafShape(0.36), 0.03, { x: Math.sin(a) * 0.31, y: 2.44 + Math.cos(a) * 0.31, z: 0.1 + (i % 2) * 0.03, rz: -a, color: i % 2 ? c : tint(c, 0.1), bevel: 0.012, finish: 'satin' });
    }
    b.sphere(0.24, { y: 2.44, z: 0.14, sz: 0.45, color: '#7a4526', finish: 'satin', seg: 18 });
    smile(b, 0, 2.47, 0.25, 0.95, '#2a1a12');
    for (const s of [-1, 1]) b.sphere(0.035, { x: s * 0.15, y: 2.4, z: 0.225, sz: 0.4, color: '#ff9f7a', seg: 7 });
  },
  seedTray(b, c) {
    on(b, 1.9, 0.36, 1.16, 0, 0, c, { r: 0.05, finish: 'satin' });
    on(b, 1.94, 0.07, 1.2, 0, 0.33, tint(c, 0.1), { r: 0.03, finish: 'satin' });
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 2; k++) {
        const x = -0.69 + i * 0.46;
        const z = -0.28 + k * 0.56;
        on(b, 0.4, 0.05, 0.48, x, 0.37, BROWN, { z, r: 0.02 });
        const h = 0.28 + ((i * 3 + k * 2) % 4) * 0.06;
        b.capsule(0.02, h * 0.7, { x, y: 0.4 + h * 0.4, z, color: '#8fcf5a' });
        for (const s of [-1, 1]) b.sphere(0.12, { x: x + s * 0.1, y: 0.42 + h * 0.82, z, sy: 0.35, sz: 0.7, rz: s * 0.45, color: (i + k) % 2 ? LEAF : '#7fce52', finish: 'satin', seg: 9 });
      }
    b.box(0.03, 0.4, 0.03, { x: 0.84, y: 0.56, z: 0.5, color: '#e8bf8a', r: 0 });
    b.box(0.26, 0.17, 0.03, { x: 0.8, y: 0.76, z: 0.52, rz: 0.08, color: W, r: 0.02 });
    icon(b, heartShape(0.1), 0.8, 0.76, 0.54, RED, { d: 0.01 });
  },
  gardenTools(b, c, d) {
    // a wooden box with a flat lid; the handles stick out of the front
    on(b, 1.92, 0.82, d * 0.84, 0, 0, c, { r: 0.04, finish: 'satin' });
    on(b, 1.96, 0.16, d * 0.9, 0, 0.82, tint(c, 0.08), { r: 0.04, finish: 'satin' });
    const z = d * 0.42;
    for (const y of [0.27, 0.54]) on(b, 1.92, 0.02, 0.01, 0, y, tint(c, -0.16), { z: z + 0.003, r: 0 });
    // a trowel and a little rake hang on the front
    b.capsule(0.06, 0.24, { x: -0.48, y: 0.62, z: z + 0.06, color: RED, finish: 'gloss' });
    b.shape(leafShape(0.46), 0.03, { x: -0.48, y: 0.28, z: z + 0.05, rz: PI, color: STEEL, finish: 'metal', bevel: 0.015 });
    b.capsule(0.06, 0.24, { x: 0.02, y: 0.62, z: z + 0.06, color: '#4fa8e0', finish: 'gloss' });
    b.capsule(0.02, 0.22, { x: 0.02, y: 0.38, z: z + 0.06, color: STEEL, finish: 'metal' });
    b.box(0.34, 0.06, 0.05, { x: 0.02, y: 0.28, z: z + 0.06, color: STEEL, r: 0.02, finish: 'metal' });
    for (let i = 0; i < 4; i++) b.capsule(0.018, 0.13, { x: -0.11 + i * 0.087, y: 0.18, z: z + 0.07, color: STEEL, finish: 'metal' });
    // gloves
    b.sphere(0.15, { x: 0.58, y: 0.36, z: z + 0.04, sy: 1.3, sz: 0.4, color: '#ffd05c', finish: 'fabric', seg: 12 });
    for (let i = 0; i < 4; i++) b.capsule(0.042, 0.1, { x: 0.47 + i * 0.075, y: 0.56 + (i === 1 || i === 2 ? 0.03 : 0), z: z + 0.05, color: '#ffd05c', finish: 'fabric' });
    b.box(0.26, 0.12, 0.09, { x: 0.58, y: 0.16, z: z + 0.04, color: LEAF, r: 0.03, finish: 'fabric' });
  },
  hose(b, c) {
    for (let k = 0; k < 4; k++)
      for (let i = 0; i < 2; i++)
        b.torus(0.76 - i * 0.17, 0.085, { y: 0.09 + k * 0.165, z: (k % 2) * 0.02, x: (k % 2) * 0.02, rx: PI / 2, color: (k + i) % 2 ? c : tint(c, 0.1), finish: 'gloss', seg: 36 });
    b.tube([v3(0.74, 0.62, 0.2), v3(0.5, 0.74, 0.56), v3(0.12, 0.76, 0.6), v3(-0.18, 0.74, 0.5)], 0.08, { color: c, finish: 'gloss', seg: 14 });
    b.cyl(0.11, 0.11, 0.2, { x: -0.3, y: 0.74, z: 0.45, rz: PI / 2, ry: -0.35, color: '#ffb52e', finish: 'gloss', seg: 14 });
    b.cyl(0.16, 0.08, 0.22, { x: -0.5, y: 0.74, z: 0.37, rz: PI / 2, ry: -0.35, color: '#ff8a3e', finish: 'gloss', seg: 16 });
    b.lathe(
      [
        [0.5, 0.0],
        [0.5, 0.02],
      ],
      { color: INK, seg: 20 },
    );
  },
  flowerBox(b, c, d, v) {
    on(b, 2.86, 0.46, d * 0.7, 0, 0, c, { r: 0.06, finish: 'satin' });
    on(b, 2.92, 0.1, d * 0.76, 0, 0.4, tint(c, 0.08), { r: 0.04, finish: 'satin' });
    on(b, 2.7, 0.03, d * 0.6, 0, 0.485, BROWN, { r: 0.01 });
    for (let i = 0; i < 5; i++) icon(b, i % 2 ? heartShape(0.2) : disc(0.07), -1.05 + i * 0.525, 0.2, d * 0.35 + 0.01, v === 2 ? '#ff9f7a' : '#fff4dc');
    for (let i = 0; i < 16; i++) b.sphere(0.17, { x: -1.24 + (i % 8) * 0.355, y: 0.56, z: i < 8 ? 0.24 : -0.18, sy: 0.8, color: i % 3 ? LEAF : LEAF_D, finish: 'satin', seg: 9 });
    const cs = [
      ['#ff6f9f', W, '#ffd23a'],
      ['#b48af0', '#ff9fc0', W],
      ['#ff8a4a', '#ffd23a', '#ff5f6f'],
    ][v];
    for (let i = 0; i < 9; i++) bloom(b, -1.18 + i * 0.295, 0.72 + (i % 2) * 0.1, 0.36 - (i % 2) * 0.16, 0.16, cs[i % 3], cs[i % 3] === '#ffd23a' ? BROWN : '#ffd84a', 6);
  },
  wateringCan(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.56, 0],
        [0.6, 0.06],
        [0.54, 0.94],
        [0, 0.94],
      ],
      { x: 0.16, color: c, top: tint(c, 0.08), finish: 'gloss', seg: 30 },
    );
    b.torus(0.545, 0.045, { x: 0.16, y: 0.94, rx: PI / 2, color: tint(c, 0.1), finish: 'gloss', seg: 32 });
    b.cyl(0.5, 0.5, 0.02, { x: 0.16, y: 0.93, color: '#8fdcff', finish: 'gloss', seg: 28 });
    b.torus(0.595, 0.03, { x: 0.16, y: 0.2, rx: PI / 2, color: tint(c, -0.12), finish: 'gloss', seg: 32 });
    b.tube([v3(-0.34, 0.26, 0), v3(-0.58, 0.62, 0), v3(-0.7, 1.12, 0)], 0.085, { color: tint(c, -0.05), finish: 'gloss', seg: 12 });
    b.cyl(0.21, 0.09, 0.2, { x: -0.76, y: 1.24, rz: 0.4, color: GOLD, finish: 'metal', seg: 18 });
    b.tube([v3(0.68, 0.3, 0), v3(0.93, 0.7, 0), v3(0.78, 1.32, 0), v3(0.3, 1.62, 0), v3(-0.16, 1.3, 0), v3(-0.24, 0.94, 0)], 0.055, { color: tint(c, -0.1), finish: 'gloss', seg: 26 });
    bloom(b, 0.16, 0.54, 0.58, 0.24, W, '#ffd84a', 7);
    for (const s of [-1, 1]) b.shape(leafShape(0.24), 0.02, { x: 0.16 + s * 0.3, y: 0.42, z: 0.52, rz: s * 0.9, ry: s * 0.5, color: LEAF, bevel: 0.006 });
  },
  bonsai(b, c) {
    on(b, 1.36, 0.34, 0.92, 0, 0.08, c, { r: 0.1, seg: 3, finish: 'gloss' });
    on(b, 1.46, 0.08, 1.0, 0, 0.38, tint(c, 0.1), { r: 0.03, finish: 'gloss' });
    for (const s of [-1, 1]) on(b, 0.26, 0.1, 0.8, s * 0.42, 0, tint(c, -0.12), { r: 0.03 });
    b.sphere(0.6, { y: 0.42, sy: 0.22, sz: 0.68, color: '#7fbf5a', finish: 'fabric', seg: 20 });
    b.tube([v3(0.1, 0.44, 0), v3(-0.14, 0.76, 0.05), v3(0.16, 1.06, 0), v3(0.02, 1.4, 0)], 0.1, { color: '#8a5a3a', finish: 'satin', seg: 18 });
    b.tube([v3(-0.06, 0.82, 0.03), v3(-0.36, 0.98, 0.08), v3(-0.56, 1.02, 0.08)], 0.055, { color: '#8a5a3a', finish: 'satin', seg: 10 });
    b.tube([v3(0.14, 1.02, 0), v3(0.44, 1.12, 0.06), v3(0.6, 1.14, 0.06)], 0.05, { color: '#8a5a3a', finish: 'satin', seg: 10 });
    for (const [x, y, z, r] of [
      [-0.6, 1.14, 0.08, 0.26],
      [-0.34, 1.2, 0.02, 0.22],
      [0.62, 1.26, 0.06, 0.25],
      [0.4, 1.3, -0.06, 0.2],
      [0.02, 1.6, 0, 0.32],
      [-0.24, 1.5, 0.04, 0.23],
      [0.28, 1.52, 0.02, 0.23],
    ])
      b.sphere(r, { x, y, z, sy: 0.6, color: LEAF_D, top: '#7fcf6a', finish: 'fabric', seg: 14 });
    for (let i = 0; i < 9; i++) b.sphere(0.035, { x: Math.sin(i * 2.4) * 0.55, y: 1.36 + ((i * 0.37) % 1) * 0.36, z: 0.24, color: '#ffb8cc', seg: 6 });
  },
  terrarium(b, c) {
    b.cyl(0.78, 0.82, 0.16, { y: 0.08, color: '#b8834a', top: '#d9a870', finish: 'satin', seg: 34 });
    b.cyl(0.7, 0.7, 0.14, { y: 0.23, color: '#6b4a34', seg: 30 });
    b.sphere(0.66, { y: 0.3, sy: 0.22, theta: [0, PI / 2], color: '#7fbf5a', finish: 'fabric', seg: 24 });
    tuft(b, -0.3, 0.36, -0.05, 0.3, 0.72, 8, LEAF);
    tuft(b, 0.34, 0.36, 0.05, 0.22, 0.5, 6, '#a6d85a');
    b.cyl(0.07, 0.09, 0.26, { x: 0.05, y: 0.5, z: 0.32, color: '#fff4e4', seg: 12 });
    b.sphere(0.17, { x: 0.05, y: 0.6, z: 0.32, sy: 0.85, theta: [0, PI / 2], color: RED, finish: 'gloss', seg: 16 });
    for (const [x, y, z] of [
      [0.0, 0.7, 0.42],
      [0.12, 0.68, 0.43],
      [0.05, 0.74, 0.34],
    ])
      b.sphere(0.026, { x, y, z, color: W, seg: 6 });
    for (const [x, z, k] of [
      [-0.3, 0.42, '#a8a4b8'],
      [0.4, 0.38, '#c8c4d4'],
      [-0.14, 0.52, '#e0dcec'],
    ] as const)
      b.sphere(0.1, { x, y: 0.4, z, sy: 0.7, color: k, seg: 9 });
    b.lathe(
      [
        [0.72, 0.18],
        [0.74, 0.9],
        [0.56, 1.36],
        [0.26, 1.56],
        [0, 1.6],
      ],
      { color: tint(c, 0.25), finish: 'glass', seg: 34 },
    );
    b.torus(0.73, 0.035, { y: 0.2, rx: PI / 2, color: GOLD, finish: 'metal', seg: 34 });
    b.sphere(0.12, { y: 1.68, color: '#d9a870', finish: 'satin', seg: 12 });
  },
  fern(b, c) {
    clayPot(b, 0, 0, 0.52, 0.66, c);
    b.cyl(0.44, 0.44, 0.02, { y: 0.64, color: BROWN, seg: 20 });
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4;
      const r = 0.55 + ((i * 0.37) % 1) * 0.34;
      const top = 1.25 + ((i * 0.61) % 1) * 0.42;
      const sx = Math.sin(a);
      const cz = Math.cos(a) * 0.75;
      b.tube([v3(0, 0.62, 0), v3(sx * r * 0.45, top, cz * r * 0.45), v3(sx * r, top - 0.42, cz * r)], 0.018, { color: LEAF_D, seg: 10 });
      for (let k = 0; k < 6; k++) {
        const t = 0.35 + k * 0.125;
        const q = 1 - t;
        const x = 2 * q * t * sx * r * 0.45 * 1.6 + t * t * sx * r;
        const y = q * q * 0.62 + 2 * q * t * (top + 0.28) + t * t * (top - 0.42);
        const z = 2 * q * t * cz * r * 0.45 * 1.6 + t * t * cz * r;
        b.sphere(0.115 - k * 0.011, { x, y, z, sx: 1.25, sy: 0.4, sz: 1, rz: -sx * (0.6 - t), color: (i + k) % 3 ? LEAF : '#7fce5a', finish: 'satin', seg: 7 });
      }
    }
  },
  soilBag(b, c, d, v) {
    b.box(1.86, 1.74, d * 0.62, { y: 0.88, color: c, r: 0.2, seg: 4, finish: 'satin' });
    on(b, 1.88, 0.25, d * 0.64, 0, 1.735, tint(c, 0.16), { r: 0.06, finish: 'satin' });
    const z = d * 0.31;
    b.shape(roundRectShape(1.36, 1.08, 0.16), 0.03, { y: 0.84, z: z - 0.01, color: '#fff4dc', bevel: 0.01 });
    b.sphere(0.5, { y: 0.42, z: z + 0.01, sx: 1.1, sy: 0.45, sz: 0.12, theta: [0, PI / 2], color: BROWN, seg: 20 });
    b.capsule(0.03, 0.26, { y: 0.8, z: z + 0.05, color: LEAF });
    if (v === 1) bloom(b, 0, 1.08, z + 0.05, 0.2, '#ff8fae');
    else for (const s of [-1, 1]) b.shape(leafShape(0.4), 0.03, { x: s * 0.16, y: 1.02, z: z + 0.04, rz: -s * 0.75, color: s > 0 ? LEAF : '#8fd05a', bevel: 0.01 });
    for (let i = 0; i < 5; i++) b.sphere(0.04, { x: -0.5 + i * 0.25, y: 0.48 + (i % 2) * 0.05, z: z + 0.07, color: '#c98a5a', seg: 6 });
    on(b, 1.5, 0.05, 0.02, 0, 1.52, '#fff4dc', { z: z - 0.012, r: 0 });
  },
  birdhouse(b, c) {
    b.cyl(0.4, 0.44, 0.08, { y: 0.04, color: '#8a5a3a', finish: 'satin', seg: 24 });
    b.cyl(0.08, 0.08, 0.86, { y: 0.48, color: '#a5663a', finish: 'satin', seg: 12 });
    on(b, 1.3, 0.1, 1.2, 0, 0.88, '#a5663a', { r: 0.03, finish: 'satin' });
    on(b, 1.08, 1.0, 0.92, 0, 0.98, c, { r: 0.03, finish: 'satin' });
    for (let i = 0; i < 4; i++) on(b, 1.08 - i * 0.27, 0.15, 0.9, 0, 1.96 + i * 0.14, c, { r: 0 });
    for (const s of [-1, 1]) {
      b.box(1.04, 0.11, 1.2, { x: s * 0.36, y: 2.32, rz: -s * 0.8, color: '#5f8fb0', r: 0.03, finish: 'satin' });
      for (let i = 0; i < 3; i++) b.box(0.03, 0.03, 1.21, { x: s * (0.18 + i * 0.22), y: 2.56 - i * 0.225, rz: -s * 0.8, color: '#4a7490', r: 0 });
    }
    b.cyl(0.23, 0.23, 0.02, { y: 1.62, z: 0.46, rx: PI / 2, color: '#4a3040', seg: 24 });
    b.torus(0.24, 0.04, { y: 1.62, z: 0.47, color: '#fff4dc', finish: 'satin', seg: 26 });
    b.sphere(0.16, { y: 1.58, z: 0.47, sz: 0.6, color: '#5fb8f0', finish: 'satin', seg: 14 });
    b.cone(0.045, 0.12, { y: 1.57, z: 0.61, rx: PI / 2, color: '#ffa03e', seg: 8 });
    for (const s of [-1, 1]) b.sphere(0.026, { x: s * 0.07, y: 1.63, z: 0.56, color: INK, finish: 'gloss', seg: 6 });
    b.capsule(0.03, 0.24, { y: 1.26, z: 0.56, rx: PI / 2, color: '#a5663a', finish: 'satin' });
    for (const s of [-1, 1]) bloom(b, s * 0.4, 1.12, 0.48, 0.1, W);
    for (let i = 0; i < 7; i++) b.sphere(0.07, { x: -0.42 + i * 0.14, y: 1.02, z: 0.5, color: LEAF, seg: 7 });
  },
  barrow(b, c) {
    // a wheelbarrow full of plants
    b.lathe(
      [
        [0, 0.5],
        [0.5, 0.5],
        [0.86, 1.02],
        [0.9, 1.06],
        [0.82, 1.06],
        [0, 0.9],
      ],
      { x: -0.1, sx: 1.18, sz: 0.88, color: c, top: tint(c, 0.08), finish: 'gloss', seg: 32 },
    );
    b.torus(0.87, 0.045, { x: -0.1, y: 1.05, rx: PI / 2, sx: 1.18, sy: 0.88, color: tint(c, 0.12), finish: 'gloss', seg: 36 });
    b.torus(0.25, 0.08, { x: -0.98, y: 0.33, color: INK, finish: 'satin', seg: 26 });
    b.cyl(0.17, 0.17, 0.1, { x: -0.98, y: 0.33, rx: PI / 2, color: '#ffd23a', finish: 'gloss', seg: 18 });
    for (const s of [-1, 1]) {
      b.tube([v3(-0.98, 0.33, s * 0.12), v3(-0.3, 0.5, s * 0.4), v3(0.7, 0.72, s * 0.5), v3(1.16, 0.82, s * 0.5)], 0.045, { color: '#8a5a3a', finish: 'satin', seg: 16 });
      b.capsule(0.075, 0.24, { x: 1.27, y: 0.84, z: s * 0.5, rz: PI / 2 - 0.15, color: RED, finish: 'gloss' });
      b.capsule(0.045, 0.52, { x: 0.52, y: 0.33, z: s * 0.44, rz: 0.12, color: STEEL, finish: 'metal' });
    }
    b.sphere(0.8, { x: -0.1, y: 0.98, sx: 1.12, sy: 0.24, sz: 0.84, color: BROWN, finish: 'satin', seg: 24 });
    for (let i = 0; i < 11; i++)
      b.sphere(0.2, {
        x: -0.1 + Math.sin(i * 2.4) * Math.sqrt(i / 11) * 0.72,
        y: 1.2,
        z: Math.cos(i * 2.4) * Math.sqrt(i / 11) * 0.5,
        sy: 0.85,
        color: i % 2 ? LEAF : LEAF_D,
        finish: 'satin',
        seg: 10,
      });
    [
      [-0.72, 1.4, 0.24],
      [-0.32, 1.62, 0.1],
      [0.08, 1.44, 0.4],
      [0.38, 1.64, 0.06],
      [0.58, 1.36, 0.28],
      [-0.24, 1.32, 0.52],
    ].forEach(([x, y, z], i) => bloom(b, x, y, z, 0.2, ['#ff7fa8', '#ffd23a', W, '#b48af0', '#ff9f5c', '#ff7fa8'][i], i === 1 ? BROWN : '#ffd84a'));
  },
  potPyramid(b, c, _d, v) {
    for (const x of [-1, 0, 1]) potDown(b, x, 0, 0.475, 0.985, x ? c : tint(c, 0.12), x === 0);
    potDown(b, 0, 0.99, 0.475, 0.985, v ? CLAY : '#7fa8b8');
  },
  potSteps(b, c, d, v) {
    // a plant ladder: pots under the boards, two boards for more
    const dd = d * 0.8;
    on(b, 2.92, 0.08, dd, 0, 0, tint(c, -0.1), { r: 0.02, finish: 'satin' });
    on(b, 0.98, 0.09, dd, -0.98, 0.895, c, { r: 0.02, finish: 'satin' });
    on(b, 1.96, 0.09, dd, 0.48, 0.895, tint(c, -0.05), { r: 0.02, finish: 'satin' });
    on(b, 1.96, 0.1, dd, 0.48, 1.88, c, { r: 0.02, finish: 'satin' });
    for (const [x, h] of [
      [-1.42, 0.9],
      [-0.46, 1.9],
      [1.42, 1.9],
    ])
      for (const z of [-1, 1]) on(b, 0.08, h, 0.08, x, 0.02, tint(c, -0.12), { z: z * dd * 0.42, r: 0.02, finish: 'satin' });
    const pk = v ? ['#ffb8a8', W, '#a8c8d8'] : [CLAY, '#fff4e6', '#7fb0c8'];
    for (let i = 0; i < 3; i++) {
      clayPot(b, i - 1, 0.08, 0.27, 0.36, pk[i], 0.12);
      if (i === 1) bloom(b, 0, 0.62, 0.2, 0.17, '#ff8fae');
      else tuft(b, i - 1, 0.42, 0.12, 0.2, 0.34, 6, i ? '#8fd05a' : LEAF);
    }
    for (let i = 0; i < 2; i++) {
      clayPot(b, i, 0.985, 0.27, 0.36, pk[(i + 1) % 3], 0.12);
      if (i) bloom(b, 1, 1.54, 0.2, 0.17, '#ffd23a', BROWN);
      else tuft(b, 0, 1.33, 0.12, 0.2, 0.36, 6, LEAF);
    }
  },
};
