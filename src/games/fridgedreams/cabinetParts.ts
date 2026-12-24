/**
 * Fridge Dreams — pieces that several cabinets share (cabinets.ts, moreCabinets.ts).
 * One cell = 1 unit; (0,0) is the bottom-left corner inside, z = 0 the front of the shelves.
 */
import { tint } from '../dreamrooms/items/kit';
import type { Bay } from './logic';
import { DEPTH } from './models';
import type { B } from './parts';

/** thickness of the cabinet */
export const WALL = 0.34;
export const BACK = -DEPTH - 0.12;
export const D = DEPTH + 0.5;
export const MID_Z = -D / 2 + 0.06;
export const PI = Math.PI;

export interface Look {
  body: string;
  dark: string;
  trim: string;
  inner: string;
  accent: string;
}
export const look = (body: string, dark: string, trim: string, inner: string, accent: string): Look => ({ body, dark, trim, inner, accent });

export const shine = (c: string) => (c === '#f3cf7a' ? ('metal' as const) : ('gloss' as const));

export interface Cabinet {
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
  /** what a drawer looks like here (none: green, for fruit and veggies) */
  bin?: { back: [string, string]; lip: string; draw(m: B, b: Bay, under: number, L: Look): void };
}

/* ---------------- shared pieces ---------------- */

export function box(b: B, W: number, H: number, L: Look, finish: 'gloss' | 'satin' = 'gloss') {
  const cy = H / 2;
  for (const s of [-1, 1]) b.box(WALL, H + WALL * 2, D, { x: W / 2 + s * (W / 2 + WALL / 2), y: cy, z: MID_Z, color: L.dark, top: L.body, r: 0.12, seg: 3, finish });
  b.box(W + WALL * 2 + 0.06, WALL + 0.1, D + 0.06, { x: W / 2, y: H + WALL / 2 + 0.05, z: MID_Z, color: L.body, r: 0.16, seg: 3, finish });
  b.box(W + WALL * 2 + 0.06, WALL + 0.12, D + 0.06, { x: W / 2, y: -WALL / 2 - 0.16, z: MID_Z, color: L.dark, r: 0.14, seg: 3, finish });
  b.box(W + 0.1, H + 0.1, 0.1, { x: W / 2, y: cy, z: BACK, color: L.inner, r: 0 });
}
export function seal(b: B, W: number, H: number, L: Look) {
  const f = L.trim === '#f3cf7a' ? 'metal' : 'satin';
  for (const s of [-1, 1]) b.box(0.08, H + 0.1, 0.1, { x: W / 2 + s * (W / 2 + 0.03), y: H / 2, z: 0.03, color: L.trim, r: 0.03, finish: f });
  b.box(W + 0.14, 0.08, 0.1, { x: W / 2, y: H + 0.03, z: 0.03, color: L.trim, r: 0.03, finish: f });
}
export const feet = (b: B, W: number, color: string, r = 0.18) => {
  for (const s of [-1, 1]) b.cyl(r, r * 1.25, 0.24, { x: W / 2 + s * (W / 2 - 0.25), y: -WALL - 0.31, z: -0.35, color, seg: 14 });
};
/** upright boards against the back wall */
export function boards(b: B, W: number, H: number, color: string) {
  const n = Math.max(3, Math.round(W / 0.9));
  for (let i = 1; i < n; i++) b.box(0.035, H, 0.03, { x: (W * i) / n, y: H / 2, z: BACK + 0.065, color: tint(color, -0.12), r: 0 });
}
/** a round sign on the middle of the top edge */
export function sign(b: B, W: number, H: number, L: Look, draw: (x: number, y: number, z: number) => void) {
  const y = H + WALL / 2 + 0.08;
  b.cyl(0.4, 0.4, 0.1, { x: W / 2, y, z: 0.2, rx: PI / 2, color: L.trim, finish: shine(L.trim), seg: 28 });
  b.cyl(0.33, 0.33, 0.12, { x: W / 2, y, z: 0.2, rx: PI / 2, color: '#fff9ec', finish: 'satin', seg: 26 });
  draw(W / 2, y, 0.27);
}
/** striped cloth hanging over the front, with a scalloped edge; the cat sits on it */
export function awning(b: B, W: number, H: number, a: string, c: string) {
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
/** a smooth door with a white inside and a bar to pull */
export function plainDoor(b: B, w: number, h: number, L: Look, s: number) {
  const x = (-s * w) / 2;
  b.box(w - 0.03, h, 0.34, { x, z: 0.17, color: L.dark, top: L.body, r: 0.13, seg: 3, finish: 'gloss' });
  b.box(w - 0.3, h - 0.3, 0.06, { x, z: 0, color: '#ffffff', r: 0.02 });
  b.capsule(0.09, h * 0.3, { x: -s * (w - 0.34), z: 0.5, y: 0.2, color: L.trim, finish: 'metal' });
  for (const e of [-1, 1]) b.cyl(0.06, 0.06, 0.2, { x: -s * (w - 0.34), y: 0.2 + e * h * 0.14, z: 0.4, rx: PI / 2, color: L.trim, finish: 'metal', seg: 10 });
}
/** a striped blind with a bar at the bottom */
export function blind(b: B, w: number, h: number, a: string, c: string) {
  const n = Math.max(5, Math.round(w / 0.72) | 1);
  const s = w / n;
  for (let i = 0; i < n; i++) b.box(s + 0.004, h, 0.1, { x: -w / 2 + s * (i + 0.5), y: -h / 2, z: 0.3, color: i % 2 ? c : a, r: 0.015, finish: 'fabric' });
}
