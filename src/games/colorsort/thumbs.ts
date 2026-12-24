/** A sorted shelf as a picture, for the collection and the level map. */
import { Sort } from './logic';
import { sortLevel } from './levels';
import { SortView } from './view';
import { paintScene } from './scene';
import { PH, PW, paint } from './paintArt';
import { PAINTINGS } from './paintings';
import { worldIndex } from '../../config/games';

export function sortCanvas(index: number, size = 256): HTMLCanvasElement {
  const l = sortLevel(index);
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = size;
  const c = cv.getContext('2d')!;
  // drawn as if it were a small phone, so planks and wallpaper keep their size
  const W = 220;
  const k = size / W;
  if (l.art >= 0) {
    // the painting itself, a bit larger than the picture
    const w = (size * PW) / PH;
    c.translate((size - w) / 2, 0);
    paint(c, PAINTINGS[l.art], w, 'all');
    return cv;
  }
  const view = new SortView(new Sort(l.set.map((color) => ({ units: Array<number>(l.cap).fill(color), cap: l.cap }))), l.material, { eco: true, maxW: 40 });
  view.resize({ x: 12, y: 34, w: W - 24, h: W - 46 }, k);
  c.scale(k, k);
  paintScene(c, worldIndex(index), W, W, view.where.rows, view.where.w, W - 8);
  view.draw(c);
  return cv;
}

export function sortThumb(index: number, size = 256): string {
  const c = sortCanvas(index, size);
  try {
    return c.toDataURL('image/webp', 0.88);
  } catch {
    return c.toDataURL();
  }
}
