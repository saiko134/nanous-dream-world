/** Twelve colours nobody mixes up, each with a sign of its own (Settings: symbols). */
export type Sign = 'heart' | 'sun' | 'star' | 'clover' | 'square' | 'drop' | 'ring' | 'diamond' | 'moon' | 'flower' | 'cross' | 'triangle';

import type { Material } from './materials';

export interface SortColor {
  name: string;
  /** light, normal, deep */
  hi: string;
  base: string;
  lo: string;
  sign: Sign;
}

export const COLORS: SortColor[] = [
  { name: 'strawberry', hi: '#ff8f9f', base: '#fb4163', lo: '#c21742', sign: 'heart' },
  { name: 'tangerine', hi: '#ffc078', base: '#ff8b22', lo: '#d15a00', sign: 'sun' },
  { name: 'lemon', hi: '#fff29a', base: '#ffd92e', lo: '#dba300', sign: 'star' },
  { name: 'lime', hi: '#d3f78c', base: '#93dc34', lo: '#5ba30c', sign: 'clover' },
  { name: 'emerald', hi: '#6cdc9f', base: '#18a65f', lo: '#0a6f40', sign: 'square' },
  { name: 'aqua', hi: '#b0fbf2', base: '#3bdcd2', lo: '#109b9c', sign: 'drop' },
  { name: 'sky', hi: '#a9dcff', base: '#4bb0ff', lo: '#1c78cf', sign: 'ring' },
  { name: 'blue', hi: '#8397ff', base: '#3650e3', lo: '#1d2da0', sign: 'diamond' },
  { name: 'grape', hi: '#c79cff', base: '#8c45e6', lo: '#5a1fb0', sign: 'moon' },
  { name: 'orchid', hi: '#ffd0ef', base: '#ff8fd8', lo: '#d9529f', sign: 'flower' },
  { name: 'cocoa', hi: '#c08a62', base: '#844a28', lo: '#54290f', sign: 'cross' },
  { name: 'milk', hi: '#ffffff', base: '#f6eee0', lo: '#c9b79d', sign: 'triangle' },
];

/**
 * White looks like empty glass in some fillings, so there it is something you
 * can see from across the room: golden sand, silver glitter, vanilla syrup.
 */
const MILK: Partial<Record<Material, Partial<SortColor>>> = {
  sand: { name: 'caramel', hi: '#ffe9bd', base: '#d9ab6c', lo: '#94602c' },
  glitter: { name: 'silver', hi: '#f4f7ff', base: '#a3aec8', lo: '#5c6786' },
  syrup: { name: 'vanilla', hi: '#fff6dd', base: '#ecd3a4', lo: '#a9834b' },
  fizz: { name: 'vanilla', hi: '#fff6dd', base: '#ecd3a4', lo: '#a9834b' },
};
const MILK_AT = COLORS.findIndex((c) => c.name === 'milk');
/** what a colour looks like in this filling, and what it is called there */
export const colorIn = (m: Material, k: number): SortColor => (k === MILK_AT && MILK[m] ? { ...COLORS[k], ...MILK[m] } : COLORS[k]);

/** which colours stand well next to each other: the first ones differ most */
export const SETS: number[][] = [
  [0, 6, 2, 4, 8, 1, 9, 5, 11, 10, 7, 3],
  [9, 7, 3, 1, 5, 0, 11, 8, 2, 4, 10, 6],
  [8, 2, 5, 0, 3, 9, 7, 10, 1, 11, 6, 4],
  [1, 7, 11, 9, 4, 2, 8, 6, 0, 3, 5, 10],
  [6, 1, 4, 11, 0, 2, 8, 10, 9, 3, 7, 5],
  [5, 0, 2, 8, 10, 6, 9, 4, 1, 7, 11, 3],
  [3, 9, 6, 10, 2, 7, 0, 11, 5, 1, 8, 4],
];

/** Draws the sign in a box of 2 × 2 around 0,0 (fill it yourself). */
export function signPath(c: CanvasRenderingContext2D, s: Sign, r: number) {
  c.beginPath();
  const star = (n: number, inner: number, turn = -Math.PI / 2) => {
    for (let i = 0; i < n * 2; i++) {
      const a = turn + (i * Math.PI) / n;
      const q = i % 2 ? r * inner : r;
      c.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    c.closePath();
  };
  const petals = (n: number, at: number, size: number, turn = 0) => {
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * Math.PI * 2;
      c.moveTo(Math.cos(a) * r * at + r * size, Math.sin(a) * r * at);
      c.arc(Math.cos(a) * r * at, Math.sin(a) * r * at, r * size, 0, 7);
    }
  };
  switch (s) {
    case 'heart':
      c.moveTo(0, r * 0.95);
      c.bezierCurveTo(-r * 1.5, r * 0.1, -r * 0.95, -r * 1.05, 0, -r * 0.4);
      c.bezierCurveTo(r * 0.95, -r * 1.05, r * 1.5, r * 0.1, 0, r * 0.95);
      break;
    case 'sun':
      star(8, 0.62);
      break;
    case 'star':
      star(5, 0.46);
      break;
    case 'clover':
      petals(3, 0.46, 0.44, -Math.PI / 2);
      c.rect(-r * 0.12, 0, r * 0.24, r * 0.95);
      break;
    case 'square':
      c.roundRect(-r * 0.78, -r * 0.78, r * 1.56, r * 1.56, r * 0.3);
      break;
    case 'drop':
      c.moveTo(0, -r);
      c.bezierCurveTo(r * 0.5, -r * 0.35, r * 0.78, 0, r * 0.78, r * 0.3);
      c.arc(0, r * 0.28, r * 0.78, 0, Math.PI);
      c.bezierCurveTo(-r * 0.78, 0, -r * 0.5, -r * 0.35, 0, -r);
      break;
    case 'ring':
      c.arc(0, 0, r * 0.92, 0, 7);
      c.moveTo(r * 0.42, 0);
      c.arc(0, 0, r * 0.42, 0, Math.PI * 2, true);
      break;
    case 'diamond':
      c.moveTo(0, -r);
      c.lineTo(r * 0.76, 0);
      c.lineTo(0, r);
      c.lineTo(-r * 0.76, 0);
      c.closePath();
      break;
    case 'moon':
      c.arc(0, 0, r * 0.92, 0.65, Math.PI * 2 - 0.65);
      c.arc(r * 0.5, 0, r * 0.62, Math.PI * 2 - 1.1, 1.1, true);
      c.closePath();
      break;
    case 'flower':
      petals(5, 0.55, 0.4, -Math.PI / 2);
      c.moveTo(r * 0.4, 0);
      c.arc(0, 0, r * 0.4, 0, 7);
      break;
    case 'cross':
      c.roundRect(-r * 0.3, -r * 0.9, r * 0.6, r * 1.8, r * 0.18);
      c.roundRect(-r * 0.9, -r * 0.3, r * 1.8, r * 0.6, r * 0.18);
      break;
    case 'triangle':
      c.moveTo(0, -r * 0.88);
      c.lineTo(r * 0.95, r * 0.74);
      c.lineTo(-r * 0.95, r * 0.74);
      c.closePath();
      break;
  }
}
