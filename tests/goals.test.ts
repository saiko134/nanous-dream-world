/** For who wants it all: which stars there are, and which ones are still missing. */
import { describe, expect, test, vi } from 'vitest';
import { GAMES, levelCount, levelId, type LevelGameId } from '../src/config/games';
import { FURNITURE, FURN_MAP } from '../src/config/furniture';
import { freshHome } from '../src/core/care';
import { cupboard } from '../src/core/layout';
import { goalsOf, percent, stateOf, tally } from '../src/core/goals';
import { ART_COUNT, WISH_LEVELS, artFlag, levelOfArt, starFlag } from '../src/games/colorsort/special';
import { kindsOf, matches } from '../src/home/Cupboard';

vi.hoisted(() => {
  (globalThis as any).localStorage = { getItem: () => null, setItem: () => undefined, removeItem: () => undefined };
});
const LEVEL_GAMES: LevelGameId[] = ['dreamrooms', 'fridgedreams', 'colorsort'];
const rec = (a: boolean, b: boolean) => ({ completed: true, trophies: 30, challenges: [a, b] as [boolean, boolean], plays: 1 });
const played = (game: LevelGameId, n: number, a = true, b = true) => Object.fromEntries(Array.from({ length: n }, (_, i) => [levelId(game, i), rec(a, b)]));

describe('all the stars', () => {
  test('every level has three, and nobody begins with one', () => {
    for (const g of LEVEL_GAMES) {
      const t = tally({ records: {}, flags: {} }, g);
      expect(t.levels.length).toBe(levelCount(g));
      expect(t.of).toBe(levelCount(g) * 3 + (g === 'colorsort' ? WISH_LEVELS.length + ART_COUNT : g === 'fridgedreams' ? 50 : 0));
      expect([t.stars, t.missing.length, percent(t)]).toEqual([0, 0, 0]);
    }
  });
  test('a finished level says what it still holds', () => {
    const s = { records: { [levelId('dreamrooms', 4)]: rec(true, false) }, flags: {} };
    const goals = goalsOf(s, 'dreamrooms', 4);
    expect(goals.map((g) => g.got)).toEqual([true, true, false]);
    expect(stateOf(goals)).toBe('part');
    expect(tally(s, 'dreamrooms').missing).toEqual([4]);
    expect(stateOf(goalsOf(s, 'dreamrooms', 5))).toBe('open');
  });
  test('a wish and a painting count as well', () => {
    const wish = WISH_LEVELS[0];
    const art = levelOfArt(0);
    const records = { [levelId('colorsort', wish)]: rec(true, true), [levelId('colorsort', art)]: rec(true, true) };
    expect(tally({ records, flags: {} }, 'colorsort').missing).toEqual([wish, art]);
    expect(goalsOf({ records, flags: {} }, 'colorsort', wish)[3].kind).toBe('wish');
    expect(goalsOf({ records, flags: {} }, 'colorsort', art)[3].kind).toBe('art');
    expect(tally({ records, flags: { [starFlag(wish)]: true, [artFlag(0)]: true } }, 'colorsort').missing).toEqual([]);
  });
  test('it is only 100% when it is really everything', () => {
    const records = played('dreamrooms', levelCount('dreamrooms'));
    expect(percent(tally({ records, flags: {} }, 'dreamrooms'))).toBe(100);
    const last = levelId('dreamrooms', 7);
    expect(percent(tally({ records: { ...records, [last]: rec(true, false) }, flags: {} }, 'dreamrooms'))).toBe(99);
  });
  test('the worlds add up to the whole game', () => {
    const s = { records: played('colorsort', 61, true, false), flags: {} };
    const parts = GAMES.colorsort.worlds.map((w) => tally(s, 'colorsort', w.index * 25, w.index * 25 + w.levels.length));
    const all = tally(s, 'colorsort');
    expect(parts.reduce((n, t) => n + t.stars, 0)).toBe(all.stars);
    expect(parts.reduce((n, t) => n + t.of, 0)).toBe(all.of);
    expect(parts.flatMap((t) => t.missing)).toEqual(all.missing);
  });
});

describe("choosing things for Dudley's house", () => {
  const home = { ...freshHome(0), owned: FURNITURE.map((f) => f.id) };
  test('everything in the cupboard is in exactly one kind', () => {
    const list = cupboard(home);
    const kinds = kindsOf(list);
    expect(kinds.flatMap((k) => k.list.map((x) => x.id)).sort()).toEqual(list.map((x) => x.id).sort());
    expect(kinds.every((k) => k.list.length > 0)).toBe(true);
    expect(kindsOf([])).toEqual([]);
  });
  test('you find a thing by its name and by its kind', () => {
    expect(matches('floorLamp', 'LAMP')).toBe(true);
    expect(matches('floorLamp', ' lamp  floor ')).toBe(true);
    expect(matches('floorLamp', 'lights')).toBe(true);
    expect(matches('floorLamp', 'sofa')).toBe(false);
    for (const f of FURNITURE) expect(matches(f.id, FURN_MAP[f.id].name), f.id).toBe(true);
  });
});
