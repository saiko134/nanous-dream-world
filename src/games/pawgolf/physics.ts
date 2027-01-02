/**
 * Dudley Golf: how a ball of wool rolls. No pictures here, only numbers, so a
 * course can be played a thousand times a second by the tests.
 *
 * A course is a piece of land seen from above (soft shapes melted together)
 * with a height everywhere. Its edge is one smooth line: the same line is the
 * cushion you see and the wall the ball bounces off. Always the same small
 * steps in time, so the same shot always gives the same result.
 */
export type P = readonly [x: number, z: number];

export type Shape =
  /** a thick line with round ends */
  | { kind: 'pill'; a: P; b: P; r: number }
  /** a box with round corners, turned by `turn` */
  | { kind: 'box'; at: P; w: number; d: number; r: number; turn?: number }
  /** a part of a ring: from one angle to another (0 = to the right, a quarter turn = away from you) */
  | { kind: 'arc'; at: P; R: number; r: number; from: number; to: number };

export type Mover =
  /** a hand that turns around a point: so far to the front, and so far to the back */
  | { kind: 'spin'; at: P; half: number; tail?: number; speed: number; phase?: number }
  /** something that goes to and fro; `half` = half its length, across its way */
  | { kind: 'roll'; a: P; b: P; half: number; time: number; phase?: number; r?: number }
  /** something long that drives from a to b, and then comes out at a again */
  | { kind: 'ride'; a: P; b: P; half: number; time: number; phase?: number; r?: number };

export interface Thimble {
  in: P;
  out: P;
  /** the way it comes out, and how fast after a normal push */
  angle: number;
  speed: number;
  /** a cannon: always just as hard, and high through the air */
  up?: number;
}

export interface CourseDef {
  name: string;
  /** one short line before the first shot */
  tip: string;
  par: number;
  tee: P;
  hole: P;
  fish: P;
  /** where Dudley sits */
  cat: P;
  /** how deep it is next to the land */
  floor: number;
  land: Shape[];
  /** taken out of the land again: an island with a wall around it */
  cut?: Shape[];
  /** boxes (x0, z0, x1, z1) in which the edge has no wall */
  open?: readonly (readonly [number, number, number, number])[];
  height?: (x: number, z: number) => number;
  buttons?: readonly (readonly [x: number, z: number, r?: number])[];
  spools?: readonly (readonly [x: number, z: number, r?: number])[];
  movers?: Mover[];
  /** ribbons that pull the ball along: middle, width, length, angle */
  ribbons?: readonly {
    at: P;
    w: number;
    d: number;
    angle: number;
    pull?: number;
    /** it pulls until the ball goes this fast */
    top?: number;
    /** and holds back what is faster, and keeps it in the middle: everybody leaves it the same way */
    even?: boolean;
    /** a belt that only takes things along */
    belt?: boolean;
  }[];
  thimbles?: Thimble[];
  /** water or mud that slows it down */
  rugs?: Shape[];
  /** ice: it hardly slows down at all */
  ice?: Shape[];
  /** things that fall over and are gone; `keep` = how much speed is left */
  pins?: readonly (readonly [x: number, z: number, r?: number, keep?: number])[];
  /** throws the ball up, and wherever it was touched, always down at `to` */
  jumps?: readonly { at: P; r: number; up: number; to: P }[];
  /** air (or water) that pushes a ball that rolls */
  wind?: readonly { at: P; w: number; d: number; angle: number; push: number }[];
  /** a part of the floor that turns, and the ball with it */
  discs?: readonly { at: P; r: number; speed: number }[];
  /** closed until the ball has rolled over the plate */
  gate?: { bars: readonly (readonly [P, P])[]; key: P };
}

export const DT = 1 / 240;
/** the ball, and the basket it has to go into */
export const BALL = 0.2;
export const HOLE = 0.37;
export const MAX_SPEED = 17;
const G = 12;
const ROLL = 1.9;
const DRAG = 0.8;
const WALL = 0.8;
/** faster than this and it skips over the basket */
const TOO_FAST = 7.2;
const BUTTON = 0.34;
const SPOOL = 0.3;
const FISH = 0.44;
const THIMBLE = 0.36;
const PIN = 0.14;
const PLATE = 0.42;
const BAR = 0.1;
/** how high the wall along the edge is, for a ball in the air */
const RIM = 0.25;
const UNDER = 0.62;
/** how round the corners are where two shapes meet */
const MELT = 0.5;
export const SIZES = { pin: PIN, plate: PLATE, button: BUTTON, spool: SPOOL, thimble: THIMBLE, needle: 0.1, reel: 0.24 };

/* ---------------- shapes ---------------- */

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

export function away(s: Shape, x: number, z: number): number {
  if (s.kind === 'pill') {
    const bx = s.b[0] - s.a[0];
    const bz = s.b[1] - s.a[1];
    const px = x - s.a[0];
    const pz = z - s.a[1];
    const t = clamp((px * bx + pz * bz) / (bx * bx + bz * bz || 1), 0, 1);
    return Math.hypot(px - bx * t, pz - bz * t) - s.r;
  }
  if (s.kind === 'box') {
    const c = Math.cos(s.turn ?? 0);
    const n = Math.sin(s.turn ?? 0);
    const px = x - s.at[0];
    const pz = z - s.at[1];
    const qx = Math.abs(c * px + n * pz) - s.w / 2 + s.r;
    const qz = Math.abs(-n * px + c * pz) - s.d / 2 + s.r;
    return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - s.r;
  }
  const px = x - s.at[0];
  const pz = -(z - s.at[1]);
  let a = Math.atan2(pz, px);
  while (a < s.from) a += Math.PI * 2;
  while (a > s.from + Math.PI * 2) a -= Math.PI * 2;
  if (a <= s.to) return Math.abs(Math.hypot(px, pz) - s.R) - s.r;
  const end = (q: number) => Math.hypot(px - Math.cos(q) * s.R, pz - Math.sin(q) * s.R);
  return Math.min(end(s.from), end(s.to)) - s.r;
}
/** two shapes melted together */
const melt = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

/* ---------------- the course, worked out ---------------- */

export interface EdgePoint {
  x: number;
  z: number;
  /** points to the land */
  nx: number;
  nz: number;
  /** no wall here */
  open: boolean;
}
export interface Course {
  def: CourseDef;
  /** below 0: on the land */
  field: (x: number, z: number) => number;
  height: (x: number, z: number) => number;
  loops: EdgePoint[][];
  box: { x0: number; z0: number; x1: number; z1: number };
  walls: Map<number, [EdgePoint, EdgePoint][]>;
}

const CELL = 0.5;
const key = (i: number, j: number) => (i + 200) * 1000 + j + 200;

export function build(def: CourseDef): Course {
  const field = (x: number, z: number) => {
    let d = 1e9;
    for (const s of def.land) d = d > 1e8 ? away(s, x, z) : melt(d, away(s, x, z), MELT);
    for (const s of def.cut ?? []) d = -melt(-d, away(s, x, z), 0.2);
    return d;
  };
  const height = def.height ?? (() => 0);
  const box = { x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9 };
  for (const s of def.land) {
    const at: P[] = s.kind === 'pill' ? [s.a, s.b] : [s.at];
    const r = s.kind === 'pill' ? s.r : s.kind === 'box' ? Math.hypot(s.w, s.d) / 2 : s.R + s.r;
    for (const [x, z] of at) {
      box.x0 = Math.min(box.x0, x - r);
      box.x1 = Math.max(box.x1, x + r);
      box.z0 = Math.min(box.z0, z - r);
      box.z1 = Math.max(box.z1, z + r);
    }
  }
  const loops = edges(field, box).map((l) =>
    l.map(([x, z]) => {
      const e = 0.01;
      const gx = field(x + e, z) - field(x - e, z);
      const gz = field(x, z + e) - field(x, z - e);
      const g = Math.hypot(gx, gz) || 1;
      const open = !!def.open?.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
      return { x, z, nx: -gx / g, nz: -gz / g, open };
    }),
  );
  // the real size
  const all = loops.flat();
  Object.assign(box, { x0: Math.min(...all.map((p) => p.x)), x1: Math.max(...all.map((p) => p.x)), z0: Math.min(...all.map((p) => p.z)), z1: Math.max(...all.map((p) => p.z)) });
  const walls: Course['walls'] = new Map();
  for (const l of loops)
    l.forEach((p, i) => {
      const q = l[(i + 1) % l.length];
      if (p.open && q.open) return;
      const seen = new Set<number>();
      for (const m of [p, q])
        for (let a = -1; a <= 1; a++)
          for (let b = -1; b <= 1; b++) {
            const k = key(Math.floor(m.x / CELL) + a, Math.floor(m.z / CELL) + b);
            if (seen.has(k)) continue;
            seen.add(k);
            const list = walls.get(k);
            if (list) list.push([p, q]);
            else walls.set(k, [[p, q]]);
          }
    });
  return { def, field, height, loops, box, walls };
}

/** the line where the land ends, as closed loops of points about 0.1 apart */
function edges(field: Course['field'], box: Course['box']): [number, number][][] {
  const s = 0.1;
  const x0 = box.x0 - 0.35;
  const z0 = box.z0 - 0.35;
  const nx = Math.ceil((box.x1 - box.x0 + 0.7) / s) + 1;
  const nz = Math.ceil((box.z1 - box.z0 + 0.7) / s) + 1;
  const v = new Float64Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = field(x0 + i * s, z0 + j * s);
  const pts = new Map<string, [number, number]>();
  const links = new Map<string, string[]>();
  const cross = (i: number, j: number, di: number, dj: number) => {
    const k = `${i},${j},${di}`;
    if (!pts.has(k)) {
      // where exactly the line crosses this side
      let lo = 0;
      let hi = 1;
      const at = (t: number) => field(x0 + (i + di * t) * s, z0 + (j + dj * t) * s);
      const sign = at(0) < 0;
      for (let n = 0; n < 14; n++) {
        const m = (lo + hi) / 2;
        if (at(m) < 0 === sign) lo = m;
        else hi = m;
      }
      pts.set(k, [x0 + (i + di * lo) * s, z0 + (j + dj * lo) * s]);
    }
    return k;
  };
  const link = (a: string, b: string) => {
    for (const [p, q] of [[a, b], [b, a]]) {
      const l = links.get(p);
      if (l) l.push(q);
      else links.set(p, [q]);
    }
  };
  for (let j = 0; j + 1 < nz; j++)
    for (let i = 0; i + 1 < nx; i++) {
      const c = [v[j * nx + i] < 0, v[j * nx + i + 1] < 0, v[(j + 1) * nx + i + 1] < 0, v[(j + 1) * nx + i] < 0];
      const sides: string[] = [];
      if (c[0] !== c[1]) sides.push(cross(i, j, 1, 0));
      if (c[1] !== c[2]) sides.push(cross(i + 1, j, 0, 1));
      if (c[3] !== c[2]) sides.push(cross(i, j + 1, 1, 0));
      if (c[0] !== c[3]) sides.push(cross(i, j, 0, 1));
      if (sides.length === 2) link(sides[0], sides[1]);
      else if (sides.length === 4) {
        link(sides[0], sides[1]);
        link(sides[2], sides[3]);
      }
    }
  const loops: [number, number][][] = [];
  const done = new Set<string>();
  for (const start of links.keys()) {
    if (done.has(start)) continue;
    const loop: [number, number][] = [];
    let at: string | undefined = start;
    while (at && !done.has(at)) {
      done.add(at);
      loop.push(pts.get(at)!);
      at = links.get(at)!.find((k) => !done.has(k));
    }
    if (loop.length > 12) loops.push(even(loop));
  }
  return loops;
}
/** the same loop with its points at equal distances, always the same way round */
function even(l: [number, number][]): [number, number][] {
  let area = 0;
  let long = 0;
  const n = l.length;
  const len = l.map((p, i) => {
    const q = l[(i + 1) % n];
    area += p[0] * q[1] - q[0] * p[1];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    long += d;
    return d;
  });
  const m = Math.max(12, Math.round(long / 0.1));
  const out: [number, number][] = [];
  let i = 0;
  let sum = 0;
  for (let k = 0; k < m; k++) {
    const at = (k / m) * long;
    while (sum + len[i] < at && i < n - 1) sum += len[i++];
    const t = len[i] ? (at - sum) / len[i] : 0;
    const q = l[(i + 1) % n];
    out.push([l[i][0] + (q[0] - l[i][0]) * t, l[i][1] + (q[1] - l[i][1]) * t]);
  }
  return area < 0 ? out.reverse() : out;
}

/* ---------------- the things that move ---------------- */

/** both ends of it at this moment */
export function ends(m: Mover, t: number): [number, number, number, number] {
  if (m.kind === 'spin') {
    const a = (m.phase ?? 0) + m.speed * t;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const back = m.tail ?? m.half;
    return [m.at[0] - c * back, m.at[1] - s * back, m.at[0] + c * m.half, m.at[1] + s * m.half];
  }
  if (m.kind === 'ride') {
    const u = (((t / m.time + (m.phase ?? 0)) % 1) + 1) % 1;
    const dx = m.b[0] - m.a[0];
    const dz = m.b[1] - m.a[1];
    const l = Math.hypot(dx, dz) || 1;
    const [x, z, hx, hz] = [m.a[0] + dx * u, m.a[1] + dz * u, (dx / l) * m.half, (dz / l) * m.half];
    return [x - hx, z - hz, x + hx, z + hz];
  }
  const u = 0.5 - 0.5 * Math.cos(((t / m.time + (m.phase ?? 0)) % 1) * Math.PI * 2);
  const dx = m.b[0] - m.a[0];
  const dz = m.b[1] - m.a[1];
  const l = Math.hypot(dx, dz) || 1;
  const x = m.a[0] + dx * u;
  const z = m.a[1] + dz * u;
  const hx = (-dz / l) * m.half;
  const hz = (dx / l) * m.half;
  return [x - hx, z - hz, x + hx, z + hz];
}

/* ---------------- the ball ---------------- */

export type BallState = 'rest' | 'roll' | 'thimble' | 'in' | 'lost';
export interface Ball {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  state: BallState;
  /** time on the course: the needles and the reels follow it */
  t: number;
  /** since this shot */
  since: number;
  calm: number;
  /** where it was a moment ago: wobbling on one spot is lying still */
  mark: [number, number, number];
  ground: boolean;
  fish: boolean;
  /** in which thimble, and how long it still takes */
  pipe: number;
  wait: number;
  over: boolean;
  /** which pins are gone (one bit each), and whether the gate is open */
  gone: number;
  gate: boolean;
  /** thrown through the air: it goes over the edges until it comes down */
  fly: boolean;
}
export type Bump = 'wall' | 'button' | 'spool' | 'mover' | 'land' | 'fish' | 'thimble' | 'pop' | 'skip' | 'ribbon' | 'in' | 'lost' | 'rest' | 'side' | 'pin' | 'jump' | 'key' | 'gate' | 'wind';
export type Heard = (what: Bump, hard: number, i: number, nx: number, nz: number) => void;

export function newBall(c: Course, at: P = c.def.tee): Ball {
  return { x: at[0], y: c.height(at[0], at[1]), z: at[1], vx: 0, vy: 0, vz: 0, state: 'rest', t: 0, since: 0, calm: 0, mark: [at[0], at[1], 0], ground: true, fish: false, pipe: -1, wait: 0, over: false, gone: 0, gate: false, fly: false };
}
/** how fast it leaves for how far the paw was pulled back (0 to 1): the small shots are easier to measure out */
export const speedOf = (pull: number) => MAX_SPEED * (0.06 + 0.94 * clamp(pull, 0, 1) ** 1.35);

export function slope(c: Course, x: number, z: number): [number, number] {
  const e = 0.02;
  const cl = (v: number) => clamp(v, -1.6, 1.6);
  return [cl((c.height(x + e, z) - c.height(x - e, z)) / (2 * e)), cl((c.height(x, z + e) - c.height(x, z - e)) / (2 * e))];
}

/** angle: 0 = to the right, a quarter turn = away from you */
export function shoot(c: Course, b: Ball, angle: number, pull: number) {
  const v = speedOf(pull);
  b.vx = Math.cos(angle) * v;
  b.vz = -Math.sin(angle) * v;
  const [gx, gz] = slope(c, b.x, b.z);
  b.vy = gx * b.vx + gz * b.vz;
  b.state = 'roll';
  b.since = 0;
  b.calm = 0;
  b.mark = [b.x, b.z, 0];
}

/** one step; `heard` is told about everything that happens */
export function step(c: Course, b: Ball, heard?: Heard) {
  const { def } = c;
  b.t += DT;
  if (b.state === 'in' || b.state === 'lost') return;
  if (b.state === 'thimble') {
    if ((b.wait -= DT) > 0) return;
    const p = def.thimbles![b.pipe];
    b.x = p.out[0] + Math.cos(p.angle) * 0.45;
    b.z = p.out[1] - Math.sin(p.angle) * 0.45;
    b.y = c.height(b.x, b.z);
    // as hard as it went in, it comes out
    const out = p.up ? p.speed : p.speed * (0.6 + 0.1 * Math.min(8, Math.hypot(b.vx, b.vz)));
    b.vx = Math.cos(p.angle) * out;
    b.vz = -Math.sin(p.angle) * out;
    b.vy = p.up ?? 1.4;
    if (p.up) {
      b.y += 0.35;
      b.fly = true;
    }
    b.state = 'roll';
    heard?.('pop', p.speed, b.pipe, 0, 0);
  }
  // somebody can push it while it lies still
  if (b.state === 'rest') {
    if (def.movers && movers(c, b, heard)) {
      b.state = 'roll';
      b.calm = 0;
      b.since = 0;
      b.mark = [b.x, b.z, 0];
    }
    // it rides along on what turns
    const d = def.discs && discAt(def, b.x, b.z);
    if (d) {
      const c0 = Math.cos(d.speed * DT);
      const s0 = Math.sin(d.speed * DT);
      const ox = b.x - d.at[0];
      const oz = b.z - d.at[1];
      b.x = d.at[0] + ox * c0 - oz * s0;
      b.z = d.at[1] + ox * s0 + oz * c0;
    }
    return;
  }
  b.since += DT;
  const wasOn = c.field(b.x, b.z) < 0;
  const px = b.x;
  const pz = b.z;
  b.x += b.vx * DT;
  b.z += b.vz * DT;
  b.vy -= G * DT;
  b.y += b.vy * DT;
  const d = c.field(b.x, b.z);
  const on = d < 0;
  const h = on ? c.height(b.x, b.z) : -1e9;
  if (on && !wasOn && b.y < h - 0.14) {
    // jumped too short: against the side of the next island
    b.x = px;
    b.z = pz;
    heard?.('side', Math.hypot(b.vx, b.vz), 0, 0, 0);
    b.vx *= -0.25;
    b.vz *= -0.25;
    return;
  }
  const [gx, gz] = on ? slope(c, b.x, b.z) : [0, 0];
  const steep = Math.hypot(gx, gz);
  b.ground = false;
  if (b.y <= h + 0.002) {
    const l = Math.hypot(gx, 1, gz);
    const vn = (b.vx * -gx + b.vy - b.vz * gz) / l;
    b.y = h;
    b.ground = true;
    b.fly = false;
    if (vn < 0) {
      const hard = vn < -1.7;
      if (hard) heard?.('land', -vn, 0, 0, 0);
      const k = (-(hard ? 1.38 : 1) * vn) / l;
      b.vx += k * -gx;
      b.vy += k;
      b.vz += k * -gz;
    }
    const disc = def.discs && discAt(def, b.x, b.z);
    const fx = disc ? -disc.speed * (b.z - disc.at[1]) : 0;
    const fz = disc ? disc.speed * (b.x - disc.at[0]) : 0;
    const sp = Math.hypot(b.vx - fx, b.vy, b.vz - fz);
    let rug = 1;
    if (def.rugs) for (const r of def.rugs) if (away(r, b.x, b.z) < 0) rug = 3.6;
    if (def.ice) for (const r of def.ice) if (away(r, b.x, b.z) < 0) rug = 0.3;
    // (nothing rolls for ever)
    const slow = (ROLL + DRAG * sp) * rug * (b.since > 11 ? 1 + (b.since - 11) : 1) * DT;
    const keep = sp > slow ? (sp - slow) / sp : 0;
    b.vx = fx + (b.vx - fx) * keep;
    b.vy *= keep;
    b.vz = fz + (b.vz - fz) * keep;
    if (def.ribbons)
      for (let i = 0; i < def.ribbons.length; i++) {
        const r = def.ribbons[i];
        const cx = Math.cos(r.angle);
        const cz = -Math.sin(r.angle);
        const ox = b.x - r.at[0];
        const oz = b.z - r.at[1];
        const along = ox * cx + oz * cz;
        const side = -ox * cz + oz * cx;
        if (Math.abs(along) > r.d / 2 || Math.abs(side) > r.w / 2) continue;
        const v = b.vx * cx + b.vz * cz;
        if (v < (r.top ?? 11.5)) {
          b.vx += cx * (r.pull ?? 24) * DT;
          b.vz += cz * (r.pull ?? 24) * DT;
        }
        // it also brings the ball a little to its middle
        if (r.even) {
          const over = Math.max(0, v - (r.top ?? 11.5)) * 14 * DT;
          const across = -b.vx * cz + b.vz * cx;
          const fix = (-across * 9 - side * 22) * DT;
          b.vx += -cx * over - cz * fix;
          b.vz += -cz * over + cx * fix;
        } else if (!r.belt) {
          b.vx += cz * side * 5 * DT;
          b.vz += -cx * side * 5 * DT;
        }
        heard?.('ribbon', v, i, 0, 0);
      }
    if (sp < 0.09 && steep * G < ROLL * rug) {
      b.calm += DT;
      if (b.calm > 0.1) {
        b.vx = b.vy = b.vz = 0;
        b.state = 'rest';
        heard?.('rest', 0, 0, 0, 0);
        return;
      }
    } else b.calm = 0;
  }
  if (def.wind) {
    // (what lies nearly still, it leaves alone)
    const k = b.ground ? clamp((Math.hypot(b.vx, b.vz) - 0.25) / 1.1, 0, 1) : 0.6;
    for (let i = 0; i < def.wind.length; i++) {
      const r = def.wind[i];
      const cx = Math.cos(r.angle);
      const cz = -Math.sin(r.angle);
      const ox = b.x - r.at[0];
      const oz = b.z - r.at[1];
      if (Math.abs(ox * cx + oz * cz) > r.d / 2 || Math.abs(-ox * cz + oz * cx) > r.w / 2) continue;
      b.vx += cx * r.push * k * DT;
      b.vz += cz * r.push * k * DT;
      heard?.('wind', r.push, i, 0, 0);
    }
  }
  if (def.jumps && b.ground && Math.hypot(b.vx, b.vz) > 0.7)
    for (let i = 0; i < def.jumps.length; i++) {
      const { at, r, up, to } = def.jumps[i];
      if (Math.hypot(b.x - at[0], b.z - at[1]) > r) continue;
      const long = (up + Math.sqrt(Math.max(0, up * up - 2 * G * (c.height(to[0], to[1]) - b.y)))) / G;
      b.vx = (to[0] - b.x) / long;
      b.vz = (to[1] - b.z) / long;
      b.vy = up;
      b.y += 0.01;
      b.ground = false;
      b.fly = true;
      heard?.('jump', up, i, 0, 0);
    }
  if (b.ground && b.since - b.mark[2] > 0.5) {
    if (Math.hypot(b.x - b.mark[0], b.z - b.mark[1]) < 0.035) {
      b.vx = b.vy = b.vz = 0;
      b.state = 'rest';
      heard?.('rest', 0, 0, 0, 0);
      return;
    }
    b.mark = [b.x, b.z, b.since];
  }
  // the cushions along the edge (what was thrown up, or comes over a gap, flies over them)
  const over = (b.fly && b.vy > 0) || ((b.fly || !on) && b.y > c.height(b.x, b.z) + RIM);
  if (d > -BALL - 0.12 && !over) {
    const list = c.walls.get(key(Math.floor(b.x / CELL), Math.floor(b.z / CELL)));
    if (list) {
      let best = 1e9;
      let bx = 0;
      let bz = 0;
      let bs = 0;
      for (const [p, q] of list) {
        const ex = q.x - p.x;
        const ez = q.z - p.z;
        const t = clamp(((b.x - p.x) * ex + (b.z - p.z) * ez) / (ex * ex + ez * ez), 0, 1);
        const ox = b.x - p.x - ex * t;
        const oz = b.z - p.z - ez * t;
        const far = ox * ox + oz * oz;
        if (far >= best) continue;
        best = far;
        let nx = p.nx + (q.nx - p.nx) * t;
        let nz = p.nz + (q.nz - p.nz) * t;
        const l = Math.hypot(nx, nz) || 1;
        nx /= l;
        nz /= l;
        bx = nx;
        bz = nz;
        bs = ox * nx + oz * nz;
      }
      if (best < (BALL + 0.04) ** 2 && bs < BALL && bs > -0.14) {
        b.x += bx * (BALL - bs);
        b.z += bz * (BALL - bs);
        bounce(b, bx, bz, WALL, 0, 0, 'wall', 0, heard);
      }
    }
  }
  const low = b.y < h + 0.55 || !on;
  if (low && def.buttons)
    def.buttons.forEach(([x, z, r = BUTTON], i) => {
      const ox = b.x - x;
      const oz = b.z - z;
      const l = Math.hypot(ox, oz);
      if (l >= r + BALL) return;
      const nx = ox / (l || 1);
      const nz = oz / (l || 1);
      b.x = x + nx * (r + BALL);
      b.z = z + nz * (r + BALL);
      const vn = b.vx * nx + b.vz * nz;
      // it springs back, also when it was hardly touched
      const out = Math.max(5.6, Math.min(10, -vn * 1.05));
      b.vx += nx * (out - vn);
      b.vz += nz * (out - vn);
      heard?.('button', out, i, nx, nz);
    });
  if (low && def.spools)
    def.spools.forEach(([x, z, r = SPOOL], i) => {
      const ox = b.x - x;
      const oz = b.z - z;
      const l = Math.hypot(ox, oz);
      if (l >= r + BALL) return;
      const nx = ox / (l || 1);
      const nz = oz / (l || 1);
      b.x = x + nx * (r + BALL);
      b.z = z + nz * (r + BALL);
      bounce(b, nx, nz, 0.72, 0, 0, 'spool', i, heard);
    });
  if (low && def.movers) movers(c, b, heard);
  if (low && def.pins)
    for (let i = 0; i < def.pins.length; i++) {
      if (b.gone & (1 << i)) continue;
      const [x, z, r = PIN, keep = 0.95] = def.pins[i];
      const ox = b.x - x;
      const oz = b.z - z;
      const l = Math.hypot(ox, oz);
      if (l >= r + BALL) continue;
      b.gone |= 1 << i;
      heard?.('pin', Math.hypot(b.vx, b.vz), i, ox / (l || 1), oz / (l || 1));
      b.vx *= keep;
      b.vz *= keep;
    }
  if (def.gate && !b.gate) {
    const [x, z] = def.gate.key;
    if (b.ground && Math.hypot(b.x - x, b.z - z) < PLATE) {
      b.gate = true;
      heard?.('key', 1, 0, 0, 0);
    } else if (low)
      def.gate.bars.forEach(([p, q], i) => {
        const ex = q[0] - p[0];
        const ez = q[1] - p[1];
        const t = clamp(((b.x - p[0]) * ex + (b.z - p[1]) * ez) / (ex * ex + ez * ez), 0, 1);
        const ox = b.x - p[0] - ex * t;
        const oz = b.z - p[1] - ez * t;
        const l = Math.hypot(ox, oz);
        if (l >= BAR + BALL) return;
        b.x += (ox / (l || 1)) * (BAR + BALL - l);
        b.z += (oz / (l || 1)) * (BAR + BALL - l);
        bounce(b, ox / (l || 1), oz / (l || 1), 0.6, 0, 0, 'gate', i, heard);
      });
  }
  if (!b.fish && Math.hypot(b.x - def.fish[0], b.z - def.fish[1]) < FISH) {
    b.fish = true;
    heard?.('fish', 1, 0, 0, 0);
  }
  if (def.thimbles && b.ground)
    for (let i = 0; i < def.thimbles.length; i++) {
      const p = def.thimbles[i];
      if (Math.hypot(b.x - p.in[0], b.z - p.in[1]) > THIMBLE) continue;
      b.state = 'thimble';
      b.pipe = i;
      b.wait = UNDER;
      heard?.('thimble', 1, i, 0, 0);
      return;
    }
  // the basket
  const hx = def.hole[0] - b.x;
  const hz = def.hole[1] - b.z;
  const far = Math.hypot(hx, hz);
  if (far < HOLE * 2 && b.y < h + 0.16) {
    const sp = Math.hypot(b.vx, b.vz);
    if (far < HOLE - 0.04) {
      if (sp < TOO_FAST) {
        b.state = 'in';
        heard?.('in', sp, 0, 0, 0);
        return;
      }
      if (!b.over) {
        b.over = true;
        b.vx *= 0.82;
        b.vz *= 0.82;
        b.vy = 1.1;
        heard?.('skip', sp, 0, 0, 0);
      }
    } else if (sp < 3) {
      // the cushion around it dips a little
      b.vx += (hx / far) * 5.5 * DT;
      b.vz += (hz / far) * 5.5 * DT;
    }
  } else b.over = false;
  if (b.y < def.floor + BALL * 0.5) {
    b.state = 'lost';
    heard?.('lost', 1, 0, 0, 0);
  }
}

function discAt(def: CourseDef, x: number, z: number) {
  return def.discs!.find((d) => Math.hypot(x - d.at[0], z - d.at[1]) < d.r);
}

function bounce(b: Ball, nx: number, nz: number, e: number, sx: number, sz: number, what: Bump, i: number, heard?: Heard) {
  const vn = (b.vx - sx) * nx + (b.vz - sz) * nz;
  if (vn >= 0) return;
  // a soft touch does not bounce: it rolls along
  const k = -(1 + (vn < -0.35 ? e : 0)) * vn;
  b.vx = b.vx * 0.985 + nx * k;
  b.vz = b.vz * 0.985 + nz * k;
  if (vn < -0.35) heard?.(what, -vn, i, nx, nz);
}

function movers(c: Course, b: Ball, heard?: Heard): boolean {
  let hit = false;
  c.def.movers!.forEach((m, i) => {
    const r = (m.kind === 'spin' ? SIZES.needle : (m.r ?? SIZES.reel)) + BALL;
    const [ax, az, bx, bz] = ends(m, b.t);
    const ex = bx - ax;
    const ez = bz - az;
    const t = clamp(((b.x - ax) * ex + (b.z - az) * ez) / (ex * ex + ez * ez), 0, 1);
    const qx = ax + ex * t;
    const qz = az + ez * t;
    const ox = b.x - qx;
    const oz = b.z - qz;
    const l = Math.hypot(ox, oz);
    if (l >= r) return;
    const nx = ox / (l || 1);
    const nz = oz / (l || 1);
    const [cx, cz, dx, dz] = ends(m, b.t - DT);
    const sx = (qx - cx - (dx - cx) * t) / DT;
    const sz = (qz - cz - (dz - cz) * t) / DT;
    b.x = qx + nx * r;
    b.z = qz + nz * r;
    bounce(b, nx, nz, 0.7, sx, sz, 'mover', i, heard);
    hit = true;
  });
  return hit;
}

/** plays a shot to its end */
export function play(c: Course, b: Ball, angle: number, pull: number, heard?: Heard): Ball {
  shoot(c, b, angle, pull);
  for (let i = 0; i < 240 * 20 && (b.state === 'roll' || b.state === 'thimble'); i++) step(c, b, heard);
  return b;
}
