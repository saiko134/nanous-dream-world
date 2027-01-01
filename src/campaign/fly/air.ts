/** What the flights share: the plane, the pilot, his lights, and the clouds he passes. */
import * as THREE from 'three';
import { haptic, sfx } from '../../core/feedback';
import { clamp, damp, mulberry32 } from '../../core/util';
import type { Who } from '../actors';
import { bot } from '../bot';
import type { Play } from '../director';
import { halo, star3, TAU, type B } from '../kit';
import { plain } from '../run/parts';
import { thing } from '../sets';

/** the Flying Herring: driftwood, a tail and a great deal of confidence */
export function haring(who: Who, p: Play) {
  const g = new THREE.Group();
  const body = thing((b) => {
    b.sphere(0.62, { y: 0, sy: 1.75, sz: 0.62, color: '#6f9cc0', top: '#9cc4de', finish: 'satin' });
    b.sphere(0.5, { y: 0.06, sy: 1.7, sz: 0.5, z: 0.16, color: '#dbe9f2', finish: 'satin' });
    for (let i = 0; i < 4; i++) b.torus(0.52 - i * 0.05, 0.035, { y: -0.3 - i * 0.18, rx: Math.PI / 2, sz: 0.6, color: '#4f7ca4' });
    for (const s of [1, -1]) {
      b.box(1.5, 0.36, 0.09, { x: 1.05 * s, y: 0.1, z: -0.06, rz: -0.14 * s, color: '#b98a58', top: '#d9ae78', r: 0.06 });
      b.box(1.3, 0.12, 0.1, { x: 1.0 * s, y: 0.02, z: -0.01, rz: -0.14 * s, color: '#8f6338', r: 0.03 });
      b.cone(0.36, 0.62, { x: 0.26 * s, y: -1.28, rz: 2.6 * s, sz: 0.25, color: '#5f8cb2' });
      b.sphere(0.11, { x: 0.27 * s, y: 0.72, z: 0.25, color: '#ffffff', finish: 'gloss' });
      b.sphere(0.06, { x: 0.29 * s, y: 0.74, z: 0.34, color: '#22203a', finish: 'gloss' });
    }
    b.cyl(0.13, 0.17, 0.2, { y: 1.14, color: '#e0b04c', finish: 'metal' });
    b.sphere(0.12, { y: 1.26, color: '#fff4c4', finish: 'glow' });
  });
  const prop = thing((b) => b.box(1.2, 0.12, 0.05, { color: '#8f6338', r: 0.04 }), [0, 1.16, 0.06]);
  const cat = p.d.cast(who, [0, 0, 0], 0.15);
  p.d.scene.remove(cat.root);
  cat.pose('sit', 0);
  cat.root.scale.multiplyScalar(who === 'klein' ? 1.05 : 0.56);
  cat.root.position.set(0, -0.42, 0.16);
  const glow = halo('#ffe6a0', 1.5, [0, 1.3, 0.3], 0.8);
  g.add(body, prop, cat.root, glow);
  p.d.scene.add(g);
  return { g, prop, cat, glow };
}
/** drag anywhere: it follows your finger, but keeps the distance you started with */
export class Pilot {
  want = new THREE.Vector2(0, -3.2);
  pos = new THREE.Vector2(0, -3.2);
  /** tumbling: no steering for a moment */
  dizzy = 0;
  /** somebody else moves the plane now */
  out = false;
  private from: { x: number; y: number; wx: number; wy: number } | null = null;
  constructor(
    private p: Play,
    private g: THREE.Object3D,
    private o: { x: number; y: [number, number]; follow?: number },
  ) {
    p.on({
      down: (x, y) => (this.from = { x, y, wx: this.want.x, wy: this.want.y }),
      move: (x, y) => {
        if (!this.from) return;
        const u = (this.worldW / p.d.size.w) * 1.25;
        this.want.set(clamp(this.from.wx + (x - this.from.x) * u, -o.x, o.x), clamp(this.from.wy - (y - this.from.y) * u, ...o.y));
      },
      up: () => (this.from = null),
    });
    p.tick((dt, t) => this.step(dt, t));
  }
  /** a test that flies to a place by itself */
  auto(f: () => [number, number]) {
    bot(() => {
      const [x, y] = f();
      this.want.set(clamp(x, -this.o.x, this.o.x), clamp(y, ...this.o.y));
      return { do: 'wait' };
    });
  }
  get worldW() {
    return this.p.d.halfWidth * 2;
  }
  hit() {
    if (this.dizzy > 0) return false;
    this.dizzy = 1.1;
    sfx('warsOuch', { gain: 0.5 });
    haptic('medium');
    this.p.d.bump(0.25);
    return true;
  }
  private step(dt: number, t: number) {
    const k = this.o.follow ?? 9;
    const x = this.pos.x;
    this.pos.x = damp(this.pos.x, clamp(this.want.x, -this.o.x, this.o.x), k, dt);
    this.pos.y = damp(this.pos.y, this.want.y, k, dt);
    this.dizzy = Math.max(0, this.dizzy - dt);
    if (this.out) return;
    this.g.position.set(this.pos.x, this.pos.y + Math.sin(t * 2.2) * 0.08, 0);
    this.g.rotation.z = clamp((x - this.pos.x) * 3.2, -0.5, 0.5) + (this.dizzy > 0 ? Math.sin(this.dizzy * 14) * 0.4 * this.dizzy : 0);
    this.g.rotation.y = clamp((this.pos.x - x) * 5, -0.6, 0.6);
  }
}
export const FRONT = { at: [0, 0, 0] as [number, number, number], w: 6.8, h: 12, pitch: 0 };

export interface Bolt {
  m: THREE.Sprite;
  x: number;
  y: number;
  vx: number;
  on: boolean;
}
/** little lights that fly up; the more stars he catches, the wider he shines */
export function bolts(p: Play) {
  const list: Bolt[] = [];
  const one = (x: number, y: number, vx: number) => {
    let b = list.find((q) => !q.on);
    if (!b) {
      b = { m: halo('#ffe28a', 0.95, [0, 0, 0.2], 1), x, y, vx, on: true };
      p.d.scene.add(b.m);
      list.push(b);
    }
    Object.assign(b, { x, y, vx, on: true });
    b.m.scale.set(0.62, 1.2, 1);
    (b.m.material as THREE.SpriteMaterial).rotation = -vx * 0.07;
    b.m.visible = true;
  };
  return {
    list,
    fire(x: number, y: number, power: number) {
      if (power < 2) one(x, y, 0);
      else if (power < 3) for (const s of [-0.26, 0.26]) one(x + s, y, 0);
      else for (const s of power < 4 ? [-1, 0, 1] : [-2, -1, 0, 1, 2]) one(x + s * 0.24, y - Math.abs(s) * 0.12, s * 2);
    },
    step(dt: number) {
      for (const b of list) {
        if (!b.on) continue;
        b.y += dt * 14;
        b.x += dt * b.vx;
        if (b.y > 7.4) b.on = false;
        b.m.visible = b.on;
        b.m.position.set(b.x, b.y, 0.2);
      }
    },
    clear: () => list.forEach((b) => p.d.scene.remove(b.m)),
  };
}

/** clouds that come past, near and far; on strings, because papa made them up */
export function passing(p: Play, o: { strings?: boolean; tint: [string, string][]; speed?: number }) {
  const all: { g: THREE.Object3D; y: number; x: number; z: number }[] = [];
  const g = new THREE.Group();
  const rnd = mulberry32(77);
  const N = 9;
  for (let i = 0; i < N; i++) {
    const near = i === 4;
    const z = near ? 3.4 : [-9, -15, -22][i % 3];
    const s = near ? 0.8 : 0.8 + -z * 0.05;
    const [c, top] = o.tint[i % o.tint.length];
    const cloud = plain((b) => {
      // flat below and heaped up in the middle, as a child draws one
      for (const [x, y, r] of [[0, 0.45, 1.05], [-0.95, 0.2, 0.74], [1, 0.16, 0.7], [-0.45, 0.95, 0.62], [0.55, 0.9, 0.66], [-1.65, 0, 0.44], [1.65, 0, 0.42]]) b.sphere(r * s, { x: x * s, y: y * s, sz: 0.5, sy: 0.9, color: c, top, seg: 18 });
      b.box(3.5 * s, 0.5 * s, 0.7 * s, { y: -0.16 * s, color: c, top, r: 0.24 * s, seg: 3 });
      if (o.strings && !near) for (const x of [-0.9, 0.9]) b.cyl(0.018, 0.018, 9, { x: x * s, y: 5 * s, color: '#fff6e0', seg: 4 });
    });
    const wide = 3.4 - z * 0.34;
    const x = near ? 4.1 : (rnd() * 2 - 1) * wide;
    all.push({ g: cloud, x, y: (i / N) * 2 - 1, z });
    g.add(cloud);
  }
  p.d.scene.add(g);
  const off = p.tick((dt, t) => {
    for (const c of all) {
      const high = 9 - c.z * 0.62;
      c.y -= (dt * (o.speed ?? 1) * (c.z > 0 ? 3.6 : 1.9)) / high;
      if (c.y < -1) {
        c.y += 2;
        if (c.z < 0) c.x = (rnd() * 2 - 1) * (3.4 - c.z * 0.34);
      }
      c.g.position.set(c.x + Math.sin(t * 0.4 + c.x) * 0.2, c.y * high, c.z);
    }
  });
  return () => {
    off();
    p.d.scene.remove(g);
  };
}
/** something good that falls down slowly */
export const starShape = (s = 0.36) => new THREE.ExtrudeGeometry(star3(s), { depth: 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });

/* ---------------- who you meet up there ---------------- */

export function monster(i: number) {
  const c = ['#8f9ad0', '#a98fd0', '#7fb0c8'][i % 3];
  return thing((b) => {
    for (const [x, y, r] of [[0, 0, 0.52], [-0.4, -0.12, 0.36], [0.4, -0.1, 0.38], [-0.2, 0.3, 0.34], [0.24, 0.3, 0.32]] as const) b.sphere(r, { x, y, sz: 0.8, color: c, top: '#dfe4fa', finish: 'fabric', seg: 16 });
    for (const s of [1, -1]) {
      b.sphere(0.16, { x: 0.19 * s, y: 0.08, z: 0.4, color: '#ffffff', finish: 'gloss', seg: 14 });
      b.sphere(0.075, { x: 0.17 * s, y: 0.05, z: 0.53, color: '#2a2048', finish: 'gloss', seg: 10 });
      b.capsule(0.035, 0.2, { x: 0.2 * s, y: 0.29, z: 0.44, rz: Math.PI / 2 + 0.45 * s, color: '#4a3f78' });
    }
    b.sphere(0.13, { y: -0.2, z: 0.44, sy: 0.7, sz: 0.4, color: '#4a3f78', seg: 12 });
    b.cone(0.05, 0.1, { x: 0.05, y: -0.17, z: 0.5, rx: Math.PI, color: '#ffffff', seg: 6 });
  });
}
export function teapot() {
  const body = thing((b: B) => {
    b.sphere(2.1, { sy: 0.86, color: '#c3cde4', top: '#f6f9ff', finish: 'gloss', seg: 36 });
    b.torus(1.98, 0.07, { y: 0.62, sz: 1, rx: Math.PI / 2, color: '#e5b45a', finish: 'gloss' });
    b.cyl(1.35, 1.6, 0.4, { y: -1.72, color: '#8d9bc0', finish: 'satin', seg: 32 });
    for (const s of [1, -1]) {
      b.sphere(0.46, { x: 0.72 * s, y: 0.1, z: 1.72, sz: 0.6, color: '#ffffff', finish: 'glow' });
      b.sphere(0.2, { x: 0.66 * s, y: 0.02, z: 2.02, sz: 0.6, color: '#40203a', finish: 'gloss' });
      b.capsule(0.1, 0.72, { x: 0.74 * s, y: 0.66, z: 1.62, rz: Math.PI / 2 + 0.4 * s, color: '#4a3a5c' });
    }
    b.torus(0.5, 0.1, { y: -0.95, z: 1.62, arc: Math.PI, color: '#4a3a5c' });
    b.tube([new THREE.Vector3(1.7, -0.5, 0.3), new THREE.Vector3(2.5, -0.5, 0.4), new THREE.Vector3(2.7, -1.5, 0.5)], 0.36, { color: '#aebadb', finish: 'gloss' });
    b.torus(1.0, 0.16, { x: -1.9, y: 0.2, arc: Math.PI * 1.2, rz: 1.3, color: '#4a3a5c' });
    for (let i = 0; i < 9; i++) b.sphere(0.09, { x: Math.cos((i / 9) * TAU) * 1.95, y: -0.9, z: Math.sin((i / 9) * TAU) * 1.95 * 0.9, color: '#d6a04a', finish: 'metal' });
  });
  const lid = thing((b) => {
    b.sphere(1.05, { sy: 0.42, color: '#c3cde4', top: '#ffffff', finish: 'gloss', seg: 30 });
    b.sphere(0.24, { y: 0.52, color: '#d8455f', finish: 'gloss' });
  }, [0, 1.66, 0.3]);
  const core = halo('#ff9a4a', 3, [0, 1.75, 1.2], 0);
  const g = new THREE.Group();
  g.add(body, lid, core);
  return { g, lid, core };
}
/** a column of steam, soft on both sides */
export function column() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 4;
  const g = c.getContext('2d')!;
  const q = g.createLinearGradient(0, 0, 64, 0);
  q.addColorStop(0, 'rgba(255,255,255,0)');
  q.addColorStop(0.3, 'rgba(255,255,255,1)');
  q.addColorStop(0.7, 'rgba(255,255,255,1)');
  q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, 64, 4);
  return new THREE.CanvasTexture(c);
}
