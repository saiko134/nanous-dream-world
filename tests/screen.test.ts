import { expect, test } from 'vitest';
import { tallAs } from '../src/app/screen';

test('an iPhone app that is told too little becomes as tall as the glass, and nobody else does', () => {
  const me = { app: true, w: 393, h: 793, screen: 852 };
  expect(tallAs(me)).toBe(852);
  expect(tallAs({ ...me, h: 852 })).toBe(0);
  // in the browser, on its side, or with a keyboard: that is how it should be
  expect(tallAs({ ...me, app: false })).toBe(0);
  expect(tallAs({ ...me, w: 852, h: 393 })).toBe(0);
  expect(tallAs({ ...me, h: 500 })).toBe(0);
});
