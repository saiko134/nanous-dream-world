/** Three the same, as you see and hear it: a heap of real things, a shelf, and what you are looking for. */
import { useEffect, useState } from 'react';
import * as THREE from 'three';
import type { Sprite } from '../../art/models';
import { haptic, sfx } from '../../core/feedback';
import { clamp, damp, mulberry32 } from '../../core/util';
import { bot } from '../bot';
import type { Play } from '../director';
import { PATCHES, SetBuilder, planks } from '../kit';
import { until } from '../plans/walk';
import { arc, cheer, useArcade } from '../run/arcade';
import { model, picture } from '../things';
import type { Order } from './jobs';
import { SHELF, Shelf, best, deal, free, type DealJob } from './rules';

export type Floor = 'kist' | 'tafel' | 'kleed' | 'planken' | 'steiger';
export interface TripleJob extends DealJob {
  title: string;
  text: string;
  floor: Floor;
  /** not ready before the last thing is gone */
  all?: boolean;
  /** what three the same are for: the name of who gets it, and what */
  orders?: Order[];
  /** somebody comes past every now and then: then you have to keep still */
  guard?: { soon: string; now: string; seen: string };
  /** something special has been found; or an order is ready */
  found?(k: string, n: number): void;
  done: string;
}

const URLS = new WeakMap<Sprite, string>();
function urlOf(s: Sprite) {
  let u = URLS.get(s);
  if (!u) URLS.set(s, (u = s.img.toDataURL()));
  return u;
}
export function Pic({ name }: { name: string }) {
  const [s, set] = useState<Sprite | null>(null);
  useEffect(() => {
    let live = true;
    void picture(name).then((q) => live && set(q));
    return () => void (live = false);
  }, [name]);
  return s ? <img src={urlOf(s)} alt="" draggable={false} /> : null;
}

/* ---------------- what it lies on ---------------- */

const W = 6.9;
const D = 7.9;
function floor(kind: Floor) {
  const b = new SetBuilder();
  const r = mulberry32(6);
  if (kind === 'kist') {
    planks(b, W + 9, D + 16, { y: -1.7, z: 1, colors: ['#4a3550', '#432f4b', '#523b58'], n: 12 });
    // the quilt at the bottom, grey with salt, and here and there a colour that shines through
    for (let i = 0; i < 6; i++)
      for (let k = 0; k < 7; k++) {
        const c = new THREE.Color(PATCHES[(i * 3 + k * 5) % 8]).lerp(new THREE.Color('#9a98a8'), 0.72);
        b.box(W / 6 - 0.03, 0.16, D / 7 - 0.03, { x: (i - 2.5) * (W / 6), y: -0.5 + r() * 0.05, z: (k - 3) * (D / 7), color: '#' + c.getHexString(), finish: 'fabric', r: 0.07 });
      }
    for (const s of [1, -1]) {
      for (let q = 0; q < 2; q++) b.box(0.34, 0.95, D + 0.9, { x: (W / 2 + 0.24) * s, y: -0.55 + q * 0.98, color: q ? '#a8703e' : '#8f5c32', top: q ? '#c98a50' : undefined, r: 0.07 });
      for (let q = 0; q < 2; q++) b.box(W + 0.9, 0.95, 0.34, { z: (D / 2 + 0.24) * s, y: -0.55 + q * 0.98, color: q ? '#a8703e' : '#8f5c32', top: q ? '#c98a50' : undefined, r: 0.07 });
      for (const q of [1, -1]) {
        b.box(0.66, 2.1, 0.66, { x: (W / 2 + 0.24) * s, z: (D / 2 + 0.24) * q, y: -0.05, color: '#d6a33e', top: '#ffd678', finish: 'metal', r: 0.1 });
        b.sphere(0.12, { x: (W / 2 + 0.24) * s, z: (D / 2 + 0.24) * q, y: 1.04, sy: 0.5, color: '#fff0b8', finish: 'metal' });
      }
    }
  } else if (kind === 'tafel') {
    planks(b, W + 9, D + 16, { y: -2.4, z: 1, colors: ['#8a5436', '#7e4c30', '#955c3c'], n: 12 });
    b.box(W + 1.1, 0.5, D + 1, { y: -0.72, color: '#a86b3c', top: '#cf9058', r: 0.24 });
    for (let i = 0; i < 9; i++) for (let k = 0; k < 10; k++) b.box((W + 0.3) / 9, 0.06, (D + 0.2) / 10, { x: (i - 4) * ((W + 0.3) / 9), y: -0.45, z: (k - 4.5) * ((D + 0.2) / 10), color: (i + k) % 2 ? '#fff6e6' : '#9fc8e8', finish: 'fabric', r: 0.01 });
  } else if (kind === 'kleed') {
    planks(b, W + 9, D + 16, { y: -0.75, z: 1, colors: ['#5c4260', '#543b58', '#654a69'], n: 12 });
    b.cyl(W / 2 + 0.5, W / 2 + 0.5, 0.12, { y: -0.55, sz: 1.16, color: '#c0578a', top: '#dd78a8', finish: 'fabric', seg: 60 });
    b.cyl(W / 2 + 0.05, W / 2 + 0.05, 0.14, { y: -0.54, sz: 1.16, color: '#f3c8dc', finish: 'fabric', seg: 60 });
    b.cyl(W / 2 - 0.3, W / 2 - 0.3, 0.16, { y: -0.53, sz: 1.16, color: '#8668c8', top: '#a186e0', finish: 'fabric', seg: 60 });
  } else if (kind === 'planken') {
    planks(b, W + 9, D + 16, { y: -1.5, z: 1, colors: ['#7a4a34', '#70422e', '#84523a'], n: 12 });
    b.box(W + 1, 0.3, D + 0.9, { y: -0.68, color: '#b98a58', top: '#dcb07a', r: 0.1 });
    for (const s of [1, -1]) b.box(0.3, 1, D + 0.9, { x: (W / 2 + 0.3) * s, y: -0.3, color: '#9a6a3e', top: '#e0b47c', r: 0.08 });
    for (const s of [1, -1]) b.box(W + 0.9, 1, 0.3, { z: (D / 2 + 0.3) * s, y: -0.3, color: '#9a6a3e', top: '#e0b47c', r: 0.08 });
  } else {
    b.box(W + 14, 0.2, D + 20, { y: -2.6, z: 1, color: '#2a8fae', top: '#4cc0d0' });
    planks(b, W + 1.4, D + 13, { y: -0.72, z: 1.5, colors: ['#b58a5a', '#a87d50', '#c09566'], n: 8 });
    for (const s of [1, -1]) for (const z of [-3.6, 2]) b.cyl(0.4, 0.44, 1.7, { x: (W / 2 + 0.75) * s, y: -0.3, z, color: '#7a5636', top: '#c89a6a' });
  }
  // the shelf
  b.box(W + 0.5, 0.4, 1.5, { y: -0.3, z: D / 2 + 1.75, color: '#5b3b86', top: '#7a55ac', r: 0.18 });
  for (let i = 0; i < SHELF; i++) b.box(0.84, 0.1, 1.06, { x: slotX(i), y: -0.09, z: D / 2 + 1.75, color: '#3a2460', top: '#442c70', r: 0.14 });
  const g = b.build();
  g.traverse((o) => ((o as THREE.Mesh).receiveShadow = true));
  return g;
}
const slotX = (i: number) => (i - (SHELF - 1) / 2) * 0.99;

/* ---------------- the game ---------------- */

const DIM = new Map<THREE.Material, THREE.Material>();
const dim = (m: THREE.Material) => {
  let q = DIM.get(m);
  if (!q) {
    q = m.clone();
    (q as THREE.MeshStandardMaterial).color?.multiplyScalar(0.36);
    (q as THREE.MeshStandardMaterial).color?.lerp(new THREE.Color('#2a1c5a'), 0.25);
    DIM.set(m, q);
  }
  return q;
};
/** lying down: the long side across, and as large as its neighbours */
function lying(kind: string) {
  const m = model(kind);
  const box = new THREE.Box3().setFromObject(m);
  const s = box.getSize(new THREE.Vector3());
  const c = box.getCenter(new THREE.Vector3());
  const k = 1.42 / Math.max(s.x, s.y, s.z * 0.8);
  m.position.copy(c).multiplyScalar(-1);
  const g = new THREE.Group();
  const q = new THREE.Group();
  q.add(m);
  q.scale.setScalar(k);
  q.rotation.x = -0.95;
  g.add(q);
  return g;
}

interface Bit {
  g: THREE.Group;
  parts: { m: THREE.Mesh; lit: THREE.Material; dark: THREE.Material }[];
  home: THREE.Vector3;
  ry: number;
  to: THREE.Vector3;
  size: number;
  state: 'pile' | 'shelf' | 'out' | 'gone';
  free: boolean;
  hop: number;
  shake: number;
  v: number;
}

export async function triple(p: Play, job: TripleJob) {
  const { d } = p;
  d.out();
  d.place.group.visible = false;
  if (d.skyMesh) d.skyMesh.visible = false;
  d.sweep();
  const g = new THREE.Group();
  g.add(floor(job.floor));
  d.scene.add(g);
  d.scene.background = new THREE.Color(job.floor === 'steiger' ? '#2f9ab8' : job.floor === 'tafel' || job.floor === 'planken' ? '#4a2a2a' : '#2b1d3a');
  d.light({ sky: '#fff6ff', ground: '#8a70b0', hemi: 1.9, key: '#fff0d4', keyAt: [-4, 12, 5], keyK: 2.3, fill: '#a8b4ff', fillK: 0.5, env: 0.5, lamp: '#ffc070', lampK: 0, lampFar: 10 });
  d.look({ at: [0, 0, 0.55], w: 7.9, h: 15.4, pitch: 1.2 }, true);
  // somebody large who stands in the light
  const shade = new THREE.MeshBasicMaterial({ color: '#120a30', transparent: true, opacity: 0, depthTest: false });
  const shadow = new THREE.Group();
  for (const [x, z, rx, rz] of [[0, -1.2, 1.9, 2.2], [0, 3.2, 3.1, 3.4], [0, -2.7, 2.6, 0.5]]) {
    const q = new THREE.Mesh(new THREE.CircleGeometry(1, 40), shade);
    q.rotation.x = -Math.PI / 2;
    q.position.set(x, 5, z);
    q.scale.set(rx, rz, 1);
    q.renderOrder = 9;
    shadow.add(q);
  }
  shadow.position.x = 9;
  g.add(shadow);
  const { lies } = deal({ ...job, mix: p.help ? 2 : job.mix });
  const there = lies.map(() => true);
  const r = mulberry32(job.seed + 5);
  const proto = new Map<string, THREE.Group>();
  const bits: Bit[] = lies.map((q) => {
    let a = proto.get(q.kind);
    if (!a) proto.set(q.kind, (a = lying(q.kind)));
    const c = a.clone();
    const parts: Bit['parts'] = [];
    c.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true;
      m.receiveShadow = false;
      const lit = m.material as THREE.Material;
      parts.push({ m, lit, dark: dim(lit) });
    });
    const home = new THREE.Vector3(q.x, -0.1 + q.l * 0.52, q.z);
    c.position.copy(home).setY(home.y + 9 + r() * 5);
    c.rotation.y = (r() - 0.5) * 0.7;
    g.add(c);
    return { g: c, parts, home, ry: c.rotation.y, to: home.clone(), size: 1, state: 'pile', free: true, hop: 0, shake: 0, v: 0 };
  });
  const shelf = new Shelf((i) => lies[i].kind);
  const want = (job.orders ?? job.specials.map((kind) => ({ kind, who: undefined }))).map((o) => ({ ...o, on: false }));
  const show = () => arc({ slots: want.map((o) => ({ pic: <Pic name={o.kind} />, on: o.on, who: o.who })) });
  const look = () => {
    bits.forEach((q, i) => {
      if (q.state !== 'pile') return;
      const f = free(lies, there, i);
      if (f !== q.free) {
        q.free = f;
        for (const x of q.parts) x.m.material = f ? x.lit : x.dark;
        if (f && begun) q.hop = 1;
      }
    });
  };
  const shelve = () =>
    shelf.on.forEach((i, k) => {
      bits[i].to.set(slotX(k), 0.28, D / 2 + 1.75);
      bits[i].size = 0.66;
    });
  let begun = false;
  let busy = 0;
  let taken: number[] = [];
  let run = 0;
  let won = false;
  let closed = false;
  let help: number | null = null;
  let found = 0;
  const AT = new THREE.Vector3();
  const at = (i: number) => d.spot(AT.copy(bits[i].g.position).setY(bits[i].g.position.y + 0.2));
  const score = (kind: string, n: number) => {
    const o = want.find((q) => !q.on && q.kind === kind);
    if (!o) return;
    o.on = true;
    found++;
    show();
    job.found?.(kind, found);
    p.cue(found / want.length);
    sfx('shelfDone', { pitch: 1 + n * 0.04 });
  };
  const out = (i: number) => {
    there[i] = false;
    look();
  };
  const grab = (i: number) => {
    const q = bits[i];
    help = null;
    arc({ teach: null });
    haptic('light');
    if (lies[i].special) {
      // what we were looking for: up into the light with it
      q.state = 'out';
      out(i);
      q.to.set(0, 5.4, 0.4);
      q.size = 2.1;
      busy++;
      sfx('homeKnock');
      sfx('chime', { delay: 0.1, pitch: 1 + found * 0.1 });
      haptic('success');
      d.fx.burst('star', AT.copy(q.g.position).setY(3), { n: 22, colors: ['#ffe28a', '#ffffff', '#ffc0dc'], speed: 4, size: 0.4, life: 1 });
      void p.wait(1.15).then(() => {
        q.state = 'gone';
        q.size = 0;
        busy--;
        score(lies[i].kind, found);
      });
      return;
    }
    if (shelf.full) return;
    q.state = 'shelf';
    out(i);
    q.hop = 1;
    taken.push(i);
    sfx('tap', { pitch: 1.1 + shelf.on.length * 0.05 });
    const three = shelf.add(i);
    if (three) {
      // they lie next to each other first, and then they jump together
      const mid = [...shelf.on];
      const row = [...mid];
      const k0 = mid.length ? Math.max(0, mid.filter((m) => bits[m].to.x < bits[three[0]].to.x).length) : 0;
      row.splice(k0, 0, ...three);
      row.forEach((m, k) => {
        bits[m].to.set(slotX(Math.min(SHELF - 1, k)), 0.28, D / 2 + 1.75);
        bits[m].size = 0.66;
      });
      taken = taken.filter((m) => !three.includes(m));
      for (const m of three) bits[m].state = 'out';
      busy++;
      run++;
      const n = run;
      void p.wait(0.3).then(() => {
        for (const m of three) {
          bits[m].to.set(bits[three[1]].to.x, 1.5, D / 2 + 1.2);
          bits[m].size = 0.8;
        }
      });
      void p.wait(0.5).then(() => {
        const c = bits[three[1]].g.position;
        d.fx.burst('star', AT.copy(c), { n: 16, colors: ['#ffe28a', '#ffffff', '#ff9ac8', '#9fe6dc'], speed: 4.6, size: 0.36, life: 0.8 });
        d.fx.burst('puff', AT.copy(c), { n: 6, color: '#fff4ff', speed: 2, size: 0.7, life: 0.5 });
        sfx('djPop', { pitch: 1 + Math.min(8, n) * 0.06 });
        sfx('fitClick', { delay: 0.04 });
        haptic('medium');
        d.bump(0.06);
        const s = d.spot(AT);
        if (n > 1) cheer(`${n} op een rij!`, clamp(s.x / d.size.w, 0.3, 0.7), 0.76);
        for (const m of three) {
          bits[m].state = 'gone';
          bits[m].size = 0;
        }
        busy--;
        score(lies[i].kind, n);
        shelve();
      });
      return;
    }
    if (shelf.on.filter((m) => lies[m].kind === lies[i].kind).length === 1) run = 0;
    shelve();
    if (shelf.full) {
      // no more room. Nobody is angry: the last three go back where they were
      busy++;
      sfx('wrong');
      haptic('slam');
      for (const m of shelf.on) bits[m].shake = 1;
      void p.wait(0.7).then(() => {
        cheer('Plank vol!', 0.5, 0.72, true);
        for (let k = 0; k < 3; k++) back();
        busy--;
        p.oops();
      });
    } else if (shelf.on.length === SHELF - 1) {
      sfx('homeKnock', { gain: 0.6 });
      for (const m of shelf.on) bits[m].shake = 0.6;
    }
  };
  // steps on the jetty
  let watch = 13;
  let steps = 0;
  let eye = 0;
  const guard = (dt: number) => {
    const q = job.guard;
    if (!q || !begun || won) return;
    watch -= dt;
    if (watch > 2 || busy) return;
    if (watch > 0) {
      if ((steps -= dt) <= 0) {
        steps = 0.5;
        sfx('storyTap', { gain: 1.2 - watch * 0.3, pitch: 0.7 });
        arc({ teach: q.soon });
      }
      return;
    }
    if (!eye) {
      eye = 1;
      arc({ teach: q.now });
      haptic('medium');
    }
    if (watch < -2.4) {
      eye = 0;
      watch = p.help ? 22 : 15;
      arc({ teach: null });
      sfx('homeSoft', { pitch: 1.3 });
    }
  };
  const back = () => {
    const i = taken.pop();
    if (i === undefined) return false;
    shelf.on = shelf.on.filter((m) => m !== i);
    there[i] = true;
    const q = bits[i];
    q.state = 'pile';
    q.to.copy(q.home);
    q.size = 1;
    q.hop = 1;
    q.free = true;
    for (const x of q.parts) x.m.material = x.lit;
    look();
    shelve();
    sfx('homeSoft', { pitch: 1.2 });
    return true;
  };
  const pick = (x: number, y: number) => {
    const reach = (d.size.w / 7.9) * 0.78;
    let b = -1;
    let top = -1e9;
    bits.forEach((q, i) => {
      if (q.state !== 'pile') return;
      const s = at(i);
      const far = Math.hypot(s.x - x, s.y - y);
      if (far > reach) return;
      const v = (q.free ? 2 : 0) + lies[i].l * 0.15 - far / reach;
      if (v > top) {
        top = v;
        b = i;
      }
    });
    return b;
  };
  p.hint(() => {
    help = best(lies, there, shelf);
    sfx('hint');
  });
  show();
  arc({ ready: { title: job.title, text: job.text, how: 'pick' }, undo: () => { if (!busy && !back()) sfx('wrong', { gain: 0.4 }); } });
  p.on({
    down: (x, y) => {
      if (!begun) {
        begun = true;
        arc({ ready: null });
        sfx('djGo');
        help = best(lies, there, shelf);
        return;
      }
      if (won || busy > 2) return;
      if (eye) {
        cheer(job.guard!.seen, 0.5, 0.4, true);
        sfx('wrong');
        haptic('slam');
        d.bump(0.3);
        for (let k = 0; k < 2; k++) back();
        p.oops();
        return;
      }
      const i = pick(x, y);
      if (i < 0) return;
      if (bits[i].free) return grab(i);
      // something lies on top: show what
      bits[i].shake = 0.7;
      sfx('homeSoft', { pitch: 0.7 });
      bits.forEach((q, j) => {
        if (q.state === 'pile' && q.free && lies[j].l > lies[i].l && Math.abs(lies[j].x - lies[i].x) < 1.1 && Math.abs(lies[j].z - lies[i].z) < 1.1) q.hop = 0.8;
      });
    },
  });
  bot(() => {
    if (!begun) return { do: 'tap', x: d.size.w / 2, y: d.size.h * 0.5 };
    if (busy || won || eye) return { do: 'wait' };
    const i = best(lies, there, shelf);
    return i < 0 ? { do: 'wait' } : { do: 'tap', ...at(i) };
  });
  look();
  sfx('homeSoft', { gain: 0.5 });
  let drop = 0;
  await until(p, (dt, t) => {
    drop += dt;
    guard(dt);
    shade.opacity = damp(shade.opacity, eye ? 0.62 : 0, 7, dt);
    shadow.position.x = damp(shadow.position.x, eye ? 0 : watch > 5 ? -9 : 9, 3, dt);
    bits.forEach((q, i) => {
      const o = q.g;
      if (!o.visible) return;
      q.hop = Math.max(0, q.hop - dt * 3.4);
      q.shake = Math.max(0, q.shake - dt * 2);
      // in the beginning everything tumbles in, layer after layer
      const wait = lies[i].l * 0.16 + (i % 7) * 0.03;
      if (drop < 1.6 && !begun) {
        if (drop > wait) {
          q.v -= 34 * dt;
          o.position.y += q.v * dt;
          if (o.position.y < q.home.y) {
            o.position.y = q.home.y;
            q.v *= -0.24;
          }
        }
        return;
      }
      const s = q.state === 'pile' ? 14 : 13;
      o.position.x = damp(o.position.x, q.to.x, s, dt);
      o.position.z = damp(o.position.z, q.to.z, s, dt);
      const lift = Math.sin(q.hop * Math.PI) * (q.state === 'shelf' ? 1.6 : 0.34) + (help === i ? Math.abs(Math.sin(t * 5)) * 0.5 : 0);
      o.position.y = damp(o.position.y, q.to.y + lift, 20, dt);
      const k = damp(o.scale.x, q.size * (help === i ? 1.1 : 1), q.state === 'gone' ? 22 : 12, dt);
      o.scale.setScalar(Math.max(0.0001, k));
      if (q.state === 'gone' && k < 0.03) o.visible = false;
      o.rotation.y = q.state === 'out' && lies[i].special ? o.rotation.y + dt * 4 : damp(o.rotation.y, q.state === 'pile' ? q.ry : 0, 10, dt);
      o.rotation.z = Math.sin(t * 46) * q.shake * 0.16;
    });
    if (!won && !busy && found >= want.length && (!job.all || !there.some(Boolean))) {
      won = true;
      help = null;
      // what is left is allowed out as well
      sfx('levelComplete');
      haptic('success');
      bits.forEach((q, i) => {
        if (q.state === 'gone') return;
        void p.wait(0.15 + (i % 24) * 0.03).then(() => {
          if (i % 3 === 0) d.fx.burst('star', AT.copy(q.g.position), { n: 5, colors: ['#ffe28a', '#ff9ac8', '#9fe6dc'], speed: 3, size: 0.3, life: 0.7 });
          q.state = 'gone';
          q.size = 0;
          if (i % 2) sfx('djPop', { gain: 0.3, pitch: 1 + (i % 9) * 0.07 });
        });
      });
      cheer(job.done, 0.5, 0.42, true);
      void p.wait(2.2).then(() => void (closed = true));
    }
    return closed;
  });
  p.hint(null);
  arc({ ...useArcade.getInitialState() });
  d.scene.remove(g);
  d.place.group.visible = true;
  if (d.skyMesh) d.skyMesh.visible = true;
}

