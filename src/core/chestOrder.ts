/** In which order the things of a chest are shown: the best one last. */
import { PICTURE_MAP } from '../config/album';
import type { Loot } from './road';

/** 0 = nice, 1 = a double, 2 = a new picture, 3 = a golden one or a free choice, 4 = something to wear or to stick */
export type Grade = 0 | 1 | 2 | 3 | 4;

export function gradeOf(l: Loot): Grade {
  switch (l.kind) {
    case 'accessory':
    case 'sticker':
      return 4;
    case 'wild':
      return 3;
    case 'picture':
      return l.isNew ? (PICTURE_MAP[l.id].gold ? 3 : 2) : 1;
    default:
      return 0;
  }
}
/** Snack and coins to warm up, then the cards, and the present at the very end. */
export function showOrder(loot: readonly Loot[]): Loot[] {
  const rank = (l: Loot) => gradeOf(l) * 10 + (l.kind === 'coins' ? 1 : 0) + (l.kind === 'wild' ? 1 : 0);
  return loot.map((l, i) => ({ l, i })).sort((a, b) => rank(a.l) - rank(b.l) || a.i - b.i).map((x) => x.l);
}
export const bestOf = (loot: readonly Loot[]): Grade => loot.reduce<Grade>((n, l) => (gradeOf(l) > n ? gradeOf(l) : n), 0);
