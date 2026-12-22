/**
 * Jewel Dreams levels: every picture starts complete but jumbled — its jewels
 * lie in patches of one colour on the wrong places. The number of patches,
 * the size of the storage bar and the move goal follow the level number; the
 * last levels are giant masterpieces.
 */
import { PICTURES } from './pictures';
import { addBackdrop, balance, toJewels } from './palette';
import { PARS, SEEDS } from './pars';
import type { Picture } from './types';
import { buildBoard, jumble, patches, type SortBoard, type SortState, type Storage } from './sort';
import { hashString, mulberry32 } from '../../core/util';
import { PER_WORLD, WORLD_COUNT } from '../../config/games';

export interface JDLevel {
  index: number;
  picture: Picture;
  board: SortBoard;
  start: SortState;
  /** jewels out of place at the start */
  loose: number;
  /** patches at the start */
  patches: number;
  storage: Storage;
  /** move goal of the "Clever hands" challenge */
  par: number;
  /** one of the giant final pictures */
  master: boolean;
}

interface Tier {
  /** patches at the start and the end of the world */
  patches: [number, number];
  /** most colours a motif keeps (a backdrop adds two or three) */
  colours: number;
  /** storage slots, from the start to the end of the world */
  base: [number, number];
  /** extra slots per finished colour (the first three) */
  bonus: number;
  /** slack on the best known number of moves */
  slack: number;
}

const TIERS: Tier[] = [
  { patches: [8, 16], colours: 6, base: [36, 30], bonus: 2, slack: 1.6 },
  { patches: [14, 23], colours: 7, base: [30, 28], bonus: 3, slack: 1.5 },
  { patches: [20, 31], colours: 8, base: [28, 26], bonus: 3, slack: 1.42 },
  { patches: [26, 38], colours: 9, base: [26, 24], bonus: 3, slack: 1.36 },
  { patches: [30, 44], colours: 10, base: [26, 22], bonus: 3, slack: 1.32 },
];

/** The giant pictures at the very end. */
export const MASTER_COUNT = 5;
export const isMaster = (index: number) => index >= PER_WORLD * WORLD_COUNT - MASTER_COUNT;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function levelShape(index: number) {
  const w = Math.min(TIERS.length - 1, Math.floor(index / PER_WORLD));
  const t = (index % PER_WORLD) / (PER_WORLD - 1);
  const tier = TIERS[w];
  if (isMaster(index)) return { patches: 66, colours: 12, base: 39, bonus: 4, bonuses: 3, slack: 1.32, master: true };
  return {
    patches: Math.round(lerp(tier.patches[0], tier.patches[1], t)),
    colours: tier.colours,
    base: Math.round(lerp(tier.base[0], tier.base[1], t)),
    bonus: tier.bonus,
    bonuses: 3,
    slack: tier.slack,
    master: false,
  };
}

const pictureCache = new Map<number, Picture>();
export function pictureOf(index: number): Picture {
  let p = pictureCache.get(index);
  if (!p) {
    const raw = PICTURES[index % PICTURES.length]();
    let filled = 0;
    for (const c of raw.cells) if (c >= 0) filled++;
    p = toJewels(raw, levelShape(index).colours);
    if (filled < raw.cells.length * 0.98) p = addBackdrop(p, index, index < 6 ? 0 : 1);
    p = balance(p, isMaster(index) ? 0.2 : 0.24);
    pictureCache.set(index, p);
  }
  return p;
}

const cache = new Map<number, JDLevel>();

/** Jumble a level's picture; seed picks one of many ways (the best is kept in pars.ts). */
export function jumbled(index: number, seed: number, board = buildBoard(pictureOf(index))): SortState {
  const picture = pictureOf(index);
  const shape = levelShape(index);
  // a patch always fits in an empty storage bar
  const size = Math.min(board.cells.length / shape.patches, shape.base / 1.4);
  // in the very first level the backdrop already lies right: only the motif is jumbled
  const set = index === 0 && picture.motif ? (p: number) => !picture.motif![p] : undefined;
  return jumble(board, size, mulberry32(hashString(`jd-jumble-${index}-${seed}`)), set);
}

/** A level with one particular jumble. */
export function buildLevel(index: number, seed: number): JDLevel {
  const picture = pictureOf(index);
  const board = buildBoard(picture);
  const shape = levelShape(index);
  const start = jumbled(index, seed, board);
  const groups = patches(board, start);
  return {
    index,
    picture,
    board,
    start,
    loose: groups.reduce((n, g) => n + g.cells.length, 0),
    patches: groups.length,
    // every patch can be laid down in one go
    storage: { base: Math.max(shape.base, ...groups.map((g) => g.cells.length + 1)), bonus: shape.bonus, bonuses: shape.bonuses },
    par: PARS[index] ?? 999,
    master: shape.master,
  };
}

export function jewelLevel(index: number): JDLevel {
  let lvl = cache.get(index);
  if (!lvl) {
    lvl = buildLevel(index, SEEDS[index] ?? 0);
    cache.set(index, lvl);
  }
  return lvl;
}
