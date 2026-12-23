/**
 * The composed Dream Rooms: a name, a colour scheme and the furniture groups
 * that make the room what it is. The composer (compose.ts) turns each into a
 * full layout; what else may stand there is on the room's list in stock.ts.
 */
import type { RoomTheme } from '../roomDef';
import type { FloorStyle, SkyStyle, WallStyle } from '../textures';
import type { ModFn, Recipe, RoomSpec, Spec } from './compose';
import { bed, bookcase, cinema, couch, dining, fountain, kitchen, line, lounge, loungers, lowSet, nook, piece, rugSet, showcase, solo, throne, tvStand } from './modules';

/* ---------------- colours ---------------- */

const shade = (hex: string, f: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
};

function th(floor: FloorStyle, floorColor: string, wall: WallStyle, wallColor: string, wallColor2: string, o: Partial<RoomTheme> & { sky?: SkyStyle } = {}): RoomTheme {
  return { floor, floorColor, floorColor2: o.floorColor2 ?? shade(floorColor, 0.88), wall, wallColor, wallColor2, trim: '#fffaf3', base: shade(floorColor, 0.86), sky: 'day', ...o };
}

/* ---------------- goods for shelves and counters ---------------- */

const G = {
  books: ['books', 'bookStack', 'books', 'globe', 'plantSmall', 'candles'],
  bath: ['towels', 'duck', 'bottles', 'toothCup', 'plantSmall', 'towels'],
  kitchen: ['jars', 'teapot', 'plates', 'mug', 'fruitBowl', 'breadBasket'],
  cozy: ['plantSmall', 'candles', 'books', 'teddy', 'mug', 'cactus', 'bookStack'],
  kids: ['teddy', 'giftBox', 'duck', 'books', 'starLamp', 'bookStack'],
  bakery: ['croissants', 'breadBasket', 'cakeStand', 'cupcakes', 'macarons', 'jars'],
  sweets: ['macarons', 'cupcakes', 'giftBox', 'jars', 'cakeStand'],
  tea: ['teapot', 'teaSet', 'mug', 'jars', 'cakeStand', 'cupcakes'],
  flowers: ['flowerVase', 'plantSmall', 'cactus', 'bonsai', 'plantSmall'],
  fashion: ['handbag', 'shoes', 'perfume', 'jewelryBox', 'giftBox'],
  music: ['recordPlayer', 'speaker', 'books', 'filmReels', 'bookStack'],
  toys: ['teddy', 'giftBox', 'duck', 'books', 'teddy'],
  antique: ['globe', 'lantern', 'teapot', 'books', 'candles', 'eiffel', 'jewelryBox'],
  art: ['paintSet', 'jars', 'penCup', 'books', 'plantSmall'],
  beach: ['shells', 'plantSmall', 'iceCreams', 'duck', 'candles'],
  magic: ['potions', 'crystalBall', 'crystals', 'books', 'candles', 'bookStack'],
  sea: ['shells', 'potions', 'crystals', 'candles', 'jewelryBox'],
  stars: ['starLamp', 'moonLamp', 'globe', 'books', 'crystalBall'],
  royal: ['crownCushion', 'jewelryBox', 'perfume', 'candles', 'flowerVase', 'giftBox'],
  coffee: ['coffeeMachine', 'mug', 'croissants', 'jars', 'breadBasket'],
  japan: ['bonsai', 'teapot', 'teaSet', 'candles', 'books'],
  winter: ['lantern', 'candles', 'mug', 'teapot', 'books'],
  paris: ['eiffel', 'macarons', 'perfume', 'flowerVase', 'books'],
  office: ['laptop', 'penCup', 'books', 'bookStack', 'mug', 'plantSmall'],
  treasure: ['jewelryBox', 'crownCushion', 'giftBox', 'crystals', 'potions'],
  cinema: ['popcorn', 'filmReels', 'projector', 'speaker'],
} satisfies Record<string, Spec[]>;

const rec = (must: ModFn[], opt: ModFn[], fill: string[], decor: string[], goods: Spec[], extra: Partial<Recipe> = {}): Recipe => ({ must, opt, fill, decor, goods, ...extra });

const PICS = ['frame', 'frameTall', 'clock'];
const SHOP = ['menuBoard', 'frame', 'clock'];

/* ---------------- shared furniture groups ---------------- */

const desk = (top: Spec[] = ['laptop', 'deskLamp', 'penCup'], prefer: 'window' | 'any' = 'window') => piece('desk', { top, seat: 'chair', prefer, hang: 'frame' });
const dresser = (top: Spec[], hang = 'mirror') => piece('dresser', { top, hang });
const vanity = (top: Spec[] = ['perfume', 'jewelryBox']) => piece('vanity', { top, seat: 'pouf' });
const piano = (top: Spec[] = ['candles', 'flowerVase']) => piece('piano', { top, seat: 'stool', hang: 'frame' });
const fireplace = (top: Spec[] = ['lantern', 'candles', 'plantSmall'], mat?: string) => piece('fireplace', { top, hang: 'frame', mat, walls: ['L', 'R'] });
const counter = (top: Spec[]) => piece('shopCounter', { top: ['cashRegister', ...top] });
const display = (goods: Spec[]) => (c: Parameters<ModFn>[0]) => piece('displayCase', { top: c.some(goods, 3) })(c);
const bath = () => piece('bathtub', { mat: 'bathMat', prefer: 'window' });
const basin = (top: Spec[] = ['toothCup', 'bottles']) => piece('washbasin', { top, hang: 'mirror' });
const cafe = (top: Spec[]) => dining({ table: 'roundTable', sides: 'lr', top });
const wardrobe = () => piece('wardrobe', { prefer: 'corner' });
const fridge = () => piece('fridge', { prefer: 'corner' });
const harp = () => piece('harp', { prefer: 'any' });
/** a tall shop shelf with three things on every board */
const aisle = (goods: Spec[], o: { prefer?: 'corner' | 'any' } = {}) => (c: Parameters<ModFn>[0]) => piece('shopShelf', { levels: [0, 1, 2, 3].map(() => c.some(goods, 3)), prefer: o.prefer ?? 'corner' })(c);

/* ---------------- the rooms ---------------- */

type Draft = Omit<RoomSpec, 'target'>;

const W1: Draft[] = [
  {
    name: 'Sunny Nursery',
    theme: th('carpet', '#fff1d6', 'dots', '#fff6e0', '#ffd98a', { wallR: 'stripes', wallRColor: '#fff8ea', wallRColor2: '#ffe9b8' }),
    recipe: rec([bed({ stands: 1, lamp: 'starLamp', extras: ['teddy'] })], [rugSet({ rug: 'rugStar', n: 1 }), bookcase(G.kids, { full: 3 }), dresser(['giftBox', 'teddy'], 'frame')], ['catBed', 'plantBig'], PICS, G.kids),
  },
  {
    name: 'Breakfast Corner',
    theme: th('checker', '#fff3e3', 'tiles', '#fff4dc', '#ffe6b3', { floorColor2: '#f6d3b8', sky: 'dawn' }),
    recipe: rec([kitchen({ units: ['counter', 'stove', 'counter'], goods: G.bakery }), cafe(['croissants', 'mug'])], [fridge()], ['plantBig', 'flowerBucket'], PICS, G.kitchen),
  },
  {
    name: 'Tea Room',
    theme: th('tatami', '#e9e2b8', 'shoji', '#fbf6e9', '#e8dcc0'),
    windows: 'round',
    recipe: rec([lowSet({ seat: 'zabuton', sides: 'lrtb', rug: null, top: ['teaSet', 'teapot'] })], [dresser(['bonsai', 'teapot'], 'frameTall'), line('paperLantern', 2), bookcase(G.japan, { full: 2 })], ['paperLantern', 'plantBig'], ['frameTall', 'clock'], G.japan, { rug: null }),
  },
  {
    name: 'Cat Lounge',
    theme: th('carpet', '#ffe6ee', 'hearts', '#fff0f4', '#ffc6d6'),
    recipe: rec([line('catTree', 1), line('catBed', 2), rugSet({ rug: 'rugRound', n: 3 })], [nook({ lamp: null }), line('scratchPost', 1)], ['plantBig', 'catBed'], PICS, G.cozy),
  },
  {
    name: 'Music Corner',
    theme: th('wood', '#c99b74', 'panel', '#f5e9ff', '#e7d6ff', { sky: 'sunset' }),
    recipe: rec([piano()], [nook(), harp(), dresser(['recordPlayer', 'speaker'], 'frame')], ['plantBig', 'floorLamp'], PICS, G.music),
  },
  {
    name: 'Home Office',
    theme: th('carpet', '#dfe8f2', 'panel', '#f4f7fb', '#e3ebf5'),
    recipe: rec([desk()], [bookcase(G.office), nook({ lamp: null })], ['plantBig', 'floorLamp'], PICS, G.office),
  },
  {
    name: 'Sunroom',
    theme: th('tile', '#fbf3e2', 'leaves', '#f3fbef', '#bfe3b4', { floorColor2: '#efdcbc' }),
    windows: 'arch',
    windowCount: 2,
    recipe: rec([nook({ lamp: null, table: ['teapot'] }), line('plantBig', 2)], [solo('hammockChair'), line('flowerBucket', 2), rugSet({ rug: 'rugRound', n: 1 })], ['flowerBucket', 'palm'], PICS, G.flowers),
  },
  {
    name: 'Attic Hideaway',
    theme: th('wood', '#d1a47c', 'wood', '#e8cba6', '#d9b48c', { sky: 'night' }),
    windows: 'round',
    recipe: rec([bed({ stands: 0, extras: ['teddy', 'blanket'] }), solo('telescope')], [line('suitcase', 2), bookcase(G.stars, { full: 3 })], ['floorLamp', 'catBed'], PICS, G.stars),
  },
  {
    name: 'Game Room',
    theme: th('carpet', '#e4dcff', 'stars', '#efeaff', '#cbbcff', { sky: 'night' }),
    recipe: rec([tvStand(), couch()], [line('floorLamp', 1)], ['plantBig', 'catBed'], PICS, G.cinema),
  },
  {
    name: 'Dining Room',
    theme: th('wood', '#caa07c', 'damask', '#fff1e2', '#f5d9bd', { sky: 'sunset' }),
    recipe: rec([dining({ top: ['cakeStand', 'plates', 'fruitBowl'] })], [dresser(['teaSet', 'candles'], 'frame')], ['plantBig', 'floorLamp'], PICS, G.tea),
  },
  {
    name: 'Pastel Kids Room',
    theme: th('carpet', '#e8f6ff', 'stripes', '#fdeefe', '#e9dcff'),
    recipe: rec([bed({ stands: 1, lamp: 'moonLamp', extras: ['teddy'] })], [rugSet({ rug: 'rugStar', n: 1 }), bookcase(G.kids, { full: 3 })], ['catBed', 'plantBig'], PICS, G.kids),
  },
  {
    name: 'Cottage Kitchen',
    theme: th('checker', '#fff7ec', 'brick', '#f6e3d1', '#e9c9ad', { floorColor2: '#e7c8a8', sky: 'dawn' }),
    recipe: rec([kitchen({ units: ['counter', 'stove', 'sinkCounter'] })], [fridge(), cafe(['breadBasket', 'mug'])], ['plantBig', 'flowerBucket'], PICS, G.kitchen),
  },
  {
    name: 'Movie Night Den',
    theme: th('carpet', '#d8d0f0', 'panel', '#e7e0fa', '#d6cbf4', { sky: 'night' }),
    recipe: rec([tvStand(), couch({ top: ['popcorn', 'candles'] })], [rugSet({ rug: 'rugRound', n: 1 })], ['floorLamp', 'plantBig', 'catBed'], PICS, G.cinema),
  },
];

const W2: Draft[] = [
  {
    name: 'Little Supermarket',
    theme: th('tile', '#f2fbf4', 'stripes', '#eefaf0', '#c9ecd2', { floorColor2: '#d5efdc' }),
    windows: 'none',
    recipe: rec(
      [counter(['gCandy', 'gChocolate']), aisle(['gPasta', 'gFlour', 'gRice', 'gTin', 'gSoup', 'gCereal'])],
      [aisle(['gMilk', 'gJuice', 'gWater', 'gYoghurt', 'gCheese']), line('fruitStall', 1, { prefer: 'any' }), piece('iceCreamFreezer'), aisle(['gCrisps', 'gBiscuits', 'gJam', 'gHoney', 'gCoffee']), piece('fridge', { prefer: 'corner' })],
      ['shoppingCart', 'plantBig', 'crate'],
      SHOP,
      ['gJam', 'gHoney', 'gTin'],
      { rug: null },
    ),
  },
  {
    name: 'Pet Shop',
    theme: th('wood', '#e9d2ae', 'dots', '#eef9f6', '#a9dccd'),
    windowCount: 1,
    recipe: rec(
      [counter(['jars', 'yarn']), aisle(['gTin', 'fishBowl', 'yarn', 'jars']), line('petFood', 2), line('catTree', 1), line('parrotStand', 1)],
      [aisle(['gTin', 'yarn', 'fishBowl', 'terrarium']), line('catHouse', 1), rugSet({ rug: 'rugRound', n: 1 }), line('birdCage', 1), line('catBed', 2)],
      ['petFood', 'scratchPost', 'plantBig'],
      SHOP,
      ['fishBowl', 'yarn', 'jars'],
    ),
  },
  {
    name: 'Candy Shop',
    theme: th('checker', '#fff0f6', 'stripes', '#ffe3ef', '#ffc8dd', { floorColor2: '#ffd1e3' }),
    recipe: rec([counter(['giftBox', 'jars']), display(G.sweets)], [display(G.sweets), bookcase(G.sweets), showcase('roundTable', G.sweets)], ['flowerBucket', 'plantBig'], SHOP, G.sweets),
  },
  {
    name: 'Toy Store',
    theme: th('carpet', '#e8f4ff', 'dots', '#fff7e6', '#ffcf8a'),
    recipe: rec([counter(['teddy', 'giftBox']), bookcase(G.toys), lowSet({ seat: 'pouf', rug: 'rugStar', top: ['teddy', 'giftBox'] }), showcase('roundTable', G.toys)], [display(G.toys), bookcase(G.toys)], ['beachBall', 'plantBig'], SHOP, G.toys),
  },
  {
    name: 'Record Store',
    theme: th('checker', '#f1ecff', 'panel', '#2f2a4a', '#3d3660', { floorColor2: '#d9d0f5', sky: 'night' }),
    recipe: rec([counter(['recordPlayer']), bookcase(G.music)], [bookcase(G.music), nook({ table: ['speaker'] }), dresser(['recordPlayer', 'speaker'], 'frame')], ['floorLamp', 'plantBig'], SHOP, G.music),
  },
  {
    name: 'Handbag Boutique',
    theme: th('marble', '#fbf2f4', 'damask', '#ffeef3', '#f6cfdc'),
    recipe: rec([display(G.fashion), line('dressForm', 2)], [vanity(), counter(['handbag']), bookcase(G.fashion)], ['plantBig', 'floorLamp'], ['mirror', 'frameTall', 'clock'], G.fashion),
  },
  {
    name: 'Antique Shop',
    theme: th('wood', '#b98a63', 'damask', '#f2e3cc', '#dcc29e', { sky: 'sunset' }),
    recipe: rec([counter(['globe']), bookcase(G.antique)], [showcase('roundTable', G.antique), bookcase(G.antique), nook({ table: ['teapot'] }), line('telescope', 1), line('candelabra', 1)], ['floorLamp', 'plantBig'], ['clock', 'frame', 'frameTall', 'mirror'], G.antique),
  },
  {
    name: 'Pâtisserie',
    theme: th('checker', '#fff8ef', 'stripes', '#ffeef1', '#ffd3dc', { floorColor2: '#f3d9c5' }),
    recipe: rec([display(G.bakery), counter(['cakeStand'])], [display(G.bakery), cafe(['macarons', 'teaSet']), cafe(['cupcakes', 'mug'])], ['flowerBucket', 'plantBig'], SHOP, G.bakery),
  },
  {
    name: 'Coffee Roastery',
    theme: th('wood', '#a77c5c', 'brick', '#e9d3bf', '#cfa98a', { sky: 'dawn' }),
    recipe: rec([kitchen({ units: ['counter', 'counter'], goods: G.coffee, cabinets: false }), cafe(['mug', 'croissants'])], [cafe(['mug', 'breadBasket']), bookcase(G.coffee), counter(['mug'])], ['plantBig', 'floorLamp'], SHOP, G.coffee),
  },
  {
    name: 'Art Gallery',
    theme: th('wood', '#e9dccb', 'plain', '#fbfaf7', '#f1ede6', { wallR: 'plain', wallRColor: '#f7f4ee' }),
    recipe: rec([solo('easel', { at: [0.4, 0.5] }), showcase('roundTable', ['eiffel', 'globe', 'crystals', 'bonsai'])], [solo('easel', { at: [0.75, 0.75] }), rugSet({ rug: 'rugRect', n: 2 }), line('plantBig', 1)], ['plantBig', 'floorLamp'], ['frame', 'frameTall', 'frame'], G.art),
  },
  {
    name: 'Cupcake Café',
    theme: th('checker', '#fff6fb', 'dots', '#fff0f6', '#ffbfd8', { floorColor2: '#ffd9e8' }),
    recipe: rec([display(['cupcakes', 'cakeStand', 'macarons']), cafe(['cupcakes', 'mug'])], [kitchen({ units: ['counter', 'counter'], goods: G.sweets, cabinets: false }), cafe(['cakeStand', 'teaSet'])], ['flowerBucket', 'plantBig'], SHOP, G.sweets),
  },
  {
    name: 'Bridal Boutique',
    theme: th('marble', '#fffaf8', 'damask', '#fff6f2', '#f3dcd4'),
    recipe: rec([line('dressForm', 3), vanity()], [dresser(['flowerVase', 'giftBox']), lowSet({ table: 'coffeeTable', top: ['macarons', 'teaSet'], rug: 'rugRound' })], ['flowerBucket', 'plantBig'], ['mirror', 'frameTall', 'clock'], G.fashion),
  },
  {
    name: 'Chocolate Shop',
    theme: th('wood', '#8f6248', 'stripes', '#f5e6dc', '#e2c2ad', { sky: 'sunset' }),
    recipe: rec([display(['giftBox', 'macarons', 'cakeStand']), counter(['giftBox'])], [display(G.sweets), bookcase(G.sweets), cafe(['cakeStand', 'mug'])], ['flowerBucket', 'plantBig'], SHOP, G.sweets),
  },
  {
    name: 'Jewellery Store',
    theme: th('marble', '#f6f1ff', 'damask', '#f2ecff', '#d7cbf6', { sky: 'night' }),
    recipe: rec([display(['jewelryBox', 'perfume', 'crownCushion']), counter(['jewelryBox'])], [display(['jewelryBox', 'giftBox', 'crystals']), vanity(['jewelryBox', 'perfume']), showcase('roundTable', ['jewelryBox', 'perfume', 'crownCushion', 'giftBox']), bookcase(G.royal), line('candelabra', 1)], ['plantBig', 'floorLamp'], ['mirror', 'frameTall', 'clock'], G.royal),
  },
];

const W3: Draft[] = [
  {
    name: 'Lighthouse Room',
    theme: th('wood', '#e3cba9', 'waves', '#eef8ff', '#c9e6f7', { sky: 'sunset' }),
    windows: 'round',
    recipe: rec([bed({ stands: 1, extras: ['blanket'] }), solo('telescope')], [desk(['globe', 'books', 'deskLamp']), bookcase(G.sea), rugSet({ rug: 'rugRound', n: 1 }), line('surfboard', 1)], ['floorLamp', 'catBed'], PICS, G.sea),
  },
  {
    name: 'Greek Island Villa',
    theme: th('tile', '#fbfbff', 'plain', '#f7fbff', '#e1effb', { floorColor2: '#cfe2f5', wallR: 'waves', wallRColor: '#eef7ff', wallRColor2: '#9fc9ef' }),
    windows: 'arch',
    recipe: rec([bed({ hang: 'frame' }), lounge({ cushions: ['cushion', 'cushion'] })], [dining({ table: 'roundTable', sides: 'lrtb', top: ['fruitBowl', 'teaSet'] }), line('flowerBucket', 2), dresser(['flowerVase', 'shells'])], ['plantBig', 'flowerBucket'], PICS, G.beach),
  },
  {
    name: 'Seaside Café',
    theme: th('wood', '#efe0c8', 'stripes', '#eaf7fb', '#c7e7ef'),
    recipe: rec([kitchen({ units: ['counter', 'counter', 'stove'], goods: G.coffee }), cafe(['iceCreams', 'mug'])], [cafe(['cupcakes', 'mug']), cafe(['teaSet']), display(G.bakery), line('surfboard', 1)], ['palm', 'flowerBucket'], SHOP, G.beach),
  },
  {
    name: 'Alpine Chalet',
    theme: th('wood', '#b58660', 'wood', '#ead2b6', '#d4b08a', { sky: 'dawn' }),
    recipe: rec([fireplace(['lantern', 'candles']), dining({ top: ['teapot', 'breadBasket', 'mug'] })], [bed({ extras: ['blanket'] }), lounge({ top: ['mug', 'candles'] }), bookcase(G.winter)], ['floorLamp', 'plantBig'], PICS, G.winter),
  },
  {
    name: 'Desert Riad',
    theme: th('tile', '#f6e2c6', 'tiles', '#f7e6d0', '#e6a979', { floorColor2: '#d98e5f', sky: 'sunset' }),
    windows: 'arch',
    recipe: rec([fountain({ at: [0.55, 0.55] }), lowSet({ seat: 'pouf', sides: 'lr', top: ['teaSet', 'lantern'] })], [bed({ hang: 'frameTall' }), line('palm', 1), line('clayPots', 2)], ['palm', 'flowerBucket'], PICS, ['lantern', 'teapot', 'candles', 'jars']),
  },
  {
    name: 'Overwater Bungalow',
    theme: th('water', '#9ed8e6', 'waves', '#eefbff', '#bfe9f3', { floorColor2: '#6fc3d8' }),
    recipe: rec([bed({ kind: 'bigBed' }), loungers({ top: ['iceCreams'] })], [lounge({ cushions: ['cushion', 'heartCushion'] }), dresser(['shells', 'plantSmall', 'candles'], 'mirror'), cafe(['fruitBowl', 'iceCreams']), line('hammockChair', 1), line('surfboard', 1), line('palm', 1)], ['palm', 'plantBig'], PICS, G.beach),
  },
  {
    name: 'Castle Guest Room',
    theme: th('stone', '#cfc6bc', 'brick', '#e3dbd2', '#c9bcae', { sky: 'night' }),
    windows: 'arch',
    recipe: rec([bed({ kind: 'bigBed', hang: 'frameTall' }), fireplace(['candles', 'lantern'])], [wardrobe(), line('candelabra', 2), vanity()], ['floorLamp', 'plantBig'], ['frame', 'frameTall', 'mirror'], G.royal),
  },
  {
    name: 'Tuscan Villa Kitchen',
    theme: th('tile', '#f3d9b8', 'brick', '#f6e4cc', '#e2bc92', { floorColor2: '#d99d6c', sky: 'sunset' }),
    recipe: rec([kitchen({ units: ['counter', 'stove', 'sinkCounter', 'counter', 'counter'] }), dining({ top: ['breadBasket', 'fruitBowl', 'plates'] })], [fridge(), dresser(['teapot', 'plates']), line('plantBig', 1)], ['plantBig', 'flowerBucket'], PICS, G.kitchen),
  },
  {
    name: 'Hot Spring Inn',
    theme: th('tatami', '#e6ddb0', 'shoji', '#faf4e6', '#e4d6b6'),
    windows: 'round',
    recipe: rec([lowSet({ seat: 'zabuton', sides: 'lrtb', rug: null, top: ['teaSet', 'teapot'] }), bath()], [bed({ stands: 1, lamp: 'candles' }), line('paperLantern', 3), dresser(['bonsai', 'teapot'], 'frameTall'), bookcase(G.japan, { full: 3 })], ['paperLantern', 'plantBig'], ['frameTall', 'clock'], G.japan, { rug: null }),
  },
];

const W4: Draft[] = [
  {
    name: "Wizard's Study",
    theme: th('stone', '#b9aecb', 'damask', '#3a2f5c', '#4b3d73', { sky: 'night' }),
    recipe: rec([desk(['crystalBall', 'books', 'candles'], 'any'), bookcase(G.magic)], [bookcase(G.magic, { ladder: true }), fireplace(['potions', 'candles']), solo('magicBook'), solo('telescope'), line('candelabra', 2), nook()], ['candelabra', 'magicBook', 'floorLamp'], PICS, G.magic),
  },
  {
    name: 'Potion Shop',
    theme: th('wood', '#9e7b62', 'brick', '#5b4a6e', '#6f5b86', { sky: 'night' }),
    recipe: rec([counter(['potions', 'crystalBall']), bookcase(G.magic)], [display(['potions', 'crystals', 'crystalBall']), bookcase(G.magic), line('treasureChest', 1), solo('magicBook'), cafe(['potions', 'candles'])], ['candelabra', 'magicBook', 'plantBig'], SHOP, G.magic),
  },
  {
    name: 'Crystal Cave',
    theme: th('stone', '#8f86b8', 'stars', '#4a3f7a', '#7b6bc4', { sky: 'night' }),
    windows: 'round',
    recipe: rec([fountain({ at: [0.55, 0.55] }), line('jellyLamp', 2)], [bookcase(['crystals', 'crystalBall', 'potions', 'candles']), line('treasureChest', 2), lowSet({ seat: 'pouf', top: ['crystals', 'crystalBall'] }), line('fossil', 1), line('starShard', 2)], ['jellyLamp', 'rocks'], PICS, ['crystals', 'crystalBall', 'potions']),
  },
  {
    name: 'Mermaid Grotto',
    theme: th('sand', '#f1dfb8', 'waves', '#bfe6f2', '#7cc6de', { sky: 'underwater' }),
    windows: 'round',
    recipe: rec([bed({ kind: 'shellBed', stands: 0, pillows: ['pillow', 'heartCushion'] }), line('coral', 3)], [line('treasureChest', 1), line('jellyLamp', 2), vanity(['shells', 'jewelryBox']), fountain(), bookcase(G.sea)], ['coral', 'jellyLamp'], ['mirror', 'frame'], G.sea),
  },
  {
    name: 'Candy Castle',
    theme: th('checker', '#ffeaf4', 'hearts', '#ffe8f2', '#ffb8d4', { floorColor2: '#ffc9df' }),
    windows: 'arch',
    recipe: rec([throne({ flank: 'flowerBucket' }), display(G.sweets)], [display(['cakeStand', 'macarons', 'giftBox']), dining({ top: ['cakeStand', 'cupcakes', 'macarons'] }), bookcase(G.sweets), line('lollipopTree', 2, { mix: true }), line('cupcakeTower', 1)], ['jellyBeans', 'gummyBear'], PICS, G.sweets),
  },
  {
    name: 'Ice Palace',
    theme: th('marble', '#eaf6ff', 'stars', '#eef8ff', '#c4e4fb', { sky: 'night' }),
    windows: 'arch',
    recipe: rec([throne({ flank: 'candelabra' }), fountain()], [bed({ kind: 'bigBed' }), bookcase(['crystals', 'crystalBall', 'candles', 'books']), line('candelabra', 2), vanity(['crystals', 'perfume'])], ['candelabra', 'jellyLamp'], ['mirror', 'frameTall', 'clock'], ['crystals', 'crystalBall', 'candles']),
  },
  {
    name: "Dragon's Treasure Room",
    theme: th('stone', '#a9978a', 'brick', '#7a5a4a', '#94705c', { sky: 'night' }),
    recipe: rec([line('treasureChest', 3), throne({ flank: 'candelabra' })], [bookcase(G.treasure), display(G.treasure), line('candelabra', 2), lowSet({ seat: 'pouf', top: ['crownCushion', 'jewelryBox'] })], ['treasureChest', 'candelabra'], ['frame', 'frameTall'], G.treasure),
  },
  {
    name: 'Rainbow Bakery',
    theme: th('checker', '#fff8e8', 'stripes', '#fff0e0', '#ffd0a8', { floorColor2: '#ffd9c2' }),
    recipe: rec([display(G.bakery), kitchen({ units: ['counter', 'stove', 'counter'], goods: G.bakery })], [display(G.bakery), counter(['cakeStand']), cafe(['cupcakes', 'teaSet']), cafe(['macarons', 'mug']), bookcase(G.bakery)], ['flowerBucket', 'plantBig'], SHOP, G.bakery),
  },
];

const W5: Draft[] = [
  {
    name: 'Grand Ballroom',
    theme: th('marble', '#f7efe4', 'damask', '#fbf0e3', '#ead2b3', { sky: 'night' }),
    windows: 'arch',
    recipe: rec([fountain(), piano(['candles', 'flowerVase'])], [harp(), line('candelabra', 3), dining({ top: ['cakeStand', 'macarons', 'teaSet'] }), line('candelabra', 2), throne({ flank: 'flowerBucket' }), bookcase(G.royal)], ['candelabra', 'plantBig', 'flowerBucket'], ['mirror', 'frame', 'frameTall', 'clock'], G.royal),
  },
  {
    name: 'Royal Bedroom Suite',
    theme: th('carpet', '#f6e2ef', 'damask', '#fbeaf2', '#ecc3d8'),
    windows: 'arch',
    recipe: rec([bed({ kind: 'bigBed', hang: 'frame', extras: ['crownCushion', 'teddy'], pillows: ['pillow', 'heartCushion', 'pillow'] }), vanity(['perfume', 'jewelryBox'])], [wardrobe(), wardrobe(), lounge({ cushions: ['cushion', 'heartCushion', 'cushion'], top: ['macarons', 'teaSet'] }), dresser(['flowerVase', 'perfume', 'jewelryBox']), line('candelabra', 2), bookcase(G.royal), rugSet({ rug: 'rugRound', n: 2 })], ['plantBig', 'floorLamp', 'catBed'], ['mirror', 'frame', 'frameTall', 'clock'], G.royal),
  },
  {
    name: 'Fashion Atelier',
    theme: th('wood', '#e4cdb0', 'stripes', '#fff5f3', '#f6d9d3'),
    recipe: rec([line('dressForm', 3), desk(['paintSet', 'penCup', 'books'], 'window')], [showcase('roundTable', G.fashion), lowSet({ table: 'coffeeTable', top: ['macarons', 'perfume'] }), line('dressForm', 2), vanity(), bookcase(G.fashion), bookcase(G.fashion), display(G.fashion), wardrobe()], ['plantBig', 'floorLamp'], ['mirror', 'frameTall', 'clock'], G.fashion),
  },
  {
    name: 'Spa Palace',
    theme: th('marble', '#f2f8f6', 'tiles', '#e8f6f2', '#f8fdfb', { floorColor2: '#cde8df' }),
    windows: 'arch',
    recipe: rec([bath(), loungers({ top: ['teaSet'] })], [bath(), basin(['bottles', 'candles']), basin(['toothCup', 'perfume']), line('plantBig', 2), bookcase(G.bath), bookcase(G.bath), loungers({ top: ['fruitBowl'] }), fountain({ flowers: 2 })], ['plantBig', 'palm', 'laundry'], ['mirror', 'frame', 'clock'], ['towels', 'bottles', 'candles', 'plantSmall', 'perfume']),
  },
  {
    name: 'Concert Hall',
    theme: th('wood', '#b7875f', 'panel', '#6e2f4a', '#8b3c5e', { sky: 'night' }),
    windows: 'none',
    // the stage is on the right wall: the seats face it
    recipe: rec([piece('piano', { top: ['candles', 'flowerVase'], seat: 'stool', hang: 'frame', walls: ['R'], prefer: 'middle' }), piece('harp', { walls: ['R'] }), cinema(2, 4)], [bookcase(G.music), bookcase(G.music), counter(['goblet', 'champagne']), dresser(['speaker', 'recordPlayer'], 'frame'), line('candelabra', 2)], ['candelabra', 'plantBig', 'floorLamp'], ['frame', 'frameTall', 'clock'], G.music),
  },
  {
    name: 'Grand Library',
    theme: th('wood', '#9c7353', 'damask', '#efe0c6', '#d6bb8f', { sky: 'sunset' }),
    windows: 'arch',
    recipe: rec([bookcase(G.books, { ladder: true }), bookcase(G.books)], [bookcase(G.books), bookcase(G.books, { ladder: true }), bookcase(G.antique), fireplace(['globe', 'candles']), nook(), nook({ lamp: null }), dining({ table: 'diningTable', sides: 'lr', top: ['books', 'deskLamp', 'globe'] }), solo('telescope')], ['floorLamp', 'plantBig', 'catBed'], PICS, G.books),
  },
  {
    name: 'Royal Tea Salon',
    theme: th('wood', '#cfa77f', 'stripes', '#f4fbf3', '#d3ecd2', { sky: 'dawn' }),
    windows: 'arch',
    recipe: rec([dining({ top: ['teaSet', 'cakeStand', 'macarons'] }), display(G.tea)], [cafe(['teapot', 'cupcakes']), cafe(['teaSet']), display(G.bakery), bookcase(G.tea), piano(['flowerVase', 'candles']), lounge({ top: ['teaSet', 'macarons'] })], ['flowerBucket', 'plantBig'], ['mirror', 'frame', 'clock'], G.tea),
  },
  {
    name: 'Golden Bathhouse',
    theme: th('marble', '#fbf3df', 'tiles', '#f8ecd0', '#e9cf94', { floorColor2: '#e5cf98', sky: 'sunset' }),
    windows: 'arch',
    recipe: rec([bath(), fountain()], [bath(), basin(['bottles', 'perfume']), basin(['toothCup', 'candles']), line('plantBig', 2), loungers({ top: ['fruitBowl'] }), bookcase(G.bath), line('candelabra', 2)], ['plantBig', 'palm', 'laundry'], ['mirror', 'frame', 'clock'], ['towels', 'bottles', 'candles', 'perfume', 'duck']),
  },
  {
    name: 'Dream Nursery Suite',
    theme: th('carpet', '#fff1e6', 'dots', '#fff7ee', '#ffd8bd'),
    recipe: rec([bed({ stands: 2, lamp: 'starLamp', standTop: ['moonLamp'], extras: ['teddy', 'blanket'] }), rugSet({ rug: 'rugStar', n: 3, mid: 'beachBall' })], [bed({ stands: 1, lamp: 'moonLamp', extras: ['teddy'] }), bookcase(G.kids), bookcase(G.toys), dresser(['teddy', 'giftBox', 'starLamp'], 'frame'), nook({ table: ['books'] }), solo('hammockChair'), wardrobe()], ['catBed', 'plantBig', 'floorLamp'], PICS, G.kids),
  },
  {
    name: 'Pastry Palace',
    theme: th('checker', '#fff6ec', 'damask', '#fff2e6', '#f6d2b0', { floorColor2: '#f3cfb0' }),
    windows: 'arch',
    recipe: rec([display(G.bakery), kitchen({ units: ['counter', 'stove', 'counter', 'counter'], goods: G.bakery })], [display(G.bakery), display(G.sweets), counter(['cakeStand']), cafe(['macarons', 'teaSet']), cafe(['cupcakes', 'mug']), dining({ top: ['cakeStand', 'cupcakes', 'macarons'] }), bookcase(G.bakery)], ['flowerBucket', 'plantBig'], SHOP, G.bakery),
  },
  {
    name: 'Jewel Vault',
    theme: th('marble', '#efe9fb', 'damask', '#3e2f63', '#5a4790', { sky: 'night' }),
    windows: 'none',
    recipe: rec([display(G.treasure), line('treasureChest', 3)], [showcase('roundTable', G.treasure), showcase('roundTable', G.royal), lowSet({ table: 'coffeeTable', seat: 'pouf', top: ['crownCushion', 'jewelryBox'] }), display(G.royal), display(['jewelryBox', 'crownCushion', 'crystals']), bookcase(G.treasure), throne({ flank: 'candelabra' }), line('candelabra', 2), vanity(['jewelryBox', 'perfume'])], ['treasureChest', 'candelabra'], ['mirror', 'frame', 'frameTall'], G.treasure),
  },
  {
    name: 'Sweet Dreams Penthouse',
    theme: th('marble', '#f6f0ff', 'panel', '#f1e9fd', '#e1d3fa', { sky: 'night' }),
    recipe: rec([bed({ kind: 'bigBed', hang: 'frame', extras: ['teddy', 'blanket'] }), tvStand(), couch({ kind: 'cloudSofa' })], [vanity(), wardrobe(), dining({ table: 'roundTable', sides: 'lrtb', top: ['macarons', 'teaSet'] }), piano(), bookcase(G.cozy), line('plantBig', 2)], ['plantBig', 'floorLamp', 'catBed'], ['mirror', 'frame', 'frameTall', 'clock'], G.cozy),
  },
];

/* ---------------- targets ---------------- */

/** object counts climb through each world */
const TARGETS: [number, number][] = [
  [11, 15],
  [19, 25],
  [29, 40],
  [45, 60],
  [63, 85],
];

const ALL = new Map([W1, W2, W3, W4, W5].flat().map((d) => [d.name, d]));

/** The recipe of a composed room; `t` (0–1) is how far along its world it comes. */
export function roomSpec(name: string, world: number, t: number): RoomSpec | null {
  const d = ALL.get(name);
  const [a, b] = TARGETS[world];
  return d ? { ...d, target: Math.round(a + (b - a) * t) } : null;
}
export const composedNames = () => [...ALL.keys()];
