/**
 * Podium stickers: every player decorates the front of their own podium block
 * with them, and everybody sees the result on the leaderboard.
 *
 * The drawings live in src/ui/stickers.tsx (keyed by the same id); the server
 * knows the ids too (supabase/setup.sql, checked by tests/server-facts).
 */
import type { Rarity } from './cosmetics';

export type StickerId = 'kaboom' | 'portal' | 'hexHeart' | 'meow' | 'thunder' | 'clawMarks' | 'nightPaw' | 'doomPlanet' | 'badFish' | 'ironMask'
  | 'blossom' | 'bigWave' | 'donut' | 'rocketCat' | 'snowGlobe' | 'goldenAnkh' | 'rainbow' | 'sushiCat' | 'ufo' | 'treasure' | 'ghostCat' | 'zoomies';

export interface StickerDef {
  id: StickerId;
  name: string;
  rarity: Rarity;
  tagline: string;
  /** where it comes from: the pass, or a big chest on the Dream Road */
  from?: 'road';
}

export const STICKERS: StickerDef[] = [
  { id: 'kaboom', name: 'Ka-Boom!', rarity: 'common', tagline: 'Announce yourself. Loudly.' },
  { id: 'portal', name: 'Green Portal', rarity: 'rare', tagline: 'Nobody knows where it leads.' },
  { id: 'hexHeart', name: 'Hex Heart', rarity: 'rare', tagline: 'Beats to its own spell.' },
  { id: 'meow', name: 'Evil Laugh', rarity: 'common', tagline: 'Every villain needs a laugh.' },
  { id: 'thunder', name: 'Thunder Bolt', rarity: 'rare', tagline: 'Straight out of the storm.' },
  { id: 'clawMarks', name: 'Claw Marks', rarity: 'epic', tagline: 'I was here first.' },
  { id: 'nightPaw', name: 'Night Paw', rarity: 'epic', tagline: 'Silent steps, glowing prints.' },
  { id: 'doomPlanet', name: 'Doomed Planet', rarity: 'epic', tagline: 'It had it coming.' },
  { id: 'badFish', name: 'Bad Fish', rarity: 'legendary', tagline: 'Do not eat after midnight.' },
  { id: 'ironMask', name: 'The Iron Mask', rarity: 'mythic', tagline: 'Only for those who went all the way.' },
  { id: 'donut', name: 'Purrfect Donut', rarity: 'common', from: 'road', tagline: 'Has been licked. Sorry.' },
  { id: 'rainbow', name: 'Two Happy Clouds', rarity: 'common', from: 'road', tagline: 'One of them is asleep.' },
  { id: 'blossom', name: 'Cherry Blossom', rarity: 'rare', from: 'road', tagline: 'Spring, but forever.' },
  { id: 'ghostCat', name: 'Boo!', rarity: 'rare', from: 'road', tagline: 'Life number eight.' },
  { id: 'zoomies', name: 'Zoomies', rarity: 'rare', from: 'road', tagline: 'Three in the morning. Every morning.' },
  { id: 'bigWave', name: 'The Big Wave', rarity: 'rare', from: 'road', tagline: 'He watched it from a safe distance.' },
  { id: 'sushiCat', name: 'Sushi Nap', rarity: 'epic', from: 'road', tagline: 'Best blanket in the house.' },
  { id: 'snowGlobe', name: 'Snow Globe', rarity: 'epic', from: 'road', tagline: 'Please do not shake the cat.' },
  { id: 'rocketCat', name: 'Lift-Off', rarity: 'epic', from: 'road', tagline: 'Next stop: the moon. Then dinner.' },
  { id: 'ufo', name: 'Fish Abduction', rarity: 'epic', from: 'road', tagline: 'They come in peace. For the fish.' },
  { id: 'goldenAnkh', name: 'The Golden Ankh', rarity: 'legendary', from: 'road', tagline: 'Nine lives, guaranteed.' },
  { id: 'treasure', name: 'Mine. All Mine.', rarity: 'legendary', from: 'road', tagline: 'If I fits, I sits.' },
];

export const STICKER_MAP = Object.fromEntries(STICKERS.map((s) => [s.id, s])) as Record<StickerId, StickerDef>;

/** One sticker on a podium block. Short names: this travels to the server. */
export interface PlacedSticker {
  s: StickerId;
  /** middle of the sticker, in percent of the block */
  x: number;
  y: number;
  /** turned by this many degrees */
  r: number;
  /** size in percent of the normal size */
  z: number;
}

export const MAX_PLACED = 6;
export const STICKER_SIZE = { min: 60, max: 170, start: 100 } as const;
/** a sticker's width at 100 %, as a share of the block's width */
export const STICKER_SHARE = 0.36;

const num = (v: unknown, lo: number, hi: number, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(hi, Math.max(lo, v))) : fallback);

/** Whatever comes from a save or the server: only real stickers, on the block, never too many. */
export function cleanPodium(raw: unknown, owned?: readonly StickerId[]): PlacedSticker[] {
  if (!Array.isArray(raw)) return [];
  const out: PlacedSticker[] = [];
  for (const p of raw) {
    if (!p || typeof p !== 'object') continue;
    const q = p as Record<string, unknown>;
    if (typeof q.s !== 'string' || !Object.hasOwn(STICKER_MAP, q.s)) continue;
    const s = q.s as StickerId;
    if (owned && !owned.includes(s)) continue;
    out.push({ s, x: num(q.x, 0, 100, 50), y: num(q.y, 0, 100, 50), r: num(q.r, -180, 180, 0), z: num(q.z, STICKER_SIZE.min, STICKER_SIZE.max, 100) });
    if (out.length >= MAX_PLACED) break;
  }
  return out;
}
