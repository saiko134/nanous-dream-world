/**
 * All 125 Dream Rooms levels, in the order of the level map (config/games.ts).
 * A level is found by its name and is one of three things:
 *   - a hand-built room (world1–5.ts),
 *   - a composed room (specs.ts → compose.ts); both are then furnished from
 *     the room's own list (furnish.ts, stock.ts),
 *   - a place in the open air or somewhere else that is not a room at all
 *     (places/): an island, a market, a ship, a moon base…
 * Levels are laid out on demand and cached.
 */
import type { RoomDef, ResolvedRoom } from '../roomDef';
import { resolveRoom } from '../roomDef';
import { GAMES, PER_WORLD } from '../../../config/games';
import { WORLD1 } from './world1';
import { WORLD2 } from './world2';
import { WORLD3 } from './world3';
import { WORLD4 } from './world4';
import { WORLD5 } from './world5';
import { roomSpec } from './specs';
import { composeRoom } from './compose';
import { furnishRoom } from './furnish';
import { isPlace, placeDef } from '../places';

const HAND = new Map([WORLD1, WORLD2, WORLD3, WORLD4, WORLD5].flat().map((d) => [d.name, d]));

interface Entry {
  name: string;
  world: number;
  /** how far along its world (0–1) */
  t: number;
}
const ENTRIES: Entry[] = GAMES.dreamrooms.worlds.flatMap((w, world) => w.levels.map((name, i) => ({ name, world, t: i / (PER_WORLD - 1) })));

export const ROOM_COUNT = ENTRIES.length;

const bases = new Map<number, RoomDef>();
const defs = new Map<number, RoomDef>();

const clampIndex = (i: number) => Math.max(0, Math.min(ROOM_COUNT - 1, i));

/** The basic layout: the furniture groups that make the room what it is. */
export function baseRoom(index: number): RoomDef {
  const i = clampIndex(index);
  let d = bases.get(i);
  if (!d) {
    const { name, world, t } = ENTRIES[i];
    if (isPlace(name)) d = placeDef(name, world, t);
    else {
      const hand = HAND.get(name);
      const spec = hand ? null : roomSpec(name, world, t);
      if (!hand && !spec) throw new Error(`No room called ${name}`);
      d = hand ?? composeRoom(spec!, world);
    }
    bases.set(i, d);
  }
  return d;
}

/** The level's data, fully furnished (worked out the first time it is asked for). */
export function roomDef(index: number): RoomDef {
  const i = clampIndex(index);
  let d = defs.get(i);
  if (!d) {
    const base = baseRoom(i);
    d = base.site ? base : furnishRoom(base, ENTRIES[i].world);
    defs.set(i, d);
  }
  return d;
}

/** The room's name without laying it out. */
export const roomName = (index: number): string => ENTRIES[clampIndex(index)].name;

/** World (0–4) of a room. */
export const roomWorld = (index: number) => ENTRIES[clampIndex(index)].world;

const resolved = new Map<number, ResolvedRoom>();

export function roomLevel(index: number): ResolvedRoom {
  const i = clampIndex(index);
  let r = resolved.get(i);
  if (!r) {
    r = resolveRoom(roomDef(i), `dr-${ENTRIES[i].name}`);
    resolved.set(i, r);
  }
  return r;
}
