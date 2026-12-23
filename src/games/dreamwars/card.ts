/** The few stickers of Dream Wars that fly over the card in the menu: one little strip instead of the whole sheet (cut in cardStrip.ts). */
import { SHEET, type SpriteName } from './sheet';

/** the seventh is a boss, posing for the picture */
export const CARD_SPRITES: SpriteName[] = ['rock0', 'rock1', 'rock2', 'bat0', 'bat1', 'ghost'];
export const CARD_BOSS = { w: 176, h: 178 };
const PAD = 4;

/** where each one lies on the strip */
export const CARD_CELLS = (() => {
  let x = PAD;
  const cells = CARD_SPRITES.map((n) => {
    const { w, h } = SHEET.cells[n];
    const cell = { x, y: 0, w, h };
    x += w + PAD;
    return cell;
  });
  return [...cells, { x, y: 0, ...CARD_BOSS }];
})();
