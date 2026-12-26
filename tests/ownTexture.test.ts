/** Walls and floors that never turn black, whatever a phone does with its canvases (src/three/ownTexture.ts). */
import { afterEach, describe, expect, test, vi } from 'vitest';
import { isThere, ownTexture, upsideDown } from '../src/three/ownTexture';

/** a canvas that gives these pixels back */
const phone = (alpha: () => number) =>
  vi.stubGlobal('document', {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ({ getImageData: (_x: number, _y: number, w: number, h: number) => { const a = alpha(); return { data: Uint8ClampedArray.from({ length: w * h * 4 }, (_, i) => (i % 4 === 3 ? a : a ? 200 : 0)) }; } }),
    }),
  });
afterEach(() => vi.unstubAllGlobals());

describe('own textures', () => {
  test('notices an empty drawing', () => {
    expect(isThere(new Uint8Array(4 * 16))).toBe(false);
    expect(isThere(new Uint8Array(4 * 16).fill(255))).toBe(true);
  });
  test('turns the rows around, the way a texture wants them', () => {
    const [a, b] = [[1, 2, 3, 255], [4, 5, 6, 255]];
    expect([...upsideDown([...a, ...b], 1, 2)]).toEqual([...b, ...a]);
  });
  test('draws it once more when the first try comes back empty', () => {
    let tries = 0;
    phone(() => (++tries === 1 ? 0 : 255));
    const t = ownTexture(4, 4, () => {}, '#ff0000');
    expect(tries).toBe(2);
    expect((t.image.data as Uint8Array)[0]).toBe(200);
  });
  test('is its own colour when drawing does not work at all, never black', () => {
    phone(() => 0);
    const t = ownTexture(4, 4, () => {}, '#7d74c9');
    expect([...(t.image.data as Uint8Array)].slice(0, 4).map((v, i) => Math.abs(v - [0x7d, 0x74, 0xc9, 255][i]) <= 1)).toEqual([true, true, true, true]);
  });
});
