/**
 * How big everything in the house is, and what fits where. A thing is a box
 * that can be turned; small things may stand on tables and shelves, frames
 * hang on the wall, rugs lie flat and never get in the way.
 */
import { FURN_MAP, worthOf } from '../config/furniture';
import { ROOMS, type RoomId } from '../config/home';
import { itemDef } from '../games/dreamrooms/items';
import type { Thing } from '../core/layout';
import { clamp } from '../core/util';
import './models';
import './plush';
import './prizes';
import './london';
import './moon';
import './bigben';
import './story';
import './paintings';

export const ROOM_W = 6;
export const STEP = 6.36;
export const BACK = -2.6;
export const FRONT = 14;
export const HEIGHT = 6;
/** in front of this line nothing stands: that is where Dudley walks from room to room */
export const LANE = 2.35;

export type Mount = 'floor' | 'wall' | 'flat' | 'surface';
export interface Body {
  mount: Mount;
  w: number;
  h: number;
  d: number;
  /** boards other things can stand on: height and size */
  tops: { y: number; w: number; d: number }[];
}

/** a cat's world: furniture is a little bigger than in Dream Rooms, small things a lot */
const USUAL: Record<Mount, number> = { floor: 1.7, wall: 1.7, flat: 1.75, surface: 2.2 };
export function usualScale(kind: string): number {
  const {
    size: [w, h, d],
    mount = 'floor',
  } = itemDef(kind);
  return Math.min(USUAL[mount], 3.7 / w, (mount === 'wall' ? 2.8 : 3.6) / h, 3.2 / d);
}
export const SIZE_STEP = 1.16;
export const growth = (s = 0) => SIZE_STEP ** s;

const bodies = new Map<string, Body>();
/** the box around a piece of furniture, at its usual size */
export function bodyOf(id: string): Body {
  let b = bodies.get(id);
  if (b) return b;
  const f = FURN_MAP[id];
  if (f.tub) b = { mount: 'floor', w: 2.5, h: 0.95, d: 2.5, tops: [] };
  else if (f.bowls) b = { mount: 'floor', w: 1.2, h: 0.22, d: 0.66, tops: [] };
  else if (f.view) b = { mount: 'wall', w: f.view === 'round' ? 1.9 : 2.1, h: 2, d: 0.3, tops: [] };
  else {
    const pieces = f.pieces!;
    let [x0, x1, y1, z0, z1] = [0, 0, 0, 0, 0];
    for (const [kind, , scale, shift = [0, 0, 0]] of pieces) {
      const s = scale || usualScale(kind);
      const { size } = itemDef(kind);
      x0 = Math.min(x0, shift[0] - (size[0] * s) / 2);
      x1 = Math.max(x1, shift[0] + (size[0] * s) / 2);
      z0 = Math.min(z0, shift[2] - (size[2] * s) / 2);
      z1 = Math.max(z1, shift[2] + (size[2] * s) / 2);
      y1 = Math.max(y1, shift[1] + size[1] * s);
    }
    const def = itemDef(pieces[0][0]);
    const s = pieces[0][2] || usualScale(pieces[0][0]);
    const tops = pieces.length > 1 ? [] : (def.surfaces ?? []).map((y) => ({ y: y * s, w: def.size[0] * s, d: def.size[2] * s }));
    b = { mount: def.mount ?? 'floor', w: x1 - x0, h: y1, d: z1 - z0, tops };
  }
  bodies.set(id, b);
  return b;
}
export const CURTAINS = ['#ffb9c9', '#c5b0f7', '#a9e6d6', '#8f9df0', '#a8d08a', '#ffd98a', '#fffaf2'];
/** colours it comes in */
export function coloursOf(id: string): string[] {
  if (FURN_MAP[id].view) return CURTAINS;
  const p = FURN_MAP[id].pieces;
  return p?.length === 1 ? (itemDef(p[0][0]).colors ?? []) : [];
}
/** the colour it has when nobody painted it */
export const usualColour = (id: string) => FURN_MAP[id].pieces?.[0][1] ?? 0;

/* ---------------- the ground it covers ---------------- */

export interface Foot {
  x: number;
  z: number;
  /** half the width and depth */
  w: number;
  d: number;
  cos: number;
  sin: number;
}
export function footOf(t: Thing): Foot {
  const b = bodyOf(t.id);
  const g = growth(t.s);
  const a = (t.t * Math.PI) / 12;
  return { x: t.x, z: t.z, w: (b.w * g) / 2, d: (b.d * g) / 2, cos: Math.cos(a), sin: Math.sin(a) };
}
/** half of the straight box around it */
export const reach = (f: Foot): [number, number] => [Math.abs(f.cos) * f.w + Math.abs(f.sin) * f.d, Math.abs(f.sin) * f.w + Math.abs(f.cos) * f.d];
export const heightOf = (t: Thing) => bodyOf(t.id).h * growth(t.s);

const inside = (f: Foot, x: number, z: number, margin = 0) => {
  const dx = x - f.x;
  const dz = z - f.z;
  // a turn of the object, undone
  return Math.abs(dx * f.cos - dz * f.sin) <= f.w + margin && Math.abs(dx * f.sin + dz * f.cos) <= f.d + margin;
};
export { inside as covers };

/** Do two boxes touch? A finger's width of overlap is allowed: nobody measures at home. */
export function touch(a: Foot, b: Foot, slack = 0.86): boolean {
  const axes: [number, number][] = [
    [a.cos, -a.sin],
    [a.sin, a.cos],
    [b.cos, -b.sin],
    [b.sin, b.cos],
  ];
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const span = (f: Foot, [ax, az]: [number, number]) => (Math.abs(f.cos * ax - f.sin * az) * f.w + Math.abs(f.sin * ax + f.cos * az) * f.d) * slack;
  return axes.every((n) => Math.abs(dx * n[0] + dz * n[1]) < span(a, n) + span(b, n));
}

/* ---------------- what a room allows ---------------- */

export const isOutside = (r: number) => ROOMS[r].id === 'garden';
/** a picture needs a wall */
export const allowed = (id: string, r: number): string | null => {
  const f = FURN_MAP[id];
  const room: RoomId = ROOMS[r].id;
  if (bodyOf(id).mount === 'wall' && isOutside(r)) return 'This one needs a wall to hang on';
  if (f.tub && room !== 'bath') return 'The bathtub belongs in the bathroom';
  return null;
};
/** the wall itself: how high something may hang */
const LOW = 0.35;
const HIGH = HEIGHT - 0.45;

/** Keeps a thing between the walls. Tall things stay further back, so nothing hides behind a wardrobe. */
export function keepIn(t: Thing): Thing {
  const b = bodyOf(t.id);
  const g = growth(t.s);
  if (b.mount === 'wall') {
    const [w, h] = [(b.w * g) / 2, (b.h * g) / 2];
    return { ...t, t: 0, z: 0, x: clamp(t.x, -ROOM_W / 2 + w + 0.04, ROOM_W / 2 - w - 0.04), y: clamp(t.y, LOW + h, HIGH - h) };
  }
  const f = footOf(t);
  const [rx, rz] = reach(f);
  const h = t.y > 0.02 ? 0 : b.h * g;
  const front = b.mount === 'flat' ? LANE + 0.35 : h > 2.2 ? 0.7 : h > 1.5 ? 1.35 : LANE;
  const side = ROOM_W / 2 - 0.05;
  return { ...t, x: rx >= side ? 0 : clamp(t.x, -side + rx, side - rx), z: clamp(t.z, BACK + 0.09 + rz, Math.max(BACK + 0.1 + rz, front - rz)) };
}

/** where on this thing something can stand: heights in the room, highest last */
export function topsOf(t: Thing): { y: number; foot: Foot }[] {
  const b = bodyOf(t.id);
  if (!b.tops.length) return [];
  const g = growth(t.s);
  const f = footOf(t);
  const base = b.mount === 'wall' ? t.y - (b.h * g) / 2 : t.y;
  const z = b.mount === 'wall' ? BACK + 0.03 + f.d : f.z;
  return b.tops.map((s) => ({ y: base + s.y * g, foot: { ...f, z, w: ((s.w * g) / 2) * 0.96, d: ((s.d * g) / 2) * 0.96 } }));
}

/** Everything that stands on this thing (and what stands on that). */
export function riders(t: Thing, all: Thing[]): Thing[] {
  const tops = topsOf(t);
  if (!tops.length) return [];
  const direct = all.filter(
    (o) => o !== t && o.n !== t.n && o.r === t.r && bodyOf(o.id).mount === 'surface' && o.y > 0.02 && tops.some((s) => Math.abs(s.y - o.y) < 0.05 && inside(s.foot, o.x, o.z, 0.02)),
  );
  return direct.flatMap((o) => [o, ...riders(o, all)]);
}

/** Is there something in the way of this thing, where it stands now? */
export function blocked(t: Thing, others: Thing[]): boolean {
  const b = bodyOf(t.id);
  if (b.mount === 'flat') return false;
  const g = growth(t.s);
  if (b.mount === 'wall') {
    return others.some((o) => {
      const c = bodyOf(o.id);
      if (o.n === t.n || o.r !== t.r || c.mount !== 'wall') return false;
      const k = growth(o.s);
      return Math.abs(o.x - t.x) < ((b.w * g + c.w * k) / 2) * 0.88 && Math.abs(o.y - t.y) < ((b.h * g + c.h * k) / 2) * 0.88;
    });
  }
  const f = footOf(t);
  const up = t.y > 0.02;
  return others.some((o) => {
    if (o.n === t.n || o.r !== t.r) return false;
    const c = bodyOf(o.id);
    if (c.mount === 'wall' || c.mount === 'flat') return false;
    const high = o.y > 0.02;
    // on a table only the other things on that table count
    if (up || high) {
      if (Math.abs(o.y - t.y) > 0.04) return false;
      return touch(f, footOf(o), 0.72);
    }
    return touch(f, footOf(o));
  });
}

/** The nearest free place, looking in bigger and bigger circles. Null when the room is really full. */
export function nearestFree(t: Thing, others: Thing[]): Thing | null {
  const first = keepIn(t);
  if (!blocked(first, others)) return first;
  const wall = bodyOf(t.id).mount === 'wall';
  const top = t.y > 0.02 && !wall ? others.flatMap((o) => (o.n !== t.n && o.r === t.r ? topsOf(o) : [])).find((s) => Math.abs(s.y - t.y) < 0.05 && inside(s.foot, t.x, t.z, 0.05)) : null;
  for (let r = 0.12; r < 5.2; r += 0.14) {
    const n = Math.max(8, Math.round((r * 6.3) / 0.22));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const u = r * Math.cos(a);
      const v = r * Math.sin(a);
      const c = keepIn(wall ? { ...t, x: t.x + u, y: t.y + v } : { ...t, x: t.x + u, z: t.z + v });
      if (Math.hypot(c.x - t.x - u, wall ? c.y - t.y - v : c.z - t.z - v) > 0.1) continue;
      if (top && !inside(top.foot, c.x, c.z)) continue;
      if (!blocked(c, others)) return c;
    }
  }
  return null;
}

/** where he likes to sit in every room, seen from its middle (when nothing stands there) */
export const SPOT: Record<RoomId, [number, number]> = { kitchen: [0.1, 0.9], living: [0, 0.9], bath: [-0.98, 1.35], bedroom: [-0.98, 1.35], garden: [0, 1.1], tree: [0, 1.1] };

/**
 * Room on a wall that is full: the one picture that goes back to the cupboard
 * for it. Never a window, a television or a shelf with something on it, and
 * the plainest one first.
 */
export function makeRoom(id: string, r: number, n: number, others: Thing[], v?: number): { t: Thing; away: Thing } | null {
  const pictures = others.filter((o) => o.r === r && bodyOf(o.id).mount === 'wall' && !FURN_MAP[o.id].view && FURN_MAP[o.id].cat !== 'tech' && FURN_MAP[o.id].cat !== 'prize' && !riders(o, others).length);
  for (const away of pictures.sort((a, b) => worthOf(FURN_MAP[a.id]) - worthOf(FURN_MAP[b.id]))) {
    const t = firstPlace(id, r, n, others.filter((o) => o !== away), v);
    if (t) return { t, away };
  }
  return null;
}

/** A thing of its own accord looks for a good place in this room: on the wall, on a table, or on the floor. */
export function firstPlace(id: string, r: number, n: number, others: Thing[], v?: number): Thing | null {
  const b = bodyOf(id);
  const t: Thing = { n, id, r, x: 0, y: 0, z: 0, t: 0, ...(v !== undefined ? { v } : {}) };
  const here = others.filter((o) => o.r === r);
  if (b.mount === 'wall') {
    // where you can see it: not behind a wardrobe
    let best: Thing | null = null;
    let least = 1e9;
    for (let y = 2.6; y <= 4.6; y += 0.2)
      for (let x = -2.6; x <= 2.6; x += 0.2) {
        const c = keepIn({ ...t, x, y });
        let cost = Math.abs(c.y - 3.3) * 0.8 + Math.abs(Math.abs(c.x) - 0.6) * 0.3;
        for (const o of here) if (bodyOf(o.id).mount === 'floor' && o.z < 0 && heightOf(o) > c.y - b.h / 2 && Math.abs(o.x - c.x) < reach(footOf(o))[0] + b.w / 2 - 0.1) cost += 2.5;
        if (cost >= least || blocked(c, here)) continue;
        least = cost;
        best = c;
      }
    return best ?? nearestFree({ ...t, x: 0.6, y: 3.3 }, others);
  }
  if (b.mount === 'flat') return keepIn({ ...t, z: 0.8 });
  if (b.mount === 'surface') {
    for (const o of others.filter((q) => q.r === r))
      for (const s of topsOf(o).reverse()) {
        const c = { ...t, x: s.foot.x, y: s.y, z: s.foot.z };
        const spot = blocked(c, others) ? nearestFree(c, others) : c;
        if (spot && inside(s.foot, spot.x, spot.z) && b.w <= s.foot.w * 2.2) return spot;
      }
    return nearestFree({ ...t, x: 0.9, z: 0.9 }, others);
  }
  // along the walls first, and never right in front of something else
  let best: Thing | null = null;
  let least = 1e9;
  const { w } = footOf(t);
  // small things do not hide at the back, and never behind Dudley
  const small = b.h < 1.15;
  const [sx, sz] = SPOT[ROOMS[r].id];
  for (let z = BACK; z <= LANE; z += 0.24)
    for (let x = -2.9; x <= 2.9; x += 0.24) {
      const c = keepIn({ ...t, x, z });
      let cost = (c.z - BACK) * (small ? 0.35 : 1.1) + Math.abs(Math.abs(c.x) - 1.5) * 0.35;
      if (b.h < 2.2 && c.z < sz + 0.3) cost += Math.max(0, 1.15 - Math.abs(c.x - sx)) * 2;
      for (const o of here) {
        const f = footOf(o);
        const m = bodyOf(o.id).mount;
        if (m === 'flat' || (o.y > 0.02 && m !== 'wall')) continue;
        const over = Math.min(1, Math.max(0, (reach(f)[0] + w - Math.abs(f.x - c.x)) / 0.9));
        if (m === 'wall') cost += b.h > o.y - (bodyOf(o.id).h * growth(o.s)) / 2 ? over * 1.4 : 0;
        else if (f.z < c.z) cost += over * Math.min(2, b.h) * 1.3;
        else cost += over * Math.min(2, heightOf(o)) * 0.9;
      }
      if (cost >= least || blocked(c, here)) continue;
      least = cost;
      best = c;
    }
  return best ?? nearestFree(t, others);
}

/* ---------------- Dudley finds his way ---------------- */

const CELL = 0.22;
/** what he cannot walk through: things on the floor that are higher than a doorstep */
const inWay = (t: Thing) => t.y < 0.02 && bodyOf(t.id).mount !== 'flat' && bodyOf(t.id).mount !== 'wall' && heightOf(t) > 0.12;

/** A place in the room where he can sit and be seen, as near as possible to where he likes to be. */
export function sitSpot(r: number, like: [number, number], things: Thing[]): [number, number] {
  const here = things.filter((t) => t.r === r && inWay(t)).map((t) => ({ f: footOf(t), h: heightOf(t) }));
  let best: [number, number] = [0, LANE + 0.5];
  let least = 14;
  // (close by the camera shows a little over four steps from side to side)
  for (let z = 0.3; z <= LANE + 0.55; z += CELL)
    for (let x = -1.32; x <= 1.32; x += CELL) {
      let cost = Math.hypot(x - like[0], (z - like[1]) * 1.2) * 1.4;
      if (cost >= least) continue;
      for (const { f, h } of here) {
        if (inside(f, x, z, 0.46)) {
          cost = 99;
          break;
        }
        // something in front of him hides him
        if (f.z > z && h > 0.35) {
          const [rx] = reach(f);
          const over = Math.min(1, Math.max(0, (rx + 0.5 - Math.abs(f.x - x)) / 0.8));
          cost += over * Math.min(2, h) * 3.4;
        }
      }
      if (cost < least) {
        least = cost;
        best = [x, z];
      }
    }
  return best;
}

/** The way from one point of the house to another, around the furniture and the walls. */
export function route(from: [number, number], to: [number, number], things: Thing[]): [number, number][] {
  const x0 = -ROOM_W / 2;
  const nx = Math.ceil((ROOMS.length * STEP) / CELL);
  const z0 = BACK + 0.3;
  const nz = Math.ceil((LANE + 0.75 - z0) / CELL);
  const lo = Math.max(0, Math.floor((Math.min(from[0], to[0]) - 3.4 - x0) / CELL));
  const hi = Math.min(nx - 1, Math.ceil((Math.max(from[0], to[0]) + 3.4 - x0) / CELL));
  const cost = new Uint8Array(nx * nz);
  const feet = things.filter(inWay).map((t) => ({ ...footOf(t), x: t.r * STEP + t.x }));
  for (const f of feet) {
    const [rx, rz] = reach(f);
    const pad = 0.4;
    for (let i = Math.max(lo, Math.floor((f.x - rx - pad - x0) / CELL)); i <= Math.min(hi, Math.ceil((f.x + rx + pad - x0) / CELL)); i++)
      for (let k = Math.max(0, Math.floor((f.z - rz - pad - z0) / CELL)); k <= Math.min(nz - 1, Math.ceil((f.z + rz + pad - z0) / CELL)); k++)
        if (inside(f, x0 + i * CELL, z0 + k * CELL, pad)) cost[k * nx + i] = 40;
  }
  // the walls between the rooms
  for (let r = 0; r < ROOMS.length - 1; r++) {
    const wx = (r + 0.5) * STEP;
    for (let i = Math.floor((wx - 0.5 - x0) / CELL); i <= Math.ceil((wx + 0.5 - x0) / CELL); i++) for (let k = 0; k < nz; k++) if (z0 + k * CELL < 0.75) cost[k * nx + i] = 200;
  }
  const at = (p: [number, number]): number => clamp(Math.round((p[1] - z0) / CELL), 0, nz - 1) * nx + clamp(Math.round((p[0] - x0) / CELL), lo, hi);
  const start = at(from);
  const goal = at(to);
  const clear = (a: [number, number], b: [number, number]) => {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (CELL * 0.6));
    for (let i = 1; i < n; i++) if (cost[at([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n])]) return false;
    return true;
  };
  if (clear(from, to)) return [to];
  const best = new Float32Array(nx * nz).fill(1e9);
  const back = new Int32Array(nx * nz).fill(-1);
  const done = new Uint8Array(nx * nz);
  const gx = goal % nx;
  const gz = Math.floor(goal / nx);
  const guess = (c: number) => Math.hypot((c % nx) - gx, Math.floor(c / nx) - gz);
  // a small heap of [estimate, cell]
  const heap: [number, number][] = [[guess(start), start]];
  best[start] = 0;
  while (heap.length) {
    const [, c] = heap[0];
    const end = heap.pop()!;
    if (heap.length) {
      heap[0] = end;
      for (let i = 0; ;) {
        const l = i * 2 + 1;
        if (l >= heap.length) break;
        const m = l + 1 < heap.length && heap[l + 1][0] < heap[l][0] ? l + 1 : l;
        if (heap[i][0] <= heap[m][0]) break;
        [heap[i], heap[m]] = [heap[m], heap[i]];
        i = m;
      }
    }
    if (done[c]) continue;
    done[c] = 1;
    if (c === goal) break;
    const cx = c % nx;
    const cz = Math.floor(c / nx);
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        const x = cx + dx;
        const z = cz + dz;
        if ((!dx && !dz) || x < lo || x > hi || z < 0 || z >= nz) continue;
        const o = z * nx + x;
        const g = best[c] + (dx && dz ? 1.414 : 1) * (1 + cost[o]);
        if (g >= best[o]) continue;
        best[o] = g;
        back[o] = c;
        let i = heap.push([g + guess(o), o]) - 1;
        while (i > 0) {
          const p = (i - 1) >> 1;
          if (heap[p][0] <= heap[i][0]) break;
          [heap[p], heap[i]] = [heap[i], heap[p]];
          i = p;
        }
      }
  }
  const cells: [number, number][] = [];
  for (let c = goal; c !== start && c >= 0; c = back[c]) cells.push([x0 + (c % nx) * CELL, z0 + Math.floor(c / nx) * CELL]);
  cells.reverse();
  if (!cells.length) return [to];
  cells[cells.length - 1] = to;
  // straight lines wherever nothing is in the way
  const out: [number, number][] = [];
  let here = from;
  for (let i = 0; i < cells.length;) {
    let far = i;
    for (let k = Math.min(cells.length - 1, i + 60); k > i; k--)
      if (clear(here, cells[k])) {
        far = k;
        break;
      }
    here = cells[far];
    out.push(here);
    i = far + 1;
  }
  return out;
}
