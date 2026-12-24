/** Small looping preview for the Color Sort card: a little level that solves itself, each time in another material. */
import { useRef } from 'react';
import { usePreview, type PreviewDraw } from '../../ui/previewLoop';
import { Sort, type TubeDef } from './logic';
import type { Material } from './materials';
import { SortView } from './view';

/** three short jumbles with the way to solve them */
const FILMS: { material: Material; tubes: number[][]; way: [number, number][] }[] = [
  {
    material: 'sand',
    tubes: [[0, 2, 2], [6, 0, 6], [2, 6, 0], [], []],
    way: [
      [2, 3],
      [1, 4],
      [1, 3],
      [1, 2],
      [2, 4],
      [0, 2],
      [0, 3],
    ],
  },
  {
    material: 'pearl',
    tubes: [[8, 5, 9], [5, 9, 8], [9, 8, 5], [], []],
    way: [
      [0, 3],
      [2, 4],
      [0, 4],
      [1, 0],
      [1, 3],
      [1, 4],
      [2, 0],
      [2, 3],
    ],
  },
  {
    material: 'syrup',
    tubes: [[3, 1, 9], [9, 3, 3], [1, 1, 9], [], []],
    way: [
      [0, 3],
      [2, 3],
      [0, 2],
      [1, 0],
      [1, 3],
    ],
  },
];

function film(): PreviewDraw {
  let n = 0;
  let view: SortView | null = null;
  let size = '';
  let step = 0;
  let next = 0;
  let last = 0;
  let over = false;
  const start = () => {
    const f = FILMS[n];
    const tubes: TubeDef[] = f.tubes.map((units) => ({ units: [...units], cap: 3 }));
    view = new SortView(new Sort(tubes), f.material, { eco: true, maxW: 30, on: (e) => e.e === 'done' && (over = true) });
    size = '';
    step = 0;
    over = false;
  };
  return (c, w, h, seconds, dpr) => {
    const dt = Math.min(0.1, Math.max(0, seconds - last));
    last = seconds;
    if (!view) start();
    const v = view!;
    if (size !== `${w}|${h}|${dpr}`) {
      size = `${w}|${h}|${dpr}`;
      v.resize({ x: w * 0.09, y: h * 0.08, w: w * 0.82, h: h * 0.84 }, dpr);
      next = seconds + 0.7;
    }
    const f = FILMS[n];
    if (seconds > next && step < f.way.length) {
      const [a, b] = f.way[step++];
      const m = v.sort.pour(a, b);
      if (m) v.pour(a, b, m.n, m.color);
      next = seconds + 0.85;
      if (step === f.way.length) next += 0.9;
    } else if (seconds > next && step === f.way.length && v.calm) {
      v.finale();
      step++;
    }
    // two short steps keep the pearls round at 24 pictures a second
    v.step(dt / 2);
    v.step(dt / 2);
    v.draw(c);
    if (over) {
      n = (n + 1) % FILMS.length;
      start();
    }
  };
}

export function SortPreview() {
  const ref = useRef<HTMLCanvasElement>(null);
  const draw = useRef<PreviewDraw | null>(null);
  draw.current ??= film();
  usePreview(ref, draw.current);
  return <canvas ref={ref} className="gp-canvas" />;
}
export const PREVIEW_FILMS = FILMS;
