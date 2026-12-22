/**
 * Game registry. The hub, level map, leaderboard and profile read everything
 * from here, so adding another game means adding one entry plus its module.
 *
 * Three games have levels; Dream Blocks is endless and works with points.
 */
export type LevelGameId = 'dreamrooms' | 'jeweldreams' | 'fridgedreams';
export type GameId = LevelGameId | 'dreamblocks';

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
  /** empty for the endless game */
  worlds: WorldMeta[];
}

/** Levels per world (5 worlds × 25 levels = 125 per game). */
export const PER_WORLD = 25;
export const WORLD_COUNT = 5;
/** World (0–4) of a level index. */
export const worldIndex = (levelIndex: number) => Math.min(WORLD_COUNT - 1, Math.floor(levelIndex / PER_WORLD));

export const DIFFICULTY = ['Beginner', 'Easy', 'Medium', 'Hard', 'Expert'] as const;
export type Difficulty = (typeof DIFFICULTY)[number];
export const difficultyOf = (levelIndex: number): Difficulty => DIFFICULTY[worldIndex(levelIndex)];

export const GAMES: Record<GameId, GameMeta> = {
  dreamrooms: {
    id: 'dreamrooms',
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
          'Cozy Bedroom', 'Pink Bathroom', 'Morning Kitchen', 'Creative Study', 'Cozy Living Room',
          'Sunny Nursery', 'Reading Nook', 'Little Laundry Room', 'Breakfast Corner', 'Tea Room',
          'Cat Lounge', 'Guest Bedroom', 'Music Corner', 'Craft Room', 'Home Office',
          'Sunroom', 'Attic Hideaway', 'Mint Bathroom', 'Game Room', 'Dining Room',
          'Pastel Kids Room', 'Plant Room', 'Cottage Kitchen', 'Movie Night Den', 'Starry Bedroom',
        ],
      },
      {
        index: 1,
        name: 'Little City',
        colors: ['#ffe7b8', '#e5a25c'],
        levels: [
          'Flower Shop', 'French Bakery', 'Cat Café', 'Vintage Bookstore', 'Ice Cream Shop',
          'Tea Shop', 'Candy Shop', 'Pottery Studio', 'Toy Store', 'Record Store',
          'Handbag Boutique', 'Antique Shop', 'Plant Nursery', 'Pâtisserie', 'Coffee Roastery',
          'Art Gallery', 'Perfume Shop', 'Cupcake Café', 'Music Shop', 'Stationery Shop',
          'Bridal Boutique', 'Chocolate Shop', 'Jewellery Store', 'Gift Shop', 'Little Library',
        ],
      },
      {
        index: 2,
        name: 'Dream Vacation',
        colors: ['#bfeee6', '#4fb3b0'],
        levels: [
          'Beach House', 'Tropical Villa', 'Mountain Cabin', 'Japanese Garden House', 'Luxury Hotel Suite',
          'Lake Cottage', 'Ski Lodge', 'Lighthouse Room', 'Greek Island Villa', 'Venetian Palazzo',
          'Seaside Café', 'Houseboat Cabin', 'Cruise Ship Cabin', 'Paris Hotel Room', 'Alpine Chalet',
          'Country Farmhouse', 'Desert Riad', 'Bali Spa Retreat', 'Overwater Bungalow', 'Castle Guest Room',
          'Tuscan Villa Kitchen', 'Nordic Cabin', 'Hot Spring Inn', 'Safari Lodge', 'Surf Shack',
        ],
      },
      {
        index: 3,
        name: 'Magical Places',
        colors: ['#d9ccff', '#7a62d1'],
        levels: [
          'Fairy Treehouse', 'Enchanted Library', 'Underwater Bedroom', 'Cloud Palace', 'Moonlight Observatory',
          "Wizard's Study", 'Potion Shop', 'Crystal Cave', 'Mushroom Cottage', 'Mermaid Grotto',
          'Star Nursery', 'Candy Castle', 'Ice Palace', "Dragon's Treasure Room", 'Rainbow Bakery',
          'Snow Globe Cottage', "Fortune Teller's Parlour", 'Midnight Garden', 'Lantern Hall', 'Coral Ballroom',
          'Starlight Music Room', 'Secret Garden Library', 'Fairy Tea Party', 'Moon Bunny Burrow', 'Sky Pirate Cabin',
        ],
      },
      {
        index: 4,
        name: "Nanou's Dreams",
        colors: ['#ffd978', '#b33d5e'],
        levels: [
          'Princess Dressing Room', 'Luxury Penthouse', 'Dream Cinema', 'Romantic Paris Apartment',
          'Grand Ballroom', 'Royal Bedroom Suite', 'Fashion Atelier', 'Spa Palace', 'Celebrity Closet',
          'Concert Hall', 'Grand Library', 'Glamour Salon', 'Winter Palace', 'Royal Tea Salon',
          "Art Collector's Loft", 'Starlit Banquet Hall', 'Golden Bathhouse', 'Dream Nursery Suite', 'Moonlit Conservatory',
          'Pastry Palace', 'Jewel Vault', 'Cat Kingdom Throne Room', 'Sweet Dreams Penthouse', 'Dream Gallery',
          // the grand finale
          "Nanou's Dream Mansion",
        ],
      },
    ],
  },
  jeweldreams: {
    id: 'jeweldreams',
    name: 'Jewel Dreams',
    short: 'Jewels',
    tagline: 'Sort the jewels, rebuild the dream.',
    colors: ['#c9e6ff', '#9a86f0', '#4b3a9c'],
    worlds: [
      {
        index: 0,
        name: 'Sweet Dreams',
        colors: ['#ffd1dc', '#e4638f'],
        levels: [
          'Strawberry', 'Pink Heart', 'Cherry', 'Butterfly', 'Teddy Bear',
          'Cupcake', 'Ice Cream Cone', 'Sprinkle Donut', 'Lollipop', 'Macaron',
          'Watermelon', 'Pink Bow', 'Little Star', 'Red Balloon', 'Wrapped Candy',
          'Peach', 'Lemon', 'Toadstool', 'Red Tulip', 'Rainbow',
          'Choc Chip Cookie', 'Strawberry Milk', 'Gift Box', 'Sunflower', 'Sleepy Moon',
        ],
      },
      {
        index: 1,
        name: 'Adorable Animals',
        colors: ['#ffe3c2', '#d98a4a'],
        levels: [
          'Sleeping Kitten', 'Little Bunny', 'Red Panda', 'Baby Penguin', 'Golden Retriever',
          'Black Cat', 'Little Chick', 'Piglet', 'Happy Frog', 'Little Fox',
          'Panda', 'Koala', 'Wise Owl', 'Hamster', 'Duckling',
          'Ladybug', 'Goldfish', 'Turtle', 'Hedgehog', 'Puppy',
          'Little Lamb', 'Busy Bee', 'Blue Whale', 'Little Crab', 'Little Mouse',
        ],
      },
      {
        index: 2,
        name: 'Beautiful Moments',
        colors: ['#ffd6e6', '#c25a8a'],
        levels: [
          'Rose Bouquet', 'Strawberry Cake', 'Pink Camera', 'Sunset Beach', 'Cherry Blossom Tree',
          'Hot Air Balloon', 'Cup of Tea', 'Love Letter', 'Picnic Basket', 'Birthday Cake',
          'Rainy Day', 'Morning Latte', 'Vinyl Record', 'Perfume Bottle', 'Sailboat',
          'Lighthouse', 'Snowman', 'Christmas Tree', 'Autumn Pumpkin', 'Strawberry Jam',
          'Tulip Vase', 'Sunny Window', 'Hot Cocoa', 'Fireworks', 'Seashell',
        ],
      },
      {
        index: 3,
        name: 'Magical Worlds',
        colors: ['#d7d0ff', '#5a49b8'],
        levels: [
          'Crystal Castle', 'Moonlight Cat', 'Enchanted Forest', 'Fantasy Butterfly', 'Northern Lights',
          'Unicorn', 'Magic Potion', 'Crystal Ball', 'Wizard Hat', 'Little Dragon',
          'Mermaid Tail', 'Fairy House', 'Shooting Star', 'Magic Wand', 'Spell Book',
          'Treasure Chest', 'Floating Island', 'Jellyfish', 'Friendly Ghost', 'Genie Lamp',
          'Ringed Planet', 'Rocket', 'Magic Lantern', 'Crystal Gem', 'Wizard Cat',
        ],
      },
      {
        index: 4,
        name: "Nanou's Collection",
        colors: ['#ffe9a8', '#9c2c4c'],
        levels: [
          'Paris at Night', 'Luxury Crown', 'Romantic Rose Garden', 'Dream Island', 'Portrait of a Dreamer',
          'Eiffel Sunset', 'Golden Mirror', 'Designer Handbag', 'Red Lipstick', 'Pearl Necklace',
          'Macaron Tower', 'Graceful Swan', 'Peacock', 'Carousel', 'Jewelry Box',
          'Rose Window', 'Ferris Wheel', 'Paper Lanterns', 'Royal Black Cat', 'Dream Mansion',
          // the five giant masterpieces
          'Grand Palace at Dusk', 'Coral Kingdom', 'Balloon Festival', 'Moonlit Window', "Nanou's Dream World",
        ],
      },
    ],
  },
  dreamblocks: {
    id: 'dreamblocks',
    name: 'Dream Blocks',
    short: 'Blocks',
    tagline: 'Fill the lines, wake Duddley.',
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
        name: 'First Groceries',
        colors: ['#c9f3e3', '#3fa58f'],
        levels: [
          'Milk & Cookies', 'Breakfast Basics', 'Fruit Basket', 'Juice Morning', 'Little Lunchbox',
          'Yoghurt Time', 'Egg Day', 'Cheese Corner', 'Pink Lemonade', 'Salad Bowl',
          'Berry Best', 'Butter & Jam', 'Banana Bunch', 'Soup Sunday', 'Pancake Plans',
          'Corner Shop', 'Apple Crisp', 'Veggie Patch', 'Picnic Prep', 'Smoothie Station',
          'Toast Toppings', 'Milkshake Mix', 'Midweek Meals', 'Snack Drawer', 'Full Little Fridge',
        ],
      },
      {
        index: 1,
        name: 'Market Day',
        colors: ['#ffe2a8', '#e08a3c'],
        levels: [
          'Farmers Market', 'Flour & Flowers', 'Fish Stall', 'Citrus Stand', 'Tomato Tuesday',
          'Garden Greens', 'Honey Harvest', 'Cheese Wheel', 'Mushroom Pick', 'Pumpkin Haul',
          'Melon Season', "Baker's Dozen", 'Olive Grove', 'Pepper Trio', 'Corn Crop',
          'Root Cellar', 'Berry Crates', 'Herb Garden', 'Deli Counter', 'Grape Escape',
          'Pickle Jars', 'Dairy Farm', 'Orchard Run', 'Soup Stock', 'Market Haul',
        ],
      },
      {
        index: 2,
        name: 'Party Time',
        colors: ['#ffc9dd', '#d2568a'],
        levels: [
          'Birthday Bash', 'Movie Night', 'Pizza Party', 'Sundae Bar', 'Pool Party',
          'Taco Table', 'Cupcake Stack', 'Soda Fountain', 'Cheese Board', 'Garden Barbecue',
          'Sleepover Snacks', 'Ice Pop Rainbow', 'Donut Dozen', 'Burger Night', 'Mocktail Hour',
          'Game Night', 'Fondue Fun', 'Picnic Party', 'Chocolate Fountain', 'Sparkling Toast',
          'Popcorn & Pop', 'Candy Counter', 'Brunch Club', 'Midnight Snack', 'The Big Party',
        ],
      },
      {
        index: 3,
        name: 'World Kitchen',
        colors: ['#bfe0ff', '#4a7fd0'],
        levels: [
          'Sushi Evening', 'Pasta Pronto', 'Curry House', 'Dim Sum Cart', 'Tapas Table',
          'Ramen Shop', 'Greek Salad', 'Croissant Café', 'Noodle Market', 'Mango Lassi',
          'Bento Box', 'Mezze Plates', 'Kimchi Kitchen', 'Churro Stand', 'Poke Bowl',
          'Alpine Cheese', 'Stroopwafel Stop', 'Gelato Bar', 'Paella Pan', 'Bubble Tea',
          'Fish & Chips', 'Falafel Wraps', 'Maple Morning', 'Spice Route', 'Around the World',
        ],
      },
      {
        index: 4,
        name: "Nanou's Feast",
        colors: ['#ffe08a', '#a8385c'],
        levels: [
          'Royal Breakfast', 'Strawberry Palace', 'Golden Grocery', 'Afternoon Tea', 'Velvet Desserts',
          'Moonlight Supper', 'Crystal Drinks', 'Candlelit Dinner', 'Rose Garden Brunch', 'Lobster Ball',
          'Macaron Dream', 'Starry Banquet', "Chef's Masterpiece", 'Winter Wonder Feast', 'Summer Gala',
          'Truffle Treasure', 'Cat Café Supply', 'Dream Bakery', 'Enchanted Pantry', 'Lavender Lunch',
          'Grand Buffet', 'Midnight Feast', 'Royal Wedding Cake', 'The Dream Pantry', "Nanou's Dream Fridge",
        ],
      },
    ],
  },
};

/** Every game, in the order of the hub. */
export const GAME_IDS: GameId[] = ['dreamrooms', 'jeweldreams', 'dreamblocks', 'fridgedreams'];
/** The games that are played level by level. */
export const LEVEL_GAMES: LevelGameId[] = ['dreamrooms', 'jeweldreams', 'fridgedreams'];
export const isLevelGame = (g: GameId): g is LevelGameId => g !== 'dreamblocks';

const LEVEL_PREFIX: Record<LevelGameId, string> = { dreamrooms: 'dr', jeweldreams: 'jd', fridgedreams: 'fd' };

export const levelCount = (g: LevelGameId) => GAMES[g].worlds.reduce((n, w) => n + w.levels.length, 0);

export function levelName(g: LevelGameId, index: number): string {
  const w = GAMES[g].worlds[worldIndex(index)];
  return w?.levels[index % PER_WORLD] ?? `Level ${index + 1}`;
}

export function worldOf(g: LevelGameId, index: number): WorldMeta {
  return GAMES[g].worlds[worldIndex(index)];
}

/** Stable level id used for saves and the leaderboard. */
export const levelId = (g: LevelGameId, index: number) => `${LEVEL_PREFIX[g]}-${String(index + 1).padStart(3, '0')}`;
