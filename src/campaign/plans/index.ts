import type { Plan } from '../director';
import type { Mission } from '../types';
import { CLIMBS } from './climb';
import { BREATHS } from './breathing';
import { FEELS } from './feel';
import { MUSIC } from './music';
import { FLIGHTS } from './flight';
import { GAMES } from './play';
import { PACKING } from './packing';
import { SEWING } from './sew';
import { SEARCHES } from './search';
import { WALKS } from './walk';

const ALL: Record<number, Plan> = { ...WALKS, ...SEARCHES, ...FEELS, ...MUSIC, ...BREATHS, ...FLIGHTS, ...CLIMBS, ...SEWING, ...PACKING, ...GAMES };
export const planOf = (m: Mission): Plan =>
  ALL[m.nr] ?? {
    set: m.when === 'now' ? 'kamer' : m.when === 'dream' ? 'tuin' : 'toren',
    cast: [['dudley', -0.6, 0, 0.9, 0, 'sit'], ['bobijn', 1.4, 2.4, 1, 0]],
    play: async (p) => {
      p.cue(1);
      await p.wait(3);
    },
  };
