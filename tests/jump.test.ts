/** Dudley Jump: there is always a way up, and everything on it does what it should. */
import { describe, expect, test } from 'vitest';
import { apart, CHAIN_STEP, FLIGHTS, GRAVITY, hardness, HOP, LAUNCH, MAX_GAP, MAX_MULT, POINTS, SPRING, TRAMP, W, World, WORLDS, wrap, type GameEvent, type Pad } from '../src/games/dudleyjump/world';
import { mulberry32 } from '../src/core/util';
import { PILOTS, play } from './jumpPilot';

const high = (v: number) => (v * v) / (2 * GRAVITY);
/** a world with nothing in it but what the test puts there */
function empty(pads: Partial<Pad>[] = []) {
  const w = new World(700, mulberry32(1));
  const one = w.pads[0];
  w.pads = pads.map((p, i) => ({ ...one, id: 900 + i, x: 180, y: 0, w: 70, extra: null, ...p, x0: p.x ?? 180, y0: p.y ?? 0 }));
  w.twinkles = [];
  w.prizes = [];
  w.foes = [];
  (w as unknown as { top: number }).top = 1e7;
  return w;
}
const run = (w: World, seconds: number, to = w.hero.x) => {
  const all: GameEvent[] = [];
  for (let t = 0; t < seconds; t += 1 / 60) {
    w.advance(1 / 60, to);
    all.push(...w.events.splice(0));
  }
  return all;
};
const drop = (w: World, x: number, y: number, vy = -200) => Object.assign(w.hero, { x, y, vx: 0, vy });

describe('the way up', () => {
  test('no gap is ever too wide for an ordinary hop, however high he is', () => {
    expect(high(HOP)).toBeGreaterThan(MAX_GAP + 30);
    for (let s = 0; s < 14; s++) {
      const w = new World(780, mulberry32(s * 31 + 5));
      const seen = new Map<number, Pad>();
      let gates = 0;
      for (let y = 0; y < 60000; y += 300) {
        w.cam = y;
        (w as unknown as { grow(): void }).grow();
        for (const p of w.pads) seen.set(p.id, p);
      }
      gates = w.gates.length;
      expect(gates).toBeGreaterThan(WORLDS);
      // what he can always count on: mist is no floor, and of every blinking pair one is there
      const steps = [...seen.values()].filter((p) => p.kind !== 'mist').sort((a, b) => a.y0 - b.y0);
      let last = steps[0];
      for (const p of steps.slice(1)) {
        const from = last.y0 - (last.kind === 'lift' ? last.far : 0);
        const to = p.y0 + (p.kind === 'lift' ? p.far : 0);
        const reach = last.kind === 'gate' ? high(LAUNCH) - 60 : high(HOP) - 4;
        expect(to - from).toBeLessThanOrEqual(reach);
        last = p;
      }
      for (const p of steps) {
        expect(p.x0 - p.far * (p.kind === 'slide' ? 1 : 0)).toBeGreaterThanOrEqual(p.kind === 'gate' ? 0 : p.w / 2);
        expect(p.x0 + p.far * (p.kind === 'slide' ? 1 : 0)).toBeLessThanOrEqual(W - (p.kind === 'gate' ? 0 : p.w / 2));
      }
    }
  });

  test('blinking steps come in pairs, and one of the two is always there', () => {
    const w = new World(780, mulberry32(77));
    let pairs = 0;
    for (let y = 0; y < 60000; y += 300) {
      w.cam = y;
      (w as unknown as { grow(): void }).grow();
      const blinks = w.pads.filter((p) => p.kind === 'blink');
      for (const a of blinks) {
        const b = blinks.find((q) => q !== a && q.y0 === a.y0);
        expect(b).toBeTruthy();
        pairs++;
        for (let k = 0; k < 40; k++) expect(Math.max(Math.sin(a.p + k * 0.16), Math.sin(b!.p + k * 0.16)) * 3 + 1.7).toBeGreaterThan(0.5);
      }
      w.pads = w.pads.filter((p) => p.y0 > y);
    }
    expect(pairs).toBeGreaterThan(10);
  });

  test('it becomes harder, but gently, and never impossible', () => {
    expect(hardness(0)).toBe(0);
    expect(hardness(4000)).toBeLessThan(0.3);
    expect(hardness(1e6)).toBeLessThanOrEqual(1);
    // the first half minute has no nightmares and nothing that breaks
    for (let s = 0; s < 20; s++) {
      const w = new World(780, mulberry32(s));
      expect(w.pads.every((p) => p.y0 > 1500 || p.kind === 'pad' || p.kind === 'slide')).toBe(true);
      expect(w.foes.filter((f) => f.y < 1300)).toEqual([]);
    }
  });
});

describe('bouncing', () => {
  test('he bounces by himself, and passes through a step from below', () => {
    const w = empty([{ y: 0 }, { y: 150 }]);
    drop(w, 180, 30);
    const e = run(w, 0.9).filter((q) => q.k === 'hop');
    expect(e.map((q) => q.y)).toEqual([0]);
    expect(run(w, 0.6).filter((q) => q.k === 'hop').map((q) => q.y)).toEqual([150]);
  });

  test('the middle of a step is worth more, and a row of them multiplies the points', () => {
    const w = empty(Array.from({ length: 30 }, (_, i) => ({ y: i * 120 })));
    drop(w, 180, 30);
    let perfect = 0;
    for (let i = 0; i < 60 * 14; i++) {
      w.advance(1 / 60, 180);
      for (const e of w.events.splice(0)) if (e.k === 'hop') perfect = Math.max(perfect, e.perfect);
    }
    expect(perfect).toBeGreaterThan(CHAIN_STEP);
    expect(w.mult).toBeGreaterThan(1);
    expect(w.mult).toBeLessThanOrEqual(MAX_MULT);
    // at the edge the row is over
    const before = w.chain;
    const y = Math.floor(w.hero.y / 120) * 120 + 240;
    drop(w, 180 + 30, y + 20);
    run(w, 0.15, 210);
    expect(w.streak).toBe(0);
    expect(w.chain).toBeLessThan(before);
  });

  test('hopping up and down on one step gives nothing', () => {
    const w = empty([{ y: 0 }]);
    drop(w, 180, 30);
    run(w, 3);
    const score = w.score;
    const joy = w.joy;
    run(w, 6);
    expect(w.score).toBe(score);
    expect(w.joy).toBe(joy);
    expect(w.streak).toBe(1);
  });

  test('the sky goes round: out on the right, in on the left', () => {
    expect(wrap(370)).toBe(10);
    expect(wrap(-10)).toBe(350);
    expect(apart(5, 355)).toBe(10);
    const w = empty([{ y: 0, x: 40 }]);
    drop(w, 355, 40);
    const e = run(w, 0.5, 395).filter((q) => q.k === 'hop');
    expect(e.length).toBe(1);
  });

  test('springs, beds, bubbles and slippers throw him higher', () => {
    const top = (o: Partial<Pad>, set: (w: World) => void = () => {}) => {
      const w = empty([{ y: 0, ...o }]);
      set(w);
      drop(w, 180, 20);
      let best = 0;
      for (let i = 0; i < 90; i++) {
        w.advance(1 / 60, 180);
        best = Math.max(best, w.hero.y);
      }
      return best;
    };
    const plain = top({});
    expect(top({ kind: 'bubble' })).toBeGreaterThan(plain);
    expect(top({}, (w) => (w.hero.shoes = 3))).toBeGreaterThan(plain * 1.3);
    expect(top({ extra: 'spring' })).toBeGreaterThan(high(SPRING) * 0.9);
    expect(top({ extra: 'tramp' })).toBeGreaterThan(high(TRAMP) * 0.9);
  });

  test('cookies and bubbles carry him once; mist does not carry him at all', () => {
    for (const kind of ['cookie', 'bubble'] as const) {
      const w = empty([{ y: 0, kind }]);
      w.clouds = 0;
      drop(w, 180, 20);
      const e = run(w, 3);
      expect(e.filter((q) => q.k === 'hop').length).toBe(1);
      expect(e.some((q) => q.k === 'break')).toBe(true);
      expect(w.over).toBe(true);
    }
    const w = empty([{ y: 0, kind: 'mist' }]);
    drop(w, 180, 20);
    expect(run(w, 0.4).filter((q) => q.k === 'hop')).toEqual([]);
  });
});

describe('what he meets', () => {
  const foe = (kind: 'bat' | 'ghost' | 'ufo' | 'swirl', y: number, hp = 1) => ({ id: 7, kind, x: 180, y, x0: 180, y0: y, far: 0, pace: 0, p: 0, hp, hurt: 0 });

  test('on its head: the nightmare is gone and he bounces on', () => {
    const w = empty();
    w.foes = [foe('ghost', 100)];
    drop(w, 180, 150);
    const e = run(w, 0.3);
    expect(e.some((q) => q.k === 'pop' && q.stomp)).toBe(true);
    expect(w.hero.vy).toBeGreaterThan(0);
    expect(w.stomps).toBe(1);
  });

  test('from below it hurts: he loses height and his multiplier, not the run', () => {
    const w = empty([{ y: 0 }]);
    w.foes = [foe('bat', 150)];
    w.chain = 9;
    drop(w, 180, 60, 500);
    const e = run(w, 0.3);
    expect(e.some((q) => q.k === 'bonk')).toBe(true);
    expect(w.chain).toBeLessThan(9);
    expect(w.over).toBe(false);
    // and with a bubble around him nothing happens at all
    const s = empty([{ y: 0 }]);
    s.foes = [foe('bat', 150)];
    s.chain = 9;
    s.hero.shield = true;
    drop(s, 180, 60, 500);
    run(s, 0.3);
    expect(s.chain).toBe(9);
    expect(s.hero.shield).toBe(false);
  });

  test('a thrown star finds the nearest nightmare; a big one needs two', () => {
    const w = empty([{ y: 0 }]);
    w.foes = [foe('ufo', 420, 2)];
    w.foes[0].x = 90;
    drop(w, 180, 20);
    expect(w.shoot()).toBe(true);
    expect(run(w, 0.7).some((q) => q.k === 'hit')).toBe(true);
    w.shoot();
    expect(run(w, 0.7).some((q) => q.k === 'pop')).toBe(true);
  });

  test('stars fill the dream meter, and a full one is a Rainbow Rush', () => {
    const w = empty(Array.from({ length: 60 }, (_, i) => ({ y: i * 100 })));
    w.joy = 99.5;
    w.twinkles = [{ x: 180, y: 60, big: false, pull: 0, p: 0 }];
    drop(w, 180, 30);
    const e = run(w, 1.5);
    expect(e.find((q) => q.k === 'twinkle')).toBeTruthy();
    expect(e.find((q) => q.k === 'fly')).toMatchObject({ kind: 'rush' });
    expect(w.joy).toBeLessThan(50);
    const y = w.hero.y;
    const land = run(w, FLIGHTS.rush.lasts);
    expect(w.hero.y - y).toBeGreaterThan(1500);
    expect(land.some((q) => q.k === 'land')).toBe(true);
    expect(land.some((q) => q.k === 'hop')).toBe(true);
  });

  test('a cloud catches him once; the second time the run is over', () => {
    const w = empty();
    drop(w, 180, w.cam - 30);
    expect(run(w, 0.1).some((q) => q.k === 'saved')).toBe(true);
    expect(w.hero.vy).toBeGreaterThan(1000);
    const e = run(w, 4);
    expect(e.some((q) => q.k === 'fall')).toBe(true);
    expect(w.over).toBe(true);
    const score = w.score;
    run(w, 1);
    expect(w.score).toBe(score);
  });
});

test('through the clouds into the next world, and after the last one it starts again', () => {
  const r = play(mulberry32(12), { ...PILOTS.good, blind: 0, aim: 6 }, 420);
  expect(r.world).toBeGreaterThan(WORLDS);
  expect(r.w.along).toBeGreaterThanOrEqual(0);
  expect(r.w.along).toBeLessThanOrEqual(1);
  expect(r.score).toBeGreaterThan(r.metres + POINTS.world * r.world);
  // never more in the air than a phone can draw
  expect(r.w.pads.length).toBeLessThan(80);
  expect(r.w.twinkles.length).toBeLessThan(220);
});

test('a child gets somewhere, and practice pays', () => {
  const med = (name: string, f: (r: ReturnType<typeof play>) => number) => {
    const l = Array.from({ length: 15 }, (_, i) => f(play(mulberry32(50 + i * 13), PILOTS[name], 420))).sort((a, b) => a - b);
    return l[7];
  };
  expect(med('child', (r) => r.t)).toBeGreaterThan(45);
  expect(med('child', (r) => r.world)).toBeGreaterThanOrEqual(1);
  expect(med('good', (r) => r.score)).toBeGreaterThan(med('casual', (r) => r.score) * 1.5);
});
