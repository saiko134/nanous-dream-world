/** Small modelling helpers shared by the item library. */
import * as THREE from 'three';
import type { ModelBuilder, PartOpts } from '../../../three/builder';

const c1 = new THREE.Color();

/** Lighten (amt > 0) or darken (amt < 0) a colour in HSL space. */
export function tint(hex: string, amt: number, sat = 0): string {
  c1.set(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c1.getHSL(hsl);
  c1.setHSL(hsl.h, Math.max(0, Math.min(1, hsl.s + sat)), Math.max(0, Math.min(1, hsl.l + amt)));
  return '#' + c1.getHexString();
}

export const WOOD = {
  oak: '#d9a273',
  honey: '#e6b37e',
  birch: '#f1dcb8',
  walnut: '#9c6644',
  dark: '#6f4630',
  white: '#fbf4ea',
  pink: '#f5c9cf',
};

export const PAL = {
  cream: '#fff6e8',
  white: '#ffffff',
  rose: '#f59ab5',
  blush: '#ffd3df',
  pink: '#f7b6cf',
  berry: '#e4638f',
  lav: '#b9a5f0',
  lilac: '#d9ccff',
  mint: '#9fe0c9',
  sage: '#a9c9a0',
  sky: '#9fd3ff',
  peach: '#ffc9a3',
  butter: '#ffe39a',
  gold: '#e8b04e',
  brass: '#d9a441',
  silver: '#cfd5e2',
  ink: '#3a2f55',
  leaf: '#6fbf73',
  leafD: '#3f9a5c',
  terracotta: '#d9825e',
  bord: '#922847',
};

/** Four straight legs under a rectangle. */
export function legs(b: ModelBuilder, w: number, d: number, h: number, r: number, color: string, inset = 0.08, o: PartOpts = {}) {
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      b.cyl(r, r * 0.8, h, { x: sx * (w / 2 - inset), y: h / 2 + (o.y ?? 0), z: sz * (d / 2 - inset) + (o.z ?? 0), color, finish: o.finish ?? 'satin', seg: 10 });
}

/** Tapered, splayed mid-century legs. */
export function splayLegs(b: ModelBuilder, w: number, d: number, h: number, color: string, inset = 0.1) {
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      b.cyl(0.035, 0.022, h, { x: sx * (w / 2 - inset), y: h / 2, z: sz * (d / 2 - inset), rz: -sx * 0.12, rx: sz * 0.12, color, finish: 'satin', seg: 8 });
}

/** A soft plump cushion. */
export function puff(b: ModelBuilder, w: number, h: number, d: number, o: PartOpts) {
  b.box(w, h, d, { r: Math.min(w, h, d) * 0.45, seg: 3, finish: 'fabric', ...o });
}

/** Leafy crown made of overlapping spheres. */
export function foliage(b: ModelBuilder, r: number, o: { x?: number; y: number; z?: number; color?: string; n?: number; seed?: number }) {
  const n = o.n ?? 7;
  let s = o.seed ?? 3;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const col = o.color ?? PAL.leaf;
  b.sphere(r, { x: o.x ?? 0, y: o.y, z: o.z ?? 0, color: tint(col, -0.06), top: tint(col, 0.08), finish: 'satin', seg: 14 });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd();
    const rr = r * (0.5 + rnd() * 0.25);
    b.sphere(rr, {
      x: (o.x ?? 0) + Math.cos(a) * r * 0.62,
      y: o.y + (rnd() - 0.3) * r * 0.7,
      z: (o.z ?? 0) + Math.sin(a) * r * 0.62,
      color: tint(col, -0.08 + rnd() * 0.05),
      top: tint(col, 0.1),
      finish: 'satin',
      seg: 12,
    });
  }
}

/** A single leaf blade (flattened sphere), angled out from a stem point. */
export function leaf(b: ModelBuilder, x: number, y: number, z: number, len: number, yaw: number, pitch: number, color: string) {
  b.sphere(len / 2, {
    x: x + Math.sin(yaw) * Math.cos(pitch) * len * 0.45,
    y: y + Math.sin(pitch) * len * 0.45,
    z: z + Math.cos(yaw) * Math.cos(pitch) * len * 0.45,
    sx: 0.42,
    sy: 0.12,
    sz: 1,
    ry: yaw,
    rx: -pitch,
    color: tint(color, -0.05),
    top: tint(color, 0.1),
    finish: 'satin',
    seg: 10,
  });
}

/** Simple flower head. */
export function flower(b: ModelBuilder, x: number, y: number, z: number, r: number, color: string, center = PAL.butter) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    b.sphere(r * 0.55, { x: x + Math.cos(a) * r * 0.6, y, z: z + Math.sin(a) * r * 0.6, sy: 0.55, color, finish: 'satin', seg: 8 });
  }
  b.sphere(r * 0.4, { x, y: y + r * 0.12, z, color: center, finish: 'satin', seg: 8 });
}

/** A book standing upright (spine faces +z). */
export function book(b: ModelBuilder, x: number, y: number, z: number, w: number, h: number, d: number, color: string, tilt = 0) {
  b.box(w, h, d, { x, y: y + h / 2, z, rz: tilt, color, r: 0.012, finish: 'satin' });
  b.box(w * 0.92, h * 0.9, 0.006, { x, y: y + h / 2, z: z + d / 2 + 0.002, rz: tilt, color: tint(color, -0.12), r: 0 });
  b.box(w * 1.02, 0.018, d * 0.9, { x, y: y + h * 0.82, z: z + 0.004, rz: tilt, color: PAL.gold, r: 0, finish: 'metal' });
}

export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
