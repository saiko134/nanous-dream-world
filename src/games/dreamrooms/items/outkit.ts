/** Helpers for everything that lives outside the four walls: trees, wheels, roofs, animals. */
import * as THREE from 'three';
import type { ModelBuilder, PartOpts } from '../../../three/builder';
import type { ItemDef, Material } from '../itemTypes';
import { PAL, WOOD, tint } from './kit';

export type B = ModelBuilder;
export const PI = Math.PI;
export const INK = '#3a2f55';
export const EYE = '#2a1f36';

/** One line per thing: name, sound, size, colours, model. */
export const item = (name: string, mat: Material, size: [number, number, number], colors: string[], build: (b: B, c: string, a: string) => void, o: Partial<ItemDef> = {}): ItemDef => ({ name, mat, size, colors, build, ...o });

/** two shiny eyes looking toward +z */
export function eyes(b: B, y: number, z: number, gap: number, r: number, x = 0) {
  for (const s of [-1, 1]) {
    b.sphere(r, { x: x + s * gap, y, z, sz: 0.6, color: EYE, finish: 'gloss', seg: 8 });
    b.sphere(r * 0.36, { x: x + s * gap + r * 0.28, y: y + r * 0.36, z: z + r * 0.5, color: '#ffffff', seg: 5 });
  }
}
export function cheeks(b: B, y: number, z: number, gap: number, r: number, color = '#ff9fb8') {
  for (const s of [-1, 1]) b.sphere(r, { x: s * gap, y, z, sz: 0.35, sy: 0.7, color, finish: 'fabric', seg: 7 });
}

/** a wheel that rolls along z */
export function wheel(b: B, x: number, y: number, z: number, r: number, w: number, hub = '#fffaf0', tyre = '#4a4258') {
  b.cyl(r, r, w, { x, y, z, rz: PI / 2, color: tyre, seg: 18 });
  b.cyl(r * 0.6, r * 0.6, w * 1.08, { x, y, z, rz: PI / 2, color: hub, finish: 'gloss', seg: 14 });
  b.cyl(r * 0.18, r * 0.18, w * 1.2, { x, y, z, rz: PI / 2, color: PAL.gold, finish: 'metal', seg: 8 });
}
/** an open wheel with spokes that rolls along x */
export function hoop(b: B, x: number, y: number, z: number, r: number, color = '#4a4258', spokes = 4, th = 0.018) {
  b.torus(r, th, { x, y, z, color, seg: 26 });
  for (let i = 0; i < spokes; i++) b.cyl(0.005, 0.005, r * 2, { x, y, z, rz: (i / spokes) * PI, color: PAL.silver, finish: 'metal', seg: 4 });
  b.cyl(0.02, 0.02, 0.05, { x, y, z, rx: PI / 2, color: PAL.silver, finish: 'metal', seg: 8 });
}

/** a pitched roof; the ridge runs along z */
export function gable(b: B, w: number, d: number, h: number, y: number, color: string, o: PartOpts = {}) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(0, h);
  s.closePath();
  b.shape(s, d, { y, color, bevel: 0.012, finish: 'satin', ...o });
}
/** a four-sided pointed roof */
export const pyramid = (b: B, w: number, h: number, y: number, color: string, o: PartOpts = {}) => b.cone(w * 0.707, h, { y: y + h / 2, ry: PI / 4, color, finish: 'satin', seg: 4, ...o });

/** a striped cloth awning sloping down toward +z */
export function awning(b: B, w: number, d: number, y: number, z: number, c1: string, c2 = '#fffaf2', slope = 0.42) {
  const n = Math.max(4, Math.round(w / 0.16));
  const sw = w / n;
  for (let i = 0; i < n; i++) {
    const col = i % 2 ? c2 : c1;
    const x = -w / 2 + sw * (i + 0.5);
    b.box(sw * 1.01, 0.025, d, { x, y, z, rx: slope, color: col, r: 0, finish: 'fabric' });
    b.cyl(sw / 2, sw / 2, 0.022, { x, y: y - Math.sin(slope) * d * 0.5 - 0.02, z: z + Math.cos(slope) * d * 0.5, rx: PI / 2, color: col, finish: 'fabric', seg: 12 });
  }
}

/** a round post */
export const post = (b: B, x: number, z: number, h: number, r: number, color: string, o: PartOpts = {}) => b.cyl(r, r * 1.1, h, { x, y: h / 2, z, color, finish: 'satin', seg: 9, ...o });

/** One side of a set of flat pieces is not enough: you can look at a petal from below as well. */
function sheet(tri: number[]): THREE.BufferGeometry {
  const pos: number[] = [];
  for (let i = 0; i < tri.length; i += 9) {
    pos.push(...tri.slice(i, i + 9));
    pos.push(...tri.slice(i, i + 3), ...tri.slice(i + 6, i + 9), ...tri.slice(i + 3, i + 6));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
/** A small open flower: the same look as the one indoors, for a fraction of the work. */
export function flower(b: B, x: number, y: number, z: number, r: number, color: string, center = PAL.butter) {
  const t: number[] = [];
  for (let i = 0; i < 5; i++) {
    const p = (a: number, l: number, h: number) => [Math.cos(a) * l * r, h * r, Math.sin(a) * l * r];
    const a = (i / 5) * PI * 2;
    const [o, l, m, e, k] = [[0, 0, 0], p(a - 0.52, 0.78, 0.2), p(a, 0.62, 0.42), p(a + 0.52, 0.78, 0.2), p(a, 1.14, 0.24)];
    t.push(...o, ...m, ...l, ...o, ...e, ...m, ...l, ...m, ...k, ...k, ...m, ...e);
  }
  b.add(sheet(t), { x, y, z, color, finish: 'satin' });
  b.sphere(r * 0.36, { x, y: y + r * 0.34, z, color: center, seg: 5 });
}
/** one blade of a leaf, folded along its middle */
export function leaf(b: B, x: number, y: number, z: number, len: number, yaw: number, pitch: number, color: string) {
  const w = len * 0.2;
  const h = len * 0.06;
  const t = [0, 0, 0, 0, h, len * 0.5, -w, 0, len * 0.45, 0, 0, 0, w, 0, len * 0.45, 0, h, len * 0.5, -w, 0, len * 0.45, 0, h, len * 0.5, 0, 0, len, 0, 0, len, 0, h, len * 0.5, w, 0, len * 0.45];
  const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -pitch)));
  b.add(sheet(t), { x, y, z, rx: q.x, ry: q.y, rz: q.z, color, finish: 'satin' });
}

/** grass tuft */
export function tuft(b: B, x: number, y: number, z: number, h = 0.12, color = '#7cc47f') {
  for (let i = 0; i < 4; i++) b.cone(0.014, h * (0.8 + (i % 2) * 0.3), { x: x + (i - 1.5) * 0.022, y: y + h * 0.42, z: z + ((i * 7) % 3) * 0.012, rz: (1.5 - i) * 0.22, color: i % 2 ? color : tint(color, -0.06), seg: 4 });
}

export interface Beast {
  c: string;
  belly?: string;
  /** body width, height, length */
  body: [number, number, number];
  /** leg length and thickness */
  leg: number;
  legR?: number;
  legC?: string;
  /** how far the head sits above the body */
  neck?: number;
  /** head radius */
  head: number;
  snout?: string;
  snoutR?: number;
  ear?: 'round' | 'point' | 'flop' | 'none';
  earC?: string;
  tail?: 'puff' | 'thin' | 'brush' | 'none';
}
/** A chubby little animal looking toward +z. Returns where its head is. */
export function beast(b: B, o: Beast): { y: number; z: number; r: number } {
  const [w, h, l] = o.body;
  const by = o.leg + h / 2;
  const lr = o.legR ?? w * 0.17;
  b.sphere(0.5, { y: by, sx: w, sy: h, sz: l, color: tint(o.c, -0.04), top: tint(o.c, 0.04), finish: 'fabric', seg: 16 });
  if (o.belly) b.sphere(0.5, { y: by - h * 0.12, z: l * 0.08, sx: w * 0.86, sy: h * 0.86, sz: l * 0.92, color: o.belly, finish: 'fabric', seg: 14 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(lr, lr * 0.92, o.leg + h * 0.3, { x: sx * w * 0.28, y: (o.leg + h * 0.3) / 2, z: sz * l * 0.3, color: o.legC ?? tint(o.c, -0.08), finish: 'fabric', seg: 9 });
  const hy = by + h * 0.3 + (o.neck ?? 0) + o.head * 0.5;
  const hz = l * 0.42;
  if (o.neck) b.cyl(o.head * 0.5, w * 0.3, o.neck + h * 0.5, { y: by + h * 0.2 + o.neck / 2, z: l * 0.36, rx: 0.12, color: o.c, finish: 'fabric', seg: 11 });
  b.sphere(o.head, { y: hy, z: hz, color: o.c, top: tint(o.c, 0.04), finish: 'fabric', seg: 15 });
  const sr = o.snoutR ?? o.head * 0.55;
  if (o.snout) b.sphere(sr, { y: hy - o.head * 0.28, z: hz + o.head * 0.72, sy: 0.75, sz: 0.8, color: o.snout, finish: 'fabric', seg: 11 });
  eyes(b, hy + o.head * 0.12, hz + o.head * 0.88, o.head * 0.44, o.head * 0.14);
  cheeks(b, hy - o.head * 0.18, hz + o.head * 0.8, o.head * 0.62, o.head * 0.17);
  const ec = o.earC ?? tint(o.c, -0.06);
  if (o.ear !== 'none')
    for (const s of [-1, 1]) {
      if (o.ear === 'point') b.cone(o.head * 0.32, o.head * 0.7, { x: s * o.head * 0.55, y: hy + o.head * 0.95, z: hz, rz: -s * 0.25, color: ec, finish: 'fabric', seg: 7 });
      else if (o.ear === 'flop') b.sphere(o.head * 0.4, { x: s * o.head * 1.02, y: hy + o.head * 0.1, z: hz, sx: 0.45, sy: 1.05, rz: s * 0.5, color: ec, finish: 'fabric', seg: 9 });
      else b.sphere(o.head * 0.32, { x: s * o.head * 0.72, y: hy + o.head * 0.75, z: hz, sz: 0.5, color: ec, finish: 'fabric', seg: 9 });
    }
  const tz = -l * 0.5;
  if (o.tail === 'puff') b.sphere(w * 0.16, { y: by + h * 0.12, z: tz, color: tint(o.c, 0.08), finish: 'fabric', seg: 8 });
  else if (o.tail === 'brush') b.capsule(w * 0.15, l * 0.3, { y: by + h * 0.3, z: tz - l * 0.06, rx: -0.7, color: o.earC ?? o.c, finish: 'fabric' });
  else if (o.tail === 'thin') b.cyl(0.014, 0.012, h * 0.8, { y: by, z: tz - 0.02, rx: 0.25, color: tint(o.c, -0.1), seg: 5 });
  return { y: hy, z: hz, r: o.head };
}

export { PAL, WOOD, tint };
