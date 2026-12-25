/**
 * Color Sort in motion: where the tubes stand, and everything that flies,
 * pours, bounces and sparkles. It follows the rules (logic.ts) at its own pace:
 * the game itself is always already one step further, so nobody ever waits.
 *
 * Used by the game (engine.ts), the little film on the game card and the
 * thumbnails. It only knows a canvas: sounds and buttons are not its business.
 */
import { Sort, isDone, type Tube } from './logic';
import { KIND, type Material } from './materials';
import { colorIn, signPath } from './palette';
import { TubeArt, type Seg, type TubeState } from './tubeArt';
import { clamp, easeInOutCubic, easeOutBack } from '../../core/util';

export type ViewEvent =
  | { e: 'stream'; dur: number; from: number; to: number; undo: boolean }
  | { e: 'hop'; undo: boolean }
  | { e: 'bead'; at: number; undo: boolean }
  | { e: 'home' }
  | { e: 'cork'; tube: number; count: number }
  | { e: 'reveal'; tube: number }
  | { e: 'wake'; tube: number }
  | { e: 'settled' }
  | { e: 'burst'; step: number }
  /** a drop of paint has reached the easel */
  | { e: 'splat'; color: number }
  | { e: 'done' };

interface Drop {
  st: 0 | 1 | 2 | 3 | 4;
  t: number;
  y0: number;
  y: number;
  v: number;
  loose: { c: number; y: number; sq: number };
}
interface Pour {
  from: number;
  to: number;
  n: number;
  color: number;
  undo: boolean;
  /** layers of the source nobody has seen, after this pour */
  secret: number;
  st: 'wait' | 'fly' | 'run' | 'back';
  t: number;
  /** time since it started to run */
  rt: number;
  dur: number;
  lag: number;
  d: 1 | -1;
  moved: number;
  came: number;
  arrived: boolean;
  sx: number;
  sy: number;
  x: number;
  y: number;
  a: number;
  a0: number;
  drops: Drop[];
}
interface Vis extends TubeState {
  whole: boolean;
  x: number;
  y: number;
  slot: number;
  lift: number;
  liftV: number;
  slopeV: number;
  heapTo: number;
  into: number;
  away: Pour | null;
  /** -1: no stopper; otherwise how high it still is above the tube */
  cork: number;
  corkV: number;
  sweep: number;
  hop: number;
  hopV: number;
  shake: number;
  glow: number;
  sleep: number;
  pop: number;
  pic: HTMLCanvasElement | null;
  dirty: boolean;
}
interface Bit {
  k: 'grain' | 'ball' | 'spark' | 'ring' | 'cork' | 'heart';
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  t: number;
  dur: number;
  r: number;
  a: number;
  spin: number;
  c: string;
  /** which pearl it is */
  p?: number;
}
/** paint on its way from a finished tube to the easel */
interface Fling {
  c: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  t: number;
}
export interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Plan {
  w: number;
  spots: { x: number; y: number; slot: number }[];
  rows: { y: number; x0: number; x1: number }[];
  rowH: number;
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const damp = (v: number, to: number, k: number, dt: number) => to + (v - to) * Math.exp(-k * dt);

/** Finds the number of shelves on which the tubes can be biggest. */
export function plan(caps: number[], material: Material, area: Area, maxW = 64): Plan {
  let best: { w: number; counts: number[]; tall: number[] } | null = null;
  for (let r = 1; r <= Math.min(4, caps.length); r++) {
    const counts = Array.from({ length: r }, (_, i) => Math.floor(caps.length / r) + (i < caps.length % r ? 1 : 0));
    let at = 0;
    const tall = counts.map((n) => TubeArt.heightOf(material, Math.max(...caps.slice(at, (at += n)))));
    const w = Math.min(maxW, area.h / tall.reduce((s, h) => s + h + 1.05, 0), (area.w / counts[0]) * 0.76);
    if (!best || w > best.w * 1.05) best = { w, counts, tall };
  }
  const { w, counts, tall } = best!;
  const need = tall.reduce((s, h) => s + (h + 1.05) * w, 0);
  const air = Math.min(w * 1.1, Math.max(0, area.h - need) / (counts.length + 0.6));
  const slot = Math.min(area.w / counts[0], w * 1.8);
  // a little lower than the middle: a pouring tube needs room above the top shelf
  const spare = Math.max(0, area.h - need - air * (counts.length - 1));
  let y = area.y + Math.max(spare / 2, Math.min(spare, w * 1.5));
  const spots: Plan['spots'] = [];
  const rows: Plan['rows'] = [];
  counts.forEach((n, i) => {
    y += (tall[i] + 0.78) * w;
    const wide = Math.min(area.w, slot * counts[0]);
    // a shorter row spreads out a little
    const s = Math.min(slot * 1.22, wide / n);
    for (let k = 0; k < n; k++) spots.push({ x: area.x + area.w / 2 + (k - (n - 1) / 2) * s, y, slot: s });
    rows.push({ y, x0: area.x + (area.w - wide) / 2, x1: area.x + (area.w + wide) / 2 });
    y += 0.27 * w + air;
  });
  return { w, spots, rows, rowH: (Math.max(...tall) + 1.05) * w + air };
}

export class SortView {
  art!: TubeArt;
  where!: Plan;
  /** the tube that was tapped */
  sel = -1;
  /** the colour Dudley wishes for has little stars on it (-1: none) */
  want = -1;
  /** … or he cannot stand it */
  yuck = false;
  /** the paw points here */
  point = -1;
  /** a bought hint: pour from the first into the second */
  arc: [number, number] | null = null;
  /** nothing works any more: the free place for a tube beckons */
  beckon = false;
  private vis: Vis[] = [];
  private pours: Pour[] = [];
  private bits: Bit[] = [];
  private flings: Fling[] = [];
  private time = 0;
  private busy = false;
  private fin: { t: number; next: number; order: number[] } | null = null;
  private partied = false;
  private area: Area = { x: 0, y: 0, w: 1, h: 1 };
  private dpr = 1;

  constructor(
    readonly sort: Sort,
    readonly material: Material,
    private o: { signs?: boolean; eco?: boolean; ghost?: boolean; maxW?: number; on?: (e: ViewEvent) => void } = {},
  ) {
    this.vis = sort.tubes.map((t, i) => this.fresh(t, i));
  }

  private get kind() {
    return KIND[this.material];
  }
  private tell(e: ViewEvent) {
    this.o.on?.(e);
  }
  private segsOf(t: Tube): Seg[] {
    const out: Seg[] = [];
    t.units.forEach((c, k) => {
      const hid = k < t.secret ? 1 : 0;
      const last = out[out.length - 1];
      if (this.kind !== 'pearl' && !hid && last && !last.hid && last.c === c) last.n++;
      else out.push({ c, n: 1, hid });
    });
    return out;
  }
  private fresh(t: Tube, i: number): Vis {
    return {
      cap: t.cap,
      only: t.only,
      cup: t.cup,
      whole: t.whole,
      segs: this.segsOf(t),
      slope: 0,
      heap: 0,
      ripple: 0,
      phase: 0,
      seed: i + 1,
      loose: [],
      x: 0,
      y: 0,
      slot: 1,
      lift: 0,
      liftV: 0,
      slopeV: 0,
      heapTo: 0,
      into: 0,
      away: null,
      cork: isDone(t) ? 0 : -1,
      corkV: 0,
      sweep: -1,
      hop: 0,
      hopV: 0,
      shake: 0,
      glow: 0,
      sleep: this.sort.asleep(i) ? 1 : 0,
      pop: 1,
      pic: null,
      dirty: true,
    };
  }

  /** has to be called before anything can be drawn */
  resize(area: Area, dpr: number) {
    this.area = area;
    this.dpr = dpr;
    const caps = this.sort.tubes.map((t) => t.cap);
    if (this.o.ghost && !this.sort.extra) caps.push(Math.max(...this.sort.tubes.filter((t) => t.whole).map((t) => t.cap)));
    this.where = plan(caps, this.material, area, this.o.maxW);
    this.art = new TubeArt(this.material, this.where.w, dpr, this.o.signs);
    this.vis.forEach((v, i) => {
      const s = this.where.spots[i];
      Object.assign(v, { x: s.x, y: s.y, slot: s.slot, pic: null, dirty: true });
    });
  }
  setSigns(on: boolean) {
    if (!!this.o.signs === on) return;
    this.o.signs = on;
    this.resize(this.area, this.dpr);
  }

  /** the free place for one more tube has the number after the last tube */
  get ghost() {
    return this.o.ghost && !this.sort.extra ? this.vis.length : -1;
  }
  /** which tube is under this point (-1: none) */
  hit(x: number, y: number) {
    const { spots, rowH, w } = this.where;
    let best = -1;
    let near = 1e9;
    spots.forEach((s, i) => {
      const mouth = s.y - this.art.height(this.vis[i]?.cap ?? 4);
      if (y > s.y + w * 0.6 || y < Math.max(s.y - rowH + w * 0.2, mouth - w)) return;
      const d = Math.abs(x - s.x);
      if (d < Math.max(s.slot * 0.62, 24) && d < near) {
        near = d;
        best = i;
      }
    });
    return best;
  }
  get corks() {
    return this.vis.reduce((n, v) => n + (v.cork >= 0 ? 1 : 0), 0);
  }
  /** where a tube is open: the middle of its edge on the screen, and how wide it is */
  mouth(i: number) {
    const s = this.where.spots[i] ?? this.where.spots[0];
    return { x: s.x, y: s.y - this.art.height(this.vis[i]?.cap ?? 4), w: this.where.w };
  }
  /** middle of a tube on the screen */
  spot(i: number) {
    const s = this.where.spots[i];
    return { x: s.x, y: s.y - this.art.height(this.vis[i]?.cap ?? 4) / 2 };
  }

  /* ---------------- what the game tells it ---------------- */

  pour(from: number, to: number, n: number, color: number, undo = false) {
    if (undo) this.uncork(from);
    this.pours.push({
      from,
      to,
      n,
      color,
      undo,
      secret: this.sort.tubes[from].secret,
      st: 'wait',
      t: 0,
      rt: 0,
      dur: 0,
      lag: 0,
      d: 1,
      moved: 0,
      came: 0,
      arrived: false,
      sx: 0,
      sy: 0,
      x: 0,
      y: 0,
      a: 0,
      a0: 0,
      drops: [],
    });
    this.sel = -1;
    this.busy = true;
  }
  no(i: number) {
    if (this.vis[i]) this.vis[i].shake = 0.4;
  }
  giggle(i: number) {
    if (this.vis[i] && !this.vis[i].hop) this.vis[i].hopV = this.where.w * 3.2;
  }
  /** the extra tube pops up on its free place */
  grow() {
    const i = this.vis.length;
    const v = this.fresh(this.sort.tubes[i], i);
    const s = this.where.spots[i];
    Object.assign(v, { x: s.x, y: s.y, slot: s.slot, pop: 0 });
    this.vis.push(v);
    this.beckon = false;
    this.sparks(s.x, s.y - this.art.height(v.cap) / 2, 10);
  }
  /** the colour of a finished tube flies to the easel */
  fling(i: number, x: number, y: number) {
    const v = this.vis[i];
    this.flings.push({ c: v.segs[0]?.c ?? 0, x0: v.x, y0: v.y - this.art.height(v.cap), x1: x, y1: y, t: -0.12 });
  }
  /** Dudley got what he wished for */
  hearts(i: number) {
    const v = this.vis[i];
    const w = this.where.w;
    for (let n = 0; n < (this.o.eco ? 5 : 9); n++)
      this.bits.push({
        k: 'heart',
        x: v.x + rnd(-0.5, 0.5) * w,
        y: v.y - this.art.height(v.cap) * rnd(0.5, 1),
        vx: rnd(-1, 1) * w,
        vy: -rnd(1.6, 3.4) * w,
        g: -w * 0.6,
        t: -n * 0.05,
        dur: rnd(0.8, 1.3),
        r: w * rnd(0.13, 0.26),
        a: rnd(-0.4, 0.4),
        spin: rnd(-1, 1),
        c: n % 3 ? '#ff5d8f' : '#ff9fc0',
      });
  }
  finale() {
    const order = this.vis.map((_, i) => i).filter((i) => this.vis[i].cork >= 0);
    order.sort((a, b) => this.vis[a].y - this.vis[b].y || this.vis[a].x - this.vis[b].x);
    this.fin = { t: 0, next: 0, order };
    this.partied = true;
  }
  /** nothing on its way */
  get calm() {
    return !this.pours.length;
  }

  private uncork(i: number) {
    const v = this.vis[i];
    if (v.cork < 0) return;
    v.cork = -1;
    v.sweep = -1;
    const w = this.where.w;
    this.bits.push({ k: 'cork', x: v.x, y: v.y - this.art.height(v.cap), vx: rnd(-1, 1) * w * 2.4, vy: -w * 9, g: w * 26, t: 0, dur: 0.8, r: 1, a: 0, spin: rnd(-7, 7), c: '' });
    // whoever woke up for this one dozes off again
    this.vis.forEach((s, k) => this.sort.asleep(k) && (s.sleep = 1));
  }

  /* ---------------- time ---------------- */

  /** Moves everything on. False: all is quiet and nothing has to be drawn. */
  step(dt: number): boolean {
    this.time += dt;
    const w = this.where.w;
    const rate = Math.min(3.4, 1 + 0.6 * Math.max(0, this.pours.length - 1));
    for (const p of [...this.pours]) this.run(p, dt * rate * (p.undo ? 1.5 : 1));
    this.pours = this.pours.filter((p) => !(p.arrived && p.st === 'back' && p.t >= 1));
    if (this.busy && !this.pours.length) {
      this.busy = false;
      this.tidy();
      this.tell({ e: 'settled' });
    }
    let moving = !!this.pours.length || this.point >= 0 || !!this.arc || this.beckon;
    const from = this.sel;
    this.vis.forEach((v, i) => {
      // up when it is chosen
      const up = i === from && !v.away ? 1 : 0;
      v.liftV += ((up - v.lift) * 420 - v.liftV * 24) * dt;
      v.lift += v.liftV * dt;
      if (Math.abs(up - v.lift) < 0.002 && Math.abs(v.liftV) < 0.02) {
        v.lift = up;
        v.liftV = 0;
      } else moving = true;
      const glow = from >= 0 && i !== from && this.sort.fits(from, i) > 0 ? 1 : 0;
      if (v.glow !== glow) {
        v.glow = Math.abs(glow - v.glow) < 0.02 ? glow : damp(v.glow, glow, 16, dt);
        moving = true;
      }
      if (v.shake > 0) {
        v.shake = Math.max(0, v.shake - dt);
        moving = true;
      }
      if (v.pop < 1) {
        v.pop = Math.min(1, v.pop + dt / 0.42);
        moving = true;
      }
      if (v.hop || v.hopV) {
        v.hopV -= w * 30 * dt;
        v.hop += v.hopV * dt;
        if (v.hop <= 0) {
          v.hop = 0;
          v.hopV = v.hopV < -w * 3 ? -v.hopV * 0.3 : 0;
          v.slopeV += v.hopV ? rnd(-3, 3) : 0;
        }
        moving = true;
      }
      if (v.cork > 0) {
        v.corkV += w * 34 * dt;
        v.cork -= v.corkV * dt;
        if (v.cork <= 0 && this.partied) {
          v.cork = v.corkV = 0;
          v.hopV = w * 2;
        } else if (v.cork <= 0) this.corked(v, i);
        moving = true;
      }
      if (v.sweep >= 0) {
        v.sweep += dt / 0.55;
        if (v.sweep > 1) v.sweep = -1;
        moving = true;
      }
      const sleepy = this.sort.asleep(i) || (v.sleep === 1 && this.sort.tubes[i].sleep > this.corks) ? 1 : 0;
      if (v.sleep !== sleepy) {
        if (v.sleep === 1) {
          this.tell({ e: 'wake', tube: i });
          v.hopV = w * 4.4;
          this.sparks(v.x, v.y - this.art.height(v.cap), 9);
        }
        v.sleep = Math.abs(sleepy - v.sleep) < 0.02 ? sleepy : damp(v.sleep, sleepy, 9, dt);
        moving = true;
      }
      if (this.settle(v, dt, i === from)) moving = true;
    });
    for (const b of this.bits) {
      b.t += dt;
      b.vy += b.g * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.a += b.spin * dt;
    }
    if (this.bits.length) {
      this.bits = this.bits.filter((b) => b.t < b.dur);
      moving = true;
    }
    for (const f of [...this.flings]) {
      f.t += dt / 0.6;
      moving = true;
      if (f.t < 1) continue;
      this.flings.splice(this.flings.indexOf(f), 1);
      this.sparks(f.x1, f.y1, 6);
      this.tell({ e: 'splat', color: f.c });
    }
    if (this.fin) {
      this.party(dt);
      moving = true;
    }
    return moving;
  }

  /** the contents come to rest; true while they still move */
  private settle(v: Vis, dt: number, chosen: boolean): boolean {
    const w = this.where.w;
    let live = !!v.away || v.into > 0 || !!v.loose!.length;
    if (this.kind === 'pearl') {
      const g = w * 95;
      v.segs.forEach((s, k) => {
        if (s.sq) s.sq = s.sq < 0.02 ? 0 : s.sq * Math.exp(-10 * dt);
        const top = k === v.segs.length - 1;
        if (top && !v.away && (v.lift || chosen)) {
          // the top pearl hangs above the mouth
          s.dy = v.lift * (this.art.depth(v.cap) - k * this.art.cell + w * 0.06) + (chosen ? Math.sin(this.time * 5) * w * 0.035 * clamp(v.lift, 0, 1) : 0);
          s.v = 0;
          live = true;
        } else if (s.dy || s.v) {
          s.v = (s.v ?? 0) - g * dt;
          s.dy = (s.dy ?? 0) + s.v * dt;
          if (s.dy <= 0) {
            s.dy = 0;
            const hit = -s.v;
            s.v = hit > w * 3 ? hit * 0.26 : 0;
            s.sq = Math.max(s.sq ?? 0, Math.min(1, hit / (w * 14)));
          }
          live = true;
        }
        if (s.sq) live = true;
      });
    } else {
      if (!v.away) {
        if (this.kind === 'syrup') {
          v.slopeV += (-230 * v.slope - 5.4 * v.slopeV) * dt;
          v.slope = clamp(v.slope + v.slopeV * dt, -0.5, 0.5);
          if (Math.abs(v.slope) < 0.004 && Math.abs(v.slopeV) < 0.05) v.slope = v.slopeV = 0;
        } else if (v.slope) {
          v.slope = Math.abs(v.slope) < 0.01 ? 0 : damp(v.slope, 0, 11, dt);
          v.slopeV = 0;
        } else v.slopeV = 0;
      }
      const heap = v.into > 0 ? v.heapTo : 0;
      if (v.heap !== heap) v.heap = Math.abs(heap - v.heap) < 0.01 ? heap : damp(v.heap, heap, heap > v.heap ? 14 : 7, dt);
      const ripple = v.into > 0 ? 1 : 0;
      if (v.ripple !== ripple) v.ripple = Math.abs(ripple - v.ripple) < 0.02 ? ripple : damp(v.ripple, ripple, ripple ? 18 : 4, dt);
      v.phase += dt * 17;
      if (v.slope || v.slopeV || v.heap || v.ripple) live = true;
    }
    for (const s of v.segs)
      if (s.hid > 0 && s.hid < 1) {
        s.hid = s.hid < 0.02 ? 0 : damp(s.hid, 0, 9, dt);
        live = true;
      }
    if (live) v.dirty = true;
    return live;
  }

  /** the picture is exactly the game again (no rounding left over) */
  private tidy() {
    this.vis.forEach((v, i) => {
      const seen = v.segs.filter((s) => s.hid > 0 && s.hid < 1).length;
      const same = v.segs.reduce((n, s) => n + s.n, 0);
      if (seen || Math.abs(same - this.sort.tubes[i].units.length) < 1e-6) {
        if (this.kind !== 'pearl') for (const s of v.segs) s.n = Math.round(s.n);
        return;
      }
      v.segs = this.segsOf(this.sort.tubes[i]);
      v.dirty = true;
    });
  }

  /* ---------------- one pour ---------------- */

  private free(p: Pour) {
    for (const q of this.pours) {
      if (q === p) return true;
      if (q.from === p.from || q.from === p.to) return false;
      if (q.to === p.from && !q.arrived) return false;
    }
    return true;
  }

  private run(p: Pour, dt: number) {
    const A = this.vis[p.from];
    const B = this.vis[p.to];
    const { art } = this;
    const w = art.w;
    if (p.st === 'wait') {
      if (!this.free(p)) return;
      p.st = 'fly';
      p.t = 0;
      if (this.kind === 'pearl') {
        for (let i = 0; i < p.n; i++) p.drops.push({ st: 0, t: -i * 0.085, y0: 0, y: 0, v: 0, loose: { c: p.color, y: 0, sq: 0 } });
        this.tell({ e: 'hop', undo: p.undo });
      } else {
        // pour from the side it comes from, unless it would stick out of the screen there
        const long = art.height(A.cap) + w * 0.3;
        const d = A.x < B.x || (A.x === B.x && B.x > this.area.x + this.area.w / 2) ? 1 : -1;
        const fits = (s: number) => (s > 0 ? B.x - long > this.area.x - w * 0.5 : B.x + long < this.area.x + this.area.w + w * 0.5);
        p.d = fits(d) || !fits(-d) ? d : d > 0 ? -1 : 1;
        A.away = p;
        p.sx = A.x + p.d * w * 0.52;
        p.sy = A.y - art.height(A.cap) - A.lift * w * 0.36 - A.hop;
        p.a0 = this.lean(A);
        A.lift = A.liftV = A.hop = A.hopV = 0;
      }
    }
    if (this.kind === 'pearl') return this.hops(p, A, B, dt);
    const tx = B.x - p.d * w * 0.12;
    const ty = B.y - art.height(B.cap) - w * 0.26;
    if (p.st === 'fly') {
      p.t += dt / (0.2 + Math.hypot(tx - p.sx, ty - p.sy) / 2600);
      const k = easeInOutCubic(Math.min(1, p.t));
      p.x = p.sx + (tx - p.sx) * k;
      p.y = p.sy + (ty - p.sy) * k - Math.sin(Math.min(1, p.t) * Math.PI) * w * 0.7;
      const turn = clamp((p.t - 0.3) / 0.7, 0, 1);
      p.a = p.a0 * turn * turn * (3 - 2 * turn);
      this.tilt(A, p, dt);
      if (p.t >= 1) {
        p.st = 'run';
        p.t = 0;
        p.dur = 0.13 + 0.115 * p.n;
        const total = B.y - art.floor - this.filled(B) * art.cell - ty;
        const v = w * 11;
        const g = w * 60;
        p.lag = (Math.sqrt(v * v + 2 * g * Math.max(1, total)) - v) / g;
        B.into++;
        B.heapTo = 1;
        this.tell({ e: 'stream', dur: p.dur, from: this.filled(B) / B.cap, to: (this.filled(B) + p.n) / B.cap, undo: p.undo });
      }
    } else if (p.st === 'run') {
      p.x = tx;
      p.y = ty;
      p.rt += dt;
      const want = p.n * clamp(p.rt / p.dur, 0, 1);
      this.drain(A, want - p.moved);
      p.moved = want;
      p.a = this.lean(A);
      this.tilt(A, p, dt);
      if (p.rt >= p.dur) {
        p.st = 'back';
        p.t = 0;
        p.a0 = p.a;
        this.show(A, p);
      }
    } else if (p.t < 1) {
      p.rt += dt;
      const hx = A.x + p.d * w * 0.52;
      const hy = A.y - art.height(A.cap);
      p.t = Math.min(1, p.t + dt / (0.2 + Math.hypot(tx - hx, ty - hy) / 2800));
      const k = easeInOutCubic(p.t);
      p.x = tx + (hx - tx) * k;
      p.y = ty + (hy - ty) * k - Math.sin(p.t * Math.PI) * w * 0.55;
      const turn = clamp(p.t / 0.72, 0, 1);
      p.a = p.a0 * (1 - turn * turn * (3 - 2 * turn));
      this.tilt(A, p, dt);
      if (p.t >= 1) {
        A.away = null;
        A.hopV = 0;
        A.slopeV = -p.d * 3.4;
        this.tell({ e: 'home' });
      }
    } else p.rt += dt;
    // what fell arrives a moment later
    if (p.st !== 'fly' && !p.arrived) {
      const came = p.n * clamp((p.rt - p.lag) / p.dur, 0, 1);
      if (came > p.came) this.add(B, p.color, came - p.came);
      p.came = came;
      const top = B.y - art.floor - this.filled(B) * art.cell;
      if (this.material === 'glitter' && p.rt > p.lag && Math.random() < dt * (this.o.eco ? 5 : 16)) this.sparks(B.x + rnd(-0.3, 0.3) * w, top - rnd(0, 0.6) * w, 1);
      if (p.rt > p.lag && !p.arrived && Math.random() < dt * (this.o.eco ? 24 : 60)) this.splash(B.x, top, p.color, 1, 0.62, 0.7);
      if (p.rt >= p.dur + p.lag) {
        p.arrived = true;
        B.into--;
        for (const s of B.segs) if (s.hid === 0) s.n = Math.round(s.n * 1e4) / 1e4;
        this.landed(p.to);
      }
    }
  }

  /** the lean at which the tube is just about to run over, as an angle */
  private lean(v: Vis) {
    const m = this.art.spill(this.filled(v) * this.art.cell, v.cap);
    // sand only starts to slide on a slope
    return Math.atan(m) + (this.kind === 'sand' ? 0.46 : 0);
  }
  /** the surface inside a leaning tube */
  private tilt(v: Vis, p: Pour, dt: number) {
    if (this.kind === 'syrup') {
      v.slopeV += (-230 * v.slope - 5.4 * v.slopeV) * dt;
      v.slope = p.d * Math.tan(Math.min(p.a, 1.529));
      return;
    }
    // sand keeps its shape until the slope gets too steep, to either side
    const now = Math.atan(v.slope) * p.d;
    v.slope = p.d * Math.tan(clamp(now, p.a - 0.46, Math.min(1.529, p.a + 0.46)));
  }
  private filled(v: Vis) {
    let n = 0;
    for (const s of v.segs) n += s.n;
    return n;
  }
  private drain(v: Vis, n: number) {
    while (n > 1e-9 && v.segs.length) {
      const s = v.segs[v.segs.length - 1];
      const k = Math.min(n, s.n);
      s.n -= k;
      n -= k;
      if (s.n < 1e-4) v.segs.pop();
    }
  }
  private add(v: Vis, c: number, n: number) {
    const s = v.segs[v.segs.length - 1];
    if (s && s.c === c && s.hid < 1) s.n += n;
    else v.segs.push({ c, n, hid: 0 });
  }
  /** what lies on top now shows its colour */
  private show(v: Vis, p: Pour) {
    let at = 0;
    let news = false;
    for (const s of v.segs) {
      if (at >= p.secret && s.hid === 1) {
        s.hid = 0.98;
        news = true;
      }
      at += Math.round(s.n);
    }
    if (!news) return;
    v.shake = 0.24;
    this.sparks(v.x, v.y - this.art.floor - (at - 0.5) * this.art.cell, 7);
    this.tell({ e: 'reveal', tube: p.from });
  }

  /** pearls hop over one by one */
  private hops(p: Pour, A: Vis, B: Vis, dt: number) {
    const { art } = this;
    const w = art.w;
    const high = (v: Vis) => art.depth(v.cap) + w * 0.06;
    p.rt += dt;
    p.drops.forEach((o, i) => {
      if (o.st === 4) return;
      o.t += dt;
      if (o.st === 0) {
        if (o.t < 0) return;
        const s = A.segs.pop();
        o.y0 = o.y = A.segs.length * art.cell + (s?.dy ?? 0);
        o.loose.y = o.y;
        A.loose!.push(o.loose);
        o.st = 1;
        o.t = 0;
        if (i === 0) A.lift = A.liftV = 0;
      }
      if (o.st === 1) {
        const far = high(A) - o.y0;
        const k = far < 1 ? 1 : Math.min(1, o.t / (0.05 + far / (w * 34)));
        o.loose.y = o.y0 + far * (1 - (1 - k) ** 2);
        o.loose.sq = -0.8 * k * (far > w ? 1 : 0.3);
        if (k >= 1) {
          A.loose = A.loose!.filter((l) => l !== o.loose);
          o.st = 2;
          o.t = 0;
          if (i === p.n - 1) this.show(A, p);
        }
      } else if (o.st === 2) {
        const dist = Math.hypot(B.x - A.x, B.y - A.y);
        const k = Math.min(1, o.t / (0.19 + dist / 2300));
        const y0 = A.y - art.floor - high(A) - art.cell / 2;
        const y1 = B.y - art.floor - high(B) - art.cell / 2;
        o.y = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * (w * 0.55 + dist * 0.16);
        o.y0 = A.x + (B.x - A.x) * k;
        o.v = k;
        if (k >= 1) {
          o.st = 3;
          o.t = 0;
          o.v = w * 5;
          o.loose.y = high(B);
          o.loose.sq = 0;
          B.loose!.push(o.loose);
          B.into++;
        }
      } else {
        o.v += w * 95 * dt;
        o.loose.y -= o.v * dt;
        o.loose.sq = -Math.min(0.7, o.v / (w * 30));
        const rest = B.segs.length * art.cell;
        if (o.loose.y <= rest) {
          B.loose = B.loose!.filter((l) => l !== o.loose);
          B.into--;
          const hit = Math.min(1, o.v / (w * 24));
          B.segs.forEach((s, k) => (s.sq = Math.max(s.sq ?? 0, 0.6 * hit * 0.55 ** (B.segs.length - 1 - k))));
          B.segs.push({ c: p.color, n: 1, hid: 0, dy: 0.01, v: o.v * 0.24, sq: 0.5 + hit * 0.5 });
          o.st = 4;
          this.tell({ e: 'bead', at: B.segs.length, undo: p.undo });
          if (i === p.n - 1) {
            p.arrived = true;
            p.st = 'back';
            p.t = 1;
            this.landed(p.to);
          }
        }
      }
    });
    B.dirty = A.dirty = true;
  }

  /** a pour is over: is this tube finished? */
  private landed(i: number) {
    const v = this.vis[i];
    if (v.cork >= 0 || !isDone(this.sort.tubes[i])) return;
    if (this.pours.some((p) => (p.to === i && !p.arrived) || p.from === i)) return;
    v.cork = this.where.w * 1.5;
    v.corkV = this.where.w * 2;
  }
  private corked(v: Vis, i: number) {
    const { art } = this;
    const w = art.w;
    v.cork = 0;
    v.corkV = 0;
    v.sweep = 0;
    v.hopV = w * 4.6;
    const y = v.y - art.height(v.cap);
    const c = v.segs[0]?.c ?? 0;
    this.splash(v.x, y, c, this.o.eco ? 8 : 18, 1.7);
    this.sparks(v.x, y + art.height(v.cap) * 0.4, this.o.eco ? 5 : 10);
    this.bits.push({ k: 'ring', x: v.x, y: y - w * 0.1, vx: 0, vy: 0, g: 0, t: 0, dur: 0.42, r: w * 1.5, a: 0, spin: 0, c: colorIn(this.material, c).hi });
    this.tell({ e: 'cork', tube: i, count: this.corks });
  }

  /* ---------------- glitter ---------------- */

  private splash(x: number, y: number, c: number, n: number, power: number, wide = 3.2 * power) {
    const w = this.where.w;
    const k = colorIn(this.material, c);
    for (let i = 0; i < n; i++) {
      if (this.bits.length > (this.o.eco ? 110 : 280)) return;
      this.bits.push({
        k: this.kind === 'sand' ? 'grain' : 'ball',
        x: x + rnd(-0.2, 0.2) * w,
        y,
        vx: rnd(-1, 1) * w * wide,
        vy: -rnd(1.5, 5.5) * w * power,
        g: w * 24,
        t: 0,
        dur: rnd(0.3, 0.6) * (0.6 + power * 0.4),
        r: w * rnd(0.03, 0.06) * (power > 1 ? 1.6 : 0.8),
        a: 0,
        spin: 0,
        c: [k.base, k.hi, k.base, k.lo][Math.floor(Math.random() * 4)],
        p: power > 1 ? c : undefined,
      });
    }
  }
  private sparks(x: number, y: number, n: number) {
    const w = this.where.w;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd(-0.3, 0.3);
      const v = rnd(1.4, 3.6) * w;
      this.bits.push({
        k: 'spark',
        x: x + Math.cos(a) * w * 0.25,
        y: y + Math.sin(a) * w * 0.4,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        g: w * 2,
        t: 0,
        dur: rnd(0.35, 0.75),
        r: rnd(0.5, 1.15),
        a: rnd(0, 3),
        spin: rnd(-4, 4),
        c: '',
      });
    }
  }
  /** everything is sorted: every tube in turn throws its colour in the air */
  private party(dt: number) {
    const f = this.fin!;
    const w = this.where.w;
    f.t += dt;
    const gap = Math.min(0.12, 1.1 / f.order.length);
    while (f.next < f.order.length && f.t > 0.42 + f.next * gap) {
      const v = this.vis[f.order[f.next]];
      this.uncork(f.order[f.next]);
      v.hopV = w * 7.5;
      v.sweep = 0;
      v.slopeV += rnd(-5, 5);
      this.tell({ e: 'burst', step: f.next++ });
    }
    f.order.forEach((i, k) => {
      const since = f.t - (0.42 + k * gap);
      const v = this.vis[i];
      // the little cats drop back on their tubes: a tidy last picture
      if (since > 0.72 && v.cork < 0) v.cork = w * 1.7;
      if (since < 0 || since > 0.5) return;
      const col = colorIn(this.material, v.segs[0]?.c ?? 0);
      for (let n = 0; n < (this.o.eco ? 1 : 2); n++) {
        if (this.bits.length > (this.o.eco ? 150 : 420)) return;
        const kind = Math.random() < 0.09 ? 'spark' : this.kind === 'sand' ? 'grain' : 'ball';
        const r = kind === 'spark' ? rnd(0.45, 0.9) : kind === 'grain' ? w * rnd(0.05, 0.1) : w * rnd(0.06, 0.13);
        this.bits.push({
          k: kind,
          x: v.x + rnd(-0.25, 0.25) * w,
          y: v.y - this.art.height(v.cap) - v.hop,
          vx: rnd(-1, 1) * w * 3.4,
          vy: -rnd(8, 15) * w * (1 - since * 0.8),
          g: w * 21,
          t: 0,
          dur: rnd(0.8, 1.4),
          r,
          a: rnd(0, 6),
          spin: rnd(-9, 9),
          c: [col.hi, col.base, col.base, col.lo][n + (this.bits.length % 3)],
          p: v.segs[0]?.c ?? 0,
        });
      }
    });
    if (f.t > 0.42 + f.order.length * gap + 0.95) {
      this.fin = null;
      this.tell({ e: 'done' });
    }
  }

  /* ---------------- drawing ---------------- */

  private body(c: CanvasRenderingContext2D, v: Vis, i: number, live: boolean) {
    const { art } = this;
    if (live) {
      art.paint(c, v, this.streams(i));
      return;
    }
    const H = art.height(v.cap);
    // the cup has ears and a handle
    const more = v.cup ? art.w * 0.35 : 0;
    const x = -art.w * 0.8 - more;
    const y = -H - art.w * 0.3 - more;
    const b = art.w * 1.6 + more * 2;
    const h = H + art.w * 0.45 + more;
    if (!v.pic || v.dirty) {
      const cv = (v.pic ??= document.createElement('canvas'));
      if (cv.width !== Math.ceil(b * this.dpr)) {
        cv.width = Math.ceil(b * this.dpr);
        cv.height = Math.ceil(h * this.dpr);
      }
      const g = cv.getContext('2d')!;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, cv.width, cv.height);
      g.setTransform(this.dpr, 0, 0, this.dpr, -x * this.dpr, -y * this.dpr);
      art.paint(g, v);
      v.dirty = false;
    }
    c.drawImage(v.pic, x, y, v.pic.width / this.dpr, v.pic.height / this.dpr);
  }

  /** what is falling into tube i right now, seen from its foot */
  private streams(i: number) {
    const list = this.pours.filter((p) => p.to === i && p.st !== 'wait' && p.st !== 'fly' && !p.arrived && this.kind !== 'pearl');
    if (!list.length) return undefined;
    const { art } = this;
    const w = art.w;
    return (c: CanvasRenderingContext2D) => {
      const B = this.vis[i];
      for (const p of list) {
        const col = colorIn(this.material, p.color);
        const x0 = B.x - p.d * w * 0.12 - B.x;
        const y0 = -art.height(B.cap) - w * 0.26;
        const end = -art.floor - this.filled(B) * art.cell + w * 0.05;
        const fell = (t: number) => (t <= 0 ? 0 : w * 11 * t + w * 30 * t * t);
        const from = y0 + fell(p.rt - p.dur);
        const to = Math.min(end, y0 + fell(p.rt));
        if (from >= to) continue;
        const thick = w * 0.2 * clamp(p.rt / 0.05, 0.35, 1) * clamp((p.dur + p.lag - p.rt) / 0.07, 0.3, 1);
        const bend = (y: number) => x0 + p.d * w * 0.13 * (1 - Math.exp(-(y - y0) / (w * 0.5)));
        const mid = from + (to - from) * 0.4;
        const line = (width: number, color: string) => {
          c.strokeStyle = color;
          c.lineWidth = width;
          c.beginPath();
          c.moveTo(bend(from), from);
          c.quadraticCurveTo(bend(mid), mid, bend(to), to);
          c.stroke();
        };
        c.lineCap = 'round';
        if (this.kind === 'syrup') {
          line(thick * 1.25, col.lo);
          line(thick, col.base);
          c.lineCap = 'butt';
          line(thick * 0.28, col.hi);
        } else {
          c.globalAlpha = 0.8;
          line(thick * 0.8, col.base);
          c.globalAlpha = 1;
          // grains rushing down
          const s = Math.max(1, w * 0.05);
          const n = Math.min(this.o.eco ? 26 : 54, Math.ceil(((to - from) / w) * 18));
          for (let k = 0; k < n; k++) {
            const y = from + ((k * 0.618 + p.rt * 7.3) % 1) * (to - from);
            c.fillStyle = k % 3 === 0 ? col.hi : k % 3 === 1 ? col.lo : col.base;
            c.fillRect(bend(y) + Math.sin(k * 12.9 + p.rt * 31) * thick * 0.72 - s / 2, y - s / 2, s, s * 1.5);
          }
        }
      }
    };
  }

  /** The context has to be scaled to css pixels already. */
  draw(c: CanvasRenderingContext2D) {
    const { art } = this;
    const w = art.w;
    const ghost = this.ghost;
    if (ghost >= 0) {
      const s = this.where.spots[ghost];
      const cap = Math.max(...this.vis.filter((v) => v.whole).map((v) => v.cap));
      const k = this.beckon ? 1 + Math.sin(this.time * 6) * 0.045 : 1;
      c.save();
      c.globalAlpha = this.beckon ? 1 : 0.76;
      c.translate(s.x, s.y);
      c.scale(k, k);
      art.stamp(c, art.ghost(cap));
      c.restore();
    }
    const away: Vis[] = [];
    this.vis.forEach((v, i) => {
      const up = v.lift * w * 0.36 * (this.kind === 'pearl' ? 0.2 : 1) + v.hop;
      const near = v.away ? 0 : 1 - Math.min(0.75, up / (w * 1.1));
      if (near > 0) {
        c.globalAlpha = near * Math.min(1, v.pop);
        art.stamp(c, art.shadow(), v.x, v.y);
        c.globalAlpha = 1;
      }
      if (v.away) return void away.push(v);
      const dx = v.shake > 0 ? Math.sin(v.shake * 62) * w * 0.1 * (v.shake / 0.4) : 0;
      c.save();
      c.translate(v.x + dx, v.y - up);
      if (v.pop < 1) {
        const k = Math.max(0.01, easeOutBack(v.pop, 2.2));
        c.scale(k, k);
      }
      if (v.glow > 0) {
        c.globalAlpha = v.glow;
        art.stamp(c, art.halo(v.cap));
        c.globalAlpha = 1;
      }
      const live = v.into > 0 || !!v.loose!.length || v.slope !== 0 || v.heap !== 0 || v.ripple !== 0 || v.segs.some((s) => s.dy || s.sq || (s.hid > 0 && s.hid < 1));
      if (live) v.dirty = true;
      this.body(c, v, i, live);
      if (this.want >= 0 && v.cork < 0) this.stars(c, v);
      if (v.sweep >= 0) art.sweep(c, v.cap, v.sweep);
      if (v.cork >= 0) art.stamp(c, art.cork(), 0, -art.height(v.cap) - v.cork);
      if (v.sleep > 0) {
        c.globalAlpha = v.sleep;
        const lift = (1 - v.sleep) * w * 0.8;
        art.stamp(c, art.sleeper(v.cap, Math.max(1, this.sort.tubes[i].sleep - this.corks)), 0, -lift);
        c.globalAlpha = 1;
      }
      c.restore();
    });
    for (const v of away) {
      const p = v.away!;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.d * p.a);
      c.translate(-p.d * w * 0.52, art.height(v.cap));
      art.paint(c, v);
      c.restore();
    }
    for (const p of this.pours)
      for (const o of p.drops) {
        if (o.st !== 2) continue;
        const pic = art.pearl(p.color);
        c.drawImage(pic.img, o.y0 + pic.x, o.y + pic.y, pic.w, pic.h);
      }
    this.glitter(c);
    for (const f of this.flings) this.blob(c, f);
    if (this.arc) this.showArc(c, this.arc);
    if (this.point >= 0 && this.where.spots[this.point]) {
      const s = this.where.spots[this.point];
      const tap = Math.max(0, Math.sin(this.time * 5.2));
      const k = 1 - tap * 0.08;
      c.save();
      c.translate(s.x + w * 0.1, s.y - art.height(this.vis[this.point]?.cap ?? 4) * 0.42 + (1 - tap) * w * 0.22);
      c.rotate(-0.16);
      c.scale(k, k);
      art.stamp(c, art.paw());
      c.restore();
    }
  }

  /** a golden star on every layer of the colour he asks for */
  private stars(c: CanvasRenderingContext2D, v: Vis) {
    const { art } = this;
    let f = 0;
    for (const s of v.segs) {
      const mid = -art.floor - (f + s.n / 2) * art.cell;
      f += s.n;
      if (s.c === this.want && s.hid < 0.5 && v.into <= 0) art.stamp(c, this.yuck ? art.yuck() : art.star(), this.o.signs ? art.ri * 0.62 : 0, mid - (s.dy ?? 0));
    }
  }

  /** a fat drop of paint with a tail of smaller ones */
  private blob(c: CanvasRenderingContext2D, f: Fling) {
    const w = this.where.w;
    const col = colorIn(this.material, f.c);
    const up = Math.min(f.y0, f.y1) - w * 1.1;
    for (let i = 5; i >= 0; i--) {
      const u = f.t - i * 0.055;
      if (u <= 0) continue;
      const k = u * u * (3 - 2 * u);
      const x = f.x0 + (f.x1 - f.x0) * k;
      const y = (1 - k) ** 2 * f.y0 + 2 * k * (1 - k) * up + k * k * f.y1;
      const r = w * 0.24 * (1 - i * 0.14) * Math.min(1, u * 6);
      c.fillStyle = col.lo;
      c.beginPath();
      c.arc(x, y, r * 1.12, 0, 7);
      c.fill();
      c.fillStyle = col.base;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
      if (i) continue;
      c.fillStyle = 'rgba(255,255,255,.75)';
      c.beginPath();
      c.arc(x - r * 0.32, y - r * 0.36, r * 0.26, 0, 7);
      c.fill();
    }
  }

  /** a golden glow around both tubes and a hopping row of stars from one to the other */
  private showArc(c: CanvasRenderingContext2D, [from, to]: [number, number]) {
    const { art } = this;
    const w = art.w;
    const a = this.where.spots[from];
    const b = this.where.spots[to];
    if (!a || !b) return;
    const beat = 0.5 + 0.5 * Math.sin(this.time * 5.2);
    const high = (i: number) => art.height(this.vis[i]?.cap ?? 4);
    const lift = (i: number) => (this.vis[i]?.lift ?? 0) * w * 0.36;
    const ring = (s: { x: number; y: number }, i: number, k: number) => {
      const h = high(i);
      c.beginPath();
      c.roundRect(s.x - w * 0.6, s.y - h - w * 0.14 - lift(i), w * 1.2, h + w * 0.24, [w * 0.24, w * 0.24, w * 0.62, w * 0.62]);
      c.strokeStyle = `rgba(255,186,36,${0.25 + 0.3 * k})`;
      c.lineWidth = w * 0.17;
      c.stroke();
      c.strokeStyle = '#ffd75e';
      c.lineWidth = Math.max(2, w * 0.06);
      c.stroke();
    };
    ring(a, from, beat);
    ring(b, to, 1 - beat);
    const x0 = a.x;
    const y0 = a.y - high(from) - lift(from);
    const x1 = b.x;
    const y1 = b.y - high(to);
    const up = Math.min(y0, y1) - w * (0.5 + Math.min(0.7, Math.abs(x1 - x0) / (w * 9)));
    const n = Math.max(4, Math.min(9, Math.round(Math.hypot(x1 - x0, y1 - y0) / (w * 0.6)) + 2));
    for (let i = 0; i < n; i++) {
      const u = (i + ((this.time * 0.9) % 1)) / n;
      const x = x0 + (x1 - x0) * u;
      const y = (1 - u) ** 2 * y0 + 2 * u * (1 - u) * (up * 2 - (y0 + y1) / 2) + u * u * y1;
      const r = w * 0.15 * Math.min(1, 6 * u * (1 - u) + 0.3);
      c.beginPath();
      for (let k = 0; k < 10; k++) {
        const q = k % 2 ? r * 0.5 : r;
        const t = -Math.PI / 2 + (k * Math.PI) / 5;
        c.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q);
      }
      c.closePath();
      c.lineJoin = 'round';
      c.strokeStyle = '#c96a12';
      c.lineWidth = Math.max(2, w * 0.05);
      c.stroke();
      c.fillStyle = '#ffe07a';
      c.fill();
    }
  }

  private glitter(c: CanvasRenderingContext2D) {
    const { art } = this;
    for (const b of this.bits) {
      if (b.t < 0) continue;
      const k = b.t / b.dur;
      if (b.k === 'heart') {
        c.save();
        c.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1;
        c.translate(b.x, b.y);
        c.rotate(b.a);
        signPath(c, 'heart', b.r * easeOutBack(Math.min(1, k * 4)));
        c.lineJoin = 'round';
        c.strokeStyle = '#fff';
        c.lineWidth = b.r * 0.35;
        c.stroke();
        c.fillStyle = b.c;
        c.fill();
        c.restore();
      } else if (b.k === 'grain') {
        c.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
        c.fillStyle = b.c;
        c.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
      } else if (b.k === 'ball') {
        c.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
        if (b.p !== undefined) {
          const p = art.pearl(b.p);
          c.drawImage(p.img, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
          continue;
        }
        c.fillStyle = b.c;
        c.beginPath();
        c.arc(b.x, b.y, b.r, 0, 7);
        c.fill();
      } else if (b.k === 'ring') {
        c.globalAlpha = 1 - k;
        c.strokeStyle = b.c;
        c.lineWidth = art.w * 0.14 * (1 - k) + 0.5;
        c.beginPath();
        c.arc(b.x, b.y, b.r * (1 - (1 - k) ** 3), 0, 7);
        c.stroke();
      } else {
        c.save();
        c.globalAlpha = b.k === 'cork' ? Math.min(1, (1 - k) * 3) : 1 - k * k;
        c.translate(b.x, b.y);
        c.rotate(b.a);
        const s = b.k === 'spark' ? b.r * (1 - k * 0.6) : 1;
        c.scale(s, s);
        art.stamp(c, b.k === 'cork' ? art.cork() : art.spark());
        c.restore();
      }
    }
    c.globalAlpha = 1;
  }
}
