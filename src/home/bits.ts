/** Small things that fly about in the house: crumbs, drops, sparkling confetti and soap bubbles. One draw call each. */
import * as THREE from 'three';
import { SoftMaterial } from '../three/softMaterial';

import { sfx } from '../core/feedback';

interface Bit {
  p: THREE.Vector3;
  v: THREE.Vector3;
  size: number;
  life: number;
  max: number;
  g: number;
  /** longer than wide (falling water) */
  long: number;
  floor: number;
  spin: number;
}

const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const S = new THREE.Vector3();
const C = new THREE.Color();
const HIDE = new THREE.Matrix4().makeScale(0, 0, 0);

export class Bits {
  readonly mesh: THREE.InstancedMesh;
  private list: (Bit | null)[];
  private next = 0;
  private alive = 0;

  constructor(private max = 150) {
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new SoftMaterial({ rough: 0.4, rim: 0.2 }), max);
    this.mesh.frustumCulled = false;
    this.list = new Array(max).fill(null);
    for (let i = 0; i < max; i++) {
      this.mesh.setMatrixAt(i, HIDE);
      this.mesh.setColorAt(i, C.set('#ffffff'));
    }
  }

  add(at: THREE.Vector3, v: THREE.Vector3, color: string, o: Partial<Pick<Bit, 'size' | 'max' | 'g' | 'long' | 'floor'>> = {}) {
    const i = this.next;
    this.next = (this.next + 1) % this.max;
    if (!this.list[i]) this.alive++;
    this.list[i] = { p: at.clone(), v: v.clone(), size: o.size ?? 0.04, life: 0, max: o.max ?? 0.8, g: o.g ?? 7, long: o.long ?? 1, floor: o.floor ?? 0.02, spin: Math.random() * 6 };
    this.mesh.setColorAt(i, C.set(color));
    this.mesh.instanceColor!.needsUpdate = true;
  }

  /** n at once, out of one point */
  burst(at: THREE.Vector3, n: number, colors: string[], o: { speed?: number; up?: number } & Parameters<Bits['add']>[3] = {}) {
    const { speed = 1.6, up = 1.6, ...rest } = o;
    const v = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random() * 0.65);
      v.set(Math.cos(a) * s, up * (0.4 + Math.random() * 0.8), Math.sin(a) * s * 0.7);
      this.add(at, v, colors[i % colors.length], { ...rest, size: (rest.size ?? 0.04) * (0.6 + Math.random() * 0.7) });
    }
  }

  update(dt: number) {
    if (!this.alive) return;
    for (let i = 0; i < this.max; i++) {
      const b = this.list[i];
      if (!b) continue;
      b.life += dt;
      if (b.life >= b.max) {
        this.list[i] = null;
        this.alive--;
        this.mesh.setMatrixAt(i, HIDE);
        continue;
      }
      b.v.y -= b.g * dt;
      b.p.addScaledVector(b.v, dt);
      if (b.p.y < b.floor && b.v.y < 0) {
        b.p.y = b.floor;
        b.v.set(b.v.x * 0.5, -b.v.y * 0.3, b.v.z * 0.5);
        if (b.long > 1) b.life = b.max;
      }
      const u = b.life / b.max;
      const s = b.size * (u > 0.6 ? (1 - u) / 0.4 : 1);
      Q.setFromEuler(E.set(b.long > 1 ? 0 : b.life * b.spin, 0, b.long > 1 ? Math.atan2(b.v.x, -b.v.y) : b.life * b.spin));
      this.mesh.setMatrixAt(i, M.compose(b.p, Q, S.set(s, s * b.long, s)));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
  }
}

let bubbleTex: THREE.Texture | null = null;
function bubbleTexture() {
  if (bubbleTex) return bubbleTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const rim = g.createRadialGradient(64, 64, 34, 64, 64, 60);
  rim.addColorStop(0, 'rgba(255,255,255,0.05)');
  rim.addColorStop(0.62, 'rgba(190,225,255,0.22)');
  rim.addColorStop(0.86, 'rgba(255,190,230,0.62)');
  rim.addColorStop(0.95, 'rgba(255,255,255,0.95)');
  rim.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rim;
  g.beginPath();
  g.arc(64, 64, 61, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.beginPath();
  g.ellipse(43, 40, 13, 7, -0.7, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.6)';
  g.beginPath();
  g.ellipse(86, 90, 6, 4, -0.7, 0, Math.PI * 2);
  g.fill();
  bubbleTex = new THREE.CanvasTexture(c);
  bubbleTex.colorSpace = THREE.SRGBColorSpace;
  return bubbleTex;
}

export interface Bubble {
  p: THREE.Vector3;
  size: number;
  t: number;
  life: number;
  ph: number;
  rise: number;
}

/** They float up, wobble, and can be popped with a finger. */
export class Bubbles {
  readonly mesh: THREE.InstancedMesh;
  private list: Bubble[] = [];

  constructor(
    private bits: Bits,
    private max = 26,
  ) {
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: bubbleTexture(), transparent: true, depthWrite: false }), max);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
    this.mesh.count = 0;
  }

  add(at: THREE.Vector3, size = 0.08 + Math.random() * 0.13) {
    if (this.list.length >= this.max) this.list.shift();
    this.list.push({ p: at.clone(), size, t: 0, life: 2.4 + Math.random() * 2.6, ph: Math.random() * 6, rise: 0.45 + Math.random() * 0.5 });
  }

  /** one to play with: it hangs in the air for a long time */
  blow(at: THREE.Vector3, size: number) {
    if (this.list.length >= this.max) this.list.shift();
    this.list.push({ p: at.clone(), size, t: 0, life: 6 + Math.random() * 3, ph: Math.random() * 6, rise: 0.1 + Math.random() * 0.2 });
  }
  /** the best one to go after */
  best(score: (p: THREE.Vector3, size: number) => number): Bubble | null {
    let b: Bubble | null = null;
    let s = Infinity;
    for (const o of this.list) {
      const v = o.t < 0.35 ? Infinity : score(o.p, o.size);
      if (v < s) [b, s] = [o, v];
    }
    return b;
  }
  /** he got it */
  take(b: Bubble) {
    if (!this.list.includes(b)) return false;
    this.list = this.list.filter((o) => o !== b);
    this.pop(b);
    return true;
  }

  /** the finger at a world point (on the bubbles' depth): pops what it touches */
  poke(x: number, y: number, reach = 0.12): number {
    let n = 0;
    this.list = this.list.filter((b) => {
      if (Math.hypot(b.p.x - x, b.p.y - y) > b.size + reach) return true;
      this.pop(b);
      n++;
      return false;
    });
    return n;
  }

  private pop(b: Bubble) {
    this.bits.burst(b.p, 5, ['#ffffff', '#bfe6ff', '#ffd0e6'], { size: 0.022, max: 0.35, speed: 1.1, up: 0.8, g: 3, floor: -9 });
    sfx('homeBubble', { pitch: 1.35 - b.size * 2.2, minGap: 25 });
  }

  get count() {
    return this.list.length;
  }

  update(dt: number) {
    if (!this.list.length && !this.mesh.count) return;
    this.list = this.list.filter((b) => {
      b.t += dt;
      if (b.t < b.life) return true;
      this.pop(b);
      return false;
    });
    this.list.forEach((b, i) => {
      b.p.y += b.rise * dt;
      b.p.x += Math.sin(b.t * 2.1 + b.ph) * dt * 0.22;
      const s = b.size * Math.min(1, b.t * 5);
      const w = Math.sin(b.t * 5 + b.ph) * 0.05;
      this.mesh.setMatrixAt(i, M.compose(b.p, Q.identity(), S.set(s * (1 + w), s * (1 - w), 1)));
    });
    this.mesh.count = this.list.length;
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  clear() {
    this.list = [];
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
  }
}
