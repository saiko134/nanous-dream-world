/**
 * Cross-game helpers used by the hub: level facts for the level map, and
 * lazily generated thumbnails for the shared collection (rooms & jewel art).
 * Game code is loaded on demand so the hub starts fast.
 */
import { useEffect, useState } from 'react';
import type { LevelGameId } from '../config/games';
import { getImage, putImage } from '../core/imageCache';
import { addJob } from '../core/idle';
import { drLevelInfo } from './dreamrooms/levelInfo';
import { jdLevelInfo } from './jeweldreams/levelInfo';
import { fdLevelInfo } from './fridgedreams/levelInfo';

export interface LevelInfo {
  pieces: number;
  unit: string;
  detail?: string;
  /** Dream Rooms: right placements in a row for the streak challenge */
  streak?: number;
  /** speed challenge */
  parTimeMs?: number;
  /** Jewel Dreams move goal */
  parMoves?: number;
  /** Fridge Dreams: how many things may be moved a second time */
  parRepacks?: number;
}

const INFO: Record<LevelGameId, (index: number) => LevelInfo> = { dreamrooms: drLevelInfo, jeweldreams: jdLevelInfo, fridgedreams: fdLevelInfo };
export const levelInfo = (game: LevelGameId, index: number): LevelInfo => INFO[game](index);

const THUMBS: Record<LevelGameId, (index: number) => Promise<string>> = {
  dreamrooms: async (i) => (await import('./dreamrooms/thumbs')).roomThumb(i),
  jeweldreams: async (i) => (await import('./jeweldreams/thumbs')).artThumb(i),
  fridgedreams: async (i) => (await import('./fridgedreams/thumbs')).fridgeThumb(i),
};

const thumbKey = (game: LevelGameId, index: number) => `level|${game}:${index}`;

export async function thumbnail(game: LevelGameId, index: number): Promise<string> {
  const key = thumbKey(game, index);
  const hit = getImage(key);
  if (hit) return hit;
  const url = await THUMBS[game](index);
  putImage(key, url);
  return url;
}

export function useThumbnail(game: LevelGameId, index: number, enabled = true): string | null {
  const key = thumbKey(game, index);
  const [url, setUrl] = useState<string | null>(() => getImage(key) ?? null);
  useEffect(() => {
    if (!enabled) return;
    const hit = getImage(key);
    if (hit) {
      setUrl(hit);
      return;
    }
    let alive = true;
    // one at a time, so long galleries stay smooth
    addJob(
      () =>
        void thumbnail(game, index)
          .then((u) => {
            if (alive) setUrl(u);
          })
          .catch(() => undefined),
      () => alive,
    );
    return () => {
      alive = false;
    };
  }, [key, enabled, game, index]);
  return url;
}
