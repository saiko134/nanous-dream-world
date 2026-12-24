/**
 * Fridge Dreams — the places without food: three cabinets at home (living
 * room, kitchen, bathroom) and four shops in the high street (toys, fashion, pets,
 * garden). One cell = 1 unit, (0,0) is the bottom-left corner inside, z = 0 the
 * front of the shelves.
 */
import { heartShape, roundRectShape, starShape } from '../../three/builder';
import { tint } from '../dreamrooms/items/kit';
import { BACK, D, MID_Z, PI, WALL, blind, boards, box, feet, look, seal, shine, sign, type Cabinet, type Look } from './cabinetParts';
import { DEPTH } from './models';
import type { OtherPlace } from './storages';
import { BROWN, GOLD, LEAF, LEAF_D, PINK, RED, disc, icon, leafShape, pawIcon, type B } from './parts';

const INK = '#2f2740';
const CANDY = ['#ff6b6b', '#ffc93c', '#4fb3f0', '#66cc7d', '#b48af0', '#ff9a4f'];

/** ten looks for every place: a different one in every world */
export const NEW_LOOKS: Record<OtherPlace, Look[]> = {
  living: [
    look('#f2b8a0', '#cf8468', '#fff6e6', '#ffe9d6', '#ff7f9f'),
    look('#c9a06a', '#93703f', '#fff3d6', '#ecdcb4', '#6fb56a'),
    look('#c3a5e6', '#8f6fbc', '#fff6ea', '#eee0f2', '#ffc93c'),
    look('#c4713f', '#8c4a24', '#ffe2ae', '#f0cf9f', '#3f9fb0'),
    look('#4a3a6e', '#2c2148', '#f3cf7a', '#d6bfa6', '#ff8fae'),
    look('#d99a62', '#a5683a', '#fff0d2', '#f1d7b0', '#4fb0a8'),
    look('#f4ead8', '#cdb592', '#d98a5a', '#f7e6d2', '#ff8fa8'),
    look('#8fcdb4', '#559a83', '#fff6e2', '#e9dcc0', '#ff9f6a'),
    look('#5f86c4', '#37598f', '#ffe9c0', '#e6d2ae', '#ffb03e'),
    look('#7a4f8f', '#4a2c5e', '#f3cf7a', '#dcbfa0', '#f3cf7a'),
  ],
  kitchen: [
    look('#ffc4d2', '#e58fa7', '#ffffff', '#fff8f2', '#7fcf9a'),
    look('#a9d99a', '#6fae62', '#ffffff', '#fbfaea', '#ff8f7a'),
    look('#bda6ee', '#8a70c8', '#ffffff', '#f8f3ff', '#ffb84a'),
    look('#ff9f6a', '#d06a38', '#fff3dc', '#fff6e4', '#3f9fb0'),
    look('#6a2f4a', '#43192c', '#f3cf7a', '#f3e2d8', '#f3cf7a'),
    look('#8fd0c8', '#54a097', '#ffffff', '#fff6e6', '#ff9f7a'),
    look('#ffd98a', '#d9a23f', '#ffffff', '#fffaf0', '#5fa8d8'),
    look('#ffb3b8', '#dc7a84', '#ffffff', '#fff4ee', '#6fbf9a'),
    look('#7fa8d8', '#4a74a8', '#ffffff', '#f3f7ff', '#ffc23e'),
    look('#3f5f58', '#24403a', '#f3cf7a', '#efe6d2', '#f3cf7a'),
  ],
  bath: [
    look('#ffe0ea', '#f3aec2', '#ffffff', '#fff2f6', '#8fd4f0'),
    look('#d6f2c4', '#93c987', '#ffffff', '#f0faea', '#ffb0c4'),
    look('#d8c8ff', '#a48fdc', '#ffffff', '#f2ecff', '#7fd8d0'),
    look('#ffd9a8', '#e6a765', '#ffffff', '#fff5e6', '#5fb8d8'),
    look('#2f5f7a', '#1b3c52', '#f3cf7a', '#d2e6ee', '#f3cf7a'),
    look('#ffffff', '#c3dbe8', '#7fc8e0', '#d9f0f8', '#ffb8cc'),
    look('#ffd3de', '#eb9fb4', '#ffffff', '#fdeef2', '#7fd0d8'),
    look('#b9e8dc', '#7fc0b0', '#ffffff', '#e6f7f1', '#ffc98a'),
    look('#a9c4f4', '#7392d2', '#ffffff', '#e4ecff', '#ffe07a'),
    look('#5a4a86', '#392c5e', '#f3cf7a', '#d8d0f0', '#f3cf7a'),
  ],
  toys: [
    look('#ff9fb8', '#e06a8a', '#ffffff', '#fff1d8', '#4fb3f0'),
    look('#7fd3a8', '#46a57a', '#ffffff', '#fff3d6', '#ff7f6a'),
    look('#b99af2', '#8566cc', '#ffffff', '#e8f4ff', '#ffc93c'),
    look('#ffb04a', '#dd8020', '#ffffff', '#e4f6f4', '#4fa3e8'),
    look('#33508f', '#1f3262', '#f3cf7a', '#dfe8fb', '#f3cf7a'),
    look('#ffd45e', '#e8a52e', '#ffffff', '#d8efff', '#ff6b6b'),
    look('#6fc4f5', '#3a92cc', '#ffffff', '#fff3cf', '#ffc93c'),
    look('#a6dc7a', '#6bae44', '#ffffff', '#fff0d8', '#ff8fb0'),
    look('#ff8f7a', '#d95c4c', '#ffffff', '#dff2ff', '#ffd23a'),
    look('#8a6ff0', '#5a40bd', '#f3cf7a', '#e2dcff', '#f3cf7a'),
  ],
  fashion: [
    look('#ffc9b8', '#ea9a86', '#ffffff', '#fff4ec', '#ff7fa8'),
    look('#cfe6c8', '#93b98c', '#f3cf7a', '#f7fbee', '#f3cf7a'),
    look('#d3b4f2', '#a07fd0', '#ffffff', '#f9f0ff', '#ff8fc0'),
    look('#e08a5a', '#ad5a30', '#fff0d6', '#fff0e2', '#fff0d6'),
    look('#2f2a44', '#1b172b', '#f3cf7a', '#efe2ea', '#f3cf7a'),
    look('#f7d3dc', '#dd9fb0', '#f3cf7a', '#fff2f2', '#f3cf7a'),
    look('#ff9fc0', '#d9668f', '#ffffff', '#ffeef4', '#ffffff'),
    look('#e8dcc8', '#bfa988', '#ffffff', '#fbf4e6', '#ff9f9a'),
    look('#4a4f78', '#2b2f52', '#f3cf7a', '#dfe0f4', '#f3cf7a'),
    look('#8f2f5f', '#581a3a', '#f3cf7a', '#f6dce6', '#f3cf7a'),
  ],
  pets: [
    look('#ffa9bf', '#e4738f', '#ffffff', '#fff4f0', '#ffc93c'),
    look('#b5dc7a', '#7fae48', '#ffffff', '#fafbe8', '#ff8a5c'),
    look('#a9b8f5', '#7587d2', '#ffffff', '#f0f3ff', '#ff9fc0'),
    look('#f0d08a', '#c79a48', '#ffffff', '#fff8e4', '#e0604a'),
    look('#5a2f6a', '#381a44', '#f3cf7a', '#ead9ee', '#ff8fae'),
    look('#ffb46a', '#e0853a', '#ffffff', '#fff2dc', '#4fb8c0'),
    look('#8fd4e8', '#4fa3c0', '#ffffff', '#eafaff', '#ff8fae'),
    look('#c9b2f0', '#977fcc', '#ffffff', '#f5f0ff', '#ffc93c'),
    look('#8fd08a', '#55a052', '#ffffff', '#f0fae6', '#ff8a5c'),
    look('#3f3858', '#251f3a', '#f3cf7a', '#d9d2ea', '#ff8fae'),
  ],
  garden: [
    look('#ffd2dc', '#e49aac', '#8fcf7a', '#e6f0cc', '#ffffff'),
    look('#e6d08a', '#b89a4c', '#ffffff', '#e4edc6', '#ff7fae'),
    look('#cbb6ee', '#9880c4', '#fff6e2', '#e6eed6', '#ffd23a'),
    look('#b8653f', '#844223', '#ffe9c0', '#e8e2ba', '#ff9f4a'),
    look('#2f5a4a', '#1b3a2e', '#f3cf7a', '#bfd4c0', '#f3cf7a'),
    look('#f5f0e2', '#c9bb98', '#7fbf6a', '#d6e6c0', '#ff8fae'),
    look('#8fc88a', '#5a9558', '#fff6e2', '#e2efcf', '#ffc93c'),
    look('#d99a68', '#a56b40', '#fff2d8', '#dfe8c4', '#ff7f7a'),
    look('#7fb8c0', '#4a858f', '#ffffff', '#dcefe6', '#ffd05c'),
    look('#5f4a8a', '#3a2b5e', '#f3cf7a', '#c8d0c0', '#f3cf7a'),
  ],
};

/* ---------------- baskets and bins ---------------- */

type Bin = NonNullable<Cabinet['bin']>;
/** a willow basket with a cloth over the edge; the front stays low, so nothing is hidden */
const basket = (cloth: string, willow = '#d6a468'): Bin => ({
  back: [tint(cloth, 0.02), tint(cloth, 0.12)],
  lip: willow,
  draw(m, b, under) {
    const cx = b.x + b.w / 2;
    const side = Math.min(b.h, 0.85);
    for (const s of [-1, 1]) m.box(0.09, side, 0.16, { x: cx + s * (b.w / 2 - 0.02), y: b.y + side / 2, z: 0.02, color: tint(willow, -0.05), r: 0.04, finish: 'satin' });
    const n = Math.round(b.w * 5);
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < n; i++)
        m.capsule(0.05, 0.1, {
          x: b.x + (b.w * (i + 0.5)) / n,
          y: b.y - under * (0.28 + r * 0.44),
          z: 0.085 + ((i + r) % 2) * 0.02,
          rz: PI / 2 + (r ? 0.3 : -0.3),
          color: (i + r) % 2 ? willow : tint(willow, 0.09),
          finish: 'satin',
        });
    // the cloth hangs over the edge in little waves
    m.box(b.w + 0.04, 0.1, 0.07, { x: cx, y: b.y + 0.03, z: 0.075, color: cloth, r: 0.03, finish: 'fabric' });
    const k = Math.round(b.w / 0.3);
    for (let i = 0; i < k; i++) m.cyl(0.13, 0.13, 0.05, { x: b.x + (b.w * (i + 0.5)) / k, y: b.y + 0.005, z: 0.09, rx: PI / 2, color: i % 2 ? cloth : tint(cloth, 0.14), finish: 'fabric', seg: 14 });
  },
});
/** a plastic bin with a see-through edge */
const tub = (color: string, mark: (m: B, x: number, y: number, z: number) => void): Bin => ({
  back: [tint(color, 0.14), tint(color, 0.26)],
  lip: color,
  draw(m, b, under) {
    const cx = b.x + b.w / 2;
    const side = Math.min(b.h, 0.8);
    for (const s of [-1, 1]) m.box(0.08, side, 0.16, { x: cx + s * (b.w / 2 - 0.02), y: b.y + side / 2, z: 0.02, color: tint(color, 0.05), r: 0.03, finish: 'gloss' });
    m.box(b.w + 0.04, 0.2, 0.05, { x: cx, y: b.y + 0.1, z: 0.05, color: tint(color, 0.2), r: 0.02, finish: 'glass' });
    mark(m, b.x + b.w - 0.24, b.y - under / 2, 0.1);
    mark(m, b.x + 0.24, b.y - under / 2, 0.1);
  },
});

/* ---------------- shared pieces ---------------- */

/** little tiles against the back wall */
function tiles(b: B, W: number, H: number, c: string, size: number, dots: string | null) {
  const nx = Math.round(W / size);
  const ny = Math.round(H / size);
  const g = tint(c, -0.1);
  for (let i = 1; i < nx; i++) b.box(0.03, H, 0.02, { x: (W * i) / nx, y: H / 2, z: BACK + 0.06, color: g, r: 0 });
  for (let i = 1; i < ny; i++) b.box(W, 0.03, 0.02, { x: W / 2, y: (H * i) / ny, z: BACK + 0.06, color: g, r: 0 });
  if (dots)
    for (let i = 0; i < nx; i++)
      for (let k = 0; k < ny; k++)
        if ((i * 3 + k * 5) % 7 === 0) b.box(W / nx - 0.05, H / ny - 0.05, 0.02, { x: (W * (i + 0.5)) / nx, y: (H * (k + 0.5)) / ny, z: BACK + 0.062, color: dots, r: 0.02 });
}
const trimOf = (L: Look) => (L.trim === '#f3cf7a' ? ('metal' as const) : ('satin' as const));
/** a flower with petals all around, looking to the front */
function bloom(b: B, x: number, y: number, z: number, r: number, c: string, heart = '#ffd84a') {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2;
    b.sphere(r * 0.48, { x: x + Math.sin(a) * r * 0.62, y: y + Math.cos(a) * r * 0.62, z, sz: 0.4, color: c, finish: 'satin', seg: 9 });
  }
  b.sphere(r * 0.38, { x, y, z: z + r * 0.18, sz: 0.6, color: heart, finish: 'satin', seg: 9 });
}
/** the head of a cat, looking to the front */
function catHead(b: B, x: number, y: number, z: number, k: number, c = INK) {
  b.sphere(0.5 * k, { x, y, z, sy: 0.88, sz: 0.2, color: c, finish: 'satin', seg: 28 });
  for (const s of [-1, 1]) {
    b.cone(0.2 * k, 0.4 * k, { x: x + s * 0.3 * k, y: y + 0.44 * k, z, sz: 0.3, rz: -s * 0.2, color: c, seg: 4 });
    b.cone(0.11 * k, 0.24 * k, { x: x + s * 0.3 * k, y: y + 0.43 * k, z: z + 0.05 * k, sz: 0.3, rz: -s * 0.2, color: PINK, seg: 4 });
    b.sphere(0.12 * k, { x: x + s * 0.2 * k, y: y + 0.05 * k, z: z + 0.085 * k, sz: 0.3, color: '#ffe27a', finish: 'gloss', seg: 14 });
    b.sphere(0.06 * k, { x: x + s * 0.2 * k, y: y + 0.05 * k, z: z + 0.12 * k, sx: 0.55, sz: 0.3, color: '#1a1424', seg: 9 });
    for (const q of [0, 1]) b.box(0.34 * k, 0.018 * k, 0.012, { x: x + s * 0.46 * k, y: y - 0.12 * k - q * 0.09 * k, z: z + 0.09 * k, rz: s * (0.12 - q * 0.24), color: '#ffffff', r: 0 });
  }
  b.sphere(0.045 * k, { x, y: y - 0.1 * k, z: z + 0.12 * k, sx: 1.4, sz: 0.5, color: PINK, seg: 9 });
}
/** a round plate in the middle of a rolled-down blind */
function plate(b: B, h: number, w: number, color: string, ring: string): [number, number] {
  const y = -h * 0.43;
  const r = Math.min(1.15, w * 0.24);
  b.cyl(r, r, 0.1, { y, z: 0.36, rx: PI / 2, color, finish: 'satin', seg: 36 });
  b.torus(r, 0.06, { y, z: 0.4, color: ring, finish: shine(ring), seg: 40 });
  return [y, r];
}

/* ---------------- the places ---------------- */

export const NEW_CABINETS: Record<OtherPlace, Cabinet> = {
  living: {
    top: WALL + 0.24,
    front: 'doors',
    lamps: '#ffe6b0',
    wood: true,
    bin: basket('#ff9f9a'),
    frame(b, W, H, L) {
      box(b, W, H, L, 'satin');
      // wallpaper with little hearts instead of planks
      const nx = Math.round(W / 0.8);
      const ny = Math.round(H / 0.8);
      for (let i = 0; i < nx; i++)
        for (let k = 0; k < ny; k++)
          if ((i + k) % 2 === 0) icon(b, k % 2 ? heartShape(0.2) : leafShape(0.26), (W * (i + 0.5)) / nx, (H * (k + 0.5)) / ny, BACK + 0.055, tint(L.inner, -0.08), { d: 0.008 });
      // a thick top board, a skirting with an inlay and tapered legs
      b.box(W + WALL * 2 + 0.44, 0.2, D + 0.36, { x: W / 2, y: H + WALL + 0.14, z: MID_Z, color: tint(L.body, 0.07), r: 0.09, seg: 3, finish: 'satin' });
      b.box(W + WALL * 2 + 0.1, 0.06, D + 0.1, { x: W / 2, y: H + WALL + 0.02, z: MID_Z, color: L.trim, r: 0.02, finish: trimOf(L) });
      const n = Math.max(5, Math.round(W / 0.7));
      for (let i = 0; i < n; i++) b.shape(starShape(0.13, 0.075, 4), 0.03, { x: ((i + 0.5) * W) / n, y: -WALL / 2 - 0.14, z: 0.1, rz: PI / 4, color: L.trim, bevel: 0.01, finish: trimOf(L) });
      for (const s of [-1, 1]) {
        b.box(0.07, H, 0.06, { x: W / 2 + s * (W / 2 + WALL / 2), y: H / 2, z: 0.1, color: L.trim, r: 0.03, finish: trimOf(L) });
        for (const y of [0.1, H - 0.1]) b.sphere(0.1, { x: W / 2 + s * (W / 2 + WALL / 2), y, z: 0.12, color: GOLD, finish: 'metal', seg: 12 });
        b.cyl(0.17, 0.09, 0.42, { x: W / 2 + s * (W / 2 - 0.2), y: -WALL - 0.38, z: -0.3, rz: s * 0.12, color: tint(L.dark, -0.1), finish: 'satin', seg: 14 });
        b.cyl(0.095, 0.095, 0.07, { x: W / 2 + s * (W / 2 - 0.175), y: -WALL - 0.56, z: -0.3, color: GOLD, finish: 'metal', seg: 14 });
      }
    },
    leaf(b, w, h, L, s) {
      const x = (-s * w) / 2;
      b.box(w - 0.03, h, 0.24, { x, z: 0.13, color: L.dark, top: L.body, r: 0.08, seg: 2, finish: 'satin' });
      // a panel of woven cane
      b.box(w * 0.74, h * 0.52, 0.05, { x, y: h * 0.17, z: 0.25, color: '#f0dcae', r: 0.05, finish: 'satin' });
      const n = Math.max(4, Math.round((w * 0.74) / 0.3));
      const k = Math.round((h * 0.52) / 0.3);
      for (let i = 1; i < n; i++) b.box(0.035, h * 0.5, 0.02, { x: x - w * 0.37 + (w * 0.74 * i) / n, y: h * 0.17, z: 0.28, color: '#cfae70', r: 0 });
      for (let i = 1; i < k; i++) b.box(w * 0.72, 0.035, 0.02, { x, y: h * 0.17 - h * 0.26 + (h * 0.52 * i) / k, z: 0.285, color: '#dabb80', r: 0 });
      b.box(w * 0.74, h * 0.25, 0.05, { x, y: -h * 0.29, z: 0.25, color: tint(L.body, 0.06), r: 0.05, finish: 'satin' });
      if (s < 0) icon(b, heartShape(0.7), x, -h * 0.28, 0.29, L.accent);
      else {
        // a little house
        b.box(0.5, 0.42, 0.05, { x, y: -h * 0.31, z: 0.3, color: L.accent, r: 0.02, finish: 'satin' });
        b.shape(starShape(0.42, 0.21, 3), 0.05, { x, y: -h * 0.31 + 0.34, z: 0.29, color: L.accent, bevel: 0.01, finish: 'satin' });
        b.box(0.14, 0.22, 0.03, { x, y: -h * 0.31 - 0.1, z: 0.34, color: '#fff6e2', r: 0.01 });
      }
      b.sphere(0.13, { x: -s * (w - 0.24), y: -h * 0.1, z: 0.35, color: GOLD, finish: 'metal', seg: 14 });
    },
  },

  kitchen: {
    top: WALL + 0.24,
    front: 'doors',
    lamps: '#fff8e0',
    bin: basket('#ff8f8a', '#e0b680'),
    frame(b, W, H, L) {
      box(b, W, H, L);
      tiles(b, W, H, L.inner, 0.62, tint(L.accent === '#f3cf7a' ? '#7fbfae' : L.accent, 0.2));
      seal(b, W, H, L);
      b.box(W + WALL * 2 + 0.36, 0.16, D + 0.3, { x: W / 2, y: H + WALL + 0.16, z: MID_Z, color: L.trim === '#f3cf7a' ? tint(L.body, 0.06) : '#ffffff', r: 0.07, seg: 3, finish: 'gloss' });
      // a rail with little hooks along the top edge: a pan, a spoon, a whisk
      const y = H + WALL / 2 + 0.1;
      b.cyl(0.035, 0.035, W * 0.92, { x: W / 2, y, z: 0.26, rz: PI / 2, color: GOLD, finish: 'metal', seg: 10 });
      for (const s of [-1, 1]) b.sphere(0.07, { x: W / 2 + s * W * 0.46, y, z: 0.26, color: GOLD, finish: 'metal', seg: 10 });
      // a plinth with a vent
      b.box(W + WALL * 2 - 0.2, 0.26, D - 0.3, { x: W / 2, y: -WALL - 0.22, z: MID_Z - 0.1, color: tint(L.dark, -0.1), r: 0.04, finish: 'satin' });
      for (let i = 0; i < 9; i++) b.box(0.05, 0.13, 0.03, { x: W / 2 - 0.5 + i * 0.125, y: -WALL / 2 - 0.15, z: 0.13, color: L.trim, r: 0.015, finish: trimOf(L) });
    },
    leaf(b, w, h, L, s) {
      const x = (-s * w) / 2;
      b.box(w - 0.03, h, 0.26, { x, z: 0.14, color: L.dark, top: L.body, r: 0.07, seg: 2, finish: 'gloss' });
      // the classic frame-and-panel door, with a window in the upper half
      for (const [y, k, c] of [
        [h * 0.24, 0.4, '#e6f6ff'],
        [-h * 0.24, 0.4, tint(L.body, -0.05)],
      ] as const) {
        b.box(w * 0.76, h * k + 0.12, 0.05, { x, y, z: 0.27, color: tint(L.body, 0.09), r: 0.03, finish: 'gloss' });
        b.box(w * 0.62, h * k - 0.14, 0.05, { x, y, z: 0.29, color: c, r: 0.03, finish: 'gloss' });
      }
      b.box(0.05, h * 0.4 - 0.12, 0.05, { x, y: h * 0.24, z: 0.31, color: tint(L.body, 0.09), r: 0.01, finish: 'gloss' });
      b.box(w * 0.62, 0.05, 0.05, { x, y: h * 0.24, z: 0.31, color: tint(L.body, 0.09), r: 0.01, finish: 'gloss' });
      if (s < 0) {
        // a chef's hat
        for (const [q, r] of [
          [-0.24, 0.2],
          [0, 0.26],
          [0.24, 0.2],
        ])
          b.sphere(r, { x: x + q, y: -h * 0.21, z: 0.32, sz: 0.25, color: '#ffffff', finish: 'satin', seg: 14 });
        b.box(0.56, 0.3, 0.08, { x, y: -h * 0.21 - 0.25, z: 0.33, color: '#ffffff', r: 0.03, finish: 'satin' });
        b.box(0.56, 0.08, 0.09, { x, y: -h * 0.21 - 0.32, z: 0.33, color: L.accent, r: 0.02, finish: shine(L.accent) });
      } else {
        // a pan with an egg
        b.cyl(0.4, 0.4, 0.08, { x: x - 0.08, y: -h * 0.23, z: 0.33, rx: PI / 2, color: INK, finish: 'satin', seg: 26 });
        b.box(0.6, 0.12, 0.07, { x: x + 0.46, y: -h * 0.23 + 0.12, z: 0.33, rz: 0.25, color: INK, r: 0.04, finish: 'satin' });
        b.sphere(0.27, { x: x - 0.1, y: -h * 0.23, z: 0.37, sz: 0.15, sx: 1.1, color: '#ffffff', finish: 'gloss', seg: 16 });
        b.sphere(0.11, { x: x - 0.08, y: -h * 0.23, z: 0.41, sz: 0.4, color: '#ffc22e', finish: 'gloss', seg: 12 });
      }
      b.capsule(0.06, 0.5, { x: -s * (w - 0.26), y: 0, z: 0.4, color: GOLD, finish: 'metal' });
    },
  },

  bath: {
    top: WALL + 0.12,
    front: 'doors',
    lamps: '#eefaff',
    bin: basket('#8fd0e8', '#f0dcb4'),
    frame(b, W, H, L) {
      box(b, W, H, L);
      tiles(b, W, H, L.inner, 0.44, tint(L.trim === '#f3cf7a' ? '#a99ae0' : L.accent, 0.16));
      seal(b, W, H, L);
      sign(b, W, H, L, (x, y, z) => {
        b.sphere(0.17, { x: x + 0.02, y: y - 0.06, z, sy: 0.7, sz: 0.4, color: '#ffd22e', finish: 'gloss', seg: 14 });
        b.sphere(0.11, { x: x - 0.09, y: y + 0.09, z: z + 0.02, sz: 0.5, color: '#ffd22e', finish: 'gloss', seg: 12 });
        b.sphere(0.055, { x: x - 0.19, y: y + 0.07, z: z + 0.03, sy: 0.55, sz: 0.5, color: '#ff8a2e', seg: 8 });
        b.sphere(0.02, { x: x - 0.11, y: y + 0.12, z: z + 0.08, color: INK, seg: 6 });
      });
      // foam on the top edge, with bubbles that float away
      for (const s of [-1, 1])
        for (const [q, dy, r] of [
          [0.1, 0, 0.23],
          [0.42, -0.03, 0.18],
          [0.7, 0, 0.14],
          [0.26, 0.2, 0.15],
        ])
          b.sphere(r, { x: W / 2 + s * (W / 2 + 0.2 - q), y: H + WALL + 0.06 + dy, z: -0.02, color: '#ffffff', finish: 'satin', seg: 13 });
      for (const [q, y, r] of [
        [0.05, 0.42, 0.1],
        [0.4, 0.5, 0.07],
        [0.95, 0.24, 0.08],
      ])
        for (const s of [-1, 1]) b.sphere(r, { x: W / 2 + s * (W / 2 + 0.1 - q), y: H + WALL + y, z: 0.05, color: '#d8f4ff', finish: 'glass', seg: 12 });
      for (const s of [-1, 1]) b.sphere(0.24, { x: W / 2 + s * (W / 2 - 0.25), y: -WALL - 0.28, z: -0.25, sy: 0.75, color: GOLD, finish: 'metal', seg: 16 });
    },
    leaf(b, w, h, L, s) {
      const x = (-s * w) / 2;
      b.box(w - 0.03, h, 0.28, { x, z: 0.15, color: L.dark, top: L.body, r: 0.12, seg: 3, finish: 'gloss' });
      // a mirror in the door
      b.shape(roundRectShape(w * 0.72, h * 0.62, w * 0.3), 0.06, { x, y: h * 0.1, z: 0.28, color: L.trim, bevel: 0.02, finish: shine(L.trim) });
      b.shape(roundRectShape(w * 0.62, h * 0.62 - w * 0.1, w * 0.26), 0.04, { x, y: h * 0.1, z: 0.33, color: '#cdeefb', bevel: 0.01, finish: 'gloss' });
      for (const [q, k] of [
        [-0.12, 0.13],
        [0.03, 0.06],
      ])
        b.box(k * w, h * 0.36, 0.02, { x: x + q * w, y: h * 0.12, z: 0.38, rz: -0.35, color: '#ffffff', finish: 'glass', r: 0.01 });
      if (s < 0)
        for (const [q, y, r] of [
          [-0.14, -0.3, 0.16],
          [0.1, -0.33, 0.22],
          [0.24, -0.26, 0.11],
        ])
          b.sphere(r, { x: x + q * w, y: h * y, z: 0.31, sz: 0.4, color: tint(L.accent === '#f3cf7a' ? '#b9a4f0' : L.accent, 0.06), finish: 'gloss', seg: 14 });
      else {
        // a towel on a rail
        b.cyl(0.045, 0.045, w * 0.6, { x, y: -h * 0.26, z: 0.42, rz: PI / 2, color: GOLD, finish: 'metal', seg: 10 });
        b.box(w * 0.4, h * 0.18, 0.1, { x, y: -h * 0.35, z: 0.43, color: L.accent === '#f3cf7a' ? '#d8c4ff' : L.accent, r: 0.04, finish: 'fabric' });
        b.box(w * 0.41, 0.07, 0.11, { x, y: -h * 0.4, z: 0.43, color: '#ffffff', r: 0.02, finish: 'fabric' });
      }
      b.sphere(0.12, { x: -s * (w - 0.2), y: -h * 0.12, z: 0.38, color: GOLD, finish: 'metal', seg: 14 });
    },
  },

  toys: {
    top: WALL + 0.16,
    front: 'shutter',
    lamps: '#fff6d0',
    bin: tub('#ff8f5c', (m, x, y, z) => m.shape(starShape(0.1, 0.046), 0.02, { x, y, z, color: '#ffffff', bevel: 0 })),
    frame(b, W, H, L) {
      box(b, W, H, L);
      seal(b, W, H, L);
      // stars on the back wall
      for (let i = 0; i < Math.round(W * H * 0.3); i++)
        b.shape(starShape(0.13, 0.06), 0.01, {
          x: ((i * 0.618) % 1) * (W - 0.5) + 0.25,
          y: ((i * 0.414 + 0.13) % 1) * (H - 0.5) + 0.25,
          z: BACK + 0.055,
          rz: i,
          color: tint(L.inner, -0.08),
          bevel: 0,
        });
      // the sides are built from toy blocks
      const n = Math.max(6, Math.round((H + WALL) / 0.72));
      const bh = (H + WALL) / n;
      for (const s of [-1, 1])
        for (let i = 0; i < n; i++) {
          const x = W / 2 + s * (W / 2 + WALL / 2);
          const c = CANDY[(i + (s > 0 ? 3 : 0)) % 6];
          b.box(WALL + 0.07, bh - 0.03, 0.2, { x, y: -WALL / 2 + bh * (i + 0.5), z: 0.09, color: c, r: 0.05, finish: 'gloss' });
          icon(b, [starShape(0.11, 0.05), disc(0.09), heartShape(0.19)][i % 3], x, -WALL / 2 + bh * (i + 0.5), 0.2, '#ffffff', { d: 0.012 });
        }
      // a train of flags along the top
      const m = Math.max(6, Math.round(W / 0.62));
      for (let i = 0; i < m; i++) {
        const x = (W * (i + 0.5)) / m;
        if (Math.abs(x - W / 2) < 0.46) continue;
        b.cone(0.24, 0.32, { x, y: H + WALL / 2 + 0.02, z: 0.2, rx: PI, sz: 0.15, color: CANDY[i % 6], seg: 3, finish: 'fabric', ry: PI });
      }
      sign(b, W, H + 0.04, L, (x, y, z) => {
        b.sphere(0.2, { x, y: y - 0.02, z, sz: 0.35, color: '#c98a52', finish: 'fabric', seg: 16 });
        for (const s of [-1, 1]) {
          b.sphere(0.08, { x: x + s * 0.15, y: y + 0.15, z, sz: 0.4, color: '#c98a52', finish: 'fabric', seg: 10 });
          b.sphere(0.025, { x: x + s * 0.07, y: y + 0.02, z: z + 0.075, color: INK, seg: 6 });
        }
        b.sphere(0.085, { x, y: y - 0.07, z: z + 0.06, sy: 0.8, sz: 0.5, color: '#f0d3a4', seg: 10 });
        b.sphere(0.03, { x, y: y - 0.04, z: z + 0.11, color: INK, seg: 6 });
      });
      for (const s of [-1, 1]) b.sphere(0.26, { x: W / 2 + s * (W / 2 - 0.2), y: -WALL - 0.3, z: -0.25, sy: 0.8, color: s > 0 ? '#4fb3f0' : '#ff6b6b', finish: 'gloss', seg: 16 });
    },
    leaf(b, w, h, L) {
      const n = Math.max(7, Math.round(w / 0.62) | 1);
      const s = w / n;
      for (let i = 0; i < n; i++) b.box(s + 0.004, h, 0.1, { x: -w / 2 + s * (i + 0.5), y: -h / 2, z: 0.3, color: tint(CANDY[i % 6], 0.06), r: 0.015, finish: 'fabric' });
      const [y, r] = plate(b, h, w, '#fff9ec', '#ffc93c');
      const c = '#c98a52';
      b.sphere(r * 0.58, { y: y - r * 0.06, z: 0.42, sz: 0.2, color: c, finish: 'fabric', seg: 26 });
      for (const e of [-1, 1]) {
        b.sphere(r * 0.22, { x: e * r * 0.44, y: y + r * 0.44, z: 0.41, sz: 0.3, color: c, finish: 'fabric', seg: 16 });
        b.sphere(r * 0.12, { x: e * r * 0.44, y: y + r * 0.44, z: 0.46, sz: 0.3, color: '#f0d3a4', finish: 'fabric', seg: 12 });
        b.sphere(r * 0.065, { x: e * r * 0.2, y: y + r * 0.04, z: 0.54, color: INK, finish: 'gloss', seg: 10 });
      }
      b.sphere(r * 0.25, { y: y - r * 0.2, z: 0.52, sy: 0.8, sz: 0.4, color: '#f0d3a4', finish: 'fabric', seg: 16 });
      b.sphere(r * 0.08, { y: y - r * 0.11, z: 0.61, sx: 1.3, color: INK, finish: 'gloss', seg: 10 });
      b.box(w + 0.1, 0.16, 0.2, { y: -h + 0.06, z: 0.32, color: L.dark, r: 0.05, finish: 'gloss' });
    },
  },

  fashion: {
    top: WALL + 0.24,
    front: 'shutter',
    lamps: '#fff4dc',
    bin: basket('#ffb8cc', '#f0d8a8'),
    frame(b, W, H, L) {
      box(b, W, H, L);
      seal(b, W, H, L);
      // striped silk on the back wall
      const n = Math.round(W / 0.5);
      for (let i = 0; i < n; i += 2) b.box(W / n, H, 0.02, { x: (W * (i + 0.5)) / n, y: H / 2, z: BACK + 0.055, color: tint(L.inner, -0.045), r: 0 });
      // the lamps of a dressing-room mirror
      const k = Math.max(5, Math.round(H / 1.05));
      for (const s of [-1, 1])
        for (let i = 0; i < k; i++) {
          const y = (H * (i + 0.5)) / k;
          const x = W / 2 + s * (W / 2 + WALL / 2 + 0.03);
          b.cyl(0.13, 0.13, 0.05, { x, y, z: 0.1, rx: PI / 2, color: GOLD, finish: 'metal', seg: 16 });
          b.sphere(0.105, { x, y, z: 0.17, color: '#fff3c0', finish: 'glow', seg: 12 });
        }
      // a curved crest with a big bow
      b.box(W + WALL * 2 + 0.36, 0.17, D + 0.3, { x: W / 2, y: H + WALL + 0.15, z: MID_Z, color: tint(L.body, 0.06), r: 0.08, seg: 3, finish: 'gloss' });
      const m = Math.round((W + WALL * 2) / 0.42);
      for (let i = 0; i < m; i++) b.sphere(0.075, { x: -WALL + ((W + WALL * 2) * (i + 0.5)) / m, y: H + WALL * 0.86, z: 0.13, color: L.trim, finish: shine(L.trim), seg: 10 });
      const bow = L.accent === '#f3cf7a' ? '#ff7fa8' : L.accent === '#ffffff' ? '#ff5f8f' : L.accent;
      const y = H + WALL / 2 - 0.02;
      for (const s of [-1, 1]) {
        b.sphere(0.3, { x: W / 2 + s * 0.32, y: y + 0.04, z: 0.22, sx: 1.25, sy: 0.75, sz: 0.4, rz: s * 0.28, color: bow, top: tint(bow, 0.1), finish: 'gloss', seg: 18 });
        b.box(0.17, 0.4, 0.05, { x: W / 2 + s * 0.17, y: y - 0.23, z: 0.2, rz: s * 0.4, color: tint(bow, -0.05), r: 0.02, finish: 'gloss' });
      }
      b.sphere(0.13, { x: W / 2, y: y + 0.02, z: 0.31, color: tint(bow, 0.06), finish: 'gloss', seg: 12 });
      feet(b, W, GOLD, 0.16);
    },
    leaf(b, w, h, L) {
      blind(b, w, h, L.body, tint(L.body, 0.16));
      const [y, r] = plate(b, h, w, '#fffaf4', GOLD);
      // a dress on a hanger
      b.torus(r * 0.09, 0.03, { y: y + r * 0.74, z: 0.44, arc: PI * 1.5, rz: -PI / 2, color: GOLD, finish: 'metal', seg: 16 });
      for (const s of [-1, 1]) b.capsule(0.03, r * 0.42, { x: s * r * 0.19, y: y + r * 0.54, z: 0.44, rz: s * 1.15, color: GOLD, finish: 'metal' });
      b.cone(r * 0.56, r * 1.06, { y: y - r * 0.12, z: 0.42, sz: 0.2, color: '#ff7fa8', top: '#ff9fc0', finish: 'fabric', seg: 26 });
      b.box(r * 0.42, r * 0.4, 0.12, { y: y + r * 0.32, z: 0.44, color: '#ff7fa8', r: 0.05, finish: 'fabric' });
      b.box(r * 0.36, r * 0.09, 0.14, { y: y + r * 0.12, z: 0.45, color: '#ffe27a', r: 0.03, finish: 'gloss' });
      b.box(w + 0.1, 0.16, 0.2, { y: -h + 0.06, z: 0.32, color: GOLD, r: 0.05, finish: 'metal' });
    },
  },

  pets: {
    top: WALL + 0.12,
    front: 'shutter',
    lamps: '#fff4d8',
    bin: basket('#ffd08a'),
    frame(b, W, H, L) {
      box(b, W, H, L);
      seal(b, W, H, L);
      // paw prints walk over the back wall
      for (let i = 0; i < Math.round(H / 0.8); i++) for (let k = 0; k < Math.round(W / 1.9); k++) pawIcon(b, 0.5 + k * 1.9 + (i % 2) * 0.62, 0.5 + i * 0.8, BACK + 0.05, 0.42, tint(L.inner, -0.07));
      // the cabinet has ears and paws
      const inner = L.accent === '#ff8fae' ? '#ff8fae' : PINK;
      for (const s of [-1, 1]) {
        const x = W / 2 + s * (W / 2 - 0.3);
        b.cone(0.58, 0.98, { x, y: H + WALL + 0.42, z: -0.35, rz: -s * 0.16, sz: 0.5, color: L.body, top: tint(L.body, 0.06), finish: 'gloss', seg: 20 });
        b.cone(0.36, 0.66, { x, y: H + WALL + 0.38, z: -0.15, rz: -s * 0.16, sz: 0.4, color: tint(inner, 0.08), finish: 'satin', seg: 18 });
        // paws
        b.sphere(0.42, { x: W / 2 + s * (W / 2 - 0.3), y: -WALL - 0.24, z: 0.02, sx: 1.2, sy: 0.55, color: L.body, top: tint(L.body, 0.05), finish: 'gloss', seg: 20 });
        for (const q of [-0.17, 0, 0.17]) b.sphere(0.1, { x: W / 2 + s * (W / 2 - 0.3) + q, y: -WALL - 0.3, z: 0.36, sy: 0.9, sz: 0.5, color: tint(L.body, 0.12), finish: 'gloss', seg: 10 });
      }
      // a collar with a bell along the bottom
      b.box(W * 0.62, 0.13, 0.08, { x: W / 2, y: -WALL / 2 - 0.1, z: 0.13, color: L.accent, r: 0.04, finish: 'satin' });
      b.sphere(0.17, { x: W / 2, y: -WALL / 2 - 0.2, z: 0.18, color: GOLD, finish: 'metal', seg: 16 });
      b.box(0.17, 0.03, 0.03, { x: W / 2, y: -WALL / 2 - 0.23, z: 0.34, color: '#8a5a1f', r: 0 });
      sign(b, W, H, L, (x, y, z) => pawIcon(b, x, y - 0.02, z, 0.62, L.dark));
    },
    leaf(b, w, h, L) {
      blind(b, w, h, L.body, tint(L.body, 0.12));
      const [y, r] = plate(b, h, w, '#fffaf0', L.accent);
      catHead(b, 0, y - r * 0.08, 0.42, r * 1.12);
      b.box(w + 0.1, 0.16, 0.2, { y: -h + 0.06, z: 0.32, color: L.dark, r: 0.05, finish: 'gloss' });
    },
  },

  garden: {
    top: WALL + 0.3,
    front: 'shutter',
    lamps: null,
    wood: true,
    frame(b, W, H, L) {
      const cy = H / 2;
      const w = W + WALL * 2 + 0.3;
      // posts, a plank floor, slatted sides
      for (const s of [-1, 1]) {
        for (const z of [-0.12, -DEPTH - 0.1]) b.box(0.28, H + 0.7, 0.28, { x: W / 2 + s * (W / 2 + 0.18), y: cy + 0.02, z, color: L.dark, top: L.body, r: 0.05, finish: 'satin' });
        b.box(0.1, H, DEPTH, { x: W / 2 + s * (W / 2 + 0.1), y: cy, z: -DEPTH / 2, color: tint(L.body, -0.04), r: 0.02, finish: 'satin' });
      }
      b.box(W + 0.6, 0.34, D, { x: W / 2, y: -0.24, z: MID_Z, color: L.body, top: tint(L.body, 0.06), r: 0.05, finish: 'satin' });
      b.box(W + 0.1, H + 0.3, 0.1, { x: W / 2, y: cy + 0.1, z: BACK, color: L.inner, r: 0 });
      boards(b, W, H + 0.2, L.inner);
      b.box(w, 0.2, D + 0.1, { x: W / 2, y: H + 0.24, z: MID_Z, color: L.dark, top: L.body, r: 0.05, finish: 'satin' });
      // a long flower box is the crown of the stand
      b.box(w + 0.04, 0.34, 0.5, { x: W / 2, y: H + 0.36, z: 0.14, color: L.trim, r: 0.07, finish: trimOf(L) });
      const cs = L.accent === '#f3cf7a' ? ['#d8b4ff', '#fff0b8', '#ff9fd0'] : [L.accent, '#ffffff', '#ffd23a'];
      const n = Math.round(w / 0.3);
      for (let i = 0; i < n; i++) {
        const x = W / 2 - w / 2 + (w * (i + 0.5)) / n;
        b.sphere(0.2, { x, y: H + 0.55, z: 0.14 + (i % 2) * 0.08, sy: 0.75, color: i % 3 ? LEAF : LEAF_D, finish: 'satin', seg: 10 });
        if (i % 2 === 0) bloom(b, x, H + 0.62 + (i % 4) * 0.02, 0.32, 0.15, cs[(i / 2) % 3], cs[(i / 2) % 3] === '#ffd23a' ? BROWN : '#ffd84a');
        // leaves hang over the front
        if (i % 3 !== 1) icon(b, leafShape(0.27), x, H + 0.36 - (i % 2) * 0.09, 0.4, i % 2 ? LEAF : LEAF_D, { rz: PI + (i % 2 ? 0.4 : -0.4) });
      }
      // ivy climbs the posts
      const k = Math.round(H / 0.5);
      for (const s of [-1, 1])
        for (let i = 0; i < k; i++) {
          const x = W / 2 + s * (W / 2 + 0.18);
          const y = 0.1 + (H * i) / k;
          icon(b, leafShape(0.3), x + (i % 2 ? 0.1 : -0.1), y, 0.05, i % 2 ? LEAF : LEAF_D, { rz: i % 2 ? -0.9 : 0.9 });
          if (i % 4 === 1) bloom(b, x, y + 0.2, 0.08, 0.1, cs[i % 3]);
        }
      for (const s of [-1, 1]) b.box(0.42, 0.3, 0.42, { x: W / 2 + s * (W / 2 + 0.1), y: -0.54, z: -0.3, color: L.dark, r: 0.04, finish: 'satin' });
    },
    leaf(b, w, h, L) {
      blind(b, w, h, '#8fcf7a', '#f6fbe8');
      const [y, r] = plate(b, h, w, '#fffaf0', L.dark);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * PI * 2;
        b.shape(leafShape(r * 0.62), 0.05, {
          x: Math.sin(a) * r * 0.46,
          y: y + Math.cos(a) * r * 0.46,
          z: 0.42 + (i % 2) * 0.02,
          rz: -a,
          color: i % 2 ? '#ffc22e' : '#ffd65c',
          bevel: 0.012,
          finish: 'satin',
        });
      }
      b.sphere(r * 0.34, { y, z: 0.46, sz: 0.35, color: BROWN, finish: 'satin', seg: 22 });
      for (const s of [-1, 1]) b.sphere(r * 0.045, { x: s * r * 0.12, y: y + r * 0.05, z: 0.46 + r * 0.115, color: INK, seg: 8 });
      b.torus(r * 0.1, 0.018, { y: y - r * 0.03, z: 0.46 + r * 0.11, arc: PI, rz: PI, color: INK, seg: 12 });
      for (const s of [-1, 1]) b.sphere(r * 0.05, { x: s * r * 0.2, y: y - r * 0.03, z: 0.46 + r * 0.09, sz: 0.4, color: RED, seg: 8 });
      b.box(w + 0.1, 0.16, 0.2, { y: -h + 0.06, z: 0.32, color: L.dark, r: 0.05, finish: 'satin' });
    },
  },
};
