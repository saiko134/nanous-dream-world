/** An endless game may not be a shortcut to the top of the leaderboard, and not a waste of time either. */
import { expect, test } from 'vitest';
import { POINTS_PER_TROPHY } from '../src/config/rewards';
import { mulberry32 } from '../src/core/util';
import { PILOTS, play } from './jumpPilot';
import { SKILLS, flight } from './warsPilot';

/** roughly what people score in Dream Blocks (worked out from the totals of real players) */
const BLOCKS_PER_MIN = 310;
const perMin = (runs: { score: number; t: number }[]) => runs.reduce((n, r) => n + r.score, 0) / (runs.reduce((n, r) => n + r.t, 0) / 60);

/** what the owner asked for: Dream Blocks a bit calmer than the other two */
const WANTED = { dreamblocks: [16, 21], dreamwars: [21, 31], dudleyjump: [21, 32] } as const;

test('every endless game gives as many trophies a minute as it should', () => {
  const seeds = Array.from({ length: 8 }, (_, i) => i * 9 + 4);
  const wars = perMin(seeds.flatMap((s) => [flight(s, SKILLS.child, 400), flight(s, SKILLS.casual, 400)]));
  const jump = perMin(seeds.flatMap((s) => [play(mulberry32(s), PILOTS.child, 300), play(mulberry32(s + 1), PILOTS.casual, 300)]));
  const pace = { dreamblocks: BLOCKS_PER_MIN / POINTS_PER_TROPHY.dreamblocks, dreamwars: wars / POINTS_PER_TROPHY.dreamwars, dudleyjump: jump / POINTS_PER_TROPHY.dudleyjump };
  if (process.env.SHOW) console.log(JSON.stringify(pace));
  for (const game of Object.keys(WANTED) as (keyof typeof WANTED)[]) {
    expect(pace[game], game).toBeGreaterThan(WANTED[game][0]);
    expect(pace[game], game).toBeLessThan(WANTED[game][1]);
  }
});
