/**
 * Central, persistent game state (Zustand). Saved to localStorage after every
 * change, so progress, coins, skins and settings survive closing the app.
 */
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import {
  ACCESSORY_MAP,
  COLLECTIONS,
  SKINS,
  SKIN_MAP,
  type AccessoryId,
  type AccessorySlot,
  type SkinId,
} from '../config/cosmetics';
import { GAME_IDS, isLevelGame, levelCount, levelId, type GameId, type LevelGameId } from '../config/games';
import { STARTING_COINS, blocksCoins, blocksTrophies, coinsFor, trophiesFor } from '../config/rewards';
import { uuid } from './util';
import { validateName } from './names';
import { SEEN_FLAG } from '../config/updates';
import {
  cleanPass,
  countTowards,
  energyForBlocks,
  energyForLevel,
  freshPass,
  tierAt,
  waitingTiers,
  type Metric,
  type PassReward,
  type PassState,
} from '../config/battlepass';
import { STICKER_MAP, cleanPodium, type PlacedSticker, type StickerId } from '../config/stickers';

export interface LevelRecord {
  completed: boolean;
  trophies: number;
  challenges: [boolean, boolean];
  bestTimeMs?: number;
  bestMoves?: number;
  plays: number;
  completedAt?: number;
}

export interface Settings {
  music: boolean;
  sfx: boolean;
  haptics: boolean;
  symbols: boolean;
  musicVolume: number;
  sfxVolume: number;
}

export interface Stats {
  objectsPlaced: number;
  gemsPlaced: number;
  hintsUsed: number;
  playTimeMs: number;
  purchases: number;
  coinsEarned: number;
  levelsCompleted: number;
  boxesOpened: number;
  groceriesPacked: number;
  linesCleared: number;
}

/** Dream Blocks: one endless high-score game. */
export interface BlocksState {
  best: number;
  /** every point ever scored; this is what trophies are made of */
  lifetime: number;
  runs: number;
  lines: number;
  bestCombo: number;
}

export interface BlocksRun {
  points: number;
  lines: number;
  bestCombo: number;
  timeMs: number;
}

/** What one finished level or run did for the pass. */
export interface PassGain {
  /** energy for the level or run itself */
  energy: number;
  before: number;
  after: number;
  /** tiers reached by it */
  tiersUp: number;
}

export interface BlocksSummary {
  pass: PassGain;
  run: BlocksRun;
  newBest: boolean;
  best: number;
  previousBest: number;
  coins: number;
  unlockedSkins: SkinId[];
}

export interface Profile {
  id: string;
  name: string;
  createdAt: number;
}

export interface RunResult {
  challenges: [boolean, boolean];
  timeMs: number;
  moves?: number;
  /** Dream Rooms: drops in the wrong place · Fridge Dreams: things moved twice */
  misses?: number;
  /** the move goal of this level */
  par?: number;
  hintsUsed: number;
}

export interface RewardSummary {
  game: LevelGameId;
  levelIndex: number;
  trophiesBefore: number;
  trophiesRun: number;
  trophiesGained: number;
  coins: number;
  firstClear: boolean;
  newRecord: boolean;
  unlockedSkins: SkinId[];
  run: RunResult;
  pass: PassGain;
}

export type ShopItem = { kind: 'skin'; id: SkinId } | { kind: 'accessory'; id: AccessoryId } | { kind: 'collection'; id: string };

export interface SaveState {
  saveVersion: number;
  profile: Profile | null;
  coins: number;
  ownedSkins: SkinId[];
  equippedSkin: SkinId;
  ownedAccessories: AccessoryId[];
  equipped: Partial<Record<AccessorySlot, AccessoryId>>;
  records: Record<string, LevelRecord>;
  blocks: BlocksState;
  featuredArt: string | null;
  profileBackground: string | null;
  settings: Settings;
  stats: Stats;
  flags: Record<string, boolean>;
  newItems: string[];
  pass: PassState;
  ownedStickers: StickerId[];
  /** the stickers on the player's own podium block */
  podium: PlacedSticker[];
}

interface Actions {
  createProfile(name: string): { ok: boolean; reason?: string };
  rename(name: string): { ok: boolean; reason?: string };
  equipSkin(id: SkinId): void;
  equipAccessory(slot: AccessorySlot, id: AccessoryId | null): void;
  buy(item: ShopItem, price: number): { ok: boolean; reason?: string };
  completeLevel(game: LevelGameId, index: number, run: RunResult): RewardSummary;
  /** Dream Blocks: points count the moment they are scored */
  scoreBlocks(points: number, lines: number): void;
  finishBlocks(run: BlocksRun): BlocksSummary;
  addStats(delta: Partial<Stats>): void;
  setSetting<K extends keyof Settings>(key: K, value: Settings[K]): void;
  setFlag(key: string, v?: boolean): void;
  setFeaturedArt(id: string | null): void;
  setProfileBackground(id: string | null): void;
  clearNew(id?: string): void;
  /** collects the reward of one tier; null when there is nothing to collect */
  claimTier(tier: number): PassReward | null;
  setPodium(list: PlacedSticker[]): void;
  /** the finished missions have been shown */
  clearPassNews(): void;
  grantCoins(n: number): void;
  resetAll(): void;
}

/** 2: worlds grew from 5 to 25 levels each (old levels keep their records, renumbered). */
export const SAVE_VERSION = 2;

/**
 * Version-1 saves had five levels per world (index w·5 + k). Each world now
 * holds 25: the original five still open it, so they move to w·25 + k —
 * except the Dream Mansion, which stays the very last level.
 */
export function migrateLevelIndex(game: LevelGameId, old: number): number {
  if (game === 'dreamrooms' && old === 24) return 124;
  return Math.floor(old / 5) * 25 + (old % 5);
}

/** Renumbers a stored level id ("dr-007") from a version-1 save. */
export function migrateLevelId(id: string): string {
  const m = /^(dr|jd)-(\d{3})$/.exec(id);
  if (!m) return id;
  const game: LevelGameId = m[1] === 'dr' ? 'dreamrooms' : 'jeweldreams';
  const old = Number(m[2]) - 1;
  return old >= 0 && old < 25 ? levelId(game, migrateLevelIndex(game, old)) : id;
}

/** Brings an older save up to the current version. */
export function migrateSave(persisted: Partial<SaveState>, version: number): Partial<SaveState> {
  const p = { ...persisted };
  if (version < 2) {
    const records: Record<string, LevelRecord> = {};
    for (const [id, rec] of Object.entries(p.records ?? {})) records[migrateLevelId(id)] = rec;
    p.records = records;
    if (p.featuredArt) p.featuredArt = migrateLevelId(p.featuredArt);
    if (p.profileBackground) p.profileBackground = migrateLevelId(p.profileBackground);
    // a level left half-done is stored by its old number: start it fresh
    for (const g of GAME_IDS) clearResume(g);
  }
  p.saveVersion = SAVE_VERSION;
  return p;
}

/** `?sandbox` in the address keeps a throw-away save in sessionStorage (QA, screenshots). */
export const SANDBOX = typeof location !== 'undefined' && new URLSearchParams(location.search).has('sandbox');
const kv = (): Storage => (SANDBOX ? sessionStorage : localStorage);

const initialState = (): SaveState => ({
  saveVersion: SAVE_VERSION,
  profile: null,
  coins: STARTING_COINS,
  ownedSkins: ['original'],
  equippedSkin: 'original',
  ownedAccessories: [],
  equipped: {},
  records: {},
  blocks: { best: 0, lifetime: 0, runs: 0, lines: 0, bestCombo: 0 },
  featuredArt: null,
  profileBackground: null,
  settings: { music: true, sfx: true, haptics: true, symbols: false, musicVolume: 0.55, sfxVolume: 0.85 },
  stats: {
    objectsPlaced: 0,
    gemsPlaced: 0,
    hintsUsed: 0,
    playTimeMs: 0,
    purchases: 0,
    coinsEarned: 0,
    levelsCompleted: 0,
    boxesOpened: 0,
    groceriesPacked: 0,
    linesCleared: 0,
  },
  flags: {},
  newItems: [],
  pass: freshPass(),
  ownedStickers: [],
  podium: [],
});

/* ---------------- selectors (pure) ---------------- */

export function gameTrophies(s: Pick<SaveState, 'records' | 'blocks'>, game: GameId): number {
  if (!isLevelGame(game)) return blocksTrophies(s.blocks?.lifetime ?? 0);
  let t = 0;
  for (let i = 0; i < levelCount(game); i++) t += s.records[levelId(game, i)]?.trophies ?? 0;
  return t;
}
export function totalTrophies(s: Pick<SaveState, 'records' | 'blocks'>): number {
  return GAME_IDS.reduce((n, g) => n + gameTrophies(s, g), 0);
}
export function completedCount(s: Pick<SaveState, 'records'>, game: LevelGameId): number {
  let c = 0;
  for (let i = 0; i < levelCount(game); i++) if (s.records[levelId(game, i)]?.completed) c++;
  return c;
}
export function isLevelUnlocked(s: Pick<SaveState, 'records'>, game: LevelGameId, index: number): boolean {
  if (index === 0) return true;
  // a level you have finished stays open (older saves finished levels that
  // now sit behind newly added ones)
  if (s.records[levelId(game, index)]?.completed) return true;
  return !!s.records[levelId(game, index - 1)]?.completed;
}
/** The level the "Play/Continue" button should open. */
export function nextLevelIndex(s: Pick<SaveState, 'records'>, game: LevelGameId): number {
  const n = levelCount(game);
  for (let i = 0; i < n; i++) if (!s.records[levelId(game, i)]?.completed) return i;
  return n - 1;
}

const add = <T>(list: T[], item: T) => (list.includes(item) ? list : [...list, item]);

/** adds energy and counts towards today's missions */
function feedPass(pass: PassState, energy: number, delta: Partial<Record<Metric, number>>): { pass: PassState; gain: PassGain } {
  const next = countTowards({ ...pass, energy: pass.energy + energy }, delta);
  return { pass: next, gain: { energy, before: pass.energy, after: next.energy, tiersUp: tierAt(next.energy) - tierAt(pass.energy) } };
}

function skinsUnlockedByProgress(s: SaveState): SkinId[] {
  const out: SkinId[] = [];
  for (const skin of SKINS) {
    if (s.ownedSkins.includes(skin.id)) continue;
    const u = skin.unlock;
    if (u.type === 'levels' && completedCount(s, u.game) >= u.count) out.push(skin.id);
    if (u.type === 'trophies' && totalTrophies(s) >= u.total) out.push(skin.id);
  }
  return out;
}

export const useGame = create<SaveState & Actions>()(
  persist(
    (set, get) => ({
      ...initialState(),

      createProfile(raw) {
        const check = validateName(raw);
        if (!check.ok) return { ok: false, reason: check.reason };
        // a new player has no older version to compare with: no update log at the door
        set({ profile: { id: uuid(), name: check.name, createdAt: Date.now() }, flags: { ...get().flags, [SEEN_FLAG]: true } });
        return { ok: true };
      },

      rename(raw) {
        const check = validateName(raw);
        if (!check.ok) return { ok: false, reason: check.reason };
        const p = get().profile;
        if (!p) return { ok: false, reason: 'No profile.' };
        set({ profile: { ...p, name: check.name } });
        return { ok: true };
      },

      equipSkin(id) {
        if (!get().ownedSkins.includes(id)) return;
        set({ equippedSkin: id });
      },

      equipAccessory(slot, id) {
        const eq = { ...get().equipped };
        if (id === null) delete eq[slot];
        else {
          if (!get().ownedAccessories.includes(id)) return;
          if (ACCESSORY_MAP[id].slot !== slot) return;
          eq[slot] = id;
        }
        set({ equipped: eq });
      },

      buy(item, price) {
        const s = get();
        if (!Number.isFinite(price) || price < 0) return { ok: false, reason: 'Invalid price.' };
        // duplicate-purchase protection
        if (item.kind === 'skin' && s.ownedSkins.includes(item.id)) return { ok: false, reason: 'Already in your Locker.' };
        if (item.kind === 'accessory' && s.ownedAccessories.includes(item.id))
          return { ok: false, reason: 'Already in your Locker.' };
        let skins: SkinId[] = [];
        let accs: AccessoryId[] = [];
        if (item.kind === 'skin') skins = [item.id];
        else if (item.kind === 'accessory') accs = [item.id];
        else {
          const c = COLLECTIONS.find((x) => x.id === item.id);
          if (!c) return { ok: false, reason: 'Unknown collection.' };
          skins = c.skins.filter((k) => !s.ownedSkins.includes(k));
          accs = c.accessories.filter((k) => !s.ownedAccessories.includes(k));
          if (!skins.length && !accs.length) return { ok: false, reason: 'You already own this collection.' };
        }
        if (s.coins < price) return { ok: false, reason: 'Not enough coins.' };
        set({
          coins: s.coins - price,
          ownedSkins: [...s.ownedSkins, ...skins],
          ownedAccessories: [...s.ownedAccessories, ...accs],
          newItems: [...s.newItems, ...skins, ...accs],
          stats: { ...s.stats, purchases: s.stats.purchases + 1 },
        });
        return { ok: true };
      },

      completeLevel(game, index, run) {
        const s = get();
        const id = levelId(game, index);
        const prev = s.records[id];
        const before = prev?.trophies ?? 0;
        const runTrophies = trophiesFor(true, run.challenges);
        const firstClear = !prev?.completed;
        const prevCh = prev?.challenges ?? [false, false];
        const newChallenges = (run.challenges[0] && !prevCh[0] ? 1 : 0) + (run.challenges[1] && !prevCh[1] ? 1 : 0);
        const coins = coinsFor(index, firstClear, newChallenges);
        const best = Math.max(before, runTrophies);
        const rec: LevelRecord = {
          completed: true,
          trophies: best,
          challenges: runTrophies >= before ? run.challenges : prevCh,
          bestTimeMs: prev?.bestTimeMs ? Math.min(prev.bestTimeMs, run.timeMs) : run.timeMs,
          bestMoves:
            run.moves === undefined ? prev?.bestMoves : prev?.bestMoves ? Math.min(prev.bestMoves, run.moves) : run.moves,
          plays: (prev?.plays ?? 0) + 1,
          completedAt: prev?.completedAt ?? Date.now(),
        };
        // keep the union of challenge flags for display only when it doesn't change trophies
        const records = { ...s.records, [id]: rec };
        const next: SaveState = {
          ...s,
          records,
          coins: s.coins + coins,
          stats: {
            ...s.stats,
            coinsEarned: s.stats.coinsEarned + coins,
            levelsCompleted: s.stats.levelsCompleted + (firstClear ? 1 : 0),
          },
        };
        const unlockedSkins = skinsUnlockedByProgress(next);
        const stars = (run.challenges[0] ? 1 : 0) + (run.challenges[1] ? 1 : 0);
        const fed = feedPass(s.pass, energyForLevel(firstClear, newChallenges), { levels: 1, [game]: 1, stars });
        set({
          pass: fed.pass,
          records,
          coins: next.coins,
          stats: next.stats,
          ownedSkins: [...s.ownedSkins, ...unlockedSkins],
          newItems: [...s.newItems, ...unlockedSkins],
          profileBackground: game === 'dreamrooms' && firstClear && !s.profileBackground ? id : s.profileBackground,
        });
        return {
          game,
          levelIndex: index,
          trophiesBefore: before,
          trophiesRun: runTrophies,
          trophiesGained: best - before,
          coins,
          firstClear,
          newRecord: runTrophies > before,
          unlockedSkins,
          run,
          pass: fed.gain,
        };
      },

      scoreBlocks(points, lines) {
        const s = get();
        set({
          blocks: { ...s.blocks, lifetime: s.blocks.lifetime + points, lines: s.blocks.lines + lines },
          stats: lines ? { ...s.stats, linesCleared: s.stats.linesCleared + lines } : s.stats,
          pass: countTowards(s.pass, lines ? { points, lines } : { points }),
        });
      },

      finishBlocks(run) {
        const s = get();
        const previousBest = s.blocks.best;
        const newBest = run.points > previousBest;
        const coins = blocksCoins(run.points, newBest);
        const next: SaveState = {
          ...s,
          coins: s.coins + coins,
          blocks: {
            ...s.blocks,
            best: Math.max(previousBest, run.points),
            runs: s.blocks.runs + 1,
            bestCombo: Math.max(s.blocks.bestCombo, run.bestCombo),
          },
          stats: { ...s.stats, coinsEarned: s.stats.coinsEarned + coins, playTimeMs: s.stats.playTimeMs + run.timeMs },
        };
        const unlockedSkins = skinsUnlockedByProgress(next);
        const fed = feedPass(s.pass, energyForBlocks(run.points), {});
        set({
          pass: fed.pass,
          coins: next.coins,
          blocks: next.blocks,
          stats: next.stats,
          ownedSkins: [...s.ownedSkins, ...unlockedSkins],
          newItems: [...s.newItems, ...unlockedSkins],
        });
        return { run, newBest, best: next.blocks.best, previousBest, coins, unlockedSkins, pass: fed.gain };
      },

      addStats(delta) {
        const st = { ...get().stats };
        for (const k of Object.keys(delta) as (keyof Stats)[]) st[k] += delta[k] ?? 0;
        const today: Partial<Record<Metric, number>> = {};
        if (delta.objectsPlaced) today.objects = delta.objectsPlaced;
        if (delta.gemsPlaced) today.gems = delta.gemsPlaced;
        if (delta.groceriesPacked) today.groceries = delta.groceriesPacked;
        set(Object.keys(today).length ? { stats: st, pass: countTowards(get().pass, today) } : { stats: st });
      },

      setSetting(key, value) {
        set({ settings: { ...get().settings, [key]: value } });
      },

      setFlag(key, v = true) {
        set({ flags: { ...get().flags, [key]: v } });
      },

      setFeaturedArt(id) {
        set({ featuredArt: id });
      },

      setProfileBackground(id) {
        set({ profileBackground: id });
      },

      clearNew(id) {
        set({ newItems: id ? get().newItems.filter((x) => x !== id) : [] });
      },

      claimTier(tier) {
        const s = get();
        const t = waitingTiers(s.pass).find((x) => x.tier === tier);
        if (!t) return null;
        const pass = { ...s.pass, claimed: [...s.pass.claimed, tier] };
        const r = t.reward;
        if (r.kind === 'coins') set({ pass, coins: s.coins + r.amount, stats: { ...s.stats, coinsEarned: s.stats.coinsEarned + r.amount } });
        else if (r.kind === 'skin') set({ pass, ownedSkins: add(s.ownedSkins, r.id), newItems: add(s.newItems, r.id) });
        else if (r.kind === 'accessory') set({ pass, ownedAccessories: add(s.ownedAccessories, r.id), newItems: add(s.newItems, r.id) });
        else set({ pass, ownedStickers: add(s.ownedStickers, r.id), newItems: add(s.newItems, r.id) });
        return r;
      },

      setPodium(list) {
        set({ podium: cleanPodium(list, get().ownedStickers) });
      },

      clearPassNews() {
        if (get().pass.news.length) set({ pass: { ...get().pass, news: [] } });
      },

      grantCoins(n) {
        set({ coins: get().coins + n });
      },

      resetAll() {
        set(initialState());
      },
    }),
    {
      name: SANDBOX ? 'ndw-save-sandbox' : 'ndw-save',
      version: SAVE_VERSION,
      storage: createJSONStorage(kv),
      partialize: (s) => {
        const { saveVersion, profile, coins, ownedSkins, equippedSkin, ownedAccessories, equipped, records, blocks } = s;
        const { featuredArt, profileBackground, settings, stats, flags, newItems, pass, ownedStickers, podium } = s;
        return {
          saveVersion,
          profile,
          coins,
          ownedSkins,
          equippedSkin,
          ownedAccessories,
          equipped,
          records,
          blocks,
          featuredArt,
          profileBackground,
          settings,
          stats,
          flags,
          newItems,
          pass,
          ownedStickers,
          podium,
        };
      },
      migrate: (persisted, version) => {
        const base = initialState();
        return { ...base, ...migrateSave((persisted ?? {}) as Partial<SaveState>, version) } as SaveState & Actions;
      },
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<SaveState>;
        const merged = {
          ...current,
          ...p,
          settings: { ...current.settings, ...(p.settings ?? {}) },
          stats: { ...current.stats, ...(p.stats ?? {}) },
          blocks: { ...current.blocks, ...(p.blocks ?? {}) },
        };
        // sanitise ids from older saves
        merged.ownedSkins = Array.from(new Set(['original', ...(merged.ownedSkins ?? [])])).filter((x) => x in SKIN_MAP) as SkinId[];
        if (!merged.ownedSkins.includes(merged.equippedSkin)) merged.equippedSkin = 'original';
        merged.pass = cleanPass(p.pass);
        merged.ownedStickers = Array.from(new Set(Array.isArray(p.ownedStickers) ? p.ownedStickers : [])).filter((x) => x in STICKER_MAP);
        merged.podium = cleanPodium(p.podium, merged.ownedStickers);
        return merged;
      },
    },
  ),
);

/* ---------------- resume (in-progress level) storage ---------------- */

// a hoisted function: the save migration (which runs while the store is
// created, above) already needs it
function RESUME_KEY(g: GameId) {
  return `ndw-${SANDBOX ? 'sandbox-' : ''}resume-${g}`;
}

export interface ResumeData<T = unknown> {
  levelIndex: number;
  savedAt: number;
  data: T;
}

export function saveResume<T>(game: GameId, levelIndex: number, data: T) {
  try {
    kv().setItem(RESUME_KEY(game), JSON.stringify({ levelIndex, savedAt: Date.now(), data }));
  } catch {
    /* storage full or unavailable — the game keeps running */
  }
}
export function loadResume<T>(game: GameId, levelIndex?: number): ResumeData<T> | null {
  try {
    const raw = kv().getItem(RESUME_KEY(game));
    if (!raw) return null;
    const r = JSON.parse(raw) as ResumeData<T>;
    if (levelIndex !== undefined && r.levelIndex !== levelIndex) return null;
    return r;
  } catch {
    return null;
  }
}
export function clearResume(game: GameId) {
  try {
    kv().removeItem(RESUME_KEY(game));
  } catch {
    /* ignore */
  }
}
