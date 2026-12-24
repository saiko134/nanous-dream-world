/**
 * The 250 mixes of Color Sort. A level is a short recipe plus a stored seed:
 * which jumble it is was chosen by playing a lot of them (tests/tune/sort.tune.ts),
 * so every level can be solved and the levels grow harder step by step.
 */
import { mulberry32, shuffle } from '../../core/util';
import type { TubeDef } from './logic';
import { SETS } from './palette';
import { PARS, SEEDS } from './pars';

export type Material = 'sand' | 'pearl' | 'syrup';

/**
 * '<colours><s|p|l> <spare tubes> [extras]'
 *   s sand, p pearls, l liquid
 *   spare tubes: o open, b little bottle (2), m bigger bottle (3), r with a collar,
 *                1-5 asleep until so many are finished
 *   extras: x<n> secret layers per tube, t tall tubes (5), g giant tubes (6), c<n> full tubes with a collar
 */
const RECIPES: string[] = [
  // Candy Shop: something new every few levels
  '3s oo',
  '4p oo',
  '4l oo',
  '4s orr',
  '5p oo',
  '5l ob',
  '5s oo',
  '5l oo x2',
  '6p oo',
  '5s orr',
  '6p oo1',
  '6l oo',
  '6l obb',
  '5s oo t',
  '6p oo x2',
  '7l oo',
  '7p orr',
  '6s oo1 x2',
  '7l oo',
  '6l obb',
  '7p oo',
  '6s oo x3',
  '7l oo2',
  '7s orr',
  '8p oo',
  // Seaside Stand
  '6s oo',
  '6p obb',
  '6l oo x2',
  '6l orr',
  '7p oo',
  '6s ob',
  '7l oo2',
  '6p oo x3',
  '7p orr',
  '8l oo',
  '7s oo1',
  '8l obb',
  '6s oo t',
  '8p oo',
  '7l orr x2',
  '7p oo x3',
  '8l oo',
  '8s oo2',
  '8l obb',
  '8s orr c1',
  '8p orr',
  '9l oo',
  '8s oo x2',
  '9p oo2',
  '9s oo',
  // Potion Attic
  '7s oo',
  '7p oo x2',
  '8l oo',
  '7l orr c1',
  '8p obb',
  '8s ob',
  '8l oo x3',
  '8l oo2',
  '9p oo',
  '8p orr x2',
  '8l oo1 x2',
  '9s oo',
  '8l oo x3',
  '7p oo t',
  '9s obb',
  '9s oo2',
  '9l oo',
  '9p oo x3',
  '9l orr',
  '10p oo',
  '9l oo3 x2',
  '10s oo',
  '8l oo t',
  '10p orr',
  '10l oo x2',
  // Star Laboratory
  '8s oo',
  '8p oo x3',
  '9l obb',
  '8p orr c2',
  '9p oo2',
  '9l ob',
  '9s oo x3',
  '9l oo x3',
  '10p oo',
  '9l orr x2',
  '9s oo1 x3',
  '10s oo',
  '9l oo2 x2',
  '8p oo t',
  '10l oo',
  '10p obb x2',
  '10s orr c1',
  '9l oo x3',
  '10p oo3',
  '10l oo x2',
  '11s oo',
  '9p oo t x2',
  '10s orr x3',
  '11l oo2',
  '11p oo',
  // Rainbow Factory
  '9s oo x2',
  '9p obb',
  '10l oo',
  '9l orr c2',
  '10p oo x3',
  '10s ob',
  '10p oo2 x2',
  '10l oo x3',
  '11p oo',
  '10l orr x2',
  '10s oo3 x3',
  '11s oo',
  '10l obb x2',
  '9p oo t x2',
  '11l oo2',
  '11p orr c1',
  '11s oo x3',
  '10l orr x3',
  '11l oo',
  '11s oo x3',
  '11p oo2 x3',
  '12s oo',
  '11l orr c2 x2',
  '12p oo x2',
  '12s oo x3',
  // Blooming Greenhouse
  '9p oo x2',
  '9s obb',
  '10l oo x2',
  '9p orr x3',
  '10s oo',
  '10l ob x2',
  '9s oo t',
  '10p oo2 x3',
  '11l oo',
  '10s orr c2 x2',
  '11p oo2 x2',
  '11s oo x2',
  '10l obb x3',
  '9s oo t x2',
  '11p ob',
  '10s oo3 x3',
  '11l orr x2',
  '11p oo x3',
  '10s omm x3',
  '11l oo2 x3',
  '12p oo',
  '11s orr c2 x2',
  '9l oo t x3',
  '12s oo2 x2',
  '12p oo x3',
  // Cocoa Café
  '10s oo x3',
  '7p oo g',
  '10l orr x3',
  '11l ob x2',
  '11s obb x3',
  '11p orr c1 x2',
  '10p oo t',
  '10l oo4 x3',
  '11l oo x3',
  '12s oo',
  '8l oo g',
  '11p oo3 x3',
  '11l omm x2',
  '12s oo x2',
  '9l oo t x3',
  '12p orr x2',
  '8l oo g x2',
  '11s ob x3',
  '11p orr c3 x3',
  '12s oo2 x3',
  '12l obb x2',
  '8p oo g x3',
  '11s oo4 x3',
  '12l oo3 x3',
  '12p oo x3',
  // Snowglobe Village
  '10p oo x3',
  '11s oo3 x2',
  '8l oo g x2',
  '11p orr c2 x3',
  '11l omm x2',
  '12p oo x2',
  '10s oo t x2',
  '11l ob x3',
  '8p oo g x3',
  '12s oo2 x3',
  '11p oo4 x3',
  '12l orr x3',
  '9s oo g',
  '12l obb x3',
  '10l oo t x3',
  '12s orr c2 x2',
  '11l oo x3',
  '12p oo4 x3',
  '12p omm x3',
  '12s oo x3',
  '9l oo g x3',
  '11s orr c4 x3',
  '11p oo t x2',
  '12s ob x3',
  '12l oo x3',
  // Lantern Festival
  '11s oo x3',
  '11s orr c3 x2',
  '8p oo g x2',
  '12p obb x2',
  '11l oo4 x3',
  '10s oo t x3',
  '12p oo x3',
  '9l oo g x2',
  '12p orr c2 x3',
  '12l ob x2',
  '12s oo3 x3',
  '11p oo t',
  '11l orr c4 x3',
  '12l omm x3',
  '9s oo g x3',
  '12p oo5 x3',
  '11s oo t x3',
  '12l oo4 x3',
  '12p orr c3 x3',
  '12l oo x3',
  '10p oo g',
  '12s obb x3',
  '12s oo t x2',
  '12l ob x3',
  '12p oo x3',
  // Cloud Palace
  '11l oo x3',
  '12p oo x2',
  '9l oo g x3',
  '12s orr c3 x3',
  '12p obb x3',
  '10p oo g x2',
  '12l oo5 x3',
  '11l oo t x3',
  '12s omm x3',
  '12p orr c4 x3',
  '12s oo4 x3',
  '10s oo g x3',
  '12l ob x3',
  '12p oo t x2',
  '12s oo x3',
  '11p oo g',
  '12l orr c5 x3',
  '12s oo t x3',
  '12p obb x3',
  '10l oo g x3',
  '12p oo5 x3',
  '11s oo g x2',
  '12l oo t x3',
  '12s ob x3',
  '12p oo g x3',
];
export const SORT_COUNT = RECIPES.length;

export interface Recipe {
  colors: number;
  material: Material;
  cap: number;
  spare: string;
  secret: number;
  collars: number;
}
export function recipe(i: number): Recipe {
  const [head, spare, ...extra] = RECIPES[i].split(' ');
  const flag = (k: string) => Number(extra.find((e) => e.startsWith(k) && e.length > 1)?.slice(1) ?? 0);
  return {
    colors: parseInt(head, 10),
    material: ({ s: 'sand', p: 'pearl', l: 'syrup' } as const)[head.at(-1) as 's' | 'p' | 'l'],
    cap: extra.includes('g') ? 6 : extra.includes('t') ? 5 : 4,
    spare,
    secret: flag('x'),
    collars: flag('c'),
  };
}

export interface SortLevel extends Recipe {
  index: number;
  tubes: TubeDef[];
  /** move goal */
  par: number;
}

/** One jumble of a level. */
export function mix(i: number, seed: number): TubeDef[] {
  const r = recipe(i);
  const rand = mulberry32((i + 1) * 7919 + seed * 104729);
  // a different set of colours for every level, always the ones that differ most
  const set = SETS[i % SETS.length].slice(0, r.colors);
  let full: TubeDef[] = [];
  for (let go = 0; go < 40; go++) {
    const units = shuffle(
      set.flatMap((c) => Array<number>(r.cap).fill(c)),
      rand,
    );
    full = set.map((_, k) => ({ units: units.slice(k * r.cap, (k + 1) * r.cap), cap: r.cap }));
    // nothing may be finished already, and nothing nearly
    const dull = full.filter((t) => t.units.filter((c, k) => c === t.units[k - 1]).length >= 2).length;
    if (!full.some((t) => t.units.every((c) => c === t.units[0])) && dull <= (i < 3 ? 1 : 0)) break;
  }
  const wish = shuffle([...set], rand);
  for (let k = 0; k < r.collars; k++) full[k * 2 + 1].only = wish.pop()!;
  if (r.secret) for (const t of full) t.secret = Math.min(r.secret, r.cap - 1);
  const spare = [...r.spare].map((k): TubeDef => {
    if (k === 'o') return { units: [], cap: r.cap };
    if (k === 'b') return { units: [], cap: 2 };
    if (k === 'm') return { units: [], cap: 3 };
    if (k === 'r') return { units: [], cap: r.cap, only: wish.pop()! };
    return { units: [], cap: r.cap, sleep: Number(k) };
  });
  return [...full, ...spare];
}

const made = new Map<number, SortLevel>();
export function sortLevel(i: number): SortLevel {
  let l = made.get(i);
  if (!l) made.set(i, (l = { ...recipe(i), index: i, tubes: mix(i, SEEDS[i] ?? 0), par: PARS[i] ?? 99 }));
  return l;
}
