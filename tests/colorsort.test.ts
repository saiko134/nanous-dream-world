/** Color Sort: the rules of pouring, the 250 mixes and storing a game halfway. */
import { describe, expect, test } from 'vitest';
import { levelCount, levelName } from '../src/config/games';
import { Sort, isDone, topRun, type Tube, type TubeDef } from '../src/games/colorsort/logic';
import { SORT_COUNT, recipe, sortLevel } from '../src/games/colorsort/levels';
import { canGoOn, solve } from '../src/games/colorsort/solver';
import { WISH_KINDS, isWish, judge, makeWish, nextWish, readWish } from '../src/games/colorsort/wishes';
import { PAINTINGS } from '../src/games/colorsort/paintings';
import { colorsOf } from '../src/games/colorsort/paintArt';
import { SPOTS } from '../src/games/colorsort/spots';
import { ART_AT, ART_COUNT, ART_WORLDS, WISH_LEVELS, artFlag, artOf, levelOfArt, painted, roomFlag, roomsReady, starFlag, starsIn, wishCoins } from '../src/games/colorsort/special';
import { COLORS, SETS } from '../src/games/colorsort/palette';
import { PREVIEW_FILMS } from '../src/games/colorsort/SortPreview';
import { mulberry32 } from '../src/core/util';
import { careless, wishful } from './sortPlayer';

const tube = (units: number[], more: Partial<TubeDef> = {}): TubeDef => ({ units, cap: 4, ...more });
const all = Array.from({ length: SORT_COUNT }, (_, i) => i);

describe('pouring', () => {
  test('everything of the top colour goes along, as far as it fits', () => {
    const g = new Sort([tube([1, 2, 2, 2]), tube([1, 1, 1, 2]), tube([])]);
    expect(g.pour(1, 2)).toMatchObject({ n: 1, color: 2 });
    expect(g.pour(0, 2)).toMatchObject({ n: 3, color: 2 });
    expect(isDone(g.tubes[2])).toBe(true);
    expect(g.pour(0, 1)).toMatchObject({ n: 1 });
    expect(g.solved).toBe(true);
    expect(g.finished).toBe(2);
  });

  test('only on its own colour, never out of an empty or a finished tube', () => {
    const g = new Sort([tube([1, 1, 1, 1]), tube([2, 2, 3]), tube([3, 3, 2]), tube([])]);
    expect(g.fits(0, 3)).toBe(0); // finished
    expect(g.fits(3, 1)).toBe(0); // empty
    expect(g.fits(1, 2)).toBe(0); // another colour
    expect(g.fits(1, 1)).toBe(0); // itself
    expect(g.pour(1, 2)).toBeNull();
    expect(g.history).toHaveLength(0);
    expect(g.fits(1, 3)).toBe(1);
  });

  test('part of it stays behind when the other tube is nearly full', () => {
    const g = new Sort([tube([3, 2, 2, 2]), tube([1, 1, 2]), tube([])]);
    expect(g.pour(0, 1)).toMatchObject({ n: 1 });
    expect(g.tubes[0].units).toEqual([3, 2, 2]);
    expect(topRun(g.tubes[0])).toBe(2);
  });

  test('a collar takes one colour only', () => {
    const g = new Sort([tube([1, 1, 2, 2]), tube([2, 2, 1, 1]), tube([], { only: 1 }), tube([])]);
    expect(g.fits(0, 2)).toBe(0);
    expect(g.fits(1, 2)).toBe(2);
  });

  test('a sleeping tube does nothing until enough tubes are finished', () => {
    const g = new Sort([tube([1, 1, 1]), tube([2, 2, 2, 1]), tube([2, 3, 3, 3]), tube([], { sleep: 1 }), tube([3])]);
    expect(g.fits(1, 3)).toBe(0);
    g.pour(1, 0);
    expect(g.asleep(3)).toBe(false);
    expect(g.fits(1, 3)).toBe(3);
    // taking that back puts it to sleep again
    g.undo();
    expect(g.asleep(3)).toBe(true);
  });

  test('secret layers show themselves once they are on top, and stay known after an undo', () => {
    const g = new Sort([tube([1, 2, 2, 1], { secret: 3 }), tube([]), tube([])]);
    expect(topRun(g.tubes[0])).toBe(1);
    g.pour(0, 1);
    expect(g.tubes[0].secret).toBe(1); // the two of the same colour show up together
    g.undo();
    expect(g.tubes[0].units).toEqual([1, 2, 2, 1]);
    expect(g.tubes[0].secret).toBe(1);
    expect(g.helped).toBe(true);
    // what is one with the top is no secret either
    expect(new Sort([tube([1, 2, 2, 2], { secret: 2 })]).tubes[0].secret).toBe(1);
  });

  test('a little bottle is a place to put things, not a tube to finish', () => {
    const g = new Sort([tube([1, 1, 2, 2]), tube([2, 2, 1, 1]), { units: [], cap: 2 }, { units: [], cap: 2 }]);
    g.pour(0, 2);
    expect(isDone(g.tubes[2])).toBe(false);
    expect(g.canTake(2)).toBe(true);
    expect(g.solved).toBe(false);
    g.pour(1, 0);
    g.pour(2, 1);
    expect(g.solved).toBe(true);
  });

  test('the mixing cup takes every colour, and never counts as a finished tube', () => {
    const g = new Sort([tube([1, 1, 2, 2]), tube([2, 2, 1, 1]), tube([], { cup: true })]);
    expect(g.pour(0, 2)).toMatchObject({ n: 2, color: 2 });
    expect(g.pour(1, 2)).toMatchObject({ n: 2, color: 1 }); // on top of another colour
    expect(g.tubes[2].units).toEqual([2, 2, 1, 1]);
    expect(isDone(g.tubes[2])).toBe(false);
    g.pour(2, 0);
    g.pour(2, 1);
    expect(g.solved).toBe(true);
    // even with one colour it stays open
    const h = new Sort([tube([1, 1, 1, 1], { cup: true }), tube([])]);
    expect(isDone(h.tubes[0])).toBe(false);
    expect(h.fits(0, 1)).toBe(4);
  });

  test('one extra tube per level', () => {
    const g = new Sort([tube([1, 2, 1, 2]), tube([2, 1, 2, 1])]);
    expect(g.useful()).toHaveLength(0);
    expect(g.addTube()).toBe(true);
    expect(g.addTube()).toBe(false);
    expect(g.helped).toBe(true);
    expect(g.useful().length).toBeGreaterThan(0);
  });
});

describe('the 250 mixes', () => {
  test('there is a name and a mix for every level', () => {
    expect(levelCount('colorsort')).toBe(250);
    expect(SORT_COUNT).toBe(250);
    expect(new Set(all.map((i) => levelName('colorsort', i))).size).toBe(250);
  });

  test('every colour comes to exactly one full tube, nothing is finished at the start', () => {
    for (const i of all) {
      const l = sortLevel(i);
      const n = new Map<number, number>();
      for (const t of l.tubes) for (const c of t.units) n.set(c, (n.get(c) ?? 0) + 1);
      expect(n.size, `level ${i + 1}`).toBe(l.colors);
      for (const [c, k] of n) {
        expect(k, `level ${i + 1}`).toBe(l.cap);
        expect(COLORS[c], `level ${i + 1}`).toBeDefined();
      }
      for (const t of l.tubes) expect(t.units.length, `level ${i + 1}`).toBeLessThanOrEqual(t.cap);
      const g = new Sort(l.tubes);
      expect(g.finished, `level ${i + 1}`).toBe(0);
      expect(g.goal, `level ${i + 1}`).toBe(l.colors);
      // a sleeper always wakes up
      for (const t of l.tubes) expect(t.sleep ?? 0, `level ${i + 1}`).toBeLessThan(l.colors);
    }
  });

  test('no two levels are alike', () => {
    expect(new Set(all.map((i) => JSON.stringify(sortLevel(i).tubes))).size).toBe(250);
  });

  test.each([0, 1, 2, 3, 4])(
    'every level can be solved within its move goal, by the rules of the game (part %i of 0-4)',
    (part) => {
      for (const i of all.slice(part * 50, part * 50 + 50)) {
        const l = sortLevel(i);
        const way = [2, 1.6, 1.3].map((k) => solve(new Sort(l.tubes).tubes, 60_000, k).moves).filter((m) => m && m.length <= l.par)[0];
        expect(way, `level ${i + 1}`).toBeTruthy();
        const g = new Sort(l.tubes);
        for (const [a, b] of way!) expect(g.pour(a, b), `level ${i + 1}`).not.toBeNull();
        expect(g.solved, `level ${i + 1}`).toBe(true);
        expect(g.history.length, `level ${i + 1}`).toBeLessThanOrEqual(l.par);
      }
    },
    120_000,
  );

  test('it grows harder for three worlds, and then stays as it is', () => {
    const wins = (from: number, to: number) => {
      let n = 0;
      let won = 0;
      for (let i = from; i < to; i++) for (let k = 0; k < 24; k++, n++) if (careless(sortLevel(i).tubes, mulberry32(i * 31 + k)).won) won++;
      return won / n;
    };
    const [a, b, c] = [wins(0, 20), wins(20, 40), wins(40, 60)];
    expect(a).toBeGreaterThan(0.65);
    expect(b).toBeLessThan(a);
    expect(c).toBeLessThan(b);
    // from level 61 on: never as hard as level 80 used to be (0.3), never a walkover
    for (let k = 60; k < 250; k += 10) {
      const w = wins(k, k + 10);
      expect(w, `levels ${k + 1} to ${k + 10}`).toBeGreaterThan(0.5);
      expect(w, `levels ${k + 1} to ${k + 10}`).toBeLessThan(0.88);
    }
  }, 60_000);

  test('no level after 60 is a wall', () => {
    for (let i = 60; i < 250; i++) {
      let won = 0;
      for (let k = 0; k < 40; k++) if (careless(sortLevel(i).tubes, mulberry32(i * 77 + k)).won) won++;
      expect(won / 40, `level ${i + 1}`).toBeGreaterThan(0.25);
    }
  }, 60_000);

  test('from the fourth world on, something else is going on nearly every time', () => {
    for (let w = 3; w < 10; w++) {
      const levels = all.slice(w * 25, w * 25 + 25).map(sortLevel);
      const kind = (l: (typeof levels)[number]) => (l.art >= 0 ? 'art' : [l.wishes && 'wish', l.tubes.some((t) => t.cup) && 'cup', l.cap !== 4 && `cap ${l.cap}`].filter(Boolean).join(' ') || 'plain');
      const kinds = levels.map(kind);
      expect(new Set(kinds).size, `world ${w + 1}`).toBeGreaterThanOrEqual(5);
      // never the same idea twice in a row
      kinds.forEach((k, i) => i && k !== 'plain' && expect(`${i}: ${k}`).not.toBe(`${i}: ${kinds[i - 1]}`));
      expect(kinds.filter((k) => k === 'art')).toHaveLength(ART_AT.length);
    }
    // every world brings a filling the ones before did not have
    const seen = new Set<string>();
    for (let w = 0; w < 10; w++) {
      const fresh = all
        .slice(w * 25, w * 25 + 25)
        .map((i) => sortLevel(i).material)
        .filter((m) => !seen.has(m));
      if (w === 0 || w > 2) expect(fresh.length, `world ${w + 1}`).toBeGreaterThan(0);
      fresh.forEach((m) => seen.add(m));
    }
  });

  test('all three materials and every idea turn up early', () => {
    const first = all.slice(0, 25).map(recipe);
    expect(new Set(first.slice(0, 3).map((r) => r.material)).size).toBe(3);
    expect(first.some((r) => r.secret)).toBe(true);
    expect(first.some((r) => r.cap === 5)).toBe(true);
    for (const k of ['b', 'r', '1'])
      expect(
        first.some((r) => r.spare.includes(k)),
        k,
      ).toBe(true);
  });

  test('every set of colours holds each colour once', () => {
    for (const set of SETS) expect(new Set(set).size).toBe(set.length);
  });
});

describe('paintings', () => {
  test('every painting has a level of its own, and that level has its colours', () => {
    expect(PAINTINGS).toHaveLength(ART_COUNT);
    expect(new Set(PAINTINGS.map((p) => p.name)).size).toBe(ART_COUNT);
    PAINTINGS.forEach((p, n) => {
      expect(artOf(levelOfArt(n)), p.name).toBe(n);
      const l = sortLevel(levelOfArt(n));
      expect(l.art).toBe(n);
      expect([...l.set].sort(), p.name).toEqual([...colorsOf(p)].sort());
      expect([...new Set(l.tubes.flatMap((t) => t.units))].sort(), p.name).toEqual([...colorsOf(p)].sort());
    });
    expect(all.filter((i) => artOf(i) >= 0)).toHaveLength(ART_COUNT);
    // and the paint of each lands somewhere on the canvas
    expect(SPOTS.map((s) => s.map((q) => q[0]))).toEqual(PAINTINGS.map(colorsOf));
    for (const [, x, y] of SPOTS.flat()) expect(Math.min(x, y, 100 - x, 100 - y)).toBeGreaterThan(1);
  });

  test('a room of the gallery pays once, when all four hang there', () => {
    const flags: Record<string, boolean> = {};
    for (let n = 0; n < 3; n++) flags[artFlag(n)] = true;
    expect(roomsReady(flags)).toEqual([]);
    flags[artFlag(3)] = true;
    expect(painted(flags)).toBe(4);
    expect(roomsReady(flags)).toEqual([0]);
    flags[roomFlag(0)] = true;
    expect(roomsReady(flags)).toEqual([]);
    for (let n = 0; n < ART_COUNT; n++) flags[artFlag(n)] = true;
    expect(roomsReady(flags)).toHaveLength(ART_WORLDS - 1);
  });
});

describe('wishes', () => {
  const levels = WISH_LEVELS.map(sortLevel);
  const wayOf = (l: (typeof levels)[number]) => solve(new Sort(l.tubes).tubes, 60_000, 1.6).moves!;
  const steps = (way: [number, number][]) => way.map(([from, to]) => ({ from, to }));

  test.each([false, true])('every wish can come true, and not by itself (gentle: %s)', (gentle) => {
    const seen = new Map<string, number>();
    let second = 0;
    const check = (l: (typeof levels)[number], turn: number, start: Tube[], way: [number, number][]) => {
      const w = nextWish(turn, start, way, l.index >= 100, gentle);
      if (!w) return null;
      seen.set(w.kind, (seen.get(w.kind) ?? 0) + 1);
      expect(judge(w, start, steps(way)).over, `level ${l.index + 1}: ${w.kind}`).toBe('yes');
      expect(judge(w, start, []).over).toBe('');
      // never something that is over after a pour or two
      for (const n of [1, 2]) expect(judge(w, start, steps(way.slice(0, n))).over, `level ${l.index + 1}: ${w.kind}`).toBe('');
      if (w.kind === 'order' || w.kind === 'spot') w.colors.forEach((c) => expect(l.set).toContain(c));
      if (w.tube >= 0) expect(w.tube).toBeLessThan(l.tubes.length);
      expect(isWish(JSON.parse(JSON.stringify(w)), start.length)).toBe(true);
      return w;
    };
    levels.forEach((l, k) => {
      const g = new Sort(l.tubes);
      const start = new Sort(l.tubes).tubes;
      const way = wayOf(l);
      const w = check(l, k, start, way)!;
      expect(w, `level ${l.index + 1}`).not.toBeNull();
      // and then he thinks of another one, if there is enough left to do
      for (const [a, b] of way) {
        g.pour(a, b);
        if (judge(w, start, g.history).over) break;
      }
      const rest = solve(g.tubes, 60_000, 1.6).moves!;
      if (check(l, k + 2, g.tubes, rest)) second++;
    });
    expect(second).toBeGreaterThan(levels.length * 0.7);
    // all five of them come by, none much more than the others
    expect([...seen.keys()].sort()).toEqual([...WISH_KINDS].sort());
    for (const [kind, n] of seen) expect(n, kind).toBeGreaterThanOrEqual(5);
  }, 60_000);

  test('they are about a tenth easier now, and no more than that', () => {
    const luck = { old: 0, now: 0 };
    let n = 0;
    levels.forEach((l, k) => {
      const start = new Sort(l.tubes).tubes;
      const way = wayOf(l);
      for (const turn of [k, k + 2]) {
        const [a, b] = [false, true].map((gentle) => nextWish(turn, start, way, l.index >= 100, gentle)!);
        expect(b.kind).toBe(a.kind);
        for (let t = 0; t < 14; t++, n++) {
          if (wishful(l.tubes, a, mulberry32(l.index * 97 + turn * 13 + t))) luck.old++;
          if (wishful(l.tubes, b, mulberry32(l.index * 97 + turn * 13 + t))) luck.now++;
        }
      }
    });
    expect(luck.now / luck.old).toBeGreaterThan(1.05);
    expect(luck.now / luck.old).toBeLessThan(1.16);
    // still a wish, not a present
    expect(luck.now / n).toBeLessThan(0.6);
  }, 60_000);

  test('a wish knows when it can no longer come true', () => {
    const l = sortLevel(WISH_LEVELS[8]);
    const start = new Sort(l.tubes).tubes;
    const way = wayOf(l);
    const order = makeWish('order', start, way)!;
    expect(judge({ ...order, colors: [...order.colors].reverse() }, start, steps(way)).over).toBe('no');
    const nap = { kind: 'nap' as const, colors: [], tube: way[0][0], goal: 2, pours: 0 };
    expect(judge(nap, start, steps(way.slice(0, 1))).over).toBe('no');
    const quick = makeWish('quick', start, way)!;
    expect(judge({ ...quick, pours: 3 }, start, steps(way.slice(0, 3)))).toMatchObject({ over: 'no', left: 0 });
    expect(judge(quick, start, steps(way.slice(0, 2))).left).toBe(quick.pours - 2);
    // a pour that is taken back never happened
    expect(judge(nap, start, []).over).toBe('');
  });

  test('a wish pays most the first time, and fills the jar once', () => {
    expect(wishCoins(0, true)).toBe(0);
    expect(wishCoins(2, true)).toBe(120);
    expect(wishCoins(2, false)).toBeGreaterThan(0);
    expect(wishCoins(2, false)).toBeLessThan(wishCoins(1, true));
    expect(starsIn({})).toBe(0);
    expect(starsIn({ [starFlag(WISH_LEVELS[0])]: true, [starFlag(WISH_LEVELS[3])]: true, [starFlag(5)]: true })).toBe(2);
    expect(new Set(WISH_LEVELS).size).toBe(WISH_LEVELS.length);
    expect([...WISH_LEVELS].sort((x, y) => x - y)).toEqual(WISH_LEVELS);
    // never at a painting: Dudley cannot wish and paint at once
    for (const i of WISH_LEVELS) expect(artOf(i)).toBe(-1);
  });
});

describe('storing', () => {
  test('the wish that was asked comes back too', () => {
    const l = sortLevel(76);
    const g = new Sort(l.tubes);
    const [a, b] = solve(g.tubes, 60_000, 1.6).moves![0];
    g.pour(a, b);
    const now = { kind: 'order', colors: [2, 1], tube: -1, goal: 2, pours: 0 };
    const saved = JSON.parse(JSON.stringify({ ...g.save(10), wish: { now, from: 1, asked: 1, got: 1 } }));
    expect(readWish(saved.wish, g)).toEqual({ now, from: 1, asked: 1, got: 1 });
    // what an older version wrote, or nonsense: he simply thinks of a new one
    for (const w of [[2, 1, 1], null, 'x', { now: { kind: 'cake' }, from: 9 }, { now, from: 99 }]) expect(readWish(w, g).now).toBeNull();
    expect(Sort.load(l.tubes, saved)!.tubes).toEqual(g.tubes);
  });

  test('a game goes on where it stopped', () => {
    const l = sortLevel(30);
    const g = new Sort(l.tubes);
    const way = solve(g.tubes, 60_000, 1.6).moves!;
    for (const [a, b] of way.slice(0, 5)) g.pour(a, b);
    g.undo();
    g.addTube();
    const back = Sort.load(l.tubes, JSON.parse(JSON.stringify(g.save(1234))))!;
    expect(back.tubes).toEqual(g.tubes);
    expect(back.helped).toBe(true);
    expect(back.extra).toBe(true);
    expect(back.undos).toBe(1);
  });

  test('something that does not belong to the level is thrown away', () => {
    const l = sortLevel(3);
    for (const bad of [null, 5, {}, { moves: 'x' }, { moves: [[0, 0]] }, { moves: [[99, 1]] }, { moves: [null] }]) expect(Sort.load(l.tubes, bad)).toBeNull();
  });
});

test('the films on the card of the game play to the end', () => {
  for (const f of PREVIEW_FILMS) {
    const g = new Sort(f.tubes.map((units) => ({ units: [...units], cap: 3 })));
    for (const [a, b] of f.way) expect(g.pour(a, b), f.material).not.toBeNull();
    expect(g.solved, f.material).toBe(true);
  }
});

describe('no more moves', () => {
  const T = (units: number[], more: Partial<TubeDef> = {}): TubeDef => ({ units, cap: 4, ...more });

  test('pouring back and forth is no move at all', () => {
    const g = new Sort([T([0, 0, 2, 1]), T([2, 0, 2, 1]), T([1, 2, 0, 1]), T([])]);
    // three times colour 1 on top: they can be joined
    expect(canGoOn(g.tubes)).toBe(true);
    // one of the three goes over and can come back, for ever; nothing ever comes together
    const stuck = new Sort([T([0, 1, 1, 1]), T([0, 0, 1]), T([2, 2, 2, 0]), T([2], { cap: 2 })]);
    expect(stuck.useful()).toEqual([[0, 1]]);
    expect(canGoOn(stuck.tubes)).toBe(false);
  });

  test('stuck means stuck: no level can still be solved from there, and whoever can go on, can', () => {
    let circles = 0;
    let none = 0;
    for (let i = 3; i < 250; i += 7) {
      const l = sortLevel(i);
      const r = mulberry32(i);
      const g = new Sort(l.tubes);
      for (let n = 0; n < 400 && !g.solved; n++) {
        const on = canGoOn(g.tubes, 20_000);
        const list = g.useful();
        if (!list.length) {
          expect(on).toBe(false);
          none++;
          break;
        }
        if (on === false) {
          circles++;
          const s = solve(g.tubes, 20_000, 1.6);
          expect(s.moves).toBeNull();
          expect(s.hopeless).toBe(true);
          break;
        }
        const [a, b] = list[Math.floor(r() * list.length)];
        g.pour(a, b);
      }
    }
    // both really happen when somebody just pours away
    expect(none + circles).toBeGreaterThan(10);
    expect(circles).toBeGreaterThan(3);
  });
});
