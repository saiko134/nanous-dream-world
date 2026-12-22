/**
 * Jewel Dreams rules — organising a jumbled picture.
 *
 * The picture starts completely filled, but its jewels lie in patches on the
 * wrong places. You pick up a whole patch of one colour at once and choose
 * where it goes:
 *   • onto the open spots of its own colour: they fill, spreading out from the
 *     spot you tapped; jewels on their right spot are set and stay there;
 *   • into the storage bar, for later.
 * Whatever is left over stays in your hand. Lifting a patch opens the spots
 * underneath it, so the order in which you clear things is the puzzle.
 *
 * Nothing here can dead-end: there are always exactly as many open spots as
 * stored jewels, and every open spot has a loose jewel of its colour
 * somewhere — so when the storage is full there is always a patch to place.
 */
import type { Picture } from './types';
import type { Rand } from '../../core/util';

export interface SortBoard {
  w: number;
  h: number;
  /** colour that belongs on each cell, -1 outside the picture */
  want: Int16Array;
  /** all cells of the picture */
  cells: number[];
  /** the up to eight picture cells around each cell */
  near: number[][];
  colours: number;
  /** jewels per colour */
  total: number[];
}

/** Storage: `base` slots, and `bonus` more for each of the first `bonuses` finished colours. */
export interface Storage {
  base: number;
  bonus: number;
  bonuses: number;
}

export interface SortState {
  /** jewel on each cell, -1 = open spot (or outside the picture) */
  at: Int16Array;
  /** stored jewels; the same colour always sits together */
  tray: number[];
  /** storage bonuses earned */
  unlocked: number;
  moves: number;
  /** the storage has been completely full at some point */
  wasFull: boolean;
}

/** What you hold: a patch on the board, or all stored jewels of one colour. */
export type Hand = { from: 'board'; c: number; cells: number[] } | { from: 'tray'; c: number };

/** One jewel's journey. from -1 = out of storage, to -1 = into storage. */
export interface Hop {
  c: number;
  from: number;
  to: number;
}

export interface MoveResult {
  state: SortState;
  hops: Hop[];
  /** the colour whose last jewel just got home, or -1 */
  finished: number;
  /** a storage bonus was earned */
  bonus: boolean;
}

export function buildBoard(pic: Picture): SortBoard {
  const { w, h } = pic;
  const want = Int16Array.from(pic.cells);
  const cells: number[] = [];
  const near: number[][] = Array.from({ length: w * h }, () => []);
  const total = new Array(pic.palette.length).fill(0);
  for (let p = 0; p < want.length; p++) {
    if (want[p] < 0) continue;
    cells.push(p);
    total[want[p]]++;
    const x = p % w;
    const y = Math.floor(p / w);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const q = ny * w + nx;
        if (want[q] >= 0) near[p].push(q);
      }
  }
  return { w, h, want, cells, near, colours: pic.palette.length, total };
}

export const cloneSort = (s: SortState): SortState => ({ at: s.at.slice(), tray: s.tray.slice(), unlocked: s.unlocked, moves: s.moves, wasFull: s.wasFull });
export const capOf = (st: Storage, s: SortState) => st.base + st.bonus * Math.min(st.bonuses, s.unlocked);
export const maxCap = (st: Storage) => st.base + st.bonus * st.bonuses;
export const isLoose = (b: SortBoard, s: SortState, p: number) => p >= 0 && s.at[p] >= 0 && s.at[p] !== b.want[p];
export const isSolved = (b: SortBoard, s: SortState) => !s.tray.length && b.cells.every((p) => s.at[p] === b.want[p]);
export const homeCount = (b: SortBoard, s: SortState) => b.cells.reduce((n, p) => n + (s.at[p] === b.want[p] ? 1 : 0), 0);
export const trayCount = (s: SortState, c: number) => s.tray.reduce((n, v) => n + (v === c ? 1 : 0), 0);

/** The connected patch of loose jewels around cell p (diagonals count). */
export function patchAt(b: SortBoard, s: SortState, p: number): number[] {
  if (!isLoose(b, s, p)) return [];
  const c = s.at[p];
  const seen = new Set([p]);
  const out = [p];
  for (let i = 0; i < out.length; i++)
    for (const q of b.near[out[i]])
      if (!seen.has(q) && s.at[q] === c && b.want[q] !== c) {
        seen.add(q);
        out.push(q);
      }
  return out;
}

/** Every patch on the board. */
export function patches(b: SortBoard, s: SortState): { c: number; cells: number[] }[] {
  const seen = new Uint8Array(s.at.length);
  const out: { c: number; cells: number[] }[] = [];
  for (const p of b.cells) {
    const c = s.at[p];
    if (seen[p] || c < 0 || c === b.want[p]) continue;
    seen[p] = 1;
    const cells = [p];
    for (let i = 0; i < cells.length; i++)
      for (const q of b.near[cells[i]])
        if (!seen[q] && s.at[q] === c && b.want[q] !== c) {
          seen[q] = 1;
          cells.push(q);
        }
    out.push({ c, cells });
  }
  return out;
}

/** Open spots that want colour c. */
export function openFor(b: SortBoard, s: SortState, c: number): number[] {
  return b.cells.filter((p) => s.at[p] < 0 && b.want[p] === c);
}

const dist2 = (b: SortBoard, p: number, q: number) => ((p % b.w) - (q % b.w)) ** 2 + (Math.floor(p / b.w) - Math.floor(q / b.w)) ** 2;

/** Put stored jewels next to their own colour. */
function intoTray(tray: number[], c: number) {
  const k = tray.lastIndexOf(c);
  if (k < 0) tray.push(c);
  else tray.splice(k + 1, 0, c);
}

/** Pour the hand onto the open spots of its colour, starting at `spot`. */
export function place(b: SortBoard, st: Storage, s: SortState, hand: Hand, spot: number): MoveResult | null {
  const c = hand.c;
  if (spot < 0 || s.at[spot] >= 0 || b.want[spot] !== c) return null;
  // the open area under the finger fills first, then the rest from near to far
  const open = openFor(b, s, c);
  const isOpen = new Set(open);
  const order: number[] = [spot];
  isOpen.delete(spot);
  for (let i = 0; i < order.length; i++)
    for (const q of b.near[order[i]])
      if (isOpen.has(q)) {
        isOpen.delete(q);
        order.push(q);
      }
  order.push(...[...isOpen].sort((p, q) => dist2(b, p, spot) - dist2(b, q, spot) || p - q));

  const next = cloneSort(s);
  const hops: Hop[] = [];
  if (hand.from === 'tray') {
    const n = Math.min(trayCount(s, c), order.length);
    if (!n) return null;
    for (let i = 0; i < n; i++) {
      next.tray.splice(next.tray.lastIndexOf(c), 1);
      next.at[order[i]] = c;
      hops.push({ c, from: -1, to: order[i] });
    }
  } else {
    const mine = hand.cells.filter((p) => s.at[p] === c && b.want[p] !== c).sort((p, q) => dist2(b, p, spot) - dist2(b, q, spot) || p - q);
    const n = Math.min(mine.length, order.length);
    if (!n) return null;
    for (let i = 0; i < n; i++) {
      next.at[mine[i]] = -1;
      next.at[order[i]] = c;
      hops.push({ c, from: mine[i], to: order[i] });
    }
  }
  next.moves++;
  let finished = -1;
  let bonus = false;
  let home = 0;
  for (const p of b.cells) if (b.want[p] === c && next.at[p] === c) home++;
  if (home === b.total[c]) {
    finished = c;
    if (next.unlocked < st.bonuses) {
      next.unlocked++;
      bonus = true;
    }
  }
  return { state: next, hops, finished, bonus };
}

/** Lay the hand in storage: as many jewels as fit. */
export function store(b: SortBoard, st: Storage, s: SortState, hand: Hand): MoveResult | null {
  if (hand.from !== 'board') return null;
  const c = hand.c;
  const cap = capOf(st, s);
  const mine = hand.cells.filter((p) => s.at[p] === c && b.want[p] !== c).sort((p, q) => q - p);
  const n = Math.min(mine.length, cap - s.tray.length);
  if (n <= 0) return null;
  const next = cloneSort(s);
  const hops: Hop[] = [];
  for (let i = 0; i < n; i++) {
    next.at[mine[i]] = -1;
    intoTray(next.tray, c);
    hops.push({ c, from: mine[i], to: -1 });
  }
  next.moves++;
  if (next.tray.length >= cap) next.wasFull = true;
  return { state: next, hops, finished: -1, bonus: false };
}

/* ------------------------------------------------------------------ */
/* Jumbling a picture                                                   */
/* ------------------------------------------------------------------ */

/**
 * Lay the picture's own jewels in patches of about `size` on wrong places.
 * Colours keep their numbers, so the board can always be put right again.
 * Cells for which set is true keep their own jewel from the start.
 */
export function jumble(b: SortBoard, size: number, rnd: Rand, set?: (p: number) => boolean): SortState {
  const n = b.want.length;
  const at = new Int16Array(n).fill(-1);
  const left = b.total.slice();
  const near4 = (p: number) => b.near[p].filter((q) => Math.abs((q % b.w) - (p % b.w)) + Math.abs(Math.floor(q / b.w) - Math.floor(p / b.w)) === 1);
  const free = new Set(b.cells);
  if (set)
    for (const p of b.cells)
      if (set(p)) {
        at[p] = b.want[p];
        left[b.want[p]]--;
        free.delete(p);
      }

  const grow = (c: number, want: number) => {
    // start in a snug corner of the space that is left
    const spots = [...free].filter((p) => b.want[p] !== c);
    if (!spots.length) return 0;
    let start = -1;
    let bs = -Infinity;
    for (let k = 0; k < 24; k++) {
      const p = spots[Math.floor(rnd() * spots.length)];
      let v = rnd() * 1.2;
      const ns = near4(p);
      v += (4 - ns.filter((q) => at[q] < 0).length) * 0.6;
      if (b.near[p].some((q) => at[q] === c)) v -= 3;
      if (v > bs) {
        bs = v;
        start = p;
      }
    }
    const mine = [start];
    const inside = new Set(mine);
    const sx = start % b.w;
    const sy = Math.floor(start / b.w);
    const edge = new Set<number>();
    const open = (p: number) => {
      for (const q of near4(p)) if (at[q] < 0 && !inside.has(q) && b.want[q] !== c) edge.add(q);
    };
    open(start);
    while (mine.length < want && edge.size) {
      let best = -1;
      let bv = -Infinity;
      for (const q of edge) {
        let v = rnd() * 0.8 - Math.hypot((q % b.w) - sx, Math.floor(q / b.w) - sy) * 0.35;
        for (const r of near4(q)) v += inside.has(r) ? 0.9 : at[r] >= 0 ? 0.35 : 0;
        if (b.near[q].some((r) => at[r] === c && !inside.has(r))) v -= 2.5;
        if (v > bv) {
          bv = v;
          best = q;
        }
      }
      edge.delete(best);
      inside.add(best);
      mine.push(best);
      open(best);
    }
    for (const p of mine) {
      at[p] = c;
      free.delete(p);
    }
    left[c] -= mine.length;
    return mine.length;
  };

  let misses = 0;
  while (free.size && misses < 60) {
    // colours with the most jewels left go first, so the end stays easy to fill
    let c = -1;
    let bv = -1;
    for (let k = 0; k < b.colours; k++) {
      if (left[k] <= 0) continue;
      const v = left[k] * (0.35 + rnd());
      if (v > bv) {
        bv = v;
        c = k;
      }
    }
    if (c < 0) break;
    let want = Math.max(3, Math.round(size * (0.55 + rnd() * 0.8)));
    if (left[c] - want < size * 0.4) want = Math.min(left[c], Math.round(size * 1.4));
    if (!grow(c, Math.min(want, left[c]))) misses++;
  }

  // what could only go home: swap with a jewel elsewhere
  const rest: number[] = [];
  left.forEach((k, c) => {
    for (let i = 0; i < k; i++) rest.push(c);
  });
  for (const p of [...free]) {
    let k = rest.findIndex((c) => c !== b.want[p]);
    if (k < 0) k = 0;
    at[p] = rest.splice(k, 1)[0];
  }
  for (const p of b.cells) {
    if (at[p] !== b.want[p] || set?.(p)) continue;
    const c = at[p];
    let best = -1;
    let bd = Infinity;
    for (const q of b.cells) {
      const d = at[q];
      if (d === c || d === b.want[p] || b.want[q] === c || set?.(q)) continue;
      const v = dist2(b, p, q) + rnd();
      if (v < bd) {
        bd = v;
        best = q;
      }
    }
    if (best >= 0) {
      at[p] = at[best];
      at[best] = c;
    }
  }

  // tidy ragged edges: swaps that make patches rounder, never sending a jewel home
  const same = (p: number, c: number, skip: number) => {
    let v = 0;
    for (const q of b.near[p]) if (q !== skip && at[q] === c) v++;
    return v;
  };
  for (let pass = 0; pass < b.cells.length * 14; pass++) {
    const p = b.cells[Math.floor(rnd() * b.cells.length)];
    const q = pass % 3 ? b.near[p][Math.floor(rnd() * b.near[p].length)] : b.cells[Math.floor(rnd() * b.cells.length)];
    if (q === undefined || at[p] === at[q]) continue;
    if (at[p] === b.want[p] || at[q] === b.want[q]) continue;
    if (at[p] === b.want[q] || at[q] === b.want[p]) continue;
    const before = same(p, at[p], -1) + same(q, at[q], -1);
    const after = same(q, at[p], p) + same(p, at[q], q);
    if (after > before) {
      const t = at[p];
      at[p] = at[q];
      at[q] = t;
    }
  }
  return { at, tray: [], unlocked: 0, moves: 0, wasFull: false };
}

/* ------------------------------------------------------------------ */
/* A thoughtful player (par, tests, tutorial)                           */
/* ------------------------------------------------------------------ */

export type BotMove = { kind: 'place'; hand: Hand; spot: number } | { kind: 'store'; hand: Hand };

export interface BotStyle {
  /** clearing something out of storage */
  tray: number;
  /** using a patch up completely */
  whole: number;
  /** breaking a patch */
  split: number;
  /** opening spots that something big can fill */
  open: number;
  /** jewels lying in storage */
  weight: number;
  noise: number;
}

export const CALM: BotStyle = { tray: 1.5, whole: 6, split: 5, open: 0.8, weight: 0.45, noise: 0 };

/** The next sensible move. Keeps at least one storage slot free. */
export function nextMove(b: SortBoard, st: Storage, s: SortState, style: BotStyle = CALM, rnd: Rand = () => 0.5): BotMove | null {
  const holes = new Array(b.colours).fill(0);
  const firstHole = new Array(b.colours).fill(-1);
  for (const p of b.cells)
    if (s.at[p] < 0) {
      const c = b.want[p];
      if (firstHole[c] < 0) firstHole[c] = p;
      holes[c]++;
    }
  const inTray = new Array(b.colours).fill(0);
  for (const c of s.tray) inTray[c]++;
  const groups = patches(b, s);
  const biggest = new Array(b.colours).fill(0);
  for (const g of groups) biggest[g.c] = Math.max(biggest[g.c], g.cells.length);
  const room = capOf(st, s) - 1 - s.tray.length;
  const opens = (cells: number[]) => {
    const n = new Map<number, number>();
    for (const p of cells) n.set(b.want[p], (n.get(b.want[p]) ?? 0) + 1);
    let v = 0;
    for (const [c, k] of n) v += Math.min(k + holes[c], Math.max(inTray[c], biggest[c])) - Math.min(holes[c], Math.max(inTray[c], biggest[c]));
    return v;
  };

  let best: BotMove | null = null;
  let bv = -Infinity;
  const offer = (v: number, m: BotMove) => {
    v += rnd() * style.noise;
    if (v > bv) {
      bv = v;
      best = m;
    }
  };
  for (let c = 0; c < b.colours; c++)
    if (inTray[c] && holes[c]) {
      const n = Math.min(inTray[c], holes[c]);
      offer(n * style.tray + (n === inTray[c] ? style.whole : -style.split * 0.5), { kind: 'place', hand: { from: 'tray', c }, spot: firstHole[c] });
    }
  for (const g of groups) {
    const hand: Hand = { from: 'board', c: g.c, cells: g.cells };
    if (holes[g.c]) {
      const n = Math.min(g.cells.length, holes[g.c]);
      const whole = n === g.cells.length;
      offer(n + (whole ? style.whole : -style.split) + (whole ? opens(g.cells) * style.open * 0.5 : 0), { kind: 'place', hand, spot: firstHole[g.c] });
    }
    if (g.cells.length <= room) offer(opens(g.cells) * style.open - g.cells.length * style.weight, { kind: 'store', hand });
  }
  if (!best && room > 0 && groups.length) {
    // every patch is bigger than the free space: take a part of the smallest
    const g = groups.reduce((x, y) => (y.cells.length < x.cells.length ? y : x));
    const cells = g.cells.slice().sort((p, q) => q - p).slice(0, room);
    best = { kind: 'store', hand: { from: 'board', c: g.c, cells } };
  }
  return best;
}

/** Play a board to the end; null if it takes absurdly long (it never should). */
export function playBot(b: SortBoard, st: Storage, start: SortState, style: BotStyle, rnd: Rand, giveUp = 5000): SortState | null {
  let s = cloneSort(start);
  while (!isSolved(b, s)) {
    if (s.moves >= giveUp) return null;
    const m = nextMove(b, st, s, style, rnd);
    if (!m) return null;
    const r = m.kind === 'place' ? place(b, st, s, m.hand, m.spot) : store(b, st, s, m.hand);
    if (!r) return null;
    s = r.state;
  }
  return s;
}

/** The fewest moves a handful of careful players needs, never filling the storage. */
export function bestMoves(b: SortBoard, st: Storage, start: SortState, rnd: Rand, players = 24): number {
  let best = Infinity;
  for (let k = 0; k < players; k++) {
    const style: BotStyle = k === 0 ? CALM : { tray: 0.6 + rnd() * 2, whole: 2 + rnd() * 10, split: 1 + rnd() * 9, open: 0.3 + rnd() * 1.2, weight: 0.2 + rnd() * 0.8, noise: rnd() * 4 };
    const r = playBot(b, st, start, style, rnd, Number.isFinite(best) ? best : 5000);
    if (r) best = Math.min(best, r.moves);
  }
  return best;
}
