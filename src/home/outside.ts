/** Everything around the house: the view over the garden, its fences, and the round window. */
import * as THREE from 'three';
import { ModelBuilder } from '../three/builder';
import { ownTexture } from '../three/ownTexture';
import { SoftMaterial } from '../three/softMaterial';
import type { FenceStyle } from '../config/home';
import { tint } from '../games/dreamrooms/items/kit';
import { flower } from '../games/dreamrooms/items/outkit';
import { wallTexture } from '../games/dreamrooms/textures';
import { mulberry32 } from '../core/util';

export type Sky = 'dawn' | 'day' | 'sunset' | 'night';
const TAU = Math.PI * 2;

const views = new Map<string, THREE.DataTexture>();
/** hills, trees and the sky at this time of the day; `snow` in the holidays */
export function gardenView(sky: Sky, snow: boolean): THREE.DataTexture {
  const key = `${sky}${snow}`;
  const hit = views.get(key);
  if (hit) return hit;
  const t = ownTexture(512, 640, (g, W, H) => drawView(g, W, H, sky, snow), sky === 'night' ? '#2f2875' : '#bfe6ff');
  views.set(key, t);
  return t;
}
function drawView(g: CanvasRenderingContext2D, W: number, H: number, sky: Sky, snow: boolean) {
  const r = mulberry32(27);
  const stops = { day: ['#7cc4f8', '#bfe6ff', '#fff3e2'], dawn: ['#a7a5f5', '#ffc9e2', '#ffe9c4'], sunset: ['#8f7fe0', '#ff9fb8', '#ffd9a0'], night: ['#120f3d', '#2f2875', '#6a55c0'] }[sky];
  const k = g.createLinearGradient(0, 0, 0, H * 0.8);
  stops.forEach((s, i) => k.addColorStop(i / 2, s));
  g.fillStyle = k;
  g.fillRect(0, 0, W, H);
  if (sky === 'night') {
    for (let i = 0; i < 120; i++) {
      g.fillStyle = `rgba(255,250,225,${0.3 + r() * 0.7})`;
      g.beginPath();
      g.arc(r() * W, r() * H * 0.6, 0.7 + r() * 1.7, 0, TAU);
      g.fill();
    }
    const glow = g.createRadialGradient(390, 170, 20, 390, 170, 120);
    glow.addColorStop(0, 'rgba(255,240,190,0.5)');
    glow.addColorStop(1, 'rgba(255,240,190,0)');
    g.fillStyle = glow;
    g.fillRect(250, 30, 262, 280);
    g.fillStyle = '#fff3c8';
    g.beginPath();
    g.arc(390, 170, 40, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(226,205,150,0.5)';
    for (const [x, y, s] of [
      [378, 158, 8],
      [402, 180, 11],
      [396, 150, 5],
    ]) {
      g.beginPath();
      g.arc(x, y, s, 0, TAU);
      g.fill();
    }
  } else {
    const [sx, sy] = sky === 'sunset' ? [380, 350] : sky === 'dawn' ? [120, 360] : [400, 150];
    const glow = g.createRadialGradient(sx, sy, 10, sx, sy, 150);
    glow.addColorStop(0, 'rgba(255,250,215,0.95)');
    glow.addColorStop(0.24, 'rgba(255,246,200,0.55)');
    glow.addColorStop(1, 'rgba(255,246,200,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,0.88)';
    for (let i = 0; i < 5; i++) {
      const x = 40 + i * 112 + r() * 30;
      const y = 90 + r() * 190;
      const s = 0.7 + r() * 0.7;
      for (const [dx, dy, q] of [
        [0, 0, 24],
        [25, 6, 18],
        [-25, 7, 17],
        [8, -13, 17],
        [44, 10, 10],
        [-42, 11, 10],
      ]) {
        g.beginPath();
        g.ellipse(x + dx * s, y + dy * s, q * s, q * s * 0.72, 0, 0, TAU);
        g.fill();
      }
    }
  }
  const dark = sky === 'night' ? 0.42 : sky === 'sunset' ? 0.86 : 1;
  const shade = (hex: string) => {
    const col = new THREE.Color(hex);
    if (sky === 'night') col.lerp(new THREE.Color('#241c5e'), 1 - dark);
    else if (sky === 'sunset') col.lerp(new THREE.Color('#ff9f7a'), 0.16);
    return `#${col.getHexString()}`;
  };
  const hill = (y: number, amp: number, len: number, ph: number, col: string) => {
    g.fillStyle = shade(col);
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) g.lineTo(x, y + Math.sin(x / len + ph) * amp + Math.sin(x / (len * 0.43) + ph * 2) * amp * 0.3);
    g.lineTo(W, H);
    g.fill();
  };
  hill(390, 26, 74, 0.6, snow ? '#e6ecff' : '#bfe3cd');
  // a little village far away
  for (const [x, y, col] of [
    [96, 380, '#ffd3c4'],
    [122, 384, '#fff0d8'],
    [146, 379, '#e3d3f8'],
  ] as const) {
    g.fillStyle = shade(col);
    g.fillRect(x, y - 16, 18, 20);
    g.fillStyle = shade(snow ? '#ffffff' : '#d9806a');
    g.beginPath();
    g.moveTo(x - 3, y - 15);
    g.lineTo(x + 9, y - 28);
    g.lineTo(x + 21, y - 15);
    g.fill();
    g.fillStyle = sky === 'night' || sky === 'sunset' ? '#ffe39a' : '#9a86c9';
    g.fillRect(x + 6, y - 9, 6, 7);
  }
  hill(430, 20, 55, 2.2, snow ? '#d9e2fb' : '#9ed7a6');
  for (let i = 0; i < 15; i++) {
    const x = i * 36 + r() * 20;
    const y = 446 + Math.sin(i * 1.7) * 9;
    const s = 0.8 + r() * 0.7;
    g.fillStyle = shade('#8a6a55');
    g.fillRect(x - 2.5 * s, y - 10 * s, 5 * s, 22 * s);
    const leaf = snow ? '#f4f7ff' : ['#6cba78', '#84c97d', '#5aa972'][i % 3];
    if (i % 3 === 1) {
      for (let q = 0; q < 3; q++) {
        g.fillStyle = shade(tint(snow ? '#7fb79a' : leaf, q * 0.03));
        g.beginPath();
        g.moveTo(x - (20 - q * 5) * s, y - (4 + q * 15) * s);
        g.lineTo(x, y - (32 + q * 14) * s);
        g.lineTo(x + (20 - q * 5) * s, y - (4 + q * 15) * s);
        g.fill();
        if (snow) {
          g.fillStyle = shade('#ffffff');
          g.beginPath();
          g.moveTo(x - (9 - q * 2) * s, y - (19 + q * 15) * s);
          g.lineTo(x, y - (32 + q * 14) * s);
          g.lineTo(x + (9 - q * 2) * s, y - (19 + q * 15) * s);
          g.fill();
        }
      }
    } else {
      for (const [dx, dy, q] of [
        [0, -26, 19],
        [-13, -17, 14],
        [13, -17, 14],
      ]) {
        g.fillStyle = shade(tint(leaf, dx ? -0.02 : 0.03));
        g.beginPath();
        g.arc(x + dx * s, y + dy * s, q * s, 0, TAU);
        g.fill();
      }
    }
  }
  hill(478, 10, 62, 4, snow ? '#f1f5ff' : '#86cb8b');
}

/** one stretch of fence, `len` long and standing on the ground around (0, 0, 0) */
export function makeFence(style: FenceStyle, c1: string, c2: string, len: number, seed = 1): THREE.Group {
  const b = new ModelBuilder(true);
  const r = mulberry32(seed);
  const extra: THREE.Mesh[] = [];
  if (style === 'pickets') {
    const n = Math.round(len / 0.34);
    const step = len / n;
    for (const y of [0.42, 1.02]) b.box(len, 0.12, 0.06, { y, z: -0.05, color: c2, r: 0.02, finish: 'satin' });
    for (let i = 0; i < n; i++) {
      const x = -len / 2 + step * (i + 0.5);
      const s = new THREE.Shape();
      const w = 0.115;
      s.moveTo(-w, 0);
      s.lineTo(-w, 1.22);
      s.lineTo(0, 1.42);
      s.lineTo(w, 1.22);
      s.lineTo(w, 0);
      s.closePath();
      b.shape(s, 0.05, { x, y: 0.02, z: 0.01, color: i % 2 ? c1 : tint(c1, -0.012), finish: 'satin', bevel: 0.012 });
    }
    // roses find their way through
    for (let i = 0; i < len * 2.2; i++) {
      const x = (r() - 0.5) * len;
      const y = 0.25 + r() * 0.95;
      for (let k = 0; k < 3; k++) b.sphere(0.07, { x: x + (r() - 0.5) * 0.2, y: y + (r() - 0.5) * 0.16, z: 0.06, sz: 0.45, color: r() > 0.5 ? '#7fc77a' : '#66b26c', finish: 'fabric', seg: 7 });
      if (i % 2) flower(b, x, y, 0.11, 0.08, ['#ff8fae', '#ffffff', '#ffd35c'][i % 3]);
    }
  } else if (style === 'hedge') {
    b.box(len, 1.3, 0.42, { y: 0.66, z: -0.08, color: c2, r: 0.14, seg: 2, finish: 'fabric' });
    for (let i = 0; i < len * 26; i++)
      b.sphere(0.13 + r() * 0.07, { x: (r() - 0.5) * (len - 0.1), y: 0.1 + r() * 1.3, z: 0.1 + r() * 0.07, sz: 0.5, color: tint(c1, (r() - 0.5) * 0.12), finish: 'fabric', seg: 7 });
    for (let i = 0; i < len * 2.5; i++) flower(b, (r() - 0.5) * (len - 0.3), 0.3 + r() * 1.02, 0.24, 0.07 + r() * 0.03, ['#ffffff', '#ffc4d8', '#fff0a8'][i % 3]);
  } else if (style === 'planks') {
    const n = Math.round(len / 0.42);
    for (let i = 0; i < n; i++) b.box(len / n - 0.03, 1.5 + (i % 2) * 0.05, 0.07, { x: -len / 2 + (len / n) * (i + 0.5), y: 0.76, color: tint(c1, (r() - 0.5) * 0.06), r: 0.02, finish: 'satin' });
    for (const y of [0.4, 1.16]) {
      b.box(len, 0.12, 0.04, { y, z: 0.05, color: c2, r: 0.012, finish: 'satin' });
      for (let i = 0; i < n; i++) b.sphere(0.022, { x: -len / 2 + (len / n) * (i + 0.5), y, z: 0.075, color: '#e8d9b8', finish: 'metal', seg: 6 });
    }
    // a string of lights along the top
    for (let i = 0; i < len * 2.4; i++) {
      const x = -len / 2 + 0.2 + i * 0.42;
      if (x > len / 2 - 0.1) break;
      b.sphere(0.055, { x, y: 1.5 - Math.abs(Math.sin(i * 0.9)) * 0.14, z: 0.09, color: ['#ffd35c', '#ff9fb8', '#9fe0ff', '#b6efb0'][i % 4], finish: 'glow', seg: 8 });
    }
  } else if (style === 'bamboo') {
    const n = Math.round(len / 0.145);
    for (let i = 0; i < n; i++) {
      const x = -len / 2 + (len / n) * (i + 0.5);
      const h = 1.45 + r() * 0.35;
      b.cyl(0.066, 0.07, h, { x, y: h / 2, color: tint(c1, (r() - 0.5) * 0.08), finish: 'satin', seg: 10 });
      for (let k = 0; k < 4; k++) b.torus(0.069, 0.009, { x, y: 0.2 + k * 0.4 + r() * 0.1, rx: Math.PI / 2, color: c2, seg: 10 });
    }
    for (const y of [0.45, 1.15]) b.capsule(0.05, len - 0.1, { y, z: 0.09, rz: Math.PI / 2, color: c2, finish: 'satin' });
  } else {
    const t = wallTexture('brick', c1, c2).clone();
    t.needsUpdate = true;
    t.repeat.set(len / 1.5, 1);
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, 1.4, 0.26), new SoftMaterial({ map: t, rough: 0.92 }));
    m.position.set(0, 0.7, -0.04);
    m.receiveShadow = m.castShadow = true;
    extra.push(m);
    const n = Math.round(len / 0.6);
    for (let i = 0; i < n; i++) b.box(len / n - 0.02, 0.1, 0.36, { x: -len / 2 + (len / n) * (i + 0.5), y: 1.44, z: -0.04, color: tint(c2, (r() - 0.5) * 0.05), r: 0.03, finish: 'satin' });
    for (let i = 0; i < len * 14; i++) {
      const x = (Math.floor(r() * (len / 1.6)) + 0.5) * 1.6 - len / 2 + (r() - 0.5) * 0.7;
      b.sphere(0.075, { x: Math.max(-len / 2 + 0.1, Math.min(len / 2 - 0.1, x)), y: 1.4 - r() * r() * 1.1, z: 0.12, sz: 0.4, color: tint('#6fb86f', (r() - 0.5) * 0.12), finish: 'fabric', seg: 7 });
    }
  }
  const g = b.build('fence');
  extra.forEach((m) => g.add(m));
  return g;
}

/** tufts, daisies and a stone here and there, so the lawn is not a carpet */
export function makeLawn(seed: number, snow: boolean): THREE.Group {
  const b = new ModelBuilder(true);
  const r = mulberry32(seed);
  for (let i = 0; i < 46; i++) {
    const x = (r() - 0.5) * 5.7;
    const z = i % 2 ? -2.42 + r() * 0.35 : -2.2 + r() * 6.4;
    const h = 0.09 + r() * 0.12;
    for (let k = -1; k <= 1; k++) b.cone(0.022, h, { x: x + k * 0.035, y: h / 2, z, rz: -k * 0.32, color: snow ? '#cfe3d8' : tint('#74bd70', (r() - 0.5) * 0.1), finish: 'fabric', seg: 4 });
    if (i % 5 === 0) flower(b, x + 0.09, 0.11, z + 0.03, 0.055, ['#ffffff', '#ffc4d8', '#fff0a8'][i % 3]);
  }
  const g = b.build('lawn');
  g.traverse((o) => ((o as THREE.Mesh).castShadow = false));
  return g;
}

/** beams, branches and leaves: this room is high up in the tree */
export function makeTreeFrame(): THREE.Group {
  const b = new ModelBuilder(true);
  const bark = '#8a5f45';
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  // the tree itself comes in through the floor, in the corner
  b.tube([v(-2.72, 0, -2.35), v(-2.66, 1.6, -2.42), v(-2.74, 3.4, -2.3), v(-2.4, 5, -2.2), v(-1.8, 6.1, -2.1)], 0.36, { color: bark, seg: 26 });
  b.tube([v(-2.7, 3.2, -2.3), v(-1.9, 4.3, -2.2), v(-0.9, 4.95, -2.15), v(0.3, 5.3, -2.1)], 0.14, { color: tint(bark, 0.03), seg: 20 });
  b.tube([v(-1.5, 4.62, -2.2), v(-1.2, 5.2, -2.0), v(-0.9, 5.7, -1.9)], 0.08, { color: tint(bark, 0.03), seg: 10 });
  for (let i = 0; i < 7; i++) b.torus(0.37 - i * 0.004, 0.026, { x: -2.7 + Math.sin(i) * 0.03, y: 0.35 + i * 0.5, z: -2.38, rx: Math.PI / 2 + 0.1, color: tint(bark, -0.07), seg: 18 });
  b.cyl(0.13, 0.13, 0.04, { x: -2.42, y: 1.9, z: -2.1, rx: Math.PI / 2, ry: 0.6, color: '#5d3d2b', seg: 14 });
  const r = mulberry32(4);
  const leaves = (x: number, y: number, z: number, n: number, w: number) => {
    for (let i = 0; i < n; i++)
      b.sphere(0.13 + r() * 0.1, {
        x: x + (r() - 0.5) * w,
        y: y + (r() - 0.5) * 0.6,
        z: z + r() * 0.3,
        sy: 0.72,
        sz: 0.6,
        color: tint(['#7fc77a', '#63b06c', '#98d684'][i % 3], (r() - 0.5) * 0.06),
        finish: 'fabric',
        seg: 8,
      });
  };
  leaves(-0.2, 5.45, -2.2, 34, 2.4);
  leaves(-2.1, 5.55, -2.1, 24, 1.4);
  leaves(2.4, 5.6, -2.2, 22, 1.3);
  leaves(-0.9, 5.0, -2.2, 10, 0.9);
  for (const x of [-1.05, 0.55, 2.0]) flower(b, x, 5.16 + (x > 1 ? 0.2 : 0), -1.98, 0.12, x > 0 ? '#ffc4d8' : '#ffffff');
  // rafters
  for (const x of [-1.6, 0, 1.6]) b.box(0.16, 0.2, 5, { x, y: 5.86, z: -0.1, color: '#b5804f', r: 0.03, finish: 'satin' });
  const g = b.build('tree');
  g.traverse((o) => ((o as THREE.Mesh).castShadow = false));
  return g;
}
