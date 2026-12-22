/**
 * Dream Rooms — the room composer. A room is laid out from logical groups
 * ("modules"): a bed with its nightstands, a run of kitchen units, a sofa
 * with its coffee table, a desk with its chair… Wall modules stand with
 * their backs to the two walls, centre modules on the open floor, then
 * single floor pieces and wall decor fill the gaps. Every attempt is checked
 * with the same rules as the hand-built rooms (validate.ts) and re-rolled
 * until it passes, so a room always comes out the same for the same name.
 *
 * Coordinates as in the hand-built levels: the right wall (R) runs along x
 * at z = 0, the left wall (L) along z at x = 0; the room is open toward +x
 * and +z (the camera). A module's own frame: u along its wall, v out of it.
 */
import type { CatSpotDef, Opening, PlacementDef, RoomDef, RoomTheme } from '../roomDef';
import { ITEMS } from '../items';
import { validateRoom } from '../validate';
import { mulberry32, hashString } from '../../../core/util';

export type WallId = 'R' | 'L';
export type Spec = string | { k: string; c?: number | string };
export interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}
export interface Built {
  items: PlacementDef[];
  cat?: CatSpotDef[];
}

export const r3 = (v: number) => Math.round(v * 1000) / 1000;
export const sz = (k: string) => ITEMS[k].size;
export const kOf = (s: Spec) => (typeof s === 'string' ? s : s.k);

/** room sizes and wall heights per world (same as the hand-built rooms) */
export const SIZES: [number, number][] = [
  [4.4, 4.0],
  [5, 4.5],
  [5.6, 5],
  [6.2, 5.6],
  [7, 6.2],
];
export const HEIGHTS = [3.2, 3.3, 3.4, 3.6, 3.8];
/** objects in the basic layout, before the furnisher (furnish.ts) moves the household in */
export const BASE_RANGES: [number, number][] = [
  [8, 15],
  [15, 25],
  [25, 40],
  [40, 60],
  [60, 100],
];

/** Randomness and naming for one layout attempt. */
export class Ctx {
  private n = 0;
  /** how freely later attempts wander from the preferred spots (0 → 1) */
  jit = 0;
  constructor(
    public W: number,
    public D: number,
    public H: number,
    public rnd: () => number,
    /** the room's colour lean: picks matching variants across items */
    public tone: number,
  ) {}
  id(prefix: string) {
    return `${prefix}${++this.n}`;
  }
  pick<T>(a: readonly T[]): T {
    return a[Math.floor(this.rnd() * a.length)];
  }
  chance(p: number) {
    return this.rnd() < p;
  }
  /** a few distinct picks */
  some<T>(a: readonly T[], n: number): T[] {
    const pool = [...a];
    const out: T[] = [];
    while (out.length < n && pool.length) out.push(pool.splice(Math.floor(this.rnd() * pool.length), 1)[0]);
    return out;
  }
  /** colour variant of kind k, leaning on the room's tone */
  col(k: string, bias = 0): number {
    const n = ITEMS[k].colors?.length ?? 1;
    return (this.tone + bias) % Math.max(1, n);
  }
}

export interface PutOpt {
  id?: string;
  c?: number | string;
  /** quarter turns in the module frame: 0 faces into the room, 1 faces along +u */
  rot?: number;
  s?: number;
}

/** Turns module-frame positions into placements on one wall (mirrored along the wall when flipped). */
export class Placer {
  constructor(
    public wall: WallId,
    public u0: number,
    /** the module's width, needed to mirror it */
    public w = 0,
    public flip = false,
  ) {}
  private u(u: number) {
    return this.u0 + (this.flip ? this.w - u : u);
  }
  put(k: string, u: number, v: number, o: PutOpt = {}): PlacementDef {
    let rot = (((o.rot ?? 0) % 4) + 4) % 4;
    if (this.flip && rot % 2 === 1) rot = (rot + 2) % 4;
    const p: PlacementDef = this.wall === 'R' ? { k, x: r3(this.u(u)), z: r3(v), r: rot } : { k, x: r3(v), z: r3(this.u(u)), r: (5 - rot) % 4 };
    if (o.id) p.id = o.id;
    if (o.c !== undefined) p.c = o.c;
    if (o.s) p.s = o.s;
    return p;
  }
  /** a floor piece with its back to the wall */
  back(k: string, u: number, o: PutOpt = {}) {
    return this.put(k, u, (sz(k)[2] * (o.s ?? 1)) / 2 + 0.04, o);
  }
  /** decor hung on the wall, bottom edge at y */
  hang(k: string, u: number, y: number, o: PutOpt = {}): PlacementDef {
    const p: PlacementDef = { k, wall: this.wall, at: r3(this.u(u)), y: r3(y) };
    if (o.id) p.id = o.id;
    if (o.c !== undefined) p.c = o.c;
    return p;
  }
}

/**
 * Things standing on a parent's surface, spaced by their real widths and
 * centred (shifted by dx). Whatever does not fit is left out; on a shelf
 * with another shelf above, only things short enough are kept.
 */
export function topRow(parent: string, pk: string, specs: Spec[], o: { lvl?: number; z?: number; dx?: number; width?: number } = {}): PlacementDef[] {
  const pw = (o.width ?? sz(pk)[0]) - 0.06;
  const surf = ITEMS[pk].surfaces ?? [sz(pk)[1]];
  const lvl = Math.min(surf.length - 1, o.lvl ?? surf.length - 1);
  const room = lvl + 1 < surf.length ? surf[lvl + 1] - surf[lvl] - 0.05 : Infinity;
  const list = specs.filter((s) => ITEMS[kOf(s)] && sz(kOf(s))[1] <= room && sz(kOf(s))[2] <= sz(pk)[2] + 0.06);
  const widthOf = (l: Spec[]) => l.reduce((a, s) => a + sz(kOf(s))[0], 0) + 0.05 * (l.length - 1);
  while (list.length && widthOf(list) > pw) list.pop();
  if (!list.length) return [];
  const widths = list.map((s) => sz(kOf(s))[0]);
  const sum = widths.reduce((a, b) => a + b, 0);
  const gap = list.length > 1 ? Math.min(0.2, (pw - sum) / (list.length - 1)) : 0;
  let x = -(sum + gap * (list.length - 1)) / 2 + (o.dx ?? 0);
  return list.map((s, i) => {
    const sp = typeof s === 'string' ? { k: s } : s;
    const cx = x + widths[i] / 2;
    x += widths[i] + gap;
    const p: PlacementDef = { k: sp.k, on: parent, x: r3(cx), z: r3(o.z ?? 0) };
    if (sp.c !== undefined) p.c = sp.c;
    if (o.lvl !== undefined) p.lvl = o.lvl;
    return p;
  });
}

/* ------------------------------------------------------------------ */
/* modules                                                             */
/* ------------------------------------------------------------------ */

export interface WallMod {
  kind: 'wall';
  name: string;
  /** width along the wall */
  w: number;
  /** depth out of the wall, the space kept free in front included */
  d: number;
  /** height of what would block a window behind it */
  tall: number;
  /** heights per stretch [u0, u1, height] when they differ (a lamp beside a low chair) */
  tallAt?: [number, number, number][];
  /** decor may hang above it from this height */
  over: number;
  walls?: WallId[];
  prefer?: 'corner' | 'window' | 'middle' | 'any' | 'front';
  build(p: Placer, ctx: Ctx): Built;
}

export interface CenterMod {
  kind: 'center';
  name: string;
  /** footprint along x and z (chairs included) */
  w: number;
  d: number;
  /** preferred centre as a fraction of the room */
  at?: [number, number];
  build(x: number, z: number, ctx: Ctx): Built;
}

export type Mod = WallMod | CenterMod;
export type ModFn = (c: Ctx) => Mod | null;

export interface Recipe {
  /** placed first, in this order (a room without them is re-rolled) */
  must: ModFn[];
  /** tried in a shuffled order while there is space and the count allows */
  opt: ModFn[];
  /** single floor pieces for the gaps left along the walls */
  fill: string[];
  /** plain wall decor */
  decor: string[];
  /** small things for wall shelves */
  goods: Spec[];
  /** the rug laid on open floor (default: round or rectangular; null for none) */
  rug?: string | null;
}

export interface RoomSpec {
  name: string;
  theme: RoomTheme;
  recipe: Recipe;
  /** wanted number of objects (kept inside the world's range) */
  target: number;
  /** window style on the right wall; 'none' for a room without windows */
  windows?: 'window' | 'arch' | 'round' | 'none' | 'mixed';
  /** number of windows (default by world) */
  windowCount?: number;
}

/* ------------------------------------------------------------------ */
/* layout                                                              */
/* ------------------------------------------------------------------ */

const overlap = (a: Rect, b: Rect) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0));
const grow = (r: Rect, m: number): Rect => ({ x0: r.x0 - m, x1: r.x1 + m, z0: r.z0 - m, z1: r.z1 + m });

interface Hung {
  wall: WallId;
  a: number;
  b: number;
  y0: number;
  y1: number;
}

class Layout {
  solids: Rect[] = [];
  items: PlacementDef[] = [];
  cat: CatSpotDef[] = [];
  hung: Hung[] = [];
  /** furniture tops per wall stretch, for hanging decor above */
  tops: { wall: WallId; a: number; b: number; top: number }[] = [];
  door: Rect;
  constructor(
    public ctx: Ctx,
    public openings: Opening[],
  ) {
    const d = openings.find((o) => o.kind === 'door')!;
    const dw = d.w ?? 1;
    this.door = d.wall === 'L' ? { x0: 0, x1: 1.05, z0: d.at - dw / 2 - 0.12, z1: d.at + dw / 2 + 0.12 } : { x0: d.at - dw / 2 - 0.12, x1: d.at + dw / 2 + 0.12, z0: 0, z1: 1.05 };
  }
  get count() {
    return this.items.length;
  }
  len(w: WallId) {
    return w === 'R' ? this.ctx.W : this.ctx.D;
  }
  free(r: Rect, margin = 0) {
    const { W, D } = this.ctx;
    if (r.x0 < -0.001 || r.z0 < -0.001 || r.x1 > W + 0.001 || r.z1 > D + 0.001) return false;
    if (overlap(r, this.door) > 0.0005) return false;
    const g = grow(r, margin);
    return this.solids.every((s) => overlap(g, s) < 0.0005);
  }
  windowsOn(w: WallId) {
    return this.openings.filter((o) => o.wall === w && o.kind !== 'door');
  }

  placeWall(m: WallMod, budget: number): boolean {
    let best: { wall: WallId; u: number; flip: boolean; score: number } | null = null;
    const walls = m.walls ?? (['R', 'L'] as WallId[]);
    const segs0 = m.tallAt ?? [[0, m.w, m.tall]];
    const segs1 = segs0.map(([a, b, h]): [number, number, number] => [m.w - b, m.w - a, h]);
    for (const wall of walls) {
      const len = this.len(wall);
      const wins = this.windowsOn(wall);
      for (let u = 0.03; u + m.w <= len - 0.02; u += 0.05) {
        const r: Rect = wall === 'R' ? { x0: u, x1: u + m.w, z0: 0, z1: m.d } : { x0: 0, x1: m.d, z0: u, z1: u + m.w };
        if (!this.free(r)) continue;
        // tall things never stand in front of a window; a module may be mirrored to keep its tall end clear
        const blocks = (segs: [number, number, number][]) =>
          wins.some((o) => {
            const ow = o.w ?? 1.2;
            const sill = (o.y ?? 1.25) + 0.06;
            return segs.some(([a, b, h]) => h > sill && u + a < o.at + ow / 2 + 0.05 && u + b > o.at - ow / 2 - 0.05);
          });
        const okPlain = !blocks(segs0);
        const okFlip = m.tallAt ? !blocks(segs1) : false;
        if (!okPlain && !okFlip) continue;
        const flip = okPlain && okFlip ? this.ctx.chance(0.5) : okFlip;
        const mid = u + m.w / 2;
        let score = 0;
        const pref = m.prefer ?? 'any';
        if (pref === 'corner') score = Math.min(u, len - (u + m.w));
        else if (pref === 'front') score = len - (u + m.w);
        else if (pref === 'middle') score = Math.abs(mid - len / 2);
        else if (pref === 'window') score = wins.length ? Math.min(...wins.map((o) => Math.abs(o.at - mid))) : Math.abs(mid - len / 2);
        else score = this.ctx.rnd() * 2;
        // snug against neighbours rather than floating in the middle of a gap
        const snug = this.solids.some((s) => overlap(grow(r, 0.12), s) > 0) ? -0.25 : 0;
        score += snug + this.ctx.rnd() * (0.35 + 2.5 * this.ctx.jit) + (wall === 'L' ? 0.05 : 0);
        if (!best || score < best.score) best = { wall, u, flip, score };
      }
    }
    if (!best) return false;
    const p = new Placer(best.wall, best.u, m.w, best.flip);
    const built = m.build(p, this.ctx);
    if (this.count + built.items.length > budget) return false;
    const r: Rect = best.wall === 'R' ? { x0: best.u, x1: best.u + m.w, z0: 0, z1: m.d } : { x0: 0, x1: m.d, z0: best.u, z1: best.u + m.w };
    this.solids.push(r);
    this.tops.push({ wall: best.wall, a: best.u, b: best.u + m.w, top: m.over });
    this.add(built);
    return true;
  }

  placeCenter(m: CenterMod, budget: number): boolean {
    const { W, D, rnd, jit } = this.ctx;
    const [ax, az] = m.at ?? [0.56, 0.6];
    const fx = ax + (rnd() - 0.5) * 0.6 * jit;
    const fz = az + (rnd() - 0.5) * 0.6 * jit;
    let best: { x: number; z: number; score: number } | null = null;
    for (let x = m.w / 2 + 0.2; x <= W - m.w / 2 - 0.05; x += 0.1)
      for (let z = m.d / 2 + 0.2; z <= D - m.d / 2 - 0.05; z += 0.1) {
        const r: Rect = { x0: x - m.w / 2, x1: x + m.w / 2, z0: z - m.d / 2, z1: z + m.d / 2 };
        if (!this.free(r, 0.28)) continue;
        const score = Math.hypot(x - W * fx, z - D * fz) + rnd() * 0.3;
        if (!best || score < best.score) best = { x, z, score };
      }
    if (!best) return false;
    const built = m.build(r3(best.x), r3(best.z), this.ctx);
    if (this.count + built.items.length > budget) return false;
    this.solids.push({ x0: best.x - m.w / 2, x1: best.x + m.w / 2, z0: best.z - m.d / 2, z1: best.z + m.d / 2 });
    this.add(built);
    return true;
  }

  place(m: Mod, budget: number) {
    return m.kind === 'wall' ? this.placeWall(m, budget) : this.placeCenter(m, budget);
  }

  /** Adds a module's placements; decor that would clash on the wall is left out. */
  add(b: Built) {
    const dropped = new Set<string>();
    for (const p of b.items) {
      if (p.on && dropped.has(p.on)) continue;
      if (p.wall) {
        const h = this.hangRect(p);
        if (!h || !this.hangFree(h)) {
          if (p.id) dropped.add(p.id);
          continue;
        }
        this.hung.push(h);
      }
      this.items.push(p);
    }
    if (b.cat) this.cat.push(...b.cat);
  }

  hangRect(p: PlacementDef): Hung | null {
    const d = ITEMS[p.k];
    const w = d.size[0] * (p.s ?? 1);
    // a shelf keeps room above it for the things standing on it
    const h = p.k === 'wallShelf' ? 0.6 : d.size[1] * (p.s ?? 1);
    const a = (p.at ?? 0) - w / 2;
    const y0 = p.y ?? 1.2;
    return { wall: p.wall!, a, b: a + w, y0, y1: y0 + h };
  }

  hangFree(h: Hung) {
    const len = this.len(h.wall);
    if (h.a < 0.07 || h.b > len - 0.04 || h.y1 > this.ctx.H - 0.12 || h.y0 < 0.3) return false;
    for (const o of this.openings) {
      if (o.wall !== h.wall) continue;
      const ow = o.w ?? (o.kind === 'door' ? 1.0 : o.kind === 'round' ? 1.0 : 1.3);
      const oh = o.h ?? (o.kind === 'door' ? 2.1 : o.kind === 'round' ? 1.0 : 1.4);
      const oy = o.kind === 'door' ? 0 : (o.y ?? 1.25);
      const ux = Math.min(h.b, o.at + ow / 2 + 0.12) - Math.max(h.a, o.at - ow / 2 - 0.12);
      const uy = Math.min(h.y1, oy + oh + 0.12) - Math.max(h.y0, oy - 0.16);
      if (ux > 0 && uy > 0) return false;
    }
    return this.hung.every((o) => o.wall !== h.wall || Math.min(h.b, o.b) - Math.max(h.a, o.a) < -0.08 || Math.min(h.y1, o.y1) - Math.max(h.y0, o.y0) < -0.08);
  }

  /** the highest furniture top under a stretch of wall */
  topUnder(wall: WallId, a: number, b: number) {
    let t = 0;
    for (const s of this.tops) if (s.wall === wall && s.b > a - 0.05 && s.a < b + 0.05) t = Math.max(t, s.top);
    return t;
  }

  /** A rug on open floor, toward the middle of the room (well away from the other rugs). */
  placeRug(k: string): boolean {
    const { W, D, rnd } = this.ctx;
    const [w, , d] = sz(k);
    const others = this.items.filter((p) => p.k.startsWith('rug') && !p.on);
    let best: { x: number; z: number; score: number } | null = null;
    for (let x = w / 2 + 0.3; x <= W - w / 2 - 0.15; x += 0.1)
      for (let z = d / 2 + 0.3; z <= D - d / 2 - 0.15; z += 0.1) {
        if (!this.free({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }, 0.15)) continue;
        if (others.some((o) => Math.hypot((o.x ?? 0) - x, (o.z ?? 0) - z) < 2.6)) continue;
        const score = Math.hypot(x - W * 0.58, z - D * 0.62) + rnd() * 0.5;
        if (!best || score < best.score) best = { x, z, score };
      }
    if (!best) return false;
    const x = r3(best.x);
    const z = r3(best.z);
    this.solids.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
    this.add({ items: [{ k, x, z, c: this.ctx.col(k, 3) }] });
    return true;
  }

  /** how many pieces of a kind already hang on the walls */
  hungCount(k: string) {
    return this.items.filter((p) => p.wall && p.k === k).length;
  }

  /**
   * Adds small things to tables, shelves and counters that still have room,
   * one per surface per round, until the room holds `want` objects.
   */
  dress(pool: (parent: string) => Spec[], want: number) {
    const parents = shuffle(
      this.items.filter((p) => p.id && ITEMS[p.k].surfaces && !NO_DRESS.has(p.k)),
      this.ctx.rnd,
    );
    let changed = true;
    while (this.count < want && changed) {
      changed = false;
      for (const P of parents) {
        if (this.count >= want) break;
        const surf = ITEMS[P.k].surfaces!;
        const multi = surf.length > 1;
        const lvls = multi ? shuffle(surf.map((_, i) => i), this.ctx.rnd) : [0];
        for (const lvl of lvls) {
          const kids = this.items.filter((c) => c.on === P.id && (!multi || (c.lvl ?? surf.length - 1) === lvl));
          if (kids.some((c) => c.id)) continue;
          const z = kids.length ? (kids[0].z ?? 0) : P.wall ? 0.02 : 0;
          if (kids.some((c) => (c.z ?? 0) !== z)) continue;
          const have = new Set(kids.map((c) => c.k));
          const options = pool(P.k).filter((s) => !have.has(kOf(s)));
          if (!options.length) continue;
          const add = this.ctx.pick(options);
          const specs: Spec[] = [...kids.map((c) => (c.c !== undefined ? { k: c.k, c: c.c } : c.k)), add];
          const row = topRow(P.id!, P.k, specs, { lvl: multi ? lvl : undefined, z });
          if (row.length !== specs.length) continue;
          this.items = this.items.filter((c) => !kids.includes(c));
          this.items.push(...row);
          changed = true;
          break;
        }
      }
    }
  }

  /** Hang one piece of decor where it spreads the decor out best. */
  hangDecor(k: string, extra: Spec[] = []): boolean {
    const { H, rnd } = this.ctx;
    const [w, h] = sz(k);
    let best: { wall: WallId; u: number; y: number; score: number } | null = null;
    for (const wall of ['R', 'L'] as WallId[]) {
      const len = this.len(wall);
      for (let u = w / 2 + 0.1; u <= len - w / 2 - 0.06; u += 0.1) {
        const top = this.topUnder(wall, u - w / 2, u + w / 2);
        const tall = k === 'wallShelf' ? 0.6 : h;
        let y = k === 'clock' ? Math.max(2.0, top + 0.12) : k === 'wallShelf' ? Math.max(1.55, top + 0.22) : k === 'cinemaScreen' ? 1.05 : Math.max(1.2, top + 0.12);
        if (y + tall > H - 0.16) {
          y = H - 0.16 - tall;
          if (y < top + 0.05) continue;
        }
        const hr: Hung = { wall, a: u - w / 2, b: u + w / 2, y0: y, y1: y + tall };
        if (!this.hangFree(hr)) continue;
        // spread out: far from other decor and windows, not too high
        let near = 3;
        for (const o of this.hung) if (o.wall === wall) near = Math.min(near, Math.max(0, Math.max(o.a - hr.b, hr.a - o.b)));
        for (const o of this.windowsOn(wall)) near = Math.min(near, Math.max(0, Math.abs(o.at - u) - (o.w ?? 1.2) / 2 - w / 2));
        const score = -Math.min(near, 1.6) + Math.max(0, y - 1.6) * 0.6 + rnd() * 0.5;
        if (!best || score < best.score) best = { wall, u, y, score };
      }
    }
    if (!best) return false;
    const p = new Placer(best.wall, 0);
    const id = this.ctx.id(k);
    const items: PlacementDef[] = [p.hang(k, best.u, best.y, { id, c: this.ctx.col(k, this.hung.length) })];
    if (k === 'wallShelf') items.push(...topRow(id, 'wallShelf', extra, { z: 0.02 }));
    if (k === 'wallShelf' && items.length < 2) return false;
    this.add({ items });
    return true;
  }
}

/* ------------------------------------------------------------------ */
/* openings, cat spots, the whole room                                  */
/* ------------------------------------------------------------------ */

function makeOpenings(spec: RoomSpec, world: number, rnd: () => number): Opening[] {
  const [W, D] = SIZES[world];
  const out: Opening[] = [{ wall: 'L', at: r3(D - 0.66), kind: 'door', w: 0.94 }];
  const style = spec.windows ?? 'window';
  if (style === 'none') return out;
  const n = spec.windowCount ?? (world === 0 ? 1 : world === 1 ? 1 + Math.floor(rnd() * 2) : 2);
  // spread the windows over the right wall, a little off-grid
  for (let i = 0; i < n; i++) {
    const kind = style === 'mixed' ? (['window', 'arch', 'round'] as const)[Math.floor(rnd() * 3)] : style;
    const slot = W / n;
    const at = r3(slot * (i + 0.5) + (rnd() - 0.5) * slot * 0.35);
    if (kind === 'round') out.push({ wall: 'R', at: Math.max(0.8, Math.min(W - 0.8, at)), kind, w: 0.9, y: 1.55 });
    else if (kind === 'arch') out.push({ wall: 'R', at: Math.max(0.9, Math.min(W - 0.9, at)), kind, w: 1.1, h: 1.25, y: 1.65 });
    else out.push({ wall: 'R', at: Math.max(0.9, Math.min(W - 0.9, at)), kind, w: r3(0.95 + rnd() * 0.35), h: 1.25, y: 1.2 });
  }
  return out;
}

const SOFT_SEATS = new Set(['sofa', 'cloudSofa']);
const BEDS = new Set(['bed', 'bigBed', 'shellBed']);

/** surfaces that keep exactly what their module put on them */
const NO_DRESS = new Set(['bed', 'bigBed', 'shellBed', 'sofa', 'cloudSofa', 'cinemaSeat', 'stove']);

/** what may be added to each kind of surface besides the room's own goods */
const DRESS: Record<string, Spec[]> = {
  nightstand: ['books', 'plantSmall', 'mug', 'candles', 'bookStack'],
  dresser: ['flowerVase', 'candles', 'plantSmall', 'jewelryBox', 'books'],
  desk: ['books', 'mug', 'plantSmall', 'penCup', 'bookStack'],
  vanity: ['perfume', 'jewelryBox', 'flowerVase', 'candles'],
  counter: ['jars', 'fruitBowl', 'breadBasket', 'teapot', 'plates', 'kettle'],
  coffeeTable: ['books', 'candles', 'mug', 'flowerVase', 'fruitBowl'],
  lowTable: ['teapot', 'candles', 'mug', 'fruitBowl', 'books'],
  roundTable: ['flowerVase', 'mug', 'candles', 'plates', 'teapot'],
  sideTable: ['plantSmall', 'mug', 'books', 'candles'],
  diningTable: ['plates', 'flowerVase', 'candles', 'mug', 'teapot', 'fruitBowl'],
  washbasin: ['towels', 'bottles', 'toothCup', 'duck'],
  piano: ['candles', 'flowerVase', 'books'],
  fireplace: ['candles', 'lantern', 'plantSmall', 'flowerVase'],
  bookcase: ['books', 'bookStack'],
  wallShelf: ['books', 'plantSmall', 'candles'],
};
/** surfaces where the room's own goods are on show too */
const SHOWS_GOODS = new Set(['bookcase', 'wallShelf', 'displayCase', 'shopCounter', 'dresser', 'counter', 'roundTable', 'coffeeTable', 'lowTable', 'sideTable', 'diningTable']);

function catSpots(L: Layout): CatSpotDef[] {
  const out: CatSpotDef[] = [...L.cat];
  const basket = L.items.find((p) => p.k === 'catBed' && p.id);
  if (basket && !out.some((c) => c.on === basket.id)) out.unshift({ on: basket.id, x: 0, z: 0, y: -0.17, pose: 'sleep', r: 0.5 });
  const soft = L.items.find((p) => SOFT_SEATS.has(p.k) && p.id);
  if (soft && !out.some((c) => c.on === soft.id)) out.push({ on: soft.id, x: 0.3, z: 0.1, pose: 'loaf', r: 0.6 });
  const bed = L.items.find((p) => BEDS.has(p.k) && p.id);
  if (bed && out.length < 3 && !out.some((c) => c.on === bed.id)) out.push({ on: bed.id, x: -0.22, z: 0.45, pose: 'loaf', r: 0.4 });
  // a free spot on the floor, toward the front of the room
  const { W, D } = L.ctx;
  const solid = L.items
    .filter((p) => !p.on && !p.wall && ITEMS[p.k].mount !== 'flat')
    .map((p) => {
      const [w, , d] = sz(p.k);
      const odd = (p.r ?? 0) % 2 === 1;
      const fw = (odd ? d : w) * (p.s ?? 1);
      const fd = (odd ? w : d) * (p.s ?? 1);
      return { x0: (p.x ?? 0) - fw / 2, x1: (p.x ?? 0) + fw / 2, z0: (p.z ?? 0) - fd / 2, z1: (p.z ?? 0) + fd / 2 };
    });
  let best: { x: number; z: number; s: number } | null = null;
  for (let x = 0.6; x <= W - 0.4; x += 0.1)
    for (let z = 0.6; z <= D - 0.4; z += 0.1) {
      const me = { x0: x - 0.38, x1: x + 0.38, z0: z - 0.38, z1: z + 0.38 };
      if (solid.some((r) => overlap(me, r) > 0) || overlap(me, L.door) > 0) continue;
      const s = Math.hypot(x - W * 0.62, z - D * 0.66);
      if (!best || s < best.s) best = { x, z, s };
    }
  if (best) out.push({ x: r3(best.x), z: r3(best.z), pose: out.length ? 'sit' : 'loaf' });
  return out.slice(0, 3);
}

function shuffle<T>(a: T[], rnd: () => number): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

function attempt(spec: RoomSpec, world: number, ctx: Ctx, openings: Opening[], why?: string[]): RoomDef | null {
  const [lo, hi] = BASE_RANGES[world];
  const target = Math.max(lo, Math.min(hi, spec.target));
  const L = new Layout(ctx, openings);
  const r = spec.recipe;
  for (const f of r.must) {
    const m = f(ctx);
    if (m && !L.place(m, hi)) {
      why?.push(`must ${m.name} (${m.w.toFixed(2)}×${m.d.toFixed(2)}) did not fit`);
      return null;
    }
  }
  for (const f of shuffle(r.opt, ctx.rnd)) {
    if (L.count >= target - 2) break;
    const m = f(ctx);
    if (m) L.place(m, target + 2 <= hi ? target + 2 : hi);
  }
  // a rug (two in the big rooms) on the open floor makes it feel lived in
  const rugs = L.items.filter((p) => ITEMS[p.k].mount === 'flat' && p.k.startsWith('rug')).length;
  if (r.rug !== null) {
    const kinds = r.rug ? [r.rug] : ctx.chance(0.5) ? ['rugRound', 'rugRect'] : ['rugRect', 'rugRound'];
    for (let i = rugs; i < (world >= 3 ? 2 : 1) && L.count < hi; i++) L.placeRug(kinds[i % kinds.length]);
  }
  // fill: floor pieces in the gaps, then the walls
  let guard = 0;
  const fills = shuffle(r.fill, ctx.rnd);
  while (L.count < target && guard++ < 120) {
    const roll = ctx.rnd();
    let ok = false;
    if (roll < 0.45 && fills.length) {
      const k = fills[guard % fills.length];
      const [w, h, d] = sz(k);
      ok = L.placeWall(
        {
          kind: 'wall',
          name: k,
          w: w + 0.08,
          d: d + 0.2,
          tall: h,
          over: h + 0.15,
          prefer: ctx.chance(0.5) ? 'corner' : 'any',
          build: (p, c) => ({ items: [p.put(k, (w + 0.08) / 2, d / 2 + 0.08, { id: c.id(k), c: c.col(k, guard) })] }),
        },
        hi,
      );
    } else if (roll < 0.75 && r.goods.length && L.count + 3 <= hi) {
      ok = L.hangDecor('wallShelf', ctx.some(r.goods, ctx.chance(0.5) ? 3 : 2));
    } else if (r.decor.length) {
      // one clock per room, at most two mirrors and menu boards
      const cap: Record<string, number> = { clock: 1, mirror: 2, menuBoard: 2 };
      const kinds = r.decor.filter((k) => L.hungCount(k) < (cap[k] ?? 99));
      if (kinds.length) ok = L.hangDecor(ctx.pick(kinds));
    }
    if (!ok && guard > 90) break;
  }
  // top up with small things on the furniture that still has room
  if (L.count < target) {
    const goods = r.goods.filter((s) => ITEMS[kOf(s)]?.mount === 'surface');
    L.dress((pk) => [...(DRESS[pk] ?? []), ...(SHOWS_GOODS.has(pk) ? goods : [])], target);
  }
  if (L.count < lo || L.count > hi) {
    why?.push(`count ${L.count} outside ${lo}–${hi} (target ${target})`);
    return null;
  }
  const cat = catSpots(L);
  return { name: spec.name, size: [ctx.W, ctx.D], wallH: ctx.H, theme: spec.theme, openings, items: L.items, cat };
}

/** Lay out a room from its spec; deterministic for the same spec. `why` collects the reasons attempts failed (dev aid). */
export function composeRoom(spec: RoomSpec, world: number, why?: string[]): RoomDef {
  const [W, D] = SIZES[world];
  const H = HEIGHTS[world];
  const seed = hashString(spec.name);
  const openings = makeOpenings(spec, world, mulberry32(seed ^ 0x5bd1e995));
  const [lo, hi] = BASE_RANGES[world];
  const target = Math.max(lo, Math.min(hi, spec.target));
  // the first valid layout that comes close to the wanted size wins; otherwise the fullest valid one
  let best: RoomDef | null = null;
  let fallback: RoomDef | null = null;
  let fewest = Infinity;
  for (let k = 0; k < 60; k++) {
    const ctx = new Ctx(W, D, H, mulberry32(seed + k * 7919), seed % 5);
    ctx.jit = Math.min(1, k / 30);
    const def = attempt(spec, world, ctx, openings, why);
    if (!def) continue;
    const errs = validateRoom(def, world, BASE_RANGES[world]).filter((x) => x.severity === 'error');
    const errors = errs.length;
    if (errors) why?.push(...errs.map((e) => `invalid: ${e.msg}`));
    if (!errors) {
      if (def.items.length >= target - 2) return def;
      if (!best || def.items.length > best.items.length) best = def;
      continue;
    }
    if (errors < fewest) {
      fewest = errors;
      fallback = def;
    }
  }
  if (best) return best;
  if (fallback) return fallback;
  throw new Error(`Could not lay out ${spec.name}`);
}
