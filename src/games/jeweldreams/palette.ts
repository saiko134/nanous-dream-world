/**
 * The jewel box: one small set of jewel colours that are easy to tell apart.
 *
 * Pictures are drawn with whatever colours suit them. Before a picture is
 * played its shades are folded into this set: look-alikes are merged, and
 * every remaining colour becomes a different jewel. So two jewels on one
 * board are never "almost the same red" — they differ clearly in colour, and
 * each jewel also has its own cut (see gemArt.ts).
 */
import type { Picture } from './types';

export type Cut = 'cushion' | 'round' | 'diamond' | 'hex' | 'emerald' | 'star' | 'trillion' | 'flower';

export interface JewelColour {
  id: string;
  hex: string;
  cut: Cut;
}

export const JEWELS: JewelColour[] = [
  { id: 'ruby', hex: '#ee1f3b', cut: 'cushion' },
  { id: 'garnet', hex: '#8f0a45', cut: 'diamond' },
  { id: 'pink', hex: '#ff57ab', cut: 'round' },
  { id: 'blush', hex: '#ffbade', cut: 'flower' },
  { id: 'orange', hex: '#ff7f11', cut: 'hex' },
  { id: 'peach', hex: '#ffcb96', cut: 'round' },
  { id: 'sun', hex: '#ffdf1c', cut: 'star' },
  { id: 'gold', hex: '#b58712', cut: 'emerald' },
  { id: 'cocoa', hex: '#6d3614', cut: 'cushion' },
  { id: 'lime', hex: '#a2e436', cut: 'round' },
  { id: 'emerald', hex: '#16a549', cut: 'emerald' },
  { id: 'forest', hex: '#0b553b', cut: 'diamond' },
  { id: 'mint', hex: '#a1f5d4', cut: 'hex' },
  { id: 'teal', hex: '#0fb0b5', cut: 'trillion' },
  { id: 'sky', hex: '#80d0ff', cut: 'cushion' },
  { id: 'sapphire', hex: '#1c69f0', cut: 'round' },
  { id: 'navy', hex: '#22308a', cut: 'star' },
  { id: 'amethyst', hex: '#8f38ea', cut: 'diamond' },
  { id: 'lilac', hex: '#c6a8ff', cut: 'trillion' },
  { id: 'pearl', hex: '#ffffff', cut: 'cushion' },
  { id: 'silver', hex: '#a2a9b6', cut: 'hex' },
  { id: 'onyx', hex: '#28203a', cut: 'emerald' },
];
const BY_HEX = new Map(JEWELS.map((j) => [j.hex, j]));
export const jewelOf = (hex: string) => BY_HEX.get(hex);

/* ---------------- colour distance (OKLab) ---------------- */

export type Lab = [number, number, number];

export function oklab(hex: string): Lab {
  const v = parseInt(hex.slice(1), 16);
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const r = lin((v >> 16) & 255);
  const g = lin((v >> 8) & 255);
  const b = lin(v & 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

/** Perceived difference between two colours; hue counts a little more than lightness. */
export function labDist(a: Lab, b: Lab) {
  return Math.hypot((a[0] - b[0]) * 0.9, (a[1] - b[1]) * 1.25, (a[2] - b[2]) * 1.25);
}

export const colourDist = (a: string, b: string) => labDist(oklab(a), oklab(b));

const LABS = JEWELS.map((j) => oklab(j.hex));

/* ---------------- folding a picture into the jewel box ---------------- */

/** shades closer than this are the same jewel */
const SAME = 0.05;
/** two jewels in one picture should be at least this far apart when there is a choice */
const APART = 0.16;

const jewelDist = JEWELS.map((_, i) => JEWELS.map((__, j) => labDist(LABS[i], LABS[j])));

/**
 * Give every colour of a picture its own, clearly different jewel. At most
 * `max` colours stay; look-alike shades are merged first.
 */
export function toJewels(pic: Picture, max: number): Picture {
  const count = new Array(pic.palette.length).fill(0);
  for (const c of pic.cells) if (c >= 0) count[c]++;
  interface Cluster {
    members: number[];
    n: number;
    lab: Lab;
  }
  let cl: Cluster[] = pic.palette.map((hex, i) => ({ members: [i], n: count[i], lab: oklab(hex) })).filter((k) => k.n > 0);
  const merge = (i: number, j: number) => {
    const a = cl[i];
    const b = cl[j];
    // the bigger one sets the tone
    const wa = Math.pow(a.n, 1.3);
    const wb = Math.pow(b.n, 1.3);
    const lab = a.lab.map((v, k) => (v * wa + b.lab[k] * wb) / (wa + wb)) as Lab;
    cl = cl.filter((_, k) => k !== i && k !== j);
    cl.push({ members: [...a.members, ...b.members], n: a.n + b.n, lab });
  };
  while (cl.length > 3) {
    let best = Infinity;
    let bi = -1;
    let bj = -1;
    for (let i = 0; i < cl.length; i++)
      for (let j = i + 1; j < cl.length; j++) {
        // when there are too many colours, tiny specks give way sooner than whole areas
        const small = Math.min(cl[i].n, cl[j].n);
        const d = labDist(cl[i].lab, cl[j].lab) * (cl.length > max ? Math.pow(small, 0.22) : 1);
        if (d < best) {
          best = d;
          bi = i;
          bj = j;
        }
      }
    if (cl.length <= max && labDist(cl[bi].lab, cl[bj].lab) >= SAME) break;
    merge(bi, bj);
  }

  // every cluster gets its own jewel, as close to the drawn colour as possible
  cl.sort((a, b) => b.n - a.n);
  const pick: number[] = [];
  const cost = (i: number, j: number) => {
    let c = labDist(cl[i].lab, LABS[j]) ** 2;
    // near neighbours in the jewel box are not used side by side
    for (let k = 0; k < pick.length; k++) if (k !== i && pick[k] !== j) c += Math.max(0, APART - jewelDist[j][pick[k]]) * 0.22;
    return c * Math.sqrt(cl[i].n);
  };
  const total = () => pick.reduce((n, j, i) => n + cost(i, j), 0);
  cl.forEach((_, i) => {
    let bj = -1;
    let bd = Infinity;
    for (let j = 0; j < JEWELS.length; j++) {
      if (pick.includes(j)) continue;
      const d = cost(i, j);
      if (d < bd) {
        bd = d;
        bj = j;
      }
    }
    pick.push(bj);
  });
  for (let again = true, guard = 0; again && guard < 40; guard++) {
    again = false;
    for (let i = 0; i < cl.length; i++)
      for (let j = 0; j < JEWELS.length; j++) {
        if (pick[i] === j) continue;
        const before = total();
        const old = pick[i];
        const other = pick.indexOf(j);
        pick[i] = j;
        if (other >= 0) pick[other] = old;
        if (total() < before - 1e-9) again = true;
        else {
          pick[i] = old;
          if (other >= 0) pick[other] = j;
        }
      }
  }

  const map = new Array(pic.palette.length).fill(-1);
  cl.forEach((k, i) => k.members.forEach((m) => (map[m] = i)));
  return { name: pic.name, w: pic.w, h: pic.h, palette: pick.map((j) => JEWELS[j].hex), cells: Int16Array.from(pic.cells, (c) => (c < 0 ? -1 : map[c])) };
}

/* ---------------- backdrops ---------------- */

type Pattern = 'rays' | 'stripes' | 'dots' | 'rings' | 'check' | 'hills' | 'waves' | 'quilt';
const PATTERNS: Pattern[] = ['rays', 'dots', 'hills', 'stripes', 'rings', 'quilt', 'waves', 'check'];

/** jewels that look good next to each other behind a motif: [field, second, accent] */
const SETS: [string, string, string][] = [
  ['sky', 'mint', 'pearl'],
  ['mint', 'teal', 'sun'],
  ['lilac', 'blush', 'pearl'],
  ['sky', 'sapphire', 'sun'],
  ['blush', 'peach', 'ruby'],
  ['peach', 'sun', 'orange'],
  ['lilac', 'amethyst', 'sun'],
  ['lime', 'emerald', 'sun'],
  ['teal', 'sapphire', 'pearl'],
  ['navy', 'amethyst', 'sun'],
  ['sun', 'orange', 'pearl'],
  ['mint', 'lime', 'pink'],
  ['pink', 'garnet', 'blush'],
  ['sapphire', 'navy', 'sky'],
];

/**
 * Pictures with empty space around the motif get a patterned backdrop, so
 * the whole board is filled and there are plenty of colours to organise.
 */
export function addBackdrop(pic: Picture, seed: number, margin = 1): Picture {
  // the screen is taller than wide: wide pictures get their extra rows above and below
  const mx = pic.w >= pic.h ? 0 : margin;
  const my = pic.w >= pic.h ? margin * 2 : margin;
  const W = pic.w + mx * 2;
  const H = pic.h + my * 2;
  const cells = new Int16Array(W * H).fill(-1);
  for (let y = 0; y < pic.h; y++) for (let x = 0; x < pic.w; x++) cells[(y + my) * W + x + mx] = pic.cells[y * pic.w + x];
  const motif = Uint8Array.from(cells, (c) => (c >= 0 ? 1 : 0));
  const touch = new Array(pic.palette.length).fill(0);
  let edge = 0;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = cells[y * W + x];
      if (c < 0) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < W && ny < H && cells[ny * W + nx] < 0) {
          touch[c]++;
          edge++;
        }
      }
    }
  const hexOf = (id: string) => JEWELS.find((j) => j.id === id)!.hex;
  // the field must differ from everything on the motif's outline
  let set = SETS[0];
  let bs = -Infinity;
  SETS.forEach((s, k) => {
    const [a, b, c] = s.map(hexOf);
    let v = ((k * 5 + seed * 3) % SETS.length) * 0.016;
    pic.palette.forEach((p, i) => {
      const share = touch[i] / Math.max(1, edge);
      const da = colourDist(a, p);
      const db = colourDist(b, p);
      v += share * (Math.min(da, 0.3) + Math.min(db, 0.26) * 0.8);
      if (share > 0.08) v -= Math.max(0, 0.2 - da) * 3 + Math.max(0, 0.16 - db) * 2;
      if (p === a) v -= 0.5;
      if (p === b) v -= 0.3;
      if (p === c) v -= 0.05;
    });
    if (v > bs) {
      bs = v;
      set = s;
    }
  });
  const [A, B, C] = set.map(hexOf);
  const palette = [...pic.palette];
  const idx = (hex: string) => {
    let k = palette.indexOf(hex);
    if (k < 0) {
      k = palette.length;
      palette.push(hex);
    }
    return k;
  };
  const a = idx(A);
  const b = idx(B);
  const c = idx(C);
  const pat = PATTERNS[seed % PATTERNS.length];
  const cx = W / 2;
  const cy = H / 2;
  const pick = (x: number, y: number): number => {
    const X = x + 0.5;
    const Y = y + 0.5;
    switch (pat) {
      case 'rays': {
        const an = Math.atan2(Y - cy, X - cx) / (Math.PI * 2) + 1;
        return Math.floor(an * 14 + 0.25) % 2 ? b : a;
      }
      case 'stripes':
        return Math.floor((x + y) / 3) % 4 === 3 ? c : Math.floor((x + y) / 3) % 2 ? b : a;
      case 'dots': {
        const gx = x % 5;
        const gy = (y + (Math.floor(x / 5) % 2) * 2) % 4;
        if (gx >= 1 && gx <= 2 && gy >= 1 && gy <= 2) return (Math.floor(x / 5) + Math.floor(y / 4)) % 2 ? c : b;
        return a;
      }
      case 'rings': {
        const d = Math.hypot((X - cx) / W, (Y - cy) / H) * 2;
        return d > 1.12 ? c : Math.floor(d * 5) % 2 ? b : a;
      }
      case 'check': {
        const u = Math.floor(x / 3) % 2;
        const v = Math.floor(y / 3) % 2;
        return u && v ? b : u || v ? a : c;
      }
      case 'hills': {
        const hill = H * 0.7 + Math.sin(X * (6.2 / W) + seed) * H * 0.07;
        if (Y > hill) return Y > hill + H * 0.17 ? c : b;
        return a;
      }
      case 'waves': {
        const k = Math.floor((Y + Math.sin(X * 0.75) * 1.1 + 20) / 2.6) % 3;
        return k === 0 ? a : k === 1 ? b : c;
      }
      case 'quilt': {
        const m = Math.abs((X % 8) - 4) + Math.abs((Y % 8) - 4);
        return m < 1.8 ? c : m < 4 ? b : a;
      }
    }
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (cells[y * W + x] < 0) cells[y * W + x] = pick(x, y);
  return compact({ name: pic.name, w: W, h: H, palette, cells, motif });
}

/* ---------------- balance: no colour takes over the board ---------------- */

/** the shade a jewel gets where a large area turns away from the light, best first */
const SHADES: Record<string, string[]> = {
  ruby: ['garnet', 'pink', 'orange'],
  garnet: ['ruby', 'amethyst', 'cocoa'],
  pink: ['garnet', 'ruby', 'amethyst', 'blush'],
  blush: ['pink', 'lilac', 'peach'],
  orange: ['ruby', 'cocoa', 'sun', 'gold'],
  peach: ['orange', 'gold', 'blush', 'cocoa'],
  sun: ['orange', 'gold', 'peach'],
  gold: ['cocoa', 'orange', 'sun'],
  cocoa: ['gold', 'garnet', 'orange', 'onyx'],
  lime: ['emerald', 'forest', 'sun'],
  emerald: ['forest', 'lime', 'teal'],
  forest: ['emerald', 'teal', 'navy'],
  mint: ['teal', 'sky', 'emerald', 'lime'],
  teal: ['sapphire', 'forest', 'mint'],
  sky: ['sapphire', 'teal', 'lilac', 'mint'],
  sapphire: ['navy', 'sky', 'teal', 'amethyst'],
  navy: ['sapphire', 'amethyst', 'teal'],
  amethyst: ['navy', 'lilac', 'pink'],
  lilac: ['amethyst', 'pink', 'sky', 'blush'],
  pearl: ['silver', 'sky', 'blush', 'lilac', 'peach'],
  silver: ['navy', 'lilac', 'sky', 'sapphire'],
  onyx: ['amethyst', 'navy', 'sapphire', 'silver'],
};

/**
 * Large areas of one jewel are divided in a lit and a shaded part, so every
 * board has plenty of clearly different colours and no colour is one big lake.
 */
export function balance(pic: Picture, share = 0.24): Picture {
  const palette = [...pic.palette];
  const cells = pic.cells.slice();
  const n = cells.reduce((k, c) => k + (c >= 0 ? 1 : 0), 0);
  const cx = pic.w / 2;
  const cy = pic.h / 2;
  for (let guard = 0; guard < 8; guard++) {
    const count = new Array(palette.length).fill(0);
    for (const c of cells) if (c >= 0) count[c]++;
    const c = count.indexOf(Math.max(...count));
    if (count[c] / n <= share) break;
    const options = (SHADES[jewelOf(palette[c])?.id ?? ''] ?? []).map((id) => JEWELS.find((j) => j.id === id)!.hex);
    let pick = '';
    let bs = -Infinity;
    options.concat(JEWELS.map((j) => j.hex)).forEach((hex, k) => {
      if (palette.includes(hex)) return;
      const apart = Math.min(...palette.map((p) => colourDist(p, hex)));
      const v = Math.min(apart, 0.2) * 5 - (k < options.length ? k * 0.12 : 1.2) - Math.max(0, colourDist(hex, palette[c]) - 0.3);
      if (v > bs) {
        bs = v;
        pick = hex;
      }
    });
    if (!pick) break;
    const mine: { p: number; v: number }[] = [];
    let back = 0;
    cells.forEach((k, p) => {
      if (k !== c) return;
      if (pic.motif && !pic.motif[p]) back++;
      mine.push({ p, v: 0 });
    });
    const behind = back > mine.length / 2;
    for (const m of mine) {
      const x = m.p % pic.w;
      const y = Math.floor(m.p / pic.w);
      // behind the motif a glow fades outwards; a motif is lit from the top left
      m.v = behind ? Math.hypot((x + 0.5 - cx) / pic.w, (y + 0.5 - cy) / pic.h) * 40 : x * 0.55 + y + Math.sin(x * 0.9) * 0.6;
    }
    mine.sort((a, b) => b.v - a.v || a.p - b.p);
    // enough to bring the big one down, but always a proper area of its own
    const take = Math.min(Math.round(mine.length * 0.5), Math.max(Math.ceil(mine.length - share * n), Math.round(mine.length * 0.36)));
    const id = palette.length;
    palette.push(pick);
    for (let k = 0; k < take; k++) cells[mine[k].p] = id;
  }
  return { ...pic, palette, cells };
}

/** Drop palette entries no cell uses. */
export function compact(pic: Picture): Picture {
  const used = pic.palette.map((_, i) => pic.cells.includes(i));
  const map = new Array(pic.palette.length).fill(-1);
  const palette: string[] = [];
  used.forEach((u, i) => {
    if (u) {
      map[i] = palette.length;
      palette.push(pic.palette[i]);
    }
  });
  return { ...pic, palette, cells: Int16Array.from(pic.cells, (c) => (c < 0 ? -1 : map[c])) };
}