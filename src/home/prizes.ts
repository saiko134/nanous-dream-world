/**
 * The showpieces of the level ladders: a throne, a merry-go-round, a bed on a
 * cloud … They cannot be bought. Built like everything else in the library.
 */
import * as THREE from 'three';
import { ModelBuilder, heartShape, starShape } from '../three/builder';
import { mulberry32 } from '../core/util';
import type { ItemDef } from '../games/dreamrooms/itemTypes';
import { ITEMS } from '../games/dreamrooms/items';
import { PAL, WOOD, tint } from '../games/dreamrooms/items/kit';
import { PI, item } from '../games/dreamrooms/items/outkit';

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TAU = PI * 2;
const GOLD = PAL.gold;
const RAINBOW = ['#ff9db0', '#ffc78f', '#ffe58c', '#a4e3b6', '#9fd3ff', '#c9b2ff'];

/** a group that turns by itself, made with the same tools as the rest */
function turning(g: THREE.Group, y: number, make: (b: ModelBuilder) => void) {
  const b = new ModelBuilder(true);
  make(b);
  const t = b.build('turning');
  t.position.y = y;
  t.userData.tag = 'spin';
  // (what moves by itself is not drawn together with the furniture)
  for (const m of t.children) m.userData.tag = 'turns';
  g.add(t);
}

/** a little cat that sits and looks along +x */
function kitty(b: ModelBuilder, x: number, y: number, z: number, s: number, ry: number, color: string, deep = '#2f2745') {
  b.within(
    s,
    [x, y, z],
    (k) => {
      k.sphere(0.15, { y: 0.14, sx: 1.25, sy: 0.95, color, finish: 'gloss', seg: 16 });
      k.sphere(0.13, { x: 0.13, y: 0.34, color, finish: 'gloss', seg: 16 });
      for (const q of [-1, 1]) {
        k.cone(0.05, 0.1, { x: 0.11, y: 0.46, z: q * 0.075, rx: q * 0.25, color, finish: 'gloss', seg: 8 });
        k.sphere(0.02, { x: 0.245, y: 0.36, z: q * 0.05, color: deep, finish: 'gloss', seg: 7 });
        k.capsule(0.032, 0.1, { x: 0.14, y: 0.06, z: q * 0.07, rz: PI / 2.4, color, finish: 'gloss' });
      }
      k.sphere(0.014, { x: 0.258, y: 0.325, color: '#ff7fa6', finish: 'gloss', seg: 6 });
      k.tube([v3(-0.16, 0.1, 0), v3(-0.3, 0.16, 0.02), v3(-0.32, 0.34, 0), v3(-0.24, 0.42, -0.01)], 0.028, { color, finish: 'gloss', seg: 12 });
    },
    ry,
  );
}

export const PRIZE_ITEMS: Record<string, ItemDef> = {
  hThrone: item('Throne of Cushions', 'textile', [1.24, 1.72, 1.04], ['#8d5fd3', '#e4638f', '#2f9c9a'], (b, c) => {
    // two steps with a gold edge
    b.box(1.2, 0.1, 1.0, { y: 0.05, color: '#fff3e6', r: 0.03, finish: 'satin' });
    b.box(1.06, 0.1, 0.86, { y: 0.14, z: -0.04, color: tint(c, -0.03), r: 0.03, finish: 'fabric' });
    for (const [w, y, d, z] of [
      [1.2, 0.095, 1.0, 0],
      [1.06, 0.185, 0.86, -0.04],
    ])
      b.capsule(0.014, w - 0.06, { y, z: z + d / 2, rz: PI / 2, color: GOLD, finish: 'metal' });
    // the seat
    b.box(0.86, 0.22, 0.66, { y: 0.32, z: -0.08, color: GOLD, r: 0.06, finish: 'metal' });
    b.box(0.76, 0.17, 0.62, { y: 0.48, z: -0.04, color: c, r: 0.08, seg: 3, finish: 'fabric' });
    for (const x of [-0.36, 0.36]) for (const z of [-0.32, 0.2]) b.sphere(0.06, { x, y: 0.22, z, color: GOLD, finish: 'metal', seg: 12 });
    // arms that end in paws
    for (const s of [-1, 1]) {
      b.capsule(0.075, 0.46, { x: s * 0.43, y: 0.66, z: -0.06, rx: PI / 2, color: GOLD, finish: 'metal' });
      b.box(0.1, 0.05, 0.42, { x: s * 0.43, y: 0.735, z: -0.08, color: c, r: 0.025, finish: 'fabric' });
      b.cyl(0.05, 0.06, 0.3, { x: s * 0.43, y: 0.5, z: 0.19, color: GOLD, finish: 'metal', seg: 14 });
      b.sphere(0.098, { x: s * 0.43, y: 0.665, z: 0.24, sy: 0.85, color: GOLD, finish: 'metal', seg: 16 });
      for (let i = -1; i <= 1; i++) b.sphere(0.036, { x: s * 0.43 + i * 0.052, y: 0.66 - Math.abs(i) * 0.012, z: 0.325, color: '#fff0c4', finish: 'metal', seg: 10 });
    }
    // the back is the head of a cat
    const back = (k: number, depth: number, z: number, color: string, finish: 'metal' | 'fabric') => {
      const s = new THREE.Shape();
      s.moveTo(-0.4 * k, 0);
      s.lineTo(-0.43 * k, 0.6 * k);
      s.quadraticCurveTo(-0.45 * k, 0.86 * k, -0.4 * k, 1.1 * k);
      s.quadraticCurveTo(-0.27 * k, 1.0 * k, -0.18 * k, 0.9 * k);
      s.quadraticCurveTo(0, 0.96 * k, 0.18 * k, 0.9 * k);
      s.quadraticCurveTo(0.27 * k, 1.0 * k, 0.4 * k, 1.1 * k);
      s.quadraticCurveTo(0.45 * k, 0.86 * k, 0.43 * k, 0.6 * k);
      s.lineTo(0.4 * k, 0);
      s.closePath();
      b.shape(s, depth, { y: 0.4 + (1 - k) * 0.42, z, color, finish, bevel: 0.022, curveSeg: 12 });
    };
    back(1, 0.09, -0.4, GOLD, 'metal');
    back(0.86, 0.07, -0.335, c, 'fabric');
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - (j % 2); i++) b.sphere(0.018, { x: (i - (3 - (j % 2)) / 2) * 0.17, y: 0.7 + j * 0.14, z: -0.262, color: '#ffe9ad', finish: 'metal', seg: 8 });
    // a crown above it
    b.torus(0.12, 0.02, { y: 1.43, z: -0.33, rx: PI / 2, color: GOLD, finish: 'metal', seg: 24 });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + PI / 2;
      b.cone(0.03, 0.13, { x: Math.cos(a) * 0.12, y: 1.5, z: -0.33 + Math.sin(a) * 0.12, color: GOLD, finish: 'metal', seg: 8 });
      b.sphere(0.02, { x: Math.cos(a) * 0.12, y: 1.575, z: -0.33 + Math.sin(a) * 0.12, color: i % 2 ? '#ff6f9f' : '#8fe3ff', finish: 'gloss', seg: 8 });
    }
    b.shape(heartShape(0.13), 0.03, { y: 1.2, z: -0.28, color: '#ff5f8f', finish: 'gloss', bevel: 0.014 });
    // cushions to nap on
    b.box(0.3, 0.26, 0.12, { x: 0.18, y: 0.68, z: -0.18, rz: 0.35, rx: -0.2, color: '#fff6ee', r: 0.055, seg: 3, finish: 'fabric' });
    b.capsule(0.07, 0.42, { x: -0.05, y: 0.6, z: 0.14, rz: PI / 2, color: tint(c, 0.12), finish: 'fabric' });
    for (const s of [-1, 1]) b.sphere(0.04, { x: -0.05 + s * 0.3, y: 0.6, z: 0.14, color: GOLD, finish: 'metal', seg: 10 });
  }),

  hCarousel: item(
    'Merry-go-round',
    'wood',
    [2.0, 2.3, 2.0],
    [PAL.rose, PAL.sky, PAL.lav],
    (b, c) => {
      b.cyl(0.98, 1.0, 0.12, { y: 0.06, color: '#fff6ee', finish: 'gloss', seg: 48 });
      b.torus(0.985, 0.028, { y: 0.12, rx: PI / 2, color: GOLD, finish: 'metal', seg: 56 });
      for (let i = 0; i < 24; i++) b.sphere(0.024, { x: Math.cos((i / 24) * TAU) * 1.0, y: 0.06, z: Math.sin((i / 24) * TAU) * 1.0, color: RAINBOW[i % 6], finish: 'glow', tag: 'glow', seg: 8 });
      void c;
    },
    {
      glow: true,
      light: '#ffe3b0',
      anim: 'spin',
      post: (g, { color }) =>
        turning(g, 0.12, (b) => {
          b.cyl(0.92, 0.92, 0.05, { y: 0.03, color: tint(color, 0.1), finish: 'satin', seg: 44 });
          // the middle, with mirrors
          b.cyl(0.2, 0.24, 1.36, { y: 0.72, color: '#fff6ee', finish: 'gloss', seg: 24 });
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * TAU;
            b.shape(heartShape(0.17), 0.02, { x: Math.sin(a) * 0.225, y: 0.78, z: Math.cos(a) * 0.225, ry: a, color: i % 2 ? '#d8f1ff' : color, finish: 'gloss', bevel: 0.01 });
          }
          for (const y of [0.1, 1.3]) b.torus(0.235, 0.03, { y, rx: PI / 2, color: GOLD, finish: 'metal', seg: 28 });
          // a roof in stripes, with a scalloped edge
          for (let i = 0; i < 12; i++) {
            const col = i % 2 ? '#fffaf4' : color;
            b.add(new THREE.ConeGeometry(1.0, 0.52, 3, 1, true, (i / 12) * TAU, TAU / 12), { y: 1.68, color: col, finish: 'satin' });
            b.add(new THREE.CylinderGeometry(1.0, 1.0, 0.13, 3, 1, true, (i / 12) * TAU, TAU / 12), { y: 1.36, color: i % 2 ? color : '#fffaf4', finish: 'satin' });
            const a = ((i + 0.5) / 12) * TAU;
            b.sphere(0.13, { x: Math.sin(a) * 0.97, y: 1.3, z: Math.cos(a) * 0.97, ry: a, sz: 0.24, sy: 0.72, color: i % 2 ? color : '#fffaf4', finish: 'satin', seg: 12 });
            b.sphere(0.024, { x: Math.sin(a) * 1.01, y: 1.21, z: Math.cos(a) * 1.01, color: GOLD, finish: 'metal', seg: 8 });
          }
          b.cyl(0.98, 0.98, 0.02, { y: 1.42, color: '#fff3df', finish: 'satin', seg: 40 });
          b.torus(1.0, 0.026, { y: 1.43, rx: PI / 2, color: GOLD, finish: 'metal', seg: 52 });
          b.sphere(0.075, { y: 1.96, color: GOLD, finish: 'metal', seg: 16 });
          b.shape(starShape(0.13, 0.06), 0.035, { y: 2.08, z: -0.018, color: '#ffe39a', finish: 'metal', bevel: 0.012 });
          // five little cats on golden poles
          const furs = ['#3a2f52', '#ffffff', '#f7b27a', '#c9b2ff', '#ff9fc0'];
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * TAU;
            const x = Math.sin(a) * 0.62;
            const z = Math.cos(a) * 0.62;
            const y = 0.36 + (i % 2) * 0.16;
            b.cyl(0.018, 0.018, 1.32, { x, y: 0.7, z, color: GOLD, finish: 'metal', seg: 10 });
            // they gallop in a circle
            kitty(b, x, y, z, 1.12, a, furs[i], i === 0 ? '#ffe07a' : undefined);
            b.within(
              1,
              [x, y, z],
              (k) => {
                k.box(0.2, 0.06, 0.32, { x: 0, y: 0.3, color: RAINBOW[(i * 2) % 6], r: 0.03, finish: 'fabric' });
                k.torus(0.1, 0.02, { x: 0.1, y: 0.29, rz: PI / 2 - 0.5, ry: PI / 2, color: RAINBOW[(i * 2 + 3) % 6], finish: 'gloss', seg: 16 });
              },
              a,
            );
          }
        }),
    },
  ),

  hCloudBed: item(
    'Cloud Nine Bed',
    'textile',
    [1.84, 1.86, 2.06],
    ['#c4d8ff', '#ffc9de', '#d9ccff'],
    (b, c) => {
      const r = mulberry32(31);
      // the cloud
      for (let i = 0; i < 34; i++) {
        const a = (i / 34) * TAU;
        const s = 0.19 + r() * 0.09;
        b.sphere(s, { x: Math.cos(a) * 0.72, y: 0.19 + r() * 0.05, z: Math.sin(a) * 0.84, color: tint(c, 0.02), top: '#ffffff', finish: 'fabric', seg: 14 });
      }
      b.box(1.34, 0.3, 1.66, { y: 0.24, color: '#ffffff', r: 0.12, seg: 3, finish: 'fabric' });
      b.box(1.36, 0.2, 1.7, { y: 0.44, color: '#fffdfb', r: 0.09, seg: 3, finish: 'fabric' });
      b.box(1.44, 0.13, 1.1, { y: 0.51, z: 0.33, color: c, r: 0.06, seg: 3, finish: 'fabric' });
      b.box(1.45, 0.05, 0.2, { y: 0.57, z: -0.2, color: '#ffffff', r: 0.024, finish: 'fabric' });
      for (let i = 0; i < 9; i++)
        b.shape(starShape(0.05 + (i % 3) * 0.018, 0.024 + (i % 3) * 0.008), 0.008, {
          x: -0.54 + (i % 3) * 0.5 + (i % 2) * 0.1,
          y: 0.578,
          z: 0.08 + Math.floor(i / 3) * 0.26,
          rx: -PI / 2,
          rz: i,
          color: '#fff3c0',
          finish: 'satin',
          bevel: 0.004,
        });
      for (const x of [-0.33, 0.33]) b.box(0.56, 0.17, 0.34, { x, y: 0.61, z: -0.62, rx: -0.3, color: x < 0 ? '#ffffff' : tint(c, 0.06), r: 0.08, seg: 3, finish: 'fabric' });
      // a big moon to lean against
      b.shape(
        (() => {
          const s = new THREE.Shape();
          s.absarc(0, 0, 0.62, -0.72, PI + 0.72, false);
          s.absarc(0, 0.4, 0.62, PI + 0.38, -0.38, true);
          return s;
        })(),
        0.12,
        { y: 1.04, z: -0.94, rz: PI, color: '#ffe39a', top: '#fff3c4', finish: 'satin', bevel: 0.035, curveSeg: 26 },
      );
      for (const s of [-1, 1]) {
        for (let i = 0; i < 5; i++) b.sphere(0.13 + (i % 2) * 0.05, { x: s * (0.44 + i * 0.09), y: 0.62 + (i % 3) * 0.12, z: -0.9, color: '#ffffff', finish: 'fabric', seg: 12 });
      }
      // stars that hang from a rainbow
      for (let k = 0; k < 4; k++)
        b.tube(
          Array.from({ length: 13 }, (_, i) => v3(Math.cos((i / 12) * PI) * (0.84 - k * 0.045), 0.72 + Math.sin((i / 12) * PI) * (1.08 - k * 0.045), -0.86)),
          0.024,
          { color: ['#ff9db0', '#ffd98a', '#a4e3c0', '#a5c8ff'][k], finish: 'satin', seg: 40 },
        );
      for (let i = 0; i < 5; i++) {
        const x = -0.5 + i * 0.25;
        const top = 0.72 + Math.sqrt(Math.max(0, 1 - (x / 0.7) ** 2)) * 0.93;
        const len = 0.16 + ((i * 3) % 4) * 0.07;
        b.cyl(0.005, 0.005, len, { x, y: top - len / 2, z: -0.84, color: '#ffffff', seg: 5 });
        b.shape(starShape(0.07, 0.033), 0.02, { x, y: top - len - 0.05, z: -0.85, color: '#fff0b8', finish: 'glow', tag: 'glow', bevel: 0.008 });
      }
    },
    { glow: true, light: '#ffe9c0' },
  ),

  hTrainSet: item(
    'Toy Railway',
    'wood',
    [1.96, 0.72, 1.96],
    ['#a6dc95', '#bfe6f7', '#f7d9e6'],
    (b, c) => {
      b.cyl(0.97, 0.98, 0.09, { y: 0.045, color: WOOD.honey, finish: 'satin', seg: 52 });
      b.cyl(0.94, 0.94, 0.03, { y: 0.1, color: c, finish: 'fabric', seg: 52 });
      for (const r of [0.68, 0.77]) b.torus(r, 0.011, { y: 0.135, rx: PI / 2, color: '#b7b4cc', finish: 'metal', seg: 72 });
      for (let i = 0; i < 40; i++) b.box(0.16, 0.012, 0.032, { x: Math.cos((i / 40) * TAU) * 0.725, y: 0.121, z: Math.sin((i / 40) * TAU) * 0.725, ry: -(i / 40) * TAU, color: '#a5744a' });
      // a mountain with a tunnel for the train, and snow on its top
      const hill = (x: number, z: number, s: number) => {
        b.cone(0.34 * s, 0.5 * s, { x, y: 0.11 + 0.25 * s, z, color: '#8d9ac0', top: '#c3cbe4', finish: 'matte', seg: 9 });
        b.cone(0.135 * s, 0.2 * s, { x, y: 0.11 + 0.41 * s, z, color: '#ffffff', finish: 'satin', seg: 9 });
      };
      hill(-0.12, -0.2, 1);
      hill(0.2, -0.3, 0.7);
      hill(-0.38, -0.02, 0.6);
      for (const [a, col] of [
        [-1.95, '#7f8cb4'],
        [-1.2, '#7f8cb4'],
      ] as const) {
        b.within(1, [Math.cos(a) * 0.725, 0.11, Math.sin(a) * 0.725], (k) => k.torus(0.15, 0.045, { y: 0.02, color: col, finish: 'matte', seg: 18, arc: PI }), -a);
      }
      for (let i = 0; i < 9; i++) {
        const a = -1.95 + (i / 8) * 0.75;
        b.within(1, [Math.cos(a) * 0.725, 0.11, Math.sin(a) * 0.725], (k) => k.torus(0.155, 0.05, { y: 0.02, color: c, finish: 'fabric', seg: 16, arc: PI }), -a);
      }
      // the station
      b.box(0.3, 0.17, 0.2, { x: 0.24, y: 0.2, z: 0.26, ry: -0.5, color: '#fff3e2', r: 0.012, finish: 'satin' });
      b.box(0.37, 0.035, 0.27, { x: 0.24, y: 0.3, z: 0.26, ry: -0.5, color: '#e4638f', r: 0.014, finish: 'satin' });
      b.box(0.14, 0.09, 0.1, { x: 0.24, y: 0.345, z: 0.26, ry: -0.5, color: '#fff3e2', r: 0.012, finish: 'satin' });
      b.cone(0.1, 0.08, { x: 0.24, y: 0.43, z: 0.26, ry: 0.28, color: '#e4638f', finish: 'satin', seg: 4 });
      for (const q of [-0.08, 0, 0.08]) b.sphere(0.022, { x: 0.24 + Math.cos(0.5) * q + 0.045, y: 0.21, z: 0.26 + Math.sin(0.5) * q + 0.088, color: '#ffe9a8', finish: 'glow', tag: 'glow', seg: 8 });
      // trees, all over the place
      const r = mulberry32(8);
      for (let i = 0; i < 15; i++) {
        const a = r() * TAU;
        const d = i % 3 ? 0.86 + r() * 0.05 : 0.4 + r() * 0.15;
        const x = Math.cos(a) * d;
        const z = Math.sin(a) * d;
        if (Math.hypot(x - 0.24, z - 0.26) < 0.24) continue;
        const s = 0.75 + r() * 0.5;
        b.cyl(0.011, 0.014, 0.06, { x, y: 0.14, z, color: '#9a6b45', seg: 6 });
        b.cone(0.055 * s, 0.13 * s, { x, y: 0.2, z, color: '#4fa35d', finish: 'matte', seg: 9 });
        b.cone(0.042 * s, 0.1 * s, { x, y: 0.26, z, color: '#74c47a', finish: 'matte', seg: 9 });
      }
      kitty(b, 0.02, 0.115, 0.36, 0.42, -1.3, '#3a2f52', '#ffe07a');
    },
    {
      glow: true,
      anim: 'spin',
      post: (g) =>
        turning(g, 0.135, (b) => {
          const on = (a: number, make: (k: ModelBuilder) => void) => b.within(1, [Math.cos(a) * 0.725, 0, Math.sin(a) * 0.725], make, -a);
          const wheels = (k: ModelBuilder, zs: number[]) => {
            for (const z of zs) for (const x of [-0.046, 0.046]) k.cyl(0.026, 0.026, 0.014, { x, y: 0.024, z, rz: PI / 2, color: '#3a2f52', finish: 'gloss', seg: 12 });
          };
          // (it runs towards -z in its own little world)
          on(0, (k) => {
            k.box(0.1, 0.03, 0.24, { y: 0.045, color: '#3a2f52', r: 0.01, finish: 'satin' });
            k.capsule(0.046, 0.1, { y: 0.105, z: -0.035, rx: PI / 2, color: '#ff5f7f', finish: 'gloss' });
            k.box(0.1, 0.115, 0.085, { y: 0.115, z: 0.075, color: '#ff5f7f', r: 0.014, finish: 'gloss' });
            k.box(0.124, 0.02, 0.11, { y: 0.182, z: 0.075, color: GOLD, r: 0.008, finish: 'metal' });
            k.cyl(0.022, 0.013, 0.06, { y: 0.172, z: -0.06, color: GOLD, finish: 'metal', seg: 12 });
            k.sphere(0.02, { y: 0.155, z: -0.005, color: GOLD, finish: 'metal', seg: 10 });
            k.sphere(0.016, { y: 0.105, z: -0.134, color: '#fff3c0', finish: 'gloss', seg: 8 });
            for (let i = 0; i < 3; i++) k.sphere(0.024 + i * 0.012, { x: 0.01 * i, y: 0.235 + i * 0.055, z: -0.05 + i * 0.035, color: '#ffffff', finish: 'fabric', seg: 9 });
            wheels(k, [-0.075, 0.005, 0.08]);
          });
          [
            ['#ffc22e', '#ff9db0'],
            ['#7ab8ff', '#fff3e2'],
            ['#8fd39a', '#c9b2ff'],
          ].forEach(([col, load], i) =>
            on(0.36 + i * 0.29, (k) => {
              k.box(0.1, 0.03, 0.17, { y: 0.045, color: '#3a2f52', r: 0.01, finish: 'satin' });
              k.box(0.108, 0.062, 0.165, { y: 0.09, color: col, r: 0.014, finish: 'gloss' });
              if (i === 1) kitty(k, 0, 0.1, 0, 0.3, PI / 2, load);
              else
                for (let q = 0; q < 5; q++)
                  k.sphere(0.028, { x: (q % 2 ? 1 : -1) * 0.022, y: 0.132 + (q === 4 ? 0.03 : 0), z: -0.05 + q * 0.024, color: q % 2 ? load : tint(load, 0.06), finish: 'gloss', seg: 9 });
              wheels(k, [-0.055, 0.055]);
            }),
          );
        }),
    },
  ),

  hSnackBar: item(
    'Snack Machine',
    'metal',
    [0.98, 1.78, 0.66],
    [PAL.berry, '#5fb7e8', '#7fcf9b'],
    (b, c) => {
      b.box(0.94, 1.6, 0.56, { y: 0.84, color: c, r: 0.07, seg: 3, finish: 'gloss' });
      b.box(0.98, 0.07, 0.6, { y: 0.045, color: '#3a2f52', r: 0.02, finish: 'satin' });
      // ears on top, and a sign
      for (const s of [-1, 1]) {
        b.cone(0.13, 0.17, { x: s * 0.31, y: 1.69, rz: -s * 0.12, color: c, finish: 'gloss', seg: 4, ry: PI / 4 });
        b.cone(0.07, 0.1, { x: s * 0.31, y: 1.68, z: 0.06, rz: -s * 0.12, color: '#ffc9da', finish: 'gloss', seg: 4, ry: PI / 4 });
      }
      b.box(0.76, 0.2, 0.05, { y: 1.5, z: 0.275, color: '#fff6e0', r: 0.05, finish: 'glow', tag: 'glow' });
      const f = (x: number, y: number, z: number, s: number, col: string) => {
        b.sphere(0.06 * s, { x, y, z, sx: 1.35, sy: 0.75, sz: 0.4, color: col, finish: 'gloss', seg: 12 });
        b.cone(0.042 * s, 0.06 * s, { x: x - 0.085 * s, y, z, rz: -PI / 2, sz: 0.4, color: col, finish: 'gloss', seg: 6 });
        b.sphere(0.009 * s, { x: x + 0.045 * s, y: y + 0.012 * s, z: z + 0.024 * s, color: '#2f2745', finish: 'gloss', seg: 6 });
      };
      for (let i = 0; i < 3; i++) f(-0.2 + i * 0.21, 1.5, 0.315, 1, ['#ff8fae', '#ffb35f', '#6fb8ff'][i]);
      // behind the glass: four shelves full
      b.box(0.62, 0.96, 0.05, { x: -0.1, y: 0.86, z: 0.25, color: '#2f2745', r: 0.03, finish: 'satin' });
      for (let j = 0; j < 4; j++) {
        const y = 0.45 + j * 0.235;
        b.box(0.58, 0.018, 0.07, { x: -0.1, y, z: 0.285, color: '#e9ecff', r: 0.006, finish: 'metal' });
        for (let i = 0; i < 4; i++) {
          const x = -0.31 + i * 0.14;
          const col = RAINBOW[(i + j * 2) % 6];
          if (j === 0) {
            b.cyl(0.038, 0.034, 0.1, { x, y: y + 0.06, z: 0.292, color: '#ffffff', finish: 'gloss', seg: 14 });
            b.cyl(0.03, 0.036, 0.03, { x, y: y + 0.125, z: 0.292, color: col, finish: 'gloss', seg: 14 });
          } else if (j === 1) {
            b.cyl(0.05, 0.05, 0.022, { x, y: y + 0.062, z: 0.292, rx: PI / 2 - 0.12, color: '#d99a5c', finish: 'matte', seg: 18 });
            for (let q = 0; q < 5; q++) b.sphere(0.0085, { x: x + Math.cos(q * 1.35) * 0.026, y: y + 0.064 + Math.sin(q * 1.35) * 0.026, z: 0.306, color: '#5d3524', seg: 6 });
          } else if (j === 2) f(x + 0.012, y + 0.062, 0.295, 0.72, col);
          else {
            b.cyl(0.044, 0.03, 0.055, { x, y: y + 0.035, z: 0.292, color: col, finish: 'gloss', seg: 14 });
            b.sphere(0.043, { x, y: y + 0.075, z: 0.292, sy: 0.8, color: '#fff3ea', finish: 'satin', seg: 12 });
            b.sphere(0.014, { x, y: y + 0.112, z: 0.292, color: '#ff4f6f', finish: 'gloss', seg: 8 });
          }
        }
      }
      b.box(0.62, 0.96, 0.012, { x: -0.1, y: 0.86, z: 0.336, color: '#dff4ff', r: 0.005, finish: 'glass' });
      for (const [w, h, x, y] of [
        [0.68, 0.035, -0.1, 1.35],
        [0.68, 0.035, -0.1, 0.375],
        [0.035, 1.0, -0.42, 0.86],
        [0.035, 1.0, 0.22, 0.86],
      ])
        b.box(w, h, 0.05, { x, y, z: 0.32, color: '#fff6ee', r: 0.012, finish: 'gloss' });
      // buttons shaped like a paw, a slot, and where it falls out
      b.sphere(0.05, { x: 0.345, y: 1.02, z: 0.285, sz: 0.4, sy: 0.85, color: '#ffe07a', finish: 'glow', tag: 'glow', seg: 14 });
      for (let i = 0; i < 4; i++) b.sphere(0.021, { x: 0.345 + (i - 1.5) * 0.043, y: 1.085 - Math.abs(i - 1.5) * 0.014, z: 0.285, sz: 0.5, color: '#ffe07a', finish: 'glow', tag: 'glow', seg: 10 });
      b.box(0.1, 0.12, 0.02, { x: 0.345, y: 0.82, z: 0.285, color: GOLD, r: 0.01, finish: 'metal' });
      b.box(0.014, 0.07, 0.01, { x: 0.345, y: 0.82, z: 0.298, color: '#2f2745', r: 0.004 });
      b.box(0.46, 0.13, 0.03, { x: -0.1, y: 0.2, z: 0.282, color: '#2f2745', r: 0.03, finish: 'satin' });
      b.box(0.42, 0.06, 0.02, { x: -0.1, y: 0.225, z: 0.3, rx: -0.3, color: '#fff6ee', r: 0.01, finish: 'gloss' });
    },
    { glow: true, light: '#ffe3b0' },
  ),

  hCastle: item(
    'Dream Castle',
    'wood',
    [2.0, 2.16, 1.3],
    ['#fff1f6', '#e6ecff', '#fff3dd'],
    (b, c) => {
      const roofs = ['#f08bb0', '#a88be8', '#7fb8f0'];
      const tower = (x: number, z: number, r: number, h: number, roof: string) => {
        b.cyl(r, r * 1.06, h, { x, y: h / 2, z, color: c, finish: 'satin', seg: 22 });
        b.torus(r * 1.02, 0.022, { x, y: h * 0.36, z, rx: PI / 2, color: '#ffffff', finish: 'satin', seg: 26 });
        b.cyl(r * 1.22, r * 1.05, 0.08, { x, y: h, z, color: '#ffffff', finish: 'satin', seg: 22 });
        for (let i = 0; i < 9; i++)
          b.box(0.05, 0.07, 0.05, {
            x: x + Math.cos((i / 9) * TAU) * r * 1.14,
            y: h + 0.07,
            z: z + Math.sin((i / 9) * TAU) * r * 1.14,
            ry: -(i / 9) * TAU,
            color: '#ffffff',
            r: 0.01,
            finish: 'satin',
          });
        const R = r * 1.12;
        b.lathe(
          [
            [R, 0],
            [R * 0.72, R * 0.62],
            [R * 0.4, R * 1.4],
            [R * 0.14, R * 2.2],
            [0.001, R * 2.7],
          ].map(([q, y]) => [q, y + h + 0.05] as [number, number]),
          { x, z, color: roof, top: tint(roof, 0.1), finish: 'gloss', seg: 24 },
        );
        const tip = h + 0.05 + R * 2.7;
        b.cyl(0.009, 0.009, 0.2, { x, y: tip + 0.07, z, color: GOLD, finish: 'metal', seg: 6 });
        const flag = new THREE.Shape();
        flag.moveTo(0, 0);
        flag.lineTo(0.16, 0.045);
        flag.lineTo(0, 0.09);
        b.shape(flag, 0.012, { x: x + 0.01, y: tip + 0.07, z, color: GOLD, finish: 'metal', bevel: 0.003 });
        // windows with light in them
        for (const y of h > 1.1 ? [h * 0.58, h * 0.8] : [h * 0.68]) {
          b.capsule(0.036, 0.075, { x, y, z: z + r * 0.99, sz: 0.4, color: '#ffe9a8', finish: 'glow', tag: 'glow' });
          b.torus(0.05, 0.011, { x, y: y + 0.038, z: z + r * 1.01, color: '#ffffff', finish: 'satin', seg: 14, arc: PI });
          b.box(0.13, 0.02, 0.05, { x, y: y - 0.085, z: z + r * 1.01, color: '#ffffff', r: 0.008, finish: 'satin' });
        }
      };
      b.box(1.96, 0.07, 1.26, { y: 0.035, color: '#a6dc95', r: 0.03, finish: 'fabric' });
      tower(0, -0.28, 0.3, 1.32, roofs[0]);
      tower(-0.72, 0.12, 0.2, 0.86, roofs[1]);
      tower(0.72, 0.12, 0.2, 0.86, roofs[1]);
      tower(-0.42, -0.36, 0.155, 1.1, roofs[2]);
      tower(0.42, -0.36, 0.155, 1.1, roofs[2]);
      // the wall in front, and the gate: the head of a cat
      b.box(1.3, 0.56, 0.2, { y: 0.31, z: 0.14, color: c, r: 0.02, finish: 'satin' });
      for (let i = 0; i < 9; i++) b.box(0.085, 0.09, 0.22, { x: -0.58 + i * 0.145, y: 0.62, z: 0.14, color: '#ffffff', r: 0.014, finish: 'satin' });
      b.sphere(0.27, { y: 0.36, z: 0.22, sz: 0.32, sy: 0.95, color: '#3a2f52', finish: 'satin', seg: 24 });
      for (const s of [-1, 1]) {
        b.cone(0.1, 0.18, { x: s * 0.17, y: 0.62, z: 0.23, rz: -s * 0.3, sz: 0.5, color: '#3a2f52', finish: 'satin', seg: 12 });
        b.cone(0.05, 0.1, { x: s * 0.168, y: 0.61, z: 0.265, rz: -s * 0.3, sz: 0.4, color: '#ff9fc0', finish: 'satin', seg: 10 });
        b.sphere(0.042, { x: s * 0.105, y: 0.45, z: 0.3, sz: 0.4, color: '#ffe07a', finish: 'glow', tag: 'glow', seg: 14 });
        b.sphere(0.018, { x: s * 0.105, y: 0.45, z: 0.318, sx: 0.55, sz: 0.4, color: '#2f2745', finish: 'gloss', seg: 8 });
      }
      b.sphere(0.02, { y: 0.385, z: 0.316, sz: 0.5, color: '#ff7fa6', finish: 'gloss', seg: 8 });
      const door = new THREE.Shape();
      door.moveTo(-0.1, 0);
      door.lineTo(-0.1, 0.12);
      door.absarc(0, 0.12, 0.1, PI, 0, true);
      door.lineTo(0.1, 0);
      b.shape(door, 0.03, { y: 0.07, z: 0.285, color: '#ffb7cd', finish: 'satin', bevel: 0.01 });
      b.box(0.24, 0.02, 0.34, { y: 0.08, z: 0.47, color: '#f3dcbf', r: 0.008, finish: 'satin' });
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const x = s * (0.24 + i * 0.17);
          b.sphere(0.085, { x, y: 0.12, z: 0.46 + (i % 2) * 0.05, sy: 0.85, color: '#6fbf73', finish: 'matte', seg: 12 });
          for (let q = 0; q < 4; q++)
            b.sphere(0.02, {
              x: x + Math.cos(q * 2) * 0.055,
              y: 0.175 - (q % 2) * 0.03,
              z: 0.5 + (i % 2) * 0.05 + Math.sin(q * 2) * 0.03,
              color: ['#ff8fae', '#ffe07a', '#ffffff'][(i + q) % 3],
              finish: 'satin',
              seg: 7,
            });
        }
    },
    { glow: true, light: '#ffe3b0' },
  ),
};
Object.assign(ITEMS, PRIZE_ITEMS);
