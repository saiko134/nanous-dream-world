/**
 * Things from the city: the street, the supermarket, the pet shop, the night
 * train, the fun fair, a wedding and a square in Paris.
 */
import type { ItemDef } from '../itemTypes';
import { heartShape, starShape } from '../../../three/builder';
import { foliage, v3 } from './kit';
import { awning, beast, EYE, eyes, flower, leaf, INK, item, PAL, PI, post, tint, wheel, WOOD, type B } from './outkit';

const WHITE = '#fffaf2';

/** a bouquet of balloons on strings */
function balloonBunch(b: B, y: number, r: number, cols: string[], tie: [number, number, number], heart = false) {
  cols.forEach((c, i) => {
    const a = (i / cols.length) * PI * 2;
    const x = i ? Math.cos(a) * r * 1.7 : 0;
    const z = i ? Math.sin(a) * r * 1.5 : 0;
    const yy = y + (i ? ((i * 5) % 3) * r * 0.75 : r * 2.2);
    if (heart) b.shape(heartShape(r * 1.7), r * 0.7, { x, y: yy, z, ry: 0.5 + a * 0.2, color: c, finish: 'gloss', bevel: r * 0.25 });
    else b.sphere(r, { x, y: yy, z, sy: 1.16, color: tint(c, -0.03), top: tint(c, 0.08), finish: 'gloss', seg: 13 });
    b.cyl(0.004, 0.004, Math.hypot(x - tie[0], yy - r - tie[1], z - tie[2]), {
      x: (x + tie[0]) / 2,
      y: (yy - r + tie[1]) / 2,
      z: (z + tie[2]) / 2,
      rz: -Math.atan2(x - tie[0], yy - r - tie[1]),
      rx: Math.atan2(z - tie[2], yy - r - tie[1]),
      color: '#ffffff',
      seg: 3,
    });
  });
}

export const CITY: Record<string, ItemDef> = {
  phoneBooth: item('Phone Box', 'metal', [0.78, 2.04, 0.78], ['#e23b4a', '#4a9fe0'], (b, c) => {
    b.box(0.78, 0.1, 0.78, { y: 0.05, color: tint(c, -0.08), r: 0.02 });
    for (const x of [-0.33, 0.33]) for (const z of [-0.33, 0.33]) b.box(0.09, 1.7, 0.09, { x, y: 0.93, z, color: c, r: 0.015, finish: 'gloss' });
    for (const [x, z, ry] of [[0, 0.33, 0], [0.33, 0, PI / 2], [0, -0.33, 0], [-0.33, 0, PI / 2]] as const) {
      b.box(0.58, 1.6, 0.02, { x, y: 0.92, z, ry, color: '#d9f2fb', finish: 'glass', r: 0 });
      for (const y of [0.2, 0.62, 1.04, 1.46]) b.box(0.58, 0.035, 0.05, { x, y, z, ry, color: c, r: 0 });
      b.box(0.03, 1.5, 0.045, { x, y: 0.92, z, ry, color: c, r: 0 });
      b.box(0.56, 0.12, 0.05, { x: x * 1.08, y: 1.78, z: z * 1.08, ry, color: WHITE, r: 0.01 });
    }
    b.box(0.76, 0.2, 0.76, { y: 1.8, color: c, r: 0.03, finish: 'gloss' });
    b.sphere(0.38, { y: 1.88, sy: 0.4, theta: [0, PI / 2], color: c, finish: 'gloss', seg: 14 });
    b.box(0.2, 0.3, 0.1, { y: 1.05, z: -0.22, color: INK, r: 0.02 });
  }),
  foodTruck: item('Food Truck', 'metal', [2.36, 2, 1.56], ['#ff9f5a', '#6fc4c0', '#ff9fc0'], (b, c) => {
    for (const x of [-0.78, 0.72]) for (const s of [-1, 1]) {
      b.cyl(0.24, 0.24, 0.18, { x, y: 0.24, z: -0.25 + s * 0.46, rx: PI / 2, color: '#4a4258', seg: 18 });
      b.cyl(0.13, 0.13, 0.2, { x, y: 0.24, z: -0.25 + s * 0.46, rx: PI / 2, color: WHITE, finish: 'gloss', seg: 14 });
    }
    b.box(1.75, 1.42, 1.1, { x: -0.3, y: 1.0, z: -0.25, color: c, r: 0.1, finish: 'gloss' });
    b.box(0.72, 0.86, 1.04, { x: 0.8, y: 0.72, z: -0.25, color: tint(c, 0.05), r: 0.14, finish: 'gloss' });
    b.box(0.03, 0.36, 0.84, { x: 1.15, y: 0.88, z: -0.25, color: '#a8e0f2', finish: 'gloss', r: 0.05 });
    b.box(0.36, 0.32, 0.03, { x: 0.84, y: 0.9, z: 0.265, color: '#a8e0f2', finish: 'gloss', r: 0.05 });
    b.box(1.76, 0.16, 1.11, { x: -0.3, y: 0.44, z: -0.25, color: WHITE, r: 0.02 });
    b.box(1.3, 0.62, 0.03, { x: -0.36, y: 1.18, z: 0.295, color: '#5a4052', r: 0.02 });
    b.box(1.36, 0.05, 0.28, { x: -0.36, y: 0.86, z: 0.42, color: WOOD.honey, r: 0.015 });
    for (let i = 0; i < 3; i++) {
      b.cyl(0.05, 0.04, 0.14, { x: -0.8 + i * 0.13, y: 0.955, z: 0.42, color: ['#ee3f4a', '#ffd23d', '#7fcf8a'][i], finish: 'gloss', seg: 9 });
      b.sphere(0.07, { x: -0.3 + i * 0.24, y: 0.93, z: 0.42, sy: 0.7, color: '#d99648', seg: 9 });
      b.cyl(0.072, 0.072, 0.02, { x: -0.3 + i * 0.24, y: 0.925, z: 0.42, color: '#6fbf6f', seg: 9 });
    }
    awning(b, 1.5, 0.5, 1.6, 0.52, WHITE, tint(c, -0.05), 0.5);
    b.box(1.2, 0.26, 0.06, { x: -0.36, y: 1.86, z: 0.12, color: WHITE, r: 0.05 });
    b.shape(heartShape(0.13), 0.03, { x: -0.75, y: 1.86, z: 0.165, color: PAL.berry, bevel: 0 });
    for (let i = 0; i < 4; i++) b.box(0.1, 0.12, 0.02, { x: -0.48 + i * 0.17, y: 1.86, z: 0.158, color: i % 2 ? c : PAL.berry, r: 0.02 });
    b.cyl(0.07, 0.07, 0.2, { x: -0.95, y: 1.78, z: -0.5, color: PAL.silver, finish: 'metal', seg: 10 });
    for (const s of [-1, 1]) b.cyl(0.08, 0.08, 0.03, { x: 1.165, y: 0.52, z: -0.25 + s * 0.36, rz: PI / 2, color: '#fff6d0', finish: 'gloss', seg: 14 });
  }),
  trafficLight: item('Traffic Light', 'metal', [0.34, 1.94, 0.34], ['#4a4a6a', '#3f8f7a'], (b, c) => {
    b.cyl(0.15, 0.17, 0.08, { y: 0.04, color: c, seg: 14 });
    b.cyl(0.035, 0.04, 1.3, { y: 0.7, color: c, finish: 'satin', seg: 9 });
    b.box(0.24, 0.62, 0.2, { y: 1.62, color: tint(c, -0.05), r: 0.06, finish: 'satin' });
    ([['#ff4f5a', 1.81], ['#ffc23d', 1.62], ['#4fd07a', 1.43]] as const).forEach(([col, y]) => {
      b.sphere(0.066, { y, z: 0.095, sz: 0.5, color: col, finish: 'gloss', seg: 12 });
      b.torus(0.075, 0.014, { y: y + 0.01, z: 0.11, arc: PI, color: c, seg: 14 });
    });
  }),
  hydrant: item('Fire Hydrant', 'metal', [0.34, 0.58, 0.3], ['#ee4a4a', '#ffc23d', '#4a9fe0'], (b, c) => {
    b.cyl(0.13, 0.14, 0.06, { y: 0.03, color: tint(c, -0.08), finish: 'gloss', seg: 14 });
    b.cyl(0.09, 0.1, 0.34, { y: 0.23, color: c, finish: 'gloss', seg: 14 });
    b.sphere(0.11, { y: 0.41, color: c, finish: 'gloss', seg: 13 });
    b.cyl(0.035, 0.045, 0.07, { y: 0.54, color: tint(c, -0.05), finish: 'gloss', seg: 8 });
    for (const s of [-1, 1]) b.cyl(0.045, 0.045, 0.09, { x: s * 0.12, y: 0.3, rz: PI / 2, color: '#fff0c0', finish: 'metal', seg: 10 });
    b.cyl(0.055, 0.055, 0.08, { y: 0.3, z: 0.11, rx: PI / 2, color: '#fff0c0', finish: 'metal', seg: 10 });
  }),
  newsStand: item('Newspaper Kiosk', 'wood', [1.3, 2, 0.82], ['#3f8f7a', '#4a7fd0', '#e2688a'], (b, c) => {
    b.box(1.2, 0.72, 0.6, { y: 0.36, z: -0.1, color: c, r: 0.03, finish: 'satin' });
    for (let i = 0; i < 4; i++) b.box(0.24, 0.5, 0.02, { x: -0.43 + i * 0.287, y: 0.36, z: 0.21, color: tint(c, 0.07), r: 0.02 });
    b.box(1.26, 0.05, 0.68, { y: 0.74, z: -0.08, color: WHITE, r: 0.015 });
    for (const x of [-0.55, 0.55]) b.box(0.06, 0.95, 0.06, { x, y: 1.22, z: -0.36, color: c, r: 0.01 });
    b.box(1.1, 0.8, 0.03, { y: 1.18, z: -0.37, color: '#5a4052', r: 0 });
    for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) b.box(0.17, 0.24, 0.02, { x: -0.42 + i * 0.21, y: 0.98 + j * 0.32, z: -0.33, rx: -0.12, color: ['#ff9fb5', '#ffe08a', '#9fd8f2', '#b9e6b0', '#d9c2ff'][(i + j * 2) % 5], r: 0 });
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) b.box(0.22, 0.022, 0.28, { x: -0.42 + i * 0.28, y: 0.78 + k * 0.024, z: 0.02, ry: (k - 1) * 0.05, color: k === 2 ? '#ffffff' : '#ece4ea', r: 0 });
    for (let i = 0; i < 4; i++) b.box(0.16, 0.012, 0.05, { x: -0.42 + i * 0.28, y: 0.841, z: -0.04, color: INK, r: 0 });
    awning(b, 1.3, 0.6, 1.72, 0.08, c);
    b.box(1.24, 0.08, 0.5, { y: 1.86, z: -0.2, color: tint(c, -0.05), r: 0.03 });
    b.sphere(0.1, { y: 1.9, z: -0.2, color: PAL.gold, finish: 'metal', seg: 10 });
  }),
  balloonCart: item('Balloon Cart', 'wood', [0.78, 1.7, 0.58], ['#ff7fa3', '#4fc0f0', '#ffb02e'], (b, c) => {
    b.box(0.72, 0.36, 0.44, { y: 0.5, color: c, r: 0.05, finish: 'satin' });
    b.box(0.78, 0.05, 0.5, { y: 0.7, color: WHITE, r: 0.02 });
    for (const s of [-1, 1]) {
      b.torus(0.19, 0.026, { x: -0.12, y: 0.22, z: s * 0.25, color: '#6b4630', seg: 20 });
      for (let i = 0; i < 3; i++) b.cyl(0.01, 0.01, 0.38, { x: -0.12, y: 0.22, z: s * 0.25, rz: i * 1.047, color: PAL.gold, seg: 5 });
    }
    b.cyl(0.018, 0.018, 0.34, { x: 0.3, y: 0.17, color: '#6b4630', seg: 7 });
    b.shape(starShape(0.1, 0.045), 0.02, { y: 0.5, z: 0.23, color: '#ffe08a', bevel: 0 });
    balloonBunch(b, 1.28, 0.125, ['#ff7fa3', '#ffd23d', '#7fd6f5', '#b99af5', '#8fdc9a', '#ff9f5a'], [0, 0.74, 0]);
  }, { anim: 'sway' }),
  fruitStall: item('Fruit Stall', 'wood', [1.5, 1.92, 0.8], ['#5fb98a', '#ef5a66', '#ffb02e'], (b, c) => {
    b.box(1.36, 0.68, 0.56, { y: 0.34, color: WOOD.honey, r: 0.02 });
    for (let i = 0; i < 6; i++) b.box(0.2, 0.62, 0.015, { x: -0.56 + i * 0.224, y: 0.34, z: 0.285, color: i % 2 ? tint(WOOD.honey, 0.05) : tint(WOOD.honey, -0.04), r: 0.01 });
    b.box(1.44, 0.06, 0.66, { y: 0.71, z: 0.02, color: WOOD.oak, r: 0.015 });
    for (const x of [-0.68, 0.68]) for (const z of [-0.26, 0.3]) post(b, x, z, 1.72, 0.024, WHITE);
    const fruit = ['#ee4a5a', '#ff9a2e', '#a5d63f', '#ffd94a', '#8a5ad0'];
    for (let i = 0; i < 5; i++) {
      const x = -0.54 + i * 0.27;
      b.box(0.25, 0.1, 0.5, { x, y: 0.79, z: 0.02, rx: 0.14, color: tint(WOOD.birch, -0.03), r: 0.01 });
      for (let k = 0; k < 8; k++) b.sphere(0.052, { x: x - 0.06 + (k % 2) * 0.12, y: 0.875 - Math.floor(k / 2) * 0.012 + 0.012, z: -0.15 + Math.floor(k / 2) * 0.115, color: fruit[i], finish: 'gloss', seg: 8 });
    }
    awning(b, 1.5, 0.82, 1.78, 0.04, c, WHITE, 0.3);
  }),
  cheeseStall: item('Cheese Stall', 'wood', [1.4, 1.86, 0.72], ['#ffc23d', '#8fb8f0'], (b, c) => {
    b.box(1.26, 0.7, 0.54, { y: 0.35, color: '#fff3d6', r: 0.03 });
    b.box(1.34, 0.06, 0.62, { y: 0.73, color: WOOD.oak, r: 0.015 });
    for (const x of [-0.62, 0.62]) for (const z of [-0.24, 0.26]) post(b, x, z, 1.68, 0.024, WHITE);
    b.cyl(0.16, 0.16, 0.12, { x: -0.42, y: 0.82, color: '#ffd05a', finish: 'gloss', seg: 20 });
    b.cyl(0.13, 0.13, 0.1, { x: -0.42, y: 0.93, color: '#ee4f4a', finish: 'gloss', seg: 20 });
    b.add(new (awningWedge())(), { x: 0.02, y: 0.76, color: '#ffdf7a', finish: 'gloss' });
    b.cyl(0.13, 0.13, 0.1, { x: 0.42, y: 0.81, z: -0.06, color: '#fff3c0', seg: 20 });
    for (let i = 0; i < 3; i++) b.box(0.1, 0.06, 0.08, { x: 0.34 + i * 0.1, y: 0.79, z: 0.16, color: '#ffe39a', r: 0.01 });
    b.shape(heartShape(0.2), 0.015, { y: 0.36, z: 0.275, color: c, bevel: 0 });
    awning(b, 1.4, 0.74, 1.74, 0.03, c, WHITE, 0.3);
  }),
  flowerStall: item('Flower Stall', 'plant', [1.4, 1.82, 0.8], ['#ff9fc0', '#8fd3a8'], (b, c) => {
    ([[0.24, 0.28], [0.52, 0.02], [0.8, -0.24]] as const).forEach(([y, z]) => b.box(1.3, 0.05, 0.27, { y, z, color: WOOD.honey, r: 0.012 }));
    for (const x of [-0.62, 0.62]) {
      b.box(0.05, 0.86, 0.05, { x, y: 0.43, z: -0.34, color: WOOD.walnut, r: 0.01 });
      b.box(0.04, 1.0, 0.04, { x, y: 1.25, z: -0.3, color: WHITE, r: 0.01 });
      b.box(0.05, 0.04, 0.86, { x, y: 0.48, rx: 0.8, color: WOOD.walnut, r: 0.01 });
    }
    const cols = ['#ff7fa3', '#ffd23d', '#ffffff', '#b99af5', '#ff9f5a', '#ee4a5a'];
    ([[0.27, 0.28], [0.55, 0.02], [0.83, -0.24]] as const).forEach(([y, z], j) => {
      for (let i = 0; i < 5; i++) {
        const x = -0.5 + i * 0.25;
        b.cyl(0.075, 0.055, 0.14, { x, y: y + 0.07, z, color: j % 2 ? '#8fc7d8' : '#c9d3e0', finish: 'metal', seg: 10 });
        b.sphere(0.085, { x, y: y + 0.17, z, sy: 0.6, color: PAL.leaf, seg: 8 });
        for (let k = 0; k < 4; k++) flower(b, x + Math.cos(k * 1.57 + i) * 0.055, y + 0.23 + (k % 2) * 0.03, z + Math.sin(k * 1.57 + i) * 0.055, 0.04, cols[(i + j * 2) % 6]);
      }
    });
    awning(b, 1.4, 0.6, 1.68, -0.02, c);
  }),
  fishStall: item('Fish Stall', 'wood', [1.4, 1.84, 0.72], ['#4a9fe0', '#4fc0b0'], (b, c) => {
    b.box(1.26, 0.6, 0.54, { y: 0.3, color: c, r: 0.03, finish: 'satin' });
    b.box(1.34, 0.12, 0.64, { y: 0.67, z: 0.02, rx: 0.1, color: '#e8f6fd', r: 0.03, finish: 'gloss' });
    for (let i = 0; i < 16; i++) b.box(0.06, 0.05, 0.06, { x: -0.56 + (i % 8) * 0.16, y: 0.745 - Math.floor(i / 8) * 0.03, z: -0.12 + Math.floor(i / 8) * 0.28, ry: i, color: '#ffffff', r: 0.01, finish: 'gloss' });
    ['#8fb8f0', '#ff9a7a', '#a8d8c8', '#ffc26a', '#8fb8f0'].forEach((col, i) => {
      const x = -0.5 + i * 0.25;
      b.sphere(0.07, { x, y: 0.77, z: 0.02, sz: 2.0, sy: 0.65, color: col, finish: 'gloss', seg: 10 });
      b.cone(0.06, 0.1, { x, y: 0.775, z: -0.16, rx: PI / 2, sy: 0.9, sx: 0.5, color: col, finish: 'gloss', seg: 5 });
      b.sphere(0.012, { x: x + 0.03, y: 0.8, z: 0.1, color: EYE, seg: 5 });
    });
    for (const x of [-0.62, 0.62]) for (const z of [-0.24, 0.26]) post(b, x, z, 1.66, 0.024, WHITE);
    awning(b, 1.4, 0.74, 1.72, 0.03, c, WHITE, 0.3);
  }),
};
/** a wedge of cheese */
import * as THREE from 'three';
function awningWedge() {
  return class extends THREE.CylinderGeometry {
    constructor() {
      super(0.17, 0.17, 0.13, 10, 1, false, 0, 1.1);
      this.translate(-0.06, 0.065, -0.06);
    }
  };
}

export const SHOPS: Record<string, ItemDef> = {
  shopShelf: item('Shop Shelf', 'metal', [1.4, 1.6, 0.48], ['#ffffff', '#ffe1ea', '#dff3ec', '#fff0cf'], (b, c) => {
    b.box(1.38, 1.6, 0.05, { y: 0.8, z: -0.215, color: tint(c, -0.04), r: 0.015 });
    for (const s of [-1, 1]) b.box(0.045, 1.6, 0.48, { x: s * 0.675, y: 0.8, color: c, r: 0.015, finish: 'satin' });
    b.box(1.32, 0.12, 0.46, { y: 0.06, color: tint(c, -0.08), r: 0.015 });
    for (const y of [0.55, 0.98, 1.41]) {
      b.box(1.32, 0.035, 0.44, { y: y - 0.0175, z: -0.005, color: c, r: 0.008, seg: 1, finish: 'satin' });
      b.box(1.32, 0.05, 0.015, { y: y - 0.025, z: 0.222, color: '#ff8fae', r: 0 });
      for (let i = 0; i < 4; i++) b.box(0.13, 0.035, 0.006, { x: -0.48 + i * 0.32, y: y - 0.025, z: 0.232, color: '#ffffff', r: 0 });
    }
  }, { surfaces: [0.12, 0.55, 0.98, 1.41] }),
  shoppingCart: item('Shopping Trolley', 'metal', [0.52, 0.94, 0.84], ['#ff7fa3', '#4fc0f0', '#7fcf8a'], (b, c) => {
    for (const x of [-0.2, 0.2]) for (const z of [-0.3, 0.32]) b.cyl(0.05, 0.05, 0.03, { x, y: 0.05, z, rz: PI / 2, color: INK, seg: 12 });
    for (const x of [-0.2, 0.2]) {
      b.cyl(0.013, 0.013, 0.66, { x, y: 0.1, z: 0.01, rx: PI / 2, color: PAL.silver, finish: 'metal', seg: 6 });
      b.cyl(0.013, 0.013, 0.84, { x, y: 0.5, z: -0.34, rx: -0.12, color: PAL.silver, finish: 'metal', seg: 6 });
    }
    b.cyl(0.024, 0.024, 0.46, { y: 0.92, z: -0.39, rz: PI / 2, color: c, finish: 'gloss', seg: 10 });
    b.box(0.44, 0.02, 0.66, { y: 0.45, z: 0.02, color: PAL.silver, r: 0, finish: 'metal' });
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      b.box(0.01, 0.014, 0.74, { x: s * (0.22 + i * 0.012), y: 0.5 + i * 0.075, z: 0.03, color: PAL.silver, r: 0, finish: 'metal' });
      b.box(0.46, 0.014, 0.01, { y: 0.5 + i * 0.075, z: 0.03 + s * (0.33 + (s > 0 ? i * 0.02 : 0)), color: PAL.silver, r: 0, finish: 'metal' });
    }
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.box(0.01, 0.27, 0.01, { x: s * 0.24, y: 0.6, z: -0.27 + i * 0.12, color: PAL.silver, r: 0 });
    b.box(0.2, 0.3, 0.12, { x: -0.09, y: 0.61, z: 0.18, color: '#ffc23d', r: 0.01 });
    b.box(0.13, 0.32, 0.13, { x: 0.12, y: 0.62, z: 0.16, color: '#8fc7f5', r: 0.02 });
    b.sphere(0.12, { x: 0.05, y: 0.58, z: -0.1, color: '#6fbf5f', finish: 'gloss', seg: 11 });
    b.capsule(0.04, 0.3, { x: -0.13, y: 0.72, z: -0.08, rx: 0.5, color: '#e0a35a' });
  }),
  shoppingBasket: item('Shopping Basket', 'plastic', [0.38, 0.34, 0.28], ['#ee5a66', '#4a9fe0', '#5fb98a'], (b, c) => {
    b.box(0.38, 0.17, 0.26, { y: 0.09, color: c, r: 0.03, finish: 'gloss' });
    for (let i = 0; i < 6; i++) b.box(0.02, 0.1, 0.268, { x: -0.14 + i * 0.056, y: 0.1, color: tint(c, -0.1), r: 0 });
    b.torus(0.17, 0.012, { y: 0.16, arc: PI, color: tint(c, 0.1), finish: 'gloss', seg: 16 });
    b.sphere(0.055, { x: -0.09, y: 0.19, z: 0.03, color: '#ff9a2e', finish: 'gloss', seg: 9 });
    b.sphere(0.055, { x: 0.02, y: 0.19, z: -0.04, color: '#ee4a5a', finish: 'gloss', seg: 9 });
    b.box(0.09, 0.14, 0.07, { x: 0.12, y: 0.2, z: 0.02, color: WHITE, r: 0.01 });
  }, { mount: 'surface' }),
  petCage: item('Hamster Cage', 'metal', [0.56, 0.5, 0.36], ['#8fd3c4', '#ffb3c8', '#ffd98a'], (b, c) => {
    b.box(0.56, 0.12, 0.36, { y: 0.06, color: c, r: 0.03, finish: 'gloss' });
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.cyl(0.005, 0.005, 0.28, { x: -0.24 + i * 0.06, y: 0.26, z: s * 0.16, color: PAL.silver, finish: 'metal', seg: 4 });
    b.box(0.52, 0.02, 0.34, { y: 0.41, color: c, r: 0.008 });
    b.torus(0.08, 0.014, { x: 0.15, y: 0.22, ry: 0.3, color: '#ff8fae', finish: 'gloss', seg: 16 });
    b.sphere(0.07, { x: -0.1, y: 0.18, z: 0.04, sx: 1.2, color: '#f2c28a', finish: 'fabric', seg: 11 });
    b.sphere(0.048, { x: -0.03, y: 0.2, z: 0.07, color: '#fff3e0', finish: 'fabric', seg: 9 });
    eyes(b, 0.215, 0.112, 0.02, 0.009, -0.03);
    for (const s of [-1, 1]) b.sphere(0.016, { x: -0.03 + s * 0.034, y: 0.245, z: 0.06, color: '#e8a86a', seg: 6 });
    b.torus(0.06, 0.009, { y: 0.43, arc: PI, color: tint(c, -0.1), seg: 12 });
  }, { mount: 'surface' }),
  fishBowl: item('Goldfish Bowl', 'glass', [0.32, 0.3, 0.32], ['#ff8a3a', '#ff6f9f'], (b, c) => {
    b.sphere(0.155, { y: 0.16, sy: 0.92, color: '#bfeaf8', finish: 'glass', seg: 18 });
    b.cyl(0.13, 0.1, 0.04, { y: 0.045, color: '#f2dcb0', seg: 14 });
    b.sphere(0.045, { x: -0.02, y: 0.17, z: 0.03, sx: 1.4, color: c, finish: 'gloss', seg: 9 });
    b.cone(0.04, 0.06, { x: -0.095, y: 0.17, z: 0.03, rz: -PI / 2, sz: 0.4, color: c, finish: 'gloss', seg: 5 });
    b.sphere(0.009, { x: 0.025, y: 0.18, z: 0.068, color: EYE, seg: 5 });
    leaf(b, 0.06, 0.07, -0.02, 0.16, 0.4, 1.3, PAL.leaf);
    b.torus(0.1, 0.01, { y: 0.29, rx: PI / 2, color: '#dff6ff', finish: 'gloss', seg: 18 });
  }, { mount: 'surface' }),
  petFood: item('Pet Food', 'paper', [0.34, 0.52, 0.2], ['#ff8f5a', '#6fb0e8', '#8fcf7a'], (b, c) => {
    b.box(0.34, 0.46, 0.18, { y: 0.24, color: c, top: tint(c, 0.06), r: 0.05 });
    b.box(0.33, 0.05, 0.13, { y: 0.49, color: tint(c, -0.08), r: 0.02 });
    b.cyl(0.1, 0.1, 0.01, { y: 0.27, z: 0.092, rx: PI / 2, color: WHITE, seg: 18 });
    b.sphere(0.036, { y: 0.255, z: 0.098, sz: 0.3, color: c, seg: 9 });
    for (let i = 0; i < 3; i++) b.sphere(0.017, { x: (i - 1) * 0.042, y: 0.305 + (i === 1 ? 0.014 : 0), z: 0.098, sz: 0.3, color: c, seg: 7 });
    b.box(0.2, 0.04, 0.006, { y: 0.12, z: 0.092, color: WHITE, r: 0 });
  }),
  puppy: item('Puppy', 'soft', [0.34, 0.5, 0.66], ['#e8b47a', '#ffffff', '#9a6f52'], (b, c) => {
    const h = beast(b, { c, belly: '#fff6e8', body: [0.26, 0.26, 0.4], leg: 0.09, legR: 0.045, head: 0.13, snout: '#fff6e8', ear: 'flop', earC: c === '#ffffff' ? '#8a6248' : tint(c, -0.12), tail: 'brush' });
    b.sphere(0.024, { y: h.y + 0.0, z: h.z + 0.155, color: '#3a2f3f', finish: 'gloss', seg: 7 });
    b.torus(0.085, 0.014, { y: h.y - 0.12, z: h.z - 0.02, rx: 1.3, color: '#ee4f5c', seg: 16 });
    b.sphere(0.02, { y: h.y - 0.15, z: h.z + 0.07, color: PAL.gold, finish: 'metal', seg: 7 });
  }),
  parrotStand: item('Parrot on a Perch', 'wood', [0.46, 1.4, 0.42], ['#ee4f5c', '#4fae7a', '#4a9fe0'], (b, c) => {
    b.cyl(0.2, 0.21, 0.04, { y: 0.02, color: WOOD.walnut, seg: 18 });
    b.cyl(0.02, 0.024, 0.94, { y: 0.5, color: WOOD.honey, seg: 8 });
    b.cyl(0.018, 0.018, 0.44, { y: 0.97, rz: PI / 2, color: WOOD.honey, seg: 8 });
    parrot(b, c, 0, 0.98, 0);
    b.cyl(0.05, 0.04, 0.06, { x: 0.18, y: 1.01, color: PAL.silver, finish: 'metal', seg: 10 });
  }),
};
export function parrot(b: B, c: string, x: number, y: number, z: number) {
  b.sphere(0.085, { x, y: y + 0.12, z, sy: 1.45, color: c, finish: 'satin', seg: 12 });
  b.sphere(0.065, { x, y: y + 0.1, z: z + 0.035, sy: 1.3, color: '#ffd94a', finish: 'satin', seg: 9 });
  b.sphere(0.075, { x, y: y + 0.28, z: z + 0.015, color: c, finish: 'satin', seg: 11 });
  b.sphere(0.03, { x, y: y + 0.265, z: z + 0.085, sy: 1.2, color: '#ffe9c0', finish: 'gloss', seg: 8 });
  eyes(b, y + 0.3, z + 0.075, 0.036, 0.012, x);
  for (const s of [-1, 1]) b.sphere(0.07, { x: x + s * 0.08, y: y + 0.12, z: z - 0.015, sx: 0.35, sy: 1.6, color: '#4a7fe0', finish: 'satin', seg: 8 });
  b.box(0.05, 0.22, 0.02, { x, y: y - 0.05, z: z - 0.07, rx: 0.25, color: '#4a7fe0', r: 0.008 });
  for (let i = 0; i < 3; i++) b.cone(0.016, 0.07, { x: x + (i - 1) * 0.02, y: y + 0.37, z, rz: (1 - i) * 0.3, color: c, seg: 5 });
}

export const TRAIN: Record<string, ItemDef> = {
  trainSeat: item('Train Seat', 'textile', [1.1, 1.14, 0.64], ['#5a7fd0', '#c9506a', '#4f9a7a'], (b, c) => {
    b.box(1.06, 0.3, 0.56, { y: 0.15, z: 0.02, color: WOOD.walnut, r: 0.03 });
    for (const s of [-1, 1]) {
      b.box(0.48, 0.15, 0.52, { x: s * 0.245, y: 0.36, z: 0.05, color: c, top: tint(c, 0.06), r: 0.06, finish: 'fabric' });
      b.box(0.48, 0.66, 0.14, { x: s * 0.245, y: 0.74, z: -0.23, rx: -0.06, color: c, top: tint(c, 0.06), r: 0.06, finish: 'fabric' });
      b.box(0.36, 0.17, 0.05, { x: s * 0.245, y: 0.98, z: -0.15, rx: -0.06, color: WHITE, r: 0.025, finish: 'fabric' });
      b.box(0.055, 0.3, 0.5, { x: s * 0.52, y: 0.5, z: 0.0, color: WOOD.oak, r: 0.02 });
    }
    b.box(1.08, 0.07, 0.12, { y: 1.09, z: -0.26, color: WOOD.oak, r: 0.025 });
  }),
  trainTable: item('Train Table', 'wood', [0.62, 0.72, 0.5], [WOOD.oak, WOOD.walnut], (b, c) => {
    b.box(0.6, 0.04, 0.48, { y: 0.7, color: c, r: 0.018, finish: 'satin' });
    b.box(0.61, 0.018, 0.49, { y: 0.685, color: PAL.gold, r: 0.008, finish: 'metal' });
    b.cyl(0.035, 0.05, 0.66, { y: 0.34, color: PAL.gold, finish: 'metal', seg: 12 });
    b.cyl(0.15, 0.17, 0.03, { y: 0.015, color: PAL.gold, finish: 'metal', seg: 18 });
  }, { surfaces: [0.72] }),
  luggageCart: item('Luggage Trolley', 'metal', [0.9, 1.38, 0.52], ['#c9506a', '#4a7fd0'], (b, c) => {
    b.box(0.9, 0.05, 0.52, { y: 0.17, color: c, r: 0.02, finish: 'fabric' });
    for (const x of [-0.36, 0.36]) for (const z of [-0.18, 0.18]) b.sphere(0.06, { x, y: 0.06, z, color: INK, seg: 9 });
    for (const s of [-1, 1]) for (const z of [-0.2, 0.2]) b.cyl(0.018, 0.018, 0.88, { x: s * 0.4, y: 0.62, z, color: PAL.gold, finish: 'metal', seg: 8 });
    for (const z of [-0.2, 0.2]) b.torus(0.4, 0.018, { y: 1.04, z, arc: PI, sy: 0.8, color: PAL.gold, finish: 'metal', seg: 20 });
    b.box(0.6, 0.34, 0.4, { x: -0.04, y: 0.37, color: '#b0764a', r: 0.05 });
    for (const x of [-0.2, 0.14]) b.box(0.05, 0.345, 0.41, { x, y: 0.37, color: '#7a4a2e', r: 0.02 });
    b.box(0.46, 0.24, 0.34, { x: 0.02, y: 0.66, color: '#8fd3c4', r: 0.04 });
    b.cyl(0.13, 0.13, 0.13, { x: 0.02, y: 0.85, color: '#ffb3c8', seg: 16 });
    b.cyl(0.14, 0.14, 0.035, { x: 0.02, y: 0.92, color: '#ff8fae', seg: 16 });
  }),
  stationClock: item('Station Clock', 'metal', [0.52, 2.02, 0.34], ['#3f6f5f', '#4a4a6a'], (b, c) => {
    b.lathe([[0.001, 0], [0.17, 0], [0.13, 0.1], [0.06, 0.2], [0.045, 0.35]], { color: c, seg: 14 });
    b.cyl(0.034, 0.04, 1.2, { y: 0.9, color: c, seg: 10 });
    b.cyl(0.26, 0.26, 0.14, { y: 1.7, rx: PI / 2, color: c, finish: 'satin', seg: 24 });
    for (const s of [-1, 1]) {
      b.cyl(0.215, 0.215, 0.012, { y: 1.7, z: s * 0.075, rx: PI / 2, color: '#fffdf4', seg: 24 });
      b.box(0.022, 0.13, 0.008, { y: 1.75, z: s * 0.085, color: INK, r: 0 });
      b.box(0.018, 0.17, 0.008, { x: 0.06, y: 1.73, z: s * 0.085, rz: -1.1, color: INK, r: 0 });
      for (let i = 0; i < 12; i++) b.box(0.012, 0.032, 0.006, { x: Math.sin(i * 0.5236) * 0.18, y: 1.7 + Math.cos(i * 0.5236) * 0.18, z: s * 0.084, rz: -i * 0.5236, color: INK, r: 0 });
    }
    b.sphere(0.04, { y: 1.98, color: PAL.gold, finish: 'metal', seg: 9 });
  }),
};

const HORSE = (b: B, c: string, saddle: string) => {
  b.sphere(0.5, { y: 0.74, sx: 0.26, sy: 0.3, sz: 0.62, color: c, finish: 'gloss', seg: 15 });
  b.cyl(0.07, 0.11, 0.3, { y: 0.93, z: 0.26, rx: 0.5, color: c, finish: 'gloss', seg: 11 });
  b.sphere(0.1, { y: 1.09, z: 0.35, sz: 1.5, sy: 0.9, color: c, finish: 'gloss', seg: 12 });
  eyes(b, 1.12, 0.4, 0.075, 0.018);
  for (const s of [-1, 1]) {
    b.cone(0.028, 0.09, { x: s * 0.05, y: 1.2, z: 0.28, color: c, seg: 6 });
    b.cyl(0.042, 0.03, 0.34, { x: s * 0.075, y: 0.5, z: 0.24, rx: -0.7, color: c, finish: 'gloss', seg: 9 });
    b.cyl(0.042, 0.03, 0.36, { x: s * 0.075, y: 0.5, z: -0.24, rx: 0.5, color: c, finish: 'gloss', seg: 9 });
  }
  for (let i = 0; i < 6; i++) b.sphere(0.055, { y: 1.18 - i * 0.055, z: 0.27 - i * 0.03, sx: 0.6, color: saddle, seg: 8 });
  b.box(0.27, 0.06, 0.24, { y: 0.88, color: saddle, r: 0.028, finish: 'gloss' });
  b.torus(0.15, 0.02, { y: 0.74, ry: 0, sx: 0.9, color: saddle, seg: 18 });
  b.capsule(0.045, 0.24, { y: 0.74, z: -0.36, rx: 0.5, color: saddle });
};

export const FAIR: Record<string, ItemDef> = {
  carouselHorse: item('Carousel Horse', 'wood', [0.52, 1.74, 0.96], ['#ffffff', '#ffd3df', '#cfe3ff', '#fff0b8'], (b, c, a) => {
    b.cyl(0.24, 0.26, 0.08, { y: 0.04, color: a === c ? PAL.rose : '#ff8fae', finish: 'gloss', seg: 20 });
    b.cyl(0.02, 0.02, 1.6, { y: 0.86, color: PAL.gold, finish: 'metal', seg: 9 });
    HORSE(b, c, c === '#ffffff' ? '#ff7fa3' : c === '#ffd3df' ? '#8a7af0' : c === '#cfe3ff' ? '#ffb02e' : '#4fc0b0');
    b.sphere(0.05, { y: 1.69, color: PAL.gold, finish: 'metal', seg: 10 });
  }, { anim: 'bob' }),
  ticketBooth: item('Ticket Booth', 'wood', [1.4, 2.16, 1.4], ['#ee5a66', '#5a7af0', '#ffb02e'], (b, c) => {
    for (let i = 0; i < 6; i++) b.box(0.15, 0.86, 0.78, { x: -0.375 + i * 0.15, y: 0.43, color: i % 2 ? WHITE : c, r: 0.01 });
    b.box(1.0, 0.06, 0.9, { y: 0.89, color: PAL.gold, r: 0.02, finish: 'satin' });
    for (const x of [-0.4, 0.4]) for (const z of [-0.33, 0.33]) b.box(0.07, 0.62, 0.07, { x, y: 1.2, z, color: c, r: 0.01 });
    b.box(0.78, 0.6, 0.03, { y: 1.2, z: -0.3, color: '#5a4052', r: 0 });
    b.box(0.36, 0.18, 0.02, { y: 1.42, z: 0.34, color: WHITE, r: 0.03 });
    b.shape(starShape(0.07, 0.032), 0.012, { y: 1.42, z: 0.355, color: PAL.gold, bevel: 0 });
    for (let i = 0; i < 3; i++) b.box(0.14, 0.07, 0.01, { x: -0.18 + i * 0.18, y: 0.955, z: 0.25, rx: -0.6, color: ['#ffd23d', '#ff9fc0', '#8fd8f2'][i], r: 0 });
    b.cone(0.72, 0.5, { y: 1.77, ry: PI / 8, color: c, finish: 'satin', seg: 8 });
    b.torus(0.66, 0.035, { y: 1.53, rx: PI / 2, color: WHITE, seg: 8 });
    b.cyl(0.01, 0.01, 0.2, { y: 2.05, color: WHITE, seg: 5 });
    b.cone(0.05, 0.14, { x: 0.06, y: 2.1, rz: -PI / 2, color: '#ffd23d', seg: 4 });
  }),
  ringToss: item('Ring Toss', 'wood', [1.2, 0.82, 0.66], ['#4fc0f0', '#ff7fa3'], (b, c) => {
    b.box(1.2, 0.1, 0.66, { y: 0.4, rx: 0.12, color: c, r: 0.03 });
    b.box(1.16, 0.36, 0.5, { y: 0.18, z: -0.04, color: WHITE, r: 0.03 });
    for (let i = 0; i < 5; i++) b.shape(starShape(0.07, 0.03), 0.01, { x: -0.44 + i * 0.22, y: 0.19, z: 0.212, color: i % 2 ? '#ffd23d' : c, bevel: 0 });
    for (let i = 0; i < 6; i++) {
      const x = -0.42 + (i % 3) * 0.42;
      const z = i < 3 ? -0.17 : 0.12;
      const y = 0.46 - z * 0.12;
      b.cyl(0.05, 0.062, 0.2, { x, y: y + 0.1, z, color: ['#ffd23d', '#ff9f5a', '#8fdc9a', '#b99af5', '#ff7fa3', '#7fd6f5'][i], finish: 'gloss', seg: 12 });
      b.cyl(0.022, 0.035, 0.14, { x, y: y + 0.27, z, color: ['#ffd23d', '#ff9f5a', '#8fdc9a', '#b99af5', '#ff7fa3', '#7fd6f5'][i], finish: 'gloss', seg: 10 });
    }
    b.torus(0.1, 0.018, { x: -0.42, y: 0.62, z: -0.17, rx: PI / 2 - 0.25, color: '#ee4a5a', finish: 'gloss', seg: 20 });
    b.torus(0.1, 0.018, { x: 0.42, y: 0.55, z: 0.12, rx: PI / 2 + 0.2, color: '#4a7fe0', finish: 'gloss', seg: 20 });
  }),
  candyFlossCart: item('Candy Floss Cart', 'metal', [0.94, 1.72, 0.62], ['#ffb3d0', '#b8e0ff'], (b, c) => {
    b.box(0.84, 0.44, 0.52, { y: 0.52, color: c, r: 0.06, finish: 'gloss' });
    for (let i = 0; i < 5; i++) b.box(0.08, 0.4, 0.01, { x: -0.32 + i * 0.16, y: 0.52, z: 0.263, color: WHITE, r: 0 });
    b.box(0.9, 0.05, 0.58, { y: 0.76, color: WHITE, r: 0.02 });
    for (const s of [-1, 1]) wheelX(b, -0.16, 0.2, s * 0.29, 0.2, '#ff8fae');
    b.cyl(0.016, 0.016, 0.3, { x: 0.34, y: 0.15, color: PAL.gold, finish: 'metal', seg: 7 });
    b.cyl(0.2, 0.15, 0.13, { x: -0.18, y: 0.85, color: PAL.silver, finish: 'metal', seg: 18 });
    b.sphere(0.15, { x: -0.18, y: 0.95, sy: 0.8, color: '#ffc8de', finish: 'fabric', seg: 12 });
    for (let i = 0; i < 3; i++) {
      b.cone(0.016, 0.2, { x: 0.12 + i * 0.13, y: 0.86, rx: PI, color: WHITE, seg: 6 });
      b.sphere(0.085, { x: 0.12 + i * 0.13, y: 1.01, sy: 1.15, color: ['#ff9fc8', '#a8dcff', '#fff0a8'][i], finish: 'fabric', seg: 10 });
    }
    for (const x of [-0.4, 0.4]) b.cyl(0.014, 0.014, 0.78, { x, y: 1.15, z: -0.2, color: PAL.gold, finish: 'metal', seg: 7 });
    awning(b, 0.94, 0.6, 1.58, 0.02, '#ff8fae');
  }),
  strengthGame: item('High Striker', 'wood', [0.64, 2.12, 0.56], ['#ee5a66', '#4a9fe0'], (b, c) => {
    b.box(0.58, 0.12, 0.56, { y: 0.06, color: c, r: 0.03 });
    b.box(0.24, 1.72, 0.08, { y: 0.98, z: -0.16, color: WHITE, r: 0.02 });
    for (let i = 0; i < 7; i++) b.box(0.18, 0.12, 0.02, { y: 0.3 + i * 0.21, z: -0.115, color: ['#8fdc9a', '#b9e67a', '#ffe06a', '#ffc24a', '#ff9a4a', '#ff7a5a', '#ee4a5a'][i], r: 0.01 });
    b.sphere(0.13, { y: 1.96, z: -0.14, color: PAL.gold, finish: 'metal', seg: 14 });
    b.shape(starShape(0.13, 0.06), 0.03, { y: 1.98, z: 0.01, color: '#ffe06a', finish: 'gloss' });
    b.cyl(0.13, 0.14, 0.07, { y: 0.15, z: 0.1, color: '#4a4258', seg: 14 });
    b.cyl(0.015, 0.015, 0.5, { x: 0.16, y: 0.36, z: 0.12, rz: -0.35, color: WOOD.honey, seg: 7 });
    b.cyl(0.07, 0.07, 0.17, { x: 0.24, y: 0.6, z: 0.12, rz: PI / 2 - 0.35, color: '#ee4a5a', seg: 12 });
  }),
  prizeWheel: item('Wheel of Fortune', 'wood', [0.94, 1.66, 0.4], ['#ffb02e', '#8a7af0'], (b, c) => {
    for (const s of [-1, 1]) b.box(0.07, 1.0, 0.07, { x: s * 0.2, y: 0.48, z: -0.06, rz: -s * 0.24, color: WOOD.walnut, r: 0.015 });
    b.box(0.8, 0.06, 0.4, { y: 0.03, color: WOOD.walnut, r: 0.02 });
    const cols = ['#ff7fa3', '#ffd23d', '#7fd6f5', '#8fdc9a', '#b99af5', '#ff9f5a', '#ffffff', '#ee5a66'];
    for (let i = 0; i < 8; i++) {
      const g = new THREE.CylinderGeometry(0.42, 0.42, 0.05, 5, 1, false, (i / 8) * PI * 2, PI / 4);
      b.add(g, { y: 1.12, z: 0.03, rx: PI / 2, color: cols[i], finish: 'gloss' });
    }
    b.torus(0.43, 0.034, { y: 1.12, z: 0.03, color: c, finish: 'gloss', seg: 32 });
    for (let i = 0; i < 12; i++) b.sphere(0.018, { x: Math.cos(i * 0.5236) * 0.43, y: 1.12 + Math.sin(i * 0.5236) * 0.43, z: 0.07, color: WHITE, finish: 'gloss', seg: 6 });
    b.sphere(0.06, { y: 1.12, z: 0.07, color: PAL.gold, finish: 'metal', seg: 11 });
    b.cone(0.05, 0.12, { y: 1.6, z: 0.05, rx: PI, color: '#ee4a5a', finish: 'gloss', seg: 6 });
  }),
  bumperCar: item('Bumper Car', 'metal', [0.92, 1, 1.24], ['#ee5a66', '#4fc0f0', '#ffc23d', '#8fdc9a'], (b, c) => {
    b.box(0.92, 0.2, 1.24, { y: 0.16, color: '#4a4258', r: 0.1, seg: 3 });
    b.box(0.78, 0.34, 1.08, { y: 0.34, color: c, r: 0.15, seg: 3, finish: 'gloss' });
    b.box(0.54, 0.16, 0.5, { y: 0.47, z: -0.1, color: '#5a4052', r: 0.05 });
    b.box(0.56, 0.36, 0.12, { y: 0.6, z: -0.36, color: tint(c, 0.1), r: 0.055, finish: 'gloss' });
    b.torus(0.1, 0.018, { y: 0.62, z: 0.12, rx: -0.7, color: INK, seg: 16 });
    for (const s of [-1, 1]) b.sphere(0.07, { x: s * 0.24, y: 0.42, z: 0.52, sz: 0.5, color: '#fff6c0', finish: 'gloss', seg: 11 });
    b.shape(starShape(0.13, 0.06), 0.012, { y: 0.515, z: 0.36, rx: -1.2, color: WHITE, bevel: 0 });
    b.cyl(0.01, 0.01, 0.52, { y: 0.74, z: -0.44, color: PAL.silver, finish: 'metal', seg: 6 });
    b.sphere(0.035, { y: 1.0 - 0.035, z: -0.44, color: '#ffd23d', finish: 'gloss', seg: 8 });
  }),
  circusBall: item('Circus Ball', 'plastic', [0.54, 0.72, 0.54], ['#ee5a66', '#4a7fe0', '#8a62d8'], (b, c) => {
    b.cyl(0.24, 0.26, 0.2, { y: 0.1, color: '#ffd23d', finish: 'satin', seg: 18 });
    b.torus(0.245, 0.02, { y: 0.2, rx: PI / 2, color: c, seg: 22 });
    for (let i = 0; i < 6; i++) b.add(new THREE.SphereGeometry(0.24, 5, 12, (i / 6) * PI * 2, PI / 3), { y: 0.45, color: i % 2 ? WHITE : c, finish: 'gloss' });
    b.sphere(0.05, { y: 0.685, sy: 0.4, color: '#ffd23d', finish: 'gloss', seg: 10 });
  }),
  unicycle: item('Unicycle', 'metal', [0.34, 0.98, 0.54], ['#ff7fa3', '#3fbf9a'], (b, c) => {
    b.torus(0.24, 0.03, { y: 0.27, ry: PI / 2, color: INK, seg: 24 });
    for (let i = 0; i < 4; i++) b.cyl(0.006, 0.006, 0.46, { y: 0.27, rx: (i / 4) * PI, color: PAL.silver, finish: 'metal', seg: 4 });
    for (const s of [-1, 1]) {
      b.cyl(0.016, 0.016, 0.4, { x: s * 0.05, y: 0.46, color: c, finish: 'gloss', seg: 7 });
      b.box(0.08, 0.03, 0.09, { x: s * 0.13, y: 0.27 + s * 0.09, z: s * 0.05, color: '#ffd23d', r: 0.01 });
    }
    b.cyl(0.02, 0.02, 0.24, { y: 0.78, color: c, finish: 'gloss', seg: 8 });
    b.box(0.13, 0.07, 0.24, { y: 0.93, color: '#6b4630', r: 0.03 });
    b.box(0.3, 0.03, 0.4, { y: 0.015, color: '#ffd23d', r: 0.012 });
  }),
  prizeShelf: item('Prize Shelf', 'wood', [1.3, 1.92, 0.58], ['#ffc23d', '#ff8fae'], (b, c) => {
    b.box(1.26, 1.7, 0.06, { y: 0.85, z: -0.25, color: tint(c, 0.12), r: 0.02 });
    for (const s of [-1, 1]) b.box(0.06, 1.7, 0.52, { x: s * 0.61, y: 0.85, color: c, r: 0.02 });
    for (const y of [0.1, 0.6, 1.1]) b.box(1.18, 0.05, 0.5, { y: y - 0.025, color: WHITE, r: 0.01 });
    awning(b, 1.3, 0.56, 1.78, 0.02, '#ee5a66');
  }, { surfaces: [0.1, 0.6, 1.1] }),
};
function wheelX(b: B, x: number, y: number, z: number, r: number, color: string) {
  b.torus(r - 0.02, 0.022, { x, y, z, color, finish: 'gloss', seg: 20 });
  for (let i = 0; i < 3; i++) b.cyl(0.01, 0.01, r * 1.9, { x, y, z, rz: i * 1.047, color: PAL.gold, finish: 'metal', seg: 5 });
}

export const PARTY: Record<string, ItemDef> = {
  weddingArch: item('Wedding Arch', 'plant', [1.78, 2.14, 0.48], ['#ffd3df', '#ffffff', '#e0d3ff'], (b, c) => {
    for (const s of [-1, 1]) for (const z of [-0.17, 0.17]) b.cyl(0.03, 0.035, 1.75, { x: s * 0.76, y: 0.87, z, color: '#fffdf6', finish: 'gloss', seg: 10 });
    for (const z of [-0.17, 0.17]) b.tube([v3(-0.76, 1.72, z), v3(-0.4, 1.98, z), v3(0, 2.06, z), v3(0.4, 1.98, z), v3(0.76, 1.72, z)], 0.03, { color: '#fffdf6', finish: 'gloss', seg: 20 });
    for (const s of [-1, 1]) {
      b.cone(0.17, 1.5, { x: s * 0.72, y: 0.85, sz: 0.9, color: '#fffafc', finish: 'fabric', seg: 9 });
      for (let i = 0; i < 6; i++) flower(b, s * (0.72 + (i % 2) * 0.07), 0.12 + i * 0.1, 0.16 - (i % 3) * 0.05, 0.075, i % 2 ? c : '#ffffff');
      b.box(0.24, 0.07, 0.2, { x: s * 0.72, y: 1.25, z: 0.1, color: PAL.gold, r: 0.02, finish: 'satin' });
    }
    for (let i = 0; i < 17; i++) {
      const x = -0.76 + (i / 16) * 1.52;
      const y = 2.05 - (x * x) * 0.56;
      b.sphere(0.085, { x, y, z: 0.03, color: i % 2 ? '#8fcf87' : '#a8dba0', seg: 8 });
      flower(b, x, y + 0.02, 0.17, 0.085, i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? c : '#ffb3c8');
    }
  }),
  weddingCake: item('Wedding Cake', 'soft', [0.6, 1.4, 0.6], ['#ffd3df', '#fff0c8', '#dcebff'], (b, c) => {
    b.cyl(0.28, 0.24, 0.5, { y: 0.25, color: '#fffdf8', finish: 'fabric', seg: 20 });
    b.cyl(0.3, 0.3, 0.025, { y: 0.51, color: PAL.gold, finish: 'metal', seg: 24 });
    ([[0.25, 0.2, 0.53], [0.185, 0.19, 0.73], [0.12, 0.18, 0.92]] as const).forEach(([r, h, y], i) => {
      b.cyl(r, r, h, { y: y + h / 2, color: '#fffdf8', finish: 'satin', seg: 24 });
      b.torus(r, 0.022, { y: y + 0.015, rx: PI / 2, color: c, finish: 'satin', seg: 26 });
      for (let k = 0; k < 9 - i * 2; k++) b.sphere(0.024, { x: Math.cos(k * 0.75) * r, y: y + h - 0.01, z: Math.sin(k * 0.75) * r, color: c, seg: 7 });
    });
    flower(b, -0.12, 0.76, 0.18, 0.06, c);
    flower(b, 0.1, 0.95, 0.12, 0.05, '#ffb3c8');
    for (const [s, col] of [[-1, '#4a4a6a'], [1, '#ffffff']] as const) {
      b.sphere(0.045, { x: s * 0.045, y: 1.14, sy: 1.2, color: col, seg: 9 });
      b.sphere(0.036, { x: s * 0.045, y: 1.21, color: '#3a3548', seg: 9 });
      for (const k of [-1, 1]) b.cone(0.012, 0.03, { x: s * 0.045 + k * 0.02, y: 1.25, color: '#3a3548', seg: 5 });
    }
    b.shape(heartShape(0.1), 0.02, { y: 1.34, color: PAL.berry, finish: 'gloss' });
  }),
  champagneTower: item('Glass Tower', 'glass', [0.52, 0.48, 0.52], ['#ffe6a8', '#ffc9d6'], (b, c) => {
    const glass = (x: number, y: number, z: number) => {
      b.cyl(0.045, 0.012, 0.08, { x, y: y + 0.105, z, color: c, finish: 'gloss', seg: 9 });
      b.cyl(0.006, 0.006, 0.06, { x, y: y + 0.04, z, color: '#ffffff', seg: 5 });
      b.cyl(0.034, 0.034, 0.008, { x, y: y + 0.006, z, color: '#ffffff', finish: 'gloss', seg: 9 });
    };
    for (let i = 0; i < 9; i++) glass(-0.13 + (i % 3) * 0.13, 0.02, -0.13 + Math.floor(i / 3) * 0.13);
    for (let i = 0; i < 4; i++) glass(-0.065 + (i % 2) * 0.13, 0.17, -0.065 + Math.floor(i / 2) * 0.13);
    glass(0, 0.32, 0);
    b.cyl(0.26, 0.26, 0.02, { y: 0.01, color: PAL.silver, finish: 'metal', seg: 22 });
  }, { mount: 'surface' }),
  roseBouquet: item('Bouquet of Roses', 'plant', [0.32, 0.46, 0.34], ['#ea3f63', '#ff9fc0', '#ffffff', '#ffd98a'], (b, c) => {
    b.cone(0.16, 0.34, { y: 0.17, rx: PI, color: '#fff3f7', finish: 'fabric', seg: 12 });
    b.torus(0.06, 0.02, { y: 0.13, rx: PI / 2, color: PAL.berry, seg: 12 });
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4;
      const r = i ? 0.05 + (i % 3) * 0.035 : 0;
      b.sphere(0.052, { x: Math.cos(a) * r, y: 0.4 - r * 0.5, z: Math.sin(a) * r, sy: 0.85, color: tint(c, -0.03), top: tint(c, 0.06), finish: 'satin', seg: 9 });
      b.torus(0.024, 0.011, { x: Math.cos(a) * r, y: 0.435 - r * 0.5, z: Math.sin(a) * r, rx: PI / 2, color: tint(c, 0.08), seg: 8 });
    }
    for (let i = 0; i < 5; i++) leaf(b, Math.cos(i * 1.26) * 0.09, 0.32, Math.sin(i * 1.26) * 0.09, 0.14, i * 1.26, 0.5, PAL.leaf);
  }, { mount: 'surface' }),
  doves: item('Pair of Doves', 'soft', [0.56, 0.36, 0.16], ['#ffffff', '#f2e6ff'], (b, c) => {
    for (const s of [-1, 1]) {
      const x = s * 0.1;
      b.sphere(0.075, { x, y: 0.1, sx: 1.4, color: c, finish: 'fabric', seg: 11 });
      b.sphere(0.05, { x: x - s * 0.06, y: 0.2, color: c, finish: 'fabric', seg: 10 });
      b.cone(0.013, 0.035, { x: x - s * 0.115, y: 0.195, rz: s * PI / 2, color: '#ffa52e', seg: 5 });
      b.sphere(0.009, { x: x - s * 0.08, y: 0.215, z: 0.042, color: EYE, seg: 5 });
      b.sphere(0.06, { x: x + s * 0.02, y: 0.13, z: 0.055, sz: 0.3, sx: 1.4, color: tint(c, -0.03), seg: 8 });
      b.box(0.1, 0.02, 0.06, { x: x + s * 0.13, y: 0.1, rz: s * 0.25, color: tint(c, -0.03), r: 0.008 });
    }
    b.shape(heartShape(0.1), 0.02, { y: 0.31, color: PAL.rose, finish: 'gloss' });
  }, { mount: 'surface' }),
  flowerColumn: item('Flower Column', 'plant', [0.52, 1.3, 0.52], ['#ffd3df', '#ffffff', '#ffe39a'], (b, c) => {
    b.box(0.34, 0.07, 0.34, { y: 0.035, color: '#fffdf6', r: 0.012 });
    b.cyl(0.11, 0.13, 0.7, { y: 0.42, color: '#fffdf6', finish: 'satin', seg: 16 });
    for (let i = 0; i < 8; i++) b.cyl(0.012, 0.012, 0.68, { x: Math.cos(i * 0.785) * 0.118, y: 0.42, z: Math.sin(i * 0.785) * 0.118, color: '#f2e9e0', seg: 5 });
    b.box(0.32, 0.06, 0.32, { y: 0.8, color: '#fffdf6', r: 0.012 });
    foliage(b, 0.18, { y: 1.0, color: '#8fcf87', n: 7 });
    for (let i = 0; i < 12; i++) flower(b, Math.cos(i * 2.4) * 0.19, 0.95 + ((i * 5) % 7) * 0.05, Math.sin(i * 2.4) * 0.19 + 0.03, 0.062, i % 3 ? c : '#ffb3c8');
  }),
  giftTable: item('Gift Table', 'textile', [1.24, 0.72, 0.88], ['#ffffff', '#ffe1ea', '#e6dcff'], (b, c) => {
    b.cyl(0.5, 0.55, 0.68, { y: 0.34, sz: 0.68, color: c, top: tint(c, 0.03), finish: 'fabric', seg: 26 });
    b.cyl(0.53, 0.53, 0.03, { y: 0.7, sz: 0.68, color: tint(c, 0.03), finish: 'fabric', seg: 26 });
    for (let i = 0; i < 10; i++) b.sphere(0.09, { x: Math.cos(i * 0.628) * 0.53, y: 0.6, z: Math.sin(i * 0.628) * 0.36, sy: 0.7, color: '#ffd3df', finish: 'fabric', seg: 8 });
  }, { surfaces: [0.715] }),
};

export const PARIS: Record<string, ItemDef> = {
  eiffelBig: item('Eiffel Tower', 'metal', [1.36, 2.9, 1.36], ['#c98f6a', '#e8a0b4'], (b, c) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.box(0.3, 0.14, 0.3, { x: sx * 0.53, y: 0.07, z: sz * 0.53, color: '#e6dcd6', r: 0.02 });
      b.tube([v3(sx * 0.53, 0.12, sz * 0.53), v3(sx * 0.34, 0.6, sz * 0.34), v3(sx * 0.2, 1.15, sz * 0.2), v3(sx * 0.09, 1.9, sz * 0.09), v3(sx * 0.035, 2.5, sz * 0.035)], 0.044, { color: c, finish: 'satin', seg: 18 });
    }
    b.box(0.92, 0.09, 0.92, { y: 0.68, color: tint(c, 0.05), r: 0.015, finish: 'satin' });
    b.box(0.52, 0.07, 0.52, { y: 1.22, color: tint(c, 0.05), r: 0.012, finish: 'satin' });
    b.box(0.2, 0.05, 0.2, { y: 2.42, color: tint(c, 0.05), r: 0.01, finish: 'satin' });
    for (const [x, z, ry] of [[0, 0.44, 0], [0.44, 0, PI / 2], [0, -0.44, 0], [-0.44, 0, PI / 2]] as const) {
      b.torus(0.34, 0.03, { x, y: 0.3, z, ry, arc: PI, color: c, finish: 'satin', seg: 18 });
      for (const s of [-1, 1]) b.cyl(0.014, 0.014, 0.62, { x: x * 0.62, y: 0.96, z: z * 0.62, ry, rz: s * 0.6, color: c, seg: 5 });
    }
    for (let i = 0; i < 5; i++) b.box(0.3 - i * 0.045, 0.02, 0.3 - i * 0.045, { y: 1.42 + i * 0.2, color: c, r: 0 });
    b.cyl(0.018, 0.035, 0.34, { y: 2.62, color: c, seg: 7 });
    b.cyl(0.006, 0.006, 0.2, { y: 2.8, color: PAL.gold, finish: 'metal', seg: 5 });
  }),
  accordion: item('Accordion', 'textile', [0.4, 0.3, 0.2], ['#d83a4a', '#4a7fd0'], (b, c) => {
    for (const s of [-1, 1]) b.box(0.09, 0.28, 0.18, { x: s * 0.15, y: 0.15, color: c, r: 0.025, finish: 'gloss' });
    for (let i = 0; i < 6; i++) b.box(0.022, 0.26, 0.165, { x: -0.083 + i * 0.033, y: 0.15, color: i % 2 ? WHITE : INK, r: 0.004, seg: 1 });
    for (let i = 0; i < 6; i++) b.box(0.05, 0.03, 0.012, { x: 0.16, y: 0.05 + i * 0.04, z: 0.095, color: '#ffffff', r: 0 });
    for (let i = 0; i < 8; i++) b.sphere(0.011, { x: -0.17 + (i % 2) * 0.035, y: 0.07 + Math.floor(i / 2) * 0.05, z: 0.093, color: PAL.gold, seg: 5 });
  }, { mount: 'surface' }),
  baguettes: item('Basket of Baguettes', 'wood', [0.36, 0.52, 0.36], [WOOD.honey, '#d9b0a0'], (b, c) => {
    b.cyl(0.16, 0.12, 0.24, { y: 0.12, color: c, seg: 16 });
    for (const y of [0.06, 0.14, 0.22]) b.torus(0.13 + y * 0.15, 0.014, { y, rx: PI / 2, color: tint(c, -0.08), seg: 18 });
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257;
      b.capsule(0.034, 0.32, { x: Math.cos(a) * 0.075, y: 0.33, z: Math.sin(a) * 0.075, rz: -Math.cos(a) * 0.16, rx: Math.sin(a) * 0.16, color: '#e0a35a', finish: 'satin' });
      for (let k = 0; k < 3; k++) b.box(0.03, 0.008, 0.012, { x: Math.cos(a) * 0.095, y: 0.36 + k * 0.05, z: Math.sin(a) * 0.095 + 0.03, rz: 0.5, color: '#fff0cc', r: 0 });
    }
  }),
  poodle: item('Poodle', 'soft', [0.32, 0.66, 0.66], ['#ffffff', '#ffc9dc', '#8a7a8e'], (b, c) => {
    b.sphere(0.13, { y: 0.32, z: 0.05, sz: 1.25, color: c, finish: 'fabric', seg: 11 });
    b.sphere(0.09, { y: 0.31, z: -0.13, color: tint(c, -0.03), finish: 'fabric', seg: 9 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.cyl(0.02, 0.02, 0.24, { x: sx * 0.07, y: 0.14, z: sz * 0.11, color: tint(c, -0.05), seg: 6 });
      b.sphere(0.045, { x: sx * 0.07, y: 0.07, z: sz * 0.11, color: c, finish: 'fabric', seg: 8 });
    }
    b.sphere(0.085, { y: 0.48, z: 0.19, color: tint(c, -0.02), finish: 'fabric', seg: 10 });
    b.sphere(0.09, { y: 0.57, z: 0.16, color: c, finish: 'fabric', seg: 9 });
    for (const s of [-1, 1]) b.sphere(0.06, { x: s * 0.095, y: 0.47, z: 0.17, sy: 1.3, color: c, finish: 'fabric', seg: 8 });
    b.capsule(0.032, 0.06, { y: 0.45, z: 0.28, rx: PI / 2, color: tint(c, -0.02) });
    b.sphere(0.018, { y: 0.465, z: 0.335, color: EYE, finish: 'gloss', seg: 6 });
    eyes(b, 0.505, 0.265, 0.035, 0.013);
    b.cyl(0.012, 0.012, 0.14, { y: 0.42, z: -0.22, rx: -0.5, color: tint(c, -0.05), seg: 5 });
    b.sphere(0.05, { y: 0.5, z: -0.26, color: c, finish: 'fabric', seg: 8 });
  }),
};
void wheel;
