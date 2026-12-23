/**
 * Turns a picture into an oil painting: thousands of brush strokes, big ones
 * first and small ones where there is something to see, that follow the shapes.
 * Every stroke leaves bristle marks in the wet paint, and those catch the
 * light at the end. (After Hertzmann, "Painterly rendering with curved brush
 * strokes of multiple sizes".)
 */
import { mulberry32 } from '../core/util';

const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
const ctx2 = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!;

function blurred(src: HTMLCanvasElement, r: number): Uint8ClampedArray {
  const c = canvas(src.width, src.height);
  const g = ctx2(c);
  g.filter = `blur(${r}px)`;
  g.drawImage(src, 0, 0);
  // the blur fades out at the edges of the canvas: put the picture itself below it
  g.globalCompositeOperation = 'destination-over';
  g.filter = 'none';
  g.drawImage(src, 0, 0);
  return g.getImageData(0, 0, c.width, c.height).data;
}
const lum = (d: Uint8ClampedArray, i: number) => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;

/** The direction of the brush for every spot (one per 4 pixels): along the edges, and calm where there are none. */
function flow(src: HTMLCanvasElement) {
  const W = src.width >> 2;
  const H = src.height >> 2;
  const small = canvas(W, H);
  const g = ctx2(small);
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, W, H);
  const d = blurred(small, 1);
  const xx = new Float32Array(W * H);
  const xy = new Float32Array(W * H);
  const yy = new Float32Array(W * H);
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const at = (a: number, b: number) => lum(d, ((y + b) * W + x + a) * 4);
      const gx = at(1, -1) + 2 * at(1, 0) + at(1, 1) - at(-1, -1) - 2 * at(-1, 0) - at(-1, 1);
      const gy = at(-1, 1) + 2 * at(0, 1) + at(1, 1) - at(-1, -1) - 2 * at(0, -1) - at(1, -1);
      const i = y * W + x;
      xx[i] = gx * gx;
      xy[i] = gx * gy;
      yy[i] = gy * gy;
    }
  const smooth = (a: Float32Array, r: number) => {
    // twice a running mean, across and down
    const t = new Float32Array(a.length);
    for (let n = 0; n < 2; n++) {
      for (let y = 0; y < H; y++) {
        let s = 0;
        for (let x = -r; x < W; x++) {
          if (x + r < W) s += a[y * W + Math.min(W - 1, x + r)];
          if (x - r - 1 >= 0) s -= a[y * W + x - r - 1];
          if (x >= 0) t[y * W + x] = s / (r * 2 + 1);
        }
      }
      for (let x = 0; x < W; x++) {
        let s = 0;
        for (let y = -r; y < H; y++) {
          if (y + r < H) s += t[Math.min(H - 1, y + r) * W + x];
          if (y - r - 1 >= 0) s -= t[(y - r - 1) * W + x];
          if (y >= 0) a[y * W + x] = s / (r * 2 + 1);
        }
      }
    }
  };
  for (const a of [xx, xy, yy]) smooth(a, 4);
  const ang = new Float32Array(W * H);
  for (let i = 0; i < ang.length; i++) ang[i] = 0.5 * Math.atan2(2 * xy[i], xx[i] - yy[i]) + Math.PI / 2;
  return (x: number, y: number) => ang[Math.min(H - 1, Math.max(0, y >> 2)) * W + Math.min(W - 1, Math.max(0, x >> 2))];
}

export interface OilOpts {
  /** sizes of the brushes, large to small */
  brushes?: number[];
  seed?: number;
  /** how much of the picture itself shines through at the end */
  keep?: number;
  /** how strongly the light catches the bristle marks */
  relief?: number;
}
export function oil(src: HTMLCanvasElement, { brushes = [42, 20, 10, 5.5, 3, 1.9], seed = 11, keep = 0.4, relief = 1 }: OilOpts = {}): HTMLCanvasElement {
  const W = src.width;
  const H = src.height;
  const rnd = mulberry32(seed);
  const out = canvas(W, H);
  const g = ctx2(out);
  // the height of the paint: grey is flat
  const thick = canvas(W, H);
  const t = ctx2(thick);
  t.fillStyle = '#808080';
  t.fillRect(0, 0, W, H);
  const dir = flow(src);
  g.drawImage(src, 0, 0);
  g.lineCap = t.lineCap = 'round';
  g.lineJoin = t.lineJoin = 'round';
  brushes.forEach((R, layer) => {
    const ref = blurred(src, Math.max(0.6, R * 0.35));
    const now = layer ? g.getImageData(0, 0, W, H).data : null;
    const step = Math.max(2, R * 0.85);
    const strokes: { x: number; y: number }[] = [];
    for (let y = step / 2; y < H; y += step)
      for (let x = step / 2; x < W; x += step) {
        const px = Math.min(W - 1, Math.max(0, Math.round(x + (rnd() - 0.5) * step)));
        const py = Math.min(H - 1, Math.max(0, Math.round(y + (rnd() - 0.5) * step)));
        if (now) {
          // only where the coarser brush missed something
          let e = 0;
          const q = Math.max(1, R * 0.5);
          for (const [a, b] of [
            [0, 0],
            [q, 0],
            [-q, 0],
            [0, q],
            [0, -q],
          ]) {
            const i = (Math.min(H - 1, Math.max(0, Math.round(py + b))) * W + Math.min(W - 1, Math.max(0, Math.round(px + a)))) * 4;
            e += Math.abs(now[i] - ref[i]) + Math.abs(now[i + 1] - ref[i + 1]) + Math.abs(now[i + 2] - ref[i + 2]);
          }
          if (e / 5 < [0, 26, 24, 22, 22, 26][layer]) continue;
        }
        strokes.push({ x: px, y: py });
      }
    // in any order, so no rows show
    for (let i = strokes.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [strokes[i], strokes[j]] = [strokes[j], strokes[i]];
    }
    const hairs = R > 10 ? 9 : R > 5 ? 6 : R > 3 ? 3 : 2;
    const most = R > 10 ? 7 : 6;
    for (const s of strokes) {
      const i0 = (s.y * W + s.x) * 4;
      const [r0, g0, b0] = [ref[i0], ref[i0 + 1], ref[i0 + 2]];
      // follow the shape for as long as the colour fits
      const pts: [number, number, number][] = [];
      let [x, y] = [s.x, s.y];
      let last = dir(x, y);
      if (rnd() < 0.5) last += Math.PI;
      for (let k = 0; k < most; k++) {
        let a = dir(x, y);
        if (Math.cos(a - last) < 0) a += Math.PI;
        a = last + Math.atan2(Math.sin(a - last), Math.cos(a - last)) * 0.6;
        last = a;
        pts.push([x, y, a]);
        x += Math.cos(a) * R * 0.9;
        y += Math.sin(a) * R * 0.9;
        const xi = Math.round(x);
        const yi = Math.round(y);
        if (xi < 0 || yi < 0 || xi >= W || yi >= H) break;
        const i = (yi * W + xi) * 4;
        if (k > 0 && Math.abs(ref[i] - r0) + Math.abs(ref[i + 1] - g0) + Math.abs(ref[i + 2] - b0) > 42) break;
      }
      pts.push([x, y, last]);
      const tone = (rnd() - 0.5) * (R > 10 ? 16 : 11);
      const warm = (rnd() - 0.5) * 8;
      for (let h = 0; h < hairs; h++) {
        const off = ((h + 0.5) / hairs - 0.5) * R * 1.7;
        const l = tone + (rnd() - 0.5) * 13;
        const c = `rgb(${r0 + l + warm},${g0 + l},${b0 + l - warm})`;
        const w = (R * 1.7) / hairs + (R > 5 ? 1.6 : 0.7);
        for (const q of [g, t]) {
          q.beginPath();
          pts.forEach(([px, py, a], k) => {
            const X = px - Math.sin(a) * off;
            const Y = py + Math.cos(a) * off;
            if (k) q.lineTo(X, Y);
            else q.moveTo(X, Y);
          });
          q.lineWidth = w;
        }
        g.globalAlpha = 0.9;
        g.strokeStyle = c;
        g.stroke();
        const grey = Math.round(128 + (rnd() - 0.5) * (R > 5 ? 95 : 70));
        t.globalAlpha = 0.75;
        t.strokeStyle = `rgb(${grey},${grey},${grey})`;
        t.stroke();
      }
    }
    g.globalAlpha = t.globalAlpha = 1;
  });
  // the fine things of the picture itself: eyes, stars, smiles
  g.globalAlpha = keep;
  g.drawImage(src, 0, 0);
  g.globalAlpha = 1;
  // light from the upper left over the ridges of paint, and the weave of the linen
  const hd = blurred(thick, 0.8);
  const im = g.getImageData(0, 0, W, H);
  const p = im.data;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const a = (Math.max(0, y - 1) * W + Math.max(0, x - 1)) * 4;
      const b = (Math.min(H - 1, y + 1) * W + Math.min(W - 1, x + 1)) * 4;
      const ridge = (hd[a] - hd[b]) * 0.0021 * relief;
      const weave = (Math.sin(x * 1.9) * Math.cos(y * 0.35) + Math.sin(y * 1.9) * Math.cos(x * 0.35)) * 0.008;
      const k = 1 - Math.max(-0.16, Math.min(0.16, ridge)) + weave;
      const shine = ridge < 0 ? -ridge * 60 : 0;
      p[i] = p[i] * k + shine;
      p[i + 1] = p[i + 1] * k + shine;
      p[i + 2] = p[i + 2] * k + shine;
    }
  g.putImageData(im, 0, 0);
  return out;
}
