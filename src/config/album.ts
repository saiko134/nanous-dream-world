/**
 * The album: big paintings, cut into 64 pieces each. Every page is one of the
 * eight worlds of a painting, eight pieces each, and a full page is worth an
 * outfit you cannot buy anywhere. The paintings themselves are made by
 * scripts/bake-pics.mjs (src/art); ui/puzzle.ts cuts them into pieces.
 *
 * The first one, "Dudley's Big Dream":
 *
 *   space   winter
 *   fairy   blossom
 *   candy   desert
 *   sea     pirate      and Dudley sleeps in the middle, on four of them
 *
 * It leaves on the day the pass of London 2027 begins, and the second one,
 * "Dudley's Wildest Dream", takes its place. Its pieces can be found for as
 * long as that pass lasts. Who finishes a painting gets it in a golden frame,
 * for a wall in Dudley's house (PAINTED in config/furniture.ts):
 *
 *   stars    volcano
 *   garden   honey
 *   concert  toys
 *   lagoon   palace     and Dudley sits in the middle, on the moon
 *
 * The ids travel in the save, so they never change.
 */
import { LONDON_ENDS, LONDON_STARTS, seasonNow } from './seasons';
import { SKIN_MAP, type Rarity, type SkinId } from './cosmetics';

export type Volume = 1 | 2;
/** until: from then on nobody finds pieces of it any more */
export const VOLUMES: Record<Volume, { name: string; from: number; until: number }> = {
  1: { name: "Dudley's Big Dream", from: 0, until: LONDON_STARTS },
  2: { name: "Dudley's Wildest Dream", from: LONDON_STARTS, until: LONDON_ENDS },
};
const ALL: Volume[] = [1, 2];
/** the painting whose pieces can be found right now; null when there is none */
export const liveVolume = (now = seasonNow()): Volume | null => ALL.find((v) => now >= VOLUMES[v].from && now < VOLUMES[v].until) ?? null;
/** the painting of the album: it hangs there until the next one comes, also when its time is up */
export const wallVolume = (now = seasonNow()): Volume => ALL.filter((v) => now >= VOLUMES[v].from).at(-1)!;

/** a painting in pieces: across and down; a page is COLS by ROWS of them */
export const PAINTING = { across: 8, down: 8, cols: 4, rows: 2, /** height of a piece when it is 1 wide */ tall: 1.25 } as const;

/** the knobs of a piece stick out this far; the picture of a page has a margin of the same size */
export const ART_EDGE = 0.25;

export interface Picture {
  /** set + number, for example "sea-3" */
  id: string;
  /** what you see on this piece */
  name: string;
  /** something from the same world, a model from the furniture library: scenery along the road */
  kind: string;
  v: number;
  /** the golden showpiece of the page */
  gold: boolean;
  /** its place on the page: 0 to 3 is the upper row, 4 to 7 the lower one */
  cell: number;
}
export interface AlbumSet {
  id: string;
  /** which painting it is a part of */
  vol: Volume;
  name: string;
  tagline: string;
  /** the sky behind the pieces (top, bottom) and the colour of the page */
  sky: [string, string];
  color: string;
  deep: string;
  /** which part of the painting it is: column, row */
  at: [number, number];
  /** the outfit for a full page */
  prize: SkinId;
  pictures: Picture[];
}

type Item = [cell: number, name: string, kind: string, v?: number];
const page = (id: string, name: string, tagline: string, at: [number, number], color: string, deep: string, sky: [string, string], prize: SkinId, list: Item[], vol: Volume = 1): AlbumSet => ({
  id,
  vol,
  name,
  tagline,
  at,
  color,
  deep,
  sky,
  prize,
  pictures: list.map(([cell, n, kind, v = 0], i) => ({ id: `${id}-${i + 1}`, name: n, kind, v, cell, gold: i === list.length - 1 })),
});

export const ALBUM: AlbumSet[] = [
  page('sea', 'Under the Sea', 'Everything that glitters, sways and bubbles.', [0, 3], '#1fb7d6', '#0b6a94', ['#8ff0f2', '#2f9fdc'], 'tidalKing', [
    [5, 'Giant Clam', 'giantClam'],
    [7, 'Seahorse', 'seahorse'],
    [4, 'Coral Garden', 'coralFan'],
    [3, 'Puffer Fish', 'pufferFish'],
    [1, 'Sea Turtle', 'seaTurtle'],
    [0, 'Jellyfish', 'jellyfish'],
    [6, 'Octopus', 'octopus', 1],
    [2, 'Little Submarine', 'submarine'],
  ]),
  page('candy', 'Candy Land', 'Please do not lick the painting.', [0, 2], '#ff6fa8', '#b52a68', ['#ffe3f0', '#ff9ec6'], 'sundaeBest', [
    [4, 'Gummy Bear', 'gummyBear', 2],
    [3, "Dudley's Nose", 'jellyBeans'],
    [5, 'Giant Doughnut', 'donutRing'],
    [0, 'Lollipop Tree', 'lollipopTree'],
    [1, 'Candy Floss Tree', 'cottonTree', 1],
    [7, 'Giant Cupcake', 'cupcakeTower'],
    [2, 'Giant Ice Cream', 'iceCreamTower'],
    [6, 'Chocolate Fountain', 'chocolateFountain'],
  ]),
  page('space', 'Outer Space', 'Postcards from very, very far away.', [0, 0], '#7a6bff', '#3527a0', ['#8f86ff', '#2f2a86'], 'captainCosmo', [
    [5, 'Flag on the Moon', 'spaceFlag'],
    [1, 'Falling Star', 'starShard'],
    [7, 'Little Alien', 'alien'],
    [0, 'Ringed Planet', 'planetModel'],
    [6, 'Space Cat', 'astronaut'],
    [4, 'Moon Buggy', 'moonRover'],
    [3, 'Flying Saucer', 'ufo', 1],
    [2, 'Rocket', 'rocket'],
  ]),
  page('winter', 'Winter Wonders', 'Best looked at with a warm blanket.', [1, 0], '#5aa9f0', '#235a9e', ['#eef8ff', '#a4d2fa'], 'frostPrince', [
    [7, 'Candy Canes', 'candyCanes'],
    [4, 'Penguin', 'penguin'],
    [6, 'Nutcracker', 'nutcracker'],
    [5, 'Big Snowman', 'bigSnowman'],
    [0, 'Flying Reindeer', 'reindeer'],
    [2, 'Polar Bear', 'polarBear'],
    [1, 'Sleigh', 'sleigh'],
    [3, 'Igloo', 'igloo'],
  ]),
  page('blossom', 'Blossom Garden', 'Quiet water, soft petals, one loud drum.', [1, 1], '#f0588f', '#9c1f50', ['#fff0f5', '#ffbcd4'], 'sakuraShogun', [
    [5, 'Daruma', 'daruma'],
    [4, "Dudley's Back", 'wagasa'],
    [2, 'Stone Lantern', 'stoneLantern'],
    [7, 'Bamboo Fountain', 'waterBasin'],
    [0, 'Carp Streamers', 'koiFlag'],
    [6, 'Taiko Drum', 'taikoDrum'],
    [1, 'Torii Gate', 'torii'],
    [3, 'Cherry Tree', 'cherryTree'],
  ]),
  page('desert', 'Desert Treasures', 'Older than the oldest cat.', [1, 2], '#f0a020', '#8f5208', ['#fff0c0', '#ffc865'], 'sunPharaoh', [
    [6, 'Magic Lamp', 'clayPots'],
    [0, "Dudley's Tail", 'magicLamp'],
    [3, 'Big Cactus', 'bigCactus'],
    [4, 'Camel', 'camel'],
    [1, 'Flying Carpet', 'flyingCarpet'],
    [5, 'Desert Tent', 'desertTent', 2],
    [2, 'Pyramids', 'pyramids'],
    [7, 'The Great Sphinx', 'sphinxCat'],
  ]),
  page('pirate', 'Pirate Cove', 'X marks the snack.', [1, 3], '#2f9f8f', '#12564e', ['#c9f5e6', '#5cc4b0'], 'captainBlackpaw', [
    [6, "Captain's Treasure", 'pirateHat'],
    [3, 'Cannon', 'cannon'],
    [7, 'Rack of Cutlasses', 'swordRack'],
    [1, "Captain's Parrot", 'captainParrot'],
    [5, 'Stacked Barrels', 'rumBarrels'],
    [4, "Ship's Wheel", 'helm'],
    [0, 'Pirate Flag', 'pirateFlag'],
    [2, 'Pirate Ship', 'pirateShip'],
  ]),
  page('fairy', 'Fairy Forest', 'Knock softly. Somebody lives here.', [0, 1], '#8a5fe0', '#472a96', ['#e9dcff', '#a8dcb0'], 'moonwing', [
    [7, "Dudley's Ears", 'toadstoolSeat', 3],
    [3, 'Jar of Fireflies', 'fireflyJar'],
    [2, 'Bluebell Lamp', 'flowerLamp'],
    [6, 'Butterfly Bush', 'dragonfly'],
    [4, 'Toadstool Table', 'toadstoolTable'],
    [0, 'Fairy Door', 'fairyDoor'],
    [5, 'Unicorn', 'unicorn', 1],
    [1, 'Mushroom House', 'mushroomHouse'],
  ]),
  page('garden', 'Behind the Garden Gate', 'Somebody has been digging. Again.', [0, 1], '#58b05a', '#1f6a3a', ['#d8f5c8', '#8fd08a'], 'gardenGnome', [
    [5, 'Wheelbarrow', 'wheelbarrow'],
    [7, "Dudley's Ear", 'flowerBed'],
    [3, 'Bird Bath', 'birdBath'],
    [6, 'Scarecrow', 'scarecrow'],
    [0, 'Garden Gate', 'gardenArch'],
    [2, 'Apple Tree', 'appleTree'],
    [1, 'Windmill', 'windmill'],
    [4, 'Garden Gnome', 'gnome'],
  ], 2),
  page('honey', 'Honey Meadow', 'It hums. All day long.', [1, 1], '#f2b01c', '#9c5a08', ['#fff3c0', '#ffd46a'], 'bumblebee', [
    [7, 'Hay Bales', 'hayBale'],
    [4, "Dudley's Smile", 'flowerBucket'],
    [0, 'Sunflowers', 'sunflowerRow'],
    [6, 'Cow', 'cow'],
    [2, 'Old Oak', 'tree'],
    [5, 'Honey Pot', 'honeyPot'],
    [3, 'Little Tractor', 'tractor'],
    [1, 'Beehive', 'beehive'],
  ], 2),
  page('concert', 'Midnight Concert', 'The neighbours are dancing too.', [0, 2], '#f0408a', '#7a1254', ['#ff9ad0', '#6a2fb8'], 'rockStar', [
    [0, 'Big Speaker', 'amplifier'],
    [3, "Dudley's Paws", 'headphones'],
    [7, 'Microphone', 'micStand'],
    [2, 'Neon Heart', 'neonHeart'],
    [4, 'Jukebox', 'hJukebox'],
    [5, 'Guitar', 'guitar'],
    [1, 'Drum Kit', 'drumKit'],
    [6, 'Grand Piano', 'piano'],
  ], 2),
  page('toys', 'The Toy Workshop', 'Tick, tock, wind, whirr.', [1, 2], '#2fb0ba', '#0f5f70', ['#d4fbf4', '#7fd8d4'], 'windUp', [
    [4, 'Building Blocks', 'toyBlocks'],
    [0, "Dudley's Tail", 'yarn'],
    [5, 'Spinning Top', 'spinningTop'],
    [3, 'Toy Train', 'toyTrain'],
    [6, 'Sewing Machine', 'sewingMachine'],
    [7, 'Music Box', 'musicBox'],
    [2, "Doll's House", 'dollhouse'],
    [1, 'Tin Robot', 'robot'],
  ], 2),
  page('palace', 'The Palace Ball', 'Dress code: whiskers.', [1, 3], '#c8385e', '#6d1230', ['#ffe0b8', '#f0a08a'], 'royal', [
    [6, 'Swan', 'swan'],
    [0, 'Candelabra', 'candelabra'],
    [4, 'Royal Cake', 'weddingCake'],
    [5, 'Ball Gown', 'dressForm'],
    [3, 'Golden Fountain', 'fountain'],
    [2, 'Brave Knight', 'knight'],
    [7, 'The Crown', 'crownCushion'],
    [1, 'The Throne', 'throne'],
  ], 2),
  page('lagoon', 'Moonlit Lagoon', 'The water is awake at night.', [0, 3], '#5b62e8', '#25267e', ['#b8c4ff', '#4a4fc4'], 'moonJelly', [
    [7, 'Shells', 'shells'],
    [5, 'Sea Grass', 'seaweed'],
    [4, 'Glowing Coral', 'coral'],
    [3, 'Sailing Boat', 'sailboat'],
    [6, 'Old Anchor', 'anchorBig'],
    [1, 'Little Whale', 'whale'],
    [2, 'Lighthouse', 'lighthouse'],
    [0, 'Moon Jelly', 'jellyfish', 1],
  ], 2),
  page('stars', 'Castle in the Clouds', 'Mind the last step. It is a cloud.', [0, 0], '#8a7cf0', '#3a2a94', ['#ffd8f0', '#8f86f0'], 'celestial', [
    [4, 'Star Gazer', 'telescope'],
    [7, 'Rocking Horse', 'carouselHorse'],
    [1, 'Wishing Star', 'wishStar'],
    [6, 'Moon Harp', 'harp'],
    [5, 'Cloud Bed', 'cloudSeat'],
    [3, 'Rainbow', 'rainbowArch'],
    [0, 'Hot Air Balloon', 'hotAirBalloon'],
    [2, 'Cloud Castle', 'crystals'],
  ], 2),
  page('volcano', 'Mountain of Fire', 'Warm paws guaranteed.', [1, 0], '#ff6a2a', '#8f1a10', ['#ffd08a', '#ff7a4a'], 'phoenix', [
    [6, 'Torches', 'tikiTorch'],
    [5, 'Fire Crystals', 'crystals'],
    [4, 'Triceratops', 'tricera'],
    [7, 'Bubbling Cauldron', 'cauldronBig'],
    [0, 'Dragon Egg', 'dragonEgg'],
    [3, 'T-Rex', 'trex'],
    [1, 'The Volcano', 'campfire'],
    [2, 'The Phoenix', 'lantern'],
  ], 2),
];

/** the pages of one painting in the order in which they hang: row by row */
const HANG: Record<Volume, AlbumSet[]> = { 1: [], 2: [] };
for (const v of ALL) HANG[v] = ALBUM.filter((s) => s.vol === v).sort((a, b) => a.at[1] - b.at[1] || a.at[0] - b.at[0]);
export const panelsOf = (vol: Volume) => HANG[vol];
export const SET_MAP = Object.fromEntries(ALBUM.map((s) => [s.id, s])) as Record<string, AlbumSet>;
export const PICTURES: Picture[] = ALBUM.flatMap((s) => s.pictures);
const LOOSE: Record<Volume, Picture[]> = { 1: HANG[1].flatMap((s) => s.pictures), 2: HANG[2].flatMap((s) => s.pictures) };
/** the 64 pieces of one painting */
export const piecesOf = (vol: Volume) => LOOSE[vol];
export const PICTURE_MAP = Object.fromEntries(PICTURES.map((p) => [p.id, p])) as Record<string, Picture>;
export const setOf = (picture: string) => SET_MAP[picture.slice(0, picture.lastIndexOf('-'))];
/** where a piece belongs in the whole painting: column and row, from 0 */
export function placeOf(p: Picture): [col: number, row: number] {
  const { at } = setOf(p.id);
  return [at[0] * PAINTING.cols + (p.cell % PAINTING.cols), at[1] * PAINTING.rows + Math.floor(p.cell / PAINTING.cols)];
}

export const prizeName = (s: AlbumSet) => SKIN_MAP[s.prize].name;
export const prizeRarity = (s: AlbumSet): Rarity => SKIN_MAP[s.prize].rarity;

/** The page that holds this outfit (undefined = not in the album). */
export const setWith = (skin: string) => ALBUM.find((s) => s.prize === skin);
