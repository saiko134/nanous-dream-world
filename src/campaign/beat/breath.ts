/** Breathing together: a line of light that goes up and down. Hold to go up, let go to sink. */
import { haptic, sfx } from '../../core/feedback';
import { clamp, damp } from '../../core/util';
import { bot } from '../bot';
import type { Play } from '../director';
import { note } from '../song';
import { until } from '../plans/walk';
import { arc, useArcade } from '../run/arcade';
import { Glass } from './paper';

export interface BreathOpts {
  title: string;
  text: string;
  /** how many good breaths */
  n: number;
  /** seconds for one */
  slow: number;
  color: string;
  /** below the line it is water */
  sea?: boolean;
  /** not every breath is as deep: one number for each */
  deep?(i: number): number;
  /** how much the line trembles, 0 to 1, after so many good ones */
  shiver?(good: number): number;
  /** 0 empty, 1 full; near: you are with her */
  air(k: number, near: boolean): void;
  good(i: number): void;
  done: string;
  marks?: number[];
}

export async function breathe(p: Play, o: BreathOpts) {
  const { d } = p;
  const glass = new Glass(d);
  const stars = [false, false, false];
  arc({ ready: { title: o.title, text: o.text, how: 'hold' }, road: { k: 0, marks: (o.marks ?? []).map((k) => ({ k, on: false })) }, score: 0, stars });
  let begun = false;
  let hold = false;
  p.on({
    down: () => {
      if (!begun) {
        begun = true;
        arc({ ready: null });
        sfx('djGo', { gain: 0.5 });
      }
      hold = true;
    },
    up: () => (hold = false),
  });
  const auto = import.meta.env.DEV && !!(window as unknown as { __runbot?: boolean }).__runbot;
  const amp = (i: number) => o.deep?.(Math.max(0, i)) ?? 1;
  /** -1 low, 1 high; slow at the top and at the bottom */
  const wave = (s: number) => {
    if (s < 0) return -amp(0);
    const i = Math.floor(s / o.slow);
    const k = s / o.slow - i;
    const a = -amp(i);
    const top = amp(i);
    const b = -amp(i + 1);
    const e = (q: number) => q * q * (3 - 2 * q);
    return k < 0.46 ? a + (top - a) * e(k / 0.46) : k < 0.54 ? top : top + (b - top) * e((k - 0.54) / 0.46);
  };
  let s = -1.6;
  let y = -1;
  let vy = 0;
  let inside = 0;
  let good = 0;
  let i = -1;
  let score = 0;
  let fine = 0;
  let light = 0;
  let near = false;
  let glow = 0;
  const sparks = new Set<number>();
  const trail: number[] = [];
  bot(() => (!begun ? { do: 'tap', x: d.size.w / 2, y: d.size.h * 0.6 } : y < wave(s + 0.2) ? { do: 'hold', x: d.size.w / 2, y: d.size.h * 0.6 } : { do: 'wait' }));
  const road = () => arc({ road: { k: good / o.n, marks: (o.marks ?? []).map((k) => ({ k, on: good / o.n >= k - 0.001 })) } });
  await until(p, (dt, t) => {
    glass.clear();
    const { g, w, h } = glass;
    const mid = h * 0.7;
    const high = h * 0.115;
    const bx = w * 0.3;
    const px = w * 0.235;
    if (!begun && auto) {
      begun = true;
      arc({ ready: null });
    }
    if (begun) s += dt;
    const shake = (o.shiver?.(good) ?? 0) * 0.16;
    const at = (q: number) => wave(q) + (shake ? (Math.sin(q * 31) + Math.sin(q * 47 + 1)) * shake * 0.5 : 0);
    if (auto) hold = begun && y < wave(s + 0.2);
    vy = damp(vy, begun ? (hold ? 1.5 : -1.5) : 0, 7, dt);
    y = clamp(y + vy * dt, -1.75, 1.75);
    if (!begun) y = damp(y, wave(s), 4, dt);
    const band = p.help ? 0.72 : 0.46;
    near = begun && s > 0 && Math.abs(y - wave(s)) < band;
    glow = damp(glow, near ? 1 : 0, 8, dt);
    if (near) inside += dt;
    const now = Math.floor(s / o.slow);
    if (now !== i && s > 0) {
      if (i >= 0) {
        // most of it together is good enough
        if (inside / o.slow > 0.55) {
          good++;
          o.good(good);
          fine = inside / o.slow > 0.85 ? fine + 1 : 0;
          sfx('chime', { gain: 0.5, pitch: 1 + (good % 5) * 0.08 });
          haptic('success');
          glass.burst(bx, mid - y * high, o.color, 22, 220);
          glass.word(w / 2, h * 0.5, fine > 1 ? `${fine} × precies samen` : ['Zo ja.', 'Goed zo.', 'Samen.', 'Rustig maar.'][good % 4]);
          [0.3, 0.65, 1].forEach((k, n) => {
            if (!stars[n] && good / o.n >= k - 0.01) {
              stars[n] = true;
              arc({ stars: [...stars] });
            }
          });
          p.cue(good / o.n);
          road();
        } else {
          glass.word(w / 2, h * 0.5, 'Nog een keer.');
          p.oops();
        }
      }
      inside = 0;
      i = now;
      sfx('homeSoft', { gain: 0.4, pitch: 0.7 });
    }
    o.air(clamp((wave(s) + 1) / 2, 0, 1), near);
    // the lower half a little darker
    const q = g.createLinearGradient(0, h * 0.42, 0, h);
    q.addColorStop(0, 'rgba(20,12,58,0)');
    q.addColorStop(0.35, 'rgba(20,12,58,.55)');
    q.addColorStop(1, 'rgba(12,7,42,.86)');
    g.fillStyle = q;
    g.fillRect(0, h * 0.42, w, h * 0.58);
    const line = new Path2D();
    for (let x = -20; x <= w + 20; x += 5) {
      const yy = mid - at(s + (x - bx) / px) * high;
      if (x < 0) line.moveTo(x, yy);
      else line.lineTo(x, yy);
    }
    if (o.sea) {
      const body = new Path2D(line);
      body.lineTo(w + 20, h + 10);
      body.lineTo(-20, h + 10);
      body.closePath();
      const c = g.createLinearGradient(0, mid - high * 1.6, 0, h);
      c.addColorStop(0, 'rgba(120,214,240,.9)');
      c.addColorStop(0.2, 'rgba(50,140,210,.86)');
      c.addColorStop(1, 'rgba(20,50,130,.9)');
      g.fillStyle = c;
      g.fill(body);
      g.strokeStyle = 'rgba(255,255,255,.35)';
      g.lineWidth = 2;
      for (const k of [22, 46, 78]) {
        g.save();
        g.translate(Math.sin(t + k) * 8, k);
        g.globalAlpha = 0.5 - k * 0.005;
        g.stroke(line);
        g.restore();
      }
      g.globalAlpha = 1;
    }
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = o.color;
    g.globalAlpha = 0.16 + glow * 0.18;
    g.lineWidth = band * high * 2;
    g.stroke(line);
    g.globalAlpha = 0.34 + glow * 0.3;
    g.lineWidth = band * high * 0.9;
    g.stroke(line);
    g.globalAlpha = 1;
    g.strokeStyle = o.sea ? '#ffffff' : '#fff4da';
    g.lineWidth = 3;
    g.stroke(line);
    // little lights on the line: pick them up as you go
    const first = Math.ceil((s - 1.6) / 0.42);
    g.fillStyle = '#ffe27a';
    for (let n = Math.max(1, first); n * 0.42 < s + 3.4; n++) {
      if (sparks.has(n)) continue;
      const x = bx + (n * 0.42 - s) * px;
      const yy = mid - wave(n * 0.42) * high;
      if (Math.abs(x - bx) < 9 && near) {
        sparks.add(n);
        arc({ score: ++score });
        // going up the notes go up, and down again when she breathes out
        note(clamp(Math.round(((wave(n * 0.42) + 1) / 2) * 4), 0, 4), 0.34);
        glass.burst(x, yy, '#ffe27a', 5, 110);
        continue;
      }
      g.globalAlpha = x < bx ? 0.25 : 0.95;
      g.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * 6.283 - 1.57;
        const r = k % 2 ? 3.6 : 8;
        g.lineTo(x + Math.cos(a) * r, yy + Math.sin(a) * r);
      }
      g.fill();
    }
    // where she breathes in, and where she breathes out
    g.textAlign = 'center';
    g.font = '800 20px "Baloo 2", sans-serif';
    for (let n = Math.max(0, now - 1); n < now + 3; n++)
      for (const [k, word] of [[0.1, 'In…'], [0.66, 'Uit…']] as const) {
        const at0 = (n + k) * o.slow;
        const x = bx + (at0 - s) * px;
        if (x < -40 || x > w + 40) continue;
        g.globalAlpha = clamp((x - bx) / 50 + 1, 0.1, 0.95);
        g.fillStyle = '#ffffff';
        g.strokeStyle = 'rgba(30,16,76,.8)';
        g.lineWidth = 5;
        const yy = mid + high * 1.95;
        g.strokeText(word, x, yy);
        g.fillText(word, x, yy);
      }
    g.globalAlpha = 1;
    // you
    const by = mid - y * high;
    trail.unshift(by);
    trail.length = Math.min(trail.length, 26);
    g.globalCompositeOperation = 'lighter';
    trail.forEach((ty, n) => {
      g.globalAlpha = (1 - n / 26) * 0.4;
      g.fillStyle = o.color;
      g.beginPath();
      g.arc(bx - n * 4.4, ty, 13 * (1 - n / 30), 0, 7);
      g.fill();
    });
    light = damp(light, hold ? 1 : 0, 10, dt);
    g.globalAlpha = 1;
    const ball = g.createRadialGradient(bx, by, 2, bx, by, 46 + glow * 20);
    ball.addColorStop(0, '#ffffff');
    ball.addColorStop(0.24, '#fff0c0');
    ball.addColorStop(0.5, o.color + '88');
    ball.addColorStop(1, o.color + '00');
    g.fillStyle = ball;
    g.fillRect(bx - 70, by - 70, 140, 140);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = near ? '#fffbe8' : '#d8cdf0';
    g.beginPath();
    g.arc(bx, by, 13 + light * 3, 0, 7);
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = near ? '#ffb13c' : '#8a78c0';
    g.stroke();
    glass.after(dt);
    return good >= o.n;
  });
  const got = stars.filter(Boolean).length;
  sfx('levelComplete', { gain: 0.6 });
  arc({ result: { stars: got, of: 3, text: o.done }, road: null, score: null, stars: [] });
  const off = p.tick((dt) => {
    glass.clear();
    glass.after(dt);
  });
  await p.wait(2.4);
  off();
  bot(null);
  glass.remove();
  arc({ ...useArcade.getInitialState() });
}
