/**
 * The collector: every outfit, accessory, sticker and pair of eyes you call your own counts,
 * and every few of them bring a small present. Kept as flags in the save, so a
 * present is given once.
 */
import { ACCESSORIES, SKINS, type AccessoryId, type SkinId } from './cosmetics';
import { STICKERS, type StickerId } from './stickers';
import { STYLE_EXTRAS } from './style';

export interface Owned {
  ownedSkins: readonly SkinId[];
  ownedAccessories: readonly AccessoryId[];
  ownedStickers: readonly StickerId[];
  ownedStyle?: readonly string[];
}

/** everything there is to collect (Dudley's own fur does not count) */
export const COLLECTABLE = SKINS.length - 1 + ACCESSORIES.length + STICKERS.length + STYLE_EXTRAS.length;

export interface Milestone {
  at: number;
  coins: number;
  /** a whole outfit on top of it (just the coins for whoever has it already) */
  skin?: SkinId;
}
export const MILESTONES: Milestone[] = [
  { at: 3, coins: 50 },
  { at: 6, coins: 75 },
  { at: 10, coins: 100 },
  { at: 15, coins: 125, skin: 'cozy' },
  { at: 20, coins: 150 },
  { at: 26, coins: 200 },
  { at: 33, coins: 250, skin: 'dreamer' },
  { at: 41, coins: 300 },
  { at: 50, coins: 400, skin: 'strawberry' },
  { at: 62, coins: 500 },
  { at: 75, coins: 600, skin: 'angel' },
  { at: 90, coins: 750 },
  { at: 106, coins: 900 },
  { at: 125, coins: 1200 },
  { at: 150, coins: 1600 },
  { at: COLLECTABLE, coins: 2500 },
];
export const milestoneFlag = (at: number) => `collector:${at}`;

export const collected = (s: Owned) => s.ownedSkins.filter((k) => k !== 'original').length + s.ownedAccessories.length + s.ownedStickers.length + (s.ownedStyle?.length ?? 0);

/** Presents that are earned and not picked up yet. */
export const waitingMilestones = (s: Owned & { flags: Record<string, boolean> }): Milestone[] => {
  const n = collected(s);
  return MILESTONES.filter((m) => n >= m.at && !s.flags[milestoneFlag(m.at)]);
};

/** Where the collection stands, and what the next present is (null = everything found). */
export function collectorProgress(n: number) {
  const i = MILESTONES.findIndex((m) => n < m.at);
  if (i < 0) return { next: null, part: 1 };
  const from = i ? MILESTONES[i - 1].at : 0;
  return { next: MILESTONES[i], part: (n - from) / (MILESTONES[i].at - from) };
}
