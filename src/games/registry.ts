/**
 * Cross-game helpers used by the hub: level facts for the level map, and
 * lazily generated thumbnails for the shared collection (rooms & jewel art).
 * Game code is loaded on demand so the hub starts fast.
 */
import { useEffect, useState } from 'react';
import type { LevelGameId } from '../config/games';
import { drLevelInfo } from './dreamrooms/levelInfo';
import { jdLevelInfo } from './jeweldreams/levelInfo';
import { fdLevelInfo } from './fridgedreams/levelInfo';

export interface LevelInfo {
  pieces: number;
  unit: string;
  detail?: string;
  /** time on the clock */
  limitMs?: number;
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

const thumbCache = new Map<string, string>();

export async function thumbnail(game: LevelGameId, index: number): Promise<string> {
  const key = `${game}:${index}`;
  const hit = thumbCache.get(key);
  if (hit) return hit;
  const url = await THUMBS[game](index);
  thumbCache.set(key, url);
  return url;
}

/* one thumbnail render per frame so long galleries stay smooth */
let chain: Promise<unknown> = Promise.resolve();

export function useThumbnail(game: LevelGameId, index: number, enabled = true): string | null {
  const key = `${game}:${index}`;
  const [url, setUrl] = useState<string | null>(() => thumbCache.get(key) ?? null);
  useEffect(() => {
    if (!enabled) return;
    const hit = thumbCache.get(key);
    if (hit) {
      setUrl(hit);
      return;
    }
    let alive = true;
    chain = chain
      .then(() => new Promise((r) => requestAnimationFrame(r)))
      .then(() => (alive ? thumbnail(game, index) : null))
      .then((u) => {
        if (alive && u) setUrl(u);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [key, enabled, game, index]);
  return url;
}
