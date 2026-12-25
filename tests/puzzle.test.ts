/** The paintings of the album: 64 pieces that fit, each in a place of its own. */
import { describe, expect, test } from 'vitest';
import { ALBUM, ART_EDGE, PAINTING, PICTURES, panelsOf, piecesOf, placeOf } from '../src/config/album';
import { pieceSides } from '../src/ui/puzzle';

const { across, down, cols, rows, tall } = PAINTING;

describe('the big painting', () => {
  test.each([1, 2] as const)('painting %i: every page fills its part, and together they are all of it', (vol) => {
    expect(PICTURES).toHaveLength(across * down * 2);
    const pieces = piecesOf(vol);
    expect(pieces).toHaveLength(across * down);
    for (const s of ALBUM) expect(s.pictures.map((p) => p.cell).sort()).toEqual([...Array(cols * rows).keys()]);
    const places = pieces.map((p) => placeOf(p).join());
    expect(new Set(places).size).toBe(across * down);
    for (const p of pieces) {
      const [c, r] = placeOf(p);
      expect(c >= 0 && c < across && r >= 0 && r < down, p.id).toBe(true);
    }
    expect(panelsOf(vol).map((s) => s.at)).toEqual([
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
      [0, 2],
      [1, 2],
      [0, 3],
      [1, 3],
    ]);
  });

  test('neighbours share the same cut, and the outside is straight', () => {
    const flat = (side: number[][]) => side.length === 2;
    for (let r = 0; r < down; r++)
      for (let c = 0; c < across; c++) {
        const [top, right, bottom, left] = pieceSides(c, r);
        expect([flat(top), flat(right), flat(bottom), flat(left)]).toEqual([r === 0, c === across - 1, r === down - 1, c === 0]);
        // each side begins where the one before it ended
        for (const [a, b] of [
          [top, right],
          [right, bottom],
          [bottom, left],
          [left, top],
        ])
          b[0].forEach((v, i) => expect(v).toBeCloseTo(a[a.length - 1][i]));
        if (c < across - 1)
          pieceSides(c + 1, r)[3]
            .slice()
            .reverse()
            .forEach(([x, y], i) => [x + 1, y].forEach((v, k) => expect(v).toBeCloseTo(right[i][k])));
        if (r < down - 1)
          pieceSides(c, r + 1)[0]
            .slice()
            .reverse()
            .forEach(([x, y], i) => [x, y + tall].forEach((v, k) => expect(v).toBeCloseTo(bottom[i][k])));
      }
  });

  test('a knob never sticks out further than the picture of its page goes', () => {
    const at = (a: number, b: number, c: number, d: number, t: number) => a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t ** 3;
    for (let r = 0; r < down; r++)
      for (let c = 0; c < across; c++)
        for (const side of pieceSides(c, r))
          for (let k = 0; k + 3 < side.length; k += 3)
            for (let t = 0; t <= 1; t += 0.1) {
              const [x, y] = [0, 1].map((i) => at(side[k][i], side[k + 1][i], side[k + 2][i], side[k + 3][i], t));
              expect(x).toBeGreaterThan(-ART_EDGE);
              expect(x).toBeLessThan(1 + ART_EDGE);
              expect(y).toBeGreaterThan(-ART_EDGE);
              expect(y).toBeLessThan(tall + ART_EDGE);
            }
  });
});
