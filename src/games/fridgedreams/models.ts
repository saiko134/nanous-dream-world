/**
 * Fridge Dreams — 3D groceries. One cell = 1 unit. Models stand on y = 0,
 * centred on x and z, front towards +z. Anything others may stand on is flat
 * and exactly as high as its cells, so stacks close without a gap.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ModelBuilder, heartShape, roundRectShape, starShape } from '../../three/builder';
import { GOODS, type BaseGoodId, type GoodId } from './goods';
import { MORE_COLORS, MORE_MODELS } from './moreModels';
import { DRY_COLORS, DRY_MODELS } from './dryModels';
import { HOME_COLORS, HOME_MODELS } from './homeModels';
import { PET_COLORS, PET_MODELS } from './petModels';
import { SHOP_COLORS, SHOP_MODELS } from './shopModels';
import { BROWN, CREAM, GOLD, LEAF, LEAF_D, PINK, RED, W, cap, clear, disc, fishShape, icon, leafShape, pawIcon, snow, strawberry, v3, type B } from './parts';
import { tint } from '../dreamrooms/items/kit';

/** depth of a shelf */
export const DEPTH = 2.7;
/** depth of one of the things standing behind each other */
export const depthOf = (n: 1 | 2 | 3) => (n === 3 ? 0.88 : n === 2 ? 1.28 : 2.1);
/** z of the k-th one from the front */
export const copyZ = (n: 1 | 2 | 3, k: number) => (n === 1 ? -DEPTH / 2 + 0.2 : -(DEPTH / n) * (k + 0.5));

/** colour variants, in the order of the shopping list */
const BASE_COLORS: Record<BaseGoodId, string[]> = {
  yoghurt: ['#ff7fae', '#5fc7ff', '#ffc62e', '#8f6bff'],
  jam: ['#e8274b', '#ff8a1e', '#7a2fd0', '#3aa84f'],
  soda: ['#f5333f', '#1f8fff', '#ff9a1a', '#23b768', '#b04dff'],
  butter: ['#ffd34d', '#8fd0ff'],
  pudding: ['#7a4326', '#ff8fb8', '#ffd05c'],
  honey: ['#ffad1f'],
  tin: ['#1f9ad6', '#f26a4b'],
  apple: ['#ee2f3f', '#7ccb3a', '#ffcf3d'],
  orange: ['#ff8c1a', '#ffdd2e'],
  tomato: ['#f03a2e'],
  cupcake: ['#ff8fc0', '#7fd8ff', '#ffe08a', '#b99bff'],
  icecup: ['#ff9ecb', '#8fe3c9', '#9fc8ff', '#c98f5a'],
  milk: ['#3f8ff0', '#ff6fa3', '#38b877'],
  juice: ['#ff9320', '#ff4f6d', '#7cc53a', '#9a5cff'],
  bottle: ['#ffd93b', '#ff6f9f', '#58d6c0', '#ff8f3a', '#7fb0ff'],
  ketchup: ['#e8262e', '#ffc91f', '#5fae3a'],
  pickles: ['#5fae3a', '#f28a2e', '#c93a6a'],
  pineapple: ['#f7b52c'],
  corn: ['#ffd02e'],
  chocolate: ['#8a4fd8', '#d8354f', '#2f7fd8', '#e0913a'],
  icepops: ['#ff6fa8', '#38c3e8', '#ffb52e', '#6fd06a'],
  cola: ['#4a2216', '#ff8a1e', '#7ed957', '#ff6fae'],
  wine: ['#2f8c5a', '#ff9bb0', '#e8b33a'],
  celery: ['#4fb862'],
  eggs: ['#b9c3d6', '#ffb0c8', '#9fdcc0'],
  sushi: ['#2c2838'],
  cheeseSlices: ['#ffc93d'],
  bacon: ['#ff8f94'],
  fish: ['#3a9be0'],
  berries: ['#ee2f4a', '#4a62e0', '#d8357f'],
  mushrooms: ['#5a86d8'],
  sandwich: ['#e2ab66', '#c98847'],
  lunchbox: ['#ff8a5c', '#4fc3e0', '#8fd15a', '#b38cff'],
  croissants: ['#e39a3f'],
  carrots: ['#ff8426'],
  peas: ['#46b84c', '#7a5ce0', '#ffc42e'],
  gelato: ['#ff9ecb', '#7fdcc0', '#fff0c0', '#a8825f'],
  iceCubes: ['#c4ecff'],
  pizza: ['#e9b878', '#f6e2bd'],
  macarons: ['#ffb6d2', '#c5b2ff'],
  cucumber: ['#3f9f45'],
  baguette: ['#dd9a48'],
  frozenPizza: ['#2f5fd0', '#d63a5a'],
  fishFingers: ['#ff9320', '#2f7fd8'],
  melon: ['#3f9f45'],
  lettuce: ['#7ccb4a', '#9b4fc0'],
  pumpkin: ['#ff8a1e'],
  pot: ['#e8475f', '#3aa7c9', '#ffb52e', '#6a59c9'],
  bento: ['#d8354f', '#2f5fa8', '#3aa06a'],
  cake: ['#ffc2d8', '#fff0c8', '#c5e6ff', '#7a4326'],
  chicken: ['#d98a35'],
  sixpack: ['#f5333f', '#1f8fff', '#23b768'],
  iceCake: ['#ffb6d2', '#a8e8d6', '#cdbcff'],
  jug: ['#ffd93b', '#ff7f9f', '#7fd8c0'],
  crate: ['#d99a56', '#b5734a'],
  fruitBowl: ['#5aa9e6'],
  feast: ['#e6c15a'],
  bananas: ['#ffd62e'],
  cheese: ['#ffc42e', '#ffe08a'],
  teapot: ['#7fc8f0', '#ffa0c0', '#a9d98a'],
  tierCake: ['#ffc2d8', '#d6c4ff', '#fff0c8'],
  toaster: ['#e8a24a'],
  dessert: ['#ff8fb8', '#8a5332'],
};

/* ---------------- models ---------------- */

const BASE_MODELS: Record<BaseGoodId, (b: B, c: string, d: number, v: number) => void> = {
  yoghurt(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.33, 0],
        [0.35, 0.03],
        [0.425, 0.86],
        [0.45, 0.88],
        [0.45, 0.93],
        [0, 0.93],
      ],
      { color: W, finish: 'satin' },
    );
    b.lathe(
      [
        [0.368, 0.16],
        [0.42, 0.72],
        [0.42, 0.72],
        [0.366, 0.16],
      ],
      { color: c, finish: 'satin' },
    );
    b.cyl(0.452, 0.452, 0.045, { y: 0.955, color: tint(c, 0.12), finish: 'gloss', seg: 24 });
    icon(b, heartShape(0.3), 0, 0.46, 0.4, W);
  },
  jam(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.38, 0],
        [0.43, 0.05],
        [0.43, 0.66],
        [0.38, 0.75],
        [0, 0.75],
      ],
      { color: c, top: tint(c, 0.08), finish: 'gloss' },
    );
    b.lathe(
      [
        [0.437, 0.18],
        [0.437, 0.52],
      ],
      { color: CREAM },
    );
    b.cyl(0.41, 0.41, 0.22, { y: 0.865, color: W, seg: 22 });
    b.cyl(0.418, 0.418, 0.09, { y: 0.82, color: RED, seg: 22 });
    icon(b, heartShape(0.24), 0, 0.35, 0.44, c);
  },
  soda(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.34, 0],
        [0.42, 0.07],
        [0.42, 0.87],
        [0.35, 0.95],
        [0, 0.95],
      ],
      { color: c, finish: 'gloss' },
    );
    b.cyl(0.355, 0.355, 0.03, { y: 0.965, color: '#e9edf5', finish: 'metal', seg: 22 });
    b.cyl(0.34, 0.34, 0.02, { y: 0.01, color: '#e9edf5', finish: 'metal', seg: 22 });
    b.lathe(
      [
        [0.427, 0.3],
        [0.427, 0.64],
      ],
      { color: W, finish: 'gloss' },
    );
    icon(b, starShape(0.17, 0.075), 0, 0.47, 0.43, c);
  },
  butter(b, c, d) {
    b.box(0.92, 0.975, d * 0.96, { y: 0.487, color: c, r: 0.05, finish: 'satin' });
    b.box(0.93, 0.34, d * 0.965, { y: 0.24, color: W, r: 0.05 });
    icon(b, disc(0.2), 0, 0.62, d * 0.48, W);
    icon(b, leafShape(0.26), 0, 0.62, d * 0.5, LEAF, { rz: 0.6 });
    for (let i = 0; i < 3; i++) b.box(0.5, 0.045, 0.02, { y: 0.16 + i * 0.09, z: d * 0.485, color: tint(c, -0.12), r: 0 });
  },
  pudding(b, c) {
    const layer = (y0: number, y1: number, col: string) =>
      b.lathe(
        [
          [0, y0],
          [0.33 + y0 * 0.1, y0],
          [0.33 + y1 * 0.1, y1],
          [0, y1],
        ],
        { color: col, finish: 'gloss' },
      );
    layer(0.02, 0.3, c);
    layer(0.3, 0.46, CREAM);
    layer(0.46, 0.7, tint(c, 0.1));
    layer(0.7, 0.82, W);
    strawberry(b, 0.02, 0.83, 0.08, 0.09);
    b.lathe(
      [
        [0.34, 0],
        [0.44, 0.92],
      ],
      { color: '#f2fbff', finish: 'glass' },
    );
    b.cyl(0.45, 0.45, 0.05, { y: 0.955, color: tint(c, 0.16), finish: 'satin', seg: 22 });
  },
  honey(b, c) {
    b.cyl(0.42, 0.38, 0.74, { y: 0.37, color: c, top: tint(c, 0.1), finish: 'gloss', seg: 8, ry: Math.PI / 8 });
    b.cyl(0.4, 0.4, 0.22, { y: 0.865, color: '#fff0b8', seg: 18 });
    b.box(0.46, 0.36, 0.03, { y: 0.38, z: 0.385, color: CREAM, r: 0.03 });
    b.sphere(0.1, { y: 0.38, z: 0.42, sx: 1.3, sz: 0.4, color: '#3a2a20', seg: 10 });
    b.box(0.05, 0.19, 0.02, { x: 0.02, y: 0.38, z: 0.46, color: '#ffd23a', r: 0 });
    for (const s of [-1, 1]) b.sphere(0.07, { x: s * 0.06, y: 0.49, z: 0.42, sz: 0.3, color: W, seg: 8 });
  },
  tin(b, c) {
    for (const y of [0, 0.49]) {
      b.cyl(0.445, 0.445, 0.46, { y: y + 0.24, color: '#e6ebf3', finish: 'metal', seg: 26 });
      b.lathe(
        [
          [0.452, y + 0.08],
          [0.452, y + 0.4],
        ],
        { color: c, finish: 'satin' },
      );
      icon(b, fishShape(0.42), 0, y + 0.24, 0.455, W);
    }
  },
  apple(b, c) {
    b.sphere(0.43, { y: 0.42, sy: 0.96, color: tint(c, -0.05), top: tint(c, 0.06), finish: 'gloss', seg: 22 });
    b.cyl(0.02, 0.028, 0.16, { y: 0.87, rz: 0.2, color: BROWN, seg: 6 });
    b.shape(leafShape(0.26), 0.03, { x: 0.13, y: 0.89, rz: -1, color: LEAF, bevel: 0.01 });
    b.sphere(0.07, { x: -0.18, y: 0.6, z: 0.34, sz: 0.3, color: W, seg: 8 });
  },
  orange(b, c, _d, v) {
    b.sphere(0.43, { y: 0.43, sx: v ? 0.95 : 1, color: tint(c, -0.04), top: tint(c, 0.05), finish: 'satin', seg: 22 });
    if (v) b.sphere(0.1, { y: 0.86, color: c, seg: 8 });
    b.cyl(0.035, 0.035, 0.05, { y: v ? 0.93 : 0.86, color: LEAF_D, seg: 6 });
    b.shape(leafShape(0.28), 0.03, { x: -0.14, y: 0.88, rz: 1.1, color: LEAF, bevel: 0.01 });
    b.sphere(0.06, { x: -0.17, y: 0.62, z: 0.34, sz: 0.3, color: W, seg: 8 });
  },
  tomato(b, c) {
    b.sphere(0.45, { y: 0.39, sy: 0.87, color: tint(c, -0.05), top: tint(c, 0.05), finish: 'gloss', seg: 22 });
    for (let i = 0; i < 6; i++) b.sphere(0.13, { x: Math.sin(i * 1.047) * 0.13, y: 0.78, z: Math.cos(i * 1.047) * 0.13, sx: 0.4, sy: 0.25, sz: 1.2, ry: i * 1.047, color: LEAF, seg: 8 });
    b.cyl(0.025, 0.03, 0.13, { y: 0.84, color: LEAF_D, seg: 6 });
    b.sphere(0.07, { x: -0.18, y: 0.56, z: 0.35, sz: 0.3, color: W, seg: 8 });
  },
  cupcake(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.29, 0],
        [0.41, 0.42],
        [0, 0.42],
      ],
      { color: tint(c, -0.16), top: tint(c, -0.04), seg: 16 },
    );
    for (let i = 0; i < 12; i++)
      b.box(0.03, 0.4, 0.03, { x: Math.sin(i * 0.5236) * 0.36, y: 0.21, z: Math.cos(i * 0.5236) * 0.36, rx: Math.cos(i * 0.5236) * 0.26, rz: -Math.sin(i * 0.5236) * 0.26, color: W, r: 0 });
    b.sphere(0.42, { y: 0.47, sy: 0.4, color: c, finish: 'satin', seg: 18 });
    b.sphere(0.32, { y: 0.61, sy: 0.45, color: tint(c, 0.05), seg: 16 });
    b.sphere(0.2, { y: 0.73, sy: 0.55, color: tint(c, 0.09), seg: 14 });
    b.sphere(0.1, { y: 0.87, color: RED, finish: 'gloss', seg: 12 });
    const cols = [W, '#ffd23a', '#6fd0ff', '#8fe38a'];
    for (let i = 0; i < 9; i++) b.box(0.07, 0.022, 0.022, { x: Math.sin(i * 2.4) * 0.27, y: 0.6 + (i % 3) * 0.06, z: Math.cos(i * 2.4) * 0.27, rz: i, ry: i * 0.7, color: cols[i % 4], r: 0 });
  },
  icecup(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.35, 0],
        [0.43, 0.8],
        [0, 0.8],
      ],
      { color: W, finish: 'satin' },
    );
    b.lathe(
      [
        [0.375, 0.2],
        [0.427, 0.68],
      ],
      { color: c, finish: 'satin' },
    );
    b.cyl(0.455, 0.455, 0.17, { y: 0.885, color: tint(c, -0.1), finish: 'satin', seg: 24 });
    snow(b, 0, 0.44, 0.42, 0.5);
  },

  /* --- standing tall --- */
  milk(b, c, d) {
    b.box(0.86, 1.42, d * 0.92, { y: 0.71, color: W, r: 0.03, finish: 'satin' });
    b.box(0.87, 0.56, d * 0.925, { y: 0.32, color: c, r: 0.03, finish: 'satin' });
    b.cyl(0.05, 0.6, 0.42, { y: 1.63, sz: 0.94, color: tint(c, 0.02), seg: 4, ry: Math.PI / 4 });
    b.box(0.86, 0.2, 0.07, { y: 1.86, color: W, r: 0.02 });
    icon(b, disc(0.24), 0, 0.94, d * 0.465, tint(c, 0.16));
    icon(b, heartShape(0.3), 0, 0.93, d * 0.48, W);
    for (const [x, y, r] of [
      [-0.26, 0.34, 0.1],
      [0.2, 0.22, 0.13],
      [0.28, 0.48, 0.07],
    ])
      icon(b, disc(r), x, y, d * 0.465, W, { d: 0.015 });
  },
  juice(b, c, d) {
    b.box(0.92, 1.97, d * 0.94, { y: 0.985, color: tint(c, 0.02), r: 0.04, finish: 'satin' });
    b.box(0.93, 0.5, d * 0.945, { y: 1.66, color: W, r: 0.04, finish: 'satin' });
    b.box(0.6, 0.09, 0.02, { y: 1.72, z: d * 0.475, color: c, r: 0 });
    b.box(0.4, 0.07, 0.02, { y: 1.57, z: d * 0.475, color: c, r: 0 });
    b.sphere(0.3, { y: 0.78, z: d * 0.42, sz: 0.4, color: tint(c, -0.06), top: tint(c, 0.1), finish: 'gloss', seg: 18 });
    b.shape(leafShape(0.3), 0.03, { x: 0.16, y: 1.12, z: d * 0.5, rz: -0.9, color: LEAF, bevel: 0.01 });
    for (const [x, y] of [
      [-0.3, 0.3],
      [0.3, 0.42],
      [0.02, 0.2],
    ])
      b.sphere(0.055, { x, y, z: d * 0.47, sz: 0.3, color: W, seg: 8 });
  },
  bottle(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.38, 0],
        [0.42, 0.06],
        [0.42, 1.0],
        [0.36, 1.24],
        [0.17, 1.52],
        [0.15, 1.72],
        [0, 1.72],
      ],
      { color: c, top: tint(c, 0.1), finish: 'gloss' },
    );
    b.lathe(
      [
        [0.427, 0.34],
        [0.427, 0.84],
      ],
      { color: W, finish: 'satin' },
    );
    cap(b, 0.19, 0.2, 1.84, tint(c, -0.2));
    icon(b, disc(0.18), 0, 0.59, 0.42, c);
    icon(b, starShape(0.12, 0.05, 6), 0, 0.59, 0.44, W);
    b.box(0.05, 0.6, 0.02, { x: -0.25, y: 1.0, z: 0.32, ry: -0.6, color: tint(c, 0.2), r: 0 });
  },
  ketchup(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.37, 0],
        [0.42, 0.08],
        [0.4, 0.6],
        [0.34, 0.86],
        [0.38, 1.16],
        [0.32, 1.38],
        [0, 1.4],
      ],
      { color: c, finish: 'gloss' },
    );
    b.lathe(
      [
        [0, 1.36],
        [0.27, 1.38],
        [0.24, 1.56],
        [0.09, 1.72],
        [0.06, 1.95],
        [0, 1.95],
      ],
      { color: W, finish: 'satin' },
    );
    b.box(0.5, 0.44, 0.05, { y: 0.42, z: 0.385, color: W, r: 0.04 });
    icon(b, c === '#e8262e' ? disc(0.14) : leafShape(0.32), 0, 0.42, 0.42, c);
  },
  pickles(b, c) {
    for (let i = 0; i < 6; i++)
      b.capsule(0.115, 0.95, {
        x: Math.sin(i * 1.047) * 0.22,
        y: 0.76 + (i % 2) * 0.07,
        z: Math.cos(i * 1.047) * 0.22,
        rz: (i % 2 ? 1 : -1) * 0.08,
        color: tint(c, (i % 3) * 0.04 - 0.05),
        finish: 'gloss',
      });
    b.lathe(
      [
        [0, 0],
        [0.4, 0],
        [0.445, 0.07],
        [0.445, 1.46],
        [0.36, 1.64],
        [0, 1.64],
      ],
      { color: tint(c, 0.32), finish: 'glass' },
    );
    b.cyl(0.4, 0.4, 0.3, { y: 1.83, color: GOLD, finish: 'satin', seg: 24 });
    b.cyl(0.41, 0.41, 0.06, { y: 1.73, color: tint(GOLD, -0.08), seg: 24 });
    b.lathe(
      [
        [0.45, 0.42],
        [0.45, 0.98],
      ],
      { color: CREAM },
    );
    icon(b, leafShape(0.4), 0, 0.7, 0.455, c, { rz: 0.5 });
  },
  pineapple(b, c) {
    b.sphere(0.44, { y: 0.6, sy: 1.34, color: tint(c, -0.1), top: c, finish: 'satin', seg: 18 });
    for (let r = 0; r < 6; r++)
      for (let i = 0; i < 9; i++) {
        const y = 0.18 + r * 0.17;
        const rr = 0.44 * Math.sqrt(Math.max(0, 1 - ((y - 0.6) / 0.59) ** 2));
        const a = (i + (r % 2) / 2) * 0.698;
        b.sphere(0.075, { x: Math.sin(a) * rr, y, z: Math.cos(a) * rr, color: r % 2 ? '#e08a1e' : '#ffcf4f', seg: 6 });
      }
    for (let i = 0; i < 11; i++)
      b.cone(0.09, 0.62 - (i % 3) * 0.1, {
        x: Math.sin(i * 1.9) * 0.14,
        y: 1.42 + (i % 3) * 0.1,
        z: Math.cos(i * 1.9) * 0.14,
        rz: -Math.sin(i * 1.9) * 0.5,
        rx: Math.cos(i * 1.9) * 0.5,
        color: i % 2 ? LEAF : LEAF_D,
        seg: 6,
      });
    b.cone(0.08, 0.7, { y: 1.62, color: LEAF, seg: 6 });
  },
  corn(b, c) {
    b.sphere(0.32, { y: 1.05, sy: 2.7, color: c, finish: 'gloss', seg: 16 });
    for (let r = 0; r < 9; r++)
      for (let i = 0; i < 9; i++) {
        const y = 0.62 + r * 0.135;
        const rr = 0.32 * Math.sqrt(Math.max(0, 1 - ((y - 1.05) / 0.86) ** 2));
        b.sphere(0.068, { x: Math.sin(i * 0.698) * rr, y, z: Math.cos(i * 0.698) * rr, color: r % 2 ? tint(c, 0.08) : c, finish: 'gloss', seg: 6 });
      }
    for (const [a, h] of [
      [-0.95, 1.35],
      [0.95, 1.35],
      [0, 0.95],
      [3.1, 1.5],
    ])
      b.sphere(0.3, { x: Math.sin(a) * 0.17, y: h * 0.5, z: Math.cos(a) * 0.17, sx: 0.95, sy: h * 1.65, sz: 0.4, ry: a, rx: 0.1, color: LEAF_D, top: '#8fd86a', seg: 12 });
  },
  chocolate(b, c, d) {
    b.box(0.92, 1.97, d * 0.8, { y: 0.985, color: c, r: 0.05, finish: 'gloss' });
    b.box(0.93, 0.16, d * 0.81, { y: 1.72, color: GOLD, r: 0.02, finish: 'satin' });
    b.box(0.93, 0.16, d * 0.81, { y: 0.25, color: GOLD, r: 0.02, finish: 'satin' });
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++) b.box(0.27, 0.27, 0.06, { x: -0.16 + x * 0.32, y: 0.62 + y * 0.32, z: d * 0.41, color: '#6b3a1f', top: '#8f5230', r: 0.03, finish: 'gloss' });
    icon(b, heartShape(0.3), 0, 1.36, d * 0.41, CREAM);
  },
  icepops(b, c, d) {
    b.box(0.92, 1.97, d * 0.92, { y: 0.985, color: tint(c, 0.12), r: 0.04, finish: 'satin' });
    b.box(0.93, 0.36, d * 0.925, { y: 1.77, color: W, r: 0.04 });
    snow(b, 0, 1.78, d * 0.47, 0.42, c);
    b.shape(roundRectShape(0.44, 0.78, 0.2), 0.05, { y: 0.98, z: d * 0.47, color: c, bevel: 0.03, finish: 'gloss' });
    b.shape(roundRectShape(0.44, 0.24, 0.1), 0.05, { y: 1.2, z: d * 0.485, color: tint(c, -0.14), bevel: 0.03, finish: 'gloss' });
    b.box(0.11, 0.36, 0.04, { y: 0.42, z: d * 0.47, color: '#eec48a', r: 0.02 });
  },
  cola(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.36, 0],
        [0.43, 0.12],
        [0.43, 0.8],
        [0.39, 1.0],
        [0.43, 1.2],
        [0.43, 1.75],
        [0.36, 2.1],
        [0.15, 2.5],
        [0.14, 2.68],
        [0, 2.68],
      ],
      { color: c, top: tint(c, 0.12), finish: 'gloss' },
    );
    b.lathe(
      [
        [0.437, 1.2],
        [0.437, 1.74],
      ],
      { color: W, finish: 'satin' },
    );
    b.lathe(
      [
        [0.44, 1.3],
        [0.44, 1.64],
      ],
      { color: tint(c, c === '#4a2216' ? 0.4 : -0.08), finish: 'satin' },
    );
    cap(b, 0.18, 0.2, 2.82, W);
    icon(b, starShape(0.18, 0.08), 0, 1.47, 0.44, W);
    b.box(0.05, 0.5, 0.02, { x: -0.26, y: 0.5, z: 0.33, ry: -0.65, color: tint(c, 0.25), r: 0 });
  },
  wine(b, c, _d, v) {
    b.lathe(
      [
        [0, 0],
        [0.37, 0],
        [0.42, 0.08],
        [0.42, 1.3],
        [0.36, 1.62],
        [0.17, 2.05],
        [0.15, 2.4],
        [0, 2.4],
      ],
      { color: tint(c, -0.05), top: tint(c, 0.06), finish: 'gloss' },
    );
    const foil = v === 1 ? '#e2567f' : GOLD;
    b.lathe(
      [
        [0.2, 1.98],
        [0.175, 2.4],
        [0.21, 2.5],
        [0.21, 2.72],
        [0.12, 2.9],
        [0, 2.92],
      ],
      { color: foil, finish: 'metal' },
    );
    b.box(0.56, 0.62, 0.06, { y: 0.74, z: 0.385, color: CREAM, r: 0.04 });
    icon(b, starShape(0.18, 0.09, 6), 0, 0.82, 0.425, foil);
    b.box(0.34, 0.05, 0.02, { y: 0.54, z: 0.42, color: foil, r: 0 });
  },
  celery(b) {
    b.cyl(0.19, 0.24, 1.15, { y: 0.62, color: '#fbfff0', top: '#bfe88a', finish: 'satin', seg: 14 });
    for (let i = 0; i < 8; i++) b.cyl(0.012, 0.008, 0.18, { x: Math.sin(i * 0.8) * 0.12, y: 0.07, z: Math.cos(i * 0.8) * 0.12, rz: -Math.sin(i * 0.8) * 0.5, color: '#f3ead0', seg: 4 });
    for (const [x, rz, h, col] of [
      [-0.16, 0.2, 1.7, LEAF_D],
      [0.16, -0.2, 1.7, LEAF_D],
      [0, 0, 1.85, LEAF],
      [-0.08, 0.1, 1.6, '#6fcf6a'],
      [0.09, -0.1, 1.55, '#6fcf6a'],
    ] as [number, number, number, string][])
      b.sphere(0.17, { x: x * 1.3, y: 1.06 + h / 2, z: x ? 0.04 : -0.05, sx: 1, sy: h / 0.34, sz: 0.35, rz, color: '#a8dc7a', top: col, seg: 12 });
    b.cyl(0.25, 0.25, 0.09, { y: 0.86, color: RED, seg: 16 });
  },

  /* --- wide and low --- */
  eggs(b, c, d) {
    b.box(1.88, 0.42, d * 0.94, { y: 0.21, color: tint(c, -0.04), r: 0.09, finish: 'fabric' });
    for (let i = 0; i < 4; i++) for (const z of [0.36, -0.3]) b.sphere(0.2, { x: -0.68 + i * 0.453, y: 0.5, z: d * z, sy: 1.25, color: i % 2 ? '#ffe2c4' : '#fff6ea', finish: 'satin', seg: 14 });
    b.box(1.88, 0.3, d * 0.8, { y: 0.825, z: -d * 0.06, color: tint(c, 0.05), r: 0.08, finish: 'fabric' });
    b.box(0.7, 0.18, 0.03, { y: 0.83, z: d * 0.345, color: W, r: 0.05 });
    icon(b, heartShape(0.13), 0, 0.83, d * 0.365, RED);
  },
  sushi(b, c, d) {
    b.box(1.9, 0.2, d * 0.94, { y: 0.1, color: c, r: 0.05, finish: 'gloss' });
    b.box(1.92, 0.05, d * 0.96, { y: 0.2, color: RED, r: 0.02 });
    ['#ff8a5c', '#ffd23a', '#ff5a6a'].forEach((col, i) => {
      const x = -0.6 + i * 0.6;
      b.box(0.44, 0.24, d * 0.6, { x, y: 0.34, color: W, r: 0.1 });
      b.box(0.48, 0.14, d * 0.66, { x, y: 0.52, color: col, top: tint(col, 0.1), r: 0.06, finish: 'gloss' });
      b.box(0.5, 0.1, 0.14, { x, y: 0.5, color: '#1f3a2c', r: 0.02 });
    });
    clear(b, 1.86, 0.74, d * 0.9, 0.6);
  },
  cheeseSlices(b, c, d) {
    for (let i = 0; i < 6; i++) b.box(1.74, 0.12, d * 0.86, { x: (i % 2 ? 1 : -1) * 0.02, y: 0.1 + i * 0.135, color: i % 2 ? tint(c, 0.08) : c, r: 0.03, finish: 'satin' });
    for (const [x, y, r] of [
      [-0.62, 0.3, 0.09],
      [0.12, 0.56, 0.11],
      [0.62, 0.24, 0.08],
      [-0.24, 0.72, 0.07],
      [0.5, 0.7, 0.07],
    ])
      icon(b, disc(r), x, y, d * 0.43, tint(c, -0.14), { d: 0.01 });
    b.box(1.88, 0.11, d * 0.95, { y: 0.92, color: '#f0503c', r: 0.03, finish: 'satin' });
    b.box(0.5, 0.36, 0.03, { x: 0.02, y: 0.4, z: d * 0.45, color: W, r: 0.05 });
    icon(b, starShape(0.12, 0.055), 0.02, 0.4, d * 0.475, '#f0503c');
  },
  bacon(b, c, d) {
    b.box(1.88, 0.16, d * 0.94, { y: 0.08, color: W, r: 0.05 });
    for (let i = 0; i < 5; i++) {
      const x = -0.68 + i * 0.34;
      b.sphere(0.32, { x, y: 0.5, z: 0.05, sx: 0.55, sy: 1.1, sz: d * 1.1, rz: -0.3, color: i % 2 ? tint(c, 0.09) : c, finish: 'satin', seg: 14 });
      b.torus(0.33, 0.03, { x: x + 0.02, y: 0.5, z: d * 0.33, sx: 0.55, sy: 1.08, rz: -0.3, color: '#fff0e8', seg: 18 });
    }
    clear(b, 1.86, 0.78, d * 0.92, 0.58);
    b.box(1.88, 0.05, d * 0.94, { y: 0.955, color: '#d8354f', r: 0.02 });
  },
  fish(b, c, d) {
    b.box(1.9, 0.26, d * 0.94, { y: 0.13, color: '#e8f4ff', r: 0.06 });
    for (let i = 0; i < 9; i++) b.box(0.24, 0.2, 0.26, { x: -0.76 + (i % 5) * 0.38, y: 0.3, z: d * (i < 5 ? 0.28 : -0.2), ry: i, rz: i * 0.4, color: '#dff4ff', top: W, r: 0.05, finish: 'gloss' });
    b.sphere(0.34, { x: -0.12, y: 0.58, sx: 2, sy: 0.82, sz: 0.9, color: '#dfeefc', top: c, finish: 'gloss', seg: 20 });
    b.shape(fishShape(0.9), 0.1, { x: 0.52, y: 0.58, color: c, bevel: 0.03, sx: 0.5 });
    b.sphere(0.055, { x: -0.55, y: 0.66, z: 0.24, color: '#241a30', finish: 'gloss', seg: 8 });
    icon(b, leafShape(0.24), -0.02, 0.56, 0.31, tint(c, -0.1), { rz: 1.3 });
    b.box(1.9, 0.05, d * 0.94, { y: 0.955, color: c, r: 0.02 });
    clear(b, 1.86, 0.7, d * 0.9, 0.6);
  },
  berries(b, c, d, v) {
    b.box(1.88, 0.4, d * 0.94, { y: 0.2, color: v === 1 ? '#f4f7ff' : '#d8f5d2', r: 0.07, finish: 'satin' });
    for (let i = 0; i < 6; i++) b.box(0.05, 0.28, 0.02, { x: -0.7 + i * 0.28, y: 0.2, z: d * 0.475, color: v === 1 ? '#cdd8f5' : '#a5dd9c', r: 0 });
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < 5; i++) {
        const x = -0.72 + i * 0.36 + (r % 2 ? 0.1 : 0);
        for (const z of [0.3, -0.1, -0.34]) {
          if (v === 0) strawberry(b, x * 0.95, 0.5 + r * 0.18, d * z, 0.155, c);
          else b.sphere(v === 1 ? 0.15 : 0.16, { x: x * 0.95, y: 0.5 + r * 0.17, z: d * z, color: tint(c, (i % 3) * 0.05 - 0.04), finish: v === 1 ? 'satin' : 'gloss', seg: 10 });
        }
      }
    clear(b, 1.84, 0.56, d * 0.9, 0.66);
    b.box(1.88, 0.045, d * 0.94, { y: 0.957, color: v === 1 ? '#dfe6ff' : '#bfeab6', r: 0.02 });
  },
  mushrooms(b, c, d) {
    b.box(1.88, 0.42, d * 0.94, { y: 0.21, color: c, r: 0.07, finish: 'satin' });
    for (let i = 0; i < 4; i++)
      for (const z of [0.26, -0.25]) {
        const x = -0.66 + i * 0.44;
        b.cyl(0.08, 0.1, 0.25, { x, y: 0.5, z: d * z, color: '#f5ead6', seg: 10 });
        b.sphere(0.22, { x, y: 0.6, z: d * z, sy: 0.85, theta: [0, 1.7], color: '#e8cfa8', top: '#fff7ea', finish: 'satin', seg: 14 });
      }
    clear(b, 1.84, 0.54, d * 0.9, 0.67);
    b.box(1.88, 0.045, d * 0.94, { y: 0.957, color: tint(c, 0.16), r: 0.02 });
    icon(b, disc(0.13), 0, 0.21, d * 0.475, W);
  },
  sandwich(b, c, d) {
    const layer = (y: number, h: number, w: number, col: string, r = 0.03) => b.box(w, h, d * 0.9, { y, color: col, r, finish: 'satin' });
    layer(0.17, 0.32, 1.82, c, 0.1);
    layer(0.37, 0.09, 1.9, '#7ccb4a', 0.04);
    layer(0.46, 0.1, 1.78, '#ffd23a');
    layer(0.56, 0.1, 1.84, '#f25a4a', 0.04);
    layer(0.65, 0.08, 1.9, '#8fd85a', 0.035);
    layer(0.825, 0.3, 1.82, tint(c, 0.04), 0.1);
    for (const x of [-0.45, 0.45]) b.box(0.62, 0.6, d * 0.93, { x, y: 0.31, color: x < 0 ? '#fff4df' : '#ffe0ea', r: 0.03 });
    for (const x of [-0.45, 0.45]) icon(b, heartShape(0.24), x, 0.31, d * 0.475, RED);
  },
  lunchbox(b, c, d) {
    b.box(1.88, 0.66, d * 0.94, { y: 0.33, color: c, r: 0.12, finish: 'gloss', seg: 3 });
    b.box(1.9, 0.34, d * 0.95, { y: 0.805, color: tint(c, 0.14), r: 0.1, finish: 'gloss', seg: 3 });
    b.box(1.86, 0.05, d * 0.93, { y: 0.64, color: W, r: 0.02 });
    for (const x of [-0.62, 0.62]) b.box(0.26, 0.26, 0.08, { x, y: 0.66, z: d * 0.48, color: W, r: 0.05, finish: 'satin' });
    pawIcon(b, 0, 0.32, d * 0.475, 0.62, W);
  },
  croissants(b, c, d) {
    b.box(1.88, 0.1, d * 0.94, { y: 0.05, color: '#fff0f5', r: 0.04 });
    b.box(1.9, 0.05, d * 0.96, { y: 0.11, color: PINK, r: 0.02 });
    for (const x of [-0.45, 0.45])
      for (let i = -3; i <= 3; i++) {
        const k = 1 - Math.abs(i) * 0.17;
        b.sphere(0.27 * k, {
          x: x + i * 0.125,
          y: 0.36 + (3 - Math.abs(i)) * 0.045,
          z: 0.16 - Math.abs(i) * 0.08,
          sx: 0.62,
          sy: 1.1,
          rz: -i * 0.16,
          color: tint(c, -0.09),
          top: tint(c, 0.12),
          finish: 'satin',
          seg: 12,
        });
      }
  },
  carrots(b, c, d) {
    for (const [y, z, dx] of [
      [0.24, 0.3, 0],
      [0.24, -0.26, 0.05],
      [0.64, 0.05, -0.06],
    ]) {
      b.cone(0.22, 1.36, { x: -0.22 + dx, y, z: d * z, rz: Math.PI / 2, color: tint(c, -0.03), top: tint(c, 0.06), finish: 'satin', seg: 14 });
      b.sphere(0.22, { x: 0.46 + dx, y, z: d * z, sx: 0.45, color: c, seg: 12 });
      for (let i = 0; i < 3; i++) b.torus(0.17 - i * 0.045, 0.012, { x: 0.2 - i * 0.3 + dx, y, z: d * z, ry: Math.PI / 2, color: tint(c, -0.12), seg: 14 });
      for (let i = 0; i < 4; i++)
        b.sphere(0.1, { x: 0.7 + dx, y: y + (i - 1.5) * 0.09, z: d * z + (i % 2) * 0.05, sx: 2, sy: 0.6, sz: 0.5, rz: (i - 1.5) * 0.35, color: i % 2 ? LEAF : LEAF_D, seg: 8 });
    }
    b.torus(0.34, 0.035, { x: 0.36, y: 0.42, ry: Math.PI / 2, sx: 1.2, color: '#5a7ff0', seg: 20 });
  },
  peas(b, c, d, v) {
    b.box(1.86, 0.92, d * 0.86, { y: 0.49, color: c, r: 0.26, seg: 4, finish: 'gloss' });
    for (const x of [-0.88, 0.88]) b.box(0.13, 0.86, d * 0.7, { x, y: 0.49, color: tint(c, -0.1), r: 0.03 });
    b.box(1.2, 0.54, 0.05, { y: 0.5, z: d * 0.415, color: W, r: 0.12 });
    const col = v === 1 ? '#7a5ce0' : v === 2 ? '#ffb81e' : '#4fb84c';
    for (let i = 0; i < 5; i++) b.sphere(0.105, { x: -0.36 + i * 0.18, y: 0.42 + (i % 2) * 0.13, z: d * 0.44, sz: 0.5, color: col, finish: 'gloss', seg: 10 });
    snow(b, 0.62, 0.78, d * 0.41, 0.3);
    b.box(1.6, 0.06, d * 0.6, { y: 0.955, color: tint(c, 0.06), r: 0.03 });
  },
  gelato(b, c, d) {
    b.box(1.8, 0.7, d * 0.88, { y: 0.35, color: W, r: 0.14, seg: 3, finish: 'satin' });
    b.box(1.82, 0.4, d * 0.885, { y: 0.36, color: c, r: 0.12, seg: 3, finish: 'satin' });
    b.box(1.9, 0.26, d * 0.95, { y: 0.845, color: tint(c, -0.1), r: 0.1, seg: 3, finish: 'gloss' });
    for (const [x, col] of [
      [-0.16, '#ffb6d2'],
      [0.16, '#fff0c0'],
      [0, '#a9e6cf'],
    ] as [number, string][])
      b.sphere(0.15, { x, y: x ? 0.38 : 0.52, z: d * 0.44, sz: 0.45, color: col, seg: 12 });
    b.shape(starShape(0.2, 0.2, 3), 0.03, { y: 0.17, z: d * 0.455, rz: Math.PI, sx: 1.1, color: '#e0a050', bevel: 0.01 });
    snow(b, -0.64, 0.36, d * 0.45, 0.32);
    snow(b, 0.64, 0.36, d * 0.45, 0.32);
  },
  iceCubes(b, c, d) {
    b.box(1.9, 0.3, d * 0.95, { y: 0.15, color: '#4aa6f0', r: 0.06, finish: 'gloss' });
    for (let y = 0; y < 2; y++)
      for (let i = 0; i < 5; i++)
        for (const z of [0.27, -0.2])
          b.box(0.32, 0.31, 0.44, { x: -0.7 + i * 0.35, y: 0.48 + y * 0.33, z: d * z, ry: ((i * 7 + y * 3) % 5) * 0.05 - 0.1, color: tint(c, -0.03), top: W, r: 0.06, finish: 'gloss' });
    snow(b, 0, 0.15, d * 0.48, 0.24);
  },
  pizza(b, c, d) {
    for (const y of [0, 0.488]) {
      b.box(2.86, 0.47, d * 0.96, { y: y + 0.24, color: c, r: 0.04 });
      b.box(2.87, 0.08, d * 0.965, { y: y + 0.4, color: tint(c, -0.1), r: 0.02 });
      for (const x of [-1.1, 1.1]) b.box(0.4, 0.1, 0.02, { x, y: y + 0.2, z: d * 0.482, color: '#d8354f', r: 0 });
      const s = new THREE.Shape();
      s.moveTo(-0.24, 0.12);
      s.lineTo(0.24, 0.12);
      s.lineTo(0, -0.16);
      icon(b, s, 0, y + 0.2, d * 0.48, '#ffcf3d');
      b.box(0.54, 0.06, 0.05, { y: y + 0.33, z: d * 0.485, color: '#c97a34', r: 0.02 });
      icon(b, disc(0.045), -0.07, y + 0.25, d * 0.5, RED);
      icon(b, disc(0.045), 0.08, y + 0.24, d * 0.5, RED);
      icon(b, disc(0.035), 0.01, y + 0.15, d * 0.5, RED);
    }
  },
  macarons(b, c, d) {
    b.box(2.86, 0.26, d * 0.94, { y: 0.13, color: c, r: 0.06, finish: 'satin' });
    const cols = ['#ff9ec4', '#a9e6cf', '#fff0a8', '#c5b2ff', '#ffbf94', '#9fd3ff', '#ff9ec4'];
    cols.forEach((col, i) => {
      const x = -1.14 + i * 0.38;
      for (const s of [-1, 1]) b.cyl(0.27, 0.27, 0.11, { x: x + s * 0.085, y: 0.53, z: 0.08, rz: Math.PI / 2, color: col, top: tint(col, 0.06), finish: 'satin', seg: 18 });
      b.cyl(0.23, 0.23, 0.08, { x, y: 0.53, z: 0.08, rz: Math.PI / 2, color: W, seg: 14 });
    });
    clear(b, 2.8, 0.7, d * 0.9, 0.6);
    b.box(2.86, 0.05, d * 0.94, { y: 0.955, color: tint(c, -0.08), r: 0.02 });
    icon(b, heartShape(0.18), 0, 0.13, d * 0.475, W);
  },
  cucumber(b, c) {
    b.capsule(0.4, 2.02, { y: 0.41, rz: Math.PI / 2, color: tint(c, -0.03), top: tint(c, 0.03), finish: 'satin' });
    for (let i = 0; i < 6; i++) b.box(2.3, 0.05, 0.03, { y: 0.41 + Math.sin(i * 1.047 + 0.4) * 0.395, z: Math.cos(i * 1.047 + 0.4) * 0.395, rx: -(i * 1.047 + 0.4), color: '#7fd06a', r: 0.01 });
    b.sphere(0.1, { x: 1.4, y: 0.41, color: '#d8f0a0', seg: 8 });
    b.cyl(0.05, 0.07, 0.12, { x: -1.4, y: 0.41, rz: Math.PI / 2, color: LEAF_D, seg: 8 });
  },
  baguette(b, c, d) {
    b.capsule(0.4, 2.04, { y: 0.42, rz: Math.PI / 2, sz: 1.2, color: tint(c, -0.08), top: tint(c, 0.1), finish: 'satin' });
    for (let i = 0; i < 5; i++) b.sphere(0.16, { x: -0.95 + i * 0.45, y: 0.72, z: 0.12, sx: 0.7, sy: 0.3, sz: 2, ry: 0.6, color: '#fbe6bd', seg: 10 });
    b.box(1.3, 0.62, d * 0.84, { x: 0.52, y: 0.34, color: '#fff4df', r: 0.24, seg: 4 });
    b.box(1.31, 0.12, d * 0.845, { x: 0.52, y: 0.34, color: '#6f8ff0', r: 0.05 });
  },
  frozenPizza(b, c, d) {
    b.box(2.88, 0.975, d * 0.96, { y: 0.487, color: c, r: 0.04, finish: 'satin' });
    b.box(2.89, 0.2, d * 0.965, { y: 0.86, color: W, r: 0.04 });
    b.sphere(0.62, { y: 0.02, z: d * 0.4, sz: 0.36, theta: [0, Math.PI / 2], color: '#e8a24a', seg: 24 });
    b.sphere(0.54, { y: 0.03, z: d * 0.42, sz: 0.38, theta: [0, Math.PI / 2], color: '#ffd23a', top: '#ffb52e', seg: 24 });
    for (const [x, y] of [
      [-0.27, 0.2],
      [0.02, 0.38],
      [0.28, 0.18],
    ])
      b.sphere(0.085, { x, y, z: d * 0.5, sz: 0.4, color: RED, seg: 10 });
    snow(b, -1.05, 0.42, d * 0.485, 0.46);
    snow(b, 1.05, 0.42, d * 0.485, 0.46);
  },
  fishFingers(b, c, d) {
    b.box(1.9, 0.975, d * 0.95, { y: 0.487, color: c, r: 0.04, finish: 'satin' });
    b.box(1.91, 0.22, d * 0.955, { y: 0.84, color: W, r: 0.04 });
    icon(b, fishShape(0.84), -0.2, 0.4, d * 0.48, W);
    icon(b, disc(0.035), -0.48, 0.44, d * 0.5, '#241a30');
    snow(b, 0.62, 0.4, d * 0.48, 0.42);
    b.box(0.8, 0.07, 0.02, { y: 0.84, z: d * 0.48, color: c, r: 0 });
  },

  /* --- big things --- */
  melon(b, c) {
    const n = 12;
    for (let i = 0; i < n; i++) b.sphere(0.94, { y: 0.92, sy: 0.98, phi: [(i / n) * Math.PI * 2, (Math.PI * 2) / n], color: i % 2 ? '#256b34' : tint(c, 0.08), finish: 'gloss', seg: 20 });
    b.cyl(0.035, 0.05, 0.16, { y: 1.88, rz: 0.3, color: '#7a5a2c', seg: 8 });
    b.sphere(0.13, { x: -0.4, y: 1.4, z: 0.68, sz: 0.4, sy: 0.7, color: '#d8f5c8', seg: 10 });
  },
  lettuce(b, c) {
    // a round head with curly leaves folded around it
    b.sphere(0.74, { y: 0.98, color: tint(c, 0.1), top: tint(c, 0.22), finish: 'satin', seg: 20 });
    for (let r = 0; r < 3; r++) {
      const n = 7 - r;
      const y = 0.52 + r * 0.42;
      const R = [0.62, 0.66, 0.42][r];
      const shade = tint(c, -0.12 + r * 0.07);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + r * 0.45;
        b.sphere(0.5, { x: Math.sin(a) * R * 0.62, y, z: Math.cos(a) * R * 0.62, sx: 0.92, sy: 1, sz: 0.62, ry: a, color: shade, top: tint(shade, 0.12), finish: 'satin', seg: 12 });
        for (let k = -2; k <= 2; k++) {
          const q = a + k * 0.17;
          b.sphere(0.115, { x: Math.sin(q) * (R + 0.16), y: y + 0.36 - Math.abs(k) * 0.075, z: Math.cos(q) * (R + 0.16), color: tint(shade, 0.16), finish: 'satin', seg: 7 });
        }
      }
    }
    b.cyl(0.2, 0.26, 0.14, { y: 0.07, color: '#f3f8dc', seg: 12 });
  },
  pumpkin(b, c) {
    for (let i = 0; i < 9; i++)
      b.sphere(0.5, {
        x: Math.sin(i * 0.698) * 0.42,
        y: 0.78,
        z: Math.cos(i * 0.698) * 0.42,
        sx: 0.78,
        sy: 1.5,
        sz: 1.02,
        ry: i * 0.698,
        color: tint(c, -0.09),
        top: tint(c, 0.05),
        finish: 'satin',
        seg: 14,
      });
    b.cyl(0.09, 0.15, 0.36, { x: 0.03, y: 1.66, rz: -0.25, color: '#6f8f3a', seg: 8 });
    b.shape(leafShape(0.5), 0.04, { x: -0.3, y: 1.62, z: 0.1, rz: 1.2, rx: -0.4, color: LEAF, bevel: 0.015 });
  },
  pot(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.74, 0],
        [0.82, 0.08],
        [0.82, 1.36],
        [0, 1.36],
      ],
      { color: c, finish: 'gloss', seg: 30 },
    );
    b.lathe(
      [
        [0.825, 0.5],
        [0.825, 0.86],
      ],
      { color: W, finish: 'gloss', seg: 30 },
    );
    b.cyl(0.86, 0.86, 0.08, { y: 1.4, color: '#dfe5ef', finish: 'metal', seg: 30 });
    b.lathe(
      [
        [0.86, 1.44],
        [0.8, 1.6],
        [0, 1.72],
      ],
      { color: tint(c, 0.05), finish: 'gloss', seg: 30 },
    );
    b.cyl(0.42, 0.3, 0.24, { y: 1.85, color: '#4a3a5c', finish: 'satin', seg: 18 });
    for (const s of [-1, 1]) b.torus(0.17, 0.05, { x: s * 0.8, y: 1.08, sy: 0.9, rx: Math.PI / 2, color: '#4a3a5c', seg: 18 });
    icon(b, heartShape(0.3), 0, 0.68, 0.83, c);
  },
  bento(b, c, d) {
    for (let i = 0; i < 3; i++) {
      b.box(1.8, 0.56, d * 0.84, { y: 0.29 + i * 0.58, color: i === 1 ? tint(c, 0.08) : c, r: 0.09, seg: 3, finish: 'gloss' });
      b.box(1.81, 0.04, d * 0.845, { y: 0.03 + i * 0.58, color: GOLD, r: 0.01 });
    }
    b.box(1.86, 0.22, d * 0.88, { y: 1.865, color: '#2c2838', r: 0.08, seg: 3, finish: 'gloss' });
    b.box(0.3, 1.94, d * 0.9, { y: 0.985, color: '#ffe3a0', r: 0.04 });
    for (let i = 0; i < 5; i++) icon(b, disc(0.11), 0 + Math.sin(i * 1.257) * 0.15, 0.98 + Math.cos(i * 1.257) * 0.15, d * 0.46, PINK);
    icon(b, disc(0.07), 0, 0.98, d * 0.48, '#ffd23a');
  },
  cake(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.5, 0],
        [0.4, 0.06],
        [0.14, 0.12],
        [0.14, 0.28],
        [0.9, 0.34],
        [0.9, 0.4],
        [0, 0.4],
      ],
      { color: W, finish: 'gloss', seg: 30 },
    );
    b.cyl(0.72, 0.72, 0.66, { y: 0.74, color: tint(c, -0.02), seg: 30 });
    b.cyl(0.725, 0.725, 0.1, { y: 0.7, color: W, seg: 30 });
    const top = c === '#7a4326' ? '#ffe6c9' : W;
    b.cyl(0.75, 0.75, 0.14, { y: 1.1, color: top, finish: 'gloss', seg: 30 });
    for (let i = 0; i < 12; i++)
      b.capsule(0.07, 0.1 + ((i * 5) % 4) * 0.05, { x: Math.sin(i * 0.5236) * 0.72, y: 0.98 - ((i * 5) % 4) * 0.02, z: Math.cos(i * 0.5236) * 0.72, color: top, finish: 'gloss' });
    for (let i = 0; i < 6; i++) strawberry(b, Math.sin(i * 1.047) * 0.46, 1.26, Math.cos(i * 1.047) * 0.46, 0.13);
    b.sphere(0.88, { y: 0.98, sy: 0.98, color: '#f2fbff', finish: 'glass', seg: 26, theta: [0, 2.05] });
    b.sphere(0.09, { y: 1.88, color: GOLD, finish: 'satin', seg: 12 });
  },
  chicken(b, c) {
    b.lathe(
      [
        [0, 0.06],
        [0.5, 0.04],
        [0.92, 0.18],
        [0.95, 0.2],
        [0, 0.18],
      ],
      { color: W, finish: 'gloss', seg: 30 },
    );
    for (let i = 0; i < 10; i++) b.sphere(0.2, { x: Math.sin(i * 0.628) * 0.74, y: 0.26, z: Math.cos(i * 0.628) * 0.66, sy: 0.5, color: i % 2 ? '#7ccb4a' : LEAF, seg: 8 });
    b.sphere(0.62, { y: 0.78, sx: 1.06, sy: 0.9, color: tint(c, -0.09), top: tint(c, 0.09), finish: 'gloss', seg: 22 });
    b.sphere(0.42, { y: 1.06, z: 0.12, color: tint(c, 0.02), top: tint(c, 0.12), finish: 'gloss', seg: 18 });
    for (const s of [-1, 1]) {
      b.sphere(0.3, { x: s * 0.48, y: 0.72, z: 0.42, sy: 1.15, rz: s * 0.5, color: c, top: tint(c, 0.1), finish: 'gloss', seg: 14 });
      b.cyl(0.06, 0.06, 0.4, { x: s * 0.62, y: 1.08, z: 0.52, rz: -s * 0.4, color: CREAM, seg: 10 });
      b.sphere(0.11, { x: s * 0.72, y: 1.3, z: 0.52, color: W, seg: 10 });
    }
    b.sphere(0.13, { x: -0.72, y: 0.42, z: 0.62, color: RED, finish: 'gloss', seg: 10 });
    b.sphere(0.13, { x: 0.74, y: 0.42, z: 0.6, color: '#ffd23a', finish: 'gloss', seg: 10 });
  },
  sixpack(b, c, d) {
    for (let y = 0; y < 2; y++)
      for (let i = 0; i < 3; i++)
        for (const z of [0.3, 0, -0.3]) {
          const x = -0.63 + i * 0.63;
          b.cyl(0.3, 0.3, 0.88, { x, y: 0.47 + y * 0.985, z: d * z, color: c, finish: 'gloss', seg: 16 });
          b.cyl(0.24, 0.24, 0.965, { x, y: 0.49 + y * 0.985, z: d * z, color: '#e9edf5', finish: 'metal', seg: 14 });
          if (z > 0) icon(b, starShape(0.16, 0.07), x, 0.47 + y * 0.985, d * 0.3 + 0.3, W);
        }
    for (const y of [0.76, 1.75]) b.box(1.9, 0.13, d * 0.92, { y, color: '#3a2f55', r: 0.05, finish: 'satin' });
  },
  iceCake(b, c, d) {
    b.box(1.88, 0.2, d * 0.92, { y: 0.1, color: W, r: 0.05 });
    b.box(1.6, 0.4, d * 0.74, { y: 0.4, color: tint(c, -0.02), r: 0.08 });
    b.box(1.6, 0.3, d * 0.74, { y: 0.74, color: '#fff4df', r: 0.06 });
    b.box(1.6, 0.4, d * 0.74, { y: 1.08, color: tint(c, 0.06), r: 0.08 });
    for (let i = 0; i < 5; i++) {
      b.sphere(0.17, { x: -0.64 + i * 0.32, y: 1.34, z: d * 0.28, sy: 0.9, color: W, seg: 10 });
      b.sphere(0.075, { x: -0.64 + i * 0.32, y: 1.52, z: d * 0.28, color: RED, finish: 'gloss', seg: 8 });
      b.capsule(0.07, 0.1 + (i % 2) * 0.12, { x: -0.64 + i * 0.32, y: 1.12, z: d * 0.37, color: W });
    }
    clear(b, 1.82, 1.7, d * 0.88, 1.02);
    b.box(1.88, 0.1, d * 0.92, { y: 1.93, color: c, r: 0.04, finish: 'satin' });
    snow(b, 0, 0.72, d * 0.385, 0.34, '#7fc8ff');
  },
  jug(b, c) {
    for (const s of [-1, 1]) for (const z of [-0.5, 0.5]) b.cyl(0.07, 0.07, 0.6, { x: s * 0.62, y: 0.3, z, color: '#c98b55', seg: 8 });
    b.box(1.56, 0.14, 1.4, { y: 0.62, color: '#d99a56', r: 0.05 });
    b.lathe(
      [
        [0, 0.72],
        [0.68, 0.72],
        [0.72, 0.8],
        [0.72, 1.95],
        [0, 1.95],
      ],
      { color: c, top: tint(c, 0.1), finish: 'gloss', seg: 28 },
    );
    for (let i = 0; i < 5; i++)
      b.cyl(0.2, 0.2, 0.05, { x: Math.sin(i * 0.8 - 1.6) * 0.72, y: 1.05 + (i % 2) * 0.42, z: Math.cos(i * 0.8 - 1.6) * 0.72, rx: Math.PI / 2, rz: 0, ry: 0, color: i % 2 ? '#fff2a0' : W, seg: 16 });
    b.lathe(
      [
        [0.76, 0.72],
        [0.8, 0.8],
        [0.8, 2.3],
        [0.66, 2.5],
      ],
      { color: '#f2fbff', finish: 'glass', seg: 28 },
    );
    b.cyl(0.7, 0.7, 0.16, { y: 2.56, color: GOLD, finish: 'satin', seg: 26 });
    b.sphere(0.15, { y: 2.76, color: GOLD, finish: 'satin', seg: 12 });
    b.cyl(0.07, 0.07, 0.26, { y: 0.9, z: 0.86, rx: Math.PI / 2, color: '#dfe5ef', finish: 'metal', seg: 10 });
    b.box(0.08, 0.26, 0.08, { y: 1.02, z: 0.95, color: RED, r: 0.03 });
    b.cyl(0.05, 0.05, 0.18, { y: 0.82, z: 0.96, color: '#dfe5ef', finish: 'metal', seg: 8 });
  },
  crate(b, c, d) {
    const cols = ['#ffd93b', '#ff6f9f', '#58d6c0', '#ff8f3a', '#7fb0ff'];
    for (let i = 0; i < 5; i++)
      for (const z of [0.24, -0.2]) {
        b.cyl(0.24, 0.24, 1.0, { x: -1.08 + i * 0.54, y: 0.62, z: d * z, color: cols[(i + (z < 0 ? 2 : 0)) % 5], finish: 'gloss', seg: 14 });
        b.cyl(0.09, 0.2, 0.42, { x: -1.08 + i * 0.54, y: 1.32, z: d * z, color: tint(cols[(i + (z < 0 ? 2 : 0)) % 5], 0.06), finish: 'gloss', seg: 12 });
        b.cyl(0.11, 0.11, 0.12, { x: -1.08 + i * 0.54, y: 1.57, z: d * z, color: W, seg: 10 });
      }
    for (const y of [0.2, 0.66]) for (const s of [-1, 1]) b.box(2.88, 0.34, 0.09, { y, z: (s * d) / 2.15, color: y < 0.5 ? c : tint(c, 0.05), r: 0.03 });
    for (const s of [-1, 1]) {
      b.box(0.12, 1.97, 0.14, { x: s * 1.38, y: 0.985, z: d * 0.46, color: tint(c, -0.1), r: 0.03 });
      b.box(0.12, 1.97, 0.14, { x: s * 1.38, y: 0.985, z: -d * 0.46, color: tint(c, -0.1), r: 0.03 });
      for (const y of [0.2, 0.66, 1.85]) b.box(0.09, y > 1 ? 0.22 : 0.34, d * 0.9, { x: s * 1.4, y, color: c, r: 0.03 });
    }
    for (const s of [-1, 1]) b.box(2.88, 0.22, 0.12, { y: 1.86, z: (s * d) / 2.15, color: tint(c, -0.04), r: 0.03 });
    icon(b, heartShape(0.26), 0, 0.44, d * 0.5, RED);
  },
  fruitBowl(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.5, 0],
        [0.42, 0.1],
        [0.9, 0.62],
        [1.02, 0.86],
        [0.98, 0.9],
        [0.8, 0.7],
        [0, 0.4],
      ],
      { sx: 1.38, sz: 0.95, color: c, top: tint(c, 0.14), finish: 'gloss', seg: 32 },
    );
    const f: [number, number, number, number, string][] = [
      [-0.85, 1.0, 0.25, 0.34, '#ee2f3f'],
      [-0.28, 1.06, 0.42, 0.36, '#ff8c1a'],
      [0.34, 1.02, 0.42, 0.34, '#7ccb3a'],
      [0.9, 1.0, 0.2, 0.33, '#ffdd2e'],
      [-0.5, 1.02, -0.35, 0.36, '#ffcf3d'],
      [0.5, 1.02, -0.35, 0.36, '#ee2f3f'],
      [0.02, 1.46, 0.05, 0.34, '#ff6a5c'],
    ];
    for (const [x, y, z, r, col] of f) {
      b.sphere(r, { x, y, z, color: tint(col, -0.05), top: tint(col, 0.06), finish: 'gloss', seg: 16 });
      b.cyl(0.02, 0.02, 0.1, { x, y: y + r + 0.02, z, color: BROWN, seg: 5 });
    }
    for (let i = 0; i < 9; i++) b.sphere(0.12, { x: 0.52 + (i % 3) * 0.16, y: 1.5 - Math.floor(i / 3) * 0.17, z: 0.34 - (i % 2) * 0.08, color: '#8a4fd8', top: '#b98cff', finish: 'gloss', seg: 8 });
    b.shape(leafShape(0.36), 0.03, { x: 0.16, y: 1.86, z: 0.1, rz: -0.9, color: LEAF, bevel: 0.01 });
  },
  feast(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.9, 0],
        [1.02, 0.12],
        [1.04, 0.18],
        [0, 0.16],
      ],
      { sx: 1.38, sz: 0.98, color: '#e9edf5', finish: 'metal', seg: 36 },
    );
    for (let i = 0; i < 16; i++) b.sphere(0.13, { x: Math.sin(i * 0.3927) * 1.22, y: 0.24, z: Math.cos(i * 0.3927) * 0.86, color: i % 4 === 0 ? RED : i % 2 ? LEAF : '#7ccb4a', seg: 8 });
    b.sphere(0.8, { y: 0.24, sx: 1.42, sy: 1.72, sz: 1.02, theta: [0, Math.PI / 2], color: tint(c, -0.03), top: tint(c, 0.12), finish: 'metal', seg: 32 });
    b.torus(0.8, 0.05, { y: 0.28, rx: Math.PI / 2, sx: 1.42, sy: 1.02, color: '#f6dd8a', finish: 'metal', seg: 36 });
    b.cyl(0.05, 0.05, 0.1, { y: 1.64, color: '#f6dd8a', finish: 'metal', seg: 10 });
    b.sphere(0.14, { y: 1.78, color: '#f6dd8a', finish: 'metal', seg: 14 });
    b.shape(heartShape(0.5), 0.05, { y: 0.9, z: 0.78, rx: -0.35, color: W, bevel: 0.02 });
  },

  /* --- with a step in it --- */
  bananas(b, c, d) {
    for (const [z, k] of [
      [0.3, 0],
      [0.02, 0.05],
      [-0.26, 0.1],
    ]) {
      const pts = [
        v3(-0.55, 1.78, d * z * 0.3),
        v3(-0.72 + k, 1.25, d * z),
        v3(-0.52 + k, 0.62, d * z * 1.1),
        v3(0, 0.28 + k * 0.4, d * z * 1.1),
        v3(0.52, 0.32 + k, d * z),
        v3(0.86, 0.62 + k, d * z),
      ];
      b.tube(pts, 0.2, { color: tint(c, -0.03), top: tint(c, 0.05), finish: 'satin', seg: 26 });
      b.sphere(0.2, { x: 0.86, y: 0.62 + k, z: d * z, color: c, seg: 10 });
      b.sphere(0.075, { x: 0.94, y: 0.78 + k, z: d * z, color: BROWN, seg: 8 });
      b.tube(
        pts.slice(1, 5).map((p) => p.clone().add(v3(0.04, 0.02, 0.19))),
        0.018,
        { color: tint(c, -0.14), seg: 18 },
      );
    }
    b.cyl(0.13, 0.19, 0.26, { x: -0.54, y: 1.84, color: BROWN, seg: 8 });
    b.box(0.26, 0.17, 0.03, { x: -0.5, y: 0.62, z: d * 0.33 + 0.2, rz: -0.9, color: '#2f7fd8', r: 0.05 });
  },
  cheese(b, c, d, v) {
    const rind = v ? '#e0463c' : tint(c, -0.09);
    b.box(1.9, 0.975, d * 0.94, { y: 0.487, color: c, r: 0.06, finish: 'satin' });
    b.box(0.92, 1.0, d * 0.94, { x: 0.49, y: 1.475, color: tint(c, 0.03), r: 0.06, finish: 'satin' });
    b.box(0.93, 0.1, d * 0.945, { x: 0.49, y: 1.93, color: rind, r: 0.03, finish: 'satin' });
    b.box(1.91, 0.1, d * 0.945, { y: 0.05, color: rind, r: 0.03, finish: 'satin' });
    for (const [x, y, r] of [
      [-0.6, 0.52, 0.17],
      [-0.18, 0.3, 0.1],
      [0.24, 0.62, 0.14],
      [0.66, 0.34, 0.12],
      [0.36, 1.32, 0.15],
      [0.7, 1.62, 0.1],
      [-0.3, 0.76, 0.08],
    ]) {
      b.sphere(r, { x, y, z: d * 0.465, sz: 0.25, color: tint(c, -0.16), seg: 14 });
      b.sphere(r * 0.74, { x: x + r * 0.12, y: y - r * 0.12, z: d * 0.485, sz: 0.2, color: tint(c, -0.07), seg: 12 });
    }
  },
  teapot(b, c) {
    b.box(1.88, 0.1, 1.5, { y: 0.05, color: '#d99a56', r: 0.04 });
    b.lathe(
      [
        [0, 0.1],
        [0.36, 0.1],
        [0.42, 0.3],
        [0.42, 1.2],
        [0.36, 1.5],
        [0.38, 1.62],
        [0, 1.62],
      ],
      { x: 0.48, color: c, top: tint(c, 0.1), finish: 'gloss', seg: 24 },
    );
    b.lathe(
      [
        [0.426, 0.5],
        [0.426, 0.98],
      ],
      { x: 0.48, color: W, finish: 'gloss', seg: 24 },
    );
    b.cyl(0.4, 0.4, 0.32, { x: 0.48, y: 1.79, color: W, finish: 'gloss', seg: 24 });
    b.cyl(0.41, 0.41, 0.06, { x: 0.48, y: 1.66, color: GOLD, seg: 24 });
    icon(b, leafShape(0.36), 0.48, 0.74, 0.44, LEAF, { rz: 0.5 });
    b.torus(0.24, 0.05, { x: 0.12, y: 1.16, sx: 0.55, sy: 1.1, color: c, finish: 'gloss', seg: 18 });
    b.lathe(
      [
        [0, 0.1],
        [0.28, 0.1],
        [0.34, 0.8],
        [0, 0.8],
      ],
      { x: -0.48, color: '#e8a24a', top: '#ffc56a', finish: 'gloss', seg: 20 },
    );
    b.lathe(
      [
        [0.3, 0.1],
        [0.37, 0.9],
      ],
      { x: -0.48, color: '#f2fbff', finish: 'glass', seg: 20 },
    );
    b.cyl(0.39, 0.39, 0.09, { x: -0.48, y: 0.93, color: c, finish: 'satin', seg: 20 });
    b.cyl(0.13, 0.13, 0.04, { x: -0.42, y: 0.6, z: 0.31, rx: Math.PI / 2, color: '#ffe23a', seg: 14 });
  },
  tierCake(b, c) {
    const tier = (y: number, r: number, sx: number, h: number) => {
      b.cyl(r, r, h, { y: y + h / 2, sx, color: c, seg: 34 });
      b.cyl(r * 1.015, r * 1.015, h * 0.2, { y: y + h * 0.9, sx, color: W, finish: 'gloss', seg: 34 });
      const n = Math.round(12 * r * sx);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        b.capsule(0.07, 0.06 + ((i * 5) % 3) * 0.07, { x: Math.sin(a) * r * sx, y: y + h * 0.76, z: Math.cos(a) * r, color: W, finish: 'gloss' });
        b.sphere(0.075, { x: Math.sin(a) * r * sx, y: y + 0.07, z: Math.cos(a) * r, color: tint(c, 0.1), seg: 8 });
      }
    };
    tier(0, 0.96, 1.46, 0.975);
    tier(0.98, 0.45, 1, 0.97);
    for (const x of [-0.9, 0, 0.9]) icon(b, heartShape(0.26), x, 0.44, x ? 0.76 : 0.97, RED);
    icon(b, heartShape(0.2), 0, 1.4, 0.46, RED);
  },
  toaster(b, c) {
    b.box(2.88, 0.1, 1.7, { y: 0.05, color: W, r: 0.05, finish: 'gloss' });
    b.box(2.89, 0.04, 1.71, { y: 0.1, color: '#7fb0ff', r: 0.02 });
    for (let i = 0; i < 8; i++) b.cyl(0.42, 0.42, 0.2, { x: -0.98 + (i % 2 ? 0.02 : -0.02), y: 0.22 + i * 0.217, color: tint(c, -0.07), top: tint(c, 0.12), finish: 'satin', seg: 22 });
    b.cyl(0.36, 0.36, 0.06, { x: -0.98, y: 1.935, color: '#ffe08a', finish: 'gloss', seg: 18 });
    for (const [a, l] of [
      [0.2, 0.5],
      [-0.7, 0.35],
      [0.9, 0.28],
    ])
      b.capsule(0.06, l, { x: -0.98 + Math.sin(a) * 0.4, y: 1.86 - l / 2, z: Math.cos(a) * 0.4, color: '#c96a1e', finish: 'gloss' });
    for (let i = 0; i < 3; i++) {
      const y = 0.25 + i * 0.285;
      b.box(1.8, 0.26, 1.4, { x: 0.5, y, color: tint(c, i % 2 ? 0.04 : -0.02), r: 0.06, finish: 'satin' });
      for (let k = 0; k < 6; k++) b.box(0.17, 0.12, 0.03, { x: -0.22 + k * 0.29, y, z: 0.7, color: tint(c, -0.16), r: 0.02 });
    }
  },
  dessert(b, c, d) {
    const block = (x: number, y: number, w: number) => {
      const L: [number, string][] = [
        [0.2, '#e8b872'],
        [0.14, W],
        [0.2, c],
        [0.14, W],
        [0.18, '#e8b872'],
      ];
      let yy = y;
      for (const [h, col] of L) {
        b.box(w, h, d * 0.8, { x, y: yy + h / 2, color: col, r: 0.03, finish: 'satin' });
        yy += h;
      }
      b.box(w + 0.02, 0.1, d * 0.81, { x, y: y + 0.925, color: tint(c, 0.06), r: 0.03, finish: 'gloss' });
      for (let i = 0; i < Math.round(w * 2.2); i++) b.capsule(0.05, 0.06 + (i % 3) * 0.05, { x: x - w / 2 + 0.2 + i * 0.44, y: y + 0.84, z: d * 0.405, color: tint(c, 0.06), finish: 'gloss' });
    };
    block(0, 0, 2.86);
    block(0.49, 0.985, 1.88);
    for (const [x, y] of [
      [-0.95, 0.4],
      [0, 0.4],
      [0.95, 0.4],
      [0.05, 1.38],
      [0.95, 1.38],
    ])
      icon(b, starShape(0.13, 0.06), x, y, d * 0.41, GOLD);
  },
};

export const COLORS: Record<GoodId, string[]> = { ...BASE_COLORS, ...MORE_COLORS, ...DRY_COLORS, ...HOME_COLORS, ...SHOP_COLORS, ...PET_COLORS };
export const MODELS: Record<GoodId, (b: B, c: string, d: number, v: number) => void> = { ...BASE_MODELS, ...MORE_MODELS, ...DRY_MODELS, ...HOME_MODELS, ...SHOP_MODELS, ...PET_MODELS };

/** The cat's own tin: it stays where it is. */
function catTin(b: B) {
  b.cyl(0.455, 0.455, 0.9, { y: 0.47, color: '#7a55d8', top: '#9a78f0', finish: 'gloss', seg: 28 });
  b.cyl(0.46, 0.46, 0.05, { y: 0.03, color: GOLD, finish: 'metal', seg: 28 });
  b.cyl(0.46, 0.46, 0.06, { y: 0.945, color: GOLD, finish: 'metal', seg: 28 });
  icon(b, disc(0.27), 0, 0.46, 0.45, CREAM);
  for (const s of [-1, 1]) icon(b, starShape(0.13, 0.065, 3), s * 0.18, 0.68, 0.45, CREAM);
  icon(b, disc(0.035), -0.1, 0.5, 0.475, '#241a30');
  icon(b, disc(0.035), 0.1, 0.5, 0.475, '#241a30');
  icon(b, heartShape(0.07), 0, 0.41, 0.475, PINK);
}
/** a fish biscuit: the cat fills the last gaps with these */
function treat(b: B) {
  b.shape(fishShape(0.86), 0.16, { y: 0.34, color: '#f5b45a', bevel: 0.05, finish: 'satin' });
  icon(b, disc(0.04), -0.25, 0.4, 0.13, '#5a3420');
  icon(b, heartShape(0.16), 0.02, 0.34, 0.13, '#ffe0b0');
}

/** Builds groceries and keeps every kind + colour only once on the graphics card. */
export class GoodsFactory {
  private protos = new Map<string, THREE.Group>();

  private proto(key: string, make: (b: B) => void) {
    let g = this.protos.get(key);
    if (!g) {
      const b = new ModelBuilder(true);
      make(b);
      this.protos.set(key, (g = b.build(key)));
    }
    return g;
  }

  /** one package (without the ones behind it) */
  one(id: GoodId, v: number): THREE.Group {
    const d = GOODS[id];
    const c = COLORS[id][v % COLORS[id].length];
    return this.proto(`${id}:${c}`, (b) => MODELS[id](b, c, depthOf(d.n), v % COLORS[id].length)).clone(true);
  }
  /** all packages behind each other as one model: for everything that stands still */
  stack(id: GoodId, v: number): THREE.Group {
    const d = GOODS[id];
    const key = `${id}:${v % COLORS[id].length}:stack`;
    let g = this.protos.get(key);
    if (!g) {
      g = new THREE.Group();
      for (const o of this.one(id, v).children as THREE.Mesh[]) {
        const parts = Array.from({ length: d.n }, (_, k) => o.geometry.clone().translate(0, 0, copyZ(d.n, k)));
        const m = new THREE.Mesh(mergeGeometries(parts, false), o.material);
        parts.forEach((p) => p.dispose());
        m.castShadow = o.castShadow;
        m.receiveShadow = o.receiveShadow;
        g.add(m);
      }
      this.protos.set(key, g);
    }
    return g.clone(true);
  }
  tin() {
    return this.proto('tin!', catTin).clone(true);
  }
  treat() {
    return this.proto('treat!', treat).clone(true);
  }

  dispose() {
    for (const g of this.protos.values()) g.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    this.protos.clear();
  }
}

export const goodColor = (id: GoodId, v: number) => COLORS[id][v % COLORS[id].length];
