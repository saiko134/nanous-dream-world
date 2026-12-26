/**
 * What the attacks of the bosses look like: the lit-up lanes that warn you, the
 * moonbeam, the woollen arms, the showers, the whirlwinds and everything else
 * that is new in the sky. Where they are and whom they hit is up to world.ts.
 */
import type { Art } from '../art';
import type { Batch, Ink, Pic, RGB } from '../batch';
import { MOON_ON } from '../../../config/seasons';
import { AIM, type Beam, type Lane, type Shot, type World } from '../world';

const { sin, cos, PI, min, max, abs } = Math;
type Dip = (o: Ink) => Ink;
/** the small bosses are calmer from the London season on: still easy to see, but the sky stays yours */
export const CALM = MOON_ON;
type Light = Art['l'];

const RED: RGB = [1, 0.3, 0.42];
const SILVER: RGB = [1, 0.95, 0.74];
const WATER: RGB = [0.42, 0.84, 1];
const LILAC: RGB = [0.86, 0.5, 1];
const WHITE: RGB = [1, 1, 1];

/** a beam as long as the screen remembers it: an arm still has to be pulled back in */
export interface Ray {
  beam: Beam;
  /** seconds since it was over */
  gone: number;
  /** how long the warning lasts */
  notice: number;
}
export const LINGER: Record<Beam['kind'], number> = { moon: 0.25, arm: 0.32, water: 0.35 };

const ease = (u: number) => 1 - (1 - u) ** 3;

/** the lane where something is about to come down */
function lane(b: Batch, l: Light, ink: Dip, x: number, half: number, top: number, bottom: number, u: number, t: number, tint: RGB) {
  const mid = (top + bottom) / 2;
  const high = bottom - top;
  const on = 0.5 + 0.5 * sin(t * (14 + u * 26));
  b.put(l.flat, x, mid, (half * 2) / l.flat.w, high / l.flat.h, ink({ a: 0.1 + 0.16 * u + on * 0.07, add: 0.7, tint }));
  // the edges close in
  for (const k of [-1, 1]) b.put(l.streak, x + k * (half + (1 - ease(u)) * 26), mid, 0.62, (high * 1.25) / l.streak.h, ink({ a: 0.35 + u * 0.6, add: 1, tint }));
  for (let i = 0; i < 5; i++) {
    const v = (t * 0.9 + i / 5) % 1;
    b.put(l.arrow, x, top + v * high, (half * 1.25) / l.arrow.w, (half * 1.25) / l.arrow.w, ink({ a: sin(v * PI) * (0.35 + u * 0.55), tint: [1, 0.9, 0.92] }));
  }
}

/** below the plane: warnings, and whatever comes down in a column */
export function drawRays(b: Batch, w: World, rays: Ray[], l: Light, parts: Record<string, Pic> | null, ink: Dip, t: number, mouth: { x: number; y: number }) {
  const floor = w.h + 30;
  for (const r of rays) {
    const q = r.beam;
    const u = q.wait > 0 ? 1 - q.wait / r.notice : 1;
    const out = q.dead ? min(1, r.gone / LINGER[q.kind]) : 0;
    if (q.kind === 'moon') {
      const top = mouth.y;
      const high = floor - top;
      const mid = (top + floor) / 2;
      if (q.wait > 0) {
        // the whole road he is going to shine over lights up, with arrows the way the light will go
        const to = q.x + q.vx * q.on;
        const cx = (q.x + to) / 2;
        const wide = abs(to - q.x) + q.w * 2;
        const on = 0.5 + 0.5 * sin(t * (10 + u * 26));
        b.put(l.flat, cx, mid, wide / l.flat.w, high / l.flat.h, ink({ a: 0.09 + u * 0.11 + on * 0.05, add: 0.6, tint: SILVER }));
        for (let row = 0; row < 3; row++)
          for (let i = 0; i < 4; i++) {
            const v = (t * 0.7 + i / 4) % 1;
            const s = 0.95;
            b.put(l.arrow, q.x + (to - q.x) * v, top + high * (0.3 + row * 0.25), s, s, ink({ a: sin(v * PI) * (0.3 + u * 0.6), tint: SILVER, rot: q.vx > 0 ? -PI / 2 : PI / 2 }));
          }
        b.put(l.streak, q.x, mid, 0.8 + u * 1.6, (high * 1.25) / l.streak.h, ink({ a: 0.4 + on * 0.5, add: 1, tint: SILVER }));
        continue;
      }
      const grow = min(1, q.t * 9) * (1 - out);
      const wob = 1 + sin(t * 47) * 0.05;
      const half = q.w * grow * wob;
      b.put(l.streak, q.x, mid, (half * 6.4) / l.streak.w, (high * 1.5) / l.streak.h, ink({ a: 0.55 * grow, add: 1, tint: [1, 0.72, 0.3] }));
      b.put(l.column, q.x, mid, (half * 3.5) / l.column.w, high / l.column.h, ink({ a: 0.92 * grow, add: 0.3, tint: [1, 0.83, 0.36] }));
      b.put(l.column, q.x, mid, (half * 1.35) / l.column.w, high / l.column.h, ink({ a: 0.8 * grow, add: 0.7, tint: [1, 0.98, 0.82] }));
      // stars tumble along in it
      for (let i = 0; i < 7; i++) {
        const v = (t * 1.25 + i / 7) % 1;
        b.put(
          l.star,
          q.x + sin(i * 2.3 + t * 3) * half * 0.55,
          top + v * high,
          0.5 + (i % 3) * 0.16,
          0.5 + (i % 3) * 0.16,
          ink({ a: 0.95 * grow, tint: i % 2 ? [1, 0.72, 0.25] : WHITE, rot: t * 5 + i }),
        );
      }
      // rings of light run down through it
      for (let i = 0; i < 6; i++) {
        const v = (t * 1.7 + i / 6) % 1;
        b.put(l.ring, q.x, top + v * high, (half * 2.6) / l.ring.w, (half * 0.9) / l.ring.h, ink({ a: 0.75 * grow, add: 1, tint: SILVER }));
      }
      b.put(l.glow, q.x, top, 3.4 * grow, 2.4 * grow, ink({ a: 0.95, add: 1, tint: SILVER }));
      b.put(l.glow, q.x, w.h, 4.6 * grow, 1.9 * grow, ink({ a: 0.9, add: 1, tint: SILVER }));
      continue;
    }
    if (q.kind === 'arm') {
      if (q.wait > 0) lane(b, l, ink, q.x, q.w + 3, 0, floor, u, t, RED);
      if (!parts) continue;
      // it peeks over the edge, pulls up for the blow, comes down, and is reeled in
      const peek = 118 + sin(t * 9 + q.id) * 10;
      const tip =
        q.wait > 0 ? (q.wait > 0.2 ? -40 + (peek + 40) * ease(min(1, u * 2.4)) : peek - (1 - q.wait / 0.2) * 74) : out > 0 ? floor - (floor + 60) * out * out : min(1, q.t / 0.075) * (floor - 70) + 70;
      const step = 20;
      if (q.wait <= 0) b.put(l.streak, q.x, tip / 2, 3.2, (tip * 1.3) / l.streak.h, ink({ a: 0.5 * (1 - out), add: 1, tint: LILAC }));
      let i = 0;
      for (let y = -30; y < tip - 10; y += step, i++) {
        const soft = q.wait > 0 || out > 0 ? 1 : max(0, 1 - q.t * 4);
        const x = q.x + sin(y * 0.022 + t * 7) * 7 * soft;
        b.put(parts.seg, x, y, 1.18, 1.18, ink({ rot: i * 1.3 }));
        if (i % 2) b.put(parts.cup, x + (i % 4 > 1 ? 7 : -7), y, 1.05, 1.05, ink({}));
      }
      b.put(parts.tip, q.x + sin(tip * 0.022 + t * 7) * (q.wait > 0 ? 7 : 0), tip, 1.3, 1.3, ink({}));
      continue;
    }
    // the shower: it comes down out of the sky, looks where it is, and goes
    const head = 150;
    const y = q.wait > 0 ? -60 + (head + 60) * ease(min(1, u * 1.8)) : head - out * out * 260;
    if (q.wait > 0) lane(b, l, ink, q.x, q.w + 4, y, floor, u, t, WATER);
    else {
      const run = min(1, q.t / 0.12);
      const top = y + 12 + (out > 0 ? out * (floor - y) : 0);
      const low = top + (floor - top) * run;
      const mid = (top + low) / 2;
      const high = max(1, low - top);
      const a = 1 - out * 0.6;
      const half = q.w * (1 + sin(t * 51) * 0.04);
      b.put(l.streak, q.x, mid, (half * 5) / l.streak.w, (high * 1.4) / l.streak.h, ink({ a: 0.5 * a, add: 1, tint: WATER }));
      b.put(l.column, q.x, mid, (half * 3.1) / l.column.w, high / l.column.h, ink({ a: 0.86 * a, add: 0.2, tint: [0.4, 0.78, 1] }));
      b.put(l.column, q.x, mid, (half * 1.7) / l.column.w, high / l.column.h, ink({ a: 0.75 * a, add: 0.4, tint: [0.85, 0.97, 1] }));
      for (let i = 0; i < 9; i++) {
        const v = (t * 2.6 + i * 0.37) % 1;
        b.put(l.streak, q.x + sin(i * 2.4) * half * 0.8, top + v * high, 0.3, 0.42, ink({ a: 0.9 * a, add: 1, tint: WHITE }));
      }
      if (run >= 1) b.put(l.puff, q.x, w.h - 4, 1.9 + sin(t * 30) * 0.2, 1.1, ink({ a: 0.9 * a, tint: [0.9, 0.98, 1] }));
    }
    if (parts) b.put(parts.rose, q.x, y, 0.92, 0.92, ink({ rot: q.wait > 0 ? sin(t * 5 + q.id) * 0.05 : sin(t * 60) * 0.02 }));
  }
}

/** where a gherkin will land: under everything that flies */
export function drawMarks(b: Batch, shots: Shot[], l: Light, ink: Dip, t: number) {
  for (const o of shots) {
    if (o.kind !== 'pickle') continue;
    const left = max(0, o.a - o.t);
    const u = 1 - left / o.a;
    const x = o.x + o.vx * left;
    const g = 0.75 + (1 - u) * 0.9 + sin(t * 20) * 0.05;
    b.put(l.glow, x, o.b, 1.9, 1.9, ink({ a: 0.3 + u * 0.5, add: 1, tint: RED }));
    b.put(l.target, x, o.b, g, g, ink({ a: 0.5 + u * 0.5, tint: u > 0.65 && sin(t * 40) > 0 ? WHITE : [1, 0.42, 0.52], rot: t * 2.4 }));
  }
}

/** the colour of what a captain throws: the ghost, the ufo, the cloud */
export const CAPTAIN: Record<number, RGB> = { 0: [1, 0.42, 0.5], 1: [0.36, 0.94, 1], 2: [0.72, 1, 0.24], 3: [1, 0.88, 0.2] };

/** A captain is about to let go: every road it will take lights up, with arrows running along it. */
export function drawAim(b: Batch, l: Light, ink: Dip, lanes: Lane[], tint: RGB, left: number, far: number, t: number) {
  if (CALM) return drawHint(b, l, ink, lanes, tint, left, far, t);
  const u = min(1, 1 - (left - AIM.hold) / (AIM.time - AIM.hold));
  // the last moment: it is decided now
  const sure = left < AIM.hold;
  const blink = sure ? 0.6 + 0.4 * sin(t * 48) : 0.5;
  for (const q of lanes) {
    const rot = q.a - PI / 2;
    const dx = cos(q.a);
    const dy = sin(q.a);
    const at = (d: number): [number, number] => [q.x + dx * d, q.y + dy * d];
    const long = far * ease(min(1, u + 0.15));
    const [mx, my] = at(16 + long / 2);
    const half = 11;
    b.put(l.flat, mx, my, (half * 2) / l.flat.w, long / l.flat.h, ink({ rot, a: 0.3 + 0.16 * blink, tint: [0.1, 0.02, 0.24] }));
    b.put(l.flat, mx, my, (half * 2) / l.flat.w, long / l.flat.h, ink({ rot, a: sure ? 0.42 * blink : 0.16, add: 1, tint }));
    for (const k of [-1, 1]) b.put(l.flat, mx - dy * half * k, my + dx * half * k, 1.7 / l.flat.w, long / l.flat.h, ink({ rot, a: 0.55 + 0.4 * blink, tint: sure ? WHITE : tint }));
    const n = max(2, Math.round(long / 62));
    for (let i = 0; i < n; i++) {
      const v = (t * 1.5 + i / n) % 1;
      const [x, y] = at(26 + v * (long - 20));
      b.put(l.arrow, x, y, 0.62, 0.62, ink({ rot, a: min(1, sin(v * PI) * 1.8), tint: sure ? WHITE : tint }));
    }
  }
}

/** The calm way: a soft beam that fades before it reaches you, with a few arrows drifting along. No blinking. */
function drawHint(b: Batch, l: Light, ink: Dip, lanes: Lane[], tint: RGB, left: number, far: number, t: number) {
  const u = min(1, (AIM.time - left) / 0.3);
  // just before he lets go it gets a little clearer
  const sure = max(0, min(1, (AIM.hold - left) / 0.12));
  const long = min(far, 380) * (0.55 + 0.45 * ease(u));
  for (const q of lanes) {
    const rot = q.a - PI / 2;
    const at = (d: number): [number, number] => [q.x + cos(q.a) * d, q.y + sin(q.a) * d];
    const [mx, my] = at(long * 0.42);
    b.put(l.streak, mx, my, 1.25, (long * 1.1) / l.streak.h, ink({ rot, a: (0.42 + 0.2 * sure) * u, add: 0.35, tint }));
    const n = 5;
    for (let i = 0; i < n; i++) {
      const v = (t * 0.55 + i / n) % 1;
      const [x, y] = at(24 + v * (long - 24));
      // they come up softly and fade on their way down
      const a = min(1, v * 6) * min(1, (1 - v) * 1.7) * u;
      b.put(l.arrow, x, y + 1.2, 0.68, 0.68, ink({ rot, a: a * 0.5, tint: [0.12, 0.02, 0.28] }));
      b.put(l.arrow, x, y, 0.6, 0.6, ink({ rot, a: a * (0.9 + 0.1 * sure), tint: sure > 0.5 ? WHITE : tint }));
    }
  }
}

/** The shots that everybody knows, from a small ufo or a captain: a dark ball with a white edge and a burning heart. */
export function drawOrb(b: Batch, s: Art['s'], l: Light, ink: Dip, o: Shot, t: number) {
  const zap = o.kind === 'zap';
  const tint = o.by ? CAPTAIN[o.by] : zap ? CAPTAIN[3] : ([1, 0.36, 0.66] as RGB);
  const beat = 1 + sin(t * (CALM ? 8 : 13) + o.x) * (CALM ? 0.04 : 0.07);
  // it comes out small, and is there at once
  const g = (o.by ? (CALM ? 0.8 : 0.98) : CALM ? 0.64 : 0.7) * beat * min(1, 0.45 + o.t * 6);
  const speed = Math.hypot(o.vx, o.vy) || 1;
  const rot = Math.atan2(o.vy, o.vx) - PI / 2;
  // a tail of its own colour, on a dark one: also bright skies show it
  const tail = (CALM ? 22 : 30) * g;
  const soft = CALM ? 0.6 : 1;
  const [tx, ty] = [o.x - (o.vx / speed) * tail, o.y - (o.vy / speed) * tail];
  b.put(l.streak, tx, ty, 2.7 * g, 0.72 * g * soft, ink({ rot, a: 0.55 * soft, tint: [0.12, 0.02, 0.28] }));
  b.put(l.streak, tx, ty, 1.7 * g, 0.62 * g * soft, ink({ rot, a: 0.95 * soft, add: 0.6, tint }));
  b.put(l.glow, o.x, o.y, (CALM ? 1.25 : 1.5) * g, (CALM ? 1.25 : 1.5) * g, ink({ a: 0.9 * soft, add: 0.55, tint }));
  b.put(l.orb, o.x, o.y, g, g, ink({}));
  if (zap) b.put(s.zap, o.x, o.y, 1.02 * g, 1.02 * g, ink({ rot: sin(t * 30 + o.x) * 0.12 }));
  else {
    b.put(l.core, o.x, o.y, 0.72 * g, 0.72 * g, ink({ tint }));
    b.put(l.core, o.x, o.y, 0.34 * g, 0.34 * g, ink({ a: 0.95 }));
  }
}

/** the new things they throw; true = drawn */
export function drawThrown(o: Shot, b: Batch, s: Art['s'], l: Light, ink: Dip, t: number): boolean {
  switch (o.kind) {
    case 'twister': {
      // a funnel of seven storeys that sways, with two mean eyes in it
      b.put(l.glow, o.x, o.y, 2.2, 2.8, ink({ a: 0.6, add: 0.9, tint: [0.5, 0.72, 1] }));
      for (let i = 0; i < 7; i++) {
        const u = i / 6;
        const y = o.y + 34 - u * 66;
        const x = o.x + sin(o.t * 9 + i * 0.75) * (3 + u * 5);
        const g = 0.2 + u * 0.6;
        b.put(l.swirl, x, y, g * (i % 2 ? 1 : -1), g * 0.82, ink({ a: 0.95, tint: i % 2 ? [0.92, 0.96, 1] : [0.66, 0.76, 1], rot: sin(o.t * 7 + i) * 0.13 }));
        if (i < 6 && i % 2) {
          const a = o.t * 11 + i * 2;
          b.put(l.dot, x + cos(a) * g * 42, y + sin(a) * g * 12, 0.42, 0.42, ink({ tint: i === 3 ? [1, 0.7, 0.86] : [0.75, 0.72, 0.85] }));
        }
      }
      const ex = o.x + sin(o.t * 9 + 3.4) * 7;
      for (const k of [-1, 1]) {
        b.put(l.dot, ex + k * 8, o.y - 15, 0.95, 0.8, ink({ rot: k * 0.4 }));
        b.put(l.dot, ex + k * 7, o.y - 14, 0.42, 0.46, ink({ tint: [0.2, 0.08, 0.3] }));
        b.put(l.confetti, ex + k * 8, o.y - 21, 0.4, 1.3, ink({ rot: PI / 2 + k * 0.45, tint: [0.25, 0.12, 0.42] }));
      }
      return true;
    }
    case 'pickle': {
      // thrown in an arc: it comes towards you and falls away again
      const g = 1 + sin(min(1, o.t / o.a) * PI) * 0.7;
      const hot = o.a - o.t < 0.4 && sin(t * 44) > 0 ? 0.55 : 0;
      b.put(l.glow, o.x, o.y, 1.6 * g, 1.6 * g, ink({ a: 0.75, add: 0.8, tint: [1, 0.55, 0.3] }));
      b.put(s.pickle, o.x, o.y, g, g, ink({ rot: o.rot, flash: hot }));
      return true;
    }
    case 'bark': {
      // a piece of the ring; pieces next to each other make one wave
      const g = 0.62 + min(1.1, o.t * 0.5);
      const rot = o.rot - PI / 2;
      b.put(l.glow, o.x, o.y, 1.1, 1.1, ink({ a: 0.55, add: 1, tint: [1, 0.5, 0.25] }));
      b.put(l.arc, o.x, o.y, g * 0.86, 0.8, ink({ rot, tint: [1, 0.62, 0.2] }));
      b.put(l.arc, o.x, o.y, g * 0.7, 0.55, ink({ rot, add: 0.7, tint: [1, 0.96, 0.75] }));
      return true;
    }
    case 'wool':
      b.put(l.glow, o.x, o.y, 1.4, 1.4, ink({ a: 0.85, add: 0.8, tint: [1, 0.5, 0.72] }));
      // it unwinds while it flies
      b.put(l.thread, o.x - o.vx * 0.07, o.y - o.vy * 0.07, 0.9 + sin(o.t * 12) * 0.35, 0.85, ink({ rot: Math.atan2(o.vy, o.vx) - PI / 2, a: 0.95, tint: [1, 0.62, 0.8] }));
      b.put(s.wool, o.x, o.y, 1.02, 1.02, ink({ rot: o.rot }));
      return true;
    case 'duckling': {
      const lean = max(-0.4, min(0.4, o.vx * 0.006));
      b.put(l.glow, o.x, o.y, 1.5, 1.5, ink({ a: 0.7, add: 0.6, tint: [0.5, 0.85, 1] }));
      b.put(l.ring, o.x, o.y + 11, 0.42 + sin(o.t * 6) * 0.05, 0.13, ink({ a: 0.8, tint: [0.8, 0.96, 1] }));
      b.put(s.duckling, o.x, o.y + sin(o.t * 7) * 1.6, 1, 1, ink({ rot: lean + sin(o.t * 5) * 0.09 }));
      return true;
    }
    case 'soap': {
      const g = 0.66 + sin(o.t * 6 + o.x * 0.05) * 0.04;
      b.put(l.glow, o.x, o.y, 1.3, 1.3, ink({ a: 0.55, add: 0.8, tint: [0.5, 0.9, 1] }));
      b.put(l.soap, o.x, o.y, g * (1 + sin(o.t * 8) * 0.06), g * (1 - sin(o.t * 8) * 0.06), ink({ rot: o.t * 1.6 }));
      return true;
    }
  }
  return false;
}
