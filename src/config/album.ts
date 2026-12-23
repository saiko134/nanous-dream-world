/**
 * The picture album. Chests on the Dream Road hold pictures; a full page is
 * worth something you cannot buy anywhere: an outfit, or furniture for
 * Duddley's house. A new page is one more entry in ALBUM: eight pictures (any
 * model from the big furniture library) and its prize.
 *
 * The ids travel in the save, so they never change.
 */
import { SKIN_MAP, type Rarity, type SkinId } from './cosmetics';

export interface Picture {
  /** set + number, for example "sea-3" */
  id: string;
  name: string;
  /** the model that is on it: kind and colour */
  kind: string;
  v: number;
  /** the golden showpiece of the page */
  gold: boolean;
}
export type SetPrize = { kind: 'skin'; id: SkinId } | { kind: 'decor'; ids: string[]; name: string };
export interface AlbumSet {
  id: string;
  name: string;
  tagline: string;
  /** the sky behind the pictures (top, bottom) and the colour of the page */
  sky: [string, string];
  color: string;
  deep: string;
  prize: SetPrize;
  pictures: Picture[];
}

const page = (id: string, name: string, tagline: string, color: string, deep: string, sky: [string, string], prize: SetPrize, list: [name: string, kind: string, v?: number][]): AlbumSet => ({
  id,
  name,
  tagline,
  color,
  deep,
  sky,
  prize,
  pictures: list.map(([n, kind, v = 0], i) => ({ id: `${id}-${i + 1}`, name: n, kind, v, gold: i === list.length - 1 })),
});

export const ALBUM: AlbumSet[] = [
  page('sea', 'Under the Sea', 'Everything that glitters, sways and bubbles.', '#1fb7d6', '#0b6a94', ['#8ff0f2', '#2f9fdc'], { kind: 'skin', id: 'tidalKing' }, [
    ['Giant Clam', 'giantClam'],
    ['Seahorse', 'seahorse'],
    ['Coral Fan', 'coralFan'],
    ['Puffer Fish', 'pufferFish'],
    ['Sea Turtle', 'seaTurtle'],
    ['Jellyfish', 'jellyfish'],
    ['Octopus', 'octopus', 1],
    ['Little Submarine', 'submarine'],
  ]),
  page('candy', 'Candy Land', 'Please do not lick the album.', '#ff6fa8', '#b52a68', ['#ffe3f0', '#ff9ec6'], { kind: 'skin', id: 'sundaeBest' }, [
    ['Gummy Bear', 'gummyBear', 2],
    ['Jelly Beans', 'jellyBeans'],
    ['Giant Doughnut', 'donutRing'],
    ['Lollipop Tree', 'lollipopTree'],
    ['Candy Floss Tree', 'cottonTree', 1],
    ['Giant Cupcake', 'cupcakeTower'],
    ['Giant Ice Cream', 'iceCreamTower'],
    ['Chocolate Fountain', 'chocolateFountain'],
  ]),
  page('space', 'Outer Space', 'Postcards from very, very far away.', '#7a6bff', '#3527a0', ['#8f86ff', '#2f2a86'], { kind: 'skin', id: 'captainCosmo' }, [
    ['Moon Flag', 'spaceFlag'],
    ['Fallen Star', 'starShard'],
    ['Little Alien', 'alien'],
    ['Planet Model', 'planetModel'],
    ['Space Cat', 'astronaut'],
    ['Moon Buggy', 'moonRover'],
    ['Flying Saucer', 'ufo', 1],
    ['Rocket', 'rocket'],
  ]),
  page('winter', 'Winter Wonders', 'Best looked at with a warm blanket.', '#5aa9f0', '#235a9e', ['#eef8ff', '#a4d2fa'], { kind: 'skin', id: 'frostPrince' }, [
    ['Candy Canes', 'candyCanes'],
    ['Penguin', 'penguin'],
    ['Nutcracker', 'nutcracker'],
    ['Big Snowman', 'bigSnowman'],
    ['Reindeer', 'reindeer'],
    ['Polar Bear', 'polarBear'],
    ['Sleigh', 'sleigh'],
    ['Igloo', 'igloo'],
  ]),
  page('blossom', 'Blossom Garden', 'Quiet water, soft petals, one loud drum.', '#f0588f', '#9c1f50', ['#fff0f5', '#ffbcd4'], { kind: 'skin', id: 'sakuraShogun' }, [
    ['Daruma', 'daruma'],
    ['Paper Parasol', 'wagasa'],
    ['Stone Lantern', 'stoneLantern'],
    ['Bamboo Fountain', 'waterBasin'],
    ['Carp Streamers', 'koiFlag'],
    ['Taiko Drum', 'taikoDrum'],
    ['Torii Gate', 'torii'],
    ['Cherry Tree', 'cherryTree'],
  ]),
  page('desert', 'Desert Treasures', 'Older than the oldest cat.', '#f0a020', '#8f5208', ['#fff0c0', '#ffc865'], { kind: 'skin', id: 'sunPharaoh' }, [
    ['Clay Pots', 'clayPots'],
    ['Magic Lamp', 'magicLamp'],
    ['Big Cactus', 'bigCactus'],
    ['Camel', 'camel'],
    ['Flying Carpet', 'flyingCarpet'],
    ['Desert Tent', 'desertTent', 2],
    ['Pyramids', 'pyramids'],
    ['The Great Sphinx', 'sphinxCat'],
  ]),
  page('pirate', 'Pirate Cove', 'X marks the snack.', '#2f9f8f', '#12564e', ['#c9f5e6', '#5cc4b0'], { kind: 'decor', name: "Pirate's Den", ids: ['lTree-ship', 'lWall-sea', 'lFloor-deck'] }, [
    ["Captain's Hat", 'pirateHat'],
    ['Cannon', 'cannon'],
    ['Rack of Cutlasses', 'swordRack'],
    ["Captain's Parrot", 'captainParrot'],
    ['Stacked Barrels', 'rumBarrels'],
    ["Ship's Wheel", 'helm'],
    ['Pirate Flag', 'pirateFlag'],
    ['Pirate Ship', 'pirateShip'],
  ]),
  page('fairy', 'Fairy Forest', 'Knock softly. Somebody lives here.', '#8a5fe0', '#472a96', ['#e9dcff', '#a8dcb0'], { kind: 'decor', name: 'Forest Bedroom', ids: ['nFriend-mushroom', 'nLight-firefly', 'nWall-forest', 'nFloor-moss'] }, [
    ['Toadstool Seat', 'toadstoolSeat', 3],
    ['Jar of Fireflies', 'fireflyJar'],
    ['Bluebell Lamp', 'flowerLamp'],
    ['Butterfly Bush', 'dragonfly'],
    ['Toadstool Table', 'toadstoolTable'],
    ['Fairy Door', 'fairyDoor'],
    ['Unicorn', 'unicorn', 1],
    ['Mushroom House', 'mushroomHouse'],
  ]),
];

export const SET_MAP = Object.fromEntries(ALBUM.map((s) => [s.id, s])) as Record<string, AlbumSet>;
export const PICTURES: Picture[] = ALBUM.flatMap((s) => s.pictures);
export const PICTURE_MAP = Object.fromEntries(PICTURES.map((p) => [p.id, p])) as Record<string, Picture>;
export const setOf = (picture: string) => SET_MAP[picture.slice(0, picture.lastIndexOf('-'))];

export const prizeName = (p: SetPrize) => (p.kind === 'skin' ? SKIN_MAP[p.id].name : p.name);
export const prizeRarity = (p: SetPrize): Rarity => (p.kind === 'skin' ? SKIN_MAP[p.id].rarity : 'legendary');

/** The page that holds this outfit or piece of furniture (undefined = not in the album). */
export const setWith = (id: string) => ALBUM.find((s) => (s.prize.kind === 'skin' ? s.prize.id === id : s.prize.ids.includes(id)));
