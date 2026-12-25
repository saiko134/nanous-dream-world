/**
 * The paintings of the album, finished and in a golden frame, for a wall in
 * Dudley's house. The picture is the real one: the eight parts of the album
 * put together on one canvas, as soon as they are there.
 */
import * as THREE from 'three';
import { ALBUM, PAINTING, panelsOf, type Volume } from '../config/album';
import { ITEMS } from '../games/dreamrooms/items';
import { PAL, WOOD, tint } from '../games/dreamrooms/items/kit';
import { PI, item } from '../games/dreamrooms/items/outkit';
import type { ItemDef } from '../games/dreamrooms/itemTypes';
import { starShape, type ModelBuilder } from '../three/builder';
import { SoftMaterial } from '../three/softMaterial';
import { drawWhole, loadPanel } from '../ui/puzzle';

/* ---------------- the picture ---------------- */

/** dots per piece: enough for a big frame up close, small enough for every phone */
const DOT = 64;
const pictures = new Map<Volume, { tex: THREE.CanvasTexture; ready: Promise<void> }>();
function picture(vol: Volume) {
  const old = pictures.get(vol);
  if (old) return old;
  const cv = document.createElement('canvas');
  cv.width = PAINTING.across * DOT;
  cv.height = PAINTING.down * PAINTING.tall * DOT;
  const c = cv.getContext('2d')!;
  c.imageSmoothingQuality = 'high';
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const draw = () => {
    drawWhole(c, vol, DOT);
    tex.needsUpdate = true;
  };
  draw();
  const made = {
    tex,
    ready: Promise.all(panelsOf(vol).map((s) => loadPanel(s.id))).then((all) => {
      draw();
      // a part that did not come (no connection): the next frame that is made tries again
      if (all.some((im) => !im)) pictures.delete(vol);
    }),
  };
  pictures.set(vol, made);
  return made;
}
/** all parts of both paintings are on their canvas (for scripts/bake-pics.mjs) */
export const picturesReady = () => Promise.all(Array.from(new Set(ALBUM.map((s) => s.vol)), (v) => picture(v).ready));

/* ---------------- the frame ---------------- */

/** the picture, in metres before it is made bigger for a cat's house */
const PW = 0.94;
const PH = PW * ((PAINTING.down * PAINTING.tall) / PAINTING.across);
const RAIL = 0.13;
const FW = PW + RAIL * 2;
const FH = PH + RAIL * 2;
const TOP = 0.2;
const MID = FH / 2;

function hang(g: THREE.Group, vol: Volume) {
  const { tex } = picture(vol);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(PW + 0.02, PH + 0.02),
    // it has a little light of its own, so you can still see it at night
    new SoftMaterial({ color: '#dcd8e6', map: tex, emissive: new THREE.Color('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.12, rough: 0.9, rim: 0 }),
  );
  m.position.set(0, MID, 0.034);
  m.name = 'art';
  m.receiveShadow = true;
  g.add(m);
}

function moon(r: number): THREE.Shape {
  const s = new THREE.Shape();
  s.absarc(0, 0, r, PI * 0.28, PI * 1.72, false);
  s.absarc(r * 0.46, 0, r * 0.78, PI * 1.62, PI * 0.38, true);
  s.closePath();
  return s;
}

/** the bright edges: lighter gold on gold, otherwise a lighter shade */
const bright = (c: string) => (c === PAL.gold ? '#ffd877' : tint(c, 0.14));

/** rails, beads, corners: the same for both */
function frame(b: ModelBuilder, c: string, velvet: string, corner: (x: number, y: number, a: number) => void) {
  const dark = tint(c, -0.16);
  const pale = bright(c);
  b.box(FW - 0.04, FH - 0.04, 0.03, { y: MID, z: 0.016, color: '#3a2540', r: 0.01 });
  // outer moulding, a strip of velvet, and a thin bright edge around the picture
  for (const s of [-1, 1]) {
    b.box(FW, 0.062, 0.085, { y: MID + s * (FH / 2 - 0.031), z: 0.043, color: c, r: 0.026, seg: 3, finish: 'metal' });
    b.box(0.062, FH, 0.085, { x: s * (FW / 2 - 0.031), y: MID, z: 0.043, color: c, r: 0.026, seg: 3, finish: 'metal' });
    b.box(FW - 0.1, 0.05, 0.05, { y: MID + s * (FH / 2 - 0.082), z: 0.03, color: velvet, r: 0.012, finish: 'fabric' });
    b.box(0.05, FH - 0.1, 0.05, { x: s * (FW / 2 - 0.082), y: MID, z: 0.03, color: velvet, r: 0.012, finish: 'fabric' });
    b.box(PW + 0.05, 0.026, 0.066, { y: MID + s * (PH / 2 + 0.011), z: 0.034, color: pale, r: 0.011, finish: 'metal' });
    b.box(0.026, PH + 0.05, 0.066, { x: s * (PW / 2 + 0.011), y: MID, z: 0.034, color: pale, r: 0.011, finish: 'metal' });
  }
  // beads on the velvet
  const row = (n: number, len: number, put: (t: number) => { x: number; y: number }) => {
    for (let i = 0; i < n; i++) b.sphere(0.0125, { ...put((i / (n - 1) - 0.5) * len), z: 0.056, color: '#fff3d0', finish: 'gloss', seg: 8 });
  };
  for (const s of [-1, 1]) {
    row(13, FW - 0.34, (t) => ({ x: t, y: MID + s * (FH / 2 - 0.082) }));
    row(17, FH - 0.34, (t) => ({ x: s * (FW / 2 - 0.082), y: MID + t }));
  }
  // leaves that run from every corner along the rails
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) {
      const x = sx * (FW / 2 - 0.06);
      const y = MID + sy * (FH / 2 - 0.06);
      for (let i = 0; i < 3; i++) {
        const [far, r] = [0.1 + i * 0.075, 0.046 - i * 0.009];
        b.sphere(r, { x: x - sx * far, y: y + sy * 0.012, z: 0.08, sx: 1.5, sy: 0.62, sz: 0.5, rz: sx * sy * 0.32, color: i % 2 ? pale : c, finish: 'metal', seg: 12 });
        b.sphere(r, { x: x + sx * 0.012, y: y - sy * far, z: 0.08, sx: 0.62, sy: 1.5, sz: 0.5, rz: -sx * sy * 0.32, color: i % 2 ? pale : c, finish: 'metal', seg: 12 });
      }
      b.cyl(0.078, 0.086, 0.03, { x, y, z: 0.086, rx: PI / 2, color: dark, finish: 'metal', seg: 26 });
      b.torus(0.077, 0.013, { x, y, z: 0.1, color: pale, finish: 'metal', seg: 26 });
      corner(x, y, Math.atan2(sy, sx));
    }
  // a name plate with a paw
  b.box(0.36, 0.085, 0.03, { y: 0.036, z: 0.09, color: dark, r: 0.014, finish: 'metal' });
  b.box(0.33, 0.06, 0.03, { y: 0.036, z: 0.095, color: pale, r: 0.012, finish: 'metal' });
  b.sphere(0.014, { y: 0.03, z: 0.111, sz: 0.4, sx: 1.2, color: '#5a3478', seg: 10 });
  for (const [dx, dy] of [[-0.019, 0.046], [-0.0065, 0.053], [0.0065, 0.053], [0.019, 0.046]] as const) b.sphere(0.0062, { x: dx, y: dy, z: 0.111, sz: 0.4, color: '#5a3478', seg: 8 });
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) b.box(0.085 - i * 0.03, 0.007, 0.006, { x: s * 0.095, y: 0.045 - i * 0.018, z: 0.111, color: '#7a5598', r: 0.002 });
}

/** the golden head of a cat that looks over the edge */
function cat(b: ModelBuilder, c: string, y: number, asleep: boolean) {
  const pale = bright(c);
  const ink = '#3a2540';
  b.sphere(0.115, { y, z: 0.066, sx: 1.12, sy: 0.88, sz: 0.52, color: c, finish: 'metal', seg: 24 });
  for (const s of [-1, 1]) {
    b.cone(0.05, 0.1, { x: s * 0.075, y: y + 0.105, z: 0.055, rz: -s * 0.3, sz: 0.5, color: c, finish: 'metal', seg: 14 });
    b.cone(0.026, 0.056, { x: s * 0.073, y: y + 0.098, z: 0.079, rz: -s * 0.3, sz: 0.3, color: '#ff9fc0', finish: 'satin', seg: 10 });
    if (asleep) b.torus(0.021, 0.0045, { x: s * 0.048, y: y + 0.004, z: 0.122, rz: PI, arc: PI, color: ink, seg: 14 });
    else {
      b.sphere(0.024, { x: s * 0.047, y: y + 0.004, z: 0.115, sz: 0.4, color: '#48d38a', finish: 'gloss', seg: 14 });
      b.sphere(0.0125, { x: s * 0.047, y: y + 0.004, z: 0.1235, sx: 0.55, sy: 1.35, sz: 0.3, color: ink, seg: 10 });
    }
    b.sphere(0.017, { x: s * 0.014, y: y - 0.045, z: 0.121, sz: 0.5, color: pale, finish: 'metal', seg: 10 });
    for (const k of [-1, 0, 1]) b.box(0.05, 0.004, 0.004, { x: s * 0.082, y: y - 0.036 + k * 0.012, z: 0.118, rz: s * k * 0.2, ry: s * 0.5, color: pale, r: 0.001 });
    // two paws over the edge
    b.sphere(0.036, { x: s * 0.105, y: y - 0.082, z: 0.098, sx: 1.1, sy: 0.78, sz: 0.8, color: c, finish: 'metal', seg: 14 });
    for (const k of [-1, 1]) b.box(0.0035, 0.022, 0.006, { x: s * 0.105 + k * 0.011, y: y - 0.088, z: 0.126, color: tint(c, -0.24), r: 0.001 });
  }
  b.sphere(0.012, { y: y - 0.025, z: 0.128, sz: 0.6, sy: 0.75, color: '#ff8fb4', finish: 'gloss', seg: 10 });
}

const COLOURS = [PAL.gold, WOOD.white, '#d9a0b0', '#8c7bd6'];
const SIZE: [number, number, number] = [FW, FH + TOP, 0.13];
const PAINTINGS: Record<string, ItemDef> = {
  /** moons and stars, and somebody asleep on top */
  bigDream: item(
    "Dudley's Big Dream",
    'wood',
    SIZE,
    COLOURS,
    (b, c) => {
      frame(b, c, '#5b3a9e', (x, y, a) => {
        b.shape(starShape(0.05, 0.023), 0.016, { x, y, z: 0.104, rz: a - PI / 2, color: '#fff0b8', finish: 'metal', bevel: 0.006 });
      });
      const y = FH + 0.055;
      b.shape(moon(0.135), 0.03, { x: 0.225, y: FH + 0.075, z: -0.004, rz: 0.35, color: '#ffe39a', finish: 'metal', bevel: 0.01 });
      for (const [x, dy, r] of [[-0.21, 0.05, 0.05], [-0.31, 0.005, 0.034], [0.232, 0.085, 0.03]] as const) b.shape(starShape(r, r * 0.46), 0.022, { x, y: FH + dy, z: 0.045, rz: x, color: '#fff0b8', finish: 'metal', bevel: 0.007 });
      cat(b, c, y, true);
      // his nightcap
      b.cone(0.07, 0.13, { x: 0.012, y: y + 0.125, z: 0.075, rz: -0.35, sz: 0.7, color: '#7a5cd0', finish: 'fabric', seg: 18 });
      b.torus(0.066, 0.015, { x: -0.008, y: y + 0.076, z: 0.075, rx: PI / 2, ry: 0.3, color: '#fffaf2', finish: 'fabric', seg: 20 });
      b.sphere(0.021, { x: 0.036, y: y + 0.19, z: 0.075, color: '#fffaf2', finish: 'fabric', seg: 12 });
    },
    { mount: 'wall', post: (g) => hang(g, 1) },
  ),
  /** gems and wings, and he is wide awake */
  wildDream: item(
    "Dudley's Wildest Dream",
    'wood',
    SIZE,
    COLOURS,
    (b, c) => {
      const gems = ['#ff5f8f', '#4fc3f0', '#ffb52e', '#5fd68a'];
      frame(b, c, '#a02a5c', (x, y) => {
        const k = (x > 0 ? 1 : 0) + (y > MID ? 2 : 0);
        for (let i = 0; i < 6; i++) b.sphere(0.02, { x: x + Math.cos((i / 6) * PI * 2) * 0.046, y: y + Math.sin((i / 6) * PI * 2) * 0.046, z: 0.108, sz: 0.6, color: bright(c), finish: 'metal', seg: 10 });
        b.sphere(0.034, { x, y, z: 0.108, sz: 0.7, color: gems[k], finish: 'gloss', seg: 14 });
      });
      const y = FH + 0.055;
      // wings of golden feathers
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++)
          b.sphere(0.05, { x: s * (0.17 + i * 0.05), y: FH + 0.075 - i * 0.022, z: 0.05 + i * 0.004, sx: 0.55, sy: 1.75 - i * 0.24, sz: 0.4, rz: -s * (0.45 + i * 0.3), color: i % 2 ? bright(c) : c, finish: 'metal', seg: 14 });
      cat(b, c, y, false);
      // a little crown
      b.torus(0.046, 0.011, { y: y + 0.103, z: 0.07, rx: PI / 2, color: '#ffe39a', finish: 'metal', seg: 20 });
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 0.021;
        b.cone(0.012, 0.05, { x, y: y + 0.13 - Math.abs(i - 2) * 0.004, z: 0.1 - Math.abs(i - 2) * 0.007, color: '#ffe39a', finish: 'metal', seg: 8 });
        b.sphere(0.0085, { x, y: y + 0.158 - Math.abs(i - 2) * 0.004, z: 0.1 - Math.abs(i - 2) * 0.007, color: gems[i % 4], finish: 'gloss', seg: 8 });
      }
    },
    { mount: 'wall', post: (g) => hang(g, 2) },
  ),
};
Object.assign(ITEMS, PAINTINGS);
