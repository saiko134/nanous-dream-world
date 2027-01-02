import { describe, expect, it } from 'vitest';
import { COURSES } from '../src/games/pawgolf/courses';
import { BALL, build, newBall, play, shoot, step, DT, type Ball, type Course } from '../src/games/pawgolf/physics';

const A = 90;
const Q = 14;
/** every shot from here; stops when `good` says so */
function search(c: Course, from: Ball, good: (b: Ball) => boolean) {
  const next = new Map<string, Ball>();
  for (let a = 0; a < A; a++)
    for (let q = 1; q <= Q; q++) {
      const b = play(c, { ...from, t: from.t + 0.7, mark: [0, 0, 0] }, (a / A) * Math.PI * 2, q / Q);
      if (good(b)) return { found: true, next };
      if (b.state !== 'rest') continue;
      const k = `${Math.round(b.x / 0.7)},${Math.round(b.z / 0.7)},${b.fish}`;
      if (!next.has(k)) next.set(k, b);
    }
  return { found: false, next };
}
function solve(c: Course, good: (b: Ball) => boolean, most: number) {
  let now = [newBall(c)];
  for (let n = 1; n <= most; n++) {
    const next = new Map<string, Ball>();
    // the nearest to the basket first, those with the fish before the others
    now.sort((p, q) => Number(q.fish) - Number(p.fish) || Math.hypot(p.x - c.def.hole[0], p.z - c.def.hole[1]) - Math.hypot(q.x - c.def.hole[0], q.z - c.def.hole[1]));
    for (const b of now.slice(0, 40)) {
      const r = search(c, b, good);
      if (r.found) return n;
      r.next.forEach((v, k) => next.has(k) || next.set(k, v));
    }
    now = [...next.values()];
  }
  return 99;
}

describe('dudley golf', () => {
  it.each(COURSES.map((d, i) => [i + 1, d] as const))('course %i can be perfect: within the goal and with the fish', (_n, def) => {
    const c = build(def);
    expect(c.field(...(def.tee as [number, number]))).toBeLessThan(-BALL);
    expect(c.field(...(def.hole as [number, number]))).toBeLessThan(-0.55);
    // nothing stands on the basket, the tee or the fish
    for (const [x, z, r = 0.34] of [...(def.buttons ?? []), ...(def.spools ?? [])]) for (const p of [def.tee, def.hole]) expect(Math.hypot(x - p[0], z - p[1])).toBeGreaterThan(r + 0.55);
    expect(solve(c, (b) => b.state === 'in' && b.fish, def.par)).toBeLessThanOrEqual(def.par);
  }, 60_000);

  it('every shot ends, on the land, in the basket or next to it, never inside a wall', () => {
    for (const def of COURSES) {
      const c = build(def);
      for (let a = 0; a < 40; a++)
        for (const q of [0.15, 0.6, 1]) {
          const b = play(c, newBall(c), a * 0.157, q);
          expect(['rest', 'in', 'lost']).toContain(b.state);
          if (b.state === 'rest') expect(c.field(b.x, b.z)).toBeLessThan(-BALL * 0.5);
          expect(b.since).toBeLessThan(16);
        }
    }
  }, 60_000);

  it('the same shot always goes the same way, and a harder one further', () => {
    const c = build(COURSES[0]);
    const one = play(c, newBall(c), 1.5, 0.3);
    expect(play(c, newBall(c), 1.5, 0.3)).toEqual(one);
    expect(play(c, newBall(c), 1.5, 0.45).z).toBeLessThan(one.z);
  });

  it('a ball that is too fast jumps over the basket', () => {
    const c = build(COURSES[0]);
    const b = newBall(c, [0, -2.6]);
    const seen: string[] = [];
    shoot(c, b, Math.PI / 2, 1);
    for (let t = 0; t < 0.25; t += DT) step(c, b, (w) => seen.push(w));
    expect(seen).toContain('skip');
    expect(b.state).toBe('roll');
  });
});
