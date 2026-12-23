/**
 * The Dream Wheel: one free turn a day. An honest wheel: a slice is exactly as
 * wide as its chance. Every seventh turn is a golden one, with everything double.
 */
import { dayKey } from '../config/battlepass';
import { PICTURES } from '../config/album';
import { CHEST_SNACKS } from '../config/road';
import type { FoodId } from '../config/home';
import { followed, type RoadState } from './road';

export type SliceKind = 'coins' | 'snack' | 'cake' | 'piece' | 'jackpot';
export interface Slice {
  kind: SliceKind;
  /** coins, or how many */
  n: number;
  /** out of a hundred: as wide as it is likely */
  chance: number;
  color: [string, string];
}
/** clockwise, from the top */
export const SLICES: Slice[] = [
  { kind: 'jackpot', n: 1000, chance: 4, color: ['#ffe9a0', '#f0a92e'] },
  { kind: 'snack', n: 1, chance: 14, color: ['#ff9fc4', '#f0629a'] },
  { kind: 'coins', n: 75, chance: 16, color: ['#b9a2ff', '#7f62e0'] },
  { kind: 'piece', n: 1, chance: 12, color: ['#8fe6c8', '#3fb893'] },
  { kind: 'coins', n: 150, chance: 13, color: ['#8fd0ff', '#4b93e8'] },
  { kind: 'cake', n: 1, chance: 8, color: ['#ffc48f', '#f08a4a'] },
  { kind: 'coins', n: 100, chance: 15, color: ['#c9a8ff', '#8f62e0'] },
  { kind: 'snack', n: 2, chance: 10, color: ['#ffa8d0', '#e8569c'] },
  { kind: 'coins', n: 250, chance: 8, color: ['#7fdcff', '#3a9fe0'] },
];
export const GOLDEN_EVERY = 7;
/** the painting is finished: a piece is worth this then */
export const PIECE_COINS = 200;

export interface WheelState {
  /** the day of the last turn */
  date: string;
  /** all turns so far */
  turns: number;
}
export const freshWheel = (): WheelState => ({ date: '', turns: 0 });
export function cleanWheel(raw: unknown): WheelState {
  const w = (raw ?? {}) as Partial<WheelState>;
  return { date: typeof w.date === 'string' ? w.date.slice(0, 10) : '', turns: Number.isFinite(w.turns) ? Math.max(0, Math.floor(w.turns!)) : 0 };
}
export const canTurn = (w: WheelState, now = new Date()) => w.date !== dayKey(now);
/** is the turn after this many the golden one? */
export const isGolden = (turns: number) => (turns + 1) % GOLDEN_EVERY === 0;

/** where a slice begins and ends on the wheel, in degrees */
export const sliceAt = (i: number): [number, number] => {
  const from = SLICES.slice(0, i).reduce((a, s) => a + s.chance, 0) * 3.6;
  return [from, from + SLICES[i].chance * 3.6];
};

export interface Turn {
  slice: number;
  /** where the arrow comes to rest on the wheel, in degrees */
  at: number;
  golden: boolean;
  coins: number;
  foods: FoodId[];
  /** new pieces of the painting */
  pieces: string[];
}

/** Turns it. What comes out is decided here, the rest is show. */
export function turnWheel(w: WheelState, road: RoadState, rnd: () => number = Math.random, now = new Date()): { wheel: WheelState; road: RoadState; turn: Turn } | null {
  if (!canTurn(w, now)) return null;
  const point = Math.min(99.999, rnd() * 100);
  let sum = 0;
  const slice = SLICES.findIndex((s) => point < (sum += s.chance));
  const { kind, n } = SLICES[slice];
  const [from, to] = sliceAt(slice);
  // never right on a border: nobody wants an argument about that
  const at = Math.min(to - 1.6, Math.max(from + 1.6, point * 3.6));
  const golden = isGolden(w.turns);
  const many = n * (golden ? 2 : 1);
  const turn: Turn = { slice, at, golden, coins: 0, foods: [], pieces: [] };
  let next = road;
  if (kind === 'coins' || kind === 'jackpot') turn.coins = many;
  else if (kind === 'cake') turn.foods = Array<FoodId>(many).fill('cake');
  else if (kind === 'snack') {
    const list = CHEST_SNACKS.filter((f) => f !== 'cake');
    for (let i = 0; i < many; i++) turn.foods.push(list[Math.min(list.length - 1, Math.floor(rnd() * list.length))]);
  } else
    for (let i = 0; i < many; i++) {
      // always one you do not have yet: from the page you follow first, golden pieces last
      const open = PICTURES.filter((p) => !next.pics.includes(p.id));
      const page = followed(next)?.pictures ?? [];
      const plain = open.filter((p) => !p.gold);
      const list = plain.filter((p) => page.includes(p)).length ? plain.filter((p) => page.includes(p)) : plain.length ? plain : open;
      if (!list.length) {
        turn.coins += PIECE_COINS;
        continue;
      }
      const p = list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
      next = { ...next, pics: [...next.pics, p.id] };
      turn.pieces.push(p.id);
    }
  return { wheel: { date: dayKey(now), turns: w.turns + 1 }, road: next, turn };
}
