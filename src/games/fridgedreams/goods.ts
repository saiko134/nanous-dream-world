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
  /** fruit and vegetables: also allowed in the crisper drawer (elsewhere: soft things in the basket, plants in the crate) */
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

const L_LEFT: Cell[] = [
  [0, 0],
  [1, 0],
  [0, 1],
];
const L_RIGHT: Cell[] = [
  [0, 0],
  [1, 0],
  [1, 1],
];
const TEE: Cell[] = [
  [0, 0],
  [1, 0],
  [2, 0],
  [1, 1],
];
const BOOT: Cell[] = [
  [0, 0],
  [1, 0],
  [2, 0],
  [0, 1],
];
const BOOT_R: Cell[] = [
  [0, 0],
  [1, 0],
  [2, 0],
  [2, 1],
];
const STAIRS_L: Cell[] = [
  [0, 0],
  [1, 0],
  [2, 0],
  [0, 1],
  [1, 1],
];
/** two towers with a gap in between */
const CASTLE: Cell[] = [
  [0, 0],
  [1, 0],
  [2, 0],
  [0, 1],
  [2, 1],
];
const TALL_L: Cell[] = [
  [0, 0],
  [1, 0],
  [0, 1],
  [0, 2],
];
const TALL_R: Cell[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [1, 2],
];
const STAIRS: Cell[] = [
  [0, 0],
  [1, 0],
  [2, 0],
  [1, 1],
  [2, 1],
];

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

/** for around the house: living room, kitchen cabinets and bathroom (models in homeModels.ts) */
const HOME = {
  /* the living room */
  candle: g('Candle', [1, 1], 'glass', 't', 3, 4),
  snowglobe: g('Snow Globe', [1, 1], 'glass', '', 3, 2),
  alarm: g('Alarm Clock', [1, 1], 'metal', '', 3, 3),
  yarn: g('Ball of Yarn', [1, 1], 'soft', 'f', 3, 4),
  cactus: g('Cactus', [1, 1], 'plant', '', 3, 3),
  giftS: g('Little Gift', [1, 1], 'paper', 't', 3, 4),
  photo: g('Photo Frame', [1, 1], 'wood', '', 3, 3),
  book: g('Storybook', [1, 2], 'paper', 'tr', 3, 4),
  trophyCup: g('Trophy', [1, 2], 'metal', '', 3, 2),
  vase: g('Vase', [1, 3], 'ceramic', '', 2, 3),
  bookPile: g('Pile of Books', [2, 1], 'paper', 't', 2, 3),
  puzzle: g('Jigsaw Puzzle', [2, 1], 'paper', 'tr', 2, 3),
  blanket: g('Blanket', [2, 1], 'soft', 'tf', 2, 3),
  radio: g('Radio', [2, 1], 'plastic', 't', 2, 3),
  boardgame: g('Board Game', [3, 1], 'paper', 'tr', 1, 3),
  recordPlayer: g('Record Player', [3, 1], 'wood', 't', 1, 2),
  bookRow: g('Row of Books', [2, 2], 'paper', 't', 2, 3),
  records: g('Crate of Records', [2, 2], 'wood', '', 1, 2),
  globe: g('Globe', [2, 2], 'metal', '', 1, 1),
  cushion: g('Cushion', [2, 2], 'soft', 'f', 2, 4),
  miniTv: g('Little TV', [3, 2], 'plastic', 't', 1, 2),
  lamp: g('Table Lamp', [2, 3], 'ceramic', '', 1, 3),
  houseplant: g('House Plant', [2, 3], 'plant', '', 1, 2),
  bookStairs: g('Book Stairs', STAIRS, 'paper', 't', 2, 2),
  catBookend: g('Cat Bookend', BOOT, 'wood', 't', 2, 2),
  photoSteps: g('Gift Boxes', L_LEFT, 'paper', 't', 2, 3),
  mantelClock: g('Mantel Clock', TEE, 'wood', 't', 2, 2),
  teddy: g('Teddy Bear', [2, 2], 'soft', 'f', 1, 3),
  /* the kitchen */
  mug: g('Mug', [1, 1], 'ceramic', '', 3, 4),
  saltPepper: g('Salt & Pepper', [1, 1], 'ceramic', '', 3, 2),
  sugarPot: g('Sugar Pot', [1, 1], 'ceramic', '', 3, 3),
  napkins: g('Napkins', [1, 1], 'soft', 'tf', 3, 3),
  mitt: g('Oven Mitt', [1, 2], 'soft', 'f', 3, 3),
  pepperMill: g('Pepper Mill', [1, 2], 'wood', '', 3, 2),
  storageJar: g('Storage Jar', [1, 2], 'glass', 't', 3, 3),
  utensils: g('Pot of Spoons', [1, 2], 'ceramic', '', 3, 3),
  glassStack: g('Glasses', [1, 2], 'glass', '', 3, 2),
  paperRoll: g('Kitchen Roll', [1, 2], 'soft', 'tf', 3, 1),
  boards: g('Chopping Boards', [1, 3], 'wood', '', 3, 2),
  plates: g('Plates', [2, 1], 'ceramic', 't', 1, 3),
  bowls: g('Bowls', [2, 1], 'ceramic', 't', 1, 3),
  teaTowels: g('Tea Towels', [2, 1], 'soft', 'tf', 2, 3),
  cutlery: g('Cutlery Box', [2, 1], 'wood', 't', 1, 1),
  ovenDish: g('Oven Dish', [3, 1], 'glass', 't', 1, 3),
  rollingPin: g('Rolling Pin', [3, 1], 'wood', '', 3, 1),
  kettle: g('Kettle', [2, 2], 'metal', '', 1, 3),
  cakeStand: g('Cake Stand', [2, 2], 'glass', '', 1, 2),
  toastie: g('Toaster', [2, 2], 'metal', '', 2, 3),
  coffeeMachine: g('Coffee Maker', [2, 3], 'plastic', 't', 1, 3),
  blender: g('Blender', [1, 3], 'glass', '', 2, 3),
  casserole: g('Big Casserole', [3, 2], 'metal', 't', 1, 3),
  mixer: g('Stand Mixer', [3, 2], 'metal', '', 1, 3),
  panTower: g('Pan Tower', TEE, 'metal', 't', 1, 2),
  teaSet: g('Tea Set', L_LEFT, 'ceramic', 't', 1, 3),
  jarStairs: g('Spice Rack', STAIRS, 'wood', 't', 2, 2),
  espresso: g('Espresso Machine', TALL_L, 'metal', 't', 2, 3),
  /* the bathroom */
  soap: g('Soap', [1, 1], 'paper', 't', 3, 4),
  cream: g('Face Cream', [1, 1], 'plastic', 't', 3, 3),
  duck: g('Bath Duck', [1, 1], 'plastic', 'f', 3, 2),
  sponge: g('Sponge', [1, 1], 'soft', 'tf', 3, 3),
  perfume: g('Perfume', [1, 1], 'glass', '', 3, 4),
  cotton: g('Cotton Balls', [1, 1], 'glass', 't', 3, 1),
  shampoo: g('Shampoo', [1, 2], 'plastic', '', 3, 4),
  lotion: g('Hand Soap', [1, 2], 'plastic', '', 3, 3),
  toothbrushes: g('Toothbrushes', [1, 2], 'ceramic', '', 3, 2),
  hairspray: g('Hairspray', [1, 2], 'metal', 't', 3, 3),
  bubbleBath: g('Bubble Bath', [1, 3], 'plastic', '', 3, 3),
  towel: g('Towels', [2, 1], 'soft', 'tf', 2, 4),
  washbag: g('Wash Bag', [2, 1], 'soft', '', 2, 3),
  tissues: g('Tissues', [2, 1], 'paper', '', 2, 3),
  bathMat: g('Bath Mat', [3, 1], 'soft', 'tf', 2, 2),
  scales: g('Scales', [3, 1], 'metal', 't', 1, 2),
  toiletRolls: g('Toilet Rolls', [2, 2], 'soft', 't', 2, 1),
  towelStack: g('Towel Stack', [2, 2], 'soft', 'tf', 2, 3),
  mirror: g('Make-up Mirror', [2, 2], 'glass', '', 2, 3),
  laundry: g('Laundry Basket', [2, 3], 'wood', 't', 1, 2),
  towelStairs: g('Towel Stairs', STAIRS_L, 'soft', 'tf', 2, 2),
  soapTower: g('Soap Tower', L_RIGHT, 'paper', 't', 2, 2),
  hairdryer: g('Hairdryer', [2, 2], 'plastic', '', 1, 3),
  spaSet: g('Spa Tray', TEE, 'soft', 't', 2, 2),
} as const satisfies Record<string, Good>;

/** what the toy shop and the boutique sell (models in shopModels.ts) */
const SHOP = {
  /* toys */
  cube: g('Puzzle Cube', [1, 1], 'plastic', 't', 3, 1),
  block: g('Toy Block', [1, 1], 'wood', 't', 3, 4),
  ball: g('Ball', [1, 1], 'plastic', 'f', 3, 3),
  spinTop: g('Spinning Top', [1, 1], 'wood', '', 3, 2),
  octopus: g('Octopus', [1, 1], 'soft', 'f', 3, 3),
  robot: g('Robot', [1, 2], 'metal', '', 3, 3),
  jackBox: g('Jack in the Box', [1, 2], 'wood', '', 2, 2),
  stackRings: g('Stacking Rings', [1, 2], 'plastic', '', 3, 1),
  bunny: g('Bunny', [1, 2], 'soft', 'f', 3, 3),
  rocket: g('Rocket', [1, 3], 'metal', '', 2, 2),
  giraffe: g('Giraffe', [1, 3], 'soft', 'f', 2, 1),
  toyCar: g('Toy Car', [2, 1], 'plastic', '', 2, 3),
  crayons: g('Crayons', [2, 1], 'paper', 'tr', 2, 2),
  drum: g('Drum', [2, 1], 'wood', 't', 1, 2),
  train: g('Toy Train', [3, 1], 'wood', '', 2, 2),
  xylophone: g('Xylophone', [3, 1], 'wood', '', 1, 1),
  dino: g('Dinosaur', [2, 2], 'soft', 'f', 1, 3),
  dollhouse: g('Doll’s House', [2, 3], 'wood', '', 1, 2),
  toyChest: g('Toy Chest', [3, 2], 'wood', 't', 1, 2),
  blockTower: g('Block Tower', TEE, 'wood', 't', 2, 2),
  blockSteps: g('Block Steps', L_RIGHT, 'wood', 't', 2, 2),
  toyCastle: g('Toy Castle', CASTLE, 'wood', 't', 1, 2),
  truck: g('Toy Truck', BOOT_R, 'plastic', 't', 2, 2),
  /* fashion */
  shades: g('Sunglasses', [1, 1], 'glass', '', 3, 3),
  ringBox: g('Ring Box', [1, 1], 'paper', 't', 3, 3),
  socks: g('Socks', [1, 1], 'soft', 'tf', 3, 3),
  beanie: g('Woolly Hat', [1, 1], 'soft', 'f', 3, 3),
  bust: g('Necklace', [1, 2], 'glass', '', 2, 2),
  shopBag: g('Shopping Bag', [1, 2], 'paper', '', 3, 4),
  umbrella: g('Umbrella', [1, 3], 'soft', '', 3, 3),
  shoeBox: g('Shoe Box', [2, 1], 'paper', 'tr', 2, 4),
  sneakers: g('Sneakers', [2, 1], 'soft', '', 2, 3),
  heels: g('Party Shoes', [2, 1], 'wood', '', 2, 3),
  sweater: g('Sweaters', [2, 1], 'soft', 'tf', 2, 4),
  jeans: g('Jeans', [2, 1], 'soft', 'tf', 2, 2),
  sunHat: g('Sun Hat', [2, 1], 'soft', '', 1, 3),
  tieBox: g('Box of Ties', [3, 1], 'paper', 't', 2, 2),
  handbag: g('Handbag', [2, 2], 'soft', '', 2, 4),
  hatBox: g('Hat Box', [2, 2], 'paper', 't', 1, 3),
  boots: g('Boots', [2, 2], 'soft', '', 1, 3),
  mannequin: g('Party Dress', [2, 3], 'soft', '', 1, 3),
  suitcase: g('Suitcase', [3, 2], 'soft', 't', 1, 3),
  shoeStairs: g('Shoe Box Stairs', STAIRS_L, 'paper', 't', 2, 2),
  hatTower: g('Hat Box Tower', TEE, 'paper', 't', 2, 2),
  jewelChest: g('Jewellery Chest', TALL_R, 'wood', 't', 2, 2),
} as const satisfies Record<string, Good>;

/** what the pet shop and the garden shop sell (models in petModels.ts) */
const PETS = {
  /* for the cat, the bird and the fish */
  catTin: g('Cat Food', [1, 1], 'metal', 't', 3, 4),
  toyMouse: g('Toy Mouse', [1, 1], 'soft', 'f', 3, 3),
  bellBall: g('Bell Ball', [1, 1], 'plastic', 'f', 3, 3),
  treatJar: g('Treat Jar', [1, 1], 'glass', 't', 3, 2),
  snackBag: g('Cat Snacks', [1, 2], 'soft', '', 3, 3),
  catMilk: g('Cat Milk', [1, 2], 'paper', 'tr', 3, 2),
  feather: g('Feather Toy', [1, 3], 'soft', '', 3, 3),
  petBowl: g('Pet Bowl', [2, 1], 'ceramic', '', 2, 3),
  fishSnacks: g('Fish Biscuits', [2, 1], 'paper', 'tr', 2, 2),
  bone: g('Squeaky Bone', [2, 1], 'soft', 'f', 3, 2),
  petBed: g('Cat Bed', [3, 1], 'soft', 'f', 1, 3),
  catTunnel: g('Cat Tunnel', [3, 1], 'soft', 'f', 2, 2),
  kibble: g('Bag of Kibble', [2, 2], 'paper', 't', 2, 3),
  fishBowl: g('Fish Bowl', [2, 2], 'glass', '', 1, 2),
  catCave: g('Cat Cave', [2, 2], 'soft', 'f', 1, 3),
  aquarium: g('Aquarium', [3, 2], 'glass', 't', 1, 1),
  carrier: g('Cat Carrier', [3, 2], 'plastic', 't', 1, 3),
  scratchPost: g('Scratching Post', [2, 3], 'wood', '', 1, 3),
  birdcage: g('Birdcage', [2, 3], 'metal', '', 1, 2),
  petSteps: g('Pet Steps', STAIRS_L, 'soft', 't', 2, 2),
  tinTower: g('Tin Tower', TALL_L, 'metal', 't', 3, 2),
  /* the garden shop */
  seeds: g('Seeds', [1, 1], 'paper', 't', 3, 3),
  clayPots: g('Clay Pots', [1, 1], 'ceramic', 't', 3, 2),
  succulent: g('Succulent', [1, 1], 'plant', 'f', 3, 3),
  bulbs: g('Flower Bulbs', [1, 1], 'soft', 'f', 3, 2),
  tulips: g('Tulips', [1, 2], 'plant', 'f', 3, 4),
  gnome: g('Garden Gnome', [1, 2], 'ceramic', '', 3, 3),
  sprayer: g('Plant Sprayer', [1, 2], 'plastic', '', 3, 3),
  lantern: g('Lantern', [1, 2], 'metal', 't', 3, 3),
  orchid: g('Orchid', [1, 3], 'plant', 'f', 3, 3),
  sunflower: g('Sunflower', [1, 3], 'plant', 'f', 3, 1),
  seedTray: g('Seedlings', [2, 1], 'plant', 'f', 2, 2),
  gardenTools: g('Garden Tools', [2, 1], 'wood', 't', 2, 2),
  hose: g('Garden Hose', [2, 1], 'plastic', '', 1, 2),
  flowerBox: g('Flower Box', [3, 1], 'plant', 'f', 2, 3),
  wateringCan: g('Watering Can', [2, 2], 'metal', '', 2, 3),
  bonsai: g('Bonsai', [2, 2], 'plant', 'f', 2, 2),
  terrarium: g('Terrarium', [2, 2], 'glass', '', 1, 1),
  fern: g('Fern', [2, 2], 'plant', 'f', 1, 2),
  soilBag: g('Potting Soil', [2, 2], 'soft', 't', 2, 3),
  birdhouse: g('Birdhouse', [2, 3], 'wood', '', 2, 3),
  barrow: g('Wheelbarrow', [3, 2], 'metal', '', 1, 2),
  potPyramid: g('Pot Pyramid', TEE, 'ceramic', 't', 2, 2),
  potSteps: g('Plant Steps', STAIRS, 'wood', 't', 2, 2),
} as const satisfies Record<string, Good>;

export const GOODS = { ...BASE, ...MORE, ...DRY, ...HOME, ...SHOP, ...PETS };
export type BaseGoodId = keyof typeof BASE;
export type MoreGoodId = keyof typeof MORE;
export type DryGoodId = keyof typeof DRY;
export type HomeGoodId = keyof typeof HOME;
export type ShopGoodId = keyof typeof SHOP;
export type PetGoodId = keyof typeof PETS;
export type GoodId = BaseGoodId | MoreGoodId | DryGoodId | HomeGoodId | ShopGoodId | PetGoodId;
export const GOOD_IDS = Object.keys(GOODS) as GoodId[];
export const good = (id: GoodId): Good => GOODS[id];

/** Cells after an optional quarter turn (only for plain boxes). */
export function cellsOf(id: GoodId, turned: boolean): { cells: readonly Cell[]; w: number; h: number } {
  const d = GOODS[id];
  if (!turned) return d;
  return { cells: rect(d.h, d.w), w: d.h, h: d.w };
}
export const areaOf = (id: GoodId) => GOODS[id].cells.length;
