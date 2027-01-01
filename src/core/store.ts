/**
 * Central, persistent game state (Zustand). Saved to localStorage after every
 * change, so progress, coins, skins and settings survive closing the app.
 */
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { ACCESSORY_MAP, ACCESSORY_SLOTS, SHOP_SET_MAP, MAX_LOOKS, ONCE_SOLD, SKIN_MAP, type AccessoryId, type AccessorySlot, type SavedLook, type SkinId, type Worn } from '../config/cosmetics';
import { LONDON_PREVIEW } from '../config/seasons';
import { holdFlag, isSeenFlag, priceOfSet, seenFlag, type ShopThing } from '../config/shop';
import { STYLE_MAP, cleanOwnedStyle, decodeStyle, encodeStyle, isFree, ownStyle, type CatStyle } from '../config/style';
import { GAME_IDS, isLevelGame, levelCount, levelId, type EndlessGameId, type GameId, type LevelGameId } from '../config/games';
import { giftFlag, giftsReady, wishCoins } from '../games/colorsort/special';
import { noteCoins, noteGiftFlag, noteGiftsReady, type NoteRun } from '../games/fridgedreams/notePrizes';
import { STARTING_COINS, blocksCoins, coinsFor, endlessTrophies, jumpCoins, paced, trophiesFor, warsCoins, type Pace } from '../config/rewards';
import { tally } from './goals';
import { uuid } from './util';
import { validateName } from './names';
import { milestoneFlag, waitingMilestones } from '../config/collector';
import { MOON_STEPS, openedFlag, reachedFlag, type MoonStep } from '../config/moon';
import { SEEN_FLAG } from '../config/updates';
import { cleanPass, dayKey, leftBehind, countTowards, energyForBlocks, energyForJump, energyForWars, energyForLevel, freshPass, passOver, tierAt, waitingTiers, type Metric, type PassReward, type PassState } from '../config/battlepass';
import { STICKER_MAP, cleanPodium, type PlacedSticker, type StickerId } from '../config/stickers';
import { HAPPY_COINS, type FoodId } from '../config/home';
import type { BossKind } from '../config/bosses';
import { BOSS_SUIT, HOUSE_MAP, FURN_MAP, MOST, PAINTED, offerPrice, offersOf, priceOf } from '../config/furniture';
import { allPlushes, beatBoss } from './plush';
import { openLines, thank, type GuestLine, type Haul } from './visits';
import { canTurn, cleanWheel, freshWheel, turnWheel, type Turn, type WheelState } from './wheel';
import { FINALE_COINS, HAT, HAT_FLAG, HAT_YEAR, finaleFlag, newYear } from '../config/newyear';
import { cleanStuff, cosyOf, fitsSlot, have, isOpen, levelOf, type Thing } from './layout';
import { afterGame, cleanHome, dayOf, freshHome, friendship, goodies, isHappy, passTime, type HomeState } from './care';
import { SET_MAP, type AlbumSet } from '../config/album';
import { BEN_GONE, benNow } from '../config/bigben';
import { MISSION_COINS, MISSION_ENERGY, MISSION_TROPHIES, PATCH_COINS, PATCH_PRIZES, cleanCamp, firstToday, freshCamp, parcelOf, waitingParcels, waitingPatches, type CampGain, type CampState } from './campaign';
import { cleanBen, cogsOfRun, freshBen, hoursWaiting, openHours, turnByLevel, turnByPoints, type BenState } from './bigben';
import type { ChestKind } from '../config/road';
import { liveVolume } from '../config/album';
import { cleanRoad, countOnRoad, drawPicture, feedRoad, finished, freshRoad, giveMissing, lootCoins, oldRound, openChest, startRoad, swapFor, takePrize, withoutRoad, type Loot, type RoadGain, type RoadState } from './road';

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
  /** Dudley Jump: steer by tilting the phone */
  tilt?: boolean;
  /** Dudley Jump: Wren rides along (once she can; on when it says nothing) */
  rider?: boolean;
}

export interface Stats {
  objectsPlaced: number;
  hintsUsed: number;
  playTimeMs: number;
  purchases: number;
  coinsEarned: number;
  levelsCompleted: number;
  boxesOpened: number;
  groceriesPacked: number;
  /** Color Sort: tubes filled with one colour */
  tubesSorted: number;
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

/** Dream Wars: endless as well. */
export interface WarsState {
  best: number;
  lifetime: number;
  runs: number;
  /** the furthest wave */
  wave: number;
  pops: number;
  bosses: number;
}

export interface WarsRun {
  points: number;
  wave: number;
  pops: number;
  bosses: number;
  timeMs: number;
}

/** Dudley Jump: endless, and only one way: up. */
export interface JumpState {
  best: number;
  lifetime: number;
  runs: number;
  /** the highest he has ever been (metres) */
  height: number;
  /** nightmares he bounced on */
  stomps: number;
  twinkles: number;
}

export interface JumpRun {
  points: number;
  height: number;
  stomps: number;
  twinkles: number;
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

/** What one finished level or run did for Dudley at home. */
export interface HomeGain {
  /** snacks for his pantry */
  foods: FoodId[];
  /** extra coins because he is happy (already part of the coins) */
  bonus: number;
}

export interface EndlessSummary<Run> {
  /** cogs for the great clock */
  cogs: number;
  pass: PassGain;
  road: RoadGain;
  home: HomeGain;
  run: Run;
  newBest: boolean;
  best: number;
  previousBest: number;
  coins: number;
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
  /** Color Sort: wishes of Dudley that came true */
  wishes?: number;
  /** Fridge Dreams: his note came true, for its star or once more */
  note?: NoteRun;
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
  run: RunResult;
  /** cogs for the great clock */
  cogs: number;
  pass: PassGain;
  road: RoadGain;
  home: HomeGain;
}

export type ShopItem = { kind: 'accessory'; id: AccessoryId } | { kind: 'collection'; id: string } | { kind: 'style'; id: string };

export interface SaveState {
  saveVersion: number;
  profile: Profile | null;
  coins: number;
  ownedSkins: SkinId[];
  equippedSkin: SkinId;
  ownedAccessories: AccessoryId[];
  equipped: Worn;
  /** eyes, pupils, ears and tails that were bought or earned (src/config/style.ts) */
  ownedStyle: string[];
  records: Record<string, LevelRecord>;
  blocks: BlocksState;
  wars: WarsState;
  jump: JumpState;
  profileBackground: string | null;
  settings: Settings;
  stats: Stats;
  flags: Record<string, boolean>;
  newItems: string[];
  /** outfits the player put together and kept, the newest first */
  looks: SavedLook[];
  /** trophies at another pace; the server decides */
  pace: Pace | null;
  /** the present the server has for this player: it is in the next chest, once */
  present: { id: string; open: boolean } | null;
  /** games that were put back to an earlier level and that this save has followed (core/putBack.ts) */
  putBacks: string[];
  pass: PassState;
  ownedStickers: StickerId[];
  /** the stickers on the player's own podium block */
  podium: PlacedSticker[];
  /** favourite games, in the order they were starred: they open the front page */
  favs: GameId[];
  /** Dudley's own rooms and how he is doing */
  home: HomeState;
  /** the Dream Road, its chests and the picture album */
  road: RoadState;
  /** the free turn of every day */
  wheel: WheelState;
  /** the great clock that everybody turns together (core/bigben.ts) */
  ben: BenState;
  /** how far the story is */
  camp: CampState;
}

/** what came out of a chest */
export interface Opened {
  chest: ChestKind;
  /** the number of the chest on the road (0 = a chest of the week) */
  number: number;
  loot: Loot[];
}

/** what was in a parcel of the quilt */
export type CampLoot = { kind: 'food'; foods: FoodId[] } | { kind: 'turn' } | { kind: 'piece'; loot: Loot } | { kind: 'coins'; coins: number };

interface Actions {
  createProfile(name: string): { ok: boolean; reason?: string };
  rename(name: string): { ok: boolean; reason?: string };
  equipSkin(id: SkinId): void;
  equipAccessory(slot: AccessorySlot, id: AccessoryId | null): void;
  /** his own eyes, ears and tail (only what is yours) */
  setStyle(style: CatStyle): void;
  /** keeps what he is wearing; false when it is there already or the shelf is full */
  saveLook(): boolean;
  /** puts on a whole outfit at once (only what is yours) */
  wearLook(look: SavedLook): void;
  dropLook(look: SavedLook): void;
  buy(item: ShopItem, price: number): { ok: boolean; reason?: string };
  completeLevel(game: LevelGameId, index: number, run: RunResult): RewardSummary;
  /** Dream Blocks: points count the moment they are scored */
  scoreBlocks(points: number, lines: number): void;
  finishBlocks(run: BlocksRun): EndlessSummary<BlocksRun>;
  /** Dream Wars: the same */
  scoreWars(points: number, pops: number, bosses: number): void;
  finishWars(run: WarsRun): EndlessSummary<WarsRun>;
  /** Dudley Jump: the same */
  scoreJump(points: number, twinkles: number, stomps: number): void;
  finishJump(run: JumpRun): EndlessSummary<JumpRun>;
  addStats(delta: Partial<Stats>): void;
  setSetting<K extends keyof Settings>(key: K, value: Settings[K]): void;
  setFlag(key: string, v?: boolean): void;
  /** the shop keeps this one behind the counter until you have saved enough (one at a time; null: nothing) */
  hold(x: ShopThing | null): void;
  /** the player looks at the shelves of this day */
  seeShop(day: number): void;
  setProfileBackground(id: string | null): void;
  clearNew(id?: string): void;
  /** collects the reward of one tier; null when there is nothing to collect */
  claimTier(tier: number): PassReward | null;
  /** picks up a present for collecting; false when it is not there (any more) */
  claimMilestone(at: number): boolean;
  /** unpacks the present of an hour of the great clock; null when it did not strike yet, or was unpacked before */
  openHour(hour: number): PassReward[] | null;
  /** the reward of a step on the way to 100%; null when it was not reached yet, or opened before */
  openMoon(at: number): MoonStep | null;
  /** a present out of the Wish Jar of Color Sort; null when it is not there (any more) */
  claimWish(at: number): PassReward | null;
  /** the same for the stars of his notes in Fridge Dreams */
  claimNote(at: number): PassReward | null;
  setPodium(list: PlacedSticker[]): void;
  /** stars a game, or takes the star away again */
  toggleFav(game: GameId): void;
  /** the finished missions have been shown */
  clearPassNews(): void;
  /** opens the oldest chest that waits; null when there is none */
  openChest(which: 'road' | 'week'): Opened | null;
  /** hands in doubles for a missing picture */
  swapPicture(id: string): boolean;
  /** collects the outfit or the furniture of a full page */
  /** a boss of Dream Wars is beaten: the plush he leaves behind, or null */
  beatBoss(kind: BossKind): string | null;
  /** opens lines of the guest book; `all` is everything in it */
  openPost(lines: GuestLine[], all: GuestLine[]): Haul;
  /** you left a present at somebody's house: the coins it brings you */
  leftPresent(day: string): number;
  /** a mission of the story is finished: what it brings (nothing the second time) */
  campDone(nr: number): CampGain;
  campSeen(anim: number): void;
  /** unpacks a parcel of the quilt; `turn`: the wheel turns once more today */
  campParcel(n: number): CampLoot | null;
  /** the presents of a finished patch */
  campPatch(nr: number): { coins: number; wear?: AccessoryId; decor?: string } | null;
  /** today's free turn of the wheel; null when you have had it */
  turnWheel(): Turn | null;
  /** coins for the first grand finale of the evening */
  claimFinale(year: number): number;
  /** the hat for who plays on New Year's Eve */
  claimHat(): boolean;
  /** the outfit for all six plushies */
  claimBossSuit(): boolean;
  claimPage(set: string): AlbumSet | null;
  followPage(set: string | null): void;
  clearRoadNews(): void;
  /** pays for a hint; false when there are not enough coins */
  buyHint(price: number): boolean;
  grantCoins(n: number): void;
  /** Looks after Dudley: time catches up first, then the change is made and its coins are paid. */
  tend<T extends { home: HomeState; coins?: number; wear?: AccessoryId[] } | null>(change: (h: HomeState) => T): T;
  /** furniture (as many as you like), wallpaper or a floor */
  buyDecor(id: string): { ok: boolean; reason?: string; paid?: number };
  /** wallpaper, a floor or a fence in one of the rooms */
  placePaper(slot: string, id: string): void;
  /** the whole house as it stands after moving, adding or putting away something */
  arrange(stuff: Thing[]): void;
  resetAll(): void;
}

/**
 * 2: worlds grew from 5 to 25 levels each (old levels keep their records, renumbered).
 * 3: outfits are no longer handed out for levels or trophies; the ones that were go back to the shop.
 */
export const SAVE_VERSION = 4;

/** the outfits older versions slipped into the Locker after some levels or trophies */
const ONCE_GIFTS: SkinId[] = ['dreamer', 'strawberry', 'celestial'];

/**
 * Which of those outfits were certainly never paid for. Older saves did not
 * write down what was bought, but the coins tell: when everything ever spent
 * is not enough for an outfit (at the lowest price it ever had, a quarter off)
 * on top of the other things in the Locker, it was a gift. In doubt it stays.
 */
export function neverBought(p: Partial<SaveState>): SkinId[] {
  const owned = p.ownedSkins ?? [];
  const spent = STARTING_COINS + (p.stats?.coinsEarned ?? 0) - (p.coins ?? 0);
  const once = (id: SkinId) => ONCE_SOLD[id] ?? null;
  const lowest = (price: number | null) => Math.floor((price ?? 0) * 0.75) - 5;
  let others = 0;
  for (const id of owned) if (SKIN_MAP[id] && !ONCE_GIFTS.includes(id)) others += Math.max(0, lowest(once(id)));
  for (const id of p.ownedAccessories ?? []) if (ACCESSORY_MAP[id]) others += Math.max(0, lowest(ACCESSORY_MAP[id].price));
  return ONCE_GIFTS.filter((id) => owned.includes(id) && (!p.stats?.purchases || others + lowest(once(id)) > spent));
}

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
  const m = /^dr-(\d{3})$/.exec(id);
  if (!m) return id;
  const old = Number(m[1]) - 1;
  return old >= 0 && old < 25 ? levelId('dreamrooms', migrateLevelIndex('dreamrooms', old)) : id;
}

/** Brings an older save up to the current version. */
export function migrateSave(persisted: Partial<SaveState>, version: number): Partial<SaveState> {
  const p = { ...persisted };
  if (version < 2) {
    const records: Record<string, LevelRecord> = {};
    for (const [id, rec] of Object.entries(p.records ?? {})) records[migrateLevelId(id)] = rec;
    p.records = records;
    if (p.profileBackground) p.profileBackground = migrateLevelId(p.profileBackground);
    // a level left half-done is stored by its old number: start it fresh
    for (const g of GAME_IDS) clearResume(g);
  }
  if (version < 3 && p.ownedSkins) {
    const back = neverBought(p);
    if (back.length) {
      p.ownedSkins = p.ownedSkins.filter((id) => !back.includes(id));
      p.newItems = (p.newItems ?? []).filter((id) => !back.includes(id as SkinId));
      if (p.equippedSkin && back.includes(p.equippedSkin)) p.equippedSkin = 'original';
    }
  }
  if (version < 4) {
    // Jewel Dreams has left the dream world, and its levels and trophies with it
    p.records = Object.fromEntries(Object.entries(p.records ?? {}).filter(([id]) => !id.startsWith('jd-')));
    delete (p as { featuredArt?: unknown }).featuredArt;
    p.favs = (p.favs ?? []).filter((g) => GAME_IDS.includes(g));
    const { gemsPlaced: _, ...stats } = (p.stats ?? {}) as Partial<Stats> & { gemsPlaced?: number };
    if (p.stats) p.stats = stats as Stats;
    try {
      for (const store of [localStorage, sessionStorage]) for (const k of Object.keys(store)) if (k.includes('jeweldreams')) store.removeItem(k);
    } catch {
      /* nothing stored there */
    }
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
  coins: LONDON_PREVIEW ? 250_000 : STARTING_COINS,
  ownedSkins: ['original'],
  equippedSkin: 'original',
  ownedAccessories: [],
  equipped: {},
  ownedStyle: [],
  records: {},
  blocks: { best: 0, lifetime: 0, runs: 0, lines: 0, bestCombo: 0 },
  wars: { best: 0, lifetime: 0, runs: 0, wave: 0, pops: 0, bosses: 0 },
  jump: { best: 0, lifetime: 0, runs: 0, height: 0, stomps: 0, twinkles: 0 },
  profileBackground: null,
  settings: { music: true, sfx: true, haptics: true, symbols: false, musicVolume: 0.55, sfxVolume: 0.85 },
  stats: {
    objectsPlaced: 0,
    hintsUsed: 0,
    playTimeMs: 0,
    purchases: 0,
    coinsEarned: 0,
    levelsCompleted: 0,
    boxesOpened: 0,
    groceriesPacked: 0,
    tubesSorted: 0,
    linesCleared: 0,
  },
  flags: {},
  newItems: [],
  looks: [],
  pace: null,
  present: null,
  putBacks: [],
  pass: freshPass(),
  ownedStickers: [],
  podium: [],
  favs: [],
  home: freshHome(),
  road: freshRoad(),
  wheel: freshWheel(),
  ben: freshBen(),
  camp: freshCamp(),
});

/* ---------------- outfits to keep ---------------- */

type Closet = Pick<SaveState, 'ownedSkins' | 'ownedAccessories'> & Partial<Pick<SaveState, 'ownedStyle'>>;
/** the eyes, ears and tail of a look, as far as they are yours */
const ownCode = (code: unknown, s: Closet) => encodeStyle(ownStyle(decodeStyle(code), s.ownedStyle ?? []));
/** the look without anything that is not in the Locker (any more); null when the outfit itself is gone */
function ownLook(raw: unknown, s: Closet): SavedLook | null {
  const l = raw as Partial<SavedLook> | null;
  if (!l || typeof l !== 'object' || !s.ownedSkins.includes(l.skin as SkinId)) return null;
  const accessories: SavedLook['accessories'] = {};
  for (const slot of ACCESSORY_SLOTS) {
    const id = l.accessories?.[slot];
    if (id && ACCESSORY_MAP[id]?.slot === slot && s.ownedAccessories.includes(id)) accessories[slot] = id;
  }
  const style = ownCode(l.accessories?.style, s);
  if (style) accessories.style = style;
  return { skin: l.skin as SkinId, accessories };
}
export const sameLook = (a: SavedLook, b: SavedLook) => a.skin === b.skin && [...ACCESSORY_SLOTS, 'style' as const].every((k) => (a.accessories[k] || null) === (b.accessories[k] || null));
export function cleanLooks(raw: unknown, s: Closet): SavedLook[] {
  const out: SavedLook[] = [];
  for (const x of Array.isArray(raw) ? raw : []) {
    const l = ownLook(x, s);
    if (l && out.length < MAX_LOOKS && !out.some((o) => sameLook(o, l))) out.push(l);
  }
  return out;
}

/* ---------------- selectors (pure) ---------------- */

/** the part of the save that belongs to an endless game */
export type Endless = Pick<SaveState, 'blocks' | 'wars' | 'jump'>;
export const endlessOf = (s: Endless, game: EndlessGameId): { best: number; lifetime: number; runs: number } => (game === 'dreamwars' ? s.wars : game === 'dudleyjump' ? s.jump : s.blocks);

type Earned = Pick<SaveState, 'records'> & Partial<Pick<SaveState, 'pace'>> & Endless;
export function gameTrophies(s: Earned, game: GameId): number {
  if (!isLevelGame(game)) return endlessTrophies(game, endlessOf(s, game)?.lifetime ?? 0, s.pace);
  let t = 0;
  for (let i = 0; i < levelCount(game); i++) t += s.records[levelId(game, i)]?.trophies ?? 0;
  return paced(s.pace, game, t);
}
export function totalTrophies(s: Earned & Partial<Pick<SaveState, 'camp'>>): number {
  return GAME_IDS.reduce((n, g) => n + gameTrophies(s, g), (s.camp?.done ?? 0) * MISSION_TROPHIES);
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

/** Where the play button goes: the next level, or the first one that still holds a star when all of them are finished. */
export function nextToPlay(s: Pick<SaveState, 'records' | 'flags'>, game: LevelGameId): number {
  const n = nextLevelIndex(s, game);
  return s.records[levelId(game, n)]?.completed ? (tally(s, game).missing[0] ?? n) : n;
}

const add = <T>(list: T[], item: T) => (list.includes(item) ? list : [...list, item]);
/** what changes in the save when somebody gets this reward */
function putAway(s: SaveState, r: PassReward): Partial<SaveState> {
  if (r.kind === 'coins') return { coins: s.coins + r.amount, stats: { ...s.stats, coinsEarned: s.stats.coinsEarned + r.amount } };
  if (r.kind === 'decor') return { home: withDecor(s.home, r.id) };
  if (r.kind === 'chest') return { road: { ...s.road, gifts: [...s.road.gifts, r.chest] } };
  const newItems = add(s.newItems, r.id);
  if (r.kind === 'skin') return { newItems, ownedSkins: add(s.ownedSkins, r.id) };
  if (r.kind === 'accessory') return { newItems, ownedAccessories: add(s.ownedAccessories, r.id) };
  if (r.kind === 'style') return { newItems, ownedStyle: add(s.ownedStyle, r.id) };
  return { newItems, ownedStickers: add(s.ownedStickers, r.id) };
}

/** the same for a few of them */
const putAllAway = (s: SaveState, list: PassReward[]): Partial<SaveState> => list.reduce<Partial<SaveState>>((got, r) => ({ ...got, ...putAway({ ...s, ...got }, r) }), {});

/** The games in the order of the front page: favourites first. */
export const gameOrder = (favs: GameId[]): GameId[] => [...favs, ...GAME_IDS.filter((g) => !favs.includes(g))];

/** adds energy and counts towards today's missions */
function feedPass(pass: PassState, energy: number, delta: Partial<Record<Metric, number>>): { pass: PassState; gain: PassGain } {
  // the season is over: nothing is added any more
  if (passOver()) return { pass, gain: { energy: 0, before: pass.energy, after: pass.energy, tiersUp: 0 } };
  const next = countTowards({ ...pass, energy: pass.energy + energy }, delta);
  return { pass: next, gain: { energy, before: pass.energy, after: next.energy, tiersUp: tierAt(next.energy) - tierAt(pass.energy) } };
}

/** one more piece of furniture in the cupboard */
function withDecor(home: HomeState, id: string): HomeState {
  const n = have(home, id);
  if (!n) return { ...home, owned: [...home.owned, id] };
  return n < MOST ? { ...home, extra: { ...home.extra, [id]: (home.extra[id] ?? 0) + 1 } } : home;
}

/** a finished painting comes in a golden frame: from that moment it waits in the cupboard */
const framed = (home: HomeState, road: RoadState): HomeState => finished(road).reduce((h, vol) => (have(h, PAINTED[vol]) ? h : withDecor(h, PAINTED[vol])), home);

/** brings snacks home; a happy Dudley pays a little extra */
function bringHome(h: HomeState, coins: number, foods: FoodId[]): { home: HomeState; gain: HomeGain } {
  const now = passTime(h);
  return { home: afterGame(now, foods), gain: { foods, bonus: isHappy(now) ? Math.round(coins * HAPPY_COINS) : 0 } };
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

      setStyle(style) {
        const { style: _, ...rest } = get().equipped;
        const code = encodeStyle(ownStyle(style, get().ownedStyle));
        set({ equipped: code ? { ...rest, style: code } : rest });
      },

      saveLook() {
        const s = get();
        const look = ownLook({ skin: s.equippedSkin, accessories: s.equipped }, s);
        if (!look || s.looks.length >= MAX_LOOKS || s.looks.some((l) => sameLook(l, look))) return false;
        set({ looks: [look, ...s.looks] });
        return true;
      },

      wearLook(look) {
        const l = ownLook(look, get());
        if (l) set({ equippedSkin: l.skin, equipped: l.accessories });
      },

      dropLook(look) {
        set({ looks: get().looks.filter((l) => !sameLook(l, look)) });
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
        // rewards are earned, never sold; and nothing is sold twice
        if (item.kind === 'accessory' && ACCESSORY_MAP[item.id]?.price == null) return { ok: false, reason: 'This is not for sale.' };
        if (item.kind === 'accessory' && s.ownedAccessories.includes(item.id)) return { ok: false, reason: 'Already in your Locker.' };
        if (item.kind === 'style') {
          const it = STYLE_MAP[item.id];
          if (!it || it.price === null) return { ok: false, reason: 'This is not for sale.' };
          if (isFree(it.id) || s.ownedStyle.includes(it.id)) return { ok: false, reason: 'Already in your Locker.' };
          if (s.coins < price) return { ok: false, reason: 'Not enough coins.' };
          set({ coins: s.coins - price, ownedStyle: [...s.ownedStyle, it.id], newItems: [...s.newItems, it.id], stats: { ...s.stats, purchases: s.stats.purchases + 1 } });
          return { ok: true };
        }
        let accs: AccessoryId[] = [];
        // (Black Widow comes with a suit of its own)
        let suit: SkinId | null = null;
        if (item.kind === 'accessory') accs = [item.id];
        else {
          const c = Object.hasOwn(SHOP_SET_MAP, item.id) ? SHOP_SET_MAP[item.id] : null;
          if (!c) return { ok: false, reason: 'Unknown collection.' };
          accs = c.accessories.filter((k) => !s.ownedAccessories.includes(k));
          suit = c.skin && !s.ownedSkins.includes(c.skin) ? c.skin : null;
          if (!accs.length && !suit) return { ok: false, reason: 'You already own this collection.' };
          // the week of an offer can end while you are looking
          if (price !== priceOfSet(c, s.ownedAccessories, s.ownedSkins).price) return { ok: false, reason: 'The price has changed. Have another look!' };
        }
        if (s.coins < price) return { ok: false, reason: 'Not enough coins.' };
        set({
          coins: s.coins - price,
          ownedAccessories: [...s.ownedAccessories, ...accs],
          ...(suit ? { ownedSkins: [...s.ownedSkins, suit] } : {}),
          newItems: [...s.newItems, ...accs, ...(suit ? [suit] : [])],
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
        const stars = (run.challenges[0] ? 1 : 0) + (run.challenges[1] ? 1 : 0);
        const base = coinsFor(index, firstClear, newChallenges) + wishCoins(run.wishes ?? 0, firstClear) + noteCoins(run.note);
        const brought = bringHome(s.home, base, goodies(game, { firstClear, stars, index }));
        const coins = base + brought.gain.bonus;
        const best = Math.max(before, runTrophies);
        const rec: LevelRecord = {
          completed: true,
          trophies: best,
          challenges: runTrophies >= before ? run.challenges : prevCh,
          bestTimeMs: prev?.bestTimeMs ? Math.min(prev.bestTimeMs, run.timeMs) : run.timeMs,
          bestMoves: run.moves === undefined ? prev?.bestMoves : prev?.bestMoves ? Math.min(prev.bestMoves, run.moves) : run.moves,
          plays: (prev?.plays ?? 0) + 1,
          completedAt: prev?.completedAt ?? Date.now(),
        };
        // keep the union of challenge flags for display only when it doesn't change trophies
        const records = { ...s.records, [id]: rec };
        const ben = turnByLevel(s.ben, id);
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
        const energy = energyForLevel(firstClear, newChallenges);
        const fed = feedPass(s.pass, energy, { levels: 1, [game]: 1, stars });
        const walked = feedRoad(s.road, energy, { levels: 1, [game]: 1, stars });
        set({
          pass: fed.pass,
          road: walked.road,
          home: brought.home,
          records,
          coins: next.coins,
          stats: next.stats,
          ben,
          profileBackground: game === 'dreamrooms' && firstClear && !s.profileBackground ? id : s.profileBackground,
        });
        return {
          game,
          levelIndex: index,
          trophiesBefore: before,
          trophiesRun: runTrophies,
          trophiesGained: gameTrophies(next, game) - gameTrophies(s, game),
          coins,
          firstClear,
          newRecord: runTrophies > before,
          run,
          cogs: ben.cogs - s.ben.cogs,
          pass: fed.gain,
          road: walked.gain,
          home: brought.gain,
        };
      },

      scoreBlocks(points, lines) {
        const s = get();
        set({
          blocks: { ...s.blocks, lifetime: s.blocks.lifetime + points, lines: s.blocks.lines + lines },
          stats: lines ? { ...s.stats, linesCleared: s.stats.linesCleared + lines } : s.stats,
          pass: countTowards(s.pass, lines ? { points, lines } : { points }),
          road: countOnRoad(s.road, lines ? { points, lines } : { points }),
          ben: turnByPoints(s.ben, 'dreamblocks', points),
        });
      },

      finishBlocks(run) {
        const s = get();
        const previousBest = s.blocks.best;
        const newBest = run.points > previousBest;
        const base = blocksCoins(run.points, newBest);
        const brought = bringHome(s.home, base, goodies('dreamblocks', { points: run.points, newBest }));
        const coins = base + brought.gain.bonus;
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
        const fed = feedPass(s.pass, energyForBlocks(run.points), {});
        const walked = feedRoad(s.road, energyForBlocks(run.points), {});
        set({
          pass: fed.pass,
          road: walked.road,
          home: brought.home,
          coins: next.coins,
          blocks: next.blocks,
          stats: next.stats,
        });
        return { run, cogs: cogsOfRun(s.ben, 'dreamblocks', run.points), newBest, best: next.blocks.best, previousBest, coins, pass: fed.gain, road: walked.gain, home: brought.gain };
      },

      scoreWars(points, pops, bosses) {
        const s = get();
        set({
          wars: { ...s.wars, lifetime: s.wars.lifetime + points, pops: s.wars.pops + pops, bosses: s.wars.bosses + bosses },
          pass: countTowards(s.pass, { warPoints: points, pops }),
          road: countOnRoad(s.road, { warPoints: points, pops }),
          ben: turnByPoints(s.ben, 'dreamwars', points),
        });
      },

      finishWars(run) {
        const s = get();
        const previousBest = s.wars.best;
        const newBest = run.points > previousBest;
        const base = warsCoins(run.points, newBest);
        const brought = bringHome(s.home, base, goodies('dreamwars', { points: run.points, newBest }));
        const coins = base + brought.gain.bonus;
        const fed = feedPass(s.pass, energyForWars(run.points), {});
        const walked = feedRoad(s.road, energyForWars(run.points), {});
        set({
          pass: fed.pass,
          road: walked.road,
          home: brought.home,
          coins: s.coins + coins,
          wars: { ...s.wars, best: Math.max(previousBest, run.points), runs: s.wars.runs + 1, wave: Math.max(s.wars.wave, run.wave) },
          stats: { ...s.stats, coinsEarned: s.stats.coinsEarned + coins, playTimeMs: s.stats.playTimeMs + run.timeMs },
        });
        return { run, cogs: cogsOfRun(s.ben, 'dreamwars', run.points), newBest, best: Math.max(previousBest, run.points), previousBest, coins, pass: fed.gain, road: walked.gain, home: brought.gain };
      },

      scoreJump(points, twinkles, stomps) {
        const s = get();
        const today = { jumpPoints: points, twinkles };
        set({
          jump: { ...s.jump, lifetime: s.jump.lifetime + points, twinkles: s.jump.twinkles + twinkles, stomps: s.jump.stomps + stomps },
          pass: countTowards(s.pass, today),
          road: countOnRoad(s.road, today),
          ben: turnByPoints(s.ben, 'dudleyjump', points),
        });
      },

      finishJump(run) {
        const s = get();
        const previousBest = s.jump.best;
        const newBest = run.points > previousBest;
        const base = jumpCoins(run.points, newBest);
        const brought = bringHome(s.home, base, goodies('dudleyjump', { points: run.points, newBest }));
        const coins = base + brought.gain.bonus;
        const fed = feedPass(s.pass, energyForJump(run.points), {});
        const walked = feedRoad(s.road, energyForJump(run.points), {});
        set({
          pass: fed.pass,
          road: walked.road,
          home: brought.home,
          coins: s.coins + coins,
          jump: { ...s.jump, best: Math.max(previousBest, run.points), runs: s.jump.runs + 1, height: Math.max(s.jump.height, run.height) },
          stats: { ...s.stats, coinsEarned: s.stats.coinsEarned + coins, playTimeMs: s.stats.playTimeMs + run.timeMs },
        });
        return { run, cogs: cogsOfRun(s.ben, 'dudleyjump', run.points), newBest, best: Math.max(previousBest, run.points), previousBest, coins, pass: fed.gain, road: walked.gain, home: brought.gain };
      },

      addStats(delta) {
        const st = { ...get().stats };
        for (const k of Object.keys(delta) as (keyof Stats)[]) st[k] += delta[k] ?? 0;
        const today: Partial<Record<Metric, number>> = {};
        if (delta.objectsPlaced) today.objects = delta.objectsPlaced;
        if (delta.groceriesPacked) today.groceries = delta.groceriesPacked;
        if (delta.tubesSorted) today.tubes = delta.tubesSorted;
        set(Object.keys(today).length ? { stats: st, pass: countTowards(get().pass, today), road: countOnRoad(get().road, today) } : { stats: st });
      },

      setSetting(key, value) {
        set({ settings: { ...get().settings, [key]: value } });
      },

      setFlag(key, v = true) {
        set({ flags: { ...get().flags, [key]: v } });
      },

      hold(x) {
        const flags = Object.fromEntries(Object.entries(get().flags).filter(([k]) => !k.startsWith('hold:')));
        set({ flags: x ? { ...flags, [holdFlag(x)]: true } : flags });
      },

      seeShop(day) {
        const { flags } = get();
        if (flags[seenFlag(day)]) return;
        set({ flags: { ...Object.fromEntries(Object.entries(flags).filter(([k]) => !isSeenFlag(k))), [seenFlag(day)]: true } });
      },

      setProfileBackground(id) {
        set({ profileBackground: id });
      },

      clearNew(id) {
        set({ newItems: id ? get().newItems.filter((x) => x !== id) : [] });
      },

      claimTier(tier) {
        const s = get();
        if (passOver()) return null;
        const t = waitingTiers(s.pass).find((x) => x.tier === tier);
        if (!t) return null;
        const pass = { ...s.pass, claimed: [...s.pass.claimed, tier] };
        const r = t.reward;
        set({ pass, ...putAway(s, r) });
        return r;
      },

      claimMilestone(at) {
        const s = get();
        const m = waitingMilestones(s).find((x) => x.at === at);
        if (!m) return false;
        const skin = m.skin && !s.ownedSkins.includes(m.skin) ? m.skin : null;
        set({
          flags: { ...s.flags, [milestoneFlag(at)]: true },
          coins: s.coins + m.coins,
          stats: { ...s.stats, coinsEarned: s.stats.coinsEarned + m.coins },
          ...(skin ? { ownedSkins: [...s.ownedSkins, skin], newItems: [...s.newItems, skin] } : {}),
        });
        return true;
      },

      openHour(hour) {
        const s = get();
        const h = hoursWaiting(s.ben).find((x) => x.hour === hour);
        if (!h) return null;
        set({ ...putAllAway(s, h.rewards), ben: openHours(s.ben, [hour]) });
        return h.rewards;
      },

      openMoon(at) {
        const s = get();
        const step = MOON_STEPS.find((x) => x.at === at);
        if (!step || !s.flags[reachedFlag(at)] || s.flags[openedFlag(at)]) return null;
        const { prize, coins } = step;
        set({
          flags: { ...s.flags, [openedFlag(at)]: true },
          coins: s.coins + coins,
          stats: { ...s.stats, coinsEarned: s.stats.coinsEarned + coins },
          home: have(s.home, step.decor) ? s.home : withDecor(s.home, step.decor),
          newItems: add(s.newItems, prize.id),
          ...(prize.kind === 'skin' ? { ownedSkins: add(s.ownedSkins, prize.id) } : { ownedAccessories: add(s.ownedAccessories, prize.id) }),
        });
        return step;
      },

      claimWish(at) {
        const s = get();
        const gift = giftsReady(s.flags).find((x) => x.at === at);
        if (!gift) return null;
        set({ flags: { ...s.flags, [giftFlag(at)]: true }, ...putAway(s, gift.reward) });
        return gift.reward;
      },

      claimNote(at) {
        const s = get();
        const gift = noteGiftsReady(s.flags).find((x) => x.at === at);
        if (!gift) return null;
        set({ flags: { ...s.flags, [noteGiftFlag(at)]: true }, ...putAway(s, gift.reward) });
        return gift.reward;
      },

      setPodium(list) {
        set({ podium: cleanPodium(list, get().ownedStickers) });
      },

      toggleFav(game) {
        const { favs } = get();
        set({ favs: favs.includes(game) ? favs.filter((g) => g !== game) : [...favs, game] });
      },

      clearPassNews() {
        if (get().pass.news.length) set({ pass: { ...get().pass, news: [] } });
      },

      openChest(which) {
        const s = get();
        const done = openChest(s.road, which, { accessories: s.ownedAccessories, stickers: s.ownedStickers }, Math.random);
        if (!done) return null;
        const { chest, number, loot } = done;
        let { road } = done;
        // a present that waits: all that is missing of the first painting
        const gift = s.present?.open ? giveMissing(road, 1, Math.random) : null;
        if (gift) {
          road = gift.road;
          loot.push(gift.loot);
        }
        const present = s.present && { ...s.present, open: false };
        const coins = lootCoins(loot);
        let { ownedAccessories, ownedStickers, newItems, home } = s;
        for (const l of loot) {
          if (l.kind === 'accessory') ownedAccessories = add(ownedAccessories, l.id);
          if (l.kind === 'sticker') ownedStickers = add(ownedStickers, l.id);
          if (l.kind === 'accessory' || l.kind === 'sticker') newItems = add(newItems, l.id);
          if (l.kind === 'decor') home = withDecor(home, l.id);
        }
        home = framed(home, road);
        set({ road, present, ownedAccessories, ownedStickers, newItems, home, coins: s.coins + coins, stats: { ...s.stats, coinsEarned: s.stats.coinsEarned + coins } });
        return { chest, number, loot };
      },

      openPost(lines, all) {
        const s = get();
        const { post, haul } = openLines(s.home.post, lines, all);
        const pantry = { ...s.home.pantry };
        for (const f of haul.foods) pantry[f] = Math.min(99, (pantry[f] ?? 0) + 1);
        set({
          home: { ...s.home, post, pantry, hearts: s.home.hearts + haul.hearts },
          coins: s.coins + haul.coins,
          stats: { ...s.stats, coinsEarned: s.stats.coinsEarned + haul.coins },
        });
        return haul;
      },

      leftPresent(day) {
        const s = get();
        const { post, coins } = thank(s.home.post, day);
        if (coins) set({ home: { ...s.home, post }, coins: s.coins + coins, stats: { ...s.stats, coinsEarned: s.stats.coinsEarned + coins } });
        return coins;
      },

      turnWheel() {
        const s = get();
        const done = turnWheel(s.wheel, s.road);
        if (!done) return null;
        const { wheel, road, turn } = done;
        const home = framed(turn.decor.reduce(withDecor, s.home), road);
        set({ wheel, road, home, coins: s.coins + turn.coins, stats: { ...s.stats, coinsEarned: s.stats.coinsEarned + turn.coins } });
        return turn;
      },

      swapPicture(id) {
        const road = swapFor(get().road, id);
        if (road) set({ road, home: framed(get().home, road) });
        return !!road;
      },

      beatBoss(kind) {
        const s = get();
        const r = beatBoss(s.home, kind);
        if (r.home !== s.home) set({ home: r.home });
        return r.won;
      },

      claimFinale(year) {
        const s = get();
        if (s.flags[finaleFlag(year)]) return 0;
        set({ flags: { ...s.flags, [finaleFlag(year)]: true }, coins: s.coins + FINALE_COINS });
        return FINALE_COINS;
      },

      claimHat() {
        const s = get();
        const ny = newYear();
        if (!ny.eve || ny.year !== HAT_YEAR || s.flags[HAT_FLAG]) return false;
        set({ flags: { ...s.flags, [HAT_FLAG]: true }, ownedAccessories: add(s.ownedAccessories, HAT), newItems: add(s.newItems, HAT) });
        return true;
      },

      claimBossSuit() {
        const s = get();
        if (!allPlushes(s.home) || s.ownedSkins.includes(BOSS_SUIT)) return false;
        set({ ownedSkins: add(s.ownedSkins, BOSS_SUIT), newItems: add(s.newItems, BOSS_SUIT) });
        return true;
      },

      claimPage(id) {
        const s = get();
        const done = takePrize(s.road, id);
        if (!done) return null;
        const { prize } = done.set;
        set({ road: done.road, ownedSkins: add(s.ownedSkins, prize), newItems: add(s.newItems, prize) });
        return done.set;
      },

      followPage(id) {
        if (id === null || SET_MAP[id]) set({ road: { ...get().road, focus: id } });
      },

      clearRoadNews() {
        if (get().road.news.length) set({ road: { ...get().road, news: [] } });
      },

      buyHint(price) {
        const s = get();
        if (!Number.isFinite(price) || price < 0 || s.coins < price) return false;
        set({ coins: s.coins - price, stats: { ...s.stats, hintsUsed: s.stats.hintsUsed + 1 } });
        return true;
      },

      grantCoins(n) {
        set({ coins: get().coins + n });
      },

      tend(change) {
        const s = get();
        const done = change(passTime(s.home));
        if (!done) return done;
        const coins = done.coins ?? 0;
        set(coins ? { home: done.home, coins: s.coins + coins, stats: { ...s.stats, coinsEarned: s.stats.coinsEarned + coins } } : { home: done.home });
        // things to wear go to the Locker
        const fresh = (done.wear ?? []).filter((id) => !s.ownedAccessories.includes(id));
        if (fresh.length) set({ ownedAccessories: [...s.ownedAccessories, ...fresh], newItems: [...s.newItems, ...fresh] });
        return done;
      },

      buyDecor(id) {
        const s = get();
        const x = HOUSE_MAP[id];
        const n = x ? have(s.home, id) : 0;
        const full = x && priceOf(x, n);
        if (!x || full === null) return { ok: false, reason: 'This one is a prize.' };
        if (!FURN_MAP[id] && n) return { ok: false, reason: 'Already yours.' };
        if (n >= MOST) return { ok: false, reason: 'You have plenty of these.' };
        const level = levelOf(s.home);
        if ((x.level ?? 1) > level) return { ok: false, reason: `Opens at house level ${x.level}.` };
        const price = offersOf(dayOf(Date.now()), level).includes(id) ? offerPrice(full) : full;
        if (s.coins < price) return { ok: false, reason: 'Not enough coins.' };
        const home = n ? { ...s.home, extra: { ...s.home.extra, [id]: (s.home.extra[id] ?? 0) + 1 } } : { ...s.home, owned: [...s.home.owned, id] };
        set({ coins: s.coins - price, home });
        return { ok: true, paid: price };
      },

      placePaper(slot, id) {
        const { home } = get();
        if (!home.owned.includes(id) || !fitsSlot(id, slot)) return;
        const next = { ...home, placed: { ...home.placed, [slot]: id } };
        set({ home: { ...next, cosy: Math.max(home.cosy, cosyOf(next)) } });
      },

      arrange(stuff) {
        const { home } = get();
        const next = {
          ...home,
          // behind a closed door only what was there already
          stuff: cleanStuff(
            stuff.filter((t) => isOpen(home, t.r) || home.stuff.some((o) => o.n === t.n && o.r === t.r)),
            home,
          ),
        };
        set({ home: { ...next, cosy: Math.max(home.cosy, cosyOf(next)) } });
      },

      campDone(nr) {
        const s = get();
        const first = nr === s.camp.done + 1;
        if (!first) return { nr, first, double: false, coins: 0, energy: 0, trophies: 0 };
        const now = new Date();
        const double = firstToday(s.camp, now);
        const k = double ? 2 : 1;
        const coins = MISSION_COINS * k;
        const energy = MISSION_ENERGY * k;
        set({
          camp: { ...s.camp, done: nr, day: dayKey(now), at: now.getTime() },
          coins: s.coins + coins,
          stats: { ...s.stats, coinsEarned: s.stats.coinsEarned + coins },
          pass: feedPass(s.pass, energy, { story: 1 }).pass,
          road: feedRoad(s.road, energy, { story: 1 }).road,
        });
        return { nr, first, double, coins, energy, trophies: MISSION_TROPHIES };
      },

      campSeen(anim) {
        const { camp } = get();
        if (!camp.seen.includes(anim)) set({ camp: { ...camp, seen: [...camp.seen, anim] } });
      },

      campParcel(n) {
        const s = get();
        if (!waitingParcels(s.camp).includes(n)) return null;
        const camp = { ...s.camp, parcels: [...s.camp.parcels, n] };
        const p = parcelOf(n);
        if (p.kind === 'food') {
          const pantry = { ...s.home.pantry };
          for (const f of p.foods) pantry[f] = Math.min(99, (pantry[f] ?? 0) + 1);
          set({ camp, home: { ...s.home, pantry } });
          return p;
        }
        if (p.kind === 'piece') {
          const vol = liveVolume();
          if (!vol) {
            set({ camp, coins: s.coins + 200 });
            return { kind: 'coins', coins: 200 };
          }
          const { road, loot } = drawPicture(s.road, vol, Math.random);
          const coins = lootCoins([loot]);
          set({ camp, road, home: framed(s.home, road), coins: s.coins + coins });
          return { kind: 'piece', loot };
        }
        // the wheel was not turned yet today: then there is nothing to give back
        if (canTurn(s.wheel)) {
          set({ camp, coins: s.coins + 300 });
          return { kind: 'coins', coins: 300 };
        }
        set({ camp, wheel: { ...s.wheel, date: '' } });
        return { kind: 'turn' };
      },

      campPatch(nr) {
        const s = get();
        if (!waitingPatches(s.camp).includes(nr)) return null;
        const { wear, decor } = PATCH_PRIZES[nr] ?? {};
        set({
          camp: { ...s.camp, prizes: [...s.camp.prizes, nr] },
          coins: s.coins + PATCH_COINS,
          stats: { ...s.stats, coinsEarned: s.stats.coinsEarned + PATCH_COINS },
          ...(decor ? { home: withDecor(s.home, decor) } : {}),
          ...(wear ? { ownedAccessories: add(s.ownedAccessories, wear), newItems: add(s.newItems, wear) } : {}),
        });
        return { coins: PATCH_COINS, wear, decor };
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
        const { saveVersion, profile, coins, ownedSkins, equippedSkin, ownedAccessories, equipped, ownedStyle, records, blocks, wars, jump } = s;
        const { profileBackground, settings, stats, flags, newItems, looks, pace, present, putBacks, pass, ownedStickers, podium, favs, home, road, wheel, ben, camp } = s;
        return {
          saveVersion,
          profile,
          coins,
          ownedSkins,
          equippedSkin,
          ownedAccessories,
          equipped,
          ownedStyle,
          records,
          blocks,
          wars,
          jump,
          profileBackground,
          settings,
          stats,
          flags,
          newItems,
          looks,
          pace,
          present,
          putBacks,
          pass,
          ownedStickers,
          podium,
          favs,
          home,
          road,
          wheel,
          ben,
          camp,
        };
      },
      migrate: (persisted, version) => {
        const base = initialState();
        return { ...base, ...migrateSave((persisted ?? {}) as Partial<SaveState>, version) } as SaveState & Actions;
      },
      // write down at once what loading has cleaned up (a new round of the road, for example)
      onRehydrateStorage: () => (s) => {
        if (s?.profile) queueMicrotask(() => useGame.setState({}));
      },
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<SaveState>;
        const merged = {
          ...current,
          ...p,
          settings: { ...current.settings, ...(p.settings ?? {}) },
          stats: { ...current.stats, ...(p.stats ?? {}) },
          blocks: { ...current.blocks, ...(p.blocks ?? {}) },
          wars: { ...current.wars, ...(p.wars ?? {}) },
          jump: { ...current.jump, ...(p.jump ?? {}) },
        };
        // a new round of the Dream Road: what came off it goes back
        if (oldRound(p.road)) Object.assign(merged, withoutRoad(merged));
        // sanitise ids from older saves
        merged.ownedSkins = Array.from(new Set(['original', ...(merged.ownedSkins ?? [])])).filter((x) => x in SKIN_MAP) as SkinId[];
        if (!merged.ownedSkins.includes(merged.equippedSkin)) merged.equippedSkin = 'original';
        merged.ownedStyle = cleanOwnedStyle(p.ownedStyle);
        const { style, ...clothes } = merged.equipped ?? {};
        const own = ownCode(style, merged);
        merged.equipped = own ? { ...clothes, style: own } : clothes;
        merged.putBacks = (Array.isArray(p.putBacks) ? p.putBacks : []).filter((x) => typeof x === 'string');
        merged.pass = cleanPass(p.pass);
        merged.ownedStickers = Array.from(new Set(Array.isArray(merged.ownedStickers) ? merged.ownedStickers : [])).filter((x) => x in STICKER_MAP);
        merged.podium = cleanPodium(p.podium, merged.ownedStickers);
        merged.looks = cleanLooks(p.looks, merged);
        merged.favs = Array.from(new Set(Array.isArray(p.favs) ? p.favs : [])).filter((g) => GAME_IDS.includes(g));
        merged.home = cleanHome(merged.home);
        merged.road = p.road ? cleanRoad(p.road) : startRoad(merged.pass);
        merged.wheel = cleanWheel(p.wheel);
        merged.ben = cleanBen(p.ben);
        merged.camp = cleanCamp(p.camp);
        // the great clock is gone: presents that nobody unpacked are put away
        if (benNow() >= BEN_GONE) {
          const left = hoursWaiting(merged.ben);
          if (left.length) Object.assign(merged, putAllAway(merged, left.flatMap((h) => h.rewards)), { ben: openHours(merged.ben, left.map((h) => h.hour)) });
        }
        // a new season: what was reached in the old one and still waited there is put away
        for (const r of leftBehind(p.pass)) Object.assign(merged, putAway(merged, r));
        // a prize that has been collected is never lost
        for (const id of merged.road.prizes) merged.ownedSkins = add(merged.ownedSkins, SET_MAP[id].prize);
        merged.home = framed(merged.home, merged.road);
        return merged;
      },
    },
  ),
);

/* ---------------- a whole save at once (backups) ---------------- */

/** a save as it is stored: with the number of its format, so an old one can still be read later */
export interface SavedDream {
  version: number;
  state: Partial<SaveState>;
}
/** where this device keeps its things (the sandbox has a place of its own) */
export const saveStorage = kv;

export function exportSave(): SavedDream {
  const { partialize } = useGame.persist.getOptions();
  return { version: SAVE_VERSION, state: JSON.parse(JSON.stringify(partialize!(useGame.getState()))) };
}

/** Puts another save in the place of this one, read in just like at the start of the game. */
export function importSave(d: SavedDream): boolean {
  if (!d?.state?.profile?.id || !(d.version <= SAVE_VERSION)) return false;
  for (const g of GAME_IDS) clearResume(g);
  // first empty, so nothing of the old one shines through
  useGame.setState(initialState());
  kv().setItem(useGame.persist.getOptions().name!, JSON.stringify({ state: d.state, version: d.version }));
  void useGame.persist.rehydrate();
  return useGame.getState().profile?.id === d.state.profile.id;
}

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
/** the game that was played last on this device: the main menu goes on with it */
const LAST_KEY = `ndw-${SANDBOX ? 'sandbox-' : ''}last`;
export function rememberGame(game: GameId) {
  try {
    kv().setItem(LAST_KEY, game);
  } catch {
    /* ignore */
  }
}
export function lastGame(): GameId | null {
  try {
    const g = kv().getItem(LAST_KEY) as GameId | null;
    return g && GAME_IDS.includes(g) ? g : null;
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
