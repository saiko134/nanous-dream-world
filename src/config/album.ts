/**
 * The album: one big painting, "Duddley's Big Dream", cut into 64 pieces.
 * Every page is one of its eight worlds, eight pieces each, and a full page is
 * worth an outfit you cannot buy anywhere. The painting itself is made by
 * scripts/bake-pics.mjs (src/art); ui/puzzle.ts cuts it into pieces.
 *
 *   space   winter
 *   fairy   blossom
 *   candy   desert
 *   sea     pirate      and Duddley sleeps in the middle, on four of them
 *
 * The ids travel in the save, so they never change.
 */
import { SKIN_MAP, type Rarity, type SkinId } from './cosmetics';

/** the painting in pieces: across and down; a page is COLS by ROWS of them */
export const PAINTING = { name: "Duddley's Big Dream", across: 8, down: 8, cols: 4, rows: 2, /** height of a piece when it is 1 wide */ tall: 1.25 } as const;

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
const page = (id: string, name: string, tagline: string, at: [number, number], color: string, deep: string, sky: [string, string], prize: SkinId, list: Item[]): AlbumSet => ({
  id,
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
    [3, "Duddley's Nose", 'jellyBeans'],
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
    [4, "Duddley's Back", 'wagasa'],
    [2, 'Stone Lantern', 'stoneLantern'],
    [7, 'Bamboo Fountain', 'waterBasin'],
    [0, 'Carp Streamers', 'koiFlag'],
    [6, 'Taiko Drum', 'taikoDrum'],
    [1, 'Torii Gate', 'torii'],
    [3, 'Cherry Tree', 'cherryTree'],
  ]),
  page('desert', 'Desert Treasures', 'Older than the oldest cat.', [1, 2], '#f0a020', '#8f5208', ['#fff0c0', '#ffc865'], 'sunPharaoh', [
    [6, 'Magic Lamp', 'clayPots'],
    [0, "Duddley's Tail", 'magicLamp'],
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
    [7, "Duddley's Ears", 'toadstoolSeat', 3],
    [3, 'Jar of Fireflies', 'fireflyJar'],
    [2, 'Bluebell Lamp', 'flowerLamp'],
    [6, 'Butterfly Bush', 'dragonfly'],
    [4, 'Toadstool Table', 'toadstoolTable'],
    [0, 'Fairy Door', 'fairyDoor'],
    [5, 'Unicorn', 'unicorn', 1],
    [1, 'Mushroom House', 'mushroomHouse'],
  ]),
];

/** the pages in the order in which they hang: row by row */
export const PANELS = [...ALBUM].sort((a, b) => a.at[1] - b.at[1] || a.at[0] - b.at[0]);
export const SET_MAP = Object.fromEntries(ALBUM.map((s) => [s.id, s])) as Record<string, AlbumSet>;
export const PICTURES: Picture[] = ALBUM.flatMap((s) => s.pictures);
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
