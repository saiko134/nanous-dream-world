/** Packing: the lid, seven bowls, a chest for the road, five shelves, and forty fish. */
import type { Cast, Plan, Play } from '../director';
import { triple, type TripleJob } from '../triple/game';
import { JOBS } from '../triple/jobs';

const game = async (p: Play, job: TripleJob) => {
  p.arcade(true);
  await triple(p, job);
  p.arcade(false);
};
const NIGHT: Cast[] = [['dudley', -0.9, 0, 1.2, 0.6, 'sit'], ['bobijn', 1.9, 2.3, 0.9, -0.4]];

/* ---------------- 3: out of the chest, into the lid ---------------- */

const m3: Plan = {
  set: 'kamer',
  show: ['kist', 'open'],
  cast: NIGHT,
  async play(p) {
    // what Bobijn asks belongs to the thing that has just come out
    const lines = [2, 2, 2, 2, 2, 3];
    let n = 0;
    await game(p, {
      ...JOBS.kist,
      title: 'Maak de kist leeg',
      text: 'Drie dezelfde verdwijnen. Zoek onderin de zes dingen van vroeger.',
      floor: 'kist',
      found: () => {
        for (let i = 0; i < lines[n]; i++) p.next();
        n++;
      },
      done: 'Leeg!',
    });
  },
};

/* ---------------- 11: seven bowls ---------------- */

const m11: Plan = {
  set: 'ambrose',
  cast: [['mama', -0.4, 0.08, 0, 0, 'sit'], ['papa', 1.2, 0.08, 0, -0.2, 'sit'], ['otis', 0.3, 0.08, 1.4, 0, 'sit'], ['marigold', -1.6, 0.08, 1.1, 0.3, 'sit'], ['teal', 2.2, 0.08, 1.2, -0.4, 'sit'], ['klein', -0.7, 0.08, 2, 0.2, 'sit'], ['wren', 1.2, 0.08, 2.2, -0.2, 'sit']],
  play: (p) => game(p, { ...JOBS.ontbijt, all: true, title: 'Ontbijt voor zeven', text: 'Pak drie dezelfde en vul de bakjes. Kijk bovenin wie wat wil.', floor: 'tafel', done: 'Eten!' }),
};

/* ---------------- 25: only what you really need ---------------- */

const m25: Plan = {
  set: 'kamer',
  show: ['kist', 'open', 'schoon'],
  cast: NIGHT,
  play: (p) => game(p, { ...JOBS.koffer, title: 'Wat gaat er mee?', text: 'Drie dezelfde verdwijnen. Zoek de acht dingen die mee moeten.', floor: 'kleed', done: 'Ingepakt!' }),
};

/* ---------------- 29: everybody a shelf ---------------- */

const m29: Plan = {
  set: 'ambrose',
  cast: [['marigold', -1.4, 0.08, 1.4, 0.4, 'sit'], ['otis', 1.4, 0.08, 1, -0.5, 'sit'], ['teal', 0.3, 0.08, 0.4, 0, 'sit'], ['wren', 0.9, 0.08, 2.2, -0.3, 'sit'], ['klein', -0.4, 0.08, 2.1, 0.2, 'loaf']],
  play: (p) => game(p, { ...JOBS.planken, all: true, title: 'Ieder zijn eigen plank', text: 'Pak drie dezelfde. Dan gaat het naar de plank van de eigenaar.', floor: 'planken', done: 'Opgeruimd!' }),
};

/* ---------------- 31: forty fish, and a man on the jetty ---------------- */

const m31: Plan = {
  set: 'steiger',
  cast: [['otis', 0.2, 0, 1.4, 0.2, 'sit'], ['klein', -1.2, 0, 1.6, 0.5, 'sit']],
  play: (p) => game(p, { ...JOBS.visjes, all: true, title: 'Verstop de visjes', text: 'Pak drie dezelfde. Komt de visser langs? Blijf dan stil!', floor: 'steiger', guard: { soon: 'Voetstappen…', now: 'Niet bewegen!', seen: 'Gezien!' }, done: 'Alles verstopt!' }),
};

export const PACKING: Record<number, Plan> = { 3: m3, 11: m11, 25: m25, 29: m29, 31: m31 };
