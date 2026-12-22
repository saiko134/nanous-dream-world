/**
 * A tiny pixel painter for the Jewel Dreams pictures. Pictures are drawn
 * with shapes evaluated at cell centres, so they stay crisp and original at
 * any grid size, then frozen into a palette + cell grid.
 */
import type { Picture } from './types';

export type P = (x: number, y: number) => boolean;

export const circle =
  (cx: number, cy: number, r: number): P =>
  (x, y) =>
    (x - cx) ** 2 + (y - cy) ** 2 <= r * r;

export const ellipse =
  (cx: number, cy: number, rx: number, ry: number, rot = 0): P =>
  (x, y) => {
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    const dx = x - cx;
    const dy = y - cy;
    const u = dx * c + dy * s;
    const v = -dx * s + dy * c;
    return (u / rx) ** 2 + (v / ry) ** 2 <= 1;
  };

export const rect =
  (x0: number, y0: number, x1: number, y1: number): P =>
  (x, y) =>
    x >= x0 && x <= x1 && y >= y0 && y <= y1;

export const poly =
  (pts: [number, number][]): P =>
  (x, y) => {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i];
      const [xj, yj] = pts[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };

export const line =
  (x0: number, y0: number, x1: number, y1: number, w = 1): P =>
  (x, y) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const L = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / L));
    return (x - x0 - t * dx) ** 2 + (y - y0 - t * dy) ** 2 <= (w / 2) ** 2;
  };

/** Heart: s = half-width in cells. */
export const heart =
  (cx: number, cy: number, s: number): P =>
  (x, y) => {
    const X = (x - cx) / s;
    const Y = -(y - cy) / s + 0.25;
    return (X * X + Y * Y - 1) ** 3 - X * X * Y ** 3 <= 0;
  };

export const star =
  (cx: number, cy: number, R: number, r: number, n = 5, rot = -Math.PI / 2): P => {
    const pts: [number, number][] = [];
    for (let i = 0; i < n * 2; i++) {
      const a = rot + (i * Math.PI) / n;
      const rr = i % 2 ? r : R;
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    return poly(pts);
  };

export const and =
  (...ps: P[]): P =>
  (x, y) =>
    ps.every((p) => p(x, y));
export const or =
  (...ps: P[]): P =>
  (x, y) =>
    ps.some((p) => p(x, y));
export const not =
  (p: P): P =>
  (x, y) =>
    !p(x, y);
export const above = (yy: number): P => (_x, y) => y < yy;
export const below = (yy: number): P => (_x, y) => y > yy;
export const leftOf = (xx: number): P => (x) => x < xx;
export const rightOf = (xx: number): P => (x) => x > xx;
/** Checkerboard dither, for soft pixel-art transitions. */
export const checker: P = (x, y) => (Math.floor(x) + Math.floor(y)) % 2 === 0;
export const all: P = () => true;

export class Pix {
  readonly grid: string[];
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.grid = new Array(w * h).fill('');
  }

  get(x: number, y: number) {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? '' : this.grid[y * this.w + x];
  }

  set(x: number, y: number, c: string) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.grid[y * this.w + x] = c;
  }

  /** Paint every cell whose centre satisfies p. */
  fill(c: string, p: P) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (p(x + 0.5, y + 0.5)) this.grid[y * this.w + x] = c;
    return this;
  }

  /** Recolour painted cells that match `from` (any colour if '*') and p. */
  recolor(from: string | string[], to: string, p: P = all) {
    const set = Array.isArray(from) ? from : [from];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const v = this.grid[y * this.w + x];
        if (v && (set.includes('*') || set.includes(v)) && p(x + 0.5, y + 0.5)) this.grid[y * this.w + x] = to;
      }
    return this;
  }

  /** Painted cells touching an unpainted cell (or the border) get colour c. */
  edge(c: string, p: P = all, of: string[] | null = null) {
    const hits: number[] = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const v = this.get(x, y);
        if (!v || (of && !of.includes(v)) || !p(x + 0.5, y + 0.5)) continue;
        const out = (nx: number, ny: number) => {
          const n = this.get(nx, ny);
          return !n || (of !== null && !of.includes(n));
        };
        if (out(x - 1, y) || out(x + 1, y) || out(x, y - 1) || out(x, y + 1)) hits.push(y * this.w + x);
      }
    for (const i of hits) this.grid[i] = c;
    return this;
  }

  /** Horizontal bands of colours from y0 to y1 with dithered seams. */
  bands(y0: number, y1: number, colors: string[], p: P = all) {
    const step = (y1 - y0) / colors.length;
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const cy = y + 0.5;
        if (cy < y0 || cy > y1 || !p(x + 0.5, cy)) continue;
        const f = (cy - y0) / step;
        let k = Math.min(colors.length - 1, Math.floor(f));
        const frac = f - Math.floor(f);
        if (frac > 0.78 && k < colors.length - 1 && (x + y) % 2 === 0) k++;
        this.grid[y * this.w + x] = colors[k];
      }
    return this;
  }

  /** Mirror the left half onto the right half. */
  mirror() {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < Math.floor(this.w / 2); x++) this.grid[y * this.w + (this.w - 1 - x)] = this.grid[y * this.w + x];
    return this;
  }

  dots(c: string, pts: [number, number][]) {
    for (const [x, y] of pts) this.set(x, y, c);
    return this;
  }

  done(name: string): Picture {
    const palette: string[] = [];
    const cells = new Int16Array(this.w * this.h);
    this.grid.forEach((v, i) => {
      if (!v) {
        cells[i] = -1;
        return;
      }
      let k = palette.indexOf(v);
      if (k < 0) {
        k = palette.length;
        palette.push(v);
      }
      cells[i] = k;
    });
    return { name, w: this.w, h: this.h, palette, cells };
  }
}
