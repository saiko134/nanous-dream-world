import { beforeEach, describe, expect, it, test, vi } from 'vitest';

vi.hoisted(() => {
  // in the middle of a season
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.UTC(2027, 0, 5, 12));
  const m = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
});
import { STORY_MISSION, dayKey, missionsFor } from '../src/config/battlepass';
import { ACCESSORY_MAP } from '../src/config/cosmetics';
import { HOUSE_MAP } from '../src/config/furniture';
import { levelId } from '../src/config/games';
import { MISSION_TROPHIES, PATCH_COINS, PATCH_PRIZES, STORY_LENGTH, cleanCamp, freshCamp, isLit, waitingParcels, type CampState } from '../src/core/campaign';
import { totalTrophies, useGame } from '../src/core/store';
import { ROOMS, roomOf } from '../src/campaign/rooms';
import { MISSIONS } from '../src/campaign/data';
import { validateRoom } from '../src/games/dreamrooms/validate';

describe('the rooms of the story', () => {
  for (const [nr, def] of Object.entries(ROOMS))
    it(`mission ${nr}: everything fits, and it is as many things as promised`, () => {
      const n = roomOf(Number(nr)).slots.length;
      expect(validateRoom(def, 0, [n, n]).filter((i) => i.severity === 'error').map((i) => i.msg)).toEqual([]);
      expect(MISSIONS[Number(nr) - 1].goal).toContain(String(n));
    });
});

describe('how far you are, and what it brings', () => {
  const g = useGame.getState;
  const start = g();
  beforeEach(() => useGame.setState(start, true));
  const at = (done: number, more: Partial<CampState> = {}) => useGame.setState({ camp: { ...freshCamp(), done, day: dayKey(), ...more } });

  test('the lighthouse is lit by level ten in any game with levels, and stays lit', () => {
    const rec = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [levelId('colorsort', i), { completed: true }]));
    expect(isLit({}, freshCamp())).toBe(false);
    expect(isLit(rec(9), freshCamp())).toBe(false);
    expect(isLit(rec(10), freshCamp())).toBe(true);
    expect(isLit({}, { ...freshCamp(), done: 1 })).toBe(true);
  });

  test('missions come in order, pay once, and the first of the day pays double', () => {
    const before = g();
    expect(g().campDone(2).first).toBe(false);
    expect(g().camp.done).toBe(0);
    const a = g().campDone(1);
    expect(a).toMatchObject({ first: true, double: true, coins: 200, energy: 300, trophies: MISSION_TROPHIES });
    expect(g().coins - before.coins).toBe(200);
    expect(g().campDone(1)).toMatchObject({ first: false, coins: 0 });
    expect(g().campDone(2)).toMatchObject({ first: true, double: false, coins: 100 });
    expect(totalTrophies(g())).toBe(2 * MISSION_TROPHIES);
  });

  test('playing one mission finishes the mission of the day', () => {
    const day = dayKey();
    expect(missionsFor(day, false)).toHaveLength(3);
    expect(missionsFor(day, true).at(-1)).toBe(STORY_MISSION);
    g().campDone(1);
    expect(g().road.day.done).toContain(STORY_MISSION.id);
    expect(g().pass.day.done).toContain(STORY_MISSION.id);
  });

  test('a parcel at every knot, once, and never nothing', () => {
    at(50);
    expect(waitingParcels(g().camp)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (let n = 1; n <= 10; n++) {
      expect(g().campParcel(n), `parcel ${n}`).toBeTruthy();
      expect(g().campParcel(n)).toBeNull();
    }
    expect(waitingParcels(g().camp)).toEqual([]);
    expect(g().campParcel(11)).toBeNull();
  });

  test('a finished patch: something to wear, something for his house and coins, once', () => {
    at(50);
    for (const nr of [1, 2]) {
      const { wear, decor } = PATCH_PRIZES[nr];
      const coins = g().coins;
      expect(ACCESSORY_MAP[wear!], wear).toMatchObject({ price: null, from: 'story' });
      expect(HOUSE_MAP[decor!], decor).toMatchObject({ price: null });
      expect(g().campPatch(nr)).toEqual({ coins: PATCH_COINS, wear, decor });
      expect(g().ownedAccessories).toContain(wear);
      expect(g().home.owned).toContain(decor);
      expect(g().coins - coins).toBe(PATCH_COINS);
      expect(g().campPatch(nr)).toBeNull();
    }
    expect(g().campPatch(3)).toBeNull();
  });

  test('a broken save never breaks the story', () => {
    for (const raw of [null, 5, {}, { done: -4 }, { done: 'x', parcels: 7 }, { done: 9999, parcels: [1, 1, 'a', 99], seen: [0, 2], at: NaN }]) {
      const c = cleanCamp(raw);
      expect(c.done).toBeGreaterThanOrEqual(0);
      expect(c.done).toBeLessThanOrEqual(250);
      expect(c.parcels.every((n) => n > 0 && n <= 50)).toBe(true);
      expect(Number.isFinite(c.at)).toBe(true);
    }
  });

  test('the story is as long as the game says', () => {
    expect(MISSIONS).toHaveLength(STORY_LENGTH);
    expect(MISSIONS.every((m, i) => m.nr === i + 1)).toBe(true);
  });
});
