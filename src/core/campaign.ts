/**
 * How far somebody is in the story, and what a mission brings. The missions come
 * one after the other, so one number is enough; the story itself lives in
 * src/campaign.
 */
import { dayKey } from '../config/battlepass';
import type { AccessoryId } from '../config/cosmetics';
import type { FoodId } from '../config/home';
export { STORY_LENGTH } from '../config/story';
import { finishedLevels } from './progress';

export interface CampState {
  /** missions finished, counted from the first one (skipped ones count as well) */
  done: number;
  /** the day of the last first mission of the day */
  day: string;
  /** parcels that were unpacked: 1 is the one after mission 5 */
  parcels: number[];
  /** chapters whose presents were collected */
  prizes: number[];
  /** animations that were seen, to watch again in the logbook */
  seen: number[];
  /** when the last mission was finished */
  at: number;
}
export const freshCamp = (): CampState => ({ done: 0, day: '', parcels: [], prizes: [], seen: [], at: 0 });
const numbers = (raw: unknown, max: number) => Array.from(new Set(Array.isArray(raw) ? raw : [])).filter((x): x is number => Number.isInteger(x) && x > 0 && x <= max);
export function cleanCamp(raw: unknown): CampState {
  const c = (raw ?? {}) as Partial<CampState>;
  return {
    done: Number.isFinite(c.done) ? Math.max(0, Math.min(250, Math.floor(c.done!))) : 0,
    day: typeof c.day === 'string' ? c.day.slice(0, 10) : '',
    parcels: numbers(c.parcels, 50),
    prizes: numbers(c.prizes, 10),
    seen: numbers(c.seen, 60),
    at: Number.isFinite(c.at) ? c.at! : 0,
  };
}

/** so many missions in a patch, and a parcel at every knot */
export const PER_PATCH = 25;
export const KNOT = 5;
/** what a mission brings, the first time */
export const MISSION_COINS = 100;
export const MISSION_ENERGY = 150;
export const MISSION_TROPHIES = 40;
export const PATCH_COINS = 1000;
/** what it takes before the lighthouse is lit: level ten in one of the games with levels */
export const LIT_AT = 10;
export const isLit = (records: Parameters<typeof finishedLevels>[0], c: CampState) => c.done > 0 || finishedLevels(records) >= LIT_AT;

/** can this player play the mission of the day that belongs to the story? */
export const storyOpen = (records: Parameters<typeof finishedLevels>[0], c: CampState) => isLit(records, c);

/** the first mission of the day brings double coins and energy */
export const firstToday = (c: CampState, now = new Date()) => c.day !== dayKey(now);

/** for every finished patch something to wear and something for his house */
export const PATCH_PRIZES: Record<number, { wear?: AccessoryId; decor?: string }> = {
  1: { wear: 'mamasNeedle', decor: 'stNest' },
  2: { wear: 'marigoldShells', decor: 'stWeathercock' },
};

export type Parcel = { kind: 'food'; foods: FoodId[] } | { kind: 'turn' } | { kind: 'piece' };
const MEALS: FoodId[][] = [
  ['fish', 'fish', 'milk'],
  ['fish', 'milk', 'cheese'],
  ['milk', 'cookie', 'fish'],
  ['fish', 'fish', 'cake'],
];
/** what is in parcel `n` (1 is the one after mission 5) */
export const parcelOf = (n: number): Parcel => (n % 3 === 1 ? { kind: 'food', foods: MEALS[Math.floor(n / 3) % MEALS.length] } : n % 3 === 2 ? { kind: 'piece' } : { kind: 'turn' });
/** parcels that lie ready; after a heavy mission they wait for a lighter one */
export const waitingParcels = (c: CampState): number[] => Array.from({ length: Math.floor(c.done / KNOT) }, (_, i) => i + 1).filter((n) => !c.parcels.includes(n));
export const waitingPatches = (c: CampState): number[] => Array.from({ length: Math.floor(c.done / PER_PATCH) }, (_, i) => i + 1).filter((n) => !c.prizes.includes(n));

export interface CampGain {
  nr: number;
  first: boolean;
  double: boolean;
  coins: number;
  energy: number;
  trophies: number;
}
