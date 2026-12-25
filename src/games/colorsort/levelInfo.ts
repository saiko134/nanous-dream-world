import type { LevelInfo } from '../registry';
import { sortLevel } from './levels';
import { STUFF } from './materials';

export function csLevelInfo(i: number): LevelInfo {
  const l = sortLevel(i);
  return {
    pieces: l.colors,
    unit: 'colours',
    detail: `${STUFF[l.material]}${l.art >= 0 ? ' · a painting' : l.wishes ? ' · Dudley makes a wish' : l.tubes.some((t) => t.cup) ? ' · the mixing cup' : l.secret ? ' · secrets' : ''}`,
    parMoves: l.par,
  };
}
