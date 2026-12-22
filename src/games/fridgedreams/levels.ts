/**
 * Fridge Dreams — 125 fridges.
 *
 * Each level is packed first and unpacked afterwards: the generator fills every
 * bay with groceries that really stand there, hands them out over the baskets
 * from the bottom up, and that packing is the proof that the level can be done
 * without moving anything twice. Everything follows from the level number, so a
 * level is the same on every phone.
 */
import { GOODS, GOOD_IDS, areaOf, cellsOf, type Cell, type GoodId } from './goods';
import { Fridge, type Bay, type BayKind, type FridgeLevel, type Spot, type Thing } from './logic';
import { PER_WORLD, WORLD_COUNT } from '../../config/games';
import { hashString, mulberry32, shuffle, type Rand } from '../../core/util';

/** thickness of a shelf and of a divider, in cells */
export const SHELF = 0.3;
export const DIVIDER = 0.22;

/**
 * Fridge layouts. Columns are split by "|", shelves (top to bottom) by "/",
 * bays next to each other by "+". s = shelf, d = crisper drawer, f = freezer,
 * o = door rack; "4x2" = four cells wide, two high.
 */
const LAYOUTS: string[][] = [
  // First Groceries
  ['s4x1/s4x2', 's4x2/s4x2', 's5x1/s5x2', 's4x2/s4x3', 's5x2/s5x2', 's4x2/s4x1/s4x2', 's5x2/s5x3', 's5x1/s5x2/s5x2', 's5x2/s3x2+s2x2/s5x1', 's5x2/s5x2/s5x2', 's5x3/s5x2/s5x2'],
  // Market Day: the crisper drawer and narrow bays
  [
    's5x2/s5x2/d5x1', 's5x3/s5x2/d5x1', 's5x2/s5x2/d5x2', 's3x3+s2x3/s5x2/d5x1', 's4x2/s4x3/d4x2|o1x3/o1x4', 's5x3/s3x2+s2x2/d5x2', 's6x2/s6x2/d3x2+d3x2',
    's4x3/s4x2/d4x2|o2x3/o2x4', 's6x3/s4x2+s2x2/d6x2', 's6x2/s6x3/d3x2+d3x2',
  ],
  // Party Time: the freezer
  [
    'f5x1/s5x3/s5x2', 'f5x2/s5x2/s5x3', 'f5x2/s5x3/d5x2', 'f6x1/s6x3/s6x2/d6x1', 's4x3/s4x2/s4x2|f2x3/f2x4', 'f6x2/s4x3+s2x3/s6x2', 's4x2/s4x3/d4x2|f2x2/f2x2/f2x2',
    'f6x2/s6x3/s6x2/d6x1', 'f3x2+f3x2/s6x3/s6x3', 'f6x2/s6x3/s3x2+s3x2/d6x1',
  ],
  // World Kitchen: every fridge is different
  [
    'f2x2/f2x3/f2x2|s4x3/s4x2/d4x2', 's5x2/s2x3+s3x3/d5x2|o1x3/o1x4', 'f6x2/s2x3+s4x3/s6x2/d6x1', 's4x3/s2x2+s2x2/s4x3|f2x3/f2x2/f2x2', 'f3x2/f3x2/f3x3|s4x3/s4x2/d4x2', 's5x3/s3x2+s2x2/d5x2|f2x4/f2x3',
    'f7x2/s4x3+s3x3/s7x2/d7x1', 's5x2/s5x3/s2x3+s3x3|o2x4/o2x4', 'f2x3/f2x3/f2x2|s5x3/s2x3+s3x3/d5x2', 's4x3/s4x3/d4x2|f3x3/f3x3/f3x2',
  ],
  // Nanou's Feast: the double fridges
  [
    'f3x2/f3x3/f3x2|s4x3/s4x2/d4x2', 's4x3/s4x3/d4x2|f3x3/f3x2/f3x2', 'f7x2/s4x3+s3x3/s3x3+s4x3', 's5x3/s5x2/d5x2|f3x3/f3x2/f3x2', 'f3x3/f3x3/f3x2|s5x3/s3x3+s2x3/d5x2', 'f8x2/s5x3+s3x3/s3x2+s5x2/d4x2+d4x2',
    's5x3/s2x3+s3x3/d5x2|f3x3/f3x2/f3x3', 'f8x2/s4x3+s4x3/s8x2/d4x2+d4x2', 's5x4/s3x3+s2x3/d5x2|f3x3/f3x3/f3x3', 'f8x2/s5x3+s3x3/s4x3+s4x3/d8x2',
  ],
];

/** what each level is about: these groceries turn up first */
const THEMES: string[] = [
  /* First Groceries */
  'milk butter jam', 'eggs butter milk jam', 'apple orange berries', 'juice orange bottle', 'sandwich apple soda',
  'yoghurt pudding', 'eggs butter bacon', 'cheeseSlices butter cheese', 'bottle berries cupcake', 'tomato lettuce pickles',
  'berries yoghurt', 'butter jam honey', 'bananas milk', 'tomato pickles pot', 'eggs milk honey',
  'soda yoghurt sandwich', 'apple juice honey', 'tomato mushrooms corn', 'sandwich berries bottle', 'bananas berries yoghurt',
  'jam butter cheeseSlices honey', 'milk berries pudding', 'bacon eggs tomato', 'chocolate soda pudding', 'milk eggs yoghurt juice',
  /* Market Day */
  'apple tomato eggs corn', 'butter eggs honey croissants', 'fish tin fish', 'orange bottle juice', 'tomato ketchup tin',
  'lettuce celery cucumber', 'honey jam yoghurt', 'cheese cheeseSlices', 'mushrooms butter eggs', 'pumpkin carrots pot',
  'melon berries bottle', 'croissants baguette butter', 'pickles tin baguette cheese', 'tomato pickles corn', 'corn butter lettuce',
  'carrots celery mushrooms', 'berries yoghurt cupcake', 'celery tomato cheese', 'bacon sandwich pickles', 'berries juice cheese',
  'pickles jam', 'milk cheese butter yoghurt', 'apple orange pineapple', 'pot carrots celery', 'melon eggs lettuce cheese',
  /* Party Time */
  'cake cupcake icecup cola', 'chocolate cola icepops', 'pizza frozenPizza cola', 'icecup gelato berries pudding', 'melon bottle icepops',
  'tomato ketchup cheese corn', 'cupcake cake icecup', 'soda sixpack cola gelato', 'cheese pickles wine', 'ketchup corn chicken iceCubes',
  'chocolate pizza icecup', 'icepops icepops iceCubes', 'cupcake pudding gelato', 'ketchup cheeseSlices cola frozenPizza', 'bottle pineapple iceCubes orange',
  'soda chocolate sandwich icecup', 'cheese chocolate berries', 'sandwich melon jug icepops', 'chocolate berries tierCake', 'wine macarons iceCubes',
  'soda chocolate icepops', 'cupcake macarons gelato', 'croissants juice eggs icecup', 'pizza pudding fishFingers', 'tierCake sixpack iceCake jug',
  /* World Kitchen */
  'sushi fish bottle', 'pot tomato cheese baguette', 'pot corn pickles', 'bento peas sushi', 'bacon cheese wine',
  'pot eggs celery', 'tomato cucumber cheese', 'croissants jam butter', 'bento pot peas', 'yoghurt juice bottle',
  'bento sushi', 'pickles bacon cucumber', 'pickles lettuce pot', 'chocolate toaster', 'fish sushi cucumber',
  'cheese milk butter', 'toaster honey milk', 'gelato icecup', 'fish pot tomato', 'bottle teapot pudding',
  'fishFingers fish ketchup', 'cucumber tomato sandwich', 'toaster honey berries', 'ketchup pickles pumpkin', 'bento cheese sushi fruitBowl',
  /* Nanou's Feast */
  'eggs croissants teapot toaster', 'berries tierCake iceCake', 'sixpack crate honey', 'teapot macarons tierCake', 'dessert pudding cupcake',
  'chicken wine iceCubes', 'jug wine bottle', 'chicken wine cheese', 'teapot croissants fruitBowl', 'fish wine feast',
  'macarons dessert gelato', 'feast wine iceCake', 'chicken pot feast', 'iceCake iceCubes gelato', 'melon jug icepops',
  'chocolate dessert mushrooms', 'fish tin milk peas', 'croissants cake toaster', 'pickles honey teapot', 'teapot sandwich lettuce',
  'feast chicken crate', 'pizza chocolate frozenPizza cake', 'tierCake wine dessert', 'crate bento fruitBowl', 'feast tierCake chicken jug iceCake',
];

/** from which level (0-based) a kind of thing may turn up without being asked for */
const FROM: Partial<Record<GoodId, number>> = {
  juice: 3, bottle: 3, pickles: 9, chocolate: 14, bananas: 12, cheese: 16, cupcake: 8, honey: 5, tin: 20, ketchup: 22, lunchbox: 10, sushi: 30, fish: 27, mushrooms: 17, bacon: 6, sandwich: 4,
  corn: 17, pineapple: 30, celery: 30, cucumber: 30, carrots: 25, croissants: 26, baguette: 36, cola: 40, wine: 58, macarons: 62, pizza: 45,
  melon: 35, lettuce: 30, pumpkin: 34, pot: 38, bento: 75, cake: 50, chicken: 59, sixpack: 57, jug: 67, crate: 80, fruitBowl: 90, feast: 100, tierCake: 68, toaster: 88, dessert: 100, teapot: 78,
};
const ALWAYS_LATE: GoodId[] = ['iceCake', 'frozenPizza'];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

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

interface Put {
  good: GoodId;
  turned: boolean;
  x: number;
  y: number;
}

/** Packs one bay from the floor up. Returns null when it runs into a hole it may not leave. */
function pack(bay: Bay, r: Rand, weight: (g: GoodId) => number, holes: number, repeat: Map<GoodId, number>): { puts: Put[]; free: number } | null {
  const { w, h } = bay;
  // 0 free, 1 flat on top, 2 not flat, 3 stays empty
  const grid = new Uint8Array(w * h);
  for (const [x, y] of bay.tins) grid[y * w + x] = 1;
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
          opts.push({ p: { good: g, turned, x, y }, cells: s.cells, dead, k: (base * Math.pow(s.cells.length, 0.75)) / (1 + 1.6 * (used.get(g) ?? 0)) / (1 + dead * 1.5) });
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

function build(index: number): FridgeLevel {
  const world = Math.min(WORLD_COUNT - 1, Math.floor(index / PER_WORLD));
  const i = index % PER_WORLD;
  const t = i / (PER_WORLD - 1);
  const r = mulberry32(hashString(`fridge-${index}-v3`));
  const list = LAYOUTS[world];
  // bigger layouts later on, with a little back and forth so neighbours differ
  const wob = i === 0 || i === PER_WORLD - 1 ? 0 : i % 3 === 1 ? 1 : i % 3 === 2 ? -0.6 : 0.2;
  const li = Math.max(0, Math.min(list.length - 1, Math.round(t * (list.length - 1) + wob)));
  const { bays: raw, W, H } = parseLayout(list[li]);
  const bays: Bay[] = raw.map((b) => ({ ...b, tins: [] }));

  // the cat's own tins stay where they are
  const tinCount = world === 1 && i >= 10 ? 1 : world === 3 ? 1 + (i % 2) + (i > 14 ? 1 : 0) : world === 4 ? 1 + (i % 3) : 0;
  const homes = shuffle(
    bays.filter((b) => b.kind === 'shelf' && b.w >= 3 && b.h >= 2),
    r,
  );
  for (let k = 0; k < tinCount && k < homes.length; k++) homes[k].tins = [[Math.floor(r() * homes[k].w), 0]];

  const cellsTotal = bays.reduce((n, b) => n + b.w * b.h - b.tins.length, 0);
  const theme = (THEMES[index] ?? '').split(' ') as GoodId[];
  const wantSpare = Math.round(cellsTotal * lerp([0.2, 0.13, 0.1, 0.08, 0.05][world], [0.12, 0.09, 0.07, 0.04, 0.0][world], t));

  const weight = (g: GoodId) => {
    const th = theme.filter((x) => x === g).length;
    if (th) return 9 * th;
    if (GOODS[g].cold) return ALWAYS_LATE.includes(g) ? (index >= 60 ? 1 : 0) : 1.4;
    const from = FROM[g] ?? 0;
    if (index < from) return 0;
    // small things step back a little once there are enough others
    return areaOf(g) === 1 ? lerp(1, 0.55, Math.min(1, index / 40)) : 1;
  };

  // pack every bay many times over and keep the nicest: varied, on theme, and as full as this level asks
  let best: { puts: (Put & { bay: number })[]; free: number; score: number } | null = null;
  for (let attempt = 0; attempt < 46; attempt++) {
    const puts: (Put & { bay: number })[] = [];
    const repeat = new Map<GoodId, number>();
    let free = 0;
    for (let b = 0; b < bays.length; b++) {
      let res: ReturnType<typeof pack> = null;
      for (let k = 0; k < 60 && !res; k++) res = pack(bays[b], r, weight, k < 25 ? 0 : k < 45 ? 1 : 3, repeat);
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
    const score = shown * 3 + (kinds / puts.length) * 9 - Math.max(0, most - 3) * 1.5 - Math.abs(free - wantSpare) * 1.1 - Math.max(0, free - wantSpare) * 1.5 + Math.min(2, steps) * (world ? 0.8 : 0);
    if (!best || score > best.score) best = { puts, free, score };
  }
  if (!best) throw new Error(`Fridge ${index + 1} cannot be packed`);

  // leave some breathing room: take out small things nothing stands on
  const placedAt = (p: Put & { bay: number }) => cellsOf(p.good, p.turned).cells.map(([x, y]) => `${p.bay}:${p.x + x}:${p.y + y}`);
  let spare = best.free;
  while (spare < wantSpare && best.puts.length > 4) {
    const taken = new Set(best.puts.flatMap(placedAt));
    const loose = best.puts.filter((p) => areaOf(p.good) <= Math.min(2, wantSpare - spare) && cellsOf(p.good, p.turned).cells.every(([x, y]) => {
      const up = `${p.bay}:${p.x + x}:${p.y + y + 1}`;
      return !taken.has(up) || placedAt(p).includes(up);
    }));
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
  const per = [7, 7, 8, 8, 9][world];
  const baskets = Math.max(1, Math.min(5, Math.ceil(puts.length / per)));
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
    // boxes start to arrive lying down in the second world
    const startTurned = d.turn && index >= 28 ? r() < 0.5 : d.turn ? p.turned : false;
    return { good: p.good, v: first % d.v, basket: basketOf.get(k)!, startTurned };
  });
  const solution: Spot[] = puts.map((p) => ({ bay: p.bay, x: p.x, y: p.y, turned: p.turned }));
  const n = things.length;
  return {
    index,
    world,
    bays,
    W,
    H,
    things,
    solution,
    baskets,
    spare,
    parMs: Math.round((12 + n * (5 + world * 0.6)) / 5) * 5000,
    parRepacks: baskets === 1 ? Math.max(1, Math.round(n * 0.12)) : Math.round(n * (0.12 + 0.05 * (baskets - 1))) + 1,
  };
}

export const FRIDGE_COUNT = PER_WORLD * WORLD_COUNT;
const cache = new Map<number, FridgeLevel>();
export function fridgeLevel(index: number): FridgeLevel {
  const i = Math.max(0, Math.min(FRIDGE_COUNT - 1, Math.floor(index)));
  let l = cache.get(i);
  if (!l) cache.set(i, (l = build(i)));
  return l;
}
export const fridgeTheme = (index: number) => (THEMES[index] ?? '').split(' ') as GoodId[];
