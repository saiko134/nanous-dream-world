/**
 * The sticker sheets of Dudley Jump: which pictures there are, how big they
 * are in the sky and where they lie. The photographer (studio.ts) fills them,
 * the game cuts from them; both use these lists.
 */
import { lay, type Box } from '../dreamwars/sheet';

/** picture dots per unit of sky (the sky is 360 units wide) */
export const DOTS = 2.3;
export const SHEET_W = 1024;

const PAD: Box = [35, -1.18, -0.82, 1.18, 0.42];
/** name: [units in the sky for one unit of the model, left, bottom, right, top]; 0,0 is what it stands on or turns around */
const LIST = {
  pad00: PAD,
  pad01: PAD,
  pad02: PAD,
  pad10: PAD,
  pad11: PAD,
  pad12: PAD,
  pad20: PAD,
  pad21: PAD,
  pad22: PAD,
  pad30: PAD,
  pad31: PAD,
  pad32: PAD,
  pad40: PAD,
  pad41: PAD,
  pad42: PAD,
  pad50: PAD,
  pad51: PAD,
  pad52: PAD,
  pad60: PAD,
  pad61: PAD,
  pad62: PAD,
  gate: [35, -5.05, -1.3, 5.05, 1.4],
  cookie: PAD,
  crumbL: [35, -1.18, -0.62, 0.32, 0.3],
  crumbR: [35, -0.32, -0.62, 1.18, 0.3],
  bubble: [35, -1.18, -1.05, 1.18, 0.32],
  blink: PAD,
  puffy: [35, -1.95, -1.0, 1.95, 0.42],
  wing: [16, -0.2, -1.0, 1.5, 1.15],
  lifter: [15, -0.75, -1.7, 0.75, 1.05],
  spring0: [15, -1.35, -0.1, 1.35, 1.1],
  spring1: [15, -1.35, -0.1, 1.35, 2.3],
  tramp: [33, -1.05, -0.12, 1.05, 0.72],
  balloon: [15, -1.2, -1.35, 1.2, 1.3],
  rocket: [15, -1.2, -1.35, 1.2, 1.35],
  shield: [15, -1.2, -1.2, 1.2, 1.2],
  magnet: [15, -1.2, -1.2, 1.2, 1.2],
  shoes: [15, -1.3, -1.2, 1.3, 1.2],
  cloud: [15, -1.35, -1.1, 1.35, 1.1],
  fish: [16, -1.4, -1.1, 1.4, 1.1],
  bunch: [26, -1.35, -2.1, 1.35, 1.75],
  jet: [24, -1.6, -1.35, 1.6, 1.35],
  cloudA: [34, -1.75, -0.85, 1.75, 1.05],
  cloudB: [34, -1.3, -0.75, 1.3, 0.95],
  twinkle: [8.5, -1.15, -1.1, 1.15, 1.15],
  bigstar: [15.5, -1.2, -1.15, 1.2, 1.2],
  bat0: [15, -2.05, -1.2, 2.05, 1.6],
  bat1: [15, -2.05, -1.5, 2.05, 1.3],
  ghost: [16, -1.35, -1.45, 1.35, 1.75],
  ufo: [21, -1.75, -1.1, 1.75, 1.5],
} satisfies Record<string, Box>;
export type SpriteName = keyof typeof LIST;
export const SPRITE_NAMES = Object.keys(LIST) as SpriteName[];
export const boxOf = (n: SpriteName) => LIST[n] as Box;
export const SHEET = lay<SpriteName>(LIST, DOTS, SHEET_W);

/** small islands that drift by, two for every world */
export const ISLE_BOX: Box = [38, -1.5, -1.35, 1.5, 2.15];
const ISLE_LIST = Object.fromEntries(
  Array.from({ length: 7 }, (_, w) => [`${w}a`, `${w}b`])
    .flat()
    .map((n) => [n, ISLE_BOX]),
) as Record<string, Box>;
export const ISLES = lay<string>(ISLE_LIST, 2, SHEET_W);

/** the place every world leads to: a picture of its own, 330 units wide */
export const LAND = { w: 580, h: 760, unit: 72, x0: -2.5, y0: -1.85, x1: 2.5, y1: 4.702 };
export const LAND_W = (LAND.x1 - LAND.x0) * LAND.unit;
export const LAND_H = (LAND.y1 - LAND.y0) * LAND.unit;

/** Dudley himself, in whatever he is wearing */
export const CAT_FRAMES = ['rise', 'rise2', 'top', 'fall', 'fall2', 'squash', 'hero', 'hero2', 'dizzy', 'throw'] as const;
export type CatFrame = (typeof CAT_FRAMES)[number];
export const CAT = { unit: 29, x0: -1.4, y0: -0.66, x1: 1.4, y1: 2.54, w: 182, h: 208, cols: 5 };
