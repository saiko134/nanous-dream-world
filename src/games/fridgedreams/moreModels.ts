/**
 * Fridge Dreams — more groceries: the second half of the shopping list.
 * Same rules as models.ts: one cell = 1 unit, standing on y = 0, front towards
 * +z, and whatever others may stand on is flat and exactly as high as its cells.
 */
import * as THREE from 'three';
import { heartShape, roundRectShape, starShape } from '../../three/builder';
import { tint } from '../dreamrooms/items/kit';
import type { MoreGoodId } from './goods';
import { BROWN, CREAM, GOLD, LEAF, LEAF_D, PINK, RED, W, clear, disc, fishShape, icon, leafShape, snow, strawberry, v3, type B } from './parts';

export const MORE_COLORS: Record<MoreGoodId, string[]> = {
  avocado: ['#3f7d35'],
  pepper: ['#ef3340', '#ffc928', '#5cba45'],
  dip: ['#ffb84d', '#7fcf6a', '#ff8fa8'],
  waxCheese: ['#e8313f', '#ffb52e', '#7a55d8'],
  icePack: ['#58b8f5'],
  eggplant: ['#6a2f8f'],
  broccoli: ['#3f9f45'],
  asparagus: ['#7fc04a'],
  smoothie: ['#ff7fae', '#ffb02e', '#8fd15a', '#9a6cf0'],
  whipped: ['#4f8ff0', '#ff6f9f'],
  icedCoffee: ['#a8713f', '#d8a878', '#8fbf6a'],
  icedTea: ['#ff9d2e', '#58c48a', '#ef5a7a'],
  frozenFruit: ['#d8357f', '#ff9a2e', '#5a62e0'],
  snowman: ['#ef4a5a', '#3fa7e0'],
  grapes: ['#7a3fc0', '#9fcf4a'],
  radish: ['#e83e78'],
  kiwis: ['#8a5c34'],
  ravioli: ['#3aa06a', '#e8623f'],
  shrimp: ['#ff8a72'],
  donuts: ['#ff9ec4', '#7fc8f0'],
  sausages: ['#c9543f'],
  quiche: ['#f2c14a'],
  jelly: ['#ef3f5a', '#4fc36a', '#ff9a2e'],
  saladBowl: ['#6fc3e8'],
  lasagna: ['#e8623f', '#3f8f6a'],
  picnic: ['#c9925a'],
  keg: ['#c98b4e', '#a9683a'],
  cheeseTower: ['#ffc42e', '#ffdf8a'],
  sushiBoat: ['#b5723f'],
  castleCake: ['#ffb0cf', '#c3b0ff', '#a8e3d0'],
  lemonSet: ['#ffdc3b', '#ff8fae', '#8fdcae'],
  thermosSet: ['#e8475f', '#3f8fd8', '#4fae7a'],
  penguinIce: ['#2f3a5c'],
  snowCastle: ['#a8dcff', '#c9c0ff'],
  veggieBox: ['#d9a05c'],
  iceSandwich: ['#ff8fb8', '#7ccfb0'],
  dumplings: ['#e8475f'],
};

type Make = (b: B, c: string, d: number, v: number) => void;
const PI = Math.PI;

export const MORE_MODELS: Record<MoreGoodId, Make> = {
  /* --- one cell --- */
  avocado(b, c) {
    b.sphere(0.41, { y: 0.45, sy: 1.08, sz: 0.9, color: c, top: tint(c, 0.12), finish: 'satin', seg: 18 });
    b.sphere(0.35, { y: 0.44, z: 0.11, sy: 1.1, sz: 0.84, color: '#cfe67e', top: '#eef6b0', finish: 'satin', seg: 18 });
    b.sphere(0.16, { y: 0.35, z: 0.36, sz: 0.55, color: BROWN, top: tint(BROWN, 0.14), finish: 'gloss', seg: 14 });
    b.cyl(0.03, 0.04, 0.08, { y: 0.91, color: BROWN, seg: 6 });
  },
  pepper(b, c) {
    for (let i = 0; i < 4; i++) b.sphere(0.27, { x: Math.sin(i * 1.571 + 0.785) * 0.2, y: 0.41, z: Math.cos(i * 1.571 + 0.785) * 0.2, sy: 1.48, color: tint(c, -0.04), top: tint(c, 0.06), finish: 'gloss', seg: 14 });
    b.cyl(0.13, 0.15, 0.05, { y: 0.78, color: LEAF_D, seg: 8 });
    b.cyl(0.045, 0.06, 0.18, { y: 0.87, rz: 0.2, color: LEAF, seg: 7 });
    b.sphere(0.07, { x: -0.24, y: 0.6, z: 0.38, sy: 1.8, sz: 0.3, color: W, seg: 8 });
  },
  dip(b, c) {
    b.lathe([[0, 0], [0.35, 0], [0.37, 0.03], [0.43, 0.66], [0, 0.66]], { color: c, finish: 'satin' });
    b.cyl(0.455, 0.455, 0.12, { y: 0.72, color: W, finish: 'satin', seg: 24 });
    b.cyl(0.43, 0.45, 0.2, { y: 0.875, color: tint(c, 0.2), finish: 'gloss', seg: 24 });
    const chip = new THREE.Shape();
    chip.moveTo(-0.16, 0.13);
    chip.lineTo(0.16, 0.13);
    chip.lineTo(0, -0.17);
    icon(b, chip, 0, 0.36, 0.405, '#ffe08a', { rz: 0.25 });
    for (const [x, y] of [[-0.04, 0.4], [0.05, 0.36]]) icon(b, disc(0.022), x, y, 0.435, RED);
  },
  waxCheese(b, c) {
    for (const y of [0.245, 0.732]) {
      b.cyl(0.44, 0.44, 0.47, { y, color: c, finish: 'gloss', seg: 24 });
      b.cyl(0.35, 0.35, 0.486, { y, color: tint(c, 0.12), finish: 'gloss', seg: 22 });
      b.box(0.3, 0.2, 0.03, { y, z: 0.435, color: CREAM, r: 0.05 });
      icon(b, heartShape(0.12), 0, y, 0.45, c);
    }
  },
  icePack(b, c, d) {
    b.box(0.9, 0.93, d * 0.84, { y: 0.47, color: tint(c, 0.06), r: 0.16, seg: 3, finish: 'gloss' });
    b.box(0.74, 0.1, d * 0.7, { y: 0.925, color: tint(c, 0.18), r: 0.04, finish: 'satin' });
    b.box(0.92, 0.12, d * 0.5, { y: 0.47, color: tint(c, -0.1), r: 0.04 });
    b.shape(roundRectShape(0.56, 0.56, 0.16), 0.02, { y: 0.47, z: d * 0.415, color: W, bevel: 0.01 });
    snow(b, 0, 0.47, d * 0.45, 0.66, c);
  },

  /* --- standing tall --- */
  eggplant(b, c) {
    b.sphere(0.42, { y: 0.56, sy: 1.3, color: c, top: tint(c, 0.08), finish: 'gloss', seg: 20 });
    b.sphere(0.31, { y: 1.12, sy: 1.4, color: c, top: tint(c, 0.1), finish: 'gloss', seg: 18 });
    b.sphere(0.29, { y: 1.36, sy: 0.8, color: LEAF, top: '#7fd06a', finish: 'satin', seg: 12 });
    for (let i = 0; i < 5; i++) b.cone(0.11, 0.42, { x: Math.sin(i * 1.257) * 0.27, y: 1.17, z: Math.cos(i * 1.257) * 0.27, rx: PI + Math.cos(i * 1.257) * 0.2, rz: -Math.sin(i * 1.257) * 0.2, color: LEAF, seg: 6 });
    b.cyl(0.06, 0.08, 0.32, { x: 0.03, y: 1.7, rz: -0.2, color: LEAF_D, seg: 8 });
    b.sphere(0.07, { x: -0.18, y: 0.86, z: 0.34, sy: 3, sz: 0.3, color: tint(c, 0.4), seg: 8 });
  },
  broccoli(b, c) {
    b.cyl(0.17, 0.21, 0.9, { y: 0.45, color: '#a9d67c', top: '#c9e8a0', finish: 'satin', seg: 12 });
    for (const s of [-1, 1]) b.cyl(0.09, 0.11, 0.42, { x: s * 0.17, y: 0.92, rz: -s * 0.6, color: '#b7dd8a', seg: 8 });
    const heads: [number, number, number, number][] = [[-0.24, 1.18, 0.1, 0.2], [0.24, 1.18, 0.1, 0.2], [0, 1.14, 0.24, 0.2], [0, 1.2, -0.18, 0.22], [-0.17, 1.42, 0.08, 0.21], [0.17, 1.42, 0.08, 0.21], [0, 1.58, 0, 0.22], [0, 1.36, 0.2, 0.19]];
    for (const [x, y, z, r] of heads) {
      b.sphere(r, { x, y, z, color: tint(c, -0.05), top: tint(c, 0.1), finish: 'fabric', seg: 9 });
      for (let i = 0; i < 4; i++) b.sphere(r * 0.4, { x: x + Math.sin(i * 1.7) * r * 0.72, y: y + r * 0.45, z: z + Math.cos(i * 1.7) * r * 0.72, color: tint(c, 0.13), finish: 'fabric', seg: 6 });
    }
  },
  asparagus(b, c) {
    const at: [number, number][] = [[0, 0.24], [-0.23, 0.13], [0.23, 0.13], [-0.13, -0.05], [0.13, -0.05], [-0.26, -0.18], [0.26, -0.18], [0, -0.2]];
    at.forEach(([x, z], i) => {
      const h = 1.5 + (i % 3) * 0.08;
      b.cyl(0.095, 0.105, h, { x, y: h / 2 + 0.02, z, color: '#e9f2c4', top: c, finish: 'satin', seg: 9 });
      b.sphere(0.115, { x, y: h + 0.11, z, sy: 2, color: tint(c, -0.1), top: '#7a5a9a', finish: 'satin', seg: 9 });
      for (let k = 0; k < 2; k++) b.sphere(0.05, { x: x + (k ? 0.05 : -0.05), y: h * (0.62 + k * 0.2), z: z + 0.09, sy: 1.8, color: tint(c, -0.16), seg: 6 });
    });
    for (const y of [0.42, 1.12]) b.cyl(0.41, 0.41, 0.16, { y, sz: 0.82, color: y < 1 ? '#5a7ff0' : RED, finish: 'satin', seg: 18 });
  },
  smoothie(b, c) {
    b.lathe([[0, 0], [0.29, 0], [0.31, 0.04], [0.41, 1.3], [0, 1.3]], { color: c, top: tint(c, 0.16), finish: 'gloss' });
    b.lathe([[0.352, 0.5], [0.392, 0.94]], { color: W, finish: 'satin' });
    b.cyl(0.44, 0.44, 0.09, { y: 1.33, color: W, finish: 'satin', seg: 24 });
    b.sphere(0.41, { y: 1.36, sy: 0.72, theta: [0, PI / 2], color: '#f2fbff', finish: 'glass', seg: 20 });
    b.sphere(0.26, { y: 1.36, sy: 0.7, color: W, seg: 12 });
    strawberry(b, 0.12, 1.55, 0.12, 0.09);
    b.cyl(0.045, 0.045, 0.86, { x: -0.1, y: 1.55, rz: 0.1, color: RED, seg: 8 });
    icon(b, heartShape(0.28), 0, 0.72, 0.385, c);
  },
  whipped(b, c) {
    b.lathe([[0, 0], [0.37, 0], [0.41, 0.05], [0.41, 1.22], [0.33, 1.36], [0, 1.36]], { color: c, finish: 'gloss' });
    b.lathe([[0.417, 0.34], [0.417, 1.0]], { color: W, finish: 'satin' });
    b.cyl(0.24, 0.32, 0.14, { y: 1.42, color: '#e9edf5', finish: 'metal', seg: 18 });
    b.cyl(0.13, 0.2, 0.22, { y: 1.58, color: RED, finish: 'satin', seg: 14 });
    b.cone(0.11, 0.28, { y: 1.82, color: W, seg: 10 });
    // a swirl of cream on the label
    for (const [y, r] of [[0.55, 0.2], [0.68, 0.15], [0.79, 0.1], [0.87, 0.055]]) b.sphere(r, { y, z: 0.4, sy: 0.55, sz: 0.35, color: tint(c, 0.28), top: W, finish: 'satin', seg: 12 });
    b.sphere(0.055, { y: 0.92, z: 0.43, color: RED, finish: 'gloss', seg: 8 });
  },
  icedCoffee(b, c) {
    b.lathe([[0, 0], [0.33, 0], [0.35, 0.04], [0.43, 1.7], [0, 1.7]], { color: c, top: tint(c, 0.26), finish: 'gloss' });
    b.lathe([[0.386, 0.5], [0.42, 1.1]], { color: CREAM, finish: 'fabric' });
    b.cyl(0.46, 0.46, 0.16, { y: 1.77, color: W, finish: 'satin', seg: 24 });
    b.cyl(0.4, 0.44, 0.13, { y: 1.91, color: W, top: '#f3efff', finish: 'satin', seg: 24 });
    b.sphere(0.15, { y: 0.8, z: 0.385, sx: 0.8, sy: 1.15, sz: 0.4, rz: 0.4, color: '#6b3f22', finish: 'gloss', seg: 12 });
    b.box(0.025, 0.24, 0.02, { y: 0.8, z: 0.45, rz: 0.4, color: '#caa27a', r: 0.008 });
    for (const [x, y] of [[-0.2, 1.35], [0.12, 1.42], [0.24, 1.26]]) b.box(0.15, 0.15, 0.06, { x, y, z: 0.385, rz: x * 2, color: tint(c, 0.32), r: 0.03, finish: 'gloss' });
  },
  icedTea(b, c, d) {
    b.box(0.92, 2.97, d * 0.94, { y: 1.485, color: c, r: 0.04, finish: 'satin' });
    b.box(0.93, 0.62, d * 0.945, { y: 2.56, color: W, r: 0.04, finish: 'satin' });
    b.box(0.93, 0.12, d * 0.945, { y: 0.2, color: W, r: 0.02, finish: 'satin' });
    b.box(0.6, 0.1, 0.02, { y: 2.66, z: d * 0.475, color: c, r: 0 });
    b.box(0.42, 0.08, 0.02, { y: 2.48, z: d * 0.475, color: LEAF, r: 0 });
    // a slice of lemon and some leaves
    icon(b, disc(0.33), 0, 1.5, d * 0.47, '#ffe23a');
    icon(b, disc(0.27), 0, 1.5, d * 0.485, W, { d: 0.02 });
    for (let i = 0; i < 6; i++) b.sphere(0.1, { x: Math.sin(i * 1.047) * 0.14, y: 1.5 + Math.cos(i * 1.047) * 0.14, z: d * 0.5, sx: 0.62, sy: 1.1, sz: 0.2, rz: -i * 1.047, color: '#ffd92e', seg: 8 });
    icon(b, leafShape(0.44), -0.2, 1.02, d * 0.475, LEAF, { rz: 0.7 });
    icon(b, leafShape(0.44), 0.18, 0.94, d * 0.475, LEAF_D, { rz: -0.6 });
    for (const [x, y] of [[0.25, 2.0], [-0.28, 1.98], [0.05, 0.56]]) icon(b, disc(0.05), x, y, d * 0.475, W, { d: 0.015 });
  },
  frozenFruit(b, c, d) {
    b.box(0.88, 1.52, d * 0.66, { y: 0.78, color: c, r: 0.2, seg: 4, finish: 'gloss' });
    b.box(0.86, 0.3, 0.14, { y: 1.66, color: W, r: 0.04 });
    for (let i = 0; i < 5; i++) b.box(0.05, 0.26, 0.15, { x: -0.32 + i * 0.16, y: 1.67, color: tint(c, 0.1), r: 0 });
    b.box(0.6, 0.66, 0.05, { y: 0.72, z: d * 0.32, color: W, r: 0.12 });
    strawberry(b, -0.12, 0.6, d * 0.36, 0.12);
    b.sphere(0.1, { x: 0.14, y: 0.58, z: d * 0.36, sz: 0.6, color: '#4a62e0', finish: 'gloss', seg: 10 });
    b.sphere(0.1, { x: 0.02, y: 0.82, z: d * 0.36, sz: 0.6, color: '#ff9a2e', finish: 'gloss', seg: 10 });
    snow(b, 0, 1.28, d * 0.34, 0.36);
  },
  snowman(b, c) {
    b.lathe([[0, 0], [0.24, 0], [0.42, 0.4], [0, 0.4]], { color: c, finish: 'gloss', seg: 20 });
    b.cyl(0.445, 0.445, 0.05, { y: 0.41, color: W, finish: 'satin', seg: 20 });
    b.sphere(0.37, { y: 0.72, sy: 0.95, color: '#eef6ff', top: W, finish: 'satin', seg: 18 });
    b.sphere(0.28, { y: 1.25, color: '#eef6ff', top: W, finish: 'satin', seg: 16 });
    b.torus(0.22, 0.07, { y: 1.03, rx: PI / 2, color: c, finish: 'fabric', seg: 18 });
    b.box(0.11, 0.28, 0.06, { x: 0.16, y: 0.9, z: 0.28, rz: -0.15, color: c, r: 0.03, finish: 'fabric' });
    for (const s of [-1, 1]) b.sphere(0.035, { x: s * 0.1, y: 1.32, z: 0.25, color: '#241a30', finish: 'gloss', seg: 7 });
    b.cone(0.045, 0.2, { y: 1.24, z: 0.35, rx: PI / 2, color: '#ff8a2e', seg: 8 });
    for (const y of [0.64, 0.8]) b.sphere(0.035, { y, z: 0.355, color: '#241a30', seg: 7 });
    b.cyl(0.29, 0.29, 0.05, { y: 1.5, color: '#3a2f55', seg: 18 });
    b.cyl(0.19, 0.21, 0.3, { y: 1.67, color: '#3a2f55', finish: 'satin', seg: 16 });
    b.cyl(0.215, 0.215, 0.07, { y: 1.57, color: c, seg: 16 });
  },

  /* --- wide and low --- */
  grapes(b, c) {
    b.box(1.84, 0.08, 1.04, { y: 0.04, color: W, r: 0.04, finish: 'gloss' });
    const rows: [number, number, number][] = [[0.22, 6, 0], [0.42, 5, 0.05], [0.62, 3, 0.1]];
    for (const [y, n, dz] of rows)
      for (const z of [0.24, -0.12])
        for (let i = 0; i < n; i++) b.sphere(0.155, { x: 0.12 + (i - (n - 1) / 2) * 0.26, y, z: z - dz + (i % 2) * 0.04, color: tint(c, -0.05 + ((i * 3) % 4) * 0.025), top: tint(c, 0.14), finish: 'gloss', seg: 10 });
    b.tube([v3(-0.2, 0.7, -0.05), v3(-0.5, 0.8, 0), v3(-0.76, 0.7, 0.05)], 0.035, { color: '#8a6a3a', seg: 10 });
    b.shape(leafShape(0.5), 0.04, { x: -0.52, y: 0.62, z: 0.18, rz: 1.2, rx: -0.3, color: LEAF, bevel: 0.015 });
  },
  radish(b, c, d) {
    for (const [x, z] of [[-0.6, 0.24], [-0.2, 0.3], [0.2, 0.3], [0.6, 0.24], [-0.4, -0.2], [0, -0.16], [0.4, -0.2]]) {
      b.sphere(0.21, { x, y: 0.24, z: d * z, sy: 1.02, color: '#fff2f6', top: c, finish: 'gloss', seg: 13 });
      b.sphere(0.2, { x, y: 0.29, z: d * z, color: c, finish: 'gloss', seg: 12 });
      for (let i = 0; i < 3; i++) b.sphere(0.1, { x: x + (i - 1) * 0.08, y: 0.68, z: d * z - 0.05, sy: 2.3, sz: 0.4, rz: -(i - 1) * 0.4, color: i % 2 ? LEAF : LEAF_D, top: '#7fd06a', finish: 'satin', seg: 8 });
    }
    b.box(1.5, 0.1, d * 0.72, { y: 0.49, color: '#5a7ff0', r: 0.05, finish: 'satin' });
  },
  kiwis(b, c, d) {
    b.box(1.88, 0.34, d * 0.94, { y: 0.17, color: '#4fae5a', top: '#7fd06a', r: 0.06, finish: 'satin' });
    for (let i = 0; i < 4; i++) {
      const x = -0.66 + i * 0.44;
      b.sphere(0.2, { x, y: 0.52, z: -0.18, sy: 1.15, color: c, finish: 'fabric', seg: 12 });
      if (i % 2) b.sphere(0.21, { x, y: 0.52, z: 0.26, sy: 1.12, color: c, top: tint(c, 0.08), finish: 'fabric', seg: 12 });
      else {
        b.cyl(0.215, 0.215, 0.2, { x, y: 0.52, z: 0.26, rx: PI / 2, color: c, finish: 'fabric', seg: 16 });
        b.cyl(0.19, 0.19, 0.04, { x, y: 0.52, z: 0.36, rx: PI / 2, color: '#8fd14a', finish: 'gloss', seg: 16 });
        b.cyl(0.07, 0.07, 0.05, { x, y: 0.52, z: 0.365, rx: PI / 2, color: '#f6ffd8', seg: 10 });
        for (let k = 0; k < 7; k++) b.sphere(0.016, { x: x + Math.sin(k * 0.898) * 0.11, y: 0.52 + Math.cos(k * 0.898) * 0.11, z: 0.385, color: '#241a30', seg: 5 });
      }
    }
    clear(b, 1.84, 0.6, d * 0.9, 0.64);
    b.box(1.88, 0.045, d * 0.94, { y: 0.957, color: '#d6f2c0', r: 0.02 });
  },
  ravioli(b, c, d) {
    b.box(1.88, 0.32, d * 0.94, { y: 0.16, color: c, r: 0.06, finish: 'satin' });
    for (let i = 0; i < 4; i++)
      for (const [z, y] of [[0.24, 0.52], [-0.2, 0.56]]) {
        const x = -0.66 + i * 0.44;
        b.box(0.37, 0.37, 0.14, { x, y, z: d * z, rz: (i % 2 ? 1 : -1) * 0.08, color: '#f7dd94', r: 0.05, finish: 'satin' });
        b.sphere(0.12, { x, y, z: d * z + 0.05, sz: 0.6, color: '#ffecb0', seg: 10 });
      }
    b.box(0.6, 0.2, 0.03, { y: 0.16, z: d * 0.475, color: CREAM, r: 0.05 });
    icon(b, leafShape(0.18), 0, 0.16, d * 0.495, LEAF, { rz: 1.2 });
    clear(b, 1.84, 0.62, d * 0.9, 0.63);
    b.box(1.88, 0.05, d * 0.94, { y: 0.955, color: tint(c, 0.1), r: 0.02 });
  },
  shrimp(b, c, d) {
    b.box(1.9, 0.26, d * 0.94, { y: 0.13, color: '#dff0ff', r: 0.06 });
    for (let i = 0; i < 9; i++) b.box(0.22, 0.18, 0.24, { x: -0.76 + (i % 5) * 0.38, y: 0.29, z: d * (i < 5 ? 0.3 : -0.2), ry: i, rz: i * 0.4, color: '#dff4ff', top: W, r: 0.05, finish: 'gloss' });
    for (let i = 0; i < 3; i++) {
      const x = -0.58 + i * 0.58;
      b.torus(0.17, 0.09, { x, y: 0.58, z: 0.16, arc: PI * 1.35, rz: -0.5, color: c, top: tint(c, 0.12), finish: 'gloss', seg: 18 });
      for (let k = 0; k < 4; k++) b.torus(0.095, 0.014, { x: x + Math.cos(k * 0.85 + 0.1) * 0.17, y: 0.58 + Math.sin(k * 0.85 + 0.1) * 0.17, z: 0.16, ry: PI / 2, rx: -(k * 0.85 + 0.1), color: '#ffe0d6', seg: 10 });
      b.sphere(0.022, { x: x + 0.22, y: 0.56, z: 0.26, color: '#241a30', seg: 6 });
    }
    clear(b, 1.86, 0.66, d * 0.9, 0.61);
    b.box(1.9, 0.05, d * 0.94, { y: 0.955, color: '#3fa0d8', r: 0.02 });
  },
  iceSandwich(b, c, d) {
    b.box(1.9, 0.975, d * 0.95, { y: 0.487, color: c, r: 0.04, finish: 'satin' });
    b.box(1.91, 0.18, d * 0.955, { y: 0.86, color: W, r: 0.03 });
    for (const [x, y, rz] of [[-0.42, 0.42, 0.12], [0.36, 0.38, -0.1]]) {
      b.box(0.62, 0.13, 0.08, { x, y: y + 0.15, z: d * 0.48, rz, color: '#6b3f22', r: 0.04, finish: 'satin' });
      b.box(0.58, 0.2, 0.07, { x, y, z: d * 0.48, rz, color: CREAM, r: 0.03, finish: 'gloss' });
      b.box(0.62, 0.13, 0.08, { x, y: y - 0.15, z: d * 0.48, rz, color: '#6b3f22', r: 0.04, finish: 'satin' });
    }
    snow(b, 0.8, 0.62, d * 0.485, 0.3);
    snow(b, -0.82, 0.18, d * 0.485, 0.24);
  },
  donuts(b, c, d) {
    b.box(2.86, 0.22, d * 0.94, { y: 0.11, color: c, r: 0.05, finish: 'satin' });
    const cols = ['#ff8fbf', '#7a4326', '#ffe08a', '#a9c8ff', '#fff4f8'];
    cols.forEach((col, i) => {
      const x = -1.1 + i * 0.55;
      b.torus(0.18, 0.115, { x, y: 0.55, z: 0.08, color: '#e0a052', finish: 'satin', seg: 18 });
      b.torus(0.18, 0.1, { x, y: 0.55, z: 0.13, color: col, top: tint(col, 0.08), finish: 'gloss', seg: 18 });
      for (let k = 0; k < 6; k++) b.box(0.055, 0.02, 0.02, { x: x + Math.sin(k * 1.047) * 0.18, y: 0.55 + Math.cos(k * 1.047) * 0.18, z: 0.235, rz: k * 1.9, color: ['#ffd23a', W, '#6fd0ff'][k % 3], r: 0 });
    });
    clear(b, 2.8, 0.74, d * 0.9, 0.58);
    b.box(2.86, 0.05, d * 0.94, { y: 0.955, color: tint(c, -0.08), r: 0.02 });
    icon(b, heartShape(0.16), 0, 0.11, d * 0.475, W);
  },
  sausages(b, c, d) {
    b.box(2.88, 0.14, d * 0.94, { y: 0.07, color: W, r: 0.04 });
    for (const [y, z] of [[0.33, 0.24], [0.33, -0.22], [0.66, 0.02]]) b.capsule(0.18, 2.2, { y, z: d * z, rz: PI / 2, color: tint(c, -0.05), top: tint(c, 0.1), finish: 'gloss' });
    for (const x of [-0.85, 0, 0.85]) b.sphere(0.05, { x, y: 0.42, z: d * 0.24 + 0.15, sx: 2.4, sz: 0.3, color: '#ffb59a', seg: 7 });
    clear(b, 2.84, 0.76, d * 0.9, 0.55);
    b.box(2.88, 0.06, d * 0.94, { y: 0.947, color: RED, r: 0.02 });
    b.box(0.86, 0.42, 0.03, { y: 0.52, z: d * 0.455, color: '#ffe08a', r: 0.1 });
    icon(b, starShape(0.15, 0.07), 0, 0.52, d * 0.48, RED);
  },
  lasagna(b, c, d) {
    b.box(2.8, 0.8, d * 0.9, { y: 0.41, color: W, r: 0.12, seg: 3, finish: 'gloss' });
    // a window in the dish shows the layers
    const L: [number, string][] = [[0.2, c], [0.33, '#ffe9b0'], [0.44, RED], [0.55, '#ffe9b0'], [0.66, '#ffcf4a']];
    for (const [y, col] of L) b.box(2.3, 0.1, 0.05, { y, z: d * 0.445, color: col, r: 0.02, finish: 'satin' });
    for (const s of [-1, 1]) b.box(0.1, 0.16, d * 0.34, { x: s * 1.41, y: 0.66, color: '#dfe5ef', r: 0.04, finish: 'gloss' });
    b.box(2.86, 0.16, d * 0.94, { y: 0.895, color: '#dfe5ef', r: 0.05, finish: 'metal' });
    for (let i = 0; i < 7; i++) b.box(0.05, 0.1, 0.02, { x: -1.2 + i * 0.4, y: 0.89, z: d * 0.47, rz: 0.2, color: W, r: 0 });
  },
  quiche(b, c) {
    b.cyl(0.92, 0.78, 0.44, { y: 0.24, sx: 1.52, color: W, finish: 'gloss', seg: 34 });
    for (let i = 0; i < 26; i++) b.sphere(0.12, { x: Math.sin(i * 0.2417) * 0.88 * 1.52, y: 0.5, z: Math.cos(i * 0.2417) * 0.88, sx: 1.2, sy: 0.8, color: '#dc9a48', top: '#f3bd6c', finish: 'satin', seg: 8 });
    b.cyl(0.82, 0.82, 0.12, { y: 0.5, sx: 1.54, color: c, top: tint(c, 0.1), finish: 'satin', seg: 34 });
    for (const [x, z] of [[-0.75, 0.3], [-0.15, 0.52], [0.6, 0.38], [0.3, -0.1], [-0.45, -0.2], [0.95, -0.05]]) {
      b.sphere(0.13, { x, y: 0.58, z, sy: 0.6, color: RED, finish: 'gloss', seg: 10 });
      b.sphere(0.09, { x: x + 0.2, y: 0.58, z: z + 0.05, sx: 1.7, sy: 0.3, ry: x, color: LEAF, seg: 8 });
    }
  },
  dumplings(b, c, d) {
    b.box(2.88, 0.24, d * 0.94, { y: 0.12, color: c, r: 0.05, finish: 'gloss' });
    for (let i = 0; i < 5; i++) {
      const x = -1.08 + i * 0.54;
      b.sphere(0.23, { x, y: 0.46, z: 0.14, sy: 0.95, color: '#f6ead2', top: W, finish: 'satin', seg: 14 });
      b.cone(0.13, 0.2, { x, y: 0.72, z: 0.14, color: W, seg: 8 });
      for (let k = 0; k < 4; k++) b.capsule(0.018, 0.16, { x: x + (k - 1.5) * 0.07, y: 0.62, z: 0.3, rz: -(k - 1.5) * 0.3, color: '#e3d2b2' });
    }
    clear(b, 2.84, 0.72, d * 0.9, 0.58);
    b.box(2.88, 0.05, d * 0.94, { y: 0.955, color: '#8fd0ff', r: 0.02 });
    for (const x of [-1.1, 1.1]) snow(b, x, 0.12, d * 0.48, 0.24);
    icon(b, disc(0.075), 0, 0.12, d * 0.475, GOLD);
  },

  /* --- big things --- */
  jelly(b, c) {
    b.lathe([[0, 0], [0.8, 0], [0.94, 0.08], [0.95, 0.12], [0, 0.1]], { color: W, finish: 'gloss', seg: 30 });
    b.lathe([[0, 0.1], [0.78, 0.1], [0.74, 0.5], [0.62, 0.72], [0.6, 1.02], [0.44, 1.22], [0.3, 1.26], [0, 1.24]], { color: c, top: tint(c, 0.16), finish: 'gloss', seg: 28 });
    for (let i = 0; i < 12; i++) {
      const a = i * 0.5236;
      b.capsule(0.1, 0.34, { x: Math.sin(a) * 0.72, y: 0.36, z: Math.cos(a) * 0.72, color: tint(c, 0.03), top: tint(c, 0.16), finish: 'gloss' });
      b.capsule(0.08, 0.2, { x: Math.sin(a + 0.26) * 0.58, y: 0.87, z: Math.cos(a + 0.26) * 0.58, color: tint(c, 0.06), top: tint(c, 0.2), finish: 'gloss' });
    }
    b.sphere(0.24, { y: 1.34, sy: 0.6, color: W, finish: 'satin', seg: 14 });
    b.sphere(0.15, { y: 1.42, sy: 0.7, color: W, finish: 'satin', seg: 12 });
    b.sphere(0.13, { y: 1.6, color: RED, finish: 'gloss', seg: 12 });
    b.tube([v3(0, 1.7, 0), v3(0.05, 1.8, 0), v3(0.14, 1.88, 0)], 0.018, { color: LEAF_D, seg: 6 });
  },
  saladBowl(b, c) {
    b.lathe([[0, 0], [0.42, 0], [0.4, 0.06], [0.78, 0.42], [0.95, 0.86], [0.9, 0.88], [0.7, 0.6], [0, 0.5]], { color: c, top: tint(c, 0.14), finish: 'gloss', seg: 30 });
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4;
      const r = 0.2 + (i / 14) * 0.52;
      b.sphere(0.25, { x: Math.sin(a) * r, y: 1.18 - r * 0.45, z: Math.cos(a) * r, sx: 1.1, sy: 0.5, ry: a, rz: (i % 3) * 0.3 - 0.3, color: ['#5fbf4a', '#8fd85a', '#3f9f45'][i % 3], top: '#b8e88a', finish: 'satin', seg: 9 });
    }
    for (const [x, y, z] of [[-0.38, 1.12, 0.42], [0.42, 1.1, 0.36], [0.05, 1.3, 0.05], [-0.1, 1.06, 0.6]]) b.sphere(0.15, { x, y, z, color: RED, finish: 'gloss', seg: 11 });
    for (const [x, y, z, ry] of [[0.14, 1.16, 0.5, 0.3], [-0.52, 1.1, 0.1, 1], [0.6, 1.05, 0.05, -0.8]]) {
      b.cyl(0.17, 0.17, 0.05, { x, y, z, rx: 1.1, rz: ry * 0.4, color: LEAF_D, seg: 14 });
      b.cyl(0.14, 0.14, 0.06, { x, y, z, rx: 1.1, rz: ry * 0.4, color: '#dff5b8', seg: 14 });
    }
    for (const s of [-1, 1]) b.capsule(0.045, 0.9, { x: s * 0.42, y: 1.42, z: -0.2, rz: -s * 0.5, color: '#d99a56', finish: 'satin' });
  },
  picnic(b, c, d) {
    // a wicker hamper with a cloth peeping out
    b.box(2.8, 1.5, d * 0.84, { y: 0.76, color: tint(c, -0.08), r: 0.1 });
    for (let r = 0; r < 6; r++) for (let i = 0; i < 9; i++) b.box(0.32, 0.22, 0.06, { x: -1.24 + i * 0.31, y: 0.16 + r * 0.24, z: d * 0.42 + ((i + r) % 2) * 0.03, color: (i + r) % 2 ? c : tint(c, -0.1), top: (i + r) % 2 ? tint(c, 0.12) : c, r: 0.06, finish: 'satin', seg: 1 });
    b.box(2.86, 0.2, d * 0.88, { y: 1.52, color: W, r: 0.06, finish: 'fabric' });
    for (let i = 0; i < 7; i++) b.box(0.2, 0.21, d * 0.885, { x: -1.2 + i * 0.4, y: 1.52, color: RED, r: 0.03, finish: 'fabric' });
    b.box(2.88, 0.36, d * 0.9, { y: 1.79, color: c, top: tint(c, 0.14), r: 0.08, seg: 3, finish: 'satin' });
    b.box(0.32, 0.4, 0.08, { y: 1.62, z: d * 0.46, color: '#8a5332', r: 0.05, finish: 'satin' });
    b.sphere(0.07, { y: 1.52, z: d * 0.5, color: GOLD, finish: 'metal', seg: 10 });
    for (const s of [-1, 1]) b.torus(0.24, 0.05, { x: s * 0.98, y: 1.3, z: d * 0.47, arc: PI, rz: PI, color: '#8a5332', seg: 16 });
  },
  keg(b, c) {
    for (const [y, r0, r1] of [[0.4, 0.9, 0.78], [1.1, 0.95, 0.9], [1.85, 0.9, 0.95], [2.56, 0.78, 0.9]]) b.cyl(r1 === 0.78 ? 0.9 : r0, r1, 0.74, { y, color: c, top: tint(c, 0.05), finish: 'satin', seg: 26 });
    b.cyl(0.74, 0.74, 0.1, { y: 2.92, color: tint(c, 0.16), finish: 'satin', seg: 26 });
    for (let i = 0; i < 13; i++) b.box(0.025, 2.5, 0.02, { x: Math.sin(i * 0.4833) * 0.935, y: 1.48, z: Math.cos(i * 0.4833) * 0.935, ry: i * 0.4833, color: tint(c, -0.16), r: 0 });
    for (const [y, r] of [[0.26, 0.86], [0.95, 0.955], [2.02, 0.955], [2.7, 0.86]]) b.cyl(r, r, 0.13, { y, color: '#6f7a90', finish: 'metal', seg: 26 });
    b.cyl(0.46, 0.46, 0.05, { y: 1.5, z: 0.94, rx: PI / 2, color: '#fff2a0', seg: 24 });
    b.cyl(0.38, 0.38, 0.07, { y: 1.5, z: 0.94, rx: PI / 2, color: '#ffe23a', finish: 'gloss', seg: 24 });
    for (let i = 0; i < 6; i++) b.box(0.03, 0.34, 0.02, { x: Math.sin(i * 1.047) * 0.18, y: 1.5 + Math.cos(i * 1.047) * 0.18, z: 0.985, rz: -i * 1.047, color: W, r: 0 });
    b.cyl(0.07, 0.07, 0.24, { y: 0.56, z: 0.98, rx: PI / 2, color: GOLD, finish: 'metal', seg: 10 });
    b.box(0.28, 0.07, 0.07, { y: 0.68, z: 1.02, color: RED, r: 0.03 });
  },

  /* --- with a step in it --- */
  cheeseTower(b, c, d, v) {
    const rind = v ? '#7a55d8' : '#e0463c';
    b.box(2.88, 0.975, d * 0.94, { y: 0.487, color: c, r: 0.05, finish: 'satin' });
    b.box(1.9, 0.985, d * 0.94, { x: -0.49, y: 1.477, color: tint(c, 0.06), r: 0.05, finish: 'satin' });
    b.box(2.89, 0.12, d * 0.945, { y: 0.06, color: rind, r: 0.03, finish: 'gloss' });
    b.box(1.91, 0.12, d * 0.945, { x: -0.49, y: 1.91, color: rind, r: 0.03, finish: 'gloss' });
    for (const [x, y, r] of [[-1.1, 0.5, 0.16], [-0.55, 0.32, 0.1], [-0.1, 0.62, 0.14], [0.5, 0.36, 0.12], [1.05, 0.6, 0.17], [-1.05, 1.42, 0.13], [-0.45, 1.6, 0.16], [0.1, 1.32, 0.11]]) {
      b.sphere(r, { x, y, z: d * 0.465, sz: 0.25, color: tint(c, -0.16), seg: 12 });
      b.sphere(r * 0.74, { x: x + r * 0.12, y: y - r * 0.12, z: d * 0.485, sz: 0.2, color: tint(c, -0.07), seg: 10 });
    }
    // a flag in the front corner
    b.box(0.4, 0.26, 0.03, { x: 0.98, y: 0.24, z: d * 0.48, color: W, r: 0.04 });
    icon(b, heartShape(0.14), 0.98, 0.24, d * 0.5, RED);
  },
  sushiBoat(b, c, d) {
    b.box(2.7, 0.3, d * 0.8, { y: 0.17, color: tint(c, -0.08), top: c, r: 0.1, finish: 'satin' });
    b.box(2.88, 0.1, d * 0.92, { y: 0.34, color: tint(c, 0.12), r: 0.03, finish: 'satin' });
    ['#ff8a5c', '#ffd23a', '#ff5a6a', '#8fd15a'].forEach((col, i) => {
      const x = -1.18 + i * 0.47;
      b.box(0.38, 0.2, d * 0.56, { x, y: 0.5, color: W, r: 0.08 });
      b.box(0.41, 0.13, d * 0.62, { x, y: 0.65, color: col, top: tint(col, 0.1), r: 0.06, finish: 'gloss' });
    });
    b.box(1.86, 0.56, d * 0.88, { x: -0.49, y: 0.65, r: 0.05, color: '#f2fbff', finish: 'glass' });
    b.box(1.9, 0.045, d * 0.92, { x: -0.49, y: 0.955, color: '#ffe3a0', r: 0.02 });
    // the red sail
    b.box(0.86, 1.52, d * 0.5, { x: 0.99, y: 1.18, color: RED, r: 0.08, seg: 3, finish: 'satin' });
    for (const y of [0.46, 1.92]) b.box(0.92, 0.1, d * 0.56, { x: 0.99, y, color: GOLD, r: 0.03, finish: 'satin' });
    icon(b, disc(0.28), 0.99, 1.2, d * 0.255, W);
    icon(b, fishShape(0.4), 0.99, 1.2, d * 0.28, '#2f5fa8');
  },
  castleCake(b, c, d) {
    b.box(2.86, 0.975, d * 0.86, { y: 0.487, color: c, r: 0.06, finish: 'satin' });
    b.box(2.88, 0.16, d * 0.87, { y: 0.885, color: W, r: 0.05, finish: 'gloss' });
    for (const s of [-1, 1]) {
      b.box(0.9, 1.0, d * 0.62, { x: s * 0.98, y: 1.46, color: tint(c, 0.07), r: 0.06, finish: 'satin' });
      b.box(0.94, 0.16, d * 0.66, { x: s * 0.98, y: 1.89, color: W, r: 0.05, finish: 'gloss' });
      for (let i = 0; i < 3; i++) b.capsule(0.07, 0.08 + (i % 2) * 0.12, { x: s * 0.98 - 0.28 + i * 0.28, y: 1.76, z: d * 0.32, color: W, finish: 'gloss' });
      icon(b, roundRectShape(0.24, 0.36, 0.12), s * 0.98, 1.4, d * 0.315, '#7a4f9a');
      strawberry(b, s * 0.98, 0.42, d * 0.44, 0.13);
    }
    for (let i = 0; i < 8; i++) b.capsule(0.07, 0.06 + ((i * 3) % 4) * 0.05, { x: -1.22 + i * 0.35, y: 0.78, z: d * 0.43, color: W, finish: 'gloss' });
    // the gate
    icon(b, roundRectShape(0.62, 0.62, 0.28), 0, 0.36, d * 0.435, '#8a5332', { d: 0.04 });
    for (const x of [-0.13, 0.13]) b.box(0.03, 0.5, 0.02, { x, y: 0.34, z: d * 0.465, color: '#5f371f', r: 0 });
    b.sphere(0.045, { x: 0.05, y: 0.32, z: d * 0.48, color: GOLD, finish: 'gloss', seg: 8 });
    for (let i = 0; i < 6; i++) b.sphere(0.055, { x: -1.3 + i * 0.52, y: 0.07, z: d * 0.43, color: i % 2 ? '#ffd23a' : PINK, seg: 7 });
  },
  lemonSet(b, c, d) {
    b.box(1.88, 0.1, d * 0.9, { y: 0.05, color: '#d99a56', r: 0.04 });
    b.lathe([[0, 0.1], [0.4, 0.1], [0.43, 0.2], [0.43, 1.7], [0.34, 2.1], [0.34, 2.5], [0, 2.5]], { x: -0.48, color: c, top: tint(c, 0.12), finish: 'gloss', seg: 24 });
    b.lathe([[0.45, 0.14], [0.455, 1.72], [0.37, 2.12], [0.37, 2.62]], { x: -0.48, color: '#f2fbff', finish: 'glass', seg: 24 });
    b.cyl(0.42, 0.42, 0.34, { x: -0.48, y: 2.8, color: W, finish: 'satin', seg: 22 });
    b.cyl(0.43, 0.43, 0.07, { x: -0.48, y: 2.68, color: GOLD, finish: 'satin', seg: 22 });
    for (const [x, y] of [[-0.6, 0.6], [-0.34, 1.02], [-0.6, 1.46]]) {
      b.cyl(0.17, 0.17, 0.04, { x, y, z: 0.4, rx: PI / 2, color: '#ffe23a', seg: 16 });
      b.cyl(0.13, 0.13, 0.05, { x, y, z: 0.405, rx: PI / 2, color: '#fff8c4', seg: 14 });
    }
    b.torus(0.3, 0.05, { x: -0.06, y: 1.5, sx: 0.4, sy: 1.3, color: W, finish: 'gloss', seg: 18 });
    b.lathe([[0, 0.1], [0.28, 0.1], [0.36, 0.74], [0, 0.74]], { x: 0.48, color: tint(c, 0.05), top: tint(c, 0.2), finish: 'gloss', seg: 20 });
    b.lathe([[0.3, 0.1], [0.39, 0.88]], { x: 0.48, color: '#f2fbff', finish: 'glass', seg: 20 });
    b.cyl(0.41, 0.41, 0.09, { x: 0.48, y: 0.93, color: W, finish: 'satin', seg: 20 });
    icon(b, leafShape(0.26), 0.48, 0.45, 0.36, LEAF, { rz: 0.5 });
  },
  thermosSet(b, c) {
    b.lathe([[0, 0], [0.4, 0], [0.44, 0.06], [0.44, 2.0], [0.4, 2.12], [0, 2.12]], { x: 0.48, color: c, top: tint(c, 0.08), finish: 'gloss', seg: 24 });
    for (const y of [0.2, 1.86]) b.cyl(0.447, 0.447, 0.09, { x: 0.48, y, color: '#e9edf5', finish: 'metal', seg: 24 });
    b.lathe([[0, 2.12], [0.38, 2.12], [0.42, 2.2], [0.4, 2.97], [0, 2.97]], { x: 0.48, color: '#e9edf5', finish: 'metal', seg: 24 });
    icon(b, starShape(0.26, 0.12), 0.48, 1.12, 0.43, W);
    icon(b, starShape(0.1, 0.045), 0.32, 0.66, 0.4, W);
    icon(b, starShape(0.1, 0.045), 0.66, 1.56, 0.4, W);
    // the soup bowl beside it
    b.lathe([[0, 0], [0.3, 0], [0.43, 0.24], [0.44, 0.72], [0, 0.72]], { x: -0.48, color: tint(c, 0.12), finish: 'gloss', seg: 22 });
    b.cyl(0.45, 0.45, 0.26, { x: -0.48, y: 0.845, color: W, finish: 'satin', seg: 22 });
    icon(b, heartShape(0.24), -0.48, 0.42, 0.43, W);
  },
  penguinIce(b, c, d) {
    b.box(1.88, 0.975, d * 0.86, { y: 0.487, color: '#9fd8ff', top: '#e6f6ff', r: 0.1, seg: 3, finish: 'gloss' });
    b.box(1.9, 0.2, d * 0.88, { y: 0.88, color: W, r: 0.07, finish: 'satin' });
    for (let i = 0; i < 6; i++) b.capsule(0.06, 0.08 + ((i * 5) % 3) * 0.07, { x: -0.78 + i * 0.31, y: 0.74, z: d * 0.43, color: W });
    snow(b, 0.48, 0.38, d * 0.44, 0.52);
    // the penguin on the left
    b.sphere(0.36, { x: -0.48, y: 1.36, sy: 1.12, sz: 0.95, color: c, top: tint(c, 0.08), finish: 'satin', seg: 18 });
    b.sphere(0.27, { x: -0.48, y: 1.31, z: 0.14, sy: 1.15, color: W, finish: 'satin', seg: 16 });
    for (const s of [-1, 1]) {
      b.sphere(0.045, { x: -0.48 + s * 0.12, y: 1.5, z: 0.36, color: '#241a30', finish: 'gloss', seg: 8 });
      b.sphere(0.12, { x: -0.48 + s * 0.35, y: 1.3, sx: 0.5, sy: 1.7, rz: s * 0.35, color: c, seg: 10 });
      b.sphere(0.05, { x: -0.48 + s * 0.2, y: 1.41, z: 0.34, sz: 0.4, color: '#ffa8c0', seg: 7 });
    }
    b.cone(0.06, 0.13, { x: -0.48, y: 1.42, z: 0.43, rx: PI / 2, color: '#ff9a2e', seg: 8 });
    b.cyl(0.4, 0.4, 0.09, { x: -0.48, y: 1.74, color: W, finish: 'fabric', seg: 20 });
    b.cyl(0.33, 0.35, 0.19, { x: -0.48, y: 1.88, color: RED, finish: 'fabric', seg: 18 });
  },
  snowCastle(b, c, d) {
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - (r % 2); i++) b.box(0.55, 0.3, 0.08, { x: -1.13 + i * 0.565 + (r % 2) * 0.28, y: 0.17 + r * 0.315, z: d * 0.41, color: (i + r) % 2 ? tint(c, 0.12) : c, top: W, r: 0.05, finish: 'gloss' });
    b.box(2.84, 0.95, d * 0.8, { y: 0.475, color: tint(c, -0.03), r: 0.05, finish: 'gloss' });
    b.box(2.88, 0.12, d * 0.86, { y: 0.915, color: W, r: 0.05, finish: 'satin' });
    b.box(0.88, 0.94, d * 0.62, { y: 1.42, color: c, r: 0.05, finish: 'gloss' });
    b.box(0.94, 0.16, d * 0.68, { y: 1.89, color: W, r: 0.05, finish: 'satin' });
    icon(b, roundRectShape(0.3, 0.44, 0.15), 0, 1.38, d * 0.315, '#4f7fd8');
    icon(b, roundRectShape(0.56, 0.6, 0.28), 0, 0.34, d * 0.45, '#4f7fd8', { d: 0.05 });
    for (const s of [-1, 1]) snow(b, s * 0.94, 0.48, d * 0.46, 0.5);
    for (let i = 0; i < 6; i++) b.cone(0.06, 0.24, { x: -1.25 + i * 0.5, y: 0.76, z: d * 0.43, rx: PI, color: W, seg: 6 });
  },
  veggieBox(b, c, d) {
    const crate = (x: number, y: number, w: number) => {
      for (const yy of [0.12, 0.44]) for (const s of [-1, 1]) b.box(w, 0.24, 0.07, { x, y: y + yy, z: s * d * 0.44, color: yy < 0.3 ? c : tint(c, 0.06), r: 0.02, finish: 'satin' });
      for (const s of [-1, 1]) {
        b.box(0.08, 0.9, d * 0.9, { x: x + s * (w / 2 - 0.04), y: y + 0.47, color: tint(c, -0.08), r: 0.02 });
        b.box(0.12, 0.93, 0.12, { x: x + s * (w / 2 - 0.08), y: y + 0.48, z: d * 0.44, color: tint(c, -0.14), r: 0.02 });
      }
      b.box(w, 0.09, d * 0.94, { x, y: y + 0.93, color: tint(c, 0.12), r: 0.02, finish: 'satin' });
    };
    crate(0, 0, 1.9);
    crate(0.49, 0.985, 0.92);
    for (const [x, y, r, col] of [[-0.62, 0.62, 0.19, '#ef3340'], [-0.2, 0.62, 0.19, '#ff8426'], [0.22, 0.62, 0.19, '#5cba45'], [0.62, 0.62, 0.19, '#ffc928'], [0.32, 1.6, 0.17, '#8a4fd8'], [0.66, 1.6, 0.17, '#ef3340']] as [number, number, number, string][]) {
      b.sphere(r, { x, y, z: d * 0.24, color: tint(col, -0.04), top: tint(col, 0.08), finish: 'gloss', seg: 12 });
      b.sphere(0.07, { x: x + 0.03, y: y + r, z: d * 0.26, sx: 1.6, sy: 0.5, color: LEAF, seg: 7 });
    }
    b.box(0.5, 0.2, 0.02, { x: -0.3, y: 0.28, z: d * 0.485, color: CREAM, r: 0.04 });
    icon(b, leafShape(0.18), -0.3, 0.28, d * 0.5, LEAF_D, { rz: 1.2 });
  },
};
