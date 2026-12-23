/**
 * Things for outside: trees and flowers, the garden, the playground, the farm,
 * the camp site and the animals that live there.
 */
import * as THREE from 'three';
import type { ItemDef } from '../itemTypes';
import { heartShape } from '../../../three/builder';
import { foliage, v3 } from './kit';
import { awning, beast, cheeks, eyes, flower, gable, leaf, hoop, INK, item, PAL, PI, post, tint, tuft, wheel, WOOD, type B } from './outkit';

const BARK = '#a9764f';
const GRASS = '#7cc47f';

function fruitTree(b: B, c: string, fruit?: string) {
  b.cyl(0.075, 0.12, 0.95, { y: 0.47, color: BARK, seg: 10 });
  for (const s of [-1, 1]) b.cyl(0.03, 0.05, 0.42, { x: s * 0.13, y: 0.95, rz: -s * 0.65, color: BARK, seg: 7 });
  foliage(b, 0.4, { y: 1.42, color: c, n: 8, seed: 5 });
  b.sphere(0.25, { y: 1.78, color: tint(c, 0.02), top: tint(c, 0.1), finish: 'satin', seg: 12 });
  tuft(b, 0.17, 0, 0.1);
  if (fruit) for (let i = 0; i < 9; i++) b.sphere(0.062, { x: Math.cos(i * 2.2) * 0.42, y: 1.2 + ((i * 5) % 7) * 0.075, z: Math.sin(i * 2.2) * 0.42 + 0.08, color: fruit, finish: 'gloss', seg: 9 });
}
function rose(b: B, x: number, y: number, z: number, r: number, c: string) {
  b.sphere(r, { x, y, z, sy: 0.82, color: tint(c, -0.05), top: tint(c, 0.05), finish: 'satin', seg: 9 });
  b.torus(r * 0.5, r * 0.2, { x, y: y + r * 0.5, z, rx: PI / 2, color: tint(c, 0.07), finish: 'satin', seg: 10 });
}

export const NATURE: Record<string, ItemDef> = {
  tree: item('Tree', 'plant', [1.04, 2.04, 1], [GRASS, '#f9b9d2', '#ffb75e'], (b, c) => fruitTree(b, c), { anim: 'sway' }),
  appleTree: item('Fruit Tree', 'plant', [1.04, 2.04, 1], ['#ef4f5c', '#ffb02e', '#ffd94a'], (b, c) => fruitTree(b, '#79c06f', c), { anim: 'sway' }),
  pineTree: item('Pine Tree', 'plant', [0.94, 2.02, 0.94], ['#4fa878', '#3f8f8a', '#e4f2ff'], (b, c) => {
    b.cyl(0.08, 0.1, 0.4, { y: 0.2, color: BARK, seg: 9 });
    ([[0.47, 0.8, 0.66], [0.38, 0.72, 1.08], [0.27, 0.62, 1.48], [0.16, 0.42, 1.8]] as const).forEach(([r, h, y], i) => {
      b.cone(r, h, { y, color: tint(c, -0.07 + i * 0.02), top: tint(c, 0.08), finish: 'satin', seg: 12 });
      if (c === '#e4f2ff') b.cone(r * 0.99, h * 0.5, { y: y - 0.02, color: '#8fc7b4', finish: 'satin', seg: 12 });
    });
  }, { anim: 'sway' }),
  bush: item('Bush', 'plant', [0.66, 0.58, 0.66], ['#f28fb5', '#ffd94a', '#8f9dfa'], (b, c) => {
    foliage(b, 0.26, { y: 0.27, color: '#7cc47f', n: 7, seed: 9 });
    for (let i = 0; i < 10; i++) flower(b, Math.cos(i * 2.4) * 0.27, 0.27 + ((i * 3) % 5) * 0.055, Math.sin(i * 2.4) * 0.27 + 0.03, 0.045, c);
  }),
  hedge: item('Box Hedge', 'plant', [1.12, 0.62, 0.4], ['#74b872', '#8fcf87', '#5aa98a'], (b, c) => {
    b.box(1.06, 0.56, 0.38, { y: 0.31, color: tint(c, -0.05), top: tint(c, 0.07), r: 0.1, seg: 2 });
    for (let i = 0; i < 9; i++) b.sphere(0.12, { x: -0.44 + (i % 5) * 0.22, y: 0.5 - Math.floor(i / 5) * 0.27, z: 0.09, color: c, top: tint(c, 0.08), seg: 8 });
  }),
  flowerBed: item('Flower Bed', 'plant', [1.14, 0.4, 0.5], ['#f2688f', '#ffd23d', '#9f8bf5', '#ff9a5e'], (b, c) => {
    b.box(1.14, 0.16, 0.5, { y: 0.08, color: WOOD.honey, r: 0.03 });
    b.box(1.04, 0.05, 0.4, { y: 0.16, color: '#8a5f43', r: 0.01 });
    for (let i = 0; i < 12; i++) {
      const x = -0.44 + (i % 6) * 0.176;
      const z = i < 6 ? -0.09 : 0.1;
      const h = i < 6 ? 0.36 : 0.3;
      b.cyl(0.01, 0.01, h - 0.16, { x, y: 0.16 + (h - 0.16) / 2, z, color: PAL.leafD, seg: 5 });
      leaf(b, x, 0.2, z, 0.12, i, 0.7, PAL.leaf);
      flower(b, x, h, z, 0.062, i % 3 === 1 ? '#ffffff' : c);
    }
  }),
  roseBush: item('Rose Bush', 'plant', [0.58, 0.7, 0.56], ['#ea3f63', '#ff9fc0', '#ffe08a'], (b, c) => {
    b.cyl(0.03, 0.04, 0.25, { y: 0.12, color: BARK, seg: 7 });
    foliage(b, 0.22, { y: 0.42, color: '#5fae6b', n: 7, seed: 4 });
    for (let i = 0; i < 11; i++) rose(b, Math.cos(i * 2.3) * 0.23, 0.34 + ((i * 4) % 7) * 0.05, Math.sin(i * 2.3) * 0.23 + 0.02, 0.058, i % 4 ? c : tint(c, 0.08));
  }),
  sunflowerRow: item('Sunflowers', 'plant', [1.16, 1.44, 0.44], ['#ffc52e', '#ff9d3a'], (b, c) => {
    for (let i = 0; i < 4; i++) {
      const x = -0.36 + i * 0.24;
      const h = 1.02 + ((i * 7) % 3) * 0.12;
      b.cyl(0.018, 0.022, h, { x, y: h / 2, color: PAL.leafD, seg: 6 });
      for (let k = 0; k < 3; k++) leaf(b, x, 0.25 + k * 0.24, 0.02, 0.22, k * 2.4 + i, 0.25, PAL.leaf);
      for (let k = 0; k < 11; k++) b.sphere(0.05, { x: x + Math.cos((k / 11) * PI * 2) * 0.1, y: h + 0.03 + Math.sin((k / 11) * PI * 2) * 0.1, z: 0.06, sz: 0.3, color: c, seg: 6 });
      b.sphere(0.07, { x, y: h + 0.03, z: 0.065, sz: 0.5, color: '#7a4a2e', seg: 10 });
    }
  }, { anim: 'sway' }),
  stump: item('Tree Stump', 'wood', [0.5, 0.34, 0.48], [BARK, '#8f6a58'], (b, c) => {
    b.lathe([[0.001, 0], [0.24, 0], [0.21, 0.08], [0.2, 0.32], [0.001, 0.32]], { color: c, seg: 16 });
    b.cyl(0.185, 0.185, 0.02, { y: 0.325, color: '#f0d3a4', seg: 16 });
    for (const r of [0.06, 0.12]) b.torus(r, 0.006, { y: 0.336, rx: PI / 2, color: '#d9b27a', seg: 16 });
    tuft(b, 0.2, 0, 0.12);
  }, { surfaces: [0.34] }),
  logSeat: item('Log Seat', 'wood', [0.98, 0.32, 0.32], [BARK, '#8f6a58', '#c49a74'], (b, c) => {
    b.cyl(0.14, 0.14, 0.94, { y: 0.17, rz: PI / 2, color: c, seg: 14 });
    for (const s of [-1, 1]) {
      b.cyl(0.125, 0.125, 0.012, { x: s * 0.474, y: 0.17, rz: PI / 2, color: '#f0d3a4', seg: 14 });
      b.torus(0.07, 0.006, { x: s * 0.482, y: 0.17, ry: PI / 2, color: '#cfa56c', seg: 12 });
      b.box(0.07, 0.1, 0.32, { x: s * 0.3, y: 0.05, color: tint(c, -0.08), r: 0.02 });
    }
    b.sphere(0.05, { x: 0.2, y: 0.29, z: -0.05, sy: 0.4, color: GRASS, seg: 8 });
  }),
  rocks: item('Rocks', 'ceramic', [0.68, 0.34, 0.5], ['#c3bccb', '#a9a3c9', '#dcc6a4'], (b, c) => {
    b.sphere(0.22, { x: -0.12, y: 0.15, sy: 0.85, color: tint(c, -0.08), top: tint(c, 0.07), seg: 8 });
    b.sphere(0.16, { x: 0.19, y: 0.1, z: 0.06, sy: 0.8, color: tint(c, -0.05), top: tint(c, 0.09), seg: 7 });
    b.sphere(0.09, { x: 0.02, y: 0.06, z: 0.19, color: tint(c, -0.03), top: tint(c, 0.1), seg: 7 });
    b.sphere(0.08, { x: -0.18, y: 0.31, z: 0.02, sy: 0.35, color: '#9fcf8d', seg: 8 });
  }),
  fern: item('Fern', 'plant', [0.62, 0.22, 0.62], ['#5fb874', '#86cc6a', '#3f9a8a'], (b, c) => {
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * PI * 2;
      const up = i % 2 ? 0.75 : 0.42;
      for (let k = 1; k < 5; k++) leaf(b, Math.sin(a) * k * 0.055, 0.08 + Math.sin(up) * k * 0.085 - k * k * 0.006, Math.cos(a) * k * 0.055, 0.15 - k * 0.014, a, up - k * 0.2, k % 2 ? c : tint(c, 0.05));
    }
  }, { anim: 'sway' }),
  reeds: item('Reeds', 'plant', [0.54, 1, 0.36], ['#8a5a3a', '#b0764a'], (b, c) => {
    for (let i = 0; i < 9; i++) {
      const x = Math.cos(i * 2.4) * 0.15;
      const z = Math.sin(i * 2.4) * 0.15;
      const h = 0.7 + ((i * 5) % 4) * 0.09;
      b.cone(0.022, h, { x, y: h / 2, z, rz: -x * 0.6, color: i % 2 ? '#86bf6a' : '#6fae6a', seg: 5 });
      if (i % 2 === 0) b.capsule(0.03, 0.12, { x: x * 1.6, y: h + 0.02, z, color: c });
    }
  }, { anim: 'sway' }),
  gardenArch: item('Rose Arch', 'wood', [1.4, 2.1, 0.46], ['#f77fa6', '#ffffff', '#ffb27a'], (b, c) => {
    for (const s of [-1, 1]) for (const z of [-0.16, 0.16]) b.box(0.05, 1.45, 0.05, { x: s * 0.58, y: 0.72, z, color: '#fffaf2', r: 0.01, seg: 1 });
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.box(0.03, 0.03, 0.34, { x: s * 0.58, y: 0.2 + i * 0.3, color: '#fffaf2', r: 0 });
    for (const z of [-0.16, 0.16]) b.torus(0.58, 0.026, { y: 1.42, z, arc: PI, color: '#fffaf2', seg: 22 });
    for (let i = 0; i < 26; i++) {
      const t = i / 25;
      const a = PI * t;
      const side = t < 0.24 ? -1 : t > 0.76 ? 1 : 0;
      const x = side ? side * 0.58 : -Math.cos((a - PI * 0.24) / 0.52) * 0.6;
      const y = side ? 0.12 + (side < 0 ? t / 0.24 : (1 - t) / 0.24) * 1.25 : 1.42 + Math.sin((a - PI * 0.24) / 0.52) * 0.58;
      b.sphere(0.1, { x, y, z: ((i * 7) % 5) * 0.06 - 0.12, color: i % 2 ? '#74b872' : '#8fcf87', seg: 8 });
      if (i % 2) rose(b, x + 0.03, y + 0.03, 0.17, 0.06, c);
    }
  }),
  birdBath: item('Bird Bath', 'ceramic', [0.56, 0.86, 0.56], ['#f3ecf5', '#cfe3ee'], (b, c) => {
    b.lathe([[0.001, 0], [0.2, 0], [0.18, 0.06], [0.08, 0.12], [0.07, 0.5], [0.12, 0.58], [0.28, 0.68], [0.27, 0.71], [0.22, 0.66], [0.001, 0.64]], { color: c, finish: 'satin', seg: 22 });
    b.cyl(0.235, 0.235, 0.012, { y: 0.675, color: '#8fd8f2', finish: 'gloss', seg: 22 });
    b.sphere(0.06, { x: 0.17, y: 0.76, z: 0.1, color: '#6fb4f2', finish: 'satin', seg: 9 });
    b.sphere(0.04, { x: 0.2, y: 0.82, z: 0.12, color: '#6fb4f2', finish: 'satin', seg: 8 });
    b.cone(0.012, 0.03, { x: 0.23, y: 0.815, z: 0.145, rz: -1.2, color: '#ffb02e', seg: 5 });
  }),
  gnome: item('Garden Gnome', 'ceramic', [0.24, 0.56, 0.26], ['#ea4a5a', '#4a90e2', '#8a62d8'], (b, c) => {
    b.cyl(0.09, 0.12, 0.2, { y: 0.13, color: c === '#ea4a5a' ? '#4a90e2' : '#5fae6b', finish: 'satin', seg: 12 });
    for (const s of [-1, 1]) b.sphere(0.055, { x: s * 0.055, y: 0.03, z: 0.05, sy: 0.6, sz: 1.3, color: '#6b4630', seg: 8 });
    b.sphere(0.085, { y: 0.28, color: '#ffd9bd', seg: 11 });
    b.cone(0.1, 0.2, { y: 0.2, z: 0.05, rx: PI - 0.15, color: '#ffffff', seg: 10 });
    b.cone(0.1, 0.26, { y: 0.43, color: c, finish: 'satin', seg: 12 });
    b.sphere(0.026, { y: 0.28, z: 0.088, color: '#ff9f8a', seg: 7 });
    eyes(b, 0.305, 0.075, 0.032, 0.012);
  }),
  beehive: item('Beehive', 'wood', [0.56, 0.84, 0.54], ['#f2c25a', '#e9b27a'], (b, c) => {
    for (const x of [-0.18, 0.18]) for (const z of [-0.13, 0.13]) post(b, x, z, 0.3, 0.022, WOOD.walnut);
    b.box(0.54, 0.05, 0.44, { y: 0.31, color: WOOD.honey, r: 0.015 });
    ([[0.21, 0.4], [0.22, 0.5], [0.2, 0.6], [0.165, 0.69], [0.11, 0.77]] as const).forEach(([r, y], i) => b.torus(r - 0.05, 0.06, { y, rx: PI / 2, color: tint(c, i % 2 ? 0.03 : -0.02), seg: 20 }));
    b.sphere(0.17, { y: 0.64, sy: 0.95, color: c, seg: 14 });
    b.cyl(0.045, 0.045, 0.03, { y: 0.45, z: 0.215, rx: PI / 2, color: '#6b4630', seg: 12 });
    for (const [x, y, z] of [[0.24, 0.62, 0.17], [-0.23, 0.72, 0.16], [0.1, 0.52, 0.27]] as const) {
      b.sphere(0.03, { x, y, z, sx: 1.4, color: '#ffc52e', finish: 'gloss', seg: 8 });
      b.box(0.012, 0.056, 0.056, { x, y, z, color: INK, r: 0 });
      b.sphere(0.022, { x, y: y + 0.035, z, sy: 0.4, sz: 1.5, color: '#ffffff', seg: 6 });
    }
  }),
  well: item('Wishing Well', 'ceramic', [1.04, 1.64, 0.88], ['#e58f7a', '#8fa8e0'], (b, c) => {
    for (let j = 0; j < 3; j++) for (let i = 0; i < 11; i++) {
      const a = ((i + (j % 2) * 0.5) / 11) * PI * 2;
      b.box(0.22, 0.16, 0.11, { x: Math.sin(a) * 0.36, y: 0.09 + j * 0.165, z: Math.cos(a) * 0.36, ry: a, color: tint('#c9c1d1', ((i * 7 + j * 3) % 5) * 0.018 - 0.03), r: 0.03, seg: 1 });
    }
    b.cyl(0.33, 0.33, 0.02, { y: 0.36, color: '#5fb4d8', finish: 'gloss', seg: 20 });
    for (const s of [-1, 1]) b.box(0.07, 1.0, 0.07, { x: s * 0.4, y: 0.9, color: WOOD.walnut, r: 0.012 });
    b.cyl(0.04, 0.04, 0.82, { y: 1.12, rz: PI / 2, color: WOOD.oak, seg: 9 });
    b.cyl(0.008, 0.008, 0.36, { y: 0.92, color: '#fff1d6', seg: 5 });
    b.cyl(0.09, 0.07, 0.14, { y: 0.7, color: WOOD.honey, seg: 12 });
    gable(b, 1.0, 0.86, 0.3, 1.33, c);
  }),
  wheelbarrow: item('Wheelbarrow', 'metal', [0.5, 0.66, 1.14], ['#5fb98a', '#f2688f', '#ffb02e'], (b, c) => {
    b.box(0.5, 0.24, 0.62, { y: 0.36, z: 0.02, color: c, top: tint(c, 0.06), r: 0.06, finish: 'gloss' });
    b.box(0.42, 0.04, 0.54, { y: 0.475, z: 0.02, color: '#7a543c', r: 0.02 });
    wheel(b, 0, 0.14, 0.44, 0.14, 0.07);
    for (const s of [-1, 1]) {
      b.cyl(0.02, 0.02, 1.02, { x: s * 0.2, y: 0.33, z: -0.05, rx: PI / 2 + 0.17, color: WOOD.honey, seg: 7 });
      b.cyl(0.018, 0.018, 0.26, { x: s * 0.18, y: 0.13, z: -0.22, color: '#8a8398', finish: 'metal', seg: 7 });
    }
    for (let i = 0; i < 7; i++) flower(b, -0.14 + (i % 3) * 0.14, 0.56 + (i % 2) * 0.05, -0.18 + Math.floor(i / 3) * 0.17, 0.062, ['#ffffff', '#ffb3cd', '#ffd94a'][i % 3]);
    for (let i = 0; i < 5; i++) b.sphere(0.07, { x: -0.16 + i * 0.08, y: 0.5, z: -0.16 + ((i * 3) % 4) * 0.1, color: PAL.leaf, seg: 7 });
  }),
  gardenTable: item('Garden Table', 'metal', [1.04, 0.7, 0.82], ['#ffffff', '#bfe6d6', '#ffd3df'], (b, c) => {
    b.cyl(0.5, 0.5, 0.035, { y: 0.68, sz: 0.78, color: c, finish: 'gloss', seg: 28 });
    b.torus(0.5, 0.018, { y: 0.68, rx: PI / 2, sy: 0.78, color: tint(c, -0.06), finish: 'satin', seg: 28 });
    b.cyl(0.035, 0.045, 0.64, { y: 0.34, color: tint(c, -0.06), finish: 'satin', seg: 10 });
    for (let i = 0; i < 4; i++) b.tube([v3(0, 0.22, 0), v3(Math.cos(i * PI / 2 + 0.78) * 0.17, 0.2, Math.sin(i * PI / 2 + 0.78) * 0.17), v3(Math.cos(i * PI / 2 + 0.78) * 0.28, 0.015, Math.sin(i * PI / 2 + 0.78) * 0.28)], 0.018, { color: tint(c, -0.06), finish: 'satin' });
  }, { surfaces: [0.7] }),
  gardenChair: item('Garden Chair', 'metal', [0.48, 0.92, 0.48], ['#ffffff', '#bfe6d6', '#ffd3df', '#ffe39a'], (b, c) => {
    const d = tint(c, -0.05);
    for (const x of [-0.18, 0.18]) for (const z of [-0.17, 0.17]) b.cyl(0.016, 0.014, 0.44, { x, y: 0.22, z, color: d, finish: 'satin', seg: 7 });
    b.cyl(0.235, 0.235, 0.035, { y: 0.45, color: c, finish: 'gloss', seg: 20 });
    b.cyl(0.2, 0.2, 0.045, { y: 0.475, color: PAL.rose, finish: 'fabric', seg: 18 });
    b.torus(0.21, 0.018, { y: 0.68, z: -0.2, rx: -0.1, color: c, finish: 'satin', seg: 24 });
    b.shape(heartShape(0.2), 0.016, { y: 0.69, z: -0.2, rx: -0.1, color: c, finish: 'satin', bevel: 0.004 });
    for (const s of [-1, 1]) b.cyl(0.014, 0.014, 0.26, { x: s * 0.17, y: 0.54, z: -0.19, color: c, seg: 6 });
  }),
  bbq: item('Barbecue', 'metal', [0.68, 1.06, 0.72], ['#ee5a52', '#3f4a6a', '#5fb98a'], (b, c) => {
    for (let i = 0; i < 3; i++) b.cyl(0.018, 0.018, 0.62, { x: Math.cos(i * 2.09 + 0.5) * 0.2, y: 0.3, z: Math.sin(i * 2.09 + 0.5) * 0.17, rz: Math.cos(i * 2.09 + 0.5) * 0.22, color: '#8a8398', finish: 'metal', seg: 7 });
    b.sphere(0.25, { y: 0.7, theta: [PI / 2, PI / 2], color: c, finish: 'gloss', seg: 18 });
    b.torus(0.25, 0.014, { y: 0.7, rx: PI / 2, color: PAL.silver, finish: 'metal', seg: 24 });
    b.cyl(0.235, 0.235, 0.012, { y: 0.7, color: '#5a5166', seg: 20 });
    for (let i = 0; i < 4; i++) b.capsule(0.026, 0.13, { x: -0.12 + i * 0.075, y: 0.73, z: 0.03, rx: PI / 2, color: '#c9603f', finish: 'gloss' });
    b.sphere(0.25, { y: 0.8, z: -0.2, rx: -1.25, theta: [0, PI / 2], color: tint(c, 0.04), finish: 'gloss', seg: 18 });
    b.box(0.2, 0.02, 0.3, { x: 0.3, y: 0.68, color: WOOD.honey, r: 0.008 });
    b.cyl(0.02, 0.026, 0.11, { x: 0.32, y: 0.745, color: '#ee3f3f', finish: 'gloss', seg: 9 });
  }),
  coolBox: item('Cool Box', 'plastic', [0.62, 0.44, 0.46], ['#4aa8e8', '#f2688f', '#3fbf9a'], (b, c) => {
    b.box(0.6, 0.3, 0.4, { y: 0.16, color: c, r: 0.05, finish: 'gloss' });
    b.box(0.62, 0.11, 0.42, { y: 0.37, color: '#ffffff', r: 0.04, finish: 'gloss' });
    b.torus(0.1, 0.014, { y: 0.24, z: 0.21, arc: PI, rx: 0.2, color: '#ffffff', finish: 'satin', seg: 14 });
    b.shape(heartShape(0.11), 0.01, { y: 0.17, z: 0.205, color: '#ffffff', bevel: 0 });
  }, { surfaces: [0.43] }),
  picnicBlanket: item('Picnic Blanket', 'textile', [1.96, 0.04, 1.56], ['#ef5a66', '#4a9fe0', '#ffc23d'], (b, c) => {
    b.box(1.96, 0.022, 1.56, { y: 0.011, color: '#fffaf2', r: 0.008, seg: 1, finish: 'fabric' });
    for (let i = 0; i < 5; i++) b.box(0.2, 0.024, 1.5, { x: -0.8 + i * 0.4, y: 0.013, color: tint(c, 0.2), r: 0, finish: 'fabric' });
    for (let i = 0; i < 4; i++) b.box(1.9, 0.0265, 0.2, { y: 0.0135, z: -0.6 + i * 0.4, color: tint(c, 0.14), r: 0, finish: 'fabric' });
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) b.box(0.2, 0.029, 0.2, { x: -0.8 + i * 0.4, y: 0.0145, z: -0.6 + j * 0.4, color: c, r: 0, finish: 'fabric' });
  }, { mount: 'flat', surfaces: [0.03] }),
  picnicBasket: item('Picnic Basket', 'wood', [0.5, 0.46, 0.38], ['#ef5a66', '#4a9fe0'], (b, c) => {
    b.box(0.46, 0.24, 0.32, { y: 0.13, color: '#d9a566', top: '#e9bd82', r: 0.05 });
    for (const y of [0.07, 0.14, 0.21]) b.box(0.475, 0.022, 0.335, { y, color: '#c48d4e', r: 0.01, seg: 1 });
    b.box(0.5, 0.035, 0.18, { y: 0.265, z: -0.09, color: '#e9bd82', r: 0.012 });
    b.box(0.44, 0.05, 0.2, { y: 0.27, z: 0.09, rx: 0.15, color: c, r: 0.02, finish: 'fabric' });
    for (let i = 0; i < 4; i++) b.box(0.05, 0.054, 0.2, { x: -0.16 + i * 0.107, y: 0.272, z: 0.09, rx: 0.15, color: '#ffffff', r: 0, finish: 'fabric' });
    b.torus(0.19, 0.02, { y: 0.25, arc: PI, color: '#c48d4e', seg: 18 });
  }, { mount: 'surface' }),
  swingSet: item('Swing Set', 'metal', [1.76, 1.72, 0.94], ['#ef6a8f', '#4fb3f0', '#ffb02e'], (b, c) => {
    for (const s of [-1, 1]) for (const z of [-1, 1]) b.cyl(0.032, 0.032, 1.74, { x: s * 0.82, y: 0.84, z: z * 0.21, rx: -z * 0.26, color: c, finish: 'gloss', seg: 9 });
    b.cyl(0.036, 0.036, 1.76, { y: 1.67, rz: PI / 2, color: '#ffffff', finish: 'gloss', seg: 10 });
    for (const sx of [-0.4, 0.4]) {
      for (const s of [-1, 1]) b.cyl(0.008, 0.008, 1.18, { x: sx + s * 0.15, y: 1.08, color: '#8a8398', seg: 5 });
      b.box(0.38, 0.035, 0.18, { x: sx, y: 0.49, color: sx < 0 ? '#ffd94a' : '#7fd6b0', r: 0.012, finish: 'gloss' });
    }
  }),
  slide: item('Slide', 'plastic', [0.54, 1.34, 1.68], ['#ffb02e', '#ef6a8f', '#4fb3f0'], (b, c) => {
    for (const s of [-1, 1]) {
      b.cyl(0.026, 0.026, 1.3, { x: s * 0.24, y: 0.62, z: -0.72, rx: 0.14, color: '#7fd6b0', finish: 'gloss', seg: 8 });
      b.torus(0.15, 0.024, { x: s * 0.24, y: 1.17, z: -0.5, ry: PI / 2, arc: PI, color: '#7fd6b0', finish: 'gloss', seg: 14 });
    }
    for (let i = 0; i < 5; i++) b.cyl(0.02, 0.02, 0.46, { y: 0.16 + i * 0.2, z: -0.78 + i * 0.028, rz: PI / 2, color: '#fffaf2', finish: 'gloss', seg: 7 });
    b.box(0.5, 0.05, 0.34, { y: 1.02, z: -0.5, color: tint(c, -0.05), r: 0.015, finish: 'gloss' });
    const pts: [number, number][] = [[-0.36, 1.02], [-0.05, 0.78], [0.25, 0.48], [0.52, 0.24], [0.82, 0.14]];
    for (let i = 0; i < 4; i++) {
      const [z0, y0] = pts[i];
      const [z1, y1] = pts[i + 1];
      const len = Math.hypot(z1 - z0, y1 - y0) + 0.03;
      const a = Math.atan2(y0 - y1, z1 - z0);
      b.box(0.44, 0.04, len, { y: (y0 + y1) / 2, z: (z0 + z1) / 2, rx: a, color: c, r: 0.01, finish: 'gloss' });
      for (const s of [-1, 1]) b.box(0.05, 0.14, len, { x: s * 0.24, y: (y0 + y1) / 2 + 0.05, z: (z0 + z1) / 2, rx: a, color: tint(c, 0.06), r: 0.02, finish: 'gloss' });
    }
    b.cyl(0.024, 0.024, 0.5, { y: 0.27, z: 0.3, rz: 0, color: '#7fd6b0', seg: 8 });
  }),
  seesaw: item('Seesaw', 'wood', [1.74, 0.72, 0.34], ['#4fb3f0', '#ef6a8f'], (b, c) => {
    gable(b, 0.4, 0.3, 0.32, 0, '#ffb02e');
    b.box(1.75, 0.06, 0.24, { y: 0.36, rz: 0.16, color: c, r: 0.02, finish: 'gloss' });
    for (const s of [-1, 1]) {
      const y = 0.4 + s * 0.12;
      b.box(0.3, 0.05, 0.28, { x: s * 0.72, y: y + 0.015, rz: 0.16, color: '#ffd94a', r: 0.02, finish: 'gloss' });
      b.cyl(0.014, 0.014, 0.18, { x: s * 0.55, y: y + 0.09, color: '#ffffff', seg: 6 });
      b.cyl(0.018, 0.018, 0.26, { x: s * 0.55, y: y + 0.18, rx: PI / 2, color: '#ffffff', finish: 'gloss', seg: 8 });
    }
  }),
  sandbox: item('Sandpit', 'wood', [1.62, 0.24, 1.62], ['#f6dfa6', '#f2d3b0'], (b, c) => {
    b.box(1.4, 0.13, 1.4, { y: 0.065, color: c, r: 0.01 });
    for (const s of [-1, 1]) {
      b.box(1.52, 0.2, 0.11, { y: 0.1, z: s * 0.7, color: '#7fc4f0', r: 0.03, finish: 'satin' });
      b.box(0.11, 0.2, 1.52, { x: s * 0.7, y: 0.1, color: '#ffc23d', r: 0.03, finish: 'satin' });
    }
    for (const x of [-0.7, 0.7]) for (const z of [-0.7, 0.7]) b.cyl(0.11, 0.11, 0.05, { x, y: 0.215, z, color: '#ef6a8f', finish: 'gloss', seg: 14 });
    b.sphere(0.2, { x: -0.32, y: 0.12, z: -0.3, sy: 0.35, color: tint(c, 0.03), seg: 10 });
  }, { surfaces: [0.14] }),
  trampoline: item('Trampoline', 'metal', [1.36, 0.46, 1.36], ['#8a62d8', '#3fbf9a', '#ef6a8f'], (b, c) => {
    for (let i = 0; i < 6; i++) b.cyl(0.024, 0.024, 0.42, { x: Math.cos(i * 1.047) * 0.58, y: 0.21, z: Math.sin(i * 1.047) * 0.58, color: PAL.silver, finish: 'metal', seg: 7 });
    b.torus(0.6, 0.075, { y: 0.42, rx: PI / 2, sz: 0.6, color: c, finish: 'satin', seg: 32 });
    b.cyl(0.55, 0.55, 0.02, { y: 0.43, color: '#4a4258', seg: 28 });
    b.shape(heartShape(0.42), 0.006, { y: 0.443, rx: -PI / 2, color: tint(c, 0.16), bevel: 0 });
  }),
  paddlingPool: item('Paddling Pool', 'plastic', [1.3, 0.42, 1.3], ['#4fc0f0', '#ff9fc0', '#ffd23d'], (b, c) => {
    ([[0.07, c], [0.17, '#ffffff'], [0.27, c]] as const).forEach(([y, col]) => b.torus(0.58, 0.068, { y, rx: PI / 2, color: col, finish: 'gloss', seg: 30 }));
    b.cyl(0.56, 0.56, 0.02, { y: 0.21, color: '#7fdcf5', finish: 'gloss', seg: 28 });
    b.sphere(0.075, { x: 0.18, y: 0.27, z: 0.12, sx: 1.25, color: '#ffd23d', finish: 'gloss', seg: 10 });
    b.sphere(0.052, { x: 0.23, y: 0.36, z: 0.14, color: '#ffd23d', finish: 'gloss', seg: 9 });
    b.cone(0.02, 0.04, { x: 0.28, y: 0.355, z: 0.155, rz: -PI / 2, color: '#ff8a3a', seg: 6 });
    b.torus(0.13, 0.05, { x: -0.22, y: 0.24, z: -0.12, rx: PI / 2, color: '#ff6f8f', finish: 'gloss', seg: 18 });
  }),
  mailbox: item('Letterbox', 'metal', [0.32, 1.06, 0.46], ['#ee4f5c', '#4a9fe0', '#ff9fc0'], (b, c) => {
    b.box(0.09, 0.72, 0.09, { y: 0.36, color: '#fffaf2', r: 0.015 });
    b.box(0.3, 0.18, 0.44, { y: 0.8, color: c, r: 0.02, finish: 'gloss' });
    b.cyl(0.15, 0.15, 0.44, { y: 0.89, rx: PI / 2, color: c, finish: 'gloss', seg: 18 });
    b.box(0.2, 0.02, 0.012, { y: 0.88, z: 0.223, color: '#fffaf2', r: 0 });
    b.shape(heartShape(0.09), 0.01, { y: 0.79, z: 0.225, color: '#fffaf2', bevel: 0 });
    b.box(0.014, 0.2, 0.03, { x: 0.162, y: 0.96, z: 0.06, color: PAL.gold, r: 0 });
    b.box(0.014, 0.07, 0.11, { x: 0.162, y: 1.01, z: 0.1, color: PAL.gold, r: 0 });
    tuft(b, 0.09, 0, 0.09);
  }),
  lampPost: item('Street Lamp', 'metal', [0.32, 2.04, 0.36], ['#4a4a6a', '#3f8f7a', '#ffffff'], (b, c) => {
    b.lathe([[0.001, 0], [0.16, 0], [0.14, 0.08], [0.07, 0.16], [0.045, 0.32]], { color: c, finish: 'satin', seg: 14 });
    b.cyl(0.032, 0.04, 1.35, { y: 0.95, color: c, finish: 'satin', seg: 10 });
    b.torus(0.05, 0.018, { y: 1.5, rx: PI / 2, color: PAL.gold, finish: 'metal', seg: 14 });
    b.cyl(0.13, 0.08, 0.26, { y: 1.72, color: '#fff3cf', finish: 'glow', tag: 'glow', seg: 6 });
    b.cone(0.18, 0.15, { y: 1.92, color: c, finish: 'satin', seg: 6 });
    b.sphere(0.03, { y: 2.01, color: PAL.gold, finish: 'metal', seg: 8 });
    b.torus(0.12, 0.012, { x: 0, y: 1.4, arc: PI, rx: PI, color: c, seg: 14 });
  }, { glow: true, light: '#ffd9a0' }),
  parkBench: item('Park Bench', 'wood', [1.36, 0.88, 0.5], [WOOD.honey, '#7cc4a0', '#f2a0b8'], (b, c) => {
    for (const s of [-1, 1]) {
      b.box(0.05, 0.42, 0.42, { x: s * 0.56, y: 0.21, color: '#4a4a6a', r: 0.015 });
      b.box(0.05, 0.5, 0.05, { x: s * 0.56, y: 0.62, z: -0.22, rx: -0.14, color: '#4a4a6a', r: 0.012 });
      b.torus(0.12, 0.018, { x: s * 0.6, y: 0.56, z: 0.04, ry: PI / 2, arc: PI, color: '#4a4a6a', seg: 12 });
    }
    for (let i = 0; i < 4; i++) b.box(1.36, 0.035, 0.09, { y: 0.44, z: -0.14 + i * 0.105, color: i % 2 ? c : tint(c, 0.03), r: 0.012, seg: 1 });
    for (let i = 0; i < 3; i++) b.box(1.36, 0.085, 0.032, { y: 0.57 + i * 0.105, z: -0.2 - i * 0.015, rx: -0.14, color: i % 2 ? c : tint(c, 0.03), r: 0.012, seg: 1 });
  }),
  trashCan: item('Litter Bin', 'metal', [0.4, 0.74, 0.4], ['#5fb98a', '#4a9fe0', '#8a8398'], (b, c) => {
    b.cyl(0.19, 0.17, 0.56, { y: 0.29, color: c, finish: 'satin', seg: 18 });
    for (let i = 0; i < 9; i++) b.box(0.02, 0.5, 0.02, { x: Math.cos(i * 0.698) * 0.187, y: 0.3, z: Math.sin(i * 0.698) * 0.187, color: tint(c, -0.08), r: 0 });
    b.sphere(0.2, { y: 0.57, theta: [0, PI / 2], sy: 0.85, color: tint(c, 0.05), finish: 'satin', seg: 18 });
    b.box(0.18, 0.09, 0.05, { y: 0.63, z: 0.155, rx: -0.4, color: INK, r: 0.02 });
  }),
  catHouse: item('Cat House', 'wood', [1.04, 1.04, 1], ['#f2688f', '#6fb0e8', '#ffb84a'], (b, c) => {
    b.box(0.82, 0.58, 0.8, { y: 0.31, color: '#fff3e0', r: 0.03 });
    for (let i = 0; i < 4; i++) b.box(0.83, 0.012, 0.81, { y: 0.14 + i * 0.13, color: '#ecd9bd', r: 0 });
    gable(b, 1.0, 0.94, 0.4, 0.58, c);
    for (const s of [-1, 1]) b.cone(0.1, 0.2, { x: s * 0.27, y: 0.94, z: 0.36, rz: -s * 0.3, color: c, seg: 4 });
    b.cyl(0.19, 0.19, 0.03, { y: 0.3, z: 0.4, rx: PI / 2, color: '#5a4052', seg: 20 });
    b.box(0.38, 0.26, 0.03, { y: 0.17, z: 0.4, color: '#5a4052', r: 0 });
    b.box(0.34, 0.12, 0.03, { y: 0.68, z: 0.485, color: '#fffaf2', r: 0.02 });
    b.sphere(0.022, { x: 0, y: 0.67, z: 0.505, sz: 0.4, color: c, seg: 8 });
    for (let i = 0; i < 3; i++) b.sphere(0.013, { x: -0.03 + i * 0.03, y: 0.7, z: 0.505, sz: 0.4, color: c, seg: 6 });
  }),
  gardenTools: item('Garden Tools', 'wood', [0.66, 1.24, 0.28], ['#5fb98a', '#ef6a8f'], (b, c) => {
    b.box(0.62, 0.22, 0.28, { y: 0.11, color: c, r: 0.03, finish: 'satin' });
    b.box(0.54, 0.02, 0.2, { y: 0.215, color: '#5a4052', r: 0 });
    for (let i = 0; i < 3; i++) b.cyl(0.018, 0.018, 0.95, { x: -0.2 + i * 0.2, y: 0.6, rz: (1 - i) * 0.06, color: WOOD.honey, seg: 7 });
    b.box(0.2, 0.03, 0.03, { x: -0.23, y: 1.06, color: '#8a8398', finish: 'metal', r: 0 });
    for (let i = 0; i < 5; i++) b.box(0.012, 0.09, 0.02, { x: -0.31 + i * 0.04, y: 1.11, color: '#8a8398', finish: 'metal', r: 0 });
    b.box(0.13, 0.19, 0.02, { x: 0, y: 1.13, color: '#b9b3c6', finish: 'metal', r: 0.03 });
    b.cone(0.09, 0.2, { x: 0.23, y: 1.12, color: '#f2c25a', seg: 9, rx: PI });
  }),
  veggieBed: item('Vegetable Bed', 'plant', [1.32, 0.4, 0.66], ['#ff8a3a', '#8fd07a', '#ef4a4a'], (b, c, _a) => {
    b.box(1.32, 0.16, 0.66, { y: 0.08, color: WOOD.oak, r: 0.025 });
    b.box(1.22, 0.05, 0.56, { y: 0.155, color: '#7a543c', r: 0.02 });
    for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) {
      const x = -0.48 + i * 0.24;
      const z = -0.13 + j * 0.27;
      if (c === '#ff8a3a') {
        b.sphere(0.05, { x, y: 0.19, z, color: c, finish: 'satin', seg: 8 });
        for (let k = 0; k < 4; k++) b.cone(0.02, 0.2, { x: x + (k - 1.5) * 0.024, y: 0.3, z, rz: (1.5 - k) * 0.25, color: k % 2 ? '#6fbf73' : '#58a864', seg: 5 });
      } else if (c === '#8fd07a') {
        b.sphere(0.085, { x, y: 0.24, z, color: tint(c, 0.08), seg: 9 });
        for (let k = 0; k < 5; k++) b.sphere(0.075, { x: x + Math.cos(k * 1.257) * 0.055, y: 0.215, z: z + Math.sin(k * 1.257) * 0.055, sy: 0.7, color: k % 2 ? c : tint(c, -0.06), seg: 7 });
      } else {
        b.cyl(0.01, 0.01, 0.28, { x, y: 0.31, z, color: WOOD.honey, seg: 5 });
        for (let k = 0; k < 3; k++) b.sphere(0.062, { x: x + (k - 1) * 0.055, y: 0.27 + k * 0.05, z: z + (k % 2) * 0.03, color: '#69b36b', seg: 7 });
        for (let k = 0; k < 2; k++) b.sphere(0.042, { x: x - 0.04 + k * 0.08, y: 0.27 + k * 0.08, z: z + 0.06, color: c, finish: 'gloss', seg: 8 });
      }
    }
  }),
  hayBale: item('Hay Bale', 'textile', [0.82, 0.56, 0.56], ['#f2cf73', '#e6bd62'], (b, c) => {
    b.box(0.82, 0.48, 0.54, { y: 0.245, color: tint(c, -0.03), top: tint(c, 0.05), r: 0.05 });
    for (const x of [-0.2, 0.2]) b.box(0.03, 0.495, 0.555, { x, y: 0.245, color: '#c9603f', r: 0.02 });
    for (let i = 0; i < 12; i++) b.cyl(0.006, 0.006, 0.12, { x: -0.36 + (i % 6) * 0.145, y: i < 6 ? 0.49 : 0.15 + (i % 3) * 0.1, z: i < 6 ? -0.12 + (i % 3) * 0.13 : 0.275, rz: i * 1.1, color: tint(c, 0.1), seg: 4 });
  }, { surfaces: [0.49] }),
  scarecrow: item('Scarecrow', 'textile', [1.06, 1.6, 0.42], ['#6fa8e0', '#ef6a6a'], (b, c) => {
    b.cyl(0.03, 0.03, 1.2, { y: 0.6, color: WOOD.walnut, seg: 7 });
    b.cyl(0.024, 0.024, 0.92, { y: 1.0, rz: PI / 2, color: WOOD.walnut, seg: 7 });
    b.box(0.34, 0.46, 0.2, { y: 0.86, color: c, r: 0.06, finish: 'fabric' });
    for (const s of [-1, 1]) {
      b.cyl(0.06, 0.075, 0.28, { x: s * 0.27, y: 1.0, rz: PI / 2, color: c, finish: 'fabric', seg: 10 });
      for (let i = 0; i < 4; i++) b.cone(0.012, 0.13, { x: s * 0.46, y: 1.0 + (i - 1.5) * 0.024, rz: -s * PI / 2 + (i - 1.5) * 0.2, color: '#f2cf73', seg: 4 });
    }
    for (let i = 0; i < 4; i++) b.box(0.07, 0.47, 0.012, { x: -0.12 + i * 0.08, y: 0.86, z: 0.102, color: i % 2 ? c : tint(c, 0.12), r: 0 });
    b.sphere(0.14, { y: 1.24, color: '#f6e2b8', finish: 'fabric', seg: 13 });
    eyes(b, 1.27, 0.125, 0.05, 0.02);
    b.cone(0.024, 0.08, { y: 1.225, z: 0.16, rx: PI / 2, color: '#ff8a3a', seg: 6 });
    b.cyl(0.2, 0.21, 0.025, { y: 1.35, color: '#e6bd62', seg: 18 });
    b.cone(0.12, 0.24, { y: 1.47, rz: 0.12, color: '#e6bd62', seg: 12 });
  }),
  milkCan: item('Milk Churn', 'metal', [0.38, 0.56, 0.32], ['#cfd5e2', '#9fd8e8'], (b, c) => {
    b.lathe([[0.001, 0], [0.14, 0], [0.15, 0.03], [0.15, 0.32], [0.09, 0.43], [0.09, 0.5], [0.001, 0.5]], { color: c, finish: 'metal', seg: 18 });
    b.cyl(0.105, 0.105, 0.05, { y: 0.52, color: tint(c, 0.05), finish: 'metal', seg: 16 });
    for (const s of [-1, 1]) b.torus(0.045, 0.012, { x: s * 0.135, y: 0.39, color: tint(c, -0.08), finish: 'metal', seg: 12 });
    b.shape(heartShape(0.1), 0.008, { y: 0.2, z: 0.15, color: PAL.rose, bevel: 0 });
  }),
  waterPump: item('Water Pump', 'metal', [0.4, 1, 0.44], ['#4a9fe0', '#ee5a52'], (b, c) => {
    b.cyl(0.13, 0.15, 0.06, { y: 0.03, color: '#c3bccb', seg: 14 });
    b.cyl(0.055, 0.065, 0.72, { y: 0.42, color: c, finish: 'gloss', seg: 12 });
    b.sphere(0.075, { y: 0.8, color: c, finish: 'gloss', seg: 12 });
    b.tube([v3(0, 0.6, 0), v3(0, 0.62, 0.12), v3(0, 0.5, 0.18)], 0.03, { color: tint(c, -0.05), finish: 'gloss' });
    b.tube([v3(0, 0.86, 0), v3(-0.12, 0.98, 0), v3(-0.24, 0.72, 0)], 0.018, { color: '#5a5166', finish: 'metal' });
    b.cyl(0.11, 0.09, 0.18, { y: 0.09, z: 0.17, color: WOOD.honey, seg: 14 });
    b.cyl(0.098, 0.098, 0.01, { y: 0.172, z: 0.17, color: '#8fd8f2', finish: 'gloss', seg: 14 });
  }),
  coop: item('Chicken Coop', 'wood', [1.04, 1.1, 0.92], ['#ee6a5a', '#7cc4a0'], (b, c) => {
    for (const x of [-0.36, 0.36]) for (const z of [-0.25, 0.25]) post(b, x, z, 0.28, 0.028, WOOD.walnut);
    b.box(0.86, 0.5, 0.64, { y: 0.52, color: c, r: 0.02 });
    for (let i = 0; i < 6; i++) b.box(0.012, 0.48, 0.66, { x: -0.36 + i * 0.145, y: 0.52, color: tint(c, -0.07), r: 0 });
    gable(b, 1.0, 0.8, 0.32, 0.76, '#fff3e0');
    b.box(0.2, 0.26, 0.02, { x: 0.16, y: 0.46, z: 0.33, color: '#5a4052', r: 0.06 });
    b.box(0.2, 0.16, 0.02, { x: -0.2, y: 0.56, z: 0.33, color: '#8fd8f2', finish: 'gloss', r: 0.01 });
    b.box(0.18, 0.025, 0.42, { x: 0.16, y: 0.16, z: 0.34, rx: 0.72, color: WOOD.honey, r: 0.005 });
  }),
  tractor: item('Tractor', 'metal', [1.1, 1.4, 1.7], ['#ee4f4a', '#4fae5a', '#4a9fe0'], (b, c) => {
    for (const s of [-1, 1]) {
      wheel(b, s * 0.42, 0.42, -0.4, 0.42, 0.22, '#ffd23d');
      wheel(b, s * 0.36, 0.24, 0.6, 0.24, 0.16, '#ffd23d');
      b.box(0.24, 0.05, 0.6, { x: s * 0.42, y: 0.87, z: -0.4, color: c, r: 0.02, finish: 'gloss' });
    }
    b.box(0.46, 0.4, 0.95, { y: 0.62, z: 0.36, color: c, r: 0.07, finish: 'gloss' });
    b.box(0.56, 0.2, 0.6, { y: 0.5, z: -0.35, color: tint(c, -0.08), r: 0.03, finish: 'gloss' });
    b.box(0.34, 0.24, 0.02, { y: 0.62, z: 0.845, color: '#5a5166', r: 0.02 });
    for (const s of [-1, 1]) b.sphere(0.055, { x: s * 0.14, y: 0.74, z: 0.84, sz: 0.5, color: '#fff3b0', finish: 'gloss', seg: 10 });
    b.cyl(0.024, 0.024, 0.34, { x: 0.12, y: 0.96, z: 0.6, color: '#5a5166', finish: 'metal', seg: 8 });
    b.box(0.34, 0.08, 0.3, { y: 0.66, z: -0.42, color: '#5a4052', r: 0.03 });
    b.torus(0.12, 0.018, { y: 0.92, z: -0.1, rx: -1.0, color: '#4a4258', seg: 18 });
    for (const s of [-1, 1]) for (const z of [-0.68, -0.08]) b.cyl(0.018, 0.018, 0.56, { x: s * 0.26, y: 1.07, z, color: '#fffaf2', seg: 6 });
    b.box(0.66, 0.05, 0.78, { y: 1.36, z: -0.38, color: '#fffaf2', r: 0.02, finish: 'gloss' });
  }),
  football: item('Ball', 'plastic', [0.28, 0.28, 0.28], ['#ffffff', '#ffd23d', '#ff9fc0'], (b, c) => {
    b.sphere(0.135, { y: 0.135, color: c, finish: 'gloss', seg: 16 });
    for (const [x, y, z] of [[0, 1, 0.1], [0.8, 0.35, 0.5], [-0.75, 0.3, 0.55], [0.1, -0.2, 0.97], [0, 0.5, 0.86]] as const) b.sphere(0.042, { x: x * 0.105, y: 0.135 + y * 0.105, z: z * 0.105, color: c === '#ffffff' ? '#4a4258' : '#ffffff', finish: 'gloss', seg: 7 });
  }),
  bicycle: item('Bicycle', 'metal', [1.42, 0.86, 0.46], ['#3fbf9a', '#ff7fa3', '#4a9fe0', '#ffb02e'], (b, c) => {
    hoop(b, -0.44, 0.27, 0, 0.245);
    hoop(b, 0.44, 0.27, 0, 0.245);
    const bar = (x0: number, y0: number, x1: number, y1: number) => b.tube([v3(x0, y0, 0), v3((x0 + x1) / 2, (y0 + y1) / 2, 0), v3(x1, y1, 0)], 0.019, { color: c, finish: 'gloss', seg: 5 });
    bar(-0.44, 0.27, -0.14, 0.66);
    bar(-0.44, 0.27, -0.03, 0.25);
    bar(-0.14, 0.66, -0.03, 0.25);
    bar(-0.12, 0.6, 0.3, 0.64);
    bar(-0.03, 0.25, 0.32, 0.58);
    bar(0.44, 0.27, 0.28, 0.82);
    b.box(0.24, 0.05, 0.13, { x: -0.16, y: 0.71, color: '#6b4630', r: 0.022 });
    b.cyl(0.013, 0.013, 0.4, { x: 0.27, y: 0.84, rx: PI / 2, color: '#fffaf2', finish: 'metal', seg: 7 });
    for (const s of [-1, 1]) b.capsule(0.02, 0.06, { x: 0.27, y: 0.84, z: s * 0.18, rx: PI / 2, color: '#6b4630' });
    b.box(0.2, 0.16, 0.26, { x: 0.45, y: 0.68, color: '#d9a566', r: 0.03 });
    for (let i = 0; i < 4; i++) flower(b, 0.4 + (i % 2) * 0.1, 0.79 + (i % 3) * 0.02, -0.06 + Math.floor(i / 2) * 0.12, 0.045, ['#ffffff', '#ffd94a', '#ff9fc0', '#c8a8ff'][i]);
    b.torus(0.06, 0.01, { x: -0.03, y: 0.25, z: 0.04, color: '#8a8398', finish: 'metal', seg: 14 });
    b.cyl(0.01, 0.01, 0.26, { x: 0.02, y: 0.13, z: 0.1, rx: -0.5, color: '#8a8398', seg: 5 });
  }),
  scooter: item('Scooter', 'metal', [0.78, 0.84, 0.4], ['#ff7fa3', '#4fc0f0', '#8a62d8'], (b, c) => {
    hoop(b, -0.3, 0.08, 0, 0.065, '#4a4258', 3);
    hoop(b, 0.3, 0.08, 0, 0.065, '#4a4258', 3);
    b.box(0.54, 0.035, 0.12, { x: -0.04, y: 0.11, color: c, r: 0.015, finish: 'gloss' });
    b.cyl(0.018, 0.018, 0.74, { x: 0.26, y: 0.46, rz: 0.12, color: PAL.silver, finish: 'metal', seg: 8 });
    b.cyl(0.014, 0.014, 0.32, { x: 0.21, y: 0.82, rx: PI / 2, color: c, finish: 'gloss', seg: 8 });
    for (const s of [-1, 1]) b.capsule(0.02, 0.05, { x: 0.21, y: 0.82, z: s * 0.15, rx: PI / 2, color: '#fffaf2' });
  }),
};

export const ANIMALS: Record<string, ItemDef> = {
  chicken: item('Chicken', 'soft', [0.32, 0.46, 0.5], ['#ffffff', '#d98a4a', '#ffd94a'], (b, c) => {
    b.sphere(0.14, { y: 0.2, sz: 1.2, sy: 0.95, color: c, finish: 'fabric', seg: 13 });
    b.sphere(0.085, { y: 0.34, z: 0.12, color: c, finish: 'fabric', seg: 11 });
    for (let i = 0; i < 3; i++) b.sphere(0.026, { y: 0.42 + (i === 1 ? 0.01 : 0), z: 0.08 + i * 0.035, color: '#ee3f4a', seg: 6 });
    b.cone(0.024, 0.05, { y: 0.335, z: 0.215, rx: PI / 2, color: '#ffa52e', seg: 6 });
    eyes(b, 0.36, 0.185, 0.04, 0.013);
    for (let i = 0; i < 3; i++) b.sphere(0.06, { y: 0.27 + i * 0.03, z: -0.17 - i * 0.012, x: (i - 1) * 0.03, sx: 0.5, color: tint(c, -0.05), seg: 7 });
    for (const s of [-1, 1]) {
      b.sphere(0.08, { x: s * 0.125, y: 0.21, z: -0.01, sx: 0.35, sz: 1.2, color: tint(c, -0.05), finish: 'fabric', seg: 9 });
      b.cyl(0.01, 0.01, 0.09, { x: s * 0.05, y: 0.045, color: '#ffa52e', seg: 5 });
      b.box(0.05, 0.012, 0.06, { x: s * 0.05, y: 0.006, z: 0.015, color: '#ffa52e', r: 0 });
    }
  }),
  sheep: item('Sheep', 'soft', [0.58, 0.7, 0.84], ['#fffaf2', '#e6dcf5'], (b, c) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(0.045, 0.04, 0.26, { x: sx * 0.14, y: 0.13, z: sz * 0.2, color: '#5a4a5e', seg: 8 });
    b.sphere(0.24, { y: 0.4, sz: 1.35, color: c, finish: 'fabric', seg: 13 });
    for (let i = 0; i < 14; i++) b.sphere(0.115, { x: Math.cos(i * 2.4) * 0.17, y: 0.38 + ((i * 5) % 7) * 0.032, z: -0.24 + ((i * 3) % 8) * 0.066, color: i % 2 ? c : tint(c, -0.02), finish: 'fabric', seg: 8 });
    b.sphere(0.115, { y: 0.5, z: 0.36, sy: 1.1, color: '#6a586e', finish: 'fabric', seg: 12 });
    b.sphere(0.09, { y: 0.61, z: 0.33, color: c, finish: 'fabric', seg: 9 });
    for (const s of [-1, 1]) b.sphere(0.055, { x: s * 0.13, y: 0.53, z: 0.32, sx: 1.3, sy: 0.55, rz: -s * 0.4, color: '#6a586e', seg: 7 });
    eyes(b, 0.52, 0.455, 0.045, 0.018);
  }),
  cow: item('Cow', 'soft', [0.54, 1.04, 1.1], ['#ffffff', '#e0a878'], (b, c) => {
    const h = beast(b, { c, body: [0.5, 0.48, 0.86], leg: 0.28, legR: 0.075, neck: 0.04, head: 0.17, snout: '#ffc3cf', snoutR: 0.125, ear: 'flop', earC: '#6a586e', tail: 'thin' });
    for (const [x, y, z, r] of [[0.2, 0.62, 0.05, 0.13], [-0.19, 0.56, -0.2, 0.14], [0.13, 0.7, -0.24, 0.1], [-0.12, 0.74, 0.14, 0.09]] as const) b.sphere(r, { x, y, z, sx: 0.55, color: c === '#ffffff' ? '#5a4a5e' : '#fffaf2', finish: 'fabric', seg: 9 });
    for (const s of [-1, 1]) b.cone(0.03, 0.1, { x: s * 0.09, y: h.y + 0.19, z: h.z, rz: -s * 0.4, color: '#f2dcb0', seg: 7 });
    b.torus(0.1, 0.012, { y: h.y - 0.19, z: h.z - 0.02, rx: 1.2, color: '#ee4f5c', seg: 16 });
    b.sphere(0.036, { y: h.y - 0.22, z: h.z + 0.08, color: PAL.gold, finish: 'metal', seg: 9 });
  }),
  pig: item('Pig', 'soft', [0.44, 0.74, 0.84], ['#ffb3c4', '#f2c49a'], (b, c) => {
    const h = beast(b, { c, body: [0.44, 0.4, 0.62], leg: 0.13, legR: 0.06, head: 0.155, ear: 'point', tail: 'none' });
    b.cyl(0.065, 0.07, 0.07, { y: h.y - 0.03, z: h.z + 0.16, rx: PI / 2, color: tint(c, -0.07), seg: 14 });
    for (const s of [-1, 1]) b.sphere(0.014, { x: s * 0.024, y: h.y - 0.03, z: h.z + 0.197, sz: 0.4, color: '#a85a6a', seg: 6 });
    b.torus(0.035, 0.011, { y: 0.4, z: -0.32, ry: PI / 2, color: tint(c, -0.06), seg: 12 });
  }),
  fox: item('Fox', 'soft', [0.28, 0.6, 0.92], ['#f2894a', '#c9d3ea'], (b, c) => {
    const h = beast(b, { c, body: [0.28, 0.28, 0.5], leg: 0.13, legR: 0.045, legC: '#5a4a5e', head: 0.135, snout: '#ffffff', snoutR: 0.085, ear: 'point', tail: 'none' });
    b.capsule(0.075, 0.22, { y: 0.33, z: -0.34, rx: -0.9, color: c, finish: 'fabric' });
    b.sphere(0.07, { y: 0.44, z: -0.45, color: '#ffffff', finish: 'fabric', seg: 9 });
    b.sphere(0.022, { y: h.y - 0.015, z: h.z + 0.165, color: '#3a2f3f', finish: 'gloss', seg: 7 });
  }),
  hedgehog: item('Hedgehog', 'soft', [0.32, 0.32, 0.46], ['#9a6f52', '#b98a9a'], (b, c) => {
    b.sphere(0.12, { y: 0.12, z: 0.06, sz: 1.3, color: '#f6e0c0', finish: 'fabric', seg: 11 });
    b.sphere(0.135, { y: 0.14, z: -0.04, sz: 1.15, color: c, seg: 12 });
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4;
      const t = 0.25 + (i / 26) * 1.15;
      b.cone(0.022, 0.085, { x: Math.sin(t) * Math.cos(a) * 0.13, y: 0.14 + Math.cos(t) * 0.13, z: -0.05 + Math.sin(t) * Math.sin(a) * 0.15, rx: Math.sin(t) * Math.sin(a), rz: -Math.sin(t) * Math.cos(a), color: i % 2 ? tint(c, 0.08) : tint(c, -0.06), seg: 4 });
    }
    eyes(b, 0.15, 0.185, 0.045, 0.014);
    b.sphere(0.022, { y: 0.11, z: 0.215, color: EYEBLACK, finish: 'gloss', seg: 7 });
  }),
  snail: item('Snail', 'soft', [0.12, 0.34, 0.4], ['#ff9fc0', '#8fd3c4', '#c8a8ff'], (b, c) => {
    b.capsule(0.055, 0.26, { y: 0.055, z: 0.02, rx: PI / 2, color: '#f6dfc0', finish: 'gloss' });
    b.capsule(0.045, 0.12, { y: 0.14, z: 0.165, rx: 0.2, color: '#f6dfc0', finish: 'gloss' });
    b.torus(0.075, 0.06, { y: 0.17, z: -0.04, ry: PI / 2, color: c, finish: 'gloss', seg: 20 });
    b.torus(0.038, 0.036, { x: 0.03, y: 0.17, z: -0.04, ry: PI / 2, color: tint(c, 0.08), finish: 'gloss', seg: 14 });
    for (const s of [-1, 1]) {
      b.cyl(0.007, 0.007, 0.08, { x: s * 0.03, y: 0.26, z: 0.18, rz: -s * 0.25, color: '#f6dfc0', seg: 5 });
      b.sphere(0.017, { x: s * 0.04, y: 0.31, z: 0.18, color: EYEBLACK, finish: 'gloss', seg: 7 });
    }
    cheeks(b, 0.18, 0.205, 0.035, 0.013);
  }),
  ladybug: item('Ladybird', 'soft', [0.24, 0.2, 0.34], ['#ee3f4a', '#ffb02e'], (b, c) => {
    b.sphere(0.12, { y: 0.09, z: -0.02, sy: 0.85, sz: 1.1, theta: [0, PI * 0.55], color: c, finish: 'gloss', seg: 14 });
    b.box(0.008, 0.2, 0.24, { y: 0.09, z: -0.02, color: EYEBLACK, r: 0 });
    b.sphere(0.07, { y: 0.085, z: 0.115, color: EYEBLACK, finish: 'gloss', seg: 10 });
    for (const s of [-1, 1]) {
      for (const [y, z] of [[0.16, -0.02], [0.12, 0.05], [0.12, -0.09]] as const) b.sphere(0.022, { x: s * (0.05 + (0.16 - y) * 0.9), y, z, color: EYEBLACK, seg: 6 });
      b.sphere(0.018, { x: s * 0.03, y: 0.11, z: 0.17, color: '#ffffff', seg: 6 });
      b.cyl(0.004, 0.004, 0.07, { x: s * 0.03, y: 0.16, z: 0.14, rz: -s * 0.5, color: EYEBLACK, seg: 4 });
    }
  }),
  robin: item('Little Bird', 'soft', [0.2, 0.26, 0.34], ['#6fb4f2', '#ff8a5a', '#ffd94a'], (b, c) => {
    b.sphere(0.085, { y: 0.11, sz: 1.2, color: c, finish: 'fabric', seg: 11 });
    b.sphere(0.066, { y: 0.095, z: 0.045, color: '#fffaf2', finish: 'fabric', seg: 9 });
    b.sphere(0.062, { y: 0.2, z: 0.05, color: c, finish: 'fabric', seg: 10 });
    b.cone(0.016, 0.04, { y: 0.195, z: 0.125, rx: PI / 2, color: '#ffa52e', seg: 6 });
    eyes(b, 0.215, 0.1, 0.028, 0.01);
    b.box(0.05, 0.015, 0.12, { y: 0.125, z: -0.13, rx: 0.35, color: tint(c, -0.08), r: 0.004 });
    for (const s of [-1, 1]) {
      b.sphere(0.055, { x: s * 0.075, y: 0.12, z: -0.01, sx: 0.35, sz: 1.3, color: tint(c, -0.07), seg: 8 });
      b.cyl(0.005, 0.005, 0.04, { x: s * 0.025, y: 0.02, color: '#ffa52e', seg: 4 });
    }
  }, { mount: 'surface' }),
  duckling: item('Duck', 'soft', [0.28, 0.36, 0.46], ['#ffffff', '#ffd23d', '#6a9a6a'], (b, c) => {
    const body = c === '#6a9a6a' ? '#b98a6a' : c;
    b.sphere(0.125, { y: 0.14, sz: 1.35, sy: 0.85, color: body, finish: 'fabric', seg: 12 });
    b.sphere(0.075, { y: 0.28, z: 0.12, color: c, finish: 'fabric', seg: 11 });
    b.cyl(0.05, 0.06, 0.1, { y: 0.21, z: 0.1, color: c === '#6a9a6a' ? '#ffffff' : c, seg: 10 });
    b.box(0.07, 0.022, 0.07, { y: 0.265, z: 0.2, color: '#ffa52e', r: 0.01 });
    eyes(b, 0.295, 0.18, 0.036, 0.012);
    b.cone(0.05, 0.1, { y: 0.2, z: -0.17, rx: -1.0, color: body, seg: 7 });
    for (const s of [-1, 1]) {
      b.sphere(0.075, { x: s * 0.11, y: 0.15, z: -0.01, sx: 0.35, sz: 1.3, sy: 0.8, color: tint(body, -0.05), seg: 8 });
      b.box(0.06, 0.014, 0.08, { x: s * 0.05, y: 0.007, z: 0.03, color: '#ffa52e', r: 0 });
    }
  }),
};
const EYEBLACK = '#2a1f36';

export const CAMP: Record<string, ItemDef> = {
  tent: item('Tent', 'textile', [1.78, 1.48, 1.86], ['#ff9a4a', '#4fb3a8', '#8a7af0', '#f2688f'], (b, c) => {
    const s = new THREE.Shape();
    s.moveTo(-0.84, 0);
    s.lineTo(0.84, 0);
    s.lineTo(0, 1.34);
    s.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-0.7, 0.05);
    hole.lineTo(0, 1.2);
    hole.lineTo(0.7, 0.05);
    hole.closePath();
    s.holes.push(hole);
    b.shape(s, 1.7, { z: 0, color: c, top: tint(c, 0.08), bevel: 0, finish: 'fabric' });
    const back = new THREE.Shape();
    back.moveTo(-0.72, 0.03);
    back.lineTo(0.72, 0.03);
    back.lineTo(0, 1.22);
    back.closePath();
    b.shape(back, 0.02, { z: -0.8, color: tint(c, -0.12), bevel: 0, finish: 'fabric' });
    b.box(1.45, 0.03, 1.62, { y: 0.02, color: tint(c, -0.16), r: 0.01, finish: 'fabric' });
    // the flaps, folded back
    for (const k of [-1, 1]) b.cone(0.12, 1.02, { x: k * 0.52, y: 0.5, z: 0.86, rz: k * 0.56, sz: 0.3, color: '#fffaf2', finish: 'fabric', seg: 7 });
    b.cyl(0.026, 0.026, 1.86, { y: 1.35, rx: PI / 2, color: '#fffaf2', seg: 8 });
    b.box(1.0, 0.12, 0.7, { y: 0.09, z: -0.25, color: '#fff3e0', r: 0.05, finish: 'fabric' });
    b.box(0.4, 0.1, 0.24, { y: 0.17, z: -0.5, color: PAL.sky, r: 0.045, finish: 'fabric' });
    for (const k of [-1, 1]) for (const z of [-0.86, 0.86]) b.cone(0.018, 0.09, { x: k * 0.86, y: 0.045, z, color: WOOD.honey, seg: 5 });
    b.cone(0.05, 0.12, { y: 1.42, z: 0.86, rz: PI / 2, color: '#ffd94a', seg: 4 });
  }),
  sleepingBag: item('Sleeping Bag', 'textile', [0.64, 0.18, 1.48], ['#4fb3a8', '#ff9a4a', '#c07af0'], (b, c) => {
    b.box(0.62, 0.15, 1.24, { y: 0.08, z: 0.12, color: c, r: 0.07, finish: 'fabric' });
    b.box(0.63, 0.05, 0.3, { y: 0.15, z: -0.38, color: tint(c, 0.16), r: 0.02, finish: 'fabric' });
    b.box(0.56, 0.12, 0.3, { y: 0.08, z: -0.58, color: '#fffaf2', r: 0.055, finish: 'fabric' });
    for (let i = 0; i < 4; i++) b.box(0.625, 0.155, 0.016, { y: 0.08, z: -0.05 + i * 0.22, color: tint(c, -0.08), r: 0.006, seg: 1 });
  }),
  campfire: item('Camp Fire', 'wood', [0.84, 0.64, 0.86], ['#ff9a2e'], (b, c) => {
    for (let i = 0; i < 9; i++) b.sphere(0.095, { x: Math.cos(i * 0.698) * 0.34, y: 0.05, z: Math.sin(i * 0.698) * 0.34, sy: 0.75, color: tint('#c3bccb', (i % 3) * 0.03 - 0.03), seg: 7 });
    for (let i = 0; i < 5; i++) b.cyl(0.036, 0.042, 0.46, { x: Math.cos(i * 1.257) * 0.1, y: 0.15, z: Math.sin(i * 1.257) * 0.1, rz: Math.cos(i * 1.257) * 0.95, rx: -Math.sin(i * 1.257) * 0.95, color: '#8a5a3f', seg: 7 });
    b.cone(0.17, 0.46, { y: 0.4, color: c, top: '#ffd94a', finish: 'glow', tag: 'glow', seg: 9 });
    b.cone(0.1, 0.3, { x: 0.1, y: 0.32, z: 0.07, rz: -0.12, color: '#ff6a3a', top: '#ffb84a', finish: 'glow', tag: 'glow', seg: 8 });
    b.cone(0.09, 0.26, { x: -0.1, y: 0.3, z: 0.05, rz: 0.14, color: '#ff6a3a', top: '#ffb84a', finish: 'glow', tag: 'glow', seg: 8 });
    b.cone(0.07, 0.24, { y: 0.32, z: 0.12, color: '#fff0a8', finish: 'glow', tag: 'glow', seg: 8 });
  }, { glow: true, light: '#ffae5a', anim: 'flicker' }),
  backpack: item('Backpack', 'textile', [0.5, 0.62, 0.3], ['#ee5a5a', '#4a9fe0', '#5fae6b'], (b, c) => {
    b.box(0.36, 0.44, 0.22, { y: 0.23, color: c, r: 0.09, finish: 'fabric' });
    b.box(0.28, 0.2, 0.1, { y: 0.15, z: 0.13, color: tint(c, 0.07), r: 0.04, finish: 'fabric' });
    b.box(0.37, 0.13, 0.24, { y: 0.41, z: 0.01, color: tint(c, -0.07), r: 0.05, finish: 'fabric' });
    b.cyl(0.075, 0.075, 0.44, { y: 0.53, rz: PI / 2, color: '#ffd94a', finish: 'fabric', seg: 14 });
    for (const s of [-1, 1]) {
      b.box(0.03, 0.17, 0.012, { x: s * 0.1, y: 0.38, z: 0.135, color: '#fffaf2', r: 0 });
      b.box(0.09, 0.2, 0.13, { x: s * 0.2, y: 0.14, color: tint(c, -0.05), r: 0.035, finish: 'fabric' });
    }
  }),
  campChair: item('Camp Chair', 'textile', [0.62, 0.88, 0.5], ['#4a9fe0', '#ee6a5a', '#5fb98a', '#ffb84a'], (b, c) => {
    for (const s of [-1, 1]) {
      b.cyl(0.014, 0.014, 0.6, { x: s * 0.26, y: 0.26, rx: 0.62, color: '#5a5166', seg: 6 });
      b.cyl(0.014, 0.014, 0.6, { x: s * 0.26, y: 0.26, rx: -0.62, color: '#5a5166', seg: 6 });
      b.cyl(0.014, 0.014, 0.5, { x: s * 0.26, y: 0.62, z: -0.2, rx: -0.14, color: '#5a5166', seg: 6 });
      b.box(0.07, 0.03, 0.44, { x: s * 0.27, y: 0.56, z: 0.02, color: tint(c, -0.1), r: 0.01 });
    }
    b.box(0.5, 0.04, 0.42, { y: 0.4, z: 0.02, rx: -0.08, color: c, r: 0.015, finish: 'fabric' });
    b.box(0.5, 0.4, 0.035, { y: 0.62, z: -0.215, rx: -0.14, color: c, top: tint(c, 0.08), r: 0.015, finish: 'fabric' });
  }),
  campStove: item('Camp Stove', 'metal', [0.44, 0.26, 0.34], ['#ee5a52', '#4fb3a8'], (b, c) => {
    b.box(0.42, 0.09, 0.32, { y: 0.05, color: c, r: 0.02, finish: 'gloss' });
    b.cyl(0.1, 0.1, 0.02, { x: -0.07, y: 0.105, color: '#4a4258', seg: 14 });
    b.lathe([[0.001, 0.12], [0.12, 0.12], [0.125, 0.26], [0.115, 0.26], [0.11, 0.24], [0.001, 0.24]], { x: -0.07, color: '#cfd5e2', finish: 'metal', seg: 18 });
    b.cyl(0.11, 0.11, 0.01, { x: -0.07, y: 0.245, color: '#ff9a4a', seg: 16 });
    b.cyl(0.012, 0.012, 0.18, { x: 0.13, y: 0.22, rz: PI / 2, color: '#4a4258', seg: 7 });
    for (const x of [0.1, 0.16]) b.cyl(0.018, 0.018, 0.02, { x, y: 0.055, z: 0.165, rx: PI / 2, color: '#fffaf2', seg: 8 });
  }, { mount: 'surface' }),
  thermos: item('Thermos', 'metal', [0.22, 0.38, 0.14], ['#ef6a5a', '#4fb3a8', '#ffc23d'], (b, c) => {
    b.cyl(0.07, 0.07, 0.24, { y: 0.13, color: c, finish: 'gloss', seg: 16 });
    b.cyl(0.071, 0.071, 0.03, { y: 0.16, color: '#fffaf2', finish: 'gloss', seg: 16 });
    b.cyl(0.055, 0.066, 0.04, { y: 0.27, color: '#cfd5e2', finish: 'metal', seg: 16 });
    b.cyl(0.052, 0.052, 0.08, { y: 0.33, color: '#fffaf2', finish: 'gloss', seg: 16 });
    b.torus(0.05, 0.01, { x: 0.075, y: 0.13, color: tint(c, -0.08), seg: 12 });
  }, { mount: 'surface' }),
  marshmallows: item('Marshmallows', 'soft', [0.4, 0.34, 0.14], ['#ffd3df', '#cfe8ff'], (b, c) => {
    b.box(0.2, 0.2, 0.12, { x: -0.05, y: 0.1, color: c, top: tint(c, 0.05), r: 0.04, finish: 'gloss' });
    b.box(0.14, 0.08, 0.01, { x: -0.05, y: 0.1, z: 0.062, color: '#ffffff', r: 0.01 });
    for (let i = 0; i < 3; i++) {
      b.cyl(0.005, 0.005, 0.32, { x: 0.09 + i * 0.022, y: 0.16, rz: -0.3 - i * 0.16, color: WOOD.honey, seg: 5 });
      b.cyl(0.026, 0.026, 0.04, { x: 0.13 + i * 0.045, y: 0.3 - i * 0.03, rz: -0.3 - i * 0.16, color: '#ffffff', seg: 10 });
    }
  }, { mount: 'surface' }),
  binoculars: item('Binoculars', 'plastic', [0.26, 0.16, 0.24], ['#4a4a6a', '#5f8f6a'], (b, c) => {
    for (const s of [-1, 1]) {
      b.cyl(0.05, 0.062, 0.16, { x: s * 0.07, y: 0.065, z: 0, rx: PI / 2, color: c, finish: 'satin', seg: 14 });
      b.cyl(0.048, 0.048, 0.01, { x: s * 0.07, y: 0.065, z: 0.083, rx: PI / 2, color: '#8fd8f2', finish: 'gloss', seg: 14 });
      b.cyl(0.034, 0.04, 0.05, { x: s * 0.06, y: 0.065, z: -0.09, rx: PI / 2, color: '#2a2440', seg: 12 });
    }
    b.box(0.06, 0.05, 0.08, { y: 0.075, color: tint(c, -0.06), r: 0.015 });
    b.torus(0.09, 0.008, { x: 0.02, y: 0.1, z: -0.06, rx: -1.1, color: '#c98a4a', seg: 16 });
  }, { mount: 'surface' }),
  canoe: item('Canoe', 'wood', [0.72, 0.38, 2.22], ['#ee5a52', '#4fb3a8', '#ffb84a'], (b, c) => {
    b.sphere(0.5, { y: 0.3, sx: 0.68, sy: 0.6, sz: 2.12, theta: [PI / 2, PI / 2], color: c, finish: 'gloss', seg: 20 });
    b.sphere(0.48, { y: 0.31, sx: 0.62, sy: 0.4, sz: 2.05, theta: [PI / 2, PI / 2], color: '#e6bd82', seg: 18 });
    b.torus(0.5, 0.022, { y: 0.3, rx: PI / 2, sx: 0.68, sy: 2.12, color: '#fffaf2', finish: 'gloss', seg: 32 });
    for (const z of [-0.45, 0.45]) b.box(0.56, 0.03, 0.16, { y: 0.28, z, color: WOOD.honey, r: 0.01 });
    b.cyl(0.016, 0.016, 1.2, { x: 0.05, y: 0.35, z: 0, rx: PI / 2, ry: 0.12, color: WOOD.walnut, seg: 7 });
    b.box(0.13, 0.02, 0.26, { x: 0.12, y: 0.35, z: 0.66, ry: 0.12, color: '#ffd94a', r: 0.008 });
  }),
  fishingRod: item('Fishing Rod', 'wood', [0.38, 1.32, 0.26], ['#4a9fe0', '#ee5a52'], (b, c) => {
    b.cyl(0.13, 0.11, 0.24, { y: 0.12, color: c, finish: 'gloss', seg: 16 });
    b.cyl(0.115, 0.115, 0.01, { y: 0.225, color: '#8fd8f2', finish: 'gloss', seg: 16 });
    for (const s of [-1, 1]) {
      b.cyl(0.006, 0.014, 1.2, { x: s * 0.1, y: 0.72, rz: -s * 0.12, color: WOOD.walnut, seg: 6 });
      b.cyl(0.036, 0.036, 0.03, { x: s * 0.07, y: 0.46, z: 0.03, rx: PI / 2, color: '#5a5166', finish: 'metal', seg: 12 });
    }
    b.cyl(0.003, 0.003, 0.5, { x: 0.175, y: 1.06, color: '#ffffff', seg: 3 });
    b.sphere(0.028, { x: 0.175, y: 0.8, color: '#ee3f4a', finish: 'gloss', seg: 8 });
  }),
  firewood: item('Firewood', 'wood', [0.64, 0.44, 0.42], [BARK, '#8f6a58'], (b, c) => {
    const at: [number, number][] = [[-0.24, 0.08], [-0.08, 0.08], [0.08, 0.08], [0.24, 0.08], [-0.16, 0.22], [0, 0.22], [0.16, 0.22], [-0.08, 0.36], [0.08, 0.36]];
    at.forEach(([x, y], i) => {
      b.cyl(0.078, 0.078, 0.4, { x, y, rx: PI / 2, color: tint(c, (i % 3) * 0.03 - 0.03), seg: 10 });
      b.cyl(0.064, 0.064, 0.41, { x, y, rx: PI / 2, color: '#f0d3a4', seg: 10 });
      b.torus(0.03, 0.005, { x, y, z: 0.206, color: '#cfa56c', seg: 10 });
    });
  }),
  signPost: item('Signpost', 'wood', [0.86, 1.28, 0.18], [WOOD.honey, '#8fd3c4', '#ffb3c8'], (b, c) => {
    b.cyl(0.04, 0.05, 1.28, { y: 0.64, color: WOOD.walnut, seg: 9 });
    ([[1.12, 1, 0.1, c], [0.88, -1, -0.12, tint(c, 0.06)], [0.64, 1, 0.05, tint(c, -0.04)]] as const).forEach(([y, s, ry, col], i) => {
      b.box(0.48, 0.17, 0.035, { x: s * 0.1, y, z: 0.05, ry, color: col, r: 0.012 });
      b.box(0.12, 0.12, 0.035, { x: s * 0.34, y, z: 0.05 - s * ry * 0.2, ry, rz: PI / 4, color: col, r: 0.008 });
      b.box(0.26 - i * 0.04, 0.025, 0.008, { x: s * 0.08, y, z: 0.072, ry, color: '#6b4630', r: 0 });
    });
    tuft(b, 0.08, 0, 0.09);
  }),
  camper: item('Camper Van', 'metal', [2.66, 1.94, 1.78], ['#6fc4c0', '#ff9fb5', '#ffc25a'], (b, c) => {
    for (const x of [-0.82, 0.82]) for (const s of [-1, 1]) {
      b.cyl(0.26, 0.26, 0.2, { x, y: 0.26, z: s * 0.52, rx: PI / 2, color: '#4a4258', seg: 20 });
      b.cyl(0.15, 0.15, 0.22, { x, y: 0.26, z: s * 0.52, rx: PI / 2, color: '#fffaf2', finish: 'gloss', seg: 16 });
      b.cyl(0.06, 0.06, 0.24, { x, y: 0.26, z: s * 0.52, rx: PI / 2, color: PAL.silver, finish: 'metal', seg: 12 });
    }
    b.box(2.6, 0.62, 1.2, { y: 0.6, color: c, r: 0.16, seg: 3, finish: 'gloss' });
    b.box(2.5, 0.76, 1.16, { y: 1.22, color: '#fffaf2', r: 0.2, seg: 3, finish: 'gloss' });
    b.box(2.62, 0.05, 1.215, { y: 0.92, color: '#fffaf2', r: 0.02, finish: 'gloss' });
    for (const [x, w] of [[-0.78, 0.5], [0, 0.56], [0.86, 0.42]] as const) b.box(w, 0.36, 0.03, { x, y: 1.26, z: 0.575, color: '#a8e0f2', finish: 'gloss', r: 0.05 });
    b.box(0.03, 0.4, 0.86, { x: 1.245, y: 1.24, color: '#a8e0f2', finish: 'gloss', r: 0.06 });
    b.box(0.52, 0.72, 0.02, { x: 0.02, y: 0.68, z: 0.605, color: tint(c, 0.05), r: 0.03, finish: 'gloss' });
    b.box(0.08, 0.02, 0.03, { x: 0.18, y: 0.76, z: 0.62, color: PAL.silver, finish: 'metal', r: 0 });
    for (const s of [-1, 1]) {
      b.cyl(0.1, 0.1, 0.04, { x: 1.29, y: 0.66, z: s * 0.4, rz: PI / 2, color: '#fff6d0', finish: 'gloss', seg: 16 });
      b.box(0.1, 0.08, 0.02, { x: 0, y: 1.27 + s * 0.09, z: 0.596, color: PAL.rose, r: 0 });
    }
    b.box(0.08, 0.1, 1.1, { x: 1.3, y: 0.36, color: PAL.silver, finish: 'metal', r: 0.03 });
    awning(b, 1.3, 0.62, 1.5, 0.84, c);
    for (const x of [-0.6, 0.6]) b.cyl(0.012, 0.012, 1.36, { x, y: 0.68, z: 1.1, color: '#fffaf2', seg: 5 });
    b.box(1.5, 0.1, 0.8, { x: -0.2, y: 1.68, color: '#e6bd82', r: 0.03 });
    b.box(0.5, 0.22, 0.4, { x: -0.55, y: 1.82, z: 0.05, color: '#b0764a', r: 0.04 });
    b.capsule(0.09, 1.1, { x: 0.12, y: 1.8, z: -0.24, rz: PI / 2, color: '#ffd94a', finish: 'gloss' });
  }),
};
