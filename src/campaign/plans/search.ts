/** Searching with light: a strip under the bed, the lamp of the tower, a flame on the water. */
import type { Plan } from '../director';
import { underBed } from '../hunt/bed';
import { countThem, oneShort, wrenAwake } from '../hunt/tower';
import { bayLight, guide } from '../lights/boats';
import { lanterns } from '../lights/lanterns';

/* ---------------- 2: under the bed ---------------- */

const m2: Plan = {
  set: 'kamer',
  cast: [['dudley', 1.2, 0, 1.2, 0.3, 'sit']],
  async play(p) {
    p.arcade(true);
    await underBed(p);
    p.arcade(false);
  },
  end: { set: 'kamer', show: ['kist'], cast: [['dudley', -0.9, 0, 1.2, 0.6, 'sit']], view: { at: [0, 1.9, 0], w: 6, h: 6.2, pitch: 0.14 } },
};

/* ---------------- the lamp room at night: 19, 22 and 46 ---------------- */

const m19: Plan = {
  set: 'toren',
  theme: 'lullaby',
  cast: [['mama', -1.5, 0.3, 0.6, 0.2, 'sleep'], ['marigold', 0.3, 0.36, 1.4, 0, 'sleep'], ['otis', 1.1, 0.36, 1, 0, 'sleep'], ['klein', -0.5, 0, 3, 0.3, 'sit']],
  async play(p) {
    p.d.out();
    p.arcade(true);
    await wrenAwake(p);
    p.arcade(false);
  },
  end: { set: 'toren', mood: 'night', cast: [['mama', -1.5, 0.3, 0.6, 0.2, 'sleep'], ['marigold', 1.3, 0.36, 0.7, 0, 'sleep'], ['klein', -0.2, 0, 2.9, 0.5, 'sit'], ['wren', 0.8, 0, 2.9, -0.5, 'sit']], view: { at: [0.1, 1.7, 0.6], w: 5.4, h: 5.6, pitch: 0.2 } },
};
const m22: Plan = {
  set: 'toren',
  theme: 'lullaby',
  cast: [['marigold', -0.9, 0, 2.9, 0.2, 'sit'], ['otis', 0.5, 0, 2.7, -0.3, 'sit'], ['mama', 2, 0, 3, -0.4, 'loaf']],
  async play(p) {
    p.d.out();
    p.arcade(true);
    await countThem(p);
    p.arcade(false);
  },
  end: { set: 'toren', mood: 'night', cast: [['mama', 2, 0, 3, -0.4, 'loaf'], ['marigold', -0.9, 0, 2.9, 0.2, 'sit'], ['otis', 0.5, 0, 2.7, -0.3, 'sit'], ['wren', 0.1, 0.36, 1.2, 0, 'sleep'], ['teal', 1, 0.36, 1.2, 0, 'sleep']] },
};
const m46: Plan = {
  set: 'toren',
  theme: 'lullaby',
  cast: [['marigold', -0.9, 0, 2.8, 0.3, 'sit'], ['otis', 0.7, 0, 2.8, -0.3, 'sit'], ['teal', 1.9, 0, 2, -0.5, 'sit'], ['mama', -2.6, 0, 1.2, 0.5, 'sit']],
  async play(p) {
    p.d.out();
    p.arcade(true);
    await oneShort(p);
    p.arcade(false);
  },
  end: { set: 'toren', mood: 'night', cast: [['marigold', -0.9, 0, 2.8, 0.3, 'sit'], ['otis', 1.9, 0, 2.4, -0.3, 'sit'], ['teal', 2.7, 0, 1.4, -0.5, 'sit'], ['klein', 0.6, 0, 3, -0.2, 'sit'], ['mama', -2.5, 0, 1.3, 0.5, 'sit']] },
};

/* ---------------- 6: you are the light ---------------- */

const m6: Plan = {
  set: 'toren',
  theme: 'fd3',
  cast: [['ambrose', 1.5, 0, 0.9, -0.2]],
  async play(p) {
    const { d } = p;
    d.out();
    d.go('baai');
    d.light(bayLight);
    p.arcade(true);
    await guide(p);
    p.arcade(false);
  },
  end: { set: 'toren', cast: [['ambrose', 1.5, 0, 0.9, -0.2]] },
};

/* ---------------- 42: twelve lights on the water ---------------- */

const m42: Plan = {
  set: 'kade',
  cast: [['mama', -2.6, 0.1, 1.2, 2.7, 'sit'], ['otis', -1.4, 0.1, 1.9, 2.8, 'sit'], ['klein', -0.4, 0.1, 2.1, 3.1, 'sit'], ['wren', 0.5, 0.1, 2.1, -3.0, 'sit'], ['papa', 2.6, 0.1, 1.3, -2.7, 'sit']],
  async play(p) {
    const { d } = p;
    d.look({ at: [0, 0.2, -2.4], w: 6.8, h: 9, pitch: 0.52 }, false, 1.6);
    p.arcade(true);
    await lanterns(p);
    p.arcade(false);
  },
  stay: true,
};

export const SEARCHES: Record<number, Plan> = { 2: m2, 6: m6, 19: m19, 22: m22, 42: m42, 46: m46 };
