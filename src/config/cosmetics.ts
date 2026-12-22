/**
 * Central cosmetics configuration: rarities, skins, accessories and shop
 * collections. Everything here is purely cosmetic — no gameplay advantage.
 *
 * Adding a skin: add an entry to SKINS and a builder in src/cat/skins.ts
 * (keyed by the same id). Every screen picks it up automatically.
 */
import type { LevelGameId } from './games';

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export const RARITIES: Record<Rarity, { label: string; order: number; color: string; deep: string; glow: string }> = {
  common: { label: 'Common', order: 0, color: '#d7cfe0', deep: '#8e839c', glow: 'rgba(230,220,245,.55)' },
  rare: { label: 'Rare', order: 1, color: '#79c1fb', deep: '#2f6fb4', glow: 'rgba(121,193,251,.6)' },
  epic: { label: 'Epic', order: 2, color: '#b48cf6', deep: '#5f3cb0', glow: 'rgba(180,140,246,.65)' },
  legendary: { label: 'Legendary', order: 3, color: '#f6cd6a', deep: '#a06b16', glow: 'rgba(246,205,106,.75)' },
  mythic: { label: 'Mythic', order: 4, color: '#ff9bd0', deep: '#7b2fa6', glow: 'rgba(255,155,208,.8)' },
};

export type UnlockRule =
  | { type: 'default' }
  | { type: 'shop'; price: number }
  | { type: 'levels'; game: LevelGameId; count: number; price?: number }
  | { type: 'trophies'; total: number; price?: number }
  /** a reward of the pass (which tier: src/config/battlepass.ts); never for sale */
  | { type: 'pass' };

export type SkinId = 'original' | 'cozy' | 'dreamer' | 'strawberry' | 'angel' | 'royal' | 'celestial' | 'crimsonHex' | 'pantherPrincess' | 'drDuddley';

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
    unlock: { type: 'levels', game: 'dreamrooms', count: 5, price: 700 },
    theme: ['#b9cdfa', '#5a6bc4'],
  },
  {
    id: 'strawberry',
    name: 'Strawberry',
    rarity: 'epic',
    tagline: 'Sweet, juicy and a little bit cheeky.',
    unlock: { type: 'levels', game: 'jeweldreams', count: 5, price: 900 },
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
    unlock: { type: 'trophies', total: 1000, price: 3500 },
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
    name: 'Dr. Duddley',
    rarity: 'mythic',
    tagline: 'Kneel before the Doctor. Or bring him a snack.',
    unlock: { type: 'pass' },
    theme: ['#7fe3a0', '#0f3a25'],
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
  | 'ironCrown';

export interface AccessoryDef {
  id: AccessoryId;
  name: string;
  slot: AccessorySlot;
  rarity: Rarity;
  /** null: a reward of the pass, never for sale */
  price: number | null;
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
];

export const ACCESSORY_MAP = Object.fromEntries(ACCESSORIES.map((a) => [a.id, a])) as Record<AccessoryId, AccessoryDef>;

/** what the shop sells */
export const SHOP_ACCESSORIES = ACCESSORIES.filter((a): a is AccessoryDef & { price: number } => a.price !== null);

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
  const u = skin.unlock;
  if (u.type === 'shop') return u.price;
  if (u.type === 'levels' || u.type === 'trophies') return u.price ?? null;
  return null;
}
