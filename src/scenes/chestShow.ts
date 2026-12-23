/**
 * The chest show. A chest in chains drops out of the sky, every tap breaks
 * something, then it lifts off, sucks in all the light there is, holds its
 * breath, and bursts. The screen (screens/ChestOpening.tsx) is the director:
 * it says what happens when; this file makes it happen.
 */
import * as THREE from 'three';
import type { Cat, CatLook } from '../cat/CatRig';
import type { ChestKind } from '../config/road';
import { sfx } from '../core/feedback';
import { power } from '../core/power';
import { starShape } from '../three/builder';
import { useEnv } from '../three/env';
import { SoftMaterial } from '../three/softMaterial';
import { dreamyLights, stage } from '../three/stage';
import { buildChest, fadeUp } from './chest';
import { floorSigns, makeBang, makeEmbers, makePillar, makePull, makeSky, makeWave, skyColor, type Sparks } from './chestFx';

const PI = Math.PI;
const TAU = PI * 2;
const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const smooth = (u: number) => u * u * (3 - 2 * u);
const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);

/** how long it falls, and how long it holds its breath before the bang */
export const FALL = 0.62;
export const BREATH = 0.42;
const FACE = -0.38;

export interface ShowEvents {
  /** it hits the floor */
  onLand?: () => void;
  /** the first picture: it starts to fall */
  onFall?: () => void;
  /** Duddley has landed on his stage */
  onCat?: () => void;
  /** every picture, with the time since the one before: the script runs on it */
  onFrame?: (ms: number) => void;
}

/** a thing with its own weight: it flies, bounces and stays on the floor */
interface Body {
  mesh: THREE.InstancedMesh;
  i: number;
  p: THREE.Vector3;
  v: THREE.Vector3;
  r: THREE.Vector3;
  w: THREE.Vector3;
  size: number;
  late: number;
  age: number;
  /** stays on the floor; others melt away */
  stays: boolean;
  state: 'off' | 'fly' | 'rest';
}

export class ChestShow {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  private m: ReturnType<typeof buildChest>;
  private root = new THREE.Group();
  private lights = dreamyLights({ area: 2.8, shadowSize: 1024 });
  private lamp: THREE.PointLight;
  private sky: ReturnType<typeof makeSky>;
  private pull: Sparks;
  private embers: Sparks;
  private bangs: { s: Sparks; t: number }[] = [];
  private pillar: ReturnType<typeof makePillar>;
  private waves = Array.from({ length: 5 }, makeWave);
  private signs: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  private leaks: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private floor: THREE.Mesh<THREE.PlaneGeometry, THREE.ShadowMaterial>;
  private bodies: Body[] = [];
  private chains: { mesh: THREE.InstancedMesh; bodies: Body[] }[] = [];
  private treasure: Body[] = [];
  private junk: (() => void)[] = [];
  private dummy = new THREE.Object3D();

  private mode: 'drop' | 'wait' | 'charge' | 'open' = 'drop';
  private t = 0;
  private T = 0;
  private hits = 0;
  private kick = 9;
  private kickAmp = 0;
  private chargeFor = 2.4;
  private lid = 0;
  private lidV = 0;
  private lidGoal = 0;
  private tremble = 0;
  private slow = 1;
  private shake = 0;
  private flare = 0;
  private hushed = 0;
  private hushGoal = 0;
  private beamGoal = 0;
  private rayGoal = 0.12;
  private warp = 0;
  private warpGoal = 0;
  private warpRun = 0;
  private focus = 0;
  private focusGoal = 0;
  private w = 1;
  private h = 1;
  private dist = 10;
  private view = { zoom: 1.16, low: 0.02, roll: 0, yaw: 0, tilt: 0.33 };
  private goal = { zoom: 1, low: 0.17, roll: 0, yaw: 0, tilt: 0.33 };
  private speed = 5;
  private punch = 0;
  private skyTo: { a: THREE.Color; b: THREE.Color; c: THREE.Color };
  private home: { a: string; b: string; c: string };
  private cat: Cat | null = null;
  private catAt = { t: -1, from: new THREE.Vector3(), to: new THREE.Vector3(), size: 1, dur: 1, spins: 2, h: 1.2, down: false };
  private catSeat: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private events: ShowEvents;
  /** how high on the screen the cards appear (0 = top) */
  private cardAt = 0.4;
  private rich: boolean;

  constructor(kind: ChestKind, events: ShowEvents = {}) {
    this.events = events;
    const { scene } = this;
    useEnv(scene, 0.6);
    scene.add(this.lights.group);
    this.m = buildChest(kind);
    const look = this.m.look;
    this.rich = look.rich;
    this.root.add(this.m.group);
    this.m.group.rotation.y = FACE;
    this.root.position.y = 7;
    scene.add(this.root);

    // night all around: only then does light look like light
    const night = skyColor('#0a0420');
    this.home = { a: `#${skyColor(look.wood[1]).lerp(night, 0.42).getHexString(THREE.LinearSRGBColorSpace)}`, b: `#${skyColor(look.dark).lerp(night, 0.74).getHexString(THREE.LinearSRGBColorSpace)}`, c: look.sky };
    this.sky = makeSky(this.home.a, this.home.b, this.home.c, look.glow);
    this.skyTo = { a: skyColor(this.home.a), b: skyColor(this.home.b), c: skyColor(this.home.c) };
    scene.add(this.sky.mesh);

    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShadowMaterial({ opacity: 0.34, color: '#160a30' }));
    this.floor.rotation.x = -PI / 2;
    this.floor.position.y = -0.03;
    this.floor.receiveShadow = true;
    scene.add(this.floor);

    floorSigns().forEach((map, i) => {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, color: look.glow, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      s.rotation.x = -PI / 2;
      s.position.y = -0.02 + i * 0.004;
      s.scale.setScalar(i ? 2.35 : 3.1);
      s.renderOrder = 2;
      this.signs.push(s);
      scene.add(s);
    });
    this.catSeat = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: floorSigns()[1], color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    this.catSeat.rotation.x = -PI / 2;
    this.catSeat.renderOrder = 14;
    this.catSeat.visible = false;
    scene.add(this.catSeat);

    // light that finds its way out between the lid and the box, all around
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const q = new THREE.Object3D();
    const v = new THREE.Vector3();
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU + rnd(0.12, -0.12);
      const len = rnd(1.9, 0.9);
      const wide = rnd(0.2, 0.07);
      q.rotation.set(0, a, 0);
      q.rotateX(PI / 2 - rnd(0.95, -0.1));
      q.rotateY(i % 2 ? PI / 2 : 0);
      q.position.set(Math.sin(a) * 0.5, 0.7, Math.cos(a) * 0.34);
      q.updateMatrix();
      const b = pos.length / 3;
      for (const [x, y] of [[-1, 0], [1, 0], [-2.6, 1], [2.6, 1]]) {
        v.set((x * wide) / 2, y * len, 0).applyMatrix4(q.matrix);
        pos.push(v.x, v.y, v.z);
        uv.push(x > 0 ? 1 : 0, y);
      }
      idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
    const leakGeo = new THREE.BufferGeometry();
    leakGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    leakGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    leakGeo.setIndex(idx);
    this.leaks = new THREE.Mesh(leakGeo, new THREE.MeshBasicMaterial({ color: look.glow, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, alphaMap: fadeUp() }));
    this.leaks.renderOrder = 10;
    this.leaks.frustumCulled = false;
    this.m.group.add(this.leaks);

    this.lamp = new THREE.PointLight(look.glow, 0, 6, 1.6);
    this.lamp.position.set(0, 1.1, 0.2);
    this.root.add(this.lamp);

    this.pillar = makePillar(look.glow);
    this.pillar.group.visible = false;
    scene.add(this.pillar.group);

    const party = ['#ffd36e', '#ffffff', '#ff86b6', '#8fd8ff', '#c9a6ff', '#fff2b0'];
    const eco = power.eco;
    this.pull = makePull(eco ? 110 : 260, [look.glow, '#ffffff', look.wood[0], look.gem]);
    this.embers = makeEmbers(eco ? 26 : 60, [look.glow, '#ffffff', look.gem]);
    this.pull.points.visible = this.embers.points.visible = false;
    scene.add(this.pull.points, this.embers.points);
    const bang = (s: Sparks) => {
      s.points.visible = false;
      scene.add(s.points);
      this.bangs.push({ s, t: -1 });
    };
    bang(makeBang(eco ? 220 : 520, party, { speed: 9.5, up: 0.05, size: 0.062, life: 2.1, g: 0.75 }));
    for (let i = 0; i < 3; i++) bang(makeBang(eco ? 60 : 130, party, { speed: 4.6, up: 0.1, size: 0.06, life: 1.1, g: 1.1 }));
    // dust of light along the floor when it lands
    bang(makeBang(eco ? 60 : 140, ['#ffffff', look.glow, look.wood[0]], { speed: 5.4, up: 0, flat: 0.12, size: 0.07, life: 0.9, g: 0.05 }));
    for (const x of this.waves) scene.add(x.mesh);

    this.makeChains();
    this.makeTreasure(eco);
  }

  /* ---------------- things with a weight ---------------- */

  private many(geo: THREE.BufferGeometry, mat: THREE.Material, n: number) {
    const mesh = new THREE.InstancedMesh(geo, mat, n);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.dummy.scale.setScalar(0);
    this.dummy.updateMatrix();
    for (let i = 0; i < n; i++) mesh.setMatrixAt(i, this.dummy.matrix);
    this.junk.push(() => {
      geo.dispose();
      mat.dispose();
      mesh.dispose();
    });
    return mesh;
  }
  private body(mesh: THREE.InstancedMesh, i: number, size: number, stays: boolean): Body {
    const b: Body = { mesh, i, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), w: new THREE.Vector3(), size, late: 0, age: 0, stays, state: 'off' };
    this.bodies.push(b);
    return b;
  }

  /** Two chains, crossed over the front and the lid. */
  private makeChains() {
    const look = this.m.look;
    const point = (a: number, side: number, out: THREE.Vector3) => {
      const c = Math.cos(a);
      const s = Math.sin(a);
      const n = s > 0 ? 2.7 : 7;
      const k = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), -1 / n);
      const y = 0.46 + s * k * (s > 0 ? 0.735 : 0.42);
      const x = y < 0.72 ? 0.58 * clamp((y - 0.38) / 0.34, -1, 1) : 0.58 - 0.38 * smooth(clamp((y - 0.72) / 0.42));
      return out.set(x * side, y, c * k * 0.59);
    };
    const A = new THREE.Vector3();
    const B = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    for (const side of [1, -1]) {
      // walk along the loop and put down a link every so often
      const path: THREE.Vector3[] = [];
      const FINE = 720;
      const total = Array.from({ length: FINE }, (_, i) => point((i / FINE) * TAU, side, A).distanceTo(point(((i + 1) / FINE) * TAU, side, B))).reduce((x, y) => x + y, 0);
      const N = Math.round(total / 0.104);
      let walked = 0;
      for (let i = 0; i < FINE && path.length < N; i++) {
        if (walked >= (path.length * total) / N) path.push(point((i / FINE) * TAU, side, new THREE.Vector3()));
        walked += point((i / FINE) * TAU, side, A).distanceTo(point(((i + 1) / FINE) * TAU, side, B));
      }
      const geo = new THREE.TorusGeometry(0.046, 0.0165, 7, 14).scale(1, 1.42, 1);
      const mesh = this.many(geo, new SoftMaterial({ color: this.rich ? '#e9eefc' : '#f6d27a', rough: 0.25, metal: 0.9, rim: 0.25 }), path.length);
      mesh.castShadow = true;
      const bodies = path.map((p, i) => {
        const b = this.body(mesh, i, 1, false);
        const next = path[(i + 1) % path.length];
        const prev = path[(i - 1 + path.length) % path.length];
        this.dummy.position.copy(p);
        this.dummy.quaternion.setFromUnitVectors(up, A.subVectors(next, prev).normalize());
        // every other link lies flat against the wood
        this.dummy.rotateY(Math.atan2(p.x, p.z) + (i % 2 ? PI / 2 : 0));
        this.dummy.scale.setScalar(1);
        this.dummy.updateMatrix();
        mesh.setMatrixAt(i, this.dummy.matrix);
        return b;
      });
      this.m.group.add(mesh);
      this.chains.push({ mesh, bodies });
    }
  }

  private makeTreasure(eco: boolean) {
    const { scene } = this;
    const add = (mesh: THREE.InstancedMesh, sizes: [number, number], stays: boolean) => {
      mesh.castShadow = !eco;
      mesh.visible = false;
      scene.add(mesh);
      for (let i = 0; i < mesh.count; i++) this.treasure.push(this.body(mesh, i, rnd(...sizes), stays));
    };
    add(this.many(new THREE.CylinderGeometry(0.082, 0.082, 0.026, 18), new SoftMaterial({ color: '#ffc93c', rough: 0.26, metal: 0.88, rim: 0.2 }), eco ? 34 : 84), [1.15, 0.8], true);
    const gems = this.many(new THREE.OctahedronGeometry(0.085), new SoftMaterial({ color: '#ffffff', rough: 0.12, rim: 0.4 }), eco ? 8 : 18);
    const stars = this.many(new THREE.ExtrudeGeometry(starShape(0.085, 0.039, 5), { depth: 0.022, bevelSize: 0.011, bevelThickness: 0.011, bevelSegments: 1 }), new SoftMaterial({ color: '#ffffff', rough: 0.3, rim: 0.3 }), eco ? 14 : 34);
    const pal = ['#ff5f9e', '#5ad1ff', '#9a7bff', '#6fe08f', '#ffd36e'].map((x) => new THREE.Color(x));
    for (const mesh of [gems, stars]) for (let i = 0; i < mesh.count; i++) mesh.setColorAt(i, pal[i % pal.length]);
    add(gems, [1.1, 0.7], true);
    add(stars, [1.2, 0.7], false);
  }

  /** Coins, gems and stars shoot up out of the chest. */
  gush(strength = 1, part = 1, over = 0.35) {
    for (const b of this.treasure) {
      if (Math.random() > part) continue;
      b.mesh.visible = true;
      b.state = 'fly';
      b.age = 0;
      b.late = Math.random() * over;
      const a = rnd(TAU);
      const s = rnd(1.5, 0.25);
      b.p.set(rnd(0.32, -0.32), 0.75, rnd(0.2, -0.15));
      b.v.set(Math.cos(a) * s, rnd(6.6, 3.8) * strength, Math.sin(a) * s * 0.75 + 0.75);
      b.r.set(rnd(TAU), rnd(TAU), rnd(TAU));
      b.w.set(rnd(14, -14), rnd(9, -9), rnd(14, -14));
    }
  }

  private physics(dt: number) {
    const dirty = new Set<THREE.InstancedMesh>();
    const d = this.dummy;
    for (const b of this.bodies) {
      if (b.state !== 'fly') continue;
      dirty.add(b.mesh);
      b.age += dt;
      const u = b.age - b.late;
      if (u <= 0) {
        d.scale.setScalar(0);
        d.position.copy(b.p);
      } else {
        b.v.y -= 11 * dt;
        b.p.addScaledVector(b.v, dt);
        b.r.addScaledVector(b.w, dt);
        // the chest itself is in the way: slide off towards the front
        if (b.p.y < 0.62 && Math.abs(b.p.x) < 0.86 && b.p.z > -0.6 && b.p.z < 0.66 && b.v.y < 0 && this.mode === 'open') {
          b.p.z = 0.68 + Math.random() * 0.1;
          b.v.z = Math.abs(b.v.z) + 0.5;
        }
        const low = b.mesh === this.treasure[0]?.mesh ? 0.004 : 0.05;
        if (b.p.y < low && b.v.y < 0) {
          b.p.y = low;
          if (b.v.y > -1.5) {
            if (b.stays) {
              b.state = 'rest';
              b.r.set(low < 0.01 ? rnd(0.12, -0.12) : 0.6, b.r.y, low < 0.01 ? rnd(0.12, -0.12) : 0.5);
            } else b.v.set(b.v.x * 0.6, 0, b.v.z * 0.6);
          } else {
            b.v.set(b.v.x * 0.62, -b.v.y * 0.4, b.v.z * 0.62);
            b.w.multiplyScalar(0.55);
          }
        }
        const melt = b.stays ? 1 : clamp((2.3 - u) * 2);
        if (melt <= 0) b.state = 'off';
        d.position.copy(b.p);
        d.rotation.set(b.r.x, b.r.y, b.r.z);
        d.scale.setScalar(b.size * clamp(u * 10) * melt);
      }
      d.updateMatrix();
      b.mesh.setMatrixAt(b.i, d.matrix);
    }
    for (const m of dirty) m.instanceMatrix.needsUpdate = true;
  }

  /* ---------------- what the director can ask for ---------------- */

  /** where the screen shows a point of the scene, as parts of its width and height */
  private onScreen(p: THREE.Vector3) {
    p.project(this.camera);
    return { x: p.x * 0.5 + 0.5, y: 0.5 - p.y * 0.5 };
  }
  mouth() {
    return this.onScreen(new THREE.Vector3(0, 0.85, 0));
  }
  middle() {
    return this.onScreen(new THREE.Vector3(0, this.root.position.y + 0.55, 0.3));
  }
  /** the point behind the cards, on the plane the chest stands on */
  private point(f: number, side = 0): THREE.Vector3 {
    this.aim(1);
    const v = new THREE.Vector3(side, 1 - f * 2, 0.5).unproject(this.camera).sub(this.camera.position).normalize();
    const k = -this.camera.position.z / v.z;
    return this.camera.position.clone().addScaledVector(v, k);
  }
  setCardAt(f: number) {
    this.cardAt = f;
  }

  private wave(at: [number, number, number], size: number, color: string, dur = 0.9) {
    const w = this.waves.reduce((a, b) => (b.t / b.dur > a.t / a.dur ? b : a));
    w.t = 0;
    w.dur = dur;
    w.mesh.visible = true;
    w.mesh.position.set(...at);
    w.mesh.rotation.x = -PI / 2;
    w.mesh.scale.setScalar(size);
    w.mesh.material.uniforms.uCol.value.copy(skyColor(color));
  }
  private bang(i: number, at: [number, number, number], tint?: string) {
    const b = this.bangs[i];
    b.t = 0;
    b.s.points.visible = true;
    b.s.u.uO.value.set(...at);
    b.s.u.uMix.value = tint ? 0.6 : 0;
    if (tint) b.s.u.uTint.value.copy(skyColor(tint));
  }
  private small() {
    let best = 1;
    for (let i = 1; i <= 3; i++) if (this.bangs[i].t < 0 || this.bangs[i].t > this.bangs[best].t) best = i;
    return best;
  }
  private ripple(x: number, y: number) {
    this.sky.u.uBoom.value = 0;
    this.sky.u.uBoomC.value.set(x, 1 - y);
  }

  /** A tap: 1 and 2 break a chain, 3 knocks the lid loose. */
  hit(n: number) {
    if (this.mode === 'drop') this.land();
    this.hits = n;
    this.kick = 0;
    this.kickAmp = 0.7 + n * 0.25;
    this.shake = Math.max(this.shake, 0.4 + n * 0.12);
    this.punch = 0.7 + n * 0.2;
    this.flare = 1;
    const c = this.m.look.glow;
    this.bang(this.small(), [0, 0.6, 0.5]);
    this.wave([0, 0, 0], 3.6 + n, c, 0.7);
    const at = this.middle();
    this.ripple(at.x, at.y);
    const chain = this.chains[n - 1];
    if (chain) this.breakChain(chain);
    else {
      this.lidV = 16;
      this.gush(0.8, 0.28, 0.08);
    }
    this.rayGoal = 0.12 + n * 0.1;
  }
  private breakChain(chain: { mesh: THREE.InstancedMesh; bodies: Body[] }) {
    if (chain.mesh.parent !== this.m.group) return;
    this.m.group.updateWorldMatrix(true, false);
    const M = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const e = new THREE.Euler();
    for (const b of chain.bodies) {
      chain.mesh.getMatrixAt(b.i, M);
      M.premultiply(this.m.group.matrixWorld).decompose(b.p, q, s);
      e.setFromQuaternion(q);
      b.r.set(e.x, e.y, e.z);
      b.v.set(b.p.x * rnd(5, 2.4) + rnd(0.6, -0.6), rnd(4.6, 1.6), b.p.z * rnd(4.4, 2) + rnd(1.4, 0.2));
      b.w.set(rnd(16, -16), rnd(16, -16), rnd(16, -16));
      b.age = 1; // no growing: they are there already
      b.late = 0;
      b.state = 'fly';
    }
    this.m.group.remove(chain.mesh);
    this.scene.add(chain.mesh);
  }

  /** It lifts off and spins itself warm, for so many seconds. */
  charge(seconds: number) {
    this.mode = 'charge';
    this.t = 0;
    this.chargeFor = seconds;
    this.pull.points.visible = true;
    Object.assign(this.goal, { zoom: 0.8, low: 0.1, roll: 0.1, tilt: 0.24 });
    this.speed = 1.3;
  }

  /** The bang. */
  burst(color: string, party: boolean) {
    this.mode = 'open';
    this.t = 0;
    for (const c of this.chains) this.breakChain(c);
    this.lidGoal = 1;
    this.lidV = 22;
    this.slow = 0.16;
    this.shake = 1;
    this.punch = -1.7;
    this.flare = 3;
    this.hushGoal = this.hushed = 0;
    this.beamGoal = 1;
    this.rayGoal = 0.5;
    this.warp = 1.25;
    this.warpGoal = 0.16;
    this.pull.points.visible = false;
    this.embers.points.visible = true;
    this.pillar.group.visible = true;
    this.pillar.u.uGrow.value = 0.02;
    this.tint(color, party);
    this.sky.u.uParty.value = party ? 0.85 : 0;
    this.bang(0, [0, 0.8, 0]);
    this.bang(4, [0, 0.06, 0]);
    this.wave([0, 0, 0], 8.5, color, 1.3);
    // for a moment the whole sky has the colour of the best thing in it
    this.skyTo = { a: skyColor(color).lerp(skyColor(this.home.a), 0.55), b: skyColor(this.home.b), c: skyColor(color) };
    const at = this.middle();
    this.ripple(at.x, at.y);
    this.gush(1.08);
    Object.assign(this.goal, { zoom: 1.05, low: 0.2, roll: 0, tilt: 0.33 });
    this.view.roll = -0.07;
    this.speed = 3.4;
  }
  private tint(color: string, party = false) {
    this.sky.u.uCore.value.copy(skyColor(color));
    this.pillar.u.uCol.value.copy(skyColor(color));
    this.pillar.u.uParty.value = party ? 0.8 : 0;
    this.embers.u.uTint.value.copy(skyColor(color));
    this.lamp.color.set(color);
    (this.m.glow.material as THREE.MeshBasicMaterial).color.set(color);
  }
  /** makes room for the cards: the chest goes down, the light goes behind them */
  present() {
    Object.assign(this.goal, { zoom: 1.02, low: 0.3, roll: 0, tilt: 0.3 });
    this.speed = 3;
  }
  /** the chest throws something out */
  toss(color: string, party = false) {
    this.kick = 0;
    this.kickAmp = 1;
    this.lidGoal = 1;
    this.lidV = Math.max(this.lidV, 7);
    this.flare = 1.4;
    this.shake = Math.max(this.shake, 0.25);
    this.hushGoal = 0;
    this.goal.zoom = Math.max(this.goal.zoom, 0.95);
    this.beamGoal = 0.8;
    this.tint(color, party);
    this.bang(this.small(), [0, 0.85, 0], color);
    this.wave([0, 0, 0], 4.5, color, 0.8);
  }
  /** the sky takes on the colours of what is on show; null = its own again */
  mood(colors: { a: string; b: string; c: string } | null, party = false) {
    const m = colors ?? this.home;
    this.skyTo = { a: skyColor(m.a), b: skyColor(m.b), c: skyColor(m.c) };
    this.partyGoal = party ? 0.7 : 0;
  }
  private partyGoal = 0;
  private falling = false;
  /** a card slams down: the sky ripples from there and the light turns around it */
  slam(strength: number) {
    this.focusGoal = 1;
    this.ripple(0.5, this.cardAt);
    this.punch = -strength;
    this.shake = Math.max(this.shake, strength * 0.4);
    this.rayGoal = 0.3 + strength * 0.42;
    this.warp = Math.max(this.warp, strength * 0.9);
  }
  rest() {
    this.focusGoal = 0;
    this.rayGoal = 0.34;
    this.beamGoal = 0.55;
  }
  /** something is still in there: the lid falls shut and everything goes dark */
  hush() {
    this.hushGoal = 1;
    this.lidGoal = 0;
    this.beamGoal = 0;
    this.rayGoal = 0.05;
    this.warpGoal = 0;
    this.tremble = 1;
    this.focusGoal = 0;
    Object.assign(this.goal, { zoom: 0.86, low: 0.16, tilt: 0.26 });
    this.speed = 2.2;
  }
  thump() {
    this.kick = 0;
    this.kickAmp = 1.5;
    this.lidV = 9;
    this.punch = 0.9;
    this.shake = Math.max(this.shake, 0.5);
    this.flare = 1;
    this.wave([0, 0, 0], 3.4, this.m.look.glow, 0.7);
    this.bang(this.small(), [0, 0.7, 0.4]);
  }

  /* ---------------- Duddley himself, for something to wear ---------------- */

  /** Builds him ahead of time, out of sight. */
  async bringCat(look: CatLook) {
    const { Cat } = await import('../cat/CatRig');
    if (this.gone || this.cat) return;
    const cat = new Cat(look, { lod: 'high' });
    cat.root.visible = false;
    this.cat = cat;
    this.scene.add(cat.root);
    stage.renderer?.compileAsync(this.scene, this.camera).catch(() => {});
  }
  /** Out of the chest, somersaults, and lands in the middle of the screen. */
  catOut(color: string) {
    const c = this.cat;
    if (!c) return false;
    const foot = this.point(this.cardAt + 0.155);
    const view = this.dist * this.goal.zoom * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * 2;
    c.root.visible = true;
    Object.assign(this.catAt, { t: 0, dur: 0.95, spins: 2, h: 0.9, down: false, size: Math.min(view * 0.155, view * 0.32 * (this.w / this.h)) });
    this.catAt.from.set(0, 0.7, 0);
    this.catAt.to.copy(foot).setZ(0.5);
    this.catSeat.visible = true;
    this.catSeat.position.copy(this.catAt.to);
    this.catSeat.material.color.set(color);
    return true;
  }
  /** Down again, into the chest: cats love a box. */
  catDown() {
    const c = this.cat;
    if (!c?.root.visible) return;
    Object.assign(this.catAt, { t: 0, dur: 0.75, spins: 1, h: 0.7, down: true });
    this.catAt.from.copy(c.root.position);
    this.catAt.to.set(0, 0.56, 0.04);
  }
  /** he lands on all that gold, and it flies up around him */
  private plop() {
    this.kick = 0;
    this.kickAmp = 1.3;
    this.flare = 0.9;
    this.gush(0.62, 0.5, 0.15);
    this.bang(this.small(), [0, 0.8, 0.1], this.m.look.glow);
    this.cat?.play('happy');
    sfx('chestLand');
  }
  catPlay(a: Parameters<Cat['play']>[0]) {
    this.cat?.play(a);
  }

  /** the end: everything lies on the table, the chest glows on */
  finale() {
    this.mood(null);
    this.focusGoal = 0;
    this.lidGoal = 1;
    this.hushGoal = 0;
    this.tremble = 0;
    this.beamGoal = 0.42;
    this.rayGoal = 0.42;
    this.warpGoal = 0.1;
    Object.assign(this.goal, { zoom: 1, low: 0.17, roll: 0, tilt: 0.33 });
    this.speed = 2.6;
    this.catDown();
  }
  /** Straight to the open chest, for whoever has seen it. */
  jump(color: string) {
    if (this.mode === 'open') return;
    this.root.position.y = 0;
    this.burst(color, false);
    this.slow = 1;
  }

  /* ---------------- every picture ---------------- */

  private land() {
    this.mode = 'wait';
    this.t = 0;
    this.kick = 0;
    this.kickAmp = 1.7;
    this.shake = 0.85;
    this.punch = 0.9;
    this.flare = 0.8;
    this.bang(4, [0, 0.05, 0]);
    this.wave([0, 0, 0], 6.5, this.m.look.glow, 1);
    const at = this.onScreen(new THREE.Vector3(0, 0, 0.4));
    this.ripple(at.x, at.y);
    this.events.onLand?.();
  }

  resize = (w: number, h: number) => {
    this.w = w;
    this.h = h;
    // the chest keeps its size in narrow and in low views
    const need = Math.max(1.34 / Math.min(1.25, w / Math.max(1, h)), 2.1);
    this.dist = need / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const px = (h * (stage.renderer?.getPixelRatio() ?? 1)) / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)));
    for (const s of [this.pull, this.embers, ...this.bangs.map((b) => b.s)]) s.u.uPx.value = px;
    this.sky.u.uA.value.set(w / h, 1);
    this.aim(0);
  };

  /** puts the camera in its place; at = 1: where it is heading, without the shaking */
  private aim(at: 0 | 1) {
    const v = at ? this.goal : this.view;
    const cam = this.camera;
    const d = this.dist * v.zoom * (at ? 1 : 1 - this.punch * 0.045);
    const s = at ? 0 : this.shake * this.shake;
    const n = (k: number) => Math.sin(this.T * (37 + k * 11) + k * 5) * 0.6 + Math.sin(this.T * (61 + k * 7) + k) * 0.4;
    cam.position.set(Math.sin(v.yaw) * d + n(1) * s * 0.16, 0.84 + d * v.tilt * 1.02 + n(2) * s * 0.14, Math.cos(v.yaw) * d * 0.95);
    cam.up.set(Math.sin(v.roll + n(3) * s * 0.035), Math.cos(v.roll), 0);
    cam.lookAt(n(4) * s * 0.1, 0.84 + n(5) * s * 0.1, 0);
    cam.setViewOffset(this.w, this.h, 0, -this.h * v.low, this.w, this.h);
    cam.updateMatrixWorld();
  }

  update = (raw: number, clock: number) => {
    this.events.onFrame?.(raw * 1000);
    // right after the bang time almost stands still
    this.slow = Math.min(1, this.slow + raw * (this.slow < 0.35 ? 0.42 : 2.4));
    const dt = raw * this.slow;
    this.t += dt;
    this.T += raw;
    this.kick += dt;
    const { root, m, sky } = this;
    const ease = (rate: number) => 1 - Math.exp(-rate * raw);

    let lift = 0;
    let turn = FACE;
    let charge = 0;
    let breath = 0;
    let warpIn = 0;
    if (this.mode === 'drop') {
      if (!this.falling) {
        this.falling = true;
        this.events.onFall?.();
      }
      const u = clamp(this.t / FALL);
      root.position.y = 7.4 * (1 - u * u);
      root.rotation.z = 0.5 * (1 - u);
      turn = FACE + (1 - u) * 1.4;
      root.scale.set(0.94, 1.1, 0.94);
      if (u >= 1) this.land();
    } else {
      // every blow squeezes it, and it swings back
      const k = Math.exp(-7 * this.kick) * Math.cos(this.kick * 21) * this.kickAmp;
      const wob = Math.exp(-5 * this.kick) * Math.sin(this.kick * 30) * this.kickAmp;
      let hop = 0;
      let jit = this.tremble * Math.sin(this.T * 47) * 0.022;
      if (this.mode === 'wait') {
        // waiting: breathes, and something inside wants out, more and more
        const every = 2.3 - this.hits * 0.55;
        const beat = this.t % every;
        hop = beat < 0.5 && this.t > every ? Math.sin((beat / 0.5) * PI) : 0;
        jit += (beat < 0.5 && this.t > every ? Math.sin(beat * 38) * 0.035 : 0) + this.hits * Math.sin(this.T * 52) * 0.006;
        this.lidGoal = hop * 0.04 + this.hits * 0.012 * (1 + Math.sin(this.T * 21));
      } else if (this.mode === 'charge') {
        const run = this.chargeFor - BREATH;
        const u = clamp(this.t / run);
        charge = u;
        breath = clamp((this.t - run) / BREATH);
        lift = 0.62 * smooth(clamp(u * 1.5)) + Math.sin(this.T * 9) * 0.03 * u;
        turn = FACE + TAU * 5 * u * u * u;
        jit += Math.sin(this.T * 63) * 0.035 * u * (1 - breath);
        this.lidGoal = 0.035 * u + 0.03 * u * Math.abs(Math.sin(this.T * 31)) * (1 - breath);
        this.shake = Math.max(this.shake, u * 0.42 * (1 - breath));
        this.hushGoal = 0.5 * u + 0.5 * breath;
        this.flare = Math.max(this.flare, u * 1.1 * (1 - breath));
        warpIn = u * (1 - breath);
        if (breath) {
          this.goal.zoom = 0.7;
          this.speed = 5;
        }
      }
      const drop = this.mode === 'open' ? clamp(1 - this.t / 0.09) * 0.62 : lift;
      root.position.y = drop + hop * 0.12 + Math.max(0, wob) * 0.06;
      root.rotation.z = jit + wob * 0.05;
      const breathe = this.mode === 'wait' ? Math.sin(clock * 2.2) * 0.012 : 0;
      const small = 1 - 0.2 * smooth(breath);
      root.scale.set((1 + k * 0.1 - breathe) * small, (1 - k * 0.16 + breathe) * small, (1 + k * 0.1 - breathe) * small);
    }
    m.group.rotation.y = turn;

    // the lid hangs on a spring
    const steps = Math.max(1, Math.ceil(dt / 0.012));
    for (let i = 0; i < steps; i++) {
      this.lidV += ((this.lidGoal - this.lid) * 190 - this.lidV * 9.5) * (dt / steps);
      this.lid += this.lidV * (dt / steps);
      if (this.lid < 0) {
        this.lid = 0;
        this.lidV *= -0.3;
      } else if (this.lid > 1.16) {
        this.lid = 1.16;
        this.lidV *= -0.35;
      }
    }
    m.setOpen(this.lid);
    this.flare = Math.max(0, this.flare - raw * 1.9);
    this.shake = Math.max(0, this.shake - raw * 1.25);
    this.punch *= Math.exp(-6 * raw);
    this.hushed += (this.hushGoal - this.hushed) * ease(6);

    const wait = this.mode === 'wait' ? this.hits * 0.16 : 0;
    const shut = 1 - clamp(this.lid * 1.6);
    this.leaks.material.opacity = clamp(wait * 0.55 + this.flare * 0.16 + charge * 0.42 + this.tremble * 0.14 * (1 + Math.sin(this.T * 9)), 0, 0.6) * (1 - breath) * (this.mode === 'open' ? shut : 1);
    this.leaks.scale.set(1 + charge * 0.7, 1 + charge * 0.35, 1 + charge * 0.7);
    this.leaks.visible = this.leaks.material.opacity > 0.01;
    this.lamp.intensity = (this.mode === 'open' ? 6 * this.lid + Math.sin(clock * 3) * 1.2 : wait * 9) + this.flare * 9 + charge * 14 * (1 - breath);

    // the signs on the floor
    const runes = this.mode === 'drop' ? 0 : clamp(0.16 + this.hits * 0.13 + charge * 0.6 + this.flare * 0.12) * (1 - breath * 0.9) * (1 - this.hushed * 0.5 * (this.mode === 'open' ? 1 : 0));
    this.signs.forEach((s, i) => {
      s.material.opacity += (runes * (i ? 0.8 : 0.62) - s.material.opacity) * ease(7);
      s.rotation.z += raw * (i ? -1 : 1) * (0.22 + this.hits * 0.2 + charge * charge * 5);
      const z = (i ? 2.35 : 3.1) * (1 + Math.sin(clock * 2 + i) * 0.012 + charge * 0.12 - breath * 0.5);
      s.scale.setScalar(z);
    });

    // light and sparks
    this.pull.u.uRun.value += raw * (0.35 + charge * 1.5);
    this.pull.u.uPull.value = charge * (1 - breath);
    this.pull.u.uO.value.y = 0.6 + lift;
    const beam = this.pillar.u;
    beam.uT.value = clock;
    beam.uOn.value += (this.beamGoal * (0.85 + this.flare * 0.25) - beam.uOn.value) * ease(this.beamGoal ? 7 : 12);
    beam.uGrow.value += ((this.beamGoal ? 1 : 0.4) - beam.uGrow.value) * ease(9);
    this.pillar.group.visible = beam.uOn.value > 0.01;
    this.pillar.group.scale.set(1 + this.flare * 0.24, 1, 1 + this.flare * 0.24);
    this.embers.u.uT.value = clock;
    this.embers.u.uOn.value = this.mode === 'open' ? 1 - this.hushed : 0;
    for (const b of this.bangs) {
      if (b.t < 0) continue;
      b.t += dt;
      b.s.u.uT.value = b.t;
      if (b.t > 2.6) {
        b.t = -1;
        b.s.points.visible = false;
      }
    }
    for (const w of this.waves) {
      if (!w.mesh.visible) continue;
      w.t += dt;
      const u = clamp(w.t / w.dur);
      w.mesh.material.uniforms.uP.value = 1 - Math.pow(1 - u, 2.4);
      if (u >= 1) w.mesh.visible = false;
    }
    this.physics(dt);

    // the camera
    const e = ease(this.speed);
    for (const k of Object.keys(this.view) as (keyof typeof this.view)[]) this.view[k] += (this.goal[k] - this.view[k]) * e;
    this.view.yaw = this.mode === 'open' ? Math.sin(clock * 0.45) * 0.05 * (1 - this.hushed) : this.view.yaw;
    this.aim(0);

    // the sky
    const u = sky.u;
    u.uT.value = clock;
    if (u.uBoom.value >= 0) u.uBoom.value += raw;
    this.focus += (this.focusGoal - this.focus) * ease(6);
    const c = this.middle();
    u.uC.value.set(c.x + (0.5 - c.x) * this.focus, 1 - (c.y + (this.cardAt - c.y) * this.focus));
    u.uRay.value += (this.rayGoal * (1 + this.flare * 0.4) * (1 - breath) - u.uRay.value) * ease(5);
    this.warp += (Math.max(this.warpGoal, 0) - this.warp) * ease(1.7);
    this.warpRun += raw * (this.mode === 'charge' ? -(0.4 + charge * 5) : 0.35 + this.warp * 4.4);
    u.uRun.value = this.warpRun;
    u.uWarp.value = Math.max(this.warp, warpIn * 0.85);
    u.uSwirl.value += (charge * 1.5 * (1 - breath) - u.uSwirl.value) * ease(5);
    u.uHush.value = this.hushed;
    u.uGlow.value += (0.3 + this.flare * 0.45 + charge * 0.8 * (1 - breath) + this.beamGoal * 0.35 - u.uGlow.value) * ease(9);
    u.uParty.value += (this.partyGoal - u.uParty.value) * ease(this.partyGoal ? 5 : 0.9);
    u.uIn.value.lerp(this.skyTo.a, ease(5));
    u.uOut.value.lerp(this.skyTo.b, ease(5));
    u.uHot.value.lerp(this.skyTo.c, ease(6));

    this.moveCat(raw, clock);
  };

  private moveCat(dt: number, clock: number) {
    const { cat, catAt: a, catSeat: seat } = this;
    if (!cat?.root.visible) return;
    cat.update(dt);
    if (a.t >= 0) {
      const was = a.t < a.dur;
      a.t += dt;
      const u = clamp(a.t / a.dur);
      const e = 1 - Math.pow(1 - u, 2.2);
      cat.root.position.lerpVectors(a.from, a.to, a.down ? u * u : e);
      cat.root.position.y += Math.sin(u * PI) * a.h * (a.down ? 0.5 : 0.35);
      const land = a.t - a.dur;
      const sq = land > 0 ? Math.exp(-9 * land) * Math.cos(land * 24) * 0.2 : 0;
      const grow = a.down ? a.size + (0.5 - a.size) * u : a.size * clamp(u * 1.7);
      cat.root.scale.set(grow * (1 + sq), grow * (1 - sq), grow * (1 + sq));
      cat.root.rotation.y = (1 - e) * TAU * a.spins * (a.down ? -1 : 1) + (a.down ? FACE * 0.5 * u : 0);
      if (was && u >= 1) {
        if (a.down) this.plop();
        else this.events.onCat?.();
      }
      if (land > 1.2) a.t = -1;
    } else if (!a.down) cat.root.rotation.y = Math.sin(clock * 0.9) * 0.3;
    seat.material.opacity += ((a.down ? 0 : 0.85) - seat.material.opacity) * (1 - Math.exp(-6 * dt));
    seat.scale.setScalar(a.size * 2.5 * (1 + Math.sin(clock * 3) * 0.03));
    seat.rotation.z += dt * 0.6;
    seat.position.y = a.down ? seat.position.y : a.to.y - 0.02;
    seat.visible = seat.material.opacity > 0.01;
  }

  private gone = false;
  dispose() {
    this.gone = true;
    this.cat?.dispose();
    this.m.dispose();
    this.junk.forEach((f) => f());
    for (const s of [this.pull, this.embers, ...this.bangs.map((b) => b.s)]) {
      s.points.geometry.dispose();
      s.points.material.dispose();
    }
    const loose: THREE.Object3D[] = [this.sky.mesh, this.pillar.group, this.floor, this.leaks, this.catSeat, ...this.signs, ...this.waves.map((w) => w.mesh)];
    for (const o of loose)
      o.traverse((x) => {
        const mesh = x as THREE.Mesh;
        mesh.geometry?.dispose();
        (mesh.material as THREE.Material | undefined)?.dispose();
      });
    this.lights.key.shadow.dispose();
  }
}
