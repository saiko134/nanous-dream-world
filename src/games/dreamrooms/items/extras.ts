/**
 * More for the walls, the floor and the storage: garlands, sconces, neon,
 * instruments, cat furniture, plants on stands, carts, low shelves… Together
 * with things.ts this lets every room fill up without repeating itself.
 */
import type { ItemDef } from '../itemTypes';
import { heartShape, starShape } from '../../../three/builder';
import { PAL, WOOD, flower, foliage, leaf, legs, puff, tint, v3 } from './kit';

const INK = '#3a2f55';
const wall = (d: Omit<ItemDef, 'mount'>): ItemDef => ({ ...d, mount: 'wall' });
const flat = (d: Omit<ItemDef, 'mount'>): ItemDef => ({ ...d, mount: 'flat' });

export const WALL_DECOR: Record<string, ItemDef> = {
  bunting: wall({
    name: 'Bunting',
    mat: 'textile',
    size: [1.3, 0.34, 0.05],
    colors: [PAL.rose, PAL.sky, PAL.mint],
    build(b, c) {
      const y = (x: number) => 0.31 - 0.1 * (1 - (x / 0.63) ** 2);
      b.tube([v3(-0.63, y(-0.63), 0), v3(-0.32, y(-0.32), 0), v3(0, y(0), 0), v3(0.32, y(0.32), 0), v3(0.63, y(0.63), 0)], 0.007, { color: '#fffaf0', seg: 16 });
      const cols = [c, PAL.butter, '#ffffff', PAL.lav, tint(c, 0.08), PAL.peach, PAL.mint];
      for (let i = 0; i < 7; i++) {
        const x = -0.51 + i * 0.17;
        b.cone(0.078, 0.19, { x, y: y(x) - 0.1, rx: Math.PI, sz: 0.12, color: cols[i], finish: 'fabric', seg: 4 });
      }
    },
  }),
  stringLights: wall({
    name: 'String Lights',
    mat: 'glass',
    size: [1.4, 0.32, 0.08],
    glow: true,
    colors: ['#ffd98a', '#ffb3cf', '#a9dcff'],
    build(b, c) {
      const y = (x: number) => 0.28 - 0.1 * (1 - ((Math.abs(x) - 0.34) / 0.34) ** 2);
      const pts = [];
      for (let i = 0; i <= 12; i++) pts.push(v3(-0.68 + (i / 12) * 1.36, y(-0.68 + (i / 12) * 1.36), 0));
      b.tube(pts, 0.006, { color: INK, seg: 30 });
      for (let i = 0; i < 9; i++) {
        const x = -0.6 + i * 0.15;
        b.cyl(0.012, 0.012, 0.03, { x, y: y(x) - 0.02, color: PAL.gold, finish: 'metal', seg: 6 });
        b.sphere(0.032, { x, y: y(x) - 0.06, sy: 1.25, color: i % 3 === 1 ? '#fff3d6' : c, finish: 'glow', tag: 'glow', seg: 9 });
      }
    },
  }),
  boxShelf: wall({
    name: 'Box Shelf',
    mat: 'wood',
    size: [0.62, 0.52, 0.28],
    surfaces: [0.04, 0.52],
    colors: [WOOD.oak, WOOD.white, PAL.blush, PAL.sky],
    build(b, c) {
      for (const y of [0.02, 0.5]) b.box(0.62, 0.04, 0.26, { y, color: c, r: 0.008 });
      for (const sx of [-1, 1]) b.box(0.04, 0.48, 0.26, { x: sx * 0.29, y: 0.26, color: c, r: 0.008 });
      b.box(0.55, 0.45, 0.015, { y: 0.26, z: -0.1, color: '#fff4e4', r: 0 });
      b.box(0.55, 0.006, 0.23, { y: 0.043, color: '#fff4e4', r: 0 });
      for (const sx of [-1, 1]) b.box(0.006, 0.44, 0.23, { x: sx * 0.268, y: 0.26, color: '#f3e2cf', r: 0 });
    },
  }),
  cuckoo: wall({
    name: 'Cuckoo Clock',
    mat: 'wood',
    size: [0.46, 0.8, 0.2],
    colors: [WOOD.walnut, PAL.mint, PAL.rose],
    build(b, c) {
      b.box(0.3, 0.32, 0.14, { y: 0.5, color: c, r: 0.01 });
      for (const sx of [-1, 1]) b.box(0.3, 0.035, 0.19, { x: sx * 0.1, y: 0.705, rz: -sx * 0.75, color: tint(c, -0.1), r: 0.008 });
      b.cyl(0.095, 0.095, 0.012, { y: 0.47, z: 0.074, rx: Math.PI / 2, color: '#fffaf0', seg: 20 });
      b.box(0.012, 0.06, 0.006, { y: 0.495, z: 0.084, color: INK, r: 0 });
      b.box(0.045, 0.012, 0.006, { x: 0.02, y: 0.47, z: 0.084, color: INK, r: 0 });
      b.box(0.07, 0.07, 0.01, { y: 0.63, z: 0.075, color: INK, r: 0 });
      b.sphere(0.024, { y: 0.625, z: 0.088, color: PAL.butter, seg: 8 });
      for (const sx of [-1, 1]) {
        b.cyl(0.003, 0.003, 0.3, { x: sx * 0.06, y: 0.2, z: 0.02, color: PAL.gold, finish: 'metal', seg: 4 });
        b.capsule(0.02, 0.05, { x: sx * 0.06, y: 0.07 + (sx > 0 ? 0.04 : 0), z: 0.02, color: PAL.gold, finish: 'metal' });
        leaf(b, sx * 0.1, 0.35, 0.07, 0.16, sx * 1.4, 0.1, PAL.leaf);
      }
      b.cyl(0.045, 0.045, 0.012, { y: 0.22, z: 0.01, rx: Math.PI / 2, color: PAL.gold, finish: 'metal', seg: 14 });
    },
  }),
  wallPlant: wall({
    name: 'Hanging Planter',
    mat: 'ceramic',
    size: [0.46, 0.7, 0.3],
    colors: ['#ffffff', PAL.terracotta, PAL.mint],
    build(b, c) {
      b.box(0.04, 0.22, 0.03, { y: 0.55, z: -0.13, color: PAL.gold, finish: 'metal', r: 0 });
      b.cyl(0.13, 0.09, 0.17, { y: 0.44, color: c, finish: 'gloss', seg: 18 });
      foliage(b, 0.11, { y: 0.56, n: 6, color: PAL.leaf });
      for (let i = 0; i < 5; i++) {
        const x = -0.16 + i * 0.08;
        const h = 0.3 + ((i * 7) % 3) * 0.05;
        for (let k = 0; k < 4; k++) b.sphere(0.035 - k * 0.004, { x: x + Math.sin(k + i) * 0.02, y: 0.5 - ((k + 0.6) / 4) * h, z: 0.09 - Math.abs(i - 2) * 0.015, sz: 0.5, color: k % 2 ? PAL.leaf : PAL.leafD, seg: 7 });
      }
    },
  }),
  dreamcatcher: wall({
    name: 'Dream Catcher',
    mat: 'textile',
    size: [0.46, 0.86, 0.06],
    colors: [PAL.lav, PAL.blush, PAL.mint],
    build(b, c) {
      b.torus(0.2, 0.016, { y: 0.62, color: c, finish: 'fabric', seg: 28 });
      for (let i = 0; i < 6; i++) b.cyl(0.003, 0.003, 0.38, { y: 0.62, rz: (i / 6) * Math.PI, color: '#fffaf0', seg: 4 });
      for (const r of [0.07, 0.13]) b.torus(r, 0.003, { y: 0.62, color: '#fffaf0', seg: 6 });
      b.sphere(0.022, { y: 0.62, z: 0.01, color: PAL.gold, finish: 'metal', seg: 8 });
      for (const [x, h] of [[-0.12, 0.2], [0, 0.28], [0.12, 0.2]] as const) {
        b.cyl(0.004, 0.004, h, { x, y: 0.44 - h / 2 + Math.abs(x) * 0.3, color: '#fffaf0', seg: 4 });
        b.sphere(0.015, { x, y: 0.4 - h * 0.4, color: PAL.gold, finish: 'metal', seg: 6 });
        b.sphere(0.045, { x, y: 0.46 - h, sx: 0.5, sy: 1.6, sz: 0.15, color: tint(c, x === 0 ? 0.05 : 0.12), finish: 'fabric', seg: 8 });
      }
    },
  }),
  moonPhases: wall({
    name: 'Moon Phases',
    mat: 'metal',
    size: [1.3, 0.3, 0.05],
    glow: true,
    colors: ['#ffe9a8', '#e6dcff'],
    build(b, c) {
      b.cyl(0.005, 0.005, 1.26, { y: 0.15, z: -0.01, rz: Math.PI / 2, color: PAL.gold, finish: 'metal', seg: 5 });
      [0.065, 0.085, 0.13, 0.085, 0.065].forEach((r, i) => {
        const x = (i - 2) * 0.27;
        b.cyl(r, r, 0.02, { x, y: 0.15, rx: Math.PI / 2, color: '#4b3a8c', seg: 20 });
        const k = Math.abs(i - 2);
        b.cyl(r * 0.92, r * 0.92, 0.022, { x: x + (i - 2) * r * 0.0, y: 0.15, z: 0.003, rx: Math.PI / 2, sx: k === 0 ? 1 : k === 1 ? 0.6 : 0.3, color: c, finish: 'glow', tag: 'glow', seg: 18 });
      });
    },
  }),
  sconce: wall({
    name: 'Wall Lamp',
    mat: 'metal',
    size: [0.28, 0.46, 0.28],
    glow: true,
    light: '#ffd9a0',
    colors: [PAL.gold, PAL.rose, PAL.mint],
    build(b, c) {
      b.cyl(0.06, 0.06, 0.02, { y: 0.18, z: -0.12, rx: Math.PI / 2, color: c, finish: 'metal', seg: 16 });
      b.tube([v3(0, 0.18, -0.11), v3(0, 0.12, -0.03), v3(0, 0.17, 0.02)], 0.012, { color: c, finish: 'metal', seg: 10 });
      b.cyl(0.05, 0.03, 0.03, { y: 0.19, z: 0.02, color: c, finish: 'metal', seg: 12 });
      b.cyl(0.07, 0.12, 0.2, { y: 0.32, z: 0.02, color: '#fff0d6', finish: 'glow', tag: 'glow', seg: 18, open: true });
      b.sphere(0.04, { y: 0.29, z: 0.02, color: '#fff6d8', finish: 'glow', tag: 'glow', seg: 8 });
    },
  }),
  macrame: wall({
    name: 'Macramé',
    mat: 'textile',
    size: [0.66, 0.8, 0.06],
    colors: ['#fff1dc', PAL.blush, PAL.sage],
    build(b, c) {
      b.cyl(0.014, 0.014, 0.64, { y: 0.74, rz: Math.PI / 2, color: WOOD.oak, seg: 8 });
      for (const s of [-1, 1]) b.sphere(0.022, { x: s * 0.31, y: 0.74, color: PAL.gold, finish: 'metal', seg: 8 });
      for (let i = 0; i < 11; i++) {
        const x = -0.25 + i * 0.05;
        const k = 1 - Math.abs(i - 5) / 5;
        const h = 0.3 + k * 0.34;
        b.cyl(0.013, 0.013, h, { x, y: 0.73 - h / 2, color: i % 2 ? c : tint(c, -0.05), finish: 'fabric', seg: 6 });
        b.cone(0.018, 0.05, { x, y: 0.73 - h - 0.015, color: tint(c, -0.08), finish: 'fabric', seg: 6 });
      }
      for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) b.sphere(0.02, { x: (i - (4 - r) / 2) * 0.1, y: 0.6 - r * 0.09, z: 0.015, color: tint(c, 0.04), finish: 'fabric', seg: 6 });
    },
  }),
  coatHooks: wall({
    name: 'Coat Hooks',
    mat: 'wood',
    size: [0.95, 0.66, 0.18],
    colors: [WOOD.oak, WOOD.white, PAL.mint],
    build(b, c) {
      b.box(0.94, 0.12, 0.03, { y: 0.58, z: -0.07, color: c, r: 0.01 });
      for (let i = 0; i < 4; i++) {
        b.cyl(0.01, 0.01, 0.07, { x: -0.36 + i * 0.24, y: 0.57, z: -0.03, rx: 1.3, color: PAL.gold, finish: 'metal', seg: 6 });
        b.sphere(0.02, { x: -0.36 + i * 0.24, y: 0.585, z: 0.005, color: PAL.gold, finish: 'metal', seg: 8 });
      }
      b.box(0.2, 0.42, 0.07, { x: -0.36, y: 0.33, color: PAL.sky, r: 0.03, finish: 'fabric' });
      b.sphere(0.1, { x: -0.12, y: 0.5, z: 0.03, sy: 0.7, sz: 0.5, color: PAL.butter, finish: 'fabric', seg: 12 });
      b.torus(0.1, 0.014, { x: 0.12, y: 0.46, sy: 1.2, color: PAL.berry, finish: 'fabric', seg: 16 });
      b.box(0.18, 0.18, 0.06, { x: 0.12, y: 0.26, color: PAL.berry, r: 0.03, finish: 'fabric' });
      b.capsule(0.03, 0.34, { x: 0.35, y: 0.36, color: PAL.lav, finish: 'fabric' });
      b.capsule(0.03, 0.24, { x: 0.4, y: 0.41, z: 0.02, color: tint(PAL.lav, 0.06), finish: 'fabric' });
    },
  }),
  corkBoard: wall({
    name: 'Memory Board',
    mat: 'wood',
    size: [0.86, 0.64, 0.05],
    colors: [WOOD.white, WOOD.oak, PAL.sky],
    build(b, c) {
      b.box(0.86, 0.64, 0.03, { y: 0.32, color: c, r: 0.012 });
      b.box(0.78, 0.56, 0.01, { y: 0.32, z: 0.017, color: '#e2b88a', r: 0 });
      ([[-0.25, 0.42, 0.18, 0.16, '#ffffff', 0.1], [0.02, 0.45, 0.14, 0.18, PAL.butter, -0.08], [0.26, 0.4, 0.18, 0.14, '#dff0ff', 0.06], [-0.22, 0.18, 0.16, 0.16, PAL.blush, -0.1], [0.05, 0.2, 0.2, 0.15, '#ffffff', 0.05], [0.28, 0.18, 0.13, 0.17, PAL.mint, -0.06]] as const).forEach(([x, y, w, h, col, r], i) => {
        b.box(w, h, 0.006, { x, y, z: 0.026, rz: r, color: col, r: 0 });
        b.sphere(0.013, { x, y: y + h * 0.4, z: 0.034, color: [PAL.berry, PAL.sky, PAL.gold][i % 3], finish: 'gloss', seg: 6 });
        if (i % 2 === 0) b.shape(heartShape(0.06), 0.004, { x, y: y - 0.01, z: 0.031, rz: r, color: PAL.rose, bevel: 0 });
      });
    },
  }),
  butterflies: wall({
    name: 'Paper Butterflies',
    mat: 'paper',
    size: [0.8, 0.76, 0.08],
    colors: [PAL.sky, PAL.rose, PAL.lav],
    build(b, c) {
      ([[-0.26, 0.16, 1.1, 0.5], [0.02, 0.32, 1.35, -0.2], [0.28, 0.22, 0.9, -0.6], [-0.2, 0.52, 1, 0.3], [0.2, 0.6, 1.2, -0.3]] as const).forEach(([x, y, s, r], i) => {
        const col = i % 2 ? tint(c, 0.08) : c;
        for (const sx of [-1, 1]) {
          b.sphere(0.07 * s, { x: x + sx * 0.055 * s * Math.cos(r), y: y + 0.025 * s + sx * 0.055 * s * Math.sin(r), z: 0.012, rz: r + sx * 0.6, sx: 1, sy: 0.7, sz: 0.1, color: col, finish: 'satin', seg: 10 });
          b.sphere(0.045 * s, { x: x + sx * 0.04 * s * Math.cos(r), y: y - 0.04 * s + sx * 0.04 * s * Math.sin(r), z: 0.012, sz: 0.1, color: tint(col, -0.07), finish: 'satin', seg: 8 });
        }
        b.capsule(0.009 * s, 0.09 * s, { x, y, z: 0.02, rz: r, color: INK });
      });
    },
  }),
  wreath: wall({
    name: 'Flower Wreath',
    mat: 'textile',
    size: [0.62, 0.64, 0.14],
    colors: [PAL.rose, PAL.butter, PAL.lav],
    build(b, c) {
      b.torus(0.22, 0.032, { y: 0.32, color: '#a98a5e', finish: 'fabric', seg: 24 });
      for (let i = 0; i < 18; i++) {
        const t = (i / 18) * Math.PI * 2;
        b.sphere(0.05, { x: Math.cos(t) * 0.23, y: 0.32 + Math.sin(t) * 0.23, z: 0.02, rz: t + 0.7, sy: 0.5, sz: 0.5, color: i % 2 ? PAL.leaf : PAL.leafD, seg: 7 });
      }
      for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2 + 0.3;
        for (let k = 0; k < 5; k++) b.sphere(0.022, { x: Math.cos(t) * 0.22 + Math.cos(k * 1.257) * 0.025, y: 0.32 + Math.sin(t) * 0.22 + Math.sin(k * 1.257) * 0.025, z: 0.05, sz: 0.5, color: i % 2 ? c : tint(c, 0.12), seg: 6 });
        b.sphere(0.014, { x: Math.cos(t) * 0.22, y: 0.32 + Math.sin(t) * 0.22, z: 0.062, color: PAL.butter, seg: 6 });
      }
    },
  }),
  tapestry: wall({
    name: 'Tapestry',
    mat: 'textile',
    size: [0.8, 1.1, 0.06],
    colors: ['#7a5ad8', PAL.berry, '#3f8f7a'],
    build(b, c) {
      b.cyl(0.018, 0.018, 0.78, { y: 1.06, rz: Math.PI / 2, color: PAL.gold, finish: 'metal', seg: 8 });
      b.box(0.68, 0.94, 0.012, { y: 0.58, color: c, r: 0, finish: 'fabric' });
      b.box(0.58, 0.84, 0.006, { y: 0.58, z: 0.009, color: tint(c, 0.12), r: 0, finish: 'fabric' });
      b.cyl(0.15, 0.15, 0.008, { y: 0.68, z: 0.014, rx: Math.PI / 2, color: PAL.butter, seg: 22 });
      b.cyl(0.13, 0.13, 0.01, { x: 0.05, y: 0.71, z: 0.016, rx: Math.PI / 2, color: tint(c, 0.12), seg: 20 });
      for (const [x, y, r] of [[-0.18, 0.88, 0.04], [0.19, 0.86, 0.03], [-0.19, 0.42, 0.03], [0.17, 0.4, 0.045], [0, 0.32, 0.035]] as const) b.shape(starShape(r, r * 0.4, 4), 0.006, { x, y, z: 0.016, color: '#fff3c8', bevel: 0 });
      for (let i = 0; i < 9; i++) b.cone(0.022, 0.07, { x: -0.3 + i * 0.075, y: 0.075, rx: Math.PI, color: PAL.gold, seg: 6 });
    },
  }),
  guitarWall: wall({
    name: 'Ukulele',
    mat: 'wood',
    size: [0.4, 1.02, 0.12],
    colors: [WOOD.honey, PAL.sky, PAL.rose],
    build(b, c) {
      b.cyl(0.19, 0.19, 0.07, { y: 0.2, rx: Math.PI / 2, color: c, finish: 'gloss', seg: 22 });
      b.cyl(0.145, 0.145, 0.07, { y: 0.41, rx: Math.PI / 2, color: c, finish: 'gloss', seg: 20 });
      b.cyl(0.055, 0.055, 0.004, { y: 0.35, z: 0.038, rx: Math.PI / 2, color: '#4a2e24', seg: 16 });
      b.torus(0.062, 0.007, { y: 0.35, z: 0.038, color: '#fff1d6', seg: 18 });
      b.box(0.055, 0.42, 0.035, { y: 0.72, z: 0.02, color: WOOD.walnut, r: 0.006 });
      b.box(0.085, 0.12, 0.03, { y: 0.955, z: 0.015, color: c, r: 0.01 });
      b.box(0.12, 0.025, 0.02, { y: 0.16, z: 0.042, color: WOOD.walnut, r: 0 });
      for (let i = 0; i < 4; i++) {
        b.cyl(0.002, 0.002, 0.76, { x: -0.018 + i * 0.012, y: 0.54, z: 0.05, color: '#ffffff', seg: 3 });
        b.sphere(0.012, { x: (i % 2 ? 1 : -1) * 0.05, y: 0.925 + Math.floor(i / 2) * 0.05, z: 0.015, color: PAL.gold, finish: 'metal', seg: 6 });
      }
    },
  }),
  panRack: wall({
    name: 'Pan Rack',
    mat: 'metal',
    size: [1.0, 0.52, 0.16],
    colors: ['#e08a5a', PAL.mint, PAL.rose],
    build(b, c) {
      b.cyl(0.013, 0.013, 0.98, { y: 0.47, rz: Math.PI / 2, color: INK, finish: 'metal', seg: 8 });
      for (const s of [-1, 1]) b.box(0.04, 0.05, 0.08, { x: s * 0.44, y: 0.47, z: -0.04, color: INK, r: 0 });
      ([[-0.33, 0.12, c], [-0.03, 0.1, tint(c, 0.06)], [0.23, 0.08, tint(c, -0.05)]] as const).forEach(([x, r, col]) => {
        b.box(0.028, 0.18, 0.016, { x, y: 0.38, z: 0.02, color: WOOD.walnut, r: 0 });
        b.cyl(r, r * 0.86, 0.045, { x, y: 0.3 - r, z: 0.025, rx: Math.PI / 2, color: col, finish: 'metal', seg: 20 });
        b.cyl(r * 0.84, r * 0.84, 0.01, { x, y: 0.3 - r, z: 0.045, rx: Math.PI / 2, color: tint(col, -0.12), finish: 'metal', seg: 18 });
      });
      b.box(0.014, 0.26, 0.01, { x: 0.38, y: 0.32, z: 0.02, color: PAL.silver, finish: 'metal', r: 0 });
      b.sphere(0.04, { x: 0.38, y: 0.17, z: 0.025, sy: 1.1, sz: 0.5, color: PAL.silver, finish: 'metal', seg: 10 });
      b.box(0.014, 0.22, 0.01, { x: 0.46, y: 0.34, z: 0.02, color: WOOD.honey, r: 0 });
      b.box(0.05, 0.08, 0.012, { x: 0.46, y: 0.2, z: 0.02, color: WOOD.honey, r: 0.004 });
    },
  }),
  towelRail: wall({
    name: 'Towel Rail',
    mat: 'textile',
    size: [0.76, 0.62, 0.14],
    colors: [PAL.mint, PAL.rose, PAL.lilac],
    build(b, c) {
      b.cyl(0.014, 0.014, 0.74, { y: 0.56, z: 0.02, rz: Math.PI / 2, color: PAL.gold, finish: 'metal', seg: 8 });
      for (const s of [-1, 1]) b.cyl(0.02, 0.028, 0.09, { x: s * 0.33, y: 0.56, z: -0.02, rx: Math.PI / 2, color: PAL.gold, finish: 'metal', seg: 10 });
      b.box(0.3, 0.52, 0.045, { x: -0.13, y: 0.31, z: 0.025, color: c, r: 0.015, seg: 1, finish: 'fabric' });
      b.box(0.31, 0.03, 0.05, { x: -0.13, y: 0.13, z: 0.025, color: '#ffffff', r: 0, finish: 'fabric' });
      b.box(0.31, 0.015, 0.05, { x: -0.13, y: 0.18, z: 0.025, color: tint(c, -0.1), r: 0, finish: 'fabric' });
      b.box(0.2, 0.34, 0.045, { x: 0.19, y: 0.4, z: 0.025, color: '#fffaf0', r: 0.015, seg: 1, finish: 'fabric' });
      b.shape(heartShape(0.08), 0.006, { x: 0.19, y: 0.36, z: 0.052, color: c, bevel: 0 });
    },
  }),
  shipWheel: wall({
    name: 'Ship Wheel',
    mat: 'wood',
    size: [0.78, 0.78, 0.1],
    colors: [WOOD.oak, PAL.sky, WOOD.walnut],
    build(b, c) {
      b.torus(0.25, 0.03, { y: 0.39, color: c, seg: 28 });
      b.torus(0.25, 0.012, { y: 0.39, z: 0.028, color: PAL.gold, finish: 'metal', seg: 28 });
      b.cyl(0.06, 0.06, 0.06, { y: 0.39, rx: Math.PI / 2, color: PAL.gold, finish: 'metal', seg: 14 });
      for (let i = 0; i < 4; i++) {
        const t = (i / 4) * Math.PI;
        b.cyl(0.014, 0.014, 0.66, { y: 0.39, rz: t, color: c, seg: 8 });
        for (const s of [-1, 1]) b.capsule(0.022, 0.05, { x: s * Math.sin(t) * -0.335, y: 0.39 + s * Math.cos(t) * 0.335, rz: t, color: tint(c, -0.06) });
      }
    },
  }),
  shield: wall({
    name: 'Royal Shield',
    mat: 'metal',
    size: [0.6, 0.72, 0.12],
    colors: [PAL.bord, '#4b3a8c', '#3f8f7a'],
    build(b, c) {
      for (const s of [-1, 1]) {
        b.box(0.03, 0.74, 0.012, { x: 0, y: 0.36, z: -0.03, rz: s * 0.72, color: PAL.silver, finish: 'metal', r: 0 });
        b.box(0.14, 0.025, 0.03, { x: s * 0.17, y: 0.16, z: -0.03, rz: s * 0.72, color: PAL.gold, finish: 'metal', r: 0 });
      }
      b.sphere(0.23, { y: 0.38, sy: 1.2, sz: 0.22, color: PAL.gold, finish: 'metal', seg: 20 });
      b.sphere(0.2, { y: 0.38, z: 0.012, sy: 1.2, sz: 0.24, color: c, finish: 'gloss', seg: 18 });
      b.sphere(0.07, { y: 0.37, z: 0.055, sz: 0.25, color: PAL.gold, finish: 'metal', seg: 12 });
      for (const sx of [-1, 1]) b.cone(0.03, 0.06, { x: sx * 0.042, y: 0.445, z: 0.055, sz: 0.4, color: PAL.gold, finish: 'metal', seg: 6 });
    },
  }),
  wallFan: wall({
    name: 'Big Paper Fan',
    mat: 'paper',
    size: [1.0, 0.56, 0.06],
    colors: ['#f08aa0', '#6fa8d8', PAL.sage],
    build(b, c) {
      for (let i = 0; i < 13; i++) {
        const t = -1.32 + i * 0.22;
        b.box(0.108, 0.3, 0.008, { x: Math.sin(t) * 0.32, y: 0.05 + Math.cos(t) * 0.32, z: (i % 2) * 0.01, rz: -t, color: i % 2 ? c : tint(c, 0.08), r: 0 });
        b.box(0.014, 0.2, 0.012, { x: Math.sin(t) * 0.11, y: 0.05 + Math.cos(t) * 0.11, rz: -t, color: WOOD.dark, r: 0 });
      }
      b.sphere(0.03, { y: 0.05, z: 0.01, color: PAL.gold, finish: 'metal', seg: 8 });
      for (const [x, y, r] of [[-0.18, 0.33, 0.055], [0.0, 0.42, 0.06], [0.2, 0.3, 0.05]] as const) {
        for (let k = 0; k < 5; k++) b.sphere(r * 0.42, { x: x + Math.cos(k * 1.257) * r * 0.5, y: y + Math.sin(k * 1.257) * r * 0.5, z: 0.024, sz: 0.2, color: '#fff6f2', seg: 6 });
        b.sphere(r * 0.25, { x, y, z: 0.028, color: PAL.butter, seg: 6 });
      }
    },
  }),
  records: wall({
    name: 'Wall Records',
    mat: 'wood',
    size: [0.9, 0.62, 0.05],
    colors: [PAL.rose, PAL.mint, PAL.butter],
    build(b, c) {
      ([[-0.29, 0.42, 0.16, c], [0.04, 0.44, 0.17, PAL.sky], [0.32, 0.38, 0.12, PAL.butter], [-0.12, 0.14, 0.13, PAL.lav], [0.18, 0.14, 0.13, PAL.peach]] as const).forEach(([x, y, r, col]) => {
        b.cyl(r, r, 0.012, { x, y, rx: Math.PI / 2, color: '#241c30', finish: 'gloss', seg: 24 });
        b.torus(r * 0.7, 0.002, { x, y, z: 0.007, color: '#5a4a78', seg: 20 });
        b.cyl(r * 0.38, r * 0.38, 0.016, { x, y, z: 0.001, rx: Math.PI / 2, color: col, seg: 16 });
      });
    },
  }),
  neonStar: wall({
    name: 'Neon Star',
    mat: 'glass',
    size: [0.66, 0.64, 0.07],
    glow: true,
    light: '#ffc8e4',
    colors: ['#ff8fc4', '#8fe0ff', '#ffe07a'],
    build(b, c) {
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 0.14 : 0.3;
        const t = (i / 10) * Math.PI * 2 + Math.PI / 2;
        pts.push(v3(Math.cos(t) * r, 0.31 + Math.sin(t) * r, 0.01));
      }
      b.tube(pts, 0.014, { color: c, finish: 'glow', tag: 'glow', closed: true, seg: 60 });
      b.tube([v3(-0.07, 0.29, 0.01), v3(0, 0.25, 0.01), v3(0.07, 0.29, 0.01)], 0.01, { color: '#fff3c8', finish: 'glow', tag: 'glow', seg: 10 });
      for (const sx of [-1, 1]) b.sphere(0.018, { x: sx * 0.055, y: 0.36, z: 0.01, color: '#fff3c8', finish: 'glow', tag: 'glow', seg: 8 });
    },
  }),
  plateWall: wall({
    name: 'Painted Plates',
    mat: 'ceramic',
    size: [0.86, 0.72, 0.06],
    colors: ['#6f9fe0', PAL.rose, PAL.sage],
    build(b, c) {
      ([[-0.24, 0.5, 0.17], [0.13, 0.52, 0.15], [-0.1, 0.18, 0.15], [0.25, 0.22, 0.17], [-0.36, 0.2, 0.09]] as const).forEach(([x, y, r], i) => {
        b.cyl(r, r * 0.8, 0.022, { x, y, rx: Math.PI / 2, color: '#fffdf8', finish: 'gloss', seg: 24 });
        b.torus(r * 0.86, 0.008, { x, y, z: 0.012, color: c, finish: 'gloss', seg: 24 });
        if (i % 2) b.shape(heartShape(r * 0.7), 0.006, { x, y, z: 0.014, color: c, bevel: 0 });
        else for (let k = 0; k < 5; k++) b.sphere(r * 0.2, { x: x + Math.cos(k * 1.257) * r * 0.28, y: y + Math.sin(k * 1.257) * r * 0.28, z: 0.012, sz: 0.2, color: tint(c, 0.05), seg: 7 });
      });
    },
  }),
  posterMountain: wall({
    name: 'Mountain Poster',
    mat: 'paper',
    size: [0.56, 0.76, 0.05],
    colors: ['#a9d8f5', '#ffc9b0', '#c9b8f5'],
    build(b, c) {
      b.box(0.56, 0.76, 0.03, { y: 0.38, color: WOOD.white, r: 0.01 });
      b.box(0.48, 0.68, 0.006, { y: 0.38, z: 0.017, color: c, r: 0 });
      b.cyl(0.075, 0.075, 0.004, { x: 0.09, y: 0.57, z: 0.021, rx: Math.PI / 2, color: '#fff3b8', seg: 18 });
      b.cone(0.17, 0.32, { x: -0.06, y: 0.31, z: 0.02, sz: 0.04, color: '#7d6bb0', seg: 4 });
      b.cone(0.055, 0.1, { x: -0.06, y: 0.42, z: 0.023, sz: 0.08, color: '#ffffff', seg: 4 });
      b.cone(0.13, 0.24, { x: 0.1, y: 0.25, z: 0.023, sz: 0.04, color: '#9d8bd0', seg: 4 });
      b.box(0.48, 0.13, 0.008, { y: 0.105, z: 0.02, color: '#6fae8a', r: 0 });
    },
  }),
  posterPlanet: wall({
    name: 'Planet Poster',
    mat: 'paper',
    size: [0.56, 0.76, 0.05],
    colors: ['#3b3468', '#1f3f5c', '#5a2f5c'],
    build(b, c) {
      b.box(0.56, 0.76, 0.03, { y: 0.38, color: '#fffaf0', r: 0.01 });
      b.box(0.48, 0.68, 0.006, { y: 0.38, z: 0.017, color: c, r: 0 });
      b.sphere(0.115, { y: 0.41, z: 0.02, sz: 0.12, color: PAL.peach, top: PAL.rose, seg: 16 });
      b.torus(0.17, 0.01, { y: 0.41, z: 0.024, rz: 0.35, sy: 0.28, color: PAL.butter, seg: 26 });
      for (const [x, y, r] of [[-0.15, 0.62, 0.028], [0.14, 0.64, 0.02], [0.16, 0.2, 0.026], [-0.14, 0.17, 0.02], [0.02, 0.12, 0.014]] as const) b.shape(starShape(r, r * 0.42, 4), 0.004, { x, y, z: 0.022, color: '#fff3c8', bevel: 0 });
    },
  }),
  posterCat: wall({
    name: 'Portrait of Duddley',
    mat: 'paper',
    size: [0.62, 0.78, 0.06],
    colors: [PAL.gold, PAL.rose, WOOD.white],
    build(b, c) {
      b.box(0.62, 0.78, 0.035, { y: 0.39, color: c, r: 0.02, finish: 'satin' });
      b.box(0.5, 0.66, 0.006, { y: 0.39, z: 0.02, color: '#cfe8ff', r: 0 });
      b.sphere(0.17, { y: 0.17, z: 0.022, sy: 0.75, sz: 0.08, color: '#2c2440', seg: 16 });
      b.sphere(0.135, { y: 0.38, z: 0.026, sx: 1.1, sz: 0.1, color: '#352b4d', seg: 16 });
      for (const sx of [-1, 1]) {
        b.cone(0.055, 0.12, { x: sx * 0.085, y: 0.51, z: 0.026, rz: -sx * 0.25, sz: 0.2, color: '#352b4d', seg: 6 });
        b.cone(0.028, 0.065, { x: sx * 0.084, y: 0.5, z: 0.036, rz: -sx * 0.25, sz: 0.2, color: PAL.rose, seg: 6 });
        b.sphere(0.034, { x: sx * 0.052, y: 0.39, z: 0.037, sz: 0.2, color: '#ffc93d', finish: 'gloss', seg: 10 });
        b.sphere(0.015, { x: sx * 0.052, y: 0.39, z: 0.043, sy: 1.5, sz: 0.2, color: '#1d1530', seg: 7 });
      }
      b.sphere(0.012, { y: 0.35, z: 0.04, color: PAL.rose, seg: 6 });
      b.box(0.2, 0.05, 0.01, { y: 0.035, z: 0.02, color: PAL.gold, finish: 'metal', r: 0 });
    },
  }),
  triptych: wall({
    name: 'Three Panels',
    mat: 'paper',
    size: [1.26, 0.62, 0.05],
    colors: ['#ffc9b0', '#a9dcf0', '#d3c3f7'],
    build(b, c) {
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 0.42;
        b.box(0.39, 0.6, 0.03, { x, y: 0.31, color: '#fffaf0', r: 0.008 });
        b.box(0.36, 0.57, 0.006, { x, y: 0.31, z: 0.016, color: tint(c, (i - 1) * 0.03), r: 0 });
        b.box(0.36, 0.13 + i * 0.03, 0.006, { x, y: 0.09 + i * 0.015, z: 0.019, color: tint(c, -0.16), r: 0 });
        b.sphere(0.15, { x: x + (i - 1) * 0.04, y: 0.17 + i * 0.02, z: 0.016, sy: 0.55, sz: 0.04, color: tint(c, -0.08), seg: 12 });
      }
      b.cyl(0.09, 0.09, 0.004, { x: 0.02, y: 0.42, z: 0.022, rx: Math.PI / 2, color: '#fff3b8', seg: 20 });
    },
  }),
  sunMirror: wall({
    name: 'Sun Mirror',
    mat: 'glass',
    size: [0.76, 0.76, 0.06],
    colors: [PAL.gold, PAL.blush, '#ffffff'],
    build(b, c) {
      for (let i = 0; i < 16; i++) {
        const t = (i / 16) * Math.PI * 2;
        const h = i % 2 ? 0.12 : 0.18;
        b.cone(0.03, h, { x: Math.sin(t) * (0.18 + h / 2), y: 0.38 + Math.cos(t) * (0.18 + h / 2), rz: -t, sz: 0.4, color: c, finish: 'metal', seg: 6 });
      }
      b.torus(0.18, 0.024, { y: 0.38, color: c, finish: 'metal', seg: 28 });
      b.cyl(0.175, 0.175, 0.014, { y: 0.38, rx: Math.PI / 2, color: '#e3edff', finish: 'gloss', seg: 26 });
      b.box(0.035, 0.2, 0.003, { x: -0.05, y: 0.42, z: 0.009, rz: -0.6, color: '#ffffff', r: 0 });
    },
  }),
  pennants: wall({
    name: 'Pennants',
    mat: 'textile',
    size: [0.86, 0.52, 0.04],
    colors: [PAL.sky, PAL.rose, PAL.mint],
    build(b, c) {
      ([[0.4, c, 0.08], [0.15, PAL.butter, -0.05]] as const).forEach(([y, col, r], i) => {
        for (let k = 0; k < 6; k++) b.box(0.13, 0.2 * (1 - k / 6.5), 0.01, { x: -0.3 + k * 0.12, y: y + (k * 0.12 - 0.3) * Math.tan(r), z: i * 0.008, rz: r, color: k === 0 ? '#ffffff' : k % 2 ? col : tint(col, 0.05), r: 0, finish: 'fabric' });
        b.shape(starShape(0.05, 0.022, 5), 0.006, { x: -0.14, y: y - 0.14 * Math.tan(r), z: i * 0.008 + 0.009, color: '#ffffff', bevel: 0 });
      });
    },
  }),
  wallCandles: wall({
    name: 'Candle Ledge',
    mat: 'metal',
    size: [0.72, 0.42, 0.2],
    glow: true,
    light: '#ffd0a0',
    colors: [PAL.gold, INK, '#ffffff'],
    build(b, c) {
      b.box(0.7, 0.03, 0.16, { y: 0.1, color: c, finish: 'metal', r: 0.006 });
      for (const s of [-1, 1]) b.torus(0.06, 0.009, { x: s * 0.24, y: 0.05, z: -0.05, ry: Math.PI / 2, arc: Math.PI, rz: Math.PI, color: c, finish: 'metal', seg: 10 });
      [0.13, 0.2, 0.25, 0.17, 0.11].forEach((h, i) => {
        const x = -0.26 + i * 0.13;
        b.cyl(0.036, 0.036, h, { x, y: 0.115 + h / 2, color: i % 2 ? PAL.blush : '#fff6e8', seg: 12 });
        b.sphere(0.012, { x, y: 0.14 + h, sy: 1.8, color: '#ffcf6b', finish: 'glow', tag: 'glow', seg: 7 });
      });
    },
  }),
  birdsWall: wall({
    name: 'Porcelain Birds',
    mat: 'ceramic',
    size: [1.1, 0.52, 0.08],
    colors: ['#ffffff', PAL.sky, PAL.gold],
    build(b, c) {
      const f = c === PAL.gold ? 'metal' : 'gloss';
      ([[-0.32, 0.12, 1], [0.0, 0.25, 0.85], [0.28, 0.38, 0.7]] as const).forEach(([x, y, s]) => {
        b.sphere(0.085 * s, { x, y, rz: 0.4, sx: 1.6, sy: 0.7, sz: 0.4, color: c, finish: f, seg: 12 });
        b.sphere(0.045 * s, { x: x + 0.13 * s, y: y + 0.07 * s, sz: 0.6, color: c, finish: f, seg: 9 });
        b.cone(0.014 * s, 0.05 * s, { x: x + 0.185 * s, y: y + 0.075 * s, rz: -Math.PI / 2, color: '#ff9a42', seg: 6 });
        b.sphere(0.1 * s, { x: x - 0.04 * s, y: y + 0.08 * s, rz: 1.1, sx: 1.3, sy: 0.36, sz: 0.25, color: tint(c, -0.05), finish: f, seg: 9 });
        b.sphere(0.07 * s, { x: x - 0.15 * s, y: y - 0.05 * s, rz: 0.5, sx: 1.4, sy: 0.32, sz: 0.2, color: tint(c, -0.05), finish: f, seg: 8 });
      });
    },
  }),
};

export const FLOOR_EXTRAS: Record<string, ItemDef> = {
  /* ---------------- storage with room for more ---------------- */
  lowShelf: {
    name: 'Low Bookcase',
    mat: 'wood',
    size: [1.2, 0.98, 0.38],
    surfaces: [0.08, 0.53, 0.98],
    colors: [WOOD.oak, WOOD.white, PAL.sky, PAL.blush],
    build(b, c) {
      for (const y of [0.06, 0.51, 0.96]) b.box(1.2, 0.04, 0.38, { y, color: c, r: 0.01 });
      for (const sx of [-1, 1]) b.box(0.04, 0.94, 0.38, { x: sx * 0.58, y: 0.5, color: c, r: 0.01 });
      b.box(1.14, 0.9, 0.02, { y: 0.51, z: -0.18, color: tint(c, 0.05), r: 0 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(0.025, 0.02, 0.05, { x: sx * 0.52, y: 0.025, z: sz * 0.13, color: PAL.gold, finish: 'metal', seg: 8 });
    },
  },
  ladderShelf: {
    name: 'Ladder Shelf',
    mat: 'wood',
    size: [0.85, 1.75, 0.42],
    surfaces: [0.28, 0.76, 1.24, 1.7],
    colors: [WOOD.birch, WOOD.walnut, PAL.mint, PAL.lilac],
    build(b, c) {
      for (const sx of [-1, 1]) {
        b.box(0.045, 1.74, 0.045, { x: sx * 0.39, y: 0.87, z: 0.05, rx: -0.13, color: c, r: 0.008 });
        b.box(0.045, 1.72, 0.045, { x: sx * 0.39, y: 0.86, z: -0.17, color: c, r: 0.008 });
      }
      [0.28, 0.76, 1.24, 1.7].forEach((y, i) => b.box(0.8, 0.035, 0.38 - i * 0.055, { y: y - 0.018, z: -0.01 - i * 0.027, color: tint(c, 0.03), r: 0.006 }));
    },
  },
  sideboard: {
    name: 'Sideboard',
    mat: 'wood',
    size: [1.5, 0.82, 0.46],
    surfaces: [0.82],
    colors: [WOOD.honey, PAL.mint, WOOD.walnut, PAL.blush],
    build(b, c) {
      legs(b, 1.4, 0.38, 0.18, 0.028, PAL.gold, 0.06, { finish: 'metal' });
      b.box(1.48, 0.6, 0.42, { y: 0.48, color: c, r: 0.02 });
      b.box(1.5, 0.04, 0.46, { y: 0.8, color: tint(c, 0.05), r: 0.012 });
      for (let i = 0; i < 3; i++) {
        b.box(0.44, 0.52, 0.02, { x: -0.48 + i * 0.48, y: 0.48, z: 0.212, color: tint(c, i === 1 ? 0.1 : 0.05), r: 0.01, seg: 1 });
        if (i === 1) for (let k = 0; k < 2; k++) b.box(0.4, 0.008, 0.024, { y: 0.4 + k * 0.17, z: 0.214, color: tint(c, -0.1), r: 0 });
        b.sphere(0.018, { x: -0.48 + i * 0.48 + (i === 0 ? 0.16 : i === 2 ? -0.16 : 0), y: 0.5, z: 0.232, color: PAL.gold, finish: 'metal', seg: 8 });
      }
    },
  },
  barCart: {
    name: 'Serving Cart',
    mat: 'metal',
    size: [0.8, 0.88, 0.46],
    surfaces: [0.24, 0.8],
    colors: [PAL.gold, PAL.rose, '#ffffff'],
    build(b, c) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        b.cyl(0.013, 0.013, 0.78, { x: sx * 0.36, y: 0.47, z: sz * 0.19, color: c, finish: 'metal', seg: 8 });
        b.cyl(0.04, 0.04, 0.025, { x: sx * 0.36, y: 0.04, z: sz * 0.19, rx: Math.PI / 2, color: INK, seg: 12 });
      }
      for (const y of [0.225, 0.785]) {
        b.box(0.76, 0.03, 0.42, { y, color: '#fffaf5', r: 0.008, finish: 'gloss' });
        for (const sz of [-1, 1]) b.cyl(0.008, 0.008, 0.74, { y: y + 0.06, z: sz * 0.2, rz: Math.PI / 2, color: c, finish: 'metal', seg: 6 });
      }
      b.tube([v3(0.36, 0.8, -0.16), v3(0.395, 0.87, 0), v3(0.36, 0.8, 0.16)], 0.013, { color: c, finish: 'metal', seg: 12 });
    },
  },
  consoleTable: {
    name: 'Console Table',
    mat: 'wood',
    size: [1.1, 0.82, 0.36],
    surfaces: [0.2, 0.82],
    colors: [WOOD.white, WOOD.oak, PAL.lilac, PAL.sage],
    build(b, c) {
      legs(b, 1.08, 0.34, 0.8, 0.026, c, 0.04);
      b.box(1.1, 0.045, 0.36, { y: 0.797, color: c, r: 0.012 });
      b.box(1.0, 0.09, 0.3, { y: 0.73, color: tint(c, -0.04), r: 0.01 });
      b.box(1.02, 0.03, 0.3, { y: 0.185, color: c, r: 0.008 });
      for (const sx of [-1, 1]) b.sphere(0.017, { x: sx * 0.24, y: 0.73, z: 0.155, color: PAL.gold, finish: 'metal', seg: 8 });
    },
  },
  marketStall: {
    name: 'Market Stall',
    mat: 'wood',
    size: [1.5, 1.95, 0.78],
    surfaces: [0.86],
    colors: [PAL.rose, PAL.mint, PAL.sky],
    build(b, c) {
      b.box(1.4, 0.05, 0.62, { y: 0.835, color: WOOD.birch, r: 0.01 });
      b.box(1.34, 0.62, 0.52, { y: 0.5, color: WOOD.white, r: 0.015 });
      for (let i = 0; i < 6; i++) b.box(0.2, 0.52, 0.012, { x: -0.55 + i * 0.22, y: 0.49, z: 0.265, color: i % 2 ? '#fffaf0' : tint(c, 0.06), r: 0 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(0.024, 0.024, 1.8, { x: sx * 0.67, y: 0.9, z: sz * 0.28, color: WOOD.honey, seg: 8 });
      for (let i = 0; i < 7; i++) {
        const col = i % 2 ? '#fffaf0' : c;
        b.box(0.215, 0.022, 0.78, { x: -0.642 + i * 0.214, y: 1.83, rx: 0.22, color: col, r: 0, finish: 'fabric' });
        b.cyl(0.107, 0.107, 0.022, { x: -0.642 + i * 0.214, y: 1.73, z: 0.375, rx: Math.PI / 2, sy: 1, color: col, finish: 'fabric', seg: 14 });
      }
    },
  },
  trunk: {
    name: 'Travel Trunk',
    mat: 'wood',
    size: [0.95, 0.5, 0.52],
    surfaces: [0.5],
    colors: [PAL.terracotta, '#5f8f8a', PAL.lav],
    build(b, c) {
      b.box(0.94, 0.48, 0.5, { y: 0.25, color: c, r: 0.03 });
      for (const x of [-0.3, 0.3]) b.box(0.07, 0.49, 0.51, { x, y: 0.25, color: WOOD.walnut, r: 0.006 });
      b.box(0.95, 0.025, 0.515, { y: 0.35, color: WOOD.walnut, r: 0 });
      b.box(0.1, 0.12, 0.02, { y: 0.34, z: 0.255, color: PAL.gold, finish: 'metal', r: 0.006 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [0.05, 0.45]) b.box(0.09, 0.09, 0.09, { x: sx * 0.432, y, z: sz * 0.215, color: PAL.gold, finish: 'metal', r: 0.02, seg: 1 });
    },
  },

  /* ---------------- plants & light ---------------- */
  plantStand: {
    name: 'Plant Stand',
    mat: 'wood',
    size: [1.02, 1.0, 0.45],
    colors: [WOOD.oak, WOOD.white, PAL.blush],
    build(b, c) {
      ([[-0.29, 0.32, PAL.terracotta, PAL.leaf], [0, 0.58, '#ffffff', PAL.sage], [0.29, 0.44, PAL.sky, PAL.leafD]] as const).forEach(([x, h, pot, green], i) => {
        for (let k = 0; k < 3; k++) b.cyl(0.013, 0.013, h, { x: x + Math.cos(k * 2.1) * 0.09, y: h / 2, z: Math.sin(k * 2.1) * 0.09, color: c, seg: 6 });
        b.cyl(0.13, 0.13, 0.03, { x, y: h, color: c, seg: 18 });
        b.cyl(0.1, 0.075, 0.15, { x, y: h + 0.09, color: pot, finish: 'gloss', seg: 14 });
        if (i === 1) foliage(b, 0.13, { x, y: h + 0.27, n: 6, color: green });
        else for (let k = 0; k < 7; k++) leaf(b, x, h + 0.15, 0, 0.28, k * 0.9, 0.75, green);
      });
    },
  },
  snakePlant: {
    name: 'Snake Plant',
    mat: 'ceramic',
    size: [0.46, 1.1, 0.46],
    colors: ['#ffffff', PAL.butter, PAL.sky],
    build(b, c) {
      b.cyl(0.18, 0.14, 0.3, { y: 0.15, color: c, finish: 'gloss', seg: 18 });
      b.cyl(0.165, 0.165, 0.015, { y: 0.295, color: '#7a5a48', seg: 14 });
      for (let i = 0; i < 9; i++) {
        const t = i * 2.4;
        const r = 0.03 + (i % 3) * 0.035;
        const h = 0.5 + ((i * 5) % 4) * 0.08;
        b.cone(0.045, h, { x: Math.cos(t) * r, y: 0.29 + h / 2, z: Math.sin(t) * r, sz: 0.35, ry: t, rz: -Math.cos(t) * 0.12, color: i % 2 ? PAL.leafD : '#7fbf6f', top: '#d7e88a', seg: 6 });
      }
    },
  },
  monstera: {
    name: 'Monstera',
    mat: 'ceramic',
    size: [0.95, 1.2, 0.95],
    colors: [PAL.terracotta, '#ffffff', PAL.blush],
    build(b, c) {
      b.cyl(0.2, 0.15, 0.3, { y: 0.15, color: c, finish: 'satin', seg: 18 });
      b.cyl(0.18, 0.18, 0.015, { y: 0.295, color: '#7a5a48', seg: 14 });
      for (let i = 0; i < 8; i++) {
        const t = i * 0.785 + 0.2;
        const r = i % 2 ? 0.2 : 0.3;
        const h = i % 2 ? 0.98 : 0.72;
        b.tube([v3(0, 0.29, 0), v3(Math.cos(t) * r * 0.4, h * 0.75, Math.sin(t) * r * 0.4), v3(Math.cos(t) * r, h, Math.sin(t) * r)], 0.011, { color: PAL.leafD, seg: 8 });
        b.sphere(0.15, { x: Math.cos(t) * (r + 0.04), y: h + 0.02, z: Math.sin(t) * (r + 0.04), sx: 1, sy: 0.1, sz: 0.85, rz: -Math.cos(t) * 0.6, rx: Math.sin(t) * 0.6, color: i % 2 ? PAL.leaf : PAL.leafD, top: '#9ad48a', seg: 9 });
      }
    },
  },
  lavender: {
    name: 'Lavender Tub',
    mat: 'wood',
    size: [0.52, 0.72, 0.52],
    colors: [WOOD.honey, '#ffffff', PAL.mint],
    build(b, c) {
      b.cyl(0.22, 0.18, 0.3, { y: 0.15, color: c, seg: 18 });
      for (const y of [0.07, 0.25]) b.torus(0.19 + y * 0.12, 0.01, { y, rx: Math.PI / 2, color: PAL.gold, finish: 'metal', seg: 20 });
      for (let i = 0; i < 16; i++) {
        const t = i * 2.4;
        const r = 0.02 + (i / 16) * 0.17;
        const h = 0.62 - r * 0.7;
        b.cyl(0.005, 0.005, h - 0.28, { x: Math.cos(t) * r, y: 0.28 + (h - 0.28) / 2, z: Math.sin(t) * r, rz: -Math.cos(t) * 0.12, rx: Math.sin(t) * 0.12, color: PAL.leaf, seg: 4 });
        b.capsule(0.017, 0.09, { x: Math.cos(t) * r * 1.12, y: h + 0.02, z: Math.sin(t) * r * 1.12, rz: -Math.cos(t) * 0.12, color: i % 2 ? '#9a7ae0' : '#b79af0' });
      }
      b.sphere(0.2, { y: 0.3, sy: 0.4, color: PAL.sage, seg: 12 });
    },
  },
  pampas: {
    name: 'Pampas Grass',
    mat: 'ceramic',
    size: [0.5, 1.4, 0.5],
    colors: ['#ffffff', PAL.terracotta, PAL.blush],
    build(b, c) {
      b.lathe([[0.001, 0], [0.11, 0], [0.16, 0.15], [0.14, 0.34], [0.07, 0.46], [0.085, 0.52]], { color: c, finish: 'satin', seg: 20 });
      for (let i = 0; i < 8; i++) {
        const t = i * 2.4;
        const r = 0.07 + (i % 3) * 0.045;
        const h = 1.0 + (i % 4) * 0.07;
        b.tube([v3(0, 0.48, 0), v3(Math.cos(t) * r * 0.5, 0.75, Math.sin(t) * r * 0.5), v3(Math.cos(t) * r, h, Math.sin(t) * r)], 0.006, { color: '#cbb079', seg: 6 });
        b.capsule(0.034, 0.18, { x: Math.cos(t) * r * 1.1, y: h + 0.05, z: Math.sin(t) * r * 1.1, rz: -Math.cos(t) * 0.25, rx: Math.sin(t) * 0.25, color: i % 2 ? '#f3e2c4' : '#eccfae', finish: 'fabric' });
      }
    },
  },
  trellis: {
    name: 'Rose Trellis',
    mat: 'wood',
    size: [0.9, 1.7, 0.34],
    colors: [PAL.rose, PAL.butter, '#ffffff'],
    build(b, c) {
      b.box(0.86, 0.26, 0.3, { y: 0.13, color: WOOD.white, r: 0.015 });
      for (let i = 0; i < 5; i++) b.box(0.028, 1.4, 0.02, { x: -0.36 + i * 0.18, y: 0.95, z: -0.08, color: WOOD.white, r: 0 });
      for (let i = 0; i < 5; i++) b.box(0.8, 0.028, 0.02, { y: 0.4 + i * 0.29, z: -0.065, color: WOOD.white, r: 0 });
      for (let i = 0; i < 26; i++) {
        const x = -0.36 + ((i * 37) % 100) * 0.0072;
        const y = 0.34 + ((i * 61) % 100) * 0.0125;
        b.sphere(0.055, { x, y, z: -0.03, sz: 0.5, rz: i, sy: 0.6, color: i % 2 ? PAL.leaf : PAL.leafD, seg: 7 });
        if (i % 3 === 0) {
          b.sphere(0.046, { x, y: y + 0.03, z: 0.01, color: c, seg: 8 });
          b.sphere(0.026, { x, y: y + 0.035, z: 0.04, color: tint(c, -0.08), seg: 7 });
        }
      }
    },
  },
  tripodLamp: {
    name: 'Tripod Lamp',
    mat: 'wood',
    size: [0.62, 1.55, 0.62],
    glow: true,
    light: '#ffe0b0',
    colors: ['#fff3dc', PAL.blush, PAL.sky],
    build(b, c) {
      for (let i = 0; i < 3; i++) {
        const t = i * 2.094 + 0.5;
        b.cyl(0.016, 0.02, 1.16, { x: Math.cos(t) * 0.14, y: 0.56, z: Math.sin(t) * 0.14, rz: Math.cos(t) * 0.22, rx: -Math.sin(t) * 0.22, color: WOOD.honey, seg: 8 });
      }
      b.cyl(0.05, 0.05, 0.05, { y: 1.1, color: PAL.gold, finish: 'metal', seg: 12 });
      b.cyl(0.2, 0.28, 0.36, { y: 1.33, color: c, finish: 'glow', tag: 'glow', seg: 22, open: true });
      for (const [y, r] of [[1.15, 0.28], [1.51, 0.2]] as const) b.torus(r, 0.008, { y, rx: Math.PI / 2, color: PAL.gold, finish: 'metal', seg: 22 });
      b.sphere(0.07, { y: 1.28, color: '#fff6d8', finish: 'glow', tag: 'glow', seg: 10 });
    },
  },
  cloudLamp: {
    name: 'Cloud Lamp',
    mat: 'glass',
    size: [0.66, 1.6, 0.46],
    glow: true,
    light: '#e9e4ff',
    colors: ['#ffffff', PAL.blush, '#cfe8ff'],
    build(b, c) {
      b.cyl(0.17, 0.19, 0.04, { y: 0.02, color: PAL.gold, finish: 'metal', seg: 20 });
      b.cyl(0.014, 0.014, 1.2, { y: 0.63, color: PAL.gold, finish: 'metal', seg: 8 });
      for (const [x, y, z, r] of [[0, 1.36, 0, 0.18], [-0.18, 1.31, 0.02, 0.13], [0.19, 1.31, 0, 0.13], [0.07, 1.46, -0.02, 0.13], [-0.08, 1.45, 0.04, 0.11], [0.05, 1.29, 0.1, 0.11]] as const) b.sphere(r, { x, y, z, color: c, finish: 'glow', tag: 'glow', seg: 12 });
      for (const [x, h] of [[-0.14, 0.16], [0.02, 0.24], [0.16, 0.14]] as const) {
        b.cyl(0.002, 0.002, h, { x, y: 1.2 - h / 2, color: PAL.gold, seg: 4 });
        b.shape(starShape(0.035, 0.016, 5), 0.01, { x, y: 1.18 - h, color: '#ffe07a', finish: 'glow', tag: 'glow', bevel: 0 });
      }
    },
  },

  /* ---------------- Duddley's things ---------------- */
  catTree: {
    name: 'Cat Tree',
    mat: 'textile',
    size: [0.9, 1.48, 0.62],
    colors: [PAL.blush, PAL.lilac, PAL.mint],
    build(b, c) {
      b.box(0.82, 0.07, 0.58, { y: 0.035, color: tint(c, 0.04), r: 0.02, finish: 'fabric' });
      b.cyl(0.05, 0.05, 1.3, { x: -0.22, y: 0.7, color: '#e2c497', finish: 'fabric', seg: 12 });
      b.cyl(0.05, 0.05, 0.66, { x: 0.24, y: 0.38, color: '#e2c497', finish: 'fabric', seg: 12 });
      b.box(0.36, 0.3, 0.36, { x: 0.22, y: 0.86, color: c, r: 0.05, finish: 'fabric' });
      b.cyl(0.1, 0.1, 0.02, { x: 0.22, y: 0.86, z: 0.18, rx: Math.PI / 2, color: INK, seg: 18 });
      b.cyl(0.2, 0.2, 0.05, { x: -0.22, y: 1.36, color: c, finish: 'fabric', seg: 20 });
      b.torus(0.19, 0.045, { x: -0.22, y: 1.41, rx: Math.PI / 2, color: tint(c, 0.06), finish: 'fabric', seg: 20 });
      b.box(0.34, 0.05, 0.34, { x: -0.18, y: 0.62, color: c, r: 0.02, finish: 'fabric' });
      b.cyl(0.003, 0.003, 0.2, { x: 0.02, y: 0.52, z: 0.12, color: '#ffffff', seg: 4 });
      b.sphere(0.035, { x: 0.02, y: 0.4, z: 0.12, color: PAL.berry, finish: 'fabric', seg: 8 });
    },
  },
  scratchPost: {
    name: 'Scratching Post',
    mat: 'textile',
    size: [0.48, 0.86, 0.48],
    colors: [PAL.mint, PAL.rose, PAL.butter],
    build(b, c) {
      b.cyl(0.22, 0.23, 0.05, { y: 0.025, color: c, finish: 'fabric', seg: 20 });
      b.cyl(0.065, 0.065, 0.66, { y: 0.37, color: '#e2c497', finish: 'fabric', seg: 14 });
      for (let i = 0; i < 9; i++) b.torus(0.066, 0.007, { y: 0.1 + i * 0.066, rx: Math.PI / 2 + 0.08, color: '#cda873', finish: 'fabric', seg: 14 });
      b.sphere(0.09, { y: 0.74, sy: 0.8, color: c, finish: 'fabric', seg: 12 });
      b.tube([v3(0.06, 0.74, 0), v3(0.16, 0.72, 0.02), v3(0.18, 0.56, 0.03)], 0.004, { color: PAL.gold, finish: 'metal', seg: 10 });
      for (let i = 0; i < 4; i++) b.sphere(0.03, { x: 0.18 + Math.cos(i * 1.57) * 0.012, y: 0.51, z: 0.03 + Math.sin(i * 1.57) * 0.012, sy: 1.7, sx: 0.5, color: [PAL.berry, PAL.sky, PAL.butter, PAL.lav][i], finish: 'fabric', seg: 6 });
    },
  },
  catBowls: {
    name: "Duddley's Bowls",
    mat: 'ceramic',
    size: [0.66, 0.16, 0.36],
    colors: [PAL.sky, PAL.rose, PAL.mint],
    build(b, c) {
      b.box(0.64, 0.02, 0.34, { y: 0.01, color: tint(c, 0.1), r: 0.008, finish: 'fabric' });
      for (const [x, fill, f] of [[-0.15, '#b5794a', 'fabric'], [0.15, '#8fd8ff', 'gloss']] as const) {
        b.cyl(0.1, 0.125, 0.09, { x, y: 0.065, color: c, finish: 'gloss', seg: 20 });
        b.cyl(0.086, 0.086, 0.01, { x, y: 0.107, color: fill, finish: f, seg: 16 });
      }
      for (let i = 0; i < 8; i++) b.sphere(0.02, { x: -0.15 + Math.cos(i * 2.4) * 0.05, y: 0.122, z: Math.sin(i * 2.4) * 0.05, sy: 0.6, color: i % 2 ? '#c98a58' : '#a8683c', seg: 6 });
      b.sphere(0.02, { x: 0.0, y: 0.026, z: 0.13, sx: 1.6, sy: 0.4, color: PAL.peach, seg: 7 });
    },
  },
  catStatue: {
    name: 'Statue of Duddley',
    mat: 'ceramic',
    size: [0.56, 1.3, 0.56],
    colors: [PAL.gold, '#f7f3ee', '#7d6bb0'],
    build(b, c) {
      const f = c === PAL.gold ? 'metal' : 'satin';
      b.box(0.48, 0.42, 0.48, { y: 0.21, color: '#fbf4ec', r: 0.02 });
      for (const y of [0.03, 0.41]) b.box(0.54, 0.06, 0.54, { y, color: '#ffffff', r: 0.015 });
      b.box(0.24, 0.1, 0.01, { y: 0.22, z: 0.245, color: PAL.gold, finish: 'metal', r: 0 });
      b.sphere(0.17, { y: 0.62, sy: 1.15, color: c, finish: f, seg: 16 });
      b.sphere(0.145, { y: 0.93, z: 0.03, sx: 1.1, color: c, finish: f, seg: 16 });
      for (const sx of [-1, 1]) {
        b.cone(0.055, 0.12, { x: sx * 0.09, y: 1.07, z: 0.02, rz: -sx * 0.25, color: c, finish: f, seg: 8 });
        b.capsule(0.04, 0.16, { x: sx * 0.07, y: 0.55, z: 0.13, color: c, finish: f });
        b.sphere(0.022, { x: sx * 0.055, y: 0.95, z: 0.165, color: '#2a1f36', finish: 'gloss', seg: 8 });
      }
      b.tube([v3(0.12, 0.5, -0.08), v3(0.24, 0.54, 0.02), v3(0.2, 0.52, 0.17)], 0.035, { color: c, finish: f, seg: 12 });
      b.sphere(0.014, { y: 0.91, z: 0.178, color: PAL.rose, seg: 6 });
    },
  },

  /* ---------------- hobbies & toys ---------------- */
  guitar: {
    name: 'Guitar',
    mat: 'wood',
    size: [0.48, 1.15, 0.4],
    colors: [WOOD.honey, PAL.sky, PAL.rose],
    build(b, c) {
      for (const sx of [-1, 1]) b.cyl(0.013, 0.013, 0.36, { x: sx * 0.14, y: 0.16, z: 0.06, rx: 0.5, rz: sx * 0.2, color: INK, finish: 'metal', seg: 6 });
      b.cyl(0.013, 0.013, 0.6, { y: 0.28, z: -0.12, rx: -0.2, color: INK, finish: 'metal', seg: 6 });
      b.cyl(0.21, 0.21, 0.09, { y: 0.34, z: 0.05, rx: Math.PI / 2 - 0.14, color: c, finish: 'gloss', seg: 22 });
      b.cyl(0.165, 0.165, 0.09, { y: 0.56, z: 0.02, rx: Math.PI / 2 - 0.14, color: c, finish: 'gloss', seg: 20 });
      b.cyl(0.06, 0.06, 0.006, { y: 0.48, z: 0.079, rx: Math.PI / 2 - 0.14, color: '#4a2e24', seg: 16 });
      b.box(0.055, 0.5, 0.035, { y: 0.86, z: 0.0, rx: -0.14, color: WOOD.walnut, r: 0.006 });
      b.box(0.09, 0.13, 0.03, { y: 1.08, z: -0.04, rx: -0.14, color: c, r: 0.01 });
      b.box(0.13, 0.025, 0.02, { y: 0.29, z: 0.105, rx: -0.14, color: WOOD.walnut, r: 0 });
    },
  },
  amplifier: {
    name: 'Amplifier',
    mat: 'wood',
    size: [0.6, 0.62, 0.34],
    colors: [PAL.terracotta, PAL.mint, INK],
    build(b, c) {
      b.box(0.58, 0.54, 0.32, { y: 0.29, color: c, r: 0.04 });
      b.box(0.5, 0.36, 0.012, { y: 0.25, z: 0.16, color: '#f3e3c4', r: 0, finish: 'fabric' });
      for (let i = 0; i < 6; i++) b.box(0.5, 0.006, 0.016, { y: 0.1 + i * 0.06, z: 0.161, color: '#d9c19a', r: 0 });
      b.box(0.5, 0.07, 0.012, { y: 0.48, z: 0.16, color: PAL.gold, finish: 'metal', r: 0 });
      for (let i = 0; i < 5; i++) b.cyl(0.018, 0.018, 0.025, { x: -0.18 + i * 0.09, y: 0.48, z: 0.172, rx: Math.PI / 2, color: INK, seg: 10 });
      b.tube([v3(-0.12, 0.56, 0), v3(0, 0.61, 0), v3(0.12, 0.56, 0)], 0.014, { color: INK, seg: 10 });
    },
  },
  micStand: {
    name: 'Microphone',
    mat: 'metal',
    size: [0.44, 1.5, 0.44],
    colors: [PAL.gold, PAL.silver, PAL.rose],
    build(b, c) {
      b.cyl(0.19, 0.2, 0.03, { y: 0.015, color: INK, finish: 'gloss', seg: 20 });
      b.cyl(0.014, 0.014, 1.28, { y: 0.66, color: c, finish: 'metal', seg: 8 });
      b.box(0.1, 0.17, 0.09, { y: 1.38, color: c, r: 0.04, finish: 'metal' });
      for (let i = 0; i < 4; i++) b.box(0.104, 0.012, 0.094, { y: 1.33 + i * 0.035, color: INK, r: 0 });
      b.tube([v3(0, 1.28, 0.02), v3(0.1, 0.9, 0.06), v3(0.02, 0.4, 0.04), v3(0.12, 0.03, 0.1)], 0.006, { color: INK, seg: 20 });
    },
  },
  drumKit: {
    name: 'Drum Kit',
    mat: 'metal',
    size: [1.3, 1.1, 0.95],
    colors: [PAL.rose, PAL.sky, PAL.lav],
    build(b, c) {
      b.cyl(0.28, 0.28, 0.34, { y: 0.29, z: -0.02, rx: Math.PI / 2, color: c, finish: 'gloss', seg: 24 });
      b.cyl(0.265, 0.265, 0.012, { y: 0.29, z: 0.155, rx: Math.PI / 2, color: '#fffaf0', seg: 24 });
      b.torus(0.28, 0.016, { y: 0.29, z: 0.155, color: PAL.silver, finish: 'metal', seg: 26 });
      b.shape(starShape(0.13, 0.06, 5), 0.006, { y: 0.29, z: 0.165, color: PAL.butter, bevel: 0 });
      for (const sx of [-1, 1]) {
        b.cyl(0.15, 0.15, 0.17, { x: sx * 0.17, y: 0.7, z: -0.03, rx: 0.3, color: c, finish: 'gloss', seg: 18 });
        b.cyl(0.143, 0.143, 0.006, { x: sx * 0.17, y: 0.783, z: -0.005, rx: 0.3, color: '#fffaf0', seg: 18 });
        b.cyl(0.012, 0.012, 1.0, { x: sx * 0.5, y: 0.5, z: -0.2, color: PAL.silver, finish: 'metal', seg: 6 });
        b.cyl(0.18, 0.18, 0.012, { x: sx * 0.46, y: 1.0, z: -0.17, rz: sx * 0.14, color: PAL.gold, finish: 'metal', seg: 24 });
      }
      b.cyl(0.18, 0.18, 0.3, { x: 0.45, y: 0.28, z: 0.22, color: c, finish: 'gloss', seg: 18 });
      b.cyl(0.172, 0.172, 0.006, { x: 0.45, y: 0.433, z: 0.22, color: '#fffaf0', seg: 18 });
      b.cyl(0.16, 0.16, 0.12, { x: -0.45, y: 0.5, z: 0.22, color: c, finish: 'gloss', seg: 18 });
      b.cyl(0.152, 0.152, 0.006, { x: -0.45, y: 0.563, z: 0.22, color: '#fffaf0', seg: 18 });
      b.cyl(0.02, 0.1, 0.44, { x: -0.45, y: 0.22, z: 0.22, color: PAL.silver, finish: 'metal', seg: 3 });
    },
  },
  rockingHorse: {
    name: 'Rocking Horse',
    mat: 'wood',
    size: [0.95, 0.9, 0.38],
    colors: ['#ffffff', WOOD.honey, PAL.lilac],
    build(b, c) {
      for (const sz of [-1, 1]) b.torus(0.62, 0.022, { y: 0.64, z: sz * 0.14, rz: Math.PI * 1.22, arc: Math.PI * 0.56, color: PAL.rose, seg: 20 });
      b.capsule(0.13, 0.32, { y: 0.45, rz: Math.PI / 2, color: c, finish: 'satin' });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(0.036, 0.028, 0.34, { x: sx * 0.2, y: 0.2, z: sz * 0.1, rz: sx * 0.25, color: c, seg: 8 });
      b.capsule(0.07, 0.2, { x: 0.27, y: 0.62, rz: -0.5, color: c, finish: 'satin' });
      b.capsule(0.06, 0.13, { x: 0.37, y: 0.73, rz: -1.3, color: c, finish: 'satin' });
      for (let i = 0; i < 5; i++) b.sphere(0.045, { x: 0.2 + i * 0.025, y: 0.58 + i * 0.055, color: PAL.berry, finish: 'fabric', seg: 8 });
      b.capsule(0.03, 0.2, { x: -0.37, y: 0.44, rz: -0.5, color: PAL.berry, finish: 'fabric' });
      b.box(0.2, 0.05, 0.28, { x: -0.02, y: 0.58, color: PAL.sky, r: 0.02, finish: 'fabric' });
      for (const sz of [-1, 1]) {
        b.sphere(0.013, { x: 0.38, y: 0.76, z: sz * 0.055, color: '#2a1f36', finish: 'gloss', seg: 6 });
        b.cone(0.022, 0.055, { x: 0.31, y: 0.83, z: sz * 0.035, color: c, seg: 6 });
      }
    },
  },
  toyChest: {
    name: 'Toy Chest',
    mat: 'wood',
    size: [0.86, 0.78, 0.58],
    colors: [PAL.sky, PAL.rose, PAL.butter],
    build(b, c) {
      b.box(0.82, 0.38, 0.46, { y: 0.21, color: c, r: 0.03 });
      b.box(0.84, 0.05, 0.46, { y: 0.55, z: -0.2, rx: -1.25, color: tint(c, 0.05), r: 0.015 });
      for (let i = 0; i < 3; i++) b.shape(starShape(0.07, 0.032, 5), 0.01, { x: -0.25 + i * 0.25, y: 0.21, z: 0.235, color: ['#ffffff', PAL.butter, '#ffffff'][i], bevel: 0 });
      b.sphere(0.11, { x: -0.2, y: 0.42, z: 0.04, color: PAL.rose, finish: 'gloss', seg: 14 });
      b.box(0.13, 0.13, 0.13, { x: 0.03, y: 0.44, z: 0.08, ry: 0.5, rz: 0.3, color: PAL.mint, r: 0.015, seg: 1 });
      b.sphere(0.085, { x: 0.24, y: 0.47, color: '#d9a77c', finish: 'fabric', seg: 12 });
      for (const sx of [-1, 1]) b.sphere(0.032, { x: 0.24 + sx * 0.065, y: 0.54, color: '#d9a77c', finish: 'fabric', seg: 8 });
      for (const sx of [-1, 1]) b.sphere(0.01, { x: 0.24 + sx * 0.03, y: 0.49, z: 0.078, color: '#2a1f36', seg: 6 });
    },
  },
  teepee: {
    name: 'Play Tent',
    mat: 'textile',
    size: [1.15, 1.55, 1.15],
    colors: ['#fff6ea', PAL.blush, PAL.sky],
    build(b, c) {
      b.cyl(0.08, 0.68, 1.3, { y: 0.65, ry: Math.PI / 4, color: c, finish: 'fabric', seg: 4 });
      b.cone(0.28, 0.72, { y: 0.36, z: 0.405, rx: -0.36, sz: 0.04, color: '#8a6bb0', finish: 'fabric', seg: 4 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(0.014, 0.014, 1.62, { x: sx * 0.2, y: 0.77, z: sz * 0.2, rz: sx * 0.32, rx: -sz * 0.32, color: WOOD.honey, seg: 6 });
      for (const [x, y, z] of [[-0.3, 0.3, 0.42], [0.31, 0.28, 0.43], [0.17, 0.72, 0.28], [-0.16, 0.8, 0.25]] as const) b.shape(starShape(0.05, 0.022, 5), 0.01, { x, y, z, rx: -0.36, color: PAL.butter, bevel: 0 });
      const cols = [PAL.rose, PAL.butter, PAL.mint, PAL.lav];
      for (let i = 0; i < 4; i++) b.cone(0.045, 0.09, { x: -0.13 + i * 0.087, y: 1.07 - Math.sin((i / 3) * Math.PI) * 0.05, z: 0.21, rx: Math.PI, sz: 0.15, color: cols[i], finish: 'fabric', seg: 4 });
    },
  },
  arcade: {
    name: 'Arcade Machine',
    mat: 'metal',
    size: [0.72, 1.7, 0.72],
    glow: true,
    light: '#c9b0ff',
    colors: ['#7a5ad8', PAL.berry, '#2f8fb0'],
    build(b, c) {
      b.box(0.7, 0.82, 0.62, { y: 0.41, color: c, r: 0.02, finish: 'gloss' });
      b.box(0.7, 0.86, 0.36, { y: 1.24, z: -0.13, color: c, r: 0.02, finish: 'gloss' });
      b.box(0.7, 0.18, 0.24, { y: 1.58, z: 0.08, color: tint(c, -0.08), r: 0.02, finish: 'gloss' });
      b.box(0.6, 0.12, 0.012, { y: 1.58, z: 0.205, color: '#ffe07a', finish: 'glow', tag: 'glow', r: 0 });
      b.box(0.56, 0.46, 0.02, { y: 1.2, z: 0.06, rx: -0.18, color: '#1d1530', r: 0 });
      b.box(0.5, 0.4, 0.02, { y: 1.2, z: 0.068, rx: -0.18, color: '#8fe0ff', finish: 'glow', tag: 'screen', r: 0 });
      b.box(0.68, 0.05, 0.32, { y: 0.86, z: 0.17, rx: 0.2, color: tint(c, 0.08), r: 0.01, finish: 'gloss' });
      b.cyl(0.012, 0.012, 0.09, { x: -0.18, y: 0.93, z: 0.18, color: PAL.silver, finish: 'metal', seg: 6 });
      b.sphere(0.034, { x: -0.18, y: 0.98, z: 0.18, color: PAL.berry, finish: 'gloss', seg: 10 });
      for (let i = 0; i < 4; i++) b.cyl(0.026, 0.026, 0.02, { x: 0.04 + (i % 2) * 0.09 + (i > 1 ? 0.03 : 0), y: 0.905 - (i > 1 ? 0.0 : 0.014), z: 0.13 + (i > 1 ? 0 : 0.08), rx: 0.2, color: [PAL.rose, PAL.butter, PAL.sky, PAL.mint][i], finish: 'gloss', seg: 10 });
      for (const sx of [-1, 1]) b.shape(starShape(0.13, 0.06, 5), 0.008, { x: sx * 0.353, y: 0.5, ry: Math.PI / 2, color: PAL.butter, bevel: 0 });
    },
  },
  popcornCart: {
    name: 'Popcorn Cart',
    mat: 'metal',
    size: [0.94, 1.7, 0.6],
    glow: true,
    light: '#ffe0a0',
    colors: [PAL.berry, PAL.sky],
    build(b, c) {
      for (const sx of [-1, 1]) {
        b.torus(0.19, 0.02, { x: sx * 0.26, y: 0.21, z: 0.26, color: PAL.gold, finish: 'metal', seg: 22 });
        for (let i = 0; i < 4; i++) b.cyl(0.006, 0.006, 0.38, { x: sx * 0.26, y: 0.21, z: 0.26, rz: (i / 4) * Math.PI, color: PAL.gold, finish: 'metal', seg: 4 });
      }
      b.box(0.74, 0.44, 0.46, { y: 0.56, color: c, r: 0.02, finish: 'gloss' });
      for (let i = 0; i < 4; i++) b.box(0.08, 0.36, 0.01, { x: -0.27 + i * 0.18, y: 0.56, z: 0.233, color: '#ffffff', r: 0 });
      b.box(0.68, 0.56, 0.42, { y: 1.07, color: '#eef9ff', finish: 'glass', r: 0.01 });
      for (let i = 0; i < 26; i++) b.sphere(0.05, { x: -0.26 + ((i * 37) % 53) * 0.01, y: 0.83 + ((i * 17) % 20) * 0.007, z: -0.14 + ((i * 29) % 29) * 0.01, color: i % 3 ? '#fff6d6' : '#ffe9a8', seg: 6 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.03, 0.58, 0.03, { x: sx * 0.35, y: 1.07, z: sz * 0.215, color: PAL.gold, finish: 'metal', r: 0 });
      b.box(0.8, 0.07, 0.54, { y: 1.39, color: c, r: 0.02, finish: 'gloss' });
      b.cyl(0.12, 0.42, 0.2, { y: 1.52, ry: Math.PI / 4, sz: 0.68, color: '#ffffff', finish: 'gloss', seg: 4 });
      b.sphere(0.05, { y: 1.64, color: PAL.gold, finish: 'metal', seg: 10 });
      b.sphere(0.04, { y: 1.3, color: '#fff3b8', finish: 'glow', tag: 'glow', seg: 8 });
    },
  },
  balloons: {
    name: 'Balloons',
    mat: 'soft',
    size: [0.66, 1.62, 0.5],
    colors: [PAL.rose, PAL.sky, PAL.mint],
    build(b, c) {
      b.box(0.16, 0.12, 0.16, { y: 0.06, color: PAL.butter, r: 0.015, seg: 1 });
      b.box(0.17, 0.13, 0.03, { y: 0.06, color: PAL.berry, r: 0 });
      ([[-0.17, 1.12, 0.02, c], [0.17, 1.16, 0.03, PAL.butter], [0, 1.4, 0, PAL.lav], [-0.04, 1.02, 0.14, '#ffffff'], [0.1, 1.33, -0.1, tint(c, 0.08)]] as const).forEach(([x, y, z, col]) => {
        b.sphere(0.135, { x, y, z, sy: 1.2, color: col, finish: 'gloss', seg: 14 });
        b.cone(0.022, 0.035, { x, y: y - 0.17, z, color: col, finish: 'gloss', seg: 6 });
        b.tube([v3(x, y - 0.18, z), v3(x * 0.6, 0.55, z * 0.6), v3(0, 0.12, 0)], 0.003, { color: '#ffffff', seg: 8 });
      });
    },
  },
  giftPile: {
    name: 'Pile of Presents',
    mat: 'paper',
    size: [0.72, 0.66, 0.56],
    colors: [PAL.rose, PAL.sky, PAL.mint],
    build(b, c) {
      const box = (x: number, y: number, z: number, w: number, h: number, d: number, col: string, rib: string) => {
        b.box(w, h, d, { x, y: y + h / 2, z, color: col, r: 0.012, seg: 1 });
        b.box(w * 0.14, h * 1.01, d * 1.01, { x, y: y + h / 2, z, color: rib, r: 0 });
        b.box(w * 1.01, h * 1.012, d * 0.14, { x, y: y + h / 2, z, color: rib, r: 0 });
        for (const s of [-1, 1]) b.torus(w * 0.11, w * 0.032, { x: x + s * w * 0.1, y: y + h + w * 0.09, z, rz: s * 0.5, color: rib, seg: 12 });
      };
      box(-0.14, 0, -0.05, 0.4, 0.3, 0.38, c, PAL.gold);
      box(0.21, 0, 0.06, 0.28, 0.22, 0.28, PAL.butter, PAL.berry);
      box(-0.1, 0.3, -0.04, 0.26, 0.2, 0.26, PAL.lav, '#ffffff');
      box(-0.02, 0, 0.21, 0.16, 0.13, 0.12, PAL.mint, PAL.berry);
    },
  },

  /* ---------------- around the house ---------------- */
  coatRack: {
    name: 'Coat Rack',
    mat: 'wood',
    size: [0.62, 1.7, 0.62],
    colors: [WOOD.walnut, WOOD.white, PAL.mint],
    build(b, c) {
      for (let i = 0; i < 4; i++) b.capsule(0.022, 0.24, { x: Math.cos(i * 1.57) * 0.13, y: 0.09, z: Math.sin(i * 1.57) * 0.13, rz: Math.cos(i * 1.57) * 1.15, rx: -Math.sin(i * 1.57) * 1.15, color: c });
      b.cyl(0.026, 0.03, 1.55, { y: 0.88, color: c, seg: 10 });
      b.sphere(0.04, { y: 1.66, color: c, seg: 10 });
      for (let i = 0; i < 4; i++) b.capsule(0.015, 0.16, { x: Math.cos(i * 1.57 + 0.4) * 0.11, y: 1.5, z: Math.sin(i * 1.57 + 0.4) * 0.11, rz: -Math.cos(i * 1.57 + 0.4) * 0.9, rx: Math.sin(i * 1.57 + 0.4) * 0.9, color: c });
      b.box(0.24, 0.6, 0.16, { x: 0.15, y: 1.14, z: 0.07, color: PAL.rose, r: 0.06, finish: 'fabric' });
      b.torus(0.1, 0.012, { x: -0.15, y: 1.37, z: -0.03, ry: 0.4, sy: 1.3, color: PAL.sky, finish: 'fabric', seg: 14 });
      b.box(0.17, 0.17, 0.08, { x: -0.16, y: 1.17, z: -0.02, color: PAL.sky, r: 0.03, finish: 'fabric' });
      b.sphere(0.1, { x: -0.03, y: 1.58, z: 0.15, sy: 0.6, color: PAL.butter, finish: 'fabric', seg: 12 });
    },
  },
  umbrellaStand: {
    name: 'Umbrella Stand',
    mat: 'metal',
    size: [0.36, 0.95, 0.36],
    colors: [PAL.mint, PAL.gold, PAL.lav],
    build(b, c) {
      b.cyl(0.15, 0.13, 0.42, { y: 0.21, color: c, finish: 'gloss', seg: 20 });
      b.torus(0.15, 0.013, { y: 0.42, rx: Math.PI / 2, color: PAL.gold, finish: 'metal', seg: 20 });
      ([[-0.05, 0.02, 0.1, PAL.rose], [0.06, 0.04, -0.12, PAL.sky], [0.01, -0.06, 0.02, PAL.butter]] as const).forEach(([x, z, r, col]) => {
        b.cone(0.05, 0.42, { x: x - Math.sin(r) * 0.12, y: 0.52, z, rx: 0, rz: r, color: col, finish: 'fabric', seg: 9 });
        b.cyl(0.009, 0.009, 0.3, { x: x - Math.sin(r) * 0.36, y: 0.76, z, rz: r, color: WOOD.walnut, seg: 6 });
        b.torus(0.032, 0.01, { x: x - Math.sin(r) * 0.36 + 0.03, y: 0.905, z, arc: Math.PI, color: WOOD.walnut, seg: 10 });
      });
    },
  },
  bench: {
    name: 'Little Bench',
    mat: 'textile',
    size: [1.05, 0.5, 0.42],
    colors: [PAL.rose, PAL.sky, PAL.sage, PAL.lilac],
    build(b, c) {
      legs(b, 1.0, 0.38, 0.32, 0.024, PAL.gold, 0.07, { finish: 'metal' });
      b.box(1.0, 0.05, 0.38, { y: 0.33, color: WOOD.birch, r: 0.015 });
      puff(b, 1.03, 0.15, 0.4, { y: 0.42, color: c });
      for (let i = 0; i < 4; i++) for (const z of [-0.08, 0.08]) b.sphere(0.015, { x: -0.33 + i * 0.22, y: 0.49, z, sy: 0.5, color: tint(c, -0.1), seg: 7 });
    },
  },
  basket: {
    name: 'Blanket Basket',
    mat: 'textile',
    size: [0.56, 0.6, 0.52],
    colors: [PAL.sky, PAL.rose, PAL.butter],
    build(b, c) {
      b.cyl(0.24, 0.2, 0.34, { y: 0.17, color: '#dcb985', finish: 'fabric', seg: 20 });
      for (let i = 0; i < 4; i++) b.torus(0.205 + i * 0.011, 0.014, { y: 0.05 + i * 0.09, rx: Math.PI / 2, color: i % 2 ? '#cda36c' : '#e6c795', finish: 'fabric', seg: 22 });
      for (const s of [-1, 1]) b.torus(0.06, 0.013, { x: s * 0.23, y: 0.35, ry: Math.PI / 2, arc: Math.PI, color: '#cda36c', finish: 'fabric', seg: 12 });
      puff(b, 0.34, 0.13, 0.32, { y: 0.38, rz: 0.12, color: c });
      puff(b, 0.28, 0.12, 0.28, { x: 0.03, y: 0.48, rz: -0.15, ry: 0.4, color: '#fffaf0' });
      b.box(0.1, 0.32, 0.03, { x: -0.13, y: 0.32, z: 0.21, rx: -0.12, color: c, r: 0.01, seg: 1, finish: 'fabric' });
    },
  },
  bookTower: {
    name: 'Tower of Books',
    mat: 'paper',
    size: [0.46, 0.72, 0.38],
    colors: [PAL.rose, PAL.sky, PAL.mint],
    build(b, c) {
      const cols = [c, PAL.butter, PAL.lav, tint(c, -0.1), '#fff1d6', PAL.peach, PAL.mint, c, PAL.berry];
      cols.forEach((col, i) => {
        const w = 0.4 - (i % 3) * 0.04 - i * 0.008;
        const y = 0.035 + i * 0.072;
        const ry = Math.sin(i * 2.1) * 0.25;
        b.box(w, 0.06, w * 0.72, { y, ry, color: col, r: 0.008, seg: 1 });
        b.box(w * 0.96, 0.044, 0.006, { x: Math.sin(ry) * w * 0.36, y, z: Math.cos(ry) * w * 0.36, ry, color: '#fffdf5', r: 0 });
      });
      b.cyl(0.036, 0.03, 0.045, { x: 0.02, y: 0.69, color: '#ffffff', finish: 'gloss', seg: 12 });
    },
  },
  magazineRack: {
    name: 'Magazine Rack',
    mat: 'wood',
    size: [0.5, 0.5, 0.36],
    colors: [WOOD.oak, PAL.mint, WOOD.white],
    build(b, c) {
      for (const s of [-1, 1]) {
        b.box(0.46, 0.3, 0.02, { y: 0.2, z: s * 0.1, rx: s * 0.28, color: c, r: 0.008 });
        b.box(0.03, 0.4, 0.26, { x: s * 0.23, y: 0.2, color: tint(c, -0.05), r: 0.01, seg: 1 });
      }
      b.cyl(0.014, 0.014, 0.5, { y: 0.42, rz: Math.PI / 2, color: PAL.gold, finish: 'metal', seg: 8 });
      ([[-0.09, -0.05, PAL.rose], [0.06, -0.02, PAL.sky], [-0.02, 0.03, PAL.butter], [0.1, 0.06, PAL.lav]] as const).forEach(([x, z, col], i) => b.box(0.22, 0.32, 0.014, { x, y: 0.3 + (i % 2) * 0.02, z, rx: z * 2, rz: (i - 1.5) * 0.05, color: col, r: 0 }));
    },
  },
  bin: {
    name: 'Paper Bin',
    mat: 'metal',
    size: [0.36, 0.46, 0.36],
    colors: [PAL.blush, PAL.sky, PAL.mint],
    build(b, c) {
      b.cyl(0.16, 0.13, 0.36, { y: 0.18, color: c, finish: 'gloss', seg: 20 });
      b.torus(0.16, 0.01, { y: 0.36, rx: Math.PI / 2, color: tint(c, -0.1), finish: 'gloss', seg: 20 });
      for (const [x, y, z, r] of [[-0.05, 0.37, 0.03, 0.06], [0.06, 0.38, -0.01, 0.055], [0, 0.4, -0.06, 0.05]] as const) b.sphere(r, { x, y, z, color: '#fffdf5', seg: 6 });
    },
  },
  logBasket: {
    name: 'Fire Wood',
    mat: 'wood',
    size: [0.62, 0.6, 0.46],
    colors: [INK, PAL.gold],
    build(b, c) {
      for (const sz of [-1, 1]) {
        b.torus(0.27, 0.014, { y: 0.29, z: sz * 0.17, color: c, finish: 'metal', seg: 24 });
        b.box(0.34, 0.025, 0.02, { y: 0.02, z: sz * 0.17, color: c, finish: 'metal', r: 0 });
      }
      ([[-0.14, 0.13], [0, 0.1], [0.14, 0.13], [-0.08, 0.235], [0.07, 0.235], [0, 0.345]] as const).forEach(([x, y], i) => {
        b.cyl(0.064, 0.064, 0.42, { x, y, rx: Math.PI / 2, color: i % 2 ? '#8a5f42' : '#9c6e4c', seg: 10 });
        b.cyl(0.05, 0.05, 0.424, { x, y, rx: Math.PI / 2, color: '#f0d3a4', seg: 10 });
        b.cyl(0.022, 0.022, 0.428, { x, y, rx: Math.PI / 2, color: '#dcb27c', seg: 8 });
      });
    },
  },
  birdCage: {
    name: 'Bird Cage',
    mat: 'metal',
    size: [0.52, 1.6, 0.52],
    colors: [PAL.gold, '#ffffff', PAL.mint],
    build(b, c) {
      b.cyl(0.17, 0.2, 0.04, { y: 0.02, color: c, finish: 'metal', seg: 20 });
      b.cyl(0.016, 0.016, 0.82, { y: 0.44, color: c, finish: 'metal', seg: 8 });
      b.cyl(0.22, 0.22, 0.05, { y: 0.87, color: c, finish: 'metal', seg: 22 });
      for (let i = 0; i < 12; i++) {
        const t = (i / 12) * Math.PI * 2;
        b.tube([v3(Math.cos(t) * 0.21, 0.88, Math.sin(t) * 0.21), v3(Math.cos(t) * 0.21, 1.22, Math.sin(t) * 0.21), v3(Math.cos(t) * 0.12, 1.41, Math.sin(t) * 0.12), v3(0, 1.48, 0)], 0.005, { color: c, finish: 'metal', seg: 10 });
      }
      b.torus(0.21, 0.007, { y: 1.12, rx: Math.PI / 2, color: c, finish: 'metal', seg: 22 });
      b.torus(0.035, 0.008, { y: 1.52, color: c, finish: 'metal', seg: 12 });
      b.cyl(0.008, 0.008, 0.36, { y: 1.05, rz: Math.PI / 2, color: WOOD.honey, seg: 6 });
      for (const [x, col] of [[-0.06, PAL.butter], [0.07, PAL.sky]] as const) {
        b.sphere(0.045, { x, y: 1.1, sy: 1.2, color: col, seg: 10 });
        b.sphere(0.032, { x, y: 1.165, z: 0.012, color: col, seg: 9 });
        b.cone(0.01, 0.026, { x, y: 1.162, z: 0.052, rx: Math.PI / 2, color: '#ff9a42', seg: 5 });
      }
    },
  },
  bigGlobe: {
    name: 'Floor Globe',
    mat: 'wood',
    size: [0.66, 1.05, 0.66],
    anim: 'spin',
    colors: ['#e9cfa0', PAL.sky, PAL.lilac],
    build(b, c) {
      for (let i = 0; i < 4; i++) b.cyl(0.024, 0.018, 0.56, { x: Math.cos(i * 1.57 + 0.785) * 0.24, y: 0.28, z: Math.sin(i * 1.57 + 0.785) * 0.24, color: WOOD.walnut, seg: 8 });
      b.torus(0.3, 0.026, { y: 0.6, rx: Math.PI / 2, color: WOOD.walnut, seg: 28 });
      b.torus(0.27, 0.01, { y: 0.66, color: PAL.gold, finish: 'metal', seg: 28 });
      b.sphere(0.25, { y: 0.66, color: c, finish: 'gloss', seg: 22, tag: 'spin' });
      for (let i = 0; i < 7; i++) {
        const t = i * 1.7;
        const y = Math.sin(i * 2.1) * 0.12;
        const r = Math.sqrt(0.0625 - y * y) * 0.9;
        b.sphere(0.075, { x: Math.cos(t) * r, y: 0.66 + y, z: Math.sin(t) * r, sy: 0.7, color: i % 2 ? '#8fbf7a' : '#c9a35e', seg: 9, tag: 'spin' });
      }
      b.sphere(0.024, { y: 0.945, color: PAL.gold, finish: 'metal', seg: 8 });
    },
  },
  knight: {
    name: 'Suit of Armour',
    mat: 'metal',
    size: [0.72, 1.85, 0.5],
    colors: [PAL.silver, PAL.gold],
    build(b, c) {
      b.box(0.56, 0.08, 0.42, { y: 0.04, color: WOOD.walnut, r: 0.015 });
      for (const sx of [-1, 1]) {
        b.capsule(0.066, 0.4, { x: sx * 0.11, y: 0.4, color: c, finish: 'metal' });
        b.box(0.12, 0.07, 0.2, { x: sx * 0.11, y: 0.115, z: 0.03, color: tint(c, -0.08), r: 0.03, finish: 'metal' });
        b.sphere(0.07, { x: sx * 0.11, y: 0.47, z: 0.03, color: tint(c, 0.04), finish: 'metal', seg: 10 });
        b.sphere(0.1, { x: sx * 0.24, y: 1.23, color: c, finish: 'metal', seg: 12 });
        b.capsule(0.05, 0.32, { x: sx * 0.27, y: 1.0, z: 0.02, rz: sx * 0.06, color: tint(c, -0.05), finish: 'metal' });
        b.sphere(0.058, { x: sx * 0.28, y: 0.8, z: 0.04, color: c, finish: 'metal', seg: 9 });
      }
      b.lathe([[0.16, 0.66], [0.14, 0.78], [0.19, 1.05], [0.17, 1.25], [0.08, 1.32]], { sz: 0.75, color: c, finish: 'metal', seg: 20 });
      b.shape(heartShape(0.13), 0.02, { y: 1.09, z: 0.145, color: PAL.berry, finish: 'gloss', bevel: 0.004 });
      b.sphere(0.13, { y: 1.45, sy: 1.15, color: c, finish: 'metal', seg: 16 });
      b.box(0.19, 0.025, 0.02, { y: 1.46, z: 0.122, color: '#1d1530', r: 0 });
      b.capsule(0.035, 0.14, { y: 1.68, z: -0.06, rx: -0.6, color: PAL.berry, finish: 'fabric' });
      b.cyl(0.012, 0.012, 1.5, { x: 0.3, y: 0.83, z: 0.12, color: WOOD.honey, seg: 6 });
      b.cone(0.036, 0.16, { x: 0.3, y: 1.65, z: 0.12, color: PAL.silver, finish: 'metal', seg: 6 });
    },
  },
  barrel: {
    name: 'Barrel',
    mat: 'wood',
    size: [0.58, 0.72, 0.58],
    colors: [WOOD.oak, WOOD.walnut],
    build(b, c) {
      b.lathe([[0.001, 0], [0.21, 0], [0.26, 0.2], [0.275, 0.36], [0.26, 0.52], [0.21, 0.7], [0.19, 0.7], [0.19, 0.67], [0.001, 0.67]], { color: c, seg: 24 });
      for (const [y, r] of [[0.1, 0.24], [0.24, 0.267], [0.48, 0.267], [0.62, 0.24]] as const) b.torus(r, 0.013, { y, rx: Math.PI / 2, color: PAL.gold, finish: 'metal', seg: 26 });
      for (let i = 0; i < 9; i++) b.sphere(0.058, { x: Math.cos(i * 2.4) * (0.03 + (i % 3) * 0.055), y: 0.685, z: Math.sin(i * 2.4) * (0.03 + (i % 3) * 0.055), color: i % 3 ? '#f0525f' : '#a5d86a', finish: 'gloss', seg: 8 });
    },
  },
  crate: {
    name: 'Fruit Crate',
    mat: 'wood',
    size: [0.66, 0.42, 0.48],
    colors: ['#ff9a42', '#f0525f', '#ffd23d'],
    build(b, c) {
      for (const y of [0.05, 0.15, 0.25]) for (const s of [-1, 1]) {
        b.box(0.64, 0.075, 0.02, { y, z: s * 0.22, color: WOOD.honey, r: 0 });
        b.box(0.02, 0.075, 0.44, { x: s * 0.31, y, color: tint(WOOD.honey, -0.04), r: 0 });
      }
      b.box(0.6, 0.02, 0.42, { y: 0.02, color: WOOD.oak, r: 0 });
      for (let i = 0; i < 12; i++) b.sphere(0.075, { x: -0.22 + (i % 4) * 0.147, y: 0.24 + ((i * 7) % 3) * 0.025, z: -0.13 + Math.floor(i / 4) * 0.13, color: i % 5 === 2 ? tint(c, 0.06) : c, finish: 'gloss', seg: 9 });
      for (let i = 0; i < 3; i++) leaf(b, -0.15 + i * 0.16, 0.33, 0.02, 0.11, i * 1.3, 0.4, PAL.leaf);
    },
  },
  sandcastle: {
    name: 'Sand Castle',
    mat: 'ceramic',
    size: [0.84, 0.72, 0.7],
    colors: ['#f3d79c'],
    build(b, c) {
      b.sphere(0.36, { y: 0, sy: 0.25, sx: 1.12, color: tint(c, -0.03), seg: 16, theta: [0, Math.PI / 2] });
      b.box(0.34, 0.2, 0.3, { y: 0.16, color: c, r: 0.02 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        b.cyl(0.075, 0.09, 0.3, { x: sx * 0.19, y: 0.2, z: sz * 0.16, color: tint(c, 0.03), seg: 12 });
        for (let i = 0; i < 4; i++) b.box(0.035, 0.035, 0.035, { x: sx * 0.19 + Math.cos(i * 1.57) * 0.055, y: 0.365, z: sz * 0.16 + Math.sin(i * 1.57) * 0.055, color: c, r: 0 });
      }
      b.cyl(0.09, 0.11, 0.24, { y: 0.36, color: tint(c, 0.04), seg: 14 });
      b.cone(0.11, 0.13, { y: 0.54, color: c, seg: 14 });
      b.cyl(0.005, 0.005, 0.12, { y: 0.64, color: WOOD.oak, seg: 5 });
      b.box(0.07, 0.045, 0.006, { x: 0.036, y: 0.675, color: PAL.berry, r: 0 });
      b.box(0.09, 0.12, 0.01, { y: 0.13, z: 0.155, color: tint(c, -0.22), r: 0 });
      b.shape(starShape(0.05, 0.022, 5), 0.016, { x: 0.28, y: 0.09, z: 0.21, rx: -1.0, color: PAL.rose, bevel: 0 });
    },
  },
  signBoard: {
    name: 'Pavement Sign',
    mat: 'wood',
    size: [0.58, 0.9, 0.5],
    colors: [PAL.mint, PAL.rose, WOOD.honey],
    build(b, c) {
      for (const s of [-1, 1]) {
        b.box(0.56, 0.86, 0.03, { y: 0.44, z: s * 0.11, rx: -s * 0.24, color: c, r: 0.012 });
        b.box(0.46, 0.7, 0.008, { y: 0.45, z: s * 0.127, rx: -s * 0.24, color: '#3a3548', r: 0 });
      }
      b.shape(heartShape(0.17), 0.006, { y: 0.61, z: 0.095, rx: -0.24, color: PAL.rose, bevel: 0 });
      for (let i = 0; i < 3; i++) b.box(0.3 - i * 0.05, 0.022, 0.006, { y: 0.42 - i * 0.08, z: 0.143 + i * 0.019, rx: -0.24, color: i === 1 ? PAL.butter : '#fff6e8', r: 0 });
    },
  },
  ropePosts: {
    name: 'Velvet Rope',
    mat: 'metal',
    size: [1.1, 0.98, 0.34],
    colors: [PAL.berry, '#7a5ad8'],
    build(b, c) {
      for (const sx of [-1, 1]) {
        b.cyl(0.14, 0.16, 0.04, { x: sx * 0.39, y: 0.02, color: PAL.gold, finish: 'metal', seg: 20 });
        b.cyl(0.02, 0.024, 0.86, { x: sx * 0.39, y: 0.46, color: PAL.gold, finish: 'metal', seg: 10 });
        b.sphere(0.05, { x: sx * 0.39, y: 0.92, color: PAL.gold, finish: 'metal', seg: 12 });
      }
      b.tube([v3(-0.39, 0.82, 0), v3(-0.2, 0.62, 0), v3(0, 0.55, 0), v3(0.2, 0.62, 0), v3(0.39, 0.82, 0)], 0.032, { color: c, finish: 'fabric', seg: 20 });
    },
  },
  skis: {
    name: 'Skis',
    mat: 'wood',
    size: [0.52, 1.7, 0.34],
    colors: [PAL.rose, PAL.sky, PAL.butter],
    build(b, c) {
      b.box(0.5, 0.05, 0.32, { y: 0.025, color: WOOD.walnut, r: 0.012 });
      for (const sx of [-1, 1]) {
        b.box(0.085, 1.5, 0.02, { x: sx * 0.07, y: 0.8, z: -0.02, rx: -0.1, color: c, r: 0.008, finish: 'gloss' });
        b.cyl(0.043, 0.043, 0.02, { x: sx * 0.07, y: 1.55, z: -0.095, rx: Math.PI / 2 - 0.1, color: c, finish: 'gloss', seg: 14 });
        b.box(0.08, 0.08, 0.04, { x: sx * 0.07, y: 0.72, z: 0.01, rx: -0.1, color: INK, r: 0.01 });
        b.box(0.087, 0.05, 0.022, { x: sx * 0.07, y: 1.2, z: -0.06, rx: -0.1, color: '#ffffff', r: 0 });
        b.cyl(0.01, 0.01, 1.2, { x: sx * 0.2, y: 0.64, z: 0.02, rx: -0.12, rz: sx * 0.03, color: PAL.silver, finish: 'metal', seg: 6 });
        b.torus(0.045, 0.008, { x: sx * 0.2, y: 0.16, z: 0.08, rx: Math.PI / 2, color: INK, seg: 12 });
        b.capsule(0.02, 0.08, { x: sx * 0.19, y: 1.23, z: -0.05, color: INK });
      }
    },
  },
  sled: {
    name: 'Sled',
    mat: 'wood',
    size: [0.5, 1.15, 0.34],
    colors: [PAL.berry, PAL.mint, WOOD.honey],
    build(b, c) {
      for (const sx of [-1, 1]) b.tube([v3(sx * 0.18, 0.02, 0.1), v3(sx * 0.18, 0.5, 0.0), v3(sx * 0.18, 0.95, -0.09), v3(sx * 0.18, 1.1, -0.02), v3(sx * 0.18, 1.04, 0.07)], 0.02, { color: PAL.gold, finish: 'metal', seg: 24 });
      for (let i = 0; i < 4; i++) b.box(0.075, 0.82, 0.024, { x: -0.15 + i * 0.1, y: 0.5, z: 0.06, rx: -0.2, color: i % 2 ? tint(c, 0.06) : c, r: 0.008, seg: 1 });
      for (const y of [0.22, 0.72]) b.box(0.42, 0.05, 0.03, { y, z: 0.075 - (y - 0.22) * 0.2, rx: -0.2, color: WOOD.walnut, r: 0 });
      b.tube([v3(-0.16, 1.0, 0.05), v3(-0.05, 0.78, 0.12), v3(0.08, 0.8, 0.12), v3(0.16, 1.0, 0.05)], 0.01, { color: '#fff1d6', finish: 'fabric', seg: 16 });
    },
  },
  towelLadder: {
    name: 'Towel Ladder',
    mat: 'wood',
    size: [0.62, 1.6, 0.36],
    colors: [PAL.mint, PAL.blush, PAL.lilac],
    build(b, c) {
      for (const sx of [-1, 1]) b.box(0.045, 1.6, 0.045, { x: sx * 0.27, y: 0.79, z: 0.02, rx: -0.14, color: WOOD.honey, r: 0.01, seg: 1 });
      for (let i = 0; i < 5; i++) b.cyl(0.018, 0.018, 0.54, { y: 0.22 + i * 0.3, z: 0.1 - i * 0.042, rz: Math.PI / 2, color: WOOD.honey, seg: 8 });
      ([[4, 0.36, 0.34, c, 0], [2, 0.4, 0.3, '#fffaf0', 0.02], [1, 0.3, 0.2, tint(c, -0.06), -0.06]] as const).forEach(([i, w, h, col, x]) => {
        b.box(w, h, 0.05, { x, y: 0.24 + i * 0.3 - h / 2 + 0.02, z: 0.115 - i * 0.042, color: col, r: 0.015, seg: 1, finish: 'fabric' });
        b.box(w * 1.01, 0.025, 0.054, { x, y: 0.24 + i * 0.3 - h + 0.08, z: 0.115 - i * 0.042, color: tint(c, 0.08), r: 0, finish: 'fabric' });
      });
    },
  },
  vasePedestal: {
    name: 'Vase on a Pillar',
    mat: 'ceramic',
    size: [0.46, 1.4, 0.46],
    colors: ['#6f9fe0', PAL.rose, PAL.gold],
    build(b, c) {
      for (const [y, s] of [[0.04, 0.42], [0.74, 0.4]] as const) b.box(s, 0.07, s, { y, color: '#ffffff', r: 0.012 });
      b.cyl(0.13, 0.15, 0.64, { y: 0.39, color: '#fbf4ec', seg: 18 });
      for (let i = 0; i < 10; i++) b.cyl(0.013, 0.014, 0.6, { x: Math.cos(i * 0.628) * 0.14, y: 0.39, z: Math.sin(i * 0.628) * 0.14, color: '#ffffff', seg: 5 });
      b.lathe([[0.001, 0.775], [0.06, 0.775], [0.13, 0.9], [0.1, 1.02], [0.055, 1.07], [0.075, 1.12]], { color: c, finish: c === PAL.gold ? 'metal' : 'gloss', seg: 20 });
      b.torus(0.128, 0.006, { y: 0.92, rx: Math.PI / 2, color: '#ffffff', finish: 'gloss', seg: 22 });
      for (let i = 0; i < 7; i++) flower(b, Math.cos(i * 0.9) * (i ? 0.11 : 0), 1.22 + (i % 3) * 0.05, Math.sin(i * 0.9) * (i ? 0.11 : 0), 0.05, i % 2 ? '#ffffff' : PAL.blush);
      foliage(b, 0.08, { y: 1.15, n: 5, color: PAL.sage });
    },
  },
  robotVacuum: {
    name: 'Robot Vacuum',
    mat: 'metal',
    size: [0.42, 0.14, 0.42],
    glow: true,
    colors: ['#ffffff', PAL.mint, PAL.lilac],
    build(b, c) {
      b.cyl(0.19, 0.2, 0.08, { y: 0.05, color: c, finish: 'gloss', seg: 26 });
      b.cyl(0.07, 0.07, 0.025, { y: 0.1, color: INK, finish: 'gloss', seg: 18 });
      b.torus(0.13, 0.006, { y: 0.09, rx: Math.PI / 2, color: '#9ff2ff', finish: 'glow', tag: 'glow', seg: 26 });
      for (const sx of [-1, 1]) {
        b.cone(0.03, 0.045, { x: sx * 0.08, y: 0.115, z: -0.1, color: c, finish: 'gloss', seg: 8 });
        b.sphere(0.014, { x: sx * 0.05, y: 0.07, z: 0.19, color: '#2a1f36', finish: 'gloss', seg: 7 });
      }
    },
  },
};

export const RUG_EXTRAS: Record<string, ItemDef> = {
  rugRunner: flat({
    name: 'Runner Rug',
    mat: 'textile',
    size: [1.9, 0.04, 0.66],
    colors: [PAL.sky, PAL.rose, PAL.sage],
    build(b, c) {
      b.box(1.8, 0.022, 0.64, { y: 0.011, color: c, r: 0.008, seg: 1, finish: 'fabric' });
      b.box(1.68, 0.024, 0.52, { y: 0.012, color: tint(c, 0.1), r: 0, finish: 'fabric' });
      for (let i = 0; i < 6; i++) b.box(0.17, 0.026, 0.17, { x: -0.68 + i * 0.272, y: 0.0135, ry: Math.PI / 4, color: i % 2 ? '#fffaf0' : tint(c, -0.08), r: 0, finish: 'fabric' });
      for (const sx of [-1, 1]) for (let i = 0; i < 8; i++) b.box(0.05, 0.012, 0.02, { x: sx * 0.92, y: 0.007, z: -0.28 + i * 0.08, color: '#fffaf0', r: 0, finish: 'fabric' });
    },
  }),
  rugCloud: flat({
    name: 'Cloud Rug',
    mat: 'textile',
    size: [1.6, 0.04, 1.1],
    colors: ['#ffffff', '#cfe8ff', PAL.blush],
    build(b, c) {
      for (const [x, z, r] of [[0, 0, 0.46], [-0.42, 0.1, 0.36], [0.44, 0.1, 0.34], [0.2, -0.2, 0.34], [-0.2, -0.18, 0.32]] as const) b.cyl(r, r, 0.03, { x, y: 0.015, z, color: c, finish: 'fabric', seg: 24 });
      for (const sx of [-1, 1]) b.cyl(0.034, 0.034, 0.004, { x: sx * 0.17, y: 0.032, z: 0.02, color: INK, seg: 12 });
      b.torus(0.06, 0.008, { y: 0.03, z: 0.07, rx: Math.PI / 2, arc: Math.PI, color: INK, seg: 12 });
      for (const sx of [-1, 1]) b.cyl(0.055, 0.055, 0.004, { x: sx * 0.31, y: 0.031, z: 0.1, color: PAL.rose, seg: 12 });
    },
  }),
  rugHeart: flat({
    name: 'Heart Rug',
    mat: 'textile',
    size: [1.35, 0.04, 1.3],
    colors: [PAL.rose, PAL.lilac, PAL.peach],
    build(b, c) {
      b.shape(heartShape(1.1), 0.02, { y: 0.012, z: 0.03, rx: -Math.PI / 2, color: c, finish: 'fabric', bevel: 0 });
      b.shape(heartShape(0.88), 0.022, { y: 0.014, z: 0.03, rx: -Math.PI / 2, color: tint(c, 0.1), finish: 'fabric', bevel: 0 });
      b.shape(heartShape(0.5), 0.024, { y: 0.0155, z: 0.02, rx: -Math.PI / 2, color: '#fffaf0', finish: 'fabric', bevel: 0 });
    },
  }),
};
