/**
 * Dudley Jump on the screen: turns the way up (world.ts) into pictures, light,
 * springs and sound, and the finger into steering.
 */
import type { CatLook } from '../../cat/CatRig';
import { audio, type MusicTheme } from '../../core/audio/engine';
import { haptic, sfx } from '../../core/feedback';
import { Pace, power } from '../../core/power';
import { clamp } from '../../core/util';
import { Batch, type Ink, type Pic, type RGB } from '../dreamwars/batch';
import type { LightName } from '../dreamwars/light';
import { jumpArt, landArt, landPic, type Art } from './art';
import { PLACES, hex } from './places';
import { SHEET, type CatFrame, type SpriteName } from './sheet';
import { CHAIN_STEP, FLIGHTS, HOP, MAGNET, MAX_MULT, METRE, SHOES, W, WORLDS, World, wrap, type FlightKind, type GameEvent, type Pad, type PowerKind } from './world';

export interface JumpResult {
  points: number;
  height: number;
  stomps: number;
  twinkles: number;
  timeMs: number;
  /** how many worlds he has seen */
  worlds: number;
}
export type Helper = 'magnet' | 'shoes' | 'shield' | FlightKind;
export interface JumpSnapshot {
  ready: boolean;
  phase: 'wait' | 'play' | 'over';
  score: number;
  metres: number;
  mult: number;
  /** how far to the next multiplier: 0..1 */
  chain: number;
  clouds: number;
  /** the dream meter: 0..1 */
  joy: number;
  world: number;
  /** how far along this world: 0..1 */
  along: number;
  rush: boolean;
  helpers: { kind: Helper; left: number; n: number }[];
  banner: { id: number; big: string; small: string; world: number } | null;
  toast: { id: number; text: string } | null;
  /** back from a pause: everything waits for the finger */
  still: boolean;
  hurt: number;
}
export interface JumpHooks {
  /** points, stars and squashed nightmares since the last call (every few seconds) */
  onPoints(points: number, twinkles: number, stomps: number): void;
  onOver(r: JumpResult): void;
}
/** a flag beside the way up: how high somebody came */
export interface Flag {
  name: string;
  metres: number;
  head: string | null;
  mine?: boolean;
}

const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const WHITE: RGB = [1, 1, 1];
const GOLD = hex('#ffd45c');
const PINK = hex('#ff8fc4');
const CYAN = hex('#8df0ff');
const NIGHT = hex('#1a0f3c');
const RAINBOW = ['#ff6f8f', '#ffa84a', '#ffe45c', '#7fe6a0', '#7fc4ff', '#c79bff'].map(hex);
const FOE_BITS: Record<string, RGB[]> = {
  bat: [hex('#a274e8'), hex('#6a3fae')],
  ghost: [hex('#ffffff'), hex('#c9b6ff')],
  ufo: [hex('#ffc3dd'), hex('#c6f59a')],
  swirl: [hex('#c79bff'), hex('#ff8fe0')],
};
const POWER_WORD: Record<PowerKind, string> = {
  balloon: 'Balloon ride!',
  rocket: 'Salmon rockets!',
  shield: 'Bubble shield!',
  magnet: 'Star magnet!',
  shoes: 'Bunny boots!',
  cloud: 'Extra safety cloud!',
  fish: 'Golden fish!',
};
const POWER_GLOW: Record<PowerKind, RGB> = { balloon: PINK, rocket: hex('#ff9a6a'), shield: hex('#7fc4ff'), magnet: hex('#ff6f7f'), shoes: hex('#ffb0d8'), cloud: WHITE, fish: GOLD };
const CHEERS: Record<number, string> = { 2: 'Nice!', 3: 'Great!', 4: 'Purrfect!', 6: 'Pawsome!', 8: 'Meowgical!', 11: 'Unreal!', 15: 'Cat star!' };

interface Bit {
  p: Pic;
  x: number;
  y: number;
  vx: number;
  vy: number;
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
  long: number;
}
interface Words {
  text: string;
  x: number;
  y: number;
  t: number;
  size: number;
  tint: RGB;
  lasts: number;
}
/** something in the background; y is where it is on the screen, z how fast it moves along */
interface Far {
  x: number;
  y: number;
  z: number;
  s: number;
  p: number;
  kind: string;
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T>(l: T[]) => l[Math.floor(Math.random() * l.length)];
const smooth = (k: number) => k * k * (3 - 2 * k);

export const EMPTY: JumpSnapshot = {
  ready: false,
  phase: 'wait',
  score: 0,
  metres: 0,
  mult: 1,
  chain: 0,
  clouds: 1,
  joy: 0,
  world: 0,
  along: 0,
  rush: false,
  helpers: [],
  banner: null,
  toast: null,
  still: false,
  hurt: 0,
};

/** how far a phone is tilted before he runs at full speed, in degrees */
const TILT = 24;

/** how large the picture of who rides along is */
const RIDER = 160;
export class JumpGame {
  world: World;
  private canvas = document.createElement('canvas');
  private batch: Batch;
  private art: Art | null = null;
  private raf = 0;
  private last = 0;
  private pace = new Pace();
  private scale = 1;
  private dpr = 1;
  private sharp = power.scale;
  private ox = 0;
  private listeners = new Set<() => void>();
  private snap: JumpSnapshot = EMPTY;
  private phase: JumpSnapshot['phase'] = 'wait';
  private paused = false;
  private still = false;
  private dirty = true;
  /** where the finger wants him */
  private to = W / 2;
  private fingers = new Map<number, { x: number; y: number; x0: number; y0: number; at: number }>();
  private keys = new Set<string>();
  /** steering by tilting: null = with the finger */
  private tilt: number | null = null;
  private tilting = false;

  private time = 0;
  private bits: Bit[] = [];
  private words: Words[] = [];
  private stars: Far[] = [];
  private back: Far[] = [];
  private isles: Far[] = [];
  private air: Far[] = [];
  private lastCam = 0;
  private trauma = 0;
  private slow = { left: 0, k: 1 };
  private white = 0;
  /** the sky on its way from one world to the next */
  private zone = 0;
  private zoneFrom = 0;
  private zoneT = 1;
  /** the landmarks: which world lies in slot 2 and 3, and how near they are */
  private lands: { of: number; near: number; a: number; ready: boolean }[] = [
    { of: -1, near: 0, a: 0, ready: false },
    { of: -1, near: 0, a: 0, ready: false },
  ];
  private flags: { list: { metres: number; pic: Pic; mine: boolean }[]; sheet: HTMLCanvasElement; rider?: Pic } | null = null;
  private rows: Flag[] = [];
  private rider: HTMLImageElement | null = null;

  private side = 1;
  private lean = 0;
  /** squashed (-) or stretched (+), with the bounce that follows */
  private stretch = 0;
  private stretchV = 0;
  private threw = 0;
  private hopAt = -9;
  private hopN = 0;
  private trail: { x: number; y: number }[] = [];
  private spin = 0;
  private endT = 0;
  private slept = false;

  private banner: JumpSnapshot['banner'] = null;
  private bannerT = 0;
  private toast: JumpSnapshot['toast'] = null;
  private toastT = 0;
  private told = new Set<string>();
  private ids = 1;
  private hurtN = 0;
  private emitIn = 0;
  private bookIn = 5;
  private sent = { score: 0, twinkles: 0, stomps: 0 };
  private noteStep = 0;
  private noteAt = 0;
  private slowFrames = 0;
  private frames = 0;
  private lost = false;
  private gone = false;
  private ro: ResizeObserver;
  private icons = new Map<SpriteName, string>();

  constructor(
    private host: HTMLElement,
    look: CatLook,
    private hooks: JumpHooks,
    /** the first time: explain things when they come */
    private teach = false,
  ) {
    this.canvas.className = 'dj-canvas';
    host.appendChild(this.canvas);
    this.batch = new Batch(this.canvas, 1400);
    this.world = new World(760);
    this.resize();
    this.world = new World(this.world.h);
    this.world.hero.y = 20;
    // the first step a little higher: the bottom of a phone has a bar
    this.lastCam = this.world.cam = -56;
    const n = power.eco ? 0.5 : 1;
    for (let i = 0; i < 46 * n; i++) this.stars.push({ x: rnd(-60, W + 60), y: rnd(0, 900), z: rnd(0.03, 0.12), s: rnd(0.05, 0.15), p: rnd(0, 6), kind: '' });
    for (let i = 0; i < 6; i++) this.back.push({ x: rnd(0, W), y: i * 170 + rnd(-50, 50), z: rnd(0.14, 0.32), s: rnd(0.7, 1.35), p: rnd(0, 6), kind: i % 2 ? 'cloudA' : 'cloudB' });
    for (let i = 0; i < 2; i++) this.isles.push({ x: i ? W - 26 : 30, y: 120 + i * 420, z: 0.42 + i * 0.05, s: 0.62, p: rnd(0, 6), kind: i ? '0b' : '0a' });
    for (let i = 0; i < 20 * n; i++) this.air.push({ x: rnd(0, W), y: rnd(0, 900), z: rnd(0.4, 1), s: rnd(0.7, 1.3), p: rnd(0, 6.28), kind: '' });
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.fetchLand(0);
    jumpArt(look).then(
      (art) => {
        if (this.gone) return;
        this.art = art;
        this.uploadAll();
        this.emit();
        this.dirty = true;
      },
      () => undefined,
    );
    host.addEventListener('pointerdown', this.down);
    window.addEventListener('pointermove', this.move);
    window.addEventListener('pointerup', this.up);
    window.addEventListener('pointercancel', this.cancel);
    window.addEventListener('keydown', this.key);
    window.addEventListener('keyup', this.keyUp);
    window.addEventListener('deviceorientation', this.onTilt);
    this.canvas.addEventListener('webglcontextlost', this.onLost);
    this.canvas.addEventListener('webglcontextrestored', this.onBack);
    this.raf = requestAnimationFrame(this.loop);
  }

  dispose() {
    this.gone = true;
    cancelAnimationFrame(this.raf);
    this.flushPoints();
    this.ro.disconnect();
    this.host.removeEventListener('pointerdown', this.down);
    window.removeEventListener('pointermove', this.move);
    window.removeEventListener('pointerup', this.up);
    window.removeEventListener('pointercancel', this.cancel);
    window.removeEventListener('keydown', this.key);
    window.removeEventListener('keyup', this.keyUp);
    window.removeEventListener('deviceorientation', this.onTilt);
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onBack);
    this.batch.dispose();
    this.canvas.remove();
  }

  private onLost = (e: Event) => {
    e.preventDefault();
    this.lost = true;
  };
  private onBack = () => {
    this.lost = false;
    this.batch.setup();
    this.uploadAll();
    for (const l of this.lands) if (l.of >= 0) this.fetchLand(l.of);
    this.dirty = true;
  };
  private uploadAll() {
    if (!this.art) return;
    this.batch.upload(this.art.canvas, 0);
    this.batch.upload(this.art.isles, 1);
    if (this.flags) this.batch.upload(this.flags.sheet, 4);
  }

  /** the picture of the place a world leads to; two of them are on the graphics chip at a time */
  private fetchLand(world: number) {
    const l = this.lands[world % 2];
    if (l.of !== world) Object.assign(l, { of: world, near: 0, a: 0 });
    l.ready = false;
    landArt(world % WORLDS).then(
      (im) => {
        if (this.gone || l.of !== world || this.lost) return;
        this.batch.upload(im, 2 + (world % 2));
        l.ready = true;
        this.dirty = true;
      },
      () => undefined,
    );
  }

  private resize() {
    const r = this.host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.dpr = Math.min(power.eco ? 1.6 : 2, window.devicePixelRatio || 1) * this.sharp;
    this.canvas.width = Math.round(r.width * this.dpr);
    this.canvas.height = Math.round(r.height * this.dpr);
    // the sky is 360 wide; on a tablet or a computer it stands in the middle
    const css = Math.min(r.width / W, r.height / 620);
    this.scale = css * this.dpr;
    this.ox = (this.canvas.width - W * this.scale) / 2;
    this.world.h = this.canvas.height / this.scale;
    this.dirty = true;
  }

  /* ---------------- steering ---------------- */

  private css() {
    return this.scale / this.dpr;
  }
  private down = (e: PointerEvent) => {
    if (this.paused || this.phase === 'over' || !this.art) return;
    this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, at: performance.now() });
    this.wake();
  };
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
    // he goes where the finger goes, but further: a thumb does not have to cross the screen
    if (!this.tilting) this.to += ((e.clientX - f.x) * 1.55) / this.css();
    f.x = e.clientX;
    f.y = e.clientY;
  };
  private up = (e: PointerEvent) => {
    const f = this.fingers.get(e.pointerId);
    this.fingers.delete(e.pointerId);
    if (!f || this.paused || this.phase !== 'play') return;
    // a short tap throws a star
    if (performance.now() - f.at < 230 && Math.hypot(e.clientX - f.x0, e.clientY - f.y0) < 12) this.world.shoot();
  };
  private cancel = (e: PointerEvent) => void this.fingers.delete(e.pointerId);
  private key = (e: KeyboardEvent) => {
    if (this.paused || this.phase === 'over' || !this.art) return;
    const k = e.key.toLowerCase();
    if (k === ' ' || k === 'arrowup' || k === 'w') {
      e.preventDefault();
      if (this.phase === 'wait' || this.still) this.wake();
      else if (!e.repeat) this.world.shoot();
      return;
    }
    if (!['arrowleft', 'arrowright', 'a', 'd'].includes(k)) return;
    e.preventDefault();
    this.keys.add(k);
    this.wake();
  };
  private keyUp = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (!this.keys.delete(k)) return;
    // let go: he stops where he is
    this.to = this.world.hero.x + this.world.hero.vx * 0.05;
  };
  private onTilt = (e: DeviceOrientationEvent) => {
    if (e.gamma === null) return;
    // held on its side, left and right are in the other number
    const turned = window.screen?.orientation?.angle ?? 0;
    const g = turned === 90 ? (e.beta ?? 0) : turned === 270 ? -(e.beta ?? 0) : e.gamma;
    this.tilt = g;
  };
  /** steer by tilting the phone instead of with the finger */
  setTilting(on: boolean) {
    this.tilting = on;
    this.to = this.world.hero.x;
  }

  private start() {
    this.phase = 'play';
    this.world.hero.y = this.idleY();
    this.world.hero.vy = HOP * 1.15;
    this.to = this.world.hero.x;
    sfx('djGo');
    haptic('medium');
    this.dust(W / 2, 20, 12);
    const p = PLACES[0];
    this.showBanner(p.name, `Up to ${p.goal}!`, 0);
    this.emit();
  }
  /** waiting for the finger he bounces a little on the first step */
  private idleY() {
    const p = (this.time * 1.5) % 1;
    return 20 + 4 * p * (1 - p) * 50;
  }

  setPaused(p: boolean) {
    if (this.paused && !p && this.phase === 'play') this.still = true;
    this.paused = p;
    this.fingers.clear();
    this.keys.clear();
    this.to = this.world.hero.x;
    this.flushPoints();
    this.dirty = true;
    if (this.still) this.emit();
  }

  /** any sticker of the sheet as a picture of its own (for the buttons around the game) */
  spriteOf(name: SpriteName, size = 72): string {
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

  /** how high the others came: a little flag beside the way up for every one of them */
  async setFlags(list: Flag[]) {
    const rows = list.filter((f) => f.metres >= 20).slice(0, 12);
    this.rows = list;
    if (!rows.length && !this.rider) return;
    const sheet = document.createElement('canvas');
    const [cw, ch] = [280, 64];
    sheet.width = 560;
    const top = Math.ceil(rows.length / 2) * ch;
    sheet.height = top + (this.rider ? RIDER : 0);
    const c = sheet.getContext('2d')!;
    await document.fonts?.load('800 30px Baloo 2').catch(() => undefined);
    const heads = await Promise.all(
      rows.map(async (f) => {
        if (!f.head) return null;
        const im = new Image();
        im.src = f.head;
        return im.decode().then(
          () => im,
          () => null,
        );
      }),
    );
    // (somebody else joined in the meantime: that sheet has everything)
    if (this.gone || this.rows !== list) return;
    const out: NonNullable<typeof this.flags>['list'] = [];
    rows.forEach((f, i) => {
      const x = (i % 2) * cw;
      const y = Math.floor(i / 2) * ch;
      c.save();
      c.translate(x, y);
      // a pennant with two tails
      c.beginPath();
      c.moveTo(4, 8);
      c.lineTo(cw - 26, 8);
      c.lineTo(cw - 8, ch / 2);
      c.lineTo(cw - 26, ch - 8);
      c.lineTo(4, ch - 8);
      c.closePath();
      c.fillStyle = f.mine ? '#ffc93d' : '#5b43b8';
      c.fill();
      c.lineWidth = 4;
      c.lineJoin = 'round';
      c.strokeStyle = '#fff';
      c.stroke();
      const im = heads[i];
      let left = 18;
      if (im) {
        c.save();
        c.beginPath();
        c.arc(36, ch / 2, 21, 0, 7);
        c.fillStyle = f.mine ? '#fff3c4' : '#8d78e6';
        c.fill();
        c.clip();
        c.drawImage(im, 13, ch / 2 - 23, 46, 46);
        c.restore();
        left = 64;
      }
      c.fillStyle = f.mine ? '#5a2a10' : '#fff';
      c.textBaseline = 'middle';
      c.font = '800 23px "Baloo 2", system-ui, sans-serif';
      let name = f.name;
      const room = cw - left - 34;
      while (name.length > 2 && c.measureText(name).width > room) name = `${name.slice(0, -2)}…`;
      c.fillText(name, left, 24);
      c.font = '800 20px "Baloo 2", system-ui, sans-serif';
      c.globalAlpha = 0.85;
      c.fillText(`${f.metres} m`, left, 45);
      c.restore();
      out.push({
        metres: f.metres,
        mine: !!f.mine,
        pic: { u0: x / sheet.width, v0: y / sheet.height, u1: (x + cw) / sheet.width, v1: (y + ch) / sheet.height, w: cw / 2.5, h: ch / 2.5, ax: 0, ay: 0.5, tex: 4 },
      });
    });
    const r = this.rider;
    if (r) c.drawImage(r, 0, top, RIDER, RIDER);
    this.flags = { list: out, sheet, rider: r ? { u0: 0, v0: top / sheet.height, u1: RIDER / sheet.width, v1: 1, w: 34, h: 34, ax: 0.5, ay: 0.9, tex: 4 } : undefined };
    if (this.art) this.batch.upload(sheet, 4);
    this.dirty = true;
  }

  /** somebody small who rides along on his back (null: he goes alone) */
  async setRider(url: string | null) {
    let im: HTMLImageElement | null = null;
    if (url) {
      im = new Image();
      im.src = url;
      await im.decode().catch(() => (im = null));
    }
    if (this.gone) return;
    this.rider = im;
    if (!im && this.flags) this.flags.rider = undefined;
    await this.setFlags([...this.rows]);
    this.dirty = true;
  }

  /* ---------------- what the screen around it needs to know ---------------- */

  subscribe = (f: () => void) => {
    this.listeners.add(f);
    return () => void this.listeners.delete(f);
  };
  getSnapshot = () => this.snap;

  private emit() {
    const w = this.world;
    const h = w.hero;
    const helpers: JumpSnapshot['helpers'] = [];
    const part = (k: number) => Math.round(clamp(k, 0, 1) * 40) / 40;
    if (h.flight) helpers.push({ kind: h.flight.kind, left: part(h.flight.left / FLIGHTS[h.flight.kind].lasts), n: 0 });
    if (h.shield) helpers.push({ kind: 'shield', left: 1, n: 0 });
    if (h.magnet > 0) helpers.push({ kind: 'magnet', left: part(h.magnet / MAGNET), n: 0 });
    if (h.shoes > 0) helpers.push({ kind: 'shoes', left: h.shoes / SHOES, n: h.shoes });
    this.snap = {
      ready: !!this.art,
      phase: this.phase,
      score: w.score,
      metres: w.metres,
      mult: w.mult,
      chain: w.mult >= MAX_MULT ? 1 : (w.chain % CHAIN_STEP) / CHAIN_STEP,
      clouds: w.clouds,
      joy: Math.round(w.joy) / 100,
      world: w.world,
      along: Math.round(w.along * 100) / 100,
      rush: h.flight?.kind === 'rush',
      helpers,
      banner: this.banner,
      toast: this.toast,
      still: this.still,
      hurt: this.hurtN,
    };
    this.listeners.forEach((f) => f());
  }
  /** books the points; saving is not free, so only every few seconds and at quiet moments */
  private flushPoints() {
    const w = this.world;
    this.bookIn = 5;
    const d = { p: w.score - this.sent.score, t: w.caught - this.sent.twinkles, s: w.stomps - this.sent.stomps };
    if (!d.p && !d.t && !d.s) return;
    this.sent = { score: w.score, twinkles: w.caught, stomps: w.stomps };
    this.hooks.onPoints(d.p, d.t, d.s);
  }
  result(): JumpResult {
    const w = this.world;
    return { points: w.score, height: w.metres, stomps: w.stomps, twinkles: w.caught, timeMs: Math.round(w.t * 1000), worlds: w.world + 1 };
  }

  private showBanner(big: string, small: string, world: number, seconds = 2.6) {
    this.banner = { id: this.ids++, big, small, world };
    this.bannerT = seconds;
  }
  private say(text: string, seconds = 1.5) {
    this.toast = { id: this.ids++, text };
    this.toastT = seconds;
  }
  /** something the first game explains, once and only when it is there to be seen */
  private tell(key: string, text: string) {
    if (!this.teach || this.told.has(key) || this.toastT > 0) return;
    this.told.add(key);
    this.say(text, 3.4);
  }

  /* ---------------- every frame ---------------- */

  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop);
    if (document.hidden || this.lost || !this.art || (this.paused && !this.dirty)) {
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
    const w = this.world;
    const h = w.hero;
    if (this.slow.left > 0 && (this.slow.left -= real) <= 0) this.slow.k = 1;
    const dt = real * (this.slow.left > 0 ? this.slow.k : 1);
    this.trauma = Math.max(0, this.trauma - real * 1.8);
    this.white = Math.max(0, this.white - real * 2.2);
    this.threw = Math.max(0, this.threw - real);
    this.zoneT = Math.min(1, this.zoneT + real / 1.6);
    // the little spring in his body
    this.stretchV += (-this.stretch * 420 - this.stretchV * 17) * dt;
    this.stretch += this.stretchV * dt;
    if (this.phase === 'play' && this.still) {
      this.moveBits(real);
      this.moveSky(real, 0);
      return;
    }
    if (this.phase === 'play') {
      this.steer();
      const n = dt > 0.018 ? 2 : 1;
      for (let i = 0; i < n; i++) w.advance(dt / n, this.to);
      for (const e of w.events) this.on(e);
      w.events.length = 0;
      this.hints();
    } else if (this.phase === 'wait') {
      const y = h.y;
      h.y = this.idleY();
      h.vy = (h.y - y) / Math.max(0.001, real);
      if (h.y < 24 && y >= 24) this.stretchV = -3.4;
      h.x = W / 2;
    } else this.finale(real);

    // which way he looks and how far he leans
    if (Math.abs(h.vx) > 60) this.side = h.vx > 0 ? 1 : -1;
    this.lean += (clamp(h.vx / 880, -1, 1) - this.lean) * (1 - Math.exp(-real * 12));
    this.spin = h.dizzy > 0 ? this.spin + real * 9 : this.spin * Math.exp(-real * 10);
    this.trails(dt);
    this.moveBits(dt);
    this.moveSky(dt, w.cam - this.lastCam);
    this.lastCam = w.cam;
    this.moveLands(real);
    if (this.toastT > 0 && (this.toastT -= real) <= 0) this.toast = null;
    if (this.bannerT > 0 && (this.bannerT -= real) <= 0) this.banner = null;
    if ((this.emitIn -= real) <= 0) {
      this.emitIn = 0.1;
      if (this.phase !== 'wait') this.emit();
    }
    if ((this.bookIn -= real) <= 0) this.flushPoints();
  }

  private steer() {
    const h = this.world.hero;
    const has = (a: string, b: string) => (this.keys.has(a) || this.keys.has(b) ? 1 : 0);
    const k = has('arrowright', 'd') - has('arrowleft', 'a');
    if (k) this.to = h.x + k * 34;
    else if (this.tilting && this.tilt !== null) {
      const g = clamp(this.tilt / TILT, -1, 1);
      // a phone is never held quite level
      const free = Math.sign(g) * Math.max(0, Math.abs(g) - 0.06);
      this.to = h.x + free * 46;
    }
  }

  /** the first time only: a word about something new, when it comes into view */
  private hints() {
    if (!this.teach) return;
    const w = this.world;
    const seen = (y: number) => y < w.cam + w.h * 0.86 && y > w.hero.y - 30;
    if (w.metres > 25) this.tell('mid', 'Land in the middle of a step for Purrfect points!');
    if (w.foes.some((f) => seen(f.y))) this.tell('foe', 'Tap to throw a star, or jump on its head!');
    if (w.joy > 45) this.tell('joy', 'Stars fill your dream meter. Full = Rainbow Rush!');
    if (w.pads.some((p) => p.kind === 'cookie' && seen(p.y))) this.tell('cookie', 'Cookies break after one hop!');
    if (w.pads.some((p) => p.kind === 'mist' && seen(p.y))) this.tell('mist', 'Pale mist cannot carry you!');
    if (w.metres > 160) this.tell('edge', 'Leave on one side and you come back on the other!');
  }

  /* ---------------- the background ---------------- */

  /** `d`: how far the camera went up since the last frame */
  private moveSky(dt: number, d: number) {
    const w = this.world;
    const h = w.h;
    const place = PLACES[this.zone];
    for (const s of this.stars) {
      s.y += d * s.z;
      if (s.y > h + 8) {
        s.y -= h + 16;
        s.x = rnd(-60, W + 60);
      }
    }
    for (const c of this.back) {
      c.y += d * c.z;
      c.x += dt * (3 + c.z * 14);
      if (c.x > W + 90) c.x = -90;
      if (c.y > h + 60) {
        c.y = -60 - rnd(0, 90);
        c.x = rnd(-20, W + 20);
        c.s = rnd(0.7, 1.35);
      }
    }
    for (const o of this.isles) {
      o.y += d * o.z;
      if (o.y > h + 110) {
        o.y = -120 - rnd(40, 320);
        const left = Math.random() < 0.5;
        o.x = left ? rnd(8, 60) : W - rnd(8, 60);
        o.s = rnd(0.5, 0.86);
        o.z = 0.36 + o.s * 0.2;
        o.kind = `${w.world % WORLDS}${pick(['a', 'b'])}`;
      }
    }
    for (const q of this.air) {
      q.p += dt;
      q.y += d * (0.5 + q.z * 0.5);
      switch (place.air) {
        case 'petals':
          q.y += dt * (22 + q.z * 26);
          q.x += Math.sin(q.p * 1.3) * dt * 34 + dt * 12;
          break;
        case 'sprinkles':
          q.y += dt * (30 + q.z * 34);
          q.x += Math.sin(q.p) * dt * 10;
          break;
        case 'fireflies':
          q.y += Math.sin(q.p * 0.9) * dt * 20;
          q.x += Math.cos(q.p * 0.7 + q.z * 9) * dt * 24;
          break;
        case 'bubbles':
          q.y -= dt * (24 + q.z * 30);
          q.x += Math.sin(q.p * 1.6) * dt * 18;
          break;
        case 'snow':
          q.y += dt * (40 + q.z * 50);
          q.x += Math.sin(q.p * 0.9 + q.z * 7) * dt * 26;
          break;
        case 'meteors':
          q.y += dt * (q.z > 0.86 ? 420 : 6);
          q.x -= dt * (q.z > 0.86 ? 300 : 3);
          break;
        case 'gold':
          q.y += dt * 12;
          break;
      }
      const far = place.air === 'meteors' && q.z > 0.86 ? 700 : 20;
      if (q.y > h + far) {
        q.y = -12 - rnd(0, 30);
        q.x = rnd(0, W * (far > 100 ? 1.6 : 1));
      } else if (q.y < -60 && place.air === 'bubbles') q.y = h + 14;
      if (q.x < -30 && far < 100) q.x = W + 20;
      if (q.x > W + 30 && far < 100) q.x = -20;
    }
  }

  /** the places at the end of each world come closer, and fall behind when he has passed */
  private moveLands(dt: number) {
    const w = this.world;
    const now = w.world;
    for (const l of this.lands) {
      if (l.of < 0) continue;
      const [from, to] = w.stretchOf(l.of);
      const mid = w.cam + w.h * 0.5;
      const near = clamp((mid - from) / Math.max(1, to - from), 0, 1.6);
      l.near += (near - l.near) * (1 - Math.exp(-dt * 6));
      const show = l.ready && l.of <= now;
      l.a = clamp(l.a + (show ? dt * 0.9 : -dt * 4), 0, 1);
    }
    // the one behind him is out of sight: its place is free for the next
    const old = this.lands[(now + 1) % 2];
    if (w.along > 0.12 && old.of < now + 1) this.fetchLand(now + 1);
  }

  /* ---------------- sparks and words ---------------- */

  private bit(p: Pic, x: number, y: number, o: Partial<Bit>) {
    if (this.bits.length > (power.eco ? 130 : 280)) return;
    this.bits.push({ p, x, y, vx: 0, vy: 0, s0: 1, s1: 0, rot: 0, spin: 0, t: 0, dur: 0.6, a: 1, add: 0, tint: WHITE, drag: 0, fall: 0, long: 0, ...o });
  }
  private moveBits(dt: number) {
    for (const b of this.bits) {
      b.t += dt;
      const k = Math.exp(-b.drag * dt);
      b.vx *= k;
      b.vy = b.vy * k - b.fall * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.spin * dt;
    }
    this.bits = this.bits.filter((b) => b.t < b.dur);
    for (const o of this.words) {
      o.t += dt;
      o.y += dt * 46;
    }
    this.words = this.words.filter((o) => o.t < o.lasts);
  }
  /** y counts upwards here, like in the world */
  private burst(x: number, y: number, n: number, speed: number, tints: RGB[], { pics = ['dot', 'star'], ...o }: Partial<Bit> & { pics?: LightName[] } = {}) {
    if (!this.art) return;
    const many = power.eco ? Math.ceil(n * 0.6) : n;
    for (let i = 0; i < many; i++) {
      const a = (i / many) * 6.28 + rnd(-0.3, 0.3);
      const v = speed * rnd(0.45, 1);
      this.bit(this.art.l[pick(pics)], x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, s0: rnd(0.5, 1), s1: 0, spin: rnd(-6, 6), dur: rnd(0.4, 0.8), tint: pick(tints), drag: 2.4, fall: 420, ...o });
    }
  }
  private ring(x: number, y: number, from: number, to: number, tint: RGB, dur = 0.42, a = 0.9, flat = 1) {
    if (this.art) this.bit(this.art.l.ring, x, y, { s0: from, s1: to, dur, a, add: 0.7, tint, long: flat });
  }
  private flash(x: number, y: number, size: number, tint: RGB, dur = 0.24, a = 0.9) {
    if (this.art) this.bit(this.art.l.glow, x, y, { s0: size, s1: size * 1.3, dur, a, add: 1, tint });
  }
  /** little clouds from under his paws */
  private dust(x: number, y: number, n: number, tint: RGB = WHITE) {
    if (!this.art) return;
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1;
      this.bit(this.art.l.puff, x + s * rnd(4, 20), y + rnd(-4, 4), { vx: s * rnd(30, 130), vy: rnd(-10, 60), s0: rnd(0.24, 0.42), s1: rnd(0.5, 0.75), dur: rnd(0.35, 0.6), a: 0.75, tint, drag: 4 });
    }
  }
  private word(text: string, x: number, y: number, size: number, tint: RGB, lasts = 0.85) {
    this.words.push({ text, x: clamp(x, 40, W - 40), y, t: 0, size, tint, lasts });
    if (this.words.length > 7) this.words.shift();
  }
  private shake(n: number) {
    this.trauma = Math.min(1, this.trauma + n);
  }
  private slowMo(seconds: number, k: number) {
    this.slow = { left: seconds, k };
  }

  /* ---------------- what happens ---------------- */

  private on(e: GameEvent) {
    const w = this.world;
    const l = this.art?.l;
    if (!l) return;
    switch (e.k) {
      case 'hop': {
        this.hopAt = this.time;
        this.hopN++;
        this.stretchV = e.how === 'hop' ? -4.6 : -7;
        const place = PLACES[e.pad.world % WORLDS];
        if (e.how === 'hop' || e.how === 'bubble') sfx('djHop', { pitch: rnd(0.96, 1.05) });
        this.dust(e.x, e.y, e.how === 'hop' ? 4 : 8, mix(WHITE, place.cloud, 0.7));
        if (e.how === 'spring') {
          sfx('djSpring');
          haptic('light');
          this.ring(e.x, e.y + 6, 0.3, 1.3, GOLD, 0.45, 0.9, 0.4);
          this.burst(e.x, e.y + 10, 9, 220, [GOLD, WHITE, PINK], { pics: ['star', 'spark'], add: 0.5 });
        } else if (e.how === 'tramp') {
          sfx('djSpring', { pitch: 0.72 });
          sfx('djWhee');
          haptic('medium');
          this.shake(0.25);
          for (const k of [0.4, 0.2]) this.ring(e.x, e.y + 8, k, 1.9, CYAN, 0.55, 0.9, 0.36);
          this.burst(e.x, e.y + 12, 16, 300, RAINBOW, { pics: ['star', 'confetti'] });
          this.word('Wheee!', e.x, e.y + 60, 1, CYAN);
        } else if (e.how === 'gate') {
          sfx('djSpring', { pitch: 0.55 });
          sfx('djWhee');
          haptic('success');
          this.shake(0.5);
          this.white = 0.5;
          for (const k of [0.6, 0.4, 0.2]) this.ring(e.x, e.y + 8, k, 3.4, pick(RAINBOW), 0.8, 0.9, 0.4);
          this.burst(e.x, e.y + 14, 34, 430, RAINBOW, { pics: ['star', 'confetti', 'heart'], dur: 1.1 });
          for (let i = 0; i < 12; i++) this.bit(l.puff, rnd(20, W - 20), e.y, { vx: rnd(-60, 60), vy: rnd(20, 120), s0: 0.7, s1: 1.5, dur: rnd(0.5, 0.9), a: 0.8, drag: 2 });
        }
        if (e.perfect) {
          sfx('djPurrfect', { pitch: Math.min(14, e.perfect - 1) });
          if (e.perfect > 2) haptic('light');
          this.ring(e.x, e.y + 4, 0.3, 1.05 + Math.min(1, e.perfect * 0.08), e.perfect > 3 ? GOLD : WHITE, 0.4, 0.95, 0.42);
          this.burst(e.x, e.y + 8, 5 + Math.min(9, e.perfect), 190, e.perfect > 3 ? [GOLD, WHITE, PINK] : [WHITE, GOLD], { pics: ['spark', 'star'], add: 0.6 });
          const cheer = CHEERS[e.perfect] ?? (e.perfect > 4 ? `x${e.perfect}` : '');
          if (cheer) this.word(cheer, e.x, e.y + 74, 0.86 + Math.min(0.5, e.perfect * 0.04), e.perfect > 3 ? GOLD : WHITE, 1);
        }
        break;
      }
      case 'twinkle': {
        this.noteStep = this.time - this.noteAt < 0.7 ? this.noteStep + 1 : 0;
        this.noteAt = this.time;
        sfx('djTwinkle', { pitch: this.noteStep % 12 });
        this.flash(e.x, e.y, e.big ? 1.7 : 0.8, GOLD, 0.22);
        this.burst(e.x, e.y, e.big ? 12 : 4, e.big ? 230 : 130, [GOLD, WHITE], { pics: ['spark', 'dot'], add: 0.7, fall: 120, dur: 0.4 });
        if (e.big) {
          sfx('djBigStar');
          this.word(`+${25 * w.mult}`, e.x, e.y + 20, 0.8, GOLD);
        }
        break;
      }
      case 'power':
        sfx('djPower');
        haptic('medium');
        this.say(POWER_WORD[e.kind]);
        this.flash(e.x, e.y, 3, POWER_GLOW[e.kind], 0.4);
        for (const k of [0.3, 0.15]) this.ring(e.x, e.y, k, 1.8, POWER_GLOW[e.kind], 0.5);
        this.burst(e.x, e.y, 16, 260, [POWER_GLOW[e.kind], WHITE, GOLD], { pics: ['star', 'spark'], add: 0.5 });
        break;
      case 'shot':
        this.threw = 0.2;
        sfx('djThrow', { pitch: rnd(0.95, 1.1) });
        this.flash(e.x, e.y, 0.9, GOLD, 0.16);
        break;
      case 'hit':
        sfx('warsHit', { pitch: 1.3 });
        this.burst(e.x, e.y, 6, 190, FOE_BITS[e.foe], { pics: ['dot', 'star'] });
        break;
      case 'pop':
        sfx(e.stomp ? 'djStomp' : 'warsPop', { pitch: 3 });
        haptic('medium');
        this.shake(0.22);
        this.slowMo(0.09, 0.3);
        if (e.stomp) this.stretchV = -7;
        this.flash(e.x, e.y, 2.2, WHITE, 0.2);
        this.ring(e.x, e.y, 0.3, 1.5, FOE_BITS[e.foe][0], 0.45);
        this.burst(e.x, e.y, 18, 300, [...FOE_BITS[e.foe], WHITE], { pics: ['chunk0', 'chunk1', 'star', 'puff'], fall: 600 });
        this.word(`+${e.points}`, e.x, e.y + 26, 1, e.stomp ? GOLD : WHITE);
        break;
      case 'bonk':
        this.shake(0.5);
        if (e.shield) {
          sfx('warsShieldPop');
          haptic('medium');
          this.ring(e.x, e.y, 0.6, 2, CYAN, 0.5);
          this.burst(e.x, e.y, 16, 280, [CYAN, WHITE], { pics: ['bubble', 'dot'] });
          this.say('Your bubble saved you!');
        } else {
          sfx('warsOuch');
          haptic('slam');
          this.hurtN++;
          this.slowMo(0.12, 0.25);
          this.burst(e.x, e.y, 12, 240, [WHITE, GOLD], { pics: ['star', 'spark'] });
          this.word('Ouch!', e.x, e.y + 34, 1.1, hex('#ff9fae'));
        }
        break;
      case 'break':
        this.broke(e.pad);
        break;
      case 'fly':
        this.trail = [];
        this.shake(e.kind === 'balloon' ? 0.1 : 0.4);
        if (e.kind === 'rush') {
          sfx('djRush', { important: true });
          haptic('success');
          this.white = 0.8;
          this.showBanner('RAINBOW RUSH!', 'Nothing can stop him now', w.world, 1.7);
          this.burst(wrap(w.hero.x), w.hero.y + 20, 30, 420, RAINBOW, { pics: ['star', 'heart', 'confetti'], dur: 1 });
        } else sfx(e.kind === 'rocket' ? 'djRocket' : 'djBalloon');
        break;
      case 'land':
        sfx('djLand');
        this.dust(wrap(w.hero.x), w.hero.y - 20, 12);
        break;
      case 'mult':
        if (!e.up) break;
        sfx('warsMult', { pitch: e.n });
        this.word(`x${e.n}!`, wrap(w.hero.x) + 34, w.hero.y + 66, 1.15, RAINBOW[e.n % 6], 1);
        break;
      case 'world': {
        const n = e.n % WORLDS;
        const p = PLACES[n];
        this.zoneFrom = this.zone;
        this.zone = n;
        this.zoneT = 0;
        audio.setTheme(`dj${n}` as MusicTheme);
        sfx('djWorld');
        haptic('success');
        this.showBanner(p.name, `Up to ${p.goal}!`, e.n, 3);
        this.through();
        break;
      }
      case 'saved':
        sfx('djSaved', { important: true });
        haptic('slam');
        this.shake(0.4);
        this.say(w.clouds ? 'Caught! One safety cloud left.' : 'Caught by your safety cloud!', 2);
        for (let i = 0; i < 16; i++)
          this.bit(l.puff, e.x + rnd(-50, 50), w.cam + rnd(-10, 20), { vx: rnd(-160, 160), vy: rnd(30, 260), s0: rnd(0.5, 0.9), s1: 1.4, dur: rnd(0.5, 0.9), a: 0.9, drag: 2.4 });
        break;
      case 'fall':
        this.phase = 'over';
        this.endT = 0;
        this.toast = this.banner = null;
        this.flushPoints();
        sfx('warsOver', { important: true });
        haptic('rumble');
        this.emit();
        break;
    }
  }

  private broke(p: Pad) {
    const l = this.art!.l;
    const x = wrap(p.x);
    if (p.kind === 'cookie') {
      sfx('djCrunch');
      this.burst(x, p.y - 8, 12, 170, [hex('#c07a3a'), hex('#eeb46c'), hex('#5a2f24')], { pics: ['chunk0', 'chunk1', 'chunk2'], fall: 900, s0: 0.6 });
    } else if (p.kind === 'bubble') {
      sfx('djPop');
      this.ring(x, p.y - 12, 0.5, 1.1, CYAN, 0.35, 0.9, 0.5);
      this.burst(x, p.y - 10, 12, 190, [CYAN, WHITE], { pics: ['bubble', 'drop', 'dot'], fall: 500, s0: 0.5 });
    } else {
      if (p.kind === 'mist') sfx('djPuff');
      for (let i = 0; i < 9; i++) this.bit(l.puff, x + rnd(-34, 34), p.y + rnd(-14, 6), { vx: rnd(-50, 50), vy: rnd(-30, 40), s0: rnd(0.4, 0.7), s1: 1.1, dur: rnd(0.4, 0.8), a: 0.7, drag: 2 });
    }
  }

  /** straight through the clouds into the next world */
  private through() {
    const s = this.art!.s;
    const y = this.world.cam + this.world.h;
    for (let i = 0; i < (power.eco ? 9 : 16); i++)
      this.bit(s[i % 2 ? 'cloudA' : 'cloudB'], rnd(-20, W + 20), y + 40 + i * 34, {
        vx: rnd(-40, 40),
        vy: rnd(-160, -40),
        s0: rnd(1.3, 2.1),
        s1: rnd(2.2, 2.8),
        dur: rnd(1.1, 1.7),
        a: 0.9,
        tint: PLACES[this.zone].cloud,
      });
  }

  /** ribbons, sparks and speed */
  private trails(dt: number) {
    const w = this.world;
    const h = w.hero;
    const l = this.art?.l;
    if (!l || this.phase !== 'play') return;
    const fast = h.flight?.kind === 'rush' || h.flight?.kind === 'rocket' || h.vy > 980;
    if (fast) this.trail.unshift({ x: h.x, y: h.y + 14 });
    const keep = fast ? (power.eco ? 14 : 24) : Math.max(0, this.trail.length - 2);
    this.trail.length = Math.min(this.trail.length, keep);
    if (!fast) return;
    if (Math.random() < dt * 40) {
      // the air rushes by
      this.bit(l.streak, rnd(0, W), w.cam + w.h + 40, { vy: -900, s0: 0.5, s1: 0.4, dur: 1, a: 0.4, add: 1 });
    }
    if (h.flight?.kind === 'rush' && Math.random() < dt * 50)
      this.bit(l[pick<LightName>(['star', 'heart', 'spark'])], wrap(h.x + rnd(-22, 22)), h.y + rnd(-10, 30), {
        vx: rnd(-60, 60),
        vy: rnd(-120, 0),
        s0: rnd(0.4, 0.8),
        s1: 0,
        dur: 0.7,
        tint: pick(RAINBOW),
        add: 0.4,
      });
    if (h.flight?.kind === 'rocket' && Math.random() < dt * 60)
      this.bit(l.puff, wrap(h.x + (Math.random() < 0.5 ? -24 : 24)), h.y - 12, { vx: rnd(-20, 20), vy: rnd(-160, -60), s0: 0.24, s1: 0.7, dur: 0.6, a: 0.7, tint: pick([WHITE, PINK, GOLD]) });
  }

  /* ---------------- the end: he lands softly on a very big pillow ---------------- */

  private finale(real: number) {
    const before = this.endT;
    this.endT += real;
    const w = this.world;
    // the camera follows him down
    if (this.endT < 1.3) w.cam -= 1300 * real * (this.endT < 0.9 ? 1 : (1.3 - this.endT) / 0.4);
    for (const p of w.pads) if (p.gone >= 0) p.gone += real;
    if (before < 1.16 && this.endT >= 1.16) {
      sfx('djPillow');
      haptic('medium');
      this.stretchV = -9;
      this.shake(0.4);
      const x = wrap(w.hero.x);
      for (let i = 0; i < 26; i++)
        this.bit(this.art!.l[i % 3 ? 'puff' : 'drop'], x + rnd(-60, 60), this.bedY() + rnd(0, 20), {
          vx: rnd(-190, 190),
          vy: rnd(60, 330),
          s0: rnd(0.4, 0.8),
          s1: rnd(0.7, 1.1),
          spin: rnd(-4, 4),
          dur: rnd(0.8, 1.5),
          a: 0.9,
          drag: 1.6,
          fall: 200,
        });
    }
    if (this.endT > 1.65 && !this.slept) {
      this.slept = true;
      this.word('Zzz', wrap(w.hero.x) + 34, this.bedY() + 56, 1.1, WHITE, 2);
    }
    if (this.endT > 2.35 && this.endT < 100) {
      this.endT = 100;
      this.flushPoints();
      this.hooks.onOver(this.result());
    }
  }
  /** where the pillow is, in the world */
  private bedY() {
    const w = this.world;
    const k = smooth(clamp((Math.min(9, this.endT) - 0.72) / 0.44, 0, 1));
    return w.cam + (-90 + k * (w.h * 0.4 + 90));
  }
  private endY() {
    const w = this.world;
    const t = Math.min(9, this.endT);
    if (t >= 1.16) return this.bedY() + Math.abs(Math.sin((t - 1.16) * 8)) * 26 * Math.exp(-(t - 1.16) * 5);
    const k = smooth(clamp(t / 0.5, 0, 1));
    return w.cam + (-60 + k * (w.h * 0.4 + 90)) + Math.max(0, 1 - t / 1.16) * 10;
  }

  /* ---------------- drawing ---------------- */

  private ink = ((): ((o: Ink) => Ink) => {
    // one piece of memory for all of it: thousands of these a second
    const k: Ink = {};
    return (o) => {
      k.rot = o.rot ?? 0;
      k.a = o.a ?? 1;
      k.add = o.add ?? 0;
      k.flash = o.flash ?? 0;
      k.tint = o.tint;
      return k;
    };
  })();

  private draw() {
    const art = this.art;
    if (!art) return;
    const { s, l } = art;
    const b = this.batch;
    const w = this.world;
    const H = w.h;
    const t = this.time;
    const ink = this.ink;
    const place = PLACES[this.zone];
    const from = PLACES[this.zoneFrom];
    const z = smooth(this.zoneT);
    // the higher in a world, the more of the upper sky
    const rise = clamp(this.lands[w.world % 2].near, 0, 1) * 0.55;
    const sky = [0, 1, 2].map((i) => {
      const c = place.sky[i];
      const up = i ? mix(c, place.sky[i - 1], rise * (i === 2 ? 0.8 : 0.45)) : c;
      return z < 1 ? mix(from.sky[i], up, z) : up;
    });
    const quake = this.trauma * this.trauma * 9;
    const qx = Math.sin(t * 71) * quake;
    const qy = Math.cos(t * 83) * quake;
    b.begin(this.scale, this.ox + qx * this.scale, qy * this.scale, sky[0], sky[1], sky[2]);
    const side = this.ox / this.scale + 20;
    const cam = w.cam;
    const Y = (y: number) => H - (y - cam);

    /* stars, light and curtains of colour */
    const night = from.stars + (place.stars - from.stars) * z;
    if (night > 0.05)
      for (const q of this.stars) {
        const tw = 0.55 + 0.45 * Math.sin(t * 2 + q.p * 5);
        b.put(l[q.s > 0.12 ? 'spark' : 'dot'], q.x, q.y, q.s * (q.s > 0.12 ? 2.4 : 1.1), q.s * (q.s > 0.12 ? 2.4 : 1.1), ink({ a: night * tw, add: 1 }));
      }
    b.put(l.fog, W * 0.5, H * 0.2, 1.8, 1.6, ink({ a: 0.4 * (1 - night * 0.6), add: 0.6, tint: place.far }));
    if (place.air === 'snow' || (z < 1 && from.air === 'snow')) {
      const a = place.air === 'snow' ? z : 1 - z;
      for (let i = 0; i < 6; i++) {
        const x = W * (i / 5) + Math.sin(t * 0.35 + i * 1.7) * 40;
        b.put(
          l.streak,
          x,
          H * 0.24 + Math.sin(t * 0.5 + i) * 20,
          9,
          3.6 + Math.sin(t * 0.7 + i * 2) * 0.5,
          ink({ a: 0.24 * a, add: 1, rot: Math.sin(t * 0.3 + i) * 0.16, tint: [hex('#6fffc4'), hex('#8fb4ff'), hex('#c79bff')][i % 3] }),
        );
      }
    }
    for (const c of this.back) b.put(s[c.kind as SpriteName], c.x, c.y, c.s, c.s, ink({ a: 0.34 + c.z * 0.9, tint: place.cloud }));

    /* the place he is going to */
    for (let k = 0; k < 2; k++) {
      const m = this.lands[k];
      if (m.a <= 0 || !m.ready) continue;
      const u = Math.min(1, m.near);
      const pass = Math.max(0, m.near - 1);
      const [a0, a1] = w.stretchOf(m.of);
      const g = 0.44 + 0.68 * Math.pow(u, 1.5);
      const y = H * (0.37 + 0.4 * Math.pow(u, 1.7)) + pass * (a1 - a0) * 0.86 + Math.sin(t * 0.6 + k) * 4;
      if (y - 340 * g > H) continue;
      // light behind it, so it always stands out
      b.put(l.glow, W / 2, y - 130 * g, 7.4 * g, 7.4 * g, ink({ a: (0.42 + 0.06 * Math.sin(t * 1.4)) * m.a, add: 0.8, tint: mix(place.far, WHITE, 0.4) }));
      b.put(landPic(2 + k), W / 2, y, g, g, ink({ a: m.a * (0.7 + 0.16 * u), rot: Math.sin(t * 0.5 + k) * 0.008 }));
      // far away it hangs in the haze
      if (u < 0.75) b.put(l.fog, W / 2, y + 40 * g, 1.1 * g, 0.55 * g, ink({ a: m.a * (0.75 - u) * 0.8, tint: place.far }));
      if (this.lands[k].of === w.world)
        for (let i = 0; i < 5; i++)
          b.put(l.spark, W / 2 + Math.sin(i * 2.4 + 1) * 120 * g, y - (60 + i * 58) * g, 0.4, 0.4, ink({ a: Math.max(0, Math.sin(t * 1.8 + i * 1.9)) * m.a, add: 1, rot: t * 0.4 }));
    }

    /* islands that drift by */
    for (const o of this.isles) b.put(art.isle[o.kind], o.x, o.y + Math.sin(t * 0.8 + o.p) * 5, o.s, o.s, ink({ a: 0.95, rot: Math.sin(t * 0.6 + o.p) * 0.03 }));
    this.drawAir(b, l, t, z);

    /* how high is this? */
    this.drawMarks(b, art, Y);

    /* steps */
    const flying = w.hero.flight;
    if (flying && flying.kind !== 'balloon') b.put(l.flat, W / 2, H / 2, (W + side * 2) / 16, H / 16, ink({ a: 0.12, tint: NIGHT }));
    for (const p of w.pads) this.drawPad(p, b, art, Y(p.y), t);

    /* things to catch */
    for (const q of w.twinkles) {
      const y = Y(q.y);
      if (y < -20 || y > H + 20) continue;
      const turn = Math.cos(t * 3 + q.p);
      if (q.big) {
        b.put(l.glow, q.x, y, 1.5, 1.5, ink({ a: 0.5 + 0.2 * Math.sin(t * 5 + q.p), add: 1, tint: GOLD }));
        b.put(s.bigstar, q.x, y + Math.sin(t * 2.6 + q.p) * 3, 1, 1, ink({ rot: Math.sin(t * 2 + q.p) * 0.2 }));
      } else {
        b.put(l.glow, q.x, y, 0.66, 0.66, ink({ a: 0.4, add: 1, tint: GOLD }));
        b.put(s.twinkle, q.x, y + Math.sin(t * 2.6 + q.p) * 2, 0.62 + 0.42 * Math.abs(turn), 1.02, ink({ flash: turn > 0.93 ? 0.4 : 0 }));
      }
    }
    for (const q of w.prizes) {
      const y = Y(q.y) - 4 + Math.sin(t * 2.4 + q.p) * 5;
      if (y < -40) continue;
      const g = 1 + Math.sin(t * 3 + q.p) * 0.05;
      b.put(l.glow, q.x, y, 2.1 * g, 2.1 * g, ink({ a: 0.7, add: 1, tint: POWER_GLOW[q.kind] }));
      b.put(s[q.kind], q.x, y, 1.05, 1.05, ink({ rot: Math.sin(t * 1.7 + q.p) * 0.12 }));
      b.put(l.soap, q.x, y, 1.42 * g, 1.42 / g, ink({ a: 0.75, rot: t * 0.4 }));
    }

    /* nightmares */
    for (const f of w.foes) {
      const y = Y(f.y);
      if (y < -60) continue;
      const flash = f.hurt * 0.8;
      if (f.kind === 'swirl') {
        const g = 1 + Math.sin(t * 3 + f.id) * 0.06;
        b.put(l.glow, f.x, y, 3.2 * g, 3.2 * g, ink({ a: 0.55, add: 0.7, tint: hex('#8f4fe8') }));
        for (let i = 0; i < 3; i++)
          b.put(l.swirl, f.x, y, (1.5 - i * 0.4) * g, (3.6 - i) * 0.98 * g, ink({ a: 0.85, tint: [hex('#6a3fd0'), hex('#b06af0'), hex('#ff9fe8')][i], rot: t * (1.6 + i * 1.2) + f.id }));
        b.put(l.dot, f.x, y, 1.9 * g, 1.9 * g, ink({ tint: hex('#140a2c'), flash }));
        b.put(l.ring, f.x, y, 0.32 * g, 0.32 * g, ink({ a: 0.9, add: 1, tint: PINK }));
        continue;
      }
      b.put(l.glow, f.x, y, 1.7, 1.7, ink({ a: 0.4, add: 0.8, tint: FOE_BITS[f.kind][0] }));
      if (f.kind === 'bat') {
        const up = Math.sin(t * 15 + f.id) > 0;
        b.put(s[up ? 'bat0' : 'bat1'], f.x, y + (up ? 0 : -2), 1.02, 1.02, ink({ rot: Math.cos(f.p) * 0.16, flash }));
      } else b.put(s[f.kind], f.x, y, 1.05, f.kind === 'ghost' ? 1.05 + Math.sin(t * 6) * 0.05 : 1.05, ink({ rot: Math.cos(f.p) * 0.14, flash, a: f.kind === 'ghost' ? 0.94 : 1 }));
    }
    for (const q of w.shots) {
      const y = Y(q.y);
      const rot = Math.atan2(q.vx, q.vy);
      b.put(l.streak, q.x - q.vx * 0.02, y + q.vy * 0.02, 1.2, 0.5, ink({ a: 0.7, add: 1, tint: GOLD, rot }));
      b.put(l.glow, q.x, y, 0.8, 0.8, ink({ a: 0.8, add: 1, tint: GOLD }));
      b.put(s.twinkle, q.x, y, 1.05, 1.05, ink({ rot: t * 16 }));
    }

    if (this.phase === 'over') {
      const y = Y(this.bedY());
      if (this.endT > 0.7) b.put(s.gate, W / 2, y + 6, 1, 1 - clamp(this.stretch, -0.3, 0.3) * 0.2, ink({}));
    }
    this.drawTrail(b, l, Y, t);
    this.drawHero(b, art, Y, t);

    /* sparks */
    for (const o of this.bits) {
      const k = o.t / o.dur;
      const g = o.s0 + (o.s1 - o.s0) * k;
      const a = o.a * (k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1);
      b.put(o.p, o.x, Y(o.y), g, g * (o.long || 1), ink({ rot: o.rot, a, add: o.add, tint: o.tint }));
    }
    /* words */
    for (const o of this.words) {
      const pop = o.t < 0.14 ? 0.5 + (o.t / 0.14) * 0.75 : Math.max(1, 1.25 - (o.t - 0.14) * 2.4);
      const g = o.size * pop * 0.82;
      let width = 0;
      for (const c of o.text) width += (art.letters[c]?.w ?? 7) * 0.76;
      let x = clamp(o.x, (width * g) / 2 + 6, W - (width * g) / 2 - 6) - (width * g) / 2;
      const y = Y(o.y);
      const a = o.t > o.lasts - 0.25 ? Math.max(0, (o.lasts - o.t) / 0.25) : 1;
      let i = 0;
      for (const c of o.text) {
        const d = art.letters[c];
        const adv = (d?.w ?? 7) * 0.76 * g;
        if (d) b.put(d, x + adv / 2, y - Math.abs(Math.sin(o.t * 9 - i * 0.5)) * 3 * g, g, g, ink({ a, tint: o.tint }));
        x += adv;
        i++;
      }
    }
    // beside the sky (tablet, computer) it gets quietly dark
    if (side > 24)
      for (const k of [-1, 1]) {
        const x = k < 0 ? -side / 2 : W + side / 2;
        b.put(l.flat, x, H / 2, side / 16, (H + 20) / 16, ink({ a: 0.34, tint: NIGHT }));
        b.put(l.flat, k < 0 ? 0 : W, H / 2, 2 / 16, (H + 20) / 16, ink({ a: 0.5 }));
      }
    if (this.white > 0) b.put(l.core, W / 2, H / 2, 60, 60, ink({ a: this.white * 0.75, add: 1 }));
    b.flush();
  }

  private drawAir(b: Batch, l: Art['l'], t: number, z: number) {
    const place = PLACES[this.zone];
    const ink = this.ink;
    this.air.forEach((q, i) => {
      const tint = place.bits[i % place.bits.length];
      switch (place.air) {
        case 'petals':
          b.put(l.drop, q.x, q.y, 1.15 * q.s, 0.8 * q.s, ink({ a: 0.85 * z, tint, rot: Math.sin(q.p * 1.3) * 1.2 + i }));
          break;
        case 'sprinkles':
          b.put(l.confetti, q.x, q.y, 0.55 * q.s, 0.8 * q.s, ink({ a: 0.9 * z, tint, rot: q.p * 1.4 + i }));
          break;
        case 'fireflies': {
          const a = Math.max(0, Math.sin(q.p * 1.7 + i)) * z;
          b.put(l.glow, q.x, q.y, 0.6 * q.s, 0.6 * q.s, ink({ a: a * 0.8, add: 1, tint }));
          b.put(l.dot, q.x, q.y, 0.24, 0.24, ink({ a, add: 0.5, tint }));
          break;
        }
        case 'bubbles':
          b.put(l.soap, q.x, q.y, 0.34 * q.s * (0.5 + q.z), 0.34 * q.s * (0.5 + q.z), ink({ a: 0.7 * z }));
          break;
        case 'snow':
          b.put(l.dot, q.x, q.y, 0.42 * q.s * q.z, 0.42 * q.s * q.z, ink({ a: 0.9 * z }));
          break;
        case 'meteors':
          if (q.z > 0.86) b.put(l.streak, q.x, q.y, 0.4, 0.8, ink({ a: 0.85 * z, add: 1, tint, rot: 0.62 }));
          else b.put(l.glow, q.x, q.y, 0.3 * q.s, 0.3 * q.s, ink({ a: (0.4 + 0.4 * Math.sin(t * 2 + i)) * z, add: 1, tint }));
          break;
        case 'gold':
          b.put(l.spark, q.x, q.y, 0.42 * q.s, 0.42 * q.s, ink({ a: Math.max(0, Math.sin(q.p * 2.2 + i)) * z, add: 1, tint, rot: q.p * 0.5 }));
          break;
      }
    });
  }

  /** a dotted line every hundred metres, and the flags of whoever was here before */
  private drawMarks(b: Batch, art: Art, Y: (y: number) => number) {
    const w = this.world;
    const l = art.l;
    const ink = this.ink;
    const zero = 60;
    const low = Math.max(1, Math.ceil((w.cam - zero) / (100 * METRE)));
    for (let i = low; i * 100 * METRE + zero - w.cam < w.h; i++) {
      const y = Y(i * 100 * METRE + zero);
      for (let x = 8; x < W; x += 22) b.put(l.flat, x, y, 11 / 16, 1.6 / 16, ink({ a: 0.4 }));
      let x = W - 8;
      const text = `${i * 100}m`;
      for (const c of [...text].reverse()) {
        const d = art.letters[c];
        x -= d.w * 0.4 * 0.76;
        b.put(d, x + d.w * 0.2, y - 9, 0.52, 0.52, ink({ a: 0.85 }));
      }
    }
    if (!this.flags) return;
    for (const f of this.flags.list) {
      const y = Y(f.metres * METRE + zero);
      if (y < -20 || y > w.h + 20) continue;
      const tint = f.mine ? GOLD : hex('#c9b6ff');
      for (let x = 100; x < W; x += 16) b.put(l.flat, x, y, 8 / 16, 2 / 16, ink({ a: 0.75, tint }));
      b.put(l.flat, 3, y, 4 / 16, 34 / 16, ink({ tint: WHITE }));
      b.put(f.pic, 4, y, 1 + Math.sin(this.time * 3 + f.metres) * 0.02, 1, ink({ rot: Math.sin(this.time * 2.2 + f.metres) * 0.025 }));
    }
  }

  private drawPad(p: Pad, b: Batch, art: Art, y0: number, t: number) {
    const H = this.world.h;
    if (y0 < -70 || y0 > H + 80) return;
    const { s, l } = art;
    const ink = this.ink;
    const x = p.x;
    // pushed down by his paws, and back up again
    const dip = p.dip > 0 ? Math.sin(p.dip * Math.PI) * 7 * p.dip : 0;
    const y = y0 + dip;
    const g = p.w / 70;
    switch (p.kind) {
      case 'gate': {
        b.put(l.glow, W / 2, y, 8, 2.4, ink({ a: 0.5 + 0.15 * Math.sin(t * 3), add: 1, tint: GOLD }));
        b.put(s.gate, W / 2, y, 1, 1 - dip * 0.02, ink({}));
        // arrows of light: this is the way out
        for (let i = 0; i < 3; i++)
          for (const k of [-1, 0, 1]) b.put(l.arrow, W / 2 + k * 96, y - 34 - i * 17, 0.8, -0.8, ink({ a: Math.max(0, Math.sin(t * 5 - i * 1.1)) * 0.75, add: 0.6, tint: GOLD }));
        return;
      }
      case 'cookie': {
        if (p.gone < 0) return b.put(s.cookie, x, y, g, g, ink({}));
        const k = p.gone;
        for (const [n, d] of [
          ['crumbL', -1],
          ['crumbR', 1],
        ] as const)
          b.put(s[n], x + d * k * 60, y0 + k * 40 + k * k * 700, g, g, ink({ rot: d * k * 2.4, a: Math.max(0, 1 - k * 1.1) }));
        return;
      }
      case 'bubble':
        if (p.gone < 0) b.put(s.bubble, x, y + Math.sin(t * 2.2 + p.p) * 2, g * (1 + Math.sin(t * 3 + p.p) * 0.03), g * (1 - Math.sin(t * 3 + p.p) * 0.05), ink({ a: 0.95 }));
        return;
      case 'mist':
        if (p.gone < 0) b.put(l.cloud, x + Math.sin(t * 0.8 + p.p) * 5, y + 9, 0.52, 0.56, ink({ a: 0.62 }));
        return;
      case 'puffy':
        if (p.gone < 0) b.put(s.puffy, x, y, p.w / 122, p.w / 122, ink({ a: p.used ? 0.6 : 0.96 }));
        return;
      case 'blink': {
        if (p.solid < 0.06) return;
        // about to leave: it flickers first
        const out = p.solid < 0.97 && Math.cos(p.p) < 0 ? 0.6 + 0.4 * Math.sin(t * 38) : 1;
        b.put(l.glow, x, y + 6, 2 * g, 0.9, ink({ a: 0.5 * p.solid * out, add: 1, tint: GOLD }));
        b.put(s.blink, x, y, g * (0.8 + p.solid * 0.2), g * (0.8 + p.solid * 0.2), ink({ a: p.solid * out, flash: 1 - p.solid }));
        return;
      }
    }
    const name = `pad${p.world % WORLDS}${p.variant}` as SpriteName;
    if (p.kind === 'slide') {
      const flap = Math.sin(t * 11 + p.id);
      for (const k of [-1, 1]) b.put(s.wing, x + k * (p.w / 2 - 3), y + 7, k * 0.92, 0.92, ink({ rot: k * (-0.16 + flap * 0.34) }));
    } else if (p.kind === 'lift') for (const k of [-1, 1]) b.put(s.lifter, x + k * p.w * 0.44, y - 21, 0.82, 0.82, ink({ rot: k * 0.12 + Math.sin(t * 1.8 + p.id + k) * 0.07 }));
    b.put(s[name], x, y, g, g * (1 - dip * 0.012), ink({}));
    if (p.extra === 'spring') {
      const up = p.dip > 0.12;
      const k = up ? 0.62 + 0.42 * Math.min(1, p.dip * 1.4) : 1;
      b.put(s[up ? 'spring1' : 'spring0'], x + p.ex, y + 1, 1, up ? k : 1 + Math.sin(t * 4 + p.id) * 0.04, ink({}));
    } else if (p.extra === 'tramp') {
      b.put(s.tramp, x, y + 1, 0.98 + dip * 0.012, 1 + (p.dip > 0 ? Math.sin(p.dip * 14) * 0.24 * p.dip : 0), ink({}));
      if (!p.used) for (let i = 0; i < 2; i++) b.put(l.arrow, x, y - 26 - i * 11, 0.5, -0.5, ink({ a: Math.max(0, Math.sin(t * 5 - i * 1.2)) * 0.8, add: 0.6, tint: CYAN }));
    }
  }

  /** a ribbon behind him: the whole rainbow in a rush, pink light after a big jump */
  private drawTrail(b: Batch, l: Art['l'], Y: (y: number) => number, t: number) {
    const n = this.trail.length;
    if (n < 2) return;
    const h = this.world.hero;
    const rush = h.flight?.kind === 'rush';
    const ink = this.ink;
    const base = wrap(h.x) - h.x;
    for (let i = n - 1; i > 0; i--) {
      const p = this.trail[i];
      const q = this.trail[i - 1];
      const len = Math.hypot(q.x - p.x, q.y - p.y);
      if (len > 120) continue;
      const rot = Math.atan2(q.x - p.x, q.y - p.y);
      const a = (1 - i / n) * (rush ? 0.95 : 0.5);
      const sway = Math.sin(t * 14 - i * 0.6) * 1.6;
      const x = (p.x + q.x) / 2 + base;
      const y = Y((p.y + q.y) / 2);
      for (const over of x < 40 ? [0, W] : x > W - 40 ? [0, -W] : [0]) {
        if (rush)
          for (let c = 0; c < 6; c++)
            b.put(l.flat, x + over + (c - 2.5) * 6.2 * Math.cos(rot) + sway, y + (c - 2.5) * 6.2 * Math.sin(rot), 6.8 / 16, (len + 1.6) / 16, ink({ a, tint: RAINBOW[c], rot }));
        else b.put(l.flat, x + over, y, (10 * (1 - i / n) + 2) / 16, (len + 1.5) / 16, ink({ a: a * 0.8, add: 0.7, tint: i % 2 ? PINK : GOLD, rot }));
      }
    }
  }

  private pose(): CatFrame {
    const h = this.world.hero;
    if (this.phase === 'over') return this.endT > 1.16 ? 'squash' : Math.sin(this.time * 12) > 0 ? 'dizzy' : 'fall2';
    if (h.dizzy > 0) return 'dizzy';
    if (h.flight) return Math.sin(this.time * 13) > 0 ? 'hero' : 'hero2';
    if (this.threw > 0) return 'throw';
    if (this.time - this.hopAt < 0.085) return 'squash';
    if (h.vy > 900) return Math.sin(this.time * 13) > 0 ? 'hero' : 'hero2';
    if (h.vy > 230) return this.hopN % 2 ? 'rise' : 'rise2';
    if (h.vy > -150) return 'top';
    return Math.sin(this.time * 16) > 0 ? 'fall' : 'fall2';
  }

  private drawHero(b: Batch, art: Art, Y: (y: number) => number, t: number) {
    const { s, l } = art;
    const w = this.world;
    const h = w.hero;
    const ink = this.ink;
    const over = this.phase === 'over';
    const x0 = wrap(h.x);
    const paws = Y(over ? this.endY() : h.y);
    const frame = art.cat[this.pose()];
    const st = clamp(this.stretch, -0.3, 0.3) + (over ? 0 : clamp(h.vy / 1400, -0.5, 1) * 0.05);
    const sx = 1 - st * 0.7;
    const sy = 1 + st;
    const rot = over ? (this.endT < 1.16 ? Math.sin(t * 9) * 0.3 : 0) : this.lean * 0.24 + Math.sin(this.spin) * 0.4 * Math.min(1, h.dizzy * 3);
    const y = paws - 23 * sy;
    // blinking while nothing can hurt him
    const a = h.safe > 0 && !h.flight && this.phase === 'play' ? (Math.sin(t * 34) > -0.2 ? 1 : 0.45) : 1;
    const fl = h.flight?.kind;
    // half out of the sky on one side: the other half is already back on the other side
    const spots = x0 < 46 ? [x0, x0 + W] : x0 > W - 46 ? [x0, x0 - W] : [x0];
    for (const x of spots) {
      if (fl === 'rush') {
        b.put(l.glow, x, y, 4 + Math.sin(t * 16) * 0.3, 4, ink({ a: 0.85, add: 1, tint: RAINBOW[Math.floor(t * 12) % 6] }));
        for (let i = 0; i < 4; i++)
          b.put(l.spark, x + Math.cos(t * 7 + i * 1.57) * 38, y + Math.sin(t * 7 + i * 1.57) * 38, 0.5, 0.5, ink({ add: 1, tint: RAINBOW[(i + Math.floor(t * 8)) % 6], rot: t * 5 }));
      } else if (fl === 'rocket') {
        const f = 1 + Math.sin(t * 40) * 0.2;
        for (const k of [-1, 1]) {
          b.put(l.streak, x + k * 25, y + 44, 1.5, 0.6 * f, ink({ a: 0.9, add: 1, tint: hex('#ff8a3c') }));
          b.put(l.streak, x + k * 25, y + 38, 0.8, 0.4 * f, ink({ add: 1, tint: GOLD }));
        }
        b.put(s.jet, x, y + 4, 1, 1, ink({ rot: rot * 0.6 }));
      } else if (fl === 'balloon') {
        const sway = Math.sin(t * 2.4) * 0.12 + this.lean * 0.3;
        b.put(s.bunch, x + this.side * 19 * sx, paws - 58, 1, 1, ink({ rot: sway }));
      }
      if (w.joy > 80 && !fl && !over) b.put(l.glow, x, y, 2.6 + Math.sin(t * 8) * 0.3, 2.6, ink({ a: ((w.joy - 80) / 20) * 0.6, add: 1, tint: RAINBOW[Math.floor(t * 6) % 6] }));
      if (h.shoes > 0 && !over) b.put(s.shoes, x, paws - 1, 0.86, 0.86, ink({ a }));
      const rider = this.flags?.rider;
      if (rider) {
        // she looks over his shoulder, and lags behind a little when he turns or falls
        const hop = clamp(h.vy / 1400, -0.5, 1) * 5;
        b.put(rider, x - this.side * 19 * sx + Math.sin(rot) * 20, y - 9 * sy + hop + Math.sin(t * 2.2) * 0.6, this.side * (1 - st * 0.3), 1 + st * 0.5, ink({ rot: rot * 1.2 - this.side * 0.16, a }));
      }
      b.put(frame, x, y, this.side * sx, sy, ink({ rot, a }));
      if (h.dizzy > 0) for (let i = 0; i < 3; i++) b.put(l.star, x + Math.cos(t * 6 + i * 2.1) * 26, y - 34 + Math.sin(t * 6 + i * 2.1) * 7, 0.5, 0.5, ink({ tint: GOLD }));
      if (h.shield && !over) {
        const g = 0.86 + Math.sin(t * 3.4) * 0.02;
        b.put(l.shield, x, y, g, g, ink({ a: 0.95, tint: hex('#a5e4ff'), add: 0.45, rot: t * 0.3 }));
      }
      if (h.magnet > 0 && !over)
        for (let i = 0; i < 2; i++) {
          const u = (t * 0.9 + i * 0.5) % 1;
          b.put(l.ring, x, y, 3 * (1 - u) + 0.5, 3 * (1 - u) + 0.5, ink({ a: Math.sin(u * Math.PI) * 0.45, add: 1, tint: hex('#ff7f9f') }));
        }
    }
    // far above the screen (a big launch): a little arrow shows where he is
    if (paws < -10 && !over) b.put(l.arrow, x0, 128, 0.9, -0.9, ink({ a: 0.9, tint: GOLD }));
  }

  /* ---------------- for tests and photographs ---------------- */
  devInfo() {
    return { count: this.batch.count, orders: this.batch.orders, sharp: this.sharp, bits: this.bits.length, pads: this.world.pads.length };
  }
  /** straight to a world (only while building the game) */
  devLeap(n: number, along = 0) {
    if (!import.meta.env.DEV) return;
    const w = this.world;
    for (let i = 0; i < 9000 && (w.world < n || w.along < along); i++) {
      w.hero.flight = { kind: 'rush', left: 1 };
      w.advance(0.05, W / 2);
      if (w.events.some((e) => e.k === 'world')) this.zone = this.zoneFrom = w.world % WORLDS;
      w.events.length = 0;
    }
    w.hero.flight = { kind: 'rush', left: 0.05 };
    this.lastCam = w.cam;
    for (const o of this.isles) o.kind = `${w.world % WORLDS}${pick(['a', 'b'])}`;
    this.fetchLand(w.world);
    this.to = w.hero.x;
  }
}
