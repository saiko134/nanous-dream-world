import { describe, expect, it } from 'vitest';
import { beachRun, gardenRun, jettyRun, marketRun, streetRun } from '../src/campaign/run/level';
import { Sim, plan, type Happening, type Level } from '../src/campaign/run/sim';

/** plays a level the way a careful player would */
function playThrough(l: Level) {
  const s = new Sim(l);
  const seen: Record<string, number> = {};
  const falls: number[] = [];
  const bumps: number[] = [];
  const say = (h: Happening) => {
    seen[h.e] = (seen[h.e] ?? 0) + 1;
    if (h.e === 'fall') falls.push(Math.round(s.x));
    if (h.e === 'bump') bumps.push(Math.round(s.x));
  };
  let free = 0;
  for (let i = 0; i < 60 * 150 && !s.over && falls.length < 6; i++) {
    if (i % 4 === 0) {
      const p = plan(s);
      if (p === 'letgo') s.release();
      if (p === 'hold' || p === 'tap') {
        s.press();
        free = p === 'tap' ? 4 : 0;
      }
    }
    if (free && !--free) s.release();
    s.step(1 / 60, say);
  }
  return { s, seen, falls, bumps };
}
describe('running and jumping', () => {
  it.each([['garden', gardenRun], ['jetty', jettyRun], ['street', streetRun], ['market', marketRun], ['beach', beachRun]] as const)(
    'the %s can be run without falling, with nearly everything in it',
    (name, make) => {
      const l = make();
      const { s, seen, falls, bumps } = playThrough(l);
      if (process.env.SEE) console.log(name, JSON.stringify({ sec: Math.round(s.t), long: Math.round(l.end), falls, bumps, seen, bits: l.bits.length, stars: [...s.gotStar] }));
      expect(falls).toEqual([]);
      expect(s.over).toBe(true);
      expect(l.stars).toHaveLength(3);
      expect(seen.bit / l.bits.length).toBeGreaterThan(0.6);
    },
    60000,
  );
});
