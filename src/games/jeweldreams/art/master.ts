/**
 * The five giant masterpieces that close Jewel Dreams (levels 121–125):
 * big, detailed paintings of 1,200–1,450 jewels in which every jewel starts
 * out of place. Colours are kept apart on purpose, so a player can still
 * tell them apart while sorting hundreds of jewels.
 */
import type { Picture } from '../types';
import { Pix, and, or, not, above, below, leftOf, rightOf, circle, ellipse, rect, poly, line, heart, type P } from '../pixel';

const ring = (cx: number, cy: number, r0: number, r1: number): P => and(circle(cx, cy, r1), not(circle(cx, cy, r0)));

/** Deterministic sprinkle: true for roughly `share` of the cells. */
const speckle =
  (share: number, seed = 0): P =>
  (x, y) => {
    const n = Math.sin(Math.floor(x) * 127.1 + Math.floor(y) * 311.7 + seed * 74.7) * 43758.5453;
    return n - Math.floor(n) < share;
  };

/** A plus-shaped twinkle around one cell. */
function twinkle(p: Pix, c: string, x: number, y: number) {
  p.dots(c, [
    [x, y],
    [x - 1, y],
    [x + 1, y],
    [x, y - 1],
    [x, y + 1],
  ]);
}

/** Paint text rows (one character per cell, '.' = leave as is) at (ox, oy). */
function stamp(p: Pix, rows: string[], ox: number, oy: number, pal: Record<string, string>) {
  rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && pal[ch] && p.set(ox + x, oy + y, pal[ch])));
}

/** Cells of q whose neighbour (dx, dy) lies outside q. */
const rim =
  (q: P, dx: number, dy: number): P =>
  (x, y) =>
    q(x, y) && !q(x + dx, y + dy);

/* ------------------------------------------------------------------------ */

function grandPalace() {
  const p = new Pix(36, 34);
  // dusk sky, stars, moon and pink clouds
  p.bands(0, 23, ['#2a2266', '#553494', '#9a4ea8', '#dd6f9c', '#ffab8a']);
  p.fill('#fff4ea', and(above(12), speckle(0.05, 1)));
  p.fill('#fff4ea', and(circle(6.5, 5.5, 3.3), not(circle(8.1, 4.3, 2.8))));
  twinkle(p, '#fff4ea', 31, 3);
  twinkle(p, '#fff4ea', 13, 4);
  p.fill('#ffd1e1', or(ellipse(4.5, 16.2, 4.4, 1.1), ellipse(7.4, 15.2, 2.6, 1.1), ellipse(31.5, 12.6, 4.2, 1), ellipse(29.2, 11.7, 2.4, 1)));
  // pines on both banks
  const trees = or(
    poly([
      [-0.6, 23.4],
      [2.2, 10.5],
      [5, 23.4],
    ]),
    poly([
      [2.6, 23.4],
      [4.8, 15],
      [7, 23.4],
    ]),
    poly([
      [31, 23.4],
      [33.8, 10.5],
      [36.6, 23.4],
    ]),
    poly([
      [29, 23.4],
      [31.2, 15],
      [33.4, 23.4],
    ]),
  );
  p.fill('#2f6b5a', trees);
  p.recolor('#2f6b5a', '#4f9a6a', and(trees, (x, y) => (Math.floor(x) + Math.floor(y) * 2) % 5 === 0));
  // the palace
  const keep = rect(14.5, 7, 21.5, 23);
  const hall = or(rect(10.5, 13, 25.5, 23), and(rect(10.5, 12, 25.5, 13), (x) => Math.floor(x) % 2 === 0));
  const towers = or(rect(6.5, 10, 10.5, 23), rect(25.5, 10, 29.5, 23));
  const walls = or(keep, hall, towers);
  const roofK = poly([
    [13.6, 7.2],
    [22.4, 7.2],
    [18, 0.4],
  ]);
  const roofL = poly([
    [5.6, 10.2],
    [11.4, 10.2],
    [8.5, 4],
  ]);
  const roofR = poly([
    [24.6, 10.2],
    [30.4, 10.2],
    [27.5, 4],
  ]);
  const roofs = or(roofK, roofL, roofR);
  p.fill('#fff4ea', walls);
  // the low hall sits back in the shade; keep and towers catch the last light
  p.recolor('#fff4ea', '#e9c9a8', or(and(hall, not(keep), not(towers)), and(rightOf(20.2), leftOf(21.6)), and(rightOf(9.2), leftOf(10.6)), rightOf(28.2)));
  p.fill('#ffc44d', roofs);
  p.recolor('#ffc44d', '#d08a1c', or(and(roofK, rightOf(18)), and(roofL, rightOf(8.5)), and(roofR, rightOf(27.5))));
  p.fill('#ffc44d', or(rect(10.5, 16, 25.5, 17), rect(6.5, 13, 10.5, 14), rect(25.5, 13, 29.5, 14)));
  p.fill(
    '#ff9a3c',
    or(
      rect(17, 9, 19, 12),
      rect(8, 15, 9, 17),
      rect(27, 15, 28, 17),
      rect(8, 19, 9, 21),
      rect(27, 19, 28, 21),
      rect(12, 18, 13, 20),
      rect(23, 18, 24, 20),
      rect(15, 13, 16, 15),
      rect(20, 13, 21, 15),
    ),
  );
  p.fill('#8a3b5c', or(rect(16, 19.6, 20, 23), circle(18, 20, 2)));
  p.dots('#f0466b', [
    [18, 0],
    [19, 0],
    [8, 3],
    [9, 3],
    [27, 3],
    [28, 3],
  ]);
  // shore, lake and the palace mirrored in the water
  p.fill('#2f6b5a', or(rect(0, 23, 36, 24), ellipse(12.5, 23.3, 2.2, 0.9), ellipse(23.5, 23.3, 2.2, 0.9)));
  p.bands(24, 34, ['#7d6ad6', '#4a58b8', '#2b3a80']);
  const mirrored = (q: P): P => (x, y) => q(x, 46 - y);
  const ripple: P = (x, y) => (Math.floor(y) + Math.floor(x / 3)) % 3 !== 0;
  p.fill('#b8a8f0', and(below(24), mirrored(walls), ripple));
  p.fill('#d08a1c', and(below(24), mirrored(roofs), ripple));
  p.fill('#fff4ea', and(below(24.5), speckle(0.045, 2)));
  return p.done('Grand Palace at Dusk');
}

/* ------------------------------------------------------------------------ */

function coralKingdom() {
  const p = new Pix(36, 32);
  p.bands(0, 32, ['#7fe0f0', '#3fc0e0', '#2b98d0', '#2272b4', '#1d4f96']);
  // sunbeams from the surface, fading with depth
  const beam =
    (x0: number, x1: number, w: number): P =>
    (x, y) =>
      Math.abs(x - (x0 + ((x1 - x0) * y) / 24)) < w && y < 22;
  p.fill('#c8f4ff', and(or(beam(7, 12, 1.1), beam(17, 21, 1.3), beam(27, 31, 1)), (x, y) => (Math.floor(x) + Math.floor(y)) % (y < 9 ? 2 : 3) === 0));
  // sandy floor
  const floorY = (x: number) => 25.5 + Math.sin(x * 0.35) * 1.1 + Math.sin(x * 0.9 + 2) * 0.5;
  const sand: P = (x, y) => y > floorY(x);
  p.fill('#ffe3b8', sand);
  p.recolor('#ffe3b8', '#f2c98f', (x, y) => y > floorY(x) + 2.8 || (Math.floor(x) * 3 + Math.floor(y)) % 7 === 0);
  // seaweed
  const weed =
    (x0: number, top: number, ph: number): P =>
    (x, y) =>
      y > top && y < 31.5 && Math.abs(x - (x0 + Math.sin(y * 0.7 + ph) * 0.9)) < 0.65;
  const weeds = or(weed(11.5, 18, 0), weed(17.6, 20.5, 1.4), weed(23, 16.5, 2.4));
  p.fill('#5cc97a', weeds);
  p.recolor('#5cc97a', '#2f9e5a', and(weeds, (_x, y) => Math.floor(y) % 3 === 0));
  // pink branching coral
  const branch = or(
    line(6, 31.5, 6, 21, 1.7),
    line(6, 26, 2.8, 21, 1.4),
    line(6, 24.5, 9.6, 19.8, 1.4),
    line(3.4, 22, 4.2, 18.2, 1.2),
    line(8.6, 21.4, 7.8, 17.4, 1.2),
    line(2.8, 21, 1.4, 18, 1.1),
    line(9.6, 19.8, 11.2, 17.2, 1.1),
    circle(6, 20.6, 1.05),
    circle(4.2, 18, 0.85),
    circle(7.8, 17.2, 0.85),
    circle(1.4, 17.8, 0.8),
    circle(11.2, 17, 0.8),
  );
  p.fill('#ff6f91', branch);
  p.recolor('#ff6f91', '#d9467a', and(branch, rightOf(6.2), (x, y) => (Math.floor(x) + Math.floor(y)) % 2 === 0));
  // purple tube corals
  const tubes = or(rect(12.6, 22, 14.4, 30), rect(14.4, 19.6, 16.4, 30), rect(16.4, 23.4, 17.4, 30));
  p.fill('#9a6ad6', tubes);
  p.fill('#5a3a9a', rim(tubes, 0, -1));
  // yellow brain coral
  const brain = and(ellipse(20.5, 30.8, 3.4, 2.8), above(31.6));
  p.fill('#ffd84a', brain);
  p.recolor('#ffd84a', '#e0a21c', and(brain, (x, y) => (Math.floor(x) + Math.floor(y) * 2) % 4 === 0));
  // orange sea fan
  // orange sea fan: a lattice of spokes and rings with the water showing through
  const fan = and(ellipse(29.5, 26.5, 5.6, 7.4), above(26.4));
  const lattice: P = (x, y) => {
    const a = Math.atan2(26.5 - y, x - 29.5);
    const d = Math.hypot((x - 29.5) / 5.6, (y - 26.5) / 7.4);
    return Math.floor(a / 0.32) % 2 === 0 || Math.floor(d * 5) % 2 === 1;
  };
  p.fill('#ff9a3c', and(fan, lattice));
  p.fill('#d9661c', or(and(fan, not(ellipse(29.5, 26.5, 4.7, 6.5))), line(29.5, 31.6, 29.5, 25, 1.3)));
  // starfish
  p.fill('#ff9a3c', poly(starPts(9.8, 29.3, 2.2, 0.9)));
  // clownfish
  const cb = ellipse(10.5, 9.5, 3.8, 2.3);
  const ct = poly([
    [4.8, 7.2],
    [7.2, 9.5],
    [4.8, 11.8],
  ]);
  p.fill('#ff9a3c', or(cb, ct));
  p.fill('#ffffff', and(cb, or(rect(8, 0, 9, 40), rect(11, 0, 12, 40))));
  p.set(13, 8, '#1d3a6e');
  // yellow tang
  const tb = ellipse(26.5, 7, 3.4, 2.6);
  const tt = poly([
    [31.6, 4.8],
    [29.4, 7],
    [31.6, 9.2],
  ]);
  p.fill('#ffd84a', tb);
  p.fill('#e0a21c', or(tt, and(tb, or(rim(tb, 0, -1), rim(tb, 0, 1)))));
  p.set(24, 6, '#1d3a6e');
  // sea turtle
  const shell = ellipse(19, 14.5, 4.4, 2.8);
  p.fill(
    '#b6efa8',
    or(circle(24.4, 13.6, 1.5), ellipse(15.2, 17, 1.9, 0.9, 0.6), ellipse(22.8, 17.2, 1.9, 0.9, -0.6), ellipse(15.4, 12, 2.1, 0.9, -0.6), ellipse(22.6, 11.8, 2.1, 0.9, 0.6)),
  );
  p.fill('#5cc97a', shell);
  p.recolor('#5cc97a', '#2f9e5a', and(shell, or(not(ellipse(19, 14.5, 3.4, 1.9)), (x, y) => Math.floor(x) % 3 === 0 && Math.floor(y) % 2 === 0)));
  p.set(25, 13, '#1d3a6e');
  // a school of little pink fish
  for (const [x, y] of [
    [3, 3],
    [7, 2],
    [5, 5],
    [10, 4],
    [2, 7],
  ] as [number, number][])
    p.dots('#ff8fb8', [
      [x, y],
      [x + 1, y],
      [x - 1, y - 1],
      [x - 1, y + 1],
    ]);
  // bubbles
  p.dots('#ffffff', [
    [15, 7],
    [16, 5],
    [15, 3],
    [16, 1],
    [33, 14],
    [34, 12],
    [33, 10],
    [34, 2],
    [21, 3],
  ]);
  return p.done('Coral Kingdom');
}

function starPts(cx: number, cy: number, R: number, r: number): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r : R;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return pts;
}

/* ------------------------------------------------------------------------ */

function balloonFestival() {
  const p = new Pix(34, 36);
  p.bands(0, 26, ['#7cc8ff', '#a6dcff', '#cdeeff', '#ffe0ea']);
  p.fill('#ffd84a', circle(27.5, 6.5, 3.7));
  p.fill('#fff27a', circle(27.5, 6.5, 2.7));
  const puff = (x: number, y: number, s: number) => or(ellipse(x, y, 3.4 * s, 1.2 * s), circle(x - 1.3 * s, y - 0.7 * s, 1.4 * s), circle(x + 1 * s, y - 0.9 * s, 1.7 * s));
  const clouds = or(puff(9, 3.6, 1), puff(23.5, 21, 1), puff(2.6, 20.5, 0.85), puff(31.6, 12.6, 0.7));
  p.fill('#ffffff', clouds);
  p.recolor('#ffffff', '#c9d6f2', rim(clouds, 0, 1));
  // rolling hills, lavender rows and a sunflower field
  const hillA: P = (x, y) => y > 24 - Math.sin(x * 0.2 + 0.4) * 2.4;
  const hillB: P = (x, y) => y > 28 - Math.sin(x * 0.27 + 2.6) * 2.2;
  const hillC: P = (x, y) => y > 32 - Math.sin(x * 0.22 + 4.4) * 1.6;
  p.fill('#a6e3a0', hillA);
  p.fill('#6cc97a', hillB);
  p.fill('#3fa463', hillC);
  p.recolor('#6cc97a', '#b79cff', (x, y) => Math.floor(x * 0.5 + y) % 3 === 0);
  p.recolor('#3fa463', '#ffd84a', (x, y) => (Math.floor(x) * 2 + Math.floor(y) * 3) % 7 === 0);
  // a little village on the far hill
  const house = (x: number, y: number) => {
    p.fill('#ffffff', rect(x, y, x + 2, y + 2));
    p.fill('#f0466b', or(rect(x - 1, y - 1, x + 3, y), rect(x, y - 2, x + 2, y - 1)));
  };
  house(2, 23);
  house(6, 22);
  house(11, 24);
  // balloons: curved stripes, ropes and a basket
  const balloon = (cx: number, cy: number, r: number, cols: string[], n: number) => {
    const env = or(
      circle(cx, cy, r),
      poly([
        [cx - r * 0.84, cy + r * 0.5],
        [cx + r * 0.84, cy + r * 0.5],
        [cx + r * 0.3, cy + r * 1.3],
        [cx - r * 0.3, cy + r * 1.3],
      ]),
    );
    const gore = (x: number) => {
      const u = Math.max(-0.999, Math.min(0.999, (x - cx) / (r * 1.02)));
      return Math.floor((Math.asin(u) / Math.PI + 0.5) * n);
    };
    for (let i = 0; i < n; i++) p.fill(cols[i % cols.length], and(env, (x) => gore(x) === i));
    // big balloons get a crisp outline so they stand out against the sky
    if (r >= 2.5) p.fill('#5d6478', and(env, (x, y) => !env(x - 1, y) || !env(x + 1, y) || !env(x, y - 1) || !env(x, y + 1)));
    const by = cy + r * 1.3;
    p.fill('#5d6478', or(line(cx - r * 0.3, by, cx - r * 0.22, by + r * 0.42, 0.6), line(cx + r * 0.3, by, cx + r * 0.22, by + r * 0.42, 0.6)));
    p.fill('#8a5a3c', rect(cx - r * 0.32, by + r * 0.42, cx + r * 0.32, by + r * 0.42 + Math.max(1.05, r * 0.3)));
  };
  balloon(15.5, 9.5, 6.4, ['#f0466b', '#ffd84a'], 7);
  balloon(4.5, 8.5, 3.3, ['#3f7fe0', '#3fd6c6'], 4);
  balloon(27.5, 15, 3.8, ['#7b5cd6', '#ff8fb8'], 5);
  balloon(8, 16, 2.1, ['#ff9a3c', '#ffd84a'], 3);
  balloon(22.5, 2.8, 1.7, ['#3fd6c6', '#ff8fb8'], 3);
  // birds
  const bird = (x: number, y: number) =>
    p.dots('#5d6478', [
      [x - 1, y],
      [x, y + 1],
      [x + 1, y],
    ]);
  bird(31, 1);
  bird(28, 23);
  bird(1, 13);
  return p.done('Balloon Festival');
}

/* ------------------------------------------------------------------------ */

function moonlitWindow() {
  const p = new Pix(32, 38);
  // teal wallpaper with a little diamond pattern
  p.fill('#1f5f6b', () => true);
  p.recolor('#1f5f6b', '#2f8a8f', (x, y) => {
    const u = Math.floor(x) % 4;
    const v = Math.floor(y) % 4;
    return (u === 1 && v === 1) || (u === 3 && v === 3);
  });
  // window: arched frame, night sky, a huge full moon and a sleepy city
  const open = or(rect(6, 11, 26, 27), and(ellipse(16, 11, 10, 8.5), above(11)));
  p.fill('#fff4ea', or(rect(5, 11, 27, 28), and(ellipse(16, 11, 11, 9.6), above(11))));
  p.bands(2, 27, ['#1c1850', '#2a2470', '#3c3290'], open);
  p.fill('#fff3a8', and(open, speckle(0.06, 3)));
  p.fill('#fff3a8', and(open, circle(14, 12.5, 6.2)));
  p.fill('#ffc44d', and(open, or(circle(10.4, 9.6, 0.8), circle(18.2, 10.2, 0.9), circle(17.6, 16.4, 0.7), circle(9.4, 14.6, 0.6))));
  const heights = [4, 5, 3, 6, 4, 5, 3, 6, 4, 3, 5, 4, 6];
  const city: P = (x, y) => y > 26.5 - heights[Math.floor(x / 2) % heights.length];
  p.fill('#6a5ab8', and(open, city));
  p.fill('#ffc44d', and(open, city, (x, y) => city(x, y - 1) && Math.floor(x) % 2 === 1 && Math.floor(y) % 2 === 0, speckle(0.7, 4)));
  // curtain rod
  p.fill('#8a5a3c', or(rect(0.5, 0, 31.5, 1), circle(0.5, 0.5, 0.8), circle(31.5, 0.5, 0.8)));
  // window sill and panelling below it
  p.fill('#c98b5a', rect(3, 27, 29, 29));
  p.fill('#8a5a3c', rect(3, 29, 29, 30));
  p.fill('#c98b5a', rect(0, 32, 32, 38));
  p.fill('#8a5a3c', or(rect(0, 32, 32, 33), and(rect(0, 33, 32, 38), (x) => Math.floor(x) % 6 === 2)));
  // books and a plant on the sill
  p.fill('#3f7fe0', rect(6, 24, 10, 25));
  p.fill('#f0466b', rect(6, 25, 9, 26));
  p.fill('#ffc44d', rect(6, 26, 10, 27));
  const pot = poly([
    [22.6, 22.4],
    [27.4, 22.4],
    [26.6, 27],
    [23.4, 27],
  ]);
  const leaves = or(ellipse(25, 18.6, 1, 3), ellipse(23, 19.6, 0.9, 2.6, -0.6), ellipse(27, 19.6, 0.9, 2.6, 0.6), ellipse(22.3, 21.3, 0.8, 1.9, -1.1), ellipse(27.7, 21.3, 0.8, 1.9, 1.1));
  p.fill('#5cc97a', leaves);
  p.recolor('#5cc97a', '#2f9e5a', and(leaves, (x, y) => (Math.floor(x) + Math.floor(y)) % 2 === 0));
  p.fill('#d9661c', pot);
  p.fill('#ff9a3c', and(pot, above(23.4)));
  // pink curtains, tied back with gold ribbons
  const curtainL = poly([
    [0, 0.6],
    [7.4, 0.6],
    [6, 6],
    [4.2, 16.2],
    [4.8, 18],
    [3.4, 31.5],
    [0, 31.5],
  ]);
  const curtains = or(curtainL, (x, y) => curtainL(32 - x, y));
  p.fill('#ff8fb8', curtains);
  p.recolor('#ff8fb8', '#e2578f', (x) => Math.floor(x < 16 ? x : 32 - x) % 3 === 2);
  p.fill('#ffc44d', and(curtains, rect(0, 16.6, 32, 18)));
  // the black cat, looking up at the moon
  const K = '#2b2140';
  const cat = or(
    ellipse(14, 23.4, 4.2, 4),
    ellipse(14, 25.8, 3.3, 1.9),
    circle(14, 16.4, 3.7),
    poly([
      [10.6, 15],
      [11.1, 10.8],
      [13.6, 13.4],
    ]),
    poly([
      [14.4, 13.4],
      [16.9, 10.8],
      [17.4, 15],
    ]),
    line(17.6, 27.4, 20.4, 27.4, 1.5),
    line(20.4, 27.4, 21.4, 23.8, 1.35),
    circle(21.2, 23.4, 0.8),
  );
  p.fill(K, cat);
  p.dots('#ff8fb8', [
    [11, 12],
    [16, 12],
    [13, 18],
    [14, 18],
  ]);
  p.dots('#ffc44d', [
    [11, 16],
    [12, 16],
    [11, 17],
    [15, 16],
    [16, 16],
    [16, 17],
  ]);
  p.dots('#ffffff', [
    [9, 18],
    [8, 18],
    [9, 19],
    [8, 20],
    [18, 18],
    [19, 18],
    [18, 19],
    [19, 20],
  ]);
  return p.done('Moonlit Window');
}

/* ------------------------------------------------------------------------ */

function dreamWorld() {
  const p = new Pix(38, 38);
  p.bands(0, 31, ['#3a2a80', '#6a4bc4', '#a77fe0', '#e7a6e0', '#ffc2cc']);
  p.fill('#ffc2cc', below(31));
  p.fill('#fff3a8', and(above(13), speckle(0.05, 5)));
  twinkle(p, '#ffffff', 4, 4);
  twinkle(p, '#ffffff', 17, 7);
  twinkle(p, '#ffffff', 35, 14);
  twinkle(p, '#ffffff', 24, 2);
  // shooting star
  p.fill('#fff3a8', line(5, 11.5, 11, 8.5, 1));
  p.fill('#ffffff', circle(11.4, 8.3, 0.9));
  // crescent moon
  p.fill('#fff3a8', and(circle(31, 6.5, 4.4), not(circle(33.3, 5, 3.9))));
  // rainbow
  ['#f0466b', '#ff9a3c', '#ffd84a', '#5cc97a', '#5aa9ff'].forEach((c, i) => p.fill(c, and(ring(19, 31, 17 - i - 1, 17 - i), above(31))));
  // floating island with a blossom tree and a waterfall
  const isleL = or(
    ellipse(7, 20.4, 5.4, 1.5),
    poly([
      [1.7, 20.6],
      [12.3, 20.6],
      [9.6, 24.6],
      [7, 28.6],
      [4.4, 24.6],
    ]),
  );
  p.fill('#c98b5a', isleL);
  p.recolor('#c98b5a', '#8a5a3c', and(isleL, (x, y) => (Math.floor(x) * 2 + Math.floor(y)) % 5 === 0));
  p.fill('#5cc97a', and(isleL, above(21), or(above(20.2), (x) => Math.floor(x) % 2 === 0)));
  p.fill('#bfe6ff', and(rect(11, 20, 12.6, 31), not(isleL)));
  p.fill('#ffffff', and(rect(11, 21, 12.6, 31), not(isleL), (x, y) => (Math.floor(x) + Math.floor(y)) % 3 === 0));
  p.fill('#8a5a3c', rect(6, 15, 7, 20));
  const crown = or(circle(6.5, 13, 2.9), circle(4.4, 14.6, 1.7), circle(8.6, 14.6, 1.7));
  p.fill('#2f9e5a', crown);
  p.fill('#ff8fb8', and(crown, speckle(0.35, 6)));
  // floating island with a little castle
  const isleR = or(
    ellipse(31, 22.4, 5.2, 1.5),
    poly([
      [25.8, 22.6],
      [36.2, 22.6],
      [33.4, 26.4],
      [31, 30],
      [28.6, 26.4],
    ]),
  );
  p.fill('#c98b5a', isleR);
  p.recolor('#c98b5a', '#8a5a3c', and(isleR, (x, y) => (Math.floor(x) * 2 + Math.floor(y)) % 5 === 0));
  p.fill('#5cc97a', and(isleR, above(23), or(above(22.2), (x) => Math.floor(x) % 2 === 1)));
  const castle = or(rect(28, 16, 34, 21.6), rect(26.6, 14, 28.6, 21.6), rect(33.4, 14, 35.4, 21.6), and(rect(28, 15, 34, 16), (x) => Math.floor(x) % 2 === 0));
  p.fill('#5aa9ff', castle);
  p.fill(
    '#ff8fb8',
    or(
      poly([
        [26.2, 14.2],
        [29, 14.2],
        [27.6, 10.6],
      ]),
      poly([
        [33, 14.2],
        [35.8, 14.2],
        [34.4, 10.6],
      ]),
    ),
  );
  p.fill('#ffffff', or(rect(30, 18, 32, 21.6), circle(31, 18.2, 1)));
  p.dots('#ffd84a', [
    [27, 16],
    [34, 16],
    [27, 19],
    [34, 19],
  ]);
  // sea of clouds
  const sea = or(circle(2, 34, 3.8), circle(8.5, 33, 3.4), circle(14.5, 34.2, 3.4), circle(23, 34, 3.4), circle(29, 33.2, 3.4), circle(35.5, 33.6, 3.8), rect(0, 34.5, 38, 38));
  p.fill('#ffffff', sea);
  p.recolor('#ffffff', '#e6dcff', and(sea, (x, y) => y > 35.6 + Math.sin(x * 0.7) * 0.8));
  // the black cat on its own little cloud, gazing at the rainbow
  const seat = or(ellipse(19, 33.4, 6, 1.6), circle(15.6, 32.6, 1.5), circle(22.4, 32.4, 1.7));
  p.fill('#ffffff', seat);
  p.recolor('#ffffff', '#e6dcff', and(seat, below(34)));
  stamp(
    p,
    [
      '.K.....K.',
      '.KK...KK.',
      '.KKKKKKK.',
      '.KKKKKKK.',
      '.KYKKKYK.',
      '.KYKKKYK.',
      '..KKPKK..',
      '...KKK...',
      '..KKKKK..',
      '.KKKKKKK.',
      'KKKKKKKKK',
      'KKKKKKKKK',
      '.KKK.KKK.',
    ],
    15,
    20,
    { K: '#2b2140', Y: '#ffd84a', P: '#ff8fb8' },
  );
  // its tail curls up along its side
  p.dots('#2b2140', [
    [24, 31],
    [25, 30],
    [25, 29],
    [25, 28],
    [24, 27],
  ]);
  // floating hearts
  p.fill('#ff8fb8', or(heart(13, 13, 1.3), heart(25.5, 9.5, 1.2), heart(9.5, 5.5, 1)));
  return p.done("Nanou's Dream World");
}

/** The giant final pictures, in level order. */
export const MASTERPIECES: (() => Picture)[] = [grandPalace, coralKingdom, balloonFestival, moonlitWindow, dreamWorld];
