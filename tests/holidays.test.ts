import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.hoisted(() => {
  const m = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
});
import { BOSSES } from '../src/config/bosses';
import { COLLECTABLE } from '../src/config/collector';
import { ACCESSORIES, SKIN_MAP } from '../src/config/cosmetics';
import { BOSS_SUIT, FURN_MAP, PLUSHES, PLUSH_CHANCE, PLUSH_OF } from '../src/config/furniture';
import { TOYS } from '../src/config/home';
import { FINALE_COINS, HAT, HAT_FLAG, eveFlag, newYear } from '../src/config/newyear';
import { cleanHome, freshHome } from '../src/core/care';
import { allPlushes, beatBoss, hasPlush, plushCount } from '../src/core/plush';
import { useGame } from '../src/core/store';

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();

describe('old and new', () => {
  test('snow first, then the party, then the fireworks', () => {
    expect(newYear(at(2026, 12, 10))).toMatchObject({ snow: false, party: false, eve: false, soon: false });
    expect(newYear(at(2026, 12, 23))).toMatchObject({ snow: true, party: false, eve: false, soon: true, nights: 8, year: 2027 });
    expect(newYear(at(2026, 12, 30, 23))).toMatchObject({ party: true, eve: false, nights: 1 });
    expect(newYear(at(2026, 12, 31, 0))).toMatchObject({ party: true, eve: true, soon: false, year: 2027 });
    expect(newYear(at(2027, 1, 1, 5))).toMatchObject({ party: true, eve: true, year: 2027 });
    expect(newYear(at(2027, 1, 1, 6))).toMatchObject({ party: true, eve: false, soon: false });
    expect(newYear(at(2027, 1, 11))).toMatchObject({ snow: false, party: false });
    expect(newYear(at(2027, 6, 1))).toMatchObject({ snow: false, party: false, eve: false, soon: false });
    expect(newYear(at(2026, 12, 31)).midnight).toBe(at(2027, 1, 1, 0));
    expect(newYear(at(2027, 1, 1, 3)).midnight).toBe(at(2027, 1, 1, 0));
  });

  describe('the hat', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      useGame.setState({ flags: {}, ownedAccessories: [], newItems: [], coins: 0 });
      return () => void vi.useRealTimers();
    });
    test('only that evening, once, and never for sale', () => {
      expect(ACCESSORIES.find((a) => a.id === HAT)).toMatchObject({ price: null, from: 'newyear' });
      for (const [when, yes] of [
        [at(2026, 12, 30, 23), false],
        [at(2027, 1, 1, 7), false],
        [at(2027, 12, 31), false],
        [at(2026, 12, 31, 1), true],
      ] as const) {
        vi.setSystemTime(when);
        expect(useGame.getState().claimHat()).toBe(yes);
      }
      expect(useGame.getState().claimHat()).toBe(false);
      expect(useGame.getState()).toMatchObject({ ownedAccessories: [HAT], newItems: [HAT] });
      expect(useGame.getState().flags[HAT_FLAG]).toBe(true);
      expect(useGame.getState().flags[eveFlag(2027)]).toBeUndefined();
    });
    test('the grand finale pays once', () => {
      expect(useGame.getState().claimFinale(2027)).toBe(FINALE_COINS);
      expect(useGame.getState().claimFinale(2027)).toBe(0);
      expect(useGame.getState().coins).toBe(FINALE_COINS);
    });
  });
});

describe('the boss plushies', () => {
  test('every boss has one, and none of them is for sale', () => {
    expect(PLUSHES.map((p) => p.boss).sort()).toEqual([...BOSSES].sort());
    for (const p of PLUSHES) {
      expect(FURN_MAP[p.id]).toMatchObject({ price: null, cat: 'prize' });
      expect(p.name.length).toBeLessThan(23);
    }
    expect(SKIN_MAP[BOSS_SUIT].unlock).toEqual({ type: 'plush' });
    expect(COLLECTABLE).toBeGreaterThan(0);
  });

  test('the chance grows until he gives in', () => {
    PLUSH_CHANCE.forEach((c, i) => i && expect(c).toBeGreaterThan(PLUSH_CHANCE[i - 1]));
    expect(PLUSH_CHANCE.at(-1)).toBe(1);
    let h = freshHome();
    for (let i = 1; i < PLUSH_CHANCE.length; i++) {
      const r = beatBoss(h, 'moon', () => 0.999);
      expect(r.won).toBeNull();
      h = r.home;
      expect(h.tries.moon).toBe(i);
    }
    const r = beatBoss(h, 'moon', () => 0.999);
    expect(r.won).toBe(PLUSH_OF.moon.id);
    expect(hasPlush(r.home, 'moon')).toBe(true);
    expect(r.home.tries.moon).toBeUndefined();
    // one of each is enough
    expect(beatBoss(r.home, 'moon', () => 0)).toEqual({ home: r.home, won: null });
  });

  test('it takes a while: about three kills for one, on average', () => {
    let left = 1;
    let kills = 0;
    PLUSH_CHANCE.forEach((c, i) => {
      kills += left * c * (i + 1);
      left *= 1 - c;
    });
    expect(kills).toBeGreaterThan(2.5);
    expect(kills).toBeLessThan(3.6);
  });

  test('the save keeps the count, and nothing strange', () => {
    const h = cleanHome({ ...freshHome(), tries: { moon: 3, kraken: -2, duck: 'x', nobody: 4 } });
    expect(h.tries).toEqual({ moon: 3 });
    expect(cleanHome({ ...freshHome(), tries: undefined }).tries).toEqual({});
  });

  test('the outfit only for all six', () => {
    const base = freshHome();
    const five = { ...base, owned: [...base.owned, ...PLUSHES.slice(1).map((p) => p.id)] };
    useGame.setState({ home: five, ownedSkins: ['original'], newItems: [] });
    expect(plushCount(five)).toBe(5);
    expect(useGame.getState().claimBossSuit()).toBe(false);
    useGame.setState({ home: { ...five, owned: [...five.owned, PLUSHES[0].id] } });
    expect(allPlushes(useGame.getState().home)).toBe(true);
    expect(useGame.getState().claimBossSuit()).toBe(true);
    expect(useGame.getState().claimBossSuit()).toBe(false);
    expect(useGame.getState().ownedSkins).toEqual(['original', BOSS_SUIT]);
  });

  test('beating one in the game goes into the save', () => {
    useGame.setState({ home: { ...freshHome(), tries: { duck: PLUSH_CHANCE.length } } });
    expect(useGame.getState().beatBoss('duck')).toBe(PLUSH_OF.duck.id);
    expect(useGame.getState().home.owned).toContain(PLUSH_OF.duck.id);
    expect(TOYS.at(-1)!.id).toBe('boss');
  });
});
