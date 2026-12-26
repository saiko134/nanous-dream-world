/**
 * The rules that make a Dream Room more than unpacking: a room that is asleep
 * and wakes up in colour, boxes that keep the things coming, presents, what
 * Dudley wishes for and his magic. Plain numbers, so that they can be tested;
 * engine.ts brings them to life. All of it began together with London 2027.
 */
import { MOON_ON } from '../../config/seasons';
import { clamp, hashString } from '../../core/util';
import type { ResolvedRoom, Slot } from './roomDef';

export const DREAM = MOON_ON;

/** how many things float around at the same time before the box waits for you */
export const airGoal = (level: number, spots: number) => Math.min(spots, level === 0 ? 4 : level < 5 ? 5 : 6);

/* ---------------- Dudley's magic ---------------- */

/** what fills his paw: a thing in its place, a wish that comes true, a present */
export const CHARGE = { place: 1, wish: 3, present: 2 } as const;
/** so much makes it full: the first time comes quickly, in the very first room most of all, and then a little slower */
export const magicGoal = (level: number, things: number, casts: number) => (level === 0 ? 8 : clamp(Math.round(7 + things * 0.075), 9, 15)) + Math.min(casts, 4) * 2;
/** and so many things fly home by themselves when it bursts out */
export const magicCount = (things: number) => clamp(Math.round(things * 0.14), 5, 12);

/* ---------------- presents ---------------- */

/** Every other box has one thing in wrapping paper, never the first that comes out. Counted in unpack order. */
export function presentsOf(room: Pick<ResolvedRoom, 'boxes' | 'order'>): Set<number> {
  const out = new Set<number>();
  let at = 0;
  room.boxes.forEach((size, i) => {
    if (i % 2 === 0 && size >= 3) out.add(at + 1 + (hashString(room.order[at] + i) % (size - 1)));
    at += size;
  });
  return out;
}

/* ---------------- wishes ---------------- */

/** after so many things in their place he thinks of something again */
export const WISH_EVERY = 4;
export const WISH_WORDS = ['Just what I wanted!', 'You read my mind!', 'Purrfect!', 'My favourite!', 'Mrrrow, thank you!', 'I love it!'];

/* ---------------- the room wakes up ---------------- */

/**
 * How far the colour spreads around something: furniture further than a mug, and a lamp the furthest of all.
 * The more there is (`part` of the room), the further everything reaches, so that no dark corners stay behind.
 */
export function wakeReach(s: Pick<Slot, 'foot' | 'height'>, lamp: boolean, room: { W: number; D: number }, part = 0): number {
  const span = Math.max(s.foot[0], s.foot[1], s.height * 0.6);
  // big rooms hold many more things for every piece of floor
  const roomy = clamp(Math.sqrt(room.W * room.D) / 4.2, 1, 1.35);
  return (0.7 + span * 0.62 + (lamp ? 0.75 : 0)) * roomy * (1 + part * 0.9);
}
/** How dark the sky still is, with this part of the room done: first the night goes, and then the pink of the dawn. */
export const nightLeft = (part: number) => clamp(1 - part / 0.72, 0, 1) ** 0.85;
/** and how much light the day brings by itself into the corners where nothing stands */
export const daylight = (part: number) => clamp((part - 0.45) / 0.55, 0, 1) * 0.8;
export const dawnLeft = (part: number) => clamp((1 - part) / 0.42, 0, 1);

/** Every room sleeps in its own colour, so that two in a row never look the same (the sky that goes with it: .dr-night.n0 … n4). */
export const NIGHTS: [r: number, g: number, b: number][] = [
  [0.2, 0.15, 0.5],
  [0.07, 0.23, 0.5],
  [0.06, 0.27, 0.34],
  [0.36, 0.11, 0.38],
  [0.12, 0.17, 0.56],
];
export const nightOf = (level: number) => level % NIGHTS.length;

/** the dragged thing starts to twinkle this many times the snapping distance away from its place */
export const warmth = (dist: number, snap: number, world: number) => clamp(1 - (dist - snap) / (snap * (world === 0 ? 2.4 : world < 3 ? 1.7 : 1.2)), 0, 1);
