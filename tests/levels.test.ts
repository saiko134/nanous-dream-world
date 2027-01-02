import { writeFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { baseRoom, ROOM_COUNT, roomDef, roomLevel, roomName, roomWorld } from '../src/games/dreamrooms/levels';
import { ALWAYS_ON, FURNITURE, goodsFor, hasStock, listedKinds, roomStock, WALL_FITTINGS } from '../src/games/dreamrooms/levels/stock';
import { furnishRoom } from '../src/games/dreamrooms/levels/furnish';
import { TRIES } from '../src/games/dreamrooms/levels/tries';
import { groundOf, isPlace, placeDef, placeNames, placeOf } from '../src/games/dreamrooms/places';
import { outOfSight, placeKinds, readList } from '../src/games/dreamrooms/places/compose';
import { SIGHT } from '../src/games/dreamrooms/places/site';
import { INDOOR, ITEMS } from '../src/games/dreamrooms/items';
import type { Slot } from '../src/games/dreamrooms/roomDef';
import { ISO_DIR } from '../src/games/dreamrooms/roomScene';
import { rangeFor, validateRoom } from '../src/games/dreamrooms/validate';
import { levelName, PER_WORLD, ROOMS as OLD_ROOMS, worldIndex } from '../src/config/games';

const ALL = Array.from({ length: ROOM_COUNT }, (_, i) => i);
const ROOMS = ALL.filter((i) => !isPlace(roomName(i)));
const PLACES = ALL.filter((i) => isPlace(roomName(i)));

/** things per room in version 1.1.0: "at least twice as many" is measured against these */
const BEFORE: Record<string, number> = {
  "Cozy Bedroom": 14, "Pink Bathroom": 13, "Morning Kitchen": 14, "Creative Study": 14, "Cozy Living Room": 15, "Sunny Nursery": 13, "Breakfast Corner": 13, "Tea Room": 13, "Cat Lounge": 12, "Music Corner": 14, "Home Office": 15, Sunroom: 13, "Attic Hideaway": 13, "Game Room": 14, "Dining Room": 14, "Pastel Kids Room": 14, "Cottage Kitchen": 15, "Movie Night Den": 15,
  "Flower Shop": 24, "French Bakery": 23, "Cat Café": 22, "Vintage Bookstore": 25, "Ice Cream Shop": 21, "Candy Shop": 19, "Toy Store": 23, "Record Store": 20, "Handbag Boutique": 23, "Antique Shop": 23, "Pâtisserie": 23, "Coffee Roastery": 24, "Art Gallery": 20, "Cupcake Café": 23, "Bridal Boutique": 24, "Chocolate Shop": 25, "Jewellery Store": 24,
  "Beach House": 31, "Tropical Villa": 32, "Mountain Cabin": 38, "Japanese Garden House": 31, "Luxury Hotel Suite": 32, "Lighthouse Room": 32, "Greek Island Villa": 31, "Seaside Café": 32, "Alpine Chalet": 35, "Desert Riad": 34, "Overwater Bungalow": 37, "Castle Guest Room": 36, "Tuscan Villa Kitchen": 38, "Hot Spring Inn": 39,
  "Fairy Treehouse": 48, "Enchanted Library": 54, "Underwater Bedroom": 46, "Cloud Palace": 48, "Moonlight Observatory": 52, "Wizard's Study": 45, "Potion Shop": 46, "Crystal Cave": 45, "Mermaid Grotto": 48, "Candy Castle": 50, "Ice Palace": 49, "Dragon's Treasure Room": 45, "Rainbow Bakery": 52,
  "Princess Dressing Room": 62, "Luxury Penthouse": 65, "Dream Cinema": 61, "Romantic Paris Apartment": 61, "Grand Ballroom": 63, "Royal Bedroom Suite": 64, "Fashion Atelier": 65, "Spa Palace": 61, "Concert Hall": 67, "Grand Library": 70, "Royal Tea Salon": 73, "Golden Bathhouse": 67, "Dream Nursery Suite": 76, "Pastry Palace": 78, "Jewel Vault": 73, "Sweet Dreams Penthouse": 71, "Nanou's Dream Mansion": 71,
};

const everything = (i: number) => {
  const r = roomLevel(i);
  return [...r.fixed, ...r.slots];
};
const box = (s: Slot) => ({ x0: s.pos[0] - s.foot[0] / 2, x1: s.pos[0] + s.foot[0] / 2, z0: s.pos[2] - s.foot[1] / 2, z1: s.pos[2] + s.foot[1] / 2 });
/** how far two things stand apart */
const apart = (a: Slot, b: Slot) => {
  const p = box(a);
  const q = box(b);
  return Math.hypot(Math.max(0, p.x0 - q.x1, q.x0 - p.x1), Math.max(0, p.z0 - q.z1, q.z0 - p.z1));
};

describe('Dream Rooms levels', () => {
  test('125 levels in 5 worlds, names match the level map', () => {
    expect(ROOM_COUNT).toBe(125);
    OLD_ROOMS.worlds.forEach((w) => expect(w.levels.length).toBe(PER_WORLD));
    for (const i of ALL) {
      expect(roomName(i)).toBe(levelName('dreamrooms', i));
      expect(roomWorld(i)).toBe(worldIndex(i));
    }
    expect(roomName(124)).toBe("Nanou's Dream Mansion");
  });

  test('every level has its own name', () => {
    expect(new Set(ALL.map(roomName)).size).toBe(ROOM_COUNT);
  });

  test('a good part of the levels is not a room at all', () => {
    expect(PLACES.length).toBe(44);
    expect(placeNames().filter((n) => !ALL.some((i) => roomName(i) === n))).toEqual([]);
    // some in every world, and the first one early on
    for (let w = 0; w < 5; w++) expect(PLACES.filter((i) => roomWorld(i) === w).length).toBeGreaterThanOrEqual(6);
    expect(PLACES[0]).toBeLessThan(4);
  });

  /* Which of the possible layouts is the best is worked out here and saved, so
     that a phone does not have to. After changing lists or furniture:
       UPDATE_TRIES=1 npx vitest run tests/levels.test.ts */
  test('the best layout of every level is known beforehand', () => {
    const best: Record<string, number> = {};
    for (const i of ALL) {
      const name = roomName(i);
      const t = (i % PER_WORLD) / (PER_WORLD - 1);
      const d = isPlace(name) ? placeDef(name, roomWorld(i), t, undefined, true) : furnishRoom(baseRoom(i), roomWorld(i), undefined, true);
      if (d.took) best[name] = d.took;
    }
    if (process.env.UPDATE_TRIES) {
      const lines = Object.entries(best).map(([k, v]) => `  ${JSON.stringify(k)}: ${v},`);
      writeFileSync('src/games/dreamrooms/levels/tries.ts', `/** Which try gave the best layout (0 when not listed). Written by tests/levels.test.ts. */\nexport const TRIES: Record<string, number> = {\n${lines.join('\n')}\n};\n`);
    } else expect(best).toEqual(TRIES);
  });

  for (const i of ALL) {
    test(`${i + 1}. ${roomName(i)}: valid layout`, () => {
      const def = roomDef(i);
      expect(def.name).toBe(roomName(i));
      const issues = validateRoom(def, roomWorld(i));
      expect(issues.filter((x) => x.severity === 'error' || x.msg === 'no cat spots').map((x) => x.msg)).toEqual([]);
    });
  }

  test('levels grow busier world by world', () => {
    const avg = [0, 1, 2, 3, 4].map((w) => {
      const n = ALL.filter((i) => roomWorld(i) === w).map((i) => roomLevel(i).slots.length);
      return n.reduce((a, b) => a + b, 0) / n.length;
    });
    for (let w = 1; w < 5; w++) expect(avg[w]).toBeGreaterThan(avg[w - 1]);
    ALL.forEach((i) => {
      const [lo, hi] = rangeFor(roomDef(i), roomWorld(i));
      const n = roomLevel(i).slots.length;
      expect(n, roomName(i)).toBeGreaterThanOrEqual(lo);
      expect(n, roomName(i)).toBeLessThanOrEqual(hi);
    });
  });

  test('rooms are about twice as full as they once were', () => {
    // twice as full on average; the biggest ones stop earlier, when everything that belongs there has a place
    const kept = ROOMS.filter((i) => BEFORE[roomName(i)]);
    expect(kept.reduce((a, i) => a + roomLevel(i).slots.length / BEFORE[roomName(i)], 0) / kept.length).toBeGreaterThan(2);
    const less = kept.filter((i) => roomLevel(i).slots.length < BEFORE[roomName(i)] * 1.65);
    expect(less.map((i) => `${roomName(i)} ${roomLevel(i).slots.length} of ${BEFORE[roomName(i)] * 2}`).join(', '), less.map((i) => `${roomName(i)} ${roomLevel(i).slots.length} of ${BEFORE[roomName(i)] * 2}`).join(', ')).toBe('');
    expect(Object.keys(BEFORE).filter((n) => !ROOMS.some((i) => roomName(i) === n))).toEqual([]);
  });

  test('hardly anything appears twice in the same level', () => {
    const many: string[] = [];
    for (const i of ALL) {
      const keys = new Map<string, number>();
      const kinds = new Set<string>();
      for (const s of roomLevel(i).slots) {
        keys.set(s.key, (keys.get(s.key) ?? 0) + 1);
        kinds.add(s.kind);
      }
      const n = roomLevel(i).slots.length;
      // at most three alike (four chairs around a table), and most things are one of a kind
      for (const [k, c] of keys) if (c > (/chair/i.test(k) ? 4 : 3)) many.push(`${c}× ${k} in ${roomName(i)}`);
      const once = [...keys.values()].filter((c) => c === 1).length;
      expect(once / n, roomName(i)).toBeGreaterThan(0.6);
      expect(kinds.size / n, roomName(i)).toBeGreaterThan(0.4);
    }
    expect(many.join(', '), many.join(', ')).toBe('');
  });

  test('boxes hold every object once, never a child before its parent', () => {
    for (const i of ALL) {
      const r = roomLevel(i);
      expect(r.boxes.reduce((a, b) => a + b, 0)).toBe(r.slots.length);
      expect(new Set(r.order).size).toBe(r.slots.length);
      const boxOf = new Map<string, number>();
      let at = 0;
      r.boxes.forEach((n, b) => r.order.slice(at, (at += n)).forEach((id) => boxOf.set(id, b)));
      for (const s of r.slots) if (s.parent && boxOf.has(s.parent)) expect(boxOf.get(s.parent)!).toBeLessThanOrEqual(boxOf.get(s.id)!);
    }
  });
});

/* What the player asked for above all: everything in a level belongs there. */
describe('rooms make sense', () => {
  test('every room has its own shopping list, and every word on it exists', () => {
    for (const i of ROOMS) expect(hasStock(roomName(i)), roomName(i)).toBe(true);
    for (const k of listedKinds()) expect(ITEMS[k], k).toBeTruthy();
  });

  test('nothing stands in a room that is not on its list', () => {
    const wrong: string[] = [];
    for (const i of ROOMS) {
      const stock = roomStock(roomName(i));
      const all = everything(i);
      const byId = new Map(all.map((s) => [s.id, s]));
      const onFloor = { ...stock.store, ...stock.floor, ...stock.play, ...stock.table };
      for (const s of all) {
        const p = s.parent ? byId.get(s.parent) : null;
        let ok: boolean;
        if (s.wall) ok = s.kind in stock.wall || WALL_FITTINGS.has(s.kind);
        else if (!p) ok = s.kind in onFloor || FURNITURE.has(s.kind);
        else ok = s.kind in goodsFor(stock, p.kind, p.id) || s.kind in stock.shelf || s.kind in stock.table || !!ALWAYS_ON[p.kind]?.includes(s.kind);
        if (!ok) wrong.push(`${roomName(i)}: ${s.kind}${p ? ` on ${p.kind}` : s.wall ? ' on the wall' : ''}`);
      }
    }
    expect([...new Set(wrong)].join('; '), wrong.join('; ')).toBe('');
  });

  test('stores and sheds are not living rooms: barrels, crates and bins', () => {
    // what is stacked with food only stands where food is sold or cooked
    const FOOD = new Set(['barrel', 'crate', 'hayBale', 'fishCrate']);
    for (const i of ROOMS) {
      const r = roomLevel(i);
      for (const s of everything(i)) {
        if (FOOD.has(s.kind)) expect(/Kitchen|Supermarket|Roastery|Bakery|Breakfast/.test(roomName(i)), `${s.kind} in ${roomName(i)}`).toBe(true);
        // and never in the middle of the floor
        if (FOOD.has(s.kind) || ['laundry', 'bin', 'trashCan', 'towelLadder', 'toyChest', 'shopShelf'].includes(s.kind)) {
          const b = box(s);
          const near = Math.min(b.x0, b.z0, r.W - b.x1, r.D - b.z1);
          expect(near, `${s.id} in ${roomName(i)}`).toBeLessThan(0.4);
        }
      }
    }
  });

  test('nothing is lost in the middle of the room', () => {
    // pieces that are meant to stand free
    const ALONE = new Set(['easel', 'fountain', 'globe', 'bigGlobe', 'telescope', 'harp', 'piano', 'throne', 'unicorn', 'rockingHorse', 'cauldronBig', 'fishFountain', 'magicBook', 'roundTable', 'shopCounter', 'sideTable']);
    const wrong: string[] = [];
    for (const i of ROOMS) {
      const r = roomLevel(i);
      const floor = everything(i).filter((s) => !s.parent && !s.wall);
      for (const s of floor) {
        if (s.mount === 'flat' || ALONE.has(s.kind)) continue;
        const b = box(s);
        if (Math.min(b.x0, b.z0) < 0.25 || Math.min(r.W - b.x1, r.D - b.z1) < 0.3) continue;
        if (floor.some((o) => o !== s && apart(s, o) < (o.mount === 'flat' ? 0.02 : 0.45))) continue;
        wrong.push(`${s.id} (${s.kind}) in ${roomName(i)}`);
      }
    }
    expect(wrong.join('; '), wrong.join('; ')).toBe('');
  });
});

describe('places make sense', () => {
  test('every word in a description is a thing we have', () => {
    for (const n of placeNames()) for (const k of placeKinds(placeOf(n))) expect(ITEMS[k], `${k} in ${n}`).toBeTruthy();
  });

  test('nothing stands in a place that its description does not name', () => {
    for (const i of PLACES) {
      const p = placeOf(roomName(i));
      const named = new Set(placeKinds(p));
      for (const s of everything(i)) expect(named.has(s.kind), `${s.kind} in ${p.name}`).toBe(true);
      // what lies on tables comes from the list of goods or was put there on purpose
      const goods = new Set(readList(p.goods).map((x) => x.k));
      for (const s of everything(i)) if (s.parent) expect(goods.has(s.kind) || p.put.includes(s.kind), `${s.kind} in ${p.name}`).toBe(true);
    }
  });

  test('what makes a place what it is has found its spot', () => {
    const wrong: string[] = [];
    for (const i of PLACES) {
      const p = placeOf(roomName(i));
      const asked = p.put.split(';').length;
      const main = p.put.split(';').map((s) => s.trim().split(' ')[0].replace('~', '').split(':')[0]);
      const have = everything(i).map((s) => s.kind);
      const missing = main.filter((k) => {
        const at = have.indexOf(k);
        if (at >= 0) have.splice(at, 1);
        return at < 0;
      });
      if (missing.length) wrong.push(`${p.name} (${missing.length}/${asked}): ${missing.join(' ')}`);
      expect(missing.length / asked, wrong.join('; ')).toBeLessThan(0.09);
    }
  });

  test('tall things do not hide the small ones completely', () => {
    // seen from the front corner: at least part of everything has a clear line of sight
    expect(ISO_DIR.y / ISO_DIR.x).toBeCloseTo(SIGHT);
    const wrong: string[] = [];
    let n = 0;
    for (const i of PLACES) {
      const all = everything(i).filter((s) => !s.parent && !s.wall && s.mount !== 'flat').map((s) => ({ id: s.id, k: s.kind, rect: box(s), h: s.height }));
      const hidden = all.filter((s) => outOfSight(s.rect, s.h, all.filter((o) => o !== s)));
      n += hidden.length;
      if (hidden.length) wrong.push(`${roomName(i)}: ${hidden.map((s) => s.id).join(' ')}`);
      expect(hidden.length, wrong.join('; ')).toBeLessThanOrEqual(1);
    }
    expect(n, wrong.join('; ')).toBeLessThanOrEqual(8);
  });

  test('the road stays clear, and the cat never sits in the water', () => {
    for (const i of PLACES) {
      const g = groundOf(roomName(i));
      for (const s of everything(i)) if (!s.parent && s.kind !== 'gardenArch') expect(g.onRoad(box(s)), `${s.id} in ${roomName(i)}`).toBe(false);
      for (const c of roomDef(i).cat) if (!c.on) expect(g.inside(c.x, c.z, 0.1) && !g.wet(c.x, c.z), roomName(i)).toBe(true);
    }
  });

  test('laid out the same every time', () => {
    const i = PLACES[5];
    const a = JSON.stringify(roomDef(i));
    expect(JSON.stringify(roomDef(i))).toBe(a);
    expect(Object.keys(INDOOR).length).toBeGreaterThan(300);
  });
});
