/**
 * The owner can put one game of one player back to an earlier level (put_back
 * in supabase/setup.sql). The results live in the save on the device, so the
 * save has to follow; until it has, the server does not take results of those
 * levels. Everything else in the save stays as it is.
 */
import { levelCount, levelId, type WallId } from '../config/games';
import type { LevelRecord, SaveState } from './store';

export interface PutBack {
  id: string;
  game: WallId;
  /** the level that has to be played next (1 = from the beginning) */
  level: number;
}

const GAMES: Record<string, WallId> = { pg: 'pawgolf', dr: 'dreamrooms', cs: 'colorsort', fd: 'fridgedreams' };

/** what the server sends; anything that is not understood is left alone */
export function readPutBacks(raw: unknown): PutBack[] {
  return (Array.isArray(raw) ? raw : []).flatMap((x) => {
    const game = GAMES[x?.game];
    return game && typeof x.id === 'string' && x.id && Number.isInteger(x.level) && x.level >= 1 ? [{ id: x.id, game, level: x.level }] : [];
  });
}

type Part = Pick<SaveState, 'records' | 'putBacks'>;
/** the ones this save has not followed yet */
export const newPutBacks = (s: Pick<SaveState, 'putBacks'>, list: PutBack[]) => list.filter((b) => !s.putBacks.includes(b.id));

/** the save after them */
export function followPutBacks(s: Part, list: PutBack[]): Part {
  const gone = new Set<string>();
  for (const b of list) for (let i = b.level - 1; i < levelCount(b.game); i++) gone.add(levelId(b.game, i));
  const records: Record<string, LevelRecord> = Object.fromEntries(Object.entries(s.records).filter(([id]) => !gone.has(id)));
  return { records, putBacks: [...s.putBacks, ...list.map((b) => b.id)] };
}
