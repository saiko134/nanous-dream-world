/**
 * Leaderboard service.
 *
 * Two implementations share one interface:
 *  - LocalLeaderboardService (default): runs fully on this device and fills
 *    the board with clearly labelled TEST players so the screens can be
 *    reviewed. Nothing is sent anywhere.
 *  - OnlineLeaderboardService: Supabase (anonymous auth + RLS + server-side
 *    score validation, see /supabase). It is only used when the build is
 *    configured with VITE_LEADERBOARD_MODE=online and the Supabase URL/anon
 *    key — which must not happen before the owner approves going online.
 *
 * Ranking is by trophies (never coins). Per level only the best result
 * counts (max 40), so a game is capped at 125 × 40 = 5,000 trophies; the
 * endless Dream Blocks turns points into trophies up to the same 5,000.
 */
import { GAME_IDS, LEVEL_GAMES, isLevelGame, levelCount, levelId, type GameId, type LevelGameId } from '../config/games';
import { BLOCKS_MAX_TROPHIES, TROPHIES_MAX_PER_LEVEL } from '../config/rewards';
import type { AccessoryId, AccessorySlot, SkinId } from '../config/cosmetics';
import { mulberry32 } from '../core/util';
import { completedCount, gameTrophies, SANDBOX, useGame, type SaveState } from '../core/store';

export type BoardFilter = 'all' | GameId;

export interface BoardEntry {
  id: string;
  name: string;
  tag: string;
  skin: SkinId;
  accessories: Partial<Record<AccessorySlot, AccessoryId>>;
  trophies: Record<GameId, number>;
  completed: Record<LevelGameId, number>;
  /** Dream Blocks high score */
  blocksBest: number;
  isTest: boolean;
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
  readonly mode: 'local-test' | 'online';
  fetch(filter: BoardFilter, me: BoardEntry | null, limit?: number): Promise<BoardResult>;
  /** Send the player's best per-level results (online mode validates server-side). */
  submit(save: BoardSave): Promise<void>;
}

/** what the board needs to know about the local player */
type BoardSave = Pick<SaveState, 'profile' | 'records' | 'blocks' | 'equippedSkin' | 'equipped'>;

export const GAME_MAX_TROPHIES = (g: GameId) => (isLevelGame(g) ? levelCount(g) * TROPHIES_MAX_PER_LEVEL : BLOCKS_MAX_TROPHIES);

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
    blocksBest: save.blocks.best,
    isTest: false,
    isYou: true,
  };
}

/* ------------------------------------------------------------------ */
/* Local test board                                                     */
/* ------------------------------------------------------------------ */

const TEST_NAMES = [
  'Mira', 'Pixel', 'Juno', 'Biscuit', 'Comet', 'Lulu', 'Maple', 'Nova', 'Sunny', 'Willow',
  'Pebble', 'Ziggy', 'Olive', 'Clover', 'Mochi', 'Peach', 'Rosie', 'Indigo', 'Toffee', 'Echo',
];
const TEST_SKINS: SkinId[] = ['original', 'cozy', 'dreamer', 'strawberry', 'angel', 'royal', 'celestial'];
const TEST_ACC: Partial<Record<AccessorySlot, AccessoryId>>[] = [
  {}, { head: 'pinkBow' }, { neck: 'bellCollar' }, { face: 'heartGlasses' }, { head: 'flowerCrown' }, { neck: 'pearlNecklace' }, { neck: 'bowTie' },
];

/** Deterministic, clearly marked test players (never presented as real people). */
export function makeTestPlayers(count = TEST_NAMES.length): BoardEntry[] {
  const r = mulberry32(2026);
  const out: BoardEntry[] = [];
  for (let i = 0; i < count; i++) {
    // a smooth spread from very strong to beginner
    const strength = Math.pow(1 - i / count, 1.35);
    const trophies = {} as Record<GameId, number>;
    const completed = {} as Record<LevelGameId, number>;
    for (const g of LEVEL_GAMES) {
      const n = levelCount(g);
      const done = Math.max(1, Math.min(n, Math.round(n * strength * (0.75 + r() * 0.35))));
      completed[g] = done;
      let t = 0;
      for (let l = 0; l < done; l++) t += 30 + (r() < 0.25 + strength * 0.6 ? 5 : 0) + (r() < 0.15 + strength * 0.5 ? 5 : 0);
      trophies[g] = Math.min(GAME_MAX_TROPHIES(g), t);
    }
    trophies.dreamblocks = Math.min(BLOCKS_MAX_TROPHIES, Math.round(BLOCKS_MAX_TROPHIES * strength * (0.6 + r() * 0.4)) + 20);
    const blocksBest = Math.round((900 + strength * 21000 * (0.6 + r() * 0.6)) / 10) * 10;
    out.push({
      id: `test-${i + 1}`,
      name: `Test ${TEST_NAMES[i % TEST_NAMES.length]}`,
      tag: 'TEST',
      skin: TEST_SKINS[Math.floor(r() * TEST_SKINS.length)],
      accessories: TEST_ACC[Math.floor(r() * TEST_ACC.length)],
      trophies,
      completed,
      blocksBest,
      isTest: true,
      isYou: false,
    });
  }
  return out;
}

class LocalLeaderboardService implements LeaderboardService {
  readonly mode = 'local-test' as const;
  private players = makeTestPlayers();

  async fetch(filter: BoardFilter, me: BoardEntry | null, limit = 50): Promise<BoardResult> {
    const all = me ? [...this.players, me] : [...this.players];
    const ranked = rank(all, filter);
    return { entries: ranked.slice(0, limit), you: ranked.find((e) => e.isYou) ?? null, total: ranked.length };
  }

  async submit() {
    /* local mode: the board reads the save directly */
  }
}

/* ------------------------------------------------------------------ */
/* Online board (Supabase) — inactive until explicitly configured       */
/* ------------------------------------------------------------------ */

interface OnlineConfig {
  url: string;
  anonKey: string;
}

class OnlineLeaderboardService implements LeaderboardService {
  readonly mode = 'online' as const;
  private client: Promise<any> | null = null;
  constructor(private cfg: OnlineConfig) {}

  private async sb() {
    if (!this.client) {
      this.client = import('@supabase/supabase-js').then(async ({ createClient }) => {
        const c = createClient(this.cfg.url, this.cfg.anonKey, { auth: { persistSession: true, storageKey: 'ndw-auth' } });
        const { data } = await c.auth.getSession();
        if (!data.session) await c.auth.signInAnonymously();
        return c;
      });
    }
    return this.client;
  }

  async fetch(filter: BoardFilter, me: BoardEntry | null, limit = 50): Promise<BoardResult> {
    const c = await this.sb();
    const COLS: Record<BoardFilter, string> = { all: 'total_trophies', dreamrooms: 'dr_trophies', jeweldreams: 'jd_trophies', dreamblocks: 'db_trophies', fridgedreams: 'fd_trophies' };
    const col = COLS[filter];
    const { data, error } = await c.from('leaderboard').select('*').order(col, { ascending: false }).limit(limit);
    if (error) throw error;
    const entries: BoardEntry[] = (data ?? []).map((row: any) => ({
      id: row.player_id,
      name: row.name,
      tag: String(row.player_id).replace(/-/g, '').slice(-4).toUpperCase(),
      skin: row.skin ?? 'original',
      accessories: row.accessories ?? {},
      trophies: { dreamrooms: row.dr_trophies ?? 0, jeweldreams: row.jd_trophies ?? 0, dreamblocks: row.db_trophies ?? 0, fridgedreams: row.fd_trophies ?? 0 },
      completed: { dreamrooms: row.dr_completed ?? 0, jeweldreams: row.jd_completed ?? 0, fridgedreams: row.fd_completed ?? 0 },
      blocksBest: row.db_best ?? 0,
      isTest: false,
      isYou: !!me && row.player_id === me.id,
    }));
    const ranked = rank(entries, filter);
    return { entries: ranked, you: ranked.find((e) => e.isYou) ?? null, total: ranked.length };
  }

  async submit(save: BoardSave) {
    if (!save.profile) return;
    const c = await this.sb();
    const results = [];
    for (const g of LEVEL_GAMES)
      for (let i = 0; i < levelCount(g); i++) {
        const rec = save.records[levelId(g, i)];
        if (rec?.completed)
          results.push({ level_id: levelId(g, i), challenges: rec.challenges, time_ms: rec.bestTimeMs ?? null, moves: rec.bestMoves ?? null });
      }
    // The edge function recomputes trophies from validated results — the client never sends a score.
    await c.functions.invoke('submit-score', {
      body: { name: save.profile.name, skin: save.equippedSkin, accessories: save.equipped, results, blocks: { points: save.blocks.lifetime, best: save.blocks.best } },
    });
  }
}

function createService(): LeaderboardService {
  const env = import.meta.env;
  if (!SANDBOX && env.VITE_LEADERBOARD_MODE === 'online' && env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY) {
    return new OnlineLeaderboardService({ url: env.VITE_SUPABASE_URL, anonKey: env.VITE_SUPABASE_ANON_KEY });
  }
  return new LocalLeaderboardService();
}

export const leaderboard: LeaderboardService = createService();

/**
 * Online mode only: send the best results a few seconds after progress
 * changes. In local test mode this does nothing at all.
 */
export function startScoreSync(): () => void {
  if (leaderboard.mode !== 'online') return () => {};
  let timer = 0;
  const unsub = useGame.subscribe((s, prev) => {
    if (s.records === prev.records && s.blocks === prev.blocks && s.profile === prev.profile && s.equippedSkin === prev.equippedSkin && s.equipped === prev.equipped) return;
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      leaderboard.submit(useGame.getState()).catch(() => undefined);
    }, 6000);
  });
  return () => {
    clearTimeout(timer);
    unsub();
  };
}