/** Mission 30: who is in which barrel? They hop in, the barrels change places, and you point. */
import * as THREE from 'three';
import { haptic, sfx } from '../../core/feedback';
import { clamp, mulberry32 } from '../../core/util';
import type { Actor, Who } from '../actors';
import { bot } from '../bot';
import type { Play } from '../director';
import { tween } from '../diorama';
import { Face } from '../faces';
import { planks, ropeCoil } from '../kit';
import { until } from '../plans/walk';
import { arc, cheer, useArcade } from '../run/arcade';
import { thing } from '../sets';
import { model } from '../things';

const NAME: Partial<Record<Who, string>> = { otis: 'Otis', marigold: 'Marigold', teal: 'Teal', wren: 'Wren' };
const WARM: Partial<Record<Who, string>> = { otis: '#b8ec7a', marigold: '#ffb45a', teal: '#7af0dc', wren: '#a9c8ff' };
interface Round {
  who: Who[];
  tubs: number;
  swaps: number;
  /** seconds for one change of places */
  pace: number;
  /** two changes at the same time */
  both?: boolean;
}
const ROUNDS: Round[] = [
  { who: ['otis'], tubs: 3, swaps: 4, pace: 0.62 },
  { who: ['marigold'], tubs: 3, swaps: 6, pace: 0.46 },
  { who: ['otis', 'marigold'], tubs: 4, swaps: 6, pace: 0.5 },
  { who: ['teal'], tubs: 5, swaps: 8, pace: 0.4 },
  { who: ['teal', 'otis', 'marigold'], tubs: 5, swaps: 6, pace: 0.56, both: true },
  { who: ['wren'], tubs: 5, swaps: 11, pace: 0.34 },
];
const PLACES: Record<number, [number, number][]> = {
  3: [[-1.95, 0.4], [0, 1.5], [1.95, 0.4]],
  4: [[-1.25, -0.9], [1.25, -0.9], [-1.25, 1.9], [1.25, 1.9]],
  5: [[-1.15, -1.3], [1.15, -1.3], [-2.05, 1.2], [2.05, 1.2], [0, 2.4]],
};
interface Tub {
  g: THREE.Group;
  lid: THREE.Group;
  /** how far the lid is open */
  open: number;
  want: number;
  at: number;
  who: Who | null;
  done: boolean;
  shake: number;
  home: THREE.Vector3;
}
const tub = (i: number) => {
  const g = new THREE.Group();
  const c = [['#a8663a', '#d8965c'], ['#9a5a34', '#cc8850'], ['#b07242', '#e0a468']][i % 3];
  g.add(
    thing((b) => {
      b.lathe([[0.001, 0], [0.66, 0], [0.8, 0.45], [0.84, 0.85], [0.78, 1.35], [0.7, 1.35], [0.7, 0.2], [0.001, 0.2]], { color: c[0], top: c[1], finish: 'satin' });
      for (const [h, r] of [[0.22, 0.75], [1.14, 0.83]]) b.torus(r, 0.055, { y: h, rx: Math.PI / 2, color: '#ffc65a', finish: 'metal' });
      b.cyl(0.69, 0.69, 0.02, { y: 1.0, color: '#3a1e28' });
      for (let k = 0; k < 10; k++) b.box(0.025, 1.1, 0.03, { x: Math.cos(k * 0.628) * 0.82, z: Math.sin(k * 0.628) * 0.82, y: 0.7, color: '#7a4524' });
    }),
  );
  const lid = new THREE.Group();
  lid.add(
    thing((b) => {
      b.cyl(0.84, 0.84, 0.14, { z: 0.8, y: 0.05, color: c[1], top: '#f0bd84', seg: 28 });
      b.torus(0.8, 0.05, { z: 0.8, y: 0.1, rx: Math.PI / 2, color: '#ffc65a', finish: 'metal' });
      b.sphere(0.15, { z: 0.8, y: 0.2, color: '#ff7a5c', finish: 'gloss' });
    }),
  );
  lid.position.set(0, 1.36, -0.8);
  g.add(lid);
  return { g, lid };
};

export async function barrels(p: Play) {
  const { d } = p;
  const r = mulberry32(Math.floor(Math.random() * 999));
  for (const k of [...d.actors.keys()]) d.out(k);
  const me = d.cast('klein', [0, 0, 4.7], Math.PI);
  me.pose('sit', 0);
  const family = (['otis', 'marigold', 'teal', 'wren'] as Who[]).map((w, i) => {
    const a = d.cast(w, [-2.4 + i * 1.6, 0, -2.7], 0);
    a.pose('sit', 0);
    return [w, a] as const;
  });
  const cat = Object.fromEntries(family) as Record<Who, Actor>;
  const side = (w: Who) => new THREE.Vector3(-2.4 + family.findIndex(([k]) => k === w) * 1.6, 0, -2.7);
  d.light({ sky: '#fff4e0', ground: '#c09a98', hemi: 1.45, key: '#fff0cc', keyAt: [-5, 10, 8], keyK: 2.2, fill: '#bfd8ff', fillK: 0.6, env: 0.4, lamp: '#ffc070', lampK: 0, lampFar: 10 });
  d.look({ at: [0, 0.7, 1.2], w: 6.1, h: 8.2, pitch: 0.62 }, true);
  const stuff = thing((b) => {
    planks(b, 11, 9.5, { y: 0.01, z: 2.2, n: 9, colors: ['#a8713f', '#9a6538', '#b57d49'] });
    ropeCoil(b, [-2.5, 0.05, 5.4], 0.55, 3);
  });
  d.scene.add(stuff);
  const have = new Set<Who>();
  const faces = () => arc({ slots: family.map(([w]) => ({ pic: <Face who={w} size={34} />, on: have.has(w) })) });
  let begun = false;
  let tubs: Tub[] = [];
  let pick: ((t: Tub) => void) | null = null;
  const AT = new THREE.Vector3();
  const spot = (t: Tub) => d.spot(AT.copy(t.g.position).add(new THREE.Vector3(0, 0.7, 0.3)));
  p.on({
    down: (x, y) => {
      if (!begun) {
        begun = true;
        arc({ ready: null });
        sfx('djGo');
        return;
      }
      if (!pick) return;
      const near = tubs.filter((t) => !t.done).map((t) => ({ t, q: spot(t) })).sort((a, b) => Math.hypot(a.q.x - x, a.q.y - y) - Math.hypot(b.q.x - x, b.q.y - y))[0];
      if (near && Math.hypot(near.q.x - x, near.q.y - y) < d.size.w * 0.17) pick(near.t);
    },
  });
  arc({ ready: { title: 'Wie zit waar?', text: 'Ze springen in een ton. Blijf kijken als de tonnen wisselen, en wijs dan aan.', how: 'tap' }, road: { k: 0, marks: [] } });
  faces();
  let idle = 0;
  bot(() => {
    if (!begun) return { do: 'tap', x: d.size.w / 2, y: d.size.h * 0.6 };
    if (!pick || idle < 0.5) return { do: 'wait' };
    const t = tubs.find((q) => q.who && !q.done) ?? tubs.find((q) => !q.done);
    return t ? { do: 'tap', ...spot(t) } : { do: 'wait' };
  });
  const off = p.tick((dt, t) => {
    idle += dt;
    for (const q of tubs) {
      q.open += (q.want - q.open) * (1 - Math.exp(-14 * dt));
      q.lid.rotation.x = -q.open * 2.5;
      q.shake = Math.max(0, q.shake - dt);
      q.g.rotation.z = Math.sin(t * 34) * 0.07 * Math.min(1, q.shake * 3);
      // who sits in the dark for a long time starts to giggle
      if (pick && q.who && !q.done && idle > (p.help ? 2.5 : 7) && Math.floor(t * 0.6 + q.at) % 2 === 0 && q.shake <= 0) {
        q.shake = 0.4;
        sfx('homeSqueak', { pitch: 2, gain: 0.25 });
      }
    }
  });
  await until(p, () => begun);
  /** one hop over the rim */
  const hop = (a: Actor, to: THREE.Vector3, high: number, time: number) => {
    const from = a.root.position.clone();
    a.root.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
    a.pose('stand', 0.1);
    return tween(d, time, (k) => {
      a.root.position.lerpVectors(from, to, k);
      a.root.position.y = from.y + (to.y - from.y) * k + Math.sin(k * Math.PI) * high;
    });
  };
  const score = { good: 0, wrong: 0 };
  for (const [n, round] of ROUNDS.entries()) {
    if (p.gone) return;
    const joke = round.who[0] === 'wren';
    const places = PLACES[round.tubs];
    d.look({ at: [0, 0.7, 1.2], w: round.tubs === 3 ? 5.8 : 6.1, h: 8.2, pitch: 0.62 }, false, 2);
    tubs = places.map(([x, z], i) => {
      const { g, lid } = tub(i);
      const home = new THREE.Vector3(x, 0, z);
      g.position.copy(home).setY(7 + i * 1.3);
      d.scene.add(g);
      return { g, lid, open: 0, want: 0, at: i, who: null, done: false, shake: 0, home };
    });
    // they come down on the jetty one after the other
    await Promise.all(
      tubs.map(async (t, i) => {
        await p.wait(i * 0.09);
        const y = t.g.position.y;
        await tween(d, 0.42, (k) => (t.g.position.y = y * (1 - k * k)));
        sfx('homeKnock', { pitch: 0.9 + i * 0.1, gain: 0.7 });
        d.fx.burst('puff', t.g.position.clone().setY(0.1), { n: 6, color: '#ffe9c8', speed: 1.8, size: 0.4, life: 0.5 });
      }),
    );
    cheer(round.who.map((w) => NAME[w]).join(round.who.length > 2 ? ', ' : ' en '), 0.5, 0.2, true);
    for (const t of tubs) t.want = 1;
    sfx('homeJingle', { gain: 0.5 });
    await p.wait(0.35);
    const free = tubs.map((_, i) => i).sort(() => r() - 0.5);
    for (const [i, w] of round.who.entries()) {
      const t = tubs[free[i]];
      sfx('djHop');
      await hop(cat[w], t.home.clone().setY(0.35), 2.5, 0.6);
      cat[w].root.rotation.y = 0;
      t.who = w;
      t.shake = 0.3;
      sfx('homeSoft');
    }
    await p.wait(0.35);
    for (const t of tubs) t.want = 0;
    sfx('cupboardClose', { gain: 0.6 });
    await p.wait(0.3);
    for (const w of round.who) cat[w].root.visible = false;
    if (joke) {
      // whoever closes his eyes now has lost already
      cheer('Ogen dicht, zegt Wren', 0.5, 0.3, true);
      await p.wait(0.5);
      for (const t of tubs) t.who = null;
      sfx('djWhee', { gain: 0.4, pitch: 1.5 });
    }
    // and now: round and round
    let last = '';
    for (let s = 0; s < round.swaps; s++) {
      const list = tubs.map((_, i) => i);
      const mine = list.filter((i) => tubs[i].who);
      let a = mine.length && r() < 0.72 ? mine[Math.floor(r() * mine.length)] : Math.floor(r() * list.length);
      let b = a;
      for (let tries = 0; tries < 20 && (b === a || `${Math.min(a, b)}${Math.max(a, b)}` === last); tries++) b = Math.floor(r() * list.length);
      if (b === a) b = (a + 1) % list.length;
      last = `${Math.min(a, b)}${Math.max(a, b)}`;
      const pairs = [[a, b]];
      if (round.both && s % 2) {
        const rest = list.filter((i) => i !== a && i !== b);
        pairs.push([rest[0], rest[1]]);
      }
      a = b = 0;
      sfx('whoosh', { gain: 0.35, pitch: 0.9 + s * 0.04 });
      const go = pairs.map(([i, k]) => ({ i: tubs[i], k: tubs[k], from: tubs[i].home.clone(), to: tubs[k].home.clone() }));
      await tween(d, round.pace * (p.help ? 1.35 : 1), (q) => {
        const e = q * q * (3 - 2 * q);
        for (const { i, k, from, to } of go) {
          const mid = from.clone().add(to).multiplyScalar(0.5);
          const arm = from.clone().sub(mid);
          const turn = (v: THREE.Object3D, sign: number) => {
            const c = Math.cos(e * Math.PI), z = Math.sin(e * Math.PI);
            v.position.set(mid.x + sign * (arm.x * c - arm.z * z), Math.abs(Math.sin(q * Math.PI * 2)) * 0.1, mid.z + sign * (arm.x * z + arm.z * c));
          };
          turn(i.g, 1);
          turn(k.g, -1);
        }
      });
      for (const { i, k, from, to } of go) {
        i.home = to;
        k.home = from;
        i.g.position.copy(to);
        k.g.position.copy(from);
      }
      sfx('homeKnock', { gain: 0.35, pitch: 1.2 });
      await p.wait(0.05);
    }
    // pointing; who came out while you were looking for somebody else is not asked again
    const out = new Set<Who>();
    for (const who of round.who) {
      if (out.has(who)) continue;
      arc({ teach: `Waar is ${NAME[who]}?` });
      idle = 0;
      let tries = 0;
      await new Promise<void>((done) => {
        pick = (t) => {
          if (t.want) return;
          tries++;
          idle = 0;
          t.want = 1;
          haptic('light');
          sfx('cupboardOpen');
          const at = t.home.clone();
          const q = spot(t);
          const x = clamp(q.x / d.size.w, 0.25, 0.75);
          const y = clamp(q.y / d.size.h - 0.1, 0.2, 0.8);
          if (t.who) {
            const w = t.who;
            t.done = true;
            t.who = null;
            have.add(w);
            out.add(w);
            faces();
            const first = w === who && tries === 1;
            score.good++;
            cat[w].root.visible = true;
            cat[w].root.position.copy(at).setY(0.5);
            sfx('homeTask');
            sfx('djSpring', { gain: 0.5 });
            haptic('success');
            cheer(w === who ? (first ? 'In één keer!' : 'Gevonden!') : `${NAME[w]}!`, x, y, first);
            d.fx.burst('star', at.clone().setY(1.6), { n: 20, colors: [WARM[w]!, '#ffffff', '#ffe08a'], speed: 4, size: 0.34, life: 0.9 });
            void hop(cat[w], side(w), 3, 0.75).then(() => {
              cat[w].root.rotation.y = 0;
              cat[w].pose('sit', 0.2);
              cat[w].cat?.play('happy');
            });
            if (w === who) {
              pick = null;
              done();
            }
          } else {
            t.done = true;
            score.wrong++;
            // somebody else lives here
            const kind = ['visje', 'laars', 'sok', 'zeester', 'graat'][(n + tubs.indexOf(t)) % 5];
            const m = model(kind);
            m.scale.setScalar(0.8);
            m.position.copy(at).setY(1);
            d.scene.add(m);
            sfx(joke ? 'homeBoing' : 'homeNope', { gain: 0.6 });
            haptic('medium');
            t.shake = 0.4;
            cheer(joke ? ['Niet hier!', 'Ook niet!', 'Leeg!', 'Hihi!', 'Nergens?'][Math.min(4, tries - 1)] : { visje: 'Een vis?', laars: 'Een laars!', sok: 'Een sok!', zeester: 'Een zeester!', graat: 'Een graat!' }[kind]!, x, y);
            void tween(d, 0.9, (k) => {
              m.position.y = 1 + Math.sin(k * Math.PI) * 1.7;
              m.rotation.y = k * 7;
              m.scale.setScalar(0.8 * Math.min(1, (1 - k) * 4));
            }).then(() => d.scene.remove(m));
            if (!joke && tries === 2) p.oops();
            if (joke && tubs.every((q2) => q2.done)) {
              pick = null;
              done();
            }
          }
        };
      });
      await p.wait(0.5);
    }
    arc({ teach: null });
    p.next();
    p.cue((n + 1) / ROUNDS.length);
    arc({ road: { k: (n + 1) / ROUNDS.length, marks: [] } });
    await p.wait(joke ? 0.9 : 0.5);
    if (joke) break;
    for (const t of tubs) void tween(d, 0.4, (k) => (t.g.position.y = -k * k * 4)).then(() => d.scene.remove(t.g));
    sfx('homeSplash', { gain: 0.3 });
    await p.wait(0.45);
  }
  off();
  // she was there all the time
  const w = cat.wren;
  w.root.visible = true;
  w.pose('loaf', 0);
  w.root.rotation.y = Math.PI;
  w.root.position.set(0, 0.78, 4.95);
  d.look({ at: [0, 0.9, 4], w: 4.2, h: 5.4, pitch: 0.3 }, false, 2.4);
  await p.wait(0.7);
  have.add('wren');
  faces();
  sfx('djBigStar');
  haptic('success');
  cheer('Op je rug!', 0.5, 0.3, true);
  d.fx.burst('confetti', new THREE.Vector3(0, 2, 4), { n: 50, speed: 4, life: 1.8, size: 0.28 });
  const stars = score.wrong <= 5 ? 3 : score.wrong <= 8 ? 2 : 1;
  arc({ result: { stars, of: 3, text: stars === 3 ? 'Goed gekeken!' : 'Allemaal gevonden' }, slots: [], road: null });
  sfx('levelComplete');
  await p.wait(2.6);
  for (const t of tubs) d.scene.remove(t.g);
  d.scene.remove(stuff);
  arc({ ...useArcade.getInitialState() });
}
