/** Furniture: beds, seating, tables, storage, kitchen and bathroom pieces. */
import * as THREE from 'three';
import type { ItemDef } from '../itemTypes';
import { PAL, WOOD, legs, puff, splayLegs, tint, v3 } from './kit';
import { heartShape } from '../../../three/builder';

export const FURNITURE: Record<string, ItemDef> = {
  bed: {
    name: 'Bed',
    mat: 'textile',
    size: [1.5, 1.05, 2.15],
    surfaces: [0.57],
    colors: [PAL.pink, PAL.lav, PAL.mint, PAL.butter, PAL.sky],
    build(b, c, a) {
      const wood = WOOD.birch;
      b.box(1.5, 0.26, 2.08, { y: 0.25, color: wood, r: 0.06 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(0.05, 0.04, 0.12, { x: sx * 0.66, y: 0.06, z: sz * 0.94, color: tint(wood, -0.12), seg: 10 });
      b.box(1.4, 0.2, 1.98, { y: 0.47, color: '#fffaf3', r: 0.08, finish: 'fabric' });
      b.box(1.47, 0.13, 1.36, { y: 0.6, z: 0.33, color: c, r: 0.06, finish: 'fabric' });
      b.box(1.5, 0.1, 0.32, { y: 0.64, z: -0.22, color: tint(c, 0.08), r: 0.05, finish: 'fabric' });
      b.box(1.49, 0.32, 0.05, { y: 0.42, z: 1.0, color: c, r: 0.02, finish: 'fabric' });
      b.box(1.58, 1.0, 0.12, { y: 0.52, z: -1.03, color: wood, r: 0.06 });
      puff(b, 1.32, 0.56, 0.1, { y: 0.74, z: -0.96, color: a });
      for (let i = -2; i <= 2; i++) b.sphere(0.025, { x: i * 0.26, y: 0.78, z: -0.9, color: tint(a, -0.15), seg: 6 });
    },
  },
  bigBed: {
    name: 'Grand Bed',
    mat: 'textile',
    size: [2.2, 1.6, 2.3],
    surfaces: [0.6],
    colors: [PAL.blush, PAL.lilac, PAL.cream, PAL.mint],
    build(b, c, a) {
      const frame = WOOD.white;
      b.box(2.2, 0.3, 2.2, { y: 0.25, color: frame, r: 0.07 });
      b.box(2.08, 0.22, 2.08, { y: 0.5, color: '#fffaf3', r: 0.09, finish: 'fabric' });
      b.box(2.18, 0.14, 1.42, { y: 0.64, z: 0.38, color: c, r: 0.07, finish: 'fabric' });
      b.box(2.2, 0.36, 0.05, { y: 0.47, z: 1.1, color: c, r: 0.02, finish: 'fabric' });
      b.box(2.26, 0.12, 0.4, { y: 0.69, z: -0.1, color: tint(c, -0.06), r: 0.05, finish: 'fabric' });
      // tufted arched headboard
      const s = new THREE.Shape();
      s.moveTo(-1.1, 0);
      s.lineTo(-1.1, 1.0);
      s.quadraticCurveTo(-1.1, 1.55, 0, 1.55);
      s.quadraticCurveTo(1.1, 1.55, 1.1, 1.0);
      s.lineTo(1.1, 0);
      s.closePath();
      b.shape(s, 0.16, { z: -1.12, y: 0.05, color: a, finish: 'fabric', bevel: 0.05 });
      for (let r = 0; r < 3; r++) for (let i = -3; i <= 3; i++) b.sphere(0.03, { x: i * 0.26, y: 0.75 + r * 0.24, z: -1.02, color: PAL.gold, finish: 'metal', seg: 6 });
      b.torus(1.1, 0.035, { arc: Math.PI, y: 1.05, z: -1.04, color: PAL.gold, finish: 'metal', sz: 0.9, sy: 0.5 });
    },
  },
  nightstand: {
    name: 'Nightstand',
    mat: 'wood',
    size: [0.6, 0.62, 0.5],
    surfaces: [0.62],
    colors: [WOOD.white, WOOD.oak, PAL.blush, PAL.mint],
    build(b, c) {
      b.box(0.6, 0.5, 0.48, { y: 0.37, color: c, r: 0.05 });
      b.box(0.62, 0.05, 0.5, { y: 0.6, color: tint(c, 0.05), r: 0.02 });
      b.box(0.5, 0.18, 0.02, { y: 0.44, z: 0.24, color: tint(c, -0.06), r: 0.01 });
      b.sphere(0.03, { y: 0.44, z: 0.27, color: PAL.gold, finish: 'metal', seg: 8 });
      splayLegs(b, 0.6, 0.48, 0.14, tint(c, -0.15), 0.08);
    },
  },
  dresser: {
    name: 'Dresser',
    mat: 'wood',
    size: [1.3, 0.95, 0.55],
    surfaces: [0.95],
    colors: [WOOD.white, WOOD.honey, PAL.blush, PAL.lilac],
    build(b, c) {
      b.box(1.3, 0.8, 0.52, { y: 0.52, color: c, r: 0.05 });
      b.box(1.34, 0.05, 0.55, { y: 0.93, color: tint(c, 0.04), r: 0.02 });
      for (let r = 0; r < 3; r++)
        for (const sx of [-1, 1]) {
          b.box(0.58, 0.22, 0.02, { x: sx * 0.31, y: 0.25 + r * 0.26, z: 0.26, color: tint(c, -0.05), r: 0.015 });
          b.sphere(0.025, { x: sx * 0.31, y: 0.25 + r * 0.26, z: 0.285, color: PAL.gold, finish: 'metal', seg: 8 });
        }
      splayLegs(b, 1.3, 0.52, 0.12, tint(c, -0.2), 0.1);
    },
  },
  wardrobe: {
    name: 'Wardrobe',
    mat: 'wood',
    size: [1.3, 2.25, 0.66],
    colors: [WOOD.white, WOOD.birch, PAL.lilac, PAL.blush],
    build(b, c) {
      b.box(1.3, 2.05, 0.64, { y: 1.12, color: c, r: 0.06 });
      b.box(1.36, 0.08, 0.68, { y: 2.19, color: tint(c, 0.04), r: 0.03 });
      for (const sx of [-1, 1]) {
        b.box(0.6, 1.86, 0.02, { x: sx * 0.32, y: 1.12, z: 0.32, color: tint(c, -0.04), r: 0.02 });
        b.box(0.44, 1.5, 0.015, { x: sx * 0.32, y: 1.14, z: 0.335, color: tint(c, 0.05), r: 0.02 });
        b.cyl(0.012, 0.012, 0.22, { x: sx * 0.06, y: 1.15, z: 0.36, color: PAL.gold, finish: 'metal', seg: 6 });
      }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(0.045, 0.035, 0.1, { x: sx * 0.56, y: 0.05, z: sz * 0.26, color: tint(c, -0.2), seg: 8 });
    },
  },
  bookcase: {
    name: 'Bookcase',
    mat: 'wood',
    size: [1.1, 2.05, 0.42],
    // four inner shelves + the top
    surfaces: [0.1, 0.58, 1.06, 1.54, 2.025],
    colors: [WOOD.white, WOOD.oak, WOOD.walnut, PAL.mint],
    build(b, c) {
      const back = tint(c, -0.08);
      b.box(1.1, 2.0, 0.04, { y: 1.0, z: -0.19, color: back, r: 0.01 });
      for (const sx of [-1, 1]) b.box(0.05, 2.04, 0.42, { x: sx * 0.525, y: 1.02, color: c, r: 0.015 });
      for (const y of [0.07, 0.55, 1.03, 1.51, 2.0]) b.box(1.04, 0.05, 0.4, { y, color: c, r: 0.012 });
    },
  },
  wallShelf: {
    name: 'Wall Shelf',
    mat: 'wood',
    size: [1.0, 0.1, 0.3],
    mount: 'wall',
    surfaces: [0.06],
    colors: [WOOD.white, WOOD.oak, PAL.blush, PAL.mint],
    build(b, c) {
      b.box(1.0, 0.05, 0.28, { y: 0.035, color: c, r: 0.015 });
      for (const sx of [-1, 1]) b.box(0.03, 0.16, 0.22, { x: sx * 0.38, y: -0.06, z: -0.02, color: PAL.gold, finish: 'metal', r: 0.008 });
    },
  },
  sofa: {
    name: 'Sofa',
    mat: 'textile',
    size: [2.0, 0.9, 0.9],
    surfaces: [0.5],
    colors: [PAL.pink, PAL.lav, PAL.sage, PAL.peach, PAL.sky],
    build(b, c) {
      const d = tint(c, -0.08);
      puff(b, 2.0, 0.34, 0.86, { y: 0.3, color: d });
      for (const sx of [-1, 1]) puff(b, 0.92, 0.2, 0.66, { x: sx * 0.47, y: 0.53, z: 0.08, color: c });
      puff(b, 1.96, 0.62, 0.24, { y: 0.66, z: -0.32, color: c });
      for (const sx of [-1, 1]) puff(b, 0.22, 0.52, 0.86, { x: sx * 0.92, y: 0.5, color: d });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(0.035, 0.025, 0.12, { x: sx * 0.86, y: 0.06, z: sz * 0.32, color: WOOD.walnut, seg: 8 });
    },
  },
  cloudSofa: {
    name: 'Cloud Sofa',
    mat: 'soft',
    size: [2.0, 0.95, 1.0],
    surfaces: [0.6],
    colors: ['#ffffff', PAL.lilac, PAL.blush],
    build(b, c) {
      const t = tint(c, -0.05);
      puff(b, 1.9, 0.4, 0.9, { y: 0.24, color: t });
      for (let i = 0; i < 5; i++) b.sphere(0.34, { x: -0.8 + i * 0.4, y: 0.72, z: -0.3, color: c, sz: 0.7, finish: 'fabric', seg: 14 });
      for (const sx of [-1, 1]) b.sphere(0.32, { x: sx * 0.85, y: 0.5, z: 0.05, color: c, finish: 'fabric', seg: 14 });
      for (let i = 0; i < 3; i++) b.sphere(0.3, { x: -0.5 + i * 0.5, y: 0.45, z: 0.12, sy: 0.55, color: tint(c, 0.03), finish: 'fabric', seg: 14 });
    },
  },
  armchair: {
    name: 'Armchair',
    mat: 'textile',
    size: [0.95, 0.95, 0.9],
    colors: [PAL.rose, PAL.lav, PAL.mint, PAL.butter, PAL.peach],
    build(b, c) {
      const d = tint(c, -0.08);
      puff(b, 0.9, 0.3, 0.84, { y: 0.3, color: d });
      puff(b, 0.66, 0.18, 0.62, { y: 0.52, z: 0.08, color: c });
      const s = new THREE.Shape();
      s.moveTo(-0.45, 0);
      s.lineTo(-0.45, 0.45);
      s.quadraticCurveTo(-0.45, 0.68, 0, 0.68);
      s.quadraticCurveTo(0.45, 0.68, 0.45, 0.45);
      s.lineTo(0.45, 0);
      s.closePath();
      b.shape(s, 0.2, { y: 0.28, z: -0.32, color: c, finish: 'fabric', bevel: 0.07 });
      for (const sx of [-1, 1]) puff(b, 0.18, 0.4, 0.8, { x: sx * 0.42, y: 0.5, color: d });
      splayLegs(b, 0.86, 0.8, 0.15, WOOD.walnut, 0.1);
    },
  },
  chair: {
    name: 'Chair',
    mat: 'wood',
    size: [0.5, 0.95, 0.5],
    colors: [WOOD.white, WOOD.oak, PAL.mint, PAL.blush],
    build(b, c, a) {
      b.box(0.48, 0.05, 0.46, { y: 0.47, color: c, r: 0.02 });
      puff(b, 0.42, 0.06, 0.4, { y: 0.52, color: a });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(0.022, 0.018, 0.46, { x: sx * 0.2, y: 0.23, z: sz * 0.19, color: c, seg: 8 });
      for (const sx of [-1, 1]) b.cyl(0.022, 0.022, 0.48, { x: sx * 0.2, y: 0.72, z: -0.21, color: c, seg: 8 });
      b.box(0.44, 0.16, 0.03, { y: 0.86, z: -0.21, color: c, r: 0.015 });
      b.box(0.4, 0.04, 0.025, { y: 0.66, z: -0.21, color: c, r: 0.01 });
    },
  },
  stool: {
    name: 'Stool',
    mat: 'wood',
    size: [0.42, 0.65, 0.42],
    colors: [WOOD.oak, WOOD.white, PAL.rose, PAL.mint],
    build(b, c, a) {
      b.cyl(0.2, 0.2, 0.06, { y: 0.62, color: c, seg: 18 });
      puff(b, 0.34, 0.06, 0.34, { y: 0.66, color: a });
      for (let i = 0; i < 3; i++) {
        const t = (i / 3) * Math.PI * 2;
        b.cyl(0.02, 0.022, 0.62, { x: Math.cos(t) * 0.13, y: 0.31, z: Math.sin(t) * 0.13, rz: Math.cos(t) * 0.12, rx: -Math.sin(t) * 0.12, color: tint(c, -0.1), seg: 8 });
      }
      b.torus(0.12, 0.012, { y: 0.24, rx: Math.PI / 2, color: PAL.gold, finish: 'metal' });
    },
  },
  pouf: {
    name: 'Pouf',
    mat: 'textile',
    size: [0.55, 0.42, 0.55],
    colors: [PAL.blush, PAL.lav, PAL.mint, PAL.butter],
    build(b, c) {
      b.cyl(0.27, 0.25, 0.36, { y: 0.2, color: c, finish: 'fabric', seg: 24 });
      b.sphere(0.27, { y: 0.38, sy: 0.25, color: tint(c, 0.04), finish: 'fabric', seg: 20 });
      b.sphere(0.03, { y: 0.45, color: tint(c, -0.15), seg: 8 });
      b.torus(0.255, 0.02, { y: 0.03, rx: Math.PI / 2, color: tint(c, -0.1), finish: 'fabric' });
    },
  },
  coffeeTable: {
    name: 'Coffee Table',
    mat: 'wood',
    size: [1.1, 0.42, 0.65],
    surfaces: [0.42],
    colors: [WOOD.oak, WOOD.white, WOOD.walnut, PAL.blush],
    build(b, c) {
      b.box(1.1, 0.06, 0.65, { y: 0.39, color: c, r: 0.03 });
      b.box(0.96, 0.03, 0.52, { y: 0.16, color: tint(c, -0.05), r: 0.01 });
      splayLegs(b, 1.04, 0.6, 0.37, tint(c, -0.15), 0.1);
    },
  },
  roundTable: {
    name: 'Round Table',
    mat: 'wood',
    size: [0.8, 0.75, 0.8],
    surfaces: [0.75],
    colors: [WOOD.white, WOOD.oak, PAL.mint, PAL.blush],
    build(b, c) {
      b.cyl(0.4, 0.4, 0.05, { y: 0.725, color: c, seg: 28 });
      b.cyl(0.05, 0.05, 0.66, { y: 0.38, color: tint(c, -0.1), seg: 10 });
      b.cyl(0.22, 0.26, 0.05, { y: 0.03, color: tint(c, -0.12), seg: 20 });
    },
  },
  sideTable: {
    name: 'Side Table',
    mat: 'wood',
    size: [0.5, 0.55, 0.5],
    surfaces: [0.55],
    colors: [WOOD.white, WOOD.honey, PAL.gold, PAL.mint],
    build(b, c) {
      b.cyl(0.25, 0.25, 0.04, { y: 0.53, color: c, seg: 24 });
      b.cyl(0.03, 0.03, 0.5, { y: 0.27, color: PAL.gold, finish: 'metal', seg: 8 });
      b.cyl(0.16, 0.18, 0.03, { y: 0.015, color: PAL.gold, finish: 'metal', seg: 18 });
    },
  },
  diningTable: {
    name: 'Dining Table',
    mat: 'wood',
    size: [1.5, 0.76, 0.95],
    surfaces: [0.76],
    colors: [WOOD.oak, WOOD.white, WOOD.walnut],
    build(b, c) {
      b.box(1.5, 0.06, 0.95, { y: 0.73, color: c, r: 0.03 });
      b.box(1.36, 0.08, 0.82, { y: 0.66, color: tint(c, -0.06), r: 0.01 });
      legs(b, 1.4, 0.86, 0.66, 0.035, tint(c, -0.1), 0.06);
    },
  },
  desk: {
    name: 'Desk',
    mat: 'wood',
    size: [1.4, 0.78, 0.65],
    surfaces: [0.78],
    colors: [WOOD.white, WOOD.birch, PAL.blush, PAL.mint],
    build(b, c) {
      b.box(1.4, 0.05, 0.65, { y: 0.755, color: c, r: 0.02 });
      b.box(0.42, 0.55, 0.6, { x: 0.47, y: 0.45, color: c, r: 0.03 });
      for (let i = 0; i < 3; i++) {
        b.box(0.38, 0.15, 0.02, { x: 0.47, y: 0.27 + i * 0.17, z: 0.3, color: tint(c, -0.05), r: 0.01 });
        b.sphere(0.022, { x: 0.47, y: 0.27 + i * 0.17, z: 0.32, color: PAL.gold, finish: 'metal', seg: 8 });
      }
      for (const sz of [-1, 1]) b.cyl(0.025, 0.02, 0.73, { x: -0.64, y: 0.365, z: sz * 0.27, color: tint(c, -0.15), seg: 8 });
    },
  },
  vanity: {
    name: 'Vanity',
    mat: 'wood',
    size: [1.2, 1.75, 0.5],
    surfaces: [0.8],
    colors: [WOOD.white, PAL.blush, PAL.lilac],
    build(b, c) {
      b.box(1.2, 0.06, 0.5, { y: 0.78, color: c, r: 0.02 });
      for (const sx of [-1, 1]) b.box(0.34, 0.5, 0.46, { x: sx * 0.42, y: 0.5, color: c, r: 0.03 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(0.025, 0.02, 0.25, { x: sx * 0.52, y: 0.125, z: sz * 0.18, color: PAL.gold, finish: 'metal', seg: 8 });
      b.box(0.36, 0.1, 0.02, { y: 0.7, z: 0.24, color: tint(c, -0.05), r: 0.01 });
      // oval mirror with gold frame and bulbs
      b.torus(0.36, 0.035, { y: 1.3, z: -0.18, sy: 1.25, color: PAL.gold, finish: 'metal', seg: 36 });
      b.cyl(0.36, 0.36, 0.02, { y: 1.3, z: -0.2, rx: Math.PI / 2, sz: 1.25, color: '#dfe9ff', finish: 'gloss', seg: 36 });
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * Math.PI * 2;
        b.sphere(0.035, { x: Math.cos(t) * 0.42, y: 1.3 + Math.sin(t) * 0.52, z: -0.14, color: '#fff3d6', finish: 'glow', tag: 'glow', seg: 8 });
      }
    },
  },
  counter: {
    name: 'Counter',
    mat: 'wood',
    size: [1.0, 0.92, 0.62],
    surfaces: [0.92],
    colors: [PAL.mint, PAL.blush, WOOD.white, PAL.sky, PAL.butter],
    build(b, c) {
      b.box(1.0, 0.82, 0.58, { y: 0.45, z: -0.01, color: c, r: 0.03 });
      b.box(1.02, 0.06, 0.62, { y: 0.89, color: '#f5f1ec', r: 0.02, finish: 'gloss' });
      for (const sx of [-1, 1]) {
        b.box(0.46, 0.66, 0.02, { x: sx * 0.24, y: 0.45, z: 0.28, color: tint(c, 0.04), r: 0.015 });
        b.cyl(0.01, 0.01, 0.14, { x: sx * 0.06, y: 0.62, z: 0.3, color: PAL.gold, finish: 'metal', seg: 6 });
      }
      b.box(1.0, 0.06, 0.54, { y: 0.03, z: -0.03, color: tint(c, -0.2), r: 0.01 });
    },
  },
  sinkCounter: {
    name: 'Sink',
    mat: 'ceramic',
    size: [1.0, 1.2, 0.62],
    colors: [PAL.mint, PAL.blush, WOOD.white, PAL.sky],
    build(b, c) {
      b.box(1.0, 0.82, 0.58, { y: 0.45, z: -0.01, color: c, r: 0.03 });
      b.box(1.02, 0.06, 0.62, { y: 0.89, color: '#f5f1ec', r: 0.02, finish: 'gloss' });
      b.box(0.5, 0.05, 0.36, { y: 0.92, color: '#dfe6ee', r: 0.03, finish: 'metal' });
      b.tube([v3(0, 0.92, -0.24), v3(0, 1.15, -0.24), v3(0, 1.18, -0.12), v3(0, 1.08, -0.05)], 0.02, { color: PAL.silver, finish: 'metal' });
      for (const sx of [-1, 1]) b.box(0.46, 0.66, 0.02, { x: sx * 0.24, y: 0.45, z: 0.28, color: tint(c, 0.04), r: 0.015 });
    },
  },
  stove: {
    name: 'Stove',
    mat: 'metal',
    size: [0.9, 0.95, 0.62],
    surfaces: [0.93],
    colors: [PAL.cream, PAL.mint, PAL.blush],
    build(b, c) {
      b.box(0.9, 0.86, 0.6, { y: 0.47, color: c, r: 0.04, finish: 'gloss' });
      b.box(0.92, 0.05, 0.62, { y: 0.92, color: '#3d3550', r: 0.02, finish: 'satin' });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.torus(0.1, 0.015, { x: sx * 0.2, y: 0.95, z: sz * 0.14, rx: Math.PI / 2, color: '#9a95a8', finish: 'metal' });
      b.box(0.7, 0.42, 0.02, { y: 0.42, z: 0.3, color: '#4b4266', r: 0.03, finish: 'gloss' });
      b.cyl(0.012, 0.012, 0.6, { y: 0.7, z: 0.33, rz: Math.PI / 2, color: PAL.gold, finish: 'metal', seg: 6 });
      for (let i = -2; i <= 2; i++) b.cyl(0.03, 0.03, 0.03, { x: i * 0.14, y: 0.82, z: 0.31, rx: Math.PI / 2, color: PAL.gold, finish: 'metal', seg: 10 });
    },
  },
  fridge: {
    name: 'Fridge',
    mat: 'metal',
    size: [0.85, 1.95, 0.7],
    colors: [PAL.mint, PAL.blush, PAL.cream, PAL.sky],
    build(b, c) {
      b.box(0.85, 1.9, 0.68, { y: 0.97, color: c, r: 0.12, finish: 'gloss' });
      b.box(0.8, 0.015, 0.02, { y: 1.3, z: 0.34, color: tint(c, -0.15), r: 0 });
      for (const y of [1.55, 0.95]) b.box(0.04, 0.32, 0.05, { x: 0.32, y, z: 0.36, color: PAL.silver, finish: 'metal', r: 0.02 });
      b.box(0.85, 0.04, 0.6, { y: 0.02, color: '#7d7790', r: 0.01 });
      b.shape(heartShape(0.12), 0.02, { x: -0.18, y: 1.6, z: 0.345, color: PAL.berry, finish: 'gloss' });
    },
  },
  wallCabinet: {
    name: 'Wall Cabinet',
    mat: 'wood',
    size: [1.0, 0.7, 0.36],
    mount: 'wall',
    colors: [PAL.mint, PAL.blush, WOOD.white, PAL.sky],
    build(b, c) {
      b.box(1.0, 0.7, 0.34, { y: 0.35, color: c, r: 0.03 });
      for (const sx of [-1, 1]) {
        b.box(0.46, 0.6, 0.02, { x: sx * 0.24, y: 0.35, z: 0.17, color: tint(c, 0.04), r: 0.015 });
        b.cyl(0.01, 0.01, 0.12, { x: sx * 0.06, y: 0.22, z: 0.19, color: PAL.gold, finish: 'metal', seg: 6 });
      }
    },
  },
  bathtub: {
    name: 'Bathtub',
    mat: 'ceramic',
    size: [1.75, 0.95, 0.85],
    colors: ['#ffffff', PAL.blush, PAL.mint],
    build(b, c) {
      const s = new THREE.Shape();
      s.absarc(-0.5, 0, 0.42, Math.PI / 2, (Math.PI * 3) / 2, false);
      s.lineTo(0.5, -0.42);
      s.absarc(0.5, 0, 0.42, -Math.PI / 2, Math.PI / 2, false);
      s.closePath();
      b.shape(s, 0.5, { y: 0.4, rx: Math.PI / 2, color: c, top: tint(c, 0.03), finish: 'gloss', bevel: 0.06, curveSeg: 16 });
      b.box(1.42, 0.03, 0.62, { y: 0.71, color: '#aee0fb', r: 0.012, finish: 'gloss' });
      for (let i = 0; i < 7; i++) b.sphere(0.07 + (i % 3) * 0.03, { x: -0.55 + i * 0.16, y: 0.74, z: ((i * 37) % 10) / 30 - 0.15, sy: 0.7, color: '#ffffff', finish: 'satin', seg: 10 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.sphere(0.06, { x: sx * 0.68, y: 0.06, z: sz * 0.28, sy: 1.4, color: PAL.gold, finish: 'metal', seg: 10 });
      b.tube([v3(0.82, 0.55, 0), v3(0.82, 0.95, 0), v3(0.72, 1.0, 0), v3(0.62, 0.9, 0)], 0.025, { color: PAL.gold, finish: 'metal' });
    },
  },
  toilet: {
    name: 'Toilet',
    mat: 'ceramic',
    size: [0.45, 0.85, 0.65],
    colors: ['#ffffff'],
    build(b, c) {
      b.cyl(0.14, 0.17, 0.36, { y: 0.18, z: 0.05, color: c, finish: 'gloss', seg: 18 });
      b.cyl(0.22, 0.2, 0.1, { y: 0.4, z: 0.08, sz: 1.25, color: c, finish: 'gloss', seg: 22 });
      b.cyl(0.22, 0.22, 0.03, { y: 0.465, z: 0.08, sz: 1.25, color: PAL.blush, finish: 'gloss', seg: 22 });
      b.box(0.42, 0.42, 0.18, { y: 0.66, z: -0.22, color: c, r: 0.05, finish: 'gloss' });
      b.box(0.08, 0.03, 0.04, { x: 0.14, y: 0.83, z: -0.18, color: PAL.silver, finish: 'metal', r: 0.01 });
    },
  },
  washbasin: {
    name: 'Washbasin',
    mat: 'ceramic',
    size: [0.8, 0.92, 0.48],
    surfaces: [0.9],
    colors: [PAL.blush, WOOD.white, PAL.mint, WOOD.oak],
    build(b, c) {
      b.box(0.8, 0.6, 0.46, { y: 0.48, color: c, r: 0.04 });
      b.box(0.82, 0.05, 0.48, { y: 0.8, color: '#ffffff', r: 0.02, finish: 'gloss' });
      b.cyl(0.2, 0.15, 0.12, { y: 0.88, color: '#ffffff', finish: 'gloss', seg: 24 });
      b.tube([v3(0, 0.82, -0.18), v3(0, 1.0, -0.18), v3(0, 1.02, -0.06)], 0.018, { color: PAL.gold, finish: 'metal' });
      b.box(0.34, 0.46, 0.02, { y: 0.47, z: 0.23, color: tint(c, 0.05), r: 0.02 });
      for (const sx of [-1, 1]) b.cyl(0.02, 0.02, 0.18, { x: sx * 0.32, y: 0.09, z: 0.15, color: PAL.gold, finish: 'metal', seg: 6 });
    },
  },
  fireplace: {
    name: 'Fireplace',
    mat: 'ceramic',
    size: [1.5, 1.35, 0.55],
    surfaces: [1.35],
    glow: true,
    light: '#ffb070',
    anim: 'flicker',
    colors: ['#f2e6da', '#d9c2b0', PAL.blush],
    build(b, c) {
      b.box(1.5, 0.1, 0.55, { y: 1.3, color: tint(c, 0.03), r: 0.03 });
      for (const sx of [-1, 1]) b.box(0.32, 1.25, 0.46, { x: sx * 0.59, y: 0.62, color: c, r: 0.03 });
      b.box(0.86, 0.3, 0.46, { y: 1.1, color: c, r: 0.03 });
      b.box(0.86, 0.95, 0.3, { y: 0.48, z: -0.1, color: '#3b2a3c', r: 0.02 });
      for (let i = 0; i < 3; i++) b.cyl(0.05, 0.05, 0.6, { y: 0.1 + (i % 2) * 0.06, z: -0.02 + i * 0.05, rz: Math.PI / 2, ry: (i - 1) * 0.3, color: WOOD.walnut, seg: 8 });
      b.cone(0.16, 0.42, { x: -0.12, y: 0.36, z: 0.02, color: '#ff9a3d', finish: 'glow', tag: 'flame', seg: 10 });
      b.cone(0.13, 0.34, { x: 0.12, y: 0.32, z: 0.04, color: '#ffc24a', finish: 'glow', tag: 'flame', seg: 10 });
      b.cone(0.08, 0.22, { y: 0.28, z: 0.08, color: '#fff1a8', finish: 'glow', tag: 'flame', seg: 10 });
      b.box(1.0, 0.04, 0.3, { y: 0.02, z: 0.33, color: tint(c, -0.1), r: 0.01 });
    },
  },
  piano: {
    name: 'Piano',
    mat: 'wood',
    size: [1.45, 1.25, 0.65],
    surfaces: [1.22],
    colors: ['#2e2440', WOOD.white, PAL.blush],
    build(b, c) {
      b.box(1.45, 1.1, 0.4, { y: 0.67, z: -0.12, color: c, r: 0.04, finish: 'gloss' });
      b.box(1.45, 0.07, 0.62, { y: 1.2, color: c, r: 0.03, finish: 'gloss' });
      b.box(1.36, 0.06, 0.3, { y: 0.72, z: 0.2, color: c, r: 0.02, finish: 'gloss' });
      b.box(1.3, 0.03, 0.18, { y: 0.765, z: 0.22, color: '#ffffff', r: 0.005, finish: 'gloss' });
      for (let i = 0; i < 18; i++) if (i % 7 !== 2 && i % 7 !== 6) b.box(0.035, 0.025, 0.1, { x: -0.6 + i * 0.072, y: 0.79, z: 0.19, color: '#1c1628', r: 0.004 });
      for (const sx of [-1, 1]) b.box(0.08, 0.7, 0.3, { x: sx * 0.66, y: 0.35, z: 0.17, color: c, r: 0.02, finish: 'gloss' });
      b.cyl(0.012, 0.012, 0.3, { x: 0, y: 0.06, z: 0.2, rx: Math.PI / 2, color: PAL.gold, finish: 'metal', seg: 6 });
    },
  },
  shopCounter: {
    name: 'Shop Counter',
    mat: 'wood',
    size: [1.6, 1.02, 0.65],
    surfaces: [1.02],
    colors: [PAL.blush, PAL.mint, WOOD.white, PAL.butter],
    build(b, c) {
      b.box(1.6, 0.92, 0.6, { y: 0.48, color: c, r: 0.04 });
      for (let i = 0; i < 6; i++) b.box(0.2, 0.7, 0.02, { x: -0.65 + i * 0.26, y: 0.47, z: 0.305, color: tint(c, 0.05), r: 0.03 });
      b.box(1.68, 0.08, 0.68, { y: 0.98, color: WOOD.honey, r: 0.03 });
      b.box(1.6, 0.06, 0.56, { y: 0.03, color: tint(c, -0.2), r: 0.01 });
    },
  },
  displayCase: {
    name: 'Display Case',
    mat: 'glass',
    size: [1.3, 1.05, 0.65],
    surfaces: [1.05],
    colors: [PAL.blush, WOOD.white, PAL.mint],
    build(b, c) {
      b.box(1.3, 0.5, 0.6, { y: 0.27, color: c, r: 0.04 });
      b.box(1.28, 0.42, 0.56, { y: 0.74, color: '#e8f6ff', r: 0.03, finish: 'glass' });
      b.box(1.34, 0.08, 0.64, { y: 1.0, color: WOOD.honey, r: 0.03 });
      b.box(1.2, 0.02, 0.5, { y: 0.66, color: '#ffffff', r: 0.01 });
      for (let i = 0; i < 5; i++) {
        b.cyl(0.07, 0.08, 0.08, { x: -0.48 + i * 0.24, y: 0.71, color: ['#ffd1dc', '#fff1c4', '#d9ccff', '#c9f0e0', '#ffc9a3'][i], finish: 'satin', seg: 12 });
        b.sphere(0.03, { x: -0.48 + i * 0.24, y: 0.77, color: PAL.berry, finish: 'gloss', seg: 8 });
      }
    },
  },
  iceCreamFreezer: {
    name: 'Gelato Freezer',
    mat: 'glass',
    size: [1.5, 1.05, 0.75],
    colors: [PAL.mint, PAL.blush, PAL.sky],
    build(b, c) {
      b.box(1.5, 0.8, 0.72, { y: 0.42, color: c, r: 0.05, finish: 'gloss' });
      b.box(1.44, 0.25, 0.66, { y: 0.92, z: -0.02, rx: -0.25, color: '#e8f6ff', r: 0.04, finish: 'glass' });
      const flav = ['#ffd1dc', '#fff1c4', '#c9f0e0', '#d9b48a', '#d9ccff', '#ffb0a0'];
      for (let i = 0; i < 6; i++) b.sphere(0.13, { x: -0.6 + i * 0.24, y: 0.84, z: 0.02, sy: 0.6, color: flav[i], finish: 'satin', seg: 12 });
      b.box(1.52, 0.05, 0.74, { y: 0.83, color: '#ffffff', r: 0.02 });
      for (let i = 0; i < 7; i++) b.box(0.1, 0.5, 0.02, { x: -0.6 + i * 0.2, y: 0.42, z: 0.36, color: i % 2 ? '#ffffff' : tint(c, 0.06), r: 0.01 });
    },
  },
  bunkLadder: {
    name: 'Library Ladder',
    mat: 'wood',
    size: [0.6, 2.0, 0.4],
    colors: [WOOD.oak, WOOD.walnut],
    build(b, c) {
      for (const sx of [-1, 1]) b.box(0.05, 2.0, 0.06, { x: sx * 0.26, y: 1.0, rx: -0.18, z: 0.0, color: c, r: 0.015 });
      for (let i = 0; i < 6; i++) b.box(0.5, 0.04, 0.08, { y: 0.2 + i * 0.32, z: 0.15 - i * 0.058, color: tint(c, 0.05), r: 0.01 });
      b.cyl(0.04, 0.04, 0.6, { y: 0.04, z: 0.18, rz: Math.PI / 2, color: '#4a3a5c', seg: 8 });
    },
  },
  lounger: {
    name: 'Sun Lounger',
    mat: 'wood',
    size: [0.75, 0.75, 1.8],
    colors: [WOOD.honey, WOOD.white],
    build(b, c, a) {
      b.box(0.7, 0.06, 1.2, { y: 0.32, z: 0.28, color: c, r: 0.02 });
      b.box(0.7, 0.06, 0.65, { y: 0.52, z: -0.55, rx: 0.65, color: c, r: 0.02 });
      puff(b, 0.62, 0.08, 1.16, { y: 0.38, z: 0.28, color: a });
      puff(b, 0.62, 0.08, 0.6, { y: 0.58, z: -0.53, rx: 0.65, color: a });
      legs(b, 0.62, 1.6, 0.3, 0.025, tint(c, -0.1), 0.04);
    },
  },
  beachUmbrella: {
    name: 'Parasol',
    mat: 'textile',
    size: [1.5, 2.0, 1.5],
    colors: [PAL.berry, PAL.sky, PAL.mint, PAL.peach],
    build(b, c) {
      b.cyl(0.025, 0.025, 1.95, { y: 0.97, color: '#ffffff', finish: 'satin', seg: 8 });
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * Math.PI * 2;
        b.add(new THREE.ConeGeometry(0.75, 0.38, 3, 1, false, t, Math.PI / 4), { y: 1.88, color: i % 2 ? '#ffffff' : c, finish: 'fabric' });
      }
      b.sphere(0.05, { y: 2.08, color: PAL.gold, finish: 'metal', seg: 8 });
      b.cyl(0.18, 0.22, 0.08, { y: 0.04, color: '#e6dccc', seg: 16 });
    },
  },
  hammockChair: {
    name: 'Swing Chair',
    mat: 'textile',
    size: [0.9, 2.0, 0.9],
    anim: 'swing',
    colors: [WOOD.birch, PAL.blush],
    build(b, c, a) {
      b.sphere(0.45, { y: 0.7, sy: 0.9, color: c, finish: 'fabric', phi: [0, Math.PI * 2], theta: [Math.PI * 0.35, Math.PI * 0.65], seg: 20 });
      b.torus(0.42, 0.04, { y: 0.98, rx: Math.PI / 2 - 0.4, color: tint(c, -0.1), finish: 'satin' });
      puff(b, 0.6, 0.14, 0.55, { y: 0.5, color: a });
      b.cyl(0.015, 0.015, 0.9, { y: 1.5, color: PAL.gold, finish: 'metal', seg: 6 });
      b.cyl(0.04, 0.3, 0.06, { y: 0.03, color: PAL.gold, finish: 'metal', seg: 16 });
      b.tube([v3(0, 0.05, -0.25), v3(0, 1.0, -0.5), v3(0, 1.95, -0.1), v3(0, 1.95, 0)], 0.035, { color: PAL.gold, finish: 'metal' });
    },
  },
  throne: {
    name: 'Dream Throne',
    mat: 'textile',
    size: [1.0, 1.75, 0.85],
    colors: [PAL.berry, PAL.lav, PAL.bord],
    build(b, c) {
      const s = new THREE.Shape();
      s.moveTo(-0.45, 0);
      s.lineTo(-0.45, 1.1);
      s.quadraticCurveTo(-0.45, 1.6, 0, 1.7);
      s.quadraticCurveTo(0.45, 1.6, 0.45, 1.1);
      s.lineTo(0.45, 0);
      s.closePath();
      b.shape(s, 0.16, { z: -0.33, color: PAL.gold, finish: 'metal', bevel: 0.04 });
      b.shape(s, 0.06, { z: -0.24, y: 0.15, sx: 0.8, sy: 0.82, color: c, finish: 'fabric', bevel: 0.03 });
      puff(b, 0.86, 0.22, 0.7, { y: 0.52, z: 0.05, color: c });
      b.box(0.9, 0.42, 0.72, { y: 0.21, z: 0.04, color: PAL.gold, finish: 'metal', r: 0.05 });
      for (const sx of [-1, 1]) {
        b.box(0.12, 0.12, 0.7, { x: sx * 0.46, y: 0.78, z: 0.04, color: PAL.gold, finish: 'metal', r: 0.04 });
        b.sphere(0.08, { x: sx * 0.46, y: 0.86, z: 0.4, color: '#f7a8c4', finish: 'gloss', seg: 10 });
      }
      b.sphere(0.09, { y: 1.62, z: -0.22, color: '#b9a5f0', finish: 'gloss', seg: 12 });
    },
  },
  shellBed: {
    name: 'Shell Bed',
    mat: 'ceramic',
    size: [1.8, 1.6, 1.9],
    surfaces: [0.5],
    colors: [PAL.blush, PAL.lilac, '#bfe9f2'],
    build(b, c, a) {
      b.cyl(0.85, 0.9, 0.36, { y: 0.2, sz: 1.05, color: tint(c, 0.04), finish: 'gloss', seg: 28 });
      puff(b, 1.5, 0.16, 1.6, { y: 0.44, color: '#fffaf3' });
      puff(b, 1.52, 0.1, 1.0, { y: 0.54, z: 0.3, color: a });
      for (let i = 0; i < 9; i++) {
        const t = -Math.PI / 2 + ((i - 4) / 4) * 1.25;
        b.capsule(0.12, 1.0, { x: Math.sin(t) * 0.55, y: 0.95, z: -0.72 - Math.cos(t) * 0.1, rz: -t * 0.9, rx: 0.25, sz: 0.5, color: i % 2 ? c : tint(c, 0.06), finish: 'gloss' });
      }
      b.sphere(0.12, { y: 0.62, z: -0.4, color: '#ffffff', finish: 'gloss', seg: 14 });
    },
  },
  cinemaSeat: {
    name: 'Cinema Seat',
    mat: 'textile',
    size: [0.8, 1.0, 0.85],
    surfaces: [0.5],
    colors: [PAL.bord, PAL.berry, PAL.lav],
    build(b, c) {
      puff(b, 0.66, 0.2, 0.62, { y: 0.42, z: 0.06, color: c });
      puff(b, 0.68, 0.7, 0.2, { y: 0.7, z: -0.28, rx: -0.12, color: c });
      for (const sx of [-1, 1]) {
        b.box(0.1, 0.62, 0.78, { x: sx * 0.38, y: 0.31, color: '#2e2440', r: 0.04, finish: 'satin' });
        b.cyl(0.04, 0.04, 0.02, { x: sx * 0.38, y: 0.63, z: 0.3, color: PAL.gold, finish: 'metal', seg: 10 });
      }
    },
  },
  fountain: {
    name: 'Fountain',
    mat: 'ceramic',
    size: [1.0, 1.25, 1.0],
    glow: true,
    anim: 'bob',
    colors: ['#f4ece4', PAL.blush],
    build(b, c) {
      b.cyl(0.5, 0.52, 0.32, { y: 0.16, color: c, finish: 'satin', seg: 28 });
      b.cyl(0.44, 0.44, 0.04, { y: 0.3, color: '#9fd8f5', finish: 'glass', seg: 28 });
      b.cyl(0.08, 0.1, 0.6, { y: 0.55, color: c, seg: 14 });
      b.cyl(0.26, 0.08, 0.14, { y: 0.88, color: c, seg: 20 });
      b.cyl(0.22, 0.22, 0.03, { y: 0.94, color: '#9fd8f5', finish: 'glass', seg: 20 });
      b.sphere(0.08, { y: 1.06, color: '#d7f3ff', finish: 'glow', tag: 'glow', seg: 10 });
      b.torus(0.5, 0.03, { y: 0.32, rx: Math.PI / 2, color: PAL.gold, finish: 'metal' });
    },
  },
};
