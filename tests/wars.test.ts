import { describe, expect, test } from 'vitest';
import { ENDLESS_MAX_TROPHIES, endlessTrophies, warsCoins } from '../src/config/rewards';
import { ENERGY, energyForWars } from '../src/config/battlepass';
import { bossSheet } from '../src/games/dreamwars/bosses/parts';
import { MOUTH, RIGS, STAND, STEAM, calmPose, type Hang } from '../src/games/dreamwars/bosses/rigs';
import { AIM, BOSSES, BOSS_EVERY, MOODS, LASTS, MAX_HEARTS, MAX_MULT, MAX_WEAPON, RAGE_AT, SHOW_AT, W, World, type BossKind, type DropKind, type GameEvent } from '../src/games/dreamwars/world';
import { PERKS, PERK_MAP, type Perk } from '../src/games/dreamwars/perks';
import { SHEET } from '../src/games/dreamwars/sheet';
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
    let before = 0;
    for (let i = 1; i < MAX_WEAPON + 3; i++) {
      // every step of the gun is really stronger than the one before
      if (i <= MAX_WEAPON) expect(w.power).toBeGreaterThan(before);
      before = w.power;
      give(w, 'power');
    }
    expect(w.pilot.weapon).toBe(MAX_WEAPON);
    for (const k of Object.keys(LASTS) as (keyof typeof LASTS)[]) {
      give(w, k);
      expect(w.pilot.left[k], k).toBeGreaterThan(LASTS[k] - 0.1);
    }
    w.pilot.hearts = 1;
    give(w, 'heart');
    expect(w.pilot.hearts).toBe(2);
    const dust = w.meter;
    give(w, 'dust');
    expect(w.meter).toBeGreaterThan(dust);
  });

  test('two of the same present make a super one, until it runs out', () => {
    for (const k of Object.keys(LASTS) as (keyof typeof LASTS)[]) {
      const w = new World(760, 8);
      give(w, k);
      expect(w.pilot.plus[k], k).toBe(false);
      give(w, k);
      expect(w.pilot.plus[k], k).toBe(true);
      expect(w.pilot.left[k], k).toBeGreaterThan(LASTS[k]);
      expect(w.pilot.left[k], k).toBeLessThanOrEqual(LASTS[k] * 1.4);
      w.pilot.left[k] = 0.001;
      run(w, 0.1);
      expect(w.pilot.plus[k], k).toBe(false);
    }
  });

  test('a super bubble takes two hits, catnip takes them all', () => {
    const w = new World(760, 8);
    const ouch = () => ((w.pilot.safe = 0), (w as unknown as { ouch(): void }).ouch());
    give(w, 'shield');
    give(w, 'shield');
    ouch();
    expect(w.pilot.left.shield).toBeGreaterThan(0);
    ouch();
    expect(w.pilot.left.shield).toBe(0);
    expect(w.pilot.hearts).toBe(MAX_HEARTS);
    give(w, 'nip');
    ouch();
    expect(w.pilot.hearts).toBe(MAX_HEARTS);
  });

  test('a hit costs a heart and the chain, never anything he has collected', () => {
    const w = new World(760, 8);
    for (let i = 0; i < 4; i++) give(w, 'power');
    give(w, 'fish');
    w.pilot.perks.claws = 2;
    w.pilot.safe = 0;
    (w as unknown as { ouch(): void }).ouch();
    expect(w.pilot.weapon).toBe(5);
    expect(w.pilot.left.fish).toBeGreaterThan(5);
    expect(w.pilot.perks.claws).toBe(2);
    expect(w.pilot.hearts).toBe(MAX_HEARTS - 1);
  });

  test('lightning, yarn balls and catnip clean up by themselves', () => {
    for (const k of ['storm', 'orbit', 'nip'] as const) {
      const w = new World(760, 5);
      w.wave = 6;
      give(w, k);
      const near = k === 'storm' ? 200 : k === 'orbit' ? 50 : 20;
      const add = (w as unknown as { add(k: string, x: number, y: number, o: object): { dead: boolean } }).add.bind(w);
      const foes = [0, 1, 2].map((i) => add('ghost', w.pilot.x + (i - 1) * 6, w.pilot.y - near, { vy: 0, a: w.pilot.x, b: 0, r: 15, hp: 2.6 }));
      for (let i = 0; i < 60 * 3; i++) {
        w.bullets.length = 0;
        (w as unknown as { gun: number }).gun = 9;
        w.step(1 / 60, { x: w.pilot.x, y: w.pilot.y });
        w.events.length = 0;
      }
      expect(foes.filter((f) => f.dead).length, k).toBeGreaterThan(0);
    }
  });

  test('popping a lot is rewarded: presents fall out of a full sky', () => {
    let treats = 0;
    let pops = 0;
    const w = flight(3, SKILLS.good, 200, (g) => (treats += g.events.filter((e) => e.e === 'treat').length));
    pops = w.pops;
    expect(treats).toBeGreaterThan(5);
    expect(pops / treats).toBeGreaterThan(14);
  });

  test('a boss leaves three different presents, and every one of them does something', () => {
    for (const p of PERKS) {
      expect(SHEET.cells, p.id).toHaveProperty(p.icon);
      expect(p.text.length, p.id).toBeLessThan(48);
    }
    const w = new World(760, 4);
    const pick = (p: Perk) => ((w.offer = [p]), w.choose(p));
    const power = w.power;
    pick('claws');
    expect(w.power).toBeGreaterThan(power * 1.2);
    pick('paws');
    expect(w.power).toBeGreaterThan(power * 1.35);
    pick('comets');
    expect(w.power).toBeGreaterThan(power * 2);
    w.pilot.hearts = 1;
    pick('heart');
    expect([w.pilot.hearts, w.pilot.most]).toEqual([MAX_HEARTS + 1, MAX_HEARTS + 1]);
    pick('clock');
    expect(w.lasts('laser')).toBeGreaterThan(LASTS.laser * 1.3);
    pick('chick');
    expect(w.chicks()).toHaveLength(1);
    // what was not offered cannot be taken
    w.offer = ['purr', 'lucky', 'fishy'];
    w.choose('nine');
    expect(w.perk('nine')).toBe(0);
    expect(w.offer).not.toBeNull();
    // nine lives: once
    w.offer = null;
    pick('nine');
    w.pilot.hearts = 1;
    const ouch = () => ((w.pilot.safe = 0), (w.pilot.left.shield = 0), (w as unknown as { ouch(): void }).ouch());
    ouch();
    expect([w.over, w.pilot.hearts, w.perk('nine')]).toEqual([false, 2, 0]);
    ouch();
    ouch();
    expect(w.over).toBe(true);
    // nobody gets more than there is
    const all = new World(760, 6);
    for (let i = 0; i < 60; i++) {
      const offer = (all as unknown as { gifts(): Perk[] }).gifts();
      expect(new Set(offer).size).toBe(offer.length);
      if (!offer.length) break;
      all.offer = offer;
      all.choose(offer[0]);
    }
    for (const p of PERKS) expect(all.perk(p.id), p.id).toBe(PERK_MAP[p.id].max);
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
  test.each(BOSSES)('%s: even the strongest plane gets to see everything he can do', (kind) => {
    for (const [weapon, perks] of [
      [2, {}],
      [MAX_WEAPON, { claws: 6, paws: 5, comets: 3, chick: 2, fishy: 3 }],
    ] as const) {
      const w = new World(760, 11);
      w.pilot.weapon = weapon;
      w.pilot.perks = { ...perks };
      w.wave = BOSS_EVERY * 3;
      w.bosses = 2;
      w.next = BOSSES.indexOf(kind);
      (w as unknown as { sendBoss(): void }).sendBoss();
      let fight = 0;
      let rest = 9;
      const acts: string[] = [];
      for (let i = 0; i < 60 * 120 && w.bosses === 2; i++) {
        w.pilot.safe = 9;
        // everything at once, all the time
        if (weapon === MAX_WEAPON) for (const k of ['fish', 'wing', 'storm', 'nip'] as const) w.pilot.left[k] = 5;
        if (weapon === MAX_WEAPON && w.meter < 1 && i % 300 === 0) w.meter = 1;
        w.roarNow();
        const b = w.boss!;
        w.step(1 / 60, { x: b.x, y: 640 });
        if (b.act !== 'enter') fight += 1 / 60;
        rest = Math.min(rest, b.hp / b.max);
        for (const e of w.events) {
          if (e.e === 'charge') acts.push(e.act.split('-')[1]);
          if (e.e === 'stage') expect(rest).toBeCloseTo(SHOW_AT, 1);
          if (e.e === 'rage') expect(rest).toBeCloseTo(RAGE_AT, 1);
        }
        w.events.length = 0;
      }
      expect(w.bosses).toBe(3);
      // his showpiece comes twice at least: once by itself and once in his temper
      expect(acts.filter((a) => a === 'big').length, `weapon ${weapon}`).toBeGreaterThanOrEqual(2);
      expect(fight, `weapon ${weapon}`).toBeGreaterThan(9);
      expect(fight, `weapon ${weapon}`).toBeLessThan(75);
      expect(w.offer).toHaveLength(3);
    }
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
    const w = flight(4, SKILLS.good, 1500, (g) => {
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
    expect(middle(good.map((w) => w.score))).toBeGreaterThan(middle(child.map((w) => w.score)) * 1.05);
    // a run of ten minutes is worth about seven finished levels, not a whole world
    const trophies = middle(good.map((w) => endlessTrophies('dreamwars', w.score)));
    expect(trophies).toBeGreaterThan(140);
    expect(trophies).toBeLessThan(340);
    // and never faster than the leaderboard believes (250 points a second)
    for (const w of good) expect(w.score / w.t).toBeLessThan(230);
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
      // hardly a step at all
      else expect(at(n + 1) - at(n), `${n}`).toBeLessThan(0.25);
      expect(at(n + BOSS_EVERY)).toBeGreaterThan(at(n));
    }
  });

  test('the stretch between two bosses is never empty for long, and never a wall', () => {
    let quiet = 0;
    let time = 0;
    let most = 0;
    let captains = 0;
    for (const s of [3, 11, 19])
      flight(s, SKILLS.casual, 330, (g, dt) => {
        captains += g.events.filter((e) => e.e === 'captain').length;
        if (g.boss || g.wave < 3 || g.wave > 9) return;
        time += dt;
        const busy = g.foes.filter((f) => f.kind !== 'crate' && f.y > 0).length + g.shots.length;
        if (busy <= 1) quiet += dt;
        most = Math.max(most, busy);
      });
    expect(time).toBeGreaterThan(150);
    // before 2.1 this was more than half of the time
    expect(quiet / time).toBeLessThan(0.28);
    expect(most).toBeLessThan(46);
    expect(captains).toBeGreaterThan(15);
  });

  test('a captain shows where he is going to shoot, and that is where it goes', () => {
    const DT = 1 / 60;
    for (const skin of [0, 1, 2, 3]) {
      const g = new World(760, 5);
      const w = g as any;
      g.wave = 7;
      w.captain();
      const f = g.foes.at(-1)!;
      f.skin = skin;
      f.hp = f.max = 1e9;
      let shown = 0;
      let lanes: ReturnType<World['lanes']> = [];
      let fired = false;
      for (let i = 0; i < 60 * 9 && !fired; i++) {
        // he keeps flying from one side to the other
        g.pilot.x = 180 + Math.sin(i / 25) * 140;
        g.pilot.safe = 9;
        g.shots.length = 0;
        g.foes = [f];
        if (f.act === 'aim') {
          shown += DT;
          if (f.actT > AIM.hold - 0.05) lanes = g.lanes(f);
        }
        g.events.length = 0;
        g.step(DT, { x: g.pilot.x, y: 600 });
        fired = g.events.some((e) => e.e === 'salvo');
      }
      expect(fired, String(skin)).toBe(true);
      // long enough to see it and get away
      expect(shown).toBeGreaterThan(0.85);
      const thrown = skin ? g.shots : g.foes.filter((o) => o.kind === 'bat');
      expect(thrown).toHaveLength(lanes.length);
      thrown.forEach((o, i) => {
        if (skin) expect(Math.atan2(o.vy, o.vx)).toBeCloseTo(lanes[i].a, 5);
        expect(Math.abs(o.x - lanes[i].x)).toBeLessThan(12);
      });
      if (skin) for (const s of g.shots) expect(s.by).toBe(skin);
    }
  });

  test('every wave has a mood that is not the one before it', () => {
    const w = new World(760, 4);
    let last = -1;
    for (let i = 0; i < 40; i++) {
      (w as unknown as { nextWave(): void }).nextWave();
      if (w.wave < 2) continue;
      expect(MOODS[w.mood].from).toBeLessThanOrEqual(w.wave);
      expect(w.mood).not.toBe(last);
      last = w.mood;
    }
  });

  test('the rewards have a ceiling', () => {
    expect(endlessTrophies('dreamwars', 1e12)).toBe(ENDLESS_MAX_TROPHIES);
    expect(warsCoins(1e9, true)).toBe(175);
    expect(warsCoins(100, true)).toBe(0);
    expect(energyForWars(1e9)).toBe(ENERGY.blocksMax);
  });
});
