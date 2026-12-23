/**
 * Lays out a place from its description (list.ts): first the things that make
 * the place, on the spot the description asks for, then the smaller things
 * around them. Tall things keep to the back so they never hide the rest, paths
 * stay open, only what floats goes on the water.
 */
import { ITEMS } from '../items';
import type { CatSpotDef, PlacementDef, RoomDef } from '../roomDef';
import { hashString, mulberry32 } from '../../../core/util';
import { TRIES } from '../levels/tries';
import { Ground, hides, type Place, type Rect } from './site';

/** things in a place, per world */
export const PLACE_RANGES: [number, number][] = [
  [24, 42],
  [34, 62],
  [44, 82],
  [52, 106],
  [70, 142],
];
/** what the first and the last place of a world aim for */
const GOAL: [number, number][] = [
  [28, 36],
  [38, 48],
  [52, 64],
  [66, 80],
  [84, 100],
];

/** round tops: nothing on the corners */
const ROUND = new Set(['roundTable', 'sideTable', 'toadstoolTable', 'cookieTable', 'stump', 'giantClam', 'fountain']);
/** nice to nap on */
const NAPS = new Set(['hayBale', 'stump', 'coolBox', 'trunk', 'lowTable', 'sardineBed', 'crate']);
/** seats are pulled up to these, or keep a little distance */
const WARM = new Set(['campfire', 'fireplace']);
/** clothes the ground: other things may stand on it */
const isFlat = (k: string) => ITEMS[k].mount === 'flat';
const colors = (k: string) => ITEMS[k].colors?.length ?? 1;

interface Put {
  k: string;
  c?: number;
  x: number;
  z: number;
  r: number;
  on: string[];
  seat?: { k: string; n: number };
  float: boolean;
}

export function readPuts(text: string): Put[] {
  return text
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const on = /\((.*?)\)/.exec(s)?.[1].split(/\s+/).filter(Boolean) ?? [];
      const seat = /&([a-zA-Z]+)(\d)/.exec(s);
      const [head, x, z, r] = s.replace(/\(.*?\)/, '').replace(/&\S+/, '').trim().split(/\s+/);
      const [k, c] = head.replace('~', '').split(':');
      return { k, c: c === undefined ? undefined : Number(c), x: Number(x), z: Number(z), r: Number(r ?? 0), on, seat: seat ? { k: seat[1], n: Number(seat[2]) } : undefined, float: head.startsWith('~') };
    });
}
export const readList = (text: string) =>
  text
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => {
      const [k, n] = t.split('*');
      return { k, n: Number(n ?? 1) };
    });

/** every kind a place mentions */
export function placeKinds(p: Place): string[] {
  const out = new Set<string>();
  for (const q of readPuts(p.put)) {
    out.add(q.k);
    q.on.forEach((k) => out.add(k));
    if (q.seat) out.add(q.seat.k);
  }
  for (const q of [...readList(p.loose), ...readList(p.goods)]) out.add(q.k);
  return [...out];
}

const overlaps = (a: Rect, b: Rect, gap = 0) => a.x0 < b.x1 + gap && a.x1 > b.x0 - gap && a.z0 < b.z1 + gap && a.z1 > b.z0 - gap;
const r3 = (v: number) => Math.round(v * 1000) / 1000;

interface Stand {
  p: PlacementDef;
  rect: Rect;
  h: number;
}

/** Things on a stem, on legs or open like a gate: you look past them. */
const AIRY = new Set(
  'tree appleTree coconutPalm palm heartTree cottonTree lollipopTree hauntedTree acacia lampPost beachUmbrella wagasa hammockChair swingSet loveSwing gardenArch weddingArch heartArch torii trellis koiFlag pirateFlag spaceFlag signPost weatherVane tikiTorch paperLantern flowerLamp starLamp2 cloudLamp tripodLamp floorLamp candelabra birdCage hotAirBalloon balloons heartBalloons balloonCart bicycle easel telescope fishingRod gardenTools bamboo reeds tallGrass harp rainbowArch ironFence pineTree gardenChair campChair seesaw trampoline spaceDome'.split(' '),
);
/** the part of a thing you cannot see through */
export function solidPart(k: string, r: Rect): Rect {
  if (!AIRY.has(k)) return r;
  const w = (r.x1 - r.x0) * 0.36;
  const d = (r.z1 - r.z0) * 0.36;
  return { x0: r.x0 + w, x1: r.x1 - w, z0: r.z0 + d, z1: r.z1 - d };
}
/** is all of this thing behind the others, for somebody who looks from the front? */
export function outOfSight(rect: Rect, h: number, others: { k: string; rect: Rect; h: number }[]): boolean {
  for (const u of [0.12, 0.5, 0.88])
    for (const v of [0.12, 0.5, 0.88]) {
      const x = rect.x0 + (rect.x1 - rect.x0) * u;
      const z = rect.z0 + (rect.z1 - rect.z0) * v;
      if (!others.some((o) => hides(solidPart(o.k, o.rect), o.h * 0.85, x, h * 0.8, z))) return false;
    }
  return true;
}

class Layout {
  items: PlacementDef[] = [];
  stands: Stand[] = [];
  private flats: Rect[] = [];
  private used = new Map<string, number[]>();
  private n = 0;

  constructor(
    private g: Ground,
    private rnd: () => number,
  ) {}

  /** the colour seen least so far */
  color(k: string): number {
    const list = this.used.get(k) ?? Array.from({ length: colors(k) }, () => 0);
    const least = Math.min(...list);
    const open = list.map((v, i) => (v === least ? i : -1)).filter((i) => i >= 0);
    return open.length === list.length && least === 0 ? Math.floor(this.rnd() * list.length) : open[Math.floor(this.rnd() * open.length)];
  }
  count(k: string) {
    return (this.used.get(k) ?? []).reduce((a, b) => a + b, 0);
  }
  /** three of exactly the same is the limit */
  full(k: string) {
    return this.count(k) >= colors(k) * 2;
  }
  private note(k: string, c: number) {
    let list = this.used.get(k);
    if (!list) this.used.set(k, (list = Array.from({ length: colors(k) }, () => 0)));
    list[c % list.length]++;
  }

  rect(k: string, x: number, z: number, r: number): Rect {
    const [w, , d] = ITEMS[k].size;
    const odd = r % 2 === 1;
    const hw = (odd ? d : w) / 2;
    const hd = (odd ? w : d) / 2;
    return { x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd };
  }

  free(k: string, x: number, z: number, r: number, float: boolean, gap = 0.05): boolean {
    const b = this.rect(k, x, z, r);
    if (!this.g.fits(b, float)) return false;
    if (isFlat(k)) return !this.flats.some((f) => overlaps(b, f, 0.04)) && !this.stands.some((s) => overlaps(b, s.rect));
    return !this.stands.some((s) => overlaps(b, s.rect, gap)) && !this.flats.some((f) => overlaps(b, f, 0.02));
  }

  add(k: string, x: number, z: number, r: number, c: number, float = false): PlacementDef {
    const p: PlacementDef = { id: `${k}${++this.n}`, k, c, x: r3(x), z: r3(z), r };
    if (float) p.y = -0.03;
    this.items.push(p);
    const b = this.rect(k, x, z, r);
    if (isFlat(k)) this.flats.push(b);
    else this.stands.push({ p, rect: b, h: ITEMS[k].size[1] });
    this.note(k, c);
    return p;
  }

  /** would it stand unseen here, or take something else out of sight? */
  hidden(k: string, x: number, z: number, r: number): boolean {
    if (isFlat(k)) return false;
    const h = ITEMS[k].size[1];
    const me = { k, rect: this.rect(k, x, z, r), h };
    const all = this.stands.map((s) => ({ k: s.p.k, rect: s.rect, h: s.h }));
    if (outOfSight(me.rect, h, all)) return true;
    const mine = solidPart(k, me.rect);
    for (const s of all) {
      // only what stands right behind it can disappear
      if (s.h > h || !hides(mine, h * 0.85, (s.rect.x0 + s.rect.x1) / 2, s.h * 0.8, (s.rect.z0 + s.rect.z1) / 2)) continue;
      if (outOfSight(s.rect, s.h, [...all.filter((o) => o !== s), me])) return true;
    }
    return false;
  }

  /** the free spot nearest to where it should stand; rather one where you can see it */
  near(k: string, x: number, z: number, r: number, float: boolean, reach = 1.6): { x: number; z: number; r: number } | null {
    let dark: { x: number; z: number; r: number } | null = null;
    for (let d = 0; d <= reach; d += 0.08) {
      const m = d === 0 ? 1 : Math.max(8, Math.round((d * 6.3) / 0.14));
      const off = this.rnd() * 6.3;
      for (let i = 0; i < m; i++) {
        const a = off + (i / m) * Math.PI * 2;
        const px = x + Math.cos(a) * d;
        const pz = z + Math.sin(a) * d;
        if (!this.free(k, px, pz, r, float)) continue;
        if (!this.hidden(k, px, pz, r)) return { x: px, z: pz, r };
        dark ??= { x: px, z: pz, r };
      }
      if (dark && d > 1) break;
    }
    return dark;
  }

  /** goods on a table, a blanket, a shelf */
  private tops = new Map<string, Rect[]>();
  onTop(p: PlacementDef, k: string, level?: number): boolean {
    const d = ITEMS[p.k];
    const levels = d.surfaces ?? (d.mount === 'flat' ? [d.size[1]] : []);
    if (!levels.length) return false;
    const s = ITEMS[k].size;
    const m = ROUND.has(p.k) ? 0.76 : 1;
    const w = d.size[0] * m - 0.06;
    const depth = d.size[2] * m - 0.02;
    const order = level !== undefined ? [level] : levels.map((_, i) => i).sort((a, b) => this.load(p, a) - this.load(p, b));
    for (const l of order) {
      const next = levels[l + 1];
      if (next !== undefined && s[1] > next - levels[l] - 0.05) continue;
      if (s[0] > w || s[2] > depth + 0.06) continue;
      const taken = this.tops.get(`${p.id}@${l}`) ?? [];
      // the emptiest spot of a fine grid
      let best: { x: number; z: number; s: number; b: Rect } | null = null;
      const nx = Math.max(1, Math.ceil((w - s[0]) / 0.07));
      const nz = Math.max(1, Math.ceil(Math.max(0, depth - s[2]) / 0.07));
      for (let i = 0; i <= nx; i++)
        for (let j = 0; j <= nz; j++) {
          const x = -(w - s[0]) / 2 + ((w - s[0]) * i) / nx;
          const z = depth <= s[2] ? 0 : -(depth - s[2]) / 2 + ((depth - s[2]) * j) / nz;
          const b = { x0: x - s[0] / 2, x1: x + s[0] / 2, z0: z - s[2] / 2, z1: z + s[2] / 2 };
          if (taken.some((t) => overlaps(b, t, 0.03))) continue;
          // spread out, tall things at the back
          // (the first one leaves room for the next, unless the top is small)
          const roomy = w > s[0] * 2 + 0.05 || depth > s[2] * 2 + 0.05;
          const dist = taken.length ? Math.min(...taken.map((t) => Math.hypot(x - (t.x0 + t.x1) / 2, z - (t.z0 + t.z1) / 2))) : roomy ? Math.hypot(x, z) : 1 - Math.hypot(x, z);
          const score = dist - (s[1] > 0.32 ? z * 0.5 : 0) + this.rnd() * 0.05;
          if (!best || score > best.s) best = { x, z, s: score, b };
        }
      if (!best) continue;
      const c = this.color(k);
      this.items.push({ id: `${k}${++this.n}`, k, c, on: p.id, lvl: l, x: r3(best.x), z: r3(best.z) });
      this.note(k, c);
      taken.push(best.b);
      this.tops.set(`${p.id}@${l}`, taken);
      return true;
    }
    return false;
  }
  /** how full a level is */
  load(p: PlacementDef, l: number): number {
    const d = ITEMS[p.k];
    const area = d.size[0] * d.size[2] * (ROUND.has(p.k) ? 0.6 : 1);
    return (this.tops.get(`${p.id}@${l}`) ?? []).reduce((a, r) => a + (r.x1 - r.x0) * (r.z1 - r.z0), 0) / area;
  }
  tables(): PlacementDef[] {
    return this.items.filter((p) => !p.on && (ITEMS[p.k].surfaces?.length || p.k === 'picnicBlanket' || p.k === 'beachTowel'));
  }

  seats(p: PlacementDef, k: string, n: number) {
    const t = this.rect(p.k, p.x!, p.z!, p.r!);
    const [w, , d] = ITEMS[k].size;
    const gap = WARM.has(p.k) ? 0.2 : 0.03;
    const deep = d / 2 + gap;
    // back left, back right, front left, front right: the ones behind face the viewer
    const spots: [number, number, number][] = [
      [t.x0 - deep, p.z!, 1],
      [p.x!, t.z0 - deep, 0],
      [p.x!, t.z1 + deep, 2],
      [t.x1 + deep, p.z!, 3],
    ];
    const pick = n === 2 ? [spots[0], spots[3]] : n === 3 ? [spots[0], spots[1], spots[3]] : spots;
    let left = n;
    for (const [x, z, r] of [...pick, ...spots]) {
      if (!left) break;
      for (const slip of [0, 0.12, -0.12, 0.24, -0.24]) {
        const sx = x + (r % 2 === 0 ? slip : 0);
        const sz = z + (r % 2 === 1 ? slip : 0);
        if (!this.free(k, sx, sz, r, false, 0.01) || this.hidden(k, sx, sz, r)) continue;
        this.add(k, sx, sz, r, this.color(k));
        left--;
        break;
      }
    }
    void w;
  }

  /** a good spot for something that may stand anywhere */
  anywhere(k: string, tight = false): { x: number; z: number; r: number } | null {
    const g = this.g;
    const [w, h, d] = ITEMS[k].size;
    let best: { x: number; z: number; r: number; s: number } | null = null;
    const flat = isFlat(k);
    // look longer when it gets crowded
    for (let i = 0; i < 240 && (i < 80 || !best); i++) {
      const x = this.rnd() * g.W;
      const z = this.rnd() * g.D;
      const r = this.rnd() < 0.5 ? 0 : 1;
      if (!this.free(k, x, z, r, false, tight ? 0.025 : 0.06) || (!tight && g.onPath(x, z)) || g.onRoad(this.rect(k, x, z, r))) continue;
      const front = (x / g.W + z / g.D) / 2;
      let s = this.rnd() * 0.25;
      // tall things to the back, small ones to the front
      if (h > 0.9) s -= front * h * 0.9;
      else if (h < 0.55) s += front * 0.35;
      let near = 9;
      for (const o of this.stands) {
        const dx = o.p.x! - x;
        const dz = o.p.z! - z;
        const dist = Math.hypot(dx, dz);
        near = Math.min(near, dist - (w + d) / 4);
        if (o.p.k === k) s -= Math.max(0, 1.3 - dist) * 0.5;
        // who hides whom: along the line of sight the ground runs from back to front
        const side = Math.abs(dx - dz) / Math.SQRT2;
        const ahead = -(dx + dz) / Math.SQRT2;
        if (side < 0.5) {
          if (ahead > 0 && ahead < h * 1.15 && o.h < h) s -= 0.55;
          if (ahead < 0 && -ahead < o.h * 1.15 && h < o.h) s -= 0.55;
        }
      }
      // close to its neighbours, not lost in the middle of nowhere
      if (!flat) s -= Math.max(0, near - 0.5) * 0.18;
      if ((!best || s > best.s) && !this.hidden(k, x, z, r)) best = { x, z, r, s };
    }
    return best;
  }
}

function lay(place: Place, g: Ground, goal: number, seed: string, why?: string[]): { items: PlacementDef[]; cat: CatSpotDef[] } {
  const rnd = mulberry32(hashString(seed));
  const L = new Layout(g, rnd);
  // the big things first: they are the hardest to find a place for
  const area = (k: string) => ITEMS[k].size[0] * ITEMS[k].size[2];
  const puts = readPuts(place.put).sort((a, b) => Number(b.float) - Number(a.float) || (area(b.k) > 1.5 ? area(b.k) : 1) - (area(a.k) > 1.5 ? area(a.k) : 1));
  for (const q of puts) {
    const x = q.x * g.W;
    const z = q.z * g.D;
    const at = L.near(q.k, x, z, q.r, q.float) ?? L.near(q.k, x, z, (q.r + 1) % 2, q.float, 2.4);
    if (!at) {
      why?.push(`no room for ${q.k}`);
      continue;
    }
    const p = L.add(q.k, at.x, at.z, at.r, q.c ?? L.color(q.k), q.float);
    q.on.forEach((k, i) => {
      if (!L.onTop(p, k) && !i) why?.push(`${k} does not fit on ${q.k}`);
    });
    if (q.seat) L.seats(p, q.seat.k, q.seat.n);
  }
  const goods = readList(place.goods).map((x) => x.k);
  const loose = readList(place.loose);
  const total = () => L.items.length;

  /** one more thing on the emptiest surface */
  const dress = (fill: number): boolean => {
    const spots = L.tables().flatMap((p) => (ITEMS[p.k].surfaces ?? [0]).map((_, l) => ({ p, l, s: L.load(p, l) })));
    spots.sort((a, b) => a.s - b.s);
    for (const { p, l, s } of spots) {
      if (s > fill) break;
      const list = goods.filter((k) => !L.full(k)).map((k) => ({ k, s: L.count(k) + rnd() * 0.9 })).sort((a, b) => a.s - b.s);
      for (const { k } of list.slice(0, 14)) if (L.onTop(p, k, l)) return true;
    }
    return false;
  };
  const scatter = (tight = false): boolean => {
    const open = loose.filter((q) => L.count(q.k) < q.n + (place.put.includes(q.k) ? 1 : 0) && !L.full(q.k));
    const list = open.map((q) => ({ k: q.k, s: L.count(q.k) / q.n + rnd() * 0.45 + open.indexOf(q) * 0.012 })).sort((a, b) => a.s - b.s);
    for (const { k } of list) {
      const at = L.anywhere(k, tight);
      if (!at) continue;
      L.add(k, at.x, at.z, at.r, L.color(k));
      return true;
    }
    return false;
  };

  // about half of what is still missing on the ground, the rest on top of things
  while (total() < goal && dress(0.16));
  const ground = total() + Math.round((goal - total()) * 0.62);
  while (total() < ground && scatter());
  while (total() < goal && dress(0.4));
  while (total() < goal && scatter());
  while (total() < goal && dress(0.75));
  while (total() < goal && scatter(true));
  if (total() < goal) why?.push(`only ${total()} of ${goal}`);

  // where the cat likes to be
  const cat: CatSpotDef[] = [];
  for (const p of L.items) {
    if (cat.length >= 3) break;
    if (NAPS.has(p.k) && !L.items.some((o) => o.on === p.id)) cat.push({ x: 0, z: 0, on: p.id, pose: cat.length ? 'loaf' : 'sleep' });
  }
  for (let i = 0; i < 1600 && cat.length < 5; i++) {
    const x = rnd() * g.W;
    const z = rnd() * g.D;
    const m = i < 500 ? 0.28 : 0.17;
    const b = { x0: x - m, x1: x + m, z0: z - m, z1: z + m };
    if (!g.fits(b) || L.stands.some((s) => overlaps(b, s.rect)) || cat.some((c) => !c.on && Math.hypot(c.x - x, c.z - z) < 1)) continue;
    cat.push({ x: r3(x), z: r3(z), pose: cat.length % 2 ? 'sit' : 'loaf' });
  }
  return { items: L.items, cat };
}

/** `search` tries several layouts and keeps the best; otherwise the one that won before is laid out (tries.ts) */
export function composePlace(place: Place, world: number, t: number, why?: string[], search = false): RoomDef & { took?: number } {
  const bad = placeKinds(place).filter((k) => !ITEMS[k] || ITEMS[k].mount === 'wall');
  if (bad.length) throw new Error(`${place.name}: unknown ${bad.join(' ')}`);
  const g = new Ground(place);
  const [a, b] = GOAL[world];
  const goal = Math.round(a + (b - a) * t);
  let best: ReturnType<typeof lay> | null = null;
  let notes: string[] = [];
  let took = 0;
  const only = search || why ? -1 : (TRIES[place.name] ?? 0);
  for (let k = Math.max(0, only); k < (only < 0 ? 6 : only + 1); k++) {
    const say: string[] = [];
    const got = lay(place, g, goal, `place-${place.name}-${k}`, say);
    if (!best || say.length < notes.length || (say.length === notes.length && got.items.length > best.items.length)) {
      best = got;
      notes = say;
      took = k;
    }
    if (!say.length) break;
  }
  why?.push(...notes);
  const top = Math.max(2.2, ...best!.items.filter((p) => !p.on).map((p) => ITEMS[p.k].size[1] + (p.y ?? 0)));
  return {
    name: place.name,
    size: [place.W, place.D],
    wallH: Math.round((top + 0.1) * 100) / 100,
    theme: { floor: place.floor, floorColor: place.c1, floorColor2: place.c2, wall: 'plain', wallColor: '#ffffff', trim: '#ffffff' },
    openings: [],
    items: best!.items,
    cat: best!.cat,
    site: place.name,
    ...(search ? { took } : null),
  };
}
