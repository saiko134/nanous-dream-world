/**
 * Chooses the jumble of every Color Sort level and works out its move goal.
 *   npx vitest run --config tests/tune/vitest.config.ts sort                 shows how hard the levels are now
 *   UPDATE_SORT=1 npx vitest run --config tests/tune/vitest.config.ts sort   chooses again and writes pars.ts
 * FROM and TO (level indexes) do only a part of the levels and leave the others
 * alone, LIST=63,91 (level numbers) only those; with PICKS=<file> the choice goes to that file, so parts can run side by side.
 */
import { test } from 'vitest';
import { writeFileSync } from 'node:fs';
import { mix, recipe, SORT_COUNT } from '../../src/games/colorsort/levels';
import { asTubes } from '../../src/games/colorsort/logic';
import { PARS, SEEDS } from '../../src/games/colorsort/pars';
import { solve } from '../../src/games/colorsort/solver';
import { mulberry32 } from '../../src/core/util';
import { careless } from '../sortPlayer';

const OUT = process.env.OUT ?? 'tune.txt';
const NEW = !!process.env.UPDATE_SORT;
const FROM = Number(process.env.FROM ?? 0);
const TO = Number(process.env.TO ?? SORT_COUNT);
const LIST = process.env.LIST?.split(',').map((n) => Number(n) - 1);
/** how often the careless player should make it at the first go */
const wish = (i: number) => {
  const w = Math.floor(i / 25);
  const k = i % 25;
  if (i < 3) return 1;
  // from level 61 on it goes up and down a little, but no longer up (asked for by the players)
  if (i >= 60) return recipe(i).art >= 0 ? 0.8 : [0.62, 0.72, 0.58, 0.66, 0.85][k % 5];
  const [from, to] = [
    [0.9, 0.6],
    [0.66, 0.44],
    [0.52, 0.45],
  ][w];
  // now and then an easier one to catch your breath
  return from + (to - from) * (k / 24) + (k % 5 === 4 && k < 24 ? 0.1 : 0);
};
const luck = (i: number, seed: number, tries: number) => {
  const defs = mix(i, seed);
  const r = mulberry32(i * 31 + seed);
  let n = 0;
  for (let t = 0; t < tries; t++) if (careless(defs, r).won) n++;
  return n / tries;
};

test('color sort', () => {
  const seeds: number[] = [];
  const pars: number[] = [];
  const rows: string[] = [];
  const sums = Array<number>(SORT_COUNT / 25).fill(0);
  for (let i = 0; i < SORT_COUNT; i++) {
    if (i < FROM || i >= TO || (LIST && !LIST.includes(i))) {
      seeds.push(SEEDS[i] ?? 0);
      pars.push(PARS[i] ?? 99);
      continue;
    }
    const want = wish(i);
    let pick = SEEDS[i] ?? 0;
    if (NEW) {
      let best = 9;
      for (let s = 0; s < (LIST ? 120 : 40); s++) {
        let off = Math.abs(luck(i, s, LIST ? 60 : 30) - want);
        if (off >= best) continue;
        const way = solve(asTubes(mix(i, s)), 4000, 1.6).moves;
        if (!way) continue;
        // not too long either: a level takes a few minutes, no more
        if (i >= 60) off += Math.max(0, way.length - 30) * 0.03;
        if (off >= best) continue;
        best = off;
        pick = s;
        if (off < 0.02) break;
      }
    }
    const start = asTubes(mix(i, pick));
    const found = [solve(start, 9000, 1).moves, solve(start, 9000, 1.25).moves, solve(start, 9000, 1.7).moves].filter((m) => m !== null);
    const short = Math.min(...found.map((m) => m.length));
    const p = luck(i, pick, 120);
    sums[Math.floor(i / 25)] += p / 25;
    seeds.push(pick);
    // on the plateau the way a hint takes is good enough as well
    const relaxed = i >= 60 ? (solve(start, 60_000, 1.3).moves?.length ?? 0) : 0;
    pars.push(Math.max(relaxed, short + Math.max(1, Math.round(short * 0.12))));
    const r = recipe(i);
    rows.push(
      `${String(i + 1).padStart(3)} ${r.colors}${r.material[0]} ${r.spare.padEnd(4)} ${r.secret ? `x${r.secret}` : '  '} seed ${String(pick).padStart(2)}  best ${String(short).padStart(2)}  goal ${String(pars[i]).padStart(2)}  first go ${(p * 100).toFixed(0).padStart(3)}% (wish ${(want * 100).toFixed(0)}%)`,
    );
  }
  writeFileSync(OUT, `worlds: ${sums.map((s) => `${(s * 100).toFixed(0)}%`).join(' ')}\n${rows.join('\n')}\n`);
  if (!NEW) return;
  if (process.env.PICKS) return writeFileSync(process.env.PICKS, JSON.stringify({ from: FROM, seeds: seeds.slice(FROM, TO), pars: pars.slice(FROM, TO) }));
  const lines = (l: number[]) => Array.from({ length: Math.ceil(l.length / 25) }, (_, k) => `  ${l.slice(k * 25, k * 25 + 25).join(', ')},`).join('\n');
  writeFileSync(
    'src/games/colorsort/pars.ts',
    `/** Generated: UPDATE_SORT=1 npx vitest run --config tests/tune/vitest.config.ts sort */\n\n/** Which jumble a level uses: one that can be solved and is about as hard as it should be. */\nexport const SEEDS: number[] = [\n${lines(seeds)}\n];\n\n/** Move goal per level: the shortest way that was found, and a little room. */\nexport const PARS: number[] = [\n${lines(pars)}\n];\n`,
  );
}, 600_000);
