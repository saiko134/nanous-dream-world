/**
 * Cross-game helpers used by the hub: level facts for the level map, and
 * lazily generated thumbnails for the shared collection (courses, shelves, fridges and rooms).
 * Game code is loaded on demand so the hub starts fast.
 */
import { useEffect, useState } from 'react';
import type { LevelGameId, WallId } from '../config/games';
import { checkImage, getImage, putImage } from '../core/imageCache';
import { addJob } from '../core/idle';
import { coursePic } from './pawgolf/pics';


export interface LevelInfo {
  pieces: number;
  unit: string;
  detail?: string;
  /** speed challenge */
  parTimeMs?: number;
  /** move goal (Color Sort), strokes (Dudley Golf) */
  parMoves?: number;
  /** Fridge Dreams: how many things may be moved a second time */
  parRepacks?: number;
}

type Info = (index: number) => LevelInfo;
/** The levels of a game (all its rooms!) are a lot to read: only fetched when somebody opens its map. */
const INFO: Record<LevelGameId, () => Promise<Info>> = {
  pawgolf: async () => (await import('./pawgolf/levelInfo')).pgLevelInfo,
  colorsort: async () => (await import('./colorsort/levelInfo')).csLevelInfo,
  fridgedreams: async () => (await import('./fridgedreams/levelInfo')).fdLevelInfo,
};
const infoOf: Partial<Record<LevelGameId, Info>> = {};
export async function prepareLevelInfo(game: LevelGameId): Promise<Info> {
  return (infoOf[game] ??= await INFO[game]());
}
/** null for a moment, the first time a game is asked about */
export function useLevelInfo(game: LevelGameId, index: number): LevelInfo | null {
  const [, ready] = useState(false);
  const info = infoOf[game];
  useEffect(() => {
    if (info) return;
    let alive = true;
    prepareLevelInfo(game).then(
      () => alive && ready(true),
      () => undefined, // no internet and never opened before: the sheet works without the numbers
    );
    return () => {
      alive = false;
    };
  }, [game, info]);
  return info ? info(index) : null;
}

const THUMBS: Record<Exclude<WallId, 'pawgolf'>, (index: number) => Promise<string>> = {
  dreamrooms: async (i) => (await import('./dreamrooms/thumbs')).roomThumb(i),
  colorsort: async (i) => (await import('./colorsort/thumbs')).sortThumb(i),
  fridgedreams: async (i) => (await import('./fridgedreams/thumbs')).fridgeThumb(i),
};

/** a course has a picture of its own, taken in the game: that is always there */
const ready = (game: WallId, index: number) => (game === 'pawgolf' ? coursePic(index) : getImage(thumbKey(game, index)));

const thumbKey = (game: WallId, index: number) => `level|${game}:${index}`;

export async function thumbnail(game: WallId, index: number): Promise<string> {
  const key = thumbKey(game, index);
  const hit = ready(game, index);
  if (hit || game === 'pawgolf') return hit ?? '';
  const url = await THUMBS[game](index);
  putImage(key, url);
  return url;
}

export function useThumbnail(game: WallId, index: number, enabled = true): string | null {
  const key = thumbKey(game, index);
  const [url, setUrl] = useState<string | null>(() => ready(game, index) ?? null);
  useEffect(() => {
    if (!enabled) return;
    if (game === 'pawgolf') return setUrl(coursePic(index) ?? null);
    let alive = true;
    // one at a time, so long galleries stay smooth
    const draw = () =>
      addJob(
        () =>
          void thumbnail(game, index)
            .then((u) => {
              if (alive) setUrl(u);
            })
            .catch(() => undefined),
        () => alive,
      );
    const hit = getImage(key);
    if (hit) {
      setUrl(hit);
      checkImage(hit, key, draw);
    } else draw();
    return () => {
      alive = false;
    };
  }, [key, enabled, game, index]);
  return url;
}
