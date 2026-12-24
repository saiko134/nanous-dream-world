/** Outfits to keep: only what is yours, never twice, and they travel along with a backup. */
import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.hoisted(() => {
  const m = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
});

import { MAX_LOOKS, SKINS, type SavedLook } from '../src/config/cosmetics';
import { cleanLooks, exportSave, importSave, sameLook, useGame } from '../src/core/store';

const g = () => useGame.getState();
const closet = { ownedSkins: ['original', 'cozy'], ownedAccessories: ['pinkBow', 'heartGlasses'] } as Parameters<typeof cleanLooks>[1];

describe('looks', () => {
  beforeEach(() => {
    g().resetAll();
    g().createProfile('Mila');
    useGame.setState({ ownedSkins: ['original', 'cozy'], ownedAccessories: ['pinkBow', 'heartGlasses'] });
  });

  test('keeps what he wears, once', () => {
    g().equipSkin('cozy');
    g().equipAccessory('face', 'heartGlasses');
    expect(g().saveLook()).toBe(true);
    expect(g().looks).toEqual([{ skin: 'cozy', accessories: { face: 'heartGlasses' } }]);
    expect(g().saveLook()).toBe(false);
    expect(g().looks).toHaveLength(1);
  });

  test('puts on the whole outfit and takes off what does not belong to it', () => {
    g().equipSkin('cozy');
    g().equipAccessory('face', 'heartGlasses');
    g().saveLook();
    const kept = g().looks[0];
    g().equipSkin('original');
    g().equipAccessory('head', 'pinkBow');
    g().equipAccessory('face', null);
    g().wearLook(kept);
    expect(g().equippedSkin).toBe('cozy');
    expect(g().equipped).toEqual({ face: 'heartGlasses' });
    // changing his clothes leaves the kept look alone
    g().equipAccessory('head', 'pinkBow');
    expect(g().looks[0]).toEqual(kept);
  });

  test('throwing one away leaves the others and his clothes', () => {
    g().saveLook();
    g().equipSkin('cozy');
    g().saveLook();
    g().dropLook({ skin: 'cozy', accessories: {} });
    expect(g().looks).toEqual([{ skin: 'original', accessories: {} }]);
    expect(g().equippedSkin).toBe('cozy');
  });

  test('they travel along with a backup, also when the save is older', () => {
    g().equipAccessory('head', 'pinkBow');
    g().saveLook();
    const out = JSON.parse(JSON.stringify(exportSave()));
    g().resetAll();
    expect(g().looks).toEqual([]);
    importSave(out);
    expect(g().looks).toEqual([{ skin: 'original', accessories: { head: 'pinkBow' } }]);
    delete out.state.looks;
    importSave(out);
    expect(g().looks).toEqual([]);
  });

  test('never wears what is not in the Locker', () => {
    g().wearLook({ skin: 'royal', accessories: {} });
    expect(g().equippedSkin).toBe('original');
    g().wearLook({ skin: 'cozy', accessories: { head: 'chefHat', face: 'heartGlasses' } });
    expect(g().equipped).toEqual({ face: 'heartGlasses' });
  });

  test('a strange save is cleaned up', () => {
    expect(cleanLooks(undefined, closet)).toEqual([]);
    expect(cleanLooks('x', closet)).toEqual([]);
    const raw = [
      null,
      7,
      { skin: 'nobody' },
      { skin: 'royal', accessories: {} },
      { skin: 'cozy' },
      { skin: 'cozy', accessories: { head: 'heartGlasses' } },
      { skin: 'original', accessories: { head: 'pinkBow' } },
    ];
    // the bow on the wrong spot is gone, which makes it the same look as the one before
    expect(cleanLooks(raw, closet)).toEqual([
      { skin: 'cozy', accessories: {} },
      { skin: 'original', accessories: { head: 'pinkBow' } },
    ]);
  });

  test('the shelf has room for so many and no more', () => {
    const all = { ownedSkins: SKINS.map((s) => s.id), ownedAccessories: [] };
    const raw = all.ownedSkins.map((skin): SavedLook => ({ skin, accessories: {} }));
    expect(raw.length).toBeGreaterThan(MAX_LOOKS);
    expect(cleanLooks(raw, all)).toHaveLength(MAX_LOOKS);
    useGame.setState({ ownedSkins: all.ownedSkins, looks: cleanLooks(raw, all) });
    g().equipSkin(all.ownedSkins.at(-1)!);
    expect(g().saveLook()).toBe(false);
    expect(g().looks).toHaveLength(MAX_LOOKS);
  });

  test('an empty spot is the same as no spot', () => {
    expect(sameLook({ skin: 'cozy', accessories: {} }, { skin: 'cozy', accessories: { head: undefined } })).toBe(true);
    expect(sameLook({ skin: 'cozy', accessories: {} }, { skin: 'cozy', accessories: { head: 'pinkBow' } })).toBe(false);
  });
});
