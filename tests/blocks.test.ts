/** Dream Blocks: the rules, fair dealing, and the trophy balance with the level games. */
import { describe, expect, test } from 'vitest';
import { Blocks, N, SHAPES, botMove, drop, fits, linePoints, solvable, type BlocksSave } from '../src/games/dreamblocks/logic';
import { ENDLESS_MAX_TROPHIES, POINTS_PER_TROPHY, blocksTrophies } from '../src/config/rewards';
import { MOON_ON } from '../src/config/seasons';
import { mulberry32 } from '../src/core/util';

const one = (g: Blocks, h: number, id: number) => (g.hand[h] = { shape: id, color: 1, treat: -1 });
const shapeOf = (rows: string) => SHAPES.find((s) => s.rows.map((r) => Array.from({ length: s.w }, (_, x) => ((r >> x) & 1 ? 'X' : '.')).join('')).join('/') === rows)!.id;

function play(seed: number, slip: number, maxPieces = 4000) {
  const g = new Blocks(seed);
  const r = mulberry32(seed + 1);
  while (g.placed < maxPieces) {
    const m = botMove(g, r, slip);
    if (!m) {
      if (g.swipe()) continue;
      break;
    }
    g.place(m.hand, m.x, m.y);
  }
  return g;
}

describe('rules', () => {
  test('a full row and column dissolve together', () => {
    const g = new Blocks(1);
    for (let k = 0; k < N; k++) {
      if (k !== 3) g.cells[2 * N + k] = 0;
      if (k !== 2) g.cells[k * N + 3] = 0;
    }
    one(g, 0, shapeOf('X'));
    const r = g.place(0, 3, 2)!;
    expect(r.rows).toEqual([2]);
    expect(r.cols).toEqual([3]);
    expect(r.cleared.length).toBe(15);
    expect(r.allClear).toBe(true);
    expect(g.score).toBe(1 + linePoints(2, 1) + 300);
    expect(g.filled).toBe(0);
  });

  test('pieces cannot overlap or stick out', () => {
    const g = new Blocks(2);
    g.cells[0] = 1;
    one(g, 0, shapeOf('XX/XX'));
    expect(g.place(0, 0, 0)).toBeNull();
    expect(g.place(0, 7, 3)).toBeNull();
    expect(g.place(0, 1, 0)).not.toBeNull();
  });

  test('the streak multiplies, and fades after three quiet placements', () => {
    const g = new Blocks(3);
    const row = (y: number) => {
      for (let k = 0; k < N - 1; k++) g.cells[y * N + k] = 0;
      one(g, 0, shapeOf('X'));
      return g.place(0, 7, y)!;
    };
    g.cells[63] = 2; // keeps the board from being all clear
    expect(row(0).clearPoints).toBe(10);
    expect(row(0).clearPoints).toBe(20);
    expect(row(1).clearPoints).toBe(30);
    for (let k = 0; k < 3; k++) {
      one(g, 0, shapeOf('X'));
      g.place(0, k * 2, 4);
    }
    expect(g.streak).toBe(0);
  });

  test('the cat sweeps the two fullest neighbouring rows', () => {
    const g = new Blocks(4);
    for (const i of [8, 9, 10, 16, 17, 18, 19, 40, 41]) g.cells[i] = 3;
    expect(g.swipe()).toBeNull(); // asleep
    g.meter = g.meterNeed;
    const s = g.swipe()!;
    expect(s.rows).toEqual([1, 2]);
    expect(s.cleared.length).toBe(7);
    expect(g.filled).toBe(2);
    expect(g.meter).toBe(0);
  });

  test('a saved game continues exactly where it was', () => {
    const a = play(77, 0.1, 40);
    const b = new Blocks(0, JSON.parse(JSON.stringify(a.save())) as BlocksSave);
    const ra = mulberry32(5);
    const rb = mulberry32(5);
    for (let k = 0; k < 20; k++) {
      const m = botMove(a, ra);
      const n = botMove(b, rb);
      expect(n).toEqual(m);
      if (!m) break;
      a.place(m.hand, m.x, m.y);
      b.place(m.hand, m.x, m.y);
    }
    expect(b.save()).toEqual(a.save());
  });
});

test('every hand can be put down completely', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const g = new Blocks(seed);
    const r = mulberry32(seed);
    for (let k = 0; k < 90; k++) {
      if (g.hand.every(Boolean)) expect(solvable(g.bits, g.hand.map((p) => SHAPES[p!.shape]))).toBe(true);
      const m = botMove(g, r, 0.3);
      if (!m) break;
      g.place(m.hand, m.x, m.y);
    }
  }
});

test('bit boards agree with the game', () => {
  const g = play(9, 0.2, 60);
  g.hand.forEach((p) => {
    if (!p) return;
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        expect(fits(g.bits, SHAPES[p.shape], x, y)).toBe(g.canPlace(p, x, y));
        if (g.canPlace(p, x, y)) {
          const l = g.linesFor(p, x, y);
          expect(drop(g.bits, SHAPES[p.shape], x, y).lines).toBe(l.rows.length + l.cols.length);
        }
      }
  });
});

describe('balance', () => {
  // people think for a while: they score roughly 310 points a minute (worked out from the totals of real players),
  // about nine pieces. How that compares to the other games: tests/trophies.test.ts
  const PLACEMENTS_PER_MIN = 9.5;

  test('the automatic player at the pace of a person scores what people score', () => {
    const rows = Array.from({ length: 24 }, (_, i) => play(100 + i, 0.14, 700));
    const points = rows.reduce((n, g) => n + g.score, 0);
    const pieces = rows.reduce((n, g) => n + g.placed, 0);
    const perMin = (points / pieces) * PLACEMENTS_PER_MIN;
    const sorted = rows.map((g) => g.score).sort((a, b) => a - b);
    if (process.env.SHOW) console.log(`points/min ${perMin.toFixed(0)} · median run ${sorted[12]} pts, ${rows.map((g) => g.placed).sort((a, b) => a - b)[12]} pieces · range ${sorted[0]}–${sorted[23]}`);
    expect(perMin).toBeGreaterThan(260);
    expect(perMin).toBeLessThan(360);
  });

  test('points go on for ever, trophies stop at the same maximum as the other games', () => {
    expect(blocksTrophies(0)).toBe(0);
    expect(blocksTrophies(POINTS_PER_TROPHY.dreamblocks * 12 + 1)).toBe(12);
    expect(blocksTrophies(1e12)).toBe(ENDLESS_MAX_TROPHIES);
    // twice as many since London 2027 began
    expect(ENDLESS_MAX_TROPHIES).toBe(MOON_ON ? 10_000 : 5000);
  });
});
