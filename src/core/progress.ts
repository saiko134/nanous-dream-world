/** The furthest level finished in any of the games with levels (without loading the games themselves). */
import { LEVEL_GAMES, levelCount, levelId } from '../config/games';

export function finishedLevels(records: Record<string, { completed: boolean } | undefined>): number {
  let most = 0;
  for (const g of LEVEL_GAMES) {
    const n = levelCount(g);
    let i = 0;
    while (i < n && records[levelId(g, i)]?.completed) i++;
    most = Math.max(most, i);
  }
  return most;
}
