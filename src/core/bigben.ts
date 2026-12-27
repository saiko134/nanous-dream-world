/** The great clock (config/bigben.ts): what this player turned, and which hours have struck. No DOM and no server in here. */
import { BEN, BEN_GONE, CLOCK_HOURS, POINTS_PER_COG, benNow, type ClockFacts, type ClockHour } from '../config/bigben';
import { CLOCK_DECOR } from '../config/furniture';
import type { EndlessGameId } from '../config/games';

export interface BenState {
  /** the clock this is about; another one starts afresh */
  id: string;
  /** everything this player has turned */
  cogs: number;
  /** levels that have had their turn: each one counts once */
  done: string[];
  /** points that are not a whole cog yet */
  part: Partial<Record<EndlessGameId, number>>;
  /** so many of the own cogs are part of `total` */
  sent: number;
  /** the cogs of everybody together, as the server said last; never less than before */
  total: number;
  /** what the server says about the clock (null: not heard yet) */
  facts: ClockFacts | null;
  /** hours whose present was unpacked */
  opened: number[];
}
export const freshBen = (): BenState => ({ id: BEN.id, cogs: 0, done: [], part: {}, sent: 0, total: 0, facts: null, opened: [] });

export const factsOf = (b: BenState): ClockFacts => b.facts ?? BEN;
/** cogs can be turned right now */
export const isTicking = (b: BenState, now = benNow()) => now >= factsOf(b).starts && now < factsOf(b).ends;
/** there is something to see or to pick up */
export const isThere = (b: BenState, now = benNow()) => now >= factsOf(b).starts && now < BEN_GONE;

/** its two showpieces are on the shelf of prizes only while they can be won, or when they are yours */
export const hidesPrize = (b: BenState, id: string, owned: number, now = benNow()) => !owned && !isThere(b, now) && CLOCK_DECOR.some(([k]) => k === id);

/** a finished level: one cog, once per level */
export function turnByLevel(b: BenState, level: string, now = benNow()): BenState {
  if (!isTicking(b, now) || b.done.includes(level)) return b;
  return { ...b, done: [...b.done, level], cogs: b.cogs + 1 };
}
/** points of an endless game */
export function turnByPoints(b: BenState, game: EndlessGameId, points: number, now = benNow()): BenState {
  if (!isTicking(b, now) || !(points > 0)) return b;
  const all = (b.part[game] ?? 0) + points;
  const cogs = Math.floor(all / POINTS_PER_COG[game]);
  return { ...b, cogs: b.cogs + cogs, part: { ...b.part, [game]: all - cogs * POINTS_PER_COG[game] } };
}

/** How many cogs a run that has just ended turned: worked out from what is left over. */
export function cogsOfRun(b: BenState, game: EndlessGameId, points: number): number {
  const k = POINTS_PER_COG[game];
  const left = b.part[game] ?? 0;
  const before = (((left - points) % k) + k) % k;
  return Math.max(0, Math.min(b.cogs, Math.round((points + before - left) / k)));
}

/** all cogs in the clock, those included that the server has not heard of yet */
export const totalOf = (b: BenState) => b.total + Math.max(0, b.cogs - b.sent);
/** so many cogs for this hour */
export const cogsFor = (h: ClockHour, goal: number) => Math.round((h.at * goal) / 100);
/** the last hour that struck, 0 to 12 */
export const hourOf = (total: number, goal: number) => CLOCK_HOURS.filter((h) => total >= cogsFor(h, goal)).length;

export interface ClockRead {
  total: number;
  goal: number;
  /** the last hour that struck */
  hour: number;
  /** how far it is to the next one, 0 to 1 */
  part: number;
  next: ClockHour | null;
  /** cogs until the next one */
  left: number;
}
export function readClock(b: BenState): ClockRead {
  const total = totalOf(b);
  const { goal } = factsOf(b);
  const hour = hourOf(total, goal);
  const next = CLOCK_HOURS[hour] ?? null;
  const from = hour ? cogsFor(CLOCK_HOURS[hour - 1], goal) : 0;
  const to = next ? cogsFor(next, goal) : goal;
  return { total, goal, hour, part: next ? (total - from) / (to - from) : 1, next, left: next ? to - total : 0 };
}

/** hours that struck and whose present still waits, the first one first */
export function hoursWaiting(b: BenState, now = benNow()): ClockHour[] {
  if (now < factsOf(b).starts) return [];
  const { hour } = readClock(b);
  return CLOCK_HOURS.slice(0, hour).filter((h) => !b.opened.includes(h.hour));
}
export const openHours = (b: BenState, hours: number[]): BenState => ({ ...b, opened: [...new Set([...b.opened, ...hours])].sort((x, y) => x - y) });

const num = (x: unknown, max = 1e9) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, Math.min(max, Math.floor(x))) : 0);
export function cleanFacts(raw: any): ClockFacts | null {
  const { starts, ends, goal } = raw ?? {};
  return num(starts, 1e14) && num(ends, 1e14) > starts && num(goal) >= 100 ? { starts, ends, goal: Math.floor(goal) } : null;
}
/** whatever was in the save, as something the game can use */
export function cleanBen(raw: any): BenState {
  if (!raw || typeof raw !== 'object' || raw.id !== BEN.id) return freshBen();
  const part: BenState['part'] = {};
  for (const g of Object.keys(POINTS_PER_COG) as EndlessGameId[]) if (num(raw.part?.[g])) part[g] = num(raw.part[g], POINTS_PER_COG[g] - 1);
  const list = <T>(x: unknown, ok: (v: T) => boolean): T[] => (Array.isArray(x) ? [...new Set(x as T[])].filter(ok) : []);
  return {
    id: BEN.id,
    cogs: num(raw.cogs),
    done: list<string>(raw.done, (x) => typeof x === 'string'),
    part,
    sent: num(raw.sent),
    total: num(raw.total),
    facts: cleanFacts(raw.facts),
    opened: list<number>(raw.opened, (x) => CLOCK_HOURS.some((h) => h.hour === x)),
  };
}

/** What the server says; nothing here ever goes back. */
export function heard(b: BenState, w: { total: number; mine: number; facts: ClockFacts | null }): BenState {
  const next: BenState = {
    ...b,
    total: Math.max(b.total, w.total),
    sent: Math.max(b.sent, w.mine),
    // (an older save that woke up on this device: what was turned before still counts)
    cogs: Math.max(b.cogs, w.mine),
    facts: w.facts ?? b.facts,
  };
  return JSON.stringify(next) === JSON.stringify(b) ? b : next;
}
