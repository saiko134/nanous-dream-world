/**
 * Furniture that was made for Duddley's house itself: televisions, a running
 * wheel, a pond for the garden … It joins the big library of Dream Rooms, so
 * everything in the house is built, coloured and drawn the same way.
 */
import * as THREE from 'three';
import { heartShape, starShape, type ModelBuilder } from '../three/builder';
import { SoftMaterial } from '../three/softMaterial';
import { mulberry32 } from '../core/util';
import type { ItemDef } from '../games/dreamrooms/itemTypes';
import { ITEMS } from '../games/dreamrooms/items';
import { PAL, WOOD, splayLegs, tint } from '../games/dreamrooms/items/kit';
import { PI, flower, item } from '../games/dreamrooms/items/outkit';
import { tellyTexture } from './telly';

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TAU = PI * 2;
const INK = '#2f2745';

/** a screen that can be switched on; `off` is what you see when it is not */
function screen(g: THREE.Group, w: number, h: number, x: number, y: number, z: number) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new SoftMaterial({ color: '#8f8aa8', map: tellyTexture(), emissive: new THREE.Color('#ffffff'), emissiveMap: tellyTexture(), emissiveIntensity: 0.85, rough: 0.9, rim: 0 }),
  );
  m.position.set(x, y, z);
  m.name = 'screen';
  m.userData.tag = 'screen';
  m.castShadow = false;
  g.add(m);
}
/** a part that moves by itself: built around its own middle, then hung in place */
function part(g: THREE.Group, tag: string, geo: THREE.BufferGeometry, color: string, at: [number, number, number], o: { rough?: number; emissive?: string; opacity?: number } = {}) {
  const m = new THREE.Mesh(
    geo,
    new SoftMaterial({
      color,
      rough: o.rough ?? 0.5,
      ...(o.emissive ? { emissive: new THREE.Color(o.emissive), emissiveIntensity: 0.6 } : {}),
      ...(o.opacity ? { transparent: true, opacity: o.opacity, depthWrite: false } : {}),
    }),
  );
  m.position.set(...at);
  m.name = tag;
  m.userData.tag = tag;
  m.userData.home = [...at];
  m.castShadow = false;
  g.add(m);
  return m;
}
const fishShape = () => {
  const s = new THREE.Shape();
  s.moveTo(0.075, 0);
  s.quadraticCurveTo(0.03, 0.05, -0.03, 0.022);
  s.lineTo(-0.085, 0.05);
  s.quadraticCurveTo(-0.065, 0, -0.085, -0.05);
  s.lineTo(-0.03, -0.022);
  s.quadraticCurveTo(0.03, -0.05, 0.075, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.01, bevelSegments: 1, curveSegments: 6 });
  g.translate(0, 0, -0.007);
  return g;
};
/** an ivy tendril with leaves */
function tendril(b: ModelBuilder, x: number, y: number, z: number, len: number, seed: number, color: string) {
  const r = mulberry32(seed);
  const pts = [v3(x, y, z)];
  for (let i = 1; i <= 4; i++) pts.push(v3(x + Math.sin(i * 1.3 + seed) * 0.03, y - (len * i) / 4, z + 0.01 * i));
  b.tube(pts, 0.007, { color: '#5c9a5a', seg: 10 });
  const n = Math.round(len / 0.055);
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n;
    const s = i % 2 ? 1 : -1;
    const w = 0.03 + r() * 0.014;
    b.sphere(w, {
      x: x + Math.sin(k * 5.2 + seed) * 0.03 + s * 0.03,
      y: y - len * k,
      z: z + 0.015 + k * 0.03,
      sx: 1.1,
      sy: 0.75,
      sz: 0.3,
      rz: s * 0.6,
      color: tint(color, (r() - 0.5) * 0.14),
      finish: 'fabric',
      seg: 7,
    });
  }
}
/** a flat, soft cut-out that lies on the floor */
const pad = (b: ModelBuilder, x: number, z: number, r: number, color: string, o: { sx?: number; sz?: number; y?: number; ry?: number } = {}) => {
  b.cyl(r, r, 0.03, { x, z, y: (o.y ?? 0) + 0.016, sx: o.sx, sz: o.sz, ry: o.ry, color: tint(color, -0.07), finish: 'fabric', seg: 34 });
  b.cyl(r * 0.93, r * 0.95, 0.03, { x, z, y: (o.y ?? 0) + 0.021, sx: o.sx, sz: o.sz, ry: o.ry, color, finish: 'fabric', seg: 34 });
};

export const HOUSE_ITEMS: Record<string, ItemDef> = {
  /* ---------------- seats ---------------- */
  hBeanbag: item('Beanbag', 'textile', [0.86, 0.62, 0.86], [PAL.rose, PAL.lav, PAL.mint, PAL.sky, PAL.butter], (b, c) => {
    b.sphere(0.43, { y: 0.2, sy: 0.5, color: tint(c, -0.05), finish: 'fabric', seg: 26 });
    b.sphere(0.36, { y: 0.32, z: -0.06, sy: 0.66, color: c, finish: 'fabric', seg: 26 });
    b.sphere(0.2, { y: 0.48, z: -0.2, sx: 1.25, sy: 0.7, sz: 0.62, color: tint(c, 0.03), finish: 'fabric', seg: 18 });
    // seams that run to the top
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.3;
      const p = (r: number, y: number) => v3(Math.cos(a) * r, y, Math.sin(a) * r * 0.98);
      b.tube([p(0.43, 0.18), p(0.405, 0.3), p(0.33, 0.44), p(0.2, 0.535)], 0.008, { color: tint(c, -0.14), seg: 12 });
    }
    b.torus(0.07, 0.014, { y: 0.565, z: -0.13, rx: PI / 2 - 0.4, color: tint(c, -0.16), seg: 14 });
  }),
  hEgg: item('Egg Chair', 'textile', [0.98, 1.4, 0.86], ['#fffaf2', PAL.blush, PAL.mint], (b, c) => {
    // half an egg, open at the front
    b.sphere(0.5, { y: 0.88, z: 0.02, sy: 1.02, sz: 0.86, ry: -PI / 2, phi: [-PI * 0.5 - 0.42, PI + 0.84], color: c, finish: 'gloss', seg: 34 });
    b.sphere(0.462, { y: 0.88, z: 0.02, sx: -1, sy: 1.02, sz: 0.86, ry: PI / 2, phi: [-PI * 0.5 - 0.46, PI + 0.92], color: PAL.rose, finish: 'fabric', seg: 34 });
    b.torus(0.475, 0.03, { y: 0.88, z: 0.2, sx: 0.93, sy: 0.955, color: tint(c, -0.06), finish: 'gloss', seg: 44 });
    b.sphere(0.36, { y: 0.58, z: 0.06, sy: 0.38, sz: 0.88, color: tint(PAL.rose, 0.05), finish: 'fabric', seg: 22 });
    b.sphere(0.17, { x: -0.15, y: 0.86, z: -0.08, sy: 0.9, sz: 0.5, rz: 0.2, rx: -0.25, color: PAL.butter, finish: 'fabric', seg: 14 });
    b.sphere(0.15, { x: 0.18, y: 0.82, z: -0.04, sy: 0.9, sz: 0.5, rz: -0.3, rx: -0.25, color: '#ffffff', finish: 'fabric', seg: 14 });
    b.cyl(0.05, 0.05, 0.34, { y: 0.24, color: PAL.gold, finish: 'metal', seg: 14 });
    b.lathe(
      [
        [0, 0.07],
        [0.1, 0.065],
        [0.3, 0.035],
        [0.33, 0.015],
        [0.33, 0],
      ],
      { color: PAL.gold, finish: 'metal', seg: 30 },
    );
  }),
  hCanopy: item(
    'Canopy Bed',
    'wood',
    [1.66, 1.98, 2.0],
    [PAL.rose, PAL.lav, PAL.sky],
    (b, c) => {
      const wood = WOOD.white;
      for (const x of [-0.76, 0.76])
        for (const z of [-0.93, 0.93]) {
          b.cyl(0.034, 0.042, 1.86, { x, y: 0.93, z, color: wood, finish: 'satin', seg: 12 });
          b.sphere(0.062, { x, y: 1.9, z, color: PAL.gold, finish: 'metal', seg: 12 });
          for (const y of [0.22, 0.6]) b.torus(0.044, 0.014, { x, y, z, rx: PI / 2, color: PAL.gold, finish: 'metal', seg: 14 });
        }
      for (const z of [-0.93, 0.93]) b.capsule(0.024, 1.5, { y: 1.8, z, rz: PI / 2, color: wood, finish: 'satin' });
      for (const x of [-0.76, 0.76]) b.capsule(0.024, 1.84, { x, y: 1.8, rx: PI / 2, color: wood, finish: 'satin' });
      b.box(1.56, 0.2, 1.9, { y: 0.24, color: wood, r: 0.05, finish: 'satin' });
      b.box(1.48, 0.2, 1.84, { y: 0.42, color: '#ffffff', r: 0.09, seg: 3, finish: 'fabric' });
      b.box(1.54, 0.13, 1.2, { y: 0.5, z: 0.33, color: c, r: 0.06, seg: 3, finish: 'fabric' });
      b.box(1.55, 0.05, 0.2, { y: 0.56, z: -0.24, color: '#fff6ee', r: 0.025, finish: 'fabric' });
      const s = heartShape(0.1);
      for (let i = 0; i < 3; i++) b.shape(s, 0.01, { x: -0.42 + i * 0.42, y: 0.572, z: 0.35, rx: -PI / 2, color: '#fff6ee', finish: 'fabric', bevel: 0.004 });
      for (const x of [-0.36, 0.36]) b.box(0.58, 0.16, 0.34, { x, y: 0.6, z: -0.68, rx: -0.32, color: x < 0 ? '#ffffff' : tint(c, 0.08), r: 0.075, seg: 3, finish: 'fabric' });
      b.shape(heartShape(0.52), 0.07, { y: 0.86, z: -0.92, color: tint(c, 0.04), finish: 'fabric', bevel: 0.025 });
      // the cloth above, in soft waves, and curtains tied to the posts
      for (let i = 0; i < 9; i++) b.sphere(0.11, { x: -0.7 + i * 0.175, y: 1.8, z: 0, sx: 0.92, sy: 0.28, sz: 8.4, color: i % 2 ? tint(c, 0.12) : '#fffafc', finish: 'fabric', seg: 10 });
      for (const x of [-0.76, 0.76])
        for (const z of [-0.93, 0.93]) {
          for (let i = 0; i < 3; i++) {
            const dx = -Math.sign(x) * (0.03 + i * 0.07);
            b.tube([v3(x + dx * 1.7, 1.78, z), v3(x + dx * 1.35, 1.35, z), v3(x + dx * 0.55, 0.95, z), v3(x + dx * 0.9, 0.5, z)], 0.045, {
              color: i % 2 ? '#fffafc' : tint(c, 0.12),
              finish: 'fabric',
              seg: 14,
            });
          }
          b.torus(0.075, 0.016, { x: x - Math.sign(x) * 0.05, y: 0.95, z, rx: PI / 2, color: PAL.gold, finish: 'metal', seg: 14 });
        }
      for (let i = 0; i < 14; i++) b.sphere(0.02, { x: -0.72 + i * 0.111, y: 1.735 - Math.abs(Math.sin(i * PI * 0.5)) * 0.03, z: 0.95, color: '#fff0b8', finish: 'glow', tag: 'glow', seg: 7 });
    },
    { glow: true, light: '#ffe3b0' },
  ),

  /* ---------------- television and music ---------------- */
  hTvRetro: item(
    'Retro TV',
    'wood',
    [0.92, 1.3, 0.5],
    ['#e79a5b', PAL.rose, PAL.mint, PAL.sky],
    (b, c) => {
      splayLegs(b, 0.74, 0.42, 0.36, WOOD.walnut, 0.08);
      b.box(0.9, 0.64, 0.42, { y: 0.67, color: c, r: 0.09, seg: 3, finish: 'satin' });
      b.box(0.84, 0.58, 0.02, { y: 0.67, z: 0.208, color: tint(c, 0.1), r: 0.01, finish: 'satin' });
      b.box(0.6, 0.48, 0.05, { x: -0.1, y: 0.67, z: 0.2, color: INK, r: 0.024, finish: 'gloss' });
      // knobs and a little loudspeaker
      for (const y of [0.82, 0.69]) {
        b.cyl(0.05, 0.05, 0.03, { x: 0.32, y, z: 0.225, rx: PI / 2, color: '#fff6e8', finish: 'gloss', seg: 18 });
        b.box(0.012, 0.07, 0.02, { x: 0.32, y, z: 0.245, rz: y > 0.8 ? 0.6 : -0.4, color: PAL.berry, r: 0.004 });
      }
      for (let i = 0; i < 4; i++) b.box(0.12, 0.012, 0.01, { x: 0.32, y: 0.58 - i * 0.03, z: 0.222, color: tint(c, -0.2), r: 0.004 });
      b.cyl(0.05, 0.08, 0.04, { y: 1.0, z: -0.04, color: INK, seg: 14 });
      for (const s of [-1, 1]) {
        b.cyl(0.007, 0.007, 0.34, { x: s * 0.09, y: 1.15, z: -0.04, rz: -s * 0.5, color: PAL.silver, finish: 'metal', seg: 6 });
        b.sphere(0.022, { x: s * 0.172, y: 1.3, z: -0.04, color: PAL.berry, finish: 'gloss', seg: 9 });
      }
    },
    { surfaces: [0.99], post: (g) => screen(g, 0.53, 0.42, -0.1, 0.67, 0.2265) },
  ),
  hTvFlat: item(
    'Flat TV',
    'metal',
    [1.44, 0.88, 0.1],
    [INK, '#fffaf2', PAL.gold],
    (b, c) => {
      b.box(1.44, 0.86, 0.06, { y: 0.45, z: 0.035, color: c, r: 0.026, finish: 'gloss' });
      b.box(0.5, 0.4, 0.04, { y: 0.45, z: 0.0, color: INK, r: 0.02 });
      b.box(0.24, 0.022, 0.03, { y: 0.02, z: 0.05, color: PAL.silver, r: 0.01, finish: 'metal' });
      b.sphere(0.012, { x: 0.62, y: 0.045, z: 0.066, color: '#7fffb0', finish: 'glow', tag: 'glow', seg: 8 });
    },
    { mount: 'wall', post: (g) => screen(g, 1.35, 0.765, 0, 0.465, 0.0665) },
  ),
  hTvCabinet: item(
    'TV Cabinet',
    'wood',
    [1.72, 1.42, 0.48],
    [WOOD.honey, WOOD.white, WOOD.walnut],
    (b, c) => {
      splayLegs(b, 1.6, 0.42, 0.16, WOOD.walnut, 0.1);
      b.box(1.7, 0.36, 0.44, { y: 0.34, color: c, r: 0.04, finish: 'satin' });
      for (const x of [-0.56, 0.56]) {
        b.box(0.5, 0.27, 0.02, { x, y: 0.34, z: 0.222, color: tint(c, 0.06), r: 0.01, finish: 'satin' });
        b.sphere(0.024, { x: x - Math.sign(x) * 0.18, y: 0.34, z: 0.245, color: PAL.gold, finish: 'metal', seg: 10 });
      }
      // open in the middle: a game console, films, a sleeping blanket
      b.box(0.54, 0.27, 0.02, { y: 0.34, z: 0.224, color: tint(c, -0.28), r: 0.006 });
      b.box(0.26, 0.07, 0.06, { x: -0.1, y: 0.25, z: 0.23, color: '#fffaf2', r: 0.02, finish: 'gloss' });
      b.sphere(0.012, { x: -0.19, y: 0.255, z: 0.262, color: '#8fd8ff', finish: 'glow', tag: 'glow', seg: 8 });
      for (let i = 0; i < 6; i++)
        b.box(0.03, 0.15 + (i % 3) * 0.015, 0.05, { x: 0.09 + i * 0.033, y: 0.295, z: 0.225, color: [PAL.rose, PAL.butter, PAL.sky, PAL.mint, PAL.lav, PAL.peach][i], r: 0.005 });
      // the television on its foot
      b.box(0.5, 0.025, 0.22, { y: 0.535, z: -0.02, color: INK, r: 0.01, finish: 'gloss' });
      b.box(0.09, 0.09, 0.05, { y: 0.57, z: -0.04, color: INK, r: 0.01 });
      b.box(1.38, 0.82, 0.06, { y: 1.0, z: -0.03, color: INK, r: 0.026, finish: 'gloss' });
      // speakers and a plant
      for (const x of [-0.78, 0.78]) {
        b.box(0.11, 0.34, 0.14, { x, y: 0.69, color: INK, r: 0.03, finish: 'satin' });
        for (const [y, r] of [
          [0.62, 0.04],
          [0.75, 0.026],
        ])
          b.cyl(r, r, 0.012, { x, y, z: 0.072, rx: PI / 2, color: '#8f8aa8', finish: 'metal', seg: 16 });
      }
    },
    { glow: true, post: (g) => screen(g, 1.3, 0.735, 0, 1.0, 0.0015) },
  ),
  hTvCinema: item(
    'Home Cinema',
    'textile',
    [2.2, 1.42, 0.2],
    [PAL.berry, '#6a56b8', '#2f8f7a'],
    (b, c) => {
      b.box(1.76, 1.06, 0.06, { y: 0.68, z: 0.03, color: INK, r: 0.02, finish: 'gloss' });
      for (const y of [0.13, 1.23]) b.box(1.86, 0.06, 0.09, { y, z: 0.045, color: PAL.gold, r: 0.02, finish: 'metal' });
      for (const x of [-0.92, 0.92]) b.box(0.06, 1.16, 0.09, { x, y: 0.68, z: 0.045, color: PAL.gold, r: 0.02, finish: 'metal' });
      // heavy curtains, drawn aside
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.capsule(0.034, 1.12, { x: s * (0.84 + i * 0.058), y: 0.66, z: 0.1 + (i % 2) * 0.03, color: tint(c, i % 2 ? 0 : -0.07), finish: 'fabric' });
      for (let i = 0; i < 8; i++) {
        const x = -0.94 + i * 0.2686;
        b.sphere(0.15, { x, y: 1.29, z: 0.1, sy: 0.72, sz: 0.42, color: tint(c, i % 2 ? 0.02 : -0.05), finish: 'fabric', seg: 14 });
        b.sphere(0.022, { x: x + 0.134, y: 1.2, z: 0.16, color: PAL.gold, finish: 'metal', seg: 8 });
      }
      b.box(2.18, 0.07, 0.14, { y: 1.385, z: 0.08, color: PAL.gold, r: 0.03, finish: 'metal' });
      for (let i = 0; i < 13; i++) b.sphere(0.024, { x: -0.96 + i * 0.16, y: 0.075, z: 0.1, color: '#fff0b8', finish: 'glow', tag: 'glow', seg: 9 });
      b.box(2.02, 0.05, 0.1, { y: 0.04, z: 0.06, color: tint(PAL.gold, -0.1), r: 0.02, finish: 'metal' });
      b.shape(starShape(0.1, 0.045), 0.03, { y: 1.36, z: 0.18, color: '#fff0b8', finish: 'metal', bevel: 0.01 });
    },
    { mount: 'wall', glow: true, light: '#ffe3b0', post: (g) => screen(g, 1.68, 0.98, 0, 0.68, 0.0665) },
  ),
  hGamer: item(
    'Gaming Corner',
    'metal',
    [1.42, 1.3, 0.72],
    [PAL.lav, PAL.rose, PAL.mint],
    (b, c) => {
      b.box(1.42, 0.05, 0.68, { y: 0.72, color: INK, r: 0.02, finish: 'satin' });
      b.box(1.36, 0.012, 0.02, { y: 0.72, z: 0.342, color: c, finish: 'glow', tag: 'glow', r: 0.004 });
      for (const x of [-0.6, 0.6]) {
        b.box(0.06, 0.7, 0.5, { x, y: 0.36, color: '#fffaf2', r: 0.02, finish: 'satin' });
        b.box(0.1, 0.04, 0.64, { x, y: 0.02, color: INK, r: 0.015 });
      }
      // two screens next to each other
      for (const s of [-1, 1]) {
        b.box(0.62, 0.38, 0.04, { x: s * 0.31, y: 1.06, z: -0.16, ry: -s * 0.2, color: INK, r: 0.016, finish: 'gloss' });
        b.cyl(0.02, 0.02, 0.16, { x: s * 0.31, y: 0.82, z: -0.2, color: PAL.silver, finish: 'metal', seg: 8 });
        b.cyl(0.1, 0.1, 0.014, { x: s * 0.31, y: 0.752, z: -0.18, color: PAL.silver, finish: 'metal', seg: 18 });
      }
      // keyboard in all colours of the rainbow, a mouse that looks like a mouse
      b.box(0.5, 0.025, 0.17, { x: -0.08, y: 0.758, z: 0.16, color: '#fffaf2', r: 0.01 });
      const row = ['#ff8fae', '#ffb07a', '#ffe07a', '#8fe0a8', '#8fd0ff', '#b9a5f0'];
      for (let i = 0; i < 12; i++) for (let k = 0; k < 3; k++) b.box(0.032, 0.014, 0.038, { x: -0.3 + i * 0.04, y: 0.776, z: 0.115 + k * 0.045, color: row[(i + k) % 6], r: 0.005 });
      b.sphere(0.045, { x: 0.32, y: 0.765, z: 0.17, sz: 1.3, sy: 0.55, color: '#b9b2c9', finish: 'satin', seg: 12 });
      for (const s of [-1, 1]) b.sphere(0.02, { x: 0.32 + s * 0.026, y: 0.786, z: 0.13, sz: 0.4, color: PAL.rose, seg: 8 });
      // the computer with a window, and a headset with ears
      b.box(0.2, 0.42, 0.44, { x: 0.42, y: 0.24, z: -0.02, color: INK, r: 0.02, finish: 'gloss' });
      b.torus(0.065, 0.013, { x: 0.42, y: 0.33, z: 0.2, color: c, finish: 'glow', tag: 'glow', seg: 20 });
      b.torus(0.065, 0.013, { x: 0.42, y: 0.16, z: 0.2, color: c, finish: 'glow', tag: 'glow', seg: 20 });
      b.torus(0.1, 0.016, { x: 0.56, y: 0.86, z: 0.05, arc: PI, color: c, finish: 'satin', seg: 18 });
      for (const s of [-1, 1]) {
        b.cyl(0.045, 0.045, 0.045, { x: 0.56 + s * 0.1, y: 0.84, z: 0.05, rz: PI / 2, color: c, finish: 'satin', seg: 14 });
        b.cone(0.03, 0.06, { x: 0.56 + s * 0.05, y: 0.98, z: 0.05, rz: -s * 0.3, color: c, seg: 8 });
      }
    },
    {
      glow: true,
      post: (g) => {
        for (const s of [-1, 1]) {
          screen(g, 0.57, 0.33, s * 0.31, 1.06, -0.16);
          const m = g.children.at(-1)!;
          m.rotation.y = -s * 0.2;
          m.position.x += -s * Math.sin(0.2) * 0.022;
          m.position.z += Math.cos(0.2) * 0.022;
        }
      },
    },
  ),
  hJukebox: item(
    'Jukebox',
    'wood',
    [0.84, 1.42, 0.52],
    ['#e8604f', '#7a5fd0', '#2fa08a'],
    (b, c) => {
      const arch = (w: number, h: number) => {
        const s = new THREE.Shape();
        s.moveTo(-w / 2, 0);
        s.lineTo(-w / 2, h - w / 2);
        s.absarc(0, h - w / 2, w / 2, PI, 0, true);
        s.lineTo(w / 2, 0);
        s.closePath();
        return s;
      };
      b.shape(arch(0.8, 1.38), 0.42, { y: 0.02, color: c, finish: 'gloss', bevel: 0.02, curveSeg: 20 });
      b.shape(arch(0.6, 1.16), 0.02, { y: 0.1, z: 0.232, color: '#ffe9c4', finish: 'satin', bevel: 0.005, curveSeg: 18 });
      // tubes of light around the front
      for (const [r, col] of [
        [0.36, '#ffd35c'],
        [0.325, '#ff8fae'],
      ] as const) {
        b.torus(r, 0.017, { y: 0.98, z: 0.245, arc: PI, color: col, finish: 'glow', tag: 'glow', seg: 30 });
        for (const s of [-1, 1]) b.capsule(0.017, 0.86, { x: s * r, y: 0.53, z: 0.245, color: col, finish: 'glow', tag: 'glow' });
      }
      // records behind the window
      b.shape(arch(0.5, 0.42), 0.02, { y: 0.84, z: 0.24, color: '#5a3f9a', finish: 'gloss', bevel: 0.004, curveSeg: 16 });
      for (let i = 0; i < 5; i++) {
        b.cyl(0.12, 0.12, 0.01, { x: -0.13 + i * 0.065, y: 0.98, z: 0.262 + (i === 2 ? 0.012 : 0), rx: PI / 2, color: INK, finish: 'gloss', seg: 20 });
        b.cyl(0.04, 0.04, 0.012, { x: -0.13 + i * 0.065, y: 0.98, z: 0.265 + (i === 2 ? 0.012 : 0), rx: PI / 2, color: [PAL.rose, PAL.butter, PAL.sky, PAL.mint, PAL.lav][i], seg: 12 });
      }
      for (let i = 0; i < 8; i++)
        b.box(0.05, 0.03, 0.02, { x: -0.21 + (i % 4) * 0.14, y: 0.76 - Math.floor(i / 4) * 0.05, z: 0.255, color: i % 2 ? '#ffffff' : PAL.butter, r: 0.006, finish: 'gloss' });
      // the golden grille with a heart
      for (let i = 0; i < 7; i++) b.box(0.014, 0.4, 0.016, { x: -0.18 + i * 0.06, y: 0.42, z: 0.25, color: PAL.gold, finish: 'metal', r: 0.004 });
      b.shape(heartShape(0.17), 0.02, { y: 0.42, z: 0.262, color: '#ff8fae', finish: 'gloss', bevel: 0.008 });
      b.box(0.86, 0.1, 0.48, { y: 0.05, color: PAL.gold, r: 0.03, finish: 'metal' });
      b.sphere(0.05, { y: 1.42, z: 0.18, color: PAL.gold, finish: 'metal', seg: 12 });
    },
    { glow: true, light: '#ffb0c8' },
  ),

  /* ---------------- plants ---------------- */
  hIvy: item(
    'Hanging Ivy',
    'plant',
    [0.62, 1.1, 0.42],
    ['#6fbf73', '#8fcf6a', '#5fae9a'],
    (b, c) => {
      b.box(0.05, 0.22, 0.03, { y: 0.98, z: 0.015, color: PAL.gold, r: 0.01, finish: 'metal' });
      b.tube([v3(0, 1.04, 0.02), v3(0, 1.08, 0.12), v3(0, 1.02, 0.2)], 0.012, { color: PAL.gold, finish: 'metal', seg: 12 });
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + 0.4;
        b.tube([v3(0, 1.02, 0.2), v3(Math.cos(a) * 0.09, 0.86, 0.2 + Math.sin(a) * 0.09), v3(Math.cos(a) * 0.13, 0.68, 0.2 + Math.sin(a) * 0.13)], 0.006, { color: '#fff3dc', seg: 8 });
      }
      b.lathe(
        [
          [0, 0.5],
          [0.09, 0.5],
          [0.13, 0.56],
          [0.15, 0.68],
          [0.14, 0.7],
          [0.12, 0.68],
        ],
        { z: 0.2, color: '#fff6ee', finish: 'gloss', seg: 24 },
      );
      b.torus(0.142, 0.012, { y: 0.6, z: 0.2, rx: PI / 2, color: PAL.rose, seg: 20 });
      for (let i = 0; i < 16; i++)
        b.sphere(0.055, { x: Math.cos(i * 2.4) * 0.12, y: 0.73 + (i % 4) * 0.022, z: 0.2 + Math.sin(i * 2.4) * 0.12, sy: 0.7, color: tint(c, ((i % 5) - 2) * 0.03), finish: 'fabric', seg: 8 });
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * PI * 1.5 - 0.6;
        tendril(b, Math.cos(a) * 0.16, 0.7, 0.2 + Math.sin(a) * 0.14, 0.28 + ((i * 5) % 7) * 0.06, i + 2, c);
      }
    },
    { mount: 'wall', anim: 'sway' },
  ),
  hLivingWall: item(
    'Living Wall',
    'plant',
    [1.24, 1.46, 0.24],
    [PAL.rose, PAL.butter, PAL.lav],
    (b, c) => {
      b.box(1.24, 1.46, 0.05, { y: 0.73, z: 0.025, color: WOOD.walnut, r: 0.02, finish: 'satin' });
      b.box(1.12, 1.34, 0.05, { y: 0.73, z: 0.045, color: '#4f8f55', r: 0.01, finish: 'fabric' });
      const r = mulberry32(12);
      const green = ['#6fbf73', '#8fcf6a', '#4fa35d', '#a6d98a', '#5fae7a'];
      for (let i = 0; i < 150; i++) {
        const x = (r() - 0.5) * 1.04;
        const y = 0.1 + r() * 1.26;
        const s = 0.05 + r() * 0.035;
        b.sphere(s, { x, y, z: 0.09 + r() * 0.05, sx: 0.7 + r() * 0.4, sy: 1, sz: 0.4, rz: (r() - 0.5) * 2.4, color: green[Math.floor(r() * 5)], finish: 'fabric', seg: 7 });
      }
      for (let i = 0; i < 20; i++) flower(b, (r() - 0.5) * 0.98, 0.14 + r() * 1.18, 0.16 + r() * 0.02, 0.05 + r() * 0.025, i % 3 ? c : '#ffffff');
      for (let i = 0; i < 6; i++) tendril(b, -0.45 + i * 0.18, 0.3 + (i % 3) * 0.12, 0.13, 0.26 + (i % 2) * 0.12, i + 20, '#7fc77a');
    },
    { mount: 'wall' },
  ),

  /* ---------------- lights ---------------- */
  hLightTree: item(
    'Tree of Lights',
    'wood',
    [0.92, 1.56, 0.8],
    ['#fff0b8', '#ffc4d8', '#c4e6ff'],
    (b, c) => {
      b.lathe(
        [
          [0, 0.24],
          [0.15, 0.24],
          [0.19, 0.2],
          [0.17, 0.03],
          [0.14, 0],
          [0, 0],
        ],
        { color: '#fffaf2', finish: 'gloss', seg: 26 },
      );
      b.cyl(0.165, 0.165, 0.02, { y: 0.235, color: '#c9b8e8', finish: 'fabric', seg: 20 });
      b.tube([v3(0, 0.2, 0), v3(0.03, 0.55, 0.01), v3(-0.02, 0.95, 0), v3(0.01, 1.3, 0)], 0.032, { color: '#fffaf6', seg: 16 });
      const r = mulberry32(5);
      for (let i = 0; i < 15; i++) {
        const a = i * 2.4;
        const y = 0.52 + (i / 15) * 0.72;
        const len = 0.42 - (i / 15) * 0.2;
        const tip = v3(Math.cos(a) * len, y + 0.24 + r() * 0.08, Math.sin(a) * len * 0.86);
        const mid = v3(Math.cos(a) * len * 0.55, y + 0.09, Math.sin(a) * len * 0.5);
        b.tube([v3(0, y, 0), mid, tip], 0.012, { color: '#fffaf6', seg: 8 });
        for (const [p, s] of [
          [tip, 0.034],
          [mid, 0.024],
        ] as const)
          b.sphere(s, { x: p.x, y: p.y + 0.015, z: p.z, color: c, finish: 'glow', tag: 'glow', seg: 9 });
        b.tube([mid, v3(mid.x * 1.3 + 0.05, mid.y + 0.13, mid.z * 1.3)], 0.008, { color: '#fffaf6', seg: 4 });
        b.sphere(0.026, { x: mid.x * 1.3 + 0.05, y: mid.y + 0.14, z: mid.z * 1.3, color: c, finish: 'glow', tag: 'glow', seg: 9 });
      }
    },
    { glow: true, light: '#ffe3b0' },
  ),
  hDisco: item(
    'Disco Ball',
    'metal',
    [0.9, 1.72, 0.7],
    ['#e9ecff', '#ffd9a0', '#ffc4dc'],
    (b, c) => {
      b.lathe(
        [
          [0, 0.1],
          [0.24, 0.09],
          [0.3, 0.04],
          [0.3, 0],
        ],
        { x: -0.12, color: INK, finish: 'gloss', seg: 28 },
      );
      for (let i = 0; i < 10; i++)
        b.sphere(0.02, {
          x: -0.12 + Math.cos((i / 10) * TAU) * 0.26,
          y: 0.07,
          z: Math.sin((i / 10) * TAU) * 0.26,
          color: ['#ff8fae', '#ffe07a', '#8fd0ff', '#8fe0a8'][i % 4],
          finish: 'glow',
          tag: 'glow',
          seg: 8,
        });
      b.tube([v3(-0.12, 0.08, 0), v3(-0.34, 0.6, 0), v3(-0.34, 1.2, 0), v3(-0.12, 1.62, 0), v3(0.14, 1.6, 0), v3(0.16, 1.48, 0)], 0.024, { color: PAL.gold, finish: 'metal', seg: 34 });
      b.cyl(0.03, 0.05, 0.05, { x: 0.16, y: 1.46, color: PAL.gold, finish: 'metal', seg: 14 });
      void c;
    },
    {
      glow: true,
      anim: 'spin',
      post: (g, { color }) => {
        // a ball of little mirrors
        const geo = new THREE.SphereGeometry(0.27, 20, 14).toNonIndexed();
        const n = geo.getAttribute('position').count;
        const col = new Float32Array(n * 3);
        const base = new THREE.Color(color);
        const r = mulberry32(3);
        const k = new THREE.Color();
        const tones = ['#ffffff', '#ffc4dc', '#c4e0ff', '#fff0b8', '#d9c9ff'];
        for (let i = 0; i < n; i += 6) {
          k.copy(base)
            .lerp(new THREE.Color(tones[Math.floor(r() * 5)]), 0.75)
            .multiplyScalar(0.62 + r() * 0.5);
          for (let j = 0; j < 6 && i + j < n; j++) k.toArray(col, (i + j) * 3);
        }
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        geo.computeVertexNormals();
        const m = new THREE.Mesh(geo, new SoftMaterial({ vertexColors: true, rough: 0.22, metal: 0.6, rim: 0.5, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.05 }));
        m.position.set(0.16, 1.18, 0);
        m.name = 'spin';
        m.userData.tag = 'spin';
        g.add(m);
      },
    },
  ),

  /* ---------------- rugs ---------------- */
  hRugPaw: item(
    'Paw Rug',
    'textile',
    [1.66, 0.04, 1.5],
    [PAL.rose, PAL.lav, PAL.mint, '#4a4258'],
    (b, c) => {
      pad(b, 0, 0.26, 0.48, c, { sx: 1.16, sz: 0.94 });
      for (const [x, z, r] of [
        [-0.62, -0.1, 0.19],
        [-0.24, -0.5, 0.22],
        [0.24, -0.5, 0.22],
        [0.62, -0.1, 0.19],
      ])
        pad(b, x, z, r, c, { sz: 1.18, ry: -x * 0.5 });
      b.shape(heartShape(0.42), 0.006, { y: 0.041, z: 0.26, rx: -PI / 2, color: tint(c, 0.1), finish: 'fabric', bevel: 0.002 });
    },
    { mount: 'flat' },
  ),
  hRugMoon: item(
    'Moon Rug',
    'textile',
    [1.7, 0.04, 1.5],
    [PAL.butter, PAL.lilac, PAL.sky],
    (b, c) => {
      pad(b, 0, 0, 0.75, '#6a5cb8', { sx: 1.12 });
      const s = new THREE.Shape();
      s.absarc(0, 0, 0.5, 0.9, TAU - 0.9, false);
      s.absarc(0.24, 0, 0.42, TAU - 1.24, 1.24, true);
      b.shape(s, 0.008, { x: -0.1, y: 0.043, rx: -PI / 2, color: c, finish: 'fabric', bevel: 0.003, curveSeg: 26 });
      for (const [x, z, r] of [
        [0.3, -0.3, 0.13],
        [0.52, 0.12, 0.09],
        [0.24, 0.34, 0.07],
        [-0.66, -0.32, 0.07],
        [-0.5, 0.5, 0.06],
        [0.1, 0.0, 0.08],
      ])
        b.shape(starShape(r, r * 0.46), 0.008, { x, y: 0.043, z, rx: -PI / 2, rz: x * 3, color: '#fff6d8', finish: 'fabric', bevel: 0.002 });
    },
    { mount: 'flat' },
  ),
  hRugRainbow: item(
    'Rainbow Rug',
    'textile',
    [1.96, 0.04, 1.06],
    ['#ff9fb8', '#ffc9a3'],
    (b) => {
      const cols = ['#ff9fb8', '#ffc08a', '#ffe58a', '#a8e6b0', '#9fd3ff', '#c3b1f5'];
      cols.forEach((color, i) => {
        const s = new THREE.Shape();
        const R = 0.9 - i * 0.115;
        s.absarc(0, 0, R, 0, PI, false);
        s.absarc(0, 0, R - 0.12, PI, 0, true);
        s.closePath();
        b.shape(s, 0.022, { y: 0.018, z: 0.36, rx: -PI / 2, color, finish: 'fabric', bevel: 0.006, curveSeg: 30 });
      });
      for (const s of [-1, 1])
        for (const [x, z, r] of [
          [0.56, 0.38, 0.17],
          [0.74, 0.3, 0.15],
          [0.4, 0.4, 0.13],
          [0.72, 0.44, 0.14],
        ])
          pad(b, s * x, z, r, '#ffffff', { y: 0.008 + r * 0.01 });
    },
    { mount: 'flat' },
  ),

  /* ---------------- toys and friends ---------------- */
  hTunnel: item('Cat Tunnel', 'textile', [1.62, 0.72, 0.74], [PAL.rose, PAL.mint, PAL.sky], (b, c) => {
    const N = 11;
    for (let i = 0; i < N; i++) {
      const x = -0.7 + (1.4 * i) / (N - 1);
      const col = i % 2 ? '#fffaf2' : c;
      if (i < N - 1) b.cyl(0.325, 0.325, 0.142, { x: x + 0.07, y: 0.35, rz: PI / 2, open: true, color: col, finish: 'fabric', seg: 28 });
      b.torus(0.335, i % (N - 1) ? 0.014 : 0.034, { x, y: 0.35, ry: PI / 2, color: i % (N - 1) ? tint(c, -0.1) : tint(c, -0.05), finish: 'fabric', seg: 30 });
    }
    // dark inside, so that you look into it
    for (const s of [-1, 1]) b.cyl(0.318, 0.318, 0.01, { x: s * 0.6, y: 0.35, rz: PI / 2, color: '#4a3a62', seg: 26 });
    for (const s of [-1, 1]) {
      b.sphere(0.03, { x: s * 0.608, y: 0.4, z: s * 0.09, sx: 0.3, color: '#ffe07a', finish: 'gloss', seg: 9 });
      b.sphere(0.03, { x: s * 0.608, y: 0.4, z: s * 0.09 - 0.17 * s, sx: 0.3, color: '#ffe07a', finish: 'gloss', seg: 9 });
    }
    b.shape(starShape(0.13, 0.06), 0.016, { y: 0.48, z: 0.31, rx: -0.4, color: PAL.butter, finish: 'fabric', bevel: 0.006 });
    for (const x of [-0.42, 0.42]) b.shape(heartShape(0.13), 0.016, { x, y: 0.44, z: 0.322, rx: -0.3, color: '#ffffff', finish: 'fabric', bevel: 0.006 });
    b.cyl(0.004, 0.004, 0.16, { x: 0.72, y: 0.6, color: '#fff3dc', seg: 5 });
    b.sphere(0.05, { x: 0.72, y: 0.5, color: PAL.berry, finish: 'fabric', seg: 11 });
  }),
  hWheel: item(
    'Running Wheel',
    'wood',
    [1.36, 1.5, 0.62],
    [PAL.lav, PAL.rose, PAL.mint],
    (b, c) => {
      for (const z of [-0.26, 0.26]) {
        for (const s of [-1, 1]) b.tube([v3(0, 0.78, z), v3(s * 0.3, 0.38, z), v3(s * 0.52, 0.03, z)], 0.035, { color: WOOD.honey, finish: 'satin', seg: 12 });
        b.capsule(0.035, 1.1, { y: 0.04, z, rz: PI / 2, color: WOOD.honey, finish: 'satin' });
      }
      for (const s of [-1, 1]) b.capsule(0.03, 0.5, { x: s * 0.52, y: 0.04, rx: PI / 2, color: WOOD.honey, finish: 'satin' });
      void c;
    },
    {
      post: (g, { color }) => {
        // the wheel turns on its own axle
        const w = new THREE.Group();
        const add = (geo: THREE.BufferGeometry, col: string, x = 0, y = 0, z = 0, rx = 0, rz = 0) => {
          const m = new THREE.Mesh(geo, new SoftMaterial({ color: col, rough: 0.7, side: THREE.DoubleSide }));
          m.position.set(x, y, z);
          m.rotation.set(rx, 0, rz);
          m.castShadow = true;
          m.userData.tag = 'wheelPart';
          w.add(m);
        };
        add(new THREE.CylinderGeometry(0.66, 0.66, 0.42, 40, 1, true), color, 0, 0, 0, PI / 2);
        for (const z of [-0.21, 0.21]) add(new THREE.TorusGeometry(0.66, 0.032, 8, 44), '#fffaf2', 0, 0, z);
        for (let i = 0; i < 12; i++) add(new THREE.BoxGeometry(0.03, 0.02, 0.4), '#fffaf2', Math.cos((i / 12) * TAU) * 0.64, Math.sin((i / 12) * TAU) * 0.64, 0, 0, (i / 12) * TAU + PI / 2);
        for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.018, 0.018, 1.3, 8), '#ffe39a', 0, 0, -0.2, 0, (i / 3) * PI);
        add(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 18), '#e8b04e', 0, 0, -0.2, PI / 2);
        w.position.set(0, 0.8, 0);
        w.name = 'wheel';
        w.userData.tag = 'wheel';
        g.add(w);
      },
    },
  ),
  hTank: item(
    'Grand Aquarium',
    'glass',
    [1.62, 1.36, 0.58],
    [WOOD.white, WOOD.walnut, PAL.lav],
    (b, c) => {
      b.box(1.6, 0.42, 0.54, { y: 0.24, color: c, r: 0.04, finish: 'satin' });
      b.box(1.62, 0.05, 0.57, { y: 0.03, color: tint(c, -0.08), r: 0.015 });
      for (const x of [-0.52, 0, 0.52]) {
        b.box(0.46, 0.3, 0.02, { x, y: 0.24, z: 0.272, color: tint(c, 0.05), r: 0.01, finish: 'satin' });
        b.sphere(0.022, { x: x + 0.16, y: 0.24, z: 0.292, color: PAL.gold, finish: 'metal', seg: 10 });
      }
      b.box(1.6, 0.045, 0.55, { y: 0.475, color: PAL.gold, r: 0.015, finish: 'metal' });
      b.box(1.6, 0.06, 0.55, { y: 1.33, color: PAL.gold, r: 0.02, finish: 'metal' });
      b.box(1.5, 0.76, 0.02, { y: 0.9, z: -0.24, color: '#5fb8e0', top: '#a8e4f5', r: 0.004 });
      b.box(1.5, 0.08, 0.46, { y: 0.535, color: '#ffe3b0', r: 0.03, finish: 'fabric' });
      const r = mulberry32(8);
      for (let i = 0; i < 16; i++)
        b.sphere(0.025 + r() * 0.03, { x: (r() - 0.5) * 1.4, y: 0.58, z: (r() - 0.5) * 0.36, sy: 0.6, color: ['#ffc9a3', '#ffffff', '#d9ccff', '#ffd3df'][i % 4], finish: 'gloss', seg: 8 });
      // weeds, coral and a little castle
      for (let i = 0; i < 7; i++) {
        const x = -0.68 + r() * 0.4 + (i > 3 ? 0.95 : 0);
        b.tube([v3(x, 0.56, -0.12), v3(x + 0.03, 0.74, -0.1), v3(x - 0.02, 0.9 + r() * 0.2, -0.12)], 0.02, { color: i % 2 ? '#6fcf8a' : '#4fae7a', seg: 9 });
      }
      for (const [x, col] of [
        [-0.42, '#ff8fae'],
        [0.62, '#ffb07a'],
      ] as const)
        for (let i = 0; i < 5; i++) b.capsule(0.022, 0.12 + (i % 3) * 0.05, { x: x + (i - 2) * 0.05, y: 0.66 + (i % 3) * 0.03, z: 0.06, rz: (2 - i) * 0.24, color: col, finish: 'satin' });
      b.cyl(0.085, 0.095, 0.24, { x: 0.12, y: 0.69, z: -0.06, color: '#d9ccff', seg: 16 });
      b.cone(0.11, 0.15, { x: 0.12, y: 0.885, z: -0.06, color: '#b9a5f0', seg: 16 });
      b.cyl(0.06, 0.07, 0.15, { x: 0.27, y: 0.645, z: -0.02, color: '#e6dcff', seg: 14 });
      b.cone(0.08, 0.11, { x: 0.27, y: 0.775, z: -0.02, color: '#b9a5f0', seg: 14 });
      b.box(0.06, 0.09, 0.02, { x: 0.12, y: 0.63, z: 0.03, color: '#6a56a8', r: 0.02 });
      b.box(1.54, 0.8, 0.5, { y: 0.9, color: '#bfeaff', finish: 'glass', r: 0.02 });
      b.box(1.46, 0.016, 0.06, { y: 1.295, z: 0.12, color: '#f2fbff', finish: 'glow', tag: 'glow', r: 0.004 });
    },
    {
      glow: true,
      light: '#bfeaff',
      anim: 'spin',
      post: (g) => {
        ['#ffa03c', '#ff7f9f', '#ffe06a', '#7fd8ff', '#c79bff'].forEach((c, i) =>
          part(g, 'fish', fishShape(), c, [-0.5 + i * 0.25, 0.74 + ((i * 2) % 5) * 0.1, 0.12 - (i % 3) * 0.09], { emissive: c }).scale.setScalar(1.25 - (i % 3) * 0.2),
        );
      },
    },
  ),

  /* ---------------- garden ---------------- */
  hFence: item('Picket Fence', 'wood', [1.02, 0.8, 0.1], ['#fffaf2', PAL.blush, WOOD.honey], (b, c) => {
    for (const y of [0.24, 0.52]) b.box(1.02, 0.07, 0.035, { y, z: -0.02, color: tint(c, -0.05), r: 0.012, finish: 'satin' });
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Shape();
      s.moveTo(-0.065, 0);
      s.lineTo(-0.065, 0.66);
      s.lineTo(0, 0.77);
      s.lineTo(0.065, 0.66);
      s.lineTo(0.065, 0);
      s.closePath();
      b.shape(s, 0.03, { x: -0.41 + i * 0.205, y: 0.01, z: 0.015, color: c, finish: 'satin', bevel: 0.008 });
    }
    for (const [x, y] of [
      [-0.3, 0.55],
      [0.1, 0.26],
      [0.31, 0.54],
    ])
      flower(b, x, y, 0.055, 0.05, PAL.rose);
    for (let i = 0; i < 6; i++) b.sphere(0.035, { x: -0.42 + i * 0.16, y: 0.03 + (i % 2) * 0.02, z: 0.05, sy: 1.3, color: '#7fc77a', finish: 'fabric', seg: 7 });
  }),
  hStones: item(
    'Stepping Stones',
    'ceramic',
    [1.72, 0.05, 0.86],
    ['#d9d2e2', '#f0dcc8', '#c9d6c4'],
    (b, c) => {
      for (const [x, z, r, k] of [
        [-0.62, 0.16, 0.22, 0],
        [-0.12, -0.16, 0.25, 1],
        [0.34, 0.14, 0.2, 2],
        [0.68, -0.18, 0.17, 3],
      ]) {
        b.cyl(r * 0.94, r, 0.05, { x, y: 0.025, z, sx: 1.08, sz: 0.88, ry: k, color: tint(c, (k % 2) * 0.03 - 0.02), finish: 'satin', seg: 18 });
        b.sphere(r * 0.2, { x, y: 0.05, z: z + r * 0.12, sy: 0.12, color: tint(c, -0.12), seg: 10 });
        for (let i = -1; i <= 1; i++) b.sphere(r * 0.1, { x: x + i * r * 0.22, y: 0.05, z: z - r * 0.18 + Math.abs(i) * r * 0.06, sy: 0.16, color: tint(c, -0.12), seg: 8 });
        for (let i = 0; i < 4; i++) b.sphere(0.03, { x: x + Math.cos(i * 1.9 + k) * r * 1.06, y: 0.012, z: z + Math.sin(i * 1.9 + k) * r * 0.92, sy: 0.8, color: '#7fc77a', finish: 'fabric', seg: 7 });
      }
    },
    { mount: 'flat' },
  ),
  hPond: item(
    'Koi Pond',
    'ceramic',
    [1.86, 0.42, 1.4],
    ['#d5cfe0', '#e6cdb8'],
    (b, c) => {
      b.cyl(0.78, 0.8, 0.07, { y: 0.035, sx: 1.08, sz: 0.78, color: '#7fc77a', finish: 'fabric', seg: 36 });
      b.cyl(0.72, 0.72, 0.03, { y: 0.082, sx: 1.08, sz: 0.76, color: '#57b8dc', top: '#7fd3ea', finish: 'gloss', seg: 36 });
      const r = mulberry32(21);
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * TAU;
        const s = 0.09 + r() * 0.045;
        b.sphere(s, { x: Math.cos(a) * 0.82, y: 0.07, z: Math.sin(a) * 0.59, sy: 0.72, sx: 1.15, ry: -a, color: tint(c, (r() - 0.5) * 0.1), finish: 'satin', seg: 9 });
      }
      for (const [x, z, s] of [
        [0.34, 0.2, 0.13],
        [0.5, -0.02, 0.1],
        [-0.36, -0.22, 0.12],
      ]) {
        b.cyl(s, s, 0.012, { x, y: 0.108, z, color: '#5fae6a', finish: 'fabric', seg: 16 });
        flower(b, x - 0.02, 0.135, z, s * 0.62, x > 0.4 ? '#ffffff' : PAL.rose);
      }
      for (let i = 0; i < 5; i++) {
        b.cyl(0.008, 0.01, 0.3 + (i % 3) * 0.06, { x: -0.68 + i * 0.045, y: 0.2, z: -0.34 + (i % 2) * 0.05, rz: (i - 2) * 0.06, color: '#6fb35f', seg: 5 });
        if (i % 2 === 0) b.capsule(0.018, 0.06, { x: -0.68 + i * 0.045 - (i - 2) * 0.012, y: 0.37 + (i % 3) * 0.03, z: -0.34, color: '#8b5a3c', finish: 'fabric' });
      }
    },
    {
      anim: 'spin',
      post: (g) => {
        ['#ff9a4a', '#ffffff', '#ffd35c'].forEach((c, i) => {
          const m = part(g, 'koi', fishShape(), c, [0, 0.102, 0], { rough: 0.3 });
          m.userData.k = i;
          m.scale.setScalar(1.35);
        });
      },
    },
  ),
  hGreenhouse: item('Little Greenhouse', 'glass', [1.5, 1.72, 1.16], ['#fffaf2', '#8fcfb8', PAL.blush], (b, c) => {
    const W2 = 0.7;
    const D2 = 0.53;
    b.box(1.5, 0.26, 1.16, { y: 0.13, color: '#e2a18b', r: 0.03, finish: 'satin' });
    b.box(1.38, 0.08, 1.04, { y: 0.24, color: '#8b5a3c', r: 0.02, finish: 'fabric' });
    for (const x of [-W2, 0, W2]) for (const z of [-D2, D2]) b.box(0.05, 0.9, 0.05, { x, y: 0.7, z, color: c, r: 0.012, finish: 'satin' });
    for (const y of [0.29, 0.72, 1.15]) {
      for (const z of [-D2, D2]) b.box(1.46, 0.045, 0.045, { y, z, color: c, r: 0.012, finish: 'satin' });
      for (const x of [-W2, W2]) b.box(0.045, 0.045, 1.08, { x, y, color: c, r: 0.012, finish: 'satin' });
    }
    const rise = 0.5;
    const len = Math.hypot(D2 + 0.05, rise);
    const tilt = Math.atan2(rise, D2 + 0.05);
    for (const s of [-1, 1]) {
      for (const x of [-W2, 0, W2]) b.box(0.05, 0.05, len, { x, y: 1.16 + rise / 2, z: (s * (D2 + 0.05)) / 2, rx: s * tilt, color: c, r: 0.012, finish: 'satin' });
      b.box(1.4, 0.012, len, { y: 1.16 + rise / 2, z: (s * (D2 + 0.05)) / 2, rx: s * tilt, color: '#cdeeff', finish: 'glass', r: 0.002 });
      b.box(1.4, 0.86, 0.012, { y: 0.72, z: s * D2, color: '#cdeeff', finish: 'glass', r: 0.002 });
      b.box(0.012, 0.86, 1.04, { x: s * W2, y: 0.72, color: '#cdeeff', finish: 'glass', r: 0.002 });
    }
    b.capsule(0.032, 1.44, { y: 1.68, rz: PI / 2, color: c, finish: 'satin' });
    for (const x of [-0.74, 0.74]) b.sphere(0.05, { x, y: 1.69, color: PAL.gold, finish: 'metal', seg: 10 });
    // tomatoes, flowers and a very tall sunflower
    for (let i = 0; i < 4; i++) {
      const x = -0.52 + i * 0.35;
      for (let k = 0; k < 7; k++)
        b.sphere(0.075, { x: x + Math.cos(k * 2.4) * 0.08, y: 0.36 + k * 0.06, z: 0.12 + Math.sin(k * 2.4) * 0.08, sy: 0.8, color: k % 2 ? '#6fbf73' : '#8fcf6a', finish: 'fabric', seg: 8 });
      for (let k = 0; k < 4; k++)
        b.sphere(0.035, { x: x + Math.cos(k * 1.7) * 0.11, y: 0.42 + k * 0.08, z: 0.14 + Math.sin(k * 1.7) * 0.1, color: i % 2 ? '#ff6f61' : '#ffb02e', finish: 'gloss', seg: 9 });
    }
    b.cyl(0.014, 0.014, 0.9, { x: 0.2, y: 0.72, z: -0.24, color: '#5fae5a', seg: 6 });
    flower(b, 0.2, 1.2, -0.2, 0.15, '#ffd35c', '#8b5a3c');
  }),
  hCrystalTree: item(
    'Crystal Tree',
    'glass',
    [1.3, 1.9, 1.16],
    ['#ffc4e0', '#c4d8ff', '#d9ffe8'],
    (b, c) => {
      b.cyl(0.42, 0.5, 0.1, { y: 0.05, color: '#8f7fd8', finish: 'gloss', seg: 28 });
      b.torus(0.46, 0.024, { y: 0.095, rx: PI / 2, color: PAL.gold, finish: 'metal', seg: 34 });
      b.tube([v3(0, 0.08, 0), v3(0.05, 0.4, 0.03), v3(-0.03, 0.78, 0), v3(0.02, 1.1, 0)], 0.075, { color: '#f3ecff', finish: 'gloss', seg: 18 });
      for (const [x, y, z] of [
        [-0.36, 1.2, 0.08],
        [0.38, 1.24, 0.02],
        [0.02, 1.34, -0.24],
        [0.06, 1.18, 0.3],
      ])
        b.tube([v3(0, 0.72, 0), v3(x * 0.5, y - 0.22, z * 0.5), v3(x, y, z)], 0.04, { color: '#f3ecff', finish: 'gloss', seg: 10 });
      const r = mulberry32(14);
      const cols = [c, '#ffffff', tint(c, -0.08), '#b9a5f0', '#9fd3ff'];
      const gem = (x: number, y: number, z: number, s: number, i: number) => {
        const o = { x, z, rx: (r() - 0.5) * 1.1, rz: -x * 1.1 + (r() - 0.5) * 0.7, color: cols[i % 5], finish: 'gloss' as const, seg: 5 };
        b.cone(s * 0.42, s, { ...o, y: y + s * 0.4 });
        b.cone(s * 0.42, s * 0.5, { ...o, rx: o.rx + PI, rz: -o.rz, y: y - s * 0.25 });
      };
      for (let i = 0; i < 64; i++) {
        const h = 1 - (i / 64) * 1.7;
        const q = Math.sqrt(Math.max(0.05, 1 - h * h));
        const a = i * 2.4;
        gem(Math.cos(a) * q * 0.5, 1.36 + h * 0.36, Math.sin(a) * q * 0.44, 0.15 + r() * 0.1, i);
      }
      for (let i = 0; i < 16; i++)
        b.sphere(0.03, {
          x: Math.cos(i * 2.4) * (0.2 + (i % 4) * 0.11),
          y: 1.2 + ((i * 5) % 9) * 0.07,
          z: Math.sin(i * 2.4) * (0.2 + (i % 4) * 0.1),
          color: '#fff6d8',
          finish: 'glow',
          tag: 'glow',
          seg: 8,
        });
      for (let i = 0; i < 9; i++) gem(Math.cos(i * 0.7) * 0.36, 0.13, Math.sin(i * 0.7) * 0.34, 0.09 + (i % 3) * 0.04, i);
    },
    { glow: true, light: '#ffd0ec' },
  ),
  hGoldFountain: item('Golden Fountain', 'metal', [1.5, 1.86, 1.5], [PAL.gold, '#f0b8c4', '#dfe4f2'], (b, c) => {
    const basin = (R: number, y: number, h: number) => {
      b.lathe(
        [
          [0, y],
          [R * 0.8, y],
          [R * 0.96, y + h * 0.4],
          [R, y + h * 0.9],
          [R * 1.05, y + h],
          [R * 0.97, y + h * 1.02],
          [R * 0.9, y + h * 0.72],
          [0, y + h * 0.7],
        ],
        { color: c, finish: 'metal', seg: 40 },
      );
      b.cyl(R * 0.93, R * 0.93, 0.02, { y: y + h * 0.84, color: '#8fdcf5', finish: 'gloss', seg: 34 });
    };
    basin(0.7, 0, 0.3);
    b.lathe(
      [
        [0.16, 0.2],
        [0.1, 0.42],
        [0.13, 0.56],
        [0.09, 0.7],
      ],
      { color: c, finish: 'metal', seg: 22 },
    );
    basin(0.42, 0.68, 0.17);
    b.lathe(
      [
        [0.1, 0.78],
        [0.065, 0.96],
        [0.09, 1.1],
      ],
      { color: c, finish: 'metal', seg: 20 },
    );
    basin(0.24, 1.06, 0.12);
    // the cat on top
    b.sphere(0.12, { y: 1.33, sy: 1.15, color: c, finish: 'metal', seg: 18 });
    b.sphere(0.115, { y: 1.55, z: 0.02, color: c, finish: 'metal', seg: 18 });
    for (const s of [-1, 1]) {
      b.cone(0.045, 0.1, { x: s * 0.07, y: 1.66, rz: -s * 0.25, color: c, finish: 'metal', seg: 10 });
      b.sphere(0.018, { x: s * 0.042, y: 1.565, z: 0.125, color: '#ff6fa8', finish: 'gloss', seg: 8 });
      b.capsule(0.03, 0.1, { x: s * 0.05, y: 1.26, z: 0.1, color: c, finish: 'metal' });
    }
    b.shape(starShape(0.07, 0.032), 0.02, { y: 1.79, color: '#fff0b8', finish: 'metal', bevel: 0.008 });
    // water that falls in bows
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      const p = (r: number, y: number) => v3(Math.cos(a) * r, y, Math.sin(a) * r);
      b.tube([p(0.23, 1.17), p(0.31, 1.15), p(0.35, 0.98), p(0.36, 0.84)], 0.011, { color: '#d8f5ff', finish: 'gloss', seg: 9 });
      b.tube([p(0.42, 0.84), p(0.53, 0.8), p(0.58, 0.52), p(0.59, 0.28)], 0.014, { color: '#d8f5ff', finish: 'gloss', seg: 10 });
      b.sphere(0.03, { x: Math.cos(a) * 0.59, y: 0.275, z: Math.sin(a) * 0.59, sy: 0.5, color: '#ffffff', finish: 'satin', seg: 7 });
    }
  }),
};
Object.assign(ITEMS, HOUSE_ITEMS);
