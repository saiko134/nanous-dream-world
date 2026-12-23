/**
 * Jewel Dreams — the playing engine. One full-screen Canvas2D stage draws the
 * picture board (pinch-zoom, pan), the jewels lying in the storage bar and
 * every jewel on its way, plus sparkles and particles. The board frame, the
 * storage bar's frame and the HUD are DOM; their boxes are measured here.
 *
 * Tap a patch of jewels: the whole patch lifts off. Then tap an open spot of
 * that colour and the patch pours in, one jewel after another — or tap the
 * storage bar to lay it down for later. Dragging does both in one go. The
 * player always decides; nothing moves by itself. Rules live in sort.ts.
 */
import { capOf, cloneSort, homeCount, isLoose, isSolved, maxCap, nextMove, openFor, patchAt, place, store, trayCount, type BotMove, type Hand, type Hop, type SortBoard, type SortState } from './sort';
import type { JDLevel } from './levels';
import { gemSprite, plateColour, spriteMargin, wellSprite } from './gemArt';
import { sfx, haptic } from '../../core/feedback';
import { Pace, power } from '../../core/power';

export type CatCue = 'happy' | 'surprised' | 'victory' | 'nod' | 'purr' | 'pawReach';

export interface JDCombo {
  id: number;
  text: string;
  x: number;
  y: number;
  big: boolean;
}

export type TutStep = 'pick' | 'store' | 'placeable' | 'place';

export interface JDSnapshot {
  home: number;
  total: number;
  moves: number;
  stored: number;
  cap: number;
  /** the storage has been completely full */
  wasFull: boolean;
  hand: { from: 'board' | 'tray'; n: number } | null;
  canUndo: boolean;
  phase: 'play' | 'celebrate';
  combo: JDCombo | null;
  toast: { id: number; text: string } | null;
  tut: TutStep | null;
  /** how many moves the paw still points out (a bought hint) */
  help: number;
}

/** so many moves are shown for one hint */
export const HINT_MOVES = 3;

export interface JDResume {
  v: 3;
  at: number[];
  tray: number[];
  unlocked: number;
  moves: number;
  wasFull: boolean;
  elapsedMs: number;
  /** hints bought so far, and how many moves the last one still shows */
  hints?: number;
  help?: number;
}

export interface JDEvents {
  onSave(r: JDResume): void;
  onComplete(r: { timeMs: number; moves: number; wasFull: boolean; hints: number }): void;
  onCat?(a: CatCue): void;
  onGems?(n: number): void;
}

/** Slots per row of the storage bar: at most three rows, never fewer than ten in a row. */
export function trayGrid(slots: number) {
  const cols = Math.max(10, Math.ceil(slots / 3));
  return { cols, rows: Math.ceil(slots / cols) };
}

interface Flight {
  c: number;
  from: { x: number; y: number } | null;
  /** starts on this cell instead of a fixed point */
  fromCell: number;
  to: number;
  t0: number;
  dur: number;
  arc: number;
  home: boolean;
  /** position in its pour, for the rising notes */
  k: number;
  n: number;
  started: boolean;
}

/** A jewel lying in (or flying to) the storage bar. */
interface Stored {
  c: number;
  x: number;
  y: number;
  s: number;
  sx: number;
  sy: number;
  ss: number;
  t0: number;
  dur: number;
  /** still leaves from this cell once t0 has come */
  fromCell: number;
  landed: boolean;
  bump: number;
  lift: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  kind: 'dot' | 'star';
  grav: number;
}

interface Ring {
  x: number;
  y: number;
  r0: number;
  r1: number;
  t0: number;
  dur: number;
  color: string;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const POUR_WORDS: [number, string][] = [
  [40, 'Spectacular!'],
  [30, 'Magical!'],
  [22, 'Dazzling!'],
  [15, 'Brilliant!'],
  [9, 'Lovely!'],
];
const easeOut = (u: number) => 1 - Math.pow(1 - u, 3);
const easeInOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const LOOSE = 0.88;

export class JewelGame {
  private b: SortBoard;
  private pal: string[];
  private plates: string[];
  private state: SortState;
  private history: { before: SortState; hops: Hop[] }[] = [];
  private hand: Hand | null = null;
  private elapsed = 0;
  private paused = false;
  private peeking = false;
  private peekAmt = 0;
  private phase: JDSnapshot['phase'] = 'play';
  private completed = false;

  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private layer: HTMLCanvasElement;
  private lctx: CanvasRenderingContext2D;
  /** the whole layer, or only these cells, must be painted again */
  private layerDirty = true;
  private dirtyCells = new Set<number>();
  private dpr = 1;
  private sw = 1;
  private sh = 1;
  private br: Rect = { x: 0, y: 0, w: 1, h: 1 };
  private trayRect: Rect = { x: 0, y: 0, w: 0, h: 0 };
  private well: Rect = { x: 0, y: 0, w: 1, h: 1 };
  private grid: { cols: number; rows: number };
  private fit = 10;
  private zoom = 1;
  private maxZoom = 4;
  private panX = 0;
  private panY = 0;
  private panAnim: { x0: number; y0: number; x1: number; y1: number; z0: number; z1: number; t0: number } | null = null;
  private measureUntil = 0;

  /** what the board shows (lags the rules while jewels fly) */
  private vis: Int16Array;
  private lockT: Float64Array;
  private wob: Float32Array;
  /** 0..1 how far each jewel of the picked-up patch floats above the board */
  private lift: Float32Array;
  private live = new Set<number>();
  private inHand = new Set<number>();
  private trayJewels: Stored[] = [];
  private slotT: Float64Array;
  private flights: Flight[] = [];
  private parts: Particle[] = [];
  private rings: Ring[] = [];
  private drag: { x: number; y: number; jewels: { p: number; x: number; y: number }[]; spot: number; tray: boolean } | null = null;
  private ask = { c: -1, t0: -1e9 };
  private trayShake = -1e9;
  private undoUntil = 0;
  private pourStreak = 0;
  private tutorial = false;
  private tutStep: TutStep | null = null;
  private tutAt: { cell: number } | { tray: number } | null = null;
  /** a bought hint: so many moves to go, and the one to make now */
  private help = 0;
  private helpMove: BotMove | null = null;
  private hints = 0;
  private finaleT0 = 0;
  private finaleAt = 0;
  private solvedPending = false;

  private snap: JDSnapshot;
  private subs = new Set<() => void>();
  private ids = 0;
  private raf = 0;
  private pace = new Pace();
  private last = 0;
  private dirty = true;
  private saveTimer = 0;
  private ro: ResizeObserver;
  private cleanup: (() => void)[] = [];
  private toastsShown = new Set<string>();

  constructor(
    private host: HTMLElement,
    private level: JDLevel,
    private symbols: boolean,
    resume: JDResume | null,
    private events: JDEvents,
    private els: { board: HTMLElement; tray: HTMLElement; well: HTMLElement },
    opts: { tutorial?: boolean } = {},
  ) {
    this.b = level.board;
    this.pal = level.picture.palette;
    this.plates = this.pal.map(plateColour);
    this.grid = trayGrid(maxCap(level.storage));
    const n = this.b.w * this.b.h;
    this.state = cloneSort(level.start);
    if (resume && this.validResume(resume)) {
      this.state = { at: Int16Array.from(resume.at), tray: resume.tray.slice(), unlocked: resume.unlocked, moves: resume.moves, wasFull: resume.wasFull };
      this.elapsed = resume.elapsedMs;
      this.hints = resume.hints ?? 0;
      this.help = Math.min(HINT_MOVES, resume.help ?? 0);
    }
    this.vis = this.state.at.slice();
    this.lockT = new Float64Array(n).fill(-1e9);
    this.wob = new Float32Array(n);
    this.lift = new Float32Array(n);
    this.slotT = new Float64Array(maxCap(level.storage)).fill(-1e9);
    this.trayJewels = this.state.tray.map((c) => this.newStored(c));
    this.tutorial = !!opts.tutorial;

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'jd-stage-canvas';
    host.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d')!;
    this.layer = document.createElement('canvas');
    this.lctx = this.layer.getContext('2d')!;
    this.updateTutorial();
    this.snap = this.makeSnap({});
    this.ro = new ResizeObserver(() => {
      this.measureUntil = performance.now() + 700;
      this.resize();
    });
    this.ro.observe(host);
    this.ro.observe(els.board);
    this.ro.observe(els.tray);
    this.resize();
    this.trayJewels.forEach((t, k) => {
      const at = this.slotXY(k);
      t.x = at.x;
      t.y = at.y;
      t.s = at.s;
    });
    this.bindInput();
    this.raf = requestAnimationFrame(this.frame);
    if (isSolved(this.b, this.state)) {
      this.completed = true;
      setTimeout(() => this.startFinale(), 300);
    } else if (this.fit < 13) {
      const t = setTimeout(() => this.tip('pinch', 'Big one! Pinch to zoom'), 1600);
      this.cleanup.push(() => clearTimeout(t));
    }
  }

  private newStored(c: number): Stored {
    return { c, x: 0, y: 0, s: 20, sx: 0, sy: 0, ss: 20, t0: -1e9, dur: 1, fromCell: -1, landed: true, bump: -1e9, lift: 0 };
  }

  private validResume(r: JDResume) {
    if (!r || r.v !== 3 || !Array.isArray(r.at) || !Array.isArray(r.tray)) return false;
    if (r.at.length !== this.b.w * this.b.h || r.tray.length > maxCap(this.level.storage)) return false;
    const count = this.b.total.slice();
    for (const p of this.b.cells) if (r.at[p] >= 0) count[r.at[p]]--;
    for (const c of r.tray) count[c]--;
    return count.every((v) => v === 0);
  }

  /* ---------------- external API ---------------- */

  subscribe = (f: () => void) => {
    this.subs.add(f);
    return () => this.subs.delete(f);
  };
  getSnapshot = () => this.snap;

  get elapsedMs() {
    return this.elapsed;
  }

  setPaused(p: boolean) {
    this.paused = p;
    if (p) this.drag = null;
    this.dirty = true;
  }

  setSymbols(on: boolean) {
    this.symbols = on;
    this.layerDirty = true;
    this.dirty = true;
  }

  /** Hold the goal button: the finished picture shines through. */
  setPeek(on: boolean) {
    this.peeking = on;
    this.dirty = true;
  }

  resetView() {
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.layerDirty = true;
    this.dirty = true;
  }

  undo() {
    if (this.phase !== 'play' || this.paused || this.solvedPending || !this.history.length) {
      sfx('tick', { pitch: 0.7 });
      return;
    }
    this.settleNow();
    const { before, hops } = this.history.pop()!;
    this.drop();
    const now = performance.now();
    this.state = before;
    this.undoUntil = now + 340;
    sfx('undo');
    haptic('light');
    const back = hops.filter((h) => h.to >= 0 && h.from >= 0);
    back.forEach((h, i) => this.fly({ c: h.c, fromCell: h.to, from: null, to: h.from, t0: now + i * 4, dur: 240, arc: 0.12, home: false, k: i, n: back.length }));
    // jewels that came out of storage go back in, and the other way round
    const homeAgain = hops.filter((h) => h.from < 0);
    const toBoard = hops.filter((h) => h.to < 0);
    const leaving = this.syncTray(
      homeAgain.map((h) => h.to),
      now,
      240,
      4,
    );
    toBoard.forEach((h, i) => {
      const from = leaving[i];
      this.fly({ c: h.c, fromCell: -1, from: from ? { x: from.x, y: from.y } : { x: this.well.x, y: this.well.y }, to: h.from, t0: now + i * 4, dur: 240, arc: -0.12, home: false, k: i, n: toBoard.length });
    });
    this.pourStreak = 0;
    this.afterMove();
  }

  /** The paw points out the next moves. A text means: not now, because … */
  hint(): string | null {
    if (this.phase !== 'play' || this.solvedPending) return 'Every jewel is home already!';
    if (this.help) return null;
    if (!nextMove(this.b, this.level.storage, this.state)) return 'Take a step back first, then ask me again.';
    this.help = HINT_MOVES;
    this.hints++;
    if (this.hand) this.drop();
    this.updateTutorial();
    sfx('hint');
    haptic('success');
    this.events.onCat?.('pawReach');
    if (this.zoom > 1.02) this.resetView();
    this.dirty = true;
    this.save();
    this.emit({});
    return null;
  }

  /** dev helper: let the thoughtful bot play the rest quickly */
  devSolve(stepMs = 120) {
    const tick = () => {
      if (this.phase !== 'play' || isSolved(this.b, this.state)) return;
      const m = nextMove(this.b, this.level.storage, this.state);
      if (!m) return;
      this.pick(m.hand);
      setTimeout(() => {
        if (m.kind === 'place') this.pour(m.spot);
        else this.putAway();
        setTimeout(tick, stepMs);
      }, stepMs * 0.6);
    };
    tick();
  }

  /** dev helper: state for tests and probes */
  devInfo() {
    const m = nextMove(this.b, this.level.storage, this.state);
    const r = this.host.getBoundingClientRect();
    const at = (p: number) => {
      const c = this.cellXY(p);
      return [c.x + r.left, c.y + r.top];
    };
    return {
      moves: this.state.moves,
      tray: this.state.tray.slice(),
      home: homeCount(this.b, this.state),
      solved: isSolved(this.b, this.state),
      busy: this.flights.length > 0,
      phase: this.phase,
      zoom: this.zoom,
      cell: this.cs,
      hand: this.hand,
      next: m && { kind: m.kind, from: m.hand.from, c: m.hand.c, pick: m.hand.from === 'board' ? at(m.hand.cells[0]) : null, spot: m.kind === 'place' ? at(m.spot) : null },
      tray0: [this.well.x + this.well.w / 2 + r.left, this.well.y + this.well.h / 2 + r.top],
    };
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    clearTimeout(this.saveTimer);
    this.ro.disconnect();
    this.cleanup.forEach((f) => f());
    this.canvas.remove();
    this.subs.clear();
  }

  /* ---------------- moves ---------------- */

  /** Lift a patch (or a stored colour) into the hand. */
  private pick(hand: Hand, quiet = false) {
    this.hand = hand;
    this.inHand = new Set(hand.from === 'board' ? hand.cells : []);
    for (const p of this.inHand) {
      this.live.add(p);
      this.dirtyCells.add(p);
    }
    if (!quiet) {
      const n = hand.from === 'board' ? hand.cells.length : trayCount(this.state, hand.c);
      sfx('gemSelect', { pitch: 1.18 - Math.min(0.35, n * 0.008) });
      haptic(n > 12 ? 'medium' : 'light');
    }
    this.updateTutorial();
    this.emit({});
    this.dirty = true;
  }

  private drop() {
    if (!this.hand) return;
    this.hand = null;
    this.inHand.clear();
    this.updateTutorial();
    this.dirty = true;
  }

  /** Jewels that hang under the finger and have no new place fly back to where they lay. */
  private layBack(now: number) {
    if (!this.drag || this.hand?.from !== 'board') return;
    const c = this.hand.c;
    const left = this.drag.jewels.filter((j) => this.inHand.has(j.p));
    left.forEach((j, i) => {
      this.vis[j.p] = -1;
      this.lift[j.p] = 0;
      this.dirtyCells.add(j.p);
      this.fly({ c, from: { x: j.x, y: j.y }, fromCell: -1, to: j.p, t0: now + Math.min(90, i * 4), dur: 210, arc: 0.08, home: false, k: i, n: left.length });
    });
  }

  private putDown() {
    this.drop();
    sfx('tap', { pitch: 0.75, gain: 0.5 });
    this.emit({});
  }

  /** Where the jewels of the hand are drawn right now (on their cells, or following the finger). */
  private handPos(p: number) {
    const d = this.drag?.jewels.find((j) => j.p === p);
    return d ? { x: d.x, y: d.y } : null;
  }

  private pour(spot: number) {
    if (!this.hand || this.phase !== 'play') return;
    const hand = this.hand;
    const before = this.state;
    const r = place(this.b, this.level.storage, before, hand, spot);
    if (!r) return;
    this.followed('place', hand);
    const now = performance.now();
    this.history.push({ before, hops: r.hops });
    if (this.history.length > 60) this.history.shift();
    const n = r.hops.length;
    const gap = Math.max(13, Math.min(34, 640 / n));
    this.state = r.state;
    const leaving = hand.from === 'tray' ? this.syncTray([], now, 260, 0) : [];
    r.hops.forEach((h, i) => {
      const from = h.from >= 0 ? this.handPos(h.from) : leaving[i] ? { x: leaving[i].x, y: leaving[i].y } : { x: this.well.x + this.well.w / 2, y: this.well.y };
      if (h.from >= 0) {
        this.inHand.delete(h.from);
        if (from) {
          // the swarm under the finger has already left its cells
          this.vis[h.from] = -1;
          this.lift[h.from] = 0;
        }
        this.dirtyCells.add(h.from);
      }
      const a = from ?? this.cellXY(h.from);
      const b = this.cellXY(h.to);
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      this.fly({ c: h.c, from: from ? { ...a } : null, fromCell: from ? -1 : h.from, to: h.to, t0: now + i * gap, dur: 270 + Math.min(210, d * 0.55), arc: i % 2 ? 0.16 : 0.1, home: true, k: i, n });
    });
    this.pourStreak++;
    sfx('whoosh', { pitch: 1.25, gain: 0.35 });
    haptic('light');
    // one move, one hand: whatever did not fit lies down again, nothing stays picked up
    this.layBack(now);
    this.drop();

    const word = POUR_WORDS.find(([k]) => n >= k);
    if (word) {
      const at = this.cellXY(spot);
      setTimeout(
        () => {
          if (this.phase !== 'play') return;
          this.emit({ combo: { id: ++this.ids, text: `${word[1]} +${n}`, x: Math.max(110, Math.min(this.sw - 110, at.x)), y: at.y, big: n >= 22 } });
          if (n >= 15) this.events.onCat?.('happy');
        },
        Math.min(700, n * gap * 0.7),
      );
    }
    if (r.finished >= 0 && !isSolved(this.b, this.state)) setTimeout(() => this.colourWave(spot, r.finished, r.bonus), n * gap + 420);
    this.afterMove();
  }

  /** Lay the hand down in the storage bar. */
  private putAway() {
    if (!this.hand || this.hand.from !== 'board' || this.phase !== 'play') return;
    const hand = this.hand;
    const before = this.state;
    const r = store(this.b, this.level.storage, before, hand);
    if (!r) {
      this.trayShake = performance.now();
      sfx('error');
      haptic('medium');
      this.events.onCat?.('surprised');
      this.toast('No room! Place something first — an open spot is waiting');
      return;
    }
    this.followed('store', hand);
    const now = performance.now();
    this.history.push({ before, hops: r.hops });
    if (this.history.length > 60) this.history.shift();
    this.state = r.state;
    const n = r.hops.length;
    const gap = Math.max(9, Math.min(26, 420 / n));
    const starts = r.hops.map((h) => {
      const at = this.handPos(h.from);
      this.inHand.delete(h.from);
      if (at) {
        this.vis[h.from] = -1;
        this.lift[h.from] = 0;
      }
      this.dirtyCells.add(h.from);
      return at ? { ...at, cell: h.from } : h.from;
    });
    this.syncTray(starts, now, 330, gap);
    sfx('whoosh', { pitch: 0.9, gain: 0.35 });
    haptic('light');
    this.pourStreak = 0;
    this.layBack(now);
    this.drop();
    const cap = capOf(this.level.storage, this.state);
    if (this.state.tray.length >= cap) {
      setTimeout(
        () => {
          this.trayShake = performance.now();
          sfx('error');
        },
        n * gap + 300,
      );
      this.events.onCat?.('surprised');
      if (!before.wasFull) this.toast('Storage is full — place some jewels to make room');
    } else this.events.onCat?.('nod');
    this.afterMove();
  }

  /** Bookkeeping after any move: save, tutorial, completion. */
  private afterMove() {
    this.updateTutorial();
    this.dirty = true;
    if (isSolved(this.b, this.state) && !this.completed) {
      this.completed = true;
      this.solvedPending = true;
    }
    this.save();
    this.emit({});
  }

  private toast(text: string) {
    this.emit({ toast: { id: ++this.ids, text } });
  }

  private tip(key: string, text: string) {
    if (this.toastsShown.has(key)) return;
    this.toastsShown.add(key);
    this.toast(text);
  }

  /** The first level explains the four little steps by pointing at them. */
  private updateTutorial() {
    this.tutStep = null;
    this.tutAt = null;
    this.helpMove = null;
    if (this.help && this.phase === 'play') return this.pointHelp();
    if (!this.tutorial || this.phase !== 'play' || this.state.moves >= 4) return;
    if (this.hand) {
      const open = openFor(this.b, this.state, this.hand.c);
      if (open.length) {
        this.tutStep = 'place';
        this.tutAt = { cell: open[Math.floor(open.length / 2)] };
      } else if (this.hand.from === 'board') {
        this.tutStep = 'store';
        this.tutAt = { tray: -1 };
      }
      return;
    }
    const m = nextMove(this.b, this.level.storage, this.state);
    if (!m) return;
    this.tutStep = m.kind === 'place' ? 'placeable' : 'pick';
    this.tutAt = m.hand.from === 'board' ? { cell: m.hand.cells[Math.floor(m.hand.cells.length / 2)] } : { tray: m.hand.c };
  }

  /** the paw of a bought hint: first at the patch, then at where it goes */
  private pointHelp() {
    const m = isSolved(this.b, this.state) ? null : nextMove(this.b, this.level.storage, this.state);
    this.helpMove = m;
    if (!m) return;
    const { hand } = this;
    const mine = hand && hand.c === m.hand.c && hand.from === m.hand.from && (m.hand.from === 'tray' || (hand.from === 'board' && hand.cells.includes(m.hand.cells[0])));
    if (mine) this.tutAt = m.kind === 'place' ? { cell: m.spot } : { tray: -1 };
    else if (m.hand.from === 'tray') this.tutAt = { tray: m.hand.c };
    else {
      // a cell somewhere in the middle of the patch
      const { cells } = m.hand;
      const W = this.b.w;
      const cx = cells.reduce((n, p) => n + (p % W), 0) / cells.length;
      const cy = cells.reduce((n, p) => n + Math.floor(p / W), 0) / cells.length;
      const far = (p: number) => Math.hypot((p % W) - cx, Math.floor(p / W) - cy);
      this.tutAt = { cell: cells.reduce((a, p) => (far(p) < far(a) ? p : a)) };
    }
  }
  /** a move that was pointed out has been made */
  private followed(kind: BotMove['kind'], hand: Hand) {
    const m = this.helpMove;
    if (this.help && m && m.kind === kind && m.hand.c === hand.c) this.help--;
  }

  /* ---------------- storage bar ---------------- */

  /**
   * Make the drawn storage follow the rules. New jewels come from `starts`
   * (board cells, or points under the finger) in order; returned are the ones
   * that left.
   */
  private syncTray(starts: (number | { x: number; y: number; cell: number })[], now: number, dur: number, gap: number): Stored[] {
    const pool = new Map<number, Stored[]>();
    for (const t of this.trayJewels) {
      const l = pool.get(t.c);
      if (l) l.push(t);
      else pool.set(t.c, [t]);
    }
    let k = 0;
    this.trayJewels = this.state.tray.map((c) => {
      const old = pool.get(c)?.shift();
      if (old) return old;
      const t = this.newStored(c);
      const s = starts[k];
      if (typeof s === 'number') t.fromCell = s;
      else if (s) {
        t.sx = s.x;
        t.sy = s.y;
      }
      t.ss = this.cs * LOOSE;
      t.t0 = now + k * gap;
      t.dur = dur + Math.random() * 40;
      t.landed = false;
      k++;
      return t;
    });
    return [...pool.values()].flat();
  }

  private slotXY(k: number) {
    const s = this.well.w / this.grid.cols;
    const x = this.well.x + ((k % this.grid.cols) + 0.5) * s;
    const y = this.well.y + (Math.floor(k / this.grid.cols) + 0.5) * s;
    return { x, y, s: s * 0.92 };
  }

  /* ---------------- flights & landings ---------------- */

  private fly(f: Omit<Flight, 'started'>) {
    this.flights.push({ ...f, started: false });
    this.dirty = true;
  }

  /** Finish everything that is in the air at once. */
  private settleNow() {
    this.flights = [];
    for (const p of this.b.cells)
      if (this.vis[p] !== this.state.at[p]) {
        this.vis[p] = this.state.at[p];
        this.dirtyCells.add(p);
      }
    for (const t of this.trayJewels) {
      t.fromCell = -1;
      t.landed = true;
      t.t0 = -1e9;
    }
    this.layerDirty = true;
  }

  private landHome(f: Flight, now: number) {
    const p = f.to;
    this.lockT[p] = now;
    this.live.add(p);
    const c = this.cellXY(p);
    const T = this.cs;
    // a pour climbs the scale: short pours end where long ones pass through
    const step = f.n <= 14 ? f.k : Math.floor((f.k / (f.n - 1)) * 14);
    sfx('gemLand', { pitch: step, gain: f.n > 20 ? 0.62 : 0.85, minGap: 0.012, pan: Math.max(-0.6, Math.min(0.6, (c.x / this.sw) * 1.4 - 0.7)) });
    if (f.k % 4 === 0) haptic('soft');
    if (f.k % 3 === 0 || f.n < 8) this.rings.push({ x: c.x, y: c.y, r0: T * 0.3, r1: T * 1.15, t0: now, dur: 420, color: '255,240,190' });
    this.burst(c.x, c.y, this.pal[f.c], f.n > 24 ? 3 : 6);
    this.events.onGems?.(1);
    if (f.k === f.n - 1) {
      sfx('sparkle', { pitch: 1 + Math.min(0.6, this.pourStreak * 0.05), gain: 0.5 });
      haptic('medium');
    }
  }

  private colourWave(from: number, col: number, bonus: boolean) {
    if (this.phase !== 'play') return;
    const now = performance.now();
    const o = this.cellXY(from);
    for (const q of this.b.cells) {
      if (this.b.want[q] !== col || this.vis[q] !== col) continue;
      const c = this.cellXY(q);
      const d = Math.hypot(c.x - o.x, c.y - o.y) / Math.max(1, this.cs);
      this.lockT[q] = Math.max(this.lockT[q], now + Math.min(900, d * 30));
      this.live.add(q);
    }
    this.rings.push({ x: o.x, y: o.y, r0: this.cs * 0.4, r1: Math.max(90, this.cs * 5), t0: now, dur: 700, color: '255,246,214' });
    sfx('colorDone', { pitch: 1.1, gain: 0.8 });
    haptic('success');
    this.events.onCat?.('happy');
    this.emit({ combo: { id: ++this.ids, text: 'Colour complete!', x: this.sw / 2, y: Math.max(this.br.y + 60, o.y), big: true } });
    if (bonus) {
      const cap = capOf(this.level.storage, this.state);
      const n = this.level.storage.bonus;
      for (let i = 0; i < n; i++) this.slotT[cap - n + i] = now + 520 + i * 90;
      setTimeout(() => {
        sfx('slotUnlock');
        for (let i = 0; i < n; i++) {
          const s = this.slotXY(cap - n + i);
          this.burst(s.x, s.y, '#ffe28a', 7);
        }
        this.toast(`+${n} storage slots unlocked!`);
      }, 560);
    }
  }

  private burst(x: number, y: number, color: string, n: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 50 + Math.random() * 130;
      this.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50, life: 0, max: 0.45 + Math.random() * 0.4, size: 1.6 + Math.random() * 2.6, color: i % 3 === 0 ? '#fff8dc' : color, kind: i % 2 ? 'star' : 'dot', grav: 240 });
    }
  }

  private startFinale() {
    if (this.phase === 'celebrate') return;
    this.phase = 'celebrate';
    this.drop();
    this.tutStep = null;
    this.tutAt = null;
    this.resetView();
    this.finaleT0 = performance.now();
    this.finaleAt = this.finaleT0 + 2800;
    sfx('levelComplete');
    haptic('success');
    this.events.onCat?.('victory');
    for (let k = 0; k < 5; k++)
      setTimeout(
        () => {
          for (let i = 0; i < 18; i++) {
            const x = this.br.x + Math.random() * this.br.w;
            const y = this.br.y + Math.random() * this.br.h * 0.8;
            this.parts.push({ x, y, vx: (Math.random() - 0.5) * 160, vy: -80 - Math.random() * 120, life: 0, max: 0.9 + Math.random() * 0.6, size: 2.5 + Math.random() * 3.5, color: Math.random() < 0.35 ? '#fff6cf' : this.pal[Math.floor(Math.random() * this.pal.length)], kind: Math.random() < 0.5 ? 'star' : 'dot', grav: 180 });
          }
          sfx('sparkle', { pitch: 1 + k * 0.14 });
        },
        250 + k * 330,
      );
    this.emit({ combo: null, toast: null });
  }

  /* ---------------- snapshot & save ---------------- */

  private makeSnap(extra: Partial<JDSnapshot>): JDSnapshot {
    const h = this.hand;
    return {
      home: homeCount(this.b, this.state),
      total: this.b.cells.length,
      moves: this.state.moves,
      stored: this.state.tray.length,
      cap: capOf(this.level.storage, this.state),
      wasFull: this.state.wasFull,
      hand: h ? { from: h.from, n: h.from === 'board' ? h.cells.length : trayCount(this.state, h.c) } : null,
      canUndo: this.history.length > 0 && this.phase === 'play',
      phase: this.phase,
      combo: this.snap?.combo ?? null,
      toast: this.snap?.toast ?? null,
      tut: this.tutStep,
      help: this.help,
      ...extra,
    };
  }

  private emit(extra: Partial<JDSnapshot>) {
    this.snap = this.makeSnap(extra);
    this.subs.forEach((f) => f());
  }

  private save() {
    clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => {
      const s = this.state;
      if (!this.completed) this.events.onSave({ v: 3, at: Array.from(s.at), tray: s.tray.slice(), unlocked: s.unlocked, moves: s.moves, wasFull: s.wasFull, elapsedMs: Math.round(this.elapsed), hints: this.hints, help: this.help });
    }, 250);
  }

  /* ---------------- geometry ---------------- */

  private resize() {
    const r = this.host.getBoundingClientRect();
    this.dpr = Math.min(power.eco ? 1.5 : 2, window.devicePixelRatio || 1);
    this.sw = Math.max(1, r.width);
    this.sh = Math.max(1, r.height);
    this.canvas.width = Math.round(this.sw * this.dpr);
    this.canvas.height = Math.round(this.sh * this.dpr);
    this.canvas.style.width = `${this.sw}px`;
    this.canvas.style.height = `${this.sh}px`;
    this.measure();
    this.layerDirty = true;
    this.dirty = true;
    this.draw(performance.now(), 0);
  }

  private measure() {
    const hr = this.host.getBoundingClientRect();
    const box = (el: HTMLElement): Rect => {
      const r = el.getBoundingClientRect();
      return { x: r.left - hr.left, y: r.top - hr.top, w: Math.max(1, r.width), h: Math.max(1, r.height) };
    };
    const nb = box(this.els.board);
    const changed = nb.x !== this.br.x || nb.y !== this.br.y || nb.w !== this.br.w || nb.h !== this.br.h;
    this.br = nb;
    this.trayRect = box(this.els.tray);
    this.well = box(this.els.well);
    const pad = 6;
    this.fit = Math.max(2, Math.min((this.br.w - pad * 2) / this.b.w, (this.br.h - pad * 2) / this.b.h, 44));
    this.maxZoom = Math.max(2.5, Math.min(8, 48 / this.fit));
    const lw = Math.round(this.br.w * this.dpr);
    const lh = Math.round(this.br.h * this.dpr);
    if (this.layer.width !== lw || this.layer.height !== lh) {
      this.layer.width = lw;
      this.layer.height = lh;
      this.layerDirty = true;
    }
    if (changed) {
      this.clampPan();
      this.layerDirty = true;
    }
    this.dirty = true;
  }

  private get cs() {
    return this.fit * this.zoom;
  }
  private get ox() {
    return this.br.x + (this.br.w - this.cs * this.b.w) / 2 + this.panX;
  }
  private get oy() {
    return this.br.y + (this.br.h - this.cs * this.b.h) / 2 + this.panY;
  }

  private cellXY(p: number) {
    const T = this.cs;
    return { x: this.ox + ((p % this.b.w) + 0.5) * T, y: this.oy + (Math.floor(p / this.b.w) + 0.5) * T };
  }

  private inBoard(x: number, y: number) {
    const r = this.br;
    return x >= r.x && y >= r.y && x <= r.x + r.w && y <= r.y + r.h;
  }

  private inTray(x: number, y: number) {
    const t = this.trayRect;
    return x >= t.x - 4 && x <= t.x + t.w + 4 && y >= t.y - 8 && y <= t.y + t.h + 6;
  }

  private cellAt(x: number, y: number) {
    if (!this.inBoard(x, y)) return -1;
    const gx = Math.floor((x - this.ox) / this.cs);
    const gy = Math.floor((y - this.oy) / this.cs);
    if (gx < 0 || gy < 0 || gx >= this.b.w || gy >= this.b.h) return -1;
    const p = gy * this.b.w + gx;
    return this.b.want[p] >= 0 ? p : -1;
  }

  /** The open spot of colour c nearest to (x, y), within `reach` px. */
  private spotNear(x: number, y: number, c: number, reach: number) {
    let best = -1;
    let bd = reach;
    for (const p of this.b.cells) {
      if (this.state.at[p] >= 0 || this.b.want[p] !== c) continue;
      const q = this.cellXY(p);
      const d = Math.max(0, Math.hypot(q.x - x, q.y - y) - this.cs / 2);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    return best;
  }

  private stored(x: number, y: number) {
    let best = -1;
    let bd = Infinity;
    this.trayJewels.forEach((t, k) => {
      const d = Math.hypot(t.x - x, t.y - y);
      if (d < bd) {
        bd = d;
        best = k;
      }
    });
    return bd < 26 ? best : -1;
  }

  private clampPan() {
    const cs = this.cs;
    const mx = Math.max(0, (cs * this.b.w - this.br.w) / 2 + 30);
    const my = Math.max(0, (cs * this.b.h - this.br.h) / 2 + 30);
    this.panX = Math.max(-mx, Math.min(mx, this.panX));
    this.panY = Math.max(-my, Math.min(my, this.panY));
    if (this.zoom <= 1.001) {
      this.panX = 0;
      this.panY = 0;
    }
  }

  private zoomAt(z: number, sx: number, sy: number) {
    const bx = (sx - this.ox) / this.cs;
    const by = (sy - this.oy) / this.cs;
    this.zoom = Math.max(1, Math.min(this.maxZoom, z));
    this.panX += sx - (this.ox + bx * this.cs);
    this.panY += sy - (this.oy + by * this.cs);
    this.clampPan();
    this.layerDirty = true;
    this.dirty = true;
  }

  /** Glide the view so cell p sits in the middle. */
  private focusCell(p: number) {
    const z1 = this.zoom;
    const gx = (p % this.b.w) + 0.5 - this.b.w / 2;
    const gy = Math.floor(p / this.b.w) + 0.5 - this.b.h / 2;
    this.panAnim = { x0: this.panX, y0: this.panY, x1: -gx * this.fit * z1, y1: -gy * this.fit * z1, z0: this.zoom, z1, t0: performance.now() };
    sfx('whoosh', { pitch: 1.4, gain: 0.35 });
  }

  /* ---------------- input ---------------- */

  /** an off-screen open spot's edge marker under (x, y)? */
  private markerAt(x: number, y: number) {
    for (const m of this.markers()) if (Math.hypot(m.x - x, m.y - y) < 24) return m.p;
    return -1;
  }

  private tapBoard(x: number, y: number) {
    const m = this.markerAt(x, y);
    if (m >= 0) return this.focusCell(m);
    const p = this.cellAt(x, y);
    if (this.hand) {
      // tapping on or close to a matching open spot pours the hand in
      const spot = this.spotNear(x, y, this.hand.c, isLoose(this.b, this.state, p) ? Math.max(1, 9 - this.cs / 3) : 16);
      if (spot >= 0) return this.pour(spot);
    }
    if (p < 0) {
      if (this.hand) this.putDown();
      return;
    }
    if (isLoose(this.b, this.state, p)) {
      if (this.inHand.has(p)) return this.putDown();
      this.drop();
      return this.pick({ from: 'board', c: this.state.at[p], cells: patchAt(this.b, this.state, p) });
    }
    this.wob[p] = 1;
    this.live.add(p);
    this.dirtyCells.add(p);
    this.dirty = true;
    if (this.state.at[p] < 0) {
      if (this.hand) {
        sfx('wrong');
        haptic('soft');
        this.tip('wrong', 'That spot wants another colour');
      } else {
        // which jewels belong here? They all give a wink
        this.ask = { c: this.b.want[p], t0: performance.now() };
        sfx('hint', { gain: 0.5 });
      }
      return;
    }
    sfx('tick', { pitch: 1.8, gain: 0.35 });
  }

  private tapTray(x: number, y: number) {
    const k = this.stored(x, y);
    const c = k >= 0 ? this.trayJewels[k].c : -1;
    if (this.hand?.from === 'board') {
      if (this.state.tray.length >= capOf(this.level.storage, this.state) && c >= 0) {
        this.drop();
        return this.pick({ from: 'tray', c });
      }
      return this.putAway();
    }
    if (c < 0) {
      if (this.hand) this.putDown();
      else sfx('tick', { pitch: 0.8, gain: 0.5 });
      return;
    }
    if (this.hand?.c === c) return this.putDown();
    this.drop();
    this.pick({ from: 'tray', c });
    if (!openFor(this.b, this.state, c).length) this.tip('nospot', 'No open spot for this colour yet');
  }

  private startDrag(x: number, y: number) {
    if (!this.hand) return;
    const at: { p: number; x: number; y: number }[] = [];
    if (this.hand.from === 'board') for (const p of this.hand.cells) at.push({ p, ...this.cellXY(p) });
    else this.trayJewels.forEach((t, k) => t.c === this.hand!.c && at.push({ p: -1 - k, x: t.x, y: t.y }));
    at.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    this.drag = { x, y, jewels: at, spot: -1, tray: false };
    this.dirty = true;
  }

  private bindInput() {
    const el = this.host;
    const pts = new Map<number, { x: number; y: number; sx: number; sy: number }>();
    let pinch = { d: 0, z: 1, cx: 0, cy: 0 };
    let moved = false;
    let where: 'board' | 'tray' | null = null;
    let grab: Hand | null = null;
    const local = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const down = (e: PointerEvent) => {
      const l = local(e);
      const zone = this.inBoard(l.x, l.y) ? 'board' : this.inTray(l.x, l.y) ? 'tray' : null;
      if (!zone && pts.size === 0) return;
      el.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: l.x, y: l.y, sx: l.x, sy: l.y });
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch = { d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), z: this.zoom, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
        moved = true;
        grab = null;
        this.drag = null;
        this.panAnim = null;
        this.dirty = true;
        return;
      }
      if (pts.size > 2) return;
      moved = false;
      where = zone;
      grab = null;
      if (this.phase !== 'play' || this.paused || this.solvedPending || performance.now() < this.undoUntil) {
        where = null;
        return;
      }
      if (zone === 'board') {
        const p = this.cellAt(l.x, l.y);
        if (isLoose(this.b, this.state, p)) grab = this.inHand.has(p) ? this.hand : { from: 'board', c: this.state.at[p], cells: patchAt(this.b, this.state, p) };
      } else if (zone === 'tray') {
        const k = this.stored(l.x, l.y);
        if (k >= 0 && this.hand?.from !== 'board') grab = { from: 'tray', c: this.trayJewels[k].c };
      }
    };
    const move = (e: PointerEvent) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const l = local(e);
      const dx = l.x - p.x;
      const dy = l.y - p.y;
      p.x = l.x;
      p.y = l.y;
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const cx = (a.x + b.x) / 2;
        const cy = (a.y + b.y) / 2;
        this.panX += cx - pinch.cx;
        this.panY += cy - pinch.cy;
        pinch.cx = cx;
        pinch.cy = cy;
        this.zoomAt((pinch.z * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.d, cx, cy);
        return;
      }
      if (!where) return;
      if (!moved && Math.hypot(l.x - p.sx, l.y - p.sy) > 9) {
        moved = true;
        if (grab) {
          if (this.hand !== grab) {
            this.drop();
            this.pick(grab);
          }
          this.startDrag(l.x, l.y);
        }
      }
      const d = this.drag;
      if (d && this.hand) {
        d.x = l.x;
        d.y = l.y;
        const spot = this.inBoard(l.x, l.y) ? this.spotNear(l.x, l.y - 14, this.hand.c, Math.max(26, this.cs * 1.4)) : -1;
        if (spot !== d.spot && spot >= 0 && d.spot < 0) {
          sfx('snap');
          haptic('soft');
        }
        const tray = this.hand.from === 'board' && this.inTray(l.x, l.y);
        if (tray && !d.tray) sfx('tick', { pitch: 1.2, gain: 0.4 });
        d.spot = spot;
        d.tray = tray;
        this.dirty = true;
      } else if (moved && where === 'board' && this.zoom > 1.01) {
        this.panX += dx;
        this.panY += dy;
        this.panAnim = null;
        this.clampPan();
        this.layerDirty = true;
        this.dirty = true;
      }
    };
    const up = (e: PointerEvent) => {
      const p = pts.get(e.pointerId);
      pts.delete(e.pointerId);
      if (!p || !where) return;
      const d = this.drag;
      if (d) {
        if (e.type !== 'pointercancel' && this.phase === 'play' && !this.paused) {
          if (d.spot >= 0) this.pour(d.spot);
          else if (d.tray) this.putAway();
          else {
            // let go over nothing: back to where it lay
            this.layBack(performance.now());
            this.putDown();
          }
        }
        this.drag = null;
        this.dirty = true;
        return;
      }
      if (moved || pts.size > 0 || e.type === 'pointercancel' || this.phase !== 'play' || this.paused) return;
      if (where === 'board') this.tapBoard(p.x, p.y);
      else this.tapTray(p.x, p.y);
    };
    const wheel = (e: WheelEvent) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (!this.inBoard(x, y)) return;
      e.preventDefault();
      this.panAnim = null;
      this.zoomAt(this.zoom * Math.exp(-e.deltaY * 0.0015), x, y);
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    this.cleanup.push(() => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel);
    });
  }

  /* ---------------- frame ---------------- */

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    if (!this.pace.due(now)) return;
    const dt = Math.max(0, Math.min(0.05, (now - (this.last || now)) / 1000));
    this.last = now;
    if (!this.paused && this.phase === 'play' && !document.hidden) this.elapsed += dt * 1000;
    if (now < this.measureUntil) this.measure();
    if (this.panAnim) {
      const u = Math.min(1, (now - this.panAnim.t0) / 420);
      const e = easeInOut(u);
      this.zoom = this.panAnim.z0 + (this.panAnim.z1 - this.panAnim.z0) * e;
      this.panX = this.panAnim.x0 + (this.panAnim.x1 - this.panAnim.x0) * e;
      this.panY = this.panAnim.y0 + (this.panAnim.y1 - this.panAnim.y0) * e;
      this.clampPan();
      this.layerDirty = true;
      if (u >= 1) this.panAnim = null;
    }
    let busy = false;

    // departures, then landings
    for (const f of this.flights) {
      if (f.started || now < f.t0) continue;
      f.started = true;
      if (f.fromCell >= 0) {
        const at = this.cellXY(f.fromCell);
        f.from = { x: at.x, y: at.y - this.lift[f.fromCell] * this.cs * 0.16 };
        if (this.vis[f.fromCell] === f.c) this.vis[f.fromCell] = -1;
        this.lift[f.fromCell] = 0;
        this.dirtyCells.add(f.fromCell);
      }
    }
    const landed = this.flights.filter((f) => f.started && now >= f.t0 + f.dur);
    if (landed.length) {
      this.flights = this.flights.filter((f) => !landed.includes(f));
      for (const f of landed) {
        // picked up again before it had landed: nothing to show here any more
        if (!f.home && this.state.at[f.to] !== f.c) continue;
        this.vis[f.to] = f.c;
        this.dirtyCells.add(f.to);
        if (f.home) this.landHome(f, now);
      }
      if (!this.flights.length && this.trayJewels.every((t) => t.fromCell < 0)) this.settleQuietly();
    }

    // jewels on their way into storage, and jewels sliding up to close a gap
    for (let k = 0; k < this.trayJewels.length; k++) {
      const t = this.trayJewels[k];
      const at = this.slotXY(k);
      if (!t.landed) {
        busy = true;
        if (now < t.t0) {
          if (t.fromCell < 0) {
            t.x = t.sx;
            t.y = t.sy;
            t.s = t.ss;
          }
          continue;
        }
        if (t.fromCell >= 0) {
          const c = this.cellXY(t.fromCell);
          t.sx = c.x;
          t.sy = c.y - this.lift[t.fromCell] * this.cs * 0.16;
          if (this.vis[t.fromCell] === t.c) this.vis[t.fromCell] = -1;
          this.lift[t.fromCell] = 0;
          this.dirtyCells.add(t.fromCell);
          t.fromCell = -1;
        }
        const u = Math.min(1, (now - t.t0) / t.dur);
        const e = easeInOut(u);
        t.x = t.sx + (at.x - t.sx) * e + Math.sin(u * Math.PI) * (at.y - t.sy) * 0.08;
        t.y = t.sy + (at.y - t.sy) * e;
        t.s = (t.ss + (at.s - t.ss) * e) * (1 + Math.sin(u * Math.PI) * 0.25);
        if (u >= 1) {
          t.landed = true;
          t.bump = now;
          sfx('gemStore', { pitch: (k % 5) * 1, gain: 0.55, minGap: 0.018 });
        }
      } else {
        const m = Math.min(1, dt * 14);
        if (Math.abs(at.x - t.x) + Math.abs(at.y - t.y) + Math.abs(at.s - t.s) > 0.3) {
          busy = true;
          // jewels that change rows go round quickly instead of straight through
          t.x += (at.x - t.x) * m;
          t.y += (at.y - t.y) * m;
          t.s += (at.s - t.s) * m;
        } else {
          t.x = at.x;
          t.y = at.y;
          t.s = at.s;
        }
      }
      const want = this.hand?.from === 'tray' && this.hand.c === t.c ? 1 : 0;
      if (Math.abs(want - t.lift) > 0.01) {
        t.lift += (want - t.lift) * Math.min(1, dt * 16);
        busy = true;
      } else t.lift = want;
    }

    // the patch in the hand rises, a dropped one sinks back
    for (const p of this.live) {
      const target = this.inHand.has(p) ? 1 : 0;
      if (this.vis[p] >= 0 && Math.abs(target - this.lift[p]) > 0.01) this.lift[p] += (target - this.lift[p]) * Math.min(1, dt * 17);
      else if (this.vis[p] >= 0) this.lift[p] = target;
      if (this.wob[p] > 0) this.wob[p] = Math.max(0, this.wob[p] - dt * 2.6);
      if (!target && this.lift[p] <= 0.01 && this.wob[p] <= 0 && now - this.lockT[p] > 560) {
        this.live.delete(p);
        this.dirtyCells.add(p);
      }
    }

    // the swarm trails the finger in a loose spiral
    if (this.drag) {
      const d = this.drag;
      const size = this.swarmSize();
      d.jewels.forEach((j, i) => {
        const a = i * 2.39996 + now / 1900;
        const r = size * 0.52 * Math.sqrt(i);
        const tx = d.x + Math.cos(a) * r;
        const ty = d.y - 14 + Math.sin(a) * r;
        const m = Math.min(1, dt * (20 - Math.min(11, i * 0.3)));
        j.x += (tx - j.x) * m;
        j.y += (ty - j.y) * m;
      });
    }

    const pk = this.peeking ? 1 : 0;
    if (Math.abs(pk - this.peekAmt) > 0.01) {
      this.peekAmt += (pk - this.peekAmt) * Math.min(1, dt * 14);
      busy = true;
    } else this.peekAmt = pk;

    if (this.solvedPending && !this.flights.length) {
      this.solvedPending = false;
      setTimeout(() => this.startFinale(), 380);
    }
    if (this.phase === 'celebrate' && this.finaleAt && now > this.finaleAt) {
      this.finaleAt = 0;
      this.events.onComplete({ timeMs: this.elapsed, moves: this.state.moves, wasFull: this.state.wasFull, hints: this.hints });
    }
    const animating =
      busy || this.flights.length > 0 || this.parts.length > 0 || this.rings.length > 0 || this.live.size > 0 || !!this.drag || !!this.hand || !!this.tutAt || this.phase === 'celebrate' || !!this.panAnim || now - this.trayShake < 600 || now - this.ask.t0 < 1500 || this.trayJewels.some((t) => now - t.bump < 300) || this.slotT.some((t) => now - t < 700 && t > 0);
    if (this.dirty || this.layerDirty || this.dirtyCells.size || animating) this.draw(now, dt);
    this.dirty = false;
  };

  /** Nothing is in the air any more: what is drawn must match the rules exactly. */
  private settleQuietly() {
    for (const p of this.b.cells) {
      if (this.vis[p] === this.state.at[p]) continue;
      this.vis[p] = this.state.at[p];
      this.dirtyCells.add(p);
    }
  }

  private swarmSize() {
    return Math.max(15, Math.min(24, this.cs * 0.95));
  }

  /* ---------------- drawing ---------------- */

  /** Draw one jewel centred at (x, y) with side `size` (CSS px). */
  private jewel(ctx: CanvasRenderingContext2D, c: number, x: number, y: number, size: number, angle = 0) {
    if (size < 1) return;
    const px = Math.max(4, Math.round(size * this.dpr));
    const spr = gemSprite(this.pal[c], px, 0, this.symbols && px >= 22 ? c : undefined);
    const m = spriteMargin(px);
    const k = size / px;
    if (angle) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.drawImage(spr, -size / 2 - m * k, -size / 2 - m * k, spr.width * k, spr.height * k);
      ctx.restore();
    } else ctx.drawImage(spr, x - size / 2 - m * k, y - size / 2 - m * k, spr.width * k, spr.height * k);
  }

  private spot(ctx: CanvasRenderingContext2D, c: number, x: number, y: number, size: number, kind: 'seat' | 'hole') {
    const px = Math.max(4, Math.round(size * this.dpr));
    const spr = wellSprite(this.pal[c], px, kind, kind === 'hole' && this.symbols && px >= 34 ? c : undefined);
    const m = spriteMargin(px);
    const k = size / px;
    ctx.drawImage(spr, x - size / 2 - m * k, y - size / 2 - m * k, spr.width * k, spr.height * k);
  }

  /** One board cell as it rests (no animation). */
  private drawCell(ctx: CanvasRenderingContext2D, p: number, x: number, y: number, T: number, scale = 1) {
    const want = this.b.want[p];
    const v = this.vis[p];
    if (v < 0) return this.spot(ctx, want, x, y, T, 'hole');
    if (v === want) {
      ctx.fillStyle = this.plates[v];
      ctx.fillRect(x - T / 2 - 0.3, y - T / 2 - 0.3, T + 0.6, T + 0.6);
      return this.jewel(ctx, v, x, y, T * 1.04 * scale);
    }
    this.spot(ctx, want, x, y, T, 'seat');
    if (!this.live.has(p) || this.lift[p] <= 0.01) this.jewel(ctx, v, x, y, T * LOOSE * scale);
  }

  private renderLayer(now: number) {
    const ctx = this.lctx;
    const dpr = this.dpr;
    ctx.setTransform(dpr, 0, 0, dpr, -this.br.x * dpr, -this.br.y * dpr);
    const T = this.cs;
    const ox = this.ox;
    const oy = this.oy;
    const W = this.b.w;
    const fin = this.phase === 'celebrate' ? now - this.finaleT0 : -1;
    const cell = (p: number) => {
      const gx = p % W;
      const gy = Math.floor(p / W);
      let scale = 1;
      if (fin >= 0) {
        const d = Math.hypot(gx + 0.5 - W / 2, gy + 0.5 - this.b.h / 2);
        const v = (fin - d * (900 / Math.max(W, this.b.h))) / 380;
        if (v > 0 && v < 1) scale = 1 + Math.sin(v * Math.PI) * 0.14;
      }
      this.drawCell(ctx, p, ox + (gx + 0.5) * T, oy + (gy + 0.5) * T, T, scale);
    };
    if (this.layerDirty || fin >= 0) {
      ctx.clearRect(this.br.x, this.br.y, this.br.w, this.br.h);
      const x0 = Math.max(0, Math.floor((this.br.x - ox) / T) - 1);
      const y0 = Math.max(0, Math.floor((this.br.y - oy) / T) - 1);
      const x1 = Math.min(W - 1, Math.ceil((this.br.x + this.br.w - ox) / T) + 1);
      const y1 = Math.min(this.b.h - 1, Math.ceil((this.br.y + this.br.h - oy) / T) + 1);
      for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) if (this.b.want[gy * W + gx] >= 0) cell(gy * W + gx);
    } else {
      // only what changed: each cell with whatever its neighbours cast over it
      for (const p of this.dirtyCells) {
        const c = this.cellXY(p);
        if (c.x < this.br.x - T || c.y < this.br.y - T || c.x > this.br.x + this.br.w + T || c.y > this.br.y + this.br.h + T) continue;
        ctx.save();
        ctx.beginPath();
        ctx.rect(c.x - T / 2, c.y - T / 2, T, T);
        ctx.clip();
        ctx.clearRect(c.x - T, c.y - T, T * 2, T * 2);
        for (const q of this.b.near[p]) if (q < p) cell(q);
        cell(p);
        for (const q of this.b.near[p]) if (q > p) cell(q);
        ctx.restore();
      }
    }
    this.layerDirty = false;
    this.dirtyCells.clear();
  }

  /** matching open spots outside the visible board, as edge markers */
  private markers() {
    const out: { p: number; x: number; y: number; ang: number }[] = [];
    if (this.zoom <= 1.01 || this.phase !== 'play' || !this.hand) return out;
    const open = openFor(this.b, this.state, this.hand.c);
    const m = 22;
    const cx = this.br.x + this.br.w / 2;
    const cy = this.br.y + this.br.h / 2;
    const taken: { x: number; y: number }[] = [];
    if (open.some((p) => ((c) => this.inBoard(c.x, c.y))(this.cellXY(p)))) return out;
    for (const p of open) {
      const c = this.cellXY(p);
      const dx = c.x - cx;
      const dy = c.y - cy;
      const k = Math.min((this.br.w / 2 - m) / Math.max(1e-6, Math.abs(dx)), (this.br.h / 2 - m) / Math.max(1e-6, Math.abs(dy)));
      const at = { x: cx + dx * k, y: cy + dy * k };
      if (taken.some((t) => Math.hypot(t.x - at.x, t.y - at.y) < 46)) continue;
      taken.push(at);
      out.push({ p, ...at, ang: Math.atan2(dy, dx) });
    }
    return out;
  }

  private draw(now: number, dt: number) {
    const { ctx } = this;
    const dpr = this.dpr;
    if (this.layerDirty || this.dirtyCells.size || this.phase === 'celebrate') this.renderLayer(now);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.sw, this.sh);
    const T = this.cs;
    const br = this.br;
    const pulse = 0.5 + 0.5 * Math.sin(now / 230);
    const hand = this.hand;

    /* ---- the board, clipped to its frame ---- */
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(br.x, br.y, br.w, br.h, 18);
    ctx.clip();
    ctx.drawImage(this.layer, br.x, br.y, br.w, br.h);

    // live cells that are not in the hand: lock flashes, wobbles
    if (this.phase === 'play')
      for (const p of this.live) {
        if (this.inHand.has(p)) continue;
        const c = this.cellXY(p);
        const lu = (now - this.lockT[p]) / 330;
        const scale = lu >= 0 && lu < 1 ? 1 + Math.sin(lu * Math.PI) * 0.26 : 1;
        const wob = this.wob[p] > 0 ? Math.sin(now / 26) * this.wob[p] * 0.09 : 0;
        if (scale !== 1) this.jewel(ctx, this.vis[p] >= 0 ? this.vis[p] : this.b.want[p], c.x, c.y, T * 1.04 * scale);
        if (wob) {
          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.rotate(wob);
          this.drawCell(ctx, p, 0, 0, T);
          ctx.restore();
        }
        const fu = (now - this.lockT[p]) / 520;
        if (fu >= 0 && fu < 1 && this.vis[p] === this.b.want[p]) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = (1 - fu) * (1 - fu) * 0.7;
          this.jewel(ctx, this.vis[p], c.x, c.y, T * scale);
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = 'source-over';
        }
      }

    // with something in the hand the rest steps back a little
    if (hand && this.phase === 'play') {
      ctx.fillStyle = 'rgba(16,8,40,0.42)';
      ctx.fillRect(br.x, br.y, br.w, br.h);
      // … and its open spots light up
      for (const p of this.b.cells) {
        if (this.state.at[p] >= 0 || this.b.want[p] !== hand.c || this.vis[p] >= 0) continue;
        const c = this.cellXY(p);
        const grow = 1 + pulse * 0.08;
        this.spot(ctx, hand.c, c.x, c.y, T * grow, 'hole');
        ctx.strokeStyle = `rgba(255,250,220,${0.45 + pulse * 0.55})`;
        ctx.lineWidth = Math.max(1.4, T * 0.08);
        ctx.beginPath();
        ctx.roundRect(c.x - T * 0.48 * grow, c.y - T * 0.48 * grow, T * 0.96 * grow, T * 0.96 * grow, T * 0.24);
        ctx.stroke();
      }
    }

    // "who belongs here?" — every loose jewel of that colour winks
    const au = (now - this.ask.t0) / 1500;
    if (au >= 0 && au < 1 && !hand) {
      const k = Math.abs(Math.sin(au * Math.PI * 3)) * (1 - au);
      ctx.fillStyle = `rgba(16,8,40,${0.4 * Math.min(1, (1 - au) * 3)})`;
      ctx.fillRect(br.x, br.y, br.w, br.h);
      for (const p of this.b.cells) if (this.state.at[p] === this.ask.c && isLoose(this.b, this.state, p)) {
        const c = this.cellXY(p);
        this.jewel(ctx, this.ask.c, c.x, c.y, T * (LOOSE + k * 0.3));
      }
    }

    // sinking and rising jewels of patches on the board
    if (!this.drag) {
      ctx.shadowColor = 'transparent';
      for (const p of this.live) {
        const f = this.lift[p];
        if (f <= 0.01 || this.vis[p] < 0) continue;
        const c = this.cellXY(p);
        const bob = this.inHand.has(p) ? Math.sin(now / 210 + (p % this.b.w) * 0.5) * T * 0.035 : 0;
        ctx.fillStyle = `rgba(8,2,24,${0.42 * f})`;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y + T * 0.2, T * 0.44, T * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();
        this.jewel(ctx, this.vis[p], c.x, c.y - f * T * 0.16 + bob, T * (LOOSE + 0.2 * f));
      }
      if (hand?.from === 'board') this.outline(ctx, now);
    }

    // the finished picture shines through while the goal is held
    if (this.peekAmt > 0.01) {
      ctx.globalAlpha = this.peekAmt;
      ctx.fillStyle = '#1c1339';
      ctx.fillRect(br.x, br.y, br.w, br.h);
      for (const p of this.b.cells) {
        const c = this.cellXY(p);
        if (c.x < br.x - T || c.y < br.y - T || c.x > br.x + br.w + T || c.y > br.y + br.h + T) continue;
        ctx.fillStyle = this.plates[this.b.want[p]];
        ctx.fillRect(c.x - T / 2 - 0.3, c.y - T / 2 - 0.3, T + 0.6, T + 0.6);
        this.jewel(ctx, this.b.want[p], c.x, c.y, T * 1.04);
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // where to go when no matching spot is in view
    for (const m of this.markers()) {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.fillStyle = 'rgba(255,250,240,0.95)';
      ctx.beginPath();
      ctx.arc(0, 0, 16 + pulse * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(m.ang);
      ctx.fillStyle = '#c2307a';
      ctx.beginPath();
      ctx.moveTo(23, 0);
      ctx.lineTo(14, -6);
      ctx.lineTo(14, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      this.jewel(ctx, this.b.want[m.p], m.x, m.y, 21);
    }

    /* ---- storage bar ---- */
    if (this.phase === 'play') this.drawTray(ctx, now, pulse);

    /* ---- pouring jewels ---- */
    for (const f of this.flights) {
      const b = this.cellXY(f.to);
      const s1 = T * (f.home ? 1.04 : LOOSE);
      if (!f.started) {
        // not its turn yet: still in the hand
        const a = f.from ?? this.cellXY(f.fromCell);
        this.jewel(ctx, f.c, a.x, a.y - (f.from ? 0 : T * 0.16), f.from ? this.swarmSize() : T * (LOOSE + 0.2));
        continue;
      }
      const a = f.from!;
      const u = Math.min(1, Math.max(0, (now - f.t0) / f.dur));
      const e = easeInOut(u);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const arc = Math.sin(u * Math.PI) * Math.min(90, len) * f.arc;
      const x = a.x + dx * e + (-dy / len) * arc;
      const y = a.y + dy * e + (dx / len) * arc - Math.sin(u * Math.PI) * Math.min(26, len * 0.12);
      const size = (T * (LOOSE + 0.2) + (s1 - T * (LOOSE + 0.2)) * e) * (1 + Math.sin(u * Math.PI) * 0.3);
      if (Math.random() < 0.35 && u < 0.92)
        this.parts.push({ x: x + (Math.random() - 0.5) * size * 0.5, y: y + (Math.random() - 0.5) * size * 0.5, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, life: 0, max: 0.3 + Math.random() * 0.25, size: 1.2 + Math.random() * 2, color: Math.random() < 0.4 ? '#ffffff' : this.pal[f.c], kind: Math.random() < 0.5 ? 'star' : 'dot', grav: 0 });
      this.jewel(ctx, f.c, x, y, size, Math.sin(u * Math.PI) * 0.4 * (f.k % 2 ? 1 : -1));
    }

    /* ---- the swarm under the finger ---- */
    if (this.drag && hand) {
      const d = this.drag;
      if (d.spot >= 0) {
        const c = this.cellXY(d.spot);
        ctx.strokeStyle = 'rgba(150,255,200,0.95)';
        ctx.lineWidth = Math.max(2.5, T * 0.12);
        ctx.beginPath();
        ctx.roundRect(c.x - T * 0.56, c.y - T * 0.56, T * 1.12, T * 1.12, T * 0.26);
        ctx.stroke();
      }
      const size = this.swarmSize();
      const r = size * (0.6 + 0.52 * Math.sqrt(d.jewels.length));
      const g = ctx.createRadialGradient(d.x, d.y + 6, 0, d.x, d.y + 6, r * 1.15);
      g.addColorStop(0, 'rgba(8,2,24,0.45)');
      g.addColorStop(1, 'rgba(8,2,24,0)');
      ctx.fillStyle = g;
      ctx.fillRect(d.x - r * 1.2, d.y - r * 1.2, r * 2.4, r * 2.5);
      for (let i = d.jewels.length - 1; i >= 0; i--) this.jewel(ctx, hand.c, d.jewels[i].x, d.jewels[i].y, size);
    }

    this.drawRings(ctx, now, T);
    this.drawFinaleShine(ctx, now);
    if (this.helpMove && !this.drag) this.drawHelp(ctx, now);
    if (this.tutAt && !this.drag) this.drawPointer(ctx, now);
    this.drawParticles(ctx, dt);
  }

  /** a bright line around the picked-up patch */
  private outline(ctx: CanvasRenderingContext2D, now: number) {
    const T = this.cs;
    const W = this.b.w;
    ctx.strokeStyle = `rgba(255,252,235,${0.75 + 0.25 * Math.sin(now / 230)})`;
    ctx.lineWidth = Math.max(1.5, T * 0.07);
    ctx.lineCap = 'round';
    ctx.beginPath();
    const up = T * 0.1;
    for (const p of this.inHand) {
      if (this.vis[p] < 0) continue;
      const x = this.ox + (p % W) * T;
      const y = this.oy + Math.floor(p / W) * T - up;
      const gx = p % W;
      if (!this.inHand.has(p - W)) {
        ctx.moveTo(x, y);
        ctx.lineTo(x + T, y);
      }
      if (!this.inHand.has(p + W)) {
        ctx.moveTo(x, y + T);
        ctx.lineTo(x + T, y + T);
      }
      if (gx === 0 || !this.inHand.has(p - 1)) {
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + T);
      }
      if (gx === W - 1 || !this.inHand.has(p + 1)) {
        ctx.moveTo(x + T, y);
        ctx.lineTo(x + T, y + T);
      }
    }
    ctx.stroke();
  }

  private drawTray(ctx: CanvasRenderingContext2D, now: number, pulse: number) {
    const cap = capOf(this.level.storage, this.state);
    const all = maxCap(this.level.storage);
    const since = now - this.trayShake;
    const shake = since < 600 ? Math.sin(since / 22) * 5 * (1 - since / 600) : 0;
    const invite = this.hand?.from === 'board' && this.state.tray.length < cap;
    for (let k = 0; k < all; k++) {
      const s = this.slotXY(k);
      const r = s.s / 2 - 0.5;
      const open = k < cap && now >= this.slotT[k];
      const pop = (now - this.slotT[k]) / 420;
      const sc = pop >= 0 && pop < 1 ? 1 + Math.sin(pop * Math.PI) * 0.35 : 1;
      ctx.beginPath();
      ctx.roundRect(s.x - r * sc, s.y - r * sc, r * 2 * sc, r * 2 * sc, r * 0.55);
      if (open) {
        ctx.fillStyle = invite && k >= this.state.tray.length ? `rgba(${98 + pulse * 40},${72 + pulse * 40},${168 + pulse * 40},1)` : '#2a1d52';
        ctx.fill();
        ctx.strokeStyle = 'rgba(12,5,30,0.55)';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        // still to be earned
        ctx.strokeStyle = 'rgba(122,80,22,0.38)';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(122,80,22,0.5)';
        ctx.font = `800 ${Math.round(r)}px 'Baloo 2', sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+', s.x, s.y + 1);
      }
    }
    if (this.drag && this.hand?.from === 'tray') {
      for (const t of this.trayJewels) if (t.c !== this.hand.c) this.jewel(ctx, t.c, t.x + shake, t.y, t.s);
      return;
    }
    for (const t of this.trayJewels) {
      if (t.lift > 0.5) continue;
      if (!t.landed && now < t.t0 && t.fromCell >= 0) continue;
      const bu = (now - t.bump) / 260;
      const sc = bu >= 0 && bu < 1 ? 1 + Math.sin(bu * Math.PI) * 0.22 : 1;
      this.jewel(ctx, t.c, t.x + (t.landed ? shake : 0), t.y - t.lift * 5, t.s * sc * (1 + t.lift * 0.14));
    }
    const lifted = this.trayJewels.filter((t) => t.lift > 0.5);
    if (lifted.length) {
      for (const t of lifted) {
        ctx.strokeStyle = `rgba(255,250,225,${0.6 + pulse * 0.4})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(t.x - t.s * 0.56, t.y - t.lift * 5 - t.s * 0.56, t.s * 1.12, t.s * 1.12, t.s * 0.3);
        ctx.stroke();
        this.jewel(ctx, t.c, t.x, t.y - t.lift * 5 + Math.sin(now / 210 + t.x * 0.05) * 1, t.s * (1 + t.lift * 0.14));
      }
    }
  }

  private drawRings(ctx: CanvasRenderingContext2D, now: number, T: number) {
    this.rings = this.rings.filter((r) => now - r.t0 < r.dur);
    for (const r of this.rings) {
      const u = Math.max(0, (now - r.t0) / r.dur);
      ctx.strokeStyle = `rgba(${r.color},${(1 - u) * 0.9})`;
      ctx.lineWidth = Math.max(1.5, (1 - u) * T * 0.12);
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * easeOut(u), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private drawFinaleShine(ctx: CanvasRenderingContext2D, now: number) {
    if (this.phase !== 'celebrate') return;
    const br = this.br;
    const u = (now - this.finaleT0 - 500) / 1300;
    if (u <= 0 || u >= 1) return;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(br.x, br.y, br.w, br.h, 18);
    ctx.clip();
    const gx = br.x - br.w * 0.4 + u * br.w * 1.8;
    const g = ctx.createLinearGradient(gx - 70, br.y, gx + 70, br.y + br.h);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = g;
    ctx.fillRect(br.x, br.y, br.w, br.h);
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, dt: number) {
    const keep: Particle[] = [];
    for (const p of this.parts) {
      p.life += dt;
      if (p.life >= p.max) continue;
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const a = 1 - p.life / p.max;
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      if (p.kind === 'star') {
        const r = p.size * (0.6 + a * 0.6);
        ctx.moveTo(p.x, p.y - r * 2);
        ctx.quadraticCurveTo(p.x, p.y, p.x + r * 2, p.y);
        ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + r * 2);
        ctx.quadraticCurveTo(p.x, p.y, p.x - r * 2, p.y);
        ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - r * 2);
      } else ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
      ctx.fill();
      keep.push(p);
    }
    ctx.globalAlpha = 1;
    this.parts = keep.length > 500 ? keep.slice(-500) : keep;
  }

  /** a golden line around what the hint is about, and a trail of stars to where it goes */
  private drawHelp(ctx: CanvasRenderingContext2D, now: number) {
    const m = this.helpMove!;
    const T = this.cs;
    const W = this.b.w;
    const beat = 0.5 + 0.5 * Math.sin(now / 190);
    const from = m.hand.from === 'board' ? this.middle(m.hand.cells) : this.tutAt && 'tray' in this.tutAt ? this.trayJewels.find((t) => t.c === m.hand.c) : null;
    if (m.hand.from === 'board') {
      const set = new Set(m.hand.cells);
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const p of set) {
        const { x, y } = this.cellXY(p);
        const h = T / 2;
        const col = p % W;
        if (!set.has(p - W)) (ctx.moveTo(x - h, y - h), ctx.lineTo(x + h, y - h));
        if (!set.has(p + W)) (ctx.moveTo(x - h, y + h), ctx.lineTo(x + h, y + h));
        if (col === 0 || !set.has(p - 1)) (ctx.moveTo(x - h, y - h), ctx.lineTo(x - h, y + h));
        if (col === W - 1 || !set.has(p + 1)) (ctx.moveTo(x + h, y - h), ctx.lineTo(x + h, y + h));
      }
      ctx.strokeStyle = `rgba(255,190,40,${0.28 + 0.3 * beat})`;
      ctx.lineWidth = 9;
      ctx.stroke();
      ctx.strokeStyle = '#ffd75e';
      ctx.lineWidth = 3.4;
      ctx.stroke();
    }
    const to = m.kind === 'place' ? this.cellXY(m.spot) : { x: this.well.x + this.well.w * 0.62, y: this.well.y + this.well.h * 0.5 };
    if (m.kind === 'place') {
      ctx.beginPath();
      ctx.arc(to.x, to.y, T * (0.62 + 0.14 * beat), 0, 7);
      ctx.strokeStyle = '#ffd75e';
      ctx.lineWidth = 3.4;
      ctx.stroke();
    }
    if (!from) return;
    // little stars on their way
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const d = Math.hypot(dx, dy);
    if (d < T * 1.5) return;
    const n = Math.max(3, Math.min(9, Math.round(d / 34)));
    for (let i = 0; i < n; i++) {
      const u = (i + (now % 900) / 900) / n;
      const arc = Math.sin(u * Math.PI) * Math.min(38, d * 0.16);
      const x = from.x + dx * u - (dy / d) * arc;
      const y = from.y + dy * u + (dx / d) * arc;
      const r = 5.5 * Math.min(1, 6 * u * (1 - u) + 0.25);
      ctx.fillStyle = '#fff4c4';
      ctx.strokeStyle = '#e08a12';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y - r * 1.5);
      ctx.quadraticCurveTo(x, y, x + r * 1.5, y);
      ctx.quadraticCurveTo(x, y, x, y + r * 1.5);
      ctx.quadraticCurveTo(x, y, x - r * 1.5, y);
      ctx.quadraticCurveTo(x, y, x, y - r * 1.5);
      ctx.fill();
      ctx.stroke();
    }
  }
  private middle(cells: number[]) {
    let x = 0;
    let y = 0;
    for (const p of cells) {
      const c = this.cellXY(p);
      x += c.x;
      y += c.y;
    }
    return { x: x / cells.length, y: y / cells.length };
  }

  /** a small cartoon hand taps what the tutorial talks about */
  private drawPointer(ctx: CanvasRenderingContext2D, now: number) {
    const at = this.tutAt!;
    let x: number;
    let y: number;
    if ('cell' in at) ({ x, y } = this.cellXY(at.cell));
    else {
      const k = at.tray < 0 ? -1 : this.trayJewels.findIndex((t) => t.c === at.tray);
      if (k >= 0) ({ x, y } = this.trayJewels[k]);
      else {
        x = this.well.x + this.well.w * 0.62;
        y = this.well.y + this.well.h * 0.6;
      }
    }
    const beat = (now % 900) / 900;
    const press = beat < 0.35 ? Math.sin((beat / 0.35) * Math.PI) : 0;
    ctx.strokeStyle = `rgba(255,224,130,${(1 - beat) * 0.95})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 6 + beat * 24, 0, Math.PI * 2);
    ctx.stroke();
    const s = 34;
    ctx.save();
    ctx.translate(x + 7 - press * 3, y + 9 - press * 4);
    ctx.rotate(-0.42);
    ctx.fillStyle = '#fffaf1';
    ctx.strokeStyle = '#5a1230';
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.roundRect(-s * 0.13, 0, s * 0.27, s * 0.72, s * 0.13);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-s * 0.34, s * 0.46, s * 0.72, s * 0.56, s * 0.22);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-s * 0.13 + 1.4, s * 0.4, s * 0.27 - 2.8, s * 0.3);
    ctx.strokeStyle = 'rgba(90,18,48,0.45)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (const k of [0.12, 0.27]) {
      ctx.moveTo(s * k, s * 0.56);
      ctx.lineTo(s * k, s * 0.74);
    }
    ctx.stroke();
    ctx.restore();
  }
}
