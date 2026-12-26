/**
 * A complete room scene: shell + placed items + completion lighting +
 * ambient animation. Used by the game, the gallery thumbnails and previews.
 */
import * as THREE from 'three';
import { ModelBuilder, contactShadow, isShared, moveTo } from '../../three/builder';
import { SoftMaterial } from '../../three/softMaterial';
import { Batcher } from '../../three/batch';
import { useEnv } from '../../three/env';
import { buildShell, type RoomShell } from './roomShell';
import { buildSite, siteFrame } from './places/scenery';
import { itemDef, ItemFactory } from './items';
import { paintingTexture } from './textures';
import type { ResolvedRoom, Slot } from './roomDef';
import type { PostCtx } from './itemTypes';
import { damp } from '../../core/util';

export const ISO_DIR = new THREE.Vector3(1, 0.82, 1).normalize();

export interface RoomScene {
  scene: THREE.Scene;
  room: ResolvedRoom;
  shell: RoomShell;
  items: THREE.Group;
  objs: Map<string, THREE.Group>;
  ctx: PostCtx;
  factory: ItemFactory;
  place(slot: Slot): THREE.Group;
  /** 0 = daylight while decorating, 1 = cosy evening glow */
  lit: number;
  setLit(t: number): void;
  update(dt: number, t: number): void;
  /** how many objects moved in the last update */
  moved: number;
  dispose(): void;
}

/** what hangs in the frames on the wall */
export const wallArt: PostCtx['art'] = (seed: number) => paintingTexture(seed + 1);

/** Put an item at its slot transform. */
export function applySlot(obj: THREE.Object3D, slot: Slot) {
  obj.position.set(slot.pos[0], slot.pos[1], slot.pos[2]);
  obj.rotation.set(0, slot.rotY, 0);
  obj.scale.setScalar(slot.scale);
}

function cloudBase(room: ResolvedRoom): THREE.Group {
  const b = new ModelBuilder();
  const { W, D } = room;
  const puffs: [number, number, number, number][] = [];
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    puffs.push([t * W, -0.62 - (i % 2) * 0.12, D + 0.1, 0.55 + (i % 3) * 0.14]);
    puffs.push([W + 0.1, -0.62 - ((i + 1) % 2) * 0.12, t * D, 0.55 + ((i + 1) % 3) * 0.14]);
  }
  puffs.push([W * 0.5, -1.25, D * 0.5, 1.6]);
  puffs.push([W * 0.85, -0.95, D * 0.85, 1.1]);
  for (const [x, y, z, r] of puffs) b.sphere(r, { x, y, z, sy: 0.62, color: '#f3e6ff', top: '#ffffff', finish: 'satin', seg: 14 });
  const g = b.build('clouds');
  g.traverse((o) => {
    o.castShadow = false;
    o.receiveShadow = false;
  });
  return g;
}

export function buildRoomScene(room: ResolvedRoom, art: PostCtx['art'], opts: { all?: boolean; batch?: boolean; /** walls, floor and clouds sleep in the dark until something wakes them (wake.ts) */ wake?: boolean } = {}): RoomScene {
  const scene = new THREE.Scene();
  useEnv(scene, 0.45);
  const shell = room.def.site ? buildSite(room) : buildShell(room);
  scene.add(shell.group);
  const clouds = room.def.site ? null : cloudBase(room);
  if (clouds) scene.add(clouds);
  if (opts.wake)
    for (const g of [shell.group, clouds])
      if (g)
        moveTo(g, 'wake').traverse((o) => {
          const m = (o as THREE.Mesh).material;
          if (m instanceof SoftMaterial) m.wake = true;
        });
  const items = new THREE.Group();
  items.name = 'items';
  scene.add(items);
  const objs = new Map<string, THREE.Group>();
  const ctx: PostCtx = { color: '#ffffff', art };
  const factory = new ItemFactory(ctx);
  // a live room draws all its furniture together; a single photo does not need that
  const batch = opts.batch ? new Batcher(room.fixed.length + room.slots.length + 8) : null;
  if (batch) scene.add(batch.group);

  // completion lights: a fixed pool so the shader never recompiles mid-game
  const pool: THREE.PointLight[] = [];
  for (let i = 0; i < 4; i++) {
    const l = new THREE.PointLight('#ffd39a', 0, 3.4, 1.6);
    l.position.set(-50, -50, -50);
    scene.add(l);
    pool.push(l);
  }

  const place = (slot: Slot) => {
    const obj = factory.make(slot.kind, slot.variant);
    applySlot(obj, slot);
    const def = itemDef(slot.kind);
    const mount = slot.mount;
    if (mount !== 'wall' && mount !== 'flat') {
      const sh = contactShadow(def.size[0] * 1.25, def.size[2] * 1.25, mount === 'surface' ? 0.55 : 0.75);
      sh.position.y = 0.006;
      obj.add(sh);
    }
    obj.userData.slot = slot.id;
    obj.userData.phase = Math.random() * Math.PI * 2;
    obj.userData.base = { y: obj.position.y };
    // spinning parts rotate around their own centre
    obj.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && (m.userData.tag === 'spin' || m.userData.tag === 'hand') && !m.userData.centered) {
        m.geometry = m.geometry.clone();
        m.geometry.computeBoundingBox();
        const c = new THREE.Vector3();
        m.geometry.boundingBox!.getCenter(c);
        if (m.userData.tag === 'spin') c.y = 0;
        else c.z = 0;
        m.geometry.translate(-c.x, -c.y, -c.z);
        m.position.add(c);
        m.userData.centered = true;
      }
    });
    if (!batch?.add(obj)) items.add(obj);
    objs.set(slot.id, obj);
    return obj;
  };

  for (const s of room.fixed) place(s);
  if (opts.all) for (const s of room.slots) place(s);

  const glowMats = () => {
    const out: { m: THREE.MeshLambertMaterial; o: THREE.Object3D; flicker: boolean }[] = [];
    for (const obj of objs.values()) {
      const def = itemDef(obj.userData.kind);
      obj.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh && m.userData.glow) out.push({ m: m.material as THREE.MeshLambertMaterial, o: obj, flicker: def.anim === 'flicker' });
      });
    }
    return out;
  };

  let glowCache: ReturnType<typeof glowMats> | null = null;
  let glowCount = -1;
  const rs: RoomScene = {
    scene,
    room,
    shell,
    items,
    objs,
    ctx,
    factory,
    place(slot) {
      glowCount = -1;
      return place(slot);
    },
    lit: 0,
    moved: 0,
    setLit(t) {
      rs.lit = t;
      const { hemi, key, fill } = shell.lights;
      const tone = shell.tone ?? { hemi: 1.25, key: 2.1, fill: 0.55, from: '#fff1e0', to: '#ffc9a8' };
      // out in the open it stays a little lighter than indoors
      const dim = room.def.site ? 0.55 : 1;
      hemi.intensity = tone.hemi - t * 0.42 * dim;
      key.intensity = tone.key - t * 0.75 * dim;
      key.color.set(tone.from).lerp(new THREE.Color(tone.to), t);
      fill.intensity = tone.fill + t * 0.25;
      for (const p of shell.panes) p.emissiveIntensity = 0.25 + t * 0.55;
      // light pool → the biggest lamps
      const lamps = [...objs.values()]
        .map((o) => ({ o, d: itemDef(o.userData.kind) }))
        .filter((x) => x.d.light)
        .sort((a, b) => b.d.size[1] - a.d.size[1])
        .slice(0, pool.length);
      pool.forEach((l, i) => {
        const lamp = lamps[i];
        if (!lamp) {
          l.intensity = 0;
          return;
        }
        lamp.o.updateMatrixWorld();
        l.position.set(0, lamp.d.size[1] * 0.8, 0.12).applyMatrix4(lamp.o.matrixWorld);
        l.color.set(lamp.d.light!);
        l.intensity = t * 2.6;
      });
    },
    update(dt, t) {
      if (glowCount !== objs.size) {
        glowCache = glowMats();
        glowCount = objs.size;
      }
      const lit = rs.lit;
      for (const g of glowCache!) {
        const target = 0.22 + Math.max(lit * 1.25, g.o.userData.on ? 0.85 : 0);
        const fl = g.flicker && (lit > 0 || g.o.userData.on) ? 0.85 + Math.sin(t * 13 + Math.sin(t * 7.3) * 2) * 0.08 + Math.sin(t * 23) * 0.05 : 1;
        g.m.emissiveIntensity = damp(g.m.emissiveIntensity, target * fl, 10, dt);
      }
      for (const obj of objs.values()) {
        if (obj.userData.busy) continue;
        const def = itemDef(obj.userData.kind);
        if (!def.anim) continue;
        const ph = obj.userData.phase as number;
        const amp = 0.45 + lit * 0.55;
        switch (def.anim) {
          case 'sway':
            obj.rotation.z = Math.sin(t * 1.2 + ph) * 0.025 * amp;
            obj.rotation.x = Math.sin(t * 0.9 + ph * 1.3) * 0.015 * amp;
            break;
          case 'bob':
            obj.position.y = obj.userData.base.y + (Math.sin(t * 1.6 + ph) * 0.5 + 0.5) * 0.05 * amp;
            break;
          case 'swing':
            obj.rotation.x = Math.sin(t * 1.1 + ph) * 0.06 * amp;
            break;
          case 'spin':
            obj.traverse((o) => {
              if (o.userData.tag === 'spin') o.rotation.y += dt * 0.9 * amp;
              else if (o.userData.tag === 'hand') o.rotation.z -= dt * 0.6;
            });
            break;
          default:
            break;
        }
      }
      rs.moved = batch?.update() ?? 0;
    },
    dispose() {
      shell.group.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.geometry.dispose();
          const mat = m.material as THREE.MeshLambertMaterial;
          if (isShared(mat)) return;
          if (mat.map && mat.map !== mat.emissiveMap) mat.map.dispose?.();
          mat.dispose();
        }
      });
      for (const obj of objs.values())
        obj.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.isMesh && (m.userData.tag || m.name === 'art' || m.name === 'contactShadow')) (m.material as THREE.Material).dispose();
          if (m.isMesh && m.userData.centered) m.geometry.dispose();
          if (m.isMesh && m.name === 'contactShadow') m.geometry.dispose();
        });
      batch?.dispose();
      factory.dispose();
      shell.lights.key.shadow.map?.dispose();
    },
  };
  return rs;
}

/* ------------------------------------------------------------------ */
/* Isometric orthographic camera that fits the room into a safe rect   */
/* ------------------------------------------------------------------ */

export interface Insets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export class IsoView {
  camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  base = { cx: 0, cy: 0, hw: 1, hh: 1 };
  zoom = 1;
  pan = new THREE.Vector2();
  minZoom = 1;
  maxZoom = 2.6;
  w = 1;
  h = 1;
  private target = new THREE.Vector3();
  /** the corners that have to be in the picture */
  readonly frame: THREE.Vector3[];

  constructor(room: ResolvedRoom) {
    const { W, D, H } = room;
    this.frame = room.def.site
      ? siteFrame(room)
      : [-0.15, W + 0.2].flatMap((x) => [-0.45, H + 0.08].flatMap((y) => [-0.15, D + 0.2].map((z) => new THREE.Vector3(x, y, z))));
    this.target.set(W / 2, H * 0.35, D / 2);
    this.camera.position.copy(this.target).addScaledVector(ISO_DIR, 30);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(this.target);
    this.camera.updateMatrixWorld();
  }

  fit(w: number, h: number, ins: Insets) {
    this.w = w;
    this.h = h;
    const inv = this.camera.matrixWorldInverse;
    const p = new THREE.Vector3();
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const q of this.frame) {
      p.copy(q).applyMatrix4(inv);
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    }
    const bw = maxX - minX;
    const bh = maxY - minY;
    const availW = Math.max(50, w - ins.left - ins.right);
    const availH = Math.max(50, h - ins.top - ins.bottom);
    const scale = Math.min(availW / bw, availH / bh);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    // the room centre must land in the middle of the safe rect
    const offX = (ins.left + availW / 2 - w / 2) / scale;
    const offY = (ins.top + availH / 2 - h / 2) / scale;
    const next = { cx: cx - offX, cy: cy + offY, hw: w / 2 / scale, hh: h / 2 / scale };
    const sizeChanged = Math.abs(next.hw / next.hh - this.base.hw / this.base.hh) > 0.01;
    if (!this.fitted || sizeChanged) {
      this.base = next;
      this.fitted = true;
    }
    this.baseTarget = next;
    this.apply();
  }

  private fitted = false;
  private baseTarget = { cx: 0, cy: 0, hw: 1, hh: 1 };

  /** glide toward a new safe area (e.g. when the results card appears) */
  step(dt: number) {
    const b = this.base;
    const t = this.baseTarget;
    if (this.jolt.lengthSq() > 1e-8) {
      this.jolt.multiplyScalar(Math.exp(-14 * dt) * -1);
      if (this.jolt.lengthSq() < 1e-7) this.jolt.set(0, 0);
      this.apply();
    }
    if (Math.abs(b.cx - t.cx) + Math.abs(b.cy - t.cy) + Math.abs(b.hh - t.hh) < 1e-4) return;
    const k = 1 - Math.exp(-5 * dt);
    b.cx += (t.cx - b.cx) * k;
    b.cy += (t.cy - b.cy) * k;
    b.hw += (t.hw - b.hw) * k;
    b.hh += (t.hh - b.hh) * k;
    this.apply();
  }

  /** pixels per world unit at the current zoom */
  get ppu() {
    return this.h / ((this.base.hh * 2) / this.zoom);
  }

  /** a tiny camera jolt (world units) for heavy landings; decays in step() */
  jolt = new THREE.Vector2();

  /**
   * Screen position of a world point in the resting framing (zoom 1, no pan),
   * i.e. where the room sits when the player is not zooming around.
   */
  restScreen(v: THREE.Vector3, out = new THREE.Vector2()) {
    const t = this.baseTarget;
    const p = v.clone().applyMatrix4(this.camera.matrixWorldInverse);
    return out.set(((p.x - t.cx) / t.hw + 1) * 0.5 * this.w, (1 - (p.y - t.cy) / t.hh) * 0.5 * this.h);
  }

  apply() {
    const hw = this.base.hw / this.zoom;
    const hh = this.base.hh / this.zoom;
    // keep the room in view: pan is limited by how much we zoomed in
    const limX = this.base.hw - hw + 0.4;
    const limY = this.base.hh - hh + 0.4;
    this.pan.x = Math.max(-limX, Math.min(limX, this.pan.x));
    this.pan.y = Math.max(-limY, Math.min(limY, this.pan.y));
    const cx = this.base.cx + this.pan.x + this.jolt.x;
    const cy = this.base.cy + this.pan.y + this.jolt.y;
    this.camera.left = cx - hw;
    this.camera.right = cx + hw;
    this.camera.top = cy + hh;
    this.camera.bottom = cy - hh;
    this.camera.updateProjectionMatrix();
  }

  /** zoom keeping the given screen point fixed */
  zoomAt(z: number, sx: number, sy: number) {
    const nz = Math.max(this.minZoom, Math.min(this.maxZoom, z));
    const nx = (sx / this.w) * 2 - 1;
    const ny = -(sy / this.h) * 2 + 1;
    const hw = this.base.hw / this.zoom;
    const hh = this.base.hh / this.zoom;
    const vx = this.base.cx + this.pan.x + nx * hw;
    const vy = this.base.cy + this.pan.y + ny * hh;
    this.zoom = nz;
    const hw2 = this.base.hw / nz;
    const hh2 = this.base.hh / nz;
    this.pan.set(vx - nx * hw2 - this.base.cx, vy - ny * hh2 - this.base.cy);
    this.apply();
  }

  panBy(dxPx: number, dyPx: number) {
    const u = 1 / this.ppu;
    this.pan.x -= dxPx * u;
    this.pan.y += dyPx * u;
    this.apply();
  }

  /** world → container pixels */
  toScreen(v: THREE.Vector3, out = new THREE.Vector2()) {
    const p = v.clone().project(this.camera);
    return out.set(((p.x + 1) / 2) * this.w, ((1 - p.y) / 2) * this.h);
  }

  ray(sx: number, sy: number, rc = new THREE.Raycaster()) {
    rc.setFromCamera(new THREE.Vector2((sx / this.w) * 2 - 1, -(sy / this.h) * 2 + 1), this.camera);
    return rc;
  }
}
