/** Dudley's notes: the star, the coins and the presents. Small on purpose: the hub, the map and the save read this too. */
import type { PassReward } from '../../config/battlepass';
import { NOTE_LEVELS } from './noteList';

export { NOTE_LEVELS };
/** the first time a note comes true a star is yours for good */
export const noteFlag = (level: number) => `fd-note-${level}`;
type Flags = Record<string, boolean | undefined>;
export const notesIn = (flags: Flags) => NOTE_LEVELS.filter((l) => flags[noteFlag(l)]).length;

/** up to 3.1.0 the notes from the fourth world on hung on these doors (the sixteenth note and so on) */
const WERE = [77, 82, 86, 95, 99, 101, 110, 111, 116, 124, 127, 135, 136, 145, 148, 151, 156, 162, 168, 174, 178, 185, 186, 195, 197, 204, 209, 211, 220, 222, 229, 233, 238, 241, 248];
/** a star that was won there counts for the note that took its place */
export function keepStars<F extends Flags>(flags: F): F {
  const moved = WERE.map((l, i) => [l - 1, NOTE_LEVELS[NOTE_LEVELS.length - WERE.length + i]] as const).filter(([a, b]) => flags[noteFlag(a)] && !flags[noteFlag(b)]);
  return moved.length ? { ...flags, ...Object.fromEntries(moved.map(([, b]) => [noteFlag(b), true])) } : flags;
}

/** coins for a note that came true: for its star the most, also in a level you finished long ago */
export type NoteRun = 'star' | 'again';
export const noteCoins = (run: NoteRun | undefined) => (run === 'star' ? 60 : run ? 12 : 0);

/** what so many stars bring */
export const NOTE_GIFTS: { at: number; reward: PassReward }[] = [
  { at: 3, reward: { kind: 'coins', amount: 300 } },
  { at: 6, reward: { kind: 'decor', id: 'cookieJar~gold' } },
  { at: 10, reward: { kind: 'coins', amount: 800 } },
  { at: 15, reward: { kind: 'decor', id: 'weddingCake~sakura' } },
  { at: 20, reward: { kind: 'coins', amount: 1500 } },
  { at: 30, reward: { kind: 'decor', id: 'chocolateFountain~gold' } },
  { at: 40, reward: { kind: 'coins', amount: 3000 } },
  { at: 50, reward: { kind: 'decor', id: 'foodTruck~rainbow' } },
];
export const noteGiftFlag = (at: number) => `fd-gift-${at}`;
/** presents that are waiting to be opened */
export const noteGiftsReady = (flags: Flags) => {
  const n = notesIn(flags);
  return NOTE_GIFTS.filter((g) => n >= g.at && !flags[noteGiftFlag(g.at)]);
};
