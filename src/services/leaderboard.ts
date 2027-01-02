/**
 * Leaderboard service.
 *
 * Two implementations share one interface:
 *  - OfflineLeaderboardService (default): shows only the player on this
 *    device. No made-up players, and nothing is sent anywhere.
 *  - OnlineLeaderboardService: Supabase (automatic sign-in under the player's
 *    own name + RLS + server-side score checks, see /supabase). Only used when
 *    the build is configured with VITE_LEADERBOARD_MODE=online and the public
 *    Supabase URL/key, which needs the owner's approval.
 *
 * The main list is about the way to 100% (Dudley's moon, core/moon.ts). The one
 * with trophies (never coins) is still there: per level only the best result
 * counts (max 40), so a game of 250 levels is capped at 10,000 trophies and
 * Dudley Golf, with those of Dream Rooms in it, at 6,000; the endless games turn points into trophies up to 10,000.
 * The list of an endless game by itself is about something else: the high score.
 */
import { ENDLESS_GAMES, GAME_IDS, LEVEL_GAMES, isLevelGame, levelCount, levelId, type EndlessGameId, type GameId, type LevelGameId, type WallId } from '../config/games';
import { ENDLESS_MAX_TROPHIES, GOLF_MAX_TROPHIES, TROPHIES_MAX_PER_LEVEL, type Pace } from '../config/rewards';
import { SKIN_MAP, type SkinId, type Worn } from '../config/cosmetics';
import { cleanPodium, type PlacedSticker } from '../config/stickers';
import { clearResume, completedCount, endlessOf, gameTrophies, loadResume, useGame, type SaveState } from '../core/store';
import { followPutBacks, newPutBacks, readPutBacks, type PutBack } from '../core/putBack';
import { hearGifts, openedGifts } from '../core/gifts';
import { useNav } from '../app/nav';
import { moonOf, rankAt, rankOf } from '../core/moon';
import { cardOf, cleanCard, type Carded, type PlayerCard } from './playerCard';
import { ONLINE, call, playerId, server } from './server';
import { hearClock } from './bigben';

/** moon: the way to 100% · all: the trophies of all games */
export type BoardFilter = 'moon' | 'all' | GameId;

export interface BoardEntry {
  id: string;
  name: string;
  tag: string;
  skin: SkinId;
  accessories: Worn;
  trophies: Record<GameId, number>;
  completed: Record<LevelGameId, number>;
  /** how many Dream Rooms they finished, when that was still a game */
  rooms: number;
  /** how full Dudley's moon is, in hundredths of a percent, and the rank that comes with it (0 to 5) */
  full: number;
  step: number;
  stars: Record<LevelGameId, number>;
  /** high scores of the endless games */
  best: Record<EndlessGameId, number>;
  /** the stickers on their podium block */
  podium: PlacedSticker[];
  /** when they joined (null: the server does not say) */
  joined: number | null;
  /** collection and stats; null until their game has sent them */
  card: PlayerCard | null;
  isYou: boolean;
}

export interface RankedEntry extends BoardEntry {
  rank: number;
  score: number;
}

export interface BoardResult {
  entries: RankedEntry[];
  you: RankedEntry | null;
  total: number;
}

export interface LeaderboardService {
  readonly mode: 'offline' | 'online';
  fetch(filter: BoardFilter, me: BoardEntry | null, limit?: number): Promise<BoardResult>;
  /** Send the player's best per-level results (online mode validates server-side). */
  submit(save: BoardSave): Promise<void>;
}

/** what the board needs to know about the local player */
type BoardSave = Pick<SaveState, 'profile' | 'records' | 'blocks' | 'wars' | 'jump' | 'pace' | 'putBacks' | 'gifts' | 'equippedSkin' | 'equipped' | 'podium' | 'ben'> & Carded;

export const GAME_MAX_TROPHIES = (g: GameId) => (g === 'pawgolf' ? GOLF_MAX_TROPHIES : isLevelGame(g) ? levelCount(g) * TROPHIES_MAX_PER_LEVEL : ENDLESS_MAX_TROPHIES);

/** the lists that rank the best run instead of the trophies */
export const byHighScore = (filter: BoardFilter): filter is EndlessGameId => filter !== 'moon' && filter !== 'all' && !isLevelGame(filter);

export function scoreOf(e: BoardEntry, filter: BoardFilter) {
  if (filter === 'moon') return e.full;
  if (filter === 'all') return GAME_IDS.reduce((n, g) => n + Math.min(GAME_MAX_TROPHIES(g), e.trophies[g]), 0);
  if (byHighScore(filter)) return e.best[filter];
  return Math.min(GAME_MAX_TROPHIES(filter), e.trophies[filter]);
}

export function rank(list: BoardEntry[], filter: BoardFilter): RankedEntry[] {
  const scored = list.map((e) => ({ ...e, score: scoreOf(e, filter), rank: 0 }));
  scored.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  let prevScore = -1;
  let prevRank = 0;
  scored.forEach((e, i) => {
    e.rank = e.score === prevScore ? prevRank : i + 1;
    prevScore = e.score;
    prevRank = e.rank;
  });
  return scored;
}

/** The local player's entry, derived from the save. */
export function myEntry(save: BoardSave): BoardEntry | null {
  if (!save.profile) return null;
  const moon = moonOf(save);
  return {
    id: save.profile.id,
    name: save.profile.name,
    tag: save.profile.id.replace(/-/g, '').slice(-4).toUpperCase(),
    skin: save.equippedSkin,
    accessories: save.equipped,
    trophies: Object.fromEntries(GAME_IDS.map((g) => [g, gameTrophies(save, g)])) as Record<GameId, number>,
    completed: Object.fromEntries(LEVEL_GAMES.map((g) => [g, completedCount(save, g)])) as Record<LevelGameId, number>,
    rooms: completedCount(save, 'dreamrooms'),
    full: moon.full,
    step: rankOf(save),
    stars: Object.fromEntries(LEVEL_GAMES.map((g) => [g, moon.parts.find((p) => p.id === g)!.have])) as Record<LevelGameId, number>,
    best: Object.fromEntries(ENDLESS_GAMES.map((g) => [g, endlessOf(save, g).best])) as Record<EndlessGameId, number>,
    podium: save.podium,
    joined: save.profile.createdAt,
    card: cardOf(save),
    isYou: true,
  };
}

/* ------------------------------------------------------------------ */
/* Not online: just the player on this device                           */
/* ------------------------------------------------------------------ */

class OfflineLeaderboardService implements LeaderboardService {
  readonly mode = 'offline' as const;

  async fetch(filter: BoardFilter, me: BoardEntry | null): Promise<BoardResult> {
    const entries = rank(me ? [me] : [], filter);
    return { entries, you: entries[0] ?? null, total: entries.length };
  }

  async submit() {
    /* nothing leaves this device */
  }
}

/* ------------------------------------------------------------------ */
/* Online board (Supabase) — inactive until explicitly configured       */
/* ------------------------------------------------------------------ */

/** what every list is sorted by, on the server */
export const COLUMN: Record<BoardFilter, string> = {
  moon: 'completion',
  all: 'total_trophies',
  pawgolf: 'pg_trophies',
  dudleyjump: 'dj_best',
  dreamwars: 'dw_best',
  colorsort: 'cs_trophies',
  dreamblocks: 'db_best',
  fridgedreams: 'fd_trophies',
};

/** One row of the public `leaderboard` view. */
export function entryFromRow(row: Record<string, any>, myId: string | null): BoardEntry {
  const card = cleanCard(row.about);
  const full = Math.max(0, Math.min(10000, row.completion ?? 0));
  return {
    id: row.player_id,
    name: row.name,
    tag: String(row.player_id).replace(/-/g, '').slice(-4).toUpperCase(),
    skin: SKIN_MAP[row.skin as SkinId] ? row.skin : 'original',
    accessories: row.accessories ?? {},
    trophies: {
      pawgolf: row.pg_trophies ?? 0,
      dudleyjump: row.dj_trophies ?? 0,
      dreamwars: row.dw_trophies ?? 0,
      colorsort: row.cs_trophies ?? 0,
      dreamblocks: row.db_trophies ?? 0,
      fridgedreams: row.fd_trophies ?? 0,
    },
    completed: { pawgolf: row.pg_completed ?? 0, colorsort: row.cs_completed ?? 0, fridgedreams: row.fd_completed ?? 0 },
    rooms: row.dr_completed ?? 0,
    full,
    // (a rank stays, also when there are more levels to finish later on)
    step: rankAt(Math.max(full, row.dream_peak ?? 0)),
    stars: { pawgolf: row.pg_stars ?? 0, colorsort: (row.cs_stars ?? 0) + (card?.dream?.extra ?? 0), fridgedreams: (row.fd_stars ?? 0) + (card?.dream?.notes ?? 0) },
    best: { dreamblocks: row.db_best ?? 0, dreamwars: row.dw_best ?? 0, dudleyjump: row.dj_best ?? 0 },
    podium: cleanPodium(row.podium),
    joined: Date.parse(row.joined_at) || null,
    card,
    isYou: row.player_id === myId,
  };
}

/** What the server gets to see: the best result per level, never a trophy total. */
export function payloadOf(save: BoardSave) {
  const results = [];
  for (const g of [...LEVEL_GAMES, 'dreamrooms'] as WallId[])
    for (let i = 0; i < levelCount(g); i++) {
      const rec = save.records[levelId(g, i)];
      if (rec?.completed) results.push({ level_id: levelId(g, i), challenges: rec.challenges, time_ms: rec.bestTimeMs ?? null, moves: rec.bestMoves ?? null });
    }
  return {
    name: save.profile!.name,
    skin: save.equippedSkin,
    accessories: save.equipped,
    podium: save.podium,
    about: cardOf(save),
    results,
    blocks: { points: save.blocks.lifetime, best: save.blocks.best },
    wars: { points: save.wars.lifetime, best: save.wars.best },
    jump: { points: save.jump.lifetime, best: save.jump.best },
    followed: save.putBacks,
    unpacked: openedGifts(save.gifts),
    ...(save.ben.cogs ? { clock: { id: save.ben.id, cogs: save.ben.cogs } } : {}),
  };
}

const SHORT: Record<string, GameId | 'dreamrooms'> = { pg: 'pawgolf', dr: 'dreamrooms', cs: 'colorsort', fd: 'fridgedreams', db: 'dreamblocks', dw: 'dreamwars', dj: 'dudleyjump' };
/** the pace of this player as the server sends it; null for nearly everybody */
export function readPace(raw: any): Pace | null {
  if (typeof raw?.rate !== 'number' || !raw.start) return null;
  const start: Pace['start'] = {};
  for (const [k, g] of Object.entries(SHORT)) start[g] = [Number(raw.start[k]?.[0]) || 0, Number(raw.start[k]?.[1]) || 0];
  return { rate: raw.rate, start };
}

/** a present from the server that this dream has not heard of yet; one it knows, unpacked or not, never comes again */
export const newPresent = (id: unknown, had: SaveState['present']): SaveState['present'] => (typeof id === 'string' && id && had?.id !== id ? { id, open: true } : null);

class OnlineLeaderboardService implements LeaderboardService {
  readonly mode = 'online' as const;

  async fetch(filter: BoardFilter, me: BoardEntry | null, limit = 50): Promise<BoardResult> {
    const c = await server();
    // new results first, so the board never shows you behind your own trophies
    await sendScores().catch(() => {});
    const myId = me ? await playerId() : null;
    const col = COLUMN[filter];
    let query = c.from('leaderboard').select('*', { count: 'exact' }).order(col, { ascending: false }).order('name').limit(limit);
    if (filter !== 'all') query = query.gt(col, 0);
    const { data, error, count } = await query;
    if (error) throw error;
    const entries = rank(
      (data ?? []).map((row: any) => entryFromRow(row, myId)),
      filter,
    );
    let you = entries.find((e) => e.isYou) ?? null;
    if (!you && myId) {
      // further down the list: look up the own row and count who is ahead
      const mine = await c.from('leaderboard').select('*').eq('player_id', myId).maybeSingle();
      if (mine.data) {
        const ahead = await c.from('leaderboard').select('player_id', { count: 'exact', head: true }).gt(col, mine.data[col]);
        const entry = entryFromRow(mine.data, myId);
        you = { ...entry, score: scoreOf(entry, filter), rank: (ahead.count ?? 0) + 1 };
      }
    }
    return { entries, you, total: count ?? entries.length };
  }

  async submit(save: BoardSave) {
    // (when the dream is awake on another device the server leaves everything as it is; services/backup notices that too)
    if (!save.profile) return;
    const r = await call<{ ok: boolean; player?: string; pace?: unknown; present?: unknown; gifts?: unknown; put_back?: unknown; clock?: unknown }>('submit_score', { payload: payloadOf(save) });
    // the game counts like the board does
    if (r?.ok) {
      const pace = readPace(r.pace);
      if (JSON.stringify(pace) !== JSON.stringify(useGame.getState().pace)) useGame.setState({ pace });
      const present = newPresent(r.present, useGame.getState().present);
      if (present) useGame.setState({ present });
      const had = useGame.getState().gifts;
      const gifts = hearGifts(had, r.gifts);
      if (gifts !== had) useGame.setState({ gifts });
      follow(readPutBacks(r.put_back));
      hearClock(r.clock, r.player);
    }
  }
}

/** Follows what was put back on the server; never in the middle of a level, then it waits until the player is back in the menu. */
export function follow(list: PutBack[]) {
  if (!newPutBacks(useGame.getState(), list).length) return;
  const now = () => {
    const fresh = newPutBacks(useGame.getState(), list);
    if (!fresh.length) return;
    useGame.setState(followPutBacks(useGame.getState(), fresh));
    for (const b of fresh) if ((loadResume(b.game)?.levelIndex ?? -1) >= b.level) clearResume(b.game);
  };
  if (!useNav.getState().session) return now();
  const stop = useNav.subscribe((s) => {
    if (s.session) return;
    stop();
    now();
  });
}

export const leaderboard: LeaderboardService = ONLINE ? new OnlineLeaderboardService() : new OfflineLeaderboardService();

/** a change in one of these is worth sending (stats travel along with them) */
const SENT = ['records', 'blocks', 'wars', 'jump', 'profile', 'equippedSkin', 'equipped', 'podium', 'ownedSkins', 'ownedAccessories', 'ownedStickers', 'gifts'] as const satisfies readonly (keyof BoardSave)[];

/** results that the server does not have yet */
let unsent = true;
let sending: Promise<void> | null = null;

/** Send what the server does not have yet; one request at a time. */
export function sendScores(): Promise<void> {
  if (sending) return sending;
  const save = useGame.getState();
  if (!unsent || !save.profile) return Promise.resolve();
  unsent = false;
  sending = leaderboard
    .submit(save)
    .catch((e) => {
      unsent = true;
      throw e;
    })
    .finally(() => {
      sending = null;
    });
  return sending;
}

/**
 * Online mode only: send the best results shortly after the start and a few
 * seconds after progress changes; without a connection, try again later.
 */
export function startScoreSync(): () => void {
  if (leaderboard.mode !== 'online') return () => {};
  let timer = 0;
  const plan = (ms: number) => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      sendScores().catch(() => plan(60_000));
    }, ms);
  };
  plan(5000);
  // the moon also gets fuller in Dudley's house, bit by bit: no hurry with that
  let full = moonOf(useGame.getState()).full;
  let later = 0;
  const unsub = useGame.subscribe((s, prev) => {
    const now = moonOf(s).full;
    const fuller = now !== full;
    full = now;
    // (what the others turned comes in through the same field: only the own cogs are news)
    if (SENT.some((k) => s[k] !== prev[k]) || s.ben.cogs > Math.max(prev.ben.cogs, s.ben.sent)) {
      unsent = true;
      plan(6000);
    } else if (fuller) {
      unsent = true;
      clearTimeout(later);
      later = window.setTimeout(() => plan(0), 30_000);
    }
  });
  return () => {
    clearTimeout(timer);
    clearTimeout(later);
    unsub();
  };
}
