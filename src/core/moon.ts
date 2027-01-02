/**
 * How full Dudley's moon is. Counted in hundredths of a percent (0 to 10000),
 * rounded down, and never 10000 before it is really everything.
 */
import { ACCESSORIES } from '../config/cosmetics';
import { PLUSHES, WISHES, cosyFor, houseLevel } from '../config/furniture';
import { ENDLESS_GAMES, LEVEL_GAMES, levelCount, type EndlessGameId, type LevelGameId } from '../config/games';
import { heartsFor } from '../config/home';
import { FRIEND_GOAL, HOUSE_GOAL, MOON_STEPS, PART_IDS, THINGS_GOAL, WEIGHT, openedFlag, reachedFlag, type MoonStep, type PartId } from '../config/moon';
import { ENDLESS_MAX_TROPHIES, GOLF_STARS, golfStars } from '../config/rewards';
import { collected } from '../config/collector';
import { ART_COUNT, WISH_LEVELS } from '../games/colorsort/special';
import { NOTE_LEVELS } from '../games/fridgedreams/noteList';
import { friendship } from './care';
import { tally } from './goals';
import { plushCount } from './plush';
import { gameTrophies, useGame, type SaveState } from './store';

/** wishes and paintings: the stars of Color Sort on top of three a level */
export const EXTRA_STARS = WISH_LEVELS.length + ART_COUNT;
export const FRIEND_HEARTS = Array.from({ length: FRIEND_GOAL - 1 }, (_, i) => heartsFor(i + 1)).reduce((a, b) => a + b, 0);
export const HOUSE_COSY = cosyFor(HOUSE_GOAL);

/** what the moon is made of */
export interface MoonFacts {
  stars: Record<LevelGameId, number>;
  trophies: Record<EndlessGameId, number>;
  hearts: number;
  cosy: number;
  /** wishes for his house that came true, and plushies of bosses */
  wishes: number;
  plushes: number;
  things: number;
}
export const OF: Record<PartId, number> = {
  // (all the courses it will have; the stars of Dream Rooms count here as well)
  pawgolf: GOLF_STARS,
  colorsort: levelCount('colorsort') * 3 + EXTRA_STARS,
  // (and a star for every note of his)
  fridgedreams: levelCount('fridgedreams') * 3 + NOTE_LEVELS.length,
  dreamblocks: ENDLESS_MAX_TROPHIES,
  dreamwars: ENDLESS_MAX_TROPHIES,
  dudleyjump: ENDLESS_MAX_TROPHIES,
  friend: FRIEND_HEARTS,
  house: HOUSE_COSY,
  wishes: WISHES.length + PLUSHES.length,
  things: THINGS_GOAL,
};

export interface MoonPart {
  id: PartId;
  /** never more than `of` */
  have: number;
  of: number;
  /** 0 to 1 */
  part: number;
  /** hundredths of a percent of the whole moon that are still to get here */
  left: number;
}
export interface Moon {
  /** hundredths of a percent */
  full: number;
  parts: MoonPart[];
}
const haveOf = (f: MoonFacts, id: PartId): number => {
  if (id === 'friend') return f.hearts;
  if (id === 'house') return f.cosy;
  if (id === 'wishes') return f.wishes + f.plushes;
  if (id === 'things') return f.things;
  return id in f.stars ? f.stars[id as LevelGameId] : f.trophies[id as EndlessGameId];
};
export function moonFrom(f: MoonFacts): Moon {
  const parts = PART_IDS.map((id): MoonPart => {
    const of = OF[id];
    const have = Math.max(0, Math.min(of, Math.floor(haveOf(f, id) || 0)));
    return { id, have, of, part: have / of, left: WEIGHT[id] * 100 * (1 - have / of) };
  });
  const sum = parts.reduce((n, p) => n + (WEIGHT[p.id] * p.have) / p.of, 0);
  // (the tiny bit makes up for what a computer loses when it adds fractions)
  return { full: parts.every((p) => p.have === p.of) ? 10000 : Math.min(9999, Math.floor(sum * 100 + 1e-6)), parts };
}

type Counted = Pick<SaveState, 'records' | 'flags' | 'blocks' | 'wars' | 'jump' | 'pace' | 'home' | 'ownedSkins' | 'ownedAccessories' | 'ownedStickers' | 'ownedStyle'>;
const KEYS = ['records', 'flags', 'blocks', 'wars', 'jump', 'pace', 'home', 'ownedSkins', 'ownedAccessories', 'ownedStickers', 'ownedStyle'] as const;

function countStars(s: Counted): MoonFacts['stars'] {
  const stars = Object.fromEntries(LEVEL_GAMES.map((g) => [g, tally(s, g).stars])) as MoonFacts['stars'];
  return { ...stars, pawgolf: golfStars(stars.pawgolf, tally(s, 'dreamrooms').stars) };
}
/* the levels take the longest to count and hardly ever change: remember them */
let counted: { records: SaveState['records']; flags: SaveState['flags']; stars: MoonFacts['stars'] } | null = null;
function starsOf(s: Counted): MoonFacts['stars'] {
  if (counted?.records !== s.records || counted.flags !== s.flags) counted = { records: s.records, flags: s.flags, stars: countStars(s) };
  return counted.stars;
}
export function factsOf(s: Counted): MoonFacts {
  return {
    stars: starsOf(s),
    trophies: Object.fromEntries(ENDLESS_GAMES.map((g) => [g, gameTrophies(s, g)])) as MoonFacts['trophies'],
    hearts: Math.floor(s.home.hearts),
    cosy: s.home.cosy,
    wishes: s.home.wishes.length,
    plushes: plushCount(s.home),
    things: collected(s),
  };
}

let last: { of: Counted; moon: Moon } | null = null;
/** The moon of this player. Works it out once for every change that matters. */
export function moonOf(s: Counted): Moon {
  if (last && KEYS.every((k) => last!.of[k] === s[k])) return last.moon;
  const moon = moonFrom(factsOf(s));
  // (the same number: the same object, so nothing on the screen has to be drawn again)
  if (last && last.moon.full === moon.full && last.moon.parts.every((p, i) => p.have === moon.parts[i].have)) last = { of: s, moon: last.moon };
  else last = { of: s, moon };
  return last.moon;
}
export const useMoon = (): Moon => useGame(moonOf);

/** "42.7%" on the leaderboard and in the menu, "42.73%" where every star has to show */
export const pct = (full: number, digits: 0 | 1 | 2 = 1) => {
  const k = 10 ** (2 - digits);
  return `${(Math.floor(full / k) / 10 ** digits).toFixed(full >= 10000 ? 0 : digits)}%`;
};

/* ---------------- ranks and rewards ---------------- */

/** 0 (nothing yet) to 5 */
export const rankAt = (full: number) => MOON_STEPS.filter((s) => full >= s.at * 100).length;
/** the rank of this player: once reached it stays */
export const rankOf = (s: Counted) => Math.max(rankAt(moonOf(s).full), MOON_STEPS.filter((x) => s.flags[reachedFlag(x.at)]).length);
export const useRank = () => useGame(rankOf);
/** the next step on the way, or null */
export const nextStep = (s: Counted): MoonStep | null => MOON_STEPS[rankOf(s)] ?? null;
/** rewards that wait to be opened, the first one first */
export const waitingSteps = (s: Counted): MoonStep[] => MOON_STEPS.filter((x, i) => i < rankOf(s) && !s.flags[openedFlag(x.at)]);

/** Writes down every step the moment it is reached. */
export function watchMoon(): () => void {
  const look = () => {
    const s = useGame.getState();
    if (!s.profile) return;
    const now = rankAt(moonOf(s).full);
    const fresh = MOON_STEPS.slice(0, now).filter((x) => !s.flags[reachedFlag(x.at)]);
    if (fresh.length) useGame.setState({ flags: { ...s.flags, ...Object.fromEntries(fresh.map((x) => [reachedFlag(x.at), true])) } });
  };
  look();
  let timer = 0;
  const stop = useGame.subscribe((s, prev) => {
    if (KEYS.every((k) => s[k] === prev[k])) return;
    clearTimeout(timer);
    timer = window.setTimeout(look, 400);
  });
  return () => {
    clearTimeout(timer);
    stop();
  };
}

/* ---------------- what one game brought ---------------- */

let mark = 0;
/** remember how full it is now (when a game starts) */
export const markMoon = () => {
  mark = moonOf(useGame.getState()).full;
};
export const moonMark = () => mark;

/* ---------------- how it reads ---------------- */

/** "Level 14 of 20" says more than hearts and cosy points */
export function partText(p: MoonPart): string {
  if (p.id === 'friend') return `Friendship level ${Math.min(FRIEND_GOAL, friendship(p.have).level)} of ${FRIEND_GOAL}`;
  if (p.id === 'house') return `House level ${Math.min(HOUSE_GOAL, houseLevel(p.have).level)} of ${HOUSE_GOAL}`;
  const n = `${p.have.toLocaleString('en-US')} of ${p.of.toLocaleString('en-US')}`;
  if (p.id === 'wishes') return `${n} wishes and plushies`;
  if (p.id === 'things') return `${n} different things`;
  if (p.id === 'pawgolf') return `${n} stars${p.left ? ', more courses soon' : ''}`;
  return p.id === 'dreamblocks' || p.id === 'dreamwars' || p.id === 'dudleyjump' ? `${n} trophies` : `${n} stars`;
}
/** what the smallest step in this part is worth: "1 star = 0.05%" */
export function partWorth(id: PartId): string {
  const [n, what] = id === 'friend' ? [100, 'hearts'] : id === 'house' ? [100, 'cosy points'] : id === 'wishes' ? [1, 'wish or plushie'] : id === 'things' ? [1, 'new thing'] : id === 'dreamblocks' || id === 'dreamwars' || id === 'dudleyjump' ? [100, 'trophies'] : [1, 'star'];
  const worth = (WEIGHT[id] * Number(n)) / OF[id];
  return `${n} ${what} = ${worth.toFixed(worth < 0.1 ? 3 : 2)}%`;
}
/** every accessory that belongs to the moon */
export const MOON_WEAR = ACCESSORIES.filter((a) => a.from === 'moon').map((a) => a.id);
