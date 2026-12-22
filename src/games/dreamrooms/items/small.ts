/** Small things that stand on furniture: books, tableware, treats, bath & beauty, hobbies, magic. */
import * as THREE from 'three';
import type { ItemDef } from '../itemTypes';
import { PAL, WOOD, book, flower, puff, tint, v3 } from './kit';
import { heartShape, starShape } from '../../../three/builder';

export const SMALL: Record<string, ItemDef> = {
  /* ---------------- books & study ---------------- */
  books: {
    name: 'Books',
    mat: 'paper',
    size: [0.42, 0.34, 0.24],
    mount: 'surface',
    colors: [PAL.rose, PAL.lav, PAL.mint, PAL.sky, PAL.peach],
    build(b, c) {
      const cols = [c, tint(c, -0.15, 0.05), '#fff1d6', tint(c, 0.1), PAL.gold];
      let x = -0.17;
      for (let i = 0; i < 5; i++) {
        const w = 0.055 + (i % 2) * 0.02;
        const h = 0.26 + ((i * 7) % 5) * 0.015;
        book(b, x + w / 2, 0, 0, w, h, 0.2, cols[i], i === 4 ? -0.25 : 0);
        x += w + 0.008;
      }
    },
  },
  bookStack: {
    name: 'Book Stack',
    mat: 'paper',
    size: [0.32, 0.2, 0.24],
    mount: 'surface',
    colors: [PAL.lav, PAL.rose, PAL.mint],
    build(b, c) {
      const cols = [c, '#fff1d6', tint(c, -0.15), PAL.peach];
      for (let i = 0; i < 4; i++) {
        b.box(0.28 - i * 0.02, 0.045, 0.21 - i * 0.01, { y: 0.024 + i * 0.047, ry: (i % 2 ? 0.12 : -0.08), color: cols[i], r: 0.01, finish: 'satin' });
        b.box(0.27 - i * 0.02, 0.035, 0.005, { y: 0.024 + i * 0.047, z: 0.1 - i * 0.005, ry: (i % 2 ? 0.12 : -0.08), color: '#fffaf0', r: 0 });
      }
    },
  },
  magicBook: {
    name: 'Spell Book',
    mat: 'paper',
    size: [0.5, 1.15, 0.42],
    glow: true,
    light: '#d9c6ff',
    colors: [PAL.bord, '#4b3a8c'],
    build(b, c) {
      b.cyl(0.18, 0.22, 0.04, { y: 0.02, color: WOOD.walnut, seg: 14 });
      b.cyl(0.04, 0.05, 0.82, { y: 0.43, color: WOOD.walnut, seg: 10 });
      b.box(0.42, 0.04, 0.32, { y: 0.86, rx: 0.45, color: WOOD.walnut, r: 0.02 });
      for (const sx of [-1, 1]) b.box(0.19, 0.04, 0.27, { x: sx * 0.1, y: 0.92, z: 0.0, rx: 0.45, rz: -sx * 0.08, color: '#fff6e0', r: 0.01 });
      b.box(0.42, 0.02, 0.3, { y: 0.885, rx: 0.45, color: c, r: 0.01 });
      for (let i = 0; i < 4; i++) b.shape(starShape(0.035, 0.015, 4), 0.01, { x: -0.12 + i * 0.08, y: 1.06 + (i % 2) * 0.05, z: 0.02, color: '#fff3b0', finish: 'glow', tag: 'glow', bevel: 0 });
    },
  },
  globe: {
    name: 'Globe',
    mat: 'metal',
    size: [0.3, 0.46, 0.3],
    mount: 'surface',
    anim: 'spin',
    colors: [PAL.sky, PAL.mint, PAL.lilac],
    build(b, c) {
      b.cyl(0.08, 0.1, 0.04, { y: 0.02, color: WOOD.walnut, seg: 14 });
      b.cyl(0.012, 0.012, 0.12, { y: 0.09, color: PAL.gold, finish: 'metal', seg: 6 });
      b.torus(0.15, 0.01, { y: 0.29, rz: 0.4, color: PAL.gold, finish: 'metal' });
      b.sphere(0.135, { y: 0.29, color: c, finish: 'gloss', seg: 18, tag: 'spin' });
      for (let i = 0; i < 4; i++) b.sphere(0.05, { x: Math.cos(i * 1.7) * 0.1, y: 0.29 + Math.sin(i * 2.3) * 0.07, z: Math.sin(i * 1.7) * 0.1, sy: 0.6, color: PAL.leaf, finish: 'satin', seg: 8, tag: 'spin' });
    },
  },
  laptop: {
    name: 'Laptop',
    mat: 'metal',
    size: [0.44, 0.28, 0.34],
    mount: 'surface',
    glow: true,
    colors: [PAL.silver, PAL.blush, PAL.lilac],
    build(b, c) {
      b.box(0.42, 0.02, 0.3, { y: 0.01, color: c, r: 0.01, finish: 'metal' });
      b.box(0.42, 0.28, 0.015, { y: 0.15, z: -0.15, rx: -0.2, color: c, r: 0.01, finish: 'metal' });
      b.box(0.38, 0.24, 0.004, { y: 0.15, z: -0.14, rx: -0.2, color: '#a99bf0', finish: 'glow', tag: 'screen', r: 0 });
      b.box(0.34, 0.004, 0.14, { y: 0.022, z: 0.0, color: '#7d7790', r: 0 });
      b.shape(heartShape(0.06), 0.004, { y: 0.15, z: -0.16, rx: -0.2 + Math.PI, color: PAL.rose, bevel: 0 });
    },
  },
  penCup: {
    name: 'Pencil Cup',
    mat: 'ceramic',
    size: [0.14, 0.24, 0.14],
    mount: 'surface',
    colors: [PAL.mint, PAL.blush, PAL.butter],
    build(b, c) {
      b.cyl(0.055, 0.05, 0.12, { y: 0.06, color: c, finish: 'gloss', seg: 14 });
      const cols = [PAL.rose, PAL.sky, PAL.butter, PAL.lav];
      cols.forEach((col, i) => {
        const t = (i / 4) * Math.PI * 2;
        b.cyl(0.008, 0.008, 0.16, { x: Math.cos(t) * 0.025, y: 0.15, z: Math.sin(t) * 0.025, rz: Math.cos(t) * 0.15, rx: -Math.sin(t) * 0.15, color: col, seg: 6 });
      });
    },
  },
  easel: {
    name: 'Easel',
    mat: 'wood',
    size: [0.8, 1.65, 0.6],
    colors: [WOOD.oak, WOOD.birch],
    build(b, c) {
      for (const sx of [-1, 1]) b.box(0.05, 1.6, 0.05, { x: sx * 0.28, y: 0.8, rz: sx * 0.1, color: c, r: 0.01 });
      b.box(0.05, 1.5, 0.05, { y: 0.72, z: -0.25, rx: -0.3, color: c, r: 0.01 });
      b.box(0.7, 0.05, 0.08, { y: 0.62, z: 0.04, color: c, r: 0.01 });
      b.box(0.66, 0.52, 0.03, { y: 0.92, z: 0.03, rx: -0.08, color: '#fffaf0', r: 0.01 });
      for (let i = 0; i < 5; i++) b.sphere(0.05 + (i % 2) * 0.02, { x: -0.2 + i * 0.1, y: 0.92 + Math.sin(i) * 0.1, z: 0.05, sz: 0.2, color: [PAL.rose, PAL.butter, PAL.sky, PAL.mint, PAL.lav][i], seg: 8 });
    },
  },
  paintSet: {
    name: 'Paint Set',
    mat: 'paper',
    size: [0.3, 0.1, 0.22],
    mount: 'surface',
    colors: [PAL.cream],
    build(b) {
      const s = new THREE.Shape();
      s.absellipse(0, 0, 0.14, 0.1, 0, Math.PI * 2, false, 0);
      const hole = new THREE.Path();
      hole.absarc(0.07, -0.03, 0.025, 0, Math.PI * 2, true);
      s.holes.push(hole);
      b.shape(s, 0.015, { y: 0.01, rx: -Math.PI / 2, color: WOOD.birch, bevel: 0.005 });
      [PAL.rose, PAL.butter, PAL.sky, PAL.mint, PAL.lav].forEach((col, i) => {
        const t = (i / 5) * Math.PI * 1.4 + 1.6;
        b.sphere(0.022, { x: Math.cos(t) * 0.08, y: 0.025, z: -Math.sin(t) * 0.055, sy: 0.4, color: col, finish: 'gloss', seg: 8 });
      });
      b.cyl(0.006, 0.004, 0.22, { x: 0.02, y: 0.04, z: 0.02, rz: Math.PI / 2 - 0.1, ry: 0.5, color: WOOD.oak, seg: 6 });
    },
  },
  recordPlayer: {
    name: 'Record Player',
    mat: 'wood',
    size: [0.46, 0.2, 0.38],
    mount: 'surface',
    anim: 'spin',
    colors: [PAL.mint, PAL.blush, WOOD.walnut],
    build(b, c) {
      b.box(0.46, 0.1, 0.38, { y: 0.05, color: c, r: 0.02 });
      b.cyl(0.15, 0.15, 0.012, { x: -0.04, y: 0.106, color: '#241c30', finish: 'gloss', seg: 28, tag: 'spin' });
      b.cyl(0.05, 0.05, 0.004, { x: -0.04, y: 0.114, color: PAL.rose, seg: 14, tag: 'spin' });
      b.tube([v3(0.17, 0.12, -0.12), v3(0.16, 0.14, 0.02), v3(0.06, 0.13, 0.08)], 0.008, { color: PAL.silver, finish: 'metal' });
      b.cyl(0.025, 0.025, 0.03, { x: 0.17, y: 0.115, z: -0.12, color: PAL.silver, finish: 'metal', seg: 8 });
    },
  },
  speaker: {
    name: 'Speaker',
    mat: 'wood',
    size: [0.3, 0.42, 0.26],
    mount: 'surface',
    colors: [PAL.lilac, WOOD.walnut, PAL.blush],
    build(b, c) {
      b.box(0.3, 0.42, 0.26, { y: 0.21, color: c, r: 0.04 });
      b.cyl(0.09, 0.09, 0.02, { y: 0.15, z: 0.13, rx: Math.PI / 2, color: '#3a2f55', seg: 20 });
      b.cyl(0.05, 0.05, 0.02, { y: 0.32, z: 0.13, rx: Math.PI / 2, color: '#3a2f55', seg: 16 });
    },
  },

  /* ---------------- tableware & kitchen ---------------- */
  mug: {
    name: 'Mug',
    mat: 'ceramic',
    size: [0.14, 0.14, 0.12],
    mount: 'surface',
    colors: [PAL.blush, PAL.mint, PAL.butter, '#ffffff'],
    build(b, c) {
      b.cyl(0.048, 0.044, 0.11, { y: 0.055, color: c, finish: 'gloss', seg: 16 });
      b.cyl(0.041, 0.041, 0.005, { y: 0.1, color: '#8a5a3a', seg: 14 });
      b.torus(0.03, 0.01, { x: 0.055, y: 0.06, color: c, finish: 'gloss' });
      b.shape(heartShape(0.04), 0.004, { y: 0.06, z: 0.046, color: PAL.rose, bevel: 0 });
    },
  },
  teapot: {
    name: 'Teapot',
    mat: 'ceramic',
    size: [0.3, 0.24, 0.2],
    mount: 'surface',
    colors: [PAL.blush, '#ffffff', PAL.mint, PAL.lilac],
    build(b, c) {
      b.sphere(0.1, { y: 0.1, sy: 0.85, color: c, finish: 'gloss', seg: 18 });
      b.sphere(0.04, { y: 0.18, color: tint(c, -0.05), finish: 'gloss', seg: 10 });
      b.sphere(0.018, { y: 0.225, color: PAL.gold, finish: 'metal', seg: 6 });
      b.tube([v3(0.08, 0.06, 0), v3(0.14, 0.1, 0), v3(0.15, 0.15, 0)], 0.016, { color: c, finish: 'gloss' });
      b.torus(0.05, 0.012, { x: -0.1, y: 0.11, color: c, finish: 'gloss', arc: Math.PI * 1.4, rz: Math.PI * 0.8 });
      for (let i = 0; i < 4; i++) flower(b, Math.cos(i * 1.6) * 0.06, 0.08 + (i % 2) * 0.04, 0.085, 0.018, PAL.rose);
    },
  },
  teaSet: {
    name: 'Tea Set',
    mat: 'ceramic',
    size: [0.46, 0.22, 0.3],
    mount: 'surface',
    colors: [PAL.blush, '#ffffff', PAL.sage],
    build(b, c) {
      b.cyl(0.22, 0.22, 0.015, { y: 0.008, sz: 0.65, color: PAL.gold, finish: 'metal', seg: 28 });
      b.sphere(0.075, { x: -0.08, y: 0.08, sy: 0.85, color: c, finish: 'gloss', seg: 14 });
      b.tube([v3(-0.02, 0.06, 0), v3(0.03, 0.1, 0)], 0.012, { color: c, finish: 'gloss' });
      for (const x of [0.1, 0.17]) {
        b.cyl(0.04, 0.03, 0.05, { x, y: 0.04, z: 0.05 * (x > 0.12 ? -1 : 1), color: c, finish: 'gloss', seg: 12 });
      }
    },
  },
  plates: {
    name: 'Plates',
    mat: 'ceramic',
    size: [0.26, 0.1, 0.26],
    mount: 'surface',
    colors: ['#ffffff', PAL.blush, PAL.sky],
    build(b, c) {
      for (let i = 0; i < 4; i++) {
        b.cyl(0.12, 0.09, 0.018, { y: 0.01 + i * 0.022, color: c, finish: 'gloss', seg: 22 });
        b.torus(0.105, 0.006, { y: 0.02 + i * 0.022, rx: Math.PI / 2, color: PAL.gold, finish: 'metal' });
      }
    },
  },
  fruitBowl: {
    name: 'Fruit Bowl',
    mat: 'ceramic',
    size: [0.32, 0.2, 0.32],
    mount: 'surface',
    colors: ['#ffffff', PAL.mint, PAL.blush],
    build(b, c) {
      b.sphere(0.15, { y: 0.14, color: c, finish: 'gloss', theta: [Math.PI / 2, Math.PI / 2], seg: 18 });
      b.cyl(0.05, 0.06, 0.02, { y: 0.01, color: c, seg: 12 });
      const fr: [number, number, number, string][] = [
        [-0.05, 0.14, 0.02, '#ff6f7d'],
        [0.05, 0.14, -0.02, '#ffcf4a'],
        [0, 0.15, 0.06, '#8fd16a'],
        [0.02, 0.2, 0.0, '#ff9a5a'],
        [-0.06, 0.16, -0.06, '#d96aa8'],
      ];
      for (const [x, y, z, col] of fr) b.sphere(0.045, { x, y, z, color: col, finish: 'gloss', seg: 12 });
    },
  },
  breadBasket: {
    name: 'Bread Basket',
    mat: 'paper',
    size: [0.38, 0.26, 0.26],
    mount: 'surface',
    colors: ['#d9b48a'],
    build(b, c) {
      b.box(0.36, 0.12, 0.24, { y: 0.06, color: c, r: 0.04, finish: 'fabric' });
      b.box(0.37, 0.02, 0.25, { y: 0.12, color: tint(c, 0.08), r: 0.01, finish: 'fabric' });
      b.capsule(0.04, 0.3, { y: 0.17, rz: Math.PI / 2 - 0.25, color: '#e8a85e', finish: 'satin' });
      b.sphere(0.06, { x: 0.08, y: 0.15, z: 0.05, sy: 0.8, color: '#d98f4e', finish: 'satin', seg: 12 });
      b.sphere(0.05, { x: -0.1, y: 0.15, z: -0.05, sy: 0.8, color: '#e6b06e', finish: 'satin', seg: 12 });
    },
  },
  croissants: {
    name: 'Croissants',
    mat: 'paper',
    size: [0.36, 0.14, 0.26],
    mount: 'surface',
    colors: [PAL.blush, '#ffffff'],
    build(b, c) {
      b.box(0.36, 0.02, 0.26, { y: 0.01, color: c, r: 0.01, finish: 'gloss' });
      for (const [x, z, r] of [[-0.08, 0.04, 0.3], [0.08, -0.04, -0.4], [0.02, 0.07, 1.3]] as const)
        b.torus(0.05, 0.03, { x, y: 0.045, z, rx: Math.PI / 2, ry: r, arc: Math.PI * 1.1, color: '#e8a85e', finish: 'satin', seg: 12 });
    },
  },
  cakeStand: {
    name: 'Cake',
    mat: 'ceramic',
    size: [0.34, 0.42, 0.34],
    mount: 'surface',
    colors: [PAL.blush, PAL.lilac, PAL.mint, PAL.butter],
    build(b, c) {
      b.cyl(0.16, 0.16, 0.015, { y: 0.12, color: '#ffffff', finish: 'gloss', seg: 24 });
      b.cyl(0.03, 0.06, 0.12, { y: 0.06, color: '#ffffff', finish: 'gloss', seg: 12 });
      b.cyl(0.13, 0.13, 0.14, { y: 0.2, color: c, finish: 'satin', seg: 24 });
      b.cyl(0.135, 0.135, 0.03, { y: 0.28, color: '#fffaf0', finish: 'satin', seg: 24 });
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * Math.PI * 2;
        b.sphere(0.022, { x: Math.cos(t) * 0.11, y: 0.3, z: Math.sin(t) * 0.11, color: '#fffaf0', seg: 8 });
      }
      b.sphere(0.035, { y: 0.32, color: '#e8364f', finish: 'gloss', seg: 10 });
    },
  },
  cupcakes: {
    name: 'Cupcakes',
    mat: 'paper',
    size: [0.3, 0.16, 0.22],
    mount: 'surface',
    colors: [PAL.blush, PAL.mint, PAL.lilac],
    build(b, c) {
      const cols = [c, PAL.butter, tint(c, 0.1)];
      for (let i = 0; i < 3; i++) {
        const x = -0.09 + i * 0.09;
        const z = i === 1 ? -0.04 : 0.03;
        b.cyl(0.035, 0.028, 0.05, { x, y: 0.025, z, color: '#fffaf0', seg: 12 });
        b.cone(0.045, 0.08, { x, y: 0.085, z, color: cols[i], finish: 'satin', seg: 14 });
        b.sphere(0.012, { x, y: 0.13, z, color: '#e8364f', finish: 'gloss', seg: 6 });
      }
    },
  },
  macarons: {
    name: 'Macaron Tower',
    mat: 'paper',
    size: [0.26, 0.42, 0.26],
    mount: 'surface',
    colors: [PAL.blush, PAL.lilac, PAL.mint],
    build(b, c) {
      const cols = [c, PAL.butter, PAL.mint, PAL.lav, PAL.peach];
      for (let l = 0; l < 5; l++) {
        const r = 0.11 - l * 0.018;
        const n = Math.max(3, Math.round(r * 60));
        for (let i = 0; i < n; i++) {
          const t = (i / n) * Math.PI * 2 + l;
          b.cyl(0.026, 0.026, 0.03, { x: Math.cos(t) * r, y: 0.03 + l * 0.07, z: Math.sin(t) * r, rx: Math.PI / 2, ry: t, color: cols[(i + l) % 5], finish: 'satin', seg: 10 });
        }
      }
      b.sphere(0.03, { y: 0.39, color: c, seg: 10 });
    },
  },
  coffeeMachine: {
    name: 'Coffee Machine',
    mat: 'metal',
    size: [0.36, 0.42, 0.32],
    mount: 'surface',
    colors: [PAL.mint, PAL.blush, PAL.silver],
    build(b, c) {
      b.box(0.34, 0.08, 0.3, { y: 0.04, color: tint(c, -0.1), r: 0.02, finish: 'metal' });
      b.box(0.34, 0.12, 0.3, { y: 0.36, color: c, r: 0.04, finish: 'gloss' });
      b.box(0.14, 0.28, 0.3, { x: 0.1, y: 0.22, color: c, r: 0.03, finish: 'gloss' });
      b.cyl(0.03, 0.03, 0.05, { x: -0.05, y: 0.27, z: 0.05, color: PAL.silver, finish: 'metal', seg: 10 });
      b.cyl(0.035, 0.03, 0.06, { x: -0.05, y: 0.11, z: 0.05, color: '#ffffff', finish: 'gloss', seg: 12 });
      b.sphere(0.02, { x: 0.1, y: 0.36, z: 0.155, color: PAL.rose, finish: 'gloss', seg: 6 });
    },
  },
  kettle: {
    name: 'Kettle',
    mat: 'metal',
    size: [0.24, 0.26, 0.2],
    mount: 'surface',
    colors: [PAL.blush, PAL.mint, PAL.butter],
    build(b, c) {
      b.lathe([[0.001, 0], [0.09, 0], [0.1, 0.06], [0.085, 0.15], [0.04, 0.18], [0.001, 0.19]], { color: c, finish: 'gloss' });
      b.torus(0.07, 0.012, { y: 0.2, arc: Math.PI, color: '#3a2f55', finish: 'satin' });
      b.tube([v3(0.08, 0.05, 0), v3(0.13, 0.11, 0), v3(0.14, 0.15, 0)], 0.014, { color: c, finish: 'gloss' });
    },
  },
  toaster: {
    name: 'Toaster',
    mat: 'metal',
    size: [0.3, 0.22, 0.18],
    mount: 'surface',
    colors: [PAL.butter, PAL.mint, PAL.blush],
    build(b, c) {
      b.box(0.28, 0.18, 0.16, { y: 0.09, color: c, r: 0.06, finish: 'gloss' });
      for (const x of [-0.05, 0.05]) b.box(0.03, 0.02, 0.11, { x, y: 0.18, color: '#3a2f55', r: 0.005 });
      b.box(0.08, 0.06, 0.03, { x: -0.05, y: 0.2, color: '#e8a85e', r: 0.01 });
      b.box(0.02, 0.04, 0.03, { x: 0.15, y: 0.1, color: '#3a2f55', r: 0.005 });
    },
  },
  jars: {
    name: 'Jars',
    mat: 'glass',
    size: [0.34, 0.24, 0.14],
    mount: 'surface',
    colors: [PAL.blush, PAL.mint, PAL.butter],
    build(b, c) {
      const fills = [PAL.butter, '#e8a85e', c];
      for (let i = 0; i < 3; i++) {
        const x = -0.11 + i * 0.11;
        const h = 0.16 + (i % 2) * 0.05;
        b.cyl(0.045, 0.045, h, { x, y: h / 2, color: '#e8f6ff', finish: 'glass', seg: 14 });
        b.cyl(0.04, 0.04, h * 0.6, { x, y: h * 0.3, color: fills[i], finish: 'satin', seg: 12 });
        b.cyl(0.05, 0.05, 0.03, { x, y: h + 0.015, color: c, finish: 'gloss', seg: 14 });
      }
    },
  },
  cashRegister: {
    name: 'Cash Register',
    mat: 'metal',
    size: [0.42, 0.36, 0.4],
    mount: 'surface',
    colors: [PAL.mint, PAL.blush, PAL.gold],
    build(b, c) {
      b.box(0.42, 0.12, 0.4, { y: 0.06, color: c, r: 0.03, finish: 'gloss' });
      b.box(0.36, 0.12, 0.22, { y: 0.17, z: -0.06, rx: 0.35, color: tint(c, 0.05), r: 0.03, finish: 'gloss' });
      for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) b.box(0.05, 0.02, 0.04, { x: -0.11 + i * 0.075, y: 0.21 - r * 0.02, z: -0.06 + r * 0.05, rx: 0.35, color: '#fffaf0', r: 0.008 });
      b.box(0.22, 0.1, 0.06, { y: 0.31, z: -0.15, color: '#3a2f55', r: 0.02, finish: 'gloss' });
      b.box(0.18, 0.06, 0.005, { y: 0.31, z: -0.12, color: '#9fe0c9', finish: 'glow', tag: 'screen', r: 0 });
    },
  },
  iceCreams: {
    name: 'Ice Cream Cones',
    mat: 'paper',
    size: [0.3, 0.3, 0.18],
    mount: 'surface',
    colors: [PAL.blush, PAL.mint, PAL.lilac],
    build(b, c) {
      b.box(0.3, 0.06, 0.16, { y: 0.03, color: '#ffffff', r: 0.02, finish: 'gloss' });
      const cols = [c, PAL.butter, '#d9b48a'];
      for (let i = 0; i < 3; i++) {
        const x = -0.09 + i * 0.09;
        b.cone(0.035, 0.14, { x, y: 0.1, rx: Math.PI, color: '#e8b06e', finish: 'satin', seg: 10 });
        b.sphere(0.045, { x, y: 0.2, color: cols[i], finish: 'satin', seg: 12 });
        b.sphere(0.01, { x, y: 0.25, color: '#e8364f', finish: 'gloss', seg: 6 });
      }
    },
  },
  popcorn: {
    name: 'Popcorn',
    mat: 'paper',
    size: [0.2, 0.32, 0.2],
    mount: 'surface',
    colors: [PAL.berry, PAL.sky],
    build(b, c) {
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * Math.PI * 2;
        b.box(0.07, 0.22, 0.012, { x: Math.sin(t) * 0.075, y: 0.11, z: Math.cos(t) * 0.075, ry: t, rx: 0.08, color: i % 2 ? '#ffffff' : c, r: 0.003 });
      }
      for (let i = 0; i < 14; i++) b.sphere(0.03, { x: Math.cos(i * 2.4) * 0.05, y: 0.23 + (i % 4) * 0.02, z: Math.sin(i * 2.4) * 0.05, color: '#fff6d6', finish: 'satin', seg: 6 });
    },
  },

  /* ---------------- bath & beauty ---------------- */
  bottles: {
    name: 'Bath Bottles',
    mat: 'glass',
    size: [0.28, 0.26, 0.14],
    mount: 'surface',
    colors: [PAL.mint, PAL.blush, PAL.lilac],
    build(b, c) {
      b.cyl(0.045, 0.05, 0.18, { x: -0.07, y: 0.09, color: c, finish: 'gloss', seg: 14 });
      b.cyl(0.015, 0.015, 0.05, { x: -0.07, y: 0.2, color: PAL.gold, finish: 'metal', seg: 6 });
      b.box(0.08, 0.14, 0.06, { x: 0.05, y: 0.07, color: tint(c, 0.1), r: 0.02, finish: 'gloss' });
      b.sphere(0.03, { x: 0.05, y: 0.16, color: PAL.gold, finish: 'metal', seg: 8 });
    },
  },
  duck: {
    name: 'Rubber Duck',
    mat: 'soft',
    size: [0.18, 0.18, 0.2],
    mount: 'surface',
    colors: [PAL.butter, PAL.blush],
    build(b, c) {
      b.sphere(0.075, { y: 0.06, sz: 1.2, color: c, finish: 'gloss', seg: 14 });
      b.sphere(0.05, { y: 0.13, z: 0.04, color: c, finish: 'gloss', seg: 12 });
      b.sphere(0.022, { y: 0.12, z: 0.09, sx: 1.4, sy: 0.6, color: '#ff9a3d', finish: 'gloss', seg: 8 });
      for (const sx of [-1, 1]) b.sphere(0.008, { x: sx * 0.022, y: 0.145, z: 0.083, color: '#2a1f36', seg: 6 });
    },
  },
  toothCup: {
    name: 'Toothbrush Cup',
    mat: 'ceramic',
    size: [0.12, 0.24, 0.12],
    mount: 'surface',
    colors: [PAL.mint, PAL.blush],
    build(b, c) {
      b.cyl(0.045, 0.04, 0.1, { y: 0.05, color: c, finish: 'gloss', seg: 14 });
      for (const [col, t] of [[PAL.rose, 0.2], [PAL.sky, -0.2]] as const) {
        b.cyl(0.008, 0.008, 0.18, { y: 0.12, x: t * 0.08, rz: t, color: col, seg: 6 });
        b.box(0.016, 0.03, 0.012, { x: t * 0.08 - Math.sin(t) * 0.09, y: 0.21, rz: t, color: '#ffffff', r: 0.004 });
      }
    },
  },
  laundry: {
    name: 'Laundry Basket',
    mat: 'textile',
    size: [0.5, 0.56, 0.42],
    colors: ['#e9d7bd', PAL.blush, PAL.lilac],
    build(b, c) {
      b.cyl(0.24, 0.2, 0.45, { y: 0.225, sz: 0.85, color: c, finish: 'fabric', seg: 20 });
      b.torus(0.235, 0.02, { y: 0.45, rx: Math.PI / 2, sy: 0.85, color: tint(c, -0.1), finish: 'fabric' });
      puff(b, 0.3, 0.1, 0.24, { y: 0.48, rz: 0.2, color: PAL.mint });
      puff(b, 0.22, 0.08, 0.2, { x: 0.06, y: 0.52, z: 0.04, rz: -0.3, color: PAL.rose });
    },
  },
  perfume: {
    name: 'Perfume',
    mat: 'glass',
    size: [0.24, 0.2, 0.12],
    mount: 'surface',
    colors: [PAL.blush, PAL.lilac, PAL.butter],
    build(b, c) {
      b.shape(heartShape(0.13), 0.06, { x: -0.04, y: 0.07, color: c, finish: 'glass', bevel: 0.02 });
      b.cyl(0.015, 0.015, 0.03, { x: -0.04, y: 0.15, color: PAL.gold, finish: 'metal', seg: 6 });
      b.sphere(0.025, { x: -0.04, y: 0.18, color: PAL.gold, finish: 'metal', seg: 8 });
      b.cyl(0.03, 0.03, 0.12, { x: 0.07, y: 0.06, color: tint(c, -0.1), finish: 'gloss', seg: 12 });
      b.cyl(0.02, 0.02, 0.03, { x: 0.07, y: 0.135, color: PAL.gold, finish: 'metal', seg: 8 });
    },
  },
  jewelryBox: {
    name: 'Jewellery Box',
    mat: 'wood',
    size: [0.3, 0.2, 0.22],
    mount: 'surface',
    colors: [PAL.blush, PAL.lilac, PAL.mint],
    build(b, c) {
      b.box(0.28, 0.1, 0.2, { y: 0.05, color: c, r: 0.02, finish: 'satin' });
      b.box(0.28, 0.03, 0.2, { y: 0.16, z: -0.07, rx: -1.0, color: c, r: 0.015, finish: 'satin' });
      b.box(0.24, 0.02, 0.16, { y: 0.1, color: '#ffffff', r: 0.005, finish: 'fabric' });
      for (let i = 0; i < 6; i++) b.sphere(0.012, { x: -0.06 + (i % 3) * 0.05, y: 0.12, z: -0.02 + Math.floor(i / 3) * 0.05, color: '#ffffff', finish: 'gloss', seg: 6 });
      b.torus(0.03, 0.008, { x: 0.08, y: 0.115, z: 0.03, rx: Math.PI / 2, color: PAL.gold, finish: 'metal' });
    },
  },
  crownCushion: {
    name: 'Crown',
    mat: 'metal',
    size: [0.42, 0.36, 0.42],
    mount: 'surface',
    glow: true,
    colors: [PAL.bord, PAL.lav],
    build(b, c) {
      puff(b, 0.4, 0.12, 0.4, { y: 0.06, color: c });
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.sphere(0.025, { x: x * 0.18, y: 0.05, z: z * 0.18, color: PAL.gold, finish: 'metal', seg: 6 });
      b.cyl(0.11, 0.1, 0.08, { y: 0.16, color: PAL.gold, finish: 'metal', seg: 20, open: true });
      for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2;
        b.cone(0.03, 0.1, { x: Math.cos(t) * 0.1, y: 0.25, z: Math.sin(t) * 0.1, color: PAL.gold, finish: 'metal', seg: 6 });
        b.sphere(0.016, { x: Math.cos(t) * 0.1, y: 0.31, z: Math.sin(t) * 0.1, color: '#ffffff', finish: 'gloss', seg: 6 });
      }
      b.sphere(0.03, { y: 0.17, z: 0.1, color: '#f7a8c4', finish: 'glow', tag: 'glow', seg: 8 });
    },
  },
  shoes: {
    name: 'Heels',
    mat: 'textile',
    size: [0.3, 0.16, 0.24],
    mount: 'surface',
    colors: [PAL.rose, PAL.gold, PAL.lilac],
    build(b, c) {
      for (const sx of [-1, 1]) {
        b.box(0.07, 0.03, 0.2, { x: sx * 0.06, y: 0.08, z: 0, rx: 0.35, color: c, r: 0.02, finish: 'gloss' });
        b.cyl(0.008, 0.005, 0.12, { x: sx * 0.06, y: 0.06, z: -0.08, color: c, finish: 'gloss', seg: 6 });
        b.box(0.07, 0.015, 0.06, { x: sx * 0.06, y: 0.01, z: 0.08, color: c, r: 0.006, finish: 'gloss' });
        b.shape(heartShape(0.04), 0.008, { x: sx * 0.06, y: 0.07, z: 0.1, color: PAL.gold, finish: 'metal', bevel: 0 });
      }
    },
  },
  handbag: {
    name: 'Handbag',
    mat: 'textile',
    size: [0.32, 0.3, 0.14],
    mount: 'surface',
    colors: [PAL.rose, PAL.lilac, PAL.butter],
    build(b, c) {
      b.box(0.3, 0.18, 0.12, { y: 0.09, color: c, r: 0.04, finish: 'satin' });
      b.box(0.3, 0.06, 0.125, { y: 0.16, color: tint(c, -0.08), r: 0.02, finish: 'satin' });
      b.torus(0.09, 0.012, { y: 0.2, arc: Math.PI, color: PAL.gold, finish: 'metal' });
      b.box(0.04, 0.03, 0.01, { y: 0.14, z: 0.065, color: PAL.gold, finish: 'metal', r: 0.005 });
    },
  },
  dressForm: {
    name: 'Dress Form',
    mat: 'textile',
    size: [0.6, 1.65, 0.5],
    colors: [PAL.rose, PAL.lilac, PAL.butter, PAL.mint],
    build(b, c) {
      b.cyl(0.2, 0.22, 0.04, { y: 0.02, color: PAL.gold, finish: 'metal', seg: 18 });
      b.cyl(0.02, 0.02, 0.5, { y: 0.27, color: PAL.gold, finish: 'metal', seg: 6 });
      b.lathe([[0.3, 0.45], [0.24, 0.7], [0.12, 1.0], [0.14, 1.2], [0.16, 1.32], [0.12, 1.44], [0.001, 1.46]], { color: c, finish: 'fabric', seg: 28 });
      b.torus(0.125, 0.02, { y: 1.0, rx: Math.PI / 2, color: tint(c, -0.12), finish: 'fabric' });
      b.cyl(0.03, 0.03, 0.08, { y: 1.5, color: '#f4e6d6', seg: 8 });
      b.sphere(0.05, { y: 1.57, color: PAL.gold, finish: 'metal', seg: 10 });
      for (let i = 0; i < 5; i++) b.sphere(0.018, { x: Math.cos(i * 0.6 - 1.2) * 0.13, y: 1.3 - Math.abs(i - 2) * 0.03, z: Math.sin(i * 0.6 - 1.2) * 0.04 + 0.11, color: '#ffffff', finish: 'gloss', seg: 6 });
    },
  },
  giftBox: {
    name: 'Gift Box',
    mat: 'paper',
    size: [0.3, 0.3, 0.3],
    mount: 'surface',
    colors: [PAL.rose, PAL.lilac, PAL.mint, PAL.butter],
    build(b, c) {
      b.box(0.28, 0.22, 0.28, { y: 0.11, color: c, r: 0.02, finish: 'satin' });
      b.box(0.3, 0.05, 0.3, { y: 0.225, color: tint(c, 0.05), r: 0.015, finish: 'satin' });
      b.box(0.05, 0.27, 0.29, { y: 0.13, color: PAL.gold, r: 0.005, finish: 'metal' });
      b.box(0.29, 0.27, 0.05, { y: 0.13, color: PAL.gold, r: 0.005, finish: 'metal' });
      for (const sx of [-1, 1]) b.torus(0.04, 0.012, { x: sx * 0.04, y: 0.27, rz: sx * 0.6, color: PAL.gold, finish: 'metal' });
    },
  },

  /* ---------------- vacation & travel ---------------- */
  beachBall: {
    name: 'Beach Ball',
    mat: 'soft',
    size: [0.36, 0.36, 0.36],
    colors: [PAL.rose],
    build(b) {
      const cols = [PAL.rose, '#ffffff', PAL.sky, PAL.butter, '#ffffff', PAL.mint];
      for (let i = 0; i < 6; i++) b.add(new THREE.SphereGeometry(0.18, 6, 12, (i / 6) * Math.PI * 2, Math.PI / 3), { y: 0.18, color: cols[i], finish: 'gloss' });
    },
  },
  shells: {
    name: 'Seashells',
    mat: 'ceramic',
    size: [0.3, 0.1, 0.22],
    mount: 'surface',
    colors: [PAL.blush, PAL.peach],
    build(b, c) {
      for (let i = 0; i < 7; i++) {
        const t = -0.6 + i * 0.2;
        b.capsule(0.018, 0.09, { x: Math.sin(t) * 0.04 - 0.05, y: 0.03, z: -Math.cos(t) * 0.04 + 0.04, rx: Math.PI / 2, rz: t, sy: 0.9, color: i % 2 ? c : tint(c, 0.08), finish: 'gloss' });
      }
      b.shape(starShape(0.07, 0.03, 5), 0.02, { x: 0.08, y: 0.012, rx: -Math.PI / 2, color: '#ff9a5a', finish: 'satin', bevel: 0.006 });
    },
  },
  surfboard: {
    name: 'Surfboard',
    mat: 'wood',
    size: [0.5, 1.9, 0.3],
    colors: [PAL.sky, PAL.rose, PAL.mint],
    build(b, c) {
      b.capsule(0.22, 1.4, { y: 0.92, z: -0.02, rx: -0.12, sz: 0.18, color: '#ffffff', finish: 'gloss' });
      b.capsule(0.2, 1.36, { y: 0.92, z: 0.0, rx: -0.12, sz: 0.19, color: c, finish: 'gloss' });
      b.box(0.04, 1.6, 0.05, { y: 0.92, z: 0.025, rx: -0.12, color: '#ffffff', r: 0.01 });
    },
  },
  suitcase: {
    name: 'Suitcase',
    mat: 'textile',
    size: [0.55, 0.75, 0.3],
    colors: [PAL.rose, PAL.mint, PAL.butter, PAL.lilac],
    build(b, c) {
      b.box(0.52, 0.62, 0.28, { y: 0.35, color: c, r: 0.05, finish: 'gloss' });
      for (let i = 0; i < 4; i++) b.box(0.012, 0.56, 0.29, { x: -0.18 + i * 0.12, y: 0.35, color: tint(c, -0.08), r: 0.004 });
      b.torus(0.07, 0.015, { y: 0.69, arc: Math.PI, color: '#3a2f55', finish: 'satin' });
      for (const sx of [-1, 1]) b.cyl(0.025, 0.025, 0.03, { x: sx * 0.2, y: 0.025, z: 0.1, rz: Math.PI / 2, color: '#3a2f55', seg: 10 });
      b.shape(heartShape(0.08), 0.01, { x: 0.12, y: 0.5, z: 0.145, color: '#ffffff', bevel: 0 });
    },
  },
  lowTable: {
    name: 'Low Table',
    mat: 'wood',
    size: [1.0, 0.35, 0.7],
    surfaces: [0.35],
    colors: [WOOD.walnut, WOOD.oak, '#3d2a2a'],
    build(b, c) {
      b.box(1.0, 0.06, 0.7, { y: 0.32, color: c, r: 0.02, finish: 'gloss' });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.07, 0.29, 0.07, { x: sx * 0.42, y: 0.145, z: sz * 0.28, color: tint(c, -0.05), r: 0.01 });
    },
  },
  paperLantern: {
    name: 'Paper Lantern',
    mat: 'paper',
    size: [0.32, 0.6, 0.32],
    glow: true,
    light: '#ffd0a0',
    colors: ['#fff3e0', PAL.blush, '#ff9a8a'],
    build(b, c) {
      b.cyl(0.04, 0.05, 0.04, { y: 0.02, color: WOOD.dark, seg: 10 });
      b.cyl(0.012, 0.012, 0.16, { y: 0.1, color: WOOD.dark, seg: 6 });
      b.sphere(0.15, { y: 0.36, sy: 1.25, color: c, finish: 'glow', tag: 'glow', seg: 16 });
      for (let i = 0; i < 4; i++) b.torus(0.15 * Math.sin(((i + 1) / 5) * Math.PI), 0.004, { y: 0.36 - 0.19 + ((i + 1) / 5) * 0.38, rx: Math.PI / 2, color: tint(c, -0.2) });
    },
  },
  treasureChest: {
    name: 'Treasure Chest',
    mat: 'wood',
    size: [0.75, 0.6, 0.5],
    glow: true,
    light: '#ffd27a',
    colors: [WOOD.walnut, WOOD.oak],
    build(b, c) {
      b.box(0.72, 0.36, 0.46, { y: 0.18, color: c, r: 0.03 });
      b.box(0.72, 0.18, 0.46, { y: 0.48, z: -0.14, rx: -0.6, color: c, r: 0.05 });
      for (const x of [-0.25, 0.25]) b.box(0.05, 0.38, 0.48, { x, y: 0.19, color: PAL.gold, finish: 'metal', r: 0.01 });
      for (let i = 0; i < 8; i++) b.cyl(0.035, 0.035, 0.012, { x: -0.2 + (i % 4) * 0.13, y: 0.37 + (i > 3 ? 0.02 : 0), z: -0.05 + (i % 3) * 0.06, rx: 0.3 * (i % 2), color: PAL.gold, finish: 'metal', seg: 12 });
      b.sphere(0.05, { x: 0.08, y: 0.41, z: 0.05, color: '#ff8fb4', finish: 'glow', tag: 'glow', seg: 10 });
      b.sphere(0.04, { x: -0.12, y: 0.4, z: 0.1, color: '#9fd3ff', finish: 'glow', tag: 'glow', seg: 10 });
      b.box(0.08, 0.1, 0.02, { y: 0.3, z: 0.235, color: PAL.gold, finish: 'metal', r: 0.01 });
    },
  },
  potions: {
    name: 'Potions',
    mat: 'glass',
    size: [0.32, 0.3, 0.16],
    mount: 'surface',
    glow: true,
    light: '#d9a8ff',
    colors: [PAL.lilac, PAL.mint, PAL.rose],
    build(b, c) {
      const cols = [c, PAL.mint, PAL.rose];
      [[-0.09, 0.08], [0.0, 0.1], [0.09, 0.07]].forEach(([x, r], i) => {
        b.sphere(r * 0.75, { x, y: r * 0.75, color: cols[i], finish: 'glow', tag: 'glow', seg: 14 });
        b.cyl(0.018, 0.022, 0.08, { x, y: r * 1.5 + 0.03, color: '#e8f6ff', finish: 'glass', seg: 8 });
        b.cyl(0.02, 0.02, 0.025, { x, y: r * 1.5 + 0.08, color: WOOD.oak, seg: 8 });
      });
    },
  },
  telescope: {
    name: 'Telescope',
    mat: 'metal',
    size: [0.7, 1.45, 0.9],
    colors: [PAL.gold, '#4b3a8c'],
    build(b, c, a) {
      for (let i = 0; i < 3; i++) {
        const t = (i / 3) * Math.PI * 2;
        b.cyl(0.02, 0.02, 0.95, { x: Math.cos(t) * 0.18, y: 0.45, z: Math.sin(t) * 0.18, rz: Math.cos(t) * 0.38, rx: -Math.sin(t) * 0.38, color: WOOD.walnut, seg: 8 });
      }
      b.sphere(0.06, { y: 0.92, color: c, finish: 'metal', seg: 10 });
      b.cyl(0.07, 0.1, 0.95, { y: 1.12, z: 0.1, rx: 1.0, color: a === c ? '#4b3a8c' : a, finish: 'gloss', seg: 18 });
      b.cyl(0.11, 0.11, 0.08, { y: 1.33, z: 0.43, rx: 1.0, color: c, finish: 'metal', seg: 18 });
      b.cyl(0.05, 0.05, 0.16, { y: 0.9, z: -0.25, rx: 1.0, color: c, finish: 'metal', seg: 12 });
      for (let i = 0; i < 3; i++) b.shape(starShape(0.035, 0.015, 5), 0.01, { y: 1.05 + i * 0.1, z: 0.0 + i * 0.07, rx: 1.0 - Math.PI / 2, color: PAL.butter, bevel: 0 });
    },
  },
  harp: {
    name: 'Harp',
    mat: 'metal',
    size: [0.6, 1.35, 0.4],
    colors: [PAL.gold],
    build(b, c) {
      b.tube([v3(-0.2, 0.05, 0), v3(-0.25, 0.7, 0), v3(-0.15, 1.25, 0), v3(0.1, 1.2, 0), v3(0.25, 0.95, 0)], 0.04, { color: c, finish: 'metal' });
      b.tube([v3(-0.2, 0.05, 0), v3(0.05, 0.4, 0), v3(0.25, 0.95, 0)], 0.035, { color: c, finish: 'metal' });
      for (let i = 0; i < 7; i++) {
        const x = -0.15 + i * 0.055;
        const top = 1.18 - Math.max(0, i - 2) * 0.05;
        const bot = 0.12 + i * 0.07;
        b.cyl(0.004, 0.004, top - bot, { x, y: (top + bot) / 2, color: '#fff6e0', seg: 4 });
      }
      b.cyl(0.14, 0.16, 0.05, { y: 0.025, color: c, finish: 'metal', seg: 14 });
    },
  },
  projector: {
    name: 'Projector',
    mat: 'metal',
    size: [0.42, 0.32, 0.4],
    mount: 'surface',
    glow: true,
    colors: ['#3a2f55', PAL.silver],
    build(b, c) {
      b.box(0.36, 0.18, 0.32, { y: 0.11, color: c, r: 0.03, finish: 'satin' });
      b.cyl(0.07, 0.08, 0.08, { y: 0.12, z: 0.18, rx: Math.PI / 2, color: '#1f1a2c', finish: 'gloss', seg: 16 });
      b.cyl(0.05, 0.05, 0.01, { y: 0.12, z: 0.225, rx: Math.PI / 2, color: '#fff3c8', finish: 'glow', tag: 'glow', seg: 14 });
      for (const x of [-0.1, 0.1]) b.cyl(0.08, 0.08, 0.02, { x, y: 0.28, z: -0.02, rz: Math.PI / 2, color: '#1f1a2c', seg: 16, tag: 'spin' });
    },
  },
  eiffel: {
    name: 'Little Eiffel Tower',
    mat: 'metal',
    size: [0.26, 0.7, 0.26],
    mount: 'surface',
    colors: [PAL.gold, '#8a7aa8'],
    build(b, c) {
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) b.tube([v3(sx * 0.11, 0, sz * 0.11), v3(sx * 0.06, 0.2, sz * 0.06), v3(sx * 0.025, 0.45, sz * 0.025), v3(0, 0.64, 0)], 0.008, { color: c, finish: 'metal' });
      b.box(0.17, 0.02, 0.17, { y: 0.2, color: c, finish: 'metal', r: 0.005 });
      b.box(0.08, 0.02, 0.08, { y: 0.43, color: c, finish: 'metal', r: 0.004 });
      b.cyl(0.004, 0.004, 0.08, { y: 0.68, color: c, finish: 'metal', seg: 4 });
      b.box(0.28, 0.025, 0.28, { y: 0.0125, color: WOOD.walnut, r: 0.008 });
    },
  },
  filmReels: {
    name: 'Film Reels',
    mat: 'metal',
    size: [0.3, 0.3, 0.2],
    mount: 'surface',
    colors: [PAL.silver, PAL.gold],
    build(b, c) {
      for (const [x, y, z] of [[-0.05, 0.13, 0], [0.07, 0.1, 0.04]] as const) {
        b.cyl(0.1, 0.1, 0.03, { x, y, z, rx: Math.PI / 2, color: c, finish: 'metal', seg: 22 });
        for (let i = 0; i < 5; i++) {
          const t = (i / 5) * Math.PI * 2;
          b.cyl(0.022, 0.022, 0.035, { x: x + Math.cos(t) * 0.055, y: y + Math.sin(t) * 0.055, z, rx: Math.PI / 2, color: '#3a2f55', seg: 10 });
        }
      }
    },
  },
};
