/**
 * The way to 100%: what counts, and what it brings.
 *
 * In the game it is Dudley's moon. It is dark when you begin, every star,
 * trophy and wish makes it a little fuller, and at 100% it is a full moon.
 * Five times on the way (20, 40, 60, 80 and 100%) you become somebody new:
 * a rank with a sign of its own, something to wear that exists nowhere else,
 * a showpiece for his house and coins.
 *
 * Only things that anybody can get at any time count. The pass, the paintings
 * and other things that go away again never have to be there; but whatever you
 * have of them does count for the collection.
 *
 * supabase/setup.sql works out the same number for the leaderboard; the test
 * tests/moon.test.ts compares the two.
 */
import type { AccessoryId, SkinId } from './cosmetics';
import { STORY_LENGTH } from './story';
import type { EndlessGameId, LevelGameId } from './games';

export type PartId = LevelGameId | EndlessGameId | 'story' | 'friend' | 'house' | 'wishes' | 'things';
/** friendship and house: this level is enough */
export const FRIEND_GOAL = 20;
export const HOUSE_GOAL = 20;
/** so many different things to wear or to stick, whichever you like */
export const THINGS_GOAL = 75;

/**
 * How much everything weighs, in shares. The story comes out in parts and only
 * what is out counts: 100 shares for every 50 missions, so it grows to a quarter
 * of the moon while everything else keeps its own proportions.
 */
export const SHARE: Record<PartId, number> = {
  story: STORY_LENGTH * 2,
  dreamrooms: 300,
  colorsort: 300,
  fridgedreams: 300,
  dreamblocks: 75,
  dreamwars: 75,
  dudleyjump: 75,
  friend: 75,
  house: 75,
  wishes: 75,
  things: 150,
};
export const PART_IDS = Object.keys(SHARE) as PartId[];
export const SHARES = PART_IDS.reduce((n, id) => n + SHARE[id], 0);
/** the same in percent, together 100 */
export const WEIGHT = Object.fromEntries(PART_IDS.map((id) => [id, (SHARE[id] * 100) / SHARES])) as Record<PartId, number>;

export interface MoonStep {
  at: 20 | 40 | 60 | 80 | 100;
  /** what you are from now on */
  title: string;
  /** one line, said when you get there */
  line: string;
  prize: { kind: 'skin'; id: SkinId } | { kind: 'accessory'; id: AccessoryId };
  /** the showpiece for his house */
  decor: string;
  coins: number;
  /** the colours of the rank: light, main, deep, night */
  colors: [string, string, string, string];
}

export const MOON_STEPS: MoonStep[] = [
  { at: 20, title: 'Dream Walker', line: 'You found the way in. Here is a light for the road.', prize: { kind: 'accessory', id: 'moonLantern' }, decor: 'mnCradle', coins: 1000, colors: ['#ffe9c2', '#f0a35e', '#9a4a1c', '#3a1a2e'] },
  { at: 40, title: 'Dream Catcher', line: 'Not one good dream gets past you.', prize: { kind: 'skin', id: 'dreamCatcher' }, decor: 'mnCatcher', coins: 2000, colors: ['#e2fff4', '#4fd6b8', '#0f7a6c', '#0a2f3e'] },
  { at: 60, title: 'Dream Weaver', line: 'You no longer find dreams. You make them.', prize: { kind: 'accessory', id: 'auroraWings' }, decor: 'mnLoom', coins: 3000, colors: ['#e4f0ff', '#6aa8ff', '#2b4fc4', '#101a56'] },
  { at: 80, title: 'Dream Keeper', line: 'The night has given you its key.', prize: { kind: 'skin', id: 'dreamKeeper' }, decor: 'mnGate', coins: 5000, colors: ['#f4e2ff', '#b07bff', '#5a26b8', '#210c50'] },
  { at: 100, title: 'Dream Legend', line: 'Everything there is to dream, you have dreamt.', prize: { kind: 'skin', id: 'dreamLegend' }, decor: 'mnFullMoon', coins: 10000, colors: ['#fffbe0', '#ffd046', '#c26a06', '#4a1a52'] },
];
export const RANKS = ['New Dreamer', ...MOON_STEPS.map((s) => s.title)];
/** the colours of who has no rank yet */
export const NO_RANK: MoonStep['colors'] = ['#e9e4ff', '#9f93cf', '#5b4f92', '#231b4c'];
export const rankColors = (rank: number): MoonStep['colors'] => MOON_STEPS[rank - 1]?.colors ?? NO_RANK;

/** in the save: this step was reached (that never goes away, also when there is more to do later on), and its reward was opened */
export const reachedFlag = (at: number) => `moon:${at}`;
export const openedFlag = (at: number) => `moon:${at}:open`;
