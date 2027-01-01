/** Mama's song. Five notes are enough; the last line has never been heard to the end. */
import { sfx } from '../core/feedback';

/** do, re, mi, sol, la: one shell for each */
export const NOTES = [392, 440, 493.88, 587.33, 659.26];
/** one list per line of the song; the eighth stops halfway */
export const TUNE = [
  [0, 2, 3, 2, 1],
  [1, 2, 4, 3, 2],
  [0, 2, 3, 4, 3],
  [2, 1, 2, 1, 0],
  [3, 4, 3, 2],
  [2, 3, 2, 1],
  [0, 2, 3, 2, 1],
  [1, 2, 4],
];
export const note = (i: number, gain = 1, delay = 0) => {
  sfx('storyNote', { pitch: NOTES[i], gain, delay });
  sfx('storyNote', { pitch: NOTES[i] / 2, gain: gain * 0.35, delay });
};
/** sings a whole line; returns how long that takes */
export function sing(line: number, gap = 0.44, gain = 0.8, delay = 0) {
  TUNE[line].forEach((n, i) => note(n, gain, delay + i * gap));
  return delay + TUNE[line].length * gap;
}
