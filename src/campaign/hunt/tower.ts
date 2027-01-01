/** Hide and seek in the dark lamp room, with a torch: missions 19, 22 and 46. */
import * as THREE from 'three';
import { haptic, sfx } from '../../core/feedback';
import { clamp, mulberry32 } from '../../core/util';
import type { Who } from '../actors';
import { bot } from '../bot';
import type { Play } from '../director';
import { turn, tween } from '../diorama';
import { until } from '../plans/walk';
import { arc, cheer, useArcade } from '../run/arcade';
import { thing } from '../sets';
import { Torch, warmTick, type Eyes } from './torch';

export const HIDE = {
  nest: [0.1, 0.5, 1.4],
  olie: [-3, 0, 0.4],
  touw: [3.4, 0.55, -1.1],
  raamL: [-2.45, 1.42, -4.3],
  raamR: [2.75, 1.42, -4.1],
  luik: [3.3, 0.05, 1.7],
  lens: [0, 5.42, -1.5],
  voet: [1.15, 1.63, -1.2],
  voet2: [-1.15, 1.63, -1.2],
  hoekL: [-2.9, 0, 2.6],
  voor: [0.9, 0, 3.4],
} satisfies Record<string, [number, number, number]>;
type Spot = keyof typeof HIDE;
const EYE: Partial<Record<Who, string>> = { marigold: '#ffb45a', otis: '#b8ec7a', teal: '#7af0dc', klein: '#ffe06a', wren: '#a9c8ff' };

export interface Round {
  who: Who;
  /** one after the other: found here, then it jumps to the next */
  at: Spot[];
  /** how long in the light before you have it */
  need: number;
  /** mice with eyes of their own */
  mice?: number;
  say: string;
}
interface Live {
  who: Who;
  pos(): THREE.Vector3;
  tall: number;
  warm: number;
  need: number;
  on: boolean;
  tick: number;
  color: string;
  found(): void;
  blink: number;
  mouse?: { g: THREE.Object3D; to: THREE.Vector3 | null; rest: number };
}

export class Seek {
  torch: Torch;
  live: Live[] = [];
  begun = false;
  private r = mulberry32(5);
  private off: () => void;
  private AT = new THREE.Vector3();
  constructor(
    private p: Play,
    ready: { title: string; text: string },
  ) {
    const { d } = p;
    d.light({ sky: '#ffe9d2', ground: '#6a4a8c', hemi: 1.5, key: '#ffe2b0', keyAt: [2, 8, 9], keyK: 1.7, fill: '#a89cff', fillK: 0.6, env: 0.4, lamp: '#ffc070', lampK: 0, lampFar: 10 });
    d.look({ at: [0, 3.3, 0], w: 8.7, h: 9.6, pitch: 0.17 }, true);
    this.torch = new Torch(d, 0.21);
    arc({ ready: { ...ready, how: 'drag' } });
    const aim = (x: number, y: number) => {
      this.torch.aim(x, y);
      if (this.begun) return;
      this.begun = true;
      arc({ ready: null });
      sfx('homeLampOn');
    };
    p.on({ down: aim, move: aim });
    bot(() => {
      const q = this.live.filter((m) => m.on && !m.mouse)[0];
      if (!q) return this.begun ? { do: 'wait' } : { do: 'hold', x: d.size.w / 2, y: d.size.h / 2 };
      const s = this.at(q);
      return { do: 'hold', x: s.x, y: s.y + this.torch.r * 0.55 };
    });
    this.off = p.tick((dt, t) => this.tick(dt, t));
  }
  at(q: Live) {
    const v = this.AT.copy(q.pos());
    v.y += q.tall * 0.62;
    return this.p.d.spot(v);
  }
  private tick(dt: number, t: number) {
    const { torch } = this;
    const eyes: Eyes[] = [];
    const px = this.p.d.size.w / 8.9;
    for (const q of [...this.live]) {
      q.blink += dt;
      if (!q.on) continue;
      const s = this.at(q);
      const lit = this.begun && torch.far(s.x, s.y) < 0.95;
      if (q.mouse) {
        this.mouse(q, lit, dt, t);
      } else if (lit) {
        q.warm += dt;
        if ((q.tick -= dt) <= 0) {
          q.tick = 0.16;
          warmTick(q.warm / q.need);
        }
        if (q.warm > q.need) {
          q.warm = 0;
          q.found();
          continue;
        }
      } else q.warm = Math.max(0, q.warm - dt * 0.6);
      eyes.push({ x: s.x, y: s.y, s: px * (q.mouse ? 0.26 : 0.2 + q.tall * 0.1), color: q.color, shut: (q.blink * (q.mouse ? 1.6 : 1)) % 3.1 < 0.13 ? 1 : 0, to: clamp((torch.x - s.x) / 130, -1, 1), ring: q.warm > 0.05 ? q.warm / q.need : undefined, wide: 1.05 });
    }
    torch.draw(dt, t, eyes);
  }
  private mouse(q: Live, lit: boolean, dt: number, t: number) {
    const m = q.mouse!;
    if (lit && !m.to) {
      sfx('homeSqueak', { pitch: 1.9, gain: 0.4 });
      cheer('Muis!', clamp(this.torch.x / this.p.d.size.w, 0.2, 0.8), clamp(this.torch.y / this.p.d.size.h - 0.1, 0.15, 0.8));
      m.to = new THREE.Vector3((m.g.position.x > 0 ? -1 : 1) * (1.5 + this.r() * 2), 0, 2 + this.r() * 1.6);
    }
    if (m.to) {
      const dx = m.to.x - m.g.position.x;
      const dz = m.to.z - m.g.position.z;
      const l = Math.hypot(dx, dz);
      m.g.rotation.y = Math.atan2(dx, dz);
      if (l < 0.1) {
        m.to = null;
        m.g.rotation.y = 0;
      } else {
        m.g.position.x += (dx / l) * dt * 4.4;
        m.g.position.z += (dz / l) * dt * 4.4;
      }
    }
    m.g.position.y = m.to ? Math.abs(Math.sin(t * 22)) * 0.1 : 0;
  }
  mice(n: number) {
    for (let i = this.live.filter((q) => q.mouse).length; i < n; i++) {
      const g = thing((b) => {
        b.sphere(0.26, { y: 0.24, sz: 1.35, color: '#8b82a8', top: '#b6aecf', finish: 'fabric', seg: 14 });
        for (const s of [1, -1]) {
          b.sphere(0.13, { x: 0.17 * s, y: 0.48, z: 0.1, sz: 0.4, color: '#f4a8c4', finish: 'fabric', seg: 12 });
          b.sphere(0.05, { x: 0.1 * s, y: 0.32, z: 0.3, color: '#2a1c48', finish: 'gloss', seg: 10 });
        }
        b.sphere(0.05, { y: 0.22, z: 0.38, color: '#f08aae' });
        b.tube([new THREE.Vector3(0, 0.15, -0.3), new THREE.Vector3(0.2, 0.1, -0.6), new THREE.Vector3(0, 0.12, -0.9)], 0.03, { color: '#f4a8c4' });
      }, [(i % 2 ? 1 : -1) * (1.6 + i * 0.6), 0, 3.1 - i * 0.35]) as THREE.Object3D;
      this.p.d.scene.add(g);
      this.live.push({ who: 'bobijn', pos: () => g.position, tall: 0.5, warm: 0, need: 99, on: true, tick: 0, color: '#ff9ab0', found: () => {}, blink: this.r() * 3, mouse: { g, to: null, rest: 0 } });
    }
  }
  /** one of them hides; ready when it has nowhere left to go */
  async round(o: Round, home: Spot | 'nest' | null, i: number) {
    const { p } = this;
    const { d } = p;
    this.mice(o.mice ?? 0);
    const a = d.cast(o.who, HIDE[o.at[0]], 0);
    a.pose('sit', 0);
    let k = 0;
    await new Promise<void>((done) => {
      const q: Live = {
        who: o.who,
        pos: () => a.root.position,
        tall: a.tall,
        warm: 0,
        need: o.need * (p.help ? 0.6 : 1),
        on: true,
        tick: 0,
        color: EYE[o.who] ?? '#ffe98a',
        blink: this.r() * 3,
        found: () => {
          k++;
          const s = this.at(q);
          haptic('success');
          sfx('homeTask', { pitch: 1 + i * 0.07 + k * 0.05 });
          sfx('meow', { gain: 0.3, pitch: 1.5 });
          d.fx.burst('star', a.root.position.clone().setY(a.root.position.y + a.tall * 0.7), { n: 14, colors: ['#ffe28a', '#ffffff', '#ffb8dc'], speed: 3, size: 0.3, life: 0.8 });
          const last = k >= o.at.length;
          cheer(last ? o.say : ['Hier!', 'Hihi!', 'Mis!', 'Nu hier!'][k % 4], clamp(s.x / d.size.w, 0.24, 0.76), clamp(s.y / d.size.h - 0.1, 0.16, 0.8), last);
          q.on = false;
          const from = a.root.position.clone();
          const goal = last ? (home ? HIDE[home] : null) : HIDE[o.at[k]];
          if (last) done();
          if (!goal) return;
          const to = new THREE.Vector3(...goal);
          if (last && home === 'nest') to.add(new THREE.Vector3(-0.85 + (i % 3) * 0.85, -0.14, Math.floor(i / 3) * 0.6 - 0.4));
          a.pose('stand', 0.12);
          void p.wait(0.25).then(() =>
            tween(d, 0.55 + from.distanceTo(to) * 0.05, (u) => {
              a.root.position.lerpVectors(from, to, u);
              a.root.position.y += Math.sin(u * Math.PI) * 1.5;
              a.root.rotation.y += turn(a.root.rotation.y, u < 0.9 ? Math.atan2(to.x - from.x, to.z - from.z) : 0) * 0.25;
            }).then(() => {
              a.root.rotation.y = 0;
              a.pose(last && home === 'nest' ? 'sleep' : 'sit', 0.25);
              if (!last) q.on = true;
              sfx('homeSoft', { gain: 0.4 });
            }),
          );
        },
      };
      this.live.push(q);
    });
  }
  async end(title: string | null) {
    const { d } = this.p;
    if (title) {
      this.torch.want = 0;
      sfx('levelComplete');
      haptic('success');
      cheer(title, 0.5, 0.3, true);
      await this.p.wait(1.8);
    }
    this.off();
    this.torch.done();
    for (const q of this.live) if (q.mouse) d.scene.remove(q.mouse.g);
    arc({ ...useArcade.getInitialState() });
  }
}

const face = (n: number, of: number) => arc({ stars: Array.from({ length: of }, (_, i) => i < n) });

/** 19: she does not sleep, and every time she sits higher */
export async function wrenAwake(p: Play) {
  const k = new Seek(p, { title: 'Waar is Wren?', text: 'Volg haar blauwe ogen. Houd haar in het licht, dan springt ze verder.' });
  face(0, 3);
  await until(p, () => k.begun);
  const rounds: Spot[][] = [['hoekL', 'touw', 'olie'], ['raamL', 'luik', 'voet', 'raamR'], ['hoekL', 'raamR', 'voet2', 'touw', 'lens']];
  for (let i = 0; i < 3; i++) {
    await k.round({ who: 'wren', at: rounds[i], need: 1.25 + i * 0.1, mice: [1, 3, 4][i], say: 'Hebbes!' }, null, i);
    face(i + 1, 3);
    p.next();
    p.next();
    k.live = k.live.filter((q) => q.mouse);
    await p.wait(1.1);
  }
  await k.end('Gevonden!');
}

/** 22: all five of them, and it is right */
export async function countThem(p: Play) {
  const k = new Seek(p, { title: 'Tel ze', text: 'Niemand wil slapen. Vang ze alle vijf in je licht, dan gaan ze naar bed.' });
  face(0, 5);
  await until(p, () => k.begun);
  const all: Round[] = [
    { who: 'marigold', at: ['hoekL', 'touw'], need: 1.2, say: 'Een!' },
    { who: 'otis', at: ['olie', 'voor', 'luik'], need: 1.5, mice: 1, say: 'Twee!' },
    { who: 'teal', at: ['raamR', 'voet2', 'hoekL'], need: 1.3, mice: 2, say: 'Drie!' },
    { who: 'klein', at: ['luik', 'raamL', 'olie', 'voet'], need: 1.3, mice: 3, say: 'Vier!' },
    { who: 'wren', at: ['touw', 'raamL', 'voor', 'raamR', 'lens'], need: 1.3, mice: 4, say: 'Vijf!' },
  ];
  for (let i = 0; i < 5; i++) {
    await k.round(all[i], 'nest', i);
    face(i + 1, 5);
    p.next();
    if (i >= 3) p.next();
    k.live = k.live.filter((q) => q.mouse);
    await p.wait(0.9);
  }
  await p.wait(1);
  await k.end('Allemaal!');
}

/** 46: the same game. Until four. */
export async function oneShort(p: Play) {
  const { d } = p;
  const k = new Seek(p, { title: 'Bedtijd', text: 'Vang ze alle vijf in je licht. Marigold telt.' });
  face(0, 5);
  await until(p, () => k.begun);
  const all: Round[] = [
    { who: 'marigold', at: ['touw', 'hoekL'], need: 1.1, say: 'Een!' },
    { who: 'otis', at: ['olie', 'voor'], need: 1.3, mice: 1, say: 'Twee!' },
    { who: 'teal', at: ['raamR', 'luik', 'voet2'], need: 1.2, mice: 2, say: 'Drie!' },
    { who: 'klein', at: ['raamL', 'luik', 'voet'], need: 1.2, mice: 2, say: 'Vier!' },
  ];
  for (let i = 0; i < 4; i++) {
    await k.round(all[i], 'nest', i);
    face(i + 1, 5);
    k.live = k.live.filter((q) => q.mouse);
    await p.wait(0.8);
  }
  p.next();
  await p.wait(2.4);
  // blue eyes, in the places where she always is. Only they are not hers
  const what: [Spot, string][] = [['voet2', 'Een knoop'], ['raamL', 'Een ster in het raam'], ['lens', 'Niemand']];
  for (const [at, say] of what) {
    const pos = new THREE.Vector3(...HIDE[at]);
    await new Promise<void>((done) => {
      const q: Live = { who: 'wren', pos: () => pos, tall: 0.95, warm: 0, need: 1.5, on: true, tick: 0, color: '#a9c8ff', blink: 1, found: () => { q.on = false; done(); } };
      k.live.push(q);
    });
    const s = d.spot(pos.clone().setY(pos.y + 0.6));
    sfx('homeSoft', { gain: 0.8, pitch: 0.6 });
    d.fx.burst('puff', pos.clone().setY(pos.y + 0.6), { n: 7, color: '#b9c8ec', speed: 0.7, size: 0.4, life: 1 });
    cheer(say, clamp(s.x / d.size.w, 0.3, 0.7), clamp(s.y / d.size.h - 0.1, 0.16, 0.8));
    p.next();
    await p.wait(1.7);
  }
  p.next();
  k.torch.want = 1;
  k.torch.r *= 0.7;
  await p.wait(2.6);
  await k.end(null);
}
