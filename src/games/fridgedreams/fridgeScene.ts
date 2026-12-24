/**
 * Fridge Dreams — the fridge, cupboard, market stall … with everything that
 * moves or glows: doors, light and the washes over the shelves (cabinets.ts
 * builds the furniture itself). Used by the game and for the pictures in the map and gallery.
 * One cell = 1 unit; (0,0) is the bottom-left corner inside, z = 0 the front.
 */
import * as THREE from 'three';
import { ModelBuilder, disposeObject } from '../../three/builder';
import { dreamyLights } from '../../three/stage';
import { useEnv } from '../../three/env';
import { DEPTH, GoodsFactory, copyZ } from './models';
import { GOODS, cellsOf } from './goods';
import type { Bay, FridgeLevel, Spot } from './logic';
import { WALL, type Look } from './cabinetParts';
import { CABINETS, buildBay, lookOf } from './cabinets';

export { WALL };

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
  readonly look: Look;
  /** height of the place where the cat sits */
  readonly top: number;
  /** left and right door, 0 = closed, 1 = open */
  private doors: THREE.Group[] = [];
  /** or a blind that rolls down */
  private shutter: THREE.Group | null = null;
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
    this.look = lookOf(level.storage, level.world);
    this.top = H + CABINETS[level.storage].top;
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
    // all shelves and drawers together are one model
    const m = new ModelBuilder(true);
    for (const b of level.bays) buildBay(m, b, W, level.storage, this.look);
    const bays = m.build('bays');
    // plates only catch shadows: a shelf must not darken the one below it
    bays.traverse((o) => (o.castShadow = false));
    this.root.add(bays);
    level.bays.forEach((b, i) => this.root.add(this.bay(b, i)));
    this.bulb = new THREE.PointLight(CABINETS[level.storage].lamps ? '#fff4d8' : '#ffe8c0', 0, Math.max(W, H) * 1.7, 1.2);
    this.bulb.position.set(W / 2, H - 0.4, 0.9);
    this.root.add(this.bulb);
    this.buildDoors();
    this.root.add(this.things);
    this.setLight(1);
    this.setDoors(1);
  }

  private cabinet(): THREE.Group {
    const { W, H, storage } = this.level;
    const kind = CABINETS[storage];
    const b = new ModelBuilder(true);
    kind.frame(b, W, H, this.look);
    const g = b.build('cabinet');
    // light strips along both sides of the opening
    if (kind.lamps)
      for (const s of [-1, 1]) {
        const mat = new THREE.MeshBasicMaterial({ color: kind.lamps, transparent: true, opacity: 1 });
        mat.userData.color = kind.lamps;
        this.strips.push(mat);
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, H * 0.94, 0.09), mat);
        m.position.set(W / 2 + s * (W / 2 - 0.01), H / 2, -0.12);
        g.add(m);
      }
    return g;
  }

  /** the washes and the faint cells over one bay */
  private bay(b: Bay, index: number): THREE.Group {
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    const g = new THREE.Group();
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
    return g;
  }

  private buildDoors() {
    const { W, H, storage } = this.level;
    const kind = CABINETS[storage];
    if (kind.front === 'shutter') {
      const b = new ModelBuilder(true);
      kind.leaf(b, W + 0.24, H + 0.36, this.look, 0);
      this.shutter = b.build('shutter');
      this.shutter.position.set(W / 2, H + 0.2, 0);
      this.root.add(this.shutter);
      return;
    }
    const w = W / 2 + WALL + 0.02;
    const h = H + WALL * 2 + 0.05;
    for (const s of [-1, 1]) {
      const hinge = new THREE.Group();
      hinge.position.set(W / 2 + s * (W / 2 + WALL), H / 2, 0.12);
      const b = new ModelBuilder(true);
      kind.leaf(b, w, h, this.look, s);
      hinge.add(b.build('door'));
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
    if (this.shutter) {
      // it rolls up below the awning
      const down = Math.max(0, 1 - open);
      this.shutter.visible = down > 0.02;
      this.shutter.scale.y = Math.max(0.02, down);
    }
  }
  setLight(k: number) {
    this.bulb.intensity = 2.6 * k;
    for (const m of this.strips) {
      m.color.set(m.userData.color as string).multiplyScalar(0.35 + 0.65 * Math.min(1, k));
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
