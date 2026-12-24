/** A stand-in for a player: looks at the steps he can reach and steers there, with human delay and human aim. */
import { apart, GRAVITY, HOP, W, World, type Pad } from '../src/games/dudleyjump/world';

export interface Skill {
  /** seconds before he reacts to a hop */
  delay: number;
  /** how far off the middle he lands (units) */
  aim: number;
  /** how fast his finger moves (units a second) */
  speed: number;
  /** how often he does not look at all */
  blind: number;
  /** how often he shoots at a nightmare that is in the way */
  shoots: number;
}
export const PILOTS: Record<string, Skill> = {
  child: { delay: 0.36, aim: 32, speed: 320, blind: 0.09, shoots: 0.2 },
  casual: { delay: 0.25, aim: 24, speed: 420, blind: 0.045, shoots: 0.5 },
  good: { delay: 0.16, aim: 15, speed: 580, blind: 0.015, shoots: 0.8 },
};

export function play(rnd: () => number, skill: Skill, limit: number, h = 780) {
  const w = new World(h, rnd);
  let to = w.hero.x;
  let goal: Pad | null = null;
  let off = 0;
  let think = 0;
  let hops = 0;
  let rushes = 0;
  let bonks = 0;
  let mult = 0;
  let n = 0;
  let lastKind = '';
  const dt = 1 / 60;
  const gauss = () => rnd() + rnd() + rnd() - 1.5;
  while (!w.over && w.t < limit) {
    think -= dt;
    const me = w.hero;
    if (think <= 0) {
      think = 0.16 + skill.delay * 0.4;
      const roof = me.y + (me.vy > 0 ? (me.vy * me.vy) / (2 * GRAVITY) : 0);
      const ok = (p: Pad) => {
        if (p.gone >= 0 || p.kind === 'mist' || p.solid < 0.5 || p.y > roof - 8 || p.y < w.cam + 4) return false;
        const fall = Math.sqrt(Math.max(0, (2 * (roof - p.y)) / GRAVITY));
        const t = Math.max(0, me.vy) / GRAVITY + fall;
        return Math.abs(apart(p.x, me.x)) < Math.max(20, (t - 0.1) * skill.speed * 0.8);
      };
      const list = w.pads.filter(ok).sort((a, b) => b.y - a.y);
      let best = list[0] ?? null;
      // a step with a spring close by is worth the trouble
      const spring = list.find((p) => p.extra && best && p.y > best.y - 90);
      if (spring) best = spring;
      if (best && rnd() < skill.blind) best = list[Math.floor(rnd() * list.length)];
      if (best !== goal) {
        goal = best;
        off = gauss() * skill.aim * 1.25;
      }
      const foe = w.foes.find((f) => f.y > me.y && f.y < me.y + 260 && Math.abs(apart(f.x, me.x)) < 90);
      if (foe && rnd() < skill.shoots) w.shoot();
    }
    if (goal && !me.flight) {
      const aim = goal.x + (goal.extra === 'spring' ? goal.ex : 0) + off;
      const d = apart(aim, to);
      to += Math.sign(d) * Math.min(Math.abs(d), skill.speed * dt);
    }
    w.advance(dt, to);
    for (const e of w.events) {
      if (e.k === 'hop') {
        hops++;
        lastKind = e.pad.kind;
        think = Math.min(think, skill.delay);
      }
      if (e.k === 'fly' && e.kind === 'rush') rushes++;
      if (e.k === 'bonk') {
        bonks++;
        lastKind = 'bonk';
      }
    }
    w.events.length = 0;
    mult += w.mult;
    n++;
  }
  return { t: w.t, metres: w.metres, score: w.score, world: w.world, hops, perfects: w.perfects, rushes, bonks, mult: mult / n, lastKind, w };
}
export { HOP, W };
