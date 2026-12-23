/**
 * The fireworks. Two sheets on top of each other: the winter night (painted
 * once) and the fire, which is never wiped clean but fades: that is where the
 * long tails come from. Every spark is a little glowing picture.
 */
import { partyNow } from '../config/newyear';
import { haptic, sfx } from '../core/feedback';
import { power } from '../core/power';
import { mulberry32 } from '../core/util';

const TAU = Math.PI * 2;

export type RocketKind = 'peony' | 'willow' | 'heart' | 'cat' | 'crackle' | 'planet';
interface Look {
  name: string;
  /** the paper of the rocket, and its cap */
  body: [string, string];
  cap: string;
  glow: string;
}
export const ROCKETS: Record<RocketKind, Look> = {
  peony: { name: 'Peony', body: ['#ff6fa8', '#ffd0e4'], cap: '#ffd05e', glow: '#ff8fc4' },
  willow: { name: 'Golden Willow', body: ['#f2b13c', '#fff0c2'], cap: '#c4506e', glow: '#ffcf6b' },
  heart: { name: 'Sweetheart', body: ['#ff4f7f', '#ffffff'], cap: '#ff9fc0', glow: '#ff5f8f' },
  cat: { name: 'Duddley', body: ['#4a3a86', '#b79bff'], cap: '#2c2150', glow: '#c9a8ff' },
  crackle: { name: 'Popcorn', body: ['#4fc4a0', '#d8fff0'], cap: '#ff9f6b', glow: '#a8f0c8' },
  planet: { name: 'Little Planet', body: ['#4f9df2', '#cfe8ff'], cap: '#b79bff', glow: '#8fd4ff' },
};
/** as they stand in the snow */
export const ROW: RocketKind[] = ['peony', 'cat', 'willow', 'heart', 'planet', 'crackle'];
const PAIRS = [
  ['#ff8fc4', '#ffd86b'],
  ['#8fd4ff', '#ffffff'],
  ['#c9a8ff', '#ff8fc4'],
  ['#a8f0c8', '#8fd4ff'],
  ['#ffb27a', '#ffe7a0'],
  ['#ff7f9f', '#c9a8ff'],
];

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  max: number;
  size: number;
  tex: HTMLCanvasElement;
  drag: number;
  g: number;
  /** flickers before it goes out */
  flick: boolean;
  /** falls apart in small white ones */
  pops: boolean;
}
interface Flight {
  kind: RocketKind;
  small: boolean;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  t: number;
  dur: number;
  bend: number;
}
interface Stand {
  kind: RocketKind;
  x: number;
  y: number;
  tilt: number;
  /** -1: ready · 0…1: the fuse burns · 2: gone, a new one comes */
  fuse: number;
  back: number;
  hop: number;
}

const dots = new Map<string, HTMLCanvasElement>();
/** a spark: white hot in the middle, its own colour around it */
function dot(color: string): HTMLCanvasElement {
  let c = dots.get(color);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = 48;
  const g = c.getContext('2d')!;
  const k = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  k.addColorStop(0, '#ffffff');
  k.addColorStop(0.1, '#ffffff');
  k.addColorStop(0.26, color);
  k.addColorStop(0.38, `${color}b0`);
  k.addColorStop(0.6, `${color}30`);
  k.addColorStop(1, `${color}00`);
  g.fillStyle = k;
  g.fillRect(0, 0, 48, 48);
  dots.set(color, c);
  return c;
}

/* the outlines that stay in the sky for a moment; every point is where a spark comes to rest */
type Dots = [number, number, string][];
const line = (out: Dots, pts: [number, number][], n: number, color: string) => {
  const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const all = len.reduce((a, b) => a + b, 0);
  for (let i = 0; i < n; i++) {
    let d = (i / Math.max(1, n - 1)) * all;
    let k = 0;
    while (k < len.length - 1 && d > len[k]) d -= len[k++];
    const u = len[k] ? d / len[k] : 0;
    out.push([pts[k][0] + (pts[k + 1][0] - pts[k][0]) * u, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * u, color]);
  }
};
const heartDots = (): Dots => {
  const out: Dots = [];
  for (const [n, s, c] of [
    [46, 1, '#ff5f8f'],
    [28, 0.62, '#ffb0cc'],
  ] as const)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      out.push([(16 * Math.sin(a) ** 3 * s) / 16, (-(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * s) / 16, c]);
    }
  return out;
};
const catDots = (): Dots => {
  const out: Dots = [];
  const fur = '#c9a8ff';
  const face: [number, number][] = [];
  // from ear to ear around the chin
  for (let i = 0; i <= 26; i++) {
    const a = -0.62 + (i / 26) * (Math.PI + 1.24);
    face.push([Math.cos(a) * 0.95, 0.12 + Math.sin(a) * 0.78]);
  }
  line(out, face, 46, fur);
  for (const s of [-1, 1]) {
    line(out, [[s * 0.77, -0.36], [s * 0.78, -1.02], [s * 0.3, -0.6]], 15, fur);
    line(out, [[s * 0.66, -0.52], [s * 0.68, -0.8], [s * 0.46, -0.62]], 6, '#ff8fc4');
    for (let i = 0; i < 10; i++) out.push([s * 0.4 + Math.cos((i / 10) * TAU) * 0.17, 0.02 + Math.sin((i / 10) * TAU) * 0.19, '#ffd86b']);
    line(out, [[s * 0.62, 0.36], [s * 1.28, 0.24]], 6, '#ffffff');
    line(out, [[s * 0.62, 0.46], [s * 1.26, 0.52]], 6, '#ffffff');
    line(out, [[0, 0.46], [s * 0.12, 0.56], [s * 0.26, 0.48]], 5, '#ffffff');
  }
  line(out, [[-0.3, -0.6], [0, -0.66], [0.3, -0.6]], 9, fur);
  out.push([0, 0.34, '#ff8fc4'], [-0.05, 0.31, '#ff8fc4'], [0.05, 0.31, '#ff8fc4']);
  return out;
};
const words = new Map<string, Dots>();
/** letters and numbers as sparks; `half` of the width is 1 */
function wordDots(text: string, colors: string[]): Dots {
  const hit = words.get(text);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 300;
  c.height = 110;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  let size = 96;
  const font = () => `800 ${size}px "Baloo 2", Fredoka, system-ui, sans-serif`;
  g.font = font();
  while (g.measureText(text).width > 290 && size > 20) {
    size -= 4;
    g.font = font();
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 150, 58);
  const px = g.getImageData(0, 0, 300, 110).data;
  const out: Dots = [];
  const r = mulberry32(text.length + 4);
  for (let y = 2; y < 110; y += 4.6)
    for (let x = 2; x < 300; x += 4.6) if (px[(Math.round(y) * 300 + Math.round(x)) * 4 + 3] > 120) out.push([(x - 150 + r() * 2) / 150, (y - 55 + r() * 2) / 150, colors[Math.floor((x / 300) * colors.length)]]);
  words.set(text, out);
  return out;
}

export interface ShowHooks {
  /** a rocket burst; `n` have been lit so far */
  boom(x: number, y: number, color: string, big: boolean): void;
  lit(n: number): void;
  /** a finger on a rocket while it is too early */
  wait(): void;
  finale(on: boolean): void;
}

export class FireShow {
  private g: CanvasRenderingContext2D;
  private b: CanvasRenderingContext2D;
  private sparks: Spark[] = [];
  private flights: Flight[] = [];
  readonly stands: Stand[] = [];
  private jobs: { at: number; run: () => void }[] = [];
  private sprites = new Map<RocketKind, HTMLCanvasElement>();
  private night: HTMLCanvasElement | null = null;
  private w = 1;
  private h = 1;
  private dpr = 1;
  private t = 0;
  private raf = 0;
  private last = 0;
  private count = 0;
  private lastTap = 0;
  private held: { x: number; y: number } | null = null;
  private minute = -1;
  private most = power.eco ? 620 : 1300;
  /** the grand finale is on */
  busy = false;
  paused = false;

  constructor(
    private fire: HTMLCanvasElement,
    private back: HTMLCanvasElement,
    readonly open: boolean,
    private hooks: ShowHooks,
  ) {
    this.g = fire.getContext('2d')!;
    this.b = back.getContext('2d')!;
    ROW.forEach((kind, i) => this.stands.push({ kind, x: 0, y: 0, tilt: (i < 3 ? -1 : 1) * (0.05 + (i % 3) * 0.02), fuse: -1, back: 0, hop: 0 }));
    this.raf = requestAnimationFrame(this.loop);
  }
  dispose() {
    cancelAnimationFrame(this.raf);
  }

  /** where the ground begins */
  private get ground() {
    return this.h - Math.min(96, this.h * 0.12);
  }

  resize(w: number, h: number) {
    if (w < 40 || h < 40 || (w === this.w && h === this.h)) return;
    this.w = w;
    this.h = h;
    this.dpr = Math.min(window.devicePixelRatio || 1, power.eco ? 1.25 : 1.75);
    for (const c of [this.fire, this.back]) {
      c.width = Math.round(w * this.dpr);
      c.height = Math.round(h * this.dpr);
    }
    this.g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const step = Math.min(48, (w - 128) / 6);
    const y = this.ground + 26;
    this.stands.forEach((s, i) => {
      s.x = i < 3 ? 14 + step * (i + 0.42) : w - 14 - step * (5 - i + 0.42);
      s.y = y + (i % 2 ? 12 : -2);
    });
    this.night = null;
    this.minute = -1;
  }

  /* ---------------- the winter night ---------------- */

  private paintNight() {
    const { w, h, dpr } = this;
    const c = document.createElement('canvas');
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    const g = c.getContext('2d')!;
    g.scale(dpr, dpr);
    const r = mulberry32(44);
    const sky = g.createLinearGradient(0, 0, 0, h);
    [
      [0, '#0b0930'],
      [0.35, '#1c1557'],
      [0.62, '#3f2b86'],
      [0.8, '#8a5cb4'],
    ].forEach(([k, col]) => sky.addColorStop(k as number, col as string));
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) {
      g.globalAlpha = 0.25 + r() * 0.7;
      g.fillStyle = i % 7 ? '#ffffff' : '#ffe9b8';
      g.beginPath();
      g.arc(r() * w, r() * h * 0.66, 0.5 + r() * 1.2, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
    // the moon
    const [mx, my] = [w * 0.83, h * 0.2];
    const halo = g.createRadialGradient(mx, my, 8, mx, my, 90);
    halo.addColorStop(0, 'rgba(255,240,200,0.42)');
    halo.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = halo;
    g.fillRect(mx - 90, my - 90, 180, 180);
    g.fillStyle = '#fff1c9';
    g.beginPath();
    g.arc(mx, my, 22, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(222,200,150,0.55)';
    for (const [x, y, s] of [
      [-7, -6, 5],
      [6, 5, 6],
      [4, -10, 3],
    ]) {
      g.beginPath();
      g.arc(mx + x, my + y, s, 0, TAU);
      g.fill();
    }
    const base = this.ground;
    const hill = (y: number, amp: number, len: number, ph: number, top: string, low: string) => {
      const k = g.createLinearGradient(0, y - amp * 1.4, 0, y + 120);
      k.addColorStop(0, top);
      k.addColorStop(1, low);
      g.fillStyle = k;
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w + 6; x += 6) g.lineTo(x, y + Math.sin(x / len + ph) * amp + Math.sin(x / (len * 0.41) + ph * 2) * amp * 0.28);
      g.lineTo(w, h);
      g.fill();
    };
    const pine = (x: number, y: number, s: number, dark = 0) => {
      g.fillStyle = '#4a3560';
      g.fillRect(x - 1.6 * s, y - 5 * s, 3.2 * s, 7 * s);
      for (let q = 0; q < 3; q++) {
        const [ww, yy] = [(12 - q * 3) * s, y - (3 + q * 8.5) * s];
        g.fillStyle = dark ? '#3b3a78' : '#46508c';
        g.beginPath();
        g.moveTo(x - ww, yy);
        g.lineTo(x, yy - 14 * s);
        g.lineTo(x + ww, yy);
        g.fill();
        g.fillStyle = '#d9dcff';
        g.beginPath();
        g.moveTo(x - ww * 0.62, yy - 5.2 * s);
        g.lineTo(x, yy - 14.5 * s);
        g.lineTo(x + ww * 0.62, yy - 5.2 * s);
        g.quadraticCurveTo(x + ww * 0.3, yy - 7.4 * s, x + ww * 0.12, yy - 4.4 * s);
        g.quadraticCurveTo(x - ww * 0.2, yy - 7.6 * s, x - ww * 0.62, yy - 5.2 * s);
        g.fill();
      }
    };
    const house = (x: number, y: number, s: number, wall: string) => {
      g.fillStyle = wall;
      g.fillRect(x - 9 * s, y - 12 * s, 18 * s, 13 * s);
      g.fillStyle = '#e9e8ff';
      g.beginPath();
      g.moveTo(x - 12 * s, y - 11 * s);
      g.lineTo(x, y - 22 * s);
      g.lineTo(x + 12 * s, y - 11 * s);
      g.fill();
      g.fillStyle = '#6a4f8e';
      g.fillRect(x + 4 * s, y - 23 * s, 3.4 * s, 7 * s);
      for (const dx of [-5, 1.6]) {
        const k = g.createRadialGradient(x + (dx + 1.8) * s, y - 6 * s, 0, x + (dx + 1.8) * s, y - 6 * s, 9 * s);
        k.addColorStop(0, 'rgba(255,205,110,0.65)');
        k.addColorStop(1, 'rgba(255,205,110,0)');
        g.fillStyle = k;
        g.fillRect(x - 14 * s, y - 16 * s, 28 * s, 20 * s);
        g.fillStyle = '#ffe08a';
        g.fillRect(x + dx * s, y - 8.4 * s, 3.8 * s, 4.6 * s);
      }
    };
    hill(base - 118, 20, 62, 0.4, '#8f88d8', '#5c51a6');
    for (let i = 0; i < 9; i++) pine(i * (w / 8) + r() * 16, base - 106 + Math.sin(i * 1.8) * 9, 0.62 + r() * 0.35, 1);
    house(w * 0.16, base - 94, 0.95, '#7e6fc0');
    house(w * 0.72, base - 90, 0.85, '#8d6fb8');
    house(w * 0.8, base - 86, 1.05, '#6f66b4');
    // the tower: its clock tells the real time
    const [tx, ty] = this.tower;
    g.fillStyle = '#7565b6';
    g.fillRect(tx - 15, ty - 20, 30, 92);
    g.fillStyle = 'rgba(40,25,95,0.35)';
    g.fillRect(tx + 5, ty - 20, 10, 92);
    g.fillStyle = '#efeeff';
    g.beginPath();
    g.moveTo(tx - 19, ty - 19);
    g.lineTo(tx, ty - 58);
    g.lineTo(tx + 19, ty - 19);
    g.fill();
    g.fillStyle = '#ffd05e';
    g.beginPath();
    g.arc(tx, ty - 60, 3, 0, TAU);
    g.fill();
    g.fillStyle = '#ffe08a';
    for (const y of [26, 44]) g.fillRect(tx - 3, ty + y, 6, 9);
    hill(base - 62, 15, 47, 2.1, '#c3bff6', '#8279cc');
    for (const [x, y, s] of [
      [0.05, 40, 1.25],
      [0.33, 48, 0.9],
      [0.63, 47, 0.95],
      [0.94, 38, 1.35],
      [0.87, 46, 0.9],
    ])
      pine(w * x, base - y, s);
    // Duddley's own house
    house(w * 0.5, base - 36, 1.7, '#ff9fc0');
    // the field in front
    hill(base - 12, 7, 70, 4, '#f3f1ff', '#a49be2');
    for (let i = 0; i < 70; i++) {
      g.globalAlpha = 0.3 + r() * 0.7;
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(r() * w, base + 4 + r() * (h - base), 0.5 + r() * 1.1, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
    this.night = c;
  }
  private get tower(): [number, number] {
    return [this.w * 0.3, this.ground - 128];
  }
  private paintBack() {
    if (!this.night) this.paintNight();
    const { b } = this;
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.drawImage(this.night!, 0, 0);
    b.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const [x, y] = this.tower;
    const d = new Date(partyNow());
    b.fillStyle = '#fff6d8';
    b.strokeStyle = '#ffd05e';
    b.lineWidth = 2.4;
    b.beginPath();
    b.arc(x, y, 11.5, 0, TAU);
    b.fill();
    b.stroke();
    b.strokeStyle = '#3a2a70';
    b.lineCap = 'round';
    const hand = (a: number, len: number, wide: number) => {
      b.lineWidth = wide;
      b.beginPath();
      b.moveTo(x, y);
      b.lineTo(x + Math.sin(a) * len, y - Math.cos(a) * len);
      b.stroke();
    };
    const m = d.getMinutes() + d.getSeconds() / 60;
    hand((((d.getHours() % 12) + m / 60) / 12) * TAU, 5.6, 2.4);
    hand((m / 60) * TAU, 8.8, 1.6);
  }

  /* ---------------- rockets ---------------- */

  private sprite(kind: RocketKind): HTMLCanvasElement {
    let c = this.sprites.get(kind);
    if (c) return c;
    const look = ROCKETS[kind];
    c = document.createElement('canvas');
    c.width = 132;
    c.height = 336;
    const g = c.getContext('2d')!;
    g.scale(3, 3);
    // the stick
    g.fillStyle = '#b98352';
    g.fillRect(20.6, 50, 2.8, 62);
    g.fillStyle = 'rgba(80,40,30,0.28)';
    g.fillRect(22.2, 50, 1.2, 62);
    // paper with stripes around it
    g.save();
    g.beginPath();
    g.roundRect(12, 22, 20, 42, 3);
    g.clip();
    g.fillStyle = look.body[1];
    g.fillRect(10, 20, 24, 48);
    g.fillStyle = look.body[0];
    for (let i = -1; i < 5; i++) {
      g.beginPath();
      g.moveTo(10, 24 + i * 12);
      g.lineTo(34, 14 + i * 12);
      g.lineTo(34, 20 + i * 12);
      g.lineTo(10, 30 + i * 12);
      g.fill();
    }
    const round = g.createLinearGradient(12, 0, 32, 0);
    round.addColorStop(0, 'rgba(60,20,80,0.3)');
    round.addColorStop(0.3, 'rgba(255,255,255,0.5)');
    round.addColorStop(0.55, 'rgba(255,255,255,0)');
    round.addColorStop(1, 'rgba(60,20,80,0.4)');
    g.fillStyle = round;
    g.fillRect(10, 20, 24, 48);
    g.restore();
    g.fillStyle = '#ffd05e';
    g.fillRect(11, 60, 22, 4.4);
    g.fillRect(11, 21, 22, 3.6);
    // the cap
    const cap = g.createLinearGradient(10, 0, 34, 0);
    cap.addColorStop(0, look.cap);
    cap.addColorStop(0.35, '#ffffff');
    cap.addColorStop(0.5, look.cap);
    cap.addColorStop(1, look.cap);
    g.fillStyle = cap;
    g.beginPath();
    g.moveTo(9, 22);
    g.quadraticCurveTo(17, 14, 22, 1);
    g.quadraticCurveTo(27, 14, 35, 22);
    g.fill();
    // what is inside
    g.fillStyle = '#ffffff';
    g.strokeStyle = look.body[0];
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(22, 42, 7.4, 0, TAU);
    g.fill();
    g.stroke();
    g.fillStyle = look.body[0];
    g.beginPath();
    if (kind === 'heart') {
      g.moveTo(22, 46.6);
      g.bezierCurveTo(13.6, 41, 18.4, 35, 22, 39.4);
      g.bezierCurveTo(25.6, 35, 30.4, 41, 22, 46.6);
    } else if (kind === 'cat') {
      g.arc(22, 42.8, 4, 0, TAU);
      g.moveTo(18, 42);
      g.lineTo(18.2, 36.8);
      g.lineTo(21.4, 39.4);
      g.moveTo(26, 42);
      g.lineTo(25.8, 36.8);
      g.lineTo(22.6, 39.4);
    } else if (kind === 'planet') {
      g.arc(22, 42, 3.4, 0, TAU);
      g.ellipse(22, 42, 6.2, 1.5, -0.4, 0, TAU);
    } else if (kind === 'willow') {
      for (let i = 0; i < 5; i++) g.rect(18 + i * 1.9, 38 + Math.abs(i - 2) * 1.3, 0.9, 7);
    } else if (kind === 'crackle') {
      for (let i = 0; i < 7; i++) g.arc(22 + Math.cos((i / 6) * TAU) * (i ? 3.6 : 0), 42 + Math.sin((i / 6) * TAU) * (i ? 3.6 : 0), 1.3, 0, TAU);
    } else
      for (let i = 0; i < 16; i++) {
        const q = i % 2 ? 2.2 : 5.2;
        g.lineTo(22 + Math.cos((i / 16) * TAU) * q, 42 + Math.sin((i / 16) * TAU) * q);
      }
    g.fill();
    this.sprites.set(kind, c);
    return c;
  }
  /** the end of the fuse of a rocket that stands there; `u` of it has burned */
  private fuseAt(s: Stand, u: number): [number, number] {
    const k = 1 - u;
    const [x, y] = [15 * k + Math.sin(k * 5) * 2.4, -46 + 21 * k];
    return [s.x + x * Math.cos(s.tilt) - y * Math.sin(s.tilt), s.y + x * Math.sin(s.tilt) + y * Math.cos(s.tilt)];
  }

  /** a finger on the sheet */
  down(x: number, y: number) {
    this.held = { x, y };
    if (this.touch(x, y)) return;
    if (!this.open) return;
    if (y < this.ground - 40) this.shoot(x, y);
  }
  move(x: number, y: number) {
    if (!this.held) return;
    this.held = { x, y };
    this.touch(x, y);
  }
  up() {
    this.held = null;
  }
  private touch(x: number, y: number): boolean {
    for (const s of this.stands) {
      if (Math.abs(x - s.x) > 23 || y > s.y + 18 || y < s.y - 112) continue;
      if (s.fuse >= 0) return true;
      if (!this.open) {
        if (s.hop < 0.05) {
          s.hop = 1;
          sfx('homeNope');
          haptic('light');
          this.hooks.wait();
        }
        return true;
      }
      s.fuse = 0;
      sfx('fuse', { pitch: 0.9 + Math.random() * 0.25 });
      haptic('light');
      return true;
    }
    return false;
  }
  /** a small one, straight to where you point */
  private shoot(x: number, y: number) {
    if (this.t - this.lastTap < 0.12) return;
    this.lastTap = this.t;
    this.launch({ kind: 'peony', small: true, x0: x + (Math.random() - 0.5) * 60, y0: this.ground, x1: x, y1: y });
    this.lit();
  }
  private lit() {
    if (this.busy) return;
    this.hooks.lit(++this.count);
  }
  private launch(f: Omit<Flight, 't' | 'dur' | 'bend'>) {
    const far = Math.hypot(f.x1 - f.x0, f.y1 - f.y0);
    this.flights.push({ ...f, t: 0, dur: f.small ? 0.42 + far / 1900 : 0.7 + far / 1500, bend: (Math.random() - 0.5) * 26 });
    sfx('rocketUp', { pitch: (f.small ? 1.35 : 1) * (0.86 + Math.random() * 0.3), gain: f.small ? 0.5 : 1, minGap: 70 });
  }
  /** anywhere in the sky where nothing is in the way */
  private spot(x: number): [number, number] {
    const { w, h } = this;
    const aim = x + (w / 2 - x) * Math.random() * 0.8 + (Math.random() - 0.5) * 70;
    return [Math.max(w * 0.25, Math.min(w * 0.75, aim)), h * (0.2 + Math.random() * 0.26)];
  }

  /* ---------------- sparks ---------------- */

  private spark(x: number, y: number, vx: number, vy: number, color: string, o: Partial<Spark> = {}) {
    if (this.sparks.length >= this.most) return;
    this.sparks.push({ x, y, vx, vy, t: 0, max: 1.4, size: 6, drag: 1.7, g: 62, flick: false, pops: false, tex: dot(color), ...o });
  }
  /** a ball of sparks; `flat` is a tilted ring */
  private ball(x: number, y: number, n: number, speed: number, color: string, o: Partial<Spark> = {}, flat?: number) {
    for (let i = 0; i < n; i++) {
      let [dx, dy] = [0, 0];
      if (flat !== undefined) {
        const a = (i / n) * TAU;
        const [p, q] = [Math.cos(a), Math.sin(a) * 0.3];
        [dx, dy] = [p * Math.cos(flat) - q * Math.sin(flat), p * Math.sin(flat) + q * Math.cos(flat)];
      } else {
        // evenly over a ball, seen from the ground
        const z = 1 - (2 * (i + 0.5)) / n;
        const a = i * 2.39996;
        const r = Math.sqrt(1 - z * z);
        [dx, dy] = [Math.cos(a) * r, Math.sin(a) * r];
      }
      const s = speed * (0.94 + Math.random() * 0.12);
      this.spark(x, y, dx * s, dy * s, color, { max: (o.max ?? 1.4) * (0.8 + Math.random() * 0.4), ...o, ...(o.max ? { max: o.max * (0.8 + Math.random() * 0.4) } : {}) });
    }
  }
  /** a picture: every spark flies to its own place and hangs there */
  private picture(x: number, y: number, size: number, list: Dots, max = 2, o: Partial<Spark> = {}) {
    const drag = 4.2;
    const every = this.sparks.length + list.length > this.most ? 2 : 1;
    for (let i = 0; i < list.length; i += every) {
      const [dx, dy, color] = list[i];
      this.spark(x, y, dx * size * drag, dy * size * drag, color, { drag, g: 5, max: max * (0.9 + Math.random() * 0.2), size: 6.5, flick: true, ...o });
    }
  }

  burst(kind: RocketKind, x: number, y: number, small = false) {
    const k = Math.min(1.12, this.w / 390) * (small ? 0.62 : 1);
    const n = (q: number) => Math.round(q * (power.eco ? 0.6 : 1) * (small ? 0.45 : 1));
    const pair = PAIRS[Math.floor(Math.random() * PAIRS.length)];
    let color = pair[0];
    // the flash
    this.spark(x, y, 0, 0, '#fff6d8', { max: 0.22, size: 78 * k, g: 0 });
    if (kind === 'peony') {
      this.ball(x, y, n(96), 205 * k, pair[0], { max: 1.55, size: 7 });
      this.ball(x, y, n(46), 118 * k, pair[1], { max: 1.35, size: 6, flick: true });
    } else if (kind === 'willow') {
      color = '#ffcf6b';
      this.ball(x, y, n(74), 168 * k, '#ffcf6b', { max: 2.9, size: 5.5, drag: 1.25, g: 74, flick: true });
      this.ball(x, y, n(26), 90 * k, '#fff0c2', { max: 1.4, size: 6 });
    } else if (kind === 'heart') {
      color = '#ff5f8f';
      this.picture(x, y, 84 * k, heartDots(), 1.9);
    } else if (kind === 'cat') {
      color = '#c9a8ff';
      this.picture(x, y, 80 * k, catDots(), 2.6);
      haptic('medium');
      setTimeout(() => sfx('meow', { pitch: 1.1, gain: 0.8 }), 320);
    } else if (kind === 'crackle') {
      color = '#a8f0c8';
      this.ball(x, y, n(48), 190 * k, pair[1], { max: 0.95, size: 6, pops: true });
      this.ball(x, y, n(30), 110 * k, '#a8f0c8', { max: 1.1, size: 6 });
      sfx('crackle', { delay: 0.75 });
    } else {
      color = '#8fd4ff';
      const a = -0.5 + Math.random() * 0.9;
      this.ball(x, y, n(58), 92 * k, '#8fd4ff', { max: 1.7, size: 7 });
      this.ball(x, y, n(64), 215 * k, '#ffd86b', { max: 1.7, size: 6.5 }, a);
    }
    sfx('fireBang', { pitch: (small ? 1.5 : 1) * (0.85 + Math.random() * 0.3), gain: small ? 0.45 : 1, pan: (x / this.w - 0.5) * 1.2, minGap: 40 });
    haptic(small ? 'light' : 'medium');
    this.hooks.boom(x, y, color, !small);
  }

  /* ---------------- the grand finale ---------------- */

  finale(year: number) {
    if (this.busy) return;
    this.busy = true;
    this.count = 0;
    this.hooks.finale(true);
    const { w, h } = this;
    const at = (s: number, run: () => void) => this.jobs.push({ at: this.t + s, run });
    const send = (kind: RocketKind, x0: number, x1: number, y1: number, small = false) => this.launch({ kind, small, x0, y0: this.ground, x1, y1 });
    sfx('drumRoll', { dur: 1.2 });
    // left to right and back
    for (let i = 0; i < 12; i++) {
      const k = i < 6 ? i : 11 - i;
      at(0.5 + i * 0.16, () => send('peony', w * (0.1 + k * 0.16), w * (0.12 + k * 0.152), h * (0.32 - Math.sin((k / 5) * Math.PI) * 0.1), true));
    }
    const kinds: RocketKind[] = ['peony', 'planet', 'crackle', 'heart', 'peony', 'cat', 'willow', 'crackle', 'planet', 'peony', 'heart', 'peony'];
    kinds.forEach((kind, i) => at(2.7 + i * 0.44, () => send(kind, w * (0.15 + Math.random() * 0.7), w * (0.2 + ((i * 0.37) % 0.62)), h * (0.18 + Math.random() * 0.25))));
    for (let i = 0; i < 18; i++) at(3.2 + i * 0.3, () => send('peony', w * Math.random(), w * (0.08 + Math.random() * 0.84), h * (0.2 + Math.random() * 0.34), true));
    // a curtain of gold
    for (const [i, x] of [0.2, 0.5, 0.8].entries()) at(8.4 + i * 0.18, () => send('willow', w * x, w * x, h * 0.2));
    // the new year, written in the sky
    at(10.4, () => {
      this.spark(w / 2, h * 0.3, 0, 0, '#fff6d8', { max: 0.3, size: 150, g: 0 });
      this.picture(w / 2, h * 0.3, w * 0.5, wordDots(String(year), ['#ffd86b', '#ffb27a', '#ff8fc4', '#c9a8ff']), 4.4, { size: 5 });
      sfx('fireBang', { pitch: 0.7 });
      sfx('fanfare');
      haptic('success');
      this.hooks.boom(w / 2, h * 0.3, '#ffd86b', true);
    });
    for (let i = 0; i < 6; i++) at(12.3 + i * 0.14, () => send(i % 2 ? 'peony' : 'willow', w * (0.1 + i * 0.16), w * (0.12 + i * 0.152), h * (0.16 + (i % 2) * 0.07)));
    at(15.4, () => {
      this.busy = false;
      this.hooks.finale(false);
    });
  }

  /* ---------------- every picture ---------------- */

  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    if (this.paused || this.w < 40) return;
    this.t += dt;
    const min = Math.floor(partyNow() / 15_000);
    if (min !== this.minute) {
      this.minute = min;
      this.paintBack();
    }
    for (const j of this.jobs.filter((q) => q.at <= this.t)) j.run();
    this.jobs = this.jobs.filter((q) => q.at > this.t);
    this.step(dt);
    this.draw(dt);
  };

  private step(dt: number) {
    for (const s of this.stands) {
      s.hop = Math.max(0, s.hop - dt * 2.6);
      if (s.fuse >= 0 && s.fuse < 1) {
        s.fuse += dt / 0.75;
        const [x, y] = this.fuseAt(s, Math.min(1, s.fuse));
        for (let i = 0; i < 2; i++) {
          const a = Math.random() * TAU;
          this.spark(x, y, Math.cos(a) * (40 + Math.random() * 90), Math.sin(a) * 80 - 30, i ? '#ffd86b' : '#ffb27a', { max: 0.24 + Math.random() * 0.2, size: 3.4, g: 160 });
        }
        if (s.fuse >= 1) {
          s.fuse = 2;
          s.back = 1.05;
          const [x1, y1] = this.spot(s.x);
          this.launch({ kind: s.kind, small: false, x0: s.x, y0: s.y - 60, x1, y1 });
          this.lit();
        }
      } else if (s.fuse === 2) {
        s.back -= dt;
        if (s.back <= 0) {
          s.fuse = -1;
          s.hop = 1;
          sfx('itemPop');
        }
      }
    }
    for (const f of this.flights) {
      f.t += dt;
      const u = Math.min(1, f.t / f.dur);
      const [x, y] = this.where(f, u);
      for (let i = 0; i < (f.small ? 1 : 3); i++) this.spark(x + (Math.random() - 0.5) * 3, y + 8, (Math.random() - 0.5) * 36, 50 + Math.random() * 90, i === 1 ? '#ffb27a' : '#ffe7a0', { max: 0.28 + Math.random() * 0.36, size: f.small ? 4 : 5.5, g: 90 });
      if (u >= 1) this.burst(f.kind, f.x1, f.y1, f.small);
    }
    this.flights = this.flights.filter((f) => f.t < f.dur);
    // a sparkler at the end of your finger
    if (this.held && this.open)
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * TAU;
        const v = 60 + Math.random() * 150;
        this.spark(this.held.x, this.held.y, Math.cos(a) * v, Math.sin(a) * v, i ? '#fff0c2' : '#ffcf6b', { max: 0.2 + Math.random() * 0.3, size: 3.6, drag: 3.4, g: 120 });
      }
    const list = this.sparks;
    const fresh: Spark[] = [];
    let k = 0;
    for (const s of list) {
      s.t += dt;
      if (s.t >= s.max) {
        if (s.pops)
          for (let i = 0; i < 4; i++) {
            const a = Math.random() * TAU;
            const v = 50 + Math.random() * 60;
            fresh.push({ ...s, pops: false, flick: true, t: 0, max: 0.35 + Math.random() * 0.4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, size: 5, tex: dot(i % 2 ? '#ffffff' : '#ffe7a0') });
          }
        continue;
      }
      const slow = Math.exp(-s.drag * dt);
      s.vx *= slow;
      s.vy = s.vy * slow + s.g * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      list[k++] = s;
    }
    list.length = k;
    for (const s of fresh) if (list.length < this.most) list.push(s);
  }
  private where(f: Flight, u: number): [number, number] {
    const e = 1 - (1 - u) * (1 - u);
    return [f.x0 + (f.x1 - f.x0) * e + Math.sin(u * Math.PI) * f.bend, f.y0 + (f.y1 - f.y0) * e];
  }

  private draw(dt: number) {
    const { g, w, h } = this;
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = 1;
    g.fillStyle = `rgba(0,0,0,${(1 - Math.exp(-dt * 9.5)).toFixed(3)})`;
    g.fillRect(0, 0, w, h);
    // the rockets stand in front: their place is wiped clean every time
    const top = Math.min(...this.stands.map((s) => s.y)) - 122;
    g.fillStyle = '#000';
    for (const s of this.stands) g.fillRect(s.x - 24, top, 48, h - top);
    g.globalCompositeOperation = 'source-over';
    for (const s of this.stands) this.drawStand(s);
    // (laid over each other, not added up: the tails keep their colour)
    for (const s of this.sparks) {
      const u = s.t / s.max;
      let a = u < 0.62 ? 1 : (1 - u) / 0.38;
      if (s.flick && u > 0.45) a *= Math.random() < 0.55 ? 1 : 0.25;
      g.globalAlpha = a;
      const r = s.size * (1 - u * 0.4) * 1.25;
      g.drawImage(s.tex, s.x - r, s.y - r, r * 2, r * 2);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    for (const f of this.flights) {
      if (f.small) continue;
      const u = Math.min(1, f.t / f.dur);
      const [x, y] = this.where(f, u);
      const [x2, y2] = this.where(f, Math.max(0, u - 0.03));
      g.save();
      g.translate(x, y);
      g.rotate(Math.atan2(x - x2, y2 - y));
      const k = 0.92 - u * 0.4;
      g.scale(k, k);
      g.drawImage(this.sprite(f.kind), -22, -30, 44, 112);
      g.restore();
    }
  }
  private drawStand(s: Stand) {
    const { g } = this;
    // the hole in the snow
    g.fillStyle = 'rgba(92,78,176,0.42)';
    g.beginPath();
    g.ellipse(s.x + 3, s.y + 1, 13, 4, 0, 0, TAU);
    g.fill();
    if (s.fuse === 2) return;
    const hop = Math.sin(s.hop * Math.PI * 3) * s.hop;
    g.save();
    g.translate(s.x, s.y + (s.fuse < 0 && this.open && s.hop ? Math.max(0, s.hop - 0.6) * 90 : 0));
    if (this.open && s.hop > 0.6) {
      g.beginPath();
      g.rect(-40, -140, 80, 140 - Math.max(0, s.hop - 0.6) * 90);
      g.clip();
    }
    const shake = s.fuse >= 0 ? (Math.random() - 0.5) * 0.05 : 0;
    g.rotate(s.tilt + hop * 0.12 + shake);
    g.drawImage(this.sprite(s.kind), -22, -106, 44, 112);
    // the fuse
    const u = Math.max(0, s.fuse);
    g.strokeStyle = '#6b5a4a';
    g.lineWidth = 2;
    g.lineCap = 'round';
    g.beginPath();
    for (let i = 0; i <= 8; i++) {
      const k = (i / 8) * (1 - u);
      const [x, y] = [15 * k + Math.sin(k * 5) * 2.4, -46 + 21 * k];
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    g.stroke();
    g.restore();
    // a little heap of snow at its foot
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.ellipse(s.x, s.y + 3, 10, 4.5, 0, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(150,140,225,0.4)';
    g.beginPath();
    g.ellipse(s.x + 3, s.y + 5, 7, 2.4, 0, 0, TAU);
    g.fill();
  }
}
