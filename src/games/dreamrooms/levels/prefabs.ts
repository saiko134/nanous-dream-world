/**
 * Small helpers for writing room data: place against walls, on top of
 * furniture, rows of objects on a shelf, and so on.
 */
import type { PlacementDef } from '../roomDef';
import { ITEMS } from '../items';

type P = PlacementDef;
export type Spec = string | { k: string; c?: number | string; r?: number; id?: string; z?: number; y?: number };
type Opt = Partial<Omit<P, 'k'>>;

const GAP = 0.04;
const depth = (k: string) => ITEMS[k].size[2];

const norm = (s: Spec) => (typeof s === 'string' ? { k: s } : s);

/** Back against the right wall (z = 0), facing the room. */
export function atR(k: string, x: number, o: Opt = {}): P {
  return { k, x, z: depth(k) / 2 + GAP, r: 0, ...o };
}

/** Back against the left wall (x = 0), facing the room. */
export function atL(k: string, z: number, o: Opt = {}): P {
  return { k, x: depth(k) / 2 + GAP, z, r: 1, ...o };
}

/** Standing freely in the room. */
export function free(k: string, x: number, z: number, o: Opt = {}): P {
  return { k, x, z, ...o };
}

/** Hung on the right wall at height y (bottom edge). */
export function wallR(k: string, x: number, y: number, o: Opt = {}): P {
  return { k, wall: 'R', at: x, y, ...o };
}

/** Hung on the left wall at height y (bottom edge). */
export function wallL(k: string, z: number, y: number, o: Opt = {}): P {
  return { k, wall: 'L', at: z, y, ...o };
}

/** One item on top of another (local coordinates of the parent). */
export function onTop(parent: string, k: string, x = 0, z = 0, o: Opt = {}): P {
  return { k, on: parent, x, z, ...o };
}

/** Items spread evenly along the parent's width on one surface level. */
export function row(parent: string, specs: Spec[], width: number, o: { lvl?: number; z?: number } = {}): P[] {
  const n = specs.length;
  return specs.map((s, i) => {
    const sp = norm(s);
    const x = n === 1 ? 0 : -width / 2 + (width * i) / (n - 1);
    return { k: sp.k, c: sp.c, r: sp.r, id: sp.id, on: parent, x: +x.toFixed(3), z: sp.z ?? o.z ?? 0, y: sp.y, lvl: o.lvl };
  });
}

/** A wall shelf with things on it. */
export function shelf(id: string, wall: 'L' | 'R', at: number, y: number, specs: Spec[], c?: number): P[] {
  return [{ id, k: 'wallShelf', wall, at, y, c }, ...row(id, specs, specs.length > 1 ? 0.7 : 0, { z: 0.02 })];
}

/** A bookcase filled level by level (bottom → top). */
export function bookcase(id: string, place: P, levels: Spec[][], c?: number): P[] {
  const out: P[] = [{ ...place, id, k: 'bookcase', c }];
  levels.forEach((specs, lvl) => {
    if (!specs.length) return;
    out.push(...row(id, specs, specs.length > 1 ? 0.62 : 0, { lvl }));
  });
  return out;
}

/**
 * A table with chairs around it. sides: l/r = chairs at the short ends,
 * t/b = chairs along the back/front (two for a dining table).
 */
export function dining(id: string, kind: 'roundTable' | 'diningTable' | 'coffeeTable' | 'lowTable', x: number, z: number, sides: string, top: Spec[], o: { c?: number; chair?: string; cc?: number } = {}): P[] {
  const [w, , d] = ITEMS[kind].size;
  const ch = o.chair ?? 'chair';
  const cd = ITEMS[ch].size[2];
  const out: P[] = [{ id, k: kind, x, z, c: o.c }];
  const gap = 0.06;
  if (sides.includes('l')) out.push({ k: ch, x: x - w / 2 - cd / 2 - gap, z, r: 1, c: o.cc });
  if (sides.includes('r')) out.push({ k: ch, x: x + w / 2 + cd / 2 + gap, z, r: 3, c: o.cc });
  const along = kind === 'diningTable' ? [-0.38, 0.38] : [0];
  if (sides.includes('t')) for (const ax of along) out.push({ k: ch, x: x + ax, z: z - d / 2 - cd / 2 - gap, r: 0, c: o.cc });
  if (sides.includes('b')) for (const ax of along) out.push({ k: ch, x: x + ax, z: z + d / 2 + cd / 2 + gap, r: 2, c: o.cc });
  out.push(...row(id, top, top.length > 1 ? Math.min(w - 0.4, 0.3 * top.length) : 0));
  return out;
}

/** A bed against the right wall with pillows, things on the blanket and nightstands. */
export function bedSet(id: string, x: number, o: { kind?: 'bed' | 'bigBed' | 'shellBed'; c?: number; stands?: 'l' | 'r' | 'lr' | ''; lamp?: string; pillows?: Spec[]; extras?: Spec[] } = {}): P[] {
  const kind = o.kind ?? 'bed';
  const [w, , d] = ITEMS[kind].size;
  const out: P[] = [atR(kind, x, { id, c: o.c })];
  const pz = -(d / 2 - 0.36);
  const pillows = o.pillows ?? ['pillow', 'pillow'];
  out.push(...row(id, pillows, pillows.length > 1 ? w * 0.42 : 0, { z: pz }));
  if (o.extras?.length) out.push(...row(id, o.extras, o.extras.length > 1 ? w * 0.42 : 0, { z: 0.35 }));
  const stands = o.stands ?? 'lr';
  const nw = ITEMS.nightstand.size[0];
  let i = 0;
  for (const side of ['l', 'r']) {
    if (!stands.includes(side)) continue;
    const sx = x + (side === 'l' ? -1 : 1) * (w / 2 + nw / 2 + 0.05);
    const nid = `${id}-ns${i++}`;
    out.push(atR('nightstand', sx, { id: nid, c: o.c }));
    out.push(onTop(nid, o.lamp ?? 'tableLamp'));
  }
  return out;
}

/** Sofa against the right wall, cushions, a rug and a table in front. */
export function lounge(id: string, x: number, o: { c?: number; cushions?: Spec[]; table?: 'coffeeTable' | 'lowTable'; top?: Spec[]; rug?: string | null; rc?: number; dz?: number } = {}): P[] {
  const sd = ITEMS.sofa.size[2];
  const out: P[] = [atR('sofa', x, { id, c: o.c })];
  const cushions = o.cushions ?? ['cushion', 'cushion'];
  out.push(...row(id, cushions, cushions.length > 1 ? 1.1 : 0, { z: -0.12 }));
  const t = o.table ?? 'coffeeTable';
  const tz = sd + 0.04 + 0.5 + ITEMS[t].size[2] / 2 + (o.dz ?? 0);
  if (o.rug !== null) out.push({ k: o.rug ?? 'rugRect', x, z: tz - 0.1, c: o.rc });
  out.push({ id: `${id}-t`, k: t, x, z: tz });
  const top = o.top ?? [];
  out.push(...row(`${id}-t`, top, top.length > 1 ? Math.min(0.7, 0.32 * top.length) : 0));
  return out;
}

/** Repeat an item along the right wall. */
export function lineR(k: string, xs: number[], o: Opt = {}): P[] {
  return xs.map((x, i) => atR(k, x, { ...o, c: Array.isArray(o.c) ? (o.c as unknown as number[])[i] : o.c }));
}
