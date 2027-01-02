/**
 * Coins as a present for one player. The owner gives them (give_coins in
 * supabase/setup.sql), the server tells the game, and Dudley brings them
 * (src/screens/Delivery.tsx). The save remembers which ones it has opened, so a
 * present pays once, however often the server mentions it.
 */
export interface Gift {
  id: string;
  coins: number;
  open: boolean;
}
/** more than this is never in one present */
export const GIFT_MAX = 20000;

const isGift = (x: any): x is { id: string; coins: number } => typeof x?.id === 'string' && !!x.id && Number.isInteger(x.coins) && x.coins > 0 && x.coins <= GIFT_MAX;

/**
 * Golden pieces of the painting, for everybody, once (since 3.3.1). Who has
 * them all already gets coins in their place.
 */
export const GOLD_GIFT = { flag: 'goldGift1', pieces: 2, coins: 1500 } as const;

/** what the save had, and what the server sends on top of it; the same list when there is nothing new */
export function hearGifts(had: Gift[], raw: unknown): Gift[] {
  const fresh = (Array.isArray(raw) ? raw : []).filter(isGift).filter((g, i, all) => !had.some((h) => h.id === g.id) && all.findIndex((o) => o.id === g.id) === i);
  return fresh.length ? [...had, ...fresh.map((g) => ({ id: g.id, coins: g.coins, open: false }))] : had;
}
/** the one that Dudley brings next */
export const giftOnItsWay = (list: Gift[]): Gift | null => list.find((g) => !g.open) ?? null;
export const openedGifts = (list: Gift[]) => list.filter((g) => g.open).map((g) => g.id);

/** out of a save */
export const cleanGifts = (raw: unknown): Gift[] => (Array.isArray(raw) ? raw : []).filter(isGift).map((g: any) => ({ id: g.id, coins: g.coins, open: !!g.open }));
