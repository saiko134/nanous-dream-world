/** Mission 2: under the bed. Dust with legs has taken all his things. Keep it in your light until it sneezes. */
import * as THREE from 'three';
import { haptic, sfx } from '../../core/feedback';
import { clamp, mulberry32 } from '../../core/util';
import { bot } from '../bot';
import type { Play } from '../director';
import { turn, tween } from '../diorama';
import { chest } from '../kit';
import { until } from '../plans/walk';
import { arc, cheer, useArcade } from '../run/arcade';
import { thing } from '../sets';
import { model } from '../things';
import { Torch, warmTick, type Eyes } from './torch';

/** a ball of dust with ears, feet and a bad conscience */
function fluff(size: number, seed: number, seg = 9) {
  const r = mulberry32(seed);
  const hue = ['#b9add6', '#a9a3cc', '#c6b2d2', '#9fa6cf'][seed % 4];
  const body = thing((b) => {
    for (let i = 0; i < 20; i++) {
      const a = i * 2.4;
      const y = 1 - (i / 19) * 2;
      const q = Math.sqrt(1 - y * y);
      b.sphere(0.27 + r() * 0.09, { x: Math.cos(a) * q * 0.4, y: 0.62 + y * 0.38, z: Math.sin(a) * q * 0.4, color: hue, top: '#efe6fa', finish: 'fabric', seg });
    }
    b.sphere(0.5, { y: 0.62, color: hue, finish: 'fabric', seg: 14 });
    for (const s of [1, -1]) {
      b.capsule(0.13, 0.34, { x: 0.24 * s, y: 1.3, z: -0.05, rz: -0.28 * s, color: hue, top: '#f6eefc', finish: 'fabric' });
      b.capsule(0.065, 0.24, { x: 0.24 * s, y: 1.31, z: 0.06, rz: -0.28 * s, color: '#f4a8c4', finish: 'fabric' });
      b.sphere(0.2, { x: 0.2 * s, y: 0.78, z: 0.54, sz: 0.5, color: '#ffffff', finish: 'gloss', seg: 18 });
      b.sphere(0.11, { x: 0.18 * s, y: 0.78, z: 0.64, sz: 0.5, color: '#2a1c48', finish: 'gloss', seg: 14 });
      b.sphere(0.035, { x: 0.18 * s + 0.04, y: 0.83, z: 0.7, color: '#ffffff', seg: 8 });
    }
    b.sphere(0.065, { y: 0.62, z: 0.68, color: '#f08aae', finish: 'gloss', seg: 10 });
  }, [0, 0, 0]) as THREE.Object3D;
  const feet = [1, -1].map((s) => thing((b) => b.sphere(0.15, { sz: 1.5, sy: 0.7, color: '#8d84b4', finish: 'fabric', seg: 10 }), [0.24 * s, 0.1, 0.14]) as THREE.Object3D);
  const g = new THREE.Group();
  g.add(body, ...feet);
  g.scale.setScalar(size);
  return { g, body, feet };
}

interface Mouse {
  f: ReturnType<typeof fluff>;
  size: number;
  speed: number;
  need: number;
  warm: number;
  seen: number;
  /** resting, or on its way to `to` */
  to: THREE.Vector3 | null;
  rest: number;
  gift: THREE.Object3D | null;
  id: string | null;
  out: boolean;
  boss: boolean;
  tick: number;
  blink: number;
}

const SPOTS = [[-2.9, 1.2], [2.9, 1.3], [-3, -1.2], [3, -1.1], [-1.2, 0.1], [1.3, 0.2], [-2.4, -3.4], [2.3, -3.5], [0.1, -2.1], [0, 2.9], [-1.9, 3], [2, 2.9], [-0.9, -3.9], [1.1, -1.2]].map(([x, z]) => new THREE.Vector3(x, 0, z));

export async function underBed(p: Play) {
  const { d } = p;
  d.out();
  d.go('onderbed');
  d.light({ sky: '#ffe8d0', ground: '#6a4a8c', hemi: 1.15, key: '#ffe2b0', keyAt: [2, 9, 6], keyK: 1.35, fill: '#a89cff', fillK: 0.5, env: 0.4, lamp: '#ffc070', lampK: 0, lampFar: 10 });
  d.look({ at: [0, 0.3, -0.35], w: 7.6, h: 10.4, pitch: 0.86 }, true);
  const extra = new THREE.Group();
  const put = (name: string, x: number, z: number, s: number, ry = 0, rx = 0, y = 0) => {
    const m = model(name);
    const q = new THREE.Group();
    q.add(m);
    q.scale.setScalar(s);
    q.rotation.set(rx, ry, 0);
    q.position.set(x, 0, z);
    const box = new THREE.Box3().setFromObject(q);
    q.position.y = y - box.min.y;
    extra.add(q);
  };
  put('boek', -3.7, -0.1, 0.62, 0.5);
  put('boek', -3.6, -0.2, 0.55, 0.1, 0, 0.3);
  put('laars', 3.7, 0.3, 0.72, -2.6);
  put('laars', 3.9, -2.2, 0.72, -1.9);
  put('strohoed', -3.5, -2.5, 0.75, 0.4);
  put('bal3', 3.6, 2.2, 0.62);
  put('bal5', -3.4, 2.4, 0.5);
  put('kussen', 0.3, -4.7, 1, 0.1);
  put('wekker', -1.9, -4.5, 0.7, 0.3);
  put('paraplu', 2.5, -4.6, 0.8, 0, 0, 0);
  put('gieter', -4, 1, 0.55, 0.9);
  put('veer', 1.9, 2.6, 0.5, 0.6, -1.4);
  const box = thing((b) => chest(b, [0, 0, 0], 0, { tied: true }), [0.2, 0, -3.9]) as THREE.Object3D;
  extra.add(box);
  d.scene.add(extra);
  const torch = new Torch(d);
  torch.y = torch.ty = d.size.h * 0.52;

  const goal = ['sok', 'bal1', 'knoop', 'stof', 'kist'];
  const got = goal.map(() => false);
  const pics = await Promise.all([import('../triple/game')]).then(([m]) => m.Pic);
  const { createElement } = await import('react');
  const show = () => arc({ slots: goal.map((k, i) => ({ pic: createElement(pics, { name: k }), on: got[i] })) });
  show();
  const mice: Mouse[] = [];
  const r = mulberry32(17);
  let seed = 1;
  const release = (o: { at?: number; size?: number; speed: number; need: number; id?: string; gift?: string; boss?: boolean; from?: THREE.Vector3 }) => {
    const f = fluff(1, seed++, o.boss ? 20 : 9);
    const size = o.size ?? 0.82;
    f.g.position.copy(o.from ?? SPOTS[o.at ?? Math.floor(r() * SPOTS.length)]);
    f.g.scale.setScalar(size);
    let gift: THREE.Object3D | null = null;
    if (o.gift) {
      gift = new THREE.Group();
      const m = model(o.gift);
      const bb = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
      m.scale.setScalar(0.95 / Math.max(bb.x, bb.y, bb.z));
      gift.add(m);
      gift.position.set(0, 1.5, -0.15);
      f.g.add(gift);
    }
    d.scene.add(f.g);
    const m: Mouse = { f, size, speed: o.speed * (p.help ? 0.75 : 1), need: o.need * (p.help ? 0.65 : 1), warm: 0, seen: 0, to: null, rest: 0.6 + r(), gift, id: o.id ?? null, out: false, boss: !!o.boss, tick: 0, blink: r() * 4 };
    mice.push(m);
    return m;
  };
  const AT = new THREE.Vector3();
  const on = (m: Mouse) => d.spot(AT.copy(m.f.g.position).setY(m.f.g.position.y + 0.72 * m.size));
  let sneezes = 0;
  const catchIt = async (m: Mouse) => {
    m.out = true;
    const g = m.f.g;
    sfx('storySneeze', { pitch: m.boss ? 0.6 : 1.1 + r() * 0.3 });
    await tween(d, 0.26, (k) => g.scale.set(m.size * (1 + k * 0.35), m.size * (1 - k * 0.3), m.size * (1 + k * 0.35)));
    haptic(m.boss ? 'slam' : 'medium');
    d.bump(m.boss ? 0.4 : 0.1);
    sfx('djPuff', { pitch: m.boss ? 0.7 : 1.2 });
    sneezes++;
    AT.copy(g.position).setY(0.8 * m.size);
    d.fx.burst('puff', AT, { n: m.boss ? 30 : 12, colors: ['#cfc4ea', '#ffffff', '#a9a3cc'], speed: m.boss ? 6 : 3.4, size: m.boss ? 1.1 : 0.6, life: 0.8 });
    const s = d.spot(AT);
    cheer(m.boss ? 'HATSJOE!' : ['Hatsjie!', 'Hatsjoe!', 'Tsjie!'][sneezes % 3], clamp(s.x / d.size.w, 0.2, 0.8), clamp(s.y / d.size.h - 0.06, 0.2, 0.8), m.boss);
    const at = g.position.clone();
    const gift = m.gift;
    if (gift) {
      // it lies in the light for a moment, and then it is ours
      d.scene.attach(gift);
      const a = gift.position.clone();
      const k0 = gift.scale.x;
      void tween(d, 0.9, (k) => {
        gift.position.set(a.x + (0 - a.x) * k * k, a.y + Math.sin(k * Math.PI) * 1.6 + k * 2.4, a.z + k * k * 2);
        gift.rotation.y += 0.12;
        gift.scale.setScalar(k0 * (1 + Math.sin(k * Math.PI) * 0.9 - k * 0.2));
      }).then(() => d.scene.remove(gift));
    }
    d.scene.remove(g);
    if (m.id) {
      const i = goal.indexOf(m.id);
      void p.wait(0.75).then(() => {
        got[i] = true;
        show();
        sfx('shelfDone', { pitch: 1 + i * 0.1 });
        if (i < 4) p.next();
      });
    }
    return at;
  };

  arc({ ready: { title: 'Wie zit daar?', text: 'De stofpluizen hebben al je spullen. Houd ze in het licht tot ze niezen!', how: 'drag' } });
  let begun = false;
  const aim = (x: number, y: number) => {
    torch.aim(x, y);
    if (begun) return;
    begun = true;
    arc({ ready: null });
    sfx('homeLampOn');
  };
  p.on({ down: aim, move: aim });
  const live = () => mice.filter((m) => !m.out);
  bot(() => {
    const m = live().sort((a, b) => b.warm - a.warm)[0];
    if (!m) return begun ? { do: 'wait' } : { do: 'hold', x: d.size.w / 2, y: d.size.h / 2 };
    const s = on(m);
    return { do: 'hold', x: s.x, y: s.y + torch.r * 0.55 };
  });
  const off = p.tick((dt, t) => {
    const eyes: Eyes[] = [];
    for (const m of live()) {
      const g = m.f.g;
      const s = on(m);
      const far = torch.far(s.x, s.y);
      const lit = begun && far < (m.boss ? 1.25 : 0.95);
      if (lit) {
        m.warm += dt;
        m.seen += dt;
        m.tick -= dt;
        if (m.tick <= 0) {
          m.tick = 0.16;
          warmTick(m.warm / m.need);
        }
      } else {
        m.warm = Math.max(0, m.warm - dt * 0.55);
        m.seen = 0;
      }
      if (lit && !m.to && m.seen > 0.3) {
        // caught! Away from the light, but it has short legs
        const can = SPOTS.filter((q) => q.distanceTo(g.position) > 1.6 && q.distanceTo(g.position) < 5.2);
        can.sort((a, b) => a.distanceTo(g.position) - b.distanceTo(g.position));
        m.to = can[Math.floor(r() * can.length)].clone();
        if (m.boss) m.to.set((r() - 0.5) * 4.4, 0, -3 + r() * 3.6);
        sfx('homeSqueak', { pitch: (m.boss ? 0.7 : 1.5) + r() * 0.3, gain: 0.5 });
      }
      let walk = 0;
      if (m.to) {
        const dx = m.to.x - g.position.x;
        const dz = m.to.z - g.position.z;
        const l = Math.hypot(dx, dz);
        const step = m.speed * (lit ? 0.62 : 1) * (0.7 + Math.abs(Math.sin(t * 2.2 + m.blink)) * 0.6) * dt;
        g.rotation.y += turn(g.rotation.y, Math.atan2(dx, dz)) * Math.min(1, dt * 10);
        walk = 1;
        if (l < step + 0.05) {
          m.to = null;
          m.seen = 0;
          m.rest = 1.2 + r() * 2;
        } else {
          g.position.x += (dx / l) * step;
          g.position.z += (dz / l) * step;
        }
      } else {
        g.rotation.y += turn(g.rotation.y, 0) * Math.min(1, dt * 6);
        m.rest -= dt;
        if (m.rest < 0 && !m.boss) {
          m.rest = 2 + r() * 2.5;
          if (r() < 0.6) m.to = SPOTS[Math.floor(r() * SPOTS.length)].clone();
        }
      }
      const hop = walk ? Math.abs(Math.sin(t * 15 + m.blink)) : 0;
      const k = m.warm / m.need;
      const puff = m.size * (1 + k * 0.3);
      g.position.y = hop * 0.22 * m.size;
      g.scale.set(puff * (1 + (walk ? -0.06 : Math.sin(t * 3 + m.blink) * 0.03)), puff * (1 + hop * 0.1), puff);
      m.f.body.rotation.z = lit ? Math.sin(t * 40) * 0.05 * (1 + k * 2) : 0;
      m.f.feet.forEach((f, i) => (f.position.z = 0.14 + (walk ? Math.sin(t * 15 + m.blink + i * Math.PI) * 0.22 : 0)));
      m.blink += dt;
      eyes.push({ x: s.x, y: s.y, s: (d.size.w / 7.6) * 0.42 * m.size, color: m.boss ? '#ff9a6a' : '#ffe98a', shut: m.blink % 3.4 < 0.14 ? 1 : 0, to: clamp((torch.x - s.x) / 120, -1, 1), cross: m.boss, ring: m.warm > 0.05 ? k : undefined, wide: m.boss ? 1.7 : 1 });
      if (m.warm >= m.need) void catchIt(m).then((at) => caught(m, at));
    }
    torch.draw(dt, t, eyes);
  });
  let caught: (m: Mouse, at: THREE.Vector3) => void = () => {};
  const clear = () => until(p, () => !live().length);

  // one by one, and then all together
  release({ at: 4, speed: 1.7, need: 2, id: 'sok', gift: 'sok' });
  await until(p, () => begun);
  await clear();
  await p.wait(0.8);
  release({ at: 7, speed: 2.5, need: 2.4, id: 'bal1', gift: 'bal1' });
  release({ at: 2, speed: 2, need: 1.9 });
  await clear();
  await p.wait(0.7);
  cheer('Nog meer ogen…', 0.5, 0.3);
  release({ at: 0, speed: 2.4, need: 2 });
  release({ at: 3, speed: 2.9, need: 2.5, id: 'knoop', gift: 'knoop' });
  release({ at: 8, speed: 2.6, need: 2 });
  release({ at: 10, speed: 2.8, need: 2 });
  await clear();
  await p.wait(0.7);
  // the smallest one has the longest legs
  cheer('Die is snel!', 0.5, 0.3);
  const tiny = release({ at: 9, speed: 4.6, need: 2.5, size: 0.56, id: 'stof' });
  tiny.gift = null;
  await clear();
  await p.wait(0.9);
  // and in front of the chest sits the largest
  sfx('storyHum', { pitch: 70 });
  cheer('De kist…', 0.5, 0.3, true);
  const boss = release({ from: new THREE.Vector3(0.2, 0, -2.2), size: 2.1, speed: 2.1, need: 6, boss: true });
  caught = (m, at) => {
    if (m !== boss) return;
    for (let i = 0; i < 5; i++) {
      const s = release({ from: at.clone(), size: 0.7, speed: 2.5 + i * 0.25, need: 1.6 });
      s.to = SPOTS[[0, 1, 2, 3, 9][i]].clone();
    }
  };
  await p.wait(0.2);
  await until(p, () => boss.out && mice.length > 10);
  await clear();
  await p.wait(0.5);
  // nobody left. The light finds the chest by itself
  const c = d.spot(new THREE.Vector3(0.2, 0.7, -3.9));
  p.on({});
  torch.tx = c.x;
  torch.ty = c.y;
  torch.want = 0.8;
  torch.r *= 1.35;
  got[4] = true;
  show();
  sfx('homeKnock');
  sfx('levelComplete', { delay: 0.3 });
  haptic('success');
  cheer('Gevonden!', 0.5, 0.58, true);
  await p.wait(2.2);
  off();
  torch.done();
  arc({ ...useArcade.getInitialState() });
  for (const m of mice) d.scene.remove(m.f.g);
  d.scene.remove(extra);
}
