/**
 * Fridge Dreams — groceries that do not live in a fridge: cupboard, market,
 * bakery and picnic. Same rules as models.ts: one cell = 1 unit, standing on
 * y = 0, front towards +z, and whatever others may stand on is flat and
 * exactly as high as its cells.
 */
import * as THREE from 'three';
import { heartShape, roundRectShape, starShape } from '../../three/builder';
import { tint } from '../dreamrooms/items/kit';
import type { DryGoodId } from './goods';
import { BROWN, CREAM, GOLD, LEAF, LEAF_D, PINK, RED, W, disc, icon, leafShape, pawIcon, type B } from './parts';

export const DRY_COLORS: Record<DryGoodId, string[]> = {
  soup: ['#e8323f', '#ff9a2e', '#4fae5a'],
  spice: ['#e8522e', '#f2b01e', '#6fae3a', '#a8582e'],
  coffee: ['#7a3f2a', '#2f7f72'],
  peanut: ['#d99a4a'],
  onion: ['#d98a3a', '#a8428a'],
  lemon: ['#ffe03a', '#a5d63f'],
  muffin: ['#c98548', '#7a4a30', '#e8b45a'],
  pasta: ['#2f7fe0', '#e8433f', '#2fa06a'],
  flour: ['#4f8fe0', '#e0a03a'],
  oil: ['#a9b82e'],
  popcorn: ['#ee3f52', '#3f8ff0'],
  crisps: ['#ffb51f', '#e8353f', '#3fae5a', '#8a5af0'],
  flowers: ['#ff6f9f', '#ffc62e', '#b07aff', '#ff8a4a'],
  spaghetti: ['#2f6fd0', '#d83a4a'],
  bread: ['#d99648'],
  crackers: ['#ef5a4a', '#3fa88f'],
  rice: ['#4fa8d8', '#e86a8a'],
  biscuits: ['#c23a5a', '#3f6fc0', '#3f9a7a'],
  candy: ['#ff8fc0', '#8fd3ff', '#c8a8ff'],
  pie: ['#d8304a', '#5a4ad0'],
  cereal: ['#ffb52e', '#3fa7ff', '#ff6f9f'],
  cookieJar: ['#ff8fb8', '#6fc3e8'],
  potatoes: ['#d9b27a'],
  breadBasket: ['#c9925a'],
  canPyramid: ['#e8323f', '#2f9fd8'],
  jamTrio: ['#e8274b', '#ff8a1e'],
};

type Make = (b: B, c: string, d: number, v: number) => void;
const PI = Math.PI;

/** a food can with a paper label, base at (x, y) */
function can(b: B, x: number, y: number, c: string, z = 0) {
  b.cyl(0.435, 0.435, 0.95, { x, y: y + 0.485, z, color: '#e6ebf3', finish: 'metal', seg: 24 });
  b.cyl(0.447, 0.447, 0.035, { x, y: y + 0.955, z, color: '#f4f7fc', finish: 'metal', seg: 24 });
  b.cyl(0.447, 0.447, 0.035, { x, y: y + 0.02, z, color: '#cfd6e2', finish: 'metal', seg: 24 });
  b.cyl(0.445, 0.445, 0.7, { x, y: y + 0.485, z, color: c, top: tint(c, 0.06), finish: 'satin', seg: 24 });
  b.cyl(0.449, 0.449, 0.2, { x, y: y + 0.7, z, color: W, finish: 'satin', seg: 24 });
}
/** a jam jar with a cloth lid, base at (x, y) */
function jar(b: B, x: number, y: number, c: string, lid: string) {
  b.lathe([[0, y], [0.36, y], [0.41, y + 0.07], [0.41, y + 0.6], [0.33, y + 0.72], [0, y + 0.72]], { x, color: tint(c, -0.04), top: tint(c, 0.08), finish: 'gloss', seg: 20 });
  b.cyl(0.4, 0.4, 0.18, { x, y: y + 0.88, color: lid, finish: 'fabric', seg: 20 });
  b.cyl(0.44, 0.47, 0.08, { x, y: y + 0.76, color: tint(lid, 0.05), finish: 'fabric', seg: 20 });
  b.box(0.42, 0.28, 0.03, { x, y: y + 0.36, z: 0.4, color: CREAM, r: 0.04 });
  icon(b, heartShape(0.15), x, y + 0.36, 0.42, c);
}
const berryDots = (b: B, at: [number, number][], y: number, z: number, r: number, c: string) => at.forEach(([x, dy]) => b.sphere(r, { x, y: y + dy, z, sz: 0.5, color: c, top: tint(c, 0.1), finish: 'gloss', seg: 9 }));

export const DRY_MODELS: Record<DryGoodId, Make> = {
  /* --- one cell --- */
  soup(b, c, _d, v) {
    can(b, 0, 0, c);
    // a steaming bowl on the label
    b.sphere(0.2, { y: 0.4, z: 0.4, sy: 0.85, sz: 0.3, theta: [PI / 2, PI / 2], color: CREAM, finish: 'gloss', seg: 14 });
    b.sphere(0.19, { y: 0.4, z: 0.41, sy: 0.22, sz: 0.3, color: ['#ff6a3a', '#ffcf4a', '#8fd15a'][v], finish: 'gloss', seg: 12 });
    b.box(0.34, 0.05, 0.02, { y: 0.7, z: 0.452, color: c, r: 0 });
  },
  spice(b, c) {
    b.lathe([[0, 0], [0.3, 0], [0.33, 0.04], [0.33, 0.62], [0.27, 0.7], [0, 0.7]], { color: tint(c, -0.03), top: tint(c, 0.1), finish: 'gloss', seg: 18 });
    b.cyl(0.33, 0.33, 0.26, { y: 0.85, color: '#3a2f3f', finish: 'satin', seg: 18 });
    b.cyl(0.335, 0.335, 0.05, { y: 0.74, color: GOLD, finish: 'metal', seg: 18 });
    b.lathe([[0.336, 0.16], [0.336, 0.5]], { color: CREAM, seg: 18 });
    icon(b, leafShape(0.24), 0, 0.33, 0.34, c, { rz: 0.5 });
  },
  coffee(b, c, _d, v) {
    b.cyl(0.43, 0.43, 0.84, { y: 0.42, color: c, top: tint(c, 0.07), finish: 'satin', seg: 24 });
    b.cyl(0.445, 0.445, 0.14, { y: 0.905, color: GOLD, finish: 'metal', seg: 24 });
    b.lathe([[0.434, 0.18], [0.434, 0.64]], { color: CREAM, seg: 24 });
    for (const [x, r] of [[-0.09, 0.4], [0.1, -0.3]]) {
      b.sphere(0.12, { x, y: 0.42 + x * 0.3, z: 0.43, sx: 0.72, sy: 1.1, sz: 0.4, rz: r, color: v ? '#6b3f22' : c, finish: 'gloss', seg: 10 });
      b.box(0.022, 0.2, 0.02, { x, y: 0.42 + x * 0.3, z: 0.475, rz: r, color: '#d8b088', r: 0.006 });
    }
  },
  peanut(b, c) {
    b.lathe([[0, 0], [0.38, 0], [0.42, 0.06], [0.42, 0.62], [0.36, 0.74], [0, 0.74]], { color: tint(c, -0.05), top: tint(c, 0.08), finish: 'gloss', seg: 22 });
    b.cyl(0.4, 0.4, 0.24, { y: 0.86, color: RED, finish: 'satin', seg: 22 });
    b.lathe([[0.426, 0.16], [0.426, 0.56]], { color: '#fff2c4', seg: 22 });
    for (const [x, y] of [[-0.06, 0.41], [0.06, 0.3]]) b.sphere(0.085, { x, y, z: 0.42, sz: 0.4, color: '#c9863a', top: '#e5aa5c', finish: 'satin', seg: 10 });
  },
  onion(b, c) {
    b.sphere(0.42, { y: 0.4, sy: 0.92, color: tint(c, -0.06), top: tint(c, 0.08), finish: 'gloss', seg: 20 });
    for (let i = 0; i < 9; i++) b.torus(0.4, 0.008, { y: 0.4, ry: (i * PI) / 9, sy: 0.93, color: tint(c, -0.16), seg: 22 });
    b.cone(0.13, 0.28, { y: 0.85, color: tint(c, 0.16), seg: 9 });
    for (let i = 0; i < 5; i++) b.capsule(0.012, 0.09, { x: (i - 2) * 0.03, y: 0.99, rz: -(i - 2) * 0.35, color: '#f0dcae' });
    b.sphere(0.07, { x: -0.17, y: 0.56, z: 0.34, sz: 0.3, color: W, seg: 8 });
  },
  lemon(b, c) {
    b.sphere(0.4, { y: 0.4, sx: 1.06, sy: 0.96, color: tint(c, -0.05), top: tint(c, 0.05), finish: 'satin', seg: 20 });
    for (const s of [-1, 1]) b.sphere(0.13, { x: s * 0.4, y: 0.4, sx: 0.9, color: c, finish: 'satin', seg: 10 });
    b.shape(leafShape(0.32), 0.03, { x: -0.16, y: 0.82, rz: 1.2, color: LEAF, bevel: 0.01 });
    b.cyl(0.03, 0.03, 0.07, { x: -0.02, y: 0.8, color: LEAF_D, seg: 6 });
    b.sphere(0.06, { x: -0.16, y: 0.58, z: 0.33, sz: 0.3, color: W, seg: 8 });
  },
  muffin(b, c, _d, v) {
    b.lathe([[0, 0], [0.28, 0], [0.38, 0.42], [0, 0.42]], { color: v === 1 ? '#fff1d8' : '#a8623a', top: v === 1 ? CREAM : '#c67f4e', seg: 14 });
    for (let i = 0; i < 12; i++) b.box(0.025, 0.4, 0.03, { x: Math.sin(i * 0.5236) * 0.34, y: 0.21, z: Math.cos(i * 0.5236) * 0.34, rx: Math.cos(i * 0.5236) * 0.24, rz: -Math.sin(i * 0.5236) * 0.24, color: v === 1 ? '#e8cfa8' : '#8a4c2a', r: 0 });
    b.sphere(0.43, { y: 0.52, sy: 0.72, color: tint(c, -0.05), top: tint(c, 0.1), finish: 'satin', seg: 18 });
    const dots: [number, number, number][] = [[-0.2, 0.68, 0.24], [0.14, 0.74, 0.22], [0.02, 0.62, 0.38], [0.28, 0.58, 0.22], [-0.05, 0.82, 0.06], [-0.3, 0.6, 0.06]];
    for (const [x, y, z] of dots) b.sphere(0.055, { x, y, z, color: v === 0 ? '#4a4ac0' : v === 1 ? '#3a2018' : '#ff8a2e', finish: 'gloss', seg: 8 });
  },

  /* --- standing tall --- */
  pasta(b, c, d) {
    b.box(0.92, 1.97, d * 0.94, { y: 0.985, color: c, top: tint(c, 0.06), r: 0.035, finish: 'satin' });
    // a window in the shape of an oval, full of bow ties
    b.shape(roundRectShape(0.62, 0.86, 0.28), 0.03, { y: 0.72, z: d * 0.465, color: '#fff3c8', bevel: 0.012 });
    for (const [x, y, r] of [[-0.12, 0.52, 0.3], [0.12, 0.66, -0.4], [-0.1, 0.82, 0.1], [0.13, 0.96, 0.6]]) {
      for (const s of [-1, 1]) b.cone(0.085, 0.13, { x: x + Math.cos(r) * s * 0.055, y: y + Math.sin(r) * s * 0.055, z: d * 0.49, rz: r + (s * PI) / 2, sz: 0.3, color: '#f7cf5c', seg: 8 });
      b.sphere(0.032, { x, y, z: d * 0.5, color: '#e8b43a', seg: 7 });
    }
    b.box(0.66, 0.26, 0.03, { y: 1.55, z: d * 0.47, color: W, r: 0.06 });
    b.box(0.44, 0.07, 0.02, { y: 1.55, z: d * 0.49, color: c, r: 0 });
    b.box(0.93, 0.09, d * 0.945, { y: 1.86, color: GOLD, r: 0.02 });
  },
  flour(b, c, d) {
    b.box(0.92, 1.72, d * 0.84, { y: 0.86, color: '#fbf4e6', r: 0.1, seg: 3 });
    b.box(0.9, 0.26, d * 0.8, { y: 1.86, color: '#f2e6cf', r: 0.03 });
    b.box(0.93, 0.05, d * 0.85, { y: 1.72, color: '#e6d5b4', r: 0.02 });
    b.box(0.93, 0.3, d * 0.85, { y: 0.24, color: c, r: 0.08, finish: 'satin' });
    icon(b, disc(0.29), 0, 0.98, d * 0.42, c);
    // an ear of wheat
    b.box(0.03, 0.42, 0.03, { y: 0.94, z: d * 0.445, color: '#ffe39a', r: 0.01 });
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.sphere(0.052, { x: s * 0.06, y: 0.94 + i * 0.075, z: d * 0.45, sy: 1.5, sz: 0.4, rz: -s * 0.6, color: '#ffe39a', seg: 7 });
  },
  oil(b, c) {
    b.lathe([[0, 0], [0.34, 0], [0.37, 0.05], [0.37, 0.96], [0.3, 1.2], [0.13, 1.42], [0.12, 1.72], [0, 1.72]], { color: tint(c, -0.1), top: tint(c, 0.12), finish: 'gloss', seg: 20 });
    b.cyl(0.14, 0.14, 0.2, { y: 1.82, color: '#3f5a2a', finish: 'satin', seg: 14 });
    b.lathe([[0.376, 0.26], [0.376, 0.8]], { color: CREAM, seg: 20 });
    for (const [x, y] of [[-0.09, 0.5], [0.09, 0.44]]) b.sphere(0.08, { x, y, z: 0.37, sy: 1.3, sz: 0.4, color: '#6f8a2a', finish: 'gloss', seg: 9 });
    icon(b, leafShape(0.24), 0.03, 0.66, 0.38, LEAF_D, { rz: -0.8 });
  },
  popcorn(b, c, d) {
    // a striped tub
    for (let i = 0; i < 6; i++) b.box(0.152, 1.2, d * 0.8, { x: -0.38 + i * 0.152, y: 0.6, color: i % 2 ? W : c, r: 0.012, finish: 'satin' });
    b.box(0.94, 0.08, d * 0.86, { y: 1.2, color: W, r: 0.03 });
    b.shape(roundRectShape(0.6, 0.34, 0.15), 0.03, { y: 0.62, z: d * 0.41, color: W, bevel: 0.012 });
    icon(b, starShape(0.12, 0.055), 0, 0.62, d * 0.43, c);
    const at: [number, number, number][] = [[-0.3, 1.32, 0.2], [0, 1.34, 0.26], [0.3, 1.32, 0.2], [-0.16, 1.5, 0.12], [0.16, 1.5, 0.12], [0, 1.68, 0.04], [-0.3, 1.36, -0.14], [0.3, 1.36, -0.14], [0, 1.5, -0.12]];
    at.forEach(([x, y, z], i) => {
      b.sphere(0.16, { x, y, z, color: '#ffe9ae', top: '#fffbe8', seg: 9 });
      b.sphere(0.1, { x: x + 0.09, y: y + 0.07, z: z + 0.05, color: '#fff3cc', seg: 7 });
      b.sphere(0.09, { x: x - 0.09, y: y + 0.06, z: z + (i % 2) * 0.07, color: '#ffdf8a', seg: 7 });
    });
  },
  crisps(b, c, d) {
    b.box(0.86, 1.56, d * 0.56, { y: 0.93, color: c, top: tint(c, 0.08), r: 0.19, seg: 4, finish: 'gloss' });
    for (const y of [0.1, 1.76]) {
      b.box(0.88, 0.2, 0.1, { y, color: tint(c, -0.08), r: 0.02, finish: 'gloss' });
      for (let i = 0; i < 6; i++) b.box(0.03, 0.18, 0.11, { x: -0.36 + i * 0.144, y, color: tint(c, 0.16), r: 0 });
    }
    b.shape(roundRectShape(0.7, 0.3, 0.14), 0.03, { y: 1.28, z: d * 0.27, color: W, bevel: 0.012 });
    b.box(0.46, 0.09, 0.02, { y: 1.28, z: d * 0.3, color: c, r: 0.02 });
    for (const [x, y, r] of [[-0.14, 0.66, 0.4], [0.13, 0.78, -0.5], [0.06, 0.5, 0.1]]) b.sphere(0.19, { x, y, z: d * 0.27, sy: 0.72, sz: 0.24, rz: r, color: '#f2b83f', top: '#ffdc7a', finish: 'satin', seg: 12 });
  },
  flowers(b, c) {
    // a zinc bucket with a bunch in paper
    b.lathe([[0, 0], [0.27, 0], [0.35, 0.62], [0, 0.62]], { color: '#c3cede', top: '#e6edf6', finish: 'metal', seg: 18 });
    b.torus(0.35, 0.03, { y: 0.62, rx: PI / 2, color: '#f0f5fb', finish: 'metal', seg: 18 });
    b.cone(0.44, 0.7, { y: 0.92, rx: PI, color: '#ffeedd', seg: 9 });
    const at: [number, number, number][] = [[-0.26, 1.24, 0.14], [0.02, 1.2, 0.3], [0.27, 1.26, 0.14], [-0.14, 1.5, 0.06], [0.16, 1.52, 0.04], [0, 1.72, -0.04], [-0.28, 1.4, -0.16], [0.29, 1.42, -0.16]];
    at.forEach(([x, y, z], i) => {
      const col = i % 3 === 1 ? W : i % 3 === 2 ? tint(c, 0.18) : c;
      b.cyl(0.02, 0.02, 0.5, { x: x * 0.8, y: y - 0.26, z: z * 0.8, color: LEAF, seg: 5 });
      for (let k = 0; k < 5; k++) b.sphere(0.085, { x: x + Math.sin(k * 1.257) * 0.1, y: y + Math.cos(k * 1.257) * 0.1, z: z + 0.05, sz: 0.5, color: col, top: tint(col, 0.06), finish: 'satin', seg: 8 });
      b.sphere(0.055, { x, y, z: z + 0.1, color: col === W ? '#ffc62e' : '#fff2b0', seg: 8 });
    });
    for (const [x, y, r] of [[-0.36, 1.05, 0.9], [0.36, 1.08, -0.9], [0.12, 1.02, -0.2]]) b.shape(leafShape(0.42), 0.025, { x, y, z: 0.2, rz: r, color: LEAF, bevel: 0.008 });
  },
  spaghetti(b, c, d) {
    b.box(0.9, 2.97, d * 0.82, { y: 1.485, color: c, r: 0.04, finish: 'satin' });
    b.shape(roundRectShape(0.54, 1.7, 0.2), 0.03, { y: 1.12, z: d * 0.405, color: '#f7d36a', bevel: 0.012 });
    for (let i = 0; i < 7; i++) b.box(0.045, 1.56, 0.03, { x: -0.2 + i * 0.067, y: 1.12, z: d * 0.425, color: i % 2 ? '#ffe79a' : '#eebf4a', r: 0.01 });
    b.box(0.7, 0.36, 0.03, { y: 2.36, z: d * 0.41, color: W, r: 0.08 });
    b.box(0.46, 0.08, 0.02, { y: 2.41, z: d * 0.43, color: c, r: 0 });
    b.box(0.3, 0.06, 0.02, { y: 2.27, z: d * 0.43, color: GOLD, r: 0 });
    b.box(0.91, 0.1, d * 0.825, { y: 2.76, color: W, r: 0.02 });
  },

  /* --- wide and low --- */
  bread(b, c) {
    b.capsule(0.4, 1.02, { y: 0.42, rz: PI / 2, sz: 1.12, color: tint(c, -0.08), top: tint(c, 0.1), finish: 'satin' });
    b.box(1.5, 0.3, 0.84, { y: 0.16, color: tint(c, -0.06), r: 0.12, seg: 3 });
    for (const x of [-0.5, -0.02, 0.46]) b.box(0.1, 0.05, 0.62, { x, y: 0.79, rz: 0.1, ry: 0.5, color: '#fbe0ac', r: 0.02 });
    // the cut end
    b.sphere(0.35, { x: 0.86, y: 0.42, sx: 0.16, sy: 1, sz: 1.1, color: '#fff0cf', seg: 14 });
  },
  crackers(b, c, d) {
    b.box(1.9, 0.975, d * 0.95, { y: 0.487, color: c, top: tint(c, 0.05), r: 0.04, finish: 'satin' });
    b.box(1.91, 0.12, d * 0.955, { y: 0.86, color: W, r: 0.02 });
    for (const [x, y, rz] of [[-0.52, 0.42, 0.2], [-0.1, 0.34, -0.15], [0.34, 0.44, 0.1]]) {
      b.box(0.36, 0.36, 0.05, { x, y, z: d * 0.49, rz, color: '#f2c878', top: '#ffe2a4', r: 0.03 });
      for (const [p, q] of [[-0.08, -0.08], [0.08, -0.08], [0, 0], [-0.08, 0.08], [0.08, 0.08]]) b.sphere(0.018, { x: x + p, y: y + q, z: d * 0.49 + 0.028, color: '#b5803a', seg: 5 });
    }
    icon(b, starShape(0.12, 0.05), 0.76, 0.32, d * 0.48, GOLD);
  },
  rice(b, c, d) {
    b.box(1.86, 0.92, d * 0.9, { y: 0.46, color: '#fdf9ef', r: 0.22, seg: 4, finish: 'satin' });
    b.box(1.3, 0.06, d * 0.6, { y: 0.945, color: '#f3ead6', r: 0.02 });
    b.box(1.88, 0.24, d * 0.91, { y: 0.24, color: c, r: 0.11, seg: 3, finish: 'satin' });
    icon(b, disc(0.27), 0, 0.56, d * 0.45, c);
    for (const [x, y, r] of [[-0.09, 0.54, 0.5], [0.08, 0.6, -0.4], [0, 0.48, 1.4], [0.01, 0.66, 0.1]]) b.capsule(0.026, 0.07, { x, y, z: d * 0.475, rz: r, color: W });
    for (const s of [-1, 1]) b.box(0.05, 0.6, d * 0.7, { x: s * 0.93, y: 0.5, color: '#efe4cc', r: 0.02 });
  },
  biscuits(b, c) {
    b.cyl(0.62, 0.62, 0.72, { y: 0.36, sx: 1.5, color: c, top: tint(c, 0.05), finish: 'gloss', seg: 32 });
    b.cyl(0.64, 0.64, 0.24, { y: 0.855, sx: 1.48, color: tint(c, -0.05), top: tint(c, 0.06), finish: 'gloss', seg: 32 });
    b.torus(0.63, 0.025, { y: 0.74, rx: PI / 2, sx: 1.49, color: GOLD, finish: 'metal', seg: 32 });
    b.shape(roundRectShape(1, 0.42, 0.2), 0.03, { y: 0.38, z: 0.62, color: CREAM, bevel: 0.012 });
    for (const x of [-0.26, 0.02, 0.28]) {
      b.cyl(0.12, 0.12, 0.04, { x, y: 0.38, z: 0.65, rx: PI / 2, color: '#d99648', seg: 14 });
      for (const [p, q] of [[-0.04, 0.03], [0.04, 0.05], [0.01, -0.05]]) b.sphere(0.02, { x: x + p, y: 0.38 + q, z: 0.675, color: '#5a3018', seg: 5 });
    }
  },
  candy(b, c, d) {
    b.box(1.88, 0.62, d * 0.92, { y: 0.31, color: c, r: 0.06, finish: 'satin' });
    b.box(1.92, 0.32, d * 0.95, { y: 0.8, color: tint(c, 0.12), r: 0.06, finish: 'satin' });
    b.box(0.24, 0.98, d * 0.955, { y: 0.49, color: W, r: 0.02, finish: 'satin' });
    for (const s of [-1, 1]) b.torus(0.15, 0.05, { x: s * 0.17, y: 0.8, z: d * 0.5, sy: 0.75, rz: s * 0.35, color: W, finish: 'satin', seg: 14 });
    b.sphere(0.08, { y: 0.8, z: d * 0.52, color: W, finish: 'satin', seg: 9 });
    for (const [x, y, k] of [[-0.62, 0.3, 0], [-0.32, 0.22, 1], [0.34, 0.3, 2], [0.64, 0.22, 0]]) icon(b, k === 1 ? starShape(0.1, 0.045) : heartShape(0.16), x, y, d * 0.465, k === 2 ? '#ffd23a' : W);
  },
  pie(b, c) {
    b.cyl(0.62, 0.48, 0.36, { y: 0.18, sx: 1.5, color: '#eef3fa', finish: 'metal', seg: 30 });
    for (let i = 0; i < 24; i++) b.sphere(0.1, { x: Math.sin(i * 0.2618) * 0.6 * 1.5, y: 0.42, z: Math.cos(i * 0.2618) * 0.6, sy: 0.85, color: '#dc9a48', top: '#f6c67a', finish: 'satin', seg: 8 });
    b.sphere(0.58, { y: 0.4, sx: 1.5, sy: 0.55, theta: [0, PI / 2], color: c, finish: 'gloss', seg: 24 });
    for (let i = -2; i <= 2; i++) {
      const w = Math.sqrt(1 - (i / 3.1) ** 2);
      b.box(0.13, 0.06, 1.06 * w, { x: i * 0.32, y: 0.7 - Math.abs(i) * 0.045, color: '#f0b565', top: '#ffd691', r: 0.02 });
      b.box(1.62 * w, 0.06, 0.1, { y: 0.71 - Math.abs(i) * 0.03, z: i * 0.2, color: '#f0b565', top: '#ffd691', r: 0.02 });
    }
    berryDots(b, [[-0.3, 0], [0.32, 0.01], [0, 0.02]], 0.62, 0.42, 0.09, tint(c, 0.05));
  },

  /* --- big things --- */
  cereal(b, c, d, v) {
    b.box(1.86, 2.97, d * 0.72, { y: 1.485, color: c, top: tint(c, 0.07), r: 0.04, finish: 'satin' });
    b.shape(roundRectShape(1.5, 0.62, 0.24), 0.04, { y: 2.42, z: d * 0.36, rz: -0.05, color: W, bevel: 0.015 });
    for (let i = 0; i < 5; i++) b.box(0.17, 0.26 + (i % 2) * 0.06, 0.03, { x: -0.48 + i * 0.24, y: 2.42, z: d * 0.39, rz: (i % 2 ? 1 : -1) * 0.07, color: tint(c, -0.08), r: 0.04 });
    // a bowl with a splash of milk
    b.sphere(0.62, { y: 0.78, z: d * 0.34, sy: 0.8, sz: 0.3, theta: [PI / 2, PI / 2], color: v === 1 ? '#ffcf4a' : '#5aa8f0', finish: 'gloss', seg: 20 });
    b.sphere(0.6, { y: 0.8, z: d * 0.35, sy: 0.26, sz: 0.3, color: W, finish: 'gloss', seg: 18 });
    for (let i = 0; i < 7; i++) {
      const x = -0.42 + (i % 4) * 0.28 + (i > 3 ? 0.12 : 0);
      const y = 0.94 + (i > 3 ? 0.16 : 0);
      if (v === 2) icon(b, heartShape(0.2), x, y, d * 0.42, ['#ff5f8f', '#ffd23a', '#8fd35a'][i % 3]);
      else if (v === 1) icon(b, starShape(0.12, 0.055), x, y, d * 0.42, ['#ffd23a', '#ff8fb8', W][i % 3]);
      else b.torus(0.08, 0.036, { x, y, z: d * 0.42, color: ['#e8433f', '#8f6bff', '#3fae5a'][i % 3], finish: 'satin', seg: 12 });
    }
    pawIcon(b, 0.5, 1.62, d * 0.37, 0.62, W);
    icon(b, starShape(0.24, 0.12, 8), -0.52, 1.66, d * 0.37, '#ffe34a');
    b.box(1.87, 0.1, d * 0.725, { y: 2.88, color: tint(c, -0.1), r: 0.02 });
  },
  cookieJar(b, c) {
    b.lathe([[0, 0], [0.7, 0], [0.86, 0.2], [0.86, 1.05], [0.66, 1.34], [0, 1.34]], { color: '#f2fbff', finish: 'glass', seg: 28 });
    b.cyl(0.74, 0.7, 0.08, { y: 0.05, color: tint(c, 0.1), finish: 'gloss', seg: 26 });
    const at: [number, number, number, number][] = [[-0.38, 0.26, 0.4, 0.3], [0.1, 0.24, 0.52, -0.2], [0.5, 0.28, 0.24, 0.5], [-0.12, 0.56, 0.42, -0.5], [0.34, 0.62, 0.36, 0.2], [-0.5, 0.62, 0.16, 0.6], [0.04, 0.9, 0.36, 0.1], [-0.34, 0.94, 0.2, -0.4], [0.42, 0.96, 0.12, 0.4], [0, 0.3, -0.2, 0], [0.1, 0.8, -0.1, 0.3]];
    for (const [x, y, z, r] of at) {
      b.cyl(0.27, 0.27, 0.12, { x, y, z, rx: PI / 2 - 0.3, rz: r, color: '#d99648', top: '#f0b868', finish: 'satin', seg: 16 });
      for (const [p, q] of [[-0.1, 0.06], [0.1, 0.08], [0, -0.1], [0.04, 0.02]]) b.sphere(0.036, { x: x + p, y: y + q, z: z + 0.09, color: '#5a3018', finish: 'gloss', seg: 6 });
    }
    b.cyl(0.66, 0.7, 0.2, { y: 1.44, color: c, finish: 'gloss', seg: 26 });
    b.sphere(0.66, { y: 1.52, sy: 0.4, theta: [0, PI / 2], color: tint(c, 0.06), finish: 'gloss', seg: 22 });
    b.sphere(0.13, { y: 1.85, color: GOLD, finish: 'gloss', seg: 12 });
    // cat ears on the lid
    for (const s of [-1, 1]) b.cone(0.16, 0.3, { x: s * 0.4, y: 1.76, rz: -s * 0.3, color: c, finish: 'gloss', seg: 4 });
    b.shape(roundRectShape(0.84, 0.34, 0.12), 0.03, { y: 0.62, z: 0.86, color: CREAM, bevel: 0.012 });
    icon(b, heartShape(0.18), 0, 0.62, 0.89, c);
  },
  potatoes(b, c) {
    b.sphere(0.9, { y: 0.62, sx: 1, sy: 0.72, sz: 0.88, color: tint(c, -0.1), top: tint(c, 0.04), finish: 'fabric', seg: 22 });
    b.box(1.6, 0.4, 1.36, { y: 0.24, color: tint(c, -0.1), r: 0.2, seg: 3, finish: 'fabric' });
    b.torus(0.6, 0.13, { y: 1.16, rx: PI / 2, sx: 1.12, color: tint(c, 0.08), finish: 'fabric', seg: 22 });
    for (let i = 0; i < 7; i++) b.box(0.02, 0.9, 0.02, { x: -0.6 + i * 0.2, y: 0.6, z: 0.79 - Math.abs(i - 3) * 0.04, rz: (i - 3) * 0.05, color: tint(c, -0.2), r: 0 });
    const at: [number, number, number, number][] = [[-0.36, 1.26, 0.22, 0.3], [0.1, 1.3, 0.34, -0.2], [0.42, 1.26, 0.06, 0.5], [-0.06, 1.5, 0.02, 0.1], [-0.42, 1.24, -0.22, 0], [0.3, 1.46, -0.1, -0.5], [0.04, 1.66, 0.04, 0.6]];
    for (const [x, y, z, r] of at) {
      b.sphere(0.25, { x, y, z, sx: 1.25, sy: 0.88, rz: r, color: '#c99a5a', top: '#e8c48a', finish: 'satin', seg: 12 });
      b.sphere(0.02, { x: x + 0.08, y: y + 0.05, z: z + 0.23, color: '#8a6232', seg: 5 });
    }
    icon(b, disc(0.28), 0, 0.62, 0.78, CREAM);
    b.sphere(0.13, { y: 0.62, z: 0.82, sx: 1.3, sz: 0.3, color: '#c99a5a', seg: 10 });
  },
  breadBasket(b, c, _d) {
    b.box(2.84, 0.12, 1.5, { y: 0.06, color: tint(c, -0.1), r: 0.04 });
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 8; i++) b.box(0.38, 0.19, 0.12, { x: -1.24 + i * 0.355, y: 0.2 + r * 0.19, z: 0.74 + ((i + r) % 2) * 0.05, color: (i + r) % 2 ? tint(c, 0.08) : tint(c, -0.04), top: tint(c, 0.14), r: 0.08, finish: 'satin' });
    for (const s of [-1, 1]) b.box(0.14, 0.84, 1.5, { x: s * 1.4, y: 0.46, color: c, r: 0.06 });
    b.box(2.9, 0.13, 0.18, { y: 0.95, z: 0.76, color: tint(c, 0.14), r: 0.06, seg: 3 });
    // gingham cloth and the bread
    b.box(2.6, 0.2, 1.3, { y: 0.92, color: '#ff6f7f', top: '#ffd9dc', r: 0.08, finish: 'fabric' });
    for (const [x, rz] of [[-1.02, 0.32], [-0.66, 0.16]]) {
      b.capsule(0.17, 0.86, { x, y: 1.36, z: 0.1, rz, color: '#d0893c', top: '#f0b868', finish: 'satin' });
      for (let k = 0; k < 3; k++) b.box(0.2, 0.035, 0.05, { x: x + Math.sin(-rz) * (k * 0.24 - 0.2), y: 1.38 + (k * 0.24 - 0.2), z: 0.27, rz: 0.5, color: '#ffe3b0', r: 0.01 });
    }
    b.sphere(0.46, { x: 0.06, y: 1.3, z: 0.12, sy: 0.92, color: '#c57c34', top: '#edb161', finish: 'satin', seg: 18 });
    for (const r of [-0.5, 0.5]) b.box(0.5, 0.05, 0.05, { x: 0.06, y: 1.42, z: 0.52, rz: r, color: '#ffe3b0', r: 0.02 });
    for (const [x, y] of [[0.72, 1.18], [1.1, 1.22], [0.9, 1.52]]) b.sphere(0.25, { x, y, z: 0.22, sy: 0.85, color: '#dc9a48', top: '#ffcf86', finish: 'gloss', seg: 13 });
  },

  /* --- with a step in it --- */
  canPyramid(b, c, _d, v) {
    const cols = v ? ['#2f9fd8', '#ffb52e', '#2f9fd8', '#e8323f'] : ['#e8323f', '#ffb52e', '#4fae5a', '#2f9fd8'];
    for (const z of [0.46, -0.5]) {
      [-0.98, 0, 0.98].forEach((x, i) => can(b, x, 0, cols[i], z));
      can(b, 0, 0.985, cols[3], z);
    }
    void c;
    for (const [x, y, k] of [[-0.98, 0.38, 0], [0, 0.38, 1], [0.98, 0.38, 2], [0, 1.36, 3]] as const) {
      if (k === 0) b.sphere(0.13, { x, y, z: 0.9, sz: 0.3, color: '#ff5a4a', finish: 'gloss', seg: 10 });
      else if (k === 1) icon(b, starShape(0.14, 0.06), x, y, 0.91, W);
      else if (k === 2) for (const [p, q] of [[-0.07, 0], [0.07, 0.03], [0, -0.07]]) b.sphere(0.065, { x: x + p, y: y + q, z: 0.9, sz: 0.4, color: '#c9f08a', finish: 'gloss', seg: 8 });
      else icon(b, heartShape(0.2), x, y, 0.91, W);
    }
  },
  jamTrio(b, c, _d, v) {
    jar(b, -0.5, 0, c, '#ff8fa8');
    jar(b, 0.5, 0, v ? '#7a2fd0' : '#ff9a1e', '#8fc8ff');
    jar(b, -0.5, 0.985, v ? '#3aa84f' : '#8a2fc0', PINK);
    b.box(1.5, 0.05, 0.05, { y: 0.1, z: 0.42, color: BROWN, r: 0.02 });
  },
};
