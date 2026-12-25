/** Three showpieces for Dudley's house from the London 2027 pass. */
import * as THREE from 'three';
import { ITEMS } from '../games/dreamrooms/items';
import { PAL, tint } from '../games/dreamrooms/items/kit';
import { PI, item } from '../games/dreamrooms/items/outkit';
import type { ItemDef } from '../games/dreamrooms/itemTypes';
import { ModelBuilder } from '../three/builder';

const TAU = PI * 2;
const GOLD = PAL.gold;

const LONDON_ITEMS: Record<string, ItemDef> = {
  /** a bus you can climb: the seats upstairs are cushions */
  ukBus: item(
    'Big Red Bus',
    'metal',
    [1.0, 1.5, 2.0],
    ['#d8202e', '#1f7d4f', '#2b3f9c'],
    (b, c) => {
      const dark = '#2a2338';
      b.box(0.84, 0.62, 1.86, { y: 0.52, color: c, top: tint(c, 0.06), r: 0.09, finish: 'gloss' });
      b.box(0.82, 0.5, 1.84, { y: 1.05, color: c, top: tint(c, 0.1), r: 0.1, finish: 'gloss' });
      b.box(0.86, 0.06, 1.88, { y: 0.8, color: '#fff3dc', r: 0.02, finish: 'satin' });
      b.box(0.72, 0.04, 1.7, { y: 1.31, color: tint(c, 0.14), r: 0.02, finish: 'gloss' });
      for (const s of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const z = -0.7 + i * 0.35;
          b.box(0.03, 0.27, 0.28, { x: s * 0.41, y: 1.07, z, color: '#fff0b8', finish: 'glow', tag: 'glow', r: 0.03 });
          if (i < 4 || s < 0) b.box(0.03, 0.25, 0.28, { x: s * 0.418, y: 0.57, z, color: '#fff0b8', finish: 'glow', tag: 'glow', r: 0.03 });
        }
        for (const z of [-0.58, 0.58]) {
          b.cyl(0.19, 0.19, 0.12, { x: s * 0.36, y: 0.19, z, rz: PI / 2, color: dark, seg: 26 });
          b.cyl(0.095, 0.095, 0.13, { x: s * 0.365, y: 0.19, z, rz: PI / 2, color: '#f4eee4', finish: 'satin', seg: 18 });
          b.cyl(0.035, 0.035, 0.14, { x: s * 0.37, y: 0.19, z, rz: PI / 2, color: GOLD, finish: 'metal', seg: 12 });
        }
        b.sphere(0.055, { x: s * 0.27, y: 0.37, z: 0.93, sz: 0.5, color: '#fff6cf', finish: 'glow', tag: 'glow', seg: 12 });
        b.torus(0.058, 0.012, { x: s * 0.27, y: 0.37, z: 0.94, color: GOLD, finish: 'metal', seg: 18 });
        b.sphere(0.04, { x: s * 0.3, y: 0.38, z: -0.93, sz: 0.5, color: '#ff5a4a', finish: 'gloss', seg: 10 });
      }
      // the door, the windscreens and the sign
      b.box(0.03, 0.44, 0.26, { x: 0.42, y: 0.5, z: 0.7, color: '#bfe4f8', finish: 'gloss', r: 0.03 });
      b.box(0.035, 0.44, 0.015, { x: 0.425, y: 0.5, z: 0.7, color: dark });
      for (const [y, h] of [[1.07, 0.27], [0.6, 0.26]]) b.box(0.66, h, 0.03, { y, z: 0.922, color: '#bfe4f8', finish: 'gloss', r: 0.04 });
      b.box(0.5, 0.1, 0.03, { y: 0.8, z: 0.945, color: '#1c1528', r: 0.02 });
      for (let i = 0; i < 6; i++) b.box(0.035, 0.05, 0.01, { x: -0.17 + i * 0.068, y: 0.8, z: 0.965, color: '#ffd23f', finish: 'glow', tag: 'glow' });
      b.box(0.3, 0.1, 0.03, { y: 0.36, z: 0.94, color: dark, r: 0.02 });
      b.box(0.74, 0.05, 0.05, { y: 0.24, z: 0.93, color: '#e9e4f2', finish: 'metal', r: 0.02 });
      // Dudley's cushions on the roof
      for (const [x, z, k] of [[-0.17, -0.42, '#ffd35c'], [0.17, -0.12, '#8fd0ff'], [-0.15, 0.24, '#ff9ac0'], [0.16, 0.52, '#a8e6b0']] as const) b.sphere(0.15, { x, y: 1.36, z, sy: 0.42, color: k, finish: 'fabric', seg: 16 });
    },
    { glow: true, light: '#ffe6a0' },
  ),
  /** taller than he is, and it ticks */
  ukClock: item(
    'Little Clock Tower',
    'wood',
    [0.86, 2.3, 0.86],
    ['#e2bd7c', '#d9c4a0'],
    (b, c) => {
      b.box(0.82, 0.12, 0.82, { y: 0.06, color: tint(c, -0.1), r: 0.02 });
      b.box(0.72, 0.1, 0.72, { y: 0.17, color: tint(c, -0.02), r: 0.02 });
      b.box(0.58, 1.02, 0.58, { y: 0.72, color: c, top: tint(c, 0.06), r: 0.015 });
      for (const x of [-1, 1]) for (const z of [-1, 1]) b.cyl(0.036, 0.042, 1.06, { x: x * 0.29, y: 0.74, z: z * 0.29, color: tint(c, 0.1), seg: 8 });
      for (let f = 0; f < 4; f++) {
        const [sx, sz] = [Math.sin((f * PI) / 2), Math.cos((f * PI) / 2)];
        for (const o of [-0.14, 0, 0.14]) {
          b.box(0.075, 0.62, 0.02, { x: sx * 0.292 + sz * o, y: 0.68, z: sz * 0.292 - sx * o, ry: (f * PI) / 2, color: '#ffd98a', finish: 'glow', tag: 'glow', r: 0.02 });
          b.sphere(0.038, { x: sx * 0.292 + sz * o, y: 0.99, z: sz * 0.292 - sx * o, sz: sz ? 0.3 : 1, sx: sx ? 0.3 : 1, color: '#ffd98a', finish: 'glow', tag: 'glow', seg: 10 });
        }
        // a face on every side
        const g = 0.372;
        b.cyl(0.255, 0.255, 0.03, { x: sx * g, y: 1.5, z: sz * g, rx: PI / 2, rz: -(f * PI) / 2, color: '#1f2c6c', finish: 'gloss', seg: 40 });
        b.cyl(0.222, 0.222, 0.036, { x: sx * (g + 0.004), y: 1.5, z: sz * (g + 0.004), rx: PI / 2, rz: -(f * PI) / 2, color: '#fffbe8', finish: 'glow', tag: 'glow', seg: 40 });
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          const [u, v] = [Math.sin(a) * 0.182, Math.cos(a) * 0.182];
          b.box(0.016, i % 3 ? 0.03 : 0.052, 0.01, { x: sx * (g + 0.024) + sz * u, y: 1.5 + v, z: sz * (g + 0.024) - sx * u, ry: (f * PI) / 2, rz: -a * (sz + sx || 1), color: '#1f2c6c' });
        }
        b.box(0.02, 0.15, 0.012, { x: sx * (g + 0.028), y: 1.565, z: sz * (g + 0.028), ry: (f * PI) / 2, color: '#1f2c6c' });
        b.box(0.024, 0.1, 0.012, { x: sx * (g + 0.028) + sz * 0.04, y: 1.48, z: sz * (g + 0.028) - sx * 0.04, ry: (f * PI) / 2, rz: 1.15, color: '#1f2c6c' });
        b.sphere(0.02, { x: sx * (g + 0.032), y: 1.5, z: sz * (g + 0.032), color: GOLD, finish: 'metal', seg: 10 });
      }
      b.box(0.74, 0.07, 0.74, { y: 1.235, color: GOLD, finish: 'metal', r: 0.015 });
      b.box(0.7, 0.5, 0.7, { y: 1.5, color: tint(c, 0.05), r: 0.02 });
      b.box(0.76, 0.06, 0.76, { y: 1.77, color: GOLD, finish: 'metal', r: 0.015 });
      b.cone(0.5, 0.42, { y: 2.0, ry: PI / 4, color: '#3a4a94', top: '#5f70c4', finish: 'satin', seg: 4 });
      b.cyl(0.012, 0.016, 0.14, { y: 2.24, color: GOLD, finish: 'metal', seg: 8 });
      b.sphere(0.036, { y: 2.29, color: GOLD, finish: 'metal', seg: 12 });
      for (const x of [-1, 1]) for (const z of [-1, 1]) b.cone(0.045, 0.2, { x: x * 0.33, y: 1.9, z: z * 0.33, color: GOLD, finish: 'metal', seg: 8 });
    },
    { glow: true, light: '#ffe0a0' },
  ),
  /** the big wheel, small enough for the living room */
  ukWheel: item(
    'The Big Wheel',
    'metal',
    [1.9, 2.1, 0.8],
    ['#f4f0ff', '#ffd9ec'],
    (b, c) => {
      b.box(1.5, 0.08, 0.72, { y: 0.04, color: '#6b62a4', r: 0.04, finish: 'satin' });
      b.box(1.3, 0.03, 0.56, { y: 0.09, color: '#7fc0f0', r: 0.02, finish: 'gloss' });
      for (const z of [-1, 1]) for (const x of [-1, 1]) b.tube([new THREE.Vector3(x * 0.5, 0.08, z * 0.28), new THREE.Vector3(x * 0.25, 0.6, z * 0.2), new THREE.Vector3(0, 1.12, z * 0.12)], 0.03, { color: c, finish: 'gloss', seg: 14 });
      b.cyl(0.07, 0.07, 0.32, { y: 1.12, rx: PI / 2, color: GOLD, finish: 'metal', seg: 20 });
      // a little pier with a ticket booth
      b.box(0.2, 0.22, 0.18, { x: 0.56, y: 0.2, z: 0.2, color: '#d8202e', r: 0.02, finish: 'gloss' });
      b.box(0.1, 0.09, 0.02, { x: 0.56, y: 0.22, z: 0.295, color: '#fff0b8', finish: 'glow', tag: 'glow', r: 0.01 });
      b.cone(0.17, 0.1, { x: 0.56, y: 0.36, z: 0.2, ry: PI / 4, color: '#2b3f9c', finish: 'satin', seg: 4 });
    },
    {
      glow: true,
      light: '#ffd0ec',
      anim: 'spin',
      post: (group) => {
        const b = new ModelBuilder(true);
        for (const z of [-0.1, 0.1]) b.torus(0.82, 0.022, { z, color: '#ffffff', finish: 'gloss', seg: 80 });
        b.torus(0.76, 0.012, { color: '#c9b4ff', finish: 'gloss', seg: 70 });
        for (let i = 0; i < 16; i++) b.cyl(0.006, 0.006, 1.6, { rz: (i / 16) * PI, color: '#dcd4f8', seg: 5 });
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * TAU;
          b.sphere(0.075, { x: Math.cos(a) * 0.88, y: Math.sin(a) * 0.88, sx: 1.2, color: ['#ff8ac0', '#ffd35c', '#7fd0ff', '#a8e6b0'][i % 4], finish: 'gloss', seg: 14 });
          b.sphere(0.022, { x: Math.cos(a) * 0.8, y: Math.sin(a) * 0.8, z: 0.1, color: '#fff3b0', finish: 'glow', seg: 8 });
        }
        const t = b.build('turning');
        t.position.y = 1.12;
        t.userData.tag = 'spin';
        for (const m of t.children) m.userData.tag = 'turns';
        group.add(t);
      },
    },
  ),
};
Object.assign(ITEMS, LONDON_ITEMS);
