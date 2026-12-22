/**
 * Pixel-art pictures written as text: one character per jewel, '.' = empty.
 * Symmetric pictures only spell out their left half:
 *   'm' mirrors around the last column (odd width): "abc" → "abcba"
 *   'M' mirrors the whole row (even width):         "abc" → "abccba"
 * Colours come from a shared palette that each picture may extend.
 */
import type { Picture } from '../types';

export const BASE: Record<string, string> = {
  k: '#2b2140', // ink
  K: '#4a3d63', // soft ink
  w: '#ffffff',
  W: '#e6e0ef', // white shade
  x: '#fff6dc', // cream
  r: '#f0466b', // red
  R: '#b8274f',
  p: '#ff8fb8', // pink
  P: '#e2578f',
  q: '#ffd1e1', // blush
  o: '#ff9a3c', // orange
  O: '#d9661c',
  y: '#ffd84a', // yellow
  Y: '#e0a21c',
  l: '#fff3a8', // lemon
  g: '#5cc97a', // green
  G: '#2f9e5a',
  h: '#b6efa8', // mint
  b: '#5aa9ff', // blue
  B: '#2f6fd1',
  c: '#bfe6ff', // sky
  v: '#b79cff', // violet
  V: '#7b5cd6',
  u: '#e6dcff', // lavender
  n: '#c98b5a', // brown
  N: '#8a5a3c',
  t: '#f0cfa5', // tan
  a: '#a3abbd', // grey
  A: '#5d6478',
  s: '#dfe3ea', // silver
  e: '#3fd6c6', // teal
  E: '#1a8f8a',
  z: '#ffc44d', // gold
  Z: '#b8821c',
  m: '#ffc9a8', // peach
  f: '#8c1f3d', // wine
  d: '#1d3a6e', // navy
};

export type Mode = '' | 'm' | 'M';

export function sprite(name: string, rows: string[], mode: Mode = '', extra: Record<string, string> = {}): Picture {
  const pal = { ...BASE, ...extra };
  const full = rows.map((r) => {
    if (mode === 'm') return r + [...r.slice(0, -1)].reverse().join('');
    if (mode === 'M') return r + [...r].reverse().join('');
    return r;
  });
  const w = Math.max(...full.map((r) => r.length));
  const h = full.length;
  const palette: string[] = [];
  const index = new Map<string, number>();
  const cells = new Int16Array(w * h).fill(-1);
  full.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const col = pal[ch];
      if (!col) throw new Error(`${name}: unknown colour '${ch}' at ${x},${y}`);
      let k = index.get(col);
      if (k === undefined) {
        k = palette.length;
        palette.push(col);
        index.set(col, k);
      }
      cells[y * w + x] = k;
    }
  });
  return { name, w, h, palette, cells };
}
