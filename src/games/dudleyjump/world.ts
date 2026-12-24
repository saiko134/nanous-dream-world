/**
 * The rules of Dudley Jump, without a single picture: he bounces by himself,
 * the player steers him left and right, and the only way is up.
 *
 * The sky is 360 units wide and has no walls: whoever leaves on the right comes
 * back on the left. y counts upwards; ten units are one metre.
 */
import { clamp } from '../../core/util';

export const W = 360;
export const METRE = 10;
export const GRAVITY = 1500;
/** an ordinary hop: 208 units high */
export const HOP = 790;
export const SPRING = 1190;
export const TRAMP = 1480;
/** the big bed at the end of a world throws him right into the next one */
export const LAUNCH = 1720;
/** no two steps in a row are further apart than this */
export const MAX_GAP = 172;

export const WORLD_LENGTH = [4400, 6000, 6800, 7400, 8000, 8600, 9200];
export const WORLDS = WORLD_LENGTH.length;

export const MAX_MULT = 5;
export const CHAIN_STEP = 4;
const CHAIN_TOP = (MAX_MULT - 1) * CHAIN_STEP + 3;
/** what fills the dream meter (100 = full) */
const JOY = { twinkle: 0.9, big: 3, perfect: 1.6, foe: 5 };
export const POINTS = { twinkle: 5, big: 25, perfect: 10, foe: 50, fish: 100, world: 250 };

export type PadKind = 'pad' | 'slide' | 'lift' | 'cookie' | 'bubble' | 'blink' | 'mist' | 'puffy' | 'gate';
export type Extra = 'spring' | 'tramp';
export interface Pad {
  id: number;
  kind: PadKind;
  x: number;
  y: number;
  w: number;
  /** which world it belongs to */
  world: number;
  /** the middle of its walk, how far and how fast it goes */
  x0: number;
  y0: number;
  far: number;
  pace: number;
  p: number;
  extra: Extra | null;
  ex: number;
  /** he has been here */
  used: boolean;
  /** seconds since it broke, popped or blew away (-1: still there) */
  gone: number;
  /** pushed down by his paws: 1 → 0 */
  dip: number;
  /** for the pads that come and go: 0 (away) … 1 (solid) */
  solid: number;
  variant: number;
}
export interface Twinkle {
  x: number;
  y: number;
  big: boolean;
  /** on its way to him */
  pull: number;
  p: number;
}
export type PowerKind = 'balloon' | 'rocket' | 'shield' | 'magnet' | 'shoes' | 'cloud' | 'fish';
export interface Prize {
  x: number;
  y: number;
  kind: PowerKind;
  p: number;
}
export type FoeKind = 'bat' | 'ghost' | 'ufo' | 'swirl';
export interface Foe {
  id: number;
  kind: FoeKind;
  x: number;
  y: number;
  x0: number;
  y0: number;
  far: number;
  pace: number;
  p: number;
  hp: number;
  hurt: number;
}
export interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  foe: number;
}
export type FlightKind = 'balloon' | 'rocket' | 'rush';
export const FLIGHTS: Record<FlightKind, { speed: number; lasts: number }> = {
  balloon: { speed: 400, lasts: 3.1 },
  rocket: { speed: 860, lasts: 2 },
  rush: { speed: 740, lasts: 3.4 },
};
export const MAGNET = 11;
export const SHOES = 7;

export type GameEvent =
  | { k: 'hop'; x: number; y: number; pad: Pad; perfect: number; how: 'hop' | 'spring' | 'tramp' | 'gate' | 'bubble' }
  | { k: 'twinkle'; x: number; y: number; big: boolean; n: number }
  | { k: 'power'; x: number; y: number; kind: PowerKind }
  | { k: 'shot'; x: number; y: number }
  | { k: 'hit'; x: number; y: number; foe: FoeKind }
  | { k: 'pop'; x: number; y: number; foe: FoeKind; stomp: boolean; points: number }
  | { k: 'bonk'; x: number; y: number; shield: boolean }
  | { k: 'break'; pad: Pad }
  | { k: 'fly'; kind: FlightKind }
  | { k: 'land'; kind: FlightKind }
  | { k: 'mult'; n: number; up: boolean }
  | { k: 'world'; n: number }
  | { k: 'saved'; x: number }
  | { k: 'fall' };

export interface Hero {
  /** keeps counting past the edges; use `wrap` for where he is on the screen */
  x: number;
  y: number;
  vx: number;
  vy: number;
  flight: { kind: FlightKind; left: number } | null;
  shield: boolean;
  magnet: number;
  /** springy slippers: so many hops left */
  shoes: number;
  dizzy: number;
  /** nothing can touch him for a moment */
  safe: number;
}

export const wrap = (x: number) => ((x % W) + W) % W;
/** the shortest way round from b to a */
export const apart = (a: number, b: number) => wrap(a - b + W / 2) - W / 2;
/** 0 at the start, slowly on its way to 1 */
export const hardness = (y: number) => 1 - Math.exp(-Math.max(0, y) / 16000);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export class World {
  hero: Hero = { x: W / 2, y: 60, vx: 0, vy: HOP, flight: null, shield: false, magnet: 0, shoes: 0, dizzy: 0, safe: 0 };
  /** the bottom of the screen */
  cam = 0;
  pads: Pad[] = [];
  twinkles: Twinkle[] = [];
  prizes: Prize[] = [];
  foes: Foe[] = [];
  shots: Shot[] = [];
  events: GameEvent[] = [];
  /** the big beds between the worlds */
  gates: number[] = [];
  /** which world he is in; after the last one it starts again */
  world = 0;
  t = 0;
  highest = 60;
  chain = 0;
  joy = 0;
  /** soft clouds that catch him once */
  clouds = 1;
  /** perfect landings in a row */
  streak = 0;
  caught = 0;
  stomps = 0;
  perfects = 0;
  over = false;
  private points = 0;
  private ids = 1;
  /** the highest step he can count on */
  private top = 20;
  private topX = W / 2;
  private topFar = 0;
  private last = '';
  private building = 0;
  private worldEnd = WORLD_LENGTH[0];
  private sincePrize = 300;
  private sinceSpring = 0;
  private sinceFoe = 0;
  private reload = 0;

  constructor(
    /** height of the screen, in units */
    public h: number,
    private rnd: () => number = Math.random,
  ) {
    this.pad('pad', W / 2, 20, { w: 110 });
    this.grow();
  }

  get score() {
    return Math.floor(this.points);
  }
  get metres() {
    return Math.max(0, Math.floor((this.highest - 60) / METRE));
  }
  get mult() {
    return Math.min(MAX_MULT, 1 + Math.floor(this.chain / CHAIN_STEP));
  }
  /** how far along this world he is: 0..1 */
  get along() {
    const from = this.world ? this.gates[this.world - 1] : 0;
    const to = this.gates[this.world] ?? this.worldEnd;
    return clamp((this.hero.y - from) / Math.max(1, to - from), 0, 1);
  }

  /** where a world begins and ends */
  stretchOf(world: number): [number, number] {
    return [world ? (this.gates[world - 1] ?? this.worldEnd) : 0, this.gates[world] ?? this.worldEnd];
  }

  /* ---------------- building the way up ---------------- */

  private r(a: number, b: number) {
    return a + this.rnd() * (b - a);
  }
  private chance(p: number) {
    return this.rnd() < p;
  }

  private pad(kind: PadKind, x: number, y: number, o: Partial<Pad> = {}): Pad {
    const w = o.w ?? lerp(70, 45, hardness(y));
    const half = w / 2 + 5;
    const far = o.far ?? 0;
    const p: Pad = {
      id: this.ids++,
      kind,
      x: 0,
      y,
      w,
      world: this.building,
      x0: kind === 'slide' ? clamp(x, half + far, W - half - far) : clamp(x, half, W - half),
      y0: y,
      far,
      pace: o.pace ?? 0,
      p: o.p ?? this.r(0, 6.28),
      extra: o.extra ?? null,
      ex: o.ex ?? 0,
      used: false,
      gone: -1,
      dip: 0,
      solid: 1,
      variant: Math.floor(this.rnd() * 3),
    };
    p.x = p.x0;
    this.pads.push(p);
    return p;
  }

  /** the next step he can count on, `gap` higher, with a trail of stars that leads there */
  private step(kind: PadKind, gap: number, o: Partial<Pad> & { x?: number; trail?: number } = {}): Pad {
    // (a step that goes up and down may just be at its lowest, and the next one at its highest)
    const lift = kind === 'lift' ? (o.far ?? 0) : 0;
    const y = this.top + Math.min(gap, MAX_GAP + 20 - lift - this.topFar);
    this.topFar = lift;
    // not right above the last one, and not always a leap across the screen
    const x = o.x ?? this.topX + (this.chance(0.5) ? 1 : -1) * this.r(46, 150);
    const p = this.pad(kind, x < 40 || x > W - 40 ? (o.x ?? this.r(48, W - 48)) : x, y, o);
    if (this.chance(o.trail ?? 0.34)) this.trail(this.topX, this.top, p.x0, y);
    this.top = y;
    this.topX = p.x0;
    this.sinceSpring++;
    return p;
  }

  /** stars along the jump from one step to another: follow them and you land in the middle */
  private trail(x: number, y: number, tx: number, ty: number) {
    const dy = ty - y;
    const air = (HOP + Math.sqrt(Math.max(0, HOP * HOP - 2 * GRAVITY * dy))) / GRAVITY;
    const dx = apart(tx, x);
    for (let i = 0; i < 5; i++) {
      const t = air * (0.3 + i * 0.13);
      this.star(wrap(x + dx * (t / air)), y + HOP * t - (GRAVITY * t * t) / 2 + 26);
    }
  }
  private star(x: number, y: number, big = false) {
    this.twinkles.push({ x: wrap(x), y, big, pull: 0, p: this.r(0, 6.28) });
  }

  private grow() {
    while (this.top < this.cam + this.h + 420) {
      if (this.top > this.worldEnd - 260) this.gate();
      else this.phrase();
    }
  }

  /** the end of a world: a bed as wide as the sky, and a fountain of stars above it */
  private gate() {
    const y = this.top + 130;
    this.pad('gate', W / 2, y, { w: W - 24 });
    this.gates.push(y);
    this.building++;
    for (let i = 0; i < 9; i++) {
      const u = 130 + i * 74;
      if (i % 3 === 2) this.star(W / 2, u + y, true);
      else for (const s of [-1, 1]) this.star(W / 2 + s * (18 + (i % 3) * 16), u + y);
    }
    this.top = y + 700;
    this.topFar = 0;
    this.topX = W / 2;
    this.worldEnd = y + WORLD_LENGTH[this.building % WORLDS] * (1 + 0.12 * Math.floor(this.building / WORLDS));
    // right where the launch ends there is plenty to land on
    for (let i = 0; i < 4; i++) this.step('pad', 72, { trail: 0 });
  }

  /** a handful of steps that belong together */
  private phrase() {
    const d = hardness(this.top);
    const w = this.building;
    const gap = () => lerp(66, 162, d) * this.r(0.82, 1.12);
    const from = this.top;
    const list: [string, number, () => void][] = [
      ['steps', 3 - 1.6 * d, () => this.times(this.r(4, 7), () => this.step('pad', gap()))],
      [
        'zigzag',
        1.6,
        () => {
          let side = this.topX < W / 2 ? 1 : -1;
          this.times(this.r(4, 7), () => {
            this.step('pad', gap(), { x: W / 2 + side * this.r(80, 125), trail: 0.5 });
            side = -side;
          });
        },
      ],
      [
        'slides',
        this.top > 900 ? 1 + 2 * d : 0,
        () =>
          this.times(this.r(3, 6), (i) => {
            const far = this.r(50, 105);
            this.step(i % 3 === 2 && d < 0.6 ? 'pad' : 'slide', gap(), { x: this.r(120, 240), far, pace: this.r(38, 62) + 110 * d, trail: 0 });
          }),
      ],
      ['cookies', w >= 1 ? 1 + d : 0, () => this.times(this.r(4, 7), () => this.step('cookie', gap()))],
      ['bubbles', w >= 1 ? (w % WORLDS === 3 ? 3 : 1) : 0, () => this.times(this.r(3, 6), () => this.step('bubble', gap() * 1.1, { trail: 0.6 }))],
      [
        'lifts',
        w >= 2 ? 1 + d : 0,
        () =>
          this.times(this.r(2, 5), () => {
            const far = this.r(20, 38);
            this.step('lift', gap(), { far, pace: this.r(0.8, 1.4) });
          }),
      ],
      [
        'blinks',
        w >= 3 ? 0.8 + d : 0,
        () =>
          this.times(this.r(3, 5), () => {
            // always two of them, and one of the two is there
            const p = this.r(0, 6.28);
            const x = this.r(60, W / 2 - 30);
            const a = this.step('blink', gap(), { x, p, trail: 0 });
            this.pad('blink', W - x, a.y0, { p: p + Math.PI });
          }),
      ],
      [
        'fork',
        1.2,
        () =>
          this.times(this.r(2, 4), () => {
            // the ordinary way, and a smaller step on the other side with a reward
            const a = this.step('pad', gap(), { trail: 0 });
            const x = wrap(a.x0 + W / 2);
            this.pad(this.chance(0.5) && w >= 1 ? 'bubble' : 'pad', x, a.y0 + this.r(10, 40), { w: 46 });
            for (let i = 0; i < 3; i++) this.star(clamp(x, 40, W - 40) + (i - 1) * 24, a.y0 + 86 + (i === 1 ? 12 : 0), i === 1);
          }),
      ],
      [
        'nest',
        this.top > 1300 && this.sinceFoe > 500 ? 1.2 + 1.4 * d : 0,
        () => {
          this.step('pad', gap() * 0.9);
          const side = this.topX < W / 2 ? 1 : -1;
          this.foe(this.kindOf(w), W / 2 + side * 80, this.top + 96);
          this.step('pad', gap() * 0.9, { x: W / 2 - side * this.r(70, 120), trail: 1 });
          this.step('pad', gap());
        },
      ],
    ];
    let sum = 0;
    for (const e of list) if (e[0] !== this.last) sum += e[1];
    let k = this.rnd() * sum;
    const [name, , make] = list.find((e) => e[0] !== this.last && (k -= e[1]) < 0) ?? list[0];
    this.last = name;
    make();
    this.dress(from, d, w);
  }
  private times(n: number, f: (i: number) => void) {
    for (let i = 0; i < Math.floor(n); i++) f(i);
  }
  private kindOf(w: number): FoeKind {
    const all: FoeKind[][] = [['bat'], ['bat', 'ghost'], ['bat', 'ghost'], ['ufo', 'bat'], ['ghost', 'bat'], ['ufo', 'swirl', 'ghost'], ['bat', 'ghost', 'ufo', 'swirl']];
    const l = all[Math.min(w, WORLDS - 1)];
    return l[Math.floor(this.rnd() * l.length)];
  }
  private foe(kind: FoeKind, x: number, y: number) {
    this.sinceFoe = 0;
    const d = hardness(y);
    const far = kind === 'bat' ? this.r(50, 90) : kind === 'ufo' ? this.r(40, 80) : kind === 'ghost' ? this.r(16, 34) : 0;
    this.foes.push({
      id: this.ids++,
      kind,
      x,
      y,
      x0: clamp(x, 36 + far, W - 36 - far),
      y0: y,
      far,
      pace: kind === 'bat' ? 1.3 + d * 1.5 : kind === 'ufo' ? 0.9 + d : 0.8 + d * 0.5,
      p: this.r(0, 6.28),
      hp: kind === 'ufo' || kind === 'swirl' ? 2 : 1,
      hurt: 0,
    });
  }

  /** springs, presents, nightmares and mist for what has just been built */
  private dress(from: number, d: number, w: number) {
    this.sinceFoe += this.top - from;
    this.sincePrize += this.top - from;
    const fresh = this.pads.filter((p) => p.y0 > from && p.kind !== 'gate');
    const plain = fresh.filter((p) => (p.kind === 'pad' || p.kind === 'slide') && !p.extra);
    if (this.sinceSpring > 9 && plain.length && this.chance(0.75)) {
      const p = plain[Math.floor(this.rnd() * plain.length)];
      p.extra = this.chance(0.24) ? 'tramp' : 'spring';
      p.ex = p.extra === 'tramp' ? 0 : this.r(-0.22, 0.22) * p.w;
      this.sinceSpring = 0;
      // a column of stars shows how high it goes
      if (p.kind === 'pad') {
        const high = p.extra === 'tramp' ? 9 : 6;
        const sway = this.r(-30, 30);
        for (let i = 0; i < high; i++) this.star(p.x0 + p.ex + Math.sin((i / high) * Math.PI * 1.5) * sway, p.y0 + 110 + i * 56, i === high - 1);
      }
    }
    if (this.sincePrize > 1500 && plain.length) {
      this.sincePrize = 0;
      const p = plain[plain.length - 1];
      const bag: [PowerKind, number][] = [
        ['balloon', 2.2],
        ['rocket', 2],
        ['shield', this.top > 1300 ? 1.8 : 0],
        ['magnet', 1.8],
        ['shoes', 1.8],
        ['fish', 1.6],
        ['cloud', this.clouds < 2 ? 0.7 : 0],
      ];
      let k = this.rnd() * bag.reduce((n, b) => n + b[1], 0);
      const kind = bag.find((b) => (k -= b[1]) < 0)?.[0] ?? 'fish';
      if (p.extra) p.extra = null;
      this.prizes.push({ x: p.x0, y: p.y0 + 34, kind, p: this.r(0, 6.28) });
    }
    if (this.top > 2200 && this.sinceFoe > lerp(1700, 520, d) && this.chance(0.6)) {
      const p = fresh[Math.floor(fresh.length / 2)];
      if (p) this.foe(this.kindOf(w), wrap(p.x0 + W / 2), p.y0 + 60);
    }
    // mist looks like a cloud, but nobody can stand on it: never on the way itself
    if (w >= 2) for (const p of fresh) if (p.kind === 'pad' && this.chance(0.1 + 0.16 * d)) this.pad('mist', p.x0 + (p.x0 < W / 2 ? 1 : -1) * this.r(120, 170), p.y0 + this.r(-24, 24), { w: 60 });
  }

  /* ---------------- playing ---------------- */

  private add(points: number) {
    this.points += points * this.mult;
  }
  private link(n: number) {
    const before = this.mult;
    this.chain = clamp(this.chain + n, 0, CHAIN_TOP);
    if (this.mult !== before) this.events.push({ k: 'mult', n: this.mult, up: this.mult > before });
  }
  private cheer(n: number) {
    if (this.hero.flight?.kind !== 'rush') this.joy = Math.min(100, this.joy + n);
  }

  /** he throws a star at the nearest nightmare (or straight up) */
  shoot(): boolean {
    const h = this.hero;
    if (this.over || this.reload > 0 || h.flight?.kind === 'rush') return false;
    this.reload = 0.2;
    const y = h.y + 46;
    let best: Foe | null = null;
    let near = 1e9;
    for (const f of this.foes) {
      if (f.hp <= 0 || f.y < this.cam || f.y > this.cam + this.h + 20) continue;
      const q = Math.hypot(apart(f.x, h.x), f.y - y);
      if (q < near) {
        near = q;
        best = f;
      }
    }
    const dx = best ? apart(best.x, h.x) : 0;
    const dy = best ? best.y - y : 1;
    const l = Math.hypot(dx, dy) || 1;
    this.shots.push({ x: wrap(h.x), y, vx: (dx / l) * 860, vy: (dy / l) * 860, t: 0, foe: best?.id ?? 0 });
    this.events.push({ k: 'shot', x: wrap(h.x), y });
    return true;
  }

  private fly(kind: FlightKind) {
    const h = this.hero;
    h.flight = { kind, left: FLIGHTS[kind].lasts };
    h.dizzy = 0;
    this.events.push({ k: 'fly', kind });
    if (kind === 'balloon') return;
    // stars on the way: a wave, two at a time, with a big one now and then
    const { speed, lasts } = FLIGHTS[kind];
    const from = h.y + 230;
    const n = Math.floor((speed * lasts - 160) / 44);
    const p = this.r(0, 6.28);
    const twist = kind === 'rush' ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const y = from + i * 44;
      const a = p + i * 0.36;
      for (let k = 0; k < twist; k++) this.star(W / 2 + Math.sin(a + k * Math.PI) * 88, y, i % 8 === 7 && !k);
    }
  }

  private touch(p: Pad, x: number) {
    const h = this.hero;
    const off = apart(x, p.x);
    const spring = p.extra === 'spring' && Math.abs(off - p.ex) < 25;
    const how = p.kind === 'gate' ? 'gate' : p.extra === 'tramp' ? 'tramp' : spring ? 'spring' : p.kind === 'bubble' ? 'bubble' : 'hop';
    const fresh = !p.used;
    p.used = true;
    p.dip = 1;
    h.y = p.y;
    h.vy = how === 'gate' ? LAUNCH : how === 'tramp' ? TRAMP : how === 'spring' ? SPRING : HOP * (how === 'bubble' ? 1.1 : 1);
    let perfect = 0;
    if (fresh && p.kind !== 'gate' && p.kind !== 'puffy') {
      if (Math.abs(off) < Math.max(9, p.w * 0.19)) {
        perfect = ++this.streak;
        this.perfects++;
        this.link(1);
        this.add(POINTS.perfect);
        this.cheer(JOY.perfect);
        if (how === 'hop') h.vy *= 1.05;
      } else if (how === 'hop' || how === 'bubble') {
        this.streak = 0;
        this.link(-2);
      }
    }
    if (h.shoes > 0 && (how === 'hop' || how === 'bubble')) {
      h.shoes--;
      h.vy = Math.max(h.vy, HOP * 1.3);
    }
    this.events.push({ k: 'hop', x: wrap(x), y: p.y, pad: p, perfect, how });
    if (p.kind === 'cookie' || p.kind === 'bubble' || p.kind === 'puffy') {
      p.gone = 0;
      this.events.push({ k: 'break', pad: p });
    }
    // the meter is full: off he goes
    if (this.joy >= 100 && p.kind !== 'gate') {
      this.joy = 0;
      this.fly('rush');
    }
  }

  private pop(f: Foe, stomp: boolean) {
    f.hp = 0;
    this.stomps++;
    this.link(2);
    const points = POINTS.foe * this.mult;
    this.points += points;
    this.cheer(JOY.foe);
    for (let i = 0; i < 4; i++) this.twinkles.push({ x: wrap(f.x + this.r(-26, 26)), y: f.y + this.r(-20, 26), big: false, pull: 0.01, p: this.r(0, 6) });
    this.events.push({ k: 'pop', x: f.x, y: f.y, foe: f.kind, stomp, points });
  }

  private bonk(f: Foe) {
    const h = this.hero;
    this.events.push({ k: 'bonk', x: f.x, y: f.y, shield: h.shield });
    h.safe = 1.5;
    if (h.shield) {
      h.shield = false;
      h.vy = Math.max(h.vy, HOP * 0.8);
      return;
    }
    h.vy = Math.min(h.vy, -120);
    h.dizzy = 0.6;
    this.streak = 0;
    this.link(-6);
  }

  /** `to`: where the finger wants him (in the same endless count as hero.x) */
  advance(dt: number, to: number) {
    this.t += dt;
    const h = this.hero;
    this.reload = Math.max(0, this.reload - dt);
    h.safe = Math.max(0, h.safe - dt);
    h.dizzy = Math.max(0, h.dizzy - dt);
    h.magnet = Math.max(0, h.magnet - dt);
    if (this.over) {
      h.vy -= GRAVITY * dt * 0.6;
      h.vy = Math.max(h.vy, -760);
      h.y += h.vy * dt;
      this.move(dt);
      return;
    }

    // sideways: quickly to the finger, but never faster than the eye can follow
    const want = clamp((to - h.x) * 17, -880, 880) * (h.dizzy > 0 ? 0.3 : 1);
    h.vx += (want - h.vx) * (1 - Math.exp(-dt * 26));
    h.x += h.vx * dt;

    const before = h.y;
    const fl = h.flight;
    if (fl) {
      const speed = FLIGHTS[fl.kind].speed;
      h.vy += (speed - h.vy) * (1 - Math.exp(-dt * 7));
      fl.left -= dt;
      // never out of the sky where there is nothing to land on
      if (fl.left <= 0 && !this.pads.some((p) => p.y0 > h.y + 10 && p.y0 < h.y + 165 && p.gone < 0 && p.kind !== 'mist')) fl.left = 0.05;
      if (fl.left <= 0) {
        h.flight = null;
        h.vy = Math.min(h.vy, 620);
        h.safe = Math.max(h.safe, 0.8);
        // a soft cloud under his paws: nobody falls out of a flight
        this.pad('puffy', wrap(h.x), h.y - 26, { w: 118 });
        this.events.push({ k: 'land', kind: fl.kind });
      }
    } else h.vy = Math.max(-1050, h.vy - GRAVITY * dt);
    h.y += h.vy * dt;
    if (h.y > this.highest) {
      this.add((h.y - this.highest) / METRE);
      this.highest = h.y;
    }

    this.move(dt);
    const x = wrap(h.x);

    // paws on something?
    if (h.vy < 0) {
      let on: Pad | null = null;
      for (const p of this.pads) {
        if (p.gone >= 0 || p.solid < 0.5) continue;
        const y = p.y;
        if (before < y - 3 || h.y > y || Math.abs(apart(x, p.x)) > p.w / 2 + 11) continue;
        if (p.kind === 'mist') {
          p.gone = 0;
          this.events.push({ k: 'break', pad: p });
          continue;
        }
        if (!on || y > on.y) on = p;
      }
      if (on) this.touch(on, x);
    }

    this.meet(dt, x);
    this.fetch(dt, x);

    // a new world
    if (this.gates[this.world] !== undefined && h.y > this.gates[this.world] + 60) {
      this.world++;
      this.points += POINTS.world * Math.min(6, this.world);
      this.events.push({ k: 'world', n: this.world });
    }

    // the camera only goes up
    const eye = h.y - this.h * (h.flight ? 0.34 : 0.44);
    if (eye > this.cam) this.cam += (eye - this.cam) * (1 - Math.exp(-dt * (h.flight ? 6 : 9)));
    if (h.y < this.cam - 46) {
      if (this.clouds > 0) {
        this.clouds--;
        h.y = this.cam - 20;
        h.vy = 1330;
        h.safe = 1.6;
        h.dizzy = 0;
        this.streak = 0;
        this.events.push({ k: 'saved', x });
      } else {
        this.over = true;
        this.events.push({ k: 'fall' });
      }
    }
    this.tidy();
    this.grow();
  }

  /** everything that walks, blinks and falls by itself */
  private move(dt: number) {
    for (const p of this.pads) {
      p.dip = Math.max(0, p.dip - dt * 3.6);
      if (p.gone >= 0) {
        p.gone += dt;
        continue;
      }
      if (p.kind === 'slide') {
        p.p += dt * (p.pace / Math.max(1, p.far));
        p.x = p.x0 + Math.sin(p.p) * p.far;
      } else if (p.kind === 'lift') {
        p.p += dt * p.pace;
        p.y = p.y0 + Math.sin(p.p) * p.far;
      } else if (p.kind === 'blink') {
        p.p += dt * 1.35;
        p.solid = clamp(Math.sin(p.p) * 3 + 1.7, 0, 1);
      }
    }
    for (const f of this.foes) {
      f.p += dt * f.pace;
      f.hurt = Math.max(0, f.hurt - dt * 5);
      if (f.kind === 'bat') {
        f.x = f.x0 + Math.sin(f.p) * f.far;
        f.y = f.y0 + Math.sin(f.p * 2.3) * 9;
      } else if (f.kind === 'ufo') {
        f.x = f.x0 + Math.sin(f.p) * f.far;
        f.y = f.y0 + Math.cos(f.p * 1.7) * 7;
      } else if (f.kind === 'ghost') {
        f.x = f.x0 + Math.sin(f.p * 0.9) * f.far;
        f.y = f.y0 + Math.sin(f.p * 1.6) * 22;
      }
    }
  }

  private meet(dt: number, x: number) {
    const h = this.hero;
    const mid = h.y + 24;
    for (const f of this.foes) {
      if (f.hp <= 0 || f.y > this.cam + this.h + 60) continue;
      const dx = apart(x, f.x);
      const dy = mid - f.y;
      const d = Math.hypot(dx, dy);
      if (f.kind === 'swirl') {
        if (d < 135 && !h.flight && h.safe <= 0) {
          const pull = (1 - d / 135) * 150 * dt;
          h.x -= (dx / (d || 1)) * pull;
        }
        if (d < 22 && !h.flight && h.safe <= 0) {
          f.hp = 0;
          this.bonk(f);
        }
        continue;
      }
      if (Math.abs(dx) > 31 || Math.abs(dy) > 38) continue;
      if (h.flight) {
        if (h.flight.kind !== 'balloon') this.pop(f, false);
      } else if (h.vy < 0 && h.y > f.y - 6) {
        // right on the head
        h.vy = HOP * 1.14;
        this.pop(f, true);
      } else if (h.safe <= 0) this.bonk(f);
    }
    for (const s of this.shots) {
      s.t += dt;
      // the star follows its nightmare
      const f = s.foe ? this.foes.find((q) => q.id === s.foe && q.hp > 0) : undefined;
      if (f) {
        const dx = apart(f.x, s.x);
        const dy = f.y - s.y;
        const l = Math.hypot(dx, dy) || 1;
        const k = 1 - Math.exp(-dt * 12);
        s.vx += ((dx / l) * 860 - s.vx) * k;
        s.vy += ((dy / l) * 860 - s.vy) * k;
      }
      s.x = wrap(s.x + s.vx * dt);
      s.y += s.vy * dt;
      for (const q of this.foes) {
        if (q.hp <= 0 || Math.hypot(apart(q.x, s.x), q.y - s.y) > 32) continue;
        s.t = 9;
        q.hp--;
        q.hurt = 1;
        if (q.hp <= 0) this.pop(q, false);
        else this.events.push({ k: 'hit', x: q.x, y: q.y, foe: q.kind });
        break;
      }
    }
  }

  private fetch(dt: number, x: number) {
    const h = this.hero;
    const mid = h.y + 26;
    const arm = h.magnet > 0 || h.flight?.kind === 'rush' ? 150 : h.flight ? 74 : 0;
    for (const s of this.twinkles) {
      const dx = apart(x, s.x);
      const dy = mid - s.y;
      const d = Math.hypot(dx, dy);
      if (!s.pull && d < arm) s.pull = 0.01;
      if (s.pull) {
        s.pull += dt;
        const k = Math.min(1, dt * (3 + s.pull * 26));
        s.x = wrap(s.x + dx * k);
        s.y += dy * k;
      }
      if (d > (s.big ? 40 : 34)) continue;
      s.p = -99;
      this.caught++;
      this.add(s.big ? POINTS.big : POINTS.twinkle);
      this.cheer(s.big ? JOY.big : JOY.twinkle);
      this.events.push({ k: 'twinkle', x: s.x, y: s.y, big: s.big, n: this.caught });
    }
    for (const q of this.prizes) {
      if (Math.abs(apart(x, q.x)) > 36 || Math.abs(mid - q.y) > 40) continue;
      // one flight at a time: a second one waits until this one is over
      if (h.flight && (q.kind === 'rocket' || q.kind === 'balloon')) continue;
      q.p = -99;
      this.events.push({ k: 'power', x: q.x, y: q.y, kind: q.kind });
      if (q.kind === 'balloon' || q.kind === 'rocket') this.fly(q.kind);
      else if (q.kind === 'shield') h.shield = true;
      else if (q.kind === 'magnet') h.magnet = MAGNET;
      else if (q.kind === 'shoes') h.shoes = SHOES;
      else if (q.kind === 'cloud') this.clouds = Math.min(2, this.clouds + 1);
      else {
        this.add(POINTS.fish);
        this.cheer(20);
      }
    }
  }

  private tidy() {
    const low = this.cam - 90;
    if (this.pads.length && (this.pads[0].y0 < low - 60 || this.pads.length > 60)) this.pads = this.pads.filter((p) => p.y0 > low - p.far && !(p.gone > 1.2));
    this.twinkles = this.twinkles.filter((s) => s.p > -90 && s.y > low);
    this.prizes = this.prizes.filter((q) => q.p > -90 && q.y > low);
    this.foes = this.foes.filter((f) => f.hp > 0 && f.y > low);
    this.shots = this.shots.filter((s) => s.t < 1.1);
  }
}
