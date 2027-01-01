/** The missions on foot: running and jumping, a dance, and hide and seek. */
import * as THREE from 'three';
import { sfx } from '../../core/feedback';
import type { DogActor } from '../actors';
import type { Plan, Play } from '../director';
import { tween } from '../diorama';
import { barrels } from '../hunt/barrels';
import { run, type RunOpts } from '../run/game';
import { beachRun, gardenRun, jettyRun, marketRun, streetRun } from '../run/level';
import type { Level } from '../run/sim';
import { HAVEN, MARKT, STRAAT, STRAND } from '../run/themes';

/** resolves as soon as it is true */
export const until = (p: Play, f: (dt: number, t: number) => boolean | void) =>
  new Promise<void>((done) => {
    const off = p.tick((dt, t) => {
      if (f(dt, t)) {
        off();
        done();
      }
    });
  });

/** a mission that is one long run */
const dash = (level: () => Level, o: RunOpts) => async (p: Play) => {
  p.arcade(true);
  await run(p, level(), o);
  p.arcade(false);
};

/* ---------------- 1: to the fence at the end of the garden ---------------- */

const m1: Plan = {
  set: 'eilanden',
  show: ['begin'],
  theme: 'fd3',
  cast: [['dudley', -0.2, 0, 0.5, 0.35, 'sit']],
  async play(p) {
    const { d } = p;
    d.place.parts.begin.visible = false;
    p.arcade(true);
    await run(p, gardenRun(), { title: 'Breng het licht terug', text: 'Ren naar het hek. Steek onderweg alle vijf de lampen aan.' });
    p.arcade(false);
  },
  end: { show: ['hek'], cast: [['dudley', -0.9, 0, 0.5, 2.3, 'sit']], view: { at: [0.7, 2.5, 0], w: 6.6, h: 7.6, pitch: 0.1 } },
};

/* ---------------- 17: three little fish and one large dog ---------------- */

const m17: Plan = {
  set: 'steiger',
  cast: [['klein', -0.5, 0, 1, 0.6, 'sit'], ['otis', -1.9, 0, 0.7, 0.9, 'sit']],
  play: dash(jettyRun, { who: 'klein', theme: HAVEN, pals: ['otis'], chase: 'dog', title: 'Pak de drie visjes', text: 'Ze liggen overal op de steiger. En de hond is wakker…', bits: 'sterretjes onderweg' }),
  end: {
    cast: [['klein', -1.6, 0, 1.4, 0.9, 'sit'], ['otis', 0.1, 0, 1.3, -0.3, 'sit'], ['papa', -2.9, 0, 0.3, 0.6, 'sit'], ['kapitein', 3.6, 0, 0.1, -0.7]],
    view: { at: [0.5, 2, 0], w: 8.2, h: 7, pitch: 0.17 },
    beats: {
      0: (d) => {
        (d.actors.get('kapitein') as DogActor).woof();
        sfx('warsBark', { gain: 0.8 });
        d.bump(0.4);
      },
    },
  },
};

/* ---------------- 26: one roller skate, and a hill ---------------- */

const m26: Plan = {
  set: 'straat',
  show: ['kist', 'lantaarn'],
  cast: [['dudley', 0.9, 0, 0.3, 0.8, 'stand'], ['bobijn', 3.4, 2.5, 0.5, -0.3]],
  play: dash(streetRun, { theme: STRAAT, ride: true, title: 'De hele straat uit', text: 'De kist rolt vanzelf. Spring over de gaten en boven op de vuilnisbakken.', bits: 'sterretjes onderweg' }),
  end: { set: 'straat', show: ['kist', 'lantaarn'], cast: [['dudley', 0.1, 0, 0.9, 0.9, 'stand'], ['bobijn', 3.4, 2.5, 0.5, -0.5]] },
};

/* ---------------- 30: who is in which barrel? ---------------- */

const m30: Plan = {
  set: 'steiger',
  cast: [['klein', -0.6, 0, 1, 0.4, 'sit'], ['marigold', 0.9, 0, 0.9, -0.5, 'sit'], ['otis', -2, 0, 0.5, 0.5, 'sit'], ['teal', 2.1, 0, 0.3, -0.4, 'sit'], ['wren', -1.3, 0, 1.7, 0.6, 'sit']],
  async play(p) {
    p.arcade(true);
    await barrels(p);
    p.arcade(false);
  },
  end: {
    cast: [['klein', 0.1, 0, 1, 0.1, 'sit'], ['marigold', -1.7, 0, 0.6, 0.5, 'sit'], ['otis', 1.7, 0, 0.5, -0.4, 'sit'], ['teal', 2.7, 0, 1.3, -0.5, 'sit'], ['wren', -0.05, 0.62, 0.66, 0.1, 'loaf']],
    beats: {
      2: (d) => {
        const a = d.actors.get('wren')!;
        a.pose('sit', 0.2);
        d.fx.burst('confetti', new THREE.Vector3(0, 1.8, 0.8), { n: 30, speed: 3, life: 1.4 });
        void tween(d, 0.5, (k) => (a.root.position.y = 0.62 + 0.5 * Math.sin((k * Math.PI) / 2)));
      },
    },
  },
};

/* ---------------- 40: the market, over the roofs ---------------- */

const m40: Plan = {
  set: 'markt',
  cast: [['mama', -1.5, 0, 0.9, 0.5, 'sit'], ['klein', 1.5, 0, 1, -0.4, 'sit'], ['marigold', 0.5, 0, 0.5, -0.3, 'sit'], ['otis', 2.5, 0, 0.6, -0.5, 'sit']],
  play: dash(marketRun, { who: 'klein', theme: MARKT, pals: ['marigold', 'otis'], title: "Mama's lijstje", text: 'Brood, boter, vis, een ui en zeep. De kortste weg is over de daken.', bits: 'sterretjes onderweg' }),
  end: { cast: [['klein', -1.3, 0, 1.2, 0.4, 'sit'], ['marigold', 0.1, 0, 0.8, 0.1, 'sit'], ['otis', 1.6, 0, 1.1, -0.4, 'sit'], ['bakker', 3, 0, -1, -0.2]] },
};

/* ---------------- 47: little feet, wet sand ---------------- */

const m47: Plan = {
  set: 'strand',
  theme: 'lullaby',
  cast: [['klein', -0.4, 0, 0, 0.7, 'stand']],
  play: dash(beachRun, { who: 'klein', theme: STRAND, chase: 'tide', title: 'Volg haar spoor', text: 'Haar pootjes wijzen de weg. Achter je komt de zee.', bits: 'pootafdrukken' }),
  end: { set: 'klippen', cast: [['klein', -2, 0.16, 0.9, 1, 'stand'], ['wren', 2.9, 0.16, -2.3, -0.7, 'sit']] },
};

export const WALKS: Record<number, Plan> = { 1: m1, 17: m17, 26: m26, 30: m30, 40: m40, 47: m47 };
