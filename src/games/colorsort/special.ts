/**
 * Color Sort stops getting harder after the third world. From there on it is
 * other things that keep it fun, and some of them the hub has to know about:
 * four levels in every world colour in a painting for Dudley's gallery.
 */
import { PER_WORLD } from '../../config/games';
import type { PassReward } from '../../config/battlepass';

/** the first world with paintings (from 0) */
export const ART_FROM = 3;
/** which levels of a world are a painting (from 0) */
export const ART_AT = [4, 11, 18, 24];
export const ART_WORLDS = 7;
export const ART_COUNT = ART_WORLDS * ART_AT.length;

/** the painting of this level, or -1 */
export function artOf(level: number): number {
  const w = Math.floor(level / PER_WORLD) - ART_FROM;
  const k = ART_AT.indexOf(level % PER_WORLD);
  return w < 0 || w >= ART_WORLDS || k < 0 ? -1 : w * ART_AT.length + k;
}
export const levelOfArt = (n: number) => (ART_FROM + Math.floor(n / ART_AT.length)) * PER_WORLD + ART_AT[n % ART_AT.length];

/** This painting hangs in the gallery. A level that was finished before there were paintings still has to be painted. */
export const artFlag = (n: number) => `cs-art-${n}`;
type Flags = Record<string, boolean | undefined>;
export const painted = (flags: Flags) => Array.from({ length: ART_COUNT }, (_, n) => n).filter((n) => flags[artFlag(n)]).length;

/** coins for a room of the gallery with all four paintings, once */
export const ROOM_COINS = 300;
export const roomFlag = (room: number) => `cs-room-${room}`;
/** is there a full room whose coins are still waiting? */
export const roomsReady = (flags: Flags) => Array.from({ length: ART_WORLDS }, (_, r) => r).filter((r) => !flags[roomFlag(r)] && ART_AT.every((_, k) => flags[artFlag(r * ART_AT.length + k)]));

/* ---------------- Dudley's wishes ---------------- */

/** the levels where he makes a wish (from 0) */
export const WISH_LEVELS = [
  10, 18, 29, 40, 51, 63, 71, 76, 81, 84, 89, 92, 95, 100, 105, 108, 112, 115, 119, 127, 131, 134, 138, 141, 145, 152, 155,
  159, 163, 167, 170, 175, 181, 185, 189, 192, 196, 201, 205, 208, 212, 216, 220, 223, 226, 231, 235, 240, 244, 247,
];
/** so many in one level at most, and what each is worth */
export const WISHES = 2;
export const wishCoins = (granted: number, firstClear: boolean) => granted * (firstClear ? 60 : 12);

/** The first time one of his wishes comes true in a level, a wishing star drops into the jar. */
export const starFlag = (level: number) => `cs-star-${level}`;
export const starsIn = (flags: Flags) => WISH_LEVELS.filter((i) => flags[starFlag(i)]).length;

/** what the jar gives, by how many stars are in it */
export const WISH_GIFTS: { at: number; reward: PassReward }[] = [
  { at: 3, reward: { kind: 'coins', amount: 300 } },
  { at: 6, reward: { kind: 'decor', id: 'wishStar~gold' } },
  { at: 10, reward: { kind: 'coins', amount: 800 } },
  { at: 15, reward: { kind: 'decor', id: 'starLamp~rainbow' } },
  { at: 20, reward: { kind: 'coins', amount: 1500 } },
  { at: 30, reward: { kind: 'style', id: 'eyes:starlight' } },
  { at: 40, reward: { kind: 'coins', amount: 3000 } },
  { at: 50, reward: { kind: 'decor', id: 'hLightTree~night' } },
];
export const giftFlag = (at: number) => `cs-jar-${at}`;
/** presents that are earned and still in the jar */
export const giftsReady = (flags: Flags) => {
  const n = starsIn(flags);
  return WISH_GIFTS.filter((g) => n >= g.at && !flags[giftFlag(g.at)]);
};
