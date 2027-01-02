/**
 * The six games as little toys, for in the dream bubbles on the start screen.
 * Every toy fits in a ball with a radius of about 0.4 around its own middle.
 */
import * as THREE from 'three';
import { ModelBuilder, heartShape, starShape } from '../three/builder';
import type { GameId } from '../config/games';

/** a tiny Dudley to sit in or on things: just his head */
const headOf = (b: ModelBuilder, x: number, y: number, z: number, s: number) => {
  b.sphere(s, { x, y, z, sy: 0.88, color: '#1d1826', top: '#3a3048', finish: 'satin', seg: 18 });
  for (const k of [-1, 1]) {
    b.cone(s * 0.4, s * 0.8, { x: x + k * s * 0.56, y: y + s * 0.92, z, rz: -k * 0.24, color: '#1d1826', top: '#3a3048', finish: 'satin', seg: 10 });
    b.sphere(s * 0.3, { x: x + k * s * 0.4, y: y + s * 0.1, z: z + s * 0.82, sz: 0.5, color: '#ffc648', finish: 'gloss', seg: 14 });
    b.sphere(s * 0.18, { x: x + k * s * 0.4, y: y + s * 0.1, z: z + s * 0.96, sz: 0.5, color: '#120d18', finish: 'gloss', seg: 12 });
    b.sphere(s * 0.07, { x: x + k * s * 0.4 + s * 0.07, y: y + s * 0.2, z: z + s * 1.04, color: '#ffffff', finish: 'glow', seg: 8 });
  }
};
const puff = (b: ModelBuilder, x: number, y: number, z: number, s: number, low = '#d9c2ff', high = '#ffffff') => {
  for (const [dx, dy, r] of [[-1, 0, 0.62], [-0.35, 0.26, 0.8], [0.4, 0.22, 0.76], [1.02, -0.02, 0.58]]) b.sphere(r * s, { x: x + dx * s, y: y + dy * s, z, sy: 0.8, color: low, top: high, finish: 'fabric', seg: 14 });
};

export interface Toy {
  group: THREE.Group;
  /** a part of it that moves by itself */
  move?: (t: number) => void;
}

function golf(): Toy {
  const b = new ModelBuilder(true);
  // a little green island with a red and white rim
  b.cyl(0.36, 0.25, 0.14, { y: -0.25, color: '#a8623d', top: '#d98f5a', seg: 28, finish: 'satin' });
  b.cyl(0.375, 0.36, 0.05, { y: -0.17, color: '#46b84f', top: '#a6ee6a', seg: 32, finish: 'fabric' });
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    b.sphere(0.047, { x: Math.cos(a) * 0.365, y: -0.135, z: Math.sin(a) * 0.365, color: i % 2 ? '#ffffff' : '#ff3f63', finish: 'gloss', seg: 10 });
  }
  // the basket and its flag
  b.cyl(0.075, 0.075, 0.012, { x: 0.13, y: -0.142, z: -0.08, color: '#4a2260', seg: 18 });
  b.torus(0.08, 0.018, { x: 0.13, y: -0.138, z: -0.08, rx: Math.PI / 2, color: '#f0b35e', seg: 20, finish: 'satin' });
  b.cyl(0.011, 0.011, 0.46, { x: 0.13, y: 0.09, z: -0.08, color: '#fff6dc', seg: 8, finish: 'gloss' });
  b.sphere(0.025, { x: 0.13, y: 0.33, z: -0.08, color: '#ffd45c', finish: 'gloss', seg: 10 });
  const flag = new THREE.Shape();
  flag.moveTo(0, 0.09);
  flag.lineTo(0.21, 0);
  flag.lineTo(0, -0.09);
  b.shape(flag, 0.012, { x: 0.138, y: 0.22, z: -0.08, color: '#ff4f86', top: '#ff9a4a', finish: 'satin', bevel: 0.004 });
  headOf(b, -0.19, -0.02, -0.14, 0.11);
  const group = b.build('toy');
  const wb = new ModelBuilder(true);
  wb.sphere(0.085, { color: '#ef3d84', top: '#ff9cc6', finish: 'fabric', seg: 18 });
  for (const [rx, ry] of [[0, 0], [0.9, 0.4], [1.7, 1.1], [0.5, 1.8]]) wb.torus(0.083, 0.009, { rx, ry, color: '#ffd3e6', seg: 22, finish: 'fabric' });
  const ball = wb.build('ball');
  group.add(ball);
  group.rotation.set(0.42, -0.25, 0);
  return {
    group,
    move: (t) => {
      // it rolls to the basket, and drops in
      const u = (t * 0.42) % 1;
      const k = Math.min(1, u / 0.62);
      const e = k * (2 - k);
      ball.position.set(-0.17 + 0.3 * e, -0.06 - Math.max(0, u - 0.6) * 1.1, 0.2 - 0.28 * e);
      ball.rotation.set(-e * 3, 0, -e * 4);
      ball.scale.setScalar(u > 0.66 ? Math.max(0.001, 1 - (u - 0.66) * 9) : u < 0.07 ? u / 0.07 : 1);
    },
  };
}

function jump(): Toy {
  const b = new ModelBuilder(true);
  const steps: [number, number, string][] = [[-0.16, -0.28, '#ff9fc8'], [0.17, -0.07, '#8fd0ff'], [-0.13, 0.14, '#ffe08a']];
  for (const [x, y, c] of steps) {
    puff(b, x, y, 0, 0.1);
    b.box(0.26, 0.035, 0.14, { x, y: y + 0.085, color: c, r: 0.016, finish: 'satin' });
  }
  const group = b.build('toy');
  const cb = new ModelBuilder(true);
  headOf(cb, 0, 0, 0, 0.1);
  const cat = cb.build('cat');
  const sb = new ModelBuilder(true);
  sb.shape(starShape(0.085, 0.04), 0.03, { color: '#ffd45c', finish: 'gloss', bevel: 0.012 });
  const star = sb.build('star');
  star.position.set(0.17, 0.29, 0);
  group.add(cat, star);
  return {
    group,
    move: (t) => {
      // up the three little clouds, and all over again
      const k = (t * 0.9) % 3;
      const i = Math.floor(k);
      const u = k - i;
      const [ax, ay] = steps[i];
      const [bx, by] = i < 2 ? steps[i + 1] : [0.17, 0.2];
      cat.position.set(ax + (bx - ax) * u, ay + 0.19 + (by - ay) * u + Math.sin(u * Math.PI) * 0.08, 0.06);
      cat.rotation.z = Math.sin(u * Math.PI * 2) * 0.2;
      cat.scale.setScalar(i === 2 ? 1 - Math.max(0, u - 0.7) * 3 : i === 0 ? Math.min(1, 0.2 + u * 5) : 1);
      star.rotation.y = t * 1.8;
    },
  };
}

function wars(): Toy {
  const b = new ModelBuilder(true);
  b.capsule(0.12, 0.34, { rz: Math.PI / 2, color: '#ff4f97', top: '#ffb0d2', finish: 'gloss' });
  b.box(0.2, 0.035, 0.76, { x: 0.05, y: 0.0, color: '#ffb92e', top: '#ffe58a', r: 0.016, finish: 'gloss' });
  b.box(0.11, 0.03, 0.34, { x: -0.3, y: 0.04, color: '#ffb92e', top: '#ffe58a', r: 0.013, finish: 'gloss' });
  b.box(0.12, 0.17, 0.03, { x: -0.3, y: 0.12, color: '#8a55e6', top: '#b891ff', r: 0.013, finish: 'gloss' });
  b.shape(heartShape(0.08), 0.012, { x: -0.02, y: -0.01, z: 0.115, color: '#ffffff', bevel: 0.005, finish: 'gloss' });
  b.sphere(0.045, { x: 0.32, color: '#fff3c0', finish: 'gloss', seg: 12 });
  // he looks at you while he flies
  headOf(b, 0.02, 0.18, 0.02, 0.1);
  const group = b.build('toy');
  const prop = new THREE.Mesh(new THREE.CircleGeometry(0.19, 20), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }));
  prop.position.x = 0.335;
  prop.rotation.y = Math.PI / 2;
  group.add(prop);
  return {
    group,
    move: (t) => {
      group.rotation.set(0.2 + Math.sin(t * 1.7) * 0.16, -0.5 + Math.sin(t * 0.8) * 0.18, Math.sin(t * 1.3) * 0.12);
      prop.material.opacity = 0.34 + Math.sin(t * 40) * 0.12;
    },
  };
}

function sort(): Toy {
  const b = new ModelBuilder(true);
  b.box(0.74, 0.07, 0.24, { y: -0.3, color: '#f07fae', top: '#ffd0e2', r: 0.028, finish: 'satin' });
  b.box(0.74, 0.05, 0.2, { y: -0.0, color: '#f07fae', top: '#ffd0e2', r: 0.02, finish: 'satin' });
  for (const s of [-1, 1]) b.box(0.055, 0.38, 0.17, { x: s * 0.35, y: -0.14, color: '#d9588c', top: '#ff9fc2', r: 0.02, finish: 'satin' });
  const layers = [['#2f9bff', '#2f9bff', '#ffd21f', '#ffd21f'], ['#ff3a66', '#ff3a66', '#ff3a66', '#ff3a66'], ['#7fd42a', '#a457ff', '#a457ff', '#ff8b22']];
  layers.forEach((cols, i) => {
    const x = (i - 1) * 0.22;
    cols.forEach((color, k) => b.cyl(0.068, 0.068, 0.105, { x, y: -0.2 + k * 0.105, color, seg: 14, finish: 'gloss' }));
    // the glass: only where it shines, so that the colours stay bright
    for (const [s, w] of [[-1, 0.013], [1, 0.008]]) b.box(w, 0.44, 0.012, { x: x + s * 0.052, y: 0.0, z: 0.058, color: '#ffffff', finish: 'glow', r: 0.004 });
    b.cyl(0.074, 0.074, 0.03, { x, y: -0.255, color: '#ffffff', seg: 14, finish: 'gloss' });
    b.torus(0.084, 0.017, { x, y: 0.25, rx: Math.PI / 2, color: '#ffffff', seg: 18, finish: 'gloss' });
  });
  headOf(b, 0, 0.32, 0, 0.09);
  const group = b.build('toy');
  group.rotation.set(0.14, -0.3, 0);
  return { group };
}

function blocks(): Toy {
  const b = new ModelBuilder(true);
  const cube = (x: number, y: number, color: string, top: string, ry = 0, mark = true) => {
    b.box(0.25, 0.25, 0.25, { x, y, ry, color, top, r: 0.055, seg: 3, finish: 'gloss' });
    if (mark) b.shape(heartShape(0.11), 0.012, { x: x + Math.sin(ry) * 0.128, y: y + 0.005, z: Math.cos(ry) * 0.128, ry, color: '#ffffff', finish: 'gloss', bevel: 0.006 });
  };
  cube(-0.265, -0.2, '#ff3f7d', '#ff94b8');
  cube(0, -0.2, '#2f8bff', '#8cc6ff');
  cube(0.265, -0.2, '#18bf98', '#86f0d0');
  cube(-0.135, 0.065, '#ffb41f', '#ffe07a');
  cube(0.135, 0.065, '#9a4dff', '#cfa6ff');
  const group = b.build('toy');
  const tb = new ModelBuilder(true);
  tb.box(0.24, 0.24, 0.24, { color: '#ff7a2e', top: '#ffb887', r: 0.055, seg: 3, finish: 'gloss' });
  tb.shape(starShape(0.075, 0.035), 0.012, { z: 0.122, color: '#ffffff', finish: 'gloss', bevel: 0.006 });
  const top = tb.build('top');
  group.add(top);
  group.rotation.set(0.2, -0.32, 0);
  return {
    group,
    move: (t) => {
      // the last one hops, and lands exactly right
      const u = (t * 0.55) % 1;
      const hop = u < 0.4 ? Math.sin((u / 0.4) * Math.PI) : 0;
      top.position.set(0, 0.325 + hop * 0.12, 0);
      top.rotation.y = u < 0.4 ? (u / 0.4) * Math.PI * 0.5 : 0;
      const land = u >= 0.4 && u < 0.55 ? Math.sin(((u - 0.4) / 0.15) * Math.PI) : 0;
      top.scale.set(1 + land * 0.1, 1 - land * 0.16, 1 + land * 0.1);
    },
  };
}

function fridge(): Toy {
  const b = new ModelBuilder(true);
  // open at the front, the light is on
  b.box(0.46, 0.68, 0.04, { z: -0.14, color: '#38b390', top: '#86ecd0', r: 0.018, finish: 'gloss' });
  for (const s of [-1, 1]) b.box(0.045, 0.72, 0.32, { x: s * 0.23, color: '#38b390', top: '#86ecd0', r: 0.02, finish: 'gloss' });
  for (const s of [-1, 1]) b.box(0.5, 0.045, 0.32, { y: s * 0.345, color: s > 0 ? '#86ecd0' : '#38b390', r: 0.02, finish: 'gloss' });
  b.box(0.42, 0.64, 0.02, { z: -0.115, color: '#fff2c4', top: '#ffffff', finish: 'glow', r: 0.005 });
  for (const y of [-0.1, 0.12]) b.box(0.42, 0.02, 0.24, { y, color: '#dff6ff', r: 0.006, finish: 'satin' });
  // the door, wide open
  b.box(0.045, 0.72, 0.36, { x: 0.33, z: 0.27, ry: 0.5, color: '#4fc7a4', top: '#a3f6de', r: 0.02, finish: 'gloss' });
  b.box(0.03, 0.16, 0.28, { x: 0.3, y: -0.16, z: 0.27, ry: 0.5, color: '#eafcff', r: 0.012 });
  // something nice on every shelf
  b.cyl(0.055, 0.06, 0.13, { x: -0.13, y: 0.2, color: '#ffffff', top: '#dff0ff', seg: 14, finish: 'gloss' });
  b.sphere(0.06, { x: 0, y: 0.19, z: 0.02, color: '#e02f4f', top: '#ff7a8c', finish: 'gloss', seg: 14 });
  b.cone(0.075, 0.1, { x: 0.13, y: 0.18, color: '#f0a020', top: '#ffdf70', finish: 'satin', seg: 5 });
  b.box(0.15, 0.1, 0.12, { x: -0.11, y: -0.035, color: '#ff8fbd', top: '#ffd3e6', r: 0.02, finish: 'satin' });
  b.sphere(0.028, { x: -0.11, y: 0.035, color: '#e02f4f', finish: 'gloss', seg: 10 });
  b.cyl(0.05, 0.05, 0.16, { x: 0.1, y: -0.005, color: '#ff9a2e', top: '#ffd070', seg: 14, finish: 'gloss' });
  b.sphere(0.09, { x: -0.1, y: -0.24, color: '#4fae3a', top: '#a5e06a', finish: 'fabric', seg: 14 });
  headOf(b, 0.1, -0.23, 0.02, 0.085);
  const group = b.build('toy');
  group.rotation.set(0.12, -0.4, 0);
  return { group };
}

/** in the order in which they come by */
export const TOYS: { game: GameId; glow: string; make: () => Toy }[] = [
  { game: 'pawgolf', glow: '#ffa6cf', make: golf },
  { game: 'dreamwars', glow: '#ffd06a', make: wars },
  { game: 'colorsort', glow: '#8fc6ff', make: sort },
  { game: 'dudleyjump', glow: '#c9a6ff', make: jump },
  { game: 'fridgedreams', glow: '#8ff5d4', make: fridge },
  { game: 'dreamblocks', glow: '#ffb48a', make: blocks },
];
