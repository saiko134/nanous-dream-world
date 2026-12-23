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
 * Ranking is by trophies (never coins). Per level only the best result
 * counts (max 40), so a game is capped at 125 × 40 = 5,000 trophies; the
 * endless games turn points into trophies up to the same 5,000.
 */
import { ENDLESS_GAMES, GAME_IDS, LEVEL_GAMES, isLevelGame, levelCount, levelId, type EndlessGameId, type GameId, type LevelGameId } from '../config/games';
import { ENDLESS_MAX_TROPHIES, TROPHIES_MAX_PER_LEVEL } from '../config/rewards';
import { SKIN_MAP, type AccessoryId, type AccessorySlot, type SkinId } from '../config/cosmetics';
import { cleanPodium, type PlacedSticker } from '../config/stickers';
import { completedCount, endlessOf, gameTrophies, SANDBOX, useGame, type SaveState } from '../core/store';
import { cardOf, cleanCard, type PlayerCard } from './playerCard';

export type BoardFilter = 'all' | GameId;

export interface BoardEntry {
  id: string;
  name: string;
  tag: string;
  skin: SkinId;
  accessories: Partial<Record<AccessorySlot, AccessoryId>>;
  trophies: Record<GameId, number>;
  completed: Record<LevelGameId, number>;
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
type BoardSave = Pick<SaveState, 'profile' | 'records' | 'blocks' | 'wars' | 'equippedSkin' | 'equipped' | 'podium' | 'stats' | 'ownedSkins' | 'ownedAccessories' | 'ownedStickers' | 'pass'>;

export const GAME_MAX_TROPHIES = (g: GameId) => (isLevelGame(g) ? levelCount(g) * TROPHIES_MAX_PER_LEVEL : ENDLESS_MAX_TROPHIES);

export function scoreOf(e: BoardEntry, filter: BoardFilter) {
  if (filter === 'all') return GAME_IDS.reduce((n, g) => n + Math.min(GAME_MAX_TROPHIES(g), e.trophies[g]), 0);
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
  return {
    id: save.profile.id,
    name: save.profile.name,
    tag: save.profile.id.replace(/-/g, '').slice(-4).toUpperCase(),
    skin: save.equippedSkin,
    accessories: save.equipped,
    trophies: Object.fromEntries(GAME_IDS.map((g) => [g, gameTrophies(save, g)])) as Record<GameId, number>,
    completed: Object.fromEntries(LEVEL_GAMES.map((g) => [g, completedCount(save, g)])) as Record<LevelGameId, number>,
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

interface OnlineConfig {
  url: string;
  anonKey: string;
}

const COLUMN: Record<BoardFilter, string> = {
  all: 'total_trophies',
  dreamrooms: 'dr_trophies',
  jeweldreams: 'jd_trophies',
  dreamwars: 'dw_trophies',
  colorsort: 'cs_trophies',
  dreamblocks: 'db_trophies',
  fridgedreams: 'fd_trophies',
};

/** One row of the public `leaderboard` view. */
export function entryFromRow(row: Record<string, any>, myId: string | null): BoardEntry {
  return {
    id: row.player_id,
    name: row.name,
    tag: String(row.player_id).replace(/-/g, '').slice(-4).toUpperCase(),
    skin: SKIN_MAP[row.skin as SkinId] ? row.skin : 'original',
    accessories: row.accessories ?? {},
    trophies: { dreamrooms: row.dr_trophies ?? 0, jeweldreams: row.jd_trophies ?? 0, dreamwars: row.dw_trophies ?? 0, colorsort: row.cs_trophies ?? 0, dreamblocks: row.db_trophies ?? 0, fridgedreams: row.fd_trophies ?? 0 },
    completed: { dreamrooms: row.dr_completed ?? 0, jeweldreams: row.jd_completed ?? 0, colorsort: row.cs_completed ?? 0, fridgedreams: row.fd_completed ?? 0 },
    best: { dreamblocks: row.db_best ?? 0, dreamwars: row.dw_best ?? 0 },
    podium: cleanPodium(row.podium),
    joined: Date.parse(row.joined_at) || null,
    card: cleanCard(row.about),
    isYou: row.player_id === myId,
  };
}

/** What the server gets to see: the best result per level, never a trophy total. */
export function payloadOf(save: BoardSave) {
  const results = [];
  for (const g of LEVEL_GAMES)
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
  };
}

class OnlineLeaderboardService implements LeaderboardService {
  readonly mode = 'online' as const;
  private client: Promise<any> | null = null;
  private signingIn: Promise<string> | null = null;
  constructor(private cfg: OnlineConfig) {}

  private sb() {
    this.client ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(this.cfg.url, this.cfg.anonKey, { auth: { persistSession: true, storageKey: 'ndw-auth' } }));
    return this.client;
  }

  /** The player's account on the server; made once, for players with a name. */
  private signIn(): Promise<string> {
    this.signingIn ??= (async () => {
      const c = await this.sb();
      const { data } = await c.auth.getSession();
      if (data.session) return data.session.user.id as string;
      const made = await c.auth.signInAnonymously();
      if (made.error) throw made.error;
      return made.data.user.id as string;
    })().catch((e) => {
      this.signingIn = null;
      throw e;
    });
    return this.signingIn;
  }

  async fetch(filter: BoardFilter, me: BoardEntry | null, limit = 50): Promise<BoardResult> {
    const c = await this.sb();
    const myId = me ? await this.signIn() : null;
    // new results first, so the board never shows you behind your own trophies
    await sendScores().catch(() => {});
    const col = COLUMN[filter];
    let query = c.from('leaderboard').select('*', { count: 'exact' }).order(col, { ascending: false }).order('name').limit(limit);
    if (filter !== 'all') query = query.gt(col, 0);
    const { data, error, count } = await query;
    if (error) throw error;
    const entries = rank((data ?? []).map((row: any) => entryFromRow(row, myId)), filter);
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
    if (!save.profile) return;
    await this.signIn();
    const c = await this.sb();
    const { error } = await c.rpc('submit_score', { payload: payloadOf(save) });
    if (error) throw error;
  }
}

function createService(): LeaderboardService {
  const env = import.meta.env;
  if (!SANDBOX && env.VITE_LEADERBOARD_MODE === 'online' && env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY) {
    return new OnlineLeaderboardService({ url: env.VITE_SUPABASE_URL, anonKey: env.VITE_SUPABASE_ANON_KEY });
  }
  return new OfflineLeaderboardService();
}

export const leaderboard: LeaderboardService = createService();

/** a change in one of these is worth sending (stats travel along with them) */
const SENT = ['records', 'blocks', 'wars', 'profile', 'equippedSkin', 'equipped', 'podium', 'ownedSkins', 'ownedAccessories', 'ownedStickers'] as const satisfies readonly (keyof BoardSave)[];

/** results that the server does not have yet */
let unsent = true;
let sending: Promise<void> | null = null;

/** Send what the server does not have yet; one request at a time. */
function sendScores(): Promise<void> {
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
  const unsub = useGame.subscribe((s, prev) => {
    if (SENT.every((k) => s[k] === prev[k])) return;
    unsent = true;
    plan(6000);
  });
  return () => {
    clearTimeout(timer);
    unsub();
  };
}
