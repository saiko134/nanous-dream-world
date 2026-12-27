/**
 * Wake Big Ben: ten days in which everybody turns one clock together.
 *
 * The great clock has fallen asleep. Every level somebody finishes is a cog in
 * its works, and points in the endless games turn cogs as well. The cogs of all
 * players count together: at every full hour the bell strikes, and there is a
 * present for everybody. At twelve o'clock it is wide awake.
 *
 * Going by what everybody played together in December 2026 (about 400 cogs a
 * day in the holidays, fewer when there is school) this takes about a week.
 * The number that counts is the one on the server (great_clocks in
 * supabase/setup.sql): the owner can change it there without a new version.
 */
import type { EndlessGameId } from './games';
import type { PassReward } from './battlepass';
import { LONDON_ENDS, LONDON_PREVIEW, seasonNow } from './seasons';

export interface ClockFacts {
  starts: number;
  ends: number;
  /** so many cogs until twelve o'clock */
  goal: number;
}
/** from Sunday 27 December 11:00 until Wednesday evening 6 January 20:00 in Amsterdam: the whole of the holidays */
export const BEN = { id: 'bigben2027', starts: Date.UTC(2026, 11, 27, 10), ends: Date.UTC(2027, 0, 6, 19), goal: 2500 } as const;
/** whatever was not unpacked by then is put away by itself */
export const BEN_GONE = LONDON_ENDS;

/** so many points are one cog: about two minutes of playing, like a level */
export const POINTS_PER_COG: Record<EndlessGameId, number> = { dreamblocks: 600, dreamwars: 15000, dudleyjump: 15000 };

export interface ClockHour {
  hour: number;
  /** this part of all cogs, in hundredths */
  at: number;
  rewards: PassReward[];
}
/** the first hour strikes on the first evening, the last one asks for a real push */
export const CLOCK_HOURS: ClockHour[] = (
  [
    [3, { kind: 'coins', amount: 300 }],
    [7, { kind: 'chest', chest: 'small' }],
    [12, { kind: 'sticker', id: 'teamCog' }],
    [18, { kind: 'coins', amount: 500 }],
    [25, { kind: 'chest', chest: 'big' }],
    [33, { kind: 'accessory', id: 'clockWings' }],
    [42, { kind: 'coins', amount: 750 }],
    [51, { kind: 'chest', chest: 'big' }],
    [61, { kind: 'decor', id: 'bbCogs' }],
    [73, { kind: 'coins', amount: 1000 }],
    [86, { kind: 'chest', chest: 'week3' }],
    [100, { kind: 'decor', id: 'bbTower' }, { kind: 'coins', amount: 2000 }],
  ] as [number, ...PassReward[]][]
).map(([at, ...rewards], i) => ({ hour: i + 1, at, rewards }));

export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
/** seen that it has begun */
export const BEN_SEEN = `clock:${BEN.id}`;
/** seen that it woke up */
export const BEN_AWAKE = `clock:${BEN.id}:awake`;

/**
 * `?sandbox&london&clock=1200`: the preview of the season on the fourth day of
 * the clock, with that many cogs in it and a few example helpers.
 */
const query = typeof location === 'undefined' ? null : new URLSearchParams(location.search);
export const BEN_PREVIEW = LONDON_PREVIEW && query?.has('clock') ? Math.max(0, Number(query.get('clock')) || 0) : null;
const AHEAD = BEN_PREVIEW === null ? 0 : Math.max(0, BEN.starts + 3.4 * 86400_000 - seasonNow());
export const benNow = () => seasonNow() + AHEAD;
/** the same moment for a countdown that knows nothing about the preview */
export const benAt = (t: number) => t - AHEAD;
