/** The hints that can be bought: whoever follows them always gets there, from any mess. */
import { describe, expect, it } from 'vitest';
import { Fridge } from '../src/games/fridgedreams/logic';
import { FRIDGE_COUNT, fridgeLevel } from '../src/games/fridgedreams/levels';
import { Helper, complete } from '../src/games/fridgedreams/help';
import { noteHolds } from '../src/games/fridgedreams/notes';
import { NOTE_LEVELS } from '../src/games/fridgedreams/noteList';
import { SORT_COUNT, sortLevel } from '../src/games/colorsort/levels';
import { Sort } from '../src/games/colorsort/logic';
import { wayOut } from '../src/games/colorsort/solver';
import { mulberry32 } from '../src/core/util';

/** does what the hint says; returns how many steps that took */
function follow(f: Fridge, max: number) {
  const h = new Helper(f);
  let slow = 0;
  for (let n = 0; n < max; n++) {
    if (f.done && (!f.level.note || noteHolds(f.level, f.spots))) return { steps: n, slow };
    if (!f.waiting.length && f.nextBasket()) continue;
    const t = performance.now();
    const q = h.next();
    slow = Math.max(slow, performance.now() - t);
    if (!q) break;
    if (!q.spot) expect(f.takeOut(q.i)).toBe(true);
    else {
      if (!f.spots[q.i] && f.turned[q.i] !== q.spot.turned) f.turn(q.i);
      expect(f.place(q.i, q.spot.bay, q.spot.x, q.spot.y), `level ${f.level.index + 1}: ${JSON.stringify(q)}`).toBe(true);
    }
  }
  return { steps: Infinity, slow };
}

/** puts things wherever they happen to fit */
function mess(f: Fridge, n: number, r: () => number) {
  for (let k = 0; k < n * 30 && n > 0; k++) {
    if (!f.waiting.length && !f.nextBasket()) return;
    const w = f.waiting;
    const i = w[Math.floor(r() * w.length)];
    if (r() < 0.5) f.turn(i);
    const bay = Math.floor(r() * f.level.bays.length);
    const b = f.level.bays[bay];
    if (f.place(i, bay, Math.floor(r() * b.w), Math.floor(r() * b.h))) n--;
  }
}

describe('Fridge Dreams', () => {
  it('from an empty fridge the hints pack it in one go', () => {
    for (let i = 0; i < FRIDGE_COUNT; i++) {
      const f = new Fridge(fridgeLevel(i));
      expect(follow(f, 200).steps, `level ${i + 1}`).toBeLessThan(200);
      expect(f.repacks, `level ${i + 1}`).toBe(0);
    }
  });

  it('also from any mess', () => {
    const r = mulberry32(5);
    let slow = 0;
    let moved = 0;
    for (let n = 0; n < FRIDGE_COUNT * 2; n++) {
      const i = n % FRIDGE_COUNT;
      const f = new Fridge(fridgeLevel(i));
      mess(f, 4 + Math.floor(r() * 14), r);
      const q = follow(f, 400);
      expect(q.steps, `level ${i + 1}`).toBeLessThan(400);
      slow = Math.max(slow, q.slow);
      moved += f.repacks;
    }
    // most of the mess can stay where it is
    if (process.env.SHOW) throw new Error(`slowest ${slow.toFixed(1)} ms, ${moved} moved`);
    expect(slow).toBeLessThan(400);
    expect(moved).toBeLessThan(FRIDGE_COUNT * 18);
  });

  it('and what Dudley asks on his note comes true, also when it went wrong first', () => {
    const r = mulberry32(8);
    let moved = 0;
    let slow = 0;
    for (const i of NOTE_LEVELS)
      for (let k = 0; k < 6; k++) {
        const f = new Fridge(fridgeLevel(i));
        mess(f, 3 + Math.floor(r() * 20), r);
        const q = follow(f, 500);
        expect(q.steps, `level ${i + 1}`).toBeLessThan(500);
        expect(noteHolds(f.level, f.spots), `level ${i + 1}`).toBe(true);
        moved += f.repacks;
        slow = Math.max(slow, q.slow);
      }
    if (process.env.SHOW) throw new Error(`${(moved / NOTE_LEVELS.length / 6).toFixed(1)} moved, slowest ${slow.toFixed(1)} ms`);
    expect(moved / NOTE_LEVELS.length / 6).toBeLessThan(18);
    expect(slow).toBeLessThan(500);
  });

  it('leaves alone what can stay', () => {
    const f = new Fridge(fridgeLevel(0));
    // the first thing in a place nobody planned
    const r = mulberry32(3);
    mess(f, 1, r);
    const way = complete(f);
    if (way) {
      follow(f, 100);
      expect(f.repacks).toBe(0);
    }
  });
});

describe('Color Sort', () => {
  it('there is a way to show from every start, and it is found at once', () => {
    let slow = 0;
    let over = 0;
    for (let i = 0; i < SORT_COUNT; i++) {
      const l = sortLevel(i);
      const g = new Sort(l.tubes);
      const t = performance.now();
      const way = wayOut(g.tubes).moves;
      slow = Math.max(slow, performance.now() - t);
      expect(way, `level ${i + 1}`).not.toBeNull();
      for (const [a, b] of way!) expect(g.pour(a, b), `level ${i + 1}`).not.toBeNull();
      expect(g.solved, `level ${i + 1}`).toBe(true);
      if (way!.length > l.par) over++;
    }
    if (process.env.SHOW) throw new Error(`slowest ${slow.toFixed(1)} ms, ${over} over the goal`);
    expect(slow).toBeLessThan(900);
    // whoever only follows the paw usually keeps both stars
    expect(over).toBeLessThan(SORT_COUNT * 0.1);
  });
});
