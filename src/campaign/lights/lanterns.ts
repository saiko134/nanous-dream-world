/** Twelve lanterns: light them, and send them out between the sleeping ducks. */
import * as THREE from 'three';
import { haptic, sfx } from '../../core/feedback';
import { clamp, damp } from '../../core/util';
import { bot } from '../bot';
import type { Play } from '../director';
import { tween } from '../diorama';
import { halo, star3 } from '../kit';
import { arc, cheer, useArcade } from '../run/arcade';
import { thing } from '../sets';
import { until } from '../plans/walk';

interface Lamp {
  m: THREE.Group;
  g: THREE.Sprite;
  lit: boolean;
  sent: boolean;
  done: boolean;
  v: THREE.Vector3;
  home: number;
}
const duck = () =>
  thing((b) => {
    b.sphere(0.42, { y: 0.16, sx: 1.25, sy: 0.72, color: '#a98a66', top: '#e8d8bc', seg: 18 });
    b.cone(0.2, 0.42, { x: -0.55, y: 0.3, rz: 1, color: '#8a6c4c', seg: 10 });
    b.sphere(0.23, { x: 0.3, y: 0.52, color: '#2f7a5c', top: '#56b088', seg: 16 });
    b.torus(0.17, 0.035, { x: 0.28, y: 0.37, rx: Math.PI / 2, color: '#fff6e0' });
    b.sphere(0.12, { x: 0.53, y: 0.48, sy: 0.5, sz: 0.9, color: '#ffb13c', finish: 'gloss', seg: 10 });
    for (const s of [1, -1]) b.box(0.09, 0.025, 0.03, { x: 0.4, y: 0.57, z: 0.19 * s, ry: -0.6 * s, color: '#173428' });
  });

export async function lanterns(p: Play) {
  const { d } = p;
  const N = 12;
  const world = new THREE.Group();
  d.scene.add(world);
  const lamps: Lamp[] = [];
  const put = (x: number) => {
    const m = thing((b) => {
      b.box(0.66, 0.08, 0.66, { y: 0.02, color: '#a87a4a', r: 0.02 });
      b.box(0.46, 0.56, 0.46, { y: 0.36, color: '#fff0d0', top: '#ffdca8', r: 0.06, finish: 'glow' });
      for (const s of [1, -1]) for (const q of [1, -1]) b.box(0.05, 0.6, 0.05, { x: 0.22 * s, y: 0.36, z: 0.22 * q, color: '#8a5a36' });
      b.cone(0.38, 0.22, { y: 0.76, color: '#c2503c', top: '#e8806a', seg: 4, ry: Math.PI / 4 });
    }, [x, -0.84, -1.7]);
    const g = halo('#ffc46a', 2.5, [0, 0.4, 0.2], 0);
    m.add(g);
    m.scale.setScalar(0.01);
    world.add(m);
    const o: Lamp = { m, g, lit: false, sent: false, done: false, v: new THREE.Vector3(), home: x };
    lamps.push(o);
    void tween(d, 0.5, (k) => m.scale.setScalar(0.01 + k));
  };
  for (const x of [-1.35, 0, 1.35]) put(x);
  // they sleep, and drift to and fro
  const ducks = ([[-1.4, -4.6, 0.9, 0.5], [1.7, -6.3, 1.3, 0.42], [-0.6, -8.2, 1.9, 0.5]] as const).map(([x, z, wide, slow], i) => {
    const m = duck();
    world.add(m);
    return { m, x, z, wide, slow, i, ow: 0 };
  });
  const geo = (r: number) => new THREE.ExtrudeGeometry(star3(r), { depth: r * 0.3, bevelEnabled: true, bevelSize: r * 0.16, bevelThickness: r * 0.16, bevelSegments: 2 });
  const gold = new THREE.MeshStandardMaterial({ color: '#ffe06a', emissive: '#ffb52e', emissiveIntensity: 0.9, roughness: 0.3 });
  const big = ([[-2.3, -6], [2.5, -4.6], [1, -9.4]] as const).map(([x, z]) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(geo(0.36), gold), halo('#ffe48a', 2.4, [0, 0, -0.2], 0.7));
    g.position.set(x, -0.15, z);
    world.add(g);
    return { g, on: false };
  });
  let have = 0;
  let score = 0;
  let begun = false;
  let row = 0;
  const hud = () => arc({ road: { k: have / N, marks: [4, 8, 12].map((k) => ({ k: k / N, on: have >= k })) }, score, stars: big.map((b) => b.on) });
  arc({ ready: { title: 'Twaalf lichtjes', text: 'Tik een lantaarn aan. Veeg hem dan het water op, langs de slapende eenden.', how: 'drag' } });
  hud();
  // the way he will go
  const dots = Array.from({ length: 9 }, () => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.09, 14), new THREE.MeshBasicMaterial({ color: '#fff3c0', transparent: true, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    world.add(m);
    return m;
  });
  let hold: { o: Lamp; x: number; y: number; vx: number; vz: number; far: number } | null = null;
  const pick = (x: number, y: number) => {
    let best: Lamp | null = null;
    let near = Math.max(64, d.size.w * 0.17);
    for (const o of lamps) {
      if (o.sent) continue;
      const q = d.spot(o.m.position.clone().setY(-0.5));
      const far = Math.hypot(q.x - x, q.y - y);
      if (far < near) {
        near = far;
        best = o;
      }
    }
    return best;
  };
  const say = (at: THREE.Vector3, t: string, large = false) => {
    const q = d.spot(at.clone().setY(0.9));
    cheer(t, q.x / d.size.w, clamp(q.y / d.size.h, 0.2, 0.8), large);
  };
  p.on({
    down: (x, y) => {
      if (!begun) {
        begun = true;
        arc({ ready: null });
        sfx('djGo', { gain: 0.5 });
      }
      const o = pick(x, y);
      if (!o) return;
      if (!o.lit) {
        o.lit = true;
        sfx('fuse', { gain: 0.25 });
        sfx('homeLampOn', { gain: 0.4, pitch: 0.8 });
        haptic('soft');
        d.fx.burst('star', o.m.position.clone().setY(0), { n: 6, color: '#ffe2a0', speed: 1.2, size: 0.2, life: 0.6 });
      }
      hold = { o, x, y, vx: 0, vz: 0, far: 0 };
    },
    move: (x, y) => {
      if (!hold) return;
      const dx = x - hold.x;
      const dy = hold.y - y;
      hold.far = Math.hypot(dx, dy);
      // a push upwards always goes out to sea
      const a = clamp(Math.atan2(dx, Math.max(8, dy)), -0.75, 0.75);
      hold.vx = Math.sin(a) * 3.1;
      hold.vz = -Math.cos(a) * 3.1;
    },
    up: () => {
      const h = hold;
      hold = null;
      if (!h || h.far < 22) return;
      h.o.sent = true;
      h.o.v.set(h.vx, 0, h.vz);
      sfx('homeSplash', { gain: 0.25, pitch: 0.8 });
      sfx('whoosh', { gain: 0.15, pitch: 0.8 });
      haptic('light');
    },
  });
  bot(() => {
    const o = lamps.find((q) => !q.sent && q.m.scale.x > 0.9);
    if (!o) return { do: 'wait' };
    const q = d.spot(o.m.position.clone().setY(-0.5));
    const side = ducks[0].m.position.x > o.m.position.x ? -1 : 1;
    return o.lit ? { do: 'drag', ...q, tx: q.x + side * 34, ty: q.y - 90 } : { do: 'tap', ...q };
  });
  const off = p.tick((dt, t) => {
    for (const k of ducks) {
      k.ow = Math.max(0, k.ow - dt);
      k.m.position.set(k.x + Math.sin(t * k.slow + k.i * 2) * k.wide, -0.82 + Math.sin(t * 1.4 + k.i) * 0.04 + Math.sin(k.ow * 12) * 0.12 * k.ow, k.z);
      k.m.rotation.y = Math.cos(t * k.slow + k.i * 2) > 0 ? 0.25 : Math.PI - 0.25;
      k.m.rotation.z = Math.sin(t * 1.2 + k.i) * 0.05;
    }
    big.forEach((b, i) => (b.g.rotation.y = Math.sin(t * 1.5 + i) * 0.6));
    dots.forEach((m, i) => {
      m.visible = !!hold && hold.far > 22;
      if (!hold) return;
      const k = (i + 1) * 0.6 + ((t * 1.6) % 0.6);
      const s = Math.hypot(hold.vx, hold.vz) || 1;
      m.position.set(hold.o.m.position.x + (hold.vx / s) * k, -0.72, hold.o.m.position.z + (hold.vz / s) * k);
      (m.material as THREE.MeshBasicMaterial).opacity = 1 - i / 10;
    });
    lamps.forEach((o, i) => {
      const mat = o.g.material as THREE.SpriteMaterial;
      mat.opacity = damp(mat.opacity, o.lit ? 0.85 + Math.sin(t * 7 + i) * 0.08 : 0, 4, dt);
      const q = o.m.position;
      q.y = -0.84 + Math.sin(t * 1.3 + i * 1.4) * 0.05;
      o.m.rotation.z = Math.sin(t * 1.1 + i) * 0.05;
      if (!o.sent) return;
      q.addScaledVector(o.v, dt);
      o.m.rotation.y += dt * 0.15;
      if (o.done) {
        // out there they slow down, and follow each other
        o.v.multiplyScalar(Math.exp(-0.5 * dt));
        o.v.z = Math.min(o.v.z, -0.34);
        o.v.x = damp(o.v.x, Math.sin(t * 0.4 + i * 2) * 0.1, 1.5, dt);
        return;
      }
      for (const b of big) {
        if (b.on || Math.hypot(b.g.position.x - q.x, b.g.position.z - q.z) > 0.8) continue;
        b.on = true;
        b.g.visible = false;
        score += 3;
        hud();
        sfx('djBigStar', { gain: 0.6 });
        haptic('success');
        say(b.g.position, 'Grote ster!', true);
        d.fx.burst('star', b.g.position, { n: 20, colors: ['#ffd23c', '#ffffff'], speed: 3.4, size: 0.32, life: 0.9 });
      }
      for (const k of ducks) {
        if (Math.hypot(k.m.position.x - q.x, k.m.position.z - q.z) > (p.help ? 0.55 : 0.78) || k.ow > 0) continue;
        // she opens one eye, and pushes him gently back
        k.ow = 1;
        o.sent = false;
        row = 0;
        sfx('homeSqueak', { pitch: 0.6, gain: 0.5 });
        haptic('medium');
        say(k.m.position, 'Kwak?');
        d.fx.burst('feather', k.m.position.clone().setY(0), { n: 7, color: '#e8d8bc', speed: 1.6, size: 0.22, life: 0.9 });
        p.oops();
        const from = q.clone();
        void tween(d, 1.3, (e) => {
          q.x = from.x + (o.home - from.x) * e;
          q.z = from.z + (-1.7 - from.z) * e;
        });
        return;
      }
      if (q.z < -10.2) {
        o.done = true;
        have++;
        row++;
        score += Math.min(4, row);
        hud();
        sfx('storyNote', { pitch: [392, 440, 493.88, 587.33, 659.26][have % 5], gain: 0.7 });
        if (row > 1) say(q, `${row} op een rij`);
        if (have % 4 === 0) p.cue(have / N);
        const x = o.home;
        if (lamps.length < N) void p.wait(0.3).then(() => put(x));
      }
    });
  });
  await until(p, () => have === N);
  const got = big.filter((b) => b.on).length;
  sfx('chime', { gain: 0.7 });
  haptic('success');
  arc({ result: { stars: got, of: 3, text: 'Ze weten zelf de weg' }, road: null, score: null, stars: [] });
  await p.wait(2.6);
  arc({ ...useArcade.getInitialState() });
  for (const o of [...dots, ...big.map((b) => b.g)]) world.remove(o);
  await p.wait(2);
  off();
}
