/**
 * Trophies (competitive, leaderboard) and coins (cosmetics only).
 *
 * Trophies: max 40 per level = 30 for completing + 5 per optional challenge.
 * Only the best single run per level counts, so replaying an easy level can
 * never inflate the leaderboard. Color Sort and Fridge Dreams: 250 levels × 40
 * = 10,000; Dudley Golf: 6,000, for the 150 courses it will have.
 *
 * The endless games have no levels: every point you ever score there counts
 * towards trophies, with a ceiling of 10,000 (5,000 until 2.6.0).
 */
import { MOON_ON } from './seasons';
import { PER_WORLD, type EndlessGameId, type GameId } from './games';
import type { WallId } from './games';

/** what a hint costs in the puzzle games */
export const HINT_PRICE = 250;

export const TROPHIES_COMPLETE = 30;
export const TROPHIES_CHALLENGE = 5;
export const TROPHIES_MAX_PER_LEVEL = TROPHIES_COMPLETE + 2 * TROPHIES_CHALLENGE;

/**
 * Dudley Golf grows to this many courses. Its trophies and its part of 100% are
 * measured against all of them from the first day, so nobody ever drops when
 * new ones arrive. What somebody earned in Dream Rooms (375 stars, 5,000
 * trophies) goes along, up to the same ceiling.
 */
export const GOLF_COURSES = 150;
export const GOLF_STARS = GOLF_COURSES * 3;
export const GOLF_MAX_TROPHIES = GOLF_COURSES * TROPHIES_MAX_PER_LEVEL;
/** the stars of Dudley Golf and those of Dream Rooms, which weigh as much as they always did */
export const golfStars = (golf: number, rooms: number) => Math.min(GOLF_STARS, golf + Math.ceil((rooms * GOLF_STARS) / 375));

export interface ChallengeDef {
  id: string;
  label: string;
  short: string;
}

export const CHALLENGES: Record<WallId, [ChallengeDef, ChallengeDef]> = {
  pawgolf: [
    { id: 'fish', label: 'Catch the golden fish on the way', short: 'Golden fish' },
    { id: 'goal', label: 'Finish within the goal', short: 'Few strokes' },
  ],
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
export const ENDLESS_MAX_TROPHIES = MOON_ON ? 10000 : 5000;

/**
 * Trophies at another pace, as the server says (trophy_pace in setup.sql; nearly
 * everybody has none). Per game: what was earned and what counted when it began.
 */
export interface Pace {
  rate: number;
  start: Partial<Record<GameId | 'dreamrooms', [earned: number, counted: number]>>;
}
export function paced(pace: Pace | null | undefined, game: GameId | 'dreamrooms', earned: number): number {
  if (!pace) return earned;
  const [from, counted] = pace.start[game] ?? [0, 0];
  return earned <= from ? Math.min(earned, counted) : counted + Math.floor((earned - from) * pace.rate);
}
export const endlessTrophies = (game: EndlessGameId, lifetimePoints: number, pace?: Pace | null) =>
  Math.min(ENDLESS_MAX_TROPHIES, paced(pace, game, Math.floor(Math.max(0, lifetimePoints) / POINTS_PER_TROPHY[game])));
/** how far it is to the next trophy, 0 to 1 */
export function endlessPart(game: EndlessGameId, lifetimePoints: number, pace?: Pace | null): number {
  const earned = lifetimePoints / POINTS_PER_TROPHY[game];
  const from = pace?.start[game]?.[0] ?? 0;
  return pace && earned > from ? ((earned - from) * pace.rate) % 1 : earned % 1;
}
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
