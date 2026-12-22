/**
 * Room level format + resolver. Levels are plain data; the resolver turns
 * them into world-space slots, the unpack order and the boxes.
 */
import type { FloorStyle, SkyStyle, WallStyle } from './textures';
import { itemDef, itemKey } from './items';
import { mulberry32, hashString } from '../../core/util';

export interface RoomTheme {
  floor: FloorStyle;
  floorColor: string;
  floorColor2?: string;
  wall: WallStyle;
  wallColor: string;
  wallColor2?: string;
  /** optional different wallpaper on the right wall */
  wallR?: WallStyle;
  wallRColor?: string;
  wallRColor2?: string;
  trim: string;
  sky?: SkyStyle;
  /** colour of the floating base under the room */
  base?: string;
}

export interface Opening {
  wall: 'L' | 'R';
  at: number;
  kind: 'window' | 'door' | 'arch' | 'round';
  w?: number;
  h?: number;
  y?: number;
}

export interface PlacementDef {
  id?: string;
  k: string;
  c?: number | string;
  x?: number;
  z?: number;
  y?: number;
  /** quarter turns: 0 faces +z (toward the viewer's left), 1 faces +x */
  r?: number;
  wall?: 'L' | 'R';
  at?: number;
  on?: string;
  lvl?: number;
  fixed?: boolean;
  s?: number;
}

export interface CatSpotDef {
  x: number;
  z: number;
  y?: number;
  pose: 'sit' | 'loaf' | 'sleep';
  on?: string;
  lvl?: number;
  /** facing in quarter turns (default faces the viewer) */
  r?: number;
}

export interface RoomDef {
  name: string;
  size: [number, number];
  wallH?: number;
  theme: RoomTheme;
  openings: Opening[];
  items: PlacementDef[];
  cat: CatSpotDef[];
  /** target number of items per box */
  perBox?: number;
  /** par time (seconds) for the Timed challenge */
  par?: number;
}

export interface Slot {
  id: string;
  index: number;
  kind: string;
  key: string;
  variant?: number | string;
  pos: [number, number, number];
  rotY: number;
  scale: number;
  parent?: string;
  mount: 'floor' | 'wall' | 'surface' | 'flat';
  wall?: 'L' | 'R';
  fixed: boolean;
  depth: number;
  /** footprint in world space (after rotation): [w, d] and height */
  foot: [number, number];
  height: number;
}

export interface CatSpot {
  pos: [number, number, number];
  pose: 'sit' | 'loaf' | 'sleep';
  needs?: string;
  rotY: number;
}

export interface ResolvedRoom {
  def: RoomDef;
  W: number;
  D: number;
  H: number;
  slots: Slot[];
  fixed: Slot[];
  /** slot ids in unpack order (placeable slots only) */
  order: string[];
  /** number of items in each box */
  boxes: number[];
  cat: CatSpot[];
  /** time on the clock */
  limitMs: number;
  /** finishing within this time earns the speed challenge */
  parMs: number;
}

/**
 * The countdown of a room: time per object, a little brisker every world, and
 * plenty of extra time in the first few levels. Finishing with about a third
 * of the clock left earns the speed challenge.
 */
export function roomClock(objects: number, index: number, world = 0) {
  const warmUp = Math.max(0, 1 - index / 9) * 5;
  const limit = Math.round((25 + objects * (7.6 - world * 0.35 + warmUp)) / 5) * 5;
  return { limitMs: limit * 1000, parMs: Math.round((limit * 0.68) / 5) * 5000 };
}

const WALL_GAP = 0.02;

export function resolveRoom(def: RoomDef, seedKey = def.name): ResolvedRoom {
  const [W, D] = def.size;
  const H = def.wallH ?? 3.4;
  const byId = new Map<string, Slot>();
  const all: Slot[] = [];
  let auto = 0;

  def.items.forEach((p, index) => {
    const d = itemDef(p.k);
    const id = p.id ?? `${p.k}#${auto++}`;
    if (byId.has(id)) throw new Error(`${def.name}: duplicate slot id ${id}`);
    const s = p.s ?? 1;
    let pos: [number, number, number];
    let rotY = ((p.r ?? 0) * Math.PI) / 2;
    let depth = 0;
    let mount = d.mount ?? 'floor';
    if (p.wall) {
      mount = 'wall';
      const dd = d.size[2] * s;
      const y = p.y ?? 1.2;
      if (p.wall === 'L') {
        pos = [WALL_GAP + dd / 2, y, p.at ?? D / 2];
        rotY = Math.PI / 2;
      } else {
        pos = [p.at ?? W / 2, y, WALL_GAP + dd / 2];
        rotY = 0;
      }
    } else if (p.on) {
      const parent = byId.get(p.on);
      if (!parent) throw new Error(`${def.name}: parent ${p.on} must be listed before ${id}`);
      const pd = itemDef(parent.kind);
      const surfaces = pd.surfaces ?? [pd.size[1]];
      const lvl = Math.min(surfaces.length - 1, p.lvl ?? surfaces.length - 1);
      const lx = (p.x ?? 0) * parent.scale;
      const lz = (p.z ?? 0) * parent.scale;
      const c = Math.cos(parent.rotY);
      const sn = Math.sin(parent.rotY);
      pos = [parent.pos[0] + lx * c + lz * sn, parent.pos[1] + surfaces[lvl] * parent.scale + (p.y ?? 0), parent.pos[2] - lx * sn + lz * c];
      rotY = parent.rotY + ((p.r ?? 0) * Math.PI) / 2;
      depth = parent.depth + 1;
      if (mount === 'floor') mount = 'surface';
    } else {
      pos = [p.x ?? W / 2, p.y ?? 0, p.z ?? D / 2];
    }
    const quarter = Math.round(rotY / (Math.PI / 2));
    const odd = Math.abs(quarter) % 2 === 1;
    const slot: Slot = {
      id,
      index,
      kind: p.k,
      key: itemKey(p.k, p.c),
      variant: p.c,
      pos,
      rotY,
      scale: s,
      parent: p.on,
      mount,
      wall: p.wall,
      fixed: !!p.fixed,
      depth,
      foot: odd ? [d.size[2] * s, d.size[0] * s] : [d.size[0] * s, d.size[2] * s],
      height: d.size[1] * s,
    };
    byId.set(id, slot);
    all.push(slot);
  });

  const slots = all.filter((s) => !s.fixed);
  const fixed = all.filter((s) => s.fixed);
  // a placeable child of a fixed parent is fine; a fixed child of a placeable parent is not
  for (const f of fixed) if (f.parent && !byId.get(f.parent)!.fixed) throw new Error(`${def.name}: fixed ${f.id} sits on placeable ${f.parent}`);

  // Unpack order: big furniture first, then things that stand on it; shuffled
  // a little inside each layer so every room feels different.
  const rnd = mulberry32(hashString(seedKey));
  const ranked = slots
    .map((s) => ({ s, k: s.depth * 10 + (s.mount === 'flat' ? -0.5 : 0) - Math.min(3, s.foot[0] * s.foot[1] * s.height) * 0.6 + rnd() * 2.2 }))
    .sort((a, b) => a.k - b.k)
    .map((x) => x.s.id);

  const n = ranked.length;
  const per = def.perBox ?? (n <= 12 ? 4 : n <= 25 ? 5 : n <= 40 ? 6 : 8);
  const boxCount = Math.max(1, Math.ceil(n / per));
  const boxes: number[] = [];
  for (let i = 0; i < boxCount; i++) boxes.push(Math.floor(n / boxCount) + (i < n % boxCount ? 1 : 0));
  // shuffle inside each box
  const order: string[] = [];
  let at = 0;
  for (const cnt of boxes) {
    const chunk = ranked.slice(at, at + cnt);
    for (let i = chunk.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [chunk[i], chunk[j]] = [chunk[j], chunk[i]];
    }
    // a thing never pops out before what it stands on: with a limited number
    // of spots in the air, that guarantees something is always placeable
    const seen = new Set(order);
    const pending = [...chunk];
    while (pending.length) {
      const i = pending.findIndex((id) => {
        const p = byId.get(id)!.parent;
        return !p || byId.get(p)!.fixed || seen.has(p) || !pending.includes(p);
      });
      const id = pending.splice(Math.max(0, i), 1)[0];
      seen.add(id);
      order.push(id);
    }
    at += cnt;
  }

  const cat: CatSpot[] = def.cat.map((c) => {
    if (c.on) {
      const parent = byId.get(c.on);
      if (!parent) throw new Error(`${def.name}: cat spot on unknown ${c.on}`);
      const pd = itemDef(parent.kind);
      const surfaces = pd.surfaces ?? [pd.size[1]];
      const lvl = Math.min(surfaces.length - 1, c.lvl ?? surfaces.length - 1);
      const cs = Math.cos(parent.rotY);
      const sn = Math.sin(parent.rotY);
      const lx = c.x * parent.scale;
      const lz = c.z * parent.scale;
      return {
        pos: [parent.pos[0] + lx * cs + lz * sn, parent.pos[1] + surfaces[lvl] * parent.scale + (c.y ?? 0), parent.pos[2] - lx * sn + lz * cs],
        pose: c.pose,
        needs: parent.fixed ? undefined : parent.id,
        rotY: ((c.r ?? 0.5) * Math.PI) / 2,
      };
    }
    return { pos: [c.x, c.y ?? 0, c.z], pose: c.pose, rotY: ((c.r ?? 0.5) * Math.PI) / 2 };
  });

  return { def, W, D, H, slots, fixed, order, boxes, cat, ...roomClock(n, 0) };
}
