/** The levels that are not a room (see list.ts for what they are made of). */
import type { RoomDef } from '../roomDef';
import { composePlace } from './compose';
import { PLACES } from './list';
import { Ground, readPlaces, type Place } from './site';

const places = readPlaces(PLACES);
const grounds = new Map<string, Ground>();

export const placeNames = () => [...places.keys()];
export const isPlace = (name: string) => places.has(name);

export function placeOf(name: string): Place {
  const p = places.get(name);
  if (!p) throw new Error(`No place called ${name}`);
  return p;
}
/** the ground a place stands on: outline, water, what is in the way */
export function groundOf(name: string): Ground {
  let g = grounds.get(name);
  if (!g) grounds.set(name, (g = new Ground(placeOf(name))));
  return g;
}

export const placeDef = (name: string, world: number, t: number, why?: string[], search = false) => composePlace(placeOf(name), world, t, why, search);
