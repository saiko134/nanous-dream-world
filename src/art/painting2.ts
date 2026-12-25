/**
 * "Dudley's Wildest Dream": the second painting of the album, made the same way
 * as the first (painting.ts). Eight other worlds, and in the middle of them
 * Dudley, wide awake on a golden moon, looking at all of it.
 */
import { mulberry32 } from '../core/util';
import { S, TAU, cloud, crown, dot, glow, land, mix, oval, petal, see, sheet, sky, sow, star, stream, stroke, type C, type P } from './brush';
import { dudley } from './models';
import { H, W, blend, flowers, grass, inLight, mushroom, p, place, trunk, type Put, type World } from './painting';
import { PAINTING } from '../config/album';

/** a filled shape through points, corners stay sharp */
function shape(c: C, pts: P[], fill: string | CanvasGradient) {
  c.fillStyle = fill;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}
const fade = (c: C, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) => {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [k, col] of stops) g.addColorStop(k, col);
  return g;
};
const row = (n: number, f: (i: number, k: number) => P): P[] => Array.from({ length: n }, (_, i) => f(i, i / (n - 1)));

/* ---------------- things that are painted by hand ---------------- */

/** a round tower with a pointed roof, light from the upper left */
function tower(c: C, x: number, y: number, w: number, h: number, o: { wall: [string, string]; roof: [string, string]; top?: number; lit?: string }) {
  c.fillStyle = fade(c, x - w / 2, 0, x + w / 2, 0, [[0, mix(o.wall[0], '#ffffff', 0.25)], [0.35, o.wall[0]], [1, o.wall[1]]]);
  c.fillRect(x - w / 2, y - h, w, h);
  oval(c, x, y, w / 2, w * 0.1, o.wall[1]);
  // battlements under the roof
  c.fillStyle = fade(c, x - w * 0.62, 0, x + w * 0.62, 0, [[0, '#ffffff'], [0.4, o.wall[0]], [1, o.wall[1]]]);
  c.fillRect(x - w * 0.62, y - h - w * 0.16, w * 1.24, w * 0.2);
  const t = o.top ?? w * 1.9;
  shape(c, [[x - w * 0.72, y - h - w * 0.14], [x, y - h - t], [x + w * 0.72, y - h - w * 0.14]], fade(c, x - w * 0.7, 0, x + w * 0.7, 0, [[0, mix(o.roof[0], '#ffffff', 0.35)], [0.45, o.roof[0]], [1, o.roof[1]]]));
  oval(c, x, y - h - w * 0.14, w * 0.72, w * 0.12, o.roof[1]);
  // a flag on the tip
  stroke(c, [[x, y - h - t], [x, y - h - t - w * 0.5]], 0.012, '#ffe9a8');
  shape(c, [[x, y - h - t - w * 0.5], [x + w * 0.5, y - h - t - w * 0.36], [x, y - h - t - w * 0.22]], '#ff7fb0');
  const lit = o.lit ?? '#ffe27a';
  for (const k of [0.28, 0.62]) {
    glow(c, x - w * 0.05, y - h * k, w * 0.42, lit, 0.5);
    oval(c, x - w * 0.05, y - h * k, w * 0.09, w * 0.16, lit);
  }
}

/** a bird of fire in full flight */
function firebird(c: C, x: number, y: number, s: number) {
  glow(c, x, y, s * 1.7, '#ff9a3a', 0.5);
  glow(c, x, y, s * 0.9, '#ffe27a', 0.5);
  const feather = (ax: number, ay: number, bx: number, by: number, w: number, col: string) => {
    const [dx, dy] = [bx - ax, by - ay];
    const l = Math.hypot(dx, dy);
    const [nx, ny] = [-dy / l, dx / l];
    c.fillStyle = fade(c, ax, ay, bx, by, [[0, mix(col, '#7a0a1c', 0.35)], [0.55, col], [1, '#ffe98a']]);
    c.beginPath();
    c.moveTo(ax, ay);
    c.quadraticCurveTo(ax + dx * 0.55 + nx * w, ay + dy * 0.55 + ny * w, bx, by);
    c.quadraticCurveTo(ax + dx * 0.55 - nx * w, ay + dy * 0.55 - ny * w, ax, ay);
    c.fill();
  };
  const cols = ['#e0301c', '#ff5a1c', '#ff8a24', '#ffb52e'];
  // the tail streams out behind
  for (let i = 0; i < 9; i++) {
    const a = 1.75 + (i - 4) * 0.13;
    feather(x + s * 0.03, y + s * 0.22, x + Math.cos(a) * s * (1.25 - Math.abs(i - 4) * 0.08), y + s * 0.22 + Math.sin(a) * s * (1.2 - Math.abs(i - 4) * 0.08), s * 0.07, cols[i % 4]);
  }
  for (const d of [-1, 1])
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 11 - r; i++) {
        const u = i / (10 - r);
        // along the arm, and from there fanned outwards
        const ax = x + d * s * (0.08 + 0.52 * u);
        const ay = y - s * (0.05 + 0.34 * Math.sin(u * 1.9));
        const a = (d > 0 ? 0 : Math.PI) + d * (1.05 - 1.75 * u);
        const len = s * (0.92 - r * 0.24) * (0.62 + 0.5 * u);
        feather(ax, ay, ax + Math.cos(a) * len, ay + Math.sin(a) * len, s * 0.075, cols[(r + (i % 2)) % 4]);
      }
  // body, neck and head
  oval(c, x, y + s * 0.05, s * 0.15, s * 0.29, fade(c, x - s * 0.15, 0, x + s * 0.15, 0, [[0, '#ffd35c'], [0.5, '#ff7a24'], [1, '#c4281c']]));
  oval(c, x + s * 0.02, y - s * 0.3, s * 0.115, s * 0.125, '#ff8a2a');
  shape(c, [[x + s * 0.11, y - s * 0.34], [x + s * 0.27, y - s * 0.27], [x + s * 0.11, y - s * 0.23]], '#ffe27a');
  for (let i = 0; i < 4; i++) feather(x, y - s * 0.38, x - s * (0.03 + i * 0.075), y - s * (0.66 - i * 0.03), s * 0.03, cols[i]);
  dot(c, x + s * 0.05, y - s * 0.32, s * 0.032, '#3a0a18');
  dot(c, x + s * 0.06, y - s * 0.333, s * 0.012, '#ffffff');
}

/** rays of a spotlight that comes down from the ceiling */
function beam(c: C, x: number, y: number, a: number, len: number, wide: number, col: string, k: number) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.translate(x, y);
  c.rotate(a);
  const g = c.createLinearGradient(0, 0, 0, len);
  g.addColorStop(0, see(col, k));
  g.addColorStop(1, see(col, 0));
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-0.03, 0);
  c.lineTo(0.03, 0);
  c.lineTo(wide, len);
  c.lineTo(-wide, len);
  c.fill();
  c.restore();
}

/* ---------------- the eight worlds ---------------- */

const WORLDS: World[] = [
  {
    // a castle in the clouds, under a sky full of stars
    at: [0, 0],
    sun: '#ffe6ff',
    dusk: '#3a2a94',
    back(c) {
      sky(c, -0.2, -0.2, 5, 3.6, [[0, '#17124f'], [0.32, '#41308f'], [0.6, '#8a5fd0'], [0.82, '#f09ac8'], [1, '#ffd8c0']]);
      const r = mulberry32(12);
      for (let i = 0; i < 90; i++) glow(c, r() * 4.6, 0.2 + r() * 1.3, 0.2 + r() * 0.45, ['#ff9ad8', '#8f7cff', '#6fc4ff'][Math.floor(r() * 3)], 0.06 + r() * 0.07);
      sow(6, 420, -0.1, -0.1, 4.8, 1.7, (x, y, q) => dot(c, x, y, 0.004 + q() ** 4 * 0.015, ['#ffffff', '#ffe9b8', '#d4dcff'][Math.floor(q() * 3)]));
      sow(9, 14, 0.1, 0.05, 4.3, 1.1, (x, y, q) => star(c, x, y, 0.06 + q() * 0.1, '#ffffff', 0.9));
      cloud(c, 0.4, 1.7, 1.7, 0.36, '#f7dcff', '#8f74d8', 1, 0.75);
      cloud(c, 3.9, 1.5, 1.6, 0.34, '#ffe6f4', '#a880d8', 2, 0.75);
      // the castle, built on a cloud of its own
      const wall: [string, string] = ['#f6eaff', '#a48fe0'];
      const roof: [string, string] = ['#7f8cf5', '#4038a0'];
      const pink: [string, string] = ['#ff9ac8', '#b8488f'];
      glow(c, 2.55, 0.9, 1.0, '#ffe0f4', 0.45);
      tower(c, 2.18, 1.42, 0.2, 0.46, { wall, roof });
      tower(c, 2.92, 1.42, 0.2, 0.42, { wall, roof });
      c.fillStyle = fade(c, 2.2, 0, 2.95, 0, [[0, '#fbf2ff'], [0.4, '#e6d8fa'], [1, '#a48fe0']]);
      c.fillRect(2.2, 1.04, 0.72, 0.42);
      for (let i = 0; i < 8; i++) c.fillRect(2.2 + i * 0.09, 0.985, 0.055, 0.07);
      tower(c, 2.4, 1.2, 0.15, 0.42, { wall, roof: pink });
      tower(c, 2.72, 1.2, 0.15, 0.5, { wall, roof: pink });
      tower(c, 2.56, 1.1, 0.21, 0.54, { wall, roof, top: 0.44 });
      oval(c, 2.56, 1.4, 0.075, 0.13, '#7a4a9c');
      glow(c, 2.56, 1.38, 0.16, '#ffcf7a', 0.7);
      cloud(c, 2.56, 1.62, 1.55, 0.4, '#ffffff', '#c0a4ec', 5);
      // a stair of small clouds
      for (const [x, y, w, s] of [[1.75, 1.86, 0.5, 7], [1.36, 2.02, 0.44, 8], [1.0, 1.9, 0.4, 9]]) cloud(c, x, y, w, 0.17, '#ffffff', '#c8aef0', s);
      cloud(c, 0.7, 2.42, 2.1, 0.5, '#ffffff', '#c4a0e8', 10);
      cloud(c, 2.6, 2.46, 2.3, 0.52, '#fff6fb', '#dca4d8', 11);
      cloud(c, 4.1, 2.44, 1.5, 0.5, '#fff2f4', '#e8a8c8', 12);
      cloud(c, 1.6, 2.62, 2.4, 0.42, '#ffffff', '#d4b0ec', 13);
      cloud(c, 3.5, 2.68, 2.2, 0.42, '#fff8f4', '#f0b4c8', 14);
    },
  },
  {
    // a volcano wakes up
    at: [1, 0],
    sun: '#ffc890',
    dusk: '#4a1238',
    back(c) {
      sky(c, 3.4, -0.2, 5, 3.6, [[0, '#2a0f3c'], [0.3, '#7a1f48'], [0.58, '#e0502e'], [0.8, '#ffa24a'], [1, '#ffd98a']]);
      const r = mulberry32(3);
      for (let i = 0; i < 60; i++) glow(c, 3.8 + r() * 4.2, r() * 1.2, 0.25 + r() * 0.5, ['#ff6a3a', '#ffb04a', '#c43a7a'][Math.floor(r() * 3)], 0.07 + r() * 0.08);
      cloud(c, 4.35, 0.42, 1.5, 0.4, '#e88a6a', '#5a1c48', 21, 0.8);
      cloud(c, 7.7, 0.38, 1.3, 0.36, '#f09a70', '#6a2048', 22, 0.75);
      // the mountain
      glow(c, 5.5, 0.62, 1.1, '#ffb04a', 0.55);
      const side: P[] = [[3.5, 2.05], [4.1, 1.76], [4.62, 1.36], [5.02, 0.86], [5.24, 0.62], [5.36, 0.66], [5.5, 0.62], [5.66, 0.67], [5.78, 0.6], [6.0, 0.86], [6.42, 1.4], [7.0, 1.78], [7.6, 1.96], [8.4, 2.1]];
      land(c, side, 2.7, ['#8a3a44', '#5c2444', '#3c1a40', '#2c1238'], { seed: 7, dabs: 900, dab: 0.06, rim: '#ffb07a', edge: 0.035 });
      for (const [a, b, w] of [[[5.36, 0.66], [5.2, 1.7], 0.05], [[5.6, 0.66], [5.86, 1.6], 0.055], [[5.48, 0.64], [5.52, 1.95], 0.07]] as const) {
        const line: P[] = row(7, (i, k) => [a[0] + (b[0] - a[0]) * k + Math.sin(i * 2.1 + w * 90) * 0.055 * k, a[1] + (b[1] - a[1]) * k]);
        for (const [q, col] of [[2.6, '#c4281c'], [1.7, '#ff6a1c'], [0.85, '#ffd84a']] as const) stream(c, line, w * q * 0.5, w * q * 1.7, [col]);
        for (const [x, y] of line) glow(c, x, y, 0.16, '#ff8a2a', 0.3);
      }
      // it throws sparks into the air
      sow(11, 170, 5.0, -0.05, 1.05, 0.72, (x, y, q) => {
        const k = 1 - Math.min(1, Math.abs(x - 5.51) / (0.12 + (0.7 - y) * 0.75));
        if (k > 0) dot(c, x, y, 0.01 + q() * 0.028 * k, ['#ffe27a', '#ff8a2a', '#ff4a2a', '#ffffff'][Math.floor(q() * 4)]);
      });
      for (let i = 0; i < 7; i++) stroke(c, row(6, (_, k) => [5.51 + (i - 3) * 0.17 * k ** 0.8, 0.64 - Math.sin(k * 2.3) * (0.62 - Math.abs(i - 3) * 0.08)]), 0.02, see('#ffd84a', 0.8));
      cloud(c, 5.35, 0.13, 1.1, 0.3, '#ffb08a', '#6a2448', 23, 0.7);
      firebird(c, 6.78, 0.62, 0.52);
      // black rock in front, and a river of fire between the stones
      const front: P[] = [[3.4, 2.2], [4.2, 2.04], [5, 2.12], [5.8, 2.02], [6.6, 2.12], [7.4, 2.0], [8.3, 2.08]];
      land(c, front, 3.3, ['#7a3440', '#4c1f3c', '#331438'], { seed: 9, dabs: 700, rim: '#ff9a5a', edge: 0.03 });
      const lava = row(9, (i, k): P => [5.52 + Math.sin(i * 1.1) * 0.3 * k, 1.95 + k * 0.75]);
      stream(c, lava, 0.1, 0.62, ['#a81c18', '#ff5a1c', '#ffa62e', '#ffe98a']);
      for (const [x, y] of lava) glow(c, x, y, 0.32, '#ff8a2a', 0.28);
      crown(c, 4.3, 2.52, 0.5, 0.06, ['#2c1238', '#5c2444', '#a8505a', '#ffb07a'], 70, 0.055, 31);
      crown(c, 7.5, 2.52, 0.55, 0.06, ['#2c1238', '#5c2444', '#a8505a', '#ffb07a'], 80, 0.055, 32);
    },
  },
  {
    // behind the garden gate
    at: [0, 1],
    sun: '#fff6c8',
    dusk: '#1f4a52',
    back(c) {
      sky(c, -0.2, 1.95, 5, 3.55, [[0, '#7fd0f0'], [0.4, '#c4ecf0'], [0.75, '#fdf4d0'], [1, '#ffe9b0']]);
      glow(c, 0.9, 2.9, 1.3, '#fff6c0', 0.55);
      cloud(c, 2.9, 3.05, 1.2, 0.24, '#ffffff', '#a8d4e8', 41, 0.9);
      cloud(c, 1.9, 2.86, 0.8, 0.17, '#ffffff', '#b8dcec', 42, 0.85);
      land(c, [[-0.3, 3.5], [0.6, 3.32], [1.5, 3.44], [2.4, 3.28], [3.4, 3.44], [4.6, 3.3]], 4.6, ['#a8dc8a', '#7cc474', '#5aa868'], { seed: 14, dabs: 500, rim: '#e8f8a8' });
      for (const [x, y, q] of [[0.24, 3.5, 0.3], [3.4, 3.52, 0.34], [3.86, 3.46, 0.28], [2.02, 3.44, 0.22]]) {
        trunk(c, x, y - q * 0.5, y, q * 0.13, 0, ['#5a3a34', '#8a6048', '#c49868'], 5);
        crown(c, x, y - q * 0.86, q * 0.52, q * 0.5, ['#1f6a4a', '#48a05a', '#8fd06a', '#e0f490'], 130, 0.055, Math.round(x * 10));
      }
      const mid: P[] = [[-0.3, 3.86], [0.7, 3.74], [1.8, 3.82], [2.8, 3.72], [3.7, 3.84], [4.6, 3.76]];
      land(c, mid, 5.4, ['#8fd06a', '#5cb45c', '#3a8f56', '#2a7050'], { seed: 15, dabs: 900, rim: '#dcf48a' });
      // a path of warm stones to the gate
      const path = row(9, (i, k): P => [0.6 + Math.sin(i * 0.8) * 0.16 + k * 1.2, 3.86 + k * 1.36]);
      stream(c, path, 0.16, 0.62, ['#c4925a', '#e8c088', '#f8dfae']);
      sow(17, 90, 0.4, 3.86, 1.7, 1.4, (x, y, q) => {
        const k = (y - 3.86) / 1.36;
        const cx = 0.6 + Math.sin(k * 8 * 0.8) * 0.16 + k * 1.2;
        if (Math.abs(x - cx) < 0.05 + k * 0.23) oval(c, x, y, 0.035 + k * 0.05, 0.014 + k * 0.02, ['#f8e8c8', '#d0a070', '#b88458'][Math.floor(q() * 3)]);
      });
      grass(c, mid, 260, 0.07, ['#2a7050', '#5cb45c', '#c8f08a'], 16, 0.12);
      flowers(c, 18, 60, 0.0, 4.0, 4.3, 0.26, ['#ff7fae', '#ffd35c', '#ffffff', '#b48cff', '#ff9a5a']);
      land(c, [[-0.3, 4.72], [0.9, 4.84], [2.2, 4.76], [3.4, 4.84], [4.6, 4.74]], 5.6, ['#5cb45c', '#348a50', '#1f6a4a'], { seed: 19, dabs: 600, rim: '#c8ee7a' });
      flowers(c, 20, 80, -0.05, 4.86, 4.3, 0.36, ['#ff5f9a', '#ffe27a', '#ffffff', '#8f7cff', '#ff7a4a'], 0.026);
      mushroom(c, 2.1, 5.06, 0.15, '#e5343c');
      mushroom(c, 2.24, 5.09, 0.1, '#ff8a4a');
    },
  },
  {
    // a meadow that hums
    at: [1, 1],
    sun: '#ffeaa0',
    dusk: '#6a3a1c',
    back(c) {
      sky(c, 3.4, 1.95, 5, 3.55, [[0, '#ffc45a'], [0.35, '#ffe08a'], [0.7, '#fff4c8'], [1, '#fffbe4']]);
      // a big low sun
      glow(c, 6.9, 3.16, 1.5, '#fff2b0', 0.75);
      oval(c, 6.9, 3.16, 0.3, 0.3, '#fffbe0');
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU;
        stroke(c, [[6.9 + Math.cos(a) * 0.38, 3.16 + Math.sin(a) * 0.38], [6.9 + Math.cos(a) * (0.6 + (i % 2) * 0.2), 3.16 + Math.sin(a) * (0.6 + (i % 2) * 0.2)]], 0.024, see('#fff6c8', 0.55));
      }
      cloud(c, 5.2, 2.98, 1.1, 0.22, '#ffffff', '#f0c070', 51, 0.85);
      land(c, [[3.4, 3.46], [4.4, 3.3], [5.4, 3.46], [6.4, 3.36], [7.4, 3.48], [8.4, 3.36]], 4.6, ['#f8d868', '#e0b848', '#a8a848'], { seed: 24, dabs: 500, rim: '#fff4b0' });
      // golden stripes of the fields
      for (let i = 0; i < 9; i++) stroke(c, row(6, (_, k) => [3.6 + k * 4.8, 3.52 + i * 0.035 + Math.sin(k * 5 + i) * 0.03]), 0.016, see(i % 2 ? '#fff0a0' : '#b88a2c', 0.6));
      const hill: P[] = [[3.4, 3.86], [4.4, 3.76], [5.5, 3.86], [6.5, 3.74], [7.5, 3.86], [8.4, 3.76]];
      land(c, hill, 5.4, ['#c8d058', '#94b84a', '#6a9c44', '#4a8040'], { seed: 25, dabs: 900, rim: '#fbf49a' });
      grass(c, hill, 300, 0.09, ['#6a9c44', '#c8d058', '#fff49a'], 26, 0.16);
      flowers(c, 27, 130, 3.8, 3.94, 4.3, 0.36, ['#ffb52e', '#ffffff', '#ff8a5a', '#ffd35c', '#e88ac0'], 0.024);
      land(c, [[3.4, 4.76], [4.6, 4.86], [5.8, 4.76], [7, 4.86], [8.4, 4.76]], 5.6, ['#9cc04a', '#5f9440', '#3f7440'], { seed: 28, dabs: 600, rim: '#f0f48a' });
      flowers(c, 29, 100, 3.9, 4.88, 4.2, 0.34, ['#ffb52e', '#ffffff', '#ff7a5a', '#ffe27a'], 0.028);
      // drops of honey hang from the clouds, and bees fly their rounds
      for (const [x, y, q, turn] of [[4.6, 3.1, 0.07, 0.2], [5.9, 3.26, 0.06, -0.3], [6.1, 4.1, 0.075, 0.1], [7.7, 4.18, 0.07, -0.2], [4.3, 4.14, 0.06, 0.3], [5.08, 4.56, 0.07, -0.1], [6.86, 4.5, 0.06, 0.2]]) {
        c.save();
        c.setLineDash([0.03, 0.05]);
        stroke(c, [[x - q * 7, y + q * 2], [x - q * 4.4, y - q * 1.6], [x - q * 3.4, y + q * 1.2], [x - q * 1.4, y]], 0.013, see('#8a5a1c', 0.7));
        c.restore();
        c.save();
        c.translate(x, y);
        c.rotate(turn);
        for (const s of [-0.35, 0.3]) oval(c, s * q, -q * 0.75, q * 0.42, q * 0.62, 'rgba(255,255,255,.85)', s);
        oval(c, 0, 0, q, q * 0.72, '#ffc21c');
        for (const k of [-0.3, 0.2]) oval(c, k * q, 0, q * 0.13, q * 0.66, '#3a2214');
        oval(c, q * 0.78, -q * 0.05, q * 0.36, q * 0.38, '#3a2214');
        dot(c, q * 0.9, -q * 0.12, q * 0.08, '#ffffff');
        c.restore();
      }
    },
  },
  {
    // a concert in the middle of the night
    at: [0, 2],
    sun: '#ffc0f0',
    dusk: '#2a0a58',
    back(c) {
      sky(c, -0.2, 4.45, 5, 3.55, [[0, '#1a0a48'], [0.35, '#4a1490'], [0.7, '#b02a9c'], [1, '#ff6fa8']]);
      sow(33, 200, -0.1, 4.9, 4.7, 1.0, (x, y, q) => dot(c, x, y, 0.004 + q() ** 3 * 0.013, '#ffffff'));
      // a city that stays up late
      const r = mulberry32(35);
      for (let i = 0; i < 22; i++) {
        const x = -0.2 + i * 0.22;
        const h = 0.3 + r() * 0.62;
        c.fillStyle = fade(c, 0, 6.35 - h, 0, 6.4, [[0, '#3a1a80'], [1, '#8a2a9c']]);
        c.fillRect(x, 6.4 - h, 0.2, h);
        for (let k = 0; k < 9; k++) if (r() < 0.62) dot(c, x + 0.05 + (k % 2) * 0.09, 6.46 - h + Math.floor(k / 2) * 0.13, 0.014, ['#ffe27a', '#ff9ad8', '#8fe8ff'][Math.floor(r() * 3)]);
      }
      // stage lights
      for (const [x, a, col] of [[0.3, -0.42, '#ff4fa0'], [1.15, -0.12, '#ffd35c'], [1.95, 0.1, '#5fd4ff'], [2.8, 0.2, '#b07bff'], [3.6, 0.44, '#ff7a5a']] as const) {
        beam(c, x, 5.08, a, 2.2, 0.5, col, 0.55);
        glow(c, x, 5.1, 0.2, col, 0.95);
      }
      for (let i = 0; i < 26; i++) stroke(c, [[-0.1 + i * 0.17, 5.06], [0.02 + i * 0.17, 5.0]], 0.02, '#3a2060');
      stroke(c, [[-0.2, 5.0], [2, 5.02], [4.4, 5.0]], 0.032, '#5a3a90');
      stroke(c, [[-0.2, 5.1], [2, 5.12], [4.4, 5.1]], 0.032, '#5a3a90');
      // the floor of the stage, with a grid of light
      land(c, [[-0.3, 6.42], [1.2, 6.38], [2.6, 6.42], [4.6, 6.38]], 8, ['#d43a9c', '#7a1f94', '#3a1470'], { seed: 36, dabs: 300, dab: 0.05, rim: '#ffd0f4', edge: 0.035 });
      for (let i = -12; i < 22; i++) stroke(c, [[2.1 + (i - 5) * 0.16, 6.42], [2.1 + (i - 5) * 0.62, 7.75]], 0.011, see('#ff9ae8', 0.55));
      for (const y of [6.5, 6.62, 6.8, 7.04, 7.36]) stroke(c, [[-0.2, y], [2.1, y + 0.012], [4.5, y]], 0.011, see('#ff9ae8', 0.55));
      // music in the air
      const note = (x: number, y: number, s: number, col: string, two: boolean) => {
        glow(c, x, y, s * 1.6, col, 0.4);
        for (const d of two ? [0, 1] : [0]) {
          oval(c, x + d * s * 0.75, y + d * -s * 0.12, s * 0.24, s * 0.17, col, -0.35);
          stroke(c, [[x + d * s * 0.75 + s * 0.2, y - d * s * 0.12], [x + d * s * 0.75 + s * 0.2, y - s * 0.9 - d * s * 0.12]], s * 0.09, col);
        }
        if (two) stroke(c, [[x + s * 0.2, y - s * 0.9], [x + s * 0.95, y - s * 1.02]], s * 0.2, col);
        else stroke(c, [[x + s * 0.2, y - s * 0.9], [x + s * 0.4, y - s * 0.66], [x + s * 0.5, y - s * 0.42]], s * 0.1, col);
      };
      note(0.62, 5.42, 0.17, '#ffe27a', true);
      note(1.95, 5.4, 0.15, '#8fe8ff', false);
      note(3.02, 5.56, 0.17, '#ff9ad8', true);
      note(0.24, 6.74, 0.13, '#c9a6ff', false);
      note(2.02, 6.72, 0.14, '#ffe27a', false);
    },
  },
  {
    // a workshop full of wheels
    at: [1, 2],
    sun: '#fff2d0',
    dusk: '#17464e',
    back(c) {
      sky(c, 3.4, 4.45, 5, 3.55, [[0, '#8fe0dc'], [0.5, '#c4f2e6'], [1, '#fff2d8']]);
      // striped wallpaper
      for (let i = 0; i < 26; i++) {
        c.fillStyle = see(i % 2 ? '#5cc4c0' : '#f4fff8', 0.36);
        c.fillRect(3.4 + i * 0.19, 4.45, 0.19, 2.05);
      }
      const gear = (x: number, y: number, q: number, n: number, a: string, b: string, t = 0) => {
        oval(c, x + q * 0.09, y + q * 0.12, q * 1.06, q * 1.06, see('#17464e', 0.25));
        c.fillStyle = fade(c, x - q, y - q, x + q, y + q, [[0, mix(a, '#ffffff', 0.4)], [0.5, a], [1, b]]);
        c.beginPath();
        for (let i = 0; i < n * 4; i++) {
          const k = (i / (n * 4)) * TAU + t;
          const w = i % 4 < 2 ? q * 1.12 : q * 0.9;
          c.lineTo(x + Math.cos(k) * w, y + Math.sin(k) * w);
        }
        c.closePath();
        c.fill();
        oval(c, x, y, q * 0.68, q * 0.68, b);
        oval(c, x - q * 0.03, y - q * 0.03, q * 0.62, q * 0.62, mix(a, '#ffffff', 0.15));
        for (let i = 0; i < 5; i++) {
          const k = (i / 5) * TAU + t;
          oval(c, x + Math.cos(k) * q * 0.38, y + Math.sin(k) * q * 0.38, q * 0.13, q * 0.13, b);
        }
        oval(c, x, y, q * 0.15, q * 0.15, '#fff6dc');
      };
      gear(4.72, 5.42, 0.3, 12, '#ffb54a', '#c4701c');
      gear(5.24, 5.2, 0.21, 9, '#ff8a7a', '#c0404a', 0.2);
      gear(5.72, 5.5, 0.17, 8, '#7fc4f4', '#2f6fb8', 0.1);
      gear(7.28, 5.36, 0.27, 11, '#c9a6ff', '#7a4ad0', 0.3);
      gear(7.72, 5.62, 0.17, 8, '#ffd35c', '#c88a1c');
      // a round window, with the sun in it
      oval(c, 6.46, 5.34, 0.38, 0.38, '#a86a3a');
      oval(c, 6.45, 5.33, 0.33, 0.33, fade(c, 6.2, 5, 6.7, 5.66, [[0, '#fffbe0'], [1, '#ffd98a']]));
      stroke(c, [[6.12, 5.33], [6.78, 5.33]], 0.035, '#a86a3a');
      stroke(c, [[6.45, 5.0], [6.45, 5.66]], 0.035, '#a86a3a');
      beam(c, 6.3, 5.4, 0.5, 2.0, 0.7, '#fff0b0', 0.34);
      // shelves and a floor of planks
      for (const [y, a, b, d] of [[6.34, '#d08a4c', '#8a4c2c', 0.09], [7.4, '#b8743c', '#6a3820', 0.16]] as const) {
        c.fillStyle = fade(c, 0, y, 0, y + d, [[0, mix(a, '#ffffff', 0.35)], [0.3, a], [1, b]]);
        c.fillRect(3.4, y, 5, d);
      }
      c.fillStyle = fade(c, 0, 6.43, 0, 7.4, [[0, '#3f8f94'], [0.25, '#6fc4c0'], [1, '#a8e4d8']]);
      c.fillRect(3.4, 6.43, 5, 0.97);
      sow(43, 70, 3.8, 6.5, 4.4, 0.7, (x, y, q) => star(c, x, y, 0.02 + q() * 0.035, '#fffbe0', 0.45));
      // wood shavings and forgotten screws
      sow(44, 90, 3.8, 7.42, 4.3, 0.1, (x, y, q) => stroke(c, [[x, y], [x + 0.02, y - 0.025], [x + 0.045, y]], 0.011, ['#ffe0b0', '#f0b878', '#ffffff'][Math.floor(q() * 3)]));
    },
  },
  {
    // a lagoon that lights up at night
    at: [0, 3],
    sun: '#c8f8ff',
    dusk: '#14145c',
    back(c) {
      sky(c, -0.2, 6.95, 5, 3.35, [[0, '#1c1860'], [0.4, '#33349c'], [0.62, '#5a6ad8'], [1, '#2a8fc0']]);
      sow(51, 170, -0.1, 7.4, 4.7, 0.7, (x, y, q) => dot(c, x, y, 0.004 + q() ** 3 * 0.014, '#ffffff'));
      // the moon, and its road over the water
      glow(c, 1.98, 7.86, 0.95, '#fff2c8', 0.55);
      oval(c, 1.98, 7.86, 0.23, 0.23, '#fff8dc');
      for (const [x, y, q] of [[1.9, 7.8, 0.04], [2.06, 7.92, 0.05], [2.04, 7.76, 0.025]]) oval(c, x, y, q, q * 0.9, see('#e8cf90', 0.6));
      const water: P[] = row(12, (i, k) => [-0.3 + k * 4.9, 8.32 + Math.sin(i * 1.3) * 0.012]);
      land(c, water, 10.4, ['#7f9cf0', '#3f5cd0', '#2a3aa8', '#1c2080'], { seed: 52, dabs: 900, dab: 0.08, rim: '#dce8ff', edge: 0.022, flat: 0 });
      sow(53, 150, 1.5, 8.34, 0.95, 0.62, (x, y, q) => {
        const k = (y - 8.34) / 0.62;
        if (Math.abs(x - 1.98) < 0.09 + k * 0.3) stroke(c, [[x - 0.05 - q() * 0.05, y], [x + 0.05 + q() * 0.05, y]], 0.013, see('#fff6d0', 0.85 - k * 0.45));
      });
      // hills of an island
      land(c, [[2.6, 8.36], [2.9, 8.2], [3.3, 8.08], [3.7, 8.2], [4.6, 8.14]], 8.38, ['#4a3f9c', '#2c2a78'], { seed: 54, dabs: 160, dab: 0.04, rim: '#9aa4ff', edge: 0.02 });
      // below the water line everything glows
      const sea: P[] = row(14, (i, k) => [-0.3 + k * 4.9, 8.78 + Math.sin(i * 1.5) * 0.045]);
      land(c, sea, 10.4, ['#38a8d8', '#2a5cc0', '#26308f', '#1a1a66'], { seed: 55, dabs: 800, dab: 0.08, flat: 0.3 });
      stroke(c, sea, 0.05, '#c8f4ff');
      stroke(c, sea.map(([x, y]): P => [x, y + 0.045]), 0.03, see('#5fe8ff', 0.8));
      for (const [x, a] of [[0.7, 0.12], [1.7, 0.02], [2.6, -0.05], [3.4, -0.14]]) beam(c, x, 8.8, a, 1.3, 0.24, '#8ff0ff', 0.26);
      land(c, [[-0.3, 9.72], [0.8, 9.6], [1.9, 9.72], [3, 9.62], [4.6, 9.7]], 10.4, ['#6a7ae8', '#4448b8', '#2a2a80'], { seed: 56, dabs: 420, rim: '#a8b8ff' });
      const r = mulberry32(57);
      for (let i = 0; i < 13; i++) {
        const x = 0.1 + i * 0.32;
        const y = 9.72 + r() * 0.1;
        const col = ['#ff7fd8', '#5ff0e0', '#b48cff', '#ffb07a'][i % 4];
        for (let k = 0; k < 4; k++) {
          const a = -Math.PI / 2 + (k - 1.5) * 0.36;
          const l = 0.16 + r() * 0.16;
          stroke(c, [[x, y], [x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.55], [x + Math.cos(a) * l * 0.8, y + Math.sin(a) * l]], 0.034, col);
          glow(c, x + Math.cos(a) * l * 0.8, y + Math.sin(a) * l, 0.07, col, 0.8);
        }
      }
      // three small jellies further away
      for (const [x, y, q, col] of [[1.12, 9.16, 0.12, '#ffb0f0'], [3.12, 9.12, 0.1, '#a8fff0'], [2.18, 9.32, 0.085, '#d0b8ff']] as const) {
        glow(c, x, y, q * 3, col, 0.4);
        c.fillStyle = see(col, 0.75);
        c.beginPath();
        c.ellipse(x, y, q, q * 0.85, 0, Math.PI, TAU);
        c.fill();
        for (let k = -2; k <= 2; k++) stroke(c, row(5, (i, u) => [x + k * q * 0.36 + Math.sin(i * 1.6 + k) * q * 0.14, y + u * q * 2]), q * 0.1, see(col, 0.7));
      }
      sow(58, 90, 0, 8.9, 4.3, 1.0, (x, y, q) => {
        c.strokeStyle = see('#d8fbff', 0.6);
        c.lineWidth = 0.006;
        c.beginPath();
        c.arc(x, y, 0.01 + q() * 0.026, 0, TAU);
        c.stroke();
      });
    },
  },
  {
    // a ball at the palace
    at: [1, 3],
    sun: '#ffe2a8',
    dusk: '#4a1030',
    back(c) {
      sky(c, 3.4, 6.95, 5, 3.35, [[0, '#7a1434'], [0.5, '#b8324e'], [1, '#e8705a']]);
      // damask on the walls
      for (let y = 0; y < 7; y++)
        for (let x = 0; x < 14; x++) {
          const [px, py] = [3.7 + x * 0.35 + (y % 2) * 0.175, 7.5 + y * 0.24];
          c.fillStyle = see('#ff9a7a', 0.26);
          c.beginPath();
          c.moveTo(px, py - 0.09);
          c.bezierCurveTo(px + 0.1, py - 0.03, px + 0.03, py + 0.03, px, py + 0.09);
          c.bezierCurveTo(px - 0.03, py + 0.03, px - 0.1, py - 0.03, px, py - 0.09);
          c.fill();
        }
      // tall windows with the night behind them
      for (const x of [4.98, 6.98]) {
        c.fillStyle = '#e8b04a';
        c.beginPath();
        c.moveTo(x - 0.27, 8.98);
        c.lineTo(x - 0.27, 7.96);
        c.arc(x, 7.96, 0.27, Math.PI, TAU);
        c.lineTo(x + 0.27, 8.98);
        c.fill();
        c.fillStyle = fade(c, 0, 7.7, 0, 8.95, [[0, '#1f1a6a'], [0.7, '#5a4ac0'], [1, '#c87ad0']]);
        c.beginPath();
        c.moveTo(x - 0.22, 8.94);
        c.lineTo(x - 0.22, 7.96);
        c.arc(x, 7.96, 0.22, Math.PI, TAU);
        c.lineTo(x + 0.22, 8.94);
        c.fill();
        sow(Math.round(x * 10), 26, x - 0.2, 7.78, 0.4, 0.9, (a, b, q) => dot(c, a, b, 0.005 + q() * 0.009, '#ffffff'));
        for (const k of [-0.075, 0.075]) stroke(c, [[x + k, 7.76], [x + k, 8.94]], 0.015, '#e8b04a');
        for (const y of [8.1, 8.4, 8.7]) stroke(c, [[x - 0.22, y], [x + 0.22, y]], 0.013, '#e8b04a');
      }
      // curtains with golden cords
      for (const [x, d] of [[4.6, 1], [5.36, -1], [6.6, 1], [7.36, -1], [3.98, 1], [7.96, -1]] as const) {
        for (let i = 0; i < 7; i++) stroke(c, [[x + d * i * 0.025, 7.5], [x + d * (i * 0.034 - 0.02), 8.2], [x + d * i * 0.018 - d * 0.06, 8.98]], 0.045, mix('#8a1230', '#ff7a70', (i % 3) / 3.4));
        stroke(c, [[x - d * 0.03, 8.24], [x + d * 0.09, 8.3], [x + d * 0.19, 8.22]], 0.028, '#ffd35c');
      }
      // a chandelier
      glow(c, 5.98, 7.92, 0.85, '#ffe6a0', 0.55);
      stroke(c, [[5.98, 7.45], [5.98, 7.7]], 0.018, '#ffd35c');
      for (const [y, w] of [[7.74, 0.17], [7.9, 0.31]] as const) {
        c.strokeStyle = '#ffd35c';
        c.lineWidth = 0.026;
        c.beginPath();
        c.ellipse(5.98, y, w, w * 0.26, 0, 0, TAU);
        c.stroke();
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU;
          const [px, py] = [5.98 + Math.cos(a) * w, y + Math.sin(a) * w * 0.26];
          stroke(c, [[px, py], [px, py - 0.055]], 0.018, '#fffaf0');
          glow(c, px, py - 0.075, 0.06, '#ffe27a', 0.95);
          dot(c, px, py + 0.04, 0.012, '#d8f0ff');
        }
      }
      // a floor of marble squares
      land(c, [[3.4, 8.98], [5, 8.97], [6.6, 8.98], [8.4, 8.97]], 10.4, ['#ffe0c0', '#e8a890', '#b8607a'], { seed: 63, dabs: 200, dab: 0.05, rim: '#ffd35c', edge: 0.045 });
      for (let j = 0; j < 6; j++)
        for (let i = -12; i < 12; i++) {
          if ((i + j) % 2) continue;
          const [k0, k1] = [(j / 6) ** 1.5, ((j + 1) / 6) ** 1.5];
          const X = (u: number, k: number) => 6 + u * (0.24 + k * 0.42);
          shape(c, [[X(i, k0), 9.02 + k0 * 1.1], [X(i + 1, k0), 9.02 + k0 * 1.1], [X(i + 1, k1), 9.02 + k1 * 1.1], [X(i, k1), 9.02 + k1 * 1.1]], see(j % 2 ? '#a83a5e' : '#c04a68', 0.42));
        }
      // a red carpet that runs to the throne
      const carpet = row(6, (_, k): P => [5.5 + k * 0.2, 8.98 + k * 1.2]);
      stream(c, carpet, 0.4, 1.15, ['#ffd35c', '#b01838', '#d8304e']);
      sow(64, 60, 3.9, 9.05, 4.2, 0.9, (x, y, q) => petal(c, x, y, 0.02 + q() * 0.02, q() * TAU, ['#ffb0c8', '#ffffff', '#ff7f9a'][Math.floor(q() * 3)]));
    },
  },
];

/* ---------------- everything that stands in it ---------------- */

const THINGS: Put[] = [
  /* the castle in the clouds */
  p('hotAirBalloon', 0, 0.56, 1.36, 1.12, { yaw: 24, pitch: 2, shade: false }),
  p('wishStar', 0, 1.52, 1.04, 0.56, { yaw: 14, pitch: 6, rot: 0.14, shade: false }),
  p('rainbowArch', 0, 3.55, 1.34, 0.66, { yaw: 16, pitch: 6, shade: false }),
  p('telescope', 0, 0.52, 2.36, 0.84, { yaw: 40, pitch: 8 }),
  p('cloudSeat', 0, 1.52, 2.42, 0.6, { yaw: 24, pitch: 12 }),
  p('harp', 0, 2.52, 2.4, 0.92, { yaw: 28, pitch: 6 }),
  p('carouselHorse', 0, 3.5, 2.42, 0.94, { yaw: 48, pitch: 6 }),
  /* the mountain of fire */
  p('dragonEgg', 0, 4.5, 1.34, 0.6, { yaw: 14, pitch: 10 }),
  p('trex', 0, 7.52, 1.62, 0.98, { yaw: -38, pitch: 6 }),
  p('tricera', 0, 4.52, 2.4, 0.66, { yaw: 42, pitch: 10 }),
  p('crystals', 1, 5.52, 2.42, 0.62, { yaw: 20, pitch: 10 }),
  p('tikiTorch', 0, 6.36, 2.38, 0.92, { yaw: 14, pitch: 6 }),
  p('tikiTorch', 0, 6.72, 2.44, 0.74, { yaw: 44, pitch: 6 }),
  p('cauldronBig', 0, 7.52, 2.44, 0.72, { yaw: 20, pitch: 14 }),
  /* the garden */
  p('gardenArch', 0, 0.56, 3.9, 1.1, { yaw: 14, pitch: 6 }),
  p('windmill', 0, 1.52, 3.84, 1.08, { yaw: 22, pitch: 4 }),
  p('appleTree', 0, 2.52, 3.88, 1.12, { yaw: 18, pitch: 6 }),
  p('birdBath', 0, 3.44, 3.76, 0.68, { yaw: 20, pitch: 14 }),
  p('gnome', 0, 0.52, 4.94, 0.88, { yaw: 14, pitch: 8 }),
  p('wheelbarrow', 0, 1.52, 4.92, 0.62, { yaw: 42, pitch: 12 }),
  p('scarecrow', 0, 2.5, 4.94, 1.02, { yaw: 12, pitch: 6 }),
  /* the meadow */
  p('sunflowerRow', 0, 4.52, 3.9, 0.98, { yaw: 14, pitch: 6 }),
  p('beehive', 0, 5.52, 3.88, 0.84, { yaw: 22, pitch: 8 }),
  p('tree', 0, 6.52, 3.86, 1.14, { yaw: 20, pitch: 6 }),
  p('tractor', 0, 7.5, 3.92, 0.7, { yaw: -42, pitch: 10 }),
  p('honeyPot', 0, 5.6, 4.92, 0.62, { yaw: 14, pitch: 12 }),
  p('cow', 0, 6.54, 4.92, 0.8, { yaw: 42, pitch: 8 }),
  p('hayBale', 0, 7.5, 4.92, 0.62, { yaw: 28, pitch: 12 }),
  p('hayBale', 0, 7.88, 4.7, 0.4, { yaw: 60, pitch: 12, behind: true }),
  /* the concert */
  p('amplifier', 0, 0.5, 6.42, 0.86, { yaw: 24, pitch: 6 }),
  p('drumKit', 0, 1.52, 6.42, 0.9, { yaw: 14, pitch: 12 }),
  p('neonHeart', 0, 2.52, 6.06, 0.66, { yaw: 8, pitch: 2, shade: false }),
  p('hJukebox', 0, 0.52, 7.4, 1.0, { yaw: 20, pitch: 6 }),
  p('guitar', 0, 1.5, 7.38, 0.96, { yaw: 14, pitch: 4 }),
  p('piano', 0, 2.52, 7.42, 0.82, { yaw: 32, pitch: 12 }),
  p('micStand', 0, 3.52, 7.42, 1.02, { yaw: 24, pitch: 4 }),
  /* the workshop */
  p('robot', 0, 5.52, 6.38, 0.92, { yaw: 14, pitch: 6 }),
  p('dollhouse', 0, 6.52, 6.38, 0.7, { yaw: 22, pitch: 8 }),
  p('toyTrain', 0, 7.5, 6.38, 0.44, { yaw: 40, pitch: 12 }),
  p('toyBlocks', 0, 4.56, 7.44, 0.62, { yaw: 24, pitch: 12 }),
  p('spinningTop', 0, 5.52, 7.42, 0.56, { yaw: 14, pitch: 10, rot: 0.12 }),
  p('sewingMachine', 0, 6.5, 7.44, 0.62, { yaw: 28, pitch: 10 }),
  p('musicBox', 0, 7.5, 7.44, 0.68, { yaw: 26, pitch: 10 }),
  /* the lagoon */
  p('jellyfish', 1, 0.52, 8.66, 0.86, { yaw: 14, pitch: 2, shade: false }),
  p('whale', 0, 1.46, 8.62, 0.52, { yaw: 40, pitch: 8, shade: false }),
  p('lighthouse', 0, 2.66, 8.42, 0.92, { yaw: 14, pitch: 4, shade: false }),
  p('sailboat', 0, 3.52, 8.62, 0.78, { yaw: 28, pitch: 4, shade: false, water: true }),
  p('coral', 0, 0.52, 9.8, 0.74, { yaw: 20, pitch: 8 }),
  p('seaweed', 0, 1.5, 9.8, 0.9, { yaw: 20, pitch: 4 }),
  p('anchorBig', 0, 2.5, 9.8, 0.86, { yaw: 24, pitch: 6, rot: -0.14 }),
  p('shells', 0, 3.5, 9.8, 0.42, { yaw: 24, pitch: 20 }),
  /* the ball */
  p('candelabra', 0, 4.46, 8.76, 0.84, { yaw: 14, pitch: 6 }),
  p('throne', 0, 5.5, 9.02, 1.08, { yaw: 12, pitch: 8 }),
  p('knight', 0, 6.52, 8.86, 1.02, { yaw: 18, pitch: 6 }),
  p('fountain', 0, 7.5, 8.96, 0.88, { yaw: 14, pitch: 12 }),
  p('weddingCake', 0, 4.52, 9.86, 0.9, { yaw: 14, pitch: 8 }),
  p('dressForm', 0, 5.36, 9.86, 0.96, { yaw: 22, pitch: 6 }),
  p('swan', 0, 6.52, 9.84, 0.66, { yaw: 38, pitch: 10 }),
  p('crownCushion', 0, 7.5, 9.84, 0.6, { yaw: 18, pitch: 14 }),
];

/** Paints it. */
export async function compose2(): Promise<HTMLCanvasElement> {
  const c = sheet(W * S, H * S);
  c.scale(S, S);
  blend(c, WORLDS);
  // clouds hide where one world ends
  for (const [x, y, w, h, a, b, s] of [
    [0.5, 2.64, 1.5, 0.28, '#ffffff', '#c4b0f0', 1],
    [1.9, 2.72, 1.5, 0.26, '#fffaf6', '#d8bce8', 2],
    [3.3, 2.7, 1.4, 0.3, '#fff4ee', '#e8b4c8', 3],
    [4.8, 2.68, 1.5, 0.3, '#ffe6c0', '#d87a58', 4],
    [6.2, 2.72, 1.6, 0.28, '#ffeec8', '#e88a5a', 5],
    [7.6, 2.68, 1.4, 0.3, '#fff0d0', '#e89a5a', 6],
    [0.4, 5.14, 1.4, 0.24, '#e8d0ff', '#6a3ab8', 7],
    [1.7, 5.18, 1.3, 0.22, '#e0c4ff', '#5a2ea8', 8],
    [6.0, 5.14, 1.4, 0.22, '#ffffff', '#a8dcd4', 9],
    [7.4, 5.12, 1.5, 0.24, '#ffffff', '#a8dcd4', 10],
    [0.5, 7.6, 1.5, 0.22, '#c8c4ff', '#3a349c', 11],
    [2.0, 7.62, 1.6, 0.2, '#d0c8ff', '#40389c', 12],
    [3.4, 7.62, 1.2, 0.22, '#e4c4f4', '#6a3a98', 13],
  ] as const)
    cloud(c, x, y, w, h, a, b, s, 0.94);
  // the workbench ends in the ceiling of the palace: a golden ledge
  c.fillStyle = fade(c, 0, 7.5, 0, 7.66, [[0, '#ffe9a0'], [0.4, '#e8a83a'], [1, '#8a4a18']]);
  c.fillRect(4.1, 7.52, 4.2, 0.13);
  for (let i = 0; i < 26; i++) dot(c, 4.18 + i * 0.16, 7.585, 0.026, '#fff6d0');

  const things = [...THINGS].sort((a, b) => Number(!!b.behind) - Number(!!a.behind) || Math.floor(a.y / PAINTING.tall) - Math.floor(b.y / PAINTING.tall) || a.y - b.y);
  for (const q of things) await place(c, q, WORLDS);
  // what glows
  for (const [x, y, q, col, a] of [
    [1.52, 0.78, 0.6, '#fff0a0', 0.5],
    [4.5, 1.1, 0.4, '#ff8a3a', 0.45],
    [5.52, 2.2, 0.45, '#ff7a3a', 0.4],
    [6.36, 1.52, 0.35, '#ffc04a', 0.65],
    [6.72, 1.74, 0.3, '#ffc04a', 0.6],
    [7.52, 1.9, 0.4, '#8aff6a', 0.45],
    [2.52, 5.74, 0.65, '#ff5fb0', 0.6],
    [0.52, 6.9, 0.5, '#ffb04a', 0.35],
    [2.66, 7.62, 0.5, '#fff2b0', 0.7],
    [0.52, 8.3, 0.6, '#c8a8ff', 0.5],
    [4.46, 8.0, 0.45, '#ffe27a', 0.55],
    [5.5, 8.5, 0.7, '#ffe6a0', 0.35],
  ] as const)
    glow(c, x, y, q, col, a);
  beam(c, 2.66, 7.62, 1.32, 2.2, 0.22, '#fff6c8', 0.5);

  /* Dudley on the moon */
  // light of every world runs towards him
  const r = mulberry32(77);
  for (let i = 0; i < 230; i++) {
    const a = (i / 230) * TAU;
    const far = 1.5 + r() * 1.5;
    stroke(
      c,
      row(6, (_, k) => {
        const d = far * (1 - k) + 0.62 * k;
        const t = a + k * 1.15;
        return [4 + Math.cos(t) * d, 5 + Math.sin(t) * d * 0.86];
      }),
      0.01 + r() * 0.024,
      see(['#ffd35c', '#ff9ad8', '#8fe8ff', '#fff6d0', '#b48cff'][i % 5], 0.1 + r() * 0.2),
    );
  }
  glow(c, 4, 4.85, 1.75, '#fff0c0', 0.6, 'source-over');
  glow(c, 4, 4.85, 1.2, '#ffe09a', 0.45);
  cloud(c, 4, 6.02, 2.5, 0.5, '#ffffff', '#c4a4e8', 71);
  // a crescent like a cradle, with dabs of gold
  c.save();
  c.beginPath();
  c.arc(4, 4.78, 1.06, 0.12, Math.PI - 0.12);
  c.arc(4, 4.36, 1.14, Math.PI - 0.52, 0.52, true);
  c.closePath();
  c.filter = `drop-shadow(0 0 ${0.05 * S}px #ffe9a8)`;
  c.fillStyle = fade(c, 3, 4.6, 5, 5.9, [[0, '#fff8d8'], [0.45, '#ffd35c'], [1, '#d88a24']]);
  c.fill();
  c.filter = 'none';
  c.clip();
  for (let i = 0; i < 260; i++) {
    const [x, y] = [2.9 + r() * 2.2, 4.7 + r() * 1.2];
    oval(c, x, y, 0.03 + r() * 0.05, 0.014 + r() * 0.02, see(r() < 0.55 ? '#fffbe0' : '#e09a30', 0.4), 0.3);
  }
  for (const [x, y, q] of [[3.4, 5.42, 0.07], [4.62, 5.5, 0.09], [4.1, 5.72, 0.06]]) {
    oval(c, x, y, q, q * 0.7, see('#d88a24', 0.55));
    oval(c, x + q * 0.15, y + q * 0.12, q * 0.75, q * 0.5, see('#ffe9a0', 0.8));
  }
  c.restore();
  const cat = await dudley('sit', 12, 8, 1400, '#fff0d8');
  const ch = 1.56;
  const im = inLight(cat, { ...WORLDS[3], sun: '#fff0d0', dusk: '#5a3a9a' }, ch * S);
  const cw = (im.width / im.height) * ch;
  c.save();
  c.filter = `blur(${0.035 * S}px)`;
  oval(c, 4.04, 5.47, cw * 0.42, 0.09, see('#8a4a14', 0.6));
  c.restore();
  c.save();
  c.filter = `drop-shadow(0 0 ${0.03 * S}px #fff0d0) drop-shadow(0 0 ${0.07 * S}px #ffd8a0)`;
  c.drawImage(im, 4 - cw / 2, 5.52 - ch, cw, ch);
  c.restore();
  cloud(c, 3.2, 6.02, 0.9, 0.3, '#ffffff', '#d4b4ee', 72);
  cloud(c, 4.85, 6.04, 0.95, 0.3, '#ffffff', '#ccb0ee', 73);
  for (const [x, y, s] of [[2.92, 4.32, 0.14], [5.1, 4.2, 0.15], [3.3, 3.82, 0.1], [4.78, 3.74, 0.1], [5.26, 5.2, 0.1], [2.78, 5.3, 0.1]]) star(c, x, y, s, '#ffffff');

  /* what drifts in front of everything */
  sow(81, 90, 4.1, 0.1, 3.9, 2.4, (x, y, q) => glow(c, x, y, 0.02 + q() * 0.035, ['#ffb04a', '#ff6a2a', '#ffe27a'][Math.floor(q() * 3)], 0.8));
  sow(82, 50, 0.1, 2.9, 3.7, 2.1, (x, y, q) => petal(c, x, y, 0.022 + q() * 0.02, q() * TAU, ['#ffb0c8', '#ffffff', '#ffe27a'][Math.floor(q() * 3)]));
  sow(83, 60, 0.1, 5.2, 3.8, 2.3, (x, y, q) => {
    c.save();
    c.translate(x, y);
    c.rotate(q() * TAU);
    c.fillStyle = ['#ffe27a', '#ff7fc0', '#8fe8ff', '#c9a6ff', '#9dffb8'][Math.floor(q() * 5)];
    c.fillRect(-0.02, -0.009, 0.04, 0.018);
    c.restore();
  });
  sow(84, 60, 4.2, 7.7, 3.7, 2.1, (x, y, q) => glow(c, x, y, 0.02 + q() * 0.03, '#fff2b8', 0.7));
  const v = c.createRadialGradient(4, 5, 2.6, 4, 5, 6.9);
  v.addColorStop(0, see('#3a1040', 0));
  v.addColorStop(1, see('#2a0a3c', 0.3));
  c.fillStyle = v;
  c.fillRect(0, 0, W, H);
  return c.canvas;
}
