/**
 * The landscape of a place in 3D: the ground, what is under it, and the parts
 * named on its `land:` line. Everything is merged into a handful of meshes, so
 * a whole village costs no more to draw than the walls of a room.
 */
import * as THREE from 'three';
import { heartShape, ModelBuilder, type PartOpts } from '../../../three/builder';
import { SoftMaterial } from '../../../three/softMaterial';
import { mulberry32, hashString } from '../../../core/util';
import { floorTexture } from '../textures';
import { tint } from '../items/kit';
import type { ResolvedRoom } from '../roomDef';
import { roomLights, type RoomShell } from '../roomShell';
import { groundOf, placeOf } from '.';
import { walk, type Feature, type Ground, type Place } from './site';

interface Ctx {
  /** things that cast a shadow */
  b: ModelBuilder;
  /** things that lie on the ground */
  f: ModelBuilder;
  g: Ground;
  p: Place;
  W: number;
  D: number;
  rnd: () => number;
  dark: boolean;
}
type P2 = [number, number];
const TAU = Math.PI * 2;
const pick = <T,>(c: Ctx, a: T[]) => a[Math.floor(c.rnd() * a.length)];

/* ------------------------------------------------------------------ */
/* Ground                                                               */
/* ------------------------------------------------------------------ */

const scaled = (c: Ctx, k: number): P2[] => c.g.edge.map(([x, z]) => [c.W / 2 + (x - c.W / 2) * k, c.D / 2 + (z - c.D / 2) * k]);

/** a sheet with the outline of the place, in rings, so light and shadow have corners to land on */
function sheet(edge: P2[], y: number, rings: number, uv = 1.2): THREE.BufferGeometry {
  const n = edge.length;
  const cx = edge.reduce((a, p) => a + p[0], 0) / n;
  const cz = edge.reduce((a, p) => a + p[1], 0) / n;
  const pos: number[] = [cx, y, cz];
  const nor: number[] = [0, 1, 0];
  const tex: number[] = [cx / uv, -cz / uv];
  const idx: number[] = [];
  for (let r = 1; r <= rings; r++)
    for (let i = 0; i < n; i++) {
      const x = cx + ((edge[i][0] - cx) * r) / rings;
      const z = cz + ((edge[i][1] - cz) * r) / rings;
      pos.push(x, y, z);
      nor.push(0, 1, 0);
      tex.push(x / uv, -z / uv);
    }
  const at = (r: number, i: number) => (r === 0 ? 0 : 1 + (r - 1) * n + (i % n));
  for (let r = 0; r < rings; r++)
    for (let i = 0; i < n; i++) {
      if (r > 0) idx.push(at(r, i), at(r, i + 1), at(r + 1, i));
      idx.push(at(r, i + 1), at(r + 1, i + 1), at(r + 1, i));
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
  g.setIndex(idx);
  faceUp(g, new THREE.Vector3(0, 1, 0));
  return g;
}

/** turn the triangles so they face `dir` (or away from the middle) */
function faceUp(g: THREE.BufferGeometry, dir: THREE.Vector3 | ((at: THREE.Vector3) => THREE.Vector3)) {
  const p = g.getAttribute('position');
  const i = g.index!;
  let sum = 0;
  for (let q = 0; q < i.count; q += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, i.getX(q + k)));
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    sum += n.dot(typeof dir === 'function' ? dir(a) : dir);
  }
  if (sum < 0) {
    const a = i.array as Uint16Array;
    for (let k = 0; k < a.length; k += 3) [a[k], a[k + 1]] = [a[k + 1], a[k]];
  }
}

/** the sides of the ground: bands from the edge down, [scale, height, colour] */
function sides(c: Ctx, b: ModelBuilder, bands: [number, number, string][], rough = 0, finish: PartOpts['finish'] = 'matte') {
  const jit = c.g.edge.map(() => 0);
  let up = scaled(c, bands[0][0]);
  for (let r = 1; r < bands.length; r++) {
    const [k, y, color] = bands[r];
    if (rough) for (let i = 0; i < jit.length; i++) jit[i] = i % 2 ? (jit[i - 1] + (c.rnd() - 0.5) * rough) / 2 : (c.rnd() - 0.5) * rough * Math.min(1, -y);
    const low = scaled(c, k).map(([x, z], i): P2 => [c.W / 2 + (x - c.W / 2) * (1 + jit[i]), c.D / 2 + (z - c.D / 2) * (1 + jit[i])]);
    const y0 = bands[r - 1][1];
    const n = up.length;
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const a = up[i % n];
      const d = low[i % n];
      pos.push(a[0], y0, a[1], d[0], y + (rough && r > 2 ? jit[i % n] * 0.8 : 0), d[1]);
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    faceUp(g, (v) => new THREE.Vector3(v.x - c.W / 2, 0, v.z - c.D / 2));
    g.computeVertexNormals();
    b.add(g, { color: tint(color, -0.05), top: color, finish });
    up = low;
  }
}

const SEA: Record<string, [string, string]> = {
  day: ['#4fb9da', '#8fe0ec'],
  dawn: ['#6cb4dc', '#b4e2f0'],
  sunset: ['#4f9fc9', '#9fd8e4'],
  night: ['#2f3f86', '#4d62b4'],
  haunted: ['#3b3a63', '#565387'],
};

/** water around the place */
function sea(c: Ctx, y: number, k: number, depth = 0.4) {
  const [deep, light] = SEA[c.p.sky] ?? SEA.day;
  const f = c.f;
  // a rounder outline than the land itself
  const edge = scaled(c, k);
  f.add(sheet(edge, y, 4), { color: light, finish: 'gloss' });
  const n = edge.length;
  const pos: number[] = [];
  const idx: number[] = [];
  edge.forEach(([x, z], i) => {
    pos.push(x, y, z, c.W / 2 + (x - c.W / 2) * 0.985, y - depth, c.D / 2 + (z - c.D / 2) * 0.985);
    const j = (i + 1) % n;
    idx.push(i * 2, i * 2 + 1, j * 2, i * 2 + 1, j * 2 + 1, j * 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  faceUp(g, (v) => new THREE.Vector3(v.x - c.W / 2, 0, v.z - c.D / 2));
  g.computeVertexNormals();
  f.add(g, { color: deep, top: tint(light, -0.04), finish: 'gloss' });
  // little waves
  for (let i = 0; i < 16; i++) {
    const [x, z] = edge[Math.floor(c.rnd() * n)];
    const s = 1 - c.rnd() * 0.05 - 0.02;
    f.box(0.22 + c.rnd() * 0.2, 0.008, 0.025, { x: c.W / 2 + (x - c.W / 2) * s, y: y + 0.006, z: c.D / 2 + (z - c.D / 2) * s, color: '#ffffff', ry: c.rnd() * 0.6 - 0.3, r: 0 });
  }
}
function foam(c: Ctx, k0: number, k1: number, y: number) {
  const a = scaled(c, k0);
  const b = scaled(c, k1);
  const pos: number[] = [];
  const idx: number[] = [];
  const n = a.length;
  a.forEach((p, i) => {
    pos.push(p[0], y, p[1], b[i][0], y, b[i][1]);
    const j = (i + 1) % n;
    idx.push(i * 2, i * 2 + 1, j * 2, i * 2 + 1, j * 2 + 1, j * 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  faceUp(g, new THREE.Vector3(0, 1, 0));
  g.computeVertexNormals();
  c.f.add(g, { color: '#ffffff' });
}

function puffsAround(c: Ctx, n: number, y: number, r: number, color = '#f3e6ff', top = '#ffffff') {
  const e = c.g.edge;
  for (let i = 0; i < n; i++) {
    const [x, z] = e[Math.floor((i / n) * e.length)];
    const s = r * (0.8 + c.rnd() * 0.5);
    c.f.sphere(s, { x: c.W / 2 + (x - c.W / 2) * 0.97, y: y - c.rnd() * 0.1, z: c.D / 2 + (z - c.D / 2) * 0.97, sy: 0.6, color, top, finish: 'satin', seg: 14 });
  }
}

function under(c: Ctx) {
  const { p, f } = c;
  const soil = p.sky === 'love' ? ['#f0b3c6', '#d793b4', '#b57fae', '#8f6da0'] : p.sky === 'haunted' ? ['#6f6377', '#5d5470', '#4c4664', '#3f3b58'] : ['#c39a75', '#a98269', '#8f6f6b', '#75606e'];
  const lip = p.c2;
  const edge = tint(p.c2, -0.07);
  switch (p.under) {
    case 'rock': {
      // steep enough to be seen from above, down to a point
      sides(c, f, [[1, 0, lip], [1.03, -0.07, lip], [1.0, -0.2, edge], [0.98, -0.26, soil[0]], [0.94, -0.62, soil[0]], [0.83, -1.05, soil[1]], [0.68, -1.5, soil[1]], [0.5, -1.95, soil[2]], [0.3, -2.4, soil[2]], [0.1, -2.8, soil[3]], [0.01, -2.95, soil[3]]], 0.09);
      for (let i = 0; i < 9; i++) {
        const [x, z] = c.g.edge[Math.floor(((i + c.rnd()) / 9) * c.g.edge.length)];
        const k = 0.62 + c.rnd() * 0.2;
        f.cone(0.16 + c.rnd() * 0.14, 0.6 + c.rnd() * 0.5, { x: c.W / 2 + (x - c.W / 2) * k, y: -1.45 - c.rnd() * 0.3, z: c.D / 2 + (z - c.D / 2) * k, rx: Math.PI, color: soil[2], seg: 7 });
        // and green that hangs over the edge
        const l = 0.2 + c.rnd() * 0.35;
        f.capsule(0.05, l, { x: c.W / 2 + (x - c.W / 2) * 1.015, y: -0.16 - l / 2, z: c.D / 2 + (z - c.D / 2) * 1.015, color: tint(lip, -0.04) });
      }
      break;
    }
    case 'moon':
      sides(c, f, [[1, 0, lip], [1.02, -0.06, lip], [0.99, -0.28, '#b3aecb'], [0.92, -0.7, '#a29dbf'], [0.78, -1.15, '#8e89ae'], [0.58, -1.6, '#7a759f'], [0.32, -2.0, '#6b6691'], [0.01, -2.2, '#6b6691']], 0.12);
      break;
    case 'earth':
      sides(c, f, [[1, 0, lip], [1.022, -0.06, lip], [1.012, -0.17, edge], [1.0, -0.19, soil[0]], [0.995, -0.4, soil[0]], [0.985, -0.58, soil[1]], [0.95, -0.66, soil[2]]]);
      for (let i = 0; i < 16; i++) {
        const [x, z] = c.g.edge[Math.floor(c.rnd() * c.g.edge.length)];
        f.sphere(0.05 + c.rnd() * 0.05, { x, y: -0.3 - c.rnd() * 0.22, z, color: tint(soil[0], 0.12), seg: 8 });
      }
      break;
    case 'snow':
      sides(c, f, [[1, 0, '#ffffff'], [1.03, -0.07, '#ffffff'], [1.025, -0.24, '#e2edfb'], [1.0, -0.28, '#b8d0ec'], [0.99, -0.5, '#a3bfe2'], [0.95, -0.62, '#8daed6']]);
      for (let i = 0; i < 26; i++) {
        const [x, z] = c.g.edge[Math.floor((i / 26) * c.g.edge.length)];
        f.cone(0.03 + c.rnd() * 0.02, 0.14 + c.rnd() * 0.2, { x: c.W / 2 + (x - c.W / 2) * 1.015, y: -0.32, z: c.D / 2 + (z - c.D / 2) * 1.015, rx: Math.PI, color: '#dff0ff', finish: 'gloss', seg: 6 });
      }
      break;
    case 'cake':
      sides(c, f, [[1, 0, '#ffe3ef'], [1.035, -0.05, '#ffd3e6'], [1.03, -0.16, '#ffc3dc'], [0.99, -0.17, '#ffe9c9'], [0.99, -0.34, '#f8d9ab'], [1.005, -0.35, '#fff7fb'], [1.005, -0.43, '#fff7fb'], [0.99, -0.44, '#f3bcd3'], [0.985, -0.62, '#eba6c5'], [1.0, -0.63, '#fff7fb'], [0.98, -0.72, '#ffe9f2']], 0, 'satin');
      for (let i = 0; i < 30; i++) {
        // icing that drips over the edge
        const [x, z] = c.g.edge[Math.floor((i / 30) * c.g.edge.length)];
        const l = 0.12 + c.rnd() * 0.22;
        f.capsule(0.06, l, { x: c.W / 2 + (x - c.W / 2) * 1.02, y: -0.14 - l / 2, z: c.D / 2 + (z - c.D / 2) * 1.02, color: '#ffc3dc', finish: 'satin' });
      }
      break;
    case 'cloud':
      sides(c, f, [[1, 0, '#ffffff'], [1.0, -0.12, '#ffffff'], [0.9, -0.4, '#efe4ff']]);
      puffsAround(c, 22, -0.22, 0.62);
      puffsAround(c, 11, -0.62, 0.8, '#e6d8fb', '#fbf5ff');
      f.sphere(1.6, { x: c.W * 0.5, y: -0.95, z: c.D * 0.5, sy: 0.5, color: '#ddcdf7', top: '#ffffff', finish: 'satin' });
      break;
    case 'sea':
      sides(c, f, [[1, 0, lip], [1.035, -0.1, lip], [1.09, -0.24, tint(lip, -0.06)]]);
      sea(c, -0.2, 1.17);
      foam(c, 1.07, 1.092, -0.193);
      break;
    case 'pier':
      sides(c, f, [[1, 0, lip], [1.01, -0.03, tint(lip, -0.06)], [1.01, -0.16, tint(lip, -0.14)]]);
      for (let i = 0; i < 18; i++) {
        const [x, z] = c.g.edge[Math.floor((i / 18) * c.g.edge.length)];
        f.cyl(0.08, 0.08, 0.6, { x: c.W / 2 + (x - c.W / 2) * 0.99, y: -0.4, z: c.D / 2 + (z - c.D / 2) * 0.99, color: '#8a674c', seg: 10 });
      }
      sea(c, -0.46, 1.09, 0.34);
      break;
    case 'hull':
      sides(c, f, [[1, 0, '#8d6242'], [1.05, 0.0, '#a97a52'], [1.05, -0.12, '#8d6242'], [1.045, -0.2, p.sky === 'sunset' ? '#d9b46a' : '#5aa9c9'], [1.0, -0.5, p.sky === 'sunset' ? '#84583b' : '#fbfbff'], [0.86, -0.8, p.sky === 'sunset' ? '#6f4830' : '#e7eaf6']], 0, 'satin');
      sea(c, -0.56, 1.2, 0.4);
      foam(c, 0.99, 1.045, -0.55);
      break;
    case 'trunk': {
      sides(c, f, [[1, 0, lip], [1.015, -0.03, tint(lip, -0.05)], [1.015, -0.18, tint(lip, -0.16)]]);
      f.cyl(0.62, 0.95, 1.7, { x: c.W * 0.42, y: -1.0, z: c.D * 0.42, color: '#7b5a44', top: '#97704f', seg: 14 });
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU;
        f.sphere(0.5 + c.rnd() * 0.25, { x: c.W / 2 + Math.cos(a) * c.W * 0.4, y: -0.62 - c.rnd() * 0.3, z: c.D / 2 + Math.sin(a) * c.D * 0.4, sy: 0.75, color: '#7fb870', top: '#a7d98b', seg: 12 });
      }
      for (const [x, z] of [[0.9, 0.5], [0.5, 0.92]]) {
        // the rope ladder and a beam
        f.cyl(0.05, 0.05, 1.5, { x: c.W * x, y: -0.7, z: c.D * z, rz: x > 0.8 ? 0.5 : 0, rx: x > 0.8 ? 0 : -0.5, color: '#8d6746', seg: 8 });
      }
      break;
    }
    default:
      sides(c, f, [[1, 0, tint(p.c2, -0.04)], [1.015, -0.03, tint(p.c2, -0.04)], [1.015, -0.26, tint(p.c2, -0.12)], [0.985, -0.34, tint(p.c2, -0.2)]], 0, 'satin');
      if (p.features.some((q) => q.k === 'carriage')) {
        // a carriage on its rails, on a strip of night-time meadow
        sides(c, f, [[1.0, -0.3, '#4a3550'], [0.99, -0.52, '#3d2c48']], 0, 'satin');
        const y = -0.98;
        f.box(c.W + 0.7, 0.3, c.D + 1.1, { x: c.W / 2, y: y - 0.2, z: c.D / 2, color: '#4f7466', top: '#6f9a80', r: 0.12 });
        f.box(c.W + 0.7, 0.06, c.D * 0.86, { x: c.W / 2, y: y - 0.03, z: c.D / 2, color: '#a394ad', r: 0.02 });
        const n = Math.round(c.W / 0.42);
        for (let i = 0; i <= n; i++) f.box(0.17, 0.05, c.D * 0.78, { x: (c.W * i) / n, y: y + 0.02, z: c.D / 2, color: '#8a6a5c', r: 0.01 });
        for (const z of [0.18, 0.82]) f.box(c.W + 0.66, 0.06, 0.07, { x: c.W / 2, y: y + 0.07, z: c.D * z, color: '#d9d3e6', finish: 'metal', r: 0.01 });
        for (const x of [0.1, 0.22, 0.78, 0.9]) {
          f.cyl(0.24, 0.24, 0.1, { x: c.W * x, y: -0.68, z: c.D * 0.84, rx: Math.PI / 2, color: '#6d5a80', top: '#8472a0', seg: 20, finish: 'satin' });
          f.cyl(0.08, 0.08, 0.14, { x: c.W * x, y: -0.68, z: c.D * 0.84, rx: Math.PI / 2, color: '#ffd88a', seg: 12, finish: 'metal' });
        }
        for (const x of [0.16, 0.84]) f.box(c.W * 0.2, 0.1, 0.08, { x: c.W * x, y: -0.6, z: c.D * 0.86, color: '#4a3550', r: 0.02 });
        for (let i = 0; i < 12; i++) f.sphere(0.12 + c.rnd() * 0.1, { x: c.rnd() * c.W, y: y + 0.0, z: c.D + 0.32 + c.rnd() * 0.12, sy: 0.7, color: '#5f8d74', top: '#86b592', seg: 9 });
        break;
      }
      if (p.sky === 'space') {
        // nothing but stars below: the station has engines instead
        sides(c, f, [[0.985, -0.34, '#aab6da'], [0.93, -0.62, '#8d9ac6'], [0.76, -0.98, '#7583b3'], [0.5, -1.2, '#66739f']], 0, 'satin');
        for (const [x, z] of [[0.3, 0.92], [0.62, 0.86], [0.86, 0.62], [0.92, 0.3]]) {
          f.cyl(0.2, 0.28, 0.34, { x: c.W * x, y: -0.98, z: c.D * z, color: '#5b6794', seg: 16, finish: 'satin' });
          f.cone(0.2, 0.6, { x: c.W * x, y: -1.44, z: c.D * z, rx: Math.PI, color: '#7fe7ff', finish: 'glow', seg: 14 });
        }
        break;
      }
      puffsAround(c, 26, -0.6, 0.58);
      puffsAround(c, 11, -0.95, 0.72, '#e6d8fb', '#fbf5ff');
  }
}

/* ------------------------------------------------------------------ */
/* Along the far side                                                   */
/* ------------------------------------------------------------------ */

/** points along the far half of the edge, `step` apart, with the direction of the edge */
function farSide(c: Ctx, step: number, k = 1): { x: number; z: number; ry: number; i: number }[] {
  const e = scaled(c, k);
  const n = e.length;
  const far = (p: P2) => p[0] / c.W + p[1] / c.D < 0.98;
  // start where the far half begins
  let s = 0;
  while (s < n && !(far(e[s]) && !far(e[(s + n - 1) % n]))) s++;
  const out: { x: number; z: number; ry: number; i: number }[] = [];
  let left = step / 2;
  for (let q = 0; q < n; q++) {
    const a = e[(s + q) % n];
    const b = e[(s + q + 1) % n];
    if (!far(b)) break;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (left < len) {
      const t = left / len;
      out.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, ry: -Math.atan2(b[1] - a[1], b[0] - a[0]), i: out.length });
      left += step;
    }
    left -= len;
  }
  return out;
}

/** leaves out what would stick out left and right of the place */
const central = (c: Ctx, far: number) => (p: { x: number; z: number }) => Math.abs(p.x / c.W - p.z / c.D) < far;

/** a string of `make` between posts, hanging through a little */
function strung(c: Ctx, posts: [number, number, number][], per: number, make: (x: number, y: number, z: number, i: number) => void, rope = '#7a6552') {
  let i = 0;
  for (let q = 0; q + 1 < posts.length; q++) {
    const [ax, ay, az] = posts[q];
    const [bx, by, bz] = posts[q + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(3, Math.round(len / per));
    const pts: THREE.Vector3[] = [];
    for (let j = 0; j <= n; j++) {
      const t = j / n;
      const y = ay + (by - ay) * t - Math.sin(t * Math.PI) * Math.min(0.5, len * 0.09);
      const v = new THREE.Vector3(ax + (bx - ax) * t, y, az + (bz - az) * t);
      pts.push(v);
      if (j > 0 && j < n) make(v.x, y, v.z, i++);
    }
    c.f.tube(pts, 0.012, { color: rope, seg: n * 2 });
  }
}
const CORNERS = (c: Ctx, y: number): [number, number, number][] => [
  [0.06, y, c.D - 0.1],
  [0.02, y, c.D * 0.5],
  [0.04, y, 0.04],
  [c.W * 0.5, y, 0.02],
  [c.W - 0.1, y, 0.06],
];
function poles(c: Ctx, list: [number, number, number][], color: string) {
  for (const [x, y, z] of list) {
    c.b.cyl(0.035, 0.045, y + 0.05, { x, y: y / 2, z, color, seg: 8 });
    c.b.sphere(0.06, { x, y: y + 0.07, z, color: '#ffd98a', finish: 'satin', seg: 10 });
  }
}

const HOUSE: Record<string, { wall: string[]; roof: string[]; trim: string; snow?: boolean; flat?: boolean }> = {
  village: { wall: ['#ffe2cf', '#fbd3dd', '#e3eecb', '#d6e6f6', '#fff0c9'], roof: ['#d9826b', '#c9728a', '#b9826a', '#8e9bc4'], trim: '#ffffff' },
  city: { wall: ['#f0d5c9', '#e6d2ea', '#cfe0ee', '#f6e2c0', '#dfe8d0'], roof: ['#b98f8a', '#9d8fbc', '#8aa4bd'], trim: '#fff8f0', flat: true },
  paris: { wall: ['#fbf0dc', '#f6e7d0', '#fdf5e6', '#f3e2cd'], roof: ['#8d9bb4', '#7f8ea9', '#97a4bb'], trim: '#ffffff' },
  snow: { wall: ['#d99a72', '#c98866', '#e2b188', '#c77f74', '#b98c7c'], roof: ['#a8584f', '#8b5d52', '#7d6a8d'], trim: '#fff6ea', snow: true },
};
const AWNING = ['#f58fa8', '#7ccbb6', '#f3b45f', '#8fb4e8', '#c79be0'];

function house(c: Ctx, w: number, h: number, st: (typeof HOUSE)[string], i: number, paris: boolean) {
  const b = c.b;
  const wall = st.wall[i % st.wall.length];
  const roof = st.roof[i % st.roof.length];
  const d = 0.62;
  b.box(w, h, d, { y: h / 2, color: tint(wall, -0.03), top: wall, r: 0.03 });
  b.box(w + 0.05, 0.07, d + 0.05, { y: h, color: st.trim, r: 0.02 });
  // the roof
  if (paris) {
    b.add(new THREE.CylinderGeometry(0.6, 0.72, 0.55, 4, 1).rotateY(Math.PI / 4), { y: h + 0.3, sx: w * 1.02, sz: d * 1.04, color: roof, top: tint(roof, 0.06) });
    for (const x of [-w * 0.24, w * 0.24]) {
      b.box(0.24, 0.3, 0.16, { x, y: h + 0.26, z: d / 2 - 0.02, color: st.trim, r: 0.02 });
      b.box(0.15, 0.2, 0.02, { x, y: h + 0.25, z: d / 2 + 0.065, color: '#ffe9b8', finish: 'glow', r: 0 });
    }
  } else if (st.flat) {
    b.box(w + 0.02, 0.16, d + 0.02, { y: h + 0.08, color: roof, r: 0.02 });
    if (i % 2) b.box(0.24, 0.3, 0.24, { x: w * 0.25, y: h + 0.28, color: tint(roof, -0.05), r: 0.02 });
  } else {
    const s = new THREE.Shape();
    s.moveTo(-w / 2 - 0.08, 0);
    s.lineTo(0, 0.55);
    s.lineTo(w / 2 + 0.08, 0);
    s.closePath();
    b.shape(s, d + 0.12, { y: h + 0.02, color: st.snow ? '#ffffff' : roof, bevel: 0.03 });
    if (st.snow) {
      b.shape(s, d + 0.04, { y: h - 0.05, color: roof, bevel: 0.03 });
      for (let q = 0; q < 6; q++) b.cone(0.025, 0.14, { x: -w / 2 + (w * (q + 0.5)) / 6, y: h - 0.05, z: d / 2 + 0.06, rx: Math.PI, color: '#ffffff', seg: 6 });
    }
    b.box(0.16, 0.36, 0.16, { x: w * 0.26, y: h + 0.42, z: -0.05, color: tint(roof, -0.08), r: 0.02 });
  }
  // windows, a door, a shop awning
  const z = d / 2;
  const floors = h > 2.1 ? 2 : 1;
  for (let q = 0; q < floors; q++)
    for (const x of w > 1.1 ? [-w * 0.27, w * 0.27] : [0]) {
      const y = 1.42 + q * 0.66;
      if (y + 0.25 > h) continue;
      b.box(0.36, 0.46, 0.05, { x, y, z, color: st.trim, r: 0.015 });
      b.box(0.27, 0.37, 0.02, { x, y, z: z + 0.028, color: c.dark || st.snow ? '#ffdf94' : '#a9d6ee', finish: c.dark || st.snow ? 'glow' : 'gloss', r: 0 });
      b.box(0.02, 0.37, 0.01, { x, y, z: z + 0.042, color: st.trim, r: 0 });
      b.box(0.42, 0.07, 0.12, { x, y: y - 0.26, z: z + 0.04, color: '#9c6f55', r: 0.015 });
      for (const o of [-0.13, 0, 0.13]) b.sphere(0.055, { x: x + o, y: y - 0.19, z: z + 0.06, color: st.snow ? '#ffffff' : pick(c, ['#f48fb0', '#ffc46b', '#f7a3c4', '#8fcf7c']), seg: 8 });
    }
  const side = i % 2 ? 1 : -1;
  b.box(0.42, 0.9, 0.05, { x: side * w * 0.22, y: 0.45, z, color: st.trim, r: 0.02 });
  b.box(0.33, 0.8, 0.03, { x: side * w * 0.22, y: 0.42, z: z + 0.02, color: tint(roof, 0.02), r: 0.02 });
  b.sphere(0.02, { x: side * w * 0.22 + 0.1, y: 0.42, z: z + 0.045, color: '#ffd88a', finish: 'metal', seg: 8 });
  b.box(w * 0.42, 0.52, 0.03, { x: -side * w * 0.24, y: 0.6, z: z + 0.005, color: c.dark || st.snow ? '#ffdf94' : '#bfe3f2', finish: c.dark || st.snow ? 'glow' : 'gloss', r: 0 });
  const aw = AWNING[i % AWNING.length];
  const n = Math.max(4, Math.round(w / 0.2));
  for (let q = 0; q < n; q++) b.box(w / n, 0.03, 0.3, { x: -w / 2 + (w * (q + 0.5)) / n, y: 1.04, z: z + 0.13, rx: 0.45, color: q % 2 ? '#ffffff' : aw, r: 0 });
}

/** a row of houses along both far edges */
function houses(c: Ctx, f: Feature) {
  const st = HOUSE[f.tag] ?? HOUSE.village;
  const paris = f.tag === 'paris';
  let i = Math.floor(c.rnd() * 3);
  for (const wall of ['R', 'L'] as const) {
    const len = wall === 'R' ? c.W : c.D;
    const n = Math.max(3, Math.round(len / 1.35));
    for (let q = 0; q < n; q++) {
      const w = len / n;
      const h = (paris ? 2.05 : 1.75) + c.rnd() * 0.55;
      const at = w * (q + 0.5);
      const pos: [number, number, number] = wall === 'R' ? [at, 0, -0.36] : [-0.36, 0, at];
      c.b.within(1, pos, () => house(c, w - 0.03, h, st, i, paris), wall === 'R' ? 0 : Math.PI / 2);
      i++;
    }
  }
  // the corner between the two rows, and the ground they stand on
  c.b.box(0.7, 1.9, 0.7, { x: -0.36, y: 0.95, z: -0.36, color: st.wall[0], r: 0.03 });
  c.b.box(0.8, 0.14, 0.8, { x: -0.36, y: 1.95, z: -0.36, color: st.snow ? '#ffffff' : st.roof[0], r: 0.03 });
  for (const [x, z, w, d] of [[c.W / 2 - 0.36, -0.36, c.W + 0.75, 0.8], [-0.36, c.D / 2 - 0.36, 0.8, c.D + 0.75]]) c.f.box(w, 0.34, d, { x, y: -0.171, z, color: tint(c.p.c2, -0.12), top: tint(c.p.c2, -0.03), r: 0.03 });
}

/* ------------------------------------------------------------------ */
/* Walls of a carriage and a space station                              */
/* ------------------------------------------------------------------ */

/** a panel on one of the far walls: u along it, y up, n out of it */
function onWall(c: Ctx, wall: 'R' | 'L', u: number, y: number, n: number, make: () => void) {
  c.b.within(1, wall === 'R' ? [u, y, n] : [n, y, u], make, wall === 'R' ? 0 : Math.PI / 2);
}

function carriage(c: Ctx) {
  const b = c.b;
  const H = 2.25;
  for (const wall of ['R', 'L'] as const) {
    const len = wall === 'R' ? c.W : c.D;
    onWall(c, wall, len / 2, 0, -0.08, () => {
      b.box(len + 0.3, H, 0.16, { y: H / 2, color: '#f3dcc0', r: 0.02 });
      b.box(len, 0.86, 0.04, { y: 0.43, z: 0.09, color: '#8c4f56', top: '#a5626a', r: 0.01, finish: 'satin' });
      b.box(len, 0.06, 0.09, { y: 0.88, z: 0.1, color: '#d9a95e', r: 0.02, finish: 'satin' });
      b.box(len + 0.34, 0.12, 0.3, { y: H + 0.03, z: 0.02, color: '#8c4f56', r: 0.04, finish: 'satin' });
      b.box(len, 0.03, 0.05, { y: H - 0.12, z: 0.1, color: '#ffe9b0', finish: 'glow', r: 0 });
    });
    const n = Math.round(len / 1.45);
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) * len) / n;
      if (wall === 'L' && i === n - 1 && n > 1) {
        // the door to the next carriage
        onWall(c, wall, u, 0, 0.02, () => {
          b.box(0.86, 1.9, 0.06, { y: 0.95, color: '#d9a95e', r: 0.03, finish: 'satin' });
          b.box(0.72, 1.76, 0.05, { y: 0.93, z: 0.02, color: '#7a4148', r: 0.03, finish: 'satin' });
          b.box(0.44, 0.7, 0.03, { y: 1.35, z: 0.04, color: '#2b2f6b', finish: 'gloss', r: 0.02 });
          b.sphere(0.035, { x: 0.26, y: 0.9, z: 0.07, color: '#ffd88a', finish: 'metal', seg: 10 });
        });
        continue;
      }
      onWall(c, wall, u, 1.42, 0.02, () => {
        b.box(1.08, 0.86, 0.05, { color: '#d9a95e', r: 0.06, finish: 'satin' });
        b.box(0.96, 0.74, 0.03, { z: 0.02, color: '#1f2560', top: '#4a4da0', r: 0.05, finish: 'gloss' });
        // the night going by
        for (let q = 0; q < 5; q++) b.sphere(0.012 + c.rnd() * 0.01, { x: (c.rnd() - 0.5) * 0.8, y: c.rnd() * 0.3, z: 0.04, color: '#fff6c9', finish: 'glow', seg: 6 });
        if (i === 1) b.sphere(0.09, { x: 0.2, y: 0.18, z: 0.03, sz: 0.2, color: '#fff3c0', finish: 'glow', seg: 14 });
        b.sphere(0.3, { x: -0.2, y: -0.36, z: 0.03, sz: 0.05, sy: 0.5, color: '#2c3a72', seg: 12 });
        b.sphere(0.26, { x: 0.22, y: -0.38, z: 0.035, sz: 0.05, sy: 0.6, color: '#34437f', seg: 12 });
        for (const s of [-1, 1]) {
          b.box(0.16, 0.86, 0.05, { x: s * 0.46, y: -0.01, z: 0.055, color: '#e88fa2', top: '#f3a9b8', r: 0.03 });
          b.box(0.18, 0.04, 0.06, { x: s * 0.44, y: -0.08, z: 0.06, color: '#ffd88a', r: 0.01 });
        }
      });
      onWall(c, wall, u, 1.98, 0.16, () => {
        // the luggage rack
        for (const z of [0, 0.12, 0.24]) b.cyl(0.012, 0.012, 1.1, { z, rz: Math.PI / 2, color: '#d9a95e', finish: 'metal', seg: 6 });
        if (i % 2 === 0) b.box(0.44, 0.24, 0.24, { x: -0.18, y: 0.13, z: 0.1, color: pick(c, ['#7fb7a8', '#c98a5c', '#8c9ed0']), r: 0.04 });
        else b.box(0.36, 0.2, 0.22, { x: 0.16, y: 0.11, z: 0.1, color: pick(c, ['#e6a3b5', '#d9b36c', '#9a86c4']), r: 0.06 });
      });
    }
  }
}

function station(c: Ctx) {
  const b = c.b;
  const H = 2.35;
  for (const wall of ['R', 'L'] as const) {
    const len = wall === 'R' ? c.W : c.D;
    onWall(c, wall, len / 2, 0, -0.1, () => {
      b.box(len + 0.3, H, 0.2, { y: H / 2, color: '#dfe4f3', top: '#f5f7ff', r: 0.06, finish: 'satin' });
      b.box(len + 0.32, 0.12, 0.34, { y: H, color: '#aab6da', r: 0.05, finish: 'satin' });
      b.box(len, 0.05, 0.03, { y: 0.62, z: 0.11, color: '#7fe7ff', finish: 'glow', r: 0 });
      b.box(len, 0.16, 0.06, { y: 0.08, z: 0.1, color: '#8d9ac6', r: 0.02, finish: 'satin' });
    });
    const n = Math.round(len / 1.7);
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) * len) / n;
      onWall(c, wall, u, 1.42, 0.02, () => {
        b.torus(0.56, 0.07, { color: '#aab6da', finish: 'satin', seg: 30 });
        b.cyl(0.55, 0.55, 0.03, { rx: Math.PI / 2, color: '#171446', top: '#2e2670', finish: 'gloss', seg: 30 });
        for (let q = 0; q < 9; q++) {
          const a = c.rnd() * TAU;
          const r = c.rnd() * 0.46;
          b.sphere(0.01 + c.rnd() * 0.012, { x: Math.cos(a) * r, y: Math.sin(a) * r, z: 0.022, color: '#ffffff', finish: 'glow', seg: 6 });
        }
        const planet = [['#f6b98a', '#ffd9b0'], ['#8fd0f5', '#c9f0ff'], ['#c79bf0', '#ecd0ff']][i % 3];
        b.sphere(0.17 + (i % 2) * 0.05, { x: 0.12, y: -0.08, z: 0.01, sz: 0.16, color: planet[0], top: planet[1], seg: 16 });
        if (i % 2) b.torus(0.28, 0.018, { x: 0.12, y: -0.08, z: 0.05, rx: 1.2, color: '#ffe3a8', seg: 24 });
        for (let q = 0; q < 8; q++) b.sphere(0.022, { x: Math.cos((q / 8) * TAU) * 0.56, y: Math.sin((q / 8) * TAU) * 0.56, z: 0.07, color: '#7f8cba', finish: 'metal', seg: 6 });
      });
      if (i + 1 < n)
        onWall(c, wall, u + len / n / 2, 1.35, 0.02, () => {
          b.box(0.12, 1.7, 0.12, { color: '#c3cce6', r: 0.04, finish: 'satin' });
          b.box(0.05, 0.4, 0.03, { y: 0.35, z: 0.06, color: '#ff9ec4', finish: 'glow', r: 0 });
        });
    }
  }
  b.cyl(0.05, 0.05, c.W, { x: c.W / 2, y: H - 0.2, z: 0.12, rz: Math.PI / 2, color: '#ffb469', seg: 8, finish: 'satin' });
}

/* ------------------------------------------------------------------ */
/* All other parts of the landscape                                     */
/* ------------------------------------------------------------------ */

const oval = (f: ModelBuilder, x: number, z: number, w: number, d: number, y: number, o: PartOpts & { seg?: number }) => f.cyl(1, 1, 0.012, { x, y, z, sx: w / 2, sz: d / 2, seg: 34, ...o });
const PATCH: Record<string, string> = { grass: '#a9da83', sand: '#f6dfae', soil: '#b78e6b', flowers: '#ffd4e6' };

const LAND: Record<string, (c: Ctx, f: Feature) => void> = {
  pond(c, f) {
    const kind = f.tag;
    const col = kind === 'night' ? ['#36509a', '#5a78c4'] : kind === 'pink' ? ['#ff9fc4', '#ffc7de'] : kind === 'choc' ? ['#7a4a33', '#93603f'] : kind === 'lava' ? ['#ff8a3d', '#ffc04d'] : kind === 'lagoon' ? ['#3fc0cf', '#8eeae6'] : ['#6fc6e6', '#a6e4f2'];
    const hot = kind === 'lava';
    oval(c.f, f.x, f.z, f.w + 0.16, f.d + 0.16, 0.004, { color: kind === 'choc' ? '#fff3e2' : hot ? '#5d4a4d' : kind === 'lagoon' ? '#fff6dc' : tint(c.p.c2, -0.12) });
    oval(c.f, f.x, f.z, f.w, f.d, 0.01, { color: col[0], finish: hot ? 'glow' : 'gloss' });
    oval(c.f, f.x - f.w * 0.04, f.z - f.d * 0.04, f.w * 0.76, f.d * 0.74, 0.014, { color: col[1], finish: hot ? 'glow' : 'gloss' });
    const n = Math.round((f.w + f.d) * 3.6);
    if (kind !== 'choc' && kind !== 'lagoon')
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        const s = 0.07 + c.rnd() * 0.06;
        c.f.sphere(s, { x: f.x + Math.cos(a) * (f.w / 2 + 0.05), y: 0.02, z: f.z + Math.sin(a) * (f.d / 2 + 0.05), sy: 0.6, sx: 1.2, color: hot ? '#5a4850' : kind === 'pink' ? pick(c, ['#fff3f8', '#ffdbe8']) : c.dark ? '#7d8399' : pick(c, ['#d9d3cc', '#c9c2bd', '#e6e0d8']), seg: 9 });
      }
    if (hot || kind === 'choc') {
      for (let i = 0; i < 6; i++) c.f.sphere(0.05 + c.rnd() * 0.05, { x: f.x + (c.rnd() - 0.5) * f.w * 0.6, y: 0.02, z: f.z + (c.rnd() - 0.5) * f.d * 0.6, sy: 0.5, color: hot ? '#ffe08a' : '#a8714c', finish: hot ? 'glow' : 'gloss', seg: 10 });
      return;
    }
    for (let i = 0; i < 4; i++) {
      // lily pads along the bank
      const a = c.rnd() * TAU;
      const x = f.x + Math.cos(a) * f.w * 0.41;
      const z = f.z + Math.sin(a) * f.d * 0.41;
      c.f.cyl(0.1, 0.1, 0.012, { x, y: 0.024, z, color: '#83c97c', seg: 14 });
      if (i % 2 === 0) c.f.sphere(0.045, { x, y: 0.05, z, color: '#ffc3dc', top: '#fff0f6', seg: 8 });
    }
  },
  pool(c, f) {
    const { w, d } = f;
    c.f.box(w + 0.34, 0.02, d + 0.34, { x: f.x, y: 0.006, z: f.z, color: '#ffffff', r: 0 });
    c.f.box(w + 0.04, 0.02, d + 0.04, { x: f.x, y: 0.012, z: f.z, color: '#5fb6d6', r: 0 });
    c.f.box(w - 0.1, 0.02, d - 0.1, { x: f.x + 0.02, y: 0.016, z: f.z + 0.02, color: '#74d0ea', finish: 'gloss', r: 0 });
    c.f.box(w * 0.7, 0.02, d * 0.66, { x: f.x, y: 0.019, z: f.z, color: '#9ae4f3', finish: 'gloss', r: 0 });
    const n = Math.round(w / 0.3);
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) c.f.box(0.02, 0.022, 0.15, { x: f.x - w / 2 + (w * (i + 0.5)) / n, y: 0.008, z: f.z + s * (d / 2 + 0.09), color: '#bfe6f0', r: 0 });
    for (const z of [-0.12, 0.12]) c.b.torus(0.2, 0.022, { x: f.x + w / 2 + 0.02, y: 0.16, z: f.z + z, arc: Math.PI, color: '#e9eef8', finish: 'metal', seg: 14 });
  },
  dock(c, f) {
    const [deep, light] = SEA[c.p.sky] ?? SEA.day;
    c.f.box(f.w + 0.14, 0.02, f.d + 0.14, { x: f.x, y: 0.004, z: f.z, color: '#8a674c', r: 0 });
    c.f.box(f.w, 0.02, f.d, { x: f.x, y: 0.01, z: f.z, color: deep, r: 0 });
    c.f.box(f.w - 0.1, 0.02, f.d - 0.1, { x: f.x + 0.05, y: 0.014, z: f.z + 0.05, color: light, finish: 'gloss', r: 0 });
    for (let i = 0; i < 12; i++) c.f.box(0.2 + c.rnd() * 0.2, 0.008, 0.022, { x: f.x + (c.rnd() - 0.5) * f.w * 0.8, y: 0.028, z: f.z + (c.rnd() - 0.5) * f.d * 0.86, color: '#ffffff', r: 0 });
  },
  ice(c, f) {
    oval(c.f, f.x, f.z, f.w + 0.2, f.d + 0.2, 0.005, { color: '#ffffff' });
    oval(c.f, f.x, f.z, f.w, f.d, 0.01, { color: '#a9d8f2', finish: 'gloss' });
    oval(c.f, f.x - 0.06, f.z - 0.06, f.w * 0.8, f.d * 0.78, 0.014, { color: '#cdebfa', finish: 'gloss' });
    for (let i = 0; i < 9; i++) c.f.box(0.3 + c.rnd() * 0.5, 0.006, 0.014, { x: f.x + (c.rnd() - 0.5) * f.w * 0.6, y: 0.023, z: f.z + (c.rnd() - 0.5) * f.d * 0.6, ry: c.rnd() * 3, color: '#ffffff', r: 0 });
  },
  path(c, f) {
    const dirt = f.tag === 'dirt';
    const col = f.tag === 'cookie' ? ['#e0ab71', '#d79c60', '#ebbb85'] : dirt ? ['#d3a878', '#c99b6b'] : c.dark ? ['#8d8796', '#9c95a6', '#7f798b'] : ['#f1e7da', '#e5d8c8', '#f7efe4', '#dccfc2'];
    walk(f, c.W, c.D).forEach(([x, z], i) => {
      if (c.g.wet(x, z) || !c.g.inside(x, z, 0.1)) return;
      const r = 0.15 + c.rnd() * 0.05;
      c.f.cyl(r, r + 0.012, 0.02, { x: x + (c.rnd() - 0.5) * 0.08, y: 0.008, z: z + (i % 2 ? 0.05 : -0.05), sx: 1 + c.rnd() * 0.3, ry: c.rnd() * 3, color: pick(c, col), seg: 12 });
      if (f.tag === 'cookie') for (let q = 0; q < 3; q++) c.f.sphere(0.025, { x: x + (c.rnd() - 0.5) * 0.18, y: 0.02, z: z + (c.rnd() - 0.5) * 0.18, color: '#7a4a33', seg: 6 });
    });
  },
  road(c, f) {
    c.f.box(c.W * 1.0, 0.016, f.d + 0.16, { x: c.W / 2, y: 0.002, z: f.z, color: '#fff3d8', r: 0 });
    c.f.box(c.W * 1.0, 0.02, f.d, { x: c.W / 2, y: 0.004, z: f.z, color: '#8f8a9c', r: 0 });
    for (let i = 0; i < 6; i++) c.f.box(0.5, 0.01, 0.07, { x: (c.W * (i + 0.5)) / 6, y: 0.015, z: f.z, color: '#fff2c4', r: 0 });
  },
  aisle(c, f) {
    c.f.box(f.w, 0.014, f.d, { x: f.x, y: 0.006, z: f.z, color: '#fff7f0', r: 0 });
    for (const s of [-1, 1]) c.f.box(0.05, 0.016, f.d, { x: f.x + s * (f.w / 2 - 0.06), y: 0.007, z: f.z, color: '#ffc4d8', r: 0 });
    for (let i = 0; i < 46; i++) c.f.sphere(0.03, { x: f.x + (c.rnd() - 0.5) * f.w * 0.9, y: 0.016, z: f.z + (c.rnd() - 0.5) * f.d, sy: 0.25, sx: 1.3, ry: c.rnd() * 3, color: pick(c, ['#ff9fc0', '#ffbdd3', '#ffffff']), seg: 6 });
  },
  plaza(c, f) {
    const base = c.p.c1;
    [1, 0.8, 0.56, 0.3].forEach((k, i) => oval(c.f, f.x, f.z, f.w * k, f.d * k, 0.004 + i * 0.003, { color: i % 2 ? tint(base, 0.05) : tint(base, -0.05) }));
  },
  patch(c, f) {
    oval(c.f, f.x, f.z, f.w, f.d, 0.003, { color: PATCH[f.tag] ?? PATCH.grass });
    oval(c.f, f.x, f.z, f.w * 0.8, f.d * 0.78, 0.006, { color: tint(PATCH[f.tag] ?? PATCH.grass, 0.04) });
  },
  field(c, f) {
    c.f.box(f.w, 0.016, f.d, { x: f.x, y: 0.004, z: f.z, color: '#a67c5b', r: 0 });
    const n = Math.round(f.d / 0.3);
    for (let i = 0; i < n; i++) c.f.capsule(0.07, f.w - 0.2, { x: f.x, y: 0.008, z: f.z - f.d / 2 + (f.d * (i + 0.5)) / n, rz: Math.PI / 2, sx: 0.5, color: '#94694b' });
  },
  craters(c) {
    for (let i = 0; i < 16; i++) {
      const x = c.rnd() * c.W;
      const z = c.rnd() * c.D;
      const r = 0.14 + c.rnd() * 0.34;
      if (!c.g.inside(x, z, r + 0.15)) continue;
      c.f.torus(r, 0.05, { x, y: 0.004, z, rx: Math.PI / 2, sz: 0.5, color: '#e9e6f4', seg: 20 });
      oval(c.f, x, z, r * 2, r * 2, 0.004, { color: '#aca6c4', seg: 18 });
    }
  },
  landing(c, f) {
    [1, 0.86, 0.5, 0.4].forEach((k, i) => oval(c.f, f.x, f.z, f.w * k, f.d * k, 0.008 + i * 0.003, { color: ['#ffd166', '#8f97bd', '#ffd166', '#8f97bd'][i] }));
    for (let i = 0; i < 8; i++) c.f.sphere(0.04, { x: f.x + Math.cos((i / 8) * TAU) * f.w * 0.47, y: 0.03, z: f.z + Math.sin((i / 8) * TAU) * f.d * 0.47, color: '#7fe7ff', finish: 'glow', seg: 8 });
  },
  toadring(c, f) {
    const n = 26;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const x = f.x + (Math.cos(a) * f.w) / 2;
      const z = f.z + (Math.sin(a) * f.d) / 2;
      const s = 0.05 + c.rnd() * 0.03;
      c.f.cyl(s * 0.4, s * 0.5, 0.08, { x, y: 0.04, z, color: '#fff6ea', seg: 8 });
      c.f.sphere(s, { x, y: 0.08, z, sy: 0.7, color: pick(c, ['#f08a9b', '#c9a0ea', '#ffc27a']), theta: [0, Math.PI / 2], seg: 10 });
    }
  },
  roundel(c, f) {
    oval(c.f, f.x, f.z, f.w, f.d, 0.005, { color: '#f6ecdf' });
    oval(c.f, f.x, f.z, f.w * 0.8, f.d * 0.8, 0.008, { color: '#ffffff' });
    for (let i = 0; i < 34; i++) c.f.sphere(0.06, { x: f.x + Math.cos((i / 34) * TAU) * f.w * 0.52, y: 0.03, z: f.z + Math.sin((i / 34) * TAU) * f.d * 0.52, color: pick(c, ['#ff9fc0', '#ffc6da', '#ffffff', '#f47fa6']), seg: 8 });
  },
  pawplaza(c, f) {
    oval(c.f, f.x, f.z, f.w, f.d, 0.004, { color: '#fff1f5' });
    // a paw print, toes toward the back
    oval(c.f, f.x + 0.12, f.z + 0.12, 0.95, 0.85, 0.009, { color: '#ffb7cc' });
    for (const [x, z] of [[-0.66, 0.24], [-0.56, -0.3], [-0.3, -0.56], [0.24, -0.66]]) oval(c.f, f.x + x, f.z + z, 0.4, 0.4, 0.009, { color: '#ffb7cc' });
  },
  hearts(c) {
    for (let i = 0; i < 22; i++) {
      const x = c.rnd() * c.W;
      const z = c.rnd() * c.D;
      if (!c.g.inside(x, z, 0.3) || c.g.wet(x, z)) continue;
      c.f.shape(heartShape(0.16 + c.rnd() * 0.1), 0.012, { x, y: 0.006, z, rx: -Math.PI / 2, rz: Math.PI / 4, color: pick(c, ['#ff8fb4', '#ffe1ec', '#ff7ba6']), bevel: 0, curveSeg: 6 });
    }
  },
  gumdrops(c) {
    farSide(c, 0.42, 0.985).forEach((q, i) => {
      const r = 0.12 + c.rnd() * 0.06;
      c.b.sphere(r, { x: q.x, y: 0, z: q.z, sy: 1.5, theta: [0, Math.PI / 2], color: ['#ff9db8', '#ffd166', '#9fdc8a', '#9cc8ff', '#d3a4f0'][i % 5], finish: 'satin', seg: 12 });
    });
    for (let i = 0; i < 40; i++) {
      const x = c.rnd() * c.W;
      const z = c.rnd() * c.D;
      if (c.g.inside(x, z, 0.2) && !c.g.wet(x, z)) c.f.capsule(0.014, 0.05, { x, y: 0.012, z, rz: Math.PI / 2, ry: c.rnd() * 3, color: pick(c, ['#ff7ba6', '#7ccbe8', '#ffc04d', '#a98be6', '#8fd07c']) });
    }
  },
  seabed(c) {
    for (let i = 0; i < 24; i++) {
      const x = c.rnd() * c.W;
      const z = c.rnd() * c.D;
      if (c.g.inside(x, z, 0.4)) c.f.capsule(0.025, 0.4 + c.rnd() * 0.4, { x, y: 0.0, z, rz: Math.PI / 2, ry: 0.7 + c.rnd() * 0.2, color: '#ffeed2' });
    }
    // rocks with weed along the far side
    farSide(c, 0.62, 0.99).forEach((q, i) => {
      const r = 0.24 + c.rnd() * 0.2;
      c.b.sphere(r, { x: q.x, y: 0.04, z: q.z, sy: 0.8, color: '#7a86b8', top: '#a3b2dd', seg: 10 });
      if (i % 2 === 0) for (let k = 0; k < 3; k++) c.b.cone(0.05, 0.5 + c.rnd() * 0.5, { x: q.x + (k - 1) * 0.1, y: 0.4, z: q.z, rz: (k - 1) * 0.2, color: '#4fb79a', top: '#8fe0b4', seg: 7 });
    });
  },
  bubbles(c) {
    for (let i = 0; i < 18; i++) c.f.sphere(0.04 + c.rnd() * 0.07, { x: c.rnd() * c.W * 0.7, y: 0.8 + c.rnd() * 1.6, z: c.rnd() * c.D * 0.7, color: '#e2fbff', finish: 'glass', seg: 12 });
  },
  blossoms(c) {
    for (let i = 0; i < 70; i++) {
      const x = c.rnd() * c.W;
      const z = c.rnd() * c.D;
      if (c.g.inside(x, z, 0.1)) c.f.sphere(0.028, { x, y: c.g.wet(x, z) ? 0.03 : 0.008, z, sy: 0.25, sx: 1.4, ry: c.rnd() * 3, color: pick(c, ['#ffb9d2', '#ffd6e5', '#ffffff']), seg: 6 });
    }
  },
  leaves(c) {
    // the crown of the tree the house is built in
    for (const [x, y, z, r] of [[0.1, 2.7, 0.1, 0.85], [0.95, 2.75, 0.0, 0.6], [0.0, 2.75, 0.95, 0.6], [1.6, 2.6, -0.12, 0.46], [-0.12, 2.6, 1.6, 0.46], [0.55, 3.1, 0.55, 0.62]]) c.b.sphere(r, { x, y, z, sy: 0.72, color: '#79b868', top: '#aede8c', seg: 14 });
    for (let i = 0; i < 9; i++) c.b.sphere(0.06, { x: c.rnd() * 1.4, y: 2.4 + c.rnd() * 0.3, z: c.rnd() * 1.4, color: '#ff8f8f', seg: 8 });
  },
  trunk(c, f) {
    c.b.cyl(0.4, 0.55, 2.7, { x: f.x, y: 1.35, z: f.z, color: '#8b6447', top: '#a47a56', seg: 14 });
    for (const a of [0.2, 1.4]) c.b.cyl(0.08, 0.14, 1.2, { x: f.x + Math.cos(a) * 0.45, y: 2.25, z: f.z + Math.sin(a) * 0.45, rz: -Math.cos(a) * 0.9, rx: Math.sin(a) * 0.9, color: '#97704f', seg: 9 });
    c.b.sphere(0.16, { x: f.x + 0.34, y: 1.5, z: f.z + 0.34, sx: 0.5, sz: 0.5, color: '#5d4231', seg: 12 });
    c.b.box(0.34, 0.26, 0.04, { x: f.x + 0.36, y: 0.95, z: f.z + 0.36, ry: Math.PI / 4, color: '#ffe3b8', r: 0.02 });
    c.b.shape(heartShape(0.1), 0.02, { x: f.x + 0.39, y: 0.96, z: f.z + 0.39, ry: Math.PI / 4, color: '#f47fa6', bevel: 0 });
  },
  rail(c, f) {
    const col = f.tag === 'white' ? '#ffffff' : f.tag === 'dark' ? '#7d5436' : '#b98a5e';
    const q = farSide(c, 0.6, 0.995);
    for (const p of q) {
      c.b.cyl(0.035, 0.045, 0.6, { x: p.x, y: 0.3, z: p.z, color: col, seg: 8 });
      c.b.sphere(0.05, { x: p.x, y: 0.62, z: p.z, color: col, seg: 8 });
    }
    for (const y of [0.34, 0.54]) c.b.tube(q.map((p) => new THREE.Vector3(p.x, y, p.z)), 0.02, { color: f.tag === 'white' ? '#5aa9c9' : '#e2c28e', seg: q.length * 3 });
  },
  fence(c) {
    farSide(c, 0.2, 0.985).forEach((p, i) => {
      c.b.box(0.1, 0.52 + (i % 2) * 0.05, 0.03, { x: p.x, y: 0.29, z: p.z, ry: p.ry, color: '#ffffff', r: 0.012 });
      if (i % 5 === 0) c.b.box(0.1, 0.72, 0.09, { x: p.x, y: 0.36, z: p.z, ry: p.ry, color: '#f3ece4', r: 0.02 });
    });
    const q = farSide(c, 0.3, 0.98);
    for (const y of [0.2, 0.42]) c.b.tube(q.map((p) => new THREE.Vector3(p.x, y, p.z)), 0.022, { color: '#f3ece4', seg: q.length * 2 });
  },
  irons(c) {
    farSide(c, 0.17, 0.99).forEach((p, i) => {
      const h = i % 6 === 0 ? 1.0 : 0.78;
      c.b.cyl(0.015, 0.015, h, { x: p.x, y: h / 2, z: p.z, color: '#4a4560', seg: 6 });
      c.b.cone(0.035, 0.1, { x: p.x, y: h + 0.03, z: p.z, color: '#5d5776', seg: 6 });
      if (i % 12 === 0) c.b.sphere(0.07, { x: p.x, y: h + 0.1, z: p.z, color: '#ffb45e', finish: 'glow', seg: 10 });
    });
    const q = farSide(c, 0.34, 0.99);
    for (const y of [0.16, 0.66]) c.b.tube(q.map((p) => new THREE.Vector3(p.x, y, p.z)), 0.018, { color: '#4a4560', seg: q.length * 2 });
  },
  hedge(c) {
    farSide(c, 0.44, 1.005).forEach((p, i) => {
      c.b.box(0.5, 0.86, 0.34, { x: p.x, y: 0.42, z: p.z, ry: p.ry, color: '#6fae62', top: '#93cf7c', r: 0.1 });
      for (let k = 0; k < 3; k++) c.b.sphere(0.045, { x: p.x + (c.rnd() - 0.5) * 0.4, y: 0.45 + c.rnd() * 0.44, z: p.z + (c.rnd() - 0.3) * 0.34, color: i % 2 ? '#ffb6cf' : '#ffffff', seg: 7 });
      if (i % 5 === 2) c.b.sphere(0.26, { x: p.x, y: 1.02, z: p.z, color: '#7cbb6c', top: '#a5dc8a', seg: 12 });
    });
  },
  pines(c) {
    farSide(c, 0.72, 1.01).forEach((p) => {
      const h = 1.5 + c.rnd() * 0.9;
      c.b.cyl(0.07, 0.09, 0.4, { x: p.x, y: 0.2, z: p.z, color: '#7d5f4d', seg: 8 });
      for (let k = 0; k < 3; k++) c.b.cone(0.44 - k * 0.1, h * 0.42, { x: p.x, y: 0.3 + h * (0.2 + k * 0.24), z: p.z, color: c.dark ? '#3f7a6b' : '#5a9c74', top: c.dark ? '#5b9a86' : '#86c492', seg: 10 });
    });
  },
  hills(c, f) {
    const snow = f.tag !== 'green';
    farSide(c, 1.25, 1.13).filter(central(c, 0.76)).forEach((p, i) => {
      const h = (snow ? 1.5 : 0.8) + ((i * 7) % 4) * 0.22;
      if (snow) {
        c.f.cone(1.0, h + 0.5, { x: p.x, y: h / 2 - 0.5, z: p.z, color: '#8fa9d8', top: '#b8cdf0', seg: 9 });
        c.f.cone(0.52, (h + 0.5) * 0.5, { x: p.x, y: h * 0.5 + (h + 0.5) * 0.25 - 0.23, z: p.z, color: '#ffffff', seg: 9 });
      } else c.f.sphere(0.95, { x: p.x, y: -0.35, z: p.z, sy: h, color: '#86bd78', top: '#bfe6a0', seg: 16 });
    });
  },
  mesas(c) {
    farSide(c, 1.5, 1.12).filter(central(c, 0.8)).forEach((p, i) => {
      const h = 0.9 + ((i * 5) % 3) * 0.45;
      const r = 0.55 + c.rnd() * 0.2;
      ['#d98d62', '#eaa877', '#d07f58', '#f0b98a'].forEach((col, k) => c.f.cyl(r * (0.95 - k * 0.07), r * (1.02 - k * 0.07), h / 4 + 0.1, { x: p.x, y: -0.35 + (h + 0.3) * ((k + 0.5) / 4), z: p.z, color: col, seg: 11 }));
    });
  },
  houses,
  skyline(c) {
    for (let i = 0; i < 16; i++) {
      const L = i % 2 === 0;
      const u = ((Math.floor(i / 2) + 0.5) / 8) * ((L ? c.D : c.W) - 0.3) - 0.3;
      const h = 1.1 + c.rnd() * 1.4;
      const w = 0.5 + c.rnd() * 0.3;
      const o = -0.62 - c.rnd() * 0.4;
      const col = c.p.sky === 'sunset' ? pick(c, ['#dcb8dd', '#ecc3d6', '#cbb0de']) : pick(c, ['#d3daf4', '#e2dcf5', '#cbdcf2']);
      c.f.box(w, h + 0.8, w, { x: L ? o : u, y: h / 2 - 0.6, z: L ? u : o, color: tint(col, -0.05), top: tint(col, 0.05), r: 0.02 });
      for (let k = 0; k < 5; k++) {
        const y = h - 0.35 - k * 0.3;
        const s = (c.rnd() - 0.5) * w * 0.5;
        if (y < 0.4) break;
        c.f.box(L ? 0.02 : 0.1, 0.12, L ? 0.1 : 0.02, { x: L ? o + w / 2 : u + s, y, z: L ? u + s : o + w / 2, color: '#fff0b8', finish: 'glow', r: 0 });
      }
    }
  },
  parapet(c) {
    c.b.box(c.W + 0.24, 0.5, 0.14, { x: c.W / 2 - 0.06, y: 0.24, z: -0.07, color: '#d8a48c', top: '#e8bba4', r: 0.02 });
    c.b.box(0.14, 0.5, c.D + 0.24, { x: -0.07, y: 0.24, z: c.D / 2 - 0.06, color: '#d8a48c', top: '#e8bba4', r: 0.02 });
    c.b.box(c.W + 0.3, 0.06, 0.22, { x: c.W / 2 - 0.06, y: 0.52, z: -0.07, color: '#fff3e6', r: 0.02 });
    c.b.box(0.22, 0.06, c.D + 0.3, { x: -0.07, y: 0.52, z: c.D / 2 - 0.06, color: '#fff3e6', r: 0.02 });
    c.b.box(c.W + 0.1, 0.12, 0.1, { x: c.W / 2, y: 0.02, z: c.D + 0.03, color: '#fff3e6', r: 0.02 });
    c.b.box(0.1, 0.12, c.D + 0.1, { x: c.W + 0.03, y: 0.02, z: c.D / 2, color: '#fff3e6', r: 0.02 });
    // the building below
    c.f.box(c.W - 0.05, 1.3, c.D - 0.05, { x: c.W / 2, y: -0.75, z: c.D / 2, color: '#d29a86', top: '#e3b29d', r: 0.02 });
    for (let i = 0; i < 5; i++)
      for (const L of [0, 1]) {
        const u = ((i + 0.5) / 5) * (L ? c.D : c.W);
        c.f.box(L ? 0.04 : 0.5, 0.6, L ? 0.5 : 0.04, { x: L ? c.W : u, y: -0.72, z: L ? u : c.D, color: '#ffe6a6', finish: 'glow', r: 0 });
      }
  },
  fairlights(c) {
    const y = 2.35;
    const at = CORNERS(c, y);
    poles(c, at, c.dark ? '#9d8fd0' : '#e8c9a8');
    strung(c, at, 0.3, (x, yy, z, i) => c.f.sphere(0.055, { x, y: yy - 0.05, z, color: ['#ffe08a', '#ff9fbe', '#9fe0d0', '#ffc27a', '#c6b0ff'][i % 5], finish: 'glow', seg: 9 }));
  },
  bunting(c) {
    const at = CORNERS(c, 1.9).map(([x, y, z]): [number, number, number] => {
      const k = 0.88;
      return [c.W / 2 + (x - c.W / 2) * k, y, c.D / 2 + (z - c.D / 2) * k];
    }).filter(([x, , z]) => c.g.inside(x, z));
    poles(c, at, '#ffffff');
    strung(c, at, 0.24, (x, y, z, i) => c.f.cone(0.08, 0.18, { x, y: y - 0.09, z, rx: Math.PI, sz: 0.25, ry: Math.PI / 4, color: ['#ff9fbe', '#ffd166', '#8fd3c4', '#9cc0ff', '#d3a4f0'][i % 5], seg: 3 }));
  },
  lanterns(c) {
    const at = CORNERS(c, 2.3);
    poles(c, at, '#a4574f');
    strung(c, at, 0.46, (x, y, z, i) => {
      c.f.sphere(0.12, { x, y: y - 0.16, z, sy: 1.15, color: ['#ff8a6b', '#ffb45e', '#ff9fbe'][i % 3], finish: 'glow', seg: 12 });
      c.f.cyl(0.05, 0.05, 0.03, { x, y: y - 0.02, z, color: '#6b3b3a', seg: 8 });
      c.f.cyl(0.05, 0.05, 0.03, { x, y: y - 0.3, z, color: '#6b3b3a', seg: 8 });
    }, '#6b3b3a');
    // wishes on their way up
    for (let i = 0; i < 8; i++) c.f.cyl(0.09, 0.065, 0.18, { x: c.rnd() * c.W * 0.6 - 0.3, y: 2.5 + c.rnd() * 0.6, z: c.rnd() * c.D * 0.6 - 0.3, color: '#ffb969', top: '#ffe3a0', finish: 'glow', seg: 10 });
  },
  tent(c, f) {
    const r = f.w / 2;
    const cols = c.dark ? ['#7d5bc4', '#ffd98a'] : ['#f2768f', '#fff3ec'];
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a: [number, number] = [(i / n) * TAU, TAU / n + 0.01];
      c.b.add(new THREE.CylinderGeometry(r, r, 1.15, 2, 1, true, a[0], a[1]), { x: f.x, y: 0.58, z: f.z, color: cols[i % 2] });
      c.b.add(new THREE.CylinderGeometry(0.07, r + 0.12, 1.0, 2, 1, true, a[0], a[1]), { x: f.x, y: 1.6, z: f.z, color: cols[(i + 1) % 2] });
      c.b.sphere(0.075, { x: f.x + Math.sin(a[0]) * (r + 0.1), y: 1.08, z: f.z + Math.cos(a[0]) * (r + 0.1), color: '#ffd166', seg: 8 });
    }
    // the way in faces the viewer
    c.b.box(0.62, 0.95, 0.12, { x: f.x + r * 0.7, y: 0.48, z: f.z + r * 0.7, ry: Math.PI / 4, color: c.dark ? '#2f2454' : '#a4405a', r: 0.05 });
    c.b.cyl(0.02, 0.02, 0.5, { x: f.x, y: 2.3, z: f.z, color: '#ffffff', seg: 6 });
    c.b.box(0.34, 0.18, 0.02, { x: f.x + 0.12, y: 2.44, z: f.z - 0.12, ry: Math.PI / 4, color: '#ff9fbe', r: 0.01 });
  },
  carriage,
  station,
  tower(c, f) {
    // the lighthouse
    ['#ffffff', '#f2768f', '#ffffff', '#f2768f', '#ffffff'].forEach((col, i) => c.b.cyl(0.42 - i * 0.035 - 0.03, 0.42 - i * 0.035, 0.46, { x: f.x, y: 0.23 + i * 0.46, z: f.z, color: col, seg: 20 }));
    c.b.cyl(0.36, 0.3, 0.08, { x: f.x, y: 2.34, z: f.z, color: '#5a6b9c', seg: 20 });
    c.b.cyl(0.17, 0.17, 0.32, { x: f.x, y: 2.54, z: f.z, color: '#ffe9a0', finish: 'glow', seg: 14 });
    c.b.cone(0.28, 0.3, { x: f.x, y: 2.84, z: f.z, color: '#f2768f', seg: 16 });
    c.b.box(0.24, 0.5, 0.06, { x: f.x + 0.29, y: 0.26, z: f.z + 0.29, ry: Math.PI / 4, color: '#5a6b9c', r: 0.03 });
    for (const y of [1.2, 1.75]) c.b.box(0.13, 0.2, 0.05, { x: f.x + 0.245, y, z: f.z + 0.245, ry: Math.PI / 4, color: '#ffe3a0', finish: 'glow', r: 0.02 });
  },
  bollards(c) {
    const e = scaled(c, 0.99);
    for (let i = 0; i < e.length; i += 6) if (e[i][0] / c.W + e[i][1] / c.D > 1.05) c.b.cyl(0.07, 0.08, 0.26, { x: e[i][0], y: 0.13, z: e[i][1], color: '#8a674c', top: '#a98463', seg: 10 });
  },
  mast(c, f) {
    const pirate = f.tag === 'pirate';
    const H = pirate ? 3.5 : 3.7;
    const b = c.b;
    b.cyl(0.07, 0.12, H, { x: f.x, y: H / 2, z: f.z, color: pirate ? '#7d5436' : '#ffffff', seg: 12, finish: 'satin' });
    b.cyl(0.18, 0.2, 0.12, { x: f.x, y: 0.06, z: f.z, color: pirate ? '#a97a52' : '#5aa9c9', seg: 14 });
    if (pirate) {
      // the sails are rolled up: nothing hides behind them
      b.within(1, [f.x, 0, f.z], () => {
        for (const [y, w] of [[2.35, 2.4], [3.05, 1.7]]) {
          b.cyl(0.05, 0.05, w, { y, rz: Math.PI / 2, color: '#7d5436', seg: 8 });
          const n = Math.round(w / 0.26);
          for (let i = 0; i < n; i++) b.sphere(0.16, { x: -w / 2 + (w * (i + 0.5)) / n, y: y - 0.1, sx: 0.95, sy: 0.75, color: '#f3e4c8', top: '#fff6e2', seg: 10 });
          for (let i = 1; i < n; i += 2) b.torus(0.15, 0.016, { x: -w / 2 + (w * i) / n, y: y - 0.08, ry: Math.PI / 2, color: '#b98a5e', seg: 12 });
        }
        b.cyl(0.3, 0.22, 0.3, { y: 2.72, color: '#a97a52', open: true, seg: 14 });
        b.box(0.5, 0.3, 0.02, { x: 0.27, y: 3.38, color: '#4a4560', r: 0.01 });
        b.sphere(0.07, { x: 0.27, y: 3.4, z: 0.015, sz: 0.3, color: '#ffffff', seg: 10 });
        b.box(0.07, 0.05, 0.02, { x: 0.27, y: 3.33, z: 0.012, color: '#ffffff', r: 0.01 });
      }, Math.PI / 4);
    } else {
      // a tall sail toward the stern, a small one toward the bow
      const s = new THREE.Shape();
      // (high enough to see what stands behind them)
      s.moveTo(0, 0);
      s.lineTo(-1.25, 0.05);
      s.quadraticCurveTo(-0.75, 1.0, 0, 1.75);
      s.closePath();
      b.shape(s, 0.02, { x: f.x - 0.1, y: 1.85, z: f.z, color: '#ffffff', bevel: 0.005 });
      b.cyl(0.035, 0.035, 1.35, { x: f.x - 0.75, y: 1.83, z: f.z, rz: Math.PI / 2, color: '#e2c28e', seg: 8 });
      const j = new THREE.Shape();
      j.moveTo(0, 0);
      j.lineTo(1.1, -0.25);
      j.quadraticCurveTo(0.5, 0.7, 0, 1.6);
      j.closePath();
      b.shape(j, 0.02, { x: f.x + 0.12, y: 2.0, z: f.z, color: '#ffd1de', bevel: 0.005 });
      b.shape(heartShape(0.26), 0.03, { x: f.x + 0.42, y: 2.4, z: f.z + 0.01, color: '#f47fa6', bevel: 0 });
      b.box(0.34, 0.16, 0.02, { x: f.x + 0.18, y: H - 0.06, z: f.z, color: '#f47fa6', r: 0.01 });
    }
    for (const [x, z] of [[f.x - 1.7, 0.16], [f.x + 1.6, 0.16]]) c.f.tube([new THREE.Vector3(f.x, H - 0.4, f.z), new THREE.Vector3(x, 0.55, z * c.D)], 0.012, { color: '#c9a877', seg: 4 });
  },
  volcano(c, f) {
    const r = f.w / 2;
    c.b.lathe([[r * 1.02, 0], [r * 0.8, 0.5], [r * 0.52, 1.2], [r * 0.32, 1.85], [r * 0.24, 1.9], [r * 0.16, 1.72]], { x: f.x, z: f.z, color: '#8a6a63', top: '#a9837a', seg: 16 });
    c.b.cyl(r * 0.2, r * 0.2, 0.06, { x: f.x, y: 1.8, z: f.z, color: '#ffb04a', finish: 'glow', seg: 14 });
    for (const [a, l] of [[0.78, 1.5], [0.2, 0.9], [1.35, 1.0]]) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 6; i++) {
        const y = 1.88 - (i / 6) * l;
        const k = y > 1.85 ? 0.3 : y > 1.2 ? 0.52 - ((y - 1.2) / 0.65) * 0.2 : y > 0.5 ? 0.8 - ((y - 0.5) / 0.7) * 0.28 : 1.02 - (y / 0.5) * 0.22;
        const w = a + Math.sin(i * 1.3) * 0.08;
        pts.push(new THREE.Vector3(f.x + Math.cos(w) * r * k, y, f.z + Math.sin(w) * r * k));
      }
      c.b.tube(pts, 0.07, { color: '#ff8a3d', finish: 'glow', seg: 12 });
    }
    for (const [x, y, z, s] of [[0, 2.2, 0, 0.26], [-0.1, 2.5, 0.05, 0.32], [0.05, 2.85, -0.1, 0.38]]) c.f.sphere(s, { x: f.x + x, y, z: f.z + z, color: '#d9cfe0', top: '#fbf4fa', seg: 12 });
  },
  cliff(c, f) {
    // boulders in three layers, side by side along the far corner
    for (const [y, s, n, k] of [[0.35, 0.6, 5, 0.9], [0.98, 0.52, 4, 0.72], [1.5, 0.42, 3, 0.5]])
      for (let i = 0; i < n; i++) {
        const t = (i / (n - 1) - 0.5) * k;
        c.b.sphere(s * (0.92 + c.rnd() * 0.16), { x: f.x - 0.12 + t * f.w, y, z: f.z - 0.12 - t * f.d, sy: 0.92, color: i % 2 ? '#b39a86' : '#a98f80', top: i % 2 ? '#d6c0a8' : '#cbb5a2', seg: 10 });
        if (y > 1.2 || i === 0 || i === n - 1) c.b.sphere(s * 0.7, { x: f.x - 0.16 + t * f.w, y: y + s * 0.62, z: f.z - 0.16 - t * f.d, sy: 0.4, color: '#8cc873', top: '#b4e392', seg: 11 });
      }
    // a waterfall down the front, into the lagoon
    const pts = [[0.05, 1.72], [0.42, 1.6], [0.62, 1.1], [0.66, 0.5], [0.78, 0.04]].map(([k, y]) => new THREE.Vector3(f.x + k * f.w * 0.62, y, f.z + k * f.d * 0.62));
    for (const s of [-0.14, 0, 0.14]) c.b.tube(pts.map((v) => new THREE.Vector3(v.x + s, v.y, v.z - s)), 0.1, { color: s ? '#8fdcf0' : '#d9f6ff', finish: 'gloss', seg: 14 });
    for (let i = 0; i < 7; i++) c.f.sphere(0.12 + c.rnd() * 0.06, { x: f.x + f.w * 0.5 + (c.rnd() - 0.5) * 0.5, y: 0.05, z: f.z + f.d * 0.5 + (c.rnd() - 0.5) * 0.5, sy: 0.6, color: '#ffffff', seg: 9 });
  },
  castle(c, f) {
    const b = c.b;
    const tower = (x: number, z: number, r: number, h: number, roof: string) => {
      b.cyl(r, r * 1.08, h, { x: f.x + x, y: h / 2, z: f.z + z, color: '#efe4ff', top: '#ffffff', seg: 18 });
      b.cyl(r * 1.16, r * 1.1, 0.12, { x: f.x + x, y: h, z: f.z + z, color: '#ffe2a6', seg: 18 });
      b.cone(r * 1.2, r * 2.6, { x: f.x + x, y: h + r * 1.3 + 0.05, z: f.z + z, color: roof, top: tint(roof, 0.08), seg: 18 });
      b.sphere(0.05, { x: f.x + x, y: h + r * 2.6 + 0.08, z: f.z + z, color: '#ffd166', finish: 'metal', seg: 8 });
      b.box(0.14, 0.26, 0.06, { x: f.x + x + r * 0.7, y: h * 0.7, z: f.z + z + r * 0.7, ry: Math.PI / 4, color: '#8fb4f0', finish: 'gloss', r: 0.05 });
    };
    tower(-0.3, -0.3, 0.46, 2.3, '#ff9fc0');
    tower(0.68, -0.6, 0.28, 1.7, '#b69af2');
    tower(-0.6, 0.68, 0.28, 1.7, '#8fc7f5');
    b.box(1.5, 0.95, 0.3, { x: f.x + 0.28, y: 0.48, z: f.z + 0.28, ry: Math.PI / 4, color: '#f3eaff', top: '#ffffff', r: 0.03 });
    for (const s of [-0.6, -0.3, 0, 0.3, 0.6]) b.box(0.16, 0.16, 0.3, { x: f.x + 0.28 + s * 0.707, y: 1.02, z: f.z + 0.28 - s * 0.707, ry: Math.PI / 4, color: '#ffffff', r: 0.02 });
    b.cyl(0.26, 0.26, 0.06, { x: f.x + 0.4, y: 0.5, z: f.z + 0.4, rx: Math.PI / 2, ry: 0, rz: 0, color: '#c98f5a', seg: 18 });
    b.box(0.5, 0.52, 0.06, { x: f.x + 0.4, y: 0.26, z: f.z + 0.4, ry: Math.PI / 4, color: '#c98f5a', r: 0.02 });
  },
  falls(c, f) {
    // over the edge of a floating island: from the bank straight down
    const e = c.g.edge;
    let best = e[0];
    for (const p of e) if (Math.hypot(p[0] - f.x, p[1] - f.z) < Math.hypot(best[0] - f.x, best[1] - f.z)) best = p;
    const pond = c.g.pools[0];
    const sx = pond ? pond.x + (best[0] - pond.x) * 0.4 : best[0] * 0.9;
    const sz = pond ? pond.z + (best[1] - pond.z) * 0.4 : best[1] * 0.9;
    const nx = best[0] + (best[0] - c.W / 2) * 0.05;
    const nz = best[1] + (best[1] - c.D / 2) * 0.05;
    const pts = [new THREE.Vector3(sx, 0.0, sz), new THREE.Vector3(best[0], 0.01, best[1]), new THREE.Vector3(nx, -0.2, nz), new THREE.Vector3(nx + 0.05, -1.0, nz + 0.05), new THREE.Vector3(nx + 0.05, -1.7, nz + 0.05)];
    const l = Math.hypot(best[0] - sx, best[1] - sz) || 1;
    const ox = -(best[1] - sz) / l;
    const oz = (best[0] - sx) / l;
    for (const s of [-0.2, -0.07, 0.07, 0.2]) c.f.tube(pts.map((v) => new THREE.Vector3(v.x + ox * s, v.y, v.z + oz * s)), 0.085, { color: Math.abs(s) > 0.1 ? '#8fdcf2' : '#d6f5ff', finish: 'gloss', seg: 16 });
    for (let i = 0; i < 7; i++) c.f.sphere(0.13 + c.rnd() * 0.08, { x: nx + (c.rnd() - 0.5) * 0.6, y: -1.72 - c.rnd() * 0.14, z: nz + (c.rnd() - 0.5) * 0.6, color: '#ffffff', seg: 10 });
  },
  islets(c, f) {
    const soil = f.tag === 'pink' ? '#d793b4' : '#a98269';
    const top = c.p.c1;
    for (const [x, y, z, r] of [[c.W * 0.4, -1.25, c.D * 1.06, 0.46], [c.W * 1.06, -1.45, c.D * 0.5, 0.36], [-0.5, 1.0, c.D * 0.46, 0.32], [c.W * 0.56, 1.25, -0.6, 0.28]]) {
      c.f.cyl(r, r * 0.9, 0.14, { x, y, z, color: tint(c.p.c2, -0.05), top, seg: 14 });
      c.f.cone(r * 0.86, r * 1.5, { x, y: y - r * 0.8, z, rx: Math.PI, color: soil, top: tint(soil, -0.14), seg: 9 });
      c.f.cyl(0.03, 0.04, 0.22, { x: x - 0.06, y: y + 0.16, z, color: '#9c7355', seg: 7 });
      c.f.sphere(r * 0.46, { x: x - 0.06, y: y + 0.36, z, color: f.tag === 'pink' ? '#ff9fc0' : '#8bca75', top: f.tag === 'pink' ? '#ffd0e0' : '#b9e79b', seg: 11 });
      c.f.sphere(0.05, { x: x + r * 0.5, y: y + 0.09, z: z + 0.1, color: '#ffd166', seg: 7 });
    }
  },
  rainbow(c) {
    ['#ff9fae', '#ffc78f', '#fff0a0', '#a8e6b0', '#a4cdfb', '#cdb0f5'].forEach((col, i) => c.f.torus(3.1 - i * 0.16, 0.085, { x: 0.1, y: -0.2, z: 0.1, ry: Math.PI / 4, arc: Math.PI, color: col, finish: 'satin', seg: 40 }));
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) c.f.sphere(0.42, { x: 0.1 + s * 1.95 + (i - 1) * 0.34, y: 0.1 + (i % 2) * 0.16, z: 0.1 - s * 1.95 + (i - 1) * 0.2, sy: 0.7, color: '#f3e6ff', top: '#ffffff', seg: 12 });
  },
  puffs(c) {
    farSide(c, 0.9, 0.99).forEach((p, i) => c.b.sphere(0.34 + (i % 3) * 0.08, { x: p.x, y: 0.05, z: p.z, sy: 0.8, color: '#f3e8ff', top: '#ffffff', seg: 14 }));
  },
  fog(c) {
    for (let i = 0; i < 9; i++) {
      const [x, z] = c.g.edge[Math.floor(c.rnd() * c.g.edge.length)];
      c.f.sphere(0.6 + c.rnd() * 0.3, { x, y: -0.1, z, sy: 0.3, color: '#cfc3ea', finish: 'glass', seg: 12 });
    }
  },
  bridge(c, f) {
    // over the pond, the short way
    const pond = c.g.pools.find((q) => Math.hypot(q.x - f.x, q.z - f.z) < 0.5);
    const len = (pond?.d ?? 1.6) + 0.5;
    const n = 13;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const y = 0.06 + Math.sin(t * Math.PI) * 0.34;
      const z = f.z - len / 2 + t * len;
      c.b.box(0.62, 0.04, len / n - 0.02, { x: f.x, y, z, rx: -Math.cos(t * Math.PI) * 0.6, color: '#e08a7a', r: 0.01 });
      if (i % 3 === 0) for (const s of [-1, 1]) c.b.cyl(0.03, 0.03, 0.34, { x: f.x + s * 0.3, y: y + 0.18, z, color: '#c9604f', seg: 8 });
    }
    for (const s of [-1, 1]) c.b.tube(Array.from({ length: 7 }, (_, i) => new THREE.Vector3(f.x + s * 0.3, 0.4 + Math.sin((i / 6) * Math.PI) * 0.34, f.z - len / 2 + (i / 6) * len)), 0.028, { color: '#c9604f', seg: 14 });
  },
};

/** parts that reach above the things standing on the ground: [behind, height] */
const TALL: Record<string, number> = { houses: 2.8, skyline: 2.4, carriage: 2.35, station: 2.45, castle: 3.3, volcano: 2.9, mast: 3.6, fairlights: 2.45, lanterns: 2.8, rainbow: 2.95, hills: 1.8, mesas: 1.6, pines: 2.2, tower: 3, leaves: 3.4, tent: 2.55, cliff: 2 };

/** corners the picture has to show, in world space */
export function siteFrame(room: ResolvedRoom): THREE.Vector3[] {
  const p = placeOf(room.def.site!);
  const g = groundOf(room.def.site!);
  const out: THREE.Vector3[] = [];
  const wide = p.under === 'sea' ? 1.17 : p.under === 'hull' ? 1.2 : p.under === 'pier' ? 1.09 : p.under === 'cloud' ? 1.08 : 1.02;
  const low = p.under === 'hull' ? -0.8 : -0.6;
  for (const [x, z] of g.edge) out.push(new THREE.Vector3(p.W / 2 + (x - p.W / 2) * wide, low, p.D / 2 + (z - p.D / 2) * wide));
  if (p.under === 'rock' || p.under === 'moon') for (const [x, z] of g.edge) out.push(new THREE.Vector3(p.W / 2 + (x - p.W / 2) * 0.7, -1.5, p.D / 2 + (z - p.D / 2) * 0.7));
  const top = Math.max(0, ...p.features.map((f) => TALL[f.k] ?? 0));
  if (p.features.some((f) => ['houses', 'carriage', 'station', 'fairlights', 'lanterns', 'skyline', 'hills', 'mesas'].includes(f.k))) for (const [x, z] of [[-0.3, -0.3], [p.W, -0.2], [-0.2, p.D]]) out.push(new THREE.Vector3(x, Math.min(top, 2.7), z));
  for (const f of p.features) if (TALL[f.k] && ['castle', 'volcano', 'mast', 'tower', 'tent', 'cliff'].includes(f.k)) out.push(new THREE.Vector3(f.x, TALL[f.k], f.z));
  if (p.features.some((f) => f.k === 'rainbow' || f.k === 'leaves')) out.push(new THREE.Vector3(0.1, top, 0.1));
  for (const s of [...room.fixed, ...room.slots]) if (!s.parent || s.height > 0.4) out.push(new THREE.Vector3(s.pos[0], s.pos[1] + s.height + 0.05, s.pos[2]));
  return out;
}

const DARK = new Set(['night', 'space', 'haunted']);

export function buildSite(room: ResolvedRoom): RoomShell {
  const p = placeOf(room.def.site!);
  const c: Ctx = { b: new ModelBuilder(true), f: new ModelBuilder(true), g: groundOf(p.name), p, W: p.W, D: p.D, rnd: mulberry32(hashString(`land-${p.name}`)), dark: DARK.has(p.sky) };
  const group = new THREE.Group();
  group.name = 'shell';

  const tex = floorTexture(p.floor, p.c1, p.c2).clone();
  tex.needsUpdate = true;
  const top = new THREE.Mesh(sheet(c.g.edge, 0, 12), new SoftMaterial({ map: tex, rough: p.floor === 'tile' || p.floor === 'marble' ? 0.45 : 0.9 }));
  top.receiveShadow = true;
  top.name = 'floor';
  group.add(top);

  under(c);
  for (const f of p.features) {
    const make = LAND[f.k];
    if (!make) throw new Error(`${p.name}: no landscape called ${f.k}`);
    make(c, f);
  }
  const flat = c.f.build('ground');
  flat.traverse((o) => (o.castShadow = false));
  group.add(flat, c.b.build('landscape'));

  const lights = roomLights(p.W, p.D);
  group.add(lights.hemi, lights.key, lights.key.target, lights.fill, lights.fill.target);
  const tone = c.dark
    ? { hemi: 1.12, key: 1.55, fill: 0.75, from: '#dfe0ff', to: '#ffd2b0' }
    : p.sky === 'reef'
      ? { hemi: 1.3, key: 1.75, fill: 0.7, from: '#e2fbff', to: '#fff0d0' }
      : p.sky === 'sunset'
        ? { hemi: 1.2, key: 2.1, fill: 0.6, from: '#ffe2c4', to: '#ffc09a' }
        : p.sky === 'snow'
          ? { hemi: 1.2, key: 1.8, fill: 0.6, from: '#f6f4ff', to: '#ffd6b8' }
          : undefined;
  return { group, lights, panes: [], sills: [], tone };
}
