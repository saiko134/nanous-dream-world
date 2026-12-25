/**
 * What lies in the shop today. Every day at midnight everything changes: the
 * shelves are filled from a fixed deck of cards per price class, so there is
 * always something cheap and something to dream of, and nothing comes back
 * before the rest of its class has had its turn. Loose things only: whole
 * outfits are prizes, never for sale.
 */
import { ACCESSORY_MAP, COLLECTIONS, SHOP_ACCESSORIES, type AccessoryId, type CollectionDef, type Rarity } from './cosmetics';
import { STYLE_ITEMS, STYLE_MAP } from './style';
import { mulberry32, shuffle } from '../core/util';

/** kind/id: something to wear, or something of Dudley himself */
export type ShopKey = string;
export type ShopThing = { kind: 'accessory'; id: AccessoryId } | { kind: 'style'; id: string };

export const keyOf = (x: ShopThing): ShopKey => `${x.kind}/${x.id}`;
export function thingOf(key: ShopKey): ShopThing | null {
  const [kind, id] = key.split('/');
  if (kind === 'accessory' && Object.hasOwn(ACCESSORY_MAP, id)) return { kind, id: id as AccessoryId };
  if (kind === 'style' && Object.hasOwn(STYLE_MAP, id)) return { kind, id };
  return null;
}

export interface About {
  name: string;
  tagline: string;
  rarity: Rarity;
  /** null: never for sale */
  price: number | null;
}
export const about = (x: ShopThing): About => (x.kind === 'accessory' ? ACCESSORY_MAP[x.id] : STYLE_MAP[x.id]);
const costs = (x: ShopThing) => about(x).price ?? 0;

/* ---------------- everything that ever lies in the shop ---------------- */

/** everybody has known these since the first version: they are only in the sets now */
const ONLY_IN_SETS: AccessoryId[] = ['pinkBow', 'bellCollar', 'bowTie', 'heartGlasses', 'flowerCrown', 'pearlNecklace'];
/** what takes turns on the shelves */
export const DAILY: AccessoryId[] = SHOP_ACCESSORIES.map((a) => a.id).filter((id) => !ONLY_IN_SETS.includes(id));
const THINGS: ShopThing[] = DAILY.map((id) => ({ kind: 'accessory', id }));
const SELF: ShopThing[] = STYLE_ITEMS.filter((s) => s.price).map((s) => ({ kind: 'style', id: s.id }));

/** how many there are of each on a day (one of the things stands in the window) */
export const PER_DAY = { things: 7, self: 3 };

/** `n` piles, from cheap to expensive, each in an order of its own */
function piles(pool: ShopThing[], n: number, seed: number): ShopThing[][] {
  const sorted = [...pool].sort((a, b) => costs(a) - costs(b) || a.id.localeCompare(b.id));
  return Array.from({ length: n }, (_, i) => shuffle(sorted.slice(Math.round((i * sorted.length) / n), Math.round(((i + 1) * sorted.length) / n)), mulberry32(seed * 100 + i)));
}
const DECK = { things: piles(THINGS, PER_DAY.things, 5), self: piles(SELF, PER_DAY.self, 7) };
/** today's card of every pile */
const draw = (deck: ShopThing[][], day: number) => deck.map((p, i) => p[(((day + i * 2) % p.length) + p.length) % p.length]);

/** the number of this day, by the player's own clock */
export const shopDay = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400_000);

export interface Shelves {
  day: number;
  /** the one in the window, at a lower price */
  star: ShopThing;
  /** the other things to wear */
  things: ShopThing[];
  self: ShopThing[];
  set: CollectionDef;
}
export function shelves(day: number): Shelves {
  const things = draw(DECK.things, day);
  const star = things[2 + (day % (things.length - 2))];
  return {
    day,
    star,
    things: things.filter((x) => x !== star),
    self: draw(DECK.self, day),
    set: COLLECTIONS[day % COLLECTIONS.length],
  };
}

/** what is cheaper today: the one in the window, two things to wear and one of the eyes */
export function discountOf(x: ShopThing, s: Shelves): number {
  const key = keyOf(x);
  if (key === keyOf(s.star)) return 0.3;
  const n = s.things.length;
  const cheap = [s.things[s.day % n], s.things[(s.day + 3) % n], s.self[s.day % s.self.length]];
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
