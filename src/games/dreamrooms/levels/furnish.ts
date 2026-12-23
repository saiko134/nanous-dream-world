/**
 * Dream Rooms — the furnisher. Takes a laid-out room (hand-built or composed)
 * and moves the whole household in, strictly from the room's own list
 * (stock.ts): what does not belong is taken out, repeated things are swapped
 * for others of the same size, then shelves, plants and wall decor fill the
 * gaps and every table and shelf is dressed.
 *
 * Where things may stand: with their back to a wall, beside a seat or a bed,
 * low ones along the open front of the room, toys on the rug, and in the
 * bigger rooms small groups (a tea table, a pair of chairs, a shop's display)
 * on the open floor. Nothing ever stands loose in the middle of the room.
 *
 * Works by the same rules as validate.ts, and the result is checked against
 * it. Deterministic: the same room always comes out the same.
 */
import type { PlacementDef, RoomDef } from '../roomDef';
import { ITEMS } from '../items';
import { validateRoom, NEEDS_FRONT, WALL_BACKED, WORLD_RANGES } from '../validate';
import { hashString, mulberry32 } from '../../../core/util';
import { ALWAYS_ON, FURNITURE, goodsFor, roomStock, WALL_FITTINGS, type Likes, type Stock } from './stock';
import { TRIES } from './tries';

type WallId = 'R' | 'L';
interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}
/** a placement with its position worked out */
interface Geo {
  p: PlacementDef;
  id: string;
  k: string;
  x: number;
  y: number;
  z: number;
  /** quarter turns */
  q: number;
  s: number;
  depth: number;
  rect: Rect;
  h: number;
}

const r3 = (v: number) => Math.round(v * 1000) / 1000;
const overlap = (a: Rect, b: Rect) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0));
const hits = (a: Rect, b: Rect) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.001 && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > 0.001;
const grow = (r: Rect, m: number): Rect => ({ x0: r.x0 - m, x1: r.x1 + m, z0: r.z0 - m, z1: r.z1 + m });
const colorsOf = (k: string) => ITEMS[k].colors?.length ?? 1;
const isFlat = (k: string) => ITEMS[k].mount === 'flat';

/** things that naturally come in sets: how many may look exactly the same */
const SETS: Record<string, number> = {
  pillow: 2,
  nightstand: 2,
  chair: 2,
  stool: 2,
  zabuton: 2,
  pouf: 2,
  cinemaSeat: 3,
  counter: 2,
  wallCabinet: 2,
  lounger: 2,
  armchair: 1,
  bookcase: 1,
  wardrobe: 1,
  wallShelf: 2,
  boxShelf: 1,
};
/** only one of these per room, whatever the colour */
const SINGLE = new Set(['cashRegister', 'clock', 'cuckoo', 'menuBoard', 'posterCat', 'laptop', 'coffeeMachine', 'calendar', 'coatHooks', 'moonPhases', 'wallPlant', 'toaster', 'aquarium', 'sewingMachine', 'mixer', 'blender', 'kettle', 'scale', 'typewriter', 'gameConsole', 'projector', 'stringLights', 'towelRail', 'shipWheel', 'panRack', 'corkBoard', 'fishBowl', 'petCage', 'pillow', 'dollhouse']);

/** how often a floor piece may come back in another colour (the rest: once) */
const MOST: Record<string, number> = {
  sideTable: 2, trunk: 2, displayCase: 3, consoleTable: 2, lowShelf: 2, ladderShelf: 2, bookcase: 3, shopShelf: 4, dresser: 2,
  plantBig: 2, monstera: 2, snakePlant: 2, pouf: 3, bench: 2, floorLamp: 2, flowerBucket: 2, lavender: 2, mushroom: 3, toadstoolSeat: 3, coral: 3, seaweed: 2, anemone: 2, coralFan: 2,
  jellyLamp: 2, paperLantern: 3, treasureChest: 2, dressForm: 3, vasePedestal: 2, catBed: 2, surfboard: 2, suitcase: 2, basket: 2, bookTower: 2, lollipopTree: 2, gummyBear: 2, candelabra: 1, palm: 2, stool: 2,
  marshmallowSeat: 2, knight: 2, starShard: 2, flowerColumn: 2, clayPots: 2, toyCar: 2, armchair: 2, cloudSeat: 2, bamboo: 2, pampas: 2, balloons: 1,
};

/** usable part of a surface: size and centre (default: the whole top) */
function area(k: string, lvl: number): { w: number; d: number; x?: number; z?: number; round?: boolean; block?: [number, number] } | null {
  const [w, , d] = ITEMS[k].size;
  switch (k) {
    case 'stove':
    case 'cinemaSeat':
      return null;
    case 'bookcase':
      return { w: 0.98, d: 0.37 };
    case 'wallShelf':
      return { w: 0.96, d: 0.28 };
    case 'boxShelf':
      return lvl === 0 ? { w: 0.52, d: 0.24, z: 0.01 } : { w: 0.58, d: 0.25 };
    case 'lowShelf':
      return lvl === 2 ? { w: 1.14, d: 0.36 } : { w: 1.08, d: 0.33, z: 0.01 };
    case 'ladderShelf':
      return { w: 0.68, d: 0.37 - lvl * 0.055, z: -0.01 - lvl * 0.027 };
    case 'barCart':
      return { w: 0.66, d: 0.36 };
    case 'consoleTable':
      return lvl === 0 ? { w: 0.94, d: 0.28 } : { w: 1.04, d: 0.33 };
    case 'marketStall':
      return { w: 1.24, d: 0.54 };
    case 'vanity':
      return { w: 1.12, d: 0.32, z: 0.07 };
    case 'washbasin':
      return { w: 0.78, d: 0.42, block: [-0.21, 0.21] };
    case 'roundTable':
      return { w: 0.76, d: 0.76, round: true };
    case 'sofa':
    case 'cloudSofa':
      return { w: w * 0.8, d: 0.2, z: -0.12 };
    case 'bed':
    case 'bigBed':
    case 'shellBed':
      return { w: w - 0.34, d: d * 0.52, z: d * 0.14 };
    default:
      return { w: w - 0.07, d: d - 0.05 };
  }
}
const BEDLIKE = new Set(['bed', 'bigBed', 'shellBed', 'sofa', 'cloudSofa']);
const set = (s: string) => new Set(s.split(' '));

/** pieces that like to stand next to a seat, a bed or a desk */
const BESIDE = set('sideTable floorLamp tripodLamp cloudLamp starLamp2 pouf magazineRack basket bookTower catBed bench stool toadstoolSeat marshmallowSeat bin cloudSeat');
/** low things that also look right along the open front of the room */
const FRONT = set('flowerBucket lavender catBed catBowls basket mushroom coral anemone giantClam pufferFish amphora paperLantern toadstoolSeat snail treasureChest giantYarn beachBall roseBush rocks fern clayPots jellyBeans marshmallowSeat gummyBear starShard cannonballs catTeaser toyChest rockingHorse sandBucket zenGarden');
/** somebody sits or lies here: things may stand beside it */
const SEATING = set('sofa cloudSofa armchair bed bigBed shellBed lounger hammockChair throne cloudSeat');

/** tables that need no space in front of them */
const LOW_TABLES = new Set(['sideTable', 'roundTable', 'lowTable', 'trunk']);
const SEAT_FRONT = new Set(['armchair', 'sofa', 'cloudSofa', 'throne', 'toilet', 'bathtub']);
/** decor that belongs high up on the wall */
const HIGH = new Set(['bunting', 'stringLights', 'moonPhases', 'pennants']);

/** how much each world adds before the shelves are dressed: storage, groups on the open floor, other floor pieces, shelves, wall decor */
const QUOTA = [
  [2, 0, 4, 2, 4],
  [3, 1, 6, 3, 5],
  [3, 1, 9, 5, 8],
  [5, 2, 13, 7, 11],
  [7, 3, 18, 9, 15],
];

export const furnishTarget = (base: number, world: number) => Math.max(WORLD_RANGES[world][0] + 2, Math.min(WORLD_RANGES[world][1] - 2, Math.round(base * 2.12) + 1));

class Furnisher {
  items: PlacementDef[] = [];
  geo = new Map<string, Geo>();
  kidsOf = new Map<string, Geo[]>();
  kinds = new Map<string, number>();
  keys = new Map<string, number>();
  W: number;
  D: number;
  H: number;
  stock: Stock;
  tone: number;
  doors: Rect[] = [];
  catFloor: Rect[] = [];
  private n = 0;
  /** objects to place (built-in pieces not counted) */
  count = 0;
  /* worked out once, thrown away whenever something moves */
  private solids: { g: Geo; front: Rect | null }[] | null = null;
  private walls: Record<WallId, Geo[]> | null = null;

  constructor(
    public def: RoomDef,
    public world: number,
    public rnd: () => number,
  ) {
    [this.W, this.D] = def.size;
    this.H = def.wallH ?? 3.4;
    this.stock = roomStock(def.name);
    this.tone = Math.floor(rnd() * 5);
    for (const o of def.openings) {
      if (o.kind !== 'door') continue;
      const w = (o.w ?? 1) / 2 + 0.08;
      this.doors.push(o.wall === 'L' ? { x0: 0, x1: 1.0, z0: o.at - w, z1: o.at + w } : { x0: o.at - w, x1: o.at + w, z0: 0, z1: 1.0 });
    }
    for (const c of def.cat) if (!c.on && !(c.y && c.y > 0)) this.catFloor.push({ x0: c.x - 0.3, x1: c.x + 0.3, z0: c.z - 0.3, z1: c.z + 0.3 });
    def.items.forEach((p, i) => this.add({ ...p, id: p.id ?? `~b${i}` }));
  }

  /* ---------- bookkeeping ---------- */

  private key(p: PlacementDef) {
    const n = colorsOf(p.k);
    return `${p.k}|${typeof p.c === 'number' ? Math.min(n - 1, p.c) : (p.c ?? 0)}`;
  }

  private work(p: PlacementDef): Geo {
    const d = ITEMS[p.k];
    const s = p.s ?? 1;
    let x = 0;
    let y = 0;
    let z = 0;
    let q = p.r ?? 0;
    let depth = 0;
    if (p.wall) {
      const out = 0.02 + (d.size[2] * s) / 2;
      y = p.y ?? 1.2;
      if (p.wall === 'L') {
        x = out;
        z = p.at ?? this.D / 2;
        q = 1;
      } else {
        x = p.at ?? this.W / 2;
        z = out;
        q = 0;
      }
    } else if (p.on) {
      const P = this.geo.get(p.on)!;
      const surf = ITEMS[P.k].surfaces ?? [ITEMS[P.k].size[1]];
      const lvl = Math.min(surf.length - 1, p.lvl ?? surf.length - 1);
      const a = (P.q * Math.PI) / 2;
      const lx = (p.x ?? 0) * P.s;
      const lz = (p.z ?? 0) * P.s;
      x = P.x + lx * Math.cos(a) + lz * Math.sin(a);
      y = P.y + surf[lvl] * P.s + (p.y ?? 0);
      z = P.z - lx * Math.sin(a) + lz * Math.cos(a);
      q = P.q + (p.r ?? 0);
      depth = P.depth + 1;
    } else {
      x = p.x ?? this.W / 2;
      y = p.y ?? 0;
      z = p.z ?? this.D / 2;
    }
    const odd = Math.abs(Math.round(q)) % 2 === 1;
    const w = (odd ? d.size[2] : d.size[0]) * s;
    const dd = (odd ? d.size[0] : d.size[2]) * s;
    return { p, id: p.id!, k: p.k, x, y, z, q, s, depth, rect: { x0: x - w / 2, x1: x + w / 2, z0: z - dd / 2, z1: z + dd / 2 }, h: d.size[1] * s };
  }

  private bump(p: PlacementDef, by: number) {
    this.kinds.set(p.k, (this.kinds.get(p.k) ?? 0) + by);
    const k = this.key(p);
    this.keys.set(k, (this.keys.get(k) ?? 0) + by);
  }

  add(p: PlacementDef): Geo {
    if (!p.id) p.id = `~${++this.n}`;
    const g = this.work(p);
    this.items.push(p);
    if (!p.fixed) this.count++;
    this.geo.set(g.id, g);
    if (g.depth === 0) this.solids = this.walls = null;
    if (p.on) this.kidsOf.set(p.on, [...(this.kidsOf.get(p.on) ?? []), g]);
    this.bump(p, 1);
    return g;
  }

  /** changes a placement in place (same id, same position in the list) */
  private alter(p: PlacementDef, change: Partial<PlacementDef>) {
    this.bump(p, -1);
    Object.assign(p, change);
    this.bump(p, 1);
    const g = this.work(p);
    const old = this.geo.get(p.id!)!;
    this.geo.set(g.id, g);
    if (g.depth === 0) this.solids = this.walls = null;
    if (p.on) this.kidsOf.set(p.on, this.kidsOf.get(p.on)!.map((k) => (k === old ? g : k)));
  }

  /** everything standing on the floor, with the strip it needs free in front */
  floor() {
    if (!this.solids) {
      this.solids = [];
      for (const g of this.geo.values()) if (g.depth === 0 && !g.p.wall && !isFlat(g.k)) this.solids.push({ g, front: this.front(g.k, g.rect, g.q) });
    }
    return this.solids;
  }
  hung(w: WallId) {
    if (!this.walls) {
      this.walls = { R: [], L: [] };
      for (const g of this.geo.values()) if (g.p.wall) this.walls[g.p.wall].push(g);
    }
    return this.walls[w];
  }

  /* ---------- choosing things ---------- */

  kindCap(k: string) {
    if (SINGLE.has(k)) return 1;
    const m = ITEMS[k].mount ?? 'floor';
    return Math.min(colorsOf(k), MOST[k] ?? (m === 'floor' ? 1 : m === 'wall' ? 2 : this.world >= 3 ? 3 : 2));
  }

  /** a colour of this kind that is not in the room yet (−1 = none left) */
  freshColor(k: string): number {
    const n = colorsOf(k);
    for (let i = 0; i < n; i++) {
      const c = (this.tone + i + (this.kinds.get(k) ?? 0)) % n;
      if (!this.keys.get(`${k}|${c}`)) return c;
    }
    return -1;
  }

  /** kinds from one of the room's lists, the most telling and least used first */
  ranked(likes: Likes): string[] {
    const out: { k: string; s: number }[] = [];
    for (const k in likes) {
      const have = this.kinds.get(k) ?? 0;
      if (have >= this.kindCap(k)) continue;
      out.push({ k, s: likes[k] - have * 2.2 + this.rnd() * 2.2 });
    }
    return out.sort((a, b) => b.s - a.s).map((x) => x.k);
  }

  /* ---------- where things may stand ---------- */

  /** the strip a piece needs free in front of it */
  private front(k: string, rect: Rect, q: number): Rect | null {
    const need = NEEDS_FRONT.has(k) || (ITEMS[k].surfaces && k in this.stock.store) ? 0.42 : SEAT_FRONT.has(k) ? 0.3 : 0;
    if (!need || LOW_TABLES.has(k)) return null;
    const fx = Math.round(Math.sin((q * Math.PI) / 2));
    const fz = Math.round(Math.cos((q * Math.PI) / 2));
    const ix = (rect.x1 - rect.x0) * 0.18;
    const iz = (rect.z1 - rect.z0) * 0.18;
    return fx !== 0 ? { x0: fx > 0 ? rect.x1 : rect.x0 - need, x1: fx > 0 ? rect.x1 + need : rect.x0, z0: rect.z0 + iz, z1: rect.z1 - iz } : { x0: rect.x0 + ix, x1: rect.x1 - ix, z0: fz > 0 ? rect.z1 : rect.z0 - need, z1: fz > 0 ? rect.z1 + need : rect.z0 };
  }

  floorFree(k: string, rect: Rect, q: number, margin: number, skip?: Geo): boolean {
    if (rect.x0 < 0.01 || rect.z0 < 0.01 || rect.x1 > this.W - 0.03 || rect.z1 > this.D - 0.03) return false;
    for (const d of this.doors) if (hits(rect, d)) return false;
    if (!skip) for (const c of this.catFloor) if (hits(rect, c)) return false;
    const g = grow(rect, margin);
    let mine: Rect | null | undefined;
    for (const { g: o, front } of this.floor()) {
      if (o === skip) continue;
      if (hits(g, o.rect)) return false;
      if (front && hits(rect, front)) return false;
      if (mine === undefined) mine = this.front(k, rect, q);
      if (mine && hits(mine, o.rect)) return false;
    }
    return true;
  }

  /** may something this tall stand against this stretch of wall? */
  private tallOK(wall: WallId, a: number, b: number, h: number, skip?: Geo): boolean {
    for (const o of this.def.openings) {
      if (o.wall !== wall || o.kind === 'door') continue;
      const w = (o.w ?? (o.kind === 'round' ? 1.0 : 1.3)) / 2;
      if (h > (o.y ?? 1.25) + 0.04 && a < o.at + w + 0.05 && b > o.at - w - 0.05) return false;
    }
    for (const g of this.hung(wall)) {
      if (g === skip) continue;
      const [ga, gb] = wall === 'R' ? [g.rect.x0, g.rect.x1] : [g.rect.z0, g.rect.z1];
      if (a < gb - 0.03 && b > ga + 0.03 && h > g.y - 0.02) return false;
    }
    return true;
  }

  /** a piece with its back to one of the walls */
  againstWall(k: string, c: number): Geo | null {
    const [w, h, d] = ITEMS[k].size;
    let best: { p: PlacementDef; s: number } | null = null;
    for (const wall of ['R', 'L'] as WallId[]) {
      const len = wall === 'R' ? this.W : this.D;
      for (let u = w / 2 + 0.05; u <= len - w / 2 - 0.05; u += 0.09) {
        const rect: Rect = wall === 'R' ? { x0: u - w / 2, x1: u + w / 2, z0: 0.04, z1: 0.04 + d } : { x0: 0.04, x1: 0.04 + d, z0: u - w / 2, z1: u + w / 2 };
        const q = wall === 'R' ? 0 : 1;
        if (!this.tallOK(wall, u - w / 2, u + w / 2, h)) continue;
        if (!this.floorFree(k, rect, q, 0.03)) continue;
        // snug beside a neighbour or in a corner
        const near = grow(rect, 0.16);
        const snug = u - w / 2 < 0.2 || u + w / 2 > len - 0.2 || this.floor().some((o) => hits(near, o.g.rect));
        const s = this.rnd() + (snug ? 0 : 0.5);
        if (!best || s < best.s) best = { p: wall === 'R' ? { k, x: r3(u), z: r3(0.04 + d / 2), r: 0, c } : { k, x: r3(0.04 + d / 2), z: r3(u), r: 1, c }, s };
      }
    }
    return best ? this.add(best.p) : null;
  }

  /** beside a seat, a bed or a sofa in the open, in line with its back */
  beside(k: string, c: number): Geo | null {
    const [w, h, d] = ITEMS[k].size;
    let best: { x: number; z: number; q: number; s: number } | null = null;
    for (const { g: o } of this.floor()) {
      if (!SEATING.has(o.k) || Math.abs(o.q % 1) > 0.01) continue;
      const q = Math.round(o.q);
      const odd = Math.abs(q) % 2 === 1;
      const fw = odd ? d : w;
      const fd = odd ? w : d;
      const fx = Math.round(Math.sin((q * Math.PI) / 2));
      const fz = Math.round(Math.cos((q * Math.PI) / 2));
      const cx = (o.rect.x0 + o.rect.x1) / 2;
      const cz = (o.rect.z0 + o.rect.z1) / 2;
      const hw = (o.rect.x1 - o.rect.x0) / 2;
      const hd = (o.rect.z1 - o.rect.z0) / 2;
      for (const side of [-1, 1]) {
        const x = odd ? cx - fx * (hw - fw / 2) : cx + side * (hw + fw / 2 + 0.06);
        const z = odd ? cz + side * (hd + fd / 2 + 0.06) : cz - fz * (hd - fd / 2);
        // tall things would hide the room from the front corner
        if (h > 0.95 && x + z > (this.W + this.D) * 0.62) continue;
        const rect: Rect = { x0: x - fw / 2, x1: x + fw / 2, z0: z - fd / 2, z1: z + fd / 2 };
        if (!this.floorFree(k, rect, q, 0.02)) continue;
        if (rect.z0 < 0.35 && !this.tallOK('R', rect.x0, rect.x1, h)) continue;
        if (rect.x0 < 0.35 && !this.tallOK('L', rect.z0, rect.z1, h)) continue;
        const s = this.rnd();
        if (!best || s < best.s) best = { x, z, q, s };
      }
    }
    return best ? this.add({ k, x: r3(best.x), z: r3(best.z), r: ((best.q % 4) + 4) % 4, c }) : null;
  }

  /** a low thing along the open front, near a corner or something that already stands there */
  atFront(k: string, c: number): Geo | null {
    const [w, h, d] = ITEMS[k].size;
    if (h > 0.85) return null;
    const square = Math.abs(w - d) < 0.09;
    let best: { x: number; z: number; q: number; s: number } | null = null;
    for (const along of ['x', 'z'] as const) {
      const q = square ? 0.5 : along === 'x' ? 0 : 1;
      const odd = along === 'z' && !square;
      const fw = odd ? d : w;
      const fd = odd ? w : d;
      const len = along === 'x' ? this.W : this.D;
      const half = (along === 'x' ? fw : fd) / 2;
      for (let u = half + 0.08; u <= len - half - 0.08; u += 0.1) {
        const x = along === 'x' ? u : this.W - fw / 2 - 0.09;
        const z = along === 'x' ? this.D - fd / 2 - 0.09 : u;
        const rect: Rect = { x0: x - fw / 2, x1: x + fw / 2, z0: z - fd / 2, z1: z + fd / 2 };
        if (!this.floorFree(k, rect, q, 0.06)) continue;
        const near = grow(rect, 0.22);
        const kept = u > len - half - 0.4 || this.floor().some((o) => hits(near, o.g.rect));
        const s = this.rnd() + (kept ? 0 : 0.8);
        if (!best || s < best.s) best = { x, z, q, s };
      }
    }
    return best ? this.add({ k, x: r3(best.x), z: r3(best.z), r: best.q, c }) : null;
  }

  /** a toy on one of the rugs */
  onRug(k: string, c: number): Geo | null {
    const [w, , d] = ITEMS[k].size;
    const half = Math.max(w, d) / 2;
    let best: { x: number; z: number; s: number } | null = null;
    for (const g of this.geo.values()) {
      if (!isFlat(g.k) || g.k === 'bathMat' || g.depth > 0) continue;
      for (let x = g.rect.x0 + half; x <= g.rect.x1 - half; x += 0.12)
        for (let z = g.rect.z0 + half; z <= g.rect.z1 - half; z += 0.12) {
          const rect: Rect = { x0: x - half, x1: x + half, z0: z - half, z1: z + half };
          if (!this.floorFree(k, rect, 0.5, 0.08)) continue;
          const s = this.rnd();
          if (!best || s < best.s) best = { x, z, s };
        }
    }
    return best ? this.add({ k, x: r3(best.x), z: r3(best.z), r: 0.5, c }) : null;
  }

  /** puts a floor piece where that kind of thing belongs */
  private settle(k: string, c: number): Geo | null {
    if (k in this.stock.play) return this.onRug(k, c) ?? this.atFront(k, c);
    if (BESIDE.has(k) && this.rnd() < 0.65) return this.beside(k, c) ?? this.againstWall(k, c) ?? (FRONT.has(k) ? this.atFront(k, c) : null);
    if (FRONT.has(k) && this.rnd() < 0.3) return this.atFront(k, c) ?? this.againstWall(k, c);
    return this.againstWall(k, c) ?? (BESIDE.has(k) ? this.beside(k, c) : null) ?? (FRONT.has(k) ? this.atFront(k, c) : null);
  }

  /* ---------- groups on the open floor ---------- */

  /** the roomiest free spot for a group of this size */
  private clearing(w: number, d: number): { x: number; z: number } | null {
    let best: { x: number; z: number; s: number } | null = null;
    const rugs = [...this.geo.values()].filter((g) => isFlat(g.k) && g.depth === 0);
    for (let x = w / 2 + 0.3; x <= this.W - w / 2 - 0.08; x += 0.1)
      for (let z = d / 2 + 0.3; z <= this.D - d / 2 - 0.08; z += 0.1) {
        const rect: Rect = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 };
        if (this.doors.some((o) => hits(rect, o)) || this.catFloor.some((o) => hits(rect, o))) continue;
        let near = 9;
        let ok = true;
        for (const { g: o, front } of this.floor()) {
          if (front && hits(rect, front)) ok = false;
          const dx = Math.max(o.rect.x0 - rect.x1, rect.x0 - o.rect.x1);
          const dz = Math.max(o.rect.z0 - rect.z1, rect.z0 - o.rect.z1);
          near = Math.min(near, Math.max(dx, dz));
          if (near < 0.26) ok = false;
          if (!ok) break;
        }
        if (!ok) continue;
        // on a rug of its own or none at all, not halfway across somebody else's
        const half = rugs.some((r) => {
          const o = overlap(rect, r.rect) / (w * d);
          return o > 0.05 && o < 0.6;
        });
        const s = -Math.min(near, 0.9) + (half ? 0.8 : 0) + this.rnd() * 0.25;
        if (!best || s < best.s) best = { x: r3(x), z: r3(z), s };
      }
    return best && { x: best.x, z: best.z };
  }

  private isles = 0;
  private addIsle(): boolean {
    for (const kind of this.rankedIsles()) {
      const col = (k: string) => Math.max(0, this.freshColor(k));
      const id = `~${kind}${++this.isles}`;
      if (kind === 'show') {
        const c = this.freshColor('roundTable');
        const at = c < 0 ? null : this.clearing(0.84, 0.84);
        if (!at) continue;
        const P = this.add({ id, k: 'roundTable', ...at, c });
        for (let i = 0; i < 3; i++) this.stand(P, 0, this.ranked(goodsFor(this.stock, P.k, id)));
        return true;
      }
      if (kind === 'play') {
        const at = this.clearing(1.7, 1.7);
        const rug = this.ranked({ rugStar: 3, rugCloud: 2.6, rugHeart: 2.2, rugRound: 2 })[0];
        if (!at || !rug) continue;
        if (this.rugFree(at.x, at.z, 1.75, 1.75)) this.add({ k: rug, ...at, c: col(rug) });
        for (let i = 0; i < 4; i++) {
          for (const k of this.ranked(this.stock.play).slice(0, 4)) {
            const c = this.freshColor(k);
            if (c >= 0 && this.onRug(k, c)) break;
          }
        }
        return true;
      }
      // a table (or none) with seats left and right of it
      const [table, seat, turned] =
        kind === 'tea' ? ['roundTable', 'chair', true] : kind === 'low' ? ['lowTable', 'zabuton', true] : kind === 'poufs' ? ['coffeeTable', 'pouf', true] : ['sideTable', 'armchair', false];
      const t = table as string;
      const st = seat as string;
      const [tw, , td] = ITEMS[t].size;
      const [sw, , sd] = ITEMS[st].size;
      const reach = (turned ? sd : sw) + 0.08;
      const w = tw + 2 * reach;
      const d = Math.max(td, turned ? sw : sd);
      const c = this.freshColor(t);
      if (c < 0) continue;
      const at = this.clearing(w, d);
      if (!at) continue;
      const rug = kind === 'tea' || kind === 'low' ? 'rugRound' : 'rugRect';
      const rc = this.freshColor(rug);
      const [rw, , rd] = ITEMS[rug].size;
      if (rc >= 0 && at.x - rw / 2 > 0.1 && at.z - rd / 2 > 0.1 && at.x + rw / 2 < this.W - 0.05 && at.z + rd / 2 < this.D - 0.05 && this.rugFree(at.x, at.z, rw, rd)) this.add({ k: rug, ...at, c: rc });
      this.add({ id, k: t, ...at, c });
      const off = tw / 2 + 0.08 + (turned ? sd : sw) / 2;
      const c1 = col(st);
      this.add({ k: st, x: r3(at.x - off), z: at.z, r: turned ? 1 : 0, c: c1 });
      this.add({ k: st, x: r3(at.x + off), z: at.z, r: turned ? 3 : 0, c: kind === 'poufs' || kind === 'low' ? col(st) : c1 });
      return true;
    }
    return false;
  }
  private rankedIsles() {
    const l = this.stock.isle;
    return Object.keys(l)
      .map((k) => ({ k, s: l[k] + this.rnd() * 2 }))
      .sort((a, b) => b.s - a.s)
      .map((x) => x.k);
  }
  private rugFree(x: number, z: number, w: number, d: number) {
    const rect: Rect = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 };
    return ![...this.geo.values()].some((g) => isFlat(g.k) && g.depth === 0 && hits(rect, g.rect));
  }

  /** an extra rug where most of the floor is still visible */
  rug(k: string, c: number): Geo | null {
    const [w, , d] = ITEMS[k].size;
    const rugs = [...this.geo.values()].filter((g) => isFlat(g.k) && g.depth === 0);
    const solid = this.floor();
    let best: { x: number; z: number; q: number; s: number } | null = null;
    for (const q of [0, 1]) {
      const fw = q ? d : w;
      const fd = q ? w : d;
      for (let x = fw / 2 + 0.12; x <= this.W - fw / 2 - 0.12; x += 0.12)
        for (let z = fd / 2 + 0.12; z <= this.D - fd / 2 - 0.12; z += 0.12) {
          const rect: Rect = { x0: x - fw / 2, x1: x + fw / 2, z0: z - fd / 2, z1: z + fd / 2 };
          if (rugs.some((o) => hits(grow(rect, 0.06), o.rect))) continue;
          const hidden = solid.reduce((a, o) => a + overlap(rect, o.g.rect), 0) / (fw * fd);
          if (hidden > 0.42) continue;
          const s = hidden + this.rnd() * 0.3;
          if (!best || s < best.s) best = { x, z, q, s };
        }
    }
    return best ? this.add({ k, x: r3(best.x), z: r3(best.z), r: best.q, c }) : null;
  }

  /* ---------- the walls ---------- */

  /** height that must stay free above a hanging piece's own bottom edge */
  private hangH(k: string) {
    return k === 'wallShelf' ? 0.62 : k === 'boxShelf' ? 0.92 : ITEMS[k].size[1];
  }

  private wallFree(wall: WallId, a: number, b: number, y0: number, y1: number, skip?: Geo): boolean {
    const len = wall === 'R' ? this.W : this.D;
    if (a < 0.08 || b > len - 0.05 || y1 > this.H - 0.12) return false;
    for (const o of this.def.openings) {
      if (o.wall !== wall) continue;
      const ow = (o.w ?? (o.kind === 'door' || o.kind === 'round' ? 1.0 : 1.3)) / 2 + 0.1;
      const oh = o.h ?? (o.kind === 'door' ? 2.1 : o.kind === 'round' ? 1.0 : 1.4);
      const oy = o.kind === 'door' ? 0 : (o.y ?? 1.25);
      if (a < o.at + ow && b > o.at - ow && y0 < oy + oh + 0.1 && y1 > oy - 0.14) return false;
    }
    for (const g of this.hung(wall)) {
      if (g === skip) continue;
      const [ga, gb] = wall === 'R' ? [g.rect.x0, g.rect.x1] : [g.rect.z0, g.rect.z1];
      if (a < gb + 0.06 && b > ga - 0.06 && y0 < g.y + this.hangH(g.k) + 0.06 && y1 > g.y - 0.06) return false;
    }
    return true;
  }

  /** the highest thing standing against a stretch of wall */
  private topUnder(wall: WallId, a: number, b: number): number {
    let t = 0;
    for (const { g } of this.floor()) {
      const [ga, gb, out] = wall === 'R' ? [g.rect.x0, g.rect.x1, g.rect.z0] : [g.rect.z0, g.rect.z1, g.rect.x0];
      if (out > 0.45 || a > gb - 0.02 || b < ga + 0.02) continue;
      t = Math.max(t, g.k === 'vanity' ? 1.9 : g.h);
    }
    return t;
  }

  hang(k: string, c: number): Geo | null {
    const [w] = ITEMS[k].size;
    const h = this.hangH(k);
    const shelf = !!ITEMS[k].surfaces;
    let best: { wall: WallId; u: number; y: number; s: number } | null = null;
    for (const wall of ['R', 'L'] as WallId[]) {
      const len = wall === 'R' ? this.W : this.D;
      for (let u = w / 2 + 0.1; u <= len - w / 2 - 0.07; u += 0.1) {
        const top = this.topUnder(wall, u - w / 2, u + w / 2);
        const from = Math.max(HIGH.has(k) ? 2.0 : shelf ? 1.35 : 1.15, top + (shelf ? 0.42 : 0.12));
        for (let y = from; y + h <= this.H - 0.13; y += 0.14) {
          if (!this.wallFree(wall, u - w / 2, u + w / 2, y, y + h)) continue;
          const s = (y - 1.2) * (shelf ? 0.55 : 0.4) + this.rnd() * 1.1;
          if (!best || s < best.s) best = { wall, u, y, s };
          break;
        }
      }
    }
    return best ? this.add({ k, wall: best.wall, at: r3(best.u), y: r3(best.y), c }) : null;
  }

  /* ---------- on tables and shelves ---------- */

  /** local footprint of a child on its parent */
  private local(p: PlacementDef): Rect {
    const [w, , d] = ITEMS[p.k].size;
    const odd = Math.abs(Math.round(p.r ?? 0)) % 2 === 1;
    const hw = ((odd ? d : w) * (p.s ?? 1)) / 2;
    const hd = ((odd ? w : d) * (p.s ?? 1)) / 2;
    return { x0: (p.x ?? 0) - hw, x1: (p.x ?? 0) + hw, z0: (p.z ?? 0) - hd, z1: (p.z ?? 0) + hd };
  }

  private levelsOf(P: Geo) {
    return ITEMS[P.k].surfaces ?? [];
  }

  /** free height above one level of a piece of furniture */
  private clearance(P: Geo, lvl: number): number {
    const surf = this.levelsOf(P);
    const y = P.y + surf[lvl] * P.s;
    let c = this.H - 0.08 - y;
    if (lvl + 1 < surf.length) c = Math.min(c, (surf[lvl + 1] - surf[lvl]) * P.s - 0.06);
    if (P.k === 'marketStall') c = Math.min(c, 0.72);
    return c;
  }

  /** would it poke into something hanging behind it? */
  private pokes(rect: Rect, y0: number, h: number, self: Geo): boolean {
    for (const wall of ['R', 'L'] as WallId[]) {
      const out = wall === 'R' ? rect.z0 : rect.x0;
      if (out > 0.45) continue;
      for (const g of this.hung(wall)) {
        if (g === self) continue;
        const thin = ITEMS[g.k].size[2] < 0.1;
        if (out > (thin ? 0.4 : wall === 'R' ? g.rect.z1 : g.rect.x1)) continue;
        const [a, b, ga, gb] = wall === 'R' ? [rect.x0, rect.x1, g.rect.x0, g.rect.x1] : [rect.z0, rect.z1, g.rect.z0, g.rect.z1];
        if (a > gb - 0.01 || b < ga + 0.01) continue;
        const dy = Math.min(y0 + h, g.y + g.h) - Math.max(y0, g.y);
        if (dy > (thin ? 0.22 : 0.0)) return true;
      }
    }
    return false;
  }

  /** puts one more thing on a level; false when nothing suitable fits */
  private stand(P: Geo, lvl: number, list: string[]): boolean {
    const a = area(P.k, lvl);
    if (!a) return false;
    const surf = this.levelsOf(P);
    const room = this.clearance(P, lvl);
    const y = P.y + surf[lvl] * P.s;
    const top = surf.length - 1;
    const kids = (this.kidsOf.get(P.id) ?? []).filter((k) => Math.min(top, k.p.lvl ?? top) === lvl).map((k) => this.local(k.p));
    for (const c of this.def.cat) if (c.on === P.id && (c.lvl ?? top) === lvl) kids.push({ x0: c.x - 0.24, x1: c.x + 0.24, z0: c.z - 0.2, z1: c.z + 0.2 });
    if (a.block) kids.push({ x0: a.block[0], x1: a.block[1], z0: -1, z1: 1 });
    const x0 = (a.x ?? 0) - a.w / 2;
    const x1 = (a.x ?? 0) + a.w / 2;
    const cz = a.z ?? 0;
    let tries = 0;
    for (const k of list) {
      const [w, h, d] = ITEMS[k].size;
      if (h > room || w > a.w || d > a.d + 0.03) continue;
      if (tries++ > 24) return false;
      const slack = Math.max(0, a.d - d);
      const zs = slack < 0.14 ? [cz] : h > 0.3 ? [cz - slack / 2, cz + slack / 2] : [cz + slack / 2, cz - slack / 2, cz];
      let best: { x: number; z: number; s: number } | null = null;
      for (const z of zs) {
        for (let x = x0 + w / 2; x <= x1 - w / 2 + 0.0001; x += 0.03) {
          if (a.round && Math.hypot(Math.abs(x) + w * 0.36, Math.abs(z) + d * 0.36) > 0.4) continue;
          const me: Rect = { x0: x - w / 2 - 0.022, x1: x + w / 2 + 0.022, z0: z - d / 2 - 0.022, z1: z + d / 2 + 0.022 };
          if (kids.some((o) => hits(me, o))) continue;
          // tight against a neighbour or the end, so the space is used well
          let gap = Math.min(x - w / 2 - x0, x1 - x - w / 2);
          for (const o of kids) if (o.z1 > me.z0 && o.z0 < me.z1) gap = Math.min(gap, Math.max(o.x0 - me.x1, me.x0 - o.x1));
          if (!best || gap < best.s - 0.004) best = { x, z, s: gap };
        }
        if (best) break;
      }
      if (!best) continue;
      const c = this.freshColor(k);
      if (c < 0) continue;
      const p: PlacementDef = { k, on: P.id, x: r3(best.x), z: r3(best.z), c };
      if (surf.length > 1) p.lvl = lvl;
      const g = this.work({ ...p, id: '?' });
      if (this.pokes(g.rect, y, h, P)) continue;
      this.add(p);
      return true;
    }
    return false;
  }

  /** fills tables and shelves one thing at a time, all around the room, until `want` is reached */
  dress(want: number) {
    const spots: { P: Geo; lvl: number }[] = [];
    for (const g of this.geo.values()) {
      const surf = ITEMS[g.k].surfaces;
      if (!surf) continue;
      surf.forEach((_, lvl) => {
        if (area(g.k, lvl)) spots.push({ P: g, lvl });
      });
    }
    for (let i = spots.length - 1; i > 0; i--) {
      const j = Math.floor(this.rnd() * (i + 1));
      [spots[i], spots[j]] = [spots[j], spots[i]];
    }
    const softMax = new Map<string, number>();
    let open = spots;
    let guard = 0;
    const most = WORLD_RANGES[this.world][1] - 1;
    // no shelf stays empty: the first time round everyone gets something, whatever the count
    while ((this.count < want || (guard === 0 && this.count < most)) && open.length && guard++ < 14) {
      const next: typeof spots = [];
      for (const s of open) {
        if (this.count >= most || (this.count >= want && (guard > 1 || BEDLIKE.has(s.P.k) || this.taken(s.P, s.lvl)))) continue;
        const { P, lvl } = s;
        if (BEDLIKE.has(P.k)) {
          // a bed or sofa gets one or two more soft friends, no clutter
          const n = softMax.get(P.id) ?? 0;
          if (n >= (P.k === 'bigBed' ? 2 : 1)) continue;
          softMax.set(P.id, n + 1);
          const soft = goodsFor(this.stock, P.k);
          if (this.stand(P, lvl, this.ranked(soft).filter((k) => !P.k.endsWith('ofa') || k.endsWith('ushion')))) next.push(s);
          continue;
        }
        if (this.stand(P, lvl, this.ranked(goodsFor(this.stock, P.k, P.id)))) next.push(s);
      }
      open = next;
    }
  }

  private taken(P: Geo, lvl: number) {
    const top = this.levelsOf(P).length - 1;
    return (this.kidsOf.get(P.id) ?? []).some((k) => Math.min(top, k.p.lvl ?? top) === lvl);
  }

  /** spreads the added things evenly between their neighbours */
  spread(isNew: (g: Geo) => boolean) {
    for (const [pid, kids] of this.kidsOf) {
      const P = this.geo.get(pid)!;
      if (BEDLIKE.has(P.k)) continue;
      const surf = this.levelsOf(P);
      const top = surf.length - 1;
      surf.forEach((_, lvl) => {
        const a = area(P.k, lvl);
        if (!a || a.round || a.block) return;
        const row = kids.filter((k) => Math.min(top, k.p.lvl ?? top) === lvl);
        const x0 = (a.x ?? 0) - a.w / 2;
        const x1 = (a.x ?? 0) + a.w / 2;
        for (let it = 0; it < 12; it++)
          for (const k of row) {
            if (!isNew(k) || this.kidsOf.has(k.id)) continue;
            const me = this.local(k.p);
            const w = me.x1 - me.x0;
            let lo = x0;
            let hi = x1;
            for (const o of row) {
              if (o === k) continue;
              const r = this.local(o.p);
              if (r.z1 <= me.z0 + 0.001 || r.z0 >= me.z1 - 0.001) continue;
              if ((o.p.x ?? 0) < (k.p.x ?? 0)) lo = Math.max(lo, r.x1);
              else hi = Math.min(hi, r.x1 === r.x0 ? hi : r.x0);
            }
            if (hi - lo >= w) k.p.x = r3((lo + hi) / 2);
          }
      });
    }
    for (const g of [...this.geo.values()]) if (g.p.on) this.geo.set(g.id, this.work(g.p));
    for (const [pid, kids] of this.kidsOf) this.kidsOf.set(pid, kids.map((k) => this.geo.get(k.id)!));
  }

  /* ---------- only what belongs here ---------- */

  /** is this placement on the room's list? */
  private belongs(p: PlacementDef): boolean {
    if (p.fixed) return true;
    if (p.wall) return WALL_FITTINGS.has(p.k) || p.k in this.stock.wall;
    if (p.on) {
      const P = this.geo.get(p.on)!;
      return p.k in goodsFor(this.stock, P.k, P.id) || (ALWAYS_ON[P.k]?.includes(p.k) ?? false);
    }
    return FURNITURE.has(p.k) || p.k in this.stock.floor || p.k in this.stock.play || p.k in this.stock.store;
  }

  /** takes out what does not suit the room; small things make way for others of the same size */
  sortOut() {
    this.kinds.clear();
    this.keys.clear();
    for (const p of this.items) this.bump(p, 1);
    for (const p of [...this.items]) {
      if (!this.geo.has(p.id!) || this.belongs(p)) continue;
      if ((p.on || p.wall) && this.swap(p)) continue;
      for (const kid of [...(this.kidsOf.get(p.id!) ?? [])]) this.drop(kid.p);
      this.drop(p);
    }
  }

  /* ---------- no two the same ---------- */

  /** gives repeated things another colour, or swaps them for something else of the same size */
  diversify() {
    this.kinds.clear();
    this.keys.clear();
    const catOn = new Set(this.def.cat.map((c) => c.on));
    const all = [...this.items];
    // first count the pieces that cannot change, so the others make way for them
    const stuck = (p: PlacementDef) => this.kidsOf.has(p.id!) || catOn.has(p.id) || BEDLIKE.has(p.k) || WALL_BACKED.has(p.k);
    for (const p of [...all.filter(stuck), ...all.filter((x) => !stuck(x))]) {
      const set = SETS[p.k];
      const cap = set ?? 1;
      const kindCap = set ? 99 : SINGLE.has(p.k) ? 1 : Math.max(this.kindCap(p.k), 1);
      const have = this.kinds.get(p.k) ?? 0;
      if (have < kindCap && (this.keys.get(this.key(p)) ?? 0) < cap) {
        this.bump(p, 1);
        continue;
      }
      if (have < kindCap || stuck(p)) {
        const n = colorsOf(p.k);
        let c = -1;
        let few = cap;
        for (let i = 0; i < n; i++) {
          const used = this.keys.get(`${p.k}|${i}`) ?? 0;
          if (used < few) {
            few = used;
            c = i;
          }
        }
        if (c >= 0) {
          this.bump(p, 1);
          this.alter(p, { c });
          continue;
        }
      }
      this.bump(p, 1);
      // no other thing fits here: leave the spot to the neighbours (the dressing tops the room up again)
      if (!stuck(p) && !((p.on || p.wall) && this.swap(p))) this.drop(p);
    }
  }

  private drop(p: PlacementDef) {
    this.bump(p, -1);
    this.items = this.items.filter((o) => o !== p);
    this.count--;
    const g = this.geo.get(p.id!)!;
    this.geo.delete(p.id!);
    if (p.on) this.kidsOf.set(p.on, this.kidsOf.get(p.on)!.filter((k) => k !== g));
    this.solids = this.walls = null;
  }

  private swap(p: PlacementDef): boolean {
    const g = this.geo.get(p.id!)!;
    const [w, , d] = ITEMS[p.k].size;
    if (isFlat(p.k)) return false;
    if (p.on) {
      const P = this.geo.get(p.on)!;
      const surf = this.levelsOf(P);
      const lvl = Math.min(surf.length - 1, p.lvl ?? surf.length - 1);
      const room = this.clearance(P, lvl);
      const soft = BEDLIKE.has(P.k);
      const list = this.ranked(goodsFor(this.stock, P.k, P.id));
      const ar = area(P.k, lvl);
      const others = (this.kidsOf.get(P.id) ?? []).filter((o) => o.p !== p && Math.min(surf.length - 1, o.p.lvl ?? surf.length - 1) === lvl).map((o) => this.local(o.p));
      const px = p.x ?? 0;
      const pz = p.z ?? 0;
      for (const k of list) {
        const [a, h, b] = ITEMS[k].size;
        if (k === p.k || h > room) continue;
        const c = this.freshColor(k);
        if (c < 0) continue;
        if (a <= w + 0.015 && b <= d + 0.015) {
          this.alter(p, { k, c });
          return true;
        }
        // something bigger, when the neighbours leave the space
        if (!ar || soft || ar.block || b > ar.d + 0.02) continue;
        const cz = ar.z ?? 0;
        const z = Math.max(cz - (ar.d - b) / 2, Math.min(cz + (ar.d - b) / 2, pz));
        for (const dx of [0, 0.05, -0.05, 0.1, -0.1, 0.15, -0.15]) {
          const x = px + dx;
          const me: Rect = { x0: x - a / 2 - 0.015, x1: x + a / 2 + 0.015, z0: z - b / 2 - 0.015, z1: z + b / 2 + 0.015 };
          if (ar.round && Math.hypot(Math.abs(x) + a * 0.36, Math.abs(z) + b * 0.36) > 0.4) continue;
          if (me.x0 < (ar.x ?? 0) - ar.w / 2 - 0.02 || me.x1 > (ar.x ?? 0) + ar.w / 2 + 0.02 || others.some((o) => hits(me, o))) continue;
          this.alter(p, { k, c, x: r3(x), z: r3(z) });
          return true;
        }
      }
      return false;
    }
    if (p.wall) {
      const at = p.at ?? 0;
      for (const k of this.ranked(this.stock.wall)) {
        const [a, h] = ITEMS[k].size;
        if (HIGH.has(k) || !this.wallFree(p.wall, at - a / 2, at + a / 2, g.y, g.y + h, g)) continue;
        const c = this.freshColor(k);
        if (c < 0) continue;
        this.alter(p, { k, c });
        return true;
      }
    }
    return false;
  }

  /* ---------- the whole house move ---------- */

  private addStorage(): boolean {
    for (const k of this.ranked(this.stock.store)) {
      const c = this.freshColor(k);
      if (c >= 0 && this.againstWall(k, c)) return true;
    }
    return false;
  }
  private addFloor(most = 9): boolean {
    for (const k of this.ranked({ ...this.stock.play, ...this.stock.floor }).slice(0, most)) {
      const c = this.freshColor(k);
      if (c >= 0 && this.settle(k, c)) return true;
    }
    return false;
  }
  /** a little table for whoever sits there */
  private addSideTable(): boolean {
    if ((this.kinds.get('sideTable') ?? 0) >= this.kindCap('sideTable')) return false;
    const c = this.freshColor('sideTable');
    return c >= 0 && !!this.beside('sideTable', c);
  }
  private addShelf(): boolean {
    const box = (this.kinds.get('boxShelf') ?? 0) < colorsOf('boxShelf') && this.rnd() < 0.4;
    for (const k of box ? ['boxShelf', 'wallShelf'] : ['wallShelf', 'boxShelf']) {
      const n = colorsOf(k);
      const cap = SETS[k];
      let c = -1;
      for (let i = 0; i < n && c < 0; i++) if ((this.keys.get(`${k}|${(this.tone + i) % n}`) ?? 0) < cap) c = (this.tone + i) % n;
      if (c >= 0 && this.hang(k, c)) return true;
    }
    return false;
  }
  private addDecor(): boolean {
    for (const k of this.ranked(this.stock.wall).slice(0, 14)) {
      const c = this.freshColor(k);
      if (c >= 0 && this.hang(k, c)) return true;
    }
    return false;
  }
  private addRug(): boolean {
    // hearts, stars and clouds underfoot belong in a playful room
    const playful = /Nursery|Kids|Candy|Cupcake|Princess|Bridal|Cloud|Dream|Toy|Chocolate|Paris|Rainbow|Cat|Fairy|Attic/.test(this.def.name);
    for (const k of this.ranked({ rugRound: 2, rugRect: 2, rugRunner: 2, ...(playful ? { rugStar: 1, rugCloud: 1.2, rugHeart: 1.2 } : {}) })) {
      const c = this.freshColor(k);
      if (c >= 0 && this.rug(k, c)) return true;
    }
    return false;
  }

  run(target: number) {
    const base = new Set(this.items.map((p) => p.id!));
    this.sortOut();
    this.diversify();
    const [st, il, fl, sh, de] = QUOTA[this.world];
    const steps: [() => boolean, number][] = [
      [() => this.addStorage(), st],
      [() => this.addIsle(), il],
      [() => this.addSideTable(), this.world >= 2 ? 2 : 1],
      [() => this.addShelf(), sh],
      [() => this.addFloor(), fl],
      [() => this.addDecor(), de],
      [() => this.addRug(), this.world >= 2 ? 1 : 0],
    ];
    for (const [f, n] of steps) for (let i = 0; i < n && this.count < target; i++) if (!f()) break;
    this.dress(target);
    // still short: whatever fits, then the shelves once more
    for (let round = 0; round < 40 && this.count < target; round++) {
      const before = this.count;
      if (round % 2 === 0) this.addStorage();
      if (this.count < target) this.addShelf();
      if (this.count < target) this.addFloor(24);
      if (this.count < target) this.addDecor();
      if (this.count < target) this.dress(target);
      if (this.count === before) break;
    }
    this.spread((g) => !base.has(g.id));
  }
}

/** a second set of chairs gets another colour: at most four alike (three of anything else) */
function repaint(items: PlacementDef[]) {
  const seen = new Map<string, number[]>();
  for (const p of items) {
    if (typeof p.c === 'string') continue;
    const n = colorsOf(p.k);
    let list = seen.get(p.k);
    if (!list) seen.set(p.k, (list = Array.from({ length: n }, () => 0)));
    const max = /chair/i.test(p.k) ? 4 : 3;
    let c = (p.c ?? 0) % n;
    if (list[c] >= max) {
      const other = list.map((v, i) => ({ v, i })).sort((a, b) => (a.v % max === 0 ? 1 : 0) - (b.v % max === 0 ? 1 : 0) || a.v - b.v).find((x) => x.v < max);
      if (other) {
        c = other.i;
        p.c = c;
      }
    }
    list[c]++;
  }
}

const cache = new WeakMap<RoomDef, RoomDef>();

/**
 * The fully furnished version of a room (cached per base room). Several tries
 * are possible; which one is the best was worked out beforehand (tries.ts), so
 * that a phone only has to do one of them. `search` looks for the best again.
 */
export function furnishRoom(base: RoomDef, world: number, why?: string[], search = false): RoomDef & { took?: number } {
  const done = cache.get(base);
  if (done && !why && !search) return done;
  const n0 = base.items.filter((p) => !p.fixed).length;
  const target = furnishTarget(n0, world);
  const attempt = (k: number) => {
    const f = new Furnisher(base, world, mulberry32(hashString(`furnish-${base.name}-${k}`)));
    f.run(target);
    f.items = f.items.map((p) => ({ ...p }));
    repaint(f.items);
    // a cat cannot nap in a basket that is no longer there
    const ids = new Set(f.items.map((p) => p.id));
    const def: RoomDef & { took?: number } = { ...base, items: f.items, cat: base.cat.filter((c) => !c.on || ids.has(c.on)) };
    return { f, def };
  };
  if (!why && !search) {
    const { def } = attempt(TRIES[base.name] ?? 0);
    cache.set(base, def);
    return def;
  }
  let best: (RoomDef & { took?: number }) | null = null;
  for (let k = 0; k < 8; k++) {
    const { f, def } = attempt(k);
    def.took = k;
    const errs = validateRoom(def, world).filter((x) => x.severity === 'error');
    if (errs.length) {
      why?.push(`try ${k}: ${f.count}/${target} ${errs.map((e) => e.msg).join('; ')}`);
      continue;
    }
    if (!best || f.count > best.items.length) best = def;
    if (f.count >= Math.min(target, n0 * 2 + 1)) break;
    why?.push(`try ${k}: only ${f.count} of ${target}`);
  }
  if (!best) throw new Error(`Could not furnish ${base.name}`);
  return best;
}
