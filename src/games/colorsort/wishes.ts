/**
 * What Dudley can wish for in Color Sort. Five kinds of wishes, and each of them
 * asks you to play a little differently. A wish is always read off a way that
 * really leads to the end, so it can come true every time.
 *
 * - order: his favourite colours first, one after the other
 * - spot:  one colour has to end up in the tube with his star
 * - nap:   his toy mouse sleeps on a tube: do not touch it for a while
 * - quick: he is hungry: so many full tubes within so many pours
 * - yuck:  one colour he cannot stand: so many others have to be full before it
 */
import { Sort, isDone, topRun, type Tube } from './logic';

export type WishKind = 'order' | 'spot' | 'nap' | 'quick' | 'yuck';
export const WISH_KINDS: WishKind[] = ['order', 'nap', 'spot', 'quick', 'yuck'];

export interface Wish {
  kind: WishKind;
  /** order: these colours one by one; spot: the colour; yuck: the colour he does not want */
  colors: number[];
  /** spot and nap: which tube it is about (else -1) */
  tube: number;
  /** how many tubes have to be full before it came true */
  goal: number;
  /** quick: so many pours at most (else 0) */
  pours: number;
}
/** how a wish stands: what is reached of the goal, pours left, and whether it is decided */
export interface WishState {
  done: number;
  left: number;
  over: '' | 'yes' | 'no';
}

const copy = (ts: Tube[]): Tube[] => ts.map((t) => ({ ...t, units: [...t.units] }));
/** the bare rules of a pour, without asking whether it is allowed */
function pour(ts: Tube[], from: number, to: number) {
  const a = ts[from];
  const b = ts[to];
  const c = a.units[a.units.length - 1];
  const known = { units: a.units, secret: 0 };
  const n = Math.min(topRun(known), b.cap - b.units.length);
  a.units.length -= n;
  for (let i = 0; i < n; i++) b.units.push(c);
  return isDone({ ...b, secret: 0 }) ? c : -1;
}

interface Look {
  /** the pour, the colour and the tube of every tube that gets full on the way */
  full: { at: number; color: number; tube: number }[];
  /** the first pour that touches a tube, and how many are full by then */
  touch: Map<number, number>;
}
function follow(start: Tube[], way: readonly (readonly [number, number])[]): Look {
  const ts = copy(start);
  const out: Look = { full: [], touch: new Map() };
  way.forEach(([a, b], at) => {
    for (const i of [a, b]) if (!out.touch.has(i)) out.touch.set(i, out.full.length);
    const c = pour(ts, a, b);
    if (c >= 0) out.full.push({ at, color: c, tube: b });
  });
  return out;
}

/**
 * A wish of this kind for these tubes, or null when it does not suit them. `slack` is how many pours he gives you extra.
 * `gentle`: he gives you more pours when he is hungry, and asks for two or three tubes instead of three or four. All
 * wishes together come true a tenth more often that way (tests/tune/wish.tune.ts measures it).
 */
export function makeWish(kind: WishKind, start: Tube[], way: readonly (readonly [number, number])[], hard = false, gentle = false): Wish | null {
  const l = follow(start, way);
  // the last two tubes nearly fill themselves: that is nothing to wish for
  if (l.full.length < 3) return null;
  const slack = Math.max(3, Math.round(way.length * (gentle ? 0.32 : 0.14)));
  const more = hard && !gentle;
  switch (kind) {
    case 'order': {
      const n = more && l.full.length > 5 ? 3 : l.full[1].at < 3 ? 3 : 2;
      return { kind, colors: l.full.slice(0, n).map((f) => f.color), tube: -1, goal: n, pours: 0 };
    }
    case 'spot': {
      const own = (f: Look['full'][number]) => start[f.tube].only < 0 && start[f.tube].units[0] !== f.color;
      const f = l.full.slice(0, 4).find(own);
      return f ? { kind, colors: [f.color], tube: f.tube, goal: 1, pours: 0 } : null;
    }
    case 'nap': {
      let best = -1;
      let n = 0;
      start.forEach((t, i) => {
        if (!t.units.length || t.sleep || t.only >= 0 || isDone(t)) return;
        const m = l.touch.get(i) ?? 0;
        if (m > n) [best, n] = [i, m];
      });
      const goal = Math.min(n, more ? 3 : 2);
      return best < 0 || !goal ? null : { kind, colors: [], tube: best, goal, pours: 0 };
    }
    case 'quick': {
      const goal = (hard && l.full.length > 5) || l.full[1].at < 3 ? 3 : 2;
      return { kind, colors: [], tube: -1, goal, pours: l.full[goal - 1].at + 1 + slack };
    }
    case 'yuck': {
      // the colour that comes late on this way, but not one that is hidden: he has to see it to dislike it
      const from = Math.min(hard ? 4 : 3, l.full.length - 2);
      const goal = Math.min(from, more ? 4 : 3);
      const seen = (c: number) => start.some((t) => t.units.lastIndexOf(c) >= t.secret);
      const f = l.full.slice(from).find((x) => seen(x.color) && !start.some((t) => t.only === x.color));
      return f && goal > 1 ? { kind, colors: [f.color], tube: -1, goal, pours: 0 } : null;
    }
  }
}

/** The next wish: the kind whose turn it is, or the first one after it that suits these tubes. */
export function nextWish(turn: number, start: Tube[], way: readonly (readonly [number, number])[], hard = false, gentle = false): Wish | null {
  for (let k = 0; k < WISH_KINDS.length; k++) {
    const w = makeWish(WISH_KINDS[(turn + k) % WISH_KINDS.length], start, way, hard, gentle);
    // over after a pour or two: that would be no wish at all
    if (w && !judge(w, start, way.slice(0, 3).map(([from, to]) => ({ from, to }))).over) return w;
  }
  return null;
}

/**
 * How it stands after these pours. Everything is looked at again from the moment
 * he made the wish, so taking a pour back takes back what came of it.
 */
export function judge(w: Wish, start: Tube[], moves: readonly { from: number; to: number }[]): WishState {
  const ts = copy(start);
  const extra = () => ts.push({ units: [], cap: Math.max(...ts.filter((t) => t.whole).map((t) => t.cap)), only: -1, sleep: 0, secret: 0, whole: true, cup: false });
  let done = 0;
  const say = (over: WishState['over'], at: number): WishState => ({ done, left: w.pours ? Math.max(0, w.pours - at) : 0, over });
  for (let k = 0; k < moves.length; k++) {
    const { from, to } = moves[k];
    while (Math.max(from, to) >= ts.length) extra();
    if (w.kind === 'nap' && (from === w.tube || to === w.tube)) return say('no', k + 1);
    const c = pour(ts, from, to);
    if (c >= 0) {
      if (w.kind === 'order' && c !== w.colors[done]) return say('no', k + 1);
      if (w.kind === 'spot' && c === w.colors[0] && to !== w.tube) return say('no', k + 1);
      if (w.kind === 'yuck' && c === w.colors[0]) return say('no', k + 1);
      if (w.kind !== 'spot' || c === w.colors[0]) done++;
    }
    if (done >= w.goal) return say('yes', k + 1);
    if (w.pours && k + 1 >= w.pours) return say('no', k + 1);
  }
  return say('', moves.length);
}

/** Can this still come true? (another colour on top of his place: no) */
export const isWish = (v: unknown, tubes: number): v is Wish => {
  const w = v as Wish | null;
  return (
    !!w &&
    WISH_KINDS.includes(w.kind) &&
    Array.isArray(w.colors) &&
    w.colors.every((c) => Number.isInteger(c) && c >= 0 && c < 12) &&
    Number.isInteger(w.tube) &&
    w.tube < tubes &&
    Number.isInteger(w.goal) &&
    w.goal > 0 &&
    Number.isInteger(w.pours)
  );
};

/** what a save knows about the wish that is open: the wish, after how many pours he made it, and how many there have been */
export interface WishSave {
  now: Wish | null;
  from: number;
  asked: number;
  got: number;
}
export function readWish(raw: unknown, sort: Sort): WishSave {
  const r = raw as Partial<WishSave> | null;
  const none = { now: null, from: 0, asked: 0, got: 0 };
  if (!r || Array.isArray(r) || !sort.history.length) return none;
  const n = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 ? (v as number) : 0);
  const from = n(r.from);
  return { now: isWish(r.now, sort.tubes.length) && from <= sort.history.length ? r.now : null, from, asked: n(r.asked), got: Math.min(n(r.got), n(r.asked)) };
}
