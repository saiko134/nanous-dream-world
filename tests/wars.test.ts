import { describe, expect, test } from 'vitest';
import { ENDLESS_MAX_TROPHIES, endlessTrophies, warsCoins } from '../src/config/rewards';
import { ENERGY, energyForWars } from '../src/config/battlepass';
import { bossSheet } from '../src/games/dreamwars/bosses/parts';
import { MOUTH, RIGS, STAND, STEAM, calmPose, type Hang } from '../src/games/dreamwars/bosses/rigs';
import { BOSSES, BOSS_EVERY, LASTS, MAX_HEARTS, MAX_MULT, MAX_WEAPON, RAGE_AT, W, World, type BossKind, type DropKind, type GameEvent } from '../src/games/dreamwars/world';
import { SKILLS, flight } from './warsPilot';

const middle = (l: number[]) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
/** lets a world run with the plane standing still */
const run = (w: World, seconds: number, each?: (w: World) => void) => {
  const all: GameEvent[] = [];
  for (let i = 0; i < seconds * 60 && !w.over; i++) {
    w.step(1 / 60, { x: w.pilot.x, y: w.pilot.y });
    all.push(...w.events);
    w.events.length = 0;
    each?.(w);
  }
  return all;
};
/** puts a present right on the plane */
const give = (w: World, kind: DropKind) => {
  w.drops.push({ kind, x: w.pilot.x, y: w.pilot.y, vx: 0, vy: 0, t: 1, dead: false });
  w.step(1 / 60, { x: w.pilot.x, y: w.pilot.y });
};

describe('Dream Wars', () => {
  test('the same seed gives the same sky', () => {
    const a = flight(5, SKILLS.casual, 60);
    const b = flight(5, SKILLS.casual, 60);
    expect([a.score, a.pops, a.t, a.wave]).toEqual([b.score, b.pops, b.t, b.wave]);
  });

  test('three hits and it is over, with a moment of safety after each one', () => {
    const w = new World(760, 3);
    w.pilot.safe = 0;
    let hits = 0;
    let lastHit = -9;
    for (let i = 0; i < 60 * 600 && !w.over; i++) {
      // a rock right on top of him, all the time
      if (i % 10 === 0)
        w.foes.push({
          ...w.foes[0],
          id: 1e6 + i,
          kind: 'yarn',
          skin: 0,
          size: 0,
          x: w.pilot.x,
          y: w.pilot.y,
          vx: 0,
          vy: 0,
          r: 30,
          hp: 1e9,
          max: 1e9,
          t: 0,
          rot: 0,
          spin: 0,
          hit: 0,
          a: 0,
          b: 0,
          act: '',
          actT: 0,
          shots: 0,
          dead: false,
        });
      w.step(1 / 60, { x: 180, y: 640 });
      for (const e of w.events)
        if (e.e === 'ouch') {
          expect(w.t - lastHit).toBeGreaterThan(1);
          lastHit = w.t;
          if (!e.saved) hits++;
        }
      w.events.length = 0;
    }
    expect(w.over).toBe(true);
    expect(hits).toBe(MAX_HEARTS);
  });

  test('every present does what it promises', () => {
    const w = new World(760, 8);
    for (let i = 0; i < MAX_WEAPON + 2; i++) give(w, 'power');
    expect(w.pilot.weapon).toBe(MAX_WEAPON);
    for (const k of Object.keys(LASTS) as (keyof typeof LASTS)[]) {
      give(w, k);
      expect(w.pilot.left[k], k).toBeGreaterThan(LASTS[k] - 0.1);
    }
    w.pilot.hearts = 1;
    give(w, 'heart');
    expect(w.pilot.hearts).toBe(2);
    const before = w.meter;
    give(w, 'dust');
    expect(w.meter).toBeGreaterThan(before);
  });

  test('the shield takes the hit instead of a heart', () => {
    const w = new World(760, 8);
    give(w, 'shield');
    w.pilot.safe = 0;
    (w as unknown as { ouch(): void }).ouch();
    expect(w.pilot.hearts).toBe(MAX_HEARTS);
    expect(w.pilot.left.shield).toBe(0);
  });

  test('the MEOW only works when it is charged, and then clears the sky', () => {
    const w = new World(760, 12);
    w.pilot.safe = 99;
    run(w, 12);
    expect(w.roarNow()).toBe(false);
    w.meter = 1;
    const crowd = w.foes.length;
    expect(crowd).toBeGreaterThan(2);
    const pops = w.pops;
    expect(w.roarNow()).toBe(true);
    run(w, 1);
    expect(w.pops - pops).toBeGreaterThanOrEqual(crowd - 1);
    expect(w.meter).toBeLessThan(0.7);
  });

  /** the bosses of one flight, in the order they came, and in which wave */
  const parade = (seed: number, many: number) => {
    const w = new World(760, seed);
    const seen: BossKind[] = [];
    const at: number[] = [];
    for (let i = 0; i < 60 * 1600 && seen.length < many; i++) {
      w.pilot.safe = 9; // nothing can hurt him today
      w.pilot.weapon = MAX_WEAPON;
      for (const f of w.foes) if (f.kind !== 'boss' && f.y > 300) f.dead = true;
      if (w.boss && w.boss.act !== 'enter') w.boss.hp -= 4;
      if (w.boss && at.length === w.bosses) {
        seen.push(BOSSES[w.boss.skin]);
        at.push(w.wave);
      }
      w.step(1 / 60, { x: 180, y: 640 }); // a steady finger: the Vacuumizer pulls
      w.events.length = 0;
    }
    return { seen, at };
  };
  test('a boss after every third wave, all of them before anybody comes back, and never the same one twice', () => {
    const { seen, at } = parade(21, 13);
    expect(at.slice(0, 4)).toEqual([1, 2, 3, 4].map((n) => n * BOSS_EVERY));
    expect(new Set(seen.slice(0, 6)).size).toBe(6);
    expect(new Set(seen.slice(6, 12)).size).toBe(6);
    seen.forEach((k, i) => i && expect(k).not.toBe(seen[i - 1]));
  });
  test('nobody knows who comes first', () => {
    const first = Array.from({ length: 120 }, (_, i) => BOSSES[new World(760, i * 31 + 1).next]);
    for (const k of BOSSES) expect(first.filter((f) => f === k).length, k).toBeGreaterThan(7);
  });
  test('a boss waits in the wings until his pictures are there', () => {
    const w = new World(760, 5);
    w.wave = BOSS_EVERY;
    w.ready = false;
    run(w, 60, () => {
      w.pilot.safe = 9;
      expect(w.boss).toBeNull();
    });
    w.ready = true;
    let came = false;
    run(w, 10, () => {
      w.pilot.safe = 9;
      came ||= !!w.boss;
    });
    expect(came).toBe(true);
  });

  /** straight to a boss, who is there already */
  const duel = (kind: BossKind, seed = 7) => {
    const w = new World(760, seed);
    w.wave = BOSS_EVERY;
    w.next = BOSSES.indexOf(kind);
    (w as unknown as { sendBoss(): void }).sendBoss();
    const all = run(w, 2.7, () => {
      w.pilot.safe = 9;
      w.boss!.hp = w.boss!.max;
    });
    expect(BOSSES[w.boss!.skin]).toBe(kind);
    return { w, all };
  };
  test.each(BOSSES)('%s: three tricks, each with a warning, and one big temper', (kind) => {
    const { w } = duel(kind);
    const all = run(w, 45, () => {
      w.pilot.safe = 9;
      if (w.boss) w.boss.hp = w.boss.max;
    });
    const acts = new Set(all.flatMap((e) => (e.e === 'charge' ? [e.act] : [])));
    expect([...acts].sort()).toEqual([`${kind}-big`, `${kind}-one`, `${kind}-two`]);
    expect(all.filter((e) => e.e === 'throw' || e.e === 'aimed').length).toBeGreaterThan(8);
    expect(all.some((e) => e.e === 'rage')).toBe(false);
    // from here on he is angry, once
    const mad = run(w, 20, () => {
      w.pilot.safe = 9;
      if (w.boss) w.boss.hp = w.boss.max * (RAGE_AT - 0.05);
    });
    expect(mad.filter((e) => e.e === 'rage').length).toBe(1);
    expect(w.boss!.size).toBe(1);
    // and when he is gone, so is everything he threw
    w.boss!.hp = 0.01;
    w.bullets.push({ ...w.bullets[0], x: w.boss!.x, y: w.boss!.y });
    const end = run(w, 3, () => (w.pilot.safe = 9));
    expect(end.filter((e) => e.e === 'bossDown').length).toBe(1);
    expect(w.beams.length).toBe(0);
  });
  test.each(['moon', 'kraken', 'duck'] as const)('%s: a beam hurts nobody before the warning is over', (kind) => {
    const { w } = duel(kind);
    let hit = 0;
    let shone = 0;
    for (let i = 0; i < 60 * 40; i++) {
      w.shots.length = 0;
      w.foes = w.foes.filter((f) => f.kind === 'boss');
      w.pilot.safe = 0;
      w.pilot.hearts = 3;
      w.pilot.left.shield = 0;
      w.boss!.hp = w.boss!.max;
      const q = w.beams.find((b) => !b.dead);
      const early = !!q && w.beams.every((b) => b.wait > 1 / 30);
      const x = q ? q.x : 180;
      w.step(1 / 60, { x, y: 640 });
      if (w.beams.some((b) => b.wait <= 0 && !b.dead)) shone++;
      if (w.events.some((e) => e.e === 'ouch')) {
        expect(early).toBe(false);
        hit++;
      }
      w.events.length = 0;
    }
    expect(shone).toBeGreaterThan(20);
    expect(hit).toBeGreaterThan(0);
  });
  test('a gherkin lands where the mark was and falls into slices', () => {
    const { w } = duel('cucumber');
    let split = 0;
    let marks: { x: number; y: number }[] = [];
    for (let i = 0; i < 60 * 40; i++) {
      w.pilot.safe = 9;
      w.boss!.hp = w.boss!.max;
      w.step(1 / 60, { x: 180, y: 640 });
      for (const e of w.events)
        if (e.e === 'split') {
          split++;
          expect(marks.some((m) => Math.hypot(m.x - e.x, m.y - e.y) < 14)).toBe(true);
          expect(w.shots.filter((o) => o.kind === 'slice' && Math.hypot(o.x - e.x, o.y - e.y) < 20).length).toBeGreaterThanOrEqual(6);
        }
      w.events.length = 0;
      marks = w.shots.filter((o) => o.kind === 'pickle').map((p) => ({ x: p.x + p.vx * (p.a - p.t), y: p.b }));
    }
    expect(split).toBeGreaterThan(3);
  });
  test.each(BOSSES)('%s is complete: every part that is hung up has a picture, in every mood', (kind) => {
    const { cells, w, h } = bossSheet(kind);
    expect(w).toBeLessThanOrEqual(1024);
    expect(h).toBeLessThanOrEqual(1024);
    const used = new Set<string>();
    const hang = ((part: string, x: number, y: number, rot = 0, sx = 1, sy = 1) => {
      used.add(part);
      expect(cells, part).toHaveProperty(part);
      for (const v of [x, y, rot, sx, sy]) expect(Number.isFinite(v), part).toBe(true);
    }) as unknown as Hang;
    hang.light = ((_: string, x: number, y: number, sx: number, sy: number) => {
      for (const v of [x, y, sx, sy]) expect(Number.isFinite(v)).toBe(true);
    }) as Hang['light'];
    for (const act of ['enter', 'move', 'one', 'two', 'big', 'rage'] as const)
      for (const [wind, go, rage, down] of [
        [0, 0, 0, 0],
        [1, 0, 0, 0],
        [0, 1, 1, 0],
        [0, 0, 1, 1],
      ])
        for (const t of [0, 0.7, 2.13]) RIGS[kind](hang, { ...calmPose(t), act, wind, go, kick: go, side: t > 1 ? 1 : -1, rage, down, hit: 0.5, lx: 0.4, ly: -0.8, vx: 0.6 });
    expect(used.size).toBeGreaterThan(7);
    expect(STAND[kind].s).toBeGreaterThan(0.5);
    expect(MOUTH[kind].length).toBe(2);
    expect(STEAM[kind].length).toBe(2);
  });

  test('whoever he leaves alone goes away again, so the boss always comes', () => {
    const w = new World(760, 30);
    w.wave = 5; // clouds and saucers join in
    let boss = 0;
    run(w, 100, () => {
      w.pilot.safe = 9;
      w.bullets.length = 0; // he does not shoot at all
      if (w.boss && !boss) boss = w.t;
    });
    expect(boss).toBeGreaterThan(20);
  });

  test('it gets harder and never fills up without end', () => {
    let most = 0;
    let mult = 1;
    const w = flight(4, SKILLS.good, 600, (g) => {
      most = Math.max(most, g.foes.length + g.shots.length + g.drops.length + g.bullets.length);
      mult = Math.max(mult, g.mult);
      for (const f of g.foes) expect(f.x > -91 && f.x < W + 91).toBe(true);
    });
    expect(w.over).toBe(true); // endless, but nobody flies for ever
    expect(most).toBeLessThan(420);
    expect(mult).toBeLessThanOrEqual(MAX_MULT);
  });

  test('fun for everybody: a beginner gets into the air, a good player gets much further', () => {
    const seeds = Array.from({ length: 15 }, (_, i) => i + 1);
    const child = seeds.map((s) => flight(s * 7, SKILLS.child, 600));
    const good = seeds.map((s) => flight(s * 7, SKILLS.good, 600));
    expect(middle(child.map((w) => w.t))).toBeGreaterThan(40);
    expect(middle(good.map((w) => w.t))).toBeGreaterThan(middle(child.map((w) => w.t)));
    expect(middle(good.map((w) => w.score))).toBeGreaterThan(middle(child.map((w) => w.score)) * 1.7);
    // a run of five, six minutes is worth about as much as in the other games: some levels full of trophies, not hundreds
    const trophies = middle(good.map((w) => endlessTrophies('dreamwars', w.score)));
    expect(trophies).toBeGreaterThan(45);
    expect(trophies).toBeLessThan(340);
  });

  test('it climbs slowly enough: 25,000 points is no wall, for a casual player neither', () => {
    const seeds = Array.from({ length: 21 }, (_, i) => i * 11 + 2);
    const casual = seeds.map((s) => flight(s, SKILLS.casual, 900).score);
    const good = seeds.map((s) => flight(s, SKILLS.good, 900).score);
    expect(middle(casual)).toBeGreaterThan(32000);
    expect(middle(good)).toBeGreaterThan(42000);
    // and nobody hangs in the air for ever
    expect(Math.max(...good)).toBeLessThan(200000);
  });

  test('every wave is a little harder than the last one of its kind, with a breather after a boss', () => {
    const w = new World(760, 1);
    const at = (n: number) => ((w.wave = n), w.heat);
    for (let n = 1; n < 40; n++) {
      if (n % BOSS_EVERY !== 0) expect(at(n + 1), `${n}`).toBeGreaterThan(at(n));
      else if (n > BOSS_EVERY) expect(at(n + 1)).toBeLessThan(at(n));
      expect(at(n + BOSS_EVERY)).toBeGreaterThan(at(n));
    }
  });

  test('the rewards have a ceiling', () => {
    expect(endlessTrophies('dreamwars', 1e12)).toBe(ENDLESS_MAX_TROPHIES);
    expect(warsCoins(1e9, true)).toBe(175);
    expect(warsCoins(100, true)).toBe(0);
    expect(energyForWars(1e9)).toBe(ENERGY.blocksMax);
  });
});
