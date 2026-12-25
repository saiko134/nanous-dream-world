/**
 * Visiting each other. Online: the functions of supabase/setup.sql, which keep
 * the rules (one stroke and one present a day, no free text). In the sandbox:
 * two example houses, so that everything can be tried without a server.
 */
import { create } from 'zustand';
import { ACCESSORY_MAP, SKIN_MAP, type AccessoryId, type AccessorySlot, type SkinId, type Worn } from '../config/cosmetics';
import { decodeStyle, encodeStyle } from '../config/style';
import { dayOf } from '../core/care';
import { SANDBOX, useGame } from '../core/store';
import { cleanCard, houseCard, unopened, type Guest, type GuestLine, type HouseCard } from '../core/visits';
import { ONLINE, call } from './server';

export interface Door extends Guest {
  cosy: number;
  hearts: number;
  /** strokes from visitors, ever */
  pets: number;
  /** what you did here today */
  petted: boolean;
  gifted: boolean;
  /** only in the sandbox: not a real player */
  example?: boolean;
}
export interface OpenHouse extends Door {
  home: HouseCard;
}
export type Nice = { ok: true } | { ok: false; reason: 'today' | 'closed' | 'enough' | 'first' | 'own' };

export interface HouseService {
  doors(): Promise<Door[]>;
  visit(id: string): Promise<OpenHouse | null>;
  nice(id: string, what: 'pet' | 'gift', gift?: string, note?: number): Promise<Nice>;
  book(): Promise<GuestLine[]>;
  /** null: the door closes */
  save(card: HouseCard | null): Promise<boolean>;
}

/* ---------------- what comes back from the server ---------------- */

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);
function guestOf(raw: any): Guest {
  const accessories: Worn = {};
  const style = encodeStyle(decodeStyle(raw?.accessories?.style));
  if (style) accessories.style = style;
  for (const [slot, id] of Object.entries(raw?.accessories && typeof raw.accessories === 'object' ? raw.accessories : {}))
    if (typeof id === 'string' && Object.hasOwn(ACCESSORY_MAP, id) && ACCESSORY_MAP[id as AccessoryId].slot === slot) accessories[slot as AccessorySlot] = id as AccessoryId;
  return {
    id: String(raw?.id ?? ''),
    name: String(raw?.name ?? '').slice(0, 16),
    skin: typeof raw?.skin === 'string' && Object.hasOwn(SKIN_MAP, raw.skin) ? (raw.skin as SkinId) : 'original',
    accessories,
  };
}
const doorOf = (raw: any): Door => ({ ...guestOf(raw), cosy: num(raw?.cosy), hearts: num(raw?.hearts), pets: num(raw?.pets), petted: !!raw?.petted, gifted: !!raw?.gifted });
export function linesOf(raw: unknown): GuestLine[] {
  return (Array.isArray(raw) ? raw : [])
    .filter((l) => l && num(l.n) > 0 && (l.kind === 'pet' || l.kind === 'gift'))
    .map((l) => ({ n: num(l.n), kind: l.kind, ...(l.kind === 'gift' ? { gift: String(l.gift ?? ''), note: num(l.note) } : {}), at: Date.parse(l.at) || 0, guest: guestOf(l) }));
}

const online: HouseService = {
  doors: async () => ((await call<any>('open_doors')).doors ?? []).map(doorOf),
  async visit(id) {
    const r = await call<any>('visit_house', { host: id });
    if (!r.ok) return null;
    const home = cleanCard(r.home);
    return { ...doorOf({ ...r, cosy: home.cosy, hearts: home.hearts }), home };
  },
  nice: (id, what, gift, note) => call<any>('be_nice', { host: id, what, gift: gift ?? null, note: note ?? null }),
  book: async () => linesOf((await call<any>('guest_book')).lines),
  save: async (card) => !!(await call<any>('save_house', { house: card })).ok,
};

const offline: HouseService = { doors: async () => [], visit: async () => null, nice: async () => ({ ok: false, reason: 'closed' }), book: async () => [], save: async () => true };
/** the examples are only fetched when somebody opens a door in the sandbox */
const sandbox: HouseService = {
  doors: () => import('./houseExamples').then((m) => m.examples.doors()),
  visit: (id) => import('./houseExamples').then((m) => m.examples.visit(id)),
  nice: (...a) => import('./houseExamples').then((m) => m.examples.nice(...a)),
  book: () => import('./houseExamples').then((m) => m.examples.book()),
  save: async () => true,
};
export const houses: HouseService = ONLINE ? online : SANDBOX ? sandbox : offline;
/** is there anywhere to go? */
export const HAS_VISITS = ONLINE || SANDBOX;

/* ---------------- the guest book ---------------- */

interface Post {
  lines: GuestLine[];
  at: number;
}
export const usePost = create<Post>(() => ({ lines: [], at: 0 }));
let asking: Promise<void> | null = null;
/** Looks whether somebody came by; not more often than every few minutes, unless you ask for it. */
export function fetchPost(now = false): Promise<void> {
  if (!HAS_VISITS || !useGame.getState().profile) return Promise.resolve();
  if (!now && Date.now() - usePost.getState().at < 4 * 60_000) return Promise.resolve();
  asking ??= houses
    .book()
    .then((lines) => usePost.setState({ lines, at: Date.now() }))
    .finally(() => (asking = null));
  return asking;
}
/** how many lines of the guest book are new */
export const useNewPost = () => {
  const lines = usePost((s) => s.lines);
  const post = useGame((s) => s.home.post);
  return unopened(post, lines).length;
};

/* ---------------- your own house ---------------- */

/** the player keeps the door shut */
export const SHUT = 'house:shut';
/** today's day, for thank-yous */
export const today = () => dayOf(Date.now());

/** Keeps what others see up to date: shortly after the start, and a while after every change. */
export function startHouseSync(): () => void {
  if (!ONLINE) return () => {};
  let timer = 0;
  let sent = '';
  const plan = (ms: number) => {
    clearTimeout(timer);
    timer = window.setTimeout(send, ms);
  };
  const send = () => {
    const s = useGame.getState();
    if (!s.profile) return;
    const card = s.flags[SHUT] ? null : houseCard(s.home);
    const text = JSON.stringify(card);
    if (text === sent) return;
    houses.save(card).then(
      (ok) => {
        if (ok) sent = text;
        // not on the leaderboard yet: that is a matter of seconds
        else plan(60_000);
      },
      () => plan(90_000),
    );
  };
  // (after the scores: whoever has a house is on the board first)
  plan(11_000);
  const unsub = useGame.subscribe((s, p) => {
    if (s.home.stuff !== p.home.stuff || s.home.placed !== p.home.placed || s.home.cosy !== p.home.cosy || s.home.house !== p.home.house || s.flags[SHUT] !== p.flags[SHUT] || s.profile !== p.profile)
      plan(12_000);
  });
  return () => {
    clearTimeout(timer);
    unsub();
  };
}
