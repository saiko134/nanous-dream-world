import { describe, expect, test } from 'vitest';
import { ROOM_COUNT, roomDef, roomLevel, roomName, roomWorld } from '../src/games/dreamrooms/levels';
import { validateRoom, WORLD_RANGES } from '../src/games/dreamrooms/validate';
import { GAMES, levelName, PER_WORLD, worldIndex } from '../src/config/games';

const ALL = Array.from({ length: ROOM_COUNT }, (_, i) => i);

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
