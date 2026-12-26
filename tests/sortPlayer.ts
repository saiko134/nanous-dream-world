/** Somebody who plays Color Sort without much thinking: takes what looks nice right now. Shows how forgiving a level is. */
import { Sort, isDone, topRun, type TubeDef } from '../src/games/colorsort/logic';
import { judge, type Wish } from '../src/games/colorsort/wishes';
import type { Rand } from '../src/core/util';

/** Does this wish come true for somebody who keeps it in mind, but only looks at the pour he is about to make? */
export function wishful(defs: TubeDef[], w: Wish, r: Rand): boolean {
  const g = new Sort(defs);
  const start = new Sort(defs).tubes;
  careless(defs, r, 200, g, (a, b) => {
    const s = judge(w, start, [...g.history, { from: a, to: b }]);
    // what would spoil it he does not do, what helps he does gladly
    if (s.over === 'no') return -60;
    if (s.over === 'yes') return 40;
    if (w.kind === 'spot' && b === w.tube && g.tubes[a].units.at(-1) !== w.colors[0]) return -12;
    return s.done > judge(w, start, g.history).done ? 15 : 0;
  }, () => judge(w, start, g.history).over !== '');
  return judge(w, start, g.history).over === 'yes';
}

/** Plays until it is solved or stuck, without undo and without the extra tube. */
export function careless(defs: TubeDef[], r: Rand, maxMoves = 200, g = new Sort(defs), mind: (from: number, to: number) => number = () => 0, enough = () => false): { won: boolean; moves: number } {
  let last: [number, number] = [-1, -1];
  for (let n = 0; n < maxMoves; n++) {
    if (g.solved || enough()) return { won: g.solved, moves: n };
    const list = g.useful().filter(([a, b]) => !(a === last[1] && b === last[0]));
    if (!list.length) return { won: false, moves: n };
    let best = list[0];
    let top = -1e9;
    for (const [a, b] of list) {
      const from = g.tubes[a];
      const to = g.tubes[b];
      const k = topRun(from);
      const fit = g.fits(a, b);
      const c = from.units[from.units.length - 1];
      let s = r() * 7;
      if (to.cup && to.units[to.units.length - 1] !== c)
        s -= 5; // only when nothing nicer is left
      else if (to.units.length) {
        s += 9;
        const whole = to.units.length === topRun(to);
        if (whole) s += 4;
        if (whole && to.units.length + fit === to.cap) s += 12;
      } else s -= to.only >= 0 ? -6 : 3;
      if (from.cup) s += 3;
      if (fit < k) s -= 6; // leaves some behind
      if (k === from.units.length)
        s += 5; // empties a tube
      else {
        // what comes free: is there a place for it?
        const under = from.units[from.units.length - 1 - k];
        const known = from.units.length - 1 - k >= from.secret;
        if (known && g.tubes.some((t, i) => i !== a && i !== b && t.units.length && t.units.length < t.cap && t.units[t.units.length - 1] === under)) s += 4;
      }
      if (from.only === c && !isDone(from) && from.units.every((u) => u === c)) s -= 20;
      s += mind(a, b);
      if (s > top) {
        top = s;
        best = [a, b];
      }
    }
    last = best;
    g.pour(...best);
  }
  return { won: false, moves: maxMoves };
}
