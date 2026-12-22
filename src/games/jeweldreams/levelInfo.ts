import type { LevelInfo } from '../registry';
import { jewelLevel } from './levels';

export function jdLevelInfo(i: number): LevelInfo {
  const l = jewelLevel(i);
  return {
    pieces: l.loose,
    unit: 'loose jewels',
    detail: `${l.storage.base} storage slots${l.master ? ' · Masterpiece' : ''}`,
    parMoves: l.par,
  };
}
