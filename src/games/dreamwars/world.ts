/**
 * Dream Wars, the rules: Dudley flies, his plane never stops shooting, and the
 * nightmares keep coming, faster and with more of them every wave. Every third
 * wave ends with a boss: nobody knows which one, only that all of them get
 * their turn before one comes back. A boss fight has three acts: his everyday
 * tricks, his showpiece, and then his temper with the showpiece once more.
 *
 * What gets stronger along with the nightmares is Dudley: his gun grows to ten
 * steps, whoever pops a lot is showered with presents, two of the same present
 * make a super one, and every boss leaves something that stays all flight long.
 *
 * Nothing in here draws or makes a sound. Whatever happens is written down in
 * `events`; the engine turns those into sparks, noise and shaking.
 */
import { mulberry32 } from '../../core/util';
import { BOSSES, type BossKind } from '../../config/bosses';
import { PERKS, PERK_MAP, type Perk } from './perks';

export { BOSSES, BOSS_NAMES, type BossKind } from '../../config/bosses';

/** The sky is always this wide; how high it is depends on the phone. */
export const W = 360;

export type FoeKind = 'rock' | 'comet' | 'bat' | 'ghost' | 'cloud' | 'ufo' | 'yarn' | 'clock' | 'crate' | 'gold' | 'captain' | 'boss';
export type DropKind = 'dust' | 'power' | 'bomb' | 'heart' | Timed;
export type ShotKind = 'bubble' | 'zap' | 'slice' | 'bone' | 'bunny' | 'shard' | 'ball' | 'twister' | 'pickle' | 'bark' | 'wool' | 'duckling' | 'soap';
/** what comes down in a straight column: moonlight, an arm of the kraken, the shower */
export type BeamKind = 'moon' | 'arm' | 'water';
/** the ones that run out */
export type Timed = 'laser' | 'fish' | 'wing' | 'shield' | 'magnet' | 'slow' | 'storm' | 'orbit' | 'nip';

/** what a boss can do: two everyday tricks and his showpiece */
export type Trick = 'one' | 'two' | 'big';
const TRICKS: Trick[] = ['one', 'two', 'big'];
/** below this part of his strength a boss loses his temper */
export const RAGE_AT = 0.42;
/** and here he brings out his showpiece, whatever else he was doing */
export const SHOW_AT = 0.74;
/** a boss closes every third wave */
export const BOSS_EVERY = 3;
export const LASTS: Record<Timed, number> = { laser: 7, fish: 13, wing: 20, shield: 16, magnet: 16, slow: 7, storm: 11, orbit: 15, nip: 6.5 };
/** seconds between two shots, how hard a star hits, how many next to each other, how many giant ones in every third shot */
const GUNS: [gap: number, dmg: number, stars: number, giants: number][] = [
  [1, 0, 0, 0],
  [0.115, 0.85, 1, 0],
  [0.12, 0.76, 2, 0],
  [0.12, 0.78, 3, 0],
  [0.11, 0.82, 3, 0],
  [0.115, 0.85, 5, 0],
  [0.1, 0.87, 5, 0],
  [0.1, 0.9, 5, 1],
  [0.1, 0.92, 7, 1],
  [0.096, 0.95, 7, 2],
  [0.09, 1, 7, 3],
];
export const MAX_WEAPON = GUNS.length - 1;
const GIANT = 4.6;
export const MAX_HEARTS = 3;
export const CHAIN_STEP = 25;
export const MAX_MULT = 4;
/** a captain leads his own kind: big, with a crown, and always carrying a present */
export const CAPTAINS = ['bat', 'ghost', 'ufo', 'cloud'] as const;
/** how long a captain shows where he is going to shoot, and how long of that he holds his aim */
export const AIM = { time: 0.95, hold: 0.32 };
/** What a wave is about. From the second one on every wave has a mood of its own: more of one kind, and a name. */
export const MOODS: { name: string; from: number; more: string[]; captain: number }[] = [
  { name: 'Bat party!', from: 2, more: ['bats'], captain: 0 },
  { name: 'Rock storm!', from: 2, more: ['shower', 'wall'], captain: 3 },
  { name: 'Ghost parade!', from: 2, more: ['ghosts'], captain: 1 },
  { name: 'Alarm clocks!', from: 3, more: ['clocks'], captain: 1 },
  { name: 'Comet rain!', from: 4, more: ['comets', 'shower'], captain: 0 },
  { name: 'Thunder club!', from: 4, more: ['clouds'], captain: 3 },
  { name: 'Yarn attack!', from: 5, more: ['yarn', 'bats'], captain: 0 },
  { name: 'UFO alert!', from: 5, more: ['ufos'], captain: 2 },
];
/** how much harder every wave after the second one gets (1 = a full step) */
const CLIMB = 0.5;
/** seconds of flying before the next wave is announced */
const WAVE_TIME = 24;
/** pops until the first present falls out of the sky; every next one takes a few more */
const TREAT = { first: 24, more: 5, most: 95 };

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
  /** bosses: nothing can hurt him for this long, and how far the fight is (1: he has shown his showpiece) */
  guard: number;
  stage: number;
  /** captains: the way he points. He follows the plane, and holds it still just before he lets go */
  aim: number;
  dead: boolean;
}
/** where something is about to fly: from here, in this direction */
export interface Lane {
  x: number;
  y: number;
  a: number;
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
  /** its own path: the line it wanders around and how far, or the fuse and where it lands */
  a: number;
  b: number;
  /** a captain threw it: which one (his skin). It is drawn a lot bigger; it is as easy to dodge as ever */
  by: number;
  dead: boolean;
}
export interface Beam {
  id: number;
  kind: BeamKind;
  x: number;
  /** it sweeps to the side while it is on */
  vx: number;
  /** half its width */
  w: number;
  /** seconds until it strikes: so long the place where it will be is lit up */
  wait: number;
  /** seconds it stays */
  on: number;
  /** seconds since it struck */
  t: number;
  dead: boolean;
}
export interface Bullet {
  /** a giant star flies on through whatever it hits */
  kind: 'star' | 'mini' | 'fish' | 'giant';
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
  | { e: 'take'; kind: DropKind; x: number; y: number; plus: boolean }
  /** enough of them popped: a present */
  | { e: 'treat'; x: number; y: number }
  | { e: 'bolt'; x: number; y: number; to: { x: number; y: number }[] }
  | { e: 'eaten'; x: number; y: number }
  | { e: 'nine'; x: number; y: number }
  /** his showpiece comes: everything he threw is swept away first */
  | { e: 'stage'; foe: Foe; kind: BossKind }
  | { e: 'ping'; x: number; y: number }
  | { e: 'ouch'; x: number; y: number; saved: boolean }
  | { e: 'over'; x: number; y: number }
  | { e: 'wave'; n: number }
  | { e: 'boss'; kind: BossKind }
  | { e: 'bossDown'; kind: BossKind; x: number; y: number; points: number }
  | { e: 'charge'; foe: Foe; act: string }
  /** below half his strength: now he is really angry */
  | { e: 'rage'; foe: Foe; kind: BossKind }
  /** a trick lets go of something: the mouth opens, the cannon jumps */
  | { e: 'throw'; foe: Foe; x: number; y: number; kind: ShotKind }
  | { e: 'aimed'; beam: Beam }
  | { e: 'strike'; beam: Beam }
  /** something thrown bursts into pieces */
  | { e: 'split'; x: number; y: number; kind: ShotKind }
  | { e: 'captain'; foe: Foe }
  /** a captain lets go of everything at once */
  | { e: 'salvo'; foe: Foe }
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
  /** how many hearts fit in */
  most: number;
  /** cannot be hurt for this long */
  safe: number;
  weapon: number;
  left: Record<Timed, number>;
  /** two of the same make a super one */
  plus: Record<Timed, boolean>;
  /** what the bosses left behind: how many of each */
  perks: Partial<Record<Perk, number>>;
}

const POINTS: Record<FoeKind, number> = { rock: 5, comet: 15, bat: 10, ghost: 12, cloud: 30, ufo: 40, yarn: 45, clock: 15, crate: 10, gold: 80, captain: 60, boss: 1000 };
/** how much there is to do about one of them: the sky stays about as full as the wave asks for */
const LOAD: Record<FoeKind, number> = { rock: 0.55, comet: 0.8, bat: 0.8, ghost: 0.85, cloud: 2, ufo: 2, yarn: 2, clock: 1, crate: 0, gold: 0.8, captain: 3.4, boss: 0 };
const ROCK_R = [0, 13, 22, 35];
const ROCK_HP = [0, 1.6, 5, 13];
export const ROCK_LOOKS = 4;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const timers = <T>(v: T) => Object.fromEntries(Object.keys(LASTS).map((k) => [k, v])) as Record<Timed, T>;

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
  beams: Beam[] = [];
  /** who closes the next stretch (his pictures are fetched ahead) */
  next: number;
  /** his pictures are there: he may come */
  ready = true;
  /** where a comet is about to fall */
  warns: { x: number; t: number }[] = [];
  /** the vacuum pulls: 0..1 */
  wind = 0;

  private r: () => number;
  private bag: number[] = [];
  private ids = 1;
  private gun = 0;
  private shotN = 0;
  private miniGun = 0;
  private fishGun = 0;
  private pet = 1.5;
  private bolt = 0;
  private treat = TREAT.first;
  private treats = 0;
  /** seconds since the last group: an empty sky is a reward, not a reason to hurry */
  private groupT = 9;
  /** three presents out of the wreck of a boss: pick one */
  offer: Perk[] | null = null;
  private queue: { at: number; make: () => void }[] = [];
  private rest = 1.2;
  private crateIn = 7;
  private sinceHeart = 0;
  private healed = 0;
  private lastPattern = '';
  /** what this wave is about */
  mood = -1;
  /** at which seconds of the wave a captain shows up */
  private captains: number[] = [];
  private bossDue = false;
  private calm = 0;

  constructor(height: number, seed = Math.floor(Math.random() * 1e9)) {
    this.h = height;
    this.r = mulberry32(seed);
    this.pilot = { x: W / 2, y: height - 120, vx: 0, vy: 0, hearts: MAX_HEARTS, most: MAX_HEARTS, safe: 1.5, weapon: 1, left: timers(0), plus: timers(false), perks: {} };
    this.next = this.draw(-1);
  }

  /** Out of the bag: everybody has a turn before anybody comes back, and never the same one twice in a row. */
  private draw(last: number): number {
    if (!this.bag.length) {
      const all = BOSSES.map((_, i) => i);
      for (let i = all.length - 1; i > 0; i--) {
        const j = Math.floor(this.r() * (i + 1));
        [all[i], all[j]] = [all[j], all[i]];
      }
      const end = all.length - 1;
      if (all[end] === last) [all[end], all[0]] = [all[0], all[end]];
      this.bag = all;
    }
    return this.bag.pop()!;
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
    const rest = w % BOSS_EVERY === 1 ? 0.3 : 0;
    return 2 + (w - 2) * CLIMB - rest;
  }
  /**
   * How strong the nightmares are by now. They look at two things: how far he
   * is, and what his gun can do. A fine gun still clears the sky faster (it
   * counts for less than it is worth), but never so fast that nothing is left.
   */
  private get tough() {
    const w = Math.max(0, this.heat - 1);
    // from wave ten or so they start to outgrow even the finest gun
    const far = (1 + w * 0.24 + w * w * 0.05) * 1.17 ** Math.max(0, w - 4);
    return far ** 0.38 * Math.max(1, this.power / 8.2) ** 0.77;
  }
  /** how full the sky is, and how full this wave wants it: it swells towards the end */
  private get load() {
    let n = this.queue.length * 0.7;
    for (const f of this.foes) if (!f.dead && f.y < this.h * 0.75) n += f.kind === 'rock' ? LOAD.rock * f.size : LOAD[f.kind];
    return n;
  }
  private get full() {
    return ((this.wave > 2 ? 4.9 : 3.6) + Math.min(7, this.heat) * 0.95) * (0.8 + 0.45 * Math.min(1, this.waveT / WAVE_TIME));
  }
  private get haste() {
    return Math.min(2.8, 1 + Math.max(0, this.heat - 1) * 0.12 + Math.max(0, this.heat - 6) * 0.08);
  }
  perk(p: Perk) {
    return this.pilot.perks[p] ?? 0;
  }
  /** how long a present works */
  lasts(k: Timed) {
    return LASTS[k] * (1 + this.perk('clock') * 0.33);
  }
  /** what the gun does in a second when everything hits */
  get power() {
    const [gap, dmg, stars, giants] = GUNS[this.pilot.weapon];
    const more = giants + this.perk('comets');
    return ((dmg * stars + (GIANT * more) / 3) * (1 + this.perk('claws') * 0.22) * (1 + this.perk('paws') * 0.15)) / gap;
  }
  /** helpers grow along with what they are up against */
  private help(f: Foe) {
    return f.kind === 'boss' ? clamp(this.power / 38, 1, 5) : 1 + (Math.min(9, this.tough) - 1) * 0.6;
  }
  /** the yarn balls that circle around the plane */
  orbs(): { x: number; y: number }[] {
    const p = this.pilot;
    if (p.left.orbit <= 0) return [];
    const n = p.plus.orbit ? 5 : 3;
    const far = 50 + (p.plus.orbit ? 12 : 0) + Math.sin(this.t * 3) * 5;
    return Array.from({ length: n }, (_, i) => {
      const a = this.t * 4.4 + (i / n) * Math.PI * 2;
      return { x: p.x + Math.cos(a) * far, y: p.y + Math.sin(a) * far };
    });
  }
  /** one of the three presents of a boss */
  choose(p: Perk) {
    if (!this.offer?.includes(p)) return;
    this.offer = null;
    const q = this.pilot;
    q.perks[p] = this.perk(p) + 1;
    if (p === 'heart') q.hearts = ++q.most;
    if (p === 'bubble') q.left.shield = this.lasts('shield');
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
    // slow dreams: everything but Dudley wades through honey
    const slow = this.pilot.left.slow > 0 ? (this.pilot.plus.slow ? 0.24 : 0.42) : 1;
    this.moveFoes(dt * slow);
    this.moveShots(dt * slow);
    this.moveBeams(dt * slow);
    this.moveBullets(dt);
    this.moveDrops(dt);
    this.friends(dt);
    this.collide();
    this.roar(dt);
    this.sweep();
  }

  /** after the last heart: the sky floats on for the goodbye */
  private drift(dt: number) {
    this.moveFoes(dt * 0.5);
    this.moveShots(dt * 0.5);
    this.moveBeams(dt * 0.5);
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
    alive(this.beams);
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
    for (const k2 of Object.keys(p.left) as Timed[]) if ((p.left[k2] = Math.max(0, p.left[k2] - dt)) <= 0) p.plus[k2] = false;
  }

  /* ---------------- the plane's guns ---------------- */

  private shoot(dt: number) {
    const p = this.pilot;
    const add = (x: number, vx: number, dmg: number, y = p.y - 26) => this.bullets.push({ kind: 'star', x, y, vx, vy: -680, dmg, t: 0, target: 0, dead: false });
    this.gun -= dt;
    if (p.left.laser > 0) {
      // the rainbow goes through everything above the nose
      const wide = p.plus.laser ? 30 : 11;
      const hard = Math.max(46, this.power * 1.35) * (p.plus.laser ? 1.6 : 1);
      for (const f of this.foes)
        if (f.y < p.y && f.y > -f.r && Math.abs(f.x - p.x) < f.r + wide) this.hurt(f, (f.kind === 'boss' ? hard : Math.max(hard, 46 * this.help(f))) * dt, f.x, f.y + f.r * 0.6, true);
    } else if (this.gun <= 0) {
      const w = p.weapon;
      const [gap, base, stars, giants] = GUNS[w];
      this.gun = gap / (1 + this.perk('paws') * 0.15) / (p.left.nip > 0 ? 1.8 : 1);
      const dmg = base * (1 + this.perk('claws') * 0.22);
      if (stars === 2) [-7, 7].forEach((o) => add(p.x + o, 0, dmg));
      else
        for (let i = 0; i < stars; i++) {
          const o = i - (stars - 1) / 2;
          add(p.x + o * (stars > 3 ? 8 : 9), o * (stars > 5 ? 54 : 64), dmg, p.y - 26 + Math.abs(o) * 6);
        }
      const big = giants + this.perk('comets');
      if (big && this.shotN++ % 3 === 0)
        for (let i = 0; i < big; i++) {
          const o = i - (big - 1) / 2;
          this.bullets.push({ kind: 'giant', x: p.x + o * 24, y: p.y - 34 + Math.abs(o) * 8, vx: o * 46, vy: -560, dmg: GIANT * (1 + this.perk('claws') * 0.22), t: 0, target: 0, dead: false });
        }
      this.events.push({ e: 'shoot', x: p.x, y: p.y - 28, n: w });
    }
    this.miniGun -= dt;
    if (this.miniGun <= 0) {
      this.miniGun = 0.22;
      for (const c of this.chicks()) this.bullets.push({ kind: 'mini', x: c.x, y: c.y - 12, vx: 0, vy: -640, dmg: 1.05, t: 0, target: 0, dead: false });
    }
    const rocket = (side: number) => {
      this.bullets.push({ kind: 'fish', x: p.x + side * 16, y: p.y, vx: side * 170, vy: -90, dmg: 4.5, t: 0, target: 0, dead: false });
      this.events.push({ e: 'fish', x: p.x + side * 16, y: p.y });
    };
    if (this.perk('fishy') && (this.pet -= dt) <= 0) {
      this.pet = 1.3 / this.perk('fishy');
      rocket(this.r() < 0.5 ? -1 : 1);
    }
    if (p.left.fish > 0) {
      this.fishGun -= dt;
      if (this.fishGun <= 0) {
        this.fishGun = 0.32;
        const side = this.r() < 0.5 ? -1 : 1;
        rocket(side);
        if (p.plus.fish) rocket(-side);
      }
    }
  }

  /** the chicks beside the plane: those of a present, and the ones that stay for ever */
  chicks(): { x: number; y: number }[] {
    const p = this.pilot;
    const n = (p.left.wing > 0 ? (p.plus.wing ? 4 : 2) : 0) + this.perk('chick');
    return Array.from({ length: n }, (_, i) => ({ x: p.x + (i % 2 ? 1 : -1) * (42 + Math.floor(i / 2) * 25), y: p.y + 8 + Math.floor(i / 2) * 9 }));
  }

  /** lightning that jumps from one nightmare to the next, and yarn balls that keep them away */
  private friends(dt: number) {
    const p = this.pilot;
    if (p.left.storm > 0 && (this.bolt -= dt) <= 0) {
      this.bolt = p.plus.storm ? 0.3 : 0.46;
      const to: { x: number; y: number }[] = [];
      const hit = new Set<Foe>();
      let at = { x: p.x, y: p.y };
      for (let i = 0; i < (p.plus.storm ? 6 : 4); i++) {
        let near: Foe | null = null;
        let best = i ? 170 : 520;
        for (const f of this.foes) {
          if (f.dead || hit.has(f) || f.y < 0 || f.kind === 'crate') continue;
          const d = Math.hypot(f.x - at.x, f.y - at.y);
          if (d < best) {
            best = d;
            near = f;
          }
        }
        if (!near) break;
        hit.add(near);
        at = { x: near.x, y: near.y };
        to.push(at);
      }
      if (to.length) {
        this.events.push({ e: 'bolt', x: p.x, y: p.y - 24, to });
        for (const f of hit) this.hurt(f, 5.2 * this.help(f), f.x, f.y);
      }
    }
    const balls = this.orbs();
    for (const o of balls) {
      for (const f of this.foes) if (!f.dead && f.kind !== 'crate' && Math.hypot(f.x - o.x, f.y - o.y) < f.r + 13) this.hurt(f, 34 * this.help(f) * dt, o.x, o.y, true);
      for (const s of this.shots)
        if (!s.dead && s.kind !== 'pickle' && Math.hypot(s.x - o.x, s.y - o.y) < s.r + 13) {
          s.dead = true;
          this.events.push({ e: 'eaten', x: s.x, y: s.y });
        }
    }
    // catnip: he flies right through them
    if (p.left.nip > 0) for (const f of this.foes) if (!f.dead && f.kind !== 'boss' && Math.hypot(f.x - p.x, f.y - p.y) < f.r + (p.plus.nip ? 52 : 26)) this.hurt(f, 240 * this.help(f) * dt, f.x, f.y);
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
      if (this.ready && !this.queue.length && !this.foes.some((f) => f.kind !== 'crate')) this.sendBoss();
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
    if (this.captains.length && this.waveT >= this.captains[0]) {
      this.captains.shift();
      this.captain();
    }
    // the next group comes when there is room for it: an empty sky never lasts long, a full one is left alone
    this.rest -= dt;
    this.groupT += dt;
    if (this.rest > 0 || this.groupT < Math.max(0.5, 1.5 - this.heat * 0.09)) return;
    if (this.load > this.full) return;
    this.groupT = 0;
    this.pattern();
  }

  private nextWave() {
    this.wave++;
    this.waveT = 0;
    this.rest = 1.1;
    const n = this.wave;
    const moods = MOODS.map((_, i) => i).filter((i) => i !== this.mood && MOODS[i].from <= n);
    this.mood = moods.length ? this.pick(moods) : -1;
    this.captains = n < 2 ? [] : n < 5 ? [WAVE_TIME * 0.5] : [WAVE_TIME * 0.28, WAVE_TIME * 0.72];
    if (this.perk('bubble')) this.pilot.left.shield = Math.max(this.pilot.left.shield, this.lasts('shield'));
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
    const mood = MOODS[this.mood]?.more ?? [];
    const list = all
      .map(([k, n]): [string, number] => [k, mood.includes(k) ? Math.max(1.5, n) * 3.4 : n])
      // the kind this wave is about may come twice in a row
      .filter(([k, n]) => n > 0 && (k !== this.lastPattern || (mood.includes(k) && mood.length === 1)));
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
        for (let i = 0; i < (w >= 8 ? 3 : 2); i++)
          this.later(i * 0.5, () => this.add('cloud', 60 + ((i * 120 + this.rnd(0, 40)) % 250), -36, { vy: 70, a: this.rnd(0.17, 0.3) * this.h, b: this.rnd(0, 6), r: 26, hp: 9 }));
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
      guard: 0,
      stage: 0,
      aim: Math.PI / 2,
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

  /** He drops in with a few of his own kind around him and stays until he is beaten (or bored). */
  private captain() {
    const skin = MOODS[this.mood]?.captain ?? 0;
    const f = this.add('captain', this.rnd(110, W - 110), -50, { skin, r: 31, hp: 27, a: this.rnd(0.24, 0.32) * this.h, b: this.rnd(0, 6), actT: 1.7 });
    this.events.push({ e: 'captain', foe: f });
  }

  /** a present on a balloon */
  private crate() {
    this.crateIn = this.boss ? this.rnd(7, 9) : this.rnd(12, 17);
    const side = this.r() < 0.5 ? -1 : 1;
    this.add('crate', side > 0 ? -24 : W + 24, this.rnd(0.18, 0.33) * this.h, { vx: side * 52, vy: 10, r: 21, hp: 3 });
  }

  private sendBoss() {
    this.bossDue = false;
    const n = this.bosses;
    const kind = BOSSES[this.next];
    const f = this.add('boss', W / 2, -150, { skin: this.next, r: 66, vy: 0 });
    // long enough for everything he can do, whatever Dudley carries by now; a better gun still makes it shorter
    f.hp = f.max = Math.min(27, 17 + n * 2) * (0.4 * Math.min(170, 26 + n * 17) + 0.42 * this.power);
    this.crateIn = Math.min(this.crateIn, 6);
    f.act = 'enter';
    f.actT = 2.6;
    this.boss = f;
    this.next = this.draw(f.skin);
    this.events.push({ e: 'boss', kind });
  }
  /** where a boss hangs: below the score, the hearts and his own bar */
  get bossY() {
    return Math.max(204, this.h * 0.265);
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
        case 'captain': {
          f.y += (f.a + Math.sin(f.t * 1.7) * 12 - f.y) * (1 - Math.exp(-dt * 2));
          // he hangs still while he aims: what he points at is what he hits
          if (f.act !== 'aim') f.x += (W / 2 + Math.sin(f.t * 0.75 + f.b) * 116 - f.x) * (1 - Math.exp(-dt * 1.7));
          else if (f.actT > AIM.hold) f.aim = Math.atan2(this.pilot.y - f.y - 24, this.pilot.x - f.x);
          f.actT -= dt;
          if (f.actT <= 0 && f.t < 16) {
            if (f.act !== 'aim') {
              f.act = 'aim';
              f.actT = AIM.time;
              this.events.push({ e: 'charge', foe: f, act: 'captain' });
            } else {
              f.act = '';
              // (he aims longer than he used to, and rests that much shorter)
              f.actT = Math.max(1.25, 2.6 - this.heat * 0.13) - (AIM.time - 0.65);
              const v = f.skin === 3 ? 293 : Math.min(230, 128 + this.heat * 10);
              this.lanes(f).forEach((q, i) => {
                // two of his bats dive at the plane
                if (f.skin === 0) this.add('bat', q.x, q.y, { skin: 1, vy: 150, a: f.x, b: i ? 0.5 : -0.5, r: 15, hp: 1.6 });
                else this.fire(f.skin === 3 ? 'zap' : 'bubble', q.x, q.y, Math.cos(q.a) * v, Math.sin(q.a) * v).by = f.skin;
              });
              this.events.push({ e: 'salvo', foe: f });
            }
          }
          // he is bored: up and away
          if (f.t > 17) f.a = -320;
          break;
        }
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

  /** what a captain is about to let go of, and where it will fly */
  lanes(f: Foe): Lane[] {
    if (f.skin === 0) return [-1, 1].map((s) => ({ x: f.x + s * 34, y: f.y + 6, a: Math.PI / 2 }));
    if (f.skin === 3) return [-1, 0, 1].map((o) => ({ x: f.x + o * 34, y: f.y + 26, a: Math.atan2(290, o * 42) }));
    const n = this.heat >= 5 ? 5 : 3;
    return Array.from({ length: n }, (_, i) => ({ x: f.x, y: f.y + 24, a: f.aim + (i - (n - 1) / 2) * 0.27 }));
  }

  /** Six bosses, each with two tricks and a showpiece, in an order he makes up on the spot. */
  private bossActs(f: Foe, dt: number) {
    const kind = BOSSES[f.skin];
    // from the fifth boss on they have a little more of everything
    const round = Math.min(3, Math.floor(this.bosses / 4));
    const angry = f.size > 0;
    const rest = Math.max(0.75, (angry ? 1.15 : 1.7) - this.bosses * 0.08);
    const home = this.bossY;
    f.actT -= dt;
    f.b += dt;
    f.guard = Math.max(0, f.guard - dt);
    const showpiece = () => {
      f.shots = 0;
      f.a = TRICKS.indexOf('big') + 1;
      f.act = 'big';
      f.actT = 0.95;
      this.events.push({ e: 'charge', foe: f, act: `${kind}-big` });
    };
    if (f.act === 'enter') {
      // he drops in, a little too far, and swings back up
      const u = clamp(1 - f.actT / 2.6, 0, 1);
      const q = Math.min(1, u / 0.62);
      f.y = -150 + (home + 150) * (1 + 2.4 * (q - 1) ** 3 + 1.4 * (q - 1) ** 2);
      if (f.actT <= 0) {
        f.act = 'move';
        f.actT = 1;
      }
      return;
    }
    const sweeping = kind === 'moon' && f.act === 'big';
    if (!sweeping) f.x += (W / 2 + Math.sin(f.b * (0.7 + this.bosses * 0.04)) * (kind === 'moon' ? 64 : 88) - f.x) * (1 - Math.exp(-dt * 5));
    f.y = home + Math.sin(f.b * 1.5) * 12;
    if (f.act === 'rage') {
      // he stamps and steams, and for a moment throws nothing at all
      f.x += Math.sin(f.t * 46) * 2.2;
      // and then the showpiece once more, bigger
      if (f.actT <= 0) showpiece();
      return;
    }
    const clean = () => {
      this.shots.forEach((s) => (s.dead = true));
      this.beams.forEach((q) => (q.dead = true));
    };
    if (f.hp <= f.max * RAGE_AT && !f.size) {
      f.size = 1;
      f.stage = 2;
      f.act = 'rage';
      f.actT = 1.35;
      f.guard = 1.8;
      clean();
      this.events.push({ e: 'rage', foe: f, kind });
      return;
    }
    if (f.hp <= f.max * SHOW_AT && !f.stage) {
      f.stage = 1;
      f.guard = 1.2;
      clean();
      this.events.push({ e: 'stage', foe: f, kind });
      showpiece();
      return;
    }
    if (f.act === 'move') {
      if (f.actT > 0) return;
      f.shots = 0;
      // never the same trick twice in a row; his showpiece is not the first thing he does
      const last = TRICKS[f.a - 1];
      const now = this.pick(TRICKS.filter((q) => q !== last && (last || q !== 'big')));
      f.a = TRICKS.indexOf(now) + 1;
      f.act = now;
      f.actT = now === 'big' ? 0.85 : 0.6;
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
    const quick = Math.min(1.7, 0.88 + this.bosses * 0.09);
    const fan = (what: ShotKind, n: number, wide: number, speed: number, mid = down) => {
      for (let i = 0; i < n; i++) {
        const a = mid + (n > 1 ? (i / (n - 1) - 0.5) * wide : 0);
        this.fire(what, f.x + Math.cos(a) * 46, f.y + 26 + Math.sin(a) * 26, Math.cos(a) * speed * quick, Math.sin(a) * speed * quick);
      }
    };
    // the first boss of a flight keeps his showpiece short, an angry one makes more of it
    const more = (this.bosses ? 0 : -1) + (angry ? 1 : 0) + Math.min(1, round);
    const spit = (what: ShotKind, y = 30) => this.events.push({ e: 'throw', foe: f, x: f.x, y: f.y + y, kind: what });
    if (f.act === 'big') {
      switch (kind) {
        case 'vacuum':
          // whirlwinds that wander down through the sky
          every(0.85, 3 + more, (i) => {
            const s = i % 2 ? 1 : -1;
            const t = this.fire('twister', clamp(f.x + s * this.rnd(30, 84), 60, W - 60), f.y + 46, s * 60, 112 * quick);
            t.a = t.x;
            t.b = s * this.rnd(38, 56);
            spit('twister', 46);
          });
          return;
        case 'cucumber':
          // gherkins with a fuse: they land where Dudley is now, so he had better not stay there
          every(0.95, 3 + more, () => {
            const at = { x: clamp(this.pilot.x + this.rnd(-16, 16), 24, W - 24), y: clamp(this.pilot.y - 34, f.y + 130, this.h - 80) };
            const s = this.fire('pickle', f.x + 40, f.y + 10, 0, 0);
            const fuse = 1.45;
            s.a = fuse;
            s.b = at.y;
            s.vx = (at.x - s.x) / fuse;
            s.vy = (at.y - s.y) / fuse;
            s.spin = 7;
            spit('pickle', 10);
          });
          return;
        case 'moon': {
          // he slides to one side and shines a road of light over a part of the sky
          if (!f.shots) {
            f.shots = 1;
            f.vx = this.pilot.x > W / 2 ? 1 : -1;
            const wide = W * Math.min(0.6, 0.48 + this.bosses * 0.02);
            const on = 1.8;
            const wait = 1.35;
            this.beam('moon', f.vx > 0 ? W - 34 : 34, 24, wait, on, (-f.vx * (wide - 34)) / on);
            f.actT = wait + on + 0.15;
          }
          const ray = this.beams.find((q) => q.kind === 'moon');
          if (ray) f.x += (ray.x - f.x) * (1 - Math.exp(-dt * (ray.wait > 0 ? 6 : 30)));
          if (f.actT <= 0) done();
          return;
        }
        case 'woof':
          // WOOF! Rings of sound, each with a hole in it
          every(1.1, 3 + more, (i) => {
            const n = 17;
            const hole = clamp(Math.round(n / 2 + (((this.pilot.x - W / 2) / W) * n) / 1.6 + (i % 2 ? 2.5 : -2.5)), 3, n - 4);
            for (let k = 0; k < n; k++) {
              if (Math.abs(k - hole) < 2.5) continue;
              const a = Math.PI * (0.05 + (0.9 * k) / (n - 1));
              const s = this.fire('bark', f.x + Math.cos(a) * 40, f.y + 14 + Math.sin(a) * 30, Math.cos(a) * 130 * quick, Math.sin(a) * 130 * quick);
              s.rot = a;
            }
            spit('bark', 14);
          });
          return;
        case 'kraken':
          // arms come down right above his head
          every(0.85, 4 + more, () => this.beam('arm', clamp(this.pilot.x, 22, W - 22), 15, Math.max(0.95, 1.4 - this.bosses * 0.1), 0.4));
          return;
        case 'duck':
          // the shower: first the odd lanes, then the even ones
          every(1.5, 2 + Math.max(0, more), (i) => {
            for (let k = 0; k < 5; k++) if (k % 2 === (i + (f.size ? 1 : 0)) % 2) this.beam('water', (k + 0.5) * (W / 5), 20, 1.1, 0.7);
          });
          return;
      }
    }
    if (kind === 'kraken') {
      // a sprinkler of wool, or balls that jump off the walls
      if (f.act === 'one')
        every(0.17, angry ? 21 : 15, (i) => {
          const a = down + Math.sin(i * 0.52) * 1.05;
          this.fire('wool', f.x + Math.cos(a) * 40, f.y + 34, Math.cos(a) * 150 * quick, Math.sin(a) * 150 * quick).spin = 5;
          if (i % 3 === 0) spit('wool');
        });
      else
        every(0.72, 3 + Math.min(1, round), (i) => {
          fan('wool', 4 + (i % 2), 2.3, 158);
          spit('wool');
        });
      return;
    }
    if (kind === 'duck') {
      if (f.act === 'one')
        // a little fleet, bobbing on waves nobody sees
        every(0.44, angry ? 8 : 6, (i) => {
          const s = this.fire('duckling', clamp(f.x + ((i % 3) - 1) * 74, 44, W - 44), f.y + 40, 0, 112 * quick);
          s.a = s.x;
          s.b = (i % 2 ? 1 : -1) * 34;
          spit('duckling', 40);
        });
      else
        every(0.7, 3 + Math.min(1, round), (i) => {
          fan('soap', 6 + (i % 2), 2.2, 116, down + (i % 2 ? 0.12 : -0.12));
          spit('soap');
        });
      return;
    }
    if (kind === 'vacuum') {
      if (f.act === 'one') {
        // breathe in: the plane is dragged along, dust bunnies fly in from below
        this.wind = Math.min(1, this.wind + dt * 5);
        every(0.42, 6 + round * 2, (i) => this.fire('bunny', i % 2 ? 24 : W - 24, this.h * this.rnd(0.35, 0.6), (i % 2 ? 1 : -1) * 92 * quick, -34));
      } else
        every(0.5, angry ? 5 : 4, (i) => {
          fan('bunny', 4 + (i % 2) + Math.min(1, round), 1.7, 142);
          spit('bunny');
        });
    } else if (kind === 'cucumber') {
      if (f.act === 'one')
        every(0.13, angry ? 24 : 17, (i) => {
          this.spin(f, 'slice', i * 0.46, 138 * quick);
          if (i % 3 === 0) spit('slice');
        });
      else
        every(0.62, 3 + round, () => {
          this.volley(f, 'slice', 3, 0.42, 178 * quick);
          spit('slice');
        });
    } else if (kind === 'moon') {
      if (f.act === 'one')
        every(0.55, 4, (i) => {
          fan('shard', 6 + (angry ? 1 : 0) + Math.min(1, round), 2.5, 128, down + (i % 2 ? 0.16 : -0.16));
          spit('shard');
        });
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
        spit('bone');
      });
    } else
      every(0.4, angry ? 6 : 4, () => {
        this.aim('ball', f.x + this.rnd(-30, 30), f.y + 34, 186 * quick);
        spit('ball');
      });
  }

  private beam(kind: BeamKind, x: number, w: number, wait: number, on: number, vx = 0) {
    const b: Beam = { id: this.ids++, kind, x, vx, w, wait, on, t: 0, dead: false };
    this.beams.push(b);
    this.events.push({ e: 'aimed', beam: b });
    return b;
  }
  private moveBeams(dt: number) {
    for (const b of this.beams) {
      if (b.wait > 0) {
        b.wait -= dt;
        if (b.wait <= 0) this.events.push({ e: 'strike', beam: b });
        continue;
      }
      b.t += dt;
      b.x += b.vx * dt;
      if (b.t >= b.on) b.dead = true;
    }
  }

  private fire(kind: ShotKind, x: number, y: number, vx: number, vy: number): Shot {
    const r = { bubble: 8, zap: 9, slice: 10, bone: 11, bunny: 12, shard: 9, ball: 9, twister: 21, pickle: 13, bark: 9, wool: 10, duckling: 12, soap: 11 }[kind];
    const s: Shot = { kind, x, y, vx, vy, r, t: 0, rot: 0, spin: kind === 'slice' || kind === 'ball' ? 4 : 0, a: 0, b: 0, by: 0, dead: false };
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
      if ((s.kind === 'ball' || s.kind === 'wool') && ((s.x < 10 && s.vx < 0) || (s.x > W - 10 && s.vx > 0))) s.vx *= -1;
      if (s.kind === 'twister' || s.kind === 'duckling') {
        // they wander around their own line
        const x = clamp(s.a + Math.sin(s.t * (s.kind === 'twister' ? 2 : 2.6)) * s.b, 14, W - 14);
        s.vx = dt > 0 ? (x - s.x) / dt : 0;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.kind === 'pickle' && s.t >= s.a) {
        s.dead = true;
        this.events.push({ e: 'split', x: s.x, y: s.y, kind: s.kind });
        const n = 6;
        const from = this.rnd(0, 1);
        for (let i = 0; i < n; i++) {
          const a = ((i + from) / n) * Math.PI * 2;
          this.fire('slice', s.x + Math.cos(a) * 14, s.y + Math.sin(a) * 14, Math.cos(a) * 98, Math.sin(a) * 98);
        }
      }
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
    // every heart makes the next one wait a little longer: so a flight comes to an end some day
    const wait = this.healed * 14;
    if (p.hearts <= 1 && this.sinceHeart > 24 + wait) return 'heart';
    // the gun has to keep up with the nightmares
    if (p.weapon < 3 || (p.weapon < Math.min(MAX_WEAPON, 2 + this.heat * 0.8) && this.r() < 0.55)) return 'power';
    const bag: DropKind[] = ['laser', 'fish', 'wing', 'shield', 'storm', 'orbit', 'nip', 'slow', 'bomb', 'magnet'];
    if (p.weapon < MAX_WEAPON) bag.push('power');
    if (p.hearts < p.most && this.sinceHeart > 45 + wait) bag.push('heart', 'heart');
    // now and then one he already has: two of the same make a super one
    const again = (Object.keys(LASTS) as Timed[]).filter((k) => p.left[k] > 2 && !p.plus[k]);
    if (again.length && this.r() < 0.3) return this.pick(again);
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
    const again = d.kind in p.left && p.left[d.kind as Timed] > 0;
    this.events.push({ e: 'take', kind: d.kind, x: d.x, y: d.y, plus: again });
    switch (d.kind) {
      case 'dust':
        this.score += this.mult;
        // the sky gets fuller of stardust as the waves go by: it takes more of it
        this.charge((0.008 / (1 + Math.max(0, this.heat - 2) * 0.3)) * (p.plus.magnet ? 2 : 1) * (1 + this.perk('purr') * 0.4));
        return;
      case 'power':
        if (p.weapon < MAX_WEAPON) p.weapon++;
        else this.score += 50;
        return;
      case 'heart':
        this.sinceHeart = 0;
        this.healed++;
        if (p.hearts < p.most) p.hearts++;
        else this.score += 50;
        return;
      case 'bomb':
        this.bang(p.x, p.y - 60, 260, 26);
        this.shots.forEach((s) => (s.dead = true));
        this.beams.forEach((q) => (q.dead = true));
        return;
      default: {
        const full = this.lasts(d.kind);
        p.left[d.kind] = again ? Math.min(full * 1.4, p.left[d.kind] + full * 0.8) : full;
        p.plus[d.kind] = again;
      }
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
    for (const q of this.beams) q.dead = true;
    for (const f of this.foes) {
      if (m.hit.has(f.id) || Math.hypot(f.x - m.x, f.y - m.y) > m.r + f.r) continue;
      m.hit.add(f.id);
      this.hurt(f, f.kind === 'boss' ? 30 + f.max * 0.09 : 60 * this.tough, f.x, f.y);
    }
    if (m.r > this.h * 1.25) this.meow = null;
  }

  /** an explosion that hurts nightmares, not Dudley */
  private bang(x: number, y: number, r: number, dmg: number) {
    this.events.push({ e: 'bang', x, y, r });
    for (const f of [...this.foes]) if (!f.dead && Math.hypot(f.x - x, f.y - y) < r + f.r) this.hurt(f, f.kind === 'boss' ? dmg * this.help(f) : dmg * this.tough, f.x, f.y);
  }

  /* ---------------- hits ---------------- */

  private hurt(f: Foe, dmg: number, x: number, y: number, beam = false) {
    if (f.dead) return;
    if (f.kind === 'boss') {
      if (f.act === 'enter') return;
      if (f.guard > 0) {
        if (!beam) this.events.push({ e: 'ping', x, y });
        return;
      }
      // no act of the fight can be skipped, however strong the plane is
      const gate = f.size ? 0 : f.max * (f.stage ? RAGE_AT : SHOW_AT);
      if (f.hp - dmg < gate) dmg = Math.max(0, f.hp - gate);
    }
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
    const base = f.kind === 'rock' ? POINTS.rock * f.size : f.kind === 'boss' ? POINTS.boss + Math.min(8, this.bosses) * 250 : POINTS[f.kind];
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
      this.beams.forEach((q) => (q.dead = true));
      for (const o of this.foes) if (!o.dead && o !== f) this.hurt(o, 1e6, o.x, o.y);
      dust(26);
      // a boss always leaves something good behind
      this.drop('power', f.x - 44, f.y, -40, -60);
      this.drop(this.pilot.hearts < this.pilot.most ? 'heart' : 'bomb', f.x + 44, f.y, 40, -60);
      this.drop(this.pick<DropKind>(['laser', 'fish', 'wing', 'shield', 'storm', 'orbit']), f.x, f.y, 0, -110);
      this.boss = null;
      this.wind = 0;
      this.queue = [];
      // a moment to watch him go and to pick everything up, then on to the next wave
      this.calm = 2.6;
      this.offer = this.gifts();
      this.nextWave();
      return;
    }
    this.events.push({ e: 'pop', foe: f, points });
    // a full sky is a sky full of presents
    if (f.kind !== 'crate') this.treat -= f.kind === 'rock' && f.size === 1 ? 0.6 : 1;
    if (this.treat <= 0 && f.y > 0) {
      this.treat = Math.min(TREAT.most, TREAT.first + ++this.treats * TREAT.more) * (1 - this.perk('lucky') * 0.2);
      this.events.push({ e: 'treat', x: f.x, y: f.y });
      this.drop(this.present(), f.x, f.y, 0, -90);
    }
    if (f.kind === 'rock') {
      if (f.size > 1) for (const s of [-1, 1]) this.rock(f.size - 1, f.x + s * f.r * 0.5, f.y, f.vy * 0.9 + this.rnd(-10, 24), s * this.rnd(34, 78), f.skin);
      dust(f.size);
    } else if (f.kind === 'yarn') {
      for (let i = 0; i < 4; i++) this.rock(1, f.x + (i - 1.5) * 14, f.y, this.rnd(50, 100), (i - 1.5) * 46, 1);
      dust(5);
    } else if (f.kind === 'clock') {
      dust(2);
      this.bang(f.x, f.y, 92, 9);
    } else if (f.kind === 'captain') {
      this.drop(this.present(), f.x, f.y, 0, -90);
      dust(14);
    } else if (f.kind === 'crate') this.drop(this.present(), f.x, f.y, 0, -90);
    else if (f.kind === 'gold') dust(20);
    else dust(f.kind === 'cloud' || f.kind === 'ufo' ? 4 : 2);
  }

  /** three different presents out of the wreck */
  private gifts(): Perk[] {
    const free = PERKS.filter((q) => this.perk(q.id) < q.max).map((q) => q.id);
    const out: Perk[] = [];
    while (out.length < 3 && free.length) out.push(free.splice(Math.floor(this.r() * free.length), 1)[0]);
    return out;
  }

  private ouch() {
    const p = this.pilot;
    if (p.safe > 0 || p.left.nip > 0 || this.over) return;
    if (p.left.shield > 0) {
      // a super bubble takes two
      if (p.plus.shield) p.plus.shield = false;
      else p.left.shield = 0;
      p.safe = 1.1;
      this.events.push({ e: 'ouch', x: p.x, y: p.y, saved: true });
      return;
    }
    p.hearts--;
    this.chain = 0;
    p.safe = 2.3;
    // what he has collected he keeps: a hit costs a heart and the chain, never his gun or his presents
    this.events.push({ e: 'ouch', x: p.x, y: p.y, saved: false });
    // some room to breathe
    for (const s of this.shots) if (Math.hypot(s.x - p.x, s.y - p.y) < 130) s.dead = true;
    if (p.hearts <= 0 && this.perk('nine')) {
      p.perks.nine = 0;
      p.hearts = 2;
      this.events.push({ e: 'nine', x: p.x, y: p.y });
      this.meter = 1;
      this.roarNow();
      p.safe = 3;
      return;
    }
    if (p.hearts <= 0) {
      this.over = true;
      this.events.push({ e: 'over', x: p.x, y: p.y });
    }
  }

  private collide() {
    for (const b of this.bullets) {
      if (b.dead) continue;
      const reach = b.kind === 'giant' ? 15 : b.kind === 'fish' ? 9 : 6;
      for (const f of this.foes) {
        if (f.dead || f.y < -f.r) continue;
        const dx = f.x - b.x;
        const dy = f.y - b.y;
        const rr = f.r + reach;
        if (dx * dx + dy * dy > rr * rr) continue;
        if (b.kind === 'giant') {
          if (b.target === f.id) continue;
          b.target = f.id;
          this.hurt(f, b.dmg, b.x, b.y);
          if ((b.dmg *= 0.82) < 1.4 || f.kind === 'boss') b.dead = true;
          break;
        }
        b.dead = true;
        this.hurt(f, b.kind === 'star' ? b.dmg : b.dmg * this.help(f), b.x, b.y);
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
    if (p.safe <= 0 && this.beams.some((q) => q.wait <= 0 && !q.dead && Math.abs(q.x - p.x) < q.w * 0.82 + 6 && p.y > this.bossY)) this.ouch();
  }
}
