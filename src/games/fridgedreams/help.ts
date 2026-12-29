/**
 * Fridge Dreams: what would a clever friend do now? Finds the next good step
 * from wherever the player has got to, for the hint that can be bought.
 *
 * There is a plan: a place for every thing, at first the packing the level was
 * made from. What already stands somewhere else is looked at once more: when
 * the rest still fits around it, that becomes the plan. Only when it really is
 * in the way it has to come out again.
 *
 * With a note of Dudley on the door the plan makes that come true as well. When
 * it went wrong already, only what has to move for it moves.
 */
import { GOODS, cellsOf, type GoodId } from './goods';
import { EMPTY, Fridge, TIN, type Spot } from './logic';
import { CUSHION, isBeside, noteState, onCushion, standsOn, type Note } from './notes';

/** (in the search only) where his cushion lies */
const BED = -3;

export interface Help {
  /** which thing */
  i: number;
  /** where it goes; null: back into the basket, it stands in the way */
  spot: Spot | null;
}

const same = (a: Spot, b: Spot, square: boolean) => a.bay === b.bay && a.x === b.x && a.y === b.y && (square || a.turned === b.turned);
const isSquare = (g: GoodId) => !GOODS[g].turn || GOODS[g].w === GOODS[g].h;
const areaOf = (g: GoodId) => GOODS[g].cells.length;

export class Helper {
  /** a place for every thing (things of the same kind may change places) */
  private plan: Spot[];
  /** this one has to come out: nothing is put on top of it any more */
  private clearing = -1;
  /** the plan counts on these to come out */
  private lifted = new Set<number>();

  constructor(private f: Fridge) {
    this.plan = f.level.solution.map((s) => ({ ...s }));
  }

  /** A new plan around everything that already stands well. */
  private think() {
    const { f } = this;
    const { note } = f.level;
    this.lifted.clear();
    if (note)
      for (const lift of lifts(f, note)) {
        const g = lift.size ? without(f, lift) : f;
        const way = g && complete(g, note);
        if (!way) continue;
        this.lifted = lift;
        return way;
      }
    if (!note || !f.done) return complete(f);
    // all inside and still not what he asked: then it has to be the packing the note was made from, whatever has to move
    this.lifted = new Set(f.spots.keys());
    return f.level.solution.map((s) => ({ ...s }));
  }

  /** Which planned places are still free, and what stands where nothing like it should? */
  private match(): { free: Set<number>; wrong: number[]; early: number[] } {
    const { things } = this.f.level;
    const free = new Set(things.map((_, k) => k));
    const wrong: number[] = [];
    // in a place that belongs to a twin out of a later basket
    const early: number[] = [];
    this.f.spots.forEach((s, i) => {
      if (!s) return;
      const g = things[i].good;
      const k = [...free].find((q) => things[q].good === g && same(this.plan[q], s, isSquare(g)));
      if (k === undefined) wrong.push(i);
      else {
        free.delete(k);
        if (things[k].basket > this.f.basket) early.push(i);
      }
    });
    return { free, wrong, early };
  }

  next(): Help | null {
    const { f } = this;
    const { things } = f.level;
    const { note } = f.level;
    if (f.done && (!note || noteState(f.level, f.spots, note).mood === 'done')) return null;
    let m = this.match();
    if (m.wrong.length ? !m.wrong.every((i) => this.lifted.has(i)) : f.done) {
      const other = this.think();
      if (other) {
        this.plan = other;
        m = this.match();
      }
    }
    if (this.clearing >= 0 && !m.wrong.includes(this.clearing) && !m.early.includes(this.clearing)) this.clearing = -1;
    // that one, and the whole pile on it
    const pile = new Set(this.clearing < 0 ? [] : [this.clearing]);
    for (const i of pile) for (const up of f.carries(i)) pile.add(up);
    // the lowest place that can be filled now, the biggest thing first
    let best: { h: Help; v: number } | null = null;
    for (const i of f.waiting) {
      const g = things[i].good;
      for (const k of m.free) {
        // a twin that is still to come has its own place
        if (things[k].good !== g || things[k].basket > f.basket) continue;
        const s = this.plan[k];
        if (!this.can(i, s) || this.restsOn(g, s, pile)) continue;
        const v = areaOf(g) - s.y * 3;
        if (!best || v > best.v) best = { h: { i, spot: { ...s } }, v };
      }
    }
    if (best) return best.h;
    // something is in the way: straight to its own place if that is free, else out
    const bad = [...m.wrong, ...m.early];
    for (const i of bad) {
      if (f.carries(i).length) continue;
      const g = things[i].good;
      for (const k of m.free) if (things[k].good === g && things[k].basket <= f.basket && this.moves(i, this.plan[k])) return { i, spot: { ...this.plan[k] } };
    }
    if (!bad.length) return null;
    if (this.clearing < 0) this.clearing = bad.find((i) => !f.carries(i).length) ?? bad[0];
    // whatever stands on it comes down first
    let i = this.clearing;
    for (let up = f.carries(i); up.length; up = f.carries(i)) i = up[0];
    return { i, spot: null };
  }

  private restsOn(g: GoodId, s: Spot, pile: Set<number>) {
    return pile.size > 0 && cellsOf(g, s.turned).cells.some(([cx, cy]) => pile.has(this.f.at(s.bay, s.x + cx, s.y + cy - 1)));
  }
  private can(i: number, s: Spot) {
    const was = this.f.turned[i];
    this.f.turned[i] = s.turned;
    const ok = !this.f.check(i, s.bay, s.x, s.y);
    this.f.turned[i] = was;
    return ok;
  }
  /** from shelf to shelf, the way it stands now (turning only works in the basket) */
  private moves(i: number, s: Spot) {
    return (isSquare(this.f.level.things[i].good) || this.f.spots[i]!.turned === s.turned) && this.can(i, s);
  }
}

/** What could come out to make his note come true: first nothing, then only what is wrong, then a bit more. */
function lifts(f: Fridge, n: Note): Set<number>[] {
  const l = f.level;
  const { spots } = f;
  /** and whatever stands on it */
  const pile = (list: number[]) => {
    const all = new Set(list.filter((i) => spots[i]));
    for (const i of all) for (const up of f.carries(i)) all.add(up);
    return all;
  };
  const { parts, mood } = noteState(l, spots, n);
  const inBay = (b: number) => spots.flatMap((s, i) => (s?.bay === b ? [i] : []));
  const wrong = n.kind === 'nap' ? onCushion(l, n, spots) : n.kind === 'bare' ? n.things.flatMap((i) => f.carries(i)) : n.kind === 'tower' ? [n.things[0]] : n.things.filter((_, k) => !parts[k]);
  const bays = new Set(n.kind === 'nap' || n.kind === 'shelf' ? [n.bay] : n.things.flatMap((i) => (spots[i] ? [spots[i]!.bay] : [])));
  const room = [...bays].flatMap(inBay);
  const first = mood === 'broken' ? [] : [new Set<number>()];
  return [...first, pile(wrong), pile([...n.things, ...wrong]), pile([...n.things, ...wrong, ...room])].filter((s, k, all) => k === 0 || s.size !== all[k - 1].size);
}
/** the same fridge, with some things back in the basket */
function without(f: Fridge, out: Set<number>): Fridge {
  return new Fridge(f.level, { ...f.save(), spots: f.spots.map((s, i) => (out.has(i) ? null : s)) });
}

/**
 * Is there still a way to get everything in without moving what stands (and to
 * do what the note asks)? Looks for a while and gives up in time: then the
 * plan of the level is good enough.
 */
export function complete(f: Fridge, note: Note | null = null, limit = 1400): Spot[] | null {
  const { bays, things } = f.level;
  if (note && noteState(f.level, f.spots, note).mood === 'broken') return null;
  const grids = f.grids.map((g) => g.slice());
  // nothing goes where he wants to sleep
  if (note?.kind === 'nap') {
    const { w, h } = bays[note.bay];
    for (let y = 0; y < h; y++) for (let x = note.x; x < note.x + CUSHION; x++) grids[note.bay][y * w + x] = BED;
  }
  const own = (i: number) => Number(!!note && note.things.includes(i));
  const spots: (Spot | null)[] = f.spots.map((s) => (s ? { ...s } : null));
  const todo: number[][] = [];
  things.forEach((t, i) => {
    if (!spots[i]) (todo[Math.max(0, t.basket - f.basket)] ??= []).push(i);
  });
  const queue = todo.filter(Boolean).map((l) => l.sort((a, b) => own(b) - own(a) || areaOf(things[b].good) - areaOf(things[a].good)));
  const flat = (q: number) => q === TIN || (q >= 0 && GOODS[things[q].good].top && !(note?.kind === 'bare' && own(q)));
  /** is this what he asked for? */
  const wanted = (i: number, s: Spot): boolean => {
    if (!note || !own(i)) return true;
    const [a, b] = note.things;
    const then = () => spots.map((q, k) => (k === i ? s : q));
    if (note.kind === 'shelf') return s.bay === note.bay;
    if (note.kind === 'fight') return !note.things.some((k) => k !== i && spots[k]?.bay === s.bay);
    if (note.kind === 'friends') return !spots[i === a ? b : a] || isBeside(f.level, then(), a, b);
    return note.kind !== 'tower' || i === b || (!!spots[b] && standsOn(f.level, then(), a, b));
  };
  let seen = 0;

  /** cells that something can still stand in, for frozen food and for the rest */
  const roomLeft = () => {
    let cold = 0;
    let warm = 0;
    bays.forEach((b, k) => {
      const g = grids[k];
      for (let x = 0; x < b.w; x++)
        for (let y = 0, open = true; y < b.h; y++) {
          const q = g[y * b.w + x];
          if (q !== EMPTY) open = flat(q);
          else if (open) b.kind === 'freezer' ? cold++ : warm++;
        }
    });
    return { cold, warm };
  };
  const need = { cold: 0, warm: 0 };
  for (const l of queue) for (const i of l) need[GOODS[things[i].good].cold ? 'cold' : 'warm'] += areaOf(things[i].good);

  const stand = (i: number, turned: boolean): { s: Spot; v: number }[] => {
    const g = things[i].good;
    const c = cellsOf(g, turned);
    const out: { s: Spot; v: number }[] = [];
    bays.forEach((b, bay) => {
      if (Fridge.zone(g, b.kind)) return;
      const grid = grids[bay];
      for (let y = 0; y + c.h <= b.h; y++)
        for (let x = 0; x + c.w <= b.w; x++) {
          let ok = true;
          let v = -y * 0.4;
          for (const [cx, cy] of c.cells) {
            const j = (y + cy) * b.w + x + cx;
            if (grid[j] !== EMPTY || (cy === 0 && y > 0 && !flat(grid[j - b.w]))) {
              ok = false;
              break;
            }
            // snug against a wall or a neighbour is good
            for (const d of [-1, 1]) {
              const nx = x + cx + d;
              if (nx < 0 || nx >= b.w || grid[(y + cy) * b.w + nx] !== EMPTY) v++;
            }
            if (y + cy === b.h - 1) v += 0.8;
            else if (!GOODS[g].top && !c.cells.some((q) => q[0] === cx && q[1] === cy + 1)) v -= 2 * (b.h - 1 - y - cy);
          }
          if (ok && wanted(i, { bay, x, y, turned })) out.push({ s: { bay, x, y, turned }, v });
        }
    });
    return out;
  };

  const go = (n: number): boolean => {
    while (n < queue.length && !queue[n].length) n++;
    if (n >= queue.length) return true;
    if (++seen > limit) return false;
    const room = roomLeft();
    if (room.cold < need.cold || room.warm < need.warm) return false;
    const list = queue[n];
    let tried = '';
    for (let a = 0; a < list.length; a++) {
      const i = list[a];
      const g = things[i].good;
      if (tried.includes(`|${g}|`)) continue;
      tried += `|${g}|`;
      const opts = stand(i, false).concat(isSquare(g) ? [] : stand(i, true));
      if (!opts.length) continue;
      opts.sort((p, q) => q.v - p.v);
      const zone = GOODS[g].cold ? 'cold' : 'warm';
      list.splice(a, 1);
      need[zone] -= areaOf(g);
      for (const { s } of opts.slice(0, 5)) {
        const b = bays[s.bay];
        const cells = cellsOf(g, s.turned).cells.map(([cx, cy]) => (s.y + cy) * b.w + s.x + cx);
        for (const j of cells) grids[s.bay][j] = i;
        spots[i] = s;
        if (go(n)) return true;
        spots[i] = null;
        for (const j of cells) grids[s.bay][j] = EMPTY;
        if (seen > limit) break;
      }
      list.splice(a, 0, i);
      need[zone] += areaOf(g);
      // the biggest thing that fits anywhere decides; a smaller one only when that leads nowhere
      if (seen > limit) return false;
    }
    return false;
  };
  return go(0) ? (spots as Spot[]) : null;
}
