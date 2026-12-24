/**
 * Color Sort stops getting harder after the third world. From there on it is
 * other things that keep it fun, and some of them the hub has to know about:
 * four levels in every world colour in a painting for Dudley's gallery.
 */
import { PER_WORLD } from '../../config/games';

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

/** Dudley asks for so many colours in a wish level, and pays so much for each */
export const WISHES = 3;
export const wishCoins = (granted: number, firstClear: boolean) => granted * (firstClear ? 15 : 4);
