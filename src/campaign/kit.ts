/** Loose things the places in the story are made of. All sizes in cats: a grown cat is two high. */
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { ModelBuilder, heartShape } from '../three/builder';
import { mulberry32 } from '../core/util';

/**
 * The builder for the places of the story. They are seen from a few metres away,
 * so a small rounded edge gets one step instead of two: a third of the work to draw.
 */
export class SetBuilder extends ModelBuilder {
  box(w: number, h: number, d: number, o: Parameters<ModelBuilder['box']>[3] = {}) {
    const r = o.r ?? Math.min(w, h, d) * 0.18;
    return super.box(w, h, d, { ...o, seg: o.seg ?? (r < 0.16 ? 1 : 2) });
  }
}

export type B = ModelBuilder;
type At = [number, number, number];
export const TAU = Math.PI * 2;
export const v = (x: number, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const glowTex = (() => {
  let t: THREE.Texture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const r = g.createRadialGradient(64, 64, 1, 64, 64, 64);
    for (const [a, o] of [[0, 1], [0.16, 0.62], [0.42, 0.2], [0.72, 0.05], [1, 0]]) r.addColorStop(a, `rgba(255,255,255,${o})`);
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    return (t = new THREE.CanvasTexture(c));
  };
})();
/** soft light in the air */
export function halo(color: string, size: number, at: At, opacity = 0.8, add = true): THREE.Sprite {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, opacity, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false }));
  s.scale.setScalar(size);
  s.position.set(...at);
  return s;
}

/* ---------------- wood, rope and iron ---------------- */

const WOOD = ['#8a5f3c', '#7d5535', '#946843', '#71492c'];
export function planks(b: B, w: number, d: number, o: { y?: number; x?: number; z?: number; n?: number; colors?: string[]; along?: 'x' | 'z'; gap?: number; thick?: number; seed?: number } = {}) {
  const rnd = mulberry32(o.seed ?? 5);
  const colors = o.colors ?? WOOD;
  const along = o.along ?? 'x';
  const across = along === 'x' ? d : w;
  const n = o.n ?? Math.max(2, Math.round(across / 0.8));
  const s = across / n;
  const t = o.thick ?? 0.14;
  for (let i = 0; i < n; i++) {
    const c = colors[Math.floor(rnd() * colors.length)];
    const p = -across / 2 + s * (i + 0.5);
    const y = (o.y ?? 0) - t / 2 - rnd() * 0.02;
    b.box(along === 'x' ? w : s - (o.gap ?? 0.04), t, along === 'x' ? s - (o.gap ?? 0.04) : d, { x: (o.x ?? 0) + (along === 'x' ? 0 : p), y, z: (o.z ?? 0) + (along === 'x' ? p : 0), color: c, r: 0.03, finish: 'matte' });
  }
}
export function barrel(b: B, [x, y, z]: At, s = 1, color = '#8f5f38', lid = '#a87748') {
  b.lathe([[0.001, 0], [0.5, 0], [0.61, 0.35], [0.64, 0.7], [0.61, 1.05], [0.5, 1.4], [0.45, 1.4], [0.45, 1.32], [0.001, 1.32]].map(([r, h]) => [r * s, h * s] as [number, number]), { x, y, z, color, top: lid, finish: 'matte', seg: 22 });
  for (const h of [0.24, 1.16]) b.torus(0.585 * s, 0.035 * s, { x, y: y + h * s, z, rx: Math.PI / 2, color: '#4d4a55', finish: 'metal' });
}
export function crate(b: B, [x, y, z]: At, w = 1.2, h = 0.9, d = 1, ry = 0, color = '#a87a4a') {
  b.within(1, [x, y, z], (k) => {
    k.box(w, h, d, { y: h / 2, color: '#6d4828', r: 0.03 });
    for (let i = 0; i < 3; i++) {
      const yy = h * (0.18 + i * 0.32);
      for (const s of [1, -1]) k.box(w + 0.06, h * 0.25, 0.06, { y: yy, z: (d / 2 + 0.02) * s, color, top: '#bd8d58', r: 0.02 });
      for (const s of [1, -1]) k.box(0.06, h * 0.25, d + 0.04, { y: yy, x: (w / 2 + 0.02) * s, color, r: 0.02 });
    }
    for (const sx of [1, -1]) for (const sz of [1, -1]) k.box(0.13, h + 0.05, 0.13, { x: (w / 2 - 0.02) * sx, y: h / 2, z: (d / 2 - 0.0) * sz, color: '#8a5f38', r: 0.02 });
  }, ry);
}
/** the old fish crate with the rope around it */
export function chest(b: B, [x, y, z]: At, ry = 0, o: { open?: boolean; skate?: boolean; tied?: boolean } = {}) {
  b.within(1, [x, y + (o.skate ? 0.3 : 0), z], (k) => {
    const W = 2.1, H = 1.05, D = 1.35;
    k.box(W - 0.1, 0.1, D - 0.1, { y: 0.08, color: '#5d4630' });
    for (let i = 0; i < 3; i++) {
      const yy = 0.2 + i * 0.33;
      const c = ['#7f6a52', '#8d775c', '#75614b'][i];
      for (const s of [1, -1]) k.box(W, 0.29, 0.1, { y: yy, z: (D / 2 - 0.05) * s, color: c, top: '#a08a6c', r: 0.02 });
      for (const s of [1, -1]) k.box(0.1, 0.29, D - 0.1, { y: yy, x: (W / 2 - 0.05) * s, color: c, top: '#96805f', r: 0.02 });
    }
    for (const sx of [1, -1]) for (const sz of [1, -1]) k.box(0.15, H, 0.15, { x: (W / 2 - 0.04) * sx, y: H / 2, z: (D / 2 - 0.02) * sz, color: '#6a543c', r: 0.02 });
    // a stencilled fish that is almost gone
    k.sphere(0.2, { x: -0.1, y: 0.55, z: D / 2 + 0.005, sx: 1.6, sy: 0.62, sz: 0.05, color: '#3d5876' });
    k.cone(0.14, 0.2, { x: 0.3, y: 0.55, z: D / 2 + 0.005, rz: Math.PI / 2, sz: 0.06, color: '#3d5876' });
    if (!o.open) {
      for (let i = 0; i < 3; i++) k.box(W + 0.08, 0.09, D / 3 - 0.02, { y: H + 0.05, z: (i - 1) * (D / 3), color: ['#8d775c', '#7f6a52', '#96805f'][i], r: 0.02 });
      if (o.tied !== false) {
        for (const xx of [-0.55, 0.55]) k.tube([v(xx, 0.02, D / 2 + 0.08), v(xx, H + 0.06, D / 2 + 0.09), v(xx, H + 0.15, 0), v(xx, H + 0.06, -D / 2 - 0.08), v(xx, 0.02, -D / 2 - 0.08)], 0.05, { color: '#d2b48a', finish: 'fabric', seg: 30 });
        k.tube([v(-W / 2 - 0.1, H + 0.16, 0.05), v(0, H + 0.2, 0), v(W / 2 + 0.1, H + 0.16, 0.05)], 0.05, { color: '#d2b48a', finish: 'fabric' });
        k.sphere(0.13, { y: H + 0.25, color: '#c9a878', finish: 'fabric' });
      }
    }
    if (o.skate) {
      for (const sx of [0.72, -0.72]) {
        k.box(0.14, 0.2, 0.34, { x: sx, y: -0.02, color: '#c9ccd6', finish: 'metal' });
        for (const sz of [0.34, -0.34]) k.cyl(0.19, 0.19, 0.14, { x: sx, y: -0.11, z: sz, rx: Math.PI / 2, color: '#d8455f', finish: 'gloss' });
      }
      k.box(1.9, 0.08, 0.5, { y: 0.04, color: '#3a63b8', finish: 'satin' });
    }
  }, ry);
}
/** mama's quilt, folded or hanging: patches of every colour */
export const PATCHES = ['#3a5599', '#b8322e', '#e58a2b', '#4b8038', '#1f857f', '#c8527e', '#a98fd6', '#f0e6d2'];
export function folded(b: B, [x, y, z]: At, s = 1, grey = 0) {
  const g = new THREE.Color('#9a948c');
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < 4; k++) {
      const c = '#' + new THREE.Color(PATCHES[(i * 3 + k * 2) % 8]).lerp(g, grey).getHexString();
      b.box(0.42 * s, 0.13 * s, 1.0 * s, { x: x + (k - 1.5) * 0.41 * s, y: y + (0.08 + i * 0.13) * s, z: z + (i % 2) * 0.05 * s, color: c, r: 0.05 * s, finish: 'fabric' });
    }
}
export function ropeCoil(b: B, [x, y, z]: At, r = 1, turns = 4, color = '#cfae80') {
  for (let i = 0; i < turns; i++) b.torus(r - (i % 2) * 0.06, 0.13 * Math.min(1, r), { x, y: y + 0.12 + i * 0.21 * Math.min(1, r), z, rx: Math.PI / 2, color: i % 2 ? color : '#bf9c6e', finish: 'fabric', seg: 34 });
}
/** the nest: thick ropes, an old jumper and a bit of sail */
export function nest(b: B, [x, y, z]: At, r = 1.9) {
  for (let i = 0; i < 3; i++) b.torus(r - i * 0.08, 0.26, { x, y: y + 0.2 + i * 0.32, z, rx: Math.PI / 2, sy: 0.82, color: ['#b8966a', '#cdac7e', '#dcc096'][i], finish: 'fabric', seg: 44 });
  b.sphere(r * 0.94, { x, y: y + 0.12, z, sy: 0.17, sz: 0.82, color: '#2f4e8c', top: '#4a6fb8', finish: 'fabric', seg: 30 });
  // a sleeve over the edge
  b.tube([v(x + r * 0.5, y + 0.3, z + r * 0.3), v(x + r * 0.72, y + 1.02, z + r * 0.5), v(x + r * 0.9, y + 0.4, z + r * 0.72)], 0.2, { color: '#4a6fb8', finish: 'fabric' });
  b.sphere(r * 0.5, { x: x - r * 0.35, y: y + 0.24, z: z + 0.1, sy: 0.3, color: '#e9dfc8', finish: 'fabric' });
}
export function lampPost(b: B, [x, y, z]: At, h = 5.2, style: 'street' | 'dream' = 'street') {
  const c = style === 'street' ? '#27413f' : '#6a4fa8';
  b.cyl(0.34, 0.42, 0.34, { x, y: y + 0.17, z, color: c, finish: 'satin' });
  b.cyl(0.11, 0.17, h - 0.6, { x, y: y + h / 2, z, color: c, top: style === 'street' ? '#3c5f5b' : '#8f70d0', finish: 'satin' });
  for (const k of [0.3, 0.72]) b.torus(0.15, 0.045, { x, y: y + h * k, z, rx: Math.PI / 2, color: c, finish: 'satin' });
  b.cyl(0.42, 0.26, 0.72, { x, y: y + h + 0.1, z, color: '#ffe9ae', finish: 'glow', seg: 6 });
  for (let i = 0; i < 6; i++) b.box(0.05, 0.78, 0.05, { x: x + Math.cos((i / 6) * TAU) * 0.35, y: y + h + 0.1, z: z + Math.sin((i / 6) * TAU) * 0.35, color: c });
  b.cone(0.58, 0.42, { x, y: y + h + 0.66, z, color: c, seg: 6, finish: 'satin' });
  b.sphere(0.1, { x, y: y + h + 0.92, z, color: '#d8a94a', finish: 'metal' });
}
/** the little tin lantern with a star in it */
export function lantern(b: B, [x, y, z]: At, s = 1, body = '#b9c0cc') {
  b.within(s, [x, y, z], (k) => {
    k.cyl(0.3, 0.34, 0.1, { y: 0.05, color: body, finish: 'metal' });
    k.cyl(0.24, 0.24, 0.5, { y: 0.36, color: '#ffd98a', finish: 'glow' });
    for (let i = 0; i < 5; i++) k.box(0.05, 0.54, 0.05, { x: Math.cos((i / 5) * TAU) * 0.27, z: Math.sin((i / 5) * TAU) * 0.27, y: 0.36, color: body, finish: 'metal' });
    k.cone(0.36, 0.3, { y: 0.77, color: body, finish: 'metal' });
    k.torus(0.15, 0.022, { y: 1.0, color: body, finish: 'metal' });
  });
}
export function star3(size: number) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? size * 0.5 : size;
    const a = (i / 10) * TAU + Math.PI / 2;
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return s;
}

/* ---------------- fish, bowls and other small things ---------------- */

export function fish(b: B, [x, y, z]: At, s = 1, ry = 0, color = '#8fb3cf', belly = '#e8f2f8', rz = 0) {
  b.within(s, [x, y, z], (k) => {
    k.sphere(0.22, { sx: 1.9, sy: 0.9, sz: 0.55, rz, color: belly, top: color, finish: 'gloss' });
    k.add(new THREE.ConeGeometry(0.2, 0.28, 12), { x: -0.5 * Math.cos(rz), y: -0.5 * Math.sin(rz), rz: rz - Math.PI / 2, sz: 0.24, color, finish: 'gloss' });
    k.sphere(0.035, { x: 0.28, y: 0.05, z: 0.1, color: '#1b1420', finish: 'gloss', seg: 8 });
  }, ry);
}
export function bowl(b: B, [x, y, z]: At, r = 0.42, color = '#e9dcc8', full: 'milk' | 'fish' | null = null) {
  b.lathe([[0.001, 0], [r * 0.6, 0], [r, r * 0.55], [r * 0.9, r * 0.56], [r * 0.52, r * 0.14], [0.001, r * 0.12]], { x, y, z, color, finish: 'gloss', seg: 24 });
  if (full === 'milk') b.cyl(r * 0.84, r * 0.8, 0.03, { x, y: y + r * 0.44, z, color: '#fffdf6', finish: 'gloss' });
  if (full === 'fish') fish(b, [x, y + r * 0.5, z], r * 1.5, 0.5);
}
export function rock(b: B, [x, y, z]: At, r: number, seed = 1, color = '#7c7f92', top = '#b3b4bf', flat = 0.7) {
  const ico = new THREE.IcosahedronGeometry(r, 4);
  ico.deleteAttribute('normal');
  ico.deleteAttribute('uv');
  const g = mergeVertices(ico, 1e-3);
  const p = g.getAttribute('position');
  const rnd = mulberry32(seed);
  const k = [rnd() * 9, rnd() * 9, rnd() * 9];
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) / r, c = p.getY(i) / r, d = p.getZ(i) / r;
    const n = 1 + Math.sin(a * 2.6 + k[0]) * 0.09 + Math.sin(c * 3.4 + k[1] + a * 2) * 0.08 + Math.sin(d * 3 + k[2] - c * 2) * 0.09;
    let yy = p.getY(i) * n * flat;
    // worn flat on top: something to stand on
    if (yy > r * flat * 0.62) yy = r * flat * 0.62 + (yy - r * flat * 0.62) * 0.16;
    p.setXYZ(i, p.getX(i) * n, yy, p.getZ(i) * n);
  }
  g.computeVertexNormals();
  b.add(g, { x, y, z, color, top });
}
/** how high the flat top of such a rock is */
export const rockTop = (r: number, flat = 0.7) => r * flat * 0.66;
export function shell(b: B, [x, y, z]: At, s = 1, color = '#ffb7a0') {
  for (let i = 0; i < 6; i++) {
    const a = (i / 5 - 0.5) * 1.9;
    b.capsule(0.05 * s, 0.26 * s, { x: x + Math.sin(a) * 0.13 * s, y: y + 0.07 * s, z: z - Math.cos(a) * 0.13 * s, rx: Math.PI / 2 - 0.2, ry: 0, rz: a, color, top: '#fff0e4', finish: 'gloss' });
  }
  b.sphere(0.07 * s, { x, y: y + 0.05 * s, z: z + 0.04 * s, color, finish: 'gloss' });
}
export function boat(b: B, [x, y, z]: At, s: number, color: string, ry = 0, o: { mast?: boolean; light?: boolean; band?: string } = {}) {
  b.within(s, [x, y, z], (k) => {
    const g = new THREE.SphereGeometry(1, 28, 12, 0, TAU, Math.PI / 2, Math.PI / 2);
    k.add(g, { sx: 1.9, sy: 0.72, sz: 0.74, y: 0.42, color: '#3a2c30', top: color, finish: 'satin' });
    k.torus(1, 0.07, { rx: Math.PI / 2, sx: 1.9, sy: 0.74, y: 0.43, color: o.band ?? '#fff3dc', finish: 'satin', seg: 40 });
    k.sphere(0.92, { y: 0.4, sx: 1.84, sz: 0.7, sy: 0.05, color: '#a87a4e' });
    k.box(0.85, 0.62, 0.72, { x: -0.35, y: 0.72, color: '#fbf3e4', r: 0.08, finish: 'satin' });
    k.box(1.0, 0.1, 0.86, { x: -0.35, y: 1.07, color, r: 0.04, finish: 'satin' });
    for (const s2 of [1, -1]) k.box(0.3, 0.26, 0.03, { x: -0.28, y: 0.78, z: 0.37 * s2, color: '#ffe2a0', finish: 'glow' });
    if (o.mast !== false) {
      k.cyl(0.045, 0.06, 2.5, { x: 0.45, y: 1.6, color: '#8a6038' });
      const sail = new THREE.Shape();
      sail.moveTo(0, 0);
      sail.quadraticCurveTo(0.72, 0.5, 0.06, 1.9);
      sail.lineTo(0, 1.9);
      k.shape(sail, 0.03, { x: 0.52, y: 0.82, color, top: '#fff6e6', finish: 'fabric', bevel: 0 });
    }
    k.sphere(0.1, { x: 1.55, y: 0.72, color: '#ffdf8e', finish: 'glow' });
  }, ry);
}

/* ---------------- buildings ---------------- */

export function house(b: B, [x, y, z]: At, o: { w?: number; h?: number; d?: number; wall?: string; roof?: string; door?: string; lit?: boolean; seed?: number; /** which way it looks */ ry?: number } = {}) {
  const { w = 4, h = 4.2, d = 3, wall = '#f3e3cc', roof = '#a8503e', door = '#3f6a86' } = o;
  const rnd = mulberry32(o.seed ?? 3);
  const glass = o.lit ? '#ffd98a' : '#6f86b4';
  b.within(1, [x, y, z], (k) => {
    k.box(w, h, d, { y: h / 2, color: wall, top: wall, r: 0.06 });
    k.box(w + 0.12, 0.5, d + 0.12, { y: 0.25, color: '#8d8494', r: 0.05 });
    const s = new THREE.Shape();
    s.moveTo(-w / 2 - 0.3, 0);
    s.lineTo(w / 2 + 0.3, 0);
    s.lineTo(0, w * 0.52);
    s.closePath();
    k.shape(s, d - 0.1, { y: h, color: wall, bevel: 0 });
    for (const side of [1, -1]) {
      const len = Math.hypot(w / 2 + 0.3, w * 0.52) + 0.18;
      const a = Math.atan2(w * 0.52, w / 2 + 0.3);
      for (let i = 0; i < 4; i++) {
        const t = (i + 0.5) / 4;
        k.box(len / 4 + 0.1, 0.16, d + 0.5, { x: side * (w / 2 + 0.3) * (1 - t), y: h + w * 0.52 * t + 0.08, rz: -side * a, color: i % 2 ? roof : '#' + new THREE.Color(roof).multiplyScalar(0.88).getHexString(), r: 0.05 });
      }
    }
    k.box(0.55, 1.3, 0.55, { x: w * 0.27, y: h + w * 0.42, z: -d * 0.16, color: '#9a5a4a', r: 0.04 });
    const win = (wx: number, wy: number) => {
      k.box(0.96, 1.1, 0.12, { x: wx, y: wy, z: d / 2 + 0.02, color: '#fff8ea', r: 0.03 });
      k.box(0.76, 0.9, 0.08, { x: wx, y: wy, z: d / 2 + 0.06, color: o.lit && rnd() > 0.25 ? '#ffd98a' : glass, finish: o.lit ? 'glow' : 'gloss', r: 0.02 });
      k.box(0.06, 0.9, 0.1, { x: wx, y: wy, z: d / 2 + 0.08, color: '#fff8ea' });
      k.box(0.76, 0.06, 0.1, { x: wx, y: wy, z: d / 2 + 0.08, color: '#fff8ea' });
      k.box(1.1, 0.12, 0.3, { x: wx, y: wy - 0.62, z: d / 2 + 0.12, color: door, r: 0.03 });
      for (let i = 0; i < 4; i++) k.sphere(0.11, { x: wx - 0.36 + i * 0.24, y: wy - 0.5, z: d / 2 + 0.18, color: ['#ff8fa8', '#ffd36e', '#ffffff', '#c9a0ff'][Math.floor(rnd() * 4)], seg: 8 });
    };
    const dx = rnd() > 0.5 ? -w * 0.24 : w * 0.24;
    k.box(1.1, 2.1, 0.14, { x: dx, y: 1.1, z: d / 2 + 0.03, color: '#fff8ea', r: 0.04 });
    k.box(0.9, 1.94, 0.12, { x: dx, y: 1.06, z: d / 2 + 0.08, color: door, top: door, r: 0.04, finish: 'satin' });
    k.sphere(0.06, { x: dx + 0.3, y: 1.05, z: d / 2 + 0.17, color: '#ffd05a', finish: 'metal' });
    k.cyl(0.18, 0.18, 0.05, { x: dx, y: 1.62, z: d / 2 + 0.14, rx: Math.PI / 2, color: glass, finish: 'gloss' });
    win(-dx, 1.55);
    if (h > 3.6) {
      win(-w * 0.24, 3.05);
      win(w * 0.24, 3.05);
    }
    k.cyl(0.3, 0.3, 0.1, { y: h + w * 0.2, z: d / 2 + 0.02, rx: Math.PI / 2, color: glass, finish: o.lit ? 'glow' : 'gloss' });
  }, o.ry ?? 0);
}
/** the lighthouse, seen from outside */
export function tower(b: B, [x, y, z]: At, s = 1) {
  b.within(s, [x, y, z], (k) => {
    const R = (t: number) => 2.1 - 0.9 * t;
    const bands = 7;
    for (let i = 0; i < bands; i++) k.cyl(R((i + 1) / bands), R(i / bands), 2, { y: 1 + i * 2, color: i % 2 ? '#c8403e' : '#fff6ea', seg: 30 });
    k.cyl(1.85, 1.6, 0.34, { y: 14.1, color: '#3d4660', finish: 'satin' });
    for (let i = 0; i < 14; i++) k.cyl(0.035, 0.035, 0.8, { x: Math.cos((i / 14) * TAU) * 1.72, z: Math.sin((i / 14) * TAU) * 1.72, y: 14.6, color: '#2e364c' });
    k.torus(1.72, 0.05, { y: 15, rx: Math.PI / 2, color: '#2e364c' });
    k.cyl(1.0, 1.0, 1.9, { y: 15.1, color: '#ffe7ac', finish: 'glow' });
    for (let i = 0; i < 8; i++) k.box(0.07, 1.95, 0.07, { x: Math.cos((i / 8) * TAU) * 1.03, z: Math.sin((i / 8) * TAU) * 1.03, y: 15.1, color: '#2e364c' });
    k.sphere(1.2, { y: 16, sy: 0.9, theta: [0, Math.PI / 2], color: '#c8403e', top: '#e66a5c', finish: 'satin' });
    k.cyl(0.05, 0.05, 1, { y: 17.4, color: '#2e364c' });
    k.sphere(0.13, { y: 17.9, color: '#ffd05a', finish: 'metal' });
    k.box(0.9, 1.7, 0.2, { y: 0.85, z: 2.05, color: '#3f6a86', r: 0.06 });
    for (const [yy, a] of [[4.4, 0.2], [7.2, -0.5], [10.4, 0.35]]) k.box(0.5, 0.75, 0.2, { x: Math.sin(a) * 1.7, y: yy, z: Math.cos(a) * (R(yy / 14) - 0.02), ry: a, color: '#ffdb94', finish: 'glow', r: 0.04 });
  });
}
export function tree(b: B, [x, y, z]: At, s = 1, c = '#4f8a5a', top = '#8fc47e') {
  b.cyl(0.16 * s, 0.26 * s, 1.8 * s, { x, y: y + 0.9 * s, z, color: '#6d4a34' });
  for (const [a, h, r] of [[0, 2.5, 1.0], [2.1, 2.0, 0.78], [4.2, 2.1, 0.74], [5.4, 3.0, 0.66]]) b.sphere(r * s, { x: x + Math.cos(a) * 0.5 * s * (a ? 1 : 0), y: y + h * s, z: z + Math.sin(a) * 0.4 * s, color: c, top, finish: 'fabric' });
}
export function stall(b: B, [x, y, z]: At, color: string, goods: string[], seed = 1) {
  const rnd = mulberry32(seed);
  b.within(1, [x, y, z], (k) => {
    k.box(3.2, 1.05, 1.3, { y: 0.55, color: '#9a6c42', top: '#b98553', r: 0.05 });
    k.box(3.3, 0.1, 1.45, { y: 1.12, color: '#c99a66', r: 0.03 });
    for (const sx of [1, -1]) for (const sz of [0.6, -0.6]) k.cyl(0.06, 0.06, 3.3, { x: 1.55 * sx, y: 1.65, z: sz, color: '#fff4e2' });
    for (let i = 0; i < 8; i++) {
      k.box(0.42, 0.07, 2.1, { x: -1.47 + i * 0.42, y: 3.34, z: 0.12, rx: 0.3, color: i % 2 ? '#fff8ec' : color, finish: 'fabric', r: 0.03 });
      k.sphere(0.21, { x: -1.47 + i * 0.42, y: 3.0, z: 1.12, sz: 0.24, color: i % 2 ? '#fff8ec' : color, finish: 'fabric', seg: 12 });
    }
    for (let i = 0; i < 20; i++) k.sphere(0.17 + rnd() * 0.05, { x: -1.35 + (i % 10) * 0.3, y: 1.3 + (i > 9 ? 0.13 : 0), z: i > 9 ? -0.1 : 0.34, color: goods[Math.floor(rnd() * goods.length)], finish: 'satin', seg: 12 });
  });
}
export function flowers(b: B, x0: number, x1: number, z0: number, z1: number, n: number, colors: string[], seed = 4) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0), h = 0.24 + rnd() * 0.3;
    b.cyl(0.018, 0.024, h, { x, y: h / 2, z, color: '#4f8a5a', seg: 5 });
    b.sphere(0.1 + rnd() * 0.05, { x, y: h, z, sy: 0.6, color: colors[Math.floor(rnd() * colors.length)], finish: 'satin', seg: 8 });
  }
}
export function heart(b: B, at: At, s: number, color: string) {
  b.shape(heartShape(s), 0.1, { x: at[0], y: at[1], z: at[2], color, finish: 'satin' });
}

/* ---------------- water and sky ---------------- */

export function sea(w: number, d: number, o: { deep: string; shallow: string; shine: string; shore?: number; calm?: number; path?: number }) {
  const m = new THREE.ShaderMaterial({
    uniforms: {
      t: { value: 0 },
      deep: { value: new THREE.Color(o.deep) },
      shallow: { value: new THREE.Color(o.shallow) },
      shine: { value: new THREE.Color(o.shine) },
      calm: { value: o.calm ?? 1 },
      shore: { value: o.shore ?? -99 },
      path: { value: o.path ?? 99 },
    },
    vertexShader: 'varying vec3 p; uniform float t; uniform float calm; void main(){ p = position; vec3 q = position; p.z = -position.y; q.z += (sin(q.x*0.7+t*1.1)*0.05+sin(q.y*0.9+t*0.8+q.x*0.3)*0.06)*calm; gl_Position = projectionMatrix*modelViewMatrix*vec4(q,1.0); p.y = q.z; p = (modelMatrix*vec4(q,1.0)).xyz; }',
    fragmentShader: `varying vec3 p; uniform float t,calm,shore,path; uniform vec3 deep,shallow,shine;
      float h(vec2 a){ return fract(sin(dot(a,vec2(12.9898,78.233)))*43758.5453); }
      float n(vec2 a){ vec2 i=floor(a),f=fract(a); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){
        float far = smoothstep(4.0,-26.0,p.z);
        vec3 c = mix(shallow,deep,far*0.75+n(p.xz*0.35+t*0.05)*0.25);
        float a = n(vec2(p.x*0.9+t*0.16,p.z*2.6-t*0.34));
        float b = n(vec2(p.x*1.4-t*0.2,p.z*3.4+t*0.22));
        float crest = smoothstep(0.66,0.8,a*0.55+b*0.5);
        c = mix(c,shine,crest*0.34*(1.0-far*0.5));
        float road = exp(-pow((p.x-path)/(1.2+(-p.z+6.0)*0.1),2.0));
        c += shine*road*smoothstep(0.5,0.78,b*0.6+a*0.4)*0.8;
        float foam = smoothstep(0.5,0.0,abs(p.z-shore-sin(p.x*0.8+t*0.5)*0.16-sin(t*0.9)*0.24)-0.1);
        c = mix(c,vec3(1.0),foam*0.75);
        gl_FragColor = vec4(c,1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d, Math.min(80, Math.round(w)), Math.min(50, Math.round(d))), m);
  mesh.rotation.x = -Math.PI / 2;
  return { mesh, tick: (t: number) => (m.uniforms.t.value = t), mat: m };
}

export interface SkyOpts {
  /** from top to bottom */
  stops: [number, string][];
  stars?: number;
  moon?: { x: number; y: number; r: number; color?: string };
  sun?: { x: number; y: number; r: number; color?: string };
  clouds?: { n: number; color: string; y?: [number, number]; a?: number };
  /** hills along the bottom */
  hills?: [string, number][];
  seed?: number;
}
/** the sky is one painting, hung far away */
export function sky(o: SkyOpts): THREE.Mesh {
  const c = document.createElement('canvas');
  const W = (c.width = 1024), H = (c.height = 1024);
  const g = c.getContext('2d')!;
  const rnd = mulberry32(o.seed ?? 9);
  const grd = g.createLinearGradient(0, 0, 0, H);
  for (const [a, col] of o.stops) grd.addColorStop(a, col);
  g.fillStyle = grd;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < (o.stars ?? 0); i++) {
    const x = rnd() * W, y = Math.pow(rnd(), 1.3) * H * 0.62, r = 0.6 + rnd() * rnd() * 2.6;
    g.globalAlpha = 0.35 + rnd() * 0.65;
    g.fillStyle = ['#ffffff', '#fff0c8', '#d8dcff'][Math.floor(rnd() * 3)];
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    if (r > 2) {
      g.globalAlpha *= 0.25;
      g.beginPath();
      g.arc(x, y, r * 3.4, 0, TAU);
      g.fill();
    }
  }
  g.globalAlpha = 1;
  for (const d of [o.moon && { ...o.moon, color: o.moon.color ?? '#fff6dc', k: 4 }, o.sun && { ...o.sun, color: o.sun.color ?? '#fff3c4', k: 6 }]) {
    if (!d) continue;
    const x = d.x * W, y = d.y * H;
    const r = g.createRadialGradient(x, y, d.r * 0.6, x, y, d.r * d.k);
    r.addColorStop(0, d.color + 'b0');
    r.addColorStop(0.3, d.color + '44');
    r.addColorStop(1, d.color + '00');
    g.fillStyle = r;
    g.fillRect(x - d.r * d.k, y - d.r * d.k, d.r * d.k * 2, d.r * d.k * 2);
    g.fillStyle = d.color;
    g.beginPath();
    g.arc(x, y, d.r, 0, TAU);
    g.fill();
    if (d.k === 4) {
      g.globalAlpha = 0.1;
      g.fillStyle = '#8f86b8';
      for (const [a, b2, q] of [[-0.3, -0.2, 0.22], [0.25, 0.1, 0.28], [-0.1, 0.42, 0.16], [0.36, -0.4, 0.13]]) {
        g.beginPath();
        g.arc(x + a * d.r, y + b2 * d.r, q * d.r, 0, TAU);
        g.fill();
      }
      g.globalAlpha = 1;
    }
  }
  if (o.clouds) {
    const [y0, y1] = o.clouds.y ?? [0.3, 0.8];
    for (let i = 0; i < o.clouds.n; i++) {
      const x = rnd() * W, y = (y0 + rnd() * (y1 - y0)) * H, w = 70 + rnd() * 130;
      for (let k = 0; k < 16; k++) {
        const a = (k / 15 - 0.5) * 2;
        const rr = w * 0.3 * (1 - a * a * 0.62) * (0.7 + rnd() * 0.5);
        const cx = x + a * w, cy = y - rr * 0.3 + rnd() * 6;
        const q = g.createRadialGradient(cx, cy - rr * 0.2, rr * 0.1, cx, cy, rr);
        q.addColorStop(0, o.clouds.color + 'cc');
        q.addColorStop(0.7, o.clouds.color + '55');
        q.addColorStop(1, o.clouds.color + '00');
        g.globalAlpha = (o.clouds.a ?? 0.6) * 0.8;
        g.fillStyle = q;
        g.beginPath();
        g.arc(cx, cy, rr, 0, TAU);
        g.fill();
      }
    }
    g.globalAlpha = 1;
  }
  (o.hills ?? []).forEach(([col, at], i) => {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) g.lineTo(x, at * H + Math.sin((x / W) * TAU * (2 + i) + i * 2) * 20 + Math.sin((x / W) * TAU * (5 + i * 2) + i) * 9);
    g.lineTo(W, H);
    g.fill();
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, depthWrite: false, toneMapped: false }));
  m.renderOrder = -10;
  m.userData.sky = true;
  return m;
}
