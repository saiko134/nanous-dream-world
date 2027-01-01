/**
 * Three the same: a pile of things in layers. You take what lies free to a small
 * shelf; three the same disappear. Only the rules; what you see is in game.ts.
 */
import { mulberry32 } from '../../core/util';

export interface Lie {
  kind: string;
  x: number;
  z: number;
  /** 0 is the bottom */
  l: number;
  /** one of the things you are looking for: it never goes to the shelf */
  special: boolean;
}
export interface Deal {
  lies: Lie[];
  /** taking them in this order always works out */
  order: number[];
}
export interface DealJob {
  kinds: string[];
  /** how many times three */
  sets: number;
  specials: string[];
  /** cols and rows of the widest layer */
  cols: number;
  rows: number;
  layers: number;
  seed: number;
  /** how many kinds run through each other; 2 is easy, 3 is the most that always fits */
  mix?: number;
  /** these sets come first in the list of kinds (what somebody has ordered) */
  must?: string[];
}
export const STEP = 1.34;
export const SHELF = 7;
const over = (a: Lie, b: Lie) => Math.abs(a.x - b.x) < STEP * 0.8 && Math.abs(a.z - b.z) < STEP * 0.8;
/** nothing lies on top of it */
export const free = (lies: Lie[], there: boolean[], i: number) => there[i] && !lies.some((q, j) => there[j] && q.l > lies[i].l && over(q, lies[i]));

export function deal(job: DealJob): Deal {
  const r = mulberry32(job.seed);
  const n = job.sets * 3 + job.specials.length;
  const spots: Lie[][] = [];
  for (let l = 0; l < job.layers; l++) {
    const odd = l % 2;
    const cols = job.cols - odd;
    const rows = job.rows - odd;
    const row: Lie[] = [];
    for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) row.push({ kind: '', x: (i - (cols - 1) / 2) * STEP, z: (k - (rows - 1) / 2) * STEP, l, special: false });
    // further up the pile gets smaller, and never quite neat
    row.sort((a, b) => Math.hypot(a.x, a.z) * (l ? 0.35 : 0) + r() * 2 - Math.hypot(b.x, b.z) * (l ? 0.35 : 0) - r() * 2);
    spots.push(row);
  }
  const all = spots.reduce((a, q) => a + q.length, 0);
  const lies: Lie[] = [];
  for (const q of spots) lies.push(...q.slice(0, Math.round((q.length / all) * n)));
  for (let l = 0; lies.length < n; l = (l + 1) % job.layers) {
    const left = spots[l].find((q) => !lies.includes(q));
    if (left) lies.push(left);
  }
  while (lies.length > n) lies.pop();
  for (const q of lies) {
    q.x += (r() - 0.5) * 0.2;
    q.z += (r() - 0.5) * 0.2;
  }
  // what you look for lies at the bottom, spread over the pile; the last one under the most
  const low = lies.map((_, i) => i).filter((i) => lies[i].l <= 1);
  const over0 = (i: number) => lies.filter((q) => q.l > lies[i].l && over(q, lies[i])).length;
  low.sort((a, b) => over0(a) - over0(b) + (r() - 0.5));
  const far = low.slice(Math.max(0, Math.floor(low.length * 0.3)));
  job.specials.forEach((k, i) => {
    const at = far[Math.min(far.length - 1, Math.floor(((i + 0.5) / job.specials.length) * far.length))];
    lies[at].special = true;
    lies[at].kind = k;
  });
  // take the pile apart in some order, and hand out the kinds in that order
  const there = lies.map(() => true);
  const order: number[] = [];
  while (order.length < lies.length) {
    const can = lies.map((_, i) => i).filter((i) => free(lies, there, i));
    can.sort((a, b) => lies[b].l - lies[a].l + (r() - 0.5) * 2.4);
    const i = can[0];
    there[i] = false;
    order.push(i);
  }
  const mix = job.mix ?? 3;
  const bag: string[] = [...(job.must ?? [])];
  while (bag.length < job.sets) bag.push(job.kinds[bag.length % job.kinds.length]);
  bag.length = job.sets;
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  const open: { k: string; left: number }[] = [];
  for (const i of order) {
    if (lies[i].special) continue;
    if (bag.length && (open.length < 2 || (open.length < mix && r() < 0.55))) {
      // never the same kind twice at a time: that would make it too easy to see
      const at = Math.max(0, bag.findIndex((k) => !open.some((o) => o.k === k)));
      open.push({ k: bag.splice(at, 1)[0], left: 3 });
    }
    const o = open[Math.floor(r() * open.length)];
    lies[i].kind = o.k;
    if (!--o.left) open.splice(open.indexOf(o), 1);
  }
  return { lies, order };
}

/** what is on the shelf, and what happens when something is added */
export class Shelf {
  on: number[] = [];
  constructor(
    private kind: (i: number) => string,
    readonly size = SHELF,
  ) {}
  /** puts it next to its own kind; gives back the three that are complete */
  add(i: number): number[] | null {
    const k = this.kind(i);
    let at = this.on.length;
    for (let q = this.on.length - 1; q >= 0; q--)
      if (this.kind(this.on[q]) === k) {
        at = q + 1;
        break;
      }
    this.on.splice(at, 0, i);
    const same = this.on.filter((q) => this.kind(q) === k);
    if (same.length < 3) return null;
    const gone = same.slice(0, 3);
    this.on = this.on.filter((q) => !gone.includes(q));
    return gone;
  }
  get full() {
    return this.on.length >= this.size;
  }
}

/** a good next thing to take (the lamp, and the computer that tries it out) */
export function best(lies: Lie[], there: boolean[], shelf: Shelf): number {
  const can = lies.map((_, i) => i).filter((i) => free(lies, there, i));
  const sp = can.find((i) => lies[i].special);
  if (sp !== undefined) return sp;
  const have = (k: string) => shelf.on.filter((i) => lies[i].kind === k).length;
  const room = shelf.size - shelf.on.length;
  let top = -1;
  let score = -1e9;
  for (const i of can) {
    const k = lies[i].kind;
    const h = have(k);
    const f = can.filter((j) => lies[j].kind === k).length;
    const under = lies.filter((q, j) => there[j] && q.l < lies[i].l && over(q, lies[i])).length;
    let s = h === 2 ? 1000 : h + f >= 3 && 3 - h <= room ? 600 + h * 60 : h === 1 ? 200 + f * 40 : f * 30;
    s += under * 6 + lies[i].l * 5;
    if (s > score) {
      score = s;
      top = i;
    }
  }
  return top;
}
