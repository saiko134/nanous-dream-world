/**
 * The rules of looking after Dudley. Pure functions: what the save looks
 * like, how time passes, and what every bit of care does. The store calls
 * them, the house (src/home) shows them.
 *
 * Kind on purpose: nothing ever gets lost, he is never ill, and somebody who
 * stays away for a week finds a hungry cat, not a sad one.
 */
import {
  CARE_TASKS,
  CRAVINGS,
  CRAVING_COINS,
  DAY_GIFT,
  DREAMING,
  DREAMS_A_DAY,
  DREAM_COINS,
  DROPS,
  FIRST_DECOR,
  FOOD_MAP,
  HAPPY,
  LOW,
  LOWEST,
  NAP_PER_MIN,
  NEEDS,
  PLAY_GOAL,
  RUN_WORTH,
  STAMPS,
  STAMP_COINS,
  STAMP_PRIZES,
  friendReward,
  heartsFor,
  type CareTask,
  type FoodId,
  type FriendReward,
  type Need,
} from '../config/home';
import { BOSSES, type BossKind } from '../config/bosses';
import { cleanPost, freshPost, type PostState } from './visits';
import type { AccessoryId } from '../config/cosmetics';
import { isLevelGame, type EndlessGameId, type GameId, type LevelGameId } from '../config/games';
import { HOUSE_MAP } from '../config/furniture';
import { FIRST_PAPERS, cleanHouse, cosyOf, fromSlots, type Stuff } from './layout';

const HOUR = 3600_000;

export interface HomeState extends Stuff {
  needs: Record<Need, number>;
  /** the moment the needs above were worked out */
  at: number;
  /** when he fell asleep, or null */
  asleep: number | null;
  /** a nap is over and left something behind */
  dream: boolean;
  pantry: Partial<Record<FoodId, number>>;
  /** every heart ever earned */
  hearts: number;
  /** the friendship level whose presents have been given */
  level: number;
  /** the calendar day of everything below */
  day: string;
  done: CareTask[];
  /** today's present has been opened */
  gift: boolean;
  /** today's craving has been served */
  craved: boolean;
  /** catches today */
  plays: number;
  /** dreams collected today */
  dreams: number;
  /** hearts from stroking today */
  petted: number;
  stamps: number;
  /** full cards so far */
  cards: number;
  /** how often a boss was beaten without leaving his plush behind */
  tries: Partial<Record<BossKind, number>>;
  /** the guest book: what you have opened, and thank-yous for presents you left elsewhere */
  post: PostState;
}

export const dayOf = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const newDay = (now: number) => ({ day: dayOf(now), done: [] as CareTask[], gift: false, craved: false, plays: 0, dreams: 0, petted: 0 });

export const freshHome = (now = Date.now()): HomeState => ({
  // a little of everything to do on the first visit
  needs: { food: 46, fun: 58, clean: 52, sleep: 72 },
  at: now,
  asleep: null,
  dream: false,
  pantry: { fish: 1, cookie: 1, milk: 1 },
  hearts: 0,
  level: 1,
  owned: [...FIRST_DECOR],
  extra: {},
  stuff: fromSlots(),
  placed: { ...FIRST_PAPERS },
  cosy: cosyOf({ stuff: fromSlots(), placed: FIRST_PAPERS }),
  house: 1,
  wishes: [],
  stamps: 0,
  cards: 0,
  tries: {},
  post: freshPost(),
  ...newDay(now),
});

const num = (v: unknown, or: number, max = Number.MAX_SAFE_INTEGER) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : or);

/** Whatever is in the save becomes a house that works. */
export function cleanHome(raw: unknown, now = Date.now()): HomeState {
  const f = freshHome(now);
  if (!raw || typeof raw !== 'object') return f;
  const h = raw as Partial<HomeState>;
  const owned = Array.from(new Set([...FIRST_DECOR, ...(Array.isArray(h.owned) ? h.owned : [])])).filter((id) => typeof id === 'string' && Object.keys(HOUSE_MAP).includes(id));
  const pantry: HomeState['pantry'] = {};
  for (const [k, v] of Object.entries(h.pantry ?? {})) if (k in FOOD_MAP && k !== 'kibble') pantry[k as FoodId] = Math.floor(num(v, 0, 99));
  return {
    needs: Object.fromEntries(NEEDS.map((n) => [n, Math.max(LOWEST, num(h.needs?.[n], f.needs[n], 100))])) as Record<Need, number>,
    // a clock that was set back must not freeze him in time
    at: Math.min(now, num(h.at, now)),
    asleep: typeof h.asleep === 'number' ? Math.min(now, h.asleep) : null,
    dream: !!h.dream,
    pantry,
    hearts: Math.floor(num(h.hearts, 0)),
    level: Math.max(1, Math.floor(num(h.level, 1, 999))),
    ...cleanHouse(h, owned),
    day: typeof h.day === 'string' ? h.day : f.day,
    done: CARE_TASKS.map((t) => t.id).filter((id) => Array.isArray(h.done) && h.done.includes(id)),
    gift: !!h.gift,
    craved: !!h.craved,
    plays: Math.floor(num(h.plays, 0)),
    dreams: Math.floor(num(h.dreams, 0)),
    petted: num(h.petted, 0),
    stamps: Math.floor(num(h.stamps, 0, STAMPS)),
    cards: Math.floor(num(h.cards, 0)),
    tries: Object.fromEntries(BOSSES.map((b) => [b, Math.floor(num(h.tries?.[b], 0, 99))]).filter(([, n]) => n)),
    post: cleanPost(h.post),
  };
}

const clampNeed = (v: number) => Math.min(100, Math.max(LOWEST, v));

/** Lets time pass until `now`: needs go down, a nap fills him up and ends by itself. */
export function passTime(h: HomeState, now = Date.now()): HomeState {
  const day = dayOf(now);
  const base = day === h.day ? h : { ...h, ...newDay(now) };
  const ms = now - h.at;
  if (ms <= 0) return ms < -HOUR ? { ...base, at: now } : base;
  const hours = Math.min(ms / HOUR, 24 * 7);
  let nap = 0;
  let { asleep, dream } = base;
  const needs = { ...base.needs };
  if (asleep !== null) {
    const toFull = (100 - needs.sleep) / NAP_PER_MIN / 60;
    nap = Math.min(hours, toFull);
    needs.sleep = Math.min(100, needs.sleep + nap * 60 * NAP_PER_MIN);
    if (hours >= toFull) {
      asleep = null;
      dream = true;
    }
  }
  const awake = hours - nap;
  for (const n of NEEDS) {
    if (n === 'sleep') needs.sleep = clampNeed(needs.sleep - DROPS.sleep * awake);
    else needs[n] = clampNeed(needs[n] - DROPS[n] * (awake + nap * DREAMING));
  }
  return { ...base, needs, at: now, asleep, dream };
}

/** minutes until he wakes up by himself */
export const napLeft = (h: HomeState, now = Date.now()) => (h.asleep === null ? 0 : Math.max(0, (100 - h.needs.sleep) / NAP_PER_MIN - (now - h.at) / 60_000));

export const mood = (h: HomeState) => NEEDS.reduce((s, n) => s + h.needs[n], 0) / NEEDS.length;
export const isHappy = (h: HomeState) => NEEDS.every((n) => h.needs[n] >= HAPPY);
/** what he would like to have done, the most urgent first (asleep he wants nothing) */
export const lowNeeds = (h: HomeState): Need[] => (h.asleep !== null ? [] : NEEDS.filter((n) => h.needs[n] < LOW).sort((a, b) => h.needs[a] - h.needs[b]));
export function moodWord(h: HomeState): string {
  if (h.asleep !== null) return 'Dreaming';
  if (isHappy(h)) return mood(h) >= 85 ? 'Over the moon' : 'Happy';
  const m = mood(h);
  return m >= 50 ? 'Doing fine' : 'Needs you';
}

/* ---------------- friendship ---------------- */

export function friendship(hearts: number): { level: number; into: number; need: number } {
  let level = 1;
  let into = hearts;
  while (into >= heartsFor(level)) into -= heartsFor(level++);
  return { level, into, need: heartsFor(level) };
}

/** the next present that is waiting: one level at a time */
export const waitingLevel = (h: HomeState) => (friendship(h.hearts).level > h.level ? h.level + 1 : 0);

/** Things a present puts in the house. Coins and things to wear are for the caller. */
export function receive(h: HomeState, r: FriendReward): HomeState {
  if (r.kind === 'decor') return h.owned.includes(r.id) ? h : { ...h, owned: [...h.owned, r.id] };
  if (r.kind === 'food') return stock(h, r.id, r.n);
  return h;
}

/** what a list of presents adds outside the house */
export const coinsIn = (list: FriendReward[]) => list.reduce((n, r) => n + (r.kind === 'coins' ? r.amount : 0), 0);
export const wearIn = (list: FriendReward[]) => list.flatMap((r) => (r.kind === 'wear' ? [r.id] : []));

export function openLevel(h: HomeState): { home: HomeState; level: number; prizes: FriendReward[]; coins: number; wear: AccessoryId[] } | null {
  const level = waitingLevel(h);
  if (!level) return null;
  const prizes = friendReward(level);
  return { home: prizes.reduce(receive, { ...h, level }), level, prizes, coins: coinsIn(prizes), wear: wearIn(prizes) };
}

/* ---------------- care ---------------- */

const stock = (h: HomeState, id: FoodId, n = 1): HomeState => (id === 'kibble' ? h : { ...h, pantry: { ...h.pantry, [id]: Math.min(99, (h.pantry[id] ?? 0) + n) } });
export const inPantry = (h: HomeState, id: FoodId) => (id === 'kibble' ? Infinity : (h.pantry[id] ?? 0));

/** Fills a need. Hearts are for what it really did him good, so there is nothing to win by overfeeding. */
function fill(h: HomeState, n: Need, by: number): HomeState {
  const v = Math.min(100, h.needs[n] + by);
  const gain = v - h.needs[n];
  return { ...h, needs: { ...h.needs, [n]: v }, hearts: h.hearts + Math.round(gain / 4) };
}
const tick = (h: HomeState, t: CareTask): HomeState => (h.done.includes(t) ? h : { ...h, done: [...h.done, t], hearts: h.hearts + 5 });

/** the same for everybody on a day, and never two days in a row */
export function craving(day: string): FoodId {
  const [y, m, d] = day.split('-').map(Number);
  // steps of three: all of them get their turn before one comes back
  return CRAVINGS[(Math.round(Date.UTC(y, m - 1, d) / 86400_000) * 3) % CRAVINGS.length];
}

export const isFull = (h: HomeState) => h.needs.food > 96;
/** the food he is dreaming of today, when it still has to be won in this game */
export const cravedFrom = (h: HomeState, game: GameId, now = Date.now()): FoodId | null => {
  if (h.craved && h.day === dayOf(now)) return null;
  const id = craving(dayOf(now));
  return FOOD_MAP[id].from === game && !(h.pantry[id] ?? 0) ? id : null;
};

/** The last bite is gone. */
export function eat(h: HomeState, id: FoodId): { home: HomeState; coins: number; craved: boolean } {
  const f = FOOD_MAP[id];
  let home = fill(fill(h, 'food', f.food), 'fun', f.fun);
  if (id !== 'kibble') home = { ...home, pantry: { ...home.pantry, [id]: Math.max(0, (home.pantry[id] ?? 0) - 1) } };
  home = tick(home, 'feed');
  const craved = !h.craved && id === craving(h.day);
  if (craved) home = { ...home, craved: true, hearts: home.hearts + 12 };
  return { home, coins: craved ? CRAVING_COINS : 0, craved };
}

/** One catch (or a near miss). It makes him a little tired and dusty too. */
export function playRound(h: HomeState, caught: boolean): HomeState {
  const plays = h.plays + (caught ? 1 : 0);
  let home = fill({ ...h, plays }, 'fun', caught ? 5 : 1.5);
  if (caught) home = { ...home, needs: { ...home.needs, sleep: clampNeed(home.needs.sleep - 0.8), clean: clampNeed(home.needs.clean - 0.8) } };
  return plays >= PLAY_GOAL ? tick(home, 'play') : home;
}

export const wash = (h: HomeState): HomeState => tick(fill(h, 'clean', 100), 'wash');

/** Stroking is always nice; the hearts for it are limited, so it stays a cuddle and not a job. */
export function pet(h: HomeState): HomeState {
  if (h.petted >= 20) return fill(h, 'fun', 0.5);
  return { ...fill(h, 'fun', 1.5), petted: h.petted + 1, hearts: h.hearts + 1 };
}

export const toBed = (h: HomeState, now = Date.now()): HomeState => (h.asleep !== null ? h : { ...tick(h, 'nap'), asleep: now, dream: false });
/** Waking him early is allowed: then there is simply no dream yet. */
export function wake(h: HomeState, now = Date.now()): HomeState {
  if (h.asleep === null) return h;
  const long = now - h.asleep >= 5 * 60_000;
  return { ...h, asleep: null, dream: long || h.dream };
}
export function collectDream(h: HomeState): { home: HomeState; coins: number } {
  if (!h.dream) return { home: h, coins: 0 };
  const more = h.dreams < DREAMS_A_DAY;
  return { home: { ...h, dream: false, dreams: h.dreams + 1, hearts: h.hearts + (more ? 3 : 0) }, coins: more ? DREAM_COINS : 0 };
}

/* ---------------- every day ---------------- */

export const giftReady = (h: HomeState) => !h.gift && h.done.length === CARE_TASKS.length;
export interface DayGift {
  coins: number;
  food: FoodId;
  /** the card is full: something you cannot buy (or coins, once you have it all) */
  prize: { kind: 'decor'; id: string } | { kind: 'coins'; amount: number } | null;
}
export function openGift(h: HomeState): { home: HomeState; gift: DayGift } | null {
  if (!giftReady(h)) return null;
  let home = stock({ ...h, gift: true, stamps: h.stamps + 1 }, DAY_GIFT.food);
  let prize: DayGift['prize'] = null;
  let coins = DAY_GIFT.coins;
  if (home.stamps >= STAMPS) {
    const id = STAMP_PRIZES.find((x) => !home.owned.includes(x));
    prize = id ? { kind: 'decor', id } : { kind: 'coins', amount: STAMP_COINS };
    home = { ...home, stamps: 0, cards: home.cards + 1, owned: id ? [...home.owned, id] : home.owned };
    if (!id) coins += STAMP_COINS;
  }
  return { home, gift: { coins, food: DAY_GIFT.food, prize } };
}

/* ---------------- the games bring things home ---------------- */

/** What a finished level or run puts in the pantry. */
export function goodies(game: LevelGameId | EndlessGameId, o: { firstClear?: boolean; stars?: number; index?: number; points?: number; newBest?: boolean }): FoodId[] {
  if (!isLevelGame(game)) {
    if ((o.points ?? 0) < RUN_WORTH[game]) return [];
    const by: Record<EndlessGameId, [FoodId, FoodId]> = { dreamblocks: ['sushi', 'sushi'], dreamwars: ['cookie', 'cheese'], dudleyjump: ['jelly', 'jelly'] };
    const [some, more] = by[game];
    return o.newBest || (o.points ?? 0) >= RUN_WORTH[game] * 6 ? [some, more] : [some];
  }
  const by: Record<LevelGameId, [FoodId, FoodId]> = { fridgedreams: ['fish', 'milk'], pawgolf: ['chicken', 'chicken'], colorsort: ['popsicle', 'popsicle'] };
  const [a, b] = by[game];
  const first = (o.index ?? 0) % 2 ? b : a;
  // a level you had not finished before, or a perfect one, is worth two
  // (a course of Dudley Golf is played in no time: a perfect one again is worth one)
  return o.firstClear || ((o.stars ?? 0) >= 2 && game !== 'pawgolf') ? [first, first === a ? b : a] : [first];
}

/** Playing together is fun, and makes hungry. */
export function afterGame(h: HomeState, foods: FoodId[]): HomeState {
  let home = foods.reduce((x, f) => stock(x, f), h);
  if (!foods.length) return home;
  // while he naps you play on your own
  if (home.asleep === null) {
    home = fill(home, 'fun', 12);
    home = { ...home, needs: { ...home.needs, food: clampNeed(home.needs.food - 3) } };
  }
  return tick({ ...home, hearts: home.hearts + 3 }, 'game');
}
