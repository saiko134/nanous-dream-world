/** How far do players of different skill get in Dudley Jump? */
import { test } from 'vitest';
import { writeFileSync } from 'node:fs';
import { mulberry32 } from '../../src/core/util';
import { play, PILOTS } from '../jumpPilot';

const RUNS = Number(process.env.RUNS ?? 40);
test('tune', () => {
  const out: string[] = [];
  for (const [name, skill] of Object.entries(PILOTS)) {
    if (process.env.ONLY && process.env.ONLY !== name) continue;
    const runs = Array.from({ length: RUNS }, (_, i) => play(mulberry32(1000 + i * 7), skill, 900));
    const med = (f: (r: (typeof runs)[0]) => number) => runs.map(f).sort((a, b) => a - b);
    const q = (l: number[]) => [0.1, 0.5, 0.9].map((k) => Math.round(l[Math.floor(k * (l.length - 1))])).join(' / ');
    out.push(
      `${name}: seconds ${q(med((r) => r.t))} · metres ${q(med((r) => r.metres))} · points ${q(med((r) => r.score))} · points per minute ${q(med((r) => (r.score / r.t) * 60))} · worlds ${q(med((r) => r.world))} · rushes ${q(med((r) => r.rushes))} · perfect % ${q(med((r) => (100 * r.perfects) / Math.max(1, r.hops)))} · bonks ${q(med((r) => r.bonks))} · mult ${(runs.reduce((n, r) => n + r.mult, 0) / runs.length).toFixed(2)}`,
    );
    out.push(
      '   fell in world: ' +
        Array.from({ length: 9 }, (_, w) => runs.filter((r) => r.world === w).length).join(' ') +
        ' · by: ' +
        JSON.stringify(runs.reduce((o, r) => ({ ...o, [r.lastKind]: (o[r.lastKind] ?? 0) + 1 }), {} as Record<string, number>)),
    );
  }
  writeFileSync(process.env.OUT ?? 'jump-tune.txt', out.join('\n') + '\n');
});
