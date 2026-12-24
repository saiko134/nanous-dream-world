/**
 * Dudley's home: what he needs, what he eats, what makes you better friends
 * and everything his four little rooms can be decorated with. Facts only; the
 * rules live in core/care.ts and the 3D house in src/home.
 */
import type { EndlessGameId, GameId } from './games';
import type { AccessoryId } from './cosmetics';
import type { FloorStyle, WallStyle } from '../games/dreamrooms/textures';

/* ---------------- what he needs ---------------- */

export type Need = 'food' | 'fun' | 'clean' | 'sleep';
export type RoomId = 'kitchen' | 'living' | 'bath' | 'bedroom' | 'garden' | 'tree';

/** the rooms from left to right, each with the need it takes care of; the last two are only for fun, and open with a house level */
export const ROOMS: { id: RoomId; need: Need | null; name: string; label: string; level?: number }[] = [
  { id: 'kitchen', need: 'food', name: 'Kitchen', label: 'Food' },
  { id: 'living', need: 'fun', name: 'Living room', label: 'Play' },
  { id: 'bath', need: 'clean', name: 'Bathroom', label: 'Wash' },
  { id: 'bedroom', need: 'sleep', name: 'Bedroom', label: 'Sleep' },
  { id: 'garden', need: null, name: 'Garden', label: 'Garden', level: 3 },
  { id: 'tree', need: null, name: 'Tree house', label: 'Tree', level: 6 },
];
export const NEEDS = ROOMS.flatMap((r) => (r.need ? [r.need] : []));

/** points that disappear in an hour (a full bar is 100) */
export const DROPS: Record<Need, number> = { food: 10, fun: 7, clean: 3, sleep: 6 };
/** it never gets worse than this: he may be hungry, but he is always fine */
export const LOWEST = 8;
/** asleep everything goes slower */
export const DREAMING = 0.35;
/** sleep that comes back in a minute of napping */
export const NAP_PER_MIN = 9;
/** below this a need asks for attention */
export const LOW = 35;
/** all four at least this high: Dudley is happy, and happy means extra coins */
export const HAPPY = 60;
export const HAPPY_COINS = 0.2;

/* ---------------- what he eats ---------------- */

export type FoodId = 'kibble' | 'milk' | 'fish' | 'chicken' | 'sushi' | 'cheese' | 'jelly' | 'popsicle' | 'cookie' | 'cake';

export interface Food {
  id: FoodId;
  name: string;
  /** a meal fills his tummy, a treat makes him smile */
  kind: 'meal' | 'treat';
  food: number;
  fun: number;
  bites: number;
  /** the game you win it in */
  from: GameId | 'gift' | null;
  sound: 'crunch' | 'soft' | 'lap' | 'ice';
  /** the colour of the crumbs */
  crumb: string;
}

export const FOODS: Food[] = [
  { id: 'kibble', name: 'Kibble', kind: 'meal', food: 14, fun: 0, bites: 3, from: null, sound: 'crunch', crumb: '#c98a4e' },
  { id: 'fish', name: 'Fresh Fish', kind: 'meal', food: 40, fun: 6, bites: 5, from: 'fridgedreams', sound: 'soft', crumb: '#8fc4ee' },
  { id: 'milk', name: 'Warm Milk', kind: 'meal', food: 24, fun: 4, bites: 5, from: 'fridgedreams', sound: 'lap', crumb: '#ffffff' },
  { id: 'chicken', name: 'Roast Chicken', kind: 'meal', food: 38, fun: 5, bites: 5, from: 'dreamrooms', sound: 'soft', crumb: '#d98a45' },
  { id: 'sushi', name: 'Sushi Block', kind: 'meal', food: 28, fun: 6, bites: 4, from: 'dreamblocks', sound: 'soft', crumb: '#ff9a78' },
  { id: 'cheese', name: 'Moon Cheese', kind: 'meal', food: 26, fun: 5, bites: 4, from: 'dreamwars', sound: 'soft', crumb: '#ffd766' },
  { id: 'cookie', name: 'Star Cookie', kind: 'treat', food: 10, fun: 14, bites: 4, from: 'dreamwars', sound: 'crunch', crumb: '#dda05e' },
  { id: 'jelly', name: 'Bouncy Jelly', kind: 'treat', food: 10, fun: 16, bites: 4, from: 'dudleyjump', sound: 'soft', crumb: '#ff7fa8' },
  { id: 'popsicle', name: 'Rainbow Ice', kind: 'treat', food: 10, fun: 16, bites: 5, from: 'colorsort', sound: 'ice', crumb: '#9fe0ff' },
  { id: 'cake', name: 'Party Cake', kind: 'treat', food: 20, fun: 26, bites: 5, from: 'gift', sound: 'soft', crumb: '#ffd3e2' },
];
export const FOOD_MAP = Object.fromEntries(FOODS.map((f) => [f.id, f])) as Record<FoodId, Food>;
/** the game that brings it home, if there is one */
export const craveGame = (id: FoodId): GameId | null => {
  const { from } = FOOD_MAP[id];
  return from === 'gift' ? null : from;
};
/** what he may have a craving for: one of the things you win by playing */
export const CRAVINGS: FoodId[] = ['fish', 'popsicle', 'chicken', 'cookie', 'jelly', 'sushi', 'milk', 'cheese'];
/** an endless run has to be a real run before there is something to bring home */
export const RUN_WORTH: Record<EndlessGameId, number> = { dreamblocks: 250, dreamwars: 900, dudleyjump: 1200 };

/* ---------------- friendship ---------------- */

/** hearts to get from one friendship level to the next; it stops growing, so that the last ones are as far apart as the ones in the middle */
export const heartsFor = (level: number) => Math.min(170, 30 + 10 * level);
export const FRIEND_TOP = 60;
export const FRIEND_TITLES: [number, string][] = [
  [1, 'New friends'],
  [3, 'Buddies'],
  [6, 'Good friends'],
  [10, 'Best friends'],
  [15, 'Family'],
  [20, 'Soulmates'],
  [25, 'Two peas in a pod'],
  [30, 'Partners in crime'],
  [35, 'Paw in hand'],
  [40, 'One heart, four paws'],
  [45, 'Together forever'],
  [50, 'A friendship of gold'],
  [55, 'Written in the stars'],
  [60, 'Dream friends'],
];
export const friendTitle = (level: number) => FRIEND_TITLES.filter(([l]) => level >= l).pop()![1];

export type ToyId = 'ball' | 'feather' | 'laser' | 'box' | 'bubbles' | 'mouse' | 'boss';
export const TOYS: { id: ToyId; name: string; level: number; hint: string }[] = [
  { id: 'ball', name: 'Yarn ball', level: 1, hint: 'Flick the ball. Dudley kicks it back!' },
  { id: 'feather', name: 'Feather', level: 2, hint: 'Wave the feather and let him catch it.' },
  { id: 'laser', name: 'Red dot', level: 4, hint: 'Move the red dot over the floor.' },
  { id: 'box', name: 'Boxes', level: 7, hint: 'Tap the box. Where is he?' },
  { id: 'bubbles', name: 'Bubbles', level: 12, hint: 'Hold and move to blow bubbles. He pops them!' },
  { id: 'mouse', name: 'Toy mouse', level: 18, hint: 'Tap the mouse to wind it up. Run, little mouse!' },
  /** not from a level: it needs a plush of a boss (src/core/plush.ts) */
  { id: 'boss', name: 'Boss battle', level: 0, hint: 'Hold: the boss comes to you. Tap him to make him jump!' },
];

/** what a level can bring: of friendship, and of the house */
export type FriendReward =
  | { kind: 'coins'; amount: number }
  | { kind: 'toy'; id: ToyId }
  | { kind: 'decor'; id: string }
  | { kind: 'food'; id: FoodId; n: number }
  | { kind: 'room'; id: RoomId }
  /** something to wear: it goes to the Locker */
  | { kind: 'wear'; id: AccessoryId };
const coins = (amount: number): FriendReward => ({ kind: 'coins', amount });
const toy = (id: ToyId): FriendReward => ({ kind: 'toy', id });
const decor = (id: string): FriendReward => ({ kind: 'decor', id });
const food = (id: FoodId, n: number): FriendReward => ({ kind: 'food', id, n });
const wear = (id: AccessoryId): FriendReward => ({ kind: 'wear', id });

/** every level has a present of its own; the great ones are on the tens */
const LEVEL_REWARDS: Record<number, FriendReward[]> = {
  2: [toy('feather')],
  3: [coins(100)],
  4: [toy('laser')],
  5: [decor('nBed-sardine')],
  6: [food('cake', 3)],
  7: [toy('box')],
  8: [decor('lSeat-yarn')],
  9: [coins(200)],
  10: [decor('bTub-gold')],
  11: [decor('lWall-paws')],
  12: [toy('bubbles')],
  13: [decor('bunny~sakura')],
  14: [coins(250), food('cake', 2)],
  15: [decor('lArt-gold'), coins(150)],
  16: [decor('nArt-wish')],
  17: [food('sushi', 6)],
  18: [toy('mouse')],
  19: [decor('luckyCat~gold')],
  20: [decor('lTree-statue'), coins(250)],
  21: [decor('kWall-fish')],
  22: [wear('friendLocket')],
  23: [decor('teddy~rainbow')],
  24: [coins(300), food('cake', 3)],
  25: [decor('hSnackBar'), coins(200)],
  26: [decor('hRugPaw~night')],
  27: [decor('whale~crystal')],
  28: [food('chicken', 10), food('milk', 10)],
  29: [decor('catHouse~choco')],
  30: [decor('hThrone'), coins(400)],
  31: [decor('nWall-rainbow')],
  32: [decor('swan~crystal')],
  33: [coins(350), food('cake', 3)],
  34: [decor('hEgg~night')],
  35: [decor('robin~gold'), coins(200)],
  36: [wear('sleepMask')],
  37: [decor('dino~jade')],
  38: [decor('hRugMoon~sakura')],
  39: [food('fish', 15), food('cake', 5)],
  40: [decor('hCarousel'), coins(500)],
  41: [decor('hedgehog~choco')],
  42: [decor('rockingHorse~rainbow')],
  43: [coins(400)],
  44: [decor('catTree~sakura')],
  45: [decor('penguin~gold'), coins(250)],
  46: [decor('nFloor-rainbow')],
  47: [decor('octopus~crystal')],
  48: [wear('chefHat')],
  49: [food('sushi', 12), food('cake', 6)],
  50: [decor('hCloudBed'), coins(600)],
  51: [decor('fox~rose')],
  52: [decor('giantYarn~rainbow')],
  53: [coins(450)],
  54: [decor('seaTurtle~jade')],
  55: [decor('unicorn~rainbow'), coins(300)],
  56: [decor('catStatue~crystal')],
  57: [food('cake', 12)],
  58: [decor('lion~gold')],
  59: [decor('musicBox~rose')],
  60: [decor('catStatue~rainbow'), coins(1500)],
};
export const friendReward = (level: number): FriendReward[] =>
  LEVEL_REWARDS[level] ?? (level % 5 === 0 ? [coins(500), food('cake', 5)] : level % 3 === 0 ? [food('cake', 4), food('sushi', 4)] : [coins(300)]);

/* ---------------- every day ---------------- */

export type CareTask = 'feed' | 'play' | 'wash' | 'nap' | 'game';
export const CARE_TASKS: { id: CareTask; text: string; room: RoomId | null }[] = [
  { id: 'feed', text: 'Give Dudley something to eat', room: 'kitchen' },
  { id: 'play', text: 'Play until he is out of breath', room: 'living' },
  { id: 'wash', text: 'Wash him from ears to tail', room: 'bath' },
  { id: 'nap', text: 'Tuck him in for a nap', room: 'bedroom' },
  { id: 'game', text: 'Finish a game and bring a snack', room: null },
];
/** catches before the play task is done */
export const PLAY_GOAL = 8;
export const DAY_GIFT = { coins: 80, food: 'cake' as FoodId };
/** paw prints on the card; a full card is worth something you cannot buy */
export const STAMPS = 5;
export const STAMP_PRIZES = ['kBowl-gold', 'bFriend-ducks', 'lRug-heart', 'nFriend-unicorn', 'kArt-lucky'];
/** when the card is full and you have all prizes */
export const STAMP_COINS = 300;
/** what a full nap leaves behind, a few times a day */
export const DREAM_COINS = 30;
export const DREAMS_A_DAY = 3;
export const CRAVING_COINS = 40;

/* ---------------- decorating ---------------- */

export type SlotKind = 'Wall' | 'Floor' | 'Bowl' | 'Side' | 'Deco' | 'Art' | 'Rug' | 'Seat' | 'Tree' | 'Tub' | 'Friend' | 'Mat' | 'Bed' | 'Light';
export interface Slot {
  id: string;
  room: RoomId;
  label: string;
  /** where it stands, seen from the middle of the room (the back wall is at z = -2.6) */
  at: [number, number, number];
  ry?: number;
}

/**
 * Where things stood in the first version of the house. New players still
 * start with this arrangement; after that everything can go anywhere. Only
 * walls and floors are still a slot. First letter: k(itchen), l(iving room),
 * b(athroom), n (bedroom, at night), g(arden), t(ree house).
 */
export const SLOTS: Slot[] = [
  { id: 'kSide', room: 'kitchen', label: 'Kitchen', at: [-1.75, 0, -1.75] },
  { id: 'kDeco', room: 'kitchen', label: 'Corner', at: [1.9, 0, -1.6] },
  { id: 'kArt', room: 'kitchen', label: 'Wall art', at: [0.95, 3.45, -2.56] },
  { id: 'kBowl', room: 'kitchen', label: 'Bowls', at: [-1.0, 0, 1.5] },
  { id: 'kWall', room: 'kitchen', label: 'Wallpaper', at: [0, 0, 0] },
  { id: 'kFloor', room: 'kitchen', label: 'Floor', at: [0, 0, 0] },

  { id: 'lSeat', room: 'living', label: 'Seat', at: [-1.7, 0, -1.65] },
  { id: 'lTree', room: 'living', label: 'Climbing', at: [1.8, 0, -1.6] },
  { id: 'lArt', room: 'living', label: 'Wall art', at: [0.75, 3.4, -2.56] },
  { id: 'lRug', room: 'living', label: 'Rug', at: [0, 0.012, 0.5] },
  { id: 'lWall', room: 'living', label: 'Wallpaper', at: [0, 0, 0] },
  { id: 'lFloor', room: 'living', label: 'Floor', at: [0, 0, 0] },

  { id: 'bTub', room: 'bath', label: 'Bathtub', at: [0.55, 0, -0.1] },
  { id: 'bSide', room: 'bath', label: 'Corner', at: [-1.85, 0, -1.75] },
  { id: 'bFriend', room: 'bath', label: 'Bath friend', at: [2.35, 0, -1.3] },
  { id: 'bMat', room: 'bath', label: 'Bath mat', at: [-1.1, 0.012, 1.5] },
  { id: 'bWall', room: 'bath', label: 'Wallpaper', at: [0, 0, 0] },
  { id: 'bFloor', room: 'bath', label: 'Floor', at: [0, 0, 0] },

  { id: 'nBed', room: 'bedroom', label: 'Bed', at: [0.45, 0, -0.1] },
  { id: 'nLight', room: 'bedroom', label: 'Night light', at: [1.85, 0, -1.5] },
  { id: 'nFriend', room: 'bedroom', label: 'Sleep friend', at: [-1.8, 0, -1.4] },
  { id: 'nArt', room: 'bedroom', label: 'Wall art', at: [0.95, 3.35, -2.56] },
  { id: 'nWall', room: 'bedroom', label: 'Wallpaper', at: [0, 0, 0] },
  { id: 'nFloor', room: 'bedroom', label: 'Floor', at: [0, 0, 0] },

  { id: 'gWall', room: 'garden', label: 'Fence', at: [0, 0, 0] },
  { id: 'gFloor', room: 'garden', label: 'Ground', at: [0, 0, 0] },
  { id: 'tWall', room: 'tree', label: 'Wallpaper', at: [0, 0, 0] },
  { id: 'tFloor', room: 'tree', label: 'Floor', at: [0, 0, 0] },
];
export const isPaperSlot = (slot: string) => /(Wall|Floor)$/.test(slot);
export const SLOT_MAP = Object.fromEntries(SLOTS.map((s) => [s.id, s])) as Record<string, Slot>;

export type FenceStyle = 'pickets' | 'hedge' | 'bricks' | 'bamboo' | 'planks';
/** one or more models from the big furniture library: kind, colour, size (0: the usual size), and a little shift */
export type Piece = [kind: string, v: number, scale: number, shift?: [number, number, number], ry?: number];
export interface Decor {
  /** slot + '-' + name */
  id: string;
  slot: string;
  name: string;
  /** 0: everybody has it · null: not for sale, a reward */
  price: number | null;
  /** friendship level before the shop sells it */
  level?: number;
  pieces?: Piece[];
  wall?: [WallStyle, string, string];
  floor?: [FloorStyle, string, string];
  /** what stands around the garden */
  fence?: [FenceStyle, string, string];
  /** the colours of a tub (made for the house itself) */
  tub?: [string, string];
  /** shining bowls on a velvet mat */
  bowls?: string;
  /** a window: square, or round */
  view?: 'square' | 'round';
}

const d = (id: string, name: string, price: number | null, look: Partial<Decor>, level?: number): Decor => ({
  id,
  slot: id.includes('-') ? id.slice(0, id.indexOf('-')) : '',
  name,
  price,
  level,
  ...look,
});
const p = (...pieces: Piece[]) => ({ pieces });

export const DECOR: Decor[] = [
  /* kitchen */
  d('kSide-stove', 'Rose Stove', 0, p(['stove', 2, 2.05])),
  d('kSide-fridge', 'Mint Fridge', 140, p(['fridge', 0, 1.75])),
  d('kSide-sink', 'Kitchen Sink', 180, p(['sinkCounter', 3, 2])),
  d('kSide-cart', 'Popcorn Cart', 380, p(['popcornCart', 0, 1.95]), 6),
  d('kDeco-plant', 'Little Palm', 0, p(['plantBig', 2, 1.55])),
  d('kDeco-stand', 'Plant Stand', 110, p(['plantStand', 0, 1.7])),
  d('kDeco-cart', 'Tea Trolley', 160, p(['barCart', 0, 1.9])),
  d('kDeco-gum', 'Gumball Machine', 260, p(['pouf', 0, 1.7], ['gumball', 0, 3.6, [0, 0.8, 0]]), 3),
  d('kArt-menu', 'Menu of the Day', 0, p(['menuBoard', 0, 1.5])),
  d('kArt-clock', 'Snack Clock', 70, p(['clock', 1, 2.6])),
  d('kArt-pans', 'Pans on a Rack', 130, p(['panRack', 0, 1.7])),
  d('kArt-plates', 'Painted Plates', 150, p(['plateWall', 0, 1.7])),
  d('kArt-lucky', 'Lucky Cat Shelf', null, p(['wallShelf', 0, 1.6, [0, -0.35, 0]], ['luckyCat', 1, 2.7, [0, -0.28, 0.24]])),
  d('kBowl-duo', 'Two Bowls', 0, p(['catBowls', 0, 1.75])),
  d('kBowl-mint', 'Mint Bowls', 60, p(['catBowls', 2, 1.75])),
  d('kBowl-rose', 'Rose Bowls', 60, p(['catBowls', 1, 1.75])),
  d('kBowl-gold', 'Golden Bowls', null, { bowls: '#f3bf4f' }),
  d('kWall-stripes', 'Peach Stripes', 0, { wall: ['stripes', '#ffe9dc', '#ffd9c9'] }),
  d('kWall-tiles', 'Mint Tiles', 90, { wall: ['tiles', '#d5f5ea', '#ffffff'] }),
  d('kWall-leaves', 'Lemon Leaves', 140, { wall: ['leaves', '#fff3cf', '#f3dc95'] }),
  d('kWall-brick', 'Rosy Bricks', 180, { wall: ['brick', '#f6cdc0', '#ffe5da'] }, 4),
  d('kFloor-checker', 'Milk & Rose Checks', 0, { floor: ['checker', '#fff6f0', '#f9c9d3'] }),
  d('kFloor-wood', 'Honey Wood', 80, { floor: ['wood', '#e5b27c', '#d79c62'] }),
  d('kFloor-mint', 'Mint Checks', 120, { floor: ['checker', '#fbfffd', '#a9e4d1'] }),
  d('kFloor-marble', 'White Marble', 220, { floor: ['marble', '#fbf6f8', '#e2d5e4'] }, 5),

  /* living room */
  d('lSeat-sofa', 'Rose Sofa', 0, p(['sofa', 0, 1.3])),
  d('lSeat-cloud', 'Cloud Sofa', 260, p(['cloudSofa', 0, 1.2])),
  d('lSeat-lilac', 'Reading Chair', 150, p(['armchair', 1, 1.75])),
  d('lSeat-swing', 'Swing Chair', 320, p(['hammockChair', 1, 1.65]), 5),
  d('lSeat-yarn', 'Giant Yarn', null, p(['giantYarn', 0, 1.6])),
  d('lTree-post', 'Scratching Post', 0, p(['scratchPost', 0, 2.3])),
  d('lTree-tree', 'Cat Tree', 200, p(['catTree', 0, 1.85])),
  d('lTree-teepee', 'Play Tent', 280, p(['teepee', 0, 1.7]), 3),
  d('lTree-arcade', 'Arcade Machine', 420, p(['arcade', 0, 1.6]), 8),
  d('lTree-statue', 'Statue of Dudley', null, p(['catStatue', 0, 2])),
  d('lTree-ship', 'The Black Purr', 640, p(['pirateShip', 0, 1.62])),
  d('lArt-frame', 'Dream Meadow', 0, p(['frame', 0, 1.9])),
  d('lArt-butterflies', 'Butterflies', 90, p(['butterflies', 2, 1.8])),
  d('lArt-poster', 'Movie Poster', 120, p(['posterCat', 0, 1.8])),
  d('lArt-neon', 'Neon Star', 240, p(['neonStar', 0, 1.9]), 4),
  d('lArt-gold', 'Three Paintings', null, p(['triptych', 0, 1.6])),
  d('lRug-round', 'Rose Rug', 0, p(['rugRound', 0, 2.5])),
  d('lRug-star', 'Star Rug', 100, p(['rugStar', 2, 2.6])),
  d('lRug-cloud', 'Cloud Rug', 170, p(['rugCloud', 0, 2.3])),
  d('lRug-heart', 'Heart Rug', null, p(['rugHeart', 0, 2.5])),
  d('lWall-dots', 'Lilac Dots', 0, { wall: ['dots', '#ece2ff', '#d8c8fb'] }),
  d('lWall-hearts', 'Little Hearts', 110, { wall: ['hearts', '#ffe3ec', '#fbbfd2'] }),
  d('lWall-panel', 'Cream Panels', 160, { wall: ['panel', '#fff5e6', '#f3dcbf'] }),
  d('lWall-damask', 'Royal Damask', 260, { wall: ['damask', '#cdb8f3', '#b79ce9'] }, 6),
  d('lWall-sea', 'High Seas', 180, { wall: ['waves', '#a9e2f2', '#6fc3e0'] }),
  d('lFloor-wood', 'Warm Wood', 0, { floor: ['wood', '#eabf93', '#dda978'] }),
  d('lFloor-carpet', 'Soft Carpet', 90, { floor: ['carpet', '#f5d3e2', '#efc1d5'] }),
  d('lFloor-white', 'Snowy Wood', 140, { floor: ['wood', '#f7ebe2', '#ead7ca'] }),
  d('lFloor-grass', 'Indoor Meadow', 260, { floor: ['grass', '#a9dd9b', '#8fcb84'] }, 7),
  d('lFloor-deck', "Ship's Deck", 180, { floor: ['wood', '#c98d58', '#a86b3c'] }),

  /* bathroom */
  d('bTub-rose', 'Rose Tub', 0, { tub: ['#ffc9da', '#fff3f7'] }),
  d('bTub-mint', 'Mint Tub', 120, { tub: ['#a9e8d5', '#f3fffb'] }),
  d('bTub-sky', 'Sky Tub', 120, { tub: ['#aed6fb', '#f4faff'] }),
  d('bTub-gold', 'Golden Tub', null, { tub: ['#f3c768', '#fff8e4'] }),
  d('bSide-basin', 'Rose Washbasin', 0, p(['washbasin', 0, 1.95])),
  d('bSide-towels', 'Towel Ladder', 100, p(['towelLadder', 0, 1.8])),
  d('bSide-mirror', 'Dressing Table', 300, p(['vanity', 0, 1.5]), 4),
  d('bFriend-duck', 'Rubber Duck', 0, p(['pouf', 2, 1.6], ['duck', 0, 5.2, [0, 0.76, 0]])),
  d('bFriend-soap', 'Bottles & Bubbles', 80, p(['stool', 0, 2], ['bottles', 2, 3.4, [0, 1.3, 0]])),
  d('bFriend-laundry', 'Laundry Basket', 110, p(['laundry', 1, 2.1])),
  d('bFriend-ducks', 'Duck Family', null, p(['pouf', 1, 1.75], ['duck', 0, 4.6, [-0.22, 0.83, 0]], ['duck', 1, 3, [0.36, 0.83, 0.18]], ['duck', 0, 2.2, [0.2, 0.83, -0.32]])),
  d('bMat-mint', 'Mint Mat', 0, p(['bathMat', 0, 2.6])),
  d('bMat-rose', 'Rose Mat', 50, p(['bathMat', 1, 2.6])),
  d('bMat-lilac', 'Lilac Mat', 50, p(['bathMat', 2, 2.6])),
  d('bWall-tiles', 'Sky Tiles', 0, { wall: ['tiles', '#d9eeff', '#ffffff'] }),
  d('bWall-waves', 'Ocean Waves', 120, { wall: ['waves', '#c9ebf6', '#a6dcef'] }),
  d('bWall-dots', 'Bubble Dots', 120, { wall: ['dots', '#dcf7f0', '#b9ecdf'] }),
  d('bWall-rose', 'Rose Tiles', 160, { wall: ['tiles', '#ffdbe6', '#fff6f9'] }, 3),
  d('bFloor-tile', 'White Tiles', 0, { floor: ['tile', '#f7fbff', '#dbe9f6'] }),
  d('bFloor-mint', 'Mint Tiles', 90, { floor: ['tile', '#dff7ef', '#b8e7d8'] }),
  d('bFloor-marble', 'Rose Marble', 200, { floor: ['marble', '#fde9ef', '#f0c5d3'] }, 4),

  /* bedroom */
  d('nBed-basket', 'Cosy Basket', 0, p(['catBed', 1, 3])),
  d('nBed-mint', 'Mint Basket', 90, p(['catBed', 2, 3])),
  d('nBed-shell', 'Shell Bed', 420, p(['shellBed', 0, 1.35]), 5),
  d('nBed-sardine', 'Sardine Bed', null, p(['sardineBed', 0, 2.5])),
  d('nLight-moon', 'Moon Lamp', 0, p(['nightstand', 0, 1.7], ['moonLamp', 0, 2.2, [0, 1.06, 0]])),
  d('nLight-star', 'Star Lamp', 90, p(['nightstand', 0, 1.7], ['starLamp', 0, 2.2, [0, 1.06, 0]])),
  d('nLight-jelly', 'Jellyfish Lamp', 220, p(['jellyLamp', 0, 2.8])),
  d('nLight-cloud', 'Rain Cloud Lamp', 280, p(['cloudLamp', 0, 1.7]), 4),
  d('nFriend-teddy', 'Teddy Bear', 0, p(['teddy', 0, 3.6])),
  d('nFriend-chest', 'Toy Chest', 150, p(['toyChest', 0, 1.85])),
  d('nFriend-horse', 'Rocking Horse', 230, p(['rockingHorse', 0, 1.8]), 3),
  d('nFriend-unicorn', 'Dream Unicorn', null, p(['unicorn', 0, 1.6])),
  d('nFriend-mushroom', 'Mushroom House', 640, p(['mushroomHouse', 0, 1.42])),
  d('nLight-firefly', 'Jar of Fireflies', 340, p(['toadstoolTable', 1, 1.75], ['fireflyJar', 0, 3, [0, 1.04, 0]], ['toadstoolSeat', 3, 1.3, [-0.75, 0, 0.55]])),
  d('nArt-moons', 'Moon Phases', 0, p(['moonPhases', 0, 1.5])),
  d('nArt-catcher', 'Dreamcatcher', 100, p(['dreamcatcher', 0, 1.8])),
  d('nArt-lights', 'Fairy Lights', 140, p(['stringLights', 0, 1.6])),
  d('nArt-planet', 'Planet Poster', 180, p(['posterPlanet', 0, 1.8]), 3),
  d('nArt-wish', 'Wishing Star', null, p(['neonStar', 1, 1.9])),
  d('nWall-stars', 'Sleepy Stars', 0, { wall: ['stars', '#c9c0f2', '#e9e2ff'] }),
  d('nWall-night', 'Midnight', 150, { wall: ['stars', '#7d74c9', '#ffe9a8'] }),
  d('nWall-rose', 'Pillow Stripes', 110, { wall: ['stripes', '#f3dcf0', '#e7c8e6'] }),
  d('nFloor-carpet', 'Lilac Carpet', 0, { floor: ['carpet', '#cfc0f0', '#c0afe8'] }),
  d('nFloor-cloud', 'Cloud Floor', 240, { floor: ['cloud', '#eef0ff', '#ffffff'] }, 5),
  d('nWall-forest', 'Fairy Forest', 180, { wall: ['leaves', '#bfe3cf', '#8cc9a6'] }),
  d('nFloor-wood', 'Dark Wood', 90, { floor: ['wood', '#a77b6b', '#94695a'] }),
  d('nFloor-moss', 'Forest Moss', 180, { floor: ['grass', '#8fcf9a', '#74b884'] }),

  /* more walls and floors: they go in any room */
  d('nWall-clouds', 'Lavender Tiles', 130, { wall: ['tiles', '#e3d9fb', '#ffffff'] }),
  d('lWall-peach', 'Peach Panels', 160, { wall: ['panel', '#ffe1cf', '#f6c3a6'] }),
  d('lWall-mint', 'Peppermint Stripes', 110, { wall: ['stripes', '#dff6ec', '#bfe8d6'] }),
  d('lWall-loft', 'Loft Bricks', 200, { wall: ['brick', '#d98f78', '#f1cdbd'] }),
  d('lWall-shoji', 'Paper Screens', 220, { wall: ['shoji', '#fff8ea', '#b98a5e'] }),
  d('lWall-gold', 'Golden Damask', 280, { wall: ['damask', '#fbe6b8', '#efcb85'] }),
  d('nWall-space', 'Deep Space', 220, { wall: ['stars', '#2f2a63', '#ffe9a8'] }),
  d('nWall-love', 'All My Hearts', 140, { wall: ['hearts', '#f9c3d4', '#ee8fae'] }),
  d('lFloor-tatami', 'Tatami', 160, { floor: ['tatami', '#dfe0a8', '#8a9a5b'] }),
  d('lFloor-stone', 'Castle Stone', 160, { floor: ['stone', '#d5cfe0', '#b8b0c9'] }),
  d('lFloor-sky', 'Sky Carpet', 100, { floor: ['carpet', '#bcdcf7', '#a5cdf0'] }),
  d('kFloor-choco', 'Chocolate Checks', 140, { floor: ['checker', '#f7e3cf', '#b07a55'] }),
  d('nFloor-night', 'Midnight Marble', 260, { floor: ['marble', '#5a5298', '#8f86cf'] }),

  /* only with friendship levels */
  d('lWall-paws', 'Paw Print Paper', null, { wall: ['paws', '#fff0e6', '#f7c3b4'] }),
  d('kWall-fish', 'Fish Paper', null, { wall: ['fish', '#dff3fb', '#92cfea'] }),
  d('nWall-rainbow', 'Rainbows & Clouds', null, { wall: ['rainbow', '#e4f2ff', '#ffffff'] }),
  d('nFloor-rainbow', 'Unicorn Marble', null, { floor: ['marble', '#fff0f8', '#c9b6f5'] }),

  /* windows: you can hang them where you like */
  d('window', 'Window', 0, { view: 'square' }),
  d('windowRound', 'Round Window', 160, { view: 'round' }),

  /* garden */
  d('gWall-pickets', 'White Pickets', 0, { fence: ['pickets', '#fffaf2', '#f1e3d3'] }),
  d('gWall-rose', 'Rose Pickets', 90, { fence: ['pickets', '#ffc4d5', '#f7a8bf'] }),
  d('gWall-hedge', 'Green Hedge', 160, { fence: ['hedge', '#6fbf73', '#4fa35d'] }),
  d('gWall-planks', 'Honey Planks', 160, { fence: ['planks', '#dca46c', '#c0874f'] }),
  d('gWall-bamboo', 'Bamboo Screen', 200, { fence: ['bamboo', '#b9cf72', '#8fae4c'] }),
  d('gWall-bricks', 'Old Garden Wall', 260, { fence: ['bricks', '#e2a18b', '#f5d5c5'] }),
  d('gFloor-lawn', 'Soft Lawn', 0, { floor: ['grass', '#a6dc95', '#88c97f'] }),
  d('gFloor-meadow', 'Summer Meadow', 120, { floor: ['grass', '#c9e58d', '#a9cf6d'] }),
  d('gFloor-sand', 'Beach Sand', 160, { floor: ['sand', '#fbe5b8', '#eccb8f'] }),
  d('gFloor-terrace', 'Stone Terrace', 200, { floor: ['stone', '#efe3d6', '#cfbfb2'] }),

  /* tree house */
  d('tWall-planks', 'Tree House Planks', 0, { wall: ['wood', '#e2b483', '#cc9763'] }),
  d('tFloor-planks', 'Tree House Floor', 0, { floor: ['wood', '#c99463', '#b27c4c'] }),
];
export const DECOR_MAP = Object.fromEntries(DECOR.map((x) => [x.id, x])) as Record<string, Decor>;
export const decorOf = (slot: string) => DECOR.filter((x) => x.slot === slot);
/** what everybody starts with */
export const FIRST_DECOR = DECOR.filter((x) => x.price === 0).map((x) => x.id);
export const roomOf = (id: RoomId) => ROOMS.findIndex((r) => r.id === id);
