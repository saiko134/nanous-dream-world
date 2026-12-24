/** Somebody who plays Color Sort without much thinking: takes what looks nice right now. Shows how forgiving a level is. */
import { Sort, isDone, topRun, type TubeDef } from '../src/games/colorsort/logic';
import type { Rand } from '../src/core/util';

/** Plays until it is solved or stuck, without undo and without the extra tube. */
export function careless(defs: TubeDef[], r: Rand, maxMoves = 200): { won: boolean; moves: number } {
  const g = new Sort(defs);
  let last: [number, number] = [-1, -1];
  for (let n = 0; n < maxMoves; n++) {
    if (g.solved) return { won: true, moves: n };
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
