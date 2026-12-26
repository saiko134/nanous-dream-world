/** The London 2027 season: it follows on Doomsday to the second, lasts a month, and brings a second painting. */
import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.hoisted(() => {
  // the season is on
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.UTC(2027, 0, 5, 12));
  const m = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
});
import { ALBUM, VOLUMES, liveVolume, panelsOf, piecesOf, wallVolume } from '../src/config/album';
import { ENERGY, FULL_ENERGY, HEADLINERS, LAST_TIER, PASS, SEASONS, TIERS, cleanPass, freshPass, passOver, rewardName, seasonAt, tiersOf, waitingTiers } from '../src/config/battlepass';
import { ACCESSORIES, SKINS } from '../src/config/cosmetics';
import { FURN_MAP, LONDON_DECOR, PAINTED } from '../src/config/furniture';
import { CHESTS, DOUBLE_COINS } from '../src/config/road';
import { LONDON_ENDS, LONDON_PREVIEW, LONDON_STARTS } from '../src/config/seasons';
import { STICKERS } from '../src/config/stickers';
import { STYLE_ITEMS } from '../src/config/style';
import { have } from '../src/core/layout';
import { albumOf, canSwap, followed, freshRoad, lootCoins, openChest, swapFor, swaps, takePrize, waitingPrizes } from '../src/core/road';
import { useGame } from '../src/core/store';
import { cleanCard, houseCard } from '../src/core/visits';
import { turnWheel } from '../src/core/wheel';
import { ITEMS } from '../src/games/dreamrooms/items';
import { blocked, bodyOf, firstPlace, makeRoom } from '../src/home/body';

const g = useGame.getState;
const ids = (kind: string) => TIERS.flatMap((t) => (t.reward.kind === kind && 'id' in t.reward ? [t.reward.id as string] : [])).sort();

describe('the season', () => {
  test('begins at midnight when Doomsday ends, and lasts a month', () => {
    expect(SEASONS.doomsday.ends).toBe(SEASONS.london2027.starts);
    expect([seasonAt(LONDON_STARTS - 1), seasonAt(LONDON_STARTS)]).toEqual(['doomsday', 'london2027']);
    expect(new Date(LONDON_STARTS).toLocaleString('en-US', { timeZone: 'Europe/Amsterdam' })).toBe('12/27/2026, 12:00:00 AM');
    const days = (LONDON_ENDS - LONDON_STARTS) / 86400_000;
    expect(days).toBeGreaterThan(31);
    expect(days).toBeLessThan(33);
    expect(PASS.id).toBe('london2027');
    expect([passOver(LONDON_ENDS - 1), passOver(LONDON_ENDS)]).toEqual([false, true]);
    // nobody is in the preview by accident
    expect(LONDON_PREVIEW).toBe(false);
    expect(freshPass().energy).toBe(0);
  });

  test('one hundred tiers and five outfits, the queen at the very end', () => {
    expect(LAST_TIER).toBe(100);
    expect(HEADLINERS.map((t) => [t.tier, 'id' in t.reward && t.reward.id])).toEqual([
      [20, 'palaceGuard'],
      [40, 'barnabyWick'],
      [60, 'juniperQuill'],
      [80, 'bigDudley'],
      [100, 'herMeowjesty'],
    ]);
  });

  test('everything that belongs to it is on it exactly once', () => {
    const doom = new Set(SEASONS.doomsday.rewards.flatMap((r) => ('id' in r ? [r.id as string] : [])));
    expect(ids('skin')).toEqual(
      SKINS.filter((s) => s.unlock.type === 'pass' && !doom.has(s.id))
        .map((s) => s.id)
        .sort(),
    );
    expect(ids('accessory')).toEqual(
      ACCESSORIES.filter((a) => a.from === 'london')
        .map((a) => a.id)
        .sort(),
    );
    expect(ids('sticker')).toEqual(
      STICKERS.filter((s) => s.from === 'london')
        .map((s) => s.id)
        .sort(),
    );
    expect(ids('style')).toEqual(
      STYLE_ITEMS.filter((s) => s.from === 'london')
        .map((s) => s.id)
        .sort(),
    );
    expect(ids('decor')).toEqual(LONDON_DECOR.map(([id]) => id).sort());
    for (const id of ids('decor')) {
      expect(ITEMS[id.split('~')[0]], id).toBeTruthy();
      expect(FURN_MAP[id].price, id).toBeNull();
    }
    for (const t of TIERS) expect(rewardName(t.reward).length, String(t.tier)).toBeGreaterThan(2);
  });

  test('never two purses of coins too many in a row, and something special in every ten', () => {
    for (let i = 0; i + 2 < TIERS.length; i++)
      expect(
        TIERS.slice(i, i + 3).every((t) => t.reward.kind === 'coins'),
        `from ${i + 1}`,
      ).toBe(false);
    for (let i = 0; i < 100; i += 10) expect(TIERS.slice(i, i + 10).filter((t) => t.reward.kind !== 'coins').length).toBeGreaterThanOrEqual(5);
  });

  test('somebody who plays every day gets there within the month', () => {
    // the missions of the day and five levels, some of them new
    const day = 3 * ENERGY.mission + 3 * ENERGY.firstClear + 5 * ENERGY.replay;
    expect(FULL_ENERGY / day).toBeLessThan(31);
    // and nobody has it all in a week
    expect(FULL_ENERGY / day).toBeGreaterThan(20);
    expect(tiersOf(SEASONS.london2027).at(-1)!.total).toBe(FULL_ENERGY);
  });
});

describe('in the game', () => {
  beforeEach(() => {
    g().resetAll();
    g().createProfile('Mila');
  });

  test('the energy of Doomsday stays behind, what was won there does not', () => {
    expect(cleanPass({ season: 'doomsday', energy: 9000, claimed: [1, 2, 3] })).toEqual(freshPass());
    const load = (save: object) => (useGame as any).persist.getOptions().merge(JSON.parse(JSON.stringify(save)), { ...useGame.getInitialState() }) as ReturnType<typeof useGame.getState>;
    const s = load({ ownedSkins: ['original', 'drDuddley'], ownedStickers: ['meow'], pass: { season: 'doomsday', energy: 9000, claimed: [1] } });
    expect(s.ownedSkins).toContain('drDuddley');
    expect(s.ownedStickers).toContain('meow');
    expect(s.pass.energy).toBe(0);
  });

  test('all one hundred can be collected, and each lands where it belongs', () => {
    useGame.setState({ pass: { ...freshPass(), energy: FULL_ENERGY } });
    const coins = g().coins;
    expect(waitingTiers(g().pass)).toHaveLength(100);
    for (const t of TIERS) expect(g().claimTier(t.tier), `tier ${t.tier}`).not.toBeNull();
    for (const t of TIERS) expect(g().claimTier(t.tier)).toBeNull();
    expect(g().coins - coins).toBe(TIERS.reduce((n, t) => n + (t.reward.kind === 'coins' ? t.reward.amount : 0), 0));
    for (const id of ids('skin')) expect(g().ownedSkins).toContain(id);
    for (const id of ids('accessory')) expect(g().ownedAccessories).toContain(id);
    for (const id of ids('sticker')) expect(g().ownedStickers).toContain(id);
    for (const id of ids('style')) expect(g().ownedStyle).toContain(id);
    for (const id of ids('decor')) expect(have(g().home, id), id).toBe(1);
    expect(g().road.gifts).toHaveLength(TIERS.filter((t) => t.reward.kind === 'chest').length);
  });
});

describe('the second painting', () => {
  const all = (v: 1 | 2) => piecesOf(v).map((p) => p.id);
  /** as if it were this moment */
  const at = <T>(when: number, run: () => T): T => {
    const now = Date.now();
    vi.setSystemTime(when);
    try {
      return run();
    } finally {
      vi.setSystemTime(now);
    }
  };

  test('takes the place of the first one at the first moment of the season, not a second earlier', () => {
    expect([VOLUMES[1].until, VOLUMES[2].from]).toEqual([PASS.starts, PASS.starts]);
    expect([wallVolume(LONDON_STARTS - 1), wallVolume(LONDON_STARTS)]).toEqual([1, 2]);
    expect([liveVolume(LONDON_STARTS - 1), liveVolume(LONDON_STARTS)]).toEqual([1, 2]);
    expect(at(LONDON_STARTS - 1, () => albumOf(freshRoad()))).toEqual([1]);
    expect(at(LONDON_STARTS, () => albumOf(freshRoad()))).toEqual([2]);
    expect(panelsOf(2)).toHaveLength(8);
    expect(
      panelsOf(2)
        .map((s) => s.prize)
        .sort(),
    ).toEqual(['bumblebee', 'celestial', 'gardenGnome', 'moonJelly', 'phoenix', 'rockStar', 'royal', 'windUp']);
    expect(ALBUM).toHaveLength(16);
  });

  test('from then on every piece is one of the new painting', () => {
    // also for who was still looking for a page of the old one
    const r = { ...freshRoad(), focus: 'sea', pics: ['sea-1', 'sea-2'], doubles: 99 };
    expect(followed(r)?.vol).toBe(2);
    expect(followed({ ...r, focus: 'volcano' })?.id).toBe('volcano');
    expect(swapFor(r, 'sea-3')).toBeNull();
    // doubles are worth as much as ever
    expect(swapFor(r, 'honey-1')?.pics).toContain('honey-1');
    const own = new Set(all(2));
    useGame.setState({ present: null, road: { ...r, gifts: Array.from({ length: 30 }, () => 'week3' as const) } });
    for (let i = 0; i < 30; i++) for (const l of g().openChest('week')!.loot) if (l.kind === 'picture') expect(own.has(l.id), l.id).toBe(true);
    expect(g().road.pics.filter((id) => id.startsWith('sea-'))).toEqual(['sea-1', 'sea-2']);
    const wheel = { date: '', turns: 0 };
    for (let i = 0; i < 40; i++) for (const id of turnWheel(wheel, freshRoad(), () => i / 40)!.turn.pieces) expect(own.has(id), id).toBe(true);
  });

  test('an outfit you have earned waits for you, also when its painting is gone', () => {
    const full = panelsOf(1).find((s) => s.id === 'pirate')!;
    const r = { ...freshRoad(), pics: [...full.pictures.map((p) => p.id), 'sea-1'] };
    expect(albumOf(r)).toEqual([1, 2]);
    expect(waitingPrizes(r)).toEqual([full]);
    useGame.setState({ road: r, ownedSkins: ['original'] });
    expect(g().claimPage('pirate')).toBe(full);
    expect(g().ownedSkins).toContain(full.prize);
    // that was the last thing it had for you
    expect(albumOf(g().road)).toEqual([2]);
  });

  test('its pieces can be found for exactly as long as the pass lasts', () => {
    expect([VOLUMES[2].from, VOLUMES[2].until]).toEqual([PASS.starts, PASS.ends]);
    expect([liveVolume(LONDON_ENDS - 1), liveVolume(LONDON_ENDS)]).toEqual([2, null]);
    // it stays on the wall until there is a new one
    expect(wallVolume(LONDON_ENDS)).toBe(2);
    const honey = panelsOf(2).find((s) => s.id === 'honey')!;
    const mine = { ...freshRoad(), focus: 'honey', doubles: 90, pics: honey.pictures.map((p) => p.id) };
    const rest = { ...freshRoad(), focus: 'volcano', doubles: 90, gifts: ['week3' as const] };
    at(LONDON_ENDS, () => {
      // no new pieces: not from a chest, not from the wheel, not for doubles…
      expect(followed(rest)).toBeNull();
      expect([swapFor(rest, 'volcano-1'), swapFor(rest, 'sea-1')]).toEqual([null, null]);
      expect(canSwap(rest, piecesOf(2)[0])).toBe(false);
      expect(swaps(rest)).toEqual({ common: 0, gold: 0 });
      const { road, loot } = openChest(rest, 'week', { accessories: [], stickers: [] }, () => 0.5)!;
      expect(loot.some((l) => l.kind === 'picture')).toBe(false);
      expect(lootCoins(loot)).toBeGreaterThan(CHESTS.week3.pictures * DOUBLE_COINS);
      expect(road.pics).toEqual([]);
      for (let i = 0; i < 40; i++) expect(turnWheel({ date: '', turns: 0 }, rest, () => i / 40)!.turn.pieces).toEqual([]);
      // …but a full page still hands over its outfit
      expect(takePrize(mine, 'honey')?.set.prize).toBe('bumblebee');
    });
  });
});

describe('a finished painting', () => {
  const all = (v: 1 | 2) => piecesOf(v).map((p) => p.id);
  const kept = (v: 1 | 2) => have(g().home, PAINTED[v]);
  const start = { ...g().home };
  beforeEach(() => useGame.setState({ present: null, home: start, road: freshRoad() }));

  test('is a thing for the wall that nobody can buy', () => {
    for (const v of [1, 2] as const) {
      const f = FURN_MAP[PAINTED[v]];
      expect(f.name).toBe(VOLUMES[v].name);
      expect(f.price).toBeNull();
      expect(ITEMS[PAINTED[v]].mount).toBe('wall');
      expect(bodyOf(PAINTED[v]).mount).toBe('wall');
    }
    expect(FURN_MAP.bigDream.from).toContain('December 27');
    expect(FURN_MAP.wildDream.from).toContain('January 28');
    expect(g().buyDecor(PAINTED[1]).ok).toBe(false);
  });

  test('comes with the last piece: picked, out of a chest or from the wheel', () => {
    const last = 'honey-1';
    const almost = all(2).filter((id) => id !== last);
    useGame.setState({ road: { ...freshRoad(), pics: almost, doubles: 99 } });
    expect(kept(2)).toBe(0);
    expect(g().swapPicture(last)).toBe(true);
    expect([kept(1), kept(2)]).toEqual([0, 1]);

    useGame.setState({ home: start, road: { ...freshRoad(), pics: almost, gifts: Array.from({ length: 40 }, () => 'week3' as const) } });
    for (let i = 0; i < 40 && !g().road.pics.includes(last); i++) {
      expect(kept(2)).toBe(0);
      g().openChest('week');
    }
    expect(kept(2)).toBe(1);
    // and never a second one
    while (g().road.gifts.length) g().openChest('week');
    expect(kept(2)).toBe(1);
  });

  test('the present that is opened after the season has turned still brings the old one', () => {
    useGame.setState({ present: { id: 'a', open: true }, road: { ...freshRoad(), steps: 1, pics: ['sea-1'] } });
    const { loot } = g().openChest('road')!;
    const gift = loot.at(-1)!;
    expect(gift.kind === 'pieces' && [gift.vol, gift.ids.length]).toEqual([1, 63]);
    expect(waitingPrizes(g().road)).toHaveLength(8);
    expect(albumOf(g().road)).toEqual([1, 2]);
    expect(kept(1)).toBe(1);
  });

  test('there is always a wall for it: an ordinary picture makes room, never a window', () => {
    const { stuff } = start;
    for (const r of [0, 1, 2, 3])
      for (const id of [PAINTED[1], PAINTED[2]]) {
        const free = firstPlace(id, r, 900, stuff);
        const made = free ? null : makeRoom(id, r, 900, stuff);
        const t = free ?? made!.t;
        expect(t, `${id} in room ${r}`).toBeTruthy();
        const rest = stuff.filter((o) => o !== made?.away);
        expect(blocked(t, rest)).toBe(false);
        if (made) expect([FURN_MAP[made.away.id].view, FURN_MAP[made.away.id].cat]).toEqual([undefined, 'wall']);
      }
    // a wall with nothing but windows stays as it is
    const windows = [-1.9, 0, 1.9].map((x, i) => ({ n: i + 1, id: 'window', r: 1, x, y: 3.3, z: 0, t: 0 }));
    expect(makeRoom(PAINTED[1], 1, 900, windows)).toBeNull();
  });

  test('who finished it before there were frames gets one, and it hangs where you hang it', () => {
    const { merge } = useGame.persist.getOptions();
    const load = (save: object) => merge!(save, useGame.getInitialState());
    const old = load({ road: { ...freshRoad(), pics: all(1), prizes: panelsOf(1).map((s) => s.id) } });
    expect(have(old.home, 'bigDream')).toBe(1);
    const thing = { n: 900, id: 'bigDream', r: 1, x: 0.4, y: 3.2, z: 0, t: 0 };
    const home = { ...old.home, stuff: [...old.home.stuff, thing] };
    const again = load(JSON.parse(JSON.stringify({ ...old, home })));
    expect(have(again.home, 'bigDream')).toBe(1);
    expect(again.home.stuff.filter((t) => t.id === 'bigDream')).toHaveLength(1);
    // visitors see it as well
    expect(cleanCard(JSON.parse(JSON.stringify(houseCard(again.home)))).stuff.some((t) => t.id === 'bigDream')).toBe(true);
    // one piece short is not finished
    expect(have(load({ road: { ...freshRoad(), pics: all(1).slice(1) } }).home, 'bigDream')).toBe(0);
  });
});
