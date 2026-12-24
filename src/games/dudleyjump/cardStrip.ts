/** The handful of pictures behind the moving card of Dudley Jump, on one small strip. */
import { CARD, CARD_H, CARD_W } from './card';
import { drawLand, drawSheet } from './studio';
import { SHEET, type SpriteName } from './sheet';

export async function cardStrip(): Promise<HTMLCanvasElement> {
  const [sheet, land] = await Promise.all([drawSheet(), drawLand(0)]);
  const cv = document.createElement('canvas');
  cv.width = CARD_W;
  cv.height = CARD_H;
  const c = cv.getContext('2d')!;
  c.imageSmoothingQuality = 'high';
  for (const [n, q] of Object.entries(CARD)) {
    if (n === 'land') c.drawImage(land, q.x, q.y, q.w, q.h);
    else {
      const s = SHEET.cells[n as SpriteName];
      c.drawImage(sheet, s.x, s.y, s.w, s.h, q.x, q.y, q.w, q.h);
    }
  }
  return cv;
}
