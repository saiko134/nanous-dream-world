/**
 * Dream Rooms game engine. Tap the box and the things inside fly out and
 * float in bubbles around the room; drag each one to where it belongs.
 * Working out where everything goes is the puzzle, and a drop in the wrong
 * place counts as a miss. Nothing gives the answer away, unless you buy a hint:
 * then one thing shines in its place. Smart snapping, juicy landings,
 * autosave, the cat companion and the completion sequence live here; React
 * only renders the HUD around it.
 */
import * as THREE from 'three';
import { stage, type StageHandle } from '../../three/stage';
import { useEnv } from '../../three/env';
import { Sparkles } from '../../three/sparkles';
import { contactShadowTexture, moveTo, standIns } from '../../three/builder';
import { easeOutBack, easeOutCubic, easeInOutCubic, damp, clamp, hashString } from '../../core/util';
import { sfx, haptic, materialSfx } from '../../core/feedback';
import { power } from '../../core/power';
import type { CatLook } from '../../cat/CatRig';
import { itemDef } from './items';
import type { ResolvedRoom, Slot } from './roomDef';
import { buildRoomScene, applySlot, IsoView, ISO_DIR, type Insets, type RoomScene } from './roomScene';
import { RoomCat } from './roomCat';
import { makeBox, type BoxModel } from './boxModel';
import type { PostCtx } from './itemTypes';
import { airSpots, convexHull, hullDistance, type Pt, type Rect } from './air';

export interface AirEntry {
  uid: string;
  slot: string;
  kind: string;
  v?: number | string;
  key: string;
}

export type BoxState = 'enter' | 'closed' | 'open' | 'leaving' | 'none';
export type Phase = 'play' | 'celebrate' | 'view';

export interface DRSnapshot {
  /** items floating in the air */
  air: number;
  capacity: number;
  placed: number;
  total: number;
  boxState: BoxState;
  boxesLeft: number;
  inBox: number;
  unpacked: number;
  dragging: boolean;
  misses: number;
  phase: Phase;
  toast: { id: number; text: string } | null;
  combo: { id: number; n: number } | null;
  /** a label that floats up from a spot in the room (container px) */
  float: { id: number; text: string; x: number; y: number } | null;
  /** right placements in a row since the last miss */
  streak: number;
  /** the streak challenge has been earned */
  streakDone: boolean;
  /** a bought hint is showing */
  help: boolean;
}

export interface DRResume {
  /** which version of the room this was: a room that has changed since starts again */
  room?: string;
  placed: string[];
  air: { uid: string; slot: string }[];
  unpacked: number;
  elapsedMs: number;
  misses: number;
  streak?: number;
  streakDone?: boolean;
  /** hints bought so far, and the thing the last one is still about */
  hints?: number;
  help?: string;
}

/** short fingerprint of a room: what is in it and in which order it is unpacked */
export const roomStamp = (room: ResolvedRoom) => `${room.slots.length}-${hashString(room.order.join() + room.slots.map((s) => s.key).join())}`;

export interface DREvents {
  onSave(r: DRResume): void;
  onComplete(r: { timeMs: number; misses: number; streak: boolean; hints: number }): void;
  onStat?(k: 'objectsPlaced' | 'boxesOpened'): void;
}

interface Tween {
  t: number;
  dur: number;
  fn: (u: number) => void;
  done?: () => void;
  delay?: number;
}

type FloatMode = 'fly' | 'air' | 'drag' | 'back';

interface Floater {
  e: AirEntry;
  obj: THREE.Group;
  bubble: THREE.Sprite;
  spot: number;
  /** screen position (container px) and spring velocity */
  x: number;
  y: number;
  vx: number;
  vy: number;
  mode: FloatMode;
  age: number;
  phase: number;
  /** current world scale (eases between floating and real size) */
  s: number;
  grow: number;
  bubbleK: number;
  squash: number;
  spin: number;
  spinV: number;
  fly: { t: number; dur: number; x0: number; y0: number; cx: number; cy: number } | null;
  snapIn: boolean;
}

interface Drag {
  f: Floater;
  pointerId: number;
  startX: number;
  startY: number;
  sx: number;
  sy: number;
  started: boolean;
  mouse: boolean;
  obj: THREE.Group | null;
  cand: Slot[];
  snapped: Slot | null;
  near: Slot | null;
  targetPos: THREE.Vector3;
  targetRot: number;
  /** carried feel: heading, swing (roll/pitch springs) and finger speed */
  yaw: number;
  roll: number;
  rollV: number;
  pitch: number;
  pitchV: number;
  lx: number;
  ly: number;
  vx: number;
  vy: number;
  /** snap "bump" (1 → 0), sparkle-trail timer and the scale without effects */
  pop: number;
  trail: number;
  base: number;
}

const tmpV = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();
const MAX_AIR = 8;

let bubbleTex: THREE.Texture | null = null;
function bubbleTexture() {
  if (bubbleTex) return bubbleTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 62);
  grd.addColorStop(0, 'rgba(255,255,255,0.62)');
  grd.addColorStop(0.55, 'rgba(255,246,252,0.42)');
  grd.addColorStop(0.8, 'rgba(244,214,255,0.32)');
  grd.addColorStop(0.92, 'rgba(255,255,255,0.85)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.beginPath();
  g.arc(64, 64, 62, 0, Math.PI * 2);
  g.fill();
  // iridescent rim + a glossy highlight
  g.lineWidth = 3;
  const rim = g.createLinearGradient(0, 0, 128, 128);
  rim.addColorStop(0, 'rgba(160,200,255,0.75)');
  rim.addColorStop(0.5, 'rgba(255,170,220,0.75)');
  rim.addColorStop(1, 'rgba(255,230,150,0.75)');
  g.strokeStyle = rim;
  g.beginPath();
  g.arc(64, 64, 56, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.9)';
  g.beginPath();
  g.ellipse(40, 34, 15, 7, -0.7, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(30, 52, 3.5, 0, Math.PI * 2);
  g.fill();
  bubbleTex = new THREE.CanvasTexture(c);
  bubbleTex.colorSpace = THREE.SRGBColorSpace;
  return bubbleTex;
}

/** soft glowing ring for landing shockwaves */
let ringTex: THREE.Texture | null = null;
function ringTexture() {
  if (ringTex) return ringTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,0)');
  grd.addColorStop(0.55, 'rgba(255,255,255,0.04)');
  grd.addColorStop(0.8, 'rgba(255,255,255,0.95)');
  grd.addColorStop(0.88, 'rgba(255,255,255,0.55)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  ringTex = new THREE.CanvasTexture(c);
  ringTex.colorSpace = THREE.SRGBColorSpace;
  return ringTex;
}
/** soft round glow for landing flashes */
let glowTex: THREE.Texture | null = null;
function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.25, 'rgba(255,248,230,0.55)');
  grd.addColorStop(0.6, 'rgba(255,235,245,0.15)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}
/** What a hint shows: the thing itself as a little golden statue, also through whatever stands in front. */
function glowGlass(behind: boolean) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: !behind,
    depthFunc: behind ? THREE.GreaterDepth : THREE.LessEqualDepth,
    uniforms: { uBeat: { value: 0 }, uShow: { value: 0 } },
    vertexShader: `
      varying vec3 vN;
      varying float vY;
      void main() {
        vN = normalize(normalMatrix * normal);
        vec4 w = modelMatrix * vec4(position, 1.0);
        vY = w.y;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform float uBeat;
      uniform float uShow;
      varying vec3 vN;
      varying float vY;
      void main() {
        vec3 n = normalize(vN);
        float rim = pow(1.0 - abs(n.z), 2.2);
        float light = clamp(0.5 + 0.42 * n.y + 0.3 * n.x, 0.0, 1.0);
        // a gleam runs up along it
        float band = smoothstep(0.86, 1.0, sin(vY * 3.2 - uBeat * 3.4));
        vec3 col = mix(vec3(0.6, 0.2, 0.008), vec3(1.0, 0.66, 0.1), light);
        col = mix(col, vec3(1.0, 0.9, 0.5), max(rim * 0.75, band * 0.85));
        float a = (0.74 + 0.12 * sin(uBeat * 4.0)) * uShow;
        gl_FragColor = vec4(col, a * ${behind ? '0.4' : '1.0'});
        #include <colorspace_fragment>
      }`,
  });
}
const GOLD_FX = ['#ffe9a8', '#ffcf5c', '#fffaf0', '#ffb84d'];

const FX_PLANE = new THREE.PlaneGeometry(1, 1);
const UP = new THREE.Vector3(0, 1, 0);
const qA = new THREE.Quaternion();
const qB = new THREE.Quaternion();
const qC = new THREE.Quaternion();
const camFwd = new THREE.Vector3();
const camRight = new THREE.Vector3();

/** Every placement plays the next note: decorating a room plays a little tune. */
const MELODY = [0, 2, 3, 4, 3, 2, 3, 5, 4, 3, 2, 3, 4, 5, 6, 5, 4, 5, 6, 7, 6, 5, 3, 5];

const COMBO_WORDS = ['', '', '', 'Nice!', 'Lovely!', 'Great!', 'Wonderful!', 'Amazing!', 'Dreamy!', 'Magical!'];
export const comboWord = (n: number) => COMBO_WORDS[Math.min(n, COMBO_WORDS.length - 1)];

export class DreamRoomGame {
  rs: RoomScene;
  view: IsoView;
  cat: RoomCat;
  private handle: StageHandle;
  private dragScene = new THREE.Scene();
  private boxScene = new THREE.Scene();
  private boxCam = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
  private box: BoxModel;
  private boxRect: Rect | null = null;
  private keep: Rect[] = [];
  private insets: Insets = { top: 90, bottom: 170, left: 12, right: 12 };
  private fxWorld: Sparkles;
  private fxTop: Sparkles;
  private fxBox: Sparkles;
  private tweens: Tween[] = [];
  private ring: THREE.Mesh;
  private blob: THREE.Mesh;
  private drag: Drag | null = null;
  private placed = new Set<string>();
  private slotById: Map<string, Slot>;
  private floaters: Floater[] = [];
  private spots: Pt[] = [];
  private floatPx = 72;
  private airPlane: THREE.Plane;
  private unpacked = 0;
  private boxState: BoxState = 'none';
  private boxAnim = { t: 0, wobble: 0, open: 0, scale: 1, y: 0 };
  private popQueue = 0;
  private popping = false;
  private toast: DRSnapshot['toast'] = null;
  private comboSnap: DRSnapshot['combo'] = null;
  private floatSnap: DRSnapshot['float'] = null;
  private note = 0;
  private ms = { half: false, last: false };
  private combo = 0;
  private lastPlaceT = -10;
  private clock = 0;
  private phase: Phase = 'play';
  private idleT = 0;
  elapsedMs = 0;
  misses = 0;
  paused = false;
  /** right placements in a row, and whether the room's streak goal was reached */
  private streak = 0;
  private streakDone = false;
  /** the thing a hint is about, and its shining shape in the room */
  private help: { uid: string; slot: Slot; ghost: THREE.Group; t: number; ring: number; star: number } | null = null;
  private glass: THREE.ShaderMaterial[] = [];
  /** hints bought in this room */
  private hints = 0;
  /** the thing the player tried or tapped last: that is what a hint should be about */
  private asked = '';
  private listeners = new Set<() => void>();
  private snap: DRSnapshot;
  private pointers = new Map<number, { x: number; y: number; sx: number; sy: number; t: number }>();
  private pinch: { d: number; z: number; mx: number; my: number } | null = null;
  private lastTap = { t: 0, x: 0, y: 0 };
  private moved = false;
  private disposed = false;
  private rings: THREE.Mesh[] = [];
  private flashes: THREE.Sprite[] = [];
  private fxMats: THREE.Material[] = [];
  /** things still in the boxes whose model has not been made yet */
  private toPrepare: Slot[] = [];
  private rest = 0;
  private camTween: { from: { z: number; px: number; py: number }; to: { z: number; px: number; py: number }; t: number; dur: number } | null = null;

  constructor(
    private container: HTMLElement,
    readonly room: ResolvedRoom,
    look: CatLook,
    art: PostCtx['art'],
    resume: DRResume | null,
    private events: DREvents,
  ) {
    this.rs = buildRoomScene(room, art, { batch: true });
    this.slotById = new Map([...room.slots, ...room.fixed].map((s) => [s.id, s]));
    this.view = new IsoView(room);
    this.fxWorld = new Sparkles(this.rs.scene);
    this.fxTop = new Sparkles(this.dragScene);
    this.fxBox = new Sparkles(this.boxScene);
    this.airPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(ISO_DIR, new THREE.Vector3(room.W / 2, room.H * 0.35, room.D / 2));

    // overlay scenes get their own light so floating/dragged items look identical
    useEnv(this.dragScene, 0.45);
    this.dragScene.add(new THREE.HemisphereLight('#fff4fb', '#c9a8e0', 1.25));
    const dl = new THREE.DirectionalLight('#fff1e0', 2.0);
    dl.position.set(6, 11, 9);
    this.dragScene.add(dl);

    useEnv(this.boxScene, 0.5);
    this.boxScene.add(new THREE.HemisphereLight('#fff4fb', '#c9a8e0', 1.4));
    const bl = new THREE.DirectionalLight('#fff1e0', 2.2);
    bl.position.set(3, 6, 4);
    this.boxScene.add(bl);
    this.box = makeBox();
    moveTo(this.box.group, 'box');
    this.boxScene.add(this.box.group);
    const boxShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshBasicMaterial({ map: contactShadowTexture(), transparent: true, depthWrite: false, opacity: 0.8 }));
    boxShadow.rotation.x = -Math.PI / 2;
    boxShadow.position.y = 0.002;
    boxShadow.name = 'boxShadow';
    this.boxScene.add(boxShadow);
    this.boxCam.position.set(2.5, 2.25, 3.1);
    this.boxCam.lookAt(0, 0.62, 0);

    // snap ring + hover shadow
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.5, 48),
      new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    );
    this.ring.renderOrder = 5;
    this.dragScene.add(this.ring);
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: contactShadowTexture(), transparent: true, depthWrite: false, opacity: 0 }));
    this.blob.rotation.x = -Math.PI / 2;
    this.blob.renderOrder = 1;
    this.dragScene.add(this.blob);

    // shaders for everything that will come out of the boxes
    this.rs.scene.add(standIns(['glow', 'matte', 'satin', 'gloss']));
    const bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTexture(), transparent: true, depthWrite: false }));
    bubble.visible = false;
    this.dragScene.add(standIns(undefined, 'air'), bubble);

    // ripples and flashes are made once and used again and again
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(
        FX_PLANE,
        new THREE.MeshBasicMaterial({ map: ringTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }),
      );
      m.renderOrder = 6;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.renderOrder = 30;
      m.visible = s.visible = false;
      this.rs.scene.add(m, s);
      this.rings.push(m);
      this.flashes.push(s);
      this.fxMats.push(m.material as THREE.Material, s.material);
    }

    // cat
    this.cat = new RoomCat(room, look, this.rs.shell.sills);
    this.rs.scene.add(this.cat.cat.root);

    // restore
    if (resume) this.restore(resume);
    const total = room.slots.length;
    this.ms.half = this.placed.size >= total / 2;
    this.ms.last = total - this.placed.size <= 3;
    this.note = this.placed.size;
    this.rs.setLit(this.warmth());
    this.cat.rebuild(this.placed);
    this.cat.placeAtStart();
    this.boxState = this.unpacked < room.order.length ? 'enter' : 'none';
    if (this.boxState === 'enter') {
      this.boxAnim.t = 0;
      if (this.boxInfo().inBox < this.boxInfo().size) {
        this.boxState = 'open';
        this.box.setOpen(1);
      }
    }

    this.snap = this.makeSnap();
    this.handle = stage.attach(container, {
      scene: this.rs.scene,
      camera: this.view.camera,
      update: (dt, t) => this.update(dt, t),
      resize: (w, h) => {
        this.view.fit(w, h, this.insets);
        this.layoutAir();
      },
      afterRender: (r, w, h) => this.afterRender(r, w, h),
      maxPixelRatio: 2,
      clearColor: null,
      warmUp: true,
      warmScenes: [
        [this.dragScene, this.view.camera],
        [this.boxScene, this.boxCam],
      ],
    });
    // the first things out of the boxes come first
    const slots = new Map(room.slots.map((q) => [q.id, q]));
    this.toPrepare = room.order.slice(this.unpacked).map((id) => slots.get(id)!);
    container.addEventListener('pointerdown', this.onCanvasDown);
    container.addEventListener('wheel', this.onWheel, { passive: false });
    if (this.placed.size === room.slots.length) this.startCelebrate(true);
  }

  private restore(resume: DRResume) {
    const room = this.room;
    for (const id of resume.placed ?? []) {
      const s = room.slots.find((x) => x.id === id);
      if (s && !this.placed.has(id)) {
        this.rs.place(s);
        this.placed.add(id);
      }
    }
    this.unpacked = Math.min(resume.unpacked ?? 0, room.order.length);
    const entries: AirEntry[] = [];
    for (const t of resume.air ?? []) {
      const s = room.slots.find((x) => x.id === t.slot);
      if (s) entries.push(this.entryFor(t.uid, s));
    }
    this.elapsedMs = resume.elapsedMs ?? 0;
    this.misses = resume.misses ?? 0;
    this.streak = resume.streak ?? (this.misses ? 0 : this.placed.size);
    this.streakDone = !!resume.streakDone || this.streak >= room.streak;
    this.hints = resume.hints ?? 0;
    // sanity: every unplaced slot must be either floating or still packed
    const need = room.slots.filter((s) => !this.placed.has(s.id)).length;
    if (need !== entries.length + (room.order.length - this.unpacked)) {
      entries.length = 0;
      const remaining = new Map<string, number>();
      for (const s of room.slots) if (!this.placed.has(s.id)) remaining.set(s.key, (remaining.get(s.key) ?? 0) + 1);
      for (let i = this.unpacked; i < room.order.length; i++) {
        const k = room.slots.find((x) => x.id === room.order[i])!.key;
        remaining.set(k, (remaining.get(k) ?? 0) - 1);
      }
      let n = 0;
      for (const s of room.slots) {
        if (this.placed.has(s.id)) continue;
        const left = remaining.get(s.key) ?? 0;
        if (left > 0) {
          entries.push(this.entryFor(`r${n++}`, s));
          remaining.set(s.key, left - 1);
        }
      }
    }
    for (const e of entries) this.addFloater(e, 'air');
    // a hint that has been paid for is still there
    const f = resume.help ? this.floaters.find((x) => x.e.uid === resume.help) : null;
    if (f && this.candidates(f.e.key).length) this.showHelp(f);
  }

  /* ------------------------------------------------------------ */
  /* State for React                                                */
  /* ------------------------------------------------------------ */

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  getSnapshot = () => this.snap;

  private makeSnap(): DRSnapshot {
    const info = this.boxInfo();
    return {
      air: this.floaters.length,
      capacity: this.capacity(),
      placed: this.placed.size,
      total: this.room.slots.length,
      boxState: this.boxState,
      boxesLeft: info.boxesLeft,
      inBox: info.inBox,
      unpacked: this.unpacked,
      dragging: !!this.drag?.started,
      misses: this.misses,
      phase: this.phase,
      toast: this.toast,
      combo: this.comboSnap,
      float: this.floatSnap,
      streak: this.streak,
      streakDone: this.streakDone,
      help: !!this.help,
    };
  }

  private emit() {
    this.snap = this.makeSnap();
    for (const l of this.listeners) l();
  }

  private save() {
    // something that was still flying when the player started over
    if (this.disposed) return;
    this.events.onSave({
      room: roomStamp(this.room),
      placed: [...this.placed],
      air: this.floaters.map((f) => ({ uid: f.e.uid, slot: f.e.slot })),
      unpacked: this.unpacked,
      elapsedMs: Math.round(this.elapsedMs),
      misses: this.misses,
      streak: this.streak,
      streakDone: this.streakDone,
      hints: this.hints,
      help: this.help?.uid,
    });
  }

  private get busyPlaying() {
    return this.phase === 'play' && !this.paused;
  }

  private say(text: string) {
    this.toast = { id: (this.toast?.id ?? 0) + 1, text };
    this.emit();
  }

  /** `keep`: places on the screen where nothing should float (the hint button) */
  setLayout(insets: Insets, boxRect: Rect | null, keep: Rect[] = []) {
    this.insets = insets;
    this.boxRect = boxRect;
    this.keep = keep;
    this.view.fit(this.handle.size.w, this.handle.size.h, insets);
    this.layoutAir();
  }

  setPaused(p: boolean) {
    this.paused = p;
    this.cat.paused = p;
  }

  /* ------------------------------------------------------------ */
  /* The air around the room                                        */
  /* ------------------------------------------------------------ */

  private capacity() {
    return Math.max(3, this.spots.length);
  }

  /** room silhouette on screen (resting framing, or the live camera) */
  private hull(live: boolean): Pt[] {
    const { W, D, H } = this.room;
    const pts: Pt[] = [];
    if (this.room.def.site) {
      for (const q of this.view.frame) {
        const p = live ? this.view.toScreen(q) : this.view.restScreen(q);
        pts.push({ x: p.x, y: p.y });
      }
      return convexHull(pts);
    }
    for (const x of [-0.15, W + 0.2])
      for (const y of [-0.75, H + 0.1])
        for (const z of [-0.15, D + 0.2]) {
          tmpV.set(x, y, z);
          const p = live ? this.view.toScreen(tmpV) : this.view.restScreen(tmpV);
          pts.push({ x: p.x, y: p.y });
        }
    return convexHull(pts);
  }

  private layoutAir() {
    const w = this.view.w;
    const h = this.view.h;
    if (w < 60 || h < 60) return;
    this.floatPx = clamp(Math.min(w, h) * 0.18, 58, 96);
    const br = this.boxRect;
    const avoid: Rect[] = br ? [br, ...this.keep] : [...this.keep];
    const bottom = br ? br.y + br.h : h - 12;
    this.spots = airSpots({ w, h, top: this.insets.top - 4, bottom, R: this.floatPx / 2, hull: this.hull(false), avoid, max: MAX_AIR });
    // keep each floater in its spot where possible
    const taken = new Set<number>();
    for (const f of this.floaters) {
      if (f.spot >= 0 && f.spot < this.spots.length && !taken.has(f.spot)) taken.add(f.spot);
      else f.spot = -1;
    }
    for (const f of this.floaters) {
      if (f.spot >= 0) continue;
      f.spot = this.freeSpot(taken);
      taken.add(f.spot);
    }
    for (const f of this.floaters) {
      if (!f.snapIn) continue;
      const s = this.spotPos(f.spot);
      f.x = s.x;
      f.y = s.y;
      f.s = this.floatScale(f.e.kind);
      f.snapIn = false;
    }
    this.emit();
  }

  private freeSpot(taken = new Set(this.floaters.map((f) => f.spot))) {
    for (let i = 0; i < this.spots.length; i++) if (!taken.has(i)) return i;
    // more items than spots (tiny screen or an old save): double up gently
    return this.spots.length ? this.floaters.length % this.spots.length : 0;
  }

  private spotPos(i: number): Pt {
    const s = this.spots[i];
    if (s) {
      const dup = this.floaters.filter((f) => f.spot === i).length > 1;
      return dup ? { x: s.x + 10, y: s.y + 8 } : s;
    }
    return { x: this.view.w / 2, y: this.insets.top + this.floatPx };
  }

  private screenToAir(x: number, y: number, out: THREE.Vector3) {
    const rc = this.view.ray(x, y);
    if (!rc.ray.intersectPlane(this.airPlane, out)) out.copy(rc.ray.origin);
    return out;
  }

  /** world scale that makes an item about floatPx across on screen */
  private floatScale(kind: string) {
    const d = itemDef(kind).size;
    const dim = Math.max(d[0], d[1], d[2]);
    const px = this.floatPx * clamp(0.82 + dim * 0.09, 0.82, 1.1) * 0.78;
    return px / (Math.max(0.25, dim) * 1.15 * this.view.ppu);
  }

  private addFloater(e: AirEntry, mode: FloatMode): Floater {
    const obj = moveTo(this.rs.factory.make(e.kind, e.v), 'air');
    obj.traverse((o) => {
      if (o.name === 'contactShadow') o.visible = false;
    });
    this.dragScene.add(obj);
    const mat = new THREE.SpriteMaterial({ map: bubbleTexture(), transparent: true, depthWrite: false, opacity: 0.95 });
    const bubble = new THREE.Sprite(mat);
    bubble.renderOrder = -2;
    bubble.scale.setScalar(0.001);
    this.dragScene.add(bubble);
    const f: Floater = {
      e,
      obj,
      bubble,
      spot: -1,
      x: this.view.w / 2,
      y: this.view.h / 2,
      vx: 0,
      vy: 0,
      mode,
      age: Math.random() * 10,
      phase: Math.random() * Math.PI * 2,
      s: 0.001,
      grow: mode === 'air' ? 1 : 0,
      bubbleK: mode === 'air' ? 1 : 0,
      squash: 0,
      spin: 0,
      spinV: 0,
      fly: null,
      snapIn: mode === 'air',
    };
    f.spot = this.freeSpot();
    this.floaters.push(f);
    if (mode === 'air' && this.spots.length) {
      const p = this.spotPos(f.spot);
      f.x = p.x;
      f.y = p.y;
      f.s = this.floatScale(e.kind);
      f.snapIn = false;
    }
    return f;
  }

  private removeFloater(f: Floater) {
    this.floaters = this.floaters.filter((x) => x !== f);
    f.bubble.removeFromParent();
    (f.bubble.material as THREE.SpriteMaterial).dispose();
  }

  private pickFloater(x: number, y: number): Floater | null {
    let best: Floater | null = null;
    let bestD = this.floatPx * 0.62;
    for (const f of this.floaters) {
      if (f.mode === 'drag') continue;
      const d = Math.hypot(f.x - x, f.y - y);
      if (d < bestD) {
        bestD = d;
        best = f;
      }
    }
    return best;
  }

  private updateFloaters(dt: number, t: number) {
    const k = 70;
    const c = 2 * Math.sqrt(k) * 0.42;
    for (const f of this.floaters) {
      f.age += dt;
      f.squash = Math.max(0, f.squash - dt * 2.6);
      f.spinV *= Math.exp(-3.2 * dt);
      f.spin += f.spinV * dt;
      const home = this.spotPos(f.spot);
      const bob = Math.sin(f.age * 1.7 + f.phase) * 5;
      const sway = Math.sin(f.age * 0.9 + f.phase * 1.3) * 3;
      const fit = this.floatScale(f.e.kind);
      if (f.mode === 'fly' && f.fly) {
        const fl = f.fly;
        fl.t += dt;
        const u = Math.min(1, fl.t / fl.dur);
        const e = easeInOutCubic(u);
        const tx = home.x + sway;
        const ty = home.y + bob;
        const a = (1 - e) * (1 - e);
        const b = 2 * (1 - e) * e;
        const q = e * e;
        f.x = a * fl.x0 + b * fl.cx + q * tx;
        f.y = a * fl.y0 + b * fl.cy + q * ty;
        f.grow = 0.25 + easeOutBack(Math.min(1, u * 1.25), 1.8) * 0.75;
        f.bubbleK = Math.max(0, (u - 0.55) / 0.45);
        f.spin = (1 - easeOutCubic(u)) * Math.PI * 3;
        if (Math.random() < dt * 40) this.fxTop.burst('star', this.screenToAir(f.x, f.y, tmpV2).clone(), { n: 1, spread: 0.12, size: 0.16, up: 0.2, speed: 0.15, gravity: 0.2, life: 0.5 });
        if (u >= 1) {
          f.mode = 'air';
          f.fly = null;
          f.vx = 0;
          f.vy = 0;
          f.squash = 1;
          this.fxTop.burst('star', this.screenToAir(f.x, f.y, tmpV2).clone(), { n: 7, spread: 0.45, size: 0.2, up: 0.5, speed: 0.9, gravity: 0.3, life: 0.6 });
          sfx('select', { pitch: 1.25 + Math.random() * 0.15, gain: 0.45 });
        }
      } else if (f.mode === 'air' || f.mode === 'back') {
        const tx = home.x + sway;
        const ty = home.y + bob;
        f.vx += ((tx - f.x) * k - f.vx * c) * dt;
        f.vy += ((ty - f.y) * k - f.vy * c) * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.grow = damp(f.grow, 1, 8, dt);
        f.bubbleK = damp(f.bubbleK, 1, f.mode === 'back' ? 6 : 10, dt);
        if (f.mode === 'back' && Math.hypot(tx - f.x, ty - f.y) < 3) f.mode = 'air';
      }
      if (f.mode === 'drag') {
        f.bubbleK = damp(f.bubbleK, 0, 18, dt);
      } else {
        const o = f.obj;
        this.screenToAir(f.x, f.y, o.position);
        f.s = damp(f.s, fit * f.grow, f.mode === 'back' ? 9 : 16, dt);
        const w = Math.sin((1 - f.squash) * Math.PI * 3) * f.squash;
        o.scale.set(f.s * (1 + w * 0.12), f.s * (1 - w * 0.16), f.s * (1 + w * 0.12));
        o.rotation.set(Math.sin(f.age * 1.3 + f.phase) * 0.07, Math.PI / 4 + Math.sin(f.age * 0.8 + f.phase) * 0.5 + f.spin, Math.sin(f.age * 1.1 + f.phase * 0.7) * 0.06);
        // lift the visual centre so the item sits in the middle of its bubble
        const h = itemDef(f.e.kind).size[1] * f.s;
        o.position.y -= h * 0.45;
      }
      const b = f.bubble;
      b.position.copy(f.mode === 'drag' ? f.obj.position : this.screenToAir(f.x, f.y, tmpV2)).addScaledVector(ISO_DIR, -4);
      const pulse = 1 + Math.sin(t * 2.4 + f.phase) * 0.025;
      const bs = ((this.floatPx * 1.02) / this.view.ppu) * f.bubbleK * pulse * (1 + f.squash * 0.08);
      b.scale.set(Math.max(0.001, bs * (1 + Math.sin(f.age * 2.1) * 0.02)), Math.max(0.001, bs * (1 - Math.sin(f.age * 2.1) * 0.02)), 1);
      (b.material as THREE.SpriteMaterial).opacity = 0.95 * Math.min(1, f.bubbleK * 1.4);
    }
  }

  /* ------------------------------------------------------------ */
  /* Boxes                                                          */
  /* ------------------------------------------------------------ */

  private boxInfo() {
    const boxes = this.room.boxes;
    let acc = 0;
    for (let i = 0; i < boxes.length; i++) {
      if (this.unpacked < acc + boxes[i]) return { index: i, size: boxes[i], inBox: acc + boxes[i] - this.unpacked, boxesLeft: boxes.length - i };
      acc += boxes[i];
    }
    return { index: boxes.length, size: 0, inBox: 0, boxesLeft: 0 };
  }

  private entryFor(uid: string, s: Slot): AirEntry {
    return { uid, slot: s.id, kind: s.kind, v: s.variant, key: s.key };
  }

  private airFull() {
    return this.floaters.length >= this.capacity();
  }

  tapBox() {
    if (!this.busyPlaying) return;
    this.idleT = 0;
    if ((this.boxState === 'open' || this.boxState === 'closed') && this.airFull()) {
      this.boxAnim.wobble = 0.7;
      sfx('boxShake', { pitch: 1.3, gain: 0.5 });
      haptic('soft');
      this.say('The sky is full — place something first!');
      for (const f of this.floaters) if (f.mode === 'air') f.squash = Math.max(f.squash, 0.6);
      return;
    }
    if (this.boxState === 'closed') {
      this.boxState = 'open';
      this.boxAnim.wobble = 1;
      sfx('boxShake');
      haptic('light');
      this.tween(0.42, (u) => this.box.setOpen(easeOutBack(u, 2.2)), undefined, 0.16);
      setTimeout(() => sfx('boxOpen'), 160);
      this.events.onStat?.('boxesOpened');
      this.popQueue++;
      setTimeout(() => this.runPops(), 420);
      this.emit();
      return;
    }
    if (this.boxState === 'open') {
      this.boxAnim.wobble = 0.6;
      this.popQueue = Math.min(this.popQueue + 1, 3);
      this.runPops();
    } else if (this.boxState === 'enter') {
      // impatient tap while it lands: open as soon as it's down
      this.popQueue = 1;
    }
  }

  private runPops() {
    if (this.popping || this.popQueue <= 0 || this.boxState !== 'open') return;
    const info = this.boxInfo();
    if (info.inBox <= 0 || this.airFull()) {
      this.popQueue = 0;
      return;
    }
    this.popQueue--;
    this.popping = true;
    const idx = this.unpacked++;
    const slot = this.room.slots.find((s) => s.id === this.room.order[idx])!;
    const f = this.addFloater(this.entryFor(`u${idx}`, slot), 'fly');
    // launch from the open box in a swooping arc to its spot in the air
    const br = this.boxRect;
    const x0 = br ? br.x + br.w / 2 : this.view.w / 2;
    const y0 = br ? br.y + br.h * 0.32 : this.view.h - 120;
    const home = this.spotPos(f.spot);
    const dx = home.x - x0;
    const dy = home.y - y0;
    const dist = Math.hypot(dx, dy) || 1;
    const side = (dx >= 0 ? 1 : -1) * (0.28 + Math.random() * 0.12);
    f.x = x0;
    f.y = y0;
    f.fly = {
      t: 0,
      dur: 0.5 + Math.min(0.35, dist / 1800),
      x0,
      y0,
      cx: x0 + dx * 0.5 - (dy / dist) * dist * side,
      cy: y0 + dy * 0.5 - dist * 0.28 - 40,
    };
    const pitch = 1 + (info.size - info.inBox) * 0.06;
    sfx('itemPop', { pitch });
    setTimeout(() => sfx('whoosh', { pitch: 1.3 + Math.random() * 0.2, gain: 0.35 }), 60);
    haptic('light');
    this.fxBox.burst('star', new THREE.Vector3(0, 0.9, 0), { n: 10, spread: 0.5, size: 0.26, up: 2.4, speed: 1.6 });
    this.boxAnim.wobble = Math.max(this.boxAnim.wobble, 0.45);
    const after = this.boxInfo();
    if (after.index !== info.index) setTimeout(() => this.boxLeave(), 260);
    this.save();
    this.emit();
    setTimeout(() => {
      this.popping = false;
      this.runPops();
    }, 170);
  }

  private boxLeave() {
    if (this.boxState === 'leaving' || this.boxState === 'none') return;
    this.boxState = 'leaving';
    this.popQueue = 0;
    sfx('whoosh', { pitch: 1.1 });
    this.tween(
      0.45,
      (u) => {
        this.boxAnim.scale = 1 - easeInOutCubic(u);
        if (u > 0.4 && u < 0.5) this.fxBox.burst('puff', new THREE.Vector3(0, 0.4, 0), { n: 8, spread: 0.9, size: 0.7, up: 0.6, speed: 0.6, gravity: -0.2, life: 0.7 });
      },
      () => {
        this.box.setOpen(0);
        if (this.unpacked < this.room.order.length) {
          this.boxState = 'enter';
          this.boxAnim.t = 0;
          this.boxAnim.scale = 1;
        } else {
          this.boxState = 'none';
        }
        this.emit();
      },
    );
  }

  /* ------------------------------------------------------------ */
  /* Dragging                                                        */
  /* ------------------------------------------------------------ */

  private parentReady(s: Slot) {
    if (!s.parent) return true;
    const p = this.room.slots.find((x) => x.id === s.parent);
    if (!p) return true; // fixed parent
    return this.placed.has(p.id);
  }

  private candidates(key: string) {
    return this.room.slots.filter((s) => s.key === key && !this.placed.has(s.id) && this.parentReady(s));
  }

  /* ------------------------------------------------------------ */
  /* A hint: one thing shines in its place                          */
  /* ------------------------------------------------------------ */

  /** Shows where one of the floating things goes. A text means: not now, because … */
  hint(): string | null {
    if (this.phase !== 'play') return 'It is perfect the way it is!';
    if (this.help) {
      this.help.ring = this.help.star = 9;
      return null;
    }
    const air = this.floaters.filter((f) => f.mode !== 'drag');
    if (!air.length) return this.boxState === 'none' ? 'Everything is in its place!' : 'Open the box first, then ask me again.';
    const can = air.filter((f) => this.candidates(f.e.key).length);
    if (!can.length) {
      const s = this.room.slots.find((x) => x.key === air[0].e.key && !this.placed.has(x.id));
      const p = s?.parent && this.slotById.get(s.parent);
      return p ? `The ${itemDef(air[0].e.kind).name.toLowerCase()} goes on the ${itemDef(p.kind).name.toLowerCase()}. Unpack that one first!` : 'Unpack a bit more first.';
    }
    this.hints++;
    const f = can.find((x) => x.e.uid === this.asked) ?? can[0];
    this.showHelp(f);
    f.squash = 1;
    f.spinV = 9;
    sfx('hint');
    haptic('success');
    const s = this.help!.slot;
    this.cat.lookAtPoint(new THREE.Vector3(...s.pos).setY(s.pos[1] + s.height * 0.5), 3);
    this.cat.cat.play('happy');
    this.save();
    this.emit();
    return null;
  }

  private showHelp(f: Floater) {
    const slot = this.candidates(f.e.key)[0];
    if (!slot) return;
    if (!this.glass.length) {
      this.glass = [glowGlass(true), glowGlass(false)];
      this.fxMats.push(...this.glass);
    }
    const ghost = new THREE.Group();
    for (const mat of this.glass) {
      const g = this.rs.factory.make(slot.kind, slot.variant);
      g.traverse((o) => {
        const m = o as THREE.Mesh;
        if (o.name === 'contactShadow') o.visible = false;
        if (!m.isMesh) return;
        // its own copy of a special material is not needed for a shape of light
        if (m.userData.tag || m.name === 'art') (m.material as THREE.Material).dispose();
        m.material = mat;
        m.castShadow = m.receiveShadow = false;
        m.renderOrder = 20;
      });
      ghost.add(g);
    }
    applySlot(ghost, slot);
    this.rs.scene.add(ghost);
    (f.bubble.material as THREE.SpriteMaterial).color.set('#ffd257');
    this.help = { uid: f.e.uid, slot, ghost, t: 0, ring: 9, star: 0.7 };
  }
  private hideHelp() {
    const h = this.help;
    if (!h) return;
    h.ghost.removeFromParent();
    const f = this.floaters.find((x) => x.e.uid === h.uid);
    if (f) (f.bubble.material as THREE.SpriteMaterial).color.set('#ffffff');
    this.help = null;
  }

  private updateHelp(dt: number) {
    const h = this.help;
    if (!h) return;
    h.t += dt;
    h.ring += dt;
    h.star += dt;
    const show = easeOutCubic(Math.min(1, h.t / 0.45));
    for (const m of this.glass) {
      m.uniforms.uBeat.value = h.t;
      m.uniforms.uShow.value = show;
    }
    const s = h.slot;
    h.ghost.scale.setScalar(s.scale * (0.86 + 0.14 * easeOutBack(Math.min(1, h.t / 0.5), 2) + Math.sin(h.t * 4) * 0.008));
    const span = Math.max(s.foot[0], s.foot[1], 0.4);
    if (h.ring > 1.25) {
      h.ring = 0;
      if (s.mount === 'wall') this.shockwave(s.wall === 'L' ? new THREE.Vector3(0.035, s.pos[1] + s.height * 0.5, s.pos[2]) : new THREE.Vector3(s.pos[0], s.pos[1] + s.height * 0.5, 0.035), Math.max(span, s.height) * 0.95, { wall: s.wall ?? 'R', color: '#ffc33d', dur: 1.1, opacity: 0.9 });
      else this.shockwave(new THREE.Vector3(s.pos[0], s.pos[1] + 0.03, s.pos[2]), span + 0.35, { color: '#ffc33d', dur: 1.1, opacity: 0.9 });
      this.fxWorld.burst('star', new THREE.Vector3(s.pos[0], s.pos[1] + s.height * 0.5, s.pos[2]), { n: 4, spread: span * 0.9, size: 0.2, up: 0.8, speed: 0.4, gravity: 0.1, life: 1, colors: GOLD_FX });
    }
    // a little star flies from the bubble to the place, again and again
    const f = this.floaters.find((x) => x.e.uid === h.uid);
    if (h.star > 1.9 && f?.mode === 'air') {
      h.star = 0;
      const to = this.view.toScreen(new THREE.Vector3(s.pos[0], s.pos[1] + s.height * 0.5, s.pos[2]));
      const x0 = f.x;
      const y0 = f.y;
      const x1 = to.x;
      const y1 = to.y;
      const bend = (x1 > x0 ? 1 : -1) * Math.min(70, Math.hypot(x1 - x0, y1 - y0) * 0.22);
      this.tween(0.85, (u) => {
        if (this.help !== h) return;
        const e = easeInOutCubic(u);
        const arc = Math.sin(e * Math.PI);
        const at = this.screenToAir(x0 + (x1 - x0) * e + bend * arc, y0 + (y1 - y0) * e - 26 * arc, new THREE.Vector3());
        this.fxTop.burst('star', at, { n: 2, spread: 0.1, size: 0.3, up: 0.05, speed: 0.12, gravity: 0.12, life: 0.55, colors: GOLD_FX });
      });
    }
  }

  private beginDrag(f: Floater, e: PointerEvent) {
    if (!this.busyPlaying || this.drag) return;
    this.asked = f.e.uid;
    this.drag = {
      f,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      sx: 0,
      sy: 0,
      started: false,
      mouse: e.pointerType === 'mouse',
      obj: null,
      cand: [],
      snapped: null,
      near: null,
      targetPos: new THREE.Vector3(),
      targetRot: 0,
      yaw: f.obj.rotation.y,
      roll: 0,
      rollV: 0,
      pitch: 0,
      pitchV: 0,
      lx: NaN,
      ly: NaN,
      vx: 0,
      vy: 0,
      pop: 0,
      trail: 0,
      base: 1,
    };
    f.squash = Math.max(f.squash, 0.35);
    window.addEventListener('pointermove', this.onDragMove, { passive: false });
    window.addEventListener('pointerup', this.onDragUp);
    window.addEventListener('pointercancel', this.onDragCancel);
  }

  private startDrag() {
    const d = this.drag!;
    const f = d.f;
    d.started = true;
    d.cand = this.candidates(f.e.key);
    d.obj = f.obj;
    d.base = f.obj.scale.x;
    d.yaw = f.obj.rotation.y;
    f.mode = 'drag';
    f.fly = null;
    const def = itemDef(f.e.kind);
    // the bubble pops as you grab it
    const at = this.screenToAir(f.x, f.y, new THREE.Vector3());
    this.fxTop.burst('dot', at, { n: 12, spread: (this.floatPx * 0.8) / this.view.ppu, size: 0.12, up: 0.4, speed: 1.4, gravity: 0.6, life: 0.45 });
    sfx('itemPop', { pitch: 1.7, gain: 0.45 });
    materialSfx('pick', def.mat, { gain: 0.7 });
    haptic('light');
    this.idleT = 0;
    this.cat.makeRoom(d.cand.map((s) => new THREE.Vector3(...s.pos)));
    this.updateDragTarget(true);
    this.emit();
  }

  private onDragMove = (e: PointerEvent) => {
    const d = this.drag;
    if (!d || e.pointerId !== d.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.started) {
      if (Math.hypot(dx, dy) > (d.mouse ? 4 : 7)) this.startDrag();
      else return;
    }
    e.preventDefault();
    const rect = this.container.getBoundingClientRect();
    d.sx = e.clientX - rect.left;
    d.sy = e.clientY - rect.top - (d.mouse ? 18 : 64);
    this.updateDragTarget(false);
  };

  private updateDragTarget(initial: boolean) {
    const d = this.drag!;
    if (initial) {
      const rect = this.container.getBoundingClientRect();
      d.sx = d.startX - rect.left;
      d.sy = d.startY - rect.top - (d.mouse ? 18 : 64);
    }
    const def = itemDef(d.f.e.kind);
    const ppu = this.view.ppu;
    const h = def.size[1];
    let best: Slot | null = null;
    let bestD = Infinity;
    for (const s of d.cand) {
      const p = this.view.toScreen(tmpV.set(s.pos[0], s.pos[1] + s.height * 0.5, s.pos[2]));
      const dist = Math.hypot(p.x - d.sx, p.y - d.sy);
      if (dist < bestD) {
        bestD = dist;
        best = s;
      }
    }
    // the snap is a little tight: you have to mean it
    const size = Math.max(def.size[0], def.size[1], def.size[2]);
    const radius = clamp(size * 0.5 * ppu * 0.95, 34, 110);
    const prevSnap = d.snapped;
    d.snapped = best && bestD < radius ? best : null;
    d.near = best;
    if (d.snapped) {
      d.targetPos.set(d.snapped.pos[0], d.snapped.pos[1] + 0.05, d.snapped.pos[2]);
      d.targetRot = d.snapped.rotY;
      if (prevSnap !== d.snapped) {
        // it clicks into place: a little bump, a bright ring and a clunk
        sfx('snap', { pitch: 1 + Math.random() * 0.08 });
        haptic('light');
        d.pop = 1;
        (this.ring.material as THREE.MeshBasicMaterial).opacity = 1;
      }
    } else {
      // follow the finger on a plausible plane
      const wallItem = def.mount === 'wall';
      const ref = best ?? null;
      const rc = this.view.ray(d.sx, d.sy + h * 0.5 * ppu);
      let hit: THREE.Vector3 | null = null;
      if (wallItem) {
        const wall = ref?.wall ?? 'R';
        const plane = wall === 'L' ? new THREE.Plane(new THREE.Vector3(1, 0, 0), -(0.02 + def.size[2] / 2)) : new THREE.Plane(new THREE.Vector3(0, 0, 1), -(0.02 + def.size[2] / 2));
        hit = rc.ray.intersectPlane(plane, new THREE.Vector3());
        d.targetRot = wall === 'L' ? Math.PI / 2 : 0;
      } else {
        const y = ref ? ref.pos[1] : 0;
        hit = rc.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), new THREE.Vector3());
        d.targetRot = ref ? ref.rotY : Math.PI / 4;
      }
      if (hit) {
        hit.x = clamp(hit.x, -0.5, this.room.W + 1.5);
        hit.z = clamp(hit.z, -0.5, this.room.D + 1.5);
        hit.y = clamp(hit.y, -0.2, this.room.H);
        d.targetPos.copy(hit);
        d.targetPos.y += 0.18;
      }
    }
  }

  private onDragUp = (e: PointerEvent) => {
    const d = this.drag;
    if (!d || e.pointerId !== d.pointerId) return;
    this.endDragListeners();
    this.drag = null;
    const f = d.f;
    if (!d.started || !d.obj) {
      // a tap on a floating item: it twirls and tells you what it is
      if (this.phase === 'play') {
        f.spinV = 11;
        f.squash = 1;
        materialSfx('pick', itemDef(f.e.kind).mat, { gain: 0.5, pitch: 1.2 });
        haptic('light');
        this.say(itemDef(f.e.kind).name);
      }
      this.emit();
      return;
    }
    this.cat.clearAvoid();
    if (d.snapped) this.placeAt(d.obj, d.snapped, f);
    else this.rejectDrop(d);
    this.emit();
  };

  private onDragCancel = (e: PointerEvent) => {
    const d = this.drag;
    if (!d || e.pointerId !== d.pointerId) return;
    this.endDragListeners();
    this.drag = null;
    if (d.started) this.returnToAir(d.f);
    this.cat.clearAvoid();
    this.emit();
  };

  private endDragListeners() {
    window.removeEventListener('pointermove', this.onDragMove);
    window.removeEventListener('pointerup', this.onDragUp);
    window.removeEventListener('pointercancel', this.onDragCancel);
  }

  private placeAt(dragObj: THREE.Group, slot: Slot, f: Floater) {
    const def = itemDef(slot.kind);
    // swap the overlay copy for the real one in the room
    const obj = this.rs.place(slot);
    obj.position.copy(dragObj.position);
    obj.rotation.set(0, dragObj.rotation.y, 0);
    obj.scale.copy(dragObj.scale);
    obj.userData.busy = true;
    dragObj.removeFromParent();
    this.removeFloater(f);
    const from = obj.position.clone();
    const fromRot = obj.rotation.y;
    const fromS = obj.scale.x;
    const s = slot.scale;
    obj.userData.shade = 0;
    // combo: quick successive placements chime higher and higher
    const now = this.clock;
    this.combo = now - this.lastPlaceT < 3.4 ? this.combo + 1 : 1;
    this.lastPlaceT = now;
    const combo = this.combo;
    const weight = slot.foot[0] * slot.foot[1] * slot.height;
    const lift = slot.mount === 'wall' ? 0 : 0.22;
    this.tween(
      0.2,
      (u) => {
        const k = easeOutCubic(u);
        obj.position.lerpVectors(from, tmpV.set(...slot.pos), k);
        // a little hop up and a gravity drop onto the spot
        obj.position.y += Math.sin(Math.min(1, u * 1.6) * Math.PI) * lift * (1 - u);
        obj.rotation.y = fromRot + (slot.rotY - fromRot) * k;
        obj.scale.setScalar(fromS + (s - fromS) * k);
        obj.userData.shade = k;
      },
      () => {
        applySlot(obj, slot);
        materialSfx('place', def.mat);
        haptic(weight > 0.8 ? 'medium' : 'light');
        const base = new THREE.Vector3(slot.pos[0], slot.pos[1] + 0.04, slot.pos[2]);
        const top = new THREE.Vector3(slot.pos[0], slot.pos[1] + slot.height * 0.6, slot.pos[2]);
        const center = new THREE.Vector3(slot.pos[0], slot.pos[1] + slot.height * 0.5, slot.pos[2]);
        const span = Math.max(slot.foot[0], slot.foot[1], 0.35);
        const n = 12 + Math.min(16, combo * 2);
        this.fxWorld.burst('star', top, { n, spread: Math.max(0.3, slot.foot[0] * 0.6), size: 0.22 + Math.min(0.1, combo * 0.01), up: 1.6, speed: 1.1 });
        if (slot.mount !== 'wall')
          this.fxWorld.burst('puff', base, { n: 6 + Math.round(Math.min(8, weight * 4)), spread: Math.max(slot.foot[0], slot.foot[1]) * 0.9, size: 0.28 + Math.min(0.3, weight * 0.12), up: 0.12, speed: 1.3, gravity: -0.05, life: 0.55 });
        if (combo >= 3) this.fxWorld.burst('heart', top.clone().setY(top.y + 0.2), { n: Math.min(6, combo - 1), spread: 0.4, size: 0.2, up: 1.4, speed: 0.6, gravity: 0.4, life: 1.1 });
        // a ripple runs out from where it landed, and it glows for a moment
        if (slot.mount === 'wall') {
          const at = slot.wall === 'L' ? new THREE.Vector3(0.035, center.y, slot.pos[2]) : new THREE.Vector3(slot.pos[0], center.y, 0.035);
          this.shockwave(at, Math.max(span, slot.height) * 0.85, { wall: slot.wall ?? 'R' });
        } else {
          const at = new THREE.Vector3(slot.pos[0], slot.pos[1] + 0.03, slot.pos[2]);
          this.shockwave(at, span * 0.9 + 0.25);
          if (weight > 0.6) this.shockwave(at, span * 1.5 + 0.5, { delay: 0.09, dur: 0.8, opacity: 0.45 });
        }
        this.glowFlash(center, Math.max(span, slot.height) * 1.7 + Math.min(0.4, combo * 0.05));
        // the room plays a tune as you fill it; combos add a harmony
        const sp = this.view.toScreen(center);
        const pan = clamp((sp.x / Math.max(1, this.view.w) - 0.5) * 1.2, -0.7, 0.7);
        const step = MELODY[this.note++ % MELODY.length];
        sfx('chime', { pitch: step, gain: 0.95, pan });
        if (combo >= 3) sfx('chime', { pitch: step + 2, gain: 0.4, pan, delay: 0.06 });
        if (combo >= 2) setTimeout(() => sfx('sparkle', { pitch: 1 + Math.min(10, combo - 1) * 0.07 + Math.random() * 0.05, gain: 0.32 }), 60);
        if (weight > 0.6) {
          const j = Math.min(0.07, 0.025 * weight);
          this.view.jolt.set(j * 0.6, -j);
          this.view.apply();
          this.nudgeNeighbours(slot);
        }
        this.tween(
          0.42,
          (u) => {
            const w = Math.sin(u * Math.PI * 2) * (1 - u);
            obj.scale.set(s * (1 + w * 0.08), s * (1 - w * 0.13), s * (1 + w * 0.08));
          },
          () => {
            obj.scale.setScalar(s);
            obj.userData.busy = false;
          },
        );
      },
    );
    if (combo >= 3 && COMBO_WORDS[Math.min(combo, COMBO_WORDS.length - 1)]) this.comboSnap = { id: (this.comboSnap?.id ?? 0) + 1, n: combo };
    this.placed.add(slot.id);
    if (this.help) {
      const h = this.help;
      if (h.uid === f.e.uid) this.hideHelp();
      else if (h.slot.id === slot.id) {
        // its twin took this place: the hint moves on to the next one
        this.hideHelp();
        const other = this.floaters.find((x) => x.e.uid === h.uid);
        if (other) this.showHelp(other);
      }
    }
    // right again: the streak grows, and once it is long enough the star is won for good
    this.streak++;
    if (!this.streakDone && this.streak >= this.room.streak) {
      this.streakDone = true;
      sfx('streakStar');
      haptic('success');
      setTimeout(() => !this.disposed && this.cat.cat.play('victory'), 350);
    }
    this.events.onStat?.('objectsPlaced');
    this.idleT = 0;
    this.cat.rebuild(this.placed);
    this.cat.lookAtPoint(new THREE.Vector3(...slot.pos).setY(slot.pos[1] + slot.height * 0.5));
    // the cat cheers along with a good streak
    if ((combo >= 4 && combo % 2 === 0) || Math.random() < 0.15) setTimeout(() => !this.disposed && this.cat.cat.play('happy'), 300);
    this.save();
    const done = this.placed.size === this.room.slots.length;
    if (!done) {
      this.checkSet(slot);
      this.checkMilestones();
      this.warmUp();
    }
    if (done) setTimeout(() => this.startCelebrate(false), 560);
  }

  /* ------------------------------------------------------------ */
  /* Juice: ripples, glows, finished groups and milestones          */
  /* ------------------------------------------------------------ */

  /** a soft ring that runs out over the floor / a wall / a table top */
  private shockwave(at: THREE.Vector3, radius: number, o: { wall?: 'L' | 'R'; color?: THREE.ColorRepresentation; dur?: number; delay?: number; opacity?: number } = {}) {
    const m = this.rings.shift();
    if (!m) return; // plenty is rippling already
    const mat = m.material as THREE.MeshBasicMaterial;
    mat.color.set(o.color ?? '#fff1c4');
    mat.opacity = 0;
    m.rotation.set(o.wall ? 0 : -Math.PI / 2, o.wall === 'L' ? Math.PI / 2 : 0, 0);
    m.position.copy(at);
    m.scale.setScalar(0.001);
    const peak = o.opacity ?? 0.6;
    this.tween(
      o.dur ?? 0.62,
      (u) => {
        m.visible = true;
        const k = easeOutCubic(u);
        m.scale.setScalar(Math.max(0.001, radius * 2 * (0.2 + k)));
        mat.opacity = peak * (u < 0.12 ? u / 0.12 : 1 - (u - 0.12) / 0.88);
      },
      () => {
        m.visible = false;
        this.rings.push(m);
      },
      o.delay ?? 0,
    );
  }

  /** a quick bloom of light around something that just landed */
  private glowFlash(at: THREE.Vector3, size: number, color: THREE.ColorRepresentation = '#ffe6c8', dur = 0.42) {
    // depth-tested: the thing itself stays crisp and the light haloes around it
    const s = this.flashes.shift();
    if (!s) return;
    const mat = s.material;
    mat.color.set(color);
    mat.opacity = 0;
    s.position.copy(at);
    s.scale.setScalar(0.001);
    this.tween(
      dur,
      (u) => {
        s.visible = true;
        s.scale.setScalar(Math.max(0.001, size * (0.5 + easeOutCubic(u) * 0.6)));
        mat.opacity = 0.42 * Math.min(1, u * 7) * (1 - u);
      },
      () => {
        s.visible = false;
        this.flashes.push(s);
      },
    );
  }

  /** a happy little hop for one object (finished groups, milestones) */
  private hop(o: THREE.Object3D | undefined, slot: Slot | undefined, height: number, delay: number) {
    if (!o || !slot || o.userData.busy) return;
    o.userData.busy = true;
    const y0 = slot.pos[1];
    const sc = slot.scale;
    this.tween(
      0.4,
      (u) => {
        const h = Math.sin(u * Math.PI);
        o.position.y = y0 + h * height;
        const sq = u > 0.72 ? Math.sin(((u - 0.72) / 0.28) * Math.PI) : 0;
        o.scale.set(sc * (1 + sq * 0.07 - h * 0.03), sc * (1 - sq * 0.11 + h * 0.06), sc * (1 + sq * 0.07 - h * 0.03));
      },
      () => {
        o.position.y = y0;
        o.scale.setScalar(sc);
        o.userData.busy = false;
      },
      delay,
    );
  }

  /** when the last thing goes onto a shelf / table / bed, the whole group celebrates */
  private checkSet(slot: Slot) {
    if (!slot.parent) return;
    const kids = this.room.slots.filter((s) => s.parent === slot.parent);
    if (kids.length < 2 || !kids.every((s) => this.placed.has(s.id))) return;
    const p = this.slotById.get(slot.parent);
    if (!p) return;
    setTimeout(() => {
      if (this.disposed || this.phase !== 'play') return;
      const top = new THREE.Vector3(p.pos[0], p.pos[1] + p.height + 0.15, p.pos[2]);
      const span = Math.max(p.foot[0], p.foot[1], 0.5);
      this.fxWorld.burst('star', top, { n: 22, spread: span * 0.9, size: 0.26, up: 2.0, speed: 1.2, life: 1.0 });
      this.fxWorld.burst('heart', top, { n: 3, spread: span * 0.5, size: 0.22, up: 1.6, speed: 0.5, gravity: 0.4, life: 1.2 });
      if (p.mount === 'wall') {
        const at = p.wall === 'L' ? new THREE.Vector3(0.035, p.pos[1] + p.height / 2, p.pos[2]) : new THREE.Vector3(p.pos[0], p.pos[1] + p.height / 2, 0.035);
        this.shockwave(at, Math.max(span, p.height) * 1.1, { wall: p.wall ?? 'R', color: '#ffe08a', dur: 0.8 });
      } else this.shockwave(new THREE.Vector3(p.pos[0], p.pos[1] + 0.03, p.pos[2]), span * 1.3 + 0.4, { color: '#ffe08a', dur: 0.85 });
      this.glowFlash(new THREE.Vector3(p.pos[0], p.pos[1] + p.height * 0.6, p.pos[2]), Math.max(span, p.height) * 1.8, '#ffe2a0', 0.6);
      [p, ...kids].forEach((s, i) => this.hop(this.rs.objs.get(s.id), s, s.id === p.id ? 0.06 : 0.1, i * 0.05));
      sfx('setDone');
      haptic('medium');
      const sp = this.view.toScreen(top);
      this.floatSnap = { id: (this.floatSnap?.id ?? 0) + 1, text: `${itemDef(p.kind).name} styled!`, x: Math.round(sp.x), y: Math.round(sp.y) };
      this.emit();
    }, 360);
  }

  /** halfway and almost-done moments */
  private checkMilestones() {
    const n = this.placed.size;
    const total = this.room.slots.length;
    let text: string | null = null;
    if (!this.ms.half && total >= 8 && n >= total / 2) {
      this.ms.half = true;
      text = 'Halfway there!';
    } else if (!this.ms.last && total >= 12 && total - n === 3) {
      this.ms.last = true;
      text = 'Only 3 to go!';
    }
    if (!text) return;
    const half = text.startsWith('Half');
    setTimeout(() => {
      if (this.disposed || this.phase !== 'play') return;
      // say what is true now (a quick player may have placed more meanwhile)
      const left = this.room.slots.length - this.placed.size;
      if (!half && left < 2) return;
      sfx('milestone');
      haptic('medium');
      this.say(half ? 'Halfway there!' : `Only ${left} to go!`);
      const { W, D, H } = this.room;
      for (let i = 0; i < 6; i++) {
        const at = new THREE.Vector3(W * (0.2 + Math.random() * 0.7), H * (0.25 + Math.random() * 0.4), D * (0.2 + Math.random() * 0.7));
        this.fxWorld.burst('star', at, { n: 6, spread: 0.5, size: 0.24, up: 1.2, speed: 0.7, gravity: 0.2, life: 1.1 });
      }
      this.cat.cat.play('happy');
    }, 650);
  }

  /** the room warms up as it fills: lamps glow a little more with every thing placed */
  private warmth() {
    const f = this.placed.size / Math.max(1, this.room.slots.length);
    return 0.3 * f * f;
  }
  private warmUp() {
    const from = this.rs.lit;
    const to = this.warmth();
    this.tween(0.8, (u) => {
      if (this.phase === 'play') this.rs.setLit(from + (to - from) * easeInOutCubic(u));
    });
  }

  /** heavy furniture landing makes the things around it hop a little */
  private nudgeNeighbours(slot: Slot) {
    for (const o of this.rs.objs.values()) {
      const s = this.slotById.get(o.userData.slot as string);
      if (!s || s.id === slot.id || o.userData.busy) continue;
      const dist = Math.hypot(s.pos[0] - slot.pos[0], s.pos[2] - slot.pos[2]);
      if (dist > 1.6 || s.mount === 'wall') continue;
      const sc = s.scale;
      const y0 = s.pos[1];
      o.userData.busy = true;
      this.tween(
        0.3,
        (u) => {
          const w = Math.sin(u * Math.PI);
          o.position.y = y0 + w * 0.06 * (1 - dist / 1.8);
          o.scale.set(sc * (1 - w * 0.03), sc * (1 + w * 0.05), sc * (1 - w * 0.03));
        },
        () => {
          o.position.y = y0;
          o.scale.setScalar(sc);
          o.userData.busy = false;
        },
        dist * 0.06,
      );
    }
  }

  private rejectDrop(d: Drag) {
    const f = d.f;
    const obj = d.obj!;
    const blockedByParent = d.cand.length === 0 && this.room.slots.some((s) => s.key === f.e.key && !this.placed.has(s.id));
    if (blockedByParent) {
      const s = this.room.slots.find((x) => x.key === f.e.key && !this.placed.has(x.id))!;
      const parent = this.room.slots.find((x) => x.id === s.parent);
      if (parent) this.say(`This goes on the ${itemDef(parent.kind).name.toLowerCase()} — place that first`);
      sfx('wrong', { gain: 0.6 });
      haptic('soft');
      this.returnToAir(f);
      return;
    }
    // dropped somewhere over the room where it doesn't belong: a miss
    const overRoom = hullDistance(this.hull(true), d.sx, d.sy) < 0;
    if (overRoom) {
      this.misses++;
      this.streak = 0;
      sfx('wrong');
      haptic('soft');
      const base = obj.position.clone();
      this.tween(
        0.32,
        (u) => {
          obj.position.x = base.x + Math.sin(u * Math.PI * 6) * 0.07 * (1 - u);
          obj.position.z = base.z - Math.sin(u * Math.PI * 6) * 0.07 * (1 - u);
        },
        () => this.returnToAir(f),
      );
      this.save();
    } else {
      // let go in the sky: it simply floats back
      this.returnToAir(f);
    }
  }

  private returnToAir(f: Floater) {
    if (!this.floaters.includes(f)) return;
    const p = this.view.toScreen(f.obj.position.clone().setY(f.obj.position.y + itemDef(f.e.kind).size[1] * f.obj.scale.y * 0.45));
    f.x = p.x;
    f.y = p.y;
    f.vx = 0;
    f.vy = -120;
    f.mode = 'back';
    f.s = f.obj.scale.x;
    f.bubbleK = 0;
    f.spinV = 5;
    sfx('whoosh', { pitch: 1.5, gain: 0.35 });
  }

  /** Dev/test helper: unpack and place up to `count` items instantly. */
  devSolve(count = Infinity) {
    let n = 0;
    let guard = 0;
    while (n < count && this.placed.size < this.room.slots.length && guard++ < 1000) {
      const f = this.floaters.find((x) => x.mode !== 'drag' && this.candidates(x.e.key).length);
      if (!f) {
        if (this.unpacked >= this.room.order.length) break;
        const idx = this.unpacked++;
        const s = this.room.slots.find((x) => x.id === this.room.order[idx])!;
        this.addFloater(this.entryFor(`u${idx}`, s), 'air');
        continue;
      }
      const slot = this.candidates(f.e.key)[0];
      applySlot(f.obj, slot);
      this.placeAt(f.obj, slot, f);
      n++;
    }
    if (this.unpacked >= this.room.order.length) this.boxState = 'none';
    else if (this.boxInfo().inBox < this.boxInfo().size) {
      this.boxState = 'open';
      this.box.setOpen(1);
    }
    this.emit();
  }

  /** Dev/test helper: screen positions of the floating items. */
  devAir() {
    return this.floaters.map((f) => ({ uid: f.e.uid, kind: f.e.kind, x: Math.round(f.x), y: Math.round(f.y), mode: f.mode, spot: f.spot }));
  }

  /** Dev/test helper: where a floating item's slot is on screen. */
  devTarget(uid: string) {
    const f = this.floaters.find((x) => x.e.uid === uid);
    const s = f && this.candidates(f.e.key)[0];
    if (!s) return null;
    const p = this.view.toScreen(new THREE.Vector3(s.pos[0], s.pos[1] + s.height * 0.5, s.pos[2]));
    return { x: Math.round(p.x), y: Math.round(p.y) };
  }

  /* ------------------------------------------------------------ */
  /* Completion                                                      */
  /* ------------------------------------------------------------ */

  private startCelebrate(instant: boolean) {
    if (this.phase !== 'play') return;
    this.phase = 'celebrate';
    this.hideHelp();
    this.view.minZoom = 0.85;
    if (instant) {
      this.rs.setLit(1);
      this.events.onComplete({ timeMs: this.elapsedMs, misses: this.misses, streak: this.streakDone, hints: this.hints });
      this.emit();
      return;
    }
    sfx('levelComplete');
    haptic('success');
    this.tweenCamera(0.92, 0, 0, 2.8);
    const lit0 = this.rs.lit;
    this.tween(2.4, (u) => this.rs.setLit(lit0 + (1 - lit0) * easeInOutCubic(u)), undefined, 0.7);
    // a big golden ripple through the whole room, then confetti rains down
    const { W, D, H } = this.room;
    this.shockwave(new THREE.Vector3(W / 2, 0.03, D / 2), Math.max(W, D) * 0.75, { color: '#ffd98a', dur: 1.3, delay: 0.5, opacity: 0.32 });
    setTimeout(() => {
      if (this.disposed) return;
      sfx('confetti');
      for (let k = 0; k < 5; k++)
        this.fxWorld.burst('confetti', new THREE.Vector3(W * (0.15 + Math.random() * 0.75), H * 0.95, D * (0.15 + Math.random() * 0.75)), {
          n: 18,
          spread: 1.3,
          size: 0.17,
          up: 1.2,
          speed: 1.5,
          gravity: 1.1,
          life: 2.6,
        });
    }, 2100);
    // a happy wave rolls through the room: every object hops, back to front
    const objs = [...this.rs.objs.values()].sort((a, b) => a.position.x + a.position.z - (b.position.x + b.position.z));
    objs.forEach((o, i) => {
      const delay = 0.6 + (i / Math.max(1, objs.length)) * 1.5;
      const slot = this.slotById.get(o.userData.slot as string);
      const wall = slot?.mount === 'wall';
      let y0 = 0;
      let sc = 1;
      let state: 'wait' | 'hop' | 'skip' = 'wait';
      this.tween(
        0.46,
        (u) => {
          if (state === 'wait') {
            state = o.userData.busy ? 'skip' : 'hop';
            o.userData.busy = state === 'hop' || o.userData.busy;
            y0 = slot ? slot.pos[1] : o.position.y;
            sc = slot ? slot.scale : o.scale.x;
          }
          if (state === 'skip') return;
          const hop = Math.sin(u * Math.PI);
          o.position.y = y0 + (wall ? 0.04 : 0.16) * hop;
          const sq = u > 0.75 ? Math.sin(((u - 0.75) / 0.25) * Math.PI) : 0;
          o.scale.set(sc * (1 + sq * 0.06 - hop * 0.03), sc * (1 - sq * 0.1 + hop * 0.05), sc * (1 + sq * 0.06 - hop * 0.03));
        },
        () => {
          if (state !== 'hop') return;
          o.position.y = y0;
          o.scale.setScalar(sc);
          o.userData.busy = false;
        },
        delay,
      );
      setTimeout(() => {
        if (this.disposed) return;
        this.fxWorld.burst('star', o.position.clone().setY(o.position.y + 0.4), { n: 5, spread: 0.5, size: 0.2, up: 1.4 });
        if (i % 3 === 0) sfx('sparkle', { pitch: 0.9 + (i / objs.length) * 0.8, gain: 0.35 });
      }, delay * 1000 + 120);
    });
    this.cat.celebrate();
    setTimeout(() => {
      if (this.disposed) return;
      this.events.onComplete({ timeMs: this.elapsedMs, misses: this.misses, streak: this.streakDone, hints: this.hints });
    }, 3300);
    this.emit();
  }

  enterView() {
    this.phase = 'view';
    this.view.minZoom = 0.85;
    this.emit();
  }

  leaveView() {
    this.phase = 'celebrate';
    this.tweenCamera(0.92, 0, 0, 0.8);
    this.emit();
  }

  /* ------------------------------------------------------------ */
  /* Camera input                                                    */
  /* ------------------------------------------------------------ */

  private onCanvasDown = (e: PointerEvent) => {
    if (this.drag) return;
    const rect = this.container.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (this.busyPlaying && this.pointers.size === 0) {
      const f = this.pickFloater(x, y);
      if (f) {
        this.beginDrag(f, e);
        return;
      }
    }
    this.pointers.set(e.pointerId, { x, y, sx: x, sy: y, t: performance.now() });
    this.container.setPointerCapture?.(e.pointerId);
    this.container.addEventListener('pointermove', this.onCanvasMove);
    this.container.addEventListener('pointerup', this.onCanvasUp);
    this.container.addEventListener('pointercancel', this.onCanvasUp);
    if (this.pointers.size === 1) this.moved = false;
    if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: this.view.zoom, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
      this.moved = true;
    }
    this.camTween = null;
  };

  private onCanvasMove = (e: PointerEvent) => {
    const p = this.pointers.get(e.pointerId);
    if (!p) return;
    const rect = this.container.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const dx = x - p.x;
    const dy = y - p.y;
    p.x = x;
    p.y = y;
    if (this.pointers.size >= 2 && this.pinch) {
      const [a, b] = [...this.pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      this.view.zoomAt((this.pinch.z * d) / Math.max(20, this.pinch.d), mx, my);
      this.view.panBy(mx - this.pinch.mx, my - this.pinch.my);
      this.pinch.mx = mx;
      this.pinch.my = my;
      return;
    }
    if (Math.hypot(x - p.sx, y - p.sy) > 8) this.moved = true;
    if (this.moved) this.view.panBy(dx, dy);
  };

  private onCanvasUp = (e: PointerEvent) => {
    const p = this.pointers.get(e.pointerId);
    this.pointers.delete(e.pointerId);
    if (this.pointers.size < 2) this.pinch = null;
    if (this.pointers.size === 0) {
      this.container.removeEventListener('pointermove', this.onCanvasMove);
      this.container.removeEventListener('pointerup', this.onCanvasUp);
      this.container.removeEventListener('pointercancel', this.onCanvasUp);
    }
    if (!p || this.moved || e.type === 'pointercancel') return;
    if (performance.now() - p.t > 400) return;
    const now = performance.now();
    if (now - this.lastTap.t < 320 && Math.hypot(p.x - this.lastTap.x, p.y - this.lastTap.y) < 30) {
      this.tweenCamera(this.phase === 'play' ? 1 : 0.92, 0, 0, 0.45);
      this.lastTap.t = 0;
      return;
    }
    this.lastTap = { t: now, x: p.x, y: p.y };
    this.tapAt(p.x, p.y);
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const rect = this.container.getBoundingClientRect();
    this.camTween = null;
    this.view.zoomAt(this.view.zoom * Math.exp(-e.deltaY * 0.0015), e.clientX - rect.left, e.clientY - rect.top);
  };

  private tapAt(x: number, y: number) {
    const rc = this.view.ray(x, y);
    if (this.cat.hitTest(rc)) {
      this.cat.tap();
      return;
    }
    const hits = rc.intersectObjects([...this.rs.objs.values()], true);
    for (const h of hits) {
      let o: THREE.Object3D | null = h.object;
      while (o && !o.userData.slot) o = o.parent;
      if (!o || o.userData.busy) continue;
      const obj = o as THREE.Group;
      const def = itemDef(obj.userData.kind);
      materialSfx('place', def.mat, { gain: 0.6, pitch: 1.1 });
      haptic('light');
      obj.userData.busy = true;
      const s = obj.scale.x;
      this.tween(
        0.42,
        (u) => {
          const w = Math.sin(u * Math.PI * 3) * (1 - u);
          obj.scale.set(s * (1 - w * 0.05), s * (1 + w * 0.08), s * (1 - w * 0.05));
        },
        () => {
          obj.scale.setScalar(s);
          obj.userData.busy = false;
        },
      );
      this.cat.lookAtPoint(obj.position.clone().setY(obj.position.y + 0.3));
      return;
    }
  }

  private tweenCamera(z: number, px: number, py: number, dur: number) {
    this.camTween = { from: { z: this.view.zoom, px: this.view.pan.x, py: this.view.pan.y }, to: { z, px, py }, t: 0, dur };
  }

  resetCamera() {
    this.tweenCamera(this.phase === 'play' ? 1 : 0.92, 0, 0, 0.45);
  }

  /* ------------------------------------------------------------ */
  /* Frame                                                           */
  /* ------------------------------------------------------------ */

  private tween(dur: number, fn: (u: number) => void, done?: () => void, delay = 0) {
    this.tweens.push({ t: 0, dur, fn, done, delay });
  }

  private update(dt: number, t: number) {
    this.clock += dt;
    if (!this.paused && this.phase === 'play') {
      if (this.unpacked > 0 && this.placed.size < this.room.slots.length) this.elapsedMs += dt * 1000;
      this.idleT += dt;
    }
    // tweens
    const list = this.tweens;
    this.tweens = [];
    const keep: Tween[] = [];
    for (const tw of list) {
      if (tw.delay && tw.delay > 0) {
        tw.delay -= dt;
        keep.push(tw);
        continue;
      }
      tw.t += dt;
      const u = Math.min(1, tw.t / tw.dur);
      tw.fn(u);
      if (u >= 1) tw.done?.();
      else keep.push(tw);
    }
    this.tweens.push(...keep);

    if (this.camTween) {
      const c = this.camTween;
      c.t += dt;
      const u = easeInOutCubic(Math.min(1, c.t / c.dur));
      this.view.zoom = c.from.z + (c.to.z - c.from.z) * u;
      this.view.pan.set(c.from.px + (c.to.px - c.from.px) * u, c.from.py + (c.to.py - c.from.py) * u);
      this.view.apply();
      if (c.t >= c.dur) this.camTween = null;
    }

    // models for the boxes are made one by one while nothing much happens
    if (this.toPrepare.length && !this.drag && !this.tweens.length && this.clock > 0.6 && ++this.rest > 4) {
      let q = this.toPrepare.shift();
      while (q && !this.rs.factory.prepare(q.kind, q.variant)) q = this.toPrepare.shift();
      this.rest = 0;
    }

    this.updateHelp(dt);
    this.view.step(dt);
    this.rs.update(dt, t);
    // while only the cat walks and the plants sway, the shadows can take it easy
    this.handle.opts.shadowEvery = this.tweens.length ? 1 : power.eco ? 1e9 : 3;
    this.cat.update(dt);
    this.updateFloaters(dt, t);
    this.fxWorld.update(dt);
    this.fxTop.update(dt);
    this.fxBox.update(dt);

    // dragged object
    const d = this.drag;
    const ringMat = this.ring.material as THREE.MeshBasicMaterial;
    const blobMat = this.blob.material as THREE.MeshBasicMaterial;
    if (d?.started && d.obj) {
      const o = d.obj;
      o.position.x = damp(o.position.x, d.targetPos.x, 22, dt);
      o.position.y = damp(o.position.y, d.targetPos.y, 22, dt);
      o.position.z = damp(o.position.z, d.targetPos.z, 22, dt);
      let dr = d.targetRot - d.yaw;
      while (dr > Math.PI) dr -= Math.PI * 2;
      while (dr < -Math.PI) dr += Math.PI * 2;
      d.yaw += dr * Math.min(1, dt * 14);
      // finger speed (px/s, smoothed) → the thing swings like it's being carried
      if (dt > 0) {
        if (Number.isFinite(d.lx)) {
          d.vx = damp(d.vx, (d.sx - d.lx) / dt, 12, dt);
          d.vy = damp(d.vy, (d.sy - d.ly) / dt, 12, dt);
        }
        d.lx = d.sx;
        d.ly = d.sy;
      }
      const settled = !!d.snapped;
      const rollT = settled ? 0 : clamp(d.vx * 0.0008, -0.42, 0.42);
      const pitchT = settled ? 0 : clamp(d.vy * 0.0005, -0.28, 0.28);
      const k = 150;
      const c = 2 * Math.sqrt(k) * 0.3; // under-damped: a little wobble when you stop
      d.rollV += ((rollT - d.roll) * k - d.rollV * c) * dt;
      d.roll += d.rollV * dt;
      d.pitchV += ((pitchT - d.pitch) * k - d.pitchV * c) * dt;
      d.pitch += d.pitchV * dt;
      const cam = this.view.camera;
      cam.getWorldDirection(camFwd);
      camRight.setFromMatrixColumn(cam.matrixWorld, 0);
      qA.setFromAxisAngle(camFwd, d.roll);
      qB.setFromAxisAngle(camRight, d.pitch);
      qC.setFromAxisAngle(UP, d.yaw);
      o.quaternion.copy(qA).multiply(qB).multiply(qC);
      // the snap "bump" and a gentle stretch with speed
      d.pop = Math.max(0, d.pop - dt * 4.5);
      const bump = 1 + Math.sin(d.pop * Math.PI) * 0.12;
      const speed = Math.hypot(d.vx, d.vy);
      const stretch = settled ? 0 : Math.min(0.07, speed * 0.00004);
      const want = (d.snapped?.scale ?? 1) * 1.06;
      d.base = damp(d.base, want, 16, dt);
      const b = d.base * bump;
      o.scale.set(b * (1 - stretch * 0.5), b * (1 + stretch * 0.5), b * (1 - stretch * 0.5));
      o.position.y += Math.sin(t * 6) * 0.004;
      // a trail of sparkles behind fast moves
      d.trail -= dt;
      if (!settled && speed > 260 && d.trail <= 0) {
        d.trail = 0.035;
        this.fxTop.burst('dot', o.position.clone(), { n: 1, spread: 0.15, size: 0.1 + Math.random() * 0.06, up: 0.15, speed: 0.15, gravity: 0.15, life: 0.45, color: Math.random() < 0.5 ? '#fff3c4' : '#ffd1ea' });
      }
      const def = itemDef(d.f.e.kind);
      if (d.snapped) {
        const s = d.snapped;
        const r = Math.max(s.foot[0], s.foot[1]) * 0.62 + 0.08;
        this.ring.scale.setScalar(r / 0.5);
        if (s.mount === 'wall') {
          this.ring.rotation.set(0, s.wall === 'L' ? Math.PI / 2 : 0, 0);
          this.ring.position.set(s.wall === 'L' ? 0.03 : s.pos[0], s.pos[1] + s.height / 2, s.wall === 'L' ? s.pos[2] : 0.03);
          this.ring.scale.setScalar((Math.max(def.size[0], def.size[1]) * 0.62) / 0.5);
        } else {
          this.ring.rotation.set(-Math.PI / 2, 0, 0);
          this.ring.position.set(s.pos[0], s.pos[1] + 0.012, s.pos[2]);
        }
        ringMat.opacity = damp(ringMat.opacity, 0.65 + Math.sin(t * 8) * 0.2, 14, dt);
      } else ringMat.opacity = damp(ringMat.opacity, 0, 14, dt);
      if (def.mount !== 'wall') {
        this.blob.position.set(o.position.x, (d.snapped ? d.snapped.pos[1] : d.near ? d.near.pos[1] : 0) + 0.01, o.position.z);
        this.blob.scale.set(def.size[0] * 1.3, def.size[2] * 1.3 + 0.0001, 1);
        this.blob.rotation.z = -o.rotation.y;
        blobMat.opacity = damp(blobMat.opacity, 0.55, 12, dt);
      }
    } else {
      ringMat.opacity = damp(ringMat.opacity, 0, 14, dt);
      blobMat.opacity = damp(blobMat.opacity, 0, 14, dt);
    }

    // box
    this.updateBox(dt, t);
  }

  private updateBox(dt: number, t: number) {
    const b = this.boxAnim;
    const g = this.box.group;
    const shadow = this.boxScene.getObjectByName('boxShadow') as THREE.Mesh;
    if (this.boxState === 'enter') {
      b.t += dt;
      const u = Math.min(1, b.t / 0.55);
      const fall = 1 - easeOutBack(u, 1.4);
      g.position.y = fall * 2.4;
      g.scale.setScalar(1);
      (shadow.material as THREE.MeshBasicMaterial).opacity = 0.8 * u;
      if (u >= 1) {
        this.boxState = 'closed';
        sfx('boxShake', { pitch: 0.8, gain: 0.5 });
        b.wobble = 0.5;
        this.emit();
        if (this.popQueue > 0) {
          this.popQueue = 0;
          setTimeout(() => this.tapBox(), 80);
        }
      }
    } else if (this.boxState === 'leaving') {
      g.scale.setScalar(Math.max(0.001, b.scale));
      (shadow.material as THREE.MeshBasicMaterial).opacity = 0.8 * b.scale;
    } else if (this.boxState === 'none') {
      g.visible = false;
      shadow.visible = false;
      return;
    } else {
      g.position.y = 0;
      g.scale.setScalar(1);
    }
    g.visible = true;
    shadow.visible = true;
    // attention wiggle when the player has nothing to place
    const needsAttention = this.phase === 'play' && !this.drag && this.floaters.length === 0 && this.boxState !== 'leaving' && this.idleT > 2.5;
    if (needsAttention && Math.floor(t * 0.7) !== Math.floor((t - dt) * 0.7)) b.wobble = Math.max(b.wobble, 0.55);
    b.wobble = Math.max(0, b.wobble - dt * 1.8);
    const w = b.wobble;
    this.box.body.rotation.z = Math.sin(t * 26) * 0.09 * w;
    this.box.body.rotation.x = Math.sin(t * 21 + 1) * 0.05 * w;
    const breathe = 1 + Math.sin(t * 2.2) * 0.012;
    this.box.body.scale.set(breathe + w * 0.04, 1 / breathe - w * 0.03, breathe + w * 0.04);
    this.box.group.rotation.y = -0.15 + Math.sin(t * 0.6) * 0.05;
  }

  private afterRender(r: THREE.WebGLRenderer, w: number, h: number) {
    const ring = (this.ring.material as THREE.MeshBasicMaterial).opacity > 0.01;
    const blob = (this.blob.material as THREE.MeshBasicMaterial).opacity > 0.01;
    this.ring.visible = ring;
    this.blob.visible = blob;
    if (this.floaters.length || this.drag || this.fxTop.busy || ring || blob) {
      r.clearDepth();
      r.render(this.dragScene, this.view.camera);
    }
    const br = this.boxRect;
    if (br && this.boxState !== 'none' && this.phase === 'play') {
      const y = h - br.y - br.h;
      r.setViewport(br.x, y, br.w, br.h);
      r.setScissor(br.x, y, br.w, br.h);
      r.setScissorTest(true);
      r.clearDepth();
      this.boxCam.aspect = br.w / br.h;
      this.boxCam.updateProjectionMatrix();
      r.render(this.boxScene, this.boxCam);
    }
  }

  dispose() {
    this.disposed = true;
    this.endDragListeners();
    this.container.removeEventListener('pointerdown', this.onCanvasDown);
    this.container.removeEventListener('wheel', this.onWheel);
    this.container.removeEventListener('pointermove', this.onCanvasMove);
    this.container.removeEventListener('pointerup', this.onCanvasUp);
    stage.detach(this.handle);
    for (const f of [...this.floaters]) this.removeFloater(f);
    this.fxWorld.clear();
    this.fxTop.clear();
    this.fxBox.clear();
    for (const m of this.fxMats) m.dispose();
    this.cat.dispose();
    this.rs.dispose();
    this.listeners.clear();
  }
}
