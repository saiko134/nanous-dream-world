/** Sewing: lay scraps on the cloth; a full row is stitched down. It can never get stuck. */
import { useEffect, useRef } from 'react';
import { haptic, sfx } from '../core/feedback';
import { clamp, mulberry32 } from '../core/util';
import { bot } from './bot';
import { useUi } from './director';

export interface QuiltJob {
  cols: number;
  rows: number;
  cloth: 'salt' | 'blue' | 'orange' | 'linen' | 'night';
  /** the scraps in the basket: colours with a pattern */
  scraps: Scrap[];
  /** cells that have to be in a full row once */
  marks?: [x: number, y: number][];
  /** or: bands of a colour of their own, and how many rows each of them needs */
  bands?: { y: number; h: number; scrap: number; need: number }[];
  /** scraps that are there from the start (x, y, scrap) */
  lie?: [number, number, number][];
  seed?: number;
  /** golden buttons in the basket */
  gold?: number;
}
export type Scrap = [color: string, pattern: 'dots' | 'check' | 'stripes' | 'stars' | 'plain' | 'flowers'];

const SHAPES: [number, number][][] = [
  [[0, 0]],
  [[0, 0], [1, 0]],
  [[0, 0], [0, 1]],
  [[0, 0], [1, 0], [2, 0]],
  [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [1, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [0, 1]],
  [[0, 0], [1, 0], [1, 1]],
  [[0, 0], [0, 1], [1, 1]],
  [[1, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [3, 0]],
  [[0, 0], [1, 0], [2, 0], [0, 1]],
  [[0, 0], [1, 0], [2, 0], [2, 1]],
  [[1, 0], [0, 1], [1, 1], [2, 1]],
  [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]],
  [[0, 0], [1, 0], [1, 1], [2, 1]],
];
interface Piece {
  s: [number, number][];
  w: number;
  h: number;
  scrap: number;
  x: number;
  y: number;
  k: number;
  /** this part of it has a golden button */
  gold: number;
}
interface Sew {
  cells: number[];
  t: number;
  row: boolean;
}

const shade = (c: string, k: number) => {
  const n = parseInt(c.slice(1), 16);
  const f = (v: number) => clamp(Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k), 0, 255);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};
/** one scrap of cloth, a little puffy, with a stitched edge */
function tile([c, p]: Scrap, s: number) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const g = cv.getContext('2d')!;
  const m = s * 0.035;
  g.beginPath();
  g.roundRect(m, m, s - m * 2, s - m * 2, s * 0.13);
  g.clip();
  g.fillStyle = c;
  g.fillRect(0, 0, s, s);
  g.fillStyle = shade(c, 0.42);
  g.strokeStyle = shade(c, 0.34);
  if (p === 'dots') for (const [x, y] of [[0.3, 0.3], [0.7, 0.3], [0.5, 0.5], [0.3, 0.7], [0.7, 0.7]]) { g.beginPath(); g.arc(x * s, y * s, s * 0.05, 0, 7); g.fill(); }
  if (p === 'check') { g.globalAlpha = 0.5; for (const k of [0.2, 0.6]) { g.fillRect(k * s, 0, s * 0.2, s); g.fillRect(0, k * s, s, s * 0.2); } g.globalAlpha = 1; }
  if (p === 'stripes') { g.lineWidth = s * 0.08; for (let i = -1; i < 5; i++) { g.beginPath(); g.moveTo(i * s * 0.28, 0); g.lineTo(i * s * 0.28 + s, s); g.stroke(); } }
  if (p === 'stars') { g.fillStyle = '#fff6da'; for (const [x, y, r] of [[0.32, 0.34, 0.1], [0.68, 0.62, 0.12], [0.7, 0.26, 0.05], [0.3, 0.72, 0.05]]) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; const q = (i % 2 ? 0.35 : 1) * r * s; g.lineTo(x * s + Math.cos(a) * q, y * s + Math.sin(a) * q); } g.fill(); } }
  if (p === 'flowers') for (const [x, y] of [[0.33, 0.35], [0.67, 0.66]]) { for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x * s + Math.cos(i * 1.257) * s * 0.07, y * s + Math.sin(i * 1.257) * s * 0.07, s * 0.05, 0, 7); g.fill(); } g.save(); g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(x * s, y * s, s * 0.04, 0, 7); g.fill(); g.restore(); }
  // threads
  g.globalAlpha = 0.07;
  g.lineWidth = 1;
  g.strokeStyle = '#000';
  for (let i = 0; i < s; i += 3) { g.beginPath(); g.moveTo(0, i); g.lineTo(s, i); g.moveTo(i, 0); g.lineTo(i, s); g.stroke(); }
  g.globalAlpha = 1;
  const l = g.createLinearGradient(0, 0, 0, s);
  l.addColorStop(0, 'rgba(255,255,255,.34)');
  l.addColorStop(0.3, 'rgba(255,255,255,.04)');
  l.addColorStop(0.75, 'rgba(0,0,0,0)');
  l.addColorStop(1, 'rgba(20,0,40,.3)');
  g.fillStyle = l;
  g.fillRect(0, 0, s, s);
  g.strokeStyle = 'rgba(255,250,232,.85)';
  g.lineWidth = Math.max(1, s * 0.03);
  g.setLineDash([s * 0.1, s * 0.075]);
  g.beginPath();
  g.roundRect(s * 0.12, s * 0.12, s * 0.76, s * 0.76, s * 0.07);
  g.stroke();
  return cv;
}
const CLOTH = {
  salt: ['#3a5599', '#b9b6bc'],
  blue: ['#3a5599', '#31487f'],
  orange: ['#e58a2b', '#c8711d'],
  linen: ['#e9dcc2', '#dccdae'],
  night: ['#232a66', '#1d2258'],
} as const;

export function Quilt({ job, easy, onMark, onBand, onLines, onGold, onDone }: { job: QuiltJob; easy: boolean; /** so many rows at once, at this place on the screen (0 to 1) */ onLines?(n: number, x: number, y: number): void; onGold?(x: number, y: number): void; onMark?(n: number): void; onBand?(band: number, rows: number): void; onDone(): void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const cb = useRef({ easy, onMark, onBand, onLines, onGold, onDone });
  cb.current = { easy, onMark, onBand, onLines, onGold, onDone };
  useEffect(() => {
    const el = cv.current!;
    const g = el.getContext('2d')!;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const W = el.clientWidth;
    const H = el.clientHeight;
    el.width = W * dpr;
    el.height = H * dpr;
    const { cols, rows, bands } = job;
    const TOP = H < 640 ? 138 : 176;
    const trayH = H < 640 ? 104 : 142;
    const C = Math.floor(Math.min((Math.min(W, 560) - 34) / cols, (H - TOP - trayH - 34) / rows));
    const bw = C * cols;
    const bh = C * rows;
    const ox = Math.round((W - bw) / 2);
    const oy = Math.round(TOP + Math.max(0, (H - TOP - trayH - 34 - bh) / 2));
    const trayY = oy + bh + 20 + (H - oy - bh - 20) / 2 - 4;
    const tiles = job.scraps.map((s) => tile(s, C * dpr));
    const rnd = mulberry32((job.seed ?? 1) * 131 + 7);
    const grid = new Int8Array(cols * rows).fill(-1);
    job.lie?.forEach(([x, y, s]) => (grid[y * cols + x] = s));
    const goldAt = new Uint8Array(cols * rows);
    let goldLeft = job.gold ?? 0;
    let given = 0;
    const bits: { x: number; y: number; vx: number; vy: number; r: number; w: number; t: number; c: string }[] = [];
    let jolt = 0;
    const marks = new Map((job.marks ?? []).map(([x, y]) => [y * cols + x, 0]));
    const need = (bands ?? []).map(() => 0);
    const bandAt = (y: number) => bands?.findIndex((b) => y >= b.y && y < b.y + b.h) ?? -1;
    const sews: Sew[] = [];
    const sewn = new Map<number, number>();
    let held: Piece | null = null;
    let tray: (Piece | null)[] = [];
    let over = false;
    let note = 0;
    let hint: { p: Piece; x: number; y: number } | null = null;

    const fits = (s: [number, number][], scrap: number, x: number, y: number) =>
      s.every(([a, b]) => {
        const i = (y + b) * cols + x + a;
        if (x + a < 0 || y + b < 0 || x + a >= cols || y + b >= rows || grid[i] >= 0) return false;
        if (!bands) return true;
        const k = bandAt(y + b);
        return k >= 0 && bands[k].scrap === scrap && need[k] < bands[k].need;
      });
    const places = (s: [number, number][], scrap: number) => {
      const out: [number, number][] = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (fits(s, scrap, x, y)) out.push([x, y]);
      return out;
    };
    /** how good a place is: full rows first, then what nearly is one */
    const worth = (s: [number, number][], x: number, y: number) => {
      const mine = new Set(s.map(([a, b]) => (y + b) * cols + x + a));
      let score = 0;
      for (let r = 0; r < rows; r++) {
        let n = 0;
        let m = 0;
        let own = 0;
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          if (grid[i] >= 0) n++;
          if (mine.has(i)) own++;
          if (marks.get(i) === 0) m++;
        }
        if (own) score += n + own === cols ? 60 + m * 30 : ((n + own) / cols) ** 2 * own * (1 + m * 1.5);
      }
      if (!bands)
        for (let c = 0; c < cols; c++) {
          let n = 0;
          let m = 0;
          let own = 0;
          for (let r = 0; r < rows; r++) {
            const i = r * cols + c;
            if (grid[i] >= 0) n++;
            if (mine.has(i)) own++;
            if (marks.get(i) === 0) m++;
          }
          if (own) score += n + own === rows ? 60 + m * 30 : ((n + own) / rows) ** 2 * own * (1 + m * 1.5);
        }
      return score;
    };
    const fresh = (slot: number): Piece => {
      const open = bands ? bands.map((b, i) => i).filter((i) => need[i] < bands[i].need) : [];
      const scrap = bands ? bands[open[(slot + Math.floor(rnd() * 2)) % open.length]].scrap : Math.floor(rnd() * job.scraps.length);
      const all = SHAPES.filter((s) => places(s, scrap).length);
      let s = all[Math.floor(rnd() * all.length)] ?? SHAPES[0];
      // now and then the basket is kind: a scrap that finishes a row
      if (rnd() < (cb.current.easy ? 0.75 : 0.34)) {
        let best = 0;
        for (const q of all) for (const [x, y] of places(q, scrap)) {
          const v = worth(q, x, y);
          if (v >= 60 && v > best) {
            best = v;
            s = q;
          }
        }
      }
      // every so often there is a golden button on it
      given++;
      let gold = -1;
      if (goldLeft > 0 && given % 4 === 3) {
        gold = Math.floor(rnd() * s.length);
        goldLeft--;
      }
      return { gold, s, w: Math.max(...s.map((q) => q[0])) + 1, h: Math.max(...s.map((q) => q[1])) + 1, scrap, x: 0, y: 0, k: 0 };
    };
    const slotX = (i: number) => W / 2 + (i - 1) * Math.min(W / 3.15, 150);
    const fill = () => {
      // a button that goes back into the basket comes again
      for (const p of tray) if (p && p.gold >= 0) goldLeft++;
      tray = [0, 1, 2].map((i) => {
        const p = fresh(i);
        p.x = slotX(i);
        p.y = trayY + 60;
        return p;
      });
    };
    fill();
    const stuck = () => tray.every((p) => !p || !places(p.s, p.scrap).length);
    /** the scraps that lie there now make no sense any more: the basket is turned over */
    const look = () => {
      if (over) return;
      if (tray.every((p) => !p)) fill();
      else if (stuck()) {
        fill();
        note = 1.8;
        sfx('cardFlip', { gain: 0.4 });
      }
    };
    const check = () => {
      const lines: number[][] = [];
      for (let y = 0; y < rows; y++) {
        const l = Array.from({ length: cols }, (_, x) => y * cols + x);
        if (l.every((i) => grid[i] >= 0)) lines.push(l);
      }
      const across = lines.length;
      if (!bands)
        for (let x = 0; x < cols; x++) {
          const l = Array.from({ length: rows }, (_, y) => y * cols + x);
          if (l.every((i) => grid[i] >= 0)) lines.push(l);
        }
      if (!lines.length) return look();
      haptic(lines.length > 1 ? 'success' : 'medium');
      jolt = Math.min(1, 0.35 * lines.length);
      const mid = lines[0][Math.floor(lines[0].length / 2)];
      cb.current.onLines?.(lines.length, (ox + ((mid % cols) + 0.5) * C) / W, (oy + (Math.floor(mid / cols) + 0.5) * C) / H);
      lines.forEach((cells, n) => {
        sews.push({ cells, t: -n * 0.12, row: n < across });
        sfx('whoosh', { gain: 0.25, pitch: 1.5, delay: n * 0.1 });
      });
      const gone = new Set(lines.flat());
      // a golden button takes everything around it along
      for (const i of [...gone]) {
        if (!goldAt[i]) continue;
        goldAt[i] = 0;
        const x = i % cols;
        const y = Math.floor(i / cols);
        cb.current.onGold?.((ox + (x + 0.5) * C) / W, (oy + (y + 0.5) * C) / H);
        for (let b = y - 1; b <= y + 1; b++) for (let a = x - 1; a <= x + 1; a++) if (a >= 0 && b >= 0 && a < cols && b < rows && (!bands || bandAt(b) === bandAt(y))) gone.add(b * cols + a);
      }
      for (const i of gone) {
        const sc = grid[i] >= 0 ? job.scraps[grid[i]][0] : '#fff6de';
        for (let n = 0; n < 3; n++) bits.push({ x: ox + ((i % cols) + 0.5) * C, y: oy + (Math.floor(i / cols) + 0.5) * C, vx: (Math.random() - 0.5) * 330, vy: -90 - Math.random() * 230, r: Math.random() * 6, w: 4 + Math.random() * 6, t: -Math.random() * 0.3 - 0.2, c: n ? sc : '#ffe9a8' });
      }
      const was = [...gone].filter((i) => grid[i] >= 0).map((i) => [i, grid[i]] as const);
      was.forEach(([i, s]) => {
        sewn.set(i, s);
        grid[i] = -1;
      });
      let done = 0;
      for (const i of gone) if (marks.get(i) === 0) {
        marks.set(i, 0.001);
        done++;
      }
      if (done) {
        const n = [...marks.values()].filter((v) => v > 0).length;
        setTimeout(() => cb.current.onMark?.(n), 380);
        if (n === marks.size) over = true;
      }
      if (bands) {
        lines.forEach((l) => {
          const k = bandAt(Math.floor(l[0] / cols));
          need[k] = Math.min(bands[k].need, need[k] + 1);
          const n = need[k];
          setTimeout(() => cb.current.onBand?.(k, n), 380);
          if (n === bands[k].need) for (let y = bands[k].y; y < bands[k].y + bands[k].h; y++) for (let x = 0; x < cols; x++) grid[y * cols + x] = -1;
        });
        if (need.every((n, k) => n >= bands[k].need)) over = true;
        else tray = tray.map((p) => (p && bands.every((b, k) => b.scrap !== p.scrap || need[k] >= b.need) ? null : p));
      }
      setTimeout(() => sfx('pieceClick', { pitch: 1.1 }), 330);
      if (over) setTimeout(() => cb.current.onDone(), 1500);
      else look();
    };

    /* ---------------- drawing ---------------- */
    const [base, back] = CLOTH[job.cloth];
    const cloth = document.createElement('canvas');
    cloth.width = (bw + 24) * dpr;
    cloth.height = (bh + 24) * dpr;
    {
      const q = cloth.getContext('2d')!;
      q.scale(dpr, dpr);
      q.fillStyle = job.cloth === 'salt' ? back : base;
      q.beginPath();
      q.roundRect(0, 0, bw + 24, bh + 24, 14);
      q.fill();
      q.clip();
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const k = bandAt(y);
        q.fillStyle = k >= 0 ? job.scraps[bands![k].scrap][0] : (x + y) % 2 ? shade(job.cloth === 'salt' ? back : base, -0.08) : job.cloth === 'salt' ? back : base;
        q.globalAlpha = k >= 0 ? ((x + y) % 2 ? 0.34 : 0.26) : 1;
        q.fillRect(12 + x * C, 12 + y * C, C, C);
      }
      q.globalAlpha = 0.06;
      q.strokeStyle = '#000';
      for (let i = 0; i < bw + bh; i += 3) { q.beginPath(); q.moveTo(0, i); q.lineTo(bw + 24, i); q.moveTo(i, 0); q.lineTo(i, bh + 24); q.stroke(); }
      if (job.cloth === 'salt') {
        // crusts of salt
        q.fillStyle = '#fff';
        for (let i = 0; i < 260; i++) { q.globalAlpha = 0.1 + rnd() * 0.22; q.beginPath(); q.arc(rnd() * (bw + 24), rnd() * (bh + 24), 1 + rnd() * 5, 0, 7); q.fill(); }
      }
      if (job.cloth === 'night') {
        q.fillStyle = '#fff';
        for (let i = 0; i < 90; i++) { q.globalAlpha = 0.15 + rnd() * 0.5; q.beginPath(); q.arc(rnd() * (bw + 24), rnd() * (bh + 24), 0.5 + rnd() * 1.1, 0, 7); q.fill(); }
      }
      q.globalAlpha = 1;
      q.strokeStyle = job.cloth === 'linen' ? '#b08d5a' : 'rgba(255,250,232,.85)';
      q.lineWidth = 2;
      q.setLineDash([8, 6]);
      q.beginPath();
      q.roundRect(5, 5, bw + 14, bh + 14, 9);
      q.stroke();
    }
    const mark = (i: number, k: number, t: number) => {
      const x = ox + (i % cols) * C;
      const y = oy + Math.floor(i / cols) * C;
      const cx = x + C / 2;
      const cy = y + C / 2;
      if (job.cloth === 'salt') {
        // washed: the blue comes through, with its little white stitches
        if (!k) {
          g.strokeStyle = 'rgba(58,85,153,.55)';
          g.lineWidth = 2;
          g.setLineDash([4, 4]);
          g.strokeRect(x + 3, y + 3, C - 6, C - 6);
          g.setLineDash([]);
          return;
        }
        g.globalAlpha = k;
        g.fillStyle = base;
        g.fillRect(x, y, C, C);
        g.fillStyle = '#eef3ff';
        for (const [a, b] of [[0.28, 0.3], [0.7, 0.42], [0.42, 0.74]]) { g.save(); g.translate(x + a * C, y + b * C); g.rotate(a * 9); g.fillRect(-C * 0.08, -1, C * 0.16, 2); g.fillRect(-1, -C * 0.08, 2, C * 0.16); g.restore(); }
        g.globalAlpha = 1;
        return;
      }
      if (job.cloth === 'night') {
        if (k >= 1) return;
        const r = C * (0.3 + Math.sin(t * 3 + i) * 0.025) * (1 - k * 0.5);
        if (k) {
          // there it goes
          const far = k * k * C * 6;
          const q = g.createLinearGradient(cx, cy, cx + far, cy + far * 0.6);
          q.addColorStop(0, 'rgba(255,236,170,0)');
          q.addColorStop(1, 'rgba(255,236,170,.9)');
          g.strokeStyle = q;
          g.lineWidth = r * 0.9;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(cx + far * 0.3, cy + far * 0.18);
          g.lineTo(cx + far, cy + far * 0.6);
          g.stroke();
        }
        g.save();
        g.shadowColor = '#ffe08a';
        g.shadowBlur = 12 * dpr;
        g.fillStyle = '#ffdf7a';
        g.translate(cx + k * k * C * 6, cy + k * k * C * 3.6);
        g.rotate(k * 5 + Math.sin(t + i) * 0.14 - Math.PI / 2);
        g.beginPath();
        for (let n = 0; n < 10; n++) { const a = (n / 10) * 6.283; const q = n % 2 ? r * 0.52 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
        g.closePath();
        g.fill();
        g.lineJoin = 'round';
        g.lineWidth = 3;
        g.strokeStyle = '#fff3c8';
        g.shadowBlur = 0;
        g.stroke();
        g.restore();
        return;
      }
      // a hole with frayed edges, or the cross that closes it
      const r = C * 0.3 * (1 - k * 0.55);
      if (k < 1) {
        g.globalAlpha = 1 - k;
        g.fillStyle = '#140d2c';
        g.beginPath();
        g.ellipse(cx, cy, r, r * 0.8, 0.3, 0, 7);
        g.fill();
        g.strokeStyle = shade(base, 0.5);
        g.lineWidth = 2;
        for (let n = 0; n < 11; n++) { const a = n * 0.571; g.beginPath(); g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8); g.lineTo(cx + Math.cos(a + 0.25) * r * (n % 2 ? 0.62 : 0.72), cy + Math.sin(a + 0.25) * r * 0.55); g.stroke(); }
      }
      g.globalAlpha = k;
      g.strokeStyle = '#fff6de';
      g.lineWidth = Math.max(3, C * 0.09);
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(cx - C * 0.2, cy - C * 0.2);
      g.lineTo(cx + C * 0.2, cy + C * 0.2);
      g.moveTo(cx + C * 0.2, cy - C * 0.2);
      g.lineTo(cx - C * 0.2, cy + C * 0.2);
      g.stroke();
      g.globalAlpha = 1;
    };
    const needle = (x: number, y: number, a: number) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.shadowColor = 'rgba(20,8,40,.5)';
      g.shadowBlur = 6 * dpr;
      g.shadowOffsetY = 4 * dpr;
      g.fillStyle = '#f4f6ff';
      g.beginPath();
      g.moveTo(C * 0.9, 0);
      g.quadraticCurveTo(0, -5, -C * 0.55, -4);
      g.quadraticCurveTo(-C * 0.7, 0, -C * 0.55, 4);
      g.quadraticCurveTo(0, 5, C * 0.9, 0);
      g.fill();
      g.restore();
      g.fillStyle = '#7f8ab8';
      g.beginPath();
      g.ellipse(x - Math.cos(a) * C * 0.42, y - Math.sin(a) * C * 0.42, 5, 1.7, a, 0, 7);
      g.fill();
    };
    const knob = (x: number, y: number, r: number, t: number) => {
      g.save();
      g.translate(x, y);
      g.shadowColor = '#ffd95a';
      g.shadowBlur = (8 + Math.sin(t * 5) * 4) * dpr;
      const q = g.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r);
      q.addColorStop(0, '#fff8cf');
      q.addColorStop(0.5, '#ffd03c');
      q.addColorStop(1, '#e08a12');
      g.fillStyle = q;
      g.beginPath();
      g.arc(0, 0, r, 0, 7);
      g.fill();
      g.shadowBlur = 0;
      g.strokeStyle = '#fff3c0';
      g.lineWidth = r * 0.14;
      g.beginPath();
      g.arc(0, 0, r * 0.74, 0, 7);
      g.stroke();
      g.fillStyle = '#8a4a10';
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        g.beginPath();
        g.arc(a * r * 0.23, b * r * 0.23, r * 0.12, 0, 7);
        g.fill();
      }
      g.restore();
    };
    const size = (p: Piece) => C * (0.56 + p.k * 0.44);
    const drawPiece = (p: Piece, t = 0) => {
      const s = size(p);
      const x0 = p.x - (p.w * s) / 2;
      const y0 = p.y - (p.h * s) / 2;
      g.shadowColor = 'rgba(16,6,40,.55)';
      g.shadowBlur = (5 + p.k * 12) * dpr;
      g.shadowOffsetY = (3 + p.k * 8) * dpr;
      for (const [a, b] of p.s) g.drawImage(tiles[p.scrap], x0 + a * s, y0 + b * s, s, s);
      g.shadowColor = 'transparent';
      for (const [a, b] of p.s) g.drawImage(tiles[p.scrap], x0 + a * s, y0 + b * s, s, s);
      const k = p.s[p.gold];
      if (k) knob(x0 + (k[0] + 0.5) * s, y0 + (k[1] + 0.5) * s, s * 0.33, t);
    };
    /** where the held scrap would land */
    const goal = (p: Piece): [number, number] | null => {
      const fx = (p.x - (p.w * C) / 2 - ox) / C;
      const fy = (p.y - (p.h * C) / 2 - oy) / C;
      let best: [number, number] | null = null;
      let near = 1.15;
      for (const [x, y] of places(p.s, p.scrap)) {
        const far = Math.hypot(x - fx, y - fy);
        if (far < near) {
          near = far;
          best = [x, y];
        }
      }
      return best;
    };
    let raf = 0;
    let last = performance.now();
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      const t = now / 1000;
      last = now;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      jolt = Math.max(0, jolt - dt * 3);
      if (jolt) g.translate(Math.sin(now / 17) * jolt * 5, Math.cos(now / 13) * jolt * 4);
      g.save();
      g.shadowColor = 'rgba(10,4,30,.6)';
      g.shadowBlur = 20 * dpr;
      g.shadowOffsetY = 9 * dpr;
      g.drawImage(cloth, ox - 12, oy - 12, bw + 24, bh + 24);
      g.restore();
      // a finished band is a patch of its own
      bands?.forEach((b, k) => {
        if (need[k] >= b.need) for (let y = b.y; y < b.y + b.h; y++) for (let x = 0; x < cols; x++) g.drawImage(tiles[b.scrap], ox + x * C, oy + y * C, C, C);
      });
      for (const [i, k] of marks) {
        const nk = k > 0 ? Math.min(1, k + dt * 2.4) : 0;
        if (nk !== k) marks.set(i, nk);
        if (job.cloth !== 'night') mark(i, nk, t);
      }
      for (let i = 0; i < grid.length; i++) if (grid[i] >= 0) g.drawImage(tiles[grid[i]], ox + (i % cols) * C, oy + Math.floor(i / cols) * C, C, C);
      for (let i = 0; i < goldAt.length; i++) if (goldAt[i]) knob(ox + ((i % cols) + 0.5) * C, oy + (Math.floor(i / cols) + 0.5) * C, C * 0.33, t);
      if (job.cloth !== 'salt') for (const [i, k] of marks) if (job.cloth === 'night' ? k < 1 : !k) mark(i, k, t);
      // the thread runs through a full row
      for (const s of [...sews]) {
        s.t += dt * 2.2;
        const n = s.cells.length;
        const at = clamp(s.t, 0, 1) * n;
        s.cells.forEach((i, j) => {
          const sc = sewn.get(i);
          if (sc === undefined || (at > j + 0.4 && s.t > 1)) return;
          const k = clamp(1 - (s.t - 1) * 3, 0, 1);
          g.globalAlpha = k;
          g.drawImage(tiles[sc], ox + (i % cols) * C, oy + Math.floor(i / cols) * C, C, C);
          g.globalAlpha = 1;
        });
        const a = s.cells[0];
        const sx = ox + (a % cols) * C;
        const sy = oy + Math.floor(a / cols) * C;
        const fade = clamp(1.9 - s.t, 0, 1);
        g.globalAlpha = fade;
        g.strokeStyle = '#fffbe8';
        g.lineWidth = 4;
        g.lineCap = 'round';
        g.setLineDash([C * 0.26, C * 0.24]);
        g.beginPath();
        if (s.row) { g.moveTo(sx + 5, sy + C / 2); g.lineTo(sx + Math.max(5, at * C - 4), sy + C / 2); } else { g.moveTo(sx + C / 2, sy + 5); g.lineTo(sx + C / 2, sy + Math.max(5, at * C - 4)); }
        g.stroke();
        g.setLineDash([]);
        g.globalAlpha = 1;
        if (s.t > 0 && s.t < 1.15) s.row ? needle(sx + at * C, sy + C / 2, Math.sin(t * 26) * 0.16) : needle(sx + C / 2, sy + at * C, Math.PI / 2 + Math.sin(t * 26) * 0.16);
        if (s.t > 1.9) {
          sews.splice(sews.indexOf(s), 1);
          if (!sews.length) sewn.clear();
        }
      }
      if (held) {
        const q = goal(held);
        if (q) {
          const sc = job.scraps[held.scrap][0];
          for (const [a, b] of held.s) {
            g.fillStyle = shade(sc, 0.3);
            g.globalAlpha = 0.62;
            g.beginPath();
            g.roundRect(ox + (q[0] + a) * C + 2, oy + (q[1] + b) * C + 2, C - 4, C - 4, C * 0.13);
            g.fill();
          }
          g.globalAlpha = 1;
        }
      }
      if (hint) {
        g.globalAlpha = 0.45 + Math.sin(now / 130) * 0.3;
        g.fillStyle = '#fff0b0';
        for (const [a, b] of hint.p.s) g.fillRect(ox + (hint.x + a) * C + 3, oy + (hint.y + b) * C + 3, C - 6, C - 6);
        g.globalAlpha = 1;
      }
      // the basket
      const bx = Math.max(8, W / 2 - 236);
      const by = trayY - trayH / 2 + 2;
      const bl = Math.min(W - 16, 472);
      const wick = g.createLinearGradient(0, by, 0, by + trayH);
      wick.addColorStop(0, '#c9935a');
      wick.addColorStop(1, '#8a5a34');
      g.fillStyle = wick;
      g.beginPath();
      g.roundRect(bx, by, bl, trayH - 8, 20);
      g.fill();
      g.save();
      g.clip();
      g.lineWidth = 3;
      for (let b = 0; b < trayH; b += 12) for (let a = 0; a < bl; a += 26) {
        g.strokeStyle = (a / 26 + b / 12) % 2 ? 'rgba(255,222,160,.34)' : 'rgba(70,34,14,.3)';
        g.beginPath();
        g.moveTo(bx + a, by + b + 6);
        g.quadraticCurveTo(bx + a + 13, by + b + ((a / 26 + b / 12) % 2 ? 1 : 11), bx + a + 26, by + b + 6);
        g.stroke();
      }
      // a cloth in the basket
      g.fillStyle = 'rgba(255,246,226,.9)';
      g.beginPath();
      g.roundRect(bx + 10, by + 10, bl - 20, trayH - 28, 14);
      g.fill();
      g.restore();
      g.strokeStyle = 'rgba(190,80,70,.5)';
      g.setLineDash([8, 7]);
      g.lineWidth = 2;
      g.beginPath();
      g.roundRect(bx + 16, by + 16, bl - 32, trayH - 40, 10);
      g.stroke();
      g.setLineDash([]);
      tray.forEach((p, i) => {
        if (!p || p === held) return;
        p.x += (slotX(i) - p.x) * Math.min(1, dt * 14);
        p.y += (trayY - 3 - p.y) * Math.min(1, dt * 14);
        p.k += (0 - p.k) * Math.min(1, dt * 14);
        const ok = places(p.s, p.scrap).length > 0;
        g.globalAlpha = ok ? 1 : 0.4;
        if (hint?.p === p) g.globalAlpha = 0.7 + Math.sin(now / 130) * 0.3;
        drawPiece(p, t);
        g.globalAlpha = 1;
      });
      if (held) {
        held.k += (1 - held.k) * Math.min(1, dt * 20);
        drawPiece(held, t);
      }
      for (const b of [...bits]) {
        b.t += dt;
        if (b.t < 0) continue;
        if (b.t > 0.9) {
          bits.splice(bits.indexOf(b), 1);
          continue;
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vy += 620 * dt;
        g.save();
        g.translate(b.x, b.y);
        g.rotate(b.r + b.t * 7);
        g.globalAlpha = 1 - b.t / 0.9;
        g.fillStyle = b.c;
        g.fillRect(-b.w / 2, -b.w / 2, b.w, b.w * 0.8);
        g.restore();
      }
      if (note > 0) {
        note -= dt;
        g.globalAlpha = clamp(note * 2, 0, 1);
        g.font = '700 17px "Baloo 2", sans-serif';
        g.textAlign = 'center';
        g.fillStyle = '#8a3f3a';
        g.fillText('Nieuwe lapjes uit de mand', W / 2, trayY - trayH / 2 + 34);
        g.globalAlpha = 1;
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    const LIFT = () => C * 0.8 + 26;
    const pos = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };
    const down = (e: PointerEvent) => {
      if (useUi.getState().pause || over) return;
      const [x, y] = pos(e);
      if (y < trayY - trayH / 2 - 14) return;
      let near = W / 5;
      tray.forEach((p, i) => {
        const far = Math.abs(slotX(i) - x);
        if (p && far < near) {
          near = far;
          held = p;
        }
      });
      if (!held) return;
      el.setPointerCapture(e.pointerId);
      hint = null;
      sfx('cardFlip', { gain: 0.3 });
      haptic('light');
      move(e);
    };
    const move = (e: PointerEvent) => {
      if (!held) return;
      const [x, y] = pos(e);
      held.x = x;
      held.y = y - LIFT() - (held.h * C) / 2 + C / 2;
    };
    const up = () => {
      const p = held;
      held = null;
      if (!p) return;
      const q = goal(p);
      if (!q) return;
      p.s.forEach(([a, b]) => (grid[(q[1] + b) * cols + q[0] + a] = p.scrap));
      if (p.gold >= 0) goldAt[(q[1] + p.s[p.gold][1]) * cols + q[0] + p.s[p.gold][0]] = 1;
      tray[tray.indexOf(p)] = null;
      sfx('place', { gain: 0.55, pitch: 1.05 });
      haptic('soft');
      check();
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    const best = () => {
      let top = -1;
      let out: { p: Piece; x: number; y: number } | null = null;
      for (const p of tray) if (p) for (const [x, y] of places(p.s, p.scrap)) {
        const v = worth(p.s, x, y);
        if (v > top) {
          top = v;
          out = { p, x, y };
        }
      }
      return out;
    };
    useUi.setState({ hint: () => (hint = best()) });
    bot(() => {
      const b = over ? null : best();
      if (!b) return { do: 'wait' };
      const r = el.getBoundingClientRect();
      return { do: 'drag', x: r.left + slotX(tray.indexOf(b.p)), y: r.top + trayY, tx: r.left + ox + (b.x + b.p.w / 2) * C, ty: r.top + oy + (b.y + b.p.h) * C - C / 2 + LIFT() };
    });
    return () => {
      cancelAnimationFrame(raf);
      bot(null);
      useUi.setState({ hint: null });
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }, [job]);
  return <canvas ref={cv} className="ov-canvas" />;
}
