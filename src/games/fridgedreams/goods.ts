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
const BOOT_R: Cell[] = [[0, 0], [1, 0], [2, 0], [2, 1]];
const STAIRS_L: Cell[] = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1]];
/** two towers with a gap in between */
const CASTLE: Cell[] = [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1]];
const TALL_L: Cell[] = [[0, 0], [1, 0], [0, 1], [0, 2]];
const TALL_R: Cell[] = [[0, 0], [1, 0], [1, 1], [1, 2]];
const STAIRS: Cell[] = [[0, 0], [1, 0], [2, 0], [1, 1], [2, 1]];

const BASE = {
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

/** the second half of the list (models in moreModels.ts) */
const MORE = {
  /* one cell */
  avocado: g('Avocado', [1, 1], 'soft', 'f', 3, 1),
  pepper: g('Bell Pepper', [1, 1], 'soft', 'f', 3, 3),
  dip: g('Dip Tub', [1, 1], 'plastic', 't', 3, 3),
  waxCheese: g('Wax Cheese', [1, 1], 'soft', 't', 3, 3),
  icePack: g('Ice Pack', [1, 1], 'plastic', 'tc', 3, 1),
  /* standing tall */
  eggplant: g('Eggplant', [1, 2], 'plant', 'f', 3, 1),
  broccoli: g('Broccoli', [1, 2], 'plant', 'f', 3, 1),
  asparagus: g('Asparagus', [1, 2], 'plant', 'fr', 3, 1),
  smoothie: g('Smoothie', [1, 2], 'plastic', '', 3, 4),
  whipped: g('Whipped Cream', [1, 2], 'metal', '', 3, 2),
  icedCoffee: g('Iced Coffee', [1, 2], 'plastic', 't', 3, 3),
  icedTea: g('Iced Tea', [1, 3], 'paper', 'tr', 2, 3),
  frozenFruit: g('Frozen Fruit', [1, 2], 'soft', 'c', 3, 3),
  snowman: g('Snowman Sundae', [1, 2], 'glass', 'c', 3, 2),
  /* wide and low */
  grapes: g('Grapes', [2, 1], 'plant', 'f', 2, 2),
  radish: g('Radishes', [2, 1], 'plant', 'f', 2, 1),
  kiwis: g('Kiwis', [2, 1], 'plastic', 'tf', 2, 1),
  ravioli: g('Ravioli', [2, 1], 'plastic', 't', 2, 2),
  shrimp: g('Shrimp', [2, 1], 'plastic', 't', 2, 1),
  iceSandwich: g('Ice Cream Sandwiches', [2, 1], 'paper', 'tcr', 2, 2),
  donuts: g('Donuts', [3, 1], 'paper', 't', 2, 2),
  sausages: g('Sausages', [3, 1], 'plastic', 'tr', 2, 1),
  lasagna: g('Lasagna', [3, 1], 'ceramic', 't', 2, 2),
  quiche: g('Quiche', [3, 1], 'ceramic', '', 1, 1),
  dumplings: g('Frozen Dumplings', [3, 1], 'plastic', 'tc', 2, 1),
  /* big things */
  jelly: g('Jelly', [2, 2], 'soft', '', 1, 3),
  saladBowl: g('Salad Bowl', [2, 2], 'ceramic', '', 1, 1),
  picnic: g('Picnic Basket', [3, 2], 'wood', 't', 1, 1),
  keg: g('Lemonade Keg', [2, 3], 'wood', 't', 1, 2),
  /* with a step in it */
  cheeseTower: g('Cheese Stairs', STAIRS_L, 'soft', 't', 2, 2),
  sushiBoat: g('Sushi Boat', BOOT_R, 'wood', 't', 2, 1),
  castleCake: g('Castle Cake', CASTLE, 'ceramic', 't', 1, 3),
  lemonSet: g('Lemonade Set', TALL_L, 'glass', 't', 2, 3),
  thermosSet: g('Thermos Set', TALL_R, 'metal', 't', 2, 3),
  penguinIce: g('Penguin Ice Cream', L_LEFT, 'plastic', 'tc', 2, 1),
  snowCastle: g('Snow Castle', TEE, 'glass', 'tc', 1, 2),
  veggieBox: g('Veggie Box', L_RIGHT, 'wood', 'tf', 2, 1),
} as const satisfies Record<string, Good>;

/** for the cupboard, the market, the bakery and the picnic (models in dryModels.ts) */
const DRY = {
  /* one cell */
  soup: g('Soup Can', [1, 1], 'metal', 't', 3, 3),
  spice: g('Spice Jar', [1, 1], 'glass', 't', 3, 4),
  coffee: g('Coffee Tin', [1, 1], 'metal', 't', 3, 2),
  peanut: g('Peanut Butter', [1, 1], 'plastic', 't', 3, 1),
  onion: g('Onion', [1, 1], 'soft', 'f', 3, 2),
  lemon: g('Lemon', [1, 1], 'soft', 'f', 3, 2),
  muffin: g('Muffin', [1, 1], 'soft', '', 3, 3),
  /* standing tall */
  pasta: g('Pasta Box', [1, 2], 'paper', 'tr', 3, 3),
  flour: g('Flour Bag', [1, 2], 'paper', 't', 2, 2),
  oil: g('Olive Oil', [1, 2], 'glass', '', 3, 1),
  popcorn: g('Popcorn', [1, 2], 'paper', '', 3, 2),
  crisps: g('Crisps', [1, 2], 'soft', '', 3, 4),
  flowers: g('Flowers', [1, 2], 'plant', '', 2, 4),
  spaghetti: g('Spaghetti', [1, 3], 'paper', 'tr', 3, 2),
  /* wide and low */
  bread: g('Bread', [2, 1], 'soft', '', 2, 1),
  crackers: g('Crackers', [2, 1], 'paper', 'tr', 2, 2),
  rice: g('Rice', [2, 1], 'soft', 't', 2, 2),
  biscuits: g('Biscuit Tin', [2, 1], 'metal', 't', 2, 3),
  candy: g('Box of Sweets', [2, 1], 'paper', 't', 2, 3),
  pie: g('Cherry Pie', [2, 1], 'ceramic', '', 2, 2),
  /* big things */
  cereal: g('Cereal', [2, 3], 'paper', 't', 2, 3),
  cookieJar: g('Cookie Jar', [2, 2], 'glass', '', 1, 2),
  potatoes: g('Potatoes', [2, 2], 'soft', 'f', 1, 1),
  breadBasket: g('Bread Basket', [3, 2], 'wood', '', 1, 1),
  /* with a step in it */
  canPyramid: g('Can Pyramid', TEE, 'metal', 't', 1, 2),
  jamTrio: g('Jam Trio', L_LEFT, 'glass', 't', 2, 2),
} as const satisfies Record<string, Good>;

export const GOODS = { ...BASE, ...MORE, ...DRY };
export type BaseGoodId = keyof typeof BASE;
export type MoreGoodId = keyof typeof MORE;
export type DryGoodId = keyof typeof DRY;
export type GoodId = BaseGoodId | MoreGoodId | DryGoodId;
export const GOOD_IDS = Object.keys(GOODS) as GoodId[];
export const good = (id: GoodId): Good => GOODS[id];

/** Cells after an optional quarter turn (only for plain boxes). */
export function cellsOf(id: GoodId, turned: boolean): { cells: readonly Cell[]; w: number; h: number } {
  const d = GOODS[id];
  if (!turned) return d;
  return { cells: rect(d.h, d.w), w: d.h, h: d.w };
}
export const areaOf = (id: GoodId) => GOODS[id].cells.length;
