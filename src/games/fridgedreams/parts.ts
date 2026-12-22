/** Fridge Dreams: colours and little shapes shared by all groceries. */
import * as THREE from 'three';
import { ModelBuilder } from '../../three/builder';
import { tint } from '../dreamrooms/items/kit';

export const W = '#ffffff';
export const CREAM = '#fff4df';
export const GOLD = '#f0b83f';
export const LEAF = '#4fb862';
export const LEAF_D = '#2f8c4c';
export const RED = '#ee3f52';
export const PINK = '#ff7fae';
export const BROWN = '#8a5332';
export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);


export type B = ModelBuilder;

/* ---------------- shared bits ---------------- */

export const icon = (b: B, s: THREE.Shape, x: number, y: number, z: number, color: string, o: { rz?: number; d?: number } = {}) => b.shape(s, o.d ?? 0.03, { x, y, z, color, finish: 'satin', bevel: 0.012, rz: o.rz ?? 0 });
export const disc = (r: number) => {
  const s = new THREE.Shape();
  s.absarc(0, 0, r, 0, Math.PI * 2, false);
  return s;
};
export function fishShape(k: number) {
  const s = new THREE.Shape();
  s.moveTo(-0.5 * k, 0);
  s.bezierCurveTo(-0.3 * k, 0.34 * k, 0.15 * k, 0.3 * k, 0.28 * k, 0.04 * k);
  s.lineTo(0.52 * k, 0.24 * k);
  s.lineTo(0.46 * k, 0);
  s.lineTo(0.52 * k, -0.24 * k);
  s.lineTo(0.28 * k, -0.04 * k);
  s.bezierCurveTo(0.15 * k, -0.3 * k, -0.3 * k, -0.34 * k, -0.5 * k, 0);
  return s;
}
export function leafShape(k: number) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5 * k);
  s.bezierCurveTo(0.42 * k, -0.2 * k, 0.34 * k, 0.3 * k, 0, 0.5 * k);
  s.bezierCurveTo(-0.34 * k, 0.3 * k, -0.42 * k, -0.2 * k, 0, -0.5 * k);
  return s;
}
export function pawIcon(b: B, x: number, y: number, z: number, k: number, color: string) {
  icon(b, disc(0.2 * k), x, y - 0.06 * k, z, color);
  for (const [dx, dy] of [[-0.25, 0.14], [-0.09, 0.27], [0.09, 0.27], [0.25, 0.14]]) icon(b, disc(0.085 * k), x + dx * k, y + dy * k, z, color);
}
export function snow(b: B, x: number, y: number, z: number, k: number, color = W) {
  for (let i = 0; i < 3; i++) b.box(0.07 * k, 0.6 * k, 0.03, { x, y, z, rz: (i * Math.PI) / 3, color, r: 0.012 });
}
/** a clear lid or box around something */
export const clear = (b: B, w: number, h: number, d: number, y: number) => b.box(w, h, d, { y, r: 0.07, color: '#f2fbff', finish: 'glass' });

export function strawberry(b: B, x: number, y: number, z: number, r: number, color = '#ee2f4a') {
  b.sphere(r, { x, y, z, sy: 1.15, color, top: tint(color, 0.05), finish: 'gloss', seg: 12 });
  b.cone(r * 0.72, r * 0.4, { x, y: y + r * 1.05, z, rx: 0.1, color: LEAF, seg: 6 });
}
export function cap(b: B, r: number, h: number, y: number, color: string) {
  b.cyl(r, r, h, { y, color, finish: 'satin', seg: 18 });
  b.cyl(r * 1.04, r * 1.04, h * 0.25, { y: y - h * 0.38, color: tint(color, -0.08), seg: 18 });
}
