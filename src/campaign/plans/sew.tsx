/** The blanket: washing, sewing and mending it. */
import { haptic, sfx } from '../../core/feedback';
import { bot } from '../bot';
import type { Cast, Plan, Play } from '../director';
import { arc, cheer, useArcade } from '../run/arcade';
import { Quilt, type QuiltJob, type Scrap } from '../quilt';

/** the colours of the family; Dudley's is still white */
const BLUE: Scrap = ['#3a5599', 'stars'];
const SKY: Scrap = ['#5f84c8', 'dots'];
const RED: Scrap = ['#c23a34', 'stripes'];
const ORANGE: Scrap = ['#ea8a2c', 'dots'];
const AMBER: Scrap = ['#f2b04a', 'flowers'];
const GREEN: Scrap = ['#4f9440', 'check'];
const SEA: Scrap = ['#1f9a91', 'stripes'];
const PINK: Scrap = ['#e0659a', 'flowers'];
const WHITE: Scrap = ['#f4ecda', 'plain'];
const LILAC: Scrap = ['#8a74d0', 'dots'];

interface Sewing {
  title: string;
  text: string;
  done: string;
  /** said before every next round */
  rounds?: string[];
  row?(total: number): void;
}
/** one or more pieces of cloth after each other, with three golden buttons to sew on */
async function sew(p: Play, jobs: QuiltJob[], o: Sewing) {
  p.arcade(true);
  const goal = (j: QuiltJob) => j.marks?.length ?? j.bands!.reduce((a, b) => a + b.need, 0);
  const all = jobs.reduce((a, j) => a + goal(j), 0);
  let before = 0;
  let have = 0;
  let score = 0;
  let gold = 0;
  let row = 0;
  const hud = () => arc({ road: { k: have / all, marks: jobs.map((_, i) => jobs.slice(0, i + 1).reduce((a, j) => a + goal(j), 0) / all).map((k) => ({ k, on: have / all >= k - 0.001 })) }, score, stars: [0, 1, 2].map((i) => gold > i) });
  arc({ ready: { title: o.title, text: o.text, how: 'drag' } });
  hud();
  await new Promise<void>((done) => {
    const go = () => {
      arc({ ready: null });
      removeEventListener('pointerdown', go, true);
      sfx('djGo', { gain: 0.5 });
      done();
    };
    addEventListener('pointerdown', go, true);
    bot(() => ({ do: 'tap', x: p.d.size.w / 2, y: p.d.size.h * 0.6 }));
  });
  for (const [i, job] of jobs.entries()) {
    if (i) cheer(o.rounds?.[i - 1] ?? 'Nog een stuk!', 0.5, 0.4, true);
    const rows: number[] = [];
    await new Promise<void>((done) =>
      p.mount(
        <Quilt
          key={i}
          job={{ ...job, gold: i === jobs.length - 1 ? 3 - Math.floor(3 / jobs.length) * i : Math.floor(3 / jobs.length) }}
          easy={p.help}
          onLines={(n, x, y) => {
            row = n > 1 ? row + 1 : row;
            score += n * n * 5;
            hud();
            if (n > 1) cheer(['', '', 'Twee tegelijk!', 'DRIE tegelijk!', 'VIER tegelijk!'][Math.min(4, n)], x, y, true);
            else cheer('+5', x, y);
          }}
          onGold={(x, y) => {
            gold++;
            score += 10;
            hud();
            cheer('Gouden knoop!', x, Math.max(0.2, y - 0.08), true);
            sfx('djBigStar');
            haptic('success');
          }}
          onMark={(n) => {
            have = before + n;
            hud();
            p.cue(have / all);
            sfx('homeTask', { pitch: 0.95 + (have / all) * 0.4, gain: 0.6 });
          }}
          onBand={(k, n) => {
            rows[k] = n;
            have = before + rows.reduce((a, b) => a + (b || 0), 0);
            hud();
            p.cue(have / all);
            o.row?.(have);
            sfx('homeTask', { pitch: 0.95 + (have / all) * 0.4, gain: 0.6 });
          }}
          onDone={done}
        />,
      ),
    );
    before += goal(job);
  }
  const got = Math.min(3, gold);
  sfx('levelComplete');
  haptic('success');
  for (let i = 0; i < got; i++) sfx('streakStar', { delay: 0.25 + i * 0.28, pitch: 1 + i * 0.12 });
  arc({ result: { stars: got, of: 3, text: o.done }, road: null, score: null, stars: [] });
  await p.wait(2.3);
  arc({ ...useArcade.getInitialState() });
  p.arcade(false);
}
/** cells from a little drawing: # is one */
const cells = (...rows: string[]) => rows.flatMap((r, y) => [...r].flatMap((c, x) => (c === '#' ? [[x, y] as [number, number]] : [])));
const NIGHT: Cast[] = [['dudley', -0.9, 0, 1.2, 0.6, 'sit'], ['bobijn', 1.9, 2.3, 0.9, -0.4]];
const NEST: Cast[] = [['mama', 0.1, 0.34, 0.5, 0, 'sit'], ['wren', -0.9, 0.36, 1.5, 0.4, 'sit'], ['otis', 1, 0.36, 1.4, -0.3, 'sit'], ['klein', 0.2, 0.36, 1.8, 0, 'loaf']];

const m4: Plan = {
  set: 'kamer',
  show: ['kist', 'open'],
  cast: NIGHT,
  async play(p) {
    await sew(
      p,
      [
        { cols: 8, rows: 8, cloth: 'salt', scraps: [BLUE, SKY, LILAC], marks: cells('', '', '..####..', '..####..', '..####..'), lie: [[0, 2, 0], [1, 2, 0], [6, 2, 1], [7, 2, 1], [0, 4, 1], [7, 4, 2], [6, 4, 2], [3, 0, 2], [3, 1, 2], [3, 7, 0], [3, 6, 0]], seed: 4 },
        { cols: 8, rows: 8, cloth: 'salt', scraps: [BLUE, SKY, LILAC], marks: cells('.##..##.', '.##..##.', '', '', '.######.', '..####..'), lie: [[0, 0, 0], [3, 0, 1], [4, 0, 1], [0, 4, 2], [7, 4, 2], [3, 6, 0], [3, 7, 0]], seed: 41 },
      ],
      { title: 'Was de deken schoon', text: 'Sleep lapjes op de deken. Een volle rij wast het zout eraf. Gouden knopen zijn sterren.', done: 'Blauw!', rounds: ['Nu de andere hoek!'] },
    );
  },
  end: { set: 'kamer', show: ['kist', 'open', 'schoon'], cast: NIGHT },
};
const m12: Plan = {
  set: 'toren',
  cast: [['papa', -2.3, 0, 1, 0.6, 'sit'], ...NEST],
  async play(p) {
    await sew(
      p,
      [
        { cols: 7, rows: 8, cloth: 'linen', scraps: [BLUE, RED], bands: [{ y: 0, h: 4, scrap: 0, need: 3 }, { y: 4, h: 4, scrap: 1, need: 3 }], seed: 12 },
        { cols: 7, rows: 9, cloth: 'linen', scraps: [RED, BLUE, AMBER], bands: [{ y: 0, h: 3, scrap: 0, need: 2 }, { y: 3, h: 3, scrap: 1, need: 2 }, { y: 6, h: 3, scrap: 2, need: 2 }], seed: 121 },
      ],
      { title: 'De eerste lapjes', text: 'Elke kleur hoort op zijn eigen stuk. Maak rijen vol, dan naait mama ze vast.', done: 'Nog klein. Wij ook.', rounds: ['Er komt een kleur bij!'] },
    );
  },
};
const m23: Plan = {
  set: 'kamer',
  show: ['kist', 'open', 'schoon'],
  cast: NIGHT,
  async play(p) {
    await sew(
      p,
      [
        { cols: 8, rows: 8, cloth: 'blue', scraps: [SKY, LILAC, WHITE], marks: [[1, 0], [6, 1], [3, 1], [0, 3], [4, 3], [7, 4], [2, 5], [5, 6], [1, 6], [6, 7]], lie: [[0, 1, 0], [1, 1, 0], [2, 3, 1], [3, 3, 1], [5, 4, 2], [6, 4, 2], [3, 6, 0], [4, 6, 0]], seed: 23 },
        // along the edge, where he does not want to be
        { cols: 8, rows: 8, cloth: 'blue', scraps: [SKY, LILAC, WHITE], marks: cells('#......#', '', '..#..#..', '#......#', '', '..#..#..', '', '#..##..#'), lie: [[3, 3, 1], [4, 3, 1], [1, 7, 0], [2, 7, 0], [3, 0, 2], [4, 0, 2]], seed: 231 },
      ],
      { title: 'Blauw moet dicht', text: 'Leg een volle rij over een gat, dan is het genaaid. Ook van boven naar beneden.', done: 'Blauw is dicht', rounds: ['Tot aan de rand…'] },
    );
  },
};
const m34: Plan = {
  set: 'toren',
  mood: 'warm',
  cast: [['marigold', -1.9, 0, 1.3, 0.5, 'sit'], ['teal', 2, 0, 1.3, -0.5, 'sit'], ...NEST],
  async play(p) {
    await sew(
      p,
      [
        { cols: 6, rows: 9, cloth: 'linen', scraps: [ORANGE, GREEN, SEA], bands: [0, 1, 2].map((i) => ({ y: i * 3, h: 3, scrap: i, need: 2 })), seed: 34 },
        { cols: 6, rows: 10, cloth: 'linen', scraps: [PINK, WHITE], bands: [{ y: 0, h: 5, scrap: 0, need: 3 }, { y: 5, h: 5, scrap: 1, need: 3 }], seed: 341 },
      ],
      { title: 'Ieder zijn eigen lapje', text: 'Marigold oranje, Otis groen, Teal zeegroen. Maak bij iedereen twee rijen vol.', done: 'Vijf lapjes', rounds: ['Roze voor Wren, wit voor jou'] },
    );
  },
};
const m44: Plan = {
  set: 'omloop',
  cast: [['mama', -0.9, 0.02, 0.4, 0.2, 'sleep'], ['papa', 0.9, 0.02, 0.2, -0.2, 'sleep'], ['marigold', -2.1, 0.02, 1.4, 0.3, 'loaf'], ['otis', -1, 0.02, 1.8, 0.2, 'loaf'], ['teal', 2.3, 0.02, 1.4, -0.3, 'loaf'], ['klein', 0.3, 0.02, 1.7, 0, 'loaf'], ['wren', 1.2, 0.02, 1.9, -0.2, 'sit']],
  async play(p) {
    const sky = (stars: [number, number][], more: [number, number, number][], seed: number): QuiltJob => ({ cols: 8, rows: 8, cloth: 'night', scraps: [BLUE, LILAC, SKY], marks: stars, lie: [...stars.map(([x, y], i) => [x, y, i % 3] as [number, number, number]), ...more], seed });
    await sew(
      p,
      [
        sky([[1, 1], [5, 0], [6, 2], [3, 3], [0, 5], [5, 5], [2, 7]], [[0, 1, 1], [2, 1, 1], [4, 3, 0], [5, 3, 0], [6, 5, 2], [1, 7, 2]], 44),
        // the plough
        sky([[0, 1], [1, 2], [3, 2], [4, 3], [4, 5], [7, 5], [7, 3]], [[5, 5, 0], [6, 5, 0], [5, 3, 1], [0, 2, 2]], 441),
      ],
      { title: 'Vallende sterren', text: 'Maak een rij vol waar een ster in zit. Dan valt hij, en mag je iets wensen.', done: 'Niet hardop, Otis', rounds: ['De Grote Beer!'] },
    );
  },
};
const m50: Plan = {
  set: 'straat',
  show: ['kist', 'lantaarn'],
  cast: [['dudley', 0.9, 0, 0.7, 0.6, 'sit'], ['bobijn', 2.5, 1.55, 0.5, -0.4]],
  async play(p) {
    const AUTUMN: Scrap[] = [AMBER, WHITE, ['#d95f2a', 'check']];
    await sew(
      p,
      [
        { cols: 8, rows: 8, cloth: 'orange', scraps: AUTUMN, marks: [[1, 0], [5, 0], [3, 1], [7, 2], [0, 3], [4, 3], [6, 4], [2, 5], [5, 5], [0, 6], [7, 6], [3, 7]], lie: [[2, 2, 0], [3, 2, 0], [4, 5, 1], [6, 5, 1], [1, 6, 2], [2, 6, 2], [6, 0, 0]], seed: 50 },
        { cols: 8, rows: 8, cloth: 'orange', scraps: AUTUMN, marks: cells('#.#..#.#', '', '.#.##.#.', '', '#......#', '..#..#..', '', '.#.##.#.'), lie: [[3, 4, 0], [4, 4, 0], [0, 7, 1], [7, 7, 1]], seed: 501 },
      ],
      { title: 'Oranje moet dicht', text: 'Vijf steken, en dan weer van voren af aan. Een volle rij naait de gaten dicht.', done: 'Oranje is dicht', rounds: ['Eén, twee, drie, vier, vijf…'] },
    );
  },
};
export const SEWING: Record<number, Plan> = { 4: m4, 12: m12, 23: m23, 34: m34, 44: m44, 50: m50 };
