/**
 * How often do Dudley's wishes come true for somebody who tries, but does not see far ahead?
 *   OUT=wish.txt npx vitest run --config tests/tune/vitest.config.ts wish
 */
import { test } from 'vitest';
import { writeFileSync } from 'node:fs';
import { sortLevel } from '../../src/games/colorsort/levels';
import { Sort } from '../../src/games/colorsort/logic';
import { solve } from '../../src/games/colorsort/solver';
import { WISH_LEVELS } from '../../src/games/colorsort/special';
import { nextWish } from '../../src/games/colorsort/wishes';
import { mulberry32 } from '../../src/core/util';
import { wishful } from '../sortPlayer';

test('wishes', () => {
  const by = new Map<string, { n: number; yes: number }>();
  const rows: string[] = [];
  const add = (k: string, yes: number, n: number) => {
    const e = by.get(k) ?? { n: 0, yes: 0 };
    by.set(k, { n: e.n + n, yes: e.yes + yes });
  };
  WISH_LEVELS.forEach((i, k) => {
    const l = sortLevel(i);
    const start = new Sort(l.tubes).tubes;
    const way = solve(start, 60_000, 1.6).moves!;
    for (const turn of [k, k + 2]) {
      const w = nextWish(turn, start, way, i >= 100, !process.env.OLD);
      if (!w) continue;
      const tries = Number(process.env.TRIES ?? 60);
      let yes = 0;
      for (let t = 0; t < tries; t++) if (wishful(l.tubes, w, mulberry32(i * 97 + turn * 13 + t))) yes++;
      add(w.kind, yes, tries);
      add('all', yes, tries);
      add(i >= 100 ? 'from level 101' : 'up to level 100', yes, tries);
      rows.push(`${String(i + 1).padStart(3)} ${w.kind.padEnd(5)} goal ${w.goal} pours ${w.pours} ${Math.round((yes / tries) * 100)}%`);
    }
  });
  writeFileSync(process.env.OUT ?? 'tune.txt', [...by].map(([k, e]) => `${k.padEnd(16)} ${((e.yes / e.n) * 100).toFixed(1)}%`).join('\n') + '\n\n' + rows.join('\n') + '\n');
}, 600_000);
