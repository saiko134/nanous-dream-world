/** Small looping preview for the Dream Wars card: Duddley weaves between the rocks and pops them. */
import { useEffect, useRef, useState } from 'react';
import type { CatLook } from '../../cat/CatRig';
import { usePlayerLook } from '../../app/nav';
import { getImage } from '../../core/imageCache';
import { usePreview, type PreviewDraw } from '../../ui/previewLoop';
import { CARD_CELLS, CARD_SPRITES, cardStrip } from './card';
import { planeKey, planePicture } from './art';
import { PLANE } from './sheet';

const TINTS = ['#c9b6ff', '#ff9cc4', '#a9f2ff', '#a274e8', '#a274e8', '#ffffff', '#9fe86a'];
/** [sticker, x from the middle, when it comes, how big, how fast] in card heights and seconds */
const WAVES: [number, number, number, number, number][] = [
  [0, -0.52, 0.2, 0.3, 0.34],
  [3, 0.5, 1.1, 0.26, 0.36],
  [2, 0.02, 2.2, 0.3, 0.32],
  [5, -0.6, 3.3, 0.26, 0.36],
  [1, 0.55, 4.2, 0.34, 0.33],
  [3, -0.12, 5.5, 0.26, 0.36],
  [0, 0.42, 6.4, 0.3, 0.34],
];
const LOOP = 8;
const HOME = 0.52;
/** where a sticker is hit: well above the plane */
const HIT = 0.16;

function scene(strip: CanvasImageSource | null, plane: CanvasImageSource | null): PreviewDraw {
  // where Duddley has to be, and when: below every rock at the moment it bursts
  const stops = WAVES.map(([, x, at, , v]) => ({ x, t: at + (HIT + 0.2) / v }));
  const flyTo = (t: number) => {
    let a = stops[stops.length - 1];
    let b = { x: stops[0].x, t: stops[0].t + LOOP };
    a = { x: a.x, t: a.t };
    for (let i = 0; i < stops.length; i++) {
      if (t >= stops[i].t) continue;
      b = stops[i];
      a = i ? stops[i - 1] : { x: stops[stops.length - 1].x, t: stops[stops.length - 1].t - LOOP };
      break;
    }
    const k = Math.min(1, Math.max(0, (t - a.t) / Math.max(0.01, (b.t - a.t) * 0.72)));
    return { x: a.x + (b.x - a.x) * k * k * (3 - 2 * k), lean: 6 * k * (1 - k) * (b.x - a.x) };
  };
  return (c, w, h, seconds) => {
    const t = seconds % LOOP;
    const mid = w / 2;
    // stars
    c.fillStyle = '#fff';
    for (let i = 0; i < 16; i++) {
      const z = 0.4 + ((i * 7) % 10) / 14;
      const y = ((i * 0.37 + seconds * z * 0.32) % 1.1) * h;
      c.globalAlpha = 0.35 + 0.4 * z;
      c.fillRect(((i * 0.618) % 1) * w, y, 1.2, 2 + z * 7);
    }
    c.globalAlpha = 1;
    if (!strip || !plane) return;
    const me = flyTo(t);
    const px = mid + me.x * h;
    const py = h * (HOME + Math.sin(seconds * 2) * 0.012);
    // the shots stop short of what they hit
    let roof = -0.1;
    for (const [, x, at, , v] of WAVES) {
      const y = -0.2 + (t - at) * v;
      if (y > -0.2 && y < HIT && Math.abs(x - me.x) < 0.13) roof = Math.max(roof, y);
    }
    c.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const y = HOME - 0.22 - ((seconds * 1.9 + i * 0.17) % 0.68);
      if (y < roof) continue;
      for (const [width, tint] of [[h * 0.05, 'rgba(255,143,196,.45)'], [h * 0.024, '#fff']] as const) {
        c.strokeStyle = tint;
        c.lineWidth = width;
        c.beginPath();
        c.moveTo(px, y * h);
        c.lineTo(px, (y + 0.055) * h);
        c.stroke();
      }
    }
    WAVES.forEach(([kind, x, at, size, v], n) => {
      const y = -0.2 + (t - at) * v;
      if (t < at) return;
      const X = mid + x * h;
      if (y < HIT) {
        const flap = kind === 3 && Math.sin(seconds * 15) > 0 ? 4 : kind;
        const q = CARD_CELLS[flap];
        const k = (size * h) / Math.max(q.w, q.h);
        c.save();
        c.translate(X, y * h);
        c.rotate(Math.sin(seconds * 1.8 + n) * 0.25);
        c.drawImage(strip, q.x, q.y, q.w, q.h, (-q.w * k) / 2, (-q.h * k) / 2, q.w * k, q.h * k);
        c.restore();
        return;
      }
      const u = (y - HIT) / v / 0.6;
      if (u > 1) return;
      const out = 1 - (1 - u) * (1 - u);
      c.globalAlpha = 1 - u;
      c.strokeStyle = '#fff';
      c.lineWidth = h * 0.03 * (1 - u) + 0.5;
      c.beginPath();
      c.arc(X, HIT * h, h * (0.08 + out * 0.2), 0, 7);
      c.stroke();
      c.fillStyle = TINTS[kind];
      for (let i = 0; i < 8; i++) {
        const a = i * 0.785 + n;
        const r = h * (0.05 + out * (i % 2 ? 0.27 : 0.19));
        c.beginPath();
        c.arc(X + Math.cos(a) * r, HIT * h + Math.sin(a) * r + u * u * h * 0.1, h * 0.035 * (1 - u * 0.7), 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
    });
    // the plane: straight, or leaning into the turn
    const lean = Math.min(1, Math.abs(me.lean) * 1.1);
    const frame = lean > 0.66 ? 2 : lean > 0.24 ? 1 : 0;
    const s = h * 0.72;
    c.fillStyle = 'rgba(255,190,225,.75)';
    c.beginPath();
    c.ellipse(px, py + s * 0.45, s * 0.045, s * (0.1 + Math.sin(seconds * 40) * 0.02), 0, 0, 7);
    c.fill();
    c.save();
    c.translate(px, py);
    c.scale(me.lean < 0 ? -1 : 1, 1);
    c.drawImage(plane, frame * PLANE.dots, 0, PLANE.dots, PLANE.dots, -s / 2, -s / 2, s, s);
    c.restore();
  };
}

async function load(look: CatLook): Promise<PreviewDraw> {
  // in an outfit with extras he is only drawn once he has flown; until then the outfit alone will do
  const mine: CatLook = getImage(planeKey(look)) ? look : { skin: look.skin };
  const url = getImage('wars|card');
  const strip = async () => {
    if (!url) return cardStrip(await (await import('./studio')).drawSheet());
    const im = new Image();
    im.src = url;
    await im.decode();
    return im;
  };
  const [a, b] = await Promise.all([strip(), planePicture(mine)]);
  return scene(a, b);
}
const EMPTY = scene(null, null);
if (import.meta.env.DEV && CARD_CELLS.length !== CARD_SPRITES.length) console.error('Dream Wars: card strip');

export function WarsPreview() {
  const ref = useRef<HTMLCanvasElement>(null);
  const look = usePlayerLook();
  const key = planeKey(look);
  const [draw, setDraw] = useState<{ f: PreviewDraw }>({ f: EMPTY });
  useEffect(() => {
    let alive = true;
    load(look).then(
      (f) => alive && setDraw({ f }),
      () => undefined,
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  usePreview(ref, draw.f);
  return <canvas ref={ref} className="gp-canvas" />;
}
