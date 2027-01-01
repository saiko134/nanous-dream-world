/** Mission 27: a moth outside. Hold to flutter up, let go to sink, and mind the washing. */
import * as THREE from 'three';
import { haptic, sfx } from '../../core/feedback';
import { clamp, damp, mulberry32 } from '../../core/util';
import { bot } from '../bot';
import type { Play } from '../director';
import { crate, halo } from '../kit';
import { until } from '../plans/walk';
import { arc, cheer, useArcade } from '../run/arcade';
import { build, light } from '../run/parts';
import type { Level } from '../run/sim';
import { STRAAT } from '../run/themes';
import { World } from '../run/world';

const LONG = 236;
const STEP = 6.8;
const SPEED = 4.9;
/** where the way through is */
const road = (x: number) => 4.3 + Math.sin(x * 0.2) * 1.5 + Math.sin(x * 0.083 + 1) * 0.8;
type Kind = 'was' | 'kist' | 'poort' | 'goot';
interface Ob {
  x: number;
  kind: Kind;
  low: number;
  high: number;
  g: THREE.Group;
  water?: THREE.Object3D;
  hit: boolean;
  beat: number;
}
const CLOTH = ['#ff8fa8', '#8fd0f4', '#ffd36e', '#b9a0ff', '#8fe0b0', '#ffffff'];

/** washing on a line, from above */
const washing = (to: number, i: number) =>
  build((b) => {
    const high = 9.6;
    b.tube([new THREE.Vector3(-3, high + 0.5, 0), new THREE.Vector3(0, high, 0), new THREE.Vector3(3, high + 0.5, 0)], 0.04, { color: '#fff6e0' });
    const rnd = mulberry32(i + 3);
    for (let k = -1; k <= 1; k++) {
      const c = CLOTH[(i + k + 7) % 6];
      const len = high - to - (k ? 0.5 + rnd() * 0.9 : 0);
      b.box(0.8, len, 0.16, { x: k * 0.86, y: high - len / 2, color: c, top: '#fff8f0', r: 0.07, seg: 2 });
      for (let q = 0; q < len - 0.7; q += 1.1) b.box(0.82, 0.24, 0.17, { x: k * 0.86, y: high - len + 0.5 + q, color: k ? '#fff8f0' : '#ffffff', r: 0.04 });
      for (const s of [-0.28, 0.28]) b.capsule(0.05, 0.18, { x: k * 0.86 + s, y: high + 0.06, z: 0.1, color: '#e0a860' });
    }
  });
/** somebody is moving house: crates and a chimney pot on top */
const stack = (to: number, i: number) =>
  build((b) => {
    let y = 0;
    let k = 0;
    while (y < to - 1.1) {
      const h = Math.min(1.25, to - 0.9 - y);
      crate(b, [Math.sin(i + k * 2) * 0.16, y, 0], 1.9 - k * 0.1, h, 1.5, Math.sin(i * 3 + k) * 0.14, ['#c08a54', '#b07a48', '#cf9a62'][k % 3]);
      y += h;
      k++;
    }
    b.cyl(0.36, 0.5, to - y, { y: y + (to - y) / 2, color: '#c8584a', top: '#f08a70', seg: 18 });
    b.torus(0.4, 0.09, { y: to - 0.06, rx: Math.PI / 2, color: '#ffb088', seg: 20 });
  });
/** the gutter: now it pours, and now it does not */
const gutter = () =>
  build((b) => {
    b.box(3.4, 0.5, 1.5, { y: 9, color: '#4a3f78', top: '#7f74b4', r: 0.1 });
    for (const x of [-1.1, 1.1]) b.box(0.24, 0.9, 1, { x, y: 8.5, color: '#3a3164' });
    b.cyl(0.36, 0.44, 0.9, { y: 8.5, color: '#9aa8d8', finish: 'metal', seg: 16 });
    b.torus(0.42, 0.08, { y: 8.06, rx: Math.PI / 2, color: '#d0d8f8', finish: 'metal' });
  });

export async function moth(p: Play) {
  const { d } = p;
  const lamps = Array.from({ length: 8 }, (_, i) => 24 + i * ((LONG - 36) / 7));
  const plats: Level['plats'] = [];
  for (let x = -14; x < LONG + 30; x += 14) plats.push({ x0: x, x1: x + 13.96, y: 0, kind: 'land' });
  const rnd = mulberry32(12);
  const bits: [number, number][] = [];
  for (let x = 9; x < LONG; x += 1.5) if (Math.floor(x / 9) % 3 !== 2) bits.push([x, road(x)]);
  const stars: [number, number][] = [[58, 0], [121, 0], [189, 0]].map(([x]) => [x, road(x) > 4 ? road(x) - 1.7 : road(x) + 1.7]);
  const l: Level = { plats, mobs: [], bits, stars, lamps: lamps.map((x) => ({ x, y: 0 })), learn: [], end: LONG + 9, speed: SPEED };
  const w = new World(l, STRAAT);
  d.scene.add(w.group);
  const was = { fog: d.scene.fog, sky: d.skyMesh };
  d.scene.fog = new THREE.Fog(...STRAAT.fog);
  d.place.group.visible = false;
  if (d.skyMesh) d.scene.remove(d.skyMesh);
  const sky = (d.skyMesh = STRAAT.sky());
  (sky.material as THREE.MeshBasicMaterial).fog = false;
  d.scene.add(sky);
  d.light(STRAAT.mood);
  d.setLamp(null);
  light.front.value = 9999;
  d.out();
  const obs: Ob[] = [];
  for (let x = 17, i = 0; x < LONG - 6; x += STEP, i++) {
    // the lamps keep a place free
    if (lamps.some((q) => Math.abs(q - x) < 2.6)) continue;
    const y = road(x);
    const room = 1.95 - Math.min(0.4, i * 0.018);
    const kind: Kind = i < 2 ? 'kist' : i < 4 ? 'was' : (['poort', 'goot', 'was', 'poort', 'kist', 'goot'] as const)[i % 6];
    const g = new THREE.Group();
    const low = kind === 'kist' || kind === 'poort' ? y - room : -1;
    const high = kind === 'was' || kind === 'poort' ? y + room : 99;
    if (low > 0) g.add(stack(low, i));
    if (high < 90) g.add(washing(high, i));
    let water: THREE.Object3D | undefined;
    if (kind === 'goot') {
      g.add(gutter());
      water = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.56, 8, 14, 1, true), new THREE.MeshStandardMaterial({ color: '#a9d8ff', emissive: '#4a8ae0', emissiveIntensity: 0.5, transparent: true, opacity: 0.75, roughness: 0.2, side: THREE.DoubleSide }));
      water.position.y = 4.1;
      g.add(water);
    }
    g.position.set(x, 0, 0.1);
    d.scene.add(g);
    obs.push({ x, kind, low, high, g, water, hit: false, beat: rnd() * 2 });
  }
  const streaks = Array.from({ length: 14 }, () => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.06), new THREE.MeshBasicMaterial({ color: '#eef2ff', transparent: true, opacity: 0, depthWrite: false }));
    d.scene.add(m);
    return { m, x: rnd() * 12, y: 0.6 + rnd() * 9 };
  });
  const me = d.cast('bobijn', [0, 4, 0.2], 1.1);
  const size = me.root.scale.x;
  me.root.scale.setScalar(size * 1.9);
  // he glows a little, or you lose him in the dark
  const shine = halo('#ffd890', 3.4, [0, 4, 0], 0.55);
  d.scene.add(shine);
  let x = 0;
  let y = 4;
  let vy = 0;
  let hold = false;
  let begun = false;
  let dizzy = 0;
  let score = 0;
  let chain = 0;
  let chainT = 0;
  let lit = 0;
  let gust = 0;
  let wind = 9;
  let dir = 1;
  let flap = 0;
  let spin = 0;
  const gotBit = new Uint8Array(bits.length);
  const gotStar = [false, false, false];
  const AT = new THREE.Vector3();
  const say = (t: string, big = false) => {
    const q = d.spot(AT.set(x, y + 1.9, 0));
    cheer(t, clamp(q.x / d.size.w, 0.3, 0.7), clamp(q.y / d.size.h, 0.2, 0.8), big);
  };
  const show = () => arc({ road: { k: clamp(x / LONG, 0, 1), marks: lamps.map((q, i) => ({ k: q / LONG, on: i < lit })) } });
  const look = (cut = false) => d.look({ at: [x + 2.6, 5, 0], w: 8.8, h: 12, pitch: 0.07, yaw: 0.12 }, cut, 9);
  look(true);
  arc({ ready: { title: 'Bobijn gaat naar buiten', text: 'Houd vast: fladderen. Laat los: zakken. Vlieg van lamp naar lamp.', how: 'hold' }, score: 0, stars: gotStar });
  show();
  p.on({
    down: () => {
      if (!begun) {
        begun = true;
        arc({ ready: null });
        sfx('djGo');
      }
      hold = true;
      sfx('homeSoft', { gain: 0.3, pitch: 1.7 });
    },
    up: () => (hold = false),
  });
  bot(() => {
    if (!begun) return { do: 'hold', x: d.size.w / 2, y: d.size.h * 0.7 };
    return y + vy * 0.22 < road(x + 1.1) ? { do: 'hold', x: d.size.w / 2, y: d.size.h * 0.7 } : { do: 'wait' };
  });
  // (a test lets go by not holding)
  const dev = import.meta.env.DEV && (window as unknown as { __runbot?: boolean }).__runbot;
  await until(p, (dt, t) => {
    if (dev && begun) hold = y + vy * 0.2 < road(x + 1.1);
    w.update(dt, t, x + 3, 0, gotBit);
    dizzy = Math.max(0, dizzy - dt);
    chainT = Math.max(0, chainT - dt);
    if (begun) {
      vy = clamp(vy + (hold && dizzy < 0.5 ? 19 : -14) * dt, -5.2, 5);
      x += SPEED * (dizzy > 0 ? 0.35 : p.help ? 0.82 : 1) * dt;
      wind -= dt;
      if (wind < 0 && gust <= 0) {
        gust = 2.1;
        wind = (p.help ? 14 : 8.5) + rnd() * 3;
        dir = rnd() > 0.5 ? 1 : -1;
        sfx('storyWind', { gain: 0.5 });
        cheer(dir > 0 ? 'Wind! Omhoog!' : 'Wind! Omlaag!', 0.5, 0.3);
        p.next();
      }
      gust = Math.max(0, gust - dt);
      if (gust > 0 && gust < 1.7) vy += dir * 5.2 * dt;
      y += vy * dt;
      if (y < 0.7) {
        y = 0.7;
        vy = Math.max(vy, 2.4);
      }
      if (y > 8.6) {
        y = 8.6;
        vy = Math.min(vy, -0.5);
      }
    } else y = 4 + Math.sin(t * 2.4) * 0.25;
    for (const s of streaks) {
      s.x -= dt * (gust > 0 ? 15 : 0);
      if (s.x < -4) s.x += 13;
      s.m.position.set(x + s.x, s.y, 1.6);
      s.m.rotation.z = dir * 0.16 * (gust > 0 ? -1 : 0);
      const m = s.m.material as THREE.MeshBasicMaterial;
      m.opacity = damp(m.opacity, gust > 0 && gust < 1.8 ? 0.6 : 0, 8, dt);
    }
    for (const o of obs) {
      o.g.visible = o.x > x - 7 && o.x < x + 15;
      if (!o.g.visible) continue;
      let bad = y < o.low + 0.34 || y > o.high - 0.4;
      if (o.water) {
        // it is always dry for a moment when you come by; look first
        const k = (t * 0.62 + o.beat) % 1;
        const on = k < 0.45;
        const soon = k > 0.86;
        o.water.visible = on || soon;
        o.water.scale.set(on ? 1 + Math.sin(t * 30) * 0.06 : 0.16, 1, on ? 1 : 0.16);
        bad = on;
        if (on && Math.random() < dt * 22) d.fx.burst('bubble', AT.set(o.x, 0.3, 0.6), { n: 2, color: '#dff0ff', speed: 2.4, size: 0.24, life: 0.45, gravity: 8 });
      } else o.g.rotation.z = Math.sin(t * 1.4 + o.x) * (o.kind === 'was' ? 0.015 : 0);
      if (o.hit || !bad || Math.abs(o.x - x) > (o.water ? 0.72 : 1.16)) continue;
      o.hit = true;
      dizzy = 1;
      spin = 1;
      const lost = Math.min(5, score);
      score -= lost;
      arc({ score });
      // pushed towards where there is room
      vy = (road(o.x) - y) * 2.6;
      sfx(o.water ? 'homeSplash' : o.kind === 'was' ? 'homeSoft' : 'homeKnock');
      sfx('warsOuch', { gain: 0.35, pitch: 1.5 });
      haptic('medium');
      d.bump(0.2);
      say(o.water ? 'NAT!' : o.kind === 'was' ? 'Mmpf!' : 'Au!');
      d.fx.burst(o.water ? 'bubble' : 'feather', AT.set(x, y, 0.6), { n: 12, color: o.water ? '#cfe6ff' : '#f0e0c0', speed: 3, size: 0.28, life: 0.8 });
      p.oops();
    }
    for (let i = 0; i < bits.length; i++) {
      if (gotBit[i] || Math.abs(bits[i][0] - x) > 0.8 || Math.abs(bits[i][1] - y) > 0.95) continue;
      gotBit[i] = 1;
      chain = chainT > 0 ? Math.min(12, chain + 1) : 0;
      chainT = 0.8;
      score++;
      arc({ score });
      sfx('coinTick', { pitch: 0.85 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 24, 24][chain] / 12), gain: 0.5 });
      d.fx.burst('dot', AT.set(bits[i][0], bits[i][1], 0.3), { n: 4, color: '#fff0a8', speed: 1.8, size: 0.26, life: 0.35 });
    }
    stars.forEach(([sx, sy], i) => {
      if (gotStar[i] || Math.hypot(sx - x, sy - y) > 1.35) return;
      gotStar[i] = true;
      w.stars[i].visible = false;
      arc({ stars: [...gotStar] });
      sfx('djBigStar');
      haptic('success');
      say('Gevonden!', true);
      d.fx.burst('star', AT.set(sx, sy, 0.3), { n: 26, colors: ['#ffd23c', '#ffffff'], speed: 4.4, size: 0.4, life: 1 });
    });
    if (lit < lamps.length && x > lamps[lit] - 0.3) {
      w.lamps[lit].g.userData.lit = true;
      lit++;
      sfx('homeLampOn', { pitch: 1 + lit * 0.04 });
      sfx('chime', { pitch: 1 + lit * 0.08 });
      haptic('success');
      d.fx.burst('star', AT.set(lamps[lit - 1], 4.4, 0.2), { n: 26, colors: ['#ffe9a0', '#ffffff'], speed: 4.6, size: 0.36, life: 1 });
      cheer(['Een lamp!', 'Warm!', 'Nog een!', 'Halverwege!', 'Niet kijken!', 'Zelf gevonden!', 'Bijna thuis!', 'De laatste!'][lit - 1], 0.5, 0.3, true);
      if (lit % 2) p.next();
    }
    show();
    spin = Math.max(0, spin - dt * 1.4);
    flap += dt * (hold ? 30 : 9);
    me.root.position.set(x, y + Math.sin(flap) * (hold ? 0.05 : 0.02), 0.2);
    me.root.rotation.set(0, 1.1, clamp(vy * 0.07, -0.4, 0.4) + spin * spin * Math.PI * 2);
    shine.position.set(x, y, -0.3);
    me.root.visible = dizzy <= 0 || Math.sin(t * 38) > -0.3;
    if (hold && begun && Math.random() < dt * 14) d.fx.burst('dot', AT.set(x - 0.3, y - 0.4, 0.1), { n: 1, color: '#ffe8c0', speed: 0.7, size: 0.2, life: 0.5, up: -0.6 });
    look();
    return x > LONG;
  });
  const got = gotStar.filter(Boolean).length;
  sfx('levelComplete');
  haptic('success');
  me.root.visible = true;
  for (let i = 0; i < got; i++) sfx('streakStar', { delay: 0.25 + i * 0.28, pitch: 1 + i * 0.12 });
  d.fx.burst('confetti', AT.set(x + 1, 7, 1), { n: 50, speed: 6, size: 0.3, life: 2.2, gravity: 4 });
  arc({ result: { stars: got, of: 3, text: 'Acht lampen. Geen één ingekeken.' }, road: null, score: null, stars: [] });
  const off = p.tick((dt, t) => {
    w.update(dt, t, x + 3, 0, gotBit);
    me.root.position.y = damp(me.root.position.y, 4.2 + Math.sin(t * 3) * 0.2, 3, dt);
    me.root.rotation.set(0, damp(me.root.rotation.y, 0.2, 4, dt), 0);
  });
  await p.wait(2.6);
  off();
  d.scene.remove(w.group, sky, shine, ...obs.map((o) => o.g), ...streaks.map((s) => s.m));
  ((sky.material as THREE.MeshBasicMaterial).map as THREE.Texture).dispose();
  w.group.traverse((q) => (q as THREE.Mesh).isMesh && (q as THREE.Mesh).geometry.dispose());
  d.skyMesh = was.sky;
  if (was.sky) d.scene.add(was.sky);
  d.scene.fog = was.fog;
  d.place.group.visible = true;
  me.root.scale.setScalar(size);
  d.out();
  arc({ ...useArcade.getInitialState() });
}
