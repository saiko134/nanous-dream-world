/**
 * Not a test: picks the filling of every Fridge Dreams level. Simulated players
 * try many of them, and each level gets the one that is as hard as its place
 * in the game asks. Part k of n, so that several can run side by side:
 *   FROM=125 VARIANTS=30 TRIES=60 PART=0/4 npx vitest run --config tests/tune/vitest.config.ts fridge
 */
import { test } from 'vitest';
import { writeFileSync } from 'node:fs';
import { FRIDGE_COUNT, buildFridge, progress } from '../../src/games/fridgedreams/levels';
import { fridgeTheme } from '../../src/games/fridgedreams/storages';
import { mulberry32 } from '../../src/core/util';
import { neat } from '../fridgePlayer';

/** how often a tidy player without a plan should get everything in at the first try */
export const ease = (t: number) => 0.8 * Math.pow(1 - t, 1.7) + 0.03;

test('pick', { timeout: 600_000 }, () => {
  const [k, n] = (process.env.PART ?? '0/1').split('/').map(Number);
  const out: Record<number, { v: number; share: number; want: number }> = {};
  // FROM=125 for everything from there on, or LIST=3,17,40 for a few levels
  const todo = process.env.LIST ? process.env.LIST.split(',').map((x) => Number(x) - 1) : Array.from({ length: FRIDGE_COUNT }, (_, i) => i).slice(Number(process.env.FROM ?? 0));
  for (const i of todo.filter((_, q) => q % n === k)) {
    const want = ease(progress(i));
    let best = { v: 0, share: 0, want, score: -1e9 };
    for (let v = 0; v < Number(process.env.VARIANTS ?? 14); v++) {
      let l;
      try {
        l = buildFridge(i, v);
      } catch (e) {
        if (v === 0) console.log(`level ${i + 1} variant ${v}: ${(e as Error).message}`);
        continue;
      }
      const r = mulberry32(i * 131 + v);
      let ok = 0;
      const tries = Number(process.env.TRIES ?? 24);
      for (let q = 0; q < tries; q++) if (neat(l, r)) ok++;
      const share = ok / tries;
      const kinds = new Set(l.things.map((t) => t.good));
      const count = new Map<string, number>();
      for (const t of l.things) count.set(t.good, (count.get(t.good) ?? 0) + 1);
      const theme = [...new Set(fridgeTheme(i))];
      const shown = theme.filter((g) => kinds.has(g)).length / theme.length;
      const most = Math.max(...count.values());
      const score =
        -Math.abs(share - want) * 18 +
        shown * 5 -
        (l.bays.some((_, b) => !l.solution.some((s) => s.bay === b)) ? 3 : 0) +
        (kinds.size / l.things.length) * 4 -
        Math.max(0, most - 2) * 2 -
        (l.things.length > 40 ? 5 : 0);
      if (score > best.score) best = { v, share, want, score };
    }
    out[i] = { v: best.v, share: best.share, want: best.want };
  }
  writeFileSync(`${process.env.OUT ?? '.'}/fridge-${k}.json`, JSON.stringify(out));
});
