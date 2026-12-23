/**
 * Game registry. The hub, level map, leaderboard and profile read everything
 * from here, so adding another game means adding one entry plus its module.
 *
 * Most games have levels; Dream Blocks and Dream Wars are endless and work with points.
 */
export type LevelGameId = 'dreamrooms' | 'jeweldreams' | 'colorsort' | 'fridgedreams';
export type EndlessGameId = 'dreamblocks' | 'dreamwars';
export type GameId = LevelGameId | EndlessGameId;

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

/** Levels per world (5 worlds × 25 levels = 125 per level game). */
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
          'Power Nap', 'Twelve Shades', 'Final Inspection', 'End of the Rainbow', "Duddley's Masterpiece",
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
          'Warm Croissants', 'Egg Day', 'Cheese Corner', 'Pink Lemonade', 'Salad Bowl',
          'Berry Best', 'Butter & Jam', 'Banana Bunch', 'Soup Sunday', 'First Scoops',
          'Corner Shop', 'Apple Crisp', 'Veggie Patch', 'Picnic Prep', 'Smoothie Station',
          'Toast Toppings', 'Milkshake Mix', 'Frosty Friday', 'Snack Drawer', 'Full Little Fridge',
        ],
      },
      {
        index: 1,
        name: 'Market Day',
        colors: ['#ffe2a8', '#e08a3c'],
        levels: [
          'Farmers Market', 'Flour Power', 'Fish Stall', 'Citrus Stand', 'Tomato Tuesday',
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
          'Grand Buffet', 'Midnight Sundae', 'Royal Wedding Cake', 'The Dream Pantry', "Nanou's Dream Fridge",
        ],
      },
    ],
  },
};

/** Every game, in the order of the hub. */
export const GAME_IDS: GameId[] = ['dreamrooms', 'jeweldreams', 'dreamwars', 'colorsort', 'dreamblocks', 'fridgedreams'];
/** Added in this version: a little badge until you have tried them. */
export const NEW_GAMES: GameId[] = ['dreamwars', 'colorsort'];
/** The games that are played level by level. */
export const LEVEL_GAMES: LevelGameId[] = ['dreamrooms', 'jeweldreams', 'colorsort', 'fridgedreams'];
export const ENDLESS_GAMES: EndlessGameId[] = ['dreamwars', 'dreamblocks'];
export const isLevelGame = (g: GameId): g is LevelGameId => g !== 'dreamblocks' && g !== 'dreamwars';

const LEVEL_PREFIX: Record<LevelGameId, string> = { dreamrooms: 'dr', jeweldreams: 'jd', colorsort: 'cs', fridgedreams: 'fd' };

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
