/**
 * Fridge Dreams — the fridge itself: cabinet, shelves, drawer, freezer, doors
 * and light. Used by the game and for the pictures in the map and gallery.
 * One cell = 1 unit; (0,0) is the bottom-left corner inside, z = 0 the front.
 */
import * as THREE from 'three';
import { ModelBuilder, heartShape, roundRectShape, starShape, disposeObject } from '../../three/builder';
import { dreamyLights } from '../../three/stage';
import { useEnv } from '../../three/env';
import { DEPTH, GoodsFactory, copyZ } from './models';
import { GOODS, cellsOf } from './goods';
import type { Bay, FridgeLevel, Spot } from './logic';
import { SHELF } from './levels';

/** thickness of the cabinet */
export const WALL = 0.34;
const BACK = -DEPTH - 0.12;

export interface FridgeLook {
  body: string;
  bodyDark: string;
  trim: string;
  inner: string;
  accent: string;
}
/** every world has its own fridge */
export const LOOKS: FridgeLook[] = [
  { body: '#6fdcbb', bodyDark: '#35a888', trim: '#ffffff', inner: '#bcd9ee', accent: '#ff7fae' },
  { body: '#ffc24f', bodyDark: '#e08a22', trim: '#fff8ea', inner: '#c6dcea', accent: '#4bb062' },
  { body: '#ff86b8', bodyDark: '#d64c87', trim: '#ffffff', inner: '#c4d6f0', accent: '#ffc62e' },
  { body: '#6fa8ff', bodyDark: '#3869d0', trim: '#ffffff', inner: '#bfd6f2', accent: '#ff7a48' },
  { body: '#a8284a', bodyDark: '#6a122c', trim: '#f3cf7a', inner: '#cbd3ea', accent: '#f3cf7a' },
];

/** one stack of groceries: a pivot in the middle of its cells with the packages behind each other */
export interface ThingModel {
  group: THREE.Group;
  pivot: THREE.Group;
  copies: THREE.Group[];
  /** the same packages in one piece, shown while nothing slides (fewer draw calls) */
  still: THREE.Group;
  /** resting depth of every package */
  rest: number[];
}
/** shows the loose packages or the one-piece version */
export function setSliding(m: ThingModel, sliding: boolean) {
  if (m.still.visible !== sliding) return;
  m.still.visible = !sliding;
  for (const c of m.copies) c.visible = sliding;
}
export function makeThing(f: GoodsFactory, id: keyof typeof GOODS, v: number, turned: boolean): ThingModel {
  const d = GOODS[id];
  const group = new THREE.Group();
  const pivot = new THREE.Group();
  group.add(pivot);
  const copies: THREE.Group[] = [];
  const rest: number[] = [];
  for (let k = 0; k < d.n; k++) {
    const c = f.one(id, v);
    rest.push(copyZ(d.n, k));
    c.position.set(0, -d.h / 2, rest[k]);
    c.visible = false;
    pivot.add(c);
    copies.push(c);
  }
  const still = f.stack(id, v);
  still.position.y = -d.h / 2;
  pivot.add(still);
  pivot.rotation.z = turned ? Math.PI / 2 : 0;
  return { group, pivot, copies, still, rest };
}
/** where the middle of a thing is when it stands on a spot */
export function spotCenter(level: FridgeLevel, i: number, s: Spot, out = new THREE.Vector3()) {
  const b = level.bays[s.bay];
  const c = cellsOf(level.things[i].good, s.turned);
  return out.set(b.x + s.x + c.w / 2, b.y + s.y + c.h / 2, 0);
}

export class FridgeScene {
  readonly scene = new THREE.Scene();
  readonly root = new THREE.Group();
  readonly things = new THREE.Group();
  readonly look: FridgeLook;
  /** left and right door, 0 = closed, 1 = open */
  private doors: THREE.Group[] = [];
  private strips: THREE.MeshBasicMaterial[] = [];
  private bulb: THREE.PointLight;
  /** a warm wash over a bay (finished shelves) */
  readonly bayGlow: THREE.MeshBasicMaterial[] = [];
  /** faint cells, shown while something is carried */
  readonly bayGrid: THREE.LineBasicMaterial[] = [];
  /** a cool shade over bays where the held thing may not go */
  readonly bayShade: THREE.MeshBasicMaterial[] = [];
  readonly lights: ReturnType<typeof dreamyLights>;

  constructor(
    readonly level: FridgeLevel,
    opts: { shadows?: boolean; shadowSize?: number } = {},
  ) {
    const { W, H } = level;
    this.look = LOOKS[level.world];
    useEnv(this.scene, 0.5);
    this.lights = dreamyLights({ shadow: opts.shadows !== false, shadowSize: opts.shadowSize ?? 1024, area: Math.max(W, H) * 0.72 + 1.5, keyIntensity: 1.75 });
    const { key, fill, hemi } = this.lights;
    // a little less daylight: colours stay deep and the lamp inside can glow
    hemi.intensity = 0.95;
    fill.intensity = 0.45;
    // light from the front, so deep shelves stay bright
    key.position.set(W / 2 + 4, H / 2 + 8, 15);
    key.target.position.set(W / 2, H / 2, -1);
    fill.position.set(-6, H / 2, 8);
    this.scene.add(this.lights.group);
    this.scene.add(this.root);
    this.root.add(this.cabinet());
    level.bays.forEach((b, i) => this.root.add(this.bay(b, i)));
    this.bulb = new THREE.PointLight('#fff4d8', 0, Math.max(W, H) * 1.7, 1.2);
    this.bulb.position.set(W / 2, H - 0.4, 0.9);
    this.root.add(this.bulb);
    this.buildDoors();
    this.root.add(this.things);
    this.setLight(1);
    this.setDoors(1);
  }

  private cabinet(): THREE.Group {
    const { W, H } = this.level;
    const L = this.look;
    const b = new ModelBuilder();
    const D = DEPTH + 0.5;
    const z = -D / 2 + 0.06;
    const cy = H / 2;
    // sides, top, bottom
    for (const s of [-1, 1]) b.box(WALL, H + WALL * 2, D, { x: W / 2 + s * (W / 2 + WALL / 2), y: cy, z, color: L.bodyDark, top: L.body, r: 0.12, seg: 3, finish: 'gloss' });
    b.box(W + WALL * 2 + 0.06, WALL + 0.1, D + 0.06, { x: W / 2, y: H + WALL / 2 + 0.05, z, color: L.body, r: 0.16, seg: 3, finish: 'gloss' });
    b.box(W + WALL * 2 + 0.06, WALL + 0.12, D + 0.06, { x: W / 2, y: -WALL / 2 - 0.16, z, color: L.bodyDark, r: 0.14, seg: 3, finish: 'gloss' });
    // the rubber seal around the opening
    for (const s of [-1, 1]) b.box(0.08, H + 0.1, 0.1, { x: W / 2 + s * (W / 2 + 0.03), y: cy, z: 0.03, color: L.trim, r: 0.03, finish: L.trim === '#f3cf7a' ? 'metal' : 'satin' });
    b.box(W + 0.14, 0.08, 0.1, { x: W / 2, y: H + 0.03, z: 0.03, color: L.trim, r: 0.03, finish: L.trim === '#f3cf7a' ? 'metal' : 'satin' });
    // back wall
    b.box(W + 0.1, H + 0.1, 0.1, { x: W / 2, y: cy, z: BACK, color: L.inner, r: 0 });
    b.box(W * 0.6, 0.1, 0.14, { x: W / 2, y: -WALL / 2 - 0.13, z: 0.12, color: L.trim, r: 0.04, finish: 'metal' });
    for (const s of [-1, 1]) b.cyl(0.18, 0.23, 0.24, { x: W / 2 + s * (W / 2 - 0.25), y: -WALL - 0.31, z: -0.35, color: '#4a3a5c', seg: 14 });
    const g = b.build('cabinet');
    // light strips along both sides of the opening
    for (const s of [-1, 1]) {
      const mat = new THREE.MeshBasicMaterial({ color: '#fffbe6', transparent: true, opacity: 1 });
      this.strips.push(mat);
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, H * 0.94, 0.09), mat);
      m.position.set(W / 2 + s * (W / 2 - 0.01), cy, -0.12);
      g.add(m);
    }
    return g;
  }

  private bay(b: Bay, index: number): THREE.Group {
    const L = this.look;
    const { W, H } = this.level;
    const m = new ModelBuilder();
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    const back = b.kind === 'freezer' ? '#7fb8f2' : b.kind === 'drawer' ? '#a9d495' : b.kind === 'door' ? '#e6c6da' : L.inner;
    m.box(b.w + 0.02, b.h + 0.02, 0.06, { x: cx, y: cy, z: BACK + 0.09, color: back, top: b.kind === 'freezer' ? '#b9dcff' : b.kind === 'drawer' ? '#cdeabf' : b.kind === 'door' ? '#f6e2ee' : '#e2f0fb', r: 0 });
    // side panels where the bay does not touch the cabinet
    const panel = b.kind === 'freezer' ? '#d5ecff' : '#f5f8ff';
    if (b.x > 0.02) m.box(0.09, b.h + SHELF * 0.6, DEPTH, { x: b.x - 0.06, y: cy - 0.02, z: -DEPTH / 2, color: panel, r: 0.03, finish: 'satin' });
    if (b.x + b.w < W - 0.02) m.box(0.09, b.h + SHELF * 0.6, DEPTH, { x: b.x + b.w + 0.06, y: cy - 0.02, z: -DEPTH / 2, color: panel, r: 0.03, finish: 'satin' });
    // the floor of the bay: a plate with a lip at the front
    const floor = b.kind === 'freezer' ? '#e3f3ff' : b.kind === 'drawer' ? '#e9f9df' : '#f3f8ff';
    m.box(b.w + 0.04, 0.09, DEPTH, { x: cx, y: b.y - 0.05, z: -DEPTH / 2, color: floor, r: 0.02, finish: 'gloss' });
    const lip = b.kind === 'freezer' ? '#5fb2f5' : b.kind === 'drawer' ? '#7ccb6a' : b.kind === 'door' ? L.accent : L.trim;
    const under = b.y < 0.02 ? 0.12 : SHELF * 0.82;
    m.box(b.w + 0.06, under, 0.13, { x: cx, y: b.y - under / 2, z: 0.02, color: lip, r: 0.05, finish: lip === '#f3cf7a' ? 'metal' : 'gloss' });
    // little notches: one for every cell
    for (let x = 1; x < b.w; x++) m.box(0.035, under * 0.62, 0.03, { x: b.x + x, y: b.y - under / 2, z: 0.085, color: b.kind === 'shelf' ? '#b9c4dc' : '#ffffff', r: 0 });
    if (b.kind === 'freezer') {
      // a little drift of snow along the back
      for (let i = 0; i < b.w * 3; i++) m.sphere(0.17 + ((i * 7) % 5) * 0.04, { x: b.x + 0.15 + (i / (b.w * 3)) * (b.w - 0.1), y: b.y + 0.02, z: -DEPTH + 0.08 + ((i * 5) % 3) * 0.05, sy: 0.7, sz: 0.5, color: '#ffffff', finish: 'satin', seg: 9 });
      for (let k = 0; k < 3; k++) m.box(0.045, 0.27, 0.03, { x: b.x + b.w - 0.24, y: b.y - under / 2, z: 0.1, rz: (k * Math.PI) / 3, color: '#ffffff', r: 0.01, sx: 0.8, sy: 0.72 });
    }
    if (b.kind === 'drawer') {
      const s = new THREE.Shape();
      s.moveTo(0, -0.1);
      s.bezierCurveTo(0.1, -0.05, 0.08, 0.07, 0, 0.11);
      s.bezierCurveTo(-0.08, 0.07, -0.1, -0.05, 0, -0.1);
      m.shape(s, 0.02, { x: b.x + b.w - 0.24, y: b.y - under / 2, z: 0.1, rz: -0.6, color: '#ffffff', bevel: 0 });
      // a clear front, low enough to look and reach over
      m.box(b.w + 0.04, 0.22, 0.05, { x: cx, y: b.y + 0.11, z: 0.05, color: '#e8ffe0', r: 0.02, finish: 'glass' });
    }
    if (b.kind === 'door') m.box(b.w + 0.04, 0.2, 0.05, { x: cx, y: b.y + 0.1, z: 0.05, color: '#ffffff', r: 0.02, finish: 'glass' });
    const g = m.build('bay');
    g.traverse((o) => {
      const q = o as THREE.Mesh;
      // plates only catch shadows: a shelf must not darken the one below it
      if (q.isMesh) q.castShadow = false;
    });
    const wash = (color: string, z: number, blend: THREE.Blending) => {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, blending: blend });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(b.w + 0.04, b.h), mat);
      p.position.set(cx, cy, z);
      p.renderOrder = 8;
      p.visible = false;
      g.add(p);
      mat.userData.mesh = p;
      return mat;
    };
    this.bayGlow[index] = wash('#ffe39a', 0.16, THREE.AdditiveBlending);
    this.bayShade[index] = wash('#2b1e5c', 0.15, THREE.NormalBlending);
    const pts: number[] = [];
    for (let x = 1; x < b.w; x++) pts.push(b.x + x, b.y + 0.04, 0, b.x + x, b.y + b.h - 0.04, 0);
    for (let y = 1; y < b.h; y++) pts.push(b.x + 0.04, b.y + y, 0, b.x + b.w - 0.04, b.y + y, 0);
    const grid = new THREE.LineBasicMaterial({ color: '#6f84d8', transparent: true, opacity: 0, depthWrite: false });
    const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), grid);
    // on the back half, so the lines never run across the groceries
    lines.position.z = -DEPTH / 2;
    lines.visible = false;
    grid.userData.mesh = lines;
    g.add(lines);
    this.bayGrid[index] = grid;
    void H;
    return g;
  }

  private buildDoors() {
    const { W, H } = this.level;
    const L = this.look;
    const w = W / 2 + WALL + 0.02;
    const h = H + WALL * 2 + 0.05;
    for (const s of [-1, 1]) {
      const hinge = new THREE.Group();
      hinge.position.set(W / 2 + s * (W / 2 + WALL), H / 2, 0.12);
      const b = new ModelBuilder();
      const x = (-s * w) / 2;
      b.box(w - 0.03, h, 0.34, { x, z: 0.17, color: L.bodyDark, top: L.body, r: 0.13, seg: 3, finish: 'gloss' });
      b.box(w - 0.3, h - 0.3, 0.06, { x, z: 0.0, color: '#ffffff', r: 0.02 });
      // handle by the middle
      b.capsule(0.09, h * 0.3, { x: -s * (w - 0.34), z: 0.5, y: 0.2, color: L.trim, finish: 'metal' });
      for (const e of [-1, 1]) b.cyl(0.06, 0.06, 0.2, { x: -s * (w - 0.34), y: 0.2 + e * h * 0.14, z: 0.4, rx: Math.PI / 2, color: L.trim, finish: 'metal', seg: 10 });
      // magnets
      if (s < 0) {
        b.shape(heartShape(0.62), 0.09, { x: x + 0.05, y: h * 0.27, z: 0.38, rz: 0.12, color: '#ff5f92', finish: 'gloss', bevel: 0.04 });
        b.box(0.9, 0.7, 0.03, { x: x - 0.1, y: -h * 0.05, z: 0.36, rz: -0.06, color: '#fffdf4', r: 0.02 });
        b.box(0.7, 0.42, 0.02, { x: x - 0.1, y: -h * 0.03, z: 0.38, rz: -0.06, color: '#c9e6ff', r: 0.01 });
        b.sphere(0.11, { x: x - 0.12, y: -h * 0.045, z: 0.39, sz: 0.2, color: '#2a2038', seg: 12 });
        for (const e of [-1, 1]) b.cone(0.05, 0.1, { x: x - 0.12 + e * 0.07, y: -h * 0.045 + 0.11, z: 0.39, sz: 0.3, color: '#2a2038', seg: 4 });
        b.sphere(0.07, { x: x - 0.1, y: -h * 0.05 + 0.34, z: 0.4, color: L.accent, finish: 'gloss', seg: 10 });
      } else {
        b.shape(starShape(0.34, 0.16), 0.09, { x, y: h * 0.3, z: 0.38, rz: -0.2, color: '#ffd23a', finish: 'gloss', bevel: 0.04 });
        b.sphere(0.24, { x: x + 0.12, y: h * 0.08, z: 0.38, sz: 0.4, sy: 0.85, color: '#ffffff', finish: 'gloss', seg: 14 });
        for (const [dx, dy] of [[-0.24, 0.24], [-0.08, 0.36], [0.1, 0.36], [0.26, 0.24]]) b.sphere(0.09, { x: x + 0.12 + dx, y: h * 0.08 + dy, z: 0.38, sz: 0.5, color: '#ffffff', finish: 'gloss', seg: 10 });
        b.shape(roundRectShape(0.8, 0.5, 0.1), 0.05, { x: x + 0.05, y: -h * 0.14, z: 0.37, rz: 0.08, color: L.accent, bevel: 0.02 });
        for (let i = 0; i < 3; i++) b.box(0.5 - i * 0.1, 0.045, 0.02, { x: x + 0.05, y: -h * 0.14 + 0.12 - i * 0.12, z: 0.42, rz: 0.08, color: '#ffffff', r: 0 });
      }
      const leaf = b.build('door');
      hinge.add(leaf);
      hinge.userData.side = s;
      this.root.add(hinge);
      this.doors.push(hinge);
    }
  }

  setDoors(open: number) {
    for (const d of this.doors) {
      const s = d.userData.side as number;
      d.rotation.y = s * open * 1.7;
    }
  }
  setLight(k: number) {
    this.bulb.intensity = 2.6 * k;
    for (const m of this.strips) {
      m.color.set('#fffbe6').multiplyScalar(0.35 + 0.65 * Math.min(1, k));
      m.opacity = 0.5 + 0.5 * Math.min(1, k);
    }
  }
  /** shows or hides a wash without drawing it needlessly */
  static wash(m: THREE.MeshBasicMaterial | THREE.LineBasicMaterial, opacity: number) {
    m.opacity = opacity;
    (m.userData.mesh as THREE.Object3D).visible = opacity > 0.004;
  }

  dispose() {
    this.root.remove(this.things);
    disposeObject(this.root);
    this.lights.key.shadow.map?.dispose();
  }
}

/** Camera looking slightly down into the fridge; `fit` puts a world rectangle (on z = 0) into a screen rectangle. */
export class FridgeView {
  readonly camera = new THREE.PerspectiveCamera(17, 1, 1, 140);
  private target = new THREE.Vector3();
  private dist = 40;
  private w = 1;
  private h = 1;
  constructor(private pitch = 0.13) {}

  private place() {
    const c = this.camera;
    c.position.set(this.target.x, this.target.y + Math.sin(this.pitch) * this.dist, this.target.z + Math.cos(this.pitch) * this.dist);
    c.lookAt(this.target);
    c.updateMatrixWorld();
  }
  project(p: THREE.Vector3) {
    const v = p.clone().project(this.camera);
    return { x: ((v.x + 1) / 2) * this.w, y: ((1 - v.y) / 2) * this.h };
  }
  fit(w: number, h: number, world: { x0: number; x1: number; y0: number; y1: number }, screen: { x: number; y: number; w: number; h: number }) {
    this.w = w;
    this.h = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.target.set((world.x0 + world.x1) / 2, (world.y0 + world.y1) / 2, 0);
    for (let i = 0; i < 9; i++) {
      this.place();
      const ps = [
        [world.x0, world.y0],
        [world.x1, world.y0],
        [world.x0, world.y1],
        [world.x1, world.y1],
      ].map(([x, y]) => this.project(new THREE.Vector3(x, y, 0)));
      const x0 = Math.min(...ps.map((p) => p.x));
      const x1 = Math.max(...ps.map((p) => p.x));
      const y0 = Math.min(...ps.map((p) => p.y));
      const y1 = Math.max(...ps.map((p) => p.y));
      const k = Math.max((x1 - x0) / screen.w, (y1 - y0) / screen.h);
      const unit = (x1 - x0) / (world.x1 - world.x0);
      this.dist *= k;
      this.target.x += ((x0 + x1) / 2 - (screen.x + screen.w / 2)) / unit / Math.max(0.5, 1);
      this.target.y -= ((y0 + y1) / 2 - (screen.y + screen.h / 2)) / unit;
    }
    this.place();
  }
  /** screen point → world, on a plane z = const */
  world(x: number, y: number, z = 0, out = new THREE.Vector3()) {
    const c = this.camera;
    const dir = new THREE.Vector3((x / this.w) * 2 - 1, 1 - (y / this.h) * 2, 0.5).unproject(c).sub(c.position).normalize();
    const t = (z - c.position.z) / dir.z;
    return out.copy(c.position).addScaledVector(dir, t);
  }
  /** pixels per cell on the front of the shelves */
  get unit() {
    const a = this.project(new THREE.Vector3(this.target.x, this.target.y, 0));
    const b = this.project(new THREE.Vector3(this.target.x + 1, this.target.y, 0));
    return b.x - a.x;
  }
}
