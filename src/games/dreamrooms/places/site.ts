/**
 * The ground of a place: its outline, its water and everything that is part of
 * the landscape. Plain numbers, no 3D: the layout, the checks, the cat and the
 * scenery all ask the same questions here.
 */
import type { FloorStyle } from '../textures';
import { hashString, mulberry32 } from '../../../core/util';

export type Shape = 'rect' | 'soft' | 'blob' | 'round' | 'heart' | 'cloud' | 'ship';
export type Under = 'rock' | 'earth' | 'slab' | 'sea' | 'cloud' | 'snow' | 'moon' | 'cake' | 'pier' | 'hull' | 'trunk';
export type Sky = 'day' | 'dawn' | 'sunset' | 'night' | 'space' | 'reef' | 'candy' | 'snow' | 'haunted' | 'love';

/** A part of the landscape: a pond, a path, a ship's mast… */
export interface Feature {
  k: string;
  /** middle, in metres */
  x: number;
  z: number;
  /** size, in metres */
  w: number;
  d: number;
  /** every number as written (a path has more than one point), in fractions */
  n: number[];
  /** a word behind it, such as a colour set */
  tag: string;
}

export interface Place {
  name: string;
  shape: Shape;
  W: number;
  D: number;
  floor: FloorStyle;
  c1: string;
  c2: string;
  under: Under;
  sky: Sky;
  features: Feature[];
  put: string;
  loose: string;
  goods: string;
}

export interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

/** For every metre toward the viewer (along x as well as z) the line of sight climbs this much (ISO_DIR in roomScene.ts). */
export const SIGHT = 0.82;

/** Does something of height `h` on `o` stand between the viewer and this point? */
export function hides(o: Rect, h: number, x: number, y: number, z: number): boolean {
  const t0 = Math.max(0, o.x0 - x, o.z0 - z);
  const t1 = Math.min(o.x1 - x, o.z1 - z);
  return t1 > t0 + 0.02 && y + t0 * SIGHT < h;
}

/** features you can swim in; `ice` looks like one, but carries */
const WATER = new Set(['pond', 'pool', 'dock']);
/** features that stand in the way */
const SOLID = new Set(['mast', 'trunk', 'volcano', 'tower', 'cliff', 'castle', 'tent']);
/** features that should stay free to walk on */
const FREE = new Set(['path', 'road', 'aisle', 'plaza', 'ice']);

const N = 72;
/** size of a cell of the fine map */
const CELL = 0.08;

/** The edge of the ground, clockwise from above, inside [0..W] × [0..D]. */
export function outline(shape: Shape, W: number, D: number, seed = 1): [number, number][] {
  const out: [number, number][] = [];
  const cx = W / 2;
  const cz = D / 2;
  if (shape === 'heart') {
    // upright on the screen: the tip points at the viewer
    const s = Math.min(W, D) * 0.0325;
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2;
      const u = 16 * Math.sin(t) ** 3 * s;
      const v = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * s * 1.24 - 2.2 * s;
      out.push([cx + (u + v) / Math.SQRT2, cz + (v - u) / Math.SQRT2]);
    }
    return out;
  }
  if (shape === 'ship') {
    // the bow points right and toward the viewer (+x), the stern is flat
    const half = (x: number) => (x < 0.52 ? 0.84 + 0.16 * Math.min(1, x / 0.3) : Math.sqrt(Math.max(0, 1 - ((x - 0.52) / 0.48) ** 2.2)));
    const m = N / 2;
    for (let i = 0; i <= m; i++) {
      const x = i / m;
      out.push([x * W, cz - (half(x) * D) / 2]);
    }
    for (let i = m - 1; i > 0; i--) {
      const x = i / m;
      out.push([x * W, cz + (half(x) * D) / 2]);
    }
    return out;
  }
  const n = shape === 'rect' ? 40 : shape === 'soft' ? 7 : shape === 'blob' ? 3.6 : shape === 'cloud' ? 3 : 2;
  const r = mulberry32(seed);
  const waves = [2, 3, 5].map((f) => ({ f, a: shape === 'blob' ? 0.03 / Math.sqrt(f / 2) : 0, p: r() * Math.PI * 2 }));
  // a square corner needs its own points, or it is cut off
  const step = shape === 'rect' || shape === 'soft' ? Math.atan2(D, W) : 0;
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2 + step;
    const c = Math.cos(t);
    const s = Math.sin(t);
    let k = 1 / (Math.abs(c) ** n + Math.abs(s) ** n) ** (1 / n);
    for (const w of waves) k *= 1 - w.a * (0.5 + 0.5 * Math.sin(t * w.f + w.p));
    if (shape === 'cloud') k *= 0.93 + 0.07 * Math.abs(Math.sin(t * 5.5));
    out.push([cx + c * k * cx, cz + s * k * cz]);
  }
  return out;
}

export class Ground {
  readonly W: number;
  readonly D: number;
  readonly edge: [number, number][];
  private water: Feature[];
  private solid: Rect[];
  private free: Feature[];

  constructor(readonly place: Place) {
    this.W = place.W;
    this.D = place.D;
    this.edge = outline(place.shape, place.W, place.D, hashString(place.name));
    this.water = place.features.filter((f) => WATER.has(f.k));
    this.free = place.features.filter((f) => FREE.has(f.k));
    this.solid = place.features.filter((f) => SOLID.has(f.k)).map((f) => ({ x0: f.x - f.w / 2, x1: f.x + f.w / 2, z0: f.z - f.d / 2, z1: f.z + f.d / 2 }));
  }

  /** on the ground, at least `m` from the edge */
  inside(x: number, z: number, m = 0): boolean {
    let odd = false;
    const e = this.edge;
    for (let i = 0, j = e.length - 1; i < e.length; j = i++) {
      const [ax, az] = e[i];
      const [bx, bz] = e[j];
      if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) odd = !odd;
      if (m > 0) {
        const dx = bx - ax;
        const dz = bz - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(x - ax - dx * t, z - az - dz * t) < m) return false;
      }
    }
    return odd;
  }

  private steps = new Map<Feature, [number, number][]>();
  private stones(f: Feature) {
    let s = this.steps.get(f);
    if (!s) this.steps.set(f, (s = walk(f, this.W, this.D)));
    return s;
  }

  private points(r: Rect): [number, number][] {
    const mx = (r.x0 + r.x1) / 2;
    const mz = (r.z0 + r.z1) / 2;
    return [
      [mx, mz], [r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1],
      [mx, r.z0], [mx, r.z1], [r.x0, mz], [r.x1, mz],
    ];
  }

  holds(r: Rect, m = 0): boolean {
    // the front is quick: most rectangles are nowhere near the edge
    if (r.x0 < 0 || r.z0 < 0 || r.x1 > this.W || r.z1 > this.D) return false;
    return this.points(r).every(([x, z]) => this.inside(x, z, m));
  }

  /** how deep in the water: 1 in the middle, 0 at the bank, below 0 on land */
  private depth(f: Feature, x: number, z: number): number {
    const dx = Math.abs(x - f.x) / (f.w / 2);
    const dz = Math.abs(z - f.z) / (f.d / 2);
    return f.k === 'pond' ? 1 - Math.hypot(dx, dz) : 1 - Math.max(dx, dz);
  }
  wet(x: number, z: number): boolean {
    return this.water.some((f) => this.depth(f, x, z) > 0);
  }
  /** all of it on dry land / all of it in the water */
  dry(r: Rect): boolean {
    return !this.points(r).some(([x, z]) => this.wet(x, z)) && !this.water.some((f) => f.x > r.x0 && f.x < r.x1 && f.z > r.z0 && f.z < r.z1);
  }
  afloat(r: Rect): boolean {
    return this.water.some((f) => this.points(r).every(([x, z]) => this.depth(f, x, z) > 0.02));
  }
  get pools(): Feature[] {
    return this.water;
  }
  blocked(r: Rect): boolean {
    return this.solid.some((s) => r.x0 < s.x1 && r.x1 > s.x0 && r.z0 < s.z1 && r.z1 > s.z0);
  }
  /* A fine map of the ground, summed up from the corner: whether a whole
     rectangle is dry land (or water) is then a matter of four numbers. */
  private map: { cols: number; rows: number; land: Int32Array; sea: Int32Array } | null = null;
  private raster() {
    if (this.map) return this.map;
    const cols = Math.ceil(this.W / CELL);
    const rows = Math.ceil(this.D / CELL);
    const land = new Int32Array((cols + 1) * (rows + 1));
    const sea = new Int32Array((cols + 1) * (rows + 1));
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const x = (i + 0.5) * CELL;
        const z = (j + 0.5) * CELL;
        const depth = this.water.length ? Math.max(...this.water.map((f) => this.depth(f, x, z))) : -9;
        const noLand = depth > -0.05 || this.solid.some((s) => x > s.x0 - 0.05 && x < s.x1 + 0.05 && z > s.z0 - 0.05 && z < s.z1 + 0.05) || !this.inside(x, z, 0.09) ? 1 : 0;
        const noSea = depth < 0.06 ? 1 : 0;
        const at = (j + 1) * (cols + 1) + i + 1;
        land[at] = noLand + land[at - 1] + land[at - cols - 1] - land[at - cols - 2];
        sea[at] = noSea + sea[at - 1] + sea[at - cols - 1] - sea[at - cols - 2];
      }
    return (this.map = { cols, rows, land, sea });
  }
  /** is all of this rectangle land you can put something on (or water, to float on)? */
  fits(r: Rect, float = false): boolean {
    if (r.x0 < 0 || r.z0 < 0 || r.x1 > this.W || r.z1 > this.D) return false;
    const { cols, rows, land, sea } = this.raster();
    const m = float ? sea : land;
    const i0 = Math.floor(r.x0 / CELL);
    const i1 = Math.min(cols, Math.ceil(r.x1 / CELL));
    const j0 = Math.floor(r.z0 / CELL);
    const j1 = Math.min(rows, Math.ceil(r.z1 / CELL));
    const w = cols + 1;
    return m[j1 * w + i1] - m[j0 * w + i1] - m[j1 * w + i0] + m[j0 * w + i0] === 0;
  }

  /** nothing is ever left lying on a road, or in the aisle of a wedding */
  onRoad(r: Rect): boolean {
    return this.free.some((f) => (f.k === 'aisle' || f.k === 'road') && r.x0 < f.x + f.w / 2 && r.x1 > f.x - f.w / 2 && r.z0 < f.z + f.d / 2 && r.z1 > f.z - f.d / 2);
  }
  /** on a path or a square that should stay open */
  onPath(x: number, z: number): boolean {
    return this.free.some((f) => {
      if (f.k === 'path') return this.stones(f).some(([px, pz]) => Math.hypot(px - x, pz - z) < 0.34);
      if (f.k === 'road' || f.k === 'aisle') return false;
      return Math.hypot((x - f.x) / (f.w / 2), (z - f.z) / (f.d / 2)) < 1;
    });
  }
}

/** the stones of a path, one step apart */
export function walk(f: Feature, W: number, D: number, step = 0.42): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i + 1 < f.n.length; i += 2) pts.push([f.n[i] * W, f.n[i + 1] * D]);
  const out: [number, number][] = [];
  let left = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    for (; left < len; left += step) out.push([ax + ((bx - ax) * left) / len, az + ((bz - az) * left) / len]);
    left -= len;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Reading the list of places (list.ts)                                 */
/* ------------------------------------------------------------------ */

const num = (s: string) => /^-?[\d.]+$/.test(s);

function feature(text: string, W: number, D: number): Feature {
  const [k, ...rest] = text.trim().split(/\s+/);
  const n: number[] = [];
  let w = 1;
  let d = 1;
  let tag = '';
  for (const t of rest) {
    const m = /^([\d.]+)x([\d.]+)$/.exec(t);
    if (m) {
      w = Number(m[1]);
      d = Number(m[2]);
    } else if (num(t)) n.push(Number(t));
    else tag = t;
  }
  return { k, x: (n[0] ?? 0.5) * W, z: (n[1] ?? 0.5) * D, w, d, n, tag };
}

export function readPlaces(text: string): Map<string, Place> {
  const out = new Map<string, Place>();
  for (const block of text.split(/^@/m).slice(1)) {
    const lines = block.split('\n');
    const name = lines[0].trim();
    const part: Record<string, string> = {};
    let last = '';
    for (const line of lines.slice(1)) {
      const m = /^(site|land|put|loose|goods): ?(.*)$/.exec(line);
      if (m) part[(last = m[1])] = m[2];
      else if (last && line.trim()) part[last] += ` ${line.trim()}`;
    }
    const [shape, size, floor, c1, c2, under, sky] = (part.site ?? '').split(/\s+/);
    const [W, D] = (size ?? '').split('x').map(Number);
    if (!W || !D || !sky) throw new Error(`Place ${name}: site line is incomplete`);
    out.set(name, {
      name,
      shape: shape as Shape,
      W,
      D,
      floor: floor as FloorStyle,
      c1,
      c2,
      under: under as Under,
      sky: sky as Sky,
      features: (part.land ?? '').split(';').filter((s) => s.trim()).map((s) => feature(s, W, D)),
      put: part.put ?? '',
      loose: part.loose ?? '',
      goods: part.goods ?? '',
    });
  }
  return out;
}
