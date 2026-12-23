/**
 * The house comes alive: the camera, Duddley's walks from room to room, and
 * where a finger touches it. Feeding, washing and playing each have a file of
 * their own; they take over while they are busy.
 */
import * as THREE from 'three';
import { Cat, type CatLook } from '../cat/CatRig';
import { disposeObject } from '../three/builder';
import { useEnv } from '../three/env';
import { dreamyLights, shadowMapSize, stage, type StageHandle } from '../three/stage';
import { ROOMS, SLOT_MAP, type FoodId, type RoomId, type ToyId } from '../config/home';
import { haptic, sfx } from '../core/feedback';
import { clamp, damp, easeInOutCubic } from '../core/util';
import { power } from '../core/power';
import { Bits, Bubbles } from './bits';
import { Coat } from './coat';
import { Feeding } from './feeding';
import { Playing } from './playing';
import { makeBlanket } from './props';
import { BACK, ROOM_W, Rooms, STEP } from './rooms';
import { Washing } from './washing';

export interface HouseHooks {
  ate(food: FoodId): void;
  /** he is too full for another meal */
  refused(): void;
  petted(): void;
  washing(step: 0 | 1 | 2, part: number): void;
  washed(): void;
  /** a catch in the game he is playing; `row` counts how many in a row */
  caught(row: number): void;
  missed(): void;
  /** a finger that swiped to the next room */
  swipe(dir: -1 | 1): void;
  tapCat(): void;
  /** things in the house that do what they are for */
  use(what: 'bowls' | 'tub' | 'bed', f: Finger): void;
  /** where his head is, in pixels of the pane (every frame) */
  head(x: number, y: number): void;
}

/** a finger, in pixels of the pane */
export interface Finger {
  x: number;
  y: number;
  /** on the page */
  cx: number;
  cy: number;
}

/** something that takes over while it is busy */
export interface Activity {
  down(f: Finger): boolean;
  move(f: Finger, held: boolean): void;
  up(f: Finger): void;
  update(dt: number, t: number): void;
  stop(): void;
}

/** where he sits in every room, seen from its middle */
export const SPOT: Record<RoomId, [number, number]> = { kitchen: [0.1, 0.9], living: [0, 0.9], bath: [-0.98, 1.35], bedroom: [-0.98, 1.35] };
/** nobody sleeps in armour */
const PYJAMAS: CatLook = { skin: 'dreamer' };
/** what things feel like */
type Touch = 'squeak' | 'soft' | 'bell' | 'leaf' | 'lamp' | 'wood';
const TOUCH: Record<string, Touch> = {
  duck: 'squeak',
  ...Object.fromEntries(['sofa', 'cloudSofa', 'armchair', 'hammockChair', 'giantYarn', 'teddy', 'unicorn', 'catBed', 'shellBed', 'sardineBed', 'laundry', 'teepee'].map((k) => [k, 'soft'])),
  ...Object.fromEntries(['gumball', 'catBowls', 'barCart', 'panRack', 'popcornCart', 'moonPhases', 'stringLights', 'dreamcatcher', 'bottles', 'luckyCat', 'neonStar', 'arcade', 'plateWall'].map((k) => [k, 'bell'])),
  ...Object.fromEntries(['plantBig', 'plantStand', 'butterflies'].map((k) => [k, 'leaf'])),
  ...Object.fromEntries(['moonLamp', 'starLamp', 'jellyLamp', 'cloudLamp'].map((k) => [k, 'lamp'])),
};
const SPARKS: Record<Touch, string[]> = { squeak: ['#ffe07a', '#ffffff'], soft: ['#ffd0e2', '#ffffff'], bell: ['#ffe39a', '#fff6d8'], leaf: ['#8fd39a', '#bfe8b8'], lamp: ['#ffe39a', '#fff6d8'], wood: ['#ffffff', '#f3e3d0'] };
const FOV = 32;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const V = new THREE.Vector3();

export class House {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 70);
  readonly cat: Cat;
  readonly rooms: Rooms;
  readonly bits = new Bits(power.eco ? 90 : 150);
  readonly bubbles = new Bubbles(this.bits, power.eco ? 14 : 26);
  readonly coat: Coat;
  readonly feeding: Feeding;
  readonly washing: Washing;
  readonly playing: Playing;
  handle!: StageHandle;

  room = 1;
  asleep = false;
  /** no more meals for now */
  full = false;
  look: CatLook;
  w = 1;
  h = 1;
  insets = { top: 90, bottom: 190 };
  /** pixels for one unit at Duddley's distance */
  ppu = 90;
  private act: Activity | null = null;
  private focus = { x: STEP, y: 1.15, w: 4.2, tall: 3.2 };
  private cam = { x: STEP, y: 1.15, w: 4.2, tall: 3.2, peek: 0 };
  private lights = dreamyLights({ area: 4.2, shadowSize: shadowMapSize(1024) });
  private lamp = new THREE.PointLight('#ffcf9a', 0, 7, 1.5);
  private blanket = makeBlanket();
  private tucked = 0;
  private path: { to: THREE.Vector3; then?: () => void } | null = null;
  private steps = 0;
  private faceY = 0;
  private finger: (Finger & { sx: number; sy: number; t: number; on: 'cat' | 'room' | 'act'; moved: number; stroke: number }) | null = null;
  private stroking = 0;
  private purr = 0;
  private bedTime = 0;
  private bored = 9;
  private ray = new THREE.Raycaster();
  private ndc = new THREE.Vector2();

  constructor(look: CatLook, placed: Record<string, string>, first: number, readonly hooks: HouseHooks) {
    this.look = look;
    useEnv(this.scene, 0.5);
    this.scene.add(this.lights.group, this.lamp);
    this.rooms = new Rooms(placed, first);
    this.scene.add(this.rooms.group, this.bits.mesh, this.bubbles.mesh);
    this.cat = new Cat(look, { lod: 'high' });
    this.cat.root.position.set(STEP + SPOT.living[0], 0, SPOT.living[1]);
    this.scene.add(this.cat.root);
    this.coat = new Coat(this.cat);
    this.blanket.visible = false;
    this.scene.add(this.blanket);
    this.feeding = new Feeding(this);
    this.washing = new Washing(this);
    this.playing = new Playing(this);
  }

  /* ---------------- the stage ---------------- */

  attach(container: HTMLElement, active: boolean, onActive: (on: boolean) => void) {
    this.handle = stage.attach(
      container,
      {
        scene: this.scene,
        camera: this.camera,
        maxPixelRatio: 2,
        shadowEvery: 2,
        warmUp: true,
        resize: (w, h) => {
          this.w = w;
          this.h = h;
          this.aim(0);
        },
        update: (dt, t) => this.update(dt, t),
        onActive,
      },
      !active,
    );
  }

  get roomId(): RoomId {
    return ROOMS[this.room].id;
  }
  get roomX() {
    return this.room * STEP;
  }

  /* ---------------- where a finger points ---------------- */

  /** the point under the finger, z units in front of the middle of the room */
  at(f: Finger, z: number, out = new THREE.Vector3()): THREE.Vector3 {
    this.cast(f);
    const r = this.ray.ray;
    const k = (z - r.origin.z) / r.direction.z;
    return out.copy(r.origin).addScaledVector(r.direction, k);
  }
  onFloor(f: Finger, out = new THREE.Vector3()): THREE.Vector3 {
    this.cast(f);
    const r = this.ray.ray;
    const k = r.direction.y < -0.02 ? -r.origin.y / r.direction.y : 40;
    return out.copy(r.origin).addScaledVector(r.direction, Math.min(k, 40));
  }
  private cast(f: Finger) {
    this.ndc.set((f.x / this.w) * 2 - 1, 1 - (f.y / this.h) * 2);
    this.ray.setFromCamera(this.ndc, this.camera);
  }
  /** a point of the house in pixels of the pane */
  toScreen(p: THREE.Vector3): { x: number; y: number } {
    V.copy(p).project(this.camera);
    return { x: ((V.x + 1) / 2) * this.w, y: ((1 - V.y) / 2) * this.h };
  }
  mouth(out = new THREE.Vector3()) {
    return this.cat.headInner.localToWorld(out.set(0, 0.17, 0.66));
  }
  /** is the finger on Duddley? */
  onCat(f: Finger) {
    this.cast(f);
    return this.ray.intersectObject(this.cat.hitbox, false).length > 0;
  }

  /* ---------------- walking ---------------- */

  get walking() {
    return !!this.path;
  }

  /** Goes there on his own feet. The further away, the faster he runs. */
  walk(x: number, z: number, then?: () => void) {
    const p = this.cat.root.position;
    if (p.y > 0.02 && !this.cat.isJumping) {
      // out of the bed or the tub first
      const side = new THREE.Vector3(p.x + clamp(x - p.x, -1.2, 1.2), 0, Math.max(z, 1.5));
      this.path = null;
      void this.cat.jumpTo(side, 0.5, 0.42).then(() => this.walk(x, z, then));
      return;
    }
    this.path = { to: new THREE.Vector3(x, 0, z), then };
  }

  private stepWalk(dt: number) {
    const { cat } = this;
    const p = cat.root.position;
    if (!this.path) {
      cat.walkAmount = damp(cat.walkAmount, 0, 14, dt);
      cat.root.rotation.y = damp(cat.root.rotation.y, this.faceY, 9, dt);
      return;
    }
    const d = V.copy(this.path.to).sub(p);
    d.y = 0;
    const left = d.length();
    if (left < 0.05) {
      const { then } = this.path;
      this.path = null;
      cat.setPose('sit', 0.3);
      then?.();
      return;
    }
    if (cat.currentPose !== 'stand') cat.setPose('stand', 0.18);
    const speed = clamp(left * 3.2, 1.1, clamp(left * 0.9, 3.2, 9));
    d.divideScalar(left);
    p.addScaledVector(d, Math.min(left, speed * dt));
    // he turns the short way round
    const want = Math.atan2(d.x, d.z);
    let turn = want - cat.root.rotation.y;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    cat.root.rotation.y += turn * (1 - Math.exp(-13 * dt));
    cat.walkAmount = damp(cat.walkAmount, 1, 12, dt);
    cat.walkSpeed = clamp(speed / 2.4, 0.8, 2.1);
    this.steps += dt * cat.walkSpeed * 3;
    if (this.steps > 1) {
      this.steps = 0;
      sfx('homeStep', { pitch: 0.9 + Math.random() * 0.3, minGap: 90 });
    }
  }

  /** which way he looks when he stands still (0: at you) */
  face(ry: number) {
    this.faceY = ry;
  }

  /** back to his own spot in this room */
  home(then?: () => void) {
    const [x, z] = SPOT[this.roomId];
    this.face(this.roomId === 'bath' || this.roomId === 'bedroom' ? 0.16 : 0);
    this.walk(this.roomX + x, z, then);
  }

  /* ---------------- rooms ---------------- */

  goTo(i: number, instant = false) {
    if (i === this.room && !instant) return;
    this.stopAll();
    this.room = i;
    this.frame();
    if (instant) Object.assign(this.cam, this.focus, { peek: 0 });
    if (this.asleep) return;
    if (instant) {
      const [x, z] = SPOT[this.roomId];
      this.cat.root.position.set(this.roomX + x, 0, z);
      this.home();
    } else this.home();
  }

  /** the picture the camera makes: the whole room, or closer by */
  frame(o: Partial<typeof this.focus> = {}) {
    this.focus = { x: this.roomX, y: 1.2, w: 4.2, tall: 3.1, ...o };
  }

  private aim(dt: number) {
    const k = dt ? 1 - Math.exp(-4.2 * dt) : 1;
    const c = this.cam;
    const f = this.focus;
    c.x += (f.x + c.peek - c.x) * k;
    c.y += (f.y - c.y) * k;
    c.w += (f.w - c.w) * k;
    c.tall += (f.tall - c.tall) * k;
    const aspect = this.w / this.h;
    const free = Math.max(120, this.h - this.insets.top - this.insets.bottom);
    const dist = Math.max(c.w / 2 / (TAN * aspect), (c.tall * this.h) / free / 2 / TAN);
    this.ppu = this.h / (2 * dist * TAN);
    const middle = this.insets.top + free * 0.54;
    const y = c.y - (this.h / 2 - middle) / this.ppu;
    const pitch = 0.135;
    this.camera.position.set(c.x, y + Math.sin(pitch) * dist, 1 + Math.cos(pitch) * dist);
    this.camera.lookAt(c.x, y, 1);
    this.camera.updateMatrixWorld();
    // far corners of what is in view, at the back wall
    const half = (dist + 1 - BACK) * TAN * aspect + 0.2;
    this.rooms.show(c.x - half, c.x + half);
    const { key } = this.lights;
    key.position.set(c.x + 3.4, 9, 7);
    key.target.position.set(c.x, 0.4, 0.2);
  }

  /* ---------------- fingers ---------------- */

  begin(id: 'feed' | 'wash' | 'play' | null) {
    const next = id === 'feed' ? this.feeding : id === 'wash' ? this.washing : id === 'play' ? this.playing : null;
    if (this.act && this.act !== next) this.act.stop();
    this.act = next;
  }
  get busy() {
    return !!this.act;
  }
  stopAll() {
    this.act?.stop();
    this.act = null;
    this.endStroke();
    this.path = null;
  }

  down(f: Finger) {
    if (this.act?.down(f)) {
      this.finger = { ...f, sx: f.x, sy: f.y, t: performance.now(), on: 'act', moved: 0, stroke: 0 };
      return;
    }
    // bubbles pop wherever they are
    const p = this.at(f, 1.7, V);
    this.bubbles.poke(p.x, p.y, 0.16);
    this.finger = { ...f, sx: f.x, sy: f.y, t: performance.now(), on: this.onCat(f) ? 'cat' : 'room', moved: 0, stroke: 0 };
  }

  move(f: Finger) {
    const s = this.finger;
    if (!s) {
      this.act?.move(f, false);
      if (!this.act && !this.asleep && !this.path) this.cat.lookAt(this.at(f, 4));
      return;
    }
    const step = Math.hypot(f.x - s.x, f.y - s.y);
    s.moved += step;
    s.x = f.x;
    s.y = f.y;
    s.cx = f.cx;
    s.cy = f.cy;
    if (s.on === 'act') {
      this.act?.move(f, true);
      return;
    }
    if (s.on === 'cat') {
      if (this.asleep || this.walking) return;
      s.stroke += step;
      if (s.moved > 26 && this.onCat(f)) this.stroking = 0.55;
      return;
    }
    const p = this.at(f, 1.7, V);
    this.bubbles.poke(p.x, p.y, 0.16);
    const dx = f.x - s.sx;
    const edge = (this.room === 0 && dx > 0) || (this.room === ROOMS.length - 1 && dx < 0);
    if (Math.abs(dx) > 8) this.cam.peek = clamp(-dx / this.ppu, -2.2, 2.2) * (edge ? 0.25 : 0.8);
  }

  up(f: Finger) {
    const s = this.finger;
    this.finger = null;
    if (!s) return;
    this.cam.peek = 0;
    if (s.on === 'act') {
      this.act?.up(f);
      return;
    }
    const dx = f.x - s.sx;
    const quick = performance.now() - s.t < 420;
    if (s.on === 'cat') {
      if (s.moved < 14 && quick) {
        this.hooks.tapCat();
        return;
      }
      if (this.stroking > 0) return;
    }
    if (s.on === 'room' && s.moved < 12 && quick) {
      this.poke(f);
      return;
    }
    if (s.on === 'room' && Math.abs(dx) > Math.min(70, this.w * 0.16)) this.hooks.swipe(dx < 0 ? 1 : -1);
  }

  /** Everything in the house answers when you tap it. */
  private poke(f: Finger) {
    this.cast(f);
    const hit = this.rooms.pick(this.ray, this.room);
    if (!hit) return;
    const { slot, kind, at } = hit;
    this.rooms.poke(slot, this.room);
    haptic('light');
    this.bored = Math.max(this.bored, 3);
    const touch = TOUCH[kind] ?? 'wood';
    if (touch === 'squeak') sfx('homeSqueak', { pitch: 0.9 + Math.random() * 0.3 });
    else if (touch === 'soft') sfx('homeBoing', { pitch: 0.9 + Math.random() * 0.25 });
    else if (touch === 'bell') sfx('homeJingle');
    else if (touch === 'leaf') sfx('homeLeaf');
    else if (touch === 'lamp') sfx('homeLampOn');
    else if (slot === 'window') sfx('homeSlide', { pitch: 0.8 });
    else sfx('homeKnock', { pitch: 0.9 + Math.random() * 0.25 });
    if (slot !== 'window') this.bits.burst(at, 5, SPARKS[touch], { size: 0.032, speed: 1, up: 1.4, max: 0.6 });
    if (this.asleep || this.act) return;
    if (kind === 'catBowls') this.hooks.use('bowls', f);
    else if (kind === 'tub') this.hooks.use('tub', f);
    else if (slot === 'nBed') this.hooks.use('bed', f);
    else if (kind === 'scratchPost' || kind === 'catTree') {
      // his favourite: he shows you what it is for
      const [x, , z] = SLOT_MAP[slot].at;
      this.walk(this.roomX + x - 0.75, z + 0.75, () => {
        if (this.act) return;
        this.face(0.95);
        for (const k of [150, 720, 1290])
          setTimeout(() => {
            if (this.act || this.path) return;
            this.cat.play('pawReach');
            sfx('homeScratch', { delay: 0.2 });
          }, k);
        setTimeout(() => {
          this.face(0);
          if (!this.act && !this.path) this.cat.play('happy');
        }, 2300);
      });
      this.bored = 5;
    } else {
      this.cat.lookAt(at);
      setTimeout(() => !this.act && this.cat.lookAt(null), 1500);
    }
  }

  /** Left alone he finds something to do. */
  private idle(dt: number) {
    if (this.act || this.path || this.asleep || this.finger || this.stroking > 0 || this.cat.isJumping) {
      this.bored = Math.max(this.bored, 5);
      return;
    }
    this.bored -= dt;
    if (this.bored > 0) return;
    this.bored = 7 + Math.random() * 7;
    const p = this.cat.root.position;
    const [x, z] = SPOT[this.roomId];
    const pick = Math.random();
    if (Math.hypot(p.x - this.roomX - x, p.z - z) > 0.4) this.home();
    else if (pick < 0.4) {
      const free = this.roomId === 'kitchen' || this.roomId === 'living';
      const to = free ? (Math.random() < 0.5 ? -1 : 1) * (0.7 + Math.random() * 0.5) : -0.2 + Math.random() * 1.1;
      this.face(to > x ? 0.5 : -0.5);
      this.walk(this.roomX + to, free ? 0.2 + Math.random() * 1.2 : 1.7 + Math.random() * 0.3);
    } else this.cat.play(pick < 0.6 ? 'stretch' : pick < 0.75 ? 'yawn' : pick < 0.9 ? 'meow' : 'nod');
  }

  /** eyes shut, purring, leaning into the hand */
  private stroke(dt: number) {
    const { act } = this.cat;
    const on = this.stroking > 0 && !this.asleep;
    this.stroking = Math.max(0, this.stroking - dt);
    if (!on) return;
    act.shut = damp(act.shut, 1, 12, dt);
    act.tail = damp(act.tail, 0.8, 5, dt);
    act.shiver = 0.005;
    if (this.finger) {
      const head = this.toScreen(this.cat.head.getWorldPosition(new THREE.Vector3()));
      act.roll = damp(act.roll, clamp((head.x - this.finger.x) / 90, -1, 1) * 0.24, 6, dt);
      act.pitch = damp(act.pitch, -0.12, 6, dt);
    }
    this.purr -= dt;
    if (this.purr <= 0) {
      this.purr = 0.85;
      this.cat.fx.burst('heart', 1);
      sfx('purr', { minGap: 1900 });
      sfx('homeHeart', { pitch: Math.floor(Math.random() * 5) });
      haptic('soft');
      this.hooks.petted();
    }
    if (this.stroking === 0) this.endStroke();
  }
  private endStroke() {
    this.stroking = 0;
    this.purr = 0.25;
    const { act } = this.cat;
    act.shut = act.tail = act.shiver = act.roll = act.pitch = 0;
  }

  /* ---------------- sleeping ---------------- */

  private bed() {
    const id = this.rooms.placedIn('nBed');
    const [x, , z] = SLOT_MAP.nBed.at;
    // how high he lies on every bed, and how he is turned
    const [y, dz, ry] = ({ 'nBed-shell': [0.7, 0.1, 0.05], 'nBed-sardine': [0.62, 0.15, 0.05] } as Record<string, [number, number, number]>)[id] ?? [0.5, -0.18, 0.05];
    return { x: 3 * STEP + x, y, z: z + dz, ry };
  }

  /** He curls up; `instant`: he already was asleep when you came in. */
  sleep(instant = false) {
    if (this.asleep && !instant) return;
    this.stopAll();
    this.asleep = true;
    const b = this.bed();
    const { cat } = this;
    cat.lookAt(null);
    const lie = () => {
      cat.setPose('sleep', instant ? 0 : 0.8);
      this.face(b.ry);
      if (instant) cat.root.rotation.y = b.ry;
      this.blanket.visible = true;
      // pyjamas on
      cat.setLook(PYJAMAS);
      if (!instant) cat.fx.burst('sparkle', 10);
    };
    if (instant) {
      cat.root.position.set(b.x, b.y, b.z);
      this.tucked = 1;
      this.rooms.dark = 1;
      lie();
      return;
    }
    this.path = null;
    this.walk(b.x - 1.35, 1.5, () => {
      this.face(b.ry);
      void cat.jumpTo(new THREE.Vector3(b.x, b.y, b.z), 0.75, 0.55).then(() => {
        if (!this.asleep) return;
        sfx('homeBoxIn');
        cat.play('yawn');
        setTimeout(() => this.asleep && lie(), 1300);
        setTimeout(() => {
          if (!this.asleep) return;
          sfx('homeLampOff');
          this.rooms.dark = 1;
        }, 2100);
      });
    });
  }

  wake() {
    if (!this.asleep) return;
    this.asleep = false;
    this.rooms.dark = 0;
    sfx('homeLampOn');
    const { cat } = this;
    cat.setPose('sit', 0.6);
    this.face(0);
    cat.setLook(this.look);
    cat.fx.burst('sparkle', 10);
    setTimeout(() => cat.play('yawn'), 350);
    setTimeout(() => cat.play('stretch'), 2100);
    setTimeout(() => {
      if (!this.asleep && !this.path && this.cat.root.position.y > 0.05) this.home();
    }, 3300);
  }

  private night(dt: number, t: number) {
    // the light follows what is in view: only the bedroom gets dark
    const dark = this.rooms.dark * clamp(1.4 - Math.abs(this.cam.x - 3 * STEP) / 3.4, 0, 1);
    this.bedTime = damp(this.bedTime, dark, 2.6, dt);
    const n = this.bedTime;
    const { hemi, key, fill, rim } = this.lights;
    hemi.intensity = 1.35 - n * 1.02;
    hemi.color.set('#fff1fb').lerp(NIGHT, n);
    key.intensity = 2.1 - n * 1.82;
    key.color.set('#fff0dc').lerp(NIGHT, n);
    fill.intensity = 0.7 - n * 0.3;
    rim.intensity = 0.9 - n * 0.5;
    this.scene.userData.env = 0.5 - n * 0.36;
    (this.scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = this.scene.userData.env;
    const [lx, , lz] = SLOT_MAP.nLight.at;
    this.lamp.position.set(3 * STEP + lx - 0.15, 1.9, lz + 0.75);
    this.lamp.intensity = n * 9;
    // the blanket creeps up over him
    this.tucked = damp(this.tucked, this.asleep && this.cat.currentPose === 'sleep' ? 1 : 0, 3.4, dt);
    if (this.tucked < 0.02 && !this.asleep) this.blanket.visible = false;
    if (this.blanket.visible) {
      const k = easeInOutCubic(this.tucked);
      const r = this.cat.root;
      const breathe = 1 + Math.sin(t * 1.6) * 0.03;
      this.blanket.position.set(0, 0.02, -0.58 + (1 - k) * -0.5).applyEuler(r.rotation).add(r.position);
      this.blanket.rotation.y = r.rotation.y;
      this.blanket.scale.set(0.86 * k + 0.01, (0.98 * k + 0.01) * breathe, 0.84 * k + 0.01);
    }
  }

  /* ---------------- every frame ---------------- */

  update(dt: number, t: number) {
    this.stepWalk(dt);
    this.act?.update(dt, t);
    this.stroke(dt);
    this.idle(dt);
    this.aim(dt);
    this.night(dt, t);
    this.rooms.update(dt, t);
    this.coat.update(dt);
    this.bits.update(dt);
    this.bubbles.update(dt);
    this.cat.update(dt);
    const head = this.toScreen(this.cat.headInner.localToWorld(V.set(0, 1.05, 0)).clone());
    this.hooks.head(head.x, head.y);
  }

  setLook(look: CatLook) {
    this.look = look;
    if (!this.washing.bare && !this.asleep) this.cat.setLook(look);
  }

  play(toy: ToyId) {
    this.begin('play');
    this.playing.start(toy);
  }

  /** inside the walls of this room */
  inside(x: number, margin = 0.7) {
    return clamp(x, this.roomX - ROOM_W / 2 + margin, this.roomX + ROOM_W / 2 - margin);
  }

  dispose() {
    this.stopAll();
    stage.detach(this.handle);
    this.feeding.dispose();
    this.washing.dispose();
    this.playing.dispose();
    this.coat.dispose();
    this.cat.dispose();
    this.bits.dispose();
    this.bubbles.dispose();
    this.rooms.dispose();
    disposeObject(this.blanket);
    this.lights.key.shadow.map?.dispose();
  }
}

const NIGHT = new THREE.Color('#7f8df0');
