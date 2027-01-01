/** Something torn or broken, in pieces on a table. */
import { useEffect, useRef } from 'react';
import { haptic, sfx } from '../core/feedback';
import { clamp, mulberry32 } from '../core/util';
import { bot } from './bot';
import { useUi } from './director';

const paused = () => useUi.getState().pause;

/* ---------------- a broken thing ---------------- */

export interface Picture {
  w: number;
  h: number;
  /** cut in so many pieces */
  nx: number;
  ny: number;
  draw(g: CanvasRenderingContext2D): void;
}
interface Piece {
  c: HTMLCanvasElement;
  /** the middle of it, where it belongs */
  hx: number;
  hy: number;
  x: number;
  y: number;
  r: number;
  ok: boolean;
  lift: number;
  /** quarter turns away from upright */
  q: number;
}
/** Every piece has its own ragged edge. Drag it to where it belongs. */
export function Shards({ pic, easy, seed = 1, turned = false, onPiece, onDone }: { pic: Picture; easy: boolean; seed?: number; /** some pieces lie the wrong way round: a tap turns them */ turned?: boolean; /** first: right in one go */ onPiece(n: number, x: number, y: number, first: boolean): void; onDone(): void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const cb = useRef({ onPiece, onDone, easy });
  cb.current = { onPiece, onDone, easy };
  useEffect(() => {
    const el = cv.current!;
    const g = el.getContext('2d')!;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const W = el.clientWidth;
    const H = el.clientHeight;
    el.width = W * dpr;
    el.height = H * dpr;
    const top = 128;
    const s = Math.min((W - 34) / pic.w, ((H - top) * (turned ? 0.46 : 0.5)) / pic.h, 1.5);
    const ox = (W - pic.w * s) / 2;
    const oy = top + 6;
    const rnd = mulberry32(seed * 77 + 5);
    const img = document.createElement('canvas');
    img.width = pic.w * s * dpr;
    img.height = pic.h * s * dpr;
    const ig = img.getContext('2d')!;
    ig.scale(s * dpr, s * dpr);
    pic.draw(ig);
    // corners that are shared, and edges with a little tear in them
    const { nx, ny } = pic;
    const cw = pic.w / nx;
    const ch = pic.h / ny;
    const at = (i: number, j: number) => corner[j * (nx + 1) + i];
    const corner = Array.from({ length: (nx + 1) * (ny + 1) }, (_, n) => {
      const i = n % (nx + 1);
      const j = Math.floor(n / (nx + 1));
      return { x: i * cw + (i && i < nx ? (rnd() - 0.5) * cw * 0.42 : 0), y: j * ch + (j && j < ny ? (rnd() - 0.5) * ch * 0.42 : 0) };
    });
    const torn = new Map<string, { x: number; y: number }[]>();
    const edge = (i: number, j: number, i2: number, j2: number, rim: boolean) => {
      const key = `${i},${j},${i2},${j2}`;
      let e = torn.get(key);
      if (!e) {
        const a = at(i, j);
        const b = at(i2, j2);
        e = Array.from({ length: 6 }, (_, n) => {
          const k = n / 5;
          const q = rim || n === 0 || n === 5 ? 0 : (rnd() - 0.5) * Math.min(cw, ch) * 0.16;
          const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          return { x: a.x + (b.x - a.x) * k - ((b.y - a.y) / len) * q, y: a.y + (b.y - a.y) * k + ((b.x - a.x) / len) * q };
        });
        torn.set(key, e);
      }
      return e;
    };
    const pieces: Piece[] = [];
    const outline: Path2D[] = [];
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const pts = [...edge(i, j, i + 1, j, j === 0), ...edge(i + 1, j, i + 1, j + 1, i + 1 === nx), ...[...edge(i, j + 1, i + 1, j + 1, j + 1 === ny)].reverse(), ...[...edge(i, j, i, j + 1, i === 0)].reverse()].map((q) => ({ x: q.x * s, y: q.y * s }));
        const x0 = Math.min(...pts.map((q) => q.x)) - 5;
        const y0 = Math.min(...pts.map((q) => q.y)) - 5;
        const x1 = Math.max(...pts.map((q) => q.x)) + 5;
        const y1 = Math.max(...pts.map((q) => q.y)) + 5;
        const c = document.createElement('canvas');
        c.width = (x1 - x0) * dpr;
        c.height = (y1 - y0) * dpr;
        const q = c.getContext('2d')!;
        q.scale(dpr, dpr);
        q.translate(-x0, -y0);
        const path = new Path2D();
        pts.forEach((v, n) => (n ? path.lineTo(v.x, v.y) : path.moveTo(v.x, v.y)));
        path.closePath();
        q.save();
        q.clip(path);
        q.drawImage(img, 0, 0, pic.w * s, pic.h * s);
        q.restore();
        q.lineWidth = 1.6;
        q.strokeStyle = 'rgba(255,250,235,.85)';
        q.stroke(path);
        outline.push(path);
        pieces.push({ c, hx: ox + (x0 + x1) / 2, hy: oy + (y0 + y1) / 2, x: 0, y: 0, r: 0, ok: false, lift: 0, q: 0 });
      }
    // spread out below, in another order
    const order = pieces.map((_, i) => i).sort(() => rnd() - 0.5);
    if (order.every((n, k) => n === k || pieces.length === 3)) order.splice(0, order.length, ...pieces.map((_, i) => (i + 1 + (seed % 2)) % pieces.length));
    const y0 = oy + pic.h * s + 14;
    const cols = pieces.length > 6 ? 4 : 3;
    const rows = Math.ceil(pieces.length / cols);
    order.forEach((n, k) => {
      const p = pieces[n];
      p.x = ((k % cols) + 0.5) * (W / cols) + (rnd() - 0.5) * 12;
      p.y = y0 + ((Math.floor(k / cols) + 0.5) / rows) * (H - y0 - 30);
      // never half off the table, and never under the lamp button
      const half = Math.max(p.c.width, p.c.height) / dpr / 2;
      p.x = clamp(p.x, half * 0.9 + 4, W - half * 0.9 - 4);
      p.y = clamp(p.y, y0 + 20, H - half * 0.9 - 4);
      if (p.x + half > W - 62 && p.y + half > H - 78) p.x = W - 66 - half;
      p.q = turned && rnd() < 0.55 ? 1 + Math.floor(rnd() * 3) : 0;
      p.r = p.q * (Math.PI / 2) + (rnd() - 0.5) * 0.3;
    });
    let held: Piece | null = null;
    let dx = 0;
    let dy = 0;
    let have = 0;
    let wrong: Piece | null = null;
    let t0 = 0;
    let moved = 0;
    let shine = -1;
    const sparks: { x: number; y: number; vx: number; vy: number; t: number }[] = [];
    let hint: Piece | null = null;
    let raf = 0;
    let last = performance.now();
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      // a wooden table under a lamp
      const wood = g.createRadialGradient(W / 2, H * 0.3, 40, W / 2, H * 0.42, H * 0.75);
      wood.addColorStop(0, '#c98d55');
      wood.addColorStop(0.55, '#955f39');
      wood.addColorStop(1, '#4a2c26');
      g.fillStyle = wood;
      g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(50,22,16,.3)';
      g.lineWidth = 2;
      for (let y = 40; y < H; y += 74) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(W, y);
        for (let k = 0; k < 3; k++) {
          g.moveTo(((y * 7 + k * 190) % (W + 80)) - 80, y + 18 + k * 17);
          g.quadraticCurveTo(((y * 7 + k * 190) % (W + 80)) - 20, y + 12 + k * 17, ((y * 7 + k * 190) % (W + 80)) + 50, y + 20 + k * 17);
        }
        g.stroke();
      }
      g.fillStyle = 'rgba(40,20,40,.42)';
      g.beginPath();
      g.roundRect(ox - 9, oy - 9, pic.w * s + 18, pic.h * s + 18, 12);
      g.fill();
      g.save();
      g.translate(ox, oy);
      outline.forEach((o, i) => {
        if (pieces[i].ok) return;
        g.globalAlpha = hint === pieces[i] ? 0.55 + Math.sin(now / 130) * 0.3 : cb.current.easy ? 0.28 : 0.1;
        g.fillStyle = '#fff2cc';
        g.fill(o);
        g.globalAlpha = 0.4;
        g.strokeStyle = '#fff2cc';
        g.lineWidth = 1.2;
        g.setLineDash([5, 5]);
        g.stroke(o);
      });
      g.restore();
      g.globalAlpha = 1;
      for (const p of [...pieces].sort((a, b) => Number(b.ok) - Number(a.ok) || Number(a === held) - Number(b === held))) {
        if (p.ok) {
          p.x += (p.hx - p.x) * Math.min(1, dt * 16);
          p.y += (p.hy - p.y) * Math.min(1, dt * 16);
        }
        if (p.ok || p === held) p.r += (p.q * (Math.PI / 2) - p.r) * Math.min(1, dt * 14);
        else if (Math.abs(p.r - p.q * (Math.PI / 2)) > 0.2) p.r += (p.q * (Math.PI / 2) - p.r) * Math.min(1, dt * 14);
        p.lift += ((p === held ? 1 : 0) - p.lift) * Math.min(1, dt * 14);
        g.save();
        g.translate(p.x, p.y - p.lift * 4);
        g.rotate(p.r);
        const k = (1 + p.lift * 0.05) / dpr;
        g.scale(k, k);
        if (!p.ok) {
          g.shadowColor = 'rgba(20,8,40,.5)';
          g.shadowBlur = (4 + p.lift * 12) * dpr;
          g.shadowOffsetY = (3 + p.lift * 6) * dpr;
        }
        g.drawImage(p.c, -p.c.width / 2, -p.c.height / 2);
        g.restore();
      }
      for (const q of [...sparks]) {
        if ((q.t += dt) > 0.7) {
          sparks.splice(sparks.indexOf(q), 1);
          continue;
        }
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.vy += 260 * dt;
        g.globalAlpha = 1 - q.t / 0.7;
        g.fillStyle = '#fff0a8';
        g.beginPath();
        g.arc(q.x, q.y, 4 * (1 - q.t), 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
      // whole again: a shine goes over it
      if (shine >= 0) {
        shine += dt * 1.3;
        g.save();
        g.beginPath();
        g.rect(ox, oy, pic.w * s, pic.h * s);
        g.clip();
        const x = ox + (shine * 1.6 - 0.4) * pic.w * s;
        const l = g.createLinearGradient(x - 60, 0, x + 60, 30);
        l.addColorStop(0, 'rgba(255,255,255,0)');
        l.addColorStop(0.5, 'rgba(255,255,255,.75)');
        l.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = l;
        g.fillRect(ox, oy, pic.w * s, pic.h * s);
        g.restore();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    const pos = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };
    const down = (e: PointerEvent) => {
      if (paused()) return;
      t0 = performance.now();
      moved = 0;
      const [x, y] = pos(e);
      let near = Math.max(46, (Math.max(cw, ch) * s) / 1.7);
      for (const p of pieces) {
        if (p.ok) continue;
        const far = Math.hypot(p.x - x, p.y - y);
        if (far < near) {
          near = far;
          held = p;
        }
      }
      if (!held) return;
      el.setPointerCapture(e.pointerId);
      dx = held.x - x;
      dy = held.y - y;
      hint = null;
      sfx('cardFlip', { gain: 0.35 });
      haptic('light');
    };
    const move = (e: PointerEvent) => {
      if (!held) return;
      const [x, y] = pos(e);
      moved = Math.max(moved, Math.hypot(x + dx - held.x, y + dy - held.y) + moved * 0.9);
      held.x = x + dx;
      held.y = y + dy;
    };
    const up = () => {
      const p = held;
      held = null;
      if (!p) return;
      if (turned && moved < 9 && performance.now() - t0 < 320) {
        p.q++;
        sfx('cardFlip', { gain: 0.5, pitch: 1.2 });
        haptic('light');
        return;
      }
      const near = Math.hypot(p.x - p.hx, p.y - p.hy) < (cb.current.easy ? 60 : 38);
      if (near && p.q % 4 === 0) {
        p.ok = true;
        cb.current.onPiece(have + 1, p.hx / W, p.hy / H, wrong !== p);
        for (let n = 0; n < 12; n++) sparks.push({ x: p.hx, y: p.hy, vx: Math.cos(n * 0.52) * 150, vy: Math.sin(n * 0.52) * 150 - 50, t: 0 });
        if (have + 1 === pieces.length) shine = 0;
        have++;
        sfx('pieceClick', { pitch: 1 + have * 0.03 });
        haptic('medium');
        if (have === pieces.length) setTimeout(() => cb.current.onDone(), 1300);
      } else {
        if (Math.hypot(p.x - p.hx, p.y - p.hy) < 60 || (p.y < y0 && p.x > ox && p.x < ox + pic.w * s)) {
          wrong = p;
          sfx('homeNope', { gain: 0.25 });
        }
        p.x = clamp(p.x, 26, W - 26);
        p.y = clamp(p.y, top, H - 26);
        if (p.x > W - 74 && p.y > H - 84) p.y = H - 92;
      }
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    useUi.setState({ hint: () => (hint = pieces.find((p) => !p.ok) ?? null) });
    bot(() => {
      const q = pieces.find((n) => !n.ok);
      const r = el.getBoundingClientRect();
      if (q && q.q % 4) return { do: 'tap', x: r.left + q.x, y: r.top + q.y };
      return q ? { do: 'drag', x: r.left + q.x, y: r.top + q.y, tx: r.left + q.hx, ty: r.top + q.hy } : { do: 'wait' };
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
  }, [pic, seed]);
  return <canvas ref={cv} className="ov-canvas" />;
}
