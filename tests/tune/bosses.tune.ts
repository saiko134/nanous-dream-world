/** Every boss on his own: how long does he last, and how often does he hit? */
import { test } from 'vitest';
import { appendFileSync, writeFileSync } from 'node:fs';
import { BOSSES } from '../../src/games/dreamwars/world';
import { SKILLS, flight } from '../warsPilot';

const OUT = process.env.OUT ?? 'bosses.txt';
test('bosses', () => {
  writeFileSync(OUT, '');
  for (const name of ['child', 'casual', 'good'] as const) {
    const sum = BOSSES.map(() => ({ n: 0, t: 0, hurt: 0 }));
    const acts: Record<string, number> = {};
    for (let i = 0; i < Number(process.env.RUNS ?? 40); i++) {
      let last = -1;
      let act = '';
      flight(i * 13 + 5, SKILLS[name], 420, (g) => {
        g.pilot.hearts = Math.max(g.pilot.hearts, 2); // he goes on, whatever happens
        const b = g.boss;
        if (!b) return void (last = -1);
        if (last !== b.id) sum[b.skin].n++;
        last = b.id;
        sum[b.skin].t += 1 / 60;
        if (b.act === 'one' || b.act === 'two' || b.act === 'big') act = `${BOSSES[b.skin]} ${b.act}`;
        for (const e of g.events) if (e.e === 'ouch') ((sum[b.skin].hurt++), (acts[act] = (acts[act] ?? 0) + 1));
      });
    }
    appendFileSync(OUT, `${name}\n` + BOSSES.map((k, i) => `  ${k.padEnd(9)} ${String(sum[i].n).padStart(3)}x  ${(sum[i].t / sum[i].n).toFixed(1)}s  hits ${(sum[i].hurt / sum[i].n).toFixed(2)}  (${['one', 'two', 'big'].map((a) => `${a} ${((acts[`${k} ${a}`] ?? 0) / sum[i].n).toFixed(2)}`).join(', ')})`).join('\n') + '\n');
  }
}, 120_000);
