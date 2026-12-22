/** Finished Jewel Dreams pictures as images (gallery, level map, paintings in the rooms). */
import { pictureOf } from './levels';
import { gemSprite, plateColour, spriteMargin } from './gemArt';

export function artCanvas(index: number, size = 256, opts: { background?: boolean } = {}): HTMLCanvasElement {
  const p = pictureOf(index);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  if (opts.background !== false) {
    const g = ctx.createLinearGradient(0, 0, size, size);
    g.addColorStop(0, '#3b2a66');
    g.addColorStop(1, '#22183f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const pad = size * 0.05;
  const cell = Math.floor(((size - pad * 2) / Math.max(p.w, p.h)) * 100) / 100;
  const ox = (size - cell * p.w) / 2;
  const oy = (size - cell * p.h) / 2;
  const px = Math.max(4, Math.round(cell));
  const m = spriteMargin(px);
  const plates = p.palette.map(plateColour);
  p.cells.forEach((k, i) => {
    if (k < 0) return;
    ctx.fillStyle = plates[k];
    ctx.fillRect(ox + (i % p.w) * cell, oy + Math.floor(i / p.w) * cell, cell + 0.4, cell + 0.4);
  });
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      const k = p.cells[y * p.w + x];
      if (k < 0) continue;
      const s = gemSprite(p.palette[k], px);
      ctx.drawImage(s, ox + x * cell - (m * cell) / px, oy + y * cell - (m * cell) / px, (s.width * cell) / px, (s.height * cell) / px);
    }
  return c;
}

export function artThumb(index: number, size = 256): string {
  const c = artCanvas(index, size);
  try {
    return c.toDataURL('image/webp', 0.9);
  } catch {
    return c.toDataURL();
  }
}
