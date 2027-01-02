/** Old saves (five levels per world) keep their progress after the worlds grew to 25. */
import { describe, expect, test } from 'vitest';
import { isLevelUnlocked, migrateLevelId, migrateLevelIndex, migrateSave, nextLevelIndex, SAVE_VERSION, type LevelRecord, type SaveState } from '../src/core/store';
import { levelName, levelOfId } from '../src/config/games';

const rec = (trophies: number): LevelRecord => ({ completed: true, trophies, challenges: [true, false], plays: 1 });

describe('save migration', () => {
  test('old levels open their (bigger) world in the same order', () => {
    expect(migrateLevelIndex('dreamrooms', 0)).toBe(0);
    expect(migrateLevelIndex('dreamrooms', 4)).toBe(4);
    expect(migrateLevelIndex('dreamrooms', 5)).toBe(25);
    expect(migrateLevelIndex('dreamrooms', 23)).toBe(103);
    // the Dream Mansion stays the grand finale
    expect(migrateLevelIndex('dreamrooms', 24)).toBe(124);
    expect(levelName('dreamrooms', 124)).toBe("Nanou's Dream Mansion");
  });

  test('ids keep pointing at the same room', () => {
    expect(migrateLevelId('dr-006')).toBe('dr-026');
    expect(migrateLevelId('dr-025')).toBe('dr-125');
    expect(migrateLevelId('nonsense')).toBe('nonsense');
  });

  test('records and background move along; new saves are untouched', () => {
    const old = {
      records: { 'dr-001': rec(35), 'dr-006': rec(40) },
      profileBackground: 'dr-006',
    };
    const m = migrateSave(old, 1);
    expect(Object.keys(m.records!).sort()).toEqual(['dr-001', 'dr-026']);
    expect(m.records!['dr-026'].trophies).toBe(40);
    expect(m.profileBackground).toBe('dr-026');
    expect(m.saveVersion).toBe(SAVE_VERSION);
    // running it again on a current save changes nothing
    expect(migrateSave(m, SAVE_VERSION).records).toEqual(m.records);
  });

  test('Jewel Dreams is gone: its levels, trophies, picture and star leave, the rest stays', () => {
    const old = { records: { 'dr-001': rec(35), 'jd-001': rec(40), 'jd-125': rec(30), 'cs-004': rec(30) }, featuredArt: 'jd-001', favs: ['jeweldreams', 'colorsort'], stats: { gemsPlaced: 900, objectsPlaced: 12 }, coins: 77 } as unknown as Partial<SaveState>;
    const m = migrateSave(old, 3);
    expect(Object.keys(m.records!).sort()).toEqual(['cs-004', 'dr-001']);
    expect(m.favs).toEqual(['colorsort']);
    expect(m).not.toHaveProperty('featuredArt');
    expect(m.stats).toEqual({ objectsPlaced: 12 });
    expect(m.coins).toBe(77);
    // from the very first version it works in one go
    expect(Object.keys(migrateSave({ records: { 'jd-006': rec(30), 'dr-006': rec(30) } }, 1).records!)).toEqual(['dr-026']);
  });

  test('outfits nobody paid for go back to the shop; bought ones stay', () => {
    const stats = { purchases: 0, coinsEarned: 300 } as SaveState['stats'];
    // never bought anything: Dreamer came out of the blue
    const gift = migrateSave({ ownedSkins: ['original', 'dreamer'], equippedSkin: 'dreamer', newItems: ['dreamer', 'kaboom'], coins: 500, stats }, 2);
    expect(gift.ownedSkins).toEqual(['original']);
    expect(gift.equippedSkin).toBe('original');
    expect(gift.newItems).toEqual(['kaboom']);
    // spent 700 coins on it
    const bought = migrateSave({ ownedSkins: ['original', 'dreamer'], equippedSkin: 'dreamer', coins: 100, stats: { ...stats, purchases: 1, coinsEarned: 5000 } }, 2);
    expect(bought.ownedSkins).toContain('dreamer');
    expect(bought.equippedSkin).toBe('dreamer');
    // the pass and the shop are never touched, and it happens only once
    expect(migrateSave({ ownedSkins: ['original', 'royal', 'crimsonHex'], coins: 0, stats }, 2).ownedSkins).toEqual(['original', 'royal', 'crimsonHex']);
    expect(migrateSave({ ownedSkins: ['original', 'dreamer'], coins: 500, stats }, SAVE_VERSION).ownedSkins).toContain('dreamer');
  });

  test('Dudley Golf takes the place of Dream Rooms, and nothing that was earned is lost', () => {
    const records = { 'dr-001': rec(35), 'dr-125': rec(40), 'cs-004': rec(30) };
    const m = migrateSave({ records, favs: ['dreamrooms', 'colorsort'] as unknown as SaveState['favs'], profileBackground: 'dr-125', coins: 12 }, 4);
    expect(m.records).toEqual(records);
    expect(m.favs).toEqual(['pawgolf', 'colorsort']);
    expect([m.profileBackground, m.coins]).toEqual(['dr-125', 12]);
    expect(levelOfId('dr-125')).toEqual({ game: 'dreamrooms', index: 124 });
    expect(levelOfId('pg-001')).toEqual({ game: 'pawgolf', index: 0 });
    for (const odd of [null, '', 'xx-001', 'pg-1']) expect(levelOfId(odd)).toBeNull();
  });

  test('finished levels stay playable; the new ones come next', () => {
    const m = migrateSave({ records: { 'dr-001': rec(30), 'dr-002': rec(30), 'dr-006': rec(30), 'dr-025': rec(40) } }, 1);
    const s = { records: m.records! };
    expect(isLevelUnlocked(s, 'dreamrooms', 2)).toBe(true); // right after the last finished one
    expect(isLevelUnlocked(s, 'dreamrooms', 3)).toBe(false);
    expect(isLevelUnlocked(s, 'dreamrooms', 25)).toBe(true); // old level 6, finished
    expect(isLevelUnlocked(s, 'dreamrooms', 124)).toBe(true); // the Mansion, finished
    expect(nextLevelIndex(s, 'dreamrooms')).toBe(2);
  });
});
