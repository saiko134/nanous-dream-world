/**
 * Dream Wars, the rules: Duddley flies, his plane never stops shooting, and the
 * nightmares keep coming, faster and with more of them every wave. Every third
 * wave ends with a boss.
 *
 * Nothing in here draws or makes a sound. Whatever happens is written down in
 * `events`; the engine turns those into sparks, noise and shaking.
 */
import { mulberry32 } from '../../core/util';

/** The sky is always this wide; how high it is depends on the phone. */
export const W = 360;

export type FoeKind = 'rock' | 'comet' | 'bat' | 'ghost' | 'cloud' | 'ufo' | 'yarn' | 'clock' | 'crate' | 'gold' | 'boss';
export type BossKind = 'vacuum' | 'cucumber' | 'moon' | 'woof';
export type DropKind = 'dust' | 'power' | 'laser' | 'fish' | 'wing' | 'shield' | 'magnet' | 'slow' | 'bomb' | 'heart';
export type ShotKind = 'bubble' | 'zap' | 'slice' | 'bone' | 'bunny' | 'shard' | 'ball';
/** the ones that run out */
export type Timed = 'laser' | 'fish' | 'wing' | 'shield' | 'magnet' | 'slow';

export const BOSSES: BossKind[] = ['vacuum', 'cucumber', 'moon', 'woof'];
export const BOSS_NAMES: Record<BossKind, string> = {
  vacuum: 'The Vacuumizer',
  cucumber: 'Cucumber Commander',
  moon: 'Grumpy Moon',
  woof: 'Captain Woof',
};
/** a boss closes every third wave */
export const BOSS_EVERY = 3;
export const LASTS: Record<Timed, number> = { laser: 6.5, fish: 12, wing: 18, shield: 14, magnet: 14, slow: 6 };
export const MAX_WEAPON = 6;
export const MAX_HEARTS = 3;
export const CHAIN_STEP = 25;
export const MAX_MULT = 4;
/** how much harder every wave after the second one gets (1 = a full step) */
const CLIMB = 0.5;
/** seconds of flying before the next wave is announced */
const WAVE_TIME = 27;

export interface Foe {
  id: number;
  kind: FoeKind;
  /** which look: the sort of rock, or the boss */
  skin: number;
  /** rocks: 1 small, 2 middle, 3 big */
  size: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hp: number;
  max: number;
  /** seconds alive */
  t: number;
  rot: number;
  spin: number;
  /** just been hit: 1 → 0 */
  hit: number;
  /** its own rhythm, so a group does not move as one */
  a: number;
  b: number;
  /** bosses: what it is doing, and for how long */
  act: string;
  actT: number;
  shots: number;
  dead: boolean;
}

export interface Shot {
  kind: ShotKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  t: number;
  rot: number;
  spin: number;
  dead: boolean;
}
export interface Bullet {
  kind: 'star' | 'mini' | 'fish';
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  t: number;
  target: number;
  dead: boolean;
}
export interface Drop {
  kind: DropKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  dead: boolean;
}

export type GameEvent =
  | { e: 'pop'; foe: Foe; points: number }
  | { e: 'hit'; x: number; y: number; foe: Foe }
  | { e: 'shoot'; x: number; y: number; n: number }
  | { e: 'fish'; x: number; y: number }
  | { e: 'take'; kind: DropKind; x: number; y: number }
  | { e: 'ouch'; x: number; y: number; saved: boolean }
  | { e: 'over'; x: number; y: number }
  | { e: 'wave'; n: number }
  | { e: 'boss'; kind: BossKind }
  | { e: 'bossDown'; kind: BossKind; x: number; y: number; points: number }
  | { e: 'charge'; foe: Foe; act: string }
  | { e: 'warn'; x: number }
  | { e: 'bang'; x: number; y: number; r: number }
  | { e: 'meow'; x: number; y: number }
  | { e: 'ready' }
  | { e: 'mult'; n: number };

export interface Pilot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hearts: number;
  /** cannot be hurt for this long */
  safe: number;
  weapon: number;
  left: Record<Timed, number>;
}

const POINTS: Record<FoeKind, number> = { rock: 5, comet: 15, bat: 10, ghost: 12, cloud: 30, ufo: 40, yarn: 45, clock: 15, crate: 10, gold: 80, boss: 400 };
const ROCK_R = [0, 13, 22, 35];
const ROCK_HP = [0, 1.6, 5, 13];
export const ROCK_LOOKS = 4;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export class World {
  h: number;
  t = 0;
  wave = 0;
  /** seconds in this wave */
  waveT = 0;
  score = 0;
  pops = 0;
  bosses = 0;
  /** pops in a row without being hit */
  chain = 0;
  bestMult = 1;
  /** stardust for the big MEOW: 0..1 */
  meter = 0;
  over = false;
  pilot: Pilot;
  foes: Foe[] = [];
  shots: Shot[] = [];
  bullets: Bullet[] = [];
  drops: Drop[] = [];
  events: GameEvent[] = [];
  boss: Foe | null = null;
  /** the ring of the MEOW, as long as it grows */
  meow: { x: number; y: number; r: number; hit: Set<number> } | null = null;
  /** where a comet is about to fall */
  warns: { x: number; t: number }[] = [];
  /** the vacuum pulls: 0..1 */
  wind = 0;

  private r: () => number;
  private ids = 1;
  private gun = 0;
  private miniGun = 0;
  private fishGun = 0;
  private queue: { at: number; make: () => void }[] = [];
  private rest = 1.2;
  private crateIn = 7;
  private sinceHeart = 0;
  private lastPattern = '';
  private bossDue = false;
  private calm = 0;

  constructor(height: number, seed = Math.floor(Math.random() * 1e9)) {
    this.h = height;
    this.r = mulberry32(seed);
    this.pilot = { x: W / 2, y: height - 120, vx: 0, vy: 0, hearts: 3, safe: 1.5, weapon: 1, left: { laser: 0, fish: 0, wing: 0, shield: 0, magnet: 0, slow: 0 } };
  }

  get mult() {
    return 1 + Math.min(MAX_MULT - 1, Math.floor(this.chain / CHAIN_STEP));
  }
  /**
   * How hard it is by now. The first two waves teach the game; after that it
   * climbs half as fast as the waves are counted, and the wave after a boss is
   * a little breather. So a good run lasts, and the end never comes at once.
   */
  get heat() {
    const w = this.wave;
    if (w <= 2) return w;
    const rest = w % BOSS_EVERY === 1 ? 0.6 : 0;
    return 2 + (w - 2) * CLIMB - rest;
  }
  /** how strong the nightmares are by now */
  private get tough() {
    const w = Math.max(0, this.heat - 1);
    return 1 + w * 0.24 + w * w * 0.03;
  }
  private get haste() {
    return Math.min(2.2, 1 + Math.max(0, this.heat - 1) * 0.1);
  }
  private rnd(a: number, b: number) {
    return a + this.r() * (b - a);
  }
  private pick<T>(list: T[]): T {
    return list[Math.floor(this.r() * list.length)];
  }

  /* ---------------- one moment ---------------- */

  /** `to`: where the finger wants the plane to be */
  step(dt: number, to: { x: number; y: number }) {
    if (this.over) return this.drift(dt);
    this.t += dt;
    this.fly(dt, to);
    this.director(dt);
    this.shoot(dt);
    // slow dreams: everything but Duddley wades through honey
    const slow = this.pilot.left.slow > 0 ? 0.42 : 1;
    this.moveFoes(dt * slow);
    this.moveShots(dt * slow);
    this.moveBullets(dt);
    this.moveDrops(dt);
    this.collide();
    this.roar(dt);
    this.sweep();
  }

  /** after the last heart: the sky floats on for the goodbye */
  private drift(dt: number) {
    this.moveFoes(dt * 0.5);
    this.moveShots(dt * 0.5);
    this.moveBullets(dt);
    this.moveDrops(dt);
    this.sweep();
  }

  private sweep() {
    const alive = <T extends { dead: boolean }>(l: T[]) => {
      let n = 0;
      for (const o of l) if (!o.dead) l[n++] = o;
      l.length = n;
    };
    alive(this.foes);
    alive(this.shots);
    alive(this.bullets);
    alive(this.drops);
    if (this.boss?.dead) this.boss = null;
  }

  private fly(dt: number, to: { x: number; y: number }) {
    const p = this.pilot;
    let tx = clamp(to.x, 18, W - 18);
    const ty = clamp(to.y, this.h * 0.16, this.h - 46);
    if (this.wind > 0 && this.boss) tx += clamp((this.boss.x - p.x) * 0.5, -46, 46) * this.wind;
    const k = 1 - Math.exp(-dt * 20);
    const nx = p.x + (tx - p.x) * k;
    const ny = p.y + (ty - (this.wind > 0 && this.boss ? 30 * this.wind : 0) - p.y) * k;
    if (dt > 0) {
      p.vx = p.vx * 0.8 + ((nx - p.x) / dt) * 0.2;
      p.vy = p.vy * 0.8 + ((ny - p.y) / dt) * 0.2;
    }
    p.x = clamp(nx, 14, W - 14);
    p.y = clamp(ny, 40, this.h - 40);
    p.safe = Math.max(0, p.safe - dt);
    for (const k2 of Object.keys(p.left) as Timed[]) p.left[k2] = Math.max(0, p.left[k2] - dt);
  }

  /* ---------------- the plane's guns ---------------- */

  private shoot(dt: number) {
    const p = this.pilot;
    const add = (x: number, vx: number, dmg: number, y = p.y - 26) => this.bullets.push({ kind: 'star', x, y, vx, vy: -680, dmg, t: 0, target: 0, dead: false });
    this.gun -= dt;
    if (p.left.laser > 0) {
      // the rainbow goes through everything above the nose
      for (const f of this.foes) if (f.y < p.y && f.y > -f.r && Math.abs(f.x - p.x) < f.r + 11) this.hurt(f, 46 * dt, f.x, f.y + f.r * 0.6, true);
    } else if (this.gun <= 0) {
      const w = p.weapon;
      this.gun = [0, 0.115, 0.12, 0.12, 0.11, 0.115, 0.1][w];
      const dmg = [0, 0.85, 0.76, 0.78, 0.82, 0.85, 0.87][w];
      if (w === 1) add(p.x, 0, dmg);
      else if (w === 2) [-7, 7].forEach((o) => add(p.x + o, 0, dmg));
      else if (w <= 4) [-1, 0, 1].forEach((o) => add(p.x + o * 9, o * 62, dmg, p.y - 26 + Math.abs(o) * 7));
      else [-2, -1, 0, 1, 2].forEach((o) => add(p.x + o * 8, o * 66, dmg, p.y - 26 + Math.abs(o) * 6));
      this.events.push({ e: 'shoot', x: p.x, y: p.y - 28, n: w });
    }
    if (p.left.wing > 0) {
      this.miniGun -= dt;
      if (this.miniGun <= 0) {
        this.miniGun = 0.24;
        for (const o of [-1, 1]) this.bullets.push({ kind: 'mini', x: p.x + o * 42, y: p.y - 4, vx: 0, vy: -640, dmg: 1, t: 0, target: 0, dead: false });
      }
    }
    if (p.left.fish > 0) {
      this.fishGun -= dt;
      if (this.fishGun <= 0) {
        this.fishGun = 0.34;
        const side = this.r() < 0.5 ? -1 : 1;
        this.bullets.push({ kind: 'fish', x: p.x + side * 16, y: p.y, vx: side * 170, vy: -90, dmg: 4.5, t: 0, target: 0, dead: false });
        this.events.push({ e: 'fish', x: p.x + side * 16, y: p.y });
      }
    }
  }

  private moveBullets(dt: number) {
    for (const b of this.bullets) {
      b.t += dt;
      if (b.kind === 'fish') {
        // a fish turns towards the nearest nightmare
        let f = this.foes.find((o) => o.id === b.target && !o.dead);
        if (!f) {
          let best = 1e9;
          for (const o of this.foes) {
            if (o.dead || o.y < -10 || o.y > this.h) continue;
            const d = Math.hypot(o.x - b.x, o.y - b.y) * (o.kind === 'boss' ? 0.8 : 1);
            if (d < best) {
              best = d;
              f = o;
            }
          }
          b.target = f?.id ?? 0;
        }
        const speed = Math.min(460, 190 + b.t * 520);
        const now = Math.atan2(b.vy, b.vx);
        const want = f ? Math.atan2(f.y - b.y, f.x - b.x) : -Math.PI / 2;
        let turn = ((want - now + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        turn = clamp(turn, -7.5 * dt, 7.5 * dt);
        b.vx = Math.cos(now + turn) * speed;
        b.vy = Math.sin(now + turn) * speed;
        if (b.t > 3) b.dead = true;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -30 || b.x < -40 || b.x > W + 40 || b.y > this.h + 40) b.dead = true;
    }
  }

  /* ---------------- who comes next ---------------- */

  private director(dt: number) {
    this.waveT += dt;
    this.crateIn -= dt;
    this.sinceHeart += dt;
    this.calm = Math.max(0, this.calm - dt);
    if (this.calm > 0) return;
    if (this.wave === 0) return this.nextWave();
    if (this.boss) {
      // now and then something to pick up during the fight
      if (this.crateIn <= 0) this.crate();
      return;
    }
    for (const q of this.queue) if (q.at <= this.t) q.make();
    this.queue = this.queue.filter((q) => q.at > this.t);
    if (this.bossDue) {
      if (!this.queue.length && !this.foes.some((f) => f.kind !== 'crate')) this.sendBoss();
      return;
    }
    if (this.waveT > WAVE_TIME) {
      if (this.wave % BOSS_EVERY === 0) {
        this.bossDue = true;
        return;
      }
      return this.nextWave();
    }
    if (this.crateIn <= 0) this.crate();
    // later on one group does not wait for the other
    if (this.queue.length > (this.heat >= 7 ? 4 : this.heat >= 4 ? 2 : 0)) return;
    this.rest -= dt;
    if (this.rest > 0 && this.foes.length > 1) return;
    this.pattern();
    this.rest = Math.max(0.15, 1.35 - this.heat * 0.14) * this.rnd(0.8, 1.2);
  }

  private nextWave() {
    this.wave++;
    this.waveT = 0;
    this.rest = 1.1;
    this.events.push({ e: 'wave', n: this.wave });
  }

  private later(seconds: number, make: () => void) {
    this.queue.push({ at: this.t + seconds, make });
  }

  /** One group of nightmares. New ones join as the waves go by. */
  private pattern() {
    const wave = this.wave;
    const w = this.heat;
    const all: [string, number][] = [
      ['shower', 3],
      ['bats', wave >= 1 ? 2 : 0],
      ['ghosts', wave >= 2 ? 2 : 0],
      ['clocks', wave >= 2 ? 1.2 : 0],
      ['comets', wave >= 3 ? 1.6 : 0],
      ['yarn', wave >= 4 ? 1.3 : 0],
      ['clouds', wave >= 5 ? 1.6 : 0],
      ['ufos', wave >= 7 ? 1.7 : 0],
      ['wall', wave >= 5 ? 1.1 : 0],
      ['gold', wave >= 2 ? 0.45 : 0],
    ];
    const list = all.filter(([k, n]) => n > 0 && k !== this.lastPattern);
    let roll = this.r() * list.reduce((n, [, v]) => n + v, 0);
    const name = (list.find(([, v]) => (roll -= v) <= 0) ?? list[0])[0];
    this.lastPattern = name;
    const more = Math.min(12, w);
    switch (name) {
      case 'shower': {
        const n = Math.round(4 + more);
        for (let i = 0; i < n; i++)
          this.later(i * Math.max(0.13, 0.42 - w * 0.03), () => {
            const big = this.r();
            this.rock(big < 0.18 + w * 0.012 ? 3 : big < 0.55 ? 2 : 1, this.rnd(26, W - 26), -40);
          });
        break;
      }
      case 'bats': {
        const n = Math.min(9, 3 + Math.floor(w * 0.7));
        // a V, wide enough for all those wings
        const gap = Math.min(52, 300 / (n - 1));
        const room = W / 2 - 30 - (gap * (n - 1)) / 2;
        const x = W / 2 + this.rnd(-1, 1) * Math.max(0, room);
        for (let i = 0; i < n; i++) {
          const k = i - (n - 1) / 2;
          this.later(Math.abs(k) * 0.22, () => this.add('bat', clamp(x + k * gap, 16, W - 16), -26, { vy: 92, a: x, b: 0.6 + (i % 2) * 0.2, r: 15, hp: 2 }));
        }
        break;
      }
      case 'ghosts': {
        const n = Math.min(10, 5 + Math.floor(w * 0.6));
        const x = this.rnd(100, W - 100);
        const side = this.r() < 0.5 ? 1 : -1;
        for (let i = 0; i < n; i++) this.later(i * 0.24, () => this.add('ghost', x, -28, { vy: 84, a: x, b: side * Math.min(120, 72 + w * 4), r: 15, hp: 2.6 }));
        break;
      }
      case 'clocks':
        for (let i = 0; i < 2 + Math.floor(w / 4); i++) {
          const x = this.rnd(50, W - 50);
          this.later(i * 0.7, () => {
            this.add('clock', x, -30, { vy: 56, a: this.rnd(0, 6), r: 18, hp: 4 });
            // its alarm takes the neighbours along
            for (let k = 0; k < 3; k++) this.rock(1, clamp(x + this.rnd(-60, 60), 20, W - 20), -34 - k * 22, 56);
          });
        }
        break;
      case 'comets':
        for (let i = 0; i < Math.min(9, 2 + Math.floor(w / 2)); i++) {
          this.later(i * Math.max(0.2, 0.44 - w * 0.02), () => {
            const x = i % 2 ? clamp(this.pilot.x + this.rnd(-20, 20), 20, W - 20) : this.rnd(24, W - 24);
            this.warns.push({ x, t: 0.95 });
            this.events.push({ e: 'warn', x });
          });
        }
        break;
      case 'yarn':
        for (let i = 0; i < 1 + Math.floor(w / 6); i++) {
          const side = this.r() < 0.5 ? -1 : 1;
          this.later(i * 1.2, () => this.add('yarn', W / 2 - side * 130, -40, { vx: side * 92, vy: 62, r: 30, hp: 15, spin: side * 2.4 }));
        }
        break;
      case 'clouds':
        for (let i = 0; i < (w >= 8 ? 3 : 2); i++) this.later(i * 0.5, () => this.add('cloud', 60 + ((i * 120 + this.rnd(0, 40)) % 250), -36, { vy: 70, a: this.rnd(0.17, 0.3) * this.h, b: this.rnd(0, 6), r: 26, hp: 9 }));
        break;
      case 'ufos':
        for (let i = 0; i < 1 + Math.floor(w / 5); i++) {
          const side = i % 2 ? -1 : 1;
          this.later(i * 0.8, () => this.add('ufo', side > 0 ? -30 : W + 30, this.rnd(0.17, 0.31) * this.h, { vx: side * 74, r: 24, hp: 11 }));
        }
        break;
      case 'wall': {
        // a row of rocks with one way through
        const cols = 7;
        const gap = Math.floor(this.r() * (cols - 1));
        this.later(0, () => {
          for (let i = 0; i < cols; i++) if (i !== gap && i !== gap + 1) this.rock(2, (i + 0.5) * (W / cols), -36 - (i % 2) * 14, 74);
        });
        break;
      }
      case 'gold':
        this.later(0, () => this.add('gold', this.rnd(60, W - 60), -36, { vy: 78, r: 26, hp: 14, spin: 0.5 }));
        break;
    }
  }

  private add(kind: FoeKind, x: number, y: number, o: Partial<Foe>): Foe {
    const hp = (o.hp ?? 1) * (kind === 'crate' ? 1 : this.tough);
    const f: Foe = {
      id: this.ids++,
      kind,
      skin: 0,
      size: 0,
      x,
      y,
      vx: 0,
      vy: 60,
      r: 16,
      t: 0,
      rot: 0,
      spin: 0,
      hit: 0,
      a: 0,
      b: 0,
      act: '',
      actT: 0,
      shots: 0,
      dead: false,
      ...o,
      hp,
      max: hp,
    };
    this.foes.push(f);
    return f;
  }

  private rock(size: number, x: number, y: number, vy = this.rnd(62, 118) - size * 9, vx = this.rnd(-18, 18), skin = Math.floor(this.r() * ROCK_LOOKS)) {
    return this.add('rock', x, y, { size, skin, vx, vy, r: ROCK_R[size], hp: ROCK_HP[size], rot: this.rnd(-0.3, 0.3), spin: this.rnd(-0.7, 0.7) / size });
  }

  /** a present on a balloon */
  private crate() {
    this.crateIn = this.rnd(10, 14);
    const side = this.r() < 0.5 ? -1 : 1;
    this.add('crate', side > 0 ? -24 : W + 24, this.rnd(0.18, 0.33) * this.h, { vx: side * 52, vy: 10, r: 21, hp: 3 });
  }

  private sendBoss() {
    this.bossDue = false;
    const n = this.bosses;
    const kind = BOSSES[n % BOSSES.length];
    const f = this.add('boss', W / 2, -110, { skin: BOSSES.indexOf(kind), r: 62, vy: 0, hp: 150 + n * 42 });
    f.act = 'enter';
    f.actT = 2.2;
    this.boss = f;
    this.events.push({ e: 'boss', kind });
  }

  /* ---------------- how they move ---------------- */

  private moveFoes(dt: number) {
    const fast = this.haste;
    this.warns = this.warns.filter((w) => {
      w.t -= dt;
      if (w.t > 0) return true;
      this.add('comet', w.x, -50, { vy: 430, r: 15, hp: 4 });
      return false;
    });
    this.wind = Math.max(0, this.wind - dt * 2);
    for (const f of this.foes) {
      f.t += dt;
      f.hit = Math.max(0, f.hit - dt * 7);
      f.rot += f.spin * dt;
      switch (f.kind) {
        case 'bat':
          f.x += Math.cos(f.t * 2.6) * 46 * f.b * dt;
          f.y += (f.vy + Math.sin(f.t * 5) * 26) * fast * dt;
          break;
        case 'ghost':
          f.x = f.a + Math.sin(f.t * 1.9) * f.b;
          f.y += f.vy * fast * dt;
          break;
        case 'cloud': {
          f.y += (f.a - f.y) * (1 - Math.exp(-dt * 1.6));
          f.x = clamp(f.x + Math.sin(f.t * 0.8 + f.b) * 44 * dt, 34, W - 34);
          f.actT -= dt;
          if (f.t > 1.6 && f.actT <= 0) {
            if (f.act === 'aim') {
              f.act = '';
              f.actT = Math.max(0.8, 2.4 - this.heat * 0.13);
              this.fire('zap', f.x, f.y + 22, 0, 330);
            } else {
              f.act = 'aim';
              f.actT = 0.7;
              this.events.push({ e: 'charge', foe: f, act: 'zap' });
            }
          }
          // it has a lot of patience, but not for ever
          if (f.t > 15) f.a = -320;
          break;
        }
        case 'ufo': {
          if (f.t > 1 && (f.x < 40 || f.x > W - 40) && f.t < 14) f.vx = Math.abs(f.vx) * (f.x < 40 ? 1 : -1);
          f.x += f.vx * dt;
          f.y += Math.sin(f.t * 2.2) * 18 * dt;
          f.actT -= dt;
          if (f.t > 1 && f.actT <= 0) {
            f.actT = Math.max(0.7, 2 - this.heat * 0.1);
            this.aim('bubble', f.x, f.y + 14, Math.min(240, 118 + this.heat * 9));
          }
          break;
        }
        case 'yarn':
          f.x += f.vx * fast * dt;
          f.y += f.vy * dt;
          if ((f.x < f.r && f.vx < 0) || (f.x > W - f.r && f.vx > 0)) {
            f.vx *= -1;
            f.spin *= -1;
          }
          break;
        case 'clock':
          f.x += Math.sin(f.t * 1.3 + f.a) * 16 * dt;
          f.y += f.vy * dt;
          break;
        case 'crate':
          f.x += f.vx * dt;
          f.y += (f.vy + Math.sin(f.t * 2.4) * 16) * dt;
          if (f.t > 1 && (f.x < -30 || f.x > W + 30)) f.dead = true;
          break;
        case 'boss':
          this.bossActs(f, dt);
          break;
        default:
          f.x += f.vx * dt;
          f.y += f.vy * fast * dt;
          if (f.kind === 'rock' && ((f.x < f.r * 0.7 && f.vx < 0) || (f.x > W - f.r * 0.7 && f.vx > 0))) f.vx *= -1;
      }
      // gone is gone: a boss only comes when the sky is empty
      if (f.y > this.h + 60 || f.y < -200 || f.x < -90 || f.x > W + 90) f.dead = true;
    }
  }

  /** Four bosses, each with two tricks it takes turns with. */
  private bossActs(f: Foe, dt: number) {
    const kind = BOSSES[f.skin];
    const round = Math.floor(this.bosses / BOSSES.length);
    const angry = f.hp < f.max * 0.45;
    const rest = Math.max(0.7, (angry ? 1 : 1.5) - this.bosses * 0.07);
    // below the score, the hearts and its own bar
    const home = Math.max(196, this.h * 0.255);
    f.actT -= dt;
    f.b += dt;
    if (f.act === 'enter') {
      f.y += (home - f.y) * (1 - Math.exp(-dt * 1.9));
      if (f.actT <= 0) {
        f.act = 'move';
        f.actT = 1;
      }
      return;
    }
    f.x = W / 2 + Math.sin(f.b * (0.7 + this.bosses * 0.04)) * (kind === 'moon' ? 70 : 96);
    f.y = home + Math.sin(f.b * 1.5) * 12;
    if (f.act === 'move') {
      if (f.actT > 0) return;
      f.shots = 0;
      f.a = 1 - f.a;
      f.act = f.a ? 'one' : 'two';
      f.actT = 0.6;
      this.events.push({ e: 'charge', foe: f, act: `${kind}-${f.act}` });
      return;
    }
    const done = () => {
      f.act = 'move';
      f.actT = rest;
    };
    const every = (gap: number, n: number, make: (i: number) => void) => {
      if (f.actT > 0) return;
      if (f.shots >= n) return done();
      make(f.shots++);
      f.actT += gap;
    };
    const down = Math.PI / 2;
    const quick = Math.min(1.8, 1 + this.bosses * 0.1);
    const fan = (what: ShotKind, n: number, wide: number, speed: number, mid = down) => {
      for (let i = 0; i < n; i++) {
        const a = mid + (n > 1 ? (i / (n - 1) - 0.5) * wide : 0);
        this.fire(what, f.x + Math.cos(a) * 46, f.y + 26 + Math.sin(a) * 26, Math.cos(a) * speed * quick, Math.sin(a) * speed * quick);
      }
    };
    if (kind === 'vacuum') {
      if (f.act === 'one') {
        // breathe in: the plane is dragged along, dust bunnies fly in from below
        this.wind = Math.min(1, this.wind + dt * 5);
        every(0.42, 6 + round * 2, (i) => this.fire('bunny', i % 2 ? 24 : W - 24, this.h * this.rnd(0.35, 0.6), (i % 2 ? 1 : -1) * 92 * quick, -34));
      } else every(0.5, angry ? 5 : 4, (i) => fan('bunny', 4 + (i % 2) + round, 1.7, 142));
    } else if (kind === 'cucumber') {
      if (f.act === 'one') every(0.13, angry ? 24 : 17, (i) => this.spin(f, 'slice', i * 0.46, 138 * quick));
      else every(0.62, 3 + round, () => this.volley(f, 'slice', 3, 0.42, 178 * quick));
    } else if (kind === 'moon') {
      if (f.act === 'one') every(0.55, 4, (i) => fan('shard', 6 + (angry ? 1 : 0) + round, 2.5, 128, down + (i % 2 ? 0.16 : -0.16)));
      else
        every(0.3, 7, () => {
          this.rock(this.r() < 0.3 ? 2 : 1, this.rnd(24, W - 24), -30, 128, 0);
        });
    } else if (f.act === 'one') {
      // bones come back
      every(0.5, 4 + round, (i) => {
        const s = i % 2 ? 1 : -1;
        const shot = this.fire('bone', f.x + s * 44, f.y + 20, s * 128, 172 * quick);
        shot.spin = s * 9;
      });
    } else every(0.4, angry ? 6 : 4, () => this.aim('ball', f.x + this.rnd(-30, 30), f.y + 34, 186 * quick));
  }

  private fire(kind: ShotKind, x: number, y: number, vx: number, vy: number): Shot {
    const r = { bubble: 8, zap: 9, slice: 10, bone: 11, bunny: 12, shard: 9, ball: 9 }[kind];
    const s: Shot = { kind, x, y, vx, vy, r, t: 0, rot: 0, spin: kind === 'slice' || kind === 'ball' ? 4 : 0, dead: false };
    this.shots.push(s);
    return s;
  }
  private aim(kind: ShotKind, x: number, y: number, speed: number, off = 0) {
    const a = Math.atan2(this.pilot.y - y, this.pilot.x - x) + off;
    return this.fire(kind, x, y, Math.cos(a) * speed, Math.sin(a) * speed);
  }
  private volley(f: Foe, kind: ShotKind, n: number, wide: number, speed: number) {
    for (let i = 0; i < n; i++) this.aim(kind, f.x, f.y + 44, speed, (i / (n - 1) - 0.5) * wide);
  }
  private spin(f: Foe, kind: ShotKind, a: number, speed: number) {
    for (const q of [0, Math.PI]) this.fire(kind, f.x + Math.cos(a + q) * 40, f.y + 20 + Math.sin(a + q) * 30, Math.cos(a + q) * speed, Math.sin(a + q) * speed);
  }

  private moveShots(dt: number) {
    for (const s of this.shots) {
      s.t += dt;
      s.rot += s.spin * dt;
      if (s.kind === 'bone') {
        s.vx -= Math.sign(s.vx || 1) * 86 * dt;
        s.vy -= 40 * dt;
      }
      if (s.kind === 'ball' && ((s.x < 10 && s.vx < 0) || (s.x > W - 10 && s.vx > 0))) s.vx *= -1;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.y > this.h + 30 || s.y < -60 || s.x < -40 || s.x > W + 40) s.dead = true;
    }
  }

  /* ---------------- presents ---------------- */

  private drop(kind: DropKind, x: number, y: number, vx = 0, vy = 0) {
    this.drops.push({ kind, x: clamp(x, 16, W - 16), y, vx, vy, t: 0, dead: false });
  }

  /** what is in a present: what helps most right now */
  private present(): DropKind {
    const p = this.pilot;
    if (p.hearts <= 1 && this.sinceHeart > 40) return 'heart';
    if (p.weapon < 3) return 'power';
    const bag: DropKind[] = ['laser', 'fish', 'wing', 'shield', 'magnet', 'slow', 'bomb'];
    if (p.weapon < MAX_WEAPON) bag.push('power', 'power', 'power');
    if (p.hearts < 3 && this.sinceHeart > 50) bag.push('heart', 'heart');
    const fresh = bag.filter((k) => !(k in p.left) || p.left[k as Timed] <= 0);
    return this.pick(fresh.length ? fresh : bag);
  }

  private moveDrops(dt: number) {
    const p = this.pilot;
    const pull = p.left.magnet > 0 ? 900 : 70;
    for (const d of this.drops) {
      d.t += dt;
      const dx = p.x - d.x;
      const dy = p.y - d.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (!this.over && dist < pull && d.t > 0.25) {
        // drawn in, faster and faster
        const k = p.left.magnet > 0 ? 540 : 380;
        d.vx += ((dx / dist) * k - d.vx) * Math.min(1, dt * 9);
        d.vy += ((dy / dist) * k - d.vy) * Math.min(1, dt * 9);
      } else {
        const cruise = d.kind === 'dust' ? 86 : 62;
        d.vx *= Math.exp(-dt * 2.2);
        d.vy += (cruise - d.vy) * Math.min(1, dt * 2.4);
      }
      d.x = clamp(d.x + d.vx * dt, 8, W - 8);
      d.y += d.vy * dt;
      if (!this.over && dist < (d.kind === 'dust' ? 22 : 30)) this.take(d);
      if (d.y > this.h + 30) d.dead = true;
    }
  }

  private take(d: Drop) {
    const p = this.pilot;
    d.dead = true;
    this.events.push({ e: 'take', kind: d.kind, x: d.x, y: d.y });
    switch (d.kind) {
      case 'dust':
        this.score += this.mult;
        this.charge(0.008);
        return;
      case 'power':
        if (p.weapon < MAX_WEAPON) p.weapon++;
        else this.score += 50;
        return;
      case 'heart':
        this.sinceHeart = 0;
        if (p.hearts < MAX_HEARTS) p.hearts++;
        else this.score += 50;
        return;
      case 'bomb':
        this.bang(p.x, p.y - 60, 260, 26);
        this.shots.forEach((s) => (s.dead = true));
        return;
      default:
        p.left[d.kind] = LASTS[d.kind];
    }
  }

  private charge(n: number) {
    if (this.meter >= 1) return;
    this.meter = Math.min(1, this.meter + n);
    if (this.meter >= 1) this.events.push({ e: 'ready' });
  }

  /** The big one: a MEOW that blows the sky clean. */
  roarNow(): boolean {
    if (this.meter < 1 || this.over || this.meow) return false;
    this.meter = 0;
    this.meow = { x: this.pilot.x, y: this.pilot.y, r: 10, hit: new Set() };
    this.pilot.safe = Math.max(this.pilot.safe, 1.4);
    this.events.push({ e: 'meow', x: this.pilot.x, y: this.pilot.y });
    return true;
  }

  private roar(dt: number) {
    const m = this.meow;
    if (!m) return;
    m.r += dt * 900;
    for (const s of this.shots) if (Math.hypot(s.x - m.x, s.y - m.y) < m.r) s.dead = true;
    for (const f of this.foes) {
      if (m.hit.has(f.id) || Math.hypot(f.x - m.x, f.y - m.y) > m.r + f.r) continue;
      m.hit.add(f.id);
      this.hurt(f, f.kind === 'boss' ? 42 + f.max * 0.08 : 60 * this.tough, f.x, f.y);
    }
    if (m.r > this.h * 1.25) this.meow = null;
  }

  /** an explosion that hurts nightmares, not Duddley */
  private bang(x: number, y: number, r: number, dmg: number) {
    this.events.push({ e: 'bang', x, y, r });
    for (const f of [...this.foes]) if (!f.dead && Math.hypot(f.x - x, f.y - y) < r + f.r) this.hurt(f, dmg * this.tough, f.x, f.y);
  }

  /* ---------------- hits ---------------- */

  private hurt(f: Foe, dmg: number, x: number, y: number, beam = false) {
    if (f.dead || (f.kind === 'boss' && f.act === 'enter')) return;
    f.hp -= dmg;
    if (!beam || f.hit <= 0.2) this.events.push({ e: 'hit', x, y, foe: f });
    f.hit = 1;
    if (f.hp <= 0) this.pop(f);
  }

  private pop(f: Foe) {
    f.dead = true;
    this.pops++;
    const before = this.mult;
    this.chain++;
    const m = this.mult;
    if (m > before) {
      this.bestMult = Math.max(this.bestMult, m);
      this.events.push({ e: 'mult', n: m });
    }
    const base = f.kind === 'rock' ? POINTS.rock * f.size : f.kind === 'boss' ? POINTS.boss + this.bosses * 100 : POINTS[f.kind];
    const points = base * (f.kind === 'boss' ? 1 : m);
    this.score += points;
    const dust = (n: number) => {
      for (let i = 0; i < n; i++) {
        const a = this.r() * Math.PI * 2;
        const v = this.rnd(40, 150);
        this.drop('dust', f.x, f.y, Math.cos(a) * v, Math.sin(a) * v);
      }
    };
    if (f.kind === 'boss') {
      this.bosses++;
      this.events.push({ e: 'bossDown', kind: BOSSES[f.skin], x: f.x, y: f.y, points });
      this.shots.forEach((s) => (s.dead = true));
      for (const o of this.foes) if (!o.dead && o !== f) this.hurt(o, 1e6, o.x, o.y);
      dust(26);
      // a boss always leaves something good behind
      this.drop('power', f.x - 44, f.y, -40, -60);
      this.drop(this.pilot.hearts < MAX_HEARTS ? 'heart' : 'bomb', f.x + 44, f.y, 40, -60);
      this.drop(this.pick<DropKind>(['laser', 'fish', 'wing']), f.x, f.y, 0, -110);
      this.boss = null;
      this.wind = 0;
      this.queue = [];
      // a moment to pick everything up, then on to the next wave
      this.calm = 2.6;
      this.nextWave();
      return;
    }
    this.events.push({ e: 'pop', foe: f, points });
    if (f.kind === 'rock') {
      if (f.size > 1) for (const s of [-1, 1]) this.rock(f.size - 1, f.x + s * f.r * 0.5, f.y, f.vy * 0.9 + this.rnd(-10, 24), s * this.rnd(34, 78), f.skin);
      dust(f.size);
    } else if (f.kind === 'yarn') {
      for (let i = 0; i < 4; i++) this.rock(1, f.x + (i - 1.5) * 14, f.y, this.rnd(50, 100), (i - 1.5) * 46, 1);
      dust(5);
    } else if (f.kind === 'clock') {
      dust(2);
      this.bang(f.x, f.y, 92, 9);
    } else if (f.kind === 'crate') this.drop(this.present(), f.x, f.y, 0, -90);
    else if (f.kind === 'gold') dust(20);
    else dust(f.kind === 'cloud' || f.kind === 'ufo' ? 4 : 2);
  }


  private ouch() {
    const p = this.pilot;
    if (p.safe > 0 || this.over) return;
    if (p.left.shield > 0) {
      p.left.shield = 0;
      p.safe = 1.1;
      this.events.push({ e: 'ouch', x: p.x, y: p.y, saved: true });
      return;
    }
    p.hearts--;
    this.chain = 0;
    p.safe = 2.3;
    p.weapon = Math.max(1, p.weapon - 1);
    this.events.push({ e: 'ouch', x: p.x, y: p.y, saved: false });
    // some room to breathe
    for (const s of this.shots) if (Math.hypot(s.x - p.x, s.y - p.y) < 130) s.dead = true;
    if (p.hearts <= 0) {
      this.over = true;
      this.events.push({ e: 'over', x: p.x, y: p.y });
    }
  }

  private collide() {
    for (const b of this.bullets) {
      if (b.dead) continue;
      const reach = b.kind === 'fish' ? 9 : 6;
      for (const f of this.foes) {
        if (f.dead || f.y < -f.r) continue;
        const dx = f.x - b.x;
        const dy = f.y - b.y;
        const rr = f.r + reach;
        if (dx * dx + dy * dy > rr * rr) continue;
        b.dead = true;
        this.hurt(f, b.dmg, b.x, b.y);
        break;
      }
    }
    const p = this.pilot;
    if (p.safe <= 0) {
      // only the heart of the plane counts: a near miss is a miss
      for (const f of this.foes) {
        if (f.dead || f.kind === 'crate') continue;
        if (Math.hypot(f.x - p.x, f.y - p.y) < f.r * 0.82 + 9) {
          this.ouch();
          if (f.kind !== 'boss') this.hurt(f, 1e6, f.x, f.y);
          break;
        }
      }
    }
    if (p.safe <= 0)
      for (const s of this.shots) {
        if (s.dead || Math.hypot(s.x - p.x, s.y - p.y) > s.r * 0.75 + 8) continue;
        s.dead = true;
        this.ouch();
        break;
      }
  }
}
