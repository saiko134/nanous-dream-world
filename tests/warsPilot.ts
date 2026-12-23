/** A pilot for tests and for tuning Dream Wars: dodges what it sees coming and flies under what it wants to hit. */
import { W, World } from '../src/games/dreamwars/world';
import { mulberry32 } from '../src/core/util';

export interface PilotSkill {
  /** how often it decides where to go (seconds) */
  think: number;
  /** how far ahead it looks (seconds) */
  ahead: number;
  /** how sloppy its finger is (units) */
  shake: number;
  /** how fast its finger moves (units per second) */
  speed: number;
}
export const SKILLS: Record<'child' | 'casual' | 'good', PilotSkill> = {
  child: { think: 0.42, ahead: 0.35, shake: 26, speed: 330 },
  casual: { think: 0.26, ahead: 0.55, shake: 14, speed: 460 },
  good: { think: 0.12, ahead: 0.8, shake: 5, speed: 720 },
};

export function flight(seed: number, skill: PilotSkill, maxSeconds = 900, watch?: (w: World, dt: number) => void) {
  const w = new World(760, seed);
  const r = mulberry32(seed + 99);
  let to = { x: W / 2, y: 640 };
  let goal = { ...to };
  let next = 0;
  const dt = 1 / 60;
  while (!w.over && w.t < maxSeconds) {
    if (w.t >= next) {
      next = w.t + skill.think * (0.7 + r() * 0.6);
      let best = -1e9;
      for (let i = 0; i < 22; i++) {
        const x = i === 0 ? w.pilot.x : 20 + r() * (W - 40);
        const y = i === 0 ? w.pilot.y : 520 + r() * 190;
        let s = -Math.hypot(x - w.pilot.x, y - w.pilot.y) * 0.05 - Math.abs(y - 640) * 0.03;
        const time = Math.min(skill.ahead, Math.hypot(x - w.pilot.x, y - w.pilot.y) / skill.speed + 0.12);
        const danger = (ox: number, oy: number, vx: number, vy: number, rr: number) => {
          for (const k of [time * 0.5, time, time + 0.25]) {
            const px = w.pilot.x + (x - w.pilot.x) * Math.min(1, k / Math.max(0.05, time));
            const py = w.pilot.y + (y - w.pilot.y) * Math.min(1, k / Math.max(0.05, time));
            const d = Math.hypot(ox + vx * k - px, oy + vy * k - py) - rr - 9;
            if (d < 26) s -= (26 - d) * 3;
          }
        };
        for (const f of w.foes) if (f.kind !== 'crate') danger(f.x, f.y, f.vx, f.vy || 60, f.r);
        for (const q of w.shots) danger(q.x, q.y, q.vx, q.vy, q.r);
        for (const q of w.warns) danger(q.x, y, 0, 0, 16);
        // a column that is lit up: out of there before it strikes
        for (const q of w.beams) {
          if (q.wait > skill.ahead + 0.5) continue;
          for (const k of [time * 0.5, time, time + 0.3, time + 0.6]) {
            const px = w.pilot.x + (x - w.pilot.x) * Math.min(1, k / Math.max(0.05, time));
            const d = Math.abs(q.x + q.vx * Math.max(0, k - Math.max(0, q.wait)) - px) - q.w - 7;
            if (d < 16) s -= (16 - d) * 4;
          }
        }
        for (const d of w.drops) if (d.kind !== 'dust') s += Math.max(0, 60 - Math.hypot(d.x - x, d.y + 60 * time - y)) * 0.5;
        let aim = 0;
        for (const f of w.foes) if (f.y > 0 && f.y < y - 40) aim = Math.max(aim, 26 - Math.abs(f.x - x) * 0.4);
        s += aim;
        if (s > best) {
          best = s;
          goal = { x, y };
        }
      }
      goal = { x: goal.x + (r() - 0.5) * 2 * skill.shake, y: goal.y + (r() - 0.5) * 2 * skill.shake };
    }
    const d = Math.hypot(goal.x - to.x, goal.y - to.y);
    const k = d > 0 ? Math.min(1, (skill.speed * dt) / d) : 0;
    to = { x: to.x + (goal.x - to.x) * k, y: to.y + (goal.y - to.y) * k };
    if (w.meter >= 1 && (w.boss || w.foes.length > 9)) w.roarNow();
    if (w.offer) w.choose(w.offer[0]);
    w.step(dt, to);
    watch?.(w, dt);
    w.events.length = 0;
  }
  return w;
}
