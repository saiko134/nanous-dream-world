/**
 * A simulated Fridge Dreams player, used to measure how hard a fridge is.
 * `neat` puts everything where it fits snugly and never takes anything out
 * again; `stubborn` empties a shelf when it is stuck and tries once more.
 */
import { GOODS, areaOf, cellsOf } from '../src/games/fridgedreams/goods';
import { EMPTY, Fridge, type FridgeLevel, type Spot } from '../src/games/fridgedreams/logic';
import { noteState, type Note } from '../src/games/fridgedreams/notes';
import type { Rand } from '../src/core/util';

/** how often a tidy player without a plan should get everything in at the first try, that far into the game (0 to 1) */
export const ease = (t: number) => 0.8 * Math.pow(1 - t, 1.7) + 0.03;

/** every free spot for a thing, with how snug it sits there */
function spots(f: Fridge, i: number) {
  const out: { bay: number; x: number; y: number; t: boolean; s: number }[] = [];
  const g = f.level.things[i].good;
  const was = f.turned[i];
  for (const t of GOODS[g].turn ? [false, true] : [false]) {
    f.turned[i] = t;
    const c = cellsOf(g, t);
    f.level.bays.forEach((b, bay) => {
      if (Fridge.zone(g, b.kind)) return;
      for (let y = 0; y <= b.h - c.h; y++)
        for (let x = 0; x <= b.w - c.w; x++) {
          if (f.check(i, bay, x, y)) continue;
          let touch = 0;
          let edge = 0;
          let dead = 0;
          for (const [cx, cy] of c.cells)
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              if (c.cells.some((q) => q[0] === cx + dx && q[1] === cy + dy)) continue;
              const px = x + cx + dx;
              const py = y + cy + dy;
              edge++;
              if (px < 0 || py < 0 || px >= b.w || py >= b.h || f.at(bay, px, py) !== EMPTY) touch++;
              else if (dy === 1 && !GOODS[g].top) dead += b.h - py;
            }
          // vegetables in the drawer leave the shelves free
          out.push({ bay, x, y, t, s: touch / edge - dead * 0.3 + (b.kind === 'drawer' ? 0.35 : 0) });
        }
    });
  }
  f.turned[i] = was;
  return out;
}
function put(f: Fridge, i: number, r: Rand, wild: number): boolean {
  const o = spots(f, i);
  if (!o.length) return false;
  for (const q of o) q.s += r() * wild;
  o.sort((a, b) => b.s - a.s);
  if (f.turned[i] !== o[0].t) f.turn(i);
  return f.place(i, o[0].bay, o[0].x, o[0].y);
}
const bigFirst = (f: Fridge, l: number[], r: Rand) => l.map((i) => ({ i, k: areaOf(f.level.things[i].good) + (GOODS[f.level.things[i].good].top ? 0.4 : 0) + r() * 0.9 })).sort((a, b) => b.k - a.k).map((q) => q.i);

/** Does it all fit at the first try? */
export function neat(l: FridgeLevel, r: Rand): boolean {
  const f = new Fridge(l);
  while (!f.done) {
    const w = f.waiting;
    if (!w.length) f.nextBasket();
    else if (!put(f, bigFirst(f, w, r)[0], r, 0.25)) return false;
  }
  return true;
}

/** How many things had to move again before everything fitted? -1 = gave up. */
export function stubborn(l: FridgeLevel, r: Rand, patience = 6000): number {
  const f = new Fridge(l);
  for (let guard = 0; guard < patience && !f.done; guard++) {
    const w = f.waiting;
    if (!w.length) {
      f.nextBasket();
      continue;
    }
    const todo = bigFirst(f, w, r);
    if (todo.some((i) => put(f, i, r, 0.35))) continue;
    const g = l.things[todo[0]].good;
    const bays = l.bays.map((_, b) => b).filter((b) => !Fridge.zone(g, l.bays[b].kind));
    for (let q = 0; q < (r() < 0.35 ? 2 : 1); q++) {
      const b = bays[Math.floor(r() * bays.length)];
      for (let z = 0; z < 6; z++) f.spots.forEach((s, i) => s && s.bay === b && r() < 0.85 && f.takeOut(i));
    }
  }
  return f.done ? f.repacks : -1;
}

/* ---------------- with a note of Dudley on the door ---------------- */

/** is the note still possible: is there a good place left for everything it is about? */
function stillPossible(f: Fridge, n: Note): boolean {
  const l = f.level;
  for (const i of n.things) {
    if (f.spots[i]) continue;
    const all = spots(f, i);
    const ok = all.some((q) => {
      const s: (Spot | null)[] = f.spots.slice();
      s[i] = { bay: q.bay, x: q.x, y: q.y, turned: q.t };
      return noteState(l, s, n).mood !== 'broken';
    });
    if (!ok) return false;
  }
  return true;
}

/** like `put`, but it never does what the note asks not to do, and keeps a place free for what is still to come */
function putFor(f: Fridge, i: number, r: Rand, wild: number, n: Note): boolean {
  const o = spots(f, i);
  for (const q of o) q.s += r() * wild;
  o.sort((a, b) => b.s - a.s);
  const l = f.level;
  const was = f.turned[i];
  for (const q of o) {
    const s = f.spots.slice();
    s[i] = { bay: q.bay, x: q.x, y: q.y, turned: q.t };
    if (noteState(l, s, n).mood === 'broken') continue;
    if (f.turned[i] !== q.t) f.turn(i);
    f.place(i, q.bay, q.x, q.y);
    if (stillPossible(f, n)) return true;
    f.takeOut(i);
    f.repacks--;
    if (f.turned[i] !== was) f.turn(i);
  }
  return false;
}
/** the things of the note come first, then the big ones */
const noteFirst = (f: Fridge, l: number[], r: Rand, n: Note) => {
  const list = bigFirst(f, l, r);
  // (what carries something goes before what stands on it)
  const own = n.things.slice().reverse().filter((i) => list.includes(i));
  return [...own, ...list.filter((i) => !own.includes(i))];
};

/** Packs with the note in mind and never takes anything out: does it all fit at the first try? */
export function careful(l: FridgeLevel, r: Rand, n: Note): boolean {
  const f = new Fridge(l);
  while (!f.done) {
    const w = f.waiting;
    if (!w.length) f.nextBasket();
    else if (!putFor(f, noteFirst(f, w, r, n)[0], r, 0.25, n)) return false;
  }
  return noteState(l, f.spots, n).mood === 'done';
}

/** Keeps trying, with (or without) the note in mind: how many things moved again, and did the note come true? repacks -1 = gave up. */
export function persist(l: FridgeLevel, r: Rand, n: Note | null, patience = 1500): { repacks: number; note: boolean; f: Fridge } {
  const f = new Fridge(l);
  for (let guard = 0; guard < patience && !f.done; guard++) {
    const w = f.waiting;
    if (!w.length) {
      f.nextBasket();
      continue;
    }
    const todo = n ? noteFirst(f, w, r, n) : bigFirst(f, w, r);
    if (todo.some((i) => (n ? putFor(f, i, r, 0.35, n) : put(f, i, r, 0.35)))) continue;
    const g = l.things[todo[0]].good;
    const bays = l.bays.map((_, b) => b).filter((b) => !Fridge.zone(g, l.bays[b].kind));
    for (let q = 0; q < (r() < 0.35 ? 2 : 1); q++) {
      const b = bays[Math.floor(r() * bays.length)];
      for (let z = 0; z < 6; z++) f.spots.forEach((s, i) => s && s.bay === b && r() < 0.85 && f.takeOut(i));
    }
  }
  return { f, repacks: f.done ? f.repacks : -1, note: f.done && noteState(l, f.spots, l.note ?? n).mood === 'done' };
}
