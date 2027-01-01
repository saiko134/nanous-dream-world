/** Flying: through the mist, through papa's stories, and as a moth from lamp to lamp. */
import type { Plan, Play } from '../director';
import { mist } from '../fly/mist';
import { moth } from '../fly/moth';
import { tale, teapotTale } from '../fly/tale';

const fly = (go: (p: Play) => Promise<void>) => async (p: Play) => {
  p.arcade(true);
  await go(p);
  p.arcade(false);
};

/* ---------------- 5: the mist opens where you shine ---------------- */

const m5: Plan = {
  set: 'mist',
  theme: 'fd3',
  cast: [['dudley', 0, -1.2, 0, 0.1, 'sit']],
  view: { at: [0, 0.1, 0], w: 6.4, h: 7, pitch: 0.06 },
  play: fly(mist),
  end: { set: 'mist', cast: [['dudley', 0, -1.2, 0, 0.1, 'sit']], view: { at: [0, 0.1, 0], w: 6.4, h: 7, pitch: 0.06 } },
};

/* ---------------- 13 and 39: as many as papa says ---------------- */

const PAPA_CAST: Plan['cast'] = [['papa', -1.5, 0, 0.8, 0.5, 'sit'], ['marigold', 0.5, 0, 1.9, -0.9, 'sit'], ['otis', 1.5, 0, 1.3, -0.9, 'sit'], ['teal', 2.4, 0, 2.1, -0.9, 'sit'], ['klein', 0.9, 0, 2.9, -1, 'sit'], ['wren', 0.1, 0, 2.9, -0.9, 'sit'], ['mama', 2.9, 0, 0.5, -0.6, 'sit']];
const m13: Plan = {
  set: 'toren',
  theme: 'dw0',
  cast: PAPA_CAST,
  play: fly(tale),
  end: { set: 'toren', cast: PAPA_CAST },
};
const m39: Plan = {
  set: 'toren',
  theme: 'dwb',
  cast: [['papa', -1.5, 0, 0.8, 0.5, 'sit'], ['marigold', 0.5, 0, 1.9, -0.9, 'sit'], ['otis', 1.5, 0, 1.3, -0.9, 'sit'], ['klein', 0.9, 0, 2.9, -1, 'sit'], ['wren', 0.1, 0, 2.9, -0.9, 'sit'], ['ambrose', 2.8, 0, -0.6, -0.4]],
  play: fly(teapotTale),
  end: { set: 'toren', cast: [['papa', -1.5, 0, 0.8, 0.5, 'sit'], ['marigold', 0.5, 0, 1.9, -0.9, 'sit'], ['otis', 1.5, 0, 1.3, -0.9, 'sit'], ['klein', 0.9, 0, 2.9, -1, 'sit'], ['wren', 0.1, 0, 2.9, -0.9, 'sit'], ['ambrose', 2.8, 0, -0.6, -0.4]] },
};

/* ---------------- 27: a moth goes outside ---------------- */

const m27: Plan = {
  set: 'straat',
  show: ['kist', 'lantaarn'],
  cast: [['dudley', 1, 0, 0.5, 0.5, 'sit'], ['bobijn', 2.4, 2.1, 0.7, -0.4]],
  play: fly(moth),
  end: { set: 'straat', show: ['kist', 'lantaarn'], cast: [['dudley', 0.9, 0, 0.7, 0.6, 'sit'], ['bobijn', 2.5, 1.55, 0.5, -0.4]] },
};

export const FLIGHTS: Record<number, Plan> = { 5: m5, 13: m13, 27: m27, 39: m39 };
