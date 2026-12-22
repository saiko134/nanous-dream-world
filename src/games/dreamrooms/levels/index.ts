/**
 * All 125 Dream Rooms levels. Each world opens with its hand-built rooms,
 * followed by 20 composed ones; the dream mansion stays the grand finale of
 * the last world. Every room is then furnished to the brim (furnish.ts).
 * Rooms are laid out on demand and cached.
 */
import type { RoomDef, ResolvedRoom } from '../roomDef';
import { resolveRoom } from '../roomDef';
import { WORLD1 } from './world1';
import { WORLD2 } from './world2';
import { WORLD3 } from './world3';
import { WORLD4 } from './world4';
import { WORLD5 } from './world5';
import { COMPOSED } from './specs';
import { composeRoom } from './compose';
import { furnishRoom } from './furnish';

type Entry = { def: RoomDef; world: number } | { world: number; k: number };

const HAND = [WORLD1, WORLD2, WORLD3, WORLD4, WORLD5];

const ENTRIES: Entry[] = [];
HAND.forEach((hand, w) => {
  const last = w === HAND.length - 1;
  (last ? hand.slice(0, -1) : hand).forEach((def) => ENTRIES.push({ def, world: w }));
  COMPOSED[w].forEach((_, k) => ENTRIES.push({ world: w, k }));
  if (last) ENTRIES.push({ def: hand[hand.length - 1], world: w });
});

export const ROOM_COUNT = ENTRIES.length;

const bases = new Map<number, RoomDef>();
const defs = new Map<number, RoomDef>();

const clampIndex = (i: number) => Math.max(0, Math.min(ROOM_COUNT - 1, i));

/** The basic layout: the furniture groups that make the room what it is. */
export function baseRoom(index: number): RoomDef {
  const i = clampIndex(index);
  let d = bases.get(i);
  if (!d) {
    const e = ENTRIES[i];
    d = 'def' in e ? e.def : composeRoom(COMPOSED[e.world][e.k], e.world);
    bases.set(i, d);
  }
  return d;
}

/** The room's data, fully furnished (worked out the first time it is asked for). */
export function roomDef(index: number): RoomDef {
  const i = clampIndex(index);
  let d = defs.get(i);
  if (!d) {
    d = furnishRoom(baseRoom(i), ENTRIES[i].world);
    defs.set(i, d);
  }
  return d;
}

/** The room's name without laying it out. */
export function roomName(index: number): string {
  const e = ENTRIES[clampIndex(index)];
  return 'def' in e ? e.def.name : COMPOSED[e.world][e.k].name;
}

/** World (0–4) of a room. */
export const roomWorld = (index: number) => ENTRIES[clampIndex(index)].world;

const resolved = new Map<number, ResolvedRoom>();

export function roomLevel(index: number): ResolvedRoom {
  const i = clampIndex(index);
  let r = resolved.get(i);
  if (!r) {
    r = resolveRoom(roomDef(i), `dr-${i}`);

    resolved.set(i, r);
  }
  return r;
}
