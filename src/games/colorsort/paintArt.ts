/**
 * The brush for the paintings of Color Sort. A painting is a list of layers in
 * one of the twelve colours; a colour that is not sorted yet is only a pencil
 * drawing with a breath of what it will be.
 *
 * A layer is written as '<paint> <shape>;<shape>…' on a sheet of 240 × 180.
 *   paint   0-11 a colour (with . for its light and , for its deep shade)
 *           k fur, a eyes, n nose, b ink, l a line of ink, w a white line, h light, s shade
 *   shape   o x y r · e x y rx ry turn · r x y w h round · * x y r a star · c x y r a cloud
 *           v x y r a heart · f x y r a flower · M… a path in big letters
 *           ~ in front: the same again on the other side of the middle
 */
import { COLORS } from './palette';

export const PW = 240;
export const PH = 180;

export type Layer = string | { at: [number, number, number]; of: string[] };
export interface Painting {
  name: string;
  layers: Layer[];
}
interface Piece {
  paint: string;
  shade: '' | '.' | ',';
  path: Path2D;
  /** top and bottom, for the light */
  y0: number;
  y1: number;
}

const colorOf = (paint: string) => (/^\d/.test(paint) ? parseInt(paint, 10) : -1);
const flat = (p: Painting) => p.layers.flatMap((l) => (typeof l === 'string' ? [l] : l.of));
/** the colours a painting needs, the biggest first (as they are listed) */
export const colorsOf = (p: Painting): number[] => [...new Set(flat(p).map((l) => colorOf(l.split(' ')[0])))].filter((c) => c >= 0);

/** one shape as a path; returns how high it reaches */
function shape(path: Path2D, text: string): [number, number] {
  const both = text[0] === '~';
  const t = both ? text.slice(1) : text;
  const one = new Path2D();
  const n = t
    .slice(1)
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  const [x, y, a = 0, b = 0, turn = 0] = n;
  let box: [number, number] = [y - a, y + a];
  const star = (count: number, inner: number) => {
    for (let i = 0; i < count * 2; i++) {
      const q = -Math.PI / 2 + (i * Math.PI) / count;
      const r = i % 2 ? a * inner : a;
      one.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r);
    }
    one.closePath();
  };
  switch (t[0]) {
    case 'o':
      one.arc(x, y, a, 0, 7);
      break;
    case 'e':
      one.ellipse(x, y, a, b, (turn * Math.PI) / 180, 0, 7);
      box = [y - Math.max(b, a * Math.abs(Math.sin((turn * Math.PI) / 180))), y + Math.max(b, a * Math.abs(Math.sin((turn * Math.PI) / 180)))];
      break;
    case 'r':
      one.roundRect(x, y, a, b, turn);
      box = [y, y + b];
      break;
    case '*':
      star(5, 0.48);
      break;
    case 'c': {
      const p: [number, number, number][] = [
        [-1.05, 0.12, 0.42],
        [-0.45, -0.22, 0.6],
        [0.35, -0.12, 0.52],
        [0.95, 0.16, 0.38],
      ];
      one.moveTo(x - 1.05 * a, y + 0.54 * a);
      one.arc(x + p[0][0] * a, y + p[0][1] * a, p[0][2] * a, Math.PI / 2, Math.PI * 1.45);
      one.arc(x + p[1][0] * a, y + p[1][1] * a, p[1][2] * a, Math.PI * 1.02, Math.PI * 1.78);
      one.arc(x + p[2][0] * a, y + p[2][1] * a, p[2][2] * a, Math.PI * 1.42, Math.PI * 1.96);
      one.arc(x + p[3][0] * a, y + p[3][1] * a, p[3][2] * a, Math.PI * 1.5, Math.PI / 2);
      one.closePath();
      break;
    }
    case 'v':
      one.moveTo(x, y + a);
      one.bezierCurveTo(x - a * 1.7, y - a * 0.1, x - a * 0.9, y - a * 1.2, x, y - a * 0.35);
      one.bezierCurveTo(x + a * 0.9, y - a * 1.2, x + a * 1.7, y - a * 0.1, x, y + a);
      break;
    case 'f':
      for (let i = 0; i < 5; i++) {
        const q = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        one.moveTo(x + Math.cos(q) * a * 0.56 + a * 0.44, y + Math.sin(q) * a * 0.56);
        one.arc(x + Math.cos(q) * a * 0.56, y + Math.sin(q) * a * 0.56, a * 0.44, 0, 7);
      }
      break;
    default: {
      one.addPath(new Path2D(t));
      const ys = (t.match(/-?[\d.]+/g) ?? []).map(Number).filter((_, i) => i % 2);
      box = [Math.min(...ys), Math.max(...ys)];
    }
  }
  path.addPath(one);
  if (both) path.addPath(one, new DOMMatrix([-1, 0, 0, 1, PW, 0]));
  return box;
}

const read = new Map<Painting, Piece[]>();
function pieces(p: Painting): Piece[] {
  let out = read.get(p);
  if (out) return out;
  out = [];
  for (const l of p.layers) {
    const [x, y, s] = typeof l === 'string' ? [0, 0, 1] : l.at;
    for (const text of typeof l === 'string' ? [l] : l.of) {
      const cut = text.indexOf(' ');
      const key = text.slice(0, cut);
      const path = new Path2D();
      const boxes = text
        .slice(cut + 1)
        .split(';')
        .map((t) => shape(path, t.trim()));
      const placed = new Path2D();
      placed.addPath(path, new DOMMatrix([s, 0, 0, s, x, y]));
      const shade = key.at(-1) === '.' || key.at(-1) === ',' ? (key.at(-1) as '.' | ',') : '';
      out.push({ paint: shade ? key.slice(0, -1) : key, shade, path: placed, y0: y + s * Math.min(...boxes.map((b) => b[0])), y1: y + s * Math.max(...boxes.map((b) => b[1])) });
    }
  }
  read.set(p, out);
  return out;
}

/** strokes of a dry brush, light and dark: the same sheet for every colour */
let strokes: HTMLCanvasElement | null = null;
function bristles() {
  if (strokes) return strokes;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const c = cv.getContext('2d')!;
  let seed = 7;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.lineCap = 'round';
  for (let i = 0; i < 460; i++) {
    const x = r() * 256;
    const y = r() * 256;
    const l = 10 + r() * 30;
    c.strokeStyle = i % 2 ? `rgba(255,255,255,${0.03 + r() * 0.075})` : `rgba(60,20,90,${0.02 + r() * 0.045})`;
    c.lineWidth = 1 + r() * 4;
    for (const [dx, dy] of [
      [0, 0],
      [-256, 0],
      [0, 256],
      [-256, 256],
    ]) {
      c.beginPath();
      c.moveTo(x + dx, y + dy);
      c.quadraticCurveTo(x + dx + l * 0.5, y + dy - l * 0.16 + r() * 4, x + dx + l, y + dy - l * 0.42);
      c.stroke();
    }
  }
  return (strokes = cv);
}

/**
 * Paints on a context of any size, `w` wide.
 * `done`: the colours that have been sorted ('all': finished, with Dudley himself).
 */
export function paint(c: CanvasRenderingContext2D, p: Painting, w: number, done: Set<number> | 'all', only?: number) {
  const brush = painting(c, p, w, done, only);
  while (!brush.next().done);
}
/** The same, piece by piece: a phone can spread it over a few pictures. */
export function* painting(c: CanvasRenderingContext2D, p: Painting, w: number, done: Set<number> | 'all', only?: number): Generator<void, void> {
  const k = w / PW;
  const all = done === 'all';
  c.save();
  c.scale(k, k);
  c.beginPath();
  c.rect(0, 0, PW, PH);
  c.clip();
  c.fillStyle = '#fff9ec';
  c.fillRect(0, 0, PW, PH);
  const pattern = c.createPattern(bristles(), 'repeat')!;
  pattern.setTransform(new DOMMatrix([0.5, 0, 0, 0.5, 0, 0]));
  c.lineJoin = c.lineCap = 'round';
  for (const q of pieces(p)) {
    yield;
    const color = colorOf(q.paint);
    if (color >= 0) {
      const col = COLORS[color];
      const on = all || done.has(color);
      if (on && (only === undefined || only === color)) {
        const g = c.createLinearGradient(0, q.y0, 0, q.y1);
        const [a, b, d] = q.shade === '.' ? [col.hi, col.hi, col.base] : q.shade === ',' ? [col.base, col.lo, col.lo] : [col.hi, col.base, col.lo];
        g.addColorStop(0, a);
        g.addColorStop(q.shade === '.' ? 0.55 : 0.38, b);
        g.addColorStop(1.0, d);
        c.fillStyle = g;
        c.fill(q.path);
        c.fillStyle = pattern;
        c.fill(q.path);
        c.strokeStyle = col.lo;
        c.globalAlpha = 0.55;
        c.lineWidth = 1.3;
        c.stroke(q.path);
        c.globalAlpha = 1;
      } else {
        c.fillStyle = '#fffaf0';
        c.fill(q.path);
        c.globalAlpha = 0.2;
        c.fillStyle = q.shade === ',' ? col.lo : q.shade === '.' ? col.hi : col.base;
        c.fill(q.path);
        c.globalAlpha = 0.5;
        c.strokeStyle = '#8d7cad';
        c.lineWidth = 1.1;
        c.stroke(q.path);
        c.globalAlpha = 1;
      }
      continue;
    }
    if (only !== undefined) continue;
    if (!all) {
      // pencil only
      if (q.paint === 'h' || q.paint === 's' || q.paint === 'w') continue;
      if (q.paint === 'k') {
        c.fillStyle = '#efe9f3';
        c.fill(q.path);
      }
      c.globalAlpha = 0.55;
      c.strokeStyle = '#8d7cad';
      c.lineWidth = 1.1;
      c.stroke(q.path);
      c.globalAlpha = 1;
      continue;
    }
    switch (q.paint) {
      case 'k': {
        const g = c.createLinearGradient(0, q.y0, 0, q.y1);
        g.addColorStop(0, '#5a4d78');
        g.addColorStop(0.45, '#352b48');
        g.addColorStop(1, '#221a30');
        c.fillStyle = g;
        c.fill(q.path);
        c.globalAlpha = 0.6;
        c.fillStyle = pattern;
        c.fill(q.path);
        c.globalAlpha = 1;
        c.strokeStyle = '#1a1326';
        c.lineWidth = 1;
        c.stroke(q.path);
        break;
      }
      case 'a':
        c.fillStyle = '#ffc93c';
        c.fill(q.path);
        c.strokeStyle = '#8a4a10';
        c.lineWidth = 0.7;
        c.stroke(q.path);
        break;
      case 'n':
        c.fillStyle = '#ff9fc0';
        c.fill(q.path);
        break;
      case 'b':
        c.fillStyle = '#2a1f3d';
        c.fill(q.path);
        break;
      case 'h':
        c.fillStyle = 'rgba(255,255,255,.62)';
        c.fill(q.path);
        break;
      case 's':
        c.fillStyle = 'rgba(60,20,90,.2)';
        c.fill(q.path);
        break;
      default:
        c.strokeStyle = q.paint === 'w' ? 'rgba(255,255,255,.85)' : '#3a2659';
        c.lineWidth = q.paint === 'w' ? 1.1 : 1.9;
        c.stroke(q.path);
    }
  }
  if (all) {
    // signed with a paw
    c.fillStyle = 'rgba(255,255,255,.75)';
    c.beginPath();
    c.ellipse(226, 170, 4.4, 3.6, 0, 0, 7);
    for (const [x, y] of [
      [220.4, 165.4],
      [224, 162.8],
      [228.2, 162.8],
      [231.7, 165.4],
    ]) {
      c.moveTo(x + 1.7, y);
      c.arc(x, y, 1.7, 0, 7);
    }
    c.fill();
  }
  c.restore();
}

/** Where the paint for this colour should land (0..1 of the sheet), and how much of the sheet it covers. */
export function findColor(p: Painting, color: number): { x: number; y: number; part: number } {
  const W = 60;
  const H = 45;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d', { willReadFrequently: true })!;
  const look = (done: Set<number>) => {
    paint(c, p, W, done);
    return c.getImageData(0, 0, W, H).data;
  };
  const a = look(new Set());
  const b = look(new Set([color]));
  const at: [number, number][] = [];
  for (let i = 0; i < W * H; i++) if (Math.abs(a[i * 4] - b[i * 4]) + Math.abs(a[i * 4 + 1] - b[i * 4 + 1]) + Math.abs(a[i * 4 + 2] - b[i * 4 + 2]) > 40) at.push([i % W, Math.floor(i / W)]);
  if (!at.length) return { x: 0.5, y: 0.5, part: 0 };
  const mx = at.reduce((s, q) => s + q[0], 0) / at.length;
  const my = at.reduce((s, q) => s + q[1], 0) / at.length;
  const best = at.reduce((s, q) => (Math.hypot(q[0] - mx, q[1] - my) < Math.hypot(s[0] - mx, s[1] - my) ? q : s));
  return { x: (best[0] + 0.5) / W, y: (best[1] + 0.5) / H, part: at.length / (W * H) };
}
