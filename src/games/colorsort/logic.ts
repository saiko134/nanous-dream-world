/**
 * Color Sort without pictures: tubes full of mixed-up colours, and pouring
 * until every tube holds one colour.
 *
 * - You pour the top colour of one tube into another: everything of that
 *   colour that lies together goes along, as far as it fits.
 * - It only goes into an empty tube or onto its own colour.
 * - A tube with a coloured collar takes its own colour only.
 * - A sleeping tube wakes up after a number of finished tubes.
 * - "?" layers show their colour as soon as they come to the top.
 * - Dudley's mixing cup takes every colour, whatever is on top. It is never finished.
 */
export interface TubeDef {
  /** what is in it, from the bottom up (numbers are colours) */
  units: number[];
  /** how many it can hold */
  cap: number;
  /** collar: the only colour it takes */
  only?: number;
  /** asleep until so many tubes are finished */
  sleep?: number;
  /** how many layers from the bottom are a secret at the start */
  secret?: number;
  /** Dudley's mixing cup: every colour may go in, on top of any other */
  cup?: boolean;
}
export interface Tube {
  units: number[];
  cap: number;
  only: number;
  sleep: number;
  /** layers from the bottom whose colour nobody knows yet */
  secret: number;
  /** a little bottle can be full, but never finished: only a whole tube of one colour counts */
  whole: boolean;
  cup: boolean;
}
export interface Move {
  from: number;
  to: number;
  n: number;
  color: number;
  /** what was still a secret before (for undo) */
  secret: number;
}
export interface SortSave {
  moves: [number, number][];
  extra: boolean;
  /** used an undo or the extra tube at some point */
  helped: boolean;
  undos: number;
  timeMs: number;
  /** hints bought so far, and how many pours the last one still shows */
  hints?: number;
  help?: number;
  /** the colour Dudley asks for, how many he asked for before, and how many of those he got */
  wish?: [number, number, number];
}

/** how much one colour comes to: as much as the tubes hold that are full at the start */
export const sizeOf = (defs: TubeDef[]) => Math.max(1, ...defs.filter((d) => d.units.length).map((d) => d.cap));
export const asTubes = (defs: TubeDef[]): Tube[] => {
  const size = sizeOf(defs);
  return defs.map((d) => ({ units: [...d.units], cap: d.cap, only: d.only ?? -1, sleep: d.sleep ?? 0, secret: d.secret ?? 0, whole: !d.cup && d.cap === size, cup: !!d.cup }));
};

export const isDone = (t: Tube) => t.whole && t.units.length === t.cap && t.secret === 0 && t.units.every((c) => c === t.units[0]);

export const topRun = (t: Pick<Tube, 'units' | 'secret'>) => {
  const n = t.units.length;
  if (!n) return 0;
  const c = t.units[n - 1];
  let k = 1;
  while (k < n && t.units[n - 1 - k] === c && n - 1 - k >= t.secret) k++;
  return k;
};

export class Sort {
  tubes: Tube[];
  history: Move[] = [];
  extra = false;
  helped = false;
  undos = 0;
  /** how many tubes will be full in the end */
  readonly goal: number;
  private size: number;

  constructor(defs: TubeDef[]) {
    this.size = sizeOf(defs);
    this.goal = Math.round(defs.reduce((n, d) => n + d.units.length, 0) / this.size);
    this.tubes = asTubes(defs);
    this.tubes.forEach((t) => this.reveal(t));
  }

  get finished() {
    return this.tubes.reduce((n, t) => n + (isDone(t) ? 1 : 0), 0);
  }
  get solved() {
    return this.tubes.every((t) => !t.units.length || isDone(t));
  }
  asleep(i: number) {
    return this.tubes[i].sleep > this.finished;
  }

  /** the top layer is never a secret, nor is whatever it is one with */
  private reveal(t: Tube) {
    const n = t.units.length;
    t.secret = Math.min(t.secret, Math.max(0, n - 1));
    if (t.secret < n - topRun(t)) return;
    while (t.secret > 0 && t.units[t.secret - 1] === t.units[n - 1]) t.secret--;
  }

  canTake(i: number) {
    const t = this.tubes[i];
    return !!t && t.units.length > 0 && !isDone(t) && !this.asleep(i);
  }
  /** how much would go over (0: this pour is not possible) */
  fits(from: number, to: number) {
    if (from === to || !this.canTake(from) || !this.tubes[to] || this.asleep(to)) return 0;
    const a = this.tubes[from];
    const b = this.tubes[to];
    const c = a.units[a.units.length - 1];
    if (b.only >= 0 && b.only !== c) return 0;
    if (!b.cup && b.units.length && b.units[b.units.length - 1] !== c) return 0;
    return Math.min(topRun(a), b.cap - b.units.length);
  }
  pour(from: number, to: number): Move | null {
    const n = this.fits(from, to);
    if (!n) return null;
    const a = this.tubes[from];
    const b = this.tubes[to];
    const move: Move = { from, to, n, color: a.units[a.units.length - 1], secret: a.secret };
    a.units.length -= n;
    for (let i = 0; i < n; i++) b.units.push(move.color);
    this.reveal(a);
    this.history.push(move);
    return move;
  }
  undo(): Move | null {
    const m = this.history.pop();
    if (!m) return null;
    const a = this.tubes[m.from];
    const b = this.tubes[m.to];
    b.units.length -= m.n;
    for (let i = 0; i < m.n; i++) a.units.push(m.color);
    // what you have seen, you have seen: only the bookkeeping of the layers goes back
    a.secret = Math.min(a.secret, m.secret);
    this.helped = true;
    this.undos++;
    return m;
  }
  /** one spare tube per level, for whoever is stuck */
  addTube(): boolean {
    if (this.extra) return false;
    this.extra = true;
    this.helped = true;
    this.tubes.push({ units: [], cap: this.size, only: -1, sleep: 0, secret: 0, whole: true, cup: false });
    return true;
  }

  /** pours that change something (a tube of one colour into an empty tube does not) */
  useful(): [number, number][] {
    const out: [number, number][] = [];
    for (let i = 0; i < this.tubes.length; i++) {
      if (!this.canTake(i)) continue;
      const a = this.tubes[i];
      const whole = topRun(a) === a.units.length;
      for (let j = 0; j < this.tubes.length; j++) {
        const n = this.fits(i, j);
        if (!n) continue;
        const b = this.tubes[j];
        if (whole && !b.units.length && b.only < 0 && a.only < 0 && n === a.units.length && b.cap <= a.cap && !a.cup && !b.cup) continue;
        out.push([i, j]);
      }
    }
    return out;
  }

  save(timeMs: number): SortSave {
    return { moves: this.history.map((m) => [m.from, m.to]), extra: this.extra, helped: this.helped, undos: this.undos, timeMs };
  }
  /** Plays a stored game again; null when it does not belong to this level (any more). */
  static load(defs: TubeDef[], s: unknown): Sort | null {
    const v = s as SortSave | null;
    if (!v || !Array.isArray(v.moves)) return null;
    const g = new Sort(defs);
    if (v.extra) g.addTube();
    for (const m of v.moves) if (!Array.isArray(m) || !g.pour(m[0], m[1])) return null;
    g.helped = !!v.helped;
    g.undos = Number(v.undos) || 0;
    return g.solved ? null : g;
  }
}
