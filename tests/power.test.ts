import { describe, expect, test } from 'vitest';
import { Pace, guess } from '../src/core/power';

function drawn(hz: number, max: number, seconds = 3) {
  const p = new Pace();
  let n = 0;
  for (let i = 0; i < hz * seconds; i++) if (p.due(1000 + (i * 1000) / hz + (i % 3) * 0.2, max) && i >= hz) n++;
  return n / (seconds - 1);
}

describe('pace of the pictures', () => {
  test('about sixty a second on every screen, always evenly spread', () => {
    expect(drawn(60, 60)).toBeCloseTo(60, 0);
    expect(drawn(90, 60)).toBeCloseTo(90, 0); // 45 would stutter
    expect(drawn(120, 60)).toBeCloseTo(60, 0);
    expect(drawn(144, 60)).toBeCloseTo(72, 0);
    expect(drawn(240, 60)).toBeCloseTo(60, 0);
  });
  test('calm scenes at thirty', () => {
    for (const hz of [60, 90, 120]) expect(drawn(hz, 30)).toBeCloseTo(30, 0);
  });
});

test('a small phone starts calmly, an unknown or strong one with everything', () => {
  expect(guess(1, 8).eco).toBe(true);
  expect(guess(2, 4).scale).toBeLessThan(0.7);
  expect(guess(4, 4).eco).toBe(true);
  expect(guess(undefined, undefined)).toEqual({ scale: 1, eco: false });
  expect(guess(8, 8)).toEqual({ scale: 1, eco: false });
  expect(guess(4, 8)).toEqual({ scale: 1, eco: false });
});
