/** The shop: other things every day, nothing back too soon, no whole outfits, and one thing kept for you. */
import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.hoisted(() => {
  const m = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
});
import { ACCESSORY_MAP, COLLECTIONS, SHOP_ACCESSORIES, SKINS } from '../src/config/cosmetics';
import { DAILY, PER_DAY, about, discountOf, heldIn, keyOf, priceOf, shelves, shopDay, thingOf } from '../src/config/shop';
import { STYLE_MAP, cleanStyle, decodeStyle, encodeStyle, ownStyle } from '../src/config/style';
import { useGame } from '../src/core/store';

const g = useGame.getState;
const day0 = shopDay(new Date(2026, 11, 25));
const allOf = (day: number) => {
  const s = shelves(day);
  return [s.star, ...s.things, ...s.self];
};

describe('every day something else', () => {
  test('the same day is the same shop, and midnight changes everything', () => {
    expect(shopDay(new Date(2026, 11, 25, 0, 0, 1))).toBe(shopDay(new Date(2026, 11, 25, 23, 59, 59)));
    expect(shopDay(new Date(2026, 11, 26))).toBe(day0 + 1);
    for (let d = day0; d < day0 + 400; d++) {
      const now = allOf(d).map(keyOf);
      expect(now).toHaveLength(PER_DAY.things + PER_DAY.self);
      expect(new Set(now).size, `day ${d}`).toBe(now.length);
      // nothing from yesterday is still there
      const before = new Set(allOf(d - 1).map(keyOf));
      expect(
        now.filter((k) => before.has(k)),
        `day ${d}`,
      ).toEqual([]);
      expect(allOf(d).map(keyOf)).toEqual(now);
    }
  });

  test('everything has its turn, and there is always something cheap and something to dream of', () => {
    const seen = new Set<string>();
    for (let d = day0; d < day0 + 30; d++) {
      const s = shelves(d);
      for (const x of allOf(d)) seen.add(keyOf(x));
      const prices = [s.star, ...s.things].map((x) => about(x).price!);
      expect(Math.min(...prices)).toBeLessThanOrEqual(1600);
      expect(Math.max(...prices)).toBeGreaterThanOrEqual(8000);
      expect(s.set).not.toBe(shelves(d + 1).set);
    }
    for (const id of DAILY) expect(seen, id).toContain(`accessory/${id}`);
  });

  test('whole outfits are never for sale, and the things everybody knows are only in the sets', () => {
    for (const s of SKINS) expect(s.unlock.type, s.id).not.toBe('shop');
    const old = ['pinkBow', 'bellCollar', 'bowTie', 'heartGlasses', 'flowerCrown', 'pearlNecklace'] as const;
    for (const id of old) {
      expect(DAILY).not.toContain(id);
      expect(
        COLLECTIONS.some((c) => c.accessories.includes(id)),
        id,
      ).toBe(true);
    }
    expect(DAILY.length + old.length).toBe(SHOP_ACCESSORIES.length);
    for (const c of COLLECTIONS) {
      // a set can be worn: every piece has a place of its own
      expect(new Set(c.accessories.map((a) => ACCESSORY_MAP[a].slot)).size, c.id).toBe(c.accessories.length);
      for (const a of c.accessories) expect(ACCESSORY_MAP[a].price, a).toBeGreaterThan(0);
    }
  });

  test('what is cheaper today', () => {
    const s = shelves(day0);
    expect(discountOf(s.star, s)).toBe(0.3);
    expect(allOf(day0).filter((x) => discountOf(x, s) > 0)).toHaveLength(4);
    for (const x of allOf(day0)) expect(priceOf(x, s)).toBeLessThanOrEqual(about(x).price!);
  });
});

describe('buying', () => {
  beforeEach(() => {
    g().resetAll();
    g().createProfile('Mila');
  });

  test('something to wear, his own eyes, and nothing twice', () => {
    useGame.setState({ coins: 30000 });
    expect(g().buy({ kind: 'accessory', id: 'dragonWings' }, 20000).ok).toBe(true);
    expect(g().ownedAccessories).toContain('dragonWings');
    expect(g().buy({ kind: 'accessory', id: 'dragonWings' }, 0).ok).toBe(false);
    expect(g().buy({ kind: 'style', id: 'eyes:sunset' }, 4500).ok).toBe(true);
    expect(g().ownedStyle).toEqual(['eyes:sunset']);
    expect(g().coins).toBe(5500);
    expect(g().buy({ kind: 'style', id: 'eyes:lava' }, 9000).ok).toBe(false);
    // rewards are earned
    for (const item of [
      { kind: 'style', id: 'eyes:crown' },
      { kind: 'accessory', id: 'topDeck' },
      { kind: 'style', id: 'nope' },
    ] as const)
      expect(g().buy(item as never, 0).ok).toBe(false);
  });

  test('one thing stays behind the counter until you have enough', () => {
    const wings = thingOf('accessory/dragonWings')!;
    g().hold(wings);
    expect(heldIn(g().flags)).toEqual(wings);
    g().hold(thingOf('style/pupil:star'));
    expect(heldIn(g().flags)).toEqual({ kind: 'style', id: 'pupil:star' });
    expect(Object.keys(g().flags).filter((k) => k.startsWith('hold:'))).toHaveLength(1);
    g().hold(null);
    expect(heldIn(g().flags)).toBeNull();
    expect(thingOf('skin/royal')).toBeNull();
    expect(thingOf('accessory/__proto__')).toBeNull();
  });
});

describe('his own eyes, ears and tail', () => {
  test('are written down as a few short words, and read back the same', () => {
    for (const s of [{ eyes: 'sunset' }, { eyes: 'frost', eyes2: 'lava', pupil: 'heart' }, { tail: 'fox' }, { ears: 'bat', tail: 'bob' }]) expect(decodeStyle(encodeStyle(s))).toEqual(s);
    expect(encodeStyle({ pupil: 'round', ears: 'classic', tail: 'classic' })).toBe('');
    expect(cleanStyle({ eyes: 'lava', eyes2: 'lava' })).toEqual({ eyes: 'lava' });
    for (const bad of [null, 5, '....', 'x'.repeat(500), '__proto__.constructor', { eyes: 1 }]) expect(decodeStyle(bad)).toEqual({});
    // (this is what the server lets through: supabase/setup.sql)
    for (const id of Object.keys(STYLE_MAP)) expect(id.split(':')[1]).toMatch(/^[A-Za-z0-9]{1,14}$/);
  });

  test('only what is yours can be put on, and a look remembers it', () => {
    g().resetAll();
    g().createProfile('Mila');
    useGame.setState({ ownedStyle: ['eyes:sunset', 'tail:fox'] });
    expect(ownStyle({ eyes: 'sunset', eyes2: 'lava', tail: 'fox' }, g().ownedStyle)).toEqual({ eyes: 'sunset', tail: 'fox' });
    g().setStyle({ eyes: 'sunset', pupil: 'spiral', tail: 'fox' });
    expect(decodeStyle(g().equipped.style)).toEqual({ eyes: 'sunset', tail: 'fox' });
    expect(g().saveLook()).toBe(true);
    const kept = g().looks[0];
    g().setStyle({});
    expect(g().equipped.style).toBeUndefined();
    g().wearLook(kept);
    expect(decodeStyle(g().equipped.style)).toEqual({ eyes: 'sunset', tail: 'fox' });
    // a save that was tampered with
    const load = (save: object) => (useGame as any).persist.getOptions().merge(JSON.parse(JSON.stringify(save)), { ...useGame.getInitialState() }) as ReturnType<typeof useGame.getState>;
    const s = load({ ownedStyle: ['eyes:sunset', 'eyes:sunset', 'eyes:amber', 'hello', 7], equipped: { style: 'lava..spiral' } });
    expect(s.ownedStyle).toEqual(['eyes:sunset']);
    expect(s.equipped.style).toBeUndefined();
  });
});
