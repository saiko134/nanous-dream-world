/**
 * Things from far away: the beach and the harbour, the snow, the safari, a
 * Japanese garden and the desert.
 */
import * as THREE from 'three';
import type { ItemDef } from '../itemTypes';
import { heartShape } from '../../../three/builder';
import { v3 } from './kit';
import { awning, beast, cheeks, EYE, eyes, gable, leaf, INK, item, PAL, PI, post, pyramid, tint, tuft, wheel, WOOD, type B } from './outkit';

const WHITE = '#fffaf2';
const STRAW = '#e8c98a';

/** a wooden slatted crate */
function slats(b: B, w: number, h: number, d: number, c: string) {
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(0.04, h, 0.04, { x: x * (w / 2 - 0.025), y: h / 2, z: z * (d / 2 - 0.025), color: tint(c, -0.08), r: 0 });
  for (const y of [0.18, 0.55, 0.9]) {
    for (const z of [-1, 1]) b.box(w, h * 0.22, 0.02, { y: h * y, z: z * (d / 2 - 0.01), color: c, r: 0.005 });
    for (const x of [-1, 1]) b.box(0.02, h * 0.22, d - 0.03, { x: x * (w / 2 - 0.01), y: h * y, color: tint(c, 0.03), r: 0.005 });
  }
  b.box(w - 0.04, 0.02, d - 0.04, { y: 0.015, color: tint(c, -0.1), r: 0 });
}
function fish(b: B, x: number, y: number, z: number, l: number, c: string, ry = 0) {
  b.sphere(l * 0.3, { x, y, z, sx: 1.7, sy: 0.75, sz: 0.55, ry, color: c, finish: 'gloss', seg: 9 });
  b.cone(l * 0.2, l * 0.28, { x: x - Math.cos(ry) * l * 0.55, y, z: z + Math.sin(ry) * l * 0.55, ry, rz: -PI / 2, sz: 0.35, color: tint(c, -0.05), finish: 'gloss', seg: 5 });
  b.sphere(l * 0.04, { x: x + Math.cos(ry) * l * 0.36 + Math.sin(ry) * l * 0.12, y: y + l * 0.07, z: z - Math.sin(ry) * l * 0.36 + Math.cos(ry) * l * 0.12, color: EYE, seg: 5 });
}

export const BEACH: Record<string, ItemDef> = {
  coconutPalm: item('Coconut Palm', 'plant', [1.34, 2.3, 1.34], ['#5fbf72', '#7fcf6a', '#46ad83'], (b, c) => {
    // a bent trunk in rings, standing in the sand
    b.tube([v3(-0.12, 0, 0), v3(-0.1, 0.5, 0), v3(0, 1.05, 0.02), v3(0.12, 1.86, 0)], 0.062, { color: '#b98a5e', seg: 14 });
    for (let i = 0; i < 8; i++) {
      const y = 0.16 + i * 0.22;
      b.torus(0.066, 0.014, { x: y < 0.55 ? -0.11 : y < 1.1 ? -0.1 + ((y - 0.5) / 0.6) * 0.11 : 0.01 + ((y - 1.1) / 0.76) * 0.11, y, rx: PI / 2, color: '#9c7149', seg: 12 });
    }
    b.sphere(0.2, { x: -0.12, y: 0.0, sy: 0.35, color: '#f3dca6', seg: 12 });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * PI * 2 + 0.2;
      const lift = i % 2 ? 0.05 : -0.02;
      const at = (r: number, y: number) => ({ x: 0.12 + Math.cos(a) * r, y: 1.9 + lift + y, z: Math.sin(a) * r, ry: -a });
      const col = tint(c, i % 2 ? 0.05 : -0.03);
      b.sphere(0.17, { ...at(0.15, 0.09), sy: 0.16, sz: 0.5, rz: 0.35, color: col, seg: 9 });
      b.sphere(0.19, { ...at(0.33, 0.08), sy: 0.14, sz: 0.52, rz: -0.35, color: col, seg: 9 });
      b.sphere(0.16, { ...at(0.48, -0.06), sy: 0.14, sz: 0.4, rz: -0.95, color: tint(col, -0.03), seg: 9 });
    }
    for (const [x, z] of [[0.2, 0.08], [0.05, 0.09], [0.13, -0.09]]) b.sphere(0.07, { x, y: 1.84, z, color: '#8a5a3c', finish: 'satin', seg: 10 });
  }, { anim: 'sway' }),
  beachTowel: item('Beach Towel', 'textile', [0.84, 0.04, 1.66], ['#ff8fae', '#4fc0f0', '#ffc23d'], (b, c) => {
    b.box(0.84, 0.022, 1.66, { y: 0.011, color: WHITE, r: 0.008, seg: 1, finish: 'fabric' });
    for (let i = 0; i < 6; i++) b.box(0.842, 0.026, 0.14, { y: 0.013, z: -0.7 + i * 0.28, color: c, r: 0, finish: 'fabric' });
    b.shape(heartShape(0.3), 0.006, { y: 0.028, rx: -PI / 2, color: tint(c, -0.1), bevel: 0 });
  }, { mount: 'flat' }),
  lifeguardChair: item('Lifeguard Chair', 'wood', [0.94, 2.02, 0.76], ['#ee4f5a', '#4fc0f0'], (b, c) => {
    for (const x of [-0.36, 0.36]) {
      b.box(0.07, 1.35, 0.07, { x, y: 0.66, z: 0.28, rx: 0.12, color: WHITE, r: 0.012 });
      b.box(0.07, 1.9, 0.07, { x, y: 0.95, z: -0.26, rx: -0.06, color: WHITE, r: 0.012 });
    }
    for (let i = 0; i < 4; i++) b.box(0.72, 0.05, 0.05, { y: 0.24 + i * 0.26, z: 0.36 - i * 0.03, color: i % 2 ? c : WHITE, r: 0.01 });
    b.box(0.8, 0.06, 0.62, { y: 1.18, color: c, r: 0.02, finish: 'satin' });
    b.box(0.76, 0.42, 0.05, { y: 1.44, z: -0.28, color: c, r: 0.02, finish: 'satin' });
    awning(b, 0.94, 0.72, 1.86, -0.02, c);
    b.torus(0.15, 0.045, { x: 0.42, y: 0.85, z: 0.12, ry: PI / 2, color: '#ff8a4a', finish: 'gloss', seg: 20 });
  }),
  lifebuoy: item('Lifebuoy', 'plastic', [0.68, 0.74, 0.3], ['#ee4f5a', '#ff8a3a', '#4a9fe0'], (b, c) => {
    b.box(0.5, 0.05, 0.3, { y: 0.025, color: WOOD.honey, r: 0.012 });
    b.torus(0.24, 0.075, { y: 0.4, rx: -0.12, color: WHITE, finish: 'gloss', seg: 28 });
    for (let i = 0; i < 4; i++) b.torus(0.24, 0.079, { y: 0.4, rx: -0.12, rz: (i * PI) / 2 + 0.55, arc: 0.48, color: c, finish: 'gloss', seg: 7 });
    b.torus(0.325, 0.01, { y: 0.4, rx: -0.12, color: '#f2dcb0', seg: 24 });
  }),
  crab: item('Crab', 'soft', [0.44, 0.24, 0.24], ['#ff6a4f', '#ff9fb5', '#ffb02e'], (b, c) => {
    b.sphere(0.12, { y: 0.1, sx: 1.15, sy: 0.7, color: c, finish: 'gloss', seg: 13 });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) b.capsule(0.014, 0.09, { x: s * (0.13 + i * 0.005), y: 0.045, z: -0.06 + i * 0.05, rz: s * 0.9, color: tint(c, -0.06) });
      b.capsule(0.02, 0.05, { x: s * 0.14, y: 0.11, z: 0.07, rz: -s * 0.8, color: tint(c, -0.04) });
      b.sphere(0.045, { x: s * 0.17, y: 0.16, z: 0.08, sy: 1.2, sz: 0.7, color: c, finish: 'gloss', seg: 9 });
      b.cyl(0.008, 0.008, 0.06, { x: s * 0.045, y: 0.19, z: 0.06, color: c, seg: 5 });
      b.sphere(0.022, { x: s * 0.045, y: 0.22, z: 0.065, color: '#ffffff', finish: 'gloss', seg: 8 });
      b.sphere(0.012, { x: s * 0.045, y: 0.222, z: 0.082, color: EYE, seg: 6 });
    }
    cheeks(b, 0.1, 0.115, 0.055, 0.016);
  }),
  starfish: item('Starfish', 'ceramic', [0.3, 0.08, 0.26], ['#ff9a5a', '#ff8fae', '#b99af5'], (b, c) => {
    for (let i = 0; i < 5; i++) b.cone(0.05, 0.15, { x: Math.sin((i * PI * 2) / 5) * 0.075, y: 0.03, z: Math.cos((i * PI * 2) / 5) * 0.075, rx: Math.cos((i * PI * 2) / 5) * (PI / 2), rz: -Math.sin((i * PI * 2) / 5) * (PI / 2), color: c, seg: 8 });
    b.sphere(0.055, { y: 0.03, sy: 0.7, color: tint(c, 0.05), seg: 10 });
    for (let i = 0; i < 5; i++) b.sphere(0.011, { x: Math.sin((i * PI * 2) / 5) * 0.055, y: 0.062, z: Math.cos((i * PI * 2) / 5) * 0.055, color: WHITE, seg: 5 });
  }),
  seagull: item('Seagull', 'soft', [0.22, 0.38, 0.44], ['#ffffff', '#f2ecff'], (b, c) => {
    b.sphere(0.1, { y: 0.18, sz: 1.55, rx: -0.15, color: c, finish: 'fabric', seg: 12 });
    b.sphere(0.065, { y: 0.31, z: 0.12, color: c, finish: 'fabric', seg: 10 });
    b.cyl(0.04, 0.055, 0.1, { y: 0.25, z: 0.09, color: c, seg: 9 });
    b.cone(0.018, 0.08, { y: 0.3, z: 0.21, rx: PI / 2 + 0.15, color: '#ffa52e', finish: 'gloss', seg: 7 });
    eyes(b, 0.325, 0.165, 0.034, 0.011);
    for (const s of [-1, 1]) {
      b.sphere(0.075, { x: s * 0.085, y: 0.2, z: -0.04, sx: 0.3, sz: 2, color: '#aab6d0', finish: 'fabric', seg: 9 });
      b.cyl(0.008, 0.008, 0.1, { x: s * 0.035, y: 0.05, color: '#ffa52e', seg: 5 });
      b.box(0.05, 0.01, 0.06, { x: s * 0.035, y: 0.005, z: 0.015, color: '#ffa52e', r: 0 });
    }
  }),
  rowBoat: item('Rowing Boat', 'wood', [0.98, 0.5, 2.16], ['#4a9fe0', '#ee5a5a', '#5fc0a8'], (b, c) => {
    b.sphere(0.5, { y: 0.44, sx: 0.92, sy: 0.84, sz: 2.05, theta: [PI / 2, PI / 2], color: c, finish: 'satin', seg: 20 });
    b.sphere(0.47, { y: 0.455, sx: 0.88, sy: 0.62, sz: 2.02, theta: [PI / 2, PI / 2], color: '#e6bd82', seg: 18 });
    b.torus(0.49, 0.032, { y: 0.44, rx: PI / 2, sx: 0.93, sy: 2.06, sz: 0.8, color: WHITE, finish: 'satin', seg: 34 });
    for (const z of [-0.5, 0.05, 0.55]) b.box(0.78 - Math.abs(z) * 0.3, 0.035, 0.18, { y: 0.4, z, color: WOOD.honey, r: 0.01 });
    for (const s of [-1, 1]) {
      b.cyl(0.016, 0.016, 1.3, { x: s * 0.24, y: 0.47, z: 0.02, rx: PI / 2, ry: s * 0.12, color: WOOD.birch, seg: 7 });
      b.box(0.11, 0.02, 0.28, { x: s * 0.31, y: 0.47, z: 0.68, ry: s * 0.12, color: c, r: 0.008 });
    }
  }),
  messageBottle: item('Message in a Bottle', 'glass', [0.32, 0.14, 0.14], ['#8fe0c8', '#a8d8ff'], (b, c) => {
    b.cyl(0.065, 0.065, 0.2, { x: -0.05, y: 0.07, rz: PI / 2, color: c, finish: 'glass', seg: 16 });
    b.cyl(0.028, 0.06, 0.06, { x: 0.08, y: 0.07, rz: -PI / 2, color: c, finish: 'glass', seg: 14 });
    b.cyl(0.026, 0.026, 0.07, { x: 0.13, y: 0.07, rz: PI / 2, color: '#c98a4a', seg: 10 });
    b.cyl(0.036, 0.036, 0.17, { x: -0.05, y: 0.065, rz: PI / 2, color: '#fff0c8', seg: 10 });
    b.cyl(0.038, 0.038, 0.02, { x: -0.05, y: 0.065, rz: PI / 2, color: '#ee4f5a', seg: 10 });
  }),
  tikiTorch: item('Garden Torch', 'wood', [0.2, 1.44, 0.2], ['#c98a4a', '#a9764f'], (b, c) => {
    b.cyl(0.026, 0.03, 1.1, { y: 0.55, color: c, seg: 8 });
    for (const y of [0.25, 0.55, 0.85]) b.torus(0.028, 0.008, { y, rx: PI / 2, color: tint(c, -0.1), seg: 9 });
    b.cone(0.1, 0.22, { y: 1.12, rx: PI, color: STRAW, seg: 9 });
    b.cyl(0.08, 0.06, 0.05, { y: 1.22, color: '#6b4630', seg: 10 });
    b.cone(0.06, 0.2, { y: 1.33, color: '#ff8a2e', top: '#ffe06a', finish: 'glow', tag: 'glow', seg: 8 });
  }, { glow: true, light: '#ffb060', anim: 'flicker' }),
  tikiBar: item('Beach Bar', 'wood', [1.76, 2.18, 1.58], ['#c98a4a', '#e2b07a'], (b, c) => {
    b.box(1.5, 0.9, 0.5, { y: 0.45, z: 0.06, color: tint(c, -0.06), r: 0.02 });
    for (let i = 0; i < 12; i++) b.cyl(0.06, 0.06, 0.88, { x: -0.69 + i * 0.1255, y: 0.44, z: 0.31, color: i % 2 ? c : tint(c, 0.05), seg: 8 });
    b.box(1.64, 0.06, 0.68, { y: 0.93, z: 0.08, color: WOOD.birch, r: 0.02, finish: 'satin' });
    for (const x of [-0.72, 0.72]) for (const z of [-0.32, 0.34]) b.cyl(0.035, 0.035, 1.75, { x, y: 0.88, z, color: c, seg: 8 });
    b.box(1.76, 0.1, 0.96, { y: 1.72, color: STRAW, r: 0.03 });
    b.cone(0.72, 0.46, { y: 1.95, ry: PI / 4, sx: 1.55, sz: 0.85, color: STRAW, top: tint(STRAW, 0.06), seg: 4, finish: 'fabric' });
    for (let i = 0; i < 14; i++) b.cone(0.05, 0.2, { x: -0.8 + i * 0.123, y: 1.62, z: 0.47, rx: PI, color: i % 2 ? STRAW : tint(STRAW, -0.05), seg: 4 });
    b.box(0.6, 0.18, 0.03, { y: 0.6, z: 0.385, color: '#4fc0a8', r: 0.03 });
    b.shape(heartShape(0.11), 0.012, { y: 0.6, z: 0.405, color: WHITE, bevel: 0 });
  }, { surfaces: [0.96] }),
  swimRing: item('Swim Ring', 'plastic', [0.64, 0.6, 0.64], ['#ff9fc0', '#ffd23d', '#8fe0c8'], (b, c) => {
    b.torus(0.22, 0.1, { y: 0.1, rx: PI / 2, color: c, finish: 'gloss', seg: 26 });
    b.tube([v3(0, 0.14, 0.2), v3(0, 0.36, 0.28), v3(0, 0.5, 0.2)], 0.042, { color: c, finish: 'gloss' });
    b.sphere(0.07, { y: 0.52, z: 0.18, sz: 1.2, color: c, finish: 'gloss', seg: 11 });
    b.cone(0.03, 0.09, { y: 0.49, z: 0.27, rx: PI / 2 + 0.5, color: c === '#ff9fc0' ? '#4a4258' : '#ff8a3a', finish: 'gloss', seg: 7 });
    eyes(b, 0.54, 0.235, 0.045, 0.012);
    for (const s of [-1, 1]) b.sphere(0.08, { x: s * 0.28, y: 0.2, z: -0.04, sx: 0.5, sz: 1.3, color: tint(c, 0.06), finish: 'gloss', seg: 9 });
  }),
  poolFloat: item('Lilo', 'plastic', [0.74, 0.2, 1.66], ['#4fc0f0', '#ffb02e', '#ff8fae'], (b, c) => {
    for (let i = 0; i < 5; i++) b.capsule(0.07, 1.28, { x: -0.28 + i * 0.14, y: 0.075, z: 0.1, rx: PI / 2, color: i % 2 ? WHITE : c, finish: 'gloss' });
    b.box(0.74, 0.16, 0.32, { y: 0.12, z: -0.68, color: c, r: 0.075, finish: 'gloss' });
  }),
  buoy: item('Buoy', 'plastic', [0.54, 0.98, 0.54], ['#ee4f5a', '#ffb02e', '#4fae7a'], (b, c) => {
    b.torus(0.18, 0.09, { y: 0.1, rx: PI / 2, color: '#4a4a6a', seg: 20 });
    b.cyl(0.12, 0.24, 0.5, { y: 0.36, color: c, finish: 'gloss', seg: 16 });
    b.cyl(0.165, 0.19, 0.12, { y: 0.4, color: WHITE, finish: 'gloss', seg: 16 });
    for (let i = 0; i < 3; i++) b.cyl(0.01, 0.01, 0.24, { x: Math.cos(i * 2.09) * 0.06, y: 0.72, z: Math.sin(i * 2.09) * 0.06, color: '#4a4a6a', seg: 5 });
    b.cyl(0.05, 0.05, 0.09, { y: 0.87, color: '#ffe06a', finish: 'glow', tag: 'glow', seg: 10 });
    b.cone(0.06, 0.05, { y: 0.94, color: c, seg: 10 });
  }, { glow: true }),
  fishCrate: item('Crate of Fish', 'wood', [0.72, 0.4, 0.48], ['#8fb8f0', '#ffa07a', '#a8d8c8'], (b, c) => {
    slats(b, 0.7, 0.26, 0.48, WOOD.birch);
    b.box(0.62, 0.1, 0.4, { y: 0.2, color: '#e8f6fd', r: 0.03, finish: 'gloss' });
    for (let i = 0; i < 5; i++) fish(b, -0.18 + (i % 3) * 0.18, 0.29 + (i > 2 ? 0.05 : 0), -0.09 + (i % 2) * 0.17, 0.26, i % 2 ? tint(c, 0.05) : c, 0.3 - i * 0.2);
  }),
  fishingNet: item('Fishing Net', 'textile', [0.78, 0.38, 0.68], ['#5fae9a', '#8f9dd0'], (b, c) => {
    b.sphere(0.34, { y: 0.02, sy: 0.75, sx: 1.1, theta: [0, PI / 2], color: tint(c, -0.06), finish: 'fabric', seg: 14 });
    for (let i = 0; i < 9; i++) b.torus(0.12 + (i % 3) * 0.07, 0.012, { x: Math.cos(i * 2.4) * 0.12, y: 0.2 + (i % 4) * 0.03, z: Math.sin(i * 2.4) * 0.09, rx: PI / 2 + Math.sin(i) * 0.4, ry: Math.cos(i) * 0.4, color: i % 2 ? c : tint(c, 0.1), seg: 16 });
    for (let i = 0; i < 6; i++) b.sphere(0.05, { x: Math.cos(i * 1.05) * 0.34, y: 0.07 + (i % 2) * 0.1, z: Math.sin(i * 1.05) * 0.26, color: i % 2 ? '#ff8a4a' : '#ffd23d', finish: 'gloss', seg: 9 });
  }),
  ropeCoil: item('Coil of Rope', 'textile', [0.52, 0.26, 0.48], ['#e6c68e', '#c9a06a'], (b, c) => {
    for (let i = 0; i < 4; i++) b.torus(0.2 - (i % 2) * 0.012, 0.036, { x: (i % 2) * 0.012, y: 0.04 + i * 0.058, rx: PI / 2, color: tint(c, (i % 2) * 0.05 - 0.02), finish: 'fabric', seg: 24 });
    b.tube([v3(0.2, 0.22, 0), v3(0.25, 0.12, 0.12), v3(0.22, 0.03, 0.22)], 0.028, { color: c, finish: 'fabric' });
  }),
  crabTrap: item('Lobster Trap', 'wood', [0.72, 0.4, 0.48], [WOOD.oak, '#8fa8c0'], (b, c) => {
    b.box(0.72, 0.04, 0.48, { y: 0.02, color: c, r: 0.01 });
    for (const x of [-0.33, 0, 0.33]) b.torus(0.21, 0.018, { x, y: 0.06, ry: PI / 2, arc: PI, color: tint(c, -0.06), seg: 14 });
    for (let i = 0; i < 7; i++) b.box(0.7, 0.02, 0.03, { y: 0.06 + Math.sin((i / 6) * PI) * 0.22, z: Math.cos((i / 6) * PI) * 0.22, rx: PI / 2 - (i / 6) * PI, color: c, r: 0 });
    b.sphere(0.08, { x: 0.1, y: 0.1, sx: 1.3, sy: 0.7, color: '#ff6a4f', finish: 'gloss', seg: 9 });
    b.sphere(0.055, { x: 0.3, y: 0.34, z: 0.1, color: '#ffd23d', finish: 'gloss', seg: 9 });
  }),
  bollard: item('Mooring Post', 'metal', [0.34, 0.6, 0.34], ['#4a4a6a', '#a9764f'], (b, c) => {
    b.cyl(0.13, 0.15, 0.5, { y: 0.25, color: c, finish: 'satin', seg: 14 });
    b.sphere(0.16, { y: 0.51, sy: 0.55, color: tint(c, 0.05), finish: 'satin', seg: 14 });
    for (let i = 0; i < 3; i++) b.torus(0.145, 0.026, { y: 0.2 + i * 0.048, rx: PI / 2 + 0.06, color: '#e6c68e', finish: 'fabric', seg: 18 });
  }),
  anchorBig: item('Big Anchor', 'metal', [0.78, 1.14, 0.32], ['#4a5a8a', '#c9a06a'], (b, c) => {
    b.box(0.6, 0.08, 0.32, { y: 0.04, color: '#c3bccb', r: 0.02 });
    b.cyl(0.036, 0.042, 0.72, { y: 0.6, color: c, finish: 'metal', seg: 10 });
    b.torus(0.075, 0.022, { y: 1.04, color: c, finish: 'metal', seg: 16 });
    b.cyl(0.026, 0.026, 0.42, { y: 0.86, rz: PI / 2, color: c, finish: 'metal', seg: 8 });
    b.torus(0.28, 0.038, { y: 0.44, rz: PI + 0.2, arc: PI - 0.4, color: c, finish: 'metal', seg: 18 });
    for (const s of [-1, 1]) b.cone(0.075, 0.16, { x: s * 0.3, y: 0.44, rz: s * 0.25, sz: 0.5, color: c, finish: 'metal', seg: 6 });
    b.tube([v3(0, 1.0, 0.05), v3(0.14, 0.75, 0.08), v3(-0.1, 0.5, 0.08), v3(0.12, 0.25, 0.08)], 0.02, { color: '#e6c68e', finish: 'fabric' });
  }),
  sailBoat: item('Sailing Dinghy', 'wood', [0.9, 2.28, 1.76], ['#ee5a66', '#4a9fe0', '#ffb02e'], (b, c) => {
    b.sphere(0.5, { y: 0.42, sx: 0.86, sy: 0.8, sz: 1.68, theta: [PI / 2, PI / 2], color: WHITE, finish: 'gloss', seg: 18 });
    b.torus(0.48, 0.03, { y: 0.42, rx: PI / 2, sx: 0.88, sy: 1.72, color: c, finish: 'gloss', seg: 30 });
    b.sphere(0.48, { y: 0.42, sx: 0.84, sy: 0.12, sz: 1.68, color: WOOD.honey, seg: 18 });
    b.cyl(0.022, 0.026, 1.85, { y: 1.32, z: 0.1, color: WOOD.birch, seg: 8 });
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.55, 0.1, 0.72, 0.02);
    s.quadraticCurveTo(0.5, 0.8, 0, 1.5);
    s.closePath();
    b.shape(s, 0.02, { y: 0.62, z: 0.06, ry: PI / 2, color: c, bevel: 0, finish: 'fabric' });
    const f = new THREE.Shape();
    f.moveTo(0, 0);
    f.quadraticCurveTo(-0.3, 0.05, -0.55, 0);
    f.quadraticCurveTo(-0.3, 0.6, 0, 1.1);
    f.closePath();
    b.shape(f, 0.02, { y: 0.62, z: 0.14, ry: PI / 2, color: WHITE, bevel: 0, finish: 'fabric' });
    b.cone(0.05, 0.16, { y: 2.22, z: 0.02, rx: -PI / 2, color: '#ffd23d', seg: 4 });
  }, { anim: 'bob' }),
};

const RUDOLF = '#ee3f4a';
export const SNOW: Record<string, ItemDef> = {
  igloo: item('Igloo', 'ceramic', [1.62, 1, 1.9], ['#eaf6ff', '#e6e0ff'], (b, c) => {
    const rows = [[0, 0.74, 15], [0.2, 0.72, 14], [0.4, 0.62, 12], [0.58, 0.46, 9], [0.74, 0.26, 6]] as const;
    b.sphere(0.72, { y: 0, z: -0.2, sy: 1.25, theta: [0, PI / 2], color: tint(c, -0.05), seg: 18 });
    rows.forEach(([y, r, n], j) => {
      for (let i = 0; i < n; i++) {
        const a = ((i + (j % 2) * 0.5) / n) * PI * 2;
        b.box(((PI * 2 * r) / n) * 0.93, 0.19, 0.12, { x: Math.sin(a) * r, y: y + 0.1, z: -0.2 + Math.cos(a) * r, ry: a, rx: -j * 0.2, color: tint(c, ((i * 5 + j) % 3) * 0.012), r: 0.03, seg: 1 });
      }
    });
    b.sphere(0.2, { y: 0.88, z: -0.2, sy: 0.5, color: c, seg: 10 });
    for (let i = 0; i < 7; i++) {
      const a = (i / 6) * PI;
      b.box(0.2, 0.12, 0.42, { x: Math.cos(a) * 0.38, y: 0.06 + Math.sin(a) * 0.46, z: 0.68, rz: a + PI / 2, color: tint(c, (i % 2) * 0.015), r: 0.03, seg: 1 });
    }
    b.cyl(0.33, 0.33, 0.02, { y: 0.1, z: 0.5, rx: PI / 2, sz: 1.15, color: '#5a6a9a', seg: 20 });
  }),
  sleigh: item('Sleigh', 'wood', [0.9, 0.98, 1.74], ['#d8384a', '#3f8f6a', '#4a7fd0'], (b, c) => {
    for (const s of [-1, 1]) {
      b.tube([v3(s * 0.34, 0.06, -0.85), v3(s * 0.34, 0.04, 0), v3(s * 0.34, 0.06, 0.62), v3(s * 0.34, 0.28, 0.86), v3(s * 0.34, 0.42, 0.74)], 0.028, { color: PAL.gold, finish: 'metal', seg: 24 });
      for (const z of [-0.5, 0.3]) b.cyl(0.018, 0.018, 0.26, { x: s * 0.34, y: 0.18, z, color: PAL.gold, finish: 'metal', seg: 7 });
      b.box(0.06, 0.4, 1.25, { x: s * 0.4, y: 0.5, z: -0.12, color: c, r: 0.028, finish: 'satin' });
      b.torus(0.17, 0.03, { x: s * 0.4, y: 0.7, z: -0.58, ry: PI / 2, color: c, finish: 'satin', seg: 18 });
      b.box(0.02, 0.04, 1.2, { x: s * 0.435, y: 0.64, z: -0.1, color: PAL.gold, r: 0, finish: 'metal' });
    }
    b.box(0.8, 0.06, 1.3, { y: 0.32, z: -0.1, color: tint(c, -0.08), r: 0.02 });
    b.box(0.8, 0.62, 0.08, { y: 0.66, z: -0.7, rx: -0.15, color: c, r: 0.035, finish: 'satin' });
    b.box(0.8, 0.42, 0.07, { y: 0.52, z: 0.5, rx: 0.3, color: c, r: 0.03, finish: 'satin' });
    b.box(0.72, 0.16, 0.4, { y: 0.46, z: -0.44, color: WHITE, r: 0.07, finish: 'fabric' });
    for (const [x, y, z, col, s] of [[-0.18, 0.5, 0.1, '#ffd23d', 0.24], [0.16, 0.48, 0.14, '#7fc4f0', 0.22], [0.02, 0.69, 0.1, '#8fdc9a', 0.18]] as const) {
      b.box(s, s, s, { x, y, z, ry: x, color: col, r: 0.02 });
      b.box(s * 1.02, s * 1.02, 0.04, { x, y, z, ry: x, color: WHITE, r: 0 });
      b.sphere(0.036, { x, y: y + s / 2 + 0.02, z, sx: 1.6, color: WHITE, seg: 7 });
    }
  }),
  reindeer: item('Reindeer', 'soft', [0.54, 1.26, 0.8], ['#b07a52', '#c99a72'], (b, c) => {
    const h = beast(b, { c, belly: '#f2dcc0', body: [0.32, 0.32, 0.58], leg: 0.36, legR: 0.042, neck: 0.16, head: 0.14, snout: '#f2dcc0', ear: 'flop', tail: 'puff' });
    b.sphere(0.038, { y: h.y - 0.02, z: h.z + 0.18, color: RUDOLF, finish: 'gloss', seg: 9 });
    for (const s of [-1, 1]) {
      b.tube([v3(s * 0.06, h.y + 0.11, h.z - 0.02), v3(s * 0.15, h.y + 0.24, h.z - 0.05), v3(s * 0.17, h.y + 0.4, h.z)], 0.017, { color: '#7a5238' });
      b.cyl(0.013, 0.015, 0.13, { x: s * 0.21, y: h.y + 0.26, z: h.z - 0.03, rz: -s * 0.8, color: '#7a5238', seg: 6 });
      b.cyl(0.013, 0.015, 0.11, { x: s * 0.13, y: h.y + 0.34, z: h.z, rz: s * 0.7, color: '#7a5238', seg: 6 });
    }
    b.torus(0.12, 0.03, { y: h.y - 0.22, z: h.z - 0.07, rx: 1.2, color: '#ee4f5a', finish: 'fabric', seg: 18 });
    b.sphere(0.03, { y: h.y - 0.26, z: h.z + 0.06, color: PAL.gold, finish: 'metal', seg: 8 });
  }),
  xmasTree: item('Christmas Tree', 'plant', [1.16, 2.24, 1.16], ['#4aa070', '#e8f4f0', '#6fb8a8'], (b, c) => {
    b.cyl(0.09, 0.11, 0.3, { y: 0.15, color: '#8a5a3f', seg: 9 });
    b.cyl(0.24, 0.2, 0.2, { y: 0.1, color: '#d8384a', finish: 'satin', seg: 16 });
    ([[0.58, 0.72, 0.62], [0.47, 0.66, 1.02], [0.35, 0.58, 1.4], [0.22, 0.46, 1.74]] as const).forEach(([r, h, y]) => b.cone(r, h, { y, color: tint(c, -0.06), top: tint(c, 0.08), finish: 'fabric', seg: 16 }));
    for (let i = 0; i < 26; i++) {
      const t = i / 25;
      const y = 0.4 + t * 1.36;
      const r = 0.55 * (1 - t * 0.86);
      b.sphere(i % 3 ? 0.045 : 0.03, { x: Math.cos(i * 2.4) * r, y, z: Math.sin(i * 2.4) * r, color: ['#ffe06a', '#ee4f5a', '#7fc4f0', '#ffb3d0'][i % 4], finish: i % 3 ? 'gloss' : 'glow', tag: i % 3 ? undefined : 'glow', seg: 7 });
    }
    for (let i = 0; i < 5; i++) b.cone(0.045, 0.14, { x: Math.sin((i * PI * 2) / 5) * 0.06, y: 2.1 + Math.cos((i * PI * 2) / 5) * 0.06, rz: -(i * PI * 2) / 5, sz: 0.4, color: PAL.gold, finish: 'gloss', seg: 5 });
  }, { glow: true, light: '#ffe0a0' }),
  nutcracker: item('Nutcracker', 'wood', [0.46, 1.3, 0.32], ['#d8384a', '#4a7fd0', '#3f8f6a'], (b, c) => {
    b.box(0.4, 0.07, 0.32, { y: 0.035, color: '#4a4258', r: 0.015 });
    for (const s of [-1, 1]) {
      b.cyl(0.055, 0.06, 0.36, { x: s * 0.075, y: 0.24, color: WHITE, seg: 10 });
      b.cyl(0.062, 0.066, 0.13, { x: s * 0.075, y: 0.12, color: '#3a3548', finish: 'gloss', seg: 10 });
      b.cyl(0.04, 0.045, 0.32, { x: s * 0.185, y: 0.6, color: c, finish: 'satin', seg: 9 });
      b.cyl(0.05, 0.03, 0.04, { x: s * 0.18, y: 0.77, color: PAL.gold, finish: 'metal', seg: 10 });
      b.sphere(0.036, { x: s * 0.185, y: 0.42, color: '#ffe0c8', seg: 8 });
    }
    b.cyl(0.13, 0.12, 0.36, { y: 0.6, color: c, finish: 'satin', seg: 16 });
    b.torus(0.123, 0.018, { y: 0.46, rx: PI / 2, color: PAL.gold, finish: 'metal', seg: 18 });
    for (const y of [0.55, 0.64, 0.72]) b.sphere(0.018, { y, z: 0.125, color: PAL.gold, finish: 'metal', seg: 7 });
    b.cyl(0.105, 0.105, 0.2, { y: 0.88, color: '#ffe0c8', seg: 16 });
    eyes(b, 0.92, 0.098, 0.04, 0.016);
    b.box(0.11, 0.07, 0.03, { y: 0.83, z: 0.095, color: '#ffffff', r: 0.01 });
    b.box(0.17, 0.03, 0.04, { y: 0.872, z: 0.098, color: '#3a3548', r: 0.012 });
    b.cyl(0.12, 0.11, 0.24, { y: 1.1, color: '#3a3548', finish: 'satin', seg: 16 });
    b.cyl(0.123, 0.123, 0.03, { y: 1.01, color: PAL.gold, finish: 'metal', seg: 16 });
    b.sphere(0.03, { y: 1.14, z: 0.115, color: PAL.gold, finish: 'metal', seg: 8 });
    b.sphere(0.036, { y: 1.25, color: c, seg: 8 });
  }),
  penguin: item('Penguin', 'soft', [0.36, 0.54, 0.32], ['#4a5078', '#5f9fd0'], (b, c) => {
    b.sphere(0.15, { y: 0.2, sy: 1.25, color: c, finish: 'fabric', seg: 13 });
    b.sphere(0.13, { y: 0.19, z: 0.04, sy: 1.2, color: WHITE, finish: 'fabric', seg: 12 });
    b.sphere(0.11, { y: 0.42, color: c, finish: 'fabric', seg: 12 });
    for (const s of [-1, 1]) {
      b.sphere(0.055, { x: s * 0.038, y: 0.41, z: 0.065, sz: 0.7, color: WHITE, finish: 'fabric', seg: 9 });
      b.sphere(0.075, { x: s * 0.145, y: 0.22, sx: 0.3, sy: 1.5, rz: s * 0.25, color: c, finish: 'fabric', seg: 9 });
      b.sphere(0.05, { x: s * 0.06, y: 0.02, z: 0.07, sy: 0.4, sz: 1.3, color: '#ffa52e', seg: 8 });
    }
    b.cone(0.022, 0.05, { y: 0.4, z: 0.125, rx: PI / 2, color: '#ffa52e', seg: 7 });
    eyes(b, 0.43, 0.108, 0.04, 0.014);
    b.torus(0.085, 0.026, { y: 0.33, rx: PI / 2, color: '#ee4f5a', finish: 'fabric', seg: 16 });
    b.box(0.05, 0.12, 0.024, { x: 0.05, y: 0.26, z: 0.13, color: '#ee4f5a', r: 0.01, finish: 'fabric' });
  }),
  polarBear: item('Polar Bear', 'soft', [0.54, 0.98, 1.16], ['#ffffff', '#f2ecff'], (b, c) => {
    const h = beast(b, { c, body: [0.54, 0.52, 0.86], leg: 0.24, legR: 0.095, legC: c, neck: 0.02, head: 0.185, snout: '#fff3e6', ear: 'round', tail: 'puff' });
    b.sphere(0.034, { y: h.y - 0.02, z: h.z + 0.235, color: EYE, finish: 'gloss', seg: 8 });
    b.torus(0.17, 0.04, { y: h.y - 0.17, z: h.z - 0.07, rx: 1.15, color: '#4fa8e0', finish: 'fabric', seg: 20 });
  }),
  candyCanes: item('Candy Canes', 'glass', [0.74, 1.06, 0.32], ['#ee3f4a', '#5fb98a', '#ff8fc0'], (b, c) => {
    for (const s of [-1, 1]) {
      const pts = [v3(s * 0.05, 0.02, 0), v3(s * 0.05, 0.7, 0), v3(s * 0.08, 0.92, 0), v3(s * 0.19, 1.0, 0), v3(s * 0.3, 0.92, 0), v3(s * 0.31, 0.78, 0)];
      const curve = new THREE.CatmullRomCurve3(pts);
      for (let i = 0; i < 16; i++) {
        const p = curve.getPointAt((i + 0.5) / 16);
        const t = curve.getTangentAt((i + 0.5) / 16);
        b.cyl(0.042, 0.042, 0.115, { x: p.x, y: p.y, z: p.z, rz: Math.atan2(-t.x, t.y), color: i % 2 ? WHITE : c, finish: 'gloss', seg: 10 });
      }
    }
    b.sphere(0.16, { y: 0, sy: 0.45, sx: 1.3, theta: [0, PI / 2], color: '#ffffff', seg: 12 });
    b.torus(0.06, 0.024, { x: -0.06, y: 0.42, z: 0.05, sy: 0.7, color: '#5fb98a', finish: 'satin', seg: 12 });
    b.torus(0.06, 0.024, { x: 0.06, y: 0.42, z: 0.05, sy: 0.7, color: '#5fb98a', finish: 'satin', seg: 12 });
  }),
  toySack: item('Sack of Presents', 'textile', [0.6, 0.9, 0.56], ['#d8384a', '#3f8f6a'], (b, c) => {
    b.sphere(0.28, { y: 0.26, sy: 1.05, sx: 1.08, color: c, finish: 'fabric', seg: 15 });
    b.cyl(0.24, 0.18, 0.14, { y: 0.54, color: tint(c, 0.04), finish: 'fabric', seg: 16 });
    b.torus(0.18, 0.02, { y: 0.48, rx: PI / 2, color: PAL.gold, finish: 'satin', seg: 18 });
    for (const [x, y, z, col, s, r] of [[-0.1, 0.68, 0.02, '#7fc4f0', 0.2, 0.3], [0.12, 0.66, 0.05, '#ffd23d', 0.17, -0.3], [0.02, 0.72, -0.09, '#ffb3d0', 0.2, 0.1]] as const) {
      b.box(s, s, s, { x, y, z, rz: r, color: col, r: 0.015 });
      b.box(s * 1.02, s * 1.02, 0.035, { x, y, z, rz: r, color: WHITE, r: 0 });
    }
    b.sphere(0.075, { x: 0.16, y: 0.8, z: 0.02, color: '#c98a5a', finish: 'fabric', seg: 10 });
    for (const s of [-1, 1]) b.sphere(0.028, { x: 0.16 + s * 0.055, y: 0.865, z: 0.02, color: '#c98a5a', seg: 7 });
    eyes(b, 0.815, 0.09, 0.026, 0.01, 0.16);
  }),
  gingerHouse: item('Gingerbread House', 'wood', [1.32, 1.44, 1.18], ['#c9864a', '#b8703a'], (b, c) => {
    b.box(1.0, 0.74, 0.92, { y: 0.38, color: c, r: 0.03 });
    gable(b, 1.28, 1.12, 0.62, 0.74, WHITE);
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) b.sphere(0.05, { x: s * (0.6 - (i % 4) * 0.13), y: 0.8 + (i % 4) * 0.135, z: i < 4 ? 0.36 : -0.1, color: ['#ee4f5a', '#ffd23d', '#7fc4f0', '#8fdc9a'][i % 4], finish: 'gloss', seg: 8 });
    for (let i = 0; i < 11; i++) b.sphere(0.045, { x: -0.6 + i * 0.12, y: 0.77 + (i % 2) * 0 + (0.6 - Math.abs(-0.6 + i * 0.12)) * 0.97, z: 0.56, color: i % 2 ? '#ee4f5a' : WHITE, finish: 'gloss', seg: 7 });
    b.box(0.27, 0.46, 0.04, { y: 0.24, z: 0.46, color: '#7a4a2e', r: 0.09 });
    b.sphere(0.018, { x: 0.08, y: 0.24, z: 0.49, color: '#ffd23d', seg: 6 });
    for (const s of [-1, 1]) {
      b.box(0.2, 0.2, 0.03, { x: s * 0.33, y: 0.44, z: 0.46, color: '#ffe9a0', finish: 'glow', tag: 'glow', r: 0.02 });
      b.box(0.24, 0.03, 0.045, { x: s * 0.33, y: 0.33, z: 0.46, color: WHITE, r: 0.01 });
      for (let i = 0; i < 6; i++) b.cyl(0.035, 0.035, 0.09, { x: s * 0.5, y: 0.05 + i * 0.09, z: 0.46, color: i % 2 ? WHITE : '#ee4f5a', finish: 'gloss', seg: 9 });
    }
    b.box(0.17, 0.4, 0.17, { x: 0.32, y: 1.18, z: -0.2, color: '#b8703a', r: 0.02 });
    b.box(0.22, 0.07, 0.22, { x: 0.32, y: 1.4, z: -0.2, color: WHITE, r: 0.03 });
  }, { glow: true, light: '#ffd9a0' }),
  bigSnowman: item('Big Snowman', 'ceramic', [0.92, 1.36, 0.62], ['#ee4f5a', '#4a9fe0', '#5fb98a'], (b, c) => {
    b.sphere(0.31, { y: 0.27, sy: 0.92, color: '#ffffff', finish: 'fabric', seg: 16 });
    b.sphere(0.23, { y: 0.69, color: '#ffffff', finish: 'fabric', seg: 15 });
    b.sphere(0.17, { y: 1.0, color: '#ffffff', finish: 'fabric', seg: 14 });
    eyes(b, 1.04, 0.15, 0.06, 0.022);
    b.cone(0.032, 0.17, { y: 0.99, z: 0.23, rx: PI / 2, color: '#ff8a3a', seg: 8 });
    for (let i = 0; i < 3; i++) b.sphere(0.024, { y: 0.8 - i * 0.12, z: 0.215 + (i === 1 ? 0.018 : 0), color: '#3a3548', seg: 7 });
    b.torus(0.16, 0.045, { y: 0.85, rx: PI / 2, color: c, finish: 'fabric', seg: 20 });
    b.box(0.09, 0.26, 0.04, { x: 0.1, y: 0.73, z: 0.21, color: c, r: 0.018, finish: 'fabric' });
    for (const s of [-1, 1]) {
      b.cyl(0.012, 0.018, 0.34, { x: s * 0.31, y: 0.78, rz: -s * 1.0, color: '#7a5238', seg: 6 });
      b.cyl(0.008, 0.01, 0.1, { x: s * 0.42, y: 0.89, rz: -s * 0.2, color: '#7a5238', seg: 5 });
    }
    b.cyl(0.2, 0.2, 0.025, { y: 1.13, rz: 0.1, color: '#3a3548', seg: 18 });
    b.cyl(0.13, 0.13, 0.2, { x: -0.01, y: 1.24, rz: 0.1, color: '#3a3548', seg: 16 });
    b.cyl(0.133, 0.133, 0.045, { x: -0.005, y: 1.17, rz: 0.1, color: c, seg: 16 });
  }),
  snowFort: item('Snowballs', 'ceramic', [0.74, 0.48, 0.46], ['#f4faff', '#e8e4ff'], (b, c) => {
    for (let i = 0; i < 4; i++) b.sphere(0.1, { x: -0.27 + i * 0.18, y: 0.09, z: 0.02, color: c, finish: 'fabric', seg: 10 });
    for (let i = 0; i < 3; i++) b.sphere(0.1, { x: -0.18 + i * 0.18, y: 0.09, z: -0.13, color: tint(c, -0.02), finish: 'fabric', seg: 10 });
    for (let i = 0; i < 3; i++) b.sphere(0.1, { x: -0.18 + i * 0.18, y: 0.24, z: -0.05, color: c, finish: 'fabric', seg: 10 });
    for (let i = 0; i < 2; i++) b.sphere(0.095, { x: -0.09 + i * 0.18, y: 0.38, z: -0.05, color: tint(c, 0.02), finish: 'fabric', seg: 10 });
    b.sphere(0.36, { y: -0.01, sy: 0.12, sz: 0.62, color: c, seg: 12 });
  }),
};

export const SAFARI: Record<string, ItemDef> = {
  jeep: item('Safari Jeep', 'metal', [1.28, 1.46, 2.22], ['#d9a94a', '#7fae6a', '#e0885a'], (b, c) => {
    for (const x of [-0.52, 0.52]) for (const z of [-0.68, 0.68]) wheel(b, x, 0.28, z, 0.28, 0.2, WHITE);
    b.box(1.1, 0.42, 2.05, { y: 0.52, color: c, r: 0.1, finish: 'satin' });
    b.box(1.02, 0.18, 0.72, { y: 0.78, z: 0.62, color: tint(c, 0.05), r: 0.06, finish: 'satin' });
    for (let i = 0; i < 4; i++) b.box(0.27, 0.06, 0.2, { x: -0.41 + i * 0.27, y: 0.52, z: -0.1 + (i % 2) * 0.5, color: i % 2 ? '#f6e2b8' : c, r: 0.02 });
    b.box(1.0, 0.4, 0.05, { y: 0.97, z: 0.26, rx: -0.2, color: '#a8e0f2', finish: 'gloss', r: 0.02 });
    for (const z of [-0.05, -0.62]) for (const s of [-1, 1]) {
      b.box(0.42, 0.12, 0.4, { x: s * 0.25, y: 0.78, z, color: '#8a5a3f', r: 0.045 });
      b.box(0.42, 0.34, 0.1, { x: s * 0.25, y: 0.94, z: z - 0.2, color: '#8a5a3f', r: 0.045 });
    }
    for (const x of [-0.5, 0.5]) for (const z of [-0.92, 0.2]) b.cyl(0.02, 0.02, 0.72, { x, y: 1.06, z, color: WHITE, seg: 7 });
    b.box(1.12, 0.05, 1.24, { y: 1.42, z: -0.36, color: '#f6e2b8', r: 0.02, finish: 'fabric' });
    for (const s of [-1, 1]) b.sphere(0.08, { x: s * 0.36, y: 0.62, z: 1.01, sz: 0.5, color: '#fff6c0', finish: 'gloss', seg: 11 });
    for (let i = 0; i < 5; i++) b.box(0.035, 0.18, 0.02, { x: -0.14 + i * 0.07, y: 0.62, z: 1.03, color: '#4a4258', r: 0 });
    b.box(1.16, 0.1, 0.1, { y: 0.32, z: 1.05, color: '#8a8398', finish: 'metal', r: 0.03 });
    wheel(b, 0, 0, 0, 0.001, 0.001);
    b.cyl(0.24, 0.24, 0.12, { y: 0.66, z: -1.05, rx: PI / 2, color: '#4a4258', seg: 18 });
    b.cyl(0.13, 0.13, 0.13, { y: 0.66, z: -1.05, rx: PI / 2, color: WHITE, seg: 14 });
  }),
  elephant: item('Elephant', 'soft', [1.2, 1.36, 1.54], ['#a9b4d0', '#e8b8cc'], (b, c) => {
    const h = beast(b, { c, body: [0.76, 0.74, 0.96], leg: 0.32, legR: 0.13, head: 0.29, ear: 'none', tail: 'thin' });
    for (const s of [-1, 1]) {
      b.sphere(0.25, { x: s * 0.38, y: h.y + 0.02, z: h.z - 0.06, sx: 1.0, sz: 0.22, ry: s * 0.45, color: c, finish: 'fabric', seg: 13 });
      b.sphere(0.18, { x: s * 0.385, y: h.y + 0.01, z: h.z - 0.025, sx: 1.0, sz: 0.2, ry: s * 0.45, color: '#ffc9d6', finish: 'fabric', seg: 11 });
      b.cone(0.032, 0.16, { x: s * 0.13, y: h.y - 0.2, z: h.z + 0.26, rx: PI - 0.6, color: WHITE, finish: 'gloss', seg: 8 });
    }
    b.tube([v3(0, h.y - 0.04, h.z + 0.24), v3(0, h.y - 0.24, h.z + 0.36), v3(0, h.y - 0.46, h.z + 0.38), v3(0, h.y - 0.5, h.z + 0.52)], 0.07, { color: c, finish: 'fabric', seg: 16 });
    for (const s of [-1, 1]) for (const z of [-0.29, 0.29]) for (let i = 0; i < 3; i++) b.sphere(0.03, { x: s * 0.21 + (i - 1) * 0.07, y: 0.03, z: z + 0.12, color: WHITE, seg: 6 });
  }),
  giraffe: item('Giraffe', 'soft', [0.4, 1.94, 1.02], ['#ffcb5a', '#f2b87a'], (b, c) => {
    const spot = '#c07a3a';
    b.sphere(0.5, { y: 0.86, sx: 0.4, sy: 0.4, sz: 0.68, color: c, finish: 'fabric', seg: 15 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.cyl(0.05, 0.045, 0.72, { x: sx * 0.11, y: 0.36, z: sz * 0.2, color: c, finish: 'fabric', seg: 9 });
      b.cyl(0.052, 0.055, 0.08, { x: sx * 0.11, y: 0.04, z: sz * 0.2, color: '#8a5a3f', seg: 9 });
    }
    b.cyl(0.068, 0.12, 0.76, { y: 1.26, z: 0.31, rx: 0.2, color: c, finish: 'fabric', seg: 11 });
    b.sphere(0.12, { y: 1.68, z: 0.4, sz: 1.25, color: c, finish: 'fabric', seg: 13 });
    b.sphere(0.08, { y: 1.63, z: 0.5, sy: 0.8, color: '#fff0c8', finish: 'fabric', seg: 10 });
    eyes(b, 1.71, 0.51, 0.066, 0.02);
    cheeks(b, 1.65, 0.5, 0.085, 0.02);
    for (const s of [-1, 1]) {
      b.cyl(0.013, 0.015, 0.13, { x: s * 0.045, y: 1.83, z: 0.37, color: c, seg: 6 });
      b.sphere(0.026, { x: s * 0.045, y: 1.91, z: 0.37, color: spot, seg: 7 });
      b.sphere(0.05, { x: s * 0.13, y: 1.74, z: 0.36, sx: 1.2, sz: 0.4, rz: s * 0.4, color: c, finish: 'fabric', seg: 8 });
      for (const [y, z, r] of [[0.9, 0.1, 0.08], [0.85, -0.14, 0.09], [1.0, -0.03, 0.06], [0.98, -0.22, 0.05]] as const) b.sphere(r, { x: s * 0.15, y, z, sx: 0.5, color: spot, finish: 'fabric', seg: 7 });
    }
    for (const [y, z, x] of [[1.12, 0.37, 0.05], [1.28, 0.38, -0.04], [1.45, 0.42, 0.03], [1.36, 0.36, 0.06]] as const) b.sphere(0.045, { x, y, z, sz: 0.5, color: spot, finish: 'fabric', seg: 7 });
    b.cyl(0.012, 0.012, 0.3, { y: 0.82, z: -0.36, rx: 0.25, color: tint(c, -0.08), seg: 5 });
    b.sphere(0.035, { y: 0.67, z: -0.4, color: '#8a5a3f', seg: 7 });
  }),
  lion: item('Lion', 'soft', [0.56, 0.86, 1.08], ['#f2b84a', '#fff0d8'], (b, c) => {
    const mane = c === '#fff0d8' ? '#e8b88a' : '#c9743a';
    for (let i = 0; i < 12; i++) b.sphere(0.1, { x: Math.cos(i * 0.5236) * 0.18, y: 0.58 + Math.sin(i * 0.5236) * 0.18, z: 0.25, color: i % 2 ? mane : tint(mane, 0.05), finish: 'fabric', seg: 9 });
    b.sphere(0.22, { y: 0.58, z: 0.2, sz: 0.7, color: mane, finish: 'fabric', seg: 12 });
    const h = beast(b, { c, body: [0.36, 0.34, 0.68], leg: 0.18, legR: 0.062, head: 0.17, snout: '#fff3e0', ear: 'round', tail: 'none' });
    b.sphere(0.03, { y: h.y - 0.01, z: h.z + 0.2, color: '#8a4a3a', finish: 'gloss', seg: 8 });
    b.tube([v3(0, 0.36, -0.34), v3(0, 0.3, -0.46), v3(0.08, 0.5, -0.5)], 0.018, { color: c });
    b.sphere(0.05, { x: 0.08, y: 0.54, z: -0.5, color: mane, finish: 'fabric', seg: 8 });
  }),
  zebra: item('Zebra', 'soft', [0.4, 1, 0.84], ['#ffffff', '#ffe1ea'], (b, c) => {
    const ink = c === '#ffffff' ? '#4a4258' : '#d06a8a';
    const h = beast(b, { c, body: [0.36, 0.36, 0.66], leg: 0.32, legR: 0.05, legC: c, neck: 0.14, head: 0.14, snout: ink, snoutR: 0.085, ear: 'point', tail: 'thin' });
    for (let i = 0; i < 5; i++) b.torus(0.178 - Math.abs(i - 2) * 0.014, 0.018, { y: 0.5, z: -0.22 + i * 0.11, sx: 0.98, color: ink, finish: 'fabric', seg: 16 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [0.1, 0.22]) b.torus(0.047, 0.012, { x: sx * 0.1, y, z: sz * 0.198, rx: PI / 2, color: ink, seg: 10 });
    for (let i = 0; i < 6; i++) b.sphere(0.045, { y: h.y + 0.14 - i * 0.07, z: h.z - 0.06 - i * 0.028, sx: 0.5, color: ink, finish: 'fabric', seg: 7 });
  }),
  meerkat: item('Meerkat', 'soft', [0.2, 0.48, 0.24], ['#d9b07a', '#c99a72'], (b, c) => {
    b.sphere(0.085, { y: 0.17, sy: 1.8, color: c, finish: 'fabric', seg: 11 });
    b.sphere(0.066, { y: 0.17, z: 0.03, sy: 1.75, color: '#fff0d8', finish: 'fabric', seg: 10 });
    b.sphere(0.078, { y: 0.39, z: 0.01, color: c, finish: 'fabric', seg: 11 });
    b.cone(0.034, 0.07, { y: 0.375, z: 0.095, rx: PI / 2, color: '#fff0d8', seg: 8 });
    b.sphere(0.014, { y: 0.378, z: 0.13, color: EYE, seg: 6 });
    for (const s of [-1, 1]) {
      b.sphere(0.028, { x: s * 0.034, y: 0.41, z: 0.055, sz: 0.5, color: '#7a5238', seg: 7 });
      b.sphere(0.024, { x: s * 0.072, y: 0.43, color: '#7a5238', seg: 7 });
      b.capsule(0.017, 0.08, { x: s * 0.05, y: 0.22, z: 0.08, rx: 0.5, color: c });
      b.sphere(0.04, { x: s * 0.045, y: 0.02, z: 0.04, sy: 0.5, sz: 1.4, color: c, seg: 7 });
    }
    eyes(b, 0.412, 0.068, 0.034, 0.011);
  }),
  acacia: item('Acacia Tree', 'plant', [1.52, 1.92, 1.14], ['#8fb84a', '#7fae6a'], (b, c) => {
    b.tube([v3(0.05, 0, 0), v3(-0.02, 0.5, 0), v3(0.06, 1.0, 0), v3(-0.15, 1.5, 0)], 0.07, { color: '#a9764f' });
    b.tube([v3(0.04, 0.9, 0), v3(0.22, 1.2, 0.05), v3(0.36, 1.5, 0.05)], 0.045, { color: '#a9764f' });
    for (const [x, y, z, r] of [[-0.3, 1.58, 0, 0.46], [0.36, 1.62, 0.1, 0.42], [0.02, 1.76, -0.12, 0.44], [0, 1.6, 0.25, 0.34]] as const) b.sphere(r, { x, y, z, sy: 0.36, color: tint(c, -0.05), top: tint(c, 0.08), finish: 'satin', seg: 13 });
    tuft(b, 0.12, 0, 0.08, 0.16, '#d9c06a');
  }, { anim: 'sway' }),
  tallGrass: item('Tall Grass', 'plant', [0.44, 0.7, 0.32], ['#d9bf62', '#a8bf5a'], (b, c) => {
    for (let i = 0; i < 16; i++) {
      const x = Math.cos(i * 2.4) * 0.16;
      const z = Math.sin(i * 2.4) * 0.12;
      b.cone(0.022, 0.42 + ((i * 7) % 5) * 0.06, { x, y: 0.24 + ((i * 7) % 5) * 0.03, z, rz: -x * 1.4, rx: z * 1.2, color: tint(c, ((i % 3) - 1) * 0.05), seg: 4 });
    }
  }, { anim: 'sway' }),
  jerryCan: item('Jerrycan', 'metal', [0.38, 0.5, 0.18], ['#5f8f5a', '#d9a94a', '#4a9fe0'], (b, c) => {
    b.box(0.36, 0.4, 0.17, { y: 0.21, color: c, r: 0.045, finish: 'satin' });
    for (const s of [-1, 1]) b.box(0.03, 0.34, 0.012, { y: 0.21, z: 0.087, rz: s * 0.7, color: tint(c, -0.08), r: 0 });
    b.box(0.22, 0.03, 0.05, { x: -0.03, y: 0.48, color: c, r: 0.01 });
    for (const x of [-0.12, 0.06]) b.box(0.03, 0.07, 0.05, { x, y: 0.44, color: c, r: 0.008 });
    b.cyl(0.035, 0.035, 0.07, { x: 0.14, y: 0.44, rz: -0.4, color: '#4a4258', seg: 10 });
  }),
};

export const ORIENT: Record<string, ItemDef> = {
  stoneLantern: item('Stone Lantern', 'ceramic', [0.54, 1.14, 0.62], ['#c9c3cf', '#b8c4c0'], (b, c) => {
    b.cyl(0.22, 0.26, 0.12, { y: 0.06, color: c, seg: 6 });
    b.cyl(0.09, 0.12, 0.42, { y: 0.32, color: tint(c, 0.02), seg: 12 });
    b.cyl(0.22, 0.13, 0.1, { y: 0.57, color: c, seg: 6 });
    b.cyl(0.13, 0.13, 0.2, { y: 0.72, color: '#fff0c0', finish: 'glow', tag: 'glow', seg: 6 });
    for (let i = 0; i < 6; i++) b.box(0.04, 0.22, 0.04, { x: Math.cos(i * 1.047 + 0.52) * 0.14, y: 0.72, z: Math.sin(i * 1.047 + 0.52) * 0.14, color: c, r: 0 });
    b.cone(0.31, 0.2, { y: 0.92, color: tint(c, -0.04), seg: 6 });
    b.sphere(0.055, { y: 1.06, sy: 1.3, color: c, seg: 9 });
    b.sphere(0.1, { x: -0.12, y: 0.95, z: 0.1, sy: 0.3, color: '#8fbf7a', seg: 8 });
  }, { glow: true, light: '#ffd9a0' }),
  torii: item('Torii Gate', 'wood', [1.78, 1.82, 0.2], ['#e8503f', '#e2688a'], (b, c) => {
    for (const s of [-1, 1]) {
      b.cyl(0.055, 0.07, 1.6, { x: s * 0.58, y: 0.8, rz: s * 0.05, color: c, finish: 'satin', seg: 12 });
      b.cyl(0.085, 0.095, 0.14, { x: s * 0.62, y: 0.07, color: '#3f3a52', seg: 12 });
    }
    b.box(1.36, 0.1, 0.1, { y: 1.3, color: c, r: 0.02, finish: 'satin' });
    b.box(1.6, 0.1, 0.15, { y: 1.62, color: c, r: 0.02, finish: 'satin' });
    b.box(1.5, 0.09, 0.2, { y: 1.71, color: '#3f3a52', r: 0.02 });
    for (const s of [-1, 1]) b.box(0.26, 0.09, 0.2, { x: s * 0.76, y: 1.745, rz: s * 0.28, color: '#3f3a52', r: 0.02 });
    b.box(0.16, 0.24, 0.06, { y: 1.46, z: 0.03, color: PAL.gold, r: 0.015 });
  }),
  bamboo: item('Bamboo', 'plant', [0.84, 1.76, 0.7], ['#8fc46a', '#6fb88a'], (b, c) => {
    for (let i = 0; i < 6; i++) {
      const x = -0.22 + (i % 3) * 0.2 + (i > 2 ? 0.08 : 0);
      const z = i > 2 ? -0.1 : 0.08;
      const h = 1.3 + ((i * 5) % 4) * 0.15;
      b.cyl(0.03, 0.034, h, { x, y: h / 2, z, rz: (i - 2.5) * 0.016, color: tint(c, (i % 3) * 0.03 - 0.03), finish: 'satin', seg: 8 });
      for (let k = 1; k < 5; k++) b.torus(0.031, 0.007, { x, y: (h / 5) * k, z, rx: PI / 2, color: tint(c, 0.12), seg: 9 });
      for (let k = 0; k < 4; k++) leaf(b, x, h * (0.62 + k * 0.1), z, 0.26, k * 1.9 + i, 0.15, k % 2 ? '#7fbf5f' : '#a0d07a');
    }
    b.sphere(0.32, { y: 0, sy: 0.18, sz: 0.7, theta: [0, PI / 2], color: '#9a7a5a', seg: 12 });
  }, { anim: 'sway' }),
  taikoDrum: item('Taiko Drum', 'wood', [0.7, 0.98, 0.62], ['#c9503f', '#8a5a3f'], (b, c) => {
    for (const s of [-1, 1]) {
      b.box(0.07, 0.6, 0.5, { x: s * 0.3, y: 0.3, color: WOOD.walnut, r: 0.02 });
      b.box(0.1, 0.06, 0.62, { x: s * 0.3, y: 0.03, color: WOOD.walnut, r: 0.02 });
    }
    b.sphere(0.34, { y: 0.6, sx: 0.98, sy: 0.98, sz: 0.82, color: c, finish: 'gloss', seg: 20 });
    for (const s of [-1, 1]) {
      b.cyl(0.27, 0.27, 0.03, { y: 0.6, z: s * 0.235, rx: PI / 2, color: '#fff3dc', seg: 24 });
      for (let i = 0; i < 14; i++) b.sphere(0.014, { x: Math.cos(i * 0.449) * 0.28, y: 0.6 + Math.sin(i * 0.449) * 0.28, z: s * 0.215, color: PAL.gold, finish: 'metal', seg: 5 });
      b.cyl(0.018, 0.018, 0.4, { x: s * 0.07, y: 0.955, z: 0.02, rx: PI / 2, ry: s * 0.25, color: WOOD.birch, seg: 7 });
    }
  }),
  koiFlag: item('Carp Streamers', 'textile', [0.88, 2.12, 0.28], ['#ee5a5a', '#4a8fe0'], (b, c) => {
    b.cyl(0.12, 0.14, 0.08, { x: -0.3, y: 0.04, color: '#c9c3cf', seg: 12 });
    b.cyl(0.022, 0.026, 2.0, { x: -0.3, y: 1.0, color: WOOD.birch, seg: 8 });
    b.sphere(0.055, { x: -0.3, y: 2.05, color: PAL.gold, finish: 'metal', seg: 10 });
    [[1.78, '#4a4a6a', 0.68], [1.46, c, 0.6], [1.18, '#5fb0a0', 0.5]].forEach(([y, col, l]) => {
      const L = l as number;
      const k = col as string;
      const Y = y as number;
      b.cyl(0.09, 0.05, L * 0.75, { x: -0.24 + L * 0.42, y: Y, rz: PI / 2, color: k, finish: 'fabric', seg: 11 });
      b.torus(0.088, 0.012, { x: -0.24 + L * 0.05, y: Y, ry: PI / 2, color: WHITE, seg: 14 });
      for (let i = 0; i < 3; i++) b.cyl(0.092 - i * 0.01, 0.092 - i * 0.012, 0.022, { x: -0.24 + L * (0.28 + i * 0.15), y: Y, rz: PI / 2, color: WHITE, finish: 'fabric', seg: 11 });
      b.sphere(0.03, { x: -0.24 + L * 0.13, y: Y + 0.03, z: 0.075, sz: 0.5, color: WHITE, seg: 8 });
      b.sphere(0.015, { x: -0.24 + L * 0.13, y: Y + 0.03, z: 0.092, sz: 0.5, color: EYE, seg: 6 });
      for (const s of [-1, 1]) b.cone(0.055, 0.17, { x: -0.24 + L * 0.86, y: Y + s * 0.045, rz: PI / 2 + s * 0.4, sz: 0.4, color: k, finish: 'fabric', seg: 5 });
    });
  }, { anim: 'sway' }),
  wagasa: item('Paper Parasol', 'paper', [1.12, 1.6, 1.12], ['#ee6a7a', '#7a8fe0', '#ffb84a'], (b, c) => {
    b.cyl(0.14, 0.16, 0.08, { y: 0.04, color: WOOD.walnut, seg: 14 });
    b.cyl(0.018, 0.02, 1.4, { y: 0.72, color: '#c98a4a', seg: 8 });
    b.cone(0.56, 0.26, { y: 1.4, color: c, top: tint(c, 0.1), finish: 'satin', seg: 24 });
    b.cyl(0.34, 0.42, 0.065, { y: 1.42, color: WHITE, seg: 24, ...{ sy: 1 } });
    for (let i = 0; i < 12; i++) b.cyl(0.005, 0.005, 0.6, { x: Math.cos(i * 0.5236) * 0.28, y: 1.395, z: Math.sin(i * 0.5236) * 0.28, rz: Math.cos(i * 0.5236) * 1.13, rx: -Math.sin(i * 0.5236) * 1.13, color: tint(c, -0.12), seg: 4 });
    b.sphere(0.036, { y: 1.55, color: '#3f3a52', seg: 9 });
  }),
  zenGarden: item('Zen Garden', 'wood', [1.32, 0.28, 0.92], [WOOD.oak, WOOD.walnut], (b, c) => {
    b.box(1.32, 0.12, 0.92, { y: 0.06, color: c, r: 0.02 });
    b.box(1.2, 0.03, 0.8, { y: 0.115, color: '#f6ecd6', r: 0.01 });
    for (let i = 0; i < 3; i++) b.torus(0.16 + i * 0.075, 0.009, { x: 0.28, y: 0.131, z: 0.04, rx: PI / 2, color: '#e2d3b4', seg: 22 });
    for (let i = 0; i < 6; i++) b.box(0.5, 0.008, 0.012, { x: -0.32, y: 0.132, z: -0.3 + i * 0.12, color: '#e2d3b4', r: 0 });
    b.sphere(0.11, { x: 0.28, y: 0.16, z: 0.04, sy: 1.1, color: '#a9a3b8', seg: 8 });
    b.sphere(0.07, { x: 0.4, y: 0.14, z: 0.1, color: '#c3bccb', seg: 7 });
    b.sphere(0.09, { x: -0.42, y: 0.13, z: 0.22, sy: 0.7, color: '#8fbf7a', seg: 9 });
    b.cyl(0.01, 0.01, 0.4, { x: -0.3, y: 0.15, z: -0.22, rz: PI / 2 - 0.05, ry: 0.4, color: WOOD.honey, seg: 6 });
    b.box(0.02, 0.02, 0.14, { x: -0.1, y: 0.14, z: -0.3, ry: 0.4, color: WOOD.honey, r: 0 });
  }),
  daruma: item('Daruma', 'paper', [0.28, 0.3, 0.3], ['#e2463f', '#ffc23d', '#ff9fc0'], (b, c) => {
    b.sphere(0.135, { y: 0.15, sy: 1.1, color: c, finish: 'gloss', seg: 16 });
    b.sphere(0.095, { y: 0.185, z: 0.076, sz: 0.72, sy: 0.85, color: '#ffe9d6', finish: 'satin', seg: 13 });
    for (const s of [-1, 1]) {
      b.sphere(0.02, { x: s * 0.036, y: 0.195, z: 0.136, sz: 0.5, color: EYE, finish: 'gloss', seg: 9 });
      b.sphere(0.007, { x: s * 0.036 + 0.006, y: 0.203, z: 0.146, color: '#ffffff', seg: 5 });
      b.box(0.04, 0.01, 0.014, { x: s * 0.038, y: 0.232, z: 0.126, rz: s * 0.25, color: EYE, r: 0 });
      b.sphere(0.014, { x: s * 0.06, y: 0.165, z: 0.126, sz: 0.4, color: '#ff9fb8', seg: 7 });
      b.box(0.06, 0.012, 0.015, { x: s * 0.06, y: 0.06, z: 0.125, rz: s * 0.7, color: PAL.gold, r: 0 });
    }
    b.box(0.03, 0.09, 0.015, { y: 0.065, z: 0.132, color: PAL.gold, r: 0 });
  }, { mount: 'surface' }),
  waterBasin: item('Bamboo Fountain', 'ceramic', [0.68, 0.72, 0.62], ['#b8b2c4', '#a8bab0'], (b, c) => {
    b.lathe([[0.001, 0], [0.26, 0], [0.31, 0.12], [0.29, 0.34], [0.24, 0.34], [0.22, 0.26], [0.001, 0.26]], { z: 0.04, color: c, seg: 12 });
    b.cyl(0.235, 0.235, 0.015, { y: 0.3, z: 0.04, color: '#7fd0e8', finish: 'gloss', seg: 18 });
    b.cyl(0.036, 0.04, 0.72, { x: -0.28, y: 0.36, z: -0.18, color: '#8fc46a', seg: 9 });
    b.cyl(0.028, 0.03, 0.46, { x: -0.12, y: 0.62, z: -0.09, rz: 1.35, ry: -0.5, color: '#a0d07a', seg: 9 });
    b.cyl(0.012, 0.018, 0.24, { x: 0.05, y: 0.44, z: 0.0, color: '#c8f0fa', finish: 'gloss', seg: 7 });
    b.sphere(0.07, { x: 0.27, y: 0.05, z: 0.22, sy: 0.7, color: '#8fbf7a', seg: 8 });
  }),
};

export const DESERT: Record<string, ItemDef> = {
  camel: item('Camel', 'soft', [0.56, 1.38, 1.18], ['#e0b070', '#f2d8b0'], (b, c) => {
    b.sphere(0.5, { y: 0.78, sx: 0.48, sy: 0.46, sz: 0.82, color: c, finish: 'fabric', seg: 15 });
    for (const z of [-0.18, 0.14]) b.sphere(0.17, { y: 0.98, z, sy: 1.15, color: tint(c, 0.02), finish: 'fabric', seg: 11 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.cyl(0.055, 0.045, 0.62, { x: sx * 0.13, y: 0.31, z: sz * 0.25, color: tint(c, -0.05), finish: 'fabric', seg: 9 });
      b.sphere(0.065, { x: sx * 0.13, y: 0.03, z: sz * 0.25 + 0.02, sy: 0.5, color: tint(c, -0.14), seg: 8 });
    }
    b.tube([v3(0, 0.76, 0.34), v3(0, 0.74, 0.52), v3(0, 1.0, 0.56), v3(0, 1.2, 0.5)], 0.075, { color: c, finish: 'fabric', seg: 16 });
    b.sphere(0.115, { y: 1.24, z: 0.54, sz: 1.35, color: c, finish: 'fabric', seg: 12 });
    b.sphere(0.075, { y: 1.19, z: 0.65, color: tint(c, 0.06), finish: 'fabric', seg: 10 });
    eyes(b, 1.28, 0.62, 0.062, 0.018);
    for (const s of [-1, 1]) b.sphere(0.035, { x: s * 0.08, y: 1.33, z: 0.47, sx: 1.2, color: c, seg: 7 });
    b.box(0.5, 0.05, 0.42, { y: 0.93, z: -0.02, color: '#d8486a', r: 0.02, finish: 'fabric' });
    for (const s of [-1, 1]) {
      b.box(0.04, 0.32, 0.42, { x: s * 0.245, y: 0.78, z: -0.02, color: '#d8486a', r: 0.015, finish: 'fabric' });
      b.box(0.045, 0.05, 0.43, { x: s * 0.247, y: 0.7, z: -0.02, color: '#ffc23d', r: 0 });
      for (let i = 0; i < 4; i++) b.sphere(0.022, { x: s * 0.25, y: 0.61, z: -0.18 + i * 0.106, color: '#4fc0b0', seg: 6 });
    }
    b.box(0.3, 0.12, 0.22, { y: 1.08, z: -0.02, color: '#8a62c8', r: 0.05, finish: 'fabric' });
    b.cyl(0.014, 0.014, 0.3, { y: 0.72, z: -0.42, rx: 0.2, color: tint(c, -0.1), seg: 5 });
  }),
  desertTent: item('Desert Tent', 'textile', [1.92, 1.78, 1.92], ['#c9506a', '#4a8fb0', '#8a62c8'], (b, c) => {
    for (const x of [-0.85, 0.85]) for (const z of [-0.7, 0.7]) b.cyl(0.026, 0.03, 1.15, { x, y: 0.57, z, color: PAL.gold, finish: 'satin', seg: 8 });
    b.cyl(0.03, 0.03, 1.66, { y: 0.83, z: -0.05, color: PAL.gold, finish: 'satin', seg: 8 });
    b.cone(1.36, 0.6, { y: 1.42, ry: PI / 4, sz: 0.85, color: c, top: tint(c, 0.08), finish: 'fabric', seg: 4 });
    b.box(1.86, 1.1, 0.03, { y: 0.56, z: -0.72, color: tint(c, 0.1), r: 0, finish: 'fabric' });
    for (let i = 0; i < 6; i++) b.box(0.12, 1.1, 0.034, { x: -0.8 + i * 0.32, y: 0.56, z: -0.72, color: '#ffe6b0', r: 0, finish: 'fabric' });
    for (let i = 0; i < 12; i++) {
      b.cone(0.085, 0.16, { x: -0.86 + i * 0.1565, y: 1.09, z: 0.78, rx: PI, sz: 0.3, color: i % 2 ? '#ffd98a' : c, finish: 'fabric', seg: 6 });
      if (i % 2) b.sphere(0.02, { x: -0.86 + i * 0.1565, y: 1.0, z: 0.78, color: PAL.gold, seg: 6 });
    }
    for (const s of [-1, 1]) b.cone(0.13, 1.1, { x: s * 0.83, y: 0.56, z: 0.7, color: tint(c, 0.14), finish: 'fabric', seg: 8 });
    b.box(1.6, 0.04, 1.24, { y: 0.02, color: '#ffd98a', r: 0.01, finish: 'fabric' });
    b.box(1.4, 0.045, 1.04, { y: 0.0235, color: tint(c, -0.06), r: 0.01, finish: 'fabric' });
    for (const [x, z, col] of [[-0.5, -0.45, '#4fc0b0'], [0, -0.5, '#ffb02e'], [0.5, -0.45, '#ff8fae']] as const) b.box(0.4, 0.2, 0.22, { x, y: 0.15, z, color: col, r: 0.08, finish: 'fabric' });
    b.sphere(0.05, { y: 1.72, color: PAL.gold, finish: 'metal', seg: 9 });
  }),
  bigCactus: item('Big Cactus', 'plant', [0.84, 1.52, 0.44], ['#6fb87a', '#8fbf6a'], (b, c) => {
    const rib = (x: number, y0: number, y1: number, r: number) => {
      b.capsule(r, y1 - y0 - r * 2, { x, y: (y0 + y1) / 2, color: c, finish: 'satin' });
      for (let i = 0; i < 6; i++) b.capsule(r * 0.16, y1 - y0 - r * 2, { x: x + Math.cos(i * 1.047) * r * 0.94, y: (y0 + y1) / 2, z: Math.sin(i * 1.047) * r * 0.94, color: tint(c, 0.08) });
    };
    rib(0, -0.1, 1.42, 0.15);
    for (const [s, y] of [[-1, 0.52], [1, 0.72]] as const) {
      b.capsule(0.085, 0.16, { x: s * 0.2, y, rz: PI / 2, color: c, finish: 'satin' });
      rib(s * 0.32, y - 0.06, y + 0.48, 0.085);
    }
    b.sphere(0.055, { y: 1.45, color: '#ff8fae', finish: 'satin', seg: 9 });
    b.sphere(0.04, { x: -0.32, y: 1.02, color: '#ffd23d', finish: 'satin', seg: 8 });
    b.sphere(0.04, { x: 0.32, y: 1.22, color: '#ff8fae', finish: 'satin', seg: 8 });
    for (let i = 0; i < 4; i++) b.sphere(0.06, { x: Math.cos(i * 1.6) * 0.2, y: 0.02, z: Math.sin(i * 1.6) * 0.17, color: '#d9b98a', seg: 6 });
  }),
  magicLamp: item('Magic Lamp', 'metal', [0.44, 0.24, 0.22], [PAL.gold, '#c98a6a'], (b, c) => {
    b.lathe([[0.001, 0], [0.07, 0], [0.04, 0.03], [0.1, 0.07], [0.11, 0.1], [0.06, 0.14], [0.001, 0.15]], { color: c, finish: 'metal', seg: 18 });
    b.tube([v3(0.08, 0.1, 0), v3(0.17, 0.09, 0), v3(0.21, 0.15, 0)], 0.022, { color: c, finish: 'metal' });
    b.torus(0.05, 0.012, { x: -0.13, y: 0.11, color: c, finish: 'metal', seg: 14 });
    b.sphere(0.02, { y: 0.17, color: '#8a62d8', finish: 'gloss', seg: 9 });
    for (let i = 0; i < 3; i++) b.sphere(0.022 - i * 0.004, { x: 0.215 - i * 0.012, y: 0.185 + i * 0.022, color: ['#c8a8ff', '#ffc0e0', '#a8e0ff'][i], finish: 'fabric', seg: 7 });
  }, { mount: 'surface' }),
  clayPots: item('Clay Pots', 'ceramic', [0.7, 0.74, 0.58], ['#d98a5a', '#c9743a', '#e8b07a'], (b, c) => {
    b.lathe([[0.001, 0], [0.12, 0], [0.2, 0.2], [0.18, 0.38], [0.09, 0.5], [0.11, 0.58], [0.08, 0.58], [0.001, 0.5]], { x: -0.12, z: -0.06, color: c, seg: 18 });
    for (const y of [0.26, 0.33]) b.torus(0.197, 0.012, { x: -0.12, y, z: -0.06, rx: PI / 2, color: WHITE, seg: 20 });
    b.lathe([[0.001, 0], [0.09, 0], [0.15, 0.13], [0.13, 0.25], [0.07, 0.31], [0.09, 0.35], [0.001, 0.32]], { x: 0.2, z: 0.02, color: tint(c, 0.08), seg: 16 });
    b.torus(0.15, 0.011, { x: 0.2, y: 0.16, z: 0.02, rx: PI / 2, color: '#4fa8b0', seg: 18 });
    b.lathe([[0.001, 0], [0.07, 0], [0.11, 0.08], [0.09, 0.16], [0.001, 0.15]], { x: 0.02, z: 0.2, color: tint(c, -0.08), seg: 14 });
    for (let i = 0; i < 4; i++) b.cone(0.012, 0.22, { x: -0.12 + (i - 1.5) * 0.03, y: 0.62, z: -0.06, rz: (1.5 - i) * 0.25, color: '#d9bf62', seg: 4 });
  }),
  flyingCarpet: item('Flying Carpet', 'textile', [1.38, 0.52, 0.78], ['#8a5ad0', '#d8486a'], (b, c) => {
    for (let i = 0; i < 7; i++) {
      const x = -0.54 + i * 0.18;
      const y = 0.42 + Math.sin(i * 1.05) * 0.06;
      b.box(0.19, 0.035, 0.78, { x, y, rz: Math.cos(i * 1.05) * 0.32, color: i === 0 || i === 6 ? '#ffc23d' : c, r: 0.01, finish: 'fabric' });
      b.box(0.185, 0.04, 0.5, { x, y, rz: Math.cos(i * 1.05) * 0.32, color: i === 0 || i === 6 ? '#ffc23d' : tint(c, 0.12), r: 0.01, finish: 'fabric' });
    }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.cone(0.022, 0.1, { x: s * 0.64, y: 0.4, z: -0.32 + i * 0.16, rz: s * 0.5, rx: PI, color: PAL.gold, seg: 5 });
    b.shape(heartShape(0.26), 0.012, { x: 0, y: 0.42, rx: -PI / 2, color: '#ffc23d', bevel: 0 });
    for (let i = 0; i < 5; i++) b.sphere(0.09 + (i % 2) * 0.03, { x: -0.36 + i * 0.18, y: 0.1, z: (i % 2) * 0.12 - 0.06, sy: 0.7, color: '#ffffff', finish: 'fabric', seg: 9 });
  }, { anim: 'bob' }),
};
void INK;
void pyramid;
void post;
