import type { LevelInfo } from '../registry';
import { ROOM_COUNT, roomLevel } from './levels';

const cache = new Map<number, LevelInfo>();

export function drLevelInfo(index: number): LevelInfo {
  const hit = cache.get(index);
  if (hit) return hit;
  if (index < 0 || index >= ROOM_COUNT) return { pieces: 0, unit: 'objects' };
  const r = roomLevel(index);
  const info: LevelInfo = {
    pieces: r.slots.length,
    unit: 'objects',
    detail: `${r.boxes.length} boxes`,
    limitMs: r.limitMs,
    parTimeMs: r.parMs,
  };
  cache.set(index, info);
  return info;
}
