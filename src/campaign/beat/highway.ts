/** Notes that come down to the place where you tap them. The song only sounds when you play it. */
import { haptic, sfx } from '../../core/feedback';
import { clamp } from '../../core/util';
import { bot } from '../bot';
import type { Play } from '../director';
import { until } from '../plans/walk';
import { arc, cheer, useArcade } from '../run/arcade';
import { Glass } from './paper';

export interface Note {
  /** seconds from the start of this piece */
  t: number;
  lane: number;
  /** hold it this long */
  len?: number;
  /** let this one pass */
  decoy?: boolean;
  /** somebody else plays it */
  auto?: boolean;
  /** what you hear; otherwise the lane decides */
  tone?: number;
  /** a word beside it */
  label?: string;
  state?: 'hit' | 'miss' | 'hold';
  warm?: number;
}
export interface Look {
  lanes: number;
  /** tapping anywhere plays this lane */
  any?: number;
  colors: string[];
  /** draws the picture of a lane around 0,0 with radius 1 */
  icon(g: CanvasRenderingContext2D, lane: number): void;
  /** seconds a note is on its way */
  lead?: number;
  sound(lane: number, tone?: number): void;
  hit?(lane: number, perfect: boolean, n: Note): void;
  miss?(lane: number): void;
  /** a tap while there is nothing to tap */
  idle?(lane: number): void;
}
const fine = ['Precies!', 'Mooi!', 'Ja!', 'Raak!'];

export class Highway {
  glass: Glass;
  now = 0;
  notes: Note[] = [];
  combo = 0;
  score = 0;
  good = 0;
  /** all notes that count in the whole mission */
  max = 1;
  /** nothing may be tapped */
  frozen: (() => void) | null = null;
  /** another sound than the song */
  quiet: (() => void) | null = null;
  begun = false;
  hide = 0;
  private shown = 0;
  private running = false;
  private press: number[];
  private held: boolean[];
  private rings: { lane: number; t: number; c: string }[] = [];
  private stars = [false, false, false];
  private off: () => void;
  private after: ((f: number) => void)[] = [];
  private auto = import.meta.env.DEV && !!(window as unknown as { __runbot?: boolean }).__runbot;
  constructor(
    private p: Play,
    private o: Look,
    ready: { title: string; text: string },
  ) {
    this.press = Array(o.lanes).fill(0);
    this.held = Array(o.lanes).fill(false);
    this.glass = new Glass(p.d);
    arc({ ready: { ...ready, how: 'tap' }, score: 0, stars: [...this.stars], road: { k: 0, marks: [] } });
    p.on({
      down: (x) => {
        if (!this.begun) return this.begin();
        this.tap(o.any ?? clamp(Math.floor((x / p.d.size.w) * o.lanes), 0, o.lanes - 1));
      },
      up: () => this.let(),
    });
    this.off = p.tick((dt, t) => this.step(dt, t));
    bot(() => {
      const r = this.p.d.size;
      if (!this.begun) return { do: 'tap', x: r.w / 2, y: r.h * 0.6 };
      const n = this.notes.find((q) => !q.state && !q.auto && !q.decoy && Math.abs(q.t - this.now - 0.02) < 0.08);
      return n ? { do: 'tap', ...this.at(n.lane) } : { do: 'wait' };
    });
  }
  begin() {
    this.begun = true;
    arc({ ready: null });
    sfx('djGo');
  }
  async start() {
    await until(this.p, () => this.begun || (this.auto && (this.begin(), true)));
  }
  /** plays a piece; ready when the last note is gone */
  async play(notes: Note[], beat?: { every: number; on(i: number): void }) {
    this.notes = notes.map((n) => ({ ...n }));
    this.now = -(this.o.lead ?? 1.9) * 0.72;
    this.running = true;
    const end = Math.max(...notes.map((n) => n.t + (n.len ?? 0))) + 0.4;
    let i = 0;
    await until(this.p, () => {
      while (beat && this.now >= i * beat.every && i * beat.every < end - 0.2) beat.on(i++);
      return this.now > end;
    });
    this.running = false;
    this.notes = [];
  }
  private tap(lane: number) {
    this.press[lane] = 1;
    this.held[lane] = true;
    if (this.frozen) return this.frozen();
    const { o, p, glass } = this;
    const win = p.help ? 0.34 : 0.23;
    const n = this.notes.find((q) => q.lane === lane && !q.state && !q.auto && Math.abs(q.t - this.now) < win);
    const { x, y } = this.at(lane);
    if (!n) {
      o.idle?.(lane);
      return;
    }
    if (n.decoy) {
      n.state = 'miss';
      this.combo = 0;
      glass.word(x, y - 46, 'Oeps', '#ffb4c0');
      sfx('homeNope', { gain: 0.4 });
      o.miss?.(lane);
      p.oops();
      return;
    }
    const perfect = Math.abs(n.t - this.now) < (p.help ? 0.14 : 0.085);
    n.state = n.len ? 'hold' : 'hit';
    n.warm = 0;
    this.count(lane, perfect, n);
  }
  private count(lane: number, perfect: boolean, n: Note) {
    const { o, glass } = this;
    const { x, y } = this.at(lane);
    if (this.quiet) this.quiet();
    else o.sound(lane, n.tone);
    haptic(perfect ? 'medium' : 'light');
    this.combo++;
    this.good += perfect ? 1 : 0.8;
    this.score += perfect ? 2 : 1;
    this.rings.push({ lane, t: 0, c: o.colors[lane] });
    glass.burst(x, y, o.colors[lane], perfect ? 16 : 8, perfect ? 240 : 160);
    if (perfect) glass.word(x, y - 46, fine[this.combo % 4]);
    if (this.combo > 0 && this.combo % 10 === 0) cheer(`${this.combo} op een rij!`, 0.5, 0.36, true);
    o.hit?.(lane, perfect, n);
    this.tally();
  }
  private tally() {
    const k = this.good / this.max;
    [0.3, 0.58, 0.84].forEach((q, i) => {
      if (this.stars[i] || k < q) return;
      this.stars[i] = true;
      sfx('djBigStar', { gain: 0.5 });
      arc({ stars: [...this.stars] });
    });
    if (this.score !== this.shown) arc({ score: (this.shown = this.score) });
  }
  private let() {
    this.held.fill(false);
  }
  at(lane: number) {
    const { w, h } = this.glass;
    return { x: ((lane + 0.5) * w) / this.o.lanes, y: h * 0.83 };
  }
  private step(dt: number, t: number) {
    const { o, glass, p } = this;
    const lead = o.lead ?? 1.9;
    glass.clear();
    const { g, w, h } = glass;
    if (this.running) this.now += dt;
    const width = w / o.lanes;
    const r = Math.min(width * 0.36, 40);
    const ky = h * 0.83;
    g.globalAlpha = 1 - this.hide;
    // dusk over the lower half, so the notes stand out
    const q = g.createLinearGradient(0, h * 0.3, 0, h);
    q.addColorStop(0, 'rgba(22,12,62,0)');
    q.addColorStop(0.3, 'rgba(22,12,62,.62)');
    q.addColorStop(1, 'rgba(14,7,46,.9)');
    g.fillStyle = q;
    g.fillRect(0, h * 0.3, w, h * 0.7);
    for (let i = 0; i < o.lanes; i++) {
      this.press[i] = Math.max(0, this.press[i] - dt * 4);
      const x = (i + 0.5) * width;
      const c = o.colors[i];
      const s = g.createLinearGradient(0, h * 0.34, 0, ky);
      s.addColorStop(0, c + '00');
      s.addColorStop(1, c + (this.press[i] > 0 || this.held[i] ? '66' : '2e'));
      g.fillStyle = s;
      g.beginPath();
      g.roundRect(x - Math.min(width * 0.44, 62), h * 0.34, Math.min(width * 0.88, 124), h * 0.66 + 20, 26);
      g.fill();
      // the place where you tap
      const k = 1 + this.press[i] * 0.12;
      g.save();
      g.translate(x, ky);
      g.scale(k, k);
      g.fillStyle = 'rgba(18,8,54,.72)';
      g.beginPath();
      g.arc(0, 0, r + 7, 0, 7);
      g.fill();
      g.lineWidth = 4;
      g.strokeStyle = c;
      g.stroke();
      g.globalAlpha = (0.34 + this.press[i] * 0.6) * (1 - this.hide);
      g.scale(r, r);
      o.icon(g, i);
      g.restore();
      g.globalAlpha = 1 - this.hide;
    }
    for (const n of this.notes) {
      const k = (n.t - this.now) / lead;
      // who is not tapped simply goes by
      if (!n.state && !n.auto && !this.auto && n.t - this.now < -(p.help ? 0.34 : 0.23)) {
        n.state = 'miss';
        if (!n.decoy) {
          this.combo = 0;
          o.miss?.(n.lane);
        }
      }
      if ((n.auto || (this.auto && !n.decoy)) && !n.state && n.t <= this.now) {
        if (n.auto) {
          n.state = 'hit';
          o.sound(n.lane, n.tone);
          o.hit?.(n.lane, false, n);
          this.rings.push({ lane: n.lane, t: 0, c: '#8ff0e4' });
        } else {
          n.state = n.len ? 'hold' : 'hit';
          this.held[n.lane] = true;
          this.press[n.lane] = 1;
          n.warm = 0;
          this.count(n.lane, true, n);
          if (!n.len) this.held[n.lane] = false;
        }
      }
      if (n.state === 'hold') {
        const left = n.t + n.len! - this.now;
        if (!this.held[n.lane] || left <= 0) {
          n.state = 'hit';
          if (left < 0.25) {
            this.score += 2;
            glass.burst((n.lane + 0.5) * width, ky, o.colors[n.lane], 18, 260);
            sfx('djTwinkle', { gain: 0.4 });
            this.tally();
          }
          if (this.auto) this.held[n.lane] = false;
        } else if ((n.warm = (n.warm ?? 0) + dt) > 0.09) {
          n.warm = 0;
          glass.burst((n.lane + 0.5) * width, ky, o.colors[n.lane], 2, 130);
        }
      }
      if (k > 1.05 || n.state === 'hit' || (n.state === 'miss' && k < -0.16)) continue;
      const y = n.state === 'hold' ? ky : ky - k * (ky - h * 0.3);
      const x = (n.lane + 0.5) * width;
      const seen = clamp((1.05 - k) * 4, 0, 1) * (n.state === 'miss' ? 0.3 : 1) * (1 - this.hide);
      const c = n.auto ? '#8ff0e4' : n.decoy ? '#d8c8f0' : o.colors[n.lane];
      g.globalAlpha = seen;
      if (n.len) {
        const top = ky - clamp((n.t + n.len - this.now) / lead, 0, 1.05) * (ky - h * 0.3);
        g.strokeStyle = c;
        g.lineCap = 'round';
        g.lineWidth = r * 0.9;
        g.globalAlpha = seen * 0.6;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, Math.min(y, top));
        g.stroke();
        g.globalAlpha = seen;
      }
      const s = (n.decoy ? 0.66 : 1) * (1 + Math.max(0, 0.16 - Math.abs(k)) * 0.8);
      g.save();
      g.translate(x + (n.decoy ? Math.sin(t * 30) * 2.4 : 0), y);
      const glow = g.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.7);
      glow.addColorStop(0, c + 'aa');
      glow.addColorStop(1, c + '00');
      g.fillStyle = glow;
      g.fillRect(-r * 1.7, -r * 1.7, r * 3.4, r * 3.4);
      g.scale(r * s, r * s);
      const body = g.createRadialGradient(-0.3, -0.4, 0.1, 0, 0, 1.05);
      body.addColorStop(0, '#ffffff');
      body.addColorStop(0.35, c);
      body.addColorStop(1, c);
      g.fillStyle = body;
      g.beginPath();
      if (n.decoy) for (let i = 0; i < 16; i++) g.lineTo(Math.cos((i / 16) * 6.283) * (i % 2 ? 0.66 : 1.05), Math.sin((i / 16) * 6.283) * (i % 2 ? 0.66 : 1.05));
      else g.arc(0, 0, 1, 0, 7);
      g.fill();
      g.lineWidth = 0.09;
      g.strokeStyle = 'rgba(255,255,255,.9)';
      g.stroke();
      if (!n.decoy) o.icon(g, n.lane);
      g.restore();
      if (n.label) {
        g.font = '800 17px "Baloo 2", sans-serif';
        g.textAlign = 'center';
        g.lineWidth = 5;
        g.lineJoin = 'round';
        g.strokeStyle = 'rgba(30,14,76,.85)';
        g.strokeText(n.label, x, y - r - 10);
        g.fillStyle = '#ffffff';
        g.fillText(n.label, x, y - r - 10);
      }
      // a ring that closes around the place in the last bit
      if (!n.state && !n.decoy && k > 0 && k < 0.32) {
        g.globalAlpha = (1 - k / 0.32) * 0.8 * (1 - this.hide);
        g.strokeStyle = '#ffffff';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(x, ky, r + 7 + k * r * 3.4, 0, 7);
        g.stroke();
      }
    }
    this.rings = this.rings.filter((q2) => (q2.t += dt) < 0.45);
    for (const q2 of this.rings) {
      g.globalAlpha = (1 - q2.t / 0.45) * (1 - this.hide);
      g.strokeStyle = q2.c;
      g.lineWidth = 6 * (1 - q2.t);
      g.beginPath();
      g.arc((q2.lane + 0.5) * width, ky, r + 8 + q2.t * 130, 0, 7);
      g.stroke();
    }
    g.globalAlpha = 1;
    glass.after(dt);
    for (const f of this.after) f(dt);
  }
  road(k: number) {
    arc({ road: { k, marks: [] } });
  }
  async finish(text: string, wait = 2.5) {
    const got = this.stars.filter(Boolean).length;
    sfx('levelComplete');
    haptic('success');
    for (let i = 0; i < got; i++) sfx('streakStar', { delay: 0.25 + i * 0.28, pitch: 1 + i * 0.12 });
    arc({ result: { stars: got, of: 3, text }, road: null, score: null, stars: [], teach: null });
    // the picture goes back to how it was
    this.p.d.look(this.p.d.place.view, false, 1.6);
    await this.p.wait(wait);
    this.clear();
  }
  clear() {
    bot(null);
    this.off();
    this.glass.remove();
    arc({ ...useArcade.getInitialState() });
  }
}

/* ---------------- pictures on the notes ---------------- */

export const shellIcon = (g: CanvasRenderingContext2D) => {
  g.fillStyle = 'rgba(255,255,255,.94)';
  g.beginPath();
  g.moveTo(0, 0.56);
  for (let i = 0; i <= 5; i++) {
    const a = Math.PI + 0.25 + (i / 5) * (Math.PI - 0.5);
    g.quadraticCurveTo(Math.cos(a - 0.26) * 0.74, 0.14 + Math.sin(a - 0.26) * 0.76, Math.cos(a) * 0.6, 0.14 + Math.sin(a) * 0.62);
  }
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(80,40,120,.5)';
  g.lineWidth = 0.06;
  for (const x of [-0.34, 0, 0.34]) {
    g.beginPath();
    g.moveTo(0, 0.46);
    g.lineTo(x, -0.34 + Math.abs(x) * 0.3);
    g.stroke();
  }
};
export const pawIcon = (g: CanvasRenderingContext2D) => {
  g.fillStyle = 'rgba(255,255,255,.95)';
  for (const [x, y, rx, ry] of [[0, 0.24, 0.4, 0.31], [-0.46, -0.08, 0.14, 0.19], [-0.17, -0.36, 0.15, 0.2], [0.17, -0.36, 0.15, 0.2], [0.46, -0.08, 0.14, 0.19]]) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, 7);
    g.fill();
  }
};
/** hop to the left, a turn, hop to the right */
export const danceIcon = (g: CanvasRenderingContext2D, lane: number) => {
  g.strokeStyle = g.fillStyle = 'rgba(255,255,255,.96)';
  g.lineWidth = 0.17;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  if (lane === 1) {
    g.arc(0, 0, 0.42, -0.4, 4.6);
    g.stroke();
    g.beginPath();
    g.moveTo(-0.26, -0.58);
    g.lineTo(0.16, -0.42);
    g.lineTo(-0.16, -0.12);
    g.closePath();
    g.fill();
    return;
  }
  const s = lane ? 1 : -1;
  g.moveTo(-0.46 * s, 0.3);
  g.quadraticCurveTo(0, -0.62, 0.4 * s, 0.16);
  g.stroke();
  g.beginPath();
  g.moveTo(0.62 * s, -0.06);
  g.lineTo(0.46 * s, 0.48);
  g.lineTo(0.06 * s, 0.12);
  g.closePath();
  g.fill();
};
