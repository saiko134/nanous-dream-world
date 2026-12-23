/** A boss on an ordinary canvas: for his banner, the menu card and the workshop. */
import type { BossKind } from '../world';
import { UNIT, bossSheet } from './parts';
import { RIGS, STAND, type Hang, type Pose } from './rigs';

/** `k`: dots per unit of sky; `cx, cy`: where his middle comes */
export function paintBoss(c: CanvasRenderingContext2D, kind: BossKind, sheet: CanvasImageSource, pose: Pose, cx: number, cy: number, k: number) {
  const { cells } = bossSheet(kind);
  const { s, y: up } = STAND[kind];
  const u = UNIT * s * k;
  const hang = ((part, x, y, rot = 0, sx = 1, sy = 1) => {
    const q = cells[part];
    const w = q.uw * s * k;
    const h = q.uh * s * k;
    c.save();
    c.translate(cx + x * u, cy - (y + up) * u);
    c.rotate(-rot);
    c.scale(sx, sy);
    c.drawImage(sheet, q.x, q.y, q.w, q.h, -q.ax * w, -q.ay * h, w, h);
    c.restore();
  }) as Hang;
  // light only exists in the sky
  hang.light = () => undefined;
  c.imageSmoothingQuality = 'high';
  RIGS[kind](hang, pose);
}
