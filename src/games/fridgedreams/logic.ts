/**
 * Fridge Dreams — the rules, without any drawing.
 *
 * A fridge is a set of bays (shelves, a drawer, a freezer, door racks), each a
 * little grid. Groceries come in baskets. Something stands when every part of
 * its base rests on the shelf, on the cat's tin or on something flat. Anything
 * may be taken out again as long as nothing stands on it, so a fridge can never
 * get stuck. The level is done when everything is inside.
 */
import { GOODS, cellsOf, type Cell, type GoodId } from './goods';
import type { StorageId } from './storages';
import type { Note } from './notes';

export type BayKind = 'shelf' | 'drawer' | 'door' | 'freezer';

export interface Bay {
  kind: BayKind;
  w: number;
  h: number;
  /** cells taken by the cat's own tin (flat on top, never moves) */
  tins: readonly Cell[];
  /** bottom-left corner in fridge units (one cell = 1) */
  x: number;
  y: number;
}

export interface Thing {
  good: GoodId;
  /** colour variant */
  v: number;
  /** which basket brings it (0 = first) */
  basket: number;
  /** a turnable box can arrive lying the "wrong" way */
  startTurned: boolean;
}

export interface Spot {
  bay: number;
  x: number;
  y: number;
  turned: boolean;
}

export interface FridgeLevel {
  index: number;
  world: number;
  /** what kind of place this is */
  storage: StorageId;
  bays: Bay[];
  /** inside measurements */
  W: number;
  H: number;
  things: Thing[];
  /** one way in which everything fits */
  solution: Spot[];
  baskets: number;
  /** cells that stay free in that solution */
  spare: number;
  parMs: number;
  parRepacks: number;
  /** what Dudley asks for here, in some of the levels (notes.ts) */
  note: Note | null;
}

export type Refusal = 'cold' | 'notcold' | 'fresh' | 'full' | 'floating';

export interface FridgeSave {
  v: 1;
  spots: (Spot | null)[];
  turned: boolean[];
  basket: number;
  repacks: number;
  timeMs: number;
  /** hints bought so far; `help`: the last one is still showing */
  hints?: number;
  help?: boolean;
}

export const EMPTY = -1;
export const TIN = -2;

export class Fridge {
  spots: (Spot | null)[];
  /** which way a thing is held outside the fridge */
  turned: boolean[];
  /** the last basket that has arrived */
  basket = 0;
  /** how often something that already stood in the fridge was picked up again */
  repacks = 0;
  timeMs = 0;
  /** per bay: which thing covers a cell (row by row from the bottom) */
  grids: Int16Array[];
  private history: { spots: (Spot | null)[]; turned: boolean[]; basket: number }[] = [];

  constructor(
    readonly level: FridgeLevel,
    save: FridgeSave | null = null,
  ) {
    const n = level.things.length;
    this.spots = save ? save.spots.map((s) => (s ? { ...s } : null)) : new Array<Spot | null>(n).fill(null);
    this.turned = save ? save.turned.slice() : level.things.map((t) => t.startTurned);
    if (save) {
      this.basket = save.basket;
      this.repacks = save.repacks;
      this.timeMs = save.timeMs;
    }
    this.grids = this.buildGrids();
  }

  static valid(s: unknown, level: FridgeLevel): s is FridgeSave {
    const o = s as FridgeSave;
    if (!o || o.v !== 1 || !Array.isArray(o.spots) || o.spots.length !== level.things.length || !Array.isArray(o.turned) || o.turned.length !== level.things.length) return false;
    if (typeof o.basket !== 'number' || o.basket < 0 || o.basket >= level.baskets) return false;
    // replay the save from the bottom up: a changed level never loads a broken fridge
    const f = new Fridge(level);
    f.basket = o.basket;
    const order = o.spots.map((p, i) => ({ p, i })).filter((q): q is { p: Spot; i: number } => !!q.p);
    order.sort((a, b) => a.p.y - b.p.y);
    for (const { p, i } of order) {
      if (!level.bays[p.bay] || level.things[i].basket > o.basket) return false;
      f.turned[i] = p.turned;
      if (f.check(i, p.bay, p.x, p.y)) return false;
      f.put(i, p.bay, p.x, p.y);
    }
    return true;
  }

  save(): FridgeSave {
    return { v: 1, spots: this.spots.map((s) => (s ? { ...s } : null)), turned: this.turned.slice(), basket: this.basket, repacks: this.repacks, timeMs: Math.round(this.timeMs) };
  }

  /* ---------------- looking ---------------- */

  private buildGrids() {
    const grids = this.level.bays.map((b) => {
      const g = new Int16Array(b.w * b.h).fill(EMPTY);
      for (const [x, y] of b.tins) g[y * b.w + x] = TIN;
      return g;
    });
    this.spots.forEach((s, i) => {
      if (!s) return;
      const b = this.level.bays[s.bay];
      for (const [cx, cy] of cellsOf(this.level.things[i].good, s.turned).cells) grids[s.bay][(s.y + cy) * b.w + s.x + cx] = i;
    });
    return grids;
  }

  at(bay: number, x: number, y: number): number {
    const b = this.level.bays[bay];
    return x < 0 || y < 0 || x >= b.w || y >= b.h ? EMPTY : this.grids[bay][y * b.w + x];
  }

  /** May this kind of thing be in this kind of bay at all? */
  static zone(good: GoodId, kind: BayKind): Refusal | null {
    const d = GOODS[good];
    if (kind === 'freezer') return d.cold ? null : 'notcold';
    if (d.cold) return 'cold';
    if (kind === 'drawer' && !d.fresh) return 'fresh';
    return null;
  }

  /** Why a thing cannot go here, or null when it can. */
  check(i: number, bay: number, x: number, y: number): Refusal | null {
    const t = this.level.things[i];
    const b = this.level.bays[bay];
    const zone = Fridge.zone(t.good, b.kind);
    if (zone) return zone;
    const { cells } = cellsOf(t.good, this.turned[i]);
    for (const [cx, cy] of cells) {
      const px = x + cx;
      const py = y + cy;
      if (px < 0 || py < 0 || px >= b.w || py >= b.h) return 'full';
      const q = this.at(bay, px, py);
      if (q !== EMPTY && q !== i) return 'full';
    }
    for (const [cx, cy] of cells) {
      if (cells.some((c) => c[0] === cx && c[1] === cy - 1)) continue;
      const py = y + cy - 1;
      if (py < 0) continue;
      const q = this.at(bay, x + cx, py);
      if (q === TIN) continue;
      if (q === EMPTY || q === i || !GOODS[this.level.things[q].good].top) return 'floating';
    }
    return null;
  }

  /** Things that stand directly on this one. */
  carries(i: number): number[] {
    const s = this.spots[i];
    if (!s) return [];
    const out = new Set<number>();
    for (const [cx, cy] of cellsOf(this.level.things[i].good, s.turned).cells) {
      const q = this.at(s.bay, s.x + cx, s.y + cy + 1);
      if (q >= 0 && q !== i) out.add(q);
    }
    return [...out];
  }

  /** Groceries waiting outside the fridge. */
  get waiting(): number[] {
    return this.level.things.map((t, i) => (t.basket <= this.basket && !this.spots[i] ? i : -1)).filter((i) => i >= 0);
  }
  get placed() {
    return this.spots.reduce((n, s) => n + (s ? 1 : 0), 0);
  }
  get done() {
    return this.spots.every(Boolean);
  }
  /** 0 … 1: how much of the shopping is inside, measured in cells */
  get fill(): number {
    let a = 0;
    let n = 0;
    this.level.things.forEach((t, i) => {
      const k = GOODS[t.good].cells.length;
      n += k;
      if (this.spots[i]) a += k;
    });
    return a / n;
  }
  bayFull(bay: number) {
    return this.grids[bay].every((q) => q !== EMPTY);
  }
  /** the cells nothing stands in */
  gaps(): { bay: number; x: number; y: number }[] {
    const out: { bay: number; x: number; y: number }[] = [];
    this.level.bays.forEach((b, bay) => {
      for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (this.at(bay, x, y) === EMPTY) out.push({ bay, x, y });
    });
    return out;
  }

  /* ---------------- moving ---------------- */

  private put(i: number, bay: number, x: number, y: number) {
    this.spots[i] = { bay, x, y, turned: this.turned[i] };
    const b = this.level.bays[bay];
    for (const [cx, cy] of cellsOf(this.level.things[i].good, this.turned[i]).cells) this.grids[bay][(y + cy) * b.w + x + cx] = i;
  }

  private remember() {
    this.history.push({ spots: this.spots.slice(), turned: this.turned.slice(), basket: this.basket });
    if (this.history.length > 200) this.history.shift();
  }
  get canUndo() {
    return this.history.length > 0;
  }

  /** Puts a thing in the fridge (from the basket or from another shelf). Returns false when it does not fit. */
  place(i: number, bay: number, x: number, y: number): boolean {
    const from = this.spots[i];
    if (from && (from.bay === bay && from.x === x && from.y === y)) return false;
    if (from && this.carries(i).length) return false;
    if (this.level.things[i].basket > this.basket) return false;
    if (this.check(i, bay, x, y)) return false;
    // moving next to itself: it may not lean on its own old place
    this.remember();
    if (from) {
      this.repacks++;
      this.spots[i] = null;
    }
    this.grids = this.buildGrids();
    this.put(i, bay, x, y);
    return true;
  }

  /** Back into the basket. */
  takeOut(i: number): boolean {
    if (!this.spots[i] || this.carries(i).length) return false;
    this.remember();
    this.repacks++;
    this.spots[i] = null;
    this.grids = this.buildGrids();
    return true;
  }

  /** Turns a box that is waiting outside the fridge. */
  turn(i: number): boolean {
    if (!GOODS[this.level.things[i].good].turn || this.spots[i]) return false;
    this.turned[i] = !this.turned[i];
    return true;
  }

  /** The next basket arrives once the last one is empty. */
  nextBasket(): boolean {
    if (this.waiting.length || this.basket >= this.level.baskets - 1) return false;
    this.basket++;
    return true;
  }

  /** One step back. Taking something out of the fridge counts, also this way. */
  undo(): boolean {
    const h = this.history.pop();
    if (!h) return false;
    const moved = this.spots.some((s, i) => s && (!h.spots[i] || h.spots[i]!.bay !== s.bay || h.spots[i]!.x !== s.x || h.spots[i]!.y !== s.y));
    if (moved) this.repacks++;
    this.spots = h.spots;
    this.turned = h.turned;
    this.basket = h.basket;
    this.grids = this.buildGrids();
    return true;
  }
}
