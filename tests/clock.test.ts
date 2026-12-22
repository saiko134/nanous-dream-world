/** The countdown in Dream Rooms, and animations that never run backwards. */
import { describe, expect, test } from 'vitest';
import { ROOM_COUNT, roomLevel, roomName, roomWorld } from '../src/games/dreamrooms/levels';
import { damp } from '../src/core/util';

const ALL = Array.from({ length: ROOM_COUNT }, (_, i) => i);

describe('the clock in Dream Rooms', () => {
  test('every room has a fair limit, with a tighter goal for the star', () => {
    for (const i of ALL) {
      const r = roomLevel(i);
      const perThing = r.limitMs / 1000 / r.slots.length;
      expect(perThing, roomName(i)).toBeGreaterThanOrEqual(6.5);
      expect(perThing, roomName(i)).toBeLessThanOrEqual(16);
      expect(r.parMs, roomName(i)).toBeLessThan(r.limitMs * 0.75);
      expect(r.parMs / 1000 / r.slots.length, roomName(i)).toBeGreaterThanOrEqual(4.4);
    }
  });

  test('there is less time per object in every next world', () => {
    const avg = [0, 1, 2, 3, 4].map((w) => {
      const t = ALL.filter((i) => roomWorld(i) === w).map((i) => roomLevel(i).limitMs / roomLevel(i).slots.length);
      return t.reduce((a, b) => a + b, 0) / t.length;
    });
    for (let w = 1; w < 5; w++) expect(avg[w]).toBeLessThan(avg[w - 1]);
  });
});

test('a time step below zero never throws an animation off course', () => {
  // the first frame after a slow start can carry an older timestamp
  expect(damp(0.2, 1, 7, -0.9)).toBeCloseTo(0.2, 9);
  expect(damp(0.2, 1, 7, 0)).toBeCloseTo(0.2, 9);
  expect(damp(0.2, 1, 7, 0.05)).toBeGreaterThan(0.2);
  expect(damp(0.2, 1, 7, 10)).toBeCloseTo(1, 6);
});
