/**
 * The sticker sheet of Dream Wars: which pictures there are, how big they are
 * in the sky and where they lie on the sheet. The baker (scripts/bake-pics.mjs)
 * fills the sheet, the game cuts from it; both use this one list.
 */

/** [units in the sky for one unit of the model, left, bottom, right, top] */
export type Box = [unit: number, x0: number, y0: number, x1: number, y1: number];

/** picture dots per unit of sky (the sky is 360 units wide) */
export const DOTS = 2.3;
export const SHEET_W = 1024;
const GAP = 4;

/**
 * name: [units in the sky for one unit of the model, left, bottom, right, top]
 * (the box around the model, in units of the model; 0,0 is what it turns around)
 */
const LIST = {
  rock0: [35, -1.16, -1.16, 1.16, 1.16],
  rock1: [35, -1.16, -1.16, 1.16, 1.16],
  rock2: [35, -1.2, -1.2, 1.2, 1.2],
  rock3: [35, -1.16, -1.16, 1.16, 1.16],
  yarn: [30, -1.2, -1.2, 1.5, 1.2],
  cloud: [26, -1.65, -1.5, 1.65, 1.4],
  ufo: [24, -1.75, -1.1, 1.75, 1.5],
  gold: [26, -1.3, -1.3, 1.3, 1.3],
  crate: [21, -1.15, -1.15, 1.15, 2.75],
  bat0: [15, -2.05, -1.2, 2.05, 1.6],
  bat1: [15, -2.05, -1.5, 2.05, 1.3],
  ghost: [15, -1.35, -1.45, 1.35, 1.75],
  clock: [18, -1.3, -1.35, 1.3, 1.6],
  comet: [15, -1.25, -1.25, 1.25, 2.3],
  wingman: [15, -1.5, -1.3, 1.5, 1.5],
  slice: [10, -1.15, -1.15, 1.15, 1.15],
  bone: [11, -1.35, -0.8, 1.35, 0.8],
  bunny: [12, -1.3, -1.15, 1.3, 1.6],
  shard: [9, -1.2, -1.3, 1.2, 1.3],
  ball: [9, -1.15, -1.15, 1.15, 1.15],
  zap: [9, -1, -1.6, 1, 1.6],
  pickle: [15, -0.95, -1.25, 0.95, 1.75],
  duckling: [14, -1.2, -1.2, 1.2, 1.35],
  wool: [11, -1.2, -1.2, 1.2, 1.2],
  salmon: [9, -1, -1.7, 1, 1.7],
  dust: [8, -1.2, -1.2, 1.2, 1.2],
  dPower: [13, -1.15, -1.15, 1.15, 1.15],
  dLaser: [13, -1.15, -1.15, 1.15, 1.15],
  dFish: [13, -1.15, -1.15, 1.15, 1.15],
  dWing: [13, -1.15, -1.15, 1.15, 1.15],
  dShield: [13, -1.15, -1.15, 1.15, 1.15],
  dMagnet: [13, -1.15, -1.15, 1.15, 1.15],
  dSlow: [13, -1.15, -1.15, 1.15, 1.15],
  dStorm: [13, -1.15, -1.15, 1.15, 1.15],
  dOrbit: [13, -1.15, -1.15, 1.15, 1.15],
  dNip: [13, -1.15, -1.15, 1.15, 1.15],
  dBomb: [13, -1.15, -1.15, 1.15, 1.15],
  dHeart: [13, -1.15, -1.15, 1.15, 1.15],
} satisfies Record<string, Box>;

export type SpriteName = keyof typeof LIST;
export const SPRITE_NAMES = Object.keys(LIST) as SpriteName[];

export interface Cell {
  /** place on the sheet, in dots */
  x: number;
  y: number;
  w: number;
  h: number;
  /** size in the sky, and where the turning point is (0..1 from left / top) */
  uw: number;
  uh: number;
  ax: number;
  ay: number;
}

/** the box around the model, for the photographer */
export const boxOf = (n: SpriteName) => {
  const [unit, x0, y0, x1, y1] = LIST[n];
  return { unit, x0, y0, x1, y1 };
};

/** Lays rows of pictures next to each other, the tallest first. */
export function lay<N extends string>(list: Record<N, Box>, dots: number, width: number): { cells: Record<N, Cell>; height: number } {
  const all = (Object.keys(list) as N[])
    .map((n) => {
      const [unit, x0, y0, x1, y1] = list[n];
      const uw = (x1 - x0) * unit;
      const uh = (y1 - y0) * unit;
      return { n, uw, uh, w: Math.round(uw * dots), h: Math.round(uh * dots), ax: -x0 / (x1 - x0), ay: y1 / (y1 - y0) };
    })
    .sort((a, b) => b.h - a.h || b.w - a.w);
  const cells = {} as Record<N, Cell>;
  const rows: { y: number; h: number; x: number }[] = [];
  let bottom = GAP;
  for (const s of all) {
    let row = rows.find((r) => r.x + s.w + GAP <= width && s.h <= r.h);
    if (!row) {
      row = { y: bottom, h: s.h, x: GAP };
      rows.push(row);
      bottom += s.h + GAP;
    }
    cells[s.n] = { x: row.x, y: row.y, w: s.w, h: s.h, uw: s.uw, uh: s.uh, ax: s.ax, ay: s.ay };
    row.x += s.w + GAP;
  }
  return { cells, height: bottom };
}
export const SHEET = lay<SpriteName>(LIST, DOTS, SHEET_W);

/** Duddley in his plane: flying straight, leaning a little and leaning far (the other side is the mirror image). */
export const PLANE = { frames: 3, unit: 26, x0: -1.75, y0: -1.75, x1: 1.75, y1: 1.75, dots: 200 };
export const PLANE_SIZE = (PLANE.x1 - PLANE.x0) * PLANE.unit;
