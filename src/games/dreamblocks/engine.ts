/**
 * Dream Blocks — everything you see and feel. One canvas draws the quilt, the
 * three pieces, the dragged piece and all the sparkle; the rules live in
 * logic.ts. Sizes are CSS pixels.
 */
import { Blocks, N, SHAPES, STREAK_PATIENCE, type BlocksSave, type Piece, type PlaceResult, type SwipeResult } from './logic';
import { BLOCK_COLORS, blockSprite, dotSprite, fishSprite, pawSprite, roundRect, starSprite, wellCell } from './blockArt';
import { clamp, easeInOutCubic, easeOutBack, easeOutCubic } from '../../core/util';
import { sfx, haptic } from '../../core/feedback';
import { Pace, power } from '../../core/power';
import { calm, quiet } from '../../core/rest';

/** The sky behind the quilt changes as the points climb, and then starts over. */
export const STAGES = [
  { at: 0, name: 'Twilight' },
  { at: 1500, name: 'Starlight' },
  { at: 4000, name: 'Aurora' },
  { at: 8000, name: 'Moonrise' },
  { at: 14000, name: 'Sunrise' },
];
const LAST = STAGES[STAGES.length - 1].at;
/** how many skies have been reached (keeps counting past the last one) */
export function stageOf(score: number): number {
  let k = 0;
  for (let i = 0; i < STAGES.length; i++) if (score >= STAGES[i].at) k = i;
  if (score >= LAST) k += Math.floor((score - LAST) / 8000);
  return k;
}

export type BlocksCue = 'happy' | 'surprised' | 'tap';

export interface BlocksSnapshot {
  score: number;
  streak: number;
  /** placements left before the streak fades */
  streakLeft: number;
  /** 0 … 1 */
  meter: number;
  ready: boolean;
  /** nothing fits, but the cat can still help */
  needsCat: boolean;
  phase: 'play' | 'nap' | 'done';
  stage: number;
  placed: number;
  /** a piece is being dragged */
  holding: boolean;
  toast: { id: number; text: string } | null;
}

export interface BlocksEvents {
  onSave(s: BlocksSave): void;
  onPoints(points: number, lines: number): void;
  onOver(r: { points: number; lines: number; bestCombo: number; timeMs: number }): void;
  onCat(a: BlocksCue): void;
  /** where the cat should look (screen pixels), or null */
  onLook(p: { x: number; y: number } | null): void;
}

export interface BlocksLayout {
  board: { x: number; y: number; s: number };
  hand: { x: number; y: number; w: number; h: number };
  cat: { x: number; y: number };
}

interface Vis {
  /** offset from home, in cells */
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  s: number;
  vs: number;
  flash: number;
}

interface Pop {
  x: number;
  y: number;
  color: number;
  delay: number;
  t: number;
  done: boolean;
  treat: boolean;
}

interface Debris {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  color: number;
  delay: number;
  t: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  t: number;
  life: number;
  size: number;
  rot: number;
  vr: number;
  img: HTMLCanvasElement;
}

/** dream dust (and fish) on its way to the cat */
interface Orb {
  x: number;
  y: number;
  cx: number;
  cy: number;
  t: number;
  dur: number;
  delay: number;
  img: HTMLCanvasElement;
  size: number;
  fish: boolean;
}

interface Beam {
  row: boolean;
  k: number;
  from: number;
  t: number;
  color: string;
}

interface Text {
  text: string;
  x: number;
  y: number;
  t: number;
  dur: number;
  size: number;
  fill: string;
  edge: string;
  delay: number;
}

interface HandVis {
  x: number;
  y: number;
  s: number;
  /** 0 → 1 while a fresh piece hops in */
  born: number;
  wobble: number;
  fits: boolean;
}

const STILL = { ox: 0, oy: 0, s: 0 };
const EMPTY = -1;
const LEFT_OUT = -2;
const WORDS = ['', '', 'Sweet!', 'Dreamy!', 'Magical!', 'Heavenly!', 'UNREAL!'];

export class BlocksGame {
  readonly logic: Blocks;
  private cv: HTMLCanvasElement;
  private c: CanvasRenderingContext2D;
  private dpr = 1;
  private W = 1;
  private H = 1;
  private L: BlocksLayout = { board: { x: 10, y: 150, s: 300 }, hand: { x: 10, y: 480, w: 300, h: 120 }, cat: { x: 60, y: 80 } };
  private cell = 40;
  private vis: Vis[] = Array.from({ length: N * N }, () => ({ ox: 0, oy: 0, vx: 0, vy: 0, s: 1, vs: 0, flash: 0 }));
  private hv: HandVis[] = [0, 1, 2].map((i) => ({ x: 0, y: 0, s: 1, born: -0.12 * i, wobble: Math.random() * 6, fits: true }));
  /** the part of the quilt that lies still: drawn once, stamped every frame */
  private still = document.createElement('canvas');
  private sc = this.still.getContext('2d')!;
  /** what `still` shows per cell: a colour, EMPTY or LEFT_OUT */
  private shown = new Int8Array(N * N).fill(LEFT_OUT);
  /** the piece in the hand with its shadow, drawn once per pick-up */
  private held: { key: string; img: HTMLCanvasElement; pad: number } | null = null;
  private waves: { x: number; y: number; t: number; a: number }[] = [];
  private pops: Pop[] = [];
  private debris: Debris[] = [];
  private parts: Particle[] = [];
  private orbs: Orb[] = [];
  private beams: Beam[] = [];
  private texts: Text[] = [];
  private paw: { rows: number[]; t: number; hit: Set<number>; res: SwipeResult } | null = null;
  private drag: { hand: number; id: number; touch: boolean; px: number; py: number; x: number; y: number; s: number; tx: number; ty: number; lines: { rows: number[]; cols: number[] } | null } | null = null;
  private shake = 0;
  private flashAll = 0;
  private phase: BlocksSnapshot['phase'] = 'play';
  private napT = 0;
  private meterShown = 0;
  private toastSnap: BlocksSnapshot['toast'] = null;
  private stage = 0;
  private raf = 0;
  private pace = new Pace();
  private last = 0;
  private time = 0;
  private paused = false;
  private disposed = false;
  private subs = new Set<() => void>();
  private snap!: BlocksSnapshot;

  constructor(
    private host: HTMLElement,
    save: BlocksSave | null,
    private ev: BlocksEvents,
  ) {
    this.logic = new Blocks((Math.random() * 2 ** 32) >>> 0, save);
    this.stage = stageOf(this.logic.score);
    this.meterShown = this.logic.meter / this.logic.meterNeed;
    this.cv = document.createElement('canvas');
    this.cv.className = 'db-canvas';
    host.appendChild(this.cv);
    this.c = this.cv.getContext('2d')!;
    // a resumed quilt flutters in
    this.vis.forEach((v, i) => {
      v.s = 0;
      v.vs = -((i % N) + Math.floor(i / N)) * 0.0001;
    });
    this.emit();
    host.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onCancel);
    this.raf = requestAnimationFrame(this.frame);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.host.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onCancel);
    this.cv.remove();
  }

  setLayout(L: BlocksLayout) {
    this.L = L;
    this.cell = L.board.s / N;
    const r = this.host.getBoundingClientRect();
    this.W = r.width;
    this.H = r.height;
    this.dpr = Math.min(power.eco ? 1.5 : 2, window.devicePixelRatio || 1);
    this.cv.width = Math.round(this.W * this.dpr);
    this.cv.height = Math.round(this.H * this.dpr);
    this.still.width = this.still.height = Math.max(1, Math.round(L.board.s * this.dpr));
    this.shown.fill(LEFT_OUT);
    this.held = null;
    this.hv.forEach((h, i) => {
      const home = this.handHome(i);
      if (this.drag?.hand !== i) {
        h.x = home.x;
        h.y = home.y;
        h.s = home.s;
      }
    });
  }

  setPaused(p: boolean) {
    this.paused = p;
    if (p) this.cancelDrag();
  }

  /* ---------------- store ---------------- */

  subscribe = (f: () => void) => {
    this.subs.add(f);
    return () => this.subs.delete(f);
  };
  getSnapshot = () => this.snap;
  private emit() {
    const g = this.logic;
    this.snap = {
      score: g.score,
      streak: g.streak,
      streakLeft: g.streak ? STREAK_PATIENCE + 1 - g.idle : 0,
      meter: this.meterShown,
      ready: g.catReady,
      needsCat: this.phase === 'play' && g.stuck && g.catReady,
      phase: this.phase,
      stage: this.stage,
      placed: g.placed,
      holding: !!this.drag,
      toast: this.toastSnap,
    };
    this.subs.forEach((f) => f());
  }
  private say(text: string) {
    this.toastSnap = { id: (this.toastSnap?.id ?? 0) + 1, text };
    this.emit();
  }

  /* ---------------- geometry ---------------- */

  private handHome(i: number): { x: number; y: number; s: number } {
    const { hand } = this.L;
    const p = this.logic.hand[i];
    const w = hand.w / 3;
    const cx = hand.x + w * (i + 0.5);
    const cy = hand.y + hand.h / 2;
    if (!p) return { x: cx, y: cy, s: this.cell * 0.5 };
    const sh = SHAPES[p.shape];
    // small pieces are drawn a little larger; long ones still fit their place
    const s = Math.min((w - 12) / Math.max(sh.w, 2.6), (hand.h - 12) / Math.max(sh.h, 2.6), this.cell * 0.66);
    return { x: cx, y: cy, s };
  }

  private cellCenter(i: number) {
    return { x: this.L.board.x + ((i % N) + 0.5) * this.cell, y: this.L.board.y + (Math.floor(i / N) + 0.5) * this.cell };
  }

  /* ---------------- input ---------------- */

  private local(e: PointerEvent) {
    const r = this.host.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  private onDown = (e: PointerEvent) => {
    if (this.paused || this.phase !== 'play' || this.drag || this.paw) return;
    const { x, y } = this.local(e);
    const { hand } = this.L;
    if (y < hand.y - 14 || y > hand.y + hand.h + 40) return;
    const i = clamp(Math.floor((x - hand.x) / (hand.w / 3)), 0, 2);
    const p = this.logic.hand[i];
    if (!p || this.hv[i].born < 0.6) return;
    if (!this.logic.hasRoom(p)) {
      this.hv[i].wobble = this.time;
      this.hv[i].born = 0.75;
      sfx('wrong', { gain: 0.6 });
      this.say(this.logic.stuck && this.logic.catReady ? 'No room left — tap Dudley!' : 'No room for this one yet');
      return;
    }
    e.preventDefault();
    const h = this.hv[i];
    this.drag = { hand: i, id: e.pointerId, touch: e.pointerType !== 'mouse', px: x, py: y, x: h.x, y: h.y, s: h.s, tx: -1, ty: -1, lines: null };
    sfx('blockPick', { pitch: 1 + p.color * 0.03 });
    haptic('light');
    this.emit();
  };

  private onMove = (e: PointerEvent) => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    const { x, y } = this.local(e);
    d.px = x;
    d.py = y;
    this.aim();
    this.ev.onLook({ x, y });
  };

  /** where the middle of the dragged piece wants to be: above the finger, so you can see it */
  private dragGoal() {
    const d = this.drag!;
    const sh = SHAPES[this.logic.hand[d.hand]!.shape];
    const lift = (sh.h / 2) * this.cell + (d.touch ? this.cell * 1.25 : this.cell * 0.35);
    return { x: d.px, y: d.py - lift };
  }

  /** finds the free spot closest to the piece, within a forgiving distance */
  private aim() {
    const d = this.drag;
    if (!d) return;
    const p = this.logic.hand[d.hand]!;
    const sh = SHAPES[p.shape];
    const g = this.dragGoal();
    const fx = (g.x - this.L.board.x) / this.cell - sh.w / 2;
    const fy = (g.y - this.L.board.y) / this.cell - sh.h / 2;
    let best = 0.95;
    let bx = -1;
    let by = -1;
    for (let y = Math.floor(fy); y <= Math.floor(fy) + 1; y++)
      for (let x = Math.floor(fx); x <= Math.floor(fx) + 1; x++) {
        // hold on to the current spot a little: no flicker between two cells
        const dist = Math.hypot(x - fx, y - fy) - (x === d.tx && y === d.ty ? 0.12 : 0);
        if (dist < best && this.logic.canPlace(p, x, y)) {
          best = dist;
          bx = x;
          by = y;
        }
      }
    if (bx === d.tx && by === d.ty) return;
    d.tx = bx;
    d.ty = by;
    const before = d.lines ? d.lines.rows.length + d.lines.cols.length : 0;
    d.lines = bx >= 0 ? this.logic.linesFor(p, bx, by) : null;
    const n = d.lines ? d.lines.rows.length + d.lines.cols.length : 0;
    if (bx >= 0) {
      sfx('tick', { pitch: n ? 1.25 : 0.7, gain: 0.7 });
      haptic('soft');
      if (n > before) sfx('glint', { pitch: n });
    }
  }

  private onUp = (e: PointerEvent) => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    const { x, y } = this.local(e);
    d.px = x;
    d.py = y;
    this.aim();
    this.ev.onLook(null);
    if (d.tx < 0) return this.cancelDrag();
    this.commit(d.hand, d.tx, d.ty, d.x, d.y, d.s);
  };

  private onCancel = (e: PointerEvent) => {
    if (this.drag && e.pointerId === this.drag.id) this.cancelDrag();
  };

  private cancelDrag() {
    const d = this.drag;
    if (!d) return;
    const h = this.hv[d.hand];
    h.x = d.x;
    h.y = d.y;
    h.s = d.s;
    this.drag = null;
    this.ev.onLook(null);
    sfx('whoosh', { gain: 0.35 });
    this.emit();
  }

  /* ---------------- a placement ---------------- */

  private commit(hand: number, tx: number, ty: number, fromX: number, fromY: number, fromS: number) {
    const p = this.logic.hand[hand]!;
    const sh = SHAPES[p.shape];
    const r = this.logic.place(hand, tx, ty);
    this.drag = null;
    if (!r) return;
    const cx = this.L.board.x + (tx + sh.w / 2) * this.cell;
    const cy = this.L.board.y + (ty + sh.h / 2) * this.cell;
    const dx = (fromX - cx) / this.cell;
    const dy = (fromY - cy) / this.cell;
    const gone = new Set(r.cleared.map((q) => q.i));
    r.cells.forEach((i, k) => {
      const v = this.vis[i];
      v.ox = clamp(dx, -1.2, 1.2);
      v.oy = clamp(dy, -1.2, 1.2);
      v.vx = 0;
      v.vy = 0;
      v.s = clamp(fromS / this.cell, 0.6, 1.12);
      v.vs = 3 + k * 0.3;
      v.flash = 0.6;
      if (gone.has(i)) Object.assign(v, { ox: 0, oy: 0, s: 1, vs: 0, flash: 0 });
    });
    this.waves.push({ x: cx, y: cy, t: -0.05, a: 0.05 + sh.size * 0.008 });
    sfx('blockLand', { pitch: 1.12 - sh.size * 0.035 });
    haptic(r.cleared.length ? 'medium' : 'light');
    // dust under the edges
    for (let k = 0; k < 5 + sh.size; k++) this.spark(cx + (Math.random() - 0.5) * sh.w * this.cell, cy + (Math.random() - 0.5) * sh.h * this.cell, BLOCK_COLORS[r.color].light, 0.5);

    if (r.cleared.length) this.clearFx(r, cx, cy);
    else this.text(`+${r.placePoints}`, cx, cy, 20, '#fff', '#5b3fa8', 0.7);

    if (r.dealt) this.dealFx();
    this.ev.onPoints(r.placePoints + r.clearPoints + r.bonus, r.rows.length + r.cols.length);
    this.afterMove();
  }

  private clearFx(r: PlaceResult, cx: number, cy: number) {
    const n = r.rows.length + r.cols.length;
    const col = BLOCK_COLORS[r.color];
    let far = 0;
    for (const q of r.cleared) {
      const c = this.cellCenter(q.i);
      const dist = Math.hypot(c.x - cx, c.y - cy) / this.cell;
      const delay = 0.1 + dist * 0.032;
      far = Math.max(far, delay);
      this.pops.push({ x: c.x, y: c.y, color: q.color, delay, t: 0, done: false, treat: q.treat });
    }
    for (const k of r.rows) this.beams.push({ row: true, k, from: cx, t: -0.08, color: col.light });
    for (const k of r.cols) this.beams.push({ row: false, k, from: cy, t: -0.08, color: col.light });
    this.waves.push({ x: cx, y: cy, t: -0.1, a: 0.1 + n * 0.05 });
    this.shake = Math.min(9, 2.4 + n * 1.5 + r.streak * 0.3);
    sfx('blockClear', { pitch: r.streak - 1 + (n - 1), gain: Math.min(1.25, 0.85 + n * 0.12) });
    haptic(n > 1 ? 'success' : 'medium');
    // dream dust flies to the cat
    const stride = Math.max(1, Math.floor(r.cleared.length / 18));
    r.cleared.forEach((q, k) => {
      const c = this.cellCenter(q.i);
      if (q.treat) this.orb(c.x, c.y, fishSprite(80), this.cell * 0.95, 0.3, true);
      else if (k % stride === 0) this.orb(c.x, c.y, dotSprite(BLOCK_COLORS[q.color].base, 40), this.cell * 0.34, 0.16 + k * 0.012, false);
    });
    if (r.treats) setTimeout(() => !this.disposed && this.say('Yum — a fish treat!'), 700);
    // words and points
    const word = WORDS[Math.min(WORDS.length - 1, n)];
    const bx = clamp(cx, this.L.board.x + 90, this.L.board.x + this.L.board.s - 90);
    const by = clamp(cy, this.L.board.y + 60, this.L.board.y + this.L.board.s - 50);
    if (word) this.text(word, bx, by - 34, 34 + n * 3, '#fff7d0', '#8c2a7c', 1.25, 0.06);
    this.text(`+${r.clearPoints + r.placePoints}`, bx, by + (word ? 8 : 0), 28 + n * 2, '#ffffff', col.dark, 1.05, 0.12);
    if (r.streak >= 2) {
      this.text(`Streak ×${r.streak}`, bx, by + 40, 22 + r.streak, '#bff6ff', '#1d5fae', 1.15, 0.2);
      if (r.streak >= 3) this.ev.onCat('happy');
    }
    if (n >= 3) this.ev.onCat('happy');
    if (r.allClear) {
      this.flashAll = 1;
      this.shake = 12;
      setTimeout(() => {
        if (this.disposed) return;
        this.text('ALL CLEAR!', this.L.board.x + this.L.board.s / 2, this.L.board.y + this.L.board.s * 0.4, 46, '#fff4b8', '#b5387a', 1.8);
        this.text(`+${r.bonus}`, this.L.board.x + this.L.board.s / 2, this.L.board.y + this.L.board.s * 0.4 + 50, 34, '#ffffff', '#5b3fa8', 1.8, 0.1);
        sfx('levelComplete');
        haptic('success');
        this.ev.onCat('happy');
        for (let k = 0; k < 90; k++) this.spark(this.L.board.x + Math.random() * this.L.board.s, this.L.board.y + Math.random() * this.L.board.s, BLOCK_COLORS[k % 7].base, 1.6);
      }, far * 1000 + 160);
    }
  }

  private dealFx() {
    this.hv.forEach((h, i) => {
      const home = this.handHome(i);
      h.x = home.x;
      h.y = home.y;
      h.s = home.s;
      h.born = -0.1 - i * 0.09;
    });
    [0, 1, 2].forEach((i) => sfx('blockDeal', { pitch: i, delay: 0.12 + i * 0.09 }));
  }

  private afterMove() {
    const g = this.logic;
    const st = stageOf(g.score);
    if (st !== this.stage) {
      this.stage = st;
      setTimeout(() => {
        if (this.disposed) return;
        sfx('milestone');
        this.text(STAGES[st % STAGES.length].name, this.L.board.x + this.L.board.s / 2, this.L.board.y + this.L.board.s * 0.5, 40, '#ffffff', '#4b35a8', 1.7);
        this.waves.push({ x: this.L.board.x + this.L.board.s / 2, y: this.L.board.y + this.L.board.s / 2, t: 0, a: 0.22 });
        this.ev.onCat('happy');
      }, 650);
    }
    this.hv.forEach((h, i) => (h.fits = !g.hand[i] || g.hasRoom(g.hand[i]!)));
    if (g.over) {
      this.startNap();
      return;
    }
    if (g.stuck) setTimeout(() => !this.disposed && this.phase === 'play' && this.logic.stuck && this.say('No room left — tap Dudley!'), 500);
    this.ev.onSave(g.save());
    this.emit();
  }

  /* ---------------- the cat's paw ---------------- */

  /** Returns false when the cat is still asleep. */
  swipe(): boolean {
    if (this.phase !== 'play' || this.paw || this.paused) return false;
    this.cancelDrag();
    const before = this.logic.cells.slice();
    const res = this.logic.swipe();
    if (!res) return false;
    // the blocks stay visible until the paw reaches them
    for (const q of res.cleared) before[q.i] = q.color;
    this.paw = { rows: res.rows, t: 0, hit: new Set(), res };
    this.ev.onCat('happy');
    sfx('meow', { pitch: 1.1 });
    setTimeout(() => !this.disposed && sfx('pawSwipe'), 240);
    haptic('medium');
    this.ev.onPoints(res.points, 0);
    this.meterShown = 0;
    this.emit();
    return true;
  }

  private updatePaw(dt: number) {
    const w = this.paw;
    if (!w) return;
    w.t += dt;
    const x = this.pawX(w.t);
    for (const q of w.res.cleared) {
      if (w.hit.has(q.i)) continue;
      const c = this.cellCenter(q.i);
      if (w.t < 0.95 && x < c.x + this.cell * 0.4) {
        w.hit.add(q.i);
        this.debris.push({ x: c.x, y: c.y, vx: -260 - Math.random() * 260, vy: -180 - Math.random() * 260, rot: 0, vr: -4 - Math.random() * 8, color: q.color, delay: 0, t: 0 });
        for (let k = 0; k < 3; k++) this.spark(c.x, c.y, BLOCK_COLORS[q.color].light, 0.9);
        sfx('blockPop', { pitch: w.hit.size % 9, gain: 0.7 });
        if (w.hit.size % 3 === 0) haptic('light');
      }
    }
    if (w.t > 0.42 && w.t - dt <= 0.42) this.shake = 6;
    if (w.t > 1.35) {
      this.paw = null;
      this.text(`+${w.res.points}`, this.L.board.x + this.L.board.s / 2, this.L.board.y + (w.rows[0] + 1) * this.cell, 30, '#fff', '#5b3fa8', 1);
      this.afterMove();
    }
  }

  /** the tip of the paw: swoops in from the right, follows through, pulls back */
  private pawX(t: number) {
    const { board } = this.L;
    const right = this.W + 30;
    const left = board.x - this.cell * 0.6;
    if (t < 0.24) return right;
    if (t < 0.78) return right + (left - right) * easeInOutCubic((t - 0.24) / 0.54);
    if (t < 0.92) return left;
    return left + (right - left) * easeInOutCubic(Math.min(1, (t - 0.92) / 0.4));
  }

  /* ---------------- the end of a run ---------------- */

  private startNap() {
    this.phase = 'nap';
    this.napT = 0;
    this.drag = null;
    this.emit();
    setTimeout(() => {
      if (this.disposed) return;
      sfx('nap');
      haptic('medium');
    }, 700);
  }

  private finish() {
    this.phase = 'done';
    const g = this.logic;
    this.ev.onOver({ points: g.score, lines: g.lines, bestCombo: g.bestStreak, timeMs: g.timeMs });
    this.emit();
  }

  /* ---------------- particles ---------------- */

  private spark(x: number, y: number, color: string, power: number) {
    if (this.parts.length > 420) return;
    const a = Math.random() * Math.PI * 2;
    const v = (40 + Math.random() * 190) * power;
    const star = Math.random() < 0.45;
    this.parts.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 50 * power,
      g: 330,
      t: 0,
      life: 0.45 + Math.random() * 0.5,
      size: (star ? 15 : 8) * (0.6 + Math.random() * 0.8),
      rot: Math.random() * 3,
      vr: (Math.random() - 0.5) * 8,
      img: star ? starSprite(color, 40) : dotSprite(color, 24),
    });
  }

  private orb(x: number, y: number, img: HTMLCanvasElement, size: number, delay: number, fish: boolean) {
    const { cat } = this.L;
    const mx = (x + cat.x) / 2;
    const my = (y + cat.y) / 2;
    this.orbs.push({ x, y, cx: mx + (Math.random() - 0.5) * 170, cy: my + (Math.random() - 0.2) * 90, t: 0, dur: fish ? 0.85 : 0.55 + Math.random() * 0.25, delay, img, size, fish });
  }

  private text(text: string, x: number, y: number, size: number, fill: string, edge: string, dur: number, delay = 0) {
    this.texts.push({ text, x, y, t: 0, dur, size, fill, edge, delay });
  }

  /* ---------------- frame ---------------- */

  private frame = (now: number) => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.frame);
    // nothing moves when it is paused, and little while somebody thinks
    if (!this.pace.due(now, this.paused || calm() === 2 ? 4 : quiet() > 4000 ? 30 : 60)) return;
    const dt = Math.max(0, Math.min(0.04, this.last ? (now - this.last) / 1000 : 0.016));
    this.last = now;
    if (document.hidden) return;
    if (!this.paused) {
      this.time += dt;
      this.update(dt);
    }
    this.draw();
  };

  private update(dt: number) {
    if (this.phase === 'play') this.logic.timeMs += dt * 1000;
    // springs: blocks glide home and settle
    for (const v of this.vis) {
      v.vx += (-v.ox * 620 - v.vx * 36) * dt;
      v.vy += (-v.oy * 620 - v.vy * 36) * dt;
      v.ox += v.vx * dt;
      v.oy += v.vy * dt;
      v.vs += ((1 - v.s) * 520 - v.vs * 19) * dt;
      v.s += v.vs * dt;
      v.flash = Math.max(0, v.flash - dt * 2.6);
    }
    this.hv.forEach((h, i) => {
      h.born = Math.min(1, h.born + dt * (h.born < 0 ? 1 : 2.9));
      if (this.drag?.hand === i) return;
      const home = this.handHome(i);
      const k = 1 - Math.exp(-16 * dt);
      h.x += (home.x - h.x) * k;
      h.y += (home.y - h.y) * k;
      h.s += (home.s - h.s) * k;
    });
    if (this.drag) {
      const g = this.dragGoal();
      const k = 1 - Math.exp(-38 * dt);
      this.drag.x += (g.x - this.drag.x) * k;
      this.drag.y += (g.y - this.drag.y) * k;
      this.drag.s += (this.cell - this.drag.s) * (1 - Math.exp(-24 * dt));
    }
    for (const w of this.waves) w.t += dt;
    this.waves = this.waves.filter((w) => w.t < 0.9);
    for (const p of this.pops) {
      p.t += dt;
      if (!p.done && p.t > p.delay + 0.13) {
        p.done = true;
        const k = BLOCK_COLORS[p.color];
        for (let i = 0; i < 6; i++) this.spark(p.x, p.y, i % 2 ? k.base : k.light, 1);
        sfx('blockPop', { pitch: Math.round(p.delay * 22), gain: 0.55 });
      }
    }
    this.pops = this.pops.filter((p) => p.t < p.delay + 0.32);
    for (const d of this.debris) {
      d.t += dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += 1300 * dt;
      d.rot += d.vr * dt;
    }
    this.debris = this.debris.filter((d) => d.y < this.H + 80);
    for (const p of this.parts) {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.g * dt;
      p.vx *= Math.exp(-1.6 * dt);
      p.rot += p.vr * dt;
    }
    this.parts = this.parts.filter((p) => p.t < p.life);
    for (const o of this.orbs) {
      o.t += dt;
      if (o.t >= o.delay + o.dur) {
        const goal = this.logic.meter / this.logic.meterNeed;
        const was = this.meterShown;
        this.meterShown = o.fish ? goal : Math.min(goal, this.meterShown + Math.max(0.012, (goal - this.meterShown) * 0.3));
        sfx('tick', { pitch: 0.6 + this.meterShown * 0.7, gain: 0.35, minGap: 0.03 });
        if (o.fish) {
          sfx('munch');
          this.ev.onCat('happy');
        }
        if (this.logic.catReady && was < 1 && this.meterShown > 0.97) {
          this.meterShown = 1;
          sfx('catReady');
          haptic('success');
          this.ev.onCat('surprised');
        }
        this.emit();
      }
    }
    this.orbs = this.orbs.filter((o) => o.t < o.delay + o.dur);
    if (!this.orbs.length && !this.paw) {
      const goal = this.logic.meter / this.logic.meterNeed;
      if (Math.abs(goal - this.meterShown) > 0.001) {
        this.meterShown = goal;
        this.emit();
      }
    }
    for (const b of this.beams) b.t += dt;
    this.beams = this.beams.filter((b) => b.t < 0.55);
    for (const t of this.texts) t.t += dt;
    this.texts = this.texts.filter((t) => t.t < t.delay + t.dur);
    this.shake = Math.max(0, this.shake - dt * 26);
    this.flashAll = Math.max(0, this.flashAll - dt * 1.1);
    this.updatePaw(dt);
    if (this.phase === 'nap') {
      this.napT += dt;
      if (this.napT > 3.1) this.finish();
    }
  }

  /** how far a passing ripple pushes a point, and how much it swells */
  private ripple(x: number, y: number) {
    let ox = 0;
    let oy = 0;
    let s = 0;
    for (const w of this.waves) {
      if (w.t < 0) continue;
      const dx = x - w.x;
      const dy = y - w.y;
      const d = Math.hypot(dx, dy) + 0.001;
      const front = w.t * this.cell * 13;
      const u = (d - front) / (this.cell * 1.5);
      if (Math.abs(u) > 1.6) continue;
      const amp = w.a * (1 - w.t / 0.9) * Math.exp(-u * u * 1.6);
      ox += (dx / d) * amp * this.cell * 0.9;
      oy += (dy / d) * amp * this.cell * 0.9;
      s += amp * 0.9;
    }
    return { ox, oy, s };
  }

  /** Brings one cell of the still picture up to date. */
  private keep(i: number, what: number) {
    if (this.shown[i] === what) return;
    this.shown[i] = what;
    const px = this.still.width / N;
    const x = i % N;
    const y = (i / N) | 0;
    const x0 = Math.round(x * px);
    const y0 = Math.round(y * px);
    const w = Math.round((x + 1) * px) - x0;
    const h = Math.round((y + 1) * px) - y0;
    this.sc.clearRect(x0, y0, w, h);
    if (what === LEFT_OUT) return;
    this.sc.drawImage(wellCell(px, ((x >> 1) + (y >> 1)) % 2), x0, y0, w, h);
    if (what >= 0) this.sc.drawImage(blockSprite(what, px), x0, y0, w, h);
  }

  private draw() {
    const c = this.c;
    const { board } = this.L;
    const cell = this.cell;
    const px = cell * this.dpr;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.W, this.H);
    c.imageSmoothingQuality = 'high';
    if (this.shake > 0.1) c.translate(Math.sin(this.time * 71) * this.shake * 0.5, Math.cos(this.time * 83) * this.shake * 0.5);

    const ghostRows = new Set(this.drag?.lines?.rows ?? []);
    const ghostCols = new Set(this.drag?.lines?.cols ?? []);
    const sweep = new Set<number>();
    const calm = this.phase === 'play' && this.flashAll < 0.02;
    // the paw prints lie under the blocks of the rows they mark
    if (this.logic.catReady && calm && !this.paw) for (const y of this.logic.swipeRows()) sweep.add(y);
    const { shown } = this;
    // everything at rest is stamped in one go; only what moves is drawn block by block
    const ripples = this.waves.length ? Array.from({ length: N * N }, (_, i) => this.ripple(board.x + ((i % N) + 0.5) * cell, board.y + (((i / N) | 0) + 0.5) * cell)) : null;
    for (let i = 0; i < N * N; i++) {
      const r = ripples?.[i];
      if (r && (r.s > 0.004 || Math.abs(r.ox) + Math.abs(r.oy) > 0.1)) {
        this.keep(i, LEFT_OUT);
        continue;
      }
      const v = this.vis[i];
      const color = this.logic.cells[i];
      const rest =
        calm &&
        color >= 0 &&
        Math.abs(v.ox) + Math.abs(v.oy) < 0.004 &&
        Math.abs(v.s - 1) < 0.004 &&
        Math.abs(v.vs) < 0.03 &&
        v.flash < 0.01 &&
        !sweep.has((i / N) | 0) &&
        !ghostRows.has((i / N) | 0) &&
        !ghostCols.has(i % N);
      this.keep(i, rest ? color : EMPTY);
    }
    c.drawImage(this.still, Math.round(board.x * this.dpr) / this.dpr, Math.round(board.y * this.dpr) / this.dpr, this.still.width / this.dpr, this.still.height / this.dpr);

    // the empty quilt where a ripple passes
    for (let i = 0; i < N * N; i++) {
      if (shown[i] !== LEFT_OUT) continue;
      const x = i % N;
      const y = (i / N) | 0;
      const cx = board.x + (x + 0.5) * cell;
      const cy = board.y + (y + 0.5) * cell;
      const r = ripples![i];
      const s = cell * (1 + r.s * 0.4);
      c.drawImage(wellCell(px, ((x >> 1) + (y >> 1)) % 2), cx + r.ox * 0.5 - s / 2, cy + r.oy * 0.5 - s / 2, s, s);
      if (r.s > 0.02) {
        c.globalAlpha = Math.min(0.5, r.s * 1.8);
        roundRect(c, cx - s * 0.46, cy - s * 0.46, s * 0.92, s * 0.92, s * 0.22);
        c.fillStyle = '#d9c8ff';
        c.fill();
        c.globalAlpha = 1;
      }
    }

    this.drawPowerRows();
    this.drawAim();

    // the blocks that are not at rest
    const dragColor = this.drag ? this.logic.hand[this.drag.hand]?.color : undefined;
    const nap = this.phase !== 'play' ? this.napT : -1;
    const held = this.paw ? new Map(this.paw.res.cleared.filter((q) => !this.paw!.hit.has(q.i)).map((q) => [q.i, q.color])) : null;
    for (let i = 0; i < N * N; i++) {
      const color = this.logic.cells[i] >= 0 ? this.logic.cells[i] : (held?.get(i) ?? -1);
      if (color < 0) continue;
      const x = i % N;
      const y = (i / N) | 0;
      const v = this.vis[i];
      const cx = board.x + (x + 0.5) * cell;
      const cy = board.y + (y + 0.5) * cell;
      if (shown[i] >= 0) {
        if (this.logic.treats.has(i)) {
          const f = cell * (0.86 + Math.sin(this.time * 3 + i) * 0.04);
          c.drawImage(fishSprite(80), cx - f / 2, cy - f / 2 - cell * 0.04, f, f);
        }
        continue;
      }
      const r = ripples?.[i] ?? STILL;
      const wouldGo = ghostRows.has(y) || ghostCols.has(x);
      let s = cell * Math.max(0, v.s) * (1 + r.s * 0.55);
      let oy = 0;
      if (wouldGo) s *= 1.02 + Math.sin(this.time * 13 + i) * 0.025;
      let mood: 'awake' | 'asleep' = 'awake';
      if (nap > 0) {
        const at = 0.5 + (N - 1 - y) * 0.13 + x * 0.02;
        const u = clamp((nap - at) / 0.3, 0, 1);
        if (u >= 0.5) mood = 'asleep';
        s *= 1 - Math.sin(u * Math.PI) * 0.22;
        if (u >= 1) oy = Math.sin(this.time * 2 + x * 0.5 + y) * cell * 0.012;
      }
      const dx = cx + v.ox * cell + r.ox - s / 2;
      const dy = cy + v.oy * cell + r.oy + oy - s / 2;
      // while a line is about to go, its blocks take on the colour of your piece
      c.drawImage(blockSprite(wouldGo && dragColor !== undefined ? dragColor : color, px, mood), dx, dy, s, s);
      if (this.logic.treats.has(i) && mood === 'awake') {
        const f = s * (0.86 + Math.sin(this.time * 3 + i) * 0.04);
        c.drawImage(fishSprite(80), dx + (s - f) / 2, dy + (s - f) / 2 - s * 0.04, f, f);
      }
      const flash = Math.max(v.flash * 0.7, wouldGo ? 0.22 + Math.sin(this.time * 9) * 0.12 : 0, this.flashAll * 0.4, r.s * 0.9);
      if (flash > 0.01) {
        c.globalAlpha = Math.min(0.75, flash);
        roundRect(c, dx + s * 0.04, dy + s * 0.04, s * 0.92, s * 0.88, s * 0.24);
        c.fillStyle = '#fff';
        c.fill();
        c.globalAlpha = 1;
      }
    }
    if (nap > 1.2 && Math.random() < 0.06) this.zzz();

    // light runs along finished lines
    for (const b of this.beams) {
      if (b.t < 0) continue;
      const u = b.t / 0.55;
      const len = board.s * easeOutCubic(Math.min(1, u * 1.7));
      const th = cell * (1.05 - u * 0.85);
      c.globalAlpha = (1 - u) * 0.95;
      c.globalCompositeOperation = 'lighter';
      const g = b.row ? c.createLinearGradient(0, board.y + (b.k + 0.5) * cell - th / 2, 0, board.y + (b.k + 0.5) * cell + th / 2) : c.createLinearGradient(board.x + (b.k + 0.5) * cell - th / 2, 0, board.x + (b.k + 0.5) * cell + th / 2, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.3, b.color);
      g.addColorStop(0.5, '#fff');
      g.addColorStop(0.7, b.color);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      const a = Math.max(b.row ? board.x : board.y, b.from - len);
      const z = Math.min((b.row ? board.x : board.y) + board.s, b.from + len);
      if (b.row) c.fillRect(a, board.y + (b.k + 0.5) * cell - th / 2, z - a, th);
      else c.fillRect(board.x + (b.k + 0.5) * cell - th / 2, a, th, z - a);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
    }

    // dissolving blocks: swell, glow, burst
    for (const p of this.pops) {
      const u = p.t - p.delay;
      let s = cell;
      let a = 1;
      let rot = 0;
      let white = 0;
      if (u < 0) white = Math.max(0, 1 + u / 0.1) * 0.4;
      else if (u < 0.13) {
        s = cell * (1 + (u / 0.13) * 0.24);
        white = 0.4 + (u / 0.13) * 0.6;
      } else {
        const k = (u - 0.13) / 0.19;
        s = cell * 1.24 * (1 - k);
        a = 1 - k;
        rot = k * 0.7;
        white = 1;
      }
      c.save();
      c.translate(p.x, p.y);
      c.rotate(rot);
      c.globalAlpha = Math.max(0, a);
      c.drawImage(blockSprite(p.color, px), -s / 2, -s / 2, s, s);
      if (white > 0) {
        c.globalAlpha = Math.max(0, a) * white * 0.9;
        roundRect(c, -s * 0.46, -s * 0.46, s * 0.92, s * 0.9, s * 0.24);
        c.fillStyle = '#fff';
        c.fill();
      }
      c.restore();
    }

    this.drawHand();

    for (const d of this.debris) {
      c.save();
      c.translate(d.x, d.y);
      c.rotate(d.rot);
      c.drawImage(blockSprite(d.color, px), -cell / 2, -cell / 2, cell, cell);
      c.restore();
    }
    this.drawPaw();
    this.drawDrag();

    for (const p of this.parts) {
      const u = p.t / p.life;
      const s = p.size * (u < 0.15 ? u / 0.15 : 1 - (u - 0.15) / 0.85);
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      c.globalAlpha = Math.min(1, (1 - u) * 1.8);
      c.drawImage(p.img, -s, -s, s * 2, s * 2);
      c.restore();
    }
    for (const o of this.orbs) {
      const u = clamp((o.t - o.delay) / o.dur, 0, 1);
      if (o.t < o.delay) continue;
      const e = u * u * (3 - 2 * u);
      const { cat } = this.L;
      const x = (1 - e) * (1 - e) * o.x + 2 * (1 - e) * e * o.cx + e * e * cat.x;
      const y = (1 - e) * (1 - e) * o.y + 2 * (1 - e) * e * o.cy + e * e * cat.y;
      const s = o.size * (u < 0.2 ? 0.6 + u * 2 : 1 - (u - 0.2) * (o.fish ? 0.4 : 0.55));
      c.save();
      c.translate(x, y);
      if (o.fish) c.rotate(Math.sin(u * 14) * 0.3);
      c.globalAlpha = 0.95;
      c.drawImage(o.img, -s / 2, -s / 2, s, s);
      c.restore();
    }
    c.globalAlpha = 1;
    this.drawTexts();
  }

  /** when the cat is awake, soft paw prints mark the two rows it would sweep */
  private drawPowerRows() {
    if (!this.logic.catReady || this.phase !== 'play' || this.paw) return;
    const rows = this.logic.swipeRows();
    if (!rows.length) return;
    const { board } = this.L;
    const cell = this.cell;
    const a = 0.2 + Math.sin(this.time * 4) * 0.1;
    const c = this.c;
    c.save();
    c.globalAlpha = a + (this.logic.stuck ? 0.25 : 0);
    roundRect(c, board.x + 1, board.y + rows[0] * cell + 1, board.s - 2, cell * 2 - 2, cell * 0.28);
    c.fillStyle = '#ffb9d6';
    c.fill();
    c.globalAlpha = 0.65;
    c.lineWidth = 2;
    c.setLineDash([7, 7]);
    c.lineDashOffset = -this.time * 22;
    c.strokeStyle = '#ffe3ef';
    c.stroke();
    c.restore();
  }

  /** the shadow of where the piece will land */
  private drawAim() {
    const d = this.drag;
    if (!d || d.tx < 0) return;
    const p = this.logic.hand[d.hand]!;
    const c = this.c;
    const { board } = this.L;
    const cell = this.cell;
    const col = BLOCK_COLORS[p.color];
    if (d.lines) {
      c.globalAlpha = 0.34 + Math.sin(this.time * 10) * 0.1;
      c.fillStyle = col.light;
      for (const r of d.lines.rows) {
        roundRect(c, board.x + 1, board.y + r * cell + 1, board.s - 2, cell - 2, cell * 0.24);
        c.fill();
      }
      for (const k of d.lines.cols) {
        roundRect(c, board.x + k * cell + 1, board.y + 1, cell - 2, board.s - 2, cell * 0.24);
        c.fill();
      }
    }
    for (const [x, y] of SHAPES[p.shape].cells) {
      const gx = board.x + (d.tx + x) * cell;
      const gy = board.y + (d.ty + y) * cell;
      c.globalAlpha = 0.5;
      c.drawImage(blockSprite(p.color, cell * this.dpr), gx, gy, cell, cell);
      c.globalAlpha = 0.95;
      roundRect(c, gx + cell * 0.05, gy + cell * 0.05, cell * 0.9, cell * 0.88, cell * 0.22);
      c.lineWidth = 2;
      c.strokeStyle = '#fff';
      c.stroke();
    }
    c.globalAlpha = 1;
  }

  private piece(p: Piece, x: number, y: number, s: number, sx = 1, sy = 1) {
    const sh = SHAPES[p.shape];
    const c = this.c;
    const img = blockSprite(p.color, this.cell * this.dpr);
    sh.cells.forEach(([cx, cy], k) => {
      const w = s * sx;
      const h = s * sy;
      const bx = x + (cx - sh.w / 2) * w;
      const by = y + (cy - sh.h / 2) * h;
      c.drawImage(img, bx, by, w, h);
      if (k === p.treat) c.drawImage(fishSprite(80), bx + w * 0.07, by + h * 0.03, w * 0.86, h * 0.86);
    });
  }

  private drawHand() {
    if (this.phase === 'done') return;
    const c = this.c;
    this.logic.hand.forEach((p, i) => {
      const h = this.hv[i];
      if (!p || this.drag?.hand === i || h.born < 0) return;
      const e = easeOutBack(clamp(h.born, 0, 1), 2.2);
      const bob = Math.sin(this.time * 1.9 + i * 1.7) * 2.2;
      const s = h.s * Math.max(0.01, e);
      const room = h.fits && this.phase === 'play';
      const shakeX = !h.fits && this.time - h.wobble < 0.4 ? Math.sin((this.time - h.wobble) * 50) * 5 : 0;
      c.save();
      c.globalAlpha = room ? 0.28 : 0.12;
      const sh = SHAPES[p.shape];
      c.beginPath();
      c.ellipse(h.x, h.y + (sh.h / 2) * s + 9, (sh.w / 2) * s * 0.95, 6, 0, 0, Math.PI * 2);
      c.fillStyle = '#1a0f44';
      c.fill();
      c.globalAlpha = room ? 1 : 0.42;
      this.piece(p, h.x + shakeX, h.y + bob, s);
      c.restore();
    });
  }

  private drawDrag() {
    const d = this.drag;
    if (!d) return;
    const p = this.logic.hand[d.hand];
    if (!p) return;
    // a soft shadow is costly to draw, so the piece and its shadow become one picture
    const px = Math.round(this.cell * this.dpr);
    const key = `${p.shape}|${p.color}|${p.treat}|${px}`;
    if (this.held?.key !== key) {
      const sh = SHAPES[p.shape];
      const pad = Math.round(30 * this.dpr);
      const flat = document.createElement('canvas');
      const img = document.createElement('canvas');
      flat.width = img.width = Math.ceil(sh.w * px + pad * 2);
      flat.height = img.height = Math.ceil(sh.h * px + pad * 2);
      const f = flat.getContext('2d')!;
      const block = blockSprite(p.color, this.cell * this.dpr);
      sh.cells.forEach(([cx, cy], k) => {
        f.drawImage(block, pad + cx * px, pad + cy * px, px, px);
        if (k === p.treat) f.drawImage(fishSprite(80), pad + (cx + 0.07) * px, pad + (cy + 0.03) * px, px * 0.86, px * 0.86);
      });
      const g = img.getContext('2d')!;
      g.shadowColor = 'rgba(20,8,60,0.5)';
      g.shadowBlur = 14 * this.dpr;
      g.shadowOffsetY = 12 * this.dpr;
      g.drawImage(flat, 0, 0);
      this.held = { key, img, pad };
    }
    const { img } = this.held;
    const k = (d.s * 1.03) / px;
    this.c.drawImage(img, d.x - (img.width * k) / 2, d.y - (img.height * k) / 2, img.width * k, img.height * k);
  }

  private drawPaw() {
    const w = this.paw;
    if (!w) return;
    const { board } = this.L;
    const h = this.cell * 2.5;
    const img = pawSprite(Math.round(h * this.dpr));
    const x = this.pawX(w.t);
    const cy = board.y + (w.rows[0] + 1) * this.cell;
    const ww = (img.width / img.height) * h;
    const c = this.c;
    // swoosh lines behind the paw
    if (w.t > 0.3 && w.t < 0.9) {
      c.globalAlpha = 0.35;
      c.strokeStyle = '#fff';
      c.lineCap = 'round';
      for (let k = 0; k < 5; k++) {
        c.lineWidth = 3 + (k % 2) * 2;
        c.beginPath();
        const y = cy + (k - 2) * h * 0.2;
        c.moveTo(x + ww * 0.42, y);
        c.lineTo(Math.min(this.W, x + ww * 0.42 + 90 + k * 24), y);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
    c.save();
    c.translate(x, cy);
    c.rotate(Math.sin(w.t * 5) * 0.05);
    c.drawImage(img, 0, -h / 2, ww, h);
    c.restore();
  }

  private zzz() {
    const { board } = this.L;
    this.text('z', board.x + Math.random() * board.s, board.y + Math.random() * board.s, 18 + Math.random() * 16, '#e9e2ff', '#5a4d94', 1.4);
  }

  private drawTexts() {
    const c = this.c;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    for (const t of this.texts) {
      const u = (t.t - t.delay) / t.dur;
      if (u < 0) continue;
      const pop = u < 0.16 ? easeOutBack(u / 0.16, 2.4) : 1;
      const a = u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1;
      c.save();
      c.translate(clamp(t.x, 50, this.W - 50), t.y - easeOutCubic(u) * 34);
      c.scale(pop, pop);
      c.globalAlpha = a;
      c.font = `800 ${t.size}px 'Baloo 2', sans-serif`;
      c.lineWidth = t.size * 0.24;
      c.strokeStyle = t.edge;
      c.strokeText(t.text, 0, t.size * 0.05);
      c.fillStyle = t.fill;
      c.fillText(t.text, 0, 0);
      c.restore();
    }
    c.globalAlpha = 1;
  }

  /* ---------------- dev helpers ---------------- */

  devInfo() {
    const { board, hand } = this.L;
    return { board, hand, cell: this.cell, pieces: this.logic.hand, cells: this.logic.cells, meter: this.logic.meter, need: this.logic.meterNeed, over: this.logic.over, phase: this.phase };
  }
  devPlace(hand: number, x: number, y: number) {
    const h = this.handHome(hand);
    this.commit(hand, x, y, h.x, h.y, h.s);
  }
  devSet(p: Partial<Pick<Blocks, 'cells' | 'score' | 'meter' | 'streak' | 'hand'>>) {
    Object.assign(this.logic, p);
    this.afterMove();
  }
}
