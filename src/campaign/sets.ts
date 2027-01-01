/** The places of the story. Every one is built when somebody goes there, and thrown away afterwards. */
import * as THREE from 'three';
import { ModelBuilder } from '../three/builder';
import { mulberry32 } from '../core/util';
import { World, garden, light } from './run/world';
import type { Level } from './run/sim';
import type { MoodName, View } from './diorama';
import { SetBuilder, TAU, barrel, boat, bowl, chest, crate, flowers, folded, halo, house, lampPost, lantern, nest, planks, rock, rockTop, ropeCoil, sea, shell, sky, stall, tower, tree, v } from './kit';

type At = [number, number, number];
export interface Place {
  group: THREE.Group;
  sky?: THREE.Mesh;
  /** the colour where the sky stops */
  low?: string;
  mood: MoodName;
  view: View;
  /** the warm light */
  lamp?: At;
  /** good places to stand, by name */
  spots: Record<string, At>;
  /** parts that can be changed from outside */
  parts: Record<string, THREE.Object3D>;
  update?(dt: number, t: number): void;
}
/** what gives light itself stays bright, however dark the night is */
const bright = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
export function made(b: ModelBuilder, name = 'set') {
  const g = b.build(name);
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m.name === 'glow') m.material = bright;
  });
  return g;
}
/** a thing on its own, so it can move */
export const thing = (make: (b: ModelBuilder) => void, at: At = [0, 0, 0], name = 'thing') => {
  const b = new SetBuilder();
  make(b);
  const g = made(b, name);
  g.position.set(...at);
  return g;
};
/** a wall bent around the room, open towards you */
function roundWall(r: number, h: number, color: string, from: number, to: number, y = 0, top?: string) {
  const g = new THREE.CylinderGeometry(r, r, h, 48, 1, true, from, to - from);
  const c = new THREE.Color(color), t = new THREE.Color(top ?? color);
  const p = g.getAttribute('position');
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = new THREE.Color().lerpColors(c, t, p.getY(i) / h + 0.5);
    col.set([k.r, k.g, k.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.BackSide, roughness: 0.95 }));
  m.position.y = y + h / 2;
  m.receiveShadow = true;
  return m;
}
const NIGHT_SKY: [number, string][] = [[0, '#0d1240'], [0.4, '#1f2a72'], [0.66, '#4a4a9c'], [1, '#7a68b0']];

/* ---------------- now: a bedroom, at night ---------------- */

function kamer(): Place {
  const b = new SetBuilder();
  planks(b, 15, 28, { z: 10, colors: ['#6b4a3a', '#5f4033', '#745142'], n: 34 });
  // wall, skirting board and a picture of a fish
  b.box(15, 7.2, 0.2, { y: 3.6, z: -3.9, color: '#5c5488', top: '#4a4478', r: 0.02 });
  for (let i = -9; i <= 9; i++) b.box(0.05, 6.6, 0.03, { x: i * 0.8, y: 3.6, z: -3.78, color: '#675f96' });
  b.box(15, 0.42, 0.16, { y: 0.21, z: -3.74, color: '#d9cfe6' });
  // the window: a whole night outside it
  b.box(3.5, 3.5, 0.2, { x: -1.6, y: 3.7, z: -3.76, color: '#efe6f6', r: 0.05 });
  b.box(3.9, 0.2, 0.7, { x: -1.6, y: 1.94, z: -3.5, color: '#efe6f6', r: 0.05 });
  for (const s of [1, -1]) {
    for (let i = 0; i < 4; i++) b.cyl(0.15, 0.19, 4.3, { x: -1.6 + s * (1.72 + i * 0.22), y: 3.4, z: -3.34 - (i % 2) * 0.1, color: i % 2 ? '#8a5a9c' : '#9c6aae', finish: 'fabric' });
  }
  b.cyl(0.06, 0.06, 5.6, { x: -1.6, y: 5.62, z: -3.36, rz: Math.PI / 2, color: '#d9a94e', finish: 'metal' });
  b.box(1.1, 1.3, 0.1, { x: 1.7, y: 4.2, z: -3.74, color: '#a87a4a', r: 0.03 });
  b.box(0.88, 1.08, 0.1, { x: 1.7, y: 4.2, z: -3.7, color: '#e9dfc8', r: 0.02 });
  b.sphere(0.2, { x: 1.66, y: 4.2, z: -3.64, sx: 1.4, sy: 0.6, sz: 0.1, color: '#4b7fb0' });
  // the foot of the bed, with a hump of blankets and somebody in it you never see
  b.box(4.6, 0.5, 6.2, { x: 5.1, y: 1.06, z: -1.0, color: '#7a4f38', r: 0.08 });
  for (const z of [1.9, -3.4]) b.cyl(0.17, 0.2, 1.1, { x: 3.05, y: 0.55, z, color: '#6a432f' });
  b.box(0.3, 1.5, 6.0, { x: 2.9, y: 1.5, z: -1.0, color: '#8a5b40', top: '#a5714e', r: 0.12 });
  b.sphere(0.24, { x: 2.9, y: 2.4, z: 1.9, color: '#a5714e' });
  b.box(4.4, 0.7, 5.8, { x: 5.2, y: 1.6, z: -1.0, color: '#e9e0f4', r: 0.3, finish: 'fabric' });
  b.box(4.3, 0.62, 5.9, { x: 5.3, y: 1.86, z: -0.9, color: '#5f78c4', top: '#7f95dc', r: 0.28, finish: 'fabric' });
  b.sphere(1.3, { x: 6.1, y: 2.0, z: -1.2, sy: 0.62, sz: 1.5, color: '#6a83cc', top: '#8ba0e4', finish: 'fabric' });
  // his own place at the foot of it
  b.sphere(0.95, { x: 3.9, y: 2.2, z: 0.9, sy: 0.16, color: '#8a5fb8', top: '#a67ad0', finish: 'fabric' });
  // rug, bowl, shoe, door
  b.cyl(2.2, 2.2, 0.05, { x: -0.6, y: 0.03, z: 1.1, sz: 0.62, color: '#8d5f9c', finish: 'fabric', seg: 40 });
  b.torus(2.0, 0.07, { x: -0.6, y: 0.06, z: 1.1, rx: Math.PI / 2, sy: 0.62, color: '#e9c9e0', finish: 'fabric', seg: 50 });
  bowl(b, [-4.7, 0, 1.6], 0.52, '#d8577c', 'milk');
  b.box(1.9, 4.9, 0.16, { x: -5.6, y: 2.45, z: -3.72, color: '#c9bcdc', r: 0.04 });
  b.box(1.62, 4.6, 0.14, { x: -5.6, y: 2.3, z: -3.64, color: '#9a8cba', top: '#a89ac8', r: 0.04 });
  b.sphere(0.12, { x: -5.0, y: 2.1, z: -3.5, color: '#e0b24e', finish: 'metal' });
  const g = new THREE.Group();
  g.add(made(b));
  const night = sky({ stops: NIGHT_SKY, stars: 150, seed: 21, moon: { x: 0.3, y: 0.2, r: 52 }, hills: [['#2a3470', 0.72]] });
  night.scale.set(3.2, 3.2, 1);
  night.position.set(-1.6, 3.7, -3.63);
  night.renderOrder = 0;
  g.add(night);
  const bars = thing((k) => {
    k.box(0.12, 3.3, 0.1, { color: '#efe6f6' });
    k.box(3.3, 0.12, 0.1, { color: '#efe6f6' });
  }, [-1.6, 3.7, -3.58]);
  g.add(bars);
  // moonlight on the floor
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.6), new THREE.MeshBasicMaterial({ color: '#9fb4ff', transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending }));
  beam.rotation.x = -Math.PI / 2;
  beam.rotation.z = -0.16;
  beam.position.set(-0.9, 0.075, 0.6);
  g.add(beam);
  const flash = halo('#fff0c0', 1.7, [-2.35, 2.78, -3.5], 0);
  g.add(flash);
  const kist = thing((k) => chest(k, [0, 0, 0]), [1.1, 0, -0.1], 'kist');
  kist.visible = false;
  const open = thing((k) => {
    chest(k, [0, 0, 0], 0, { open: true });
    folded(k, [0, 0.34, 0], 1.05, 0.7);
  }, [1.1, 0, -0.1], 'open');
  open.visible = false;
  const light = thing((k) => lantern(k, [0, 0, 0], 0.95), [-3.6, 0, -2.7], 'lantaarn');
  const clean = [thing((k) => folded(k, [0, 0, 0], 1.05, 0), [1.1, 0.34, -0.1], 'schoon')];
  clean[0].visible = false;
  g.add(kist, open, light, ...clean);
  return {
    group: g,
    mood: 'night',
    lamp: [-3.6, 1.0, -2.2],
    view: { at: [-0.3, 2.1, 0], w: 6.4, h: 6.4, pitch: 0.12 },
    spots: { midden: [-0.6, 0, 0.9], raam: [-1.6, 0, -2.2], bed: [3.9, 2.28, 0.9], kist: [1.1, 0, -0.1], deur: [-5.4, 0, -2.6], bakje: [-4.6, 0, 1.2] },
    parts: { flash, kist, open, schoon: clean[0], lantaarn: light },
    update: (_, t) => {
      const f = blink(t);
      (flash.material as THREE.SpriteMaterial).opacity = f;
    },
  };
}
/** two flashes, a pause, two flashes: the sign that nobody knows */
export const blink = (t: number) => {
  const k = t % 5.2;
  const one = (a: number) => Math.max(0, 1 - Math.abs(k - a) / 0.16);
  return Math.min(1, one(0.4) + one(0.95) + one(2.2) + one(2.75));
};

/** under the bed: dust, and a chest at the very back */
function onderbed(): Place {
  const b = new SetBuilder();
  planks(b, 11, 15, { z: 2, colors: ['#57403c', '#4c3835', '#604844'], n: 18 });
  b.box(11, 6, 0.2, { y: 2.9, z: -5.1, color: '#3c3660' });
  b.box(11, 0.4, 0.2, { y: 0.2, z: -4.9, color: '#8b80ac' });
  for (const s of [1, -1]) b.cyl(0.26, 0.3, 4.4, { x: 4.5 * s, y: 2.2, z: 1.5, color: '#7a5038', top: '#8a5d42' });
  const rnd = mulberry32(4);
  for (let i = 0; i < 26; i++) b.sphere(0.06 + rnd() * 0.07, { x: -4.5 + rnd() * 9, y: 0.05, z: -4.4 + rnd() * 6, sy: 0.5, color: '#8f86a8', finish: 'fabric', seg: 7 });
  const g = new THREE.Group();
  g.add(made(b));
  return { group: g, mood: 'night', view: { at: [0, 1.5, -1.4], w: 7.2, h: 6.2, pitch: 0.34 }, spots: {}, parts: {} };
}

/* ---------------- his garden in the clouds ---------------- */

/** the same islands you run over: the first one, and the one with the fence */
function eilanden(): Place {
  const level = (x0: number, x1: number, lamp: number, end: number): Level => ({ plats: [{ x0, x1, y: 0, kind: 'land' }], mobs: [], bits: [], stars: [], lamps: [{ x: lamp, y: 0 }], learn: [], end, speed: 1 });
  const begin = new World(level(-9, 9, -2.1, 60));
  const hek = new World(level(-9, 9, -2.6, 0.6));
  const g = new THREE.Group();
  const flash = halo('#fff2c4', 5, [9, 4.6, -30], 0);
  hek.group.add(flash);
  hek.lamps[0].g.userData.lit = true;
  g.add(begin.group, hek.group);
  begin.group.visible = hek.group.visible = false;
  const got = new Uint8Array(0);
  return {
    group: g,
    sky: GARDEN_SKY(),
    mood: 'droomlicht',
    view: { at: [0, 2.3, 0], w: 6.4, h: 8.4, pitch: 0.13 },
    spots: {},
    low: '#a884dc',
    parts: { begin: begin.group, hek: hek.group },
    update: (dt, t) => {
      const w = begin.group.visible ? begin : hek.group.visible ? hek : null;
      if (!w) return;
      light.front.value = w === begin ? garden.front : 9999;
      light.hero.value.set(-0.2, 1.1, 0.4);
      light.r.value = 3.6;
      w.update(dt, t, 0, 0, got);
      (flash.material as THREE.SpriteMaterial).opacity = blink(t);
    },
  };
}
export const GARDEN_SKY = () => sky({ stops: [[0, '#2a1c86'], [0.3, '#6a46c8'], [0.55, '#c070d4'], [0.74, '#ff9fc4'], [0.9, '#ffd2a8'], [1, '#ffe6c0']], stars: 170, seed: 5, moon: { x: 0.76, y: 0.17, r: 78 }, clouds: { n: 20, color: '#ffd6ee', y: [0.42, 0.9], a: 0.55 } });

/* ---------------- the dream garden ---------------- */

export const GARDEN_LONG = 40;
function tuin(): Place {
  const b = new SetBuilder(true);
  const L = GARDEN_LONG;
  b.box(L + 30, 0.6, 20, { x: L / 2, y: -0.3, z: 2, color: '#3d7a72', top: '#58a07e', r: 0.2 });
  // a winding path of moon stones
  for (let i = 0; i < 62; i++) {
    const x = -7 + i * 0.8;
    b.cyl(0.5, 0.54, 0.1, { x, y: 0.04, z: 0.5 + Math.sin(x * 0.42) * 0.55, sz: 0.72, ry: i, color: i % 3 ? '#cdbcf0' : '#e6d8ff', finish: 'satin', seg: 9 });
  }
  const rnd = mulberry32(12);
  flowers(b, -8, L + 6, -6.5, -0.9, 130, ['#ff9ec4', '#ffd98a', '#c9a8ff', '#ffffff', '#8fd8ff'], 3);
  flowers(b, -8, L + 6, 2.1, 7, 110, ['#ff9ec4', '#ffd98a', '#c9a8ff', '#ffffff'], 7);
  for (let x = -2; x < L; x += 8) lampPost(b, [x, 0, -1.5], 4.3, 'dream');
  for (let i = 0; i < 9; i++) tree(b, [-5 + i * 5.4, 0, -4.6 - (i % 3) * 0.8], 0.95 + rnd() * 0.5, '#4a5fb0', i % 2 ? '#b28ae6' : '#ff9fd0');
  for (let i = 0; i < 12; i++) {
    const x = -4 + i * 4.1;
    for (let k = 0; k < 5; k++) b.sphere(0.8 + rnd() * 0.5, { x: x + k * 0.8 - 1.6, y: -0.5, z: -8.4 + rnd(), sy: 0.7, color: '#b6a4e8', top: '#efe4ff', finish: 'fabric', seg: 12 });
  }
  // the fence at the end of everything he made
  for (let i = 0; i < 9; i++) {
    b.box(0.34, 2.3, 0.18, { x: L - 0.2 + i * 0.52, y: 1.15, z: -1.0, color: '#e6dcff', top: '#ffffff', r: 0.08 });
    b.cone(0.24, 0.34, { x: L - 0.2 + i * 0.52, y: 2.44, z: -1.0, sz: 0.5, seg: 4, ry: Math.PI / 4, color: '#ffffff' });
  }
  for (const y of [0.7, 1.7]) b.box(4.9, 0.18, 0.12, { x: L + 1.9, y, z: -1.12, color: '#d4c6f4', r: 0.04 });
  const g = new THREE.Group();
  g.add(made(b));
  for (let x = -2; x < L; x += 8) g.add(halo('#ffe0a0', 3.4, [x, 4.4, -1.4], 0.55));
  // three sheep he made himself
  const sheep = [6.5, 15.5, 27].map((x, i) =>
    thing((k) => {
      for (let n = 0; n < 9; n++) k.sphere(0.3, { x: Math.cos(n * 0.7) * 0.34, y: 0.72 + Math.sin(n * 1.9) * 0.14, z: Math.sin(n * 0.7) * 0.24, color: '#efe6ff', top: '#ffffff', finish: 'fabric', seg: 12 });
      k.sphere(0.24, { x: 0.52, y: 0.84, color: '#5a4a78', finish: 'satin' });
      for (const s of [1, -1]) k.sphere(0.045, { x: 0.7, y: 0.9, z: 0.09 * s, color: '#ffffff', finish: 'gloss', seg: 8 });
      for (const sx of [0.24, -0.24]) for (const sz of [0.15, -0.15]) k.cyl(0.05, 0.05, 0.5, { x: sx, y: 0.25, z: sz, color: '#5a4a78' });
    }, [x, 0, -3 + i * 0.3]),
  );
  g.add(...sheep);
  const flash = halo('#fff2c4', 3.6, [L + 7.4, 3.4, -13], 0);
  g.add(flash);
  return {
    group: g,
    sky: sky({ stops: [[0, '#1b1660'], [0.35, '#43309c'], [0.62, '#9a5cc8'], [0.8, '#f09fc8'], [1, '#ffcfa8']], stars: 200, seed: 5, moon: { x: 0.72, y: 0.2, r: 74 }, clouds: { n: 16, color: '#d6b8ff', y: [0.5, 0.86], a: 0.5 } }),
    mood: 'dusk',
    view: { at: [0, 2.3, 0], w: 6, h: 7.4, pitch: 0.16 },
    spots: { begin: [-1, 0, 0.8], hek: [L + 0.6, 0, 0.1] },
    parts: { flash },
    update: (_, t) => {
      (flash.material as THREE.SpriteMaterial).opacity = blink(t);
      sheep.forEach((s, i) => (s.position.y = Math.abs(Math.sin(t * 1.3 + i * 1.7)) * 0.16));
    },
  };
}

/* ---------------- the lamp room of the Amber ---------------- */

function toren(o: { day?: boolean } = {}): Place {
  const R = 5.4;
  const b = new SetBuilder();
  b.cyl(R, R, 0.2, { y: -0.1, color: '#8a6040', seg: 50 });
  for (let i = -6; i <= 6; i++) {
    const half = Math.sqrt(Math.max(0, R * R - i * i * 0.64));
    b.box(half * 2, 0.06, 0.76, { y: 0.02, z: i * 0.8, color: ['#a3734a', '#96683f', '#ab7c52'][(i + 9) % 3], r: 0.02 });
  }
  planks(b, R * 2, 15, { y: 0.02, z: 7.5, colors: ['#a3734a', '#96683f', '#ab7c52'] });
  // low wall, and glass all around
  for (let i = 0; i < 13; i++) {
    const a = -Math.PI * 0.5 + (i / 12) * Math.PI;
    const x = Math.sin(a) * R, z = -Math.cos(a) * R;
    b.box(2 * R * Math.tan(Math.PI / 24) + 0.06, 1.3, 0.3, { x, y: 0.65, z, ry: -a, color: '#efe6d8', top: '#fffaf0', r: 0.03 });
    b.box(2 * R * Math.tan(Math.PI / 24) + 0.1, 0.16, 0.56, { x: x * 0.985, y: 1.34, z: z * 0.985, ry: -a, color: '#b4523e', r: 0.04 });
    const a2 = a - Math.PI / 24;
    b.box(0.16, 5.2, 0.2, { x: Math.sin(a2) * R, y: 3.9, z: -Math.cos(a2) * R, ry: -a2, color: '#3a4f78', r: 0.03 });
    b.box(2 * R * Math.tan(Math.PI / 24) + 0.06, 0.12, 0.14, { x, y: 3.9, z, ry: -a, color: '#3a4f78' });
    b.box(2 * R * Math.tan(Math.PI / 24) + 0.1, 0.5, 0.3, { x, y: 6.5, z, ry: -a, color: '#b4523e' });
  }
  // the heart of it: a stone foot, brass and the great lens
  b.cyl(1.0, 1.2, 1.5, { y: 0.75, z: -1.6, color: '#d8cdbd', top: '#f2e9da', seg: 30 });
  b.cyl(1.24, 1.24, 0.16, { y: 1.55, z: -1.6, color: '#d6a04a', finish: 'metal', seg: 30 });
  for (let i = 0; i < 4; i++) b.cyl(0.07, 0.07, 2.9, { x: Math.cos((i / 4) * TAU + 0.78) * 1.06, y: 3.1, z: -1.6 + Math.sin((i / 4) * TAU + 0.78) * 1.06, color: '#d6a04a', finish: 'metal' });
  b.cyl(1.24, 1.1, 0.2, { y: 4.6, z: -1.6, color: '#d6a04a', finish: 'metal', seg: 30 });
  b.cone(1.1, 0.7, { y: 5.04, z: -1.6, color: '#b9853a', finish: 'metal', seg: 30 });
  nest(b, [0.1, 0, 1.15], 1.95);
  // an oil can, a broom, hooks, coils and the hatch of the stairs
  b.cyl(0.3, 0.36, 0.56, { x: -2.9, y: 0.28, z: -0.6, color: '#c98a3a', finish: 'metal' });
  b.tube([v(-2.62, 0.3, -0.6), v(-2.3, 0.56, -0.5), v(-2.16, 0.86, -0.46)], 0.04, { color: '#c98a3a', finish: 'metal' });
  ropeCoil(b, [3.5, 0, -1.2], 0.66, 3);
  b.torus(0.4, 0.07, { x: -3.5, y: 2.35, z: -3.5, ry: 0.8, color: '#f6efe2' });
  b.torus(0.4, 0.075, { x: -3.5, y: 2.35, z: -3.5, ry: 0.8, arc: 0.7, color: '#d8455f' });
  b.box(1.7, 0.1, 1.5, { x: 3.6, y: 0.05, z: 1.1, color: '#4a3424' });
  for (const s of [1, -1]) b.cyl(0.05, 0.05, 1.5, { x: 3.6 + 0.84 * s, y: 0.75, z: 0.4, color: '#d6a04a', finish: 'metal' });
  const g = new THREE.Group();
  g.add(made(b));
  const lens = new THREE.Group();
  const glass = thing((k) => {
    for (let i = 0; i < 9; i++) k.torus(0.92 - Math.abs(i - 4) * 0.06, 0.1, { y: -1.2 + i * 0.3, rx: Math.PI / 2, color: '#fff1c8', finish: 'glow', seg: 36 });
    k.sphere(0.46, { sy: 1.6, color: '#fffbe6', finish: 'glow' });
  });
  lens.add(glass, halo('#ffdf9a', 6.4, [0, 0, 0.3], 0.5));
  // two beams that go around
  const beamGeo = new THREE.PlaneGeometry(1, 1);
  beamGeo.translate(0.5, 0, 0);
  const tex = (() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const q = c.getContext('2d')!;
    for (let x = 0; x < 256; x++) {
      const k = x / 256;
      const h = 8 + k * 24;
      const gr = q.createLinearGradient(0, 32 - h, 0, 32 + h);
      gr.addColorStop(0, 'rgba(255,255,255,0)');
      gr.addColorStop(0.5, `rgba(255,255,255,${0.75 * Math.pow(1 - k, 1.3)})`);
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      q.fillStyle = gr;
      q.fillRect(x, 32 - h, 1, h * 2);
    }
    return new THREE.CanvasTexture(c);
  })();
  const spin = new THREE.Group();
  for (const s of [0, Math.PI]) {
    const m = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ map: tex, color: '#ffe3a0', transparent: true, opacity: o.day ? 0.1 : 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.scale.set(13, 5, 1);
    m.rotation.y = s;
    spin.add(m);
  }
  lens.add(spin);
  lens.position.set(0, 3.1, -1.6);
  g.add(lens);
  const water = sea(90, 50, o.day ? { deep: '#2f74ac', shallow: '#62b4d0', shine: '#ffffff' } : { deep: '#16225c', shallow: '#33509c', shine: '#ffe6b0', path: 6 });
  water.mesh.position.set(0, -9, -32);
  g.add(water.mesh);
  return {
    group: g,
    sky: o.day
      ? sky({ stops: [[0, '#5a9ad8'], [0.5, '#a8d4ee'], [0.7, '#e9f0e4']], clouds: { n: 9, color: '#ffffff', y: [0.2, 0.56] }, seed: 6 })
      : sky({ stops: [[0, '#10164a'], [0.45, '#2a3a86'], [0.62, '#6a62ae'], [0.7, '#a884b8'], [1, '#33509c']], stars: 190, seed: 8, moon: { x: 0.24, y: 0.2, r: 48 } }),
    mood: 'warm',
    lamp: [0, 3.2, 0.6],
    view: { at: [0, 2.3, 0.2], w: 6.4, h: 6.6, pitch: 0.2 },
    spots: { nest: [0.1, 0.36, 1.2], links: [-2.3, 0, 1.7], rechts: [2.6, 0, 1.6], voor: [0, 0, 3.2], luik: [3.5, 0, 1.0], achter: [-2.7, 0, -1.0] },
    parts: { lens, spin },
    update: (dt, t) => {
      spin.rotation.y += dt * 0.55;
      glass.rotation.y = spin.rotation.y;
      water.tick(t);
    },
  };
}

/* ---------------- the room of Ambrose ---------------- */

function ambrose(o: { rain?: boolean } = {}): Place {
  const b = new SetBuilder();
  const R = 5.6;
  b.cyl(R, R, 0.2, { y: -0.1, color: '#7a5236', seg: 50 });
  for (let i = -6; i <= 6; i++) {
    const half = Math.sqrt(Math.max(0, R * R - i * i * 0.64));
    b.box(half * 2, 0.06, 0.76, { y: 0.02, z: i * 0.8, color: ['#94683f', '#88603a', '#9d7148'][(i + 9) % 3], r: 0.02 });
  }
  planks(b, R * 2, 15, { y: 0.02, z: 7.5, colors: ['#94683f', '#88603a', '#9d7148'] });
  b.cyl(2.5, 2.5, 0.05, { y: 0.07, z: 1, sz: 0.66, color: '#a8443e', finish: 'fabric', seg: 44 });
  b.torus(2.2, 0.08, { y: 0.1, z: 1, rx: Math.PI / 2, sy: 0.66, color: '#f0d9a8', finish: 'fabric', seg: 50 });
  // a desk, with the logbook that matters so much
  b.box(2.7, 0.16, 1.3, { x: -2.3, y: 1.8, z: -2.9, color: '#8a5a36', top: '#a06c42', r: 0.05 });
  for (const sx of [1, -1]) b.box(0.18, 1.8, 1.1, { x: -2.3 + 1.2 * sx, y: 0.9, z: -2.9, color: '#7a4e2e', r: 0.03 });
  for (const s of [1, -1]) b.box(0.56, 0.06, 0.8, { x: -2.5 + 0.28 * s, y: 1.93, z: -2.7, rz: 0.08 * s, color: '#fbf2dc', r: 0.02 });
  b.box(1.24, 0.05, 0.9, { x: -2.5, y: 1.895, z: -2.7, color: '#7a2f3a', r: 0.02 });
  for (let i = 0; i < 5; i++) for (const s of [1, -1]) b.box(0.4, 0.01, 0.02, { x: -2.5 + 0.28 * s, y: 1.975, z: -2.98 + i * 0.13, color: '#4a4f78' });
  b.cyl(0.16, 0.2, 0.22, { x: -1.5, y: 1.98, z: -3.0, color: '#26324a', finish: 'gloss' });
  b.capsule(0.025, 0.55, { x: -1.42, y: 2.26, z: -3.0, rz: -0.3, color: '#f6f0e4' });
  lantern(b, [-3.3, 1.88, -3.0], 0.72, '#c98a3a');
  b.box(0.9, 0.12, 0.9, { x: -2.2, y: 1.05, z: -1.7, color: '#9a683e' });
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.cyl(0.05, 0.06, 1.05, { x: -2.2 + 0.36 * sx, y: 0.52, z: -1.7 + 0.36 * sz, color: '#8a5a36' });
  // the bunk with curtains, and books up to the ceiling
  b.box(3.2, 0.5, 1.9, { x: 2.7, y: 0.9, z: -2.5, color: '#7a4e2e', r: 0.05 });
  b.box(3.0, 0.4, 1.7, { x: 2.7, y: 1.26, z: -2.5, color: '#f2e8d6', r: 0.16, finish: 'fabric' });
  b.box(2.2, 0.34, 1.8, { x: 3.1, y: 1.4, z: -2.45, color: '#4b6a9c', top: '#6484ba', r: 0.15, finish: 'fabric' });
  b.sphere(0.55, { x: 1.55, y: 1.6, z: -2.5, sy: 0.42, sz: 1.2, color: '#ffffff', finish: 'fabric' });
  const rnd = mulberry32(7);
  const books = ['#a8443e', '#3a5599', '#4b8038', '#c98a3a', '#6a4a7c', '#e0cfa8'];
  for (let r = 0; r < 2; r++) {
    b.box(3.2, 0.12, 0.6, { x: 2.5, y: 3.1 + r * 1.1, z: -3.75, color: '#8a5a36', r: 0.02 });
    let x = 1.0;
    while (x < 3.9) {
      const w = 0.12 + rnd() * 0.12, h = 0.56 + rnd() * 0.28;
      b.box(w, h, 0.42, { x: x + w / 2, y: 3.16 + r * 1.1 + h / 2, z: -3.72, rz: rnd() > 0.9 ? 0.14 : 0, color: books[Math.floor(rnd() * 6)], r: 0.02 });
      x += w + 0.02;
    }
  }
  // the stove with the kettle that papa tells such stories about
  b.cyl(0.62, 0.66, 1.3, { x: -4.3, y: 0.75, z: -0.5, color: '#34303c', finish: 'satin' });
  b.box(0.5, 0.4, 0.1, { x: -3.72, y: 0.7, z: -0.36, ry: 1.25, color: '#ff9a4a', finish: 'glow' });
  b.cyl(0.16, 0.16, 5, { x: -4.5, y: 3.8, z: -0.8, color: '#34303c' });
  b.sphere(0.42, { x: -4.22, y: 1.76, z: -0.4, sy: 0.84, color: '#c9ced8', finish: 'metal' });
  b.cone(0.1, 0.44, { x: -3.76, y: 1.9, z: -0.3, rz: -0.9, color: '#c9ced8', finish: 'metal' });
  b.torus(0.3, 0.035, { x: -4.22, y: 2.1, z: -0.4, arc: Math.PI, color: '#3a3040' });
  b.sphere(0.07, { x: -4.22, y: 2.14, z: -0.4, color: '#3a3040' });
  const g = new THREE.Group();
  g.add(roundWall(R, 7, '#d9c7ae', Math.PI * 0.44, Math.PI * 1.56, 0, '#f4e8d4'), made(b));
  // the round window, full of weather
  const out = sky({ stops: o.rain ? [[0, '#5a6a88'], [0.6, '#8c9bb0'], [1, '#5f7c94']] : [[0, '#1c2a6a'], [0.7, '#7a6cb4'], [1, '#33509c']], stars: o.rain ? 0 : 90, clouds: o.rain ? { n: 12, color: '#c4ccd8', y: [0.1, 0.7] } : undefined, seed: 3 });
  out.geometry = new THREE.CircleGeometry(1.0, 40);
  out.position.set(0, 4.1, -5.2);
  out.renderOrder = 0;
  g.add(out);
  g.add(
    thing((k) => {
      k.torus(1.05, 0.15, { color: '#8a5a36', seg: 40 });
      k.box(0.1, 2, 0.1, { color: '#8a5a36' });
      k.box(2, 0.1, 0.1, { color: '#8a5a36' });
    }, [0, 4.1, -5.12]),
  );
  const drops: THREE.Mesh[] = [];
  if (o.rain) {
    const mat = new THREE.MeshBasicMaterial({ color: '#dfeaf6', transparent: true, opacity: 0.6 });
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), mat);
      m.scale.y = 2.2;
      m.position.set((Math.random() - 0.5) * 1.5, 4.1 + (Math.random() - 0.5) * 1.5, -5.06);
      drops.push(m);
      g.add(m);
    }
  }
  return {
    group: g,
    mood: 'warm',
    lamp: [-2.6, 2.9, -1.6],
    view: { at: [-0.3, 2.3, 0], w: 6.6, h: 6.6, pitch: 0.17 },
    spots: { kleed: [0, 0.08, 1.2], bureau: [-2.2, 0, -1.2], links: [-2.3, 0.08, 1.4], rechts: [2.3, 0.08, 1.4], kooi: [2.7, 1.6, -2.4] },
    parts: {},
    update: (dt) => {
      for (const d of drops) {
        d.position.y -= dt * (0.5 + d.position.x * 0.1);
        if ((d.position.y - 4.1) ** 2 + d.position.x ** 2 > 0.95) d.position.set((Math.random() - 0.5) * 1.3, 4.1 + 0.5 + Math.random() * 0.2, -5.06);
      }
    },
  };
}

/* ---------------- the harbour of Zoutmuizen ---------------- */

const DAY_SKY = () => sky({ stops: [[0, '#4a93d8'], [0.42, '#8cc8ee'], [0.66, '#dff0ec'], [1, '#bfe0e0']], sun: { x: 0.8, y: 0.16, r: 34 }, clouds: { n: 11, color: '#ffffff', y: [0.16, 0.6] }, seed: 4, hills: [['#7fb0a4', 0.655], ['#5f9a7c', 0.69]] });
const DUSK_SKY = () => sky({ stops: [[0, '#2a2f7c'], [0.36, '#7a5cb0'], [0.56, '#f08a98'], [0.67, '#ffcf92'], [1, '#8a7cc0']], stars: 60, sun: { x: 0.3, y: 0.62, r: 40, color: '#fff0b8' }, clouds: { n: 12, color: '#ffc2b4', y: [0.26, 0.6], a: 0.5 }, seed: 11, hills: [['#5a4a90', 0.68]] });
function village(b: ModelBuilder, x0: number, x1: number, z: number, lit = false) {
  const walls = ['#f6e6ce', '#f2c9a8', '#cfe0dc', '#f4dfa4', '#e9c4c4', '#dfe6ee'];
  const roofs = ['#b0543e', '#8f4a5c', '#4a6a86', '#a86a3a'];
  let i = 0;
  for (let x = x0; x < x1; x += 4.3) {
    house(b, [x, -0.1, z - (i % 2) * 0.7], { w: 3.9, h: 3.8 + ((i * 7) % 3) * 0.6, wall: walls[i % 6], roof: roofs[i % 4], door: ['#3f6a86', '#a8443e', '#4b8038', '#8a5fb8'][i % 4], seed: i + 2, lit });
    i++;
  }
}
export const JETTY_LONG = 34;
function steiger(o: { dusk?: boolean } = {}): Place {
  const b = new SetBuilder(true);
  const L = JETTY_LONG;
  planks(b, L + 10, 4.4, { x: L / 2 - 2, z: 0.6, along: 'z', n: 58, colors: ['#a57c54', '#97704a', '#b18a60', '#8f6a46'] });
  for (let x = -6; x < L + 3; x += 3.2) for (const z of [-1.5, 2.7]) b.cyl(0.19, 0.21, 2.8, { x, y: -0.5, z, color: '#6d5138', top: '#8a6a4a' });
  // the quay, with the village behind it
  b.box(L + 40, 2.2, 7, { x: L / 2, y: -1.25, z: -9, color: '#8d8794', top: '#b5aeb6', r: 0.1 });
  village(b, -12, L + 14, -11, o.dusk);
  // the red boathouse at the far left
  b.box(5.4, 4.2, 3.4, { x: -7.6, y: 2, z: -2.4, color: '#b8433a', top: '#c8554a', r: 0.05 });
  for (let i = 0; i < 9; i++) b.box(0.06, 4.2, 0.05, { x: -10 + i * 0.6, y: 2, z: -0.68, color: '#9a362e' });
  b.box(2.3, 3, 0.1, { x: -7.5, y: 1.5, z: -0.66, color: '#4a2a26' });
  const rs = new THREE.Shape();
  rs.moveTo(-3.1, 0);
  rs.lineTo(3.1, 0);
  rs.lineTo(0, 2.1);
  rs.closePath();
  b.shape(rs, 3.8, { x: -7.6, y: 4.1, z: -2.4, color: '#4f5870', bevel: 0.05 });
  const rnd = mulberry32(8);
  ([[2.4, -1.0], [3.3, -1.1], [9.6, -0.9], [15.8, -1.1], [16.6, -0.8], [22.2, -1.0], [28.6, -1.0]] as const).forEach(([x, z], i) => barrel(b, [x, 0, z], 0.85 + (i % 3) * 0.1, ['#8f5f38', '#7f5433', '#9a6a40'][i % 3]));
  for (const [x, z, r] of [[6.2, -1.0, 0.72], [13.2, -1.1, 0.8], [25.4, -1.1, 0.74]]) ropeCoil(b, [x, 0, z], r, 4);
  for (const [x, z] of [[11.6, -1.1], [19.4, -1.1], [31, -1.1]]) crate(b, [x, 0, z], 1.3, 0.9, 1, rnd() * 0.5);
  crate(b, [19.5, 0.92, -1.1], 1, 0.7, 0.8, 0.4, '#b88a58');
  for (const x of [5, 18, 30]) lampPost(b, [x, 0, -1.35], 4, 'street');
  const g = new THREE.Group();
  g.add(made(b));
  const boats = [
    [1, -4.4, '#e58a2b'],
    [8.4, -5, '#4b8038'],
    [15, -4.5, '#1f857f'],
    [21.6, -5, '#3a5599'],
    [28, -4.5, '#c8527e'],
  ].map(([x, z, c], i) => {
    const m = thing((k) => boat(k, [0, 0, 0], 1.25, c as string, i % 2 ? 0.12 : -0.1));
    m.position.set(x as number, -0.75, z as number);
    return m;
  });
  g.add(...boats);
  const far = thing((k) => {
    rock(k, [0, 0, 0], 4, 3, '#6d7290', '#9fa6bc', 0.5);
    tower(k, [0, 1, 0], 0.72);
  }, [L + 15, -1.2, -27]);
  g.add(far);
  const water = sea(L + 90, 40, o.dusk ? { deep: '#4a3f8c', shallow: '#a06aa8', shine: '#ffd9a0', path: 4 } : { deep: '#2c7cb4', shallow: '#5cc0cc', shine: '#ffffff' });
  water.mesh.position.set(L / 2, -1.05, 3);
  g.add(water.mesh);
  return {
    group: g,
    sky: o.dusk ? DUSK_SKY() : DAY_SKY(),
    mood: o.dusk ? 'dusk' : 'day',
    lamp: o.dusk ? [5, 4, -0.6] : undefined,
    view: { at: [1, 2.1, 0], w: 6.4, h: 6.8, pitch: 0.17 },
    spots: { begin: [0, 0, 0.9], boothuis: [-6.4, 0, 1], eind: [L, 0, 0.8] },
    parts: { far },
    update: (_, t) => {
      water.tick(t);
      boats.forEach((m, i) => {
        m.position.y = -0.75 + Math.sin(t * 1.1 + i * 1.6) * 0.09;
        m.rotation.z = Math.sin(t * 0.9 + i) * 0.035;
      });
    },
  };
}

/** market day */
export const MARKET = [
  ['#e0524a', ['#e9b56a', '#d99a4a', '#f2cf92']],
  ['#3f8fc0', ['#fff3c0', '#ffe48a']],
  ['#4b9a58', ['#f2a03a', '#d94f4a', '#8fbf4a']],
  ['#8a5fb8', ['#c9a0e6', '#f2b6cf', '#ffffff']],
  ['#e58a2b', ['#9fc0d4', '#c6dbe6']],
] as const;
function markt(): Place {
  const b = new SetBuilder(true);
  const L = 34;
  b.box(L + 30, 0.4, 26, { x: L / 2, y: -0.2, z: 2, color: '#b3a48f', top: '#d9c9ae', r: 0.05 });
  const rnd = mulberry32(2);
  for (let i = 0; i < 190; i++) b.cyl(0.3, 0.32, 0.05, { x: -8 + rnd() * (L + 16), y: 0.01, z: -3.5 + rnd() * 13, sz: 0.75, color: ['#c8b698', '#e2d4bb', '#bda988'][Math.floor(rnd() * 3)], seg: 7 });
  village(b, -10, L + 12, -7.6);
  for (let i = 0; i < 9; i++) {
    const [c, goods] = MARKET[i % 5];
    stall(b, [1 + i * 4, 0, -2.4], c, [...goods], i);
  }
  // little flags above it all
  for (let i = 0; i < 60; i++) {
    const x = -6 + i * 0.75;
    b.cone(0.17, 0.34, { x, y: 5.0 - Math.abs(((x + 100) % 6) - 3) * -0.14, z: -3.4, rx: Math.PI, sz: 0.25, seg: 4, color: ['#e0524a', '#ffd36e', '#4b9ad0', '#8ac47a', '#f29ac0'][i % 5] });
  }
  barrel(b, [3.4, 0, -1.2], 0.8);
  crate(b, [15, 0, -1.0], 1.2, 0.8, 0.9, 0.3);
  barrel(b, [23.2, 0, -1.2], 0.85);
  const g = new THREE.Group();
  g.add(made(b));
  return { group: g, sky: DAY_SKY(), mood: 'day', view: { at: [1, 2.1, 0], w: 6.4, h: 7, pitch: 0.2 }, spots: { begin: [0, 0, 1.4] }, parts: {} };
}

/** the quay on midsummer night */
function kade(): Place {
  const b = new SetBuilder();
  b.box(26, 1.4, 5, { y: -0.7, z: 2.6, color: '#7d7686', top: '#a59ca6', r: 0.1 });
  for (let i = 0; i < 16; i++) b.box(1.5, 0.14, 2.2, { x: -12 + i * 1.6, y: 0.02, z: 1.4 + (i % 2) * 0.1, color: i % 2 ? '#8f8694' : '#9b92a0', r: 0.06 });
  for (const x of [-4.6, 4.8]) {
    b.cyl(0.24, 0.3, 0.9, { x, y: 0.45, z: 0.7, color: '#3a3646', finish: 'satin' });
    b.sphere(0.32, { x, y: 0.95, z: 0.7, sy: 0.6, color: '#4a4658', finish: 'satin' });
  }
  const far = new SetBuilder(true);
  village(far, -22, 24, -24, true);
  const g = new THREE.Group();
  const f = made(far);
  f.position.y = -0.3;
  g.add(made(b), f);
  const water = sea(90, 42, { deep: '#1a2464', shallow: '#3b4a98', shine: '#7f8cd0', calm: 0.42, path: 1 });
  water.mesh.position.set(0, -0.9, -20);
  g.add(water.mesh);
  return {
    group: g,
    sky: sky({ stops: [[0, '#14194e'], [0.4, '#34388c'], [0.6, '#8a62a8'], [0.68, '#e59aa0'], [1, '#2a2f70']], stars: 170, seed: 14, moon: { x: 0.74, y: 0.2, r: 44 } }),
    mood: 'night',
    lamp: [0, 1.4, 1.2],
    view: { at: [0, 1.1, -1.6], w: 6.6, h: 7, pitch: 0.34 },
    spots: { kant: [0, 0.1, 1.2] },
    parts: {},
    update: (_, t) => water.tick(t),
  };
}

/* ---------------- sand and rocks ---------------- */

/** the warm rocks where they had breakfast */
function rotsen(): Place {
  const b = new SetBuilder();
  const warm = ['#b08a78', '#e9cfae'] as const;
  rock(b, [0, -2.62, 0.4], 5.6, 2, ...warm, 0.72);
  rock(b, [-4.9, -1.6, -2.6], 2.7, 5, ...warm, 0.9);
  rock(b, [5.0, -1.8, -2.4], 2.9, 7, ...warm, 0.96);
  rock(b, [4.3, -1.6, 3.0], 1.9, 9, ...warm, 0.7);
  for (const [x, z, s, c] of [[-2.9, 2.2, 1.3, '#ffb7a0'], [2.9, 2.4, 1.1, '#ffd9a0'], [3.4, 0.4, 1, '#f5a8c0']] as const) shell(b, [x, 0.02, z], s, c);
  for (let i = 0; i < 24; i++) b.cone(0.05, 0.5, { x: -4.8 + (i % 8) * 0.14, y: 0.85, z: -2.4 + Math.floor(i / 8) * 0.18, rz: (i % 5) * 0.08 - 0.16, color: '#7fa05a', seg: 5 });
  const g = new THREE.Group();
  g.add(made(b));
  const water = sea(80, 60, { deep: '#2a86bc', shallow: '#6cd0d0', shine: '#ffffff' });
  water.mesh.position.set(0, -2.1, -14);
  const far = thing((k) => tower(k, [0, 0, 0], 0.5), [-9, -1.8, -28]);
  g.add(water.mesh, far);
  return {
    group: g,
    sky: sky({ stops: [[0, '#4fa0e0'], [0.4, '#9fd6f2'], [0.62, '#fff0d0'], [1, '#bfe6e4']], sun: { x: 0.72, y: 0.2, r: 40 }, clouds: { n: 8, color: '#ffffff', y: [0.2, 0.56] }, seed: 15 }),
    mood: 'day',
    view: { at: [0, 1.5, 0], w: 7, h: 6.2, pitch: 0.24 },
    spots: { midden: [0, 0.02, 1], links: [-2.2, 0.02, 1], rechts: [2.2, 0.02, 1] },
    parts: {},
    update: (_, t) => water.tick(t),
  };
}
/** the beach in the evening, with the tide coming in */
function strand(): Place {
  const b = new SetBuilder(true);
  const L = 44;
  b.box(L + 40, 1, 46, { x: L / 2, y: -0.5, z: -12, color: '#c2a298', top: '#f0d8b8', r: 0.05 });
  const rnd = mulberry32(6);
  for (let i = 0; i < 26; i++) rock(b, [-8 + rnd() * (L + 12), -0.1, -8 + rnd() * 2.4], 0.7 + rnd() * 1.3, i, '#6d6484', '#a594a8', 0.8);
  for (let i = 0; i < 60; i++) b.sphere(0.06 + rnd() * 0.07, { x: -6 + rnd() * (L + 10), y: 0.02, z: -5 + rnd() * 7, sy: 0.5, color: ['#9a8a9c', '#e6d2c4', '#7f7690'][Math.floor(rnd() * 3)], seg: 7 });
  for (let i = 0; i < 12; i++) shell(b, [-3 + rnd() * L, 0.02, -4 + rnd() * 5], 0.9, ['#ffb7a0', '#f5d0b0', '#f0a8c0'][i % 3]);
  b.capsule(0.2, 2.4, { x: 9, y: 0.18, z: -5, rz: Math.PI / 2, ry: 0.4, color: '#8a7468' });
  const g = new THREE.Group();
  g.add(made(b));
  const water = sea(L + 60, 40, { deep: '#3a3a80', shallow: '#7c74b4', shine: '#ffe0c4', shore: 3.5, calm: 0.45 });
  water.mesh.position.set(L / 2, 0.14, 23.5);
  g.add(water.mesh);
  return {
    group: g,
    sky: DUSK_SKY(),
    mood: 'dusk',
    view: { at: [0, 0.8, -1], w: 7, h: 8, pitch: 0.62 },
    spots: { begin: [0, 0, 0] },
    parts: { water: water.mesh },
    update: (_, t) => water.tick(t),
  };
}
/** the outermost rocks, at high tide */
function klippen(): Place {
  const b = new SetBuilder();
  rock(b, [-2.2, -1.5, 0.6], 2.6, 3, '#565a80', '#8f92b0', 0.9);
  rock(b, [2.9, -1.9, -2.4], 1.7, 8, '#565a80', '#8f92b0', 1.1);
  rock(b, [-6, -1, -6], 3.4, 6, '#474a70', '#767aa0', 0.9);
  const g = new THREE.Group();
  g.add(made(b));
  const water = sea(70, 50, { deep: '#232a66', shallow: '#4d5aa0', shine: '#dfe6ff', path: 3, calm: 1.9 });
  water.mesh.position.set(0, -0.72, -10);
  g.add(water.mesh);
  return {
    group: g,
    sky: sky({ stops: [[0, '#171d58'], [0.4, '#3f4592'], [0.62, '#9a78b0'], [0.7, '#d8a0a8'], [1, '#39408a']], stars: 110, seed: 31, moon: { x: 0.66, y: 0.18, r: 58 }, clouds: { n: 8, color: '#8a86c0', y: [0.1, 0.5], a: 0.6 } }),
    mood: 'dusk',
    view: { at: [0.2, 1.1, -0.6], w: 7, h: 7, pitch: 0.14 },
    spots: { voor: [-2.2, 0, 0.9], ver: [2.9, 0, -2.4] },
    parts: {},
    update: (_, t) => water.tick(t),
  };
}

/* ---------------- the sleeping street ---------------- */

function straat(): Place {
  const b = new SetBuilder(true);
  b.box(60, 0.4, 4.4, { y: -0.2, z: -1.2, color: '#57546e', top: '#77738c', r: 0.03 });
  b.box(60, 0.3, 16, { y: -0.3, z: 8.6, color: '#3c3a54', top: '#4a4866' });
  b.box(60, 0.34, 0.3, { y: -0.12, z: 1.05, color: '#8f8ba4', r: 0.05 });
  for (let i = -18; i < 18; i++) b.box(1.5, 0.05, 0.04, { x: i * 1.6, y: 0.0, z: -0.4, color: '#66637c' });
  const walls = ['#6c5a7c', '#7a6470', '#5c6484', '#80705e', '#66587e'];
  for (let i = -5; i < 6; i++) house(b, [i * 4.9 + 0.6, 0, -5], { w: 4.6, h: 4.6 + (Math.abs(i) % 3) * 0.5, wall: walls[(i + 10) % 5], roof: ['#4a3550', '#3f4262', '#54404a'][(i + 9) % 3], door: ['#3f6a86', '#8a4a52', '#4b6a50'][(i + 9) % 3], seed: i + 40, lit: i === 1 || i === -3 });
  for (const x of [-9, 0.6, 10.2]) lampPost(b, [x, 0, 0.35], 5.2);
  b.cyl(0.42, 0.36, 1.1, { x: 5.2, y: 0.55, z: -0.9, color: '#4a6a58', top: '#5f8470', finish: 'satin' });
  b.cyl(0.48, 0.48, 0.12, { x: 5.2, y: 1.14, z: -0.9, color: '#3c5648', finish: 'satin' });
  for (const x of [-5.5, 7.6]) {
    b.box(1.1, 0.5, 0.5, { x, y: 0.25, z: -2.6, color: '#8a5a44', r: 0.05 });
    flowers(b, x - 0.45, x + 0.45, -2.75, -2.45, 9, ['#c9a0e0', '#e9b0c4', '#f0e0c0'], Math.round(x) + 20);
  }
  const g = new THREE.Group();
  g.add(made(b));
  for (const x of [-9, 0.6, 10.2]) {
    g.add(halo('#ffd48a', 4.6, [x, 5.3, 0.4], 0.5));
    const pool = new THREE.Mesh(new THREE.CircleGeometry(2.6, 36), new THREE.MeshBasicMaterial({ color: '#ffc976', transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending }));
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(x, 0.03, 0.4);
    g.add(pool);
  }
  const kist = thing((k) => chest(k, [0, 0, 0], 0, { skate: true }), [2.6, 0, 0.1], 'kist');
  const light = thing((k) => lantern(k, [0, 0, 0], 0.72), [3.2, 1.45, 0.1], 'lantaarn');
  kist.visible = light.visible = false;
  g.add(kist, light);
  return {
    group: g,
    sky: sky({ stops: NIGHT_SKY, stars: 170, seed: 44, moon: { x: 0.24, y: 0.16, r: 46 } }),
    mood: 'night',
    lamp: [0.6, 4.7, 1.2],
    view: { at: [0.8, 2.3, 0], w: 6.6, h: 7, pitch: 0.12 },
    spots: { paal: [-0.5, 0, 0.9], kist: [2.6, 0, 0.1] },
    parts: { kist, lantaarn: light },
  };
}

/** the same street, straight down the hill; the two halves keep following each other */
export const HILL = 44;
function helling(): Place {
  const g = new THREE.Group();
  const half = (seed: number) => {
    const b = new SetBuilder(true);
    b.box(6.4, 0.3, HILL, { y: -0.15, z: -HILL / 2, color: '#3c3a54', top: '#565372' });
    for (const s of [1, -1]) {
      b.box(2.6, 0.5, HILL, { x: 4.4 * s, y: -0.1, z: -HILL / 2, color: '#6a667e', top: '#8b879e' });
      b.box(0.24, 0.54, HILL, { x: 3.1 * s, y: -0.08, z: -HILL / 2, color: '#a19db4' });
      const walls = ['#6c5a7c', '#7a6470', '#5c6484', '#80705e', '#66587e'];
      for (let i = 0; i < 9; i++) house(b, [7.9 * s, 0.1, -2.4 - i * 4.9], { w: 4.7, h: 4.4 + ((i + seed) % 3) * 0.6, wall: walls[(i + seed) % 5], roof: ['#4a3550', '#3f4262', '#54404a'][(i + seed) % 3], door: ['#3f6a86', '#8a4a52', '#4b6a50'][(i * 2 + seed) % 3], seed: i + seed * 11, lit: (i + seed) % 4 === 0, ry: -s * Math.PI / 2 });
    }
    for (let i = 0; i < 9; i++) b.box(0.16, 0.02, 1.5, { y: 0.02, z: -2 - i * 4.9, color: '#8d89a8' });
    return made(b);
  };
  const a = half(0);
  const z = half(3);
  z.position.z = -HILL;
  g.add(a, z);
  const posts = new SetBuilder(true);
  for (let i = 0; i < 4; i++) lampPost(posts, [i % 2 ? 3.9 : -3.9, 0.12, -6 - i * 11], 5);
  const pa = made(posts);
  a.add(pa);
  z.add(pa.clone());
  for (const h of [a, z]) for (let i = 0; i < 4; i++) h.add(halo('#ffd48a', 4.4, [i % 2 ? 3.9 : -3.9, 5.2, -6 - i * 11], 0.5));
  return {
    group: g,
    sky: sky({ stops: NIGHT_SKY, stars: 170, seed: 45, moon: { x: 0.5, y: 0.2, r: 60 } }),
    mood: 'night',
    lamp: [0, 2.6, 0.4],
    view: { at: [0, 1.5, -3.4], w: 6.4, h: 8, pitch: 0.42 },
    spots: {},
    parts: { a, z },
  };
}

/* ---------------- the gallery of the tower, and the air ---------------- */

function omloop(): Place {
  const b = new SetBuilder();
  b.cyl(6.4, 6.0, 0.5, { y: -0.25, color: '#4a5578', top: '#66729a', seg: 50 });
  for (let i = 0; i < 22; i++) {
    const a = Math.PI * 0.5 + (i / 21) * Math.PI;
    b.cyl(0.055, 0.055, 1.7, { x: Math.cos(a + Math.PI / 2) * 6.0 * 1, y: 0.85, z: Math.sin(a + Math.PI / 2) * 6.0, color: '#2e364c' });
  }
  for (const y of [0.9, 1.7]) b.add(new THREE.TorusGeometry(6.0, 0.06, 8, 50, Math.PI), { y, rx: -Math.PI / 2, color: '#2e364c' });
  // the quilt, spread out with everybody on top
  const rnd = mulberry32(9);
  for (let x = 0; x < 8; x++) for (let z = 0; z < 5; z++) b.box(0.8, 0.07, 0.72, { x: -2.8 + x * 0.8, y: 0.05, z: -0.6 + z * 0.72, color: ['#3a5599', '#b8322e', '#e58a2b', '#4b8038', '#1f857f', '#c8527e', '#f0e6d2'][Math.floor(rnd() * 7)], r: 0.03, finish: 'fabric' });
  const g = new THREE.Group();
  g.add(made(b));
  return {
    group: g,
    sky: sky({ stops: [[0, '#0e1346'], [0.5, '#2c3488'], [0.72, '#6f5aac'], [1, '#c98ab0']], stars: 420, seed: 77, moon: { x: 0.8, y: 0.3, r: 40 } }),
    mood: 'night',
    lamp: [0, 3.4, 2.2],
    view: { at: [0, 2.4, 0], w: 7, h: 7.4, pitch: 0.1 },
    spots: { deken: [0, 0.1, 0.8] },
    parts: {},
  };
}
function lucht(o: 'mist' | 'zon' | 'avond' = 'zon'): Place {
  const g = new THREE.Group();
  return {
    group: g,
    sky:
      o === 'mist'
        ? sky({ stops: [[0, '#5a6a9c'], [0.5, '#8d97b8'], [1, '#c0c4d4']], stars: 40, clouds: { n: 18, color: '#dfe3ee', y: [0.05, 0.95], a: 0.5 }, seed: 51 })
        : o === 'avond'
          ? sky({ stops: [[0, '#3a2a7c'], [0.5, '#c0608c'], [1, '#ffc48a']], stars: 70, clouds: { n: 14, color: '#ffd0b8', y: [0.1, 0.95], a: 0.5 }, seed: 53 })
          : sky({ stops: [[0, '#3f8fd8'], [0.6, '#94d0f0'], [1, '#fff0d4']], clouds: { n: 15, color: '#ffffff', y: [0.08, 0.95], a: 0.7 }, seed: 52 }),
    mood: o === 'mist' ? 'mist' : o === 'avond' ? 'dusk' : 'day',
    view: { at: [0, 0, 0], w: 7, h: 12, pitch: 0 },
    spots: {},
    parts: {},
  };
}

/** the sea around the tower, seen from the lamp */
function baai(): Place {
  const b = new SetBuilder();
  const g = new THREE.Group();
  rock(b, [0, -0.6, 9.4], 4.6, 3, '#4a5078', '#8088a8', 0.5);
  g.add(made(b));
  const water = sea(80, 80, { deep: '#101a4c', shallow: '#24397c', shine: '#9fb4e6', calm: 0.7 });
  water.mesh.position.set(0, 0, -12);
  g.add(water.mesh);
  return { group: g, sky: sky({ stops: [[0, '#0d143e'], [1, '#2a3a78']], stars: 60, seed: 61 }), mood: 'night', view: { at: [0, 0, 0], w: 10.5, h: 19, pitch: 0.95 }, spots: {}, parts: {}, update: (_, t) => water.tick(t) };
}

/** the wall inside the tower, as high as you like */
function trap(): Place {
  const g = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const q = c.getContext('2d')!;
  q.fillStyle = '#b59a80';
  q.fillRect(0, 0, 256, 256);
  const rnd = mulberry32(5);
  for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) {
    const k = 0.86 + rnd() * 0.2;
    q.fillStyle = `rgb(${214 * k},${186 * k},${156 * k})`;
    q.beginPath();
    q.roundRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28, 6);
    q.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 26);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(16, 104), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
  wall.position.set(0, 46, -2.2);
  wall.receiveShadow = true;
  g.add(wall);
  const b = new SetBuilder();
  planks(b, 16, 10, { z: 2, colors: ['#94683f', '#88603a', '#9d7148'] });
  for (let i = 0; i < 9; i++) {
    const x = i % 2 ? 1.9 : -1.9, y = 5 + i * 9;
    b.box(1.7, 2.6, 0.3, { x, y, z: -2.05, color: '#e9dcc8', r: 0.3 });
    b.box(1.3, 2.2, 0.3, { x, y, z: -1.98, color: '#9fd4f0', top: '#dff2fb', r: 0.25, finish: 'glow' });
    b.box(0.09, 2.2, 0.34, { x, y, z: -1.95, color: '#8a5a36' });
    b.box(1.3, 0.09, 0.34, { x, y, z: -1.95, color: '#8a5a36' });
    b.box(1.9, 0.18, 0.7, { x, y: y - 1.36, z: -1.8, color: '#c9b49c', r: 0.05 });
  }
  for (let i = 0; i < 9; i++) lantern(b, [i % 2 ? -2.5 : 2.5, 7.5 + i * 9, -1.7], 0.7, '#c98a3a');
  g.add(made(b));
  for (let i = 0; i < 9; i++) g.add(halo('#ffc46a', 2.6, [i % 2 ? -2.5 : 2.5, 7.9 + i * 9, -1.4], 0.4));
  return { group: g, mood: 'warm', view: { at: [0, 2.2, 0], w: 6.4, h: 7.6, pitch: 0.1 }, spots: {}, parts: {} };
}
/** the masts in the harbour, with the moon far above */
function masten(): Place {
  const b = new SetBuilder(true);
  planks(b, 22, 4, { z: 0.6, along: 'z', n: 22, colors: ['#a57c54', '#97704a', '#b18a60'] });
  for (const [x, r] of [[-2.7, 0.2], [0.2, 0.26], [2.9, 0.2]] as const) {
    b.cyl(r * 0.6, r, 92, { x, y: 46, z: -1.4, color: '#8a6242', top: '#b08a60' });
    for (let y = 5; y < 88; y += 8) b.torus(r + 0.05, 0.05, { x, y: y + x, z: -1.4, rx: Math.PI / 2, color: '#e0c89a' });
  }
  for (let i = 0; i < 20; i++) {
    const y = 3 + i * 4.2, s = i % 2 ? 1 : -1;
    b.tube([v(-2.7 * s, y, -1.3), v(0, y + 1.1, -1.5), v(2.9 * s, y + 3.8, -1.3)], 0.035, { color: '#e6d2a4' });
  }
  barrel(b, [-3.4, 0, -0.5], 0.9);
  crate(b, [3.2, 0, -0.4], 1.3, 0.9, 1, 0.2);
  const g = new THREE.Group();
  g.add(made(b));
  const water = sea(90, 50, { deep: '#4a3f8c', shallow: '#a06aa8', shine: '#ffd9a0' });
  water.mesh.position.set(0, -1, -22);
  g.add(water.mesh);
  return { group: g, sky: sky({ stops: [[0, '#1f2370'], [0.4, '#5a4aa8'], [0.66, '#d07aa4'], [0.8, '#ffc08a'], [1, '#8a7cc0']], stars: 150, seed: 12, clouds: { n: 12, color: '#ffc8d0', y: [0.3, 0.75], a: 0.45 } }), mood: 'dusk', view: { at: [0, 2.2, 0], w: 6.6, h: 7.6, pitch: 0.1 }, spots: {}, parts: {}, update: (_, t) => water.tick(t) };
}
/** fronts of the village, one on top of the other up the hill */
function daken(): Place {
  const b = new SetBuilder(true);
  b.box(30, 0.4, 14, { y: -0.2, z: 2, color: '#b3a48f', top: '#d9c9ae' });
  const walls = ['#f6e6ce', '#f2c9a8', '#cfe0dc', '#f4dfa4', '#e9c4c4', '#dfe6ee'];
  const roofs = ['#b0543e', '#8f4a5c', '#4a6a86', '#a86a3a'];
  for (let r = 0; r < 7; r++) for (let i = -2; i <= 2; i++) house(b, [i * 4.3 + (r % 2) * 2.1, r * 5.2, -3.6 - r * 1.1], { w: 4, h: 4.2, wall: walls[(i + r * 2 + 12) % 6], roof: roofs[(i + r + 8) % 4], door: '#3f6a86', seed: r * 7 + i + 9 });
  // above the last roof there are only clouds
  for (let i = 0; i < 15; i++) {
    const x = [-3.4, 2.9, 0.4][i % 3] + Math.sin(i * 3) * 0.8, y = 41 + i * 3.6, s = 1 + (i % 4) * 0.22;
    for (const [q, h, r] of [[0, 0.4, 1], [-0.95, 0.12, 0.7], [1, 0.1, 0.66], [-0.4, 0.85, 0.58], [0.55, 0.8, 0.6], [1.6, -0.06, 0.38], [-1.6, -0.06, 0.4]]) b.sphere(r * s, { x: x + q * s, y: y + h * s, z: -5 - (i % 3) * 2, sz: 0.5, color: '#d4def4', top: '#ffffff', seg: 16 });
  }
  const g = new THREE.Group();
  g.add(made(b));
  return { group: g, sky: DAY_SKY(), mood: 'day', view: { at: [0, 2.2, 0], w: 6.6, h: 7.6, pitch: 0.1 }, spots: {}, parts: {} };
}

/* ---------------- places that are only in the animations ---------------- */

/** the dream world: clouds, lamps on strings and a moon he hung up himself */
function droom(): Place {
  const g = new THREE.Group();
  const puff = (k: ModelBuilder, [x, y, z]: At, s: number, seed: number, c = '#f4e9ff', top = '#ffffff') => {
    const rnd = mulberry32(seed);
    for (let i = 0; i < 7; i++) k.sphere((0.55 + rnd() * 0.4) * s, { x: x + (i - 3) * 0.55 * s, y: y + Math.sin((i / 6) * Math.PI) * 0.36 * s, z: z + (rnd() - 0.5) * 0.7 * s, sy: 0.72, color: c, top, finish: 'fabric', seg: 16 });
  };
  // his own cloud, with the cushion in the middle
  g.add(
    thing((k) => {
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4;
        const r = Math.sqrt(i / 26) * 3.9;
        k.sphere(0.95 + (i % 4) * 0.12, { x: Math.cos(a) * r, y: -0.62 - r * 0.07, z: 0.6 + Math.sin(a) * r * 0.66, sy: 0.66, color: '#d6c6f6', top: '#fffaff', finish: 'fabric', seg: 18 });
      }
      k.sphere(1.25, { y: 0.16, z: 0.7, sy: 0.3, color: '#8a5fb8', top: '#b58be0', finish: 'fabric', seg: 28 });
      k.torus(1.12, 0.07, { y: 0.18, z: 0.7, rx: Math.PI / 2, color: '#ffd98a', finish: 'fabric' });
      for (const a of [0.7, 2.4, 3.9, 5.5]) k.sphere(0.12, { x: Math.cos(a) * 1.25, y: 0.16, z: 0.7 + Math.sin(a) * 1.25, color: '#ffd98a', finish: 'fabric' });
    }),
  );
  const moon = thing((k) => {
    k.sphere(1.15, { color: '#ffe9ae', finish: 'glow', seg: 30 });
    for (const [x, y, r] of [[0.3, 0.4, 0.2], [-0.4, 0.1, 0.26], [0.16, -0.42, 0.16]] as const) k.sphere(r, { x, y, z: 1.06 - Math.hypot(x, y) * 0.42, sz: 0.16, color: '#ffd68a', finish: 'glow' });
    k.cyl(0.025, 0.025, 5, { y: 3.6, color: '#ffffff' });
  }, [2.1, 5.2, -4]);
  moon.add(halo('#ffe9b0', 5.4, [0, 0, 0.2], 0.55));
  g.add(moon);
  const clouds = new THREE.Group();
  ([[-3.4, 4.3, -5, 1], [3.6, 2.5, -7, 1.25], [-1.2, 6.8, -8, 0.9], [-5.2, 1.3, -6, 1.3], [5.6, 6.2, -9, 1.1], [0.6, 1.1, -10, 1.5]] as const).forEach(([x, y, z, s], i) => {
    const c = thing((k) => puff(k, [0, 0, 0], s, i + 3, i % 2 ? '#ffd9ec' : '#dcd2ff'), [x, y, z]);
    clouds.add(c);
  });
  g.add(clouds);
  const sheep = new THREE.Group();
  [[-2.5, 0.1, -0.2, 0.7], [-3.2, 0, 1.3, 1.0], [2.9, 0.05, 0, -0.8]].forEach(([x, y, z, ry], n) => {
    const s = thing((k) => {
      for (let i = 0; i < 12; i++) k.sphere(0.27, { x: Math.cos(i * 2.4) * 0.3, y: 0.62 + Math.sin(i * 1.7) * 0.2, z: Math.sin(i * 2.4) * 0.38, color: '#eee6fb', top: '#ffffff', finish: 'fabric', seg: 12 });
      k.sphere(0.24, { y: 0.74, z: 0.62, sz: 0.9, color: '#5a4a78', finish: 'fabric' });
      for (const e of [1, -1]) {
        k.sphere(0.05, { x: 0.1 * e, y: 0.79, z: 0.82, color: '#ffffff', finish: 'glow', seg: 8 });
        k.sphere(0.1, { x: 0.26 * e, y: 0.78, z: 0.56, sy: 0.5, color: '#5a4a78', finish: 'fabric', seg: 10 });
        for (const q of [0.24, -0.24]) k.cyl(0.055, 0.05, 0.36, { x: 0.17 * e, y: 0.18, z: q, color: '#5a4a78' });
      }
      k.sphere(0.17, { y: 0.98, z: 0.5, color: '#ffffff', finish: 'fabric', seg: 10 });
    }, [x, y, z]);
    s.rotation.y = ry;
    s.userData.n = n;
    sheep.add(s);
  });
  g.add(sheep);
  // stars on strings
  g.add(
    thing((k) => {
      ([[-2.6, 6.4, -3], [-0.7, 5.5, -4], [0.6, 7.2, -5], [4.2, 7.0, -4], [-4.4, 7.5, -5]] as const).forEach(([x, y, z]) => {
        k.cyl(0.014, 0.014, 5, { x, y: y + 2.5, z, color: '#ffffff' });
        k.sphere(0.13, { x, y, z, color: '#fff1b8', finish: 'glow', seg: 10 });
        for (let i = 0; i < 5; i++) k.cone(0.08, 0.2, { x: x + Math.cos((i / 5) * TAU + 0.314) * 0.16, y: y + Math.sin((i / 5) * TAU + 0.314) * 0.16, z, rz: (i / 5) * TAU + 0.314 - Math.PI / 2, color: '#ffe28a', finish: 'glow', seg: 6 });
      });
    }),
  );
  return {
    group: g,
    low: '#ffe2cc',
    sky: sky({ stops: [[0, '#2c1f78'], [0.4, '#6a4cc0'], [0.66, '#d58ad0'], [0.84, '#ffc2c4'], [1, '#ffe2cc']], stars: 210, seed: 5 }),
    mood: 'dusk',
    view: { at: [0, 2.7, 0], w: 6.6, h: 8, pitch: 0.06 },
    spots: { kussen: [0, 0.42, 0.7] },
    parts: { clouds, moon, sheep },
  };
}
/** the blue patch, so close that you can count the threads */
function lap(): Place {
  const g = new THREE.Group();
  const cloth = thing((k) => {
    k.box(16, 0.3, 16, { y: -0.15, color: '#3f63b4', top: '#4f78cc', finish: 'fabric', r: 0.1 });
    for (let i = -20; i <= 20; i++) k.box(0.03, 0.02, 16, { x: i * 0.4, y: 0.005, color: '#4269bc', finish: 'fabric' });
    for (let i = -20; i <= 20; i++) k.box(16, 0.02, 0.03, { z: i * 0.4, y: 0.008, color: '#5c86d8', finish: 'fabric' });
  });
  const marks = new THREE.Group();
  const geo = new THREE.CapsuleGeometry(0.06, 0.3, 4, 8);
  const mat = new THREE.MeshBasicMaterial({ color: '#fffdf4', toneMapped: false });
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU + r * 0.2;
      const m = new THREE.Mesh(geo, mat);
      const R = 1.5 + r * 1.35;
      m.position.set(Math.cos(a) * R, 0.07, Math.sin(a) * R - 0.4);
      m.rotation.set(Math.PI / 2, 0, a);
      marks.add(m);
    }
  const water = sea(60, 50, { deep: '#14256a', shallow: '#3c68bc', shine: '#ffffff', calm: 2.2 });
  water.mesh.position.set(0, -3, -8);
  g.add(cloth, marks, water.mesh);
  return {
    group: g,
    sky: sky({ stops: [[0, '#0d1240'], [0.5, '#26398c'], [1, '#4f78cc']], stars: 240, seed: 15 }),
    mood: 'night',
    lamp: [1.6, 2.6, 2.4],
    view: { at: [0, 0.5, 0.2], w: 4.6, h: 5.6, pitch: 0.75 },
    spots: {},
    parts: { cloth, marks, water: water.mesh },
    update: (_, t) => water.tick(t),
  };
}
/** the very top of the village, where the weathercock lives */
function nok(): Place {
  const b = new SetBuilder();
  for (const s of [1, -1]) b.box(9, 0.22, 3.4, { y: -1.0, z: 1.38 * s, rx: 0.72 * s, color: '#6e3a4c', top: '#8a4a58', r: 0.04 });
  for (let r = 0; r < 4; r++) for (let i = 0; i < 15; i++) b.capsule(0.2, 0.36, { x: -4.3 + i * 0.62 + (r % 2) * 0.3, y: -0.02 - r * 0.5, z: 0.52 + r * 0.58, rx: 0.72 + Math.PI / 2, sz: 0.5, color: (i + r) % 3 ? '#9c5262' : '#864456', finish: 'satin' });
  b.capsule(0.2, 9, { y: 0.02, rz: Math.PI / 2, color: '#74384a', finish: 'satin' });
  const far = new SetBuilder(true);
  village(far, -20, 20, -17, true);
  const f = made(far);
  f.position.y = -7.2;
  const g = new THREE.Group();
  g.add(made(b), f);
  const water = sea(90, 40, { deep: '#1a2464', shallow: '#3b4a98', shine: '#ffe6b0', path: 2 });
  water.mesh.position.set(0, -9, -42);
  g.add(water.mesh);
  return {
    group: g,
    sky: sky({ stops: [[0, '#14194e'], [0.4, '#3b3d94'], [0.6, '#9a6ab0'], [0.72, '#f0a59a'], [1, '#3b4a98']], stars: 170, seed: 27, moon: { x: 0.58, y: 0.44, r: 46 } }),
    mood: 'dusk',
    lamp: [-1.6, 2.4, 2.6],
    view: { at: [0.2, 1.7, 0], w: 6, h: 6.4, pitch: 0.06 },
    spots: {},
    parts: {},
    update: (_, t) => water.tick(t),
  };
}

export const SETS = {
  trap,
  masten,
  daken,
  kamer,
  onderbed,
  tuin,
  eilanden,
  toren: () => toren(),
  torendag: () => toren({ day: true }),
  ambrose: () => ambrose(),
  regen: () => ambrose({ rain: true }),
  steiger: () => steiger(),
  steigeravond: () => steiger({ dusk: true }),
  markt,
  kade,
  rotsen,
  strand,
  klippen,
  straat,
  helling,
  omloop,
  mist: () => lucht('mist'),
  lucht: () => lucht('zon'),
  avondlucht: () => lucht('avond'),
  baai,
  droom,
  lap,
  nok,
} satisfies Record<string, () => Place>;
export type SetName = keyof typeof SETS;
export { rockTop };
