/**
 * The rules of the Dream Road, the picture album and the chests of the week.
 * Pure functions: a state goes in, a new state comes out. The store calls
 * them, the screens show what happened.
 *
 * Kind on purpose: a chest you have reached stays yours, also when the week or
 * the season is over, and with enough doubles you always get the picture you
 * are missing. The golden one of a page is special: it only comes from big chests
 * and chests of the week, so an outfit is something to work towards.
 */
import { ALBUM, PICTURE_MAP, SET_MAP, liveVolume, panelsOf, piecesOf, setOf, wallVolume, type AlbumSet, type Picture, type Volume } from '../config/album';
import { ENERGY, dayKey, missionsFor, type Metric, type PassState } from '../config/battlepass';
import type { AccessoryId, SkinId, Worn } from '../config/cosmetics';
import { FURNITURE } from '../config/furniture';
import { BIG_AFTER, BIG_EVERY, BIG_ITEMS, CHESTS, DOUBLE_COINS, GOLD_SWAP, JACKPOT, LUCKY_COINS, LUCKY_ITEMS, ODDS, ROUND, ROUND_1_DECOR, SWAP, WEEK_CHESTS, WEEK_GOALS, chestCost, isBig, type ChestKind, type RoadItem } from '../config/road';
import type { StickerId } from '../config/stickers';

export interface RoadState {
  /** the round it belongs to: an older one starts again (ROUND in config/road) */
  round: number;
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
  | { kind: 'coins'; amount: number; jackpot?: boolean }
  /** isNew false: a double · coins: the album is full and it was paid out */
  | { kind: 'picture'; id: string; isNew: boolean; coins?: number }
  /** a present: all the pieces of a painting that were still missing, the golden ones last */
  | { kind: 'pieces'; vol: Volume; ids: string[] };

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
/** which ones they are: the road first, and behind which door they are opened */
export const chestsWaiting = (r: RoadState): { kind: ChestKind; from: 'road' | 'week' }[] => [
  ...Array.from({ length: waitingChests(r) }, (_, i) => ({ kind: (isBig(r.opened + 1 + i) ? 'big' : 'small') as ChestKind, from: 'road' as const })),
  ...r.gifts.map((kind) => ({ kind, from: 'week' as const })),
];
/** full pages whose prize still waits */
export const waitingPrizes = (r: RoadState): AlbumSet[] => ALBUM.filter((s) => !r.prizes.includes(s.id) && isFull(r, s));
export const isFull = (r: RoadState, s: AlbumSet) => s.pictures.every((p) => r.pics.includes(p.id));
export const countIn = (r: RoadState, s: AlbumSet) => s.pictures.filter((p) => r.pics.includes(p.id)).length;
/** the page whose pictures come more often */
export function followed(r: RoadState): AlbumSet | null {
  const live = liveVolume();
  if (!live) return null;
  const mine = r.focus ? SET_MAP[r.focus] : null;
  if (mine && mine.vol === live && !isFull(r, mine)) return mine;
  // otherwise the page that is nearly there
  return (
    panelsOf(live)
      .filter((s) => !isFull(r, s))
      .sort((a, b) => countIn(r, b) - countIn(r, a))[0] ?? null
  );
}
/** The paintings of your album: the one on the wall, and an older one for as long as an outfit of it waits for you. */
export const albumOf = (r: RoadState): Volume[] => Array.from(new Set([...waitingPrizes(r).map((s) => s.vol), wallVolume()])).sort();
export const isDone = (r: RoadState, vol: Volume) => piecesOf(vol).every((p) => r.pics.includes(p.id));
/** the paintings you have finished: they hang in Dudley's house if you like */
export const finished = (r: RoadState): Volume[] => ([1, 2] as const).filter((v) => isDone(r, v));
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

/**
 * One picture of this painting out of a chest: often from the page you follow,
 * sometimes a double. `gold` is the chance that it is a golden one you do not have.
 */
export function drawPicture(r: RoadState, vol: Volume, rnd: () => number, gold = 0): { road: RoadState; loot: Loot } {
  const missing = (list: Picture[]) => list.filter((p) => !r.pics.includes(p.id));
  const pick = <T>(list: T[]) => list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
  const found = (p: Picture): { road: RoadState; loot: Loot } => ({ road: { ...r, pics: [...r.pics, p.id] }, loot: { kind: 'picture', id: p.id, isNew: true } });
  const all = piecesOf(vol);
  const common = all.filter((p) => !p.gold);
  const open = missing(all);
  if (!open.length) return { road: r, loot: { kind: 'picture', id: pick(all).id, isNew: false, coins: DOUBLE_COINS } };
  const page = followed(r);
  const golden = open.filter((p) => p.gold);
  if (gold > 0 && golden.length && rnd() < gold) {
    const own = golden.find((p) => page?.pictures.includes(p));
    return found(own && rnd() < ODDS.goldFollowed ? own : pick(golden));
  }
  const luck = rnd();
  const mine = page ? missing(page.pictures).filter((p) => !p.gold) : [];
  const fresh = missing(common);
  const p = pick(luck < ODDS.followed && mine.length ? mine : luck < ODDS.followed + ODDS.fresh && fresh.length ? fresh : common);
  if (!r.pics.includes(p.id)) return found(p);
  return { road: { ...r, doubles: r.doubles + 1 }, loot: { kind: 'picture', id: p.id, isNew: false } };
}

export interface Owned {
  accessories: readonly AccessoryId[];
  stickers: readonly StickerId[];
}
/** The item in the big chest with this number, or the next one you do not have; null = you have them all. */
export function itemFor(number: number, owned: Owned): RoadItem | null {
  const has = (x: RoadItem) => (x.kind === 'accessory' ? owned.accessories.includes(x.id) : x.kind === 'sticker' && owned.stickers.includes(x.id));
  const own = bigItem(number);
  return own && !has(own) ? own : (BIG_ITEMS.find((x) => !has(x)) ?? null);
}
/** Something for his house that is worth this much (it may come twice: more of the same is useful there). */
export function decorFor([from, to]: [number, number], rnd: () => number): RoadItem {
  const list = FURNITURE.filter((f) => f.price !== null && f.price >= from && f.price <= to);
  return { kind: 'decor', id: list[Math.min(list.length - 1, Math.floor(rnd() * list.length))].id };
}
/** What opening it does: the chest of the road (the oldest one first) or one of the week. */
export function openChest(r: RoadState, which: 'road' | 'week', owned: Owned, rnd: () => number): { road: RoadState; chest: ChestKind; number: number; loot: Loot[] } | null {
  if (which === 'road' ? !waitingChests(r) : !r.gifts.length) return null;
  const number = which === 'road' ? r.opened + 1 : 0;
  const chest: ChestKind = which === 'road' ? (isBig(number) ? 'big' : 'small') : r.gifts[0];
  let road: RoadState = which === 'road' ? { ...r, opened: number } : { ...r, gifts: r.gifts.slice(1) };
  const fill = CHESTS[chest];
  const loot: Loot[] = [];
  let coins = Math.round((fill.coins[0] + (fill.coins[1] - fill.coins[0]) * rnd()) / 10) * 10;
  if (chest === 'big') {
    const item = itemFor(number, owned);
    if (item) loot.push(item);
    else coins += BIG_AFTER;
  }
  if (fill.lucky && rnd() < fill.lucky) {
    const open = LUCKY_ITEMS.filter((id) => !owned.accessories.includes(id));
    // the ones at the end of the list are the rarest
    if (open.length) loot.push({ kind: 'accessory', id: open[Math.min(open.length - 1, Math.floor(rnd() ** 1.6 * open.length))] });
    else coins += LUCKY_COINS;
  }
  const vol = liveVolume();
  // between two paintings there are coins in their place
  if (!vol) coins += fill.pictures * DOUBLE_COINS;
  else
    for (let i = 0; i < fill.pictures; i++) {
      const d = drawPicture(road, vol, rnd, i ? 0 : fill.gold);
      road = d.road;
      loot.push(d.loot);
    }
  if (rnd() < fill.decor) loot.push(decorFor(fill.worth, rnd));
  const jackpot = rnd() < fill.jackpot;
  loot.push(jackpot ? { kind: 'coins', amount: coins * JACKPOT, jackpot } : { kind: 'coins', amount: coins });
  return { road, chest, number, loot };
}
/** All the pieces of a painting you do not have yet, at once; null when there are none. */
export function giveMissing(r: RoadState, vol: Volume, rnd: () => number): { road: RoadState; loot: Extract<Loot, { kind: 'pieces' }> } | null {
  const order = piecesOf(vol)
    .filter((p) => !r.pics.includes(p.id))
    .map((p) => ({ id: p.id, at: rnd() + (p.gold ? 1 : 0) }));
  if (!order.length) return null;
  const ids = order.sort((a, b) => a.at - b.at).map((x) => x.id);
  return { road: { ...r, pics: [...r.pics, ...ids] }, loot: { kind: 'pieces', vol, ids } };
}
/** This many golden pieces you do not have yet, from the pages you are furthest with; fewer when there are no more. */
export function giveGold(r: RoadState, vol: Volume, n: number): { road: RoadState; ids: string[] } {
  const first = followed(r)?.id;
  const ids = panelsOf(vol)
    .map((s, i) => ({ id: s.pictures.find((p) => p.gold && !r.pics.includes(p.id))?.id, at: (s.id === first ? 100 : 0) + countIn(r, s) - i / 100 }))
    .filter((x): x is { id: string; at: number } => !!x.id)
    .sort((a, b) => b.at - a.at)
    .slice(0, n)
    .map((x) => x.id);
  return { road: ids.length ? { ...r, pics: [...r.pics, ...ids] } : r, ids };
}
/** all coins in it, doubles that were paid out included */
export const lootCoins = (loot: Loot[]) => loot.reduce((n, l) => n + (l.kind === 'coins' ? l.amount : l.kind === 'picture' ? (l.coins ?? 0) : 0), 0);

/* ---------------- the album ---------------- */

/** what a missing picture costs in doubles */
export const swapCost = (p: Picture) => (p.gold ? GOLD_SWAP : SWAP);
/** you have the doubles for this one, not the picture, and it can still be found */
export const canSwap = (r: RoadState, p: Picture) => !r.pics.includes(p.id) && r.doubles >= swapCost(p) && setOf(p.id).vol === liveVolume();
/** how many missing pictures you may pick right now: ordinary ones, and golden ones */
export function swaps(r: RoadState): { common: number; gold: number } {
  const vol = liveVolume();
  if (!vol) return { common: 0, gold: 0 };
  const left = (gold: boolean) => piecesOf(vol).filter((p) => p.gold === gold && !r.pics.includes(p.id)).length;
  return { common: Math.min(left(false), Math.floor(r.doubles / SWAP)), gold: Math.min(left(true), Math.floor(r.doubles / GOLD_SWAP)) };
}
/** Hands in doubles for a picture you choose yourself. */
export function swapFor(r: RoadState, id: string): RoadState | null {
  const p = Object.hasOwn(PICTURE_MAP, id) ? PICTURE_MAP[id] : null;
  if (!p || !canSwap(r, p)) return null;
  return { ...r, doubles: r.doubles - swapCost(p), pics: [...r.pics, id] };
}
/** Collects the prize of a full page; null when there is nothing to collect. */
export function takePrize(r: RoadState, set: string): { road: RoadState; set: AlbumSet } | null {
  const s = Object.hasOwn(SET_MAP, set) ? SET_MAP[set] : null;
  if (!s || r.prizes.includes(s.id) || !isFull(r, s)) return null;
  return { road: { ...r, prizes: [...r.prizes, s.id], focus: r.focus === s.id ? null : r.focus }, set: s };
}

/* ---------------- the save ---------------- */

export const freshRoad = (): RoadState => ({ round: ROUND, steps: 0, opened: 0, week: { key: '', steps: 0, won: 0 }, gifts: [], pics: [], doubles: 0, focus: null, prizes: [], day: { date: '', counts: {}, done: [] }, news: [] });

/** A save from before the road: everybody starts at the first step, and today's missions are not counted twice. */
export const startRoad = (pass: PassState): RoadState => ({ ...freshRoad(), day: { ...pass.day, counts: { ...pass.day.counts }, done: [...pass.day.done] } });

/** The save belongs to a round that is over. */
export const oldRound = (raw: unknown) => !!raw && typeof raw === 'object' && (raw as Partial<RoadState>).round !== ROUND;

interface Wardrobe {
  ownedSkins: SkinId[];
  ownedAccessories: AccessoryId[];
  ownedStickers: StickerId[];
  equipped: Worn;
  newItems: string[];
  home: { owned: string[] };
}
/**
 * Everything from the chests and the album goes back: outfits, accessories,
 * stickers and furniture. Nothing of it was ever for sale, so whatever came
 * from the shop, the pass or the games stays. The rest of the save is cleaned
 * after this, and that takes off what is no longer owned.
 */
export function withoutRoad<T extends Wardrobe>(s: T): T {
  const decor = new Set(ROUND_1_DECOR);
  const skins = new Set<string>(ALBUM.map((a) => a.prize));
  const items = new Set<string>(BIG_ITEMS.map((x) => x.id));
  const list = <X extends string>(x: X[] | undefined, gone: Set<string>) => (Array.isArray(x) ? x.filter((id) => !gone.has(id)) : []);
  return {
    ...s,
    ownedSkins: list(s.ownedSkins, skins),
    ownedAccessories: list(s.ownedAccessories, items),
    ownedStickers: list(s.ownedStickers, items),
    equipped: Object.fromEntries(Object.entries(s.equipped ?? {}).filter(([, id]) => !items.has(id))) as Wardrobe['equipped'],
    newItems: list(s.newItems, new Set([...skins, ...items])),
    home: { ...s.home, owned: list(s.home?.owned, decor) },
  };
}

const whole = (v: unknown, max = Number.MAX_SAFE_INTEGER) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0);
const words = (v: unknown) => (Array.isArray(v) ? Array.from(new Set(v.filter((x): x is string => typeof x === 'string'))) : []);

/** Whatever is in the save becomes a road that works; one from an older round begins again. */
export function cleanRoad(raw: unknown): RoadState {
  const f = freshRoad();
  if (!raw || typeof raw !== 'object') return f;
  const r = raw as Partial<RoadState>;
  const steps = whole(r.steps);
  const w = (r.week && typeof r.week === 'object' ? r.week : f.week) as RoadState['week'];
  const d = (r.day && typeof r.day === 'object' ? r.day : f.day) as RoadState['day'];
  const day = { date: typeof d.date === 'string' ? d.date : '', counts: d.counts && typeof d.counts === 'object' ? { ...d.counts } : {}, done: words(d.done) };
  if (oldRound(r)) return { ...f, day };
  const pics = words(r.pics).filter((id) => Object.hasOwn(PICTURE_MAP, id));
  return {
    round: ROUND,
    steps,
    opened: Math.min(whole(r.opened), chestAt(steps)),
    week: { key: typeof w.key === 'string' ? w.key : '', steps: whole(w.steps), won: whole(w.won, WEEK_GOALS.length) },
    gifts: (Array.isArray(r.gifts) ? r.gifts : []).filter((g): g is ChestKind => WEEK_CHESTS.includes(g as ChestKind)),
    pics,
    doubles: whole(r.doubles, 9999),
    focus: typeof r.focus === 'string' && Object.hasOwn(SET_MAP, r.focus) ? r.focus : null,
    prizes: words(r.prizes).filter((id) => Object.hasOwn(SET_MAP, id) && SET_MAP[id].pictures.every((p) => pics.includes(p.id))),
    day,
    news: words(r.news),
  };
}
