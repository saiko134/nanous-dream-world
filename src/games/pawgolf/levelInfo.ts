/** Course facts for the map (no 3D code, so the hub stays light). */
import type { LevelInfo } from '../registry';
import { COURSES } from './courses';

export function pgLevelInfo(index: number): LevelInfo {
  const { par } = COURSES[index];
  return { pieces: par, unit: 'strokes', parMoves: par };
}
