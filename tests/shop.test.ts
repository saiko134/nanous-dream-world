/** The shop: other things every day, nothing back too soon, no whole outfits (but two, in their bundles), and one thing kept for you. */
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

vi.hoisted(() => {
  const m = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
});
import { ACCESSORY_MAP, COLLECTIONS, SHOP_ACCESSORIES, SKINS, SPIDER_SET, WIDOW_SET } from '../src/config/cosmetics';
import { DAILY, OFFERS, PER_DAY, SPIDER_DAY, about, backDay, discountOf, heldIn, keyOf, offerAt, priceOf, priceOfSet, shelves, shopDay, thingOf } from '../src/config/shop';
import { STYLE_MAP, cleanStyle, decodeStyle, encodeStyle, ownStyle } from '../src/config/style';
import { SHOP_STICKERS, STICKERS, STICKER_MAP } from '../src/config/stickers';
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
    for (let d = day0; d < day0 + 60; d++) {
      const s = shelves(d);
      for (const x of allOf(d)) seen.add(keyOf(x));
      const prices = [s.star, ...s.things].map((x) => about(x).price!);
      expect(Math.min(...prices)).toBeLessThanOrEqual(1600);
      expect(Math.max(...prices)).toBeGreaterThanOrEqual(8000);
      expect(s.set).not.toBe(shelves(d + 1).set);
    }
    for (const id of DAILY) expect(seen, id).toContain(`accessory/${id}`);
  });

  test('whole outfits are never for sale (but the ones that come with their bundles), and the things everybody knows are only in the sets', () => {
    expect(SKINS.filter((s) => s.unlock.type === 'shop').map((s) => s.id)).toEqual(['blackWidow', 'spiderMan']);
    expect(WIDOW_SET.skin).toBe('blackWidow');
    expect(SPIDER_SET.skin).toBe('spiderMan');
    expect(COLLECTIONS.some((c) => c.skin)).toBe(false);
    for (const set of [WIDOW_SET, SPIDER_SET]) {
      expect(new Set(set.accessories.map((a) => ACCESSORY_MAP[a].slot)).size).toBe(5);
      for (const a of set.accessories) expect(ACCESSORY_MAP[a].price, a).toBeGreaterThan(0);
    }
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

describe('podium stickers', () => {
  const price = (x: { id: string }) => STICKER_MAP[x.id as 'daukey'].price!;
  test('three on a day, from cheap to expensive, none of yesterday, and within a week you have seen them all', () => {
    expect(SHOP_STICKERS).toHaveLength(16);
    for (const s of SHOP_STICKERS) expect(s.price, s.id).toBeGreaterThan(0);
    for (const s of STICKERS) if (s.from !== 'shop') expect(s.price, s.id).toBeUndefined();
    for (let d = day0; d < day0 + 200; d++) {
      const now = shelves(d).stickers;
      expect(now).toHaveLength(PER_DAY.stickers);
      const before = shelves(d - 1).stickers.map(keyOf);
      for (const x of now) {
        expect(before, `day ${d}`).not.toContain(keyOf(x));
        expect(thingOf(keyOf(x))).toEqual(x);
      }
      expect(price(now[0])).toBeLessThanOrEqual(1000);
      expect(price(now[2])).toBeGreaterThanOrEqual(2000);
      expect(now.filter((x) => discountOf(x, shelves(d)) > 0)).toHaveLength(1);
      const week = new Set(Array.from({ length: 7 }, (_, k) => shelves(d + k).stickers.map(keyOf)).flat());
      expect(week.size).toBe(16);
    }
  });

  test('bought once, for the podium; the ones you win are never for sale', () => {
    g().resetAll();
    g().createProfile('Mila');
    useGame.setState({ coins: 5000 });
    const daukey = { kind: 'sticker', id: 'daukey' } as const;
    g().hold(daukey);
    expect(heldIn(g().flags)).toEqual(daukey);
    expect(g().buy(daukey, 3600).ok).toBe(true);
    expect(g().coins).toBe(1400);
    expect(g().ownedStickers).toEqual(['daukey']);
    expect(g().newItems).toEqual(['daukey']);
    expect(g().buy(daukey, 3600).ok).toBe(false);
    expect(g().buy({ kind: 'sticker', id: 'goldDisc' }, 4000).ok).toBe(false);
    for (const id of ['portal', 'goldTicket', 'donut', '__proto__']) expect(g().buy({ kind: 'sticker', id } as never, 0).ok, id).toBe(false);
    expect(thingOf('sticker/portal')).toBeNull();
    expect(g().coins).toBe(1400);
    g().setPodium([{ s: 'daukey', x: 50, y: 50, r: 0, z: 100 }, { s: 'goldDisc', x: 50, y: 50, r: 0, z: 100 }]);
    expect(g().podium.map((p) => p.s)).toEqual(['daukey']);
  });
});

describe('the Dudley Romanoff Bundle', () => {
  const o = OFFERS[0];
  const set = WIDOW_SET;
  const back = new Date(2027, 0, 7);
  const bundle = (x: { set: { id: string } }) => x.set.id === set.id;

  test('one week for less: 10,000 instead of 15,000', () => {
    expect(o.set).toBe(set);
    expect(o.ends - o.starts).toBeGreaterThanOrEqual(7 * 86400_000);
    expect(offerAt(o.starts - 1)).not.toBe(o);
    expect(offerAt(o.starts)).toBe(o);
    expect(offerAt(o.ends - 1)).toBe(o);
    expect(offerAt(o.ends)).not.toBe(o);
    const week = priceOfSet(set, [], ['original'], o.ends - 1);
    expect([week.full, week.price, Math.round(week.off * 100)]).toEqual([15000, 10000, 33]);
    for (const t of [o.starts - 1, o.ends]) expect(priceOfSet(set, [], ['original'], t)).toEqual({ full: 15000, price: 15000, off: 0 });
    // the five things alone cost more than the whole bundle
    expect(set.accessories.reduce((n, a) => n + ACCESSORY_MAP[a].price!, 0)).toBeGreaterThan(15000);
  });

  test('its things only come on the shelves after the week, and then they all come by soon', () => {
    const b = backDay(o);
    expect(b).toBe(shopDay(back));
    for (let d = shopDay(new Date(2026, 11, 20, 12)); d < b; d++) {
      for (const x of allOf(d)) expect(set.accessories, `day ${d}`).not.toContain(x.id);
      expect(bundle(shelves(d))).toBe(false);
    }
    const seen = new Map<string, number>();
    for (let d = b; d < b + 30; d++) for (const x of allOf(d)) if (!seen.has(x.id)) seen.set(x.id, d - b);
    for (const a of set.accessories) expect(seen.get(a), a).toBeLessThan(5);
    // and the whole bundle is the set of the day now and then (not the very first day: it was just cheaper)
    const days = Array.from({ length: 60 }, (_, k) => b + k).filter((d) => bundle(shelves(d)));
    expect(days.length).toBeGreaterThanOrEqual(4);
    expect(days[0] - b).toBeGreaterThan(0);
    expect(days[0] - b).toBeLessThan(12);
  });
});

describe('the Peter Purrker Bundle: just in the shop, no week of its own', () => {
  const bundle = (x: { set: { id: string } }) => x.set.id === SPIDER_SET.id;
  const spidey = (d: number) => allOf(d).filter((x) => SPIDER_SET.accessories.includes(x.id as never));

  test('it is never cheaper: 15,000, also during the week of Black Widow', () => {
    expect(OFFERS.map((o) => o.set)).toEqual([WIDOW_SET]);
    for (let t = Date.UTC(2026, 11, 28); t < Date.UTC(2027, 1, 28); t += 3 * 3600_000) {
      expect(offerAt(t)?.set).not.toBe(SPIDER_SET);
      expect(priceOfSet(SPIDER_SET, [], ['original'], t)).toEqual({ full: 15000, price: 15000, off: 0 });
    }
  });

  test('from 1 January its things come by one by one: a new one every day at first, never all together', () => {
    expect(SPIDER_DAY).toBe(shopDay(new Date(2027, 0, 1, 12)));
    for (let d = shopDay(new Date(2026, 11, 20, 12)); d < SPIDER_DAY; d++) {
      expect(spidey(d), `day ${d}`).toEqual([]);
      expect(bundle(shelves(d))).toBe(false);
    }
    const first = new Map<string, number>();
    for (let d = SPIDER_DAY; d < SPIDER_DAY + 90; d++) {
      // one or two at most on a day
      expect(spidey(d).length, `day ${d - SPIDER_DAY}`).toBeLessThanOrEqual(2);
      for (const x of spidey(d)) if (!first.has(x.id)) first.set(x.id, d - SPIDER_DAY);
    }
    expect([...first.values()].sort()).toEqual([0, 1, 2, 3, 4]);
    // and the whole bundle with the suit is now and then the set of the day, but not on the very first day
    const days = Array.from({ length: 60 }, (_, k) => SPIDER_DAY + k).filter((d) => bundle(shelves(d)));
    expect(days.length).toBeGreaterThanOrEqual(4);
    expect(days[0] - SPIDER_DAY).toBeGreaterThan(0);
    expect(days[0] - SPIDER_DAY).toBeLessThan(7);
  });
});

describe('buying', () => {
  afterEach(() => vi.useRealTimers());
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

  test('the bundle: the suit and five things at once, at the price of that moment', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(OFFERS[0].ends - 3 * 86400_000));
    useGame.setState({ coins: 30000 });
    const item = { kind: 'collection', id: WIDOW_SET.id } as const;
    expect(g().buy(item, 15000).ok).toBe(false);
    expect(g().buy(item, 10000).ok).toBe(true);
    expect(g().coins).toBe(20000);
    expect(g().ownedSkins).toContain('blackWidow');
    for (const a of WIDOW_SET.accessories) expect(g().ownedAccessories).toContain(a);
    expect(g().newItems).toEqual(expect.arrayContaining(['blackWidow', ...WIDOW_SET.accessories]));
    expect(g().buy(item, 0).ok).toBe(false);
    expect(g().buy(item, 10000).ok).toBe(false);
    // after the week: whoever has the hair already pays less for the rest
    g().resetAll();
    g().createProfile('Sam');
    vi.setSystemTime(new Date(OFFERS[0].ends + 86400_000));
    useGame.setState({ coins: 30000 });
    expect(g().buy({ kind: 'accessory', id: 'widowHair' }, 8000).ok).toBe(true);
    expect(priceOfSet(WIDOW_SET, g().ownedAccessories, g().ownedSkins).price).toBe(12000);
    expect(g().buy(item, 10000).ok).toBe(false);
    expect(g().buy(item, 12000).ok).toBe(true);
    expect(g().coins).toBe(10000);
    expect(g().ownedSkins).toContain('blackWidow');
    // Spider-Man costs what it costs, and comes with his suit
    const spidey = { kind: 'collection', id: SPIDER_SET.id } as const;
    useGame.setState({ coins: 30000 });
    expect(g().buy(spidey, 10000).ok).toBe(false);
    expect(g().buy(spidey, 15000).ok).toBe(true);
    expect(g().coins).toBe(15000);
    expect(g().ownedSkins).toContain('spiderMan');
    for (const a of SPIDER_SET.accessories) expect(g().ownedAccessories).toContain(a);
    // the old sets still cost what they did
    const c = COLLECTIONS[0];
    useGame.setState({ coins: 30000 });
    expect(g().buy({ kind: 'collection', id: c.id }, priceOfSet(c, g().ownedAccessories, g().ownedSkins).price + 10).ok).toBe(false);
    expect(g().buy({ kind: 'collection', id: c.id }, priceOfSet(c, g().ownedAccessories, g().ownedSkins).price).ok).toBe(true);
  });

  test('"Mark all seen": nothing is called new any more, and nothing else changes', () => {
    useGame.setState({ coins: 60000 });
    g().buy({ kind: 'accessory', id: 'dragonWings' }, 20000);
    g().buy({ kind: 'style', id: 'eyes:sunset' }, 4500);
    g().buy({ kind: 'collection', id: SPIDER_SET.id }, 15000);
    expect(g().newItems).toEqual(expect.arrayContaining(['dragonWings', 'eyes:sunset', 'spiderMan', ...SPIDER_SET.accessories]));
    const { newItems: fresh, ...before } = g();
    expect(fresh.length).toBeGreaterThanOrEqual(8);
    g().clearNew();
    const { newItems: left, ...after } = g();
    expect(left).toEqual([]);
    expect(after).toEqual(before); // still yours, still wearing the same, the same coins
    // what comes later is new again, and trying one thing on still clears only that one
    g().buy({ kind: 'style', id: 'pupil:star' }, STYLE_MAP['pupil:star'].price!);
    g().buy({ kind: 'accessory', id: 'widowHair' }, 8000);
    expect(g().newItems).toHaveLength(2);
    g().clearNew('widowHair');
    expect(g().newItems).toEqual(['pupil:star']);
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
