/** The few stickers of Dream Wars that fly over the card in the menu: one little strip instead of the whole sheet. */
import { SHEET, type SpriteName } from './sheet';

export const CARD_SPRITES: SpriteName[] = ['rock0', 'rock1', 'rock2', 'bat0', 'bat1', 'ghost', 'cucumber'];
const H = 112;
const PAD = 4;

/** where each one lies on the strip */
export const CARD_CELLS = (() => {
  let x = PAD;
  return CARD_SPRITES.map((n) => {
    const c = SHEET.cells[n];
    const k = Math.min(1, H / c.h);
    const w = Math.round(c.w * k);
    const cell = { x, y: 0, w, h: Math.round(c.h * k) };
    x += w + PAD;
    return cell;
  });
})();

/** Cut from the sheet (used by the baker). */
export function cardStrip(sheet: CanvasImageSource): HTMLCanvasElement {
  const last = CARD_CELLS[CARD_CELLS.length - 1];
  const cv = document.createElement('canvas');
  cv.width = last.x + last.w + PAD;
  cv.height = H;
  const g = cv.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  CARD_SPRITES.forEach((n, i) => {
    const c = SHEET.cells[n];
    const d = CARD_CELLS[i];
    g.drawImage(sheet, c.x, c.y, c.w, c.h, d.x, d.y, d.w, d.h);
  });
  return cv;
}
