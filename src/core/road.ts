/**
 * The rules of the Dream Road, the picture album and the chests of the week.
 * Pure functions: a state goes in, a new state comes out. The store calls
 * them, the screens show what happened.
 *
 * Kind on purpose: a chest you have reached stays yours, also when the week or
 * the season is over, and with enough doubles you always get the picture you
 * are missing. Luck only decides the order.
 */
import { ALBUM, PICTURES, PICTURE_MAP, SET_MAP, type AlbumSet } from '../config/album';
import { ENERGY, FULL_ENERGY, dayKey, missionsFor, type Metric, type PassState } from '../config/battlepass';
import type { AccessoryId } from '../config/cosmetics';
import type { FoodId } from '../config/home';
import { BIG_AFTER, BIG_EVERY, BIG_ITEMS, CHESTS, CHEST_SNACKS, DOUBLE_COINS, ODDS, SWAP, WEEK_CHESTS, WEEK_GOALS, chestCost, isBig, type ChestKind, type RoadItem } from '../config/road';
import type { StickerId } from '../config/stickers';

export interface RoadState {
  /** every step ever */
  steps: number;
  /** chests of the road that have been opened */
  opened: number;
  /** this week's steps, and how many of its three chests have been reached */
  week: { key: string; steps: number; won: number };
  /** chests of a week that wait to be opened: they never expire */
  gifts: ChestKind[];
  /** pictures in the album */
  pics: string[];
  doubles: number;
  /** the page you follow (its pictures come more often); null = the first one that is not full */
  focus: string | null;
  /** full pages whose prize has been collected */
  prizes: string[];
  day: { date: string; counts: Partial<Record<Metric, number>>; done: string[] };
  /** missions finished but not shown yet */
  news: string[];
}

/** What one finished level or run did for the road. */
export interface RoadGain {
  steps: number;
  before: number;
  after: number;
  /** road chests reached by it */
  chests: number;
  /** chests of the week reached by it */
  gifts: number;
}

export type Loot =
  | RoadItem
  | { kind: 'coins'; amount: number }
  | { kind: 'food'; id: FoodId }
  | { kind: 'wild' }
  /** isNew false: a double · coins: the album is full and it was paid out */
  | { kind: 'picture'; id: string; isNew: boolean; coins?: number };

/* ---------------- how far along ---------------- */

const FLAT = 8; // from this chest on every one costs the same
const FIRST = Array.from({ length: FLAT }, (_, i) => i + 1).reduce<number[]>((a, n) => [...a, (a[a.length - 1] ?? 0) + chestCost(n)], []);
/** steps from the very start to chest n */
export const chestTotal = (n: number) => (n <= 0 ? 0 : n <= FLAT ? FIRST[n - 1] : FIRST[FLAT - 1] + (n - FLAT) * chestCost(FLAT));
/** the last chest that has been reached with this many steps */
export function chestAt(steps: number): number {
  if (steps >= FIRST[FLAT - 1]) return FLAT + Math.floor((steps - FIRST[FLAT - 1]) / chestCost(FLAT));
  let n = 0;
  while (steps >= FIRST[n]) n++;
  return n;
}
/** where you stand between two chests */
export function roadProgress(steps: number) {
  const at = chestAt(steps);
  const have = steps - chestTotal(at);
  const need = chestCost(at + 1);
  return { at, next: at + 1, have, need, part: have / need };
}
/** the item in the big chest with this number; null once you have had them all */
export const bigItem = (n: number): RoadItem | null => BIG_ITEMS[n / BIG_EVERY - 1] ?? null;

/** the Monday this moment belongs to */
export function weekKey(d = new Date()): string {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  return dayKey(m);
}
/** the moment the next week starts */
export function nextWeek(now = Date.now()): number {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7) + 7).getTime();
}
/** this week's steps and chests: a new week starts empty */
export const weekOf = (r: RoadState, key = weekKey()) => (r.week.key === key ? r.week : { key, steps: 0, won: 0 });

export const waitingChests = (r: RoadState) => Math.max(0, chestAt(r.steps) - r.opened);
/** everything there is to open */
export const chestsToOpen = (r: RoadState) => waitingChests(r) + r.gifts.length;
/** full pages whose prize still waits */
export const waitingPrizes = (r: RoadState): AlbumSet[] => ALBUM.filter((s) => !r.prizes.includes(s.id) && isFull(r, s));
export const isFull = (r: RoadState, s: AlbumSet) => s.pictures.every((p) => r.pics.includes(p.id));
export const countIn = (r: RoadState, s: AlbumSet) => s.pictures.filter((p) => r.pics.includes(p.id)).length;
/** the page whose pictures come more often */
export function followed(r: RoadState): AlbumSet | null {
  const mine = r.focus ? SET_MAP[r.focus] : null;
  if (mine && !isFull(r, mine)) return mine;
  // otherwise the one that is nearly there
  return ALBUM.filter((s) => !isFull(r, s)).sort((a, b) => countIn(r, b) - countIn(r, a))[0] ?? null;
}
/** everything that asks for attention on the road */
export const roadCalls = (r: RoadState) => chestsToOpen(r) + waitingPrizes(r).length;

/* ---------------- playing ---------------- */

/** Steps forward, on the road and in the week. */
export function walk(r: RoadState, steps: number, key = weekKey()): RoadState {
  if (steps <= 0) return r.week.key === key ? r : { ...r, week: weekOf(r, key) };
  const week = weekOf(r, key);
  const total = week.steps + steps;
  const won = WEEK_GOALS.filter((g) => total >= g).length;
  return { ...r, steps: r.steps + steps, week: { key, steps: total, won }, gifts: [...r.gifts, ...WEEK_CHESTS.slice(week.won, won)] };
}

/** Counts something towards today's missions: a finished one takes you further at once. */
export function countOnRoad(r: RoadState, delta: Partial<Record<Metric, number>>, now = new Date()): RoadState {
  const date = dayKey(now);
  const day = r.day.date === date ? r.day : { date, counts: {}, done: [] };
  const counts = { ...day.counts };
  for (const k of Object.keys(delta) as Metric[]) counts[k] = (counts[k] ?? 0) + (delta[k] ?? 0);
  const ready = missionsFor(date).filter((m) => !day.done.includes(m.id) && (counts[m.metric] ?? 0) >= m.goal);
  const next: RoadState = { ...r, day: { date, counts, done: [...day.done, ...ready.map((m) => m.id)] }, news: ready.length ? [...r.news, ...ready.map((m) => m.label)] : r.news };
  return ready.length ? walk(next, ready.length * ENERGY.mission, weekKey(now)) : next;
}

/** A finished level or run. */
export function feedRoad(r: RoadState, steps: number, delta: Partial<Record<Metric, number>>, now = new Date()): { road: RoadState; gain: RoadGain } {
  const next = countOnRoad(walk(r, steps, weekKey(now)), delta, now);
  return { road: next, gain: { steps, before: r.steps, after: next.steps, chests: chestAt(next.steps) - chestAt(r.steps), gifts: next.gifts.length - r.gifts.length } };
}

/* ---------------- opening ---------------- */

/** One picture out of a chest: usually from the page you follow, sometimes a double. */
export function drawPicture(r: RoadState, rnd: () => number): { road: RoadState; loot: Loot } {
  const missing = PICTURES.filter((p) => !r.pics.includes(p.id));
  const pick = <T>(list: T[]) => list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
  if (!missing.length) return { road: r, loot: { kind: 'picture', id: pick(PICTURES).id, isNew: false, coins: DOUBLE_COINS } };
  const luck = rnd();
  const page = followed(r);
  const from = luck < ODDS.followed && page ? page.pictures.filter((p) => !r.pics.includes(p.id)) : luck < ODDS.followed + ODDS.fresh ? missing : PICTURES;
  const p = pick(from);
  if (r.pics.includes(p.id)) return { road: { ...r, doubles: r.doubles + 1 }, loot: { kind: 'picture', id: p.id, isNew: false } };
  return { road: { ...r, pics: [...r.pics, p.id] }, loot: { kind: 'picture', id: p.id, isNew: true } };
}

export interface Owned {
  accessories: readonly AccessoryId[];
  stickers: readonly StickerId[];
}
/** The item in the big chest with this number, or the next one you do not have; null = you have them all. */
export function itemFor(number: number, owned: Owned): RoadItem | null {
  const has = (x: RoadItem) => (x.kind === 'accessory' ? owned.accessories.includes(x.id) : owned.stickers.includes(x.id));
  const own = bigItem(number);
  return own && !has(own) ? own : (BIG_ITEMS.find((x) => !has(x)) ?? null);
}
/** What opening it does: the chest of the road (the oldest one first) or one of the week. */
export function openChest(r: RoadState, which: 'road' | 'week', owned: Owned, rnd: () => number): { road: RoadState; chest: ChestKind; number: number; loot: Loot[] } | null {
  if (which === 'road' ? !waitingChests(r) : !r.gifts.length) return null;
  const number = which === 'road' ? r.opened + 1 : 0;
  const chest: ChestKind = which === 'road' ? (isBig(number) ? 'big' : 'small') : r.gifts[0];
  let road: RoadState = which === 'road' ? { ...r, opened: number } : { ...r, gifts: r.gifts.slice(1) };
  const fill = CHESTS[chest];
  const loot: Loot[] = [];
  let coins = fill.coins;
  let wild = fill.wild;
  if (chest === 'big') {
    const item = itemFor(number, owned);
    if (item) loot.push(item);
    else {
      coins = BIG_AFTER.coins;
      wild += BIG_AFTER.wild;
    }
  }
  for (let i = 0; i < fill.pictures; i++) {
    const d = drawPicture(road, rnd);
    road = d.road;
    loot.push(d.loot);
  }
  const everything = road.pics.length >= PICTURES.length;
  if (wild && !everything) {
    road = { ...road, doubles: road.doubles + wild * SWAP };
    for (let i = 0; i < wild; i++) loot.push({ kind: 'wild' });
  } else coins += wild * SWAP * DOUBLE_COINS;
  for (let i = 0; i < fill.snacks; i++) loot.push({ kind: 'food', id: CHEST_SNACKS[Math.min(CHEST_SNACKS.length - 1, Math.floor(rnd() * CHEST_SNACKS.length))] });
  loot.push({ kind: 'coins', amount: coins });
  return { road, chest, number, loot };
}
/** all coins in it, doubles that were paid out included */
export const lootCoins = (loot: Loot[]) => loot.reduce((n, l) => n + (l.kind === 'coins' ? l.amount : l.kind === 'picture' ? (l.coins ?? 0) : 0), 0);

/* ---------------- the album ---------------- */

export const swaps = (r: RoadState) => (r.pics.length >= PICTURES.length ? 0 : Math.floor(r.doubles / SWAP));
/** Hands in doubles for a picture you choose yourself. */
export function swapFor(r: RoadState, id: string): RoadState | null {
  if (!Object.hasOwn(PICTURE_MAP, id) || r.pics.includes(id) || swaps(r) < 1) return null;
  return { ...r, doubles: r.doubles - SWAP, pics: [...r.pics, id] };
}
/** Collects the prize of a full page; null when there is nothing to collect. */
export function takePrize(r: RoadState, set: string): { road: RoadState; set: AlbumSet } | null {
  const s = Object.hasOwn(SET_MAP, set) ? SET_MAP[set] : null;
  if (!s || r.prizes.includes(s.id) || !isFull(r, s)) return null;
  return { road: { ...r, prizes: [...r.prizes, s.id], focus: r.focus === s.id ? null : r.focus }, set: s };
}

/* ---------------- the save ---------------- */

export const freshRoad = (): RoadState => ({ steps: 0, opened: 0, week: { key: '', steps: 0, won: 0 }, gifts: [], pics: [], doubles: 0, focus: null, prizes: [], day: { date: '', counts: {}, done: [] }, news: [] });

/**
 * A save from before the road: the energy that had nowhere to go after the
 * last tier of the pass counts at once, and whoever has played before finds a
 * first chest waiting.
 */
export function startRoad(pass: PassState, played: boolean): RoadState {
  const spare = Math.max(0, pass.energy - FULL_ENERGY);
  return { ...freshRoad(), steps: played ? Math.max(chestTotal(1), spare) : 0, day: { ...pass.day, counts: { ...pass.day.counts }, done: [...pass.day.done] } };
}

const whole = (v: unknown, max = Number.MAX_SAFE_INTEGER) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0);
const words = (v: unknown) => (Array.isArray(v) ? Array.from(new Set(v.filter((x): x is string => typeof x === 'string'))) : []);

/** Whatever is in the save becomes a road that works. */
export function cleanRoad(raw: unknown): RoadState {
  const f = freshRoad();
  if (!raw || typeof raw !== 'object') return f;
  const r = raw as Partial<RoadState>;
  const steps = whole(r.steps);
  const w = (r.week && typeof r.week === 'object' ? r.week : f.week) as RoadState['week'];
  const d = (r.day && typeof r.day === 'object' ? r.day : f.day) as RoadState['day'];
  const pics = words(r.pics).filter((id) => Object.hasOwn(PICTURE_MAP, id));
  return {
    steps,
    opened: Math.min(whole(r.opened), chestAt(steps)),
    week: { key: typeof w.key === 'string' ? w.key : '', steps: whole(w.steps), won: whole(w.won, WEEK_GOALS.length) },
    gifts: (Array.isArray(r.gifts) ? r.gifts : []).filter((g): g is ChestKind => WEEK_CHESTS.includes(g as ChestKind)),
    pics,
    doubles: whole(r.doubles, 9999),
    focus: typeof r.focus === 'string' && Object.hasOwn(SET_MAP, r.focus) ? r.focus : null,
    prizes: words(r.prizes).filter((id) => Object.hasOwn(SET_MAP, id) && SET_MAP[id].pictures.every((p) => pics.includes(p.id))),
    day: { date: typeof d.date === 'string' ? d.date : '', counts: d.counts && typeof d.counts === 'object' ? { ...d.counts } : {}, done: words(d.done) },
    news: words(r.news),
  };
}
