/**
 * Fridge Dreams — what the eight places look like (storages.ts says what goes
 * in them). One cell = 1 unit; (0,0) is the bottom-left corner inside, z = 0
 * the front of the shelves. Everything here is built once per level and merged
 * into a few meshes, so a market stall costs a phone as little as a fridge.
 */
import * as THREE from 'three';
import { ModelBuilder, heartShape, roundRectShape, starShape } from '../../three/builder';
import { tint } from '../dreamrooms/items/kit';
import { DEPTH } from './models';
import type { Bay, BayKind } from './logic';
import { SHELF } from './levels';
import type { StorageId } from './storages';
import { BROWN, GOLD, LEAF, LEAF_D, PINK, RED, W as WHITE, disc, icon, leafShape, pawIcon, type B } from './parts';

/** thickness of the cabinet */
export const WALL = 0.34;
export const BACK = -DEPTH - 0.12;
const D = DEPTH + 0.5;
const MID_Z = -D / 2 + 0.06;
const PI = Math.PI;

export interface Look {
  body: string;
  dark: string;
  trim: string;
  inner: string;
  accent: string;
}
const look = (body: string, dark: string, trim: string, inner: string, accent: string): Look => ({ body, dark, trim, inner, accent });

/** every world has its own colours for every place */
const LOOKS: Record<StorageId, Look[]> = {
  fridge: [
    look('#6fdcbb', '#35a888', '#ffffff', '#bcd9ee', '#ff7fae'),
    look('#ffc24f', '#e08a22', '#fff8ea', '#c6dcea', '#4bb062'),
    look('#ff86b8', '#d64c87', '#ffffff', '#c4d6f0', '#ffc62e'),
    look('#6fa8ff', '#3869d0', '#ffffff', '#bfd6f2', '#ff7a48'),
    look('#a8284a', '#6a122c', '#f3cf7a', '#cbd3ea', '#f3cf7a'),
  ],
  pantry: [
    look('#e2a566', '#a96c3a', '#fff0d2', '#e8c797', '#ff7fae'),
    look('#f5cf74', '#c28f38', '#fffaf0', '#eed6a8', '#ff8a5c'),
    look('#f6a5c2', '#c96a92', '#ffffff', '#f0d2b0', '#7ac6e8'),
    look('#74abdc', '#3c72ae', '#fff3dc', '#e8cda6', '#ff9a4f'),
    look('#8a5594', '#50305f', '#f3cf7a', '#d2ac80', '#f3cf7a'),
  ],
  market: [
    look('#cf9259', '#96602f', '#ffffff', '#dcb78a', '#ee4f5c'),
    look('#cf9259', '#96602f', '#ffffff', '#dcb78a', '#3fae6a'),
    look('#d79c6a', '#9c6338', '#ffffff', '#e4c096', '#ff7fae'),
    look('#c08a5a', '#87572f', '#ffffff', '#d6b286', '#3f8ff0'),
    look('#8a5a3c', '#5a3622', '#fff1cf', '#b98f66', '#8a5af0'),
  ],
  bakery: [
    look('#ffb3cf', '#e47ba6', '#ffffff', '#fff0dc', '#ff7fae'),
    look('#a9e3cd', '#63b89a', '#ffffff', '#fff2dd', '#ff9a4f'),
    look('#cdb6ff', '#9479dc', '#ffffff', '#fff0e2', '#ffc62e'),
    look('#ffd9a0', '#e2a052', '#ffffff', '#fff4e2', '#3fa7c8'),
    look('#9c2f58', '#611837', '#f3cf7a', '#f6dfd0', '#f3cf7a'),
  ],
  icecart: [
    look('#9fe3f5', '#56b4d6', '#ffffff', '#e2f6ff', '#ff7fae'),
    look('#ffd97a', '#e9a93a', '#ffffff', '#fff5dc', '#ff6f7f'),
    look('#ffb1d2', '#e673a6', '#ffffff', '#ffeef6', '#5fbdf0'),
    look('#b6f0c8', '#63c08a', '#ffffff', '#eafff0', '#ff8f4f'),
    look('#5d6fd0', '#36418f', '#f3cf7a', '#d4dcff', '#f3cf7a'),
  ],
  drinks: [
    look('#ff6a5f', '#c83a3a', '#ffffff', '#cfe3f5', '#ffd23a'),
    look('#3fb0e8', '#1f79b4', '#ffffff', '#d2e6f5', '#ffd23a'),
    look('#a57bff', '#6e47d0', '#ffffff', '#d5def8', '#6fe0c0'),
    look('#3fbf98', '#1f8a6a', '#ffffff', '#cfe8ea', '#ff9a4f'),
    look('#41366f', '#251c49', '#f3cf7a', '#bfcaea', '#f3cf7a'),
  ],
  hamper: [
    look('#deab6b', '#a9743c', '#8a4f2c', '#ffd9dc', '#ff5f72'),
    look('#deab6b', '#a9743c', '#8a4f2c', '#ffeebf', '#f2a62e'),
    look('#e8bd86', '#b9854c', '#a8583c', '#ffe0ee', '#ff6fa6'),
    look('#d2a064', '#9a6a36', '#6f3f28', '#d6e8ff', '#3f86e8'),
    look('#b98552', '#7a4f2a', '#5a2f3c', '#eadcff', '#8a5af0'),
  ],
  lunch: [
    look('#ffa45f', '#e2702c', '#ffffff', '#fff1d8', '#4fc39a'),
    look('#ffd24f', '#e39f22', '#ffffff', '#fffbe2', '#ff7fae'),
    look('#ff8fc0', '#d9558f', '#ffffff', '#fff0f6', '#6fb8ff'),
    look('#e2413f', '#9c1f2c', '#ffe9c2', '#fbe6d2', '#2a2038'),
    look('#8f7bff', '#5a45c8', '#f3cf7a', '#ece6ff', '#f3cf7a'),
  ],
};
export const lookOf = (s: StorageId, world: number) => LOOKS[s][world];

const shine = (c: string) => (c === '#f3cf7a' ? ('metal' as const) : ('gloss' as const));

interface Cabinet {
  /** everything around the shelves */
  frame(b: B, W: number, H: number, L: Look): void;
  /** how far the top (where the cat sits) is above the shelves */
  top: number;
  /** two doors, or a front that rolls down from the top */
  front: 'doors' | 'shutter';
  /** one door (hinge at x = 0, it reaches to -s·w) or the whole shutter (from y = 0 down) */
  leaf(b: B, w: number, h: number, L: Look, s: number): void;
  /** strips of light along the sides (not outside, there is a sun) */
  lamps: string | null;
  /** wooden shelves instead of glass and plastic */
  wood?: boolean;
}

/* ---------------- shared pieces ---------------- */

function box(b: B, W: number, H: number, L: Look, finish: 'gloss' | 'satin' = 'gloss') {
  const cy = H / 2;
  for (const s of [-1, 1]) b.box(WALL, H + WALL * 2, D, { x: W / 2 + s * (W / 2 + WALL / 2), y: cy, z: MID_Z, color: L.dark, top: L.body, r: 0.12, seg: 3, finish });
  b.box(W + WALL * 2 + 0.06, WALL + 0.1, D + 0.06, { x: W / 2, y: H + WALL / 2 + 0.05, z: MID_Z, color: L.body, r: 0.16, seg: 3, finish });
  b.box(W + WALL * 2 + 0.06, WALL + 0.12, D + 0.06, { x: W / 2, y: -WALL / 2 - 0.16, z: MID_Z, color: L.dark, r: 0.14, seg: 3, finish });
  b.box(W + 0.1, H + 0.1, 0.1, { x: W / 2, y: cy, z: BACK, color: L.inner, r: 0 });
}
function seal(b: B, W: number, H: number, L: Look) {
  const f = L.trim === '#f3cf7a' ? 'metal' : 'satin';
  for (const s of [-1, 1]) b.box(0.08, H + 0.1, 0.1, { x: W / 2 + s * (W / 2 + 0.03), y: H / 2, z: 0.03, color: L.trim, r: 0.03, finish: f });
  b.box(W + 0.14, 0.08, 0.1, { x: W / 2, y: H + 0.03, z: 0.03, color: L.trim, r: 0.03, finish: f });
}
const feet = (b: B, W: number, color: string, r = 0.18) => {
  for (const s of [-1, 1]) b.cyl(r, r * 1.25, 0.24, { x: W / 2 + s * (W / 2 - 0.25), y: -WALL - 0.31, z: -0.35, color, seg: 14 });
};
/** upright boards against the back wall */
function boards(b: B, W: number, H: number, color: string) {
  const n = Math.max(3, Math.round(W / 0.9));
  for (let i = 1; i < n; i++) b.box(0.035, H, 0.03, { x: (W * i) / n, y: H / 2, z: BACK + 0.065, color: tint(color, -0.12), r: 0 });
}
/** a round sign on the middle of the top edge */
function sign(b: B, W: number, H: number, L: Look, draw: (x: number, y: number, z: number) => void) {
  const y = H + WALL / 2 + 0.08;
  b.cyl(0.4, 0.4, 0.1, { x: W / 2, y, z: 0.2, rx: PI / 2, color: L.trim, finish: shine(L.trim), seg: 28 });
  b.cyl(0.33, 0.33, 0.12, { x: W / 2, y, z: 0.2, rx: PI / 2, color: '#fff9ec', finish: 'satin', seg: 26 });
  draw(W / 2, y, 0.27);
}
/** striped cloth hanging over the front, with a scalloped edge; the cat sits on it */
function awning(b: B, W: number, H: number, a: string, c: string) {
  const w = W + WALL * 2 + 0.5;
  const n = Math.max(7, Math.round(w / 0.62) | 1);
  const s = w / n;
  for (let i = 0; i < n; i++) {
    const x = W / 2 - w / 2 + s * (i + 0.5);
    const col = i % 2 ? c : a;
    b.box(s + 0.004, 0.09, 3.1, { x, y: H + 0.74, z: -1.05, rx: 0.2, color: col, r: 0.02, finish: 'fabric' });
    b.box(s + 0.004, 0.24, 0.07, { x, y: H + 0.36, z: 0.49, color: tint(col, -0.03), r: 0.02, finish: 'fabric' });
    b.cyl(s / 2, s / 2, 0.07, { x, y: H + 0.25, z: 0.49, rx: PI / 2, color: tint(col, -0.05), finish: 'fabric', seg: 14 });
  }
}
/** the snow of a freezer part */
function drift(m: B, b: Bay, under: number) {
  for (let i = 0; i < b.w * 3; i++) m.sphere(0.17 + ((i * 7) % 5) * 0.04, { x: b.x + 0.15 + (i / (b.w * 3)) * (b.w - 0.1), y: b.y + 0.02, z: -DEPTH + 0.08 + ((i * 5) % 3) * 0.05, sy: 0.7, sz: 0.5, color: '#ffffff', finish: 'satin', seg: 9 });
  for (let k = 0; k < 3; k++) m.box(0.045, 0.27, 0.03, { x: b.x + b.w - 0.24, y: b.y - under / 2, z: 0.1, rz: (k * PI) / 3, color: '#ffffff', r: 0.01, sx: 0.8, sy: 0.72 });
}
function littleLeaf(m: B, b: Bay, under: number) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.1);
  s.bezierCurveTo(0.1, -0.05, 0.08, 0.07, 0, 0.11);
  s.bezierCurveTo(-0.08, 0.07, -0.1, -0.05, 0, -0.1);
  m.shape(s, 0.02, { x: b.x + b.w - 0.24, y: b.y - under / 2, z: 0.1, rz: -0.6, color: '#ffffff', bevel: 0 });
}
/** a smooth door with a white inside and a bar to pull */
function plainDoor(b: B, w: number, h: number, L: Look, s: number) {
  const x = (-s * w) / 2;
  b.box(w - 0.03, h, 0.34, { x, z: 0.17, color: L.dark, top: L.body, r: 0.13, seg: 3, finish: 'gloss' });
  b.box(w - 0.3, h - 0.3, 0.06, { x, z: 0, color: '#ffffff', r: 0.02 });
  b.capsule(0.09, h * 0.3, { x: -s * (w - 0.34), z: 0.5, y: 0.2, color: L.trim, finish: 'metal' });
  for (const e of [-1, 1]) b.cyl(0.06, 0.06, 0.2, { x: -s * (w - 0.34), y: 0.2 + e * h * 0.14, z: 0.4, rx: PI / 2, color: L.trim, finish: 'metal', seg: 10 });
}
/** a striped blind with a bar at the bottom */
function blind(b: B, w: number, h: number, a: string, c: string) {
  const n = Math.max(5, Math.round(w / 0.72) | 1);
  const s = w / n;
  for (let i = 0; i < n; i++) b.box(s + 0.004, h, 0.1, { x: -w / 2 + s * (i + 0.5), y: -h / 2, z: 0.3, color: i % 2 ? c : a, r: 0.015, finish: 'fabric' });
}

/* ---------------- the places ---------------- */

export const CABINETS: Record<StorageId, Cabinet> = {
  fridge: {
    top: WALL + 0.1,
    front: 'doors',
    lamps: '#fffbe6',
    frame(b, W, H, L) {
      box(b, W, H, L);
      seal(b, W, H, L);
      b.box(W * 0.6, 0.1, 0.14, { x: W / 2, y: -WALL / 2 - 0.13, z: 0.12, color: L.trim, r: 0.04, finish: 'metal' });
      feet(b, W, '#4a3a5c');
    },
    leaf(b, w, h, L, s) {
      plainDoor(b, w, h, L, s);
      const x = (-s * w) / 2;
      if (s < 0) {
        b.shape(heartShape(0.62), 0.09, { x: x + 0.05, y: h * 0.27, z: 0.38, rz: 0.12, color: '#ff5f92', finish: 'gloss', bevel: 0.04 });
        b.box(0.9, 0.7, 0.03, { x: x - 0.1, y: -h * 0.05, z: 0.36, rz: -0.06, color: '#fffdf4', r: 0.02 });
        b.box(0.7, 0.42, 0.02, { x: x - 0.1, y: -h * 0.03, z: 0.38, rz: -0.06, color: '#c9e6ff', r: 0.01 });
        b.sphere(0.11, { x: x - 0.12, y: -h * 0.045, z: 0.39, sz: 0.2, color: '#2a2038', seg: 12 });
        for (const e of [-1, 1]) b.cone(0.05, 0.1, { x: x - 0.12 + e * 0.07, y: -h * 0.045 + 0.11, z: 0.39, sz: 0.3, color: '#2a2038', seg: 4 });
        b.sphere(0.07, { x: x - 0.1, y: -h * 0.05 + 0.34, z: 0.4, color: L.accent, finish: 'gloss', seg: 10 });
      } else {
        b.shape(starShape(0.34, 0.16), 0.09, { x, y: h * 0.3, z: 0.38, rz: -0.2, color: '#ffd23a', finish: 'gloss', bevel: 0.04 });
        pawIcon(b, x + 0.12, h * 0.1, 0.37, 1.1, '#ffffff');
        b.shape(roundRectShape(0.8, 0.5, 0.1), 0.05, { x: x + 0.05, y: -h * 0.14, z: 0.37, rz: 0.08, color: L.accent, bevel: 0.02 });
        for (let i = 0; i < 3; i++) b.box(0.5 - i * 0.1, 0.045, 0.02, { x: x + 0.05, y: -h * 0.14 + 0.12 - i * 0.12, z: 0.42, rz: 0.08, color: '#ffffff', r: 0 });
      }
    },
  },

  pantry: {
    top: WALL + 0.24,
    front: 'doors',
    lamps: null,
    wood: true,
    frame(b, W, H, L) {
      box(b, W, H, L, 'satin');
      boards(b, W, H, L.inner);
      // a cornice with a row of little blocks, and a plinth
      b.box(W + WALL * 2 + 0.34, 0.16, D + 0.3, { x: W / 2, y: H + WALL + 0.16, z: MID_Z, color: tint(L.body, 0.05), r: 0.07, seg: 3, finish: 'satin' });
      const n = Math.round((W + WALL * 2) / 0.5);
      for (let i = 0; i < n; i++) b.box(0.24, 0.12, 0.1, { x: -WALL + ((W + WALL * 2) * (i + 0.5)) / n, y: H + WALL * 0.72, z: 0.13, color: L.trim, r: 0.03, finish: L.trim === '#f3cf7a' ? 'metal' : 'satin' });
      for (const s of [-1, 1]) b.box(0.07, H, 0.06, { x: W / 2 + s * (W / 2 + WALL / 2), y: H / 2, z: 0.1, color: L.trim, r: 0.03, finish: L.trim === '#f3cf7a' ? 'metal' : 'satin' });
      b.box(W + WALL * 2 + 0.2, 0.2, D + 0.16, { x: W / 2, y: -WALL - 0.12, z: MID_Z, color: tint(L.dark, -0.05), r: 0.05, finish: 'satin' });
      feet(b, W, tint(L.dark, -0.12), 0.2);
    },
    leaf(b, w, h, L, s) {
      const x = (-s * w) / 2;
      b.box(w - 0.03, h, 0.24, { x, z: 0.13, color: L.dark, top: L.body, r: 0.07, seg: 2, finish: 'satin' });
      for (const [y, k] of [[h * 0.24, 0.42], [-h * 0.24, 0.42]]) {
        b.box(w * 0.74, h * k, 0.05, { x, y, z: 0.26, color: tint(L.body, 0.07), r: 0.05, finish: 'satin' });
        b.box(w * 0.6, h * (k - 0.07), 0.05, { x, y, z: 0.28, color: tint(L.body, -0.05), r: 0.04, finish: 'satin' });
      }
      b.shape(heartShape(0.55), 0.05, { x, y: h * 0.26, z: 0.31, color: L.accent, bevel: 0.02, finish: 'gloss' });
      icon(b, leafShape(0.6), x, -h * 0.22, 0.31, LEAF, { rz: s * 0.5 });
      b.sphere(0.14, { x: -s * (w - 0.24), y: 0, z: 0.36, color: GOLD, finish: 'metal', seg: 14 });
    },
  },

  market: {
    top: 0.92,
    front: 'shutter',
    lamps: null,
    wood: true,
    frame(b, W, H, L) {
      const cy = H / 2;
      // four posts, a plank floor and a back wall of boards
      for (const s of [-1, 1]) for (const z of [-0.12, -DEPTH - 0.1]) b.box(0.28, H + 1, 0.28, { x: W / 2 + s * (W / 2 + 0.18), y: cy + 0.12, z, color: L.dark, top: L.body, r: 0.05, finish: 'satin' });
      for (const s of [-1, 1]) b.box(0.1, H, DEPTH, { x: W / 2 + s * (W / 2 + 0.1), y: cy, z: -DEPTH / 2, color: tint(L.body, -0.04), r: 0.02, finish: 'satin' });
      b.box(W + 0.6, 0.34, D, { x: W / 2, y: -0.24, z: MID_Z, color: L.body, top: tint(L.body, 0.06), r: 0.05, finish: 'satin' });
      b.box(W + 0.1, H + 0.3, 0.1, { x: W / 2, y: cy + 0.1, z: BACK, color: L.inner, r: 0 });
      boards(b, W, H + 0.2, L.inner);
      awning(b, W, H, L.accent, L.trim);
      // little lamps under the cloth
      const n = Math.round(W / 0.9);
      for (let i = 0; i <= n; i++) b.sphere(0.075, { x: 0.1 + ((W - 0.2) * i) / n, y: H + 0.07, z: 0.3, color: '#fff1b0', finish: 'glow', seg: 8 });
      for (const s of [-1, 1]) b.box(0.42, 0.3, 0.42, { x: W / 2 + s * (W / 2 + 0.1), y: -0.54, z: -0.3, color: L.dark, r: 0.04, finish: 'satin' });
    },
    leaf(b, w, h, L) {
      blind(b, w, h, L.accent, L.trim);
      b.cyl(0.62, 0.62, 0.1, { y: -h * 0.42, z: 0.36, rx: PI / 2, color: '#fff9ec', finish: 'satin', seg: 30 });
      b.sphere(0.36, { y: -h * 0.42 - 0.05, z: 0.42, sz: 0.3, color: RED, finish: 'gloss', seg: 18 });
      icon(b, leafShape(0.34), 0.14, -h * 0.42 + 0.36, 0.44, LEAF, { rz: -0.8 });
      b.box(w + 0.1, 0.16, 0.2, { y: -h + 0.06, z: 0.32, color: L.dark, r: 0.05, finish: 'satin' });
    },
  },

  bakery: {
    top: WALL + 0.16,
    front: 'shutter',
    lamps: '#fff1c4',
    frame(b, W, H, L) {
      box(b, W, H, L);
      seal(b, W, H, L);
      // icing that drips from the top, with sprinkles
      const w = W + WALL * 2 + 0.1;
      b.box(w, 0.16, D + 0.12, { x: W / 2, y: H + WALL + 0.07, z: MID_Z, color: '#fffaf2', r: 0.07, seg: 3, finish: 'gloss' });
      const n = Math.round(w / 0.44);
      for (let i = 0; i < n; i++) {
        const x = W / 2 - w / 2 + (w * (i + 0.5)) / n;
        if (Math.abs(x - W / 2) < 0.42) continue;
        b.capsule(0.13, [0.05, 0.16, 0.09, 0.2][i % 4], { x, y: H + WALL - 0.02 - [0.02, 0.07, 0.04, 0.09][i % 4], z: 0.13, color: '#fffaf2', finish: 'gloss' });
        b.box(0.09, 0.03, 0.03, { x: x + 0.05, y: H + WALL + 0.08, z: 0.18, rz: i * 1.3, color: ['#ff7fae', '#ffd23a', '#6fd0ff', '#8fe38a'][i % 4], r: 0 });
      }
      sign(b, W, H - 0.06, L, (x, y, z) => {
        b.lathe([[0, -0.2], [0.09, -0.2], [0.14, 0], [0, 0]], { x, y, z: z - 0.02, sz: 0.4, color: BROWN, seg: 12 });
        b.sphere(0.16, { x, y: y + 0.03, z, sy: 0.75, sz: 0.4, color: PINK, finish: 'gloss', seg: 14 });
        b.sphere(0.05, { x, y: y + 0.16, z: z + 0.02, color: RED, finish: 'gloss', seg: 8 });
      });
      feet(b, W, L.trim === '#ffffff' ? tint(L.dark, -0.1) : GOLD, 0.17);
    },
    leaf(b, w, h, L) {
      blind(b, w, h, tint(L.body, 0.04), '#fff6ea');
      b.cyl(0.8, 0.8, 0.1, { y: -h * 0.42, z: 0.36, rx: PI / 2, color: '#fffaf2', finish: 'satin', seg: 32 });
      b.lathe([[0, -0.42], [0.24, -0.42], [0.36, 0], [0, 0]], { y: -h * 0.42 - 0.05, z: 0.42, sz: 0.3, color: BROWN, seg: 14 });
      b.sphere(0.42, { y: -h * 0.42 + 0.06, z: 0.42, sy: 0.7, sz: 0.3, color: PINK, finish: 'gloss', seg: 18 });
      b.sphere(0.26, { y: -h * 0.42 + 0.28, z: 0.44, sy: 0.7, sz: 0.3, color: tint(PINK, 0.08), finish: 'gloss', seg: 14 });
      b.sphere(0.11, { y: -h * 0.42 + 0.48, z: 0.46, color: RED, finish: 'gloss', seg: 10 });
      b.box(w + 0.1, 0.16, 0.2, { y: -h + 0.06, z: 0.32, color: L.dark, r: 0.05, finish: 'gloss' });
    },
  },

  icecart: {
    top: 0.92,
    front: 'shutter',
    lamps: '#eafaff',
    frame(b, W, H, L) {
      const cy = H / 2;
      for (const s of [-1, 1]) b.box(WALL, H + WALL + 0.1, D, { x: W / 2 + s * (W / 2 + WALL / 2), y: cy - 0.12, z: MID_Z, color: L.dark, top: L.body, r: 0.12, seg: 3, finish: 'gloss' });
      b.box(W + WALL * 2 + 0.06, WALL + 0.14, D + 0.06, { x: W / 2, y: -WALL / 2 - 0.16, z: MID_Z, color: L.body, r: 0.16, seg: 3, finish: 'gloss' });
      b.box(W + 0.1, H + 0.3, 0.1, { x: W / 2, y: cy + 0.1, z: BACK, color: L.inner, r: 0 });
      seal(b, W, H, L);
      awning(b, W, H, L.accent === '#f3cf7a' ? '#7f8fea' : L.accent, L.trim === '#f3cf7a' ? '#fff1cf' : '#ffffff');
      // it is a cart, so it rolls
      for (const s of [-1, 1]) {
        const x = W / 2 + s * (W / 2 - 0.55);
        b.torus(0.33, 0.07, { x, y: -WALL - 0.17, z: 0.22, color: '#4a3a5c', finish: 'satin', seg: 24 });
        b.cyl(0.1, 0.1, 0.12, { x, y: -WALL - 0.17, z: 0.24, rx: PI / 2, color: GOLD, finish: 'metal', seg: 14 });
        for (let k = 0; k < 4; k++) b.box(0.05, 0.62, 0.05, { x, y: -WALL - 0.17, z: 0.22, rz: (k * PI) / 4, color: L.trim, r: 0.015, finish: shine(L.trim) });
      }
    },
    leaf(b, w, h, L) {
      blind(b, w, h, L.body, tint(L.body, 0.13));
      const y = -h * 0.44;
      b.cyl(0.85, 0.85, 0.1, { y, z: 0.36, rx: PI / 2, color: '#ffffff', finish: 'satin', seg: 32 });
      b.cone(0.3, 0.72, { y: y - 0.3, z: 0.42, rx: PI, sz: 0.3, color: '#e8a852', seg: 14 });
      for (const [x, dy, c] of [[-0.17, 0.14, PINK], [0.17, 0.14, '#fff0c0'], [0, 0.38, '#8fe0c8']] as const) b.sphere(0.24, { x, y: y + dy, z: 0.44, sz: 0.4, color: c, finish: 'gloss', seg: 14 });
      b.box(w + 0.1, 0.16, 0.2, { y: -h + 0.06, z: 0.32, color: L.dark, r: 0.05, finish: 'gloss' });
    },
  },

  drinks: {
    top: WALL + 0.1,
    front: 'doors',
    lamps: '#eaf6ff',
    frame(b, W, H, L) {
      box(b, W, H, L);
      seal(b, W, H, L);
      sign(b, W, H, L, (x, y, z) => {
        b.lathe([[0, -0.19], [0.1, -0.19], [0.13, 0.12], [0, 0.12]], { x, y, z: z - 0.02, sz: 0.4, color: '#ff8a2e', finish: 'gloss', seg: 12 });
        b.box(0.035, 0.28, 0.03, { x: x + 0.05, y: y + 0.15, z: z + 0.02, rz: -0.25, color: RED, r: 0.01 });
        b.sphere(0.07, { x: x - 0.1, y: y + 0.13, z: z + 0.02, sz: 0.4, color: '#ffe23a', finish: 'gloss', seg: 9 });
      });
      // a grille at the bottom, where the cold comes from
      for (let i = 0; i < 3; i++) b.box(W * 0.5, 0.045, 0.05, { x: W / 2, y: -0.2 - i * 0.09, z: 0.13, color: tint(L.dark, -0.12), r: 0.01 });
      feet(b, W, '#3a3148');
    },
    leaf(b, w, h, L, s) {
      const x = (-s * w) / 2;
      // a glass door in a frame
      for (const e of [-1, 1]) b.box(0.26, h, 0.26, { x: x + e * (w / 2 - 0.15), z: 0.14, color: L.dark, top: L.body, r: 0.08, finish: 'gloss' });
      for (const e of [-1, 1]) b.box(w - 0.04, 0.32, 0.26, { x, y: e * (h / 2 - 0.16), z: 0.14, color: L.body, r: 0.08, finish: 'gloss' });
      b.box(w - 0.4, h - 0.5, 0.06, { x, z: 0.12, color: '#dff3ff', r: 0.02, finish: 'glass' });
      for (const [q, k] of [[-0.18, 0.5], [0.06, 0.34]]) b.box(0.09, h * k, 0.02, { x: x + q * w, y: h * 0.08, z: 0.17, rz: -0.32, color: '#ffffff', finish: 'glass', r: 0.01 });
      b.capsule(0.08, h * 0.26, { x: -s * (w - 0.3), y: 0, z: 0.42, color: L.trim, finish: 'metal' });
      if (s < 0) for (let k = 0; k < 3; k++) b.box(0.09, 0.72, 0.04, { x, y: h * 0.27, z: 0.18, rz: (k * PI) / 3, color: '#8fd0ff', r: 0.03 });
      else b.shape(starShape(0.36, 0.17), 0.05, { x, y: h * 0.27, z: 0.18, rz: 0.2, color: L.accent, finish: 'gloss', bevel: 0.03 });
    },
  },

  hamper: {
    top: WALL + 0.12,
    front: 'doors',
    lamps: null,
    wood: true,
    frame(b, W, H, L) {
      const cy = H / 2;
      const w = W + WALL * 2;
      b.box(W + 0.1, H + 0.1, 0.1, { x: W / 2, y: cy, z: BACK, color: L.inner, r: 0 });
      // checked cloth on the inside
      const nx = Math.round(W / 0.55);
      const ny = Math.round(H / 0.55);
      for (let i = 0; i < nx; i += 2) b.box(W / nx, H, 0.02, { x: (W * (i + 0.5)) / nx, y: cy, z: BACK + 0.06, color: tint(L.inner, -0.06), r: 0 });
      for (let i = 0; i < ny; i += 2) b.box(W, H / ny, 0.02, { x: W / 2, y: (H * (i + 0.5)) / ny, z: BACK + 0.065, color: tint(L.inner, -0.045), r: 0 });
      // woven sides: bundles of willow around the opening
      for (const s of [-1, 1]) b.box(WALL * 0.8, H + 0.3, D, { x: W / 2 + s * (W / 2 + WALL / 2), y: cy, z: MID_Z, color: L.dark, r: 0.08, finish: 'satin' });
      b.box(w, WALL * 0.8, D, { x: W / 2, y: H + WALL / 2, z: MID_Z, color: L.body, r: 0.1, finish: 'satin' });
      b.box(w, WALL + 0.1, D, { x: W / 2, y: -WALL / 2 - 0.13, z: MID_Z, color: L.dark, r: 0.08, finish: 'satin' });
      const rows = Math.round(H / 0.3);
      for (const s of [-1, 1]) for (let i = 0; i <= rows; i++) b.capsule(0.1, 0.14, { x: W / 2 + s * (W / 2 + WALL / 2), y: (H * i) / rows, z: 0.1 + (i % 2) * 0.03, rz: PI / 2 + s * 0.2, color: i % 2 ? L.body : tint(L.body, 0.07), finish: 'satin' });
      const cols = Math.round(w / 0.34);
      for (const [y, k] of [[H + WALL / 2 + 0.03, 1], [-WALL / 2 - 0.12, 0]]) for (let i = 0; i < cols; i++) b.capsule(0.11, 0.18, { x: W / 2 - w / 2 + (w * (i + 0.5)) / cols, y, z: 0.1 + (i % 2) * 0.03, rz: PI / 2 + (k ? 0.35 : -0.35), color: i % 2 ? L.body : tint(L.body, 0.07), finish: 'satin' });
      // leather straps
      for (const s of [-1, 1]) {
        b.box(0.22, 0.5, 0.07, { x: W / 2 + s * W * 0.3, y: H + WALL / 2, z: 0.21, color: L.trim, r: 0.04, finish: 'satin' });
        b.torus(0.09, 0.025, { x: W / 2 + s * W * 0.3, y: H + WALL / 2 - 0.1, z: 0.26, color: GOLD, finish: 'metal', seg: 14 });
      }
      feet(b, W, L.dark, 0.16);
    },
    leaf(b, w, h, L, s) {
      const x = (-s * w) / 2;
      b.box(w - 0.06, h, 0.18, { x, z: 0.1, color: L.dark, r: 0.08, finish: 'satin' });
      const cols = Math.max(4, Math.round(w / 0.42));
      const rows = Math.round(h / 0.3);
      for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) b.box(w / cols - 0.02, 0.27, 0.09, { x: x - w / 2 + (w * (i + 0.5)) / cols, y: -h / 2 + (h * (r + 0.5)) / rows, z: 0.2 + ((i + r) % 2) * 0.045, color: (i + r) % 2 ? L.body : tint(L.body, -0.07), r: 0.06, finish: 'satin' });
      b.box(w * 0.72, h * 0.34, 0.05, { x, y: h * 0.12, z: 0.3, color: L.accent, r: 0.04, finish: 'fabric' });
      for (let i = 0; i < 3; i++) b.box(w * 0.72, 0.13, 0.02, { x, y: h * 0.12 + (i - 1) * h * 0.11, z: 0.33, color: '#ffffff', r: 0, finish: 'fabric' });
      b.box(0.9, 0.26, 0.09, { x: -s * (w - 0.3), y: -h * 0.2, z: 0.32, color: L.trim, r: 0.06, finish: 'satin' });
      b.cyl(0.11, 0.11, 0.06, { x: -s * (w - 0.16), y: -h * 0.2, z: 0.39, rx: PI / 2, color: GOLD, finish: 'metal', seg: 14 });
    },
  },

  lunch: {
    top: WALL + 0.12,
    front: 'doors',
    lamps: null,
    frame(b, W, H, L) {
      const cy = H / 2;
      const w = W + WALL * 2 + 0.1;
      // one big soft box with round corners
      for (const s of [-1, 1]) b.box(WALL + 0.06, H + WALL * 1.6, D, { x: W / 2 + s * (W / 2 + WALL / 2), y: cy, z: MID_Z, color: L.body, r: 0.18, seg: 4, finish: 'satin' });
      for (const [y, c] of [[H + WALL / 2 + 0.03, L.body], [-WALL / 2 - 0.13, L.dark]] as const) b.box(w, WALL + 0.12, D + 0.04, { x: W / 2, y, z: MID_Z, color: c, r: 0.2, seg: 4, finish: 'satin' });
      b.box(W + 0.1, H + 0.1, 0.1, { x: W / 2, y: cy, z: BACK, color: L.inner, r: 0 });
      for (let i = 0; i < Math.round(W * H * 0.42); i++) b.cyl(0.09, 0.09, 0.02, { x: ((i * 0.618) % 1) * (W - 0.4) + 0.2, y: ((i * 0.377 + 0.13) % 1) * (H - 0.4) + 0.2, z: BACK + 0.06, rx: PI / 2, color: tint(L.inner, -0.05), seg: 10 });
      // the rim, the clips
      for (const s of [-1, 1]) b.box(0.1, H + 0.12, 0.12, { x: W / 2 + s * (W / 2 + 0.05), y: cy, z: 0.05, color: L.trim, r: 0.04, finish: shine(L.trim) });
      b.box(W + 0.2, 0.1, 0.12, { x: W / 2, y: H + 0.05, z: 0.05, color: L.trim, r: 0.04, finish: shine(L.trim) });
      for (const s of [-1, 1]) b.box(0.6, 0.3, 0.14, { x: W / 2 + s * W * 0.32, y: H + WALL / 2 + 0.06, z: 0.12, color: L.accent, r: 0.07, finish: shine(L.accent) });
      pawIcon(b, W / 2, H + WALL / 2 + 0.04, 0.1, 0.55, L.trim);
      for (const s of [-1, 1]) b.box(0.6, 0.16, 0.7, { x: W / 2 + s * (W / 2 - 0.4), y: -WALL - 0.2, z: -0.5, color: tint(L.dark, -0.1), r: 0.06, finish: 'satin' });
    },
    leaf(b, w, h, L, s) {
      const x = (-s * w) / 2;
      b.box(w - 0.03, h, 0.34, { x, z: 0.17, color: L.dark, top: L.body, r: 0.16, seg: 4, finish: 'satin' });
      b.box(w - 0.34, h - 0.4, 0.05, { x, z: 0.35, color: tint(L.body, 0.07), r: 0.05, finish: 'satin' });
      b.box(0.4, 0.8, 0.16, { x: -s * (w - 0.14), y: 0, z: 0.4, color: L.accent, r: 0.09, finish: shine(L.accent) });
      if (s < 0) {
        pawIcon(b, x, h * 0.1, 0.39, 1.8, L.trim);
      } else {
        // a name label
        b.shape(roundRectShape(w * 0.62, 0.7, 0.14), 0.04, { x, y: h * 0.12, z: 0.38, color: '#ffffff', bevel: 0.015 });
        for (let i = 0; i < 2; i++) b.box(w * (0.42 - i * 0.12), 0.07, 0.02, { x, y: h * 0.12 + 0.12 - i * 0.22, z: 0.43, color: '#8f86b8', r: 0.01 });
      }
      for (const [q, r, c] of [[-0.2, -0.24, PINK], [0.2, -0.3, '#ffd23a']] as const) b.shape(starShape(0.22, 0.1), 0.04, { x: x + q * w, y: h * r, z: 0.38, rz: q, color: c, bevel: 0.02, finish: 'gloss' });
    },
  },
};

/* ---------------- shelves, crates and ice ---------------- */

const BACKS: Partial<Record<BayKind, [string, string]>> = { freezer: ['#7fb8f2', '#b9dcff'], drawer: ['#a9d495', '#cdeabf'], door: ['#e6c6da', '#f6e2ee'] };
const LIPS: Partial<Record<BayKind, string>> = { freezer: '#5fb2f5', drawer: '#7ccb6a' };

/** one compartment, with everything that says what it is for */
export function buildBay(m: ModelBuilder, b: Bay, W: number, place: StorageId, L: Look) {
  const wood = !!CABINETS[place].wood;
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const plain = b.kind === 'shelf' || (wood && b.kind === 'door');
  // the back: coloured by what may go there; wood and cloth show through on plain shelves
  if (!(wood && plain)) {
    const [c, top] = BACKS[b.kind] ?? [L.inner, tint(L.inner, 0.1)];
    m.box(b.w + 0.02, b.h + 0.02, 0.06, { x: cx, y: cy, z: BACK + 0.09, color: c, top, r: 0 });
  }
  const board = wood ? tint(L.body, 0.04) : '#f5f8ff';
  const panel = b.kind === 'freezer' ? '#d5ecff' : board;
  const pf = wood ? ('satin' as const) : ('gloss' as const);
  if (b.x > 0.02) m.box(0.09, b.h + SHELF * 0.6, DEPTH, { x: b.x - 0.06, y: cy - 0.02, z: -DEPTH / 2, color: panel, r: 0.03, finish: 'satin' });
  if (b.x + b.w < W - 0.02) m.box(0.09, b.h + SHELF * 0.6, DEPTH, { x: b.x + b.w + 0.06, y: cy - 0.02, z: -DEPTH / 2, color: panel, r: 0.03, finish: 'satin' });
  // the floor, with a lip at the front
  const floor = b.kind === 'freezer' ? '#e3f3ff' : b.kind === 'drawer' ? '#e9f9df' : wood ? tint(L.body, 0.09) : '#f3f8ff';
  m.box(b.w + 0.04, 0.09, DEPTH, { x: cx, y: b.y - 0.05, z: -DEPTH / 2, color: floor, r: 0.02, finish: pf });
  const lip = LIPS[b.kind] ?? (b.kind === 'door' ? L.accent : wood ? tint(L.dark, 0.06) : L.trim);
  const under = b.y < 0.02 ? 0.12 : SHELF * 0.82;
  m.box(b.w + 0.06, under, 0.13, { x: cx, y: b.y - under / 2, z: 0.02, color: lip, r: 0.05, finish: lip === '#f3cf7a' ? 'metal' : pf });
  // little notches: one for every cell
  for (let x = 1; x < b.w; x++) m.box(0.035, under * 0.62, 0.03, { x: b.x + x, y: b.y - under / 2, z: 0.085, color: b.kind === 'shelf' && !wood ? '#b9c4dc' : '#ffffff', r: 0 });
  if (b.kind === 'freezer') drift(m, b, under);
  if (b.kind === 'drawer') {
    littleLeaf(m, b, under);
    if (place === 'market' || place === 'pantry') {
      // a crate with grass in it; the front slat is low, so nothing is hidden
      for (const s of [-1, 1]) m.box(0.07, Math.min(b.h, 0.8), 0.14, { x: cx + s * (b.w / 2 - 0.01), y: b.y + Math.min(b.h, 0.8) / 2, z: 0.02, color: tint(L.body, -0.05), r: 0.02, finish: 'satin' });
      const n = Math.round(b.w * 4);
      for (let i = 0; i < n; i++) m.cone(0.05, 0.2 + (i % 3) * 0.05, { x: b.x + 0.08 + ((b.w - 0.16) * i) / (n - 1), y: b.y + 0.08, z: -DEPTH + 0.25 + (i % 4) * 0.12, rz: ((i % 5) - 2) * 0.16, color: i % 2 ? LEAF : LEAF_D, seg: 4 });
    } else m.box(b.w + 0.04, 0.22, 0.05, { x: cx, y: b.y + 0.11, z: 0.05, color: '#e8ffe0', r: 0.02, finish: 'glass' });
  }
  if (b.kind === 'door') {
    if (wood) m.cyl(0.035, 0.035, b.w, { x: cx, y: b.y + 0.24, z: 0.05, rz: PI / 2, color: GOLD, finish: 'metal', seg: 10 });
    else m.box(b.w + 0.04, 0.2, 0.05, { x: cx, y: b.y + 0.1, z: 0.05, color: '#ffffff', r: 0.02, finish: 'glass' });
  }
  if (place === 'bakery' && b.y > 0.02) {
    // a paper doily hangs over the edge of every shelf
    const n = Math.round(b.w / 0.34);
    for (let i = 0; i < n; i++) icon(m, disc(0.12), b.x + (b.w * (i + 0.5)) / n, b.y - under + 0.03, 0.075, WHITE, { d: 0.015 });
  }
}
