/**
 * Jewel Dreams: the sorting rules, the pictures' colours, and proof that every
 * level can be finished — whatever the player does first.
 *   UPDATE_FACTS=1 npx vitest run tests/jewels.test.ts   rewrites pars.ts.
 */
import { describe, expect, test } from 'vitest';
import { writeFileSync } from 'node:fs';
import { buildLevel, jewelLevel, isMaster, levelShape, MASTER_COUNT } from '../src/games/jeweldreams/levels';
import { PICTURES } from '../src/games/jeweldreams/pictures';
import { colourDist, JEWELS } from '../src/games/jeweldreams/palette';
import { bestMoves, buildBoard, capOf, isLoose, isSolved, maxCap, nextMove, openFor, patchAt, patches, place, store, type Hand, type SortBoard, type SortState, type Storage } from '../src/games/jeweldreams/sort';
import { GAMES, levelCount, PER_WORLD } from '../src/config/games';
import { mulberry32 } from '../src/core/util';
import type { Picture } from '../src/games/jeweldreams/types';

const TOTAL = levelCount('jeweldreams');
const PARS_FILE = decodeURIComponent(new URL('../src/games/jeweldreams/pars.ts', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');

/** the rules' promises: open spots = stored jewels, colours conserved, never stuck */
function broken(b: SortBoard, s: SortState): string | null {
  const count = b.total.slice();
  const loose = new Array(b.colours).fill(0);
  const open: number[] = [];
  for (const p of b.cells) {
    if (s.at[p] < 0) open.push(p);
    else {
      count[s.at[p]]--;
      if (s.at[p] !== b.want[p]) loose[s.at[p]]++;
    }
  }
  for (const c of s.tray) {
    count[c]--;
    loose[c]++;
  }
  if (open.length !== s.tray.length) return `${open.length} open spots, ${s.tray.length} stored`;
  if (count.some((v) => v !== 0)) return 'jewels appeared or vanished';
  if (open.some((p) => !loose[b.want[p]])) return 'an open spot nobody can fill';
  return null;
}

const state = (at: number[], tray: number[] = []): SortState => ({ at: Int16Array.from(at), tray, unlocked: 0, moves: 0, wasFull: false });

describe('sorting rules', () => {
  // 4×2 picture: R R G G / B B R R
  const pic: Picture = { name: 't', w: 4, h: 2, palette: ['#f00', '#0f0', '#00f'], cells: Int16Array.from([0, 0, 1, 1, 2, 2, 0, 0]) };
  const b = buildBoard(pic);
  const st: Storage = { base: 3, bonus: 2, bonuses: 1 };

  test('a whole patch is picked up, and jewels that lie right stay out of it', () => {
    // G G R R / R B B R: the last red is home already
    const s = state([1, 1, 0, 0, 0, 2, 2, 0]);
    expect(isLoose(b, s, 7)).toBe(false);
    expect(patchAt(b, s, 2).sort()).toEqual([2, 3]);
    expect(patchAt(b, s, 4)).toEqual([4]);
    expect(patchAt(b, s, 7)).toEqual([]);
  });

  test('storing opens the spots underneath; the player fills them by hand', () => {
    const s = state([1, 1, 0, 0, 2, 2, 0, 0]);
    const r = store(b, st, s, { from: 'board', c: 1, cells: patchAt(b, s, 0) })!;
    expect(r.state.tray).toEqual([1, 1]);
    expect(r.state.at[0]).toBe(-1);
    expect(r.state.moves).toBe(1);
    expect(broken(b, r.state)).toBeNull();
    // red pours into both open spots with a single tap, and finishing a colour earns slots
    const r2 = place(b, st, r.state, { from: 'board', c: 0, cells: patchAt(b, r.state, 2) }, 0)!;
    expect(Array.from(r2.state.at.slice(0, 2))).toEqual([0, 0]);
    expect(r2.finished).toBe(0);
    expect(r2.bonus).toBe(true);
    expect(capOf(st, r2.state)).toBe(5);
    // and the stored greens go home
    const r3 = place(b, st, r2.state, { from: 'tray', c: 1 }, 3)!;
    expect(isSolved(b, r3.state)).toBe(true);
    expect(r3.state.moves).toBe(3);
  });

  test('jewels only go onto an open spot of their own colour', () => {
    const s = state([-1, 1, 0, 0, 2, 2, 0, 0], [1]);
    expect(place(b, st, s, { from: 'tray', c: 1 }, 0)).toBeNull();
    expect(place(b, st, s, { from: 'board', c: 0, cells: patchAt(b, s, 2) }, 4)).toBeNull();
  });

  test('a patch larger than the room left is stored in part, a full bar refuses', () => {
    const s = state([1, 1, 0, 0, 2, 2, 0, 0]);
    const tiny: Storage = { base: 1, bonus: 0, bonuses: 0 };
    const r = store(b, tiny, s, { from: 'board', c: 1, cells: patchAt(b, s, 0) })!;
    expect(r.state.tray).toEqual([1]);
    expect(r.state.wasFull).toBe(true);
    expect(store(b, tiny, r.state, { from: 'board', c: 0, cells: patchAt(b, r.state, 2) })).toBeNull();
    expect(broken(b, r.state)).toBeNull();
  });

  test('whatever a careless player does, the picture can always be finished', () => {
    for (const index of [2, PER_WORLD + 7, PER_WORLD * 3 + 11, TOTAL - 1]) {
      const lvl = jewelLevel(index);
      const b = lvl.board;
      const rnd = mulberry32(index + 17);
      let s = lvl.start;
      for (let k = 0; k < 220 && !isSolved(b, s); k++) {
        // anything the rules allow, chosen at random
        const hands: Hand[] = patches(b, s).map((g) => ({ from: 'board' as const, ...g }));
        for (const c of new Set(s.tray)) hands.push({ from: 'tray', c });
        const hand = hands[Math.floor(rnd() * hands.length)];
        const open = openFor(b, s, hand.c);
        const r = open.length && rnd() < 0.6 ? place(b, lvl.storage, s, hand, open[Math.floor(rnd() * open.length)]) : hand.from === 'board' ? store(b, lvl.storage, s, hand) : null;
        if (!r) continue;
        s = r.state;
        expect(s.tray.length).toBeLessThanOrEqual(capOf(lvl.storage, s));
        expect(broken(b, s)).toBeNull();
      }
      // from here the thoughtful bot still gets home
      let guard = 0;
      while (!isSolved(b, s) && guard++ < 3000) {
        const m = nextMove(b, lvl.storage, s)!;
        expect(m).toBeTruthy();
        const r = m.kind === 'place' ? place(b, lvl.storage, s, m.hand, m.spot) : store(b, lvl.storage, s, m.hand);
        s = r!.state;
      }
      expect(isSolved(b, s), `level ${index + 1}`).toBe(true);
    }
  });
});

describe('colours', () => {
  test('all jewels in the box look different from each other', () => {
    for (let i = 0; i < JEWELS.length; i++) for (let j = 0; j < i; j++) expect(colourDist(JEWELS[i].hex, JEWELS[j].hex), `${JEWELS[i].id} vs ${JEWELS[j].id}`).toBeGreaterThan(0.07);
  });

  test('the colours inside one picture are clearly apart', () => {
    for (let i = 0; i < TOTAL; i++) {
      const pal = jewelLevel(i).picture.palette;
      expect(new Set(pal).size, `level ${i + 1}`).toBe(pal.length);
      expect(pal.length).toBeGreaterThanOrEqual(4);
      for (let a = 0; a < pal.length; a++) for (let c = 0; c < a; c++) expect(colourDist(pal[a], pal[c]), `level ${i + 1}: ${pal[a]} vs ${pal[c]}`).toBeGreaterThan(0.085);
    }
  });
});

describe('Jewel Dreams levels', () => {
  test(`${TOTAL} pictures, names match the level map`, () => {
    expect(TOTAL).toBe(125);
    expect(PICTURES.length).toBe(TOTAL);
    const names = PICTURES.map((f) => f().name);
    expect(names).toEqual(GAMES.jeweldreams.worlds.flatMap((w) => w.levels));
    expect(new Set(names).size).toBe(names.length);
  });

  test('every level: jumbled, a patch always fits the bar, the move goal can be reached', { timeout: 60000 }, () => {
    const update = !!process.env.UPDATE_FACTS;
    const pars: number[] = [];
    const seeds: number[] = [];
    const bests: number[] = [];
    for (let i = 0; i < TOTAL; i++) {
      let l = jewelLevel(i);
      const biggest = (x: typeof l) => Math.max(...patches(x.board, x.start).map((g) => g.cells.length));
      if (update) {
        // the first of many jumbles whose patches all fit the bar
        let best = Infinity;
        for (let k = 0; k < 40 && best >= levelShape(i).base; k++) {
          const x = buildLevel(i, k);
          if (biggest(x) < best) {
            best = biggest(x);
            seeds[i] = k;
            l = x;
          }
        }
      }
      expect(broken(l.board, l.start)).toBeNull();
      expect(isSolved(l.board, l.start)).toBe(false);
      // apart from the very first level nothing lies right yet
      if (i > 0) expect(l.loose / l.board.cells.length, l.picture.name).toBeGreaterThan(0.95);
      expect(biggest(l), `level ${i + 1}`).toBeLessThan(l.storage.base);
      expect(maxCap(l.storage), `level ${i + 1}`).toBeLessThanOrEqual(60);
      const best = bestMoves(l.board, l.storage, l.start, mulberry32(7 + i), 12);
      expect(Number.isFinite(best), `level ${i + 1}`).toBe(true);
      bests.push(best);
      pars.push(Math.ceil(best * levelShape(i).slack));
    }
    if (update) {
      const table = (v: number[]) => {
        const rows: string[] = [];
        for (let i = 0; i < v.length; i += PER_WORLD) rows.push('  ' + v.slice(i, i + PER_WORLD).join(', ') + ',');
        return `[\n${rows.join('\n')}\n]`;
      };
      writeFileSync(
        PARS_FILE,
        `/** Generated: UPDATE_FACTS=1 npx vitest run tests/jewels.test.ts */\n\n/** Which jumble a level uses: one whose patches all fit in the storage bar. */\nexport const SEEDS: number[] = ${table(seeds)};\n\n/** Move goal per level, found by playing every level with careful bots. */\nexport const PARS: number[] = ${table(pars)};\n`,
      );
    } else expect(pars).toEqual(pars.map((_, i) => jewelLevel(i).par));
    // each world asks more than the one before
    const avg = (w: number) => bests.slice(w * PER_WORLD, (w + 1) * PER_WORLD).reduce((a, v) => a + v, 0) / PER_WORLD;
    for (let w = 1; w < 5; w++) expect(avg(w)).toBeGreaterThan(avg(w - 1));
  });

  test('the final masterpieces are giant', () => {
    let biggest = 0;
    for (let i = 0; i < TOTAL - MASTER_COUNT; i++) biggest = Math.max(biggest, jewelLevel(i).board.cells.length);
    for (let i = TOTAL - MASTER_COUNT; i < TOTAL; i++) {
      expect(isMaster(i)).toBe(true);
      expect(jewelLevel(i).board.cells.length).toBeGreaterThan(biggest * 1.2);
    }
  });
});
