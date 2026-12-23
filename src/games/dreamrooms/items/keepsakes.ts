/** The showpieces of the picture album (config/album.ts). They are not part of any room to tidy up. */
import * as THREE from 'three';
import type { ItemDef } from '../itemTypes';
import { v3 } from './kit';
import { cheeks, EYE, eyes, item, PAL, PI, pyramid, tint } from './outkit';

export const KEEPSAKES: Record<string, ItemDef> = {
  cherryTree: item('Cherry Tree', 'plant', [1.9, 1.96, 1.44], ['#ffb3d0', '#ffd3e4'], (b, c) => {
    const bark = '#7a4a4a';
    b.cyl(0.62, 0.66, 0.09, { y: 0.045, color: '#8fcf8a', seg: 26 });
    b.tube([v3(0.1, 0.05, 0), v3(0.02, 0.35, 0.04), v3(-0.1, 0.65, 0), v3(0.04, 0.95, -0.04)], 0.085, { color: bark, seg: 26 });
    b.tube([v3(-0.06, 0.62, 0), v3(-0.32, 0.84, 0.08), v3(-0.56, 1.12, 0.05)], 0.048, { color: bark, seg: 18 });
    b.tube([v3(0.0, 0.8, 0), v3(0.28, 0.98, 0.04), v3(0.55, 1.1, 0.0)], 0.045, { color: bark, seg: 18 });
    b.tube([v3(0.02, 0.85, 0), v3(0.0, 1.1, -0.2), v3(0.1, 1.35, -0.3)], 0.04, { color: bark, seg: 14 });
    for (const [x, y, z, r] of [[-0.6, 1.22, 0.06, 0.29], [0.62, 1.2, 0.02, 0.28], [0.0, 1.5, -0.05, 0.36], [-0.32, 1.42, -0.18, 0.28], [0.34, 1.42, -0.2, 0.29], [-0.26, 1.24, 0.26, 0.26], [0.26, 1.24, 0.28, 0.27], [0.08, 1.7, -0.1, 0.24], [-0.05, 1.18, -0.4, 0.28]] as const) {
      b.sphere(r, { x, y, z, sy: 0.82, color: tint(c, (r - 0.28) * 0.7), finish: 'fabric', seg: 14 });
      // blossoms on every cloud
      for (let i = 0; i < 22; i++) {
        const a = i * 2.4 + x * 9;
        const h = 0.96 - (i / 22) * 1.4;
        const q = Math.sqrt(1 - Math.min(1, h * h));
        const s = 0.034 + ((i * 7) % 5) * 0.007;
        b.sphere(s, { x: x + Math.cos(a) * q * r * 0.95, y: y + h * r * 0.79, z: z + Math.sin(a) * q * r * 0.95, color: ['#ffffff', '#ff8fbc', '#ffe3ee', '#ff6fa8'][i % 4], finish: 'fabric', seg: 6 });
      }
    }
    for (let i = 0; i < 16; i++) b.cyl(0.026, 0.026, 0.008, { x: Math.cos(i * 2.4) * (0.2 + (i % 5) * 0.09), y: 0.096, z: Math.sin(i * 2.4) * (0.2 + (i % 5) * 0.09), color: i % 2 ? c : '#fff0f6', seg: 6 });
    // a bench to look at it
    b.box(0.44, 0.04, 0.16, { x: -0.3, y: 0.26, z: 0.4, ry: 0.3, color: '#c9503f', r: 0.012 });
    for (const s of [-1, 1]) b.box(0.04, 0.18, 0.13, { x: -0.3 + s * 0.16, y: 0.16, z: 0.4 - s * 0.05, ry: 0.3, color: '#a63f34', r: 0.006 });
  }),
  pyramids: item('Pyramids', 'ceramic', [1.72, 0.98, 1.4], ['#f2cd86', '#f7dfae'], (b, c) => {
    b.cyl(0.84, 0.86, 0.07, { y: 0.035, sz: 0.82, color: tint(c, 0.08), seg: 34 });
    const steps = (x: number, z: number, w: number, h: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const k = 1 - i / n;
        b.box(w * k, h / n + 0.002, w * k, { x, y: 0.07 + (h / n) * (i + 0.5), z, color: tint(c, i % 2 ? -0.035 : 0.02), r: 0.008 });
      }
    };
    steps(-0.14, -0.12, 0.92, 0.74, 9);
    pyramid(b, 0.2, 0.18, 0.72, PAL.gold, { x: -0.14, z: -0.12, finish: 'metal' });
    steps(0.44, 0.14, 0.48, 0.38, 6);
    pyramid(b, 0.12, 0.1, 0.4, PAL.gold, { x: 0.44, z: 0.14, finish: 'metal' });
    steps(-0.58, 0.32, 0.26, 0.2, 4);
    // the way in
    b.box(0.17, 0.2, 0.06, { x: -0.14, y: 0.17, z: 0.35, color: '#4a3526', r: 0.01 });
    b.box(0.25, 0.05, 0.09, { x: -0.14, y: 0.295, z: 0.35, color: tint(c, 0.1), r: 0.01 });
    for (const s of [-1, 1]) {
      b.box(0.045, 0.2, 0.08, { x: -0.14 + s * 0.105, y: 0.17, z: 0.35, color: tint(c, 0.1), r: 0.01 });
      b.cyl(0.012, 0.016, 0.16, { x: -0.14 + s * 0.2, y: 0.15, z: 0.42, color: '#8a5a3f', seg: 6 });
      b.sphere(0.028, { x: -0.14 + s * 0.2, y: 0.25, z: 0.42, sy: 1.4, color: '#ffb02e', finish: 'glow', tag: 'glow', seg: 8 });
    }
    // one palm tree at a little pool
    b.cyl(0.14, 0.14, 0.012, { x: 0.12, y: 0.076, z: 0.52, sz: 0.62, color: '#5fc8e8', finish: 'gloss', seg: 20 });
    b.tube([v3(0.26, 0.07, 0.48), v3(0.29, 0.22, 0.48), v3(0.25, 0.38, 0.5)], 0.018, { color: '#a9764f', seg: 10 });
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      b.sphere(0.09, { x: 0.25 + Math.cos(a) * 0.085, y: 0.385, z: 0.5 + Math.sin(a) * 0.085, sx: 1, sy: 0.16, sz: 0.34, ry: -a, rz: -0.25, color: '#5fae5a', finish: 'fabric', seg: 8 });
    }

  }, { glow: true, light: '#ffd9a0' }),
  sphinxCat: item('The Great Sphinx', 'ceramic', [0.98, 1.12, 1.62], ['#f0c878', '#f7dfae'], (b, c) => {
    const lapis = '#2f5fd0';
    b.box(0.94, 0.12, 1.6, { y: 0.06, color: tint(c, -0.06), r: 0.02 });
    b.box(0.86, 0.06, 1.5, { y: 0.15, color: tint(c, 0.04), r: 0.02 });
    b.capsule(0.27, 0.66, { y: 0.4, z: -0.18, rx: PI / 2, color: c, finish: 'satin' });
    for (const s of [-1, 1]) {
      b.sphere(0.22, { x: s * 0.2, y: 0.36, z: -0.5, sy: 1.05, sz: 1.2, color: tint(c, -0.02), finish: 'satin', seg: 14 });
      b.capsule(0.085, 0.62, { x: s * 0.22, y: 0.265, z: 0.36, rx: PI / 2, color: c, finish: 'satin' });
      b.sphere(0.105, { x: s * 0.22, y: 0.265, z: 0.72, sy: 0.82, color: tint(c, 0.03), finish: 'satin', seg: 11 });
      for (const y of [0.42, 0.52]) b.cyl(0.092, 0.092, 0.03, { x: s * 0.22, y: 0.265, z: y, rx: PI / 2, color: y > 0.5 ? lapis : PAL.gold, finish: 'metal', seg: 16 });
      // the headdress falls beside the face
      for (let i = 0; i < 6; i++) b.box(0.13 - i * 0.004, 0.075, 0.2 - i * 0.008, { x: s * (0.27 + i * 0.012), y: 0.9 - i * 0.072, z: 0.12 + i * 0.012, color: i % 2 ? lapis : PAL.gold, r: 0.02, finish: 'satin' });
      b.cone(0.085, 0.17, { x: s * 0.17, y: 1.04, z: 0.14, rz: -s * 0.2, color: c, finish: 'satin', seg: 12 });
      b.cone(0.05, 0.11, { x: s * 0.17, y: 1.035, z: 0.18, rz: -s * 0.2, sz: 0.5, color: PAL.gold, finish: 'metal', seg: 10 });
    }
    b.sphere(0.27, { y: 0.78, z: 0.18, sx: 1.05, sy: 0.92, color: tint(c, 0.03), finish: 'satin', seg: 20 });
    for (let i = 0; i < 5; i++) b.torus(0.282 - Math.abs(i - 1) * 0.008, 0.02, { y: 0.79, z: 0.14 - i * 0.055, sx: 1.05, sy: 0.97, color: i % 2 ? PAL.gold : lapis, finish: 'satin', seg: 26 });
    eyes(b, 0.8, 0.425, 0.1, 0.048);
    for (const s of [-1, 1]) b.sphere(0.066, { x: s * 0.1, y: 0.8, z: 0.402, sz: 0.4, color: '#ffffff', seg: 12 });
    cheeks(b, 0.71, 0.42, 0.155, 0.03, '#ff9f7a');
    b.sphere(0.022, { y: 0.735, z: 0.455, sx: 1.3, sy: 0.8, color: '#a0563f', seg: 8 });
    b.sphere(0.036, { y: 1.02, z: 0.3, color: '#e8503f', finish: 'gloss', seg: 10 });
    b.torus(0.04, 0.011, { y: 1.02, z: 0.3, color: PAL.gold, finish: 'metal', seg: 16 });
    // collar
    for (const [r, col] of [[0.25, lapis], [0.285, PAL.gold], [0.315, '#19b3a6']] as const) b.torus(r, 0.022, { y: 0.56 - (r - 0.25) * 0.9, z: 0.16, rx: PI / 2 + 0.24, color: col, finish: 'satin', seg: 26 });
    b.tube([v3(0.16, 0.3, -0.72), v3(0.36, 0.28, -0.72), v3(0.42, 0.26, -0.46), v3(0.38, 0.26, -0.28)], 0.045, { color: c, finish: 'satin', seg: 20 });
    b.sphere(0.055, { x: 0.38, y: 0.26, z: -0.26, color: lapis, finish: 'satin', seg: 9 });
    void EYE;
  }),
  pirateShip: item('Pirate Ship', 'wood', [1.0, 1.98, 1.9], ['#b06a3a', '#8a4f2c'], (b, c) => {
    const gold = PAL.gold;
    // the hull: ribs from bow to stern, narrow in front, high at the back
    const hull = (z: number) => {
      const u = (z + 0.8) / 1.6;
      return { w: 0.37 * Math.min(1, Math.sin(Math.min(1, (1 - u) * 1.9 + 0.12) * PI * 0.5)) + 0.02, top: 0.5 + 0.16 * Math.max(0, 0.32 - u) * 3 + 0.2 * Math.max(0, u - 0.72) * 2, keel: 0.1 + 0.32 * Math.max(0, u - 0.74) * 2.2 };
    };
    for (let k = 0; k < 6; k++) {
      const g = new THREE.BufferGeometry();
      const pos: number[] = [];
      const idx: number[] = [];
      const N = 24;
      for (let i = 0; i <= N; i++) {
        const z = -0.8 + (1.6 * i) / N;
        const h = hull(z);
        for (const s of [-1, 1]) for (const e of [0, 1]) {
          const v = (k + e) / 6;
          const bulge = Math.sin(0.42 + v * 1.25);
          pos.push(s * h.w * bulge * (1 + 0.025 * (1 - e)), h.keel + (h.top - h.keel) * v, z);
        }
      }
      for (let i = 0; i < N; i++) {
        const a = i * 4;
        idx.push(a, a + 4, a + 1, a + 1, a + 4, a + 5, a + 2, a + 3, a + 6, a + 3, a + 7, a + 6);
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      b.add(g, { color: k === 4 ? '#e8b04a' : tint(c, (k % 2) * 0.045 - 0.03), finish: 'satin' });
    }
    b.box(0.5, 0.45, 0.05, { y: 0.44, z: -0.79, color: tint(c, -0.05), r: 0.02 });
    for (const x of [-0.14, 0, 0.14]) {
      b.box(0.09, 0.11, 0.03, { x, y: 0.5, z: -0.82, color: '#ffe08a', finish: 'glow', tag: 'glow', r: 0.015 });
      b.box(0.11, 0.022, 0.04, { x, y: 0.43, z: -0.82, color: gold, r: 0.006 });
    }
    // decks
    for (let i = 0; i < 13; i++) {
      const z = -0.36 + i * 0.09;
      const h = hull(z);
      b.box(h.w * 1.9, 0.03, 0.092, { y: 0.44 + Math.max(0, h.top - 0.52) * 0.7, z, color: i % 2 ? '#dca873' : '#d39a62', r: 0.004 });
    }
    b.box(0.6, 0.2, 0.4, { y: 0.54, z: -0.6, color: tint(c, 0.03), r: 0.02 });
    b.box(0.64, 0.03, 0.44, { y: 0.655, z: -0.59, color: '#dca873', r: 0.01 });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const z = -0.36 + i * 0.24;
        const w = hull(z).w;
        b.box(0.03, 0.1, 0.11, { x: s * w * 0.98, y: 0.33, z, color: '#4a2f22', r: 0.01 });
        b.cyl(0.026, 0.032, 0.13, { x: s * (w + 0.045), y: 0.33, z, rz: PI / 2, color: '#3f3a52', finish: 'metal', seg: 12 });
      }
      for (let i = 0; i < 4; i++) b.cyl(0.011, 0.011, 0.1, { x: s * 0.29, y: 0.71, z: -0.77 + i * 0.12, color: gold, seg: 6 });
      b.box(0.022, 0.022, 0.42, { x: s * 0.29, y: 0.765, z: -0.59, color: tint(c, 0.12), r: 0.006 });
    }
    // masts and full sails
    const sail = (z: number, y: number, w: number, h: number, col: string) => {
      const g = new THREE.PlaneGeometry(w, h, 12, 8);
      const p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) / w;
        const v = p.getY(i) / h;
        p.setXYZ(i, p.getX(i) * (1 - 0.1 * (v + 0.5)), p.getY(i) - 0.05 * Math.cos(u * PI) * (v < -0.3 ? -1 : 0), 0.17 * (1 - (2 * u) ** 2) * (1 - (2 * v) ** 2 * 0.75));
      }
      const back = g.clone();
      back.scale(1, 1, 1);
      const ix = back.getIndex()!;
      for (let i = 0; i < ix.count; i += 3) {
        const t = ix.getX(i);
        ix.setX(i, ix.getX(i + 2));
        ix.setX(i + 2, t);
      }
      for (const q of [g, back]) {
        q.computeVertexNormals();
        b.add(q, { y, z: z + 0.03, color: col, finish: 'fabric' });
      }
      b.cyl(0.016, 0.016, w * 1.04, { y: y + h / 2, z, rz: PI / 2, color: '#8a5a3f', seg: 8 });
      b.cyl(0.014, 0.014, w * 1.08, { y: y - h / 2, z, rz: PI / 2, color: '#8a5a3f', seg: 8 });
    };
    b.cyl(0.024, 0.034, 1.42, { y: 1.13, z: 0.02, color: '#8a5a3f', seg: 10 });
    b.cyl(0.02, 0.028, 1.02, { y: 0.93, z: 0.46, color: '#8a5a3f', seg: 10 });
    sail(0.02, 1.02, 0.86, 0.5, '#fff6e6');
    sail(0.02, 1.48, 0.62, 0.3, '#fff6e6');
    sail(0.46, 0.92, 0.66, 0.4, '#ff6a72');
    sail(0.46, 1.26, 0.46, 0.22, '#ff6a72');
    // the cat's skull on the big sail
    b.sphere(0.1, { y: 1.05, z: 0.215, sz: 0.25, sy: 0.85, color: '#3f3a5a', seg: 14 });
    b.sphere(0.06, { y: 0.97, z: 0.21, sz: 0.3, sy: 0.7, color: '#3f3a5a', seg: 10 });
    for (const s of [-1, 1]) {
      b.cone(0.036, 0.075, { x: s * 0.066, y: 1.135, z: 0.205, rz: -s * 0.25, sz: 0.3, color: '#3f3a5a', seg: 8 });
      b.sphere(0.026, { x: s * 0.04, y: 1.055, z: 0.238, sz: 0.3, color: '#ffe08a', seg: 8 });
      b.cyl(0.013, 0.013, 0.3, { y: 0.93, z: 0.196, rz: s * 1.1, color: '#3f3a5a', seg: 6 });
    }
    // crow's nest and flag
    b.cyl(0.09, 0.07, 0.09, { y: 1.71, z: 0.02, color: tint(c, 0.06), seg: 14 });
    b.torus(0.09, 0.012, { y: 1.755, z: 0.02, rx: PI / 2, color: gold, seg: 18 });
    b.box(0.26, 0.15, 0.012, { x: 0.15, y: 1.88, z: 0.02, ry: 0.15, color: '#3f3a5a', r: 0.004, finish: 'fabric' });
    b.sphere(0.03, { x: 0.15, y: 1.885, z: 0.03, sz: 0.4, color: '#ffffff', seg: 8 });
    b.sphere(0.02, { y: 1.97, z: 0.02, color: gold, finish: 'metal', seg: 8 });
    // bowsprit with a golden cat
    b.cyl(0.018, 0.026, 0.5, { y: 0.72, z: 0.84, rx: PI / 2 - 0.42, color: '#8a5a3f', seg: 8 });
    b.box(0.1, 0.42, 0.06, { y: 0.45, z: 0.775, color: '#e8b04a', r: 0.02, finish: 'satin' });
    b.sphere(0.066, { y: 0.6, z: 0.86, color: gold, finish: 'metal', seg: 12 });
    for (const s of [-1, 1]) b.cone(0.024, 0.055, { x: s * 0.036, y: 0.666, z: 0.86, rz: -s * 0.25, color: gold, finish: 'metal', seg: 8 });
    b.capsule(0.05, 0.12, { y: 0.49, z: 0.82, rx: 0.25, color: gold, finish: 'metal' });
    // ropes
    for (const s of [-1, 1]) for (const [y1, z1] of [[1.68, 0.02], [1.4, 0.46]] as const) b.tube([v3(0, y1, z1), v3(s * 0.2, (y1 + 0.5) / 2 + 0.02, z1 - 0.06), v3(s * 0.33, 0.5, z1 - 0.1)], 0.006, { color: '#e6c68e', seg: 10 });
    // a wave below
    b.cyl(0.5, 0.52, 0.12, { y: 0.06, sz: 1.8, color: '#3f9fe0', finish: 'gloss', seg: 36 });
    b.cyl(0.44, 0.44, 0.02, { y: 0.125, sz: 1.92, color: '#e8f8ff', seg: 36 });
    for (let i = 0; i < 18; i++) b.sphere(0.06 + (i % 3) * 0.014, { x: Math.cos(i * 0.349) * 0.45, y: 0.12, z: Math.sin(i * 0.349) * 0.84, sy: 0.6, color: i % 2 ? '#ffffff' : '#bfe8ff', finish: 'fabric', seg: 8 });
  }, { glow: true, light: '#ffe08a' }),
};
