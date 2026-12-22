/**
 * Battle Pass architecture — prepared, intentionally empty.
 *
 * The UI only shows a "Coming soon" teaser. No progress, rewards, dates or
 * purchases exist yet. When a season is designed, fill SEASONS with real
 * data; the types below describe everything the future system needs
 * (seasons, XP curve, tiers with free/premium tracks, challenges).
 */
import type { SkinId, AccessoryId } from './cosmetics';
import type { GameId } from './games';

export type PassReward =
  | { kind: 'skin'; skin: SkinId }
  | { kind: 'accessory'; accessory: AccessoryId }
  | { kind: 'coins'; amount: number }
  | { kind: 'profileFrame'; id: string };

export interface PassTier {
  level: number;
  xpRequired: number;
  free?: PassReward;
  premium?: PassReward;
}

export interface PassChallenge {
  id: string;
  label: string;
  game?: GameId;
  goal: number;
  xp: number;
  /** what is counted: levels completed, gems placed, objects placed, ... */
  metric: 'levelsCompleted' | 'gemsPlaced' | 'objectsPlaced' | 'groceriesPacked' | 'blockPoints' | 'trophiesEarned' | 'perfectLevels';
}

export interface Season {
  id: string;
  name: string;
  startsAt: string; // ISO
  endsAt: string; // ISO
  tiers: PassTier[];
  challenges: PassChallenge[];
}

/** No live season yet. */
export const SEASONS: Season[] = [];

export const PASS_TEASER = {
  title: 'Starlight Pass',
  subtitle: 'Season One',
  status: 'coming-soon' as const,
  teaser: 'A new path of dreams is being woven.',
  explanation: 'Soon you will be able to play, earn starlight and unlock exclusive skins here.',
};
