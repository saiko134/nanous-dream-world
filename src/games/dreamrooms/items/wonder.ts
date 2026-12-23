/**
 * Things that only exist in a dream: Valentine's island, candy land, pirates,
 * space, the reef, the mushroom village, a (sweet) haunted garden, dinosaurs
 * and everything that floats on the clouds.
 */
import * as THREE from 'three';
import type { ItemDef } from '../itemTypes';
import { heartShape, starShape } from '../../../three/builder';
import { foliage, v3 } from './kit';
import { parrot } from './town';
import { beast, cheeks, EYE, eyes, flower, leaf, gable, INK, item, PAL, PI, tint, tuft, WOOD, type B } from './outkit';

const WHITE = '#fffaf2';
const PINK = '#ff8fae';
const RED = '#ea3f5f';

const heart = (b: B, s: number, d: number, x: number, y: number, z: number, c: string, o: object = {}) => b.shape(heartShape(s), d, { x, y, z, color: c, finish: 'gloss', bevel: Math.min(0.03, s * 0.12), curveSeg: 9, ...o });

export const LOVE: Record<string, ItemDef> = {
  heartArch: item('Heart Arch', 'plant', [1.92, 1.82, 0.38], ['#ff8fae', '#ea3f5f', '#ffffff'], (b, c) => {
    const n = 40;
    for (let i = 0; i < n; i++) {
      // walk round a heart, open at the foot
      const t = (0.07 + (i / (n - 1)) * 0.86) * PI * 2;
      const x = 16 * Math.sin(t) ** 3;
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      const px = -x * 0.054;
      const py = 1.06 + y * 0.055;
      b.sphere(0.1, { x: px, y: Math.max(0.08, py), z: 0, color: i % 3 ? '#8fcf87' : '#a8dba0', seg: 7 });
      if (i % 2) flower(b, px, Math.max(0.1, py), 0.11, 0.085, i % 4 === 1 ? c : '#ffd3df');
    }
    for (const s of [-1, 1]) {
      b.box(0.3, 0.26, 0.34, { x: s * 0.36, y: 0.13, color: WHITE, r: 0.03 });
      heart(b, 0.14, 0.012, s * 0.36, 0.14, 0.175, RED, { bevel: 0 });
    }
  }),
  heartTree: item('Heart Tree', 'plant', [1.42, 2, 0.66], ['#ff8fae', '#ea5a7a', '#ffc2d4'], (b, c) => {
    b.cyl(0.07, 0.12, 0.9, { y: 0.45, color: '#b0764a', seg: 10 });
    b.cyl(0.03, 0.045, 0.36, { x: -0.13, y: 0.86, rz: 0.6, color: '#b0764a', seg: 7 });
    b.cyl(0.03, 0.045, 0.36, { x: 0.13, y: 0.86, rz: -0.6, color: '#b0764a', seg: 7 });
    b.shape(heartShape(0.94), 0.34, { y: 1.42, color: tint(c, -0.04), top: tint(c, 0.08), finish: 'fabric', bevel: 0.14, curveSeg: 10 });
    for (let i = 0; i < 9; i++) heart(b, 0.12, 0.02, Math.cos(i * 2.4) * (0.12 + (i % 4) * 0.08), 1.48 + Math.sin(i * 2.4) * (0.1 + (i % 4) * 0.07), 0.32, i % 2 ? WHITE : tint(c, -0.12), { rz: i });
    tuft(b, 0.16, 0, 0.1);
  }, { anim: 'sway' }),
  heartBench: item('Lovers’ Bench', 'wood', [1.28, 1.06, 0.5], ['#ff8fae', '#ffffff', '#ea5a7a'], (b, c) => {
    for (const s of [-1, 1]) {
      b.box(0.06, 0.42, 0.46, { x: s * 0.54, y: 0.21, color: tint(c, -0.1), r: 0.02 });
      b.torus(0.13, 0.026, { x: s * 0.6, y: 0.55, z: 0.03, ry: PI / 2, arc: PI, color: tint(c, -0.1), finish: 'gloss', seg: 14 });
    }
    b.box(1.28, 0.06, 0.48, { y: 0.44, color: c, r: 0.025, finish: 'gloss' });
    for (const s of [-1, 1]) b.torus(0.25, 0.034, { x: s * 0.3, y: 0.76, z: -0.21, color: c, finish: 'gloss', seg: 26 });
    heart(b, 0.42, 0.04, 0, 0.78, -0.21, RED);
    for (const s of [-1, 1]) heart(b, 0.2, 0.03, s * 0.3, 0.77, -0.21, WHITE);
    b.box(1.1, 0.07, 0.4, { y: 0.5, z: 0.02, color: '#ffe1ea', r: 0.03, finish: 'fabric' });
  }),
  loveSwing: item('Swing for Two', 'wood', [1.52, 1.96, 0.86], ['#ff9fc0', '#ffffff'], (b, c) => {
    for (const s of [-1, 1]) for (const z of [-1, 1]) b.cyl(0.032, 0.036, 1.86, { x: s * 0.7, y: 0.92, z: z * 0.2, rx: -z * 0.21, color: WHITE, finish: 'satin', seg: 9 });
    b.cyl(0.036, 0.036, 1.5, { y: 1.84, rz: PI / 2, color: WHITE, finish: 'satin', seg: 10 });
    for (let i = 0; i < 11; i++) {
      b.sphere(0.065, { x: -0.7 + i * 0.14, y: 1.88, z: 0.02, color: '#8fcf87', seg: 7 });
      if (i % 2) flower(b, -0.7 + i * 0.14, 1.9, 0.09, 0.07, i % 4 === 1 ? RED : c);
    }
    for (const s of [-1, 1]) for (const z of [-0.16, 0.16]) b.cyl(0.008, 0.008, 1.24, { x: s * 0.48, y: 1.2, z, color: '#e6c68e', seg: 5 });
    b.box(1.08, 0.05, 0.42, { y: 0.56, color: c, r: 0.02, finish: 'gloss' });
    b.box(1.02, 0.08, 0.36, { y: 0.61, color: '#ffe1ea', r: 0.035, finish: 'fabric' });
    b.box(1.08, 0.36, 0.05, { y: 0.82, z: -0.2, rx: -0.1, color: c, r: 0.02, finish: 'gloss' });
    heart(b, 0.24, 0.02, 0, 0.83, -0.165, RED, { rx: -0.1 });
    for (const s of [-1, 1]) heart(b, 0.26, 0.09, s * 0.32, 0.76, -0.06, s < 0 ? RED : WHITE, { finish: 'fabric', rx: -0.25 });
  }),
  heartBalloons: item('Heart Balloons', 'plastic', [0.96, 1.72, 0.34], ['#ea3f5f', '#ff9fc0', '#ffffff'], (b, c) => {
    b.box(0.24, 0.2, 0.24, { y: 0.1, color: WHITE, r: 0.02 });
    b.box(0.25, 0.21, 0.05, { y: 0.1, color: RED, r: 0 });
    ([[0, 1.5, 0, c], [-0.24, 1.24, 0.06, PINK], [0.25, 1.28, 0.02, WHITE], [0.08, 1.05, 0.1, RED], [-0.12, 0.9, -0.05, '#ffc2d4']] as const).forEach(([x, y, z, col], i) => {
      heart(b, 0.32, 0.1, x, y, z, col, { bevel: 0.045, rz: (i - 2) * 0.06 });
      const l = Math.hypot(x, y - 0.38);
      b.cyl(0.004, 0.004, l, { x: x / 2, y: (y - 0.18 + 0.2) / 2, z: z / 2, rz: -Math.atan2(x, y - 0.38), color: '#ffffff', seg: 3 });
    });
  }, { anim: 'sway' }),
  cupid: item('Cupid Statue', 'ceramic', [0.58, 1.22, 0.42], ['#ffffff', '#ffe1ea'], (b, c) => {
    b.box(0.4, 0.08, 0.4, { y: 0.04, color: c, r: 0.015 });
    b.cyl(0.15, 0.17, 0.46, { y: 0.3, color: c, finish: 'satin', seg: 16 });
    b.box(0.36, 0.06, 0.36, { y: 0.55, color: c, r: 0.015 });
    heart(b, 0.16, 0.02, 0, 0.3, 0.165, PINK, { bevel: 0 });
    b.sphere(0.12, { y: 0.73, sy: 1.25, color: c, finish: 'satin', seg: 13 });
    b.sphere(0.115, { y: 0.98, color: c, finish: 'satin', seg: 13 });
    for (const s of [-1, 1]) {
      b.cone(0.036, 0.09, { x: s * 0.07, y: 1.1, rz: -s * 0.3, color: c, finish: 'satin', seg: 7 });
      b.sphere(0.12, { x: s * 0.16, y: 0.84, z: -0.08, sx: 0.9, sy: 1.25, sz: 0.25, rz: s * 0.5, color: '#fff3f7', finish: 'satin', seg: 11 });
      b.capsule(0.03, 0.12, { x: s * 0.1, y: 0.78, z: 0.09, rx: 1.0, rz: s * 0.3, color: c, finish: 'satin' });
    }
    eyes(b, 0.99, 0.1, 0.045, 0.014);
    b.torus(0.17, 0.014, { y: 0.8, z: 0.2, ry: 0.0, arc: PI, rz: -PI / 2, color: PAL.gold, finish: 'metal', seg: 16 });
    b.cyl(0.008, 0.008, 0.32, { x: 0.06, y: 0.8, z: 0.2, rz: PI / 2, color: PAL.gold, finish: 'metal', seg: 5 });
    heart(b, 0.09, 0.02, 0.23, 0.8, 0.2, RED);
    b.torus(0.08, 0.01, { y: 1.18, rx: PI / 2 - 0.2, color: PAL.gold, finish: 'metal', seg: 16 });
  }),
  swan: item('Swan', 'soft', [0.5, 0.72, 0.98], ['#ffffff', '#ffd9e4', '#5a5078'], (b, c) => {
    b.sphere(0.5, { y: 0.2, sx: 0.44, sy: 0.38, sz: 0.74, color: c, finish: 'fabric', seg: 15 });
    b.tube([v3(0, 0.24, 0.26), v3(0, 0.36, 0.4), v3(0, 0.52, 0.32), v3(0, 0.66, 0.28), v3(0, 0.66, 0.38)], 0.045, { color: c, finish: 'fabric', seg: 20 });
    b.sphere(0.066, { y: 0.655, z: 0.38, sz: 1.2, color: c, finish: 'fabric', seg: 10 });
    b.cone(0.03, 0.1, { y: 0.63, z: 0.47, rx: PI / 2 + 0.2, color: '#ff9a3a', finish: 'gloss', seg: 7 });
    eyes(b, 0.67, 0.425, 0.045, 0.011);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.sphere(0.16 - i * 0.02, { x: s * (0.2 - i * 0.012), y: 0.26 + i * 0.05, z: -0.06 - i * 0.1, sx: 0.3, sy: 0.8, sz: 1.4, rx: 0.35, color: tint(c, -0.015 * i), finish: 'fabric', seg: 10 });
    b.cone(0.08, 0.16, { y: 0.3, z: -0.38, rx: -1.0, color: c, finish: 'fabric', seg: 8 });
    b.torus(0.036, 0.008, { y: 0.7, z: 0.37, rx: PI / 2, color: PAL.gold, finish: 'metal', seg: 10 });
  }),
  loveLetters: item('Love Letters', 'paper', [0.34, 0.14, 0.26], ['#ffd3df', '#ffffff'], (b, c) => {
    for (let i = 0; i < 4; i++) b.box(0.27, 0.018, 0.18, { x: (i % 2) * 0.012, y: 0.012 + i * 0.019, ry: (i - 1.5) * 0.12, color: i % 2 ? WHITE : c, r: 0.003 });
    b.box(0.27, 0.016, 0.18, { x: 0.02, y: 0.1, z: 0.01, rx: 0.12, ry: 0.3, color: '#ffffff', r: 0.003 });
    heart(b, 0.07, 0.014, 0.02, 0.114, 0.012, RED, { rx: -PI / 2 + 0.12, bevel: 0.004 });
  }, { mount: 'surface' }),
  chocolateHeart: item('Box of Chocolates', 'paper', [0.44, 0.14, 0.38], ['#ea3f5f', '#ff8fae'], (b, c) => {
    b.shape(heartShape(0.34), 0.06, { y: 0.045, rx: -PI / 2, color: c, finish: 'satin', bevel: 0.012 });
    b.shape(heartShape(0.3), 0.01, { y: 0.085, rx: -PI / 2, color: '#fff3e0', bevel: 0 });
    for (const [x, z] of [[-0.09, -0.06], [0.09, -0.06], [0, -0.01], [-0.09, 0.02], [0.09, 0.02], [0, 0.08]] as const) b.sphere(0.034, { x, y: 0.095, z, sy: 0.75, color: (x + z) % 0.02 ? '#7a4a34' : '#a0664a', finish: 'gloss', seg: 9 });
    for (const [x, z] of [[-0.09, -0.06], [0, 0.08], [0.09, 0.02]] as const) b.sphere(0.012, { x, y: 0.122, z, color: '#ffd3df', seg: 5 });
  }, { mount: 'surface' }),
  heartCake: item('Heart Cake', 'soft', [0.44, 0.26, 0.4], ['#ff9fc0', '#fff3e0', '#ea5a7a'], (b, c) => {
    b.cyl(0.2, 0.2, 0.014, { y: 0.007, color: WHITE, finish: 'gloss', seg: 22 });
    b.shape(heartShape(0.32), 0.1, { y: 0.075, rx: -PI / 2, color: c, finish: 'satin', bevel: 0.02 });
    for (let i = 0; i < 12; i++) {
      const t = (i / 12) * PI * 2;
      b.sphere(0.02, { x: Math.sin(t) ** 3 * 0.17, y: 0.14, z: -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.0105, color: WHITE, seg: 7 });
    }
    for (const x of [-0.055, 0.055]) {
      b.cyl(0.008, 0.008, 0.08, { x, y: 0.18, z: -0.02, color: '#ffe06a', seg: 6 });
      b.cone(0.012, 0.035, { x, y: 0.235, z: -0.02, color: '#ffb02e', finish: 'glow', tag: 'glow', seg: 6 });
    }
    b.sphere(0.03, { y: 0.15, z: 0.04, color: RED, finish: 'gloss', seg: 9 });
  }, { mount: 'surface', glow: true }),
  champagne: item('Champagne', 'glass', [0.34, 0.44, 0.24], ['#5fae7a', '#ff9fc0'], (b, c) => {
    b.cyl(0.11, 0.09, 0.17, { x: -0.06, y: 0.09, color: '#cfd5e2', finish: 'metal', seg: 18 });
    b.torus(0.11, 0.01, { x: -0.06, y: 0.17, rx: PI / 2, color: '#e8ecf4', finish: 'metal', seg: 20 });
    for (let i = 0; i < 5; i++) b.box(0.05, 0.05, 0.05, { x: -0.06 + Math.cos(i * 1.3) * 0.06, y: 0.175, z: Math.sin(i * 1.3) * 0.06, ry: i, rx: i, color: '#e8f8ff', finish: 'gloss', r: 0.01 });
    b.cyl(0.036, 0.036, 0.15, { x: -0.05, y: 0.22, rz: -0.18, color: c, finish: 'gloss', seg: 13 });
    b.cyl(0.014, 0.034, 0.08, { x: -0.028, y: 0.335, rz: -0.18, color: c, finish: 'gloss', seg: 11 });
    b.cyl(0.017, 0.017, 0.06, { x: -0.016, y: 0.395, rz: -0.18, color: PAL.gold, finish: 'metal', seg: 10 });
    for (const z of [-0.05, 0.07]) {
      b.cyl(0.026, 0.014, 0.12, { x: 0.13, y: 0.17, z, color: '#ffe6a8', finish: 'gloss', seg: 10 });
      b.cyl(0.005, 0.005, 0.1, { x: 0.13, y: 0.06, z, color: '#ffffff', seg: 5 });
      b.cyl(0.034, 0.034, 0.008, { x: 0.13, y: 0.004, z, color: '#ffffff', finish: 'gloss', seg: 11 });
    }
  }, { mount: 'surface' }),
  rosePetals: item('Rose Petals', 'plant', [1.1, 0.04, 1.1], ['#ea3f5f', '#ff9fc0', '#ffffff'], (b, c) => {
    for (let i = 0; i < 46; i++) {
      const t = i * 2.39996;
      const r = Math.sqrt(i / 46) * 0.56;
      b.sphere(0.034, { x: Math.cos(t) * r, y: 0.008 + (i % 3) * 0.004, z: Math.sin(t) * r, sy: 0.22, sx: 1.25, ry: i, color: i % 4 ? c : tint(c, 0.12), finish: 'satin', seg: 6 });
    }
  }, { mount: 'flat' }),
  gondola: item('Gondola', 'wood', [0.66, 0.92, 2.26], ['#4a4a7a', '#d8486a'], (b, c) => {
    b.sphere(0.5, { y: 0.32, sx: 0.62, sy: 0.6, sz: 2.1, theta: [PI / 2, PI / 2], color: c, finish: 'gloss', seg: 20 });
    b.torus(0.5, 0.022, { y: 0.32, rx: PI / 2, sx: 0.62, sy: 2.1, color: PAL.gold, finish: 'metal', seg: 32 });
    b.sphere(0.48, { y: 0.325, sx: 0.58, sy: 0.16, sz: 2.0, theta: [0, PI], color: '#8a5a3f', seg: 18 });
    b.tube([v3(0, 0.3, 0.95), v3(0, 0.55, 1.1), v3(0, 0.8, 1.05), v3(0, 0.9, 1.12)], 0.035, { color: PAL.gold, finish: 'metal' });
    b.tube([v3(0, 0.3, -0.95), v3(0, 0.5, -1.08), v3(0, 0.62, -1.04)], 0.032, { color: PAL.gold, finish: 'metal' });
    b.box(0.46, 0.16, 0.4, { y: 0.4, z: -0.25, color: RED, r: 0.06, finish: 'fabric' });
    b.box(0.46, 0.42, 0.1, { y: 0.6, z: -0.45, color: RED, r: 0.045, finish: 'fabric' });
    heart(b, 0.22, 0.03, 0, 0.72, -0.385, PAL.gold);
    b.cyl(0.02, 0.02, 0.3, { x: 0, y: 0.5, z: 0.68, color: PAL.gold, seg: 7 });
    b.cyl(0.055, 0.045, 0.1, { y: 0.68, z: 0.68, color: '#fff0c0', finish: 'glow', tag: 'glow', seg: 8 });
  }, { glow: true, light: '#ffc9a0', anim: 'bob' }),
};

export const SWEETS: Record<string, ItemDef> = {
  lollipopTree: item('Lollipop Tree', 'glass', [0.74, 1.74, 0.52], ['#ff8fae', '#7fc4f0', '#ffc23d', '#8fdc9a'], (b, c) => {
    b.cyl(0.035, 0.04, 1.15, { y: 0.57, color: WHITE, finish: 'gloss', seg: 10 });
    for (let i = 0; i < 6; i++) b.torus(0.038, 0.012, { y: 0.12 + i * 0.17, rx: PI / 2 + 0.3, color: c, finish: 'gloss', seg: 11 });
    b.cyl(0.37, 0.37, 0.13, { y: 1.36, rx: PI / 2, color: c, finish: 'gloss', seg: 28 });
    for (let k = 0; k < 2; k++) for (let i = 0; i < 22; i++) {
      const t = i * 0.52 + k * PI;
      const r = 0.02 + i * 0.0152;
      for (const s of [-1, 1]) b.sphere(0.028 + i * 0.0006, { x: Math.cos(t) * r, y: 1.36 + Math.sin(t) * r, z: s * 0.066, sz: 0.35, color: WHITE, finish: 'gloss', seg: 6 });
    }
    b.sphere(0.26, { y: 0, sy: 0.3, theta: [0, PI / 2], color: '#ffd3e4', finish: 'fabric', seg: 13 });
    b.torus(0.09, 0.028, { x: -0.08, y: 0.98, z: 0.04, sy: 0.65, color: WHITE, finish: 'satin', seg: 12 });
    b.torus(0.09, 0.028, { x: 0.08, y: 0.98, z: 0.04, sy: 0.65, color: WHITE, finish: 'satin', seg: 12 });
  }),
  cottonTree: item('Candy Floss Tree', 'plant', [0.96, 1.68, 0.88], ['#ffb3d6', '#b8dcff', '#e0c8ff'], (b, c) => {
    b.cyl(0.055, 0.085, 0.85, { y: 0.42, color: '#c98a5a', seg: 9 });
    for (let i = 0; i < 4; i++) b.torus(0.075 - i * 0.006, 0.014, { y: 0.15 + i * 0.18, rx: PI / 2 + 0.25, color: WHITE, finish: 'gloss', seg: 11 });
    for (const [x, y, z, r] of [[0, 1.24, 0, 0.33], [-0.24, 1.08, 0.06, 0.24], [0.25, 1.1, 0.04, 0.23], [0.04, 1.05, 0.22, 0.22], [0.05, 1.46, 0.02, 0.22], [-0.05, 1.12, -0.2, 0.24]] as const) b.sphere(r, { x, y, z, color: tint(c, -0.03), top: tint(c, 0.07), finish: 'fabric', seg: 12 });
    for (let i = 0; i < 10; i++) b.sphere(0.022, { x: Math.cos(i * 2.4) * 0.33, y: 1.06 + ((i * 3) % 7) * 0.07, z: Math.abs(Math.sin(i * 2.4)) * 0.3 + 0.06, color: ['#ffe06a', '#ffffff', '#ff7fa3'][i % 3], finish: 'gloss', seg: 6 });
  }, { anim: 'sway' }),
  gummyBear: item('Gummy Bear', 'glass', [0.5, 0.76, 0.42], ['#ff5a6a', '#ffb02e', '#6fd08a', '#5fb8f5'], (b, c) => {
    const o = { color: c, finish: 'gloss' as const };
    b.sphere(0.2, { y: 0.27, sy: 1.12, ...o, seg: 14 });
    b.sphere(0.15, { y: 0.24, z: 0.07, color: tint(c, 0.09), finish: 'gloss', seg: 12 });
    b.sphere(0.165, { y: 0.56, ...o, seg: 14 });
    b.sphere(0.065, { y: 0.52, z: 0.14, sy: 0.8, color: tint(c, 0.09), finish: 'gloss', seg: 10 });
    for (const s of [-1, 1]) {
      b.sphere(0.06, { x: s * 0.13, y: 0.69, ...o, seg: 9 });
      b.sphere(0.08, { x: s * 0.17, y: 0.33, z: 0.1, sy: 0.8, ...o, seg: 10 });
      b.sphere(0.1, { x: s * 0.12, y: 0.08, z: 0.11, sy: 0.8, ...o, seg: 10 });
    }
    eyes(b, 0.6, 0.15, 0.055, 0.017);
  }),
  cupcakeTower: item('Giant Cupcake', 'soft', [0.86, 1.08, 0.86], ['#ff9fc0', '#c8a8ff', '#a8e0d0'], (b, c) => {
    b.cyl(0.38, 0.27, 0.42, { y: 0.21, color: '#ffd98a', finish: 'satin', seg: 18 });
    for (let i = 0; i < 18; i++) b.cyl(0.032, 0.024, 0.43, { x: Math.cos(i * 0.349) * 0.325, y: 0.21, z: Math.sin(i * 0.349) * 0.325, rz: -Math.cos(i * 0.349) * 0.25, rx: Math.sin(i * 0.349) * 0.25, color: i % 2 ? WHITE : '#ffc25a', seg: 6 });
    ([[0.3, 0.13, 0.48], [0.225, 0.11, 0.63], [0.14, 0.09, 0.76]] as const).forEach(([R, r, y], i) => b.torus(R, r, { y, rx: PI / 2 + 0.05, color: tint(c, i * 0.025), finish: 'satin', seg: 24 }));
    b.sphere(0.25, { y: 0.6, color: c, finish: 'satin', seg: 13 });
    b.cone(0.1, 0.14, { y: 0.87, color: tint(c, 0.06), finish: 'satin', seg: 12 });
    b.sphere(0.075, { y: 0.95, color: RED, finish: 'gloss', seg: 11 });
    b.cyl(0.006, 0.006, 0.1, { x: 0.02, y: 1.02, rz: -0.3, color: '#6fae5f', seg: 4 });
    for (let i = 0; i < 18; i++) b.capsule(0.01, 0.03, { x: Math.cos(i * 2.4) * (0.4 - (i % 3) * 0.08), y: 0.52 + (i % 3) * 0.14, z: Math.sin(i * 2.4) * (0.4 - (i % 3) * 0.08), rx: i, rz: i * 2, color: ['#ffffff', '#ffe06a', '#7fc4f0', '#ff6f8f'][i % 4], finish: 'gloss' });
  }),
  cookieTable: item('Cookie Table', 'wood', [0.92, 0.58, 0.92], ['#d9a05a', '#8a5a3f'], (b, c) => {
    for (let i = 0; i < 3; i++) b.cyl(0.05, 0.05, 0.5, { x: Math.cos(i * 2.09) * 0.26, y: 0.25, z: Math.sin(i * 2.09) * 0.26, color: WHITE, finish: 'gloss', seg: 10 });
    for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) b.torus(0.052, 0.014, { x: Math.cos(i * 2.09) * 0.26, y: 0.08 + k * 0.11, z: Math.sin(i * 2.09) * 0.26, rx: PI / 2 + 0.3, color: PINK, finish: 'gloss', seg: 11 });
    b.cyl(0.45, 0.46, 0.08, { y: 0.53, color: c, finish: 'satin', seg: 26 });
    for (let i = 0; i < 12; i++) b.sphere(0.034, { x: Math.cos(i * 2.4) * (0.1 + (i % 4) * 0.09), y: 0.566, z: Math.sin(i * 2.4) * (0.1 + (i % 4) * 0.09), sy: 0.35, color: '#5a3a2a', seg: 7 });
  }, { surfaces: [0.575] }),
  marshmallowSeat: item('Marshmallow Seat', 'soft', [0.54, 0.38, 0.54], ['#ffffff', '#ffd3df', '#cfe8ff'], (b, c) => {
    b.cyl(0.25, 0.25, 0.28, { y: 0.17, color: c, finish: 'fabric', seg: 22 });
    b.torus(0.21, 0.055, { y: 0.31, rx: PI / 2, color: tint(c, 0.02), finish: 'fabric', seg: 24 });
    b.torus(0.21, 0.055, { y: 0.055, rx: PI / 2, color: tint(c, -0.03), finish: 'fabric', seg: 24 });
    b.cyl(0.21, 0.21, 0.02, { y: 0.355, color: tint(c, 0.02), finish: 'fabric', seg: 20 });
  }),
  chocolateFountain: item('Chocolate Fountain', 'ceramic', [0.9, 1.12, 0.84], ['#7a4a34', '#ff9fc0', '#fff3dc'], (b, c) => {
    b.lathe([[0.001, 0], [0.4, 0], [0.42, 0.06], [0.42, 0.22], [0.37, 0.22], [0.36, 0.14], [0.001, 0.14]], { color: WHITE, finish: 'satin', seg: 24 });
    b.cyl(0.37, 0.37, 0.02, { y: 0.18, color: c, finish: 'gloss', seg: 24 });
    b.cyl(0.05, 0.07, 0.8, { y: 0.55, color: PAL.gold, finish: 'metal', seg: 12 });
    ([[0.27, 0.48], [0.19, 0.74], [0.11, 0.96]] as const).forEach(([r, y]) => {
      b.lathe([[0.001, 0.05], [r * 0.6, 0.05], [r, 0.02], [r * 1.04, -0.05], [r * 0.98, -0.16], [r * 0.92, -0.16], [r * 0.94, -0.03], [0.001, 0]], { y, color: c, finish: 'gloss', seg: 20 });
    });
    b.sphere(0.055, { y: 1.05, sy: 1.2, color: c, finish: 'gloss', seg: 10 });
    for (let i = 0; i < 6; i++) b.sphere(0.045, { x: Math.cos(i * 1.047) * 0.4, y: 0.26, z: Math.sin(i * 1.047) * 0.4, color: i % 2 ? '#ee3f4a' : '#ffffff', finish: 'gloss', seg: 8 });
  }),
  iceCreamTower: item('Giant Ice Cream', 'soft', [0.66, 1.62, 0.64], ['#ff9fc0', '#a8e0d0', '#ffe08a'], (b, c) => {
    b.cyl(0.3, 0.32, 0.1, { y: 0.05, color: WHITE, finish: 'satin', seg: 20 });
    b.cone(0.28, 0.8, { y: 0.48, rx: PI, color: '#e0a35a', finish: 'satin', seg: 18 });
    for (let i = 0; i < 6; i++) b.torus(0.085 + i * 0.033, 0.01, { y: 0.26 + i * 0.1, rx: PI / 2 + 0.24, color: '#c9843f', seg: 18 });
    b.sphere(0.29, { y: 1.0, color: c, finish: 'fabric', seg: 15 });
    for (let i = 0; i < 9; i++) b.sphere(0.075, { x: Math.cos(i * 0.698) * 0.25, y: 0.88, z: Math.sin(i * 0.698) * 0.25, color: c, finish: 'fabric', seg: 8 });
    b.sphere(0.22, { y: 1.3, color: '#fff3dc', finish: 'fabric', seg: 13 });
    b.sphere(0.07, { y: 1.53, color: RED, finish: 'gloss', seg: 10 });
    b.cyl(0.032, 0.032, 0.42, { x: 0.18, y: 1.4, z: -0.05, rz: -0.4, color: '#a0643c', seg: 10 });
  }),
  donutRing: item('Giant Doughnut', 'soft', [0.92, 0.98, 0.4], ['#ff9fc0', '#8a5a3f', '#b8dcff'], (b, c) => {
    b.box(0.5, 0.1, 0.4, { y: 0.05, color: WHITE, r: 0.03 });
    b.torus(0.3, 0.155, { y: 0.52, color: '#e8b06a', finish: 'satin', seg: 28 });
    b.torus(0.3, 0.158, { y: 0.52, z: 0.018, sz: 1.0, color: c, finish: 'gloss', seg: 28 });
    b.torus(0.3, 0.156, { y: 0.52, z: -0.03, color: '#e8b06a', finish: 'satin', seg: 28 });
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4;
      const r = 0.22 + ((i * 3) % 5) * 0.04;
      b.capsule(0.011, 0.034, { x: Math.cos(a) * r, y: 0.52 + Math.sin(a) * r, z: 0.17 - Math.abs(r - 0.3) * 0.35, rz: i * 1.7, color: ['#ffffff', '#ffe06a', '#7fd6f5', '#8fdc9a'][i % 4], finish: 'gloss' });
    }
  }),
  jellyBeans: item('Jelly Beans', 'glass', [0.5, 0.62, 0.5], ['#bfeaf8', '#ffd9e6'], (b, c) => {
    b.cyl(0.24, 0.25, 0.08, { y: 0.04, color: PINK, finish: 'gloss', seg: 20 });
    for (let i = 0; i < 30; i++) b.capsule(0.032, 0.03, { x: Math.cos(i * 2.4) * (0.06 + (i % 4) * 0.038), y: 0.11 + Math.floor(i / 6) * 0.055, z: Math.sin(i * 2.4) * (0.06 + (i % 4) * 0.038), rx: i, rz: i * 1.4, color: ['#ff6f8f', '#ffd23d', '#6fd08a', '#5fb8f5', '#c08af5', '#ff9f4a'][i % 6], finish: 'gloss' });
    b.cyl(0.22, 0.22, 0.4, { y: 0.28, color: c, finish: 'glass', seg: 20 });
    b.cyl(0.235, 0.235, 0.05, { y: 0.5, color: PINK, finish: 'gloss', seg: 20 });
    b.sphere(0.05, { y: 0.555, color: '#ffd23d', finish: 'gloss', seg: 9 });
  }),
};

export const PIRATE: Record<string, ItemDef> = {
  cannon: item('Cannon', 'metal', [0.64, 0.76, 1.02], ['#4a4a6a', '#c99a4a'], (b, c) => {
    b.box(0.34, 0.2, 0.72, { y: 0.26, z: -0.08, color: '#a9643f', r: 0.03 });
    for (const s of [-1, 1]) {
      b.box(0.06, 0.24, 0.6, { x: s * 0.17, y: 0.42, z: -0.06, color: '#8a5038', r: 0.02 });
      for (const z of [-0.32, 0.2]) {
        b.cyl(0.15, 0.15, 0.07, { x: s * 0.27, y: 0.15, z, rz: PI / 2, color: '#a9643f', seg: 16 });
        b.cyl(0.045, 0.045, 0.09, { x: s * 0.275, y: 0.15, z, rz: PI / 2, color: PAL.gold, finish: 'metal', seg: 9 });
      }
    }
    b.cyl(0.115, 0.155, 0.86, { y: 0.54, z: 0.06, rx: PI / 2 - 0.12, color: c, finish: 'metal', seg: 18 });
    b.torus(0.12, 0.034, { y: 0.592, z: 0.48, rx: -0.12, color: tint(c, 0.05), finish: 'metal', seg: 20 });
    b.cyl(0.08, 0.08, 0.02, { y: 0.594, z: 0.497, rx: PI / 2 - 0.12, color: '#221a30', seg: 14 });
    for (const z of [-0.2, 0.12]) b.torus(0.145 - (z + 0.2) * 0.04, 0.014, { y: 0.54 + z * 0.12, z: z + 0.04, rx: -0.12, color: PAL.gold, finish: 'metal', seg: 18 });
    b.sphere(0.075, { y: 0.48, z: -0.42, color: c, finish: 'metal', seg: 10 });
  }),
  cannonballs: item('Cannonballs', 'metal', [0.5, 0.42, 0.48], ['#4a4a6a', '#6a5a7a'], (b, c) => {
    b.box(0.5, 0.05, 0.48, { y: 0.025, color: '#a9643f', r: 0.012 });
    for (let i = 0; i < 9; i++) b.sphere(0.075, { x: -0.15 + (i % 3) * 0.15, y: 0.12, z: -0.15 + Math.floor(i / 3) * 0.15, color: c, finish: 'gloss', seg: 11 });
    for (let i = 0; i < 4; i++) b.sphere(0.075, { x: -0.075 + (i % 2) * 0.15, y: 0.225, z: -0.075 + Math.floor(i / 2) * 0.15, color: c, finish: 'gloss', seg: 11 });
    b.sphere(0.075, { y: 0.33, color: c, finish: 'gloss', seg: 11 });
  }),
  pirateFlag: item('Pirate Flag', 'textile', [0.88, 1.84, 0.36], ['#3f3a5a', '#d8486a'], (b, c) => {
    b.cyl(0.16, 0.18, 0.1, { x: -0.28, y: 0.05, color: '#a9643f', seg: 14 });
    b.cyl(0.024, 0.028, 1.74, { x: -0.28, y: 0.9, color: WOOD.honey, seg: 8 });
    b.sphere(0.05, { x: -0.28, y: 1.79, color: PAL.gold, finish: 'metal', seg: 9 });
    for (let i = 0; i < 5; i++) b.box(0.145, 0.5, 0.018, { x: -0.19 + i * 0.135, y: 1.42 + Math.sin(i * 1.1) * 0.015, z: Math.sin(i * 1.2) * 0.04, ry: -Math.cos(i * 1.2) * 0.33, color: c, r: 0, finish: 'fabric' });
    // the skull is a cat, of course
    b.sphere(0.1, { x: 0.08, y: 1.46, z: 0.05, sz: 0.35, color: WHITE, seg: 12 });
    for (const s of [-1, 1]) {
      b.cone(0.036, 0.08, { x: 0.08 + s * 0.065, y: 1.56, z: 0.05, sz: 0.35, color: WHITE, seg: 5 });
      b.sphere(0.024, { x: 0.08 + s * 0.036, y: 1.47, z: 0.08, sz: 0.4, color: c, seg: 8 });
      b.capsule(0.013, 0.22, { x: 0.08, y: 1.32, z: 0.06, rz: s * 1.1, color: WHITE });
    }
  }, { anim: 'sway' }),
  helm: item('Ship’s Wheel', 'wood', [0.84, 1.28, 0.44], [WOOD.honey, '#a9643f'], (b, c) => {
    b.box(0.42, 0.07, 0.42, { y: 0.035, color: tint(c, -0.12), r: 0.015 });
    b.cyl(0.075, 0.11, 0.74, { y: 0.42, color: tint(c, -0.08), finish: 'satin', seg: 12 });
    b.box(0.18, 0.2, 0.2, { y: 0.82, color: tint(c, -0.04), r: 0.03 });
    b.torus(0.29, 0.036, { y: 0.86, z: 0.17, color: c, finish: 'satin', seg: 26 });
    for (let i = 0; i < 4; i++) b.cyl(0.018, 0.018, 0.82, { y: 0.86, z: 0.17, rz: i * 0.785 + 0.2, color: tint(c, 0.05), finish: 'satin', seg: 7 });
    for (let i = 0; i < 8; i++) b.capsule(0.024, 0.05, { x: Math.cos(i * 0.785 + 0.2) * 0.38, y: 0.86 + Math.sin(i * 0.785 + 0.2) * 0.38, z: 0.17, rz: i * 0.785 + 0.2 - PI / 2, color: tint(c, 0.05), finish: 'satin' });
    b.cyl(0.07, 0.07, 0.07, { y: 0.86, z: 0.18, rx: PI / 2, color: PAL.gold, finish: 'metal', seg: 14 });
  }),
  swordRack: item('Rack of Cutlasses', 'wood', [0.68, 0.84, 0.36], [WOOD.walnut, WOOD.honey], (b, c) => {
    b.box(0.68, 0.08, 0.36, { y: 0.04, color: c, r: 0.02 });
    for (const s of [-1, 1]) b.box(0.05, 0.7, 0.08, { x: s * 0.31, y: 0.4, color: c, r: 0.012 });
    b.box(0.68, 0.06, 0.14, { y: 0.62, color: c, r: 0.015 });
    for (let i = 0; i < 4; i++) {
      const x = -0.2 + i * 0.133;
      b.box(0.045, 0.6, 0.012, { x, y: 0.38, z: 0.03, color: '#dfe6f2', finish: 'metal', r: 0.004 });
      b.torus(0.05, 0.012, { x, y: 0.74, z: 0.03, color: PAL.gold, finish: 'metal', seg: 14 });
      b.box(0.11, 0.022, 0.05, { x, y: 0.69, z: 0.03, color: PAL.gold, finish: 'metal', r: 0.008 });
      b.capsule(0.017, 0.09, { x, y: 0.77, z: 0.03, color: ['#d8486a', '#4a7fd0', '#3f8f6a', '#8a62c8'][i] });
    }
  }),
  pirateHat: item('Captain’s Hat', 'textile', [0.42, 0.26, 0.26], ['#3f3a5a', '#d8486a'], (b, c) => {
    b.sphere(0.12, { y: 0.1, sy: 0.9, color: c, finish: 'fabric', seg: 13 });
    b.sphere(0.17, { y: 0.07, z: 0.03, sx: 1.15, sy: 0.8, sz: 0.4, rx: -0.2, color: c, finish: 'fabric', seg: 13 });
    b.sphere(0.16, { y: 0.07, z: -0.07, sx: 1.15, sy: 0.75, sz: 0.36, rx: 0.2, color: tint(c, -0.03), finish: 'fabric', seg: 13 });
    b.torus(0.17, 0.008, { y: 0.07, z: 0.075, rx: -0.2, sx: 1.12, sy: 0.8, color: PAL.gold, seg: 24 });
    b.sphere(0.04, { y: 0.11, z: 0.1, sz: 0.4, color: WHITE, seg: 9 });
    for (const s of [-1, 1]) b.cone(0.015, 0.035, { x: s * 0.026, y: 0.15, z: 0.1, color: WHITE, seg: 4 });
    b.capsule(0.022, 0.1, { x: 0.15, y: 0.2, z: 0, rz: -0.8, color: '#ff8fae', finish: 'fabric' });
  }, { mount: 'surface' }),
  captainParrot: item('Captain’s Parrot', 'soft', [0.42, 0.88, 0.42], ['#4fae7a', '#ee4f5c', '#4a9fe0'], (b, c) => {
    b.cyl(0.18, 0.2, 0.36, { y: 0.18, color: '#a9643f', seg: 14 });
    for (const y of [0.08, 0.28]) b.torus(0.19, 0.014, { y, rx: PI / 2, color: '#6a5a7a', finish: 'metal', seg: 18 });
    b.cyl(0.165, 0.165, 0.02, { y: 0.365, color: WOOD.honey, seg: 14 });
    parrot(b, c, 0, 0.42, 0);
    b.cone(0.07, 0.07, { y: 0.84, z: 0.01, color: '#3f3a5a', seg: 12 });
    b.cyl(0.085, 0.085, 0.014, { y: 0.805, z: 0.01, color: '#3f3a5a', seg: 14 });
  }),
  rumBarrels: item('Stacked Barrels', 'wood', [1.08, 1, 0.56], ['#a9643f', WOOD.honey], (b, c) => {
    const keg = (x: number, y: number) => {
      b.sphere(0.25, { x, y, sz: 1.25, theta: [0, PI], color: c, finish: 'satin', seg: 14, ...{ rx: PI / 2 } });
      for (const z of [-0.15, 0.15]) b.torus(0.225, 0.016, { x, y, z, color: '#6a5a7a', finish: 'metal', seg: 20 });
      b.cyl(0.175, 0.175, 0.5, { x, y, rx: PI / 2, color: tint(c, 0.08), seg: 14 });
      b.cyl(0.03, 0.03, 0.05, { x, y: y - 0.05, z: 0.27, rx: PI / 2, color: PAL.gold, finish: 'metal', seg: 8 });
    };
    keg(-0.27, 0.26);
    keg(0.27, 0.26);
    keg(0, 0.69);
    for (const s of [-1, 1]) b.box(0.08, 0.1, 0.5, { x: s * 0.5, y: 0.05, color: WOOD.walnut, r: 0.02 });
  }),
};

export const SPACE: Record<string, ItemDef> = {
  rocket: item('Rocket', 'metal', [0.94, 2.52, 0.94], ['#ee5a66', '#5a8af5', '#ffb02e'], (b, c) => {
    b.lathe([[0.001, 0.42], [0.2, 0.42], [0.36, 0.8], [0.38, 1.3], [0.27, 1.9], [0.001, 2.0]], { color: WHITE, finish: 'gloss', seg: 26 });
    b.lathe([[0.272, 1.86], [0.15, 2.25], [0.001, 2.52]], { color: c, finish: 'gloss', seg: 24 });
    b.lathe([[0.375, 0.92], [0.385, 0.92], [0.39, 1.04], [0.38, 1.04]], { color: c, finish: 'gloss', seg: 26 });
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + PI / 4;
      const s = new THREE.Shape();
      s.moveTo(0, 0.45);
      s.quadraticCurveTo(0.34, 0.35, 0.34, -0.42);
      s.quadraticCurveTo(0.2, -0.1, 0, -0.08);
      s.closePath();
      b.shape(s, 0.05, { x: Math.cos(a) * 0.28, y: 0.46, z: -Math.sin(a) * 0.28, ry: a, color: c, finish: 'gloss', bevel: 0.012 });
    }
    b.cyl(0.13, 0.19, 0.16, { y: 0.34, color: '#8a8398', finish: 'metal', seg: 16 });
    b.torus(0.13, 0.034, { y: 1.45, z: 0.335, rx: -0.12, color: PAL.gold, finish: 'metal', seg: 20 });
    b.sphere(0.125, { y: 1.45, z: 0.32, sz: 0.35, color: '#7fd6f5', finish: 'gloss', seg: 14 });
    b.shape(starShape(0.09, 0.04), 0.012, { y: 1.12, z: 0.39, color: '#ffd23d', bevel: 0 });
  }),
  moonRover: item('Moon Buggy', 'metal', [1.12, 1.12, 1.46], ['#ffb02e', '#8a9af5', '#ff8fae'], (b, c) => {
    for (const x of [-0.46, 0.46]) for (const z of [-0.54, 0, 0.54]) {
      b.cyl(0.19, 0.19, 0.17, { x, y: 0.19, z, rz: PI / 2, color: '#6a6488', seg: 16 });
      b.cyl(0.1, 0.1, 0.185, { x, y: 0.19, z, rz: PI / 2, color: WHITE, finish: 'gloss', seg: 12 });
    }
    b.box(0.74, 0.14, 1.4, { y: 0.35, color: '#cfd5e2', finish: 'satin', r: 0.05 });
    b.box(0.68, 0.24, 0.62, { y: 0.52, z: 0.34, color: c, r: 0.08, finish: 'gloss' });
    for (const s of [-1, 1]) {
      b.box(0.28, 0.1, 0.3, { x: s * 0.17, y: 0.5, z: -0.14, color: '#5a5078', r: 0.035 });
      b.box(0.28, 0.32, 0.08, { x: s * 0.17, y: 0.66, z: -0.3, color: '#5a5078', r: 0.035 });
      b.sphere(0.055, { x: s * 0.22, y: 0.55, z: 0.65, sz: 0.5, color: '#fff6c0', finish: 'gloss', seg: 10 });
    }
    b.torus(0.09, 0.016, { x: -0.17, y: 0.72, z: 0.06, rx: -0.7, color: '#4a4258', seg: 14 });
    b.box(0.6, 0.2, 0.36, { y: 0.5, z: -0.52, color: WHITE, r: 0.04 });
    b.cyl(0.014, 0.014, 0.48, { x: 0.24, y: 0.82, z: -0.58, color: PAL.silver, finish: 'metal', seg: 6 });
    b.sphere(0.16, { x: 0.24, y: 1.0, z: -0.54, rx: 0.9, theta: [PI * 0.55, PI * 0.45], color: WHITE, finish: 'gloss', seg: 14 });
  }),
  astronaut: item('Space Cat', 'soft', [0.72, 1, 0.48], ['#ffffff', '#ffd9e6', '#ffe08a'], (b, c) => {
    b.sphere(0.2, { y: 0.4, sy: 1.15, color: c, finish: 'satin', seg: 14 });
    b.box(0.32, 0.36, 0.16, { y: 0.44, z: -0.18, color: tint(c, -0.1), r: 0.06, finish: 'satin' });
    for (const s of [-1, 1]) {
      b.capsule(0.066, 0.12, { x: s * 0.1, y: 0.16, color: c, finish: 'satin' });
      b.sphere(0.085, { x: s * 0.1, y: 0.05, z: 0.03, sy: 0.65, sz: 1.3, color: '#8a9af5', finish: 'satin', seg: 9 });
      b.capsule(0.056, 0.16, { x: s * 0.23, y: 0.45, z: 0.04, rz: s * 0.7, color: c, finish: 'satin' });
      b.sphere(0.055, { x: s * 0.3, y: 0.36, z: 0.06, color: '#8a9af5', finish: 'satin', seg: 9 });
      b.cone(0.05, 0.1, { x: s * 0.11, y: 0.9, z: 0, rz: -s * 0.3, color: '#4a4458', seg: 6 });
    }
    b.sphere(0.155, { y: 0.76, color: '#4a4458', finish: 'fabric', seg: 13 });
    b.sphere(0.215, { y: 0.77, color: '#cfeefa', finish: 'glass', seg: 18 });
    for (const s of [-1, 1]) {
      b.sphere(0.034, { x: s * 0.058, y: 0.78, z: 0.13, sz: 0.5, color: '#b8f06a', finish: 'gloss', seg: 9 });
      b.sphere(0.018, { x: s * 0.058, y: 0.78, z: 0.147, sz: 0.4, color: EYE, seg: 7 });
    }
    b.sphere(0.014, { y: 0.735, z: 0.152, color: '#ff9fb8', seg: 6 });
    b.torus(0.17, 0.03, { y: 0.6, rx: PI / 2, color: '#ffb02e', finish: 'satin', seg: 20 });
    b.box(0.14, 0.09, 0.03, { y: 0.46, z: 0.19, color: '#5a5078', r: 0.015 });
    for (let i = 0; i < 3; i++) b.sphere(0.013, { x: -0.04 + i * 0.04, y: 0.465, z: 0.208, color: ['#ff6a6a', '#ffd23d', '#6fd08a'][i], finish: 'gloss', seg: 6 });
  }),
  satelliteDish: item('Satellite Dish', 'metal', [0.84, 1.28, 0.84], ['#ffffff', '#cfd8f5'], (b, c) => {
    for (let i = 0; i < 3; i++) b.cyl(0.026, 0.026, 0.74, { x: Math.cos(i * 2.09 + 0.5) * 0.18, y: 0.34, z: Math.sin(i * 2.09 + 0.5) * 0.18, rz: Math.cos(i * 2.09 + 0.5) * 0.4, rx: -Math.sin(i * 2.09 + 0.5) * 0.4, color: PAL.silver, finish: 'metal', seg: 7 });
    b.cyl(0.08, 0.1, 0.14, { y: 0.7, color: '#8a9af5', finish: 'satin', seg: 12 });
    b.lathe([[0.001, 0], [0.2, 0.04], [0.34, 0.13], [0.42, 0.26], [0.4, 0.27], [0.32, 0.16], [0.19, 0.075], [0.001, 0.04]], { y: 0.8, rx: 0.75, color: c, finish: 'satin', seg: 26 });
    b.cyl(0.012, 0.012, 0.36, { y: 0.96, z: 0.16, rx: 0.75, color: PAL.silver, finish: 'metal', seg: 6 });
    b.sphere(0.045, { y: 1.1, z: 0.3, color: '#ff6a7a', finish: 'gloss', seg: 9 });
  }),
  spaceDome: item('Space Greenhouse', 'glass', [1.2, 0.9, 1.2], ['#8fd8c8', '#ffb3d0'], (b, c) => {
    b.cyl(0.56, 0.6, 0.2, { y: 0.1, color: '#cfd5e2', finish: 'satin', seg: 26 });
    b.torus(0.56, 0.03, { y: 0.2, rx: PI / 2, color: c, finish: 'gloss', seg: 28 });
    b.cyl(0.5, 0.5, 0.04, { y: 0.2, color: '#8a5f43', seg: 24 });
    for (let i = 0; i < 6; i++) {
      const x = Math.cos(i * 1.047) * 0.3;
      const z = Math.sin(i * 1.047) * 0.3;
      b.cyl(0.01, 0.01, 0.2, { x, y: 0.3, z, color: PAL.leafD, seg: 5 });
      if (i % 2) flower(b, x, 0.42, z, 0.075, ['#ffd23d', '#ff8fae', '#b99af5'][i % 3]);
      else b.sphere(0.08, { x, y: 0.4, z, color: '#ee5a5a', finish: 'gloss', seg: 9 });
      leaf(b, x, 0.24, z, 0.16, i, 0.5, PAL.leaf);
    }
    foliage(b, 0.15, { y: 0.48, color: '#7cc47f', n: 5 });
    b.sphere(0.54, { y: 0.2, sy: 1.25, theta: [0, PI / 2], color: '#cfeefa', finish: 'glass', seg: 22 });
    for (let i = 0; i < 3; i++) b.torus(0.54, 0.012, { y: 0.2, ry: i * 1.047, sy: 1.25, arc: PI, color: WHITE, finish: 'gloss', seg: 24 });
  }),
  alien: item('Little Alien', 'soft', [0.44, 0.68, 0.38], ['#8fe07a', '#7fd6f5', '#e0a8ff'], (b, c) => {
    b.sphere(0.13, { y: 0.17, sy: 1.15, color: c, finish: 'satin', seg: 12 });
    b.sphere(0.085, { y: 0.16, z: 0.065, color: tint(c, 0.12), finish: 'satin', seg: 10 });
    b.sphere(0.165, { y: 0.41, sx: 1.12, sy: 0.92, color: c, finish: 'satin', seg: 14 });
    b.sphere(0.072, { y: 0.43, z: 0.125, color: '#ffffff', finish: 'gloss', seg: 12 });
    b.sphere(0.042, { y: 0.43, z: 0.175, sz: 0.6, color: EYE, finish: 'gloss', seg: 10 });
    b.sphere(0.014, { x: 0.015, y: 0.45, z: 0.198, color: '#ffffff', seg: 5 });
    b.torus(0.035, 0.008, { y: 0.335, z: 0.145, arc: PI, rx: PI, color: tint(c, -0.2), seg: 10 });
    for (const s of [-1, 1]) {
      b.cyl(0.01, 0.01, 0.12, { x: s * 0.09, y: 0.58, rz: -s * 0.3, color: c, seg: 6 });
      b.sphere(0.03, { x: s * 0.11, y: 0.64, color: '#ffd23d', finish: 'gloss', seg: 8 });
      b.sphere(0.05, { x: s * 0.065, y: 0.03, z: 0.04, sy: 0.6, sz: 1.3, color: tint(c, -0.06), seg: 8 });
      b.capsule(0.026, 0.09, { x: s * 0.15, y: 0.23, rz: s * 1.9, color: c, finish: 'satin' });
    }
    cheeks(b, 0.37, 0.135, 0.09, 0.02);
  }),
  ufo: item('Flying Saucer', 'metal', [1.38, 0.92, 1.38], ['#b8c4f5', '#ffb3d0', '#a8e8d0'], (b, c) => {
    b.sphere(0.68, { y: 0.5, sy: 0.26, color: c, finish: 'gloss', seg: 28 });
    b.torus(0.62, 0.07, { y: 0.5, rx: PI / 2, sz: 0.7, color: tint(c, -0.08), finish: 'gloss', seg: 32 });
    b.sphere(0.32, { y: 0.6, sy: 1.0, theta: [0, PI / 2], color: '#d8f6ff', finish: 'glass', seg: 20 });
    b.sphere(0.11, { y: 0.7, color: '#8fe07a', finish: 'satin', seg: 12 });
    eyes(b, 0.72, 0.1, 0.045, 0.02);
    b.cyl(0.006, 0.006, 0.08, { y: 0.83, color: '#8fe07a', seg: 4 });
    for (let i = 0; i < 9; i++) b.sphere(0.05, { x: Math.cos(i * 0.698) * 0.64, y: 0.5, z: Math.sin(i * 0.698) * 0.64, color: ['#ffd23d', '#ff7fa3', '#6fe0f5'][i % 3], finish: 'glow', tag: 'glow', seg: 8 });
    for (let i = 0; i < 3; i++) {
      const a = i * 2.09 + 0.5;
      b.cyl(0.02, 0.02, 0.4, { x: Math.cos(a) * 0.4, y: 0.2, z: Math.sin(a) * 0.4, rz: Math.cos(a) * 0.3, rx: -Math.sin(a) * 0.3, color: PAL.silver, finish: 'metal', seg: 7 });
      b.sphere(0.06, { x: Math.cos(a) * 0.46, y: 0.025, z: Math.sin(a) * 0.46, sy: 0.45, color: PAL.silver, finish: 'metal', seg: 9 });
    }
  }, { glow: true, light: '#c8e8ff', anim: 'bob' }),
  controlPanel: item('Control Desk', 'metal', [1.44, 1.14, 0.58], ['#e8ecf8', '#ffd9e6', '#4a4a78'], (b, c) => {
    b.box(1.4, 0.66, 0.42, { y: 0.33, z: -0.06, color: c, r: 0.05, finish: 'satin' });
    b.box(1.44, 0.08, 0.58, { y: 0.72, z: 0.02, rx: 0.3, color: tint(c, -0.08), r: 0.03, finish: 'satin' });
    for (let i = 0; i < 12; i++) b.sphere(0.026, { x: -0.56 + (i % 6) * 0.224, y: 0.79 - Math.floor(i / 6) * 0.05, z: -0.05 + Math.floor(i / 6) * 0.16, sy: 0.6, color: ['#ff6a6a', '#ffd23d', '#6fd08a', '#6fb8f5', '#c08af5', '#ff9f4a'][(i * 5) % 6], finish: 'gloss', seg: 8 });
    for (const [x, w] of [[-0.44, 0.44], [0.06, 0.48], [0.5, 0.34]] as const) {
      b.box(w, 0.32, 0.05, { x, y: 0.97, z: -0.24, rx: -0.1, color: '#4a4a78', r: 0.025 });
      b.box(w - 0.06, 0.26, 0.01, { x, y: 0.97, z: -0.21, rx: -0.1, color: '#7fe0f5', finish: 'glow', tag: 'glow', r: 0.01 });
    }
    b.cyl(0.012, 0.012, 0.14, { x: 0.3, y: 0.82, z: 0.02, rx: 0.2, color: PAL.silver, finish: 'metal', seg: 6 });
    b.sphere(0.03, { x: 0.3, y: 0.89, z: 0.035, color: '#ff5a6a', finish: 'gloss', seg: 9 });
  }, { glow: true }),
  planetModel: item('Planet Model', 'metal', [0.82, 1.18, 0.76], ['#ffc27a', '#a8b8ff', '#ff9fc0'], (b, c) => {
    b.cyl(0.2, 0.24, 0.07, { y: 0.035, color: '#5a5078', finish: 'satin', seg: 18 });
    b.cyl(0.02, 0.026, 0.7, { y: 0.4, color: PAL.gold, finish: 'metal', seg: 8 });
    b.sphere(0.22, { y: 0.95, color: tint(c, -0.05), top: tint(c, 0.08), finish: 'gloss', seg: 18 });
    for (const y of [-0.08, 0.03, 0.12]) b.torus(Math.sqrt(0.0484 - y * y), 0.013, { y: 0.95 + y, rx: PI / 2, color: tint(c, 0.12), finish: 'gloss', seg: 24 });
    b.torus(0.38, 0.026, { y: 0.95, rx: PI / 2 - 0.35, ry: 0.15, sz: 0.3, color: '#ffe6b0', finish: 'gloss', seg: 36 });
    b.sphere(0.06, { x: 0.36, y: 1.12, z: 0.12, color: '#8fd8f5', finish: 'gloss', seg: 10 });
    b.sphere(0.045, { x: -0.34, y: 0.76, z: 0.2, color: '#ff8fae', finish: 'gloss', seg: 9 });
  }, { anim: 'spin' }),
  starShard: item('Fallen Star', 'glass', [0.64, 0.66, 0.32], ['#ffe06a', '#ffb3d8', '#a8e0ff'], (b, c) => {
    b.shape(starShape(0.28, 0.135), 0.1, { y: 0.32, rz: 0.2, rx: -0.15, color: c, finish: 'glow', tag: 'glow', bevel: 0.045 });
    eyes(b, 0.34, 0.125, 0.05, 0.02);
    for (let i = 0; i < 4; i++) b.sphere(0.07, { x: -0.18 + i * 0.12, y: 0.03, z: 0.06 + (i % 2) * 0.05, sy: 0.6, color: '#c9c3dc', seg: 7 });
  }, { glow: true, light: '#ffe6a0' }),
  spaceTent: item('Moon Tent', 'textile', [1.52, 1.22, 1.6], ['#e8ecff', '#ffd9e6'], (b, c) => {
    b.sphere(0.72, { y: 0.02, z: -0.1, sy: 1.5, theta: [0, PI / 2], color: c, finish: 'satin', seg: 22 });
    for (let i = 0; i < 3; i++) b.torus(0.725, 0.03, { y: 0.02, z: -0.1, ry: i * 1.047, sy: 1.5, arc: PI, color: '#8a9af5', finish: 'satin', seg: 26 });
    b.cyl(0.34, 0.34, 0.36, { y: 0.34, z: 0.56, rx: PI / 2, color: tint(c, -0.04), finish: 'satin', seg: 20 });
    b.torus(0.33, 0.04, { y: 0.34, z: 0.74, color: '#ffb02e', finish: 'gloss', seg: 22 });
    b.cyl(0.29, 0.29, 0.02, { y: 0.34, z: 0.735, rx: PI / 2, color: '#4a4a78', seg: 20 });
    b.box(0.7, 0.06, 0.4, { y: 0.03, z: 0.56, color: '#cfd5e2', r: 0.02 });
    b.sphere(0.1, { x: 0.45, y: 0.62, z: 0.36, sz: 0.4, ry: 0.85, color: '#7fd6f5', finish: 'gloss', seg: 12 });
    b.cyl(0.012, 0.012, 0.18, { y: 1.13, z: -0.1, color: PAL.silver, seg: 5 });
  }),
  spaceFlag: item('Moon Flag', 'textile', [0.66, 1.2, 0.28], ['#ff8fae', '#8a9af5'], (b, c) => {
    b.sphere(0.14, { x: -0.22, y: 0.0, sy: 0.6, color: '#c9c3dc', seg: 9 });
    b.cyl(0.016, 0.016, 1.2, { x: -0.22, y: 0.6, color: PAL.silver, finish: 'metal', seg: 7 });
    b.box(0.5, 0.34, 0.016, { x: 0.05, y: 0.98, color: c, r: 0.005, finish: 'fabric' });
    b.sphere(0.065, { x: 0.05, y: 0.95, z: 0.01, sz: 0.2, color: WHITE, seg: 11 });
    for (let i = 0; i < 3; i++) b.sphere(0.03, { x: -0.01 + i * 0.06, y: 1.05 + (i === 1 ? 0.02 : 0), z: 0.01, sz: 0.3, color: WHITE, seg: 8 });
  }),
};

export const REEF: Record<string, ItemDef> = {
  giantClam: item('Giant Clam', 'ceramic', [0.96, 0.52, 0.78], ['#ff9fc0', '#a8c8ff', '#ffc27a'], (b, c) => {
    for (const up of [0, 1]) {
      b.sphere(0.42, { y: 0.2, z: up ? -0.16 : 0, rx: up ? -0.95 : 0, sx: 1.06, sy: 0.5, sz: 0.78, theta: up ? [0, PI / 2] : [PI / 2, PI / 2], color: c, finish: 'satin', seg: 16 });
      for (let i = 0; i < 7; i++) {
        const a = ((i + 0.5) / 7) * PI;
        b.sphere(0.075, { x: Math.cos(a) * 0.41, y: up ? 0.24 + Math.sin(a) * 0.22 : 0.18, z: up ? -0.12 + Math.sin(a) * 0.12 : Math.sin(a) * 0.29, sy: 0.8, color: tint(c, i % 2 ? 0.08 : 0.02), finish: 'satin', seg: 8 });
      }
    }
    b.sphere(0.34, { y: 0.21, sy: 0.16, sz: 0.76, color: '#ffe6ee', finish: 'gloss', seg: 14 });
    b.sphere(0.13, { y: 0.32, z: 0.03, color: '#fffafc', finish: 'gloss', seg: 14 });
  }),
  seaweed: item('Seaweed', 'plant', [0.64, 1, 0.4], ['#4fae7a', '#8fc46a', '#c86a9a'], (b, c) => {
    for (let i = 0; i < 6; i++) {
      const x = -0.2 + i * 0.08;
      const z = (i % 2) * 0.14 - 0.07;
      const h = 0.62 + ((i * 5) % 4) * 0.12;
      b.tube([v3(x, 0, z), v3(x + 0.05, h * 0.33, z), v3(x - 0.05, h * 0.66, z), v3(x + 0.04, h, z)], 0.022, { color: tint(c, (i % 3) * 0.04 - 0.04), finish: 'satin' });
      for (let k = 1; k < 5; k++) b.sphere(0.04, { x: x + Math.sin(k * 1.9) * 0.04 + (k % 2 ? 0.035 : -0.035), y: (h / 5) * k, z, sx: 1.5, sy: 0.5, sz: 0.5, rz: k % 2 ? 0.5 : -0.5, color: tint(c, 0.05), finish: 'satin', seg: 7 });
    }
    b.sphere(0.2, { y: 0, sy: 0.35, theta: [0, PI / 2], color: '#e6cfa0', seg: 9 });
  }, { anim: 'sway' }),
  coralFan: item('Coral Fan', 'ceramic', [1.18, 0.84, 0.34], ['#ff7f8f', '#ffb35a', '#c08af5'], (b, c) => {
    b.sphere(0.17, { y: 0.03, sy: 0.5, color: '#b8a8c8', seg: 9 });
    const branch = (x: number, y: number, a: number, l: number, n: number) => {
      const x2 = x + Math.sin(a) * l;
      const y2 = y + Math.cos(a) * l;
      b.cyl(0.018 + n * 0.007, 0.024 + n * 0.009, l * 1.05, { x: (x + x2) / 2, y: (y + y2) / 2, z: (n % 2) * 0.02, rz: -a, color: tint(c, (3 - n) * 0.03), finish: 'satin', seg: 6 });
      if (n === 0) b.sphere(0.028, { x: x2, y: y2, z: 0, color: tint(c, 0.14), finish: 'satin', seg: 6 });
      else {
        branch(x2, y2, a - 0.42, l * 0.8, n - 1);
        branch(x2, y2, a + 0.42, l * 0.8, n - 1);
      }
    };
    branch(0, 0.04, -0.38, 0.27, 3);
    branch(0, 0.04, 0.38, 0.27, 3);
  }),
  anemone: item('Sea Anemone', 'plant', [0.56, 0.5, 0.52], ['#ff8fae', '#a88af5', '#6fd6c0'], (b, c) => {
    b.cyl(0.17, 0.21, 0.2, { y: 0.1, color: tint(c, -0.08), finish: 'satin', seg: 14 });
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4;
      const r = 0.03 + (i / 22) * 0.17;
      b.capsule(0.022, 0.16, { x: Math.cos(a) * r * 1.2, y: 0.3 - r * 0.25, z: Math.sin(a) * r * 1.2, rz: -Math.cos(a) * r * 3.4, rx: Math.sin(a) * r * 3.4, color: i % 2 ? c : tint(c, 0.08), finish: 'satin' });
    }
    // somebody lives here
    b.sphere(0.055, { x: 0.08, y: 0.44, z: 0.08, sx: 1.5, color: '#ff8a3a', finish: 'gloss', seg: 10 });
    b.box(0.018, 0.09, 0.062, { x: 0.09, y: 0.44, z: 0.08, color: '#ffffff', r: 0.004 });
    b.cone(0.036, 0.06, { x: -0.01, y: 0.44, z: 0.08, rz: -PI / 2, sz: 0.4, color: '#ff8a3a', seg: 5 });
    b.sphere(0.01, { x: 0.135, y: 0.45, z: 0.118, color: EYE, seg: 5 });
  }, { anim: 'sway' }),
  seahorse: item('Seahorse', 'soft', [0.3, 0.9, 0.4], ['#ffb84a', '#ff8fae', '#8a9af5'], (b, c) => {
    b.sphere(0.15, { y: 0.02, sy: 0.4, color: '#e6cfa0', seg: 9 });
    b.tube([v3(0, 0.2, 0.09), v3(0, 0.12, 0), v3(0, 0.22, -0.09), v3(0, 0.38, -0.03), v3(0, 0.55, 0), v3(0, 0.7, -0.03)], 0.05, { color: c, finish: 'satin', seg: 24 });
    b.sphere(0.115, { y: 0.5, z: 0.01, sy: 1.35, color: c, finish: 'satin', seg: 12 });
    b.sphere(0.082, { y: 0.48, z: 0.055, sy: 1.35, color: tint(c, 0.14), finish: 'satin', seg: 10 });
    b.sphere(0.095, { y: 0.78, z: 0.02, color: c, finish: 'satin', seg: 12 });
    b.cyl(0.03, 0.038, 0.12, { y: 0.755, z: 0.14, rx: PI / 2 + 0.15, color: c, finish: 'satin', seg: 9 });
    eyes(b, 0.8, 0.09, 0.06, 0.018);
    for (let i = 0; i < 4; i++) b.cone(0.024, 0.07, { y: 0.87 - i * 0.075, z: -0.045 - i * 0.026, rx: -0.5 - i * 0.25, color: tint(c, 0.14), seg: 5 });
    b.sphere(0.075, { y: 0.52, z: -0.12, sx: 0.25, sy: 1.1, color: tint(c, 0.14), finish: 'satin', seg: 8 });
  }, { anim: 'bob' }),
  seaTurtle: item('Sea Turtle', 'soft', [0.88, 0.34, 0.84], ['#5fae7a', '#6fb0d8'], (b, c) => {
    b.sphere(0.28, { y: 0.16, sy: 0.62, sz: 1.12, theta: [0, PI * 0.56], color: c, finish: 'satin', seg: 16 });
    b.torus(0.265, 0.035, { y: 0.14, rx: PI / 2, sy: 1.12, color: tint(c, -0.08), finish: 'satin', seg: 24 });
    for (const [x, z] of [[0, 0], [0.12, 0.1], [-0.12, 0.1], [0.12, -0.12], [-0.12, -0.12], [0, 0.2], [0, -0.22]] as const) b.sphere(0.075, { x, y: 0.31 - (x * x + z * z) * 1.7, z, sy: 0.32, color: tint(c, 0.1), finish: 'satin', seg: 6 });
    b.sphere(0.095, { y: 0.18, z: 0.37, sz: 1.15, color: '#b8e0a0', finish: 'satin', seg: 12 });
    eyes(b, 0.21, 0.45, 0.05, 0.017);
    cheeks(b, 0.165, 0.45, 0.065, 0.015);
    for (const s of [-1, 1]) {
      b.sphere(0.13, { x: s * 0.31, y: 0.1, z: 0.18, sx: 1.25, sy: 0.24, sz: 0.55, ry: s * 0.6, color: '#b8e0a0', finish: 'satin', seg: 10 });
      b.sphere(0.08, { x: s * 0.2, y: 0.08, z: -0.3, sx: 1.0, sy: 0.3, sz: 0.8, color: '#b8e0a0', finish: 'satin', seg: 9 });
    }
  }),
  octopus: item('Octopus', 'soft', [0.8, 0.72, 0.8], ['#ff8fae', '#b08af5', '#ff9f6a'], (b, c) => {
    b.sphere(0.22, { y: 0.45, sy: 1.12, color: tint(c, -0.03), top: tint(c, 0.06), finish: 'satin', seg: 16 });
    b.cyl(0.17, 0.2, 0.14, { y: 0.24, color: c, finish: 'satin', seg: 16 });
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785 + 0.39;
      const p = (r: number, y: number) => v3(Math.cos(a) * r, y, Math.sin(a) * r);
      b.tube([p(0.1, 0.24), p(0.23, 0.1), p(0.32, 0.045), p(0.39, 0.1)], 0.045, { color: c, finish: 'satin', seg: 12 });
      b.sphere(0.036, { x: Math.cos(a) * 0.395, y: 0.115, z: Math.sin(a) * 0.395, color: tint(c, 0.1), finish: 'satin', seg: 7 });
    }
    eyes(b, 0.44, 0.205, 0.075, 0.034);
    cheeks(b, 0.36, 0.2, 0.12, 0.028);
    b.torus(0.026, 0.008, { y: 0.365, z: 0.21, arc: PI, rx: PI, color: tint(c, -0.2), seg: 9 });
    b.cone(0.07, 0.12, { x: 0.06, y: 0.72 - 0.07, rz: -0.3, color: '#ffd23d', seg: 5 });
  }),
  pufferFish: item('Puffer Fish', 'soft', [0.48, 0.54, 0.46], ['#ffd23d', '#8fd8f5'], (b, c) => {
    b.sphere(0.17, { y: 0.32, color: c, finish: 'satin', seg: 15 });
    b.sphere(0.15, { y: 0.28, z: 0.04, color: WHITE, finish: 'satin', seg: 13 });
    for (let i = 0; i < 22; i++) {
      const t = Math.acos(1 - (2 * (i + 0.5)) / 22);
      const a = i * 2.4;
      if (Math.sin(t) * Math.sin(a) > 0.62) continue;
      b.cone(0.014, 0.06, { x: Math.sin(t) * Math.cos(a) * 0.185, y: 0.32 + Math.cos(t) * 0.185, z: Math.sin(t) * Math.sin(a) * 0.185, rx: Math.atan2(Math.sin(t) * Math.sin(a), Math.cos(t)), rz: -Math.asin(Math.sin(t) * Math.cos(a)), color: tint(c, -0.08), seg: 5 });
    }
    eyes(b, 0.37, 0.145, 0.07, 0.03);
    b.torus(0.022, 0.011, { y: 0.3, z: 0.19, color: '#ff9f8a', seg: 10 });
    for (const s of [-1, 1]) b.sphere(0.06, { x: s * 0.18, y: 0.31, sx: 0.9, sy: 0.7, sz: 0.25, color: tint(c, 0.08), seg: 8 });
    b.cone(0.055, 0.09, { y: 0.33, z: -0.2, rx: PI / 2, sx: 0.3, color: tint(c, 0.08), seg: 6 });
    b.cyl(0.008, 0.008, 0.16, { y: 0.09, color: '#cfeefa', finish: 'glass', seg: 5 });
    b.sphere(0.09, { y: 0.0, sy: 0.4, color: '#e6cfa0', seg: 8 });
  }, { anim: 'bob' }),
  amphora: item('Sunken Amphora', 'ceramic', [0.58, 0.66, 0.46], ['#d98a5a', '#6fa8b8'], (b, c) => {
    b.lathe([[0.001, 0], [0.08, 0], [0.19, 0.2], [0.17, 0.38], [0.07, 0.5], [0.07, 0.6], [0.1, 0.64], [0.001, 0.62]], { rz: 0.22, color: c, seg: 18 });
    for (const y of [0.24, 0.3]) b.torus(0.186, 0.012, { x: -y * 0.2, y, rx: PI / 2, rz: 0, ry: 0.22, color: WHITE, seg: 20 });
    for (const s of [-1, 1]) b.torus(0.075, 0.016, { x: s * 0.12 - 0.1, y: 0.47, rz: 0.22, color: tint(c, -0.06), seg: 14 });
    b.sphere(0.24, { x: 0.02, y: 0, sy: 0.35, theta: [0, PI / 2], color: '#e6cfa0', seg: 10 });
    for (let i = 0; i < 3; i++) b.cyl(0.035, 0.035, 0.012, { x: 0.18 + i * 0.03, y: 0.05, z: 0.12 - i * 0.07, rx: 0.4, color: PAL.gold, finish: 'metal', seg: 10 });
    b.sphere(0.05, { x: -0.18, y: 0.2, z: 0.1, color: '#ff8f9f', seg: 7 });
  }),
  submarine: item('Little Submarine', 'metal', [0.82, 1.3, 1.62], ['#ffc23d', '#ff8fae', '#6fc4f0'], (b, c) => {
    b.sphere(0.5, { y: 0.52, sx: 0.8, sy: 0.82, sz: 1.5, color: c, finish: 'gloss', seg: 22 });
    b.cyl(0.18, 0.21, 0.28, { y: 0.98, z: -0.02, color: c, finish: 'gloss', seg: 18 });
    b.cyl(0.2, 0.2, 0.05, { y: 1.12, z: -0.02, color: '#ee5a5a', finish: 'gloss', seg: 18 });
    b.tube([v3(0, 1.1, -0.05), v3(0, 1.25, -0.05), v3(0, 1.26, 0.08)], 0.026, { color: PAL.silver, finish: 'metal' });
    b.sphere(0.24, { y: 0.55, z: 0.6, sz: 0.6, color: '#bfeefc', finish: 'gloss', seg: 16 });
    b.torus(0.235, 0.032, { y: 0.55, z: 0.62, color: PAL.gold, finish: 'metal', seg: 24 });
    for (const s of [-1, 1]) for (const z of [-0.26, 0.12]) {
      b.torus(0.095, 0.022, { x: s * 0.385, y: 0.58, z, ry: PI / 2, color: PAL.gold, finish: 'metal', seg: 16 });
      b.cyl(0.085, 0.085, 0.02, { x: s * 0.385, y: 0.58, z, rz: PI / 2, color: '#bfeefc', finish: 'gloss', seg: 14 });
    }
    for (let i = 0; i < 4; i++) b.box(0.07, 0.3, 0.03, { y: 0.52, z: -0.8, rz: i * 0.785, color: '#ee5a5a', r: 0.012 });
    b.sphere(0.05, { y: 0.52, z: -0.82, color: PAL.gold, finish: 'metal', seg: 9 });
    for (const s of [-1, 1]) {
      b.box(0.08, 0.08, 0.9, { x: s * 0.24, y: 0.05, color: '#8a8398', finish: 'metal', r: 0.03 });
      for (const z of [-0.25, 0.25]) b.cyl(0.02, 0.02, 0.16, { x: s * 0.24, y: 0.13, z, color: '#8a8398', seg: 6 });
    }
  }),
  columnRuin: item('Sunken Column', 'ceramic', [0.5, 1.12, 0.5], ['#e8e0d6', '#c8d8d6'], (b, c) => {
    b.box(0.5, 0.1, 0.5, { y: 0.05, color: c, r: 0.02 });
    b.cyl(0.17, 0.19, 0.76, { y: 0.48, color: tint(c, 0.02), seg: 16 });
    for (let i = 0; i < 12; i++) b.cyl(0.018, 0.018, 0.74, { x: Math.cos(i * 0.5236) * 0.178, y: 0.48, z: Math.sin(i * 0.5236) * 0.178, color: tint(c, -0.06), seg: 5 });
    b.cyl(0.17, 0.17, 0.14, { y: 0.93, rz: 0.14, rx: 0.08, color: c, seg: 16 });
    b.box(0.4, 0.08, 0.4, { x: 0.01, y: 1.05, rz: 0.14, color: c, r: 0.02 });
    b.sphere(0.09, { x: 0.16, y: 0.32, z: 0.12, color: '#ff8f9f', finish: 'satin', seg: 8 });
    b.sphere(0.06, { x: 0.18, y: 0.42, z: 0.1, color: '#ffb35a', finish: 'satin', seg: 7 });
    for (let i = 0; i < 4; i++) b.tube([v3(-0.16 - i * 0.02, 0.1, 0.12), v3(-0.2, 0.3 + i * 0.06, 0.14), v3(-0.16, 0.5 + i * 0.07, 0.12)], 0.015, { color: '#5fae7a', finish: 'satin' });
  }),
  jellyfish: item('Jellyfish', 'soft', [0.44, 0.86, 0.44], ['#ffb3d8', '#b8c8ff', '#a8f0e0'], (b, c) => {
    b.sphere(0.2, { y: 0.66, sy: 0.95, theta: [0, PI * 0.56], color: c, finish: 'glow', tag: 'glow', seg: 16 });
    for (let i = 0; i < 9; i++) b.sphere(0.045, { x: Math.cos(i * 0.698) * 0.18, y: 0.63, z: Math.sin(i * 0.698) * 0.18, color: tint(c, 0.08), finish: 'satin', seg: 7 });
    eyes(b, 0.68, 0.185, 0.06, 0.02);
    for (let i = 0; i < 7; i++) {
      const x = Math.cos(i * 0.9) * 0.1;
      const z = Math.sin(i * 0.9) * 0.1;
      b.tube([v3(x, 0.62, z), v3(x * 1.4, 0.42, z * 1.2), v3(x * 0.9, 0.25, z), v3(x * 1.3, 0.06 + (i % 3) * 0.05, z * 1.3)], 0.014, { color: tint(c, i % 2 ? 0.05 : -0.05), finish: 'satin', seg: 10 });
    }
  }, { glow: true, light: '#ffd0f0', anim: 'bob' }),
};

export const FAIRY: Record<string, ItemDef> = {
  mushroomHouse: item('Mushroom House', 'wood', [1.36, 1.64, 1.36], ['#ee5a5a', '#b08af5', '#ff9f5a', '#5fb0d8'], (b, c) => {
    b.lathe([[0.001, 0], [0.42, 0], [0.38, 0.3], [0.33, 0.7], [0.36, 0.92], [0.001, 0.92]], { color: '#fff0dc', seg: 22 });
    b.sphere(0.68, { y: 0.84, sy: 1.1, theta: [0, PI / 2], color: tint(c, -0.04), top: tint(c, 0.07), finish: 'satin', seg: 24 });
    b.cyl(0.66, 0.36, 0.1, { y: 0.8, color: '#ffe6cc', seg: 24 });
    for (const [a, t, r] of [[0.4, 0.75, 0.12], [1.5, 0.5, 0.13], [2.4, 0.95, 0.1], [1.4, 1.15, 0.09], [3.6, 0.7, 0.12], [5.2, 0.9, 0.11], [0.2, 1.2, 0.08], [2.8, 0.35, 0.08]] as const)
      b.sphere(r, { x: Math.sin(t) * Math.cos(a) * 0.68, y: 0.84 + Math.cos(t) * 0.745, z: Math.sin(t) * Math.sin(a) * 0.68, sx: 1 - Math.abs(Math.sin(t) * Math.cos(a)) * 0.65, sy: 1 - Math.cos(t) * 0.65, sz: 1 - Math.abs(Math.sin(t) * Math.sin(a)) * 0.65, color: WHITE, finish: 'satin', seg: 10 });
    b.box(0.26, 0.44, 0.08, { y: 0.23, z: 0.38, color: '#a9643f', r: 0.12, seg: 3 });
    b.sphere(0.018, { x: 0.08, y: 0.22, z: 0.43, color: PAL.gold, seg: 7 });
    b.cyl(0.085, 0.085, 0.04, { x: 0.2, y: 0.62, z: 0.3, rx: PI / 2, ry: 0, rz: -0.6, color: '#ffe9a0', finish: 'glow', tag: 'glow', seg: 14 });
    b.cyl(0.085, 0.085, 0.04, { x: -0.2, y: 0.62, z: 0.3, rx: PI / 2, rz: 0.6, color: '#ffe9a0', finish: 'glow', tag: 'glow', seg: 14 });
    b.cyl(0.05, 0.06, 0.26, { x: -0.32, y: 1.5, z: -0.1, color: '#c9c3cf', seg: 9 });
    b.box(0.3, 0.05, 0.2, { y: 0.02, z: 0.5, color: '#c3bccb', r: 0.02 });
    for (const s of [-1, 1]) tuft(b, s * 0.38, 0, 0.22);
  }, { glow: true, light: '#ffd9a0' }),
  toadstoolTable: item('Toadstool Table', 'wood', [0.86, 0.6, 0.84], ['#ee6a6a', '#ffb35a', '#8fc0f0'], (b, c) => {
    b.lathe([[0.001, 0], [0.2, 0], [0.13, 0.16], [0.13, 0.42], [0.001, 0.44]], { color: '#fff0dc', seg: 16 });
    b.sphere(0.42, { y: 0.4, sy: 0.42, theta: [0, PI / 2], color: c, finish: 'satin', seg: 24 });
    b.cyl(0.42, 0.2, 0.06, { y: 0.38, color: '#ffe6cc', seg: 22 });
    b.cyl(0.32, 0.36, 0.05, { y: 0.565, color: tint(c, 0.05), finish: 'satin', seg: 24 });
    for (let i = 0; i < 7; i++) b.sphere(0.05, { x: Math.cos(i * 0.9) * 0.38, y: 0.48, z: Math.sin(i * 0.9) * 0.38, sy: 0.7, color: WHITE, finish: 'satin', seg: 8 });
  }, { surfaces: [0.59] }),
  toadstoolSeat: item('Toadstool Seat', 'wood', [0.44, 0.4, 0.44], ['#ee6a6a', '#ffb35a', '#8fc0f0', '#c8a8ff'], (b, c) => {
    b.cyl(0.1, 0.13, 0.28, { y: 0.14, color: '#fff0dc', seg: 13 });
    b.sphere(0.22, { y: 0.24, sy: 0.66, theta: [0, PI / 2], color: c, finish: 'satin', seg: 18 });
    b.cyl(0.22, 0.1, 0.05, { y: 0.225, color: '#ffe6cc', seg: 16 });
    for (let i = 0; i < 6; i++) b.sphere(0.034, { x: Math.cos(i * 1.047) * 0.16, y: 0.335, z: Math.sin(i * 1.047) * 0.16, sy: 0.6, color: WHITE, finish: 'satin', seg: 7 });
  }),
  fireflyJar: item('Jar of Fireflies', 'glass', [0.2, 0.38, 0.2], ['#ffe06a', '#a8f0a0'], (b, c) => {
    b.cyl(0.1, 0.1, 0.22, { y: 0.12, color: '#cfeefa', finish: 'glass', seg: 16 });
    b.cyl(0.085, 0.1, 0.03, { y: 0.245, color: '#cfeefa', finish: 'glass', seg: 16 });
    b.cyl(0.088, 0.088, 0.04, { y: 0.275, color: '#c98a4a', seg: 14 });
    b.torus(0.075, 0.007, { y: 0.29, arc: PI, color: PAL.gold, finish: 'metal', seg: 14 });
    for (let i = 0; i < 6; i++) b.sphere(0.018, { x: Math.cos(i * 2.4) * 0.05, y: 0.06 + i * 0.03, z: Math.sin(i * 2.4) * 0.05, color: c, finish: 'glow', tag: 'glow', seg: 7 });
    b.sphere(0.06, { y: 0.02, sy: 0.35, color: '#8fcf87', seg: 8 });
  }, { mount: 'surface', glow: true, light: '#ffe89a' }),
  fairyDoor: item('Fairy Door', 'wood', [0.68, 1, 0.62], ['#8a62c8', '#4fae8a', '#ff8fae'], (b, c) => {
    b.sphere(0.3, { y: 0.02, z: -0.1, sy: 2.6, sx: 1.05, theta: [0, PI / 2], color: '#a9764f', seg: 14 });
    for (let i = 0; i < 5; i++) b.sphere(0.09, { x: Math.cos(i * 1.25) * 0.26, y: 0.04, z: Math.sin(i * 1.25) * 0.18 - 0.05, sy: 0.6, color: '#a9764f', seg: 8 });
    b.box(0.28, 0.44, 0.06, { y: 0.24, z: 0.17, color: c, r: 0.13, seg: 3, finish: 'satin' });
    b.torus(0.15, 0.03, { y: 0.32, z: 0.18, arc: PI, color: '#d9b27a', seg: 14 });
    b.sphere(0.018, { x: 0.08, y: 0.22, z: 0.21, color: PAL.gold, finish: 'metal', seg: 7 });
    heart(b, 0.09, 0.012, 0, 0.32, 0.205, '#ffe06a', { bevel: 0 });
    b.cyl(0.05, 0.04, 0.08, { x: 0.22, y: 0.5, z: 0.16, color: '#ffe9a0', finish: 'glow', tag: 'glow', seg: 8 });
    foliage(b, 0.17, { y: 0.82, z: -0.08, color: '#8fcf87', n: 6 });
    for (let i = 0; i < 4; i++) flower(b, -0.16 + i * 0.11, 0.8 + (i % 2) * 0.08, 0.08, 0.045, ['#ff9fc0', '#ffe06a', '#ffffff', '#c8a8ff'][i]);
  }, { glow: true }),
  flowerLamp: item('Bluebell Lamp', 'plant', [0.48, 1.14, 0.44], ['#8fa8ff', '#ff9fc8', '#ffe06a'], (b, c) => {
    b.tube([v3(0, 0, 0), v3(-0.03, 0.5, 0), v3(0, 0.95, 0), v3(0.12, 1.12, 0), v3(0.2 - 0.06, 1.02, 0)], 0.022, { color: '#5fae6b', seg: 20 });
    b.lathe([[0.02, 0.2], [0.09, 0.15], [0.1, 0.06], [0.15, 0], [0.13, 0.01], [0.08, 0.07], [0.001, 0.16]], { x: 0.13, y: 0.82, color: c, finish: 'glow', tag: 'glow', seg: 14 });
    b.sphere(0.026, { x: 0.13, y: 0.83, color: '#fff0a0', finish: 'glow', tag: 'glow', seg: 7 });
    for (let i = 0; i < 5; i++) leaf(b, 0, 0.05 + i * 0.05, 0, 0.3, i * 1.3, 0.7, i % 2 ? '#7cc47f' : '#5fae6b');
  }, { glow: true, light: '#e0d8ff' }),
  dragonfly: item('Butterfly Bush', 'plant', [0.58, 0.88, 0.58], ['#b08af5', '#ff9fc8'], (b, c) => {
    foliage(b, 0.23, { y: 0.28, color: '#7cc47f', n: 7, seed: 3 });
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785;
      b.cone(0.045, 0.26, { x: Math.cos(a) * 0.2, y: 0.52 + (i % 3) * 0.04, z: Math.sin(a) * 0.18, rz: -Math.cos(a) * 0.4, rx: Math.sin(a) * 0.4, color: tint(c, (i % 2) * 0.06), finish: 'fabric', seg: 7 });
    }
    for (const [x, y, z, col] of [[0.16, 0.78, 0.12, '#ffb84a'], [-0.2, 0.7, 0.16, '#7fd6f5'], [0, 0.82, -0.06, '#ff8fae']] as const) {
      b.capsule(0.01, 0.05, { x, y, z, rx: 0.4, color: INK });
      for (const s of [-1, 1]) b.sphere(0.045, { x: x + s * 0.04, y: y + 0.012, z, sy: 1.1, sz: 0.2, ry: s * 0.6, color: col, finish: 'satin', seg: 8 });
    }
  }, { anim: 'sway' }),
};

export const SPOOKY: Record<string, ItemDef> = {
  tombstone: item('Old Gravestone', 'ceramic', [0.58, 0.7, 0.38], ['#b8b4c8', '#a0a8b8'], (b, c) => {
    b.box(0.58, 0.08, 0.34, { y: 0.04, color: tint(c, -0.06), r: 0.02 });
    b.box(0.42, 0.42, 0.13, { y: 0.28, rz: 0.03, color: c, r: 0.025 });
    b.cyl(0.21, 0.21, 0.13, { x: -0.008, y: 0.49, rx: PI / 2, color: c, seg: 22 });
    b.sphere(0.05, { x: -0.005, y: 0.46, z: 0.07, sz: 0.3, color: tint(c, -0.16), seg: 10 });
    for (let i = 0; i < 3; i++) b.sphere(0.022, { x: -0.045 + i * 0.04, y: 0.53 + (i === 1 ? 0.014 : 0), z: 0.07, sz: 0.3, color: tint(c, -0.16), seg: 7 });
    b.box(0.22, 0.026, 0.01, { y: 0.32, z: 0.068, color: tint(c, -0.16), r: 0 });
    b.box(0.15, 0.026, 0.01, { y: 0.26, z: 0.068, color: tint(c, -0.16), r: 0 });
    b.sphere(0.07, { x: -0.18, y: 0.1, z: 0.12, sy: 0.5, color: '#7fae7a', seg: 8 });
    flower(b, 0.17, 0.12, 0.14, 0.05, '#ffb3d8');
  }),
  ghost: item('Friendly Ghost', 'soft', [0.58, 0.9, 0.5], ['#ffffff', '#e0d8ff', '#d8f5e8'], (b, c) => {
    b.lathe([[0.001, 0.8], [0.09, 0.78], [0.17, 0.68], [0.19, 0.5], [0.21, 0.2], [0.23, 0.12]], { color: tint(c, -0.03), top: c, finish: 'satin', seg: 20 });
    for (let i = 0; i < 8; i++) b.sphere(0.064, { x: Math.cos(i * 0.785) * 0.18, y: 0.13, z: Math.sin(i * 0.785) * 0.18, color: tint(c, -0.03), finish: 'satin', seg: 8 });
    b.cyl(0.2, 0.2, 0.02, { y: 0.13, color: tint(c, -0.1), seg: 16 });
    eyes(b, 0.58, 0.165, 0.065, 0.03);
    cheeks(b, 0.5, 0.18, 0.1, 0.026);
    b.sphere(0.022, { y: 0.49, z: 0.185, sy: 1.3, sz: 0.4, color: '#5a4a6e', seg: 8 });
    for (const s of [-1, 1]) b.capsule(0.036, 0.08, { x: s * 0.215, y: 0.42, z: 0.05, rz: s * 1.0, color: c, finish: 'satin' });
    b.cone(0.05, 0.11, { x: 0.05, y: 0.84, rz: -0.3, color: '#ff9f4a', seg: 8 });
  }, { anim: 'bob' }),
  hauntedTree: item('Crooked Tree', 'wood', [1.26, 1.94, 0.46], ['#6a5a78', '#7a6058'], (b, c) => {
    b.tube([v3(0, 0, 0), v3(0.08, 0.45, 0), v3(-0.06, 0.9, 0), v3(0.05, 1.3, 0)], 0.12, { color: c, seg: 20 });
    const arm = (p: [number, number][], r: number) => b.tube(p.map(([x, y]) => v3(x, y, 0.02)), r, { color: tint(c, 0.03) });
    arm([[-0.03, 0.95], [-0.28, 1.16], [-0.34, 1.4], [-0.55, 1.5]], 0.05);
    arm([[0.03, 1.1], [0.28, 1.28], [0.3, 1.52], [0.52, 1.66]], 0.05);
    arm([[0.04, 1.28], [0.02, 1.55], [0.14, 1.75], [0.08, 1.9]], 0.042);
    arm([[-0.33, 1.36], [-0.28, 1.6], [-0.38, 1.76]], 0.03);
    arm([[0.29, 1.4], [0.46, 1.42], [0.58, 1.32]], 0.03);
    for (let i = 0; i < 5; i++) b.sphere(0.09, { x: Math.cos(i * 1.257) * 0.14, y: 0.03, z: Math.sin(i * 1.257) * 0.14, sy: 0.6, color: c, seg: 8 });
    for (const s of [-1, 1]) b.sphere(0.034, { x: 0.02 + s * 0.05, y: 0.74, z: 0.105, sz: 0.5, sy: 1.3, color: '#ffd24a', finish: 'glow', tag: 'glow', seg: 8 });
    b.torus(0.045, 0.014, { x: 0.03, y: 0.6, z: 0.115, arc: PI, rx: PI, color: '#ffd24a', finish: 'glow', tag: 'glow', seg: 10 });
    // two bats asleep on a branch
    for (const x of [-0.46, 0.44]) {
      b.sphere(0.055, { x, y: x < 0 ? 1.36 : 1.52, z: 0.02, sy: 1.3, color: '#5a4a80', seg: 9 });
      for (const s of [-1, 1]) b.cone(0.04, 0.12, { x: x + s * 0.05, y: x < 0 ? 1.37 : 1.53, z: 0.02, sz: 0.4, color: '#4a3a6e', seg: 4 });
    }
    for (let i = 0; i < 5; i++) leaf(b, [-0.55, 0.52, 0.08, -0.38, 0.58][i], [1.52, 1.68, 1.9, 1.76, 1.33][i], 0.02, 0.16, i * 1.7, 0.2, ['#ff9f4a', '#b08af5'][i % 2]);
  }, { glow: true }),
  jackLantern: item('Pumpkin Lantern', 'plant', [0.46, 0.48, 0.46], ['#ff9a2e', '#ffc25a', '#b08af5'], (b, c) => {
    for (let i = 0; i < 8; i++) b.sphere(0.13, { x: Math.cos(i * 0.785) * 0.1, y: 0.18, z: Math.sin(i * 0.785) * 0.1, sy: 1.3, color: i % 2 ? c : tint(c, -0.04), finish: 'satin', seg: 10 });
    b.tube([v3(0, 0.33, 0), v3(0.01, 0.41, 0), v3(0.05, 0.45, 0)], 0.026, { color: '#6fa85a' });
    for (const s of [-1, 1]) b.cone(0.036, 0.055, { x: s * 0.075, y: 0.24, z: 0.212, sz: 0.4, color: '#ffe89a', finish: 'glow', tag: 'glow', seg: 3 });
    b.cone(0.02, 0.03, { y: 0.19, z: 0.228, sz: 0.4, color: '#ffe89a', finish: 'glow', tag: 'glow', seg: 3 });
    b.torus(0.07, 0.018, { y: 0.15, z: 0.213, arc: PI, rx: PI, sz: 0.6, color: '#ffe89a', finish: 'glow', tag: 'glow', seg: 12 });
    leaf(b, 0.03, 0.36, 0.02, 0.14, 1.2, 0.2, '#7cc47f');
  }, { glow: true, light: '#ffb45a', anim: 'flicker' }),
  witchBroom: item('Broomstick', 'wood', [0.4, 1.42, 0.4], ['#c98a4a', '#8a62c8'], (b, c) => {
    b.cyl(0.18, 0.2, 0.08, { y: 0.04, color: '#6a5a78', seg: 14 });
    b.cyl(0.02, 0.022, 1.15, { x: 0.02, y: 0.62, rz: -0.06, color: c, seg: 7 });
    for (let i = 0; i < 14; i++) b.cone(0.026, 0.42, { x: 0.05 + Math.cos(i * 2.4) * 0.06, y: 1.2, z: Math.sin(i * 2.4) * 0.06, rx: PI + Math.sin(i * 2.4) * 0.16, rz: Math.cos(i * 2.4) * 0.16, color: i % 2 ? '#e6bd6a' : '#d0a050', seg: 5 });
    for (const y of [1.03, 1.08]) b.torus(0.05, 0.014, { x: 0.045, y, rx: PI / 2, color: '#b08af5', seg: 12 });
    b.torus(0.06, 0.018, { x: -0.02, y: 1.06, z: 0.06, sy: 0.6, color: '#ff8fae', finish: 'satin', seg: 10 });
    b.torus(0.06, 0.018, { x: 0.11, y: 1.06, z: 0.06, sy: 0.6, color: '#ff8fae', finish: 'satin', seg: 10 });
  }),
  candyBucket: item('Trick-or-Treat Bucket', 'plastic', [0.32, 0.4, 0.32], ['#ff9a2e', '#8fd06a', '#b08af5'], (b, c) => {
    b.sphere(0.16, { y: 0.15, sy: 0.95, theta: [PI * 0.25, PI * 0.75], color: c, finish: 'gloss', seg: 16 });
    b.torus(0.115, 0.016, { y: 0.255, rx: PI / 2, color: tint(c, -0.08), finish: 'gloss', seg: 20 });
    b.torus(0.12, 0.009, { y: 0.26, arc: PI, color: '#4a4258', seg: 16 });
    for (let i = 0; i < 7; i++) b.sphere(0.036, { x: Math.cos(i * 2.4) * 0.06, y: 0.265 + (i % 3) * 0.02, z: Math.sin(i * 2.4) * 0.06, color: ['#ff6f8f', '#ffd23d', '#7fc4f0', '#ffffff', '#8fdc9a'][i % 5], finish: 'gloss', seg: 7 });
    for (const s of [-1, 1]) b.cone(0.026, 0.04, { x: s * 0.055, y: 0.17, z: 0.15, sz: 0.4, color: '#4a3a5e', seg: 3 });
    b.torus(0.05, 0.012, { y: 0.115, z: 0.148, arc: PI, rx: PI, color: '#4a3a5e', seg: 11 });
  }),
  coffin: item('Cosy Coffin', 'wood', [0.88, 0.48, 1.76], ['#8a62a8', '#a9643f'], (b, c) => {
    const s = new THREE.Shape();
    for (const [i, [x, y]] of ([[-0.24, 0.84], [0.24, 0.84], [0.38, 0.4], [0.24, -0.84], [-0.24, -0.84], [-0.38, 0.4]] as const).entries()) if (i) s.lineTo(x, y); else s.moveTo(x, y);
    s.closePath();
    b.shape(s, 0.32, { y: 0.17, rx: -PI / 2, color: c, bevel: 0.015, finish: 'satin' });
    b.shape(s, 0.02, { y: 0.35, rx: -PI / 2, sx: 0.86, sy: 0.92, color: '#ffd9e6', bevel: 0, finish: 'fabric' });
    b.box(0.4, 0.12, 0.26, { y: 0.39, z: -0.58, color: WHITE, r: 0.055, finish: 'fabric' });
    b.box(0.56, 0.09, 0.9, { y: 0.38, z: 0.18, color: '#c8a8ff', r: 0.04, finish: 'fabric' });
    b.shape(s, 0.05, { x: 0.36, y: 0.26, rx: -PI / 2, ry: 1.15, color: tint(c, 0.05), bevel: 0.01, finish: 'satin', sx: 0.55 });
    heart(b, 0.14, 0.02, 0, 0.18, 0.87, PAL.gold);
  }, { surfaces: [0.43] }),
  crow: item('Raven', 'soft', [0.2, 0.36, 0.46], ['#5a5080', '#7a6a9a'], (b, c) => {
    b.sphere(0.09, { y: 0.15, sz: 1.5, rx: -0.35, color: c, finish: 'satin', seg: 12 });
    b.sphere(0.068, { y: 0.265, z: 0.09, color: c, finish: 'satin', seg: 11 });
    b.cone(0.024, 0.09, { y: 0.255, z: 0.175, rx: PI / 2 + 0.1, color: '#ffb84a', finish: 'gloss', seg: 7 });
    eyes(b, 0.285, 0.14, 0.036, 0.014);
    for (const s of [-1, 1]) {
      b.sphere(0.07, { x: s * 0.075, y: 0.16, z: -0.03, sx: 0.3, sz: 1.9, rx: -0.35, color: tint(c, -0.05), seg: 9 });
      b.cyl(0.008, 0.008, 0.08, { x: s * 0.03, y: 0.04, color: '#ffb84a', seg: 5 });
    }
    b.box(0.08, 0.02, 0.16, { y: 0.1, z: -0.16, rx: -0.4, color: tint(c, -0.05), r: 0.006 });
    b.cone(0.04, 0.09, { y: 0.345 - 0.03, z: 0.08, color: '#4a3a5e', seg: 9 });
  }),
  witchHat: item('Witch’s Hat', 'textile', [0.38, 0.32, 0.38], ['#6a4a9a', '#4a4a6a'], (b, c) => {
    b.cyl(0.18, 0.185, 0.02, { y: 0.012, color: c, finish: 'fabric', seg: 24 });
    b.cone(0.105, 0.22, { y: 0.125, color: c, finish: 'fabric', seg: 16 });
    b.cone(0.05, 0.14, { x: 0.025, y: 0.255, rz: -0.55, color: c, finish: 'fabric', seg: 12 });
    b.torus(0.098, 0.017, { y: 0.04, rx: PI / 2, color: '#ff9f4a', finish: 'satin', seg: 20 });
    b.box(0.05, 0.045, 0.02, { y: 0.042, z: 0.112, color: PAL.gold, finish: 'metal', r: 0.006 });
  }, { mount: 'surface' }),
  ironFence: item('Iron Fence', 'metal', [1.26, 0.86, 0.14], ['#5a5078', '#6a7a8a'], (b, c) => {
    for (const s of [-1, 1]) {
      b.box(0.11, 0.78, 0.11, { x: s * 0.56, y: 0.39, color: '#a8a4b8', r: 0.02 });
      b.sphere(0.066, { x: s * 0.56, y: 0.81 - 0.02, color: '#a8a4b8', seg: 9 });
    }
    for (const y of [0.14, 0.52]) b.box(1.04, 0.03, 0.03, { y, color: c, r: 0 });
    for (let i = 0; i < 6; i++) {
      b.cyl(0.013, 0.013, 0.6, { x: -0.4 + i * 0.16, y: 0.36, color: c, seg: 6 });
      b.cone(0.028, 0.08, { x: -0.4 + i * 0.16, y: 0.69, color: c, seg: 5 });
    }
    b.torus(0.1, 0.01, { y: 0.33, color: c, seg: 16 });
  }),
  cauldronBig: item('Bubbling Cauldron', 'metal', [0.92, 0.92, 0.84], ['#5a5078', '#4a6a6a'], (b, c) => {
    for (let i = 0; i < 6; i++) b.cyl(0.04, 0.045, 0.52, { x: Math.cos(i * 1.047) * 0.2, y: 0.06, z: Math.sin(i * 1.047) * 0.2, rz: PI / 2, ry: -i * 1.047, color: '#8a5a3f', seg: 7 });
    for (let i = 0; i < 5; i++) b.cone(0.07, 0.24, { x: Math.cos(i * 1.257) * 0.18, y: 0.2, z: Math.sin(i * 1.257) * 0.18, color: '#ff8a2e', top: '#ffe06a', finish: 'glow', tag: 'glow', seg: 7 });
    b.sphere(0.34, { y: 0.52, sy: 0.86, theta: [PI * 0.24, PI * 0.76], color: c, finish: 'satin', seg: 22 });
    b.torus(0.255, 0.036, { y: 0.74, rx: PI / 2, color: tint(c, -0.05), finish: 'satin', seg: 24 });
    b.cyl(0.24, 0.24, 0.02, { y: 0.73, color: '#8fe06a', finish: 'glow', tag: 'glow', seg: 20 });
    for (const [x, z, r] of [[-0.08, 0.06, 0.07], [0.1, 0.02, 0.055], [0.02, -0.1, 0.06], [0.06, 0.13, 0.04]] as const) b.sphere(r, { x, y: 0.75, z, color: '#a8f07a', finish: 'gloss', seg: 10 });
    b.sphere(0.03, { x: 0.02, y: 0.88, z: 0.02, color: '#a8f07a', finish: 'gloss', seg: 8 });
    for (const s of [-1, 1]) b.torus(0.07, 0.014, { x: s * 0.33, y: 0.62, ry: PI / 2, color: tint(c, -0.1), finish: 'metal', seg: 14 });
  }, { glow: true, light: '#a8f09a' }),
};

export const DINO: Record<string, ItemDef> = {
  trex: item('T-Rex', 'soft', [0.74, 1.46, 1.66], ['#6fb86a', '#ff9f6a', '#8a9af5'], (b, c) => {
    b.sphere(0.5, { y: 0.66, z: -0.06, sx: 0.56, sy: 0.62, sz: 0.8, rx: -0.4, color: c, finish: 'satin', seg: 16 });
    b.sphere(0.5, { y: 0.63, z: 0.02, sx: 0.44, sy: 0.54, sz: 0.68, rx: -0.4, color: '#fff0c8', finish: 'satin', seg: 14 });
    b.tube([v3(0, 0.6, -0.26), v3(0, 0.4, -0.52), v3(0, 0.3, -0.72), v3(0, 0.36, -0.86)], 0.1, { color: c, finish: 'satin' });
    b.cone(0.1, 0.2, { y: 0.4, z: -0.92, rx: -1.0, color: c, finish: 'satin', seg: 9 });
    b.sphere(0.25, { y: 1.14, z: 0.24, sz: 1.2, color: c, finish: 'satin', seg: 15 });
    b.box(0.34, 0.2, 0.34, { y: 1.07, z: 0.46, color: c, r: 0.09, finish: 'satin' });
    b.box(0.3, 0.08, 0.32, { y: 0.93, z: 0.4, color: tint(c, 0.06), r: 0.035, finish: 'satin' });
    for (let i = 0; i < 6; i++) b.cone(0.018, 0.045, { x: -0.12 + i * 0.048, y: 0.965, z: 0.6, rx: PI, color: '#ffffff', seg: 4 });
    eyes(b, 1.26, 0.42, 0.14, 0.036);
    for (const s of [-1, 1]) {
      b.sphere(0.016, { x: s * 0.06, y: 1.13, z: 0.63, color: tint(c, -0.2), seg: 6 });
      b.sphere(0.15, { x: s * 0.22, y: 0.42, z: -0.06, sy: 1.3, color: tint(c, -0.03), finish: 'satin', seg: 11 });
      b.cyl(0.065, 0.075, 0.26, { x: s * 0.22, y: 0.16, z: 0.0, color: tint(c, -0.04), finish: 'satin', seg: 9 });
      b.sphere(0.11, { x: s * 0.22, y: 0.04, z: 0.07, sy: 0.45, sz: 1.4, color: tint(c, -0.04), finish: 'satin', seg: 9 });
      b.capsule(0.034, 0.12, { x: s * 0.24, y: 0.76, z: 0.3, rx: 1.1, color: tint(c, -0.03), finish: 'satin' });
    }
    for (let i = 0; i < 6; i++) b.cone(0.05, 0.11, { y: [1.4, 1.26, 1.05, 0.86, 0.66, 0.5][i], z: [0.18, -0.0, -0.18, -0.36, -0.46, -0.6][i], rx: -0.3 - i * 0.22, sx: 0.5, color: '#ffc25a', seg: 5 });
  }),
  longneck: item('Longneck', 'soft', [0.74, 1.94, 2.02], ['#7fb0e8', '#a8c86a', '#ffb3c8'], (b, c) => {
    b.sphere(0.5, { y: 0.62, z: -0.14, sx: 0.74, sy: 0.7, sz: 1.05, color: c, finish: 'satin', seg: 17 });
    b.sphere(0.5, { y: 0.56, z: -0.12, sx: 0.64, sy: 0.6, sz: 0.94, color: tint(c, 0.12), finish: 'satin', seg: 14 });
    for (const sx of [-1, 1]) for (const z of [-0.42, 0.14]) {
      b.cyl(0.11, 0.12, 0.44, { x: sx * 0.22, y: 0.22, z, color: tint(c, -0.05), finish: 'satin', seg: 11 });
      for (let i = 0; i < 3; i++) b.sphere(0.028, { x: sx * 0.22 + (i - 1) * 0.06, y: 0.03, z: z + 0.11, color: WHITE, seg: 6 });
    }
    b.tube([v3(0, 0.72, 0.22), v3(0, 0.98, 0.5), v3(0, 1.36, 0.52), v3(0, 1.74, 0.5)], 0.105, { color: c, finish: 'satin', seg: 20 });
    b.sphere(0.155, { y: 1.8, z: 0.55, sz: 1.35, sy: 0.9, color: c, finish: 'satin', seg: 14 });
    eyes(b, 1.85, 0.66, 0.088, 0.026);
    cheeks(b, 1.77, 0.69, 0.105, 0.024);
    b.tube([v3(0, 0.62, -0.58), v3(0, 0.44, -0.82), v3(0, 0.3, -0.94), v3(0, 0.34, -1.04)], 0.07, { color: c, finish: 'satin' });
    for (const [x, y, z, r] of [[0.27, 0.82, -0.1, 0.08], [-0.25, 0.86, -0.3, 0.09], [0.22, 0.88, -0.4, 0.07], [-0.24, 0.84, 0.05, 0.07], [0.06, 1.3, 0.42, 0.05], [0.0, 0.98, -0.2, 0.08]] as const) b.sphere(r, { x, y, z, sx: 0.6, sy: 0.6, color: tint(c, -0.1), finish: 'satin', seg: 8 });
    leaf(b, 0.02, 1.74, 0.76, 0.2, 0.3, 0.2, '#6fbf6a');
  }),
  tricera: item('Triceratops', 'soft', [0.76, 1.02, 1.58], ['#ff9f7a', '#8fc87a', '#b09af0'], (b, c) => {
    b.sphere(0.5, { y: 0.45, z: -0.12, sx: 0.64, sy: 0.62, sz: 0.94, color: c, finish: 'satin', seg: 16 });
    for (const sx of [-1, 1]) for (const z of [-0.36, 0.12]) b.cyl(0.09, 0.1, 0.32, { x: sx * 0.19, y: 0.16, z, color: tint(c, -0.05), finish: 'satin', seg: 10 });
    b.cyl(0.33, 0.33, 0.07, { y: 0.64, z: 0.24, rx: PI / 2 - 0.25, color: tint(c, 0.08), finish: 'satin', seg: 22 });
    for (let i = 0; i < 9; i++) b.sphere(0.045, { x: Math.cos((i / 8) * PI) * 0.33, y: 0.64 + Math.sin((i / 8) * PI) * 0.32, z: 0.24 - Math.sin((i / 8) * PI) * 0.08, color: '#ffe6b0', finish: 'satin', seg: 8 });
    b.sphere(0.21, { y: 0.55, z: 0.42, sz: 1.15, color: c, finish: 'satin', seg: 14 });
    b.sphere(0.12, { y: 0.47, z: 0.62, color: tint(c, 0.06), finish: 'satin', seg: 11 });
    for (const s of [-1, 1]) b.cone(0.038, 0.26, { x: s * 0.12, y: 0.78, z: 0.5, rx: 0.7, rz: -s * 0.15, color: WHITE, finish: 'gloss', seg: 9 });
    b.cone(0.036, 0.13, { y: 0.63, z: 0.69, rx: 0.6, color: WHITE, finish: 'gloss', seg: 9 });
    eyes(b, 0.6, 0.6, 0.12, 0.028);
    cheeks(b, 0.52, 0.62, 0.15, 0.026);
    b.cone(0.1, 0.36, { y: 0.4, z: -0.66, rx: -1.75, color: c, finish: 'satin', seg: 10 });
  }),
  dinoNest: item('Dino Nest', 'plant', [0.88, 0.5, 0.86], ['#fff0d8', '#c8e8f5', '#ffd9e6'], (b, c) => {
    for (let i = 0; i < 18; i++) b.capsule(0.032, 0.26, { x: Math.cos(i * 0.349) * 0.35, y: 0.07 + (i % 3) * 0.05, z: Math.sin(i * 0.349) * 0.35, rx: PI / 2, rz: i * 0.349 + (i % 2 ? 0.3 : -0.2), color: ['#c9a06a', '#a9764f', '#d9b98a'][i % 3] });
    b.cyl(0.34, 0.3, 0.08, { y: 0.05, color: '#d9b98a', seg: 16 });
    for (const [x, z, r] of [[-0.13, 0.05, 0.1], [0.13, 0.1, -0.15], [0.02, -0.14, 0]] as const) {
      b.sphere(0.12, { x, y: 0.21, z, sy: 1.35, rz: r, color: c, finish: 'satin', seg: 13 });
      for (let i = 0; i < 4; i++) b.sphere(0.024, { x: x + Math.cos(i * 1.7) * 0.085, y: 0.2 + i * 0.03, z: z + Math.abs(Math.sin(i * 1.7)) * 0.085, color: '#a8d08a', seg: 7 });
    }
    b.sphere(0.075, { x: 0.02, y: 0.39, z: -0.12, color: '#8fc87a', finish: 'satin', seg: 11 });
    eyes(b, 0.41, -0.055, 0.032, 0.013, 0.02);
    b.sphere(0.085, { x: 0.02, y: 0.44, z: -0.13, sy: 0.6, theta: [0, PI / 2], color: c, finish: 'satin', seg: 9 });
  }),
  fossil: item('Fossil', 'ceramic', [0.88, 0.28, 0.66], ['#d9c3a0', '#b8a8b8'], (b, c) => {
    b.sphere(0.44, { y: 0.06, sy: 0.4, sz: 0.74, color: c, seg: 12 });
    b.box(0.8, 0.08, 0.5, { y: 0.17, rx: 0.12, color: tint(c, 0.05), r: 0.035 });
    b.tube([v3(-0.28, 0.22, 0.02), v3(-0.05, 0.225, -0.08), v3(0.12, 0.225, -0.04), v3(0.26, 0.225, 0.07)], 0.022, { color: WHITE });
    for (let i = 0; i < 6; i++) b.capsule(0.012, 0.13, { x: -0.18 + i * 0.065, y: 0.225, z: -0.03 - Math.sin(i * 0.6) * 0.03, rx: PI / 2 - 0.12, color: WHITE });
    b.sphere(0.075, { x: -0.31, y: 0.225, z: 0.05, sx: 1.4, sy: 0.5, color: WHITE, seg: 10 });
    b.sphere(0.018, { x: -0.3, y: 0.265, z: 0.05, color: tint(c, -0.2), seg: 6 });
  }),
  amber: item('Amber', 'glass', [0.26, 0.32, 0.26], ['#ffb02e', '#ff8a4a'], (b, c) => {
    b.cyl(0.11, 0.13, 0.05, { y: 0.025, color: WOOD.walnut, seg: 14 });
    b.sphere(0.115, { y: 0.18, sy: 1.25, color: c, finish: 'glass', seg: 14 });
    b.sphere(0.075, { y: 0.17, sy: 1.3, color: tint(c, -0.05), finish: 'glass', seg: 10 });
    b.capsule(0.011, 0.04, { y: 0.19, z: 0.02, rz: 0.4, color: '#5a3a2a' });
    for (const s of [-1, 1]) b.sphere(0.024, { x: s * 0.024, y: 0.205, z: 0.02, sy: 0.6, sz: 0.3, rz: s * 0.4, color: '#fff0d0', seg: 7 });
  }, { mount: 'surface' }),
  giantFern: item('Giant Fern', 'plant', [1.08, 0.86, 1.1], ['#5fae5a', '#8fc84a'], (b, c) => {
    b.cyl(0.08, 0.13, 0.62, { y: 0.31, color: '#8a6248', seg: 9 });
    for (let i = 0; i < 5; i++) b.torus(0.11 - i * 0.007, 0.016, { y: 0.08 + i * 0.12, rx: PI / 2, color: '#a97a58', seg: 11 });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * PI * 2;
      const up = i % 2 ? 0.5 : 0.95;
      const p = (t: number) => v3(Math.cos(a) * t * 0.52, 0.62 + Math.sin(up) * t * 0.7 - t * t * 0.38, Math.sin(a) * t * 0.52);
      b.tube([p(0), p(0.35), p(0.7), p(1)], 0.012, { color: tint(c, -0.08), seg: 8 });
      for (let k = 1; k < 7; k++) {
        const q = p(k / 6);
        for (const s of [-1, 1]) b.sphere(0.075 - k * 0.006, { x: q.x - Math.sin(a) * s * 0.055, y: q.y, z: q.z + Math.cos(a) * s * 0.055, sx: 1.2, sy: 0.18, sz: 0.55, ry: -a + s * 1.0, color: k % 2 ? c : tint(c, 0.05), finish: 'satin', seg: 6 });
      }
    }
  }, { anim: 'sway' }),
};

export const CLOUDS: Record<string, ItemDef> = {
  unicorn: item('Unicorn', 'soft', [0.38, 1.28, 0.96], ['#ffffff', '#ffe1f0', '#dce6ff'], (b, c) => {
    const h = beast(b, { c, body: [0.38, 0.38, 0.66], leg: 0.34, legR: 0.055, legC: c, neck: 0.2, head: 0.155, snout: '#ffd3e4', ear: 'point', tail: 'none' });
    for (let i = 0; i < 4; i++) b.cone(0.034 - i * 0.007, 0.07, { y: h.y + 0.17 + i * 0.05, z: h.z + 0.06 + i * 0.014, rx: 0.25, color: i % 2 ? '#ffe9a0' : PAL.gold, finish: 'gloss', seg: 8 });
    const cols = ['#ff9fc0', '#ffd98a', '#a8e8c8', '#a8d0ff', '#d0b0ff'];
    for (let i = 0; i < 8; i++) b.sphere(0.075, { x: (i % 2 ? 1 : -1) * 0.02, y: h.y + 0.15 - i * 0.068, z: h.z - 0.07 - i * 0.026, sx: 0.8, color: cols[i % 5], finish: 'fabric', seg: 8 });
    for (let i = 0; i < 5; i++) b.sphere(0.066 - i * 0.004, { x: (i - 2) * 0.012, y: 0.6 - i * 0.085, z: -0.36 - Math.sin(i * 0.8) * 0.07, color: cols[i], finish: 'fabric', seg: 8 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(0.056, 0.062, 0.07, { x: sx * 0.106, y: 0.035, z: sz * 0.198, color: PAL.gold, finish: 'gloss', seg: 9 });
  }),
  rainbowArch: item('Rainbow', 'glass', [1.82, 0.96, 0.44], ['#ff8fae'], (b) => {
    ['#ff8f9f', '#ffb87a', '#ffe58a', '#a0e0a8', '#9fd0ff', '#c8b0ff'].forEach((c, i) => b.torus(0.78 - i * 0.07, 0.037, { y: 0.14, arc: PI, sz: 2.2, color: c, finish: 'satin', seg: 34 }));
    for (const s of [-1, 1]) for (const [x, y, z, r] of [[0, 0.16, 0, 0.18], [-0.17, 0.11, 0.04, 0.13], [0.17, 0.11, 0.03, 0.13], [0.03, 0.1, 0.14, 0.11]] as const) b.sphere(r, { x: s * 0.61 + x, y, z, color: '#ffffff', finish: 'fabric', seg: 11 });
  }),
  cloudSeat: item('Cloud Seat', 'soft', [1.02, 0.78, 0.78], ['#ffffff', '#ffe1ee', '#dcebff'], (b, c) => {
    for (const [x, y, z, r] of [[-0.3, 0.2, 0.08, 0.21], [0, 0.18, 0.16, 0.23], [0.3, 0.2, 0.08, 0.21], [-0.16, 0.18, -0.06, 0.23], [0.16, 0.18, -0.06, 0.23]] as const) b.sphere(r, { x, y, z, sy: 0.85, color: tint(c, -0.02), top: c, finish: 'fabric', seg: 13 });
    for (const [x, y, r] of [[-0.3, 0.46, 0.19], [0, 0.54, 0.23], [0.3, 0.46, 0.19]] as const) b.sphere(r, { x, y, z: -0.2, sz: 0.8, color: tint(c, -0.02), top: c, finish: 'fabric', seg: 13 });
    b.shape(starShape(0.13, 0.062), 0.05, { x: 0.18, y: 0.46, z: 0.02, rx: -0.3, color: '#ffe06a', finish: 'fabric', bevel: 0.025 });
  }),
  starLamp2: item('Star Lamp Post', 'metal', [0.66, 1.64, 0.34], ['#ffe06a', '#ffb3d8', '#a8d8ff'], (b, c) => {
    for (const [x, z, r] of [[0, 0, 0.17], [-0.14, 0.05, 0.12], [0.14, 0.05, 0.12]] as const) b.sphere(r, { x, y: 0.09, z, sy: 0.75, color: '#ffffff', finish: 'fabric', seg: 11 });
    b.tube([v3(0, 0.1, 0), v3(0, 0.8, 0), v3(0.02, 1.4, 0), v3(0.12, 1.62, 0), v3(0.2, 1.52, 0)], 0.022, { color: PAL.gold, finish: 'metal', seg: 24 });
    b.cyl(0.006, 0.006, 0.12, { x: 0.2, y: 1.45, color: PAL.gold, seg: 4 });
    b.shape(starShape(0.17, 0.08), 0.07, { x: 0.2, y: 1.25, color: c, finish: 'glow', tag: 'glow', bevel: 0.03 });
    b.shape(starShape(0.06, 0.028), 0.03, { x: -0.06, y: 1.1, color: c, finish: 'gloss', bevel: 0.01 });
  }, { glow: true, light: '#ffe9b0' }),
  hotAirBalloon: item('Hot Air Balloon', 'textile', [1.52, 2.98, 1.5], ['#ff8fae', '#7fb8f5', '#ffc25a', '#8fd8a8'], (b, c) => {
    b.box(0.5, 0.4, 0.5, { y: 0.22, color: '#c9925a', r: 0.05 });
    for (const y of [0.1, 0.22, 0.34]) b.box(0.52, 0.03, 0.52, { y, color: '#a9743f', r: 0.01 });
    b.box(0.56, 0.06, 0.56, { y: 0.43, color: '#7a4a2e', r: 0.028 });
    for (const x of [-0.23, 0.23]) for (const z of [-0.23, 0.23]) b.cyl(0.01, 0.01, 0.98, { x: x * 1.22, y: 0.9, z: z * 1.22, rz: -x * 0.42, rx: z * 0.42, color: '#e6c68e', seg: 5 });
    const profile = (n: number, a0: number, a1: number, col: string) => {
      const pts = [[0.24, 1.3], [0.42, 1.52], [0.66, 1.88], [0.74, 2.24], [0.66, 2.62], [0.42, 2.88], [0.001, 2.97]].map(([r, y]) => new THREE.Vector2(r, y));
      b.add(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(12), n, a0, a1), { color: col, finish: 'satin' });
    };
    for (let i = 0; i < 8; i++) profile(3, (i / 8) * PI * 2, PI / 4, i % 2 ? WHITE : c);
    b.torus(0.24, 0.02, { y: 1.3, rx: PI / 2, color: '#7a4a2e', seg: 18 });
    for (let i = 0; i < 12; i++) b.sphere(0.036, { x: Math.cos(i * 0.5236) * 0.72, y: 1.98, z: Math.sin(i * 0.5236) * 0.72, color: '#ffe06a', finish: 'gloss', seg: 6 });
    b.cone(0.06, 0.2, { y: 1.16, color: '#ffb02e', top: '#fff0a0', finish: 'glow', tag: 'glow', seg: 8 });
    for (const s of [-1, 1]) b.sphere(0.06, { x: s * 0.29, y: 0.28, z: 0.29, sy: 1.3, color: '#e6c68e', finish: 'fabric', seg: 8 });
  }, { glow: true, anim: 'bob' }),
  weatherVane: item('Weather Vane', 'metal', [0.68, 1.26, 0.4], ['#4a4a78', '#c99a4a'], (b, c) => {
    b.cyl(0.14, 0.17, 0.12, { y: 0.06, color: '#c9c3cf', seg: 12 });
    b.cyl(0.018, 0.02, 1.0, { y: 0.6, color: c, finish: 'metal', seg: 7 });
    for (let i = 0; i < 2; i++) b.cyl(0.01, 0.01, 0.4, { y: 0.74, rz: PI / 2, ry: i * PI / 2, color: c, finish: 'metal', seg: 5 });
    b.cyl(0.012, 0.012, 0.58, { y: 0.96, rz: PI / 2, color: PAL.gold, finish: 'metal', seg: 6 });
    b.cone(0.045, 0.1, { x: 0.3, y: 0.96, rz: -PI / 2, color: PAL.gold, finish: 'metal', seg: 6 });
    b.box(0.1, 0.12, 0.015, { x: -0.27, y: 0.96, color: PAL.gold, finish: 'metal', r: 0.004 });
    b.sphere(0.09, { x: 0.0, y: 1.07, sx: 1.3, sz: 0.3, color: c, finish: 'satin', seg: 12 });
    b.sphere(0.06, { x: 0.11, y: 1.17, sz: 0.4, color: c, finish: 'satin', seg: 10 });
    for (const s of [-1, 1]) b.cone(0.022, 0.05, { x: 0.11 + s * 0.035, y: 1.235, sz: 0.4, color: c, seg: 4 });
    b.tube([v3(-0.1, 1.06, 0), v3(-0.19, 1.12, 0), v3(-0.17, 1.25, 0)], 0.014, { color: c });
  }, { anim: 'spin' }),
  wishStar: item('Wishing Star', 'glass', [0.42, 0.42, 0.18], ['#ffe06a', '#ffb3d8', '#a8e0ff'], (b, c) => {
    b.shape(starShape(0.17, 0.08), 0.07, { y: 0.2, color: c, finish: 'glow', tag: 'glow', bevel: 0.03 });
    eyes(b, 0.215, 0.066, 0.032, 0.012);
    cheeks(b, 0.18, 0.068, 0.05, 0.011);
    b.sphere(0.09, { y: 0.02, sy: 0.4, color: '#ffffff', finish: 'fabric', seg: 9 });
  }, { mount: 'surface', glow: true }),
  windmill: item('Little Windmill', 'wood', [1.16, 1.74, 0.76], ['#ff8fae', '#7fb8f5', '#ffb84a'], (b, c) => {
    b.cyl(0.24, 0.34, 1.1, { y: 0.55, color: '#fff6e8', seg: 14 });
    b.sphere(0.27, { y: 1.1, sy: 0.95, theta: [0, PI / 2], color: c, finish: 'satin', seg: 16 });
    b.torus(0.25, 0.026, { y: 1.1, rx: PI / 2, color: tint(c, -0.08), seg: 20 });
    b.box(0.2, 0.34, 0.05, { y: 0.18, z: 0.31, rx: -0.08, color: '#8a5a3f', r: 0.08, seg: 3 });
    b.box(0.13, 0.15, 0.04, { y: 0.7, z: 0.27, rx: -0.08, color: '#a8e0f2', finish: 'gloss', r: 0.02 });
    b.cyl(0.03, 0.03, 0.14, { y: 1.16, z: 0.28, rx: PI / 2, color: '#8a5a3f', seg: 8 });
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2 + 0.4;
      b.box(0.034, 0.58, 0.02, { x: -Math.sin(a) * 0.3, y: 1.16 + Math.cos(a) * 0.3, z: 0.34, rz: a, color: '#8a5a3f', r: 0 });
      b.box(0.14, 0.42, 0.014, { x: -Math.sin(a) * 0.36 + Math.cos(a) * 0.075, y: 1.16 + Math.cos(a) * 0.36 + Math.sin(a) * 0.075, z: 0.34, rz: a, color: i % 2 ? c : WHITE, r: 0.005, finish: 'fabric' });
    }
    b.sphere(0.05, { y: 1.16, z: 0.36, color: PAL.gold, finish: 'metal', seg: 9 });
  }),
};

export const CATLAND: Record<string, ItemDef> = {
  fishFountain: item('Fish Fountain', 'ceramic', [1.1, 1.22, 1.1], ['#ff9f7a', '#7fb8f5', '#ffc25a'], (b, c) => {
    b.lathe([[0.001, 0], [0.5, 0], [0.55, 0.06], [0.55, 0.26], [0.48, 0.26], [0.47, 0.14], [0.001, 0.14]], { color: '#f3ecf5', finish: 'satin', seg: 28 });
    b.cyl(0.48, 0.48, 0.02, { y: 0.2, color: '#7fd6f2', finish: 'gloss', seg: 26 });
    b.cyl(0.1, 0.15, 0.36, { y: 0.34, color: '#f3ecf5', finish: 'satin', seg: 14 });
    b.sphere(0.21, { y: 0.74, sy: 1.25, sz: 0.85, color: c, finish: 'gloss', seg: 16 });
    b.sphere(0.055, { y: 1.02, color: tint(c, 0.12), finish: 'gloss', seg: 9 });
    for (const s of [-1, 1]) {
      b.sphere(0.12, { x: s * 0.21, y: 0.74, sx: 0.9, sy: 0.7, sz: 0.25, rz: s * 0.4, color: tint(c, 0.1), finish: 'gloss', seg: 9 });
      b.sphere(0.11, { x: s * 0.09, y: 0.5, z: -0.08, sx: 1.0, sy: 0.7, sz: 0.3, rz: -s * 0.4, color: tint(c, 0.1), finish: 'gloss', seg: 9 });
    }
    eyes(b, 0.86, 0.15, 0.09, 0.034);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      b.tube([v3(0, 1.04, 0), v3(Math.cos(a) * 0.16, 1.22, Math.sin(a) * 0.16), v3(Math.cos(a) * 0.32, 0.9, Math.sin(a) * 0.32), v3(Math.cos(a) * 0.38, 0.22, Math.sin(a) * 0.38)], 0.013, { color: '#c8f0fc', finish: 'gloss', seg: 14 });
    }
  }),
  giantYarn: item('Giant Ball of Yarn', 'textile', [0.74, 0.7, 0.74], ['#ff8fae', '#8fb8ff', '#ffc25a', '#a8d88a'], (b, c) => {
    b.sphere(0.34, { y: 0.34, color: tint(c, -0.05), finish: 'fabric', seg: 18 });
    for (let i = 0; i < 12; i++) b.torus(0.33, 0.021, { y: 0.34, rx: i * 0.52 + (i % 3) * 0.7, ry: i * 0.83, color: tint(c, (i % 3) * 0.04), finish: 'fabric', seg: 26 });
    b.tube([v3(0.26, 0.14, 0.18), v3(0.36, 0.03, 0.26), v3(0.2, 0.025, 0.36), v3(0.38, 0.025, 0.33)], 0.02, { color: c, finish: 'fabric', seg: 18 });
  }),
  catnip: item('Catnip Planter', 'plant', [0.74, 0.74, 0.4], ['#a88af5', '#8fc87a'], (b, c) => {
    b.box(0.74, 0.28, 0.38, { y: 0.14, color: WOOD.honey, r: 0.04 });
    b.box(0.64, 0.04, 0.3, { y: 0.275, color: '#8a5f43', r: 0.01 });
    b.sphere(0.055, { y: 0.13, z: 0.192, sz: 0.3, color: '#6b4630', seg: 9 });
    for (let i = 0; i < 3; i++) b.sphere(0.024, { x: -0.045 + i * 0.045, y: 0.195 + (i === 1 ? 0.012 : 0), z: 0.192, sz: 0.3, color: '#6b4630', seg: 7 });
    for (let i = 0; i < 14; i++) {
      const x = -0.27 + (i % 7) * 0.09;
      const z = i < 7 ? -0.07 : 0.07;
      const h = 0.26 + ((i * 5) % 4) * 0.04;
      b.cyl(0.008, 0.008, h, { x, y: 0.28 + h / 2, z, color: '#5fae6b', seg: 4 });
      for (let k = 0; k < 2; k++) leaf(b, x, 0.33 + k * 0.08, z, 0.1, i + k * 2.4, 0.4, k ? '#8fcf87' : '#7cc47f');
      b.capsule(0.022, 0.06, { x, y: 0.28 + h + 0.02, z, color: tint(c, (i % 3) * 0.04), finish: 'fabric' });
    }
  }),
  mouseToy: item('Clockwork Mouse', 'metal', [0.2, 0.22, 0.44], ['#c9c3dc', '#ffb3c8', '#a8d8c8'], (b, c) => {
    b.sphere(0.1, { y: 0.09, sy: 0.85, sz: 1.35, color: c, finish: 'satin', seg: 13 });
    b.cone(0.05, 0.08, { y: 0.08, z: 0.15, rx: PI / 2, color: c, finish: 'satin', seg: 9 });
    b.sphere(0.016, { y: 0.08, z: 0.19, color: '#ff8fae', seg: 7 });
    for (const s of [-1, 1]) {
      b.sphere(0.042, { x: s * 0.06, y: 0.165, z: 0.06, sz: 0.35, color: '#ffc9d6', finish: 'satin', seg: 9 });
      b.cyl(0.026, 0.026, 0.02, { x: s * 0.09, y: 0.026, z: 0.05, rz: PI / 2, color: '#4a4258', seg: 9 });
    }
    eyes(b, 0.12, 0.125, 0.034, 0.011);
    b.tube([v3(0, 0.07, -0.13), v3(0.05, 0.05, -0.18), v3(-0.02, 0.06, -0.23)], 0.008, { color: '#ff9fb8' });
    b.cyl(0.008, 0.008, 0.06, { x: 0.0, y: 0.19, color: PAL.gold, finish: 'metal', seg: 5 });
  }),
  sardineBed: item('Sardine Tin Bed', 'metal', [0.92, 0.42, 1.32], ['#7fb8f5', '#ff9fae', '#ffc25a'], (b, c) => {
    b.box(0.92, 0.26, 1.1, { y: 0.13, z: 0.08, color: '#dfe4ee', r: 0.12, seg: 3, finish: 'metal' });
    b.box(0.8, 0.1, 0.98, { y: 0.24, z: 0.08, color: c, r: 0.045, finish: 'fabric' });
    b.box(0.56, 0.12, 0.26, { y: 0.32, z: -0.24, color: WHITE, r: 0.055, finish: 'fabric' });
    b.cyl(0.13, 0.13, 0.84, { y: 0.28, z: -0.55, rz: PI / 2, color: '#dfe4ee', finish: 'metal', seg: 16 });
    b.cyl(0.05, 0.05, 0.86, { y: 0.28, z: -0.55, rz: PI / 2, color: '#a8b0c0', finish: 'metal', seg: 10 });
    b.sphere(0.1, { x: 0.02, y: 0.3, z: 0.28, sx: 1.8, sy: 0.35, sz: 0.8, color: tint(c, 0.14), finish: 'fabric', seg: 10 });
    b.cone(0.07, 0.1, { x: -0.19, y: 0.3, z: 0.28, rz: -PI / 2, sx: 1, sz: 0.8, sy: 1, color: tint(c, 0.14), seg: 5 });
  }, { surfaces: [0.3] }),
  catTeaser: item('Feather Wand', 'plastic', [0.4, 0.94, 0.34], ['#ff8fae', '#6fc4f0', '#a8d86a'], (b, c) => {
    b.cyl(0.15, 0.17, 0.08, { y: 0.04, color: WOOD.honey, seg: 16 });
    b.tube([v3(0, 0.05, 0), v3(-0.02, 0.5, 0), v3(0.04, 0.85, 0), v3(0.14, 0.92, 0)], 0.012, { color: c, seg: 18 });
    b.cyl(0.003, 0.003, 0.32, { x: 0.14, y: 0.76, color: '#ffffff', seg: 3 });
    for (let i = 0; i < 5; i++) b.sphere(0.04, { x: 0.14 + (i - 2) * 0.022, y: 0.54, sx: 0.4, sy: 2.0, sz: 0.4, rz: (i - 2) * 0.3, color: ['#ff8fae', '#ffd23d', '#7fd6f5', '#a8e07a', '#c8a8ff'][i], finish: 'fabric', seg: 7 });
    b.sphere(0.024, { x: 0.14, y: 0.61, color: PAL.gold, finish: 'metal', seg: 8 });
  }),
};
void gable;
