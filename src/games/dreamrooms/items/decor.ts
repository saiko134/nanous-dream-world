/** Decor: rugs, lamps, plants, textiles and wall pieces. */
import * as THREE from 'three';
import type { ItemDef } from '../itemTypes';
import { PAL, WOOD, flower, foliage, leaf, puff, tint, v3 } from './kit';
import { heartShape, starShape, roundRectShape } from '../../../three/builder';
import { SoftMaterial } from '../../../three/softMaterial';

function artPlane(w: number, h: number, tex: THREE.Texture, z: number, y: number) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new SoftMaterial({ map: tex }));
  m.position.set(0, y, z);
  m.name = 'art';
  m.receiveShadow = true;
  return m;
}

export const DECOR: Record<string, ItemDef> = {
  /* ---------------- rugs (flat, under everything) ---------------- */
  rugRound: {
    name: 'Round Rug',
    mat: 'textile',
    size: [1.7, 0.04, 1.7],
    mount: 'flat',
    colors: [PAL.blush, PAL.lilac, PAL.mint, PAL.butter],
    build(b, c) {
      b.cyl(0.85, 0.85, 0.025, { y: 0.0125, color: c, finish: 'fabric', seg: 40 });
      b.torus(0.72, 0.022, { y: 0.026, rx: Math.PI / 2, color: tint(c, 0.1), finish: 'fabric', seg: 40 });
      b.torus(0.5, 0.018, { y: 0.026, rx: Math.PI / 2, color: tint(c, -0.08), finish: 'fabric', seg: 36 });
      b.cyl(0.26, 0.26, 0.004, { y: 0.027, color: tint(c, 0.12), finish: 'fabric', seg: 28 });
    },
  },
  rugRect: {
    name: 'Rug',
    mat: 'textile',
    size: [2.1, 0.04, 1.4],
    mount: 'flat',
    colors: [PAL.peach, PAL.blush, PAL.lav, PAL.sage],
    build(b, c) {
      b.box(2.1, 0.025, 1.4, { y: 0.0125, color: c, r: 0.01, finish: 'fabric' });
      b.box(1.8, 0.006, 1.1, { y: 0.027, color: tint(c, 0.1), r: 0, finish: 'fabric' });
      b.box(1.6, 0.008, 0.9, { y: 0.03, color: tint(c, -0.06), r: 0, finish: 'fabric' });
      for (let i = 0; i < 4; i++) b.shape(heartShape(0.16), 0.008, { x: -0.45 + i * 0.3, y: 0.036, rx: -Math.PI / 2, color: tint(c, 0.14), finish: 'fabric', bevel: 0 });
      for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) b.box(0.07, 0.008, 0.012, { x: sx * 1.08, y: 0.006, z: -0.6 + i * 0.15, color: tint(c, 0.12), r: 0 });
    },
  },
  rugStar: {
    name: 'Star Rug',
    mat: 'textile',
    size: [1.7, 0.04, 1.7],
    mount: 'flat',
    colors: ['#4b3a8c', PAL.lilac, PAL.butter],
    build(b, c) {
      b.shape(starShape(0.86, 0.48, 5), 0.025, { y: 0.0125, rx: -Math.PI / 2, color: c, finish: 'fabric', bevel: 0.005 });
      b.shape(starShape(0.6, 0.33, 5), 0.01, { y: 0.03, rx: -Math.PI / 2, color: tint(c, 0.15), finish: 'fabric', bevel: 0 });
    },
  },
  bathMat: {
    name: 'Bath Mat',
    mat: 'textile',
    size: [0.9, 0.04, 0.55],
    mount: 'flat',
    colors: [PAL.mint, PAL.blush, PAL.lilac],
    build(b, c) {
      b.box(0.9, 0.03, 0.55, { y: 0.015, color: c, r: 0.012, finish: 'fabric' });
      for (let i = 0; i < 5; i++) b.box(0.8, 0.008, 0.04, { y: 0.032, z: -0.2 + i * 0.1, color: tint(c, 0.1), r: 0, finish: 'fabric' });
    },
  },

  /* ---------------- lamps & light ---------------- */
  tableLamp: {
    name: 'Table Lamp',
    mat: 'ceramic',
    size: [0.32, 0.56, 0.32],
    mount: 'surface',
    glow: true,
    light: '#ffd39a',
    colors: [PAL.blush, PAL.mint, PAL.lav, PAL.butter],
    build(b, c) {
      b.lathe([[0.001, 0], [0.11, 0.01], [0.13, 0.08], [0.1, 0.2], [0.04, 0.26], [0.03, 0.3]], { color: c, finish: 'gloss' });
      b.cyl(0.015, 0.015, 0.08, { y: 0.32, color: PAL.gold, finish: 'metal', seg: 6 });
      b.cyl(0.11, 0.16, 0.2, { y: 0.44, color: '#fff3d6', finish: 'glow', tag: 'glow', seg: 22, open: true });
      b.torus(0.16, 0.008, { y: 0.34, rx: Math.PI / 2, color: PAL.gold, finish: 'metal' });
    },
  },
  floorLamp: {
    name: 'Floor Lamp',
    mat: 'metal',
    size: [0.45, 1.75, 0.45],
    glow: true,
    light: '#ffd39a',
    colors: [PAL.gold, '#ffffff', PAL.blush],
    build(b, c) {
      b.cyl(0.18, 0.2, 0.04, { y: 0.02, color: c, finish: 'metal', seg: 20 });
      b.cyl(0.018, 0.018, 1.4, { y: 0.72, color: c, finish: 'metal', seg: 8 });
      b.cyl(0.14, 0.22, 0.32, { y: 1.55, color: '#fff3d6', finish: 'glow', tag: 'glow', seg: 22, open: true });
      b.torus(0.22, 0.01, { y: 1.39, rx: Math.PI / 2, color: c, finish: 'metal' });
      b.sphere(0.04, { y: 1.47, color: '#fff8e0', finish: 'glow', tag: 'glow', seg: 8 });
    },
  },
  deskLamp: {
    name: 'Desk Lamp',
    mat: 'metal',
    size: [0.3, 0.5, 0.3],
    mount: 'surface',
    glow: true,
    light: '#fff0c8',
    colors: [PAL.mint, PAL.rose, PAL.butter],
    build(b, c) {
      b.cyl(0.1, 0.11, 0.03, { y: 0.015, color: c, finish: 'gloss', seg: 18 });
      b.tube([v3(0, 0.02, 0), v3(0.02, 0.22, -0.04), v3(0.04, 0.4, 0.02)], 0.012, { color: c, finish: 'gloss' });
      b.sphere(0.1, { x: 0.06, y: 0.4, z: 0.06, rx: 0.9, color: c, finish: 'gloss', theta: [0, Math.PI / 2], seg: 16 });
      b.sphere(0.04, { x: 0.08, y: 0.37, z: 0.08, color: '#fff8e0', finish: 'glow', tag: 'glow', seg: 8 });
    },
  },
  candles: {
    name: 'Candles',
    mat: 'ceramic',
    size: [0.28, 0.3, 0.22],
    mount: 'surface',
    glow: true,
    light: '#ffb070',
    anim: 'flicker',
    colors: [PAL.cream, PAL.blush, PAL.lilac],
    build(b, c) {
      const hs = [0.24, 0.17, 0.12];
      hs.forEach((h, i) => {
        const x = -0.08 + i * 0.08;
        const z = i === 1 ? 0.05 : -0.02;
        b.cyl(0.035, 0.035, h, { x, y: h / 2, z, color: c, finish: 'satin', seg: 12 });
        b.cone(0.016, 0.06, { x, y: h + 0.04, z, color: '#ffcf6a', finish: 'glow', tag: 'flame', seg: 8 });
      });
      b.cyl(0.15, 0.15, 0.01, { y: 0.005, color: PAL.gold, finish: 'metal', seg: 20 });
    },
  },
  lantern: {
    name: 'Lantern',
    mat: 'metal',
    size: [0.3, 0.5, 0.3],
    mount: 'surface',
    glow: true,
    light: '#ffc27a',
    anim: 'flicker',
    colors: [PAL.gold, '#ffffff', PAL.mint],
    build(b, c) {
      b.cyl(0.12, 0.13, 0.04, { y: 0.02, color: c, finish: 'metal', seg: 6 });
      b.cyl(0.1, 0.1, 0.28, { y: 0.18, color: '#fff1c8', finish: 'glow', tag: 'glow', seg: 6 });
      for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2;
        b.box(0.015, 0.3, 0.015, { x: Math.cos(t) * 0.11, y: 0.18, z: Math.sin(t) * 0.11, color: c, finish: 'metal', r: 0 });
      }
      b.cone(0.14, 0.12, { y: 0.38, color: c, finish: 'metal', seg: 6 });
      b.torus(0.04, 0.01, { y: 0.46, color: c, finish: 'metal' });
    },
  },
  starLamp: {
    name: 'Star Lamp',
    mat: 'glass',
    size: [0.36, 0.48, 0.16],
    mount: 'surface',
    glow: true,
    light: '#fff0a8',
    anim: 'bob',
    colors: [PAL.butter, PAL.blush, PAL.lilac],
    build(b, c) {
      b.cyl(0.1, 0.12, 0.05, { y: 0.025, color: PAL.gold, finish: 'metal', seg: 16 });
      b.cyl(0.012, 0.012, 0.12, { y: 0.1, color: PAL.gold, finish: 'metal', seg: 6 });
      b.shape(starShape(0.17, 0.08, 5), 0.08, { y: 0.31, color: c, finish: 'glow', tag: 'glow', bevel: 0.025 });
    },
  },
  moonLamp: {
    name: 'Moon Lamp',
    mat: 'glass',
    size: [0.4, 0.46, 0.2],
    mount: 'surface',
    glow: true,
    light: '#fff2c8',
    colors: [PAL.butter, '#ffffff', PAL.lilac],
    build(b, c) {
      const s = new THREE.Shape();
      s.absarc(0, 0, 0.18, Math.PI * 0.25, Math.PI * 1.75, false);
      s.absarc(0.09, 0, 0.14, Math.PI * 1.65, Math.PI * 0.35, true);
      s.closePath();
      b.shape(s, 0.08, { y: 0.26, rz: -0.3, color: c, finish: 'glow', tag: 'glow', bevel: 0.03, curveSeg: 20 });
      b.box(0.24, 0.05, 0.14, { y: 0.025, color: WOOD.oak, r: 0.02 });
    },
  },
  crystalBall: {
    name: 'Crystal Ball',
    mat: 'glass',
    size: [0.3, 0.38, 0.3],
    mount: 'surface',
    glow: true,
    light: '#c9b4ff',
    anim: 'bob',
    colors: [PAL.lilac, PAL.sky, PAL.blush],
    build(b, c) {
      b.lathe([[0.001, 0], [0.12, 0.005], [0.13, 0.04], [0.07, 0.08], [0.09, 0.11]], { color: PAL.gold, finish: 'metal' });
      b.sphere(0.13, { y: 0.23, color: c, finish: 'glow', tag: 'glow', seg: 20 });
      b.sphere(0.05, { x: -0.04, y: 0.27, z: 0.08, color: '#ffffff', finish: 'gloss', seg: 8 });
    },
  },
  crystals: {
    name: 'Crystal Cluster',
    mat: 'glass',
    size: [0.4, 0.5, 0.4],
    mount: 'surface',
    glow: true,
    light: '#d9c6ff',
    colors: [PAL.lilac, PAL.blush, PAL.sky, PAL.mint],
    build(b, c) {
      const pts: [number, number, number, number][] = [
        [0, 0, 0.45, 0],
        [-0.1, 0.05, 0.32, -0.35],
        [0.11, -0.02, 0.3, 0.4],
        [0.02, 0.1, 0.24, 0.2],
        [-0.05, -0.1, 0.22, -0.25],
      ];
      for (const [x, z, h, t] of pts) {
        b.cyl(0.05, 0.06, h * 0.7, { x, y: h * 0.35, z, rz: t, color: c, finish: 'glow', tag: 'glow', seg: 6 });
        b.cone(0.05, h * 0.3, { x: x - Math.sin(t) * h * 0.85, y: h * 0.85 * Math.cos(t), z, rz: t, color: tint(c, 0.1), finish: 'glow', tag: 'glow', seg: 6 });
      }
      b.cyl(0.18, 0.2, 0.05, { y: 0.025, color: '#8b7aa8', finish: 'satin', seg: 9 });
    },
  },
  jellyLamp: {
    name: 'Jellyfish Lamp',
    mat: 'glass',
    size: [0.4, 0.8, 0.4],
    glow: true,
    light: '#b8e8ff',
    anim: 'bob',
    colors: [PAL.lilac, PAL.blush, PAL.sky],
    build(b, c) {
      b.sphere(0.2, { y: 0.6, color: c, finish: 'glow', tag: 'glow', theta: [0, Math.PI / 2], seg: 18 });
      for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2;
        b.tube([v3(Math.cos(t) * 0.12, 0.6, Math.sin(t) * 0.12), v3(Math.cos(t) * 0.14, 0.42, Math.sin(t) * 0.1), v3(Math.cos(t) * 0.09, 0.22, Math.sin(t) * 0.14)], 0.012, { color: tint(c, 0.1), finish: 'glow', tag: 'glow' });
      }
      b.cyl(0.12, 0.14, 0.05, { y: 0.025, color: PAL.gold, finish: 'metal', seg: 16 });
      b.cyl(0.008, 0.008, 0.4, { y: 0.22, color: PAL.gold, finish: 'metal', seg: 6 });
    },
  },
  candelabra: {
    name: 'Candelabra',
    mat: 'metal',
    size: [0.6, 1.6, 0.6],
    glow: true,
    light: '#ffc27a',
    anim: 'flicker',
    colors: [PAL.gold],
    build(b, c) {
      b.cyl(0.2, 0.24, 0.05, { y: 0.025, color: c, finish: 'metal', seg: 18 });
      b.lathe([[0.04, 0], [0.03, 0.5], [0.06, 0.6], [0.03, 0.7], [0.03, 1.2]], { y: 0.05, color: c, finish: 'metal' });
      b.torus(0.22, 0.02, { y: 1.25, rx: Math.PI / 2, color: c, finish: 'metal' });
      for (let i = 0; i < 5; i++) {
        const t = (i / 5) * Math.PI * 2;
        const x = Math.cos(t) * 0.22;
        const z = Math.sin(t) * 0.22;
        b.cyl(0.03, 0.03, 0.14, { x, y: 1.33, z, color: PAL.cream, seg: 10 });
        b.cone(0.016, 0.06, { x, y: 1.44, z, color: '#ffcf6a', finish: 'glow', tag: 'flame', seg: 8 });
      }
      b.cyl(0.03, 0.03, 0.2, { y: 1.38, color: PAL.cream, seg: 10 });
      b.cone(0.018, 0.07, { y: 1.52, color: '#ffcf6a', finish: 'glow', tag: 'flame', seg: 8 });
    },
  },

  /* ---------------- plants ---------------- */
  plantSmall: {
    name: 'Little Plant',
    mat: 'plant',
    size: [0.3, 0.42, 0.3],
    mount: 'surface',
    anim: 'sway',
    colors: [PAL.terracotta, PAL.blush, '#ffffff', PAL.mint],
    build(b, c) {
      b.lathe([[0.001, 0], [0.09, 0], [0.12, 0.16], [0.13, 0.17], [0.13, 0.19], [0.11, 0.19]], { color: c, finish: 'satin' });
      b.cyl(0.11, 0.11, 0.01, { y: 0.18, color: '#7a5640', seg: 16 });
      for (let i = 0; i < 6; i++) leaf(b, 0, 0.18, 0, 0.2, (i / 6) * Math.PI * 2, 0.75, PAL.leaf);
    },
  },
  plantBig: {
    name: 'Monstera',
    mat: 'plant',
    size: [0.7, 1.35, 0.7],
    anim: 'sway',
    colors: ['#ffffff', PAL.terracotta, PAL.blush, PAL.butter],
    build(b, c) {
      b.lathe([[0.001, 0], [0.18, 0], [0.24, 0.38], [0.26, 0.4], [0.26, 0.44], [0.22, 0.44]], { color: c, finish: 'satin' });
      b.cyl(0.22, 0.22, 0.01, { y: 0.42, color: '#7a5640', seg: 18 });
      const n = 9;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        const h = 0.55 + (i % 3) * 0.2;
        b.tube([v3(0, 0.42, 0), v3(Math.sin(t) * 0.12, 0.42 + h * 0.6, Math.cos(t) * 0.12), v3(Math.sin(t) * 0.25, 0.42 + h, Math.cos(t) * 0.25)], 0.012, { color: PAL.leafD });
        leaf(b, Math.sin(t) * 0.25, 0.42 + h, Math.cos(t) * 0.25, 0.42, t, 0.2, i % 2 ? PAL.leaf : PAL.leafD);
      }
    },
  },
  cactus: {
    name: 'Cactus',
    mat: 'plant',
    size: [0.24, 0.42, 0.24],
    mount: 'surface',
    colors: [PAL.blush, PAL.terracotta, '#ffffff'],
    build(b, c) {
      b.cyl(0.1, 0.08, 0.14, { y: 0.07, color: c, finish: 'satin', seg: 14 });
      b.capsule(0.065, 0.16, { y: 0.27, color: '#7ccf8a', finish: 'satin' });
      b.capsule(0.035, 0.06, { x: 0.08, y: 0.27, rz: -0.6, color: '#7ccf8a', finish: 'satin' });
      flower(b, 0, 0.4, 0, 0.04, PAL.rose);
    },
  },
  flowerVase: {
    name: 'Flower Vase',
    mat: 'ceramic',
    size: [0.28, 0.55, 0.28],
    mount: 'surface',
    anim: 'sway',
    colors: ['#ffffff', PAL.blush, PAL.lav, PAL.mint],
    build(b, c) {
      b.lathe([[0.001, 0], [0.07, 0], [0.11, 0.08], [0.1, 0.18], [0.05, 0.26], [0.06, 0.29]], { color: c, finish: 'gloss' });
      const cols = [PAL.rose, PAL.blush, PAL.butter, PAL.lav, PAL.rose];
      for (let i = 0; i < 5; i++) {
        const t = (i / 5) * Math.PI * 2;
        const x = Math.cos(t) * 0.07;
        const z = Math.sin(t) * 0.07;
        b.tube([v3(0, 0.26, 0), v3(x * 0.6, 0.38, z * 0.6), v3(x, 0.47 + (i % 2) * 0.04, z)], 0.007, { color: PAL.leafD });
        flower(b, x, 0.48 + (i % 2) * 0.04, z, 0.05, cols[i]);
      }
      leaf(b, 0, 0.32, 0, 0.12, 0.5, 0.4, PAL.leaf);
      leaf(b, 0, 0.32, 0, 0.12, 3.6, 0.4, PAL.leaf);
    },
  },
  flowerBucket: {
    name: 'Flower Bucket',
    mat: 'plant',
    size: [0.42, 0.72, 0.42],
    anim: 'sway',
    colors: [PAL.silver, PAL.mint, PAL.blush],
    build(b, c) {
      b.cyl(0.18, 0.15, 0.34, { y: 0.17, color: c, finish: 'metal', seg: 18 });
      b.torus(0.18, 0.015, { y: 0.34, rx: Math.PI / 2, color: tint(c, -0.1), finish: 'metal' });
      const cols = [PAL.rose, PAL.butter, PAL.blush, '#ffffff', PAL.lav, PAL.peach, PAL.rose];
      for (let i = 0; i < 7; i++) {
        const t = (i / 7) * Math.PI * 2;
        const x = Math.cos(t) * 0.1;
        const z = Math.sin(t) * 0.1;
        b.tube([v3(x * 0.3, 0.3, z * 0.3), v3(x, 0.6 + (i % 3) * 0.04, z)], 0.007, { color: PAL.leafD });
        flower(b, x, 0.62 + (i % 3) * 0.04, z, 0.06, cols[i]);
      }
    },
  },
  bonsai: {
    name: 'Bonsai',
    mat: 'plant',
    size: [0.4, 0.45, 0.3],
    mount: 'surface',
    anim: 'sway',
    colors: ['#3d6e8f', PAL.terracotta],
    build(b, c) {
      b.box(0.34, 0.08, 0.22, { y: 0.04, color: c, r: 0.02, finish: 'gloss' });
      b.tube([v3(0, 0.08, 0), v3(0.04, 0.18, 0), v3(-0.05, 0.26, 0), v3(0.02, 0.33, 0)], 0.025, { color: WOOD.walnut });
      foliage(b, 0.08, { x: -0.06, y: 0.32, color: '#e98fb0', n: 5 });
      foliage(b, 0.07, { x: 0.08, y: 0.36, color: '#f4a8c4', n: 5, seed: 7 });
    },
  },
  palm: {
    name: 'Palm',
    mat: 'plant',
    size: [0.9, 1.7, 0.9],
    anim: 'sway',
    colors: [PAL.terracotta, '#ffffff', PAL.sky],
    build(b, c) {
      b.cyl(0.22, 0.18, 0.4, { y: 0.2, color: c, finish: 'satin', seg: 18 });
      b.tube([v3(0, 0.38, 0), v3(0.05, 0.9, 0), v3(0.02, 1.35, 0)], 0.05, { color: '#b58a5e' });
      for (let i = 0; i < 7; i++) {
        const t = (i / 7) * Math.PI * 2;
        b.tube([v3(0.02, 1.35, 0), v3(Math.sin(t) * 0.3, 1.5, Math.cos(t) * 0.3), v3(Math.sin(t) * 0.5, 1.28, Math.cos(t) * 0.5)], 0.01, { color: PAL.leafD });
        leaf(b, Math.sin(t) * 0.3, 1.42, Math.cos(t) * 0.3, 0.55, t, -0.15, i % 2 ? PAL.leaf : PAL.leafD);
      }
    },
  },
  coral: {
    name: 'Coral',
    mat: 'plant',
    size: [0.45, 0.6, 0.45],
    anim: 'sway',
    colors: ['#ff9fb4', '#ffb38a', PAL.lilac],
    build(b, c) {
      const br = (x: number, z: number, h: number, t: number) => b.tube([v3(x * 0.3, 0.02, z * 0.3), v3(x, h * 0.6, z), v3(x + Math.sin(t) * 0.06, h, z + Math.cos(t) * 0.06)], 0.035, { color: c, finish: 'satin' });
      br(0, 0, 0.55, 0);
      br(0.12, 0.05, 0.42, 1.2);
      br(-0.12, 0.04, 0.38, -1.2);
      br(0.02, -0.12, 0.34, 2.6);
      for (const [x, y, z] of [[0, 0.55, 0.06], [0.18, 0.42, 0.11], [-0.18, 0.38, 0.08]] as const) b.sphere(0.045, { x, y, z, color: tint(c, 0.08), finish: 'satin', seg: 8 });
      b.cyl(0.18, 0.22, 0.06, { y: 0.03, color: '#efe2c8', seg: 10 });
    },
  },
  mushroom: {
    name: 'Mushroom Stool',
    mat: 'soft',
    size: [0.55, 0.5, 0.55],
    colors: ['#ff8fa8', PAL.lilac, PAL.butter],
    build(b, c) {
      b.cyl(0.12, 0.15, 0.3, { y: 0.15, color: '#fff6e8', finish: 'satin', seg: 16 });
      b.sphere(0.27, { y: 0.3, sy: 0.65, color: c, finish: 'satin', theta: [0, Math.PI / 2], seg: 22 });
      for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2;
        b.sphere(0.035, { x: Math.cos(t) * 0.17, y: 0.43, z: Math.sin(t) * 0.17, sy: 0.4, color: '#ffffff', seg: 8 });
      }
      b.sphere(0.04, { y: 0.48, sy: 0.4, color: '#ffffff', seg: 8 });
    },
  },

  /* ---------------- textiles & plush ---------------- */
  pillow: {
    name: 'Pillow',
    mat: 'textile',
    size: [0.55, 0.2, 0.36],
    mount: 'surface',
    colors: ['#ffffff', PAL.blush, PAL.lilac, PAL.butter],
    build(b, c) {
      puff(b, 0.54, 0.16, 0.34, { y: 0.09, color: c });
      b.box(0.56, 0.02, 0.36, { y: 0.09, color: tint(c, -0.06), r: 0.01, finish: 'fabric' });
    },
  },
  cushion: {
    name: 'Cushion',
    mat: 'textile',
    size: [0.36, 0.34, 0.16],
    mount: 'surface',
    colors: [PAL.butter, PAL.rose, PAL.mint, PAL.lav],
    build(b, c) {
      puff(b, 0.34, 0.32, 0.13, { y: 0.17, rx: -0.15, color: c });
      b.sphere(0.025, { y: 0.17, z: 0.07, color: tint(c, -0.15), seg: 6 });
    },
  },
  heartCushion: {
    name: 'Heart Cushion',
    mat: 'textile',
    size: [0.36, 0.34, 0.16],
    mount: 'surface',
    colors: [PAL.rose, PAL.blush, PAL.berry],
    build(b, c) {
      b.shape(heartShape(0.34), 0.08, { y: 0.19, rx: -0.15, color: c, finish: 'fabric', bevel: 0.04 });
    },
  },
  blanket: {
    name: 'Blanket',
    mat: 'textile',
    size: [0.5, 0.14, 0.36],
    mount: 'surface',
    colors: [PAL.lav, PAL.mint, PAL.peach, PAL.blush],
    build(b, c) {
      for (let i = 0; i < 3; i++) b.box(0.48, 0.04, 0.34, { y: 0.02 + i * 0.042, x: (i % 2) * 0.01, color: i % 2 ? tint(c, 0.08) : c, r: 0.018, finish: 'fabric' });
      for (let i = 0; i < 5; i++) b.box(0.012, 0.012, 0.06, { x: -0.2 + i * 0.1, y: 0.01, z: 0.2, color: tint(c, -0.1), r: 0 });
    },
  },
  teddy: {
    name: 'Teddy Bear',
    mat: 'soft',
    size: [0.34, 0.42, 0.3],
    mount: 'surface',
    colors: ['#d9a77c', PAL.blush, '#ffffff', PAL.lilac],
    build(b, c) {
      const d = tint(c, -0.08);
      b.sphere(0.12, { y: 0.13, sy: 1.05, color: c, finish: 'fabric', seg: 14 });
      b.sphere(0.07, { y: 0.15, z: 0.08, color: tint(c, 0.12), finish: 'fabric', seg: 10 });
      b.sphere(0.1, { y: 0.32, color: c, finish: 'fabric', seg: 14 });
      for (const sx of [-1, 1]) {
        b.sphere(0.04, { x: sx * 0.075, y: 0.41, color: d, finish: 'fabric', seg: 8 });
        b.sphere(0.045, { x: sx * 0.11, y: 0.06, z: 0.06, color: d, finish: 'fabric', seg: 8 });
        b.sphere(0.04, { x: sx * 0.13, y: 0.17, z: 0.03, color: d, finish: 'fabric', seg: 8 });
        b.sphere(0.012, { x: sx * 0.035, y: 0.34, z: 0.088, color: '#2a1f36', finish: 'gloss', seg: 6 });
      }
      b.sphere(0.04, { y: 0.3, z: 0.08, color: tint(c, 0.14), finish: 'fabric', seg: 8 });
      b.sphere(0.014, { y: 0.31, z: 0.115, color: '#2a1f36', finish: 'gloss', seg: 6 });
      b.box(0.1, 0.04, 0.03, { y: 0.24, z: 0.08, color: PAL.rose, r: 0.012, finish: 'satin' });
    },
  },
  catBed: {
    name: 'Cat Basket',
    mat: 'textile',
    size: [0.8, 0.3, 0.62],
    colors: [PAL.blush, PAL.lilac, PAL.mint],
    build(b, c) {
      b.cyl(0.38, 0.34, 0.22, { y: 0.11, sz: 0.78, color: '#d9b48a', finish: 'fabric', seg: 24 });
      b.torus(0.36, 0.06, { y: 0.22, rx: Math.PI / 2, sy: 0.78, color: tint('#d9b48a', 0.05), finish: 'fabric' });
      puff(b, 0.6, 0.1, 0.44, { y: 0.2, color: c });
      b.shape(heartShape(0.12), 0.02, { y: 0.14, z: 0.28, color: PAL.rose, finish: 'satin', bevel: 0.005 });
    },
  },
  zabuton: {
    name: 'Floor Cushion',
    mat: 'textile',
    size: [0.6, 0.12, 0.6],
    colors: [PAL.rose, PAL.sage, PAL.lav, '#3d6e8f'],
    build(b, c) {
      puff(b, 0.58, 0.11, 0.58, { y: 0.055, color: c });
      b.sphere(0.02, { y: 0.11, color: tint(c, -0.15), seg: 6 });
    },
  },
  towels: {
    name: 'Towels',
    mat: 'textile',
    size: [0.36, 0.2, 0.26],
    mount: 'surface',
    colors: [PAL.mint, PAL.blush, '#ffffff', PAL.lilac],
    build(b, c) {
      for (let i = 0; i < 3; i++) puff(b, 0.34 - i * 0.02, 0.06, 0.24, { y: 0.03 + i * 0.062, color: i === 1 ? '#ffffff' : c });
    },
  },

  /* ---------------- wall pieces ---------------- */
  frame: {
    name: 'Painting',
    mat: 'wood',
    size: [0.8, 0.62, 0.06],
    mount: 'wall',
    colors: [PAL.gold, WOOD.white, WOOD.oak, PAL.blush],
    build(b, c) {
      b.shape(roundRectShape(0.8, 0.62, 0.03), 0.05, { y: 0.31, color: c, finish: c === PAL.gold ? 'metal' : 'satin', bevel: 0.012 });
    },
    post(g, ctx) {
      // seed 0 = the player's featured Jewel Dreams picture (when they picked one)
      g.add(artPlane(0.66, 0.48, ctx.art(0), 0.046, 0.31));
    },
  },
  frameTall: {
    name: 'Portrait',
    mat: 'wood',
    size: [0.55, 0.75, 0.06],
    mount: 'wall',
    colors: [PAL.gold, WOOD.white, PAL.lilac],
    build(b, c) {
      b.shape(roundRectShape(0.55, 0.75, 0.25), 0.05, { y: 0.375, color: c, finish: c === PAL.gold ? 'metal' : 'satin', bevel: 0.012 });
    },
    post(g, ctx) {
      g.add(artPlane(0.42, 0.6, ctx.art(2), 0.046, 0.375));
    },
  },
  mirror: {
    name: 'Mirror',
    mat: 'glass',
    size: [0.7, 0.9, 0.06],
    mount: 'wall',
    colors: [PAL.gold, WOOD.white, PAL.blush],
    build(b, c) {
      b.torus(0.32, 0.035, { y: 0.45, sy: 1.3, color: c, finish: 'metal', seg: 36 });
      b.cyl(0.32, 0.32, 0.02, { y: 0.45, rx: Math.PI / 2, sz: 1.3, color: '#dfe9ff', finish: 'gloss', seg: 36 });
      b.box(0.06, 0.4, 0.004, { x: -0.1, y: 0.55, z: 0.014, rz: -0.5, color: '#ffffff', r: 0 });
    },
  },
  clock: {
    name: 'Wall Clock',
    mat: 'metal',
    size: [0.46, 0.46, 0.06],
    mount: 'wall',
    anim: 'spin',
    colors: [PAL.mint, PAL.blush, PAL.butter, '#ffffff'],
    build(b, c) {
      b.cyl(0.23, 0.23, 0.05, { y: 0.23, rx: Math.PI / 2, color: c, finish: 'gloss', seg: 32 });
      b.cyl(0.19, 0.19, 0.01, { y: 0.23, z: 0.026, rx: Math.PI / 2, color: '#fffaf0', seg: 32 });
      for (let i = 0; i < 12; i++) {
        const t = (i / 12) * Math.PI * 2;
        b.box(0.012, i % 3 ? 0.02 : 0.04, 0.006, { x: Math.sin(t) * 0.16, y: 0.23 + Math.cos(t) * 0.16, z: 0.033, rz: -t, color: '#3a2f55', r: 0 });
      }
      b.box(0.014, 0.1, 0.006, { y: 0.27, z: 0.036, color: '#3a2f55', r: 0, tag: 'hand' });
      b.box(0.01, 0.14, 0.006, { x: 0.05, y: 0.25, z: 0.038, rz: -1.0, color: PAL.berry, r: 0 });
    },
  },
  menuBoard: {
    name: 'Menu Board',
    mat: 'wood',
    size: [1.0, 0.75, 0.05],
    mount: 'wall',
    colors: ['#3a3548', '#2f4a3f'],
    build(b, c) {
      b.box(1.0, 0.75, 0.04, { y: 0.375, color: WOOD.oak, r: 0.02 });
      b.box(0.9, 0.65, 0.01, { y: 0.375, z: 0.022, color: c, r: 0.005 });
      for (let i = 0; i < 4; i++) {
        b.box(0.42, 0.025, 0.004, { x: -0.16, y: 0.56 - i * 0.12, z: 0.03, color: '#fff6e8', r: 0 });
        b.box(0.1, 0.025, 0.004, { x: 0.3, y: 0.56 - i * 0.12, z: 0.03, color: PAL.butter, r: 0 });
      }
      b.shape(heartShape(0.1), 0.006, { x: 0.3, y: 0.14, z: 0.03, color: PAL.rose, bevel: 0 });
    },
  },
  tvScreen: {
    name: 'TV',
    mat: 'metal',
    size: [1.15, 0.72, 0.12],
    mount: 'surface',
    glow: true,
    colors: ['#2b2438', '#ffffff'],
    build(b, c) {
      b.box(1.15, 0.66, 0.05, { y: 0.4, color: c, r: 0.03, finish: 'gloss' });
      b.box(1.06, 0.58, 0.01, { y: 0.4, z: 0.028, color: '#6a5ab0', finish: 'glow', tag: 'screen', r: 0 });
      b.box(0.3, 0.03, 0.18, { y: 0.015, color: c, r: 0.01 });
      b.cyl(0.02, 0.02, 0.07, { y: 0.06, color: c, seg: 8 });
    },
  },
  cinemaScreen: {
    name: 'Movie Screen',
    mat: 'textile',
    size: [2.4, 1.5, 0.08],
    mount: 'wall',
    glow: true,
    colors: [PAL.bord],
    build(b, c) {
      b.box(2.2, 1.24, 0.02, { y: 0.75, color: '#e9e4ff', finish: 'glow', tag: 'screen', r: 0 });
      for (const sx of [-1, 1]) {
        for (let i = 0; i < 4; i++) b.cyl(0.05, 0.05, 1.5, { x: sx * (1.12 + i * 0.05), y: 0.75, z: 0.03, color: tint(c, (i % 2) * 0.08), finish: 'fabric', seg: 8 });
      }
      b.box(2.4, 0.16, 0.08, { y: 1.5, color: c, r: 0.03, finish: 'fabric' });
      b.box(2.4, 0.04, 0.09, { y: 1.42, color: PAL.gold, r: 0.01, finish: 'metal' });
    },
  },
};
