/**
 * Five showpieces for Dudley's house, one for every step on the way to 100%
 * (src/config/moon.ts): a cradle in a crescent, a great dream catcher, a loom
 * that weaves the northern lights, a gate to the night, and the full moon
 * itself with Dudley on top.
 */
import * as THREE from 'three';
import { mulberry32 } from '../core/util';
import { ITEMS } from '../games/dreamrooms/items';
import { PAL, WOOD, tint } from '../games/dreamrooms/items/kit';
import { PI, item } from '../games/dreamrooms/items/outkit';
import type { ItemDef } from '../games/dreamrooms/itemTypes';
import { ModelBuilder, starShape } from '../three/builder';

const TAU = PI * 2;
const GOLD = PAL.gold;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const FUR = '#2a2340';

/** a group that turns by itself (the house and the album turn everything tagged 'spin') */
function turning(g: THREE.Group, at: [number, number, number], tilt: [number, number], make: (b: ModelBuilder) => void) {
  const b = new ModelBuilder(true);
  make(b);
  const t = b.build('turning');
  t.userData.tag = 'spin';
  for (const m of t.children) m.userData.tag = 'turns';
  t.position.set(...at);
  // (the turn comes first, then the tilt: a ring keeps leaning the same way)
  t.rotation.set(tilt[0], 0, tilt[1], 'ZXY');
  g.add(t);
}

/** a crescent lying on its back: radius, how thick its belly is, how far its tips come up */
function cradleShape(R: number, belly: number, tip: number) {
  const s = new THREE.Shape();
  const [x, y] = [R * Math.cos(tip), R * Math.sin(tip)];
  // the inner circle goes through both tips and leaves the belly this thick
  const low = belly - R;
  const up = (x * x + y * y - low * low) / (2 * (y - low));
  const r = up - low;
  s.absarc(0, 0, R, PI - tip, TAU + tip, false);
  const a = Math.atan2(y - up, x);
  s.absarc(0, up, r, a, -PI - a, true);
  s.closePath();
  return s;
}

/** the ends of a cloud: soft balls in a row */
function cloud(b: ModelBuilder, balls: [number, number, number, number][], low = '#e9e2ff') {
  for (const [x, y, z, r] of balls) b.sphere(r, { x, y, z, sy: 0.82, color: low, top: '#ffffff', finish: 'fabric', seg: 18 });
}

/** Dudley asleep, rolled up */
function sleeper(b: ModelBuilder, at: [number, number, number], k: number, ry = 0) {
  b.within(
    k,
    at,
    (m) => {
      m.sphere(0.24, { sx: 1.3, sy: 0.78, color: FUR, finish: 'satin', seg: 22 });
      m.sphere(0.165, { x: 0.23, y: 0.03, z: 0.12, sx: 1.08, sy: 0.92, color: FUR, finish: 'satin', seg: 20 });
      for (const s of [-1, 1]) {
        m.cone(0.055, 0.11, { x: 0.23 + s * 0.09, y: 0.19, z: 0.1, rz: -s * 0.25, color: FUR, finish: 'satin', seg: 9 });
        m.cone(0.03, 0.07, { x: 0.23 + s * 0.088, y: 0.185, z: 0.125, rz: -s * 0.25, color: '#8a5a72', seg: 8 });
        // closed eyes, two little smiles
        m.torus(0.034, 0.0065, { x: 0.23 + s * 0.065, y: 0.055, z: 0.27, rx: -0.15, rz: PI, arc: PI, color: '#fff3df', seg: 12 });
      }
      m.sphere(0.015, { x: 0.23, y: 0.025, z: 0.285, color: '#ff9fb8', finish: 'gloss', seg: 8 });
      m.tube([v3(-0.27, -0.05, 0.08), v3(-0.2, -0.09, 0.25), v3(0.0, -0.1, 0.31), v3(0.16, -0.09, 0.3)], 0.05, { color: FUR, finish: 'satin', seg: 20 });
      m.sphere(0.05, { x: 0.16, y: -0.09, z: 0.3, color: FUR, finish: 'satin', seg: 10 });
    },
    ry,
  );
}

const paw = (b: ModelBuilder, x: number, y: number, z: number, k: number, color: string, o: { rx?: number; glow?: boolean } = {}) => {
  const f = o.glow ? ({ finish: 'glow', tag: 'glow' } as const) : ({ finish: 'metal' } as const);
  for (const [px, py, r] of [[0, -0.22, 0.4], [-0.5, 0.18, 0.17], [-0.18, 0.46, 0.18], [0.18, 0.46, 0.18], [0.5, 0.18, 0.17]]) b.sphere(r * k, { x: x + px * k, y: y + py * k, z, sz: 0.4, sy: 0.88, color, seg: 14, ...f });
};

const NIGHT = '#2b1f78';

export const MOON_ITEMS: Record<string, ItemDef> = {
  /* ---------------- 20%: a cradle in a crescent ---------------- */
  mnCradle: item(
    'Moon Cradle',
    'textile',
    [1.72, 1.9, 0.86],
    ['#ffe08a', '#c9b2ff', '#ffb8d2'],
    (b, c) => {
      cloud(b, [[-0.5, 0.13, 0.04, 0.2], [-0.22, 0.17, 0.12, 0.24], [0.12, 0.16, 0.13, 0.25], [0.44, 0.13, 0.06, 0.21], [-0.7, 0.09, -0.02, 0.13], [0.67, 0.09, 0, 0.14], [-0.3, 0.15, -0.18, 0.22], [0.26, 0.15, -0.18, 0.22], [0, 0.12, 0.28, 0.16]]);
      // the moon: a soft glowing edge round a golden body
      b.shape(cradleShape(0.8, 0.4, 0.46), 0.36, { y: 1.0, color: c, top: '#fff6d2', finish: 'satin', bevel: 0.06, curveSeg: 34 });
      for (const z of [-0.242, 0.242]) b.shape(cradleShape(0.755, 0.31, 0.4), 0.012, { y: 1.0, z, color: '#fff3bd', finish: 'glow', tag: 'glow', bevel: 0.01, curveSeg: 34 });
      for (const [a, r, q] of [[-1.35, 0.6, 0.05], [-1.9, 0.63, 0.036], [-0.95, 0.68, 0.04], [-2.4, 0.71, 0.03], [-1.62, 0.7, 0.026]]) b.sphere(q, { x: Math.cos(a) * r, y: 1.0 + Math.sin(a) * r, z: 0.262, sz: 0.25, color: '#f0b95c', finish: 'satin', seg: 12 });
      paw(b, 0.42, 0.47, 0.264, 0.085, '#f0b95c');
      // blankets and cushions in it, and who sleeps there
      b.sphere(0.5, { y: 0.79, sx: 1.02, sy: 0.32, sz: 0.52, color: '#8f7cf0', top: '#b9a8ff', finish: 'fabric', seg: 26 });
      b.sphere(0.17, { x: 0.36, y: 0.93, z: 0, sx: 1.2, sy: 0.6, color: '#ffffff', finish: 'fabric', seg: 16 });
      sleeper(b, [-0.02, 1.08, 0.03], 1.12);
      // a quilt over his back, with stars, that hangs over the edge
      b.sphere(0.32, { x: -0.13, y: 1.075, z: 0.02, sx: 1.12, sy: 0.72, sz: 0.92, theta: [0, PI * 0.5], color: '#ff9ac0', top: '#ffd0e2', finish: 'fabric', seg: 22 });
      b.torus(0.32, 0.03, { x: -0.13, y: 1.075, z: 0.02, rx: PI / 2, sx: 1.12, sy: 0.92, color: '#fff6ee', finish: 'fabric', seg: 30 });
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9;
        b.shape(starShape(0.035, 0.016), 0.006, { x: -0.13 + Math.cos(a) * 0.24, y: 1.21 + Math.sin(i * 2.1) * 0.02, z: 0.02 + Math.sin(a) * 0.17, rx: -PI / 2 + Math.sin(a) * 0.6, ry: Math.cos(a) * 0.6, color: '#fff3c0', finish: 'satin', bevel: 0.004 });
      }
      // his mobile: a hook from the tip of the moon, stars and a little rocket
      b.tube([v3(-0.78, 1.22, 0), v3(-0.72, 1.55, 0), v3(-0.5, 1.78, 0), v3(-0.16, 1.8, 0)], 0.02, { color: GOLD, finish: 'metal', seg: 30 });
      b.sphere(0.036, { x: -0.16, y: 1.8, color: GOLD, finish: 'metal', seg: 12 });
      for (const s of [-1, 1]) b.sphere(0.062, { x: s * 0.72, y: 1.33 - (s < 0 ? 0.03 : 0), color: '#fff9e0', finish: 'glow', tag: 'glow', seg: 14 });
    },
    {
      glow: true,
      light: '#ffe6a8',
      anim: 'spin',
      post: (g) =>
        turning(g, [-0.16, 1.76, 0], [0, 0], (b) => {
          b.torus(0.17, 0.011, { rx: PI / 2, color: GOLD, finish: 'metal', seg: 30 });
          b.cyl(0.004, 0.004, 0.36, { rz: PI / 2, color: GOLD, finish: 'metal', seg: 5 });
          b.cyl(0.004, 0.004, 0.36, { rx: PI / 2, color: GOLD, finish: 'metal', seg: 5 });
          const kinds = ['#ffd35c', '#8fd0ff', '#ff9ac0', '#a8e6b0', '#c9b2ff'];
          kinds.forEach((col, i) => {
            const a = (i / 5) * TAU;
            const len = 0.1 + (i % 2) * 0.07;
            const [x, z] = [Math.cos(a) * 0.17, Math.sin(a) * 0.17];
            b.cyl(0.0035, 0.0035, len, { x, y: -len / 2, z, color: '#ffffff', seg: 4 });
            if (i % 2) b.sphere(0.036, { x, y: -len - 0.03, z, color: col, finish: 'gloss', seg: 12 });
            else b.shape(starShape(0.05, 0.023), 0.016, { x, y: -len - 0.04, z, ry: -a, color: col, finish: 'gloss', bevel: 0.007 });
          });
        }),
    },
  ),

  /* ---------------- 40%: the great dream catcher ---------------- */
  mnCatcher: item(
    'Great Dream Catcher',
    'wood',
    [1.72, 2.46, 0.6],
    ['#3fc4ae', '#8f7cf0', '#ff9a86'],
    (b, c) => {
      // a stand of two trees that grew towards each other
      for (const s of [-1, 1]) {
        b.tube([v3(s * 0.62, 0.03, 0.12), v3(s * 0.74, 0.3, 0.03), v3(s * 0.83, 0.8, 0), v3(s * 0.8, 1.3, 0), v3(s * 0.7, 1.62, 0)], 0.052, { color: '#6d4a86', finish: 'satin', seg: 36 });
        for (const z of [-0.2, 0.22]) b.tube([v3(s * 0.7, 0.24, 0.03), v3(s * 0.66, 0.1, z * 0.6), v3(s * 0.62, 0.03, z)], 0.036, { color: '#6d4a86', finish: 'satin', seg: 14 });
        for (let i = 0; i < 6; i++) b.sphere(0.06, { x: s * (0.83 + (i % 2 ? 0.05 : -0.05)), y: 0.5 + i * 0.17, z: 0.04, rz: s * (i % 2 ? 0.7 : -0.7), sx: 0.55, sz: 0.3, color: i % 3 ? '#4fc49a' : '#9be8b8', finish: 'gloss', seg: 10 });
      }
      b.cyl(0.78, 0.82, 0.05, { y: 0.025, sz: 0.36, color: '#8b6aa6', finish: 'satin', seg: 36 });
      // the hoop, wound with ribbon
      const Y = 1.52;
      const R = 0.74;
      b.torus(R, 0.052, { y: Y, color: '#fff1d2', finish: 'fabric', seg: 60 });
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * TAU;
        b.torus(0.056, 0.017, { x: Math.cos(a) * R, y: Y + Math.sin(a) * R, ry: PI / 2 , rx: -a, color: i % 2 ? c : tint(c, 0.12), finish: 'fabric', seg: 12 });
      }
      // the web, every loop caught on the one before
      const N = 12;
      const ROWS = 4;
      const node = (k: number, i: number) => {
        const r = R - 0.03 - (R - 0.22) * (1 - (1 - k / ROWS) ** 1.3);
        const a = ((i + (k % 2) / 2) / N) * TAU;
        return v3(Math.sin(a) * r, Y + Math.cos(a) * r, 0);
      };
      for (let k = 0; k < ROWS; k++)
        for (let i = 0; i < N; i++) {
          const a = node(k, i);
          for (const d of [node(k + 1, i - (k % 2 ? 0 : 1)), node(k + 1, i + (k % 2 ? 1 : 0))]) b.tube([a, d], 0.0075, { color: '#ffe9b0', finish: 'glow', tag: 'glow', seg: 1 });
          if (k && (i + k) % 2) b.sphere(0.024, { x: a.x, y: a.y, z: 0.006, color: ['#7affd8', '#ffb0a0', '#ffe28a', '#b8c8ff'][(i + k) % 4], finish: 'gloss', seg: 9 });
        }
      // the moon in the middle of it
      b.torus(0.2, 0.016, { y: Y, color: GOLD, finish: 'metal', seg: 34 });
      b.shape(cradleShape(0.15, 0.1, 0.5), 0.035, { y: Y - 0.01, rz: 0.75, color: '#fff3c0', finish: 'glow', tag: 'glow', bevel: 0.014, curveSeg: 20 });
      b.shape(starShape(0.05, 0.022), 0.02, { x: 0.03, y: Y + 0.03, color: '#ffffff', finish: 'glow', tag: 'glow', bevel: 0.008 });
      // flowers on top
      for (const [a, k] of [[0, 1.3], [-0.42, 1], [0.42, 1], [-0.8, 0.75], [0.8, 0.75]] as const) {
        const [x, y] = [Math.sin(a) * R, Y + Math.cos(a) * R];
        for (let i = 0; i < 6; i++) b.sphere(0.036 * k, { x: x + Math.cos((i / 6) * TAU) * 0.055 * k, y: y + Math.sin((i / 6) * TAU) * 0.055 * k, z: 0.07, sz: 0.4, color: '#fff6ea', finish: 'satin', seg: 9 });
        b.sphere(0.032 * k, { x, y, z: 0.085, sz: 0.6, color: '#ffce5a', finish: 'gloss', seg: 10 });
      }
      // and the feathers
      for (let i = 0; i < 7; i++) {
        const a = -0.9 + i * 0.3;
        const [x, y] = [Math.sin(a) * R, Y - Math.cos(a) * R];
        const len = i === 3 ? 0.42 : 0.24 + ((i * 2) % 3) * 0.06;
        b.cyl(0.006, 0.006, 0.1, { x, y: y - 0.08, z: 0.02, color: '#fff1d2', seg: 5 });
        b.sphere(0.03, { x, y: y - 0.13, z: 0.02, color: ['#ffb0a0', '#ffe28a', '#7affd8'][i % 3], finish: 'gloss', seg: 10 });
        b.sphere(0.5, { x, y: y - 0.15 - len / 2, z: 0.02, sx: 0.085, sy: len, sz: 0.024, color: i % 2 ? '#ffffff' : c, top: '#fff6ea', finish: 'satin', seg: 16 });
        b.cyl(0.004, 0.004, len * 0.96, { x, y: y - 0.15 - len / 2, z: 0.034, color: '#fff9ee', seg: 4 });
      }
      // under it, on a cushion, somebody waits for what falls out
      b.sphere(0.24, { y: 0.1, z: 0.12, sy: 0.35, sz: 0.72, color: '#ff9ac0', finish: 'fabric', seg: 20 });
      sleeper(b, [0, 0.24, 0.12], 0.62);
    },
    { glow: true, light: '#a8ffe4' },
  ),

  /* ---------------- 60%: a loom for the northern lights ---------------- */
  mnLoom: item(
    'Loom of the Northern Lights',
    'wood',
    [1.76, 2.1, 0.96],
    [WOOD.honey, '#8b6aa6', '#f4ecdf'],
    (b, c) => {
      const dark = tint(c, -0.14);
      for (const s of [-1, 1]) {
        b.box(0.11, 1.86, 0.11, { x: s * 0.78, y: 0.95, z: -0.18, color: c, top: tint(c, 0.08), r: 0.03, finish: 'satin' });
        b.box(0.13, 0.09, 0.84, { x: s * 0.78, y: 0.05, z: 0.04, color: dark, r: 0.035, finish: 'satin' });
        b.box(0.09, 0.62, 0.09, { x: s * 0.78, y: 0.36, z: 0.32, rx: -0.14, color: c, r: 0.025, finish: 'satin' });
        b.box(0.08, 0.08, 0.56, { x: s * 0.78, y: 0.66, z: 0.06, color: dark, r: 0.03, finish: 'satin' });
        // a moon on every post
        b.sphere(0.075, { x: s * 0.78, y: 1.95, z: -0.18, color: '#fff3c0', finish: 'glow', tag: 'glow', seg: 16 });
        b.torus(0.078, 0.014, { x: s * 0.78, y: 1.95, z: -0.18, rx: PI / 2.4, color: GOLD, finish: 'metal', seg: 22 });
        for (const y of [0.32, 1.7]) b.torus(0.062, 0.016, { x: s * 0.855, y: y, z: -0.18, ry: PI / 2, color: GOLD, finish: 'metal', seg: 18 });
      }
      // the beams: one for the threads, one for the cloth
      b.cyl(0.062, 0.062, 1.62, { y: 1.72, z: -0.18, rz: PI / 2, color: dark, finish: 'satin', seg: 18 });
      b.cyl(0.085, 0.085, 1.5, { y: 0.66, z: 0.3, rz: PI / 2, color: dark, finish: 'satin', seg: 20 });
      b.shape((() => {
        const s = new THREE.Shape();
        s.moveTo(-0.6, 0);
        s.quadraticCurveTo(-0.3, 0.05, 0, 0.25);
        s.quadraticCurveTo(0.3, 0.05, 0.6, 0);
        s.closePath();
        return s;
      })(), 0.05, { y: 1.77, z: -0.18, color: c, finish: 'satin', bevel: 0.02 });
      b.shape(starShape(0.06, 0.027), 0.02, { y: 1.85, z: -0.13, color: '#ffe9a8', finish: 'glow', tag: 'glow', bevel: 0.008 });
      // threads of light, from one end of the rainbow to the other
      const hue = (u: number) => new THREE.Color().setHSL(0.42 + 0.45 * u, 0.85, 0.66);
      const top = (x: number) => v3(x, 1.7, -0.12);
      const low = (x: number) => v3(x, 0.74, 0.29);
      for (let i = 0; i < 30; i++) {
        const u = i / 29;
        const x = -0.6 + 1.2 * u;
        b.tube([top(x), low(x)], 0.0085, { color: hue(u), finish: 'glow', tag: 'glow', seg: 1 });
      }
      // the piece that is done: waves of light, and stars that were woven in
      const on = (x: number, k: number, lift = 0.02) => {
        const p = low(x).lerp(top(x), k);
        return v3(p.x, p.y + lift * 0.5, p.z + lift);
      };
      for (let r = 0; r < 15; r++) {
        const k = 0.02 + r * 0.032;
        const pts = Array.from({ length: 13 }, (_, i) => on(-0.62 + (i / 12) * 1.24, k + 0.012 * Math.sin(i * 1.1 + r * 0.5)));
        b.tube(pts, 0.019, { color: new THREE.Color().setHSL(0.4 + 0.034 * r, 0.72, 0.5 + 0.018 * r), finish: 'fabric', seg: 22 });
      }
      for (const [x, k, r] of [[-0.42, 0.14, 0.055], [0.1, 0.24, 0.07], [0.44, 0.12, 0.05], [-0.16, 0.38, 0.045], [0.34, 0.38, 0.05]]) {
        const p = on(x, k, 0.045);
        b.shape(starShape(r, r * 0.45), 0.012, { x: p.x, y: p.y, z: p.z, rx: -0.4, color: '#fff6c8', finish: 'glow', tag: 'glow', bevel: 0.006 });
      }
      // the shuttle, half way
      b.capsule(0.032, 0.2, { x: 0.18, y: 1.2, z: 0.13, rz: PI / 2, color: GOLD, finish: 'metal' });
      b.tube([v3(0.3, 1.2, 0.13), v3(0.48, 1.17, 0.12), v3(0.62, 1.2, 0.1)], 0.008, { color: '#ffb8e4', finish: 'glow', tag: 'glow', seg: 10 });
      // the cloth rolls off and falls on the floor
      for (let i = 0; i < 10; i++) b.box(1.18, 0.062, 0.05, { y: 0.58 - i * 0.055, z: 0.385 + Math.sin(i * 0.5) * 0.015, color: new THREE.Color().setHSL(0.42 + i * 0.05, 0.62, 0.62), r: 0.015, finish: 'fabric' });
      b.box(1.18, 0.035, 0.17, { y: 0.04, z: 0.44, color: new THREE.Color().setHSL(0.87, 0.62, 0.68), r: 0.016, finish: 'fabric' });
      // a basket of planets to spin yarn from
      b.cyl(0.2, 0.16, 0.18, { x: -0.36, y: 0.1, z: 0.16, color: '#c98f56', finish: 'fabric', seg: 20 });
      b.torus(0.2, 0.02, { x: -0.36, y: 0.19, z: 0.16, rx: PI / 2, color: '#e0aa6c', finish: 'fabric', seg: 24 });
      for (const [x, z, r, col] of [[-0.44, 0.12, 0.085, '#ff9ac0'], [-0.29, 0.14, 0.09, '#8fd0ff'], [-0.38, 0.24, 0.08, '#ffd35c']] as const) {
        b.sphere(r, { x, y: 0.23, z, color: col, finish: 'fabric', seg: 16 });
        for (let q = 0; q < 3; q++) b.torus(r * 0.99, 0.006, { x, y: 0.23, z, rx: q * 0.9, ry: q * 1.3, color: tint(col, 0.12), finish: 'fabric', seg: 20 });
      }
    },
    { glow: true, light: '#a8d8ff' },
  ),

  /* ---------------- 80%: the gate to the night ---------------- */
  mnGate: item(
    'Moon Gate',
    'ceramic',
    [2.2, 2.74, 0.94],
    ['#8a78d8', '#6c8fd8', '#e8dcc8'],
    (b, c) => {
      const light = tint(c, 0.12);
      const deep = tint(c, -0.12);
      // steps, with a runner of stars
      for (const [w, y, d] of [[2.16, 0.05, 0.92], [1.84, 0.15, 0.74], [1.52, 0.25, 0.56]]) {
        b.box(w, 0.1, d, { y, color: deep, top: c, r: 0.025, finish: 'satin' });
        b.capsule(0.013, w - 0.08, { y: y + 0.045, z: d / 2, rz: PI / 2, color: GOLD, finish: 'metal' });
        b.box(0.62, 0.014, 0.12, { y: y + 0.056, z: d / 2 - 0.055, color: NIGHT, r: 0.006, finish: 'fabric' });
      }
      // the ring, stone by stone
      const Y = 1.42;
      const R = 0.98;
      for (let i = 0; i < 22; i++) {
        const a = ((i + 0.5) / 22) * TAU;
        if (Math.sin(a) < -0.93) continue;
        const big = i % 2;
        b.box(0.272, big ? 0.23 : 0.2, big ? 0.36 : 0.31, { x: Math.cos(a) * R, y: Y + Math.sin(a) * R, rz: a - PI / 2, color: big ? light : c, top: big ? tint(c, 0.18) : light, r: 0.04, finish: 'satin' });
      }
      for (const z of [-0.17, 0.17]) {
        b.torus(R - 0.115, 0.024, { y: Y, z, color: GOLD, finish: 'metal', seg: 70 });
        b.torus(R + 0.115, 0.016, { y: Y, z: z * 0.9, color: GOLD, finish: 'metal', seg: 70 });
      }
      // the phases of the moon on the stones
      for (let i = 0; i < 9; i++) {
        const a = PI * (1.06 - (i / 8) * 1.12);
        const [x, y] = [Math.cos(a) * R, Y + Math.sin(a) * R];
        const full = i === 4;
        b.cyl(full ? 0.09 : 0.062, full ? 0.09 : 0.062, 0.02, { x, y, z: 0.19, rx: PI / 2, color: '#2a1f66', finish: 'gloss', seg: 24 });
        const k = 1 - Math.abs(i - 4) / 4;
        b.sphere(full ? 0.078 : 0.052, { x: x + (i < 4 ? 1 : i > 4 ? -1 : 0) * 0.052 * (1 - k) * 0.72, y, z: 0.2, sx: Math.max(0.2, k), sz: 0.25, color: '#fff3c0', finish: 'glow', tag: 'glow', seg: 16 });
      }
      // the night behind it
      b.cyl(R - 0.13, R - 0.13, 0.03, { y: Y, z: -0.02, rx: PI / 2, color: '#1a1056', finish: 'gloss', seg: 60 });
      const r = mulberry32(80);
      for (let i = 0; i < 46; i++) {
        const a = r() * TAU;
        const d = Math.sqrt(r()) * (R - 0.2);
        const q = 0.006 + r() * 0.012;
        b.sphere(q, { x: Math.cos(a) * d, y: Y + Math.sin(a) * d, z: 0.004, color: r() < 0.3 ? '#ffd98a' : '#ffffff', finish: 'glow', tag: 'glow', seg: 6 });
      }
      // hills of cloud at its foot
      cloud(b, [[-0.45, Y - 0.72, 0.03, 0.16], [-0.2, Y - 0.78, 0.06, 0.17], [0.1, Y - 0.8, 0.05, 0.18], [0.38, Y - 0.74, 0.04, 0.16], [0.56, Y - 0.62, 0.02, 0.11], [-0.62, Y - 0.6, 0.02, 0.1]], '#b9a0ff');
      // lanterns on both sides
      for (const s of [-1, 1]) {
        b.cyl(0.03, 0.045, 0.82, { x: s * 0.98, y: 0.46, z: 0.3, color: GOLD, finish: 'metal', seg: 12 });
        b.cyl(0.085, 0.06, 0.05, { x: s * 0.98, y: 0.88, z: 0.3, color: deep, finish: 'satin', seg: 8 });
        b.sphere(0.085, { x: s * 0.98, y: 0.99, z: 0.3, color: '#ffe6a0', finish: 'glow', tag: 'glow', seg: 16 });
        for (let i = 0; i < 6; i++) b.torus(0.092, 0.007, { x: s * 0.98, y: 0.99, z: 0.3, ry: (i / 6) * PI, color: GOLD, finish: 'metal', seg: 20 });
        b.cone(0.1, 0.1, { x: s * 0.98, y: 1.12, z: 0.3, color: deep, top: light, finish: 'satin', seg: 8 });
        b.sphere(0.02, { x: s * 0.98, y: 1.18, z: 0.3, color: GOLD, finish: 'metal', seg: 8 });
      }
      // the key of the keeper, in front of the night
      const ky = Y + 0.03;
      b.torus(0.15, 0.032, { y: ky + 0.33, z: 0.09, color: GOLD, finish: 'metal', seg: 34 });
      b.shape(cradleShape(0.105, 0.07, 0.45), 0.024, { y: ky + 0.33, z: 0.09, color: '#fff3c0', finish: 'glow', tag: 'glow', bevel: 0.01, curveSeg: 18 });
      b.cyl(0.026, 0.026, 0.62, { y: ky - 0.13, z: 0.09, color: GOLD, finish: 'metal', seg: 14 });
      for (const y of [0.14, -0.02, -0.42]) b.torus(0.032, 0.013, { y: ky + y, z: 0.09, rx: PI / 2, color: '#fff0c4', finish: 'metal', seg: 16 });
      for (const [y, w] of [[-0.4, 0.17], [-0.31, 0.12], [-0.22, 0.15]]) b.box(w, 0.055, 0.035, { x: w / 2 + 0.02, y: ky + y, z: 0.09, color: GOLD, r: 0.01, finish: 'metal' });
      // a cat's ears on top: it is his gate, after all
      for (const s of [-1, 1]) {
        b.cone(0.2, 0.36, { x: s * 0.44, y: Y + 1.13, rz: -s * 0.4, sz: 0.7, color: c, top: light, finish: 'satin', seg: 14 });
        b.cone(0.12, 0.23, { x: s * 0.435, y: Y + 1.12, z: 0.075, rz: -s * 0.4, sz: 0.5, color: '#ffb8e0', finish: 'satin', seg: 12 });
      }
    },
    {
      glow: true,
      light: '#c9a4ff',
      anim: 'spin',
      post: (g) =>
        // a slow whirl of light in the night (it turns round the axis that points at you)
        turning(g, [0, 1.42, 0.02], [PI / 2, 0], (b) => {
          for (let arm = 0; arm < 3; arm++)
            for (let i = 0; i < 26; i++) {
              const u = i / 25;
              const a = (arm / 3) * TAU + u * 3.6;
              const d = 0.1 + u * 0.66;
              b.sphere(0.034 * (1 - u * 0.72), { x: Math.cos(a) * d, z: Math.sin(a) * d, sy: 0.3, color: new THREE.Color().setHSL(0.72 + u * 0.18, 0.9, 0.82 - u * 0.14), finish: 'glow', seg: 7 });
            }
        }),
    },
  ),

  /* ---------------- 100%: the full moon, and who sits on it ---------------- */
  mnFullMoon: item(
    'The Full Moon',
    'metal',
    [2.5, 3.2, 1.9],
    ['#ffd35c', '#ffdf9a', '#ffc2d8'],
    (b, c) => {
      const Y = 1.34;
      const R = 0.86;
      cloud(b, [[-0.78, 0.17, 0.1, 0.24], [-0.42, 0.24, 0.26, 0.32], [0.02, 0.26, 0.34, 0.34], [0.46, 0.24, 0.24, 0.31], [0.82, 0.16, 0.08, 0.23], [-0.5, 0.22, -0.3, 0.3], [0.08, 0.24, -0.38, 0.32], [0.56, 0.21, -0.28, 0.28], [-1.02, 0.1, -0.02, 0.15], [1.04, 0.1, -0.04, 0.15]], '#dcd2ff');
      b.sphere(R, { y: Y, color: c, top: '#fff8dc', finish: 'satin', seg: 52 });
      const spot = (yaw: number, pitch: number, r: number, off = 0.0) => {
        const n = v3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
        const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), n));
        const at = n.clone().multiplyScalar(R + off);
        b.sphere(r, { x: at.x, y: Y + at.y, z: at.z, rx: e.x, ry: e.y, rz: e.z, sz: 0.12, color: '#f2b24a', finish: 'satin', seg: 18 });
        b.torus(r * 1.02, r * 0.13, { x: at.x, y: Y + at.y, z: at.z, rx: e.x, ry: e.y, rz: e.z, color: '#fff3c8', finish: 'satin', seg: 24 });
      };
      for (const [y, p, r] of [[-0.75, 0.35, 0.12], [0.85, -0.25, 0.15], [-0.35, -0.6, 0.1], [0.45, 0.6, 0.075], [1.3, 0.3, 0.09], [-1.25, -0.2, 0.13], [0.2, -0.85, 0.07], [2.3, 0.2, 0.16], [-2.2, 0.35, 0.13], [3.1, -0.3, 0.12], [-0.95, 0.75, 0.05], [0.75, 0.2, 0.05]]) spot(y, p, r);
      // the big paw of the dreamer, in light
      const P = (x: number, y: number, r: number) => b.sphere(r, { x, y: Y + y, z: Math.sqrt(Math.max(0, R * R - x * x - y * y)) - r * 0.02, sz: 0.2, sy: 0.9, color: '#fffbe6', finish: 'glow', tag: 'glow', seg: 18 });
      P(0.02, -0.13, 0.15);
      P(-0.18, 0.05, 0.068);
      P(-0.065, 0.15, 0.073);
      P(0.1, 0.15, 0.073);
      P(0.22, 0.05, 0.068);
      // Dudley on top, looking up, with the crown of a legend
      b.within(1.0, [0, Y + R - 0.06, 0.02], (m) => {
        m.sphere(0.2, { y: 0.19, sx: 0.98, sy: 1.12, color: FUR, finish: 'satin', seg: 22 });
        m.sphere(0.2, { y: 0.49, z: 0.05, sx: 1.12, sy: 0.96, color: FUR, finish: 'satin', seg: 24 });
        for (const s of [-1, 1]) {
          m.cone(0.07, 0.15, { x: s * 0.125, y: 0.69, z: 0.02, rz: -s * 0.22, color: FUR, finish: 'satin', seg: 12 });
          m.cone(0.04, 0.095, { x: s * 0.122, y: 0.68, z: 0.05, rz: -s * 0.22, color: '#8a5a72', seg: 10 });
          m.sphere(0.056, { x: s * 0.085, y: 0.51, z: 0.215, sz: 0.5, color: '#ffce4a', finish: 'gloss', seg: 18 });
          m.sphere(0.037, { x: s * 0.085, y: 0.512, z: 0.234, sz: 0.4, color: '#120c20', finish: 'gloss', seg: 14 });
          m.sphere(0.014, { x: s * 0.085 + 0.014, y: 0.53, z: 0.247, color: '#ffffff', finish: 'gloss', seg: 8 });
          m.capsule(0.046, 0.15, { x: s * 0.075, y: 0.1, z: 0.15, rx: -0.2, color: FUR, finish: 'satin' });
          m.sphere(0.056, { x: s * 0.078, y: 0.025, z: 0.185, sy: 0.7, color: FUR, finish: 'satin', seg: 12 });
        }
        m.sphere(0.016, { y: 0.455, z: 0.245, sx: 1.3, color: '#ff9fb8', finish: 'gloss', seg: 8 });
        m.tube([v3(0.12, 0.08, -0.14), v3(0.3, 0.05, -0.1), v3(0.38, 0.2, -0.02), v3(0.32, 0.36, 0)], 0.036, { color: FUR, finish: 'satin', seg: 22 });
        // a cape of night sky
        m.sphere(0.27, { y: 0.17, z: -0.035, sy: 1.18, phi: [PI * 0.86, PI * 1.28], theta: [0.35, 1.45], color: '#3a2aa8', top: '#7a4fe0', finish: 'fabric', seg: 26 });
        m.torus(0.13, 0.026, { y: 0.35, z: 0.02, rx: PI / 2 - 0.1, color: '#fff6ee', finish: 'fabric', seg: 22 });
        m.sphere(0.034, { y: 0.325, z: 0.155, color: '#fff3c0', finish: 'glow', tag: 'glow', seg: 12 });
        m.cyl(0.092, 0.084, 0.06, { y: 0.71, z: 0.02, color: GOLD, finish: 'metal', seg: 22, open: true });
        m.sphere(0.075, { y: 0.71, z: 0.02, color: '#7a4fe0', finish: 'fabric', seg: 16 });
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * TAU + PI / 2;
          m.cone(0.021, 0.075, { x: Math.cos(a) * 0.088, y: 0.765, z: 0.02 + Math.sin(a) * 0.088, color: GOLD, finish: 'metal', seg: 8 });
          m.sphere(0.015, { x: Math.cos(a) * 0.09, y: 0.81, z: 0.02 + Math.sin(a) * 0.09, color: ['#ff7ac8', '#7ad8ff', '#fff3c0'][i % 3], finish: 'gloss', seg: 8 });
        }
      });
      // the sign on its foot
      b.box(0.62, 0.2, 0.05, { y: 0.32, z: 0.71, rx: -0.12, color: '#4a1a72', r: 0.05, finish: 'gloss' });
      b.box(0.67, 0.25, 0.03, { y: 0.32, z: 0.695, rx: -0.12, color: GOLD, r: 0.06, finish: 'metal' });
      // "100%" in light, without a font: strokes and rings
      const ink = { color: '#ffe9a0', finish: 'glow', tag: 'glow' } as const;
      const face = 0.752;
      b.capsule(0.012, 0.09, { x: -0.23, y: 0.32, z: face, ...ink });
      for (const x of [-0.13, 0.0]) b.torus(0.043, 0.012, { x, y: 0.32, z: face, sy: 1.25, seg: 20, ...ink });
      for (const [x, y] of [[0.12, 0.355], [0.215, 0.287]]) b.torus(0.022, 0.0095, { x, y, z: face, seg: 14, ...ink });
      b.capsule(0.0095, 0.105, { x: 0.168, y: 0.32, z: face, rz: -0.62, ...ink });
    },
    {
      glow: true,
      light: '#ffe08a',
      anim: 'spin',
      post: (g) => {
        // two rings that turn round it, with stars and worlds on them
        turning(g, [0, 1.34, 0], [0.3, 0.22], (b) => {
          b.torus(1.08, 0.016, { rx: PI / 2, color: GOLD, finish: 'metal', seg: 90 });
          for (let i = 0; i < 9; i++) {
            const a = (i / 9) * TAU;
            const [x, z] = [Math.cos(a) * 1.08, Math.sin(a) * 1.08];
            if (i % 3 === 0) {
              const col = ['#ff8f6a', '#7ad0ff', '#c79bff'][i / 3];
              b.sphere(0.092, { x, z, color: col, top: tint(col, 0.16), finish: 'gloss', seg: 20 });
              if (i === 3) b.torus(0.135, 0.018, { x, z, rx: PI / 2 - 0.4, sy: 1, color: '#ffe9b0', finish: 'satin', seg: 26 });
            } else b.shape(starShape(0.075, 0.034), 0.024, { x, z, ry: -a + PI / 2, color: '#fff3b8', finish: 'glow', bevel: 0.01 });
          }
        });
      },
    },
  ),
};

Object.assign(ITEMS, MOON_ITEMS);
