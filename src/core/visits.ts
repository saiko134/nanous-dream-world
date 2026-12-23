/**
 * Visiting each other: what others get to see of your house, the presents you
 * can leave behind, and the guest book. Pure functions, without a server.
 */
import { SLOT_MAP, isPaperSlot, type FoodId } from '../config/home';
import { DECOR_MAP } from '../config/home';
import { houseLevel } from '../config/furniture';
import type { AccessoryId, AccessorySlot, SkinId } from '../config/cosmetics';
import { FIRST_PAPERS, cleanStuff, type Stuff, type Thing } from './layout';

/** what travels to the server: the rooms, and nothing about how he is doing or what you own */
export interface HouseCard {
  stuff: Thing[];
  placed: Record<string, string>;
  cosy: number;
  /** the house level: which rooms are open */
  house: number;
  hearts: number;
}
export const houseCard = (h: Stuff & { hearts: number }): HouseCard => ({
  stuff: h.stuff,
  // only what differs from a new house
  placed: Object.fromEntries(Object.entries(h.placed).filter(([slot, id]) => id !== FIRST_PAPERS[slot])),
  cosy: h.cosy,
  house: h.house,
  hearts: h.hearts,
});
const whole = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : lo);
/** Whatever comes back from the server becomes a house that can be built. */
export function cleanCard(raw: unknown): HouseCard {
  const c = (raw && typeof raw === 'object' ? raw : {}) as Partial<HouseCard>;
  const placed: Record<string, string> = { ...FIRST_PAPERS };
  for (const [slot, id] of Object.entries(c.placed && typeof c.placed === 'object' ? c.placed : {}))
    if (Object.hasOwn(SLOT_MAP, slot) && isPaperSlot(slot) && typeof id === 'string' && Object.hasOwn(DECOR_MAP, id) && DECOR_MAP[id].slot === slot) placed[slot] = id;
  const cosy = whole(c.cosy, 0, 1e6);
  return { stuff: cleanStuff(c.stuff, null), placed, cosy, house: Math.max(1, Math.min(houseLevel(cosy).level, whole(c.house, 1, 999))), hearts: whole(c.hearts, 0, 1e9) };
}

/* ---------------- presents and words ---------------- */

export interface VisitGift {
  id: string;
  name: string;
  food?: FoodId;
  coins?: number;
}
/** also listed in supabase/setup.sql (checked by tests/visits) */
export const VISIT_GIFTS: VisitGift[] = [
  { id: 'fish', name: 'Fresh Fish', food: 'fish' },
  { id: 'cookie', name: 'Star Cookie', food: 'cookie' },
  { id: 'popsicle', name: 'Rainbow Ice', food: 'popsicle' },
  { id: 'cake', name: 'Party Cake', food: 'cake' },
  { id: 'coins', name: '60 coins', coins: 60 },
];
export const VISIT_GIFT_MAP = Object.fromEntries(VISIT_GIFTS.map((g) => [g.id, g])) as Record<string, VisitGift>;
/** what you can write on the label: only these, so nobody ever gets something nasty */
export const NOTES = ['What a lovely house!', 'Your Duddley is so sweet!', 'I love your colours!', 'Come and visit me too!', 'A little something for you', 'Happy New Year!'];
/** for the first few presents you leave on a day you get something back */
export const THANKS = 40;
export const THANKS_A_DAY = 3;
/** what a stroke from a visitor is worth */
export const PET_HEARTS = 2;

/* ---------------- the guest book ---------------- */

export interface Guest {
  id: string;
  name: string;
  skin: SkinId;
  accessories: Partial<Record<AccessorySlot, AccessoryId>>;
}
export interface GuestLine {
  /** its number on the server: later ones are higher */
  n: number;
  kind: 'pet' | 'gift';
  gift?: string;
  note?: number;
  at: number;
  guest: Guest;
}
/** the part of the save that remembers what you have had already */
export interface PostState {
  /** everything up to this number has been opened */
  upTo: number;
  /** and these later ones */
  open: number[];
  /** presents you left today that you were thanked for */
  day: string;
  thanks: number;
}
export const freshPost = (): PostState => ({ upTo: 0, open: [], day: '', thanks: 0 });
export function cleanPost(raw: unknown): PostState {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Partial<PostState>;
  const big = Number.MAX_SAFE_INTEGER;
  return {
    upTo: whole(p.upTo, 0, big),
    open: Array.from(new Set((Array.isArray(p.open) ? p.open : []).map((n) => whole(n, 0, big))))
      .filter(Boolean)
      .slice(-300),
    day: typeof p.day === 'string' ? p.day.slice(0, 10) : '',
    thanks: whole(p.thanks, 0, 99),
  };
}
export const isOpened = (p: PostState, l: GuestLine) => l.n <= p.upTo || p.open.includes(l.n);
export const unopened = (p: PostState, lines: GuestLine[]) => lines.filter((l) => !isOpened(p, l));

export interface Haul {
  coins: number;
  foods: FoodId[];
  hearts: number;
}
/** Opens these lines of the guest book. `all`: everything the server sent, to keep the list of opened ones short. */
export function openLines(p: PostState, lines: GuestLine[], all: GuestLine[]): { post: PostState; haul: Haul } {
  const haul: Haul = { coins: 0, foods: [], hearts: 0 };
  let open = [...p.open];
  for (const l of lines) {
    if (isOpened({ ...p, open }, l)) continue;
    open.push(l.n);
    if (l.kind === 'pet') haul.hearts += PET_HEARTS;
    else {
      const g = VISIT_GIFT_MAP[l.gift ?? ''];
      if (g?.food) haul.foods.push(g.food);
      haul.coins += g?.coins ?? 0;
    }
  }
  let upTo = p.upTo;
  if (all.length && all.every((l) => l.n <= upTo || open.includes(l.n))) {
    upTo = Math.max(upTo, ...all.map((l) => l.n));
    open = open.filter((n) => n > upTo);
  }
  return { post: { ...p, upTo, open }, haul };
}
/** You left a present somewhere: a few times a day that brings something back. */
export function thank(p: PostState, day: string): { post: PostState; coins: number } {
  const n = p.day === day ? p.thanks : 0;
  return n >= THANKS_A_DAY ? { post: p, coins: 0 } : { post: { ...p, day, thanks: n + 1 }, coins: THANKS };
}
