/** Papa's stories: 13 with more and more monsters, 39 with the Great Teapot. */
import * as THREE from 'three';
import { haptic, sfx } from '../../core/feedback';
import { clamp, damp, mulberry32 } from '../../core/util';
import { MOODS, tween } from '../diorama';
import type { Play } from '../director';
import { halo, TAU } from '../kit';
import { until } from '../plans/walk';
import { arc, cheer, useArcade } from '../run/arcade';
import { thing } from '../sets';
import { bolts, column, FRONT, haring, monster, passing, Pilot, starShape, teapot } from './air';

type Kind = 'puff' | 'dive' | 'split' | 'huge' | 'cup';
interface Foe {
  m: THREE.Object3D;
  kind: Kind;
  hp: number;
  max: number;
  size: number;
  x: number;
  y: number;
  /** seconds since it came in; below zero it still waits */
  t: number;
  path: (t: number, f: Foe) => [number, number];
  hit: number;
  out: boolean;
  carry?: boolean;
  seed: number;
}
const V = new THREE.Vector3();
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

/** everything that flies, shoots and falls in one of papa's stories */
class Tale {
  ship: ReturnType<typeof haring>;
  pilot: Pilot;
  shots: ReturnType<typeof bolts>;
  foes: Foe[] = [];
  power = 1;
  score = 0;
  combo = 0;
  calm = 0;
  begun = false;
  hits = 0;
  stars = [false, false, false];
  /** how far the story is */
  k = 0;
  marks: number[] = [];
  /** what a test should do instead of hunting */
  dodge: (() => [number, number] | null) | null = null;
  private drops: { m: THREE.Object3D; x: number; y: number; big: number }[] = [];
  private yawns: { m: THREE.Object3D; x: number; y: number; vx: number; vy: number }[] = [];
  private cool = 0;
  private geo = starShape(0.3);
  private gold = new THREE.MeshStandardMaterial({ color: '#ffcf45', emissive: '#ff9d1e', emissiveIntensity: 0.6, roughness: 0.25 });
  private clouds: () => void;
  private rnd = mulberry32(8);
  constructor(
    private p: Play,
    ready: { title: string; text: string },
    o: { tint: [string, string][]; y: [number, number] },
  ) {
    const { d } = p;
    d.look(FRONT, true);
    this.ship = haring('papa', p);
    this.pilot = new Pilot(p, this.ship.g, { x: 2.85, y: o.y });
    this.shots = bolts(p);
    this.clouds = passing(p, { strings: true, tint: o.tint });
    arc({ ready: { ...ready, how: 'drag' }, score: 0, stars: this.stars });
    this.road();
    p.tick((dt, t) => this.step(dt, t));
    this.pilot.auto(() => {
      if (!this.begun) this.begin();
      const safe = this.dodge?.();
      if (safe) return safe;
      const y = this.yawns.find((q) => Math.abs(q.x - this.pilot.pos.x) < 0.9 && q.y > this.pilot.pos.y && q.y < this.pilot.pos.y + 3);
      if (y) return [this.pilot.pos.x + (y.x > this.pilot.pos.x ? -1.4 : 1.4), -3.9];
      const big = this.drops.sort((a, b) => b.big - a.big || a.y - b.y)[0];
      if (big && big.y < 1) return [big.x, Math.max(-4.2, big.y)];
      const e = this.foes.filter((q) => !q.out && q.t > 0 && q.y > this.pilot.pos.y + 1.2).sort((a, b) => a.y - b.y)[0];
      return [e?.x ?? 0, -4];
    });
  }
  begin() {
    if (this.begun) return;
    this.begun = true;
    arc({ ready: null });
    sfx('djGo');
  }
  road() {
    arc({ road: { k: this.k, marks: this.marks.map((k) => ({ k, on: this.k >= k - 0.001 })) } });
  }
  say(x: number, y: number, t: string, big = false) {
    const q = this.p.d.spot(V.set(x, y, 0));
    cheer(t, clamp(q.x / this.p.d.size.w, 0.25, 0.75), clamp(q.y / this.p.d.size.h, 0.16, 0.8), big);
  }
  add(kind: Kind, wait: number, path: Foe['path'], o: { hp?: number; size?: number; carry?: boolean } = {}) {
    const m = kind === 'cup' ? cup() : monster(this.foes.length);
    const size = o.size ?? 1;
    const hp = o.hp ?? 1;
    m.visible = false;
    this.p.d.scene.add(m);
    this.foes.push({ m, kind, hp, max: hp, size, x: 0, y: 9, t: -wait, path, hit: 0, out: false, carry: o.carry, seed: this.rnd() * 9 });
  }
  bigStar(x: number, i: number) {
    const m = new THREE.Mesh(this.geo, this.gold);
    m.scale.setScalar(2.5);
    m.add(halo('#ffe48a', 2, [0, 0, -0.3], 0.7));
    this.p.d.scene.add(m);
    this.drops.push({ m, x, y: 7, big: i + 1 });
  }
  yawn(x: number, y: number, vx = 0, vy = -2.6) {
    const m = zzz();
    this.p.d.scene.add(m);
    this.yawns.push({ m, x, y, vx, vy });
  }
  get left() {
    return this.foes.filter((f) => !f.out).length;
  }
  hurt(): boolean {
    if (!this.pilot.hit()) return false;
    this.hits++;
    this.combo = 0;
    this.power = Math.max(1, this.power - 1);
    this.say(this.pilot.pos.x, this.pilot.pos.y + 1.6, 'Oei!');
    this.p.oops();
    return true;
  }
  private step(dt: number, t: number) {
    const { d } = this.p;
    const { pilot, shots } = this;
    this.ship.prop.rotation.y += dt * 30;
    // the first touch starts the story
    if (!this.begun && pilot.want.distanceTo(new THREE.Vector2(0, -3.2)) > 0.15) this.begin();
    this.calm = Math.max(0, this.calm - dt);
    if (!this.calm) this.combo = 0;
    this.cool -= dt;
    if (this.begun && this.cool <= 0 && pilot.dizzy <= 0 && !pilot.out) {
      this.cool = this.p.help ? 0.15 : 0.19;
      shots.fire(pilot.pos.x, pilot.pos.y + 1.3, this.power);
      sfx('warsPew', { gain: 0.1, pitch: 1.2 + this.power * 0.08 });
    }
    shots.step(dt);
    for (const f of [...this.foes]) {
      if (f.out) continue;
      f.t += this.begun ? dt : 0;
      if (f.t < 0) continue;
      f.m.visible = true;
      [f.x, f.y] = f.path(f.t, f);
      if (f.y < -7.5) f.t = 0;
      f.hit = Math.max(0, f.hit - dt * 6);
      f.m.position.set(f.x, f.y, 0);
      f.m.rotation.z = Math.sin(t * 2.4 + f.seed) * 0.14;
      f.m.rotation.y = clamp((pilot.pos.x - f.x) * 0.14, -0.5, 0.5);
      const s = f.size * (1 + f.hit * 0.22 + Math.sin(t * 5 + f.seed) * 0.03);
      f.m.scale.set(s, s * (1 - f.hit * 0.12), s);
      if (Math.hypot(f.x - pilot.pos.x, f.y - pilot.pos.y) < 0.5 + f.size * 0.48) this.hurt();
      for (const b of shots.list) {
        if (!b.on || Math.hypot(b.x - f.x, b.y - f.y) > 0.3 + f.size * 0.5 || f.y > 5.6) continue;
        b.on = false;
        f.hp--;
        f.hit = 1;
        if (f.hp > 0) {
          sfx('warsHit', { gain: 0.16, pitch: 1.2 });
          d.fx.burst('dot', V.set(b.x, b.y, 0.6), { n: 2, color: '#fff3c0', speed: 2.4, size: 0.22, life: 0.3 });
        } else this.down(f);
        break;
      }
    }
    for (const s of [...this.drops]) {
      s.y -= dt * (s.big ? 2.1 : 2.6);
      const dx = pilot.pos.x - s.x;
      const dy = pilot.pos.y - s.y;
      const far = Math.hypot(dx, dy);
      // near enough, and it comes to him by itself
      if (far < 2 && !s.big) {
        s.x += (dx / far) * dt * 7;
        s.y += (dy / far) * dt * 7;
      }
      s.m.position.set(s.x, s.y, 0.3);
      s.m.rotation.y = Math.sin(t * 3) * 0.8;
      if (far < (s.big ? 1.15 : 0.8)) {
        if (s.big) {
          this.stars[s.big - 1] = true;
          arc({ stars: [...this.stars] });
          sfx('djBigStar');
          this.say(s.x, s.y + 1, 'Grote ster!', true);
          d.fx.burst('star', s.m.position, { n: 24, colors: ['#ffd23c', '#fff6c2', '#ffffff'], speed: 4.4, size: 0.4, life: 0.9 });
        } else {
          const up = this.power < 4;
          this.power = Math.min(4, this.power + 1);
          sfx('itemPop', { pitch: 1 + this.power * 0.08 });
          sfx('djTwinkle', { gain: 0.5 });
          this.say(s.x, s.y + 1.2, up ? 'Meer licht!' : 'Volle bak!');
          d.fx.burst('star', s.m.position, { n: 12, color: '#ffe08a', speed: 3, size: 0.3, life: 0.6 });
        }
        haptic('success');
      }
      if (s.y < -7 || far < (s.big ? 1.15 : 0.8)) {
        d.scene.remove(s.m);
        this.drops.splice(this.drops.indexOf(s), 1);
      }
    }
    for (const q of [...this.yawns]) {
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.m.position.set(q.x + Math.sin(t * 3 + q.y) * 0.1, q.y, 0.2);
      q.m.rotation.z = Math.sin(t * 4 + q.x) * 0.3;
      const got = Math.hypot(q.x - pilot.pos.x, q.y - pilot.pos.y) < 0.74 && this.hurt();
      if (got || q.y < -7) {
        d.scene.remove(q.m);
        this.yawns.splice(this.yawns.indexOf(q), 1);
      }
    }
  }
  private down(f: Foe) {
    const { d } = this.p;
    f.out = true;
    d.scene.remove(f.m);
    this.combo = this.calm > 0 ? this.combo + 1 : 1;
    this.calm = 1.3;
    this.score += Math.min(5, 1 + Math.floor(this.combo / 5));
    arc({ score: this.score });
    sfx('djPuff', { gain: 0.5, pitch: 0.9 + this.rnd() * 0.2 });
    sfx('coinTick', { gain: 0.4, pitch: 2 ** (PENTA[Math.min(10, this.combo - 1)] / 12) });
    haptic('light');
    V.set(f.x, f.y, 0.3);
    d.fx.burst('puff', V, { n: 8 + f.size * 4, color: '#f3f4ff', speed: 2 + f.size, size: 0.5 * f.size, life: 0.6 });
    d.fx.burst('star', V, { n: 7, colors: ['#ffe08a', '#ffffff', '#ffb4d8'], speed: 3.4, size: 0.28, life: 0.7 });
    if (this.combo % 5 === 0) this.say(f.x, f.y + 0.8, `${this.combo} op een rij!`);
    if (f.carry) {
      const m = new THREE.Mesh(this.geo, this.gold);
      m.scale.setScalar(1.3);
      m.add(halo('#ffe48a', 1.6, [0, 0, -0.2], 0.7));
      d.scene.add(m);
      this.drops.push({ m, x: f.x, y: f.y, big: 0 });
    }
    if (f.kind === 'split' || f.kind === 'huge') {
      const n = f.kind === 'huge' ? 9 : 3;
      const [x0, y0] = [f.x, f.y];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        this.add('puff', 0, (t) => {
          const out = 1 - Math.exp(-t * 2.4);
          return [clamp(x0 + Math.cos(a + t * 0.8) * out * 1.8, -3, 3), y0 + Math.sin(a + t * 0.8) * out * 1.3 - Math.max(0, t - 0.8) * 1.2];
        }, { size: 0.72 });
      }
      if (f.kind === 'huge') d.bump(0.5);
    }
  }
  clear() {
    const { d } = this.p;
    this.clouds();
    this.shots.clear();
    for (const q of [...this.foes, ...this.drops, ...this.yawns]) d.scene.remove(q.m);
    d.scene.remove(this.ship.g);
    arc({ ...useArcade.getInitialState() });
  }
  async finish(text: string) {
    const { p, pilot, ship } = this;
    pilot.out = true;
    const got = this.stars.filter(Boolean).length;
    sfx('levelComplete');
    haptic('success');
    for (let i = 0; i < got; i++) sfx('streakStar', { delay: 0.25 + i * 0.28, pitch: 1 + i * 0.12 });
    p.d.fx.burst('confetti', new THREE.Vector3(0, 3, 1), { n: 60, speed: 6, size: 0.3, life: 2.2, gravity: 4 });
    arc({ result: { stars: got, of: 3, text: got === 3 ? 'Alle drie de sterren!' : text }, road: null, score: null, stars: [] });
    const from = pilot.pos.clone();
    // one proud looping, and out of the picture
    await tween(p.d, 2.6, (k) => {
      const a = Math.min(1, k * 1.5) * TAU;
      const up = Math.max(0, k - 0.66) * 30;
      ship.g.position.set(from.x * (1 - k) + Math.sin(a) * 1.5, from.y + (1 - Math.cos(a)) * 1.5 + up, 0);
      ship.g.rotation.z = -a;
    });
  }
}
/** a yawn: if it hits you, you get a little sleepy */
function zzz() {
  const g = new THREE.Group();
  g.add(
    thing((b) => {
      b.sphere(0.3, { color: '#6a5ac0', top: '#b6a8ff', finish: 'gloss', seg: 16 });
      b.box(0.24, 0.06, 0.06, { y: 0.1, z: 0.28, color: '#ffffff' });
      b.box(0.24, 0.06, 0.06, { y: -0.1, z: 0.28, color: '#ffffff' });
      b.box(0.27, 0.06, 0.06, { z: 0.29, rz: 0.75, color: '#ffffff' });
    }),
    halo('#8a78ff', 1.3, [0, 0, -0.1], 0.6),
  );
  return g;
}
/** a tea cup that thinks it is an aeroplane */
const cup = () =>
  thing((b) => {
    b.lathe([[0.001, -0.3], [0.24, -0.3], [0.46, 0], [0.54, 0.36], [0.47, 0.36], [0.4, 0.05], [0.001, 0]], { color: '#ff9ab8', top: '#fff2f6', finish: 'gloss' });
    b.cyl(0.46, 0.46, 0.02, { y: 0.28, color: '#b8683c' });
    b.cyl(0.7, 0.6, 0.06, { y: -0.34, color: '#ffffff', finish: 'gloss', seg: 24 });
    b.torus(0.17, 0.05, { x: 0.58, y: 0.08, color: '#ffffff', finish: 'gloss' });
    for (const s of [1, -1]) {
      b.sphere(0.1, { x: 0.15 * s, y: 0.1, z: 0.44, color: '#3a1a3a', finish: 'gloss', seg: 10 });
      b.box(0.22, 0.05, 0.05, { x: 0.16 * s, y: 0.27, z: 0.48, rz: 0.4 * s, color: '#7a2a4a' });
    }
  });

/* ---------------- ways to fly ---------------- */

/** in from above, and then to and fro while it slowly comes down */
const sway = (x: number, y: number, fall = 0.34): Foe['path'] => (t, f) => [x + Math.sin(t * 1.1 + f.seed * 0.2) * 0.5, y + 6.5 * Math.exp(-t * 1.9) - Math.max(0, t - 1.2) * fall];
/** one behind the other in a long bend */
const snake = (side: 1 | -1, fall = 1.25): Foe['path'] => (t) => [side * Math.sin(t * 1.35) * 2.7, 7.2 - t * fall];
/** in a circle that comes closer */
const ring = (a: number, fall = 0.55): Foe['path'] => (t) => [Math.cos(a + t * 1.3) * 1.85, 4 + 4 * Math.exp(-t * 1.4) + Math.sin(a + t * 1.3) * 1.35 - Math.max(0, t - 1) * fall];
/** waits at the top, and then straight at you */
const dive = (x: number, tale: () => number): Foe['path'] => {
  let to = 0;
  return (t, f) => {
    if (t < 1.1) return [(to = x + Math.sin(t * 22) * 0.07), 5.1 + 3 * Math.exp(-t * 4)];
    if (t < 1.14) f.seed = tale();
    const k = t - 1.1;
    return [to + (clamp(f.seed, -2.8, 2.8) - to) * Math.min(1, k * 0.9), 5.1 - k * k * 5.5 - k * 2];
  };
};

/* ---------------- 13 ---------------- */

export async function tale(p: Play) {
  const { d } = p;
  d.out();
  d.go('lucht');
  d.light({ ...MOODS.day, hemi: 1.7, env: 0.4 });
  const s = new Tale(p, { title: 'Papa vertelt', text: 'Vlieg met je vinger. Schijnen gaat vanzelf. Papa bepaalt hoeveel er komen.' }, { tint: [['#c9d8f6', '#ffffff'], ['#ffd8e4', '#ffffff'], ['#cfeef0', '#ffffff']], y: [-4.8, 1] });
  s.marks = [0.2, 0.45, 0.7, 1];
  s.road();
  await until(p, () => s.begun);
  const wave = async (title: string, k: number, fill: () => void, lines = 1) => {
    cheer(title, 0.5, 0.3, true);
    sfx('warsWave', { gain: 0.5 });
    for (let i = 0; i < lines; i++) p.next();
    await p.wait(0.6);
    fill();
    const all = s.left;
    const from = s.k;
    await until(p, () => {
      s.k = from + (k - from) * clamp(1 - s.left / all, 0, 1);
      s.road();
      return !s.left;
    });
    s.k = k;
    s.road();
    await p.wait(0.5);
  };
  const me = () => s.pilot.pos.x;
  await wave('Tien!', 0.1, () => {
    for (let i = 0; i < 10; i++) s.add('puff', (i % 5) * 0.12 + Math.floor(i / 5) * 0.9, sway(-2.4 + (i % 5) * 1.2, 2.2 + Math.floor(i / 5) * 1.6), { hp: 3, carry: i === 2 });
  });
  await wave('Nee: TWINTIG!', 0.34, () => {
    for (let i = 0; i < 10; i++) {
      s.add('puff', i * 0.34, snake(1), { carry: i === 9, hp: 2 });
      s.add('puff', 2.4 + i * 0.34, snake(-1), { hp: 2 });
    }
    s.bigStar(-2.3, 0);
  }, 2);
  await wave('In een kring!', 0.5, () => {
    for (let i = 0; i < 8; i++) s.add('puff', 0, ring((i / 8) * TAU), { hp: 4, carry: i === 3 });
    s.add('split', 1.2, sway(0, 4.6, 0.3), { hp: 18, size: 1.7 });
  });
  let sleepy = 2;
  const off = p.tick((dt) => {
    sleepy -= dt;
    if (sleepy > 0) return;
    const f = s.foes.filter((q) => !q.out && q.t > 0.8 && q.y > 0);
    if (!f.length) return;
    sleepy = p.help ? 2.4 : 1.25;
    const q = f[Math.floor(Math.random() * f.length)];
    s.yawn(q.x, q.y - 0.5);
  });
  await wave('Ze gaapten ook nog!', 0.64, () => {
    for (let i = 0; i < 12; i++) s.add('puff', (i % 4) * 0.15 + Math.floor(i / 4) * 1.6, sway(-2.3 + (i % 4) * 1.55, 2 + Math.floor(i / 4) * 1.2, 0.42), { hp: 4, carry: i === 5 });
    s.bigStar(2.3, 1);
  });
  await wave('En ze hadden HAAST!', 0.82, () => {
    for (let i = 0; i < 14; i++) s.add('dive', i * 0.55, dive(-2.6 + ((i * 2) % 7) * 0.87, me), { carry: i === 6, hp: 3 });
    for (let i = 0; i < 8; i++) s.add('puff', 3 + i * 0.3, snake(i % 2 ? 1 : -1, 1.9), { hp: 2 });
  }, 2);
  await wave('En toen de GROOTSTE!', 1, () => {
    s.add('huge', 0.3, (t) => [Math.sin(t * 0.7) * 1.3, 3.2 + 6 * Math.exp(-t * 1.3) - Math.max(0, t - 14) * 0.2], { hp: p.help ? 50 : 110, size: 3.2 });
    s.bigStar(0, 2);
  });
  off();
  await s.finish('Zo ging het. Ongeveer.');
  s.clear();
}

/* ---------------- 39 ---------------- */

export async function teapotTale(p: Play) {
  const { d } = p;
  d.out();
  d.go('avondlucht');
  const s = new Tale(p, { title: 'De Grote Theepot', text: 'Ontwijk de stoom. Springt zijn deksel open? Dan schijnen!' }, { tint: [['#c88ac0', '#ffd8d0'], ['#a884d8', '#ffc8d8'], ['#e09aa8', '#ffe8d0']], y: [-4.9, 0.2] });
  s.power = 2;
  const pot = teapot();
  d.scene.add(pot.g);
  pot.g.position.set(0, 10, -0.6);
  await until(p, () => s.begun);
  // first the cups: he never comes alone
  cheer('Kopjes!', 0.5, 0.3, true);
  for (let i = 0; i < 10; i++) s.add('cup', i * 0.36, snake(i < 5 ? 1 : -1, 1.5), { carry: i === 4, hp: 2 });
  s.marks = [0.1, 0.4, 0.7, 1];
  s.road();
  await until(p, () => !s.left);
  s.k = 0.1;
  s.road();
  sfx('warsBoss', { gain: 0.6 });
  p.next();
  cheer('DAAR IS HIJ!', 0.5, 0.3, true);
  await tween(d, 1.6, (k) => (pot.g.position.y = 10 - 7 * (1 - (1 - k) ** 3)));
  d.bump(0.4);
  const haze = column();
  const LANES = [-2.3, 0, 2.3];
  const jets = LANES.map((x) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 11), new THREE.MeshBasicMaterial({ map: haze, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }));
    m.position.set(x, -3.2, 0.1);
    d.scene.add(m);
    return { m, x, on: false };
  });
  const ROUND = p.help ? 34 : 62;
  let open = 0;
  let steam = false;
  let hitAt = 0;
  let hp = ROUND;
  let target = false;
  let angry = 0;
  let shake = 0;
  const off = p.tick((dt, t) => {
    open = damp(open, target ? 1 : 0, 8, dt);
    shake = Math.max(0, shake - dt * 3);
    hitAt = Math.max(0, hitAt - dt * 8);
    pot.lid.position.set(open * 0.95, 1.66 + open * 0.85, 0.3);
    pot.lid.rotation.z = -open * 0.75 + (steam ? Math.sin(t * 50) * 0.06 : 0);
    (pot.core.material as THREE.SpriteMaterial).opacity = open * (0.85 + Math.sin(t * 18) * 0.15);
    pot.core.scale.setScalar(3 + hitAt);
    pot.g.position.x = damp(pot.g.position.x, Math.sin(t * (0.7 + angry * 0.25)) * (target ? 1.5 : 0.7), 4, dt);
    pot.g.position.y = 3 + Math.sin(t * 1.3) * 0.16 + hitAt * 0.1;
    pot.g.rotation.z = Math.sin(t * 1.1) * 0.06 + Math.sin(t * 40) * (steam ? 0.03 : 0) + Math.sin(t * 30) * shake * 0.2;
    pot.g.scale.setScalar(1 + hitAt * 0.03);
    for (const j of jets) {
      const mat = j.m.material as THREE.MeshBasicMaterial;
      mat.color.set(steam ? '#ffffff' : '#ff8a7a');
      mat.opacity = damp(mat.opacity, !j.on ? 0 : steam ? 0.55 : 0.2 + Math.sin(t * 18) * 0.1, 14, dt);
      if (j.on && steam) {
        for (let i = 0; i < 2; i++) d.fx.burst('puff', new THREE.Vector3(j.x + (Math.random() - 0.5) * 1.1, 1.6 - Math.random() * 8, 0.3), { n: 1, color: '#ffffff', speed: 0.8, size: 1, life: 0.5, up: -3 });
        if (Math.abs(s.pilot.pos.x - j.x) < 0.95) s.hurt();
      }
    }
    for (const b of s.shots.list) {
      const dx = b.x - pot.g.position.x;
      if (!b.on || b.y < pot.g.position.y - 1.6 || Math.abs(dx) > 2.1) continue;
      if (target && Math.abs(dx) < 1.5) {
        if (b.y < pot.g.position.y + 0.9) continue;
        b.on = false;
        hp--;
        hitAt = 1;
        s.score++;
        arc({ score: s.score });
        sfx('warsHit', { gain: 0.35, pitch: 1 + (1 - hp / ROUND) * 0.6 });
        d.fx.burst('star', new THREE.Vector3(b.x, pot.g.position.y + 1.7, 0.9), { n: 4, colors: ['#ffe08a', '#ffffff'], speed: 3.6, size: 0.3, life: 0.5 });
      } else if (!target) {
        b.on = false;
        d.fx.burst('dot', new THREE.Vector3(b.x, b.y, 1.4), { n: 2, color: '#ffffff', speed: 2, size: 0.18, life: 0.3 });
      }
    }
  });
  /** red first, and then it comes; one lane is always free */
  const blow = async (warn: number, two: boolean) => {
    const free = Math.floor(Math.random() * 3);
    const second = two ? -1 : (free + 1) % 3;
    jets.forEach((j, i) => (j.on = i !== free && i !== second));
    sfx('warsWarn', { gain: 0.4 });
    s.dodge = () => [LANES[free], -3.9];
    await p.wait(warn);
    steam = true;
    sfx('drSteam', { gain: 0.8 });
    d.bump(0.16);
    await p.wait(0.9);
    steam = false;
    jets.forEach((j) => (j.on = false));
    await p.wait(0.25);
  };
  const ACTS = [
    { say: 'Hij fluit!', blows: 3, warn: 1.15, two: false, cups: 0, drips: 0 },
    { say: 'Hij KOOKT!', blows: 3, warn: 1, two: true, cups: 6, drips: 0 },
    { say: 'Hij kookt OVER!', blows: 4, warn: 0.85, two: true, cups: 8, drips: 3 },
  ];
  for (const [n, a] of ACTS.entries()) {
    angry = n;
    cheer(a.say, 0.5, 0.52, true);
    s.bigStar([-2.2, 2.2, 0][n], n);
    await p.wait(0.7);
    hp = ROUND;
    for (let turn = 0; hp > 0; turn++) {
      for (let i = 0; i < (turn ? 1 : a.blows); i++) {
        await blow(a.warn * (p.help ? 1.4 : 1), a.two);
        for (let k = 0; k < a.drips; k++) s.yawn(pot.g.position.x + (k - 1) * 0.9, pot.g.position.y - 1.8, (k - 1) * 1.1, -2.7);
      }
      s.dodge = null;
      if (!turn) for (let i = 0; i < a.cups; i++) s.add('cup', i * 0.3, ring((i / a.cups) * TAU, 1.1), { carry: i === 1 });
      if (a.cups && !turn) await until(p, () => !s.left);
      target = true;
      sfx('boxOpen');
      cheer('Het deksel! NU!', 0.5, 0.52, true);
      p.next();
      s.dodge = () => [clamp(pot.g.position.x, -2.8, 2.8), -3.4];
      let left = 5.2;
      await until(p, (dt) => {
        s.k = 0.1 + (n + 1 - Math.max(0, hp) / ROUND) * 0.3;
        s.road();
        return (left -= dt) < 0 || hp <= 0;
      });
      target = false;
      s.dodge = null;
      if (hp > 0) cupboard();
    }
    shake = 1;
    d.bump(0.5);
    haptic('slam');
    sfx('warsBossDown', { gain: 0.4, pitch: 1.2 });
    d.fx.burst('puff', pot.g.position.clone().setZ(1), { n: 22, color: '#ffffff', speed: 4, size: 0.9, life: 0.9 });
    if (n < 2) cheer(['Au, heet!', 'Nog één keer!'][n], 0.5, 0.4, true);
    await p.wait(1);
  }
  jets.forEach((j) => d.scene.remove(j.m));
  off();
  d.fx.burst('puff', new THREE.Vector3(0, 5, 0.8), { n: 26, color: '#ffffff', speed: 2.6, size: 0.9, life: 1.2 });
  await tween(d, 1, (k) => {
    pot.lid.position.y = 1.66 + Math.sin(k * Math.PI * 0.6) * 3.4;
    pot.lid.rotation.z = -k * 7;
    pot.g.scale.setScalar(1 - k * 0.45);
  });
  await s.finish('Thee, met een klap');
  d.scene.remove(pot.g);
  s.clear();
}
const cupboard = () => sfx('cupboardClose', { gain: 0.6 });
