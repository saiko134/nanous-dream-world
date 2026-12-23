/**
 * A boss on stage. Follows the boss of the rules (world.ts) and makes a show of
 * him: he drops in with a bang, stares at Duddley, winds up, throws, boils over
 * and falls apart. The rig (rigs.ts) knows how his parts hang; this knows when.
 */
import { sfx, haptic } from '../../../core/feedback';
import type { SfxName } from '../../../core/audio/engine';
import { power } from '../../../core/power';
import { clamp } from '../../../core/util';
import type { Art, BossArt, LightName } from '../art';
import type { Batch, Ink, Pic, RGB } from '../batch';
import type { WarsGame } from '../engine';
import { BOSS_NAMES, W, type BossKind, type Foe, type GameEvent } from '../world';
import { LINGER, drawRays, type Ray } from './attacks';
import { UNIT } from './parts';
import { MOUTH, RIGS, STAND, STEAM, calmPose, type BossAct, type Hang, type Pose } from './rigs';

const { sin, cos, PI, min, max } = Math;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const WHITE: RGB = [1, 1, 1];

export const VOICE: Record<BossKind, SfxName> = { vacuum: 'bossVacuum', cucumber: 'bossCucumber', moon: 'bossMoon', woof: 'bossWoof', kraken: 'bossKraken', duck: 'bossDuck' };
/** his colours: the glow behind him, and what flies around when he is hit hard */
export const HUES: Record<BossKind, { glow: RGB; bits: RGB[] }> = {
  vacuum: {
    glow: [0.42, 0.95, 0.9],
    bits: [
      [0.43, 0.94, 0.88],
      [0.63, 0.55, 0.96],
      [1, 0.56, 0.69],
      [1, 0.82, 0.24],
    ],
  },
  cucumber: {
    glow: [0.65, 0.95, 0.42],
    bits: [
      [0.62, 0.91, 0.42],
      [1, 0.44, 0.5],
      [0.35, 0.49, 0.94],
      [1, 0.79, 0.24],
    ],
  },
  moon: {
    glow: [1, 0.86, 0.45],
    bits: [
      [1, 0.94, 0.55],
      [1, 0.65, 0.11],
      [0.61, 0.53, 1],
      [0.93, 0.95, 1],
    ],
  },
  woof: {
    glow: [1, 0.58, 0.4],
    bits: [
      [1, 0.35, 0.42],
      [1, 0.79, 0.24],
      [0.96, 0.78, 0.55],
      [0.35, 0.47, 0.91],
    ],
  },
  kraken: {
    glow: [0.85, 0.5, 1],
    bits: [
      [0.77, 0.47, 1],
      [1, 0.56, 0.77],
      [0.36, 0.88, 0.85],
      [1, 0.79, 0.24],
    ],
  },
  duck: {
    glow: [1, 0.85, 0.35],
    bits: [
      [1, 0.95, 0.48],
      [0.29, 0.66, 1],
      [1, 1, 1],
      [1, 0.48, 0.17],
    ],
  },
};

/** a part that has come loose */
interface Loose {
  p: Pic;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  sx: number;
  sy: number;
}
/** how long the fireworks last before he bursts */
const WRECK = 1.35;
const AFTER = 1.9;

export class BossShow {
  private p: Pose = calmPose(0);
  private x: number;
  private y: number;
  /** squash and stretch: a spring */
  private sq = 0;
  private sqV = 0;
  private landed = false;
  private rays: Ray[] = [];
  private loose: Loose[] = [];
  private hung: Loose[] = [];
  private front: { p: Pic; x: number; y: number; sx: number; sy: number; o: Ink }[] = [];
  /** seconds since he lost */
  private wreckT = -1;
  private nextBang = 0;
  private burst = false;
  private points = 0;
  private entry = 0;
  private hang: Hang;
  /** for the drawing that is going on right now */
  private b!: Batch;
  private ink!: (o: Ink) => Ink;
  private turn = 0;
  private wx = 1;
  private wy = 1;
  private parting = false;
  done = false;

  constructor(
    private g: WarsGame,
    readonly kind: BossKind,
    private foe: Foe,
    private art: BossArt | null,
    private l: Art['l'],
  ) {
    this.x = foe.x;
    this.y = foe.y;
    const { s, y: up } = STAND[kind];
    const u = UNIT * s;
    const at = (x: number, y: number): [number, number] => {
      const X = x * u * this.wx;
      const Y = -(y + up) * u * this.wy;
      const c = cos(this.turn);
      const q = sin(this.turn);
      return [this.x + X * c - Y * q, this.y + X * q + Y * c];
    };
    this.hang = ((part, x, y, rot = 0, sx = 1, sy = 1, ink) => {
      const pic = this.art?.parts[part];
      if (!pic) return;
      const [X, Y] = at(x, y);
      const r = this.turn - rot;
      if (this.parting) return void this.hung.push({ p: pic, x: X, y: Y, vx: 0, vy: 0, rot: r, spin: 0, sx: sx * s, sy: sy * s });
      const rage = this.p.rage;
      this.b.put(
        pic,
        X,
        Y,
        sx * s * this.wx,
        sy * s * this.wy,
        this.ink({
          rot: r,
          flash: this.p.hit * 0.3 + (ink?.flash ?? 0),
          tint: rage > 0.05 ? [1, 1 - rage * (0.1 + 0.08 * sin(this.p.t * 9)), 1 - rage * (0.12 + 0.08 * sin(this.p.t * 9))] : WHITE,
          a: ink?.a ?? 1,
        }),
      );
    }) as Hang;
    // light is saved for the end: that way he takes two orders to the graphics chip, not twenty
    this.hang.light = (name: LightName, x, y, sx, sy, ink) => {
      if (this.parting) return;
      const [X, Y] = at(x, y);
      this.front.push({ p: this.l[name], x: X, y: Y, sx: sx * s, sy: sy * s, o: ink });
    };
  }

  /** where something of him is in the sky */
  private spot([x, y]: [number, number]): [number, number] {
    const { s, y: up } = STAND[this.kind];
    return [this.x + x * UNIT * s, this.y - (y + up) * UNIT * s];
  }
  get mouth(): { x: number; y: number } {
    const [x, y] = this.spot(MOUTH[this.kind]);
    return { x, y };
  }
  get wrecked() {
    return this.wreckT >= 0;
  }

  /* ---------------- what happens ---------------- */

  on(e: GameEvent) {
    const g = this.g;
    const l = this.l;
    const bits = HUES[this.kind].bits;
    switch (e.e) {
      case 'rage': {
        sfx(VOICE[this.kind], { important: true, pitch: 0.72 });
        sfx('warsRage', { important: true });
        haptic('success');
        g.shake(0.85);
        g.slowMo(0.5, 0.42);
        g.ring(this.x, this.y, 0.6, 6.4, [1, 0.32, 0.4], 0.7, 1, 'wave');
        g.ring(this.x, this.y, 0.3, 4.2, [1, 0.8, 0.4], 0.55, 0.9);
        g.flash(this.x, this.y, 7, [1, 0.3, 0.36], 0.5);
        g.sparks(this.x, this.y, 26, 520, [1, 0.7, 0.4], 1.4);
        g.say2(`${BOSS_NAMES[this.kind].replace(/^(The|Cucumber) /, '')} is furious!`);
        this.sqV = 5;
        break;
      }
      case 'charge':
        if (e.foe !== this.foe) break;
        if (e.act.endsWith('big')) sfx(VOICE[this.kind], { pitch: 1 });
        break;
      case 'throw': {
        this.p.kick = 1;
        this.p.side = e.x > this.x + 4 ? 1 : e.x < this.x - 4 ? -1 : -this.p.side;
        this.sqV -= 1.3;
        sfx(e.kind === 'bark' ? 'warsBark' : e.kind === 'twister' ? 'warsTwist' : e.kind === 'pickle' ? 'warsFuse' : 'warsThrow', {
          minGap: 0.09,
          pitch: { slice: 1.25, bunny: 0.9, shard: 1.5, bone: 0.8, ball: 1.1, wool: 0.75, duckling: 1.6, soap: 1.9 }[e.kind as string] ?? 1,
        });
        const tint = bits[Math.floor(Math.random() * bits.length)];
        g.flash(e.x, e.y, e.kind === 'bark' ? 3.4 : 1.7, [1, 0.92, 0.8], 0.16);
        for (let i = 0; i < (power.eco ? 2 : 5); i++) g.bit(l.puff, e.x + rnd(-12, 12), e.y, { vx: rnd(-70, 70), vy: rnd(10, 90), s0: 0.3, s1: 0.75, dur: rnd(0.3, 0.55), a: 0.55, tint });
        if (e.kind === 'bark') {
          g.shake(0.34);
          g.ring(e.x, e.y, 0.4, 3, [1, 0.8, 0.4], 0.4, 0.8, 'wave');
        }
        break;
      }
      case 'aimed':
        this.rays.push({ beam: e.beam, gone: 0, notice: max(0.01, e.beam.wait) });
        if (e.beam.kind === 'arm') {
          this.p.kick = 0.5;
          sfx('warsWarn', { minGap: 0.2 });
        }
        if (e.beam.kind === 'water') sfx('warsValve', { minGap: 0.3 });
        break;
      case 'strike': {
        const q = e.beam;
        const h = g.world.h;
        if (q.kind === 'arm') {
          sfx('warsArm', { minGap: 0.05 });
          haptic('medium');
          g.shake(0.42);
          g.ring(q.x, h - 14, 0.3, 2.1, [0.86, 0.5, 1], 0.4, 0.9, 'wave');
          for (let i = 0; i < (power.eco ? 5 : 11); i++)
            g.bit(l[i % 3 ? 'puff' : 'thread'], q.x + rnd(-14, 14), h - 10, {
              vx: rnd(-190, 190),
              vy: rnd(-190, -30),
              s0: rnd(0.4, 0.7),
              s1: rnd(0.6, 1.1),
              spin: rnd(-5, 5),
              dur: rnd(0.35, 0.7),
              a: 0.8,
              tint: bits[i % 4],
              fall: 260,
            });
        } else if (q.kind === 'moon') {
          sfx('warsRay', { important: true });
          haptic('success');
          g.shake(0.55);
          g.flash(q.x, this.mouth.y, 5, [1, 0.95, 0.7], 0.35);
        } else {
          sfx('warsWater', { minGap: 0.2 });
          haptic('light');
          g.shake(0.16);
        }
        break;
      }
      case 'split':
        sfx('warsBang', { minGap: 0.05, pitch: 1.2 });
        haptic('light');
        g.shake(0.24);
        g.flash(e.x, e.y, 3, [1, 0.85, 0.5], 0.3);
        g.ring(e.x, e.y, 0.2, 1.25, [0.75, 1, 0.45], 0.35, 1, 'wave');
        g.burst(
          e.x,
          e.y,
          12,
          230,
          [
            [0.62, 0.91, 0.42],
            [0.85, 0.97, 0.66],
            [1, 0.83, 0.36],
          ],
          { pics: ['drop', 'chunk0', 'star'] },
        );
        break;
    }
  }

  /** his last hit: he staggers, crackles and goes up in the biggest bang of the game */
  defeat(x: number, y: number, points: number) {
    this.x = x;
    this.y = y;
    this.points = points;
    this.wreckT = 0;
    this.nextBang = 0;
    this.p.wind = this.p.go = 0;
    this.rays = this.rays.filter((r) => r.beam.kind === 'arm');
    const g = this.g;
    sfx(VOICE[this.kind], { important: true, pitch: 0.6 });
    haptic('success');
    g.slowMo(0.55, 0.22);
    g.white = 0.7;
    g.shake(0.9);
    g.ring(x, y, 0.4, 5, WHITE, 0.6, 0.9, 'wave');
    this.sqV = 6;
  }

  private finale() {
    const g = this.g;
    const { x, y } = this;
    const bits = HUES[this.kind].bits;
    this.burst = true;
    // take a look at how he hangs right now, and let go of everything
    this.parting = true;
    this.hung = [];
    RIGS[this.kind](this.hang, this.p);
    this.parting = false;
    const most = power.eco ? 26 : 60;
    const step = max(1, this.hung.length / most);
    for (let i = 0; i < this.hung.length; i += step) {
      const q = this.hung[Math.floor(i)];
      const a = Math.atan2(q.y - y, q.x - x) + rnd(-0.5, 0.5);
      const v = rnd(150, 430);
      this.loose.push({ ...q, vx: cos(a) * v, vy: sin(a) * v - 190, spin: rnd(-9, 9) });
    }
    this.hung = [];
    sfx('warsBossDown', { important: true });
    haptic('success');
    g.slowMo(1, 0.26);
    g.white = 1;
    g.shake(1);
    g.boom(x, y, 3.4, [bits[0], bits[1], WHITE]);
    g.ring(x, y, 0.5, 8.5, WHITE, 0.9, 0.95, 'wave');
    g.ring(x, y, 0.3, 5.6, bits[3], 0.75, 0.95);
    g.ring(x, y, 0.2, 3.4, bits[0], 0.6, 0.95);
    g.sparks(x, y, 40, 760, [1, 0.9, 0.55], 1.8);
    for (let i = 0; i < 9; i++) {
      const X = x + rnd(-80, 80);
      const Y = y + rnd(-70, 70);
      g.flash(X, Y, rnd(1.8, 3.6), bits[i % 4], rnd(0.3, 0.8));
      g.burst(X, Y, 5, 330, bits, { pics: ['star', 'chunk0', 'chunk1'] });
    }
    for (let i = 0; i < (power.eco ? 30 : 90); i++)
      g.bit(this.l.confetti, x + rnd(-40, 40), y + rnd(-30, 30), {
        vx: rnd(-330, 330),
        vy: rnd(-460, 60),
        s0: rnd(0.8, 1.4),
        s1: 0.6,
        dur: rnd(1.5, 2.9),
        spin: rnd(-8, 8),
        rot: rnd(0, 6),
        tint: g.rainbow(i),
        fall: 260,
        drag: 1.1,
      });
    for (let i = 0; i < (power.eco ? 5 : 11); i++)
      g.bit(this.l.puff, x + rnd(-60, 60), y + rnd(-50, 50), { vx: rnd(-60, 60), vy: rnd(-60, 30), s0: 1.4, s1: 3.2, dur: rnd(0.7, 1.4), a: 0.5, tint: bits[i % 4] });
    g.say(`+${this.points}`, x, y - 10, 2.1, [1, 0.83, 0.36]);
    g.cheer(`${BOSS_NAMES[this.kind]} is beaten!`, `+${this.points} points`);
  }

  /* ---------------- every frame ---------------- */

  update(dt: number) {
    const g = this.g;
    const f = this.foe;
    const p = this.p;
    const w = g.world;
    p.t += dt;
    // the spring settles
    this.sqV += (-this.sq * 260 - this.sqV * 13) * dt;
    this.sq = clamp(this.sq + this.sqV * dt, -0.22, 0.26);
    p.kick = max(0, p.kick - dt * 4.6);
    for (const r of this.rays) if (r.beam.dead) r.gone += dt;
    this.rays = this.rays.filter((r) => !r.beam.dead || r.gone < LINGER[r.beam.kind]);
    if (this.wreckT >= 0) return this.wreck(dt);

    p.vx = p.vx * 0.86 + clamp((f.x - this.x) / max(dt, 0.001) / 120, -1.6, 1.6) * 0.14;
    this.x = f.x;
    this.y = f.y;
    p.act = f.act as BossAct;
    p.hit = f.hit;
    p.rage += ((f.size ? 1 : 0) - p.rage) * (1 - Math.exp(-dt * 5));
    const dx = w.pilot.x - f.x;
    const dy = w.pilot.y - f.y;
    const far = Math.hypot(dx, dy) || 1;
    const k = 1 - Math.exp(-dt * 8);
    p.lx += (dx / far - p.lx) * k;
    p.ly += (-dy / far - p.ly) * k;
    // winding up, and in the middle of it
    const trick = f.act === 'one' || f.act === 'two' || f.act === 'big';
    const ray = this.kind === 'moon' && f.act === 'big' ? w.beams.find((q) => q.kind === 'moon') : undefined;
    const busy = ray ? ray.wait <= 0 : trick && f.shots > 0;
    const wind = trick && !busy ? clamp(1 - (ray ? ray.wait / 1.35 : f.actT / (f.act === 'big' ? 0.85 : 0.6)), 0, 1) : 0;
    p.wind += (wind - p.wind) * (1 - Math.exp(-dt * 16));
    p.go += ((busy ? 1 : 0) - p.go) * (1 - Math.exp(-dt * 12));

    if (f.act === 'enter') this.arrive(dt);
    this.sweat(dt);
  }

  private arrive(dt: number) {
    const g = this.g;
    this.entry += dt;
    const u = 1 - this.foe.actT / 2.6;
    if (u > 0.5 && !this.landed) {
      // there he is
      this.landed = true;
      this.sqV = -7;
      sfx('warsSlam', { important: true });
      sfx(VOICE[this.kind], { important: true, delay: 0.16 });
      haptic('success');
      g.shake(0.95);
      const bits = HUES[this.kind].bits;
      const y = this.y + 60;
      g.ring(this.x, y, 0.4, 5.4, WHITE, 0.55, 0.9, 'wave');
      g.ring(this.x, y, 0.3, 3.6, HUES[this.kind].glow, 0.5, 0.9);
      g.sparks(this.x, y, 22, 480, HUES[this.kind].glow, 1.3);
      for (let i = 0; i < (power.eco ? 8 : 20); i++) {
        const a = rnd(0, PI);
        g.bit(this.l.puff, this.x + cos(a) * 40, y, { vx: cos(a) * rnd(120, 330), vy: sin(a) * rnd(10, 90), s0: 0.6, s1: 1.8, dur: rnd(0.45, 0.9), a: 0.6, tint: bits[i % 4], drag: 2.6 });
      }
    }
  }

  /** steam, gathering sparks, smoke when it goes badly for him */
  private sweat(dt: number) {
    const g = this.g;
    const l = this.l;
    const p = this.p;
    const eco = power.eco;
    const m = this.mouth;
    const hue = HUES[this.kind];
    if (p.wind > 0.05 && p.act !== 'enter') {
      // everything is drawn towards him before he lets go
      if (Math.random() < dt * (eco ? 22 : 60)) {
        const a = rnd(0, 7);
        const d = rnd(70, 130);
        g.bit(l.streak, m.x + cos(a) * d, m.y + sin(a) * d, {
          vx: -cos(a) * d * 2.6,
          vy: -sin(a) * d * 2.6,
          rot: a + PI / 2,
          s0: 0.35,
          s1: 0.75,
          dur: 0.36,
          add: 1,
          tint: p.act === 'big' ? [1, 0.55, 0.5] : hue.glow,
          long: 1,
          drag: 0,
        });
      }
    }
    if (p.rage > 0.4 && Math.random() < dt * (eco ? 7 : 20)) {
      const [x, y] = this.spot(STEAM[this.kind][Math.random() < 0.5 ? 0 : 1]);
      g.bit(l.puff, x + rnd(-4, 4), y, { vx: (x - this.x) * rnd(0.5, 1.3), vy: rnd(-150, -80), s0: 0.25, s1: rnd(0.8, 1.2), dur: rnd(0.4, 0.8), a: 0.65, tint: [1, 0.92, 0.94], drag: 1.6 });
    }
    const left = this.foe.hp / this.foe.max;
    if (left < 0.22 && Math.random() < dt * (eco ? 6 : 15)) {
      const x = this.x + rnd(-50, 50);
      const y = this.y + rnd(-50, 40);
      g.bit(l.puff, x, y, { vx: rnd(-20, 20), vy: rnd(-110, -50), s0: 0.35, s1: 1.1, dur: rnd(0.5, 1), a: 0.5, tint: [0.35, 0.26, 0.5] });
      if (Math.random() < 0.4) g.sparks(x, y, 3, 200, [1, 0.85, 0.4], 0.7);
    }
    if (this.kind === 'moon' && p.go > 0.4 && p.act === 'big') {
      const ray = g.world.beams.find((q) => q.kind === 'moon');
      if (ray && Math.random() < dt * (eco ? 20 : 55))
        g.bit(l.spark, ray.x + rnd(-26, 26), rnd(m.y, g.world.h), { vx: rnd(-40, 40), vy: rnd(-40, 120), s0: rnd(0.2, 0.55), s1: 0.05, dur: 0.45, add: 1, tint: [1, 0.93, 0.6] });
    }
    for (const r of this.rays)
      if (r.beam.kind === 'water' && r.beam.wait <= 0 && !r.beam.dead && Math.random() < dt * (eco ? 16 : 40))
        g.bit(l.drop, r.beam.x + rnd(-16, 16), g.world.h - 6, { vx: rnd(-130, 130), vy: rnd(-260, -90), s0: rnd(0.4, 0.8), s1: 0.3, dur: rnd(0.35, 0.6), tint: [0.7, 0.93, 1], fall: 620, drag: 0.4 });
  }

  private wreck(dt: number) {
    const g = this.g;
    const p = this.p;
    this.wreckT += dt;
    p.act = 'move';
    p.down = min(1, p.down + dt * 6);
    p.rage = 1;
    if (!this.burst) {
      this.nextBang -= dt;
      this.x += sin(p.t * 61) * 90 * dt;
      this.y += dt * 9;
      p.hit = 0.5 + 0.5 * sin(p.t * 38);
      if (this.nextBang <= 0) {
        // small explosions all over him, faster and faster
        this.nextBang = max(0.06, 0.24 - this.wreckT * 0.13);
        const x = this.x + rnd(-62, 62);
        const y = this.y + rnd(-66, 58);
        const bits = HUES[this.kind].bits;
        sfx('warsWreck', { minGap: 0.05, pitch: 0.8 + this.wreckT * 0.6 });
        g.shake(0.26);
        g.boom(x, y, rnd(0.8, 1.25), [[1, 0.85, 0.45], bits[Math.floor(rnd(0, 4))], WHITE]);
        this.sqV += rnd(-3, 3);
      }
      if (this.wreckT > WRECK) this.finale();
      return;
    }
    for (const q of this.loose) {
      q.vy += 620 * dt;
      q.vx *= Math.exp(-dt * 0.5);
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.rot += q.spin * dt;
    }
    if (this.wreckT > WRECK + AFTER) this.done = true;
  }

  /* ---------------- the picture ---------------- */

  /** red light and darkness: the sky holds its breath */
  drawBehind(b: Batch, ink: (o: Ink) => Ink, t: number) {
    const f = this.foe;
    const { h } = this.g.world;
    if (this.wreckT < 0) {
      const dim = f.act === 'enter' ? min(1, this.entry * 1.6) * 0.34 : 0.13 + this.p.rage * 0.05;
      b.put(this.l.flat, W / 2, h / 2, 60, h / 8, ink({ a: dim, tint: [0.09, 0.02, 0.2] }));
      if (f.act === 'enter') {
        const on = max(0, sin(this.entry * 8.5));
        for (const k of [0, 1]) b.put(this.l.glow, k * W, h * 0.32, 5.2, 13, ink({ a: 0.5 * on, add: 1, tint: [1, 0.12, 0.26] }));
      }
      const hue = HUES[this.kind].glow;
      const rage = this.p.rage;
      const g = 5.6 + sin(t * 3) * 0.2 + this.p.wind * 0.9;
      b.put(
        this.l.glow,
        this.x,
        this.y,
        g,
        g,
        ink({ a: 0.42 + rage * (0.16 + 0.16 * sin(t * 9)), add: 1, tint: [hue[0] + (1 - hue[0]) * rage, hue[1] * (1 - rage * 0.68), hue[2] * (1 - rage * 0.6)] }),
      );
      // rays of light turn behind him
      if (!power.eco)
        for (let i = 0; i < 6; i++)
          b.put(this.l.streak, this.x, this.y, 2.1, 2.15 + (i % 2) * 0.5, ink({ a: 0.13 + rage * 0.08, add: 1, tint: rage > 0.5 ? [1, 0.45, 0.4] : hue, rot: t * 0.35 + (i / 6) * PI }));
    } else if (!this.burst) b.put(this.l.glow, this.x, this.y, 6 + sin(t * 40) * 0.6, 6, ink({ a: 0.8, add: 1, tint: [1, 0.7, 0.4] }));
  }

  draw(b: Batch, ink: (o: Ink) => Ink, t: number) {
    this.b = b;
    this.ink = ink;
    if (this.burst) {
      const a = clamp((WRECK + AFTER - this.wreckT) * 2.2, 0, 1);
      for (const q of this.loose) if (q.y < this.g.world.h + 80) b.put(q.p, q.x, q.y, q.sx, q.sy, ink({ rot: q.rot, a }));
      return;
    }
    if (!this.art) {
      // his pictures did not make it: a mean planet will have to do
      b.put(this.l.planet1, this.x, this.y, 1.5, 1.5, ink({ flash: this.p.hit * 0.4 }));
      return;
    }
    const busy = this.p.go > 0.2 ? sin(t * 55) * 1.1 : 0;
    this.turn = sin(this.p.t * 0.95) * 0.045 + this.p.vx * 0.05 + (this.wreckT >= 0 ? sin(this.p.t * 47) * 0.07 : 0);
    this.wx = 1 + this.sq * 0.8 + this.p.hit * 0.015;
    this.wy = 1 - this.sq - this.p.hit * 0.012 + sin(this.p.t * 2.4) * 0.012;
    this.x += busy;
    this.front.length = 0;
    RIGS[this.kind](this.hang, this.p);
    for (const q of this.front) b.put(q.p, q.x, q.y, q.sx, q.sy, ink(q.o));
    // nothing gets through while he winds himself up
    if (this.foe.guard > 0 && this.wreckT < 0) {
      const a = min(1, this.foe.guard * 4);
      const g = 1.72 + sin(t * 12) * 0.04;
      b.put(this.l.shield, this.x, this.y, g, g, ink({ a: 0.85 * a, add: 0.6, tint: [1, 0.86, 0.46], rot: t * 0.8 }));
      b.put(this.l.ring, this.x, this.y, g * 0.98, g * 0.98, ink({ a: 0.7 * a, add: 1, tint: [1, 0.7, 0.35] }));
    }
    this.x -= busy;
  }

  drawRays(b: Batch, ink: (o: Ink) => Ink, t: number) {
    if (this.rays.length) drawRays(b, this.g.world, this.rays, this.l, this.art?.parts ?? null, ink, t, this.mouth);
  }
}
