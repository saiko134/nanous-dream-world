/**
 * The bosses, part by part. Only the photographer uses these models. Every part
 * looks at the camera (+Z) and turns around 0,0; parts.ts says how big it may be.
 */
import * as THREE from 'three';
import type { ModelBuilder } from '../../../three/builder';
import { mulberry32 } from '../../../core/util';
import { PI, V, craters, heartShape, lump, starShape, wool } from '../models';
import type { BossKind } from '../world';

type Make = (b: ModelBuilder) => void;
const GOLD = '#ffc93c';
const GOLD_L = '#fff0a6';
const STEEL = '#8d97bd';
const STEEL_L = '#f1f5ff';

/** the white of an eye that looks from under something */
function socket(b: ModelBuilder, x: number, y: number, z: number, r: number, rim: string, white = '#fffdf4') {
  b.torus(r * 1.04, r * 0.16, { x, y, z: z - 0.02, color: rim, finish: 'gloss', seg: 40 });
  b.sphere(r, { x, y, z, sz: 0.42, color: white, top: '#ffffff', finish: 'gloss', seg: 32 });
}
/** an iris with a glow in it */
function iris(b: ModelBuilder, r: number, dark: string, bright: string, slit = false) {
  b.sphere(r, { sz: 0.35, color: dark, finish: 'gloss', seg: 30 });
  b.torus(r * 0.72, r * 0.17, { z: r * 0.27, color: bright, finish: 'glow', seg: 30 });
  b.sphere(r * 0.46, { z: r * 0.26, sz: 0.4, sx: slit ? 0.42 : 1, sy: slit ? 1.4 : 1, color: '#150818', finish: 'gloss' });
  b.sphere(r * 0.24, { x: -r * 0.32, y: r * 0.4, z: r * 0.42, sz: 0.5, color: '#ffffff', finish: 'glow' });
  b.sphere(r * 0.11, { x: r * 0.34, y: -r * 0.34, z: r * 0.42, sz: 0.5, color: '#ffffff', finish: 'glow' });
}
/** rivets in a circle */
function rivets(b: ModelBuilder, n: number, R: number, r: number, z: number, y = 0, color = GOLD_L, from = 0) {
  for (let i = 0; i < n; i++) {
    const a = from + (i / n) * PI * 2;
    b.sphere(r, { x: Math.cos(a) * R, y: y + Math.sin(a) * R, z, sz: 0.6, color, finish: 'metal', seg: 12 });
  }
}
function paw(b: ModelBuilder, x: number, y: number, z: number, s: number, color: string, finish: 'gloss' | 'metal' | 'matte' = 'matte') {
  b.sphere(0.2 * s, { x, y, z, sz: 0.3, sy: 0.85, color, finish });
  for (const j of [-1.5, -0.5, 0.5, 1.5]) b.sphere(0.08 * s, { x: x + j * 0.14 * s, y: y + (0.27 - Math.abs(j) * 0.055) * s, z, sz: 0.35, color, finish });
}
const poly = (p: [number, number][]) => {
  const s = new THREE.Shape();
  p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
};

/* ------------------------------------------------ the vacuum cleaner */

const vacuum: Record<string, Make> = {
  body: (b) => {
    // exhausts behind the shoulders
    for (const k of [-1, 1]) {
      b.cyl(0.17, 0.15, 0.62, { x: k * 0.7, y: 0.98, z: -0.35, rz: -k * 0.34, color: STEEL, top: STEEL_L, finish: 'metal', seg: 32 });
      for (const j of [0, 1, 2]) b.torus(0.175, 0.03, { x: k * (0.63 + j * 0.055), y: 0.8 + j * 0.15, z: -0.35, rx: PI / 2, ry: k * 0.34, color: '#5a4a96', finish: 'satin', seg: 30 });
      b.torus(0.18, 0.045, { x: k * 0.81, y: 1.27, z: -0.35, rx: PI / 2, ry: k * 0.34, color: GOLD, finish: 'metal', seg: 32 });
      b.sphere(0.15, { x: k * 0.81, y: 1.27, z: -0.35, sy: 0.35, rz: -k * 0.34, color: '#ff7a2c', top: '#ffe27a', finish: 'glow' });
    }
    // the tank full of dust
    b.sphere(0.46, { y: 0.98, z: -0.05, color: '#7d7698', top: '#b9b3cf', finish: 'fabric', seg: 30 });
    const r = mulberry32(5);
    for (let i = 0; i < 26; i++) {
      const a = r() * PI * 2;
      const q = 0.3 + r() * 0.18;
      b.sphere(0.07 + r() * 0.07, { x: Math.cos(a) * q, y: 0.98 + Math.sin(a) * q, z: 0.12 + r() * 0.2, color: r() < 0.3 ? '#ff9cc4' : '#a49dc0', top: '#d8d4e6', finish: 'fabric', seg: 14 });
    }
    b.sphere(0.6, { y: 0.98, z: 0, color: '#8fe9ff', top: '#ffffff', finish: 'glass', seg: 48 });
    b.torus(0.6, 0.05, { y: 0.98, ry: PI / 2, color: GOLD, finish: 'metal', seg: 60 });
    b.sphere(0.12, { y: 1.55, z: 0, color: '#ff4f6f', top: '#ffb3c0', finish: 'gloss' });
    b.sphere(0.1, { x: -0.27, y: 1.24, z: 0.45, sx: 0.55, sy: 1.5, rz: -0.7, sz: 0.2, color: '#ffffff', finish: 'glow' });
    // the hull: three plates of enamel
    b.sphere(1.02, { sy: 0.9, y: -0.08, color: '#0a5c74', top: '#6df0e0', finish: 'gloss', seg: 72 });
    b.sphere(1.045, { sy: 0.9, y: -0.08, theta: [PI * 0.7, PI * 0.3], color: '#2a1c5a', top: '#5a46a8', finish: 'gloss', seg: 64 });
    b.torus(0.845, 0.06, { y: -0.63, rx: PI / 2, color: GOLD, finish: 'metal', seg: 64 });
    b.torus(0.6, 0.07, { y: 0.66, rx: PI / 2, color: GOLD, finish: 'metal', seg: 60 });
    // a dark visor, the headlights sit in it
    b.sphere(1.03, { sy: 0.9, y: -0.08, theta: [PI * 0.255, PI * 0.2], color: '#101b3c', top: '#27407c', finish: 'gloss', seg: 72 });
    for (const k of [-1, 1]) {
      socket(b, k * 0.42, 0.37, 0.95, 0.27, GOLD, '#fff3b0');
      // shoulders where the hoses are plugged in
      b.cyl(0.24, 0.27, 0.22, { x: k * 1.0, y: 0.02, z: 0.1, rz: PI / 2, color: '#5a46a8', top: '#9c86ec', finish: 'gloss', seg: 32 });
      b.torus(0.25, 0.05, { x: k * 1.1, y: 0.02, z: 0.1, ry: PI / 2, color: GOLD, finish: 'metal', seg: 32 });
      // a dial that is far in the red
      b.cyl(0.13, 0.13, 0.06, { x: k * 0.84, y: -0.24, z: 0.62, rx: PI / 2, ry: k * 0.7, color: '#fffaf0', finish: 'gloss', seg: 28 });
      b.torus(0.135, 0.028, { x: k * 0.845, y: -0.24, z: 0.635, ry: k * 0.8, color: GOLD, finish: 'metal', seg: 28 });
      b.box(0.02, 0.11, 0.02, { x: k * 0.875, y: -0.215, z: 0.66, rz: -k * 0.6, r: 0.008, color: '#e0244a' });
      // vents
      for (const j of [0, 1, 2]) b.capsule(0.022, 0.16, { x: k * 0.72, y: -0.52 - j * 0.075, z: 0.66 - j * 0.05, rz: PI / 2 + k * 0.25, ry: k * 0.5, color: '#120a30' });
    }
    b.sphere(0.075, { y: 0.4, z: 0.99, sz: 0.5, color: '#ff4f6f', top: '#ffc0cc', finish: 'gloss' });
    b.torus(0.085, 0.022, { y: 0.4, z: 0.99, color: GOLD, finish: 'metal', seg: 24 });
    // the mouth: lips, warning stripes and a dark hole
    b.sphere(0.6, { y: -0.3, z: 0.9, sz: 0.34, color: '#c2275c', top: '#ff8fb0', finish: 'gloss', seg: 56 });
    const n = 22;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2;
      b.box(0.13, 0.115, 0.05, { x: Math.cos(a) * 0.555, y: -0.3 + Math.sin(a) * 0.555, z: 1.04, rz: a + PI / 2 + 0.42, r: 0.018, color: i % 2 ? '#2a1636' : '#ffd23c', finish: 'gloss' });
    }
    b.torus(0.485, 0.05, { y: -0.3, z: 1.12, color: GOLD, finish: 'metal', seg: 56 });
    b.cyl(0.47, 0.47, 0.12, { y: -0.3, z: 1.05, rx: PI / 2, color: '#180624', finish: 'matte', seg: 48 });
    // ribs of the pipe behind it, deep in the dark
    for (const [r2, c] of [
      [0.4, '#3a1450'],
      [0.3, '#4c1a5e'],
      [0.2, '#64246a'],
    ] as const)
      b.torus(r2, 0.018, { y: -0.3, z: 1.115, color: c, finish: 'satin', seg: 44 });
  },
  fan: (b) => {
    for (let i = 0; i < 7; i++) {
      const s = new THREE.Shape();
      s.moveTo(0.05, -0.05);
      s.quadraticCurveTo(0.26, -0.13, 0.43, -0.06);
      s.quadraticCurveTo(0.46, 0.06, 0.38, 0.15);
      s.quadraticCurveTo(0.22, 0.07, 0.05, 0.06);
      b.shape(s, 0.03, { rz: (i / 7) * PI * 2, color: i % 2 ? '#7fb8ff' : '#c9b6ff', top: '#ffffff', finish: 'metal', bevel: 0.014 });
    }
    b.sphere(0.13, { z: 0.06, sz: 0.7, color: '#ff3f6a', top: '#ffb0c4', finish: 'gloss' });
    b.torus(0.13, 0.03, { z: 0.05, color: GOLD, finish: 'metal', seg: 28 });
  },
  jawU: (b) => jaw(b, 1),
  jawL: (b) => jaw(b, -1),
  eye: (b) => iris(b, 0.19, '#7a0a28', '#ff4f5f'),
  brow: (b) => {
    b.box(0.72, 0.19, 0.13, { rz: 0, r: 0.07, seg: 4, color: '#c2275c', top: '#ff8fb0', finish: 'gloss' });
    b.box(0.66, 0.045, 0.05, { y: -0.075, z: 0.06, r: 0.02, color: GOLD, finish: 'metal' });
    for (const k of [-1, 0, 1]) b.sphere(0.032, { x: k * 0.25, y: 0.03, z: 0.075, sz: 0.6, color: GOLD_L, finish: 'metal' });
  },
  seg: (b) => {
    b.sphere(0.235, { sy: 0.62, color: '#3d2f8c', top: '#a08cf6', finish: 'gloss', seg: 36 });
    b.torus(0.205, 0.045, { rx: PI / 2, y: 0.0, color: '#2a1c62', top: '#6a58c8', finish: 'satin', seg: 36 });
    b.sphere(0.05, { x: -0.1, y: 0.07, z: 0.18, sx: 1.6, sy: 0.5, sz: 0.4, color: '#e6dcff', finish: 'glow' });
  },
  claw: (b) => {
    // a nozzle with a brush for a mouth
    b.cyl(0.17, 0.2, 0.24, { y: 0.02, color: '#5a46a8', top: '#a08cf6', finish: 'gloss', seg: 32 });
    b.torus(0.19, 0.04, { y: -0.09, rx: PI / 2, color: GOLD, finish: 'metal', seg: 32 });
    const s = new THREE.Shape();
    s.moveTo(-0.17, 0.0);
    s.quadraticCurveTo(-0.24, -0.2, -0.44, -0.34);
    s.lineTo(-0.44, -0.5);
    s.lineTo(0.44, -0.5);
    s.lineTo(0.44, -0.34);
    s.quadraticCurveTo(0.24, -0.2, 0.17, 0.0);
    b.shape(s, 0.24, { y: -0.08, color: '#0a5c74', top: '#6df0e0', finish: 'gloss', bevel: 0.05 });
    b.box(0.96, 0.1, 0.36, { y: -0.56, r: 0.04, color: '#c2275c', top: '#ff8fb0', finish: 'gloss' });
    for (let i = 0; i < 7; i++) b.cone(0.055, 0.15, { x: (i - 3) * 0.137, y: -0.665, z: 0.08, rz: PI, color: STEEL, top: STEEL_L, finish: 'metal' });
    b.sphere(0.075, { y: -0.28, z: 0.2, sz: 0.5, color: '#ffd23c', top: '#fff6b8', finish: 'glow' });
    b.torus(0.085, 0.022, { y: -0.28, z: 0.2, color: GOLD, finish: 'metal', seg: 24 });
  },
  wheel: (b) => {
    b.cyl(0.34, 0.34, 0.16, { rx: PI / 2, color: '#251a4a', top: '#4a3a80', finish: 'satin', seg: 44 });
    for (let i = 0; i < 14; i++)
      b.box(0.07, 0.055, 0.17, { x: Math.cos((i / 14) * PI * 2) * 0.345, y: Math.sin((i / 14) * PI * 2) * 0.345, rz: (i / 14) * PI * 2 + PI / 2, r: 0.016, color: '#3d2f6e', finish: 'satin' });
    b.cyl(0.23, 0.23, 0.2, { rx: PI / 2, color: GOLD, top: GOLD_L, finish: 'metal', seg: 36 });
    b.cyl(0.18, 0.18, 0.22, { rx: PI / 2, color: '#c2275c', top: '#ff7fa4', finish: 'gloss', seg: 36 });
    for (let i = 0; i < 5; i++)
      b.box(0.055, 0.2, 0.03, { x: Math.cos((i / 5) * PI * 2) * 0.09, y: Math.sin((i / 5) * PI * 2) * 0.09, z: 0.115, rz: (i / 5) * PI * 2 + PI / 2, r: 0.02, color: GOLD_L, finish: 'metal' });
    b.sphere(0.06, { z: 0.13, sz: 0.6, color: STEEL_L, finish: 'metal' });
  },
};
/** half a shutter with steel teeth; it opens towards its pin */
function jaw(b: ModelBuilder, k: 1 | -1) {
  const s = new THREE.Shape();
  s.moveTo(-0.44, -0.03 * k);
  s.absarc(0, -0.46 * k, 0.45, k > 0 ? PI * 0.93 : -PI * 0.93, k > 0 ? PI * 0.07 : -PI * 0.07, k > 0);
  s.lineTo(0.45, -0.46 * k);
  s.lineTo(-0.45, -0.46 * k);
  s.closePath();
  b.shape(s, 0.07, { color: '#4b3a94', top: k > 0 ? '#9a86ea' : '#6c59bd', finish: 'gloss', bevel: 0.02 });
  b.box(0.86, 0.05, 0.09, { y: -0.43 * k, z: 0.03, r: 0.02, color: GOLD, finish: 'metal' });
  for (let i = 0; i < 6; i++)
    b.cone(0.072, 0.19, { x: (i - 2.5) * 0.143 + (k > 0 ? 0 : 0.0), y: (-0.46 - 0.07) * k, z: 0.03, rz: k > 0 ? PI : 0, sz: 0.7, color: STEEL, top: STEEL_L, finish: 'metal' });
  for (const j of [-0.22, 0, 0.22]) b.sphere(0.03, { x: j, y: -0.24 * k, z: 0.06, sz: 0.6, color: GOLD_L, finish: 'metal' });
}

/* ------------------------------------------------ the cucumber */

const SKIN = '#1f7a34';
const SKIN_L = '#9fe86c';
const cucumber: Record<string, Make> = {
  body: (b) => {
    b.capsule(0.78, 1.05, { color: SKIN, top: SKIN_L, finish: 'gloss', y: -0.14 });
    // light stripes and warts
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * PI * 2 + 0.2;
      b.capsule(0.05, 0.85, { x: Math.cos(a) * 0.75, y: 0.1, z: Math.sin(a) * 0.75, color: '#6cc84c', top: '#d6ff9c', finish: 'gloss' });
    }
    const r = mulberry32(11);
    for (let i = 0; i < 54; i++) {
      const a = r() * PI;
      const y = -0.1 + r() * 0.95;
      const R = y < 0.38 ? 0.785 : Math.sqrt(Math.max(0, 0.785 ** 2 - (y - 0.38) ** 2));
      if (Math.sin(a) > 0.62 && y < 0.62) continue;
      b.sphere(0.03 + r() * 0.024, { x: Math.cos(a) * R, y, z: Math.sin(a) * R, color: '#d6ff9c', finish: 'gloss', seg: 10 });
    }
    // the uniform: a blue coat with golden buttons
    b.cyl(0.835, 0.82, 0.62, { y: -0.56, color: '#1c2f7c', top: '#4a6cdc', finish: 'fabric', seg: 56 });
    b.sphere(0.82, { y: -0.87, sy: 0.66, theta: [PI / 2, PI / 2], color: '#141f52', top: '#1c2f7c', finish: 'fabric', seg: 56 });
    b.torus(0.835, 0.06, { y: -0.25, rx: PI / 2, color: GOLD, finish: 'metal', seg: 60 });
    b.torus(0.835, 0.08, { y: -0.86, rx: PI / 2, color: '#6d2a14', top: '#b0562c', finish: 'satin', seg: 60 });
    b.box(0.3, 0.24, 0.08, { y: -0.86, z: 0.87, r: 0.05, color: GOLD, finish: 'metal' });
    paw(b, 0, -0.9, 0.92, 0.42, '#8a4a08', 'gloss');
    for (const k of [-1, 1]) {
      const lapel = poly([
        [0, 0],
        [0.34, 0.06],
        [0.24, -0.34],
        [0.05, -0.5],
      ]);
      b.shape(lapel, 0.04, { x: k * 0.03, y: -0.26, z: 0.84, sx: k, color: '#c21f3c', top: '#ff6f7f', finish: 'fabric', bevel: 0.02 });
      for (const j of [0, 1]) b.sphere(0.042, { x: k * 0.13, y: -0.45 - j * 0.18, z: 0.88, sz: 0.6, color: GOLD, finish: 'metal' });
      // epaulettes with a fringe
      b.sphere(0.27, { x: k * 0.77, y: -0.22, z: 0.12, sy: 0.42, color: GOLD, top: GOLD_L, finish: 'metal', seg: 32 });
      for (let i = 0; i < 6; i++) b.capsule(0.028, 0.12, { x: k * (0.62 + i * 0.066), y: -0.36, z: 0.3 - i * 0.04, color: GOLD, finish: 'metal' });
      socket(b, k * 0.3, 0.42, 0.7, 0.235, k > 0 ? GOLD : '#174f22');
    }
    // the monocle has a chain
    b.torus(0.265, 0.035, { x: 0.3, y: 0.42, z: 0.77, color: GOLD, finish: 'metal', seg: 40 });
    b.tube([V(0.55, 0.36, 0.7), V(0.68, 0.08, 0.6), V(0.6, -0.16, 0.66)], 0.016, { color: GOLD, finish: 'metal' });
    // sash and medals
    b.tube([V(-0.62, -0.27, 0.62), V(-0.25, -0.46, 0.88), V(0.18, -0.66, 0.9), V(0.6, -0.8, 0.66)], 0.075, { color: '#c21f3c', top: '#ff6f7f', finish: 'fabric', seg: 40 });
    for (const [x, y, c, n] of [
      [-0.5, -0.5, '#ffd23c', 5],
      [-0.27, -0.66, '#9fdcff', 6],
      [0.4, -0.48, '#ffd23c', 5],
    ] as const) {
      b.box(0.09, 0.1, 0.02, { x, y: y + 0.09, z: 0.86, r: 0.01, color: x > 0 ? '#5a46a8' : '#ff6f7f' });
      b.shape(starShape(n, 0.1, 0.052), 0.035, { x, y: y - 0.02, z: 0.88, color: c, finish: 'metal', bevel: 0.012 });
    }
    // nose: a small gherkin
    b.capsule(0.1, 0.12, { y: 0.24, z: 0.84, rx: 0.5, color: '#4aa648', top: '#d6ff9c', finish: 'gloss' });
    // boots
    for (const k of [-1, 1]) {
      b.capsule(0.17, 0.12, { x: k * 0.32, y: -1.24, z: 0.12, color: '#1a1030', top: '#3d2f6e', finish: 'gloss' });
      b.sphere(0.21, { x: k * 0.34, y: -1.33, z: 0.3, sy: 0.6, sz: 1.2, color: '#1a1030', top: '#4a3a80', finish: 'gloss' });
      b.torus(0.17, 0.035, { x: k * 0.32, y: -1.14, z: 0.12, rx: PI / 2, color: GOLD, finish: 'metal', seg: 28 });
    }
  },
  cape: (b) => {
    const s = new THREE.Shape();
    s.moveTo(-0.62, 0.55);
    s.quadraticCurveTo(0, 0.68, 0.62, 0.55);
    s.quadraticCurveTo(1.05, -0.2, 1.3, -1.25);
    s.quadraticCurveTo(1.08, -1.12, 0.92, -1.42);
    s.quadraticCurveTo(0.66, -1.16, 0.44, -1.46);
    s.quadraticCurveTo(0.2, -1.18, 0, -1.48);
    s.quadraticCurveTo(-0.2, -1.18, -0.44, -1.46);
    s.quadraticCurveTo(-0.66, -1.16, -0.92, -1.42);
    s.quadraticCurveTo(-1.08, -1.12, -1.3, -1.25);
    s.quadraticCurveTo(-1.05, -0.2, -0.62, 0.55);
    b.shape(s, 0.08, { color: '#7a0c22', top: '#ff4f64', finish: 'fabric', bevel: 0.04, curveSeg: 24 });
    // folds, and a golden hem
    for (const k of [-1, 1])
      for (const [x, w] of [
        [0.3, 0.05],
        [0.66, 0.06],
        [0.98, 0.05],
      ] as const)
        b.tube([V(k * x * 0.5, 0.5, 0.05), V(k * x * 0.86, -0.4, 0.09), V(k * x * 1.12, -1.18, 0.07)], w, { color: '#a3142e', top: '#ff7a86', finish: 'fabric', seg: 30 });
    b.tube([V(-0.66, 0.5, 0.06), V(-1.02, -0.25, 0.07), V(-1.29, -1.22, 0.06)], 0.045, { color: GOLD, finish: 'metal', seg: 30 });
    b.tube([V(0.66, 0.5, 0.06), V(1.02, -0.25, 0.07), V(1.29, -1.22, 0.06)], 0.045, { color: GOLD, finish: 'metal', seg: 30 });
  },
  cap: (b) => {
    b.cyl(0.66, 0.7, 0.24, { y: -0.04, color: '#c21f3c', top: '#ff6f7f', finish: 'satin', seg: 56 });
    b.torus(0.69, 0.045, { y: 0.09, rx: PI / 2, color: GOLD, finish: 'metal', seg: 56 });
    b.torus(0.7, 0.045, { y: -0.15, rx: PI / 2, color: GOLD, finish: 'metal', seg: 56 });
    b.lathe(
      [
        [0.66, 0.05],
        [0.94, 0.36],
        [0.96, 0.46],
        [0.82, 0.56],
        [0.4, 0.62],
        [0.001, 0.63],
      ],
      { color: '#1c2f7c', top: '#5a7cf0', finish: 'fabric', seg: 60 },
    );
    b.torus(0.955, 0.032, { y: 0.42, rx: PI / 2, color: GOLD, finish: 'metal', seg: 64 });
    b.sphere(0.7, { y: -0.16, z: 0.24, sy: 0.14, sz: 1.06, color: '#0c1230', top: '#3a4a90', finish: 'gloss', seg: 48 });
    b.tube([V(-0.62, -0.08, 0.42), V(-0.3, -0.12, 0.72), V(0.3, -0.12, 0.72), V(0.62, -0.08, 0.42)], 0.035, { color: GOLD, finish: 'metal', seg: 30 });
    // the badge: a cat, crossed out
    b.shape(starShape(8, 0.27, 0.19), 0.06, { y: 0.24, z: 0.86, rx: -0.45, color: GOLD, finish: 'metal', bevel: 0.03 });
    b.sphere(0.12, { y: 0.24, z: 0.92, sz: 0.4, color: '#1a1030', finish: 'gloss' });
    for (const k of [-1, 1]) b.cone(0.05, 0.09, { x: k * 0.07, y: 0.35, z: 0.91, sz: 0.5, color: '#1a1030', finish: 'gloss' });
    b.capsule(0.022, 0.26, { y: 0.24, z: 0.985, rz: 0.78, color: '#ff3b52', finish: 'gloss' });
    // a feather that has seen better days
    b.capsule(0.07, 0.32, { x: 0.6, y: 0.68, z: 0.1, rz: -0.5, sz: 0.4, color: '#ffffff', top: '#ff8fb0', finish: 'fabric' });
  },
  stache: (b) => {
    for (const k of [-1, 1]) {
      b.tube([V(k * 0.02, 0.02, 0.05), V(k * 0.2, 0.07, 0.07), V(k * 0.42, -0.07, 0.04), V(k * 0.58, 0.02, 0), V(k * 0.55, 0.16, 0)], 0.072, {
        color: '#0d3a1a',
        top: '#2f7d3c',
        finish: 'gloss',
        seg: 40,
      });
      b.sphere(0.1, { x: k * 0.13, y: 0.03, z: 0.07, sx: 1.4, color: '#0d3a1a', top: '#2f7d3c', finish: 'gloss' });
      b.sphere(0.075, { x: k * 0.55, y: 0.17, color: '#2f7d3c', finish: 'gloss' });
    }
  },
  mouth: (b) => {
    b.sphere(0.22, { sy: 0.92, sz: 0.4, color: '#3a0a1c', finish: 'gloss', seg: 32 });
    b.sphere(0.14, { y: -0.1, z: 0.05, sy: 0.6, sz: 0.4, color: '#ff6f7f', finish: 'gloss' });
    b.box(0.26, 0.07, 0.05, { y: 0.13, z: 0.07, r: 0.02, color: '#fffaf0', finish: 'gloss' });
  },
  eye: (b) => iris(b, 0.135, '#6d1a08', '#ff9a2c'),
  brow: (b) => {
    b.capsule(0.08, 0.32, { rz: PI / 2, color: '#0d3a1a', top: '#2f7d3c', finish: 'fabric' });
    for (const x of [-0.14, 0, 0.14]) b.capsule(0.04, 0.09, { x, y: 0.06, rz: -0.6, color: '#0d3a1a', finish: 'fabric' });
  },
  arm: (b) => {
    // shoulder at 0,0; the glove hangs down
    b.tube([V(0, 0, 0), V(0.14, -0.3, 0.04), V(0.06, -0.62, 0.08)], 0.13, { color: '#1c2f7c', top: '#4a6cdc', finish: 'fabric', seg: 30 });
    b.sphere(0.15, { color: '#4a6cdc', finish: 'fabric' });
    b.cyl(0.18, 0.16, 0.16, { x: 0.06, y: -0.58, z: 0.08, rz: 0.15, color: '#c21f3c', top: '#ff6f7f', finish: 'fabric', seg: 30 });
    b.torus(0.17, 0.03, { x: 0.05, y: -0.51, z: 0.08, rx: PI / 2, color: GOLD, finish: 'metal', seg: 28 });
    b.sphere(0.2, { x: 0.06, y: -0.78, z: 0.1, color: '#fff6ea', top: '#ffffff', finish: 'satin', seg: 28 });
    for (const j of [-1, 0, 1]) b.sphere(0.08, { x: 0.06 + j * 0.11, y: -0.86, z: 0.24, color: '#ffffff', finish: 'satin' });
    b.sphere(0.08, { x: -0.12, y: -0.74, z: 0.2, color: '#ffffff', finish: 'satin' });
  },
  fork: (b) => {
    // the pickle fork of the regiment
    b.capsule(0.05, 1.0, { y: 0.12, color: '#6d2a14', top: '#b0562c', finish: 'gloss' });
    for (const y of [-0.42, 0.04, 0.6]) b.torus(0.06, 0.028, { y, rx: PI / 2, color: GOLD, finish: 'metal', seg: 24 });
    b.sphere(0.09, { y: -0.45, color: '#ff4f6f', top: '#ffc0cc', finish: 'gloss' });
    b.tube([V(-0.22, 1.3, 0), V(-0.22, 0.94, 0), V(-0.12, 0.76, 0), V(0.12, 0.76, 0), V(0.22, 0.94, 0), V(0.22, 1.3, 0)], 0.045, { color: STEEL, top: STEEL_L, finish: 'metal', seg: 50 });
    b.capsule(0.045, 0.5, { y: 0.98, color: STEEL, top: STEEL_L, finish: 'metal' });
    for (const x of [-0.22, 0, 0.22]) b.cone(0.07, 0.2, { x, y: 1.37, color: STEEL, top: STEEL_L, finish: 'metal' });
  },
  guard: (b) => {
    // a gherkin in uniform, much too eager
    b.capsule(0.22, 0.26, { y: -0.08, color: SKIN, top: SKIN_L, finish: 'gloss' });
    for (const [x, y] of [
      [-0.17, 0.1],
      [0.18, 0.16],
      [0.17, -0.14],
      [-0.19, -0.1],
    ] as const)
      b.sphere(0.022, { x, y, z: 0.12, color: '#d6ff9c', finish: 'gloss' });
    b.cyl(0.225, 0.22, 0.13, { y: -0.24, color: '#c21f3c', top: '#ff6f7f', finish: 'fabric', seg: 30 });
    b.sphere(0.27, { y: 0.17, theta: [0, PI / 2], sy: 0.9, color: STEEL, top: STEEL_L, finish: 'metal', seg: 32 });
    b.torus(0.265, 0.03, { y: 0.17, rx: PI / 2, color: GOLD, finish: 'metal', seg: 32 });
    b.cone(0.045, 0.15, { y: 0.46, color: GOLD, finish: 'metal' });
    for (const k of [-1, 1]) {
      b.sphere(0.075, { x: k * 0.09, y: 0.04, z: 0.2, sz: 0.5, color: '#fffdf8', finish: 'gloss' });
      b.sphere(0.04, { x: k * 0.08, y: 0.025, z: 0.24, sz: 0.5, color: '#2a1a3c', finish: 'gloss' });
      // little wings: how else would it fly
      b.sphere(0.17, { x: k * 0.29, y: -0.02, z: -0.1, sx: 0.85, sy: 0.5, sz: 0.15, rz: k * 0.5, color: '#fff6ea', top: '#ffffff', finish: 'satin' });
    }
    b.torus(0.045, 0.014, { y: -0.07, z: 0.23, arc: PI, color: '#174f22', finish: 'gloss', seg: 16 });
  },
};

/* ------------------------------------------------ the moon */

const moon: Record<string, Make> = {
  body: (b) => {
    b.add(lump(9, 0.045, 8), { color: '#d9741c', top: '#fff08c', finish: 'satin' });
    craters(
      b,
      [
        [-0.88, 0.14, 0.12],
        [0.9, 0.04, 0.1],
        [-0.74, -0.5, 0.16],
        [0.76, -0.46, 0.13],
        [-0.34, -0.86, 0.12],
        [0.4, -0.82, 0.15],
        [0.05, -0.93, 0.07],
        [0.72, 0.5, 0.11],
        [-0.7, 0.5, 0.09],
        [-0.96, -0.2, 0.07],
        [0.94, -0.24, 0.06],
      ],
      '#b45c18',
      '#ffe89a',
    );
    const r = mulberry32(3);
    for (let i = 0; i < 26; i++) {
      const a = r() * PI * 2;
      const q = 0.55 + r() * 0.36;
      const x = Math.cos(a) * q;
      const y = Math.sin(a) * q;
      b.sphere(0.018 + r() * 0.02, { x, y, z: Math.sqrt(Math.max(0, 1 - x * x - y * y)) * 0.99, sz: 0.5, color: r() < 0.5 ? '#c96a1c' : '#fff3b8', seg: 10 });
    }
    for (const k of [-1, 1]) {
      // bags under the eyes: he has not slept for four billion years
      b.torus(0.27, 0.055, { x: k * 0.36, y: 0.07, z: 0.95, arc: PI, rz: PI, color: '#c9721e', top: '#f0a84a', finish: 'satin', seg: 30 });
      b.torus(0.345, 0.032, { x: k * 0.37, y: 0.06, z: 0.9, arc: PI * 0.7, rz: PI * 1.15, color: '#c9721e', finish: 'satin', seg: 30 });
      socket(b, k * 0.36, 0.14, 0.97, 0.255, '#c9721e');
      b.sphere(0.19, { x: k * 0.68, y: -0.24, z: 0.7, sz: 0.32, sy: 0.72, color: '#ff7a5c', top: '#ffb08c' });
      for (const j of [0, 1]) b.capsule(0.014, 0.07, { x: k * (0.63 + j * 0.09), y: -0.23, z: 0.78 - j * 0.03, rz: -k * 0.3, color: '#d9482c' });
    }
    // a nose like a potato
    b.sphere(0.23, { y: -0.12, z: 1.03, sx: 1.12, color: '#e8923a', top: '#fff0a0', finish: 'satin', seg: 32 });
    for (const k of [-1, 1]) b.sphere(0.11, { x: k * 0.2, y: -0.18, z: 0.99, color: '#e8923a', top: '#ffd980', finish: 'satin' });
    b.sphere(0.05, { x: -0.08, y: -0.02, z: 1.24, sx: 1.4, sy: 0.7, sz: 0.4, color: '#ffffff', finish: 'glow' });
    // a plaster on his cheek
    b.box(0.3, 0.1, 0.03, { x: 0.63, y: -0.6, z: 0.6, rz: 0.6, ry: 0.6, rx: 0.5, r: 0.04, color: '#ffd0b0', finish: 'satin' });
    b.box(0.09, 0.1, 0.04, { x: 0.635, y: -0.6, z: 0.612, rz: 0.6, ry: 0.6, rx: 0.5, r: 0.01, color: '#fff0e4', finish: 'satin' });
  },
  lid: (b) => {
    // an eyelid with a very heavy brow on it; the pin is the middle of the eye
    b.sphere(0.275, { sz: 0.5, theta: [0, PI * 0.5], color: '#d9862c', top: '#ffd274', finish: 'satin', seg: 36 });
    b.torus(0.272, 0.024, { rx: PI / 2, sy: 0.5, color: '#a3521a', finish: 'satin', seg: 40 });
    b.capsule(0.082, 0.42, { y: 0.2, z: 0.14, rz: PI / 2, color: '#7a3c14', top: '#c9783a', finish: 'fabric' });
    for (const x of [-0.2, -0.08, 0.05, 0.18]) b.capsule(0.045, 0.1, { x, y: 0.26, z: 0.16, rz: -0.5, color: '#8f4a1c', finish: 'fabric' });
  },
  eye: (b) => iris(b, 0.145, '#2a1470', '#8f7aff'),
  shut: (b) => {
    // a lip to trip over
    b.tube([V(-0.36, -0.1, 0), V(-0.16, 0.06, 0.05), V(0.16, 0.06, 0.05), V(0.36, -0.1, 0)], 0.055, { color: '#7a2c1c', top: '#b84a30', finish: 'gloss', seg: 40 });
    b.sphere(0.2, { y: -0.1, sy: 0.42, sz: 0.5, color: '#c9562c', top: '#ff9a6a', finish: 'gloss' });
    for (const k of [-1, 1]) b.sphere(0.05, { x: k * 0.39, y: -0.12, color: '#c9721e' });
  },
  open: (b) => {
    b.sphere(0.37, { sy: 0.88, sz: 0.4, color: '#c9562c', top: '#ff9a6a', finish: 'gloss', seg: 40 });
    b.sphere(0.32, { sy: 0.86, sz: 0.42, z: 0.03, color: '#33081c', finish: 'gloss', seg: 40 });
    b.sphere(0.2, { y: -0.15, z: 0.1, sy: 0.55, sz: 0.4, color: '#ff6f7f', top: '#ff9cac', finish: 'gloss' });
    for (const [x, s] of [
      [-0.13, 1],
      [0.02, 1.15],
      [0.16, 0.8],
    ] as const)
      b.box(0.12 * s, 0.13 * s, 0.06, { x, y: 0.18, z: 0.12, r: 0.035, color: '#fff3d0', finish: 'gloss' });
    b.box(0.12, 0.11, 0.05, { x: -0.1, y: -0.22, z: 0.15, r: 0.03, color: '#ffd23c', finish: 'metal' });
  },
  cap: (b) => {
    b.sphere(0.88, { y: 0.02, sy: 0.92, theta: [0, PI / 2], color: '#33209c', top: '#9c86ff', finish: 'fabric', seg: 56 });
    for (const [x, y, z, s] of [
      [-0.42, 0.4, 0.62, 0.13],
      [0.36, 0.34, 0.7, 0.15],
      [-0.02, 0.62, 0.46, 0.12],
      [0.04, 0.24, 0.88, 0.09],
      [-0.7, 0.2, 0.46, 0.09],
      [0.66, 0.56, 0.2, 0.08],
    ] as const)
      b.shape(starShape(5, s, s * 0.48), 0.03, { x, y, z, rx: -0.5, ry: x * 0.8, color: '#ffd23c', top: '#fff6b8', finish: 'metal', bevel: 0.012 });
    // stitches
    for (let i = 0; i < 12; i++) b.capsule(0.014, 0.05, { x: Math.cos((i / 12) * PI) * 0.87, y: 0.13, z: Math.sin((i / 12) * PI) * 0.87, color: '#d6ccff' });
    const r = mulberry32(8);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * PI * 2;
      b.sphere(0.15 + r() * 0.035, { x: Math.cos(a) * 0.87, y: -0.05 + (r() - 0.5) * 0.04, z: Math.sin(a) * 0.87, color: '#e6dcf4', top: '#ffffff', finish: 'fabric', seg: 18 });
    }
  },
  tip: (b) => {
    // hangs down from its pin, with a bell that nobody asked for
    b.tube([V(0, 0.08, 0), V(0.06, -0.2, 0.02), V(0.0, -0.46, 0.04)], 0.18, { color: '#4a34bc', top: '#8a74f4', finish: 'fabric', seg: 36 });
    b.sphere(0.19, { y: 0.06, color: '#8a74f4', finish: 'fabric' });
    b.sphere(0.21, { y: -0.6, z: 0.04, color: '#e6dcf4', top: '#ffffff', finish: 'fabric' });
    const r = mulberry32(2);
    for (let i = 0; i < 18; i++) {
      const a = r() * PI * 2;
      const q = 0.1 + r() * 0.1;
      b.sphere(0.075, { x: Math.cos(a) * q, y: -0.6 + Math.sin(a) * q, z: 0.14 + r() * 0.06, color: '#efe8fb', top: '#ffffff', finish: 'fabric', seg: 12 });
    }
  },
  hand: (b) => {
    // a fist made of thundercloud
    b.sphere(0.3, { color: '#6b74c4', top: '#dbe4ff', finish: 'fabric', seg: 30 });
    for (const [x, y, z, s] of [
      [-0.24, 0.06, 0.02, 0.2],
      [0.24, 0.04, 0, 0.21],
      [-0.1, 0.22, 0, 0.19],
      [0.14, 0.22, -0.02, 0.17],
      [-0.16, -0.18, 0.02, 0.19],
      [0.16, -0.17, 0.04, 0.19],
    ] as const)
      b.sphere(s, { x, y, z, color: '#7f89d6', top: '#eef3ff', finish: 'fabric', seg: 24 });
    for (const x of [-0.24, -0.08, 0.08, 0.24]) b.sphere(0.105, { x, y: -0.1, z: 0.27, sy: 1.2, color: '#8f99e2', top: '#ffffff', finish: 'fabric', seg: 20 });
    b.sphere(0.11, { x: 0.3, y: 0.06, z: 0.24, sx: 1.3, color: '#a5b0f0', top: '#ffffff', finish: 'fabric', seg: 20 });
  },
  star: (b) => {
    b.shape(starShape(5, 0.24, 0.125), 0.12, { color: '#ffa51c', top: '#fff6a0', finish: 'gloss', bevel: 0.05 });
    for (const k of [-1, 1]) {
      b.sphere(0.035, { x: k * 0.06, y: 0.0, z: 0.13, sy: 1.3, color: '#5a2408', finish: 'gloss' });
      b.capsule(0.014, 0.05, { x: k * 0.065, y: 0.065, z: 0.13, rz: PI / 2 + k * 0.5, color: '#5a2408' });
    }
  },
  lamp: (b) => {
    // a crescent on a string
    b.capsule(0.012, 0.32, { y: 0.0, color: GOLD, finish: 'metal' });
    const m = new THREE.Shape();
    m.absarc(0, 0, 0.17, PI * 0.3, PI * 1.7, false);
    m.absarc(0.09, 0, 0.14, PI * 1.6, PI * 0.4, true);
    b.shape(m, 0.06, { x: 0.03, y: -0.38, color: '#ffb52e', top: '#fff6b8', finish: 'gloss', bevel: 0.025 });
  },
};

/* ------------------------------------------------ the bulldog */

const FUR = '#a5642c';
const FUR_L = '#f6c88c';
const woof: Record<string, Make> = {
  ship: (b) => {
    // an airship the shape of a barrel, with a shark's grin painted on
    b.lathe(
      [
        [0.001, -1.24],
        [0.34, -1.2],
        [0.72, -1.02],
        [1.0, -0.7],
        [1.12, -0.32],
        [1.08, 0.0],
        [1.0, 0.1],
        [0.001, 0.08],
      ],
      { color: '#7a0f28', top: '#ff5a6a', finish: 'gloss', seg: 72 },
    );
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * PI * 2 + 0.11;
      b.tube(
        [
          V(Math.cos(a) * 0.36, -1.2, Math.sin(a) * 0.36),
          V(Math.cos(a) * 0.74, -1.02, Math.sin(a) * 0.74),
          V(Math.cos(a) * 1.02, -0.7, Math.sin(a) * 1.02),
          V(Math.cos(a) * 1.135, -0.32, Math.sin(a) * 1.135),
          V(Math.cos(a) * 1.09, 0.02, Math.sin(a) * 1.09),
        ],
        0.016,
        { color: '#5a0a1e', finish: 'gloss', seg: 26 },
      );
    }
    b.torus(1.06, 0.11, { y: 0.09, rx: PI / 2, color: GOLD, top: GOLD_L, finish: 'metal', seg: 72 });
    b.torus(1.13, 0.05, { y: -0.3, rx: PI / 2, color: GOLD, finish: 'metal', seg: 72 });
    for (let i = 0; i < 18; i++) b.sphere(0.035, { x: Math.cos((i / 18) * PI * 2) * 1.16, y: 0.1, z: Math.sin((i / 18) * PI * 2) * 1.16, color: STEEL_L, finish: 'metal', seg: 12 });
    // the grin
    const grin = new THREE.Shape();
    grin.moveTo(-0.72, 0.06);
    grin.quadraticCurveTo(0, -0.3, 0.72, 0.06);
    grin.quadraticCurveTo(0.42, -0.5, 0, -0.52);
    grin.quadraticCurveTo(-0.42, -0.5, -0.72, 0.06);
    b.shape(grin, 0.06, { y: -0.5, z: 1.16, rx: 0.42, color: '#2a0616', finish: 'satin', bevel: 0.02, curveSeg: 24 });
    for (let i = 0; i < 8; i++) {
      const u = (i - 3.5) / 3.5;
      b.cone(0.075, 0.18, { x: u * 0.52, y: -0.66 + u * u * 0.17, z: 1.22, rz: PI + u * 0.35, rx: 0.4, sz: 0.5, color: '#ffffff', finish: 'gloss' });
      b.cone(0.06, 0.14, { x: u * 0.4, y: -0.9 + u * u * 0.2, z: 1.16, rz: u * 0.35, rx: 0.4, sz: 0.5, color: '#ffffff', finish: 'gloss' });
    }
    // portholes
    for (const k of [-1, 1])
      for (const [x, z] of [
        [0.62, 1.02],
        [0.92, 0.78],
      ] as const) {
        b.cyl(0.115, 0.115, 0.07, { x: k * x, y: -0.13, z, rx: PI / 2, ry: 0, color: '#123a6a', top: '#7fd4ff', finish: 'gloss', seg: 28 });
        b.torus(0.12, 0.035, { x: k * x, y: -0.13, z: z + 0.03, color: GOLD, finish: 'metal', seg: 28 });
      }
    paw(b, 0, -0.17, 1.13, 0.62, '#fff6ea', 'gloss');
    // the guns
    for (const k of [-1, 1]) {
      b.cyl(0.13, 0.15, 0.36, { x: k * 0.56, y: -1.06, z: 0.72, rx: 0.5, color: '#2a1c5a', top: '#7a66c2', finish: 'metal', seg: 32 });
      b.torus(0.135, 0.04, { x: k * 0.56, y: -1.21, z: 0.8, rx: PI / 2 + 0.5, color: GOLD, finish: 'metal', seg: 28 });
      b.sphere(0.1, { x: k * 0.56, y: -1.22, z: 0.82, sy: 0.4, color: '#0c0616' });
    }
  },
  pod: (b) => {
    // from the hull to the engine: the pin is where it joins
    const w = new THREE.Shape();
    w.moveTo(-0.25, 0.14);
    w.quadraticCurveTo(0.3, 0.26, 0.62, 0.12);
    w.lineTo(0.62, -0.12);
    w.quadraticCurveTo(0.3, -0.2, -0.25, -0.16);
    b.shape(w, 0.1, { color: '#7a0f28', top: '#ff6f7f', finish: 'gloss', bevel: 0.04 });
    b.lathe(
      [
        [0.001, -0.34],
        [0.14, -0.28],
        [0.24, -0.06],
        [0.24, 0.12],
        [0.17, 0.26],
        [0.001, 0.3],
      ],
      { x: 0.68, z: 0.06, color: '#2a1c5a', top: '#8f7ae0', finish: 'gloss', seg: 36 },
    );
    b.torus(0.235, 0.035, { x: 0.68, z: 0.06, y: 0.1, rx: PI / 2, color: GOLD, finish: 'metal', seg: 36 });
    b.sphere(0.09, { x: 0.68, y: 0.32, z: 0.06, color: '#ff4f6f', top: '#ffc0cc', finish: 'gloss' });
    b.shape(starShape(5, 0.1, 0.05), 0.02, { x: 0.68, y: -0.05, z: 0.3, color: GOLD_L, finish: 'metal', bevel: 0.01 });
  },
  head: (b) => {
    // jowls, wrinkles and a very bad mood
    b.sphere(0.8, { y: 0.14, sx: 1.12, sy: 0.92, color: FUR, top: FUR_L, finish: 'fabric', seg: 56 });
    const blaze = new THREE.Shape();
    blaze.moveTo(-0.1, -0.3);
    blaze.quadraticCurveTo(-0.16, 0.2, -0.05, 0.5);
    blaze.quadraticCurveTo(0, 0.56, 0.05, 0.5);
    blaze.quadraticCurveTo(0.16, 0.2, 0.1, -0.3);
    b.shape(blaze, 0.05, { y: 0.24, z: 0.76, rx: -0.16, color: '#fff1dc', finish: 'fabric', bevel: 0.03 });
    for (const k of [-1, 1]) {
      // cheeks that hang down over everything
      b.sphere(0.4, { x: k * 0.32, y: -0.16, z: 0.52, sy: 0.92, sz: 0.82, color: '#f3dcc0', top: '#fffaf0', finish: 'fabric', seg: 36 });
      b.sphere(0.24, { x: k * 0.6, y: -0.3, z: 0.4, sy: 1.1, color: '#ecd0ae', top: '#fff1dc', finish: 'fabric', seg: 28 });
      for (const [x, y] of [
        [0.24, -0.16],
        [0.36, -0.24],
        [0.4, -0.1],
      ] as const)
        b.sphere(0.024, { x: k * x, y, z: 0.84 - x * 0.1, color: '#6d3a18', seg: 10 });
      // wrinkles over the eyes
      for (const j of [0, 1])
        b.tube([V(k * 0.12, 0.58 + j * 0.11, 0.7 - j * 0.09), V(k * 0.34, 0.66 + j * 0.1, 0.62 - j * 0.09), V(k * 0.58, 0.58 + j * 0.09, 0.48 - j * 0.08)], 0.045, {
          color: '#8a4f20',
          top: '#d99a58',
          finish: 'fabric',
          seg: 26,
        });
      socket(b, k * 0.36, 0.32, 0.78, 0.215, '#6d3a18');
      // a scar on one of them
      if (k > 0) for (const j of [0, 1, 2]) b.capsule(0.016, 0.08, { x: 0.66, y: 0.24 - j * 0.08, z: 0.56 + j * 0.01, rz: PI / 2 + 0.3, color: '#ffe0cc' });
    }
    b.sphere(0.2, { y: 0.1, z: 0.88, sx: 1.3, sy: 0.82, color: '#1a0f1e', top: '#5a4458', finish: 'gloss', seg: 32 });
    for (const k of [-1, 1]) b.sphere(0.05, { x: k * 0.11, y: 0.05, z: 1.0, sz: 0.5, color: '#07030a' });
    b.sphere(0.055, { x: -0.07, y: 0.19, z: 1.0, sx: 1.7, sy: 0.6, sz: 0.4, color: '#ffffff', finish: 'glow' });
    b.capsule(0.02, 0.14, { y: -0.12, z: 0.88, color: '#4a2410' });
  },
  jaw: (b) => {
    // the pin is the hinge; two teeth stick out, as they should
    b.sphere(0.46, { y: -0.12, sy: 0.72, sz: 0.7, color: '#8a4f20', top: '#f0c090', finish: 'fabric', seg: 40 });
    b.sphere(0.38, { y: 0.0, z: 0.14, sy: 0.5, sz: 0.7, color: '#4a0a1c', finish: 'gloss', seg: 36 });
    b.sphere(0.24, { y: -0.03, z: 0.3, sy: 0.4, sz: 0.7, color: '#ff6f8f', top: '#ffa0b4', finish: 'gloss' });
    for (const k of [-1, 1]) b.cone(0.085, 0.25, { x: k * 0.3, y: 0.08, z: 0.28, rz: -k * 0.12, color: '#fff3d0', top: '#ffffff', finish: 'gloss' });
    for (const x of [-0.12, 0, 0.12]) b.box(0.09, 0.08, 0.06, { x, y: 0.02, z: 0.42, r: 0.025, color: '#fff6e0', finish: 'gloss' });
    // spiked collar underneath
    b.torus(0.42, 0.07, { y: -0.36, rx: PI / 2, sy: 0.8, color: '#1c2f7c', top: '#5a7cf0', finish: 'satin', seg: 44 });
    for (const x of [-0.3, -0.1, 0.1, 0.3]) b.cone(0.05, 0.13, { x, y: -0.36, z: 0.38 - Math.abs(x) * 0.25, rx: PI / 2 - 0.4, color: STEEL_L, finish: 'metal' });
  },
  ear: (b) => {
    const s = new THREE.Shape();
    s.moveTo(-0.14, 0.1);
    s.quadraticCurveTo(0.2, 0.16, 0.36, -0.1);
    s.quadraticCurveTo(0.46, -0.5, 0.26, -0.78);
    s.quadraticCurveTo(0.06, -0.72, -0.02, -0.4);
    b.shape(s, 0.12, { color: '#5a2f10', top: '#a5642c', finish: 'fabric', bevel: 0.05 });
    b.sphere(0.13, { x: 0.23, y: -0.36, z: 0.09, sy: 2, sz: 0.2, color: '#e89a8a', top: '#ffc4b4' });
  },
  hat: (b) => {
    b.lathe(
      [
        [0.001, 0.5],
        [0.34, 0.46],
        [0.54, 0.24],
        [0.6, 0.0],
        [0.001, -0.06],
      ],
      { z: -0.1, color: '#152560', top: '#3f5cc8', finish: 'fabric', seg: 48 },
    );
    const brim = new THREE.Shape();
    brim.moveTo(-0.9, -0.2);
    brim.quadraticCurveTo(-0.62, 0.5, 0, 0.5);
    brim.quadraticCurveTo(0.62, 0.5, 0.9, -0.2);
    brim.quadraticCurveTo(0, 0.12, -0.9, -0.2);
    b.shape(brim, 0.14, { z: 0.34, rx: -0.1, color: '#152560', top: '#5a78e8', finish: 'fabric', bevel: 0.06, curveSeg: 26 });
    b.tube([V(-0.9, -0.19, 0.46), V(-0.6, 0.36, 0.42), V(0, 0.53, 0.38), V(0.6, 0.36, 0.42), V(0.9, -0.19, 0.46)], 0.045, { color: GOLD, finish: 'metal', seg: 60 });
    // crossed bones under a paw
    for (const k of [-1, 1]) {
      b.capsule(0.04, 0.34, { y: 0.14, z: 0.5, rz: k * 0.9, color: '#fff6ea', finish: 'gloss' });
      for (const q of [-1, 1])
        for (const j of [-1, 1])
          b.sphere(0.05, {
            x: -Math.sin(k * 0.9) * q * 0.22 + j * 0.028 * Math.cos(k * 0.9),
            y: 0.14 + Math.cos(k * 0.9) * q * 0.22 + j * 0.028 * Math.sin(k * 0.9),
            z: 0.5,
            color: '#fff6ea',
            finish: 'gloss',
            seg: 14,
          });
    }
    b.sphere(0.13, { y: 0.16, z: 0.52, sz: 0.6, color: '#fffdf8', finish: 'gloss' });
    for (const k of [-1, 1]) b.sphere(0.034, { x: k * 0.048, y: 0.17, z: 0.6, sz: 0.4, color: '#1a0f1e' });
    b.capsule(0.08, 0.4, { x: -0.5, y: 0.5, z: 0.1, rz: 0.8, sz: 0.5, color: '#ff4f6f', top: '#ffd0a0', finish: 'fabric' });
  },
  eye: (b) => iris(b, 0.13, '#5a2408', '#ffb02c'),
  brow: (b) => {
    b.capsule(0.085, 0.34, { rz: PI / 2, color: '#4a2410', top: '#8a4f20', finish: 'fabric' });
    for (const x of [-0.18, -0.05, 0.08, 0.2]) b.capsule(0.04, 0.1, { x, y: 0.06, rz: -0.5, color: '#5a2f10', finish: 'fabric' });
  },
  paw: (b) => {
    b.sphere(0.22, { sx: 1.12, sy: 0.85, color: FUR, top: '#fff1dc', finish: 'fabric', seg: 28 });
    for (const x of [-0.14, 0, 0.14]) {
      b.sphere(0.1, { x, y: -0.09, z: 0.15, color: '#fff1dc', finish: 'fabric', seg: 18 });
      b.cone(0.028, 0.09, { x, y: -0.16, z: 0.22, rz: PI, color: '#3a2c4c', finish: 'gloss' });
    }
  },
  flag: (b) => {
    b.capsule(0.03, 1.05, { y: 0.46, color: '#6d2a14', top: '#b0562c', finish: 'gloss' });
    b.sphere(0.06, { y: 1.02, color: GOLD, finish: 'metal' });
    const s = new THREE.Shape();
    s.moveTo(0.02, 0.96);
    s.quadraticCurveTo(0.3, 1.04, 0.52, 0.92);
    s.quadraticCurveTo(0.74, 0.82, 0.98, 0.92);
    s.lineTo(0.84, 0.68);
    s.lineTo(0.98, 0.46);
    s.quadraticCurveTo(0.74, 0.38, 0.52, 0.46);
    s.quadraticCurveTo(0.3, 0.56, 0.02, 0.48);
    b.shape(s, 0.03, { color: '#1a0f2e', top: '#4a3a80', finish: 'fabric', bevel: 0.015 });
    b.capsule(0.035, 0.24, { x: 0.45, y: 0.71, z: 0.03, rz: PI / 2 - 0.4, color: '#fff6ea', finish: 'satin' });
    for (const q of [-1, 1]) for (const j of [-1, 1]) b.sphere(0.045, { x: 0.45 + q * 0.13 + j * 0.02, y: 0.71 + q * 0.055 - j * 0.035, z: 0.03, color: '#fff6ea', finish: 'satin', seg: 12 });
  },
};

/* ------------------------------------------------ the kraken */

const kraken: Record<string, Make> = {
  head: (b) => {
    // a giant ball of wool that has wound itself up
    b.within(0.98, [0, 0.36, -0.05], (q) => wool(q as ModelBuilder, '#c46cff', '#5a1f9c'));
    b.sphere(0.9, { y: -0.12, sy: 0.74, color: '#4a1688', top: '#a24fe8', finish: 'fabric', seg: 48 });
    const r = mulberry32(12);
    for (let i = 0; i < 15; i++) {
      const y = -0.62 + i * 0.075;
      const R = Math.sqrt(Math.max(0.05, 0.92 ** 2 - ((y + 0.12) / 0.74) ** 2));
      b.torus(R, 0.05, { y, rx: PI / 2 + (r() - 0.5) * 0.24, ry: (r() - 0.5) * 0.24, color: r() < 0.5 ? '#6b2bb4' : '#8f3fd6', top: '#d68cff', finish: 'fabric', seg: 64 });
    }
    // patches with stitches
    for (const [x, y, c, a] of [
      [-0.62, 0.86, '#ff8fc4', 0.4],
      [0.66, 0.62, '#5ce0d8', -0.3],
    ] as const) {
      const z = Math.sqrt(Math.max(0.05, 0.98 - x * x - (y - 0.36) ** 2));
      b.box(0.34, 0.34, 0.05, { x, y, z, ry: x * 0.9, rx: -(y - 0.36) * 0.8, rz: a, r: 0.05, color: c, finish: 'fabric' });
      for (const k of [-1, 1])
        for (const j of [-1, 0, 1])
          b.capsule(0.012, 0.07, { x: x + k * 0.17 * Math.cos(a) - j * 0.1 * Math.sin(a), y: y + k * 0.17 * Math.sin(a) + j * 0.1 * Math.cos(a), z: z + 0.04, rz: a + PI / 2, color: '#fff6ea' });
    }
    // eyes as big as saucers
    for (const k of [-1, 1]) socket(b, k * 0.4, 0.06, 0.84, 0.3, '#ff8fc4', '#f4fff0');
    for (const k of [-1, 1]) {
      b.sphere(0.13, { x: k * 0.74, y: -0.26, z: 0.62, sz: 0.4, color: '#ff6fc4', top: '#ffb0dc', finish: 'fabric' });
      // loose threads
      b.tube([V(k * 0.5, 1.12, 0.3), V(k * 0.8, 1.32, 0.3), V(k * 0.98, 1.1, 0.3), V(k * 0.86, 0.94, 0.35)], 0.035, { color: '#d68cff', finish: 'fabric', seg: 30 });
    }
  },
  seg: (b) => {
    b.sphere(0.215, { color: '#8a3fd4', top: '#c578ff', finish: 'fabric', seg: 30 });
    for (const [rx, ry] of [
      [0.3, 0.5],
      [1.4, 0.3],
      [0.9, -0.6],
      [0.2, 1.3],
      [1.9, 0.9],
    ] as const)
      b.torus(0.21, 0.03, { rx, ry, color: '#a45aec', top: '#e6b0ff', finish: 'fabric', seg: 36 });
  },
  tip: (b) => {
    b.sphere(0.17, { color: '#8f3fd6', top: '#e0a0ff', finish: 'fabric', seg: 26 });
    b.cone(0.15, 0.3, { y: -0.16, rz: PI, color: '#ff6fc4', top: '#e0a0ff', finish: 'fabric', seg: 26 });
    for (const j of [0, 1, 2]) b.torus(0.14 - j * 0.032, 0.024, { y: -0.08 - j * 0.07, rx: PI / 2, color: '#ff9cdc', finish: 'fabric', seg: 26 });
  },
  cup: (b) => {
    // a button for a sucker
    b.cyl(0.105, 0.105, 0.04, { rx: PI / 2, color: '#17a398', top: '#8ff5ea', finish: 'gloss', seg: 30 });
    b.torus(0.09, 0.02, { z: 0.02, color: '#b8fff6', finish: 'gloss', seg: 30 });
    for (const k of [-1, 1]) for (const j of [-1, 1]) b.sphere(0.017, { x: k * 0.027, y: j * 0.027, z: 0.03, color: '#0a4a50', seg: 10 });
  },
  lid: (b) => {
    b.sphere(0.315, { sz: 0.5, theta: [0, PI * 0.5], color: '#6b2bb4', top: '#d68cff', finish: 'fabric', seg: 40 });
    b.torus(0.312, 0.03, { rx: PI / 2, sy: 0.5, color: '#ff8fc4', finish: 'fabric', seg: 44 });
    b.capsule(0.07, 0.44, { y: 0.22, z: 0.15, rz: PI / 2, color: '#3d0f78', top: '#7c34c8', finish: 'fabric' });
  },
  eye: (b) => iris(b, 0.165, '#0c5a50', '#5cffd0', true),
  beak: (b) => {
    const s = new THREE.Shape();
    s.moveTo(-0.26, 0.02);
    s.quadraticCurveTo(0, 0.12, 0.26, 0.02);
    s.quadraticCurveTo(0.14, -0.18, 0, -0.34);
    s.quadraticCurveTo(-0.14, -0.18, -0.26, 0.02);
    b.shape(s, 0.12, { color: '#ff8a1c', top: '#ffe07a', finish: 'gloss', bevel: 0.05 });
  },
  maw: (b) => {
    b.torus(0.27, 0.075, { color: '#c2478f', top: '#ff9cdc', finish: 'fabric', seg: 44 });
    b.sphere(0.26, { sz: 0.35, color: '#1c0430', finish: 'matte', seg: 36 });
    for (let i = 0; i < 9; i++)
      b.cone(0.05, 0.13, { x: Math.cos((i / 9) * PI * 2) * 0.2, y: Math.sin((i / 9) * PI * 2) * 0.2, z: 0.09, rz: (i / 9) * PI * 2 + PI / 2, sz: 0.6, color: '#fff6ea', finish: 'gloss' });
  },
  needle: (b) => {
    b.capsule(0.05, 2.2, { color: '#c98a1c', top: GOLD_L, finish: 'metal' });
    b.cone(0.05, 0.24, { y: -1.24, rz: PI, color: STEEL_L, finish: 'metal' });
    b.sphere(0.13, { y: 1.22, color: '#ff4f8f', top: '#ffc0dc', finish: 'gloss', seg: 28 });
    b.torus(0.08, 0.025, { y: 1.08, rx: PI / 2, color: GOLD, finish: 'metal', seg: 24 });
  },
  crown: (b) => {
    b.torus(0.52, 0.09, { y: -0.02, rx: PI / 2, sy: 1, color: GOLD, top: GOLD_L, finish: 'metal', seg: 56 });
    b.cyl(0.55, 0.5, 0.22, { y: 0.08, open: true, color: '#e0971c', top: GOLD_L, finish: 'metal', seg: 56 });
    for (let i = 0; i < 7; i++) {
      const a = (i / 6) * PI;
      const x = Math.cos(a) * 0.54;
      const z = Math.sin(a) * 0.54;
      b.cone(0.09, 0.32, { x, y: 0.3, z, color: GOLD, top: GOLD_L, finish: 'metal' });
      b.sphere(0.055, { x: x * 1.02, y: 0.48, z: z * 1.02, color: i % 2 ? '#ff4f8f' : '#3fd8d0', top: '#ffffff', finish: 'gloss' });
    }
    b.sphere(0.085, { y: 0.07, z: 0.55, sz: 0.6, color: '#ff4f8f', top: '#ffd0e4', finish: 'gloss' });
    for (const k of [-1, 1]) b.sphere(0.06, { x: k * 0.26, y: 0.07, z: 0.48, sz: 0.6, color: '#3fd8d0', top: '#e0fffb', finish: 'gloss' });
  },
};

/* ------------------------------------------------ the rubber duck */

const DUCK = '#f59a0c';
const DUCK_L = '#fff27a';
const duck: Record<string, Make> = {
  tub: (b) => {
    // a bathtub that was made for war
    b.lathe(
      [
        [0.001, -0.66],
        [0.5, -0.64],
        [0.86, -0.48],
        [1.08, -0.16],
        [1.14, 0.16],
        [1.1, 0.24],
        [0.001, 0.2],
      ],
      { sx: 1.18, color: '#8fb4e8', top: '#ffffff', finish: 'gloss', seg: 72 },
    );
    b.torus(1.12, 0.105, { y: 0.21, rx: PI / 2, sx: 1.18, color: '#e8f0ff', top: '#ffffff', finish: 'gloss', seg: 80 });
    b.torus(1.08, 0.04, { y: -0.08, rx: PI / 2, sx: 1.2, color: GOLD, finish: 'metal', seg: 80 });
    // a stripe of navy blue with rivets, and an anchor
    b.lathe(
      [
        [1.0, -0.33],
        [1.095, -0.14],
      ],
      { sx: 1.19, color: '#1c2f7c', top: '#4a6cdc', finish: 'gloss', seg: 72 },
    );
    for (let i = 0; i < 15; i++) {
      const a = (i / 14) * PI;
      b.sphere(0.028, { x: Math.cos(a) * 1.27, y: -0.24, z: Math.sin(a) * 1.06, color: GOLD_L, finish: 'metal', seg: 12 });
    }
    b.torus(0.075, 0.026, { y: -0.13, z: 1.12, color: GOLD, finish: 'metal', seg: 24 });
    b.capsule(0.03, 0.3, { y: -0.36, z: 1.04, rx: 0.3, color: GOLD, finish: 'metal' });
    b.torus(0.17, 0.034, { y: -0.4, z: 1.02, rx: 0.3, arc: PI, rz: PI, color: GOLD, finish: 'metal', seg: 28 });
    b.capsule(0.026, 0.16, { y: -0.25, z: 1.1, rz: PI / 2, color: GOLD, finish: 'metal' });
    for (const k of [-1, 1]) {
      // lion's feet, taps and two portholes
      b.sphere(0.2, { x: k * 0.68, y: -0.68, z: 0.42, sy: 0.8, color: GOLD, top: GOLD_L, finish: 'metal', seg: 28 });
      for (const j of [-1, 0, 1]) b.sphere(0.085, { x: k * 0.68 + j * 0.12, y: -0.8, z: 0.56, color: GOLD, top: GOLD_L, finish: 'metal', seg: 18 });
      b.cyl(0.12, 0.12, 0.07, { x: k * 0.66, y: -0.24, z: 0.93, rx: PI / 2, ry: 0, color: '#123a6a', top: '#7fd4ff', finish: 'gloss', seg: 28 });
      b.torus(0.125, 0.036, { x: k * 0.66, y: -0.24, z: 0.96, color: GOLD, finish: 'metal', seg: 28 });
      b.torus(0.14, 0.04, { x: k * 1.27, y: 0.24, z: 0.3, color: '#ff4f6f', top: '#ffb0c0', finish: 'gloss', seg: 28 });
      for (const j of [0, 1]) b.capsule(0.022, 0.2, { x: k * 1.27, y: 0.24, z: 0.3, rz: j * (PI / 2) + 0.5, color: GOLD, finish: 'metal' });
      b.sphere(0.055, { x: k * 1.27, y: 0.24, z: 0.35, color: k < 0 ? '#ff4f6f' : '#4aa8ff', finish: 'gloss' });
    }
  },
  duck: (b) => {
    // the body in the bath and the head on top; the pin is the neck
    b.sphere(0.8, { y: -0.42, sx: 1.12, sy: 0.72, color: DUCK, top: '#ffd42c', finish: 'gloss', seg: 56 });
    b.sphere(0.74, { y: 0.36, color: DUCK, top: DUCK_L, finish: 'gloss', seg: 64 });
    b.sphere(0.12, { x: -0.36, y: 0.82, z: 0.36, sx: 1.6, sy: 0.7, sz: 0.4, rz: 0.6, color: '#ffffff', finish: 'glow' });
    for (const k of [-1, 1]) {
      socket(b, k * 0.3, 0.52, 0.74, 0.225, '#c96a08');
      b.sphere(0.13, { x: k * 0.55, y: 0.2, z: 0.44, sz: 0.4, sy: 0.75, color: '#ff7a4c', top: '#ffb08c' });
    }
    // the coat of an admiral, with far too many medals
    b.sphere(0.83, { y: -0.44, sx: 1.12, sy: 0.72, theta: [PI * 0.34, PI * 0.5], color: '#141f52', top: '#3f5cc8', finish: 'fabric', seg: 56 });
    b.torus(0.62, 0.075, { y: -0.12, rx: PI / 2, sx: 1.06, color: '#fff6ea', top: '#ffffff', finish: 'fabric', seg: 56 });
    for (const k of [-1, 1]) {
      b.sphere(0.22, { x: k * 0.76, y: -0.18, z: 0.16, sy: 0.5, color: GOLD, top: GOLD_L, finish: 'metal', seg: 28 });
      for (const j of [0, 1]) b.sphere(0.05, { x: k * 0.12, y: -0.32 - j * 0.16, z: 0.86, sz: 0.6, color: GOLD, finish: 'metal' });
    }
    for (const [x, c] of [
      [-0.5, '#ff4f6f'],
      [-0.34, '#ffd23c'],
      [0.4, '#7fe6ff'],
    ] as const) {
      b.box(0.08, 0.1, 0.02, { x, y: -0.31, z: 0.86, r: 0.01, color: '#fff6ea' });
      b.shape(starShape(5, 0.11, 0.056), 0.03, { x, y: -0.43, z: 0.88, color: c, finish: 'metal', bevel: 0.01 });
    }
  },
  wing: (b) => {
    b.sphere(0.36, { x: 0.22, y: -0.16, sx: 1.05, sy: 0.72, sz: 0.4, rz: -0.6, color: DUCK, top: DUCK_L, finish: 'gloss', seg: 36 });
    for (const [x, y, s] of [
      [0.5, -0.36, 0.15],
      [0.38, -0.44, 0.14],
      [0.24, -0.46, 0.12],
    ] as const)
      b.sphere(s, { x, y, sz: 0.5, sy: 1.25, rz: 0.5, color: DUCK, top: '#ffd42c', finish: 'gloss' });
    b.torus(0.15, 0.04, { x: 0.02, y: 0.02, ry: 0.4, color: GOLD, finish: 'metal', seg: 24 });
  },
  beakU: (b) => {
    b.sphere(0.4, { y: 0.02, sy: 0.4, sz: 0.85, color: '#e0480c', top: '#ff9a4c', finish: 'gloss', seg: 40 });
    b.sphere(0.3, { y: 0.1, z: 0.05, sy: 0.55, sz: 0.8, color: '#ff7a2c', top: '#ffc08a', finish: 'gloss', seg: 36 });
    for (const k of [-1, 1]) b.sphere(0.032, { x: k * 0.1, y: 0.16, z: 0.28, sz: 0.5, color: '#7a1c04' });
    b.sphere(0.05, { x: -0.13, y: 0.2, z: 0.24, sx: 1.7, sy: 0.6, color: '#ffffff', finish: 'glow' });
  },
  beakL: (b) => {
    b.sphere(0.34, { y: -0.06, sy: 0.56, sz: 0.8, color: '#a82c08', top: '#e0480c', finish: 'gloss', seg: 36 });
    b.sphere(0.27, { y: 0.0, z: 0.1, sy: 0.4, sz: 0.8, color: '#5a0a14', finish: 'gloss', seg: 30 });
    b.sphere(0.15, { y: -0.02, z: 0.22, sy: 0.4, color: '#ff6f8f', top: '#ffa0b4', finish: 'gloss' });
  },
  hat: (b) => {
    // a bicorne, worn sideways: he read about that
    const s = new THREE.Shape();
    s.moveTo(-1.0, -0.06);
    s.quadraticCurveTo(-0.62, 0.22, -0.4, 0.56);
    s.quadraticCurveTo(0, 0.94, 0.4, 0.56);
    s.quadraticCurveTo(0.62, 0.22, 1.0, -0.06);
    s.quadraticCurveTo(0.5, -0.16, 0, -0.14);
    s.quadraticCurveTo(-0.5, -0.16, -1.0, -0.06);
    b.shape(s, 0.24, { color: '#0c1642', top: '#3f5cc8', finish: 'fabric', bevel: 0.07, curveSeg: 28 });
    b.tube([V(-1.0, -0.04, 0.18), V(-0.62, 0.24, 0.2), V(-0.4, 0.55, 0.2), V(0, 0.77, 0.2), V(0.4, 0.55, 0.2), V(0.62, 0.24, 0.2), V(1.0, -0.04, 0.18)], 0.045, {
      color: GOLD,
      finish: 'metal',
      seg: 80,
    });
    for (const k of [-1, 1]) {
      b.sphere(0.09, { x: k * 1.0, y: -0.06, color: GOLD, finish: 'metal' });
      for (const j of [-1, 0, 1]) b.capsule(0.02, 0.1, { x: k * 1.0 + j * 0.04, y: -0.16, rz: j * 0.2, color: GOLD, finish: 'metal' });
    }
    b.cyl(0.19, 0.19, 0.05, { y: 0.3, z: 0.22, rx: PI / 2, color: '#fff6ea', finish: 'satin', seg: 36 });
    b.cyl(0.14, 0.14, 0.07, { y: 0.3, z: 0.22, rx: PI / 2, color: '#4aa8ff', finish: 'satin', seg: 36 });
    b.cyl(0.085, 0.085, 0.09, { y: 0.3, z: 0.22, rx: PI / 2, color: '#ff4f6f', finish: 'satin', seg: 32 });
    b.torus(0.19, 0.022, { y: 0.3, z: 0.24, color: GOLD, finish: 'metal', seg: 36 });
  },
  eye: (b) => iris(b, 0.135, '#123a8a', '#5cc8ff'),
  lid: (b) => {
    b.sphere(0.245, { sz: 0.5, theta: [0, PI * 0.5], color: '#e08a0c', top: '#ffd42c', finish: 'gloss', seg: 36 });
    b.torus(0.243, 0.02, { rx: PI / 2, sy: 0.5, color: '#a3520a', finish: 'gloss', seg: 40 });
    b.capsule(0.055, 0.36, { y: 0.2, z: 0.12, rz: PI / 2, color: '#7a3c08', top: '#b8640c', finish: 'satin' });
  },
  shower: (b) => {
    // the pin is the shower head; the pipe goes up and away
    b.tube([V(0, 0.12, 0), V(-0.01, 0.42, 0), V(-0.14, 0.66, -0.03), V(-0.34, 0.7, -0.06), V(-0.51, 0.54, -0.08), V(-0.56, 0.2, -0.1), V(-0.52, -0.3, -0.1), V(-0.46, -0.84, -0.1)], 0.07, {
      color: '#c98a1c',
      top: GOLD_L,
      finish: 'metal',
      seg: 70,
    });
    for (const [x, y] of [
      [-0.56, 0.12],
      [-0.51, -0.36],
    ] as const)
      b.torus(0.085, 0.03, { x, y, z: -0.1, rx: PI / 2, color: '#fff6ea', finish: 'gloss', seg: 28 });
    b.lathe(
      [
        [0.08, 0.16],
        [0.14, 0.08],
        [0.34, -0.08],
        [0.36, -0.2],
        [0.001, -0.22],
      ],
      { color: '#c98a1c', top: GOLD_L, finish: 'metal', seg: 44 },
    );
    b.torus(0.355, 0.035, { y: -0.17, rx: PI / 2, color: '#fff6ea', finish: 'gloss', seg: 44 });
    b.sphere(0.32, { y: -0.21, sy: 0.24, color: '#17508f', top: '#4aa8ff', finish: 'gloss', seg: 36 });
    for (let i = 0; i < 7; i++) b.sphere(0.036, { x: (i - 3) * 0.088, y: -0.27, z: 0.14 - Math.abs(i - 3) * 0.02, color: '#d8f4ff', finish: 'glow' });
    b.sphere(0.06, { y: 0.24, z: 0.08, color: '#ff4f6f', finish: 'gloss' });
  },
  rose: (b) => {
    // the same shower on a straight pipe: this one comes down out of the sky
    b.cyl(0.075, 0.075, 1.7, { y: 0.92, color: '#c98a1c', top: GOLD_L, finish: 'metal', seg: 28 });
    for (const y of [0.42, 0.98, 1.52]) b.torus(0.09, 0.032, { y, rx: PI / 2, color: '#fff6ea', finish: 'gloss', seg: 28 });
    b.lathe(
      [
        [0.08, 0.2],
        [0.15, 0.1],
        [0.37, -0.06],
        [0.4, -0.18],
        [0.001, -0.2],
      ],
      { color: '#c98a1c', top: GOLD_L, finish: 'metal', seg: 44 },
    );
    b.torus(0.395, 0.035, { y: -0.15, rx: PI / 2, color: '#fff6ea', finish: 'gloss', seg: 48 });
    b.sphere(0.36, { y: -0.18, sy: 0.2, color: '#17508f', top: '#4aa8ff', finish: 'gloss', seg: 36 });
    for (let i = 0; i < 7; i++) b.sphere(0.036, { x: (i - 3) * 0.1, y: -0.23, z: 0.16 - Math.abs(i - 3) * 0.02, color: '#d8f4ff', finish: 'glow' });
    // it looks where it is going
    for (const k of [-1, 1]) {
      b.sphere(0.075, { x: k * 0.1, y: 0.05, z: 0.24, sz: 0.5, color: '#fffdf8', finish: 'gloss' });
      b.sphere(0.04, { x: k * 0.09, y: 0.035, z: 0.28, sz: 0.5, color: '#2a1a3c', finish: 'gloss' });
      b.capsule(0.018, 0.1, { x: k * 0.1, y: 0.14, z: 0.27, rz: PI / 2 + k * 0.5, color: '#6d2a14', finish: 'gloss' });
    }
  },
  foam: (b) => {
    const r = mulberry32(21);
    for (let i = 0; i < 46; i++) {
      const x = -1.16 + (i / 45) * 2.32;
      const s = 0.09 + r() * 0.11;
      b.sphere(s, {
        x,
        y: -0.04 + (r() - 0.35) * 0.16 * (1.1 - Math.abs(x) * 0.6),
        z: (r() - 0.5) * 0.3,
        color: r() < 0.25 ? '#c4e4ff' : '#e6f2ff',
        top: '#ffffff',
        finish: r() < 0.5 ? 'gloss' : 'satin',
        seg: 20,
      });
    }
  },
  gun: (b) => {
    // a tap that shoots
    b.cyl(0.13, 0.17, 0.44, { y: -0.34, color: '#c98a1c', top: GOLD_L, finish: 'metal', seg: 32 });
    b.torus(0.17, 0.045, { y: -0.56, rx: PI / 2, color: GOLD, finish: 'metal', seg: 32 });
    b.sphere(0.14, { y: -0.58, sy: 0.4, color: '#0c1230' });
    b.sphere(0.21, { color: '#4a6cdc', top: '#a5c0ff', finish: 'gloss', seg: 30 });
    b.shape(heartShape(0.09), 0.03, { z: 0.21, color: '#ff4f6f', finish: 'gloss', bevel: 0.012 });
  },
};

export const BOSS_MODELS: Record<BossKind, Record<string, Make>> = { vacuum, cucumber, moon, woof, kraken, duck };
