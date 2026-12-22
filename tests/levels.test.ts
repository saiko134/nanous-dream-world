import { describe, expect, test } from 'vitest';
import { baseRoom, ROOM_COUNT, roomDef, roomLevel, roomName, roomWorld } from '../src/games/dreamrooms/levels';
import { FLOOR_GOODS, GOODS, hasThemes, STORAGE, WALL_GOODS } from '../src/games/dreamrooms/levels/themes';
import { ITEMS } from '../src/games/dreamrooms/items';
import { validateRoom, WORLD_RANGES } from '../src/games/dreamrooms/validate';
import { GAMES, levelName, PER_WORLD, worldIndex } from '../src/config/games';

const ALL = Array.from({ length: ROOM_COUNT }, (_, i) => i);

/** things per room in version 1.1.0: "at least twice as many" is measured against these */
const BEFORE = [
  14, 13, 14, 14, 15, 13, 14, 14, 13, 13, 12, 14, 14, 14, 15, 13, 13, 14, 14, 14, 14, 14, 15, 15, 15, 24, 23, 22, 25, 21, 20, 19, 21, 23, 20, 23, 23, 21, 23, 24, 20, 22, 23, 25, 25, 24, 25, 24, 25, 25, 31, 32, 38, 31, 32, 30, 30, 32, 31, 29, 32, 30, 33, 35,
  35, 35, 34, 32, 37, 36, 38, 39, 39, 35, 38, 48, 54, 46, 48, 52, 45, 46, 45, 46, 48, 49, 50, 49, 45, 52, 53, 51, 54, 53, 56, 57, 58, 58, 59, 60, 62, 65, 61, 61, 63, 64, 65, 61, 66, 67, 70, 71, 65, 73, 75, 63, 67, 76, 79, 78, 73, 70, 71, 72, 71,
];

describe('Dream Rooms levels', () => {
  test('125 rooms in 5 worlds, names match the level map', () => {
    expect(ROOM_COUNT).toBe(125);
    GAMES.dreamrooms.worlds.forEach((w) => expect(w.levels.length).toBe(PER_WORLD));
    for (const i of ALL) {
      expect(roomName(i)).toBe(levelName('dreamrooms', i));
      expect(roomWorld(i)).toBe(worldIndex(i));
    }
    expect(roomName(124)).toBe("Nanou's Dream Mansion");
  });

  test('every room has its own name', () => {
    expect(new Set(ALL.map(roomName)).size).toBe(ROOM_COUNT);
  });

  for (const i of ALL) {
    test(`${i + 1}. ${roomName(i)}: valid layout`, () => {
      const def = roomDef(i);
      expect(def.name).toBe(roomName(i));
      const issues = validateRoom(def, roomWorld(i)).filter((x) => x.severity === 'error');
      expect(issues.map((x) => x.msg)).toEqual([]);
    });
  }

  test('rooms grow busier world by world', () => {
    const avg = [0, 1, 2, 3, 4].map((w) => {
      const n = ALL.filter((i) => roomWorld(i) === w).map((i) => roomLevel(i).slots.length);
      return n.reduce((a, b) => a + b, 0) / n.length;
    });
    for (let w = 1; w < 5; w++) expect(avg[w]).toBeGreaterThan(avg[w - 1]);
    ALL.forEach((i) => {
      const [lo, hi] = WORLD_RANGES[roomWorld(i)];
      const n = roomLevel(i).slots.length;
      expect(n, roomName(i)).toBeGreaterThanOrEqual(lo);
      expect(n, roomName(i)).toBeLessThanOrEqual(hi);
    });
  });

  test('at least twice as full as before', () => {
    expect(BEFORE.length).toBe(ROOM_COUNT);
    for (const i of ALL) expect(roomLevel(i).slots.length, roomName(i)).toBeGreaterThanOrEqual(BEFORE[i] * 2);
  });

  test('hardly anything appears twice in the same room', () => {
    for (const i of ALL) {
      const keys = new Map<string, number>();
      const kinds = new Set<string>();
      for (const s of roomLevel(i).slots) {
        keys.set(s.key, (keys.get(s.key) ?? 0) + 1);
        kinds.add(s.kind);
      }
      const n = roomLevel(i).slots.length;
      // at most three alike (a row of cinema seats), and four out of five things are one of a kind
      for (const [k, c] of keys) expect(c, `${k} in ${roomName(i)}`).toBeLessThanOrEqual(3);
      const once = [...keys.values()].filter((c) => c === 1).length;
      expect(once / n, roomName(i)).toBeGreaterThan(0.78);
      expect(kinds.size / n, roomName(i)).toBeGreaterThan(0.55);
    }
  });

  test('every room and every kind of thing has its themes', () => {
    for (const i of ALL) expect(hasThemes(roomName(i)), roomName(i)).toBe(true);
    for (const table of [GOODS, WALL_GOODS, FLOOR_GOODS, STORAGE]) for (const k in table) expect(ITEMS[k], k).toBeTruthy();
  });

  test('the furniture that makes the room what it is stays where it was', () => {
    for (const i of [0, 27, 60, 88, 124]) {
      const now = roomDef(i).items;
      for (const p of baseRoom(i).items) if (p.id && ITEMS[p.k].surfaces) expect(now.some((q) => q.id === p.id && q.k === p.k && q.x === p.x && q.z === p.z)).toBe(true);
    }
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

  test('composed rooms are the same every time', () => {
    const a = JSON.stringify(roomDef(37));
    expect(JSON.stringify(roomDef(37))).toBe(a);
  });
});
