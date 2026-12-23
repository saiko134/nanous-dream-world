import type { LevelInfo } from '../registry';
import { sortLevel } from './levels';

const STUFF = { sand: 'fine sand', pearl: 'shiny pearls', syrup: 'sweet syrup' } as const;

export function csLevelInfo(i: number): LevelInfo {
  const l = sortLevel(i);
  return { pieces: l.colors, unit: 'colours', detail: `${STUFF[l.material]}${l.secret ? ' · secrets' : ''}`, parMoves: l.par };
}
