/** Small looping preview for the Dudley Jump card: he hops from roof to roof, up to the Clock Tower. */
import { useEffect, useRef, useState } from 'react';
import { usePlayerLook } from '../../app/nav';
import type { CatLook } from '../../cat/CatRig';
import { getImage } from '../../core/imageCache';
import { usePreview, type PreviewDraw } from '../../ui/previewLoop';
import { catSheet, jumpKey } from './art';
import { CARD, type Cell } from './card';
import { CAT, CAT_FRAMES, type CatFrame } from './sheet';

/** the steps: x from the middle, y upwards (in card heights), picture; after the last one it starts again */
const STEPS: [number, number, string][] = [
  [-0.5, 0, 'pad00'],
  [0.32, 0.42, 'pad01'],
  [-0.28, 0.86, 'pad10'],
  [0.55, 1.24, 'pad21'],
  [-0.1, 1.66, 'pad01'],
];
const RISE = 2.7;
/** how long he is in the air per step; the last one is the spring */
const AIR = [0.78, 0.78, 0.76, 0.78, 1.15];
const LOOP = AIR.reduce((a, b) => a + b, 0);

function scene(strip: CanvasImageSource | null, cat: CanvasImageSource | null): PreviewDraw {
  return (c, w, h, seconds) => {
    if (!strip || !cat) return;
    const round = Math.floor(seconds / LOOP);
    let t = seconds % LOOP;
    let i = 0;
    while (t > AIR[i]) t -= AIR[i++];
    const k = t / AIR[i];
    const a = STEPS[i];
    const next = i + 1 < STEPS.length ? STEPS[i + 1] : ([STEPS[0][0], RISE, ''] as const);
    const x = a[0] + (next[0] - a[0]) * (k * k * (3 - 2 * k));
    const arc = i === STEPS.length - 1 ? 0.5 : 0.34;
    const y = a[1] + (next[1] - a[1]) * k + 4 * k * (1 - k) * arc;
    // the camera follows him calmly
    const cam = round * RISE + ((seconds % LOOP) / LOOP) * RISE - 0.36;
    const mid = w / 2;
    const u = h / 230;
    const put = (q: Cell, px: number, py: number, s = 1, sx = 1) => {
      const g = q.k * u * s;
      c.save();
      c.translate(px, py);
      c.scale(sx, 1);
      c.drawImage(strip, q.x, q.y, q.w, q.h, -q.ax * g, -q.ay * g, q.w * g, q.h * g);
      c.restore();
    };
    // the Clock Tower far away, and clouds that drift down
    put(CARD.land, mid + h * 0.6, h * (0.86 + Math.sin(seconds * 0.8) * 0.01), 0.6);
    for (let n = 0; n < 6; n++) {
      const z = 0.25 + (n % 3) * 0.1;
      const cy = (((n * 0.37 + cam * z) % 1.5) + 1.5) % 1.5;
      c.globalAlpha = 0.5 + z * 0.6;
      put(CARD[n % 2 ? 'cloudA' : 'cloudB'], mid + (((n * 0.62 + 0.13) % 1) - 0.5) * w * 1.05, (cy - 0.25) * h, 0.7 + z);
    }
    c.globalAlpha = 1;
    const Y = (v: number) => h * (1 - (v - cam));
    for (let r = round - 1; r <= round + 1; r++)
      STEPS.forEach(([sx, sy, pic], n) => {
        const v = r * RISE + sy;
        const py = Y(v);
        if (py < -h * 0.3 || py > h * 1.3) return;
        const on = r === round && n === i && k < 0.3;
        const px = mid + sx * h;
        put(CARD[pic], px, py + (on ? Math.sin((k / 0.3) * Math.PI) * h * 0.02 : 0), 1.12);
        if (n === STEPS.length - 1) put(CARD[on ? 'spring1' : 'spring0'], px, py, 1.1);
        // stars on the way to the next one; he has the ones behind him
        const to = n + 1 < STEPS.length ? STEPS[n + 1] : ([STEPS[0][0], RISE] as const);
        for (const f of [0.35, 0.55, 0.75]) {
          const now = r < round || (r === round && (n < i || (n === i && k > f - 0.06)));
          if (now) continue;
          const e = f * f * (3 - 2 * f);
          const high = n === STEPS.length - 1 ? 0.5 : 0.34;
          put(CARD.twinkle, mid + (sx + (to[0] - sx) * e) * h, Y(v + (to[1] - sy) * f + 4 * f * (1 - f) * high + 0.14), 1.1, 0.4 + 0.6 * Math.abs(Math.cos(seconds * 3 + n + f * 9)));
        }
      });
    // Dudley
    const v = (next[1] - a[1]) / AIR[i] + (4 * (1 - 2 * k) * arc) / AIR[i];
    const pose: CatFrame = k < 0.09 ? 'squash' : v > 1.7 ? (i % 2 ? 'hero' : 'rise2') : v > 0.5 ? (i % 2 ? 'rise' : 'rise2') : v > -0.35 ? 'top' : Math.sin(seconds * 16) > 0 ? 'fall' : 'fall2';
    const f = CAT_FRAMES.indexOf(pose);
    const g = (CAT.unit * (CAT.x1 - CAT.x0) * u * 1.12) / CAT.w;
    c.save();
    c.translate(mid + x * h, Y(round * RISE + y));
    c.scale(next[0] < a[0] ? -1 : 1, 1);
    c.rotate(0.12 * Math.sin(k * Math.PI));
    c.drawImage(cat, (f % CAT.cols) * CAT.w, Math.floor(f / CAT.cols) * CAT.h, CAT.w, CAT.h, (-CAT.w * g) / 2, (-CAT.h * g * CAT.y1) / (CAT.y1 - CAT.y0), CAT.w * g, CAT.h * g);
    c.restore();
  };
}

async function load(look: CatLook): Promise<PreviewDraw> {
  // in an outfit with extras he is only drawn once he has jumped; until then the outfit alone will do
  const mine: CatLook = getImage(jumpKey(look)) ? look : { skin: look.skin };
  const url = getImage('jump|card');
  const strip = async () => {
    if (!url) return (await import('./cardStrip')).cardStrip();
    const im = new Image();
    im.src = url;
    await im.decode();
    return im;
  };
  const [a, b] = await Promise.all([strip(), catSheet(mine)]);
  return scene(a, b);
}
const EMPTY = scene(null, null);

export function JumpPreview() {
  const ref = useRef<HTMLCanvasElement>(null);
  const look = usePlayerLook();
  const key = jumpKey(look);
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
