/**
 * Fridge Dreams — the shopping list. Only facts here (shape, sound, where it
 * may go); the 3D models live in models.ts.
 *
 * Shapes are cells seen from the front, y going up. Every shape stands on a
 * full base, so "does it stand?" is always easy to see.
 */
import type { Material } from '../../core/audio/sfx';

export type Cell = readonly [number, number];

export interface Good {
  name: string;
  cells: readonly Cell[];
  w: number;
  h: number;
  mat: Material;
  /** other things can stand on it */
  top: boolean;
  /** has to be in the freezer */
  cold: boolean;
  /** fruit and vegetables: also allowed in the crisper drawer */
  fresh: boolean;
  /** can lie down as well as stand up */
  turn: boolean;
  /** how many go behind each other */
  n: 1 | 2 | 3;
  /** number of colour variants */
  v: number;
}

const rect = (w: number, h: number): Cell[] => Array.from({ length: w * h }, (_, i) => [i % w, Math.floor(i / w)] as const);

/** flags: t = things can stand on top, c = frozen, f = fresh, r = can be turned */
function g(name: string, shape: [number, number] | Cell[], mat: Material, flags = '', n: 1 | 2 | 3 = 3, v = 1): Good {
  const cells = typeof shape[0] === 'number' ? rect(shape[0] as number, shape[1] as number) : (shape as Cell[]);
  return {
    name,
    cells,
    w: Math.max(...cells.map((c) => c[0])) + 1,
    h: Math.max(...cells.map((c) => c[1])) + 1,
    mat,
    top: flags.includes('t'),
    cold: flags.includes('c'),
    fresh: flags.includes('f'),
    turn: flags.includes('r'),
    n,
    v,
  };
}

const L_LEFT: Cell[] = [[0, 0], [1, 0], [0, 1]];
const L_RIGHT: Cell[] = [[0, 0], [1, 0], [1, 1]];
const TEE: Cell[] = [[0, 0], [1, 0], [2, 0], [1, 1]];
const BOOT: Cell[] = [[0, 0], [1, 0], [2, 0], [0, 1]];
const STAIRS: Cell[] = [[0, 0], [1, 0], [2, 0], [1, 1], [2, 1]];

export const GOODS = {
  /* one cell */
  yoghurt: g('Yoghurt', [1, 1], 'plastic', 't', 3, 4),
  jam: g('Jam', [1, 1], 'glass', 't', 3, 4),
  soda: g('Soda Can', [1, 1], 'metal', 't', 3, 5),
  butter: g('Butter', [1, 1], 'paper', 't', 2, 2),
  pudding: g('Pudding', [1, 1], 'glass', 't', 3, 3),
  honey: g('Honey', [1, 1], 'glass', 't', 3, 1),
  tin: g('Tuna Tin', [1, 1], 'metal', 't', 3, 2),
  apple: g('Apple', [1, 1], 'soft', 'f', 3, 3),
  orange: g('Orange', [1, 1], 'soft', 'f', 3, 2),
  tomato: g('Tomato', [1, 1], 'soft', 'f', 3, 1),
  cupcake: g('Cupcake', [1, 1], 'soft', '', 3, 4),
  icecup: g('Ice Cream Cup', [1, 1], 'plastic', 'tc', 3, 4),
  /* standing tall */
  milk: g('Milk', [1, 2], 'paper', '', 3, 3),
  juice: g('Juice Carton', [1, 2], 'paper', 'tr', 3, 4),
  bottle: g('Lemonade', [1, 2], 'glass', '', 3, 5),
  ketchup: g('Sauce', [1, 2], 'plastic', '', 3, 3),
  pickles: g('Pickle Jar', [1, 2], 'glass', 't', 3, 3),
  pineapple: g('Pineapple', [1, 2], 'plant', 'f', 2, 1),
  corn: g('Corn', [1, 2], 'plant', 'f', 3, 1),
  chocolate: g('Chocolate', [1, 2], 'paper', 'tr', 3, 4),
  icepops: g('Ice Pops', [1, 2], 'paper', 'tcr', 3, 4),
  cola: g('Big Bottle', [1, 3], 'plastic', '', 2, 4),
  wine: g('Sparkling Juice', [1, 3], 'glass', '', 2, 3),
  celery: g('Leek', [1, 3], 'plant', 'f', 2, 1),
  /* wide and low */
  eggs: g('Eggs', [2, 1], 'paper', 't', 2, 3),
  sushi: g('Sushi', [2, 1], 'plastic', 't', 2, 1),
  cheeseSlices: g('Cheese Slices', [2, 1], 'plastic', 't', 2, 1),
  bacon: g('Ham', [2, 1], 'plastic', 't', 2, 1),
  fish: g('Fish', [2, 1], 'plastic', 't', 2, 1),
  berries: g('Berries', [2, 1], 'plastic', 'tf', 2, 3),
  mushrooms: g('Mushrooms', [2, 1], 'plastic', 'tf', 2, 1),
  sandwich: g('Sandwich', [2, 1], 'paper', 't', 2, 2),
  lunchbox: g('Lunch Box', [2, 1], 'plastic', 't', 2, 4),
  croissants: g('Croissants', [2, 1], 'soft', '', 2, 1),
  carrots: g('Carrots', [2, 1], 'plant', 'f', 2, 1),
  peas: g('Frozen Peas', [2, 1], 'soft', 'tc', 2, 3),
  gelato: g('Gelato Tub', [2, 1], 'plastic', 'tc', 2, 4),
  iceCubes: g('Ice Cubes', [2, 1], 'plastic', 'tc', 2, 1),
  pizza: g('Pizza', [3, 1], 'paper', 'tr', 1, 2),
  macarons: g('Macarons', [3, 1], 'paper', 't', 2, 2),
  cucumber: g('Cucumber', [3, 1], 'plant', 'f', 3, 1),
  baguette: g('Baguette', [3, 1], 'soft', 'r', 2, 1),
  frozenPizza: g('Frozen Pizza', [3, 1], 'paper', 'tcr', 1, 2),
  fishFingers: g('Fish Fingers', [2, 1], 'paper', 'tcr', 2, 2),
  /* big things */
  melon: g('Watermelon', [2, 2], 'soft', 'f', 1, 1),
  lettuce: g('Lettuce', [2, 2], 'plant', 'f', 1, 2),
  pumpkin: g('Pumpkin', [2, 2], 'soft', 'f', 1, 1),
  pot: g('Soup Pot', [2, 2], 'metal', 't', 1, 4),
  bento: g('Bento Stack', [2, 2], 'plastic', 't', 1, 3),
  cake: g('Cake', [2, 2], 'glass', '', 1, 4),
  chicken: g('Roast Chicken', [2, 2], 'ceramic', '', 1, 1),
  sixpack: g('Soda Crate', [2, 2], 'metal', 't', 1, 3),
  iceCake: g('Ice Cream Cake', [2, 2], 'plastic', 'tc', 1, 3),
  jug: g('Drink Dispenser', [2, 3], 'glass', '', 1, 3),
  crate: g('Drinks Crate', [3, 2], 'wood', 't', 1, 2),
  fruitBowl: g('Fruit Bowl', [3, 2], 'ceramic', '', 1, 1),
  feast: g('Party Platter', [3, 2], 'metal', '', 1, 1),
  /* with a step in it */
  bananas: g('Bananas', L_LEFT, 'soft', 'tf', 2, 1),
  cheese: g('Cheese', L_RIGHT, 'soft', 't', 2, 2),
  teapot: g('Iced Tea Set', L_RIGHT, 'ceramic', 't', 1, 3),
  tierCake: g('Tiered Cake', TEE, 'ceramic', 't', 1, 3),
  toaster: g('Waffle Tower', BOOT, 'ceramic', 't', 1, 1),
  dessert: g('Dessert Stairs', STAIRS, 'glass', 't', 1, 2),
} as const satisfies Record<string, Good>;

export type GoodId = keyof typeof GOODS;
export const GOOD_IDS = Object.keys(GOODS) as GoodId[];
export const good = (id: GoodId): Good => GOODS[id];

/** Cells after an optional quarter turn (only for plain boxes). */
export function cellsOf(id: GoodId, turned: boolean): { cells: readonly Cell[]; w: number; h: number } {
  const d = GOODS[id];
  if (!turned) return d;
  return { cells: rect(d.h, d.w), w: d.h, h: d.w };
}
export const areaOf = (id: GoodId) => GOODS[id].cells.length;
