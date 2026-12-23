/**
 * The house: four rooms side by side, open at the front. Walls, floors and
 * windows are made here; the furniture comes from the Dream Rooms library, in
 * the sizes of a cat's world.
 */
import * as THREE from 'three';
import { ModelBuilder, contactShadow, isShared } from '../three/builder';
import { SoftMaterial } from '../three/softMaterial';
import { DECOR_MAP, ROOMS, SLOTS, roomOf, type Decor, type RoomId } from '../config/home';
import { ItemFactory, itemDef } from '../games/dreamrooms/items';
import { floorTexture, paintingTexture, wallTexture } from '../games/dreamrooms/textures';
import { tint } from '../games/dreamrooms/items/kit';
import { damp } from '../core/util';
import { makeBowls, makePendant, makeTub, makeWindow, skyNow } from './props';

export const ROOM_W = 6;
export const STEP = 6.36;
export const BACK = -2.6;
export const FRONT = 9.6;
export const HEIGHT = 6;

const LOOK: Record<RoomId, { trim: string; curtain: string; lamp: string; window: [x: number, y: number, w: number, h: number] }> = {
  kitchen: { trim: '#fffaf3', curtain: '#ffb9c9', lamp: '#8fdcc4', window: [-1.55, 2.42, 1.35, 1.45] },
  living: { trim: '#fffaf6', curtain: '#c5b0f7', lamp: '#ffb3cb', window: [-1.5, 2.5, 1.35, 1.6] },
  bath: { trim: '#ffffff', curtain: '#a9e6d6', lamp: '#ffd98a', window: [-1.35, 2.7, 1.2, 1.3] },
  bedroom: { trim: '#fbf7ff', curtain: '#8f9df0', lamp: '#b9a5f0', window: [-1.4, 2.35, 1.4, 1.65] },
};

const plane = (w: number, h: number, tex: THREE.Texture, rep: number, rough: number) => {
  const t = tex.clone();
  t.needsUpdate = true;
  t.repeat.set(w / rep, h / rep);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 14, 14), new SoftMaterial({ map: t, rough }));
  m.receiveShadow = true;
  return m;
};
const drop = (m: THREE.Mesh) => {
  m.removeFromParent();
  m.geometry.dispose();
  (m.material as SoftMaterial).map?.dispose();
  (m.material as THREE.Material).dispose();
};

interface Glow {
  mat: SoftMaterial;
  /** a lamp that may be switched off (the ceiling lamp), or one that stays on at night */
  night: boolean;
}

/** the thing itself, standing on (0, 0, 0) */
export function decorModel(factory: ItemFactory, d: Decor, onAnim?: (o: THREE.Object3D, anim: string) => void): THREE.Group {
  const g = new THREE.Group();
  if (d.bowls) {
    g.add(makeBowls(d.bowls));
    g.add(contactShadow(1.5, 0.95, 0.5));
    return g;
  }
  if (d.tub) {
    g.add(makeTub(...d.tub));
    g.add(contactShadow(3.1, 3.1, 0.6));
    return g;
  }
  for (const [kind, v, scale, shift, ry] of d.pieces ?? []) {
    const def = itemDef(kind);
    const o = factory.make(kind, v);
    o.scale.setScalar(scale);
    if (shift) o.position.set(...shift);
    if (ry) o.rotation.y = ry;
    // on a wall everything hangs by its middle
    if (def.mount === 'wall' && !shift) o.position.y = (-def.size[1] * scale) / 2;
    g.add(o);
    if (def.anim) onAnim?.(o, def.anim);
    if (def.mount !== 'wall' && def.mount !== 'flat' && (!shift || shift[1] === 0)) {
      const sh = contactShadow(def.size[0] * scale * 1.35, def.size[2] * scale * 1.4, 0.55);
      if (shift) sh.position.set(shift[0], 0.004, shift[2]);
      g.add(sh);
    }
  }
  return g;
}

export interface Room {
  id: RoomId;
  group: THREE.Group;
  /** what stands on each spot, by slot */
  slots: Record<string, THREE.Group>;
  bulb: THREE.Object3D;
}

export class Rooms {
  readonly group = new THREE.Group();
  readonly rooms: Room[] = [];
  readonly factory = new ItemFactory({ color: '#fff', art: (seed) => paintingTexture(seed + 1) });
  /** 0: ceiling lamps on · 1: everything out except the night light */
  dark = 0;

  private placed: Record<string, string> = {};
  private glows = new Map<string, Glow[]>();
  private windows: ReturnType<typeof makeWindow>[] = [];
  private pops: { o: THREE.Object3D; t: number; soft?: boolean }[] = [];
  private drapes = ROOMS.map(() => ({ now: 0, aim: 0 }));
  private sway: { o: THREE.Object3D; anim: string; ph: number }[] = [];

  /** rooms you have not been in yet are built in small steps, a little every frame */
  private todo: { room: number; run: () => void }[] = [];

  constructor(
    private want: Record<string, string>,
    first: number,
  ) {
    ROOMS.forEach((r, i) => {
      this.todo.push({
        room: i,
        run: () => {
          const room = this.shell(r.id, i);
          room.group.position.x = i * STEP;
          room.group.visible = i === first;
          this.group.add(room.group);
          this.rooms[i] = room;
        },
      });
      for (const s of SLOTS) if (s.room === r.id) this.todo.push({ room: i, run: () => this.put(s.id, want[s.id]) });
    });
    this.finish(first);
  }

  /** everything this room still needs, now */
  private finish(i: number) {
    if (!this.todo.length) return;
    const now = this.todo.filter((s) => s.room === i);
    this.todo = this.todo.filter((s) => s.room !== i);
    for (const s of now) s.run();
  }
  /** one small step; false when the whole house stands */
  work(): boolean {
    this.todo.shift()?.run();
    return this.todo.length > 0;
  }

  /** the windows follow the player's own clock */
  setSky() {
    const k = skyNow();
    this.windows.forEach((w) => w.setSky(k));
  }

  private shell(id: RoomId, index: number): Room {
    const group = new THREE.Group();
    const look = LOOK[id];
    const { trim } = look;
    const b = new ModelBuilder();
    const D = 2.9;
    // the ends of the walls between the rooms: Duddley walks around them
    const T = STEP - ROOM_W;
    for (const s of [-1, 1]) {
      b.box(T / 2, HEIGHT, D, { x: s * (ROOM_W / 2 + T / 4), y: HEIGHT / 2, z: BACK + D / 2, color: tint(trim, -0.05), r: 0.02 });
      b.box(T / 2 + 0.04, HEIGHT, 0.1, { x: s * (ROOM_W / 2 + T / 4), y: HEIGHT / 2, z: BACK + D, color: trim, r: 0.03, finish: 'satin' });
      b.box(0.06, 0.24, D, { x: s * (ROOM_W / 2 - 0.03), y: 0.12, z: BACK + D / 2, color: trim, r: 0.02, finish: 'satin' });
    }
    // skirting board and a moulding along the ceiling
    b.box(ROOM_W, 0.26, 0.07, { y: 0.13, z: BACK + 0.035, color: trim, r: 0.02, finish: 'satin' });
    b.box(ROOM_W, 0.05, 0.1, { y: 0.27, z: BACK + 0.05, color: tint(trim, -0.02), r: 0.02, finish: 'satin' });
    b.box(ROOM_W + T, 0.2, 0.2, { y: HEIGHT - 0.1, z: BACK + 0.1, color: trim, r: 0.05, finish: 'satin' });
    b.box(ROOM_W + T, 0.1, 0.1, { y: HEIGHT - 0.25, z: BACK + 0.05, color: tint(trim, -0.03), r: 0.03, finish: 'satin' });
    const parts = b.build('shell');
    parts.traverse((o) => {
      (o as THREE.Mesh).castShadow = false;
    });
    group.add(parts);
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(STEP, 6, 8, 8), new SoftMaterial({ color: tint(trim, -0.02), rough: 0.95 }));
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, HEIGHT, BACK + 3);
    group.add(ceiling);
    const [wx, wy, ww, wh] = look.window;
    const win = makeWindow(ww, wh, trim, look.curtain);
    win.group.position.set(wx, wy, BACK);
    group.add(win.group);
    win.setSky(skyNow());
    this.windows[index] = win;
    const lamp = makePendant(look.lamp);
    lamp.position.set(0.1, HEIGHT - 1.6, -0.4);
    lamp.scale.setScalar(1.05);
    group.add(lamp);
    const bulb = lamp.getObjectByName('bulb') as THREE.Mesh;
    this.glows.set(`${id}-ceiling`, [{ mat: bulb.material as SoftMaterial, night: false }]);
    this.sway.push({ o: lamp, anim: 'lamp', ph: group.children.length });
    return { id, group, slots: {}, bulb };
  }

  room(id: RoomId): Room {
    return this.rooms[ROOMS.findIndex((r) => r.id === id)];
  }

  placedIn(slot: string): string {
    return this.placed[slot] ?? this.want[slot];
  }

  /** Puts something on its spot (also for trying it out); `pop` makes an entrance of it. */
  place(slot: string, id: string, pop = false) {
    this.finish(roomOf(SLOTS.find((x) => x.id === slot)!.room));
    this.put(slot, id, pop);
  }

  private put(slot: string, id: string, pop = false) {
    if (this.placed[slot] === id) return;
    const s = SLOTS.find((x) => x.id === slot)!;
    const d = DECOR_MAP[id];
    if (!d) return;
    const room = this.room(s.room);
    this.clear(room, slot);
    this.placed[slot] = id;
    const g = new THREE.Group();
    g.name = slot;
    room.slots[slot] = g;
    room.group.add(g);
    if (d.wall) {
      const m = plane(ROOM_W, HEIGHT, wallTexture(...d.wall), 1.7, 0.9);
      m.position.set(0, HEIGHT / 2, BACK);
      g.add(m);
      for (const side of [-1, 1]) {
        const w = plane(2.9, HEIGHT, wallTexture(...d.wall), 1.7, 0.9);
        w.rotation.y = -side * (Math.PI / 2);
        w.position.set(side * (ROOM_W / 2 - 0.001), HEIGHT / 2, BACK + 1.45);
        g.add(w);
      }
      return;
    }
    if (d.floor) {
      const shiny = d.floor[0] === 'marble' || d.floor[0] === 'tile' || d.floor[0] === 'checker';
      const m = plane(STEP, FRONT - BACK, floorTexture(...d.floor), 1.9, shiny ? 0.42 : 0.85);
      m.rotation.x = -Math.PI / 2;
      m.position.set(0, 0, (FRONT + BACK) / 2);
      g.add(m);
      return;
    }
    g.position.set(...s.at);
    g.rotation.y = s.ry ?? 0;
    g.add(decorModel(this.factory, d, (o, anim) => this.sway.push({ o, anim, ph: this.sway.length * 1.7 })));
    this.glows.set(slot, this.lampsIn(g));
    if (pop) this.pops.push({ o: g, t: 0 });
  }



  private lampsIn(g: THREE.Object3D): Glow[] {
    const out: Glow[] = [];
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.userData.glow) out.push({ mat: m.material as SoftMaterial, night: true });
    });
    return out;
  }

  private clear(room: Room, slot: string) {
    const g = room.slots[slot];
    if (!g) return;
    this.glows.delete(slot);
    this.pops = this.pops.filter((p) => p.o !== g);
    this.sway = this.sway.filter((s) => {
      let o: THREE.Object3D | null = s.o;
      while (o && o !== g) o = o.parent;
      return o !== g;
    });
    const was = DECOR_MAP[this.placed[slot]];
    const tub = was?.tub ?? was?.bowls;
    g.removeFromParent();
    // first a list of everything, then tidy up: a wallpaper is three walls, and
    // taking one out while walking through them loses the way
    const all: THREE.Object3D[] = [];
    g.traverse((o) => all.push(o));
    all.forEach((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      if ((m.material as SoftMaterial).map && m.geometry.type === 'PlaneGeometry' && m.name !== 'contactShadow' && m.name !== 'art') drop(m);
      else if (tub || m.name === 'contactShadow') m.geometry.dispose();
      if (m.name === 'contactShadow') (m.material as THREE.Material).dispose();
    });
  }

  /** what is under the finger: a thing on one of the spots, or the window */
  pick(ray: THREE.Raycaster, i: number): { slot: string; kind: string; at: THREE.Vector3 } | null {
    let best: { slot: string; kind: string; at: THREE.Vector3; d: number } | null = null;
    const look = (o: THREE.Object3D, slot: string, kind: string) => {
      const hit = ray.intersectObject(o, true)[0];
      if (hit && (!best || hit.distance < best.d)) best = { slot, kind, at: hit.point.clone(), d: hit.distance };
    };
    for (const [slot, g] of Object.entries(this.rooms[i].slots)) {
      const d = DECOR_MAP[this.placed[slot]];
      if (!d || d.wall || d.floor || /Rug|Mat$/.test(slot)) continue;
      look(g, slot, d.tub ? 'tub' : d.bowls ? 'catBowls' : (d.pieces?.at(-1)?.[0] ?? ''));
    }
    look(this.windows[i].group, 'window', 'window');
    // small things on the floor: a finger does not have to be exact
    const bowls = this.rooms[i].slots.kBowl;
    if (bowls) {
      const at = ray.ray.intersectBox(new THREE.Box3().setFromObject(bowls).expandByScalar(0.16), new THREE.Vector3());
      if (at) return { slot: 'kBowl', kind: 'catBowls', at };
    }
    return best;
  }

  /** a tap: it wobbles, a lamp lights up, curtains open or close */
  poke(slot: string, i: number) {
    if (slot === 'window') {
      this.drapes[i].aim = this.drapes[i].aim > 0.5 ? 0 : 1;
      return;
    }
    const g = this.rooms[i].slots[slot];
    if (!g) return;
    this.pops = this.pops.filter((p) => p.o !== g);
    this.pops.push({ o: g, t: 0, soft: true });
    for (const l of this.glows.get(slot) ?? []) l.mat.emissiveIntensity = 2.4;
  }

  /** only the rooms the camera can see are drawn */
  show(from: number, to: number) {
    ROOMS.forEach((_, i) => {
      const on = i * STEP + STEP / 2 > from && i * STEP - STEP / 2 < to;
      if (on) this.finish(i);
      if (this.rooms[i]) this.rooms[i].group.visible = on;
    });
  }

  update(dt: number, t: number) {
    this.work();
    // he likes to sleep with the curtains closed; the others are yours to play with
    this.drapes.forEach((d, i) => {
      const aim = i === 3 ? Math.max(this.dark, d.aim) : d.aim;
      if (Math.abs(d.now - aim) < 0.002 || !this.windows[i]) return;
      d.now = damp(d.now, aim, 3.6, dt);
      this.windows[i].close(d.now);
    });
    for (const [slot, list] of this.glows)
      for (const g of list) {
        const aim = g.night ? 0.35 + this.dark * 1.3 : 1.15 * (1 - this.dark);
        g.mat.emissiveIntensity = damp(g.mat.emissiveIntensity, aim, slot.endsWith('ceiling') ? 9 : 4, dt);
      }
    for (const p of this.pops) {
      p.t += dt;
      const u = Math.min(1, p.t / 0.55);
      if (p.soft) {
        const k = u >= 1 ? 0 : Math.exp(-4 * u) * Math.sin(u * 17) * 0.13;
        p.o.scale.set(1 + k, 1 - k, 1 + k);
        continue;
      }
      const e = 1 + Math.exp(-6 * u) * Math.sin(u * 15 - 1.57) * 1;
      p.o.scale.setScalar(Math.max(0.02, u >= 1 ? 1 : e));
    }
    this.pops = this.pops.filter((p) => p.t < 0.55);
    for (const s of this.sway) {
      if (s.anim === 'lamp') s.o.rotation.z = Math.sin(t * 0.9 + s.ph) * 0.012;
      else if (s.anim === 'sway') s.o.rotation.z = Math.sin(t * 1.2 + s.ph) * 0.018;
      else if (s.anim === 'swing') s.o.rotation.x = Math.sin(t * 1.1 + s.ph) * 0.04;
      else if (s.anim === 'spin')
        s.o.traverse((o) => {
          if (o.userData.tag === 'spin') o.rotation.y += dt * 0.7;
          else if (o.userData.tag === 'hand') o.rotation.z -= dt * 0.6;
        });
    }
  }

  dispose() {
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      const mat = m.material as SoftMaterial;
      if (!isShared(mat)) {
        if (mat.map && mat.map !== mat.emissiveMap && m.name !== 'art' && m.name !== 'contactShadow') mat.map.dispose();
        mat.dispose();
      }
    });
    this.factory.dispose();
  }
}
