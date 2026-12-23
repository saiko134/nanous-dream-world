/** Drawing tools for the painting. Everything is measured in pieces: 1 is as wide as one piece of the puzzle. */
import { mulberry32 } from '../core/util';

export const S = 360;
export type C = CanvasRenderingContext2D;
export type P = [number, number];
export const TAU = Math.PI * 2;
export const sheet = (w: number, h: number): C => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d')!;
};
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a: string, b: string, k: number) => {
  const [p, q] = [rgb(a), rgb(b)];
  return `#${p
    .map((x, i) =>
      Math.round(Math.min(255, Math.max(0, x + (q[i] - x) * k)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
};
export const see = (hex: string, a: number) => `rgba(${rgb(hex).join()},${a})`;
/** a colour from a row of colours: 0 is the first, 1 the last */
export const tone = (row: string[], k: number) => {
  const x = Math.min(0.9999, Math.max(0, k)) * (row.length - 1);
  return mix(row[Math.floor(x)], row[Math.floor(x) + 1], x % 1);
};

export function sky(c: C, x: number, y: number, w: number, h: number, stops: [number, string][]) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  for (const [k, col] of stops) g.addColorStop(k, col);
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
}
export function glow(c: C, x: number, y: number, r: number, color: string, a = 0.8, mode: GlobalCompositeOperation = 'lighter') {
  c.save();
  c.globalCompositeOperation = mode;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, see(color, a));
  g.addColorStop(0.35, see(color, a * 0.45));
  g.addColorStop(1, see(color, 0));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}
export function dot(c: C, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}
export function oval(c: C, x: number, y: number, rx: number, ry: number, color: string | CanvasGradient, rot = 0) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, TAU);
  c.fill();
}
/** a smooth line through points */
export function through(c: C, pts: P[], start = true) {
  if (start) c.moveTo(...pts[0]);
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, d, e] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]);
  }
}
export function stroke(c: C, pts: P[], w: number, color: string) {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  through(c, pts);
  c.stroke();
}
/** Water that comes towards you: thin in the distance, wide nearby. One colour inside the other. */
export function stream(c: C, pts: P[], w0: number, w1: number, row: string[]) {
  const n = pts.length - 1;
  row.forEach((col, q) => {
    const k = 1 - (q / row.length) * 0.85;
    const side = (d: number) => pts.map(([x, y], i): P => [x + d * k * 0.5 * (w0 + (w1 - w0) * (i / n) ** 1.5), y]);
    c.fillStyle = col;
    c.beginPath();
    through(c, side(-1));
    const back = side(1).reverse();
    c.lineTo(...back[0]);
    through(c, back, false);
    c.closePath();
    c.fill();
  });
}
export const heightAt = (pts: P[], x: number) => {
  for (let i = 1; i < pts.length; i++)
    if (x <= pts[i][0]) {
      const k = (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]);
      const s = k * k * (3 - 2 * k);
      return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * s;
    }
  return pts[pts.length - 1][1];
};

/** Land: a line of hills, coloured from top to bottom, with dabs of colour that follow its shape and light on its edge. */
export function land(c: C, pts: P[], bottom: number, row: string[], o: { seed?: number; dabs?: number; dab?: number; rim?: string; edge?: number; flat?: number } = {}) {
  const rnd = mulberry32(o.seed ?? 3);
  const top = Math.min(...pts.map((p) => p[1]));
  c.save();
  c.beginPath();
  through(c, pts);
  c.lineTo(pts[pts.length - 1][0], bottom);
  c.lineTo(pts[0][0], bottom);
  c.closePath();
  const g = c.createLinearGradient(0, top, 0, bottom);
  row.forEach((col, i) => g.addColorStop(i / (row.length - 1), col));
  c.fillStyle = g;
  c.fill();
  c.clip();
  const [x0, x1] = [pts[0][0], pts[pts.length - 1][0]];
  for (let i = 0; i < (o.dabs ?? 700); i++) {
    const x = x0 + rnd() * (x1 - x0);
    const h = heightAt(pts, x);
    const k = rnd() ** 1.25;
    const y = h + k * (bottom - h);
    const slope = Math.atan2(heightAt(pts, x + 0.08) - h, 0.08) * (1 - k * 0.7) * (o.flat ?? 1);
    c.globalAlpha = 0.32;
    const s = (o.dab ?? 0.07) * (0.6 + rnd());
    oval(c, x, y, s * 1.7, s * 0.4, mix(tone(row, k), rnd() < 0.5 ? '#ffffff' : '#30104a', 0.05 + rnd() * 0.13), slope);
  }
  c.globalAlpha = 1;
  if (o.rim) {
    c.globalAlpha = 0.75;
    stroke(
      c,
      pts.map(([x, y]) => [x, y + (o.edge ?? 0.03) * 0.5]),
      o.edge ?? 0.03,
      o.rim,
    );
  }
  c.restore();
}

/** Leaves, blossom or snow on a tree: hundreds of dabs, dark below and light where the light falls. */
export function crown(c: C, x: number, y: number, rx: number, ry: number, row: string[], n: number, size: number, seed = 1) {
  const rnd = mulberry32(seed);
  const spots = Array.from({ length: n }, () => {
    const a = rnd() * TAU;
    const r = Math.sqrt(rnd());
    const dx = Math.cos(a) * r;
    const dy = Math.sin(a) * r;
    return { dx, dy, k: 0.5 - dx * 0.24 - dy * 0.36 + (rnd() - 0.5) * 0.42, s: size * (0.55 + rnd() * 0.75), r: rnd() * TAU };
  }).sort((a, b) => a.k - b.k);
  for (const p of spots) oval(c, x + p.dx * rx, y + p.dy * ry, p.s, p.s * 0.58, tone(row, p.k), p.r);
}

/** A bank of soft clouds: round heads, light on top, coloured shade below. */
export function cloud(c: C, x: number, y: number, w: number, h: number, light: string, shade: string, seed = 1, a = 1) {
  const rnd = mulberry32(seed);
  const n = Math.max(7, Math.round((w / h) * 7));
  const heads = Array.from({ length: n }, (_, i) => {
    const u = (i + 0.5) / n;
    const top = Math.sin(u * Math.PI) ** 0.6;
    return { x: x + (u - 0.5) * w + (rnd() - 0.5) * h * 0.4, y: y - h * 0.42 * top * (0.35 + rnd() * 0.75), r: h * (0.26 + 0.3 * top * (0.6 + rnd() * 0.5)) };
  });
  c.save();
  c.globalAlpha = a;
  for (const [dx, dy, k, col] of [
    [0, 0.1, 1.04, shade],
    [0, 0, 1, mix(shade, light, 0.55)],
    [-0.1, -0.12, 0.82, mix(shade, light, 0.86)],
    [-0.17, -0.22, 0.56, light],
  ] as const)
    for (const q of heads) {
      const r = q.r * k;
      const g = c.createRadialGradient(q.x + dx * q.r, q.y + dy * q.r, r * 0.35, q.x + dx * q.r, q.y + dy * q.r, r);
      g.addColorStop(0, col);
      g.addColorStop(0.72, see(col, 0.92));
      g.addColorStop(1, see(col, 0));
      c.fillStyle = g;
      c.fillRect(q.x - q.r * 1.4, q.y - q.r * 1.4, q.r * 2.8, q.r * 2.8);
    }
  c.restore();
}

export function star(c: C, x: number, y: number, r: number, color: string, a = 1) {
  c.save();
  c.translate(x, y);
  c.globalAlpha = a;
  c.fillStyle = color;
  for (const t of [0, Math.PI / 2]) {
    c.rotate(t);
    c.beginPath();
    c.moveTo(-r, 0);
    c.quadraticCurveTo(0, r * 0.07, r, 0);
    c.quadraticCurveTo(0, -r * 0.07, -r, 0);
    c.fill();
  }
  c.restore();
  glow(c, x, y, r * 1.1, color, 0.5 * a);
}
/** many of one small thing: `draw` gets a dice and a spot */
export function sow(seed: number, n: number, x: number, y: number, w: number, h: number, draw: (x: number, y: number, rnd: () => number) => void) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) draw(x + rnd() * w, y + rnd() * h, rnd);
}
export function petal(c: C, x: number, y: number, s: number, rot: number, color: string) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, -s);
  c.quadraticCurveTo(s * 0.9, -s * 0.2, 0, s);
  c.quadraticCurveTo(-s * 0.9, -s * 0.2, 0, -s);
  c.fill();
  c.restore();
}
