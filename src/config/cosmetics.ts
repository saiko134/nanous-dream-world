/**
 * Central cosmetics configuration: rarities, skins, accessories and shop
 * collections. Everything here is purely cosmetic — no gameplay advantage.
 *
 * Adding a skin: add an entry to SKINS and a builder in src/cat/skins.ts
 * (keyed by the same id). Every screen picks it up automatically.
 */
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export const RARITIES: Record<Rarity, { label: string; order: number; color: string; deep: string; glow: string }> = {
  common: { label: 'Common', order: 0, color: '#d7cfe0', deep: '#8e839c', glow: 'rgba(230,220,245,.55)' },
  rare: { label: 'Rare', order: 1, color: '#79c1fb', deep: '#2f6fb4', glow: 'rgba(121,193,251,.6)' },
  epic: { label: 'Epic', order: 2, color: '#b48cf6', deep: '#5f3cb0', glow: 'rgba(180,140,246,.65)' },
  legendary: { label: 'Legendary', order: 3, color: '#f6cd6a', deep: '#a06b16', glow: 'rgba(246,205,106,.75)' },
  mythic: { label: 'Mythic', order: 4, color: '#ff9bd0', deep: '#7b2fa6', glow: 'rgba(255,155,208,.8)' },
};

/** An outfit is bought in the shop or claimed in the pass. Nothing ever turns up in the Locker by itself. */
export type UnlockRule =
  | { type: 'default' }
  | { type: 'shop'; price: number }
  /** a reward of the pass (which tier: src/config/battlepass.ts); never for sale */
  | { type: 'pass' }
  /** the reward for a full set in the album (which set: src/config/album.ts); never for sale */
  | { type: 'album' }
  /** the reward for all six boss plushies in the house (src/config/furniture.ts); never for sale */
  | { type: 'plush' };

export type SkinId =
  | 'original'
  | 'cozy'
  | 'dreamer'
  | 'strawberry'
  | 'angel'
  | 'royal'
  | 'celestial'
  | 'crimsonHex'
  | 'pantherPrincess'
  | 'drDuddley'
  | 'sundaeBest'
  | 'tidalKing'
  | 'frostPrince'
  | 'captainCosmo'
  | 'sakuraShogun'
  | 'sunPharaoh'
  | 'captainBlackpaw'
  | 'moonwing'
  | 'finalBoss';

export interface SkinDef {
  id: SkinId;
  name: string;
  rarity: Rarity;
  tagline: string;
  unlock: UnlockRule;
  /** Two colours used for cards, frames and backgrounds of this skin. */
  theme: [string, string];
}

export const SKINS: SkinDef[] = [
  {
    id: 'original',
    name: 'Original',
    rarity: 'common',
    tagline: 'Just you. Big eyes, soft paws, pure charm.',
    unlock: { type: 'default' },
    theme: ['#cbb8f2', '#6f5bbf'],
  },
  {
    id: 'cozy',
    name: 'Cozy',
    rarity: 'rare',
    tagline: 'An oversized knit hoodie for lazy Sundays.',
    unlock: { type: 'shop', price: 500 },
    theme: ['#f7c6dc', '#b77fb5'],
  },
  {
    id: 'dreamer',
    name: 'Dreamer',
    rarity: 'rare',
    tagline: 'Starry pyjamas and a sleepy nightcap.',
    unlock: { type: 'shop', price: 700 },
    theme: ['#b9cdfa', '#5a6bc4'],
  },
  {
    id: 'strawberry',
    name: 'Strawberry',
    rarity: 'epic',
    tagline: 'Sweet, juicy and a little bit cheeky.',
    unlock: { type: 'shop', price: 900 },
    theme: ['#ffb3c1', '#d23e5c'],
  },
  {
    id: 'angel',
    name: 'Angel',
    rarity: 'epic',
    tagline: 'Tiny wings and a golden halo. Mostly innocent.',
    unlock: { type: 'shop', price: 1200 },
    theme: ['#fff1d1', '#d7a85b'],
  },
  {
    id: 'royal',
    name: 'Royal',
    rarity: 'legendary',
    tagline: 'A golden crown and a velvet cape. Bow, humans.',
    unlock: { type: 'shop', price: 2000 },
    theme: ['#e88aa2', '#7a1834'],
  },
  {
    id: 'celestial',
    name: 'Celestial',
    rarity: 'mythic',
    tagline: 'Woven from moonlight and the quietest stars.',
    unlock: { type: 'shop', price: 3500 },
    theme: ['#9f8cff', '#22154f'],
  },
  {
    id: 'crimsonHex',
    name: 'Crimson Hex',
    rarity: 'epic',
    tagline: 'A little witch with a lot of chaos in the paws.',
    unlock: { type: 'pass' },
    theme: ['#ff7d8f', '#6d0d24'],
  },
  {
    id: 'pantherPrincess',
    name: 'Panther Princess',
    rarity: 'legendary',
    tagline: 'Royal blood, silver claws and brilliant ideas.',
    unlock: { type: 'pass' },
    theme: ['#b79bff', '#1d1540'],
  },
  {
    id: 'drDuddley',
    name: 'Dr. Dudley',
    rarity: 'mythic',
    tagline: 'Kneel before the Doctor. Or bring him a snack.',
    unlock: { type: 'pass' },
    theme: ['#7fe3a0', '#0f3a25'],
  },
  {
    id: 'sundaeBest',
    name: 'Sundae Best',
    rarity: 'epic',
    tagline: 'Dressed up, with a cherry on top.',
    unlock: { type: 'album' },
    theme: ['#ffb9d6', '#a63a6c'],
  },
  {
    id: 'tidalKing',
    name: 'Tidal King',
    rarity: 'legendary',
    tagline: 'Rules the seven seas. Still hates bath time.',
    unlock: { type: 'album' },
    theme: ['#6fe6dc', '#0b3f7a'],
  },
  {
    id: 'frostPrince',
    name: 'Frost Prince',
    rarity: 'legendary',
    tagline: 'Ice in his crown, warmth in his paws.',
    unlock: { type: 'album' },
    theme: ['#bfeaff', '#1c3f96'],
  },
  {
    id: 'captainCosmo',
    name: 'Captain Cosmo',
    rarity: 'legendary',
    tagline: 'One small step for a cat. One giant nap for catkind.',
    unlock: { type: 'album' },
    theme: ['#ffb067', '#1f2a5c'],
  },
  {
    id: 'sakuraShogun',
    name: 'Sakura Shogun',
    rarity: 'mythic',
    tagline: 'Two swords, a thousand blossoms, nine lives.',
    unlock: { type: 'album' },
    theme: ['#ff9fc2', '#7a0d24'],
  },
  {
    id: 'sunPharaoh',
    name: 'Sun Pharaoh',
    rarity: 'mythic',
    tagline: 'Worshipped for five thousand years. Rightly so.',
    unlock: { type: 'album' },
    theme: ['#ffd76a', '#16357f'],
  },
  {
    id: 'captainBlackpaw',
    name: 'Captain Blackpaw',
    rarity: 'legendary',
    tagline: 'Feared on every sea. Except at bedtime.',
    unlock: { type: 'album' },
    theme: ['#ff9a6a', '#4a0f20'],
  },
  {
    id: 'moonwing',
    name: 'Moonwing Monarch',
    rarity: 'mythic',
    tagline: 'Where he lands, flowers grow.',
    unlock: { type: 'album' },
    theme: ['#a9f5b0', '#3a2286'],
  },
  {
    id: 'finalBoss',
    name: 'The Final Boss',
    rarity: 'mythic',
    tagline: 'He beat them all. Now they work for him.',
    unlock: { type: 'plush' },
    theme: ['#ff7fbe', '#2a1454'],
  },
];

export const SKIN_MAP = Object.fromEntries(SKINS.map((s) => [s.id, s])) as Record<SkinId, SkinDef>;

export type AccessorySlot = 'head' | 'face' | 'neck';
export type AccessoryId =
  | 'pinkBow'
  | 'flowerCrown'
  | 'heartGlasses'
  | 'bellCollar'
  | 'bowTie'
  | 'pearlNecklace'
  | 'villainMonocle'
  | 'emeraldCowl'
  | 'hexHalo'
  | 'portalGoggles'
  | 'stormHelm'
  | 'moonclaw'
  | 'starVisor'
  | 'ironCrown'
  | 'propellerCap'
  | 'rubberDuck'
  | 'butterflies'
  | 'captainHat'
  | 'toadstool'
  | 'rainCloud'
  | 'pixelShades'
  | 'snorkel'
  | 'roseForYou'
  | 'rainbowScarf'
  | 'goldenCatch'
  | 'fairyLights'
  | 'friendLocket'
  | 'sleepMask'
  | 'chefHat'
  | 'builderHat'
  | 'goldenKey'
  | 'partyHat';

export interface AccessoryDef {
  id: AccessoryId;
  name: string;
  slot: AccessorySlot;
  rarity: Rarity;
  /** null: a reward, never for sale */
  price: number | null;
  /** where a reward comes from: the pass (when it says nothing), a big chest on the Dream Road, Dudley's house, or New Year's Eve */
  from?: 'road' | 'home' | 'newyear';
  tagline: string;
}

export const ACCESSORIES: AccessoryDef[] = [
  { id: 'pinkBow', name: 'Pink Bow', slot: 'head', rarity: 'common', price: 250, tagline: 'A satin bow, tied just so.' },
  { id: 'bellCollar', name: 'Bell Collar', slot: 'neck', rarity: 'common', price: 200, tagline: 'Jingles with every step.' },
  { id: 'bowTie', name: 'Velvet Bow Tie', slot: 'neck', rarity: 'rare', price: 350, tagline: 'Dressed for the gala.' },
  { id: 'heartGlasses', name: 'Heart Glasses', slot: 'face', rarity: 'rare', price: 450, tagline: 'Sees the world in pink.' },
  { id: 'flowerCrown', name: 'Flower Crown', slot: 'head', rarity: 'epic', price: 600, tagline: 'Picked in the dream meadow.' },
  { id: 'pearlNecklace', name: 'Pearl Necklace', slot: 'neck', rarity: 'epic', price: 700, tagline: 'Seven perfect moon pearls.' },
  { id: 'villainMonocle', name: 'Villain Monocle', slot: 'face', rarity: 'rare', price: null, tagline: 'For reading evil plans. And menus.' },
  { id: 'emeraldCowl', name: 'Emerald Cowl', slot: 'neck', rarity: 'rare', price: null, tagline: 'Held together by two golden paws.' },
  { id: 'hexHalo', name: 'Hex Halo', slot: 'head', rarity: 'epic', price: null, tagline: 'Floating crystals, humming softly.' },
  { id: 'portalGoggles', name: 'Portal Goggles', slot: 'head', rarity: 'rare', price: null, tagline: 'See where you are about to end up.' },
  { id: 'stormHelm', name: 'Storm Helm', slot: 'head', rarity: 'epic', price: null, tagline: 'Winged, weatherproof and worthy.' },
  { id: 'moonclaw', name: 'Moonclaw', slot: 'neck', rarity: 'epic', price: null, tagline: 'Silver claws that glow at night.' },
  { id: 'starVisor', name: 'Star Visor', slot: 'face', rarity: 'epic', price: null, tagline: 'The future is bright. Wear this.' },
  { id: 'ironCrown', name: 'Iron Crown', slot: 'head', rarity: 'legendary', price: null, tagline: 'Heavy is the head. Worth it.' },
  { id: 'propellerCap', name: 'Propeller Cap', slot: 'head', rarity: 'rare', price: null, from: 'road', tagline: 'Cleared for take-off. Any minute now.' },
  { id: 'pixelShades', name: 'Pixel Shades', slot: 'face', rarity: 'rare', price: null, from: 'road', tagline: 'Deal with it.' },
  { id: 'rainbowScarf', name: 'Rainbow Scarf', slot: 'neck', rarity: 'rare', price: null, from: 'road', tagline: 'Grandma knitted. And knitted. And knitted.' },
  { id: 'toadstool', name: 'Toadstool Cap', slot: 'head', rarity: 'epic', price: null, from: 'road', tagline: 'Comes with its own ladybird.' },
  { id: 'roseForYou', name: 'A Rose for You', slot: 'face', rarity: 'epic', price: null, from: 'road', tagline: 'Smooth. Very smooth.' },
  { id: 'rubberDuck', name: 'Captain Quack', slot: 'head', rarity: 'epic', price: null, from: 'road', tagline: 'The only good thing about bath time.' },
  { id: 'fairyLights', name: 'Fairy Lights', slot: 'neck', rarity: 'epic', price: null, from: 'road', tagline: 'Every evening is a party.' },
  { id: 'snorkel', name: 'Deep Diver', slot: 'face', rarity: 'epic', price: null, from: 'road', tagline: 'Fish spotted. Repeat: fish spotted.' },
  { id: 'butterflies', name: 'Butterfly Friends', slot: 'head', rarity: 'legendary', price: null, from: 'road', tagline: 'They like it best between his ears.' },
  { id: 'rainCloud', name: 'Personal Weather', slot: 'head', rarity: 'legendary', price: null, from: 'road', tagline: 'Light showers, with a chance of naps.' },
  { id: 'goldenCatch', name: 'The Golden Catch', slot: 'neck', rarity: 'legendary', price: null, from: 'road', tagline: 'Eighteen carats. Zero calories.' },
  { id: 'captainHat', name: "Captain's Tricorn", slot: 'head', rarity: 'legendary', price: null, from: 'road', tagline: 'The terror of the seven sofas.' },
  { id: 'friendLocket', name: 'Best Friends Locket', slot: 'neck', rarity: 'epic', price: null, from: 'home', tagline: 'Wait for it… there you both are.' },
  { id: 'sleepMask', name: 'Five More Minutes', slot: 'face', rarity: 'epic', price: null, from: 'home', tagline: 'Awake? Barely.' },
  { id: 'chefHat', name: 'Chef Dudley', slot: 'head', rarity: 'legendary', price: null, from: 'home', tagline: 'Today on the menu: fish, with fish.' },
  { id: 'builderHat', name: 'Master Builder', slot: 'head', rarity: 'epic', price: null, from: 'home', tagline: 'He pointed. You did the work.' },
  { id: 'goldenKey', name: 'The Golden Key', slot: 'neck', rarity: 'legendary', price: null, from: 'home', tagline: 'Opens every door. And every tin.' },
  { id: 'partyHat', name: 'Midnight Party Hat', slot: 'head', rarity: 'legendary', price: null, from: 'newyear', tagline: 'Three… two… one… MEOW!' },
];

export const ACCESSORY_MAP = Object.fromEntries(ACCESSORIES.map((a) => [a.id, a])) as Record<AccessoryId, AccessoryDef>;

/** what the shop sells */
export const SHOP_ACCESSORIES = ACCESSORIES.filter((a): a is AccessoryDef & { price: number } => a.price !== null);

/** a whole outfit the player wants to keep: everything he wore together */
export interface SavedLook {
  skin: SkinId;
  accessories: Partial<Record<AccessorySlot, AccessoryId>>;
}
export const MAX_LOOKS = 12;

/** Skins that occupy an accessory slot hide the accessory in that slot. */
export const SKIN_OCCUPIES: Partial<Record<SkinId, AccessorySlot[]>> = {
  royal: ['head', 'neck'],
  strawberry: ['head'],
  dreamer: ['head'],
  angel: [],
  celestial: ['head'],
  cozy: [],
  crimsonHex: ['head', 'neck'],
  pantherPrincess: ['head', 'face', 'neck'],
  drDuddley: ['head', 'face', 'neck'],
  sundaeBest: ['head', 'neck'],
  tidalKing: ['head', 'neck'],
  frostPrince: ['head', 'neck'],
  captainCosmo: ['head', 'face', 'neck'],
  sakuraShogun: ['head', 'neck'],
  sunPharaoh: ['head', 'face', 'neck'],
  captainBlackpaw: ['head', 'neck'],
  moonwing: ['head', 'neck'],
  finalBoss: ['head', 'neck'],
};

export interface CollectionDef {
  id: string;
  name: string;
  tagline: string;
  skins: SkinId[];
  accessories: AccessoryId[];
  /** Discount applied to the summed price of the items not yet owned. */
  discount: number;
  theme: [string, string];
}

export const COLLECTIONS: CollectionDef[] = [
  {
    id: 'sweet-picnic',
    name: 'Sweet Picnic',
    tagline: 'Strawberries, ribbons and rose-tinted days.',
    skins: ['strawberry'],
    accessories: ['pinkBow', 'heartGlasses'],
    discount: 0.25,
    theme: ['#ffc2cf', '#d23e5c'],
  },
  {
    id: 'royal-gala',
    name: 'Royal Gala',
    tagline: 'Everything a tiny monarch needs.',
    skins: ['royal'],
    accessories: ['pearlNecklace', 'bowTie'],
    discount: 0.25,
    theme: ['#f6cd6a', '#7a1834'],
  },
  {
    id: 'slumber-party',
    name: 'Slumber Party',
    tagline: 'Pyjamas, hoodies and flower crowns till dawn.',
    skins: ['dreamer', 'cozy'],
    accessories: ['flowerCrown'],
    discount: 0.25,
    theme: ['#c9d7ff', '#6a58c4'],
  },
];

export function skinPrice(skin: SkinDef): number | null {
  return skin.unlock.type === 'shop' ? skin.unlock.price : null;
}
