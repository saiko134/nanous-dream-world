/** Color Sort: the brushes for the painted backgrounds (scene.ts, scenes2.ts). */
import { signPath } from './palette';

export interface SceneRow {
  y: number;
  x0: number;
  x1: number;
}
export type C = CanvasRenderingContext2D;
export const TAU = Math.PI * 2;

export const down = (c: C, y0: number, y1: number, ...stops: string[]) => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach((s, i) => g.addColorStop(i / Math.max(1, stops.length - 1), s));
  return g;
};
export const blob = (c: C, x: number, y: number, r: number, color: string, clear: string) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, clear);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
};
export const disc = (c: C, x: number, y: number, r: number, color: string) => {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
};
export const box = (c: C, x: number, y: number, w: number, h: number, r: number, color: string | CanvasGradient) => {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};
export const cloud = (c: C, x: number, y: number, s: number, color: string) => {
  c.fillStyle = color;
  c.beginPath();
  for (const [dx, dy, r] of [
    [-1.1, 0.1, 0.5],
    [-0.45, -0.25, 0.68],
    [0.4, -0.15, 0.6],
    [1, 0.14, 0.46],
  ]) {
    c.moveTo(x + (dx + r) * s, y + dy * s);
    c.arc(x + dx * s, y + dy * s, r * s, 0, TAU);
  }
  c.rect(x - 1.1 * s, y + 0.1 * s, 2.1 * s, 0.5 * s);
  c.fill();
};
export const star = (c: C, x: number, y: number, r: number, color: string, turn = 0) => {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  signPath(c, 'star', r);
  c.fillStyle = color;
  c.fill();
  c.restore();
};

/** a wooden, metal or sugar plank with a shadow on the wall */
export function plank(c: C, r: SceneRow, w: number, look: { top: string; a: string; b: string; line: string; edge?: (c: C, x0: number, x1: number, y: number, h: number) => void }) {
  const h = w * 0.24;
  const x0 = r.x0 - w * 0.08;
  const x1 = r.x1 + w * 0.08;
  const g = c.createLinearGradient(0, r.y + h, 0, r.y + h + w * 0.42);
  g.addColorStop(0, 'rgba(50,20,70,.26)');
  g.addColorStop(1, 'rgba(50,20,70,0)');
  c.fillStyle = g;
  c.fillRect(x0 + w * 0.12, r.y + h, x1 - x0 - w * 0.24, w * 0.42);
  look.edge?.(c, x0, x1, r.y, h);
  box(c, x0, r.y - w * 0.08, x1 - x0, h + w * 0.08, w * 0.12, down(c, r.y - w * 0.08, r.y + h, look.top, look.a, look.b));
  c.strokeStyle = look.line;
  c.lineWidth = Math.max(1.2, w * 0.04);
  c.stroke();
  c.fillStyle = 'rgba(255,255,255,.55)';
  c.fillRect(x0 + w * 0.14, r.y - w * 0.035, x1 - x0 - w * 0.28, Math.max(1, w * 0.035));
}
/** everything stands in a counter at the bottom, where the cat sits */
export function counter(c: C, W: number, H: number, y: number, a: string, b: string, line: string) {
  c.fillStyle = down(c, y, H, a, b);
  c.fillRect(0, y, W, H - y);
  c.fillStyle = 'rgba(255,255,255,.5)';
  c.fillRect(0, y, W, 3);
  c.fillStyle = line;
  c.fillRect(0, y - 2, W, 2);
}
