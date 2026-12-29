/**
 * Everything there is to get in the levels, and what somebody still misses:
 * for the level map, and for who wants it all. Every level has three stars
 * (finish it, and its two challenges). Some levels hold one more: a wish of
 * Dudley or a painting for his gallery (Color Sort), a note of his (Fridge Dreams).
 */
import { levelCount, levelId, type LevelGameId } from '../config/games';
import { CHALLENGES } from '../config/rewards';
import { WISH_LEVELS, artFlag, artOf, starFlag } from '../games/colorsort/special';
import { NOTE_ROWS } from '../games/fridgedreams/noteList';
import { noteFlag } from '../games/fridgedreams/notePrizes';
import type { SaveState } from './store';

export type GoalKind = 'done' | 'first' | 'second' | 'wish' | 'art' | 'note';
export interface Goal {
  kind: GoalKind;
  /** in two or three words */
  short: string;
  got: boolean;
}
type Progress = Pick<SaveState, 'records' | 'flags'>;

/** All the stars of one level, the ones you have and the ones you do not. */
export function goalsOf(s: Progress, game: LevelGameId, level: number): Goal[] {
  const rec = s.records[levelId(game, level)];
  const [a, b] = CHALLENGES[game];
  const list: Goal[] = [
    { kind: 'done', short: 'Finish it', got: !!rec?.completed },
    { kind: 'first', short: a.short, got: !!rec?.challenges[0] },
    { kind: 'second', short: b.short, got: !!rec?.challenges[1] },
  ];
  if (game === 'fridgedreams' && NOTE_ROWS.has(level)) list.push({ kind: 'note', short: "Dudley's note", got: !!s.flags[noteFlag(level)] });
  if (game !== 'colorsort') return list;
  const art = artOf(level);
  if (art >= 0) list.push({ kind: 'art', short: 'The painting', got: !!s.flags[artFlag(art)] });
  else if (WISH_LEVELS.includes(level)) list.push({ kind: 'wish', short: "Dudley's wish", got: !!s.flags[starFlag(level)] });
  return list;
}

/** full: everything · part: finished, but there is more to get · open: not finished yet */
export type LevelState = 'full' | 'part' | 'open';
export const stateOf = (goals: Goal[]): LevelState => (!goals[0].got ? 'open' : goals.every((g) => g.got) ? 'full' : 'part');

export interface Tally {
  stars: number;
  of: number;
  levels: LevelState[];
  /** finished levels that still hold something */
  missing: number[];
}
/** The stars of a stretch of levels (without a stretch: of the whole game). */
export function tally(s: Progress, game: LevelGameId, from = 0, to = levelCount(game)): Tally {
  const out: Tally = { stars: 0, of: 0, levels: [], missing: [] };
  for (let i = from; i < to; i++) {
    const goals = goalsOf(s, game, i);
    const state = stateOf(goals);
    out.of += goals.length;
    out.stars += goals.filter((g) => g.got).length;
    out.levels.push(state);
    if (state === 'part') out.missing.push(i);
  }
  return out;
}
/** never 100 before it is really everything */
export const percent = (t: Pick<Tally, 'stars' | 'of'>) => (t.stars >= t.of ? 100 : Math.min(99, Math.floor((t.stars / t.of) * 100)));
