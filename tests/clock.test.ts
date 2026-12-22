/** Animations never run backwards. */
import { expect, test } from 'vitest';
import { damp } from '../src/core/util';

test('a time step below zero never throws an animation off course', () => {
  // the first frame after a slow start can carry an older timestamp
  expect(damp(0.2, 1, 7, -0.9)).toBeCloseTo(0.2, 9);
  expect(damp(0.2, 1, 7, 0)).toBeCloseTo(0.2, 9);
  expect(damp(0.2, 1, 7, 0.05)).toBeGreaterThan(0.2);
  expect(damp(0.2, 1, 7, 10)).toBeCloseTo(1, 6);
});
