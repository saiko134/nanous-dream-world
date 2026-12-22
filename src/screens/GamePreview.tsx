/** Small looping, animated previews for the game cards. */
import { useEffect, useRef } from 'react';
import type { GameId } from '../config/games';
import { drawGem, drawSocket } from '../games/jeweldreams/gemArt';
import { RoomPreview } from '../games/dreamrooms/RoomPreview';
import { BlocksPreview } from '../games/dreamblocks/BlocksPreview';
import { FridgePreview } from '../games/fridgedreams/FridgePreview';

const HEART = [
  '..AA...AA..',
  '.ABBA.ABBA.',
  'ABCBBABBBBA',
  'ABBBBBBBBBA',
  'ABBBBBBBBBA',
  '.ABBBBBBBA.',
  '..ABBBBBA..',
  '...ABBBA...',
  '....ABA....',
  '.....A.....',
];
const COLORS: Record<string, string> = { A: '#b8325f', B: '#f2709c', C: '#ffe1ec' };

function JewelPreview() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext('2d')!;
    let raf = 0;
    let w = 0;
    let h = 0;
    const cells: { x: number; y: number; col: string; order: number }[] = [];
    HEART.forEach((row, y) =>
      row.split('').forEach((ch, x) => {
        if (ch !== '.') cells.push({ x, y, col: COLORS[ch], order: 0 });
      }),
    );
    // place colours in waves: outline, body, highlight
    const wave = (col: string) => (col === COLORS.A ? 0 : col === COLORS.B ? 1 : 2);
    cells.sort((a, b) => wave(a.col) - wave(b.col) || a.y - b.y || a.x - b.x);
    cells.forEach((cell, i) => (cell.order = i));
    const LOOP = 6.2;
    const t0 = performance.now();
    const resize = () => {
      const r = c.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width;
      h = r.height;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(c);
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden || !c.isConnected || c.offsetParent === null) return;
      const t = ((now - t0) / 1000) % LOOP;
      ctx.clearRect(0, 0, w, h);
      const s = Math.min((w * 0.62) / 11, (h * 0.86) / 10);
      const ox = (w - s * 11) / 2;
      const oy = (h - s * 10) / 2 + s * 0.1;
      const fade = t > LOOP - 0.5 ? (LOOP - t) / 0.5 : 1;
      for (const cell of cells) drawSocket(ctx, ox + cell.x * s, oy + cell.y * s, s, cell.col, { alpha: 0.8 });
      ctx.globalAlpha = fade;
      for (const cell of cells) {
        const start = 0.45 + cell.order * 0.034;
        const u = Math.min(1, Math.max(0, (t - start) / 0.42));
        if (u <= 0) continue;
        const tx = ox + cell.x * s;
        const ty = oy + cell.y * s;
        const fx = w / 2 + ((cell.order % 7) - 3) * s * 0.9;
        const fy = h + s;
        const e = 1 - Math.pow(1 - u, 3);
        const x = fx + (tx - fx) * e;
        const y = fy + (ty - fy) * e - Math.sin(u * Math.PI) * s * 2.2;
        const sc = u < 1 ? 0.85 + 0.15 * e : 1 + Math.max(0, 0.18 - (t - start - 0.42) * 1.2);
        const glow = Math.max(0, 1 - (t - start - 0.42) * 3);
        drawGem(ctx, x + (s - s * sc) / 2, y + (s - s * sc) / 2, s * sc, cell.col, { glow: u >= 1 ? glow : 0.3, shadow: u >= 1 });
      }
      ctx.globalAlpha = 1;
      // shine sweep when the picture is complete
      const done = 0.45 + cells.length * 0.034 + 0.42;
      if (t > done && t < done + 0.9) {
        const p = (t - done) / 0.9;
        const gx = -w * 0.3 + p * w * 1.6;
        const g = ctx.createLinearGradient(gx - 40, 0, gx + 40, h);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.5, 'rgba(255,255,255,0.55)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over';
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);
  return <canvas ref={ref} className="gp-canvas" />;
}

const PREVIEWS: Record<GameId, () => React.JSX.Element> = { dreamrooms: RoomPreview, jeweldreams: JewelPreview, dreamblocks: BlocksPreview, fridgedreams: FridgePreview };

export function GamePreview({ game }: { game: GameId }) {
  const P = PREVIEWS[game];
  return (
    <div className={`game-preview gp-${game}`}>
      <P />
    </div>
  );
}
