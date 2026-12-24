/** Where the pictures of the moving card lie on their strip (cardStrip.ts makes it). */
import { LAND, SHEET, type SpriteName } from './sheet';

export interface Cell {
  x: number;
  y: number;
  w: number;
  h: number;
  /** size in the sky, and where 0,0 of the picture is (in dots) */
  k: number;
  ax: number;
  ay: number;
}
const LIST: SpriteName[] = ['pad00', 'pad01', 'pad10', 'pad21', 'spring0', 'spring1', 'twinkle', 'bigstar', 'cloudA', 'cloudB'];
export const CARD_W = 512;
export const CARD_H = 330;

export const CARD: Record<string, Cell> = (() => {
  const out: Record<string, Cell> = { land: { x: 0, y: 0, w: 252, h: CARD_H, k: ((LAND.x1 - LAND.x0) * LAND.unit) / 252, ax: 126, ay: (LAND.y1 / (LAND.y1 - LAND.y0)) * CARD_H } };
  let x = 256;
  let y = 0;
  let row = 0;
  for (const n of LIST) {
    const s = SHEET.cells[n];
    const f = 0.62;
    const w = Math.round(s.w * f);
    const h = Math.round(s.h * f);
    if (x + w > CARD_W) {
      x = 256;
      y += row + 2;
      row = 0;
    }
    out[n] = { x, y, w, h, k: s.uw / w, ax: s.ax * w, ay: s.ay * h };
    x += w + 2;
    row = Math.max(row, h);
  }
  return out;
})();
