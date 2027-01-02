/**
 * When which season is on. One place, so the pass, the paintings and whatever
 * else belongs to a season change in the very same moment.
 */

/** the Doomsday pass ends in the night of 26 to 27 December (midnight in Amsterdam), and London 2027 begins right away: it lasts one month and a day */
export const LONDON_STARTS = Date.UTC(2026, 11, 26, 23, 0, 0);
export const LONDON_ENDS = Date.UTC(2027, 0, 28, 20, 0, 0);

/**
 * `?sandbox&london` shows the season before it begins, in a throw-away save:
 * the clock of the seasons runs ahead. It does nothing in the real game,
 * because the sandbox never talks to the server and is gone with the tab.
 */
const query = typeof location === 'undefined' ? null : new URLSearchParams(location.search);
export const LONDON_PREVIEW = !!query?.has('sandbox') && query.has('london');
/** `?sandbox&london&gift`: and with the present in the first chest (give_pieces in supabase/setup.sql) */
export const GIFT_PREVIEW = LONDON_PREVIEW && !!query?.has('gift');
/** `?sandbox&london&delivery`: and Dudley on his way with coins (give_coins in supabase/setup.sql) */
export const COINS_PREVIEW = LONDON_PREVIEW && !!query?.has('delivery');
/** `?sandbox&london&golden`: and with the golden pieces that everybody gets (core/gifts.ts) */
export const GOLD_PREVIEW = LONDON_PREVIEW && !!query?.has('golden');
const AHEAD = LONDON_PREVIEW ? Math.max(0, LONDON_STARTS + 60_000 - Date.now()) : 0;
/** the time for everything that belongs to a season */
export const seasonNow = () => Date.now() + AHEAD;

/**
 * What comes along with London and not a minute sooner: the way to 100%
 * (Dudley's moon), the leaderboard about it and 10,000 trophies for the endless
 * games. Decided once, when the game opens; it opens again by itself when the
 * season turns (ui/useSeason.ts). supabase/setup.sql switches at the same time.
 */
export const MOON_ON = seasonNow() >= LONDON_STARTS;
/** `?sandbox&london&moon=60`: and with Dudley's moon already that full (core/moonPreview.ts) */
export const MOON_PREVIEW = LONDON_PREVIEW && query?.has('moon') ? Number(query.get('moon')) || 0 : null;
