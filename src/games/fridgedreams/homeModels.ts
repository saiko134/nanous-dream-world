/**
 * Fridge Dreams — things for around the house: the living-room cabinet, the
 * kitchen cabinets and the bathroom. Same rules as models.ts: one cell = 1 unit,
 * standing on y = 0, front towards +z, and whatever others may stand on is flat
 * and exactly as high as its cells.
 */
import * as THREE from 'three';
import { heartShape, roundRectShape, starShape } from '../../three/builder';
import { tint } from '../dreamrooms/items/kit';
import type { HomeGoodId } from './goods';
import { BROWN, CREAM, GOLD, LEAF, LEAF_D, PINK, RED, W, disc, icon, leafShape, pawIcon, v3, type B } from './parts';

export const HOME_COLORS: Record<HomeGoodId, string[]> = {
  candle: ['#ff9fb8', '#a6d8c4', '#c5b0f0', '#ffd08a'],
  snowglobe: ['#c9404f', '#3f74c0'],
  alarm: ['#ff6f7f', '#4fb8c8', '#ffc22e'],
  yarn: ['#ff7fa8', '#5fa8f0', '#ffc23e', '#8fce6a'],
  cactus: ['#ff8a5c', '#6fb8e8', '#ffd05c'],
  giftS: ['#ef4a5e', '#3f9be8', '#46b872', '#b06ff0'],
  photo: ['#d9a45c', '#ff9fc0', '#7fb8e8'],
  book: ['#c9404f', '#2f7fa8', '#3f9a62', '#7a4fb0'],
  trophyCup: ['#f0b83f', '#c9d2e2'],
  vase: ['#5fa8d8', '#e88a8a', '#7fbf9a'],
  bookPile: ['#e0604a', '#3f8fb8', '#7f5fc0'],
  puzzle: ['#4fa8e0', '#ff8f5c', '#62b86f'],
  blanket: ['#ff9f9a', '#8fb8e8', '#f0c878'],
  radio: ['#e85f4f', '#5fc0b0', '#ffb83e'],
  boardgame: ['#e8433f', '#3f7fd8', '#8f5fd0'],
  recordPlayer: ['#b8733f', '#e8697f'],
  bookRow: ['#c9404f', '#2f7fa8', '#e0a03a'],
  records: ['#d9a05c', '#a8653a'],
  globe: ['#4fa8e0'],
  cushion: ['#ff8fae', '#6fb8d8', '#ffc85c', '#a98ae0'],
  miniTv: ['#c9824a', '#ef7f6a'],
  lamp: ['#ffb84f', '#ff8fa8', '#7fc8d8'],
  houseplant: ['#e8a06a', '#f4efe6'],
  bookStairs: ['#3f8fb8', '#d8574a'],
  catBookend: ['#2f7fa8', '#c9404f'],
  photoSteps: ['#ff9fb8', '#8fc0e8', '#f0c46a'],
  mantelClock: ['#a5663a', '#5a4a8a'],
  teddy: ['#c98a52', '#f0d3a4', '#ffb0c8'],

  mug: ['#ff7f7a', '#5fb0e8', '#ffd05c', '#7fcf9a'],
  saltPepper: ['#ff8fa8', '#6fb8d8'],
  sugarPot: ['#7fb8e8', '#ff9fb8', '#f0c86a'],
  napkins: ['#ff8f9a', '#7fc8d8', '#b8a0f0'],
  mitt: ['#ef5a5a', '#4f9fd8', '#f0a83e'],
  pepperMill: ['#8a4f2c', '#c98a4a'],
  storageJar: ['#e8b45a', '#8a4f2c', '#e86a4a'],
  utensils: ['#5fb8b0', '#ff8f7a', '#8f9fe0'],
  glassStack: ['#8fd4f0', '#ffb0c4'],
  paperRoll: ['#7fb8f0'],
  boards: ['#d9a05c', '#a8653a'],
  plates: ['#5f9fd8', '#ff8f9f', '#6fbf8a'],
  bowls: ['#ffa04f', '#4fb0a8', '#e87fa8'],
  teaTowels: ['#ef5a5a', '#4f9fd8', '#7fbf6a'],
  cutlery: ['#c98a4a'],
  ovenDish: ['#ef6a4f', '#4f8fd0', '#f0b83e'],
  rollingPin: ['#e0a860'],
  kettle: ['#e8433f', '#4fb8b0', '#ffc22e'],
  cakeStand: ['#ffb0c8', '#fff0c8'],
  toastie: ['#ff7f7a', '#7fcfc0', '#c9d2e2'],
  coffeeMachine: ['#3a3f56', '#d8404f', '#f4ead8'],
  blender: ['#ff7fa8', '#7fcf6a', '#ffb03e'],
  casserole: ['#e0503f', '#3f8fa8', '#f0a83e'],
  mixer: ['#ff8fae', '#8fd4c8', '#e8433f'],
  panTower: ['#e8663f', '#3f8fb8'],
  teaSet: ['#ff9fb8', '#7fb8e8', '#a6d08a'],
  jarStairs: ['#d8574a', '#4f9f6a'],
  espresso: ['#c9d2e2', '#e0503f', '#3f6f8f'],

  soap: ['#a6dcc4', '#ffb8cc', '#c8b8f8', '#ffe08a'],
  cream: ['#ffb0c8', '#8fcfe0', '#f0d08a'],
  duck: ['#ffd22e', '#ff9fc0'],
  sponge: ['#ffd84f', '#7fd4b8', '#ffa0b8'],
  perfume: ['#ff9fc0', '#c0a0f0', '#ffd27a', '#8fd4e8'],
  cotton: ['#8fd0e8'],
  shampoo: ['#5fc0e8', '#ff8fae', '#8fcf6a', '#a98af0'],
  lotion: ['#ffb8c8', '#a6dcd0', '#ffe0a0'],
  toothbrushes: ['#6fc8d8', '#ff9fae'],
  hairspray: ['#b06fe0', '#ff6f8f', '#3fb0c8'],
  bubbleBath: ['#ff8fc0', '#6fc8f0', '#a98af0'],
  towel: ['#ff9fb0', '#8fc8e8', '#ffe08f', '#a6dcb8'],
  washbag: ['#ff8fa0', '#6fb0d8', '#a98ae0'],
  tissues: ['#8fc8e8', '#ffb0c4', '#c8e08f'],
  bathMat: ['#7fc0d8', '#ffa8b8'],
  scales: ['#a6dcd8', '#ffc0cc'],
  toiletRolls: ['#8fc8f0'],
  towelStack: ['#8fc8e8', '#ffb0b8', '#c8b8f0'],
  mirror: ['#ff9fb8', '#f0c04a', '#7fcfc8'],
  laundry: ['#d9ab70', '#f0dcb8'],
  towelStairs: ['#a6dcc8', '#ffc0a0'],
  soapTower: ['#ffb8cc', '#a6d0f0'],
  hairdryer: ['#ff7f9f', '#6fc8c0', '#a98af0'],
  spaSet: ['#c98f5a', '#9a6a4a'],
};

type Make = (b: B, c: string, d: number, v: number) => void;
const PI = Math.PI;
const INK = '#3a3148';
const STEEL = '#d5dce8';
const PAGE = '#fff6e2';

/* ---------------- shared bits ---------------- */

type Box = Parameters<B['box']>[3];
/** a box standing on y */
export const on = (b: B, w: number, h: number, d: number, x: number, y: number, color: string, o: Box = {}) => b.box(w, h, d, { x, y: y + h / 2, color, ...o });

/** a book lying down: covers, pages, a band on the spine at the front */
function flatBook(b: B, w: number, h: number, d: number, x: number, y: number, c: string, z = 0) {
  on(b, w, h, d, x, y + 0.004, c, { z, r: Math.min(0.04, h * 0.2), finish: 'satin' });
  on(b, w - 0.07, h - 0.1, d + 0.012, x + 0.05, y + 0.05, PAGE, { z, r: 0 });
  on(b, w - 0.12, h * 0.98, 0.05, x - 0.03, y, c, { z: z + d / 2 - 0.01, r: 0.015, finish: 'satin' });
  for (const q of [-0.36, 0.36]) on(b, 0.05, h * 0.82, 0.02, x + q * w, y + h * 0.09, GOLD, { z: z + d / 2 + 0.02, r: 0, finish: 'metal' });
  on(b, w * 0.42, h * 0.24, 0.015, x, y + h * 0.38, '#fff2cf', { z: z + d / 2 + 0.02, r: 0 });
}
/** a book standing with its spine to the front */
function spine(b: B, w: number, h: number, d: number, x: number, y: number, c: string, k = 0) {
  on(b, w, h, d, x, y, c, { r: Math.min(0.035, w * 0.2), finish: 'satin' });
  on(b, w * 0.7, 0.03, d - 0.08, x, y + h - 0.028, PAGE, { r: 0 });
  const z = d / 2 + 0.004;
  if (k % 3 === 0) for (const q of [0.16, 0.8]) on(b, w * 0.94, 0.045, 0.02, x, y + h * q, GOLD, { z, r: 0, finish: 'metal' });
  else if (k % 3 === 1) on(b, w * 0.66, h * 0.34, 0.02, x, y + h * 0.48, '#fff2cf', { z, r: 0.01 });
  else for (const q of [0.24, 0.32, 0.72]) on(b, w * 0.94, 0.03, 0.02, x, y + h * q, tint(c, 0.16), { z, r: 0 });
}
const SPINES = ['#d8574a', '#3f8fb8', '#f0b04a', '#5fa870', '#8f6fc8', '#e88aa8', '#3f5f98', '#f4e6c8'];

/** a folded cloth from y to y+h: a round fold at the front and a stripe */
export function fold(b: B, w: number, h: number, d: number, x: number, y: number, c: string, stripe = W, z = 0) {
  on(b, w, h - 0.012, d, x, y + 0.006, c, { z, r: h * 0.42, seg: 3, finish: 'fabric' });
  on(b, w * 0.94, 0.024, 0.03, x, y + h * 0.5 - 0.012, tint(c, -0.12), { z: z + d / 2 - 0.006, r: 0.008, finish: 'fabric' });
  for (const q of [-0.3, 0.3]) on(b, w * 0.08, h * 0.86, 0.02, x + q * w, y + h * 0.07, stripe, { z: z + d / 2 - 0.004, r: 0.008, finish: 'fabric' });
}
/** a ribbon with a bow on the front of a box (standing on y) */
export function ribbon(b: B, w: number, h: number, d: number, x: number, y: number, c: string, bow = 1) {
  on(b, w * 0.14, h + 0.006, d + 0.02, x, y, c, { r: 0.006, finish: 'gloss' });
  on(b, w + 0.02, h * 0.14, d + 0.02, x, y + h * 0.43, c, { r: 0.006, finish: 'gloss' });
  if (!bow) return;
  const z = d / 2 + 0.05;
  const cy = y + h * 0.5;
  for (const s of [-1, 1]) {
    b.sphere(0.13 * bow, { x: x + s * 0.13 * bow, y: cy + 0.03 * bow, z, sx: 1.15, sy: 0.75, sz: 0.4, rz: s * 0.35, color: c, top: tint(c, 0.12), finish: 'gloss', seg: 12 });
    on(b, 0.07 * bow, 0.24 * bow, 0.02, x + s * 0.08 * bow, cy - 0.27 * bow, tint(c, -0.05), { z: z - 0.02, rz: s * 0.4, r: 0.01, finish: 'gloss' });
  }
  b.sphere(0.06 * bow, { x, y: cy, z: z + 0.03, color: tint(c, 0.08), finish: 'gloss', seg: 9 });
}
/** a loop of a handle on the right-hand side */
const ear = (b: B, x: number, y: number, r: number, t: number, c: string, z = 0) => b.torus(r, t, { x, y, z, sy: 1.12, color: c, finish: 'gloss', seg: 18 });
/** a mug with a pattern, bottom at y */
function mug(b: B, x: number, y: number, k: number, c: string, z = 0, handle = 1) {
  b.lathe(
    [
      [0, y],
      [0.3 * k, y],
      [0.35 * k, y + 0.05 * k],
      [0.36 * k, y + 0.9 * k],
      [0.31 * k, y + 0.9 * k],
      [0.3 * k, y + 0.8 * k],
      [0, y + 0.8 * k],
    ],
    { x, z, color: c, top: tint(c, 0.06), finish: 'gloss', seg: 22 },
  );
  if (handle) ear(b, x + 0.38 * k, y + 0.47 * k, 0.17 * k, 0.052 * k, c, z);
}
/** leaves on a stalk, for everything green */
const frond = (b: B, x: number, y: number, z: number, len: number, rz: number, c: string, rx = 0) =>
  b.shape(leafShape(len), 0.02, { x: x - Math.sin(rz) * len * 0.45, y: y + Math.cos(rz) * len * 0.45, z, rz, rx, color: c, bevel: 0.008, finish: 'satin' });

export const HOME_MODELS: Record<HomeGoodId, Make> = {
  /* ================= living room ================= */
  candle(b, c) {
    b.cyl(0.41, 0.41, 0.72, { y: 0.36, color: tint(c, 0.02), top: tint(c, 0.12), finish: 'satin', seg: 24 });
    b.lathe(
      [
        [0.43, 0],
        [0.43, 0.78],
      ],
      { color: '#f4fbff', finish: 'glass', seg: 24 },
    );
    b.cyl(0.445, 0.445, 0.2, { y: 0.89, color: GOLD, finish: 'metal', seg: 26 });
    b.cyl(0.45, 0.45, 0.04, { y: 0.8, color: tint(GOLD, -0.08), finish: 'metal', seg: 26 });
    b.lathe(
      [
        [0.437, 0.18],
        [0.437, 0.6],
      ],
      { color: CREAM, seg: 24 },
    );
    icon(b, leafShape(0.26), -0.07, 0.39, 0.44, c, { rz: 0.5 });
    icon(b, leafShape(0.26), 0.07, 0.39, 0.44, tint(c, -0.1), { rz: -0.5 });
  },
  snowglobe(b, c, _d, v) {
    b.cyl(0.36, 0.43, 0.24, { y: 0.12, color: c, top: tint(c, 0.08), finish: 'gloss', seg: 24 });
    b.cyl(0.37, 0.37, 0.04, { y: 0.255, color: GOLD, finish: 'metal', seg: 24 });
    b.sphere(0.35, { y: 0.32, sy: 0.32, theta: [0, PI / 2], color: W, seg: 18 });
    if (v) {
      on(b, 0.24, 0.18, 0.2, 0, 0.42, '#ff9f7a', { r: 0.02 });
      b.cone(0.2, 0.18, { y: 0.69, color: W, seg: 4, ry: PI / 4 });
      on(b, 0.07, 0.09, 0.02, 0, 0.42, '#ffe08a', { z: 0.105, r: 0 });
    } else
      for (const [y, r] of [
        [0.5, 0.17],
        [0.62, 0.13],
        [0.73, 0.09],
      ])
        b.cone(r, 0.17, { y, color: LEAF_D, top: '#dff5e4', seg: 10 });
    for (let i = 0; i < 9; i++) b.sphere(0.018, { x: Math.sin(i * 2.4) * 0.25, y: 0.5 + ((i * 0.37) % 1) * 0.34, z: Math.cos(i * 2.4) * 0.2, color: W, seg: 5 });
    b.sphere(0.4, { y: 0.58, color: '#e8f6ff', finish: 'glass', seg: 24 });
  },
  alarm(b, c) {
    for (const s of [-1, 1]) {
      b.cyl(0.035, 0.05, 0.2, { x: s * 0.24, y: 0.09, rz: s * 0.4, color: STEEL, finish: 'metal', seg: 10 });
      b.sphere(0.15, { x: s * 0.22, y: 0.82, sy: 0.8, rz: -s * 0.4, theta: [0, PI / 2], color: GOLD, finish: 'metal', seg: 14 });
    }
    b.cyl(0.4, 0.4, 0.36, { y: 0.48, rx: PI / 2, color: c, finish: 'gloss', seg: 28 });
    b.cyl(0.33, 0.33, 0.03, { y: 0.48, z: 0.18, rx: PI / 2, color: '#fffaf0', seg: 26 });
    b.torus(0.35, 0.035, { y: 0.48, z: 0.18, color: tint(c, 0.1), finish: 'gloss', seg: 28 });
    for (let i = 0; i < 12; i++) b.box(0.022, i % 3 ? 0.03 : 0.06, 0.01, { x: Math.sin((i * PI) / 6) * 0.27, y: 0.48 + Math.cos((i * PI) / 6) * 0.27, z: 0.2, rz: (-i * PI) / 6, color: INK, r: 0 });
    b.box(0.03, 0.2, 0.015, { x: -0.055, y: 0.55, z: 0.21, rz: 0.65, color: INK, r: 0.005 });
    b.box(0.026, 0.26, 0.015, { x: 0.075, y: 0.58, z: 0.215, rz: -0.65, color: INK, r: 0.005 });
    b.sphere(0.03, { y: 0.48, z: 0.215, color: RED, seg: 8 });
    b.capsule(0.03, 0.16, { y: 0.93, rz: PI / 2, color: STEEL, finish: 'metal' });
  },
  yarn(b, c) {
    b.sphere(0.4, { y: 0.4, color: c, finish: 'fabric', seg: 20 });
    for (let i = 0; i < 6; i++) b.torus(0.385, 0.022, { y: 0.4, rx: 0.5 + i * 0.13, ry: i * 0.12, color: tint(c, i % 2 ? 0.1 : -0.07), finish: 'fabric', seg: 26 });
    for (let i = 0; i < 5; i++) b.torus(0.392, 0.022, { y: 0.4, ry: 1.2 + i * 0.13, rz: 0.5, color: tint(c, i % 2 ? 0.12 : -0.04), finish: 'fabric', seg: 26 });
    b.tube([v3(0.3, 0.16, 0.2), v3(0.4, 0.03, 0.3), v3(0.16, 0.02, 0.4), v3(-0.14, 0.02, 0.36)], 0.022, { color: tint(c, 0.08), finish: 'fabric' });
    for (const s of [-1, 1]) {
      b.capsule(0.022, 0.52, { x: s * 0.17, y: 0.66, z: -0.12, rz: s * 0.75, color: '#e8c08a', finish: 'satin' });
      b.sphere(0.05, { x: s * -0.03, y: 0.875, z: -0.12, color: s > 0 ? PINK : '#ffd23a', finish: 'gloss', seg: 8 });
    }
  },
  cactus(b, c, _d, v) {
    b.lathe(
      [
        [0, 0],
        [0.25, 0],
        [0.33, 0.34],
        [0, 0.34],
      ],
      { color: c, top: tint(c, 0.06), finish: 'satin', seg: 20 },
    );
    b.cyl(0.37, 0.35, 0.1, { y: 0.34, color: tint(c, 0.08), finish: 'satin', seg: 20 });
    b.cyl(0.3, 0.3, 0.02, { y: 0.395, color: BROWN, seg: 16 });
    const g = ['#4fae6a', '#7cbf5a', '#3f9f7a'][v];
    if (v === 1) b.sphere(0.27, { y: 0.6, sy: 0.95, color: g, top: tint(g, 0.1), finish: 'satin', seg: 16 });
    else {
      b.capsule(0.15, 0.24, { y: 0.63, color: g, top: tint(g, 0.1), finish: 'satin' });
      for (const s of [-1, 1]) {
        b.capsule(0.065, 0.1, { x: s * 0.2, y: 0.56 + (s > 0 ? 0.06 : 0), rz: PI / 2, color: g, finish: 'satin' });
        b.capsule(0.065, 0.12, { x: s * 0.27, y: 0.65 + (s > 0 ? 0.06 : 0), color: g, top: tint(g, 0.1), finish: 'satin' });
      }
    }
    for (let i = 0; i < 12; i++)
      b.cone(0.012, 0.05, { x: Math.sin(i * 1.3) * (v === 1 ? 0.24 : 0.13), y: 0.48 + (i % 4) * 0.09, z: Math.abs(Math.cos(i * 1.3)) * (v === 1 ? 0.24 : 0.14), rx: PI / 2, color: '#fff6d8', seg: 4 });
    for (let i = 0; i < 5; i++) b.sphere(0.05, { x: Math.cos(i * 1.257) * 0.06, y: v === 1 ? 0.88 : 0.91, z: Math.sin(i * 1.257) * 0.06, sy: 0.6, color: PINK, finish: 'satin', seg: 8 });
    b.sphere(0.035, { y: v === 1 ? 0.9 : 0.93, color: '#ffd84a', seg: 7 });
  },
  giftS(b, c, d) {
    on(b, 0.88, 0.74, d * 0.92, 0, 0, c, { r: 0.03, finish: 'satin' });
    on(b, 0.94, 0.235, d * 0.97, 0, 0.74, tint(c, 0.05), { r: 0.03, finish: 'satin' });
    ribbon(b, 0.94, 0.985, d * 0.97, 0, 0, '#fff3c8', 0.95);
    for (const [x, y] of [
      [-0.3, 0.16],
      [0.3, 0.16],
      [-0.3, 0.63],
      [0.3, 0.63],
    ])
      icon(b, disc(0.05), x, y, d * 0.47, tint(c, 0.2), { d: 0.012 });
  },
  photo(b, c, _d, v) {
    // a frame that leans back a little, with a picture of the cat
    b.box(0.84, 0.94, 0.08, { y: 0.475, z: 0.05, rx: -0.13, color: c, top: tint(c, 0.08), r: 0.05, finish: c === '#d9a45c' ? 'satin' : 'gloss' });
    b.box(0.64, 0.72, 0.03, { y: 0.48, z: 0.09, rx: -0.13, color: '#fffaf0', r: 0.01 });
    b.box(0.54, 0.6, 0.03, { y: 0.48, z: 0.1, rx: -0.13, color: ['#bfe6ff', '#ffe6b8', '#ffd0e0'][v], r: 0.005 });
    b.within(1, [0, 0.4, 0.125], (q) => {
      q.sphere(0.17, { y: 0, sz: 0.2, color: INK, finish: 'satin', seg: 16 });
      for (const s of [-1, 1]) {
        q.cone(0.065, 0.13, { x: s * 0.1, y: 0.16, sz: 0.3, rz: -s * 0.2, color: INK, seg: 4 });
        q.sphere(0.034, { x: s * 0.065, y: 0.02, z: 0.035, sz: 0.4, color: '#ffe27a', finish: 'gloss', seg: 8 });
      }
      q.sphere(0.018, { y: -0.04, z: 0.04, color: PINK, seg: 6 });
    });
    b.box(0.06, 0.6, 0.05, { y: 0.3, z: -0.18, rx: 0.42, color: tint(c, -0.15), r: 0.01 });
  },
  book(b, c, d, v) {
    on(b, 0.93, 1.975, d * 0.9, 0, 0, c, { r: 0.04, finish: 'satin' });
    on(b, 0.86, 1.88, d * 0.92, 0.06, 0.045, PAGE, { r: 0, z: -0.02 });
    on(b, 0.93, 1.975, 0.06, 0, 0, c, { z: d * 0.45, r: 0.03, finish: 'satin' });
    on(b, 0.1, 1.975, 0.03, -0.38, 0, tint(c, -0.12), { z: d * 0.49, r: 0.01 });
    const z = d * 0.45 + 0.035;
    b.shape(roundRectShape(0.62, 1.5, 0.08), 0.02, { x: 0.06, y: 1, z, color: tint(c, 0.12), bevel: 0.008 });
    const s = [heartShape(0.42), starShape(0.26, 0.12), leafShape(0.56), disc(0.22)][v];
    icon(b, s, 0.06, 1.18, z + 0.03, '#ffe9a8');
    if (v === 3) icon(b, disc(0.18), 0.13, 1.23, z + 0.06, tint(c, 0.12));
    for (let i = 0; i < 2; i++) on(b, 0.42 - i * 0.14, 0.06, 0.015, 0.06, 0.62 - i * 0.14, '#ffe9a8', { z: z + 0.02, r: 0 });
  },
  trophyCup(b, c, _d, v) {
    on(b, 0.62, 0.3, 0.62, 0, 0, v ? '#4a4f7a' : '#7a3f3a', { r: 0.04, finish: 'satin' });
    on(b, 0.36, 0.13, 0.02, 0, 0.09, '#fff3cf', { z: 0.315, r: 0.01, finish: 'metal' });
    b.lathe(
      [
        [0, 0.3],
        [0.24, 0.3],
        [0.2, 0.38],
        [0.06, 0.46],
        [0.06, 0.78],
        [0.14, 0.86],
        [0.33, 1.1],
        [0.38, 1.62],
        [0.41, 1.66],
        [0.34, 1.66],
        [0.3, 1.2],
        [0, 1.1],
      ],
      { color: tint(c, -0.03), top: tint(c, 0.1), finish: 'metal', seg: 24 },
    );
    for (const s of [-1, 1]) b.torus(0.18, 0.04, { x: s * 0.36, y: 1.38, sy: 1.25, arc: PI, rz: s > 0 ? -PI / 2 : PI / 2, color: c, finish: 'metal', seg: 18 });
    b.shape(starShape(0.17, 0.08), 0.05, { y: 1.36, z: 0.35, rx: -0.06, color: W, finish: 'gloss', bevel: 0.02 });
  },
  vase(b, c, _d, v) {
    b.lathe(
      [
        [0, 0],
        [0.22, 0],
        [0.4, 0.3],
        [0.42, 0.62],
        [0.3, 1.02],
        [0.17, 1.24],
        [0.2, 1.38],
        [0.13, 1.38],
        [0.1, 1.2],
        [0, 1.1],
      ],
      { color: tint(c, -0.04), top: tint(c, 0.12), finish: 'gloss', seg: 24 },
    );
    b.lathe(
      [
        [0.425, 0.42],
        [0.428, 0.62],
        [0.405, 0.72],
      ],
      { color: W, finish: 'gloss', seg: 24 },
    );
    for (let i = 0; i < 7; i++) b.sphere(0.045, { x: Math.sin((i - 3) * 0.42) * 0.42, y: 0.56, z: Math.cos((i - 3) * 0.42) * 0.42, color: tint(c, -0.12), seg: 7 });
    const bloom = ['#ffd0e0', '#fff0c0', '#ff9f7a'][v];
    for (const [x, h, r] of [
      [-0.24, 1.42, 0.2],
      [0.02, 1.5, 0],
      [0.25, 1.36, -0.24],
    ]) {
      b.tube([v3(x * 0.2, 1.2, 0), v3(x * 0.6, 1.2 + (h - 0.6) * 0.8, 0.02), v3(x * 1.15, 1.2 + h * 0.98, 0)], 0.022, { color: '#8a5a3a', seg: 8 });
      for (let k = 0; k < 5; k++)
        b.sphere(0.075, {
          x: x * (0.5 + k * 0.16) + (k % 2 ? 0.07 : -0.06),
          y: 1.62 + k * 0.27 * (h / 1.5),
          z: k % 2 ? 0.07 : -0.03,
          sy: 0.85,
          rz: r,
          color: tint(bloom, k % 2 ? 0.05 : -0.03),
          finish: 'satin',
          seg: 9,
        });
    }
  },
  bookPile(b, c, d, v) {
    const cs = [c, SPINES[(v + 3) % 8], SPINES[(v + 6) % 8]];
    flatBook(b, 1.9, 0.36, d * 0.92, 0, 0, cs[0]);
    flatBook(b, 1.74, 0.27, d * 0.86, -0.05, 0.365, cs[1]);
    flatBook(b, 1.84, 0.335, d * 0.9, 0.02, 0.64, cs[2]);
  },
  puzzle(b, c, d, v) {
    on(b, 1.92, 0.7, d * 0.94, 0, 0, tint(c, -0.08), { r: 0.03, finish: 'satin' });
    on(b, 1.95, 0.52, d * 0.97, 0, 0.46, c, { r: 0.03, finish: 'satin' });
    const z = d * 0.485 + 0.01;
    on(b, 1.1, 0.4, 0.02, -0.32, 0.52, ['#bfe6ff', '#ffe6b8', '#d8f4d0'][v], { z, r: 0.01 });
    b.shape(leafShape(0.3), 0.02, { x: -0.55, y: 0.72, z: z + 0.02, rz: 0.5, color: LEAF, bevel: 0.005 });
    icon(b, heartShape(0.24), -0.18, 0.72, z + 0.02, RED);
    // a piece of the puzzle
    on(b, 0.3, 0.3, 0.03, 0.55, 0.56, '#ffd84a', { z: z + 0.01, r: 0.02 });
    icon(b, disc(0.075), 0.73, 0.71, z + 0.012, '#ffd84a');
    icon(b, disc(0.075), 0.55, 0.88, z + 0.012, '#ffd84a');
    for (let i = 0; i < 5; i++) on(b, 0.14, 0.14, 0.02, -0.76 + i * 0.38, 0.14, [RED, '#ffd84a', '#5fc0f0', LEAF, PINK][i], { z: z - 0.01, rz: i, r: 0.01 });
  },
  blanket(b, c, d) {
    fold(b, 1.86, 0.33, d * 0.94, 0, 0, c, W);
    fold(b, 1.86, 0.33, d * 0.94, 0, 0.325, tint(c, 0.08), W);
    fold(b, 1.86, 0.34, d * 0.94, 0, 0.65, c, W);
    for (let i = 0; i < 9; i++) b.capsule(0.022, 0.09, { x: -0.8 + i * 0.2, y: 0.02, z: d * 0.48, color: tint(c, 0.16), finish: 'fabric' });
  },
  radio(b, c, d) {
    on(b, 1.9, 0.975, d * 0.86, 0, 0, c, { r: 0.14, seg: 4, finish: 'gloss' });
    const z = d * 0.43 + 0.005;
    b.shape(roundRectShape(1.7, 0.76, 0.1), 0.02, { y: 0.49, z, color: '#fff4dc', bevel: 0.008 });
    b.cyl(0.28, 0.28, 0.05, { x: -0.48, y: 0.49, z: z + 0.02, rx: PI / 2, color: tint(c, -0.2), seg: 24 });
    for (let i = -2; i < 3; i++) b.box(0.03, 0.5 - Math.abs(i) * 0.08, 0.03, { x: -0.48 + i * 0.1, y: 0.49, z: z + 0.045, color: '#e8d4b0', r: 0 });
    on(b, 0.72, 0.2, 0.03, 0.4, 0.58, '#ffe9a0', { z: z + 0.015, r: 0.02, finish: 'glow' });
    on(b, 0.03, 0.18, 0.03, 0.3, 0.59, RED, { z: z + 0.03, r: 0 });
    for (const x of [0.16, 0.64]) b.cyl(0.11, 0.11, 0.09, { x, y: 0.33, z: z + 0.04, rx: PI / 2, color: tint(c, -0.05), finish: 'gloss', seg: 18 });
    for (let i = 0; i < 3; i++) b.sphere(0.028, { x: 0.32 + i * 0.08, y: 0.33, z: z + 0.02, color: GOLD, finish: 'metal', seg: 7 });
  },
  boardgame(b, c, d, v) {
    on(b, 2.9, 0.7, d * 0.94, 0, 0, tint(c, -0.1), { r: 0.03, finish: 'satin' });
    on(b, 2.94, 0.54, d * 0.97, 0, 0.44, c, { r: 0.03, finish: 'satin' });
    const z = d * 0.485 + 0.01;
    // a winding track of coloured fields, a pawn and a die
    for (let i = 0; i < 9; i++) on(b, 0.2, 0.2, 0.02, -1.05 + i * 0.235, 0.58 + Math.sin(i * 1.1 + v) * 0.09, [W, '#ffd84a', '#7fe0a0', '#8fd0ff', '#ffa8c8'][i % 5], { z, r: 0.02 });
    b.cone(0.1, 0.24, { x: 0.42, y: 0.72, z: z + 0.05, sz: 0.5, color: RED, finish: 'gloss', seg: 12 });
    b.sphere(0.07, { x: 0.42, y: 0.86, z: z + 0.05, color: RED, finish: 'gloss', seg: 10 });
    on(b, 0.36, 0.36, 0.05, 1.18, 0.53, W, { z: z + 0.02, rz: 0.2, r: 0.05, finish: 'gloss' });
    for (const [x, y] of [
      [-0.09, -0.09],
      [0, 0],
      [0.09, 0.09],
    ])
      b.sphere(0.03, { x: 1.18 + x, y: 0.71 + y, z: z + 0.05, sz: 0.4, color: INK, seg: 7 });
    on(b, 2.5, 0.08, 0.02, 0, 0.16, '#ffe9a8', { z: z - 0.02, r: 0 });
  },
  recordPlayer(b, c, d) {
    on(b, 2.9, 0.62, d * 0.92, 0, 0.1, c, { r: 0.06, finish: 'satin' });
    for (const s of [-1, 1]) for (const q of [-1, 1]) b.cyl(0.1, 0.08, 0.1, { x: s * 1.25, y: 0.05, z: q * d * 0.38, color: INK, seg: 10 });
    const z = d * 0.46 + 0.01;
    on(b, 2.7, 0.4, 0.02, 0, 0.2, tint(c, 0.12), { z, r: 0.03 });
    for (let i = 0; i < 3; i++) b.cyl(0.1, 0.1, 0.07, { x: 0.62 + i * 0.28, y: 0.41, z: z + 0.03, rx: PI / 2, color: i === 1 ? RED : GOLD, finish: 'metal', seg: 16 });
    for (let i = 0; i < 7; i++) on(b, 0.05, 0.24, 0.02, -1.15 + i * 0.13, 0.29, tint(c, -0.2), { z: z + 0.01, r: 0 });
    // the record under a clear lid
    b.cyl(0.92, 0.92, 0.04, { x: -0.3, y: 0.75, color: '#2a2433', finish: 'gloss', seg: 36 });
    b.cyl(0.32, 0.32, 0.045, { x: -0.3, y: 0.755, color: PINK, seg: 20 });
    b.capsule(0.03, 0.8, { x: 0.8, y: 0.8, z: 0.1, rx: PI / 2 + 0.05, ry: 0.4, color: STEEL, finish: 'metal' });
    on(b, 2.9, 0.26, d * 0.92, 0, 0.72, '#e6f4ff', { r: 0.03, finish: 'glass' });
    on(b, 2.9, 0.03, 0.04, 0, 0.95, W, { z: d * 0.45, r: 0.01, finish: 'satin' });
  },
  bookRow(b, c, d, v) {
    const ws = [0.34, 0.26, 0.4, 0.3, 0.36, 0.24];
    let x = -0.95;
    ws.forEach((w, i) => {
      spine(b, w - 0.012, 1.975, d * (0.88 - (i % 2) * 0.05), x + w / 2, 0, i === 2 ? c : SPINES[(i * 3 + v * 2) % 8], i + v);
      x += w;
    });
  },
  records(b, c, d) {
    on(b, 1.92, 0.1, d * 0.92, 0, 0, tint(c, -0.08), { r: 0.02 });
    for (const s of [-1, 1]) {
      on(b, 1.92, 1.12, 0.09, 0, 0, c, { z: s * d * 0.43, r: 0.03, finish: 'satin' });
      on(b, 0.09, 1.12, d * 0.86, s * 0.915, 0, tint(c, -0.05), { r: 0.03, finish: 'satin' });
    }
    // sleeves sticking out, the first one shows its record
    const cs = ['#ff7fa8', '#5fc0f0', '#ffd84a', '#8f6fe0', '#6fcf9a', '#ff9f5c'];
    for (let i = 0; i < 6; i++) on(b, 1.62, 1.56, 0.12, i % 2 ? 0.05 : -0.05, 0.12, cs[i], { z: d * 0.32 - i * 0.26, rx: -0.07, r: 0.02, finish: 'satin' });
    b.cyl(0.5, 0.5, 0.04, { x: -0.05, y: 1.36, z: d * 0.32 + 0.02, rx: PI / 2 - 0.07, color: '#2a2433', finish: 'gloss', seg: 28 });
    b.cyl(0.17, 0.17, 0.05, { x: -0.05, y: 1.36, z: d * 0.32 + 0.025, rx: PI / 2 - 0.07, color: '#ffe08a', seg: 16 });
    b.shape(roundRectShape(0.7, 0.3, 0.06), 0.03, { y: 0.55, z: d * 0.48, color: '#fff4dc', bevel: 0.01 });
    icon(b, heartShape(0.2), 0, 0.55, d * 0.5 + 0.01, RED);
  },
  globe(b, c) {
    b.cyl(0.5, 0.62, 0.14, { y: 0.07, color: '#a5663a', top: '#c98a52', finish: 'satin', seg: 26 });
    b.cyl(0.07, 0.1, 0.24, { y: 0.24, color: GOLD, finish: 'metal', seg: 12 });
    b.sphere(0.72, { y: 1.12, color: c, top: tint(c, 0.08), finish: 'gloss', seg: 30 });
    // friendly continents
    const land = (la: number, lo: number, w: number, h: number, r: number, col = '#7fcf7a') => {
      const p = new THREE.Vector3().setFromSphericalCoords(0.69, PI / 2 - la, lo);
      b.sphere(0.3, { x: p.x, y: 1.12 + p.y, z: p.z, sx: w, sy: h, sz: 0.24, rx: -la, ry: lo, rz: r, color: col, finish: 'satin', seg: 12 });
    };
    land(0.45, -0.5, 1, 0.8, 0.3);
    land(-0.35, -0.3, 0.6, 1.1, -0.2);
    land(0.35, 0.62, 1.15, 0.8, -0.2, '#a6d86a');
    land(-0.5, 0.75, 0.6, 0.5, 0, '#f0c86a');
    land(0.1, 2.4, 1, 1, 0);
    b.torus(0.8, 0.045, { y: 1.12, rz: -0.4, color: GOLD, finish: 'metal', seg: 40 });
    for (const s of [-1, 1]) b.sphere(0.07, { x: s * 0.31, y: 1.12 + s * 0.74, color: GOLD, finish: 'metal', seg: 10 });
  },
  cushion(b, c, _d, v) {
    b.box(1.72, 1.72, 0.5, { y: 0.92, rx: -0.06, color: c, top: tint(c, 0.08), r: 0.22, seg: 4, finish: 'fabric' });
    for (const [x, y] of [
      [-1, 0.02],
      [1, 0.02],
      [-1, 1.82],
      [1, 1.82],
    ])
      b.sphere(0.13, { x: x * 0.85, y: y + (y < 1 ? 0.12 : -0.05), z: y < 1 ? 0.05 : -0.05, color: tint(c, 0.14), finish: 'fabric', seg: 9 });
    const z = 0.27;
    if (v === 0) icon(b, heartShape(0.86), 0, 0.92, z, W);
    else if (v === 1) for (let i = -2; i < 3; i++) b.box(0.14, 1.5, 0.03, { x: i * 0.32, y: 0.92, z: z - 0.02, rx: -0.06, color: i % 2 ? '#fff4dc' : W, r: 0.01, finish: 'fabric' });
    else if (v === 2) b.shape(starShape(0.5, 0.24), 0.04, { y: 0.92, z, color: W, bevel: 0.02, finish: 'fabric' });
    else pawIcon(b, 0, 0.92, z, 1.9, W);
  },
  miniTv(b, c, d) {
    on(b, 2.86, 1.8, d * 0.84, 0, 0.175, c, { r: 0.12, seg: 3, finish: 'gloss' });
    for (const s of [-1, 1]) for (const q of [-1, 1]) b.cyl(0.07, 0.05, 0.2, { x: s * 1.12, y: 0.1, z: q * d * 0.28, rz: s * 0.12, color: '#6b4a30', seg: 10 });
    const z = d * 0.42 + 0.005;
    b.shape(roundRectShape(1.9, 1.42, 0.2), 0.05, { x: -0.36, y: 1.07, z, color: '#fff4dc', bevel: 0.015 });
    b.shape(roundRectShape(1.7, 1.22, 0.24), 0.06, { x: -0.36, y: 1.07, z: z + 0.02, color: '#9fe0ff', bevel: 0.02, finish: 'gloss' });
    // a cartoon is on: sun, hill and a cat
    icon(b, disc(0.2), 0.12, 1.36, z + 0.08, '#ffe27a');
    b.sphere(0.72, { x: -0.36, y: 0.36, z: z + 0.04, sy: 0.55, sz: 0.06, theta: [0, PI / 2], color: '#8fd87a', seg: 20 });
    b.sphere(0.2, { x: -0.7, y: 0.9, z: z + 0.09, sz: 0.2, color: INK, seg: 14 });
    for (const s of [-1, 1]) {
      b.cone(0.075, 0.15, { x: -0.7 + s * 0.12, y: 1.09, z: z + 0.09, sz: 0.3, color: INK, seg: 4 });
      b.sphere(0.035, { x: -0.7 + s * 0.075, y: 0.93, z: z + 0.13, sz: 0.4, color: '#ffe27a', seg: 7 });
    }
    for (const y of [1.55, 1.15]) b.cyl(0.17, 0.17, 0.1, { x: 1.03, y, z: z + 0.05, rx: PI / 2, color: '#fff4dc', finish: 'gloss', seg: 18 });
    for (const y of [1.55, 1.15]) b.box(0.05, 0.26, 0.04, { x: 1.03, y, z: z + 0.11, rz: y > 1.3 ? 0.5 : -0.8, color: tint(c, -0.2), r: 0.01 });
    for (let i = 0; i < 4; i++) on(b, 0.42, 0.045, 0.02, 1.03, 0.45 + i * 0.12, tint(c, -0.22), { z: z + 0.01, r: 0 });
  },
  lamp(b, c, _d, v) {
    b.lathe(
      [
        [0, 0],
        [0.44, 0],
        [0.46, 0.06],
        [0.3, 0.14],
        [0.4, 0.42],
        [0.42, 0.72],
        [0.24, 1.08],
        [0.09, 1.22],
        [0.08, 1.6],
        [0, 1.6],
      ],
      { color: ['#5fa8b8', '#fff4dc', '#ff9f7a'][v], top: tint(['#5fa8b8', '#fff4dc', '#ff9f7a'][v], 0.1), finish: 'gloss', seg: 26 },
    );
    b.lathe(
      [
        [0.435, 0.5],
        [0.425, 0.62],
      ],
      { color: GOLD, finish: 'metal', seg: 26 },
    );
    b.lathe(
      [
        [0.93, 1.5],
        [0.56, 2.86],
      ],
      { color: tint(c, 0.08), top: tint(c, -0.02), finish: 'glow', seg: 30 },
    );
    b.lathe(
      [
        [0.9, 1.52],
        [0.54, 2.84],
      ],
      { color: '#fff2c8', finish: 'glow', seg: 30 },
    );
    b.torus(0.93, 0.03, { y: 1.5, rx: PI / 2, color: W, finish: 'satin', seg: 34 });
    b.torus(0.56, 0.03, { y: 2.86, rx: PI / 2, color: W, finish: 'satin', seg: 26 });
    for (let i = 0; i < 16; i++) b.sphere(0.04, { x: Math.sin(i * 0.3927) * 0.93, y: 1.42, z: Math.cos(i * 0.3927) * 0.93, color: GOLD, finish: 'metal', seg: 6 });
    b.sphere(0.07, { y: 2.92, color: GOLD, finish: 'metal', seg: 10 });
  },
  houseplant(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.48, 0],
        [0.6, 0.72],
        [0, 0.72],
      ],
      { color: c, top: tint(c, 0.06), finish: 'satin', seg: 26 },
    );
    b.cyl(0.66, 0.64, 0.16, { y: 0.75, color: tint(c, 0.07), finish: 'satin', seg: 26 });
    b.cyl(0.56, 0.56, 0.02, { y: 0.835, color: BROWN, seg: 20 });
    const leaves: [number, number, number, number, number][] = [
      [-0.36, 1.7, 0.25, 0.5, 0.95],
      [0.4, 1.86, 0.2, -0.45, 1],
      [0, 2.38, 0, 0.05, 1.05],
      [-0.52, 2.26, -0.15, 0.55, 0.85],
      [0.5, 2.42, -0.2, -0.5, 0.8],
      [-0.1, 1.42, 0.45, 0.25, 0.75],
      [0.44, 1.32, 0.35, -0.85, 0.7],
      [-0.52, 1.24, 0.3, 0.95, 0.65],
    ];
    for (const [x, y, z, r, k] of leaves) {
      b.tube([v3(x * 0.1, 0.8, 0), v3(x * 0.5, 0.8 + (y - 0.8) * 0.6, z * 0.5), v3(x, y - 0.3 * k, z)], 0.026, { color: '#5aa05a', seg: 8 });
      b.shape(heartShape(0.74 * k), 0.03, { x, y, z, rz: r + PI, rx: -0.12, color: k > 0.9 ? LEAF : LEAF_D, bevel: 0.012, finish: 'satin' });
      b.box(0.02, 0.5 * k, 0.02, { x, y, z: z + 0.03, rz: r, rx: -0.12, color: '#a6e08a', r: 0 });
      for (const s of [-1, 1]) for (const q of [-0.08, 0.1]) b.box(0.016, 0.24 * k, 0.018, { x: x + s * 0.12 * k, y: y + q * k, z: z + 0.028, rz: r - s * 1, rx: -0.12, color: '#a6e08a', r: 0 });
    }
  },
  bookStairs(b, c, d, v) {
    // one step at the left, two at the right
    const k = (i: number) => SPINES[(i * 3 + v) % 8];
    flatBook(b, 2.9, 0.32, d * 0.92, 0, 0, c);
    flatBook(b, 2.84, 0.32, d * 0.88, 0.02, 0.325, k(1));
    flatBook(b, 2.92, 0.34, d * 0.92, 0, 0.65, k(2));
    flatBook(b, 1.9, 0.33, d * 0.9, 0.5, 0.99, k(3));
    flatBook(b, 1.82, 0.31, d * 0.86, 0.52, 1.32, k(4));
    flatBook(b, 1.92, 0.35, d * 0.9, 0.5, 1.63, k(6));
  },
  catBookend(b, c, d, v) {
    // a wooden cat at the left holds two rows of lying books
    on(b, 2.9, 0.1, d * 0.9, 0, 0, '#a5663a', { r: 0.02, finish: 'satin' });
    on(b, 0.9, 1.875, d * 0.8, -1, 0.1, '#3a3148', { r: 0.12, seg: 3, finish: 'satin' });
    const z = d * 0.4;
    b.sphere(0.36, { x: -1, y: 1.38, z: z - 0.02, sz: 0.32, color: '#4a4060', finish: 'satin', seg: 20 });
    for (const s of [-1, 1]) {
      b.cone(0.14, 0.24, { x: -1 + s * 0.22, y: 1.7, z, sz: 0.4, rz: -s * 0.15, color: '#4a4060', seg: 4 });
      b.sphere(0.085, { x: -1 + s * 0.14, y: 1.42, z: z + 0.1, sz: 0.35, color: '#ffe27a', finish: 'gloss', seg: 12 });
      b.sphere(0.04, { x: -1 + s * 0.14, y: 1.42, z: z + 0.13, sx: 0.5, sz: 0.3, color: INK, seg: 8 });
      for (const q of [0, 1]) b.box(0.24, 0.012, 0.01, { x: -1 + s * 0.3, y: 1.27 - q * 0.06, z: z + 0.09, rz: s * (0.1 - q * 0.2), color: W, r: 0 });
      b.sphere(0.13, { x: -1 + s * 0.2, y: 0.2, z: z + 0.03, sy: 0.7, sz: 0.7, color: '#4a4060', finish: 'satin', seg: 12 });
    }
    b.sphere(0.035, { x: -1, y: 1.32, z: z + 0.11, color: PINK, seg: 7 });
    icon(b, heartShape(0.24), -1, 0.72, z + 0.01, RED);
    flatBook(b, 1.92, 0.42, d * 0.84, 0.5, 0.1, c);
    flatBook(b, 1.88, 0.465, d * 0.8, 0.5, 0.52, SPINES[(v + 2) % 8]);
  },
  photoSteps(b, c, d, v) {
    // a long box below, a small one on its left
    on(b, 1.92, 0.74, d * 0.92, 0, 0, c, { r: 0.04, finish: 'satin' });
    on(b, 1.95, 0.24, d * 0.95, 0, 0.74, tint(c, 0.1), { r: 0.03, finish: 'satin' });
    for (let i = 0; i < 6; i++) icon(b, heartShape(0.13), -0.72 + i * 0.29, 0.2 + (i % 2) * 0.28, d * 0.46 + 0.01, W, { d: 0.012 });
    on(b, 0.5, 0.2, 0.03, 0.3, 0.27, '#fff6e0', { z: d * 0.46 + 0.02, r: 0.02 });
    const e = ['#8fc0e8', '#ffc0a0', '#b0a0e8'][v];
    on(b, 0.9, 0.76, d * 0.84, -0.5, 0.985, e, { r: 0.04, finish: 'satin' });
    on(b, 0.94, 0.235, d * 0.88, -0.5, 1.745, tint(e, 0.1), { r: 0.03, finish: 'satin' });
    ribbon(b, 0.94, 0.99, d * 0.88, -0.5, 0.99, '#fff3c8', 0.9);
  },
  mantelClock(b, c, d) {
    // shoulders left and right, the clock in the middle
    on(b, 2.92, 0.16, d * 0.84, 0, 0, tint(c, -0.1), { r: 0.04, finish: 'gloss' });
    on(b, 2.8, 0.82, d * 0.74, 0, 0.16, c, { r: 0.05, finish: 'gloss' });
    for (const s of [-1, 1]) {
      on(b, 0.92, 0.07, d * 0.8, s, 0.92, tint(c, 0.08), { r: 0.02, finish: 'gloss' });
      for (const q of [-0.22, 0, 0.22]) b.cyl(0.055, 0.055, 0.6, { x: s + q, y: 0.52, z: d * 0.38, color: GOLD, finish: 'metal', seg: 10 });
    }
    on(b, 0.98, 1.0, d * 0.78, 0, 0.9, c, { r: 0.06, finish: 'gloss' });
    on(b, 1.02, 0.1, d * 0.82, 0, 1.895, tint(c, 0.08), { r: 0.03, finish: 'gloss' });
    const z = d * 0.39;
    b.cyl(0.42, 0.42, 0.05, { y: 1.32, z: z + 0.01, rx: PI / 2, color: '#fffaf0', seg: 30 });
    b.torus(0.43, 0.04, { y: 1.32, z: z + 0.02, color: GOLD, finish: 'metal', seg: 32 });
    for (let i = 0; i < 12; i++)
      b.box(0.025, i % 3 ? 0.04 : 0.09, 0.01, { x: Math.sin((i * PI) / 6) * 0.33, y: 1.32 + Math.cos((i * PI) / 6) * 0.33, z: z + 0.04, rz: (-i * PI) / 6, color: INK, r: 0 });
    b.box(0.035, 0.22, 0.015, { x: 0.075, y: 1.39, z: z + 0.05, rz: -0.8, color: INK, r: 0.005 });
    b.box(0.028, 0.3, 0.015, { x: -0.05, y: 1.45, z: z + 0.055, rz: 0.35, color: INK, r: 0.005 });
    b.cyl(0.03, 0.03, 0.42, { y: 0.68, z, color: GOLD, finish: 'metal', seg: 8 });
    b.cyl(0.14, 0.14, 0.04, { y: 0.42, z: z + 0.02, rx: PI / 2, color: GOLD, finish: 'metal', seg: 20 });
  },
  teddy(b, c, _d, v) {
    const l = tint(c, 0.14);
    b.sphere(0.56, { y: 0.56, sy: 0.98, color: c, finish: 'fabric', seg: 22 });
    b.sphere(0.36, { y: 0.52, z: 0.32, sz: 0.75, color: l, finish: 'fabric', seg: 18 });
    b.sphere(0.49, { y: 1.34, z: 0.05, sx: 1.08, sy: 0.94, color: c, top: tint(c, 0.04), finish: 'fabric', seg: 24 });
    b.sphere(0.22, { y: 1.22, z: 0.44, sx: 1.15, sy: 0.85, sz: 0.7, color: l, finish: 'fabric', seg: 16 });
    b.sphere(0.075, { y: 1.31, z: 0.59, sx: 1.25, sy: 0.8, color: INK, finish: 'gloss', seg: 10 });
    for (const s of [-1, 1]) {
      b.sphere(0.18, { x: s * 0.42, y: 1.72, sz: 0.6, color: c, finish: 'fabric', seg: 14 });
      b.sphere(0.11, { x: s * 0.42, y: 1.71, z: 0.09, sz: 0.4, color: l, finish: 'fabric', seg: 10 });
      b.sphere(0.055, { x: s * 0.19, y: 1.46, z: 0.47, color: INK, finish: 'gloss', seg: 10 });
      b.sphere(0.016, { x: s * 0.19 + 0.02, y: 1.485, z: 0.515, color: W, seg: 5 });
      b.capsule(0.16, 0.3, { x: s * 0.62, y: 0.78, z: 0.18, rz: s * 0.75, rx: -0.3, color: c, finish: 'fabric' });
      b.sphere(0.25, { x: s * 0.42, y: 0.24, z: 0.44, sy: 0.96, color: c, finish: 'fabric', seg: 16 });
      b.sphere(0.15, { x: s * 0.42, y: 0.25, z: 0.65, sz: 0.35, color: l, finish: 'fabric', seg: 12 });
    }
    const bow = [RED, '#4f9fe0', '#8f6fe0'][v];
    for (const s of [-1, 1]) b.sphere(0.16, { x: s * 0.17, y: 0.97, z: 0.44, sx: 1.2, sy: 0.75, sz: 0.4, rz: s * 0.3, color: bow, finish: 'satin', seg: 12 });
    b.sphere(0.075, { y: 0.97, z: 0.5, color: tint(bow, 0.08), finish: 'satin', seg: 9 });
  },

  /* ================= kitchen ================= */
  mug(b, c, _d, v) {
    mug(b, -0.06, 0, 1.08, c);
    if (v === 0) icon(b, heartShape(0.28), -0.06, 0.5, 0.38, W);
    else if (v === 1)
      for (const y of [0.3, 0.5, 0.7])
        b.lathe(
          [
            [0.385, y - 0.035],
            [0.386, y + 0.035],
          ],
          { x: -0.06, color: W, finish: 'gloss', seg: 22 },
        );
    else if (v === 2) pawIcon(b, -0.06, 0.5, 0.38, 0.62, '#8a5332');
    else for (let i = 0; i < 9; i++) b.sphere(0.045, { x: -0.06 + Math.sin(i * 0.7 - 2.8) * 0.38, y: 0.3 + (i % 3) * 0.2, z: Math.cos(i * 0.7 - 2.8) * 0.38, color: W, seg: 7 });
  },
  saltPepper(b, c) {
    for (const [s, k] of [
      [-1, W],
      [1, c],
    ] as const) {
      b.lathe(
        [
          [0, 0],
          [0.19, 0],
          [0.21, 0.05],
          [0.2, 0.42],
          [0.15, 0.58],
          [0, 0.58],
        ],
        { x: s * 0.23, color: k, top: tint(k, 0.05), finish: 'gloss', seg: 18 },
      );
      b.sphere(0.155, { x: s * 0.23, y: 0.6, sy: 0.85, color: STEEL, finish: 'metal', seg: 14 });
      for (const [x, z] of [
        [-0.05, 0.05],
        [0.05, 0.05],
        [0, 0],
      ])
        b.sphere(0.014, { x: s * 0.23 + x, y: 0.72, z, color: INK, seg: 5 });
      for (const e of [-1, 1]) b.sphere(0.022, { x: s * 0.23 + e * 0.07, y: 0.32, z: 0.195, color: INK, seg: 6 });
      b.torus(0.05, 0.011, { x: s * 0.23, y: 0.27, z: 0.2, arc: PI, rz: PI, color: INK, seg: 10 });
    }
  },
  sugarPot(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.24, 0],
        [0.38, 0.2],
        [0.39, 0.42],
        [0.31, 0.58],
        [0, 0.58],
      ],
      { color: W, finish: 'gloss', seg: 24 },
    );
    b.lathe(
      [
        [0.392, 0.26],
        [0.394, 0.38],
      ],
      { color: c, finish: 'gloss', seg: 24 },
    );
    b.lathe(
      [
        [0.35, 0.57],
        [0.34, 0.62],
        [0.16, 0.74],
        [0, 0.75],
      ],
      { color: c, finish: 'gloss', seg: 24 },
    );
    b.sphere(0.08, { y: 0.82, color: GOLD, finish: 'metal', seg: 12 });
    for (const s of [-1, 1]) b.torus(0.1, 0.03, { x: s * 0.39, y: 0.36, sy: 1.2, color: c, finish: 'gloss', seg: 14 });
    icon(b, heartShape(0.13), 0, 0.17, 0.35, c, { d: 0.02 });
  },
  napkins(b, c, d) {
    for (let i = 0; i < 6; i++) on(b, 0.88 - (i % 2) * 0.02, 0.158, d * 0.9, 0, i * 0.163, i % 2 ? W : c, { r: 0.05, finish: 'fabric' });
    on(b, 0.16, 0.985, d * 0.93, 0, 0, '#fff3cf', { r: 0.02, finish: 'satin' });
    icon(b, heartShape(0.24), 0, 0.5, d * 0.47, RED);
  },
  mitt(b, c, _d, v) {
    b.capsule(0.34, 0.62, { y: 1.12, sz: 0.55, color: c, top: tint(c, 0.06), finish: 'fabric' });
    b.capsule(0.13, 0.26, { x: 0.33, y: 0.98, rz: -0.55, sz: 0.8, color: c, finish: 'fabric' });
    on(b, 0.78, 0.42, 0.46, 0, 0, W, { r: 0.1, seg: 3, finish: 'fabric' });
    for (const y of [0.1, 0.26]) on(b, 0.8, 0.06, 0.48, 0, y, tint(c, 0.06), { r: 0.02, finish: 'fabric' });
    icon(b, v === 1 ? starShape(0.2, 0.09) : heartShape(0.36), -0.03, 1.2, 0.2, W);
    b.torus(0.08, 0.025, { x: -0.3, y: 0.42, rz: 0.3, color: tint(c, -0.1), finish: 'fabric', seg: 12 });
  },
  pepperMill(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.33, 0],
        [0.35, 0.05],
        [0.28, 0.24],
        [0.2, 0.55],
        [0.26, 0.92],
        [0.29, 1.1],
        [0.24, 1.2],
        [0, 1.2],
      ],
      { color: tint(c, -0.03), top: tint(c, 0.08), finish: 'gloss', seg: 24 },
    );
    b.cyl(0.26, 0.26, 0.06, { y: 1.22, color: STEEL, finish: 'metal', seg: 22 });
    b.lathe(
      [
        [0, 1.25],
        [0.24, 1.25],
        [0.3, 1.42],
        [0.24, 1.62],
        [0.1, 1.72],
        [0, 1.72],
      ],
      { color: c, top: tint(c, 0.1), finish: 'gloss', seg: 24 },
    );
    b.sphere(0.08, { y: 1.79, color: GOLD, finish: 'metal', seg: 12 });
    icon(b, disc(0.09), 0, 0.98, 0.27, '#fff3cf', { d: 0.02 });
  },
  storageJar(b, c, _d, v) {
    b.cyl(0.4, 0.4, 1.5, { y: 0.78, color: tint(c, -0.02), top: tint(c, 0.05), finish: 'satin', seg: 22 });
    // what is in it: pasta, coffee beans or lentils against the glass
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4;
      const y = 0.12 + (i / 26) * 1.35;
      const p = { x: Math.sin(a) * 0.4, y, z: Math.cos(a) * 0.4, ry: a };
      if (v === 0) b.capsule(0.045, 0.14, { ...p, rz: i * 1.1, color: tint(c, 0.12), finish: 'satin' });
      else b.sphere(v === 1 ? 0.07 : 0.055, { ...p, sy: 0.7, rz: a, color: tint(c, i % 2 ? 0.12 : -0.05), finish: 'gloss', seg: 8 });
    }
    b.lathe(
      [
        [0.45, 0],
        [0.45, 1.6],
        [0.4, 1.68],
      ],
      { color: '#eef9ff', finish: 'glass', seg: 24 },
    );
    b.cyl(0.43, 0.41, 0.26, { y: 1.85, color: '#d9a870', top: '#e8bf8a', seg: 22 });
    b.box(0.5, 0.34, 0.03, { y: 0.86, z: 0.45, color: '#fffaf0', r: 0.04 });
    for (let i = 0; i < 2; i++) b.box(0.3 - i * 0.1, 0.035, 0.02, { y: 0.91 - i * 0.1, z: 0.47, color: INK, r: 0 });
  },
  utensils(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.34, 0],
        [0.39, 0.06],
        [0.39, 0.92],
        [0.33, 0.92],
        [0.32, 0.8],
        [0, 0.8],
      ],
      { color: c, top: tint(c, 0.08), finish: 'gloss', seg: 24 },
    );
    b.lathe(
      [
        [0.395, 0.3],
        [0.395, 0.5],
      ],
      { color: W, finish: 'gloss', seg: 24 },
    );
    const stick = (x: number, z: number, r: number, h: number, col: string) => b.capsule(0.03, h, { x: x + Math.sin(-r) * h * 0.5, y: 0.75 + h * 0.5, z, rz: r, color: col, finish: 'satin' });
    stick(-0.16, 0, 0.16, 0.7, '#d9a05c');
    b.sphere(0.15, { x: -0.3, y: 1.62, sy: 1.35, sz: 0.4, rz: 0.16, color: '#d9a05c', finish: 'satin', seg: 12 });
    stick(0.18, -0.05, -0.18, 0.62, STEEL);
    for (let i = -2; i < 3; i++) b.torus(0.15, 0.012, { x: 0.33, y: 1.55, z: -0.05, sy: 1.5, rz: -0.18, ry: i * 0.6, color: STEEL, finish: 'metal', seg: 16 });
    stick(0.02, 0.12, 0, 0.6, INK);
    b.box(0.26, 0.42, 0.04, { x: 0.02, y: 1.66, z: 0.12, color: '#ff8f7a', r: 0.03, finish: 'satin' });
    for (const x of [-0.05, 0.02, 0.09]) b.box(0.025, 0.24, 0.05, { x, y: 1.68, z: 0.12, color: INK, r: 0 });
  },
  glassStack(b, c) {
    for (const y of [0, 0.985]) {
      b.lathe(
        [
          [0, y],
          [0.31, y],
          [0.42, y + 0.9],
          [0.44, y + 0.97],
        ],
        { color: tint(c, 0.1), finish: 'glass', seg: 24 },
      );
      b.cyl(0.31, 0.3, 0.09, { y: y + 0.045, color: tint(c, 0.02), finish: 'gloss', seg: 24 });
      b.torus(0.425, 0.022, { y: y + 0.955, rx: PI / 2, color: tint(c, 0.12), finish: 'gloss', seg: 28 });
      for (let i = 0; i < 6; i++)
        b.box(0.035, 0.55, 0.02, { x: Math.sin(i * 1.047 + 0.5) * 0.37, y: y + 0.48, z: Math.cos(i * 1.047 + 0.5) * 0.37, ry: i * 1.047 + 0.5, rx: 0.12, color: W, r: 0.008, finish: 'glass' });
    }
  },
  paperRoll(b, c) {
    b.cyl(0.43, 0.43, 1.9, { y: 1.0, color: '#ffffff', finish: 'fabric', seg: 28 });
    b.cyl(0.14, 0.14, 1.975, { y: 0.9875, color: '#d9b68a', seg: 16 });
    b.cyl(0.44, 0.44, 0.05, { y: 1.95, color: '#f4f7ff', seg: 28 });
    for (const y of [0.35, 0.7, 1.05, 1.4, 1.72])
      b.lathe(
        [
          [0.434, y],
          [0.434, y + 0.02],
        ],
        { color: '#dbe6f8', seg: 28 },
      );
    for (let i = 0; i < 12; i++)
      icon(b, heartShape(0.11), Math.sin((i % 4) * 0.55 - 0.82) * 0.43, 0.5 + Math.floor(i / 4) * 0.42 + (i % 2) * 0.16, Math.cos((i % 4) * 0.55 - 0.82) * 0.43 + 0.004, c, { d: 0.01 });
    b.cyl(0.44, 0.44, 0.06, { y: 0.03, color: '#c98a4a', finish: 'satin', seg: 24 });
  },
  boards(b, c, _d, v) {
    const board = (w: number, h: number, z: number, col: string, r: number) => {
      b.shape(roundRectShape(w, h, 0.16), 0.1, { y: h / 2 + 0.01, z, rx: r, color: col, bevel: 0.03, finish: 'satin' });
      b.box(0.24, 0.42, 0.13, { y: h + 0.14, z: z - 0.03, rx: r, color: col, r: 0.06, finish: 'satin' });
      b.cyl(0.06, 0.06, 0.16, { y: h + 0.22, z: z - 0.03, rx: PI / 2 + r, color: tint(col, -0.22), seg: 12 });
    };
    board(0.86, 2.4, -0.18, tint(c, -0.1), -0.05);
    board(0.78, 1.86, 0.1, c, -0.09);
    for (const x of [-0.22, 0.02, 0.22]) b.box(0.02, 1.5, 0.02, { x, y: 0.94, z: 0.17, rx: -0.09, color: tint(c, -0.09), r: 0 });
    icon(b, v ? leafShape(0.44) : heartShape(0.36), 0, 1.0, 0.18, v ? LEAF : tint(c, -0.25));
  },
  plates(b, c) {
    for (let i = 0; i < 6; i++) {
      const y = i * 0.155;
      b.lathe(
        [
          [0, y],
          [0.42, y],
          [0.55, y + 0.05],
          [0.9, y + 0.13],
          [0.92, y + 0.17],
          [0.86, y + 0.17],
          [0.52, y + 0.1],
          [0, y + 0.09],
        ],
        { color: i % 2 ? tint(c, 0.12) : W, finish: 'gloss', seg: 36 },
      );
      b.torus(0.905, 0.022, { y: y + 0.152, rx: PI / 2, color: i % 2 ? W : c, finish: 'gloss', seg: 40 });
    }
    b.cyl(0.9, 0.9, 0.04, { y: 0.965, color: W, finish: 'gloss', seg: 36 });
    b.torus(0.74, 0.03, { y: 0.985, rx: PI / 2, sz: 0.3, color: c, finish: 'gloss', seg: 36 });
  },
  bowls(b, c) {
    for (let i = 0; i < 3; i++) {
      const y = i * 0.21;
      const k = [c, W, tint(c, 0.12)][i];
      b.lathe(
        [
          [0, y],
          [0.34, y],
          [0.38, y + 0.05],
          [0.72, y + 0.28],
          [0.9, y + 0.555],
          [0.83, y + 0.555],
          [0.62, y + 0.3],
          [0, y + 0.12],
        ],
        { color: k, top: tint(k, 0.05), finish: 'gloss', seg: 34 },
      );
      b.torus(0.87, 0.03, { y: y + 0.545, rx: PI / 2, color: i === 1 ? c : W, finish: 'gloss', seg: 36 });
    }
    // a wooden lid, so more can stand on it
    b.cyl(0.88, 0.88, 0.045, { y: 0.9775 - 0.0225, color: '#e0b078', finish: 'satin', seg: 34 });
    for (const x of [-0.45, -0.1, 0.3]) b.box(0.02, 0.004, 1.4, { x, y: 0.979, color: '#c48f56', r: 0 });
  },
  teaTowels(b, c, d) {
    for (let i = 0; i < 4; i++) {
      const k = [W, c, W, c][i];
      fold(b, 1.84, 0.245, d * 0.92, 0, i * 0.2445, k, i % 2 ? W : c);
      for (const x of [-0.12, 0.12]) on(b, 0.05, 0.2, 0.02, x, i * 0.2445 + 0.02, i % 2 ? W : c, { z: d * 0.46, r: 0, finish: 'fabric' });
    }
  },
  cutlery(b, c, d) {
    on(b, 1.92, 0.14, d * 0.94, 0, 0, tint(c, -0.08), { r: 0.03, finish: 'satin' });
    for (const s of [-1, 1]) on(b, 0.09, 0.62, d * 0.94, s * 0.915, 0, c, { r: 0.03, finish: 'satin' });
    on(b, 1.92, 0.36, 0.09, 0, 0, c, { z: d * 0.43, r: 0.03, finish: 'satin' });
    on(b, 1.92, 0.62, 0.09, 0, 0, c, { z: -d * 0.43, r: 0.03, finish: 'satin' });
    // knives, forks and spoons with coloured handles, the ends to the front
    for (let i = 0; i < 9; i++) {
      const x = -0.72 + i * 0.18;
      const k = [RED, '#4fa8e0', '#ffc83e'][Math.floor(i / 3)];
      b.capsule(0.06, d * 0.36, { x, y: 0.3 + (i % 2) * 0.15, z: d * 0.2, rx: PI / 2 - 0.06, color: k, finish: 'gloss' });
      b.capsule(0.035, d * 0.4, { x, y: 0.34 + (i % 2) * 0.15, z: -d * 0.22, rx: PI / 2, color: STEEL, finish: 'metal' });
    }
    // a linen cover on top, closed with a button
    fold(b, 1.86, 0.36, d * 0.9, 0, 0.625, '#fff4dc', '#ff9f9a');
    b.sphere(0.07, { y: 0.8, z: d * 0.46, sz: 0.5, color: RED, finish: 'gloss', seg: 10 });
  },
  ovenDish(b, c, d) {
    on(b, 2.56, 0.62, d * 0.88, 0, 0, c, { r: 0.2, seg: 4, finish: 'gloss' });
    on(b, 2.72, 0.12, d * 0.93, 0, 0.56, tint(c, 0.08), { r: 0.05, finish: 'gloss' });
    for (const s of [-1, 1]) on(b, 0.24, 0.12, 0.86, s * 1.36, 0.54, tint(c, 0.03), { r: 0.05, finish: 'gloss' });
    // a flat glass lid
    on(b, 2.6, 0.26, d * 0.86, 0, 0.66, '#eaf6ff', { r: 0.06, finish: 'glass' });
    on(b, 2.4, 0.16, d * 0.76, 0, 0.62, '#ffcf6a', { r: 0.06, finish: 'satin' });
    for (let i = 0; i < 8; i++) b.sphere(0.09, { x: -1 + i * 0.29, y: 0.79, z: 0.35 + Math.sin(i * 2) * 0.3, sy: 0.4, color: i % 3 ? '#e88a3a' : '#7fbf4a', finish: 'gloss', seg: 9 });
    on(b, 2.62, 0.07, d * 0.88, 0, 0.91, '#f4fbff', { r: 0.03, finish: 'glass' });
    for (let i = 0; i < 6; i++) on(b, 0.22, 0.06, 0.02, -0.95 + i * 0.38, 0.27, W, { z: d * 0.44, r: 0.02 });
  },
  rollingPin(b, c) {
    b.cyl(0.36, 0.36, 1.9, { y: 0.37, rz: PI / 2, color: c, top: tint(c, 0.05), finish: 'satin', seg: 26 });
    for (const s of [-1, 1]) {
      b.cyl(0.1, 0.1, 0.2, { x: s * 1.02, y: 0.37, rz: PI / 2, color: STEEL, finish: 'metal', seg: 14 });
      b.capsule(0.15, 0.22, { x: s * 1.26, y: 0.37, rz: PI / 2, color: RED, top: tint(RED, 0.06), finish: 'gloss' });
    }
    for (const [x, r] of [
      [-0.5, 0.2],
      [0, -0.1],
      [0.5, 0.15],
    ]) {
      icon(b, heartShape(0.26), x, 0.4, 0.36, tint(c, -0.16), { rz: r, d: 0.02 });
    }
  },
  kettle(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.7, 0],
        [0.8, 0.1],
        [0.78, 0.42],
        [0.56, 0.9],
        [0.4, 1.04],
        [0, 1.04],
      ],
      { color: c, top: tint(c, 0.1), finish: 'gloss', seg: 32 },
    );
    b.lathe(
      [
        [0.42, 1.03],
        [0.4, 1.1],
        [0.16, 1.2],
        [0, 1.2],
      ],
      { color: tint(c, 0.04), finish: 'gloss', seg: 26 },
    );
    b.sphere(0.09, { y: 1.26, color: INK, finish: 'gloss', seg: 12 });
    b.tube([v3(0.62, 0.42, 0), v3(0.84, 0.66, 0), v3(0.93, 0.94, 0)], 0.1, { color: c, finish: 'gloss', seg: 10 });
    b.cyl(0.13, 0.11, 0.08, { x: 0.93, y: 0.98, rz: -0.35, color: STEEL, finish: 'metal', seg: 14 });
    b.tube([v3(-0.58, 0.9, 0), v3(-0.6, 1.5, 0), v3(0, 1.86, 0), v3(0.55, 1.52, 0), v3(0.5, 0.98, 0)], 0.06, { color: STEEL, finish: 'metal', seg: 26 });
    b.capsule(0.1, 0.62, { y: 1.82, rz: PI / 2, color: INK, finish: 'satin' });
    b.lathe(
      [
        [0.79, 0.06],
        [0.815, 0.12],
        [0.8, 0.2],
      ],
      { color: STEEL, finish: 'metal', seg: 32 },
    );
    for (const [x, y, r] of [
      [-0.3, 0.55, 0.12],
      [0, 0.42, 0.16],
      [0.3, 0.56, 0.11],
    ])
      b.sphere(r, { x, y, z: 0.68 - Math.abs(x) * 0.15, sz: 0.24, color: W, finish: 'gloss', seg: 12 });
  },
  cakeStand(b, c, _d, v) {
    b.lathe(
      [
        [0, 0],
        [0.46, 0],
        [0.42, 0.06],
        [0.12, 0.16],
        [0.1, 0.42],
        [0.84, 0.48],
        [0.9, 0.52],
        [0.9, 0.57],
        [0, 0.57],
      ],
      { color: W, finish: 'gloss', seg: 34 },
    );
    b.torus(0.9, 0.03, { y: 0.55, rx: PI / 2, color: c, finish: 'gloss', seg: 36 });
    b.cyl(0.56, 0.58, 0.42, { y: 0.79, color: v ? '#8a4f2c' : '#ffe0b0', top: v ? '#a5663a' : '#fff0d0', seg: 28 });
    b.cyl(0.6, 0.6, 0.12, { y: 1.02, color: c, finish: 'gloss', seg: 28 });
    for (let i = 0; i < 10; i++) b.capsule(0.055, 0.06 + (i % 3) * 0.05, { x: Math.sin(i * 0.628) * 0.58, y: 0.96 - (i % 3) * 0.025, z: Math.cos(i * 0.628) * 0.58, color: c, finish: 'gloss' });
    for (let i = 0; i < 6; i++) b.sphere(0.08, { x: Math.sin(i * 1.047) * 0.42, y: 1.12, z: Math.cos(i * 1.047) * 0.42, color: i % 2 ? RED : W, finish: 'gloss', seg: 9 });
    b.lathe(
      [
        [0.76, 0.58],
        [0.76, 1.1],
        [0.62, 1.5],
        [0.3, 1.68],
        [0, 1.72],
      ],
      { color: '#eef9ff', finish: 'glass', seg: 32 },
    );
    b.sphere(0.1, { y: 1.8, color: GOLD, finish: 'metal', seg: 12 });
  },
  toastie(b, c) {
    on(b, 1.8, 1.24, 1.16, 0, 0.09, c, { r: 0.28, seg: 5, finish: 'gloss' });
    on(b, 1.7, 0.12, 1.06, 0, 0, INK, { r: 0.04 });
    on(b, 1.3, 0.04, 0.72, 0, 1.31, STEEL, { r: 0.015, finish: 'metal' });
    for (const z of [-0.17, 0.17]) {
      on(b, 1.02, 0.03, 0.17, 0, 1.33, INK, { z, r: 0.01 });
      b.shape(roundRectShape(0.9, 0.86, 0.22), 0.12, { y: 1.44, z, color: '#f4cf8a', bevel: 0.02 });
      b.shape(roundRectShape(0.98, 0.94, 0.24), 0.06, { y: 1.44, z, color: '#b8733a', bevel: 0.02 });
    }
    b.box(0.09, 0.62, 0.05, { x: 0.92, y: 0.76, color: tint(c, -0.2), r: 0.02 });
    b.box(0.2, 0.14, 0.34, { x: 0.97, y: 0.98, color: INK, r: 0.05, finish: 'gloss' });
    b.cyl(0.14, 0.14, 0.06, { x: 0.5, y: 0.42, z: 0.6, rx: PI / 2, color: STEEL, finish: 'metal', seg: 18 });
    b.box(0.03, 0.12, 0.03, { x: 0.5, y: 0.47, z: 0.64, color: RED, r: 0 });
    icon(b, heartShape(0.42), -0.25, 0.72, 0.58, W);
  },
  coffeeMachine(b, c, d, v) {
    const e = v === 2 ? '#c98a4a' : STEEL;
    on(b, 1.84, 0.3, d * 0.84, 0, 0, c, { r: 0.07, finish: 'gloss' });
    on(b, 1.84, 2.6, d * 0.4, 0, 0.1, c, { z: -d * 0.22, r: 0.08, finish: 'gloss' });
    on(b, 1.84, 0.98, d * 0.84, 0, 1.995, c, { r: 0.1, seg: 3, finish: 'gloss' });
    const z = d * 0.42;
    on(b, 1.6, 0.05, d * 0.52, 0, 0.3, e, { z: 0.18, r: 0.02, finish: 'metal' });
    // the jug with coffee
    b.lathe(
      [
        [0, 0.36],
        [0.42, 0.36],
        [0.5, 0.56],
        [0.48, 0.92],
        [0, 0.92],
      ],
      { z: 0.24, color: '#4a2616', finish: 'gloss', seg: 24 },
    );
    b.lathe(
      [
        [0.46, 0.35],
        [0.55, 0.6],
        [0.5, 1.12],
        [0.34, 1.34],
      ],
      { z: 0.24, color: '#eef9ff', finish: 'glass', seg: 24 },
    );
    b.cyl(0.36, 0.36, 0.1, { y: 1.38, z: 0.24, color: INK, finish: 'gloss', seg: 20 });
    b.torus(0.24, 0.055, { x: 0.6, y: 0.86, z: 0.3, sy: 1.25, color: INK, finish: 'gloss', seg: 18 });
    b.lathe(
      [
        [0.42, 1.98],
        [0.34, 1.6],
        [0.14, 1.52],
        [0, 1.52],
      ],
      { z: 0.24, color: tint(c, 0.08), finish: 'gloss', seg: 22 },
    );
    on(b, 0.66, 0.34, 0.03, -0.4, 2.36, '#bfeaff', { z: z + 0.005, r: 0.03, finish: 'glow' });
    for (let i = 0; i < 3; i++) b.cyl(0.085, 0.085, 0.06, { x: 0.22 + i * 0.26, y: 2.53, z: z + 0.02, rx: PI / 2, color: [RED, '#ffd23a', '#7fd88a'][i], finish: 'gloss', seg: 14 });
    on(b, 1.6, 0.06, 0.02, 0, 2.16, e, { z: z + 0.005, r: 0.01, finish: 'metal' });
  },
  blender(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.42, 0],
        [0.43, 0.1],
        [0.34, 0.66],
        [0, 0.66],
      ],
      { color: W, finish: 'gloss', seg: 26 },
    );
    b.cyl(0.12, 0.12, 0.08, { y: 0.34, z: 0.37, rx: PI / 2 - 0.14, color: c, finish: 'gloss', seg: 16 });
    for (const s of [-1, 1]) b.sphere(0.04, { x: s * 0.2, y: 0.34, z: 0.34, color: STEEL, finish: 'metal', seg: 8 });
    b.cyl(0.32, 0.32, 0.1, { y: 0.71, color: INK, seg: 22 });
    // a smoothie on its way
    b.lathe(
      [
        [0, 0.78],
        [0.26, 0.78],
        [0.35, 1.7],
        [0, 1.74],
      ],
      { color: c, top: tint(c, 0.14), finish: 'gloss', seg: 22 },
    );
    for (let i = 0; i < 8; i++) b.sphere(0.07, { x: Math.sin(i * 2.4) * 0.29, y: 0.95 + i * 0.1, z: Math.abs(Math.cos(i * 2.4)) * 0.3, color: i % 2 ? RED : '#ffe27a', finish: 'gloss', seg: 8 });
    b.lathe(
      [
        [0.3, 0.76],
        [0.43, 2.46],
      ],
      { color: '#eef9ff', finish: 'glass', seg: 24 },
    );
    b.torus(0.32, 0.05, { x: 0.36, y: 1.62, sy: 1.45, sx: 0.4, color: '#dff0ff', finish: 'gloss', seg: 20 });
    b.cyl(0.45, 0.45, 0.16, { y: 2.52, color: INK, finish: 'gloss', seg: 24 });
    b.cyl(0.2, 0.24, 0.24, { y: 2.7, color: c, finish: 'gloss', seg: 18 });
  },
  casserole(b, c) {
    b.lathe(
      [
        [0, 0],
        [1.02, 0],
        [1.14, 0.12],
        [1.18, 1.12],
        [0, 1.12],
      ],
      { color: tint(c, -0.03), top: tint(c, 0.06), finish: 'gloss', seg: 40 },
    );
    b.cyl(1.24, 1.24, 0.13, { y: 1.18, color: tint(c, 0.1), finish: 'gloss', seg: 40 });
    b.lathe(
      [
        [1.18, 1.24],
        [1.1, 1.42],
        [0.8, 1.6],
        [0.62, 1.64],
        [0, 1.64],
      ],
      { color: c, top: tint(c, 0.12), finish: 'gloss', seg: 40 },
    );
    // on the knob lies a chopping board, broad enough to carry something
    b.cyl(0.3, 0.24, 0.16, { y: 1.72, color: STEEL, finish: 'metal', seg: 22 });
    on(b, 2.86, 0.19, 1.24, 0, 1.785, '#e0b078', { r: 0.06, finish: 'satin' });
    for (const z of [-0.32, 0, 0.32]) on(b, 2.7, 0.004, 0.02, 0, 1.976, '#c48f56', { z, r: 0 });
    for (const s of [-1, 1]) {
      b.torus(0.24, 0.07, { x: s * 1.24, y: 0.86, sx: 0.9, color: tint(c, -0.06), finish: 'gloss', seg: 18 });
    }
    for (let i = 0; i < 7; i++) b.sphere(0.075, { x: Math.sin((i - 3) * 0.32) * 1.17, y: 0.6 + (i % 2) * 0.12, z: Math.cos((i - 3) * 0.32) * 1.17, sz: 0.4, color: W, finish: 'gloss', seg: 9 });
  },
  mixer(b, c) {
    on(b, 2.5, 0.2, 1.1, 0, 0, tint(c, -0.05), { r: 0.09, seg: 3, finish: 'gloss' });
    on(b, 0.66, 1.2, 0.72, 0.88, 0.1, c, { r: 0.2, seg: 4, finish: 'gloss' });
    b.capsule(0.35, 1.5, { x: 0.05, y: 1.5, rz: PI / 2, color: c, top: tint(c, 0.12), finish: 'gloss' });
    b.cyl(0.36, 0.36, 0.08, { x: -0.62, y: 1.5, rz: PI / 2, color: STEEL, finish: 'metal', seg: 26 });
    b.cyl(0.09, 0.12, 0.26, { x: -0.62, y: 1.1, color: STEEL, finish: 'metal', seg: 14 });
    b.lathe(
      [
        [0, 0.2],
        [0.32, 0.2],
        [0.4, 0.28],
        [0.66, 0.6],
        [0.72, 1.02],
        [0.68, 1.02],
        [0.6, 0.62],
        [0, 0.4],
      ],
      { x: -0.62, color: STEEL, top: '#f4f8ff', finish: 'metal', seg: 32 },
    );
    b.sphere(0.6, { x: -0.62, y: 0.84, sy: 0.22, color: '#fff0cf', finish: 'satin', seg: 22 });
    b.cyl(0.1, 0.1, 0.08, { x: 0.9, y: 1.02, z: 0.38, rx: PI / 2, color: INK, finish: 'gloss', seg: 14 });
    on(b, 0.7, 0.07, 0.02, 0.2, 1.46, W, { z: 0.35, r: 0.02, finish: 'gloss' });
    b.sphere(0.07, { x: 0.72, y: 1.88, color: STEEL, finish: 'metal', seg: 10 });
  },
  panTower(b, c, _d, v) {
    // a wide pan with a smaller one on top, both with flat lids
    b.lathe(
      [
        [0, 0],
        [1.02, 0],
        [1.1, 0.08],
        [1.12, 0.78],
        [0, 0.78],
      ],
      { color: tint(c, -0.03), top: tint(c, 0.06), finish: 'gloss', seg: 38 },
    );
    b.cyl(1.16, 1.16, 0.09, { y: 0.8, color: STEEL, finish: 'metal', seg: 38 });
    on(b, 2.9, 0.14, 1.0, 0, 0.845, '#d9a870', { r: 0.04, finish: 'satin' });
    for (const s of [-1, 1]) b.capsule(0.075, 0.3, { x: s * 1.24, y: 0.55, rz: PI / 2, color: INK, finish: 'satin' });
    const e = v ? '#ffc83e' : '#5fb8c0';
    b.lathe(
      [
        [0, 0.99],
        [0.42, 0.99],
        [0.46, 1.05],
        [0.47, 1.66],
        [0, 1.66],
      ],
      { color: e, top: tint(e, 0.06), finish: 'gloss', seg: 28 },
    );
    b.cyl(0.49, 0.49, 0.06, { y: 1.69, color: STEEL, finish: 'metal', seg: 28 });
    b.cyl(0.48, 0.46, 0.255, { y: 1.8475, color: tint(e, 0.1), finish: 'gloss', seg: 28 });
    for (const s of [-1, 1]) b.sphere(0.075, { x: s * 0.49, y: 1.42, color: INK, seg: 9 });
    icon(b, heartShape(0.3), 0, 1.34, 0.47, W);
    for (const x of [-0.55, 0, 0.55]) icon(b, disc(0.11), x, 0.4, Math.sqrt(1.25 - x * x) - 0.01, W, { d: 0.02 });
  },
  teaSet(b, c) {
    // a pot on a high tray at the left, cups at the right
    on(b, 1.92, 0.1, 1.5, 0, 0, '#d9a870', { r: 0.04, finish: 'satin' });
    on(b, 0.92, 0.88, 1.4, -0.5, 0.1, tint(c, 0.06), { r: 0.06, finish: 'gloss' });
    icon(b, heartShape(0.36), -0.5, 0.52, 0.71, W);
    b.lathe(
      [
        [0, 0.985],
        [0.24, 0.985],
        [0.4, 1.18],
        [0.4, 1.42],
        [0.26, 1.62],
        [0, 1.62],
      ],
      { x: -0.5, color: c, top: tint(c, 0.08), finish: 'gloss', seg: 26 },
    );
    b.cyl(0.26, 0.28, 0.08, { x: -0.5, y: 1.66, color: W, finish: 'gloss', seg: 22 });
    b.cyl(0.42, 0.3, 0.275, { x: -0.5, y: 1.8375, color: '#e8bf8a', finish: 'satin', seg: 22 });
    b.torus(0.15, 0.035, { x: -0.5, y: 1.36, z: 0.44, ry: PI / 2, sy: 1.2, color: c, finish: 'gloss', seg: 14 });
    mug(b, 0.42, 0.1, 0.5, c, 0.38);
    mug(b, 0.42, 0.55, 0.45, W, 0.38);
    mug(b, 0.5, 0.1, 0.5, W, -0.32);
    on(b, 0.92, 0.05, 1.4, 0.5, 0.94, '#e8bf8a', { r: 0.02, finish: 'satin' });
    for (const [x, z] of [
      [0.92, 0.66],
      [0.1, 0.66],
      [0.92, -0.66],
      [0.1, -0.66],
    ])
      b.cyl(0.035, 0.035, 0.86, { x, y: 0.52, z, color: GOLD, finish: 'metal', seg: 8 });
  },
  jarStairs(b, c, d, v) {
    // a little staircase of wood with spice jars on it
    on(b, 2.92, 0.09, d * 0.9, 0, 0, '#a5663a', { r: 0.02, finish: 'satin' });
    const jar = (x: number, y: number, k: string) => {
      b.lathe(
        [
          [0, y],
          [0.34, y],
          [0.38, y + 0.05],
          [0.38, y + 0.5],
          [0.31, y + 0.62],
          [0, y + 0.62],
        ],
        { x, z: 0.1, color: tint(k, -0.03), top: tint(k, 0.1), finish: 'gloss', seg: 20 },
      );
      b.cyl(0.36, 0.36, 0.2, { x, y: y + 0.72, z: 0.1, color: INK, finish: 'satin', seg: 20 });
      b.box(0.36, 0.22, 0.02, { x, y: y + 0.28, z: 0.485, color: '#fffaf0', r: 0.02 });
      icon(b, leafShape(0.18), x, y + 0.28, 0.505, k, { rz: 0.5, d: 0.012 });
    };
    const ks = [c, '#f0b83e', '#7f5fa8', '#e88a5c', '#5fae6a'];
    for (let i = 0; i < 3; i++) jar(i - 1, 0.09, ks[(i + v) % 5]);
    on(b, 0.96, 0.08, d * 0.88, -1, 0.905, '#c98a52', { r: 0.02, finish: 'satin' });
    on(b, 1.96, 0.1, d * 0.88, 0.5, 0.9, '#a5663a', { r: 0.02, finish: 'satin' });
    for (let i = 0; i < 2; i++) jar(i, 1.0, ks[(i + 3 + v) % 5]);
    on(b, 1.94, 0.09, d * 0.88, 0.5, 1.89, '#c98a52', { r: 0.02, finish: 'satin' });
    for (const x of [-1.42, 1.42]) on(b, 0.07, x < 0 ? 0.9 : 1.9, d * 0.8, x, 0.05, '#a5663a', { r: 0.02, finish: 'satin' });
  },
  espresso(b, c, d) {
    // the machine at the left, a tray with a cup at the right
    on(b, 1.94, 0.22, d * 0.84, 0, 0, tint(c, -0.12), { r: 0.05, finish: 'gloss' });
    on(b, 0.92, 2.76, d * 0.82, -0.5, 0.2, c, { r: 0.09, seg: 3, finish: c === STEEL ? 'metal' : 'gloss' });
    on(b, 0.94, 0.06, d * 0.84, -0.5, 2.925, tint(c, 0.08), { r: 0.02, finish: 'gloss' });
    const z = d * 0.41;
    b.cyl(0.24, 0.24, 0.05, { x: -0.5, y: 2.42, z: z + 0.02, rx: PI / 2, color: '#fffaf0', seg: 24 });
    b.torus(0.25, 0.03, { x: -0.5, y: 2.42, z: z + 0.03, color: GOLD, finish: 'metal', seg: 24 });
    b.box(0.03, 0.2, 0.02, { x: -0.44, y: 2.47, z: z + 0.055, rz: -0.6, color: RED, r: 0 });
    for (let i = 0; i < 3; i++) b.cyl(0.07, 0.07, 0.05, { x: -0.74 + i * 0.24, y: 1.92, z: z + 0.02, rx: PI / 2, color: ['#ffd23a', RED, '#7fd88a'][i], finish: 'gloss', seg: 12 });
    on(b, 0.62, 0.42, 0.03, -0.5, 0.62, tint(c, 0.12), { z: z + 0.005, r: 0.03, finish: 'gloss' });
    icon(b, heartShape(0.28), -0.5, 0.83, z + 0.03, RED);
    // the arm reaches over the cup, the tray above carries more cups
    b.capsule(0.09, 0.42, { x: 0.2, y: 0.78, z: 0.2, rz: PI / 2, color: INK, finish: 'gloss' });
    b.cyl(0.16, 0.12, 0.14, { x: 0.42, y: 0.72, z: 0.2, color: STEEL, finish: 'metal', seg: 16 });
    b.capsule(0.018, 0.14, { x: 0.42, y: 0.6, z: 0.2, color: '#6b3a20', finish: 'gloss' });
    mug(b, 0.42, 0.22, 0.42, W, 0.2);
    on(b, 0.94, 0.09, d * 0.84, 0.5, 0.9, STEEL, { r: 0.03, finish: 'metal' });
    on(b, 0.07, 0.7, d * 0.7, 0.9, 0.21, STEEL, { r: 0.02, finish: 'metal' });
  },

  /* ================= bathroom ================= */
  soap(b, c, d) {
    on(b, 0.92, 0.975, d * 0.92, 0, 0, W, { r: 0.05, finish: 'satin' });
    on(b, 0.93, 0.5, d * 0.93, 0, 0.24, c, { r: 0.03, finish: 'satin' });
    const z = d * 0.465;
    b.shape(roundRectShape(0.58, 0.36, 0.16), 0.03, { y: 0.49, z: z + 0.01, color: W, bevel: 0.01 });
    for (const [x, y, r] of [
      [-0.12, 0.5, 0.09],
      [0.06, 0.46, 0.11],
      [0.02, 0.6, 0.05],
    ])
      b.sphere(r, { x, y, z: z + 0.03, sz: 0.3, color: tint(c, 0.02), finish: 'gloss', seg: 10 });
  },
  cream(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.4, 0],
        [0.43, 0.05],
        [0.43, 0.52],
        [0, 0.52],
      ],
      { color: W, top: '#f4f8ff', finish: 'gloss', seg: 26 },
    );
    b.lathe(
      [
        [0.436, 0.14],
        [0.436, 0.38],
      ],
      { color: c, finish: 'gloss', seg: 26 },
    );
    b.cyl(0.445, 0.445, 0.44, { y: 0.755, color: tint(c, 0.03), top: tint(c, 0.12), finish: 'satin', seg: 28 });
    b.cyl(0.449, 0.449, 0.04, { y: 0.57, color: GOLD, finish: 'metal', seg: 28 });
    icon(b, leafShape(0.24), 0, 0.26, 0.44, W, { rz: 0.5 });
  },
  duck(b, c) {
    const l = tint(c, 0.08);
    b.sphere(0.4, { y: 0.27, sx: 1.08, sy: 0.7, sz: 1, color: c, top: l, finish: 'gloss', seg: 20 });
    b.cone(0.16, 0.3, { x: 0.35, y: 0.44, rz: -0.9, color: c, finish: 'gloss', seg: 12 });
    b.sphere(0.27, { x: -0.1, y: 0.7, z: 0.05, color: c, top: l, finish: 'gloss', seg: 18 });
    b.sphere(0.13, { x: -0.3, y: 0.67, z: 0.2, sx: 1.1, sy: 0.5, color: '#ff8a2e', finish: 'gloss', seg: 12 });
    b.sphere(0.04, { x: -0.16, y: 0.78, z: 0.29, color: INK, finish: 'gloss', seg: 8 });
    b.sphere(0.04, { x: -0.32, y: 0.78, z: 0.13, color: INK, finish: 'gloss', seg: 8 });
    b.sphere(0.19, { x: 0.08, y: 0.32, z: 0.33, sx: 1.2, sy: 0.7, sz: 0.4, rz: -0.25, color: l, finish: 'gloss', seg: 12 });
  },
  sponge(b, c, d) {
    on(b, 0.9, 0.7, d * 0.9, 0, 0, c, { r: 0.1, seg: 3, finish: 'fabric' });
    on(b, 0.92, 0.28, d * 0.92, 0, 0.695, tint(c, -0.2), { r: 0.05, finish: 'fabric' });
    for (let i = 0; i < 14; i++) b.sphere(0.03 + (i % 3) * 0.014, { x: -0.36 + ((i * 0.618) % 1) * 0.72, y: 0.1 + ((i * 0.414) % 1) * 0.52, z: d * 0.45, sz: 0.3, color: tint(c, -0.13), seg: 7 });
  },
  perfume(b, c, _d, v) {
    if (v % 2) b.sphere(0.36, { y: 0.35, sy: 0.92, sz: 0.62, color: c, top: tint(c, 0.12), finish: 'gloss', seg: 20 });
    else on(b, 0.68, 0.6, 0.4, 0, 0.02, c, { r: 0.1, seg: 3, finish: 'gloss', top: tint(c, 0.14) });
    on(b, 0.76, 0.05, 0.46, 0, 0, '#f4fbff', { r: 0.02, finish: 'gloss' });
    b.cyl(0.1, 0.1, 0.09, { y: 0.68, color: GOLD, finish: 'metal', seg: 14 });
    if (v % 2) b.sphere(0.12, { y: 0.83, color: '#f8f4ff', finish: 'gloss', seg: 12 });
    else on(b, 0.24, 0.22, 0.24, 0, 0.72, GOLD, { r: 0.03, finish: 'metal' });
    b.shape(roundRectShape(0.34, 0.2, 0.04), 0.02, { y: 0.32, z: v % 2 ? 0.225 : 0.21, color: '#fffaf0', bevel: 0.006 });
    icon(b, heartShape(0.11), 0, 0.32, v % 2 ? 0.245 : 0.23, RED, { d: 0.012 });
    // a tassel with a little ball
    b.tube([v3(0.08, 0.68, 0.06), v3(0.3, 0.66, 0.16), v3(0.38, 0.46, 0.2)], 0.016, { color: GOLD, seg: 8 });
    b.sphere(0.06, { x: 0.38, y: 0.4, z: 0.2, color: PINK, finish: 'fabric', seg: 9 });
  },
  cotton(b, c) {
    for (let i = 0; i < 16; i++)
      b.sphere(0.13, { x: Math.sin(i * 2.4) * 0.27, y: 0.13 + Math.floor(i / 5) * 0.18, z: Math.cos(i * 2.4) * 0.27, color: ['#ffffff', '#ffe0ea', '#e0f0ff'][i % 3], finish: 'fabric', seg: 9 });
    b.lathe(
      [
        [0, 0],
        [0.42, 0],
        [0.43, 0.04],
        [0.43, 0.76],
      ],
      { color: '#eef9ff', finish: 'glass', seg: 26 },
    );
    b.cyl(0.45, 0.45, 0.2, { y: 0.885, color: c, top: tint(c, 0.08), finish: 'gloss', seg: 28 });
    b.cyl(0.452, 0.452, 0.04, { y: 0.8, color: W, finish: 'gloss', seg: 28 });
  },
  shampoo(b, c, _d, v) {
    b.lathe(
      [
        [0, 0],
        [0.37, 0],
        [0.4, 0.06],
        [0.4, 1.02],
        [0.3, 1.28],
        [0, 1.28],
      ],
      { sz: 0.78, color: c, top: tint(c, 0.12), finish: 'gloss', seg: 24 },
    );
    b.cyl(0.24, 0.26, 0.34, { y: 1.45, sz: 0.86, color: W, finish: 'gloss', seg: 20 });
    b.cyl(0.26, 0.26, 0.05, { y: 1.65, sz: 0.86, color: tint(c, -0.08), finish: 'gloss', seg: 20 });
    b.shape(roundRectShape(0.52, 0.7, 0.14), 0.02, { y: 0.56, z: 0.31, color: W, bevel: 0.01 });
    const s = [disc(0.12), heartShape(0.28), leafShape(0.34), starShape(0.15, 0.07)][v];
    icon(b, s, 0, 0.66, 0.335, c);
    for (let i = 0; i < 2; i++) b.box(0.3 - i * 0.1, 0.045, 0.015, { y: 0.4 - i * 0.1, z: 0.335, color: tint(c, -0.05), r: 0 });
  },
  lotion(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.38, 0],
        [0.41, 0.06],
        [0.41, 0.98],
        [0.34, 1.1],
        [0, 1.1],
      ],
      { color: tint(c, 0.02), top: tint(c, 0.1), finish: 'satin', seg: 26 },
    );
    b.cyl(0.17, 0.17, 0.14, { y: 1.17, color: GOLD, finish: 'metal', seg: 18 });
    b.cyl(0.055, 0.055, 0.32, { y: 1.38, color: W, finish: 'satin', seg: 10 });
    b.cyl(0.17, 0.2, 0.12, { y: 1.58, color: W, finish: 'gloss', seg: 18 });
    b.capsule(0.055, 0.24, { x: -0.2, y: 1.58, rz: PI / 2 + 0.12, color: W, finish: 'gloss' });
    b.lathe(
      [
        [0.416, 0.28],
        [0.416, 0.76],
      ],
      { color: '#fffaf0', seg: 26 },
    );
    for (const [x, r] of [
      [-0.08, 0.5],
      [0.08, -0.5],
    ])
      icon(b, leafShape(0.3), x, 0.53, 0.42, LEAF, { rz: r });
  },
  toothbrushes(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.32, 0],
        [0.36, 0.05],
        [0.36, 0.8],
        [0.31, 0.8],
        [0.3, 0.7],
        [0, 0.7],
      ],
      { color: c, top: tint(c, 0.08), finish: 'gloss', seg: 24 },
    );
    b.lathe(
      [
        [0.364, 0.3],
        [0.364, 0.42],
      ],
      { color: W, finish: 'gloss', seg: 24 },
    );
    const brush = (x: number, z: number, r: number, k: string) =>
      b.within(1, [x, 0.6, z], (q) => {
        q.capsule(0.045, 0.86, { x: -Math.sin(r) * 0.4, y: 0.4, rz: r, color: k, finish: 'gloss' });
        q.box(0.13, 0.3, 0.1, { x: -Math.sin(r) * 1.0, y: Math.cos(r) * 1.0, rz: r, color: W, r: 0.03 });
        q.box(0.12, 0.26, 0.07, { x: -Math.sin(r) * 1.0, y: Math.cos(r) * 1.0, z: 0.08, rz: r, color: tint(k, 0.18), r: 0.01 });
      });
    brush(-0.1, 0.05, 0.2, RED);
    brush(0.12, 0.08, -0.16, '#4fa8e0');
    // a tube of toothpaste leaning in between
    b.box(0.26, 0.66, 0.14, { x: 0.01, y: 1.0, z: -0.12, color: W, r: 0.05, finish: 'gloss' });
    b.box(0.27, 0.16, 0.15, { x: 0.01, y: 1.04, z: -0.12, color: '#5fc0b0', r: 0.03, finish: 'gloss' });
    b.cyl(0.09, 0.09, 0.14, { x: 0.01, y: 1.4, z: -0.12, color: '#5fc0b0', finish: 'gloss', seg: 12 });
  },
  hairspray(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.34, 0],
        [0.37, 0.04],
        [0.37, 1.4],
        [0.3, 1.52],
        [0, 1.52],
      ],
      { color: c, top: tint(c, 0.1), finish: 'gloss', seg: 26 },
    );
    b.cyl(0.37, 0.37, 0.05, { y: 0.03, color: STEEL, finish: 'metal', seg: 26 });
    b.cyl(0.36, 0.36, 0.44, { y: 1.765, color: W, top: '#f4f6ff', finish: 'gloss', seg: 26 });
    b.cyl(0.37, 0.37, 0.04, { y: 1.54, color: GOLD, finish: 'metal', seg: 26 });
    b.lathe(
      [
        [0.376, 0.34],
        [0.376, 0.56],
      ],
      { color: tint(c, 0.2), finish: 'gloss', seg: 26 },
    );
    b.shape(starShape(0.2, 0.09), 0.03, { y: 1.0, z: 0.37, color: '#fff3c0', bevel: 0.012, finish: 'gloss' });
    for (const [x, y] of [
      [-0.16, 0.78],
      [0.17, 1.2],
      [0.16, 0.76],
    ])
      b.sphere(0.035, { x, y, z: 0.34, color: W, seg: 6 });
  },
  bubbleBath(b, c) {
    b.lathe(
      [
        [0, 0],
        [0.38, 0],
        [0.42, 0.08],
        [0.43, 1.3],
        [0.34, 1.75],
        [0.18, 1.98],
        [0.17, 2.24],
        [0, 2.24],
      ],
      { color: c, top: tint(c, 0.16), finish: 'gloss', seg: 26 },
    );
    b.cyl(0.24, 0.22, 0.34, { y: 2.38, color: W, finish: 'gloss', seg: 20 });
    b.sphere(0.24, { y: 2.55, sy: 0.6, theta: [0, PI / 2], color: W, finish: 'gloss', seg: 18 });
    b.lathe(
      [
        [0.438, 0.34],
        [0.44, 1.16],
      ],
      { color: '#fffaf4', seg: 26 },
    );
    // bubbles on the label
    for (const [x, y, r] of [
      [-0.12, 0.62, 0.13],
      [0.1, 0.78, 0.1],
      [0.02, 0.96, 0.07],
      [0.16, 0.54, 0.07],
      [-0.18, 0.88, 0.06],
    ]) {
      b.sphere(r, { x, y, z: 0.42, sz: 0.3, color: tint(c, 0.06), finish: 'gloss', seg: 12 });
      b.sphere(r * 0.25, { x: x - r * 0.3, y: y + r * 0.35, z: 0.42 + r * 0.3, color: W, seg: 6 });
    }
  },
  towel(b, c, d) {
    fold(b, 1.86, 0.495, d * 0.92, 0, 0, c, tint(c, 0.16));
    fold(b, 1.86, 0.49, d * 0.92, 0, 0.495, tint(c, 0.06), tint(c, 0.2));
    icon(b, heartShape(0.24), 0.0, 0.75, d * 0.465, W, { d: 0.02 });
  },
  washbag(b, c, d, v) {
    b.box(1.74, 0.72, d * 0.66, { y: 0.37, color: c, top: tint(c, 0.06), r: 0.2, seg: 4, finish: 'fabric' });
    on(b, 1.6, 0.05, 0.1, 0, 0.7, GOLD, { r: 0.02, finish: 'metal' });
    b.box(0.09, 0.2, 0.05, { x: 0.68, y: 0.66, z: 0.12, rz: 0.4, color: GOLD, r: 0.02, finish: 'metal' });
    b.torus(0.16, 0.035, { x: -0.84, y: 0.6, ry: 0.4, color: tint(c, -0.12), finish: 'fabric', seg: 14 });
    for (let i = 0; i < 8; i++) {
      const p: [number, number] = [-0.66 + i * 0.19, i % 2 ? 0.26 : 0.48];
      if (v === 0) icon(b, heartShape(0.13), p[0], p[1], d * 0.33, W, { d: 0.015 });
      else b.sphere(0.055, { x: p[0], y: p[1], z: d * 0.33, sz: 0.3, color: v === 1 ? W : '#ffe08a', seg: 8 });
    }
  },
  tissues(b, c, d) {
    on(b, 1.84, 0.62, d * 0.88, 0, 0, c, { r: 0.05, finish: 'satin' });
    for (let i = 0; i < 6; i++) icon(b, leafShape(0.2), -0.72 + i * 0.29, 0.31, d * 0.445, i % 2 ? W : tint(c, 0.16), { rz: i % 2 ? 0.5 : -0.5, d: 0.012 });
    b.shape(roundRectShape(1.0, 0.36, 0.16), 0.02, { y: 0.63, rx: PI / 2, color: tint(c, -0.2), bevel: 0.005 });
    for (const [x, r, h] of [
      [-0.18, 0.35, 0.3],
      [0.04, -0.1, 0.36],
      [0.2, -0.45, 0.28],
    ])
      b.cone(0.2, h, { x, y: 0.6 + h * 0.4, rx: PI, rz: r, sz: 0.45, color: W, finish: 'fabric', seg: 9 });
  },
  bathMat(b, c, d) {
    // a rolled-up mat with a strap, flat on top like a real thick roll
    on(b, 2.86, 0.97, d * 0.9, 0, 0, c, { r: 0.36, seg: 5, finish: 'fabric' });
    on(b, 2.7, 0.06, d * 0.6, 0, 0.925, tint(c, 0.08), { r: 0.02, finish: 'fabric' });
    for (const s of [-1, 1]) {
      on(b, 0.16, 0.985, d * 0.92, s * 0.85, 0, '#fffaf0', { r: 0.34, seg: 5, finish: 'fabric' });
      on(b, 0.05, 0.9, d * 0.905, s * 1.25, 0.04, tint(c, 0.2), { r: 0.33, seg: 5, finish: 'fabric' });
    }
    for (let i = 0; i < 9; i++) b.sphere(0.06, { x: -0.6 + i * 0.15, y: 0.36 + (i % 3) * 0.14, z: d * 0.45, sz: 0.4, color: tint(c, 0.12), finish: 'fabric', seg: 7 });
  },
  scales(b, c, d) {
    on(b, 2.8, 0.16, d * 0.84, 0, 0, INK, { r: 0.05 });
    on(b, 2.9, 0.78, d * 0.9, 0, 0.14, c, { r: 0.16, seg: 4, finish: 'gloss' });
    on(b, 2.7, 0.07, d * 0.82, 0, 0.91, '#f4fbff', { r: 0.03, finish: 'gloss' });
    const z = d * 0.45;
    b.shape(roundRectShape(1.1, 0.46, 0.18), 0.04, { y: 0.53, z, color: '#fffaf0', bevel: 0.012 });
    for (let i = -4; i < 5; i++) b.box(0.025, i % 2 ? 0.08 : 0.14, 0.02, { x: i * 0.11, y: 0.62, z: z + 0.03, color: INK, r: 0 });
    b.box(0.035, 0.28, 0.02, { x: 0.12, y: 0.5, z: z + 0.045, rz: -0.12, color: RED, r: 0 });
    for (const s of [-1, 1]) pawIcon(b, s * 1.0, 0.52, z + 0.005, 0.7, W);
  },
  toiletRolls(b, c) {
    for (const x of [-0.48, 0.48])
      for (const y of [0, 0.985]) {
        b.cyl(0.46, 0.46, 0.93, { x, y: y + 0.485, color: W, finish: 'fabric', seg: 26 });
        b.cyl(0.17, 0.17, 0.96, { x, y: y + 0.49, color: '#d9b68a', seg: 14 });
        for (const q of [0.3, 0.62])
          b.lathe(
            [
              [0.463, y + q],
              [0.463, y + q + 0.02],
            ],
            { x, color: '#d5e2f5', seg: 26 },
          );
        for (let i = 0; i < 3; i++) icon(b, heartShape(0.12), x + (i - 1) * 0.2, y + 0.46 + (i % 2) * 0.16, 0.47 - Math.abs(i - 1) * 0.05, c, { d: 0.01 });
      }
    b.box(1.9, 0.18, 1.0, { y: 0.98, color: tint(c, 0.02), r: 0.03, finish: 'glass' });
  },
  towelStack(b, c, d, v) {
    const ks = [c, W, tint(c, 0.12), ['#ffe0b0', '#c8e4f0', '#ffd0dc'][v], c];
    ks.forEach((k, i) => fold(b, 1.88, 0.394, d * (0.94 - (i % 2) * 0.03), 0, i * 0.3945, k, i === 1 ? c : W));
    on(b, 0.2, 1.975, d * 0.97, 0, 0, '#fff3cf', { r: 0.03, finish: 'satin' });
    icon(b, heartShape(0.34), 0, 0.99, d * 0.49, RED);
  },
  mirror(b, c) {
    b.cyl(0.46, 0.54, 0.12, { y: 0.06, color: c, finish: c === '#f0c04a' ? 'metal' : 'gloss', seg: 26 });
    b.cyl(0.06, 0.08, 0.36, { y: 0.26, color: c, finish: c === '#f0c04a' ? 'metal' : 'gloss', seg: 12 });
    b.cyl(0.74, 0.74, 0.12, { y: 1.16, rx: PI / 2 - 0.1, color: c, finish: c === '#f0c04a' ? 'metal' : 'gloss', seg: 36 });
    b.cyl(0.62, 0.62, 0.13, { y: 1.16, z: 0.012, rx: PI / 2 - 0.1, color: '#cfeeff', top: '#f4fcff', finish: 'gloss', seg: 34 });
    for (const [x, w] of [
      [-0.2, 0.12],
      [0.04, 0.06],
    ])
      b.box(w, 0.72, 0.02, { x, y: 1.18, z: 0.085, rz: -0.6, rx: -0.1, color: W, r: 0.01, finish: 'glass' });
    for (let i = 0; i < 9; i++) b.sphere(0.065, { x: Math.sin((i - 4) * 0.42) * 0.68, y: 1.16 + Math.cos((i - 4) * 0.42) * 0.68, z: 0.1, color: '#fff4c0', finish: 'glow', seg: 9 });
  },
  laundry(b, c, d) {
    const h = 2.5;
    on(b, 1.72, h, d * 0.8, 0, 0, tint(c, -0.1), { r: 0.14, seg: 3, finish: 'satin' });
    const rows = 11;
    for (let r = 0; r < rows; r++)
      for (let i = 0; i < 7; i++)
        on(b, 0.255, h / rows - 0.02, 0.07, -0.78 + i * 0.26, (r * h) / rows + 0.01, (i + r) % 2 ? c : tint(c, -0.06), { z: d * 0.4 + ((i + r) % 2) * 0.035, r: 0.05, finish: 'satin' });
    // a shirt peeks out, a lid closes it
    b.box(0.6, 0.5, 0.06, { x: 0.35, y: 2.34, z: d * 0.42 + 0.04, rz: 0.12, color: '#8fc8e8', r: 0.03, finish: 'fabric' });
    on(b, 1.9, 0.44, d * 0.9, 0, 2.54, '#fffaf0', { r: 0.12, seg: 3, finish: 'fabric' });
    on(b, 1.8, 0.07, d * 0.84, 0, 2.92, W, { r: 0.03, finish: 'fabric' });
    icon(b, heartShape(0.3), 0, 2.74, d * 0.45, PINK);
  },
  towelStairs(b, c, d, v) {
    const e = v ? '#8fc8e8' : '#ffc8d4';
    fold(b, 2.88, 0.33, d * 0.94, 0, 0, c);
    fold(b, 2.86, 0.33, d * 0.92, 0, 0.33, W, c);
    fold(b, 2.88, 0.33, d * 0.94, 0, 0.66, e);
    fold(b, 1.88, 0.33, d * 0.92, -0.5, 0.99, W, e);
    fold(b, 1.86, 0.33, d * 0.9, -0.5, 1.32, c);
    fold(b, 1.88, 0.33, d * 0.92, -0.5, 1.65, e);
  },
  soapTower(b, c, d, v) {
    // two boxes below, one on the right
    const box = (x: number, y: number, k: string, s: number) => {
      on(b, 0.94, 0.985, d * 0.9, x, y, k, { r: 0.05, finish: 'satin' });
      on(b, 0.95, 0.36, d * 0.91, x, y + 0.32, W, { r: 0.02, finish: 'satin' });
      icon(b, [heartShape(0.24), leafShape(0.32), starShape(0.14, 0.065)][s], x, y + 0.5, d * 0.46, k);
    };
    box(-0.5, 0, c, 0);
    box(0.5, 0, v ? '#ffe08a' : '#a6dcc4', 1);
    box(0.5, 0.99, v ? '#c8b8f8' : '#ffd8a0', 2);
  },
  hairdryer(b, c, _d) {
    b.capsule(0.42, 0.5, { x: -0.1, y: 1.42, rz: PI / 2, color: c, top: tint(c, 0.12), finish: 'gloss' });
    b.cyl(0.3, 0.38, 0.42, { x: 0.7, y: 1.42, rz: -PI / 2, color: tint(c, -0.1), finish: 'gloss', seg: 24 });
    b.cyl(0.31, 0.31, 0.05, { x: 0.92, y: 1.42, rz: PI / 2, color: INK, seg: 24 });
    b.box(0.3, 0.98, 0.3, { x: -0.3, y: 0.62, rz: -0.12, color: tint(c, 0.03), r: 0.12, seg: 3, finish: 'gloss' });
    b.box(0.12, 0.26, 0.05, { x: -0.32, y: 0.76, z: 0.16, rz: -0.12, color: W, r: 0.03, finish: 'gloss' });
    // it rests on a round stand
    b.cyl(0.62, 0.68, 0.12, { x: -0.22, y: 0.06, color: '#fff4dc', finish: 'gloss', seg: 28 });
    b.tube([v3(-0.3, 0.16, -0.1), v3(-0.75, 0.12, 0.1), v3(-0.55, 0.14, 0.42), v3(0.1, 0.14, 0.46)], 0.035, { color: INK, seg: 16 });
    for (let i = 0; i < 4; i++) b.box(0.03, 0.34 - Math.abs(i - 1.5) * 0.08, 0.03, { x: -0.52 + i * 0.09, y: 1.44, z: 0.42, color: tint(c, -0.2), r: 0.008 });
    b.sphere(0.09, { x: 0.12, y: 1.6, z: 0.36, sz: 0.4, color: W, seg: 10 });
  },
  spaSet(b, c, d) {
    // a tray with stones and a plant, a candle tower in the middle
    on(b, 2.92, 0.12, d * 0.84, 0, 0, c, { r: 0.04, finish: 'satin' });
    for (const s of [-1, 1]) {
      fold(b, 0.9, 0.42, d * 0.7, s, 0.12, s < 0 ? '#a6dcc8' : '#ffd0dc', W);
      fold(b, 0.88, 0.44, d * 0.66, s, 0.545, W, s < 0 ? '#a6dcc8' : '#ffd0dc');
    }
    on(b, 0.98, 0.86, d * 0.74, 0, 0.12, tint(c, -0.1), { r: 0.05, finish: 'satin' });
    for (const [x, r, k] of [
      [-0.18, 0.18, '#6b6478'],
      [0.16, 0.15, '#8f88a0'],
    ] as const)
      b.sphere(r, { x, y: 0.4, z: d * 0.38, sy: 0.6, sz: 0.5, color: k, finish: 'satin', seg: 12 });
    b.sphere(0.11, { x: -0.04, y: 0.58, z: d * 0.38, sy: 0.6, sz: 0.5, color: '#b8b0c4', finish: 'satin', seg: 10 });
    b.cyl(0.42, 0.42, 0.72, { y: 1.34, color: '#ffe9d0', top: '#fff6e6', finish: 'satin', seg: 26 });
    b.lathe(
      [
        [0.428, 1.08],
        [0.428, 1.28],
      ],
      { color: '#a6dcc8', seg: 26 },
    );
    b.cyl(0.46, 0.46, 0.285, { y: 1.8425, color: '#d9a870', top: '#e8bf8a', finish: 'satin', seg: 26 });
    icon(b, leafShape(0.3), 0, 1.5, 0.43, LEAF, { rz: 0.4 });
  },
};

export { frond, INK, STEEL };
