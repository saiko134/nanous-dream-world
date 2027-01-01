/**
 * The house comes alive: the camera, Dudley's walks from room to room, and
 * where a finger touches it. Feeding, washing and playing each have a file of
 * their own; they take over while they are busy.
 */
import * as THREE from 'three';
import { splitKind } from '../games/dreamrooms/items/editions';
import { Cat, type CatLook } from '../cat/CatRig';
import { disposeObject } from '../three/builder';
import { useEnv } from '../three/env';
import { dreamyLights, shadowMapSize, stage, type StageHandle } from '../three/stage';
import { FURN_MAP, PAINTED, PLUSHES } from '../config/furniture';
import { ROOMS, type FoodId, type RoomId, type ToyId } from '../config/home';
import type { Thing } from '../core/layout';
import { haptic, sfx } from '../core/feedback';
import { clamp, damp, easeInOutCubic } from '../core/util';
import { Arrange } from './arrange';
import { power } from '../core/power';
import { Bits, Bubbles } from './bits';
import { Coat } from './coat';
import { Feeding } from './feeding';
import { Playing } from './playing';
import { Parcel } from './parcel';
import { makeBlanket } from './props';
import { LANE, SPOT, bodyOf, covers, footOf, growth, heightOf, reach, route, sitSpot } from './body';
import { BACK, ROOM_W, Rooms, STEP, type Item } from './rooms';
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
  /** you tapped something that stands or hangs here */
  touched?(t: Thing): void;
  /** a lamp or a television went on or off */
  switched(t: Thing): void;
  /** Dudley has something to say */
  says(text: string): void;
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

export { SPOT };
/** nobody sleeps in armour */
const PYJAMAS: CatLook = { skin: 'dreamer' };
/** what things feel like */
type Touch = 'squeak' | 'soft' | 'bell' | 'leaf' | 'lamp' | 'wood';
const TOUCH: Record<string, Touch> = {
  duck: 'squeak',
  ...Object.fromEntries(['sofa', 'cloudSofa', 'armchair', 'hammockChair', 'giantYarn', 'teddy', 'unicorn', 'catBed', 'shellBed', 'sardineBed', 'laundry', 'teepee'].map((k) => [k, 'soft'])),
  ...Object.fromEntries(
    ['gumball', 'catBowls', 'barCart', 'panRack', 'popcornCart', 'moonPhases', 'stringLights', 'dreamcatcher', 'bottles', 'luckyCat', 'neonStar', 'arcade', 'plateWall'].map((k) => [k, 'bell']),
  ),
  ...Object.fromEntries(['plantBig', 'plantStand', 'butterflies'].map((k) => [k, 'leaf'])),
  ...Object.fromEntries(['moonLamp', 'starLamp', 'jellyLamp', 'cloudLamp'].map((k) => [k, 'lamp'])),
};
/** things he scratches, and things you hear music from */
const SCRATCH = new Set(['scratchPost', 'catTree']);
const TUNES: Record<string, number[]> = {
  piano: [0, 2, 4, 5, 7, 5, 4],
  guitar: [0, 4, 7, 4, 2],
  guitarWall: [0, 4, 7, 4, 2],
  harp: [0, 2, 4, 6, 8, 10],
  hJukebox: [0, 0, 4, 4, 5, 5, 4, 2, 2, 1, 1, 0],
  recordPlayer: [4, 2, 0, 2, 4, 4],
  musicBox: [7, 5, 4, 5, 7, 9],
  radio: [0, 2, 4, 2, 0],
  accordion: [0, 2, 4, 2],
  amplifier: [0, 0, 3],
  speaker: [0, 4, 0, 4],
};
/** garden seats, and other things that are nicer to sit on than to look at */
const SEATS = new Set(['parkBench', 'gardenChair', 'campChair', 'logSeat', 'stump', 'hayBale', 'giantYarn', 'toyChest', 'swingSet', 'bumperCar', 'circusBall', 'crate', 'hThrone', 'stNest']);
/** warm things, and things with fish in them */
const WARM = new Set(['campfire', 'fireplace', 'candles', 'bbq']);
const FISH = new Set(['hPond', 'hTank', 'aquarium', 'fishBowl', 'birdBath', 'paddlingPool', 'hGoldFountain', 'fountain']);
/** what he says when you show him something */
const SAYS: Record<string, string[]> = {
  sit: ['This one is mine now', 'Mmm, soft!', 'The best seat in the house'],
  scratch: ['Scritch, scratch!', 'My nails needed that'],
  wheel: ['Wheee! Look at me go!', 'Faster! Faster!'],
  bounce: ['Boing! Boing!', 'Higher!'],
  watch: ['Birds! Real birds!', 'Shh, this is the best part'],
  sniff: ['Smells like summer', 'Achoo! Hihi'],
  tunnel: ['You cannot see me!', 'Zooom!'],
  warm: ['Ahh… so warm', 'I could sit here all night'],
  fish: ['Hello, little fish', 'I only want to look. Really!'],
  greet: ['My best friend!', 'We talk every night, you know'],
  fight: ['Remember me, boss?', 'Who is the boss now?', 'He is much softer than I thought'],
};
const PLUSH_IDS = new Set(PLUSHES.map((p) => p.id));
/** what he thinks of his own portrait */
const PORTRAIT: Record<string, string[]> = {
  [PAINTED[1]]: ['Shh! I am asleep in that one', 'What a handsome cat. Oh, it is me!', 'We made that together, piece by piece'],
  [PAINTED[2]]: ['I sat on the moon for that one', 'My wildest dream, and it was real!', 'We made that together, piece by piece'],
};
/** on these he climbs, when they are not too high */
const LIES = new Set(['bed', 'bigBed', 'hCanopy', 'hCloudBed']);
const SPARKS: Record<Touch, string[]> = {
  squeak: ['#ffe07a', '#ffffff'],
  soft: ['#ffd0e2', '#ffffff'],
  bell: ['#ffe39a', '#fff6d8'],
  leaf: ['#8fd39a', '#bfe8b8'],
  lamp: ['#ffe39a', '#fff6d8'],
  wood: ['#ffffff', '#f3e3d0'],
};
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
  readonly arrange: Arrange;
  handle!: StageHandle;

  room = 1;
  asleep = false;
  /** no more meals for now */
  full = false;
  look: CatLook;
  w = 1;
  h = 1;
  insets = { top: 90, bottom: 190 };
  /** pixels for one unit at Dudley's distance */
  ppu = 90;
  private act: Activity | null = null;
  private focus = { x: STEP, y: 1.15, z: 1, w: 4.2, tall: 3.2, pitch: 0.135 };
  private cam = { x: STEP, y: 1.15, z: 1, w: 4.2, tall: 3.2, pitch: 0.135, peek: 0 };
  private lights = dreamyLights({ area: 4.2, shadowSize: shadowMapSize(1024) });
  private lamp = new THREE.PointLight('#ffcf9a', 0, 7, 1.5);
  private blanket = makeBlanket();
  private parcel: Parcel | null = null;
  private tucked = 0;
  private path: { way: THREE.Vector3[]; then?: () => void } | null = null;
  /** he is sitting on this */
  private on: number | null = null;
  private steps = 0;
  private faceY = 0;
  private finger: (Finger & { sx: number; sy: number; t: number; on: 'cat' | 'room' | 'act'; moved: number; stroke: number }) | null = null;
  private stroking = 0;
  private purr = 0;
  private bedTime = 0;
  private bored = 9;
  private ray = new THREE.Raycaster();
  private ndc = new THREE.Vector2();

  constructor(
    look: CatLook,
    home: { stuff: Thing[]; placed: Record<string, string> },
    first: number,
    readonly hooks: HouseHooks,
    open?: (room: number) => boolean,
  ) {
    this.look = look;
    useEnv(this.scene, 0.5);
    this.scene.add(this.lights.group, this.lamp);
    this.rooms = new Rooms(home, first, open);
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
    this.arrange = new Arrange(this);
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
  /** the line from your eye through the finger */
  beam(f: Finger): THREE.Ray {
    this.cast(f);
    return this.ray.ray;
  }
  /** the thing under the finger; `loose`: rugs count as well */
  hit(f: Finger, loose = false) {
    this.cast(f);
    return this.rooms.pick(this.ray, this.room, loose);
  }
  /** the room gives way a little to a finger that swipes */
  peek(dx: number) {
    const edge = (this.room === 0 && dx > 0) || (this.room === ROOMS.length - 1 && dx < 0);
    this.cam.peek = Math.abs(dx) > 8 ? clamp(-dx / this.ppu, -2.2, 2.2) * (edge ? 0.25 : 0.8) : 0;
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
  /** is the finger on Dudley? */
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
      // off the sofa, out of the bed or the tub first
      const r = clamp(Math.round(p.x / STEP), 0, ROOMS.length - 1);
      const [sx, sz] = sitSpot(r, [p.x - r * STEP + clamp(x - p.x, -0.9, 0.9), p.z + 0.9], this.rooms.all);
      this.path = null;
      this.on = null;
      void this.cat.jumpTo(new THREE.Vector3(r * STEP + sx, 0, sz), 0.5, 0.42).then(() => this.walk(x, z, then));
      return;
    }
    const way = route([p.x, p.z], [x, z], this.rooms.standing).map(([a, b]) => new THREE.Vector3(a, 0, b));
    this.path = { way, then };
  }
  /** what is still in front of him, in steps */
  private left(): number {
    let d = 0;
    let from = this.cat.root.position;
    for (const p of this.path?.way ?? []) {
      d += Math.hypot(p.x - from.x, p.z - from.z);
      from = p;
    }
    return d;
  }

  private stepWalk(dt: number) {
    const { cat } = this;
    const p = cat.root.position;
    if (!this.path) {
      cat.walkAmount = damp(cat.walkAmount, 0, 14, dt);
      cat.root.rotation.y = damp(cat.root.rotation.y, this.faceY, 9, dt);
      return;
    }
    const { way } = this.path;
    const d = V.copy(way[0]).sub(p);
    d.y = 0;
    const left = d.length();
    // corners are taken in passing
    if (way.length > 1 && left < 0.16) {
      way.shift();
      return;
    }
    if (left < 0.05) {
      const { then } = this.path;
      this.path = null;
      cat.setPose('sit', 0.3);
      then?.();
      return;
    }
    if (cat.currentPose !== 'stand') cat.setPose('stand', 0.18);
    const far = this.left();
    const speed = clamp(far * 3.2, 1.1, clamp(far * 0.9, 3.2, 9));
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
    if (!this.act) this.frame();
    const [x, z] = this.spot();
    this.face(this.roomId === 'bath' || this.roomId === 'bedroom' ? 0.16 : 0);
    this.walk(this.roomX + x, z, then);
  }
  /** a free place in this room, near the one he likes best */
  private spot(): [number, number] {
    return sitSpot(this.room, SPOT[this.roomId], this.rooms.standing);
  }

  /* ---------------- rooms ---------------- */

  goTo(i: number, instant = false) {
    if (i === this.room && !instant) return;
    this.stopAll();
    this.room = i;
    this.frame();
    if (instant) Object.assign(this.cam, this.focus, { peek: 0 });
    if (this.asleep) return;
    this.on = null;
    // from far away he comes running in from next door
    const p = this.cat.root.position;
    const far = p.x - this.roomX;
    if (!instant && Math.abs(far) > STEP * 0.8) p.set(this.roomX + Math.sign(far) * STEP * 0.62, 0, LANE + 0.3);
    if (instant) {
      const [x, z] = this.spot();
      this.cat.root.position.set(this.roomX + x, 0, z);
      this.home();
    } else this.home();
  }

  /** the picture the camera makes: the whole room, or closer by */
  frame(o: Partial<typeof this.focus> = {}) {
    const near = { x: this.roomX, y: 1.3, z: 1, w: 4.6, tall: 3.35, pitch: 0.15 };
    // decorating: from higher up, so you see the whole floor
    this.focus = this.arrange?.active ? { ...near, y: 1.62, z: 0, w: 6.24, tall: 7.1, pitch: 0.44, ...o } : { ...near, ...o };
  }

  private aim(dt: number) {
    const k = dt ? 1 - Math.exp(-4.2 * dt) : 1;
    const c = this.cam;
    const f = this.focus;
    c.x += (f.x + c.peek - c.x) * k;
    c.y += (f.y - c.y) * k;
    c.w += (f.w - c.w) * k;
    c.tall += (f.tall - c.tall) * k;
    c.z += (f.z - c.z) * k;
    c.pitch += (f.pitch - c.pitch) * k;
    const aspect = this.w / this.h;
    const free = Math.max(120, this.h - this.insets.top - this.insets.bottom);
    const dist = Math.max(c.w / 2 / (TAN * aspect), (c.tall * this.h) / free / 2 / TAN);
    this.ppu = this.h / (2 * dist * TAN);
    const middle = this.insets.top + free * 0.54;
    const down = (this.h / 2 - middle) / this.ppu;
    const [sin, cos] = [Math.sin(c.pitch), Math.cos(c.pitch)];
    const y = c.y - down * cos;
    const z = c.z + down * sin;
    this.camera.position.set(c.x, y + sin * dist, z + cos * dist);
    this.camera.lookAt(c.x, y, z);
    this.camera.updateMatrixWorld();
    // far corners of what is in view, at the back wall
    const half = (dist + 1 - BACK) * TAN * aspect + 0.2;
    this.camera.far = dist + 26;
    this.camera.near = Math.max(0.5, dist - 13);
    this.camera.updateProjectionMatrix();
    this.rooms.show(c.x - half, c.x + half);
    const { key } = this.lights;
    key.position.set(c.x + 3.4, 9, 7);
    key.target.position.set(c.x, 0.4, 0.2);
  }

  /* ---------------- fingers ---------------- */

  begin(id: 'feed' | 'wash' | 'play' | 'arrange' | null) {
    const next = id === 'feed' ? this.feeding : id === 'wash' ? this.washing : id === 'play' ? this.playing : id === 'arrange' ? this.arrange : null;
    if (this.act && this.act !== next) this.act.stop();
    this.act = next;
    if (next === this.playing) this.clear();
    else if (!next) this.rooms.aside(null);
  }
  get busy() {
    return !!this.act;
  }
  /** room to play: whatever stands in the front of the room steps aside */
  private clear() {
    const r = this.room;
    this.rooms.aside((t) => {
      if (t.r !== r || t.y > 0.02 || /wall|flat/.test(bodyOf(t.id).mount)) return false;
      const f = footOf(t);
      return f.z + reach(f)[1] > 0.8;
    });
  }
  stopAll() {
    // whoever is decorating goes on doing that in the next room
    if (this.act !== this.arrange) {
      this.act?.stop();
      this.act = null;
    }
    this.rooms.aside(null);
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
    if (Math.abs(f.x - s.sx) > 8) this.peek(f.x - s.sx);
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
    const bang = this.rooms.popBalloon(this.ray, this.room);
    if (bang) {
      this.bits.burst(bang.at, 22, [bang.color, '#ffffff', '#ffe39a'], { size: 0.055, speed: 3, up: 2.4, max: 1.1, g: 4 });
      sfx('balloon', { pitch: 0.9 + Math.random() * 0.3 });
      haptic('medium');
      if (!this.asleep && !this.act) {
        this.cat.lookAt(bang.at);
        this.cat.play(Math.random() < 0.6 ? 'tap' : 'happy');
        setTimeout(() => !this.act && this.cat.lookAt(null), 1100);
      }
      return;
    }
    const hit = this.hit(f);
    if (!hit) return;
    const { it, kind, at } = hit;
    const f0 = FURN_MAP[it.t.id];
    this.rooms.poke(it);
    this.hooks.touched?.(it.t);
    haptic('light');
    this.bored = Math.max(this.bored, 3);
    const touch = TOUCH[kind] ?? (f0.cat === 'plant' ? 'leaf' : it.glows.length ? 'lamp' : f0.cat === 'seat' ? 'soft' : 'wood');
    const switches = it.screens.length > 0 || (it.glows.length > 0 && f0.cat === 'light');
    if (switches) {
      // on, off, and every time something else on television
      const { off, ...rest } = it.t;
      if (it.screens.length && off) this.rooms.nextChannel();
      this.rooms.put(off ? rest : { ...rest, off: 1 });
      sfx(off ? 'homeLampOn' : 'homeLampOff');
      this.hooks.switched(this.rooms.items.get(it.t.n)!.t);
    } else if (kind === 'bbTower') {
      sfx('benStrike', { gain: 0.8, minGap: 500 });
      sfx('benChime', { delay: 0.7, gain: 0.7, minGap: 3000 });
    } else if (kind === 'bbCogs') sfx('cogTurn');
    else if (TUNES[kind]) TUNES[kind].forEach((p, i) => sfx('chime', { pitch: p, delay: i * 0.16, gain: 0.7 }));
    else if (kind === 'drumKit' || kind === 'drum' || kind === 'taikoDrum') [0, 0.16, 0.32, 0.4, 0.56].forEach((d, i) => sfx('homeKnock', { pitch: i % 2 ? 1.3 : 0.7, delay: d }));
    else if (touch === 'squeak') sfx('homeSqueak', { pitch: 0.9 + Math.random() * 0.3 });
    else if (touch === 'soft') sfx('homeBoing', { pitch: 0.9 + Math.random() * 0.25 });
    else if (touch === 'bell') sfx('homeJingle');
    else if (touch === 'leaf') sfx('homeLeaf');
    else if (touch === 'lamp') sfx('homeLampOn');
    else if (it.win) sfx('homeSlide', { pitch: 0.8 });
    else sfx('homeKnock', { pitch: 0.9 + Math.random() * 0.25 });
    if (!it.win) this.bits.burst(at, 5, SPARKS[touch], { size: 0.032, speed: 1, up: 1.4, max: 0.6 });
    if (this.asleep || this.act) return;
    if (kind === 'catBowls') this.hooks.use('bowls', f);
    else if (kind === 'tub') this.hooks.use('tub', f);
    else if (it === this.bedItem()) this.hooks.use('bed', f);
    else if (!this.useThing(it, true)) {
      this.cat.lookAt(at);
      const lines = PORTRAIT[it.t.id];
      if (lines) this.hooks.says(lines[Math.floor(Math.random() * lines.length)]);
      setTimeout(() => !this.act && this.cat.lookAt(null), 1500);
    }
  }

  /** what he can do with a thing: scratch it, sit on it, run in it … False: only look at it. */
  private canUse(it: Item): 'scratch' | 'wheel' | 'bounce' | 'sit' | 'watch' | 'sniff' | 'tunnel' | 'warm' | 'fish' | 'greet' | 'fight' | null {
    const f = FURN_MAP[it.t.id];
    const kind = splitKind(f.pieces?.at(-1)?.[0] ?? '')[0];
    const { mount, tops } = bodyOf(it.t.id);
    if (SCRATCH.has(kind)) return 'scratch';
    if (kind === 'hWheel') return 'wheel';
    if (kind === 'trampoline') return 'bounce';
    if (kind === 'hTunnel') return 'tunnel';
    if (FISH.has(kind)) return 'fish';
    if (WARM.has(kind) && it.t.y < 0.02) return 'warm';
    if (it.screens.length) return 'watch';
    if (mount === 'wall' || it.t.y > 0.02) return null;
    if (mount === 'flat') return 'sit';
    if (f.cat === 'plant' || kind === 'flowerBed' || kind === 'roseBush') return 'sniff';
    if (PLUSH_IDS.has(kind)) return 'fight';
    if (f.cat === 'friend') return 'greet';
    if (f.cat === 'seat' || LIES.has(kind) || SEATS.has(kind)) return 'sit';
    // an empty table is a seat with a view
    if (tops.length === 1 && heightOf(it.t) < 1.7 && !this.rooms.all.some((o) => o.r === it.t.r && o.y > 0.02 && covers(footOf(it.t), o.x, o.z))) return 'sit';
    return null;
  }

  /** He shows you what it is for. */
  private useThing(it: Item, asked = false): boolean {
    const what = this.canUse(it);
    if (!what || this.act || this.asleep) return false;
    if (asked && Math.random() < 0.6) {
      const lines = SAYS[what];
      setTimeout(() => !this.act && this.hooks.says(lines[Math.floor(Math.random() * lines.length)]), what === 'sit' || what === 'bounce' ? 1500 : 900);
    }
    const { cat } = this;
    const t = it.t;
    const foot = footOf(t);
    const [rx, rz] = reach(foot);
    const x = t.r * STEP + t.x;
    const near = (dx: number, dz: number): [number, number] => {
      const [a, b] = sitSpot(t.r, [t.x + dx, t.z + dz], this.rooms.all);
      return [t.r * STEP + a, b];
    };
    const still = () => !this.act && !this.path && !this.asleep;
    this.bored = 6;
    this.cat.lookAt(null);
    // the camera looks along
    this.frame({ x: this.roomX + clamp(t.x * 0.5, -0.8, 0.8) });
    if (what === 'sit') {
      const top = this.topOf(it);
      if (top === null) return false;
      const [px, pz] = near(clamp(-t.x, -0.4, 0.4), rz + 0.5);
      const seat = new THREE.Vector3(x + Math.sin((t.t * Math.PI) / 12) * foot.d * 0.12, top, t.z + Math.cos((t.t * Math.PI) / 12) * foot.d * 0.12);
      const ry = Math.atan2(Math.sin((t.t * Math.PI) / 12), Math.cos((t.t * Math.PI) / 12));
      this.walk(px, pz, () => {
        if (!still()) return;
        this.face(clamp(ry, -1.1, 1.1));
        if (top < 0.08) {
          this.walk(x, t.z, () => cat.play('happy'));
          return;
        }
        void cat.jumpTo(seat, 0.55 + top * 0.25, 0.5).then(() => {
          if (!this.rooms.items.has(t.n)) return;
          this.on = t.n;
          this.rooms.poke(it);
          sfx(FURN_MAP[t.id].cat === 'seat' ? 'homeBoing' : 'homeKnock');
          cat.play(Math.random() < 0.5 ? 'happy' : 'stretch');
        });
      });
      this.bored = 11;
    } else if (what === 'scratch') {
      const left = t.x > 0;
      const [px, pz] = near((left ? -1 : 1) * (rx + 0.45), 0.7);
      this.walk(px, pz, () => {
        if (!still()) return;
        this.face(Math.atan2(x - px, 0.6));
        for (const k of [150, 720, 1290])
          setTimeout(() => {
            if (!still()) return;
            cat.play('pawReach');
            sfx('homeScratch', { delay: 0.2 });
          }, k);
        setTimeout(() => {
          this.face(0);
          if (still()) cat.play('happy');
        }, 2300);
      });
    } else if (what === 'wheel') {
      const [px, pz] = near(0, rz + 0.5);
      this.walk(px, pz, () => {
        if (!still()) return;
        void cat.jumpTo(new THREE.Vector3(x, 0.3 * growth(t.s), t.z + 0.05), 0.5, 0.45).then(() => {
          this.face(Math.PI / 2);
          this.running = 4.2;
          this.on = t.n;
          it.spin = 4.6;
          cat.setPose('stand', 0.2);
        });
      });
      this.bored = 12;
    } else if (what === 'bounce') {
      const [px, pz] = near(0, rz + 0.5);
      const top = (this.topOf(it) ?? 0.5) - 0.03;
      this.walk(px, pz, () => {
        const hop = (n: number) => {
          if (!still()) return;
          void cat.jumpTo(new THREE.Vector3(x, top, t.z), 0.7 + n * 0.35, 0.55).then(() => {
            this.on = t.n;
            this.rooms.poke(it);
            sfx('homeBoing', { pitch: 0.9 + n * 0.12 });
            if (n < 4 && still()) hop(n + 1);
            else if (still()) cat.play('happy');
          });
        };
        hop(0);
      });
      this.bored = 10;
    } else if (what === 'tunnel') {
      // in on one side, a bump that travels, and out on the other
      const a = (t.t * Math.PI) / 12;
      const s = cat.root.position.x < x ? -1 : 1;
      const end = (k: number): [number, number] => {
        const [ex, ez] = sitSpot(t.r, [t.x + Math.cos(a) * k * (foot.w + 0.35), t.z - Math.sin(a) * k * (foot.w + 0.35) + 0.2], this.rooms.standing);
        return [t.r * STEP + ex, ez];
      };
      const [ix, iz] = end(s);
      const [ox, oz] = end(-s);
      this.walk(ix, iz, () => {
        if (!still()) return;
        cat.root.visible = cat.tailGroup.visible = false;
        sfx('homeBoxIn');
        for (const k of [120, 420, 720])
          setTimeout(() => {
            if (!this.rooms.items.has(t.n)) return;
            this.rooms.poke(it);
            sfx('homeSoft', { pitch: 1 + k / 2000 });
          }, k);
        setTimeout(() => {
          cat.root.visible = cat.tailGroup.visible = true;
          if (!still()) return;
          cat.root.position.set(ox, 0, oz);
          this.face(0);
          cat.play('happy');
          sfx('homeBoing', { pitch: 1.2 });
        }, 1050);
      });
      this.bored = 9;
    } else if (what === 'warm') {
      const [px, pz] = near(t.x > 0 ? -rx - 0.7 : rx + 0.7, rz * 0.4);
      this.walk(px, pz, () => {
        if (!still()) return;
        this.face(x > px ? 0.7 : -0.7);
        setTimeout(() => still() && cat.play('stretch'), 500);
        setTimeout(() => still() && cat.play('yawn'), 2300);
      });
      this.bored = 10;
    } else if (what === 'fish') {
      const [px, pz] = near(t.x > 0 ? -rx * 0.5 : rx * 0.5, rz + 0.55);
      this.walk(px, pz, () => {
        if (!still()) return;
        this.face(x > px ? 0.8 : -0.8);
        cat.lookAt(new THREE.Vector3(x, Math.max(0.3, t.y + heightOf(t) * 0.5), t.z));
        setTimeout(() => still() && cat.play('pawReach'), 1100);
        setTimeout(() => {
          if (!this.rooms.items.has(t.n)) return;
          this.rooms.poke(it);
          sfx('homeSplash', { gain: 0.35 });
        }, 1500);
        setTimeout(() => !this.act && cat.lookAt(null), 3600);
      });
      this.bored = 9;
    } else if (what === 'greet') {
      const [px, pz] = near((t.x > 0 ? -1 : 1) * (rx + 0.55), 0.3);
      this.walk(px, pz, () => {
        if (!still()) return;
        this.face(Math.atan2(x - px, 0.7));
        cat.play('meow');
        setTimeout(() => {
          if (!this.rooms.items.has(t.n)) return;
          this.rooms.poke(it);
          cat.fx.burst('heart', 3);
          sfx('homeSqueak', { pitch: 0.7 + (t.n % 7) * 0.12 });
        }, 900);
        setTimeout(() => {
          this.face(0);
          if (still()) cat.play('happy');
        }, 1900);
      });
      this.bored = 9;
    } else if (what === 'fight') {
      // three swipes with a soft paw, a hop from the boss, and then a hug
      const [px, pz] = near((t.x > 0 ? -1 : 1) * (rx + 0.5), 0.35);
      this.walk(px, pz, () => {
        if (!still()) return;
        this.face(Math.atan2(x - px, 0.6));
        const hit = (i: number) => {
          if (!still() || !this.rooms.items.has(t.n)) return;
          if (i === 3) {
            cat.fx.burst('heart', 4);
            this.face(0);
            cat.play('happy');
            return;
          }
          cat.play('pawReach');
          setTimeout(() => {
            if (!this.rooms.items.has(t.n)) return;
            this.rooms.poke(it);
            this.bits.burst(new THREE.Vector3(x, 0.7, t.z + 0.2), 8, ['#ffe39a', '#ffffff', '#ff9fc8'], { size: 0.05, speed: 1.8, up: 1.8, max: 0.6 });
            sfx('homeSqueak', { pitch: 0.75 + i * 0.18 });
          }, 260);
          setTimeout(() => hit(i + 1), 820);
        };
        hit(0);
      });
      this.bored = 10;
    } else if (what === 'watch') {
      if (it.t.off) return false;
      const [px, pz] = near(clamp(-t.x * 0.3, -0.6, 0.6), 2.6);
      this.walk(px, pz, () => {
        this.face(x > px ? 0.7 : -0.7);
        cat.lookAt(new THREE.Vector3(x, 1.8, t.z));
        setTimeout(() => still() && cat.play('nod'), 1300);
        setTimeout(() => !this.act && cat.lookAt(null), 5200);
      });
      this.bored = 9;
    } else {
      const left = t.x > 0;
      const [px, pz] = near((left ? -1 : 1) * (rx + 0.35), 0.4);
      this.walk(px, pz, () => {
        if (!still()) return;
        this.face(Math.atan2(x - px, 0.7));
        setTimeout(() => {
          if (!still()) return;
          cat.play('nod');
          this.rooms.poke(it);
          sfx('homeLeaf');
        }, 400);
        setTimeout(() => this.face(0), 1900);
      });
    }
    return true;
  }
  private running = 0;

  /** how high the seat is: straight down on the middle of it */
  private topOf(it: Item): number | null {
    const [t, f] = [it.t, footOf(it.t)];
    if (bodyOf(t.id).mount === 'flat') return 0.05;
    const a = (t.t * Math.PI) / 12;
    const down = new THREE.Vector3(0, -1, 0);
    const found: number[] = [];
    // a few feelers next to each other: a pillow or a heart on the back is not the seat
    for (const k of [0, 0.12, 0.24, 0.36]) {
      const ray = new THREE.Raycaster(new THREE.Vector3(t.r * STEP + t.x + Math.sin(a) * f.d * k, 9, t.z + Math.cos(a) * f.d * k), down);
      const hits = ray.intersectObject(it.group, true).filter((h) => h.object.name !== 'contactShadow');
      // under a canopy the first thing you meet is the cloth
      const y = hits.map((h) => h.point.y).find((v) => v < 1.95 * growth(t.s));
      if (y !== undefined && y > 0.1) found.push(y);
    }
    found.sort((p, q) => p - q);
    return found.length ? found[Math.floor((found.length - 1) / 2)] : null;
  }

  /** Something was put down: he looks up, and steps aside when it stands on his spot. */
  startle(t: Thing) {
    if (this.asleep || t.r !== this.room) return;
    const p = this.cat.root.position;
    V.set(t.r * STEP + t.x, bodyOf(t.id).mount === 'wall' ? t.y : 0.6, bodyOf(t.id).mount === 'wall' ? BACK : t.z);
    this.cat.lookAt(V.clone());
    setTimeout(() => this.cat.lookAt(null), 1700);
    const things = this.rooms.all;
    const stands = this.on !== null && !this.rooms.items.has(this.on);
    const inside = p.y < 0.02 && things.some((o) => o.r === this.room && o.y < 0.02 && !/flat|wall/.test(bodyOf(o.id).mount) && covers(footOf(o), p.x - o.r * STEP, p.z, 0.25));
    if (inside || stands || this.on === t.n) setTimeout(() => !this.path && !this.asleep && this.home(), 260);
    else if (Math.random() < 0.35 && !this.path) setTimeout(() => !this.path && !this.asleep && this.cat.play(Math.random() < 0.5 ? 'happy' : 'nod'), 500);
  }

  /** Left alone he finds something to do. */
  private idle(dt: number) {
    const busy = this.act && this.act !== this.arrange;
    if (this.running > 0) {
      // a run in the wheel: he gets nowhere, very fast
      this.running -= dt;
      this.cat.walkAmount = damp(this.cat.walkAmount, 1, 9, dt);
      this.cat.walkSpeed = 2;
      this.steps += dt * 7;
      if (this.steps > 1) {
        this.steps = 0;
        sfx('homeStep', { pitch: 1.2, minGap: 90 });
      }
      if (this.running <= 0 && !this.path) this.home(() => this.cat.play('happy'));
      return;
    }
    if (busy || this.path || this.asleep || this.finger || this.stroking > 0 || this.cat.isJumping) {
      this.bored = Math.max(this.bored, 5);
      return;
    }
    this.bored -= dt;
    if (this.bored > 0) return;
    this.bored = 7 + Math.random() * 7;
    const p = this.cat.root.position;
    const [x, z] = this.spot();
    const pick = Math.random();
    // his own house: he sits on the sofa, watches television and smells the flowers
    const uses = this.act ? [] : [...this.rooms.items.values()].filter((it) => it.t.r === this.room && it.t.n !== this.on && !FURN_MAP[it.t.id].tub && this.canUse(it));
    if (uses.length && pick < 0.5 && this.useThing(uses[Math.floor(Math.random() * uses.length)])) return;
    if (this.on !== null && pick < 0.75) this.cat.play(pick < 0.6 ? 'yawn' : 'stretch');
    else if (p.y > 0.02 || Math.hypot(p.x - this.roomX - x, p.z - z) > 0.4) this.home();
    else if (pick < 0.65) {
      const [tx, tz] = sitSpot(this.room, [(Math.random() - 0.5) * 3, 0.5 + Math.random() * 1.6], this.rooms.all);
      this.face(tx > x ? 0.5 : -0.5);
      this.walk(this.roomX + tx, tz);
    } else this.cat.play(pick < 0.75 ? 'stretch' : pick < 0.84 ? 'yawn' : pick < 0.94 ? 'meow' : 'nod');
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

  /** the bed he sleeps in: the newest one in the bedroom */
  private bedItem(): Item | undefined {
    return this.rooms.find(3, (t) => FURN_MAP[t.id].need === 'bed');
  }
  private bed() {
    const it = this.bedItem();
    const t = it?.t;
    if (!it || !t) return { x: 3 * STEP, y: 0, z: 0.4, ry: 0 };
    const g = growth(t.s);
    // how high he lies on every bed, and how far from its middle
    const [y, dz] = ({ 'nBed-shell': [0.7, 0.1], 'nBed-sardine': [0.62, 0.15], 'nBed-basket': [0.5, -0.18], 'nBed-mint': [0.5, -0.18] } as Record<string, [number, number]>)[t.id] ?? [
      (this.topOf(it) ?? 0.6) / g + 0.02,
      0.25,
    ];
    const a = (t.t * Math.PI) / 12;
    // whatever way the bed is turned: we want to see his face
    const turn = Math.atan2(Math.sin(a), Math.cos(a));
    return { x: 3 * STEP + t.x + Math.sin(a) * dz * g, y: y * g, z: t.z + Math.cos(a) * dz * g, ry: clamp(turn, -1, 1) + 0.05 };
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
    const [bx, bz] = sitSpot(3, [b.x - 3 * STEP - 0.9, b.z + 1.5], this.rooms.all);
    this.walk(3 * STEP + bx, bz, () => {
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
    // the light of the lamp that is really there
    if (n > 0.01) {
      const l = this.rooms.find(3, (q) => !q.off && FURN_MAP[q.id].cat === 'light');
      const [lx, ly, lz] = l ? [l.t.x, bodyOf(l.t.id).mount === 'wall' ? l.t.y : l.t.y + heightOf(l.t) * 0.8, bodyOf(l.t.id).mount === 'wall' ? BACK : l.t.z] : [1.8, 1.9, -1.5];
      this.lamp.position.set(3 * STEP + lx * 0.92, Math.max(1.2, ly), Math.min(LANE, lz + 0.75));
      this.lamp.intensity = n * (l ? 9 : 5);
    }
    // the blanket creeps up over him
    this.tucked = damp(this.tucked, this.asleep && this.cat.currentPose === 'sleep' ? 1 : 0, 3.4, dt);
    if (this.tucked < 0.02 && !this.asleep) this.blanket.visible = false;
    if (this.blanket.visible) {
      const k = easeInOutCubic(this.tucked);
      const r = this.cat.root;
      const breathe = 1 + Math.sin(t * 1.6) * 0.03;
      this.blanket.position
        .set(0, 0.02, -0.58 + (1 - k) * -0.5)
        .applyEuler(r.rotation)
        .add(r.position);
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
    this.parcel?.update(dt);
    this.cat.update(dt);
    const head = this.toScreen(this.cat.headInner.localToWorld(V.set(0, 1.05, 0)).clone());
    this.hooks.head(head.x, head.y);
  }

  setLook(look: CatLook) {
    this.look = look;
    if (!this.washing.bare && !this.asleep) this.cat.setLook(look);
  }

  /** a visitor leaves something behind, next to him */
  present(wrap: number, landed: () => void) {
    this.parcel?.dispose();
    const c = this.cat.root.position;
    const side = c.x > this.roomX ? -1 : 1;
    const at = new THREE.Vector3(this.inside(c.x + side * 1.25, 0.8), 0, Math.min(2.2, c.z + 0.5));
    this.parcel = new Parcel(this.bits, at, wrap, landed);
    this.scene.add(this.parcel.group);
    this.cat.lookAt(at.clone().setY(1.4));
    setTimeout(() => !this.act && this.cat.lookAt(null), 2600);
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
    this.arrange.dispose();
    this.coat.dispose();
    this.cat.dispose();
    this.bits.dispose();
    this.bubbles.dispose();
    this.rooms.dispose();
    this.parcel?.dispose();
    disposeObject(this.blanket);
    this.lights.key.shadow.map?.dispose();
  }
}

const NIGHT = new THREE.Color('#7f8df0');
