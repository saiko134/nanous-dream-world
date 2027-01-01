/** Climbing: he bounces by himself, you choose where he comes down. */
import * as THREE from 'three';
import { haptic, sfx } from '../../core/feedback';
import { clamp, damp, mulberry32 } from '../../core/util';
import type { Actor, Who } from '../actors';
import type { Plan, Play } from '../director';
import { tween, turn } from '../diorama';
import { flowers, halo, rock, rockTop, star3, type B } from '../kit';
import { bot } from '../bot';
import { arc, cheer, useArcade } from '../run/arcade';
import { thing } from '../sets';
import { until } from './walk';

interface Step {
  x: number;
  y: number;
  /** half as wide */
  r: number;
  kind: string;
  /** slides to and fro */
  slide?: number;
  /** throws him this high */
  spring?: number;
  /** holds him only once */
  loose?: boolean;
}
interface ClimbOpts {
  title: string;
  text: string;
  who?: Who;
  steps: Step[];
  draw: Record<string, (b: B) => void>;
  /** how high a bounce goes, at a height between 0 and 1 */
  hop?(k: number): number;
  /** height to reach */
  top: number;
  /** small lights, and three large stars beside the road */
  bits: [number, number][];
  stars: [number, number][];
  /** birds that sail past at these heights */
  birds?: number[];
  marks?: number[];
  /** the sea that comes up after him, in height per second */
  flood?: number;
  words?: { spring?: string; result?: string };
  on?(c: Climber, s: Step, i: number, fall: number): void;
  tick?(c: Climber, dt: number, t: number): void;
}
const G = 17;
const V = new THREE.Vector3();
class Climber {
  a: Actor;
  x = 0;
  y = 0;
  vy = 0;
  best = 0;
  last = 0;
  stop = false;
  begun = false;
  score = 0;
  got = [false, false, false];
  /** the water below */
  sea = -6;
  private want = 0;
  private from = 0;
  private cam = 2.4;
  private squash = 0;
  private spin = 0;
  private whee = 0;
  private chain = 0;
  private chainT = 0;
  private fine = 0;
  private gone: number[] = [];
  private bits: THREE.InstancedMesh;
  private taken: Uint8Array;
  private stars: THREE.Group[] = [];
  private birds: { m: THREE.Group; y: number; dir: number; x: number; out: boolean }[] = [];
  private water: THREE.Group | null = null;
  private m4 = new THREE.Matrix4();
  meshes: THREE.Object3D[];
  constructor(
    public p: Play,
    public o: ClimbOpts,
  ) {
    const { d } = p;
    const who = o.who ?? 'klein';
    this.a = d.cast(who, [0, 0, 0], 0);
    this.a.pose('stand', 0);
    this.a.root.scale.multiplyScalar(1.12);
    this.x = this.want = o.steps[0].x;
    this.y = this.from = o.steps[0].y;
    const aim = (x: number, y: number) => {
      const g = d.wall(x, y, 0);
      if (g) this.want = clamp(g.x, -3, 3);
    };
    p.on({
      down: (x, y) => {
        if (!this.begun) {
          this.begun = true;
          arc({ ready: null });
          sfx('djGo');
        }
        aim(x, y);
      },
      move: aim,
    });
    this.meshes = o.steps.map((s) => {
      const m = thing(o.draw[s.kind], [s.x, s.y, 0]);
      d.scene.add(m);
      return m;
    });
    this.gone = o.steps.map(() => 0);
    const geo = (r: number) => new THREE.ExtrudeGeometry(star3(r), { depth: r * 0.3, bevelEnabled: true, bevelSize: r * 0.16, bevelThickness: r * 0.16, bevelSegments: 2 });
    const gold = new THREE.MeshStandardMaterial({ color: '#ffe06a', emissive: '#ffb52e', emissiveIntensity: 0.8, roughness: 0.3 });
    this.bits = new THREE.InstancedMesh(geo(0.17), gold, Math.max(1, o.bits.length));
    this.bits.frustumCulled = false;
    this.taken = new Uint8Array(o.bits.length);
    d.scene.add(this.bits);
    for (const [x, y] of o.stars) {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(geo(0.46), new THREE.MeshStandardMaterial({ color: '#ffc93c', emissive: '#ff9d1e', emissiveIntensity: 0.7, roughness: 0.25 })), halo('#ffe48a', 3.2, [0, 0, -0.3], 0.75));
      g.position.set(x, y, 0);
      d.scene.add(g);
      this.stars.push(g);
    }
    for (const [i, y] of (o.birds ?? []).entries()) {
      const m = gull();
      d.scene.add(m);
      this.birds.push({ m, y, dir: i % 2 ? 1 : -1, x: i % 2 ? -6 : 6, out: false });
    }
    if (o.flood) {
      this.water = flood();
      d.scene.add(this.water);
    }
    arc({ ready: { title: o.title, text: o.text, how: 'drag' }, score: 0, stars: [...this.got] });
    this.road();
    this.jump();
  }
  road() {
    const k = clamp(this.best / this.o.top, 0, 1);
    arc({ road: { k, marks: (this.o.marks ?? [1]).map((m) => ({ k: m, on: k >= m - 0.001 })) } });
  }
  say(t: string, big = false, dy = 1.7) {
    const q = this.p.d.spot(V.set(this.x, this.y + dy, 0));
    cheer(t, q.x / this.p.d.size.w, clamp(q.y / this.p.d.size.h, 0.18, 0.8), big);
  }
  private jump(h = this.o.hop?.(this.y / this.o.top) ?? 2.9) {
    this.vy = Math.sqrt(2 * G * h);
  }
  step(dt: number, t: number) {
    const { o, p, a } = this;
    const { d } = p;
    this.chainT = Math.max(0, this.chainT - dt);
    if (!this.stop) {
      const vx = clamp((this.want - this.x) * 9, -7, 7);
      this.x += vx * dt;
      const y0 = this.y;
      this.vy -= G * dt;
      this.y += this.vy * dt;
      this.from = Math.max(this.from, this.y);
      for (let i = 0; i < o.steps.length; i++) {
        const s = o.steps[i];
        const m = this.meshes[i];
        if (Math.abs(s.y - this.y) > 14) {
          m.visible = false;
          continue;
        }
        m.visible = this.gone[i] < 1;
        if (s.slide) {
          s.x = m.userData.x ??= s.x;
          s.x += Math.sin(t * 1.1 + i) * s.slide;
          m.position.x = s.x;
        }
        if (this.gone[i] > 0 && this.gone[i] < 1) {
          this.gone[i] = Math.min(1, this.gone[i] + dt * 1.5);
          m.position.y = s.y - this.gone[i] ** 2 * 5;
          m.rotation.z = this.gone[i] * 0.7;
          continue;
        }
        if (this.gone[i] >= 1) continue;
        if (this.vy < 0 && y0 >= s.y - 0.02 && this.y <= s.y && Math.abs(this.x - s.x) < s.r + 0.2) {
          this.land(s, i);
          break;
        }
      }
      this.touch(dt, t);
      if (this.y < this.cam - 7.4) this.back();
      if (this.water && this.begun) {
        // it never lets you get far ahead, and it waits a little for who falls
        const gap = this.best - this.sea;
        this.sea += dt * o.flood! * (p.help ? 0.55 : 1) * clamp(0.35 + gap * 0.13, 0.35, 2.4);
        this.sea = Math.max(this.sea, this.best - 3.3);
        if (this.y < this.sea - 0.1) {
          sfx('homeSplash');
          haptic('medium');
          d.fx.burst('bubble', V.set(this.x, this.sea + 0.3, 1.2), { n: 22, color: '#dfe9ff', speed: 4.4, size: 0.3, life: 0.8, gravity: 8 });
          this.say('Koud!');
          this.sea -= 2.6;
          this.jump(6);
          this.from = this.y;
          p.oops();
        }
      }
      a.root.rotation.y += turn(a.root.rotation.y, clamp(vx * 0.3, -1.1, 1.1)) * Math.min(1, dt * 9);
    }
    if (this.water) {
      const w = this.water;
      w.position.set(Math.sin(t * 0.8) * 0.4, this.sea + Math.sin(t * 1.6) * 0.12, 0);
      w.visible = this.sea > this.cam - 9;
    }
    this.squash = Math.max(0, this.squash - dt * 5);
    this.spin = Math.max(0, this.spin - dt * 1.3);
    this.whee = Math.max(0, this.whee - dt);
    if (this.whee > 0 && Math.random() < dt * 40) d.fx.burst('star', V.set(this.x, this.y, -0.2), { n: 1, colors: ['#ffe08a', '#ffffff', '#ffb4d8'], speed: 0.8, size: 0.3, life: 0.6 });
    a.root.position.set(this.x, this.y, 0);
    a.root.rotation.z = this.spin > 0 ? this.spin * this.spin * Math.PI * 2 * (this.want > this.x ? 1 : -1) : 0;
    if (a.cat) {
      a.cat.act.squash = 1 - this.squash * 0.22 + clamp(this.vy * 0.01, -0.06, 0.14);
      a.cat.act.ears = this.vy < 0 ? 0.35 : -0.2;
      a.cat.act.joy = this.whee > 0 ? 1 : 0;
    }
    this.cam = damp(this.cam, Math.max(2.6, Math.min(this.best + 3.2, this.y + 4.2), this.y - 1), this.whee > 0 ? 6 : 3, dt);
    d.look({ at: [0, this.cam, 0], w: 6.4, h: 8.6, pitch: 0.05 }, false, 7);
    o.tick?.(this, dt, t);
  }
  private land(s: Step, i: number) {
    const { o, p } = this;
    const { d } = p;
    this.y = s.y;
    const fall = this.from - s.y;
    this.from = s.y;
    this.squash = 1;
    const up = i - this.last;
    this.last = i;
    const higher = s.y > this.best + 0.01;
    if (higher) this.best = s.y;
    const m = this.meshes[i];
    if (s.spring) {
      this.jump(s.spring);
      this.whee = 1.1;
      this.spin = 1;
      sfx('djSpring');
      sfx('djWhee', { gain: 0.6 });
      haptic('medium');
      this.say(o.words?.spring ?? 'Boing!', true);
      d.fx.burst('star', V.set(this.x, s.y + 0.2, 0.4), { n: 14, colors: ['#ffe08a', '#ffffff'], speed: 4, size: 0.32, life: 0.7 });
      void tween(d, 0.5, (k) => m.scale.set(1 + Math.sin(k * 20) * (1 - k) * 0.12, 1 - Math.sin(k * 20) * (1 - k) * 0.35, 1));
    } else {
      this.jump();
      sfx('djHop', { gain: 0.35, pitch: 0.95 + (i % 7) * 0.03 });
      if (up > 0) haptic('soft');
      void tween(d, 0.22, (k) => this.gone[i] || (m.position.y = s.y - Math.sin(k * Math.PI) * 0.12));
      d.fx.burst('puff', V.set(this.x, s.y + 0.05, 0.3), { n: 4, color: '#fff3dc', speed: 1.1, size: 0.28, life: 0.35 });
    }
    if (this.begun && higher) {
      // two at once, or right in the middle: that is worth something
      if (up > 1 && !s.spring && i > 2) {
        this.score += 2;
        this.say(up > 2 ? 'DRIE tegelijk!' : 'Twee tegelijk!');
        sfx('djTwinkle', { gain: 0.5 });
      } else if (Math.abs(this.x - s.x) < 0.22 && !s.spring && i < o.steps.length - 1) {
        this.fine++;
        if (this.fine % 4 === 0) this.say(`${this.fine} × precies!`);
        this.score++;
        d.fx.burst('dot', V.set(this.x, s.y + 0.1, 0.5), { n: 6, color: '#fff2b0', speed: 2, size: 0.2, life: 0.4 });
      }
      arc({ score: this.score });
    }
    if (s.loose && this.begun) {
      this.gone[i] = 0.01;
      sfx('cupboardClose', { gain: 0.3, pitch: 1.5 });
    }
    this.road();
    if (this.begun) o.on?.(this, s, i, fall);
  }
  /** lights, stars and birds */
  private touch(dt: number, t: number) {
    const { o, p } = this;
    const { d } = p;
    o.bits.forEach(([x, y], i) => {
      const near = Math.abs(y - this.y) < 11 && !this.taken[i];
      this.m4.makeRotationY(Math.sin(t * 2.4 + i) * 0.9).setPosition(x, y + Math.sin(t * 2.6 + i) * 0.06, 0);
      if (!near) this.m4.scale(V.setScalar(0.0001));
      this.bits.setMatrixAt(i, this.m4);
      if (near && Math.hypot(x - this.x, y - this.y - 0.55) < 0.72) {
        this.taken[i] = 1;
        this.chain = this.chainT > 0 ? Math.min(12, this.chain + 1) : 0;
        this.chainT = 1.3;
        arc({ score: ++this.score });
        sfx('coinTick', { pitch: 0.85 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 24, 24][this.chain] / 12), gain: 0.5 });
        d.fx.burst('dot', V.set(x, y, 0.2), { n: 4, color: '#fff0a8', speed: 1.8, size: 0.24, life: 0.35 });
      }
    });
    this.bits.instanceMatrix.needsUpdate = true;
    this.stars.forEach((g, i) => {
      g.rotation.y = Math.sin(t * 1.6 + i) * 0.6;
      if (this.got[i] || Math.hypot(g.position.x - this.x, g.position.y - this.y - 0.55) > 1) return;
      this.got[i] = true;
      g.visible = false;
      arc({ stars: [...this.got] });
      sfx('djBigStar');
      haptic('success');
      this.say('Grote ster!', true);
      d.fx.burst('star', g.position, { n: 24, colors: ['#ffd23c', '#ffffff'], speed: 4.4, size: 0.36, life: 0.9 });
    });
    for (const b of this.birds) {
      if (b.out) {
        b.m.position.y -= dt * 9;
        b.m.rotation.z += dt * 7;
        continue;
      }
      b.m.visible = Math.abs(b.y - this.y) < 11;
      if (!b.m.visible) continue;
      b.x += b.dir * dt * 1.9;
      if (Math.abs(b.x) > 4.4) b.dir = -Math.sign(b.x);
      const y = b.y + Math.sin(t * 2 + b.y) * 0.3;
      b.m.position.set(b.x, y, 0.1);
      b.m.rotation.y = damp(b.m.rotation.y, b.dir > 0 ? Math.PI : 0, 7, dt);
      b.m.children.forEach((w, k) => k && (w.rotation.x = Math.sin(t * 9) * 0.6 * (k === 1 ? 1 : -1)));
      if (Math.abs(b.x - this.x) > 0.85 || this.y > y + 0.75 || this.y < y - 1) continue;
      if (this.vy < 0 && this.y > y - 0.15) {
        b.out = true;
        this.jump(4.6);
        this.from = this.y;
        this.score += 3;
        arc({ score: this.score });
        this.say('Kra!');
        sfx('djStomp');
        haptic('medium');
        d.fx.burst('feather', b.m.position, { n: 14, color: '#ffffff', speed: 3.4, size: 0.3, life: 1 });
      } else if (this.vy > 0) {
        this.vy = -1;
        b.dir = Math.sign(b.x - this.x) || 1;
        this.score = Math.max(0, this.score - 3);
        arc({ score: this.score });
        this.say('Au!');
        sfx('warsOuch', { gain: 0.5 });
        haptic('medium');
        d.bump(0.2);
        p.oops();
      }
    }
  }
  /** fell: back on the last place he stood */
  back() {
    let i = this.last;
    while (i > 0 && this.gone[i]) i--;
    const s = this.o.steps[i];
    this.last = i;
    this.x = this.want = s.x;
    this.y = this.from = s.y + 2.4;
    this.vy = 0;
    // what fell away is there again
    this.gone.forEach((_, k) => {
      if (!this.gone[k]) return;
      this.gone[k] = 0;
      this.meshes[k].position.y = this.o.steps[k].y;
      this.meshes[k].rotation.z = 0;
    });
    sfx('djSaved', { gain: 0.5 });
    this.say('Hopla!');
    this.p.oops();
  }
  clear() {
    for (const m of [...this.meshes, ...this.stars, this.bits, ...this.birds.map((b) => b.m), this.water]) m && this.p.d.scene.remove(m);
  }
}
const gull = () => {
  const g = new THREE.Group();
  g.add(
    thing((b) => {
      b.sphere(0.34, { sx: 1.5, sz: 0.85, color: '#f4f4fa', top: '#ffffff', seg: 16 });
      b.sphere(0.24, { x: -0.5, y: 0.2, color: '#ffffff', seg: 14 });
      b.cone(0.09, 0.3, { x: -0.8, y: 0.16, rz: Math.PI / 2, color: '#ffab2e', finish: 'gloss', seg: 9 });
      for (const s of [1, -1]) {
        b.sphere(0.05, { x: -0.62, y: 0.26, z: 0.16 * s, color: '#22203a', finish: 'gloss', seg: 8 });
        b.box(0.17, 0.04, 0.05, { x: -0.62, y: 0.35, z: 0.16 * s, rz: -0.45, color: '#56608a' });
      }
      b.cone(0.16, 0.4, { x: 0.6, rz: -1.5, sz: 0.5, color: '#8fa0c4', seg: 8 });
    }),
  );
  for (const s of [1, -1]) {
    const w = thing((b) => b.sphere(0.5, { z: 0.52 * s, sx: 0.6, sy: 0.14, color: '#8fa0c4', top: '#c9d4ea', seg: 14 }));
    g.add(w);
  }
  return g;
};
/** the sea from the front: a wall of it, with foam on top */
const flood = () =>
  thing((b) => {
    b.box(14, 16, 1.4, { y: -8.1, z: 1.7, color: '#2a4bb0', top: '#5d8ce6', r: 0.3, finish: 'gloss' });
    b.box(14, 16, 1.4, { y: -7.8, z: -2.2, color: '#101a54', top: '#2c4a9c', r: 0.3, finish: 'gloss' });
    for (let i = 0; i < 17; i++) {
      b.sphere(0.62, { x: -6.4 + i * 0.8, y: -0.28 + Math.sin(i * 2.1) * 0.14, z: 1.6, sy: 0.62, color: '#9cc0f4', top: '#eaf2ff', finish: 'glow', seg: 12 });
      b.sphere(0.24, { x: -6.2 + i * 0.8, y: 0.06 + Math.sin(i * 1.7) * 0.1, z: 2, color: '#ffffff', finish: 'glow', seg: 9 });
    }
  });

async function climb(p: Play, o: ClimbOpts) {
  const { d } = p;
  p.arcade(true);
  if (p.help) o.steps.forEach((s) => (s.r *= 1.3));
  const c = new Climber(p, o);
  d.look({ at: [0, 2.6, 0], w: 6.4, h: 8.6, pitch: 0.05 }, true);
  // a soft light goes with him, so you never follow the wrong kitten
  const glow = halo('#ffe6a8', 2.5, [0, 0, 0], 0.5);
  // and a shadow of light where he would come down
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.46, 30), new THREE.MeshBasicMaterial({ color: '#fff3b8', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  ring.rotation.x = -1.15;
  d.scene.add(glow, ring);
  bot(() => {
    const s = o.steps[Math.min(o.steps.length - 1, c.last + 1)];
    return { do: 'hold', ...d.spot(new THREE.Vector3(s.x, c.y, 0)) };
  });
  await until(p, (dt, t) => {
    c.step(dt, t);
    glow.position.set(c.x, c.y + 0.55, -0.45);
    let under: Step | null = null;
    for (const s of o.steps) if (s.y < c.y + 0.1 && Math.abs(s.x - c.x) < s.r + 0.2 && (!under || s.y > under.y)) under = s;
    (ring.material as THREE.MeshBasicMaterial).opacity = damp((ring.material as THREE.MeshBasicMaterial).opacity, under && c.y - under.y < 6 ? 0.75 : 0, 12, dt);
    if (under) ring.position.set(c.x, under.y + 0.06, 0.2);
    return c.best >= o.top - 0.01 && c.vy > 0;
  });
  c.stop = true;
  d.scene.remove(glow, ring);
  const got = c.got.filter(Boolean).length;
  sfx('levelComplete');
  haptic('success');
  for (let i = 0; i < got; i++) sfx('streakStar', { delay: 0.25 + i * 0.28, pitch: 1 + i * 0.12 });
  d.fx.burst('confetti', new THREE.Vector3(c.x, c.y + 3, 1), { n: 44, speed: 5, size: 0.26, life: 2, gravity: 4 });
  arc({ result: { stars: got, of: 3, text: got === 3 ? 'Alle drie de sterren!' : (o.words?.result ?? `${c.score} lichtjes`) }, road: null, score: null, stars: [] });
  void p.wait(2.3).then(() => {
    arc({ ...useArcade.getInitialState() });
    p.arcade(false);
  });
  return c;
}

interface Way {
  kinds(k: number): string;
  gap(k: number): number;
  r(k: number): number;
  slide?: number;
  /** at these heights something throws him up */
  springs?: [number, string][];
  /** what breaks: which part of the steps, and what it looks like */
  loose?: [number, string];
  birds?: number[];
  /** the large stars */
  stars?: number[];
}
/** a winding way up: every next step within reach of the last */
function way(seed: number, top: number, o: Way) {
  const rnd = mulberry32(seed);
  const steps: Step[] = [{ x: 0, y: 0, r: 4, kind: 'vloer' }];
  const bits: [number, number][] = [];
  const springs = [...(o.springs ?? [])];
  let x = 0;
  let y = 0;
  let thrown = false;
  while (y < top) {
    const k = y / top;
    const from = steps[steps.length - 1];
    const jump = thrown ? 6.4 : o.gap(k) * (0.9 + rnd() * 0.2);
    y = Math.min(top, y + jump);
    if (top - y < 1) y = top;
    const side = x > 1.2 ? -1 : x < -1.2 ? 1 : rnd() > 0.5 ? 1 : -1;
    x = clamp(x + side * (1.1 + rnd() * 1.5), -2.3, 2.3);
    if (thrown) for (let i = 0; i < 6; i++) bits.push([from.x + (x - from.x) * (i / 6) ** 2, from.y + 1.3 + i * 1.05]);
    else if (steps.length > 1 && rnd() < 0.62) bits.push([x, y + 1.15 + rnd() * 0.4], [x, y + 1.85]);
    thrown = false;
    const end = y >= top;
    const s: Step = { x, y, r: o.r(k), kind: o.kinds(k) };
    if (!end && springs.length && y / top > springs[0][0]) {
      s.kind = springs.shift()![1];
      s.spring = 7.9;
      s.r = 1.15;
      thrown = true;
    } else if (!end && o.loose && k > 0.16 && !from.loose && rnd() < o.loose[0]) Object.assign(s, { loose: true, kind: o.loose[1] });
    else if (!end && o.slide && rnd() < 0.34 && k > 0.24) s.slide = o.slide;
    steps.push(s);
  }
  const near = (k: number) => steps.reduce((a, s) => (Math.abs(s.y - top * k) < Math.abs(a.y - top * k) ? s : a));
  const stars = (o.stars ?? [0.22, 0.52, 0.84]).map((k): [number, number] => {
    const s = near(k);
    return [s.x > 0 ? s.x - 2.3 : s.x + 2.3, s.y + 2];
  });
  return { steps, bits, stars, top, birds: (o.birds ?? []).map((k) => near(k).y + 2.7) };
}
const none = (b: B) => b.box(0.01, 0.01, 0.01, { color: '#fff' });
const puff = (b: B) => {
  for (const [x, y, r] of [[-0.7, -0.3, 0.42], [-0.2, -0.24, 0.52], [0.4, -0.26, 0.48], [0.85, -0.34, 0.34]]) b.sphere(r, { x, y, sz: 0.85, sy: 0.72, color: '#c8c0ec', top: '#ffffff', seg: 16 });
};
const KITS: Plan['cast'] = [['marigold', -1.9, 0, 0.7, 0.5, 'sit'], ['otis', 1.9, 0, 0.5, -0.5, 'sit'], ['klein', -0.6, 0, 1.3, 0.2, 'sit'], ['wren', 0.7, 0, 1.5, -0.2, 'sit']];

/* ---------------- 10: sixty of the hundred and twelve ---------------- */

const m10: Plan = {
  set: 'trap',
  cast: KITS,
  async play(p) {
    const { d } = p;
    d.out();
    const N = 60;
    const steps: Step[] = [{ x: 0, y: 0, r: 4, kind: 'vloer' }];
    const bits: [number, number][] = [];
    let y = 0;
    // somebody lies on these, and he is softer than the step
    const soft: Record<number, Who> = { 11: 'otis', 29: 'otis', 44: 'otis' };
    for (let i = 1; i <= N; i++) {
      y += steps[i - 1].spring ? 5.6 : 1.62 - (i / N) * 0.72;
      steps.push({ x: Math.sin(i * 0.78) * 2.1, y, r: 1.05, kind: i % 9 === 7 && i < 56 ? 'los' : 'tree', loose: i % 9 === 7 && i < 56, spring: soft[i] ? 7.2 : undefined });
      if (i % 3 === 0) bits.push([Math.sin(i * 0.78) * 2.1, y + 1.25]);
      if (steps[i - 1].spring) for (let k = 0; k < 5; k++) bits.push([steps[i - 1].x + (steps[i].x - steps[i - 1].x) * (k / 5) ** 2, y - 4.4 + k]);
    }
    const star = (i: number): [number, number] => [steps[i].x > 0 ? steps[i].x - 2.4 : steps[i].x + 2.4, steps[i].y + 1.7];
    const wren = d.cast('wren', [0, 4, -0.9], 0);
    wren.pose('stand', 0);
    const otis = d.cast('otis', [0, 0, 0], 0);
    otis.pose('loaf', 0);
    const c = await climb(p, {
      title: 'De toren op',
      text: 'Houd je vinger waar hij moet landen. Hij springt vanzelf.',
      steps,
      bits,
      stars: [star(9), star(27), star(49)],
      top: y,
      marks: [0.25, 0.5, 0.75, 1],
      hop: (k) => 2.9 - k * 1.35,
      words: { spring: 'Oef, zegt Otis', result: 'Tree zestig' },
      draw: { vloer: none, tree: (b) => { b.box(2.1, 0.26, 1.3, { y: -0.13, z: -0.3, color: '#b98a5c', top: '#e0b582', r: 0.05 }); b.box(2.1, 0.1, 0.08, { y: -0.12, z: 0.37, color: '#8a5f3a', r: 0.02 }); for (const x of [-0.8, 0.8]) b.box(0.14, 0.5, 0.9, { x, y: -0.48, z: -0.6, rx: 0.5, color: '#8a5f3a', r: 0.03 }); }, los: (b) => { b.box(2.0, 0.2, 1.2, { y: -0.12, z: -0.3, rz: 0.05, color: '#8a6a8c', top: '#c0a0c0', r: 0.05 }); for (const x of [-0.5, 0.35]) b.box(0.06, 0.22, 1.22, { x, y: -0.12, z: -0.3, rz: 0.3, color: '#5a4060' }); } },
      on: (c, _, i) => {
        if (i % 10 === 0 && i < N && c.best === c.y) cheer(`Tree ${i}`, 0.5, 0.25, true);
        p.cue(clamp((i - 18) / 38, 0, 1));
      },
      tick: (c, dt, t) => {
        const k = c.best / y;
        if (c.a.cat) {
          c.a.cat.act.shut = clamp((k - 0.5) * 1.3, 0, 0.66);
          c.a.cat.act.tail = -k * 0.4;
        }
        const bed = steps.findIndex((s, i) => s.spring && i >= c.last);
        if (bed > 0) otis.root.position.set(steps[bed].x, steps[bed].y - 0.02, -0.25);
        // the smallest is always a bit ahead
        const s = steps[Math.min(N, c.last + 3)];
        wren.root.position.x = damp(wren.root.position.x, s.x * 0.8, 4, dt);
        wren.root.position.y = damp(wren.root.position.y, s.y + Math.abs(Math.sin(t * 6)) * 0.5, 5, dt);
      },
    });
    c.y = c.o.steps[N].y;
    c.a.root.position.y = c.y;
    c.a.root.rotation.set(0, 0.3, 0);
    if (c.a.cat) c.a.cat.act.squash = 1;
    c.a.pose('sit', 0.6);
    c.a.cat?.play('yawn');
    await p.wait(1.5);
    c.a.pose('sleep', 0.9);
    sfx('homeSnore', { gain: 0.4 });
    await p.wait(1.6);
  },
  stay: true,
};

/* ---------------- 32: who can touch the moon? ---------------- */

const WOOD: Record<string, (b: B) => void> = {
  vloer: none,
  ra: (b) => { b.capsule(0.13, 2.0, { y: -0.13, rz: Math.PI / 2, color: '#a87a4c', top: '#d0a470' }); for (const x of [-0.6, 0.6]) b.torus(0.16, 0.05, { x, y: -0.13, ry: Math.PI / 2, color: '#f0e0b8' }); b.sphere(1, { y: -0.52, sx: 0.86, sy: 0.34, sz: 0.16, color: '#f3e6cc', top: '#fff8e8', finish: 'fabric' }); },
  net: (b) => { for (let i = -3; i <= 3; i++) b.tube([new THREE.Vector3(i * 0.34, 0, 0.1), new THREE.Vector3(i * 0.3, -0.34, 0.2), new THREE.Vector3(i * 0.24, -0.7, 0)], 0.03, { color: '#e0c48c' }); for (const y of [0, -0.25, -0.5]) b.capsule(0.035, 2 + y * 1, { y, z: 0.13 * (y ? 1 : 0.6), rz: Math.PI / 2, color: '#d0b078' }); for (const s of [1, -1]) b.sphere(0.16, { x: 1.05 * s, y: 0, color: '#e0604a', finish: 'gloss' }); },
  ton: (b) => { b.cyl(0.62, 0.5, 0.8, { y: -0.42, color: '#8f5f38', top: '#b98554' }); for (const y of [-0.16, -0.66]) b.torus(0.6, 0.05, { y, rx: Math.PI / 2, color: '#4b4860', finish: 'metal' }); b.cyl(0.6, 0.6, 0.05, { y: -0.01, color: '#d0a470' }); },
  nest: (b) => { b.cyl(1.05, 0.8, 0.7, { y: -0.36, color: '#a87a4c', top: '#d0a470', seg: 26 }); b.torus(1.03, 0.08, { y: 0, rx: Math.PI / 2, color: '#f0e0b8' }); },
  wolk: puff,
};
const moonOf = (y: number) => {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.SphereGeometry(1.5, 40, 30), new THREE.MeshBasicMaterial({ color: '#fff4cf', toneMapped: false }));
  g.add(halo('#ffe9b0', 9, [0, 0, -0.5], 0.7), m);
  for (const [x, yy, r] of [[-0.5, 0.4, 0.28], [0.45, -0.1, 0.36], [-0.2, -0.6, 0.22]] as const) {
    const c = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshBasicMaterial({ color: '#f0dca4', toneMapped: false }));
    c.position.set(x, yy, Math.sqrt(Math.max(0, 2.2 - x * x - yy * yy)) + 0.02);
    g.add(c);
  }
  g.position.set(0.3, y, -2.4);
  return g;
};
const m32: Plan = {
  set: 'steigeravond',
  cast: [['wren', -0.1, 0, 1.7, 0, 'sit'], ['marigold', -1.9, 0, 1, 0.5, 'sit'], ['otis', 1.8, 0, 0.9, -0.5, 'sit'], ['klein', 0.8, 0, 0.9, -0.2, 'sit']],
  async play(p) {
    const { d } = p;
    d.out();
    d.go('masten');
    const top = 76;
    const w = way(32, top, { kinds: (k) => (k < 0.1 ? 'ton' : k > 0.97 ? 'nest' : 'ra'), gap: (k) => 1.8 + k * 0.4, r: (k) => 1.02 - k * 0.14, slide: 0.8, springs: [[0.12, 'net'], [0.36, 'net'], [0.6, 'net'], [0.8, 'net']], loose: [0.2, 'wolk'], birds: [0.28, 0.48, 0.55, 0.72, 0.9] });
    Object.assign(w.steps[w.steps.length - 1], { r: 1.1, kind: 'nest' });
    // where the others give up
    const sit = (who: Who, k: number) => {
      const s = w.steps.find((q) => q.y > top * k)!;
      const a = d.cast(who, [s.x + (s.x > 0 ? -2.3 : 2.3), s.y + 0.4, -0.5], 0);
      a.pose('sit', 0);
      d.scene.add(thing(WOOD.ra, [a.root.position.x, s.y + 0.4, -0.5]));
      return s.y;
    };
    const others = [sit('otis', 0.34), sit('marigold', 0.67)];
    const wren = d.cast('wren', [0, 3, -0.6], 0);
    wren.pose('stand', 0);
    d.scene.add(moonOf(top + 5.2));
    let past = 0;
    const c = await climb(p, {
      ...w,
      title: 'Raak de maan aan',
      text: 'Kom hoger dan Otis en Marigold. De netten gooien je omhoog.',
      draw: WOOD,
      marks: [0.34, 0.67, 1],
      on: (c) => {
        if (past < 2 && c.best > others[past]) {
          past++;
          p.next();
          cheer(past === 1 ? 'Hoger dan Otis!' : 'Hoger dan Marigold!', 0.5, 0.36, true);
          sfx('homeTask');
          haptic('success');
        } else if (past === 2 && c.best > top * 0.8) p.cue(1);
      },
      tick: (c, dt, t) => {
        const s = w.steps[Math.min(w.steps.length - 1, c.last + 3)];
        wren.root.position.x = damp(wren.root.position.x, s.x, 4, dt);
        wren.root.position.y = damp(wren.root.position.y, s.y + Math.abs(Math.sin(t * 6)) * 0.6, 5, dt);
      },
    });
    c.a.root.rotation.z = 0;
    c.a.pose('sit', 0.3);
    d.look({ at: [0, top + 2.4, 0], w: 6.4, h: 8, pitch: 0.02 }, false, 2);
    await tween(d, 1, (k) => (wren.root.position.y = top + 0.1 + Math.sin(k * Math.PI) * 1.4));
    wren.pose('sit', 0.3);
    await p.wait(1.6);
  },
  stay: true,
};

/* ---------------- 33 and 41: over the roofs ---------------- */

const ROOF: Record<string, (b: B) => void> = {
  vloer: none,
  dak: (b) => { for (let i = 0; i < 5; i++) b.capsule(0.14, 1.9, { y: -0.14 - i * 0.1, z: 0.42 - i * 0.2 + 0.1, rz: Math.PI / 2, color: i % 2 ? '#b0543e' : '#c4664c', top: '#e08a68' }); b.box(2.1, 0.5, 0.7, { y: -0.5, z: -0.35, color: '#f2dcc0', r: 0.05 }); },
  luifel: (b) => { for (let i = 0; i < 6; i++) b.capsule(0.19, 0.7, { x: -0.9 + i * 0.36, y: -0.16, z: 0.1, rx: 1.15, color: i % 2 ? '#fff3dc' : '#e0524a', finish: 'fabric' }); b.box(2.2, 0.09, 0.09, { y: -0.34, z: 0.55, color: '#8a5f3a' }); },
  was: (b) => { b.tube([new THREE.Vector3(-1.5, 0.12, 0), new THREE.Vector3(0, -0.06, 0), new THREE.Vector3(1.5, 0.12, 0)], 0.03, { color: '#f0e6d0' }); ['#8fc4e8', '#ffd36e', '#f29ac0', '#a8d89a'].forEach((c, i) => b.box(0.46, 0.62 + (i % 2) * 0.16, 0.06, { x: -0.84 + i * 0.56, y: -0.34, z: 0.03, color: c, finish: 'fabric', r: 0.03 })); },
  bak: (b) => { b.box(1.7, 0.42, 0.7, { y: -0.3, color: '#8a5fb8', top: '#a67ad0', r: 0.06 }); flowers(b, -0.75, 0.75, -0.2, 0.25, 12, ['#ff8fa8', '#ffd36e', '#ffffff'], 5); },
  schoorsteen: (b) => { b.box(0.95, 1.1, 0.9, { y: -0.62, color: '#a8604c', r: 0.03 }); b.box(1.15, 0.18, 1.08, { y: -0.08, color: '#c9b49c', r: 0.04 }); },
  wolk: puff,
};
export function weathercock(y: number) {
  return thing((b) => {
    b.cyl(0.07, 0.1, 3.4, { y: 1.5, color: '#3a4258', finish: 'metal' });
    for (const [x, z] of [[0.8, 0], [-0.8, 0]]) b.sphere(0.1, { x, y: 1.3, z, color: '#e0b04c', finish: 'metal' });
    b.capsule(0.05, 1.5, { y: 1.3, rz: Math.PI / 2, color: '#e0b04c', finish: 'metal' });
    b.sphere(0.5, { y: 3.5, sx: 1.25, sz: 0.26, color: '#e8b84a', top: '#ffe08a', finish: 'metal' });
    b.sphere(0.26, { x: 0.56, y: 4.05, sz: 0.5, color: '#e8b84a', finish: 'metal' });
    b.cone(0.1, 0.26, { x: 0.86, y: 4.03, rz: -Math.PI / 2, color: '#ff9a3c', finish: 'metal' });
    for (let i = 0; i < 3; i++) b.sphere(0.1, { x: 0.46 + i * 0.1, y: 4.32 - i * 0.03, sz: 0.5, color: '#d8455f', finish: 'metal' });
    for (let i = 0; i < 4; i++) b.capsule(0.1, 0.62, { x: -0.72 - i * 0.05, y: 3.6 + i * 0.16, rz: 1.1 - i * 0.28, sz: 0.4, color: '#d89a34', finish: 'metal' });
  }, [0, y, -0.5]);
}
const roofKinds = (k: number) => (['bak', 'dak', 'was', 'dak', 'schoorsteen', 'was'] as const)[Math.floor(k * 47) % 6];
const m33: Plan = {
  set: 'markt',
  cast: [['klein', -0.5, 0, 1.5, 0.3, 'sit'], ['wren', 0.6, 0, 1.8, -0.4, 'sit']],
  async play(p) {
    const { d } = p;
    d.out();
    d.go('daken');
    const top = 68;
    const w = way(33, top, { kinds: roofKinds, gap: (k) => 1.75 + k * 0.35, r: (k) => 1.05 - k * 0.1, slide: 0.5, springs: [[0.1, 'luifel'], [0.42, 'luifel'], [0.74, 'luifel']], birds: [0.2, 0.34, 0.5, 0.63, 0.86], loose: [0.12, 'wolk'] });
    Object.assign(w.steps[w.steps.length - 1], { x: 0, kind: 'dak', r: 1.2 });
    const wren = d.cast('wren', [0, 0, 0], 0);
    wren.pose('loaf', 0);
    const cock = weathercock(top);
    d.scene.add(cock);
    let slip = 0;
    const c = await climb(p, {
      ...w,
      title: 'Samen naar de weerhaan',
      text: 'Wren zit op je rug. Val niet te diep, want dan glijdt ze.',
      draw: ROOF,
      marks: [0.33, 0.66, 1],
      words: { spring: 'JOEHOE!' },
      on: (c, s, _, fall) => {
        p.cue((c.best / top) * 0.96);
        if (fall > 4.4 && !s.spring && c.y < c.best - 1) {
          slip = 1;
          d.bump(0.25);
          haptic('medium');
          sfx('meow', { pitch: 1.7, gain: 0.35 });
          cheer('Niet zo hard!', 0.5, 0.3);
          p.oops();
        }
      },
      tick: (c, dt) => {
        slip = Math.max(0, slip - dt * 1.2);
        const ry = c.a.root.rotation.y;
        const rz = c.a.root.rotation.z;
        wren.root.position.set(c.x - Math.sin(ry) * 0.2 - Math.sin(rz) * 0.55 + Math.sin(slip * 20) * 0.1 * slip, c.y + 0.92 * Math.cos(rz) - slip * 0.16, 0.04);
        wren.root.rotation.set(0, ry, rz + slip * 0.5);
        cock.rotation.y += dt * 0.5;
      },
    });
    d.look({ at: [0, top + 1.8, 0], w: 6.4, h: 8, pitch: 0.02 }, false, 2);
    sfx('homeKnock', { pitch: 2, gain: 0.3 });
    c.a.root.rotation.z = wren.root.rotation.z = 0;
    c.a.pose('sit', 0.3);
    await p.wait(2.5);
  },
  stay: true,
};
const m41: Plan = {
  set: 'markt',
  cast: [['ballonnenman', 1.5, 0, -0.6, -0.1], ['wren', 0.1, 0, 1.5, 0.2, 'sit'], ['klein', -1.5, 0, 1.3, 0.5, 'sit'], ['marigold', -2.5, 0, 0.8, 0.5, 'sit'], ['otis', 2.7, 0, 1.3, -0.5, 'sit']],
  async play(p) {
    const { d } = p;
    d.out();
    d.go('daken');
    const top = 82;
    const w = way(41, top, { kinds: (k) => roofKinds(k), gap: (k) => 1.8 + k * 0.35, r: (k) => 1.02 - k * 0.12, slide: 0.8, springs: [[0.06, 'luifel'], [0.3, 'luifel'], [0.5, 'luifel'], [0.7, 'luifel']], birds: [0.2, 0.28, 0.42, 0.58, 0.66, 0.8], loose: [0.26, 'wolk'] });
    const wren = d.cast('wren', [0, 4, -0.5], 0);
    wren.pose('stand', 0);
    const ball = thing((b) => {
      b.sphere(0.95, { y: 2.9, sy: 1.16, color: '#e0485e', top: '#ff8c9c', finish: 'gloss', seg: 30 });
      b.cone(0.16, 0.2, { y: 1.78, color: '#c23a50' });
      b.sphere(0.2, { x: -0.36, y: 3.4, z: 0.72, sy: 1.4, color: '#ffd9de', finish: 'gloss' });
      b.tube([new THREE.Vector3(0, 1.7, 0), new THREE.Vector3(0.08, 1.2, 0.05), new THREE.Vector3(0, 0.6, 0.1)], 0.02, { color: '#fff3d6' });
      b.tube([new THREE.Vector3(0, 0.6, 0.1), new THREE.Vector3(0.2, -0.1, 0.2), new THREE.Vector3(-0.1, -0.8, 0.2)], 0.022, { color: '#fff3d6' });
    });
    d.scene.add(ball);
    sfx('balloon', { gain: 0.6 });
    const c = await climb(p, {
      ...w,
      title: 'Achter de ballon aan',
      text: 'Wren stijgt op! Spring haar achterna tot je het touwtje hebt.',
      draw: ROOF,
      marks: [0.33, 0.66, 1],
      on: (c) => p.cue(c.best / top),
      tick: (c, dt, t) => {
        // it keeps just out of reach, until the last roof
        const ahead = 4.6 - Math.max(0, c.best / top - 0.88) * 22;
        const y = damp(ball.position.y || 4, Math.max(c.best, c.y * 0.96) + ahead, 1.8, dt);
        ball.position.set(Math.sin(t * 0.7) * 1.6, y, -0.7);
        ball.rotation.z = Math.sin(t * 0.9) * 0.12;
        wren.root.position.set(ball.position.x, y - 0.35, -0.6);
        wren.root.rotation.z = Math.sin(t * 2.4) * 0.2;
        if (wren.cat) wren.cat.act.joy = 0.8;
      },
    });
    c.a.root.rotation.z = 0;
    // got it, with his teeth
    const from = ball.position.clone();
    await tween(d, 0.9, (k) => {
      ball.position.set(from.x + (c.x + 0.7 - from.x) * k, from.y + (c.y + 1.1 - from.y) * k, -0.3);
      wren.root.position.set(ball.position.x, ball.position.y - 0.35, -0.2);
    });
    sfx('homeTask');
    haptic('success');
    c.a.pose('sit', 0.3);
    await tween(d, 0.5, (k) => wren.root.position.setY(c.y + 0.75 * (1 - k)));
    wren.root.rotation.z = 0;
    wren.pose('sit', 0.3);
    await p.wait(1.2);
  },
  stay: true,
};

/* ---------------- 48: the water comes up behind him ---------------- */

const STONE: Record<string, (b: B) => void> = {
  vloer: (b) => rock(b, [0, -rockTop(2.6, 0.9), -0.2], 2.6, 4, '#4c5080', '#a3a6c6', 0.9),
  rots: (b) => rock(b, [0, -rockTop(1.15, 0.8), -0.1], 1.15, 7, '#5d6289', '#c0c6ea', 0.8),
  rots2: (b) => rock(b, [0, -rockTop(1.1, 0.8), -0.1], 1.1, 23, '#565a86', '#b4bae2', 0.8),
  bros: (b) => {
    for (const [x, r, q] of [[-0.55, 0.5, 3], [0.1, 0.56, 9], [0.66, 0.44, 14]]) rock(b, [x, -rockTop(r, 0.9), 0], r, q, '#7a5a7c', '#e0b8c8', 0.9);
  },
  vat: (b) => {
    b.cyl(0.7, 0.7, 2.2, { y: -0.68, rz: Math.PI / 2, color: '#9a6a3e', top: '#d8a468', seg: 20 });
    for (const x of [-0.7, 0, 0.7]) b.torus(0.71, 0.06, { x, y: -0.68, ry: Math.PI / 2, color: '#ffc65a', finish: 'metal' });
  },
};
const m48: Plan = {
  set: 'klippen',
  theme: 'fd3',
  cast: [['klein', -2, 0.16, 0.9, 1, 'stand'], ['wren', 2.9, 0.16, -2.3, -0.7, 'sit']],
  async play(p) {
    const { d } = p;
    d.out();
    for (const q of d.place.group.children) q.visible = false;
    const top = 62;
    const w = way(48, top, { kinds: (k) => (Math.floor(k * 41) % 2 ? 'rots' : 'rots2'), gap: (k) => 1.8 + k * 0.3, r: () => 1, springs: [[0.24, 'vat'], [0.55, 'vat'], [0.8, 'vat']], loose: [0.34, 'bros'], birds: [0.45, 0.7] });
    w.steps[0].r = 2.4;
    Object.assign(w.steps[w.steps.length - 1], { x: -1.3, r: 1.2, kind: 'rots' });
    // where she sits: too far
    const far = thing(STONE.rots, [4.6, top + 0.5, -1]);
    // the cliff on both sides, all the way up
    const wall = thing((b) => {
      const rnd = mulberry32(9);
      for (let y = -2, i = 0; y < top + 9; y += 2.9, i++)
        for (const s of [1, -1]) {
          rock(b, [s * (5.4 + rnd() * 1.1), y + s, -4.6], 2.5 + rnd() * 0.8, i * 3 + s, '#3c406e', '#8a8fc0', 0.9);
          if (i % 2) rock(b, [s * (2.4 + rnd()), y, -8], 2.4, i * 5 + s, '#4a4c80', '#7f84b8', 0.9);
        }
    });
    d.scene.add(far, wall);
    const wren = d.cast('wren', [4.5, top + 0.5, -1], -0.8);
    wren.pose('sit', 0);
    const c = await climb(p, {
      ...w,
      title: 'Het water komt',
      text: 'Spring van rots naar rots, sneller dan de zee. Roze rotsen breken af.',
      draw: STONE,
      flood: 1.05,
      marks: [0.33, 0.66, 1],
      words: { spring: 'Hup!', result: 'Hoger kan niet' },
      on: (c) => p.cue(c.best / top),
    });
    c.a.root.rotation.set(0, 0.9, 0);
    c.a.root.position.y = c.y = top;
    c.a.pose('stand', 0.2);
    // the last one is too far
    d.look({ at: [1.4, top + 0.6, 0], w: 8.4, h: 8, pitch: 0.06 }, false, 1.6);
    const off = p.tick((dt, t) => {
      c.sea = damp(c.sea, top - 2.2, 1.6, dt);
      const q = d.scene.children.find((m) => m === (c as unknown as { water: THREE.Object3D }).water);
      q?.position.set(Math.sin(t * 0.8) * 0.4, c.sea + Math.sin(t * 1.6) * 0.12, 0);
    });
    await p.wait(2.6);
    const from = c.a.root.position.clone();
    sfx('djWhee', { gain: 0.3, pitch: 0.7 });
    await tween(d, 0.8, (k) => {
      c.a.root.position.set(from.x + k * 2.2, from.y + Math.sin(k * 2.2) * 1.3 - k * k * 3.6, 0);
      c.a.root.rotation.x = k * 0.7;
    });
    c.a.root.visible = false;
    sfx('homeSplash', { gain: 1, pitch: 0.7 });
    haptic('slam');
    for (const k of [0.2, 0.7]) d.fx.burst('bubble', new THREE.Vector3(from.x + 2.2, c.sea + k, 2.2), { n: 22, color: '#dfe9ff', speed: 4, size: 0.3, life: 0.9, gravity: 6 });
    await p.wait(1.5);
    off();
  },
  stay: true,
};

export const CLIMBS: Record<number, Plan> = { 10: m10, 32: m32, 33: m33, 41: m41, 48: m48 };
