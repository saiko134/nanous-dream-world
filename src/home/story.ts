/**
 * What comes out of the story for his house (src/campaign): the nest of rope
 * in which five kittens slept, and the old weathercock of the harbour, with
 * the scratches still in it.
 */
import * as THREE from 'three';
import { mulberry32 } from '../core/util';
import { ITEMS } from '../games/dreamrooms/items';
import { PI, item } from '../games/dreamrooms/items/outkit';
import type { ItemDef } from '../games/dreamrooms/itemTypes';
import { ModelBuilder } from '../three/builder';

const TAU = PI * 2;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** a thick rope that goes round: three strands that turn about each other */
function rope(b: ModelBuilder, R: number, r: number, y: number, colors: string[], turns: number, sz = 0.86) {
  colors.forEach((color, k) => {
    const N = 90;
    const pts = Array.from({ length: N + 1 }, (_, i) => {
      const a = (i / N) * TAU;
      const q = a * turns + (k / colors.length) * TAU;
      const R2 = R + Math.cos(q) * r * 0.52;
      return v3(Math.cos(a) * R2, y + Math.sin(q) * r * 0.52, Math.sin(a) * R2 * sz);
    });
    b.tube(pts, r * 0.62, { color, finish: 'fabric', seg: 120 });
  });
}

const COPPER = '#d99a44';
export const STORY_ITEMS: Record<string, ItemDef> = {
  stNest: item('Nest of Rope', 'textile', [1.5, 0.56, 1.3], ['#cdac7e', '#3f66b4', '#f0e6d0'], (b) => {
    rope(b, 0.56, 0.125, 0.12, ['#a9865a', '#b8966a', '#c6a578'], 11);
    rope(b, 0.53, 0.115, 0.28, ['#bb9a6c', '#cdac7e', '#d9bb8f'], 11);
    rope(b, 0.5, 0.1, 0.42, ['#cbab7c', '#dcc096', '#e8cfa8'], 11);
    // the loose end, with a knot
    b.tube([v3(-0.5, 0.1, 0.34), v3(-0.56, 0.06, 0.48), v3(-0.44, 0.05, 0.6), v3(-0.24, 0.05, 0.6), v3(-0.16, 0.05, 0.63)], 0.045, { color: '#b8966a', finish: 'fabric', seg: 26 });
    b.sphere(0.064, { x: -0.16, y: 0.06, z: 0.63, color: '#c6a578', finish: 'fabric', seg: 14 });
    // an old blue jumper on the bottom, a bit of sail, and a patched cushion
    b.sphere(0.5, { y: 0.24, sy: 0.24, sz: 0.84, color: '#2f4e8c', top: '#4a6fb8', finish: 'fabric', seg: 28 });
    b.sphere(0.24, { x: -0.2, y: 0.33, z: -0.08, sy: 0.24, sz: 0.9, color: '#efe5ce', finish: 'fabric', seg: 20 });
    b.sphere(0.2, { x: 0.22, y: 0.33, z: -0.1, sy: 0.3, sz: 0.85, color: '#e0793c', top: '#f2a45c', finish: 'fabric', seg: 18 });
    // its sleeve hangs over the edge, with a striped cuff
    b.tube([v3(0.24, 0.33, 0.2), v3(0.4, 0.5, 0.34), v3(0.53, 0.45, 0.47), v3(0.6, 0.2, 0.53)], 0.082, { color: '#4068b2', finish: 'fabric', seg: 30 });
    for (let i = 0; i < 3; i++) b.torus(0.083 + i * 0.004, 0.021, { x: 0.598 + i * 0.004, y: 0.2 - i * 0.036, z: 0.53 + i * 0.006, rx: PI / 2 - 0.1, ry: 0.12, color: i % 2 ? '#3f66b4' : '#f3ead4', finish: 'fabric', seg: 18 });
    // five little dents where somebody sleeps, each in its own colour
    const five = ['#f0a04a', '#d9743a', '#6f8fa6', '#4a3a78', '#2f2547'];
    five.forEach((color, i) => {
      const a = 0.35 + (i / 4) * 2.4;
      b.sphere(0.034, { x: Math.cos(a) * 0.49, y: 0.5, z: Math.sin(a) * 0.49 * 0.86, sy: 0.7, color, finish: 'satin', seg: 12 });
    });
  }),
  stWeathercock: item(
    'The Old Weathercock',
    'metal',
    [1.1, 2.1, 1.1],
    [COPPER, '#3a4258', '#c9584a'],
    (b) => {
      // a ridge of the roof it stood on
      const gable = new THREE.Shape([new THREE.Vector2(-0.34, 0.04), new THREE.Vector2(0.34, 0.04), new THREE.Vector2(0, 0.4)]);
      b.shape(gable, 0.76, { ry: PI / 2, color: '#f0dcc0', bevel: 0.01 });
      b.box(0.86, 0.07, 0.78, { y: 0.035, color: '#7a5a48', r: 0.02, finish: 'satin' });
      const slope = Math.atan2(0.36, 0.34);
      for (const s of [-1, 1])
        for (let r = 0; r < 4; r++)
          for (let i = 0; i < 5; i++) {
            const k = 0.16 + r * 0.235;
            b.sphere(0.1, { x: -0.345 + i * 0.1725 + (r % 2 ? 0.02 : -0.02), y: 0.42 - k * 0.36, z: s * k * 0.36, sx: 0.9, sy: 0.34, sz: 0.86, rx: s * slope, color: (i * 2 + r) % 3 ? '#b5544a' : '#cf7060', finish: 'satin', seg: 14 });
          }
      b.capsule(0.062, 0.8, { y: 0.415, rz: PI / 2, color: '#93403a', finish: 'satin' });
      b.sphere(0.1, { y: 0.47, color: '#3a4258', finish: 'metal', seg: 18 });
      b.cyl(0.022, 0.032, 1.12, { y: 0.98, color: '#3a4258', finish: 'metal', seg: 12 });
      // the four winds
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU;
        const [x, z] = [Math.cos(a), Math.sin(a)];
        b.tube([v3(0, 0.98, 0), v3(x * 0.3, 0.98, z * 0.3)], 0.013, { color: '#3a4258', finish: 'metal', seg: 6 });
        b.sphere(0.034, { x: x * 0.33, y: 0.98, z: z * 0.33, color: i ? '#e8c67a' : '#d8455f', finish: 'metal', seg: 12 });
      }
      b.sphere(0.05, { y: 0.98, color: '#e8c67a', finish: 'metal', seg: 14 });
    },
    {
      anim: 'spin',
      post: (g) => {
        const b = new ModelBuilder(true);
        // an arrow, and a fat copper cockerel on it, with green in the folds
        b.capsule(0.015, 0.82, { rz: PI / 2, color: '#3a4258', finish: 'metal' });
        b.cone(0.05, 0.13, { x: 0.47, rz: -PI / 2, color: '#e8c67a', finish: 'metal', seg: 14 });
        for (const q of [-1, 1]) b.box(0.13, 0.07, 0.014, { x: -0.42, y: q * 0.03, rz: q * 0.5, color: '#e8c67a', finish: 'metal', r: 0.006 });
        b.sphere(0.2, { x: -0.01, y: 0.235, sx: 1.18, sz: 0.42, color: '#b87a2e', top: '#ffd27a', finish: 'metal', seg: 26 });
        b.sphere(0.13, { x: 0.13, y: 0.34, sy: 1.25, sz: 0.42, rz: -0.3, color: '#cf8f3a', top: '#ffd98a', finish: 'metal', seg: 20 });
        b.sphere(0.088, { x: 0.2, y: 0.49, sz: 0.56, color: '#dd9c44', top: '#ffe0a0', finish: 'metal', seg: 20 });
        b.cone(0.034, 0.1, { x: 0.305, y: 0.485, rz: -PI / 2, color: '#f2c04a', finish: 'metal', seg: 10 });
        for (const [x, y, r] of [[0.145, 0.57, 0.03], [0.19, 0.592, 0.036], [0.24, 0.575, 0.029]]) b.sphere(r, { x, y, sz: 0.5, color: '#c8473f', finish: 'satin', seg: 12 });
        b.sphere(0.03, { x: 0.25, y: 0.41, sz: 0.5, sy: 1.4, color: '#c8473f', finish: 'satin', seg: 12 });
        for (const q of [-1, 1]) b.sphere(0.013, { x: 0.225, y: 0.505, z: q * 0.046, color: '#2a2030', finish: 'gloss', seg: 8 });
        for (let i = 0; i < 6; i++) {
          const a = i * 0.21;
          b.tube([v3(-0.16, 0.27 + i * 0.008, 0), v3(-0.3 - i * 0.012, 0.3 + a * 0.16, 0), v3(-0.38 + i * 0.022, 0.34 + a * 0.34, 0), v3(-0.34 + i * 0.045, 0.3 + a * 0.43, 0)], 0.027, { color: ['#a86a2a', '#c9873a', '#5fa892', '#dd9c44', '#c9873a', '#ffcf7a'][i], finish: 'metal', seg: 18 });
        }
        for (const q of [-1, 1]) {
          for (let i = 0; i < 4; i++) b.capsule(0.022, 0.15 - i * 0.02, { x: -0.06 - i * 0.008, y: 0.285 - i * 0.04, z: q * (0.078 - i * 0.004), rz: PI / 2 + 0.24, sz: 0.5, color: i % 2 ? '#ffd27a' : '#5fa892', finish: 'metal' });
          // two small scratches: somebody touched the moon here
          for (const k of [0, 1]) b.capsule(0.0055, 0.05, { x: 0.095 + k * 0.026, y: 0.225, z: q * 0.083, rz: -0.35, color: '#fff3cf', finish: 'glow' });
        }
        const r = mulberry32(8);
        for (let i = 0; i < 9; i++) b.sphere(0.012 + r() * 0.012, { x: -0.16 + r() * 0.26, y: 0.13 + r() * 0.1, z: (r() < 0.5 ? -1 : 1) * 0.07, sz: 0.3, color: '#6fb8a2', finish: 'satin', seg: 8 });
        const t = b.build('cock');
        t.userData.tag = 'wind';
        for (const m of t.children) m.userData.tag = 'turns';
        t.position.y = 1.52;
        g.add(t);
      },
    },
  ),
};
Object.assign(ITEMS, STORY_ITEMS);
