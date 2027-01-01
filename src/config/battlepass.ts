/**
 * The pass: rewards for simply playing. There is one track and it is free for
 * everybody; nothing in it can be bought and nothing in it helps you win. All
 * games give energy, energy fills the tiers.
 *
 * This file is the season that is on: what is on which tier, what a tier
 * costs, what gives energy and which missions can come up. The screens only
 * draw it. When a new season begins while the game is open, the game loads
 * itself again (ui/useSeason.ts): everything here is decided once, at the start.
 */
import { ACCESSORY_MAP, SKIN_MAP, type AccessoryId, type Rarity, type SkinId } from './cosmetics';
import { FURN_MAP } from './furniture';
import { STICKER_MAP, type StickerId } from './stickers';
import { STYLE_MAP } from './style';
import { LONDON_ENDS, LONDON_PREVIEW, LONDON_STARTS, seasonNow } from './seasons';
import type { GameId } from './games';
import type { ChestKind } from './road';

export type PassReward =
  | { kind: 'skin'; id: SkinId }
  | { kind: 'accessory'; id: AccessoryId }
  | { kind: 'sticker'; id: StickerId }
  | { kind: 'coins'; amount: number }
  /** eyes of his own */
  | { kind: 'style'; id: string }
  /** something for his house */
  | { kind: 'decor'; id: string }
  /** a chest of the Dream Road */
  | { kind: 'chest'; chest: ChestKind };

export interface PassTier {
  tier: number;
  /** energy needed for this tier alone */
  cost: number;
  /** energy needed from the very start */
  total: number;
  reward: PassReward;
}

export type SeasonId = 'doomsday' | 'london2027';
export interface Season {
  id: SeasonId;
  name: string;
  tagline: string;
  energy: string;
  /** the moment it opens, and the moment it closes for good */
  starts: number;
  ends: number;
  rewards: PassReward[];
  cost: (tier: number) => number;
}

/** "4d 21h", on the last day "5h 12m", in the last hour "12m 08s" */
export function timeLeft(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const two = (n: number) => String(n).padStart(2, '0');
  const [d, h, m] = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60];
  return d ? `${d}d ${h}h` : h ? `${h}h ${two(m)}m` : `${m}m ${two(s % 60)}s`;
}

const skin = (id: SkinId): PassReward => ({ kind: 'skin', id });
const wear = (id: AccessoryId): PassReward => ({ kind: 'accessory', id });
const stick = (id: StickerId): PassReward => ({ kind: 'sticker', id });
const coins = (amount: number): PassReward => ({ kind: 'coins', amount });
const eyes = (id: string): PassReward => ({ kind: 'style', id: `eyes:${id}` });
const home = (id: string): PassReward => ({ kind: 'decor', id });
const chest = (kind: ChestKind): PassReward => ({ kind: 'chest', chest: kind });

const DOOMSDAY_REWARDS: PassReward[] = [
  stick('kaboom'),
  coins(100),
  wear('villainMonocle'),
  stick('portal'),
  wear('emeraldCowl'),
  coins(150),
  stick('hexHeart'),
  wear('hexHalo'),
  coins(200),
  skin('crimsonHex'), // 10
  stick('meow'),
  coins(200),
  wear('portalGoggles'),
  stick('thunder'),
  wear('stormHelm'),
  coins(250),
  stick('clawMarks'),
  wear('moonclaw'),
  coins(250),
  skin('pantherPrincess'), // 20
  stick('nightPaw'),
  coins(300),
  wear('starVisor'),
  stick('doomPlanet'),
  coins(400),
  stick('badFish'),
  wear('ironCrown'),
  coins(500),
  stick('ironMask'),
  skin('drDuddley'), // 30
];

/** one hundred of them: an outfit on every twentieth, and something to look forward to on nearly every step */
const LONDON_REWARDS: PassReward[] = [
  stick('redBus'),
  coins(150),
  wear('flagTail'),
  stick('teaPot'),
  coins(200),
  home('teaSet~london'),
  stick('rainyDay'),
  chest('week1'),
  wear('unionBoots'),
  coins(300), // 10
  stick('cheerio'),
  home('phoneBooth~london'),
  coins(200),
  wear('bowlerRose'),
  stick('phoneBox'),
  coins(250),
  chest('week1'),
  home('lampPost~london'),
  coins(300),
  skin('palaceGuard'), // 20
  coins(250),
  stick('nightBus'),
  wear('unionScarf'),
  coins(300),
  home('armchair~london'),
  stick('mindTheCat'),
  chest('week2'),
  coins(300),
  wear('unionShades'),
  coins(400), // 30
  stick('fishAndChips'),
  eyes('union'),
  coins(300),
  home('ukBus'),
  coins(350),
  wear('shinySpats'),
  stick('percy'),
  chest('week2'),
  coins(500),
  skin('barnabyWick'), // 40
  stick('potion'),
  wear('roundSpecs'),
  wear('pocketWatch'),
  home('cuckoo~london'),
  wear('schoolScarf'),
  stick('loveBus'),
  chest('week2'),
  wear('timeForTea'),
  coins(400),
  home('sofa~london'), // 50
  wear('practiceBroom'),
  stick('spellBook'),
  wear('firstWand'),
  wear('magnifier'),
  coins(450),
  chest('week2'),
  home('bookcase~london'),
  wear('postOwl'),
  wear('lampTail'),
  skin('juniperQuill'), // 60
  coins(500),
  stick('bigClock'),
  coins(500),
  wear('percyPigeon'),
  chest('week3'),
  home('piano~london'),
  coins(500),
  stick('riverBridge'),
  coins(600),
  wear('bagpipes'), // 70
  coins(500),
  stick('partyBus'),
  home('ukWheel'),
  coins(600),
  chest('week3'),
  wear('grandRuff'),
  coins(600),
  stick('guardCat'),
  coins(750),
  skin('bigDudley'), // 80
  coins(700),
  wear('stormBrolly'),
  coins(700),
  stick('royalBus'),
  chest('week3'),
  home('throne~london'),
  coins(800),
  eyes('crown'),
  coins(800),
  wear('crownJewels'), // 90
  stick('crownPaw'),
  coins(1000),
  home('ukClock'),
  chest('week3'),
  coins(1200),
  wear('topDeck'),
  coins(1500),
  stick('goldTicket'),
  coins(3000),
  skin('herMeowjesty'), // 100
];

/** the first tier falls after a single level; every next one asks a little more */
export const SEASONS: Record<SeasonId, Season> = {
  doomsday: {
    id: 'doomsday',
    name: 'Doomsday',
    tagline: 'The end of the world never looked this cute.',
    energy: 'Energy',
    starts: Date.parse('2026-12-23T09:00:00Z'),
    ends: LONDON_STARTS,
    rewards: DOOMSDAY_REWARDS,
    cost: (tier) => (tier === 1 ? 100 : Math.round((180 + tier * 12) / 10) * 10),
  },
  london2027: {
    id: 'london2027',
    name: 'London 2027',
    tagline: 'One hundred rewards. Two sugars, please.',
    energy: 'Energy',
    starts: LONDON_STARTS,
    ends: LONDON_ENDS,
    rewards: LONDON_REWARDS,
    // a month of playing: about eight levels and the daily missions every day
    cost: (tier) => (tier === 1 ? 100 : Math.round((170 + tier * 1.7) / 10) * 10),
  },
};
export const seasonAt = (now: number): SeasonId => (now >= LONDON_STARTS ? 'london2027' : 'doomsday');

export const PASS = SEASONS[seasonAt(seasonNow())];
const REWARDS = PASS.rewards;
export const PASS_ENDS = PASS.ends;
/** After this moment there is no more energy, there are no missions, and nothing can be claimed. */
export const passOver = (now = seasonNow()) => now >= PASS_ENDS;
/** The banner says goodbye for a week, then the front page is free for the games. */
export const passGone = (now = seasonNow()) => now >= PASS_ENDS + 7 * 24 * 3600_000;
/** set once a player has seen the announcement of this season */
export const SEASON_FLAG = `season:${PASS.id}`;

export const tiersOf = (s: Season): PassTier[] => {
  let total = 0;
  return s.rewards.map((reward, i) => {
    const cost = s.cost(i + 1);
    total += cost;
    return { tier: i + 1, cost, total, reward };
  });
};
export const TIERS: PassTier[] = tiersOf(PASS);

export const LAST_TIER = TIERS.length;
export const FULL_ENERGY = TIERS[LAST_TIER - 1].total;
/** the outfits, in the order you reach them */
export const HEADLINERS = TIERS.filter((t) => t.reward.kind === 'skin');

/** Highest tier reached with this much energy (0 = none yet). */
export function tierAt(energy: number): number {
  let n = 0;
  while (n < LAST_TIER && energy >= TIERS[n].total) n++;
  return n;
}

/** Where the bar towards the next tier stands. */
export function tierProgress(energy: number) {
  const tier = tierAt(energy);
  if (tier >= LAST_TIER) return { tier, have: 0, need: 0, part: 1, done: true };
  const from = tier ? TIERS[tier - 1].total : 0;
  const need = TIERS[tier].cost;
  const have = Math.max(0, energy - from);
  return { tier, have, need, part: have / need, done: false };
}

export function rewardName(r: PassReward): string {
  if (r.kind === 'skin') return SKIN_MAP[r.id].name;
  if (r.kind === 'accessory') return ACCESSORY_MAP[r.id].name;
  if (r.kind === 'sticker') return STICKER_MAP[r.id].name;
  if (r.kind === 'style') return `${STYLE_MAP[r.id].name}${STYLE_MAP[r.id].kind === 'eyes' ? ' Eyes' : ''}`;
  if (r.kind === 'decor') return FURN_MAP[r.id].name;
  if (r.kind === 'chest') return CHEST_NAME[r.chest];
  return `${r.amount.toLocaleString('en-US')} coins`;
}
export function rewardRarity(r: PassReward): Rarity {
  if (r.kind === 'skin') return SKIN_MAP[r.id].rarity;
  if (r.kind === 'accessory') return ACCESSORY_MAP[r.id].rarity;
  if (r.kind === 'sticker') return STICKER_MAP[r.id].rarity;
  if (r.kind === 'style') return STYLE_MAP[r.id].rarity;
  if (r.kind === 'decor') return r.id.startsWith('uk') || r.id.startsWith('throne') ? 'legendary' : 'epic';
  if (r.kind === 'chest') return r.chest === 'week3' ? 'legendary' : r.chest === 'week2' ? 'epic' : 'rare';
  return r.amount >= 1000 ? 'legendary' : r.amount >= 400 ? 'epic' : r.amount >= 200 ? 'rare' : 'common';
}
export function rewardTagline(r: PassReward): string {
  if (r.kind === 'skin') return SKIN_MAP[r.id].tagline;
  if (r.kind === 'accessory') return ACCESSORY_MAP[r.id].tagline;
  if (r.kind === 'sticker') return STICKER_MAP[r.id].tagline;
  if (r.kind === 'style') return STYLE_MAP[r.id].tagline;
  if (r.kind === 'decor') return FURN_MAP[r.id]?.from?.startsWith('Big Ben') ? "For Dudley's house. It waits in his cupboard." : "For Dudley's house. Only in this pass.";
  if (r.kind === 'chest') return 'Opens on the Dream Road, right away.';
  return 'Spend them in the shop.';
}
const CHEST_NAME: Record<ChestKind, string> = { small: 'Chest', big: 'Big Chest', week1: 'Bronze Chest', week2: 'Silver Chest', week3: 'Golden Chest' };
export const REWARD_KIND: Record<PassReward['kind'], string> = { skin: 'Outfit', accessory: 'Accessory', sticker: 'Podium sticker', coins: 'Coins', style: 'Eyes', decor: 'Furniture', chest: 'Chest' };

/** On which tier an item waits (null = not in the pass). */
export function passTierOf(id: string): number | null {
  const i = REWARDS.findIndex((r) => r.kind !== 'coins' && r.kind !== 'chest' && r.id === id);
  return i < 0 ? null : i + 1;
}

/* ---------------- what gives energy ---------------- */

export const ENERGY = { firstClear: 100, replay: 35, star: 20, blocksPer: 25, warsPer: 100, jumpPer: 100, blocksMax: 150, mission: 120 } as const;

/** A finished level: a new one pays best, a star you did not have yet adds a little. */
export const energyForLevel = (firstClear: boolean, newStars: number) => (firstClear ? ENERGY.firstClear : ENERGY.replay) + newStars * ENERGY.star;
export const energyForBlocks = (points: number) => Math.min(ENERGY.blocksMax, Math.floor(Math.max(0, points) / ENERGY.blocksPer));
export const energyForJump = (points: number) => Math.min(ENERGY.blocksMax, Math.floor(Math.max(0, points) / ENERGY.jumpPer));
export const energyForWars = (points: number) => Math.min(ENERGY.blocksMax, Math.floor(Math.max(0, points) / ENERGY.warsPer));

/* ---------------- daily missions ---------------- */

export type Metric = 'levels' | 'stars' | 'dreamrooms' | 'colorsort' | 'fridgedreams' | 'objects' | 'groceries' | 'tubes' | 'points' | 'lines' | 'warPoints' | 'pops' | 'jumpPoints' | 'twinkles' | 'story';

export interface Mission {
  id: string;
  label: string;
  metric: Metric;
  goal: number;
  /** where to go for it (none = any game) */
  game?: GameId;
}

/** the first of the day fits any game, the other two each send you to one */
const ANY: Mission[] = [
  { id: 'any3', label: 'Finish 3 levels', metric: 'levels', goal: 3 },
  { id: 'stars2', label: 'Earn 2 bonus stars', metric: 'stars', goal: 2 },
  { id: 'any4', label: 'Finish 4 levels', metric: 'levels', goal: 4 },
];
const PER_GAME: Mission[] = [
  { id: 'dr2', label: 'Finish 2 levels in Dream Rooms', metric: 'dreamrooms', goal: 2, game: 'dreamrooms' },
  { id: 'dj6000', label: 'Score 6,000 points in Dudley Jump', metric: 'jumpPoints', goal: 6000, game: 'dudleyjump' },
  { id: 'fd2', label: 'Finish 2 levels in Fridge Dreams', metric: 'fridgedreams', goal: 2, game: 'fridgedreams' },
  { id: 'db1500', label: 'Score 1,500 points in Dream Blocks', metric: 'points', goal: 1500, game: 'dreamblocks' },
  { id: 'dw4000', label: 'Score 4,000 points in Dream Wars', metric: 'warPoints', goal: 4000, game: 'dreamwars' },
  { id: 'cs2', label: 'Finish 2 levels in Color Sort', metric: 'colorsort', goal: 2, game: 'colorsort' },
  { id: 'dr50', label: 'Put 50 things in their place', metric: 'objects', goal: 50, game: 'dreamrooms' },
  { id: 'dj200', label: 'Catch 200 twinkles in Dudley Jump', metric: 'twinkles', goal: 200, game: 'dudleyjump' },
  { id: 'fd50', label: 'Pack 50 groceries', metric: 'groceries', goal: 50, game: 'fridgedreams' },
  { id: 'db20', label: 'Clear 20 lines in Dream Blocks', metric: 'lines', goal: 20, game: 'dreamblocks' },
  { id: 'dw120', label: 'Pop 120 nightmares in Dream Wars', metric: 'pops', goal: 120, game: 'dreamwars' },
  { id: 'cs15', label: 'Fill 15 tubes in Color Sort', metric: 'tubes', goal: 15, game: 'colorsort' },
];

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** one mission of the story, every day (only shown to who can play it: core/campaign.ts) */
export const STORY_MISSION: Mission = { id: 'story1', label: 'Play 1 mission of the story', metric: 'story', goal: 1 };

/** The same three missions for everybody on the same day, never two for one game. */
export function missionsFor(day: string, story = true): Mission[] {
  const n = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86400000) || 0;
  const a = PER_GAME[n % PER_GAME.length];
  // walks past every game before it repeats itself
  const rest = PER_GAME.filter((m) => m.game !== a.game);
  const b = rest[(n * 5 + Math.floor(n / PER_GAME.length)) % rest.length];
  return [ANY[n % ANY.length], a, b, ...(story ? [STORY_MISSION] : [])];
}

export interface PassState {
  season: string;
  energy: number;
  /** tiers whose reward has been collected */
  claimed: number[];
  day: { date: string; counts: Partial<Record<Metric, number>>; done: string[] };
  /** missions finished but not shown to the player yet */
  news: string[];
}

/** (the preview of a season starts with everything reached, so all of it can be collected) */
export const freshPass = (): PassState => ({ season: PASS.id, energy: LONDON_PREVIEW ? FULL_ENERGY : 0, claimed: [], day: { date: '', counts: {}, done: [] }, news: [] });

/** Counts something towards today's missions; a finished mission pays out at once. */
export function countTowards(pass: PassState, delta: Partial<Record<Metric, number>>, date = dayKey()): PassState {
  if (passOver()) return pass;
  const day = pass.day.date === date ? pass.day : { date, counts: {}, done: [] };
  const counts = { ...day.counts };
  for (const k of Object.keys(delta) as Metric[]) counts[k] = (counts[k] ?? 0) + (delta[k] ?? 0);
  const ready = missionsFor(date).filter((m) => !day.done.includes(m.id) && (counts[m.metric] ?? 0) >= m.goal);
  return {
    ...pass,
    energy: pass.energy + ready.length * ENERGY.mission,
    day: { date, counts, done: [...day.done, ...ready.map((m) => m.id)] },
    news: ready.length ? [...pass.news, ...ready.map((m) => m.label)] : pass.news,
  };
}

/** Tiers that are reached but whose reward still waits. */
export function waitingTiers(pass: PassState): PassTier[] {
  const n = tierAt(pass.energy);
  return TIERS.slice(0, n).filter((t) => !pass.claimed.includes(t.tier));
}

/**
 * What somebody had reached in the season before this one and never picked up:
 * nobody loses a reward because the next season came along overnight.
 */
export function leftBehind(raw: unknown): PassReward[] {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Partial<PassState>;
  const old = p.season && p.season !== PASS.id && Object.hasOwn(SEASONS, p.season) ? SEASONS[p.season as SeasonId] : undefined;
  if (!old || old.starts > PASS.starts || !Number.isFinite(p.energy)) return [];
  const claimed = Array.isArray(p.claimed) ? p.claimed : [];
  return tiersOf(old)
    .filter((t) => (p.energy as number) >= t.total && !claimed.includes(t.tier))
    .map((t) => t.reward);
}

/** Whatever a save holds: made safe, and started afresh for a new season. */
export function cleanPass(raw: unknown): PassState {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Partial<PassState>;
  if (p.season !== PASS.id) return freshPass();
  const base = freshPass();
  const reached = tierAt(Number.isFinite(p.energy) ? (p.energy as number) : 0);
  return {
    season: PASS.id,
    energy: Number.isFinite(p.energy) ? Math.max(0, Math.floor(p.energy as number)) : 0,
    claimed: Array.isArray(p.claimed) ? Array.from(new Set(p.claimed)).filter((n) => Number.isInteger(n) && n >= 1 && n <= reached) : [],
    day: p.day && typeof p.day.date === 'string' ? { date: p.day.date, counts: { ...(p.day.counts ?? {}) }, done: Array.isArray(p.day.done) ? p.day.done : [] } : base.day,
    news: Array.isArray(p.news) ? p.news.filter((x) => typeof x === 'string') : [],
  };
}

