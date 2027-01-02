/** Dudley Golf: one course, from the first look around to the ball in the basket. */
import * as THREE from 'three';
import { Cat, type CatLook } from '../../cat/CatRig';
import { haptic, sfx } from '../../core/feedback';
import { stir } from '../../core/rest';
import { clamp, damp, easeInOutCubic, lerp, prefersReducedMotion } from '../../core/util';
import { disposeObject } from '../../three/builder';
import { useEnv } from '../../three/env';
import { Sparkles } from '../../three/sparkles';
import { dreamyLights, shadowMapSize, stage, type StageHandle } from '../../three/stage';
import { COURSES } from './courses';
import { BALL, DT, build, ends, newBall, shoot, step, type Ball, type Bump, type Course } from './physics';
import { canvas, texture } from './kit';
import type { Theme } from './theme';
import { THEMES } from './themes';
import { makeBall, makePaw, makeWorld, type World } from './world';

export interface GolfSnap {
  phase: 'intro' | 'aim' | 'roll' | 'in' | 'done';
  strokes: number;
  fish: boolean;
  /** (with a place: it jumps out of the ball) */
  word: { text: string; id: number; at?: { x: number; y: number } } | null;
  /** where the ball is on the screen, and how hard the paw pulls (0: not) */
  pull: number;
}
export interface GolfResult {
  strokes: number;
  fish: boolean;
  /** from the first moment he could hit */
  timeMs: number;
}

/** this many pixels back is as hard as he can */
const REACH = 150;
const DEAD = 14;
const DOTS = 22;
const THREAD = 2400;
/** how many pictures the tail of light behind a fast ball remembers */
const TAIL = 26;
const STRIKE = 0.042;
const POW = ['Pow!', 'Whack!', 'Smash!', 'Boom!'];
const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const m4 = new THREE.Matrix4();
const q4 = new THREE.Quaternion();
const col = new THREE.Color();
const SOFT = new THREE.Color('#ffffff');
const MID = new THREE.Color('#ffe14d');
const HARD = new THREE.Color('#ff3b6b');

export class GolfGame {
  readonly course: Course;
  ball: Ball;
  private snap: GolfSnap = { phase: 'intro', strokes: 0, fish: false, word: null, pull: 0 };
  private subs = new Set<() => void>();
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(34, 1, 0.5, 80);
  private handle: StageHandle;
  private world: World;
  private cat: Cat;
  private fx: Sparkles;
  private ballMesh: THREE.Mesh;
  private ballHolder = new THREE.Group();
  /** turns with the way it is pressed or stretched, and back again inside */
  private bend = new THREE.Group();
  private unbend = new THREE.Group();
  private tail!: THREE.Mesh;
  private tailAt: [x: number, y: number, z: number, power: number][] = [];
  private stretch = 0;
  private way = 0;
  private flash!: THREE.Sprite;
  private flashT = 1;
  private waves: { mesh: THREE.Mesh; t: number; size: number; time: number }[] = [];
  /** the whole world holds its breath for a moment */
  private stop = 0;
  /** the camera gets a push along with the ball */
  private punch = { t: 9, x: 0, z: 0, a: 0 };
  private theme: Theme;
  private paw: THREE.Group;
  private dots: THREE.InstancedMesh;
  /** a dark edge around them: white on snow is hard to see */
  private dotEdge: THREE.InstancedMesh;
  private ring: THREE.Mesh;
  private ringMat: THREE.MeshBasicMaterial;
  private halo: THREE.Mesh;
  private thread: THREE.BufferGeometry;
  private threadN = 0;
  private threadAt = new THREE.Vector3();
  private acc = 0;
  private t = 0;
  private from: [number, number];
  private aim: { id: number; x: number; y: number; pull: number; angle: number; on: boolean } | null = null;
  private swing: { t: number; pull: number; angle: number; hit: boolean } | null = null;
  private tick = 0;
  /** the view over the whole course */
  private target = new THREE.Vector3();
  private dist = 20;
  /** where the view is going to: it glides there */
  private goal = { at: new THREE.Vector3(), dist: 20 };
  private introT = 0;
  private closeup = 0;
  private follow = new THREE.Vector3();
  private squash = { n: new THREE.Vector3(1, 0, 0), a: 0, t: 1 };
  private springs: number[];
  private knocks: number[];
  private pops: number[];
  private leaps: number[];
  /** pins on their way through the air */
  private flying: { o: THREE.Object3D; v: THREE.Vector3; w: THREE.Vector3; t: number }[] = [];
  /** the gate: 0 is closed, 1 open */
  private gateT = 0;
  private fishT = -1;
  private flagUp = 0;
  private late: { at: number; f: () => void }[] = [];
  private quiet = new Map<string, number>();
  private shake = 0;
  private near = 9;
  private calmMotion = prefersReducedMotion();
  private paused = false;
  /** seconds of play */
  private clock = 0;
  private gone = false;
  private area = { top: 90, bottom: 84 };
  private size = { w: 390, h: 844 };
  readonly def;

  constructor(
    private host: HTMLElement,
    readonly n: number,
    look: CatLook,
    private onDone: (r: GolfResult) => void,
    skipIntro = false,
  ) {
    this.def = COURSES[n];
    this.course = build(this.def);
    this.ball = newBall(this.course);
    this.from = [...this.def.tee];
    const style = (this.theme = THEMES[n]);
    const { scene } = this;
    scene.background = new THREE.Color(style.sky.horizon);
    useEnv(scene, style.light.env);
    const { box } = this.course;
    const mid = new THREE.Vector3((box.x0 + box.x1) / 2, 0, (box.z0 + box.z1) / 2);
    const lights = dreamyLights({ shadow: true, shadowSize: shadowMapSize(2048), area: 8 });
    lights.group.position.copy(mid);
    scene.add(lights.group);
    lights.key.target.position.set(0, 0, 0);
    lights.group.add(lights.key.target);
    const L = style.light;
    lights.key.position.set(...(L.from ?? [-5.5, 11, 4.5]));
    lights.key.color.set(L.key);
    lights.key.intensity = L.power;
    lights.hemi.color.set(L.up);
    lights.hemi.groundColor.set(L.down);
    lights.hemi.intensity = L.soft;
    if (L.fill) lights.fill.color.set(L.fill);
    if (L.rim) lights.rim.color.set(L.rim);
    this.world = makeWorld(this.course, style, n + 1);
    scene.add(this.world.group);
    this.springs = this.world.buttons.map(() => 1);
    this.knocks = this.world.spools.map(() => 1);
    this.pops = this.world.outs.map(() => 1);
    this.leaps = this.world.jumps.map(() => 1);

    this.cat = new Cat(look, { lod: 'high' });
    this.cat.root.position.set(this.def.cat[0], 0.06, this.def.cat[1]);
    this.cat.root.scale.setScalar(0.86);
    this.cat.root.rotation.y = Math.atan2(mid.x - this.def.cat[0], mid.z + 3 - this.def.cat[1]) * 0.5;
    this.cat.setPose('sit', 0);
    scene.add(this.cat.root);

    this.ballMesh = makeBall(BALL, style.ball);
    this.ballHolder.add(this.bend.add(this.unbend.add(this.ballMesh)));
    scene.add(this.ballHolder);
    this.paw = makePaw();
    this.paw.visible = false;
    scene.add(this.paw);
    this.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), DOTS);
    this.dots.frustumCulled = false;
    this.dots.count = 0;
    for (let i = 0; i < DOTS; i++) this.dots.setColorAt(i, SOFT);
    this.dotEdge = new THREE.InstancedMesh(new THREE.SphereGeometry(0.108, 12, 8), new THREE.MeshBasicMaterial({ toneMapped: false, color: '#4b2170', side: THREE.BackSide }), DOTS);
    this.dotEdge.instanceMatrix = this.dots.instanceMatrix;
    this.dotEdge.frustumCulled = false;
    this.dotEdge.count = 0;
    scene.add(this.dots, this.dotEdge);
    this.ringMat = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, depthWrite: false, depthTest: false, opacity: 0.9 });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), this.ringMat);
    this.halo = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, depthWrite: false, color: '#ffffff' }));
    for (const r of [this.ring, this.halo]) {
      r.rotation.x = -Math.PI / 2;
      r.visible = false;
      r.renderOrder = 3;
      scene.add(r);
    }
    // a hard hit: a flash, rings over the ground, and a tail of light
    const [fc, fg] = canvas(192, 192);
    fg.translate(96, 96);
    for (const [k, c] of [[1, '#ffd23d'], [0.72, '#ffffff']] as const) {
      fg.fillStyle = c;
      fg.beginPath();
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const q = (i % 2 ? 42 : i % 4 ? 72 : 94) * k;
        fg.lineTo(Math.cos(a) * q, Math.sin(a) * q);
      }
      fg.fill();
    }
    this.flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture(fc, false), transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    this.flash.renderOrder = 6;
    this.flash.visible = false;
    scene.add(this.flash);
    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TAIL * 6), 3).setUsage(THREE.DynamicDrawUsage));
    tg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TAIL * 8), 4).setUsage(THREE.DynamicDrawUsage));
    const ti: number[] = [];
    for (let i = 0; i + 1 < TAIL; i++) ti.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    tg.setIndex(ti);
    this.tail = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, depthWrite: false, toneMapped: false }));
    this.tail.frustumCulled = false;
    this.tail.renderOrder = 2;
    this.tail.visible = false;
    scene.add(this.tail);
    for (let i = 0; i < 3; i++) {
      const mesh = new THREE.Mesh(new THREE.RingGeometry(0.78, 1, 56), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, transparent: true, depthWrite: false }));
      mesh.rotation.x = -Math.PI / 2;
      mesh.renderOrder = 3;
      mesh.visible = false;
      scene.add(mesh);
      this.waves.push({ mesh, t: 1, size: 1, time: 0.4 });
    }
    // the thread he leaves behind
    this.thread = new THREE.BufferGeometry();
    this.thread.setAttribute('position', new THREE.BufferAttribute(new Float32Array(THREAD * 6), 3).setUsage(THREE.DynamicDrawUsage));
    this.thread.setAttribute('color', new THREE.BufferAttribute(new Float32Array(THREAD * 6), 3).setUsage(THREE.DynamicDrawUsage));
    const idx: number[] = [];
    for (let i = 0; i + 1 < THREAD; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    this.thread.setIndex(idx);
    this.thread.setDrawRange(0, 0);
    const line = new THREE.Mesh(this.thread, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    line.frustumCulled = false;
    scene.add(line);
    this.fx = new Sparkles(scene, ['heart', 'feather']);
    this.place();
    this.stitch(true);

    if (skipIntro || this.calmMotion) {
      this.introT = 1;
      this.snap.phase = 'aim';
    }
    this.handle = stage.attach(host, { scene, camera: this.camera, update: (dt, t) => this.update(dt, t), resize: (w, h) => this.resize(w, h), maxPixelRatio: 2, warmUp: true });
    host.addEventListener('pointerdown', this.down);
    window.addEventListener('pointermove', this.move);
    window.addEventListener('pointerup', this.up);
    window.addEventListener('pointercancel', this.cancel);
    window.addEventListener('blur', this.cancel);
  }

  /* ---------------- outside ---------------- */

  subscribe = (f: () => void) => {
    this.subs.add(f);
    return () => void this.subs.delete(f);
  };
  getSnapshot = () => this.snap;
  private set(p: Partial<GolfSnap>) {
    this.snap = { ...this.snap, ...p };
    this.subs.forEach((f) => f());
  }
  setPaused(p: boolean) {
    this.paused = p;
    if (p) this.cancel();
  }
  setArea(top: number, bottom: number, glide = false) {
    if (this.area.top === top && this.area.bottom === bottom) return;
    this.area = { top, bottom };
    this.fit(glide);
  }
  /** where the ball is, in pixels */
  spot() {
    v1.copy(this.ballHolder.position).project(this.camera);
    return { x: (v1.x * 0.5 + 0.5) * this.size.w, y: (-v1.y * 0.5 + 0.5) * this.size.h };
  }
  dispose() {
    if (this.gone) return;
    this.gone = true;
    this.host.removeEventListener('pointerdown', this.down);
    window.removeEventListener('pointermove', this.move);
    window.removeEventListener('pointerup', this.up);
    window.removeEventListener('pointercancel', this.cancel);
    window.removeEventListener('blur', this.cancel);
    stage.detach(this.handle);
    this.fx.clear();
    this.cat.dispose();
    this.scene.remove(this.cat.root);
    disposeObject(this.scene);
  }

  /* ---------------- the camera ---------------- */

  private tilt = (52 * Math.PI) / 180;
  private look(target: THREE.Vector3, dist: number, tilt = this.tilt, turn = 0) {
    const c = this.camera;
    c.position.set(target.x + Math.sin(turn) * Math.cos(tilt) * dist, target.y + Math.sin(tilt) * dist, target.z + Math.cos(turn) * Math.cos(tilt) * dist);
    c.lookAt(target);
  }
  private resize(w: number, h: number) {
    this.size = { w, h };
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.fit();
  }
  /** so far away that the whole course and Dudley are between the buttons */
  private fit(glide = false) {
    const { w, h } = this.size;
    if (!this.course || w < 10) return;
    const pts: THREE.Vector3[] = [];
    for (const l of this.course.loops) l.forEach((p, i) => i % 3 === 0 && pts.push(new THREE.Vector3(p.x - p.nx * 0.28, this.course.height(p.x, p.z), p.z - p.nz * 0.28)));
    const [cx, cz] = this.def.cat;
    for (const s of [-0.75, 0.75]) pts.push(new THREE.Vector3(cx + s, 1.15, cz), new THREE.Vector3(cx + s * 0.6, 2.1, cz));
    const side = Math.min(14, w * 0.03);
    const x0 = -1 + (side / w) * 2;
    const x1 = -x0;
    const y1 = 1 - (this.area.top / h) * 2;
    const y0 = -1 + (this.area.bottom / h) * 2;
    const { x0: a, x1: b, z0, z1 } = this.course.box;
    const was = { at: this.target.clone(), dist: this.dist };
    this.target.set((a + b) / 2, 0, (z0 + z1) / 2);
    this.dist = 20;
    const c = this.camera;
    for (let n = 0; n < 24; n++) {
      this.look(this.target, this.dist);
      c.updateMatrixWorld();
      let l = 9;
      let r = -9;
      let d = 9;
      let u = -9;
      for (const p of pts) {
        v1.copy(p).project(c);
        l = Math.min(l, v1.x);
        r = Math.max(r, v1.x);
        d = Math.min(d, v1.y);
        u = Math.max(u, v1.y);
      }
      const k = Math.max((r - l) / (x1 - x0), (u - d) / (y1 - y0));
      const half = Math.tan((c.fov * Math.PI) / 360) * this.dist;
      this.target.x += ((l + r) / 2 - (x0 + x1) / 2) * half * c.aspect;
      this.target.z -= (((d + u) / 2 - (y0 + y1) / 2) * half) / Math.sin(this.tilt);
      this.dist *= 1 + (k - 1) * 0.8;
    }
    // room left over (a wide course on a tall phone): then the big thing behind it comes into sight
    const hero = this.theme.hero;
    if (hero) {
      this.look(this.target, this.dist);
      c.updateMatrixWorld();
      let d = 9;
      for (const p of pts) d = Math.min(d, v1.copy(p).project(c).y);
      const top = v1.set(...hero).project(c).y;
      const down = clamp(Math.min(top - y1, d - y0), 0, 1);
      this.target.z -= (down * Math.tan((c.fov * Math.PI) / 360) * this.dist) / Math.sin(this.tilt);
    }
    this.goal = { at: this.target.clone(), dist: this.dist };
    if (glide) {
      this.target.copy(was.at);
      this.dist = was.dist;
    }
    if (this.handle) this.handle.dirty = true;
  }

  /* ---------------- aiming ---------------- */

  private down = (e: PointerEvent) => {
    if (this.paused || this.aim || (e.pointerType === 'mouse' && e.button)) return;
    if (this.snap.phase === 'intro') {
      this.introT = Math.max(this.introT, 0.985);
      return;
    }
    if (this.snap.phase !== 'aim') return;
    this.aim = { id: e.pointerId, x: e.clientX, y: e.clientY, pull: 0, angle: Math.PI / 2, on: false };
  };
  private move = (e: PointerEvent) => {
    const a = this.aim;
    if (!a || a.id !== e.pointerId) return;
    const dx = a.x - e.clientX;
    const dy = a.y - e.clientY;
    const far = Math.hypot(dx, dy);
    const reach = Math.min(REACH, this.size.h * 0.2);
    a.pull = clamp((far - DEAD) / (reach - DEAD), 0, 1);
    a.on = far > DEAD;
    if (far > 4) {
      // the same way on the cloth as on the glass
      const s = this.spot();
      const r = this.host.getBoundingClientRect();
      const sx = r.width / this.size.w || 1;
      const p = this.ground(s.x + dx / sx / 4, s.y + dy / sx / 4);
      const o = this.ground(s.x, s.y);
      a.angle = Math.atan2(-(p.z - o.z), p.x - o.x);
    }
    const tick = a.on ? Math.ceil(a.pull * 10) : 0;
    if (tick !== this.tick) {
      if (tick > this.tick || tick === 0) {
        haptic(tick === 10 ? 'medium' : 'soft');
        sfx('tick', { pitch: 0.8 + tick * 0.07, gain: 0.5 });
      }
      this.tick = tick;
    }
    if (Math.abs(this.snap.pull - (a.on ? Math.max(0.01, a.pull) : 0)) > 0.02 || !a.on) this.set({ pull: a.on ? Math.max(0.01, a.pull) : 0 });
  };
  private ground(x: number, y: number) {
    v1.set((x / this.size.w) * 2 - 1, -(y / this.size.h) * 2 + 1, 0.5).unproject(this.camera);
    const c = this.camera.position;
    v1.sub(c);
    const t = (this.ballHolder.position.y - c.y) / v1.y;
    return { x: c.x + v1.x * t, z: c.z + v1.z * t };
  }
  private up = (e: PointerEvent) => {
    const a = this.aim;
    if (!a || a.id !== e.pointerId) return;
    this.aim = null;
    this.tick = 0;
    if (!a.on || this.snap.phase !== 'aim') return void this.set({ pull: 0 });
    this.hit(a.angle, a.pull);
  };
  private cancel = () => {
    this.aim = null;
    this.tick = 0;
    if (this.snap.pull) this.set({ pull: 0 });
  };
  /** the paw comes down */
  hit(angle: number, pull: number) {
    if (this.snap.phase !== 'aim') return;
    this.swing = { t: 0, pull, angle, hit: false };
    this.from = [this.ball.x, this.ball.z];
    this.near = 9;
    this.set({ phase: 'roll', strokes: this.snap.strokes + 1, pull: 0, word: null });
    sfx('pawSwipe', { pitch: 1.15 - pull * 0.3, gain: 0.6 + pull * 0.6 });
    stir();
  }
  /** a ring that runs over the ground */
  private wave(x: number, y: number, z: number, size: number, time: number, color = '#ffffff') {
    const w = this.waves.reduce((a, b) => (b.t > a.t ? b : a));
    w.mesh.position.set(x, y + 0.035, z);
    (w.mesh.material as THREE.MeshBasicMaterial).color.set(color);
    w.t = 0;
    w.size = size;
    w.time = time;
  }
  private bang(at: THREE.Vector3, size: number) {
    this.flash.position.copy(at);
    this.flash.userData.size = size;
    (this.flash.material as THREE.SpriteMaterial).rotation = Math.random() * 3;
    this.flashT = 0;
  }
  /** the moment the paw touches the ball */
  private contact(s: { angle: number; pull: number }) {
    const { ball } = this;
    const p = s.pull;
    const [cx, cz] = [Math.cos(s.angle), -Math.sin(s.angle)];
    this.stitch(true);
    shoot(this.course, ball, s.angle, p);
    sfx('golfHit', { pitch: p, gain: 0.75 + p * 0.35 });
    haptic(p > 0.8 ? 'slam' : p > 0.4 ? 'medium' : 'light');
    this.stop = (this.calmMotion ? 0.3 : 1) * (0.022 + p * p * 0.075);
    this.squash.n.set(cx, 0, cz);
    this.squash.a = 0.18 + p * 0.38;
    this.squash.t = 0;
    const y = ball.y;
    v2.set(this.from[0] - cx * BALL, y + BALL, this.from[1] - cz * BALL);
    this.bang(v2, 0.65 + p * 1.55);
    this.wave(this.from[0], y, this.from[1], 0.6 + p * 1.7, 0.3 + p * 0.16);
    if (p > 0.55) this.wave(this.from[0], y, this.from[1], 0.4 + p * 0.9, 0.5, this.theme.dust);
    // dust flies out at the back
    v2.y = y + 0.1;
    this.fx.burst('puff', v2, { n: 5 + Math.round(p * 15), color: this.theme.dust, size: 0.16 + p * 0.13, speed: 0.7 + p * 2, up: 0.5 + p * 0.9, life: 0.4 + p * 0.3, spread: 0.15, gravity: 0.9 });
    if (p > 0.55) this.fx.burst('star', v2, { n: Math.round(p * 12), colors: ['#ffffff', '#ffe46b'], size: 0.16, speed: 2.8 * p, up: 1.8, life: 0.45, spread: 0.1 });
    if (!this.calmMotion) {
      this.punch = { t: 0, x: cx, z: cz, a: p * p };
      this.shake = p * p * 0.75;
    }
    if (p > 0.9) {
      const at = this.spot();
      this.say(POW[Math.floor(Math.random() * POW.length)], { x: clamp(at.x, 90, this.size.w - 90), y: at.y - 74 });
      this.after(0.25, () => !this.cat.isJumping && this.snap.phase === 'roll' && this.cat.play('surprised'));
    }
  }

  /* ---------------- what happens ---------------- */

  private after(s: number, f: () => void) {
    this.late.push({ at: this.t + s, f });
  }
  private wordId = 0;
  private say(text: string, at?: { x: number; y: number }) {
    this.set({ word: { text, id: ++this.wordId, at } });
  }
  /** not the same sound twenty times in a row */
  private sound(name: Parameters<typeof sfx>[0], o: { pitch?: number; gain?: number } = {}, gap = 0.05) {
    if ((this.quiet.get(name) ?? -9) > this.t - gap) return;
    this.quiet.set(name, this.t);
    sfx(name, o);
  }
  private heard = (what: Bump, hard: number, i: number, nx: number, nz: number) => {
    const b = this.ball;
    const at = v2.set(b.x - nx * BALL, b.y + BALL, b.z - nz * BALL);
    const dent = (a: number) => {
      if (nx || nz) this.squash.n.set(nx, 0, nz);
      else this.squash.n.set(0, 1, 0);
      this.squash.a = a;
      this.squash.t = 0;
    };
    switch (what) {
      case 'wall':
        if (hard < 0.5) break;
        this.sound('golfWall', { pitch: clamp(hard / 11, 0.05, 1), gain: this.theme.wall }, 0.07);
        if (hard > 1.5) this.fx.burst('puff', at, { n: Math.min(10, Math.round(hard)), color: this.theme.dust, size: 0.13 + hard * 0.008, speed: 0.5 + hard * 0.12, up: 0.7, life: 0.45, spread: 0.1, gravity: 0.5 });
        if (hard > 2.5) haptic(hard > 7 ? 'medium' : 'light');
        if (hard > 6) {
          this.fx.burst('star', at, { n: Math.round(hard * 0.8), colors: ['#ffffff', '#ffe46b'], size: 0.15, speed: 2, up: 1.6, life: 0.4, spread: 0.1 });
          this.bang(at, hard * 0.085);
          if (!this.calmMotion) {
            this.stop = Math.max(this.stop, 0.018 + hard * 0.0016);
            this.shake = Math.max(this.shake, hard * 0.035);
          }
        }
        dent(clamp(hard / 14, 0.05, 0.46));
        break;
      case 'button':
        this.springs[i] = 0;
        this.theme.hit?.('button', i);
        this.bang(at, 0.85);
        this.wave(b.x - nx * 0.5, b.y, b.z - nz * 0.5, 1.25, 0.35);
        if (!this.calmMotion) {
          this.stop = Math.max(this.stop, 0.028);
          this.shake = Math.max(this.shake, 0.22);
        }
        this.sound('djSpring', { pitch: 0.95 + i * 0.07, gain: 0.9 });
        haptic('medium');
        this.fx.burst('star', at, { n: 8, color: '#fff2a6', size: 0.17, speed: 1.5, up: 1.5, life: 0.5, spread: 0.1 });
        dent(0.4);
        if (!this.cat.isJumping) this.cat.play('nod');
        break;
      case 'spool':
        this.knocks[i] = 0;
        this.sound('homeKnock', { pitch: 1.1, gain: clamp(hard / 5, 0.2, 1) });
        this.sound('golfWall', { pitch: clamp(hard / 11, 0.05, 1), gain: this.theme.wall }, 0.07);
        if (hard > 5) this.bang(at, hard * 0.08);
        dent(0.2);
        break;
      case 'mover':
        this.sound('homeKnock', { pitch: 1.5, gain: clamp(hard / 4, 0.3, 1) }, 0.12);
        if (hard > 1.5) haptic('light');
        dent(0.2);
        break;
      case 'land':
        this.sound('djLand', { gain: clamp(hard / 5, 0.25, 0.9) }, 0.1);
        this.fx.burst('puff', at, { n: 7, color: '#ffffff', size: 0.17, speed: 0.9, up: 0.5, life: 0.5, spread: 0.2, gravity: 0.3 });
        haptic('light');
        dent(clamp(hard / 9, 0.1, 0.45));
        break;
      case 'fish':
        this.fishT = 0;
        this.set({ fish: true });
        sfx('djBigStar');
        haptic('success');
        this.fx.burst('star', at, { n: 18, colors: ['#ffe27a', '#fff6cf', '#ffb52e'], size: 0.22, speed: 1.7, up: 2.2, life: 0.9, spread: 0.3 });
        this.cat.play('happy');
        this.say('Golden fish!');
        break;
      case 'ribbon':
        this.sound('djWhee', { pitch: 1.1, gain: 0.7 }, 1.2);
        if (Math.random() < 0.08) this.fx.burst('dot', at, { n: 2, color: '#ffd9ec', size: 0.1, speed: 0.3, up: 0.6, life: 0.4, spread: 0.2 });
        break;
      case 'pin': {
        const o = this.world.pins[i];
        const [vx, vz] = [b.vx * 0.42 - nx * hard * 0.3, b.vz * 0.42 - nz * hard * 0.3];
        this.flying.push({ o, v: new THREE.Vector3(vx, 2.2 + hard * 0.24 + Math.random(), vz), w: new THREE.Vector3(vz * 2.4, (Math.random() - 0.5) * 6, -vx * 2.4), t: 0 });
        this.sound('homeKnock', { pitch: 1.35 + (i % 5) * 0.12, gain: clamp(hard / 7, 0.35, 1) }, 0.02);
        this.sound('golfWall', { pitch: 0.7, gain: 0.6 }, 0.06);
        this.fx.burst('puff', at, { n: 4, color: this.theme.dust, size: 0.16, speed: 0.9, up: 0.9, life: 0.4, spread: 0.15, gravity: 0.5 });
        if (hard > 4) this.bang(at, 0.5 + hard * 0.05);
        if (!this.calmMotion) this.shake = Math.max(this.shake, 0.12 + hard * 0.02);
        haptic('light');
        dent(0.22);
        if (b.gone === 2 ** this.def.pins!.length - 1 && this.theme.cheer) {
          const word = this.theme.cheer;
          this.after(0.25, () => {
            if (this.snap.phase !== 'roll') return;
            this.say(word);
            sfx('djPurrfect');
            haptic('success');
            this.cat.play('victory');
            this.fx.burst('confetti', v1.set(o.position.x, 1, o.position.z), { n: 46, size: 0.17, speed: 2, up: 4.6, life: 1.5, spread: 0.6, gravity: 5 });
          });
        }
        break;
      }
      case 'jump':
        this.leaps[i] = 0;
        this.stitch(false, true);
        this.sound('djSpring', { pitch: 0.8 + i * 0.12, gain: 1 });
        this.sound('djWhee', { pitch: 1.05 + i * 0.1, gain: 0.8 }, 0.4);
        haptic('medium');
        this.wave(b.x, b.y, b.z, 1.5, 0.4);
        this.fx.burst('star', at, { n: 12, colors: ['#ffffff', '#ffe46b'], size: 0.18, speed: 1.6, up: 2.2, life: 0.55, spread: 0.2 });
        dent(0.5);
        if (!this.cat.isJumping) this.cat.play('happy');
        break;
      case 'key':
        this.sound('homeLampOn', { gain: 1 });
        this.after(0.12, () => sfx('homeSlide', { pitch: 0.7 }));
        this.after(0.3, () => sfx('djPurrfect', { gain: 0.8 }));
        haptic('success');
        this.say('The gate is open!');
        this.wave(b.x, b.y, b.z, 1.6, 0.5, '#ffe46b');
        this.cat.play('happy');
        break;
      case 'gate':
        this.sound('golfWall', { pitch: clamp(hard / 11, 0.05, 1), gain: 1 }, 0.07);
        this.sound('homeKnock', { pitch: 0.7, gain: clamp(hard / 5, 0.2, 1) }, 0.07);
        if (hard > 1.5) this.say('Closed! Find the paw');
        dent(0.2);
        break;
      case 'wind':
        this.sound('djWhee', { pitch: 0.7, gain: 0.3 }, 2.2);
        break;
      case 'thimble':
        sfx('homeSlide', { pitch: 1.3 });
        haptic('light');
        this.stitch(false, true);
        break;
      case 'pop':
        this.pops[i] = 0;
        sfx('djPop');
        haptic('medium');
        this.stitch(true);
        this.fx.burst('puff', at, { n: 10, color: '#ffffff', size: 0.2, speed: 1.1, up: 1, life: 0.55, spread: 0.2, gravity: 0.3 });
        break;
      case 'skip':
        sfx('homeBoing', { pitch: 1.2 });
        this.say('Too fast!');
        this.cat.play('surprised');
        break;
      case 'side':
        this.sound('homeSoft', { pitch: 0.8 });
        break;
      case 'lost':
        sfx('djPuff');
        this.fx.burst('puff', at, { n: 16, color: '#ffffff', size: 0.34, speed: 1.4, up: 1.3, life: 0.8, spread: 0.3, gravity: 0.3 });
        this.ballHolder.visible = false;
        this.cat.play('surprised');
        this.say('Oops! Back you go');
        this.after(0.75, () => this.back());
        break;
      case 'rest':
        if (this.snap.phase !== 'roll') break;
        // so close that it hurts
        if (this.near < 0.62) {
          this.say('So close!');
          this.cat.play('surprised');
        } else if (this.near < 9 && Math.hypot(b.x - this.def.hole[0], b.z - this.def.hole[1]) < 1.3) this.say('Nice one!');
        this.set({ phase: 'aim' });
        break;
      case 'in':
        this.finish();
    }
  };
  private back() {
    const old = this.ball;
    this.ball = newBall(this.course, this.from);
    this.ball.t = old.t;
    this.ball.fish = old.fish;
    this.ball.gone = old.gone;
    this.ball.gate = old.gate;
    this.ballHolder.visible = true;
    this.place();
    this.stitch(true);
    this.dropT = 0;
    sfx('itemPop');
    this.set({ phase: 'aim' });
  }
  private dropT = 1;
  private inT = -1;
  private inFrom = new THREE.Vector3();
  private finish() {
    const { strokes, fish } = this.snap;
    this.inT = 0;
    this.inFrom.copy(this.ballHolder.position);
    sfx('basketDown');
    haptic('success');
    const par = this.def.par;
    this.set({ phase: 'in' });
    const [x, z] = this.def.hole;
    const at = new THREE.Vector3(x, this.course.height(x, z) + 0.2, z);
    this.after(0.32, () => {
      sfx(strokes === 1 ? 'djWorld' : 'djPurrfect');
      haptic('success');
      this.say(strokes === 1 ? 'Hole in one!' : strokes < par ? 'Purrfect!' : strokes === par ? 'Well done!' : 'In the basket!');
      this.fx.burst('confetti', at, { n: strokes <= par ? 70 : 34, size: 0.17, speed: 2, up: 5.2, life: 1.7, spread: 0.3, gravity: 5 });
      this.fx.burst('star', at, { n: 16, color: '#fff0a0', size: 0.24, speed: 1.9, up: 2.8, life: 0.9, spread: 0.4 });
      if (strokes === 1) for (const s of [-1, 1]) this.after(0.35 + (s + 1) * 0.15, () => {
        this.fx.burst('confetti', at.clone().add(v2.set(s * 1.3, 0, 0.4)), { n: 46, size: 0.17, speed: 1.6, up: 4.6, life: 1.6, spread: 0.3, gravity: 5 });
        sfx('confetti', { gain: 0.6 });
      });
      this.cat.play(strokes <= par ? 'victory' : 'happy');
    });
    this.after(0.8, () => this.cat.play('meow'));
    this.after(this.calmMotion ? 1.3 : strokes === 1 ? 2.5 : 1.9, () => {
      this.set({ phase: 'done', word: null });
      this.onDone({ strokes, fish, timeMs: this.clock * 1000 });
    });
  }

  /* ---------------- pictures ---------------- */

  private place() {
    this.ballHolder.position.set(this.ball.x, this.ball.y + BALL, this.ball.z);
  }
  /** a bit of thread behind the ball; `start`: a new piece */
  private stitch(start = false, end = false) {
    const b = this.ball;
    const p = this.thread.attributes.position as THREE.BufferAttribute;
    const c = this.thread.attributes.color as THREE.BufferAttribute;
    const x = b.x;
    const z = b.z;
    const y = b.y + 0.016;
    if (!start && !end && Math.hypot(x - this.threadAt.x, y - this.threadAt.y, z - this.threadAt.z) < 0.07) return;
    if (this.threadN > THREAD - 4) return;
    const dx = x - this.threadAt.x;
    const dz = z - this.threadAt.z;
    const l = Math.hypot(dx, dz) || 1;
    const add = (w: number) => {
      const i = this.threadN++;
      const wx = (-dz / l) * w;
      const wz = (dx / l) * w;
      p.setXYZ(i * 2, x + wx, y, z + wz);
      p.setXYZ(i * 2 + 1, x - wx, y, z - wz);
      col.set(this.theme.ball).lerp(i % 2 ? SOFT : HARD, i % 2 ? 0.34 : 0.05);
      c.setXYZ(i * 2, col.r, col.g, col.b);
      c.setXYZ(i * 2 + 1, col.r, col.g, col.b);
    };
    // (two flat points: nothing is drawn between two pieces)
    if (start) {
      add(0);
      add(0);
    } else add(end ? 0 : 0.03);
    this.threadAt.set(x, y, z);
    p.needsUpdate = c.needsUpdate = true;
    this.thread.setDrawRange(0, Math.max(0, this.threadN - 1) * 6);
  }

  private guide() {
    const a = this.aim;
    const show = !!a?.on && this.snap.phase === 'aim';
    this.ring.visible = show;
    if (!show || !a) {
      this.dots.count = this.dotEdge.count = 0;
      return;
    }
    const tint = a.pull < 0.55 ? col.copy(SOFT).lerp(MID, a.pull / 0.55) : col.copy(MID).lerp(HARD, (a.pull - 0.55) / 0.45);
    this.ringMat.color.copy(tint);
    this.ring.position.set(this.ball.x, this.ball.y + 0.03, this.ball.z);
    this.ring.scale.setScalar(0.32 + a.pull * 0.5);
    // the real way it will go, but not all of it
    const b: Ball = { ...this.ball, mark: [0, 0, 0] };
    shoot(this.course, b, a.angle, a.pull);
    const far = 1.3 + a.pull * (this.n < 3 ? 4.2 : 3);
    const gap = 0.27;
    let sum = 0;
    let n = 0;
    let next = gap * (1 + ((this.t * 1.6) % 1));
    for (let i = 0; i < 560 && sum < far && n < DOTS; i++) {
      const x = b.x;
      const z = b.z;
      step(this.course, b);
      if (b.state !== 'roll') break;
      sum += Math.hypot(b.x - x, b.z - z);
      if (sum < next) continue;
      next += gap;
      const s = (1 - (sum / far) * 0.62) * Math.min(1, (far - sum) * 4);
      m4.compose(v1.set(b.x, b.y + 0.1, b.z), q4.identity(), v2.setScalar(Math.max(0.01, s)));
      this.dots.setMatrixAt(n, m4);
      this.dots.setColorAt(n++, tint);
    }
    this.dots.count = this.dotEdge.count = n;
    this.dots.instanceMatrix.needsUpdate = true;
    if (this.dots.instanceColor) this.dots.instanceColor.needsUpdate = true;
  }

  private update(dt: number, t: number) {
    if (this.gone) return;
    this.t += dt;
    if (!this.paused && (this.snap.phase === 'aim' || this.snap.phase === 'roll')) this.clock += dt;
    const { snap, ball, world, course } = this;
    for (let i = this.late.length; i--; ) if (this.late[i].at <= this.t) this.late.splice(i, 1)[0].f();

    // the swing of the paw, and then the ball
    const s = this.swing;
    const back = (q: number) => BALL + 0.1 + q * 0.95;
    // (what lies on something that turns, turns along until he hits it)
    if (s && !s.hit) this.from = [ball.x, ball.z];
    if (s) {
      // first a little further back, then as fast as lightning, and it stops for a moment on the ball
      const WIND = 0.045 + s.pull * 0.075;
      const HIT = WIND + STRIKE;
      if (!(s.hit && this.stop > 0)) s.t += dt;
      if (!s.hit && s.t >= HIT) {
        s.hit = true;
        s.t = HIT;
        this.contact(s);
      }
      const far = back(s.pull);
      const touch = BALL - 0.06;
      const at = s.t < WIND ? far + Math.sin((s.t / WIND) * Math.PI * 0.5) * (0.12 + s.pull * 0.5) : s.t < HIT ? lerp(far + 0.12 + s.pull * 0.5, touch, ((s.t - WIND) / STRIKE) ** 1.6) : touch - (0.16 + s.pull * 0.34) * Math.sin(clamp((s.t - HIT) / 0.13, 0, 1) * Math.PI * 0.8) + clamp((s.t - HIT - 0.06) / 0.16, 0, 1) ** 2 * 1.7;
      const fade = 1 - clamp((s.t - HIT - 0.12) / 0.12, 0, 1) ** 2;
      this.pose(this.from[0], this.from[1], s.angle, at, fade * (1 + s.pull * 0.28), s.hit ? Math.max(0, s.t - HIT) * (0.8 + s.pull * 1.2) : s.t < WIND ? (s.t / WIND) * s.pull * 0.25 : (1 - (s.t - WIND) / STRIKE) * s.pull * 0.25);
      if (s.t > HIT + 0.25) {
        this.swing = null;
        this.paw.visible = false;
      }
    } else if (this.aim?.on) this.pose(ball.x, ball.z, this.aim.angle, back(this.aim.pull) + Math.sin(this.t * 40) * 0.012 * Math.max(0, this.aim.pull - 0.7) * 3, 1, 0);
    else this.paw.visible = false;

    if (this.stop > 0) this.stop -= dt;
    else if (!this.paused || ball.state === 'roll') {
      this.acc = Math.min(this.acc + dt, 0.06);
      const before = ball.state;
      while (this.acc >= DT) {
        this.acc -= DT;
        step(course, ball, this.heard);
        if (ball !== this.ball) break;
        if (this.stop > 0) {
          this.acc = 0;
          break;
        }
        if (ball.state === 'roll' && ball.ground) this.near = Math.min(this.near, Math.hypot(ball.x - this.def.hole[0], ball.z - this.def.hole[1]));
      }
      // something pushed it while it was lying still
      if (before === 'rest' && this.ball.state === 'roll' && snap.phase === 'aim') {
        this.cancel();
        this.from = [this.ball.x, this.ball.z];
        this.set({ phase: 'roll' });
      }
    }
    const b = this.ball;
    if (b.state === 'roll' || b.state === 'thimble') stir();

    // rolling
    if (b.state === 'roll' || b.state === 'rest') {
      const ox = this.ballHolder.position.x;
      const oz = this.ballHolder.position.z;
      this.place();
      const dx = b.x - ox;
      const dz = b.z - oz;
      const d = Math.hypot(dx, dz);
      if (d > 1e-5 && d < 1) this.ballMesh.quaternion.premultiply(q4.setFromAxisAngle(v1.set(dz / d, 0, -dx / d), d / BALL));
      if (b.state === 'roll' && !(s && !s.hit)) this.stitch();
      if (this.dropT < 1) {
        this.dropT = Math.min(1, this.dropT + dt * 2.6);
        this.ballHolder.position.y += (1 - this.dropT) ** 2 * 1.4;
      }
    }
    this.ballHolder.visible = b.state !== 'thimble' && b.state !== 'lost';
    if (this.inT >= 0) {
      // round the edge once, and down
      this.inT += dt;
      const u = clamp(this.inT / 0.42, 0, 1);
      const [hx, hz] = this.def.hole;
      const hy = course.height(hx, hz);
      const dx = this.inFrom.x - hx;
      const dz = this.inFrom.z - hz;
      const a = Math.atan2(dz, dx) + u * 2.6;
      const r = lerp(Math.min(0.3, Math.hypot(dx, dz)), 0.13, u);
      const drop = u < 0.35 ? 0 : (u - 0.35) / 0.65;
      const hop = this.inT > 0.42 ? Math.abs(Math.sin((this.inT - 0.42) * 11)) * 0.12 * Math.exp(-(this.inT - 0.42) * 6) : 0;
      this.ballHolder.position.set(hx + Math.cos(a) * r, lerp(this.inFrom.y, hy - 0.2, drop * drop) + hop, hz + Math.sin(a) * r);
      this.ballMesh.rotateX(dt * (1 - u) * 14);
    }
    // soft: it gives a little where it is hit
    const q = this.squash;
    q.t += dt;
    if (this.stop > 0) q.t = 0;
    const give = q.a * Math.exp(-q.t * 13) * Math.cos(q.t * 42);
    const fast = b.state === 'roll' ? Math.hypot(b.vx, b.vz) : 0;
    this.stretch = this.stop > 0 ? 0 : damp(this.stretch, clamp((fast - 5) / 12, 0, 1) * 0.55, 22, dt);
    if (Math.abs(give) > 0.06 || fast < 1) this.way = Math.abs(q.n.y) > 0.5 ? this.way : Math.atan2(-q.n.z, q.n.x);
    else this.way = Math.atan2(-b.vz, b.vx);
    {
      const up = Math.abs(q.n.y) > 0.5;
      const k = 1 - give;
      const o = 1 + give * 0.5;
      const l = 1 + this.stretch;
      const w = 1 - this.stretch * 0.3;
      this.bend.rotation.y = this.way;
      this.unbend.rotation.y = -this.way;
      this.bend.scale.set((up ? o : k) * l, (up ? k : o) * w, o * w);
    }
    this.comet(dt, fast);
    // the flash and the rings
    this.flashT = Math.min(1, this.flashT + dt / 0.13);
    this.flash.visible = this.flashT < 1;
    if (this.flash.visible) {
      this.flash.scale.setScalar(this.flash.userData.size * (0.55 + 0.75 * Math.sqrt(this.flashT)));
      (this.flash.material as THREE.SpriteMaterial).opacity = 1 - this.flashT ** 2;
    }
    for (const w of this.waves) {
      w.t = Math.min(1, w.t + dt / w.time);
      w.mesh.visible = w.t < 1;
      if (!w.mesh.visible) continue;
      w.mesh.scale.setScalar(0.2 + w.size * (1 - (1 - w.t) ** 3));
      (w.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - w.t) ** 1.6 * 0.95;
    }

    this.guide();
    // "this is you": a quiet ring around the ball while he waits
    const idle = snap.phase === 'aim' && !this.aim?.on && !this.swing;
    this.halo.visible = idle;
    if (idle) {
      const p = this.calmMotion ? 0.4 : (this.t * 0.75) % 1;
      this.halo.position.set(b.x, b.y + 0.03, b.z);
      this.halo.scale.setScalar(0.26 + p * 0.3);
      (this.halo.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.85;
    }

    // everything on the course
    world.buttons.forEach((g, i) => {
      if (this.springs[i] >= 1) return;
      const u = (this.springs[i] = Math.min(1, this.springs[i] + dt * 1.9));
      const w = Math.exp(-u * 5) * Math.cos(u * 24);
      g.scale.set(1 + w * 0.22, 1 - w * 0.45, 1 + w * 0.22);
    });
    world.spools.forEach((g, i) => {
      if (this.knocks[i] >= 1) return;
      const u = (this.knocks[i] = Math.min(1, this.knocks[i] + dt * 2));
      g.rotation.z = Math.exp(-u * 5) * Math.sin(u * 26) * 0.14;
    });
    world.jumps.forEach((g, i) => {
      if (this.leaps[i] >= 1) return;
      const u = (this.leaps[i] = Math.min(1, this.leaps[i] + dt * 1.5));
      const w = Math.exp(-u * 5) * Math.cos(u * 26);
      g.scale.set(1 + w * 0.2, 1 - w * 0.5, 1 + w * 0.2);
    });
    for (const f of this.flying) {
      if (!f.o.visible) continue;
      f.t += dt;
      f.v.y -= 11 * dt;
      f.o.position.addScaledVector(f.v, dt);
      f.o.rotation.x += f.w.x * dt;
      f.o.rotation.y += f.w.y * dt;
      f.o.rotation.z += f.w.z * dt;
      f.o.scale.setScalar(Math.max(0.001, 1 - clamp((f.t - 0.65) / 0.35, 0, 1)));
      if (f.t > 1) f.o.visible = false;
    }
    world.discs.forEach((g, i) => (g.rotation.y = -this.def.discs![i].speed * b.t));
    if (b.gate && this.gateT < 1) {
      this.gateT = Math.min(1, this.gateT + dt * 1.1);
      for (const g of world.bars) g.children[0].position.y = -1.9 * easeInOutCubic(this.gateT);
      if (world.plate) world.plate.children[0].position.y = -0.045 * Math.min(1, this.gateT * 5);
      if (this.gateT >= 1) for (const g of world.bars) g.visible = false;
    }
    world.outs.forEach((g, i) => {
      if (b.state === 'thimble' && b.pipe === i) {
        const w = Math.sin(this.t * 42) * 0.07;
        g.scale.set(1 - w, 1 + w, 1 + w);
      } else if (this.pops[i] < 1) {
        const u = (this.pops[i] = Math.min(1, this.pops[i] + dt * 2));
        const w = Math.exp(-u * 5) * Math.cos(u * 22);
        g.scale.set(1 + w * 0.35, 1 - w * 0.15, 1 - w * 0.15);
      }
    });
    world.movers.forEach((g, i) => {
      const m = this.def.movers![i];
      const [ax, az, bx, bz] = ends(m, b.t);
      const x = m.kind === 'spin' ? m.at[0] : (ax + bx) / 2;
      const z = m.kind === 'spin' ? m.at[1] : (az + bz) / 2;
      // (a train drives on through its tunnel, also where there is no land)
      const r = m.kind === 'spin' ? 0.2 + i * 0.13 : (m.r ?? 0.24);
      g.position.set(x, course.height(x, z) + r, z);
      g.rotation.y = -Math.atan2(bz - az, bx - ax);
      if (m.kind === 'roll') {
        const far = (x - m.a[0]) * Math.sign(m.b[0] - m.a[0] || 1) + (z - m.a[1]) * Math.sign(m.b[1] - m.a[1] || 1);
        const o = g.getObjectByName('spin');
        if (o) o.rotation.x = far / r;
      }
    });
    world.tick(this.calmMotion ? this.t * 0.35 : this.t, dt);
    const f = world.fish;
    const fy = course.field(...(this.def.fish as [number, number])) < 0 ? course.height(...(this.def.fish as [number, number])) : 0.85;
    if (this.fishT < 0) {
      f.position.y = fy + 0.42 + Math.sin(this.t * 2.4) * 0.07;
      f.rotation.y = this.t * 1.5;
    } else if (f.visible) {
      // off to Dudley, who has been waiting for it
      this.fishT += dt * 1.25;
      const u = clamp(this.fishT, 0, 1);
      const k = easeInOutCubic(u);
      f.position.set(lerp(this.def.fish[0], this.def.cat[0], k), lerp(fy + 0.42, 1.15, k) + Math.sin(u * Math.PI) * 1.5, lerp(this.def.fish[1], this.def.cat[1] + 0.5, k));
      f.rotation.y += dt * 14;
      f.scale.setScalar(1.3 * (1 + Math.sin(u * Math.PI) * 0.5) * (1 - clamp((u - 0.85) / 0.15, 0, 1) * 0.9));
      if (u >= 1) {
        f.visible = false;
        sfx('munch');
        this.fx.burst('heart', v1.set(this.def.cat[0], 1.7, this.def.cat[1] + 0.3), { n: 6, color: '#ff7fb0', size: 0.24, speed: 0.6, up: 1.4, life: 0.9, spread: 0.4 });
      }
    }
    // the pin makes room when the ball is close
    const d = Math.hypot(b.x - this.def.hole[0], b.z - this.def.hole[1]);
    this.flagUp = damp(this.flagUp, d < 1.15 || this.inT >= 0 ? 1 : 0, 7, dt);
    world.flag.group.position.y = course.height(...(this.def.hole as [number, number])) - 0.45 + easeInOutCubic(this.flagUp) * 1.25;
    // in the basket: away with it, or it hangs in front of Dudley
    if (this.inT >= 0) world.flag.group.scale.setScalar(Math.max(0.001, 1 - easeInOutCubic(clamp(this.inT * 2.4 - 0.3, 0, 1))));
    world.flag.wave(this.t);

    // Dudley keeps an eye on it
    this.cat.lookAt(this.fishT >= 0 && f.visible ? f.position : this.ballHolder.visible ? this.ballHolder.position : null);
    this.cat.update(dt);
    this.fx.update(dt);
    this.view(dt);
    void t;
  }
  /** the tail of light: where it was, the last fifth of a second */
  private comet(dt: number, fast: number) {
    const q = this.tailAt;
    const power = clamp((fast - 3.5) / 9, 0, 1);
    if (this.stop <= 0) {
      for (const p of q) p[3] -= dt * 3.6;
      if (power > 0.02 && this.ballHolder.visible) {
        const o = this.ballHolder.position;
        // (not straight through the sky out of a portal)
        if (q.length && Math.hypot(q[0][0] - o.x, q[0][2] - o.z) > 1.6) q.length = 0;
        q.unshift([o.x, o.y - 0.02, o.z, power]);
      }
      while (q.length && (q.length > TAIL || q[q.length - 1][3] <= 0)) q.pop();
    }
    this.tail.visible = q.length > 2;
    if (!this.tail.visible) return;
    const g = this.tail.geometry;
    const p = g.attributes.position as THREE.BufferAttribute;
    const c = g.attributes.color as THREE.BufferAttribute;
    col.set(this.theme.ball);
    for (let i = 0; i < q.length; i++) {
      const a = q[Math.max(0, i - 1)];
      const b = q[Math.min(q.length - 1, i + 1)];
      const dx = b[0] - a[0];
      const dz = b[2] - a[2];
      const l = Math.hypot(dx, dz) || 1;
      const u = 1 - i / (q.length - 1);
      const w = BALL * 1.1 * u;
      p.setXYZ(i * 2, q[i][0] - (dz / l) * w, q[i][1], q[i][2] + (dx / l) * w);
      p.setXYZ(i * 2 + 1, q[i][0] + (dz / l) * w, q[i][1], q[i][2] - (dx / l) * w);
      // white hot close to the ball, and its own colour further back
      const k = Math.min(1, Math.max(0, q[i][3]) * u * 1.1);
      const h = Math.max(0, u - 0.5) * 1.1;
      for (const j of [0, 1]) c.setXYZW(i * 2 + j, lerp(col.r, 1, h), lerp(col.g, 1, h), lerp(col.b, 1, h), k);
    }
    p.needsUpdate = c.needsUpdate = true;
    g.setDrawRange(0, (q.length - 1) * 6);
  }
  private pose(x: number, z: number, angle: number, far: number, size: number, lift: number) {
    const p = this.paw;
    const cx = Math.cos(angle);
    const cz = -Math.sin(angle);
    p.visible = size > 0.02;
    p.position.set(x - cx * far, this.ball.y * (this.swing?.hit ? 0 : 1) + (this.swing?.hit ? this.course.height(...this.from) : 0) + 0.2 + lift, z - cz * far);
    p.rotation.set(0, angle, 0);
    p.scale.setScalar(Math.max(0.01, size) * 1.25);
  }
  private view(dt: number) {
    const near = v1;
    const [hx, hz] = this.def.hole;
    if (this.introT < 1) {
      // from the basket back to the ball: that is the whole game in one look
      if (!this.paused) this.introT = Math.min(1, this.introT + dt / 2.5);
      const u = clamp((this.introT - 0.24) / 0.76, 0, 1);
      const k = easeInOutCubic(u);
      // (from the side where Dudley is in the picture)
      const cat = this.def.cat[0];
      near.set(lerp(lerp(hx, cat, 0.3), this.target.x, k), lerp(0.3, this.target.y, k), lerp(hz, this.target.z, k));
      this.look(near, lerp(this.dist * 0.5, this.dist, k), lerp(0.26, this.tilt, k), (1 - k) * (this.theme.turn ?? (cat < hx ? 0.36 : -0.36)));
      if (this.introT >= 1) {
        this.set({ phase: 'aim' });
        this.cat.play('meow');
      }
      return;
    }
    if (Math.abs(this.goal.dist - this.dist) > 0.001) {
      this.dist = damp(this.dist, this.goal.dist, 4, dt);
      this.target.x = damp(this.target.x, this.goal.at.x, 4, dt);
      this.target.z = damp(this.target.z, this.goal.at.z, 4, dt);
    }
    const goal = this.inT >= 0 && this.snap.phase === 'in' && !this.calmMotion ? 1 : 0;
    this.closeup = damp(this.closeup, goal, goal ? 3.2 : 2.6, dt);
    const roll = this.snap.phase === 'roll' && !this.calmMotion;
    this.follow.x = damp(this.follow.x, roll ? (this.ball.x - this.target.x) * 0.09 : 0, 2.2, dt);
    this.follow.z = damp(this.follow.z, roll ? (this.ball.z - this.target.z) * 0.06 : 0, 2.2, dt);
    const k = this.closeup * 0.62;
    near.set(lerp(this.target.x + this.follow.x, hx, k), 0, lerp(this.target.z + this.follow.z, hz - 1.7, k));
    this.look(near, lerp(this.dist, this.dist * 0.6, this.closeup), this.tilt - this.closeup * 0.14);
    // a hard hit takes the view along: in, with the ball, and softly back
    const h = this.punch;
    if (h.t < 1.2) {
      if (this.stop <= 0) h.t += dt;
      const k = h.a * Math.exp(-h.t * 5.5) * Math.cos(h.t * 11);
      this.camera.position.addScaledVector(v2.subVectors(near, this.camera.position), 0.075 * k);
      this.camera.position.x += h.x * 0.5 * k;
      this.camera.position.z += h.z * 0.5 * k;
    }
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 2.1);
      const k = this.shake * 0.24;
      this.camera.position.x += Math.sin(this.t * 91) * k;
      this.camera.position.y += Math.sin(this.t * 117) * k;
      this.camera.rotation.z += Math.sin(this.t * 77) * k * 0.035;
    }
  }
}
