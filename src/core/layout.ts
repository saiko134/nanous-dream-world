/**
 * The rules of decorating: what the save knows about every thing in the
 * house, what is still in the cupboard, how cosy it all is, and which wishes
 * of Duddley came true. Pure functions, without 3D; the sizes of things and
 * what fits where are the business of src/home.
 */
import { DECOR_MAP, FIRST_DECOR, ROOMS, SLOTS, SLOT_MAP, isPaperSlot, roomOf, type RoomId } from '../config/home';
import type { AccessoryId } from '../config/cosmetics';
import { FURN_MAP, HOUSE_MAP, MOST, ROOM_FULL, WISHES, houseLevel, housePrize, worthOf, type HousePrize, type Wish } from '../config/furniture';

/** one thing in the house */
export interface Thing {
  /** a number of its own */
  n: number;
  id: string;
  /** which room (see ROOMS) */
  r: number;
  /** seen from the middle of the room; on a wall `z` is not used */
  x: number;
  y: number;
  z: number;
  /** how far it is turned, in steps of 15 degrees */
  t: number;
  /** another colour than the usual one */
  v?: number;
  /** a size bigger or smaller: -2 … 2 */
  s?: number;
  /** a lamp or a television that is switched off */
  off?: 1;
}

/** the part of Duddley's home that is about decorating */
export interface Stuff {
  owned: string[];
  /** more of the same: copies on top of the one in `owned` */
  extra: Record<string, number>;
  stuff: Thing[];
  /** walls and floors, by slot */
  placed: Record<string, string>;
  /** the most cosy it has ever been */
  cosy: number;
  /** the house level whose presents have been given */
  house: number;
  wishes: string[];
}

export const PAPER_SLOTS = SLOTS.filter((s) => isPaperSlot(s.id));
const startOf = (slot: string) => FIRST_DECOR.find((id) => id.startsWith(`${slot}-`))!;
export const FIRST_PAPERS: Record<string, string> = Object.fromEntries(PAPER_SLOTS.map((s) => [s.id, startOf(s.id)]));

/** where the windows were (and the one in the tree house) */
const WINDOWS: [room: RoomId, x: number, y: number, v: number][] = [
  ['kitchen', -1.5, 3.3, 0],
  ['living', -1.45, 3.4, 1],
  ['bath', -1.35, 3.5, 2],
  ['bedroom', -1.4, 3.3, 3],
  ['tree', 0, 3.4, 4],
];
/** the arrangement of the first version of the house, as things that can go anywhere */
export function fromSlots(placed: Record<string, string> = {}): Thing[] {
  const list: Thing[] = WINDOWS.map(([room, x, y, v], i) => ({ n: i + 1, id: 'window', r: roomOf(room), x, y, z: 0, t: 0, ...(v ? { v } : {}) }));
  SLOTS.filter((s) => !isPaperSlot(s.id)).forEach((s) => {
    const id = placed[s.id] && DECOR_MAP[placed[s.id]]?.slot === s.id ? placed[s.id] : startOf(s.id);
    const [x, y, z] = s.at;
    const wall = z < -2.5;
    list.push({ n: list.length + 1, id, r: roomOf(s.room), x, y: wall ? y : 0, z: wall ? 0 : z, t: 0 });
  });
  return list;
}

const known = (map: object, id: string) => Object.prototype.hasOwnProperty.call(map, id);
/** how many of this one you have */
export const have = (h: Pick<Stuff, 'owned' | 'extra'>, id: string) => (h.owned.includes(id) ? (FURN_MAP[id]?.first ?? 1) + (h.extra[id] ?? 0) : 0);
export const inUse = (stuff: Thing[], id: string) => stuff.reduce((n, t) => n + (t.id === id ? 1 : 0), 0);
/** how many are waiting in the cupboard */
export const spare = (h: Pick<Stuff, 'owned' | 'extra' | 'stuff'>, id: string) => Math.max(0, have(h, id) - inUse(h.stuff, id));
export const nextNumber = (stuff: Thing[]) => stuff.reduce((m, t) => Math.max(m, t.n), 0) + 1;

const num = (v: unknown, lo: number, hi: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);
const short = (v: number) => Math.round(v * 100) / 100;

/** Whatever is in the save (or came from somebody else) becomes a list of things that can stand in a house. */
export function cleanStuff(raw: unknown, own: Pick<Stuff, 'owned' | 'extra'> | null): Thing[] {
  const out: Thing[] = [];
  const left = new Map<string, number>();
  const full = ROOMS.map(() => 0);
  for (const x of Array.isArray(raw) ? raw : []) {
    if (!x || typeof x !== 'object') continue;
    const t = x as Partial<Thing>;
    if (typeof t.id !== 'string' || !known(FURN_MAP, t.id)) continue;
    const r = Math.floor(num(t.r, 0, ROOMS.length - 1, 0));
    const n = left.get(t.id) ?? (own ? have(own, t.id) : MOST);
    if (n < 1 || full[r] >= ROOM_FULL) continue;
    left.set(t.id, n - 1);
    full[r]++;
    const c: Thing = {
      n: Math.floor(num(t.n, 1, 1e6, 0)),
      id: t.id,
      r,
      x: short(num(t.x, -3, 3, 0)),
      y: short(num(t.y, 0, 6, 0)),
      z: short(num(t.z, -2.6, 2.4, 0)),
      t: ((Math.round(num(t.t, -240, 240, 0)) % 24) + 24) % 24,
    };
    if (typeof t.v === 'number') c.v = Math.floor(num(t.v, 0, 9, 0));
    const s = Math.round(num(t.s, -2, 2, 0));
    if (s) c.s = s;
    if (t.off) c.off = 1;
    if (!c.n || out.some((o) => o.n === c.n)) c.n = nextNumber(out);
    out.push(c);
  }
  // no cat without a bath and a bed
  for (const [need, slot] of [
    ['tub', 'bTub'],
    ['bed', 'nBed'],
  ] as const) {
    const r = roomOf(SLOT_MAP[slot].room);
    if (out.some((t) => t.r === r && FURN_MAP[t.id].need === need)) continue;
    const [x, , z] = SLOT_MAP[slot].at;
    const id = startOf(slot);
    // it may be standing in another room
    const other = out.findIndex((t) => t.id === id);
    if (other >= 0 && (!own || have(own, id) <= inUse(out, id))) out.splice(other, 1);
    out.push({ n: nextNumber(out), id, r, x, y: 0, z, t: 0 });
  }
  return out;
}

export function cleanPapers(raw: unknown, own: string[] | null): Record<string, string> {
  const out = { ...FIRST_PAPERS };
  const p = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  for (const s of PAPER_SLOTS) {
    const id = p[s.id];
    if (typeof id === 'string' && fitsSlot(id, s.id) && (!own || own.includes(id))) out[s.id] = id;
  }
  return out;
}
/** wallpaper on walls, floors on floors, and a fence around the garden */
export function fitsSlot(id: string, slot: string): boolean {
  const d = known(HOUSE_MAP, id) ? HOUSE_MAP[id] : undefined;
  if (!d || !isPaperSlot(slot)) return false;
  return slot.endsWith('Floor') ? !!d.floor : slot === 'gWall' ? !!d.fence : !!d.wall;
}

/** Everything about decorating that is in the save, made whole. */
export function cleanHouse(h: Partial<Stuff>, owned: string[]): Stuff {
  const extra: Record<string, number> = {};
  if (h.extra && typeof h.extra === 'object')
    for (const [id, n] of Object.entries(h.extra)) {
      const k = Math.floor(num(n, 0, MOST - 1, 0));
      if (k && owned.includes(id) && known(FURN_MAP, id)) extra[id] = k;
    }
  const own = { owned, extra };
  // a save of before you could move things
  const raw = Array.isArray(h.stuff) ? h.stuff : fromSlots(h.placed);
  const s: Stuff = {
    ...own,
    stuff: cleanStuff(raw, own),
    placed: cleanPapers(h.placed, owned),
    cosy: 0,
    house: Math.floor(num(h.house, 1, 99, 1)),
    wishes: Array.isArray(h.wishes) ? WISHES.map((w) => w.id).filter((id) => h.wishes!.includes(id)) : [],
  };
  s.cosy = Math.max(Math.floor(num(h.cosy, 0, 1e6, 0)), cosyOf(s));
  return s;
}

/* ---------------- cosy points and house levels ---------------- */

/** Points for everything that has a place in the house. Different things make it cosy, not ten of the same. */
export function cosyOf(s: Pick<Stuff, 'stuff' | 'placed'>): number {
  const seen = new Map<string, number>();
  let sum = 0;
  for (const t of s.stuff) {
    const n = seen.get(t.id) ?? 0;
    seen.set(t.id, n + 1);
    const w = worthOf(FURN_MAP[t.id]);
    sum += n === 0 ? w : n === 1 ? Math.floor(w / 2) : 0;
  }
  for (const id of new Set(Object.values(s.placed))) sum += worthOf(HOUSE_MAP[id]);
  return sum;
}
export const levelOf = (s: Pick<Stuff, 'cosy'>) => houseLevel(s.cosy).level;
/** the next house level whose presents are waiting, or 0 */
export const waitingHouse = (s: Pick<Stuff, 'cosy' | 'house'>) => (levelOf(s) > s.house ? s.house + 1 : 0);
/** the garden opens with its present */
export const isOpen = (s: Pick<Stuff, 'house'>, room: number) => s.house >= (ROOMS[room].level ?? 1);
export const openRooms = (s: Pick<Stuff, 'house'>) => ROOMS.map((_, i) => i).filter((i) => isOpen(s, i));

export function openHouseLevel<T extends Stuff>(s: T): { home: T; level: number; prizes: HousePrize[]; coins: number; wear: AccessoryId[] } | null {
  const level = waitingHouse(s);
  if (!level) return null;
  const prizes = housePrize(level);
  const owned = [...s.owned];
  const wear: AccessoryId[] = [];
  let coins = 0;
  for (const p of prizes) {
    if (p.kind === 'wear') wear.push(p.id);
    if (p.kind === 'decor' && !owned.includes(p.id)) owned.push(p.id);
    if (p.kind === 'coins') coins += p.amount;
  }
  return { home: { ...s, owned, house: level }, level, prizes, coins, wear };
}

/* ---------------- wishes ---------------- */

/** how far a wish is: [there, needed] */
export function wishProgress(s: Pick<Stuff, 'stuff' | 'placed'>, w: Wish): [number, number] {
  if (w.paper)
    return [
      Math.min(
        w.paper,
        PAPER_SLOTS.reduce((n, p) => n + (s.placed[p.id] !== FIRST_PAPERS[p.id] ? 1 : 0), 0),
      ),
      w.paper,
    ];
  const room = w.room ? roomOf(w.room) : -1;
  const here = s.stuff.filter((t) => room < 0 || t.r === room);
  if (w.set) {
    // together in one room: the room that has the most of them counts
    const best = Math.max(0, ...ROOMS.map((_, r) => w.set!.filter((g) => here.some((t) => t.r === r && g.includes(t.id))).length));
    return [best, w.set.length];
  }
  const kinds = new Set(here.filter((t) => (w.ids ? w.ids.includes(t.id) : w.cats!.includes(FURN_MAP[t.id].cat))).map((t) => t.id));
  return [Math.min(w.n, kinds.size), w.n];
}
export const LIST = 3;
/** the wishes on his list now */
export function openWishes(s: Pick<Stuff, 'cosy' | 'house' | 'wishes'>): Wish[] {
  return WISHES.filter((w) => !s.wishes.includes(w.id) && (w.level ?? 1) <= s.house).slice(0, LIST);
}
export const grantable = (s: Stuff): Wish[] => openWishes(s).filter((w) => wishProgress(s, w)[0] >= wishProgress(s, w)[1]);
export function grantWish<T extends Stuff & { hearts: number }>(s: T, id: string): { home: T; coins: number } | null {
  const w = openWishes(s).find((x) => x.id === id);
  if (!w) return null;
  const [a, b] = wishProgress(s, w);
  if (a < b) return null;
  return { home: { ...s, wishes: [...s.wishes, id], hearts: s.hearts + 10 }, coins: w.coins };
}

/** how many things are waiting because of the house: a level to open, a wish that came true */
export const houseCalls = (s: Stuff) => (waitingHouse(s) ? 1 : 0) + grantable(s).length;

/** Which of the things you have are not in the house now. */
export function cupboard(s: Pick<Stuff, 'owned' | 'extra' | 'stuff'>): { id: string; n: number }[] {
  return s.owned
    .filter((id) => known(FURN_MAP, id))
    .map((id) => ({ id, n: spare(s, id) }))
    .filter((x) => x.n > 0)
    .reverse();
}
export const roomName = (id: RoomId) => ROOMS[roomOf(id)].name.toLowerCase();
