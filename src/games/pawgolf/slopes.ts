/** Small sums for the shape of the land. */
import type { P } from './physics';

export const UP = Math.PI / 2;
export const LEFT = Math.PI;
/** from 0 at `a` to 1 at `b`, without corners */
export const ease = (v: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const line = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
/** a round hill (or a bowl, when it is negative) */
export const hill = (x: number, z: number, [cx, cz]: P, r: number, h: number) => {
  const d = Math.hypot(x - cx, z - cz) / r;
  return d >= 1 ? 0 : h * (0.5 + 0.5 * Math.cos(d * Math.PI));
};
