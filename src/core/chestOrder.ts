/** In which order the things of a chest are shown: the best one last. */
import { PICTURE_MAP } from '../config/album';
import { FURN_MAP } from '../config/furniture';
import type { Rarity } from '../config/cosmetics';
import type { Loot } from './road';

/** how special a piece of furniture is: by what it costs in Dudley's shop */
export const decorRarity = (id: string): Rarity => {
  const price = FURN_MAP[id]?.price ?? 0;
  return price >= 600 ? 'legendary' : price >= 300 ? 'epic' : price >= 130 ? 'rare' : 'common';
};

/** 0 = nice, 1 = a double, 2 = a new picture or something for his house, 3 = a golden one, a jackpot or a very special piece of furniture, 4 = something to wear or to stick */
export type Grade = 0 | 1 | 2 | 3 | 4;

export function gradeOf(l: Loot): Grade {
  switch (l.kind) {
    case 'accessory':
    case 'sticker':
    case 'pieces':
      return 4;
    case 'decor':
      return ['epic', 'legendary'].includes(decorRarity(l.id)) ? 3 : 2;
    case 'coins':
      return l.jackpot ? 3 : 0;
    case 'picture':
      return l.isNew ? (PICTURE_MAP[l.id].gold ? 3 : 2) : 1;
    default:
      return 0;
  }
}
/** Coins to warm up, then the cards, and what he can wear at the very end. */
export function showOrder(loot: readonly Loot[]): Loot[] {
  const rank = (l: Loot) => (l.kind === 'pieces' ? 39 : gradeOf(l) * 10) + (l.kind === 'decor' ? 1 : 0) + (l.kind === 'coins' ? 2 : 0);
  return loot.map((l, i) => ({ l, i })).sort((a, b) => rank(a.l) - rank(b.l) || a.i - b.i).map((x) => x.l);
}
export const bestOf = (loot: readonly Loot[]): Grade => loot.reduce<Grade>((n, l) => (gradeOf(l) > n ? gradeOf(l) : n), 0);
