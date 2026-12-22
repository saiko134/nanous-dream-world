/**
 * Screen-space geometry for the "air": the spots around the room where
 * unpacked items float until the player drags them into place. Pure maths so
 * it can be unit tested without a renderer.
 */

export interface Pt {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Convex hull (monotone chain). */
export function convexHull(pts: Pt[]): Pt[] {
  const p = [...pts].sort((a, b) => a.x - b.x || a.y - b.y);
  if (p.length < 3) return p;
  const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: Pt[] = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper: Pt[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

/** Signed distance to a convex polygon: positive outside, negative inside. */
export function hullDistance(hull: Pt[], x: number, y: number): number {
  const n = hull.length;
  if (n < 3) return Infinity;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const a = hull[i];
    const b = hull[(i + 1) % n];
    area += a.x * b.y - b.x * a.y;
  }
  const s = area > 0 ? 1 : -1;
  let best = -Infinity;
  for (let i = 0; i < n; i++) {
    const a = hull[i];
    const b = hull[(i + 1) % n];
    const ex = b.x - a.x;
    const ey = b.y - a.y;
    const len = Math.hypot(ex, ey) || 1;
    const d = ((x - a.x) * ey - (y - a.y) * ex) * (s / len);
    if (d > best) best = d;
  }
  return best;
}

export interface AirParams {
  w: number;
  h: number;
  /** allowed vertical band (item centres stay R inside it) */
  top: number;
  bottom: number;
  /** floating item radius in px */
  R: number;
  /** the room silhouette */
  hull: Pt[];
  /** areas to keep clear (the box, buttons) */
  avoid: Rect[];
  max?: number;
}

/**
 * Pick well-spread spots that hug the room without covering it: greedy
 * farthest-point sampling over a grid of free candidates, relaxing the
 * spacing when the screen is cramped. Sorted top to bottom.
 */
export function airSpots(o: AirParams): Pt[] {
  const max = o.max ?? 8;
  const tries: [number, number][] = [
    [2.2, 0.6],
    [1.9, 0.35],
    [1.6, 0.1],
  ];
  let out: Pt[] = [];
  for (const [sepK, clearK] of tries) {
    out = pick(o, sepK, clearK, max);
    if (out.length >= 5) break;
  }
  if (out.length < 3) {
    // tiny screens: let them hover over the top of the room
    out = [];
    for (let i = 0; i < 4; i++) out.push({ x: (o.w * (i + 1)) / 5, y: o.top + o.R });
  }
  return out.sort((a, b) => a.y - b.y || a.x - b.x);
}

function pick(o: AirParams, sepK: number, clearK: number, max: number): Pt[] {
  const { w, R } = o;
  const step = Math.max(8, R * 0.3);
  const cands: { x: number; y: number; d: number }[] = [];
  const y0 = o.top + R;
  const y1 = o.bottom - R;
  for (let y = y0; y <= y1; y += step)
    for (let x = R + 6; x <= w - R - 6; x += step) {
      const d = hullDistance(o.hull, x, y);
      if (d < R * clearK) continue;
      let blocked = false;
      for (const r of o.avoid)
        if (x > r.x - R * 0.75 && x < r.x + r.w + R * 0.75 && y > r.y - R * 0.6 && y < r.y + r.h + R * 0.6) {
          blocked = true;
          break;
        }
      if (!blocked) cands.push({ x, y, d });
    }
  const chosen: Pt[] = [];
  const sep = R * sepK;
  while (chosen.length < max) {
    let best: (typeof cands)[number] | null = null;
    let bestF = -Infinity;
    for (const c of cands) {
      let dmin = Infinity;
      for (const s of chosen) dmin = Math.min(dmin, Math.hypot(c.x - s.x, c.y - s.y));
      if (dmin < sep) continue;
      // spread out, but stay close to the room (and slightly prefer the sky above it)
      const f = Math.min(dmin, R * 4.5) - Math.max(0, c.d - R) * 0.9 - (c.y / o.h) * R * 0.35;
      if (f > bestF) {
        bestF = f;
        best = c;
      }
    }
    if (!best) break;
    chosen.push({ x: best.x, y: best.y });
  }
  return chosen;
}

/** Is a point inside a rectangle (with padding)? */
export function inRect(r: Rect, x: number, y: number, pad = 0) {
  return x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
}
