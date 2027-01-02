/** The Dream Road: endless chests, the picture album, the chests of the week, and hints for coins. */
import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.hoisted(() => {
  // before London 2027 begins: one painting, and the Doomsday pass
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.UTC(2026, 11, 25, 12));
  const m = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
});
import { ALBUM, PICTURES, piecesOf, setOf, setWith } from '../src/config/album';
import { FULL_ENERGY, PASS, PASS_ENDS, freshPass } from '../src/config/battlepass';
import { ACCESSORIES, SKINS } from '../src/config/cosmetics';
import { DECOR_MAP } from '../src/config/home';
import { BIG_AFTER, BIG_EVERY, BIG_ITEMS, CHESTS, DOUBLE_COINS, GOLD_SWAP, LUCKY_ITEMS, ROUND, ROUND_1_DECOR, SWAP, WEEK_GOALS, chestCost, chestOf, isBig } from '../src/config/road';
import { STICKERS } from '../src/config/stickers';
import {
  bigItem,
  chestAt,
  chestTotal,
  chestsToOpen,
  chestsWaiting,
  cleanRoad,
  countIn,
  countOnRoad,
  feedRoad,
  followed,
  freshRoad,
  giveGold,
  nextWeek,
  openChest,
  roadProgress,
  startRoad,
  swapFor,
  swaps,
  takePrize,
  waitingChests,
  waitingPrizes,
  walk,
  weekKey,
  type RoadState,
} from '../src/core/road';
import { showOrder } from '../src/core/chestOrder';
import { useGame } from '../src/core/store';
import { ITEMS } from '../src/games/dreamrooms/items';
import '../src/home/models';

const NOTHING = { accessories: [], stickers: [] };
/** the same luck every time */
const luck = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};
const all = PICTURES.map((p) => p.id);
/** the painting that hangs there */
const ONE = piecesOf(1);

describe('what there is to find', () => {
  test('eight pictures to a page, all different, each with a model', () => {
    expect(new Set(all).size).toBe(all.length);
    for (const s of ALBUM) {
      expect(s.pictures, s.id).toHaveLength(8);
      expect(s.pictures.filter((p) => p.gold)).toHaveLength(1);
      for (const p of s.pictures) {
        expect(ITEMS[p.kind], p.kind).toBeTruthy();
        expect(ITEMS[p.kind].colors!.length, p.kind).toBeGreaterThan(p.v);
        expect(setOf(p.id)).toBe(s);
      }
    }
  });

  test('a page is always worth an outfit, each outfit has one page, and none is for sale', () => {
    const skins = ALBUM.map((s) => s.prize);
    expect(new Set(skins).size).toBe(ALBUM.length);
    expect(skins.slice().sort()).toEqual(
      SKINS.filter((s) => s.unlock.type === 'album')
        .map((s) => s.id)
        .sort(),
    );
    expect(setWith('sunPharaoh')?.id).toBe('desert');
    expect(setWith('captainBlackpaw')?.id).toBe('pirate');
    expect(setWith('drDuddley')).toBeUndefined();

    // the furniture that used to be a prize is now simply for sale
    for (const id of ROUND_1_DECOR) expect(DECOR_MAP[id].price, id).toBeGreaterThan(0);
  });

  test('the big chests hold every accessory and sticker of the road once; the lucky ones come out of any chest', () => {
    const ids = (k: string) =>
      BIG_ITEMS.filter((r) => r.kind === k)
        .map((r) => r.id as string)
        .sort();
    expect([...ids('accessory'), ...LUCKY_ITEMS].sort()).toEqual(
      ACCESSORIES.filter((a) => a.from === 'road')
        .map((a) => a.id as string)
        .sort(),
    );
    expect(ids('sticker')).toEqual(
      STICKERS.filter((s) => s.from === 'road')
        .map((s) => s.id as string)
        .sort(),
    );
    for (const a of ACCESSORIES) if (a.from) expect(a.price, a.id).toBeNull();
    expect(chestOf('propellerCap')).toBe(5);
    expect(chestOf('kaboom')).toBeNull();
    expect(bigItem(5)).toEqual({ kind: 'accessory', id: 'propellerCap' });
    expect(bigItem(BIG_ITEMS.length * BIG_EVERY + BIG_EVERY)).toBeNull();
  });
});

describe('the road', () => {
  test('chests add up and never end', () => {
    // the first one is a gift
    expect(chestCost(1)).toBe(0);
    expect([chestAt(0), chestTotal(1)]).toEqual([1, 0]);
    let sum = 0;
    for (let n = 2; n <= 400; n++) {
      sum += chestCost(n);
      expect(chestTotal(n)).toBe(sum);
      expect(chestAt(sum)).toBe(n);
      expect(chestAt(sum - 1)).toBe(n - 1);
    }
    expect(roadProgress(0)).toEqual({ at: 1, next: 2, have: 0, need: chestCost(2), part: 0 });
    expect(roadProgress(chestTotal(200) + 150)).toEqual({ at: 200, next: 201, have: 150, need: 300, part: 0.5 });
    expect([1, 4, 5, 6, 10].map(isBig)).toEqual([false, false, true, false, true]);
  });

  test('a finished level is a few steps; reaching a chest is told once', () => {
    // before the first step there is a chest already
    expect(waitingChests(freshRoad())).toBe(1);
    const a = feedRoad(freshRoad(), 140, { levels: 1 });
    expect(a.gain).toEqual({ steps: 140, before: 0, after: 140, chests: 0, gifts: 0 });
    const b = feedRoad(a.road, 60, { levels: 1 });
    expect(b.gain.chests).toBe(1);
    expect(waitingChests(b.road)).toBe(2);
    expect(feedRoad(b.road, 35, { levels: 1 }).gain.chests).toBe(0);
  });

  test('every chest holds a picture, every fifth something new, and it is opened once', () => {
    const rnd = luck(7);
    let r = { ...freshRoad(), steps: chestTotal(130) };
    const accessories: any[] = [];
    const stickers: any[] = [];
    let luckyOnes = 0;
    for (let n = 1; n <= 130; n++) {
      const o = openChest(r, 'road', { accessories, stickers }, rnd)!;
      expect(o.number).toBe(n);
      expect(o.chest).toBe(n % 5 ? 'small' : 'big');
      expect(o.loot.filter((l) => l.kind === 'picture')).toHaveLength(n % 5 ? 1 : 2);
      expect(o.loot.filter((l) => l.kind === 'coins')).toHaveLength(1);
      // no food: that comes from playing
      expect(o.loot.every((l) => ['picture', 'coins', 'decor', 'accessory', 'sticker'].includes(l.kind))).toBe(true);
      const lucky = o.loot.filter((l) => l.kind === 'accessory' && LUCKY_ITEMS.includes(l.id));
      if (n % 5 === 0) expect(o.loot.some((l) => l.kind === 'decor')).toBe(true);
      luckyOnes += lucky.length;
      const items = o.loot.filter((l) => (l.kind === 'accessory' && !LUCKY_ITEMS.includes(l.id)) || l.kind === 'sticker');
      expect(items).toHaveLength(n % 5 === 0 && n <= BIG_ITEMS.length * 5 ? 1 : 0);
      for (const i of items) {
        const list = i.kind === 'accessory' ? accessories : stickers;
        expect(list).not.toContain((i as any).id);
        list.push((i as any).id);
      }
      r = o.road;
    }
    expect(openChest(r, 'road', NOTHING, rnd)).toBeNull();
    expect(accessories.length + stickers.length).toBe(BIG_ITEMS.length);
    // a hundred small chests: a handful of them had something nobody can buy
    expect(luckyOnes).toBeGreaterThan(0);
    expect(luckyOnes).toBeLessThan(16);
    expect(new Set(r.pics).size).toBe(r.pics.length);
  });

  test('an outfit is something to work towards, and doubles keep the luck honest', () => {
    let first = 0;
    let whole = 0;
    const RUNS = 60;
    for (let k = 1; k <= RUNS; k++) {
      const rnd = luck(k * 101);
      let r: RoadState = { ...freshRoad(), steps: 1e6, gifts: [] };
      let page = 0;
      let n = 0;
      while (r.pics.length < ONE.length) {
        r = openChest(r, 'road', NOTHING, rnd)!.road;
        n++;
        let want = followed(r)?.pictures.find((p) => !r.pics.includes(p.id));
        for (let next = want && swapFor(r, want.id); next; next = want ? swapFor(r, want.id) : null) {
          r = next;
          want = followed(r)?.pictures.find((p) => !r.pics.includes(p.id));
        }
        if (!page && waitingPrizes(r).length) page = n;
      }
      first += page / RUNS;
      whole += n / RUNS;
    }
    // chests of the road only: the ones of the week come on top
    expect(first).toBeGreaterThan(25);
    expect(first).toBeLessThan(45);
    expect(whole).toBeGreaterThan(110);
    expect(whole).toBeLessThan(165);
  });

  test('a golden picture never comes out of an ordinary chest, and only as a new one', () => {
    const golden = new Set(PICTURES.filter((p) => p.gold).map((p) => p.id));
    const rnd = luck(23);
    const seen = { small: 0, big: 0, week1: 0, week2: 0, week3: 0 };
    for (let run = 0; run < 40; run++) {
      let r: RoadState = { ...freshRoad(), steps: 1e6, gifts: ['week1', 'week2', 'week3'] };
      for (let n = 0; n < 45; n++) {
        const o = openChest(r, n < 3 ? 'week' : 'road', NOTHING, rnd)!;
        for (const l of o.loot)
          if (l.kind === 'picture' && golden.has(l.id)) {
            seen[o.chest]++;
            expect(l.isNew).toBe(true);
          }
        r = o.road;
      }
    }
    expect(seen.small).toBe(0);
    // 8 big chests in a run, one in five
    expect(seen.big).toBeGreaterThan(38);
    expect(seen.big).toBeLessThan(90);
    expect(seen.week3 + seen.week2 + seen.week1).toBeGreaterThan(15);
  });

  test('with everything found, a chest still pays', () => {
    const r = { ...freshRoad(), steps: chestTotal(1000), opened: 994, pics: all };
    const o = openChest(r, 'road', { accessories: ACCESSORIES.map((a) => a.id), stickers: STICKERS.map((s) => s.id) }, luck(3))!;
    expect(o.chest).toBe('big');
    expect(o.road.doubles).toBe(0);
    expect(o.loot.filter((l) => l.kind === 'picture').every((l) => l.kind === 'picture' && l.coins === DOUBLE_COINS)).toBe(true);
    const purse = o.loot.find((l) => l.kind === 'coins')!;
    expect(purse.kind === 'coins' && purse.amount).toBeGreaterThanOrEqual(CHESTS.big.coins[0] + BIG_AFTER);
  });
});

describe('golden pieces for everybody', () => {
  const golden = PICTURES.filter((p) => p.gold && setOf(p.id).vol === 2).map((p) => p.id);
  test('two you do not have, first of the page you are furthest with', () => {
    const r: RoadState = { ...freshRoad(), pics: ['honey-1', 'honey-2', 'toys-1', 'toys-8'] };
    const a = giveGold(r, 2, 2);
    expect(a.ids).toHaveLength(2);
    expect(a.ids[0]).toBe('honey-8');
    expect(a.ids).not.toContain('toys-8');
    for (const id of a.ids) expect(golden).toContain(id);
    expect(a.road.pics).toEqual([...r.pics, ...a.ids]);
    expect(giveGold({ ...r, pics: golden.slice(1) }, 2, 2).ids).toEqual([golden[0]]);
    expect(giveGold({ ...r, pics: golden }, 2, 2)).toMatchObject({ ids: [], road: { pics: golden } });
  });
});

describe('the album', () => {
  test('a few doubles are one picture of your own choice, a golden one takes a lot more', () => {
    const r = { ...freshRoad(), doubles: SWAP + 1 };
    const a = swapFor(r, 'sea-7')!;
    expect(a.pics).toEqual(['sea-7']);
    expect(a.doubles).toBe(1);
    expect(swapFor(a, 'sea-1')).toBeNull();
    expect(swapFor({ ...r, pics: ['sea-7'] }, 'sea-7')).toBeNull();
    expect(swapFor(r, 'sea-8')).toBeNull();
    expect(swaps(r)).toEqual({ common: 1, gold: 0 });
    const rich = { ...freshRoad(), doubles: GOLD_SWAP };
    expect(swapFor(rich, 'sea-8')).toMatchObject({ pics: ['sea-8'], doubles: 0 });
    expect(swaps(rich)).toEqual({ common: Math.floor(GOLD_SWAP / SWAP), gold: 1 });
    // only golden ones left: ordinary choices are no use any more
    expect(swaps({ ...rich, pics: PICTURES.filter((p) => !p.gold).map((p) => p.id) })).toEqual({ common: 0, gold: 1 });
    expect(swaps({ ...rich, pics: all })).toEqual({ common: 0, gold: 0 });
    for (const id of ['nope', '__proto__', 'sea-9']) expect(swapFor(r, id)).toBeNull();
  });

  test('the page you follow comes more often, and moves on when it is full', () => {
    const rnd = luck(11);
    let r: RoadState = { ...freshRoad(), focus: 'desert', steps: 1e6 };
    let hits = 0;
    for (let run = 0; run < 60; run++) {
      r = { ...freshRoad(), focus: 'desert', steps: 1e6 };
      for (let i = 0; i < 8; i++) {
        const o = openChest(r, 'road', NOTHING, rnd)!;
        hits += o.loot.filter((l) => l.kind === 'picture' && l.id.startsWith('desert')).length;
        r = o.road;
      }
    }
    // one of the eight pages, and still more than twice its share
    expect(hits / (60 * 9)).toBeGreaterThan(0.25);
    const full = { ...freshRoad(), focus: 'desert', pics: [...ALBUM.find((s) => s.id === 'desert')!.pictures.map((p) => p.id), 'candy-1', 'sea-1', 'sea-2'] };
    expect(followed(full)?.id).toBe('sea');
    expect(followed({ ...full, pics: all })).toBeNull();
    expect(countIn(full, ALBUM[0])).toBe(2);
  });

  test('the prize of a page is handed out once', () => {
    const r = { ...freshRoad(), pics: ALBUM[0].pictures.map((p) => p.id) };
    expect(takePrize(r, 'candy')).toBeNull();
    const a = takePrize(r, 'sea')!;
    expect(a.set.prize).toBe('tidalKing');
    expect(takePrize(a.road, 'sea')).toBeNull();
    expect(waitingPrizes(a.road)).toHaveLength(0);
  });
});

describe('every week', () => {
  test('a week runs from Monday to Sunday', () => {
    expect(weekKey(new Date(2026, 11, 21))).toBe('2026-12-21');
    expect(weekKey(new Date(2026, 11, 27, 23, 59))).toBe('2026-12-21');
    expect(weekKey(new Date(2026, 11, 28))).toBe('2026-12-28');
    expect(weekKey(new Date(2027, 0, 3))).toBe('2026-12-28');
    expect(nextWeek(new Date(2026, 11, 23, 12).getTime())).toBe(new Date(2026, 11, 28).getTime());
    expect(nextWeek(new Date(2026, 11, 28).getTime())).toBe(new Date(2027, 0, 4).getTime());
  });

  test('three chests a week, each once, and they wait for you', () => {
    let r = walk(freshRoad(), WEEK_GOALS[0] - 1, '2026-12-21');
    expect(r.gifts).toEqual([]);
    r = walk(r, 1, '2026-12-21');
    expect(r.gifts).toEqual(['week1']);
    r = walk(r, 5000, '2026-12-21');
    expect(r.gifts).toEqual(['week1', 'week2', 'week3']);
    r = walk(r, 5000, '2026-12-21');
    expect(r.gifts).toHaveLength(3);
    // a new week: empty again, but nothing is lost
    r = walk(r, 700, '2026-12-28');
    expect(r.week).toEqual({ key: '2026-12-28', steps: 700, won: 1 });
    expect(r.gifts).toEqual(['week1', 'week2', 'week3', 'week1']);
    const o = openChest(r, 'week', NOTHING, luck(5))!;
    expect(o.chest).toBe('week1');
    expect(o.road.gifts).toHaveLength(3);
    expect(o.road.opened).toBe(r.opened);
  });
});

describe('in the game', () => {
  const start = useGame.getState();
  const g = useGame.getState;
  const run = { challenges: [true, true] as [boolean, boolean], timeMs: 60000, moves: 10, hintsUsed: 0 };
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(PASS.starts + 86400_000);
    useGame.setState({ ...start, coins: 1000, records: {}, ownedAccessories: [], ownedStickers: [], ownedSkins: ['original'], newItems: [], pass: freshPass(), road: freshRoad() });
  });

  test('the road goes on when the pass is over, missions included', () => {
    vi.setSystemTime(PASS_ENDS + 30 * 86400_000);
    const r = g().completeLevel('colorsort', 0, run);
    expect(r.pass.energy).toBe(0);
    // together with a mission it can be just enough for the second chest
    expect(r.road).toMatchObject({ steps: 140, before: 0, after: g().road.steps, chests: chestAt(g().road.steps) - 1 });
    for (let i = 1; i < 6; i++) g().completeLevel('colorsort', i, run);
    expect(g().road.day.done.length).toBeGreaterThan(0);
    expect(g().road.steps).toBe(6 * 140 + g().road.day.done.length * 120);
  });

  test('opening a chest puts everything where it belongs', () => {
    useGame.setState({ road: { ...freshRoad(), steps: chestTotal(5) } });
    let coins = 1000;
    for (let i = 0; i < 5; i++) {
      const o = g().openChest('road')!;
      coins += o.loot.reduce((n, l) => n + (l.kind === 'coins' ? l.amount : 0), 0);
    }
    expect(g().openChest('road')).toBeNull();
    expect(g().openChest('week')).toBeNull();
    // the big one holds the first cap; a lucky item can come out of any of them
    expect(g().ownedAccessories.filter((id) => !LUCKY_ITEMS.includes(id))).toEqual(['propellerCap']);
    expect(g().newItems).toEqual(g().ownedAccessories);
    expect(g().coins).toBe(coins);
    expect(g().road.pics.length + g().road.doubles).toBe(6);
  });

  test('a present: the next chest holds every missing piece of the first painting, once', () => {
    const all = piecesOf(1);
    const have = ['sea-1', 'sea-8', 'candy-3'];
    useGame.setState({ present: { id: 'a', open: true }, road: { ...freshRoad(), steps: chestTotal(3), pics: [...have, 'honey-1'] } });
    const o = g().openChest('road')!;
    const gift = o.loot.find((l) => l.kind === 'pieces')!;
    if (gift.kind !== 'pieces') throw new Error('no present');
    // whatever else was in it counts too: together it is all of them, and none twice
    const drawn = o.loot.flatMap((l) => (l.kind === 'picture' && l.isNew ? [l.id] : []));
    expect([...have, ...drawn, ...gift.ids].sort()).toEqual(all.map((p) => p.id).sort());
    expect([...g().road.pics].sort()).toEqual([...all.map((p) => p.id), 'honey-1'].sort());
    // the golden ones last, and it comes after the ordinary cards
    const gold = gift.ids.map((id) => id.endsWith('-8'));
    expect(gold.indexOf(true)).toBe(gold.length - gold.filter(Boolean).length);
    // (only something to wear, a rare stroke of luck, is kept for after it)
    const order = showOrder(o.loot);
    expect(order.slice(order.indexOf(gift) + 1).filter((l) => l.kind !== 'accessory')).toEqual([]);
    expect(waitingPrizes(g().road)).toHaveLength(8);
    expect(g().present).toEqual({ id: 'a', open: false });

    // the one after it is a chest like any other, also after a restart
    const kept = JSON.parse(JSON.stringify(useGame.persist.getOptions().partialize!(g())));
    expect(kept.present).toEqual({ id: 'a', open: false });
    expect(g().openChest('road')!.loot.some((l) => l.kind === 'pieces')).toBe(false);
  });

  test('a present can wait in a chest of the week, and is nothing when nothing is missing', () => {
    // (the first chest of the road is there from the start: that one has been opened)
    useGame.setState({ present: { id: 'a', open: true }, road: { ...freshRoad(), opened: 1, gifts: ['week1'] } });
    expect(g().openChest('road')).toBeNull();
    expect(g().present?.open).toBe(true);
    expect(g().openChest('week')!.loot.filter((l) => l.kind === 'pieces')).toHaveLength(1);
    useGame.setState({ present: { id: 'b', open: true }, road: { ...freshRoad(), steps: 1, pics: piecesOf(1).map((p) => p.id) } });
    expect(g().openChest('road')!.loot.some((l) => l.kind === 'pieces')).toBe(false);
    expect(g().present).toEqual({ id: 'b', open: false });
    // nobody else gets one
    useGame.setState({ present: null, road: { ...freshRoad(), steps: 1 } });
    expect(g().openChest('road')!.loot.some((l) => l.kind === 'pieces')).toBe(false);
    expect(g().present).toBeNull();
  });

  test('a full page hands over its outfit', () => {
    useGame.setState({ road: { ...freshRoad(), pics: [...ALBUM[0].pictures, ...ALBUM.find((s) => s.id === 'pirate')!.pictures].map((p) => p.id) } });
    expect(g().claimPage('candy')).toBeNull();
    expect(g().ownedSkins).not.toContain('tidalKing');
    expect(g().claimPage('sea')?.id).toBe('sea');
    expect(g().ownedSkins).toContain('tidalKing');
    expect(g().claimPage('sea')).toBeNull();
    const { owned } = g().home;
    expect(g().claimPage('pirate')?.prize).toBe('captainBlackpaw');
    expect(g().ownedSkins).toContain('captainBlackpaw');
    expect(g().home.owned).toBe(owned);
    // nothing left but the free chest of the start
    expect(chestsToOpen(g().road)).toBe(1);
  });

  test('a hint costs coins, and only when you have them', () => {
    const { coins } = g();
    const used = g().stats.hintsUsed;
    expect(g().buyHint(250)).toBe(true);
    expect(g().coins).toBe(coins - 250);
    expect(g().stats.hintsUsed).toBe(used + 1);
    useGame.setState({ coins: 249 });
    expect(g().buyHint(250)).toBe(false);
    for (const x of [NaN, -5]) expect(g().buyHint(x)).toBe(false);
    expect(g().coins).toBe(249);
  });

  test('outfits of the album cannot be bought', () => {
    useGame.setState({ coins: 99999 });
    // the shop does not even know the word
    expect(g().buy({ kind: 'skin', id: 'sunPharaoh' } as never, 0).ok).toBe(false);
    expect(g().ownedSkins).not.toContain('sunPharaoh');
  });
});

describe('older and damaged saves', () => {
  const g = useGame.getState;
  const load = (save: object) => (useGame as any).persist.getOptions().merge(JSON.parse(JSON.stringify(save)), { ...useGame.getInitialState() }) as ReturnType<typeof useGame.getState>;

  test('everybody starts at the first step, also who played before there was a road', () => {
    const day = { date: '2026-12-23', counts: { levels: 3 }, done: ['any3'] };
    expect(startRoad({ ...freshPass(), energy: FULL_ENERGY + 4200, day })).toEqual({ ...freshRoad(), day });
    expect(load({ records: { 'dreamrooms-1': { completed: true } }, blocks: { runs: 4 } }).road.steps).toBe(0);
  });

  test('a new round: back to zero, and everything that came off the road goes back', () => {
    const { round: _, ...old } = {
      ...freshRoad(),
      steps: 9000,
      opened: 12,
      gifts: ['week1'],
      pics: all,
      prizes: ['sea', 'pirate'],
      doubles: 7,
      focus: 'candy',
      week: { key: weekKey(), steps: 1700, won: 2 },
      day: { date: '2026-12-23', counts: { levels: 3 }, done: ['any3'] },
    };
    const save = {
      coins: 4321,
      ownedSkins: ['original', 'tidalKing', 'drDuddley', 'sakuraShogun'],
      equippedSkin: 'tidalKing',
      ownedAccessories: ['propellerCap', 'kaboom', 'portalGoggles'],
      equipped: { head: 'propellerCap', face: 'portalGoggles' },
      ownedStickers: ['donut', 'portal'],
      podium: [
        { s: 'donut', x: 30, y: 40, r: 0, z: 100 },
        { s: 'portal', x: 60, y: 40, r: 0, z: 100 },
      ],
      newItems: ['donut', 'portalGoggles', 'sakuraShogun'],
      home: { ...g().home, owned: [...g().home.owned, 'lTree-ship', 'bTub-gold'], placed: { ...g().home.placed, [DECOR_MAP['lTree-ship'].slot]: 'lTree-ship' }, pantry: { fish: 4 } },
      road: old,
    };
    const s = load(save);
    expect(s.road).toEqual({ ...freshRoad(), day: old.day });
    expect(s.ownedSkins).toEqual(['original', 'drDuddley']);
    expect(s.equippedSkin).toBe('original');
    expect(s.ownedAccessories.filter((id) => BIG_ITEMS.some((x) => x.id === id))).toEqual([]);
    expect(s.ownedAccessories).toContain('portalGoggles');
    expect(Object.values(s.equipped)).toEqual(['portalGoggles']);
    expect(s.ownedStickers).toEqual(['portal']);
    expect(s.podium.map((x) => x.s)).toEqual(['portal']);
    expect(s.newItems).toEqual(['portalGoggles']);
    expect(s.home.owned).not.toContain('lTree-ship');
    expect(s.home.owned).toContain('bTub-gold');
    expect(Object.values(s.home.placed)).not.toContain('lTree-ship');
    // what does not come from there stays: coins, snacks, the shop, the pass
    expect([s.coins, s.home.pantry.fish]).toEqual([4321, 4]);
    // and it happens once: what is won from now on is kept
    const again = load({ ...save, ...s, ownedSkins: [...s.ownedSkins, 'tidalKing'], road: { ...s.road, steps: 900, opened: 2, pics: ALBUM[0].pictures.map((p) => p.id), prizes: ['sea'] } });
    expect(again.ownedSkins).toContain('tidalKing');
    expect(again.road).toMatchObject({ steps: 900, opened: 2, prizes: ['sea'] });
  });

  test('damage is repaired', () => {
    for (const raw of [undefined, null, 5, 'x', [], {}, { steps: -4 }, { steps: 'many', gifts: 'all', pics: 7, week: 4, day: null }, { steps: Infinity, opened: 99 }]) {
      const r = cleanRoad(raw as any);
      expect(r.steps).toBe(0);
      expect(r.opened).toBe(0);
      expect([r.gifts, r.pics, r.prizes]).toEqual([[], [], []]);
      expect(() => countOnRoad(r, { levels: 3 })).not.toThrow();
    }
    const r = cleanRoad({
      round: ROUND,
      steps: 1000,
      opened: 50,
      pics: ['sea-1', 'sea-1', 'toString', 3],
      prizes: ['sea', 'constructor'],
      focus: '__proto__',
      gifts: ['week1', 'gold', 'week3'],
      doubles: 2.7,
    });
    expect(r).toMatchObject({ steps: 1000, opened: chestAt(1000), pics: ['sea-1'], prizes: [], focus: null, gifts: ['week1', 'week3'], doubles: 2 });
    const good = feedRoad({ ...freshRoad(), pics: ['sea-1'] }, 900, { levels: 2 }).road;
    expect(cleanRoad(JSON.parse(JSON.stringify(good)))).toEqual(good);
  });
});

describe('chests that wait', () => {
  test('one line for every chest that can be opened, each from its own place', () => {
    // the very first one is a present
    expect(chestsWaiting(freshRoad())).toEqual([{ kind: 'small', from: 'road' }]);
    const r = { ...freshRoad(), steps: chestTotal(BIG_EVERY), gifts: ['week1' as const] };
    const w = chestsWaiting(r);
    expect(w).toHaveLength(chestsToOpen(r));
    expect(w.map((x) => x.from)).toEqual([...Array(BIG_EVERY).fill('road'), 'week']);
    expect(w.map((x) => x.kind)).toEqual([...Array(BIG_EVERY - 1).fill('small'), 'big', 'week1']);
  });
});
