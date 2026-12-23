/**
 * The Dream Road: a road without an end. Everything you play takes you a few
 * steps further, every few levels there is a chest, and every fifth chest is a
 * big one with something you do not have yet. It never stops and never
 * expires. Facts only; the rules live in core/road.ts.
 */
import type { AccessoryId } from './cosmetics';
import type { FoodId } from './home';
import type { StickerId } from './stickers';

export const ROAD = { name: 'Dream Road', tagline: 'It goes on and on. So do the presents.' } as const;

/** steps from one chest to the next: the first ones come quickly, then it stays the same for good */
export const chestCost = (n: number) => (n <= 1 ? 100 : Math.min(300, 140 + n * 20));
export const BIG_EVERY = 5;
export const isBig = (n: number) => n > 0 && n % BIG_EVERY === 0;

export type RoadItem = { kind: 'accessory'; id: AccessoryId } | { kind: 'sticker'; id: StickerId };
const wear = (id: AccessoryId): RoadItem => ({ kind: 'accessory', id });
const stick = (id: StickerId): RoadItem => ({ kind: 'sticker', id });

/** what is in the big chests, one after the other: always something new */
export const BIG_ITEMS: RoadItem[] = [
  wear('propellerCap'),
  stick('donut'),
  wear('rainbowScarf'),
  stick('zoomies'),
  wear('pixelShades'),
  stick('ghostCat'),
  wear('toadstool'),
  stick('rainbow'),
  wear('fairyLights'),
  stick('bigWave'),
  wear('rubberDuck'),
  stick('blossom'),
  wear('roseForYou'),
  stick('sushiCat'),
  wear('snorkel'),
  stick('snowGlobe'),
  wear('butterflies'),
  stick('rocketCat'),
  wear('rainCloud'),
  stick('ufo'),
  wear('goldenCatch'),
  stick('goldenAnkh'),
  wear('captainHat'),
  stick('treasure'),
];
/** The road chest in which an item waits (null = not on the road). */
export function chestOf(id: string): number | null {
  const i = BIG_ITEMS.findIndex((r) => r.id === id);
  return i < 0 ? null : (i + 1) * BIG_EVERY;
}

/* ---------------- what is in a chest ---------------- */

export type ChestKind = 'small' | 'big' | 'week1' | 'week2' | 'week3';
export interface ChestFill {
  pictures: number;
  coins: number;
  /** a wild card: any missing picture you like */
  wild: number;
  snacks: number;
}
export const CHESTS: Record<ChestKind, ChestFill> = {
  small: { pictures: 1, coins: 40, wild: 0, snacks: 1 },
  big: { pictures: 2, coins: 150, wild: 0, snacks: 1 },
  week1: { pictures: 1, coins: 100, wild: 0, snacks: 1 },
  week2: { pictures: 2, coins: 200, wild: 0, snacks: 2 },
  week3: { pictures: 2, coins: 400, wild: 1, snacks: 2 },
};
/** once you have everything from the big chests, they hold a wild card and more coins */
export const BIG_AFTER = { coins: 300, wild: 1 } as const;
export const CHEST_SNACKS: FoodId[] = ['fish', 'cookie', 'chicken', 'jelly', 'sushi', 'popsicle', 'cheese', 'cake'];

/* ---------------- the album ---------------- */

/** doubles you hand in for one missing picture of your own choice */
export const SWAP = 2;
/** a double when there is nothing left to swap for */
export const DOUBLE_COINS = 30;
/** how often a picture comes from the page you follow, and how often it is certainly a new one */
export const ODDS = { followed: 0.5, fresh: 0.3 } as const;

/* ---------------- every week ---------------- */

/** steps in one week, Monday to Sunday, for its three chests */
export const WEEK_GOALS = [600, 1500, 3000] as const;
export const WEEK_CHESTS: ChestKind[] = ['week1', 'week2', 'week3'];
