/** The Dream Road: endless chests, the picture album, the chests of the week, and hints for coins. */
import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.hoisted(() => {
  const m = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
});
import { ALBUM, PICTURES, setOf, setWith } from '../src/config/album';
import { FULL_ENERGY, PASS, PASS_ENDS, freshPass } from '../src/config/battlepass';
import { ACCESSORIES, SKINS } from '../src/config/cosmetics';
import { DECOR, DECOR_MAP } from '../src/config/home';
import { BIG_EVERY, BIG_ITEMS, DOUBLE_COINS, SWAP, WEEK_GOALS, chestCost, chestOf, isBig } from '../src/config/road';
import { STICKERS } from '../src/config/stickers';
import { bigItem, chestAt, chestTotal, chestsToOpen, cleanRoad, countIn, countOnRoad, feedRoad, followed, freshRoad, nextWeek, openChest, roadProgress, startRoad, swapFor, takePrize, waitingChests, waitingPrizes, walk, weekKey, type RoadState } from '../src/core/road';
import { useGame } from '../src/core/store';
import { ITEMS } from '../src/games/dreamrooms/items';

const NOTHING = { accessories: [], stickers: [] };
/** the same luck every time */
const luck = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};
const all = PICTURES.map((p) => p.id);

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

  test('every outfit and piece of furniture of the album is the prize of exactly one page, and never for sale', () => {
    const skins = ALBUM.flatMap((s) => (s.prize.kind === 'skin' ? [s.prize.id] : []));
    expect(skins.slice().sort()).toEqual(SKINS.filter((s) => s.unlock.type === 'album').map((s) => s.id).sort());
    const decor = ALBUM.flatMap((s) => (s.prize.kind === 'decor' ? s.prize.ids : []));
    expect(new Set(decor).size).toBe(decor.length);
    for (const id of decor) expect(DECOR_MAP[id].price, id).toBeNull();
    expect(setWith('sunPharaoh')?.id).toBe('desert');
    expect(setWith('lTree-ship')?.id).toBe('pirate');
    expect(setWith('drDuddley')).toBeUndefined();
    expect(DECOR.filter((d) => decor.includes(d.id))).toHaveLength(decor.length);
  });

  test('the big chests hold every accessory and sticker of the road once', () => {
    const ids = (k: string) => BIG_ITEMS.filter((r) => r.kind === k).map((r) => r.id as string).sort();
    expect(ids('accessory')).toEqual(ACCESSORIES.filter((a) => a.from === 'road').map((a) => a.id as string).sort());
    expect(ids('sticker')).toEqual(STICKERS.filter((s) => s.from === 'road').map((s) => s.id as string).sort());
    for (const a of ACCESSORIES) if (a.from) expect(a.price, a.id).toBeNull();
    expect(chestOf('propellerCap')).toBe(5);
    expect(chestOf('kaboom')).toBeNull();
    expect(bigItem(5)).toEqual({ kind: 'accessory', id: 'propellerCap' });
    expect(bigItem(BIG_ITEMS.length * BIG_EVERY + BIG_EVERY)).toBeNull();
  });
});

describe('the road', () => {
  test('chests add up and never end', () => {
    let sum = 0;
    for (let n = 1; n <= 400; n++) {
      sum += chestCost(n);
      expect(chestTotal(n)).toBe(sum);
      expect(chestAt(sum)).toBe(n);
      expect(chestAt(sum - 1)).toBe(n - 1);
    }
    expect(roadProgress(0)).toEqual({ at: 0, next: 1, have: 0, need: 100, part: 0 });
    expect(roadProgress(chestTotal(200) + 150)).toEqual({ at: 200, next: 201, have: 150, need: 300, part: 0.5 });
    expect([1, 4, 5, 6, 10].map(isBig)).toEqual([false, false, true, false, true]);
  });

  test('a finished level is a few steps; reaching a chest is told once', () => {
    const a = feedRoad(freshRoad(), 140, { levels: 1 });
    expect(a.gain).toEqual({ steps: 140, before: 0, after: 140, chests: 1, gifts: 0 });
    expect(waitingChests(a.road)).toBe(1);
    expect(feedRoad(a.road, 35, { levels: 1 }).gain.chests).toBe(0);
  });

  test('every chest holds a picture, every fifth something new, and it is opened once', () => {
    const rnd = luck(7);
    let r = { ...freshRoad(), steps: chestTotal(130) };
    const accessories: any[] = [];
    const stickers: any[] = [];
    for (let n = 1; n <= 130; n++) {
      const o = openChest(r, 'road', { accessories, stickers }, rnd)!;
      expect(o.number).toBe(n);
      expect(o.chest).toBe(n % 5 ? 'small' : 'big');
      expect(o.loot.filter((l) => l.kind === 'picture')).toHaveLength(n % 5 ? 1 : 2);
      expect(o.loot.filter((l) => l.kind === 'coins')).toHaveLength(1);
      const items = o.loot.filter((l) => l.kind === 'accessory' || l.kind === 'sticker');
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
    expect(new Set(r.pics).size).toBe(r.pics.length);
  });

  test('doubles keep the luck honest: with swapping, a page is full after a dozen chests and the album after ninety', () => {
    let first = 0;
    let whole = 0;
    const RUNS = 60;
    for (let k = 1; k <= RUNS; k++) {
      const rnd = luck(k * 101);
      let r: RoadState = { ...freshRoad(), steps: 1e6, gifts: [] };
      let page = 0;
      let n = 0;
      while (r.pics.length < PICTURES.length) {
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
    expect(first).toBeGreaterThan(5);
    expect(first).toBeLessThan(13);
    expect(whole).toBeGreaterThan(40);
    expect(whole).toBeLessThan(90);
  });

  test('with everything found, a chest still pays', () => {
    const r = { ...freshRoad(), steps: chestTotal(1000), opened: 994, pics: all };
    const o = openChest(r, 'road', { accessories: ACCESSORIES.map((a) => a.id), stickers: STICKERS.map((s) => s.id) }, luck(3))!;
    expect(o.chest).toBe('big');
    expect(o.road.doubles).toBe(0);
    expect(o.loot.filter((l) => l.kind === 'wild')).toHaveLength(0);
    expect(o.loot.filter((l) => l.kind === 'picture').every((l) => l.kind === 'picture' && l.coins === DOUBLE_COINS)).toBe(true);
    expect(o.loot.find((l) => l.kind === 'coins')).toEqual({ kind: 'coins', amount: 300 + SWAP * DOUBLE_COINS });
  });
});

describe('the album', () => {
  test('two doubles are one picture of your own choice', () => {
    const r = { ...freshRoad(), doubles: 3 };
    const a = swapFor(r, 'sea-8')!;
    expect(a.pics).toEqual(['sea-8']);
    expect(a.doubles).toBe(1);
    expect(swapFor(a, 'sea-1')).toBeNull();
    expect(swapFor({ ...r, pics: ['sea-8'] }, 'sea-8')).toBeNull();
    for (const id of ['nope', '__proto__', 'sea-9']) expect(swapFor(r, id)).toBeNull();
  });

  test('the page you follow comes more often, and moves on when it is full', () => {
    const rnd = luck(11);
    let r: RoadState = { ...freshRoad(), focus: 'desert', steps: 1e6 };
    let hits = 0;
    for (let i = 0; i < 8; i++) {
      const o = openChest(r, 'road', NOTHING, rnd)!;
      hits += o.loot.filter((l) => l.kind === 'picture' && l.id.startsWith('desert')).length;
      r = o.road;
    }
    expect(hits).toBeGreaterThanOrEqual(3);
    const full = { ...freshRoad(), focus: 'desert', pics: [...ALBUM.find((s) => s.id === 'desert')!.pictures.map((p) => p.id), 'candy-1', 'sea-1', 'sea-2'] };
    expect(followed(full)?.id).toBe('sea');
    expect(followed({ ...full, pics: all })).toBeNull();
    expect(countIn(full, ALBUM[0])).toBe(2);
  });

  test('the prize of a page is handed out once', () => {
    const r = { ...freshRoad(), pics: ALBUM[0].pictures.map((p) => p.id) };
    expect(takePrize(r, 'candy')).toBeNull();
    const a = takePrize(r, 'sea')!;
    expect(a.set.prize).toEqual({ kind: 'skin', id: 'tidalKing' });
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
    const r = g().completeLevel('jeweldreams', 0, run);
    expect(r.pass.energy).toBe(0);
    expect(r.road).toMatchObject({ steps: 140, before: 0, chests: 1 });
    for (let i = 1; i < 6; i++) g().completeLevel('jeweldreams', i, run);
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
    expect(g().ownedAccessories).toEqual(['propellerCap']);
    expect(g().newItems).toEqual(['propellerCap']);
    expect(g().coins).toBe(coins);
    expect(g().road.pics.length + g().road.doubles).toBe(6);
  });

  test('a full page hands over its outfit or its furniture', () => {
    useGame.setState({ road: { ...freshRoad(), pics: [...ALBUM[0].pictures, ...ALBUM.find((s) => s.id === 'pirate')!.pictures].map((p) => p.id) } });
    expect(g().claimPage('candy')).toBeNull();
    expect(g().ownedSkins).not.toContain('tidalKing');
    expect(g().claimPage('sea')?.id).toBe('sea');
    expect(g().ownedSkins).toContain('tidalKing');
    expect(g().claimPage('sea')).toBeNull();
    g().claimPage('pirate');
    expect(g().home.owned).toEqual(expect.arrayContaining(['lTree-ship', 'lWall-sea', 'lFloor-deck']));
    expect(chestsToOpen(g().road)).toBe(0);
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
    expect(g().buy({ kind: 'skin', id: 'sunPharaoh' }, 0).ok).toBe(false);
  });
});

describe('older and damaged saves', () => {
  test('energy from after the last tier counts at once; who has played finds a first chest', () => {
    expect(startRoad({ ...freshPass(), energy: FULL_ENERGY + 4200 }, true).steps).toBe(4200);
    expect(startRoad({ ...freshPass(), energy: 900 }, true).steps).toBe(100);
    expect(startRoad(freshPass(), false).steps).toBe(0);
  });

  test('damage is repaired', () => {
    for (const raw of [undefined, null, 5, 'x', [], {}, { steps: -4 }, { steps: 'many', gifts: 'all', pics: 7, week: 4, day: null }, { steps: Infinity, opened: 99 }]) {
      const r = cleanRoad(raw as any);
      expect(r.steps).toBe(0);
      expect(r.opened).toBe(0);
      expect([r.gifts, r.pics, r.prizes]).toEqual([[], [], []]);
      expect(() => countOnRoad(r, { levels: 3 })).not.toThrow();
    }
    const r = cleanRoad({ steps: 1000, opened: 50, pics: ['sea-1', 'sea-1', 'toString', 3], prizes: ['sea', 'constructor'], focus: '__proto__', gifts: ['week1', 'gold', 'week3'], doubles: 2.7 });
    expect(r).toMatchObject({ steps: 1000, opened: chestAt(1000), pics: ['sea-1'], prizes: [], focus: null, gifts: ['week1', 'week3'], doubles: 2 });
    const good = feedRoad({ ...freshRoad(), pics: ['sea-1'] }, 900, { levels: 2 }).road;
    expect(cleanRoad(JSON.parse(JSON.stringify(good)))).toEqual(good);
  });
});
