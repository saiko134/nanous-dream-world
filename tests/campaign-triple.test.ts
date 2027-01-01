import { describe, expect, it } from 'vitest';
import { JOBS } from '../src/campaign/triple/jobs';
import { Shelf, best, deal, free, type DealJob } from '../src/campaign/triple/rules';

describe('three the same', () => {
  for (const [name, job] of Object.entries(JOBS) as [string, DealJob][])
    it(`${name} can be emptied`, () => {
      const { lies, order } = deal(job);
      expect(lies.length).toBe(job.sets * 3 + job.specials.length);
      const count: Record<string, number> = {};
      for (const q of lies) count[q.kind] = (count[q.kind] ?? 0) + 1;
      for (const [k, n] of Object.entries(count)) expect([k, job.specials.includes(k) ? n === 1 || n % 3 === 1 : n % 3 === 0]).toEqual([k, true]);
      // the order it was made in always fits
      for (const way of ['order', 'best'] as const) {
        const there = lies.map(() => true);
        const shelf = new Shelf((i) => lies[i].kind);
        let most = 0;
        let taps = 0;
        for (let n = 0; n < lies.length; n++) {
          const i = way === 'order' ? order[n] : best(lies, there, shelf);
          expect(free(lies, there, i)).toBe(true);
          there[i] = false;
          taps++;
          if (!lies[i].special) shelf.add(i);
          most = Math.max(most, shelf.on.length);
          expect(shelf.full, `${way} ${taps}`).toBe(false);
        }
        expect(shelf.on.length).toBe(0);
      }
    });
});
