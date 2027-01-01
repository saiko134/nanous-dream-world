/**
 * The house: six places side by side, open at the front. Walls, floors and
 * the garden are made here; everything that stands in it is a thing of its
 * own that can be moved, turned, painted and put away. All of it together is
 * drawn in a handful of draw calls (three/batch.ts).
 */
import * as THREE from 'three';
import { splitKind } from '../games/dreamrooms/items/editions';
import { Batcher } from '../three/batch';
import { ModelBuilder, contactShadow, isShared } from '../three/builder';
import { SoftMaterial } from '../three/softMaterial';
import { ROOMS, roomOf, type Decor, type RoomId } from '../config/home';
import { FURN_MAP, HOUSE_MAP } from '../config/furniture';
import { PAPER_SLOTS, type Thing } from '../core/layout';
import { ItemFactory, itemDef } from '../games/dreamrooms/items';
import { floorTexture, paintingTexture, wallTexture } from '../games/dreamrooms/textures';
import { tint } from '../games/dreamrooms/items/kit';
import { clamp, damp } from '../core/util';
import { BACK, CURTAINS, FRONT, HEIGHT, ROOM_W, STEP, bodyOf, growth, riders, usualScale } from './body';
import { gardenView, makeFence, makeLawn, makeTreeFrame } from './outside';
import { newYear } from '../config/newyear';
import { Party } from './party';
import { makeBowls, makePendant, makeTub, makeWindow, skyNow } from './props';
import { nextChannel, tellyTick } from './telly';

export { BACK, FRONT, HEIGHT, ROOM_W, STEP } from './body';

const LOOK: Record<RoomId, { trim: string; lamp: string }> = {
  kitchen: { trim: '#fffaf3', lamp: '#8fdcc4' },
  living: { trim: '#fffaf6', lamp: '#ffb3cb' },
  bath: { trim: '#ffffff', lamp: '#ffd98a' },
  bedroom: { trim: '#fbf7ff', lamp: '#b9a5f0' },
  garden: { trim: '#fff3e6', lamp: '#ffd98a' },
  tree: { trim: '#c98f5c', lamp: '#ffc27a' },
};

const plane = (w: number, h: number, tex: THREE.Texture, rep: number, rough: number) => {
  const t = tex.clone();
  t.needsUpdate = true;
  t.repeat.set(w / rep, h / rep);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 14, 14), new SoftMaterial({ map: t, rough }));
  m.receiveShadow = true;
  return m;
};

interface Glow {
  mat: SoftMaterial;
  /** a lamp that may be switched off (the ceiling lamp), or one that stays on at night */
  night: boolean;
}
type Win = ReturnType<typeof makeWindow>;

/** the thing itself, standing on (0, 0, 0); on a wall it hangs by its middle */
export function decorModel(factory: ItemFactory, d: Decor, v?: number, onAnim?: (o: THREE.Object3D, anim: string) => void): THREE.Group {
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
  if (d.fence) {
    g.add(makeFence(...d.fence, 2.6));
    return g;
  }
  if (d.view) {
    const w = windowOf(d, v);
    w.group.position.y = -W_SIZE[1] / 2;
    w.setSky('day', false);
    g.add(w.group);
    return g;
  }
  const single = d.pieces?.length === 1;
  for (const [kind, usual, size, shift, ry] of d.pieces ?? []) {
    const def = itemDef(kind);
    const scale = size || usualScale(kind);
    const o = factory.make(kind, single && v !== undefined ? v : usual);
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
const W_SIZE = [1.35, 1.5] as const;
const windowOf = (d: Decor, v = 0) => makeWindow(...W_SIZE, d.view === 'round' ? '#d9a273' : '#fffaf6', CURTAINS[v] ?? CURTAINS[0], d.view === 'round');

export interface Room {
  id: RoomId;
  group: THREE.Group;
  /** walls and floor, by slot */
  papers: Record<string, THREE.Group>;
}

/** one thing in the 3D house */
export interface Item {
  t: Thing;
  group: THREE.Group;
  /** how far it is lifted off the ground (while you move it) */
  lift: number;
  glows: Glow[];
  anims: { o: THREE.Object3D; anim: string; ph: number; /** tapped: −1 a moment ago, otherwise when */ rung?: number }[];
  screens: SoftMaterial[];
  win: Win | null;
  /** a wheel that is still turning */
  spin: number;
  /** stepped aside for a game: 0 it stands there · 1 out of sight */
  away: number;
  gone: boolean;
}

export class Rooms {
  readonly group = new THREE.Group();
  readonly rooms: Room[] = [];
  readonly items = new Map<number, Item>();
  readonly factory = new ItemFactory({ color: '#fff', art: (seed) => paintingTexture(seed + 1) });
  /** 0: ceiling lamps on · 1: everything out except the night light */
  dark = 0;
  /** the holidays: snow outside, and a party inside */
  private season = newYear();
  private party: Party | null = null;
  private get snow() {
    return this.season.snow;
  }
  /** fireworks in the distance, once it is dark */
  private get bangs() {
    return this.season.eve && skyNow() === 'night';
  }

  private batch = new Batcher(320);
  private papers: Record<string, string> = {};
  private ceilings: Glow[] = [];
  private lamps: { o: THREE.Object3D; ph: number }[] = [];
  private sky: { mat: SoftMaterial }[] = [];
  private pops: { o: THREE.Object3D; t: number; size: number; soft?: boolean }[] = [];
  private drapes = ROOMS.map(() => ({ now: 0, aim: 0 }));
  /** rooms you have not been in yet are built in small steps, a little every frame */
  private todo: { room: number; run: () => void }[] = [];
  private seen = ROOMS.map(() => false);

  constructor(
    private want: { stuff: Thing[]; placed: Record<string, string> },
    first: number,
    /** rooms that are not open yet are not built */
    private open: (room: number) => boolean = () => true,
  ) {
    this.group.add(this.batch.group);
    this.celebrate();
    ROOMS.forEach((r, i) => {
      this.todo.push({
        room: i,
        run: () => {
          const room = this.shell(r.id, i);
          room.group.position.x = i * STEP;
          room.group.visible = this.seen[i] = i === first;
          this.group.add(room.group);
          room.group.updateMatrixWorld(true);
          this.rooms[i] = room;
        },
      });
      if (this.season.snow || this.season.party) this.todo.push({ room: i, run: () => this.party?.dress(i, this.rooms[i].group) });
      for (const s of PAPER_SLOTS) if (s.room === r.id) this.todo.push({ room: i, run: () => this.putPaper(s.id, this.want.placed[s.id]) });
      for (const t of this.want.stuff) if (t.r === i) this.todo.push({ room: i, run: () => this.put(this.want.stuff.find((o) => o.n === t.n)) });
    });
    this.finish(first);
  }

  /** everything this room still needs, now */
  private finish(i: number) {
    if (!this.todo.length) return;
    const now = this.todo.filter((s) => s.room === i);
    if (!now.length) return;
    this.todo = this.todo.filter((s) => s.room !== i);
    for (const s of now) s.run();
  }
  /** one small step; false when the whole house stands */
  work(): boolean {
    // what is behind a closed door can wait until it opens
    const next = this.todo.findIndex((s) => this.open(s.room));
    if (next < 0) return false;
    this.todo.splice(next, 1)[0].run();
    return this.todo.some((s) => this.open(s.room));
  }

  /** hangs up the decorations, or takes them down */
  private celebrate() {
    const { snow, party, year } = this.season;
    const eve = this.bangs;
    const now = this.party?.mode;
    if (now ? now.snow === snow && now.party === party && now.eve === eve : !snow && !party) return;
    this.party?.dispose();
    this.party = snow || party ? new Party({ snow, party, eve, year }) : null;
    this.rooms.forEach((r, i) => this.party?.dress(i, r.group));
  }

  /** the windows follow the player's own clock */
  setSky() {
    this.season = newYear();
    this.celebrate();
    const { snow } = this;
    const k = skyNow();
    for (const it of this.items.values()) it.win?.setSky(k, snow, this.bangs);
    for (const s of this.sky) {
      s.mat.map = s.mat.emissiveMap = gardenView(k, snow);
      s.mat.needsUpdate = true;
    }
  }

  private shell(id: RoomId, index: number): Room {
    const group = new THREE.Group();
    const { trim, lamp: shade } = LOOK[id];
    const outside = id === 'garden';
    const b = new ModelBuilder();
    const D = 2.9;
    // the ends of the walls between the rooms: Dudley walks around them
    const T = STEP - ROOM_W;
    for (const s of [-1, 1]) {
      b.box(T / 2, HEIGHT, D, { x: s * (ROOM_W / 2 + T / 4), y: HEIGHT / 2, z: BACK + D / 2, color: tint(trim, -0.05), r: 0.02 });
      b.box(T / 2 + 0.04, HEIGHT, 0.1, { x: s * (ROOM_W / 2 + T / 4), y: HEIGHT / 2, z: BACK + D, color: trim, r: 0.03, finish: 'satin' });
      if (!outside) b.box(0.06, 0.24, D, { x: s * (ROOM_W / 2 - 0.03), y: 0.12, z: BACK + D / 2, color: trim, r: 0.02, finish: 'satin' });
    }
    if (outside) {
      // the outside of the house on one side, the planks of the tree house on the other
      for (const s of [-1, 1])
        for (let i = 0; i < 14; i++)
          b.box(0.05, 0.4, D, {
            x: s * (ROOM_W / 2 - 0.02),
            y: 0.22 + i * 0.43,
            z: BACK + D / 2,
            rz: s * 0.05,
            color: s < 0 ? (i % 2 ? '#ffe9dc' : '#fff1e6') : i % 2 ? '#c98f5c' : '#d39c69',
            r: 0.015,
            finish: 'satin',
          });
      // a round lamp by the back door
      b.box(0.1, 0.5, 0.3, { x: -2.9, y: 3.1, z: -0.9, color: '#e8b04e', r: 0.03, finish: 'metal' });
    } else {
      // skirting board and a moulding along the ceiling
      b.box(ROOM_W, 0.26, 0.07, { y: 0.13, z: BACK + 0.035, color: trim, r: 0.02, finish: 'satin' });
      b.box(ROOM_W, 0.05, 0.1, { y: 0.27, z: BACK + 0.05, color: tint(trim, -0.02), r: 0.02, finish: 'satin' });
      b.box(ROOM_W + T, 0.2, 0.2, { y: HEIGHT - 0.1, z: BACK + 0.1, color: trim, r: 0.05, finish: 'satin' });
      b.box(ROOM_W + T, 0.1, 0.1, { y: HEIGHT - 0.25, z: BACK + 0.05, color: tint(trim, -0.03), r: 0.03, finish: 'satin' });
    }
    const parts = b.build('shell');
    parts.traverse((o) => ((o as THREE.Mesh).castShadow = false));
    group.add(parts);
    if (outside) {
      const mat = new SoftMaterial({
        map: gardenView(skyNow(), this.snow),
        emissive: new THREE.Color('#ffffff'),
        emissiveMap: gardenView(skyNow(), this.snow),
        emissiveIntensity: 0.72,
        color: '#6f6a80',
        rough: 1,
        rim: 0,
      });
      const view = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 12), mat);
      view.position.set(0, 3.2, BACK - 1.6);
      group.add(view);
      this.sky.push({ mat });
      group.add(makeLawn(7, this.snow));
    } else {
      const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(STEP, 6, 8, 8), new SoftMaterial({ color: tint(trim, id === 'tree' ? -0.08 : -0.02), rough: 0.95 }));
      ceiling.rotation.x = Math.PI / 2;
      ceiling.position.set(0, HEIGHT, BACK + 3);
      group.add(ceiling);
      if (id === 'tree') group.add(makeTreeFrame());
      const lamp = makePendant(shade);
      lamp.position.set(0.1, HEIGHT - 1.6, -0.4);
      lamp.scale.setScalar(1.05);
      group.add(lamp);
      const bulb = lamp.getObjectByName('bulb') as THREE.Mesh;
      this.ceilings.push({ mat: bulb.material as SoftMaterial, night: false });
      this.lamps.push({ o: lamp, ph: index * 1.3 });
    }
    return { id, group, papers: {} };
  }

  /* ---------------- walls and floors ---------------- */

  paperIn(slot: string): string {
    return this.papers[slot] ?? this.want.placed[slot];
  }
  /** Another wallpaper or floor (also for trying it out). */
  paper(slot: string, id: string) {
    this.finish(roomOf(PAPER_SLOTS.find((x) => x.id === slot)!.room));
    this.putPaper(slot, id);
  }

  private putPaper(slot: string, id: string) {
    if (this.papers[slot] === id) return;
    const d = HOUSE_MAP[id];
    if (!d) return;
    const room = this.rooms[roomOf(PAPER_SLOTS.find((x) => x.id === slot)!.room)];
    const was = room.papers[slot];
    if (was) {
      was.removeFromParent();
      // first a list of everything, then tidy up: a wallpaper is three walls, and
      // taking one out while walking through them loses the way
      const all: THREE.Mesh[] = [];
      was.traverse((o) => (o as THREE.Mesh).isMesh && all.push(o as THREE.Mesh));
      for (const m of all) {
        m.geometry.dispose();
        const mat = m.material as SoftMaterial;
        if (isShared(mat)) continue;
        mat.map?.dispose();
        mat.dispose();
      }
    }
    this.papers[slot] = id;
    const g = new THREE.Group();
    g.name = slot;
    room.papers[slot] = g;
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
    } else if (d.floor) {
      const shiny = d.floor[0] === 'marble' || d.floor[0] === 'tile' || d.floor[0] === 'checker';
      const far = room.id === 'garden' ? 1.7 : 0;
      const m = plane(STEP, FRONT - BACK + far, floorTexture(...d.floor), 1.9, shiny ? 0.42 : 0.85);
      m.rotation.x = -Math.PI / 2;
      m.position.set(0, 0, (FRONT + BACK - far) / 2);
      g.add(m);
    } else if (d.fence) {
      const back = makeFence(...d.fence, ROOM_W - 0.1);
      back.position.z = BACK + 0.02;
      g.add(back);
      for (const side of [-1, 1]) {
        const w = makeFence(...d.fence, 2.5, 3 + side);
        w.rotation.y = -side * (Math.PI / 2);
        w.position.set(side * (ROOM_W / 2 - 0.14), 0, BACK + 1.42);
        g.add(w);
      }
    }
  }

  /* ---------------- things ---------------- */

  /** Makes the house look like this list: new things pop up, others move to their place. */
  sync(stuff: Thing[], pop = false) {
    this.want = { ...this.want, stuff };
    const keep = new Set(stuff.map((t) => t.n));
    for (const n of [...this.items.keys()]) if (!keep.has(n)) this.remove(n);
    for (const t of stuff) {
      if (!this.rooms[t.r]) continue;
      if (this.items.has(t.n) || !this.todo.some((s) => s.room === t.r)) this.put(t, pop);
    }
  }

  /** Puts a thing in its place. `pop` makes an entrance of it. */
  put(t: Thing | undefined, pop = false): Item | null {
    if (!t) return null;
    if (!this.rooms[t.r]) this.finish(t.r);
    let it = this.items.get(t.n);
    if (it && (it.t.id !== t.id || it.t.v !== t.v)) {
      this.remove(t.n);
      it = undefined;
      pop = true;
    }
    if (!it) {
      const f = FURN_MAP[t.id];
      const group = new THREE.Group();
      const made: Item = { t, group, lift: 0, glows: [], anims: [], screens: [], win: null, spin: 0, away: 0, gone: false };
      it = made;
      if (f.view) {
        const w = windowOf(f, t.v);
        w.group.position.y = -W_SIZE[1] / 2;
        w.setSky(skyNow(), this.snow, this.bangs);
        group.add(w.group);
        made.win = w;
      } else {
        const model = decorModel(this.factory, f, t.v, (o, anim) => made.anims.push({ o, anim, ph: t.n * 1.7 }));
        while (model.children.length) group.add(model.children[0]);
      }
      group.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        if (m.userData.glow) made.glows.push({ mat: m.material as SoftMaterial, night: true });
        if (m.userData.tag === 'screen') made.screens.push(m.material as SoftMaterial);
      });
      this.rooms[t.r].group.add(group);
      this.items.set(t.n, made);
      this.pose(made, t);
      // (the parts of a model may move on their own: each has its own place in the batch)
      // (curtains open and close: a window draws itself)
      if (!made.win) for (const o of [...group.children]) this.batch.add(o, [group, o], () => this.seen[made.t.r] && made.away < 0.97);
      if (pop) this.pops.push({ o: group, t: 0, size: growth(t.s) });
      this.light(made, true);
      return made;
    }
    const s = it.t.s;
    const off = it.t.off;
    this.pose(it, t);
    if (off !== t.off) this.light(it);
    if (s !== t.s || pop) this.pops.push({ o: it.group, t: 0, size: growth(t.s), soft: !pop });
    return it;
  }

  /** where it stands and how it is turned */
  pose(it: Item, t: Thing, lift = it.lift) {
    if (it.t.r !== t.r) this.rooms[t.r].group.add(it.group);
    it.t = t;
    it.lift = lift;
    const wall = bodyOf(t.id).mount === 'wall';
    const flat = bodyOf(t.id).mount === 'flat';
    // rugs lie on top of each other in the order they came in
    it.group.position.set(t.x, (wall ? t.y : t.y + (flat ? 0.008 + (t.n % 9) * 0.0022 : 0)) + lift, wall ? BACK + 0.03 + lift : t.z);
    it.group.rotation.y = (t.t * Math.PI) / 12;
    if (!this.pops.some((p) => p.o === it.group)) it.group.scale.setScalar(growth(t.s));
    // what you hold up leaves its shadow on the ground
    for (const o of it.group.children) if (o.name === 'contactShadow') o.position.y = 0.004 - lift / growth(t.s);
  }

  remove(n: number) {
    const it = this.items.get(n);
    if (!it) return;
    this.items.delete(n);
    this.pops = this.pops.filter((p) => p.o !== it.group);
    for (const o of it.group.children) this.batch.remove(o);
    it.group.removeFromParent();
    const f = FURN_MAP[it.t.id];
    const own = !!(f.tub ?? f.bowls ?? f.view);
    const all: THREE.Mesh[] = [];
    it.group.traverse((o) => (o as THREE.Mesh).isMesh && all.push(o as THREE.Mesh));
    for (const m of all) {
      // models of the library share their shape; their glowing parts have a skin of their own
      if (own || m.name === 'contactShadow') m.geometry.dispose();
      if (!isShared(m.material as THREE.Material)) (m.material as THREE.Material).dispose();
    }
  }

  /** a lamp or a television, on or off */
  private light(it: Item, now = false) {
    const on = !it.t.off;
    for (const s of it.screens) {
      s.emissiveIntensity = on ? 0.85 : 0;
      s.color.set(on ? '#8f8aa8' : '#1d1830');
    }
    if (now) for (const g of it.glows) g.mat.emissiveIntensity = on ? 0.5 : 0;
  }
  get watching() {
    for (const it of this.items.values()) if (it.screens.length && !it.t.off && this.seen[it.t.r]) return true;
    return false;
  }
  nextChannel = nextChannel;

  /** the first thing in a room that is good for something */
  find(r: number, test: (t: Thing) => boolean): Item | undefined {
    let found: Item | undefined;
    // the newest one counts: whoever buys a new bed wants to see him in it
    for (const it of this.items.values()) if (it.t.r === r && test(it.t) && (!found || it.t.n > found.t.n)) found = it;
    return found;
  }
  stuffIn(r: number): Thing[] {
    return [...this.items.values()].filter((it) => it.t.r === r).map((it) => it.t);
  }
  get all(): Thing[] {
    return [...this.items.values()].map((it) => it.t);
  }

  /** things in rooms that are not built yet: they are part of the house as well */
  get pending(): Thing[] {
    return this.want.stuff.filter((t) => !this.items.has(t.n) && this.todo.some((s) => s.room === t.r));
  }
  /** everything that has not stepped aside: what he has to walk around */
  get standing(): Thing[] {
    return [...this.items.values()].filter((it) => !it.gone).map((it) => it.t);
  }
  /** Room to play! What this says yes to steps aside, together with what stands on it. Null: back in place. */
  aside(test: ((t: Thing) => boolean) | null) {
    const all = this.all;
    const go = new Set<number>();
    if (test)
      for (const t of all)
        if (test(t)) {
          go.add(t.n);
          for (const o of riders(t, all)) go.add(o.n);
        }
    for (const it of this.items.values()) it.gone = go.has(it.t.n);
  }

  /** what is under the finger; `loose`: rugs count as well */
  pick(ray: THREE.Raycaster, i: number, loose = false): { it: Item; kind: string; at: THREE.Vector3 } | null {
    let best: { it: Item; kind: string; at: THREE.Vector3; d: number } | null = null;
    const box = new THREE.Box3();
    const p = new THREE.Vector3();
    for (const it of this.items.values()) {
      if (it.t.r !== i || it.gone) continue;
      const f = FURN_MAP[it.t.id];
      const { mount, h } = bodyOf(it.t.id);
      if (mount === 'flat' && !loose) continue;
      const small = f.bowls || mount === 'surface' || h < 0.5;
      // small things: a finger does not have to be exact
      if (!ray.ray.intersectBox(box.setFromObject(it.group).expandByScalar(small ? 0.13 : 0.02), p)) continue;
      const kind = f.tub ? 'tub' : f.view ? 'window' : f.bowls ? 'catBowls' : splitKind(f.pieces!.at(-1)?.[0] ?? '')[0];
      const hit = ray.intersectObject(it.group, true)[0];
      const d = hit ? hit.distance : small ? p.distanceTo(ray.ray.origin) + 0.12 : Infinity;
      // what lies flat gives way to what stands on it
      const far = mount === 'flat' ? d + 40 : d;
      if (Number.isFinite(d) && (!best || far < (best as { d: number }).d)) best = { it, kind, at: hit ? hit.point.clone() : p.clone(), d: far };
    }
    return best;
  }

  /** a balloon under the finger goes bang: where, and which colour */
  popBalloon(ray: THREE.Raycaster, i: number): { at: THREE.Vector3; color: string } | null {
    const b = this.party?.pick(ray, i);
    if (!b) return null;
    const at = b.group.getWorldPosition(new THREE.Vector3());
    this.party!.pop(b);
    return { at, color: b.color };
  }

  /** a tap: it wobbles */
  poke(it: Item) {
    if (it.win) this.drapes[it.t.r].aim = this.drapes[it.t.r].aim > 0.5 ? 0 : 1;
    this.pops = this.pops.filter((p) => p.o !== it.group);
    this.pops.push({ o: it.group, t: 0, size: growth(it.t.s), soft: true });
    if (!it.t.off) for (const l of it.glows) l.mat.emissiveIntensity = 2.4;
    for (const a of it.anims) a.rung = -1;
  }

  /** only the rooms the camera can see are drawn */
  show(from: number, to: number) {
    ROOMS.forEach((_, i) => {
      const on = i * STEP + STEP / 2 > from && i * STEP - STEP / 2 < to;
      if (on) this.finish(i);
      this.seen[i] = on;
      if (this.rooms[i]) this.rooms[i].group.visible = on;
    });
  }

  update(dt: number, t: number) {
    this.work();
    // he likes to sleep with the curtains closed; the others are yours to play with
    this.drapes.forEach((d, i) => {
      const aim = i === 3 ? Math.max(this.dark, d.aim) : d.aim;
      if (Math.abs(d.now - aim) < 0.002) return;
      d.now = damp(d.now, aim, 3.6, dt);
      for (const it of this.items.values()) if (it.t.r === i) it.win?.close(d.now);
    });
    for (const g of this.ceilings) g.mat.emissiveIntensity = damp(g.mat.emissiveIntensity, 1.15 * (1 - this.dark), 9, dt);
    this.party?.update(dt, t, (i) => this.seen[i]);
    for (const l of this.lamps) l.o.rotation.z = Math.sin(t * 0.9 + l.ph) * 0.012;
    let telly = false;
    for (const it of this.items.values()) {
      if (it.gone ? it.away < 1 : it.away > 0) {
        it.away = clamp(it.away + (it.gone ? dt * 4.5 : -dt * 3.4), 0, 1);
        const e = 1 - it.away;
        it.group.scale.setScalar(Math.max(0.001, growth(it.t.s) * e * (1 + it.away * 0.6)));
        it.group.visible = it.away < 0.97;
      }
      if (!this.seen[it.t.r]) continue;
      it.win?.tick(dt, t);
      const night = it.t.r === 3 ? this.dark : 0;
      if (it.screens.length && !it.t.off) telly = true;
      for (const g of it.glows) g.mat.emissiveIntensity = damp(g.mat.emissiveIntensity, it.t.off ? 0 : 0.55 + night * 1.1, 4, dt);
      it.spin = Math.max(0, it.spin - dt);
      for (const a of it.anims) this.animate(a, dt, t);
      if (it.spin) for (const o of it.group.children) for (const w of o.children) if (w.userData.tag === 'wheel') w.rotation.z += dt * 5 * Math.min(1, it.spin);
    }
    if (telly) tellyTick(t);
    for (const p of this.pops) {
      p.t += dt;
      const u = Math.min(1, p.t / 0.55);
      if (p.soft) {
        const k = u >= 1 ? 0 : Math.exp(-4 * u) * Math.sin(u * 17) * 0.13;
        p.o.scale.set(1 + k, 1 - k, 1 + k).multiplyScalar(p.size);
        continue;
      }
      const e = 1 + Math.exp(-6 * u) * Math.sin(u * 15 - 1.57) * 1;
      p.o.scale.setScalar(Math.max(0.02, u >= 1 ? 1 : e) * p.size);
    }
    this.pops = this.pops.filter((p) => p.t < 0.55);
    this.batch.update();
  }

  private animate(s: Item['anims'][number], dt: number, t: number) {
    const { o, anim, ph } = s;
    if (s.rung === -1) s.rung = t;
    const since = s.rung === undefined ? 99 : t - s.rung;
    if (anim === 'sway') o.rotation.z = Math.sin(t * 1.2 + ph) * 0.018;
    else if (anim === 'swing') o.rotation.x = Math.sin(t * 1.1 + ph) * 0.04;
    else if (anim === 'bob') o.position.y = 0.05 + Math.sin(t * 1.3 + ph) * 0.05;
    else if (anim === 'spin')
      for (const c of o.children) {
        const { tag, home } = c.userData;
        if (tag === 'spin') c.rotation.y += dt * 0.7;
        else if (tag === 'wind') c.rotation.y = Math.sin(t * 0.23 + ph) * 1.5 + Math.sin(t * 0.61) * 0.35 + Math.sin(t * 2.3) * 0.06 + Math.exp(-since * 0.9) * Math.sin(since * 7) * 1.6;
        else if (tag === 'hand') c.rotation.z -= dt * 0.6;
        else if (tag === 'cog') c.rotation.z += dt * (c.userData.k as number) * (0.55 + 5 * Math.exp(-since * 1.1));
        else if (tag === 'bell') c.rotation.z = Math.sin(since * 4.1) * 0.62 * Math.exp(-since * 0.55);
        else if (tag === 'hour' || tag === 'minute') {
          // the real time
          const now = new Date();
          const m = now.getMinutes() + now.getSeconds() / 60;
          c.rotation.z = -((tag === 'hour' ? (now.getHours() % 12) + m / 60 : m / 5) / 12) * Math.PI * 2;
        }
        else if (tag === 'fish') {
          // back and forth behind the glass
          const [x, y, z] = home as [number, number, number];
          const q = t * (0.32 + Math.abs(x) * 0.2) + x * 9;
          c.position.set(Math.sin(q) * 0.6, y + Math.sin(q * 2.3) * 0.035, z);
          c.rotation.y = (Math.cos(q) > 0 ? 0 : Math.PI) + Math.sin(t * 9 + x * 5) * 0.22;
        } else if (tag === 'koi') {
          const q = t * 0.45 + (c.userData.k as number) * 2.1;
          const r = 0.42 + (c.userData.k as number) * 0.09;
          c.position.set(Math.cos(q) * r * 1.1, 0.104, Math.sin(q) * r * 0.72);
          c.rotation.set(-Math.PI / 2, 0, -q - Math.PI / 2 + Math.sin(t * 7 + q) * 0.2, 'XYZ');
        }
      }
  }

  dispose() {
    this.party?.dispose();
    for (const n of [...this.items.keys()]) this.remove(n);
    this.batch.dispose();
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
