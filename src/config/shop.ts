/**
 * What lies in the shop today. Every day at midnight everything changes: the
 * shelves are filled from a fixed deck of cards per price class, so there is
 * always something cheap and something to dream of, and nothing comes back
 * before the rest of its class has had its turn. Loose things only: whole
 * outfits are prizes, never for sale. Except two: the suits of Black Widow and
 * of Spider-Man, which come with their own sets (below).
 */
import { ACCESSORY_MAP, ALL_SETS, COLLECTIONS, SHOP_ACCESSORIES, SPIDER_SET, WIDOW_SET, setPrice, type AccessoryId, type CollectionDef, type Rarity, type SkinId } from './cosmetics';
import { SHOP_STICKERS, STICKER_MAP, type StickerId } from './stickers';
import { STYLE_ITEMS, STYLE_MAP } from './style';
import { mulberry32, shuffle } from '../core/util';

/** kind/id: something to wear, something of Dudley himself, or a sticker for the podium */
export type ShopKey = string;
export type ShopThing = { kind: 'accessory'; id: AccessoryId } | { kind: 'style'; id: string } | { kind: 'sticker'; id: StickerId };

export const keyOf = (x: ShopThing): ShopKey => `${x.kind}/${x.id}`;
export function thingOf(key: ShopKey): ShopThing | null {
  const [kind, id] = key.split('/');
  if (kind === 'accessory' && Object.hasOwn(ACCESSORY_MAP, id)) return { kind, id: id as AccessoryId };
  if (kind === 'style' && Object.hasOwn(STYLE_MAP, id)) return { kind, id };
  // (the other stickers are prizes)
  if (kind === 'sticker' && Object.hasOwn(STICKER_MAP, id) && STICKER_MAP[id as StickerId].from === 'shop') return { kind, id: id as StickerId };
  return null;
}

export interface About {
  name: string;
  tagline: string;
  rarity: Rarity;
  /** null: never for sale */
  price: number | null;
}
export function about(x: ShopThing): About {
  if (x.kind !== 'sticker') return x.kind === 'accessory' ? ACCESSORY_MAP[x.id] : STYLE_MAP[x.id];
  const s = STICKER_MAP[x.id];
  return { ...s, price: s.price ?? null };
}
const costs = (x: ShopThing) => about(x).price ?? 0;

/* ---------------- everything that ever lies in the shop ---------------- */

/** everybody has known these since the first version: they are only in the sets now */
const ONLY_IN_SETS: AccessoryId[] = ['pinkBow', 'bellCollar', 'bowTie', 'heartGlasses', 'flowerCrown', 'pearlNecklace'];
/** what takes turns on the shelves (those of Black Widow only after its week, those of Spider-Man from SPIDER_DAY: TIMES) */
export const DAILY: AccessoryId[] = SHOP_ACCESSORIES.map((a) => a.id).filter((id) => !ONLY_IN_SETS.includes(id));
const THINGS: ShopThing[] = DAILY.map((id) => ({ kind: 'accessory', id }));
const WIDOW_THINGS = new Set<string>(WIDOW_SET.accessories);
const SPIDER_THINGS = new Set<string>(SPIDER_SET.accessories);
const SELF: ShopThing[] = STYLE_ITEMS.filter((s) => s.price).map((s) => ({ kind: 'style', id: s.id }));

const STICKS: ShopThing[] = SHOP_STICKERS.map((s) => ({ kind: 'sticker', id: s.id }));

/** how many there are of each on a day (one of the things stands in the window) */
export const PER_DAY = { things: 7, self: 3, stickers: 3 };

/** `n` piles, from cheap to expensive, each in an order of its own */
function piles(pool: ShopThing[], n: number, seed: number): ShopThing[][] {
  const sorted = [...pool].sort((a, b) => costs(a) - costs(b) || a.id.localeCompare(b.id));
  return Array.from({ length: n }, (_, i) => shuffle(sorted.slice(Math.round((i * sorted.length) / n), Math.round(((i + 1) * sorted.length) / n)), mulberry32(seed * 100 + i)));
}
const DECK = { things: piles(THINGS.filter((x) => !WIDOW_THINGS.has(x.id) && !SPIDER_THINGS.has(x.id)), PER_DAY.things, 5), self: piles(SELF, PER_DAY.self, 7), stickers: piles(STICKS, PER_DAY.stickers, 9) };
/** today's card of every pile */
const draw = (deck: ShopThing[][], day: number) => deck.map((p, i) => p[(((day + i * 2) % p.length) + p.length) % p.length]);

/** the number of this day, by the player's own clock */
export const shopDay = (d = new Date(shopNow())) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400_000);

/* ---------------- Black Widow: a week for less ---------------- */

export interface Offer {
  set: CollectionDef;
  starts: number;
  ends: number;
  /** for the whole set, during the week */
  price: number;
}
/**
 * One week in the shop for less, from the moment it is online (6 January 2027,
 * 20:00 in Amsterdam, it ends). After that its things come back with the rest,
 * one by one, and the whole set with the suit now and then as the set of the day.
 */
export const OFFERS: readonly Offer[] = [{ set: WIDOW_SET, starts: Date.UTC(2026, 11, 29, 23), ends: Date.UTC(2027, 0, 6, 19), price: 10000 }];
/** the one of this moment */
export const offerAt = (now = shopNow()) => OFFERS.find((o) => now >= o.starts && now < o.ends) ?? null;
/** the first day of the shop after its week (the same date everywhere: the day after it ends in Amsterdam) */
export const backDay = (o: Offer) => Math.floor(o.ends / 86400_000) + 1;

/* ---------------- Spider-Man: just in the shop ---------------- */

/**
 * No week of its own: from this day (1 January 2027, by everybody's own date)
 * its five things take turns on the shelves like all the others, one by one,
 * and the whole set with the suit is now and then the set of the day.
 */
export const SPIDER_DAY = Math.floor(Date.UTC(2027, 0, 1) / 86400_000);

/**
 * `?sandbox&afterweek`: the shop as it is on the first day after the week of
 * Black Widow; `?sandbox&spiderday`: on the first day of Spider-Man
 * (`spiderday=3`: three days later). In a throw-away save, its clock runs
 * ahead; in the real game it is just the time.
 */
const SANDBOX = typeof location !== 'undefined' && /[?&]sandbox\b/.test(location.search);
const SPIDEY = SANDBOX ? /[?&]spiderday(?:=(\d+))?\b/.exec(location.search) : null;
const AHEAD_TO = !SANDBOX ? 0 : /[?&]afterweek\b/.test(location.search) ? OFFERS[0].ends + 6 * 3600_000 : SPIDEY ? new Date(2027, 0, 1 + Number(SPIDEY[1] ?? 0), 12).getTime() : 0;
const AHEAD = Math.max(0, AHEAD_TO - Date.now());
export const shopNow = () => Date.now() + AHEAD;

/**
 * The shop in times: from SPIDER_DAY with the things of Spider-Man, from the
 * day after the week of Black Widow with hers as well. Each deck has its own
 * order (seed), chosen so that nothing is the same on the day before and the day
 * after, and so that the things of a set come one by one (a new one every day
 * at first, never more than two on one day); the sets are turned for the same
 * reason.
 */
const TIMES = [
  { from: -Infinity, things: DECK.things, sets: COLLECTIONS, turn: 0 },
  { from: SPIDER_DAY, things: piles(THINGS.filter((x) => !WIDOW_THINGS.has(x.id)), PER_DAY.things, 48), sets: [...COLLECTIONS, SPIDER_SET], turn: 0 },
  { from: backDay(OFFERS[0]), things: piles(THINGS, PER_DAY.things, 5), sets: ALL_SETS, turn: 1 },
];

/** what a set costs now: Black Widow is cheaper during its week */
export function priceOfSet(c: CollectionDef, ownedAcc: readonly AccessoryId[], ownedSkins: readonly SkinId[], now = shopNow()) {
  const p = setPrice(c, ownedAcc, ownedSkins);
  const o = offerAt(now);
  if (!o || c.id !== o.set.id || !p.price) return { ...p, off: c.price === undefined ? c.discount : 0 };
  const price = Math.round((o.price * p.price) / (c.price ?? p.price) / 10) * 10;
  return { full: p.full, price, off: 1 - price / p.full };
}

export interface Shelves {
  day: number;
  /** the one in the window, at a lower price */
  star: ShopThing;
  /** the other things to wear */
  things: ShopThing[];
  self: ShopThing[];
  /** for the podium: one cheap, one in between, one to save for */
  stickers: ShopThing[];
  set: CollectionDef;
}
export function shelves(day: number): Shelves {
  const time = [...TIMES].reverse().find((t) => day >= t.from)!;
  const things = draw(time.things, day);
  const star = things[2 + (day % (things.length - 2))];
  return {
    day,
    star,
    things: things.filter((x) => x !== star),
    self: draw(DECK.self, day),
    stickers: draw(DECK.stickers, day),
    set: time.sets[(day + time.turn) % time.sets.length],
  };
}

/** what is cheaper today: the one in the window, two things to wear, one of the eyes and one sticker */
export function discountOf(x: ShopThing, s: Shelves): number {
  const key = keyOf(x);
  if (key === keyOf(s.star)) return 0.3;
  const n = s.things.length;
  const cheap = [s.things[s.day % n], s.things[(s.day + 3) % n], s.self[s.day % s.self.length], s.stickers[s.day % s.stickers.length]];
  return cheap.some((c) => keyOf(c) === key) ? 0.25 : 0;
}
export const priceOf = (x: ShopThing, s: Shelves) => Math.round((costs(x) * (1 - discountOf(x, s))) / 10) * 10;

/** the player has seen what is new on this day (a flag in the save; only the last day is kept) */
const SEEN = 'shop:';
export const seenFlag = (day: number) => SEEN + day;
export const isSeenFlag = (k: string) => k.startsWith(SEEN);

/* ---------------- kept for later ---------------- */

/** One thing may stay behind the counter, however long it takes to save for it: a flag in the save. */
const HOLD = 'hold:';
export const holdFlag = (x: ShopThing) => HOLD + keyOf(x);
export function heldIn(flags: Record<string, boolean>): ShopThing | null {
  for (const [k, on] of Object.entries(flags)) if (on && k.startsWith(HOLD)) return thingOf(k.slice(HOLD.length));
  return null;
}
