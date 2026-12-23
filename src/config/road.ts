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

/**
 * Raise this number and everybody starts again: back to the first step, with an
 * empty album and without anything that came off the road (core/road.ts).
 * Round 2 began with version 1.7.1.
 */
export const ROUND = 2;
/** in the first round two pages gave furniture; since then it is in Duddley's shop (config/home) */
export const ROUND_1_DECOR = ['lTree-ship', 'lWall-sea', 'lFloor-deck', 'nFriend-mushroom', 'nLight-firefly', 'nWall-forest', 'nFloor-moss'];

/** steps from one chest to the next: the first one is a present, the next ones come quickly, then it stays the same for good */
export const chestCost = (n: number) => (n <= 1 ? 0 : Math.min(300, 140 + n * 20));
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
  /** the chance (0 to 1) that the first of them is a golden one: they come from nowhere else */
  gold: number;
  coins: number;
  /** a wild card: any missing picture you like */
  wild: number;
  snacks: number;
}
export const CHESTS: Record<ChestKind, ChestFill> = {
  small: { pictures: 1, gold: 0, coins: 40, wild: 0, snacks: 1 },
  big: { pictures: 2, gold: 0.2, coins: 150, wild: 0, snacks: 1 },
  week1: { pictures: 1, gold: 0, coins: 100, wild: 0, snacks: 1 },
  week2: { pictures: 2, gold: 0.1, coins: 200, wild: 0, snacks: 2 },
  week3: { pictures: 2, gold: 0.4, coins: 400, wild: 1, snacks: 2 },
};
/** once you have everything from the big chests, they hold a wild card and more coins */
export const BIG_AFTER = { coins: 300, wild: 1 } as const;
export const CHEST_SNACKS: FoodId[] = ['fish', 'cookie', 'chicken', 'jelly', 'sushi', 'popsicle', 'cheese', 'cake'];

/* ---------------- the album ---------------- */

/** doubles you hand in for one missing picture of your own choice, and for a golden one */
export const SWAP = 4;
export const GOLD_SWAP = 20;
/** a double when there is nothing left to swap for */
export const DOUBLE_COINS = 30;
/**
 * How often a picture comes from the page you follow, how often it is certainly
 * a new one, and how often a golden picture is the one of the page you follow.
 * An outfit takes about 25 chests, the whole album about 100 (tests/road).
 */
export const ODDS = { followed: 0.3, fresh: 0.1, goldFollowed: 0.7 } as const;

/* ---------------- every week ---------------- */

/** steps in one week, Monday to Sunday, for its three chests */
export const WEEK_GOALS = [600, 1500, 3000] as const;
export const WEEK_CHESTS: ChestKind[] = ['week1', 'week2', 'week3'];
