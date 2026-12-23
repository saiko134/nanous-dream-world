/**
 * Old and new: snow around Duddley's house, a party inside, and fireworks on
 * the last evening of the year. All of it follows the player's own clock.
 */
import type { AccessoryId } from './cosmetics';

/** the hat belongs to this one evening: the last of 2026 */
export const HAT: AccessoryId = 'partyHat';
export const HAT_YEAR = 2027;
/** so many rockets until the grand finale */
export const FINALE_AT = 20;
/** the first grand finale of the evening */
export const FINALE_COINS = 500;

/** remembered in the save */
export const HAT_FLAG = `newyear:hat${HAT_YEAR}`;
export const eveFlag = (year: number) => `newyear:eve${year}`;
export const finaleFlag = (year: number) => `newyear:finale${year}`;

/**
 * Only in the sandbox (a throw-away save): `?sandbox&eve` pretends that it is
 * the last evening of the year, `&eve=23:59:30` starts at that moment.
 */
const SHIFT = (() => {
  if (typeof location === 'undefined') return 0;
  const q = new URLSearchParams(location.search);
  const at = q.get('eve');
  if (!q.has('sandbox') || at === null) return 0;
  const [h = 21, m = 0, s = 0] = at ? at.split(':').map(Number) : [];
  return new Date(HAT_YEAR - 1, 11, 31, h || 0, m || 0, s || 0).getTime() - Date.now();
})();
export const partyNow = () => Date.now() + SHIFT;
/** the hour on the clock in Duddley's house */
export const partyHour = () => new Date(partyNow()).getHours();

export interface NewYear {
  /** snow outside */
  snow: boolean;
  /** garlands and balloons inside */
  party: boolean;
  /** 31 December, until the last guests go home at six in the morning */
  eve: boolean;
  /** announce it */
  soon: boolean;
  /** the year that begins */
  year: number;
  /** when it begins */
  midnight: number;
  /** nights to sleep until the 31st */
  nights: number;
}

export function newYear(now = partyNow()): NewYear {
  const d = new Date(now);
  const [y, m, day, h] = [d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()];
  const dec = m === 11;
  const jan = m === 0;
  const year = m > 6 ? y + 1 : y;
  const eve = (dec && day === 31) || (jan && day === 1 && h < 6);
  return {
    snow: (dec && day >= 15) || (jan && day <= 10),
    party: (dec && day >= 26) || (jan && day <= 3),
    eve,
    soon: dec && day >= 20 && !eve,
    year,
    midnight: new Date(year, 0, 1).getTime(),
    nights: dec ? 31 - day : 0,
  };
}
