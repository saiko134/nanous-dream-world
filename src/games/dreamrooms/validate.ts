/**
 * Level validation: every object must have a sensible, reachable place.
 * Used by the unit tests and the dev level tool.
 */
import { ITEMS } from './items';
import { resolveRoom, type RoomDef, type Slot } from './roomDef';
import { groundOf } from './places';
import { PLACE_RANGES } from './places/compose';

export interface Issue {
  level: string;
  severity: 'error' | 'warn';
  msg: string;
}

/** things per room, per world: at least twice as many as the first version of the game had */
export const WORLD_RANGES: [number, number][] = [
  [26, 48],
  [38, 72],
  [56, 96],
  [90, 134],
  [122, 184],
];

/** how many things a level of this world may have; a place outdoors has bigger things, so fewer */
export const rangeFor = (def: RoomDef, world: number): [number, number] => (def.site ? PLACE_RANGES : WORLD_RANGES)[world] ?? [1, 999];

interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}
const rectOf = (s: Slot, shrink = 0.02): Rect => ({
  x0: s.pos[0] - s.foot[0] / 2 + shrink,
  x1: s.pos[0] + s.foot[0] / 2 - shrink,
  z0: s.pos[2] - s.foot[1] / 2 + shrink,
  z1: s.pos[2] + s.foot[1] / 2 - shrink,
});
const overlap = (a: Rect, b: Rect) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0));

export function validateRoom(def: RoomDef, worldIndex: number, range?: [number, number]): Issue[] {
  const out: Issue[] = [];
  const err = (msg: string) => out.push({ level: def.name, severity: 'error', msg });
  const warn = (msg: string) => out.push({ level: def.name, severity: 'warn', msg });
  for (const p of def.items) if (!ITEMS[p.k]) err(`unknown kind ${p.k}`);
  if (out.length) return out;
  let room;
  try {
    room = resolveRoom(def);
  } catch (e) {
    err(String(e));
    return out;
  }
  const { W, D, H } = room;
  const all = [...room.fixed, ...room.slots];
  const n = room.slots.length;
  const [lo, hi] = range ?? rangeFor(def, worldIndex);
  if (n < lo || n > hi) err(`${n} objects, expected ${lo}–${hi}`);

  // floor objects: inside the room and not overlapping
  const floor = all.filter((s) => s.depth === 0 && s.mount !== 'wall' && s.mount !== 'flat' && !s.wall);
  for (const s of floor) {
    const r = rectOf(s, 0);
    if (r.x0 < -0.02 || r.z0 < -0.02 || r.x1 > W + 0.02 || r.z1 > D + 0.02) err(`${s.id} sticks out of the room`);
    if (s.height > H) err(`${s.id} is taller than the walls`);
  }
  for (let i = 0; i < floor.length; i++)
    for (let j = i + 1; j < floor.length; j++) {
      const a = floor[i];
      const b = floor[j];
      if (overlap(rectOf(a), rectOf(b)) > 0.004) err(`${a.id} overlaps ${b.id}`);
    }
  // flat things (rugs) inside the room
  for (const s of all.filter((x) => x.mount === 'flat' && x.depth === 0)) {
    const r = rectOf(s, 0);
    if (r.x0 < -0.02 || r.z0 < -0.02 || r.x1 > W + 0.02 || r.z1 > D + 0.02) err(`${s.id} rug sticks out`);
  }

  // wall objects: on the wall, below the ceiling, not over windows/doors or each other
  const walls = all.filter((s) => s.wall);
  for (const s of walls) {
    const def0 = ITEMS[s.kind];
    const w = def0.size[0] * s.scale;
    const h = def0.size[1] * s.scale;
    const along = s.wall === 'L' ? s.pos[2] : s.pos[0];
    const len = s.wall === 'L' ? D : W;
    if (along - w / 2 < 0.05 || along + w / 2 > len - 0.02) err(`${s.id} hangs past the end of wall ${s.wall}`);
    if (s.pos[1] + h > H - 0.05) err(`${s.id} touches the ceiling`);
    for (const o of def.openings) {
      if (o.wall !== s.wall) continue;
      const ow = o.w ?? (o.kind === 'door' ? 1.0 : o.kind === 'round' ? 1.0 : 1.3);
      const oh = o.h ?? (o.kind === 'door' ? 2.1 : o.kind === 'round' ? 1.0 : 1.4);
      const oy = o.kind === 'door' ? 0 : o.y ?? 1.25;
      const ux = Math.min(along + w / 2, o.at + ow / 2 + 0.08) - Math.max(along - w / 2, o.at - ow / 2 - 0.08);
      const uy = Math.min(s.pos[1] + h, oy + oh + 0.08) - Math.max(s.pos[1], oy - 0.12);
      if (ux > 0.02 && uy > 0.02) err(`${s.id} covers a ${o.kind} on wall ${o.wall}`);
    }
  }
  for (let i = 0; i < walls.length; i++)
    for (let j = i + 1; j < walls.length; j++) {
      const a = walls[i];
      const b = walls[j];
      if (a.wall !== b.wall) continue;
      const wa = ITEMS[a.kind].size[0] * a.scale;
      const wb = ITEMS[b.kind].size[0] * b.scale;
      const ha = ITEMS[a.kind].size[1] * a.scale;
      const hb = ITEMS[b.kind].size[1] * b.scale;
      const pa = a.wall === 'L' ? a.pos[2] : a.pos[0];
      const pb = b.wall === 'L' ? b.pos[2] : b.pos[0];
      const ux = Math.min(pa + wa / 2, pb + wb / 2) - Math.max(pa - wa / 2, pb - wb / 2);
      const uy = Math.min(a.pos[1] + ha, b.pos[1] + hb) - Math.max(a.pos[1], b.pos[1]);
      if (ux > 0.02 && uy > 0.02) err(`${a.id} overlaps ${b.id} on wall ${a.wall}`);
    }

  // floor furniture in front of doors
  for (const o of def.openings.filter((x) => x.kind === 'door')) {
    const ow = o.w ?? 1;
    const zone: Rect = o.wall === 'L' ? { x0: 0, x1: 0.9, z0: o.at - ow / 2, z1: o.at + ow / 2 } : { x0: o.at - ow / 2, x1: o.at + ow / 2, z0: 0, z1: 0.9 };
    for (const s of floor) if (overlap(zone, rectOf(s)) > 0.01) err(`${s.id} blocks the door`);
  }

  // things standing on furniture must fit on it and not collide
  const byParent = new Map<string, Slot[]>();
  for (const s of all) {
    if (!s.parent) continue;
    const p = all.find((x) => x.id === s.parent)!;
    const pd = ITEMS[p.kind];
    const lx = Math.abs((s.pos[0] - p.pos[0]) * Math.cos(p.rotY) - (s.pos[2] - p.pos[2]) * Math.sin(p.rotY));
    const lz = Math.abs((s.pos[0] - p.pos[0]) * Math.sin(p.rotY) + (s.pos[2] - p.pos[2]) * Math.cos(p.rotY));
    const sd = ITEMS[s.kind].size;
    if (lx + (sd[0] * s.scale) / 2 > (pd.size[0] * p.scale) / 2 + 0.08) warn(`${s.id} hangs over the side of ${p.id}`);
    if (lz > (pd.size[2] * p.scale) / 2 + 0.05) err(`${s.id} is not on ${p.id}`);
    const key = `${p.id}@${s.pos[1].toFixed(2)}`;
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key)!.push(s);
    // shelves of a bookcase: the item must fit under the next shelf
    if (pd.surfaces && pd.surfaces.length > 1) {
      const lvl = pd.surfaces.findIndex((y) => Math.abs(p.pos[1] + y * p.scale - s.pos[1]) < 0.01);
      const next = pd.surfaces[lvl + 1];
      if (lvl < 0) err(`${s.id} is not on a shelf of ${p.id}`);
      else if (next !== undefined && sd[1] * s.scale > (next - pd.surfaces[lvl]) * p.scale - 0.04) err(`${s.id} is too tall for its shelf`);
    }
  }
  for (const [key, list] of byParent)
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++)
        if (overlap(rectOf(list[i], 0.015), rectOf(list[j], 0.015)) > 0.0015) err(`${list[i].id} overlaps ${list[j].id} on ${key.split('@')[0]}`);

  if (!def.cat.length) warn('no cat spots');
  for (const c of def.cat) if (c.on && !all.find((s) => s.id === c.on)) err(`cat spot on unknown ${c.on}`);

  // out in the open there are no walls to stand against, but there is an edge, and water
  if (def.site) placeChecks(def.site, all, err);
  else logicChecks(all, W, D, err);
  return out;
}

/** things that belong on the water */
export const FLOATS = new Set(['duckling', 'swan', 'poolFloat', 'swimRing', 'rowBoat', 'sailBoat', 'buoy', 'gondola', 'seaTurtle', 'canoe']);

function placeChecks(site: string, all: Slot[], err: (m: string) => void) {
  const g = groundOf(site);
  for (const s of all) {
    if (s.depth > 0) continue;
    if (s.wall) err(`${s.id} hangs on a wall that is not there`);
    const r = rectOf(s, 0.02);
    if (s.pos[1] < 0) {
      if (!FLOATS.has(s.kind)) err(`${s.id} does not float`);
      if (!g.afloat(r)) err(`${s.id} is not on the water`);
    } else {
      if (!g.holds(r)) err(`${s.id} hangs over the edge`);
      if (!g.dry(r)) err(`${s.id} stands in the water`);
      if (g.blocked(r)) err(`${s.id} stands inside the landscape`);
    }
  }
}

/* ------------------------------------------------------------------ */
/* Does the room make sense? (beyond "nothing overlaps")               */
/* ------------------------------------------------------------------ */

/** Furniture that belongs with its back against a wall. */
export const WALL_BACKED = new Set(['bed', 'bigBed', 'shellBed', 'wardrobe', 'bookcase', 'desk', 'vanity', 'counter', 'sinkCounter', 'stove', 'fridge', 'fireplace', 'piano', 'washbasin', 'toilet', 'bathtub', 'displayCase', 'iceCreamFreezer', 'nightstand', 'dresser']);
/** Furniture you have to reach from the front (doors, drawers, a hearth). */
export const NEEDS_FRONT = new Set(['wardrobe', 'bookcase', 'shopShelf', 'dresser', 'fridge', 'stove', 'sinkCounter', 'counter', 'washbasin', 'toilet', 'fireplace', 'displayCase', 'iceCreamFreezer', 'shopCounter', 'vanity', 'desk', 'piano', 'nightstand']);
/** ...where a seat in front is exactly right. */
const SEAT_AT = new Set(['desk', 'vanity', 'piano', 'counter', 'shopCounter']);
const SEATS = new Set(['chair', 'stool', 'pouf', 'armchair', 'zabuton']);
/** Only soft things lie on beds and sofas. */
export const SOFT = new Set(['pillow', 'cushion', 'heartCushion', 'blanket', 'teddy', 'bunny', 'whale', 'dino', 'crownCushion', 'giftBox']);
const BEDLIKE = new Set(['bed', 'bigBed', 'shellBed', 'sofa', 'cloudSofa']);
/** Never indoors. */
const OUTDOOR = new Set(['beachUmbrella']);

function facing(s: Slot): [number, number] {
  return [Math.round(Math.sin(s.rotY)), Math.round(Math.cos(s.rotY))];
}

function logicChecks(all: Slot[], W: number, D: number, err: (m: string) => void) {
  const floor = all.filter((s) => s.depth === 0 && s.mount !== 'wall' && s.mount !== 'flat' && !s.wall);
  const byId = new Map(all.map((s) => [s.id, s]));
  for (const s of all) if (OUTDOOR.has(s.kind)) err(`${s.id} does not belong indoors`);

  for (const s of floor) {
    const [fx, fz] = facing(s);
    const r = rectOf(s, 0);
    // back against a wall: facing +z → back on the right wall (z = 0); facing +x → back on the left wall (x = 0)
    if (WALL_BACKED.has(s.kind)) {
      const tv = all.some((c) => c.parent === s.id && c.kind === 'tvScreen');
      const backed = (fz === 1 && r.z0 < 0.16) || (fx === 1 && r.x0 < 0.16);
      if (!backed && !tv) err(`${s.id} should stand with its back against a wall`);
    }
    // keep the front reachable
    if (NEEDS_FRONT.has(s.kind)) {
      // the middle of the front needs ~40 cm of space (corners may touch)
      const depth = 0.4;
      const ix = (r.x1 - r.x0) * 0.25;
      const iz = (r.z1 - r.z0) * 0.25;
      const zone: Rect =
        fx !== 0
          ? { x0: fx > 0 ? r.x1 : r.x0 - depth, x1: fx > 0 ? r.x1 + depth : r.x0, z0: r.z0 + iz, z1: r.z1 - iz }
          : { x0: r.x0 + ix, x1: r.x1 - ix, z0: fz > 0 ? r.z1 : r.z0 - depth, z1: fz > 0 ? r.z1 + depth : r.z0 };
      for (const o of floor) {
        if (o === s) continue;
        if (SEATS.has(o.kind) && SEAT_AT.has(s.kind)) continue;
        if (overlap(zone, rectOf(o)) > 0.02) err(`${o.id} blocks the front of ${s.id}`);
      }
    }
  }
  // seats must not face a wall up close
  for (const s of floor) {
    if (!['chair', 'armchair', 'sofa', 'cloudSofa', 'throne', 'cinemaSeat'].includes(s.kind)) continue;
    const [fx, fz] = facing(s);
    const r = rectOf(s, 0);
    if ((fz === -1 && r.z0 < 0.5) || (fx === -1 && r.x0 < 0.5)) {
      const target = floor.some((o) => o !== s && ['desk', 'vanity', 'diningTable', 'roundTable', 'counter', 'shopCounter', 'piano', 'fireplace', 'coffeeTable', 'lowTable'].includes(o.kind) && overlap(rectOf(o), { x0: r.x0 - 0.6, x1: r.x1 + 0.6, z0: r.z0 - 0.6, z1: r.z1 + 0.6 }) > 0);
      if (!target) err(`${s.id} faces the wall`);
    }
  }
  // only soft things lie on beds, sofas and seats
  for (const s of all) {
    if (!s.parent) continue;
    const p = byId.get(s.parent);
    if (p && BEDLIKE.has(p.kind) && !SOFT.has(s.kind)) err(`${s.id} (${s.kind}) lying on ${p.id}`);
  }
  void W;
  void D;
}
