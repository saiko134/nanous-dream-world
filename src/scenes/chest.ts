/**
 * The treasure chests of the Dream Road: planks and gold, cat ears on the lid
 * and a paw for a lock. One model per kind; the same one is on the pictures
 * along the road and on the stage where it opens.
 */
import * as THREE from 'three';
import { CHEST_LOOK, type ChestLook as Look } from '../config/chestLook';
import type { ChestKind } from '../config/road';
import { ModelBuilder, heartShape, starShape, disposeObject } from '../three/builder';

const PI = Math.PI;

const W = 1.5;
const D = 1.0;
const H = 0.68;
const R = D / 2;
/** how round the lid is */
const DOME = 0.86;

/** half a barrel lying down, made of planks */
function dome(b: ModelBuilder, l: Look) {
  const N = 7;
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * PI;
    const a1 = ((i + 1) / N) * PI;
    const s = new THREE.Shape();
    const out = R;
    const inn = R - 0.075;
    const gap = 0.012;
    const steps = 4;
    for (let k = 0; k <= steps; k++) {
      const a = a0 + gap + ((a1 - a0 - gap * 2) * k) / steps;
      s[k ? 'lineTo' : 'moveTo'](Math.cos(a) * out, Math.sin(a) * out * DOME);
    }
    for (let k = steps; k >= 0; k--) {
      const a = a0 + gap + ((a1 - a0 - gap * 2) * k) / steps;
      s.lineTo(Math.cos(a) * inn, Math.sin(a) * inn * DOME);
    }
    b.shape(s, W - 0.06, { ry: PI / 2, color: l.wood[i % 2], bevel: 0.008, finish: 'satin' });
  }
  // the round ends
  for (const x of [-1, 1]) {
    const s = new THREE.Shape();
    s.moveTo(-R + 0.02, 0);
    for (let k = 0; k <= 18; k++) s.lineTo(-Math.cos((k / 18) * PI) * (R - 0.02), Math.sin((k / 18) * PI) * (R - 0.02) * DOME);
    b.shape(s, 0.05, { x: x * (W / 2 - 0.045), ry: PI / 2, color: l.dark, bevel: 0.006, finish: 'satin' });
    b.shape(starShape(0.13, 0.062, 5), 0.02, { x: x * (W / 2 - 0.008), y: 0.17, ry: PI / 2, color: l.trim, finish: 'metal', bevel: 0.008 });
  }
}

/** a band of gold that follows the dome */
function hoop(b: ModelBuilder, x: number, w: number, l: Look) {
  const s = new THREE.Shape();
  const n = 22;
  for (let k = 0; k <= n; k++) {
    const a = (k / n) * PI;
    s[k ? 'lineTo' : 'moveTo'](Math.cos(a) * (R + 0.028), Math.sin(a) * (R + 0.028) * DOME);
  }
  for (let k = n; k >= 0; k--) {
    const a = (k / n) * PI;
    s.lineTo(Math.cos(a) * (R - 0.02), Math.sin(a) * (R - 0.02) * DOME);
  }
  b.shape(s, w, { x, ry: PI / 2, color: l.trim, finish: 'metal', bevel: 0.01 });
  for (let k = 1; k < 7; k++) {
    const a = (k / 7) * PI;
    b.sphere(0.023, { x, y: Math.sin(a) * (R + 0.036) * DOME, z: Math.cos(a) * (R + 0.036), color: '#fff0c0', finish: 'metal', seg: 8 });
  }
}

/** light that is strong at the bottom and gone at the top and the sides */
let fade: THREE.Texture | null = null;
export function fadeUp(): THREE.Texture {
  if (fade) return fade;
  const N = 64;
  const px = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = Math.abs((x + 0.5) / N - 0.5) * 2;
      const v = (y + 0.5) / N;
      px.fill(Math.round(255 * Math.pow(1 - v, 1.6) * (1 - Math.pow(u, 3))), (y * N + x) * 4, (y * N + x) * 4 + 4);
    }
  fade = new THREE.DataTexture(px, N, N);
  fade.magFilter = fade.minFilter = THREE.LinearFilter;
  fade.needsUpdate = true;
  return fade;
}

export interface ChestModel {
  group: THREE.Group;
  /** turns around the hinge; 0 = shut */
  lid: THREE.Group;
  /** the light inside */
  glow: THREE.Mesh;
  look: Look;
  setOpen(u: number): void;
  dispose(): void;
}

export function buildChest(kind: ChestKind): ChestModel {
  const l = CHEST_LOOK[kind];
  const group = new THREE.Group();

  /* ---- the box ---- */
  const b = new ModelBuilder();
  const rows = 4;
  for (let i = 0; i < rows; i++) {
    const h = (H - 0.06) / rows;
    const y = 0.05 + h * (i + 0.5);
    const c = l.wood[i % 2];
    b.box(W - 0.06, h - 0.008, 0.08, { y, z: D / 2 - 0.045, color: c, r: 0.014, finish: 'satin' });
    b.box(W - 0.06, h - 0.008, 0.08, { y, z: -D / 2 + 0.045, color: c, r: 0.014, finish: 'satin' });
    for (const s of [-1, 1]) b.box(0.08, h - 0.008, D - 0.08, { x: s * (W / 2 - 0.045), y, color: c, r: 0.014, finish: 'satin' });
  }
  b.box(W - 0.1, 0.05, D - 0.1, { y: 0.07, color: l.dark, r: 0.01 });
  // gold: rim, corners, bands, feet
  const rim = (y: number, h: number, t = 0.035) => {
    for (const s of [-1, 1]) {
      b.box(W + 0.03, h, t * 2, { y, z: s * (D / 2 - 0.012), color: l.trim, finish: 'metal', r: 0.014 });
      b.box(t * 2, h, D, { x: s * (W / 2 - 0.018), y, color: l.trim, finish: 'metal', r: 0.014 });
    }
  };
  rim(H - 0.02, 0.065);
  rim(0.075, 0.075);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      b.box(0.1, H - 0.02, 0.1, { x: x * (W / 2 - 0.035), y: H / 2, z: z * (D / 2 - 0.035), color: l.trim, finish: 'metal', r: 0.024 });
      // little paws for feet
      b.sphere(0.092, { x: x * (W / 2 - 0.08), y: 0.028, z: z * (D / 2 - 0.05), sy: 0.72, color: l.trim, finish: 'metal', seg: 14 });
      if (z > 0) for (const t of [-1, 0, 1]) b.sphere(0.034, { x: x * (W / 2 - 0.08) + t * 0.05, y: 0.012, z: D / 2 + 0.035 - Math.abs(t) * 0.012, color: '#fff0c0', finish: 'metal', seg: 8 });
    }
  for (const x of [-0.42, 0.42]) {
    b.box(0.13, H - 0.08, 0.03, { x, y: H / 2, z: D / 2 + 0.004, color: l.trim, finish: 'metal', r: 0.012 });
    for (const y of [0.18, 0.34, 0.5]) b.sphere(0.022, { x, y, z: D / 2 + 0.022, color: '#fff0c0', finish: 'metal', seg: 8 });
  }
  // handles at the sides
  for (const s of [-1, 1]) {
    b.box(0.03, 0.1, 0.26, { x: s * (W / 2 + 0.012), y: 0.42, color: l.trim, finish: 'metal', r: 0.01 });
    b.torus(0.105, 0.021, { x: s * (W / 2 + 0.04), y: 0.33, ry: PI / 2, rz: 0, color: '#fff0c0', finish: 'metal', seg: 20 });
  }
  // velvet and what lies on it
  b.box(W - 0.2, 0.3, D - 0.2, { y: 0.42, color: l.velvet, r: 0.06, finish: 'fabric' });
  b.sphere(0.5, { y: 0.52, sx: 1.12, sy: 0.5, sz: 0.68, color: '#f0a820', finish: 'metal', seg: 20 });
  const rnd = (n: number) => ((Math.sin(n * 127.1) * 43758.5453) % 1 + 1) % 1;
  // coins lie on the heap like scales, from the edge to the top
  const heap = (x: number, z: number) => 0.53 + 0.245 * Math.sqrt(Math.max(0, 1 - (x * x) / 0.34 - (z * z) / 0.13));
  for (let i = 0; i < 70; i++) {
    const a = i * 2.4;
    const r = Math.sqrt((i + 0.5) / 70);
    const x = Math.cos(a) * r * 0.55;
    const z = Math.sin(a) * r * 0.33;
    b.cyl(0.08, 0.08, 0.022, { x, y: heap(x, z), z, rx: z * 2.1 + (rnd(i + 7) - 0.5) * 0.7, rz: -x * 1.3 + (rnd(i + 9) - 0.5) * 0.7, color: i % 4 ? '#ffc93c' : '#ffe68a', finish: 'metal', seg: 16 });
  }
  const gems = ['#ff5f9e', '#5ad1ff', '#8a6bff', '#6fe08f'];
  for (let i = 0; i < (l.rich ? 9 : 5); i++) {
    const x = ((i + 0.5) / (l.rich ? 9 : 5) - 0.5) * 0.92;
    const z = 0.02 + rnd(i + 80) * 0.2;
    b.add(new THREE.OctahedronGeometry(0.075 + rnd(i) * 0.03), { x, y: heap(x, z) + 0.05, z, ry: rnd(i + 3) * 3, rz: 0.4, color: gems[i % 4], finish: 'gloss' });
  }
  // a string of pearls over the edge of the heap
  for (let i = 0; i < 15; i++) {
    const x = -0.46 + i * 0.066;
    const z = 0.27 + Math.sin(i * 0.62) * 0.06;
    b.sphere(0.031, { x, y: heap(x, z) + 0.035, z, color: '#fff6f0', finish: 'gloss', seg: 10 });
  }
  group.add(b.build('box'));

  /* ---- the lid, around its hinge ---- */
  const lid = new THREE.Group();
  lid.position.set(0, H + 0.015, -D / 2);
  const c = new ModelBuilder();
  c.within(1, [0, 0, D / 2], (m) => {
    dome(m, l);
    for (const x of [-0.42, 0.42]) hoop(m, x, 0.12, l);
    for (const x of [-1, 1]) hoop(m, x * (W / 2 - 0.045), 0.085, l);
    for (const s of [-1, 1]) {
      m.box(W + 0.03, 0.06, 0.07, { y: 0.03, z: s * (D / 2 - 0.012), color: l.trim, finish: 'metal', r: 0.014 });
      m.box(0.07, 0.06, D, { x: s * (W / 2 - 0.018), y: 0.03, color: l.trim, finish: 'metal', r: 0.014 });
    }
    // the inside
    m.box(W - 0.18, 0.05, D - 0.18, { y: 0.06, color: l.velvet, r: 0.02, finish: 'fabric' });
    for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) m.sphere(0.024, { x: (i - 1) * 0.42, y: 0.032, z: (k - 0.5) * 0.36, color: l.trim, finish: 'metal', seg: 8 });
    // ears
    for (const s of [-1, 1]) {
      const ear = new THREE.Shape();
      ear.moveTo(-0.19, 0);
      ear.quadraticCurveTo(-0.17, 0.2, -0.02 * s, 0.34);
      ear.quadraticCurveTo(0.17, 0.2, 0.19, 0);
      ear.closePath();
      const inner = new THREE.Shape();
      inner.moveTo(-0.11, 0.02);
      inner.quadraticCurveTo(-0.1, 0.13, -0.014 * s, 0.24);
      inner.quadraticCurveTo(0.1, 0.13, 0.11, 0.02);
      inner.closePath();
      m.shape(ear, 0.09, { x: s * 0.42, y: R * DOME - 0.035, z: 0.02, rz: -s * 0.2, color: l.wood[0], bevel: 0.03, finish: 'satin' });
      m.shape(inner, 0.02, { x: s * 0.42 + s * 0.006, y: R * DOME, z: 0.098, rz: -s * 0.2, color: '#ff9cc0', bevel: 0.012, finish: 'fabric' });
      m.shape(ear, 0.05, { x: s * 0.42, y: R * DOME - 0.05, z: 0.02, rz: -s * 0.2, sx: 1.1, sy: 1.08, color: l.trim, bevel: 0.03, finish: 'metal' });
    }
    if (l.rich) {
      // a little crown between the ears
      m.cyl(0.13, 0.12, 0.07, { y: R * DOME + 0.05, color: l.trim, finish: 'metal', seg: 24 });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * PI * 2 + PI / 2;
        m.cone(0.032, 0.11, { x: Math.cos(a) * 0.112, y: R * DOME + 0.13, z: Math.sin(a) * 0.112, color: l.trim, finish: 'metal', seg: 8 });
        m.sphere(0.02, { x: Math.cos(a) * 0.112, y: R * DOME + 0.19, z: Math.sin(a) * 0.112, color: i % 2 ? '#ffffff' : l.gem, finish: 'gloss', seg: 8 });
      }
      m.sphere(0.1, { y: R * DOME + 0.07, sy: 0.8, color: l.velvet, finish: 'fabric', seg: 16 });
      for (const x of [-0.21, 0.21]) m.add(new THREE.OctahedronGeometry(0.05), { x, y: 0.22, z: R * 0.93, sz: 0.5, rx: -0.45, color: l.gem, finish: 'gloss' });
    }
    // the lock: a paw, with a heart in it
    m.box(0.3, 0.13, 0.05, { y: 0.075, z: D / 2 + 0.012, color: l.trim, finish: 'metal', r: 0.02 });
    m.sphere(0.158, { y: -0.075, z: D / 2 + 0.03, sz: 0.4, sy: 0.92, color: l.trim, finish: 'metal', seg: 22 });
    for (const [x, y, s] of [[-0.145, 0.055, 0.056], [-0.052, 0.112, 0.062], [0.052, 0.112, 0.062], [0.145, 0.055, 0.056]]) m.sphere(s, { x, y, z: D / 2 + 0.045, sz: 0.6, sy: 1.15, color: l.trim, finish: 'metal', seg: 14 });
    m.shape(heartShape(0.075), 0.03, { y: -0.075, z: D / 2 + 0.092, color: l.gem, finish: 'gloss', bevel: 0.016 });
  });
  lid.add(c.build('lid'));
  group.add(lid);

  /* ---- the light inside ---- */
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.14, 0.9), new THREE.MeshBasicMaterial({ color: l.glow, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, alphaMap: fadeUp() }));
  glow.position.set(0, H + 0.45, -0.1);
  group.add(glow);

  return {
    group,
    lid,
    glow,
    look: l,
    setOpen(u) {
      lid.rotation.x = -u * 1.95;
      (glow.material as THREE.MeshBasicMaterial).opacity = Math.max(0, Math.min(0.75, u));
    },
    dispose: () => disposeObject(group),
  };
}
