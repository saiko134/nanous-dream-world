/**
 * Finds a way to the end of a Color Sort level. Used to make the levels (every
 * one can be solved, and its move goal is one that somebody really played) and
 * in the game to notice when a mix has become hopeless.
 */
import { isDone, topRun, type Tube } from './logic';

interface T {
  u: string;
  cap: number;
  only: number;
  sleep: number;
  whole: boolean;
  cup: boolean;
}
interface Path {
  from: number;
  to: number;
  before: Path | null;
}
interface Node {
  tubes: T[];
  g: number;
  path: Path | null;
}

const ch = (c: number) => String.fromCharCode(97 + c);
const run = (u: string) => {
  let k = u.length ? 1 : 0;
  while (k < u.length && u[u.length - 1 - k] === u[u.length - 1]) k++;
  return k;
};
const layers = (u: string) => {
  let n = u ? 1 : 0;
  for (let i = 1; i < u.length; i++) if (u[i] !== u[i - 1]) n++;
  return n;
};
const full = (t: T) => t.whole && t.u.length === t.cap && layers(t.u) === 1;

export interface Found {
  /** the way to the end, or null when none was found */
  moves: [number, number][] | null;
  /** there certainly is no way (everything has been looked at) */
  hopeless: boolean;
  /** positions looked at */
  seen: number;
}

/**
 * Looks at the most promising positions first. With `greedy` 1 the way it finds
 * is the shortest there is; higher is quicker, but the way may be a bit longer.
 */
export function solve(start: Tube[], limit = 60_000, greedy = 1): Found {
  const s = search(start, limit, greedy);
  for (;;) {
    const r = s.next();
    if (r.done) return r.value;
  }
}

const read = (start: Tube[]): T[] => start.map((t) => ({ u: t.units.map(ch).join(''), cap: t.cap, only: t.only, sleep: t.sleep, whole: t.whole, cup: t.cup }));
/** the same tubes in another order are the same mix */
const id = (ts: T[]) =>
  ts
    .map((t) => `${t.u}.${t.cap}${t.only >= 0 ? ch(t.only) : ''}${t.sleep || ''}${t.cup ? '*' : ''}`)
    .sort()
    .join('|');
/** every pour that makes a difference */
function each(ts: T[], visit: (next: T[], from: number, to: number) => void) {
  const done = ts.reduce((k, t) => k + (full(t) ? 1 : 0), 0);
  for (let i = 0; i < ts.length; i++) {
    const a = ts[i];
    if (!a.u || full(a) || a.sleep > done) continue;
    const k = run(a.u);
    const c = a.u[a.u.length - 1];
    const tried = new Set<string>();
    for (let j = 0; j < ts.length; j++) {
      const b = ts[j];
      if (i === j || b.sleep > done || b.u.length >= b.cap) continue;
      if (b.only >= 0 && ch(b.only) !== c) continue;
      if (!b.cup && b.u && b.u[b.u.length - 1] !== c) continue;
      const m = Math.min(k, b.cap - b.u.length);
      if (!b.u) {
        // one empty tube is as good as the next, and moving a whole tube over changes nothing
        const kind = `${b.cap}/${b.only}/${b.cup}`;
        if (tried.has(kind)) continue;
        tried.add(kind);
        if (k === a.u.length && m === k && b.only < 0 && a.only < 0 && b.cap <= a.cap && !a.cup && !b.cup) continue;
      }
      const next = ts.slice();
      next[i] = { ...a, u: a.u.slice(0, a.u.length - m) };
      next[j] = { ...b, u: b.u + c.repeat(m) };
      visit(next, i, j);
    }
  }
}

/**
 * Can anything still come of this? Every pour that helps brings two layers of a
 * colour together. When no row of pours ever gets there, all that is left is
 * pouring back and forth: the player is stuck, even though he can still pour.
 * (null: too much to look at, so nobody knows)
 */
export function canGoOn(start: Tube[], limit = 6000): boolean | null {
  const first = read(start);
  const all = (ts: T[]) => ts.reduce((n, t) => n + layers(t.u), 0);
  const now = all(first);
  const known = new Set([id(first)]);
  const list = [first];
  let better = false;
  for (let i = 0; i < list.length && !better; i++) {
    if (i > limit) return null;
    each(list[i], (next) => {
      if (better) return;
      if (all(next) < now) better = true;
      else {
        const key = id(next);
        if (!known.has(key)) {
          known.add(key);
          list.push(next);
        }
      }
    });
  }
  return better;
}

/** The same in small steps, so that the game can look around without a hitch. */
export function* search(start: Tube[], limit = 60_000, greedy = 1): Generator<void, Found> {
  const first = read(start);
  const cap = first.find((t) => t.whole)?.cap ?? 1;
  const goal = Math.round(first.reduce((n, t) => n + t.u.length, 0) / cap);
  // every pour joins at most two layers: so many are needed at least
  const guess = (ts: T[]) => ts.reduce((n, t) => n + layers(t.u), 0) - goal;
  // one pile per estimated length: no need for a real priority queue
  const piles: Node[][] = [];
  let at = 0;
  const add = (n: Node) => {
    const f = Math.max(0, Math.round(n.g + guess(n.tubes) * greedy));
    (piles[f] ??= []).push(n);
    if (f < at) at = f;
  };
  const best = new Map<string, number>([[id(first), 0]]);
  add({ tubes: first, g: 0, path: null });
  let seen = 0;
  for (;;) {
    while (at < piles.length && !piles[at]?.length) at++;
    if (at >= piles.length) return { moves: null, hopeless: true, seen };
    const n = piles[at].pop()!;
    if ((best.get(id(n.tubes)) ?? 0) < n.g) continue;
    if (n.tubes.every((t) => !t.u || full(t))) {
      const moves: [number, number][] = [];
      for (let p = n.path; p; p = p.before) moves.unshift([p.from, p.to]);
      return { moves, hopeless: false, seen };
    }
    if (++seen > limit) return { moves: null, hopeless: false, seen };
    if (seen % 12 === 0) yield;
    const g = n.g + 1;
    each(n.tubes, (tubes, from, to) => {
      const key = id(tubes);
      const old = best.get(key);
      if (old !== undefined && old <= g) return;
      best.set(key, g);
      add({ tubes, g, path: { from, to, before: n.path } });
    });
  }
}

/** Which colour is full first when these pours are made? (-1: none) */
export function firstFull(start: Tube[], moves: [number, number][]): number {
  const ts = start.map((t) => ({ ...t, units: [...t.units], secret: 0 }));
  for (const [i, j] of moves) {
    const a = ts[i];
    const b = ts[j];
    const n = Math.min(topRun(a), b.cap - b.units.length);
    b.units.push(...a.units.splice(a.units.length - n, n));
    if (isDone(b)) return b.units[0];
  }
  return -1;
}

/** For the hint: a short way when that is quickly found, otherwise any way. */
export function wayOut(start: Tube[]): Found {
  let r: Found = { moves: null, hopeless: false, seen: 0 };
  for (const [limit, greedy] of [
    [2500, 1.1],
    [5000, 1.5],
    [22_000, 2.2],
  ] as const) {
    r = solve(start, limit, greedy);
    if (r.moves || r.hopeless) break;
  }
  return r;
}
