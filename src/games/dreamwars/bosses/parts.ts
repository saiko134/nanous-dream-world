/**
 * The bosses of Dream Wars are puppets: every one is cut into parts that move by
 * themselves (arms, jaws, eyes that follow Duddley …). This is the list of those
 * parts: how big they are, and where they lie on the sheet of their boss. The
 * baker fills the sheets (models.ts), the game hangs the parts together (rigs.ts).
 */
import type { BossKind } from '../world';
import { lay, type Box, type Cell } from '../sheet';

/** units of sky for one unit of a model */
export const UNIT = 66;
/** picture dots per unit of sky */
const DOTS = 2.45;

type Parts = Record<string, [x0: number, y0: number, x1: number, y1: number]>;
/** the box around every part, in units of the model; 0,0 is the pin it turns around */
export const PARTS = {
  vacuum: {
    body: [-1.3, -1.16, 1.3, 1.62],
    fan: [-0.5, -0.5, 0.5, 0.5],
    jawU: [-0.62, -0.62, 0.62, 0.1],
    jawL: [-0.62, -0.1, 0.62, 0.62],
    eye: [-0.24, -0.24, 0.24, 0.24],
    brow: [-0.44, -0.22, 0.44, 0.24],
    seg: [-0.27, -0.2, 0.27, 0.2],
    claw: [-0.52, -0.75, 0.52, 0.22],
    wheel: [-0.4, -0.4, 0.4, 0.4],
  },
  cucumber: {
    body: [-1.06, -1.5, 1.06, 1.1],
    cape: [-1.4, -1.55, 1.4, 0.7],
    cap: [-1.02, -0.3, 1.02, 0.95],
    stache: [-0.74, -0.24, 0.74, 0.26],
    mouth: [-0.3, -0.28, 0.3, 0.2],
    eye: [-0.17, -0.17, 0.17, 0.17],
    brow: [-0.3, -0.16, 0.3, 0.18],
    arm: [-0.3, -0.98, 0.42, 0.24],
    fork: [-0.34, -0.55, 0.34, 1.5],
    guard: [-0.42, -0.52, 0.42, 0.62],
  },
  moon: {
    body: [-1.2, -1.18, 1.2, 1.18],
    lid: [-0.38, -0.12, 0.38, 0.36],
    eye: [-0.18, -0.18, 0.18, 0.18],
    shut: [-0.46, -0.24, 0.46, 0.2],
    open: [-0.46, -0.44, 0.46, 0.3],
    cap: [-1.1, -0.36, 1.1, 1.02],
    tip: [-0.36, -0.86, 0.36, 0.3],
    hand: [-0.52, -0.44, 0.52, 0.5],
    star: [-0.32, -0.32, 0.32, 0.32],
    lamp: [-0.22, -0.64, 0.26, 0.24],
  },
  woof: {
    ship: [-1.34, -1.48, 1.34, 0.4],
    pod: [-0.34, -0.36, 0.96, 0.4],
    head: [-1.06, -0.62, 1.06, 0.94],
    jaw: [-0.6, -0.5, 0.6, 0.24],
    ear: [-0.24, -0.88, 0.5, 0.2],
    hat: [-1.0, -0.34, 1.0, 0.72],
    eye: [-0.17, -0.17, 0.17, 0.17],
    brow: [-0.32, -0.16, 0.32, 0.18],
    paw: [-0.3, -0.28, 0.3, 0.26],
    flag: [-0.1, -0.12, 1.05, 1.1],
  },
  kraken: {
    head: [-1.14, -0.92, 1.14, 1.5],
    seg: [-0.27, -0.27, 0.27, 0.27],
    tip: [-0.24, -0.34, 0.24, 0.24],
    cup: [-0.13, -0.13, 0.13, 0.13],
    lid: [-0.4, -0.14, 0.4, 0.38],
    eye: [-0.2, -0.2, 0.2, 0.2],
    beak: [-0.36, -0.42, 0.36, 0.1],
    maw: [-0.42, -0.42, 0.42, 0.42],
    needle: [-0.16, -1.42, 0.16, 1.42],
    crown: [-0.72, -0.2, 0.72, 0.66],
  },
  duck: {
    tub: [-1.52, -1.02, 1.52, 0.46],
    duck: [-1.14, -0.8, 1.14, 1.12],
    wing: [-0.2, -0.62, 0.74, 0.3],
    beakU: [-0.52, -0.16, 0.52, 0.34],
    beakL: [-0.46, -0.36, 0.46, 0.12],
    hat: [-1.1, -0.24, 1.1, 0.86],
    eye: [-0.17, -0.17, 0.17, 0.17],
    lid: [-0.34, -0.1, 0.34, 0.32],
    shower: [-0.74, -0.95, 0.42, 0.86],
    rose: [-0.46, -0.34, 0.46, 1.7],
    foam: [-1.3, -0.3, 1.3, 0.34],
    gun: [-0.3, -0.78, 0.3, 0.3],
  },
} satisfies Record<BossKind, Parts>;

export interface BossSheet {
  w: number;
  h: number;
  cells: Record<string, Cell>;
}
const made = {} as Record<BossKind, BossSheet>;
export function bossSheet(kind: BossKind): BossSheet {
  if (!made[kind]) {
    const list: Record<string, Box> = {};
    for (const [n, [x0, y0, x1, y1]] of Object.entries(PARTS[kind] as Parts)) list[n] = [UNIT, x0, y0, x1, y1];
    const { cells, height } = lay(list, DOTS, 1024);
    made[kind] = { w: 1024, h: height, cells };
  }
  return made[kind];
}
