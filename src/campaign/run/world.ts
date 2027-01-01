/** Everything you see while running: the islands, who lives there and the colour that comes back. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, damp, mulberry32 } from '../../core/util';
import { halo, sea, TAU, type B } from '../kit';
import { build, FAR, garden, light, plain, SOFT } from './parts';
import type { Level, Plat } from './sim';
import type { Theme } from './themes';
export { garden, light };

/* ---------------- islands ---------------- */

const GRASS = [['#3f9a78', '#8fe09a'], ['#4a8fb0', '#9fe6dc'], ['#8a6cc0', '#dcb4f4'], ['#c8688e', '#ffc0d0'], ['#4f9a68', '#b6ea8c']];
function island(p: Plat, n: number, tone: number): THREE.Group {
  const rnd = mulberry32(n * 31 + 7);
  const w = p.x1 - p.x0;
  const [lo, hi] = GRASS[tone % GRASS.length];
  return build((b) => {
    const mid = w / 2;
    // turf with a soft lip that hangs over the edge
    b.box(w + 0.5, 0.7, 4.6, { x: mid, y: -0.35, z: -0.5, color: lo, top: hi, r: 0.3, seg: 3 });
    for (let x = 0.1; x < w; x += 0.62) {
      const s = 0.34 + rnd() * 0.2;
      b.sphere(s, { x, y: -0.5 - rnd() * 0.16, z: 1.62, sy: 1.1 + rnd() * 0.5, sz: 0.5, color: lo, top: hi, seg: 10 });
    }
    // earth, smaller and smaller towards the bottom
    const deep = Math.min(5.2, 1.8 + w * 0.2);
    const earth = ['#7a4a78', '#68407a', '#573878', '#463070'];
    for (let i = 0; i < 4; i++) {
      const k = 1 - i * 0.2 - (i === 3 ? 0.1 : 0);
      b.box(Math.max(1, (w - 0.3) * k), deep / 4 + 0.35, 3.9 * k, { x: mid + (rnd() - 0.5) * 0.7, y: -1.0 - (i * deep) / 4, z: -0.6, color: earth[i], top: earth[Math.max(0, i - 1)], r: 0.42, seg: 2, rz: i ? (rnd() - 0.5) * 0.04 : 0 });
    }
    // stones and crystals in the front of it
    for (let i = 0; i < w * 0.9; i++) {
      const k = rnd();
      const y = -1.0 - k * deep * 0.62;
      const half = (w / 2) * (1 - k * 0.55) - 0.5;
      const x = mid + (rnd() * 2 - 1) * half;
      const z = 1.42 - k * 1.0;
      if (rnd() > 0.72) for (const a of [-0.5, 0.1, 0.6]) b.cone(0.13, 0.62, { x: x + a * 0.26, y: y - 0.1, z: z + 0.1, rz: -a, rx: 0.5, seg: 5, color: '#7ff0e6', top: '#e6fffb', finish: 'glow' });
      else b.sphere(0.16 + rnd() * 0.24, { x, y, z, sz: 0.45, sy: 0.75, color: '#9a6a94', top: '#c090b0', seg: 9 });
    }
    // roots
    for (let i = 0; i < w / 4; i++) {
      const x = mid + (rnd() - 0.5) * w * 0.5;
      const y = -deep * 0.72 - 0.6;
      b.tube([new THREE.Vector3(x, y, 0.5), new THREE.Vector3(x + 0.2, y - 0.8, 0.6), new THREE.Vector3(x - 0.1, y - 1.5 - rnd(), 0.5)], 0.05, { color: '#4a2c5c' });
    }
    // the path he made on a monday
    for (let x = 0.7; x < w - 0.3; x += 1.05) b.cyl(0.42, 0.46, 0.12, { x, y: 0.02, z: 0.1 + Math.sin(x + n) * 0.22, sz: 0.8, ry: x, color: rnd() > 0.5 ? '#e6d4ff' : '#cdb8f2', seg: 8 });
    // behind it: trees, bushes, mushrooms
    for (let x = 1.4 + rnd(); x < w - 1; x += 2.6 + rnd() * 2.6) {
      const k = rnd();
      if (k < 0.42) dreamTree(b, x, -1.9 - rnd() * 0.5, 0.9 + rnd() * 0.5, tone + Math.floor(rnd() * 3));
      else if (k < 0.7) for (const [q, r] of [[-0.5, 0.5], [0.1, 0.72], [0.7, 0.46]]) b.sphere(r, { x: x + q, y: r * 0.55, z: -1.7, color: lo, top: hi, seg: 12 });
      else for (const [q, h] of [[0, 1], [0.55, 0.62]]) {
        b.cyl(0.11 * h, 0.15 * h, 0.9 * h, { x: x + q, y: 0.45 * h, z: -1.6, color: '#fff0e0' });
        b.sphere(0.46 * h, { x: x + q, y: 0.9 * h, z: -1.6, sy: 0.72, theta: [0, Math.PI * 0.55], color: '#ff5f8a', top: '#ff9ab4', finish: 'gloss', seg: 16 });
        for (const a of [0.4, 2, 3.6]) b.sphere(0.07 * h, { x: x + q + Math.cos(a) * 0.3 * h, y: 1.12 * h, z: -1.6 + Math.sin(a) * 0.3 * h, color: '#fff6ea', seg: 7 });
      }
    }
  });
}
function dreamTree(b: B, x: number, z: number, s: number, tone: number) {
  const c = [['#ff8fc0', '#ffd6ea'], ['#a884f0', '#e0ccff'], ['#ffb26a', '#ffe6b0'], ['#62c8c0', '#c4f6e6']][tone % 4];
  b.tube([new THREE.Vector3(x, 0, z), new THREE.Vector3(x + 0.14 * s, 1.1 * s, z), new THREE.Vector3(x - 0.05 * s, 2.2 * s, z)], 0.17 * s, { color: '#7a4a6c' });
  for (const [a, q, r] of [[0, 2.9, 1.05], [-0.8, 2.4, 0.72], [0.85, 2.5, 0.76], [0.35, 3.6, 0.66], [-0.4, 3.3, 0.62]]) b.sphere(r * s, { x: x + a * s, y: q * s, z: z + (a > 0 ? 0.2 : 0), color: c[0], top: c[1], seg: 15 });
}

/** a cloud that carries you for a moment */
export const cloudPad = (w: number) =>
  build((b) => {
    const rnd = mulberry32(Math.round(w * 10));
    for (let i = 0; i < 9; i++) b.sphere(0.62 + rnd() * 0.26, { x: (w * (i + 0.5)) / 9, y: -0.56 + Math.sin((i / 8) * Math.PI) * 0.04, z: (i % 2) * 0.5 - 0.1, sy: 0.78, color: '#c6b4f6', top: '#ffffff', seg: 14 });
  });

/* ---------------- who lives there ---------------- */

export const sheepModel = () =>
  build((b) => {
    for (let i = 0; i < 16; i++) b.sphere(0.34, { x: Math.cos(i * 2.4) * 0.5, y: 0.8 + Math.sin(i * 1.7) * 0.26, z: Math.sin(i * 2.4) * 0.34, color: '#f0e2ff', top: '#ffffff', seg: 12 });
    b.sphere(0.34, { x: -0.72, y: 0.98, sx: 0.92, color: '#5a4a80', top: '#77659e' });
    b.sphere(0.24, { x: -0.62, y: 1.3, color: '#ffffff', seg: 10 });
    for (const s of [1, -1]) {
      b.sphere(0.1, { x: -0.92, y: 1.06, z: 0.17 * s, color: '#ffffff', finish: 'gloss', seg: 10 });
      b.sphere(0.055, { x: -1.0, y: 1.06, z: 0.18 * s, color: '#22183a', finish: 'gloss', seg: 8 });
      b.sphere(0.14, { x: -0.6, y: 1.06, z: 0.34 * s, sy: 0.5, color: '#5a4a80', seg: 9 });
      for (const x of [-0.3, 0.34]) b.cyl(0.08, 0.07, 0.5, { x, y: 0.26, z: 0.2 * s, color: '#5a4a80' });
    }
  });
/** a bit of fog with a bad mood; the eyes are a part of their own so they can look */
export function puffModel() {
  const g = new THREE.Group();
  const body = build((b) => {
    for (let i = 0; i < 15; i++) b.sphere(0.36, { x: Math.cos(i * 2.4) * 0.38, y: 0.62 + Math.sin(i * 1.3) * 0.28, z: Math.sin(i * 2.4) * 0.3, color: '#4c4a72', top: '#9a98c4', seg: 11 });
    for (const s of [1, -1]) b.cone(0.16, 0.42, { x: 0.3 * s, y: 1.2, rz: -0.4 * s, color: '#4c4a72', top: '#8a88b4', seg: 8 });
  });
  const face = build((b) => {
    for (const s of [1, -1]) {
      b.sphere(0.19, { x: 0.2 * s, y: 0.72, z: 0.58, sz: 0.6, color: '#fff6c8', finish: 'glow', seg: 14 });
      b.sphere(0.085, { x: 0.2 * s - 0.05, y: 0.7, z: 0.69, color: '#1d1636', seg: 10 });
      b.box(0.34, 0.1, 0.12, { x: 0.2 * s, y: 0.93, z: 0.62, rz: 0.42 * s, color: '#34325a', r: 0.04 });
    }
    b.torus(0.1, 0.035, { y: 0.42, z: 0.66, arc: Math.PI, color: '#1d1636' });
  });
  g.add(body, face);
  return g;
}
export const lampModel = () =>
  build((b) => {
    b.cyl(0.34, 0.5, 0.4, { y: 0.2, color: '#6a4aa8', top: '#8f6ad0', seg: 14 });
    b.tube([new THREE.Vector3(0, 0.3, 0), new THREE.Vector3(0.06, 2, 0), new THREE.Vector3(0, 3.9, 0)], 0.12, { color: '#7a58b8', finish: 'gloss' });
    b.torus(0.2, 0.06, { y: 1.5, rx: Math.PI / 2, color: '#ffd37a', finish: 'metal' });
    b.cyl(0.62, 0.44, 1.2, { y: 4.5, color: '#ffe9b0', top: '#fff8dc', finish: 'glow', seg: 8 });
    for (let i = 0; i < 8; i++) b.capsule(0.035, 1.2, { x: Math.cos((i / 8) * TAU) * 0.56, z: Math.sin((i / 8) * TAU) * 0.56, y: 4.5, color: '#54388c' });
    b.cone(0.86, 0.72, { y: 5.45, color: '#54388c', top: '#9a78e0', seg: 8 });
    b.sphere(0.14, { y: 5.88, color: '#ffd37a', finish: 'metal' });
  });
/** the fence at the end of everything he made */
export const fenceModel = () =>
  build((b) => {
    for (let i = 0; i < 9; i++) {
      b.box(0.44, 2.3, 0.2, { x: i * 0.62, y: 1.15, color: '#d8c8ff', top: '#ffffff', r: 0.1, seg: 2 });
      b.sphere(0.24, { x: i * 0.62, y: 2.4, sz: 0.55, color: '#ffffff', seg: 12 });
    }
    for (const y of [0.7, 1.7]) b.box(5.6, 0.2, 0.14, { x: 2.5, y, z: -0.12, color: '#b8a4ec', r: 0.05 });
  });
const star = (r: number) => {
  const s = new THREE.Shape();
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * TAU + Math.PI / 2;
    const q = i % 2 ? r * 0.52 : r;
    if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    else s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  return new THREE.ExtrudeGeometry(s, { depth: r * 0.3, bevelEnabled: true, bevelSize: r * 0.18, bevelThickness: r * 0.18, bevelSegments: 3 }).translate(0, 0, -r * 0.15);
};

/** four toes and a pad */
const paw = (r: number) => {
  const one = (x: number, y: number, q: number) => new THREE.SphereGeometry(q * r, 12, 9).scale(1, 1, 0.5).translate(x * r, y * r, 0);
  return mergeGeometries([one(0, -0.3, 0.72), one(-0.78, 0.35, 0.32), one(-0.28, 0.8, 0.34), one(0.28, 0.8, 0.34), one(0.78, 0.35, 0.32)]);
};

/* ---------------- flowers that open when the light comes by ---------------- */

const PETAL = ['#ff7fb4', '#ffd166', '#b690ff', '#ffffff', '#6fd6f0'];
class Flowers {
  mesh: THREE.InstancedMesh[] = [];
  private at: { m: number; i: number; x: number; y: number; z: number; s: number; r: number; k: number; v: number }[] = [];
  private from = 0;
  constructor(l: Level) {
    const rnd = mulberry32(99);
    for (const p of l.plats) {
      if (p.kind !== 'land') continue;
      for (let i = 0; i < (p.x1 - p.x0) * 2.6; i++) this.at.push({ m: Math.floor(rnd() * 5), i: 0, x: p.x0 + 0.2 + rnd() * (p.x1 - p.x0 - 0.4), y: p.y, z: rnd() > 0.45 ? 0.95 + rnd() * 0.65 : -0.8 - rnd() * 1.5, s: 0.75 + rnd() * 0.7, r: rnd() * TAU, k: 0, v: 0 });
    }
    this.at.sort((a, b) => a.x - b.x);
    for (let m = 0; m < 5; m++) {
      const g = build((b) => {
        b.cyl(0.03, 0.04, 0.5, { y: 0.25, color: '#4fa060', seg: 5 });
        b.sphere(0.13, { x: 0.12, y: 0.2, sy: 0.35, rz: 0.5, color: '#6cc070', seg: 6 });
        for (let i = 0; i < 5; i++) b.sphere(0.125, { x: Math.cos((i / 5) * TAU) * 0.14, y: 0.54 + Math.sin((i / 5) * TAU) * 0.14, z: 0.03, sz: 0.5, color: PETAL[m], seg: 7 });
        b.sphere(0.085, { y: 0.54, z: 0.08, color: m === 1 ? '#ff9a4a' : '#ffe27a', seg: 7 });
      });
      const mine = this.at.filter((a) => a.m === m);
      const one = g.children[0] as THREE.Mesh;
      const inst = new THREE.InstancedMesh(one.geometry, SOFT, mine.length);
      inst.frustumCulled = false;
      mine.forEach((a, i) => {
        a.i = i;
        this.place(inst, a);
      });
      this.mesh.push(inst);
    }
  }
  private m4 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private place(inst: THREE.InstancedMesh, a: Flowers['at'][number]) {
    const s = Math.max(0.0001, a.s * (0.22 + 0.78 * a.k));
    inst.setMatrixAt(a.i, this.m4.compose(new THREE.Vector3(a.x, a.y, a.z), this.q.setFromEuler(this.e.set(0.1, Math.sin(a.r) * 0.5, Math.sin(a.r * 3) * 0.16)), new THREE.Vector3(s * (2 - Math.min(1.2, Math.max(0.8, a.k))), s, s)));
  }
  update(dt: number, x: number) {
    const dirty = new Set<number>();
    while (this.from < this.at.length && this.at[this.from].k > 0.999 && Math.abs(this.at[this.from].v) < 0.01) this.from++;
    for (let i = this.from; i < this.at.length && this.at[i].x < x; i++) {
      const a = this.at[i];
      if (a.k === 1 && !a.v) continue;
      // they spring open and sway back once
      a.v += ((1 - a.k) * 190 - a.v * 13) * Math.min(dt, 0.03);
      a.k += a.v * Math.min(dt, 0.03);
      if (Math.abs(1 - a.k) < 0.002 && Math.abs(a.v) < 0.05) {
        a.k = 1;
        a.v = 0;
      }
      this.place(this.mesh[a.m], a);
      dirty.add(a.m);
    }
    for (const m of dirty) this.mesh[m].instanceMatrix.needsUpdate = true;
  }
}

/* ---------------- all of it ---------------- */

export class World {
  group = new THREE.Group();
  plats: THREE.Group[] = [];
  mobs: THREE.Group[] = [];
  lamps: { g: THREE.Group; glow: THREE.Sprite; cone: THREE.Sprite; on: number }[] = [];
  stars: THREE.Group[] = [];
  bits: THREE.InstancedMesh;
  private bitGlow: THREE.InstancedMesh;
  private flowers: Flowers | null = null;
  private water: ReturnType<typeof sea> | null = null;
  private back = new THREE.Group();
  private sea: { o: THREE.Object3D; z: number; span: number; x: number; y: number }[] = [];
  private m4 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private one = new THREE.Vector3(1, 1, 1);
  /** without a theme it is his garden */
  constructor(private l: Level, private th: Theme | null = null) {
    const { group } = this;
    l.plats.forEach((p, i) => {
      const g = p.kind === 'land' ? (th ? th.plat(p, i) : island(p, i, Math.floor(i / 4))) : th ? th.cloud(p.x1 - p.x0, i) : cloudPad(p.x1 - p.x0);
      g.position.set(p.x0, p.y, 0);
      this.plats.push(g);
      group.add(g);
    });
    for (const m of l.mobs) {
      const g = m.kind === 'sheep' ? (th ? th.bounce() : sheepModel()) : th ? th.foe() : puffModel();
      g.position.set(m.x, m.y, 0);
      this.mobs.push(g);
      group.add(g);
    }
    for (const [i, p] of l.lamps.entries()) {
      const g = th ? th.lamp(i) : lampModel();
      const top = th?.lampAt ?? 4.5;
      g.position.set(p.x, p.y, -1.15);
      const glow = halo('#ffdf9a', top > 3 ? 7 : 5, [0, top, 0.6], 0);
      const cone = halo('#ffc27a', top > 3 ? 15 : 9, [0, top * 0.66, 0.2], 0);
      g.add(glow, cone);
      this.lamps.push({ g, glow, cone, on: 0 });
      group.add(g);
    }
    for (const [i, [x, y]] of l.stars.entries()) {
      const g = new THREE.Group();
      const m = th?.big ? th.big(i) : new THREE.Mesh(star(0.78), new THREE.MeshStandardMaterial({ color: '#ffc93c', emissive: '#ff9d1e', emissiveIntensity: 0.55, roughness: 0.22, metalness: 0.1 }));
      g.add(m, halo('#ffe48a', 5, [0, 0, -0.4], 0.75));
      g.position.set(x, y, 0);
      this.stars.push(g);
      group.add(g);
    }
    const mat = new THREE.MeshStandardMaterial({ color: '#ffe06a', emissive: '#ffb52e', emissiveIntensity: 0.75, roughness: 0.3 });
    this.bits = new THREE.InstancedMesh(th?.bit === 'paw' ? paw(0.3) : star(0.25), mat, l.bits.length);
    const disc = new THREE.PlaneGeometry(1.7, 1.7);
    const glowMat = new THREE.MeshBasicMaterial({ map: (halo('#ffffff', 1, [0, 0, 0]).material as THREE.SpriteMaterial).map, color: '#ffd873', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    this.bitGlow = new THREE.InstancedMesh(disc, glowMat, l.bits.length);
    this.bits.frustumCulled = this.bitGlow.frustumCulled = false;
    group.add(this.bits, this.bitGlow);
    if (!th) {
      this.flowers = new Flowers(l);
      group.add(...this.flowers.mesh);
    }
    const f: THREE.Object3D = th ? th.end() : fenceModel();
    f.position.set(l.end + 1.6, l.plats.at(-1)!.y, -1.2);
    group.add(f);
    if (th) this.rows(th);
    else this.far();
    group.add(this.back);
  }
  /** a sea of clouds, islands far away and the moon he hung there himself */
  private far() {
    const puff = (c: string, top: string, seed: number, s: number) =>
      plain((b) => {
        const rnd = mulberry32(seed);
        for (let i = 0; i < 12; i++) b.sphere((1.2 + rnd() * 1.1) * s, { x: (i - 5.5) * 1.15 * s, y: Math.sin((i / 11) * Math.PI) * 0.9 * s, z: (rnd() - 0.5) * 2 * s, sy: 0.7, color: c, top, seg: 14 });
      });
    const rows = [
      { z: 4, y: -11.6, n: 5, gap: 9, s: 1.5, c: ['#b49ae8', '#ffffff'] },
      { z: 1, y: -9.8, n: 5, gap: 10, s: 1.2, c: ['#a890e6', '#f6ecff'] },
      { z: -5, y: -7.5, n: 6, gap: 10, s: 1.15, c: ['#a58be4', '#fbe9ff'] },
      { z: -15, y: -5.5, n: 7, gap: 13, s: 1.6, c: ['#9a86e0', '#ffdff0'] },
      { z: -30, y: -4, n: 7, gap: 19, s: 2.3, c: ['#a98ae0', '#ffd0dc'] },
    ];
    rows.forEach((r, k) => {
      for (let i = 0; i < r.n; i++) {
        const o = puff(r.c[0], r.c[1], k * 10 + i, r.s);
        this.sea.push({ o, z: r.z, span: r.n * r.gap, x: i * r.gap, y: r.y + ((i * 7) % 5) * 0.25 });
        this.back.add(o);
      }
    });
    for (let i = 0; i < 6; i++) {
      const o = island({ x0: 0, x1: 7 + (i % 3) * 3, y: 0, kind: 'land' }, 60 + i, i);
      this.sea.push({ o, z: -17 - (i % 3) * 6, span: 6 * 17, x: i * 17, y: 1.5 + ((i * 5) % 4) * 2.2 });
      this.back.add(o);
    }
    // what hangs on strings: he made it himself, after all
    for (let i = 0; i < 7; i++) {
      const o = new THREE.Group();
      const s = new THREE.Mesh(star(i % 3 ? 0.5 : 0.8), new THREE.MeshStandardMaterial({ color: '#ffe9a8', emissive: '#ffcf6a', emissiveIntensity: 0.6 }));
      const line = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 30), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5 }));
      line.position.y = 15.5;
      o.add(s, line);
      this.sea.push({ o, z: -8 - (i % 3) * 4, span: 7 * 8.5, x: i * 8.5, y: 8 + ((i * 3) % 5) * 0.9 });
      this.back.add(o);
    }
    this.back.traverse((o) => ((o as THREE.Mesh).castShadow = false));
    for (const s of this.sea) if (s.z < -16.5) s.o.traverse((o) => ((o as THREE.Mesh).material as THREE.Material)?.customProgramCacheKey().startsWith('run') && ((o as THREE.Mesh).material = FAR));
  }
  private rows(th: Theme) {
    for (const r of th.rows)
      for (let i = 0; i < r.n; i++) {
        const o = r.make(i);
        o.traverse((q) => ((q as THREE.Mesh).castShadow = false));
        this.sea.push({ o, z: r.z, span: r.n * r.gap, x: i * r.gap, y: r.y });
        this.back.add(o);
      }
    if (!th.water) return;
    this.water = sea(130, 76, { ...th.water, calm: 1.6 });
    this.water.mesh.position.set(0, th.water.y, -22);
    this.back.add(this.water.mesh);
  }
  update(dt: number, t: number, x: number, y: number, got: Uint8Array) {
    light.t.value = t;
    const go = this.th ? (this.th.follow ?? 0) : 0.85;
    const drift = this.th ? 0 : 0.25;
    if (this.water) {
      this.water.tick(t);
      this.water.mesh.position.x = x;
      this.water.mesh.position.y = this.th!.water!.y + y * go;
    }
    for (const s of this.sea) {
      // things far away pass by more slowly
      const slow = clamp(-s.z / 46, 0, 0.65);
      const at = s.x + x * slow + t * drift;
      let p = (at - x + s.span / 2) % s.span;
      if (p < 0) p += s.span;
      s.o.position.set(x + p - s.span / 2, y * go + s.y + Math.sin(t * 0.5 + s.x) * drift, s.z);
    }
    const { l } = this;
    for (let i = 0; i < l.bits.length; i++) {
      const [bx, by] = l.bits[i];
      const near = Math.abs(bx - x) < 18;
      if (!near && this.hid[i] === 1) continue;
      this.hid[i] = near ? 0 : 1;
      const s = near && !got[i] ? 1 : 0.0001;
      const yy = by + Math.sin(t * 2.6 + bx * 0.8) * 0.1;
      this.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.sin(t * 2 + bx * 0.5) * 0.8);
      this.bits.setMatrixAt(i, this.m4.compose(new THREE.Vector3(bx, yy, 0), this.q, this.one.setScalar(s)));
      this.bitGlow.setMatrixAt(i, this.m4.compose(new THREE.Vector3(bx, yy, -0.2), this.q.identity(), this.one.setScalar(s * (0.9 + Math.sin(t * 4 + bx) * 0.12))));
    }
    this.bits.instanceMatrix.needsUpdate = this.bitGlow.instanceMatrix.needsUpdate = true;
    this.stars.forEach((g, i) => {
      g.rotation.y = Math.sin(t * 1.4 + i) * 0.5;
      g.position.y = l.stars[i][1] + Math.sin(t * 2 + i) * 0.18;
    });
    this.lamps.forEach((p) => {
      p.on = damp(p.on, p.g.userData.lit ? 1 : 0, 5, dt);
      (p.glow.material as THREE.SpriteMaterial).opacity = p.on * (0.95 + Math.sin(t * 7) * 0.04);
      (p.cone.material as THREE.SpriteMaterial).opacity = p.on * 0.34;
    });
    this.flowers?.update(dt, Math.max(light.front.value, x + light.r.value * 0.6));
    // what is not in the picture does not have to be drawn
    l.plats.forEach((p, i) => (this.plats[i].visible = p.x1 > x - 9 && p.x0 < x + 16));
    l.mobs.forEach((m, i) => this.mobs[i].userData.gone || (this.mobs[i].visible = Math.abs(m.x - x) < 16));
  }
  private hid: Record<number, number> = {};
}
