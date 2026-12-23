/**
 * The six bosses of Dream Wars as cuddly toys: round, soft, with seams, button
 * eyes and a label. Beat a boss and there is a chance that his plush falls out.
 */
import * as THREE from 'three';
import { heartShape, starShape, type ModelBuilder } from '../three/builder';
import { mulberry32 } from '../core/util';
import type { ItemDef } from '../games/dreamrooms/itemTypes';
import { ITEMS } from '../games/dreamrooms/items';
import { tint } from '../games/dreamrooms/items/kit';
import { PI, item } from '../games/dreamrooms/items/outkit';

type B = ModelBuilder;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TAU = PI * 2;
const soft = 'fabric' as const;
const GOLD = '#f0b93c';
const INK = '#2b2140';

/** a line of stitches along a path */
function seam(b: B, pts: THREE.Vector3[], n: number, color: string, r = 0.0045) {
  const c = new THREE.CatmullRomCurve3(pts);
  for (let i = 0; i < n; i++) {
    const p = c.getPointAt((i + 0.18) / n);
    const q = c.getPointAt((i + 0.72) / n);
    b.tube([p, p.clone().lerp(q, 0.5), q], r, { color, finish: 'satin', seg: 2 });
  }
}
/** an eye that was a button of a coat before */
function button(b: B, x: number, y: number, z: number, r: number, color: string, ry = 0) {
  b.within(1, [x, y, z], (k) => {
    k.cyl(r, r * 1.02, 0.016, { rx: PI / 2, color, finish: 'gloss', seg: 20 });
    k.torus(r * 0.82, r * 0.17, { z: 0.008, color: tint(color, 0.08), finish: 'gloss', seg: 22 });
    for (const [i, j] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ])
      k.sphere(r * 0.13, { x: i * r * 0.26, y: j * r * 0.26, z: 0.0085, sz: 0.4, color: INK, seg: 6 });
    k.tube([v3(-r * 0.26, -r * 0.26, 0.01), v3(0, 0, 0.014), v3(r * 0.26, r * 0.26, 0.01)], r * 0.07, { color: '#ffffff', seg: 5 });
    k.tube([v3(r * 0.26, -r * 0.26, 0.01), v3(0, 0, 0.014), v3(-r * 0.26, r * 0.26, 0.01)], r * 0.07, { color: '#ffffff', seg: 5 });
  }, ry);
}
function blush(b: B, y: number, z: number, gap: number, r = 0.026, color = '#ff9fb8') {
  for (const s of [-1, 1]) b.sphere(r, { x: s * gap, y, z, sz: 0.3, sy: 0.72, color, finish: soft, seg: 10 });
}
/** the label every real one has */
function label(b: B, x: number, y: number, z: number) {
  b.box(0.012, 0.05, 0.036, { x, y, z, color: '#ffffff', r: 0.004, finish: 'satin' });
  b.shape(heartShape(0.022), 0.003, { x: x + Math.sign(x) * 0.007, y, z, ry: PI / 2, color: '#ff5f8f', finish: 'satin', bevel: 0.001 });
}
const feet = (b: B, x: number, y: number, z: number, r: number, color: string) => {
  for (const s of [-1, 1]) {
    b.sphere(r, { x: s * x, y, z, sz: 1.25, sy: 0.85, color, finish: soft, seg: 14 });
    b.sphere(r * 0.55, { x: s * x, y, z: z + r * 0.94, sz: 0.3, color: tint(color, 0.14), finish: soft, seg: 12 });
  }
};

export const PLUSH_ITEMS: Record<string, ItemDef> = {
  plVacuum: item('Vacuumizer Plush', 'soft', [0.62, 0.62, 0.5], ['#54d3cd'], (b, c) => {
    b.sphere(0.215, { y: 0.24, sy: 0.96, color: c, finish: soft, seg: 26 });
    b.sphere(0.218, { y: 0.24, sy: 0.96, color: '#3c4aa0', finish: soft, seg: 26, theta: [0.95, 0.62] });
    b.torus(0.176, 0.022, { y: 0.362, rx: PI / 2, color: GOLD, finish: 'satin', seg: 30 });
    // the tank with dust in it: fluff under a soft bubble
    const r = mulberry32(6);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4;
      b.sphere(0.052, { x: Math.cos(a) * 0.085, y: 0.43 + r() * 0.07, z: Math.sin(a) * 0.085, color: i % 4 ? '#e9e2ff' : '#ffb9d4', finish: soft, seg: 9 });
    }
    b.sphere(0.055, { y: 0.505, color: '#ffffff', finish: soft, seg: 10 });
    b.sphere(0.03, { y: 0.565, color: '#ff6f9f', finish: soft, seg: 12 });
    // big round mouth, not frightening at all any more
    b.torus(0.088, 0.03, { y: 0.19, z: 0.2, rx: -0.14, color: GOLD, finish: soft, seg: 26 });
    b.sphere(0.084, { y: 0.19, z: 0.192, sz: 0.3, rx: -0.14, color: INK, finish: soft, seg: 20 });
    b.sphere(0.05, { y: 0.16, z: 0.214, sz: 0.26, sy: 0.7, color: '#ff7f9f', finish: soft, seg: 14 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.52;
      b.cone(0.017, 0.034, { x: Math.cos(a) * 0.064, y: 0.19 + Math.sin(a) * 0.064, z: 0.217, rz: a + PI / 2, color: '#ffffff', finish: soft, seg: 8 });
    }
    for (const s of [-1, 1]) {
      b.sphere(0.05, { x: s * 0.078, y: 0.325, z: 0.17, sz: 0.45, color: '#ffffff', finish: soft, seg: 16 });
      button(b, s * 0.074, 0.325, 0.196, 0.026, '#ff4f6f', s * 0.2);
      // hoses for arms, brushes for hands
      const at = (k: number) => v3(s * (0.2 + k * 0.085), 0.24 - Math.sin(k * PI) * 0.05 - k * 0.075, 0.04 + k * 0.07);
      b.tube([at(0), at(0.5), at(1)], 0.034, { color: '#9a7fe8', finish: soft, seg: 12 });
      for (let i = 1; i < 5; i++) {
        const p = at(i / 5);
        b.torus(0.034, 0.0095, { x: p.x, y: p.y, z: p.z, ry: PI / 2 - s * 0.3, rx: 0.4, color: '#c9b7ff', finish: soft, seg: 14 });
      }
      b.box(0.1, 0.052, 0.07, { x: s * 0.29, y: 0.145, z: 0.12, color: '#3fbdb8', r: 0.018, finish: soft });
      for (let i = -2; i <= 2; i++) b.capsule(0.0075, 0.022, { x: s * 0.29 + i * 0.019, y: 0.11, z: 0.14, color: '#ffffff', finish: soft });
      // the wheels
      b.cyl(0.062, 0.062, 0.05, { x: s * 0.13, y: 0.062, z: 0.03, rz: PI / 2, color: '#4a3f7a', finish: soft, seg: 20 });
      b.cyl(0.03, 0.03, 0.056, { x: s * 0.13, y: 0.062, z: 0.03, rz: PI / 2, color: '#ff9fc0', finish: soft, seg: 16 });
    }
    seam(b, Array.from({ length: 13 }, (_, i) => v3(Math.sin(-1.3 + (i / 12) * 2.6) * 0.219, 0.292, Math.cos(-1.3 + (i / 12) * 2.6) * 0.219)), 18, '#ffffff');
    label(b, -0.205, 0.17, -0.09);
  }),

  plCucumber: item('Commander Plush', 'soft', [0.48, 0.72, 0.42], ['#8fdc5a'], (b, c) => {
    b.capsule(0.15, 0.24, { y: 0.31, color: c, finish: soft });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2;
      b.capsule(0.0125, 0.24, { x: Math.sin(a) * 0.144, y: 0.34, z: Math.cos(a) * 0.144, color: tint(c, 0.1), finish: soft });
    }
    const r = mulberry32(12);
    for (let i = 0; i < 26; i++) {
      const a = r() * TAU;
      b.sphere(0.0085, { x: Math.sin(a) * 0.152, y: 0.3 + r() * 0.2, z: Math.cos(a) * 0.152, color: '#d8ff9e', finish: soft, seg: 6 });
    }
    // his uniform
    b.lathe(
      [
        [0.105, 0.055],
        [0.158, 0.1],
        [0.168, 0.17],
        [0.161, 0.245],
        [0.15, 0.25],
      ],
      { color: '#3d5fd8', finish: soft, seg: 30 },
    );
    b.torus(0.163, 0.013, { y: 0.247, rx: PI / 2, color: GOLD, finish: soft, seg: 30 });
    b.torus(0.169, 0.016, { y: 0.135, rx: PI / 2, color: '#a9552f', finish: soft, seg: 30 });
    b.box(0.052, 0.042, 0.016, { y: 0.135, z: 0.18, color: GOLD, r: 0.008, finish: 'satin' });
    b.tube([v3(-0.12, 0.248, 0.115), v3(-0.02, 0.205, 0.172), v3(0.1, 0.155, 0.145)], 0.017, { color: '#ff5f6f', finish: soft, seg: 12 });
    for (const [x, col] of [
      [0.05, '#ffe07a'],
      [0.09, '#ffffff'],
    ] as const)
      b.shape(starShape(0.021, 0.0095), 0.008, { x, y: 0.215, z: 0.146 - x * 0.25, color: col, finish: 'satin', bevel: 0.002 });
    for (const s of [-1, 1]) {
      b.sphere(0.05, { x: s * 0.16, y: 0.24, z: 0, sy: 0.42, color: GOLD, finish: soft, seg: 14 });
      b.sphere(0.047, { x: s * 0.058, y: 0.385, z: 0.13, sz: 0.4, color: '#ffffff', finish: soft, seg: 16 });
      button(b, s * 0.054, 0.383, 0.153, 0.024, '#ff9a2c', s * 0.2);
      // a moustache of wool
      b.tube([v3(0, 0.312, 0.162), v3(s * 0.045, 0.298, 0.163), v3(s * 0.085, 0.307, 0.143), v3(s * 0.105, 0.336, 0.127)], 0.0175, { color: '#2f8a3f', finish: soft, seg: 14 });
      b.sphere(0.019, { x: s * 0.105, y: 0.342, z: 0.126, color: '#2f8a3f', finish: soft, seg: 10 });
      b.capsule(0.014, 0.05, { x: s * 0.058, y: 0.45, z: 0.134, rz: PI / 2 + s * 0.35, color: '#2f8a3f', finish: soft });
      b.capsule(0.036, 0.07, { x: s * 0.188, y: 0.18, z: 0.03, rz: s * 0.5, color: '#3d5fd8', finish: soft });
      b.sphere(0.038, { x: s * 0.218, y: 0.125, z: 0.04, color: '#ffffff', finish: soft, seg: 12 });
    }
    b.torus(0.048, 0.008, { x: 0.058, y: 0.385, z: 0.143, ry: 0.2, color: GOLD, finish: 'satin', seg: 22 });
    feet(b, 0.075, 0.045, 0.03, 0.05, '#4a3f9a');
    // the cap
    b.lathe(
      [
        [0.142, 0.475],
        [0.146, 0.52],
        [0.19, 0.578],
        [0.165, 0.604],
        [0.001, 0.612],
      ],
      { color: '#3d5fd8', finish: soft, seg: 32, rz: -0.06 },
    );
    b.torus(0.146, 0.012, { y: 0.52, rx: PI / 2, ry: 0.06, color: GOLD, finish: soft, seg: 28 });
    b.torus(0.144, 0.021, { y: 0.496, rx: PI / 2, color: '#ff5f6f', finish: soft, seg: 28 });
    b.sphere(0.12, { y: 0.483, z: 0.105, sy: 0.12, sz: 0.62, rx: 0.14, color: '#2b3a8a', finish: soft, seg: 20 });
    b.shape(starShape(0.036, 0.0165), 0.012, { y: 0.522, z: 0.148, color: '#ffe07a', finish: 'satin', bevel: 0.004 });
    seam(b, [v3(0, 0.255, 0.151), v3(0.004, 0.275, 0.153), v3(0, 0.29, 0.151)], 3, '#4f9a35');
    label(b, -0.17, 0.1, -0.06);
  }),

  plMoon: item('Grumpy Moon Plush', 'soft', [0.56, 0.66, 0.44], ['#ffd873'], (b, c) => {
    b.sphere(0.215, { y: 0.225, sz: 0.82, color: c, top: tint(c, 0.05), finish: soft, seg: 30 });
    // craters are patches with a stitched edge
    for (const [a, y, r] of [
      [-0.95, 0.13, 0.034],
      [0.98, 0.15, 0.03],
      [0.8, 0.33, 0.024],
      [-2.3, 0.28, 0.04],
      [2.5, 0.17, 0.036],
      [-1.25, 0.28, 0.022],
    ]) {
      const q = Math.sqrt(1 - ((y - 0.225) / 0.215) ** 2) * 0.213;
      b.torus(r, 0.0085, { x: Math.sin(a) * q, y, z: Math.cos(a) * q * 0.82, ry: a, color: '#eab14a', finish: soft, seg: 18 });
      b.sphere(r, { x: Math.sin(a) * q * 0.985, y, z: Math.cos(a) * q * 0.81, ry: a, sz: 0.18, color: '#f7c65c', finish: soft, seg: 14 });
    }
    b.sphere(0.047, { y: 0.215, z: 0.186, color: '#ffc35a', finish: soft, seg: 16 });
    for (const s of [-1, 1]) {
      b.sphere(0.047, { x: s * 0.077, y: 0.268, z: 0.147, sz: 0.4, sy: 0.9, color: '#ffffff', finish: soft, seg: 16 });
      button(b, s * 0.072, 0.262, 0.168, 0.023, '#7a5cf0', s * 0.28);
      // he still pretends to be angry
      b.sphere(0.052, { x: s * 0.08, y: 0.293, z: 0.15, sy: 0.42, sz: 0.55, rz: s * 0.42, color: '#f2b548', finish: soft, seg: 14 });
      b.capsule(0.0145, 0.062, { x: s * 0.08, y: 0.32, z: 0.157, rz: PI / 2 + s * 0.44, color: '#a8642a', finish: soft });
      b.sphere(0.036, { x: s * 0.225, y: 0.16, z: 0.05, sx: 1.35, rz: s * 0.6, color: '#ffffff', finish: soft, seg: 12 });
    }
    b.tube([v3(-0.05, 0.128, 0.165), v3(0, 0.148, 0.177), v3(0.05, 0.128, 0.165)], 0.0085, { color: '#a8442a', finish: soft, seg: 12 });
    b.box(0.021, 0.021, 0.008, { x: 0.018, y: 0.134, z: 0.176, color: '#ffffff', r: 0.004, finish: 'satin' });
    blush(b, 0.195, 0.158, 0.115, 0.03);
    // his night cap, with a pompom that hangs down
    b.lathe(
      [
        [0.158, 0.35],
        [0.142, 0.4],
        [0.1, 0.46],
        [0.05, 0.505],
        [0.001, 0.52],
      ],
      { color: '#7a63e6', finish: soft, seg: 30 },
    );
    b.tube([v3(0, 0.49, 0), v3(0.07, 0.53, 0.01), v3(0.15, 0.5, 0.03), v3(0.195, 0.42, 0.05)], 0.04, { color: '#7a63e6', finish: soft, seg: 18 });
    b.sphere(0.047, { x: 0.205, y: 0.385, z: 0.055, color: '#ffffff', finish: soft, seg: 16 });
    for (let i = 0; i < 18; i++) b.sphere(0.034, { x: Math.cos((i / 18) * TAU) * 0.155, y: 0.352, z: Math.sin((i / 18) * TAU) * 0.142, color: '#ffffff', finish: soft, seg: 9 });
    for (const [x, y, z] of [
      [-0.07, 0.425, 0.108],
      [0.05, 0.445, 0.098],
      [-0.005, 0.4, 0.142],
    ])
      b.shape(starShape(0.021, 0.0095), 0.006, { x, y, z, rx: -0.75, color: '#ffe48a', finish: 'satin', bevel: 0.002 });
    feet(b, 0.08, 0.035, 0.08, 0.042, '#ffcb60');
    label(b, -0.2, 0.12, -0.05);
  }),

  plWoof: item('Captain Woof Plush', 'soft', [0.56, 0.7, 0.46], ['#e9a767'], (b, c) => {
    b.sphere(0.145, { y: 0.15, sy: 1.02, color: '#4a62d6', finish: soft, seg: 24 });
    b.sphere(0.105, { y: 0.15, z: 0.058, sy: 1.02, color: '#fff3e2', finish: soft, seg: 18 });
    for (let i = 0; i < 3; i++) b.sphere(0.013, { y: 0.2 - i * 0.046, z: 0.161 - Math.abs(i - 1) * 0.004, sz: 0.5, color: GOLD, finish: 'satin', seg: 10 });
    b.torus(0.11, 0.024, { y: 0.257, rx: PI / 2, color: '#ff5f6f', finish: soft, seg: 24 });
    b.shape(heartShape(0.04), 0.012, { y: 0.235, z: 0.125, color: GOLD, finish: 'satin', bevel: 0.004 });
    b.sphere(0.165, { y: 0.4, sy: 0.92, sz: 0.88, color: c, finish: soft, seg: 26 });
    b.sphere(0.055, { y: 0.47, z: 0.115, sy: 1.25, sz: 0.55, color: '#fff3e2', finish: soft, seg: 14 });
    for (const s of [-1, 1]) {
      b.sphere(0.078, { x: s * 0.052, y: 0.342, z: 0.115, sy: 0.82, color: '#fff3e2', finish: soft, seg: 18 });
      b.sphere(0.04, { x: s * 0.066, y: 0.428, z: 0.123, sz: 0.4, color: '#ffffff', finish: soft, seg: 16 });
      // ears that flap
      b.sphere(0.075, { x: s * 0.168, y: 0.36, z: 0.012, sx: 0.42, sy: 1.42, rz: s * 0.22, color: '#a8642f', finish: soft, seg: 16 });
      b.capsule(0.0125, 0.04, { x: s * 0.066, y: 0.483, z: 0.128, rz: PI / 2 - s * 0.35, color: '#a8642f', finish: soft });
      b.capsule(0.04, 0.085, { x: s * 0.158, y: 0.165, z: 0.045, rz: s * 0.62, rx: -0.3, color: '#4a62d6', finish: soft });
      b.sphere(0.044, { x: s * 0.205, y: 0.105, z: 0.07, color: c, finish: soft, seg: 14 });
      for (let i = 0; i < 3; i++) b.sphere(0.0065, { x: s * (0.055 + i * 0.024), y: 0.332 - (i % 2) * 0.017, z: 0.188 - i * 0.007, color: '#a8642f', seg: 6 });
    }
    button(b, -0.062, 0.426, 0.144, 0.021, '#ff9a2c', -0.2);
    // the other eye has a patch
    b.sphere(0.046, { x: 0.067, y: 0.43, z: 0.127, sz: 0.4, color: INK, finish: soft, seg: 18 });
    b.tube([v3(-0.13, 0.5, 0.075), v3(0.0, 0.488, 0.15), v3(0.067, 0.45, 0.147), v3(0.155, 0.39, 0.06)], 0.0068, { color: INK, finish: soft, seg: 16 });
    b.shape(heartShape(0.028), 0.005, { x: 0.068, y: 0.428, z: 0.146, ry: 0.25, color: '#ff8fae', finish: 'satin', bevel: 0.002 });
    b.sphere(0.034, { y: 0.375, z: 0.183, sx: 1.3, sy: 0.85, color: INK, finish: 'gloss', seg: 16 });
    b.sphere(0.034, { y: 0.29, z: 0.145, sy: 1.2, sz: 0.42, color: '#ff7f9f', finish: soft, seg: 14 });
    seam(b, [v3(0, 0.355, 0.193), v3(0, 0.335, 0.187), v3(0, 0.315, 0.175)], 3, '#a8642f');
    feet(b, 0.085, 0.042, 0.06, 0.055, c);
    b.tube([v3(0, 0.1, -0.13), v3(0.03, 0.16, -0.19), v3(0.02, 0.23, -0.2)], 0.025, { color: c, finish: soft, seg: 12 });
    // a pirate hat of felt
    const hat = new THREE.Shape();
    hat.moveTo(-0.205, 0);
    hat.quadraticCurveTo(-0.17, 0.085, -0.075, 0.135);
    hat.quadraticCurveTo(0, 0.17, 0.075, 0.135);
    hat.quadraticCurveTo(0.17, 0.085, 0.205, 0);
    hat.quadraticCurveTo(0, 0.062, -0.205, 0);
    for (const z of [0.052, -0.078]) b.shape(hat, 0.026, { y: 0.51, z, color: '#3f57cf', finish: soft, bevel: 0.01, curveSeg: 14 });
    b.sphere(0.13, { y: 0.53, sy: 0.6, sz: 0.62, color: '#3f57cf', finish: soft, seg: 20 });
    b.tube([v3(-0.2, 0.518, 0.092), v3(-0.075, 0.645, 0.094), v3(0.075, 0.645, 0.094), v3(0.2, 0.518, 0.092)], 0.0085, { color: GOLD, finish: soft, seg: 24 });
    b.sphere(0.028, { y: 0.592, z: 0.092, sz: 0.4, color: '#ffffff', finish: soft, seg: 14 });
    for (const s of [-1, 1]) {
      b.sphere(0.0072, { x: s * 0.01, y: 0.594, z: 0.103, color: INK, seg: 7 });
      b.capsule(0.0085, 0.062, { y: 0.562, z: 0.09, rz: s * 1.05, color: '#ffffff', finish: soft });
    }
    label(b, -0.15, 0.1, -0.06);
  }),

  plKraken: item('Knit Kraken Plush', 'soft', [0.68, 0.6, 0.6], ['#b57af0'], (b, c) => {
    // a ball of wool, wound by hand
    b.sphere(0.175, { y: 0.345, sy: 1.02, color: tint(c, -0.05), finish: soft, seg: 24 });
    for (let k = 0; k < 9; k++) {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(k * 0.72 + 0.3, k * 1.13, k * 0.4));
      b.tube(
        Array.from({ length: 18 }, (_, i) => {
          const p = v3(Math.cos((i / 18) * TAU), Math.sin((i / 18) * TAU), 0.24 * Math.sin(k * 2.1)).normalize().multiplyScalar(0.177).applyQuaternion(q);
          // his face stays free
          if (p.z > 0.08 && p.y > -0.12 && p.y < 0.075) p.multiplyScalar(0.94);
          return p.add(v3(0, 0.345, 0));
        }),
        0.0118,
        { color: k % 3 ? tint(c, 0.04 + (k % 2) * 0.05) : tint(c, -0.02), finish: soft, seg: 34, closed: true },
      );
    }
    for (const s of [-1, 1]) {
      b.torus(0.036, 0.013, { x: s * 0.125, y: 0.505, z: 0, rz: -s * 0.5, color: c, finish: soft, seg: 18, arc: PI });
      b.sphere(0.055, { x: s * 0.07, y: 0.325, z: 0.142, sz: 0.42, color: '#ffffff', finish: soft, seg: 18 });
      b.torus(0.055, 0.0095, { x: s * 0.07, y: 0.325, z: 0.146, ry: s * 0.22, color: '#ff8fbf', finish: soft, seg: 22 });
      button(b, s * 0.066, 0.325, 0.172, 0.028, '#2fd0b0', s * 0.2);
    }
    b.tube([v3(-0.03, 0.262, 0.166), v3(-0.012, 0.252, 0.17), v3(0, 0.262, 0.171), v3(0.012, 0.252, 0.17), v3(0.03, 0.262, 0.166)], 0.0062, { color: '#6a3aa8', finish: soft, seg: 16 });
    blush(b, 0.275, 0.148, 0.118, 0.026, '#ff8fbf');
    // patches
    for (const [x, y, z, ry, rx, col] of [
      [-0.085, 0.445, 0.118, -0.5, -0.6, '#ff9fb0'],
      [0.105, 0.42, 0.11, 0.65, -0.45, '#5fe0d0'],
    ] as const) {
      b.box(0.062, 0.062, 0.008, { x, y, z, ry, rx, rz: 0.2, color: col, r: 0.004, finish: soft });
    }
    // eight arms, each with a curl at the end
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + TAU / 16;
      const d = (r: number, y: number, t = 0) => v3(Math.sin(a + t) * r, y, Math.cos(a + t) * r * 0.88);
      b.tube([d(0.09, 0.22), d(0.15, 0.13), d(0.21, 0.052), d(0.28, 0.04, 0.12), d(0.315, 0.085, 0.24), d(0.27, 0.125, 0.3), d(0.245, 0.09, 0.26)], 0.031, { color: i % 2 ? c : tint(c, 0.06), finish: soft, seg: 24 });
      for (let k = 0; k < 3; k++) {
        const p = d(0.155 + k * 0.045, 0.118 - k * 0.032);
        b.sphere(0.0125, { x: p.x * 1.1, y: p.y + 0.024, z: p.z * 1.1, sy: 0.6, color: '#ffb7d8', finish: soft, seg: 8 });
      }
    }
    // a knitted crown
    b.torus(0.088, 0.016, { y: 0.512, rx: PI / 2, color: GOLD, finish: soft, seg: 26 });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      b.cone(0.025, 0.062, { x: Math.sin(a) * 0.088, y: 0.545, z: Math.cos(a) * 0.088, color: GOLD, finish: soft, seg: 10 });
      b.sphere(0.0135, { x: Math.sin(a) * 0.088, y: 0.58, z: Math.cos(a) * 0.088, color: i % 2 ? '#8ff0ff' : '#ff8fbf', finish: soft, seg: 9 });
    }
    label(b, -0.17, 0.27, -0.06);
  }),

  plDuck: item('Admiral Quack Plush', 'soft', [0.6, 0.66, 0.54], ['#ffd23f'], (b, c) => {
    // he sits in his tub
    b.lathe(
      [
        [0.001, 0.045],
        [0.14, 0.045],
        [0.21, 0.09],
        [0.238, 0.19],
        [0.225, 0.2],
        [0.19, 0.15],
        [0.001, 0.14],
      ],
      { sz: 0.88, color: '#f3f5ff', finish: soft, seg: 36 },
    );
    b.torus(0.236, 0.021, { y: 0.196, rx: PI / 2, sy: 0.88, color: '#ffffff', finish: soft, seg: 34 });
    b.lathe(
      [
        [0.218, 0.105],
        [0.2335, 0.15],
        [0.23, 0.151],
      ],
      { sz: 0.885, color: '#3d5fd8', finish: soft, seg: 36 },
    );
    for (const s of [-1, 1]) for (const z of [-0.09, 0.1]) b.sphere(0.036, { x: s * 0.125, y: 0.03, z, sy: 0.85, color: GOLD, finish: soft, seg: 12 });
    b.shape(heartShape(0.045), 0.012, { y: 0.128, z: 0.203, rx: -0.3, color: GOLD, finish: 'satin', bevel: 0.004 });
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU;
      b.sphere(0.034 + (i % 3) * 0.006, { x: Math.cos(a) * 0.185, y: 0.2 + (i % 2) * 0.012, z: Math.sin(a) * 0.16, color: '#ffffff', finish: soft, seg: 10 });
    }
    b.sphere(0.135, { y: 0.235, color: c, finish: soft, seg: 22 });
    b.torus(0.095, 0.021, { y: 0.312, rx: PI / 2, color: '#3d5fd8', finish: soft, seg: 24 });
    b.sphere(0.138, { y: 0.41, color: c, finish: soft, seg: 26 });
    for (const s of [-1, 1]) {
      b.sphere(0.07, { x: s * 0.148, y: 0.25, z: 0.015, sx: 0.42, sy: 0.82, sz: 1.1, rz: s * 0.35, color: '#ffbf2c', finish: soft, seg: 16 });
      b.sphere(0.041, { x: s * 0.056, y: 0.435, z: 0.112, sz: 0.4, color: '#ffffff', finish: soft, seg: 16 });
      button(b, s * 0.053, 0.434, 0.132, 0.021, '#3fa4ff', s * 0.24);
      b.sphere(0.03, { x: s * 0.155, y: 0.312, z: 0.0, sy: 0.4, sx: 1.3, color: GOLD, finish: soft, seg: 12 });
    }
    blush(b, 0.385, 0.115, 0.088, 0.024, '#ff9a7f');
    b.sphere(0.055, { y: 0.378, z: 0.14, sy: 0.36, sz: 0.85, color: '#ff8a2c', finish: soft, seg: 18 });
    b.sphere(0.047, { y: 0.36, z: 0.133, sy: 0.32, sz: 0.75, color: '#f0701a', finish: soft, seg: 16 });
    seam(b, [v3(-0.05, 0.372, 0.163), v3(0, 0.366, 0.189), v3(0.05, 0.372, 0.163)], 6, '#c9520f', 0.0038);
    // the hat of an admiral
    const hat = new THREE.Shape();
    hat.moveTo(-0.185, 0.01);
    hat.quadraticCurveTo(-0.11, 0.05, -0.06, 0.115);
    hat.quadraticCurveTo(0, 0.17, 0.06, 0.115);
    hat.quadraticCurveTo(0.11, 0.05, 0.185, 0.01);
    hat.quadraticCurveTo(0, -0.03, -0.185, 0.01);
    for (const z of [0.045, -0.068]) b.shape(hat, 0.024, { y: 0.512, z, color: '#2f4bbf', finish: soft, bevel: 0.009, curveSeg: 14 });
    b.sphere(0.105, { y: 0.53, sy: 0.55, sz: 0.62, color: '#2f4bbf', finish: soft, seg: 18 });
    b.tube([v3(-0.178, 0.523, 0.082), v3(-0.055, 0.628, 0.084), v3(0, 0.65, 0.084), v3(0.055, 0.628, 0.084), v3(0.178, 0.523, 0.082)], 0.0082, { color: GOLD, finish: soft, seg: 26 });
    b.sphere(0.0235, { y: 0.572, z: 0.082, sz: 0.4, color: '#ffffff', finish: soft, seg: 14 });
    b.sphere(0.0125, { y: 0.572, z: 0.091, sz: 0.4, color: '#ff5f7f', finish: soft, seg: 12 });
    b.sphere(0.017, { x: -0.2, y: 0.515, z: 0.05, sy: 1.4, color: GOLD, finish: soft, seg: 10 });
    b.sphere(0.017, { x: 0.2, y: 0.515, z: 0.05, sy: 1.4, color: GOLD, finish: soft, seg: 10 });
    label(b, -0.235, 0.12, -0.02);
  }),
};
Object.assign(ITEMS, PLUSH_ITEMS);
