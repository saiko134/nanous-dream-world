/**
 * Podium stickers: every player decorates the front of their own podium block
 * with them, and everybody sees the result on the leaderboard.
 *
 * The drawings live in src/ui/stickers.tsx (keyed by the same id); the server
 * knows the ids too (supabase/setup.sql, checked by tests/server-facts).
 */
import type { Rarity } from './cosmetics';

export type StickerId = 'kaboom' | 'portal' | 'hexHeart' | 'meow' | 'thunder' | 'clawMarks' | 'nightPaw' | 'doomPlanet' | 'badFish' | 'ironMask'
  | 'blossom' | 'bigWave' | 'donut' | 'rocketCat' | 'snowGlobe' | 'goldenAnkh' | 'rainbow' | 'sushiCat' | 'ufo' | 'treasure' | 'ghostCat' | 'zoomies'
  | 'redBus' | 'teaPot' | 'rainyDay' | 'cheerio' | 'phoneBox' | 'nightBus' | 'mindTheCat'
  | 'fishAndChips' | 'percy' | 'potion' | 'loveBus' | 'spellBook' | 'bigClock' | 'riverBridge'
  | 'partyBus' | 'guardCat' | 'royalBus' | 'crownPaw' | 'goldTicket'
  | 'teamCog'
  | 'yarnBall' | 'toastCat' | 'cactusHug' | 'bobaCat' | 'moonNap' | 'boomBox' | 'pizzaCat' | 'dinoCat' | 'balloonCat' | 'crystalBall' | 'neonCat' | 'goldDisc'
  | 'daukey' | 'dudleyPixel' | 'blackOlives' | 'dudleyVariant';

export interface StickerDef {
  id: StickerId;
  name: string;
  rarity: Rarity;
  tagline: string;
  /** where it comes from: the Doomsday pass (when it says nothing), the London pass, a big chest on the Dream Road, the great clock, or the shop */
  from?: 'road' | 'london' | 'clock' | 'shop';
  /** in the shop: what it costs */
  price?: number;
}

export const STICKERS: StickerDef[] = [
  { id: 'kaboom', name: 'Ka-Boom!', rarity: 'common', tagline: 'Announce yourself. Loudly.' },
  { id: 'portal', name: 'Green Portal', rarity: 'rare', tagline: 'Nobody knows where it leads.' },
  { id: 'hexHeart', name: 'Hex Heart', rarity: 'rare', tagline: 'Beats to its own spell.' },
  { id: 'meow', name: 'Evil Laugh', rarity: 'common', tagline: 'Every villain needs a laugh.' },
  { id: 'thunder', name: 'Thunder Bolt', rarity: 'rare', tagline: 'Straight out of the storm.' },
  { id: 'clawMarks', name: 'Claw Marks', rarity: 'epic', tagline: 'I was here first.' },
  { id: 'nightPaw', name: 'Night Paw', rarity: 'epic', tagline: 'Silent steps, glowing prints.' },
  { id: 'doomPlanet', name: 'Doomed Planet', rarity: 'epic', tagline: 'It had it coming.' },
  { id: 'badFish', name: 'Bad Fish', rarity: 'legendary', tagline: 'Do not eat after midnight.' },
  { id: 'ironMask', name: 'The Iron Mask', rarity: 'mythic', tagline: 'Only for those who went all the way.' },
  { id: 'donut', name: 'Purrfect Donut', rarity: 'common', from: 'road', tagline: 'Has been licked. Sorry.' },
  { id: 'rainbow', name: 'Two Happy Clouds', rarity: 'common', from: 'road', tagline: 'One of them is asleep.' },
  { id: 'blossom', name: 'Cherry Blossom', rarity: 'rare', from: 'road', tagline: 'Spring, but forever.' },
  { id: 'ghostCat', name: 'Boo!', rarity: 'rare', from: 'road', tagline: 'Life number eight.' },
  { id: 'zoomies', name: 'Zoomies', rarity: 'rare', from: 'road', tagline: 'Three in the morning. Every morning.' },
  { id: 'bigWave', name: 'The Big Wave', rarity: 'rare', from: 'road', tagline: 'He watched it from a safe distance.' },
  { id: 'sushiCat', name: 'Sushi Nap', rarity: 'epic', from: 'road', tagline: 'Best blanket in the house.' },
  { id: 'snowGlobe', name: 'Snow Globe', rarity: 'epic', from: 'road', tagline: 'Please do not shake the cat.' },
  { id: 'rocketCat', name: 'Lift-Off', rarity: 'epic', from: 'road', tagline: 'Next stop: the moon. Then dinner.' },
  { id: 'ufo', name: 'Fish Abduction', rarity: 'epic', from: 'road', tagline: 'They come in peace. For the fish.' },
  { id: 'goldenAnkh', name: 'The Golden Ankh', rarity: 'legendary', from: 'road', tagline: 'Nine lives, guaranteed.' },
  { id: 'treasure', name: 'Mine. All Mine.', rarity: 'legendary', from: 'road', tagline: 'If I fits, I sits.' },
  { id: 'redBus', name: 'Red Double-Decker', rarity: 'common', from: 'london', tagline: 'Upstairs, front row. Always.' },
  { id: 'teaPot', name: 'Granny’s Teapot', rarity: 'common', from: 'london', tagline: 'Good for eleven cups and one spill.' },
  { id: 'rainyDay', name: 'Lovely Weather', rarity: 'common', from: 'london', tagline: 'It is only a drizzle.' },
  { id: 'cheerio', name: 'Cheerio!', rarity: 'common', from: 'london', tagline: 'Leaves the room like a gentleman.' },
  { id: 'phoneBox', name: 'Meowphone Box', rarity: 'rare', from: 'london', tagline: 'He called. He said nothing. He hung up.' },
  { id: 'nightBus', name: 'Night Bus', rarity: 'rare', from: 'london', tagline: 'Next stop: bed.' },
  { id: 'mindTheCat', name: 'Mind the Cat', rarity: 'rare', from: 'london', tagline: 'He lies exactly where you want to walk.' },
  { id: 'fishAndChips', name: 'Fish, no Chips', rarity: 'rare', from: 'london', tagline: 'You may have the chips.' },
  { id: 'percy', name: 'Percy in a Hat', rarity: 'rare', from: 'london', tagline: 'Coo, I say.' },
  { id: 'potion', name: 'Homework Potion', rarity: 'epic', from: 'london', tagline: 'Shake well. Step back.' },
  { id: 'loveBus', name: 'Love Bus', rarity: 'epic', from: 'london', tagline: 'Two seats, one blanket.' },
  { id: 'spellBook', name: 'Book of Small Spells', rarity: 'epic', from: 'london', tagline: 'Chapter one: more dinner.' },
  { id: 'bigClock', name: 'Bong!', rarity: 'epic', from: 'london', tagline: 'Every hour. On the hour. On your roof.' },
  { id: 'riverBridge', name: 'Sunset at the Bridge', rarity: 'epic', from: 'london', tagline: 'Best seen from a small red boat.' },
  { id: 'partyBus', name: 'Purrty Bus', rarity: 'legendary', from: 'london', tagline: 'Dance floor upstairs.' },
  { id: 'guardCat', name: 'On Duty', rarity: 'legendary', from: 'london', tagline: 'Do not tickle.' },
  { id: 'royalBus', name: 'The Royal Bus', rarity: 'legendary', from: 'london', tagline: 'It waves at you.' },
  { id: 'crownPaw', name: 'By Royal Paw', rarity: 'mythic', from: 'london', tagline: 'Signed, sealed and slightly chewed.' },
  { id: 'goldTicket', name: 'London 2027', rarity: 'mythic', from: 'london', tagline: 'I was there. All one hundred tiers.' },
  { id: 'teamCog', name: 'Teamwork', rarity: 'epic', from: 'clock', tagline: 'One cog does nothing. All of them wake a tower.' },
  { id: 'yarnBall', name: 'All Wound Up', rarity: 'common', from: 'shop', price: 400, tagline: 'The ball won. Again.' },
  { id: 'toastCat', name: 'Breakfast Loaf', rarity: 'common', from: 'shop', price: 500, tagline: 'Warm, square and a little buttery.' },
  { id: 'cactusHug', name: 'Free Hugs', rarity: 'rare', from: 'shop', price: 800, tagline: 'It means well.' },
  { id: 'boomBox', name: 'Turn It Up', rarity: 'rare', from: 'shop', price: 900, tagline: 'The neighbours love it. Probably.' },
  { id: 'bobaCat', name: 'Bubble Tea Bath', rarity: 'rare', from: 'shop', price: 1000, tagline: 'He only came for the pearls.' },
  { id: 'moonNap', name: 'Moon Nap', rarity: 'rare', from: 'shop', price: 1100, tagline: 'Do not disturb until dinner.' },
  { id: 'pizzaCat', name: 'Just One Slice', rarity: 'epic', from: 'shop', price: 1800, tagline: 'It was a whole one this morning.' },
  { id: 'balloonCat', name: 'Up and Away', rarity: 'epic', from: 'shop', price: 2000, tagline: 'There is no plan for coming down.' },
  { id: 'dinoCat', name: 'Dudleysaurus', rarity: 'epic', from: 'shop', price: 2200, tagline: 'Sixty-five million years old. Still hungry.' },
  { id: 'crystalBall', name: 'I See Dinner', rarity: 'epic', from: 'shop', price: 2400, tagline: 'It is always dinner.' },
  { id: 'neonCat', name: 'Open All Night', rarity: 'legendary', from: 'shop', price: 3600, tagline: 'Come in. He never sleeps. Well, he does.' },
  { id: 'goldDisc', name: 'Golden Purr', rarity: 'legendary', from: 'shop', price: 4000, tagline: 'One million purrs sold.' },
  { id: 'blackOlives', name: 'Black olives', rarity: 'rare', from: 'shop', price: 1000, tagline: 'Sliced. 220 grams of pure happiness.' },
  { id: 'dudleyPixel', name: 'Dudley (stardew)', rarity: 'epic', from: 'shop', price: 2000, tagline: 'Up at six, asleep by half past six.' },
  { id: 'dudleyVariant', name: 'Dudley Variant', rarity: 'legendary', from: 'shop', price: 3000, tagline: 'From another universe. He means no harm.' },
  { id: 'daukey', name: 'Daukey', rarity: 'legendary', from: 'shop', price: 3600, tagline: 'Too cool for the pond.' },
];
/** the ones you can buy: a few of them lie in the shop every day */
export const SHOP_STICKERS = STICKERS.filter((s) => s.from === 'shop');

export const STICKER_MAP = Object.fromEntries(STICKERS.map((s) => [s.id, s])) as Record<StickerId, StickerDef>;

/** One sticker on a podium block. Short names: this travels to the server. */
export interface PlacedSticker {
  s: StickerId;
  /** middle of the sticker, in percent of the block */
  x: number;
  y: number;
  /** turned by this many degrees */
  r: number;
  /** size in percent of the normal size */
  z: number;
}

export const MAX_PLACED = 6;
export const STICKER_SIZE = { min: 60, max: 170, start: 100 } as const;
/** a sticker's width at 100 %, as a share of the block's width */
export const STICKER_SHARE = 0.36;

const num = (v: unknown, lo: number, hi: number, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(hi, Math.max(lo, v))) : fallback);

/** Whatever comes from a save or the server: only real stickers, on the block, never too many. */
export function cleanPodium(raw: unknown, owned?: readonly StickerId[]): PlacedSticker[] {
  if (!Array.isArray(raw)) return [];
  const out: PlacedSticker[] = [];
  for (const p of raw) {
    if (!p || typeof p !== 'object') continue;
    const q = p as Record<string, unknown>;
    if (typeof q.s !== 'string' || !Object.hasOwn(STICKER_MAP, q.s)) continue;
    const s = q.s as StickerId;
    if (owned && !owned.includes(s)) continue;
    out.push({ s, x: num(q.x, 0, 100, 50), y: num(q.y, 0, 100, 50), r: num(q.r, -180, 180, 0), z: num(q.z, STICKER_SIZE.min, STICKER_SIZE.max, 100) });
    if (out.length >= MAX_PLACED) break;
  }
  return out;
}
