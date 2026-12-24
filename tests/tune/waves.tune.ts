/** The stretches between the bosses: how full, how dangerous and how quiet is every wave? (ONLY=good RUNS=12) */
import { test } from 'vitest';
import { appendFileSync } from 'node:fs';
import { SKILLS, flight } from '../warsPilot';

const OUT = process.env.OUT ?? 'waves.txt';
test('waves', () => {
  for (const [name, skill] of Object.entries(SKILLS)) {
    if (process.env.ONLY && process.env.ONLY !== name) continue;
    const by: { t: number; hits: number; quiet: number; foes: number; close: number; weapon: number; hearts: number; ttk: number; kills: number; runs: Set<number> }[] = [];
    const runs = Number(process.env.RUNS ?? 12);
    let time = 0;
    const ends: number[] = [];
    for (let i = 0; i < runs; i++) {
      const born = new Map<number, number>();
      const w = flight(i * 7 + 1, skill, 600, (g, dt) => {
        if (g.boss) return;
        const q = (by[g.wave] ??= { t: 0, hits: 0, quiet: 0, foes: 0, close: 0, weapon: 0, hearts: 0, ttk: 0, kills: 0, runs: new Set() });
        q.runs.add(i);
        q.t += dt;
        const near = g.foes.filter((f) => f.kind !== 'crate' && f.y > 0);
        for (const f of near) if (!born.has(f.id)) born.set(f.id, g.t);
        q.foes += near.length * dt;
        q.weapon += g.pilot.weapon * dt;
        q.hearts += g.pilot.hearts * dt;
        if (near.length + g.shots.length <= 1) q.quiet += dt;
        const p = g.pilot;
        if (near.some((f) => Math.hypot(f.x - p.x, f.y - p.y) < f.r + 95) || g.shots.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < 90)) q.close += dt;
        for (const e of g.events) {
          if (e.e === 'ouch') q.hits++;
          if (e.e === 'pop' && born.has(e.foe.id)) {
            q.kills++;
            q.ttk += g.t - born.get(e.foe.id)!;
          }
        }
      });
      time += w.t;
      ends.push(w.score);
    }
    ends.sort((a, b) => a - b);
    let s = `${name}: mean ${(time / runs).toFixed(0)}s, score ${ends[Math.floor(runs * 0.1)]}/${ends[Math.floor(runs / 2)]}/${ends[Math.floor(runs * 0.9)]}\n wave runs  hits/min  quiet%  danger%  foes  gun  hearts  alive(s)\n`;
    by.forEach((q, n) => {
      if (n < 1 || n > 16) return;
      s += ` ${String(n).padStart(3)} ${String(q.runs.size).padStart(4)}  ${((q.hits / q.t) * 60).toFixed(1).padStart(6)}  ${((q.quiet / q.t) * 100).toFixed(0).padStart(5)}  ${((q.close / q.t) * 100).toFixed(0).padStart(5)}  ${(q.foes / q.t).toFixed(1).padStart(5)}  ${(q.weapon / q.t).toFixed(1)}  ${(q.hearts / q.t).toFixed(1)}  ${(q.ttk / Math.max(1, q.kills)).toFixed(2)}\n`;
    });
    appendFileSync(OUT, s);
  }
}, 120_000);
