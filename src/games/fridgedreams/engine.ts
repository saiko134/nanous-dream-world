/**
 * Fridge Dreams — playing: the basket, dragging, everything that slides,
 * clicks and glows, and the finale. The rules are in logic.ts.
 */
import * as THREE from 'three';
import { stage, type StageHandle } from '../../three/stage';
import { ModelBuilder, contactShadow, disposeObject, heartShape, roundRectShape } from '../../three/builder';
import { Sparkles } from '../../three/sparkles';
import { Batcher } from '../../three/batch';
import { Cat, type CatAction, type CatLook } from '../../cat/CatRig';
import { DEPTH, GoodsFactory } from './models';
import { FridgeScene, FridgeView, WALL, makeThing, setSliding, spotCenter, type ThingModel } from './fridgeScene';
import { Fridge, type FridgeLevel, type FridgeSave } from './logic';
import { Helper, type Help } from './help';
import { STORAGES } from './storages';
import { GOODS, cellsOf } from './goods';
import { CUSHION, noteState, noteText, onCushion, type NoteState } from './notes';
import { cushionModel, goldenShelf, noteStar } from './noteModels';
import { clamp, easeInOutCubic, easeOutBack, easeOutCubic } from '../../core/util';
import { haptic, materialSfx, sfx } from '../../core/feedback';

export type FridgePhase = 'intro' | 'play' | 'finale' | 'done';

export interface FridgeSnapshot {
  phase: FridgePhase;
  placed: number;
  total: number;
  /** 0 … 1 */
  fill: number;
  basket: number;
  baskets: number;
  /** still waiting in the basket */
  waiting: number;
  repacks: number;
  canUndo: boolean;
  /** something is being held */
  holding: boolean;
  toast: { id: number; text: string } | null;
  /** a bought hint is showing */
  help: boolean;
  /** a compliment near the last thing that was put away */
  word: { id: number; text: string; x: number; y: number; big: boolean } | null;
  /** Dudley's note: how it looks now */
  note: NoteView | null;
  /** everything is inside, but his note is not done yet: he asks what to do */
  stuck: boolean;
  /** the note came true and he says thank you */
  thanks: boolean;
}

export interface NoteView extends NoteState {
  /** for every thing of the note: has it arrived yet? */
  here: boolean[];
  /** what would happen if the thing in your hand was dropped here */
  aim: 'good' | 'bad' | null;
}
const happy = (m: NoteState['mood']) => m === 'fine' || m === 'done';

export interface FridgeEvents {
  onSave(s: FridgeSave): void;
  onPacked(): void;
  onComplete(r: { timeMs: number; repacks: number; hints: number; note: boolean }): void;
}

export interface FridgeLayout {
  /** where the fridge goes */
  fridge: { x: number; y: number; w: number; h: number };
  /** where the basket goes */
  tray: { x: number; y: number; w: number; h: number };
  /** with a note he sits beside it: the middle of the cat, and how high his ears may go */
  cat?: { x: number; y: number };
}

interface Slot {
  x: number;
  y: number;
  s: number;
}

interface Vis {
  m: ThingModel;
  /** where it wants to be */
  pos: THREE.Vector3;
  scale: number;
  /** spring for the little squash when something lands */
  squash: number;
  vs: number;
  /** extra tilt while it is carried */
  tilt: number;
  turnTo: number;
  /** seconds until each package has slid to its place (< 0 = there) */
  slide: number[];
  from: number;
  mode: 'hidden' | 'tray' | 'held' | 'shelf';
  born: number;
}


const GOLD_FX = ['#ffe9a8', '#ffcf5c', '#fffaf0', '#ffb84d'];
const auras = new Map<string, THREE.Texture>();
/** a warm light with soft rays: gold for a hint, pink for what is on his note */
function auraTexture(rgb = ['255,246,196', '255,214,92', '255,176,40', '255,170,30']) {
  const hit = auras.get(rgb[1]);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, `rgba(${rgb[0]},1)`);
  grd.addColorStop(0.45, `rgba(${rgb[1]},0.95)`);
  grd.addColorStop(0.72, `rgba(${rgb[2]},0.5)`);
  grd.addColorStop(1, `rgba(${rgb[3]},0)`);
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  // a few soft rays
  g.globalCompositeOperation = 'destination-out';
  g.translate(64, 64);
  for (let i = 0; i < 12; i++) {
    g.rotate(Math.PI / 6);
    g.beginPath();
    g.moveTo(5, 34);
    g.lineTo(15, 66);
    g.lineTo(3, 66);
    g.fillStyle = 'rgba(0,0,0,0.5)';
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  auras.set(rgb[1], tex);
  return tex;
}
const PINK_AURA = ['255,236,246', '255,150,196', '255,96,160', '255,90,150'];
const LIFT = 1.55;
const SLIDE = 0.2;

export class FridgeGame {
  /** does it have a motor and a rubber seal, or does it just rattle open? */
  private get hum() {
    return this.level.storage === 'fridge' || this.level.storage === 'drinks';
  }
  readonly logic: Fridge;
  private f: FridgeScene;
  private view = new FridgeView();
  private handle: StageHandle;
  private factory = new GoodsFactory();
  /** draws everything that stands still in a few strokes */
  private batch = new Batcher(4);
  private vis: Vis[] = [];
  private slots = new Map<number, Slot>();
  private cat: Cat;
  private catHome = new THREE.Vector3();
  private fx: Sparkles;
  private basketMesh: THREE.Group;
  private basketX = 0;
  /** the little shelves in the basket, one for every row */
  private planks: THREE.Group[] = [];
  private badges = new Map<number, THREE.Group>();
  private L: FridgeLayout = { fridge: { x: 10, y: 90, w: 300, h: 300 }, tray: { x: 10, y: 420, w: 300, h: 150 } };
  private tray = { x0: 0, x1: 1, y0: 0, y1: 1 };
  private ghosts: THREE.Mesh[] = [];
  private ghostMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false });
  private ghostEdge = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthWrite: false, depthTest: false });
  /** a bought hint: which thing, where to, and the golden cells that show it */
  private help: Help | null = null;
  private helper: Helper;
  private hints = 0;
  private helpSaved = false;
  private helpT = 0;
  private gold: THREE.Mesh[] = [];
  private goldMat = new THREE.MeshBasicMaterial({ color: '#ffc933', transparent: true, opacity: 0.5, depthWrite: false });
  private goldEdge = new THREE.MeshBasicMaterial({ color: '#ffa51f', transparent: true, opacity: 1, depthWrite: false, depthTest: false });
  /** a warm light behind the thing itself */
  private aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: auraTexture(), transparent: true, depthWrite: false, opacity: 0 }));
  private drag: {
    i: number;
    id: number;
    touch: boolean;
    sx: number;
    sy: number;
    t0: number;
    moved: boolean;
    p: THREE.Vector3;
    goal: { bay: number; x: number; y: number } | null;
    fromShelf: boolean;
    lastX: number;
    vx: number;
  } | null = null;
  private phase: FridgePhase = 'intro';
  private t = 0;
  private phaseT = 0;
  private door = 0;
  private light = 0;
  private glow: number[];
  private full: boolean[];
  private treats: { g: THREE.Object3D; from: THREE.Vector3; to: THREE.Vector3; at: number; done: boolean }[] = [];
  private finaleStep = 0;
  private paused = false;
  private disposed = false;
  private toastSnap: FridgeSnapshot['toast'] = null;
  private wordSnap: FridgeSnapshot['word'] = null;
  private wordId = 0;
  private subs = new Set<() => void>();
  private snap!: FridgeSnapshot;
  private streak = 0;
  private lastPut = -10;
  private idleLook = 0;
  /** something moved this frame, so the shadows must be drawn again */
  private stirred = false;
  /** Dudley's note: how it stands, a star and a pink light for everything it is about, and what it brings along */
  private noteNow: NoteState;
  private aimNow: NoteView['aim'] = null;
  private marks: { i: number; g: THREE.Group; light: THREE.Sprite; pop: number }[] = [];
  private cushion: THREE.Group | null = null;
  private cushionFlat = 0;
  private golden: THREE.Group | null = null;
  private stuck = false;
  private thanks = false;
  /** the player rather goes on without the star */
  private letGo = false;
  /** in the finale: seconds for his thank you, before all the rest */
  private lead = 0;
  private asleep = false;
  private catScale = 1;

  constructor(
    private host: HTMLElement,
    readonly level: FridgeLevel,
    look: CatLook,
    save: FridgeSave | null,
    private ev: FridgeEvents,
  ) {
    this.logic = new Fridge(level, save);
    this.noteNow = noteState(level, this.logic.spots);
    this.helper = new Helper(this.logic);
    this.hints = save?.hints ?? 0;
    this.helpSaved = !!save?.help;
    this.f = new FridgeScene(level);
    this.f.scene.add(this.batch.group);
    this.glow = level.bays.map(() => 0);
    this.full = level.bays.map((_, i) => this.logic.bayFull(i));
    level.bays.forEach((b) => {
      for (const [x, y] of b.tins) {
        const g = this.factory.tin();
        g.position.set(b.x + x + 0.5, b.y + y, -0.5);
        this.batch.add(g);
      }
    });
    level.things.forEach((th, i) => {
      const m = makeThing(this.factory, th.good, th.v, this.logic.turned[i]);
      const s = this.logic.spots[i];
      const v: Vis = { m, pos: new THREE.Vector3(), scale: 1, squash: 1, vs: 0, tilt: 0, turnTo: this.logic.turned[i] ? Math.PI / 2 : 0, slide: m.rest.map(() => -1), from: 0, mode: s ? 'shelf' : 'hidden', born: 0 };
      if (s) {
        spotCenter(level, i, s, v.pos);
        m.group.position.copy(v.pos);
      }
      m.group.visible = !!s;
      this.f.things.add(m.group);
      this.batch.add(m.still, [m.group, m.pivot], () => m.group.visible && m.still.visible);
      this.vis.push(v);
    });

    // the cat keeps an eye on things from the top
    this.cat = new Cat(look, { lod: 'low' });
    this.cat.setPose('sit', 0);
    this.catHome.set(level.W / 2, this.f.top, -DEPTH / 2 + 0.35);
    this.cat.root.position.copy(this.catHome);
    this.f.scene.add(this.cat.root);
    // the soft spot below the cat is enough; real shadows are only drawn again when groceries move
    this.cat.root.traverse((o) => (o.castShadow = false));
    this.f.lights.key.shadow.autoUpdate = false;
    this.f.lights.key.shadow.needsUpdate = true;
    const cs = contactShadow(1.7, 1.2, 0.5);
    cs.position.set(this.catHome.x, this.catHome.y + 0.012, this.catHome.z);
    cs.name = 'catShadow';
    this.f.scene.add(cs);

    this.basketMesh = new THREE.Group();
    this.f.scene.add(this.basketMesh);
    this.buildBadges();
    this.buildNote();
    this.fx = new Sparkles(this.f.scene);
    this.aura.visible = false;
    this.aura.renderOrder = -1;
    this.f.scene.add(this.aura);
    const shape = roundRectShape(0.94, 0.94, 0.17);
    const geo = new THREE.ShapeGeometry(shape, 6);
    const ringShape = roundRectShape(0.96, 0.96, 0.18);
    ringShape.holes.push(new THREE.Path(roundRectShape(0.84, 0.84, 0.12).getPoints(8)));
    const ring = new THREE.ShapeGeometry(ringShape, 6);
    for (let k = 0; k < 8; k++) {
      const g = new THREE.Mesh(geo, this.ghostMat);
      g.renderOrder = 14;
      const e = new THREE.Mesh(ring, this.ghostEdge);
      e.renderOrder = 15;
      e.position.z = 0.01;
      g.add(e);
      g.visible = false;
      this.f.scene.add(g);
      this.ghosts.push(g);
      const h = new THREE.Mesh(geo, this.goldMat);
      h.renderOrder = 12;
      const he = new THREE.Mesh(ring, this.goldEdge);
      he.renderOrder = 13;
      he.position.z = 0.01;
      h.add(he);
      h.visible = false;
      this.f.scene.add(h);
      this.gold.push(h);
    }

    this.emit();
    this.handle = stage.attach(host, {
      scene: this.f.scene,
      camera: this.view.camera,
      maxPixelRatio: 2,
      warmUp: true,
      resize: () => this.relayout(),
      update: (dt) => this.update(dt),
    });
    host.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onCancel);
  }

  dispose() {
    this.disposed = true;
    this.host.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onCancel);
    stage.detach(this.handle);
    this.fx.clear();
    this.cat.dispose();
    disposeObject(this.basketMesh);
    const badge = [...this.badges.values()][0];
    if (badge) disposeObject(badge);
    if (this.marks[0]) disposeObject(this.marks[0].g);
    for (const m of this.marks) m.light.material.dispose();
    if (this.cushion) disposeObject(this.cushion);
    if (this.golden) disposeObject(this.golden);
    this.batch.dispose();
    this.f.dispose();
    this.factory.dispose();
    this.ghosts[0].geometry.dispose();
    (this.ghosts[0].children[0] as THREE.Mesh).geometry.dispose();
    this.ghostMat.dispose();
    this.ghostEdge.dispose();
    this.goldMat.dispose();
    this.goldEdge.dispose();
    this.aura.material.dispose();
  }

  /* ---------------- store ---------------- */

  subscribe = (fn: () => void) => {
    this.subs.add(fn);
    return () => this.subs.delete(fn);
  };
  getSnapshot = () => this.snap;
  private emit() {
    const g = this.logic;
    this.snap = {
      phase: this.phase,
      placed: g.placed,
      total: this.level.things.length,
      fill: g.fill,
      basket: g.basket,
      baskets: this.level.baskets,
      waiting: g.waiting.length,
      repacks: g.repacks,
      canUndo: g.canUndo && this.phase === 'play',
      holding: !!this.drag?.moved,
      help: !!this.help,
      toast: this.toastSnap,
      word: this.wordSnap,
      note: this.level.note && { ...this.noteNow, here: this.level.note.things.map((i) => this.level.things[i].basket <= g.basket), aim: this.aimNow },
      stuck: this.stuck,
      thanks: this.thanks,
    };
    this.subs.forEach((fn) => fn());
  }
  private say(text: string) {
    this.toastSnap = { id: (this.toastSnap?.id ?? 0) + 1, text };
    this.emit();
  }
  private word(text: string, at: THREE.Vector3, big = false) {
    const p = this.view.project(at);
    this.wordSnap = { id: ++this.wordId, text, x: clamp(p.x, 70, this.host.clientWidth - 70), y: p.y, big };
  }
  setPaused(p: boolean) {
    this.paused = p;
    if (p) this.drop(true);
  }
  setLook(look: CatLook) {
    this.cat.setLook(look);
  }

  /* ---------------- layout ---------------- */

  setLayout(L: FridgeLayout) {
    this.L = L;
    this.relayout();
  }

  /** screen height of the feet of the fridge */
  floorY() {
    return this.view.project(new THREE.Vector3(this.level.W / 2, -WALL - 0.43, -0.35)).y;
  }

  private relayout() {
    const { W, H } = this.level;
    const { width: w, height: h } = this.host.getBoundingClientRect();
    if (w < 2 || h < 2) return;
    this.view.fit(w, h, { x0: -WALL - 0.32, x1: W + WALL + 0.32, y0: -WALL - 0.1, y1: this.f.top }, this.L.fridge);
    const { tray } = this.L;
    const a = this.view.world(tray.x, tray.y + tray.h, 0);
    const b = this.view.world(tray.x + tray.w, tray.y, 0);
    this.tray = { x0: a.x, x1: b.x, y0: a.y, y1: b.y };
    // the cat is about as high as the space above the fridge; with a note he sits beside it
    const seat = this.L.cat;
    if (seat) this.catHome.x = this.view.world(seat.x, this.view.project(this.catHome).y, this.catHome.z).x;
    const room = (this.L.fridge.y - (seat?.y ?? 6)) / this.view.unit;
    this.catScale = clamp(room / 2.45, 0.4, 1.05);
    const spot = this.f.scene.getObjectByName('catShadow');
    spot?.scale.setScalar(this.catScale);
    if (spot) spot.position.x = this.catHome.x;
    if (this.phase === 'intro' || this.phase === 'play') {
      this.cat.root.scale.setScalar(this.catScale);
      this.cat.root.position.copy(this.catHome);
    }
    this.buildBasket();
    this.layTray(true);
  }

  /** a round "turn me" button for boxes that can stand up or lie down */
  private buildBadges() {
    let first: THREE.Group | null = null;
    this.level.things.forEach((t, i) => {
      const d = GOODS[t.good];
      if (!d.turn || d.w === d.h) return;
      if (!first) {
        const b = new ModelBuilder();
        b.cyl(0.5, 0.5, 0.1, { rx: Math.PI / 2, color: '#ffffff', seg: 26 });
        b.cyl(0.42, 0.42, 0.12, { rx: Math.PI / 2, color: '#7a5af0', seg: 26 });
        b.torus(0.22, 0.05, { z: 0.08, arc: Math.PI * 1.45, rz: 0.35, color: '#ffffff', seg: 18 });
        b.cone(0.13, 0.17, { x: 0.22 * Math.cos(0.35), y: 0.22 * Math.sin(0.35) - 0.05, z: 0.08, rz: Math.PI + 0.1, color: '#ffffff', seg: 3 });
        first = b.build('badge');
        first.traverse((o) => ((o as THREE.Mesh).castShadow = false));
      }
      const g = this.badges.size ? first.clone() : first;
      g.visible = false;
      this.f.scene.add(g);
      this.badges.set(i, g);
    });
  }

  /** what his note brings along: a star on everything it is about, his cushion, the golden shelf */
  private buildNote() {
    const { note, bays } = this.level;
    if (!note) return;
    const star = note.things.length ? noteStar() : null;
    note.things.forEach((i, k) => {
      const g = k ? star!.clone() : star!;
      g.visible = false;
      const light = new THREE.Sprite(new THREE.SpriteMaterial({ map: auraTexture(PINK_AURA), transparent: true, depthWrite: false, opacity: 0.9 }));
      light.visible = false;
      light.renderOrder = -1;
      this.f.scene.add(g, light);
      this.marks.push({ i, g, light, pop: 0 });
    });
    if (note.kind === 'nap') {
      const b = bays[note.bay];
      this.cushion = cushionModel();
      this.cushion.position.set(b.x + note.x + CUSHION / 2, b.y, 0);
      this.f.scene.add(this.cushion);
    }
    if (note.kind === 'shelf') this.f.scene.add((this.golden = goldenShelf(bays[note.bay])));
  }
  private updateNote(dt: number) {
    const { note } = this.level;
    if (!note) return;
    const play = this.phase === 'play' || this.phase === 'finale';
    const bs = clamp(27 / this.view.unit, 0.24, 0.74);
    this.marks.forEach((m, k) => {
      const v = this.vis[m.i];
      const p = v.m.group;
      const shelf = v.mode === 'shelf';
      m.g.visible = play && p.visible && (shelf || v.born >= 0.6);
      m.light.visible = this.phase === 'play' && p.visible && v.mode === 'tray' && v.born >= 0.6 && this.help?.i !== m.i;
      if (!m.g.visible) return;
      const c = cellsOf(this.level.things[m.i].good, this.logic.turned[m.i]);
      m.pop = Math.max(0, m.pop - dt * 1.4);
      const beat = Math.sin(this.t * 3.4 + k * 1.7);
      m.g.position.set(p.position.x - (c.w * p.scale.z) / 2 + bs * 0.24, p.position.y + (c.h * p.scale.z) / 2 - bs * 0.2, p.position.z + (shelf ? 0.45 : 0.8));
      m.g.scale.setScalar(bs * (shelf ? 0.86 : 1 + beat * 0.07) * (1 + Math.sin(m.pop * Math.PI) * 0.7));
      m.g.rotation.z = this.noteNow.mood === 'broken' && !this.noteNow.parts[k] && shelf ? Math.sin(this.t * 13) * 0.16 : m.pop * 6;
      if (!m.light.visible) return;
      m.light.position.set(p.position.x, p.position.y, p.position.z - 0.95);
      m.light.scale.setScalar(Math.hypot(c.w, c.h) * p.scale.z * (1.5 + 0.12 * beat));
      m.light.material.rotation = this.t * 0.3;
    });
    if (this.cushion) {
      const sat = onCushion(this.level, note, this.logic.spots).some((i) => this.vis[i].slide.every((s) => s <= -1)) || this.asleep;
      this.cushionFlat += ((sat ? 1 : 0) - this.cushionFlat) * (1 - Math.exp(-14 * dt));
      this.cushion.scale.set(1 + this.cushionFlat * 0.03, 1 - this.cushionFlat * (this.asleep ? 0.3 : 0.62) + (this.phase === 'play' && !sat ? Math.sin(this.t * 2.6) * 0.035 : 0), 1);
    }
    const star = this.golden?.getObjectByName('star');
    if (star) star.rotation.y = Math.sin(this.t * 1.9) * 0.75;
    const shine = this.golden?.getObjectByName('shine') as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | undefined;
    if (shine) shine.material.opacity = 0.62 + Math.sin(this.t * 2.4) * 0.14;
  }

  /** Is it what he asked? Says so the moment that changes. */
  private judge(quiet = false) {
    const { note } = this.level;
    if (!note) return;
    const was = this.noteNow;
    const now = (this.noteNow = noteState(this.level, this.logic.spots));
    if (quiet) return;
    const text = noteText(this.level, note);
    if (now.mood === 'broken' && was.mood !== 'broken') {
      this.later(260, () => {
        this.say(text.oops);
        sfx('wrong', { gain: 0.8 });
        haptic('medium');
        this.play('surprised');
      });
    } else if (happy(now.mood) && !happy(was.mood)) {
      this.later(330, () => {
        const at = this.marks.length ? this.marks.reduce((p, m) => p.add(this.vis[m.i].pos), new THREE.Vector3()).divideScalar(this.marks.length) : this.cushion!.position.clone();
        this.word(note.kind === 'nap' ? 'Phew!' : note.kind === 'bare' ? 'Keep it so!' : 'That is it!', at, true);
        for (const p of this.marks.length ? this.marks.map((m) => this.vis[m.i].pos) : [at]) {
          this.fx.burst('heart', p.clone().setZ(0.8), { n: 7, size: 0.46, speed: 1.7, up: 2, spread: 1, onTop: true });
          this.fx.burst('star', p.clone().setZ(0.8), { n: 9, size: 0.42, speed: 2, up: 1.8, spread: 1, colors: GOLD_FX, onTop: true });
        }
        this.marks.forEach((m) => ((m.pop = 1), (this.vis[m.i].vs += 4)));
        sfx('milestone');
        haptic('success');
        this.play('happy');
        this.emit();
      });
    } else
      now.parts.forEach((ok, k) => {
        if (!ok || was.parts[k]) return;
        this.later(330, () => {
          this.marks[k].pop = 1;
          this.fx.burst('star', this.vis[this.marks[k].i].pos.clone().setZ(0.8), { n: 9, size: 0.42, speed: 1.8, up: 1.7, spread: 0.9, colors: GOLD_FX, onTop: true });
          sfx('trophy', { gain: 0.7, pitch: 1 + k * 0.12 });
        });
      });
  }
  private later(ms: number, fn: () => void) {
    setTimeout(() => !this.disposed && fn(), ms);
  }
  /** what dropping the held thing here would do to the note */
  private foresee(): NoteView['aim'] {
    const d = this.drag;
    if (!this.level.note || !d?.goal) return null;
    const spots = this.logic.spots.slice();
    spots[d.i] = { ...d.goal, turned: this.logic.turned[d.i] };
    const next = noteState(this.level, spots);
    // (compared with the thing in your hand not being anywhere)
    spots[d.i] = null;
    const base = noteState(this.level, spots);
    if (next.mood === 'broken') return base.mood !== 'broken' || next.parts.filter(Boolean).length < base.parts.filter(Boolean).length ? 'bad' : null;
    return next.parts.filter(Boolean).length > base.parts.filter(Boolean).length ? 'good' : null;
  }

  /** everything is inside, only the note is not right: finish all the same */
  finishAnyway() {
    if (!this.stuck || this.phase !== 'play') return;
    this.letGo = true;
    this.after();
  }

  /** A wicker basket as wide as the tray, with a little wooden shelf for every row. */
  private buildBasket() {
    const { x0, x1, y0, y1 } = this.tray;
    const w = x1 - x0;
    const h = y1 - y0;
    this.basketMesh.position.set((x0 + x1) / 2 + this.basketX, y0, 0);
    // a sharper or softer picture does not change its size
    const [bw, bh] = this.basketSize;
    if (Math.abs(bw - w) < 0.02 && Math.abs(bh - h) < 0.02) return;
    this.basketSize = [w, h];
    disposeObject(this.basketMesh);
    this.basketMesh.clear();
    const b = new ModelBuilder(true);
    const A = '#cf9f6c';
    const B = '#b68350';
    const C = '#e4bd8c';
    const BACK = -1.5;
    const top = h * 0.93;
    const low = -0.9;
    b.box(w, top - low, 0.12, { y: (top + low) / 2, z: BACK - 0.12, color: '#8a5a31', top: '#a87444', r: 0.05 });
    // wicker: long rounded strands that go over and under the stakes
    const rows = Math.max(5, Math.round((top - low) / 0.3));
    const cols = Math.max(6, Math.round(w / 0.8));
    const cw = w / cols;
    const rh = (top - low) / rows;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 ? 0.5 : 0;
      for (let c = 0; c <= cols; c++) {
        const from = Math.max(-w / 2, -w / 2 + (c + off - 0.5) * cw);
        const to = Math.min(w / 2, -w / 2 + (c + off + 0.5) * cw);
        if (to - from < 0.12) continue;
        b.box(to - from, rh * 0.94, 0.24, { x: (from + to) / 2, y: low + (r + 0.5) * rh, z: BACK - 0.04 + ((c + r) % 2) * 0.05, color: (c * 2 + r) % 3 ? A : B, top: (c * 2 + r) % 3 ? C : A, finish: 'satin', r: Math.min(0.115, rh * 0.42), seg: 1 });
      }
    }
    // the floor and the sides
    b.box(w, 0.1, 2.1, { y: -0.12, z: -0.5, color: B, top: '#d8ab78', r: 0.03 });
    for (const s of [-1, 1]) {
      b.box(0.2, top + 0.3, 2.05, { x: s * (w / 2 + 0.04), y: top / 2 - 0.12, z: -0.5, color: B, top: A, r: 0.09, seg: 3 });
      b.capsule(0.13, 1.8, { x: s * (w / 2 + 0.04), y: top + 0.05, z: -0.5, rx: Math.PI / 2, color: C, finish: 'satin' });
    }
    // braided rim at the front
    const n = Math.round(w / 0.42);
    for (let i = 0; i < n; i++) b.sphere(0.5, { x: -w / 2 + (i + 0.5) * (w / n), y: -0.2, z: 0.52, sx: (w / n) * 1.5, sy: 0.34, sz: 0.34, rz: 0.55, color: i % 2 ? A : C, top: C, finish: 'satin', seg: 10 });
    for (let i = 0; i < n; i++) b.sphere(0.5, { x: -w / 2 + (i + 0.5) * (w / n), y: -0.52, z: 0.5, sx: (w / n) * 1.25, sy: 0.4, sz: 0.24, color: i % 2 ? B : A, finish: 'satin', seg: 9 });
    // a cloth over the back: scallops with a light edge
    const cloth = this.f.look.accent;
    b.box(w + 0.12, 0.42, 0.62, { y: top + 0.1, z: BACK + 0.08, color: cloth, r: 0.14, seg: 3, finish: 'fabric' });
    const m = Math.max(5, Math.round(w / 0.85));
    for (let i = 0; i < m; i++) {
      const x = -w / 2 + (i + 0.5) * (w / m);
      b.cyl((w / m) * 0.5, (w / m) * 0.5, 0.05, { x, y: top - 0.08, z: BACK + 0.2, rx: Math.PI / 2, sz: 0.85, color: '#ffffff', seg: 22 });
      b.cyl((w / m) * 0.43, (w / m) * 0.43, 0.07, { x, y: top - 0.07, z: BACK + 0.21, rx: Math.PI / 2, sz: 0.85, color: cloth, finish: 'fabric', seg: 22 });
      b.shape(heartShape(0.2), 0.02, { x, y: top - 0.24, z: BACK + 0.25, color: '#ffffff', bevel: 0 });
    }
    const g = b.build('basket');
    g.traverse((o) => ((o as THREE.Mesh).castShadow = false));
    this.basketMesh.add(g);
    this.planks = [0, 1, 2].map((k) => {
      const p = new ModelBuilder();
      const pw = w - 0.24 + k * 0;
      p.box(pw, 0.09, 1.75, { y: -0.05, z: -0.52, color: '#d6a56c', top: '#f2d3a4', r: 0.03 });
      p.box(pw + 0.04, 0.15, 0.1, { y: -0.06, z: 0.36, color: '#e9bd86', top: '#f6dcb4', r: 0.04, seg: 2 });
      const q = p.build('plank');
      q.traverse((o) => ((o as THREE.Mesh).castShadow = false));
      q.visible = false;
      this.basketMesh.add(q);
      return q;
    });
  }

  /** Finds a place for everything that waits; a thing keeps its place until something new needs room. */
  private basketSize = [0, 0];

  private layTray(all = false) {
    const wait = this.logic.waiting;
    if (!all && wait.every((i) => this.slots.has(i))) return;
    const { x0, x1, y0, y1 } = this.tray;
    const w = x1 - x0 - 0.35;
    const h = (y1 - y0) * 0.98 - 0.12;
    const list = wait.map((i) => ({ i, ...cellsOf(this.level.things[i].good, this.logic.turned[i]) }));
    list.sort((a, b) => b.h - a.h || b.w - a.w || a.i - b.i);
    const gap = 0.16;
    let best: { rows: (typeof list)[]; s: number } | null = null;
    for (let n = 1; n <= 3; n++) {
      for (let s = 1; s > 0.28; s -= 0.03) {
        // tall things in the back row, spread so that all rows are about as wide
        const rows: (typeof list)[] = [];
        let row: typeof list = [];
        let used = 0;
        let ok = true;
        for (const it of list) {
          if (used + it.w * s + gap > w && row.length) {
            rows.push(row);
            row = [];
            used = 0;
          }
          row.push(it);
          used += it.w * s + gap;
          if (it.w * s > w) ok = false;
        }
        if (row.length) rows.push(row);
        const tall = rows.reduce((q, r) => q + r[0].h * s + gap * 1.5, 0);
        if (!ok || rows.length > n || tall > h) continue;
        if (!best || s > best.s) best = { rows, s };
        break;
      }
    }
    this.slots.clear();
    if (!best) return;
    const tall = best.rows.reduce((q, r) => q + r[0].h * best!.s + gap * 1.5, 0);
    let y = y0 + 0.1 + tall + Math.min(0.3, (h - tall) / 2);
    const s = best.s;
    this.planks.forEach((p, k) => (p.visible = k < best!.rows.length));
    let k = 0;
    for (const row of best.rows) {
      y -= row[0].h * s + gap * 1.5;
      this.planks[k++]?.position.set(0, y + gap * 0.6 - y0, 0);
      const used = row.reduce((q, it) => q + it.w * s, 0);
      const air = Math.min(0.5, (w - used) / (row.length + 1));
      let x = (x0 + x1) / 2 - (used + air * (row.length - 1)) / 2;
      for (const it of row) {
        this.slots.set(it.i, { x: x + (it.w * s) / 2, y: y + (it.h * s) / 2 + gap * 0.6, s });
        x += it.w * s + air;
      }
    }
    for (const i of wait) {
      const v = this.vis[i];
      if (v.mode === 'held') continue;
      if (v.mode === 'hidden') {
        v.mode = 'tray';
        v.born = -0.1;
      }
    }
  }

  /* ---------------- input ---------------- */

  private local(e: PointerEvent) {
    const r = this.host.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  /** what is under a finger: first the basket, then the shelves */
  private pick(x: number, y: number): number {
    const p = this.view.world(x, y, 0);
    let best = -1;
    let bd = 0.42;
    for (const i of this.logic.waiting) {
      const s = this.slots.get(i);
      if (!s) continue;
      const c = cellsOf(this.level.things[i].good, this.logic.turned[i]);
      const dx = Math.max(0, Math.abs(p.x - s.x) - (c.w * s.s) / 2);
      const dy = Math.max(0, Math.abs(p.y - s.y) - (c.h * s.s) / 2);
      const d = Math.hypot(dx, dy) + (dx + dy > 0 ? 0.05 : 0);
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    if (best >= 0) return best;
    for (let b = 0; b < this.level.bays.length; b++) {
      const bay = this.level.bays[b];
      const q = this.logic.at(b, Math.floor(p.x - bay.x), Math.floor(p.y - bay.y));
      if (p.x >= bay.x && p.y >= bay.y && q >= 0) return q;
    }
    return -1;
  }

  private onDown = (e: PointerEvent) => {
    if (this.paused || this.drag) return;
    const { x, y } = this.local(e);
    if (this.asleep) return;
    // a pat for the cat is always welcome
    const c = this.view.project(new THREE.Vector3(this.catHome.x, this.catHome.y + 1.1 * this.cat.root.scale.x, this.catHome.z));
    if (Math.hypot(c.x - x, c.y - y) < Math.max(34, this.view.unit * 1.1 * this.cat.root.scale.x)) {
      this.cat.play('tap');
      haptic('light');
      return;
    }
    if (this.phase !== 'play') return;
    const i = this.pick(x, y);
    if (i < 0) return;
    e.preventDefault();
    const onShelf = !!this.logic.spots[i];
    if (onShelf) {
      const up = this.logic.carries(i);
      if (up.length) {
        for (const k of [i, ...up]) this.vis[k].vs += 2.2;
        sfx('wrong', { gain: 0.45 });
        haptic('soft');
        this.say('First take off what stands on it');
        return;
      }
    }
    const v = this.vis[i];
    this.drag = { i, id: e.pointerId, touch: e.pointerType !== 'mouse', sx: x, sy: y, t0: performance.now(), moved: false, p: v.m.group.position.clone(), goal: null, fromShelf: onShelf, lastX: x, vx: 0 };
    v.mode = 'held';
    v.vs += 1.6;
    this.hold(x, y);
    materialSfx('pick', GOODS[this.level.things[i].good].mat);
    haptic('light');
  };

  private onMove = (e: PointerEvent) => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    const { x, y } = this.local(e);
    if (!d.moved && Math.hypot(x - d.sx, y - d.sy) > 9) {
      d.moved = true;
      this.shade(d.i);
      this.emit();
    }
    d.vx = d.vx * 0.6 + (x - d.lastX) * 0.4;
    d.lastX = x;
    this.hold(x, y);
    if (d.moved) this.aim();
  };

  /** the held thing floats a little above the finger, in front of the shelves */
  private hold(x: number, y: number) {
    const d = this.drag!;
    const c = cellsOf(this.level.things[d.i].good, this.logic.turned[d.i]);
    if (!d.moved) {
      d.p.copy(this.vis[d.i].m.group.position);
      return;
    }
    const up = d.touch ? Math.min(74, this.view.unit * 1.15) : 6;
    this.view.world(x, y - up, 0, d.p);
    d.p.y += c.h / 2 - 0.3;
  }

  /** shades the bays where this kind of thing may not go */
  private shade(i: number | null) {
    this.level.bays.forEach((b, k) => (this.f.bayShade[k].userData.want = i !== null && Fridge.zone(this.level.things[i].good, b.kind) ? 0.42 : 0));
  }

  /** the free spot closest to where the thing is held; things may drop down onto a shelf */
  private aim() {
    const d = this.drag!;
    const c = cellsOf(this.level.things[d.i].good, this.logic.turned[d.i]);
    const x = d.p.x - c.w / 2;
    const y = d.p.y - c.h / 2;
    let best = 1.35;
    let goal: typeof d.goal = null;
    this.level.bays.forEach((b, bay) => {
      const fx = x - b.x;
      const fy = y - b.y;
      if (fx < -1.4 || fx > b.w + 0.4 || fy < -1.4 || fy > b.h + 0.9) return;
      for (let cy = 0; cy <= b.h - c.h; cy++)
        for (let cx = Math.max(0, Math.floor(fx) - 1); cx <= Math.min(b.w - c.w, Math.floor(fx) + 2); cx++) {
          const dy = cy - fy;
          let q = Math.hypot(cx - fx, dy < 0 ? dy * 0.62 : dy);
          if (d.goal && d.goal.bay === bay && d.goal.x === cx && d.goal.y === cy) q -= 0.14;
          if (q < best && !this.logic.check(d.i, bay, cx, cy)) {
            best = q;
            goal = { bay, x: cx, y: cy };
          }
        }
    });
    const g = goal as typeof d.goal;
    const same = d.goal === g || (d.goal && g && d.goal.bay === g.bay && d.goal.x === g.x && d.goal.y === g.y);
    if (same) return;
    d.goal = g;
    const aim = this.foresee();
    if (aim !== this.aimNow) {
      this.aimNow = aim;
      this.emit();
    }
    this.ghosts.forEach((m) => (m.visible = false));
    if (!g) return;
    const b = this.level.bays[g.bay];
    c.cells.forEach(([cx, cy], k) => {
      const m = this.ghosts[k];
      m.visible = true;
      m.position.set(b.x + g.x + cx + 0.5, b.y + g.y + cy + 0.5, 0.2);
    });
    sfx('tick', { pitch: 0.8 + this.logic.fill * 0.5, gain: 0.6 });
    haptic('soft');
  }

  private onUp = (e: PointerEvent) => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    const { x, y } = this.local(e);
    if (!d.moved) {
      this.endHold();
      if (!d.fromShelf) this.tap(d.i);
      return;
    }
    this.hold(x, y);
    this.aim();
    const g = d.goal;
    const p = d.p.clone();
    this.endHold();
    if (g) {
      const s = this.logic.spots[d.i];
      if (s && s.bay === g.bay && s.x === g.x && s.y === g.y) this.settle(d.i, 0.5);
      else if (this.logic.place(d.i, g.bay, g.x, g.y)) this.put(d.i, g.bay);
      return;
    }
    // over the basket: back into it
    const finger = this.view.world(x, y, 0);
    if (d.fromShelf && finger.y < this.tray.y1 + 0.3) {
      if (this.logic.takeOut(d.i)) {
        this.vis[d.i].mode = 'tray';
        this.slots.delete(d.i);
        this.layTray();
        sfx('whoosh', { gain: 0.4 });
        this.after();
      }
      return;
    }
    // say why, but only when it was really meant to go there
    const why = this.reason(d.i, p);
    if (why) {
      sfx('wrong', { gain: 0.5 });
      this.say(why);
    } else sfx('whoosh', { gain: 0.35 });
    if (d.fromShelf) this.settle(d.i, 0.4);
  };

  private onCancel = (e: PointerEvent) => {
    if (this.drag && e.pointerId === this.drag.id) this.drop(true);
  };
  private drop(silent = false) {
    const d = this.drag;
    if (!d) return;
    this.endHold();
    if (d.fromShelf) this.settle(d.i, silent ? 0 : 0.4);
  }
  private endHold() {
    const d = this.drag!;
    this.vis[d.i].mode = this.logic.spots[d.i] ? 'shelf' : 'tray';
    this.drag = null;
    this.aimNow = null;
    this.ghosts.forEach((m) => (m.visible = false));
    this.shade(null);
    this.emit();
  }

  private reason(i: number, p: THREE.Vector3): string | null {
    const b = this.level.bays.find((q) => p.x > q.x - 0.3 && p.x < q.x + q.w + 0.3 && p.y > q.y - 0.3 && p.y < q.y + q.h + 0.5);
    if (!b) return null;
    const z = Fridge.zone(this.level.things[i].good, b.kind);
    if (z === 'cold') return 'Frozen food goes in the blue part';
    if (z === 'notcold') return 'Only frozen food in the blue part';
    return z === 'fresh' ? STORAGES[this.level.storage].fresh : null;
  }

  /** a tap on something in the basket: boxes turn, the rest gives a happy hop */
  private tap(i: number) {
    const v = this.vis[i];
    if (this.logic.turn(i)) {
      v.turnTo = this.logic.turned[i] ? Math.PI / 2 : 0;
      v.vs += 3;
      this.layTray(true);
      sfx('shelfSlide', { pitch: 1.25 });
      haptic('light');
      this.save();
    } else {
      v.vs += 4;
      materialSfx('place', GOODS[this.level.things[i].good].mat, { gain: 0.6, pitch: 1.1 });
    }
    this.emit();
  }

  /* ---------------- a hint ---------------- */

  /** Shows a good place for one thing. A text means: not now, because … */
  hint(): string | null {
    if (this.phase !== 'play') return this.phase === 'intro' ? 'One moment, the door is still closed!' : 'It is packed already!';
    if (this.help) {
      this.helpT = 9;
      return null;
    }
    if (!this.stuck && (!this.logic.waiting.length || this.basketX > 1)) return 'The next basket is on its way!';
    if (!this.showHelp()) return 'You are doing just fine!';
    this.hints++;
    sfx('hint');
    haptic('success');
    this.play('pawReach');
    this.save();
    this.emit();
    return null;
  }

  /** (again) the best thing to do now */
  private showHelp(): boolean {
    this.help = this.helper.next();
    this.helpT = 9;
    const h = this.help;
    this.gold.forEach((m) => (m.visible = false));
    if (!h) return false;
    const at = h.spot ?? this.logic.spots[h.i]!;
    // it arrives the right way round
    if (h.spot && !this.logic.spots[h.i] && this.logic.turned[h.i] !== h.spot.turned && this.drag?.i !== h.i && this.logic.turn(h.i)) {
      this.vis[h.i].turnTo = h.spot.turned ? Math.PI / 2 : 0;
      this.layTray(true);
    }
    const b = this.level.bays[at.bay];
    cellsOf(this.level.things[h.i].good, at.turned).cells.forEach(([cx, cy], k) => {
      const m = this.gold[k];
      m.visible = true;
      m.position.set(b.x + at.x + cx + 0.5, b.y + at.y + cy + 0.5, h.spot ? 0.12 : 0.55);
    });
    if (!h.spot) this.say('This one is in the way. Back into the basket!');
    return true;
  }
  private endHelp() {
    this.help = null;
    this.gold.forEach((m) => (m.visible = false));
  }
  /** something was moved: is the hint followed, or is there another good step now? */
  private checkHelp() {
    const h = this.help;
    if (!h) return;
    const { spots } = this.logic;
    const s = h.spot;
    const good = this.level.things[h.i].good;
    const done = s && spots.some((q, i) => q && this.level.things[i].good === good && q.bay === s.bay && q.x === s.x && q.y === s.y && q.turned === s.turned);
    if (done || (this.logic.done && !this.stuck)) {
      if (s) this.fx.burst('star', spotCenter(this.level, h.i, s).setZ(0.6), { n: 14, size: 0.42, speed: 1.8, up: 1.8, spread: 1, colors: GOLD_FX });
      this.endHelp();
    } else if (!this.showHelp()) this.endHelp();
  }

  private updateHelp(dt: number) {
    const h = this.help;
    this.aura.visible = !!h && this.phase === 'play' && this.vis[h.i].m.group.visible;
    if (!h || this.phase !== 'play') return;
    const g = this.vis[h.i].m.group;
    const c = cellsOf(this.level.things[h.i].good, this.logic.turned[h.i]);
    this.aura.position.set(g.position.x, g.position.y, g.position.z - 0.95);
    this.aura.scale.setScalar(Math.hypot(c.w, c.h) * g.scale.z * (1.62 + 0.1 * Math.sin(this.t * 4.6)));
    this.aura.material.rotation = this.t * 0.35;
    this.aura.material.opacity = 0.95;
    this.helpT += dt;
    const beat = 0.5 + 0.5 * Math.sin(this.t * 4.6);
    this.goldMat.opacity = 0.3 + 0.34 * beat;
    this.goldEdge.opacity = 0.7 + 0.3 * beat;
    const s = 0.96 + 0.05 * beat;
    for (const m of this.gold) if (m.visible) m.scale.set(s, s, 1);
    if (this.helpT < 1.7 || this.drag?.i === h.i) return;
    this.helpT = 0;
    // it hops, and a little star flies to where it goes
    const v = this.vis[h.i];
    if (v.born < 1) return;
    v.vs += 4.2;
    const from = v.m.group.position.clone().setZ(1.6);
    const to = h.spot ? spotCenter(this.level, h.i, h.spot).setZ(1) : new THREE.Vector3((this.tray.x0 + this.tray.x1) / 2, this.tray.y1 - 0.6, 1.6);
    const n = 13;
    for (let k = 0; k <= n; k++)
      setTimeout(() => {
        if (this.disposed || this.help !== h) return;
        const u = easeInOutCubic(k / n);
        const p = from.clone().lerp(to, u);
        p.x += Math.sin(u * Math.PI) * 0.9 * (to.x > from.x ? 1 : -1);
        this.fx.burst('star', p, { n: k === n ? 9 : 2, size: k === n ? 0.44 : 0.4, speed: k === n ? 1.3 : 0.2, up: 0.1, spread: k === n ? 0.6 : 0.16, gravity: 0.2, life: 0.6, colors: GOLD_FX, onTop: true });
      }, k * 48);
  }

  /* ---------------- putting away ---------------- */

  /** slides the packages in one behind the other: tk … tk … tk */
  private settle(i: number, power = 1) {
    const v = this.vis[i];
    v.mode = 'shelf';
    spotCenter(this.level, i, this.logic.spots[i]!, v.pos);
    v.slide = v.m.rest.map((_, k) => SLIDE + (v.m.rest.length - 1 - k) * 0.085);
    v.from = 1.3 * power + 0.2;
  }

  private put(i: number, bay: number) {
    const v = this.vis[i];
    this.settle(i);
    const now = this.t;
    this.streak = now - this.lastPut < 4 ? this.streak + 1 : 1;
    this.lastPut = now;
    // how neatly does it fit? count the open cells around it
    const s = this.logic.spots[i]!;
    const c = cellsOf(this.level.things[i].good, s.turned);
    const b = this.level.bays[bay];
    let open = 0;
    let touch = 0;
    for (const [cx, cy] of c.cells)
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1]]) {
        if (c.cells.some((q) => q[0] === cx + dx && q[1] === cy + dy)) continue;
        const px = s.x + cx + dx;
        const py = s.y + cy + dy;
        const inside = px >= 0 && py >= 0 && px < b.w && py < b.h;
        if (inside && this.logic.at(bay, px, py) === -1) open++;
        else touch++;
      }
    const fullNow = this.logic.bayFull(bay);
    // (no compliments for the very thing he asked you not to do)
    const upset = !!this.level.note && this.noteNow.mood !== 'broken' && noteState(this.level, this.logic.spots).mood === 'broken';
    if (upset) this.streak = 0;
    else if (fullNow && !this.full[bay]) {
      this.full[bay] = true;
      setTimeout(() => !this.disposed && this.bayDone(bay), 330);
    } else if (open === 0 && touch > 2) {
      setTimeout(() => {
        if (this.disposed) return;
        this.word(this.streak > 2 ? 'So neat!' : 'Snug!', v.pos);
        this.fx.burst('star', v.pos.clone().setZ(0.5), { n: 8, size: 0.4, speed: 1.6, up: 1.4, spread: c.w * 0.8 });
        this.emit();
      }, 300);
    }
    this.level.bays.forEach((_, k) => (this.full[k] = this.logic.bayFull(k)));
    this.ev.onPacked();
    this.after();
  }

  /** a shelf without a single gap */
  private bayDone(bay: number) {
    const b = this.level.bays[bay];
    this.glow[bay] = 1;
    const n = this.full.filter(Boolean).length;
    sfx('shelfDone', { pitch: Math.min(7, n - 1) });
    haptic('success');
    const mid = new THREE.Vector3(b.x + b.w / 2, b.y + b.h / 2, 0.4);
    this.word('Perfect fit!', mid, true);
    for (let k = 0; k < 4; k++) this.fx.burst('star', new THREE.Vector3(b.x + ((k + 0.5) / 4) * b.w, b.y + b.h * 0.6, 0.5), { n: 6, size: 0.45, speed: 1.4, up: 1.8, spread: 0.8 });
    // everything on it takes a little bow
    this.level.things.forEach((_, i) => {
      const s = this.logic.spots[i];
      if (s?.bay === bay) setTimeout(() => !this.disposed && (this.vis[i].vs += 3.4), s.x * 45);
    });
    this.play('happy');
    this.emit();
  }

  private play(a: CatAction) {
    if (this.phase !== 'done') this.cat.play(a);
  }

  /** after every change: next basket, finished, save */
  private after() {
    this.judge();
    const was = this.stuck;
    this.stuck = this.logic.done && !!this.level.note && this.noteNow.mood !== 'done' && !this.letGo;
    this.checkHelp();
    if (this.stuck && !was) {
      sfx('open', { delay: 0.5 });
      this.later(500, () => this.play('nod'));
    }
    if (this.logic.done && !this.stuck) {
      this.lead = this.level.note && this.noteNow.mood === 'done' ? (this.level.note.kind === 'nap' ? 3.5 : 2.3) : 0;
      this.phase = 'finale';
      this.phaseT = 0;
      this.finaleStep = 0;
      this.emit();
      return;
    }
    if (this.logic.nextBasket()) {
      setTimeout(() => {
        if (this.disposed) return;
        this.basketX = 14;
        sfx('basketDown', { delay: 0.32 });
        this.layTray();
        this.logic.waiting.forEach((i, k) => {
          this.vis[i].mode = 'tray';
          this.vis[i].born = -0.35 - k * 0.055;
          const s = this.slots.get(i)!;
          this.vis[i].m.group.position.set(s.x + 9, s.y, 0);
        });
        haptic('medium');
        this.say(this.logic.basket === this.level.baskets - 1 ? 'The last basket!' : `Basket ${this.logic.basket + 1} of ${this.level.baskets}`);
      }, 420);
    }
    this.save();
    this.emit();
  }
  private save() {
    if (this.disposed) return;
    this.ev.onSave({ ...this.logic.save(), hints: this.hints, help: !!this.help });
  }

  undo() {
    if (this.phase !== 'play' || this.drag) return;
    const before = this.logic.spots.slice();
    if (!this.logic.undo()) return;
    sfx('undo');
    haptic('light');
    this.level.things.forEach((t, i) => {
      const s = this.logic.spots[i];
      const v = this.vis[i];
      v.turnTo = this.logic.turned[i] ? Math.PI / 2 : 0;
      if (s && s !== before[i]) this.settle(i, 0.6);
      else if (!s) {
        v.mode = t.basket <= this.logic.basket ? 'tray' : 'hidden';
        if (v.mode === 'hidden') v.m.group.visible = false;
      }
    });
    this.full = this.level.bays.map((_, i) => this.logic.bayFull(i));
    this.layTray(true);
    this.judge(true);
    this.stuck = this.logic.done && !!this.level.note && this.noteNow.mood !== 'done';
    this.checkHelp();
    this.save();
    this.emit();
  }

  /* ---------------- the finale ---------------- */

  /** he jumps down to his cushion, turns round once and curls up */
  private goToSleep(T: number) {
    const to = this.cushion!.position;
    const u = clamp((T - 0.35) / 0.75, 0, 1);
    if (T < 0.35) return;
    const { root } = this.cat;
    const e = easeInOutCubic(u);
    const size = Math.min(1.02, this.level.bays[this.level.note!.bay].h * 0.42);
    root.position.set(this.catHome.x + (to.x - this.catHome.x) * e, this.catHome.y + (to.y + 0.2 - this.catHome.y) * e + Math.sin(u * Math.PI) * 0.9, this.catHome.z + (-0.55 - this.catHome.z) * e + Math.sin(u * Math.PI) * 2.6);
    root.scale.setScalar(this.catScale + (size - this.catScale) * e);
    if (this.f.scene.getObjectByName('catShadow')) this.f.scene.getObjectByName('catShadow')!.visible = false;
    if (u < 1 || this.asleep) return;
    this.asleep = true;
    this.cat.setPose('sleep', 0.7);
    this.cat.lookAt(null);
    materialSfx('place', 'soft');
    haptic('medium');
    this.fx.burst('puff', to.clone().setZ(0.3), { n: 8, size: 0.3, speed: 1.2, up: 0.4, spread: 1.6, gravity: 0.1, life: 0.45 });
    this.later(500, () => this.cat.play('purr'));
  }

  private finale(dt: number) {
    // first he sees that his note came true
    if (this.lead) {
      const nap = this.level.note!.kind === 'nap';
      if (nap) this.goToSleep(this.phaseT);
      if (!this.thanks && this.phaseT > (nap ? 1.5 : 0.35) && this.phaseT < this.lead) {
        this.thanks = true;
        if (!nap) this.cat.play('victory');
        this.emit();
      }
      if (this.thanks && this.phaseT >= this.lead) {
        this.thanks = false;
        this.emit();
      }
      if (this.phaseT < this.lead) return;
    }
    const T = this.phaseT - this.lead;
    const step = (n: number, at: number, fn: () => void) => {
      if (this.finaleStep === n && T >= at) {
        this.finaleStep++;
        fn();
      }
    };
    const { note } = this.level;
    // (nothing lands on a sleeping cat)
    const gaps = this.logic.gaps().filter((g) => !this.asleep || g.bay !== note!.bay || g.x < note!.x || g.x >= note!.x + CUSHION);
    const treatEnd = 0.75 + gaps.length * 0.15 + (gaps.length ? 0.35 : 0);
    // the cat fills the last gaps with fish biscuits
    step(0, 0.55, () => {
      if (gaps.length && !this.asleep) this.cat.play('pawReach');
      gaps.forEach((g, k) => {
        const b = this.level.bays[g.bay];
        const m = this.factory.treat();
        m.visible = false;
        this.f.things.add(m);
        const to = new THREE.Vector3(b.x + g.x + 0.5, b.y + g.y + 0.08, -0.3);
        this.treats.push({ g: m, from: this.catHome.clone().add(new THREE.Vector3(0, 0.8, 1.3)), to, at: 0.75 + k * 0.15, done: false });
      });
    });
    for (const q of this.treats) {
      if (T < q.at || q.done) continue;
      const u = clamp((T - q.at) / 0.38, 0, 1);
      q.g.visible = true;
      q.g.position.lerpVectors(q.from, q.to, easeInOutCubic(u));
      q.g.position.y += Math.sin(u * Math.PI) * 1.1;
      q.g.position.z += Math.sin(u * Math.PI) * 1.4;
      q.g.rotation.z = (1 - u) * 5;
      if (u >= 1) {
        q.done = true;
        q.g.rotation.z = 0;
        sfx('fitClick', { pitch: 1.1 + this.treats.indexOf(q) * 0.05 });
        haptic('light');
        this.fx.burst('dot', q.to.clone().setZ(0.4), { n: 5, size: 0.3, speed: 1, color: '#ffe0a0' });
      }
    }
    // a wave of light, from the bottom shelf to the top
    step(1, treatEnd, () => {
      const order = this.level.bays.map((b, i) => ({ i, y: b.y, x: b.x })).sort((a, b) => a.y - b.y || a.x - b.x);
      order.forEach((q, k) =>
        setTimeout(() => {
          if (this.disposed) return;
          this.glow[q.i] = 1;
          sfx('shelfDone', { pitch: Math.min(9, k), gain: 0.8 });
          haptic('light');
          this.level.things.forEach((_, i) => this.logic.spots[i]?.bay === q.i && (this.vis[i].vs += 3.6));
        }, k * 150),
      );
    });
    const waveEnd = treatEnd + this.level.bays.length * 0.15 + 0.55;
    step(2, waveEnd, () => {
      if (this.asleep) return;
      sfx('whoosh', { gain: 0.5 });
      this.cat.play('surprised');
    });
    // nobody closes the door on a sleeping cat: only the light goes down a little
    if (T > waveEnd && !this.asleep) this.door = 1 - easeInOutCubic(clamp((T - waveEnd) / 0.75, 0, 1));
    if (T > waveEnd + 0.35) this.light = 1 - clamp((T - waveEnd - 0.35) / 0.35, 0, 1) * (this.asleep ? 0.45 : 0.8);
    step(3, waveEnd + 0.44, () => !this.asleep && sfx(this.hum ? 'fridgeClose' : 'cupboardClose'));
    step(4, waveEnd + 0.74, () => {
      haptic('success');
      if (!this.asleep) this.cat.play('victory');
      const c = new THREE.Vector3(this.level.W / 2, this.level.H * 0.62, 1.2);
      this.fx.burst('confetti', c, { n: 60, size: 0.42, speed: 5, up: 6.5, spread: this.level.W * 0.7, gravity: 6, life: 2.2, onTop: true });
      this.fx.burst('heart', new THREE.Vector3(this.level.W / 2, this.level.H + 1, 0.4), { n: 9, size: 0.5, speed: 1.6, up: 2.2, onTop: true });
      sfx('levelComplete');
    });
    step(5, waveEnd + 1.75, () => {
      this.phase = 'done';
      this.ev.onComplete({ timeMs: this.logic.timeMs, repacks: this.logic.repacks, hints: this.hints, note: !!note && this.noteNow.mood === 'done' });
      this.emit();
    });
    void dt;
  }

  /* ---------------- frame ---------------- */

  private update(dt: number) {
    if (this.disposed) return;
    this.t += dt;
    this.cat.update(dt);
    if (this.paused) return;
    this.phaseT += dt;
    if (this.phase === 'intro') {
      const T = this.phaseT;
      if (this.finaleStep === 0 && T > 0.28) {
        this.finaleStep = 1;
        sfx(this.hum ? 'fridgeOpen' : 'cupboardOpen');
        haptic('light');
      }
      this.door = easeOutBack(clamp((T - 0.3) / 0.75, 0, 1), 0.7);
      this.light = clamp((T - 0.5) / 0.3, 0, 1);
      if (T > 0.95) {
        this.phase = 'play';
        this.finaleStep = 0;
        this.basketX = 14;
        sfx('basketDown', { delay: 0.3 });
        this.layTray(true);
        this.logic.waiting.forEach((i, k) => {
          this.vis[i].born = -0.3 - k * 0.055;
          const s = this.slots.get(i)!;
          this.vis[i].m.group.position.set(s.x + 9, s.y, 0);
        });
        // a hint that has been paid for is still there
        if (this.helpSaved && this.showHelp()) this.helpT = 0.6;
        this.helpSaved = false;
        // (left while he was asking about his note)
        if (this.logic.done) this.after();
        this.emit();
      }
    } else if (this.phase === 'play') this.logic.timeMs += dt * 1000;
    else if (this.phase === 'finale') this.finale(dt);

    this.f.setDoors(this.door);
    this.f.setLight(this.light);
    this.basketX *= Math.exp(-9 * dt);
    if (this.phase === 'finale' || this.phase === 'done') this.basketX -= dt * 26 + (this.phase === 'done' ? 0 : 0);
    this.basketMesh.position.x = (this.tray.x0 + this.tray.x1) / 2 + this.basketX;
    this.basketMesh.visible = Math.abs(this.basketX) < 16 && this.phase !== 'intro';

    this.stirred = false;
    this.vis.forEach((v, i) => this.move(v, i, dt));
    this.batch.update();
    if (this.stirred || this.phase === 'finale' || this.phase === 'intro') this.f.lights.key.shadow.needsUpdate = true;
    const bs = clamp(25 / this.view.unit, 0.2, 0.7);
    this.badges.forEach((g, i) => {
      const v = this.vis[i];
      const s = this.slots.get(i);
      g.visible = v.mode === 'tray' && !!s && v.born >= 0.6 && this.phase === 'play';
      if (!g.visible || !s) return;
      const c = cellsOf(this.level.things[i].good, this.logic.turned[i]);
      g.position.set(v.m.group.position.x + (c.w * s.s) / 2 - bs * 0.2, v.m.group.position.y + (c.h * s.s) / 2 - bs * 0.1, 0.75);
      g.scale.setScalar(bs * (1 + Math.sin(this.t * 3 + i) * 0.05));
    });
    this.glow.forEach((g, i) => {
      this.glow[i] = Math.max(0, g - dt * 1.15);
      FridgeScene.wash(this.f.bayGlow[i], Math.sin(Math.min(1, g) * Math.PI * 0.5) * 0.24 * (g > 0 ? 1 : 0));
      const gr = this.f.bayGrid[i];
      const see = this.drag?.moved && !(this.f.bayShade[i].userData.want as number) ? 0.5 : 0;
      if (Math.abs(gr.opacity - see) > 0.002) FridgeScene.wash(gr, gr.opacity + (see - gr.opacity) * (1 - Math.exp(-12 * dt)));
      const sh = this.f.bayShade[i];
      const want = (sh.userData.want as number | undefined) ?? 0;
      if (Math.abs(sh.opacity - want) > 0.002) FridgeScene.wash(sh, sh.opacity + (want - sh.opacity) * (1 - Math.exp(-14 * dt)));
    });
    const pulse = 0.5 + Math.sin(this.t * 7) * 0.12;
    this.ghostMat.opacity = pulse * (this.aimNow ? 1.25 : 0.8);
    this.ghostMat.color.set(this.aimNow === 'bad' ? '#ff5d7d' : this.aimNow === 'good' ? '#ffd23f' : '#c9ffe6');
    this.ghostEdge.color.set(this.aimNow === 'bad' ? '#e0204f' : this.aimNow === 'good' ? '#ffb300' : '#ffffff');
    this.updateHelp(dt);
    this.updateNote(dt);
    this.fx.update(dt);

    // where the cat looks
    if (this.asleep) return;
    if (this.drag?.moved) this.cat.lookAt(this.drag.p.clone().setZ(2.4));
    else if ((this.idleLook -= dt) < 0) {
      this.idleLook = 2 + Math.random() * 3;
      this.cat.lookAt(Math.random() < 0.55 ? new THREE.Vector3(this.level.W / 2 + (Math.random() - 0.5) * 6, this.tray.y1 + Math.random() * 3, 7) : null);
    }
  }

  private move(v: Vis, i: number, dt: number) {
    const g = v.m.group;
    const was = g.visible;
    const px = g.position.x;
    const py = g.position.y;
    this.pose(v, i, dt);
    const sliding = v.slide.some((s) => s > -1);
    setSliding(v.m, sliding);
    if (sliding || g.visible !== was || Math.abs(g.position.x - px) + Math.abs(g.position.y - py) > 0.002 || Math.abs(v.vs) > 0.03) this.stirred = true;
  }

  private pose(v: Vis, i: number, dt: number) {
    const g = v.m.group;
    if (v.mode === 'hidden') {
      g.visible = false;
      return;
    }
    let goal = v.pos;
    let scale = 1;
    let rate = 24;
    if (v.mode === 'held') {
      const d = this.drag;
      if (d && d.i === i) {
        goal = d.p;
        if (d.moved) {
          goal = d.p.clone().setZ(LIFT);
          v.tilt += (clamp(-d.vx * 0.02, -0.3, 0.3) - v.tilt) * (1 - Math.exp(-12 * dt));
          d.vx *= Math.exp(-6 * dt);
          rate = 34;
        } else scale = this.slots.get(i)?.s ?? 1;
        if (d.fromShelf) scale = 1;
      }
    } else {
      v.tilt *= Math.exp(-14 * dt);
      if (v.mode === 'tray') {
        const s = this.slots.get(i);
        if (!s) {
          g.visible = false;
          return;
        }
        goal = new THREE.Vector3(s.x, s.y, 0);
        scale = s.s;
        rate = 13;
      }
    }
    if (v.born < 1) v.born = Math.min(1, v.born + dt * (v.born < 0 ? 1 : 3));
    if (v.mode === 'tray' && (v.born < 0 || this.phase === 'intro')) {
      g.visible = false;
      return;
    }
    g.visible = true;
    const k = 1 - Math.exp(-rate * dt);
    g.position.lerp(goal, k);
    v.scale += (scale - v.scale) * (1 - Math.exp(-18 * dt));
    v.vs += ((1 - v.squash) * 420 - v.vs * 17) * dt;
    v.squash += v.vs * dt;
    const q = clamp(v.squash, 0.7, 1.35);
    const wide = 1 / Math.sqrt(q);
    g.scale.set(v.scale * wide, v.scale * q, v.scale);
    // squash from the feet, not from the middle
    v.m.pivot.position.y = v.mode === 'shelf' ? 0 : 0;
    v.m.pivot.rotation.z += (v.turnTo + v.tilt - v.m.pivot.rotation.z) * (1 - Math.exp(-17 * dt));
    v.m.pivot.rotation.x = v.mode === 'held' && this.drag?.moved ? 0.08 : 0;

    // the packages slide in one after another
    const n = v.slide.length;
    for (let c = 0; c < n; c++) {
      if (v.slide[c] <= -1) continue;
      const was = v.slide[c];
      v.slide[c] -= dt;
      const u = clamp(1 - v.slide[c] / SLIDE, 0, 1);
      const e = easeOutCubic(u);
      v.m.copies[c].position.z = v.m.rest[c] + (1 - e) * (v.from - v.m.rest[c]);
      if (was > 0 && v.slide[c] <= 0) {
        v.slide[c] = -1;
        v.m.copies[c].position.z = v.m.rest[c];
        const mat = GOODS[this.level.things[i].good].mat;
        const left = v.slide.filter((s) => s > 0).length;
        const pitch = 0.92 + this.logic.fill * 0.35 + (n - 1 - left) * 0.05;
        if (left) {
          sfx('shelfSlide', { pitch, gain: 0.55 });
          haptic('soft');
        } else {
          materialSfx('place', mat, { pitch, gain: 0.9 });
          sfx('fitClick', { pitch, gain: 0.9 });
          haptic('medium');
          v.vs -= 3.4;
          this.neighbours(i);
          const s = this.logic.spots[i];
          if (s) {
            const w = cellsOf(this.level.things[i].good, s.turned);
            this.fx.burst('puff', new THREE.Vector3(v.pos.x, v.pos.y - w.h / 2 + 0.1, 0.35), { n: 2 + w.w * 2, size: 0.26, speed: 1.2, up: 0.3, spread: w.w * 0.9, gravity: 0.1, life: 0.38 });
          }
        }
      }
    }
  }

  /** things next to a landing shiver a little */
  private neighbours(i: number) {
    const s = this.logic.spots[i];
    if (!s) return;
    this.logic.spots.forEach((q, k) => {
      if (k !== i && q && q.bay === s.bay && Math.abs(this.vis[k].pos.x - this.vis[i].pos.x) < 2.3) this.vis[k].vs += 1.1;
    });
  }

  /* ---------------- dev helpers ---------------- */

  /** puts the next n things on their place in the known solution */
  devSolve(n = 999, gap = 260) {
    const go = () => {
      if (this.disposed || n-- <= 0 || this.phase !== 'play') return;
      const L = this.level;
      const i = this.logic.waiting.sort((a, b) => L.solution[a].y - L.solution[b].y)[0];
      if (i !== undefined) {
        const s = L.solution[i];
        if (this.logic.turned[i] !== s.turned) {
          this.logic.turn(i);
          this.vis[i].turnTo = s.turned ? Math.PI / 2 : 0;
        }
        if (this.logic.place(i, s.bay, s.x, s.y)) this.put(i, s.bay);
      }
      setTimeout(go, i === undefined ? 500 : gap);
      if (i === undefined) n++;
    };
    go();
  }
  devInfo() {
    const out = this.logic.waiting.map((i) => {
      const s = this.slots.get(i);
      const p = s ? this.view.project(new THREE.Vector3(s.x, s.y, 0)) : null;
      const q = this.view.project(spotCenter(this.level, i, this.level.solution[i]));
      return { i, good: this.level.things[i].good, turned: this.logic.turned[i], wantTurned: this.level.solution[i].turned, at: p && [Math.round(p.x), Math.round(p.y)], to: [Math.round(q.x), Math.round(q.y)], y: this.level.solution[i].y };
    });
    return { unit: Math.round(this.view.unit), phase: this.phase, waiting: out, scale: [...this.slots.values()][0]?.s, tray: this.tray, things: this.level.things.length };
  }
}
