/** Playing together: notes come down, and the story sounds when you tap them. */
import * as THREE from 'three';
import { haptic, sfx } from '../../core/feedback';
import { audio } from '../../core/audio/engine';
import { damp } from '../../core/util';
import type { Who } from '../actors';
import type { Plan, Play } from '../director';
import { tween } from '../diorama';
import { halo } from '../kit';
import { Highway, danceIcon, pawIcon, shellIcon, type Note } from '../beat/highway';
import { TUNE, note } from '../song';
import { cheer } from '../run/arcade';

/** a row of steps: a digit is a lane, a dot is a rest, '-' makes the last one longer, 'x' + lane is one to let pass */
function row(step: number, s: string, from = 0, more: Partial<Note> = {}): Note[] {
  const out: Note[] = [];
  let t = from;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === ' ') continue;
    if (c === '-') out[out.length - 1].len = (out[out.length - 1].len ?? 0) + step;
    else if (c === 'x') out.push({ t, lane: Number(s[++i]), decoy: true });
    else if (c !== '.') out.push({ t, lane: Number(c), ...more });
    t += step;
  }
  return out;
}
const total = (all: Note[][]) => all.flat().filter((n) => !n.decoy && !n.auto).length;
/** the same song under everything: each tap is the next note */
const song = () => {
  const all = TUNE.slice(0, 7).flat();
  let i = 0;
  return () => all[i++ % all.length];
};

/* ---------------- 14: which tones does he feel? ---------------- */

/** circles in the floor around his paws */
function ripples(p: Play, color: string) {
  const list: { m: THREE.Mesh; t: number }[] = [];
  p.tick((dt) => {
    for (const r of [...list]) {
      r.t += dt;
      r.m.scale.setScalar(0.4 + r.t * 2.6);
      (r.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 - r.t * 1.1);
      if (r.t > 0.8) {
        p.d.scene.remove(r.m);
        r.m.geometry.dispose();
        list.splice(list.indexOf(r), 1);
      }
    }
  });
  return (at: THREE.Vector3, k = 1) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.58, 40), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2;
    m.position.copy(at).setY(at.y + 0.1);
    m.userData.k = k;
    p.d.scene.add(m);
    list.push({ m, t: 0 });
  };
}
const m14: Plan = {
  set: 'ambrose',
  cast: [['teal', 0, 0.08, 1.6, 0.2, 'sit'], ['marigold', -2, 0.08, 1.1, 0.6, 'sit'], ['otis', 2, 0.08, 1, -0.5, 'sit'], ['mama', 1.1, 0.08, -0.4, -0.1, 'sit'], ['wren', -1.1, 0.08, 2.4, 0.5, 'sit']],
  async play(p) {
    const { d } = p;
    const teal = d.actors.get('teal')!;
    const ring = ripples(p, '#6fe6d8');
    d.look({ at: [0, -0.9, 0.8], w: 5.6, h: 6.6, pitch: 0.24 }, false, 2);
    p.arcade(true);
    let feel = 0;
    p.tick((dt, t) => {
      feel = Math.max(0, feel - dt);
      if (!teal.cat) return;
      teal.cat.act.paw = damp(teal.cat.act.paw, feel > 0 ? 0.5 + Math.sin(t * 26) * 0.3 : 0, 12, dt);
      teal.cat.act.joy = damp(teal.cat.act.joy, feel > 0 ? 1 : 0, 6, dt);
      teal.root.position.y = 0.08 + Math.abs(Math.sin(feel * 9)) * 0.1;
    });
    const LOW = [110, 130.8, 164.8];
    const way = new Highway(
      p,
      {
        lanes: 3,
        colors: ['#ff8f6b', '#ffc24a', '#6fdc8a'],
        icon: pawIcon,
        sound: (l) => {
          sfx('storyHum', { pitch: LOW[l], gain: 1.1 });
          sfx('storyTap', { pitch: 0.7 + l * 0.12, gain: 0.5 });
        },
        hit: (_, perfect) => {
          feel = 0.5;
          ring(teal.root.position);
          teal.look(d.camera.position.clone());
          if (perfect) d.fx.burst('star', teal.root.position.clone().setY(1.2), { n: 4, color: '#8ff0e4', speed: 1.6, size: 0.2, life: 0.7 });
        },
        miss: () => teal.look(new THREE.Vector3(-1, 0.2, 3)),
        idle: () => sfx('storyNote', { pitch: 1568, gain: 0.25 }),
      },
      { title: 'Wat voelt Teal?', text: 'Tik de diepe tonen. Laat de stekelige piepjes voorbijgaan.' },
    );
    const S = 0.5;
    const parts = [
      row(S, '1..1..0...2...1.0.1...2.1.0-'),
      row(S, '0.x2.1.x0.2..1.x1.0.1.2.x2.0-.'),
      row(0.43, '0.1.2.1.x0.0.2.x1.1.0.x2.0.1.2-.x1.2.1.0-'),
      row(0.4, '0.0.1.x2.2.2.1.x0.0.1.2.x1x2.1.0.1-.x0.2.1.0.x2.0.1.2.0--'),
    ];
    way.max = total(parts);
    await way.start();
    for (let i = 0; i < parts.length; i++) {
      if (i === 1) cheer('Laat de piepjes gaan!', 0.5, 0.36, true);
      if (i === 3) cheer('Nu met z\'n allen!', 0.5, 0.36, true);
      p.cue(i / 3);
      const S2 = [S, S, 0.43, 0.4][i];
      await way.play(parts[i], {
        every: S2 * 2,
        on: (k) => {
          sfx('storyTap', { gain: 0.16, pitch: k % 2 ? 1.5 : 1.1 });
          if (i === 3) for (const w of ['marigold', 'otis', 'wren'] as Who[]) void hop(p, w, 0.14);
        },
      });
      way.road((i + 1) / parts.length);
      teal.cat?.play('happy');
    }
    p.cue(1);
    await way.finish('Hij keek!');
    teal.look(null);
    p.arcade(false);
  },
};
async function hop(p: Play, w: Who, h: number) {
  const a = p.d.actors.get(w);
  if (!a) return;
  const y = (a.root.userData.y0 ??= a.root.position.y) as number;
  await tween(p.d, 0.28, (k) => (a.root.position.y = y + Math.sin(k * Math.PI) * h));
}

/* ---------------- 15: a language of paws ---------------- */

const SAY: [string, string][] = [['Eten', '1'], ['Kijk', '11'], ['Kom', '111'], ['Ik ben hier', '11.11']];
const m15: Plan = {
  set: 'ambrose',
  cast: [['teal', 0, 0.08, 1.7, 0, 'sit'], ['marigold', -1.9, 0.08, 1.2, 0.5, 'sit'], ['otis', 1.9, 0.08, 1.1, -0.5, 'sit'], ['klein', -0.9, 0.08, 0.3, 0.2, 'sit'], ['wren', 0.9, 0.08, 2.5, -0.3, 'sit']],
  async play(p) {
    const { d } = p;
    const teal = d.actors.get('teal')!;
    const ring = ripples(p, '#6fe6d8');
    const mine = ripples(p, '#ffcf5c');
    d.look({ at: [0, -0.9, 1], w: 5.5, h: 6.4, pitch: 0.26 }, false, 2);
    p.arcade(true);
    p.tick((dt) => teal.cat && (teal.cat.act.paw = damp(teal.cat.act.paw, 0, 7, dt)));
    const way = new Highway(
      p,
      {
        lanes: 2,
        any: 1,
        colors: ['#5fdccf', '#ffc24a'],
        icon: pawIcon,
        sound: (l) => sfx('storyTap', { pitch: l ? 1.2 : 0.95 }),
        hit: (l) => {
          if (l) mine(new THREE.Vector3(0, 0.08, 2.9));
          else {
            ring(teal.root.position);
            if (teal.cat) teal.cat.act.paw = 1;
          }
        },
      },
      { title: 'De taal van Teal', text: 'Teal tikt links. Tik hetzelfde terug als jouw poten de ring raken.' },
    );
    /** he says it, and you say it back */
    const talk = (words: number[], step: number, gap: number) => {
      const out: Note[] = [];
      let t = 0;
      for (const w of words) {
        const [name, s] = SAY[w];
        const a = row(step, s.replace(/1/g, '0'), t, { auto: true });
        a[0].label = name;
        t += s.length * step + gap;
        const b = row(step, s, t);
        b[0].label = name;
        t += s.length * step + gap;
        out.push(...a, ...b);
      }
      return out;
    };
    const parts = [talk([0, 0, 1, 1], 0.4, 0.75), talk([2, 1, 2, 0, 2], 0.38, 0.65), talk([3, 3, 2, 3], 0.38, 0.65), talk([1, 0, 3, 2, 1, 3], 0.33, 0.5)];
    const last = row(0.4, '11.11...11.11...11.11');
    last[0].label = last[4].label = last[8].label = 'Ik ben hier';
    way.max = total([...parts, last]);
    await way.start();
    p.cue(0);
    const names = ['Eten en kijk', 'Kom!', 'Ik ben hier', 'Alles door elkaar'];
    for (let i = 0; i < parts.length; i++) {
      cheer(names[i], 0.5, 0.36, true);
      p.cue([0.3, 0.6, 1, 1][i]);
      await way.play(parts[i]);
      way.road((i + 1) / 5);
      teal.cat?.play('happy');
      sfx('homeTask', { pitch: 1 + i * 0.07, gain: 0.6 });
    }
    // everybody together, and the whole floor shakes
    cheer('Allemaal samen!', 0.5, 0.36, true);
    await way.play(last.map((n) => ({ ...n })), undefined);
    for (const w of ['marigold', 'otis', 'klein', 'wren'] as Who[]) d.actors.get(w)?.cat?.play('happy');
    way.road(1);
    await way.finish('Je spreekt Teals!');
    p.arcade(false);
  },
  end: {
    set: 'ambrose',
    cast: [['mama', 0.7, 0.08, 0.8, -0.2, 'sit'], ['teal', 1.9, 0.08, 1.7, -0.7, 'sit'], ['klein', -0.5, 0.08, 1.9, 0.7, 'sit'], ['marigold', -2.1, 0.08, 1, 0.5, 'sit']],
    beats: { 1: () => [0, 0.26, 0.9, 1.16].forEach((t) => sfx('storyHum', { pitch: 62, gain: 1, delay: t })) },
  },
};

/* ---------------- 21: the song ---------------- */

const m21: Plan = {
  set: 'toren',
  theme: 'lullaby',
  cast: [['mama', 0.1, 0.34, 0.3, 0, 'loaf'], ['marigold', -1, 0.36, 1.1, 0.3, 'loaf'], ['otis', 1.1, 0.36, 1.2, -0.3, 'loaf'], ['teal', -0.4, 0.36, 1.7, 0.1, 'loaf'], ['klein', 0.3, 0.36, 1.8, 0, 'loaf'], ['wren', 0.75, 0.36, 1.9, -0.1, 'loaf']],
  async play(p) {
    const { d } = p;
    audio.setTheme(null);
    d.look({ at: [0.1, -0.5, 0.9], w: 4.9, h: 7, pitch: 0.24 }, false, 1.6);
    const mama = d.actors.get('mama')!;
    p.arcade(true);
    const COLORS = ['#ffb45a', '#8fe08a', '#5fd8ee', '#b79cff', '#ff8fc0'];
    const way = new Highway(
      p,
      {
        lanes: 5,
        colors: COLORS,
        icon: shellIcon,
        lead: 2.1,
        sound: (l) => note(l),
        hit: (l, _, n) => {
          if (n.auto) mama.say(0.4);
          d.fx.burst('note', new THREE.Vector3(-1.2 + l * 0.6, 1.5, 1.4), { n: 1, color: COLORS[l], speed: 0.5, size: 0.34, life: 1.4, up: 0.9 });
        },
        idle: () => sfx('storyTap', { gain: 0.25, pitch: 1.6 }),
      },
      { title: 'Mama\'s lied', text: 'Mama zingt voor. Tik daarna de schelp aan als de noot hem raakt.' },
    );
    const S = 0.56;
    const line = (l: number, from: number, auto = false): Note[] =>
      TUNE[l].map((n, i) => ({ t: from + i * S, lane: n, auto, len: !auto && i === TUNE[l].length - 1 ? 0.9 : undefined }));
    // she sings the first lines once; after that you know how it goes
    const parts = TUNE.slice(0, 7).map((_, l) => (l < 3 ? [...line(l, 0, true), ...line(l, TUNE[l].length * S + 0.6)] : l < 6 ? [...line(l, 0), ...line(l, TUNE[l].length * S + 1.3)] : line(l, 0)));
    way.max = total(parts);
    await way.start();
    const kids: Who[] = ['otis', 'marigold', 'teal', 'wren'];
    for (let l = 0; l < 7; l++) {
      p.next();
      await way.play(parts[l], { every: S * 2, on: (k) => sfx('storyHum', { pitch: k % 2 ? 147 : 98, gain: 0.3 }) });
      way.road((l + 1) / 7);
      // one after the other they fall asleep
      if (l > 1 && kids[l - 2]) d.actors.get(kids[l - 2])!.pose('sleep', 1.4);
    }
    await way.finish('Sst…');
    p.arcade(false);
  },
  stay: true,
};

/* ---------------- 24: a dance that keeps breaking off ---------------- */

const m24: Plan = {
  set: 'kamer',
  show: ['kist', 'lantaarn'],
  cast: [['dudley', -0.2, 0, 1.2, 0, 'sit'], ['bobijn', 1.5, 1.9, 1, 0]],
  async play(p) {
    const { d } = p;
    const cat = d.actors.get('dudley')!;
    const moth = d.actors.get('bobijn')!;
    audio.setTheme(null);
    d.look({ at: [-0.7, 0.5, 0.2], w: 6, h: 7, pitch: 0.16 }, false, 2);
    p.arcade(true);
    cat.pose('stand', 0.3);
    let x = -0.2;
    let air = 0;
    let spin = 0;
    let still = false;
    p.tick((dt, t) => {
      air = Math.max(0, air - dt * 2.6);
      spin = Math.max(0, spin - dt * 2);
      const r = cat.root;
      r.position.x = damp(r.position.x, x, 9, dt);
      r.position.y = Math.sin(air * Math.PI) * 0.7;
      r.rotation.y = spin * Math.PI * 2;
      r.rotation.z = (x - r.position.x) * -0.35;
      if (cat.cat) {
        cat.cat.act.joy = damp(cat.cat.act.joy, still ? 0 : 0.8, 5, dt);
        cat.cat.act.ears = damp(cat.cat.act.ears, still ? 0.6 : 0, 8, dt);
      }
      const q = moth.root.position;
      q.x = damp(q.x, r.position.x + 1.25 + Math.sin(t * 1.4) * 0.3, 3, dt);
      q.y = 1.9 + Math.sin(t * 3) * 0.14;
      d.setLamp([q.x, q.y + 0.4, q.z + 1.2], still ? 0.35 : 1.1);
    });
    const melody = song();
    const way = new Highway(
      p,
      {
        lanes: 3,
        colors: ['#ff8fb8', '#ffc24a', '#6fc8ff'],
        icon: danceIcon,
        sound: () => note(melody(), 0.9),
        hit: (l, perfect) => {
          if (still) return;
          if (l === 1) spin = 1;
          else x = Math.max(-1.5, Math.min(0.9, x + (l ? 0.8 : -0.8)));
          air = 1;
          d.fx.burst(perfect ? 'star' : 'puff', cat.root.position.clone().setY(0.2), { n: 5, colors: ['#ffe08a', '#ffffff'], speed: 2, size: 0.24, life: 0.5 });
        },
        miss: () => {
          if (!still) sfx('homeBoing', { gain: 0.3, pitch: 0.7 });
        },
      },
      { title: 'Dudleys dansje', text: 'Tik op de maat: hup naar links, een draai, hup naar rechts.' },
    );
    const parts = [
      [0.46, '0.2.0.2.1...0.2.0.2.1...'],
      [0.44, '0.2.1.1.2.0.1...0022..1.0022..1-'],
      [0.4, '01.21.0.2.01.21.1...0.1.2.1.002211--'],
      [0.37, '0.2.01210.2.01211.1.012.210.0.2.0011221-'],
    ] as const;
    const lists = parts.map(([s, r]) => row(s, r));
    // his own two taps, and he does not even notice
    const sign = row(0.4, '11.11.....11.11.....11.11');
    way.max = total([...lists, sign]);
    /** the lighthouse: everything stops */
    const flash = async (n: number) => {
      still = true;
      way.frozen = () => p.tip('');
      cat.pose('sit', 0.25);
      cat.look(new THREE.Vector3(-1.6, 3.7, -3.6));
      const beam = halo('#fff2c8', 4.6, [-2.35, 2.78, -3.4], 0);
      d.scene.add(beam);
      const on = (k: number, at: number) => Math.max(0, 1 - Math.abs(k - at) / 0.16);
      for (let i = 0; i < n; i++) {
        for (const k of [0, 0.5]) sfx('glint', { gain: 0.6, delay: k });
        await tween(d, 1.5, (k) => {
          const s = k * 1.5;
          (beam.material as THREE.SpriteMaterial).opacity = Math.max(on(s, 0.2), on(s, 0.7));
          way.hide = Math.min(1, way.hide + 0.06);
        });
      }
      d.scene.remove(beam);
    };
    const on = () => {
      still = false;
      way.frozen = null;
      way.hide = 0;
      cat.look(null);
      cat.pose('stand', 0.25);
    };
    await way.start();
    const words = ['En hup!', 'En nu met hoed!', 'Sneller, Bobijn!', 'Waar was ik?'];
    for (let i = 0; i < 4; i++) {
      cheer(words[i], 0.5, 0.36, true);
      await way.play(lists[i], { every: parts[i][0] * 2, on: (k) => sfx('storyHum', { pitch: [98, 147, 110, 147][k % 4], gain: 0.4 }) });
      way.road((i + 1) / 5);
      haptic('soft');
      p.cue((i + 1) / 4);
      await flash(i > 1 ? 2 : 1);
      await p.wait(0.5);
      if (i < 3) on();
    }
    // he sits, and his paw does it by itself
    way.frozen = null;
    way.hide = 0;
    x = cat.root.position.x;
    const beam = halo('#fff2c8', 4.6, [-2.35, 2.78, -3.4], 0);
    d.scene.add(beam);
    let lit = 0;
    const off = p.tick((dt) => {
      lit = Math.max(0, lit - dt * 4);
      (beam.material as THREE.SpriteMaterial).opacity = lit;
      if (cat.cat) cat.cat.act.paw = lit;
    });
    way.quiet = () => {
      lit = 1;
      sfx('storyTap');
      sfx('glint', { gain: 0.5 });
    };
    await way.play(sign);
    off();
    d.scene.remove(beam);
    if (cat.cat) cat.cat.act.paw = 0;
    way.road(1);
    await way.finish('Twee. Een pauze. Twee.');
    cat.root.rotation.set(0, 0, 0);
    p.arcade(false);
  },
  end: { show: ['kist', 'lantaarn'], cast: [['dudley', -0.5, 0, 1, 0.3, 'sit'], ['bobijn', 1.3, 2, 0.9, -0.3]] },
};

export const MUSIC: Record<number, Plan> = { 14: m14, 15: m15, 21: m21, 24: m24 };
