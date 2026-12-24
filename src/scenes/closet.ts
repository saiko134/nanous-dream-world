/**
 * Dudley's dressing room (the Locker): a big round mirror with cat ears and a
 * ring of light bulbs, a wardrobe full of clothes on one side and shelves with
 * hats and shoe boxes on the other. The wall, the mirror and the velvet he sits
 * on take the colours of whatever he is wearing.
 */
import * as THREE from 'three';
import { ModelBuilder, contactShadow, heartShape, starShape } from '../three/builder';
import { SoftMaterial } from '../three/softMaterial';
import type { EnvBuild } from './environments';

const FLOOR = -0.36;
const WALL = -2.7;
const CREAM = '#fff6ec';
const WHITE = '#fffdf9';
/** the cupboards: painted wood, a shade darker than the mirror */
const PAINT = '#e3cbe2';
const PAINT_TOP = '#f4e3ee';
const GOLD = '#f6cb72';
const GOLD_TOP = '#ffe9b0';
/** the middle of the mirror, and how big it is */
const MIRROR = new THREE.Vector3(0, 1.28, WALL + 0.32);
const GLASS = 1.42;
const BULBS = 18;

function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** broad stripes with little bows, bright enough to take any colour */
const paper = () => {
  const t = canvas(256, 256, (g) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(120, 70, 150, 0.075)';
    g.fillRect(0, 0, 64, 256);
    g.fillRect(128, 0, 64, 256);
    const bow = (x: number, y: number, s: number) => {
      g.save();
      g.translate(x, y);
      g.scale(s, s);
      g.fillStyle = 'rgba(255, 255, 255, 0.95)';
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(-6, -11, -17, -11, -16, 0);
      g.bezierCurveTo(-17, 11, -6, 11, 0, 0);
      g.bezierCurveTo(6, -11, 17, -11, 16, 0);
      g.bezierCurveTo(17, 11, 6, 11, 0, 0);
      g.fill();
      g.beginPath();
      g.arc(0, 0, 4, 0, Math.PI * 2);
      g.fillStyle = 'rgba(120, 70, 150, 0.16)';
      g.fill();
      g.restore();
    };
    for (const [x, y] of [
      [32, 40],
      [160, 40],
      [32, 168],
      [160, 168],
    ])
      bow(x, y, 0.95);
    for (const [x, y] of [
      [96, 104],
      [224, 104],
      [96, 232],
      [224, 232],
    ])
      bow(x, y, 0.6);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

/** the glass: bright in the middle, two streaks of light across it */
const glass = () =>
  canvas(256, 256, (g) => {
    const grd = g.createRadialGradient(128, 118, 10, 128, 128, 132);
    grd.addColorStop(0, '#ffffff');
    grd.addColorStop(0.5, '#f7f3ff');
    grd.addColorStop(1, '#cfc4ea');
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
    g.translate(128, 128);
    g.rotate(-0.62);
    g.fillStyle = 'rgba(255, 255, 255, 0.55)';
    g.fillRect(-150, -78, 300, 30);
    g.fillRect(-150, -38, 300, 9);
    g.fillRect(-150, 74, 300, 16);
  });

const rays = () =>
  canvas(256, 256, (g) => {
    g.translate(128, 128);
    const grd = g.createRadialGradient(0, 0, 20, 0, 0, 126);
    grd.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grd.addColorStop(1, 'rgba(255, 255, 255, 0)');
    g.fillStyle = grd;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, 128, a, a + Math.PI / 12);
      g.fill();
    }
  });

/** light that shines out around the bulbs and onto the wall */
const halo = () =>
  canvas(256, 256, (g) => {
    const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, 'rgba(255, 232, 178, 0)');
    grd.addColorStop(0.58, 'rgba(255, 232, 178, 0)');
    grd.addColorStop(0.7, 'rgba(255, 232, 178, 0.85)');
    grd.addColorStop(1, 'rgba(255, 232, 178, 0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
  });

type Cloth = 'dress' | 'hoodie' | 'cape' | 'shirt';
function clothShape(kind: Cloth): THREE.Shape {
  const s = new THREE.Shape();
  // the right half from the collar down, mirrored by hand on the way back
  const half: [number, number][] =
    kind === 'dress'
      ? [
          [0.08, 0],
          [0.24, -0.05],
          [0.26, -0.2],
          [0.17, -0.5],
          [0.24, -0.8],
          [0.42, -1.32],
        ]
      : kind === 'cape'
        ? [
            [0.12, 0.03],
            [0.24, -0.08],
            [0.32, -0.5],
            [0.4, -1.02],
            [0.44, -1.42],
          ]
        : kind === 'hoodie'
          ? [
              [0.12, 0.05],
              [0.29, -0.06],
              [0.42, -0.62],
              [0.31, -0.68],
              [0.27, -0.4],
              [0.29, -0.92],
            ]
          : [
              [0.09, 0],
              [0.27, -0.05],
              [0.42, -0.32],
              [0.31, -0.4],
              [0.25, -0.3],
              [0.27, -0.95],
            ];
  s.moveTo(-half[0][0], half[0][1]);
  s.quadraticCurveTo(0, half[0][1] - 0.09, half[0][0], half[0][1]);
  for (const [x, y] of half.slice(1)) s.lineTo(x, y);
  const last = half[half.length - 1];
  s.quadraticCurveTo(0, last[1] - 0.07, -last[0], last[1]);
  for (const [x, y] of [...half].reverse().slice(1)) s.lineTo(-x, y);
  return s;
}

/** one piece of clothing on its hanger; y is the height of the rail */
function hang(b: ModelBuilder, kind: Cloth, x: number, y: number, z: number, ry: number, color: string, top: string, trim: string) {
  b.within(
    1,
    [x, y, z],
    (m) => {
      m.torus(0.05, 0.013, { y: -0.04, arc: Math.PI * 1.35, rz: -0.6, color: GOLD, finish: 'metal', seg: 14 });
      m.cyl(0.012, 0.012, 0.09, { y: -0.12, color: GOLD, finish: 'metal', seg: 6 });
      m.shape(clothShape(kind), 0.07, { y: -0.19, color, top, finish: 'fabric', bevel: 0.03, curveSeg: 6 });
      // something to look at on the front
      if (kind === 'dress') m.box(0.36, 0.05, 0.16, { y: -0.67, color: trim, finish: 'satin', r: 0.02 });
      else if (kind === 'hoodie') m.shape(heartShape(0.17), 0.02, { y: -0.6, z: 0.075, color: trim, finish: 'satin', bevel: 0.01 });
      else if (kind === 'cape') m.torus(0.13, 0.035, { y: -0.17, rx: Math.PI / 2, sy: 0.8, color: trim, finish: 'fabric', seg: 16 });
      else m.shape(starShape(0.11, 0.05), 0.02, { y: -0.52, z: 0.075, color: trim, finish: 'metal', bevel: 0.01 });
    },
    ry,
  );
}

/** a white cupboard with golden edges, open at the front; x is its middle */
function cupboard(b: ModelBuilder, x: number, w: number, h: number, inside: string) {
  const z = WALL + 0.62;
  const d = 1.2;
  const mid = FLOOR + h / 2;
  for (const s of [-1, 1]) {
    b.box(0.14, h, d, { x: x + s * (w / 2 - 0.07), y: mid, z, color: PAINT, top: PAINT_TOP, finish: 'satin', r: 0.04 });
    b.box(0.035, h - 0.5, 0.035, { x: x + s * (w / 2 - 0.07), y: mid, z: z + d / 2 + 0.01, color: GOLD, finish: 'metal', r: 0.012 });
  }
  b.box(w - 0.1, h - 0.1, 0.06, { x, y: mid, z: WALL + 0.07, color: inside, finish: 'matte', r: 0.01 });
  b.box(w + 0.16, 0.14, d + 0.14, { x, y: FLOOR + h, z, color: PAINT, top: PAINT_TOP, finish: 'satin', r: 0.05 });
  b.box(w + 0.2, 0.04, d + 0.18, { x, y: FLOOR + h - 0.09, z, color: GOLD, finish: 'metal', r: 0.015 });
  // a soft wave on top with a golden heart
  b.cyl(0.52, 0.52, 0.1, { x, y: FLOOR + h + 0.05, z: z + d / 2 - 0.02, rx: Math.PI / 2, sz: 0.62, color: PAINT, top: PAINT_TOP, finish: 'satin', seg: 26 });
  b.shape(heartShape(0.24), 0.04, { x, y: FLOOR + h + 0.18, z: z + d / 2 + 0.05, color: GOLD, top: GOLD_TOP, finish: 'metal', bevel: 0.02 });
  b.box(w, 0.16, d + 0.06, { x, y: FLOOR + 0.08, z, color: '#d3b7d4', finish: 'satin', r: 0.03 });
}

function board(b: ModelBuilder, x: number, y: number, w: number) {
  b.box(w - 0.24, 0.07, 1.08, { x, y, z: WALL + 0.62, color: PAINT, top: PAINT_TOP, finish: 'satin', r: 0.02 });
  b.box(w - 0.24, 0.03, 0.03, { x, y, z: WALL + 1.17, color: GOLD, finish: 'metal', r: 0.01 });
}

/** a round hat box with a ribbon */
function hatBox(b: ModelBuilder, x: number, y: number, z: number, r: number, h: number, color: string, ribbon: string) {
  b.cyl(r, r * 0.97, h, { x, y: y + h / 2, z, color, finish: 'matte', seg: 24 });
  b.cyl(r * 1.06, r * 1.06, h * 0.26, { x, y: y + h * 0.95, z, color: ribbon, finish: 'satin', seg: 24 });
  for (const s of [-1, 1]) b.sphere(0.07, { x: x + s * 0.07, y: y + h * 1.15, z, sy: 0.6, sz: 0.6, rz: s * 0.4, color: '#fff3f8', finish: 'satin', seg: 12 });
}

/** jumpers in a neat pile */
function pile(b: ModelBuilder, x: number, y: number, z: number, colors: string[]) {
  colors.forEach((c, i) => {
    const w = 0.5 - (i % 2) * 0.03;
    b.box(w, 0.1, 0.42, { x: x + (i % 3) * 0.012, y: y + 0.055 + i * 0.1, z, color: c, finish: 'fabric', r: 0.045, seg: 2 });
  });
}

export function closet(): EnvBuild {
  const group = new THREE.Group();

  /* ---- the room ---- */
  const wallMat = new SoftMaterial({ map: paper(), rough: 0.95 });
  (wallMat.map as THREE.Texture).repeat.set(9, 5);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(18, 10), wallMat);
  wall.position.set(0, 3, WALL);
  wall.receiveShadow = true;
  group.add(wall);

  const b = new ModelBuilder();
  // wooden floor in planks of slightly different shades
  const wood = ['#f0cba6', '#ecc39b', '#f3d2b0', '#e9be96'];
  for (let i = 0; i < 9; i++) b.box(18, 0.06, 0.94, { y: FLOOR - 0.03, z: WALL + 0.5 + i * 0.95, color: wood[(i * 3) % 4], finish: 'satin', r: 0.01 });
  // a white rail around the wall
  b.box(18, 1.02, 0.07, { y: FLOOR + 0.5, z: WALL + 0.03, color: '#e6d2e6', top: '#f6eaf2', finish: 'satin', r: 0.02 });
  b.box(18, 0.09, 0.14, { y: FLOOR + 1.04, z: WALL + 0.07, color: WHITE, finish: 'satin', r: 0.03 });
  b.box(18, 0.14, 0.12, { y: FLOOR + 0.07, z: WALL + 0.07, color: WHITE, finish: 'satin', r: 0.03 });

  /* ---- the mirror ---- */
  const { x: mx, y: my, z: mz } = MIRROR;
  b.torus(GLASS + 0.14, 0.17, { x: mx, y: my, z: mz - 0.06, color: '#f2dfe6', top: WHITE, finish: 'satin', seg: 72 });
  b.torus(GLASS - 0.01, 0.05, { x: mx, y: my, z: mz + 0.05, color: '#e8b34e', top: GOLD_TOP, finish: 'metal', seg: 72 });
  b.torus(GLASS + 0.3, 0.045, { x: mx, y: my, z: mz - 0.02, color: '#e8b34e', top: GOLD_TOP, finish: 'metal', seg: 72 });
  // cat ears on top
  for (const s of [-1, 1]) {
    const ear = (k: number) => {
      const e = new THREE.Shape();
      e.moveTo(-0.44 * k, -0.2 * k);
      e.quadraticCurveTo(-0.26 * k, 0.34 * k, 0, 0.56 * k);
      e.quadraticCurveTo(0.26 * k, 0.34 * k, 0.44 * k, -0.2 * k);
      e.quadraticCurveTo(0, -0.04 * k, -0.44 * k, -0.2 * k);
      return e;
    };
    const a = s * 0.7;
    const R = GLASS + 0.42;
    b.shape(ear(1), 0.16, { x: mx + Math.sin(a) * R, y: my + Math.cos(a) * R, z: mz - 0.06, rz: -a, color: '#e8b34e', top: GOLD_TOP, finish: 'metal', bevel: 0.05 });
    b.shape(ear(0.6), 0.06, { x: mx + Math.sin(a) * (R + 0.02), y: my + Math.cos(a) * (R + 0.02), z: mz + 0.09, rz: -a, color: '#f58fb4', top: '#ffd0e0', finish: 'satin', bevel: 0.03 });
  }

  /* ---- the wardrobe ---- */
  const W = 2.7;
  const LX = -3.2;
  const H = 3.46;
  cupboard(b, LX, W, H, '#f6dbe6');
  board(b, LX, 2.42, W);
  const rail = 2.2;
  b.cyl(0.03, 0.03, W - 0.26, { x: LX, y: rail, z: WALL + 0.72, rz: Math.PI / 2, color: GOLD, finish: 'metal', seg: 12 });
  const clothes: [Cloth, string, string, string][] = [
    ['hoodie', '#ff9ec0', '#ffc6da', '#fff3f8'],
    ['cape', '#8f1f3f', '#c13b5c', '#fff6ec'],
    ['dress', '#7fb8f2', '#b9dcff', '#ffe9a8'],
    ['shirt', '#6a58c4', '#8f7fe6', '#ffd978'],
    ['dress', '#ff7d92', '#ffb3c1', '#8fd6a0'],
    ['cape', '#2c8a6c', '#5cc9a4', '#f6cb72'],
    ['hoodie', '#f2b04c', '#ffd98a', '#fffaf0'],
    ['dress', '#a78bf0', '#d6c8ff', '#fff3f8'],
  ];
  clothes.forEach(([kind, c, t, trim], i) => hang(b, kind, LX + W / 2 - 0.36 - i * 0.285, rail + 0.045, WALL + 0.72, 0.86 + (i % 3) * 0.12, c, t, trim));
  hatBox(b, LX + 0.72, 2.46, WALL + 0.68, 0.33, 0.38, '#cdb8fb', '#8b6fe0');
  hatBox(b, LX - 0.02, 2.46, WALL + 0.62, 0.28, 0.3, '#ffc3d8', '#f0719c');
  hatBox(b, LX - 0.02, 2.79, WALL + 0.62, 0.22, 0.22, '#c6f0e2', '#58c4a5');
  // two drawers with golden knobs
  for (const [k, y] of [0.02, 0.36].entries()) {
    b.box(W - 0.3, 0.31, 0.1, { x: LX, y, z: WALL + 1.14, color: k ? '#efd9e9' : '#e6cee3', top: PAINT_TOP, finish: 'satin', r: 0.04 });
    for (const s of [-0.6, 0.6]) b.sphere(0.055, { x: LX + s, y, z: WALL + 1.23, color: GOLD, top: GOLD_TOP, finish: 'metal', seg: 14 });
  }
  b.box(W - 0.24, 0.07, 1.1, { x: LX, y: 0.56, z: WALL + 0.62, color: PAINT_TOP, finish: 'satin', r: 0.02 });

  /* ---- the shelves ---- */
  const RX = 3.2;
  cupboard(b, RX, W, H, '#e2d8fb');
  const shelf = [0.5, 1.22, 1.9, 2.5];
  for (const y of shelf) board(b, RX, y, W);
  const z = WALL + 0.72;
  const on = (i: number) => shelf[i] + 0.035;
  // a little crown on a cushion
  b.box(0.52, 0.16, 0.42, { x: RX - 0.76, y: on(1) + 0.08, z, color: '#b3264d', top: '#e2607f', finish: 'fabric', r: 0.07, seg: 2 });
  b.cyl(0.19, 0.17, 0.15, { x: RX - 0.76, y: on(1) + 0.24, z, color: '#e2a63c', top: GOLD_TOP, finish: 'metal', seg: 20, open: true });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    b.cone(0.05, 0.13, { x: RX - 0.76 + Math.cos(a) * 0.18, y: on(1) + 0.37, z: z + Math.sin(a) * 0.18, color: GOLD, top: GOLD_TOP, finish: 'metal', seg: 8 });
    b.sphere(0.028, { x: RX - 0.76 + Math.cos(a) * 0.18, y: on(1) + 0.45, z: z + Math.sin(a) * 0.18, color: '#ff7fa8', finish: 'gloss', seg: 8 });
  }
  pile(b, RX - 0.08, on(1), z, ['#ffb3cb', '#fff3e0', '#a9d8ff', '#cbb8f7']);
  pile(b, RX + 0.62, on(1), z, ['#8fd9c0', '#ffd98a', '#ff9fb8']);
  // a top hat, bottles of perfume, a jewellery box
  b.cyl(0.3, 0.3, 0.035, { x: RX - 0.72, y: on(2) + 0.02, z, color: '#3b2c6e', finish: 'satin', seg: 26 });
  b.cyl(0.2, 0.17, 0.32, { x: RX - 0.72, y: on(2) + 0.19, z, color: '#3b2c6e', top: '#5a469e', finish: 'satin', seg: 24 });
  b.cyl(0.184, 0.18, 0.07, { x: RX - 0.72, y: on(2) + 0.08, z, color: '#ff8fb4', finish: 'satin', seg: 24 });
  for (const [i, c] of ['#ff9cc2', '#9fd3ff', '#c9b2ff'].entries()) {
    const x = RX - 0.2 + i * 0.27;
    b.sphere(0.11 + (i % 2) * 0.02, { x, y: on(2) + 0.11, z: z + 0.1, color: c, top: '#ffffff', finish: 'gloss', seg: 16 });
    b.cyl(0.03, 0.03, 0.07, { x, y: on(2) + 0.25, z: z + 0.1, color: GOLD, finish: 'metal', seg: 10 });
    b.sphere(0.045, { x, y: on(2) + 0.31, z: z + 0.1, color: '#fff3c9', finish: 'metal', seg: 10 });
  }
  // shoe boxes below, with a pair of tiny boots
  for (const [i, c] of ['#ffd7a6', '#bfe6ff', '#ffc3d8'].entries()) {
    const at: [number, number] = [
      [RX - 0.62, 0],
      [RX - 0.62, 0.24],
      [RX + 0.12, 0],
    ][i] as [number, number];
    b.box(0.62, 0.2, 0.42, { x: at[0], y: on(0) + 0.1 + at[1], z, color: c, finish: 'matte', r: 0.02 });
    b.box(0.65, 0.07, 0.45, { x: at[0], y: on(0) + 0.19 + at[1], z, color: WHITE, finish: 'matte', r: 0.02 });
  }
  for (const s of [-0.1, 0.1]) {
    b.cyl(0.075, 0.085, 0.26, { x: RX + 0.74 + s, y: on(0) + 0.17, z, color: '#e2476f', top: '#ff8fae', finish: 'gloss', seg: 14 });
    b.sphere(0.1, { x: RX + 0.74 + s, y: on(0) + 0.06, z: z + 0.07, sy: 0.65, sz: 1.35, color: '#e2476f', finish: 'gloss', seg: 14 });
    b.torus(0.075, 0.03, { x: RX + 0.74 + s, y: on(0) + 0.31, z, rx: Math.PI / 2, color: '#fff3f8', finish: 'fabric', seg: 14 });
  }
  hatBox(b, RX - 0.66, on(3), z, 0.34, 0.36, '#ffe1a8', '#f0a93c');
  hatBox(b, RX + 0.14, on(3), z, 0.27, 0.27, '#bfe6ff', '#5aa7ec');
  for (const y of [0.02, 0.3]) {
    b.box(W - 0.3, 0.26, 0.1, { x: RX, y, z: WALL + 1.14, color: '#e9d2e6', top: PAINT_TOP, finish: 'satin', r: 0.04 });
    b.sphere(0.055, { x: RX, y, z: WALL + 1.23, color: GOLD, top: GOLD_TOP, finish: 'metal', seg: 14 });
  }

  /* ---- where he sits ---- */
  b.torus(1.37, 0.05, { y: -0.03, rx: Math.PI / 2, color: '#e8b34e', top: GOLD_TOP, finish: 'metal', seg: 72 });
  b.torus(1.45, 0.05, { y: FLOOR + 0.07, rx: Math.PI / 2, color: '#e8b34e', top: GOLD_TOP, finish: 'metal', seg: 72 });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    b.sphere(0.042, { x: Math.cos(a) * 1.4, y: -0.19, z: Math.sin(a) * 1.4, color: '#ffe7a3', finish: 'metal', seg: 10 });
  }
  // the velvet and the rug are dyed later on
  b.cyl(1.36, 1.41, 0.34, { y: -0.17, color: '#d8c9ea', top: '#ffffff', finish: 'fabric', seg: 64, tag: 'velvet' });
  b.cyl(2.12, 2.16, 0.05, { y: FLOOR + 0.025, color: '#ffffff', finish: 'fabric', seg: 56, tag: 'rug' });
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    b.sphere(0.24, { x: Math.cos(a) * 2.14, y: FLOOR + 0.03, z: Math.sin(a) * 2.14, sy: 0.24, color: CREAM, finish: 'fabric', seg: 12 });
  }
  b.torus(1.86, 0.035, { y: FLOOR + 0.05, rx: Math.PI / 2, sz: 0.5, color: CREAM, finish: 'fabric', seg: 56 });

  const model = b.build('closet');
  group.add(model);
  const dyed = (tag: string) => (model.getObjectByName(tag) as THREE.Mesh).material as SoftMaterial;
  const velvet = dyed('velvet');
  const rug = dyed('rug');

  const seat = contactShadow(2.5, 2.5, 0.42);
  seat.position.y = 0.006;
  group.add(seat);
  for (const [x, w] of [
    [LX, W + 0.8],
    [RX, W + 0.8],
  ]) {
    const s = contactShadow(w, 2.3, 0.5);
    s.position.set(x, FLOOR + 0.012, WALL + 0.9);
    group.add(s);
  }

  /* ---- light in and around the mirror ---- */
  const glassMat = new THREE.MeshBasicMaterial({ map: glass() });
  const pane = new THREE.Mesh(new THREE.CircleGeometry(GLASS, 64), glassMat);
  pane.position.copy(MIRROR);
  group.add(pane);
  const rayMat = new THREE.MeshBasicMaterial({ map: rays(), transparent: true, opacity: 0.5, depthWrite: false });
  const sun = new THREE.Mesh(new THREE.CircleGeometry(GLASS - 0.03, 48), rayMat);
  sun.position.set(mx, my, mz + 0.012);
  group.add(sun);
  const haloMat = new THREE.MeshBasicMaterial({ map: halo(), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(4.7, 4.7), haloMat);
  glow.position.set(mx, my, mz + 0.16);
  group.add(glow);

  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.088, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffffff' }), BULBS);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < BULBS; i++) {
    const a = (i / BULBS) * Math.PI * 2;
    bulbs.setMatrixAt(i, m4.makeTranslation(mx + Math.sin(a) * (GLASS + 0.145), my + Math.cos(a) * (GLASS + 0.145), mz + 0.1));
    bulbs.setColorAt(i, new THREE.Color('#fff2cf'));
  }
  group.add(bulbs);

  const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.68, 64), new THREE.MeshBasicMaterial({ color: '#fff0c4', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  ring.name = 'equipRing';
  group.add(ring);

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
  camera.position.set(0, 1.9, 8.4);
  camera.lookAt(0, 1.3, 0);

  /* ---- colours ---- */
  const want = { wall: new THREE.Color('#dccdf6'), glass: new THREE.Color('#ffffff'), cloth: new THREE.Color('#a891ef'), rug: new THREE.Color('#f2dcec') };
  /** 1 = the colours are as wanted; below 0: nobody has asked for a colour yet */
  let dye = -1;
  const white = new THREE.Color('#ffffff');
  const warm = new THREE.Color('#fff2cf');
  const dim = new THREE.Color('#e9b765');
  const c = new THREE.Color();
  let party = 0;
  let tick = 0;
  /** everything the same colour as in `want`, or `k` of the way there */
  const paint = (k: number) => {
    wallMat.color.lerp(want.wall, k);
    glassMat.color.lerp(want.glass, k);
    velvet.color.lerp(want.cloth, k);
    rug.color.lerp(want.rug, k);
  };
  paint(1);

  return {
    group,
    camera,
    catPos: new THREE.Vector3(0, 0, 0),
    catScale: 1,
    catRotY: 0.22,
    tappables: [],
    update(dt, t) {
      if (dye >= 0 && dye < 1) {
        dye = Math.min(1, dye + dt * 0.9);
        paint(Math.min(1, dt * 5) + (dye === 1 ? 1 : 0));
      }
      party = Math.max(0, party - dt);
      sun.rotation.z -= dt * (0.09 + party * 2.2);
      rayMat.opacity = 0.42 + party * 0.4;
      haloMat.opacity = 0.26 + Math.sin(t * 1.7) * 0.05 + party * 0.4;
      // the bulbs: a slow wave of light, and a chase when he puts something on
      tick += dt;
      if (tick < (party ? 0.03 : 0.08)) return;
      tick = 0;
      for (let i = 0; i < BULBS; i++) {
        const wave = party ? ((i + Math.floor(t * 16)) % 4 < 2 ? 1 : 0) : 0.62 + 0.38 * Math.sin(t * 1.5 + i * 1.9);
        bulbs.setColorAt(i, c.copy(dim).lerp(warm, 0.35 + wave * 0.65));
      }
      bulbs.instanceColor!.needsUpdate = true;
    },
    tint(color) {
      const [light, deep = light] = color.split(',');
      // (the lamps make everything a good deal lighter)
      want.wall.set(light).lerp(c.set(deep), 0.34);
      want.glass.set(light).lerp(white, 0.5);
      want.cloth.set(deep).lerp(white, 0.12);
      want.rug.set(light).lerp(white, 0.3);
      if (dye < 0) {
        paint(1);
        dye = 1;
      } else dye = 0;
    },
    cheer() {
      party = 1.3;
    },
  };
}
