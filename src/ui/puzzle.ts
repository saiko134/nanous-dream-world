/**
 * Cuts a big painting of the album into 64 jigsaw pieces and draws them on a
 * canvas: one piece, one page (eight pieces), or the whole painting. Every part
 * of the picture stays in its place, so the pieces always fit.
 */
import { ART_EDGE, PAINTING, panelsOf, placeOf, setOf, type AlbumSet, type Picture, type Volume } from '../config/album';
import { getImage } from '../core/imageCache';

type C = CanvasRenderingContext2D;
type P = [x: number, y: number];

const { across, down, cols, rows, tall } = PAINTING;

/* ---------------- the pictures ---------------- */

const ready = new Map<string, HTMLImageElement>();
const busy = new Map<string, Promise<HTMLImageElement | null>>();
/** The painted part of this page, if it is here already. */
export const panelNow = (set: string) => ready.get(set);
/** Fetches the painted part of a page. Null when it could not come: the next look tries again. */
export function loadPanel(set: string): Promise<HTMLImageElement | null> {
  const hit = ready.get(set);
  if (hit) return Promise.resolve(hit);
  let p = busy.get(set);
  if (!p) {
    const url = getImage(`art|${set}`);
    const im = new Image();
    im.decoding = 'async';
    p = !url
      ? Promise.resolve(null)
      : new Promise<HTMLImageElement | null>((done) => {
          im.onload = () => {
            ready.set(set, im);
            done(im);
          };
          im.onerror = () => done(null);
          im.src = url;
        });
    busy.set(set, p);
    void p.then(() => busy.delete(set));
  }
  return p;
}

/* ---------------- the shape of a piece ---------------- */

/** always the same number for the same edge */
const chance = (a: number, b: number, k: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
/** how thick a knob is; it sticks out two and a half times as far */
const KNOB = 0.082;
/**
 * One cut, `len` long: ten points of three curves. `out` is the side of the knob.
 * The two pieces beside it use the same cut, so they fit exactly.
 */
function cut(len: number, a: number, b: number, k: number): P[] {
  const s = chance(a, b, k) < 0.5 ? -1 : 1;
  const m = len / 2 + (chance(a, b, k + 1) - 0.5) * 0.14 * len;
  const h = (chance(a, b, k + 2) - 0.5) * 0.05;
  const g = (chance(a, b, k + 3) - 0.5) * 0.05;
  const t = KNOB;
  return (
    [
      [0, 0],
      [0.2 * len, g],
      [m + g, -t + h],
      [m - t, t + h],
      [m - 2 * t - h, 3 * t + h],
      [m + 2 * t - h, 3 * t + h],
      [m + t, t + h],
      [m + g, -t + h],
      [0.8 * len, -g],
      [len, 0],
    ] as P[]
  ).map(([x, y]) => [x, y * s]);
}
/** the four sides of the piece in this column and row, clockwise, in pieces; the outside of the painting is straight */
function sides(col: number, row: number): P[][] {
  const flat = (from: P, to: P): P[] => [from, to];
  const level = (r: number): P[] => (r === 0 || r === down ? flat([0, 0], [1, 0]) : cut(1, col, r, 1)).map(([x, y]) => [x, (r - row) * tall + y]);
  const upright = (c: number): P[] => (c === 0 || c === across ? flat([0, 0], [tall, 0]) : cut(tall, c, row, 9)).map(([x, y]) => [c - col + y, x]);
  return [level(row), upright(col + 1), level(row + 1).reverse(), upright(col).reverse()];
}
/** Draws the outline of a piece as the current path; its upper left corner at x, y and `s` pixels wide. */
export function trace(c: C, col: number, row: number, x: number, y: number, s: number) {
  c.beginPath();
  sides(col, row).forEach((side, i) => {
    const q = side.map(([a, b]): P => [x + a * s, y + b * s]);
    if (!i) c.moveTo(...q[0]);
    if (q.length === 2) c.lineTo(...q[1]);
    else for (let k = 1; k < 10; k += 3) c.bezierCurveTo(...q[k], ...q[k + 1], ...q[k + 2]);
  });
  c.closePath();
}

/* ---------------- drawing ---------------- */

const cellXY = (cell: number): P => [cell % cols, Math.floor(cell / cols) * tall];

/** the picture behind the current path; without a picture the colours of the page */
function fill(c: C, set: AlbumSet, x: number, y: number, s: number) {
  const im = ready.get(set.id);
  const [w, h] = [cols + ART_EDGE * 2, rows * tall + ART_EDGE * 2];
  if (im) c.drawImage(im, x - ART_EDGE * s, y - ART_EDGE * s, w * s, h * s);
  else {
    const g = c.createLinearGradient(x, y, x, y + rows * tall * s);
    g.addColorStop(0, set.sky[0]);
    g.addColorStop(1, set.color);
    c.fillStyle = g;
    c.fillRect(x - ART_EDGE * s, y - ART_EDGE * s, w * s, h * s);
  }
}

/**
 * One piece. `x`, `y`: where the upper left corner of its cell is. `thick`:
 * how much of its edge shows, 0 is a piece that has become one with the rest.
 */
export function drawPiece(c: C, p: Picture, x: number, y: number, s: number, thick = 1) {
  const set = setOf(p.id);
  const [col, row] = placeOf(p);
  const [cx, cy] = cellXY(p.cell);
  c.save();
  trace(c, col, row, x, y, s);
  c.clip();
  fill(c, set, x - cx * s, y - cy * s, s);
  if (thick > 0) {
    // light falls on it from the upper left
    const w = s * 0.03;
    c.lineWidth = w * 2;
    c.lineJoin = 'round';
    c.strokeStyle = `rgba(40, 14, 70, ${0.42 * thick})`;
    trace(c, col, row, x - w * 0.55, y - w * 0.7, s);
    c.stroke();
    c.strokeStyle = `rgba(255, 255, 255, ${0.62 * thick})`;
    trace(c, col, row, x + w * 0.55, y + w * 0.7, s);
    c.stroke();
  }
  c.restore();
  if (thick > 0) {
    c.lineWidth = Math.max(0.6, s * 0.011);
    c.lineJoin = 'round';
    c.strokeStyle = p.gold ? `rgba(150, 88, 4, ${0.95 * thick})` : `rgba(48, 20, 80, ${0.7 * thick})`;
    trace(c, col, row, x, y, s);
    c.stroke();
  }
}
/** The place of a piece you do not have: bare linen with the faintest idea of the picture. */
export function drawGap(c: C, p: Picture, x: number, y: number, s: number) {
  const set = setOf(p.id);
  const [col, row] = placeOf(p);
  const [cx, cy] = cellXY(p.cell);
  c.save();
  trace(c, col, row, x, y, s);
  c.clip();
  c.fillStyle = p.gold ? '#ffdf8e' : '#eadfce';
  c.fill();
  if (ready.has(set.id)) {
    c.globalCompositeOperation = 'luminosity';
    c.globalAlpha = 0.2;
    fill(c, set, x - cx * s, y - cy * s, s);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  }
  // it lies a little deeper than the rest
  const w = s * 0.035;
  c.lineWidth = w * 2;
  c.strokeStyle = p.gold ? 'rgba(150, 84, 0, 0.34)' : 'rgba(90, 60, 90, 0.26)';
  trace(c, col, row, x + w * 0.6, y + w * 0.9, s);
  c.stroke();
  c.restore();
  c.lineWidth = Math.max(0.6, s * 0.01);
  c.strokeStyle = p.gold ? 'rgba(176, 108, 10, 0.75)' : 'rgba(110, 84, 110, 0.5)';
  trace(c, col, row, x, y, s);
  c.stroke();
}

/** Eight places of a page, `x`, `y` its upper left corner. The pieces lie over the gaps. */
export function drawPage(c: C, set: AlbumSet, owned: readonly string[], x: number, y: number, s: number, o: { hide?: string; solid?: boolean } = {}) {
  const has = (p: Picture) => owned.includes(p.id) && p.id !== o.hide;
  const at = (p: Picture): P => {
    const [a, b] = cellXY(p.cell);
    return [x + a * s, y + b * s];
  };
  for (const p of set.pictures) if (!has(p)) drawGap(c, p, ...at(p), s);
  // a full page grows together: the seams are only just there
  const thick = o.solid ? 0.22 : 1;
  for (const p of set.pictures) if (has(p)) drawPiece(c, p, ...at(p), s, thick);
}

/** The whole painting. */
export function drawAll(c: C, vol: Volume, owned: readonly string[], x: number, y: number, s: number) {
  const has = (p: Picture) => owned.includes(p.id);
  const panels = panelsOf(vol);
  const every = panels.every((a) => a.pictures.every(has));
  const at = (p: Picture): P => {
    const [col, row] = placeOf(p);
    return [x + col * s, y + row * tall * s];
  };
  for (const set of panels) for (const p of set.pictures) if (!has(p)) drawGap(c, p, ...at(p), s);
  for (const set of panels) {
    const thick = every ? 0 : set.pictures.every(has) ? 0.22 : 0.85;
    for (const p of set.pictures) if (has(p)) drawPiece(c, p, ...at(p), s, thick);
  }
}

/** The finished painting without any cuts, from the upper left corner of the canvas; whole dots per piece leave no seams. */
export function drawWhole(c: C, vol: Volume, s: number) {
  const [w, h] = [cols * s, rows * tall * s];
  for (const set of panelsOf(vol)) {
    const [x, y] = [set.at[0] * w, set.at[1] * h];
    const im = ready.get(set.id);
    if (im) {
      // without the margin that is there for the knobs
      const k = im.naturalWidth / (cols + ART_EDGE * 2);
      c.drawImage(im, ART_EDGE * k, ART_EDGE * k, cols * k, rows * tall * k, x, y, w, h);
    } else {
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      fill(c, set, x, y, s);
      c.restore();
    }
  }
}

/** a canvas of this many css pixels, sharp on every screen */
export function fitCanvas(cv: HTMLCanvasElement, w: number, h: number, max = 2.5): C {
  const k = Math.min(max, window.devicePixelRatio || 1);
  const [W, H] = [Math.round(w * k), Math.round(h * k)];
  if (cv.width !== W || cv.height !== H) {
    cv.width = W;
    cv.height = H;
  }
  const c = cv.getContext('2d')!;
  c.setTransform(W / w, 0, 0, H / h, 0, 0);
  c.clearRect(0, 0, w, h);
  c.imageSmoothingQuality = 'high';
  return c;
}

/** for tests: do two neighbours fit, and does a knob stay within the margin of its picture? */
export const pieceSides = sides;
