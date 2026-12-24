/**
 * Trophies (competitive, leaderboard) and coins (cosmetics only).
 *
 * Trophies: max 40 per level = 30 for completing + 5 per optional challenge.
 * Only the best single run per level counts, so replaying an easy level can
 * never inflate the leaderboard. Dream Rooms: 125 levels × 40 = 5,000;
 * Color Sort and Fridge Dreams: 250 levels × 40 = 10,000.
 *
 * The endless games have no levels: every point you ever score there counts
 * towards trophies, with a ceiling of 5,000.
 */
import { PER_WORLD, type EndlessGameId, type LevelGameId } from './games';

/** what a hint costs in the puzzle games */
export const HINT_PRICE = 250;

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
  colorsort: [
    { id: 'pure', label: 'No undo and no extra tube', short: 'No take-backs' },
    { id: 'moves', label: 'Finish within the move goal', short: 'Clever pours' },
  ],
  fridgedreams: [
    { id: 'steady', label: 'Hardly move anything twice', short: 'Steady paws' },
    { id: 'quick', label: 'Finish within the par time', short: 'Quick shopper' },
  ],
};

/**
 * Points → trophies. Compared with 2.1.0, where all three gave about 15 a
 * minute, Dream Wars and Dudley Jump give 1.7 times as many and Dream Blocks
 * 1.2 times (about 26, 28 and 18 a minute), by request. (Roughly 310 points a minute in Dream Blocks,
 * worked out from real totals, and 9,000 in Dream Wars; see tests/trophies.)
 * The same numbers are in supabase/setup.sql.
 */
export const POINTS_PER_TROPHY: Record<EndlessGameId, number> = { dreamblocks: 17, dreamwars: 350, dudleyjump: 295 };
export const ENDLESS_MAX_TROPHIES = 5000;
export const endlessTrophies = (game: EndlessGameId, lifetimePoints: number) => Math.min(ENDLESS_MAX_TROPHIES, Math.floor(Math.max(0, lifetimePoints) / POINTS_PER_TROPHY[game]));
export const blocksTrophies = (lifetimePoints: number) => endlessTrophies('dreamblocks', lifetimePoints);
/** Coins for one endless run: a thank-you for playing, a bonus for a new best. */
export const blocksCoins = (points: number, newBest: boolean) => Math.min(150, Math.floor(points / 80)) + (newBest && points >= 500 ? 25 : 0);
export const jumpCoins = (points: number, newBest: boolean) => Math.min(150, Math.floor(points / 250)) + (newBest && points >= 1500 ? 25 : 0);
export const warsCoins = (points: number, newBest: boolean) => Math.min(150, Math.floor(points / 250)) + (newBest && points >= 1500 ? 25 : 0);

export function trophiesFor(completed: boolean, challenges: [boolean, boolean]): number {
  if (!completed) return 0;
  return TROPHIES_COMPLETE + (challenges[0] ? TROPHIES_CHALLENGE : 0) + (challenges[1] ? TROPHIES_CHALLENGE : 0);
}

/** Coins for a finished run. First clears pay well; replays pay a small thank-you. */
export function coinsFor(levelIndex: number, firstClear: boolean, newChallenges: number): number {
  const tier = Math.floor(levelIndex / PER_WORLD); // 0..9
  const replay = 5;
  if (!firstClear) return replay + newChallenges * 15;
  return 40 + tier * 12 + newChallenges * 15;
}

export const STARTING_COINS = 300;
