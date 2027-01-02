/**
 * Game registry. The hub, level map, leaderboard and profile read everything
 * from here, so adding another game means adding one entry plus its module.
 *
 * Half of the games have levels; Dream Blocks, Dream Wars and Dudley Jump are endless and work with points.
 */
export type LevelGameId = 'pawgolf' | 'colorsort' | 'fridgedreams';
export type EndlessGameId = 'dreamblocks' | 'dreamwars' | 'dudleyjump';
export type GameId = LevelGameId | EndlessGameId;
/**
 * Dream Rooms made way for Dudley Golf in 3.3.0. Nobody can play it any more, but
 * what somebody finished there stays: in the save, in the gallery, and in the
 * trophies and stars of Dudley Golf (core/store.ts, core/moon.ts).
 */
export type WallId = LevelGameId | 'dreamrooms';

export interface WorldMeta {
  index: number;
  name: string;
  /** gradient used for the world banner */
  colors: [string, string];
  levels: string[];
}

export interface GameMeta {
  id: GameId;
  name: string;
  short: string;
  tagline: string;
  colors: [string, string, string];
  /** empty for the endless games */
  worlds: WorldMeta[];
}

/** Levels per world. Color Sort and Fridge Dreams have 10 worlds (250 levels), Dudley Golf begins with one of ten courses. */
export const PER_WORLD = 25;
export const DIFFICULTY = ['Beginner', 'Easy', 'Medium', 'Hard', 'Expert', 'Master', 'Champion', 'Legend', 'Mythic', 'Dream'] as const;
/** World (from 0) of a level index. */
export const worldIndex = (levelIndex: number) => Math.max(0, Math.min(DIFFICULTY.length - 1, Math.floor(levelIndex / PER_WORLD)));

export type Difficulty = (typeof DIFFICULTY)[number];
/** Color Sort stops growing harder after its third world, Fridge Dreams after its fourth, and Dudley Golf stays easy. */
const HARDEST: Partial<Record<LevelGameId, number>> = { colorsort: 2, fridgedreams: 3, pawgolf: 1 };
export const difficultyOf = (levelIndex: number, game: LevelGameId): Difficulty => DIFFICULTY[Math.min(HARDEST[game] ?? DIFFICULTY.length, worldIndex(levelIndex))];

export const GAMES: Record<GameId, GameMeta> = {
  pawgolf: {
    id: 'pawgolf',
    name: 'Dudley Golf',
    short: 'Golf',
    tagline: 'One ball of wool, one big swing.',
    colors: ['#d8ffb0', '#5fd08a', '#1f7f6a'],
    worlds: [
      {
        index: 0,
        name: 'Around the World',
        colors: ['#c9f7a0', '#3fb58a'],
        levels: [
          'Sunny Shores', 'Lamplight Lane', 'Snowy Summit', 'Neon Pinball', 'Over the Rainbow',
          'Clockwork Tower', 'Grand Prix', 'Moon Hop', 'Volcano Peak', 'Candy Kingdom',
          'Bowling Night', 'Pirate Bay', 'Mushroom Woods', 'Record Party', 'Tulip Fields',
          'Coral Reef', 'Knight’s Castle', 'Cat of the Nile', 'Toy Train', 'Spooky Hollow',
          'Sushi Bar', 'Cherry Blossom', 'Pixel Park', 'Jungle Temple', 'Fun Fair',
        ],
      },
    ],
  },
  dudleyjump: {
    id: 'dudleyjump',
    name: 'Dudley Jump',
    short: 'Jump',
    tagline: 'Bounce higher than the moon.',
    colors: ['#d6f6ff', '#5cb8f5', '#2b4fa8'],
    worlds: [],
  },
  dreamwars: {
    id: 'dreamwars',
    name: 'Dream Wars',
    short: 'Wars',
    tagline: 'Fly, shoot, chase the nightmares.',
    colors: ['#ffd0ec', '#c45cf0', '#4a1f8f'],
    worlds: [],
  },
  colorsort: {
    id: 'colorsort',
    name: 'Color Sort',
    short: 'Sort',
    tagline: 'Pour, plop, every colour home.',
    colors: ['#ffe3d3', '#ff8a72', '#b8374f'],
    worlds: [
      {
        index: 0,
        name: 'Candy Shop',
        colors: ['#ffc9dd', '#e8608f'],
        levels: [
          'First Pour', 'Three Gumballs', 'Cherry Syrup', 'Picky Bows', 'Bubblegum Row',
          'Lemon Drops', 'Sugar Dust', 'Mystery Mix', 'Jelly Beans', 'Ribbon Candy',
          'Sleepy Sprinkles', 'Caramel Swirl', 'Tiny Bottles', 'Tall Sherbet', 'Hidden Bonbons',
          'Maple Glaze', 'Gift Wrapping', 'Powdered Sugar', 'Cotton Candy', 'Honey Jars',
          'Jawbreakers', 'Secret Recipe', 'Soda Fountain', 'Birthday Order', 'Sweetest Shelf',
        ],
      },
      {
        index: 1,
        name: 'Seaside Stand',
        colors: ['#c4f1f6', '#2fa3b8'],
        levels: [
          'Sandcastle Morning', 'Oyster Pearls', 'Deep Blue Secret', 'Lifeguard Bows', 'Beach Marbles',
          'Message in a Bottle', 'Napping Crab', 'Clam Surprise', 'Harbour Lights', 'Ocean Smoothie',
          'Low Tide', 'Lemonade Stand', 'Towering Dunes', 'Bubble Reef', 'Coral Cocktail',
          'Shell Seekers', 'Sunset Slush', 'Sleeping Seagull', 'Island Punch', 'Beach Flags',
          'Mermaid Beads', 'Blue Lagoon', 'Buried Treasure', 'Drowsy Dolphins', 'Golden Coast',
        ],
      },
      {
        index: 2,
        name: 'Potion Attic',
        colors: ['#d8c4ff', '#7a4fc4'],
        levels: [
          'Moon Dust', 'Hidden Orbs', 'Bubbling Brew', 'Labelled Potions', 'Toad Eggs',
          'Pinch of Magic', 'Invisible Ink', 'Snoozing Elixir', 'Crystal Balls', 'Enchanted Beads',
          'Midnight Tonic', 'Fairy Dust', 'Shadow Syrup', 'Tower of Orbs', 'Pocket Vials',
          'Spellbound Sand', 'Love Potion', 'Three Wishes', 'Royal Remedy', 'Dragon Pearls',
          'Dreamless Sleep', 'Phoenix Ash', 'Giant Goblets', 'Wizard Ribbons', 'Grand Grimoire',
        ],
      },
      {
        index: 3,
        name: 'Star Laboratory',
        colors: ['#c3d2ff', '#3f4fc0'],
        levels: [
          'Comet Trail', 'Dark Matter', 'Rocket Fuel', 'Orbit Order', 'Sleeping Satellites',
          'Liquid Light', 'Martian Dunes', 'Unknown Substance', 'Planet Parade', 'Nebula Notes',
          'Cosmic Dust', 'Meteor Shower', 'Hibernation Bay', 'Double Helix', 'Aurora Juice',
          'Zero Gravity', 'Ringed Giants', 'Black Hole Blend', 'Red Giant Nap', 'Quantum Quench',
          'Stardust Storm', 'Galaxy Towers', 'Alien Archive', 'Fusion Reactor', 'Eureka!',
        ],
      },
      {
        index: 4,
        name: 'Rainbow Factory',
        colors: ['#ffe1a8', '#ee6a8a'],
        levels: [
          'Early Shift', 'Paint Pellets', 'Colour Presses', 'Special Delivery', 'Blind Test',
          'Drip by Drip', 'Night Shift', 'Mixing Tanks', 'Conveyor Belt', 'Ink Department',
          'Snoozed Machine', 'Pigment Mill', 'Spare Parts', 'High Stacks', 'Overtime',
          'Ribbon Cutting', 'Dust Control', 'Quality Check', 'Full Spectrum', 'Sealed Crates',
          'Power Nap', 'Twelve Shades', 'Final Inspection', 'End of the Rainbow', "Dudley's Masterpiece",
        ],
      },
      {
        index: 5,
        name: 'Blooming Greenhouse',
        colors: ['#d3f0b4', '#4f9a55'],
        levels: [
          'Seed Packets', 'Morning Dew', 'Nectar Flow', 'Climbing Roses', 'Tulip Rows',
          'Watering Can', 'Potting Soil', 'Hidden Bulbs', 'Ladybird Beads', 'Honeysuckle',
          'Sleepy Sunflower', 'Pollen Cloud', 'Greenhouse Glass', 'Tall Foxgloves', 'Rainy Petals',
          'Garden Gate', 'Butterfly Nectar', 'Moonflower', 'Bumblebee Row', 'Compost Secrets',
          'Dahlia Show', 'Orchid House', 'Frog Pond', 'Wild Meadow', 'Full Bloom',
        ],
      },
      {
        index: 6,
        name: 'Cocoa Café',
        colors: ['#ffdcb0', '#a9653a'],
        levels: [
          'Cinnamon Sugar', 'Giant Marshmallows', 'Chai Swirl', 'Hot Chocolate', 'Sugar Cubes',
          'Barista Bows', 'Latte Pearls', 'Slow Drip', 'Secret Blend', 'Whipped Cream',
          'Teaspoon Trouble', 'Bottomless Mugs', 'Raspberry Drizzle', 'Matcha Dust', 'Tall Frappé',
          'Biscotti Beads', 'Iced Mocha', 'Cup and Saucer', 'Vanilla Cloud', 'Toffee Crunch',
          'Peppermint Twist', 'Coffee Beans', 'Closing Time', 'House Special', 'The Perfect Cup',
        ],
      },
      {
        index: 7,
        name: 'Snowglobe Village',
        colors: ['#dcebff', '#4a79c8'],
        levels: [
          'First Frost', 'Powder Snow', 'Icicle Drip', 'Mittens and Bows', 'Warm Punch',
          'Snowball Row', 'Skating Loops', 'Under the Ice', 'Penguin Parade', 'Hibernating Bear',
          'Frozen Lake', 'Sleigh Bells', 'Sugar Frost', 'Northern Lights', 'Pine Tops',
          'Snowed In', 'Glacier Blue', 'Winter Nap', 'Crystal Marbles', 'Blizzard Blend',
          'Frosted Windows', 'Ice Palace', 'Chimney Smoke', 'Avalanche', 'Midwinter Feast',
        ],
      },
      {
        index: 8,
        name: 'Lantern Festival',
        colors: ['#ffc08a', '#8c2a55'],
        levels: [
          'First Lantern', 'Silk Ribbons', 'Lucky Beads', 'Moon Cakes', 'River of Lights',
          'Paper Dragon', 'Jade Pearls', 'Firefly Jars', 'Masked Dancers', 'Plum Syrup',
          'Sparkler Sand', 'Pagoda Towers', 'Fortune Slips', 'Koi Pond', 'Red Envelopes',
          'Night Market', 'Kite Strings', 'Sleeping Dragon', 'Golden Bells', 'Lotus Dream',
          'Drum Beat', 'Thousand Wishes', 'Festival Powder', 'Bonfire Glow', 'Festival Finale',
        ],
      },
      {
        index: 9,
        name: 'Cloud Palace',
        colors: ['#fff0c4', '#8a6be0'],
        levels: [
          'Cloud Steps', 'Raindrop Pearls', 'Sunrise Nectar', 'Royal Ribbons', 'Silver Lining',
          'Halo Rings', 'Veiled Skies', 'Thunder Juice', 'Feather Falls', 'Crown Jewels',
          'Dozing Moon', 'Towers of Light', 'Wishing Well', 'Secret Staircase', 'Angel Dust',
          'Sky Harbour', 'Golden Hour', 'Comet Crown', 'Palace Guard', 'Dream Catcher',
          'Twelve Moons', 'Whispering Winds', 'Nightfall', 'Gates of Dawn', "Dudley's Rainbow Crown",
        ],
      },
    ],
  },
  dreamblocks: {
    id: 'dreamblocks',
    name: 'Dream Blocks',
    short: 'Blocks',
    tagline: 'Fill the lines, wake Dudley.',
    colors: ['#c4f5ff', '#5cc3f0', '#2a5fb8'],
    worlds: [],
  },
  fridgedreams: {
    id: 'fridgedreams',
    name: 'Fridge Dreams',
    short: 'Fridge',
    tagline: 'Unpack, stack, everything fits.',
    colors: ['#d9fbee', '#6fd3b0', '#1f7f72'],
    worlds: [
      {
        index: 0,
        name: 'First Shelves',
        colors: ['#c9f3e3', '#3fa58f'],
        levels: [
          'Milk & Cookies', 'Breakfast Basics', 'Fruit Basket', "Teddy's Shelf", 'Little Lunchbox',
          'Warm Croissants', 'Cosy Cabinet', 'Cheese Corner', 'Bath Time', 'Salad Bowl',
          'Berry Best', 'Mug Shelf', 'Cat Treats', 'Soup Sunday', 'First Scoops',
          'Corner Shop', 'Apple Crisp', 'Flower Pots', 'Picnic Prep', 'Little Boutique',
          'Toast Toppings', 'Story Time', 'Frosty Friday', 'Tidy Toy Box', 'Full Little Fridge',
        ],
      },
      {
        index: 1,
        name: 'Market Day',
        colors: ['#ffe2a8', '#e08a3c'],
        levels: [
          'Farmers Market', 'Flour Power', 'Fish Stall', 'Tulip Stall', 'Pots and Pans',
          'Garden Greens', 'Yarn Market', 'Cheese Wheel', 'Second-hand Finds', 'Pumpkin Haul',
          'Melon Season', "Baker's Dozen", 'Wooden Toys', 'Pepper Trio', 'Hat Stall',
          'Root Cellar', 'Soap Stand', 'Sunflower Stand', 'Deli Counter', 'Grape Escape',
          'Pet Market', 'Dairy Farm', 'Orchard Run', 'China Cabinet', 'Market Haul',
        ],
      },
      {
        index: 2,
        name: 'Party Time',
        colors: ['#ffc9dd', '#d2568a'],
        levels: [
          'Birthday Bash', 'Movie Night', 'Pizza Party', 'Sundae Bar', 'Pool Party',
          'Dress-up Party', 'Cupcake Stack', 'Soda Fountain', 'Party Dishes', 'Garden Barbecue',
          'Sleepover Toys', 'Ice Pop Rainbow', 'Donut Dozen', 'Lantern Night', "Kitten's Birthday",
          'Game Night', 'Fondue Fun', 'Picnic Party', 'Chocolate Fountain', 'Glitter and Bows',
          'Popcorn & Pop', 'Candy Counter', 'Brunch Club', 'Marching Band', 'The Big Party',
        ],
      },
      {
        index: 3,
        name: 'World Tour',
        colors: ['#bfe0ff', '#4a7fd0'],
        levels: [
          'Sushi Evening', 'Pasta Pronto', 'Holland in Bloom', 'Dim Sum Cart', 'Paris Fashion',
          'Ramen Shop', 'Hammam Towels', 'Croissant Café', 'Tokyo Toys', 'World Explorer',
          'Bento Box', 'Moroccan Tea', 'Bonsai Garden', 'Churro Stand', 'Poke Bowl',
          'Alpine Cheese', 'Stroopwafel Stop', 'Gelato Bar', 'Paella Pan', 'Bubble Tea',
          'London Rain', 'Cats of Istanbul', 'Swiss Clocks', 'Spice Route', 'Around the World',
        ],
      },
      {
        index: 4,
        name: "Nanou's Gala",
        colors: ['#ffe08a', '#a8385c'],
        levels: [
          'Royal Breakfast', 'Strawberry Palace', 'Golden Grocery', 'Afternoon Tea', 'Velvet Gowns',
          'Moonlight Melodies', 'Crystal Drinks', 'Bubbles by Candlelight', 'Secret Garden', 'Lobster Ball',
          'Macaron Dream', 'Starry Toy Room', "Chef's Masterpiece", 'Winter Wonder Feast', 'Summer Gala',
          'Ballroom Shoes', 'Cat Café Supply', 'Dream Bakery', 'Enchanted Pantry', 'Lavender Bath',
          'Orchid Palace', 'Midnight Sundae', 'Royal Wedding Cake', "Dudley's Throne Room", "Nanou's Dream Fridge",
        ],
      },
      {
        index: 5,
        name: 'Home Sweet Home',
        colors: ['#ffe0c9', '#c9764a'],
        levels: [
          'Moving Day', 'New Kitchen', 'First Breakfast', 'Bubble Bath', 'Cosy Corner',
          'Cups and Saucers', 'Stocked Cupboard', 'Fluffy Towels', 'Sofa Sunday', 'Pancake Morning',
          'Spice Cupboard', 'Window Garden', "Grandpa's Clock", 'Bathroom Shelf', 'Leftover Night',
          'Oven Gloves', 'Record Collection', 'Lazy Breakfast', 'Mirror, Mirror', 'Cookie Cupboard',
          'Baking Corner', 'Rainy Day Games', 'Midweek Supper', 'Clean Dishes', 'Housewarming',
        ],
      },
      {
        index: 6,
        name: 'High Street',
        colors: ['#ffd0de', '#c0487f'],
        levels: [
          'Toy Parade', 'Shoe Shop', 'Pet Corner', 'Lunch Break', 'Flower Stand',
          'Robot Rally', 'Hat Trick', 'Fish Tank Friends', 'Corner Bakery', 'Staff Fridge',
          'All Aboard!', 'Gift Wrapped', 'Potting Table', 'Paws and Tins', 'Deli Delivery',
          'Cuddle Shelf', 'Handbag Heaven', 'Gelato Corner', 'Scratch and Nap', 'Weekend Order',
          'Rain Boots', 'Greengrocer', 'Building Blocks', 'Takeaway Tower', 'Saturday Rush',
        ],
      },
      {
        index: 7,
        name: 'Spring Cleaning',
        colors: ['#d9f2cf', '#4f9c8c'],
        levels: [
          'Open Windows', 'Soap Suds', 'Fridge Check', 'Sorted Cupboards', 'Book Club',
          'Fresh Linen', 'Defrost Day', 'Seedling Season', 'Tea Towel Tango', 'Dusty Records',
          'Back of the Shelf', 'Pamper Day', 'Green Reset', 'Winter Woollies', 'Balcony Pots',
          'Pan Puzzle', 'Clean Cat Corner', 'Fresh Start Juice', 'Good Hair Day', 'Attic Finds',
          'Spring Picnic', 'Silver Polish', 'Paper Mountain', 'Leftover Puzzle', 'Garden Party Prep',
        ],
      },
      {
        index: 8,
        name: 'Grand Opening',
        colors: ['#ffe6a6', '#d0662f'],
        levels: [
          'Cut the Ribbon', 'Catwalk Collection', 'Welcome Treats', 'Kitten Club', 'Sparkling Fridge',
          'Model Railway', 'Garden Centre', 'Suitcase Sale', 'Fresh Counter', 'Bird and Bowl',
          'Show Kitchen', 'Dinosaur Week', 'Ice Cream Launch', 'Jewel Case', 'Opening Buffet',
          'Cat Carrier Club', 'Harvest Display', "Doll's House Row", 'Staff Party', 'Hat Tower Show',
          'Showroom Sofa', 'Cake for Everyone', 'Blooming Queue', 'Midnight Restock', 'Opening Day',
        ],
      },
      {
        index: 9,
        name: "Dudley's Dream Store",
        colors: ['#e2d0ff', '#6f3f9f'],
        levels: [
          "Dudley's Toy Box", 'Velvet Wardrobe', 'Nine Lives Fridge', 'Palace of Paws', 'Golden Living Room',
          'Royal Tea Cabinet', 'Moonlit Garden', 'Marble Bathroom', 'Banquet Fridge', 'Toy Skyscraper',
          'Secret Shoe Wall', 'Fish Palace', 'Patisserie Dream', 'Sweet Dreams Fridge', 'Library of Naps',
          'Rooftop Greenhouse', 'Perfume Tower', 'Rocket Department', 'Royal Luggage', "Star Chef's Fridge",
          'Cloud Nine Picnic', 'Copper Kitchen', "Cat's Own Counter", 'Frozen Treasure', "Dudley's Grand Store",
        ],
      },
    ],
  },
};

/** The rooms of Dream Rooms: for the gallery, and for the names of what was finished there. */
export const ROOMS: Omit<GameMeta, 'id'> = {
  name: 'Dream Rooms',
  short: 'Rooms',
  tagline: 'Unpack, place, make it home.',
  colors: ['#ffd9b8', '#f59ab5', '#a44b7a'],
  worlds: [
    {
      index: 0,
      name: 'Cozy Beginnings',
      colors: ['#ffd6c9', '#e58fa7'],
      levels: [
        'Cozy Bedroom', 'Pink Bathroom', 'Picnic Meadow', 'Morning Kitchen', 'Cozy Living Room',
        'Sunny Nursery', 'Backyard Garden', 'Creative Study', 'Breakfast Corner', 'Treehouse Hideout',
        'Cat Lounge', 'Tea Room', 'Music Corner', 'Camping Night', 'Home Office',
        'Sunroom', 'Attic Hideaway', 'Little Playground', 'Game Room', 'Dining Room',
        'Veggie Farm', 'Pastel Kids Room', 'Cottage Kitchen', 'Movie Night Den', 'Flying Island',
      ],
    },
    {
      index: 1,
      name: 'Little City',
      colors: ['#ffe7b8', '#e5a25c'],
      levels: [
        'Flower Shop', 'French Bakery', 'Street Market', 'Cat Café', 'Vintage Bookstore',
        'Little Supermarket', 'Ice Cream Shop', 'City Park', 'Candy Shop', 'Toy Store',
        'Record Store', 'Rooftop Terrace', 'Handbag Boutique', 'Antique Shop', 'Pâtisserie',
        'Food Truck Square', 'Pet Shop', 'Coffee Roastery', 'Art Gallery', 'Night Train',
        'Bridal Boutique', 'Chocolate Shop', 'Jewellery Store', 'Cupcake Café', 'Fun Fair',
      ],
    },
    {
      index: 2,
      name: 'Dream Vacation',
      colors: ['#bfeee6', '#4fb3b0'],
      levels: [
        'Beach House', 'Palm Island', 'Mountain Cabin', 'Ski Village', 'Luxury Hotel Suite',
        'Pool Party', 'Tropical Villa', 'Fishing Harbour', 'Greek Island Villa', 'Paris Square',
        'Seaside Café', 'Safari Camp', 'Japanese Garden House', 'Blossom Garden', 'Alpine Chalet',
        'Desert Oasis', 'Desert Riad', 'Road Trip Camper', 'Overwater Bungalow', 'Castle Guest Room',
        'Sailing Yacht', 'Tuscan Villa Kitchen', 'Hot Spring Inn', 'Lighthouse Room', 'Balloon Festival',
      ],
    },
    {
      index: 3,
      name: 'Magical Places',
      colors: ['#d9ccff', '#7a62d1'],
      levels: [
        'Fairy Treehouse', 'Valentine Island', 'Enchanted Library', 'Candy Land', 'Underwater Bedroom',
        'Pirate Ship', 'Cloud Palace', 'Moon Base', "Wizard's Study", 'Mushroom Village',
        'Moonlight Observatory', 'Coral Reef', 'Potion Shop', 'Haunted Garden', 'Crystal Cave',
        'Christmas Village', 'Candy Castle', 'Dino Valley', 'Ice Palace', "Dragon's Treasure Room",
        'Rainbow Cloud', 'Rainbow Bakery', 'Mermaid Grotto', 'Fairy Tea Party', 'Lantern Festival',
      ],
    },
    {
      index: 4,
      name: "Nanou's Dreams",
      colors: ['#ffd978', '#b33d5e'],
      levels: [
        'Princess Dressing Room', 'Garden Wedding', 'Luxury Penthouse', 'Dream Cinema', 'Sky Kingdom',
        'Romantic Paris Apartment', 'Grand Ballroom', 'Royal Bedroom Suite', 'Space Station', 'Fashion Atelier',
        'Spa Palace', 'Cat Paradise', 'Concert Hall', 'Grand Library', 'Winter Wonderland',
        'Royal Tea Salon', 'Midnight Carnival', 'Golden Bathhouse', 'Dream Nursery Suite', 'Treasure Lagoon',
        'Pastry Palace', 'Jewel Vault', 'Royal Rose Garden', 'Sweet Dreams Penthouse',
        // the grand finale
        "Nanou's Dream Mansion",
      ],
    },
  ],
};
const metaOf = (g: WallId) => (g === 'dreamrooms' ? ROOMS : GAMES[g]);

/** Every game, in the order of the hub. */
export const GAME_IDS: GameId[] = ['pawgolf', 'dudleyjump', 'dreamwars', 'colorsort', 'dreamblocks', 'fridgedreams'];
/** Added in this version: a little badge until you have tried them. */
export const NEW_GAMES: GameId[] = ['pawgolf'];
/** The games that are played level by level. */
export const LEVEL_GAMES: LevelGameId[] = ['pawgolf', 'colorsort', 'fridgedreams'];
export const ENDLESS_GAMES: EndlessGameId[] = ['dudleyjump', 'dreamwars', 'dreamblocks'];
export const isLevelGame = (g: GameId): g is LevelGameId => !(ENDLESS_GAMES as GameId[]).includes(g);

const LEVEL_PREFIX: Record<WallId, string> = { pawgolf: 'pg', dreamrooms: 'dr', colorsort: 'cs', fridgedreams: 'fd' };

export const levelCount = (g: WallId) => metaOf(g).worlds.reduce((n, w) => n + w.levels.length, 0);

export function levelName(g: WallId, index: number): string {
  const w = metaOf(g).worlds[worldIndex(index)];
  return w?.levels[index % PER_WORLD] ?? `Level ${index + 1}`;
}

export function worldOf(g: WallId, index: number): WorldMeta {
  const { worlds } = metaOf(g);
  return worlds[Math.min(worlds.length - 1, worldIndex(index))];
}

/** Stable level id used for saves and the leaderboard. */
export const levelId = (g: WallId, index: number) => `${LEVEL_PREFIX[g]}-${String(index + 1).padStart(3, '0')}`;
/** which finished level a stored id ("pg-004") stands for; null when it is none */
export function levelOfId(id: string | null): { game: WallId; index: number } | null {
  const m = /^(\w\w)-(\d{3})$/.exec(id ?? '');
  const game = m && (Object.keys(LEVEL_PREFIX) as WallId[]).find((g) => LEVEL_PREFIX[g] === m[1]);
  return game ? { game, index: Number(m![2]) - 1 } : null;
}
