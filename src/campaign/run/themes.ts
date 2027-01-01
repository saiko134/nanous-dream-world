/** The places you can run through: what the ground is, who is in the way, and what you see behind it. */
import * as THREE from 'three';
import { mulberry32 } from '../../core/util';
import type { Mood } from '../diorama';
import { barrel, boat, crate, house, ropeCoil, sky, stall, tower, TAU, tree, type B } from '../kit';
import { model } from '../things';
import type { Plat } from './sim';
import { build, plain } from './parts';

export interface Row {
  z: number;
  y: number;
  n: number;
  gap: number;
  make(i: number): THREE.Object3D;
}
export interface Theme {
  sky(): THREE.Mesh;
  fog: [string, number, number];
  mood: Mood;
  plat(p: Plat, i: number): THREE.Group;
  /** what sinks under your feet */
  cloud(w: number, i: number): THREE.Group;
  bounce(): THREE.Group;
  foe(): THREE.Group;
  lamp(i: number): THREE.Group;
  /** how high the light of it sits */
  lampAt?: number;
  end(): THREE.Object3D;
  /** the large things you collect */
  big?(i: number): THREE.Object3D;
  bit?: 'star' | 'paw';
  /** how much of his height what lies behind goes along with: 0 stands still, 1 moves along */
  follow?: number;
  rows: Row[];
  water?: { y: number; deep: string; shallow: string; shine: string };
  words: { bounce: string; foe: string; big: string; lamp(i: number, n: number): string };
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const mood = (o: Partial<Mood>): Mood => ({ sky: '#fff4e0', ground: '#c09a98', hemi: 1.5, key: '#fff0cc', keyAt: [-5, 9, 8], keyK: 2.3, fill: '#bfd8ff', fillK: 0.7, env: 0.45, lamp: '#ffc070', lampK: 0, lampFar: 10, ...o });
const thingOn = (name: string, size: number) => {
  const m = model(name);
  const s = new THREE.Box3().setFromObject(m).getSize(V(0, 0, 0));
  const g = new THREE.Group();
  m.scale.setScalar(size / Math.max(s.x, s.y, s.z));
  g.add(m);
  return g;
};

/* ---------------- things that come back ---------------- */

const crab = () =>
  build((b) => {
    b.sphere(0.6, { y: 0.5, sy: 0.66, sz: 0.72, color: '#d8432f', top: '#ff8a5c', finish: 'gloss', seg: 20 });
    for (const s of [1, -1]) {
      for (let i = 0; i < 3; i++) b.capsule(0.055, 0.42, { x: (0.48 + i * 0.1) * s, y: 0.24, z: 0.28 - i * 0.26, rz: 0.9 * s, color: '#b8341f' });
      b.capsule(0.08, 0.3, { x: 0.66 * s, y: 0.66, z: 0.25, rz: -0.7 * s, color: '#d8432f' });
      b.sphere(0.25, { x: 0.84 * s, y: 0.94, z: 0.28, sx: 0.8, color: '#e8553a', top: '#ff9a6c', finish: 'gloss', seg: 14 });
      b.cone(0.1, 0.26, { x: 0.74 * s, y: 1.18, z: 0.28, rz: 0.3 * s, color: '#ffe0c4', seg: 8 });
      b.cone(0.1, 0.26, { x: 0.95 * s, y: 1.18, z: 0.28, rz: -0.3 * s, color: '#ffe0c4', seg: 8 });
      b.cyl(0.05, 0.05, 0.3, { x: 0.2 * s, y: 0.94, z: 0.3, color: '#d8432f' });
      b.sphere(0.15, { x: 0.2 * s, y: 1.12, z: 0.32, color: '#ffffff', finish: 'gloss', seg: 14 });
      b.sphere(0.075, { x: 0.18 * s - 0.03, y: 1.12, z: 0.44, color: '#2a1420', finish: 'gloss', seg: 10 });
      b.box(0.3, 0.07, 0.08, { x: 0.2 * s, y: 1.25, z: 0.4, rz: 0.4 * s, color: '#8a2414', r: 0.03 });
    }
  });
const gull = () =>
  build((b) => {
    b.sphere(0.5, { y: 0.72, sx: 1.25, sz: 0.85, color: '#f4f4fa', top: '#ffffff', seg: 18 });
    b.sphere(0.34, { x: -0.5, y: 1.2, color: '#ffffff', seg: 16 });
    b.cone(0.12, 0.42, { x: -0.92, y: 1.14, rz: Math.PI / 2, color: '#ffab2e', finish: 'gloss', seg: 10 });
    for (const s of [1, -1]) {
      b.sphere(0.34, { x: 0.15, y: 0.82, z: 0.4 * s, sx: 1.7, sz: 0.35, rz: -0.25, color: '#8fa0c4', top: '#b9c6e0', seg: 14 });
      b.sphere(0.08, { x: -0.68, y: 1.28, z: 0.2 * s, color: '#22203a', finish: 'gloss', seg: 10 });
      b.box(0.22, 0.05, 0.06, { x: -0.68, y: 1.4, z: 0.2 * s, rz: -0.45, color: '#56608a' });
      b.cyl(0.035, 0.035, 0.4, { x: 0, y: 0.2, z: 0.16 * s, color: '#ffab2e' });
      b.sphere(0.12, { x: -0.06, y: 0.05, z: 0.16 * s, sy: 0.35, sx: 1.4, color: '#ffab2e', seg: 8 });
    }
    b.cone(0.2, 0.5, { x: 0.85, y: 0.78, rz: -1.4, sz: 0.5, color: '#56608a', seg: 8 });
  });
const bin = () =>
  build((b) => {
    b.cyl(0.52, 0.42, 1.0, { y: 0.52, color: '#3f7a5c', top: '#5ca07c', finish: 'gloss', seg: 20 });
    for (let i = 0; i < 9; i++) b.box(0.07, 0.8, 0.05, { x: Math.cos((i / 9) * TAU) * 0.5, z: Math.sin((i / 9) * TAU) * 0.5, y: 0.52, ry: -(i / 9) * TAU + Math.PI / 2, color: '#2f6048' });
    b.cyl(0.6, 0.6, 0.13, { y: 1.14, rz: 0.1, color: '#7cc09a', finish: 'metal', seg: 22 });
    b.sphere(0.12, { y: 1.27, color: '#b8e8cc', finish: 'metal', seg: 10 });
    for (const s of [1, -1]) {
      b.sphere(0.17, { x: 0.2 * s - 0.06, y: 0.76, z: 0.46, sz: 0.5, color: '#fff6c8', finish: 'glow', seg: 14 });
      b.sphere(0.075, { x: 0.2 * s - 0.1, y: 0.74, z: 0.56, color: '#1d1636', seg: 10 });
      b.box(0.3, 0.08, 0.1, { x: 0.2 * s - 0.06, y: 0.95, z: 0.5, rz: 0.4 * s, color: '#24483a', r: 0.03 });
    }
  });
const buoy = () =>
  build((b) => {
    for (let i = 0; i < 3; i++) b.torus(0.66 - i * 0.07, 0.24, { y: 0.24 + i * 0.36, rx: Math.PI / 2, color: i % 2 ? '#ffffff' : '#ff5a5a', finish: 'gloss', seg: 26 });
    b.sphere(0.52, { y: 1.02, sy: 0.35, color: '#ffd05a', finish: 'gloss' });
  });
const mattress = () =>
  build((b) => {
    for (const x of [-0.6, -0.2, 0.2, 0.6]) b.torus(0.15, 0.045, { x, y: 0.22, rx: Math.PI / 2, color: '#d8e0f0', finish: 'metal', seg: 14 });
    for (const x of [-0.6, -0.2, 0.2, 0.6]) b.torus(0.15, 0.045, { x, y: 0.4, rx: Math.PI / 2, color: '#d8e0f0', finish: 'metal', seg: 14 });
    b.box(2, 0.5, 1.5, { y: 0.8, color: '#8fb8f0', top: '#dbe9ff', r: 0.2, seg: 3 });
    for (let i = 0; i < 5; i++) b.box(0.12, 0.52, 1.52, { x: -0.8 + i * 0.4, y: 0.8, color: '#ff9ab8', r: 0.04 });
  });
const dough = () =>
  build((b) => {
    b.cyl(0.95, 0.7, 0.5, { y: 0.26, color: '#8a5a38', top: '#b07a4c', seg: 24 });
    b.sphere(0.92, { y: 0.56, sy: 0.78, color: '#f0c890', top: '#fff0d0', seg: 26 });
    for (const s of [1, -1]) b.sphere(0.07, { x: 0.24 * s - 0.1, y: 0.94, z: 0.72, color: '#5a3424', seg: 8 });
    b.torus(0.12, 0.03, { x: -0.1, y: 0.82, z: 0.8, arc: Math.PI, rz: Math.PI, color: '#5a3424' });
  });
const jelly = () =>
  build((b) => {
    b.sphere(0.95, { y: 0.5, sy: 0.85, theta: [0, Math.PI * 0.56], color: '#c86ae0', top: '#ffb8ec', finish: 'glow', seg: 26 });
    for (let i = 0; i < 7; i++) b.sphere(0.17, { x: Math.cos((i / 7) * TAU) * 0.75, z: Math.sin((i / 7) * TAU) * 0.75, y: 0.36, color: '#a04cc4', finish: 'glow', seg: 10 });
    for (const s of [1, -1]) b.sphere(0.09, { x: 0.22 * s - 0.12, y: 0.66, z: 0.86, color: '#3a1456', seg: 8 });
  });
const post = (glass: string, paint: string) =>
  build((b) => {
    b.cyl(0.26, 0.38, 0.5, { y: 0.25, color: paint, finish: 'metal', seg: 14 });
    b.cyl(0.1, 0.13, 3.7, { y: 2.1, color: paint, finish: 'metal' });
    b.torus(0.17, 0.05, { y: 1.1, rx: Math.PI / 2, color: paint, finish: 'metal' });
    b.box(0.9, 0.1, 0.1, { y: 3.5, color: paint });
    b.cyl(0.5, 0.34, 0.95, { y: 4.35, color: glass, top: '#fff8dc', finish: 'glow', seg: 6 });
    for (let i = 0; i < 6; i++) b.capsule(0.035, 0.95, { x: Math.cos((i / 6) * TAU) * 0.44, z: Math.sin((i / 6) * TAU) * 0.44, y: 4.35, color: paint });
    b.cone(0.72, 0.5, { y: 5.05, color: paint, seg: 6 });
    b.sphere(0.1, { y: 5.36, color: '#ffd37a', finish: 'metal' });
  });

/* ---------------- 17: the jetty, and a dog ---------------- */

const WALLS = ['#f6c6a8', '#f3e0b8', '#bcdcd8', '#f0a89a', '#cfd8f0', '#f8d890'];
const ROOFS = ['#b8523e', '#8a4a68', '#3f6a86', '#a8503e'];
const row = (from: number, lit: boolean) => (i: number) =>
  plain((b) => {
    for (let k = 0; k < 3; k++) house(b, [k * 4.4, 0, (k % 2) * -0.8], { wall: WALLS[(i * 3 + k + from) % 6], roof: ROOFS[(i + k) % 4], h: 4 + ((i + k) % 3) * 0.9, seed: i * 5 + k, lit, door: ['#3f6a86', '#8a4a68', '#4b8038'][(i + k) % 3] });
  });
const quay = (c: string, top: string) => (i: number) =>
  plain((b) => {
    b.box(13.4, 9, 6, { x: 4.4, y: -4.5, color: c, top, r: 0.1 });
    for (let k = 0; k < 14; k++) b.box(1.3 + ((i + k) % 3) * 0.4, 0.5, 0.1, { x: -1.6 + ((k * 5) % 13), y: -0.8 - Math.floor(k / 3) * 0.9, z: 3.02, color: '#b8a8a8', r: 0.05 });
  });
export const HAVEN: Theme = {
  sky: () => sky({ stops: [[0, '#2f7fd8'], [0.45, '#7cc4f0'], [0.7, '#d2f0f4'], [1, '#fff0d4']], sun: { x: 0.78, y: 0.14, r: 46 }, clouds: { n: 14, color: '#ffffff', y: [0.1, 0.6], a: 0.9 }, seed: 9 }),
  fog: ['#c4e6f0', 46, 120],
  mood: mood({}),
  water: { y: -5.2, deep: '#1684b8', shallow: '#4cc8d8', shine: '#ffffff' },
  plat: (p, i) =>
    build((b) => {
      const w = p.x1 - p.x0;
      const r = mulberry32(i * 17 + 3);
      for (let x = 0; x < w - 0.1; x += 0.86) b.box(0.8, 0.3, 4.4, { x: x + 0.4, y: -0.15, z: -0.5 + (r() - 0.5) * 0.14, color: ['#a8713f', '#9a6538', '#b57d49'][Math.floor(r() * 3)], top: ['#dda468', '#d09a5e', '#e6b074'][Math.floor(r() * 3)], r: 0.06 });
      b.box(w, 0.34, 0.3, { x: w / 2, y: -0.44, z: 1.3, color: '#7a4c2a' });
      for (let x = 0.6; x < w; x += 3.1) {
        b.cyl(0.3, 0.34, 7, { x, y: -3.7, z: 1.42, color: '#7a5030', top: '#a8754a', seg: 12 });
        b.cyl(0.33, 0.33, 0.5, { x, y: -0.5, z: 1.42, color: '#f4e6c8', seg: 12 });
        b.sphere(0.4, { x, y: -5.1, z: 1.42, sy: 0.5, color: '#3c8a6c', seg: 10 });
      }
      for (let x = 1.6; x < w - 1; x += 2.3 + r() * 2.4) {
        const k = r();
        if (k < 0.3) barrel(b, [x, 0, -1.9], 0.95);
        else if (k < 0.55) crate(b, [x, 0, -1.9], 1.3, 1, 1.1, r() * 0.5);
        else if (k < 0.75) ropeCoil(b, [x, 0, -1.8], 0.7, 3);
        else for (let q = 0; q < 3; q++) b.torus(0.5, 0.17, { x: x + q * 0.1, y: 0.2 + q * 0.3, z: -1.9, rx: Math.PI / 2, color: q % 2 ? '#ffffff' : '#ff6a5a', finish: 'gloss', seg: 20 });
      }
    }),
  cloud: (w) =>
    build((b) => {
      b.box(w, 0.24, 2.4, { x: w / 2, y: -0.12, color: '#c98d54', top: '#f0bd80', r: 0.06 });
      for (const x of [0.5, w - 0.5]) b.cyl(0.52, 0.52, 2.6, { x, y: -0.62, rx: Math.PI / 2, color: '#4f8ac0', top: '#8fc0e8', finish: 'gloss', seg: 18 });
      for (let i = 0; i < 4; i++) b.box(0.06, 0.26, 2.4, { x: ((i + 0.5) * w) / 4, y: -0.11, color: '#8a5a30' });
    }),
  bounce: buoy,
  foe: crab,
  lamp: () => post('#ffe2a0', '#2e6a5c'),
  lampAt: 4.3,
  end: () => build((b) => { for (let i = 0; i < 4; i++) barrel(b, [1 + i * 1.5, 0, -0.6 + (i % 2) * 0.5], 1.1); crate(b, [2.4, 1.25, -0.5], 1.5, 1.1, 1.2, 0.2); }),
  big: () => thingOn('visje', 1.9),
  rows: [
    { z: -13, y: -1.6, n: 4, gap: 13.4, make: quay('#8a7c8c', '#c8bcc0') },
    { z: -14.5, y: -1.6, n: 4, gap: 13.4, make: row(0, false) },
    { z: -8, y: -4.9, n: 4, gap: 11, make: (i) => plain((b) => boat(b, [0, 0, 0], 1.6, ['#e0504a', '#3f8ac0', '#f0a83c', '#4b9a68'][i % 4], i % 2 ? 0.2 : 2.9)) },
    { z: 4.2, y: -5.6, n: 4, gap: 14, make: (i) => plain((b) => { b.cyl(0.34, 0.4, 3.4, { y: 0, color: '#7a5030', top: '#c89a6a' }); b.cyl(0.34, 0.4, 2.5, { x: 1, y: -0.3, color: '#7a5030', top: '#c89a6a' }); if (i % 2) b.sphere(0.36, { y: 1.95, color: '#ffffff' }); }) },
  ],
  words: { bounce: 'Boing!', foe: 'Krak!', big: 'Een visje!', lamp: (i, n) => `Nog ${n - i - 1 || 'even'}…` },
};

/* ---------------- 26: downhill with a chest on one skate ---------------- */

const NIGHT = mood({ sky: '#a9a4f4', ground: '#4a3270', hemi: 1.55, key: '#ffd9a8', keyAt: [-4, 8, 8], keyK: 1.4, fill: '#7f7cf0', fillK: 0.8, env: 0.3 });
export const STRAAT: Theme = {
  sky: () => sky({ stops: [[0, '#141048'], [0.5, '#3a2a8c'], [0.8, '#8a4a9c'], [1, '#e08a8c']], stars: 200, seed: 14, moon: { x: 0.74, y: 0.15, r: 60 }, clouds: { n: 9, color: '#8a78d0', y: [0.3, 0.8], a: 0.4 } }),
  fog: ['#5a3f98', 40, 95],
  mood: NIGHT,
  follow: 1,
  water: { y: -6.4, deep: '#1a1858', shallow: '#3a3c9c', shine: '#ffd08a' },
  plat: (p, i) =>
    build((b) => {
      const w = p.x1 - p.x0;
      const r = mulberry32(i * 13 + 5);
      b.box(w, 0.4, 4.6, { x: w / 2, y: -0.2, z: -0.5, color: '#8f88b8', top: '#c4bde4', r: 0.08 });
      for (let x = 0.5; x < w; x += 1.02) b.box(0.05, 0.42, 4.62, { x, y: -0.19, z: -0.5, color: '#8078ac' });
      b.box(w - 0.1, 7.6, 4.2, { x: w / 2, y: -4.1, z: -0.5, color: '#6a4a78', top: '#7a5688', r: 0.08 });
      for (let k = 0; k < w * 3.4; k++) b.box(0.62, 0.26, 0.08, { x: 0.5 + r() * (w - 1), y: -0.8 - Math.floor(r() * 12) * 0.5, z: 1.62, color: ['#8f5f84', '#a06c88', '#7c5480'][Math.floor(r() * 3)], r: 0.04 });
      if (w > 9) {
        // an arch under the road, with somebody at home
        b.cyl(1, 1, 0.1, { x: w / 2, y: -2.6, z: 1.64, rx: Math.PI / 2, color: '#ffc46a', finish: 'glow', seg: 26 });
        b.box(2, 1.6, 0.1, { x: w / 2, y: -3.4, z: 1.64, color: '#ffc46a', finish: 'glow' });
        b.torus(1.05, 0.16, { x: w / 2, y: -2.6, z: 1.66, arc: Math.PI, color: '#c8b8dc' });
        b.box(0.12, 2.3, 0.14, { x: w / 2, y: -3, z: 1.68, color: '#5a3a6c' });
      }
      for (let x = 2.4; x < w - 1.6; x += 4 + r() * 3) {
        if (r() < 0.5) {
          b.box(0.9, 1.3, 0.6, { x, y: 0.65, z: -2.1, color: '#d8443c', top: '#ff7a68', finish: 'gloss', r: 0.16 });
          b.box(0.5, 0.08, 0.06, { x, y: 0.95, z: -1.78, color: '#3a1420' });
        } else {
          b.box(1.9, 0.14, 0.7, { x, y: 0.62, z: -2.1, color: '#4f9a72', top: '#7cc89a' });
          b.box(1.9, 0.5, 0.12, { x, y: 1.05, z: -2.45, color: '#4f9a72', top: '#7cc89a' });
          for (const s of [1, -1]) b.box(0.12, 0.6, 0.6, { x: x + 0.75 * s, y: 0.3, z: -2.1, color: '#2e2a50' });
        }
      }
    }),
  cloud: (w) =>
    build((b) => {
      for (let i = 0; i < 5; i++) b.box(w / 5 - 0.05, 0.22, 2.6, { x: ((i + 0.5) * w) / 5, y: -0.12, color: '#c98a4a', top: '#f0ba74', r: 0.05 });
      for (const z of [0.9, -0.9]) b.box(w, 0.2, 0.2, { x: w / 2, y: -0.34, z, color: '#8a5a30' });
      for (const x of [0.3, w - 0.3]) b.box(0.5, 0.24, 0.05, { x, y: 0.02, z: 1.32, rz: 0.5, color: '#ff8a3c', finish: 'glow' });
    }),
  bounce: mattress,
  foe: bin,
  lamp: () => post('#ffdf9a', '#3a3468'),
  lampAt: 4.3,
  end: () => build((b) => { for (let i = 0; i < 3; i++) { b.box(0.16, 1.5, 0.16, { x: i * 1.9, y: 0.75, color: '#f0ecff' }); } b.box(4.2, 0.4, 0.14, { x: 1.9, y: 1.25, color: '#ff8a3c', top: '#ffc07a', finish: 'glow' }); for (let i = 0; i < 4; i++) b.box(0.3, 0.42, 0.16, { x: 0.4 + i * 1, y: 1.25, rz: 0.5, color: '#ffffff' }); }),
  big: (i) => thingOn(['bal2', 'bal1', 'bal4'][i % 3], 1.5),
  rows: [
    { z: -7.5, y: -1.2, n: 4, gap: 13.4, make: row(2, true) },
    { z: -8.5, y: -1.2, n: 4, gap: 13.4, make: quay('#5a4878', '#8a7cb0') },
    { z: -19, y: 0.6, n: 4, gap: 13.6, make: row(5, true) },
    { z: -6, y: -0.9, n: 5, gap: 12.5, make: () => plain((b) => tree(b, [0, 0, 0], 1.15, '#3c5a88', '#7c9ad0')) },
  ],
  words: { bounce: 'Boing!', foe: 'Klang!', big: 'Mijn balletje!', lamp: (i, n) => `Lantaarn ${i + 1} van ${n}` },
};

/* ---------------- 40: over the roofs of the market ---------------- */

const STRIPE = ['#e84f4a', '#3f9ad0', '#f0a82c', '#4fae6c', '#c45ab8'];
export const MARKT: Theme = {
  sky: () => sky({ stops: [[0, '#3a98e4'], [0.5, '#9adcf4'], [0.8, '#fff2d0'], [1, '#ffd8a8']], sun: { x: 0.24, y: 0.13, r: 50 }, clouds: { n: 12, color: '#ffffff', y: [0.1, 0.6], a: 0.9 }, seed: 22 }),
  fog: ['#ffe8c8', 44, 110],
  mood: mood({ ground: '#e0b088' }),
  follow: 0.35,
  plat: (p, i) =>
    build((b) => {
      const w = p.x1 - p.x0;
      const c = STRIPE[i % 5];
      const n = Math.max(4, Math.round(w / 0.8));
      // an awning as long as it has to be, and everything under it
      for (let k = 0; k < n; k++) {
        const x = ((k + 0.5) * w) / n;
        b.box(w / n + 0.01, 0.16, 3.7, { x, y: -0.14, z: -0.3, color: k % 2 ? '#fff4e0' : c, top: k % 2 ? '#ffffff' : '#' + new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.28).getHexString(), r: 0.03 });
        b.sphere(w / n / 2, { x, y: -0.34, z: 1.55, sz: 0.3, sy: 1.15, color: k % 2 ? '#fff4e0' : c, seg: 12 });
      }
      const goods = [['#e0503c', '#ff8a3c'], ['#f4c542', '#fff0a8'], ['#8fc04c', '#c8e07a'], ['#c8784a', '#f0c088'], ['#8fb3cf', '#d8ecf8']][(i * 3) % 5];
      for (let x = 0.3; x <= w; x += Math.max(2.4, (w - 0.6) / Math.ceil((w - 0.6) / 4))) b.cyl(0.1, 0.1, 5.4, { x, y: -2.9, z: 1.2, color: '#fff4e0' });
      b.box(w - 0.5, 1.5, 2, { x: w / 2, y: -4.9, z: 0.1, color: '#a8703e', top: '#d09a5c', r: 0.08 });
      const r = mulberry32(i + 2);
      for (let x = 0.7; x < w - 0.6; x += 0.42) for (const q of [0, 1]) b.sphere(0.25 + r() * 0.05, { x: x + q * 0.2, y: -3.95 + q * 0.28, z: 0.7 - q * 0.45, color: goods[Math.floor(r() * 2)], top: '#fff0d0', finish: 'gloss', seg: 9 });
    }),
  cloud: (w) =>
    build((b) => {
      // a cloth between two strings
      b.box(w, 0.14, 2.6, { x: w / 2, y: -0.1, color: '#b690f0', top: '#e0ccff', r: 0.06 });
      for (let i = 0; i < 5; i++) b.sphere(0.2, { x: ((i + 0.5) * w) / 5, y: -0.24, z: 1.3, sz: 0.3, color: '#ffd05a', seg: 9 });
      for (const x of [0.1, w - 0.1]) b.tube([V(x, 0, -1), V(x, 4, -3), V(x, 9, -5)], 0.03, { color: '#ffffff' });
    }),
  bounce: dough,
  foe: gull,
  lamp: (i) => {
    // mama's list, one thing at a time
    const g = new THREE.Group();
    const base = build((b) => {
      b.cyl(0.95, 0.66, 0.85, { y: 0.44, color: '#b47c40', top: '#e0b070', seg: 20 });
      for (let k = 0; k < 12; k++) b.box(0.1, 0.8, 0.06, { x: Math.cos((k / 12) * TAU) * 0.84, z: Math.sin((k / 12) * TAU) * 0.84, y: 0.45, ry: -(k / 12) * TAU + Math.PI / 2, color: '#e8bc80' });
      b.torus(0.94, 0.1, { y: 0.88, rx: Math.PI / 2, color: '#e8bc80', seg: 26 });
      b.torus(0.9, 0.07, { y: 0.9, arc: Math.PI, color: '#c48a4a', seg: 26 });
    });
    const food = build((b) => {
      const y = 1.25;
      if (i % 5 === 0) { b.capsule(0.34, 1.1, { y, rz: 1.2, color: '#c8843c', top: '#f4c478' }); for (const k of [-0.35, 0, 0.35]) b.box(0.08, 0.1, 0.5, { x: k, y: y + 0.34 + k * 0.34, rz: 0.4, color: '#fff0c8' }); }
      if (i % 5 === 1) { b.box(1.1, 0.55, 0.7, { y, color: '#ffe27a', top: '#fff4b8', r: 0.08 }); b.box(0.5, 0.57, 0.72, { x: -0.3, y, color: '#8fc8f0', r: 0.05 }); }
      if (i % 5 === 2) { b.sphere(0.44, { x: 0.1, y, sx: 1.5, sz: 0.5, color: '#6aa8d8', top: '#d4eefc', finish: 'gloss' }); b.cone(0.34, 0.5, { x: -0.72, y, rz: -Math.PI / 2, sz: 0.3, color: '#4f8ac0' }); b.sphere(0.07, { x: 0.52, y: y + 0.1, z: 0.2, color: '#1d1636' }); }
      if (i % 5 === 3) { b.sphere(0.52, { y, color: '#d8843c', top: '#ffc880', finish: 'gloss' }); b.cone(0.16, 0.44, { y: y + 0.6, color: '#8fc04c' }); }
      if (i % 5 === 4) { b.box(1, 0.5, 0.66, { y, color: '#ff9ac8', top: '#ffd6ea', finish: 'gloss', r: 0.2 }); for (const [x, q] of [[0.5, 0.5], [-0.3, 0.6], [0.1, 0.8]]) b.sphere(0.16, { x, y: y + q, color: '#ffffff', finish: 'glow' }); }
    });
    g.add(base, food);
    return g;
  },
  lampAt: 1.4,
  end: () => build((b) => { stall(b, [2.6, 0, -0.6], '#e84f4a', ['#e0503c', '#f4c542', '#8fc04c'], 3); }),
  big: (i) => thingOn(['taart', 'kaas', 'worst'][i % 3], 1.8),
  rows: [
    { z: -11, y: -5.6, n: 4, gap: 13.4, make: row(1, false) },
    { z: -20, y: -2.4, n: 4, gap: 13.4, make: row(4, false) },
    { z: -6, y: -5.6, n: 5, gap: 9, make: (i) => plain((b) => stall(b, [0, 0, 0], STRIPE[(i + 2) % 5], [['#e0503c'], ['#f4c542'], ['#8fc04c'], ['#8fb3cf'], ['#c8784a']][i % 5], i)) },
    { z: -4.6, y: -5.7, n: 4, gap: 13, make: () => plain((b) => b.box(13.2, 0.5, 26, { x: 0, y: -0.25, color: '#d8b080', top: '#f4d4a4' })) },
    { z: -9, y: 5.6, n: 4, gap: 12, make: (i) => plain((b) => { b.tube([V(-6, 0.8, 0), V(0, -0.8, 0), V(6, 0.8, 0)], 0.04, { color: '#ffffff' }); for (let k = 0; k < 9; k++) b.cone(0.34, 0.8, { x: -5 + k * 1.25, y: -0.95 + ((k - 4) / 4) ** 2 * 1.2, rx: Math.PI, sz: 0.2, color: STRIPE[(k + i) % 5], seg: 4 }); }) },
  ],
  words: { bounce: 'Plof!', foe: 'Kra!', big: 'Lekker!', lamp: (i) => ['Brood!', 'Boter!', 'Vis!', 'Ui!', 'Zeep!'][i % 5] },
};

/* ---------------- 47: the beach, and the sea that comes ---------------- */

const EVENING = mood({ sky: '#ffc4bc', ground: '#5a4a90', hemi: 1.4, key: '#ffb890', keyAt: [6, 5, 6], keyK: 2, fill: '#8f8cf4', fillK: 0.9, env: 0.35 });
const evening = (seed: number) => sky({ stops: [[0, '#2c2a80'], [0.34, '#7a58b8'], [0.58, '#f0849c'], [0.76, '#ffc08a'], [1, '#ffe0b0']], stars: 90, sun: { x: 0.72, y: 0.68, r: 52, color: '#fff0c0' }, clouds: { n: 13, color: '#ffb8b8', y: [0.2, 0.7], a: 0.6 }, seed });
const shells = (b: B, w: number, r: () => number) => {
  for (let x = 0.8; x < w; x += 1.5 + r() * 2) {
    const k = r();
    if (k < 0.4) b.sphere(0.16, { x, y: 0.05, z: 1 + r() * 0.5, sy: 0.5, color: ['#ffd0c0', '#fff0d8', '#e0b8f0'][Math.floor(r() * 3)], seg: 9 });
    else if (k < 0.6) for (let q = 0; q < 5; q++) b.capsule(0.075, 0.24, { x: x + Math.cos(q * 1.257) * 0.17, z: 1.2 + Math.sin(q * 1.257) * 0.17, y: 0.05, ry: -q * 1.257, rz: Math.PI / 2, color: '#ff8a5c' });
    else if (k < 0.85) for (const q of [-0.2, 0, 0.22]) b.tube([V(x + q, 0, -1.8), V(x + q * 1.6, 0.6, -1.8), V(x + q * 3, 1.2, -1.7)], 0.035, { color: '#a8b86a' });
  }
};
export const STRAND: Theme = {
  sky: () => evening(31),
  fog: ['#f0a8a8', 44, 110],
  mood: EVENING,
  water: { y: -3.6, deep: '#3a3a98', shallow: '#8a6cc8', shine: '#ffe0b8' },
  plat: (p, i) =>
    build((b) => {
      const w = p.x1 - p.x0;
      const r = mulberry32(i * 7 + 1);
      b.box(w + 0.4, 1, 5, { x: w / 2, y: -0.5, z: -0.6, color: '#d8986c', top: '#ffdca8', r: 0.42, seg: 3 });
      for (let x = 0.2; x < w; x += 0.9) b.sphere(0.6 + r() * 0.3, { x, y: -0.75, z: 1.5, sy: 0.62, sz: 0.7, color: '#c88860', top: '#ffd6a0', seg: 12 });
      for (let k = 0; k < 3; k++) b.box((w - 0.2) * (1 - k * 0.12), 1.2, 4.2 - k * 0.4, { x: w / 2, y: -1.5 - k * 0.95, z: -0.6, color: ['#b8785c', '#a06a68', '#845a74'][k], r: 0.4, seg: 2 });
      shells(b, w, r);
    }),
  cloud: (w, i) =>
    build((b) => {
      const r = mulberry32(i);
      b.sphere(w / 2 + 0.1, { x: w / 2, y: -0.62, sy: 0.42, sz: 0.62, color: '#6a5a8c', top: '#c0a8cc', seg: 18 });
      b.box(w - 0.5, 0.3, 1.7, { x: w / 2, y: -0.15, color: '#8a78a4', top: '#dcc4dc', r: 0.14, seg: 2 });
      for (let k = 0; k < 4; k++) b.sphere(0.2, { x: 0.5 + r() * (w - 1), y: -0.5, z: 0.95, sy: 0.6, color: '#5c9a7c', seg: 8 });
    }),
  bounce: jelly,
  foe: crab,
  lamp: (i) => {
    const g = new THREE.Group();
    g.add(build((b) => { b.sphere(1, { y: 0.1, sy: 0.4, color: '#d8986c', top: '#ffe0b0', seg: 18 }); }));
    const q = thingOn(['schelp4', 'veer', 'hart', 'schelp2', 'zeester'][i % 5], 1.5);
    q.position.y = 1.1;
    g.add(q);
    return g;
  },
  lampAt: 1.2,
  end: () => build((b) => { for (const [x, s] of [[0.6, 1.1], [2.6, 1.7], [4.6, 1.3]]) b.sphere(s, { x, y: 0.1, z: -0.8, sy: 0.9, color: '#5c4c80', top: '#a890c0', seg: 16 }); }),
  big: () => thingOn('schelp3', 1.6),
  bit: 'paw',
  rows: [
    { z: -24, y: -2.4, n: 3, gap: 28, make: (i) => plain((b) => { for (let k = 0; k < 6; k++) b.sphere(3 + ((k + i) % 3), { x: k * 4.4, y: -0.8, sy: 0.55, color: '#8a5a98', top: '#d88ca8', seg: 16 }); if (i === 1) tower(b, [11, 1.2, 0], 0.62); }) },
    { z: -10, y: -3.6, n: 4, gap: 15, make: (i) => plain((b) => { for (const [x, s] of [[0, 1.3], [1.9, 0.8], [3.4, 1.1]]) b.sphere(s, { x: x + i, y: 0, sy: 0.75, color: '#54487c', top: '#a888b8', seg: 14 }); }) },
    { z: 4.4, y: -4.6, n: 4, gap: 13, make: () => plain((b) => { for (const [x, s] of [[0, 1], [1.3, 0.7]]) b.sphere(s, { x, y: 0, sy: 0.7, color: '#3a3468', top: '#7c68a4', seg: 14 }); }) },
  ],
  words: { bounce: 'Hop!', foe: 'Krak!', big: 'Haar schelp!', lamp: (i) => ['Gehuppeld…', 'Een veer…', 'Hier gerend…', 'Een schelp…', 'Wren?'][i % 5] },
};
