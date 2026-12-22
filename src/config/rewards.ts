/**
 * Trophies (competitive, leaderboard) and coins (cosmetics only).
 *
 * Trophies: max 40 per level = 30 for completing + 5 per optional challenge.
 * Only the best single run per level counts, so replaying an easy level can
 * never inflate the leaderboard. 125 levels × 40 = 5,000 per game.
 *
 * Dream Blocks has no levels: every point you ever score there counts towards
 * trophies, with the same ceiling of 5,000 so all games weigh the same.
 */
import { PER_WORLD, type LevelGameId } from './games';

export const TROPHIES_COMPLETE = 30;
export const TROPHIES_CHALLENGE = 5;
export const TROPHIES_MAX_PER_LEVEL = TROPHIES_COMPLETE + 2 * TROPHIES_CHALLENGE;

export interface ChallengeDef {
  id: string;
  label: string;
  short: string;
}

export const CHALLENGES: Record<LevelGameId, [ChallengeDef, ChallengeDef]> = {
  dreamrooms: [
    { id: 'nomiss', label: 'Place everything without a single miss', short: 'No misses' },
    { id: 'streak', label: 'Place things right in a row', short: 'Dream streak' },
  ],
  jeweldreams: [
    { id: 'tidy', label: 'Never fill the storage completely', short: 'Tidy storage' },
    { id: 'moves', label: 'Finish within the move goal', short: 'Clever moves' },
  ],
  fridgedreams: [
    { id: 'steady', label: 'Hardly move anything twice', short: 'Steady paws' },
    { id: 'quick', label: 'Finish within the par time', short: 'Quick shopper' },
  ],
};

/** Dream Blocks: points → trophies (see tests/blocks.test.ts for the balance). */
export const BLOCKS_POINTS_PER_TROPHY = 60;
export const BLOCKS_MAX_TROPHIES = 5000;
export const blocksTrophies = (lifetimePoints: number) => Math.min(BLOCKS_MAX_TROPHIES, Math.floor(Math.max(0, lifetimePoints) / BLOCKS_POINTS_PER_TROPHY));
/** Coins for one endless run: a thank-you for playing, a bonus for a new best. */
export const blocksCoins = (points: number, newBest: boolean) => Math.min(150, Math.floor(points / 80)) + (newBest && points >= 500 ? 25 : 0);

export function trophiesFor(completed: boolean, challenges: [boolean, boolean]): number {
  if (!completed) return 0;
  return TROPHIES_COMPLETE + (challenges[0] ? TROPHIES_CHALLENGE : 0) + (challenges[1] ? TROPHIES_CHALLENGE : 0);
}

/** Coins for a finished run. First clears pay well; replays pay a small thank-you. */
export function coinsFor(levelIndex: number, firstClear: boolean, newChallenges: number): number {
  const tier = Math.floor(levelIndex / PER_WORLD); // 0..4
  const replay = 5;
  if (!firstClear) return replay + newChallenges * 15;
  return 40 + tier * 12 + newChallenges * 15;
}

export const STARTING_COINS = 300;
