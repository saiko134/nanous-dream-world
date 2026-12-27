/**
 * Big Ben, the way Dudley dreams it: a tower with cat ears, a paw for an hour
 * hand and a face that is fast asleep. Every hour that strikes fills one more
 * piece of its glass with light. The same tower stands on the main menu, on the
 * screen of the clock and, in the end, in Dudley's house.
 *
 * Measured in radii of the clock face: the middle of the face is (0, 0).
 */
import * as THREE from 'three';
import { ROMAN } from '../config/bigben';
import { ModelBuilder } from '../three/builder';
import { cogShape } from '../three/cog';

const PI = Math.PI;
const TAU = PI * 2;
export const BRASS = '#eba42f';
const SAND = '#d8a54e';
const SAND_HI = '#f6d98f';
const NAVY = '#262a6b';
const ROOF = '#3b3f98';
const ROOF_HI = '#8a8df0';
/** half of the width of the part with the clock on it */
export const HALF = 1.32;
/** where the bell hangs */
export const BELL_Y = 2.72;
/** the very top */
export const TOP_Y = 6.55;

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** a window with a point at the top */
function gothic(w: number, h: number) {
  const s = new THREE.Shape();
  const top = h - w * 0.9;
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, top);
  s.quadraticCurveTo(w / 2, h - w * 0.3, 0, h);
  s.quadraticCurveTo(-w / 2, h - w * 0.3, -w / 2, top);
  s.closePath();
  return s;
}
const hole = (w: number, h: number, x: number, y: number) => new THREE.Path(gothic(w, h).getPoints(8).map((p) => new THREE.Vector2(p.x + x, p.y + y)));

function earShape(w: number, h: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.quadraticCurveTo(-w * 0.36, h * 0.66, -w * 0.07, h * 0.96);
  s.quadraticCurveTo(0, h * 1.03, w * 0.07, h * 0.96);
  s.quadraticCurveTo(w * 0.4, h * 0.6, w / 2, 0);
  s.closePath();
  return s;
}

function crescent(R: number) {
  const s = new THREE.Shape();
  s.absarc(0, 0, R, 0.75, TAU - 0.75, false);
  s.absarc(R * 0.42, 0, R * 0.79, TAU - 1.05, 1.05, true);
  s.closePath();
  return s;
}

export interface BodyOpts {
  /** so far the tower goes down under the clock */
  shaft: number;
  /** only the side in front of the camera, or all four */
  sides?: 1 | 4;
  /** steps at the foot */
  foot?: boolean;
  /** lit windows get this tag */
  light?: string;
}

/** everything that stands still */
export function towerBody(b: ModelBuilder, { shaft, sides = 4, foot = true, light = 'light' }: BodyOpts) {
  const low = -HALF - 0.2;
  const S = 1.12;
  const all = (make: (m: ModelBuilder) => void) => {
    for (let f = 0; f < sides; f++) b.within(1, [0, 0, 0], make, (f * PI) / 2);
  };

  /* the shaft: ribs, and windows with light behind them */
  b.box(S * 2, shaft, S * 2, { y: low - shaft / 2, color: SAND, top: SAND_HI, r: 0.04, finish: 'satin' });
  all((m) => {
    for (const x of [-1.06, -0.36, 0.36, 1.06]) m.box(0.15, shaft, 0.13, { x, y: low - shaft / 2, z: S + 0.03, color: '#ebbf6e', top: '#fbe6a8', r: 0.03, finish: 'satin' });
    const rows = Math.max(1, Math.round(shaft / 1.5));
    const h = shaft / rows;
    for (let r = 0; r < rows; r++) {
      const y = low - (r + 1) * h;
      m.box(S * 2 + 0.16, 0.09, 0.17, { y: y + h - 0.05, z: S + 0.03, color: '#f6cf90', r: 0.02, finish: 'satin' });
      for (const x of [-0.71, 0, 0.71]) {
        m.shape(gothic(0.42, h * 0.72), 0.04, { x, y: y + h * 0.13, z: S + 0.005, color: '#a8743c', bevel: 0 });
        m.shape(gothic(0.31, h * 0.62), 0.05, { x, y: y + h * 0.17, z: S + 0.02, color: '#ffd37a', top: '#fff0b8', finish: 'glow', tag: light, bevel: 0 });
        m.box(0.026, h * 0.55, 0.02, { x, y: y + h * 0.44, z: S + 0.055, color: '#a8743c', r: 0 });
        m.box(0.3, 0.026, 0.02, { x, y: y + h * 0.42, z: S + 0.055, color: '#a8743c', r: 0 });
      }
    }
  });
  if (foot) {
    const y = low - shaft;
    b.box(S * 2 + 0.36, 0.26, S * 2 + 0.36, { y: y + 0.13, color: '#d9ab6a', top: SAND_HI, r: 0.05, finish: 'satin' });
    b.box(S * 2 + 0.74, 0.16, S * 2 + 0.74, { y: y + 0.04, color: '#c39560', top: '#f0d09a', r: 0.05, finish: 'satin' });
    b.shape(gothic(0.62, 0.95), 0.08, { y: y + 0.12, z: S + 0.14, color: NAVY, finish: 'gloss' });
    b.sphere(0.045, { x: 0.17, y: y + 0.5, z: S + 0.22, color: BRASS, finish: 'metal', seg: 10 });
  }

  /* the part with the clock */
  b.box(HALF * 2 + 0.24, 0.2, HALF * 2 + 0.24, { y: low + 0.1, color: BRASS, finish: 'metal', r: 0.05 });
  b.box(HALF * 2, HALF * 2, HALF * 2, { color: SAND, top: SAND_HI, r: 0.07, finish: 'satin' });
  b.box(HALF * 2 + 0.26, 0.2, HALF * 2 + 0.26, { y: HALF + 0.1, color: BRASS, finish: 'metal', r: 0.05 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.cyl(0.12, 0.12, HALF * 2, { x: x * HALF, z: z * HALF, color: '#f0c774', top: '#fdebb0', finish: 'satin', seg: 14 });
  all((m) => {
    m.box(2.34, 2.34, 0.05, { z: HALF + 0.01, color: NAVY, top: '#3c44a4', r: 0.02, finish: 'gloss' });
    for (const s of [-1, 1]) {
      m.box(2.42, 0.06, 0.09, { y: s * 1.18, z: HALF + 0.03, color: BRASS, finish: 'metal', r: 0.02 });
      m.box(0.06, 2.42, 0.09, { x: s * 1.18, z: HALF + 0.03, color: BRASS, finish: 'metal', r: 0.02 });
      // a small cog in every corner
      for (const q of [-1, 1]) {
        m.shape(cogShape(0.185, { teeth: 9, tooth: 0.24, hole: 0.3 }), 0.05, { x: s * 0.985, y: q * 0.985, z: HALF + 0.06, rz: s * q * 0.2, color: '#ffd46a', finish: 'metal', bevel: 0.012 });
        m.sphere(0.045, { x: s * 0.985, y: q * 0.985, z: HALF + 0.08, color: '#ff8fb8', finish: 'gloss', seg: 10 });
      }
      for (let i = 0; i < 13; i++) m.sphere(0.052, { x: (i - 6) * 0.205, y: s * (HALF + 0.1), z: HALF + 0.15, color: '#fff0c0', finish: 'satin', seg: 8 });
    }
    m.torus(1.05, 0.075, { z: HALF + 0.07, color: BRASS, finish: 'metal', seg: 56 });
    m.torus(1.135, 0.022, { z: HALF + 0.05, color: '#ffe39a', finish: 'metal', seg: 56 });
  });

  /* two ears: this clock is a cat */
  for (const s of [-1, 1]) {
    b.shape(earShape(0.98, 1.0), 0.3, { x: s * 0.94, y: HALF + 0.14, z: HALF - 0.2, rz: -s * 0.2, color: ROOF, top: ROOF_HI, finish: 'satin', bevel: 0.06, curveSeg: 14 });
    b.shape(earShape(0.56, 0.62), 0.1, { x: s * 0.93, y: HALF + 0.24, z: HALF + 0.01, rz: -s * 0.2, color: '#ff7fae', top: '#ffc2da', finish: 'satin', bevel: 0.03, curveSeg: 12 });
    b.cone(0.15, 0.6, { x: s * (HALF - 0.12), y: HALF + 0.46, z: -HALF + 0.12, color: BRASS, finish: 'metal', seg: 10 });
  }

  /* where the bell hangs */
  const B = 1.02;
  const y0 = HALF + 0.2;
  const H = 1.42;
  b.box(B * 2, 0.1, B * 2, { y: y0 + 0.05, color: '#a8743c', r: 0.02 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(0.26, H, 0.26, { x: x * (B - 0.1), y: y0 + H / 2, z: z * (B - 0.1), color: SAND, top: SAND_HI, r: 0.03, finish: 'satin' });
  all((m) => {
    const p = new THREE.Shape([new THREE.Vector2(-0.82, 0), new THREE.Vector2(0.82, 0), new THREE.Vector2(0.82, H), new THREE.Vector2(-0.82, H)]);
    p.holes.push(hole(0.98, H * 0.9, 0, 0.06), hole(0.2, H * 0.8, -0.65, 0.06), hole(0.2, H * 0.8, 0.65, 0.06));
    m.shape(p, 0.1, { y: y0, z: B - 0.1, color: '#e2ae66', top: '#f8dba4', finish: 'satin', bevel: 0.015, curveSeg: 8 });
  });
  if (sides === 1) b.box(1.7, H, 0.05, { y: y0 + H / 2, z: -0.7, color: '#ff8b3a', top: '#ffc25e', finish: 'glow', tag: light, r: 0 });

  /* the roof, a lantern and a needle with a moon on it */
  const r0 = y0 + H;
  b.box(B * 2 + 0.34, 0.17, B * 2 + 0.34, { y: r0 + 0.08, color: BRASS, finish: 'metal', r: 0.05 });
  const W = B + 0.13;
  const RH = 1.75;
  const cut = 0.3;
  // a pyramid without its tip
  b.cyl(cut * Math.SQRT2, W * Math.SQRT2, RH, { y: r0 + 0.16 + RH / 2, ry: PI / 4, color: ROOF, top: ROOF_HI, finish: 'satin', seg: 4 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.tube([v3(x * W, r0 + 0.17, z * W), v3((x * (W + cut)) / 2, r0 + 0.17 + RH / 2, (z * (W + cut)) / 2), v3(x * cut, r0 + 0.17 + RH, z * cut)], 0.05, { color: '#ffcf62', finish: 'metal', seg: 4 });
  all((m) => {
    const on = (u: number) => [r0 + 0.16 + u * RH, W - (W - cut) * u] as const;
    // rows of golden studs, and two little windows that look out
    for (let r = 0; r < 4; r++) {
      const [y, z] = on(0.12 + r * 0.24);
      const n = 5 - r;
      for (let i = 0; i < n; i++) if (r !== 1) m.sphere(0.045, { x: (i - (n - 1) / 2) * 0.36, y, z: z + 0.015, color: '#ffd873', finish: 'metal', seg: 8 });
    }
    for (const x of [-0.36, 0.36]) {
      const [y, z] = on(0.3);
      m.box(0.3, 0.34, 0.3, { x, y, z: z - 0.05, color: '#5a5ec4', r: 0.03, finish: 'satin' });
      m.cone(0.27, 0.24, { x, y: y + 0.28, z: z - 0.05, ry: PI / 4, color: '#ffd46a', finish: 'metal', seg: 4 });
      m.shape(gothic(0.17, 0.26), 0.04, { x, y: y - 0.12, z: z + 0.11, color: '#ffd98a', finish: 'glow', tag: light, bevel: 0 });
    }
  });
  const l0 = r0 + 0.16 + RH;
  b.box(0.8, 0.1, 0.8, { y: l0 + 0.03, color: BRASS, finish: 'metal', r: 0.03 });
  b.box(0.52, 0.5, 0.52, { y: l0 + 0.32, color: '#e2ae66', top: '#f8dba4', r: 0.03, finish: 'satin' });
  all((m) => {
    for (const x of [-0.12, 0.12]) m.shape(gothic(0.15, 0.36), 0.04, { x, y: l0 + 0.13, z: 0.265, color: '#ffe39a', finish: 'glow', tag: light, bevel: 0 });
  });
  b.box(0.68, 0.08, 0.68, { y: l0 + 0.6, color: BRASS, finish: 'metal', r: 0.03 });
  b.cyl(0.03, 0.47, 1.05, { y: l0 + 1.16, ry: PI / 4, color: ROOF, top: ROOF_HI, finish: 'satin', seg: 4 });
  b.sphere(0.085, { y: l0 + 1.7, color: BRASS, finish: 'metal', seg: 14 });
  b.shape(crescent(0.2), 0.06, { x: 0.03, y: l0 + 1.95, rz: 0.5, color: '#ffe08a', finish: 'metal', bevel: 0.02, curveSeg: 14 });
}

/** the bell, hanging from (0, 0) */
export function bellBody(b: ModelBuilder) {
  b.box(1.1, 0.1, 0.12, { y: 0.02, color: '#8a5a34', r: 0.02, finish: 'satin' });
  b.torus(0.075, 0.028, { y: -0.08, color: BRASS, finish: 'metal', seg: 16 });
  b.lathe([[0.001, -0.14], [0.13, -0.15], [0.2, -0.22], [0.235, -0.4], [0.28, -0.6], [0.37, -0.74], [0.415, -0.8], [0.405, -0.85], [0.35, -0.84], [0.25, -0.6], [0.001, -0.3]], { color: '#e79a2c', top: '#ffe08a', finish: 'metal', seg: 34 });
  b.torus(0.392, 0.026, { y: -0.79, rx: PI / 2, color: '#ffd873', finish: 'metal', seg: 34 });
  b.torus(0.262, 0.014, { y: -0.52, rx: PI / 2, color: '#ffe9a8', finish: 'metal', seg: 30 });
  // a paw on it, of course
  for (const [x, y, r] of [[0, -0.655, 0.055], [-0.072, -0.6, 0.024], [-0.026, -0.565, 0.026], [0.026, -0.565, 0.026], [0.072, -0.6, 0.024]]) b.sphere(r, { x, y, z: Math.sqrt(0.3 * 0.3 - x * x) + (y + 0.6) * -0.28, sz: 0.35, color: '#fff3c8', finish: 'satin', seg: 12 });
}

/* ---------------- the clock face ---------------- */

export interface FaceState {
  /** 0 to 12, with everything in between: how far the light has come */
  at: number;
  /** its eyes are open */
  awake: boolean;
}

/** paints the face on a square canvas */
export function paintFace(g: CanvasRenderingContext2D, size: number, { at, awake }: FaceState) {
  const k = size / 2;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, size, size);
  g.translate(k, k);
  g.scale(k, k);
  const disc = (r: number) => {
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
  };
  // glass in the night
  let c = g.createRadialGradient(0, -0.1, 0.1, 0, 0, 1);
  c.addColorStop(0, '#8d7be0');
  c.addColorStop(0.62, '#5f4cb8');
  c.addColorStop(1, '#3a2b86');
  g.fillStyle = c;
  disc(1);
  g.fill();
  // and with the light on, as far as it has come
  const turn = Math.min(1, at / 12) * TAU;
  if (turn > 0.001) {
    c = g.createRadialGradient(0, 0, 0.05, 0, 0, 1);
    c.addColorStop(0, '#fffdf0');
    c.addColorStop(0.55, '#ffeeb0');
    c.addColorStop(0.86, '#ffcf66');
    c.addColorStop(1, '#f59f35');
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, 1, -PI / 2, -PI / 2 + turn);
    g.closePath();
    g.fill();
    if (turn < TAU - 0.01) {
      // its edge burns the brightest
      g.save();
      g.rotate(turn);
      const e = g.createLinearGradient(-0.16, 0, 0.012, 0);
      e.addColorStop(0, 'rgba(255,255,255,0)');
      e.addColorStop(1, 'rgba(255,255,255,.9)');
      g.fillStyle = e;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(-0.16, -0.985);
      g.lineTo(0.008, -1);
      g.closePath();
      g.fill();
      g.restore();
    }
  }
  const lit = (h: number) => at >= h - 0.001;
  // leaded glass: twelve panes, with a ring
  g.lineWidth = 0.014;
  for (let i = 0; i < 12; i++) {
    g.save();
    g.rotate((i / 12) * TAU);
    g.strokeStyle = lit(i) && lit(i + 1) ? 'rgba(190,110,20,.55)' : 'rgba(220,205,255,.34)';
    g.beginPath();
    g.moveTo(0, -0.3);
    g.lineTo(0, -0.62);
    g.stroke();
    g.beginPath();
    g.arc(0, -0.62, 0.0, 0, TAU);
    g.stroke();
    g.restore();
  }
  g.strokeStyle = 'rgba(70,35,110,.55)';
  g.lineWidth = 0.02;
  for (const r of [0.63, 0.93]) {
    disc(r);
    g.stroke();
  }
  // sixty minutes
  for (let i = 0; i < 60; i++) {
    g.save();
    g.rotate((i / 60) * TAU);
    g.fillStyle = lit((i / 60) * 12) && turn ? '#7a3d10' : '#d6c8ff';
    const big = i % 5 === 0;
    g.fillRect(big ? -0.013 : -0.006, -0.985, big ? 0.026 : 0.012, 0.042);
    g.restore();
  }
  // twelve hours
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = "800 0.2px 'Baloo 2', Georgia, serif";
  ROMAN.forEach((t, i) => {
    const h = i + 1;
    const a = (h / 12) * TAU;
    g.save();
    g.translate(Math.sin(a) * 0.782, -Math.cos(a) * 0.782);
    g.rotate(Math.abs(a - PI) < 1.7 ? a + PI : a);
    g.scale(t.length > 3 ? 0.78 : 0.95, 1.08);
    if (lit(h)) {
      g.shadowColor = 'rgba(255,255,255,.9)';
      g.shadowBlur = size * 0.012;
      g.fillStyle = '#6b2408';
    } else g.fillStyle = '#e6dcff';
    g.fillText(t, 0, 0.012);
    g.restore();
  });
  // the face of a cat: asleep, until twelve
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const ink = '#3a1a5c';
  for (const s of [-1, 1]) {
    if (awake) {
      g.fillStyle = '#fff';
      g.beginPath();
      g.ellipse(s * 0.29, -0.1, 0.135, 0.155, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#ffb22e';
      g.beginPath();
      g.ellipse(s * 0.29, -0.09, 0.115, 0.135, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#1c0d30';
      g.beginPath();
      g.ellipse(s * 0.28, -0.085, 0.07, 0.105, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(s * 0.28 + 0.03, -0.135, 0.032, 0, TAU);
      g.fill();
    } else {
      for (const [w, col] of [[0.075, 'rgba(255,255,255,.55)'], [0.042, ink]] as const) {
        g.strokeStyle = col;
        g.lineWidth = w;
        g.beginPath();
        g.arc(s * 0.29, -0.16, 0.115, 0.45, PI - 0.45);
        g.stroke();
      }
    }
    // cheeks and whiskers
    g.fillStyle = 'rgba(255,110,150,.5)';
    g.beginPath();
    g.ellipse(s * 0.4, 0.12, 0.085, 0.055, 0, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(58,26,92,.6)';
    g.lineWidth = 0.014;
    for (const y of [0.1, 0.17]) {
      g.beginPath();
      g.moveTo(s * 0.5, y + 0.03);
      g.lineTo(s * 0.61, y);
      g.stroke();
    }
  }
  g.strokeStyle = ink;
  g.lineWidth = 0.03;
  g.beginPath();
  g.arc(-0.055, 0.19, 0.055, 0.1, PI - 0.3);
  g.moveTo(0.11, 0.19);
  g.arc(0.055, 0.19, 0.055, 0.3, PI - 0.1);
  g.stroke();
  g.restore();
}

/** the hour hand ends in a paw, the minute hand in a fish */
export function buildHands() {
  const make = (draw: (b: ModelBuilder) => void) => {
    const b = new ModelBuilder();
    draw(b);
    const g = b.build('hand');
    g.traverse((o) => ((o as THREE.Mesh).castShadow = false));
    return g;
  };
  const dark = '#2a1a5e';
  const hour = make((b) => {
    b.box(0.085, 0.5, 0.035, { y: 0.17, color: dark, r: 0.016, finish: 'gloss' });
    b.sphere(0.115, { y: 0.44, sz: 0.24, sy: 0.88, color: dark, finish: 'gloss', seg: 20 });
    for (const [x, y] of [[-0.115, 0.52], [-0.042, 0.585], [0.042, 0.585], [0.115, 0.52]]) b.sphere(0.044, { x, y, sz: 0.45, sy: 1.2, color: dark, finish: 'gloss', seg: 14 });
    b.sphere(0.06, { y: 0.435, z: 0.026, sz: 0.2, sy: 0.84, color: '#ff9cc0', finish: 'satin', seg: 14 });
  });
  const minute = make((b) => {
    b.box(0.05, 0.86, 0.03, { y: 0.3, color: dark, r: 0.012, finish: 'gloss' });
    b.sphere(0.085, { y: 0.7, sx: 0.62, sy: 1.5, sz: 0.24, color: '#ffce55', finish: 'metal', seg: 18 });
    b.cone(0.075, 0.12, { y: 0.55, sz: 0.3, color: '#ffce55', finish: 'metal', seg: 10 });
    b.sphere(0.013, { x: 0.018, y: 0.755, z: 0.022, color: dark, seg: 8 });
  });
  return { hour, minute };
}

export interface BenTower {
  group: THREE.Group;
  bell: THREE.Group;
  /** paints the light this far on the glass */
  show(s: FaceState): void;
  /** turns the hands to 0 … 12 */
  hands(at: number): void;
  /** hands for the real time instead of the hours that struck */
  setTime(hours: number, minutes: number): void;
  /** the windows and the face burn this bright (1 is normal) */
  shine(k: number): void;
  dispose(): void;
}

export function buildTower(o: BodyOpts & { /** pixels of the clock face */ face?: number; builder?: ModelBuilder }): BenTower {
  const group = new THREE.Group();
  const b = o.builder ?? new ModelBuilder(true);
  towerBody(b, { ...o, light: 'light' });
  const body = b.build('tower');
  group.add(body);
  const lamps: THREE.MeshStandardMaterial[] = [];
  body.traverse((m) => m.userData.tag === 'light' && lamps.push((m as THREE.Mesh).material as THREE.MeshStandardMaterial));

  const bb = new ModelBuilder(true);
  bellBody(bb);
  const bell = bb.build('bell');
  bell.position.set(0, BELL_Y, 0.42);
  group.add(bell);

  const size = o.face ?? 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d')!;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const glass = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  const faceGeo = new THREE.CircleGeometry(1.0, 64);
  const turns: { hour: THREE.Group; minute: THREE.Group }[] = [];
  for (let f = 0; f < (o.sides ?? 4); f++) {
    const side = new THREE.Group();
    side.rotation.y = (f * PI) / 2;
    const face = new THREE.Mesh(faceGeo, glass);
    face.position.z = HALF + 0.06;
    const h = buildHands();
    h.hour.position.z = HALF + 0.1;
    h.minute.position.z = HALF + 0.145;
    const nb = new ModelBuilder(true);
    nb.sphere(0.075, { sz: 0.6, color: '#ff8fb8', finish: 'gloss', seg: 18 });
    nb.torus(0.082, 0.017, { color: BRASS, finish: 'metal', seg: 22 });
    const nose = nb.build('nose');
    nose.position.z = HALF + 0.18;
    side.add(face, h.hour, h.minute, nose);
    group.add(side);
    turns.push(h);
  }
  let last = '';
  return {
    group,
    bell,
    show(s) {
      const key = `${s.at.toFixed(3)}|${s.awake}`;
      if (key === last) return;
      last = key;
      paintFace(g, size, s);
      map.needsUpdate = true;
    },
    hands(at) {
      for (const t of turns) {
        t.hour.rotation.z = -(at / 12) * TAU;
        t.minute.rotation.z = -(at % 1) * TAU;
      }
    },
    setTime(hours, minutes) {
      for (const t of turns) {
        t.hour.rotation.z = -(((hours % 12) + minutes / 60) / 12) * TAU;
        t.minute.rotation.z = -(minutes / 60) * TAU;
      }
    },
    shine(k) {
      glass.color.setScalar(k);
      for (const l of lamps) l.emissiveIntensity = 0.55 * k;
    },
    dispose() {
      map.dispose();
      glass.dispose();
      faceGeo.dispose();
    },
  };
}
