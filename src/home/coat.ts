/**
 * What is on Duddley's coat: dirt, foam and water. A set of points spread over
 * his head and body; everything you do rubs the points under your finger. That
 * makes washing exact (every spot counts) and very cheap to draw.
 */
import * as THREE from 'three';
import { SoftMaterial } from '../three/softMaterial';
import type { Cat } from '../cat/CatRig';
import { clamp, damp, mulberry32 } from '../core/util';

interface Point {
  on: 'head' | 'body';
  at: THREE.Vector3;
  out: THREE.Vector3;
  dirt: number;
  foam: number;
  wet: number;
  /** what is shown now (follows the real value softly) */
  show: number;
  dirtShow: number;
  size: number;
  /** below the edge of the tub: goes along with the rest */
  low: boolean;
  /** on his legs: only there when he sits */
  leg: boolean;
  /** drawn as it is now */
  done: boolean;
  /** on the screen, in pixels */
  sx: number;
  sy: number;
}

const PUFFS = 4;
/** one splash of mud: a blob with smaller ones around it */
const SPLATS = 5;
const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const S = new THREE.Vector3();
const V = new THREE.Vector3();
const UP = new THREE.Vector3(0, 0, 1);
const C = new THREE.Color();
const DRY = { rough: 0.78, sheen: 0.7 };

const torsoRadius = (y: number) => {
  const p: [number, number][] = [
    [0, 0.42],
    [0.12, 0.6],
    [0.3, 0.66],
    [0.5, 0.62],
    [0.72, 0.53],
    [0.9, 0.41],
    [1.02, 0.3],
  ];
  for (let i = 1; i < p.length; i++) if (y <= p[i][0]) return p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * (y - p[i - 1][0])) / (p[i][0] - p[i - 1][0]);
  return 0.3;
};

export type Wipe = 'soap' | 'rinse' | 'towel';

export class Coat {
  readonly points: Point[] = [];
  private foam: Record<'head' | 'body', THREE.InstancedMesh>;
  private dirt: Record<'head' | 'body', THREE.InstancedMesh>;
  private offsets: { d: THREE.Vector3; r: number }[] = [];
  private splats: { d: THREE.Vector3; w: number; h: number }[] = [];
  private wetShow = 0;
  private sits = 1;
  private busy = true;

  constructor(private cat: Cat) {
    const rand = mulberry32(12);
    const add = (on: Point['on'], at: THREE.Vector3, out: THREE.Vector3, size = 1) =>
      this.points.push({
        on,
        at,
        out: out.normalize(),
        dirt: 0,
        foam: 0,
        wet: 0,
        show: 0,
        dirtShow: 0,
        size,
        low: on === 'body' && at.y < 0.35,
        leg: on === 'body' && (at.y < 0.35 || Math.abs(at.x) < 0.3),
        done: false,
        sx: 0,
        sy: 0,
      });
    // the head: all around the face, never over the eyes, the nose or the mouth
    for (const [el, n, from, to] of [
      [82, 1, 0, 0],
      [58, 4, -66, 66],
      [36, 5, -84, 84],
      [10, 4, -92, 92],
      [-14, 4, -88, 88],
    ] as const) {
      for (let i = 0; i < n; i++) {
        const az = THREE.MathUtils.degToRad(n === 1 ? 0 : from + ((to - from) * i) / (n - 1));
        const e = THREE.MathUtils.degToRad(el);
        const d = new THREE.Vector3(Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e));
        const p = new THREE.Vector3(d.x * 0.68, 0.42 + d.y * 0.6, 0.02 + d.z * 0.62);
        const free = [-0.27, 0.27].every((x) => p.distanceTo(V.set(x, 0.47, 0.55)) > 0.3) && p.distanceTo(V.set(0, 0.22, 0.6)) > 0.32;
        if (free) add('head', p, d.clone());
      }
    }
    // a tuft of foam on each ear, and one that crowns it all
    for (const s of [-1, 1]) add('head', new THREE.Vector3(0.47 * s, 1.16, 0.02), new THREE.Vector3(s * 0.4, 1, 0.3), 0.8);
    add('head', new THREE.Vector3(0, 1.1, 0.1), new THREE.Vector3(0, 1, 0.2), 1.25);
    for (const [y, n, spread] of [
      [0.92, 3, 62],
      [0.7, 5, 88],
      [0.46, 6, 92],
      [0.24, 5, 86],
    ] as const) {
      for (let i = 0; i < n; i++) {
        const az = THREE.MathUtils.degToRad(-spread + (2 * spread * i) / (n - 1));
        const r = torsoRadius(y);
        const front = Math.abs(az) < 0.5 ? 0.13 : 0;
        const d = new THREE.Vector3(Math.sin(az), 0.12, Math.cos(az) * 0.88);
        add('body', new THREE.Vector3(Math.sin(az) * r, y, Math.cos(az) * r * 0.88 + front), d, 0.95 + rand() * 0.2);
      }
    }
    for (let i = 0; i < this.points.length * PUFFS; i++) {
      const a = rand() * Math.PI * 2;
      const k = i % PUFFS === 0 ? 0 : 0.1 + rand() * 0.07;
      this.offsets.push({ d: new THREE.Vector3(Math.cos(a) * k, Math.sin(a) * k, (rand() - 0.3) * 0.05), r: (i % PUFFS === 0 ? 0.15 : 0.085) + rand() * 0.05 });
    }
    for (let i = 0; i < this.points.length * SPLATS; i++) {
      const j = i % SPLATS;
      const a = rand() * Math.PI * 2;
      const k = j ? 0.055 + rand() * 0.075 : 0;
      const r = j ? 0.022 + rand() * 0.034 : 0.062 + rand() * 0.022;
      this.splats.push({ d: new THREE.Vector3(Math.cos(a) * k, Math.sin(a) * k * 1.1, 0), w: r * (0.8 + rand() * 0.4), h: r * (0.85 + rand() * 0.5) });
    }
    const puff = new THREE.SphereGeometry(1, 11, 8);
    const spot = new THREE.SphereGeometry(1, 9, 6);
    const white = new SoftMaterial({ color: '#ffffff', rough: 0.6, rim: 0.25, emissive: new THREE.Color('#8f9bc8'), emissiveIntensity: 0.16 });
    const brown = new SoftMaterial({ color: '#ffffff', rough: 0.95, rim: 0 });
    const make = (on: 'head' | 'body', geo: THREE.BufferGeometry, mat: THREE.Material, k: number, bodyPart = cat.body) => {
      const m = new THREE.InstancedMesh(geo, mat, this.of(on).length * k);
      m.frustumCulled = false;
      m.visible = false;
      (on === 'head' ? cat.headInner : bodyPart).add(m);
      return m;
    };
    this.foam = { head: make('head', puff, white, PUFFS), body: make('body', puff, white, PUFFS) };
    this.dirt = { head: make('head', spot, brown, SPLATS), body: make('body', spot, brown, SPLATS, cat.torsoScaled) };
    // mud goes where his body goes (points were measured on a sitting cat)
    this.dirt.body.scale.z = 1 / 0.88;
    const mud = ['#75604f', '#6a5545', '#816b58', '#6f5a49', '#7b6655'];
    const tints = ['#ffffff', '#fdf6ff', '#eef8ff', '#ffffff'];
    for (const on of ['head', 'body'] as const) {
      for (let i = 0; i < this.foam[on].count; i++) this.foam[on].setColorAt(i, C.set(tints[i % 4]));
      for (let i = 0; i < this.dirt[on].count; i++) this.dirt[on].setColorAt(i, C.set(mud[(i * 3) % 5]));
    }
  }

  private lists: Record<string, { p: Point; index: number }[]> = {};
  private of(on: 'head' | 'body') {
    return (this.lists[on] ??= this.points.map((p, index) => ({ p, index })).filter((x) => x.p.on === on));
  }

  /** how dirty he looks: 0 (spotless) – 1 (what has he been up to?) */
  setDirt(v: number) {
    const rand = mulberry32(77);
    for (const p of this.points) {
      // most of it at the bottom: that is where the puddles are
      const chance = rand() * (p.on === 'head' ? 1.5 : 0.55 + p.at.y * 0.75);
      const how = 0.6 + rand() * 0.4;
      p.dirt = chance < v * 0.8 && p.size < 1.2 ? how : 0;
    }
    this.busy = true;
  }

  get dirty() {
    return this.points.some((p) => p.dirt > 0.08);
  }
  /** over everything you can reach */
  mean(k: 'foam' | 'wet') {
    let sum = 0;
    let n = 0;
    for (const p of this.points)
      if (!p.low) {
        sum += p[k];
        n++;
      }
    return sum / n;
  }

  /** where the points are on the screen now */
  project(camera: THREE.Camera, w: number, h: number) {
    for (const p of this.points) {
      V.copy(p.at);
      (p.on === 'head' ? this.cat.headInner : this.cat.body).localToWorld(V).project(camera);
      p.sx = ((V.x + 1) / 2) * w;
      p.sy = ((1 - V.y) / 2) * h;
    }
  }

  /** Works on every point near (x, y); returns how much really changed. */
  wipe(kind: Wipe, x: number, y: number, radius: number, amount: number): number {
    let done = 0;
    for (const p of this.points) {
      let near: number;
      if (kind === 'rinse') {
        // water falls: everything below the shower gets wet
        const dx = Math.abs(p.sx - x);
        if (p.sy < y - radius * 0.3 || dx > radius) continue;
        near = 1 - (dx / radius) * 0.5;
      } else {
        const d = Math.hypot(p.sx - x, p.sy - y);
        if (d > radius) continue;
        near = 1 - (d / radius) * 0.55;
      }
      const by = near * amount;
      if (kind === 'soap') {
        const f = Math.min(1, p.foam + by);
        done += f - p.foam;
        p.foam = f;
        p.dirt = Math.max(0, p.dirt - by * 0.9);
        p.wet = Math.min(1, p.wet + by * 0.5);
      } else if (kind === 'rinse') {
        const f = Math.max(0, p.foam - by);
        done += p.foam - f;
        p.foam = f;
        p.dirt = Math.max(0, p.dirt - by);
        p.wet = Math.min(1, p.wet + by * 1.5);
      } else {
        const v = Math.max(0, p.wet - by);
        done += p.wet - v;
        p.wet = v;
        p.foam = Math.max(0, p.foam - by);
      }
    }
    if (done) this.busy = true;
    return done;
  }

  /** the last bits: nobody has to hunt for one forgotten spot */
  finish(kind: Wipe) {
    for (const p of this.points) {
      if (kind === 'soap') {
        p.foam = 1;
        p.dirt = 0;
        p.wet = Math.max(p.wet, 0.6);
      } else if (kind === 'rinse') {
        p.foam = 0;
        p.dirt = 0;
        p.wet = 1;
      } else p.foam = p.wet = p.dirt = 0;
    }
    this.busy = true;
  }

  clear() {
    for (const p of this.points) p.foam = p.wet = 0;
    this.busy = true;
  }

  update(dt: number) {
    const wet = this.mean('wet');
    if (Math.abs(wet - this.wetShow) > 0.002) {
      this.wetShow = damp(this.wetShow, wet, 5, dt);
      const fur = this.cat.furMaterial;
      fur.roughness = DRY.rough - this.wetShow * 0.46;
      fur.sheen = DRY.sheen * (1 - this.wetShow * 0.8);
    }
    const sits = this.cat.currentPose === 'sit' ? 1 : 0;
    const turned = Math.abs(sits - this.sits) > 0.01;
    if (turned) {
      this.sits = damp(this.sits, sits, sits ? 7 : 16, dt);
      this.busy = true;
    }
    if (!this.busy) return;
    let moving = Math.abs(sits - this.sits) > 0.01;
    for (const on of ['head', 'body'] as const) {
      const foam = this.foam[on];
      const dirt = this.dirt[on];
      let any = false;
      let spots = false;
      this.of(on).forEach(({ p, index }, i) => {
        any ||= p.show > 0.007 || p.foam > 0;
        spots ||= p.dirtShow >= 0.03 || p.dirt > 0;
        // only what really changes is worked out again
        const still = Math.abs(p.show - p.foam) <= 0.004 && Math.abs(p.dirtShow - p.dirt) <= 0.004;
        if (still && p.done && !(turned && p.leg)) return;
        p.done = still;
        if (still) {
          p.show = p.foam;
          p.dirtShow = p.dirt;
        } else {
          p.show = damp(p.show, p.foam, p.foam > p.show ? 12 : 7, dt);
          p.dirtShow = damp(p.dirtShow, p.dirt, 9, dt);
          moving = true;
        }
        Q.setFromUnitVectors(UP, p.out);
        const k = index * PUFFS;
        for (let j = 0; j < PUFFS; j++) {
          const o = this.offsets[k + j];
          // the puffs grow one after the other, and slide down when they are rinsed away
          const f = clamp(p.show * 1.6 - j * 0.2, 0, 1);
          const s = f <= 0.01 ? 0 : o.r * p.size * (0.35 + 0.65 * f);
          V.copy(o.d).applyQuaternion(Q).add(p.at).addScaledVector(p.out, 0.05);
          if (p.foam < p.show) V.y -= (1 - f) * 0.22;
          foam.setMatrixAt(i * PUFFS + j, M.compose(V, Q, S.set(s, s, s * 0.85)));
        }
        const k2 = index * SPLATS;
        for (let j = 0; j < SPLATS; j++) {
          const o = this.splats[k2 + j];
          // the edges go first when it is rubbed off
          const d = (p.dirtShow < 0.03 ? 0 : clamp(p.dirtShow * 1.7 - j * 0.14, 0, 1) * 1.15) * (p.leg ? this.sits : 1);

          V.copy(o.d).applyQuaternion(Q).add(p.at).addScaledVector(p.out, -0.012);
          dirt.setMatrixAt(i * SPLATS + j, M.compose(V, Q, S.set(o.w * d, o.h * d, 0.022 * d)));
        }
      });
      foam.visible = any;
      dirt.visible = spots;
      foam.instanceMatrix.needsUpdate = true;
      dirt.instanceMatrix.needsUpdate = true;
    }
    this.busy = moving;
  }

  dispose() {
    for (const on of ['head', 'body'] as const) {
      this.foam[on].dispose();
      this.dirt[on].dispose();
    }
    this.foam.head.geometry.dispose();
    this.dirt.head.geometry.dispose();
    (this.foam.head.material as THREE.Material).dispose();
    (this.dirt.head.material as THREE.Material).dispose();
  }
}
