/**
 * A drawing for a wall, a floor or a sky, kept in memory of our own.
 *
 * A phone that runs short of memory (or comes back from another app) may throw
 * away what is drawn in a canvas, and a wall that is painted with it turns
 * black. So the drawing is copied out of the canvas at once, looked at whether
 * it is really there, and the canvas itself is given back.
 */
import * as THREE from 'three';

type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

/** the pixels of a drawing, or null when this phone gave nothing back */
function pixels(w: number, h: number, draw: Draw): Uint8ClampedArray | null {
  let c: HTMLCanvasElement | null = null;
  try {
    c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    // this kind of canvas lives in ordinary memory, not on the graphics chip
    const g = c.getContext('2d', { willReadFrequently: true });
    if (!g) return null;
    draw(g, w, h);
    const { data } = g.getImageData(0, 0, w, h);
    return isThere(data) ? data : null;
  } catch {
    return null;
  } finally {
    // hand the memory back right away: there is only so much for all canvases together
    if (c) c.width = c.height = 0;
  }
}

/** these drawings fill their whole canvas: a see-through spot means that it is gone */
export function isThere(data: ArrayLike<number>): boolean {
  const n = data.length / 4;
  for (let k = 0; k < 9; k++) if (data[Math.floor(((n - 1) * k) / 8) * 4 + 3] < 250) return false;
  return true;
}

/** the rows of a picture from bottom to top, the way a texture wants them */
export function upsideDown(data: ArrayLike<number>, w: number, h: number): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w * 4; x++) out[(h - 1 - y) * w * 4 + x] = data[y * w * 4 + x];
  return out;
}

/** `plain` is the colour it gets when drawing does not work at all: never black */
export function ownTexture(w: number, h: number, draw: Draw, plain: string): THREE.DataTexture {
  const data = pixels(w, h, draw) ?? pixels(w, h, draw);
  let own: Uint8Array<ArrayBuffer>;
  if (data) own = upsideDown(data, w, h);
  else {
    const c = new THREE.Color(plain).convertLinearToSRGB();
    own = new Uint8Array(w * h * 4);
    for (let i = 0; i < own.length; i += 4) own.set([c.r * 255, c.g * 255, c.b * 255, 255], i);
  }
  const t = new THREE.DataTexture(own, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
