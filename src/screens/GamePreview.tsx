/** Small looping, animated previews for the game cards. */
import { useRef } from 'react';
import type { GameId } from '../config/games';
import { drawSocket, gemSprite, spriteMargin } from '../games/jeweldreams/gemArt';
import { usePreview } from '../ui/previewLoop';
import { RoomPreview } from '../games/dreamrooms/RoomPreview';
import { WarsPreview } from '../games/dreamwars/WarsPreview';
import { BlocksPreview } from '../games/dreamblocks/BlocksPreview';
import { SortPreview } from '../games/colorsort/SortPreview';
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

// the jewels arrive in waves: outline, body, highlight
const CELLS = HEART.flatMap((row, y) => row.split('').flatMap((ch, x) => (ch === '.' ? [] : [{ x, y, ch }]))).sort((a, b) => a.ch.localeCompare(b.ch) || a.y - b.y || a.x - b.x);
const LOOP = 6.2;

/** the empty sockets never change, so they are painted once per size */
let sockets: { key: string; img: HTMLCanvasElement } | null = null;
function socketLayer(w: number, h: number, dpr: number, s: number, ox: number, oy: number) {
  const key = `${w}|${h}|${dpr}`;
  if (sockets?.key === key) return sockets.img;
  const img = document.createElement('canvas');
  img.width = Math.round(w * dpr);
  img.height = Math.round(h * dpr);
  const g = img.getContext('2d')!;
  g.scale(dpr, dpr);
  for (const cell of CELLS) drawSocket(g, ox + cell.x * s, oy + cell.y * s, s, COLORS[cell.ch], { alpha: 0.8 });
  sockets = { key, img };
  return img;
}

function drawJewels(c: CanvasRenderingContext2D, w: number, h: number, seconds: number, dpr: number) {
  const t = seconds % LOOP;
  const s = Math.min((w * 0.62) / 11, (h * 0.86) / 10);
  const ox = (w - s * 11) / 2;
  const oy = (h - s * 10) / 2 + s * 0.1;
  const fade = t > LOOP - 0.5 ? (LOOP - t) / 0.5 : 1;
  const px = s * dpr;
  const grow = 1 + (2 * spriteMargin(px)) / Math.max(4, Math.round(px)); // sprites carry a shadow margin
  c.drawImage(socketLayer(w, h, dpr, s, ox, oy), 0, 0, w, h);
  CELLS.forEach((cell, order) => {
    const start = 0.45 + order * 0.034;
    const u = Math.min(1, Math.max(0, (t - start) / 0.42));
    if (u <= 0) return;
    const fx = w / 2 + ((order % 7) - 3) * s * 0.9;
    const e = 1 - Math.pow(1 - u, 3);
    const x = fx + (ox + cell.x * s - fx) * e + s / 2;
    const y = h + s + (oy + cell.y * s - h - s) * e - Math.sin(u * Math.PI) * s * 2.2 + s / 2;
    const after = t - start - 0.42;
    const z = s * grow * (u < 1 ? 0.85 + 0.15 * e : 1 + Math.max(0, 0.18 - after * 1.2));
    const color = COLORS[cell.ch];
    c.globalAlpha = fade;
    c.drawImage(gemSprite(color, px), x - z / 2, y - z / 2, z, z);
    const glow = u < 1 ? 0.3 : 1 - after * 3;
    if (glow > 0) {
      c.globalAlpha = fade * glow;
      c.drawImage(gemSprite(color, px, 1), x - z / 2, y - z / 2, z, z);
    }
  });
  c.globalAlpha = 1;
  // shine sweep when the picture is complete
  const done = 0.87 + CELLS.length * 0.034;
  if (t > done && t < done + 0.9) {
    const gx = -w * 0.3 + ((t - done) / 0.9) * w * 1.6;
    const g = c.createLinearGradient(gx - 40, 0, gx + 40, h);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over';
  }
}

function JewelPreview() {
  const ref = useRef<HTMLCanvasElement>(null);
  usePreview(ref, drawJewels);
  return <canvas ref={ref} className="gp-canvas" />;
}

const PREVIEWS: Record<GameId, () => React.JSX.Element> = { dreamrooms: RoomPreview, jeweldreams: JewelPreview, dreamwars: WarsPreview, colorsort: SortPreview, dreamblocks: BlocksPreview, fridgedreams: FridgePreview };

export function GamePreview({ game }: { game: GameId }) {
  const P = PREVIEWS[game];
  return (
    <div className={`game-preview gp-${game}`}>
      <P />
    </div>
  );
}
