/** Decorating: what is in the save, what fits where, how cosy it is and how Dudley walks around it all. */
import { describe, expect, test, vi } from 'vitest';
import {
  FURNITURE,
  FURN_MAP,
  HOUSE_MAP,
  MOST,
  PAPERS,
  ROOM_FULL,
  TOP_LEVEL,
  WISHES,
  cosyFor,
  fromOf,
  houseLevel,
  housePrize,
  houseTitle,
  offersOf,
  priceOf,
  worthOf,
  PLUSHES,
  LONDON_DECOR,
  MOON_DECOR,
  CLOCK_DECOR,
  NOTE_DECOR, STORY_DECOR,
  WISH_DECOR,
  PAINTED,
} from '../src/config/furniture';
import { DECOR_MAP, FIRST_DECOR, ROOMS, STAMP_PRIZES, friendReward } from '../src/config/home';
import { cleanHome, freshHome } from '../src/core/care';
import {
  cleanStuff,
  cosyOf,
  cupboard,
  fitsSlot,
  fromSlots,
  grantWish,
  grantable,
  have,
  inUse,
  isOpen,
  levelOf,
  openHouseLevel,
  openWishes,
  spare,
  waitingHouse,
  wishProgress,
  type Thing,
} from '../src/core/layout';
import { BACK, LANE, ROOM_W, STEP, allowed, blocked, bodyOf, covers, firstPlace, footOf, keepIn, nearestFree, reach, riders, route, sitSpot, topsOf } from '../src/home/body';
import { ITEMS, itemDef } from '../src/games/dreamrooms/items';
import { splitKind } from '../src/games/dreamrooms/items/editions';

vi.hoisted(() => {
  (globalThis as any).localStorage = { getItem: () => null, setItem: () => undefined, removeItem: () => undefined };
});
const T0 = new Date(2026, 11, 28, 10, 0).getTime();
let n = 1;
const thing = (id: string, r: number, x = 0, z = 0, o: Partial<Thing> = {}): Thing => ({ n: n++, id, r, x, y: 0, z, t: 0, ...o });
const all = { owned: [...PAPERS, ...FURNITURE].map((f) => f.id), extra: {} };

describe('the furniture shop', () => {
  test('every thing exists once, can be built and has a sensible price', () => {
    expect(new Set(FURNITURE.map((f) => f.id)).size).toBe(FURNITURE.length);
    expect(FURNITURE.length).toBeGreaterThan(400);
    for (const f of FURNITURE) {
      for (const [kind] of f.pieces ?? []) expect(ITEMS[splitKind(kind)[0]], `${f.id}: ${kind}`).toBeTruthy();
      expect(f.name.length, f.id).toBeGreaterThan(1);
      expect(f.name.length, f.name).toBeLessThan(23);
      if (f.price) expect(f.price % 5, f.id).toBe(0);
      if (f.price === null) expect(have({ owned: [], extra: {} }, f.id)).toBe(0);
      expect(f.level ?? 1, f.id).toBeLessThanOrEqual(TOP_LEVEL);
      const b = bodyOf(f.id);
      // it goes through the door, and there is room left to walk
      expect(b.w, f.id).toBeLessThan(4.6);
      expect(b.d, f.id).toBeLessThan(4.6);
      expect(b.h, f.id).toBeLessThan(4);
    }
  });

  test('there is something to buy at every house level', () => {
    for (let l = 1; l <= 8; l++) expect(FURNITURE.filter((f) => f.price !== null && (f.level ?? 1) === l).length, `level ${l}`).toBeGreaterThan(l < 6 ? 5 : 1);
  });

  test('offers change every day and are things you can really buy', () => {
    const days = ['2026-12-23', '2026-12-24', '2026-12-25'].map((d) => offersOf(d, 2));
    expect(new Set(days.map((d) => d.join())).size).toBe(3);
    for (const id of days.flat()) {
      expect(FURN_MAP[id].price, id).toBeGreaterThan(0);
      expect(FURN_MAP[id].level ?? 1, id).toBeLessThanOrEqual(2);
    }
    expect(offersOf('2026-12-24', 2)).toEqual(days[1]);
  });

  test('what everybody has is free the first time only', () => {
    expect(priceOf(DECOR_MAP['lSeat-sofa'], 0)).toBe(0);
    expect(priceOf(DECOR_MAP['lSeat-sofa'], 1)).toBeGreaterThan(0);
  });
});

describe('the house in the save', () => {
  test('a house from before moving things keeps its arrangement', () => {
    const h = cleanHome({ owned: ['lSeat-yarn', 'bTub-gold', 'kWall-tiles'], placed: { lSeat: 'lSeat-yarn', bTub: 'bTub-gold', kWall: 'kWall-tiles', nBed: 'nope' } }, T0);
    const ids = h.stuff.map((t) => t.id);
    expect(ids).toContain('lSeat-yarn');
    expect(ids).toContain('bTub-gold');
    expect(ids).toContain('nBed-basket');
    expect(h.placed.kWall).toBe('kWall-tiles');
    // the old sofa waits in the cupboard, and is not lost
    expect(cupboard(h).map((x) => x.id)).toContain('lSeat-sofa');
    // and once it has moved, it stays moved
    const moved = { ...h, stuff: h.stuff.map((t) => (t.id === 'lSeat-yarn' ? { ...t, x: 1.5, z: 1, t: 3, s: 1, v: 0 } : t)) };
    expect(cleanHome(JSON.parse(JSON.stringify(moved)), T0).stuff).toEqual(moved.stuff);
    expect(cleanHome(JSON.parse(JSON.stringify(h)), T0)).toEqual(h);
  });

  test('the first arrangement fits: nothing stands in something else', () => {
    const list = fromSlots();
    for (const t of list) {
      expect(blocked(t, list), t.id).toBe(false);
      expect(allowed(t.id, t.r), t.id).toBeNull();
    }
    expect(new Set(list.map((t) => t.n)).size).toBe(list.length);
  });

  test('nonsense, things you do not have and too many of them are left out', () => {
    const own = { owned: [...FIRST_DECOR, 'chair'], extra: { chair: 1 } };
    const raw = [null, 5, { id: 'nope' }, { id: 'constructor' }, ...Array.from({ length: 5 }, (_, i) => thing('chair', 1, i)), thing('hPond', 1), { id: 'chair', n: 'x', r: 99, x: NaN, z: 1e9 }];
    const s = cleanStuff(raw, own);
    expect(inUse(s, 'chair')).toBe(2);
    expect(inUse(s, 'hPond')).toBe(0);
    for (const t of s) expect([t.x, t.y, t.z, t.t].every(Number.isFinite)).toBe(true);
    // there is always a bathtub in the bathroom and a bed in the bedroom
    expect(s.some((t) => t.r === 2 && FURN_MAP[t.id].tub)).toBe(true);
    expect(s.some((t) => t.r === 3 && FURN_MAP[t.id].need === 'bed')).toBe(true);
    const crowd = cleanStuff(
      Array.from({ length: 200 }, (_, i) => thing(FURNITURE[i % 40].id, 1)),
      null,
    );
    expect(crowd.filter((t) => t.r === 1).length).toBeLessThanOrEqual(ROOM_FULL);
    for (const id of new Set(crowd.map((t) => t.id))) expect(inUse(crowd, id)).toBeLessThanOrEqual(MOST);
  });

  test('walls, floors and the garden fence each have their own kind', () => {
    expect(fitsSlot('kWall-tiles', 'nWall')).toBe(true);
    expect(fitsSlot('kWall-tiles', 'nFloor')).toBe(false);
    expect(fitsSlot('kWall-tiles', 'gWall')).toBe(false);
    const fence = PAPERS.find((p) => p.fence)!;
    expect(fitsSlot(fence.id, 'gWall')).toBe(true);
    expect(fitsSlot(fence.id, 'lWall')).toBe(false);
    for (const p of PAPERS) expect(HOUSE_MAP[p.id]).toBe(p);
  });
});

describe('cosy points and house levels', () => {
  test('more different things make it cosier; ten of the same do not', () => {
    const h = freshHome(T0);
    const one = cosyOf({ ...h, stuff: [...h.stuff, thing('monstera', 1)] });
    const two = cosyOf({ ...h, stuff: [...h.stuff, thing('monstera', 1), thing('monstera', 1)] });
    const many = cosyOf({ ...h, stuff: [...h.stuff, ...Array.from({ length: 9 }, () => thing('monstera', 1))] });
    expect(one - h.cosy).toBe(worthOf(FURN_MAP.monstera));
    expect(two).toBeGreaterThan(one);
    expect(many).toBe(two);
    expect(levelOf(h)).toBe(1);
  });

  test('levels go up, and each one has a present', () => {
    for (let l = 2; l <= TOP_LEVEL; l++) {
      expect(cosyFor(l)).toBeGreaterThan(cosyFor(l - 1));
      expect(houseLevel(cosyFor(l)).level).toBe(l);
      expect(housePrize(l).length).toBeGreaterThan(0);
      for (const p of housePrize(l)) if (p.kind === 'decor') expect(FURN_MAP[p.id].price, p.id).toBeNull();
    }
    expect(TOP_LEVEL).toBe(40);
    expect(new Set(Array.from({ length: TOP_LEVEL }, (_, i) => houseTitle(i + 1))).size).toBeGreaterThan(20);
    // a prize belongs to one level only, and says where it comes from
    const prizes = [...Array.from({ length: 70 }, (_, i) => friendReward(i + 2)), ...Array.from({ length: TOP_LEVEL - 1 }, (_, i) => housePrize(i + 2))]
      .flat()
      .flatMap((p) => (p.kind === 'decor' ? [p.id] : []));
    expect(new Set(prizes).size).toBe(prizes.length);
    for (const id of prizes) expect(fromOf(id), id).toMatch(/level \d+/);
    // (tests/london, tests/wishjar and tests/notes look after the ones of the pass, the jar and the notes, tests/moon after the ones of the way to 100%, tests/bigben after the ones of the clock)
    const elsewhere = new Set([...LONDON_DECOR, ...WISH_DECOR, ...NOTE_DECOR, ...STORY_DECOR, ...MOON_DECOR, ...CLOCK_DECOR, ...Object.values(PAINTED).map((id) => [id])].map(([id]) => id));
    for (const f of FURNITURE) if (f.price === null) expect(prizes.includes(f.id) || STAMP_PRIZES.includes(f.id) || PLUSHES.some((p) => p.id === f.id) || elsewhere.has(f.id), f.id).toBe(true);
    // the whole shop is far more than enough for the last level
    expect(FURNITURE.reduce((s, f) => s + worthOf(f), 0)).toBeGreaterThan(cosyFor(TOP_LEVEL) * 1.5);
    // and there is room for it: a house full of nice things gets there without the giants of the garden
    const kinds = FURNITURE.filter((f) => bodyOf(f.id).mount !== 'floor' || bodyOf(f.id).w * bodyOf(f.id).d < 6)
      .map(worthOf)
      .sort((a, b) => b - a);
    expect(kinds.slice(0, 200).reduce((a, b) => a + b, 0)).toBeGreaterThan(cosyFor(TOP_LEVEL) * 0.95);
  });

  test('the garden and the tree house open with their level', () => {
    let h = { ...freshHome(T0), cosy: cosyFor(3) };
    expect(isOpen(h, 4)).toBe(false);
    expect(waitingHouse(h)).toBe(2);
    h = openHouseLevel(h)!.home;
    const three = openHouseLevel(h)!;
    expect(three.prizes.some((p) => p.kind === 'room' && p.id === 'garden')).toBe(true);
    h = three.home;
    expect(isOpen(h, 4)).toBe(true);
    expect(isOpen(h, 5)).toBe(false);
    expect(openHouseLevel(h)).toBeNull();
    expect(ROOMS).toHaveLength(6);
  });
});

describe('wishes', () => {
  test('every wish can come true with things the shop sells by then', () => {
    expect(new Set(WISHES.map((w) => w.id)).size).toBe(WISHES.length);
    for (const w of WISHES) {
      const sold = FURNITURE.filter((f) => f.price !== null && (f.level ?? 1) <= Math.max(2, (w.level ?? 1) + 1));
      if (w.paper) continue;
      for (const g of w.set ?? []) {
        for (const id of g) expect(FURN_MAP[id], `${w.id}: ${id}`).toBeTruthy();
        expect(
          g.some((id) => sold.some((f) => f.id === id)),
          `${w.id}: ${g}`,
        ).toBe(true);
      }
      for (const id of w.ids ?? []) expect(FURN_MAP[id], `${w.id}: ${id}`).toBeTruthy();
      if (!w.set && !w.cats?.includes('prize')) expect(sold.filter((f) => w.ids?.includes(f.id) || w.cats?.includes(f.cat)).length, w.id).toBeGreaterThanOrEqual(w.n);
    }
  });

  test('a wish counts what stands in the right room, and pays once', () => {
    let h = freshHome(T0);
    const [plant] = openWishes(h);
    expect(plant.id).toBe('plant1');
    h = { ...h, owned: [...h.owned, 'cactus'] };
    const inRoom = (r: number) => ({ ...h, stuff: [...h.stuff, thing('cactus', r)] });
    expect(wishProgress(inRoom(1), plant)).toEqual([0, 1]);
    expect(wishProgress(inRoom(2), plant)).toEqual([1, 1]);
    expect(grantWish(inRoom(1), 'plant1')).toBeNull();
    expect(grantable(inRoom(2)).map((w) => w.id)).toContain('plant1');
    const got = grantWish(inRoom(2), 'plant1')!;
    expect(got.coins).toBe(plant.coins);
    expect(got.home.hearts).toBeGreaterThan(h.hearts);
    expect(grantWish(got.home, 'plant1')).toBeNull();
    expect(openWishes(got.home)).toHaveLength(3);
  });

  test('a set has to stand together', () => {
    const h = freshHome(T0);
    const read = WISHES.find((w) => w.id === 'read')!;
    const base = { ...h, stuff: h.stuff.filter((t) => !read.set!.flat().includes(t.id)) };
    expect(wishProgress({ ...base, stuff: [...base.stuff, thing('hBeanbag', 1), thing('floorLamp', 3), thing('books', 0)] }, read)[0]).toBe(1);
    expect(wishProgress({ ...base, stuff: [...base.stuff, thing('hBeanbag', 1), thing('floorLamp', 1), thing('books', 1)] }, read)).toEqual([3, 3]);
  });
});

describe('what fits where', () => {
  test('things stay between the walls and off the path in front', () => {
    for (const f of FURNITURE)
      for (const [x, z, t] of [
        [9, 9, 0],
        [-9, -9, 3],
        [3, 0, 7],
        [0, 5, 6],
      ] as const) {
        const k = keepIn(thing(f.id, 1, x, z, { t, y: bodyOf(f.id).mount === 'wall' ? x : 0 }));
        const [rx, rz] = reach(footOf(k));
        if (bodyOf(f.id).mount === 'wall') continue;
        if (rx * 2 < ROOM_W - 0.1) expect(Math.abs(k.x) + rx, f.id).toBeLessThanOrEqual(ROOM_W / 2 + 0.001);
        expect(k.z - rz, f.id).toBeGreaterThanOrEqual(BACK);
        if (rz * 2 < 3 && bodyOf(f.id).mount !== 'flat') expect(k.z + rz, f.id).toBeLessThanOrEqual(LANE + 0.02);
      }
  });

  test('nothing stands in something else; there is always the nearest free place', () => {
    const sofa = thing('lSeat-sofa', 1, 0, 0);
    const chair = thing('chair', 1, 0.2, 0.1);
    expect(blocked(chair, [sofa])).toBe(true);
    const free = nearestFree(chair, [sofa])!;
    expect(blocked(free, [sofa])).toBe(false);
    expect(Math.hypot(free.x - chair.x, free.z - chair.z)).toBeLessThan(2.4);
    // rugs do not mind, and neither does the next room
    expect(blocked(thing('rugRect', 1), [sofa])).toBe(false);
    expect(blocked({ ...chair, r: 0 }, [sofa])).toBe(false);
  });

  test('little things stand on tables and come along', () => {
    const table = thing('coffeeTable', 1, 1, 0, { t: 3 });
    const [top] = topsOf(table);
    const mug = thing('mug', 1, table.x, table.z, { y: top.y });
    expect(riders(table, [table, mug]).map((t) => t.id)).toEqual(['mug']);
    expect(riders(table, [table, { ...mug, x: -2 }])).toHaveLength(0);
    expect(blocked(mug, [table])).toBe(false);
    const placed = firstPlace('teaSet', 1, 99, [table])!;
    expect(placed.y).toBeCloseTo(top.y, 5);
  });

  test('a new thing finds a good place by itself in every room', () => {
    for (const r of [0, 1, 2, 3, 4, 5]) {
      const list: Thing[] = fromSlots().filter((t) => t.r === r);
      for (const id of ['bookcase', 'monstera', 'mirror', 'hBeanbag', 'books', 'rugRect', 'hTvRetro']) {
        if (allowed(id, r)) continue;
        const t = firstPlace(id, r, 500 + list.length, list);
        // the tub takes most of the bathroom: there the last big thing may not fit any more
        if (!t && r === 2 && list.length >= 9) continue;
        expect(t, `${id} in ${ROOMS[r].id}`).not.toBeNull();
        expect(blocked(t!, list), id).toBe(false);
        list.push(t!);
      }
    }
  });

  test('pictures need a wall, and the bathtub stays in the bathroom', () => {
    expect(allowed('mirror', 4)).toMatch(/wall/);
    expect(allowed('mirror', 5)).toBeNull();
    expect(allowed('bTub-gold', 1)).toMatch(/bathroom/);
    expect(allowed('bTub-gold', 2)).toBeNull();
  });
});

describe('Dudley walks around the furniture', () => {
  test('he finds a place to sit where nothing stands on him', () => {
    const busy = [thing('diningTable', 1, 0, 0.9), thing('hBeanbag', 1, -1.6, 1.4), thing('lSeat-sofa', 1, 1.4, -1.9)];
    const [x, z] = sitSpot(1, [0, 0.9], busy);
    for (const t of busy) expect(covers(footOf(t), x, z, 0.3), t.id).toBe(false);
    expect(sitSpot(1, [0, 0.9], [])[0]).toBeCloseTo(0, 0);
  });

  test('his way goes around tables and through the open front of the rooms', () => {
    const table = thing('diningTable', 1, 0, 0.6);
    const things = [table, thing('bookcase', 1, 2, -2)];
    const from: [number, number] = [STEP - 2.2, 0.6];
    const to: [number, number] = [STEP + 2.2, 0.6];
    const way = [from, ...route(from, to, things)];
    expect(way.at(-1)).toEqual(to);
    expect(way.length).toBeGreaterThan(2);
    const f = { ...footOf(table), x: STEP + table.x };
    for (let i = 1; i < way.length; i++)
      for (let k = 0; k <= 20; k++) {
        const x = way[i - 1][0] + ((way[i][0] - way[i - 1][0]) * k) / 20;
        const z = way[i - 1][1] + ((way[i][1] - way[i - 1][1]) * k) / 20;
        expect(covers(f, x, z, 0.1)).toBe(false);
      }
    // to the next room: not through the wall
    const over = [[0, -1] as [number, number], ...route([0, -1], [STEP, -1], [])];
    for (let i = 1; i < over.length; i++) {
      const [a, b] = [over[i - 1], over[i]];
      const wall = STEP / 2;
      if (a[0] < wall !== b[0] < wall) expect(a[1] + ((b[1] - a[1]) * (wall - a[0])) / (b[0] - a[0])).toBeGreaterThan(0.6);
    }
  });

  test('even a room that is packed does not lock him up', () => {
    const packed = Array.from({ length: 12 }, (_, i) => thing('stool', 1, -2.6 + (i % 6) * 1.04, 0.2 + Math.floor(i / 6) * 1.1));
    const way = route([STEP, -1.5], [STEP * 2, 1], packed);
    expect(way.at(-1)).toEqual([STEP * 2, 1]);
  });
});

test('sizes come from the models themselves', () => {
  for (const f of FURNITURE) for (const [kind] of f.pieces ?? []) for (const y of itemDef(kind).surfaces ?? []) expect(y, kind).toBeLessThanOrEqual(itemDef(kind).size[1] + 0.01);
  expect(spare({ ...all, stuff: [] }, 'window')).toBe(5);
});
