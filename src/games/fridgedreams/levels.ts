/**
 * Fridge Dreams — 250 fridges, cupboards, market stalls, shops and more (storages.ts).
 *
 * Each level is packed first and unpacked afterwards: the generator fills every
 * bay with groceries that really stand there, hands them out over the baskets
 * from the bottom up, and that packing is the proof that the level can be done
 * without moving anything twice. Everything follows from the level number, so a
 * level is the same on every phone.
 */
import { GOODS, GOOD_IDS, areaOf, cellsOf, type Cell, type GoodId } from './goods';
import { Fridge, type Bay, type BayKind, type FridgeLevel, type Spot, type Thing } from './logic';
import { PER_WORLD, levelCount } from '../../config/games';
import { hashString, lerp, mulberry32, shuffle, type Rand } from '../../core/util';
import { VARIANTS } from './variants';
import { STORAGES, fridgeTheme, storageOf, type StorageId } from './storages';
import { CUSHION, noteOf } from './notes';
import { noteKind } from './noteList';

/** thickness of a shelf and of a divider, in cells */
export const SHELF = 0.3;
export const DIVIDER = 0.22;

/**
 * Fridge layouts. Columns are split by "|", shelves (top to bottom) by "/",
 * bays next to each other by "+". s = shelf, d = crisper drawer, f = freezer,
 * o = door rack; "4x2" = four cells wide, two high.
 *
 * The first places are chosen by hand: six levels, six different ones. All
 * others are put together by `layoutFor`.
 */
const FIRST = ['f4x1/s4x2/s4x2/d4x1', 's4x3/s4x2/d4x1', 's4x2/d2x2+d2x2/d4x1', 's4x2/s2x2+s2x2/d4x2', 's3x2+d2x2/s2x2+s3x2', 's5x2/s5x2/s5x1'];

/** From level 101 on it does not get any harder: another place, other things and Dudley's notes keep it fun. */
export const FLAT = 4 * PER_WORLD;
/** some of those levels are a little easier, some as hard as level 100, none is harder */
const WAVE = [0.7, 0.6, 0.74, 0.66, 0.78];
/** how far a level is on the way from easy (0) to as hard as it could be (1) */
export const progress = (index: number) => (index < FLAT ? index / (5 * PER_WORLD - 1) : WAVE[index % WAVE.length]);
/** how many cells a level has: from a small cupboard to a double fridge */
const cellsWanted = (index: number) => 21 + 55 * Math.pow(progress(index), 0.88);
/** which part of the space may stay empty: plenty at first, next to nothing in the end */
const airWanted = (t: number) => 0.17 * Math.pow(1 - t, 1.35) + 0.03;

/** How a kind of place is divided (letters as in the layouts above). */
interface Plan {
  /** what a second column can be made of */
  side?: string[];
  /** chance of a freezer row at the top and of a crate for fruit and veggies at the bottom */
  ice: number;
  fresh: number;
  /** number of shelves in the main column (none: grows with the level) */
  rows?: number[];
  /** how high those shelves can be */
  high: number[];
  /** all but the first few shelves are something else: crates in a market, ice in a cart */
  main?: { k: string; keep: number[] };
  /** how often a shelf is split in two */
  split?: number;
  tall?: number;
  size?: number;
}
const PLANS: Record<StorageId, Plan> = {
  fridge: { side: ['f', 'f', 'o', 'fo'], ice: 0.85, fresh: 0.85, high: [2, 2, 3, 3, 4] },
  pantry: { side: ['o', 's', 'o'], ice: 0, fresh: 0.6, high: [2, 3, 3, 2, 4], split: 0.5 },
  market: { ice: 0, fresh: 0, rows: [3, 3, 4], high: [2, 2, 3, 1], main: { k: 'd', keep: [1, 1, 2] }, split: 0.6 },
  bakery: { side: ['s'], ice: 0, fresh: 0, rows: [3, 3, 4], high: [1, 2, 2, 2, 3], split: 0.4 },
  icecart: { ice: 0, fresh: 0, rows: [3, 3, 4], high: [2, 2, 1, 3], main: { k: 'f', keep: [1] }, split: 0.6 },
  drinks: { side: ['s', 'f'], ice: 0.5, fresh: 0.35, high: [2, 3, 3, 4], split: 0.35 },
  hamper: { side: ['f', 'f', 'fd'], ice: 0.5, fresh: 0.4, rows: [2, 2, 3], high: [2, 2, 3], split: 0.5, tall: 8.6, size: 0.9 },
  lunch: { side: ['d', 'ds'], ice: 0, fresh: 0.4, rows: [2, 3, 3], high: [1, 2, 2, 3], split: 0.7, tall: 8, size: 0.84 },
  living: { side: ['s', 's', 'sd'], ice: 0, fresh: 0.5, high: [2, 3, 3, 2, 4], split: 0.55 },
  kitchen: { side: ['o', 's', 'o'], ice: 0, fresh: 0.6, high: [2, 2, 3, 3], split: 0.5 },
  bath: { side: ['o', 's', 'd'], ice: 0, fresh: 0.7, high: [2, 2, 3, 3], split: 0.4 },
  toys: { side: ['s', 'd'], ice: 0, fresh: 0.6, high: [2, 3, 3, 2], split: 0.55 },
  fashion: { side: ['s', 'o'], ice: 0, fresh: 0.45, high: [1, 2, 2, 3, 3], split: 0.5 },
  pets: { side: ['s', 'd'], ice: 0, fresh: 0.6, high: [2, 3, 3, 2], split: 0.45 },
  garden: { ice: 0, fresh: 0.25, rows: [3, 3, 4], high: [2, 2, 3, 3], main: { k: 'd', keep: [1, 2, 2] }, split: 0.6 },
};

function parseLayout(src: string): { bays: Omit<Bay, 'tins'>[]; W: number; H: number } {
  const KIND: Record<string, BayKind> = { s: 'shelf', d: 'drawer', f: 'freezer', o: 'door' };
  const cols = src.split('|').map((c) =>
    c.split('/').map((r) =>
      r.split('+').map((b) => {
        const m = /^([sdfo])(\d)x(\d)$/.exec(b)!;
        return { kind: KIND[m[1]], w: Number(m[2]), h: Number(m[3]) };
      }),
    ),
  );
  const rowW = (r: { w: number }[]) => r.reduce((n, b) => n + b.w, 0) + DIVIDER * (r.length - 1);
  const colW = cols.map((c) => Math.max(...c.map(rowW)));
  const colH = cols.map((c) => c.reduce((n, r) => n + r[0].h, 0) + SHELF * (c.length - 1));
  const H = Math.max(...colH);
  const bays: Omit<Bay, 'tins'>[] = [];
  let x0 = 0;
  cols.forEach((c, ci) => {
    let y = H;
    for (const r of c) {
      y -= r[0].h;
      let x = x0 + (colW[ci] - rowW(r)) / 2;
      for (const b of r) {
        bays.push({ ...b, x, y });
        x += b.w + DIVIDER;
      }
      y -= SHELF;
    }
    x0 += colW[ci] + DIVIDER * 1.6;
  });
  return { bays, W: x0 - DIVIDER * 1.6, H };
}

/** room for one kind of thing in a bay of this size? */
const roomFor = (g: GoodId, kind: BayKind, w: number, h: number) => !Fridge.zone(g, kind) && ((GOODS[g].w <= w && GOODS[g].h <= h) || (GOODS[g].turn && GOODS[g].h <= w && GOODS[g].w <= h));

/** size of a cell on a small phone (390 × 844) */
const cellSize = (W: number, H: number) => Math.min(382 / (W + 1.35), 533 / (H + 1.1));

/** Puts a fridge together: another one for every level, with a place for everything the level is about. */
function layoutFor(index: number, variant: number, theme: GoodId[], more: number): string {
  if (index < FIRST.length) return FIRST[index];
  const plan = PLANS[storageOf(index)];
  const r = mulberry32(hashString(`layout-${index}-${variant}-v5`));
  const want = cellsWanted(index) * (plan.size ?? 1) + more;
  const pick = <T>(a: readonly T[]): T => a[Math.floor(r() * a.length)];
  type Row = { k: string; h: number; w: number[] };
  const frozen = theme.some((g) => GOODS[g].cold);
  let best = '';
  let bestScore = -Infinity;
  for (let n = 0; n < 420; n++) {
    const two = !!plan.side && r() < (want < 36 ? 0.35 : 0.62);
    const w = two ? pick(want > 66 ? [5, 5, 5, 4] : [4, 4, 5]) : pick(want > 58 ? [6, 7, 8] : want > 44 ? [5, 6, 6, 7] : [4, 5, 5, 6]);
    const side = two ? pick(want > 66 ? [2, 3, 3, 3] : [1, 2, 2, 3]) : 0;
    const sideKind = !two ? '' : side === 1 && plan.side!.includes('o') ? 'o' : pick(plan.side!);
    const rows: Row[] = [];
    if (!sideKind.includes('f') && r() < plan.ice) rows.push({ k: 'f', h: pick([1, 2, 2, 3]), w: [w] });
    const shelves = pick(plan.rows ?? (want > 60 ? [2, 3, 3] : [2, 2, 3]));
    const keep = plan.main ? pick(plan.main.keep) : shelves;
    for (let i = 0; i < shelves; i++) rows.push({ k: i < keep ? 's' : plan.main!.k, h: pick(plan.high), w: [w] });
    if (r() < plan.fresh) rows.push({ k: 'd', h: pick([1, 2, 2]), w: [w] });
    // some shelves and drawers are split in two
    if (w === 4) for (const q of rows) if (r() < (plan.split ?? 0) * 0.6) q.w = [2, 2];
    for (const q of rows)
      if (w >= 5 && r() < (plan.split ?? (w > 6 ? 0.7 : 0.42)))
        q.w =
          w === 5
            ? pick([
                [2, 3],
                [3, 2],
              ])
            : w === 6
              ? pick([
                  [3, 3],
                  [2, 4],
                  [4, 2],
                ])
              : w === 7
                ? pick([
                    [3, 4],
                    [4, 3],
                    [2, 5],
                  ])
                : pick([
                    [4, 4],
                    [3, 5],
                    [5, 3],
                  ]);
    const high = rows.reduce((a, q) => a + q.h, 0) + SHELF * (rows.length - 1);
    if (high > (plan.tall ?? 10.6)) continue;
    const beside: Row[] = [];
    if (two) {
      // the second column ends at the same height
      for (let t = 0; t < 12 && !beside.length; t++) {
        const list: Row[] = [];
        let sum = 0;
        while (sum < high - 1.4 && list.length < 5) {
          const h = pick(sideKind === 'o' ? [2, 3, 3, 4] : [2, 2, 3, 3]);
          sum += h + (list.length ? SHELF : 0);
          list.push({ k: sideKind[Math.min(sideKind.length - 1, list.length >> (sideKind === 'fo' ? 1 : 0))], h, w: [side] });
        }
        if (Math.abs(sum - high) < 0.36) beside.push(...list);
      }
      if (!beside.length) continue;
    }
    const all = [...rows, ...beside];
    const cells = all.reduce((a, q) => a + q.h * q.w.reduce((x, y) => x + y, 0), 0);
    // boxes and hampers stay lower, so they may end up a bit smaller than asked
    if (Math.abs(cells - want) > (best ? 7 : 30)) continue;
    const src = [rows, beside]
      .filter((c) => c.length)
      .map((c) => c.map((q) => q.w.map((x) => `${q.k}${x}x${q.h}`).join('+')).join('/'))
      .join('|');
    const { bays, W, H } = parseLayout(src);
    if (W > 8.7 || H > 10.9) continue;
    const homeless = theme.filter((g) => !bays.some((b) => roomFor(g, b.kind, b.w, b.h))).length;
    const kinds = new Set(all.map((q) => q.k)).size;
    const score =
      r() * 3.2 -
      Math.abs(cells - want) * 0.45 -
      Math.max(0, 47 - cellSize(W, H)) * 0.5 -
      homeless * 4 +
      kinds * 0.9 +
      Math.min(3, bays.length - all.length) * 0.4 +
      (frozen && !all.some((q) => q.k === 'f') ? -20 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = src;
    }
  }
  return best;
}

interface Put {
  good: GoodId;
  turned: boolean;
  x: number;
  y: number;
}

/** Packs one bay from the floor up. Returns null when it runs into a hole it may not leave. */
function pack(bay: Bay, r: Rand, weight: (g: GoodId) => number, holes: number, repeat: Map<GoodId, number>, bed = -1): { puts: Put[]; free: number } | null {
  const { w, h } = bay;
  // 0 free, 1 flat on top, 2 not flat, 3 stays empty
  const grid = new Uint8Array(w * h);
  for (const [x, y] of bay.tins) grid[y * w + x] = 1;
  // where Dudley wants to sleep, from his cushion up to the ceiling
  if (bed >= 0) for (let y = 0; y < h; y++) grid.fill(3, y * w + bed, y * w + bed + CUSHION);
  const puts: Put[] = [];
  const used = new Map(repeat);
  let free = 0;
  for (let i = 0; i < w * h; i++) {
    if (grid[i]) continue;
    const x = i % w;
    const y = (i / w) | 0;
    const opts: { p: Put; cells: readonly Cell[]; k: number; dead: number }[] = [];
    if (y === 0 || grid[i - w] === 1) {
      for (const g of GOOD_IDS) {
        const base = weight(g);
        if (base <= 0 || Fridge.zone(g, bay.kind)) continue;
        const d = GOODS[g];
        for (const turned of d.turn ? [false, true] : [false]) {
          const s = cellsOf(g, turned);
          if (x + s.w > w || y + s.h > h) continue;
          let ok = true;
          let dead = 0;
          for (const [cx, cy] of s.cells) {
            const j = (y + cy) * w + x + cx;
            if (grid[j]) ok = false;
            // the base needs something flat under it
            else if (cy === 0 && y > 0 && grid[j - w] !== 1) ok = false;
            if (!ok) break;
          }
          if (!ok) continue;
          if (!d.top) {
            // nothing can stand on it: whatever is above stays empty
            for (const [cx, cy] of s.cells) if (!s.cells.some((c) => c[0] === cx && c[1] === cy + 1)) for (let yy = y + cy + 1; yy < h; yy++) if (!grid[yy * w + x + cx]) dead++;
            if (free + dead > holes) continue;
          }
          opts.push({ p: { good: g, turned, x, y }, cells: s.cells, dead, k: (base * Math.pow(s.cells.length, 0.9)) / (1 + 14 * (used.get(g) ?? 0)) / (1 + dead * 1.5) });
        }
      }
    }
    if (!opts.length) {
      grid[i] = 3;
      if (++free > holes) return null;
      continue;
    }
    let t = r() * opts.reduce((n, o) => n + o.k, 0);
    const pick = opts.find((o) => (t -= o.k) <= 0) ?? opts[opts.length - 1];
    const flat = GOODS[pick.p.good].top;
    for (const [cx, cy] of pick.cells) grid[(y + cy) * w + x + cx] = flat ? 1 : 2;
    if (!flat)
      for (const [cx, cy] of pick.cells)
        for (let yy = y + cy + 1; yy < h; yy++) {
          const j = yy * w + x + cx;
          if (!grid[j]) {
            grid[j] = 3;
            free++;
          }
        }
    used.set(pick.p.good, (used.get(pick.p.good) ?? 0) + 1);
    puts.push(pick.p);
  }
  return { puts, free };
}

/**
 * @param variant which of the many ways to fill this level (see variants.ts)
 * @param sleepy a place for his cushion has to stay free (notes.ts)
 */
export function buildFridge(index: number, variant: number, sleepy = noteKind(index) === 'nap'): FridgeLevel {
  const world = Math.floor(index / PER_WORLD);
  const heat = Math.min(Math.floor(FLAT / PER_WORLD) - 1, world);
  const t = progress(index);
  const r = mulberry32(hashString(`fridge-${index}-${variant}-v5`));
  const storage = storageOf(index);
  const theme = fridgeTheme(index);
  const { bays: raw, W, H } = parseLayout(layoutFor(index, variant, theme, sleepy ? 3 : 0));
  const bays: Bay[] = raw.map((b) => ({ ...b, tins: [] }));

  // the cushion goes to one end of a shelf where a cat fits: not too low, and not all of the shelf unless it must
  const nap = (() => {
    if (!sleepy) return null;
    const q = mulberry32(hashString(`nap-${index}-${variant}`));
    const fit = bays.map((b, bay) => ({ b, bay })).filter(({ b }) => b.kind === 'shelf' && b.w >= CUSHION && (b.h === 2 || b.h === 3));
    if (!fit.length) throw new Error(`Fridge ${index + 1} has no room for a cushion`);
    // (shuffled first: a sort with chance in it would not be the same on every phone)
    const { b, bay } = shuffle(fit, q).sort((p, s) => Number(s.b.w > CUSHION) - Number(p.b.w > CUSHION) || p.b.h - s.b.h)[0];
    return { bay, x: q() < 0.5 ? 0 : b.w - CUSHION };
  })();

  // Dudley's own tins stay where they are
  const tinCount = index < 18 ? 0 : (index % 3 === 1 ? 1 : 0) + (heat >= 2 && index % 2 ? 1 : 0) + (heat >= 3 && index % 5 < 2 ? 1 : 0);
  const homes = shuffle(
    bays.filter((b, k) => b.kind === 'shelf' && b.w >= 3 && b.h >= 2 && k !== nap?.bay),
    r,
  );
  for (let k = 0; k < tinCount && k < homes.length; k++) homes[k].tins = [[Math.floor(r() * homes[k].w), 0]];

  const bed = nap ? CUSHION * bays[nap.bay].h : 0;
  const cellsTotal = bays.reduce((n, b) => n + b.w * b.h - b.tins.length, 0) - bed;
  const wantSpare = Math.max(1, Math.round(cellsTotal * airWanted(t)));

  // every level brings its own mix of what belongs in this kind of place
  const belongs = new Set<GoodId>(STORAGES[storage].goods);
  const stock = new Set(shuffle([...STORAGES[storage].goods], r).slice(0, Math.max(22, Math.round(belongs.size * 0.6))));
  const weight = (g: GoodId) => {
    if (!belongs.has(g)) return 0;
    const th = theme.filter((x) => x === g).length;
    if (th) return 7 * th;
    const d = GOODS[g];
    const n = areaOf(g);
    const step = n !== d.w * d.h;
    // single cells fill any hole: only a few of them. Odd shapes make you think.
    return (stock.has(g) ? 1 : 0.1) * (n === 1 ? lerp(0.62, 0.32, t) : step ? lerp(0.55, 1.65, Math.min(1, t * 1.8)) : 1);
  };

  // pack every bay many times over and keep the nicest: varied, on theme, and as full as this level asks
  let best: { puts: (Put & { bay: number })[]; free: number; score: number } | null = null;
  for (let attempt = 0; attempt < 40; attempt++) {
    const puts: (Put & { bay: number })[] = [];
    const repeat = new Map<GoodId, number>();
    let free = 0;
    for (let b = 0; b < bays.length; b++) {
      let res: ReturnType<typeof pack> = null;
      for (let k = 0; k < 60 && !res; k++) res = pack(bays[b], r, weight, k < 25 ? 0 : k < 45 ? 1 : 3, repeat, nap?.bay === b ? nap.x : -1);
      if (!res) {
        free = 99;
        break;
      }
      free += res.free;
      for (const p of res.puts) {
        puts.push({ ...p, bay: b });
        repeat.set(p.good, (repeat.get(p.good) ?? 0) + 1);
      }
    }
    if (free >= 99) continue;
    const kinds = new Set(puts.map((p) => p.good)).size;
    const shown = theme.filter((g) => repeat.has(g)).length;
    const most = Math.max(...repeat.values());
    const steps = puts.filter((p) => areaOf(p.good) !== GOODS[p.good].w * GOODS[p.good].h).length;
    const single = puts.filter((p) => areaOf(p.good) === 1).length;
    const score =
      shown * 3 +
      (kinds / puts.length) * 9 -
      Math.max(0, most - 2) * 3 -
      Math.abs(free - wantSpare) * 1.1 -
      Math.max(0, free - wantSpare) * 1.5 +
      Math.min(4, steps) * 0.7 -
      Math.max(0, single / puts.length - 0.2) * 12;
    if (!best || score > best.score) best = { puts, free, score };
  }
  if (!best) throw new Error(`Fridge ${index + 1} cannot be packed`);

  // leave some breathing room: take out small things nothing stands on
  const placedAt = (p: Put & { bay: number }) => cellsOf(p.good, p.turned).cells.map(([x, y]) => `${p.bay}:${p.x + x}:${p.y + y}`);
  let spare = best.free;
  while (spare < wantSpare && best.puts.length > 4) {
    const taken = new Set(best.puts.flatMap(placedAt));
    const loose = best.puts.filter(
      (p) =>
        areaOf(p.good) <= Math.min(2, wantSpare - spare) &&
        cellsOf(p.good, p.turned).cells.every(([x, y]) => {
          const up = `${p.bay}:${p.x + x}:${p.y + y + 1}`;
          return !taken.has(up) || placedAt(p).includes(up);
        }),
    );
    if (!loose.length) break;
    // rather something there is more than one of
    const count = (g: GoodId) => best!.puts.filter((p) => p.good === g).length;
    loose.sort((a, b) => count(b.good) - count(a.good) || Number(theme.includes(a.good)) - Number(theme.includes(b.good)));
    const out = loose[0];
    best.puts.splice(best.puts.indexOf(out), 1);
    spare += areaOf(out.good);
  }

  // hand everything out over the baskets, from the bottom up
  const puts = best.puts;
  const below = puts.map((p, k) => {
    const under = new Set(cellsOf(p.good, p.turned).cells.map(([x, y]) => `${p.bay}:${p.x + x}:${p.y + y - 1}`));
    return puts.map((_, q) => q).filter((q) => q !== k && placedAt(puts[q]).some((c) => under.has(c)));
  });
  const per = [7, 7.5, 8, 8.5][heat];
  const baskets = Math.max(2, Math.min(5, Math.ceil(puts.length / (per + 0.5))));
  const order: number[] = [];
  const left = new Set(puts.map((_, k) => k));
  while (left.size) {
    const ready = [...left].filter((k) => below[k].every((q) => !left.has(q)));
    const pick = ready[Math.floor(r() * ready.length)];
    left.delete(pick);
    order.push(pick);
  }
  const basketOf = new Map(order.map((k, n) => [k, Math.min(baskets - 1, Math.floor((n * baskets) / order.length))]));

  const seen = new Map<GoodId, number>();
  const things: Thing[] = puts.map((p, k) => {
    const d = GOODS[p.good];
    const first = seen.get(p.good) ?? Math.floor(r() * d.v);
    seen.set(p.good, first + 1);
    // a box arrives standing or lying, whatever way the shop put it in
    const startTurned = d.turn ? r() < 0.5 : false;
    return { good: p.good, v: first % d.v, basket: basketOf.get(k)!, startTurned };
  });
  const solution: Spot[] = puts.map((p) => ({ bay: p.bay, x: p.x, y: p.y, turned: p.turned }));
  const n = things.length;
  const level = {
    index,
    world,
    storage,
    bays,
    W,
    H,
    things,
    solution,
    baskets,
    spare: spare + bed,
    parMs: Math.round((20 + n * (7.5 + heat * 0.9)) / 5) * 5000,
    parRepacks: Math.round(n * (0.25 + 0.06 * (baskets - 1))) + 1,
  };
  return { ...level, note: noteOf(level, nap) };
}

export const FRIDGE_COUNT = levelCount('fridgedreams');
const cache = new Map<number, FridgeLevel>();
export function fridgeLevel(index: number): FridgeLevel {
  const i = Math.max(0, Math.min(FRIDGE_COUNT - 1, Math.floor(index)));
  let l = cache.get(i);
  if (!l) cache.set(i, (l = buildFridge(i, VARIANTS[i] ?? 0)));
  return l;
}
export { fridgeTheme, storageOf };
