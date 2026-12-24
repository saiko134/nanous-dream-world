/**
 * The 250 mixes of Color Sort. A level is a short recipe plus a stored seed:
 * which jumble it is was chosen by playing a lot of them (tests/tune/sort.tune.ts),
 * so every level can be solved. They grow harder until about level 60 and stay
 * there: from the fourth world on it is something new to do that keeps them fun
 * (wishes, paintings, the mixing cup, little tubes, other fillings).
 */
import { mulberry32, shuffle } from '../../core/util';
import type { TubeDef } from './logic';
import { type Material } from './materials';
import { PAINTINGS } from './paintings';
import { colorsOf } from './paintArt';
import { artOf } from './special';
import { SETS } from './palette';
import { PARS, SEEDS } from './pars';

/**
 * '<colours><filling> <spare tubes> [extras]'
 *   s sand, p pearls, l liquid, e glitter, c candy, f fizz, d doughnuts, w wool, n light, j jewels
 *   * instead of a number: a painting (special.ts), with the colours of that painting
 *   spare tubes: o open, b little bottle (2), m bigger bottle (3), r with a collar, k the mixing cup,
 *                1-5 asleep until so many are finished
 *   extras: x<n> secret layers per tube, i little tubes (3), t tall tubes (5), g giant tubes (6),
 *           c<n> full tubes with a collar, v Dudley makes wishes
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
  '8s oo',
  '8l oo x3',
  '7p oo t',
  '8s obb',
  '9s oo2',
  '8l oo x2',
  '8p oo x3',
  '9l orr',
  '9p oo',
  '8l oo2 x2',
  '9s oo',
  '7l oo t',
  '9p orr',
  '9l oo x2',
  // Star Laboratory
  '8e oo x2',
  '8l oo v',
  '8e ok',
  '9p oo',
  '*e oo',
  '9s oo i',
  '8e oo x2 v',
  '9l ok',
  '8e orr x2',
  '9p oo1 v',
  '9e oo1 x2',
  '*s oo x2',
  '10e oo i',
  '7l oo t',
  '8e orr v',
  '8p oo x3',
  '6e oo g',
  '8s obb x2 v',
  '*e oo',
  '8l ok x2',
  '9e oo v',
  '9p obb',
  '11e oo i',
  '8s oo2 x2',
  '*e ok x2',
  // Rainbow Factory
  '8c oo x3 v',
  '9e orr',
  '10c ok i',
  '9l ok x2',
  '*c oo x2',
  '8e ok x2 v',
  '8c oo1 x3',
  '7p oo x2 t',
  '9c orr x2 v',
  '10e ok',
  '11c oo x2 i',
  '*s obb',
  '8c oo2 v',
  '9e oo x2',
  '6c ok g',
  '8l oo v',
  '8c ok x3',
  '9e orr c1',
  '*c oo x3',
  '8p oo x2 v',
  '12c oo i',
  '7e ok t',
  '9c ok1',
  '8s obb x3',
  '*c oo1',
  // Blooming Greenhouse
  '9f ok x2',
  '8e oo x2',
  '9f oo1 v',
  '10l oo x2 i',
  '*f oo',
  '8c oo t',
  '8f orr v',
  '9p okb x3',
  '9f oo',
  '8e obb x2 v',
  '7f oo g',
  '*s oo x2',
  '11f ok i',
  '9c oo v',
  '8f orr x2',
  '10l ok2',
  '8f oo x3 v',
  '9e oo1 x2',
  '*f oo',
  '7p orr x2 t',
  '8f ok x2 v',
  '11c oo1 x2 i',
  '8f oo x2',
  '8s ok',
  '*f ok x2',
  // Cocoa Café
  '9d obb',
  '6e oo x2 g',
  '9d orr x2 v',
  '9l ok',
  '*d oo x2',
  '8c oo2 v',
  '12d oo2 i',
  '8p oo2 x2',
  '8d ok x2 t',
  '8f oo v',
  '8d ok x2',
  '*s obb',
  '9d orr',
  '8e oo x2 v',
  '9d oo i',
  '9l ok x2',
  '7d ok g',
  '9c oo1 v',
  '*d oo x3',
  '8p oo1 x3',
  '8d orr v',
  '10f ok',
  '7d oo x3 t',
  '9s oo x2',
  '*d oo1',
  // Snowglobe Village
  '8w obb x2 v',
  '8e ok x3',
  '10w oo i',
  '9l orr c1',
  '*w oo',
  '6c orr x2 g',
  '9w oo v',
  '8p obb x3',
  '8w oo1 t',
  '9f ok1',
  '8w oo x3 v',
  '*s oo x2',
  '11w oo i',
  '8d oo x2',
  '8w ok x2 v',
  '9l ok x2',
  '7w oo t',
  '9e orr x2 v',
  '*w oo',
  '9p oo',
  '6w oo x3 g',
  '8c oo2 v',
  '9w okb x3',
  '10s ok i',
  '*w ok x2',
  // Lantern Festival
  '7n oo x2 t',
  '8e oo v',
  '8n orr x2',
  '10l ok2',
  '*n oo x2',
  '8c oo x2 v',
  '11n oo x2 i',
  '7p oo1 g',
  '9n oo1 v',
  '9f oo1 x2',
  '8n ok',
  '*s obb',
  '8n orr v',
  '8d oo x3',
  '7n ok t',
  '12l oo i',
  '8n obb x2 v',
  '9w ok',
  '*n oo x3',
  '6p oo g',
  '9n oo v',
  '9e obb',
  '8n ok x2',
  '8s oo x3 v',
  '*n oo1',
  // Cloud Palace
  '9j ok x2',
  '8e ok x2 v',
  '6j ok g',
  '8l oo2 x2',
  '*j oo',
  '10c oo x2 i',
  '9j orr x2 v',
  '8p oo t',
  '10j ok',
  '9f orr',
  '8j oo2 v',
  '*s oo x2',
  '8j oo1 x3',
  '7d oo g',
  '8j ok x3',
  '8l oo v',
  '11j ok i',
  '9w oo x2',
  '*j oo',
  '8p oo x2 v',
  '7j orr x2 t',
  '9n ok1',
  '9j oo1 v',
  '9s orr c1',
  '*j ok x2',
];
export const SORT_COUNT = RECIPES.length;

const FILLING: Record<string, Material> = { s: 'sand', p: 'pearl', l: 'syrup', e: 'glitter', c: 'candy', f: 'fizz', d: 'donut', w: 'wool', n: 'glow', j: 'jewel' };

export interface Recipe {
  colors: number;
  material: Material;
  cap: number;
  spare: string;
  secret: number;
  collars: number;
  /** Dudley asks for colours */
  wishes: boolean;
  /** which painting it is, or -1 */
  art: number;
}
export function recipe(i: number): Recipe {
  const [head, spare, ...extra] = RECIPES[i].split(' ');
  const art = artOf(i);
  const flag = (k: string) => Number(extra.find((e) => e.startsWith(k) && e.length > 1)?.slice(1) ?? 0);
  return {
    colors: art < 0 ? parseInt(head, 10) : colorsOf(PAINTINGS[art]).length,
    material: FILLING[head.at(-1)!],
    cap: extra.includes('g') ? 6 : extra.includes('t') ? 5 : extra.includes('i') ? 3 : 4,
    spare,
    secret: flag('x'),
    collars: flag('c'),
    wishes: extra.includes('v'),
    art,
  };
}
/** the colours of a level: those of its painting, or a different set for every level, always the ones that differ most */
export function paletteOf(i: number): number[] {
  const { art, colors } = recipe(i);
  return art < 0 ? SETS[i % SETS.length].slice(0, colors) : colorsOf(PAINTINGS[art]);
}

export interface SortLevel extends Recipe {
  index: number;
  /** its colours */
  set: number[];
  tubes: TubeDef[];
  /** move goal */
  par: number;
}

/** One jumble of a level. */
export function mix(i: number, seed: number): TubeDef[] {
  const r = recipe(i);
  const rand = mulberry32((i + 1) * 7919 + seed * 104729);
  const set = paletteOf(i);
  let full: TubeDef[] = [];
  for (let go = 0; go < 40; go++) {
    const units = shuffle(
      set.flatMap((c) => Array<number>(r.cap).fill(c)),
      rand,
    );
    full = set.map((_, k) => ({ units: units.slice(k * r.cap, (k + 1) * r.cap), cap: r.cap }));
    // nothing may be finished already, and nothing nearly
    const dull = full.filter((t) => t.units.filter((c, k) => c === t.units[k - 1]).length >= 2).length;
    if (!full.some((t) => t.units.every((c) => c === t.units[0])) && dull <= (i < 3 ? 1 : 0) && (r.cap > 3 || full.filter((t) => t.units[1] === t.units[2] || t.units[0] === t.units[1]).length < 4))
      break;
  }
  const wish = shuffle([...set], rand);
  for (let k = 0; k < r.collars; k++) full[k * 2 + 1].only = wish.pop()!;
  if (r.secret) for (const t of full) t.secret = Math.min(r.secret, r.cap - 1);
  const spare = [...r.spare].map((k): TubeDef => {
    if (k === 'o') return { units: [], cap: r.cap };
    if (k === 'b') return { units: [], cap: 2 };
    if (k === 'm') return { units: [], cap: 3 };
    if (k === 'k') return { units: [], cap: r.cap > 4 ? 4 : r.cap - 1, cup: true };
    if (k === 'r') return { units: [], cap: r.cap, only: wish.pop()! };
    return { units: [], cap: r.cap, sleep: Number(k) };
  });
  return [...full, ...spare];
}

const made = new Map<number, SortLevel>();
export function sortLevel(i: number): SortLevel {
  let l = made.get(i);
  if (!l) made.set(i, (l = { ...recipe(i), index: i, set: paletteOf(i), tubes: mix(i, SEEDS[i] ?? 0), par: PARS[i] ?? 99 }));
  return l;
}
