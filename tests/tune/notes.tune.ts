/**
 * Not a test: chooses which fridges get a note of Dudley and what it asks.
 * Automatic players pack every candidate twice: with the note in mind, and
 * without ever reading it. A good note can be done with a little thought, and
 * hardly ever comes true by itself. Part k of n, to run side by side:
 *   PART=0/16 OUT=… npx vitest run --config tests/tune/vitest.config.ts notes
 */
import { test } from 'vitest';
import { writeFileSync } from 'node:fs';
import { buildFridge, fridgeTheme, progress } from '../../src/games/fridgedreams/levels';
import { VARIANTS } from '../../src/games/fridgedreams/variants';
import { GOODS, areaOf } from '../../src/games/fridgedreams/goods';
import { isBeside, noteState, standsOn, type Note, type NoteKind } from '../../src/games/fridgedreams/notes';
import type { FridgeLevel } from '../../src/games/fridgedreams/logic';
import { mulberry32, shuffle } from '../../src/core/util';
import { careful, ease, neat, persist } from '../fridgePlayer';

const KINDS: NoteKind[] = ['friends', 'shelf', 'nap', 'tower', 'bare', 'fight'];
/** here the turn-taking gave notes that came true by themselves too often: another kind works better */
const OTHER: Record<number, NoteKind> = { 10: 'shelf', 16: 'shelf', 17: 'tower', 23: 'tower', 29: 'tower' };
/** ANY=1: try every kind (a cushion needs a filling of its own) and pick by hand */
const ANY = KINDS.filter((x) => x !== 'nap');
/** where in a world a note may hang: five windows, never on the crowned last level */
const WINDOWS = [[0, 4], [5, 9], [10, 14], [15, 19], [20, 23]];

/** everything a level could be asked, read off its own packing */
function candidates(l: FridgeLevel, kind: NoteKind): Note[] {
  const at = l.solution;
  const once = l.things.map((t, i) => i).filter((i) => l.things.filter((t) => t.good === l.things[i].good).length === 1);
  const out: Note[] = [];
  const add = (things: number[], bay = -1) => {
    const n: Note = { kind, things, bay, x: 0 };
    if (noteState(l, at, n).mood === 'done') out.push(n);
  };
  if (kind === 'nap') return l.note?.kind === 'nap' ? [l.note] : [];
  const soft = (i: number) => GOODS[l.things[i].good].top && GOODS[l.things[i].good].w >= 2;
  for (const a of once)
    for (const b of once) {
      if (a === b) continue;
      // (something flat you would love to put more on)
      if (kind === 'bare' && a < b && soft(a) && soft(b)) add([a, b]);
      if (kind === 'friends' && a < b && isBeside(l, at, a, b)) add([a, b]);
      if (kind === 'tower' && standsOn(l, at, a, b)) add([a, b]);
      for (const c of kind === 'shelf' || kind === 'fight' ? once : []) if (a < b && b < c) add([a, b, c], kind === 'shelf' ? at[a].bay : -1);
      if (kind === 'shelf' && a < b && at[a].bay === at[b].bay && l.bays[at[a].bay].w >= 3) add([a, b], at[a].bay);
    }
  return out;
}

test('notes', { timeout: 600_000 }, () => {
  const [k, n] = (process.env.PART ?? '0/1').split('/').map(Number);
  const out: unknown[] = [];
  // SLOTS=3,17 for only a few of them
  const todo = process.env.SLOTS ? process.env.SLOTS.split(',').map(Number) : Array.from({ length: 50 }, (_, s) => s);
  const jobs = todo.flatMap((slot) => (process.env.ANY ? ANY : [OTHER[slot] ?? KINDS[slot % KINDS.length]]).map((kind) => ({ slot, kind })));
  for (const { slot, kind } of jobs.filter((_, q) => q % n === k)) {
    const world = Math.floor(slot / 5);
    const [from, to] = WINDOWS[slot % 5];
    const found: { level: number; v: number; kind: NoteKind; goods: string[]; score: number; easy: number; with: number; chance: number; hard: number; note: number }[] = [];
    for (let q = Math.max(from, world ? 0 : 3); q <= to; q++) {
      const i = world * 25 + q;
      const r = mulberry32(i * 977 + slot);
      const want = ease(progress(i));
      // a level with a cushion is another level: that one gets a filling of its own
      const vs = kind === 'nap' ? Array.from({ length: Number(process.env.VARIANTS ?? 30) }, (_, v) => v) : [VARIANTS[i]];
      const list: { l: FridgeLevel; v: number; note: Note; first: number }[] = [];
      for (const v of vs) {
        let l: FridgeLevel;
        try {
          l = buildFridge(i, v, kind === 'nap');
        } catch {
          continue;
        }
        if (kind === 'nap') {
          const kinds = new Set(l.things.map((t) => t.good));
          const theme = [...new Set(fridgeTheme(i))];
          const shown = theme.filter((g) => kinds.has(g)).length / theme.length;
          const most = Math.max(...[...kinds].map((g) => l.things.filter((t) => t.good === g).length));
          list.push({ l, v, note: l.note!, first: shown * 3 + (kinds.size / l.things.length) * 6 - Math.max(0, most - 2) * 4 });
        } else {
          const theme = new Set(fridgeTheme(i));
          for (const note of candidates(l, kind)) {
            const g = note.things.map((t) => l.things[t].good);
            const size = g.reduce((s, x) => s + Math.min(3, areaOf(x)), 0) / g.length;
            const known = g.filter((x) => theme.has(x)).length;
            // more than one basket: something to keep in mind
            const waits = new Set(note.things.map((t) => l.things[t].basket)).size - 1;
            // look-alikes would make you doubt
            const twins = new Set(g.map((x) => GOODS[x].name.split(' ').pop())).size < g.length ? 1 : 0;
            list.push({ l, v, note, first: size * 0.8 + known * 0.7 + waits * 0.5 - twins * 3 + (note.kind === 'shelf' && g.length === 3 ? 0.8 : 0) + r() });
          }
        }
      }
      list.sort((a, b) => b.first - a.first);
      // first a quick look at many, then a long one at the best few
      const T = Number(process.env.TRIES ?? 40);
      const near = list.slice(0, 12).map((c) => {
        let easy = 0;
        let withNote = 0;
        for (let t = 0; t < T; t++) {
          if (neat(c.l, r)) easy++;
          if (careful(c.l, r, c.note)) withNote++;
        }
        const e = easy / T;
        const w = withNote / T;
        return { ...c, e, w, fit: c.first * 0.35 - Math.abs(w - (kind === 'nap' ? want : Math.max(0.05, e * 0.9))) * 9 - (w < 0.04 ? 1.5 : 0) };
      });
      near.sort((a, b) => b.fit - a.fit);
      for (const { l, v, note, e, w, fit } of near.slice(0, 7)) {
        const P = 24;
        let chance = 0;
        let ends = 0;
        let hard = 0;
        let hardNote = 0;
        let lost = 0;
        for (let t = 0; t < P; t++) {
          const a = persist({ ...l, note }, r, null, 1200);
          if (a.repacks >= 0) {
            ends++;
            hard += a.repacks;
            if (a.note) chance++;
          }
          const b = persist({ ...l, note }, r, note, 1200);
          if (b.repacks >= 0) hardNote += b.repacks;
          else lost++;
        }
        const c = ends ? chance / ends : 1;
        // about as hard as the level itself, a bit more is fine; and it does not come true by itself
        const score = fit - c * 7 - Math.max(0, c - 0.15) * 40 - (lost / P) * 12 - Math.max(0, hardNote / Math.max(1, P - lost) - (hard / Math.max(1, ends)) * 1.5 - 20) * 0.04;
        found.push({ level: i + 1, v, kind, goods: note.things.map((t) => l.things[t].good), score, easy: e, with: w, chance: c, hard: ends ? hard / ends : -1, note: P - lost ? hardNote / (P - lost) : -1 });
      }
    }
    found.sort((a, b) => b.score - a.score);
    out.push({ slot, kind, best: found.slice(0, 12) });
  }
  writeFileSync(`${process.env.OUT ?? '.'}/notes-${k}.json`, JSON.stringify(out));
});
