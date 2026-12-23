/**
 * The collector: every outfit, accessory and sticker you call your own counts,
 * and every few of them bring a small present. Kept as flags in the save, so a
 * present is given once.
 */
import { ACCESSORIES, SKINS, type AccessoryId, type SkinId } from './cosmetics';
import { STICKERS, type StickerId } from './stickers';

export interface Owned {
  ownedSkins: readonly SkinId[];
  ownedAccessories: readonly AccessoryId[];
  ownedStickers: readonly StickerId[];
}

/** everything there is to collect (Duddley's own fur does not count) */
export const COLLECTABLE = SKINS.length - 1 + ACCESSORIES.length + STICKERS.length;

export interface Milestone {
  at: number;
  coins: number;
}
export const MILESTONES: Milestone[] = [
  { at: 3, coins: 50 },
  { at: 6, coins: 75 },
  { at: 10, coins: 100 },
  { at: 15, coins: 125 },
  { at: 20, coins: 150 },
  { at: 26, coins: 200 },
  { at: 33, coins: 250 },
  { at: 41, coins: 300 },
  { at: 50, coins: 400 },
  { at: COLLECTABLE, coins: 1000 },
];
export const milestoneFlag = (at: number) => `collector:${at}`;

export const collected = (s: Owned) => s.ownedSkins.filter((k) => k !== 'original').length + s.ownedAccessories.length + s.ownedStickers.length;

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
