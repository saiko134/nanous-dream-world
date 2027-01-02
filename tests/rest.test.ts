/** The battery: when the game comes to rest, and that the story is gone without leaving anything broken behind. */
import { describe, expect, test } from 'vitest';
import { REST, STILL, calmAfter } from '../src/core/rest';
import { Pace } from '../src/core/power';
import { ACCESSORY_MAP } from '../src/config/cosmetics';
import { PART_IDS, WEIGHT } from '../src/config/moon';
import { useGame, totalTrophies, type SaveState } from '../src/core/store';

describe('coming to rest', () => {
  test('first calmer, then still', () => {
    expect([0, REST - 1, REST, STILL - 1, STILL, 1e9].map(calmAfter)).toEqual([0, 0, 1, 1, 2, 2]);
  });

  test('the calm speeds come close on every screen, and are always a whole number of turns', () => {
    for (const hz of [50, 56, 60, 90, 120, 144]) {
      const p = new Pace();
      p.turn = 1000 / hz;
      for (const max of [30, 20]) expect(Math.abs(hz / p.skip(max) - max), `${max} on ${hz}`).toBeLessThanOrEqual(6);
      // (while somebody plays nothing changed)
      expect(hz / p.skip(60)).toBeGreaterThanOrEqual(45);
    }
  });
});

describe('a save from the version with the story', () => {
  const g = useGame.getState;
  const merge = useGame.persist.getOptions().merge!;
  const old = {
    profile: { id: '00000000-0000-4000-8000-000000000001', name: 'Mila', createdAt: 1 },
    coins: 4321,
    camp: { done: 50, day: '2027-01-01', parcels: [1, 2], prizes: [1, 2], seen: [1], at: 1 },
    ownedAccessories: ['glasses', 'mamasNeedle', 'marigoldShells'],
    equipped: { neck: 'mamasNeedle' },
    looks: [{ skin: 'original', accessories: { neck: 'marigoldShells' } }],
    newItems: ['mamasNeedle'],
    home: { ...g().home, owned: [...g().home.owned, 'stNest', 'stWeathercock'], stuff: [{ n: 99, id: 'stNest', r: 0, x: 0, y: 0, z: 0, t: 0 }] },
  } as unknown as SaveState;

  test('opens, keeps the coins, and only what came out of the story is gone', () => {
    const s = merge(old, g()) as SaveState;
    expect(s.coins).toBe(4321);
    expect(s.ownedAccessories.every((id) => id in ACCESSORY_MAP)).toBe(true);
    expect(s.ownedAccessories).not.toContain('mamasNeedle');
    expect(s.equipped.neck).toBeUndefined();
    expect(JSON.stringify([s.home, s.looks, s.newItems])).not.toMatch(/stNest|stWeathercock|mamasNeedle|marigoldShells/);
    expect(totalTrophies(s)).toBe(0);
  });

  test('the story is not part of the moon any more', () => {
    expect(PART_IDS).not.toContain('story');
    expect(PART_IDS.reduce((n, id) => n + WEIGHT[id], 0)).toBe(100);
  });
});
