/**
 * Sparks, comets, lightning and falling things in front of the cards of a
 * chest. One canvas over the screen; it only draws while something moves.
 */
import { power } from '../core/power';

export type Bit = 'glow' | 'spark' | 'star' | 'coin' | 'heart' | 'bubble' | 'flake' | 'petal' | 'paw' | 'paper' | 'sweet' | 'note' | 'crumb';

interface P {
  kind: Bit;
  color: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  drag: number;
  t: number;
  life: number;
  size: number;
  r: number;
  vr: number;
  /** swings from side to side while it falls */
  sway: number;
}
interface Ring {
  x: number;
  y: number;
  t: number;
  life: number;
  size: number;
  width: number;
  color: string;
}
interface Bolt {
  pts: [number, number][];
  t: number;
  life: number;
  width: number;
  color: string;
}
interface Orb {
  from: [number, number];
  to: [number, number];
  t: number;
  life: number;
  size: number;
  colors: string[];
  turns: number;
  wide: number;
  end: () => void;
}
export interface BurstOpts {
  n: number;
  kinds: Bit[];
  colors: string[];
  speed?: number;
  size?: number;
  life?: number;
  g?: number;
  drag?: number;
  /** 0 = in every direction, 1 = straight up */
  up?: number;
  /** starts on a ring this far from the middle */
  from?: number;
}

const TAU = Math.PI * 2;
const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const LIGHT: Bit[] = ['glow', 'spark', 'star'];

/** the same colour, but you can see right through it (fading to black would leave grey edges) */
const clear = (hex: string) => (hex.length === 7 ? `${hex}00` : 'rgba(255,255,255,0)');

/* every little thing is drawn once and then only copied */
const cache = new Map<string, HTMLCanvasElement>();
function sprite(kind: Bit, color: string): HTMLCanvasElement {
  const key = kind + color;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  g.translate(32, 32);
  g.fillStyle = g.strokeStyle = color;
  g.lineCap = g.lineJoin = 'round';
  const oval = (x: number, y: number, rx: number, ry = rx, rot = 0) => {
    g.beginPath();
    g.ellipse(x, y, rx, ry, rot, 0, TAU);
    g.fill();
  };
  const shine = (x: number, y: number, r: number, a = 0.75) => {
    g.fillStyle = `rgba(255,255,255,${a})`;
    oval(x, y, r, r * 0.65, -0.6);
  };
  switch (kind) {
    case 'glow':
    case 'spark': {
      const grd = g.createRadialGradient(0, 0, 0, 0, 0, 31);
      grd.addColorStop(0, '#fff');
      grd.addColorStop(0.2, color);
      grd.addColorStop(1, clear(color));
      g.fillStyle = grd;
      g.globalAlpha = kind === 'glow' ? 0.8 : 1;
      oval(0, 0, 31);
      break;
    }
    case 'star': {
      const grd = g.createRadialGradient(0, 0, 0, 0, 0, 31);
      grd.addColorStop(0, '#fff');
      grd.addColorStop(0.35, color);
      grd.addColorStop(1, clear(color));
      g.fillStyle = grd;
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        const r = i % 2 ? 5 : 31;
        g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      g.fill();
      break;
    }
    case 'coin':
      g.fillStyle = '#c67c12';
      oval(0, 0, 27);
      g.fillStyle = '#ffc93c';
      oval(0, -1.5, 24.5);
      g.strokeStyle = '#fff0b8';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(0, -1.5, 18, 0, TAU);
      g.stroke();
      g.fillStyle = '#e59a1c';
      oval(0, 4, 7.5, 6);
      for (const [x, y] of [[-9, -4], [-3.4, -9], [3.4, -9], [9, -4]]) oval(x, y, 3, 4);
      shine(-10, -13, 5, 0.85);
      break;
    case 'heart':
      g.beginPath();
      g.moveTo(0, 24);
      g.bezierCurveTo(-34, 0, -22, -28, 0, -11);
      g.bezierCurveTo(22, -28, 34, 0, 0, 24);
      g.fill();
      shine(-11, -9, 5);
      break;
    case 'bubble': {
      const grd = g.createRadialGradient(-6, -8, 4, 0, 0, 27);
      grd.addColorStop(0, 'rgba(255,255,255,0.05)');
      grd.addColorStop(0.8, 'rgba(255,255,255,0.16)');
      grd.addColorStop(1, color);
      g.fillStyle = grd;
      oval(0, 0, 27);
      g.strokeStyle = 'rgba(255,255,255,0.75)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(0, 0, 26, 0, TAU);
      g.stroke();
      shine(-10, -12, 6.5, 0.95);
      break;
    }
    case 'flake':
      g.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        g.save();
        g.rotate((i / 6) * TAU);
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, -27);
        g.moveTo(0, -16);
        g.lineTo(-7, -23);
        g.moveTo(0, -16);
        g.lineTo(7, -23);
        g.stroke();
        g.restore();
      }
      break;
    case 'petal':
      g.beginPath();
      g.moveTo(0, 27);
      g.bezierCurveTo(-26, 8, -18, -22, -4, -24);
      g.lineTo(0, -17);
      g.lineTo(4, -24);
      g.bezierCurveTo(18, -22, 26, 8, 0, 27);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.55)';
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(0, 20);
      g.lineTo(0, -8);
      g.stroke();
      break;
    case 'paw':
      oval(0, 10, 15, 12.5);
      for (const [x, y] of [[-18, -5], [-7, -16], [7, -16], [18, -5]]) oval(x, y, 6, 8.4);
      break;
    case 'paper':
      g.beginPath();
      g.roundRect(-14, -24, 28, 48, 5);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.3)';
      g.fillRect(-14, -24, 10, 48);
      break;
    case 'sweet':
      g.beginPath();
      g.moveTo(-14, 0);
      g.lineTo(-30, -12);
      g.lineTo(-27, 0);
      g.lineTo(-30, 12);
      g.closePath();
      g.moveTo(14, 0);
      g.lineTo(30, -12);
      g.lineTo(27, 0);
      g.lineTo(30, 12);
      g.closePath();
      g.fill();
      oval(0, 0, 17);
      g.strokeStyle = 'rgba(255,255,255,0.85)';
      g.lineWidth = 4.5;
      g.beginPath();
      g.arc(-15, 0, 15, -0.9, 0.9);
      g.moveTo(9, -13);
      g.arc(-4, 0, 18, -0.75, 0.75);
      g.stroke();
      break;
    case 'note':
      oval(-9, 17, 11, 8, -0.4);
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(0.5, 15);
      g.lineTo(0.5, -23);
      g.quadraticCurveTo(6, -10, 18, -9);
      g.stroke();
      break;
    case 'crumb':
      g.beginPath();
      g.moveTo(-14, 6);
      g.lineTo(-5, -14);
      g.lineTo(13, -8);
      g.lineTo(10, 12);
      g.closePath();
      g.fill();
      break;
  }
  cache.set(key, c);
  return c;
}

export class FxLayer {
  private g: CanvasRenderingContext2D;
  private k = 1;
  private w = 0;
  private h = 0;
  private bits: P[] = [];
  private rings: Ring[] = [];
  private bolts: Bolt[] = [];
  private orbs: Orb[] = [];
  private rains: { o: { kinds: Bit[]; colors: string[]; rate: number; rise: boolean; size: number }; left: number; owed: number }[] = [];
  private raf = 0;
  private last = 0;
  private few = power.eco ? 0.5 : 1;

  constructor(private canvas: HTMLCanvasElement) {
    this.g = canvas.getContext('2d')!;
    this.fit();
  }
  fit = () => {
    const r = this.canvas.getBoundingClientRect();
    this.w = r.width;
    this.h = r.height;
    this.k = power.eco ? 1 : Math.min(window.devicePixelRatio || 1, 1.6);
    this.canvas.width = Math.max(1, Math.round(r.width * this.k));
    this.canvas.height = Math.max(1, Math.round(r.height * this.k));
  };
  private go() {
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.draw);
  }

  /** x and y in dots from the top left */
  burst(x: number, y: number, o: BurstOpts) {
    const { speed = 420, size = 16, life = 1, g = 500, drag = 1.6, up = 0, from = 0 } = o;
    for (let i = 0; i < Math.ceil(o.n * this.few); i++) {
      const a = up ? -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * (1.15 - up) : rnd(TAU);
      const v = speed * (0.3 + 0.7 * Math.sqrt(Math.random()));
      this.bits.push({ kind: o.kinds[i % o.kinds.length], color: o.colors[i % o.colors.length], x: x + Math.cos(a) * from, y: y + Math.sin(a) * from, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g, drag, t: 0, life: life * rnd(1.2, 0.55), size: size * rnd(1.35, 0.55), r: rnd(TAU), vr: rnd(9, -9), sway: 0 });
    }
    this.go();
  }
  ring(x: number, y: number, color: string, size = 200, life = 0.6, width = 16) {
    this.rings.push({ x, y, color, size, life, width, t: 0 });
    this.go();
  }
  /** lightning from here to there */
  bolt(x0: number, y0: number, x1: number, y1: number, color: string, width = 5) {
    const make = (ax: number, ay: number, bx: number, by: number, n: number, wild: number) => {
      const pts: [number, number][] = [];
      const len = Math.hypot(bx - ax, by - ay);
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const off = i && i < n ? (Math.random() - 0.5) * len * wild : 0;
        pts.push([ax + (bx - ax) * u - ((by - ay) / len) * off, ay + (by - ay) * u + ((bx - ax) / len) * off]);
      }
      return pts;
    };
    const main = make(x0, y0, x1, y1, 9, 0.2);
    this.bolts.push({ pts: main, t: 0, life: 0.24, width, color });
    for (const i of [3, 5]) {
      const [x, y] = main[i];
      this.bolts.push({ pts: make(x, y, x + rnd(80, -80), y + rnd(90, 20), 5, 0.3), t: 0, life: 0.18, width: width * 0.5, color });
    }
    this.go();
  }
  /** a comet that spirals its way from the chest to the middle */
  orb(from: [number, number], to: [number, number], o: { ms: number; colors: string[]; size?: number; turns?: number; wide?: number }): Promise<void> {
    return new Promise((end) => {
      this.orbs.push({ from, to, t: 0, life: o.ms / 1000, size: o.size ?? 46, colors: o.colors, turns: o.turns ?? 1.5, wide: o.wide ?? 74, end });
      this.go();
    });
  }
  /** things that keep falling (or rising, like bubbles) over the whole screen */
  rain(kinds: Bit[], colors: string[], seconds: number, o: { rate?: number; rise?: boolean; size?: number } = {}) {
    this.rains.push({ o: { kinds, colors, rate: (o.rate ?? 16) * this.few, rise: !!o.rise, size: o.size ?? 20 }, left: seconds, owed: 0 });
    this.go();
  }
  /** no more rain and no more comets; what is in the air may finish */
  calm() {
    this.rains = [];
    const { orbs } = this;
    this.orbs = [];
    orbs.forEach((o) => o.end());
  }
  dispose() {
    this.calm();
    cancelAnimationFrame(this.raf);
  }

  private put(p: P) {
    const { g, k } = this;
    const u = p.t / p.life;
    const a = Math.min(1, (1 - u) * 2.6, p.t * 14);
    if (a <= 0) return;
    const light = p.kind === 'glow' || p.kind === 'star' || p.kind === 'spark';
    const s = p.size * (light ? 1 - u * 0.75 : 1);
    g.globalAlpha = a;
    if (p.kind === 'spark') {
      // stretched out along the way it goes
      const v = Math.hypot(p.vx, p.vy);
      const c = p.vx / (v || 1);
      const d = p.vy / (v || 1);
      g.setTransform(k * c, k * d, -k * d, k * c, p.x * k, p.y * k);
      const long = s * (0.8 + v / 190);
      g.drawImage(sprite(p.kind, p.color), -long / 2, -s * 0.22, long, s * 0.44);
      return;
    }
    // flat things tumble: they get narrow and wide again
    const flip = p.kind === 'paper' || p.kind === 'coin' || p.kind === 'petal' ? Math.cos(p.t * (4 + Math.abs(p.vr)) + p.r) : 1;
    const c = Math.cos(p.r) * k;
    const d = Math.sin(p.r) * k;
    g.setTransform(c * flip, d * flip, -d, c, p.x * k, p.y * k);
    g.drawImage(sprite(p.kind, p.color), -s / 2, -s / 2, s, s);
  }

  private draw = (now: number) => {
    const dt = Math.max(0, Math.min(0.04, (now - this.last) / 1000));
    this.last = now;
    const { g, k, w, h } = this;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);

    for (const r of this.rains) {
      r.left -= dt;
      r.owed += r.o.rate * dt;
      while (r.owed > 1) {
        r.owed--;
        const { kinds, colors, rise, size } = r.o;
        const kind = kinds[Math.floor(Math.random() * kinds.length)];
        const slow = kind === 'coin' ? 2.4 : 1;
        this.bits.push({ kind, color: colors[Math.floor(Math.random() * colors.length)], x: rnd(w * 1.05, -w * 0.05), y: rise ? h + 30 : -30, vx: 0, vy: (rise ? -1 : 1) * rnd(190, 90) * slow, g: kind === 'coin' ? 500 : 0, drag: 0, t: 0.1, life: rise ? 4.5 : 6, size: size * rnd(1.4, 0.55), r: rnd(TAU), vr: kind === 'bubble' ? 0 : rnd(2.4, -2.4), sway: kind === 'coin' ? 0 : rnd(46, 14) });
      }
    }
    this.rains = this.rains.filter((r) => r.left > 0);

    for (const o of this.orbs) {
      o.t += dt;
      const u = Math.min(1, o.t / o.life);
      const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      const a = e * o.turns * TAU + Math.PI / 2;
      const wide = Math.sin(u * Math.PI) * o.wide;
      const x = o.from[0] + (o.to[0] - o.from[0]) * e + Math.cos(a) * wide;
      const y = o.from[1] + (o.to[1] - o.from[1]) * e + (Math.sin(a) - 1) * wide * 0.42;
      for (let i = 0; i < (power.eco ? 2 : 4); i++)
        this.bits.push({ kind: i % 3 ? 'glow' : 'star', color: o.colors[Math.floor(Math.random() * o.colors.length)], x: x + rnd(9, -9), y: y + rnd(9, -9), vx: rnd(46, -46), vy: rnd(60, -20), g: 60, drag: 1, t: 0.05, life: rnd(0.8, 0.35), size: o.size * rnd(0.75, 0.25), r: rnd(TAU), vr: rnd(5, -5), sway: 0 });
      // the head: a big glow, a white heart and a flare that turns
      const beat = 1 + Math.sin(o.t * 26) * 0.12;
      for (const [kind, size, r] of [['glow', 2.7 * beat, 0], ['star', 2.1 * beat, o.t * 3], ['glow', 1.15, 0]] as const) this.orbHead.push({ kind, color: o.colors[0], x, y, vx: 0, vy: 0, g: 0, drag: 0, t: 0.1, life: 1, size: o.size * size, r, vr: 0, sway: 0 });
    }
    const done = this.orbs.filter((o) => o.t >= o.life);
    this.orbs = this.orbs.filter((o) => o.t < o.life);
    done.forEach((o) => o.end());

    for (const p of this.bits) {
      p.t += dt;
      const f = Math.exp(-p.drag * dt);
      p.vx *= f;
      p.vy = p.vy * f + p.g * dt;
      p.x += p.vx * dt + (p.sway ? Math.cos(p.t * 2 + p.size) * p.sway * dt : 0);
      p.y += p.vy * dt;
      p.r += p.vr * dt;
    }
    this.bits = this.bits.filter((p) => p.t < p.life && p.y < h + 60 && p.y > -80);
    if (this.bits.length > 420) this.bits.splice(0, this.bits.length - 420);

    for (const p of this.bits) if (!LIGHT.includes(p.kind)) this.put(p);
    g.globalCompositeOperation = 'lighter';
    for (const p of this.bits) if (LIGHT.includes(p.kind)) this.put(p);
    for (const p of this.orbHead) this.put(p);
    this.orbHead = [];

    g.setTransform(k, 0, 0, k, 0, 0);
    for (const r of this.rings) {
      r.t += dt;
      const u = Math.min(1, r.t / r.life);
      const e = 1 - Math.pow(1 - u, 3);
      g.globalAlpha = (1 - u) * 0.9;
      g.strokeStyle = r.color;
      g.lineWidth = Math.max(0.5, r.width * (1 - e));
      g.beginPath();
      g.arc(r.x, r.y, r.size * e, 0, TAU);
      g.stroke();
      g.strokeStyle = '#fff';
      g.lineWidth = Math.max(0.3, r.width * 0.3 * (1 - e));
      g.stroke();
    }
    this.rings = this.rings.filter((r) => r.t < r.life);
    g.lineCap = g.lineJoin = 'round';
    for (const b of this.bolts) {
      b.t += dt;
      const a = 1 - b.t / b.life;
      if (a <= 0) continue;
      g.beginPath();
      b.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      for (const [wide, alpha, color] of [[4.2, 0.18, b.color], [2, 0.4, b.color], [0.8, 1, '#ffffff']] as const) {
        g.globalAlpha = a * alpha;
        g.strokeStyle = color;
        g.lineWidth = b.width * wide;
        g.stroke();
      }
    }
    this.bolts = this.bolts.filter((b) => b.t < b.life);

    if (this.bits.length || this.rings.length || this.bolts.length || this.orbs.length || this.rains.length) this.raf = requestAnimationFrame(this.draw);
    else {
      this.raf = 0;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  };
  private orbHead: P[] = [];
}
