/** Small looping preview for the Dream Blocks card: three pieces drop in, two lines burst. */
import { useEffect, useRef } from 'react';
import { BLOCK_COLORS, blockSprite, roundRect, starSprite } from './blockArt';
import { clamp, easeOutBack } from '../../core/util';

const COLS = 9;
const ROWS = 4;
/** what is lying there already (digits are colours) */
const START = ['.........', '1......3.', '113.5.334', '66355.244'];
/** pieces: colour, cells, when */
const DROPS: { c: number; t: number; cells: [number, number][] }[] = [
  { c: 0, t: 0.7, cells: [[3, 2], [3, 1], [4, 1]] },
  { c: 5, t: 1.5, cells: [[5, 3], [5, 2], [5, 1], [6, 1]] },
  { c: 2, t: 2.3, cells: [[8, 1], [8, 2], [8, 3], [6, 0]] },
];
const BURST = 2.75;
const LOOP = 5.4;

export function BlocksPreview() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const c = cv.getContext('2d')!;
    let raf = 0;
    let w = 0;
    let h = 0;
    let dpr = 1;
    const t0 = performance.now();
    const resize = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width;
      h = r.height;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden || cv.offsetParent === null || !w) return;
      const t = ((now - t0) / 1000) % LOOP;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      const s = Math.max(w / COLS, h / (ROWS + 0.2));
      const ox = (w - s * COLS) / 2;
      const oy = h - s * ROWS + s * 0.08;
      const fade = t > LOOP - 0.4 ? (LOOP - t) / 0.4 : Math.min(1, t / 0.3);
      for (let y = -1; y < ROWS; y++)
        for (let x = 0; x < COLS; x++) {
          roundRect(c, ox + x * s + s * 0.05, oy + y * s + s * 0.05, s * 0.9, s * 0.9, s * 0.22);
          c.fillStyle = 'rgba(38,24,96,0.28)';
          c.fill();
        }
      const put = (x: number, y: number, col: number, k = 1, dy = 0) => {
        const burst = y >= 2 ? t - BURST - x * 0.045 : -1;
        let q = k;
        if (burst > 0) q = burst < 0.1 ? 1 + burst * 2.4 : Math.max(0, 1.24 * (1 - (burst - 0.1) / 0.16));
        if (q > 0.01) {
          const z = s * q;
          c.globalAlpha = fade;
          c.drawImage(blockSprite(col, s * dpr), ox + (x + 0.5) * s - z / 2, oy + (y + 0.5) * s - z / 2 + dy, z, z);
        }
        if (burst > 0.08 && burst < 0.6) {
          const u = (burst - 0.08) / 0.52;
          for (let i = 0; i < 3; i++) {
            const a = i * 2.1 + x + y;
            const r = s * (0.2 + u * 1.3);
            const z = s * 0.62 * (1 - u);
            c.globalAlpha = 1 - u;
            c.drawImage(starSprite(BLOCK_COLORS[col].base, 40), ox + (x + 0.5) * s + Math.cos(a) * r - z / 2, oy + (y + 0.5) * s + Math.sin(a) * r - z / 2, z, z);
          }
        }
      };
      START.forEach((row, y) => row.split('').forEach((ch, x) => ch !== '.' && put(x, y, Number(ch))));
      for (const d of DROPS) {
        const u = clamp((t - d.t) / 0.34, 0, 1);
        if (u <= 0) continue;
        const e = easeOutBack(u, 1.5);
        for (const [x, y] of d.cells) put(x, y, d.c, 0.8 + 0.2 * Math.min(1, e), (e - 1) * s * 2.6);
      }
      c.globalAlpha = 1;
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);
  return <canvas ref={ref} className="gp-canvas" />;
}
