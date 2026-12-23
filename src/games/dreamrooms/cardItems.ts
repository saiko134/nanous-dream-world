/** The three things that hop out of the box on the Dream Rooms card (only needed while baking the pictures). */
import { itemKey } from './items';
import { roomDef } from './levels';

/** small things everybody recognises at a glance: a level shows its own favourites */
export function cardItems(level: number): { kind: string; v: number | string | undefined; key: string }[] {
  const def = roomDef(level);
  const loose = def.items.filter((p, i) => !p.wall && def.items.findIndex((q) => q.k === p.k) === i);
  const small = loose.filter((p) => p.on);
  // prefer things that other levels show as well: fewer pictures to send along
  const score = (k: string) => [...k].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);
  return (small.length >= 3 ? small : [...small, ...loose.filter((p) => !p.on)])
    .sort((a, b) => score(a.k) - score(b.k))
    .slice(0, 3)
    .map((p) => ({ kind: p.k, v: 0, key: `item|${itemKey(p.k, 0)}` }));
}
