/** Cuts the strip for the card in the menu (used by the baker, and by a phone that has no ready-made pictures). */
import { paintBoss } from './bosses/portrait';
import { calmPose } from './bosses/rigs';
import { CARD_BOSS, CARD_CELLS, CARD_SPRITES } from './card';
import { SHEET } from './sheet';
import { drawBoss, drawSheet } from './studio';

export async function cardStrip(): Promise<HTMLCanvasElement> {
  const [sheet, cucumber] = [await drawSheet(), await drawBoss('cucumber')];
  const last = CARD_CELLS[CARD_CELLS.length - 1];
  const cv = document.createElement('canvas');
  cv.width = last.x + last.w + 4;
  cv.height = CARD_BOSS.h;
  const g = cv.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  CARD_SPRITES.forEach((n, i) => {
    const c = SHEET.cells[n];
    const d = CARD_CELLS[i];
    g.drawImage(sheet, c.x, c.y, c.w, c.h, d.x, d.y, d.w, d.h);
  });
  paintBoss(g, 'cucumber', cucumber, { ...calmPose(3), act: 'two', wind: 0.4, lx: -0.5, ly: -0.7 }, last.x + last.w * 0.47, last.h * 0.52, 0.72);
  return cv;
}
