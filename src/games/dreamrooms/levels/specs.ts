/**
 * The 100 composed Dream Rooms (20 per world, after the hand-built ones):
 * a name, a colour scheme and the furniture groups that make the room what
 * it is. The composer (compose.ts) turns each into a full layout.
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

/* ---------------- the rooms ---------------- */

type Draft = Omit<RoomSpec, 'target'>;

const W1: Draft[] = [
  {
    name: 'Sunny Nursery',
    theme: th('carpet', '#fff1d6', 'dots', '#fff6e0', '#ffd98a', { wallR: 'stripes', wallRColor: '#fff8ea', wallRColor2: '#ffe9b8' }),
    recipe: rec([bed({ stands: 1, lamp: 'starLamp', extras: ['teddy'] })], [bookcase(G.kids, { full: 3 }), rugSet({ rug: 'rugStar', n: 2 }), dresser(['giftBox', 'teddy'], 'frame')], ['catBed', 'plantBig'], PICS, G.kids),
  },
  {
    name: 'Reading Nook',
    theme: th('wood', '#d9b48f', 'stripes', '#eef3ff', '#dde6ff', { sky: 'sunset' }),
    recipe: rec([bookcase(G.books, { walls: ['L'] }), nook({ table: ['teapot'] })], [bookcase(G.books), rugSet({ rug: 'rugRound', n: 1 })], ['plantBig', 'catBed', 'floorLamp'], PICS, G.books),
  },
  {
    name: 'Little Laundry Room',
    theme: th('tile', '#eef8ff', 'tiles', '#e6f4ff', '#f6fbff', { floorColor2: '#cfe6f7' }),
    recipe: rec([basin(), line('laundry', 2)], [bookcase(G.bath, { full: 3 }), piece('sinkCounter', { prefer: 'window' })], ['plantBig', 'laundry'], ['clock', 'mirror'], G.bath),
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
    recipe: rec([line('catBed', 2), rugSet({ rug: 'rugRound', n: 3 })], [nook({ lamp: null }), line('mushroom', 2)], ['plantBig', 'flowerBucket'], PICS, G.cozy),
  },
  {
    name: 'Guest Bedroom',
    theme: th('wood', '#e7c9a5', 'damask', '#eef7ef', '#d4ecd9'),
    recipe: rec([bed({ hang: 'frame' })], [dresser(['flowerVase', 'perfume']), line('suitcase', 1)], ['plantBig', 'floorLamp'], PICS, G.cozy),
  },
  {
    name: 'Music Corner',
    theme: th('wood', '#c99b74', 'panel', '#f5e9ff', '#e7d6ff', { sky: 'sunset' }),
    recipe: rec([piano()], [nook(), harp(), dresser(['recordPlayer', 'speaker'], 'frame')], ['plantBig', 'floorLamp'], PICS, G.music),
  },
  {
    name: 'Craft Room',
    theme: th('wood', '#f0d8b8', 'dots', '#fff8ef', '#ffd6c2'),
    recipe: rec([desk(['paintSet', 'jars', 'penCup']), solo('easel')], [bookcase(G.art, { full: 3 }), rugSet({ rug: 'rugRound', n: 1 })], ['plantBig', 'flowerBucket'], PICS, G.art),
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
    name: 'Mint Bathroom',
    theme: th('tile', '#effaf6', 'tiles', '#dff5ee', '#f2fbf8', { floorColor2: '#c8eadf' }),
    recipe: rec([bath(), basin()], [piece('toilet'), line('laundry', 1)], ['plantBig', 'laundry'], ['mirror', 'clock'], G.bath),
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
    recipe: rec([bed({ stands: 1, lamp: 'moonLamp', extras: ['teddy'] })], [rugSet({ rug: 'rugStar', n: 2, mid: 'beachBall' }), bookcase(G.kids, { full: 3 })], ['catBed', 'plantBig'], PICS, G.kids),
  },
  {
    name: 'Plant Room',
    theme: th('tile', '#f4efe6', 'leaves', '#f1f9ee', '#c6e6bd', { floorColor2: '#e2d6c2' }),
    recipe: rec([line('plantBig', 2), line('flowerBucket', 2)], [dresser(['plantSmall', 'cactus', 'bonsai'], 'frame'), solo('palm'), nook({ lamp: null })], ['flowerBucket', 'plantBig'], PICS, G.flowers),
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
  {
    name: 'Starry Bedroom',
    theme: th('carpet', '#d9dcff', 'stars', '#e9e8ff', '#bdb8ff', { sky: 'night' }),
    windows: 'round',
    recipe: rec([bed({ lamp: 'starLamp', extras: ['teddy'], hang: 'frame' })], [wardrobe(), rugSet({ rug: 'rugStar', n: 1 }), solo('telescope')], ['catBed', 'floorLamp'], PICS, G.stars),
  },
];

const W2: Draft[] = [
  {
    name: 'Tea Shop',
    theme: th('wood', '#d8b48e', 'stripes', '#f3f9ee', '#dcefd0'),
    recipe: rec([counter(['teapot', 'jars']), cafe(['teaSet', 'cupcakes']), cafe(['teapot', 'mug'])], [display(G.tea), bookcase(G.tea)], ['plantBig', 'flowerBucket'], SHOP, G.tea),
  },
  {
    name: 'Candy Shop',
    theme: th('checker', '#fff0f6', 'stripes', '#ffe3ef', '#ffc8dd', { floorColor2: '#ffd1e3' }),
    recipe: rec([counter(['giftBox', 'jars']), display(G.sweets)], [display(G.sweets), bookcase(G.sweets), showcase('roundTable', G.sweets)], ['flowerBucket', 'plantBig'], SHOP, G.sweets),
  },
  {
    name: 'Pottery Studio',
    theme: th('stone', '#e7ddd2', 'brick', '#f4e7da', '#e2c9b2'),
    recipe: rec([desk(['jars', 'plates', 'penCup'], 'any'), bookcase(['plates', 'jars', 'teapot', 'mug', 'flowerVase'])], [cafe(['plates', 'mug']), solo('easel'), bookcase(['plates', 'jars', 'teapot', 'mug'])], ['plantBig', 'flowerBucket'], PICS, ['plates', 'jars', 'teapot', 'mug']),
  },
  {
    name: 'Toy Store',
    theme: th('carpet', '#e8f4ff', 'dots', '#fff7e6', '#ffcf8a'),
    recipe: rec([counter(['teddy', 'giftBox']), bookcase(G.toys), lowSet({ seat: 'pouf', rug: 'rugStar', top: ['teddy', 'giftBox'] }), showcase('roundTable', G.toys), solo('easel')], [display(G.toys), bookcase(G.toys)], ['beachBall', 'plantBig'], SHOP, G.toys),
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
    recipe: rec([counter(['globe']), bookcase(G.antique)], [showcase('roundTable', G.antique), bookcase(G.antique), nook({ table: ['teapot'] }), solo('telescope'), line('candelabra', 1)], ['floorLamp', 'plantBig'], ['clock', 'frame', 'frameTall', 'mirror'], G.antique),
  },
  {
    name: 'Plant Nursery',
    theme: th('tile', '#eef6e6', 'leaves', '#f2faee', '#bfe3b1', { floorColor2: '#d6e8c4' }),
    windows: 'arch',
    recipe: rec([line('flowerBucket', 3), counter(['plantSmall'])], [line('plantBig', 2), bookcase(G.flowers), solo('palm'), showcase('roundTable', G.flowers)], ['flowerBucket', 'plantBig'], SHOP, G.flowers),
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
    name: 'Perfume Shop',
    theme: th('marble', '#fff4f9', 'damask', '#fbeaf6', '#efc9e3'),
    recipe: rec([display(['perfume', 'flowerVase', 'jewelryBox']), counter(['perfume'])], [vanity(), display(['perfume', 'giftBox', 'candles']), bookcase(['perfume', 'giftBox', 'candles', 'flowerVase'])], ['flowerBucket', 'plantBig'], ['mirror', 'frameTall', 'clock'], ['perfume', 'giftBox', 'candles']),
  },
  {
    name: 'Cupcake Café',
    theme: th('checker', '#fff6fb', 'dots', '#fff0f6', '#ffbfd8', { floorColor2: '#ffd9e8' }),
    recipe: rec([display(['cupcakes', 'cakeStand', 'macarons']), cafe(['cupcakes', 'mug'])], [kitchen({ units: ['counter', 'counter'], goods: G.sweets, cabinets: false }), cafe(['cakeStand', 'teaSet'])], ['flowerBucket', 'plantBig'], SHOP, G.sweets),
  },
  {
    name: 'Music Shop',
    theme: th('wood', '#c49a74', 'panel', '#f6ecdf', '#e6d2ba'),
    recipe: rec([piano(), counter(['speaker'])], [harp(), bookcase(G.music), nook({ table: ['recordPlayer'] })], ['floorLamp', 'plantBig'], SHOP, G.music),
  },
  {
    name: 'Stationery Shop',
    theme: th('wood', '#e6cfae', 'stripes', '#f5f8ff', '#dde6fb'),
    recipe: rec([counter(['penCup']), bookcase(G.office)], [showcase('roundTable', ['books', 'bookStack', 'penCup', 'paintSet', 'globe']), bookcase(G.art), desk(['penCup', 'paintSet', 'books'], 'any'), display(['books', 'bookStack', 'penCup'])], ['plantBig', 'floorLamp'], SHOP, G.office),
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
  {
    name: 'Gift Shop',
    theme: th('carpet', '#fff2e2', 'hearts', '#fff5f0', '#ffd2c4'),
    recipe: rec([counter(['giftBox']), bookcase(['giftBox', 'teddy', 'candles', 'duck', 'books'])], [bookcase(['giftBox', 'candles', 'mug', 'teddy']), display(['giftBox', 'teddy', 'candles']), rugSet({ rug: 'rugRound', n: 1 })], ['flowerBucket', 'plantBig'], SHOP, ['giftBox', 'candles', 'teddy']),
  },
  {
    name: 'Little Library',
    theme: th('wood', '#c39a72', 'damask', '#f3ead9', '#dfcda9', { sky: 'sunset' }),
    recipe: rec([bookcase(G.books, { ladder: true }), bookcase(G.books)], [bookcase(G.books), nook(), cafe(['books', 'deskLamp']), rugSet({ rug: 'rugRound', n: 1 })], ['floorLamp', 'plantBig', 'catBed'], PICS, G.books),
  },
];

const W3: Draft[] = [
  {
    name: 'Lake Cottage',
    theme: th('wood', '#d6b08a', 'wood', '#eedcc4', '#dfc6a6', { sky: 'dawn' }),
    recipe: rec([bed({ hang: 'frame', extras: ['blanket'] }), fireplace()], [nook(), cafe(['teapot', 'mug']), bookcase(G.cozy)], ['floorLamp', 'plantBig', 'catBed'], PICS, G.cozy),
  },
  {
    name: 'Ski Lodge',
    theme: th('wood', '#b78a66', 'wood', '#e7cfb3', '#d2b08e', { sky: 'night' }),
    recipe: rec([fireplace(['lantern', 'candles'], 'rugRect'), lounge({ top: ['mug', 'candles'] })], [bed({ extras: ['blanket'] }), line('suitcase', 2), nook({ table: ['mug'] }), cafe(['teapot', 'mug'])], ['floorLamp', 'plantBig'], PICS, G.winter),
  },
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
    name: 'Venetian Palazzo',
    theme: th('marble', '#f4ece2', 'damask', '#f5e2d2', '#e3bfa1', { sky: 'sunset' }),
    windows: 'arch',
    recipe: rec([bed({ kind: 'bigBed', hang: 'frame' }), vanity()], [piano(), dining({ top: ['cakeStand', 'teaSet'] }), line('candelabra', 2)], ['plantBig', 'floorLamp'], ['mirror', 'frame', 'frameTall'], G.royal),
  },
  {
    name: 'Seaside Café',
    theme: th('wood', '#efe0c8', 'stripes', '#eaf7fb', '#c7e7ef'),
    recipe: rec([kitchen({ units: ['counter', 'counter', 'stove'], goods: G.coffee }), cafe(['iceCreams', 'mug'])], [cafe(['cupcakes', 'mug']), cafe(['teaSet']), display(G.bakery), line('surfboard', 1)], ['palm', 'flowerBucket'], SHOP, G.beach),
  },
  {
    name: 'Houseboat Cabin',
    theme: th('wood', '#c9a27c', 'wood', '#eadbc5', '#d8bf9e', { sky: 'dawn' }),
    windows: 'round',
    recipe: rec([bed({ stands: 1 }), kitchen({ units: ['counter', 'stove'] })], [lowSet({ seat: 'pouf', top: ['teapot', 'fruitBowl'] }), bookcase(G.sea), nook()], ['plantBig', 'catBed'], PICS, G.sea),
  },
  {
    name: 'Cruise Ship Cabin',
    theme: th('carpet', '#e2ecf7', 'stripes', '#f5f9ff', '#d5e5f7'),
    windows: 'round',
    recipe: rec([bed({ kind: 'bigBed', hang: 'frame' }), vanity()], [nook(), line('suitcase', 2), lounge({ table: 'lowTable', rug: null })], ['plantBig', 'floorLamp'], PICS, G.beach),
  },
  {
    name: 'Paris Hotel Room',
    theme: th('wood', '#d8b18c', 'panel', '#fdf1f2', '#f3d6db', { sky: 'sunset' }),
    windows: 'arch',
    recipe: rec([bed({ kind: 'bigBed', hang: 'frame' }), dresser(['eiffel', 'flowerVase'])], [vanity(), cafe(['macarons', 'teaSet']), nook(), line('suitcase', 1)], ['plantBig', 'floorLamp'], ['mirror', 'frameTall', 'clock'], G.paris),
  },
  {
    name: 'Alpine Chalet',
    theme: th('wood', '#b58660', 'wood', '#ead2b6', '#d4b08a', { sky: 'dawn' }),
    recipe: rec([fireplace(['lantern', 'candles']), dining({ top: ['teapot', 'breadBasket', 'mug'] })], [bed({ extras: ['blanket'] }), lounge({ top: ['mug', 'candles'] }), bookcase(G.winter)], ['floorLamp', 'plantBig'], PICS, G.winter),
  },
  {
    name: 'Country Farmhouse',
    theme: th('wood', '#d5b08a', 'stripes', '#fff8ea', '#f3dfbd', { sky: 'dawn' }),
    recipe: rec([kitchen({ units: ['counter', 'stove', 'sinkCounter', 'counter'] }), dining({ top: ['breadBasket', 'fruitBowl', 'teapot'] })], [fridge(), dresser(['plates', 'jars']), line('flowerBucket', 2)], ['plantBig', 'catBed'], PICS, G.kitchen),
  },
  {
    name: 'Desert Riad',
    theme: th('tile', '#f6e2c6', 'tiles', '#f7e6d0', '#e6a979', { floorColor2: '#d98e5f', sky: 'sunset' }),
    windows: 'arch',
    recipe: rec([fountain({ at: [0.55, 0.55] }), lowSet({ seat: 'pouf', sides: 'lr', top: ['teaSet', 'lantern'] })], [bed({ hang: 'frameTall' }), solo('palm'), line('paperLantern', 2)], ['palm', 'flowerBucket'], PICS, ['lantern', 'teapot', 'candles', 'jars']),
  },
  {
    name: 'Bali Spa Retreat',
    theme: th('wood', '#c8a47e', 'leaves', '#f3f7ec', '#bcd9ae', { sky: 'sunset' }),
    recipe: rec([bath(), loungers({ top: ['teaSet'] })], [basin(['bottles', 'candles']), line('plantBig', 2), lowSet({ seat: 'zabuton', top: ['candles', 'teapot'] }), solo('palm')], ['plantBig', 'palm'], ['mirror', 'frame'], ['candles', 'towels', 'bottles', 'plantSmall']),
  },
  {
    name: 'Overwater Bungalow',
    theme: th('water', '#9ed8e6', 'waves', '#eefbff', '#bfe9f3', { floorColor2: '#6fc3d8' }),
    recipe: rec([bed({ kind: 'bigBed' }), loungers({ top: ['iceCreams'] })], [lounge({ cushions: ['cushion', 'heartCushion'] }), dresser(['shells', 'plantSmall', 'candles'], 'mirror'), cafe(['fruitBowl', 'iceCreams']), solo('hammockChair'), line('surfboard', 1), solo('palm')], ['palm', 'plantBig'], PICS, G.beach),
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
    name: 'Nordic Cabin',
    theme: th('wood', '#e9d6bc', 'wood', '#f4ebde', '#e3d3bd', { sky: 'night' }),
    recipe: rec([bed({ extras: ['blanket'], hang: 'frame' }), fireplace(['lantern', 'candles'])], [nook(), bookcase(G.winter), lowSet({ seat: 'pouf', top: ['mug', 'candles'] })], ['plantBig', 'floorLamp', 'catBed'], PICS, G.winter),
  },
  {
    name: 'Hot Spring Inn',
    theme: th('tatami', '#e6ddb0', 'shoji', '#faf4e6', '#e4d6b6'),
    windows: 'round',
    recipe: rec([lowSet({ seat: 'zabuton', sides: 'lrtb', rug: null, top: ['teaSet', 'teapot'] }), bath()], [bed({ stands: 1, lamp: 'candles' }), line('paperLantern', 3), dresser(['bonsai', 'teapot'], 'frameTall'), bookcase(G.japan, { full: 3 })], ['paperLantern', 'plantBig'], ['frameTall', 'clock'], G.japan, { rug: null }),
  },
  {
    name: 'Safari Lodge',
    theme: th('wood', '#b58a61', 'leaves', '#f3ecd9', '#cfc08f', { sky: 'sunset' }),
    recipe: rec([bed({ kind: 'bigBed', hang: 'frame' }), desk(['globe', 'books', 'lantern'], 'any')], [nook(), bookcase(['globe', 'books', 'lantern', 'plantSmall', 'bookStack']), dresser(['lantern', 'plantSmall'], 'frame'), lowSet({ table: 'coffeeTable', seat: 'pouf', top: ['teaSet', 'lantern'] }), solo('telescope'), line('plantBig', 2), line('suitcase', 1)], ['plantBig', 'palm'], PICS, ['globe', 'books', 'lantern', 'plantSmall']),
  },
  {
    name: 'Surf Shack',
    theme: th('wood', '#e6cda6', 'stripes', '#e9f8f6', '#b9e6df'),
    recipe: rec([line('surfboard', 3), bed({ stands: 1 })], [lounge({ table: 'lowTable', top: ['iceCreams', 'shells'] }), cafe(['iceCreams', 'mug']), solo('palm')], ['palm', 'beachBall', 'catBed'], PICS, G.beach),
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
    recipe: rec([fountain({ at: [0.55, 0.55] }), line('jellyLamp', 2)], [bookcase(['crystals', 'crystalBall', 'potions', 'candles']), line('treasureChest', 2), lowSet({ seat: 'pouf', top: ['crystals', 'crystalBall'] }), bed({ kind: 'shellBed', stands: 0 })], ['jellyLamp', 'coral'], PICS, ['crystals', 'crystalBall', 'potions']),
  },
  {
    name: 'Mushroom Cottage',
    theme: th('grass', '#bfe3a4', 'leaves', '#f6f1df', '#d9e8b6'),
    windows: 'round',
    recipe: rec([bed({ extras: ['teddy'], hang: 'frame' }), line('mushroom', 3)], [kitchen({ units: ['counter', 'stove'] }), cafe(['teapot', 'cupcakes']), line('flowerBucket', 3), rugSet({ rug: 'rugRound', seat: 'mushroom', n: 2 })], ['mushroom', 'flowerBucket', 'plantBig'], PICS, G.flowers),
  },
  {
    name: 'Mermaid Grotto',
    theme: th('sand', '#f1dfb8', 'waves', '#bfe6f2', '#7cc6de', { sky: 'underwater' }),
    windows: 'round',
    recipe: rec([bed({ kind: 'shellBed', stands: 0, pillows: ['pillow', 'heartCushion'] }), line('coral', 3)], [line('treasureChest', 1), line('jellyLamp', 2), vanity(['shells', 'jewelryBox']), fountain(), bookcase(G.sea)], ['coral', 'jellyLamp'], ['mirror', 'frame'], G.sea),
  },
  {
    name: 'Star Nursery',
    theme: th('carpet', '#dcd9ff', 'stars', '#e8e5ff', '#b8b0ff', { sky: 'night' }),
    windows: 'round',
    recipe: rec([bed({ stands: 2, lamp: 'moonLamp', standTop: ['starLamp'], extras: ['teddy'] }), solo('telescope')], [rugSet({ rug: 'rugStar', n: 3 }), bookcase(G.stars), dresser(['starLamp', 'teddy'], 'frame'), nook({ lamp: null })], ['catBed', 'floorLamp'], PICS, G.stars),
  },
  {
    name: 'Candy Castle',
    theme: th('checker', '#ffeaf4', 'hearts', '#ffe8f2', '#ffb8d4', { floorColor2: '#ffc9df' }),
    windows: 'arch',
    recipe: rec([throne({ flank: 'flowerBucket' }), display(G.sweets)], [display(['cakeStand', 'macarons', 'giftBox']), dining({ top: ['cakeStand', 'cupcakes', 'macarons'] }), bookcase(G.sweets), line('mushroom', 2)], ['flowerBucket', 'plantBig'], PICS, G.sweets),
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
  {
    name: 'Snow Globe Cottage',
    theme: th('wood', '#e2c9a8', 'dots', '#eef6ff', '#cfe2fb', { sky: 'night' }),
    windows: 'round',
    recipe: rec([fireplace(['lantern', 'candles'], 'rugRect'), bed({ extras: ['blanket', 'teddy'], hang: 'frame' })], [nook({ table: ['mug'] }), cafe(['teapot', 'cupcakes']), bookcase(G.winter), line('suitcase', 1)], ['floorLamp', 'plantBig', 'catBed'], PICS, G.winter),
  },
  {
    name: "Fortune Teller's Parlour",
    theme: th('carpet', '#6b4a8e', 'damask', '#4a3266', '#6b4a8e', { sky: 'night' }),
    recipe: rec([lowSet({ seat: 'pouf', sides: 'lrb', top: ['crystalBall', 'candles'] }), bookcase(G.magic)], [line('candelabra', 2), dresser(['potions', 'crystals'], 'mirror'), solo('magicBook'), line('treasureChest', 1)], ['candelabra', 'magicBook'], ['mirror', 'frameTall', 'clock'], G.magic),
  },
  {
    name: 'Midnight Garden',
    theme: th('grass', '#7fbf86', 'leaves', '#2f4a5c', '#3f6b6a', { sky: 'night' }),
    windows: 'arch',
    recipe: rec([fountain(), line('flowerBucket', 3)], [line('plantBig', 2), line('paperLantern', 3), solo('palm'), lowSet({ seat: 'pouf', top: ['lantern', 'teaSet'] }), cafe(['lantern', 'teapot']), bookcase(['lantern', 'candles', 'plantSmall', 'bonsai', 'flowerVase']), nook({ lamp: null, table: ['lantern'] }), line('mushroom', 2)], ['paperLantern', 'flowerBucket', 'plantBig'], ['frame', 'clock'], ['lantern', 'candles', 'plantSmall', 'flowerVase', 'bonsai']),
  },
  {
    name: 'Lantern Hall',
    theme: th('wood', '#c58e62', 'shoji', '#fbeedd', '#f1cfa6', { sky: 'sunset' }),
    recipe: rec([line('paperLantern', 4), lowSet({ seat: 'zabuton', sides: 'lrtb', rug: null, top: ['teaSet', 'lantern'] })], [line('paperLantern', 3), dresser(['bonsai', 'lantern'], 'frameTall'), bookcase(G.japan), harp()], ['paperLantern', 'plantBig'], ['frameTall', 'frame'], G.japan, { rug: null }),
  },
  {
    name: 'Coral Ballroom',
    theme: th('sand', '#f6e3c2', 'waves', '#d7f1f6', '#9cd7e6', { sky: 'underwater' }),
    windows: 'round',
    recipe: rec([fountain(), piano(['shells', 'candles'])], [harp(), bookcase(G.sea), dresser(['shells', 'jewelryBox', 'candles'], 'mirror'), line('coral', 3), line('jellyLamp', 2), dining({ top: ['cakeStand', 'shells'] }), cafe(['shells', 'teaSet'])], ['coral', 'jellyLamp'], ['mirror', 'frame'], G.sea),
  },
  {
    name: 'Starlight Music Room',
    theme: th('wood', '#a98a70', 'stars', '#3b3468', '#5b4fa0', { sky: 'night' }),
    recipe: rec([piano(['starLamp', 'candles']), harp()], [nook({ table: ['recordPlayer'] }), bookcase(G.music), bookcase(G.stars), dresser(['recordPlayer', 'speaker'], 'frame'), lounge({ top: ['candles', 'teaSet'] }), cafe(['starLamp', 'mug']), rugSet({ rug: 'rugStar', n: 2 })], ['floorLamp', 'plantBig'], PICS, G.music),
  },
  {
    name: 'Secret Garden Library',
    theme: th('wood', '#b88f69', 'leaves', '#eef4e2', '#c2d9a4', { sky: 'dawn' }),
    windows: 'arch',
    recipe: rec([bookcase(G.books, { ladder: true }), fountain({ flowers: 2 })], [bookcase(G.books), bookcase(G.flowers), nook(), line('plantBig', 2), cafe(['books', 'teapot'])], ['plantBig', 'flowerBucket'], PICS, G.books),
  },
  {
    name: 'Fairy Tea Party',
    theme: th('grass', '#cdeeb0', 'dots', '#fff6fb', '#ffd3ea'),
    windows: 'arch',
    recipe: rec([dining({ top: ['teaSet', 'cakeStand', 'cupcakes'], rug: 'rugRect' }), line('mushroom', 3)], [line('flowerBucket', 3), display(G.tea), bookcase(G.tea), solo('hammockChair')], ['mushroom', 'flowerBucket'], PICS, G.tea),
  },
  {
    name: 'Moon Bunny Burrow',
    theme: th('carpet', '#efe6da', 'dots', '#f7efe4', '#e5d2bd', { sky: 'night' }),
    windows: 'round',
    recipe: rec([bed({ lamp: 'moonLamp', extras: ['teddy', 'blanket'] }), rugSet({ rug: 'rugRound', n: 3 })], [bed({ stands: 0, extras: ['teddy'] }), bookcase(G.stars), bookcase(G.kids), dresser(['moonLamp', 'teddy', 'books'], 'frame'), cafe(['teapot', 'cupcakes']), line('mushroom', 2), nook({ lamp: null, table: ['moonLamp'] })], ['catBed', 'floorLamp'], PICS, G.stars),
  },
  {
    name: 'Sky Pirate Cabin',
    theme: th('wood', '#a77a55', 'wood', '#d9b88f', '#c29a6e', { sky: 'sunset' }),
    windows: 'round',
    recipe: rec([desk(['globe', 'books', 'lantern'], 'any'), line('treasureChest', 2)], [solo('telescope'), bed({ stands: 1, lamp: 'lantern' }), bookcase(G.antique), bookcase(G.treasure), dresser(['globe', 'lantern', 'jewelryBox'], 'frame'), line('suitcase', 2), cafe(['lantern', 'mug']), dining({ table: 'diningTable', sides: 'lr', top: ['globe', 'books', 'lantern'] })], ['treasureChest', 'floorLamp'], ['clock', 'frame'], G.antique),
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
    recipe: rec([bath(), loungers({ top: ['teaSet'] })], [bath(), basin(['bottles', 'candles']), basin(['toothCup', 'perfume']), line('plantBig', 2), loungers({ top: ['fruitBowl'] }), bookcase(G.bath), fountain({ flowers: 2 })], ['plantBig', 'palm', 'laundry'], ['mirror', 'frame', 'clock'], ['towels', 'bottles', 'candles', 'plantSmall', 'perfume']),
  },
  {
    name: 'Celebrity Closet',
    theme: th('carpet', '#ffe9f1', 'panel', '#fff2f6', '#ffdbe8'),
    recipe: rec([wardrobe(), bookcase(G.fashion)], [showcase('roundTable', G.fashion), lowSet({ table: 'coffeeTable', top: ['perfume', 'handbag'] }), wardrobe(), bookcase(G.fashion), bookcase(G.fashion), vanity(), display(G.fashion), line('dressForm', 2), dresser(['handbag', 'shoes', 'perfume'])], ['plantBig', 'floorLamp'], ['mirror', 'frameTall', 'clock'], G.fashion),
  },
  {
    name: 'Concert Hall',
    theme: th('wood', '#b7875f', 'panel', '#6e2f4a', '#8b3c5e', { sky: 'night' }),
    windows: 'none',
    // the stage is on the right wall: the seats face it
    recipe: rec([piece('piano', { top: ['candles', 'flowerVase'], seat: 'stool', hang: 'frame', walls: ['R'], prefer: 'middle' }), piece('harp', { walls: ['R'] }), cinema(2, 4)], [line('candelabra', 2), bookcase(G.music), dresser(['speaker', 'recordPlayer'], 'frame')], ['candelabra', 'plantBig', 'floorLamp'], ['frame', 'frameTall', 'clock'], G.music),
  },
  {
    name: 'Grand Library',
    theme: th('wood', '#9c7353', 'damask', '#efe0c6', '#d6bb8f', { sky: 'sunset' }),
    windows: 'arch',
    recipe: rec([bookcase(G.books, { ladder: true }), bookcase(G.books)], [bookcase(G.books), bookcase(G.books, { ladder: true }), bookcase(G.antique), fireplace(['globe', 'candles']), nook(), nook({ lamp: null }), dining({ table: 'diningTable', sides: 'lr', top: ['books', 'deskLamp', 'globe'] }), solo('telescope')], ['floorLamp', 'plantBig', 'catBed'], PICS, G.books),
  },
  {
    name: 'Glamour Salon',
    theme: th('marble', '#fdf2f6', 'damask', '#fff0f5', '#f5c8da'),
    recipe: rec([vanity(), vanity(['perfume', 'flowerVase'])], [showcase('roundTable', ['perfume', 'flowerVase', 'jewelryBox', 'giftBox']), lowSet({ seat: 'pouf', sides: 'lrb', top: ['macarons', 'teaSet'] }), vanity(['jewelryBox', 'perfume']), lounge({ top: ['macarons', 'teaSet'] }), display(G.fashion), bookcase(G.fashion), dresser(['perfume', 'flowerVase', 'giftBox'])], ['plantBig', 'flowerBucket'], ['mirror', 'frameTall', 'clock'], G.fashion),
  },
  {
    name: 'Winter Palace',
    theme: th('marble', '#eef5ff', 'damask', '#eef4ff', '#c8daf7', { sky: 'night' }),
    windows: 'arch',
    recipe: rec([throne({ flank: 'candelabra' }), fireplace(['candles', 'lantern'], 'rugRect')], [bed({ kind: 'bigBed', extras: ['blanket'] }), dining({ top: ['teaSet', 'cakeStand'] }), line('candelabra', 2), bookcase(G.winter), lounge({ top: ['mug', 'candles'] }), vanity(['crystals', 'perfume'])], ['candelabra', 'plantBig'], ['mirror', 'frame', 'frameTall'], G.winter),
  },
  {
    name: 'Royal Tea Salon',
    theme: th('wood', '#cfa77f', 'stripes', '#f4fbf3', '#d3ecd2', { sky: 'dawn' }),
    windows: 'arch',
    recipe: rec([dining({ top: ['teaSet', 'cakeStand', 'macarons'] }), display(G.tea)], [cafe(['teapot', 'cupcakes']), cafe(['teaSet']), display(G.bakery), bookcase(G.tea), piano(['flowerVase', 'candles']), lounge({ top: ['teaSet', 'macarons'] })], ['flowerBucket', 'plantBig'], ['mirror', 'frame', 'clock'], G.tea),
  },
  {
    name: "Art Collector's Loft",
    theme: th('wood', '#d9c3a5', 'brick', '#f1e6dc', '#d9c1ad', { sky: 'sunset' }),
    recipe: rec([solo('easel', { at: [0.35, 0.55] }), lounge({ top: ['books', 'candles'] })], [solo('easel', { at: [0.75, 0.45] }), showcase('roundTable', ['eiffel', 'globe', 'crystals', 'bonsai']), bookcase(G.art), bookcase(G.books), desk(['paintSet', 'jars', 'deskLamp'], 'any'), line('plantBig', 2), nook()], ['plantBig', 'floorLamp'], ['frame', 'frameTall', 'frame'], G.art),
  },
  {
    name: 'Starlit Banquet Hall',
    theme: th('marble', '#efe6f7', 'stars', '#2f2a55', '#5b4f9a', { sky: 'night' }),
    windows: 'arch',
    recipe: rec([dining({ top: ['cakeStand', 'plates', 'plates', 'fruitBowl'], at: [0.5, 0.42] }), dining({ top: ['teaSet', 'macarons', 'candles'], at: [0.55, 0.78] })], [line('candelabra', 3), display(G.bakery), kitchen({ units: ['counter', 'counter'], goods: G.bakery, cabinets: false }), line('candelabra', 2), piano()], ['candelabra', 'plantBig'], ['frame', 'frameTall', 'clock'], G.bakery),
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
    name: 'Moonlit Conservatory',
    theme: th('tile', '#e8f1e4', 'leaves', '#24384a', '#3b6157', { floorColor2: '#c9dcc1', sky: 'night' }),
    windows: 'arch',
    recipe: rec([fountain(), line('plantBig', 3), bookcase(G.flowers)], [bookcase(G.flowers), dresser(['plantSmall', 'bonsai', 'flowerVase'], 'frame'), cafe(['teapot', 'flowerVase']), line('flowerBucket', 3), solo('palm'), piano(['moonLamp', 'flowerVase']), nook({ table: ['teapot'] }), solo('telescope'), line('paperLantern', 3), lowSet({ seat: 'pouf', top: ['teaSet', 'lantern'] })], ['plantBig', 'flowerBucket', 'paperLantern'], ['frame', 'clock'], G.flowers),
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
    name: 'Cat Kingdom Throne Room',
    theme: th('carpet', '#e9dcff', 'damask', '#f3ecff', '#d2c0f5'),
    windows: 'arch',
    recipe: rec([throne({ flank: 'candelabra' }), line('catBed', 3)], [rugSet({ rug: 'rugRound', n: 3 }), rugSet({ rug: 'rugStar', seat: 'pouf', n: 2 }), line('catBed', 2), bookcase(G.royal), line('mushroom', 2), dining({ top: ['cakeStand', 'teaSet'] })], ['catBed', 'plantBig'], ['frame', 'frameTall', 'mirror'], G.royal),
  },
  {
    name: 'Sweet Dreams Penthouse',
    theme: th('marble', '#f6f0ff', 'panel', '#f1e9fd', '#e1d3fa', { sky: 'night' }),
    recipe: rec([bed({ kind: 'bigBed', hang: 'frame', extras: ['teddy', 'blanket'] }), tvStand(), couch({ kind: 'cloudSofa' })], [vanity(), wardrobe(), dining({ table: 'roundTable', sides: 'lrtb', top: ['macarons', 'teaSet'] }), piano(), bookcase(G.cozy), line('plantBig', 2)], ['plantBig', 'floorLamp', 'catBed'], ['mirror', 'frame', 'frameTall', 'clock'], G.cozy),
  },
  {
    name: 'Dream Gallery',
    theme: th('wood', '#e6d6c0', 'plain', '#fcfaf6', '#f1ebe1', { wallR: 'panel', wallRColor: '#f8f3ec', wallRColor2: '#efe6d8', sky: 'sunset' }),
    windows: 'arch',
    recipe: rec([solo('easel', { at: [0.3, 0.45] }), showcase('roundTable', ['eiffel', 'globe', 'crystals', 'crownCushion'])], [solo('easel', { at: [0.8, 0.5] }), showcase('roundTable', ['jewelryBox', 'bonsai', 'crystalBall']), rugSet({ rug: 'rugRect', n: 2 }), fountain(), line('plantBig', 2), harp(), bookcase(G.art)], ['plantBig', 'floorLamp'], ['frame', 'frameTall', 'frame', 'frameTall'], G.art),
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

export const COMPOSED: RoomSpec[][] = [W1, W2, W3, W4, W5].map((list, w) =>
  list.map((d, k) => {
    const [a, b] = TARGETS[w];
    return { ...d, target: Math.round(a + ((b - a) * k) / (list.length - 1)) };
  }),
);
