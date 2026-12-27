/** Cogwheels, as a shape to cut out of brass and as a line for drawings. */
import * as THREE from 'three';

export interface CogOpts {
  teeth?: number;
  /** how far the teeth stick out, as a part of the radius */
  tooth?: number;
  /** windows between the spokes (0: a closed disc) */
  spokes?: number;
  /** the hole in the middle, as a part of the radius */
  hole?: number;
}

/** the corners of the teeth, going round */
function teethOf(R: number, n: number, tooth: number): [number, number][] {
  const r = R * (1 - tooth);
  const step = (Math.PI * 2) / n;
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++)
    for (const [u, k] of [[-0.29, r], [-0.17, R], [0.17, R], [0.29, r]] as const) {
      const a = (i + u) * step;
      out.push([Math.sin(a) * k, Math.cos(a) * k]);
    }
  return out;
}

export function cogShape(R: number, { teeth = 12, tooth = 0.17, spokes = 0, hole = 0.16 }: CogOpts = {}): THREE.Shape {
  const s = new THREE.Shape(teethOf(R, teeth, tooth).map(([x, y]) => new THREE.Vector2(x, y)));
  if (hole) s.holes.push(new THREE.Path().absarc(0, 0, R * hole, 0, Math.PI * 2, true));
  const [from, to] = [R * (hole + 0.17), R * (1 - tooth - 0.17)];
  for (let i = 0; i < spokes; i++) {
    const half = Math.PI / spokes;
    const a = i * half * 2;
    // the spoke is as wide near the middle as at the edge
    const [o, k] = [half - (R * 0.07) / to, half - (R * 0.07) / from];
    if (k <= 0.05) continue;
    const p = new THREE.Path();
    p.absarc(0, 0, to, a - o, a + o, false);
    p.absarc(0, 0, from, a + k, a - k, true);
    p.closePath();
    s.holes.push(p);
  }
  return s;
}

/** the same outline for an SVG picture or a canvas, around (cx, cy) */
export const cogPath = (cx: number, cy: number, R: number, teeth = 10, tooth = 0.2) =>
  `M${teethOf(R, teeth, tooth)
    .map(([x, y]) => `${(cx + x).toFixed(2)} ${(cy - y).toFixed(2)}`)
    .join('L')}Z`;
