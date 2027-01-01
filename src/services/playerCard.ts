/**
 * What other players see on a profile besides trophies: the collection, the
 * tier on the pass and some stats. No trophies are worked out from it; only the
 * part of Dudley's moon that has nothing to do with levels and scores is.
 */
import { ACCESSORIES, SKINS, type AccessoryId, type SkinId } from '../config/cosmetics';
import { STICKERS, type StickerId } from '../config/stickers';
import { tierAt } from '../config/battlepass';
import { PLUSHES, WISHES } from '../config/furniture';
import { STORY_LENGTH } from '../config/story';
import { STYLE_EXTRAS } from '../config/style';
import { EXTRA_STARS, FRIEND_HEARTS, HOUSE_COSY } from '../core/moon';
import { plushCount } from '../core/plush';
import type { SaveState } from '../core/store';
import { ART_COUNT, WISH_LEVELS, artFlag, starFlag } from '../games/colorsort/special';
import { NOTE_LEVELS, notesIn } from '../games/fridgedreams/notePrizes';

/** also listed in supabase/setup.sql (checked by tests/server-facts) */
export const CARD_STATS = ['objects', 'lines', 'groceries', 'coins', 'combo', 'runs', 'timeMs', 'meteors', 'bosses', 'wave', 'tubes', 'height', 'stomps', 'twinkles'] as const;
export type CardStat = (typeof CARD_STATS)[number];

/**
 * What the board cannot know from the results itself, for Dudley's moon: also
 * listed in supabase/setup.sql, which never takes more than there is to get.
 */
export const DREAM_MAX = { story: STORY_LENGTH, extra: EXTRA_STARS, notes: NOTE_LEVELS.length, hearts: FRIEND_HEARTS, cosy: HOUSE_COSY, wishes: WISHES.length, plushes: PLUSHES.length, style: STYLE_EXTRAS.length } as const;
export type DreamFacts = Record<keyof typeof DREAM_MAX, number>;

export interface PlayerCard {
  /** null: their game does not send it yet */
  dream: DreamFacts | null;
  tier: number;
  skins: SkinId[];
  wear: AccessoryId[];
  stickers: StickerId[];
  stats: Record<CardStat, number>;
}

export type Carded = Pick<SaveState, 'stats' | 'blocks' | 'wars' | 'jump' | 'ownedSkins' | 'ownedAccessories' | 'ownedStickers' | 'ownedStyle' | 'pass' | 'flags' | 'home' | 'camp'>;
function dreamOf(s: Carded): DreamFacts {
  const has: DreamFacts = {
    story: s.camp.done,
    extra: WISH_LEVELS.filter((l) => s.flags[starFlag(l)]).length + Array.from({ length: ART_COUNT }, (_, i) => i).filter((i) => s.flags[artFlag(i)]).length,
    notes: notesIn(s.flags),
    hearts: s.home.hearts,
    cosy: s.home.cosy,
    wishes: s.home.wishes.length,
    plushes: plushCount(s.home),
    style: s.ownedStyle.length,
  };
  return Object.fromEntries((Object.keys(DREAM_MAX) as (keyof DreamFacts)[]).map((k) => [k, Math.max(0, Math.min(DREAM_MAX[k], Math.floor(has[k]) || 0))])) as DreamFacts;
}

/** The local player's own card. */
export function cardOf(s: Carded): PlayerCard {
  return {
    dream: dreamOf(s),
    tier: tierAt(s.pass.energy),
    skins: SKINS.filter((k) => s.ownedSkins.includes(k.id)).map((k) => k.id),
    wear: ACCESSORIES.filter((a) => s.ownedAccessories.includes(a.id)).map((a) => a.id),
    stickers: STICKERS.filter((k) => s.ownedStickers.includes(k.id)).map((k) => k.id),
    stats: {
      objects: s.stats.objectsPlaced,
      lines: s.stats.linesCleared,
      groceries: s.stats.groceriesPacked,
      coins: Math.floor(s.stats.coinsEarned),
      combo: s.blocks.bestCombo,
      runs: s.blocks.runs,
      timeMs: Math.floor(s.stats.playTimeMs),
      meteors: s.wars.pops,
      bosses: s.wars.bosses,
      wave: s.wars.wave,
      tubes: s.stats.tubesSorted,
      height: s.jump.height,
      stomps: s.jump.stomps,
      twinkles: s.jump.twinkles,
    },
  };
}

/** Whatever the server returns: only known items and plain numbers. Null when a player has not sent a card yet. */
export function cleanCard(raw: unknown): PlayerCard | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const c = raw as Record<string, unknown>;
  const num = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.floor(Math.min(max, Math.max(0, v))) : 0);
  const pick = <T extends string>(v: unknown, all: readonly { id: T }[]) => all.filter((x) => Array.isArray(v) && v.includes(x.id)).map((x) => x.id);
  const dream = c.dream && typeof c.dream === 'object' && !Array.isArray(c.dream) ? (c.dream as Record<string, unknown>) : null;
  const stats = (c.stats && typeof c.stats === 'object' ? c.stats : {}) as Record<string, unknown>;
  return {
    dream: dream && (Object.fromEntries((Object.keys(DREAM_MAX) as (keyof DreamFacts)[]).map((k) => [k, num(dream[k], DREAM_MAX[k])])) as DreamFacts),
    // (the longest season there is: a card may come from another one)
    tier: num(c.tier, 100),
    skins: pick(c.skins, SKINS),
    wear: pick(c.wear, ACCESSORIES),
    stickers: pick(c.stickers, STICKERS),
    stats: Object.fromEntries(CARD_STATS.map((k) => [k, num(stats[k], 1e12)])) as Record<CardStat, number>,
  };
}
