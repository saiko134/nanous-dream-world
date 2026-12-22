/**
 * More small things, so a room never has to repeat itself: toys, desk finds,
 * kitchen helpers, treats, beauty, crafts, magic, travel and keepsakes.
 * Modelled lean (few segments): a big room holds well over a hundred of them.
 */
import type { ItemDef } from '../itemTypes';
import type { ModelBuilder } from '../../../three/builder';
import { heartShape, starShape } from '../../../three/builder';
import { PAL, WOOD, flower, foliage, leaf, puff, tint, v3 } from './kit';

const INK = '#3a2f55';
const surface = (d: Omit<ItemDef, 'mount'>): ItemDef => ({ ...d, mount: 'surface' });

/** two dots and a smile, for anything that deserves a face */
function face(b: ModelBuilder, x: number, y: number, z: number, s: number, color = '#2a1f36') {
  for (const sx of [-1, 1]) b.sphere(0.012 * s, { x: x + sx * 0.03 * s, y, z, color, finish: 'gloss', seg: 6 });
  b.torus(0.012 * s, 0.003 * s, { x, y: y - 0.014 * s, z, rz: Math.PI, arc: Math.PI, color, seg: 8 });
}

const COVERS = [PAL.rose, PAL.butter, PAL.sky, PAL.mint, PAL.lav, PAL.peach, '#fff1d6', PAL.berry, PAL.sage];

export const THINGS: Record<string, ItemDef> = {
  /* ---------------- books & papers ---------------- */
  bookRow: surface({
    name: 'Row of Books',
    mat: 'paper',
    size: [0.6, 0.36, 0.26],
    colors: [PAL.rose, PAL.sky, PAL.sage],
    build(b, c) {
      let x = -0.28;
      for (let i = 0; i < 9; i++) {
        const w = 0.045 + ((i * 7) % 4) * 0.009;
        const h = 0.25 + ((i * 5) % 6) * 0.018;
        const col = i % 3 === 0 ? c : COVERS[(i * 4 + 1) % COVERS.length];
        const lean = i === 8 ? 0.16 : 0;
        b.box(w, h, 0.2, { x: x + w / 2 + lean * 0.12, y: h / 2 + lean * 0.01, rz: -lean * -1, color: col, r: 0.006, seg: 1 });
        b.box(w * 0.72, 0.02, 0.004, { x: x + w / 2 + lean * 0.12, y: h * 0.76, z: 0.101, rz: lean, color: '#fff6e0', r: 0 });
        x += w + 0.004;
      }
    },
  }),
  bookEnds: surface({
    name: 'Cat Book Ends',
    mat: 'paper',
    size: [0.52, 0.34, 0.22],
    colors: [PAL.gold, '#ffffff', INK],
    build(b, c) {
      const f = c === PAL.gold ? 'metal' : 'gloss';
      for (const s of [-1, 1]) {
        b.box(0.09, 0.02, 0.18, { x: s * 0.2, y: 0.01, color: c, finish: f, r: 0.004 });
        b.sphere(0.055, { x: s * 0.2, y: 0.08, sy: 1.3, color: c, finish: f, seg: 12 });
        b.sphere(0.042, { x: s * 0.2, y: 0.185, color: c, finish: f, seg: 12 });
        for (const e of [-1, 1]) b.cone(0.017, 0.04, { x: s * 0.2 + e * 0.024, y: 0.23, color: c, finish: f, seg: 6 });
      }
      [PAL.berry, PAL.butter, PAL.sky, PAL.lav, PAL.mint].forEach((col, i) => {
        const h = 0.24 + ((i * 3) % 4) * 0.025;
        b.box(0.054, h, 0.18, { x: -0.115 + i * 0.0575, y: h / 2, color: col, r: 0.006, seg: 1 });
        b.box(0.036, 0.018, 0.004, { x: -0.115 + i * 0.0575, y: h * 0.75, z: 0.091, color: '#fff6e0', r: 0 });
      });
    },
  }),
  openBook: surface({
    name: 'Open Book',
    mat: 'paper',
    size: [0.42, 0.2, 0.3],
    colors: [PAL.bord, '#4b3a8c', PAL.leafD],
    build(b, c) {
      b.box(0.12, 0.05, 0.16, { y: 0.025, color: WOOD.walnut, r: 0.01 });
      for (const s of [-1, 1]) {
        b.box(0.2, 0.012, 0.25, { x: s * 0.098, y: 0.105, z: 0.01, rx: 0.42, rz: s * 0.12, color: c, r: 0.004, seg: 1 });
        b.box(0.185, 0.02, 0.23, { x: s * 0.095, y: 0.118, z: 0.012, rx: 0.42, rz: s * 0.12, color: '#fff9ea', r: 0.004, seg: 1 });
        for (let i = 0; i < 4; i++) b.box(0.12, 0.003, 0.008, { x: s * 0.095, y: 0.164 - i * 0.02, z: -0.055 + i * 0.042, rx: 0.42, rz: s * 0.12, color: '#c9b8dc', r: 0 });
      }
      b.box(0.014, 0.004, 0.16, { x: 0.02, y: 0.11, z: 0.07, rx: 0.42, color: PAL.berry, r: 0 });
    },
  }),
  fileBox: surface({
    name: 'Paper Files',
    mat: 'paper',
    size: [0.36, 0.34, 0.26],
    colors: [PAL.sky, PAL.blush, PAL.mint],
    build(b, c) {
      for (let i = 0; i < 3; i++) {
        const x = -0.115 + i * 0.115;
        const col = tint(c, (i - 1) * 0.07);
        b.box(0.1, 0.2, 0.24, { x, y: 0.1, color: col, r: 0.006, seg: 1 });
        b.box(0.1, 0.1, 0.1, { x, y: 0.22, z: -0.07, color: col, r: 0.006, seg: 1 });
        b.box(0.07, 0.24, 0.16, { x, y: 0.2, z: -0.02, color: '#fffdf5', r: 0 });
        b.cyl(0.018, 0.018, 0.004, { x, y: 0.12, z: 0.122, rx: Math.PI / 2, color: '#ffffff', seg: 12 });
      }
    },
  }),
  scrolls: surface({
    name: 'Scrolls',
    mat: 'paper',
    size: [0.36, 0.22, 0.24],
    colors: ['#f6e3bd', '#efd2c2'],
    build(b, c) {
      ([[0.045, -0.06], [0.045, 0.045], [0.12, -0.008]] as const).forEach(([y, z], i) => {
        b.cyl(0.042, 0.042, 0.28, { y, z, rz: Math.PI / 2, color: tint(c, i * 0.03), seg: 12 });
        for (const s of [-1, 1]) {
          b.cyl(0.018, 0.018, 0.03, { x: s * 0.152, y, z, rz: Math.PI / 2, color: WOOD.walnut, seg: 8 });
          b.sphere(0.02, { x: s * 0.165, y, z, color: PAL.gold, finish: 'metal', seg: 7 });
        }
        b.cyl(0.044, 0.044, 0.03, { y, z, rz: Math.PI / 2, color: [PAL.berry, '#5a6cd0', PAL.leafD][i], seg: 12 });
      });
    },
  }),
  diary: surface({
    name: 'Secret Diary',
    mat: 'paper',
    size: [0.3, 0.2, 0.24],
    colors: [PAL.lilac, PAL.rose, PAL.mint],
    build(b, c) {
      b.box(0.2, 0.05, 0.22, { x: -0.02, y: 0.025, ry: 0.12, color: '#fffdf5', r: 0 });
      for (const y of [0.006, 0.052]) b.box(0.215, 0.012, 0.235, { x: -0.02, y, ry: 0.12, color: c, r: 0.004, seg: 1 });
      b.shape(heartShape(0.09), 0.006, { x: -0.02, y: 0.06, z: 0.0, rx: -Math.PI / 2, rz: 0.12, color: '#ffffff', bevel: 0 });
      b.box(0.03, 0.06, 0.05, { x: 0.09, y: 0.03, z: -0.015, ry: 0.12, color: PAL.gold, finish: 'metal', r: 0 });
      b.cyl(0.007, 0.007, 0.17, { x: 0.1, y: 0.1, z: 0.03, rz: -0.5, rx: 0.2, color: PAL.berry, finish: 'gloss', seg: 6 });
      b.sphere(0.022, { x: 0.135, y: 0.175, z: 0.045, sy: 1.4, color: '#ffffff', finish: 'fabric', seg: 8 });
    },
  }),

  /* ---------------- desk & study ---------------- */
  typewriter: surface({
    name: 'Typewriter',
    mat: 'metal',
    size: [0.4, 0.3, 0.34],
    colors: [PAL.mint, PAL.rose, PAL.butter],
    build(b, c) {
      b.box(0.38, 0.1, 0.32, { y: 0.05, color: c, r: 0.03, finish: 'gloss' });
      b.box(0.34, 0.09, 0.14, { y: 0.13, z: -0.08, color: tint(c, 0.04), r: 0.03, finish: 'gloss' });
      b.cyl(0.03, 0.03, 0.4, { y: 0.19, z: -0.09, rz: Math.PI / 2, color: INK, seg: 10 });
      b.box(0.24, 0.12, 0.006, { y: 0.23, z: -0.1, rx: -0.15, color: '#fffdf5', r: 0 });
      for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) b.cyl(0.014, 0.014, 0.012, { x: -0.13 + i * 0.05 + r * 0.008, y: 0.106 - r * 0.004, z: 0.03 + r * 0.04, color: '#fffaf0', seg: 8 });
    },
  }),
  alarmClock: surface({
    name: 'Alarm Clock',
    mat: 'metal',
    size: [0.24, 0.3, 0.14],
    colors: [PAL.rose, PAL.sky, PAL.butter],
    build(b, c) {
      b.cyl(0.1, 0.1, 0.08, { y: 0.13, rx: Math.PI / 2, color: c, finish: 'gloss', seg: 20 });
      b.cyl(0.08, 0.08, 0.01, { y: 0.13, z: 0.042, rx: Math.PI / 2, color: '#fffaf0', seg: 18 });
      b.box(0.01, 0.05, 0.006, { y: 0.15, z: 0.05, color: INK, r: 0 });
      b.box(0.04, 0.01, 0.006, { x: 0.018, y: 0.13, z: 0.05, color: INK, r: 0 });
      for (const sx of [-1, 1]) {
        b.sphere(0.04, { x: sx * 0.07, y: 0.24, sy: 0.7, color: PAL.gold, finish: 'metal', seg: 10 });
        b.cyl(0.01, 0.014, 0.05, { x: sx * 0.06, y: 0.025, rz: sx * 0.3, color: PAL.gold, finish: 'metal', seg: 6 });
      }
    },
  }),
  camera: surface({
    name: 'Camera',
    mat: 'metal',
    size: [0.28, 0.22, 0.2],
    colors: [PAL.mint, PAL.blush, '#8f7ad6'],
    build(b, c) {
      b.box(0.26, 0.15, 0.1, { y: 0.08, color: c, r: 0.03, finish: 'satin' });
      b.box(0.26, 0.05, 0.104, { y: 0.08, color: '#fff6e8', r: 0.01 });
      b.box(0.1, 0.05, 0.07, { y: 0.17, color: tint(c, -0.08), r: 0.015 });
      b.cyl(0.055, 0.06, 0.07, { y: 0.085, z: 0.08, rx: Math.PI / 2, color: INK, finish: 'gloss', seg: 18 });
      b.cyl(0.036, 0.036, 0.01, { y: 0.085, z: 0.118, rx: Math.PI / 2, color: '#9fd3ff', finish: 'gloss', seg: 14 });
      b.cyl(0.018, 0.018, 0.02, { x: 0.09, y: 0.165, color: PAL.rose, finish: 'gloss', seg: 10 });
    },
  }),
  radio: surface({
    name: 'Radio',
    mat: 'wood',
    size: [0.42, 0.36, 0.18],
    colors: [PAL.peach, PAL.mint, PAL.lilac],
    build(b, c) {
      b.box(0.4, 0.24, 0.15, { y: 0.13, color: c, r: 0.05, finish: 'satin' });
      b.cyl(0.075, 0.075, 0.012, { x: -0.09, y: 0.13, z: 0.077, rx: Math.PI / 2, color: '#fff6e8', seg: 18 });
      for (let i = 0; i < 4; i++) b.box(0.11, 0.008, 0.006, { x: -0.09, y: 0.09 + i * 0.026, z: 0.085, color: tint(c, -0.2), r: 0 });
      b.box(0.14, 0.05, 0.01, { x: 0.09, y: 0.18, z: 0.077, color: '#fff3c8', r: 0 });
      for (const x of [0.05, 0.13]) b.cyl(0.024, 0.024, 0.02, { x, y: 0.09, z: 0.082, rx: Math.PI / 2, color: PAL.gold, finish: 'metal', seg: 12 });
      b.cyl(0.004, 0.004, 0.16, { x: 0.15, y: 0.29, rz: -0.35, color: PAL.silver, finish: 'metal', seg: 5 });
    },
  }),
  deskFan: surface({
    name: 'Little Fan',
    mat: 'metal',
    size: [0.3, 0.42, 0.22],
    colors: [PAL.sky, PAL.blush, PAL.mint],
    build(b, c) {
      b.cyl(0.09, 0.11, 0.03, { y: 0.015, color: c, finish: 'gloss', seg: 18 });
      b.cyl(0.016, 0.016, 0.16, { y: 0.1, color: c, finish: 'gloss', seg: 8 });
      b.torus(0.13, 0.01, { y: 0.27, z: 0.04, color: '#ffffff', finish: 'gloss', seg: 24 });
      for (let i = 0; i < 4; i++) b.sphere(0.055, { x: Math.cos((i / 4) * Math.PI * 2 + 0.4) * 0.06, y: 0.27 + Math.sin((i / 4) * Math.PI * 2 + 0.4) * 0.06, z: 0.03, sz: 0.2, color: tint(c, 0.05), finish: 'gloss', seg: 10 });
      b.sphere(0.03, { y: 0.27, z: 0.04, color: PAL.gold, finish: 'metal', seg: 8 });
      b.sphere(0.05, { y: 0.27, z: -0.03, sz: 0.9, color: c, finish: 'gloss', seg: 10 });
    },
  }),
  photoFrame: surface({
    name: 'Photo Frame',
    mat: 'wood',
    size: [0.28, 0.34, 0.14],
    colors: [PAL.gold, WOOD.white, PAL.rose],
    build(b, c) {
      b.box(0.27, 0.33, 0.025, { y: 0.165, rx: -0.12, color: c, r: 0.02, finish: 'satin' });
      b.box(0.2, 0.26, 0.008, { y: 0.165, z: 0.014, rx: -0.12, color: '#dff0ff', r: 0 });
      b.sphere(0.055, { y: 0.14, z: 0.018, sz: 0.2, color: '#2c2440', seg: 12 });
      for (const sx of [-1, 1]) b.cone(0.022, 0.05, { x: sx * 0.03, y: 0.195, z: 0.012, sz: 0.3, color: '#2c2440', seg: 6 });
      for (const sx of [-1, 1]) b.sphere(0.011, { x: sx * 0.02, y: 0.145, z: 0.029, color: PAL.butter, finish: 'gloss', seg: 6 });
      b.box(0.03, 0.24, 0.02, { y: 0.12, z: -0.045, rx: 0.28, color: tint(c, -0.1), r: 0 });
    },
  }),
  trophy: surface({
    name: 'Trophy',
    mat: 'metal',
    size: [0.28, 0.4, 0.18],
    colors: [PAL.gold, PAL.silver],
    build(b, c) {
      b.box(0.16, 0.08, 0.14, { y: 0.04, color: WOOD.walnut, r: 0.01 });
      b.lathe([[0.05, 0.08], [0.02, 0.12], [0.02, 0.17], [0.06, 0.21], [0.09, 0.3], [0.095, 0.37], [0.08, 0.37], [0.001, 0.3]], { color: c, finish: 'metal', seg: 18 });
      for (const sx of [-1, 1]) b.torus(0.04, 0.01, { x: sx * 0.095, y: 0.3, rz: sx > 0 ? -Math.PI / 2 : Math.PI / 2, arc: Math.PI, color: c, finish: 'metal', seg: 12 });
      b.shape(starShape(0.035, 0.016, 5), 0.008, { y: 0.31, z: 0.085, color: '#fffaf0', bevel: 0 });
    },
  }),
  hourglass: surface({
    name: 'Hourglass',
    mat: 'glass',
    size: [0.2, 0.32, 0.2],
    colors: [PAL.rose, PAL.butter, PAL.lav],
    build(b, c) {
      for (const y of [0.015, 0.305]) b.cyl(0.09, 0.09, 0.03, { y, color: WOOD.oak, seg: 18 });
      b.lathe([[0.07, 0.03], [0.065, 0.1], [0.012, 0.16], [0.065, 0.22], [0.07, 0.29]], { color: '#e8f6ff', finish: 'glass', seg: 16 });
      b.cone(0.055, 0.07, { y: 0.065, color: c, seg: 14 });
      b.cone(0.045, 0.06, { y: 0.21, rx: Math.PI, color: c, seg: 14 });
      for (let i = 0; i < 3; i++) b.cyl(0.008, 0.008, 0.28, { x: Math.cos(i * 2.1) * 0.08, y: 0.16, z: Math.sin(i * 2.1) * 0.08, color: PAL.gold, finish: 'metal', seg: 6 });
    },
  }),
  letters: surface({
    name: 'Letter Rack',
    mat: 'paper',
    size: [0.32, 0.26, 0.16],
    colors: [WOOD.white, WOOD.oak, PAL.mint],
    build(b, c) {
      b.box(0.3, 0.03, 0.15, { y: 0.015, color: c, r: 0.01 });
      for (const z of [-0.06, 0.06]) b.box(0.3, 0.13, 0.015, { y: 0.09, z, color: c, r: 0.006 });
      [[-0.05, 0.13, -0.02, '#fffaf0'], [0.04, 0.14, 0.01, PAL.blush], [0.0, 0.12, 0.035, '#dff0ff']].forEach(([x, y, z, col], i) => {
        b.box(0.2, 0.18, 0.008, { x: x as number, y: y as number, z: z as number, rz: (i - 1) * 0.12, color: col as string, r: 0 });
      });
      b.shape(heartShape(0.045), 0.006, { x: 0.02, y: 0.18, z: 0.045, color: PAL.berry, bevel: 0 });
    },
  }),
  calendar: surface({
    name: 'Desk Calendar',
    mat: 'paper',
    size: [0.28, 0.26, 0.16],
    colors: [PAL.rose, PAL.sky, PAL.mint],
    build(b, c) {
      for (const s of [-1, 1]) b.box(0.26, 0.23, 0.01, { y: 0.115, z: s * 0.035, rx: -s * 0.3, color: s > 0 ? '#fffdf5' : c, r: 0 });
      b.box(0.26, 0.06, 0.012, { y: 0.195, z: 0.017, rx: -0.3, color: c, r: 0 });
      for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) b.box(0.025, 0.022, 0.006, { x: -0.09 + i * 0.045, y: 0.135 - r * 0.042, z: 0.036 + r * 0.013, rx: -0.3, color: r === 1 && i === 2 ? PAL.berry : '#e4d8f2', r: 0 });
      for (let i = 0; i < 4; i++) b.torus(0.014, 0.003, { x: -0.09 + i * 0.06, y: 0.232, rz: 0, ry: Math.PI / 2, color: PAL.gold, finish: 'metal', seg: 8 });
    },
  }),
  chess: surface({
    name: 'Chess Board',
    mat: 'wood',
    size: [0.42, 0.18, 0.42],
    colors: [WOOD.walnut, PAL.lav],
    build(b, c) {
      b.box(0.42, 0.03, 0.42, { y: 0.015, color: c, r: 0.008 });
      for (let x = 0; x < 6; x++) for (let z = 0; z < 6; z++) if ((x + z) % 2) b.box(0.06, 0.004, 0.06, { x: -0.15 + x * 0.06, y: 0.032, z: -0.15 + z * 0.06, color: '#fff1d6', r: 0 });
      ([[-0.15, -0.15, 0, 0.13], [0.03, -0.09, 0, 0.09], [0.15, -0.03, 0, 0.08], [-0.03, 0.09, 1, 0.09], [0.09, 0.15, 1, 0.13], [-0.15, 0.09, 1, 0.08], [0.15, -0.15, 0, 0.11]] as const).forEach(([x, z, w, h]) => {
        const col = w ? '#fffaf0' : '#5a4a7a';
        b.cone(0.022, h * 0.7, { x, y: 0.03 + h * 0.35, z, color: col, finish: 'gloss', seg: 10 });
        b.sphere(0.017, { x, y: 0.03 + h * 0.8, z, color: col, finish: 'gloss', seg: 8 });
      });
    },
  }),
  snowGlobe: surface({
    name: 'Snow Globe',
    mat: 'glass',
    size: [0.26, 0.32, 0.26],
    colors: [PAL.rose, PAL.mint, PAL.lav],
    build(b, c) {
      b.cyl(0.1, 0.12, 0.07, { y: 0.035, color: c, finish: 'gloss', seg: 20 });
      b.torus(0.1, 0.008, { y: 0.07, rx: Math.PI / 2, color: PAL.gold, finish: 'metal' });
      b.sphere(0.12, { y: 0.19, color: '#dff3ff', finish: 'glass', seg: 18 });
      b.sphere(0.09, { y: 0.1, sy: 0.35, color: '#ffffff', seg: 12 });
      b.box(0.06, 0.05, 0.05, { y: 0.14, color: '#fff1d6', r: 0 });
      b.cone(0.05, 0.045, { y: 0.187, ry: Math.PI / 4, color: PAL.berry, seg: 4 });
      b.cone(0.025, 0.08, { x: 0.055, y: 0.16, color: PAL.leafD, seg: 8 });
      for (let i = 0; i < 6; i++) b.sphere(0.006, { x: Math.cos(i * 2.2) * 0.07, y: 0.2 + (i % 3) * 0.03, z: Math.sin(i * 2.2) * 0.07, color: '#ffffff', seg: 5 });
    },
  }),
  musicBox: surface({
    name: 'Music Box',
    mat: 'wood',
    size: [0.26, 0.34, 0.24],
    colors: [PAL.blush, PAL.lilac, PAL.mint],
    build(b, c) {
      b.box(0.24, 0.11, 0.2, { y: 0.055, color: c, r: 0.02, finish: 'satin' });
      b.box(0.24, 0.2, 0.02, { y: 0.2, z: -0.1, rx: -0.12, color: c, r: 0.015, finish: 'satin' });
      b.box(0.18, 0.14, 0.006, { y: 0.2, z: -0.087, rx: -0.12, color: '#eef4ff', r: 0, finish: 'gloss' });
      b.cone(0.045, 0.05, { y: 0.17, color: PAL.rose, seg: 14 });
      b.cyl(0.006, 0.006, 0.07, { y: 0.14, color: '#ffe1cf', seg: 6 });
      b.capsule(0.012, 0.04, { y: 0.21, color: PAL.rose });
      b.sphere(0.018, { y: 0.255, color: '#ffe1cf', seg: 8 });
      for (const sx of [-1, 1]) b.cyl(0.005, 0.005, 0.07, { x: sx * 0.02, y: 0.26, rz: sx * -0.5, color: '#ffe1cf', seg: 5 });
    },
  }),

  /* ---------------- toys & plushies ---------------- */
  piggyBank: surface({
    name: 'Piggy Bank',
    mat: 'ceramic',
    size: [0.3, 0.26, 0.22],
    colors: [PAL.pink, PAL.mint, PAL.butter],
    build(b, c) {
      b.sphere(0.11, { y: 0.13, sx: 1.2, color: c, finish: 'gloss', seg: 16 });
      b.cyl(0.035, 0.035, 0.03, { x: 0.13, y: 0.13, rz: Math.PI / 2, color: tint(c, -0.08), finish: 'gloss', seg: 12 });
      for (const sz of [-1, 1]) {
        b.cone(0.025, 0.05, { x: 0.07, y: 0.235, z: sz * 0.05, color: tint(c, -0.06), finish: 'gloss', seg: 8 });
        b.sphere(0.011, { x: 0.112, y: 0.17, z: sz * 0.045, color: '#2a1f36', finish: 'gloss', seg: 6 });
        for (const sx of [-1, 1]) b.cyl(0.02, 0.024, 0.05, { x: sx * 0.06, y: 0.025, z: sz * 0.05, color: tint(c, -0.06), finish: 'gloss', seg: 8 });
      }
      b.box(0.05, 0.006, 0.012, { y: 0.238, color: INK, r: 0 });
      b.cyl(0.03, 0.03, 0.008, { y: 0.245, rx: Math.PI / 2, color: PAL.gold, finish: 'metal', seg: 14 });
    },
  }),
  robot: surface({
    name: 'Toy Robot',
    mat: 'metal',
    size: [0.28, 0.38, 0.18],
    colors: [PAL.sky, PAL.mint, PAL.peach],
    build(b, c) {
      b.box(0.17, 0.15, 0.12, { y: 0.14, color: c, r: 0.02, finish: 'gloss' });
      b.box(0.13, 0.11, 0.11, { y: 0.28, color: tint(c, 0.05), r: 0.025, finish: 'gloss' });
      for (const sx of [-1, 1]) {
        b.box(0.05, 0.065, 0.09, { x: sx * 0.045, y: 0.033, color: INK, r: 0.01 });
        b.capsule(0.018, 0.08, { x: sx * 0.11, y: 0.14, rz: sx * 0.2, color: PAL.silver, finish: 'metal' });
        b.sphere(0.018, { x: sx * 0.028, y: 0.29, z: 0.055, color: '#fff3c8', finish: 'gloss', seg: 8 });
      }
      b.cyl(0.004, 0.004, 0.04, { y: 0.35, color: PAL.silver, finish: 'metal', seg: 5 });
      b.sphere(0.012, { y: 0.368, color: PAL.berry, finish: 'gloss', seg: 6 });
      b.shape(heartShape(0.05), 0.008, { y: 0.15, z: 0.063, color: PAL.berry, bevel: 0 });
    },
  }),
  toyTrain: surface({
    name: 'Toy Train',
    mat: 'wood',
    size: [0.46, 0.24, 0.16],
    colors: [PAL.rose, PAL.sky, PAL.mint],
    build(b, c) {
      b.box(0.17, 0.05, 0.12, { x: 0.12, y: 0.055, color: c, r: 0.01, finish: 'gloss' });
      b.cyl(0.045, 0.045, 0.12, { x: 0.14, y: 0.11, rz: Math.PI / 2, color: tint(c, 0.05), finish: 'gloss', seg: 14 });
      b.box(0.06, 0.1, 0.11, { x: 0.06, y: 0.13, color: c, r: 0.01, finish: 'gloss' });
      b.box(0.08, 0.015, 0.13, { x: 0.06, y: 0.187, color: PAL.butter, r: 0.005 });
      b.cyl(0.022, 0.014, 0.05, { x: 0.17, y: 0.17, color: PAL.gold, finish: 'metal', seg: 10 });
      b.sphere(0.022, { x: 0.18, y: 0.213, color: '#ffffff', seg: 8 });
      b.box(0.18, 0.05, 0.12, { x: -0.11, y: 0.055, color: PAL.butter, r: 0.01, finish: 'gloss' });
      [[-0.16, PAL.lav], [-0.1, PAL.mint], [-0.05, PAL.rose]].forEach(([x, col], i) => b.box(0.05, 0.05, 0.05, { x: x as number, y: 0.105 + (i === 1 ? 0.04 : 0), z: (i - 1) * 0.02, ry: i * 0.4, color: col as string, r: 0 }));
      for (const x of [0.18, 0.07, -0.05, -0.17]) for (const sz of [-1, 1]) b.cyl(0.03, 0.03, 0.015, { x, y: 0.03, z: sz * 0.065, rx: Math.PI / 2, color: INK, seg: 12 });
    },
  }),
  toyBlocks: surface({
    name: 'Toy Blocks',
    mat: 'wood',
    size: [0.34, 0.34, 0.22],
    colors: [PAL.rose, PAL.sky],
    build(b, c) {
      const cube = (x: number, y: number, z: number, col: string, ry: number) => {
        b.box(0.14, 0.14, 0.14, { x, y, z, ry, color: col, r: 0.02, seg: 1, finish: 'satin' });
        b.box(0.09, 0.09, 0.004, { x: x + Math.sin(ry) * 0.071, y, z: z + Math.cos(ry) * 0.071, ry, color: '#fffaf0', r: 0 });
      };
      cube(-0.085, 0.07, 0, c, 0.15);
      cube(0.08, 0.07, 0.01, PAL.butter, -0.2);
      cube(0, 0.21, 0, PAL.mint, 0.1);
      b.cone(0.05, 0.06, { y: 0.31, color: PAL.lav, seg: 4 });
    },
  }),
  stackRings: surface({
    name: 'Stacking Rings',
    mat: 'wood',
    size: [0.24, 0.32, 0.24],
    colors: [PAL.butter, PAL.blush],
    build(b, c) {
      b.cyl(0.1, 0.11, 0.03, { y: 0.015, color: WOOD.oak, seg: 18 });
      b.cyl(0.012, 0.012, 0.26, { y: 0.15, color: WOOD.oak, seg: 8 });
      [PAL.rose, PAL.peach, c, PAL.mint, PAL.sky].forEach((col, i) => b.torus(0.075 - i * 0.01, 0.026 - i * 0.001, { y: 0.055 + i * 0.045, rx: Math.PI / 2, color: col, finish: 'gloss', seg: 16 }));
      b.sphere(0.03, { y: 0.285, color: PAL.lav, finish: 'gloss', seg: 10 });
    },
  }),
  toyCar: surface({
    name: 'Toy Car',
    mat: 'metal',
    size: [0.32, 0.18, 0.18],
    colors: [PAL.sky, PAL.rose, PAL.butter, PAL.mint],
    build(b, c) {
      b.box(0.3, 0.07, 0.15, { y: 0.07, color: c, r: 0.03, finish: 'gloss' });
      b.box(0.16, 0.07, 0.13, { x: -0.01, y: 0.135, color: '#eaf6ff', r: 0.03, finish: 'gloss' });
      b.box(0.15, 0.02, 0.13, { x: -0.01, y: 0.165, color: c, r: 0.01, finish: 'gloss' });
      for (const x of [-0.09, 0.09]) for (const sz of [-1, 1]) b.cyl(0.034, 0.034, 0.025, { x, y: 0.034, z: sz * 0.075, rx: Math.PI / 2, color: INK, seg: 12 });
      for (const sz of [-1, 1]) b.sphere(0.014, { x: 0.147, y: 0.08, z: sz * 0.045, color: '#fff3c8', finish: 'gloss', seg: 6 });
    },
  }),
  puzzleCube: surface({
    name: 'Puzzle Cube',
    mat: 'wood',
    size: [0.22, 0.22, 0.22],
    colors: [INK],
    build(b, c) {
      b.box(0.18, 0.18, 0.18, { y: 0.09, ry: 0.4, color: c, r: 0.015 });
      const cols = [PAL.rose, PAL.butter, PAL.sky, PAL.mint, '#ffffff', PAL.peach];
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) {
          const u = (i - 1) * 0.056;
          const w = (j - 1) * 0.056;
          const put = (x: number, y: number, z: number, sx: number, sy: number, sz: number, col: string) => b.box(sx, sy, sz, { x: x * Math.cos(0.4) + z * Math.sin(0.4), y: 0.09 + y, z: -x * Math.sin(0.4) + z * Math.cos(0.4), ry: 0.4, color: col, r: 0 });
          put(u, w, 0.091, 0.048, 0.048, 0.004, cols[(i * 2 + j * 5) % 6]);
          put(0.091, w, u, 0.004, 0.048, 0.048, cols[(i + j * 3 + 2) % 6]);
          put(u, 0.091, w, 0.048, 0.004, 0.048, cols[(i * 4 + j + 1) % 6]);
        }
    },
  }),
  spinningTop: surface({
    name: 'Spinning Top',
    mat: 'wood',
    size: [0.24, 0.26, 0.24],
    colors: [PAL.rose, PAL.lav, PAL.mint],
    build(b, c) {
      b.lathe([[0.001, 0], [0.02, 0.03], [0.09, 0.09], [0.11, 0.12]], { color: c, finish: 'gloss', seg: 20 });
      b.lathe([[0.11, 0.12], [0.09, 0.15], [0.03, 0.18], [0.001, 0.18]], { color: PAL.butter, finish: 'gloss', seg: 20 });
      b.torus(0.108, 0.01, { y: 0.12, rx: Math.PI / 2, color: '#ffffff', finish: 'gloss', seg: 24 });
      b.cyl(0.012, 0.014, 0.07, { y: 0.21, color: WOOD.oak, seg: 8 });
      b.sphere(0.02, { y: 0.24, color: PAL.berry, finish: 'gloss', seg: 8 });
    },
  }),
  bunny: surface({
    name: 'Bunny Plush',
    mat: 'soft',
    size: [0.28, 0.46, 0.26],
    colors: ['#ffffff', PAL.blush, PAL.lilac],
    build(b, c) {
      b.sphere(0.1, { y: 0.09, sz: 0.9, color: c, finish: 'fabric', seg: 14 });
      b.sphere(0.055, { y: 0.09, z: 0.05, color: tint(c, 0.06), finish: 'fabric', seg: 10 });
      b.sphere(0.085, { y: 0.24, color: c, finish: 'fabric', seg: 14 });
      for (const sx of [-1, 1]) {
        b.capsule(0.022, 0.09, { x: sx * 0.04, y: 0.37, rz: -sx * 0.12, sz: 0.6, color: c, finish: 'fabric' });
        b.capsule(0.012, 0.07, { x: sx * 0.04, y: 0.37, z: 0.012, rz: -sx * 0.12, sz: 0.4, color: PAL.rose, finish: 'fabric' });
        b.sphere(0.035, { x: sx * 0.07, y: 0.03, z: 0.08, sz: 1.3, color: c, finish: 'fabric', seg: 10 });
        b.capsule(0.022, 0.06, { x: sx * 0.09, y: 0.13, z: 0.03, rz: sx * 0.7, color: c, finish: 'fabric' });
      }
      face(b, 0, 0.25, 0.08, 1);
      b.sphere(0.012, { y: 0.238, z: 0.086, color: PAL.rose, seg: 6 });
    },
  }),
  whale: surface({
    name: 'Whale Plush',
    mat: 'soft',
    size: [0.42, 0.28, 0.26],
    colors: [PAL.sky, PAL.lav, PAL.mint],
    build(b, c) {
      b.sphere(0.12, { x: 0.05, y: 0.11, sx: 1.25, sy: 0.9, color: c, finish: 'fabric', seg: 16 });
      b.sphere(0.11, { x: 0.06, y: 0.075, sx: 1.2, sy: 0.65, color: '#ffffff', finish: 'fabric', seg: 14 });
      b.capsule(0.03, 0.08, { x: -0.12, y: 0.14, rz: 1.0, color: c, finish: 'fabric' });
      for (const sz of [-1, 1]) {
        b.sphere(0.045, { x: -0.17, y: 0.2, z: sz * 0.04, sy: 0.35, rx: sz * 0.4, color: c, finish: 'fabric', seg: 8 });
        b.sphere(0.011, { x: 0.15, y: 0.13, z: sz * 0.07, color: '#2a1f36', finish: 'gloss', seg: 6 });
        b.sphere(0.045, { x: 0.06, y: 0.05, z: sz * 0.11, sy: 0.35, color: tint(c, -0.06), finish: 'fabric', seg: 8 });
      }
      for (const sx of [-1, 1]) b.tube([v3(0.05, 0.21, 0), v3(0.05 + sx * 0.015, 0.25, 0), v3(0.05 + sx * 0.04, 0.25, 0)], 0.008, { color: '#dff3ff', finish: 'gloss', seg: 6 });
    },
  }),
  dino: surface({
    name: 'Dino Plush',
    mat: 'soft',
    size: [0.36, 0.38, 0.22],
    colors: [PAL.sage, PAL.peach, PAL.lav],
    build(b, c) {
      b.sphere(0.1, { y: 0.12, sx: 1.1, color: c, finish: 'fabric', seg: 14 });
      b.capsule(0.035, 0.12, { x: 0.08, y: 0.22, rz: -0.35, color: c, finish: 'fabric' });
      b.sphere(0.058, { x: 0.115, y: 0.31, sx: 1.2, color: c, finish: 'fabric', seg: 12 });
      b.cone(0.045, 0.14, { x: -0.13, y: 0.09, rz: 1.25, color: c, finish: 'fabric', seg: 10 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(0.026, 0.03, 0.07, { x: sx * 0.06, y: 0.035, z: sz * 0.055, color: tint(c, -0.05), finish: 'fabric', seg: 8 });
      for (let i = 0; i < 5; i++) b.cone(0.024, 0.045, { x: 0.05 - i * 0.045, y: 0.255 - i * i * 0.008 - i * 0.012, rz: 0.2 + i * 0.12, color: PAL.butter, seg: 6 });
      for (const sz of [-1, 1]) b.sphere(0.01, { x: 0.145, y: 0.33, z: sz * 0.035, color: '#2a1f36', finish: 'gloss', seg: 6 });
    },
  }),
  dollhouse: surface({
    name: 'Doll House',
    mat: 'wood',
    size: [0.52, 0.6, 0.32],
    colors: [PAL.blush, PAL.lilac, PAL.butter],
    build(b, c) {
      b.box(0.44, 0.36, 0.28, { y: 0.18, color: c, r: 0.01, finish: 'satin' });
      for (const sx of [-1, 1]) b.box(0.34, 0.03, 0.32, { x: sx * 0.12, y: 0.46, rz: -sx * 0.7, color: PAL.berry, r: 0.01, finish: 'satin' });
      b.cyl(0.001, 0.2, 0.2, { y: 0.45, sz: 0.68, ry: Math.PI / 4, color: c, seg: 4 });
      b.box(0.08, 0.15, 0.01, { y: 0.075, z: 0.142, color: PAL.bord, r: 0 });
      for (const x of [-0.13, 0.13]) for (const y of [0.1, 0.26]) {
        b.box(0.09, 0.09, 0.008, { x, y, z: 0.142, color: '#ffffff', r: 0 });
        b.box(0.07, 0.07, 0.008, { x, y, z: 0.146, color: '#bfe4ff', r: 0 });
      }
      b.shape(heartShape(0.06), 0.01, { y: 0.27, z: 0.145, color: PAL.berry, bevel: 0 });
      b.box(0.05, 0.1, 0.05, { x: 0.13, y: 0.54, color: '#ffffff', r: 0 });
    },
  }),
  gameConsole: surface({
    name: 'Game Console',
    mat: 'metal',
    size: [0.42, 0.14, 0.28],
    glow: true,
    colors: [PAL.lilac, '#ffffff', PAL.mint],
    build(b, c) {
      b.box(0.26, 0.07, 0.2, { x: -0.07, y: 0.035, z: -0.03, color: c, r: 0.02, finish: 'gloss' });
      b.box(0.14, 0.004, 0.02, { x: -0.07, y: 0.072, z: 0.03, color: '#9ff2ff', finish: 'glow', tag: 'glow', r: 0 });
      for (const [x, z, col] of [[0.12, 0.05, PAL.rose], [0.03, 0.105, PAL.sky]] as const) {
        b.box(0.13, 0.03, 0.055, { x, y: 0.018, z, ry: 0.35, color: col, r: 0.014, seg: 1, finish: 'gloss' });
        for (const s of [-1, 1]) b.cyl(0.013, 0.013, 0.02, { x: x + s * 0.035, y: 0.04, z: z - s * 0.012, color: INK, seg: 8 });
      }
    },
  }),
  drum: surface({
    name: 'Little Drum',
    mat: 'wood',
    size: [0.34, 0.3, 0.34],
    colors: [PAL.rose, PAL.sky, PAL.mint],
    build(b, c) {
      b.cyl(0.15, 0.15, 0.18, { y: 0.1, color: c, finish: 'gloss', seg: 22 });
      for (const y of [0.02, 0.19]) b.torus(0.15, 0.014, { y, rx: Math.PI / 2, color: PAL.gold, finish: 'metal' });
      b.cyl(0.145, 0.145, 0.01, { y: 0.197, color: '#fff8ea', seg: 22 });
      for (let i = 0; i < 8; i++) b.cyl(0.005, 0.005, 0.18, { x: Math.cos(i * 0.785) * 0.153, y: 0.105, z: Math.sin(i * 0.785) * 0.153, rx: Math.cos(i * 0.785) * 0.35 * (i % 2 ? 1 : -1), rz: Math.sin(i * 0.785) * 0.35 * (i % 2 ? -1 : 1), color: '#ffffff', seg: 5 });
      for (const s of [-1, 1]) {
        b.cyl(0.008, 0.008, 0.24, { x: s * 0.02, y: 0.225, z: s * 0.02, rz: Math.PI / 2 - s * 0.1, ry: s * 0.4, color: WOOD.honey, seg: 6 });
        b.sphere(0.017, { x: s * 0.02 + 0.11, y: 0.23, z: s * 0.02 - s * 0.05, color: WOOD.honey, seg: 8 });
      }
    },
  }),
  metronome: surface({
    name: 'Metronome',
    mat: 'wood',
    size: [0.2, 0.32, 0.18],
    colors: [WOOD.walnut, PAL.blush],
    build(b, c) {
      b.cyl(0.05, 0.12, 0.28, { y: 0.14, ry: Math.PI / 4, color: c, finish: 'gloss', seg: 4 });
      b.box(0.075, 0.18, 0.01, { y: 0.16, z: 0.06, rx: -0.18, color: '#fff3dc', r: 0 });
      b.cyl(0.004, 0.004, 0.24, { x: 0.02, y: 0.18, z: 0.068, rz: -0.2, rx: -0.12, color: PAL.gold, finish: 'metal', seg: 5 });
      b.box(0.03, 0.03, 0.02, { x: 0.03, y: 0.22, z: 0.062, rz: -0.2, color: PAL.gold, finish: 'metal', r: 0 });
    },
  }),
  headphones: surface({
    name: 'Headphones',
    mat: 'soft',
    size: [0.28, 0.34, 0.16],
    colors: [PAL.rose, PAL.mint, '#8f7ad6'],
    build(b, c) {
      b.cyl(0.08, 0.09, 0.02, { y: 0.01, color: WOOD.birch, seg: 16 });
      b.cyl(0.012, 0.012, 0.28, { y: 0.15, color: WOOD.birch, seg: 8 });
      b.torus(0.105, 0.014, { y: 0.21, arc: Math.PI, color: c, finish: 'gloss', seg: 18 });
      for (const sx of [-1, 1]) {
        b.cyl(0.048, 0.048, 0.03, { x: sx * 0.105, y: 0.17, rz: Math.PI / 2, color: c, finish: 'gloss', seg: 14 });
        b.torus(0.036, 0.014, { x: sx * 0.085, y: 0.17, ry: Math.PI / 2, color: '#fff6e8', finish: 'fabric', seg: 14 });
      }
    },
  }),

  /* ---------------- plants & garden ---------------- */
  aquarium: surface({
    name: 'Aquarium',
    mat: 'glass',
    size: [0.54, 0.4, 0.3],
    glow: true,
    colors: [PAL.sky, PAL.mint],
    build(b, c) {
      b.box(0.52, 0.03, 0.28, { y: 0.015, color: INK, r: 0.008 });
      b.box(0.48, 0.05, 0.24, { y: 0.055, color: '#ffe6b0', r: 0.01 });
      b.box(0.5, 0.28, 0.26, { y: 0.18, color: c, finish: 'glass', r: 0.01 });
      b.box(0.52, 0.03, 0.28, { y: 0.335, color: INK, r: 0.008 });
      b.box(0.4, 0.008, 0.18, { y: 0.318, color: '#dff6ff', finish: 'glow', tag: 'glow', r: 0 });
      for (const [x, y, z, col] of [[-0.12, 0.2, 0.03, '#ff9a5a'], [0.06, 0.25, -0.03, PAL.butter], [0.14, 0.16, 0.05, PAL.rose]] as const) {
        b.sphere(0.03, { x, y, z, sz: 0.5, sy: 0.75, color: col, finish: 'gloss', seg: 8 });
        b.cone(0.022, 0.03, { x: x - 0.037, y, z, rz: -Math.PI / 2, sz: 0.4, color: col, finish: 'gloss', seg: 6 });
      }
      for (const [x, h] of [[-0.19, 0.18], [-0.05, 0.12], [0.2, 0.15]] as const) b.capsule(0.012, h, { x, y: 0.08 + h / 2, z: -0.06, rz: 0.12, color: PAL.leaf });
    },
  }),
  terrarium: surface({
    name: 'Terrarium',
    mat: 'glass',
    size: [0.32, 0.38, 0.32],
    colors: [PAL.gold, PAL.rose],
    build(b, c) {
      b.cyl(0.13, 0.12, 0.06, { y: 0.03, color: WOOD.walnut, seg: 6 });
      b.sphere(0.12, { y: 0.06, sy: 0.4, color: PAL.leafD, seg: 12 });
      b.cyl(0.14, 0.14, 0.2, { y: 0.16, color: '#e8fbff', finish: 'glass', seg: 6 });
      b.cone(0.14, 0.1, { y: 0.31, color: '#e8fbff', finish: 'glass', seg: 6 });
      for (let i = 0; i < 6; i++) b.cyl(0.006, 0.006, 0.2, { x: Math.sin((i / 6) * Math.PI * 2) * 0.14, y: 0.16, z: Math.cos((i / 6) * Math.PI * 2) * 0.14, color: c, finish: 'metal', seg: 5 });
      b.torus(0.135, 0.006, { y: 0.26, rx: Math.PI / 2, color: c, finish: 'metal', seg: 18 });
      foliage(b, 0.045, { x: 0.03, y: 0.14, n: 4, color: PAL.leaf });
      flower(b, -0.05, 0.13, 0.03, 0.028, PAL.rose);
    },
  }),
  succulents: surface({
    name: 'Succulents',
    mat: 'ceramic',
    size: [0.44, 0.2, 0.18],
    colors: [PAL.blush, '#ffffff', PAL.sky],
    build(b, c) {
      b.box(0.42, 0.08, 0.16, { y: 0.04, color: c, r: 0.02, finish: 'gloss' });
      b.box(0.38, 0.01, 0.12, { y: 0.082, color: '#7a5a48', r: 0 });
      [[-0.13, PAL.sage], [0, PAL.lav], [0.13, PAL.leaf]].forEach(([x, col], k) => {
        for (let r = 0; r < 2; r++)
          for (let i = 0; i < 6; i++) {
            const t = (i / 6) * Math.PI * 2 + r * 0.5;
            const rr = 0.042 - r * 0.02;
            b.sphere(0.026 - r * 0.006, { x: (x as number) + Math.cos(t) * rr, y: 0.1 + r * 0.022 + k * 0.004, z: Math.sin(t) * rr, sy: 0.7, color: tint(col as string, r * 0.06), finish: 'satin', seg: 6 });
          }
        b.sphere(0.014, { x: x as number, y: 0.14 + k * 0.004, color: tint(col as string, 0.12), seg: 6 });
      });
    },
  }),
  tulips: surface({
    name: 'Tulips',
    mat: 'ceramic',
    size: [0.34, 0.5, 0.28],
    colors: [PAL.rose, PAL.butter, PAL.lav],
    build(b, c) {
      b.cyl(0.075, 0.06, 0.15, { y: 0.075, color: '#fffaf0', finish: 'gloss', seg: 16 });
      b.torus(0.075, 0.01, { y: 0.15, rx: Math.PI / 2, color: tint(c, 0.05), finish: 'gloss' });
      for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2 + 0.3;
        const r = i % 2 ? 0.06 : 0.095;
        const x = Math.cos(t) * r;
        const z = Math.sin(t) * r * 0.8;
        const h = 0.36 + (i % 3) * 0.035;
        b.tube([v3(x * 0.4, 0.14, z * 0.4), v3(x * 0.8, 0.26, z * 0.8), v3(x, h, z)], 0.007, { color: PAL.leaf, seg: 6 });
        b.sphere(0.034, { x, y: h + 0.025, z, sy: 1.35, color: i % 3 === 2 ? tint(c, 0.08) : c, finish: 'satin', seg: 8 });
      }
      for (let i = 0; i < 4; i++) leaf(b, 0, 0.16, 0, 0.18, i * 1.6 + 0.6, 1.0, PAL.leafD);
    },
  }),
  sunflower: surface({
    name: 'Sunflower',
    mat: 'ceramic',
    size: [0.32, 0.6, 0.24],
    colors: [PAL.terracotta, PAL.sky, '#ffffff'],
    build(b, c) {
      b.cyl(0.09, 0.07, 0.14, { y: 0.07, color: c, finish: 'satin', seg: 16 });
      b.cyl(0.08, 0.08, 0.01, { y: 0.138, color: '#7a5a48', seg: 14 });
      b.tube([v3(0, 0.14, 0), v3(0.015, 0.3, 0), v3(0, 0.46, 0.02)], 0.011, { color: PAL.leafD, seg: 8 });
      leaf(b, 0, 0.26, 0, 0.17, 1.4, 0.4, PAL.leaf);
      leaf(b, 0, 0.32, 0, 0.16, -1.5, 0.4, PAL.leaf);
      for (let i = 0; i < 12; i++) {
        const t = (i / 12) * Math.PI * 2;
        b.sphere(0.042, { x: Math.cos(t) * 0.09, y: 0.47 + Math.sin(t) * 0.085, z: 0.035, rz: t, sy: 0.45, sz: 0.3, color: i % 2 ? '#ffc93d' : '#ffdb5c', finish: 'satin', seg: 8 });
      }
      b.sphere(0.055, { y: 0.47, z: 0.04, sz: 0.45, color: '#7a4a2e', seg: 12 });
    },
  }),
  orchid: surface({
    name: 'Orchid',
    mat: 'ceramic',
    size: [0.34, 0.58, 0.34],
    colors: ['#f3a6d2', '#ffffff', PAL.lav],
    build(b, c) {
      b.cyl(0.07, 0.055, 0.12, { y: 0.06, color: '#ffffff', finish: 'gloss', seg: 16 });
      for (let i = 0; i < 4; i++) leaf(b, 0, 0.12, 0, 0.2, i * 1.57 + 0.4, 0.25, PAL.leafD);
      b.tube([v3(0, 0.12, 0), v3(-0.03, 0.34, 0), v3(0.02, 0.48, 0.01), v3(0.11, 0.5, 0.02)], 0.007, { color: PAL.leaf, seg: 12 });
      ([[0.11, 0.49], [0.05, 0.5], [-0.005, 0.44], [-0.03, 0.36]] as const).forEach(([x, y]) => {
        for (let k = 0; k < 5; k++) b.sphere(0.026, { x: x + Math.cos(k * 1.257 + 0.3) * 0.026, y: y + Math.sin(k * 1.257 + 0.3) * 0.026, z: 0.03, sz: 0.35, color: c, finish: 'satin', seg: 6 });
        b.sphere(0.011, { x, y, z: 0.042, color: PAL.berry, seg: 6 });
      });
    },
  }),
  wateringCan: surface({
    name: 'Watering Can',
    mat: 'metal',
    size: [0.42, 0.3, 0.22],
    colors: [PAL.mint, PAL.rose, PAL.butter],
    build(b, c) {
      b.cyl(0.08, 0.09, 0.17, { x: -0.03, y: 0.085, color: c, finish: 'gloss', seg: 18 });
      b.tube([v3(0.04, 0.05, 0), v3(0.12, 0.12, 0), v3(0.16, 0.2, 0)], 0.016, { color: c, finish: 'gloss', seg: 10 });
      b.cone(0.034, 0.045, { x: 0.17, y: 0.215, rz: 2.7, color: tint(c, -0.08), finish: 'gloss', seg: 12 });
      b.torus(0.075, 0.011, { x: -0.04, y: 0.17, arc: Math.PI, color: tint(c, -0.08), finish: 'gloss', seg: 14 });
      b.torus(0.05, 0.01, { x: -0.12, y: 0.1, rz: Math.PI / 2, arc: Math.PI, color: tint(c, -0.08), finish: 'gloss', seg: 12 });
      flower(b, -0.03, 0.09, 0.088, 0.03, '#ffffff');
    },
  }),
  herbBox: surface({
    name: 'Herb Box',
    mat: 'wood',
    size: [0.5, 0.3, 0.2],
    colors: [WOOD.oak, PAL.mint, WOOD.white],
    build(b, c) {
      b.box(0.48, 0.12, 0.18, { y: 0.06, color: c, r: 0.01 });
      for (const [x, col, r] of [[-0.15, PAL.leaf, 0.06], [0, PAL.sage, 0.055], [0.15, PAL.leafD, 0.06]] as const) {
        foliage(b, r, { x, y: 0.18, n: 5, color: col, seed: Math.round(x * 100) + 40 });
        b.box(0.05, 0.05, 0.006, { x, y: 0.07, z: 0.093, color: '#fffaf0', r: 0 });
      }
    },
  }),
  birdhouse: surface({
    name: 'Bird House',
    mat: 'wood',
    size: [0.3, 0.38, 0.26],
    colors: [PAL.sky, PAL.blush, PAL.butter],
    build(b, c) {
      b.box(0.2, 0.2, 0.18, { y: 0.12, color: c, r: 0.01 });
      b.box(0.26, 0.02, 0.24, { y: 0.01, color: WOOD.oak, r: 0.006 });
      for (const sx of [-1, 1]) b.box(0.19, 0.022, 0.24, { x: sx * 0.06, y: 0.27, rz: -sx * 0.75, color: PAL.berry, r: 0.006 });
      b.cyl(0.035, 0.035, 0.01, { y: 0.15, z: 0.09, rx: Math.PI / 2, color: INK, seg: 14 });
      b.cyl(0.008, 0.008, 0.05, { y: 0.09, z: 0.11, rx: Math.PI / 2, color: WOOD.oak, seg: 6 });
      b.sphere(0.026, { x: 0.07, y: 0.045, z: 0.105, color: PAL.butter, seg: 8 });
      b.sphere(0.018, { x: 0.078, y: 0.075, z: 0.11, color: PAL.butter, seg: 8 });
    },
  }),

  /* ---------------- kitchen ---------------- */
  mixer: surface({
    name: 'Stand Mixer',
    mat: 'metal',
    size: [0.26, 0.38, 0.38],
    colors: [PAL.rose, PAL.mint, PAL.butter],
    build(b, c) {
      b.box(0.2, 0.05, 0.34, { y: 0.025, color: c, r: 0.02, finish: 'gloss' });
      b.box(0.1, 0.22, 0.09, { y: 0.15, z: -0.11, color: c, r: 0.03, finish: 'gloss' });
      b.box(0.13, 0.11, 0.33, { y: 0.3, color: c, r: 0.05, finish: 'gloss' });
      b.lathe([[0.03, 0.05], [0.07, 0.07], [0.09, 0.13], [0.095, 0.18]], { z: 0.07, color: PAL.silver, finish: 'metal', seg: 18 });
      b.cyl(0.012, 0.03, 0.08, { y: 0.21, z: 0.09, color: '#ffffff', seg: 8 });
      b.box(0.134, 0.015, 0.2, { y: 0.3, z: 0.02, color: PAL.silver, r: 0, finish: 'metal' });
    },
  }),
  blender: surface({
    name: 'Smoothie Maker',
    mat: 'glass',
    size: [0.2, 0.42, 0.2],
    colors: [PAL.rose, PAL.mint, PAL.lav],
    build(b, c) {
      b.cyl(0.07, 0.085, 0.12, { y: 0.06, color: '#ffffff', finish: 'gloss', seg: 16 });
      b.cyl(0.075, 0.055, 0.22, { y: 0.24, color: '#e8f6ff', finish: 'glass', seg: 16 });
      b.cyl(0.066, 0.05, 0.15, { y: 0.205, color: c, seg: 14 });
      b.cyl(0.078, 0.078, 0.03, { y: 0.365, color: INK, seg: 16 });
      b.sphere(0.02, { y: 0.39, color: INK, seg: 8 });
      b.cyl(0.018, 0.018, 0.012, { y: 0.06, z: 0.078, rx: Math.PI / 2, color: PAL.berry, finish: 'gloss', seg: 10 });
    },
  }),
  scale: surface({
    name: 'Kitchen Scale',
    mat: 'metal',
    size: [0.28, 0.32, 0.26],
    colors: [PAL.mint, PAL.blush, PAL.butter],
    build(b, c) {
      b.box(0.2, 0.19, 0.16, { y: 0.095, color: c, r: 0.04, finish: 'gloss' });
      b.cyl(0.065, 0.065, 0.012, { y: 0.1, z: 0.082, rx: Math.PI / 2, color: '#fffaf0', seg: 18 });
      b.box(0.008, 0.05, 0.006, { x: 0.012, y: 0.115, z: 0.09, rz: -0.5, color: PAL.berry, r: 0 });
      b.cyl(0.02, 0.02, 0.03, { y: 0.205, color: PAL.silver, finish: 'metal', seg: 8 });
      b.lathe([[0.03, 0.22], [0.1, 0.23], [0.13, 0.27]], { color: PAL.silver, finish: 'metal', seg: 18 });
      for (const [x, z] of [[-0.04, 0], [0.04, 0.02], [0, -0.04]] as const) b.sphere(0.036, { x, y: 0.27, z, color: '#ff7a86', finish: 'gloss', seg: 8 });
    },
  }),
  spiceRack: surface({
    name: 'Spice Rack',
    mat: 'wood',
    size: [0.42, 0.3, 0.14],
    colors: [WOOD.oak, WOOD.white],
    build(b, c) {
      for (const y of [0.01, 0.15]) b.box(0.4, 0.02, 0.13, { y, color: c, r: 0.004 });
      for (const sx of [-1, 1]) b.box(0.02, 0.29, 0.13, { x: sx * 0.2, y: 0.145, color: c, r: 0.004 });
      const cols = ['#e8643f', '#f0b23e', '#7fae4e', '#b06a3a', '#d94f63', '#e8d08a', '#8f6ac8', '#c8d86a'];
      for (let r = 0; r < 2; r++)
        for (let i = 0; i < 4; i++) {
          const x = -0.135 + i * 0.09;
          b.cyl(0.03, 0.03, 0.075, { x, y: 0.058 + r * 0.14, color: cols[r * 4 + i], finish: 'gloss', seg: 10 });
          b.cyl(0.031, 0.031, 0.02, { x, y: 0.105 + r * 0.14, color: '#fffaf0', seg: 10 });
        }
    },
  }),
  cookingPot: surface({
    name: 'Soup Pot',
    mat: 'metal',
    size: [0.42, 0.26, 0.3],
    colors: [PAL.rose, PAL.sky, PAL.butter],
    build(b, c) {
      b.cyl(0.14, 0.13, 0.15, { y: 0.075, color: c, finish: 'gloss', seg: 22 });
      b.torus(0.14, 0.01, { y: 0.15, rx: Math.PI / 2, color: '#ffffff', finish: 'gloss' });
      b.sphere(0.135, { y: 0.15, sy: 0.4, color: tint(c, 0.04), finish: 'gloss', seg: 18, theta: [0, Math.PI / 2] });
      b.sphere(0.024, { y: 0.222, color: PAL.gold, finish: 'metal', seg: 8 });
      for (const sx of [-1, 1]) b.torus(0.035, 0.011, { x: sx * 0.145, y: 0.11, rx: Math.PI / 2, rz: sx > 0 ? -Math.PI / 2 : Math.PI / 2, arc: Math.PI, color: tint(c, -0.1), finish: 'gloss', seg: 10 });
    },
  }),
  utensils: surface({
    name: 'Cooking Spoons',
    mat: 'ceramic',
    size: [0.2, 0.4, 0.2],
    colors: ['#ffffff', PAL.mint, PAL.peach],
    build(b, c) {
      b.cyl(0.07, 0.065, 0.16, { y: 0.08, color: c, finish: 'gloss', seg: 16 });
      ([[-0.03, 0.02, -0.18, WOOD.honey], [0.035, 0.01, 0.2, WOOD.oak], [0, -0.03, 0.02, PAL.silver]] as const).forEach(([x, z, r, col], i) => {
        b.cyl(0.008, 0.008, 0.24, { x, y: 0.22, z, rz: -r, color: col, seg: 6 });
        const tx = x + Math.sin(r) * 0.13;
        if (i === 1) b.box(0.045, 0.07, 0.012, { x: tx, y: 0.355, z, rz: -r, color: col, r: 0.005 });
        else b.sphere(0.03, { x: tx, y: 0.355, z, sy: 1.3, sz: 0.4, color: col, seg: 8 });
      });
      b.shape(heartShape(0.05), 0.006, { y: 0.09, z: 0.068, color: PAL.rose, bevel: 0 });
    },
  }),
  rollingPin: surface({
    name: 'Cookie Dough',
    mat: 'wood',
    size: [0.46, 0.12, 0.3],
    colors: [WOOD.birch, PAL.mint],
    build(b, c) {
      b.box(0.44, 0.02, 0.28, { y: 0.01, color: c, r: 0.008 });
      b.cyl(0.12, 0.12, 0.015, { x: -0.05, y: 0.028, z: 0.02, color: '#ffe9c4', seg: 18 });
      b.shape(starShape(0.045, 0.022, 5), 0.012, { x: -0.09, y: 0.04, z: 0.03, rx: -Math.PI / 2, color: '#f0c98a', bevel: 0 });
      b.shape(heartShape(0.055), 0.012, { x: 0.0, y: 0.04, z: 0.05, rx: -Math.PI / 2, color: '#f0c98a', bevel: 0 });
      b.cyl(0.034, 0.034, 0.24, { x: 0.05, y: 0.055, z: -0.07, rz: Math.PI / 2, ry: 0.25, color: WOOD.honey, seg: 12 });
      for (const s of [-1, 1]) b.cyl(0.014, 0.014, 0.05, { x: 0.05 + s * 0.14, y: 0.055, z: -0.07 - s * 0.036, rz: Math.PI / 2, ry: 0.25, color: PAL.rose, seg: 8 });
    },
  }),
  eggs: surface({
    name: 'Egg Basket',
    mat: 'paper',
    size: [0.32, 0.24, 0.24],
    colors: ['#e0bd8d', PAL.blush],
    build(b, c) {
      b.cyl(0.14, 0.1, 0.1, { y: 0.05, sz: 0.75, color: c, finish: 'fabric', seg: 18 });
      b.torus(0.14, 0.012, { y: 0.1, rx: Math.PI / 2, sy: 0.75, color: tint(c, -0.08), finish: 'fabric' });
      ([[-0.07, 0, '#fff6e8'], [0, 0.03, '#ffdcc2'], [0.07, 0, '#fffaf0'], [-0.03, -0.045, '#ffe8d4'], [0.04, -0.045, '#dff3ea']] as const).forEach(([x, z, col]) => b.sphere(0.038, { x, y: 0.125, z, sy: 1.3, color: col, finish: 'satin', seg: 10 }));
      b.torus(0.12, 0.009, { y: 0.1, arc: Math.PI, color: tint(c, -0.1), finish: 'fabric', seg: 16 });
    },
  }),
  milkJug: surface({
    name: 'Milk Jug',
    mat: 'ceramic',
    size: [0.24, 0.3, 0.18],
    colors: ['#ffffff', PAL.sky, PAL.blush],
    build(b, c) {
      b.lathe([[0.001, 0], [0.07, 0], [0.085, 0.08], [0.06, 0.18], [0.05, 0.22], [0.065, 0.28]], { color: c, finish: 'gloss', seg: 18 });
      b.cyl(0.055, 0.052, 0.01, { y: 0.24, color: '#fffdf8', seg: 14 });
      b.torus(0.055, 0.012, { x: -0.07, y: 0.16, rz: Math.PI / 2, arc: Math.PI, color: c, finish: 'gloss', seg: 12 });
      b.cone(0.025, 0.05, { x: 0.065, y: 0.265, rz: -1.1, color: c, finish: 'gloss', seg: 8 });
      flower(b, 0, 0.09, 0.083, 0.03, PAL.sky);
    },
  }),
  honeyPot: surface({
    name: 'Honey Pot',
    mat: 'ceramic',
    size: [0.24, 0.28, 0.22],
    colors: ['#ffc95c', PAL.blush],
    build(b, c) {
      b.lathe([[0.001, 0], [0.07, 0], [0.1, 0.06], [0.1, 0.12], [0.075, 0.18], [0.08, 0.2]], { color: c, finish: 'gloss', seg: 18 });
      b.sphere(0.075, { y: 0.195, sy: 0.4, color: '#f7a823', finish: 'gloss', seg: 14 });
      for (let i = 0; i < 4; i++) b.capsule(0.013, 0.03 + (i % 2) * 0.03, { x: Math.cos(i * 1.3 + 0.7) * 0.08, y: 0.17 - (i % 2) * 0.012, z: Math.sin(i * 1.3 + 0.7) * 0.08, color: '#f7a823', finish: 'gloss' });
      b.cyl(0.007, 0.007, 0.14, { x: 0.045, y: 0.24, rz: -0.6, color: WOOD.oak, seg: 6 });
      b.sphere(0.02, { x: -0.04, y: 0.11, z: 0.088, sx: 1.3, color: PAL.butter, seg: 8 });
      b.box(0.008, 0.03, 0.01, { x: -0.04, y: 0.11, z: 0.104, color: INK, r: 0 });
    },
  }),
  cookieJar: surface({
    name: 'Cookie Jar',
    mat: 'glass',
    size: [0.24, 0.34, 0.24],
    colors: [PAL.rose, PAL.mint, PAL.lav],
    build(b, c) {
      b.cyl(0.1, 0.1, 0.22, { y: 0.11, color: '#eef8ff', finish: 'glass', seg: 18 });
      for (let i = 0; i < 7; i++) {
        b.cyl(0.042, 0.042, 0.018, { x: Math.cos(i * 2.4) * 0.045, y: 0.02 + i * 0.024, z: Math.sin(i * 2.4) * 0.045, rx: 0.25 * (i % 3), color: '#d9a05e', seg: 10 });
        b.sphere(0.008, { x: Math.cos(i * 2.4) * 0.05, y: 0.034 + i * 0.024, z: Math.sin(i * 2.4) * 0.05, color: '#6b4226', seg: 5 });
      }
      b.cyl(0.105, 0.105, 0.04, { y: 0.24, color: c, finish: 'gloss', seg: 18 });
      b.sphere(0.03, { y: 0.28, color: c, finish: 'gloss', seg: 10 });
    },
  }),
  veggieCrate: surface({
    name: 'Veggie Crate',
    mat: 'wood',
    size: [0.44, 0.32, 0.3],
    colors: [WOOD.honey, WOOD.white],
    build(b, c) {
      b.box(0.4, 0.02, 0.26, { y: 0.01, color: c, r: 0 });
      for (const y of [0.05, 0.12]) {
        for (const s of [-1, 1]) {
          b.box(0.42, 0.05, 0.015, { y, z: s * 0.135, color: c, r: 0.003 });
          b.box(0.015, 0.05, 0.27, { x: s * 0.205, y, color: c, r: 0.003 });
        }
      }
      for (let i = 0; i < 4; i++) {
        b.cone(0.026, 0.16, { x: -0.13 + i * 0.03, y: 0.16, z: -0.02 + (i % 2) * 0.04, rx: Math.PI + 0.3, color: '#ff9a42', seg: 8 });
        b.sphere(0.022, { x: -0.13 + i * 0.03, y: 0.235, z: -0.045 + (i % 2) * 0.04, sy: 1.4, color: PAL.leaf, seg: 6 });
      }
      b.sphere(0.075, { x: 0.1, y: 0.16, z: 0.02, color: PAL.leaf, top: '#b9e3a0', seg: 12 });
      for (const [x, z] of [[0.0, 0.08], [0.02, -0.07], [0.16, -0.08]] as const) b.sphere(0.042, { x, y: 0.15, z, color: '#f0525f', finish: 'gloss', seg: 10 });
    },
  }),
  lemonade: surface({
    name: 'Lemonade',
    mat: 'glass',
    size: [0.4, 0.32, 0.2],
    colors: ['#ffe27a', '#ffb3c8', '#b9ecc9'],
    build(b, c) {
      b.cyl(0.08, 0.07, 0.24, { x: -0.07, y: 0.12, color: '#eef9ff', finish: 'glass', seg: 16 });
      b.cyl(0.07, 0.062, 0.17, { x: -0.07, y: 0.09, color: c, finish: 'gloss', seg: 14 });
      b.torus(0.05, 0.01, { x: -0.155, y: 0.13, rz: Math.PI / 2, arc: Math.PI, color: '#ffffff', finish: 'gloss', seg: 10 });
      b.cyl(0.036, 0.036, 0.01, { x: -0.03, y: 0.24, rx: 1.2, color: '#ffd23d', seg: 12 });
      for (const [x, z] of [[0.08, 0.04], [0.15, -0.03]] as const) {
        b.cyl(0.034, 0.03, 0.12, { x, y: 0.06, z, color: '#eef9ff', finish: 'glass', seg: 12 });
        b.cyl(0.029, 0.026, 0.08, { x, y: 0.045, z, color: c, finish: 'gloss', seg: 10 });
        b.cyl(0.004, 0.004, 0.15, { x: x + 0.01, y: 0.11, z, rz: -0.2, color: PAL.rose, seg: 5 });
      }
    },
  }),

  /* ---------------- treats ---------------- */
  pie: surface({
    name: 'Cherry Pie',
    mat: 'ceramic',
    size: [0.32, 0.14, 0.32],
    colors: [PAL.sky, PAL.blush, '#ffffff'],
    build(b, c) {
      b.cyl(0.15, 0.11, 0.06, { y: 0.03, color: c, finish: 'gloss', seg: 22 });
      b.cyl(0.13, 0.13, 0.03, { y: 0.065, color: '#d8374f', finish: 'gloss', seg: 20 });
      b.torus(0.132, 0.017, { y: 0.075, rx: Math.PI / 2, color: '#eab064', seg: 20 });
      for (let i = -1; i <= 1; i++) {
        b.box(0.24, 0.012, 0.028, { y: 0.086, z: i * 0.07, color: '#f0bd75', r: 0 });
        b.box(0.028, 0.012, 0.24, { x: i * 0.07, y: 0.09, color: '#f0bd75', r: 0 });
      }
      b.sphere(0.02, { y: 0.11, color: '#d8374f', finish: 'gloss', seg: 8 });
    },
  }),
  pancakes: surface({
    name: 'Pancakes',
    mat: 'ceramic',
    size: [0.32, 0.22, 0.32],
    colors: ['#ffffff', PAL.mint, PAL.blush],
    build(b, c) {
      b.cyl(0.155, 0.11, 0.02, { y: 0.01, color: c, finish: 'gloss', seg: 22 });
      for (let i = 0; i < 5; i++) b.cyl(0.105, 0.105, 0.024, { x: (i % 2) * 0.008, y: 0.034 + i * 0.027, color: i % 2 ? '#f3c37b' : '#e5a758', seg: 18 });
      b.sphere(0.07, { y: 0.155, sy: 0.25, color: '#c9762c', finish: 'gloss', seg: 14 });
      b.box(0.04, 0.022, 0.04, { y: 0.18, ry: 0.4, color: '#fff0a8', r: 0.005 });
      for (const [x, z] of [[0.09, 0.09], [-0.1, 0.08], [0.02, 0.13]] as const) b.sphere(0.018, { x, y: 0.035, z, color: '#5a6cd0', finish: 'gloss', seg: 6 });
    },
  }),
  donuts: surface({
    name: 'Donuts',
    mat: 'paper',
    size: [0.38, 0.16, 0.28],
    colors: [PAL.blush, PAL.sky, PAL.butter],
    build(b, c) {
      b.box(0.36, 0.03, 0.26, { y: 0.015, color: c, r: 0.01 });
      ([[-0.09, 0.055, 0.03, '#f58ab0'], [0.08, 0.055, -0.03, '#8a5636'], [0.0, 0.11, 0.0, '#a9e3cf']] as const).forEach(([x, y, z, col], k) => {
        b.torus(0.05, 0.028, { x, y, z, rx: Math.PI / 2, color: '#e8b06e', seg: 16 });
        b.torus(0.05, 0.024, { x, y: y + 0.008, z, rx: Math.PI / 2, color: col, finish: 'gloss', seg: 16 });
        for (let i = 0; i < 6; i++) b.box(0.012, 0.004, 0.004, { x: x + Math.cos(i * 1.05 + k) * 0.05, y: y + 0.034, z: z + Math.sin(i * 1.05 + k) * 0.05, ry: i, color: [PAL.butter, '#ffffff', PAL.sky][i % 3], r: 0 });
      });
    },
  }),
  sundae: surface({
    name: 'Ice Cream Sundae',
    mat: 'glass',
    size: [0.2, 0.36, 0.2],
    colors: [PAL.blush, PAL.mint, PAL.lilac],
    build(b, c) {
      b.lathe([[0.05, 0], [0.05, 0.012], [0.014, 0.03], [0.014, 0.07], [0.05, 0.1], [0.08, 0.19]], { color: '#e8f6ff', finish: 'glass', seg: 16 });
      b.cone(0.066, 0.1, { y: 0.14, rx: Math.PI, color: tint(c, -0.06), seg: 12 });
      for (const [x, z, col] of [[-0.035, 0.01, c], [0.035, 0.01, '#fff3d6'], [0, -0.035, '#c98a5e']] as const) b.sphere(0.045, { x, y: 0.215, z, color: col, seg: 10 });
      b.sphere(0.04, { y: 0.26, sy: 0.8, color: '#ffffff', seg: 10 });
      b.sphere(0.017, { y: 0.3, color: '#e8364f', finish: 'gloss', seg: 8 });
      b.cyl(0.009, 0.009, 0.14, { x: 0.05, y: 0.28, z: -0.02, rz: -0.35, color: '#d9a05e', seg: 6 });
    },
  }),
  lollipops: surface({
    name: 'Lollipops',
    mat: 'glass',
    size: [0.3, 0.42, 0.24],
    colors: [PAL.rose, PAL.sky, PAL.mint],
    build(b, c) {
      b.cyl(0.075, 0.065, 0.14, { y: 0.07, color: '#fffaf0', finish: 'gloss', seg: 16 });
      b.torus(0.075, 0.01, { y: 0.115, rx: Math.PI / 2, color: c, finish: 'satin' });
      const cols = [c, PAL.butter, PAL.lav, PAL.berry, PAL.mint];
      cols.forEach((col, i) => {
        const x = (i - 2) * 0.05;
        const h = 0.28 + (i % 2) * 0.05;
        b.cyl(0.005, 0.005, h - 0.08, { x: x * 0.8, y: h / 2 + 0.04, z: (i % 2) * 0.03, rz: -x * 1.2, color: '#ffffff', seg: 5 });
        b.cyl(0.042, 0.042, 0.02, { x: x * 1.15, y: h + 0.03, z: (i % 2) * 0.04, rx: Math.PI / 2, color: col, finish: 'gloss', seg: 14 });
        b.torus(0.022, 0.005, { x: x * 1.15, y: h + 0.03, z: (i % 2) * 0.04 + 0.011, color: '#ffffff', finish: 'gloss', seg: 12, arc: 4.6 });
      });
    },
  }),
  gumball: surface({
    name: 'Gumball Machine',
    mat: 'glass',
    size: [0.24, 0.46, 0.24],
    colors: [PAL.berry, PAL.sky, PAL.mint],
    build(b, c) {
      b.cyl(0.08, 0.1, 0.16, { y: 0.08, color: c, finish: 'gloss', seg: 18 });
      b.sphere(0.11, { y: 0.27, color: '#eef9ff', finish: 'glass', seg: 16 });
      const cols = [PAL.rose, PAL.butter, PAL.sky, PAL.mint, PAL.lav, PAL.peach];
      for (let i = 0; i < 16; i++) b.sphere(0.022, { x: Math.cos(i * 2.4) * (0.02 + (i % 4) * 0.018), y: 0.19 + Math.floor(i / 5) * 0.034, z: Math.sin(i * 2.4) * (0.02 + (i % 4) * 0.018), color: cols[i % 6], finish: 'gloss', seg: 7 });
      b.cyl(0.055, 0.06, 0.04, { y: 0.385, color: c, finish: 'gloss', seg: 16 });
      b.sphere(0.02, { y: 0.42, color: PAL.gold, finish: 'metal', seg: 8 });
      b.cyl(0.024, 0.024, 0.02, { y: 0.1, z: 0.09, rx: Math.PI / 2, color: PAL.silver, finish: 'metal', seg: 10 });
    },
  }),
  sushi: surface({
    name: 'Sushi Board',
    mat: 'wood',
    size: [0.44, 0.12, 0.24],
    colors: [WOOD.walnut, WOOD.birch],
    build(b, c) {
      b.box(0.42, 0.025, 0.22, { y: 0.035, color: c, r: 0.006 });
      for (const sx of [-1, 1]) b.box(0.03, 0.025, 0.2, { x: sx * 0.14, y: 0.0125, color: c, r: 0 });
      ['#ff8f6b', '#ffcf5a', '#ff9fb0'].forEach((col, i) => {
        b.box(0.075, 0.03, 0.045, { x: -0.14 + i * 0.095, y: 0.062, z: -0.045, color: '#ffffff', r: 0.012, seg: 1 });
        b.box(0.085, 0.016, 0.05, { x: -0.14 + i * 0.095, y: 0.084, z: -0.045, color: col, r: 0.007, seg: 1, finish: 'gloss' });
      });
      for (let i = 0; i < 4; i++) {
        b.cyl(0.026, 0.026, 0.035, { x: -0.14 + i * 0.065, y: 0.065, z: 0.05, color: '#2f4a3f', seg: 12 });
        b.cyl(0.021, 0.021, 0.037, { x: -0.14 + i * 0.065, y: 0.065, z: 0.05, color: '#ffffff', seg: 10 });
        b.cyl(0.009, 0.009, 0.039, { x: -0.14 + i * 0.065, y: 0.065, z: 0.05, color: i % 2 ? '#ff8f6b' : '#8fd16a', seg: 8 });
      }
      b.sphere(0.02, { x: 0.16, y: 0.062, z: 0.05, color: '#a5d86a', seg: 6 });
    },
  }),
  cheeseBoard: surface({
    name: 'Cheese Board',
    mat: 'wood',
    size: [0.44, 0.18, 0.28],
    colors: [WOOD.oak, WOOD.walnut],
    build(b, c) {
      b.box(0.36, 0.025, 0.26, { x: -0.02, y: 0.0125, color: c, r: 0.01 });
      b.box(0.08, 0.025, 0.06, { x: 0.17, y: 0.0125, color: c, r: 0.01 });
      b.cyl(0.11, 0.11, 0.08, { x: -0.08, y: 0.065, z: -0.02, ry: 0.5, color: '#ffd257', finish: 'satin', seg: 3 });
      for (const [x, y, z] of [[-0.05, 0.08, 0.035], [-0.1, 0.06, 0.045], [-0.02, 0.05, 0.01]] as const) b.sphere(0.014, { x, y, z, color: '#f0b32e', seg: 6 });
      b.cyl(0.05, 0.05, 0.04, { x: 0.08, y: 0.045, z: -0.06, color: '#fff3df', seg: 16 });
      for (let i = 0; i < 7; i++) b.sphere(0.02, { x: 0.05 + (i % 3) * 0.032, y: 0.045 + Math.floor(i / 5) * 0.028, z: 0.05 + (i % 2) * 0.034, color: '#9a5ab8', finish: 'gloss', seg: 7 });
    },
  }),
  pumpkin: surface({
    name: 'Pumpkin',
    mat: 'paper',
    size: [0.34, 0.3, 0.34],
    colors: ['#ff9a42', '#fff3dc', PAL.sage],
    build(b, c) {
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * Math.PI * 2;
        b.sphere(0.09, { x: Math.cos(t) * 0.07, y: 0.11, z: Math.sin(t) * 0.07, sy: 1.15, color: i % 2 ? c : tint(c, -0.04), finish: 'satin', seg: 10 });
      }
      b.cyl(0.014, 0.022, 0.07, { x: 0.005, y: 0.245, rz: -0.2, color: '#7a8f4a', seg: 7 });
      leaf(b, 0, 0.21, 0, 0.14, 0.9, 0.1, PAL.leaf);
    },
  }),
  nachos: surface({
    name: 'Snack Tray',
    mat: 'paper',
    size: [0.38, 0.32, 0.26],
    colors: [PAL.berry, PAL.sky],
    build(b, c) {
      b.box(0.36, 0.03, 0.24, { y: 0.015, color: c, r: 0.01 });
      b.box(0.2, 0.06, 0.18, { x: -0.06, y: 0.05, color: '#fff3dc', r: 0.01 });
      for (let i = 0; i < 9; i++) b.cyl(0.04, 0.04, 0.008, { x: -0.12 + (i % 3) * 0.06, y: 0.09 + (i % 2) * 0.02, z: -0.05 + Math.floor(i / 3) * 0.05, rx: 0.5 + i * 0.3, ry: i, color: '#ffc451', seg: 3 });
      b.cyl(0.05, 0.04, 0.17, { x: 0.11, y: 0.115, color: '#ffffff', finish: 'gloss', seg: 14 });
      b.cyl(0.0505, 0.046, 0.06, { x: 0.11, y: 0.12, color: c, finish: 'gloss', seg: 14 });
      b.cyl(0.054, 0.054, 0.015, { x: 0.11, y: 0.207, color: '#ffffff', finish: 'gloss', seg: 14 });
      b.cyl(0.006, 0.006, 0.11, { x: 0.12, y: 0.26, rz: -0.2, color: PAL.rose, seg: 5 });
    },
  }),
  cocoa: surface({
    name: 'Hot Cocoa',
    mat: 'ceramic',
    size: [0.3, 0.2, 0.26],
    colors: [PAL.berry, PAL.mint, PAL.butter],
    build(b, c) {
      b.cyl(0.13, 0.1, 0.015, { y: 0.008, color: '#ffffff', finish: 'gloss', seg: 18 });
      b.cyl(0.062, 0.05, 0.11, { x: -0.02, y: 0.07, color: c, finish: 'gloss', seg: 16 });
      b.torus(0.034, 0.011, { x: 0.048, y: 0.07, rz: -Math.PI / 2, arc: Math.PI, color: c, finish: 'gloss', seg: 10 });
      b.cyl(0.055, 0.055, 0.008, { x: -0.02, y: 0.12, color: '#7a4a2e', seg: 14 });
      for (const [x, z] of [[-0.04, 0.015], [0.005, 0.01], [-0.02, -0.022]] as const) b.box(0.026, 0.022, 0.026, { x, y: 0.133, z, ry: x * 30, color: '#ffffff', r: 0.006, seg: 1 });
      b.cyl(0.03, 0.03, 0.012, { x: 0.08, y: 0.025, z: 0.05, color: '#d9a05e', seg: 12 });
      b.capsule(0.008, 0.08, { x: -0.03, y: 0.155, rz: 0.4, color: '#ffffff', finish: 'gloss' });
    },
  }),
  coconut: surface({
    name: 'Coconut Drink',
    mat: 'wood',
    size: [0.24, 0.34, 0.22],
    colors: ['#8a5a3a'],
    build(b, c) {
      b.sphere(0.09, { y: 0.085, color: c, finish: 'fabric', seg: 14, theta: [0.75, Math.PI - 0.75] });
      b.cyl(0.062, 0.062, 0.01, { y: 0.146, color: '#fffaf0', seg: 16 });
      b.cyl(0.006, 0.006, 0.16, { x: 0.02, y: 0.21, rz: -0.25, color: PAL.rose, seg: 6 });
      b.cyl(0.004, 0.004, 0.14, { x: -0.03, y: 0.2, rz: 0.25, color: WOOD.birch, seg: 5 });
      b.cone(0.07, 0.04, { x: -0.05, y: 0.29, rz: 0.25, color: PAL.butter, seg: 10 });
      b.sphere(0.016, { x: 0.05, y: 0.16, z: 0.03, color: '#e8364f', finish: 'gloss', seg: 6 });
    },
  }),
  pineapple: surface({
    name: 'Pineapple',
    mat: 'paper',
    size: [0.22, 0.44, 0.22],
    colors: ['#ffc23d', PAL.gold],
    build(b, c) {
      b.sphere(0.085, { y: 0.13, sy: 1.5, color: c, finish: c === PAL.gold ? 'metal' : 'satin', seg: 14 });
      for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) b.sphere(0.012, { x: Math.cos(i * 0.9 + r * 0.45) * (0.083 - Math.abs(r - 1.5) * 0.008), y: 0.05 + r * 0.05, z: Math.sin(i * 0.9 + r * 0.45) * (0.083 - Math.abs(r - 1.5) * 0.008), color: tint(c, -0.12), seg: 5 });
      for (let i = 0; i < 8; i++) {
        const t = i * 0.785;
        const up = i % 2 ? 0.9 : 0.35;
        b.cone(0.017, 0.15, { x: Math.cos(t) * 0.035, y: 0.3 + (i % 2) * 0.03, z: Math.sin(t) * 0.035, rz: -Math.cos(t) * (1 - up) * 0.9, rx: Math.sin(t) * (1 - up) * 0.9, color: i % 2 ? PAL.leaf : PAL.leafD, seg: 5 });
      }
    },
  }),

  /* ---------------- bath, beauty & fashion ---------------- */
  soapDish: surface({
    name: 'Soaps',
    mat: 'ceramic',
    size: [0.28, 0.14, 0.2],
    colors: [PAL.mint, PAL.blush, PAL.butter],
    build(b, c) {
      b.box(0.26, 0.025, 0.18, { y: 0.0125, color: '#ffffff', r: 0.01, finish: 'gloss' });
      b.box(0.13, 0.045, 0.085, { x: -0.04, y: 0.048, ry: 0.2, color: c, r: 0.02, finish: 'gloss' });
      b.box(0.11, 0.04, 0.075, { x: 0.03, y: 0.09, z: 0.01, ry: -0.35, color: tint(c, 0.06), r: 0.018, finish: 'gloss' });
      for (const [x, y, z, r] of [[0.1, 0.045, 0.05, 0.022], [-0.1, 0.09, -0.04, 0.016], [0.09, 0.1, -0.05, 0.014]] as const) b.sphere(r, { x, y, z, color: '#ffffff', finish: 'glass', seg: 8 });
    },
  }),
  makeupBrushes: surface({
    name: 'Makeup Brushes',
    mat: 'ceramic',
    size: [0.18, 0.3, 0.18],
    colors: [PAL.blush, PAL.lilac, '#ffffff'],
    build(b, c) {
      b.cyl(0.06, 0.055, 0.12, { y: 0.06, color: c, finish: 'gloss', seg: 14 });
      b.torus(0.06, 0.006, { y: 0.12, rx: Math.PI / 2, color: PAL.gold, finish: 'metal' });
      for (let i = 0; i < 5; i++) {
        const t = i * 1.26;
        const x = Math.cos(t) * 0.03;
        const z = Math.sin(t) * 0.03;
        b.cyl(0.006, 0.006, 0.1, { x, y: 0.15, z, rz: -x * 3, rx: z * 3, color: PAL.gold, finish: 'metal', seg: 6 });
        b.sphere(0.02, { x: x * 1.5, y: 0.225 + (i % 2) * 0.025, z: z * 1.5, sy: 1.6, color: i % 2 ? PAL.rose : '#f0d3c0', finish: 'fabric', seg: 7 });
      }
    },
  }),
  lipsticks: surface({
    name: 'Lipsticks',
    mat: 'metal',
    size: [0.28, 0.18, 0.16],
    colors: [PAL.gold, PAL.lilac],
    build(b, c) {
      b.box(0.26, 0.04, 0.14, { y: 0.02, color: '#fff6f2', r: 0.01, finish: 'gloss' });
      ['#d8374f', '#f06fa0', '#b04a8c', '#ff8a6b'].forEach((col, i) => {
        const x = -0.09 + i * 0.06;
        const z = i % 2 ? 0.025 : -0.025;
        b.cyl(0.02, 0.02, 0.06, { x, y: 0.07, z, color: c, finish: 'metal', seg: 10 });
        b.cyl(0.015, 0.016, 0.04, { x, y: 0.12, z, color: col, finish: 'gloss', seg: 10 });
        b.sphere(0.015, { x, y: 0.14, z, sy: 1.1, color: col, finish: 'gloss', seg: 8 });
      });
    },
  }),
  standMirror: surface({
    name: 'Table Mirror',
    mat: 'glass',
    size: [0.3, 0.42, 0.16],
    colors: [PAL.gold, PAL.rose, '#ffffff'],
    build(b, c) {
      b.cyl(0.08, 0.09, 0.02, { y: 0.01, sz: 0.8, color: c, finish: 'metal', seg: 18 });
      b.cyl(0.012, 0.014, 0.12, { y: 0.07, color: c, finish: 'metal', seg: 8 });
      b.torus(0.125, 0.015, { y: 0.26, color: c, finish: 'metal', seg: 28 });
      b.cyl(0.122, 0.122, 0.012, { y: 0.26, rx: Math.PI / 2, color: '#e3edff', finish: 'gloss', seg: 24 });
      b.box(0.03, 0.15, 0.003, { x: -0.035, y: 0.28, z: 0.009, rz: -0.5, color: '#ffffff', r: 0 });
      b.shape(heartShape(0.05), 0.014, { y: 0.392, color: c, finish: 'metal', bevel: 0 });
    },
  }),
  bathBombs: surface({
    name: 'Bath Bombs',
    mat: 'ceramic',
    size: [0.32, 0.18, 0.24],
    colors: [PAL.lilac, PAL.mint, PAL.blush],
    build(b, c) {
      b.cyl(0.15, 0.11, 0.05, { y: 0.025, sz: 0.75, color: '#ffffff', finish: 'gloss', seg: 20 });
      ([[-0.07, 0.075, 0.0, c], [0.0, 0.075, 0.04, PAL.rose], [0.075, 0.075, 0, PAL.sky], [0.0, 0.075, -0.045, PAL.butter], [0.0, 0.13, 0.0, PAL.mint]] as const).forEach(([x, y, z, col]) => {
        b.sphere(0.042, { x, y, z, color: col, seg: 12 });
        b.torus(0.042, 0.004, { x, y, z, rx: Math.PI / 2, color: tint(col, 0.08), seg: 14 });
      });
    },
  }),
  tiara: surface({
    name: 'Tiara',
    mat: 'metal',
    size: [0.3, 0.24, 0.26],
    colors: [PAL.gold, PAL.silver],
    build(b, c) {
      puff(b, 0.28, 0.08, 0.24, { y: 0.04, color: PAL.lav });
      b.torus(0.1, 0.01, { y: 0.09, rx: -Math.PI / 2, arc: Math.PI * 1.1, rz: -0.15, color: c, finish: 'metal', seg: 18 });
      for (let i = 0; i < 5; i++) {
        const t = Math.PI * (0.18 + i * 0.16);
        const h = 0.05 + (i === 2 ? 0.06 : i % 2 ? 0.025 : 0);
        b.cone(0.016, h, { x: Math.cos(t) * 0.1, y: 0.09 + h / 2, z: Math.sin(t) * 0.1, color: c, finish: 'metal', seg: 6 });
        b.sphere(0.011, { x: Math.cos(t) * 0.1, y: 0.095 + h, z: Math.sin(t) * 0.1, color: i === 2 ? PAL.berry : '#ffffff', finish: 'gloss', seg: 6 });
      }
    },
  }),
  necklace: surface({
    name: 'Necklace Stand',
    mat: 'textile',
    size: [0.26, 0.38, 0.18],
    colors: [PAL.blush, INK, PAL.lilac],
    build(b, c) {
      b.cyl(0.08, 0.09, 0.02, { y: 0.01, sz: 0.8, color: PAL.gold, finish: 'metal', seg: 16 });
      b.lathe([[0.03, 0.02], [0.06, 0.05], [0.11, 0.15], [0.1, 0.22], [0.045, 0.27], [0.04, 0.34], [0.001, 0.35]], { sz: 0.6, color: c, finish: 'fabric', seg: 18 });
      for (let i = 0; i < 9; i++) {
        const t = Math.PI * (1.1 + i * 0.1);
        b.sphere(0.012, { x: Math.cos(t) * 0.07, y: 0.26 + Math.sin(t) * 0.1, z: 0.05 + Math.abs(Math.sin(t)) * 0.018, color: i === 4 ? PAL.berry : '#ffffff', finish: 'gloss', seg: 6 });
      }
    },
  }),
  sunHat: surface({
    name: 'Sun Hat',
    mat: 'textile',
    size: [0.42, 0.2, 0.42],
    colors: ['#f0d29a', PAL.blush, '#ffffff'],
    build(b, c) {
      b.cyl(0.2, 0.205, 0.015, { y: 0.03, color: c, finish: 'fabric', seg: 26 });
      b.sphere(0.11, { y: 0.04, sy: 1.15, color: c, finish: 'fabric', seg: 16, theta: [0, Math.PI / 2] });
      b.torus(0.11, 0.015, { y: 0.055, rx: Math.PI / 2, color: PAL.berry, finish: 'fabric', seg: 22 });
      flower(b, 0.08, 0.07, 0.085, 0.045, '#ffffff');
    },
  }),
  topHat: surface({
    name: 'Magic Hat',
    mat: 'textile',
    size: [0.36, 0.34, 0.36],
    colors: [INK, PAL.bord],
    build(b, c) {
      b.cyl(0.17, 0.17, 0.02, { y: 0.01, color: c, seg: 24 });
      b.cyl(0.115, 0.1, 0.2, { y: 0.11, color: c, seg: 22 });
      b.cyl(0.104, 0.102, 0.035, { y: 0.045, color: PAL.berry, seg: 22 });
      b.cyl(0.1, 0.1, 0.006, { y: 0.21, color: '#1f1830', seg: 20 });
      for (const sx of [-1, 1]) {
        b.capsule(0.018, 0.07, { x: sx * 0.03, y: 0.265, rz: -sx * 0.18, sz: 0.6, color: '#ffffff', finish: 'fabric' });
        b.sphere(0.008, { x: sx * 0.022, y: 0.232, z: 0.045, color: '#2a1f36', seg: 5 });
      }
      b.sphere(0.05, { y: 0.215, color: '#ffffff', finish: 'fabric', seg: 10 });
      b.shape(starShape(0.03, 0.013, 5), 0.006, { x: 0.05, y: 0.13, z: 0.1, ry: 0.45, color: PAL.butter, bevel: 0 });
    },
  }),
  yarn: surface({
    name: 'Yarn Basket',
    mat: 'textile',
    size: [0.36, 0.3, 0.32],
    colors: ['#e0bd8d', PAL.blush],
    build(b, c) {
      b.cyl(0.15, 0.12, 0.13, { y: 0.065, color: c, finish: 'fabric', seg: 20 });
      b.torus(0.15, 0.013, { y: 0.13, rx: Math.PI / 2, color: tint(c, -0.08), finish: 'fabric' });
      ([[-0.06, 0.02, PAL.rose], [0.06, 0.04, PAL.mint], [0.01, -0.06, PAL.lav]] as const).forEach(([x, z, col], k) => {
        b.sphere(0.07, { x, y: 0.15, z, color: col, finish: 'fabric', seg: 12 });
        for (let i = 0; i < 3; i++) b.torus(0.07, 0.005, { x, y: 0.15, z, ry: i * 1.05 + k, rx: 0.4 * i, color: tint(col, -0.08), finish: 'fabric', seg: 16 });
      });
      for (const s of [-1, 1]) b.cyl(0.005, 0.005, 0.24, { x: s * 0.03, y: 0.2, z: 0.02, rz: s * 0.5, color: PAL.gold, finish: 'metal', seg: 5 });
    },
  }),
  sewingMachine: surface({
    name: 'Sewing Machine',
    mat: 'metal',
    size: [0.46, 0.36, 0.2],
    colors: [PAL.mint, PAL.rose, PAL.butter],
    build(b, c) {
      b.box(0.44, 0.06, 0.18, { y: 0.03, color: WOOD.honey, r: 0.01 });
      b.box(0.1, 0.2, 0.11, { x: 0.13, y: 0.15, color: c, r: 0.03, finish: 'gloss' });
      b.box(0.34, 0.09, 0.1, { x: -0.01, y: 0.25, color: c, r: 0.04, finish: 'gloss' });
      b.box(0.06, 0.1, 0.09, { x: -0.14, y: 0.2, color: c, r: 0.02, finish: 'gloss' });
      b.cyl(0.004, 0.004, 0.08, { x: -0.14, y: 0.12, color: PAL.silver, finish: 'metal', seg: 5 });
      b.cyl(0.045, 0.045, 0.025, { x: 0.2, y: 0.23, rz: Math.PI / 2, color: PAL.gold, finish: 'metal', seg: 16 });
      b.cyl(0.02, 0.02, 0.05, { x: 0.05, y: 0.32, color: PAL.berry, seg: 10 });
      b.box(0.16, 0.012, 0.14, { x: -0.13, y: 0.068, color: PAL.lilac, r: 0 });
    },
  }),
  fabricRolls: surface({
    name: 'Fabric Rolls',
    mat: 'textile',
    size: [0.44, 0.26, 0.28],
    colors: [PAL.rose, PAL.lav, PAL.mint],
    build(b, c) {
      ([[0.06, -0.07, c], [0.06, 0.07, PAL.butter], [0.17, 0, tint(c, 0.08)]] as const).forEach(([y, z, col], k) => {
        b.cyl(0.062, 0.062, 0.36, { y, z, rz: Math.PI / 2, color: col, finish: 'fabric', seg: 14 });
        for (const s of [-1, 1]) b.cyl(0.022, 0.022, 0.4, { y, z, rz: Math.PI / 2, color: '#fff1d6', seg: 8 + s });
        for (let i = 0; i < 4; i++) b.cyl(0.0635, 0.0635, 0.02, { x: -0.13 + i * 0.087, y, z, rz: Math.PI / 2, color: k === 1 ? '#ffffff' : tint(col, 0.1), finish: 'fabric', seg: 14 });
      });
    },
  }),
  spools: surface({
    name: 'Thread Spools',
    mat: 'wood',
    size: [0.34, 0.2, 0.18],
    colors: [PAL.rose, PAL.sky],
    build(b, c) {
      const spool = (x: number, y: number, z: number, col: string) => {
        for (const s of [-1, 1]) b.cyl(0.036, 0.036, 0.01, { x, y: y + s * 0.035, z, color: WOOD.birch, seg: 12 });
        b.cyl(0.029, 0.029, 0.062, { x, y, z, color: col, finish: 'fabric', seg: 12 });
      };
      spool(-0.12, 0.04, 0.03, c);
      spool(-0.04, 0.04, -0.03, PAL.butter);
      spool(0.04, 0.04, 0.03, PAL.mint);
      spool(0.12, 0.04, -0.03, PAL.lav);
      spool(-0.08, 0.12, 0, PAL.peach);
      spool(0.08, 0.12, 0, tint(c, 0.08));
    },
  }),

  /* ---------------- magic, sea & treasure ---------------- */
  cauldron: surface({
    name: 'Cauldron',
    mat: 'metal',
    size: [0.38, 0.36, 0.38],
    glow: true,
    light: '#b6ff9a',
    colors: ['#9be86a', '#d9a8ff', '#7fe3ff'],
    build(b, c) {
      b.sphere(0.15, { y: 0.17, sy: 0.9, color: '#3d3454', finish: 'satin', seg: 18 });
      b.torus(0.125, 0.022, { y: 0.27, rx: Math.PI / 2, color: '#4b4166', finish: 'satin', seg: 22 });
      b.cyl(0.118, 0.118, 0.01, { y: 0.277, color: c, finish: 'glow', tag: 'glow', seg: 20 });
      for (const [x, z, r] of [[-0.04, 0.02, 0.028], [0.05, -0.02, 0.022], [0.01, 0.06, 0.018]] as const) b.sphere(r, { x, y: 0.29, z, color: tint(c, 0.1), finish: 'glow', tag: 'glow', seg: 8 });
      for (let i = 0; i < 3; i++) b.cone(0.024, 0.07, { x: Math.cos(i * 2.1) * 0.09, y: 0.03, z: Math.sin(i * 2.1) * 0.09, rx: Math.PI, color: '#3d3454', seg: 8 });
      for (const sx of [-1, 1]) b.torus(0.03, 0.009, { x: sx * 0.155, y: 0.2, ry: Math.PI / 2, color: PAL.gold, finish: 'metal', seg: 12 });
    },
  }),
  runes: surface({
    name: 'Rune Stones',
    mat: 'ceramic',
    size: [0.36, 0.26, 0.24],
    glow: true,
    colors: ['#8ff0ff', '#ffd27a', '#e0a8ff'],
    build(b, c) {
      ([[-0.1, 0.02, 0.2, 0.1], [0.02, -0.03, 0.24, -0.08], [0.12, 0.04, 0.16, 0.12]] as const).forEach(([x, z, h, r], i) => {
        b.box(0.09, h, 0.05, { x, y: h / 2, z, rz: r, color: '#8d84a8', r: 0.02, seg: 1 });
        b.box(0.012, h * 0.45, 0.006, { x, y: h * 0.55, z: z + 0.027, rz: r, color: c, finish: 'glow', tag: 'glow', r: 0 });
        b.box(0.045, 0.012, 0.006, { x: x - r * 0.1, y: h * (0.5 + i * 0.08), z: z + 0.027, rz: r + (i - 1) * 0.6, color: c, finish: 'glow', tag: 'glow', r: 0 });
      });
      b.sphere(0.12, { y: 0, sy: 0.18, sx: 1.35, color: '#7f9a6a', seg: 12, theta: [0, Math.PI / 2] });
    },
  }),
  dragonEgg: surface({
    name: 'Dragon Egg',
    mat: 'ceramic',
    size: [0.32, 0.38, 0.32],
    glow: true,
    colors: ['#8f6ad8', '#e4638f', '#4fb8a0'],
    build(b, c) {
      b.cyl(0.14, 0.12, 0.06, { y: 0.03, color: '#d9b06a', finish: 'fabric', seg: 14 });
      b.torus(0.12, 0.028, { y: 0.06, rx: Math.PI / 2, color: '#e8c582', finish: 'fabric', seg: 14 });
      b.sphere(0.11, { y: 0.2, sy: 1.4, color: c, top: tint(c, 0.16), finish: 'gloss', seg: 18 });
      for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) {
        const rr = [0.105, 0.112, 0.1, 0.068][r];
        b.sphere(0.024, { x: Math.cos(i * 0.898 + r * 0.45) * rr, y: 0.13 + r * 0.055, z: Math.sin(i * 0.898 + r * 0.45) * rr, sy: 0.8, color: tint(c, r % 2 ? 0.08 : -0.06), finish: 'gloss', seg: 6 });
      }
      b.shape(starShape(0.03, 0.013, 4), 0.006, { x: 0.03, y: 0.24, z: 0.118, color: '#fff3b0', finish: 'glow', tag: 'glow', bevel: 0 });
    },
  }),
  goldCoins: surface({
    name: 'Gold Coins',
    mat: 'metal',
    size: [0.36, 0.22, 0.3],
    colors: [PAL.gold],
    build(b, c) {
      b.sphere(0.15, { y: 0, sy: 0.55, sz: 0.8, color: c, finish: 'metal', seg: 14, theta: [0, Math.PI / 2] });
      for (let i = 0; i < 22; i++) {
        const t = i * 2.4;
        const r = 0.02 + Math.sqrt(i / 22) * 0.13;
        b.cyl(0.026, 0.026, 0.007, { x: Math.cos(t) * r, y: Math.max(0.008, 0.095 - r * 0.6), z: Math.sin(t) * r * 0.8, rx: (i % 3) * 0.35 - 0.3, rz: (i % 4) * 0.25 - 0.3, color: i % 4 ? c : tint(c, 0.12), finish: 'metal', seg: 10 });
      }
      for (let i = 0; i < 5; i++) b.cyl(0.028, 0.028, 0.01, { x: 0.11, y: 0.03 + i * 0.012, z: 0.07, color: c, finish: 'metal', seg: 12 });
      b.sphere(0.028, { x: -0.03, y: 0.12, z: 0.03, color: PAL.berry, finish: 'gloss', seg: 6 });
      b.sphere(0.022, { x: 0.06, y: 0.1, z: -0.02, color: PAL.sky, finish: 'gloss', seg: 6 });
    },
  }),
  goblet: surface({
    name: 'Royal Goblet',
    mat: 'metal',
    size: [0.2, 0.32, 0.2],
    colors: [PAL.gold, PAL.silver],
    build(b, c) {
      b.lathe([[0.075, 0], [0.075, 0.012], [0.02, 0.035], [0.014, 0.1], [0.03, 0.12], [0.075, 0.17], [0.085, 0.25], [0.078, 0.29], [0.07, 0.25]], { color: c, finish: 'metal', seg: 18 });
      b.cyl(0.072, 0.072, 0.006, { y: 0.255, color: '#a5324f', finish: 'gloss', seg: 16 });
      for (let i = 0; i < 6; i++) b.sphere(0.014, { x: Math.cos(i * 1.047) * 0.083, y: 0.205, z: Math.sin(i * 1.047) * 0.083, color: i % 2 ? PAL.berry : PAL.sky, finish: 'gloss', seg: 6 });
    },
  }),
  ancientVase: surface({
    name: 'Painted Vase',
    mat: 'ceramic',
    size: [0.3, 0.46, 0.28],
    colors: ['#4f7fc0', PAL.terracotta, '#4fa58a'],
    build(b, c) {
      b.lathe([[0.001, 0], [0.06, 0], [0.07, 0.03], [0.13, 0.17], [0.115, 0.27], [0.05, 0.35], [0.05, 0.4], [0.075, 0.44]], { color: '#fff8ea', finish: 'gloss', seg: 22 });
      b.torus(0.125, 0.006, { y: 0.22, rx: Math.PI / 2, color: c, finish: 'gloss' });
      b.torus(0.107, 0.006, { y: 0.11, rx: Math.PI / 2, color: c, finish: 'gloss' });
      b.torus(0.052, 0.008, { y: 0.36, rx: Math.PI / 2, color: c, finish: 'gloss' });
      for (let i = 0; i < 8; i++) flower(b, Math.cos(i * 0.785) * 0.126, 0.165, Math.sin(i * 0.785) * 0.126, 0.022, c, '#fff8ea');
    },
  }),
  luckyCat: surface({
    name: 'Lucky Cat',
    mat: 'ceramic',
    size: [0.28, 0.4, 0.24],
    colors: ['#ffffff', PAL.butter, PAL.blush],
    build(b, c) {
      b.sphere(0.105, { y: 0.1, sy: 1.0, color: c, finish: 'gloss', seg: 16 });
      b.sphere(0.092, { y: 0.255, sx: 1.12, color: c, finish: 'gloss', seg: 16 });
      for (const sx of [-1, 1]) {
        b.cone(0.034, 0.06, { x: sx * 0.058, y: 0.345, rz: -sx * 0.25, color: c, finish: 'gloss', seg: 8 });
        b.cone(0.018, 0.035, { x: sx * 0.057, y: 0.342, z: 0.016, rz: -sx * 0.25, color: PAL.rose, seg: 6 });
        b.sphere(0.032, { x: sx * 0.06, y: 0.025, z: 0.07, color: c, finish: 'gloss', seg: 8 });
        b.torus(0.018, 0.004, { x: sx * 0.036, y: 0.262, z: 0.088, arc: Math.PI, color: '#2a1f36', seg: 8 });
      }
      b.capsule(0.027, 0.08, { x: 0.105, y: 0.25, z: 0.03, rz: -0.15, color: c, finish: 'gloss' });
      b.sphere(0.01, { y: 0.24, z: 0.093, color: PAL.berry, seg: 6 });
      b.torus(0.075, 0.012, { y: 0.18, rx: Math.PI / 2, color: '#d8374f', finish: 'gloss', seg: 18 });
      b.sphere(0.02, { y: 0.165, z: 0.09, color: PAL.gold, finish: 'metal', seg: 8 });
      b.cyl(0.04, 0.04, 0.012, { x: -0.03, y: 0.1, z: 0.105, rx: Math.PI / 2, color: PAL.gold, finish: 'metal', seg: 14 });
    },
  }),
  kokeshi: surface({
    name: 'Wooden Doll',
    mat: 'wood',
    size: [0.18, 0.34, 0.18],
    colors: [PAL.berry, PAL.sage, PAL.lav],
    build(b, c) {
      b.cyl(0.055, 0.07, 0.18, { y: 0.09, color: c, finish: 'gloss', seg: 18 });
      b.torus(0.062, 0.01, { y: 0.11, rx: Math.PI / 2, color: PAL.butter, finish: 'gloss' });
      b.sphere(0.075, { y: 0.24, color: '#ffe6d2', finish: 'satin', seg: 16 });
      b.sphere(0.079, { y: 0.25, z: -0.008, color: INK, finish: 'gloss', seg: 16, theta: [0, Math.PI * 0.48] });
      b.sphere(0.028, { y: 0.31, z: -0.02, color: INK, finish: 'gloss', seg: 8 });
      face(b, 0, 0.23, 0.072, 0.9);
      flower(b, 0.05, 0.285, 0.05, 0.025, PAL.rose);
      flower(b, 0, 0.06, 0.066, 0.024, '#ffffff');
    },
  }),
  incense: surface({
    name: 'Incense',
    mat: 'ceramic',
    size: [0.3, 0.26, 0.18],
    glow: true,
    colors: [PAL.sage, PAL.blush, INK],
    build(b, c) {
      b.box(0.28, 0.025, 0.16, { y: 0.0125, color: WOOD.walnut, r: 0.008 });
      b.cyl(0.055, 0.045, 0.06, { x: -0.05, y: 0.055, color: c, finish: 'gloss', seg: 14 });
      b.cyl(0.048, 0.048, 0.01, { x: -0.05, y: 0.083, color: '#f0e3cc', seg: 12 });
      for (const [x, r] of [[-0.065, 0.1], [-0.04, -0.06]] as const) {
        b.cyl(0.004, 0.004, 0.15, { x, y: 0.15, rz: r, color: '#8a5a3a', seg: 5 });
        b.sphere(0.008, { x: x - Math.sin(r) * 0.075, y: 0.226, color: '#ff9a5a', finish: 'glow', tag: 'glow', seg: 6 });
      }
      for (const [x, y, r] of [[0.08, 0.045, 0.035], [0.075, 0.09, 0.026], [0.08, 0.125, 0.018]] as const) b.sphere(r, { x, y, sy: 0.6, color: '#a9a2b8', finish: 'satin', seg: 9 });
    },
  }),
  foldingFan: surface({
    name: 'Folding Fan',
    mat: 'paper',
    size: [0.44, 0.34, 0.14],
    colors: [PAL.rose, PAL.sky, PAL.lav],
    build(b, c) {
      b.box(0.2, 0.03, 0.12, { y: 0.015, color: WOOD.dark, r: 0.008 });
      b.box(0.05, 0.05, 0.05, { y: 0.05, color: WOOD.dark, r: 0.008 });
      for (let i = 0; i < 9; i++) {
        const t = -1.05 + i * 0.2625;
        b.box(0.056, 0.17, 0.006, { x: Math.sin(t) * 0.17, y: 0.075 + Math.cos(t) * 0.17, z: (i % 2) * 0.006, rz: -t, color: i % 2 ? c : tint(c, 0.07), r: 0 });
        b.box(0.008, 0.1, 0.008, { x: Math.sin(t) * 0.05, y: 0.075 + Math.cos(t) * 0.05, rz: -t, color: WOOD.birch, r: 0 });
      }
      flower(b, 0.03, 0.25, 0.012, 0.025, '#ffffff');
    },
  }),
  compass: surface({
    name: 'Compass',
    mat: 'metal',
    size: [0.26, 0.24, 0.26],
    colors: [PAL.gold, PAL.silver],
    build(b, c) {
      b.cyl(0.11, 0.11, 0.05, { y: 0.025, color: c, finish: 'metal', seg: 22 });
      b.cyl(0.092, 0.092, 0.006, { y: 0.053, color: '#fff6e0', seg: 20 });
      b.cone(0.016, 0.075, { x: 0.02, y: 0.06, z: -0.03, rx: -Math.PI / 2, rz: -0.6, sz: 1, color: PAL.berry, seg: 4 });
      b.cone(0.016, 0.075, { x: -0.02, y: 0.06, z: 0.03, rx: Math.PI / 2, rz: 0.6, color: '#5a6cd0', seg: 4 });
      b.cyl(0.11, 0.11, 0.02, { y: 0.13, z: -0.105, rx: -1.35, color: c, finish: 'metal', seg: 22 });
      b.shape(starShape(0.07, 0.02, 4), 0.006, { y: 0.13, z: -0.092, rx: 0.22, color: '#fff6e0', bevel: 0 });
    },
  }),
  mapScroll: surface({
    name: 'Treasure Map',
    mat: 'paper',
    size: [0.46, 0.12, 0.3],
    colors: ['#f3dcae'],
    build(b, c) {
      b.box(0.36, 0.008, 0.26, { y: 0.008, color: c, r: 0 });
      for (const sx of [-1, 1]) {
        b.cyl(0.026, 0.026, 0.27, { x: sx * 0.19, y: 0.028, rx: Math.PI / 2, color: tint(c, -0.05), seg: 12 });
        for (const s of [-1, 1]) b.sphere(0.018, { x: sx * 0.19, y: 0.028, z: s * 0.14, color: WOOD.walnut, seg: 7 });
      }
      b.sphere(0.05, { x: -0.07, y: 0.012, z: -0.04, sy: 0.08, color: '#8fc48a', seg: 10 });
      b.sphere(0.06, { x: 0.07, y: 0.012, z: 0.04, sx: 1.3, sy: 0.07, color: '#8fc48a', seg: 10 });
      for (let i = 0; i < 5; i++) b.box(0.018, 0.004, 0.006, { x: -0.07 + i * 0.03, y: 0.018, z: -0.02 + i * 0.012, ry: -0.3, color: '#b5532e', r: 0 });
      for (const r of [0.78, -0.78]) b.box(0.05, 0.005, 0.012, { x: 0.1, y: 0.02, z: 0.04, ry: r, color: '#d8374f', r: 0 });
      b.sphere(0.03, { x: 0.02, y: 0.045, z: -0.08, color: PAL.gold, finish: 'metal', seg: 8 });
    },
  }),
  sailboat: surface({
    name: 'Model Sailboat',
    mat: 'wood',
    size: [0.36, 0.46, 0.14],
    colors: [PAL.sky, PAL.rose, PAL.butter],
    build(b, c) {
      b.box(0.2, 0.02, 0.1, { y: 0.01, color: WOOD.walnut, r: 0.004 });
      b.sphere(0.15, { y: 0.11, sy: 0.55, sz: 0.4, color: c, finish: 'gloss', seg: 16, theta: [Math.PI / 2, Math.PI / 2] });
      b.cyl(0.148, 0.148, 0.012, { y: 0.11, sz: 0.4, color: WOOD.honey, seg: 20 });
      b.cyl(0.007, 0.007, 0.33, { y: 0.27, color: WOOD.oak, seg: 6 });
      const sail = (x: number, w: number, h: number, dir: number, col: string) => {
        for (let i = 0; i < 6; i++) b.box(w * (1 - i / 6), h / 6, 0.006, { x: x + (dir * w * (1 - i / 6)) / 2, y: 0.145 + (i + 0.5) * (h / 6), color: i % 2 ? tint(col, -0.05) : col, r: 0 });
      };
      sail(0.012, 0.15, 0.27, 1, '#fffdf5');
      sail(-0.012, 0.1, 0.22, -1, tint(c, 0.12));
      b.box(0.05, 0.03, 0.004, { x: 0.026, y: 0.43, color: PAL.berry, r: 0 });
    },
  }),
  shipBottle: surface({
    name: 'Ship in a Bottle',
    mat: 'glass',
    size: [0.44, 0.24, 0.2],
    colors: [PAL.berry, PAL.sky],
    build(b, c) {
      for (const x of [-0.1, 0.06]) b.box(0.03, 0.05, 0.16, { x, y: 0.025, color: WOOD.walnut, r: 0.005 });
      b.capsule(0.085, 0.14, { x: -0.03, y: 0.13, rz: Math.PI / 2, color: '#dff5ff', finish: 'glass' });
      b.cyl(0.028, 0.034, 0.08, { x: 0.155, y: 0.13, rz: Math.PI / 2, color: '#dff5ff', finish: 'glass', seg: 12 });
      b.cyl(0.026, 0.026, 0.03, { x: 0.2, y: 0.13, rz: Math.PI / 2, color: WOOD.honey, seg: 10 });
      b.box(0.2, 0.02, 0.09, { x: -0.03, y: 0.08, color: '#6fb8e8', r: 0.008, finish: 'gloss' });
      b.box(0.1, 0.025, 0.035, { x: -0.03, y: 0.103, color: WOOD.walnut, r: 0.008 });
      for (const [x, h] of [[-0.055, 0.06], [-0.01, 0.075]] as const) {
        b.cyl(0.003, 0.003, h + 0.02, { x, y: 0.115 + h / 2, color: WOOD.dark, seg: 4 });
        b.box(0.036, h * 0.7, 0.004, { x, y: 0.125 + h / 2, color: x < -0.03 ? c : '#ffffff', r: 0 });
      }
    },
  }),
  lighthouse: surface({
    name: 'Little Lighthouse',
    mat: 'ceramic',
    size: [0.26, 0.54, 0.26],
    glow: true,
    light: '#fff0b0',
    colors: [PAL.berry, PAL.sky, PAL.mint],
    build(b, c) {
      b.sphere(0.12, { y: 0, sy: 0.4, color: '#a9a2b8', seg: 12, theta: [0, Math.PI / 2] });
      for (let i = 0; i < 4; i++) b.cyl(0.062 - i * 0.006, 0.068 - i * 0.006, 0.08, { y: 0.075 + i * 0.08, color: i % 2 ? c : '#ffffff', finish: 'gloss', seg: 16 });
      b.cyl(0.062, 0.062, 0.015, { y: 0.362, color: INK, seg: 16 });
      b.cyl(0.036, 0.036, 0.07, { y: 0.4, color: '#fff3b0', finish: 'glow', tag: 'glow', seg: 12 });
      b.cone(0.055, 0.06, { y: 0.465, color: c, finish: 'gloss', seg: 14 });
      b.sphere(0.011, { y: 0.503, color: PAL.gold, finish: 'metal', seg: 6 });
    },
  }),
  sandBucket: surface({
    name: 'Sand Bucket',
    mat: 'soft',
    size: [0.32, 0.34, 0.26],
    colors: [PAL.rose, PAL.sky, PAL.mint],
    build(b, c) {
      b.cyl(0.1, 0.075, 0.17, { y: 0.085, color: c, finish: 'gloss', seg: 18 });
      b.torus(0.1, 0.01, { y: 0.17, rx: Math.PI / 2, color: '#ffffff', finish: 'gloss' });
      b.sphere(0.09, { y: 0.17, sy: 0.5, color: '#f6dfae', seg: 14 });
      b.torus(0.1, 0.007, { y: 0.17, arc: Math.PI, rx: -0.5, color: '#ffffff', finish: 'gloss', seg: 16 });
      b.cyl(0.008, 0.008, 0.14, { x: 0.05, y: 0.25, rz: -0.35, color: PAL.butter, seg: 6 });
      b.box(0.05, 0.06, 0.012, { x: 0.02, y: 0.185, rz: -0.35, color: PAL.butter, r: 0.005 });
      b.shape(starShape(0.045, 0.02, 5), 0.012, { y: 0.09, z: 0.09, rx: -0.14, color: PAL.butter, bevel: 0 });
    },
  }),
  anchor: surface({
    name: 'Anchor',
    mat: 'metal',
    size: [0.32, 0.42, 0.14],
    colors: ['#5a7fb5', PAL.gold, PAL.berry],
    build(b, c) {
      b.box(0.22, 0.03, 0.12, { y: 0.015, color: WOOD.honey, r: 0.006 });
      b.cyl(0.014, 0.014, 0.3, { y: 0.2, color: c, finish: 'metal', seg: 8 });
      b.torus(0.03, 0.01, { y: 0.375, color: c, finish: 'metal', seg: 14 });
      b.cyl(0.011, 0.011, 0.15, { y: 0.31, rz: Math.PI / 2, color: c, finish: 'metal', seg: 8 });
      b.torus(0.115, 0.015, { y: 0.165, rz: Math.PI + 0.35, arc: Math.PI - 0.7, color: c, finish: 'metal', seg: 18 });
      for (const sx of [-1, 1]) b.cone(0.028, 0.055, { x: sx * 0.112, y: 0.14, rz: sx * -0.3, color: c, finish: 'metal', seg: 6 });
      b.tube([v3(0.03, 0.36, 0), v3(0.05, 0.25, 0.03), v3(-0.04, 0.16, 0.03), v3(0.05, 0.06, 0.02)], 0.008, { color: '#f0e0c0', finish: 'fabric', seg: 16 });
    },
  }),

  /* ---------------- glow & keepsakes ---------------- */
  diffuser: surface({
    name: 'Scent Diffuser',
    mat: 'ceramic',
    size: [0.2, 0.32, 0.2],
    glow: true,
    colors: ['#ffffff', PAL.blush, PAL.sage],
    build(b, c) {
      b.cyl(0.07, 0.08, 0.04, { y: 0.02, color: WOOD.oak, seg: 16 });
      b.sphere(0.08, { y: 0.11, sy: 1.1, color: c, finish: 'gloss', seg: 16 });
      b.torus(0.077, 0.006, { y: 0.07, rx: Math.PI / 2, color: '#ffe0a0', finish: 'glow', tag: 'glow' });
      b.cyl(0.018, 0.028, 0.03, { y: 0.2, color: c, finish: 'gloss', seg: 10 });
      for (const [x, y, r] of [[0, 0.235, 0.017], [0.012, 0.265, 0.022], [-0.006, 0.292, 0.026]] as const) b.sphere(r, { x, y, color: '#ffffff', finish: 'glass', seg: 8 });
    },
  }),
  lavaLamp: surface({
    name: 'Lava Lamp',
    mat: 'glass',
    size: [0.18, 0.48, 0.18],
    glow: true,
    light: '#ff9fd0',
    colors: [PAL.berry, '#7a5ad8', '#ff9a42'],
    build(b, c) {
      b.cyl(0.045, 0.075, 0.12, { y: 0.06, color: PAL.gold, finish: 'metal', seg: 16 });
      b.lathe([[0.045, 0.12], [0.07, 0.18], [0.06, 0.3], [0.036, 0.4]], { color: tint(c, 0.2), finish: 'glass', seg: 16 });
      for (const [x, y, r] of [[0.01, 0.17, 0.04], [-0.014, 0.25, 0.028], [0.01, 0.315, 0.022], [0, 0.36, 0.014]] as const) b.sphere(r, { x, y, sy: 1.2, color: c, finish: 'glow', tag: 'glow', seg: 9 });
      b.cone(0.038, 0.06, { y: 0.43, color: PAL.gold, finish: 'metal', seg: 14 });
    },
  }),
  mushroomLamp: surface({
    name: 'Mushroom Lamp',
    mat: 'glass',
    size: [0.34, 0.4, 0.34],
    glow: true,
    light: '#ffc9a0',
    colors: [PAL.rose, PAL.peach, PAL.lav],
    build(b, c) {
      b.lathe([[0.08, 0], [0.07, 0.02], [0.03, 0.08], [0.035, 0.22]], { color: '#fff6e8', finish: 'gloss', seg: 16 });
      b.sphere(0.16, { y: 0.2, sy: 1.05, color: c, finish: 'glow', tag: 'glow', seg: 18, theta: [0, Math.PI / 2] });
      b.cyl(0.155, 0.12, 0.02, { y: 0.192, color: '#fff0dc', finish: 'glow', tag: 'glow', seg: 18 });
      for (const [a, y, r] of [[0.4, 0.3, 0.02], [1.7, 0.27, 0.024], [2.9, 0.31, 0.018], [4.2, 0.27, 0.022], [5.4, 0.29, 0.02]] as const) {
        const rr = Math.sqrt(Math.max(0.001, 0.0262 - (y - 0.2) * (y - 0.2)));
        b.sphere(r, { x: Math.cos(a) * rr, y, z: Math.sin(a) * rr, color: '#ffffff', seg: 7 });
      }
    },
  }),
  neonHeart: surface({
    name: 'Neon Heart',
    mat: 'glass',
    size: [0.36, 0.38, 0.14],
    glow: true,
    light: '#ff9fc8',
    colors: ['#ff7ab0', '#8fd8ff', '#ffd66b'],
    build(b, c) {
      b.box(0.26, 0.04, 0.13, { y: 0.02, color: WOOD.walnut, r: 0.01 });
      const pts = [];
      for (let i = 0; i < 18; i++) {
        const t = (i / 18) * Math.PI * 2;
        pts.push(v3(0.0098 * 16 * Math.sin(t) ** 3, 0.215 + 0.0098 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)), 0));
      }
      b.tube(pts, 0.011, { color: c, finish: 'glow', tag: 'glow', closed: true, seg: 48 });
      b.cyl(0.006, 0.006, 0.04, { y: 0.045, color: PAL.silver, finish: 'metal', seg: 6 });
    },
  }),
  teaLights: surface({
    name: 'Tea Lights',
    mat: 'glass',
    size: [0.32, 0.12, 0.22],
    glow: true,
    colors: [PAL.blush, PAL.mint, PAL.butter],
    build(b, c) {
      ([[-0.1, 0.04, c], [0, -0.04, '#fff6e8'], [0.1, 0.04, tint(c, 0.05)]] as const).forEach(([x, z, col]) => {
        b.cyl(0.046, 0.038, 0.06, { x, y: 0.03, z, color: col, finish: 'gloss', seg: 14 });
        b.cyl(0.037, 0.037, 0.01, { x, y: 0.058, z, color: '#fffdf5', seg: 12 });
        b.sphere(0.012, { x, y: 0.085, z, sy: 1.7, color: '#ffcf6b', finish: 'glow', tag: 'glow', seg: 7 });
      });
    },
  }),
  snowman: surface({
    name: 'Snowman',
    mat: 'ceramic',
    size: [0.28, 0.42, 0.22],
    colors: [PAL.berry, PAL.mint, PAL.sky],
    build(b, c) {
      b.sphere(0.095, { y: 0.085, color: '#ffffff', seg: 14 });
      b.sphere(0.07, { y: 0.22, color: '#ffffff', seg: 14 });
      b.torus(0.055, 0.016, { y: 0.17, rx: Math.PI / 2, color: c, finish: 'fabric', seg: 16 });
      b.box(0.03, 0.08, 0.014, { x: 0.035, y: 0.13, z: 0.082, rz: 0.1, color: c, finish: 'fabric', r: 0 });
      b.cone(0.01, 0.05, { y: 0.225, z: 0.09, rx: Math.PI / 2, color: '#ff9a42', seg: 6 });
      for (const sx of [-1, 1]) {
        b.sphere(0.009, { x: sx * 0.025, y: 0.245, z: 0.065, color: '#2a1f36', seg: 6 });
        b.cyl(0.005, 0.005, 0.1, { x: sx * 0.105, y: 0.13, rz: -sx * 1.0, color: WOOD.walnut, seg: 5 });
      }
      b.cyl(0.065, 0.065, 0.012, { y: 0.285, color: INK, seg: 16 });
      b.cyl(0.044, 0.046, 0.07, { y: 0.325, color: INK, seg: 14 });
      b.cyl(0.047, 0.047, 0.016, { y: 0.3, color: c, seg: 14 });
    },
  }),
  pinecones: surface({
    name: 'Pine Cones',
    mat: 'wood',
    size: [0.34, 0.2, 0.34],
    colors: [PAL.butter, PAL.berry, '#ffffff'],
    build(b, c) {
      b.cyl(0.15, 0.09, 0.06, { y: 0.03, color: WOOD.honey, seg: 18 });
      ([[-0.055, 0.03], [0.06, 0.035], [0.0, -0.06]] as const).forEach(([x, z]) => {
        for (let i = 0; i < 4; i++) b.cone(0.05 - i * 0.01, 0.04, { x, y: 0.065 + i * 0.026, z, color: i % 2 ? '#8a5a3a' : '#a06c46', seg: 8 });
      });
      for (const [x, z] of [[0.0, 0.08], [-0.09, -0.04], [0.09, -0.04]] as const) b.sphere(0.028, { x, y: 0.08, z, color: c, finish: 'gloss', seg: 8 });
      for (let i = 0; i < 5; i++) leaf(b, 0, 0.06, 0, 0.2, i * 1.26, 0.1, PAL.leafD);
    },
  }),
  iceSkates: surface({
    name: 'Ice Skates',
    mat: 'textile',
    size: [0.34, 0.28, 0.26],
    colors: ['#ffffff', PAL.blush, PAL.sky],
    build(b, c) {
      for (const s of [-1, 1]) {
        const z = s * 0.06;
        const x = s * 0.03;
        b.box(0.2, 0.012, 0.012, { x: x + 0.01, y: 0.012, z, color: PAL.silver, finish: 'metal', r: 0 });
        for (const k of [-0.05, 0.06]) b.box(0.014, 0.03, 0.012, { x: x + k, y: 0.032, z, color: PAL.silver, finish: 'metal', r: 0 });
        b.box(0.18, 0.07, 0.075, { x: x + 0.01, y: 0.08, z, color: c, r: 0.03, finish: 'gloss' });
        b.box(0.09, 0.14, 0.075, { x: x - 0.04, y: 0.17, z, color: c, r: 0.03, finish: 'gloss' });
        b.box(0.1, 0.025, 0.085, { x: x - 0.04, y: 0.242, z, color: PAL.berry, r: 0.01, seg: 1, finish: 'fabric' });
        for (let i = 0; i < 3; i++) b.box(0.012, 0.008, 0.06, { x: x + 0.01, y: 0.13 + i * 0.035, z, color: PAL.berry, r: 0 });
      }
    },
  }),
  bust: surface({
    name: 'Marble Bust',
    mat: 'ceramic',
    size: [0.3, 0.46, 0.22],
    colors: ['#f7f3ee', PAL.gold, PAL.blush],
    build(b, c) {
      const f = c === PAL.gold ? 'metal' : 'satin';
      b.cyl(0.06, 0.075, 0.09, { y: 0.045, color: INK, finish: 'gloss', seg: 14 });
      b.sphere(0.12, { y: 0.15, sx: 1.1, sy: 0.65, sz: 0.65, color: c, finish: f, seg: 14 });
      b.cyl(0.036, 0.045, 0.08, { y: 0.235, color: c, finish: f, seg: 10 });
      b.sphere(0.082, { y: 0.33, color: c, finish: f, seg: 16 });
      for (const sx of [-1, 1]) b.cone(0.03, 0.06, { x: sx * 0.05, y: 0.41, rz: -sx * 0.25, color: c, finish: f, seg: 8 });
      b.sphere(0.03, { y: 0.31, z: 0.068, sx: 1.3, sy: 0.8, color: c, finish: f, seg: 8 });
    },
  }),
  sculpture: surface({
    name: 'Modern Sculpture',
    mat: 'ceramic',
    size: [0.3, 0.44, 0.18],
    colors: [PAL.rose, PAL.butter, PAL.lav, PAL.mint],
    build(b, c) {
      b.box(0.18, 0.05, 0.14, { y: 0.025, color: '#ffffff', r: 0.008, finish: 'gloss' });
      b.torus(0.1, 0.032, { y: 0.17, color: c, finish: 'gloss', seg: 24 });
      b.torus(0.06, 0.024, { x: 0.05, y: 0.31, ry: 0.7, color: tint(c, 0.1), finish: 'gloss', seg: 20 });
      b.sphere(0.036, { x: -0.03, y: 0.34, color: PAL.gold, finish: 'metal', seg: 12 });
    },
  }),
  miniEasel: surface({
    name: 'Tiny Painting',
    mat: 'wood',
    size: [0.28, 0.38, 0.2],
    colors: [PAL.sky, PAL.peach, PAL.lilac],
    build(b, c) {
      for (const sx of [-1, 1]) b.cyl(0.008, 0.008, 0.36, { x: sx * 0.07, y: 0.18, z: 0.03, rz: sx * 0.16, color: WOOD.honey, seg: 6 });
      b.cyl(0.008, 0.008, 0.34, { y: 0.165, z: -0.03, rx: 0.32, color: WOOD.honey, seg: 6 });
      b.box(0.2, 0.014, 0.04, { y: 0.1, z: 0.05, color: WOOD.honey, r: 0 });
      b.box(0.24, 0.18, 0.016, { y: 0.2, z: 0.05, rx: -0.06, color: '#fffaf0', r: 0 });
      b.box(0.21, 0.15, 0.006, { y: 0.2, z: 0.06, rx: -0.06, color: c, r: 0 });
      b.sphere(0.03, { x: 0.05, y: 0.235, z: 0.062, sz: 0.12, color: PAL.butter, seg: 10 });
      b.cone(0.055, 0.07, { x: -0.04, y: 0.165, z: 0.064, sz: 0.1, color: '#6fae8a', seg: 5 });
      b.cone(0.045, 0.05, { x: 0.035, y: 0.155, z: 0.066, sz: 0.1, color: '#8cc6a0', seg: 5 });
    },
  }),
  clapper: surface({
    name: 'Movie Clapper',
    mat: 'wood',
    size: [0.34, 0.32, 0.1],
    colors: [INK, '#ffffff'],
    build(b, c) {
      b.box(0.32, 0.2, 0.03, { y: 0.1, color: c, r: 0.008 });
      b.box(0.32, 0.045, 0.034, { y: 0.215, color: '#ffffff', r: 0 });
      b.box(0.32, 0.045, 0.034, { x: -0.006, y: 0.268, rz: 0.18, color: '#ffffff', r: 0 });
      for (let i = 0; i < 4; i++) {
        b.box(0.032, 0.046, 0.036, { x: -0.12 + i * 0.08, y: 0.215, color: INK, r: 0 });
        b.box(0.032, 0.046, 0.036, { x: -0.124 + i * 0.079, y: 0.248 + i * 0.0143, rz: 0.18, color: INK, r: 0 });
      }
      b.shape(starShape(0.05, 0.022, 5), 0.006, { x: -0.08, y: 0.1, z: 0.018, color: PAL.butter, bevel: 0 });
      for (let i = 0; i < 3; i++) b.box(0.12, 0.012, 0.004, { x: 0.06, y: 0.14 - i * 0.04, z: 0.017, color: '#b9a5f0', r: 0 });
      b.box(0.1, 0.02, 0.09, { y: 0.01, color: WOOD.oak, r: 0 });
    },
  }),
};
