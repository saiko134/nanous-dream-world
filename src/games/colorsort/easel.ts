/**
 * The easel above the shelves in a painting level. Every tube that is finished
 * throws its paint on the canvas; when all of them have, Dudley paints himself.
 * It stands between the painted wall and the tubes, so the paint flies over it.
 */
import type { Area } from './view';
import { PH, PW, colorsOf, paint, painting, type Painting } from './paintArt';
import { COLORS } from './palette';
import { PAINTINGS } from './paintings';
import { SPOTS } from './spots';

interface Flood {
  x: number;
  y: number;
  t: number;
  color: number;
  next: HTMLCanvasElement;
  /** still painting the next sheet, a little in every picture */
  brush: Generator<void, void> | null;
  job: Job;
}
interface Job {
  what: number | 'all';
  /** the drop of paint has reached the canvas */
  landed: boolean;
}

export class Easel {
  readonly el = document.createElement('div');
  private cv = document.createElement('canvas');
  private now = document.createElement('canvas');
  private flood: Flood | null = null;
  private queue: Job[] = [];
  private done = new Set<number>();
  private whole = false;
  /** where the sheet is on the stage */
  private at: Area = { x: 0, y: 0, w: 1, h: 1 };

  constructor(private art: Painting) {
    this.el.className = 'cs-easel';
    const legs = document.createElement('i');
    const frame = document.createElement('span');
    frame.append(this.cv);
    this.el.append(legs, frame);
  }

  resize(area: Area, dpr: number) {
    this.at = area;
    Object.assign(this.el.style, { left: `${area.x}px`, top: `${area.y}px`, width: `${area.w}px`, height: `${area.h}px` });
    for (const cv of [this.cv, this.now]) {
      cv.width = Math.round(area.w * dpr);
      cv.height = Math.round((area.w * dpr * PH) / PW);
    }
    this.settle();
  }
  /** how it stands, without any show */
  set(done: Iterable<number>, whole = false) {
    this.done = new Set(done);
    this.whole = whole;
    this.settle();
  }
  private sheet(cv: HTMLCanvasElement) {
    paint(cv.getContext('2d')!, this.art, cv.width, this.whole ? 'all' : this.done);
    return cv;
  }
  private settle() {
    this.flood = null;
    this.queue = [];
    this.sheet(this.now);
    this.cv.getContext('2d')!.drawImage(this.now, 0, 0);
  }

  private spot(color: number) {
    const s = SPOTS[PAINTINGS.indexOf(this.art)]?.find((q) => q[0] === color);
    return s ? { x: s[1] / 100, y: s[2] / 100 } : { x: 0.5, y: 0.5 };
  }
  /** where the paint of this colour has to go, on the stage */
  target(color: number) {
    const s = this.spot(color);
    return { x: this.at.x + s.x * this.at.w, y: this.at.y + s.y * this.at.h };
  }
  /** a drop of paint is on its way: the next sheet can be painted meanwhile */
  expect(color: number) {
    if (this.done.has(color) || this.queue.some((j) => j.what === color)) return;
    this.queue.push({ what: color, landed: false });
    // the last bit is for Dudley himself
    if (this.done.size + this.queue.length >= colorsOf(this.art).length) this.queue.push({ what: 'all', landed: true });
  }
  /** it lands (unless it was taken back in the meantime) */
  splash(color: number) {
    const job = this.flood?.job.what === color ? this.flood.job : this.queue.find((j) => j.what === color);
    if (job) job.landed = true;
  }

  /** true while something moves on the canvas */
  step(dt: number): boolean {
    if (!this.flood) {
      const job = this.queue.shift();
      if (!job) return false;
      const n = job.what;
      if (n === 'all') this.whole = true;
      else this.done.add(n);
      const next = document.createElement('canvas');
      next.width = this.cv.width;
      next.height = this.cv.height;
      const brush = painting(next.getContext('2d')!, this.art, next.width, this.whole ? 'all' : new Set(this.done));
      this.flood = { ...(n === 'all' ? { x: 0.5, y: 0.55 } : this.spot(n)), t: 0, color: n === 'all' ? -1 : n, next, brush, job };
    }
    const f = this.flood;
    if (f.brush) {
      const until = performance.now() + 3;
      while (f.brush && performance.now() < until) if (f.brush.next().done) f.brush = null;
      return true;
    }
    if (!f.job.landed) return false;
    const { width: W, height: H } = this.cv;
    f.t = Math.min(1, f.t + dt / (f.color < 0 ? 0.65 : 0.55));
    const c = this.cv.getContext('2d')!;
    c.drawImage(this.now, 0, 0);
    const far = Math.hypot(Math.max(f.x, 1 - f.x) * W, Math.max(f.y, 1 - f.y) * H) * 1.12;
    const r = far * (1 - (1 - f.t) ** 2.2);
    // a splash with a wavy edge
    const edge = new Path2D();
    for (let i = 0; i <= 44; i++) {
      const a = (i / 44) * Math.PI * 2;
      const q = r * (1 + 0.07 * Math.sin(a * 5 + f.color) + 0.05 * Math.sin(a * 9 + 2));
      edge.lineTo(f.x * W + Math.cos(a) * q, f.y * H + Math.sin(a) * q);
    }
    edge.closePath();
    c.save();
    c.clip(edge);
    c.drawImage(f.next, 0, 0);
    c.restore();
    if (f.t < 1) {
      c.globalAlpha = 1 - f.t;
      c.strokeStyle = f.color < 0 ? '#fff4c4' : COLORS[f.color].base;
      c.lineWidth = W * 0.035;
      c.stroke(edge);
      c.globalAlpha = 1;
      return true;
    }
    this.now.getContext('2d')!.drawImage(f.next, 0, 0);
    this.flood = null;
    return true;
  }
}
