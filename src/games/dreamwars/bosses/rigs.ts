/**
 * How the bosses hang together and how they move. A rig gets the parts of its
 * boss (parts.ts) and hangs them where they belong at this very moment: breathing,
 * waving, staring at Duddley, opening its mouth. The same rigs draw the boss in
 * the sky and his portrait on the screen.
 *
 * Places are in units of the model: 0,0 is the middle of the boss, y goes up.
 */
import type { LightName } from '../art';
import type { Ink } from '../batch';
import type { BossKind, Trick } from '../world';

export type BossAct = 'enter' | 'move' | 'rage' | Trick;
/** everything a rig wants to know */
export interface Pose {
  /** a clock that never jumps */
  t: number;
  act: BossAct;
  /** getting ready for a trick: 0 → 1 */
  wind: number;
  /** in the middle of a trick: 0 → 1 (soft) */
  go: number;
  /** just threw something: 1 → 0 */
  kick: number;
  /** which side throws: -1 or 1 */
  side: number;
  /** how angry: 0..1 */
  rage: number;
  /** just been hit: 1 → 0 */
  hit: number;
  /** where Duddley is: -1..1 */
  lx: number;
  ly: number;
  /** how fast he moves to the side */
  vx: number;
  /** dazed: he is going down */
  down: number;
}
/** hang a part (or a light) somewhere; angles go anticlockwise */
export interface Hang {
  (part: string, x: number, y: number, rot?: number, sx?: number, sy?: number, ink?: Ink): void;
  light(name: LightName, x: number, y: number, sx: number, sy: number, ink: Ink): void;
}

const { sin, cos, PI, abs, atan2, max } = Math;
const rainbow = (h: number): [number, number, number] => [0.5 + 0.5 * cos(h), 0.5 + 0.5 * cos(h - 2.1), 0.5 + 0.5 * cos(h + 2.1)];

/** an eye that follows Duddley, spins when he is dazed, and blinks now and then */
function gaze(h: Hang, p: Pose, x: number, y: number, room: number, name = 'eye', s = 1) {
  if (p.down > 0.02) {
    const a = p.t * 13 * Math.sign(x || 1);
    h(name, x + cos(a) * room, y + sin(a) * room, a, s * 0.8, s * 0.8);
    return;
  }
  const dart = sin(p.t * 0.9) > 0.94 ? 0.5 : 1;
  h(name, x + p.lx * room * dart, y + p.ly * room * 0.8, 0, s * (1 - p.rage * 0.1 + p.wind * 0.12), s * (1 - p.rage * 0.1 + p.wind * 0.12));
}
/** closes for a moment every few seconds: 1 = open */
const blink = (t: number, off = 0) => {
  const u = (t * 0.31 + off) % 1;
  return u > 0.96 ? abs((u - 0.98) / 0.02) : 1;
};

/** a chain of parts along a bend, each one a little further */
function chain(n: number, x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, each: (x: number, y: number, dir: number, u: number, i: number) => void) {
  let px = x0;
  let py = y0;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const v = 1 - u;
    const x = v * v * x0 + 2 * v * u * x1 + u * u * x2;
    const y = v * v * y0 + 2 * v * u * y1 + u * u * y2;
    each(x, y, atan2(y - py, x - px), u, i);
    px = x;
    py = y;
  }
}

type Rig = (h: Hang, p: Pose) => void;

const vacuum: Rig = (h, p) => {
  const { t } = p;
  const suck = p.act === 'one' ? p.go : 0;
  const open = max(p.wind, p.go * (0.75 + 0.25 * sin(t * 22)), p.act === 'enter' || p.act === 'rage' ? 0.9 : 0, 0.16 + 0.1 * sin(t * 2.2));
  for (const k of [-1, 1]) h('wheel', k * 0.62, -0.98 + sin(t * 9 + k) * 0.015, -t * (2.4 + p.go * 6) * k, 0.94, 0.94);
  // the hoses: they paddle, and reach forward when he sucks
  const arm = (k: number) => {
    const throwing = p.side === k ? p.kick : 0;
    const hx = k * (1.42 - suck * 0.35 + sin(t * 1.7 + k) * 0.09 + throwing * 0.16);
    const hy = -0.5 + sin(t * 2.3 + k * 1.4) * 0.13 + p.wind * 0.75 - throwing * 0.5 - suck * 0.35 + p.rage * 0.1;
    chain(9, k * 1.06, 0.02, k * (1.75 + sin(t * 2 + k) * 0.07), 0.32 + p.wind * 0.3, hx, hy + 0.12, (x, y, a, u) =>
      h('seg', x, y, a - PI / 2, 0.86 + 0.14 * sin(u * 9 - t * 7) * 0.5 - u * 0.08, 0.95),
    );
    h('claw', hx, hy, k * (0.24 + p.wind * 1.1 - suck * 0.7 + sin(t * 2.1) * 0.07), 0.8, 0.8);
  };
  arm(-1);
  arm(1);
  h('body', 0, 0);
  // the tank bubbles
  h.light('glow', 0, 1.0, 1.35, 1.2, { a: 0.18 + p.go * 0.3 + p.rage * 0.12, add: 1, tint: p.rage > 0.5 ? [1, 0.45, 0.5] : [0.6, 0.95, 1] });
  h('fan', 0, -0.45, -t * (4 + p.go * 26 + p.wind * 14 + p.rage * 6), 0.86, 0.86);
  if (p.go > 0.1 || p.wind > 0.1) h.light('ring', 0, -0.45, 0.62 - ((t * 2.4) % 1) * 0.5, 0.62 - ((t * 2.4) % 1) * 0.5, { a: 0.5 * max(p.go, p.wind), add: 1, tint: [0.7, 0.95, 1] });
  const shut = 1 - open * 0.8;
  h('jawL', 0, -0.93, 0, 1.03, shut);
  h('jawU', 0, 0.03, 0, 1.03, shut);
  for (const k of [-1, 1]) {
    gaze(h, p, k * 0.42, 0.24, 0.08);
    if (p.rage > 0.3) h.light('glow', k * 0.42, 0.24, 0.75, 0.75, { a: 0.55 * p.rage, add: 1, tint: [1, 0.25, 0.3] });
    h('brow', k * 0.43, 0.54 - p.rage * 0.06 + p.wind * 0.08 + p.down * 0.1, k * (0.16 + p.rage * 0.24 - p.down * 0.5), 0.92, 0.95);
  }
};

const cucumber: Rig = (h, p) => {
  const { t } = p;
  const step = sin(t * 3.1);
  h('cape', 0, -0.02, sin(t * 1.3) * 0.05 - p.vx * 0.12, 1 + sin(t * 2.2) * 0.04 + p.rage * 0.05, 1 + cos(t * 2.9) * 0.02);
  // two gherkins stand guard
  for (const k of [-1, 1]) {
    const a = t * 1.1 + (k > 0 ? PI : 0);
    h('guard', k * 1.42 + sin(a * 1.7) * 0.09, 0.62 + sin(a * 2) * 0.14, sin(a * 2.4) * 0.16 + p.go * sin(t * 26) * 0.08, 0.92, 0.92 + sin(t * 24) * 0.03);
  }
  // the fork: over his shoulder, whirling, or pointing at you
  const spin = p.act === 'one' ? p.go : 0;
  const ra = -0.42 + step * 0.06 - p.wind * 1.7 - (p.act === 'big' ? p.kick * -1.6 : 0) - spin * 1.1;
  const hand = (k: number, a: number): [number, number] => {
    // the glove hangs at 0.06,-0.78 of the arm
    const gx = -0.06 * k;
    const gy = -0.78;
    return [k * 0.85 + gx * cos(a) - gy * sin(a), -0.32 + gx * sin(a) + gy * cos(a)];
  };
  const [fx, fy] = hand(1, -ra);
  h('fork', fx, fy, spin > 0.05 ? -t * 15 : p.act === 'two' ? -2.6 * max(p.wind, p.go) + p.kick * 0.25 : 0.16 - step * 0.05 - p.wind * 0.4);
  h('body', 0, 0, 0, 1, 1 + step * 0.008);
  // left arm: on his hip, or it gives the order
  const la = 0.5 - step * 0.05 + p.wind * 1.9 - p.go * 0.3 + p.rage * 0.2;
  h('arm', -0.85, -0.32, -la, 1, 1);
  h('arm', 0.85, -0.32, -ra, -1, 1);
  for (const k of [-1, 1]) {
    gaze(h, p, k * 0.3, 0.31, 0.07);
    h('brow', k * 0.3, 0.63 - p.rage * 0.06 + (k < 0 ? 0.03 : 0) + p.wind * 0.05, k * (0.2 + p.rage * 0.3 - p.down * 0.6), k, 1);
  }
  const shout = max(p.wind * 0.8, p.go * (0.6 + 0.4 * abs(sin(t * 11))), p.act === 'rage' || p.act === 'enter' ? 1 : 0, p.down);
  if (shout > 0.08) h('mouth', 0, -0.08, 0, 0.8 + shout * 0.35, 0.3 + shout * 0.85);
  h('stache', 0, 0.04 + shout * 0.06, sin(t * 5) * 0.03, 0.88, 0.88 + sin(t * 9) * 0.03 + shout * 0.12);
  h('cap', 0, 0.86 + max(0, sin(t * 3.1)) * 0.01 + p.kick * 0.04 + p.down * 0.12, -0.05 + p.vx * 0.06 + p.down * 0.25, 1.02, 1.02);
};

const moon: Rig = (h, p) => {
  const { t } = p;
  const ring = (front: boolean) => {
    for (let i = 0; i < 6; i++) {
      const a = t * (0.8 + p.rage * 0.8 + p.wind * 2) + (i / 6) * PI * 2;
      if (sin(a) < 0 !== front) continue;
      const x = cos(a) * 1.62;
      const y = -0.52 + sin(a) * 0.42;
      const s = 0.72 - sin(a) * 0.2;
      h.light('glow', x, y, s * 0.75, s * 0.75, { a: 0.4, add: 1, tint: [1, 0.85, 0.4] });
      h('star', x, y, sin(t * 2 + i) * 0.35, s, s);
    }
  };
  ring(false);
  if (p.act === 'big') h.light('glow', 0, -0.4, 4.2 + sin(t * 30) * 0.2, 4.2, { a: 0.5 * max(p.wind, p.go), add: 1, tint: [1, 0.92, 0.6] });
  h('body', 0, 0, -p.vx * 0.05);
  const open = max(p.wind, p.go * (p.act === 'big' ? 1 : 0.6 + 0.4 * abs(sin(t * 9))), p.act === 'rage' || p.act === 'enter' ? 1 : 0, p.down * 0.8);
  // he yawns when nobody minds
  const yawn = p.act === 'move' && p.rage < 0.3 ? max(0, sin(t * 0.9) - 0.8) * 5 : 0;
  const m = max(open, yawn);
  if (m > 0.12) h('open', 0, -0.6 - m * 0.05, sin(t * 21) * 0.02 * p.go, 0.72 + m * 0.36, 0.3 + m * 0.85);
  else h('shut', 0, -0.6, sin(t * 1.3) * 0.03);
  for (const k of [-1, 1]) {
    gaze(h, p, k * 0.36, 0.005, 0.08);
    if (p.act === 'big' && p.go > 0.1) h.light('glow', k * 0.36, 0.01, 0.95, 0.95, { a: 0.8 * p.go, add: 1, tint: [1, 0.95, 0.6] });
    // heavy eyelids: half asleep until somebody makes him angry
    const lid = 0.92 - p.rage * 0.35 - p.wind * 0.3 + (1 - blink(t)) * 0.7 - p.down * 0.4 + yawn * 0.5;
    h('lid', k * 0.36, 0.03 + (1 - blink(t)) * -0.06, k * (0.12 + p.rage * 0.3 - p.down * 0.4), 1, lid);
  }
  const sway = sin(t * 1.9) * 0.12 - p.vx * 0.35;
  h('cap', 0, 0.52 + p.kick * 0.03 + p.down * 0.12, 0.04 + p.down * 0.2);
  h('tip', 0.62, 1.06, 0.34 + sway, 1, 1);
  for (const k of [-1, 1]) h('lamp', k * 0.98, 0.3, sway * 1.4 + k * 0.05, 0.95, 0.95);
  // fists of cloud: they drum, clap and point
  for (const k of [-1, 1]) {
    const clap = p.act === 'two' ? max(p.wind, p.go * abs(sin(t * 10))) : 0;
    h(
      'hand',
      k * (1.34 - clap * 0.5 + p.wind * 0.12),
      -0.34 + sin(t * 2.4 + k) * 0.09 + p.wind * 0.72 - p.kick * 0.4 - clap * 0.2,
      k * (sin(t * 2.4) * 0.12 + p.wind * 0.4),
      k * (1 + clap * 0.1),
      1 + clap * 0.1,
    );
  }
  ring(true);
};

const woof: Rig = (h, p) => {
  const { t } = p;
  const bark = p.act === 'big' ? p.kick : 0;
  const lift = sin(t * 2.6) * 0.02;
  h('flag', -0.92, 0.0, 0.16 + sin(t * 3) * 0.03, -1 - sin(t * 7) * 0.07, 1);
  for (const k of [-1, 1]) {
    h('pod', k * 0.98, -0.52 + sin(t * 5 + k) * 0.012, 0, k, 1);
    // the propellers
    const r = 0.62 + p.rage * 0.1;
    h.light('prop', k * 1.66, -0.16, r * 1.75, r * 1.3, { a: 0.75 });
    h.light('streak', k * 1.66, -0.16, 1.1, 0.1 + abs(sin(t * 60)) * 0.62, { a: 0.7, rot: PI / 2 });
  }
  const bx = p.vx * 0.05;
  const by = 0.52 + lift * 1.6 + p.wind * 0.1 + bark * 0.12 + (p.act === 'rage' || p.act === 'enter' ? 0.14 : 0);
  const tilt = -p.vx * 0.09 + sin(t * 1.7) * 0.025 + (p.act === 'rage' ? sin(t * 44) * 0.05 : 0);
  for (const k of [-1, 1]) h('ear', k * 0.74 + bx, by + 0.52, k * (0.16 + sin(t * 3.2) * 0.05 + bark * 0.9 + p.wind * 0.3 + p.rage * 0.12) + tilt, k, 1);
  const open = max(p.wind * 0.35, p.go * 0.4 + bark * 0.9, p.act === 'rage' || p.act === 'enter' ? 0.8 + 0.2 * sin(t * 30) : 0, 0.12 + 0.06 * sin(t * 6), p.down * 0.7);
  h('jaw', bx, by - 0.4 - open * 0.27, tilt, 1.06, 0.85 + open * 0.4);
  h('head', bx, by, tilt, 1 + bark * 0.05, 1 + bark * 0.03);
  for (const k of [-1, 1]) {
    gaze(h, p, k * 0.36 + bx, by + 0.21, 0.065);
    h('brow', k * 0.36 + bx, by + 0.5 - p.rage * 0.08 + p.wind * 0.06, k * (0.24 + p.rage * 0.28 - p.down * 0.6) + tilt, k, 1);
  }
  h('hat', bx, by + 0.74 + bark * 0.12 + p.kick * 0.03 + p.down * 0.1, tilt * 1.4 - p.down * 0.3, 0.94, 0.94);
  h('ship', 0, -0.4 + lift, 0);
  // the guns jump back when they fire
  if (p.kick > 0.3 && p.act !== 'big') h.light('glow', p.side * 0.56, -1.6, 1.4 * p.kick, 1.4 * p.kick, { a: p.kick, add: 1, tint: [1, 0.85, 0.5] });
  for (const k of [-1, 1]) h('paw', k * 0.62, -0.2 + lift + p.wind * 0.1 + (p.act === 'rage' ? abs(sin(t * 16 + k)) * 0.14 : 0), k * 0.1, 1, 1);
};

/** eight arms, each a chain that waves on its own */
const kraken: Rig = (h, p) => {
  const { t } = p;
  const slam = p.act === 'big' ? max(p.wind, p.go) : 0;
  const arm = (k: number, i: number) => {
    // i: 0 (outside, behind) … 3 (inside, in front)
    const x0 = k * (0.8 - i * 0.12);
    const y0 = -0.42 - i * 0.06;
    const w = t * (1.7 + p.rage * 0.9) + i * 1.3 + (k > 0 ? 0.9 : 0);
    const up = i === 1 ? slam : i === 0 ? p.wind * 0.8 : 0;
    const x2 = k * (1.75 - i * 0.3 + sin(w) * 0.12);
    const y2 = (i === 0 ? 0.35 : i === 1 ? -0.5 : i === 2 ? -1.02 : -1.32) + cos(w * 1.1) * 0.13 + up * (i === 1 ? 1.7 : 0.4);
    const x1 = k * (1.5 - i * 0.24) + sin(w + 1) * 0.12;
    const y1 = -1.05 - i * 0.1 + up * 0.5;
    const n = 13;
    chain(n, x0, y0, x1, y1, x2, y2, (x, y, a, u, j) => {
      const s = 1.12 - u * 0.62;
      // a wave runs through the wool
      const o = sin(u * 7 - w * 2.2) * 0.07 * u;
      const px = x + cos(a + PI / 2) * o;
      const py = y + sin(a + PI / 2) * o;
      if (j === n - 1) return h('tip', px, py, a + PI / 2, 1.05, 1.05);
      h('seg', px, py, a + j, s, s);
      if (i > 0 && j > 1 && j % 2 === 0) h('cup', px + cos(a - (k * PI) / 2) * 0.06 * s, py + sin(a - (k * PI) / 2) * 0.06 * s, 0, s * 0.95, s * 0.95);
    });
  };
  for (const k of [-1, 1]) arm(k, 0);
  // two knitting needles right through his head
  for (const k of [-1, 1]) h('needle', k * 0.1, 0.56, k * (1.02 + sin(t * 1.4) * 0.03 + p.kick * 0.05), 1, 1);
  for (const k of [-1, 1]) arm(k, 1);
  const breath = sin(t * 2.1) * 0.018 + p.wind * 0.05 - p.kick * 0.04;
  h('head', 0, 0, -p.vx * 0.05, 1 - breath * 0.6, 1 + breath);
  const open = max(p.wind, p.go * (0.6 + 0.4 * sin(t * 18)), p.act === 'rage' || p.act === 'enter' ? 1 : 0, p.down * 0.7);
  if (open > 0.15) h('maw', 0, -0.58, t * (p.go > 0.1 ? 3 : 0.4), 0.42 + open * 0.42, 0.42 + open * 0.42);
  else h('beak', 0, -0.46, sin(t * 2) * 0.05, 0.9, 0.9 + abs(sin(t * 3)) * 0.06);
  for (const k of [-1, 1]) {
    gaze(h, p, k * 0.4, -0.055, 0.1);
    if (p.rage > 0.3) h.light('glow', k * 0.4, -0.055, 0.85, 0.85, { a: 0.42 * p.rage, add: 1, tint: [0.4, 1, 0.8] });
    h('lid', k * 0.4, -0.02, k * (0.1 + p.rage * 0.32 - p.down * 0.4), 1, (0.62 + p.rage * 0.22 - p.wind * 0.25) * (blink(t, 0.4) < 0.5 ? 1.5 : 1));
  }
  h('crown', 0.12, 1.36 + breath + p.kick * 0.05 + p.down * 0.16, -0.16 + sin(t * 1.6) * 0.03 - p.down * 0.4, 0.96, 0.96);
  for (const i of [2, 3]) for (const k of [-1, 1]) arm(k, i);
};

const duck: Rig = (h, p) => {
  const { t } = p;
  const bob = sin(t * 2.2) * 0.03;
  const shower = p.act === 'big' ? max(p.wind, p.go) : 0;
  for (const k of [-1, 1]) {
    // the showers bend over the rim, and lean out when it is their turn
    h('shower', k * (1.52 + shower * 0.12), 0.42 + sin(t * 1.8 + k) * 0.05 + shower * 0.14, k * (-0.12 - shower * 0.16 + sin(t * 2.6) * 0.04), k, 1);
    if (shower > 0.1) h.light('glow', k * (1.52 + shower * 0.12), 0.2 + shower * 0.14, 1.1 * shower, 0.9 * shower, { a: 0.75, add: 1, tint: [0.45, 0.85, 1] });
  }
  const quack = max(p.kick, p.act === 'rage' || p.act === 'enter' ? 0.6 + 0.4 * sin(t * 24) : 0, p.wind * 0.5, p.down * 0.6, max(0, sin(t * 0.8) - 0.9) * 6);
  const dx = p.vx * 0.05;
  const dy = 0.14 + bob * 1.4 + p.wind * 0.08 - p.kick * 0.05;
  const tilt = -p.vx * 0.08 + sin(t * 1.5) * 0.03 + (p.act === 'rage' ? sin(t * 40) * 0.04 : 0);
  h('duck', dx, dy, tilt, 1 + p.kick * 0.02, 1 - p.kick * 0.02);
  h('beakL', dx, dy + 0.02 - quack * 0.13, tilt, 0.94, 0.85 + quack * 0.35);
  h('beakU', dx, dy + 0.08 + quack * 0.05, tilt - quack * 0.04, 1, 1 + quack * 0.12);
  for (const k of [-1, 1]) {
    gaze(h, p, dx + k * 0.3, dy + 0.41, 0.065);
    h('lid', dx + k * 0.3, dy + 0.44, k * (0.14 + p.rage * 0.32 - p.down * 0.5) + tilt, 1, (0.66 + p.rage * 0.2 - p.wind * 0.2) * (blink(t, 0.7) < 0.5 ? 1.5 : 1));
  }
  h('hat', dx, dy + 0.93 + p.kick * 0.05 + p.down * 0.14, tilt * 1.3 - 0.06 + p.down * 0.3, 0.92, 0.92);
  h('tub', 0, -0.42 + bob, 0);
  h('foam', 0, -0.2 + bob + sin(t * 3) * 0.015, 0, 1 + sin(t * 2.7) * 0.02, 1 + sin(t * 3.3) * 0.08);
  for (const k of [-1, 1]) h('wing', k * 0.86, -0.02 + bob + p.wind * 0.12, k * (p.go * sin(t * 22) * 0.35 + p.wind * 1.2 + sin(t * 2.4) * 0.07 + 0.1), k, 1);
  // two brass taps on the bow
  for (const k of [-1, 1]) {
    const back = p.side === k ? p.kick : 0;
    h('gun', k * 0.36, -0.98 + bob + back * 0.13, k * 0.14, 0.86, 0.86 * (1 - back * 0.16));
    if (back > 0.3 && p.act !== 'big') h.light('glow', k * 0.42, -1.55 + bob, 1.1 * back, 1.1 * back, { a: back, add: 1, tint: [0.6, 0.9, 1] });
  }
  if (p.act === 'two')
    for (let i = 0; i < 3; i++)
      h.light('bubble', sin(t * 2 + i * 2.1) * 0.9, 0.2 + ((t * 0.7 + i * 0.33) % 1) * 0.9, 0.3, 0.3, { a: (1 - ((t * 0.7 + i * 0.33) % 1)) * 0.8, tint: rainbow(t * 3 + i) });
};

export const RIGS: Record<BossKind, Rig> = { vacuum, cucumber, moon, woof, kraken, duck };
/** how big each one stands in the sky, and where its middle hangs */
export const STAND: Record<BossKind, { s: number; y: number }> = {
  vacuum: { s: 0.98, y: -0.06 },
  cucumber: { s: 0.96, y: -0.06 },
  moon: { s: 0.98, y: -0.14 },
  woof: { s: 0.84, y: -0.1 },
  kraken: { s: 0.86, y: -0.12 },
  duck: { s: 0.86, y: 0 },
};
/** where the mouth is: breath, steam and noise come from there */
export const MOUTH: Record<BossKind, [number, number]> = { vacuum: [0, -0.3], cucumber: [0, 0.03], moon: [0, -0.54], woof: [0, 0.1], kraken: [0, -0.52], duck: [0, 0.36] };
/** where the steam comes out when he boils over */
export const STEAM: Record<BossKind, [number, number][]> = {
  vacuum: [
    [-0.81, 1.3],
    [0.81, 1.3],
  ],
  cucumber: [
    [-0.8, 0.5],
    [0.8, 0.5],
  ],
  moon: [
    [-0.95, 0.3],
    [0.95, 0.3],
  ],
  woof: [
    [-0.75, 1.0],
    [0.75, 1.0],
  ],
  kraken: [
    [-0.9, 0.95],
    [0.9, 0.95],
  ],
  duck: [
    [-0.7, 0.9],
    [0.7, 0.9],
  ],
};
export const calmPose = (t: number): Pose => ({ t, act: 'move', wind: 0, go: 0, kick: 0, side: 1, rage: 0, hit: 0, lx: 0, ly: -0.3, vx: 0, down: 0 });
