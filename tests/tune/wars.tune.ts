/** How long do children, casual players and good players stay in the air, and what do they score? */
import { test } from 'vitest';
import { appendFileSync, writeFileSync } from 'node:fs';
import { SKILLS, flight } from '../warsPilot';

const OUT = process.env.OUT ?? 'tune.txt';
test('dream wars', () => {
  writeFileSync(OUT, '');
  for (const [name, skill] of Object.entries(SKILLS)) {
    const runs = Array.from({ length: Number(process.env.RUNS ?? 24) }, (_, i) => {
      let hurt = 0;
      let foes = 0;
      let weapon = 0;
      let meows = 0;
      const boss: number[] = [];
      const w = flight(i * 7 + 1, skill, 700, (g) => {
        foes = Math.max(foes, g.foes.length + g.shots.length);
        weapon += g.pilot.weapon / 60;
        for (const e of g.events)
          if (e.e === 'ouch') hurt++;
          else if (e.e === 'meow') meows++;
        if (g.boss) boss[g.bosses] = (boss[g.bosses] ?? 0) + 1 / 60;
      });
      return { t: w.t, score: w.score, wave: w.wave, bosses: w.bosses, foes, weapon: weapon / w.t, first: boss[0] ?? 0, later: boss[3] ?? 0, hurt, meows };
    });
    const mid = (k: keyof (typeof runs)[0]) => runs.map((r) => r[k]).sort((a, b) => a - b);
    const q = (k: keyof (typeof runs)[0], d = 0) => [0.1, 0.5, 0.9].map((p) => mid(k)[Math.floor(p * (runs.length - 1))].toFixed(d)).join('/');
    appendFileSync(OUT, `${name.padEnd(7)} seconds ${q('t')}  score ${q('score')}  per min ${(runs.reduce((n, r) => n + r.score, 0) / (runs.reduce((n, r) => n + r.t, 0) / 60)).toFixed(0)}  wave ${q('wave')}  bosses ${q('bosses')}  weapon ${q('weapon', 1)}  boss1 ${q('first')}s boss4 ${q('later')}s  most ${q('foes')}  meows ${q('meows')}\n`);
  }
}, 120_000);
