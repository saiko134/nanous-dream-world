/**
 * Dream Blocks — the rules, without any drawing.
 *
 * An 8 × 8 quilt. You always get three pieces; put them down in any order,
 * they never rotate. A full row or column dissolves. Clearing again within a
 * few placements keeps a streak going that multiplies the points. There is no
 * gravity, no clock and no last level: the points simply go on.
 *
 * Our own twist is the cat: every dissolved block fills its dream meter (fish
 * treats fill it faster). A full meter means one paw swipe that sweeps the two
 * fullest rows off the quilt — so a tight spot is never the end while the cat
 * is awake.
 */
export const N = 8;
export const COLORS = 7;
/** a streak survives this many placements without a clear */
export const STREAK_PATIENCE = 2;
export const MAX_STREAK = 8;
export const ALL_CLEAR_BONUS = 300;
export const METER_START = 40;
export const METER_STEP = 12;
export const METER_MAX = 112;
export const TREAT_FILL = 10;

export interface Shape {
  id: number;
  w: number;
  h: number;
  cells: [number, number][];
  /** one bit mask per row */
  rows: number[];
  size: number;
  weight: number;
  /** 0 small … 1 bulky: bulky pieces show up more often as the score climbs */
  bulk: number;
}

export interface Piece {
  shape: number;
  color: number;
  /** index of the cell that carries a fish treat, or -1 */
  treat: number;
}

/** pattern, weight of the whole family, bulkiness */
const FAMILIES: [string, number, number][] = [
  ['X', 3, 0],
  ['XX', 7, 0],
  ['XXX', 10, 0.2],
  ['XXXX', 9, 0.5],
  ['XXXXX', 6, 0.9],
  ['XX/XX', 12, 0.3],
  ['XXX/XXX', 10, 0.8],
  ['XXX/XXX/XXX', 6, 1],
  ['X./XX', 10, 0.1],
  ['X../X../XXX', 8, 0.9],
  ['X../XXX', 8, 0.4],
  ['..X/XXX', 8, 0.4],
  ['.X./XXX', 8, 0.4],
  ['.XX/XX.', 5, 0.5],
  ['XX./.XX', 5, 0.5],
];

function rotate(p: string[]): string[] {
  const h = p.length;
  const w = p[0].length;
  return Array.from({ length: w }, (_, y) => Array.from({ length: h }, (_, x) => p[h - 1 - x][y]).join(''));
}

export const SHAPES: Shape[] = (() => {
  const out: Shape[] = [];
  for (const [pat, weight, bulk] of FAMILIES) {
    const seen = new Map<string, string[]>();
    let p = pat.split('/');
    for (let r = 0; r < 4; r++) {
      if (!seen.has(p.join('/'))) seen.set(p.join('/'), p);
      p = rotate(p);
    }
    for (const q of seen.values()) {
      const cells: [number, number][] = [];
      q.forEach((row, y) => row.split('').forEach((c, x) => c === 'X' && cells.push([x, y])));
      out.push({
        id: out.length,
        w: q[0].length,
        h: q.length,
        cells,
        rows: q.map((row) => row.split('').reduce((m, c, x) => (c === 'X' ? m | (1 << x) : m), 0)),
        size: cells.length,
        weight: weight / seen.size,
        bulk,
      });
    }
  }
  return out;
})();

/* ------------------------------------------------------------------ */
/* Bit boards (one byte per row) — used by the piece dealer and tests    */
/* ------------------------------------------------------------------ */

export type Bits = number[];

export const fits = (b: Bits, s: Shape, x: number, y: number): boolean => {
  if (x < 0 || y < 0 || x + s.w > N || y + s.h > N) return false;
  for (let r = 0; r < s.h; r++) if (b[y + r] & (s.rows[r] << x)) return false;
  return true;
};

export const fitsAnywhere = (b: Bits, s: Shape): boolean => {
  for (let y = 0; y + s.h <= N; y++) for (let x = 0; x + s.w <= N; x++) if (fits(b, s, x, y)) return true;
  return false;
};

/** Puts a shape down and dissolves full lines; returns the new board and how many lines went. */
export function drop(b: Bits, s: Shape, x: number, y: number): { bits: Bits; lines: number } {
  const c = b.slice();
  for (let r = 0; r < s.h; r++) c[y + r] |= s.rows[r] << x;
  let cols = 0xff;
  let lines = 0;
  for (let r = 0; r < N; r++) cols &= c[r];
  for (let r = 0; r < N; r++)
    if (c[r] === 0xff) {
      c[r] = 0;
      lines++;
    }
  if (cols) for (let r = 0; r < N; r++) c[r] &= ~cols;
  for (let i = 0; i < N; i++) if (cols & (1 << i)) lines++;
  return { bits: c, lines };
}

const ORDERS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];

/** Can all three pieces be put down in some order? */
export function solvable(b: Bits, hand: Shape[]): boolean {
  const go = (bits: Bits, order: number[], k: number): boolean => {
    if (k === order.length) return true;
    const s = hand[order[k]];
    if (k === order.length - 1) return fitsAnywhere(bits, s);
    for (let y = 0; y + s.h <= N; y++)
      for (let x = 0; x + s.w <= N; x++) if (fits(bits, s, x, y) && go(drop(bits, s, x, y).bits, order, k + 1)) return true;
    return false;
  };
  return ORDERS.some((o) => go(b, o, 0));
}

/* ------------------------------------------------------------------ */
/* Points                                                               */
/* ------------------------------------------------------------------ */

/** 10 for one line, 30 for two, 60 for three, 100 for four … times the streak. */
export const linePoints = (lines: number, streak: number) => 5 * lines * (lines + 1) * Math.max(1, Math.min(MAX_STREAK, streak));

/* ------------------------------------------------------------------ */
/* The game                                                             */
/* ------------------------------------------------------------------ */

export interface BlocksSave {
  v: 1;
  /** -1 empty, else a colour */
  cells: number[];
  treats: number[];
  hand: (Piece | null)[];
  score: number;
  lines: number;
  streak: number;
  /** placements since the last clear */
  idle: number;
  bestStreak: number;
  placed: number;
  meter: number;
  swipes: number;
  rng: number;
  timeMs: number;
}

export interface PlaceResult {
  /** the cells the piece landed on */
  cells: number[];
  color: number;
  rows: number[];
  cols: number[];
  /** dissolved cells with the colour they had */
  cleared: { i: number; color: number; treat: boolean }[];
  placePoints: number;
  clearPoints: number;
  bonus: number;
  streak: number;
  allClear: boolean;
  treats: number;
  dealt: boolean;
  meterFull: boolean;
}

export interface SwipeResult {
  rows: number[];
  cleared: { i: number; color: number; treat: boolean }[];
  points: number;
}

export class Blocks {
  cells: number[];
  treats: Set<number>;
  hand: (Piece | null)[];
  score = 0;
  lines = 0;
  streak = 0;
  idle = 0;
  bestStreak = 0;
  placed = 0;
  meter = 0;
  swipes = 0;
  timeMs = 0;
  private rng: number;

  constructor(seed: number, save?: BlocksSave | null) {
    this.rng = seed >>> 0;
    if (save) {
      this.cells = save.cells.slice();
      this.treats = new Set(save.treats);
      this.hand = save.hand.map((p) => (p ? { ...p } : null));
      this.score = save.score;
      this.lines = save.lines;
      this.streak = save.streak;
      this.idle = save.idle;
      this.bestStreak = save.bestStreak;
      this.placed = save.placed;
      this.meter = save.meter;
      this.swipes = save.swipes;
      this.timeMs = save.timeMs;
      this.rng = save.rng >>> 0;
    } else {
      this.cells = new Array(N * N).fill(-1);
      this.treats = new Set();
      this.hand = [null, null, null];
      this.deal();
    }
  }

  save(): BlocksSave {
    return {
      v: 1,
      cells: this.cells.slice(),
      treats: [...this.treats],
      hand: this.hand.map((p) => (p ? { ...p } : null)),
      score: this.score,
      lines: this.lines,
      streak: this.streak,
      idle: this.idle,
      bestStreak: this.bestStreak,
      placed: this.placed,
      meter: this.meter,
      swipes: this.swipes,
      rng: this.rng,
      timeMs: Math.round(this.timeMs),
    };
  }

  static valid(s: unknown): s is BlocksSave {
    const b = s as BlocksSave | null;
    return !!b && b.v === 1 && Array.isArray(b.cells) && b.cells.length === N * N && Array.isArray(b.hand) && b.hand.length === 3 && b.hand.some(Boolean);
  }

  /** a small seeded generator whose state fits in the save */
  private rand(): number {
    this.rng = (this.rng + 0x6d2b79f5) >>> 0;
    let t = this.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  get bits(): Bits {
    return Array.from({ length: N }, (_, y) => {
      let m = 0;
      for (let x = 0; x < N; x++) if (this.cells[y * N + x] >= 0) m |= 1 << x;
      return m;
    });
  }

  get filled() {
    return this.cells.reduce((n, c) => n + (c >= 0 ? 1 : 0), 0);
  }

  /** cells the meter needs before the cat wakes up; a little more every time */
  get meterNeed() {
    return Math.min(METER_MAX, METER_START + this.swipes * METER_STEP);
  }

  get catReady() {
    return this.meter >= this.meterNeed;
  }

  shape(p: Piece) {
    return SHAPES[p.shape];
  }

  canPlace(p: Piece, x: number, y: number): boolean {
    const s = SHAPES[p.shape];
    if (x < 0 || y < 0 || x + s.w > N || y + s.h > N) return false;
    return s.cells.every(([cx, cy]) => this.cells[(y + cy) * N + x + cx] < 0);
  }

  hasRoom(p: Piece): boolean {
    return fitsAnywhere(this.bits, SHAPES[p.shape]);
  }

  /** the lines that would dissolve if this piece went down here */
  linesFor(p: Piece, x: number, y: number): { rows: number[]; cols: number[] } {
    const s = SHAPES[p.shape];
    const add = new Set(s.cells.map(([cx, cy]) => (y + cy) * N + x + cx));
    const has = (i: number) => this.cells[i] >= 0 || add.has(i);
    const rows: number[] = [];
    const cols: number[] = [];
    for (let a = 0; a < N; a++) {
      let r = true;
      let c = true;
      for (let k = 0; k < N; k++) {
        if (!has(a * N + k)) r = false;
        if (!has(k * N + a)) c = false;
      }
      if (r) rows.push(a);
      if (c) cols.push(a);
    }
    return { rows, cols };
  }

  place(h: number, x: number, y: number): PlaceResult | null {
    const p = this.hand[h];
    if (!p || !this.canPlace(p, x, y)) return null;
    const s = SHAPES[p.shape];
    const { rows, cols } = this.linesFor(p, x, y);
    const cells = s.cells.map(([cx, cy]) => (y + cy) * N + x + cx);
    cells.forEach((i, k) => {
      this.cells[i] = p.color;
      if (k === p.treat) this.treats.add(i);
    });
    this.hand[h] = null;
    this.placed++;

    const n = rows.length + cols.length;
    const cleared: PlaceResult['cleared'] = [];
    let treats = 0;
    if (n) {
      this.streak = Math.min(MAX_STREAK, this.streak + 1);
      this.idle = 0;
      const gone = new Set<number>();
      for (const r of rows) for (let k = 0; k < N; k++) gone.add(r * N + k);
      for (const c of cols) for (let k = 0; k < N; k++) gone.add(k * N + c);
      for (const i of gone) {
        const treat = this.treats.delete(i);
        if (treat) treats++;
        cleared.push({ i, color: this.cells[i], treat });
        this.cells[i] = -1;
      }
    } else if (++this.idle > STREAK_PATIENCE) this.streak = 0;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    this.lines += n;

    const placePoints = s.size;
    const clearPoints = n ? linePoints(n, this.streak) : 0;
    const allClear = n > 0 && this.filled === 0;
    const bonus = allClear ? ALL_CLEAR_BONUS : 0;
    this.score += placePoints + clearPoints + bonus;

    const wasReady = this.catReady;
    this.meter = Math.min(this.meterNeed, this.meter + cleared.length + treats * TREAT_FILL);

    const dealt = this.hand.every((q) => !q);
    if (dealt) this.deal();
    return { cells, color: p.color, rows, cols, cleared, placePoints, clearPoints, bonus, streak: this.streak, allClear, treats, dealt, meterFull: !wasReady && this.catReady };
  }

  /** the two fullest rows: what the cat's paw would sweep */
  swipeRows(): number[] {
    const count = Array.from({ length: N }, (_, y) => {
      let c = 0;
      for (let x = 0; x < N; x++) if (this.cells[y * N + x] >= 0) c++;
      return { y, c };
    });
    // prefer two rows side by side: the paw makes one broad sweep
    let best = 0;
    let top = -1;
    for (let y = 0; y < N - 1; y++) {
      const v = count[y].c + count[y + 1].c;
      if (v > best) {
        best = v;
        top = y;
      }
    }
    return top < 0 ? [] : [top, top + 1];
  }

  swipe(): SwipeResult | null {
    if (!this.catReady) return null;
    const rows = this.swipeRows();
    if (!rows.length) return null;
    const cleared: SwipeResult['cleared'] = [];
    for (const r of rows)
      for (let k = 0; k < N; k++) {
        const i = r * N + k;
        if (this.cells[i] < 0) continue;
        cleared.push({ i, color: this.cells[i], treat: this.treats.delete(i) });
        this.cells[i] = -1;
      }
    const points = cleared.length * 5;
    this.score += points;
    this.meter = 0;
    this.swipes++;
    return { rows, cleared, points };
  }

  /** nothing in the hand fits any more */
  get stuck() {
    return this.hand.every((p) => !p || !this.hasRoom(p));
  }

  /** stuck, and the cat is asleep too */
  get over() {
    return this.stuck && !this.catReady;
  }

  /* ---------------- dealing ---------------- */

  private pick(pool: Shape[], level: number): Shape {
    const w = pool.map((s) => s.weight * (1 + (s.bulk - 0.4) * level * 0.9));
    let r = this.rand() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) if ((r -= w[i]) <= 0) return pool[i];
    return pool[pool.length - 1];
  }

  /**
   * Three new pieces. A hand is only dealt when all three can be put down in
   * some order, so losing always has a reason. Early on the dealer is kind and
   * often slips in a piece that finishes a line; that kindness fades.
   */
  private deal() {
    const bits = this.bits;
    const level = Math.min(1, this.score / 12000);
    const kind = 0.62 - level * 0.34;
    const helpers = SHAPES.filter((s) => {
      for (let y = 0; y + s.h <= N; y++) for (let x = 0; x + s.w <= N; x++) if (fits(bits, s, x, y) && drop(bits, s, x, y).lines) return true;
      return false;
    });
    let hand: Shape[] | null = null;
    for (let k = 0; k < 40 && !hand; k++) {
      const h = [0, 1, 2].map((i) => (i === 0 && helpers.length && this.rand() < kind ? this.pick(helpers, level) : this.pick(SHAPES, level)));
      // never three of the same
      if (h[0] === h[1] && h[1] === h[2]) continue;
      if (solvable(bits, h)) hand = h;
    }
    const small = SHAPES.filter((s) => s.size <= 3);
    for (let k = 0; k < 40 && !hand; k++) {
      const h = [0, 1, 2].map(() => this.pick(small, 0));
      if (solvable(bits, h)) hand = h;
    }
    hand ??= [SHAPES[0], SHAPES[0], SHAPES[0]];
    // shuffle, and give each piece its own colour
    const order = ORDERS[Math.floor(this.rand() * 6)];
    const colors = Array.from({ length: COLORS }, (_, i) => i);
    this.hand = order.map((k) => {
      const color = colors.splice(Math.floor(this.rand() * colors.length), 1)[0];
      const s = hand![k];
      const treat = s.size > 1 && this.rand() < 0.16 ? Math.floor(this.rand() * s.size) : -1;
      return { shape: s.id, color, treat };
    });
  }
}

/* ------------------------------------------------------------------ */
/* A careful bot (balance tests, and the attract mode in the hub)        */
/* ------------------------------------------------------------------ */

/** How comfortable a board is: open space in one piece, few ragged edges. */
export function comfort(b: Bits): number {
  let edges = 0;
  let filled = 0;
  let holes = 0;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const on = (b[y] >> x) & 1;
      filled += on;
      const r = x + 1 < N ? (b[y] >> (x + 1)) & 1 : 1;
      const d = y + 1 < N ? (b[y + 1] >> x) & 1 : 1;
      if (on !== r) edges++;
      if (on !== d) edges++;
      if (!on) {
        const l = x > 0 ? (b[y] >> (x - 1)) & 1 : 1;
        const u = y > 0 ? (b[y - 1] >> x) & 1 : 1;
        if (l + r + u + d >= 4) holes += 2;
        else if (l + r + u + d === 3) holes += 0.6;
      }
    }
  return -edges - holes * 3 - filled * 0.8;
}

export interface BotMove {
  hand: number;
  x: number;
  y: number;
}

/** One-piece lookahead. `slip` makes it careless now and then, like a person. */
export function botMove(g: Blocks, rand: () => number, slip = 0): BotMove | null {
  const bits = g.bits;
  const all: (BotMove & { v: number })[] = [];
  g.hand.forEach((p, hand) => {
    if (!p) return;
    const s = SHAPES[p.shape];
    for (let y = 0; y + s.h <= N; y++)
      for (let x = 0; x + s.w <= N; x++) {
        if (!fits(bits, s, x, y)) continue;
        const d = drop(bits, s, x, y);
        all.push({ hand, x, y, v: comfort(d.bits) + d.lines * 14 + s.size * 0.6 });
      }
  });
  if (!all.length) return null;
  all.sort((a, b) => b.v - a.v);
  if (rand() < slip) return all[Math.min(all.length - 1, Math.floor(rand() * Math.max(2, all.length * 0.25)))];
  return all[0];
}
