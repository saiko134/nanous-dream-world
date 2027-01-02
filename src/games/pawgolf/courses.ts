/** Ten courses of Dudley Golf, each a world of its own. How they look: themes.ts. */
import type { CourseDef, P } from './physics';

const UP = Math.PI / 2;
const LEFT = Math.PI;
/** from 0 at `a` to 1 at `b`, without corners */
const ease = (v: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const line = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
/** a round hill (or a bowl, when it is negative) */
const hill = (x: number, z: number, [cx, cz]: P, r: number, h: number) => {
  const d = Math.hypot(x - cx, z - cz) / r;
  return d >= 1 ? 0 : h * (0.5 + 0.5 * Math.cos(d * Math.PI));
};

/** the craters on the moon: where, how wide, how deep */
export const CRATERS: readonly (readonly [P, number, number])[] = [
  [[0.15, 3.0], 0.95, 0.2],
  [[1.2, -2.35], 0.95, 0.24],
  [[-1.5, -3.55], 0.75, 0.18],
];

export const COURSES: CourseDef[] = [
  {
    name: 'Sunny Shores',
    tip: 'Pull back, aim and let go!',
    par: 2,
    tee: [0, 4.3],
    hole: [0.1, -3.4],
    fish: [-0.35, 0.3],
    cat: [1.75, -4.95],
    floor: -0.62,
    land: [
      { kind: 'pill', a: [0, 4.2], b: [0, 2.2], r: 1.3 },
      { kind: 'pill', a: [-0.5, 0.9], b: [-0.3, -0.5], r: 1.75 },
      { kind: 'pill', a: [-0.1, -3], b: [0.4, -3.2], r: 1.7 },
    ],
    // a gentle gutter: the ball wants to go to the middle
    height: (x, z) => 0.05 * (x + 0.25 * (1 - ease(Math.abs(z), 0.5, 3))) ** 2,
    // a crab on its walk
    movers: [{ kind: 'roll', a: [-1.55, -1.35], b: [1.05, -1.35], half: 0.06, r: 0.28, time: 6.5, phase: 0.1 }],
  },
  {
    name: 'Lamplight Lane',
    tip: 'The kerb bounces. Use it!',
    par: 2,
    tee: [-1.65, 4.2],
    hole: [1.75, -2.7],
    fish: [-0.05, -2.2],
    cat: [3.15, -0.35],
    floor: -0.2,
    land: [
      { kind: 'pill', a: [-1.65, 4.1], b: [-1.65, -2.5], r: 1.12 },
      { kind: 'pill', a: [-1.65, -2.6], b: [1.75, -2.6], r: 1.18 },
    ],
    // the corner is cut off: a ball against it turns to the basket
    cut: [{ kind: 'box', at: [-3.27, -4.22], w: 3, d: 3, r: 0.1, turn: Math.PI / 4 }],
    spools: [[-2.05, 0.9, 0.2]],
  },
  {
    name: 'Snowy Summit',
    tip: 'Over the top, and mind the ice!',
    par: 2,
    tee: [0, 4.5],
    hole: [-0.35, -3.6],
    fish: [1.25, 0.1],
    cat: [1.9, -4.9],
    floor: -0.5,
    land: [
      { kind: 'pill', a: [0, 4.4], b: [0, 2.8], r: 1.2 },
      { kind: 'box', at: [0, 0.3], w: 4.5, d: 4.4, r: 1.5 },
      { kind: 'pill', a: [-0.4, -3.3], b: [0.3, -3.3], r: 1.75 },
    ],
    height: (x, z) => hill(x, z, [0.2, 0.5], 2.1, 1.25) + 0.4 - hill(x, z, [-0.35, -3.6], 1.5, 0.3),
    ice: [{ kind: 'pill', a: [-0.35, -1.95], b: [0.55, -2.2], r: 0.75 }],
    spools: [
      [-1.6, -0.75, 0.24],
      [1.5, 1.35, 0.24],
    ],
  },
  {
    name: 'Neon Pinball',
    tip: 'Hit the bumpers. They hit back!',
    par: 2,
    tee: [0, 4.6],
    hole: [0, -3.5],
    fish: [0, -1.0],
    cat: [2.05, 4.0],
    floor: -0.7,
    land: [
      { kind: 'pill', a: [0, 4.5], b: [0, 2.5], r: 1.1 },
      { kind: 'box', at: [0, -0.9], w: 5.5, d: 7.0, r: 2.0 },
    ],
    buttons: [
      [0, 0.75, 0.44],
      [-1.4, -0.45, 0.38],
      [1.4, -0.45, 0.38],
      [-0.78, -2.15, 0.34],
      [0.78, -2.15, 0.34],
      [-1.95, 1.35, 0.26],
      [1.95, 1.35, 0.26],
    ],
  },
  {
    name: 'Over the Rainbow',
    tip: 'The rainbow pulls you along. Jump!',
    par: 2,
    tee: [0, 4.9],
    hole: [1.25, -4.2],
    fish: [0, -0.15],
    cat: [-1.55, -5.75],
    floor: -2.8,
    land: [
      { kind: 'box', at: [0, 3.1], w: 2.4, d: 5.4, r: 1.05 },
      { kind: 'box', at: [0, -3.5], w: 5.2, d: 4.1, r: 1.7 },
    ],
    open: [
      [-1.0, 0, 1.0, 1.2],
      [-2.1, -1.9, 2.1, -0.9],
    ],
    height: (_x, z) => (z > -0.5 ? 0.95 * line(z, 2.9, 0.4) * ease(z, 3.3, 1.9) : 0.3),
    ribbons: [{ at: [0, 2.3], w: 1.35, d: 2.7, angle: UP }],
    spools: [[-0.7, -4.1, 0.26]],
  },
  {
    name: 'Clockwork Tower',
    tip: 'Wait for the right moment.',
    par: 2,
    tee: [0, 4.7],
    hole: [0, -4.1],
    fish: [-1.85, 0.2],
    cat: [1.95, -4.4],
    floor: -0.9,
    land: [
      { kind: 'pill', a: [0, 4.6], b: [0, 2], r: 1.05 },
      { kind: 'pill', a: [0, 0.2], b: [0, 0.1], r: 2.65 },
      { kind: 'pill', a: [0, -2], b: [0, -4.0], r: 1.15 },
    ],
    movers: [
      { kind: 'spin', at: [0, 0.15], half: 1.95, tail: 0.5, speed: 1.25, phase: 0.4 },
      { kind: 'spin', at: [0, 0.15], half: 1.25, tail: 0.3, speed: 0.42, phase: 2.6 },
    ],
  },
  {
    name: 'Grand Prix',
    tip: 'Full speed through the bend!',
    par: 2,
    tee: [-1.95, 4.0],
    hole: [1.95, 3.2],
    fish: [0, -3.95],
    cat: [0.02, 1.7],
    floor: -0.16,
    land: [
      { kind: 'pill', a: [-1.95, 4.0], b: [-1.95, -1.7], r: 0.98 },
      { kind: 'arc', at: [0, -1.8], R: 1.95, r: 0.98, from: 0, to: LEFT },
      { kind: 'pill', a: [1.95, -1.7], b: [1.95, 3.1], r: 0.98 },
    ],
    ribbons: [{ at: [-1.95, 0.4], w: 1.25, d: 1.9, angle: UP }],
    // the outside of the bend is higher
    height: (x, z) => 0.2 * ease(Math.hypot(x, Math.min(0, z + 1.8)), 1.65, 2.95) * ease(z, 0, -1.8),
  },
  {
    name: 'Moon Hop',
    tip: 'In one portal, out of the other.',
    par: 2,
    tee: [0, 4.6],
    hole: [0.1, -4.0],
    fish: [-1.25, -1.95],
    cat: [2.15, -4.9],
    floor: -3,
    land: [
      { kind: 'pill', a: [-1.15, 3.4], b: [1.15, 3.4], r: 1.75 },
      { kind: 'pill', a: [-1.45, 2.3], b: [-1.45, 2.3], r: 1.0 },
      { kind: 'pill', a: [-1.2, -2.3], b: [1.2, -2.3], r: 1.55 },
      { kind: 'pill', a: [-0.5, -3.7], b: [0.6, -3.7], r: 1.6 },
    ],
    height: (x, z) => CRATERS.reduce((h, [at, r, d]) => h - hill(x, z, at, r, d), 0),
    spools: [
      [-0.85, 2.15, 0.3],
      [0.75, 2.3, 0.24],
    ],
    thimbles: [
      // the hard one brings it past the fish, nearly into the basket
      { in: [-1.7, 2.1], out: [-1.75, -1.0], angle: 1.1, speed: 5.3 },
      { in: [1.95, 2.55], out: [1.75, -1.2], angle: UP, speed: 3.4 },
    ],
  },
  {
    name: 'Volcano Peak',
    tip: 'Not too hard, not too soft.',
    par: 2,
    tee: [0, 4.6],
    hole: [0, -1.5],
    fish: [0, -3.85],
    cat: [2.3, -4.3],
    floor: -0.75,
    land: [
      { kind: 'pill', a: [0, 4.5], b: [0, 2.2], r: 1.1 },
      { kind: 'pill', a: [0, -1.4], b: [0, -1.5], r: 2.85 },
    ],
    // up the volcano: the basket lies in the crater
    height: (x, z) => {
      const d = Math.hypot(x, z + 1.5);
      return 1.05 * ease(d, 2.25, 0.85) - 0.42 * ease(d, 0.85, 0.25);
    },
    spools: [
      [-1.9, -2.6, 0.28],
      [1.95, -0.3, 0.28],
    ],
  },
  {
    name: 'Candy Kingdom',
    tip: 'Everything you have learned!',
    par: 3,
    tee: [-1.7, 5.0],
    hole: [1.5, -4.5],
    fish: [2.0, 1.5],
    cat: [-1.0, -5.95],
    floor: -1.3,
    land: [
      { kind: 'pill', a: [-1.7, 4.9], b: [-1.7, 2.2], r: 0.98 },
      { kind: 'box', at: [0, 1.6], w: 5.4, d: 2.3, r: 1.0 },
      { kind: 'pill', a: [1.7, 1.4], b: [1.7, 0.3], r: 0.95 },
      { kind: 'box', at: [0.1, -3.6], w: 5.3, d: 4.0, r: 1.5 },
    ],
    open: [
      [0.8, -0.95, 2.6, -0.4],
      [0.6, -1.95, 2.6, -1.3],
    ],
    height: (_x, z) => (z > -1.2 ? 0.55 * line(z, 1.1, -0.6) * ease(z, 1.3, 0.4) : 0),
    ribbons: [{ at: [1.7, 0.5], w: 1.2, d: 1.5, angle: UP }],
    buttons: [
      [-0.55, 2.25, 0.3],
      [0.35, 1.05, 0.3],
    ],
    movers: [{ kind: 'roll', a: [-1.5, -3.2], b: [1.5, -3.2], half: 0.55, time: 4.2 }],
  },
];
