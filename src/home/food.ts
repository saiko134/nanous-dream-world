/**
 * Duddley's food in 3D. Every dish is made of bites: the parts named c0, c1, …
 * disappear one by one, and what a cat leaves (a fish bone, a stick, an empty
 * bowl) stays until the end.
 */
import * as THREE from 'three';
import { ModelBuilder, disposeObject, heartShape, roundRectShape } from '../three/builder';
import { FOOD_MAP, type FoodId } from '../config/home';
import { mulberry32 } from '../core/util';

type B = ModelBuilder;
const TAU = Math.PI * 2;

/** a slice of a long round shape lying along x, from u0 to u1 (0–1), closed on both sides */
function slice(b: B, len: number, r: (u: number) => number, u0: number, u1: number, o: Parameters<B['lathe']>[1] & { flat?: number }) {
  const pts: [number, number][] = [[0, (u0 - 0.5) * len]];
  for (let i = 0; i <= 5; i++) {
    const u = u0 + ((u1 - u0) * i) / 5;
    pts.push([r(u), (u - 0.5) * len]);
  }
  pts.push([0, (u1 - 0.5) * len]);
  const { flat = 1, ...rest } = o;
  b.lathe(pts, { seg: 20, rz: -Math.PI / 2, sz: flat, ...rest });
}

/** one slab of a wedge that points to +x: cake and cheese */
function slab(L: number, W: number, u0: number, u1: number): THREE.Shape {
  const s = new THREE.Shape();
  const at = (u: number) => [(u - 0.5) * L, ((1 - u) * W) / 2] as const;
  const [x0, w0] = at(u0);
  const [x1, w1] = at(u1);
  s.moveTo(x0, -w0);
  s.lineTo(x1, -w1);
  s.lineTo(x1, w1);
  s.lineTo(x0, w0);
  s.closePath();
  return s;
}

function bowl(b: B, r: number, h: number, color: string, inner: string) {
  b.lathe(
    [
      [r * 0.72, 0],
      [r, 0.02],
      [r * 1.02, h * 0.5],
      [r * 0.94, h],
      [r * 0.86, h],
      [r * 0.8, h * 0.4],
      [0, h * 0.32],
    ],
    { color, top: inner, finish: 'satin', seg: 30 },
  );
}

const MAKE: Record<FoodId, (b: B) => void> = {
  kibble(b) {
    bowl(b, 0.36, 0.2, '#f59ab5', '#ffd3df');
    b.shape(heartShape(0.09), 0.02, { y: 0.1, z: 0.365, color: '#fff6e8', bevel: 0.006 });
    const rand = mulberry32(5);
    const colors = ['#c98a4e', '#b5743c', '#dba063', '#c77f56'];
    for (let i = 0; i < 54; i++) {
      const layer = i < 24 ? 0 : i < 42 ? 1 : 2;
      const a = rand() * TAU;
      const r = Math.sqrt(rand()) * [0.27, 0.22, 0.13][layer];
      b.sphere(0.05, {
        x: Math.cos(a) * r,
        y: 0.13 + layer * 0.055 + rand() * 0.03,
        z: Math.sin(a) * r,
        sy: 0.6,
        ry: rand() * 3,
        rz: rand(),
        color: colors[i % 4],
        finish: 'satin',
        seg: 9,
        tag: `c${2 - layer}`,
      });
    }
  },
  milk(b) {
    bowl(b, 0.34, 0.22, '#9fd3ff', '#e4f3ff');
    b.shape(heartShape(0.09), 0.02, { y: 0.11, z: 0.345, color: '#ffffff', bevel: 0.006 });
    // (gets lower with every sip instead of disappearing)
    b.cyl(0.29, 0.27, 0.05, { y: 0.17, color: '#ffffff', finish: 'gloss', seg: 28, tag: 'milk' });
  },
  fish(b) {
    const r = (u: number) => 0.17 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.86)), 0.75);
    const cuts = [0.02, 0.24, 0.46, 0.7, 1];
    // the bone he leaves
    b.cyl(0.014, 0.014, 0.6, { rz: Math.PI / 2, color: '#fff3dc', seg: 8 });
    for (let i = 0; i < 6; i++) b.capsule(0.011, 0.2 - Math.abs(i - 3) * 0.03, { x: -0.18 + i * 0.075, color: '#fff3dc', rz: -0.2 });
    for (let i = 0; i < 4; i++) slice(b, 0.74, r, cuts[i], cuts[i + 1], { color: i % 2 ? '#7fb8e8' : '#8cc3f0', finish: 'satin', flat: 0.62, tag: `c${i + 1}` });
    // belly, fins, tail and a friendly face
    b.sphere(0.13, { x: 0.02, y: -0.055, sx: 1.7, sz: 0.62, sy: 0.75, color: '#eaf6ff', finish: 'satin', tag: 'c2' });
    for (const s of [-1, 1]) b.sphere(0.1, { x: -0.43, y: 0.075 * s, sx: 1.15, sy: 0.5, sz: 0.22, rz: -0.75 * s, color: '#5e9ddb', finish: 'satin', tag: 'c0' });
    b.sphere(0.1, { x: -0.02, y: 0.17, sx: 1.5, sy: 0.55, sz: 0.22, rz: -0.2, color: '#5e9ddb', finish: 'satin', tag: 'c2' });
    b.sphere(0.07, { x: 0.04, y: -0.04, z: 0.1, sx: 1.2, sy: 0.6, sz: 0.3, rz: -0.5, color: '#5e9ddb', finish: 'satin', tag: 'c3' });
    b.sphere(0.036, { x: 0.25, y: 0.035, z: 0.078, sz: 0.5, color: '#ffffff', finish: 'gloss', seg: 12, tag: 'c4' });
    b.sphere(0.021, { x: 0.257, y: 0.035, z: 0.094, sz: 0.5, color: '#2b2240', finish: 'gloss', seg: 10, tag: 'c4' });
    b.sphere(0.022, { x: 0.2, y: -0.025, z: 0.098, sz: 0.4, color: '#ffa9bd', seg: 8, tag: 'c4' });
  },
  chicken(b) {
    const r = (u: number) => 0.045 + 0.17 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + u * 0.92)), 0.9) * (0.55 + 0.45 * u);
    b.capsule(0.035, 0.62, { rz: Math.PI / 2, color: '#fff3dc', finish: 'satin' });
    for (const s of [-1, 1]) b.sphere(0.055, { x: -0.38, y: 0.035 * s, color: '#fff3dc', finish: 'satin', seg: 12 });
    const cuts = [0, 0.26, 0.48, 0.72, 1];
    for (let i = 0; i < 4; i++) slice(b, 0.58, r, cuts[i], cuts[i + 1], { x: 0.08, color: ['#e39a4f', '#d98a40', '#e09347', '#d4823a'][i], finish: 'gloss', tag: `c${i + (i ? 1 : 0)}` });
    // crispy skin and herbs
    const rand = mulberry32(9);
    for (let i = 0; i < 14; i++)
      b.sphere(0.014, { x: -0.02 + rand() * 0.32, y: 0.1 + rand() * 0.06, z: 0.06 + rand() * 0.08, color: i % 3 ? '#8a4f22' : '#6fae5c', seg: 6, tag: `c${1 + Math.floor(rand() * 4)}` });
    b.torus(0.06, 0.022, { x: -0.24, ry: Math.PI / 2, color: '#ffffff', seg: 14 });
  },
  sushi(b) {
    b.box(0.78, 0.05, 0.36, { y: 0.06, color: '#d9a273', r: 0.02, finish: 'satin' });
    for (const x of [-0.24, 0.24]) b.box(0.07, 0.05, 0.3, { x, y: 0.02, color: '#b97f52', r: 0.01 });
    [-0.27, -0.09].forEach((x, i) => {
      b.cyl(0.085, 0.085, 0.13, { x, y: 0.15, color: '#33513f', seg: 20, tag: `c${i}` });
      b.cyl(0.07, 0.07, 0.136, { x, y: 0.152, color: '#fffdf6', seg: 18, tag: `c${i}` });
      b.cyl(0.032, 0.032, 0.142, { x, y: 0.153, color: i ? '#8fd18a' : '#ff8f6b', seg: 12, tag: `c${i}` });
    });
    [0.09, 0.27].forEach((x, i) => {
      b.box(0.13, 0.09, 0.25, { x, y: 0.13, color: '#fffdf6', r: 0.04, seg: 3, tag: `c${i + 2}` });
      b.box(0.145, 0.045, 0.29, { x, y: 0.19, color: i ? '#ff7f66' : '#ffa07f', r: 0.022, seg: 3, finish: 'gloss', tag: `c${i + 2}` });
      for (const z of [-0.07, 0, 0.07]) b.box(0.13, 0.008, 0.012, { x, y: 0.213, z, ry: 0.35, color: '#ffd9c9', r: 0.003, tag: `c${i + 2}` });
    });
  },
  cheese(b) {
    const cuts = [1, 0.72, 0.48, 0.24, 0];
    for (let i = 0; i < 4; i++) {
      b.shape(slab(0.72, 0.52, cuts[i + 1], Math.min(cuts[i], 0.985)), 0.24, { rx: -Math.PI / 2, y: 0.15, color: '#ffc845', top: '#ffd766', finish: 'satin', bevel: 0.012, tag: `c${i}` });
    }
    const holes: [number, number, number, number, number][] = [
      [0.12, 0.27, 0.02, 0.045, 1],
      [-0.06, 0.275, -0.07, 0.055, 2],
      [-0.12, 0.27, 0.1, 0.04, 2],
      [-0.27, 0.275, 0.02, 0.06, 3],
      [-0.1, 0.16, 0.165, 0.05, 2],
      [0.08, 0.13, 0.115, 0.036, 1],
      [-0.27, 0.12, 0.222, 0.055, 3],
    ];
    for (const [x, y, z, r, c] of holes) b.sphere(r, { x, y, z, sy: y > 0.25 ? 0.2 : 1, sz: y > 0.25 ? 1 : 0.28, ry: y > 0.25 ? 0 : 0.35, color: '#eda62f', seg: 14, tag: `c${c}` });
  },
  cookie(b) {
    const pt = (r: number, a: number) => [Math.cos(a) * r, Math.sin(a) * r] as const;
    const kite = (a: number, R: number, r: number) => {
      const s = new THREE.Shape();
      const h = Math.PI / 5;
      s.moveTo(0, 0);
      s.lineTo(...pt(r, a - h));
      s.quadraticCurveTo(...pt(R * 0.9, a - 0.12), ...pt(R, a));
      s.quadraticCurveTo(...pt(R * 0.9, a + 0.12), ...pt(r, a + h));
      s.closePath();
      return s;
    };
    const rand = mulberry32(3);
    const bite = [0, 1, 2, 3, 3];
    for (let i = 0; i < 5; i++) {
      const a = Math.PI / 2 + (i * TAU) / 5;
      b.shape(kite(a, 0.36, 0.2), 0.07, { color: '#dda05e', top: '#e6b071', finish: 'satin', bevel: 0.02, tag: `c${bite[i]}` });
      b.shape(kite(a, 0.29, 0.155), 0.03, { z: 0.055, color: '#ffb3cd', finish: 'gloss', bevel: 0.012, tag: `c${bite[i]}` });
      for (let k = 0; k < 4; k++) {
        const [x, y] = pt(0.05 + k * 0.05, a + (rand() - 0.5) * 0.5);
        b.capsule(0.009, 0.025, { x, y, z: 0.085, rz: rand() * 3, color: ['#ffe39a', '#9fe0c9', '#9fd3ff', '#ffffff'][k], tag: `c${bite[i]}` });
      }
    }
  },
  jelly(b) {
    b.cyl(0.36, 0.3, 0.035, { y: 0.018, color: '#fff6fb', finish: 'gloss', seg: 30 });
    // a cut gem that wobbles; it gets smaller with every bite
    b.cyl(0.17, 0.27, 0.15, { y: 0.27, seg: 8, color: '#ff8db4', top: '#ffc0d6', finish: 'gloss', tag: 'jelly' });
    b.cyl(0.27, 0.21, 0.16, { y: 0.115, seg: 8, color: '#e85f92', top: '#ff8db4', finish: 'gloss', tag: 'jelly' });
    b.sphere(0.055, { x: -0.08, y: 0.33, z: 0.1, sy: 0.3, color: '#fff3f8', finish: 'gloss', seg: 10, tag: 'jelly' });
    b.sphere(0.06, { y: 0.385, color: '#ff5f7d', finish: 'gloss', seg: 14, tag: 'jelly' });
    b.sphere(0.02, { y: 0.45, x: 0.02, sy: 1.6, rz: -0.5, color: '#6fbf73', seg: 8, tag: 'jelly' });
  },
  popsicle(b) {
    b.box(0.075, 0.42, 0.03, { y: -0.27, color: '#e6b98a', r: 0.014 });
    const colors = ['#ff8fb3', '#ffb984', '#ffe28a', '#a8e8c4', '#9fd3ff'];
    const w = 0.32;
    colors.forEach((color, i) => {
      const y1 = 0.42 - i * 0.115;
      let s: THREE.Shape;
      if (i === 0) {
        s = new THREE.Shape();
        s.moveTo(-w / 2, -0.12);
        s.lineTo(w / 2, -0.12);
        s.absellipse(0, -0.1, w / 2, 0.13, 0, Math.PI, false, 0);
        s.closePath();
      } else {
        s = roundRectShape(w, 0.112, i === 4 ? 0.05 : 0.008);
        // (its middle sits half a band lower)
      }
      b.shape(s, 0.1, { y: i === 0 ? y1 : y1 - 0.062, color, finish: 'gloss', bevel: 0.022, tag: `c${i}` });
    });
    for (const x of [-0.07, 0.07]) b.capsule(0.012, 0.2, { x, y: 0.2, z: 0.074, color: '#ffffff', finish: 'gloss', tag: 'c2' });
  },
  cake(b) {
    b.cyl(0.42, 0.36, 0.03, { y: 0.015, color: '#ffffff', finish: 'gloss', seg: 30 });
    const cuts = [1, 0.76, 0.56, 0.38, 0.2, 0];
    for (let i = 0; i < 5; i++) {
      const s = () => slab(0.72, 0.56, cuts[i + 1], Math.min(cuts[i], 0.985));
      const t = `c${i}`;
      b.shape(s(), 0.09, { rx: -Math.PI / 2, y: 0.09, color: '#ffe2ae', bevel: 0.008, tag: t });
      b.shape(s(), 0.035, { rx: -Math.PI / 2, y: 0.16, color: '#fff8f2', finish: 'satin', bevel: 0.014, tag: t });
      b.shape(s(), 0.09, { rx: -Math.PI / 2, y: 0.23, color: '#ffd59a', bevel: 0.008, tag: t });
      b.shape(s(), 0.045, { rx: -Math.PI / 2, y: 0.305, color: '#ffb0ca', finish: 'gloss', bevel: 0.018, tag: t });
    }
    b.sphere(0.085, { x: -0.24, y: 0.4, sy: 1.15, color: '#ff5470', finish: 'gloss', seg: 16, tag: 'c4' });
    for (let k = 0; k < 5; k++) b.sphere(0.035, { x: -0.24 + Math.cos(k * 1.257) * 0.045, y: 0.475, z: Math.sin(k * 1.257) * 0.045, sy: 0.35, color: '#6fbf73', seg: 7, tag: 'c4' });
    [0.02, 0.14].forEach((x, k) => b.sphere(0.045, { x, y: 0.35, sy: 0.8, color: '#fffaf5', finish: 'satin', seg: 12, tag: `c${k ? 1 : 2}` }));
  },
};

/** how it is held: turned towards the player a little, so it shows its best side */
const POSE: Record<FoodId, [rx: number, ry: number, rz: number]> = {
  kibble: [0.42, 0, 0],
  milk: [0.42, 0, 0],
  fish: [0.1, -0.25, 0.12],
  chicken: [0.15, -0.2, 0.5],
  sushi: [0.5, -0.25, 0],
  cheese: [0.42, -0.55, 0],
  cookie: [-0.1, -0.25, 0.1],
  jelly: [0.32, 0.2, 0],
  popsicle: [-0.08, -0.35, -0.16],
  cake: [0.36, -0.6, 0],
};

export class FoodModel {
  readonly group = new THREE.Group();
  readonly bites: number;
  eaten = 0;
  private model: THREE.Group;
  private wobble = 0;
  private t = 0;

  constructor(readonly id: FoodId) {
    const b = new ModelBuilder(true);
    MAKE[id](b);
    this.model = b.build(id);
    this.model.rotation.set(...POSE[id]);
    const box = new THREE.Box3().setFromObject(this.model);
    this.model.position.sub(box.getCenter(new THREE.Vector3()));
    this.group.add(this.model);
    this.bites = FOOD_MAP[id].bites;
  }

  /** Takes the next bite; true when nothing is left. */
  bite(): boolean {
    this.eaten++;
    this.wobble = 1;
    const left = 1 - this.eaten / this.bites;
    this.model.traverse((o) => {
      if (o.name === `c${this.eaten - 1}`) o.visible = false;
      else if (o.name === 'milk') {
        o.scale.set(0.85 + left * 0.15, 1, 0.85 + left * 0.15);
        o.position.y = -0.09 * (1 - left);
      } else if (o.name === 'jelly') o.scale.setScalar(Math.max(0.001, Math.sqrt(left)));
    });
    return this.eaten >= this.bites;
  }

  update(dt: number) {
    this.t += dt;
    this.wobble *= Math.exp(-5 * dt);
    const w = Math.sin(this.t * 38) * this.wobble;
    this.model.scale.set(1 + w * 0.08, 1 - w * 0.1, 1 + w * 0.08);
  }

  dispose() {
    this.group.removeFromParent();
    disposeObject(this.group);
  }
}
