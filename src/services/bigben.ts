/**
 * The great clock on the server: what everybody turned together, and who did.
 * Without a server (an offline build, the sandbox) only this player turns it;
 * the preview of the season has a few example helpers.
 */
import { create } from 'zustand';
import { BEN, BEN_PREVIEW } from '../config/bigben';
import { SKIN_MAP, type SkinId, type Worn } from '../config/cosmetics';
import { cleanFacts, freshBen, heard, isThere, totalOf } from '../core/bigben';
import { useGame } from '../core/store';
import { ONLINE, call } from './server';

export interface Helper {
  id: string;
  name: string;
  skin: SkinId;
  accessories: Worn;
  cogs: number;
  isYou: boolean;
}
interface Clock {
  helpers: Helper[];
  state: 'idle' | 'busy' | 'failed';
  /** when the server was heard last */
  at: number;
}
export const useClockHelpers = create<Clock>()(() => ({ helpers: [], state: 'idle', at: 0 }));

const whole = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? Math.floor(x) : 0);
export function readHelpers(raw: unknown, me: string | null | undefined): Helper[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((h) => typeof h?.id === 'string' && typeof h.name === 'string' && whole(h.cogs))
    .map((h) => ({ id: h.id, name: h.name, skin: SKIN_MAP[h.skin as SkinId] ? h.skin : 'original', accessories: h.accessories && typeof h.accessories === 'object' ? h.accessories : {}, cogs: whole(h.cogs), isYou: h.id === me }));
}

/** the clock as the server tells it (clock_now in setup.sql) */
export function hearClock(raw: any, me?: string | null) {
  if (!raw || raw.id !== BEN.id) return;
  const ben = heard(useGame.getState().ben, { total: whole(raw.total), mine: whole(raw.mine), facts: cleanFacts(raw) });
  if (ben !== useGame.getState().ben) useGame.setState({ ben });
  useClockHelpers.setState({ helpers: readHelpers(raw.helpers, me), state: 'idle', at: Date.now() });
}

let asking: Promise<void> | null = null;
/** Asks how the clock is doing; at most once in `every` milliseconds. */
export function lookAtClock(every = 0): Promise<void> {
  if (!ONLINE || !useGame.getState().profile || !isThere(useGame.getState().ben)) return Promise.resolve();
  if (asking) return asking;
  if (Date.now() - useClockHelpers.getState().at < every) return Promise.resolve();
  useClockHelpers.setState({ state: 'busy' });
  asking = (async () => {
    // the own cogs first: then the list never shows less than you turned
    const { sendScores } = await import('./leaderboard');
    await sendScores().catch(() => undefined);
    const r = await call<{ ok: boolean; player?: string; clock?: unknown }>('great_clock');
    if (r?.ok) hearClock(r.clock, r.player);
    useClockHelpers.setState({ state: 'idle' });
  })()
    .catch(() => useClockHelpers.setState({ state: 'failed' }))
    .finally(() => {
      asking = null;
    });
  return asking;
}

/** Everybody who helped, you included, the busiest first. */
export function helpersNow(list: Helper[], s: ReturnType<typeof useGame.getState>): Helper[] {
  const others = list.filter((h) => !h.isYou);
  const { profile, ben } = s;
  const you: Helper[] = profile && ben.cogs ? [{ id: list.find((h) => h.isYou)?.id ?? profile.id, name: profile.name, skin: s.equippedSkin, accessories: s.equipped, cogs: ben.cogs, isYou: true }] : [];
  return [...others, ...you].sort((a, b) => b.cogs - a.cogs || a.name.localeCompare(b.name));
}

/** `?sandbox&london&clock=1200`: so many cogs, turned by a few examples (never in the real game) */
export function previewClock() {
  if (BEN_PREVIEW === null) return;
  const looks: [string, SkinId, Worn, number][] = [
    ['Example Mila', 'strawberry', {}, 26],
    ['Example Sam', 'captainCosmo', {}, 21],
    ['Example Noor', 'original', { head: 'bowlerRose', neck: 'unionScarf' }, 15],
    ['Example Cas', 'windUp', {}, 11],
    ['Example Vera', 'original', { back: 'auroraWings' }, 9],
    ['Example Dot', 'bumblebee', {}, 4],
  ];
  const mine = Math.round(BEN_PREVIEW * 0.14);
  const helpers = looks.map(([name, skin, accessories, share], i): Helper => ({ id: `example-${i}`, name, skin, accessories, cogs: Math.round((BEN_PREVIEW! * share) / 100), isYou: false })).filter((h) => h.cogs);
  const total = helpers.reduce((n, h) => n + h.cogs, mine);
  const now = useGame.getState().ben;
  // (only once: whatever is turned in the preview stays)
  if (totalOf(now) < BEN_PREVIEW) useGame.setState({ ben: { ...freshBen(), total: Math.max(total, BEN_PREVIEW), cogs: mine, sent: mine } });
  useClockHelpers.setState({ helpers: helpers.map((h, i) => (i ? h : { ...h, cogs: h.cogs + Math.max(0, BEN_PREVIEW! - total) })) });
}
