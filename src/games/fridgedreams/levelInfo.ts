/** Level facts for the map (no 3D code, so the hub stays light). */
import type { LevelInfo } from '../registry';
import { fridgeLevel } from './levels';

export function fdLevelInfo(index: number): LevelInfo {
  const l = fridgeLevel(index);
  return {
    pieces: l.things.length,
    unit: 'groceries',
    detail: l.baskets === 1 ? '1 basket' : `${l.baskets} baskets`,
    parTimeMs: l.parMs,
    parRepacks: l.parRepacks,
  };
}
