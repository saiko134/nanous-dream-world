/**
 * The furniture groups the room composer lays out. Each is a small, sensible
 * arrangement — a bed with its nightstands, a desk with its chair, a run of
 * kitchen units with cabinets above, a table with chairs around it — sized
 * from the item catalogue so nothing overlaps and every front stays usable.
 */
import type { PlacementDef } from '../roomDef';
import { ITEMS } from '../items';
import { NEEDS_FRONT } from '../validate';
import { kOf, r3, sz, topRow, type Ctx, type ModFn, type Spec, type WallId, type WallMod } from './compose';

const front = (k: string) => (NEEDS_FRONT.has(k) ? 0.46 : 0.2);

export interface PieceOpt {
  /** things on its (top) surface */
  top?: Spec[];
  /** things per shelf level (bookcases) */
  levels?: Spec[][];
  /** a seat in front, turned toward it (desk chair, vanity pouf, piano stool) */
  seat?: string;
  /** something flat in front (bath mat, rug) */
  mat?: string;
  /** decor hung above it */
  hang?: string;
  /** a floor piece standing beside it */
  side?: string;
  walls?: WallId[];
  prefer?: WallMod['prefer'];
  c?: number | string;
}

/** One piece of furniture against a wall, dressed. */
export const piece =
  (k: string, o: PieceOpt = {}): ModFn =>
  () => {
    const [w, h, d] = sz(k);
    const seatD = o.seat ? sz(o.seat)[2] : 0;
    const matD = o.mat ? sz(o.mat)[2] : 0;
    const room = Math.max(front(k), o.seat ? seatD + 0.24 : 0, o.mat ? matD + 0.14 : 0);
    const sideW = o.side ? sz(o.side)[0] + 0.08 : 0;
    const body = Math.max(w, o.mat ? sz(o.mat)[0] : 0) + 0.04;
    const width = body + sideW;
    const topH = o.top?.length ? Math.max(...o.top.map((s) => sz(kOf(s))[1])) : 0;
    const bodyTall = h + topH * 0.6;
    const sideTall = o.side ? sz(o.side)[1] : 0;
    return {
      kind: 'wall',
      name: k,
      w: width,
      d: d + 0.04 + room,
      tall: Math.max(bodyTall, sideTall),
      tallAt: o.side ? [[0, body, bodyTall], [body, width, sideTall]] : undefined,
      over: h + topH * 0.7 + 0.12,
      walls: o.walls,
      prefer: o.prefer ?? (h > 1.5 ? 'corner' : 'any'),
      build(p, c) {
        const id = c.id(k);
        const cu = body / 2;
        const items: PlacementDef[] = [p.back(k, cu, { id, c: o.c ?? c.col(k) })];
        if (o.top?.length) items.push(...topRow(id, k, o.top));
        o.levels?.forEach((lv, lvl) => {
          if (lv.length) items.push(...topRow(id, k, lv, { lvl }));
        });
        if (o.seat) items.push(p.put(o.seat, cu, d + 0.04 + 0.08 + seatD / 2, { rot: 2, c: c.col(o.seat, 1) }));
        if (o.mat) items.push(p.put(o.mat, cu, d + 0.04 + 0.08 + matD / 2, { c: c.col(o.mat, 2) }));
        if (o.side) items.push(p.put(o.side, body + 0.04 + sz(o.side)[0] / 2, sz(o.side)[2] / 2 + 0.06, { c: c.col(o.side, 1) }));
        if (o.hang) items.push(p.hang(o.hang, cu, Math.max(1.2, h + topH * 0.7 + 0.12), { id: c.id(o.hang), c: c.col(o.hang, 1) }));
        return { items };
      },
    };
  };

/** A few of the same floor piece side by side against a wall. */
export const line =
  (k: string, n: number, o: { walls?: WallId[]; prefer?: WallMod['prefer']; gap?: number; mix?: boolean } = {}): ModFn =>
  () => {
    const [w, h, d] = sz(k);
    const gap = o.gap ?? 0.1;
    const width = n * w + (n - 1) * gap + 0.04;
    return {
      kind: 'wall',
      name: k,
      w: width,
      d: d + 0.04 + front(k),
      tall: h,
      over: h + 0.12,
      walls: o.walls,
      prefer: o.prefer ?? (h > 1.4 ? 'corner' : 'any'),
      build(p, c) {
        const items: PlacementDef[] = [];
        for (let i = 0; i < n; i++) items.push(p.back(k, 0.02 + w / 2 + i * (w + gap), { c: c.col(k, o.mix ? i : 0) }));
        return { items };
      },
    };
  };

/** Shelves of a bookcase filled from a list of goods: short things below, something taller on top. */
export function shelves(c: Ctx, goods: Spec[], full = 4): Spec[][] {
  const short = goods.filter((s) => sz(kOf(s))[1] <= 0.43);
  const pool = short.length ? short : ['books'];
  const out: Spec[][] = [];
  for (let l = 0; l < 4; l++) out.push(l < full ? c.some(pool, c.chance(0.55) ? 2 : 1) : []);
  out.push([c.pick(goods)]);
  return out;
}

/** A bookcase (or shop shelf) filled from goods. */
export const bookcase =
  (goods: Spec[], o: { full?: number; ladder?: boolean; walls?: WallId[]; prefer?: WallMod['prefer'] } = {}): ModFn =>
  (c) =>
    piece('bookcase', { levels: shelves(c, goods, o.full ?? 4), side: o.ladder ? 'bunkLadder' : undefined, walls: o.walls, prefer: o.prefer ?? 'corner' })(c);

/** A bed with pillows, maybe a teddy, nightstands with lamps and a picture above. */
export const bed =
  (o: { kind?: 'bed' | 'bigBed' | 'shellBed'; stands?: 0 | 1 | 2; lamp?: string; standTop?: Spec[]; pillows?: Spec[]; extras?: Spec[]; hang?: string; walls?: WallId[] } = {}): ModFn =>
  () => {
    const kind = o.kind ?? 'bed';
    const [bw, bh, bd] = sz(kind);
    const stands = o.stands ?? 2;
    const nw = sz('nightstand')[0];
    const width = bw + stands * (nw + 0.06) + 0.04;
    const lampH = 0.62 + sz(o.lamp ?? 'tableLamp')[1];
    const b0 = 0.02 + (stands >= 1 ? nw + 0.06 : 0);
    return {
      kind: 'wall',
      name: kind,
      w: width,
      d: bd + 0.04 + 0.42,
      tall: Math.max(bh, stands ? lampH : 0),
      tallAt: [
        [0, b0, stands ? lampH : 0],
        [b0, b0 + bw, bh],
        [b0 + bw, width, stands === 2 ? lampH : 0],
      ],
      over: bh + 0.3,
      walls: o.walls ?? ['R', 'L'],
      prefer: 'window',
      build(p, c) {
        const id = c.id(kind);
        const bu = 0.02 + (stands >= 1 ? nw + 0.06 : 0) + bw / 2;
        const items: PlacementDef[] = [p.back(kind, bu, { id, c: c.col(kind) })];
        items.push(...topRow(id, kind, o.pillows ?? ['pillow', 'pillow'], { z: -(bd / 2 - 0.36), width: bw * 0.92 }));
        if (o.extras?.length) items.push(...topRow(id, kind, o.extras, { z: 0.36, dx: bw * 0.2, width: bw * 0.46 }));
        const us = stands === 2 ? [0.02 + nw / 2, bu + bw / 2 + 0.06 + nw / 2] : stands === 1 ? [0.02 + nw / 2] : [];
        us.forEach((u, i) => {
          const nid = c.id('ns');
          items.push(p.back('nightstand', u, { id: nid, c: c.col('nightstand') }));
          items.push(...topRow(nid, 'nightstand', i === 0 || !o.standTop ? [o.lamp ?? 'tableLamp'] : o.standTop));
        });
        if (o.hang) items.push(p.hang(o.hang, bu, bh + 0.32, { id: c.id(o.hang), c: c.col(o.hang, 2) }));
        return { items, cat: [{ on: id, x: -0.22, z: 0.45, pose: 'loaf', r: 0.4 }] };
      },
    };
  };

/** A sofa against the wall with cushions, a rug and a table in front. */
export const lounge =
  (o: { kind?: 'sofa' | 'cloudSofa'; table?: 'coffeeTable' | 'lowTable'; top?: Spec[]; cushions?: Spec[]; rug?: string | null; walls?: WallId[] } = {}): ModFn =>
  () => {
    const kind = o.kind ?? 'sofa';
    const [sw, sh, sd] = sz(kind);
    const t = o.table ?? 'coffeeTable';
    const td = sz(t)[2];
    const rug = o.rug === undefined ? 'rugRect' : o.rug;
    const [rw, , rd] = rug ? sz(rug) : [0, 0, 0];
    const tv = sd + 0.04 + 0.42 + td / 2;
    const width = Math.max(sw, rw) + 0.04;
    return {
      kind: 'wall',
      name: kind,
      w: width,
      d: Math.max(tv + td / 2 + 0.36, rug ? tv - 0.08 + rd / 2 + 0.05 : 0),
      tall: sh,
      over: sh + 0.35,
      walls: o.walls,
      prefer: 'window',
      build(p, c) {
        const id = c.id(kind);
        const u = width / 2;
        const items: PlacementDef[] = [p.back(kind, u, { id, c: c.col(kind) })];
        items.push(...topRow(id, kind, o.cushions ?? ['cushion', 'heartCushion'], { z: -0.12, width: sw * 0.8 }));
        if (rug) items.push(p.put(rug, u, tv - 0.08, { c: c.col(rug, 1) }));
        const tid = c.id(t);
        items.push(p.put(t, u, tv, { id: tid, c: c.col(t) }));
        items.push(...topRow(tid, t, o.top ?? ['candles', 'teaSet']));
        return { items, cat: [{ on: id, x: 0.3, z: 0.1, pose: 'loaf', r: 0.6 }] };
      },
    };
  };

const COUNTER_TOP = ['toaster', 'coffeeMachine', 'kettle', 'jars', 'breadBasket', 'fruitBowl', 'plates', 'teapot', 'cakeStand'];

/** A run of kitchen units with things on the counters and cabinets above. */
export const kitchen =
  (o: { units?: string[]; goods?: Spec[]; cabinets?: boolean; walls?: WallId[] } = {}): ModFn =>
  () => {
    const units = o.units ?? ['counter', 'stove', 'sinkCounter', 'counter'];
    const widths = units.map((k) => sz(k)[0]);
    const width = widths.reduce((a, b) => a + b, 0) + 0.02 * (units.length - 1) + 0.04;
    let at = 0.02;
    const tallAt = units.map((k, i): [number, number, number] => {
      const seg: [number, number, number] = [at, at + widths[i], sz(k)[1]];
      at += widths[i] + 0.02;
      return seg;
    });
    return {
      kind: 'wall',
      name: 'kitchen',
      w: width,
      d: Math.max(...units.map((k) => sz(k)[2])) + 0.04 + 0.46,
      tall: Math.max(...units.map((k) => sz(k)[1])),
      tallAt,
      over: 1.55,
      walls: o.walls,
      prefer: 'window',
      build(p, c) {
        const items: PlacementDef[] = [];
        let u = 0.02;
        units.forEach((k, i) => {
          const id = c.id(k);
          const mid = u + widths[i] / 2;
          items.push(p.back(k, mid, { id, c: c.col(k) }));
          if (ITEMS[k].surfaces) {
            const top = k === 'stove' ? [c.pick(['kettle', 'teapot'])] : c.some(o.goods ?? COUNTER_TOP, c.chance(0.6) ? 2 : 1);
            items.push(...topRow(id, k, top));
          }
          if (o.cabinets !== false && (k === 'counter' || k === 'stove') && i % 2 === 0) items.push(p.hang('wallCabinet', mid, 1.62, { id: c.id('wc'), c: c.col('wallCabinet') }));
          u += widths[i] + 0.02;
        });
        return { items };
      },
    };
  };

/** A reading corner: a floor lamp, an armchair and a side table. */
export const nook =
  (o: { chair?: string; lamp?: string | null; table?: Spec[]; walls?: WallId[] } = {}): ModFn =>
  (c) => {
    const ch = o.chair ?? 'armchair';
    const [aw, ah, ad] = sz(ch);
    const [stw, , std] = sz('sideTable');
    const lamp = o.lamp === undefined ? 'floorLamp' : o.lamp;
    const lw = lamp ? sz(lamp)[0] : 0;
    const width = 0.02 + (lamp ? lw + 0.08 : 0) + aw + 0.08 + stw + 0.04;
    const top = o.table ?? [c.pick(['books', 'teapot', 'plantSmall', 'mug', 'candles', 'bookStack'])];
    const a0 = 0.02 + (lamp ? lw + 0.08 : 0);
    return {
      kind: 'wall',
      name: 'nook',
      w: width,
      d: Math.max(ad, std) + 0.04 + 0.32,
      tall: lamp ? sz(lamp)[1] : ah,
      tallAt: [
        [0, a0, lamp ? sz(lamp)[1] : 0],
        [a0, width, Math.max(ah, 0.55 + Math.max(...top.map((s) => sz(kOf(s))[1])))],
      ],
      over: Math.max(ah, lamp ? sz(lamp)[1] : 0) + 0.1,
      walls: o.walls,
      build(p, cc) {
        const items: PlacementDef[] = [];
        let u = 0.02;
        if (lamp) {
          items.push(p.back(lamp, u + lw / 2, { c: cc.col(lamp) }));
          u += lw + 0.08;
        }
        items.push(p.back(ch, u + aw / 2, { c: cc.col(ch, 1) }));
        u += aw + 0.08;
        const sid = cc.id('st');
        items.push(p.back('sideTable', u + stw / 2, { id: sid, c: cc.col('sideTable') }));
        items.push(...topRow(sid, 'sideTable', top));
        return { items };
      },
    };
  };

/** A throne between two tall lights, a rug rolled out in front. */
export const throne =
  (o: { flank?: string; rug?: string | null; walls?: WallId[] } = {}): ModFn =>
  () => {
    const [tw, th, td] = sz('throne');
    const f = o.flank ?? 'candelabra';
    const fw = sz(f)[0];
    const rug = o.rug === undefined ? 'rugRect' : o.rug;
    // the rug runs out from the throne: turned a quarter, its length points into the room
    const [rw, , rd] = rug ? sz(rug) : [0, 0, 0];
    const width = Math.max(tw + 2 * (fw + 0.1), rd) + 0.04;
    return {
      kind: 'wall',
      name: 'throne',
      w: width,
      d: rug ? td + 0.04 + rw - 0.25 + 0.06 : td + 0.5,
      tall: th,
      over: th + 0.15,
      walls: o.walls,
      prefer: 'middle',
      build(p, c) {
        const mid = width / 2;
        const items: PlacementDef[] = [p.back('throne', mid, { c: c.col('throne') })];
        items.push(p.back(f, mid - tw / 2 - 0.1 - fw / 2, { c: c.col(f) }), p.back(f, mid + tw / 2 + 0.1 + fw / 2, { c: c.col(f) }));
        if (rug) items.push(p.put(rug, mid, td + 0.04 + rw / 2 - 0.25, { c: c.col(rug, 1), rot: 1 }));
        return { items };
      },
    };
  };

/** A dresser with a TV on it (the sofa in the middle faces it). */
export const tvStand =
  (o: { walls?: WallId[] } = {}): ModFn =>
  (c) =>
    piece('dresser', { top: ['tvScreen'], side: c.chance(0.5) ? 'plantBig' : 'floorLamp', walls: o.walls ?? ['R'], prefer: 'middle' })(c);

/* ------------------------------------------------------------------ */
/* centre pieces                                                       */
/* ------------------------------------------------------------------ */

/** A table with chairs around it and things on top. sides: l/r at the ends, t/b along the long sides. */
export const dining =
  (o: { table?: 'diningTable' | 'roundTable' | 'lowTable' | 'coffeeTable'; sides?: string; chair?: string; top?: Spec[]; rug?: string | null; at?: [number, number] } = {}): ModFn =>
  () => {
    const t = o.table ?? 'diningTable';
    const [tw, , td] = sz(t);
    const ch = o.chair ?? 'chair';
    const [cw, , cd] = sz(ch);
    const sides = o.sides ?? (t === 'diningTable' ? 'lrtb' : 'lr');
    const ex = sides.includes('l') || sides.includes('r') ? cd + 0.08 : 0;
    const ez = sides.includes('t') || sides.includes('b') ? cd + 0.08 : 0;
    const rug = o.rug ?? null;
    const w = Math.max(tw + 2 * ex, rug ? sz(rug)[0] : 0, cw) + 0.04;
    const d = Math.max(td + 2 * ez, rug ? sz(rug)[2] : 0) + 0.04;
    return {
      kind: 'center',
      name: 'dining',
      w,
      d,
      at: o.at,
      build(x, z, c) {
        const id = c.id(t);
        const cc = c.col(ch, 1);
        const items: PlacementDef[] = [];
        if (rug) items.push({ k: rug, x, z, c: c.col(rug, 2) });
        items.push({ id, k: t, x, z, c: c.col(t) });
        const gap = 0.08;
        if (sides.includes('l')) items.push({ k: ch, x: r3(x - tw / 2 - cd / 2 - gap), z, r: 1, c: cc });
        if (sides.includes('r')) items.push({ k: ch, x: r3(x + tw / 2 + cd / 2 + gap), z, r: 3, c: cc });
        const along = t === 'diningTable' ? [-0.4, 0.4] : [0];
        if (sides.includes('t')) for (const a of along) items.push({ k: ch, x: r3(x + a), z: r3(z - td / 2 - cd / 2 - gap), r: 0, c: cc });
        if (sides.includes('b')) for (const a of along) items.push({ k: ch, x: r3(x + a), z: r3(z + td / 2 + cd / 2 + gap), r: 2, c: cc });
        items.push(...topRow(id, t, o.top ?? ['teaSet', 'fruitBowl']));
        return { items };
      },
    };
  };

/** A rug with a low table and seats on the floor around it. */
export const lowSet =
  (o: { table?: 'lowTable' | 'coffeeTable'; seat?: 'pouf' | 'zabuton'; sides?: string; rug?: string | null; top?: Spec[]; at?: [number, number] } = {}): ModFn =>
  () => {
    const t = o.table ?? 'lowTable';
    const [tw, , td] = sz(t);
    const seat = o.seat ?? 'pouf';
    const [sw, , sd] = sz(seat);
    const sides = o.sides ?? 'lr';
    const rug = o.rug === undefined ? 'rugRound' : o.rug;
    const ex = sides.includes('l') || sides.includes('r') ? sw + 0.1 : 0;
    const ez = sides.includes('t') || sides.includes('b') ? sd + 0.1 : 0;
    const w = Math.max(tw + 2 * ex, rug ? sz(rug)[0] : 0) + 0.04;
    const d = Math.max(td + 2 * ez, rug ? sz(rug)[2] : 0) + 0.04;
    return {
      kind: 'center',
      name: 'lowSet',
      w,
      d,
      at: o.at,
      build(x, z, c) {
        const id = c.id(t);
        const items: PlacementDef[] = [];
        if (rug) items.push({ k: rug, x, z, c: c.col(rug, 1) });
        items.push({ id, k: t, x, z, c: c.col(t) });
        let i = 0;
        const put = (px: number, pz: number) => items.push({ k: seat, x: r3(px), z: r3(pz), c: c.col(seat, i++) });
        if (sides.includes('l')) put(x - tw / 2 - sw / 2 - 0.1, z);
        if (sides.includes('r')) put(x + tw / 2 + sw / 2 + 0.1, z);
        if (sides.includes('t')) put(x, z - td / 2 - sd / 2 - 0.1);
        if (sides.includes('b')) put(x, z + td / 2 + sd / 2 + 0.1);
        items.push(...topRow(id, t, o.top ?? ['teaSet', 'candles']));
        return { items };
      },
    };
  };

/** A sofa in the open facing the right wall (a TV), a coffee table in between. */
export const couch =
  (o: { kind?: 'sofa' | 'cloudSofa'; cushions?: Spec[]; top?: Spec[]; rug?: string | null; at?: [number, number] } = {}): ModFn =>
  () => {
    const kind = o.kind ?? 'sofa';
    const [sw, , sd] = sz(kind);
    const [tw, , td] = sz('coffeeTable');
    const rug = o.rug === undefined ? 'rugRect' : o.rug;
    const w = Math.max(sw, rug ? sz(rug)[0] : 0) + 0.04;
    const d = td + 0.42 + sd + 0.04;
    return {
      kind: 'center',
      name: 'couch',
      w,
      d,
      at: o.at ?? [0.5, 0.62],
      build(x, z, c) {
        const tz = r3(z - d / 2 + td / 2);
        const szz = r3(z + d / 2 - sd / 2);
        const id = c.id(kind);
        const tid = c.id('ct');
        const items: PlacementDef[] = [];
        if (rug) items.push({ k: rug, x, z: r3(tz + 0.2), c: c.col(rug, 1) });
        items.push({ id: tid, k: 'coffeeTable', x, z: tz, c: c.col('coffeeTable') });
        items.push({ id, k: kind, x, z: szz, r: 2, c: c.col(kind) });
        items.push(...topRow(id, kind, o.cushions ?? ['cushion', 'heartCushion', 'cushion'], { z: -0.12, width: sw * 0.8 }));
        items.push(...topRow(tid, 'coffeeTable', o.top ?? ['popcorn', 'candles']));
        void tw;
        return { items, cat: [{ on: id, x: -0.3, z: 0.1, pose: 'loaf', r: 0.6 }] };
      },
    };
  };

/** Rows of cinema seats facing the screen on the right wall. */
export const cinema =
  (rows: number, cols: number): ModFn =>
  () => {
    const [cw, , cd] = sz('cinemaSeat');
    const w = cols * cw + (cols - 1) * 0.08 + 0.04;
    const d = rows * cd + (rows - 1) * 0.34 + 0.04;
    return {
      kind: 'center',
      name: 'cinema',
      w,
      d,
      at: [0.55, 0.62],
      build(x, z, c) {
        const items: PlacementDef[] = [];
        for (let r = 0; r < rows; r++)
          for (let k = 0; k < cols; k++) {
            const id = c.id('seat');
            items.push({ id, k: 'cinemaSeat', x: r3(x - w / 2 + 0.02 + cw / 2 + k * (cw + 0.08)), z: r3(z - d / 2 + 0.02 + cd / 2 + r * (cd + 0.34)), r: 2, c: c.col('cinemaSeat') });
            if ((r + k) % 2 === 0) items.push({ k: 'popcorn', on: id, x: 0, z: 0.05 });
          }
        return { items };
      },
    };
  };

/** A fountain with flower buckets around it. */
export const fountain =
  (o: { flowers?: number; at?: [number, number] } = {}): ModFn =>
  () => {
    const n = o.flowers ?? 4;
    return {
      kind: 'center',
      name: 'fountain',
      w: 2.0,
      d: 2.0,
      at: o.at,
      build(x, z, c) {
        const items: PlacementDef[] = [{ k: 'fountain', x, z, c: c.col('fountain') }];
        const corners = [
          [-0.75, -0.75],
          [0.75, 0.75],
          [0.75, -0.75],
          [-0.75, 0.75],
        ];
        for (let i = 0; i < n; i++) items.push({ k: 'flowerBucket', x: r3(x + corners[i][0]), z: r3(z + corners[i][1]), c: c.col('flowerBucket', i) });
        return { items };
      },
    };
  };

/** Two sun loungers with a little table between them. */
export const loungers =
  (o: { top?: Spec[]; at?: [number, number] } = {}): ModFn =>
  () => {
    const [lw, , ld] = sz('lounger');
    const stw = sz('sideTable')[0];
    const w = 2 * lw + stw + 0.24 + 0.04;
    return {
      kind: 'center',
      name: 'loungers',
      w,
      d: ld + 0.04,
      at: o.at,
      build(x, z, c) {
        const id = c.id('st');
        const items: PlacementDef[] = [
          { k: 'lounger', x: r3(x - stw / 2 - 0.12 - lw / 2), z, c: c.col('lounger') },
          { k: 'lounger', x: r3(x + stw / 2 + 0.12 + lw / 2), z, c: c.col('lounger') },
          { id, k: 'sideTable', x, z: r3(z - ld / 2 + 0.35), c: c.col('sideTable') },
        ];
        items.push(...topRow(id, 'sideTable', o.top ?? [c.pick(['iceCreams', 'teaSet', 'fruitBowl', 'mug'])]));
        return { items };
      },
    };
  };

/** A display case, shop counter or freezer standing free, its front toward the room. */
export const showcase =
  (k: string, goods: Spec[], o: { at?: [number, number]; n?: number } = {}): ModFn =>
  (c) => {
    const [w, , d] = sz(k);
    return {
      kind: 'center',
      name: k,
      w: w + 0.04,
      d: d + 0.5,
      at: o.at,
      build(x, z, cc) {
        const id = cc.id(k);
        const items: PlacementDef[] = [{ id, k, x, z: r3(z - 0.25), c: cc.col(k) }];
        if (ITEMS[k].surfaces) items.push(...topRow(id, k, c.some(goods, o.n ?? 3)));
        return { items };
      },
    };
  };

/** One floor piece in the open. */
export const solo =
  (k: string, o: { at?: [number, number]; r?: number } = {}): ModFn =>
  () => {
    const [w, , d] = sz(k);
    const odd = (o.r ?? 0) % 2 === 1;
    return {
      kind: 'center',
      name: k,
      w: (odd ? d : w) + 0.1,
      d: (odd ? w : d) + 0.1,
      at: o.at,
      build(x, z, c) {
        return { items: [{ k, x, z, r: o.r ?? 0, c: c.col(k) }] };
      },
    };
  };

/** A rug with poufs (and maybe a toy) to sit and play on. */
export const rugSet =
  (o: { rug?: string; seat?: string; n?: number; mid?: string; at?: [number, number] } = {}): ModFn =>
  () => {
    const rug = o.rug ?? 'rugStar';
    const [rw, , rd] = sz(rug);
    const seat = o.seat ?? 'pouf';
    const n = o.n ?? 2;
    return {
      kind: 'center',
      name: 'rugSet',
      w: rw + 0.04,
      d: rd + 0.04,
      at: o.at,
      build(x, z, c) {
        const items: PlacementDef[] = [{ k: rug, x, z, c: c.col(rug) }];
        const ss = sz(seat)[0];
        const spots = [
          [-rw / 2 + ss / 2 + 0.12, 0],
          [rw / 2 - ss / 2 - 0.12, 0],
          [0, rd / 2 - ss / 2 - 0.12],
        ];
        for (let i = 0; i < Math.min(n, 3); i++) items.push({ k: seat, x: r3(x + spots[i][0]), z: r3(z + spots[i][1]), c: c.col(seat, i) });
        if (o.mid) items.push({ k: o.mid, x, z: r3(z - 0.15), c: c.col(o.mid) });
        return { items };
      },
    };
  };
