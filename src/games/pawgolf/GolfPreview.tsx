/** Small looping preview for the Dudley Golf card: a ball of wool rolls by and every time it leaves another world behind. */
import { useEffect, useRef, useState } from 'react';
import { levelCount } from '../../config/games';
import { nextLevelIndex, useGame } from '../../core/store';
import { usePreview, type PreviewDraw } from '../../ui/previewLoop';
import { coursePic } from './pics';

const STAY = 2.9;
const ROLL = 1.25;
const LOOP = STAY + ROLL;
const WOOL = [['#ff9fc6', '#f0357f'], ['#ffe08a', '#f09a1c'], ['#a9e6ff', '#2c8ff0'], ['#c9f58a', '#3fa63a'], ['#dcc2ff', '#8a4df0']];

function wool(c: CanvasRenderingContext2D, x: number, y: number, r: number, turn: number, [light, deep]: string[]) {
  c.save();
  c.translate(x, y);
  const g = c.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r);
  g.addColorStop(0, light);
  g.addColorStop(1, deep);
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fillStyle = g;
  c.fill();
  c.clip();
  c.rotate(turn);
  c.lineWidth = r * 0.09;
  for (const [a, col] of [[0.3, 'rgba(255,255,255,.55)'], [2.3, 'rgba(90,10,60,.28)'], [4.3, 'rgba(255,255,255,.4)']] as const) {
    c.strokeStyle = col;
    for (let k = -2; k <= 2; k++) {
      c.beginPath();
      c.ellipse(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 1.15, r * (0.5 + k * 0.17), a, 0, Math.PI * 2);
      c.stroke();
    }
  }
  c.restore();
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.lineWidth = Math.max(1.5, r * 0.1);
  c.strokeStyle = '#4b1f63';
  c.stroke();
}

function scene(pics: (HTMLImageElement | null)[]): PreviewDraw {
  return (c, w, h, seconds) => {
    const n = Math.floor(seconds / LOOP);
    const t = seconds % LOOP;
    const have = pics.filter((p): p is HTMLImageElement => !!p);
    if (!have.length) return;
    const world = (k: number, age: number) => {
      const im = have[k % have.length];
      // comes a little nearer all the time
      const s = Math.max(w / im.width, h / im.height) * (1.04 + age * 0.018);
      c.drawImage(im, w / 2 - (im.width * s) / 2, h * 0.46 - im.height * s * 0.42, im.width * s, im.height * s);
    };
    world(n, t + ROLL);
    if (t < STAY || have.length < 2) return;
    const k = (t - STAY) / ROLL;
    const r = h * 0.27;
    const x = -r * 1.4 + k * (w + r * 2.8);
    const y = h * 0.5 - Math.abs(Math.sin(k * Math.PI * 2.5)) * h * 0.2;
    c.save();
    c.beginPath();
    c.rect(0, 0, Math.max(0, x), h);
    c.clip();
    world(n + 1, t - STAY);
    c.restore();
    // the thread it leaves behind
    const col = WOOL[n % WOOL.length];
    c.beginPath();
    for (let i = 0; i <= 30; i++) {
      const q = (k * i) / 30;
      const px = -r * 1.4 + q * (w + r * 2.8);
      c.lineTo(px, h * 0.5 - Math.abs(Math.sin(q * Math.PI * 2.5)) * h * 0.2 + r * 0.7);
    }
    c.lineWidth = Math.max(2, h * 0.035);
    c.lineCap = 'round';
    c.strokeStyle = col[1];
    c.stroke();
    wool(c, x, y, r, (x / r) * 0.9, col);
  };
}
const EMPTY = scene([]);

const load = async (i: number) => {
  const url = coursePic(i);
  if (!url) return null;
  const im = new Image();
  im.src = url;
  await im.decode();
  return im;
};

export function GolfPreview() {
  const ref = useRef<HTMLCanvasElement>(null);
  const first = useGame((s) => nextLevelIndex(s, 'pawgolf'));
  const [draw, setDraw] = useState<{ f: PreviewDraw }>({ f: EMPTY });
  useEffect(() => {
    let alive = true;
    // the course you are at comes first; five of them are plenty
    const all = levelCount('pawgolf');
    const list = Array.from({ length: Math.min(5, all) }, (_, k) => (first + k * 3) % all);
    const show = (im: (HTMLImageElement | null)[]) => alive && setDraw({ f: scene(im) });
    load(list[0]).then((a) => {
      show([a]);
      return Promise.all(list.slice(1).map(load)).then((rest) => show([a, ...rest]));
    }).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [first]);
  usePreview(ref, draw.f);
  return <canvas ref={ref} className="gp-canvas" />;
}
