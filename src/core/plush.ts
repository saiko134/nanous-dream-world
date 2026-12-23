/** Winning the bosses of Dream Wars as cuddly toys, and what all six together are worth. */
import type { BossKind } from '../config/bosses';
import { PLUSHES, PLUSH_CHANCE, PLUSH_OF } from '../config/furniture';
import type { HomeState } from './care';

export const hasPlush = (h: Pick<HomeState, 'owned'>, kind: BossKind) => h.owned.includes(PLUSH_OF[kind].id);
export const plushCount = (h: Pick<HomeState, 'owned'>) => PLUSHES.filter((p) => h.owned.includes(p.id)).length;
export const allPlushes = (h: Pick<HomeState, 'owned'>) => plushCount(h) === PLUSHES.length;

/** A boss is beaten: does he leave his plush behind? The more often you beat him, the better the chance. */
export function beatBoss(h: HomeState, kind: BossKind, dice: () => number = Math.random): { home: HomeState; won: string | null } {
  if (hasPlush(h, kind)) return { home: h, won: null };
  const tries = h.tries[kind] ?? 0;
  const chance = PLUSH_CHANCE[Math.min(tries, PLUSH_CHANCE.length - 1)];
  if (dice() >= chance) return { home: { ...h, tries: { ...h.tries, [kind]: tries + 1 } }, won: null };
  const { [kind]: _, ...rest } = h.tries;
  void _;
  const { id } = PLUSH_OF[kind];
  return { home: { ...h, owned: [...h.owned, id], tries: rest }, won: id };
}
