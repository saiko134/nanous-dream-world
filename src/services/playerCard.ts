/**
 * What other players see on a profile besides trophies: the collection, the
 * tier on the pass and some stats. It is only for show; nothing on the
 * leaderboard is worked out from it.
 */
import { ACCESSORIES, SKINS, type AccessoryId, type SkinId } from '../config/cosmetics';
import { STICKERS, type StickerId } from '../config/stickers';
import { tierAt } from '../config/battlepass';
import type { SaveState } from '../core/store';

/** also listed in supabase/setup.sql (checked by tests/server-facts) */
export const CARD_STATS = ['objects', 'lines', 'groceries', 'coins', 'combo', 'runs', 'timeMs', 'meteors', 'bosses', 'wave', 'tubes', 'height', 'stomps', 'twinkles'] as const;
export type CardStat = (typeof CARD_STATS)[number];

export interface PlayerCard {
  tier: number;
  skins: SkinId[];
  wear: AccessoryId[];
  stickers: StickerId[];
  stats: Record<CardStat, number>;
}

/** The local player's own card. */
export function cardOf(s: Pick<SaveState, 'stats' | 'blocks' | 'wars' | 'jump' | 'ownedSkins' | 'ownedAccessories' | 'ownedStickers' | 'pass'>): PlayerCard {
  return {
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
  const stats = (c.stats && typeof c.stats === 'object' ? c.stats : {}) as Record<string, unknown>;
  return {
    // (the longest season there is: a card may come from another one)
    tier: num(c.tier, 100),
    skins: pick(c.skins, SKINS),
    wear: pick(c.wear, ACCESSORIES),
    stickers: pick(c.stickers, STICKERS),
    stats: Object.fromEntries(CARD_STATS.map((k) => [k, num(stats[k], 1e12)])) as Record<CardStat, number>,
  };
}
