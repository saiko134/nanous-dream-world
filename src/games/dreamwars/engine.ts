/**
 * Dream Wars on the screen: turns the world (world.ts) into pictures, sparks,
 * shaking and sound, and the finger into flying.
 */
import type { CatLook } from '../../cat/CatRig';
import { haptic, sfx } from '../../core/feedback';
import { Pace, power } from '../../core/power';
import { audio } from '../../core/audio/engine';
import type { MusicTheme } from '../../core/audio/engine';
import { clamp } from '../../core/util';
import { bossArt, warsArt, type Art, type BossArt, type LightName } from './art';
import { Batch, type Ink, type Pic, type RGB } from './batch';
import { CALM, CAPTAIN, drawAim, drawMarks, drawOrb, drawThrown } from './bosses/attacks';
import { paintBoss } from './bosses/portrait';
import { calmPose } from './bosses/rigs';
import { BossShow } from './bosses/show';
import { PERK_MAP, type Perk } from './perks';
import { SHEET, type SpriteName } from './sheet';
import { AIM, BOSSES, BOSS_EVERY, BOSS_NAMES, CHAIN_STEP, LASTS, MAX_MULT, MAX_WEAPON, MOODS, W, World, type BossKind, type DropKind, type Foe, type GameEvent, type ShotKind, type Timed } from './world';

export interface WarsResult {
  points: number;
  wave: number;
  pops: number;
  bosses: number;
  timeMs: number;
}
export interface WarsSnapshot {
  ready: boolean;
  phase: 'wait' | 'play' | 'over';
  score: number;
  hearts: number;
  /** how many hearts fit in */
  most: number;
  mult: number;
  /** how far to the next multiplier: 0..1 */
  chain: number;
  wave: number;
  zone: number;
  weapon: number;
  meter: number;
  boss: { name: string; hp: number; id: number; kind: BossKind; face: string; mad: boolean } | null;
  timers: { kind: Timed; left: number; plus: boolean }[];
  /** three presents out of the wreck: the sky waits until one is picked */
  offer: Perk[] | null;
  perks: Partial<Record<Perk, number>>;
  /** the showpiece of a boss is announced */
  special: { id: number; text: string } | null;
  banner: { id: number; kind: 'wave' | 'boss' | 'down'; big: string; small: string; face?: string } | null;
  toast: { id: number; text: string } | null;
  /** back from a pause: everything waits for the finger */
  still: boolean;
  /** counts up at every hit / MEOW, so the screen can flash */
  hurt: number;
  roar: number;
}
export interface WarsHooks {
  /** points and pops since the last call (a few times a second) */
  onPoints(points: number, pops: number, bosses: number): void;
  onBoss(kind: BossKind): void;
  onOver(r: WarsResult): void;
}

/** colours are asked for by name all over the drawing code, many times a frame */
const COLOURS = new Map<string, RGB>();
function hex(s: string): RGB {
  let c = COLOURS.get(s);
  if (!c) {
    const n = parseInt(s.slice(1), 16);
    COLOURS.set(s, (c = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]));
  }
  return c;
}

export const ZONES: { name: string; sky: [RGB, RGB, RGB]; cloud: RGB; star: RGB; planet: LightName }[] = [
  { name: 'Twilight Clouds', sky: [hex('#251a63'), hex('#7a49b4'), hex('#f59cc0')], cloud: hex('#ffd0e4'), star: hex('#fff0c8'), planet: 'planet2' },
  { name: 'Candy Nebula', sky: [hex('#3b1258'), hex('#b83f94'), hex('#ffb07c')], cloud: hex('#ffd9b8'), star: hex('#ffd6f4'), planet: 'planet0' },
  { name: 'Toybox Galaxy', sky: [hex('#0c1242'), hex('#2f44a4'), hex('#5cc3ec')], cloud: hex('#c4ecff'), star: hex('#ffffff'), planet: 'planet1' },
  { name: 'Aurora Bay', sky: [hex('#06233f'), hex('#0f7274'), hex('#8fe8a8')], cloud: hex('#d2ffe6'), star: hex('#d8fff0'), planet: 'planet0' },
  { name: 'Golden Dream', sky: [hex('#3c0f36'), hex('#b8385f'), hex('#ffd36c')], cloud: hex('#ffeec0'), star: hex('#fff3b0'), planet: 'planet2' },
];

const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const WHITE: RGB = [1, 1, 1];
const GOLD = hex('#ffd45c');
const PINK = hex('#ff8fc4');
const CYAN = hex('#8df0ff');
const RAINBOW = ['#ff6f8f', '#ffa84a', '#ffe45c', '#7fe6a0', '#7fc4ff', '#c79bff'].map(hex);
/** what the pieces of every rock look like */
const ROCK_BITS: RGB[][] = [
  [hex('#b9a6e6'), hex('#7a66b4')],
  [hex('#ffa3c6'), hex('#e0598f')],
  [hex('#b8f4ff'), hex('#5fd0f2')],
  [hex('#eab56c'), hex('#8a4f24')],
];
const FOE_BITS: Record<string, RGB[]> = {
  comet: [hex('#ffb04a'), hex('#ff6f5c')],
  bat: [hex('#a274e8'), hex('#6a3fae')],
  ghost: [hex('#ffffff'), hex('#c9b6ff')],
  cloud: [hex('#a5b0e6'), hex('#ffe45c')],
  ufo: [hex('#ffc3dd'), hex('#c6f59a')],
  yarn: [hex('#ff6f6a'), hex('#c22b45')],
  clock: [hex('#9fdcff'), hex('#ffe08a')],
  crate: [hex('#ff9cc4'), hex('#ffd45c')],
  gold: [hex('#fff28a'), hex('#ffa51c')],
  captain: [hex('#ffd84a'), hex('#c58bff'), hex('#ffffff')],
  boss: [hex('#ffe08a'), hex('#ff8fc4')],
};
/** the ones that are missing here have a drawing of their own (bosses/attacks.ts) */
const SHOT_SPRITE: Partial<Record<ShotKind, SpriteName>> = { zap: 'zap', slice: 'slice', bone: 'bone', bunny: 'bunny', shard: 'shard', ball: 'ball' };
const SHOT_GLOW: Partial<Record<ShotKind, RGB>> = {
  bubble: hex('#ff6fc4'),
  zap: hex('#ffe45c'),
  slice: hex('#9fe86a'),
  bone: hex('#ffffff'),
  bunny: hex('#c9b6ff'),
  shard: hex('#ffd45c'),
  ball: hex('#d8ff5c'),
};
const DROP_SPRITE: Record<Exclude<DropKind, 'dust'>, SpriteName> = {
  power: 'dPower',
  laser: 'dLaser',
  fish: 'dFish',
  wing: 'dWing',
  shield: 'dShield',
  magnet: 'dMagnet',
  slow: 'dSlow',
  storm: 'dStorm',
  orbit: 'dOrbit',
  nip: 'dNip',
  bomb: 'dBomb',
  heart: 'dHeart',
};
const DROP_GLOW: Record<DropKind, RGB> = {
  dust: PINK,
  power: hex('#ff9a3c'),
  laser: hex('#c79bff'),
  fish: hex('#ff8f6a'),
  wing: hex('#ffd45c'),
  shield: hex('#7fc4ff'),
  magnet: hex('#ff6f7f'),
  slow: hex('#8fd0ff'),
  storm: hex('#8fa8ff'),
  orbit: hex('#7fffd4'),
  nip: hex('#a8f06a'),
  bomb: hex('#a58aff'),
  heart: hex('#ff6f9c'),
};
const DROP_WORD: Record<Exclude<DropKind, 'dust'>, string> = {
  power: 'Power up!',
  laser: 'Rainbow laser!',
  fish: 'Fish rockets!',
  wing: 'Chick patrol!',
  shield: 'Bubble shield!',
  magnet: 'Stardust magnet!',
  slow: 'Snail time!',
  storm: 'Thunder paws!',
  orbit: 'Yarn guards!',
  nip: 'Catnip rush!',
  bomb: 'Moon bomb!',
  heart: 'Extra heart!',
};
/** two of the same: a super one */
const PLUS_WORD: Record<Timed, string> = {
  laser: 'SUPER laser!',
  fish: 'SUPER fish: two at a time!',
  wing: 'SUPER patrol: four chicks!',
  shield: 'SUPER bubble: two hits!',
  magnet: 'SUPER magnet: double dust!',
  slow: 'SUPER snail: almost frozen!',
  storm: 'SUPER thunder!',
  orbit: 'SUPER guards: five balls!',
  nip: 'SUPER catnip!',
};
/** what the showpiece of every boss is called */
const SPECIAL: Record<BossKind, string> = {
  vacuum: 'Dust Tornadoes',
  cucumber: 'Gherkin Grenades',
  moon: 'Moonlight Sweep',
  woof: 'The Mega Woof',
  kraken: 'Eight-Arm Slam',
  duck: 'Shower Time',
};
const BOSS_LINE: Record<BossKind, string> = {
  vacuum: 'It wants your fur',
  cucumber: 'It was behind you all along',
  moon: 'Somebody woke him up',
  woof: 'Best enemy of every cat',
  kraken: 'Eight arms and not one hug',
  duck: 'All hands to the bathtub!',
};
/** what the screen says before the name */
export const DANGER = 'Boss alert!';

/** a spark, a chip, a puff, a ring … */
interface Bit {
  p: Pic;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** size at the start and at the end */
  s0: number;
  s1: number;
  rot: number;
  spin: number;
  t: number;
  dur: number;
  a: number;
  add: number;
  tint: RGB;
  drag: number;
  fall: number;
  /** stretched along its own direction */
  long: number;
}
interface Words {
  text: string;
  x: number;
  y: number;
  t: number;
  size: number;
  tint: RGB;
}
interface Star {
  x: number;
  y: number;
  z: number;
  s: number;
  p: number;
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T>(l: T[]) => l[Math.floor(Math.random() * l.length)];

const EMPTY: WarsSnapshot = {
  ready: false,
  phase: 'wait',
  score: 0,
  hearts: 3,
  most: 3,
  mult: 1,
  chain: 0,
  wave: 0,
  zone: 0,
  weapon: 1,
  meter: 0,
  boss: null,
  timers: [],
  offer: null,
  perks: {},
  special: null,
  banner: null,
  toast: null,
  still: false,
  hurt: 0,
  roar: 0,
};

export class WarsGame {
  world: World;
  private canvas = document.createElement('canvas');
  private batch: Batch;
  private art: Art | null = null;
  private raf = 0;
  private last = 0;
  private pace = new Pace();
  private scale = 1;
  /** canvas dots per css pixel, and how much of it a slow phone draws */
  private dpr = 1;
  private sharp = power.scale;
  private ox = 0;
  private listeners = new Set<() => void>();
  private snap: WarsSnapshot = EMPTY;
  private phase: WarsSnapshot['phase'] = 'wait';
  private paused = false;
  private still = false;
  /** fingers off the glass: time slows down, so there is a moment to breathe or to reach for the button */
  private touch = false;
  private calm = 0;
  private dirty = true;
  private to = { x: W / 2, y: 0 };
  private fingers = new Map<number, { x: number; y: number }>();
  private keys = new Set<string>();
  private bits: Bit[] = [];
  private words: Words[] = [];
  private stars: Star[] = [];
  private clouds: { x: number; y: number; s: number; v: number; a: number }[] = [];
  private planet = { x: 70, y: 200, s: 1, v: 5, kind: 'planet2' as LightName };
  private time = 0;
  private trauma = 0;
  private slow = { left: 0, k: 1 };
  white = 0;
  private bank = 0;
  private zone = 0;
  private zoneT = 1;
  private zoneFrom = 0;
  private emitIn = 0;
  private banner: WarsSnapshot['banner'] = null;
  private toast: WarsSnapshot['toast'] = null;
  private toastT = 0;
  private bannerT = 0;
  private special: WarsSnapshot['special'] = null;
  private specialT = 0;
  /** the three presents are on the screen */
  private choosing = false;
  private bolts: { pts: { x: number; y: number }[]; t: number }[] = [];
  private ids = 1;
  private hurtN = 0;
  private roarN = 0;
  private sent = { score: 0, pops: 0, bosses: 0 };
  private kick = 0;
  private endT = 0;
  private popStep = 0;
  private popAt = 0;
  private pewAt = 0;
  private slowFrames = 0;
  private frames = 0;
  private laserOn = 0;
  /** the boss on stage, and the pictures of the one that is next */
  private show: BossShow | null = null;
  private next: { kind: BossKind; art: BossArt | null; face: string } | null = null;
  private face = '';
  private entrance = 0;
  private ro: ResizeObserver;
  private lost = false;

  constructor(
    private host: HTMLElement,
    look: CatLook,
    private hooks: WarsHooks,
  ) {
    this.canvas.className = 'dw-canvas';
    host.appendChild(this.canvas);
    this.batch = new Batch(this.canvas);
    this.world = new World(640);
    this.resize();
    this.to = { x: W / 2, y: this.world.h - 130 };
    this.world.pilot.y = this.to.y;
    for (let i = 0; i < (power.eco ? 26 : 54); i++) this.stars.push({ x: rnd(-60, W + 60), y: rnd(0, 900), z: rnd(0.25, 1), s: rnd(0.05, 0.16), p: rnd(0, 6) });
    for (let i = 0; i < (power.eco ? 2 : 4); i++) this.clouds.push({ x: rnd(-20, W + 20), y: rnd(-100, 800), s: rnd(0.8, 1.5), v: rnd(34, 62), a: rnd(0.16, 0.3) });
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    warsArt(look).then(
      (art) => {
        if (this.gone) return;
        this.art = art;
        this.batch.upload(art.canvas);
        this.invite();
        this.emit({ ready: true });
        this.dirty = true;
      },
      () => undefined,
    );
    host.addEventListener('pointerdown', this.down);
    window.addEventListener('pointermove', this.move);
    window.addEventListener('pointerup', this.up);
    window.addEventListener('pointercancel', this.up);
    window.addEventListener('keydown', this.key);
    window.addEventListener('keyup', this.keyUp);
    this.canvas.addEventListener('webglcontextlost', this.onLost);
    this.canvas.addEventListener('webglcontextrestored', this.onBack);
    this.raf = requestAnimationFrame(this.loop);
  }
  private gone = false;

  dispose() {
    this.gone = true;
    cancelAnimationFrame(this.raf);
    this.flushPoints();
    this.ro.disconnect();
    this.host.removeEventListener('pointerdown', this.down);
    window.removeEventListener('pointermove', this.move);
    window.removeEventListener('pointerup', this.up);
    window.removeEventListener('pointercancel', this.up);
    window.removeEventListener('keydown', this.key);
    window.removeEventListener('keyup', this.keyUp);
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onBack);
    this.batch.dispose();
    this.faces.forEach((url) => URL.revokeObjectURL(url));
    this.canvas.remove();
  }

  private onLost = (e: Event) => {
    e.preventDefault();
    this.lost = true;
  };
  private onBack = () => {
    this.lost = false;
    this.batch.setup();
    if (this.art) this.batch.upload(this.art.canvas);
    if (this.shown) this.batch.upload(this.shown.image, 1);
    this.dirty = true;
  };
  private shown: BossArt | null = null;
  private invited = 0;

  /** fetches the pictures of whoever comes next; he waits in the wings until they are there */
  private invite() {
    const kind = BOSSES[this.world.next];
    const w = this.world;
    const turn = ++this.invited;
    this.next = null;
    w.ready = false;
    bossArt(kind)
      .catch(() => null)
      .then((art) => {
        // somebody else was asked in the meantime
        if (this.gone || turn !== this.invited) return;
        if (art) {
          this.batch.upload(art.image, 1);
          this.shown = art;
        }
        const next = (this.next = { kind, art, face: '' });
        const go = () => (w.ready ||= turn === this.invited);
        // his portrait a little later (not two jobs in one frame), and he waits for it: it hangs beside his bar all fight long
        if (art)
          setTimeout(() => {
            if (!this.gone)
              this.portrait(art, (url) => {
                next.face = url;
                go();
              });
          }, 160);
        setTimeout(go, art ? 2500 : 0);
      });
  }
  /** his head for the alarm and for his bar */
  private portrait({ kind, image }: BossArt, done: (url: string) => void) {
    const had = this.faces.get(kind);
    if (had) return done(had);
    const cv = document.createElement('canvas');
    cv.width = 340;
    cv.height = 300;
    const c = cv.getContext('2d')!;
    paintBoss(c, kind, image, { ...calmPose(2.1), act: 'enter', rage: 0.8, lx: 0, ly: -0.5 }, 170, 162, 1.42);
    cv.toBlob(
      (blob) => {
        if (!blob || this.gone) return;
        const url = URL.createObjectURL(blob);
        this.faces.set(kind, url);
        done(url);
      },
      'image/webp',
      0.86,
    );
  }
  private faces = new Map<BossKind, string>();

  private resize() {
    const r = this.host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.dpr = Math.min(power.eco ? 1.6 : 2, window.devicePixelRatio || 1) * this.sharp;
    this.canvas.width = Math.round(r.width * this.dpr);
    this.canvas.height = Math.round(r.height * this.dpr);
    // the sky is 360 wide; on a tablet or a computer it stands in the middle
    const css = Math.min(r.width / W, r.height / 600);
    this.scale = css * this.dpr;
    this.ox = (this.canvas.width - W * this.scale) / 2;
    this.world.h = this.canvas.height / this.scale;
    this.dirty = true;
  }

  /* ---------------- the finger ---------------- */

  private css() {
    return this.scale / this.dpr;
  }
  private down = (e: PointerEvent) => {
    if (this.paused || this.phase === 'over' || !this.art) return;
    this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.touch = e.pointerType === 'touch';
    this.wake();
  };
  /** the first touch: off he goes, or on he goes after a pause */
  private wake() {
    if (this.phase === 'wait') this.start();
    else if (this.still) {
      this.still = false;
      this.emit();
    }
  }
  private move = (e: PointerEvent) => {
    const f = this.fingers.get(e.pointerId);
    if (!f || this.paused) return;
    // the plane goes where the finger goes, a little faster, and is never hidden under it
    const k = 1.22 / this.css();
    this.to.x = clamp(this.to.x + (e.clientX - f.x) * k, 14, W - 14);
    this.to.y = clamp(this.to.y + (e.clientY - f.y) * k, this.world.h * 0.16, this.world.h - 46);
    f.x = e.clientX;
    f.y = e.clientY;
  };
  private up = (e: PointerEvent) => void this.fingers.delete(e.pointerId);
  private key = (e: KeyboardEvent) => {
    if (this.paused || this.phase === 'over' || !this.art) return;
    const k = e.key.toLowerCase();
    if (k === ' ') {
      e.preventDefault();
      if (this.phase === 'wait' || this.still) this.wake();
      else this.roar();
      return;
    }
    if (!['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's'].includes(k)) return;
    e.preventDefault();
    this.keys.add(k);
    this.touch = false;
    this.wake();
  };
  private keyUp = (e: KeyboardEvent) => void this.keys.delete(e.key.toLowerCase());

  private start() {
    this.phase = 'play';
    sfx('warsGo');
    haptic('medium');
    this.emit();
  }

  /** the big MEOW (button or space bar) */
  roar() {
    if (this.phase !== 'play' || this.paused || this.still) return false;
    return this.world.roarNow();
  }

  setPaused(p: boolean) {
    if (this.paused && !p && this.phase === 'play') this.still = true;
    this.paused = p;
    this.fingers.clear();
    this.keys.clear();
    this.flushPoints();
    this.dirty = true;
    if (this.still) this.emit();
  }

  /** one of the three presents of a boss */
  choose(p: Perk) {
    if (!this.choosing) return;
    this.world.choose(p);
    this.choosing = false;
    this.still = true;
    sfx('warsPick', { important: true });
    haptic('success');
    const q = this.world.pilot;
    const tint = hex(PERK_MAP[p].tint);
    this.flash(q.x, q.y, 4, tint, 0.5);
    for (const k of [0.3, 0.2]) this.ring(q.x, q.y, k, 2.4, tint, 0.6);
    this.burst(q.x, q.y, 22, 260, [tint, WHITE, GOLD], { pics: ['star', 'spark'], add: 0.5, fall: -30 });
    this.say2(`${PERK_MAP[p].name}!`);
  }

  /** the little picture of a present, for the timers on the screen */
  iconOf(kind: Timed): string {
    return this.spriteOf(DROP_SPRITE[kind], 64);
  }
  /** any sticker of the sheet as a picture of its own */
  spriteOf(name: SpriteName, size: number): string {
    let url = this.icons.get(name);
    if (!url && this.art) {
      const q = SHEET.cells[name];
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const k = Math.min(size / q.w, size / q.h);
      c.getContext('2d')!.drawImage(this.art.canvas, q.x, q.y, q.w, q.h, (size - q.w * k) / 2, (size - q.h * k) / 2, q.w * k, q.h * k);
      url = c.toDataURL();
      this.icons.set(name, url);
    }
    return url ?? '';
  }
  private icons = new Map<SpriteName, string>();

  /* ---------------- what the screen around it needs to know ---------------- */

  subscribe = (f: () => void) => {
    this.listeners.add(f);
    return () => void this.listeners.delete(f);
  };
  getSnapshot = () => this.snap;

  private emit(extra: Partial<WarsSnapshot> = {}) {
    const w = this.world;
    const b = w.boss;
    this.snap = {
      ready: !!this.art,
      phase: this.phase,
      score: w.score,
      hearts: Math.max(0, w.pilot.hearts),
      most: w.pilot.most,
      mult: w.mult,
      chain: w.mult >= MAX_MULT ? 1 : (w.chain % CHAIN_STEP) / CHAIN_STEP,
      wave: w.wave,
      zone: this.zone,
      weapon: w.pilot.weapon,
      meter: Math.round(w.meter * 50) / 50,
      boss: b ? { name: BOSS_NAMES[BOSSES[b.skin]], hp: Math.max(0, b.hp / b.max), id: b.id, kind: BOSSES[b.skin], face: this.face, mad: b.size > 0 } : null,
      timers: (Object.keys(LASTS) as Timed[])
        .filter((k) => w.pilot.left[k] > 0)
        .map((k) => ({ kind: k, left: Math.round(Math.min(1, w.pilot.left[k] / w.lasts(k)) * 40) / 40, plus: w.pilot.plus[k] })),
      offer: this.choosing ? w.offer : null,
      perks: w.pilot.perks,
      special: this.special,
      banner: this.banner,
      toast: this.toast,
      still: this.still,
      hurt: this.hurtN,
      roar: this.roarN,
      ...extra,
    };
    this.listeners.forEach((f) => f());
  }
  /** books the points; saving is not free, so only every few seconds and at quiet moments */
  private flushPoints() {
    const w = this.world;
    this.bookIn = 5;
    const d = { p: w.score - this.sent.score, k: w.pops - this.sent.pops, b: w.bosses - this.sent.bosses };
    if (!d.p && !d.k && !d.b) return;
    this.sent = { score: w.score, pops: w.pops, bosses: w.bosses };
    this.hooks.onPoints(d.p, d.k, d.b);
  }
  private bookIn = 5;
  result(): WarsResult {
    const w = this.world;
    return { points: w.score, wave: w.wave, pops: w.pops, bosses: w.bosses, timeMs: Math.round(w.t * 1000) };
  }

  /* ---------------- every frame ---------------- */

  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop);
    if (document.hidden || this.lost || !this.art) {
      this.last = now;
      return;
    }
    if (this.paused && !this.dirty) {
      this.last = now;
      return;
    }
    if (!this.pace.due(now, power.half ? 30 : 60)) return;
    const ms = now - this.last;
    this.last = now;
    if (!this.paused) {
      this.measure(ms);
      this.update(clamp(ms / 1000, 0, 0.05));
    }
    this.dirty = false;
    this.draw();
  };

  /** a phone that cannot keep up draws fewer dots, then fewer sparks */
  private measure(ms: number) {
    if (power.half || ms > 100) return;
    this.frames++;
    if (ms > 21) this.slowFrames++;
    if (this.frames < 90) return;
    const bad = this.slowFrames > this.frames * 0.45;
    this.frames = this.slowFrames = 0;
    if (!bad) return;
    if (this.sharp > 0.55) {
      this.sharp *= 0.82;
      this.resize();
    } else if (!power.eco) power.set({ eco: true });
  }

  private update(real: number) {
    this.time += real;
    if (this.slow.left > 0) {
      this.slow.left -= real;
      if (this.slow.left <= 0) this.slow.k = 1;
    }
    const idle = this.touch && this.phase === 'play' && !this.fingers.size;
    this.calm = clamp(this.calm + real * (idle ? 5 : -9), 0, 1);
    const k = (this.slow.left > 0 ? this.slow.k : 1) * (1 - this.calm * 0.72);
    const dt = real * k;
    this.trauma = Math.max(0, this.trauma - real * 1.7);
    this.white = Math.max(0, this.white - real * 2.6);
    this.kick = Math.max(0, this.kick - real * 9);
    this.zoneT = Math.min(1, this.zoneT + real / 3);
    const w = this.world;
    if (this.phase === 'play' && (this.still || this.choosing)) {
      this.moveBits(real);
      this.moveSky(real * 0.3);
      return;
    }
    if (this.phase === 'play') {
      this.steer(real);
      // two small steps instead of one big one: nothing flies through anything
      const n = dt > 0.02 ? 2 : 1;
      for (let i = 0; i < n; i++) w.step(dt / n, this.to);
      for (const e of w.events) this.on(e);
      w.events.length = 0;
    } else if (this.phase === 'wait') {
      this.entrance = Math.min(1, this.entrance + real * 1.1);
      w.pilot.x = W / 2 + Math.sin(this.time * 1.2) * 5;
      const home = w.h - 150;
      const e = 1 - (1 - this.entrance) ** 3;
      w.pilot.y = home + (1 - e) * 220 + Math.sin(this.time * 2) * 4;
      this.to = { x: w.pilot.x, y: w.pilot.y };
    } else {
      w.step(dt, this.to);
      w.events.length = 0;
      this.endT += real;
      if (this.endT > 1.9 && this.endT < 100) {
        this.endT = 100;
        this.flushPoints();
        this.hooks.onOver(this.result());
      }
    }
    const lean = clamp(w.pilot.vx / 330, -1, 1);
    this.bank += (lean - this.bank) * (1 - Math.exp(-real * 12));
    if (this.show) {
      this.show.update(dt);
      if (this.show.done) {
        this.show = null;
        this.invite();
        if (this.phase === 'play') {
          this.enter(this.zone, this.world.wave);
          if (w.offer?.length) {
            // what he left behind: pick one
            this.choosing = true;
            this.fingers.clear();
            this.flushPoints();
            sfx('warsPick', { important: true });
            this.emit();
          }
        }
      }
    }
    this.trails(dt);
    this.moveBits(dt);
    this.moveSky(dt);
    if (this.toastT > 0 && (this.toastT -= real) <= 0) this.toast = null;
    if (this.bannerT > 0 && (this.bannerT -= real) <= 0) this.banner = null;
    if (this.specialT > 0 && (this.specialT -= real) <= 0) this.special = null;
    for (const o of this.bolts) o.t += dt;
    if (this.bolts.length && this.bolts[0].t > 0.2) this.bolts.shift();
    this.emitIn -= real;
    if (this.emitIn <= 0) {
      this.emitIn = 0.1;
      if (this.phase !== 'wait') this.emit();
    }
    if ((this.bookIn -= real) <= 0) this.flushPoints();
  }

  private steer(dt: number) {
    if (!this.keys.size) return;
    const has = (a: string, b: string) => (this.keys.has(a) || this.keys.has(b) ? 1 : 0);
    this.to.x = clamp(this.to.x + (has('arrowright', 'd') - has('arrowleft', 'a')) * 380 * dt, 14, W - 14);
    this.to.y = clamp(this.to.y + (has('arrowdown', 's') - has('arrowup', 'w')) * 340 * dt, this.world.h * 0.16, this.world.h - 46);
  }

  private moveSky(dt: number) {
    const h = this.world.h;
    const rush = this.phase === 'wait' ? 0.7 : 1 + Math.min(1.2, this.world.wave * 0.06);
    for (const s of this.stars) {
      s.y += (26 + s.z * 130) * rush * dt;
      if (s.y > h + 10) {
        s.y = -10;
        s.x = rnd(-60, W + 60);
      }
    }
    for (const c of this.clouds) {
      c.y += c.v * 2.1 * rush * dt;
      if (c.y > h + 90) {
        c.y = -90;
        c.x = rnd(-20, W + 20);
        c.s = rnd(0.8, 1.5);
      }
    }
    const p = this.planet;
    p.y += p.v * rush * dt;
    if (p.y > h + 90) {
      p.y = -90;
      p.x = rnd(30, W - 30);
      p.s = rnd(0.7, 1.25);
      p.v = rnd(8, 14);
      p.kind = pick(['planet0', 'planet1', 'planet2'] as LightName[]);
    }
  }

  /* ---------------- sparks ---------------- */

  bit(p: Pic, x: number, y: number, o: Partial<Bit>) {
    const max = power.eco ? 170 : 420;
    if (this.bits.length >= max) return;
    this.bits.push({ p, x, y, vx: 0, vy: 0, s0: 1, s1: 0, rot: 0, spin: 0, t: 0, dur: 0.5, a: 1, add: 0, tint: WHITE, drag: 1.5, fall: 0, long: 0, ...o });
  }
  private moveBits(dt: number) {
    let n = 0;
    for (const b of this.bits) {
      b.t += dt;
      if (b.t >= b.dur) continue;
      const d = Math.exp(-b.drag * dt);
      b.vx *= d;
      b.vy = b.vy * d + b.fall * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.spin * dt;
      this.bits[n++] = b;
    }
    this.bits.length = n;
    let m = 0;
    for (const w of this.words) {
      w.t += dt;
      w.y -= dt * 42 * Math.max(0.1, 1 - w.t * 1.4);
      if (w.t < 0.85) this.words[m++] = w;
    }
    this.words.length = m;
  }
  burst(x: number, y: number, n: number, speed: number, tints: RGB[], { pics, ...o }: Partial<Bit> & { pics?: LightName[] } = {}) {
    const l = this.art!.l;
    const count = power.eco ? Math.ceil(n * 0.5) : n;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * rnd(0.35, 1.1);
      this.bit(l[pick<LightName>(pics ?? ['chunk0', 'chunk1', 'chunk2'])], x, y, {
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        rot: rnd(0, 6),
        spin: rnd(-9, 9),
        dur: rnd(0.35, 0.75),
        s0: rnd(0.45, 0.95),
        s1: 0.1,
        tint: pick(tints),
        drag: 2.2,
        fall: 160,
        ...o,
      });
    }
  }
  sparks(x: number, y: number, n: number, speed: number, tint: RGB, len = 1) {
    const l = this.art!.l;
    const count = power.eco ? Math.ceil(n * 0.5) : n;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * rnd(0.5, 1.2);
      this.bit(l.streak, x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: a + Math.PI / 2, dur: rnd(0.22, 0.45), s0: 0.62 * len, s1: 0.1, add: 1, tint, drag: 3, long: 1 });
    }
  }
  flash(x: number, y: number, size: number, tint: RGB, dur = 0.24, a = 0.9) {
    this.bit(this.art!.l.glow, x, y, { s0: size, s1: size * 0.4, dur, add: 1, tint, a });
  }
  ring(x: number, y: number, from: number, to: number, tint: RGB, dur = 0.42, a = 0.9, kind: LightName = 'ring') {
    this.bit(this.art!.l[kind], x, y, { s0: from, s1: to, dur, add: 1, tint, a });
  }
  say(text: string, x: number, y: number, size: number, tint: RGB) {
    if (this.words.length < (power.eco ? 10 : 22)) this.words.push({ text, x: clamp(x, 26, W - 26), y, t: 0, size, tint });
  }
  shake(n: number) {
    this.trauma = Math.min(1, this.trauma + n);
  }
  slowMo(seconds: number, k: number) {
    this.slow = { left: seconds, k };
  }

  /** a pop runs up the scale as long as they follow each other quickly */
  private popNote(gain: number) {
    if (this.time - this.popAt > 0.7) this.popStep = 0;
    if (this.time - this.popAt < 0.045) return;
    this.popAt = this.time;
    sfx('warsPop', { pitch: this.popStep, gain });
    this.popStep = Math.min(14, this.popStep + 1);
  }

  private showBanner(kind: 'wave' | 'boss' | 'down', big: string, small: string, seconds: number, face?: string) {
    this.banner = { id: this.ids++, kind, big, small, face };
    this.bannerT = seconds;
  }

  /** the colours of the rainbow, one after the other */
  rainbow = (i: number) => RAINBOW[i % RAINBOW.length];
  /** he is beaten: the big words */
  cheer(big: string, small: string) {
    this.showBanner('down', big, small, 2.3);
    audio.setTheme(`dw${this.zone}` as MusicTheme);
    this.emit();
  }

  private on(e: GameEvent) {
    const l = this.art!.l;
    const w = this.world;
    this.show?.on(e);
    switch (e.e) {
      case 'shoot':
        this.kick = 1;
        this.bit(l.glow, e.x, e.y + 4, { s0: 0.5, s1: 0.2, dur: 0.07, add: 1, tint: this.gunTint(), a: 0.75 });
        if (this.time - this.pewAt > 0.13) {
          this.pewAt = this.time;
          sfx('warsPew', { pitch: 1 + w.pilot.weapon * 0.03 });
        }
        break;
      case 'fish':
        sfx('warsFish', { minGap: 0.2 });
        break;
      case 'hit': {
        this.bit(l.spark, e.x, e.y, { s0: 0.42, s1: 0.1, dur: 0.12, add: 1, rot: rnd(0, 1.5), tint: WHITE });
        if (Math.random() < 0.5) this.sparks(e.x, e.y, 1, 170, GOLD, 0.6);
        if (e.foe.max > 9) sfx('warsHit', { minGap: 0.07, pitch: 1 + Math.random() * 0.1 });
        break;
      }
      case 'pop':
        this.popped(e.foe, e.points);
        break;
      case 'charge': {
        const boss = e.foe.kind === 'boss';
        const at = (boss && this.show?.mouth) || { x: e.foe.x, y: e.foe.y + 8 };
        this.ring(at.x, at.y, boss ? 2.6 : 0.9, 0.1, boss ? hex('#ff6f8f') : GOLD, 0.55, 0.9, 'wave');
        if (boss) sfx('warsCharge', { pitch: e.act.endsWith('big') ? 1 : 1.4 });
        else if (e.act === 'captain') sfx('warsCharge', { pitch: 1.9, gain: 0.7 });
        if (boss && e.act.endsWith('big')) {
          this.special = { id: this.ids++, text: SPECIAL[BOSSES[e.foe.skin]] };
          this.specialT = 1.7;
          this.shake(0.3);
          this.emit();
        }
        break;
      }
      case 'stage':
        sfx('warsRage', { important: true, pitch: 1.2 });
        haptic('medium');
        this.shake(0.5);
        this.slowMo(0.3, 0.5);
        this.ring(e.foe.x, e.foe.y, 0.5, 5, GOLD, 0.6, 1, 'wave');
        this.flash(e.foe.x, e.foe.y, 6, GOLD, 0.45);
        break;
      case 'ping':
        this.bit(l.spark, e.x, e.y, { s0: 0.36, s1: 0.1, dur: 0.14, add: 1, tint: GOLD });
        sfx('warsPing', { minGap: 0.09 });
        break;
      case 'treat':
        sfx('warsGold', { gain: 0.7 });
        this.ring(e.x, e.y, 0.2, 1.7, GOLD, 0.5);
        this.burst(e.x, e.y, 18, 260, RAINBOW, { pics: ['confetti', 'star'], dur: 0.9 });
        break;
      case 'bolt':
        sfx('warsBolt', { minGap: 0.12, pitch: 0.9 + Math.random() * 0.3 });
        this.bolts.push({ pts: [{ x: e.x, y: e.y }, ...e.to], t: 0 });
        for (const q of e.to) {
          this.flash(q.x, q.y, 1.2, hex('#a9c4ff'), 0.2);
          this.sparks(q.x, q.y, 3, 220, hex('#cfe0ff'), 0.7);
        }
        break;
      case 'eaten':
        sfx('warsDust', { minGap: 0.06, pitch: 1.4 });
        this.burst(e.x, e.y, 4, 120, [hex('#7fffd4'), WHITE], { pics: ['puff', 'dot'], dur: 0.35, fall: 0 });
        break;
      case 'nine':
        sfx('warsHeart', { important: true });
        haptic('success');
        this.ring(e.x, e.y, 0.3, 5, hex('#c9b6ff'), 0.8, 1, 'wave');
        this.burst(e.x, e.y, 26, 300, [hex('#c9b6ff'), hex('#ff8fc4'), WHITE], { pics: ['heart', 'star'], fall: -60 });
        this.say2('Nine lives! Up again!');
        break;
      case 'warn':
        sfx('warsWarn', { minGap: 0.2 });
        break;
      case 'take':
        this.taken(e.kind, e.x, e.y, e.plus);
        break;
      case 'ouch':
        if (e.saved) {
          sfx('warsShieldPop');
          haptic('medium');
          this.ring(e.x, e.y, 0.9, 1.9, CYAN, 0.4);
          this.burst(e.x, e.y, 14, 260, [CYAN, WHITE], { pics: ['dot', 'star'], add: 1, fall: 0 });
          this.shake(0.3);
          this.say2('Bubble popped!');
        } else {
          sfx('warsOuch', { important: true });
          haptic('success');
          this.hurtN++;
          this.shake(0.75);
          this.slowMo(0.28, 0.3);
          this.flash(e.x, e.y, 3.4, hex('#ff6f8f'), 0.4);
          this.ring(e.x, e.y, 0.3, 2, hex('#ff8fa8'), 0.5);
          this.burst(e.x, e.y, 16, 260, [WHITE, hex('#ff8fa8'), GOLD], { pics: ['star', 'puff', 'chunk0'] });
          this.emit();
        }
        break;
      case 'over':
        this.phase = 'over';
        this.endT = 0;
        this.fingers.clear();
        sfx('warsOver', { important: true });
        this.slowMo(1.1, 0.35);
        this.shake(1);
        this.boom(e.x, e.y, 2.2, [hex('#ff8fc4'), GOLD, WHITE]);
        for (let i = 0; i < 12; i++)
          this.bit(l.star, e.x, e.y, { vx: rnd(-170, 170), vy: rnd(-260, -40), s0: rnd(0.4, 0.8), s1: 0.3, dur: rnd(1, 1.9), spin: rnd(-6, 6), tint: pick(RAINBOW), fall: 240, drag: 0.6 });
        this.emit();
        break;
      case 'captain':
        sfx('warsWarn', { important: true });
        break;
      case 'salvo': {
        const tint = CAPTAIN[e.foe.skin];
        if (CALM) this.ring(e.foe.x, e.foe.y + 20, 0.3, 1.05, tint, 0.3, 0.55, 'wave');
        else {
          this.ring(e.foe.x, e.foe.y + 20, 0.3, 1.5, tint, 0.35, 0.95, 'wave');
          this.flash(e.foe.x, e.foe.y + 22, 2.4, tint, 0.2);
          this.shake(0.1);
        }
        sfx('warsThrow', { pitch: 1.2 });
        break;
      }
      case 'wave':
        if (e.n > 1) sfx('warsWave', { pitch: Math.min(7, e.n - 1) });
        this.enter(Math.floor((e.n - 1) / BOSS_EVERY) % ZONES.length, e.n);
        break;
      case 'boss': {
        sfx('warsBoss', { important: true });
        haptic('success');
        this.face = this.next?.face ?? '';
        this.show = new BossShow(this, e.kind, w.boss!, this.next?.art ?? null, l);
        this.showBanner('boss', BOSS_NAMES[e.kind], BOSS_LINE[e.kind], 3.1, this.face);
        audio.setTheme('dwb');
        this.shake(0.45);
        this.emit();
        break;
      }
      case 'bossDown':
        this.show?.defeat(e.x, e.y, e.points);
        this.hooks.onBoss(e.kind);
        this.emit();
        break;
      case 'bang':
        sfx('warsBang', { minGap: 0.05 });
        this.shake(0.22);
        this.flash(e.x, e.y, e.r / 24, hex('#ffd9a0'), 0.35);
        this.ring(e.x, e.y, 0.4, (e.r * 2) / 96, hex('#ffe45c'), 0.38, 1, 'wave');
        this.burst(e.x, e.y, 10, e.r * 2.4, [GOLD, WHITE, PINK], { pics: ['star', 'puff'] });
        break;
      case 'meow':
        sfx('warsMeow', { important: true });
        haptic('success');
        this.roarN++;
        this.white = 0.3;
        this.shake(0.9);
        this.slowMo(0.35, 0.4);
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          this.bit(l.paw, e.x, e.y, { vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, s0: 0.7, s1: 1.5, rot: a + Math.PI / 2, dur: 0.85, drag: 0.7, tint: RAINBOW[i % 6], add: 0.4 });
        }
        this.emit();
        break;
      case 'ready':
        sfx('catReady');
        haptic('medium');
        this.ring(w.pilot.x, w.pilot.y, 0.4, 1.7, GOLD, 0.6);
        break;
      case 'mult':
        sfx('warsMult', { pitch: e.n });
        this.say(`x${e.n}`, w.pilot.x, w.pilot.y - 46, 1.7, GOLD);
        break;
    }
  }

  say2(text: string) {
    this.toast = { id: this.ids++, text };
    this.toastT = 1.5;
    this.emit();
  }

  boom(x: number, y: number, size: number, tints: RGB[]) {
    this.flash(x, y, 2.6 * size, tints[0], 0.34);
    this.flash(x, y, 1.3 * size, WHITE, 0.16);
    this.ring(x, y, 0.2 * size, 1.15 * size, tints[1] ?? WHITE, 0.4);
    this.sparks(x, y, Math.round(6 * size), 260 + size * 60, tints[0]);
    this.burst(x, y, Math.round(7 * size), 130 + size * 60, tints);
    const l = this.art!.l;
    for (let i = 0; i < Math.round(2.5 * size); i++)
      this.bit(l.puff, x + rnd(-8, 8) * size, y + rnd(-8, 8) * size, {
        vx: rnd(-40, 40),
        vy: rnd(-40, 30),
        s0: 0.35 * size,
        s1: 0.9 * size,
        dur: rnd(0.35, 0.6),
        a: 0.42,
        tint: mix(tints[0], WHITE, 0.5),
      });
  }

  private popped(f: Foe, points: number) {
    const tints = f.kind === 'rock' ? ROCK_BITS[f.skin] : FOE_BITS[f.kind];
    const size = f.kind === 'rock' ? [0, 0.5, 0.85, 1.3][f.size] : clamp(f.r / 24, 0.7, 1.4);
    this.boom(f.x, f.y, size, tints);
    if (f.kind === 'rock' && f.size === 1) this.popNote(0.55);
    else this.popNote(1);
    if (f.kind === 'rock' ? f.size === 3 : f.r > 22) {
      sfx('warsCrack', { minGap: 0.06 });
      this.shake(0.16);
      haptic('light');
    }
    if (f.kind === 'gold') {
      sfx('warsGold');
      this.burst(f.x, f.y, 22, 320, [GOLD, WHITE], { pics: ['star', 'spark'], add: 0.6, fall: 60 });
    }
    if (f.kind === 'captain') {
      sfx('warsGold');
      haptic('medium');
      this.shake(0.3);
      this.ring(f.x, f.y, 0.4, 3, GOLD, 0.6, 1, 'wave');
      this.burst(f.x, f.y, 26, 340, [GOLD, WHITE, hex('#c58bff')], { pics: ['star', 'confetti', 'spark'], add: 0.4, fall: 90, dur: 0.9 });
      this.bit(this.art!.l.crown, f.x, f.y - 30, { vy: -190, vx: rnd(-50, 50), s0: 1, s1: 0.9, dur: 0.9, tint: WHITE, spin: rnd(-9, 9) });
    }
    if (f.kind === 'crate') {
      sfx('boxOpen', { gain: 0.7 });
      this.burst(f.x, f.y, 16, 240, RAINBOW, { pics: ['confetti'], dur: 0.9 });
    }
    if (f.kind === 'ghost') this.bit(this.art!.l.heart, f.x, f.y, { vy: -60, s0: 0.5, s1: 1, dur: 0.7, tint: hex('#c9b6ff') });
    if (points >= 10) this.say(`+${points}`, f.x, f.y - 6, clamp(0.72 + points / 160, 0.72, 1.4), points >= 40 ? GOLD : WHITE);
  }

  private taken(kind: DropKind, x: number, y: number, plus: boolean) {
    const l = this.art!.l;
    if (kind === 'dust') {
      sfx('warsDust', { minGap: 0.05, pitch: 0.9 + this.world.meter * 0.5 });
      this.bit(l.spark, x, y, { s0: 0.4, s1: 0.1, dur: 0.2, add: 1, tint: PINK });
      return;
    }
    const tint = DROP_GLOW[kind];
    sfx(kind === 'heart' ? 'warsHeart' : kind === 'laser' ? 'warsLaser' : 'warsPower', { important: true });
    haptic('medium');
    const p = this.world.pilot;
    this.flash(p.x, p.y, 3, tint, 0.4);
    this.ring(p.x, p.y, 0.3, 1.5, tint, 0.45);
    this.ring(p.x, p.y, 0.2, 1, WHITE, 0.35);
    this.burst(p.x, p.y, 12, 210, [tint, WHITE], { pics: kind === 'heart' ? ['heart'] : ['star'], add: 0.4, fall: -40 });
    if (plus) {
      // super: everything twice
      this.ring(p.x, p.y, 0.4, 2.6, GOLD, 0.6, 1, 'wave');
      this.burst(p.x, p.y, 20, 320, RAINBOW, { pics: ['star', 'confetti'], add: 0.3, fall: 60, dur: 0.9 });
      this.shake(0.25);
    }
    this.say2(kind === 'power' ? (p.weapon >= MAX_WEAPON ? 'FULL POWER!' : `Power ${p.weapon}!`) : plus ? PLUS_WORD[kind as Timed] : DROP_WORD[kind]);
  }

  private enter(zone: number, wave: number) {
    const fresh = zone !== this.zone || wave === 1;
    if (zone !== this.zone) {
      this.zoneFrom = this.zone;
      this.zone = zone;
      this.zoneT = 0;
    }
    if (this.show?.wrecked) return this.emit();
    audio.setTheme(`dw${zone}` as MusicTheme);
    this.showBanner('wave', `Wave ${wave}`, fresh ? ZONES[zone].name : (MOODS[this.world.mood]?.name ?? 'Here they come!'), 1.9);
    this.emit();
  }

  private gunTint(): RGB {
    const w = this.world.pilot.weapon;
    return w >= 9 ? RAINBOW[Math.floor(this.time * 7) % 6] : w >= 7 ? hex('#ffb0f0') : w >= 5 ? GOLD : w >= 3 ? CYAN : PINK;
  }

  /** things that leave something behind while they fly */
  private trails(dt: number) {
    const l = this.art!.l;
    const w = this.world;
    const p = w.pilot;
    const eco = power.eco;
    if (this.phase !== 'over' && Math.random() < dt * (eco ? 16 : 34))
      this.bit(l.puff, p.x + rnd(-3, 3), p.y + 38, { vx: rnd(-14, 14), vy: rnd(90, 150), s0: 0.22, s1: 0.5, dur: rnd(0.3, 0.5), a: 0.4, tint: mix(PINK, WHITE, 0.4), drag: 1 });
    if (this.phase !== 'over' && Math.random() < dt * (eco ? 6 : 15))
      this.bit(l.star, p.x + rnd(-7, 7), p.y + 36, {
        vx: rnd(-26, 26),
        vy: rnd(110, 190),
        s0: rnd(0.2, 0.4),
        s1: 0.05,
        dur: rnd(0.4, 0.8),
        spin: rnd(-6, 6),
        tint: pick(RAINBOW),
        add: 0.3,
        drag: 0.8,
      });
    for (const f of w.foes) {
      if (f.kind === 'comet' && Math.random() < dt * (eco ? 25 : 60))
        this.bit(l.glow, f.x + rnd(-7, 7), f.y - 16, {
          vx: rnd(-20, 20),
          vy: rnd(60, 130),
          s0: rnd(0.4, 0.8),
          s1: 0.1,
          dur: rnd(0.3, 0.55),
          add: 1,
          tint: pick([hex('#ff9a3c'), hex('#ff5a7a'), GOLD]),
          a: 0.8,
        });
      if (f.kind === 'gold' && Math.random() < dt * 14) this.bit(l.spark, f.x + rnd(-24, 24), f.y + rnd(-24, 24), { s0: 0.1, s1: 0.5, dur: 0.35, add: 1, tint: GOLD });
    }
    for (const b of w.bullets)
      if (b.kind === 'fish' && Math.random() < dt * (eco ? 18 : 40))
        this.bit(l.dot, b.x - b.vx * 0.02, b.y - b.vy * 0.02, {
          vx: rnd(-16, 16),
          vy: rnd(-10, 26),
          s0: rnd(0.3, 0.55),
          s1: 0.1,
          dur: rnd(0.25, 0.45),
          a: 0.65,
          tint: pick([hex('#bfeaff'), WHITE, hex('#ffb3a0')]),
        });
    if (w.pilot.left.laser > 0 && this.phase === 'play') {
      this.laserOn = Math.min(1, this.laserOn + dt * 9);
      if (Math.random() < dt * (eco ? 20 : 50)) this.bit(l.spark, p.x + rnd(-15, 15), rnd(0, p.y - 40), { vy: -260, s0: rnd(0.15, 0.4), s1: 0.05, dur: 0.35, add: 1, tint: pick(RAINBOW) });
    } else this.laserOn = Math.max(0, this.laserOn - dt * 7);
    if (w.wind > 0.2 && Math.random() < dt * 40 && w.boss) {
      const x = rnd(0, W);
      const y = rnd(w.h * 0.45, w.h);
      const m = this.show?.mouth ?? w.boss;
      const a = Math.atan2(m.y - y, m.x - x);
      this.bit(l.streak, x, y, { vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, rot: a + Math.PI / 2, s0: 0.5, s1: 0.8, dur: 0.6, a: 0.35, add: 1, long: 1, drag: 0 });
    }
  }

  /* ---------------- the picture ---------------- */

  private draw() {
    const { s, l, plane, digits } = this.art!;
    const b = this.batch;
    const w = this.world;
    const t = this.time;
    const z = ZONES[this.zone];
    const zf = ZONES[this.zoneFrom];
    const q = this.zoneT;
    const sky = (i: number) => (q < 1 ? mix(zf.sky[i], z.sky[i], q) : z.sky[i]);
    const tr = this.trauma * this.trauma;
    const sx = Math.sin(t * 71) * 11 * tr * this.scale;
    const sy = Math.cos(t * 83) * 11 * tr * this.scale;
    b.begin(this.scale, this.ox + sx, sy, sky(0), sky(1), sky(2));
    const k: Ink = {};
    const ink = (o: Ink): Ink => {
      k.rot = o.rot ?? 0;
      k.a = o.a ?? 1;
      k.add = o.add ?? 0;
      k.flash = o.flash ?? 0;
      k.tint = o.tint ?? WHITE;
      return k;
    };

    /* far away */
    const cloudTint = q < 1 ? mix(zf.cloud, z.cloud, q) : z.cloud;
    const starTint = q < 1 ? mix(zf.star, z.star, q) : z.star;
    if (!power.eco) b.put(l.fog, W * 0.5 + Math.sin(t * 0.1) * 90, w.h * 0.32, 1.25, 1, ink({ a: 0.26, add: 1, tint: cloudTint }));
    const p = this.planet;
    // far away: pale, so nobody takes it for a rock
    b.put(l[p.kind], p.x, p.y, p.s * 1.7, p.s * 1.7, ink({ a: 0.34, rot: 0 }));
    for (const st of this.stars) {
      const tw = 0.65 + 0.35 * Math.sin(t * 2.2 + st.p);
      if (st.z > 0.72) b.put(l.streak, st.x, st.y, st.s * 1.5, 0.1 + st.z * 0.22, ink({ a: 0.5 * tw, add: 1, tint: starTint }));
      else b.put(l.core, st.x, st.y, st.s * 1.1, st.s * 1.1, ink({ a: tw, add: 1, tint: starTint }));
    }
    for (const c of this.clouds) b.put(l.cloud, c.x, c.y, c.s, c.s, ink({ a: c.a, tint: cloudTint }));

    /* warnings */
    for (const o of w.warns) {
      const on = 0.5 + 0.5 * Math.sin(o.t * 26);
      b.put(l.streak, o.x, w.h * 0.36, 1.5, (w.h * 0.8) / l.streak.h, ink({ a: 0.16 + on * 0.2, add: 1, tint: hex('#ff5f7f') }));
      const g = 1 + on * 0.16;
      b.put(l.warn, o.x, 92, g, g, ink({ a: Math.min(1, o.t * 6) }));
    }

    /* stardust and presents */
    for (const d of w.drops) {
      const born = Math.min(1, d.t * 5);
      if (d.kind === 'dust') {
        const f = Math.cos(d.t * 5 + d.x);
        b.put(l.glow, d.x, d.y, 0.62 * born, 0.62 * born, ink({ a: 0.5, add: 1, tint: PINK }));
        b.put(s.dust, d.x, d.y, (0.35 + 0.65 * Math.abs(f)) * born, born, ink({ rot: Math.sin(d.t * 3 + d.y) * 0.3 }));
        continue;
      }
      const beat = 1 + Math.sin(t * 6) * 0.05;
      const tint = DROP_GLOW[d.kind];
      b.put(l.glow, d.x, d.y, 1.75 * beat * born, 1.75 * beat * born, ink({ a: 0.75, add: 1, tint }));
      b.put(s[DROP_SPRITE[d.kind]], d.x, d.y, born, born, ink({ rot: Math.sin(t * 2.4) * 0.14 }));
      b.put(l.bubble, d.x, d.y, beat * born, beat * born, ink({ a: 0.85, tint: mix(tint, WHITE, 0.55) }));
    }

    /* the nightmares; a boss stands behind his own rocks */
    this.show?.drawBehind(b, ink, t);
    this.show?.draw(b, ink, t);
    for (const f of w.foes) if (f.kind !== 'boss') this.drawFoe(f, b, s, l, ink, t);
    this.show?.drawRays(b, ink, t);
    drawMarks(b, w.shots, l, ink, t);

    /* what Dudley shoots */
    const gun = this.gunTint();
    const gs = 0.95 + Math.min(6, w.pilot.weapon) * 0.045;
    for (const o of w.bullets) {
      if (o.kind === 'fish') {
        b.put(l.glow, o.x, o.y, 0.8, 0.8, ink({ a: 0.55, add: 1, tint: hex('#ff9a7a') }));
        b.put(s.salmon, o.x, o.y, 0.95, 0.95, ink({ rot: Math.atan2(o.vy, o.vx) + Math.PI / 2 }));
        continue;
      }
      if (o.kind === 'giant') {
        const g = 1 + Math.sin(o.t * 20) * 0.08;
        b.put(l.glow, o.x, o.y, 1.5 * g, 1.7 * g, ink({ a: 0.75, add: 1, tint: gun }));
        b.put(l.streak, o.x, o.y + 18, 1.3, 0.36, ink({ a: 0.6, add: 1, tint: gun }));
        b.put(l.star, o.x, o.y, 1.55 * g, 1.55 * g, ink({ rot: o.t * 9, tint: mix(GOLD, WHITE, 0.35) }));
        b.put(l.core, o.x, o.y, 0.24, 0.24, ink({ add: 0.7 }));
        continue;
      }
      const mini = o.kind === 'mini';
      const tint = mini ? hex('#fff08a') : gun;
      const g = mini ? 0.7 : gs;
      const rot = Math.atan2(o.vy, o.vx) + Math.PI / 2;
      b.put(l.glow, o.x, o.y - 4, 0.62 * g, 0.72 * g, ink({ a: 0.6, add: 1, tint }));
      b.put(l.shot, o.x, o.y + 5, g, g, ink({ rot, tint: mix(tint, WHITE, 0.45), add: 0.35 }));
    }
    if (this.laserOn > 0) this.drawLaser(b, l, ink, t);
    this.drawBolts(b, l, ink, t);

    this.drawPlane(b, s, l, plane, ink, t);

    /* what the nightmares throw: always on top, or it would not be fair */
    for (const o of w.shots) {
      if (o.kind === 'bubble' || o.kind === 'zap') {
        drawOrb(b, s, l, ink, o, t);
        continue;
      }
      // a shadow behind everything: it has to stand out on a bright sky too
      if (o.kind !== 'bark' && o.kind !== 'twister') b.put(l.core, o.x, o.y, o.r / 6.5, o.r / 6.5, ink({ a: 0.6, tint: hex('#1c0840') }));
      if (drawThrown(o, b, s, l, ink, t)) continue;
      const tint = SHOT_GLOW[o.kind] ?? PINK;
      const g = 1 + Math.sin(t * 14 + o.x) * 0.08;
      b.put(l.glow, o.x, o.y, (o.r / 13) * g, (o.r / 13) * g, ink({ a: 0.85, add: 0.75, tint }));
      const sp = SHOT_SPRITE[o.kind];
      if (sp) b.put(s[sp], o.x, o.y, 1, 1, ink({ rot: o.kind === 'shard' ? Math.atan2(o.vy, o.vx) + Math.PI : o.kind === 'bunny' ? Math.sin(o.t * 9) * 0.25 : o.rot }));
      else {
        b.put(l.core, o.x, o.y, 0.62 * g, 0.62 * g, ink({ tint: hex('#ff5fb4') }));
        b.put(l.core, o.x - 1.5, o.y - 2, 0.26, 0.26, ink({ add: 0.6 }));
      }
    }

    /* sparks */
    for (const o of this.bits) {
      const u = o.t / o.dur;
      const size = o.s0 + (o.s1 - o.s0) * (o.s1 > o.s0 ? 1 - (1 - u) * (1 - u) : u);
      const a = o.a * (u < 0.55 ? 1 : 1 - (u - 0.55) / 0.45);
      const squeeze = o.p === l.confetti ? Math.cos(o.t * 9 + o.rot) : 1;
      b.put(o.p, o.x, o.y, o.long ? size * 0.42 : size * squeeze, o.long ? size * 0.55 : size, ink({ rot: o.rot, a, add: o.add, tint: o.tint }));
    }
    const m = w.meow;
    if (m) {
      const a = clamp(1.25 - m.r / (w.h * 1.1), 0, 1) * 0.72;
      for (const [d, tint] of [
        [1, PINK],
        [0.86, GOLD],
        [0.72, CYAN],
      ] as const)
        b.put(l.wave, m.x, m.y, (m.r * 2 * d) / 96, (m.r * 2 * d) / 96, ink({ a, add: 1, tint }));
    }

    /* points */
    for (const o of this.words) {
      const pop = o.t < 0.14 ? 0.5 + (o.t / 0.14) * 0.75 : Math.max(1, 1.25 - (o.t - 0.14) * 2.4);
      const g = o.size * pop * 0.82;
      let width = 0;
      for (const c of o.text) width += (digits[c]?.w ?? 6) * 0.74;
      let x = o.x - (width * g) / 2;
      for (const c of o.text) {
        const d = digits[c];
        if (!d) continue;
        x += (d.w * 0.74 * g) / 2;
        b.put(d, x, o.y, g, g, ink({ a: o.t > 0.6 ? 1 - (o.t - 0.6) / 0.25 : 1, tint: o.tint }));
        x += (d.w * 0.74 * g) / 2;
      }
    }
    if (this.white > 0) b.put(l.core, W / 2, w.h / 2, 200, 200, ink({ a: this.white * 0.8, add: 1 }));
    b.flush();
  }

  private drawFoe(f: Foe, b: Batch, s: Art['s'], l: Art['l'], ink: (o: Ink) => Ink, t: number) {
    // a hit squeezes it for a moment
    const hit = f.hit;
    const sx = 1 + hit * 0.1;
    const sy = 1 - hit * 0.08;
    const flash = hit * 0.72;
    switch (f.kind) {
      case 'rock': {
        const g = f.r / 35;
        b.put(s[`rock${f.skin}` as SpriteName], f.x, f.y, g * sx, g * sy, ink({ rot: Math.sin(f.t * 1.7 + f.rot * 9) * 0.24, flash }));
        break;
      }
      case 'comet':
        b.put(l.glow, f.x, f.y - 12, 1.8, 2.4, ink({ a: 0.7, add: 1, tint: hex('#ff8a3c') }));
        b.put(s.comet, f.x, f.y, 1.1, 1.1 + Math.sin(t * 30) * 0.05, ink({ flash }));
        break;
      case 'bat': {
        const up = Math.sin(f.t * 15 + f.a) > 0;
        // sent by a captain: red hot, with a tail
        const sent = f.skin === 1;
        if (sent && CALM) {
          b.put(l.streak, f.x, f.y - 20, 1.7, 0.5, ink({ a: 0.6, add: 0.6, tint: CAPTAIN[0] }));
          b.put(l.glow, f.x, f.y, 1.2, 1.2, ink({ a: 0.45, add: 0.7, tint: CAPTAIN[0] }));
        } else if (sent) {
          b.put(l.streak, f.x, f.y - 26, 3.2, 0.8, ink({ a: 0.6, tint: hex('#2a0838') }));
          b.put(l.streak, f.x, f.y - 24, 2.2, 0.7, ink({ a: 0.95, add: 0.7, tint: CAPTAIN[0] }));
          b.put(l.glow, f.x, f.y, 1.5, 1.5, ink({ a: 0.8, add: 0.8, tint: CAPTAIN[0] }));
        }
        b.put(s[up ? 'bat0' : 'bat1'], f.x, f.y + (up ? 0 : -2), 1.08 * sx, 1.08 * sy, ink({ rot: Math.cos(f.t * 2.6) * 0.16, flash, tint: sent ? hex('#ffb3b8') : undefined }));
        break;
      }
      case 'ghost':
        b.put(l.glow, f.x, f.y, 1.3, 1.3, ink({ a: 0.35, add: 1, tint: hex('#c9b6ff') }));
        b.put(s.ghost, f.x, f.y, 1.08 * sx, (1.08 + Math.sin(f.t * 6) * 0.05) * sy, ink({ rot: Math.cos(f.t * 1.9) * 0.22, a: 0.92, flash }));
        break;
      case 'cloud': {
        const aim = f.act === 'aim';
        if (aim) {
          b.put(l.glow, f.x, f.y + 20, 1.7, 1.7, ink({ a: 0.5 + 0.4 * Math.sin(t * 40), add: 1, tint: GOLD }));
          drawAim(b, l, ink, [{ x: f.x, y: f.y + 22, a: Math.PI / 2 }], CAPTAIN[3], f.actT, this.world.h - f.y, t);
        }
        b.put(s.cloud, f.x + (aim ? Math.sin(t * 60) * 1.6 : 0), f.y + Math.sin(f.t * 2) * 3, 1.06 * sx, 1.06 * sy, ink({ flash }));
        break;
      }
      case 'ufo':
        b.put(l.glow, f.x, f.y + 14, 1.9, 0.8, ink({ a: 0.6 + 0.3 * Math.sin(t * 9), add: 1, tint: RAINBOW[Math.floor(t * 5) % 6] }));
        b.put(s.ufo, f.x, f.y, 1.05 * sx, 1.05 * sy, ink({ rot: f.vx * 0.0024 + Math.sin(f.t * 3) * 0.06, flash }));
        break;
      case 'yarn':
        b.put(s.yarn, f.x, f.y, sx, sy, ink({ rot: f.rot, flash }));
        break;
      case 'clock':
        b.put(l.glow, f.x, f.y, 1.5, 1.5, ink({ a: 0.3 + 0.2 * Math.sin(t * 10), add: 1, tint: hex('#ff8f8f') }));
        b.put(s.clock, f.x + Math.sin(t * 50) * 0.9, f.y, 1.05 * sx, 1.05 * sy, ink({ rot: Math.sin(t * 34) * 0.09, flash }));
        break;
      case 'crate':
        b.put(l.glow, f.x, f.y - 14, 2, 2, ink({ a: 0.45, add: 1, tint: PINK }));
        b.put(s.crate, f.x, f.y, sx, sy, ink({ rot: Math.sin(f.t * 2.2) * 0.13, flash }));
        break;
      case 'captain': {
        const aim = f.act === 'aim';
        const up = Math.sin(f.t * 11 + f.a) > 0;
        const pic = ([up ? 'bat0' : 'bat1', 'ghost', 'ufo', 'cloud'] as const)[f.skin];
        const g = [2.05, 2.05, 1.5, 1.42][f.skin];
        const top = [27, 33, 39, 38][f.skin];
        const own = CAPTAIN[f.skin];
        if (aim) drawAim(b, l, ink, this.world.lanes(f), own, f.actT, this.world.h - f.y, t);
        b.put(l.glow, f.x, f.y, 3.3, 3.3, ink({ a: 0.42 + 0.14 * Math.sin(t * 5), add: 1, tint: aim ? hex('#ff7a5c') : hex('#c58bff') }));
        const x = f.x + (aim ? Math.sin(t * (CALM ? 34 : 60)) * (CALM ? 1 : 2) : 0);
        const rot = Math.sin(f.t * 1.9) * 0.1;
        b.put(s[pic], x, f.y, g * sx, g * sy, ink({ rot, flash }));
        // his crown, a little too big for him
        b.put(l.crown, x + Math.sin(rot) * top, f.y - Math.cos(rot) * top * sy - Math.abs(Math.sin(f.t * 4)) * 1.6, 1, 1, ink({ rot: rot * 1.6 - 0.06, flash: flash * 0.5 }));
        if (aim) {
          // he fills up: rings close in on what he is about to throw
          const u = 1 - f.actT / AIM.time;
          for (const k of CALM ? [0] : [0, 0.5]) {
            const v = (u * (CALM ? 1 : 2) + k) % 1;
            b.put(l.ring, f.x, f.y + 8, 1.7 - v * 1.1, 1.7 - v * 1.1, ink({ a: CALM ? v * 0.55 : v, tint: CALM ? own : WHITE }));
          }
          const big = CALM ? 0.5 + u * 0.7 : 0.7 + u * 1.5;
          b.put(l.glow, f.x, f.y + 24, big, big, ink({ a: CALM ? 0.6 : 0.7 + 0.3 * Math.sin(t * 40), add: 0.9, tint: own }));
          b.put(l.core, f.x, f.y + 24, 0.2 + u * (CALM ? 0.22 : 0.4), 0.2 + u * (CALM ? 0.22 : 0.4), ink({ a: 0.9 }));
          const g2 = CALM ? 0.66 : 0.8 + 0.12 * Math.sin(t * 26);
          b.put(l.warn, f.x + f.r + 22, f.y - f.r * 0.7, g2, g2, ink({ a: Math.min(1, u * 6) }));
        }
        break;
      }
      case 'gold':
        b.put(l.glow, f.x, f.y, 2.6, 2.6, ink({ a: 0.6 + 0.2 * Math.sin(t * 8), add: 1, tint: GOLD }));
        b.put(s.gold, f.x, f.y, sx, sy, ink({ rot: Math.sin(f.t * 2) * 0.3, flash }));
        break;
    }
    // tough ones show how much is left
    if (f.kind !== 'crate' && (f.kind === 'captain' || f.r > 24 || f.max > 12) && f.hp < f.max && f.hp > 0) {
      const bw = f.r * 1.5;
      // a captain wears his crown there
      const y = f.kind === 'captain' ? f.y + f.r + 14 : f.y - f.r - 9;
      b.put(l.confetti, f.x, y, (bw + 4) / l.confetti.w, 7 / l.confetti.h, ink({ a: 0.55, tint: [0.14, 0.06, 0.3] }));
      const part = f.hp / f.max;
      b.put(l.confetti, f.x - (bw * (1 - part)) / 2, y, (bw * part) / l.confetti.w, 4 / l.confetti.h, ink({ tint: part > 0.5 ? hex('#8fe88a') : hex('#ffb04a') }));
    }
  }

  /** lightning from one to the next, new crooks every few frames */
  private drawBolts(b: Batch, l: Art['l'], ink: (o: Ink) => Ink, t: number) {
    const crook = (i: number, k: number) => Math.sin(i * 12.9 + Math.floor(t * 34) * 7.3 + k * 4.1);
    for (const bolt of this.bolts) {
      const a = 1 - bolt.t / 0.2;
      for (let i = 1; i < bolt.pts.length; i++) {
        const [p, q] = [bolt.pts[i - 1], bolt.pts[i]];
        const n = Math.max(2, Math.round(Math.hypot(q.x - p.x, q.y - p.y) / 34));
        const dx = (q.x - p.x) / n;
        const dy = (q.y - p.y) / n;
        const len = Math.hypot(dx, dy) || 1;
        let [x, y] = [p.x, p.y];
        for (let k = 1; k <= n; k++) {
          const off = k === n ? 0 : crook(i, k) * 9;
          const nx = p.x + dx * k - (dy / len) * off;
          const ny = p.y + dy * k + (dx / len) * off;
          const d = Math.hypot(nx - x, ny - y);
          const rot = Math.atan2(ny - y, nx - x) + Math.PI / 2;
          b.put(l.streak, (x + nx) / 2, (y + ny) / 2, 1.1, (d * 2) / l.streak.h, ink({ a: 0.7 * a, add: 1, tint: hex('#7f9cff'), rot }));
          b.put(l.streak, (x + nx) / 2, (y + ny) / 2, 0.42, (d * 1.8) / l.streak.h, ink({ a, add: 1, rot }));
          x = nx;
          y = ny;
        }
      }
    }
  }

  private drawLaser(b: Batch, l: Art['l'], ink: (o: Ink) => Ink, t: number) {
    const p = this.world.pilot;
    const on = this.laserOn;
    const top = p.y - 34;
    const wide = on * (0.86 + Math.sin(t * 42) * 0.07) * (p.plus.laser ? 1.9 : 1);
    b.put(l.streak, p.x, top / 2, 6.5 * on, (top * 1.25) / l.streak.h, ink({ a: 0.5, add: 1, tint: RAINBOW[Math.floor(t * 9) % 6] }));
    b.put(l.beam, p.x, top / 2, wide, top / l.beam.h, ink({ a: 0.95, add: 0.35 }));
    b.put(l.beam, p.x, top / 2, wide * 0.34, top / l.beam.h, ink({ a: 0.7, add: 1, flash: 1 }));
    for (let i = 0; i < 4; i++) {
      const y = top - (((t * 620 + i * (top / 4)) % top) + 1);
      b.put(l.ring, p.x, y, 0.5 * on, 0.16 * on, ink({ a: 0.55, add: 1 }));
    }
    b.put(l.glow, p.x, top, 2.2 * on, 1.5 * on, ink({ a: 0.95, add: 1 }));
  }

  private drawPlane(b: Batch, s: Art['s'], l: Art['l'], plane: Pic[], ink: (o: Ink) => Ink, t: number) {
    const w = this.world;
    const p = w.pilot;
    if (this.phase === 'over') return;
    const lean = Math.abs(this.bank);
    const pic = plane[lean > 0.66 ? 2 : lean > 0.24 ? 1 : 0];
    const side = this.bank < 0 ? -1 : 1;
    const y = p.y + this.kick * 2;
    // blinking while nothing can hurt him
    const ghost = p.safe > 0 && this.phase === 'play' && w.t > 1.6 ? (Math.sin(t * 34) > -0.2 ? 1 : 0.35) : 1;
    // the exhaust
    const f = 1 + Math.sin(t * 38) * 0.16;
    b.put(l.streak, p.x, y + 46, 1.5, 0.62 * f, ink({ a: 0.85 * ghost, add: 1, tint: PINK }));
    b.put(l.streak, p.x, y + 42, 0.8, 0.42 * f, ink({ a: 0.95 * ghost, add: 1, tint: GOLD }));
    if (w.meter >= 1) b.put(l.glow, p.x, y, 2.9 + Math.sin(t * 7) * 0.2, 2.9, ink({ a: 0.55, add: 1, tint: GOLD }));
    const flock = w.chicks();
    flock.forEach((c, i) => {
      // the ones that stay are the last ones in the row
      const guest = i < flock.length - w.perk('chick');
      const out = guest && p.left.wing < 1.5 && Math.sin(t * 24) > 0 ? 0.4 : 1;
      const wy = c.y + this.kick * 2 + Math.sin(t * 4 + i * 2) * 3;
      b.put(l.streak, c.x, wy + 21, 0.7, 0.24, ink({ a: 0.8, add: 1, tint: GOLD }));
      b.put(s.wingman, c.x, wy, 0.92, 0.92, ink({ a: out, rot: this.bank * 0.2 }));
    });
    if (p.left.nip > 0) {
      // the whole rainbow around him, and it is getting faster
      const out = p.left.nip < 1.3 && Math.sin(t * 26) > 0 ? 0.35 : 1;
      b.put(l.glow, p.x, y, 3.5 + Math.sin(t * 16) * 0.3, 3.5, ink({ a: 0.8 * out, add: 1, tint: RAINBOW[Math.floor(t * 12) % 6] }));
      for (let i = 0; i < 5; i++) b.put(l.ring, p.x, y + 16 + i * 13, 0.72 - i * 0.09, 0.3, ink({ a: (0.8 - i * 0.14) * out, add: 1, tint: RAINBOW[(i + Math.floor(t * 14)) % 6] }));
    }
    if (p.left.storm > 0)
      for (const k of [-1, 1])
        b.put(l.spark, p.x + k * 24, y - 4 + Math.sin(t * 9 + k) * 4, 0.42 + Math.random() * 0.3, 0.42 + Math.random() * 0.3, ink({ a: 0.9, add: 1, tint: hex('#a9c4ff'), rot: t * 6 }));
    b.put(pic, p.x, y, side * 0.86, 0.86, ink({ rot: this.bank * 0.1, a: ghost, flash: p.safe > 2 ? (p.safe - 2) * 3 : 0 }));
    b.put(l.prop, p.x + this.bank * 3.6, y - 31, 0.62 + Math.sin(t * 47) * 0.06, 0.5, ink({ a: 0.7 * ghost }));
    for (const o of w.orbs()) {
      const out = p.left.orbit < 1.5 && Math.sin(t * 24) > 0 ? 0.4 : 1;
      b.put(l.glow, o.x, o.y, 0.95, 0.95, ink({ a: 0.6 * out, add: 1, tint: hex('#7fffd4') }));
      b.put(s.dOrbit, o.x, o.y, 0.92, 0.92, ink({ a: out, rot: Math.sin(t * 5 + o.x * 0.1) * 0.5 }));
    }
    if (p.left.shield > 0) {
      const out = p.left.shield < 2 && Math.sin(t * 20) > 0.1 ? 0.35 : 0.95;
      const g = 1 + Math.sin(t * 3.4) * 0.03;
      b.put(l.shield, p.x, y, g, g, ink({ a: out, tint: hex('#a5e4ff'), add: 0.45, rot: t * 0.3 }));
      if (p.plus.shield) b.put(l.shield, p.x, y, g * 1.2, g * 1.2, ink({ a: out * 0.8, tint: hex('#ffe08a'), add: 0.5, rot: -t * 0.4 }));
    }
    if (p.left.magnet > 0) {
      for (let i = 0; i < 2; i++) {
        const u = (t * 0.9 + i * 0.5) % 1;
        b.put(l.ring, p.x, y, 2.6 * (1 - u) + 0.6, 2.6 * (1 - u) + 0.6, ink({ a: Math.sin(u * Math.PI) * 0.4, add: 1, tint: hex('#ff7f9f') }));
      }
    }
  }

  /* ---------------- for tests and photographs ---------------- */
  devInfo() {
    return { count: this.batch.count, orders: this.batch.orders, sharp: this.sharp, bits: this.bits.length, foes: this.world.foes.length };
  }
}
