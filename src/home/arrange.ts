/**
 * Decorating with your finger. Pick something up and carry it: over the
 * floor, along the wall, onto a table, or to the next room. Let go and it
 * finds the nearest place where it fits.
 */
import * as THREE from 'three';
import { FURN_MAP } from '../config/furniture';
import { ROOMS } from '../config/home';
import { haptic, sfx } from '../core/feedback';
import type { Thing } from '../core/layout';
import { clamp, damp } from '../core/util';
import { itemDef } from '../games/dreamrooms/items';
import { BACK, ROOM_W, STEP, allowed, blocked, bodyOf, covers, firstPlace, footOf, growth, keepIn, makeRoom, nearestFree, riders, topsOf } from './body';
import type { Activity, Finger, House } from './house';

/** what you did, for the save and for the tutorial */
export type Change = 'move' | 'place' | 'add' | 'turn' | 'size' | 'paint' | 'switch' | 'store' | 'trial';

export interface ArrangeHooks {
  /** the house as it stands now, to be kept */
  changed(stuff: Thing[], what: Change): void;
  /** something was tapped (or nothing) */
  selected(t: Thing | null): void;
  /** it is in your hand now, or no longer */
  holding(t: Thing | null): void;
  /** why something did not work */
  tell(text: string): void;
  /** to the next room; false when there is none */
  step(dir: -1 | 1): boolean;
}

interface Held {
  t: Thing;
  /** where it came from; null when it comes out of the cupboard */
  from: Thing | null;
  /** from the finger to the foot of the thing, in pixels */
  dx: number;
  dy: number;
  /** what stands on it, seen from the thing itself */
  load: { t: Thing; x: number; y: number; z: number; turn: number }[];
  bad: boolean;
  lift: number;
}

const GOOD = new THREE.Color('#ffffff');
const BAD = new THREE.Color('#ff5d7a');
const V = new THREE.Vector3();

/** a soft dotted carpet of points that shows where things can go */
function dots(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.beginPath();
  g.arc(32, 32, 5.5, 0, Math.PI * 2);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(ROOM_W / 0.5, 5 / 0.5);
  return t;
}
function outline(w: number, h: number): THREE.ShapeGeometry {
  const rect = (path: THREE.Path, hw: number, hh: number, r: number) => {
    path.moveTo(-hw + r, -hh);
    path.lineTo(hw - r, -hh);
    path.quadraticCurveTo(hw, -hh, hw, -hh + r);
    path.lineTo(hw, hh - r);
    path.quadraticCurveTo(hw, hh, hw - r, hh);
    path.lineTo(-hw + r, hh);
    path.quadraticCurveTo(-hw, hh, -hw, hh - r);
    path.lineTo(-hw, -hh + r);
    path.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  };
  const s = new THREE.Shape();
  const r = Math.min(0.22, w * 0.3, h * 0.3);
  rect(s, w / 2 + 0.09, h / 2 + 0.09, r + 0.06);
  const hole = new THREE.Path();
  rect(hole, w / 2 + 0.025, h / 2 + 0.025, r);
  s.holes.push(hole);
  return new THREE.ShapeGeometry(s, 5);
}

export class Arrange implements Activity {
  hooks: ArrangeHooks | null = null;
  /** something that is being tried on: not yours yet, so it is not kept */
  trial: number | null = null;
  private sel: number | null = null;
  private held: Held | null = null;
  private finger: (Finger & { sx: number; sy: number; on: number | null; moved: number; t: number }) | null = null;
  private edge = 0;
  private ring: THREE.Mesh<THREE.ShapeGeometry, THREE.MeshBasicMaterial>;
  private ringSize = '';
  private grid: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  /** things that glide to their place after you let go */
  private glides: { n: number; to: Thing; lift: number }[] = [];

  constructor(private house: House) {
    this.ring = new THREE.Mesh(outline(1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthTest: false, side: THREE.DoubleSide }));
    this.ring.renderOrder = 60;
    this.ring.visible = false;
    this.grid = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, 5), new THREE.MeshBasicMaterial({ map: dots(), transparent: true, opacity: 0, depthWrite: false }));
    this.grid.renderOrder = 2;
    this.grid.visible = false;
    house.scene.add(this.ring, this.grid);
  }

  get selected(): Thing | null {
    return this.sel === null ? null : (this.house.rooms.items.get(this.sel)?.t ?? null);
  }
  get active() {
    return !!this.hooks;
  }
  start(hooks: ArrangeHooks) {
    this.hooks = hooks;
  }
  stop() {
    this.cancel();
    this.settleAll();
    this.select(null, false);
    this.hooks = null;
    this.grid.visible = false;
  }

  select(n: number | null, tell = true) {
    if (this.sel !== n && n !== null) sfx('tap', { pitch: 1.2 });
    this.sel = n;
    if (tell) this.hooks?.selected(this.selected);
  }

  /** everything that is really yours and in the house */
  private list(): Thing[] {
    const { rooms } = this.house;
    return [...rooms.all.filter((t) => t.n !== this.trial), ...rooms.pending];
  }
  private keep(what: Change) {
    this.hooks?.changed(this.list(), what);
  }
  /** is something in your hand? */
  get busy() {
    return !!this.held;
  }
  onWall = (t: Thing) => bodyOf(t.id).mount === 'wall';
  /** for the tutorial: a seat in this room, and where it is on the screen */
  example(): number | null {
    const here = this.house.rooms.all.filter((t) => t.r === this.house.room);
    return (here.find((t) => FURN_MAP[t.id].cat === 'seat') ?? here.find((t) => bodyOf(t.id).mount === 'floor'))?.n ?? null;
  }
  onScreen(n: number): { x: number; y: number } | null {
    const it = this.house.rooms.items.get(n);
    return it ? this.house.toScreen(this.anchor(it.t, V)) : null;
  }
  private free(): number {
    const { rooms } = this.house;
    return [...rooms.all, ...rooms.pending].reduce((m, t) => Math.max(m, t.n), 0) + 1;
  }

  /* ---------------- fingers ---------------- */

  down(f: Finger): boolean {
    if (!this.hooks) return false;
    this.settleAll();
    const hit = this.house.hit(f, true);
    let on = hit?.it.t.n ?? null;
    // what is selected comes first, also when something small stands in front of it
    const sel = this.sel === null ? undefined : this.house.rooms.items.get(this.sel);
    if (sel && on !== this.sel && hit && riders(sel.t, this.house.rooms.all).length === 0 && this.near(sel.t, f)) on = this.sel;
    this.finger = { ...f, sx: f.x, sy: f.y, on, moved: 0, t: performance.now() };
    return true;
  }
  /** is the finger on the foot of this thing? */
  private near(t: Thing, f: Finger): boolean {
    const p = this.house.toScreen(this.anchor(t, V));
    return Math.hypot(p.x - f.x, p.y - f.y) < 34;
  }
  private anchor(t: Thing, out: THREE.Vector3): THREE.Vector3 {
    return bodyOf(t.id).mount === 'wall' ? out.set(t.r * STEP + t.x, t.y, BACK) : out.set(t.r * STEP + t.x, t.y, t.z);
  }

  move(f: Finger, down: boolean) {
    const s = this.finger;
    if (!down || !s) return;
    s.moved += Math.hypot(f.x - s.x, f.y - s.y);
    Object.assign(s, { x: f.x, y: f.y, cx: f.cx, cy: f.cy });
    if (this.held) return;
    if (Math.hypot(f.x - s.sx, f.y - s.sy) < 8) return;
    if (s.on !== null) {
      const it = this.house.rooms.items.get(s.on);
      if (it) this.grab(it.t, { ...f, x: s.sx, y: s.sy });
    } else this.house.peek(f.x - s.sx);
  }

  up(f: Finger) {
    const s = this.finger;
    this.finger = null;
    this.house.peek(0);
    if (this.held) {
      if (f.y > this.house.h - this.house.insets.bottom * 0.94) {
        // let go above the panel: into the cupboard
        this.cancel();
        this.store();
      } else this.drop();
      return;
    }
    if (!s) return;
    if (s.moved < 12) {
      if (s.on === this.sel && s.on !== null) this.select(null);
      else {
        this.select(s.on);
        const it = s.on === null ? null : this.house.rooms.items.get(s.on);
        if (it) {
          this.house.rooms.poke(it);
          haptic('light');
        }
      }
    } else if (s.on === null && Math.abs(f.x - s.sx) > Math.min(70, this.house.w * 0.16)) this.hooks?.step(f.x < s.sx ? 1 : -1);
  }

  private grab(t: Thing, f: Finger) {
    const p = this.house.toScreen(this.anchor(t, V));
    const load = riders(t, this.house.rooms.all).map((o) => ({ t: o, x: o.x - t.x, y: o.y - t.y, z: o.z - t.z, turn: o.t - t.t }));
    this.held = { t, from: t, dx: p.x - f.x, dy: p.y - f.y, load, bad: false, lift: 0 };
    this.sel = t.n;
    this.hooks?.selected(t);
    this.hooks?.holding(t);
    sfx('blockPick', { minGap: 40 });
    haptic('medium');
  }

  /** Something out of the cupboard, straight into your hand. */
  take(id: string, v: number | undefined, f: Finger): boolean {
    const h = this.house;
    const why = allowed(id, h.room);
    if (why) {
      this.hooks?.tell(why);
      sfx('error');
      return false;
    }
    this.settleAll();
    const b = bodyOf(id);
    const t: Thing = { n: this.free(), id, r: h.room, x: 0, y: b.mount === 'wall' ? 3 : 0, z: 1, t: 0, ...(v !== undefined ? { v } : {}) };
    h.rooms.put(t, true);
    this.finger = { ...f, sx: f.x, sy: f.y, on: t.n, moved: 99, t: performance.now() };
    // a little above the finger, or you would not see it
    this.held = { t, from: null, dx: 0, dy: b.mount === 'wall' ? -(b.h * h.ppu) / 2 - 30 : -34, load: [], bad: false, lift: 0 };
    this.sel = t.n;
    this.carry(1);
    this.hooks?.holding(t);
    sfx('blockPick', { minGap: 40 });
    haptic('medium');
    return true;
  }
  carryTo(f: Finger) {
    if (this.finger) Object.assign(this.finger, { x: f.x, y: f.y, cx: f.cx, cy: f.cy });
  }
  /** Let go of something from the cupboard; above the tray it goes back in. */
  letGo(f: Finger): boolean {
    this.finger = null;
    if (!this.held) return false;
    if (f.y > this.house.h - this.house.insets.bottom * 0.94) {
      this.cancel();
      return false;
    }
    return this.drop();
  }

  /** puts back whatever is in your hand */
  cancel() {
    const h = this.held;
    this.held = null;
    if (!h) return;
    const { rooms } = this.house;
    if (h.from) {
      const it = rooms.items.get(h.t.n);
      if (it) rooms.pose(it, h.from, 0);
      for (const l of h.load) {
        const o = rooms.items.get(l.t.n);
        if (o) rooms.pose(o, l.t, 0);
      }
    } else {
      rooms.remove(h.t.n);
      this.sel = null;
    }
    this.hooks?.holding(null);
    this.hooks?.selected(this.selected);
  }

  /* ---------------- in your hand ---------------- */

  /** where the thing would be if you let go under this finger */
  private under(t: Thing, x: number, y: number): Thing {
    const h = this.house;
    const f = { x, y, cx: 0, cy: 0 };
    const b = bodyOf(t.id);
    const r = h.room;
    if (b.mount === 'wall') {
      const p = h.at(f, BACK, V);
      return keepIn({ ...t, r, x: p.x - r * STEP, y: p.y });
    }
    if (b.mount === 'surface') {
      // the first table top, shelf or cupboard on the way to the floor
      const { origin, direction } = h.beam(f);
      let near = Infinity;
      let on: Thing | null = null;
      const g = growth(t.s);
      for (const o of h.rooms.all) {
        if (o.r !== r || o.n === t.n || this.held?.load.some((l) => l.t.n === o.n)) continue;
        for (const s of topsOf(o)) {
          const k = (s.y - origin.y) / direction.y;
          if (!(k > 0) || k >= near) continue;
          const px = origin.x + direction.x * k - r * STEP;
          const pz = origin.z + direction.z * k;
          if (!covers(s.foot, px, pz, 0.1)) continue;
          near = k;
          // not over the edge
          const dx = px - s.foot.x;
          const dz = pz - s.foot.z;
          const { cos, sin } = s.foot;
          const mw = Math.max(0, s.foot.w - (b.w * g) / 2.6);
          const md = Math.max(0, s.foot.d - (b.d * g) / 2.6);
          const lx = clamp(dx * cos - dz * sin, -mw, mw);
          const lz = clamp(dx * sin + dz * cos, -md, md);
          on = { ...t, r, x: s.foot.x + lx * cos + lz * sin, y: s.y, z: s.foot.z - lx * sin + lz * cos };
        }
      }
      if (on) return on;
    }
    const p = h.onFloor(f, V);
    return keepIn({ ...t, r, x: p.x - r * STEP, y: 0, z: clamp(p.z, BACK, 6) });
  }

  private carry(dt: number) {
    const h = this.held;
    const f = this.finger;
    if (!h || !f) return;
    const { rooms } = this.house;
    const want = this.under(h.t, f.x + h.dx, f.y + h.dy);
    const jump = want.r !== h.t.r || Math.abs(want.y - h.t.y) > 0.02;
    const k = jump ? 1 : 1 - Math.exp(-30 * dt);
    h.t = { ...want, x: h.t.x + (want.x - h.t.x) * k, y: h.t.y + (want.y - h.t.y) * k, z: h.t.z + (want.z - h.t.z) * k };
    if (jump && h.lift > 0.1) haptic('light');
    h.lift = damp(h.lift, 0.17, 16, dt);
    const it = rooms.items.get(h.t.n);
    if (it) rooms.pose(it, h.t, h.lift);
    for (const l of h.load) {
      const o = rooms.items.get(l.t.n);
      if (o) rooms.pose(o, { ...l.t, r: h.t.r, x: h.t.x + l.x, y: h.t.y + l.y, z: h.t.z + l.z }, h.lift);
    }
    h.bad = !!allowed(h.t.id, h.t.r) || blocked(want, this.others(h));
    // held against the side of the screen: on to the next room
    const side = f.x < 26 ? -1 : f.x > this.house.w - 26 ? 1 : 0;
    this.edge = side && dt < 0.5 ? this.edge + dt : 0;
    if (this.edge > 0.55) {
      this.edge = -0.7;
      this.hooks?.step(side as -1 | 1);
    }
  }
  private others(h: Held): Thing[] {
    return this.house.rooms.all.filter((t) => t.n !== h.t.n && !h.load.some((l) => l.t.n === t.n));
  }

  private drop(): boolean {
    const h = this.held!;
    const { rooms } = this.house;
    this.held = null;
    this.edge = 0;
    const others = this.others(h);
    const why = allowed(h.t.id, h.t.r);
    const to = why ? null : nearestFree(h.t, others);
    if (!to) {
      this.held = h;
      this.cancel();
      sfx('homeNope');
      this.hooks?.tell(why ?? 'No room left here. Put something away first');
      return false;
    }
    this.glides.push({ n: to.n, to, lift: h.lift });
    for (const l of h.load) this.glides.push({ n: l.t.n, to: { ...l.t, r: to.r, x: to.x + l.x, y: to.y + l.y, z: to.z + l.z }, lift: h.lift });
    // what the save hears is where things will stand, not where they are on the way
    const at = new Map(this.glides.map((g) => [g.n, g.to]));
    for (const [n, t] of at) {
      const it = rooms.items.get(n);
      if (it) it.t = { ...it.t, r: t.r };
    }
    this.hooks?.holding(null);
    this.hooks?.changed(
      this.list().map((t) => at.get(t.n) ?? t),
      h.from ? (h.t.n === this.trial ? 'trial' : 'move') : 'place',
    );
    this.hooks?.selected(at.get(to.n)!);
    this.house.startle(to);
    return true;
  }

  /** everything that is still gliding is there now */
  private settleAll() {
    for (const g of this.glides) {
      const it = this.house.rooms.items.get(g.n);
      if (it) this.house.rooms.pose(it, g.to, 0);
    }
    this.glides = [];
  }

  /* ---------------- the tools ---------------- */

  /** Changes something about the selected thing; it looks for a new place when it no longer fits. */
  private alter(change: Partial<Thing>, what: Change): boolean {
    const t = this.selected;
    if (!t) return false;
    this.settleAll();
    const { rooms } = this.house;
    const load = riders(t, rooms.all);
    const turn = (((change.t ?? t.t) - t.t) * Math.PI) / 12;
    const grown = growth(change.s ?? t.s) / growth(t.s);
    const others = rooms.all.filter((o) => o.n !== t.n && !load.includes(o));
    const to = nearestFree({ ...t, ...change }, others);
    if (!to) {
      sfx('homeNope');
      this.hooks?.tell('There is no room for that here');
      return false;
    }
    rooms.put(to);
    const base = bodyOf(t.id).mount === 'wall' ? t.y : 0;
    for (const o of load) {
      const x = (o.x - t.x) * grown;
      const z = (o.z - t.z) * grown;
      const it = rooms.items.get(o.n)!;
      rooms.pose(it, {
        ...o,
        x: to.x + x * Math.cos(turn) + z * Math.sin(turn),
        z: to.z - x * Math.sin(turn) + z * Math.cos(turn),
        y: base ? o.y : o.y * grown,
        t: (((o.t + (change.t ?? t.t) - t.t) % 24) + 24) % 24,
      });
    }
    this.hooks?.selected(to);
    this.keep(t.n === this.trial ? 'trial' : what);
    return true;
  }
  turn(by = 3) {
    const t = this.selected;
    if (t && this.alter({ t: (((t.t + by) % 24) + 24) % 24 }, 'turn')) {
      sfx('homeSlide', { pitch: 1.3, minGap: 60 });
      haptic('light');
    }
  }
  resize(by: -1 | 1) {
    const t = this.selected;
    const s = clamp((t?.s ?? 0) + by, -2, 2);
    if (t && s !== (t.s ?? 0) && this.alter({ s }, 'size')) {
      sfx('homeBoing', { pitch: 1 + s * 0.12 });
      haptic('light');
    }
  }
  paint(v: number) {
    if (!this.selected) return;
    if (this.alter({ v }, 'paint')) {
      sfx('homeSoft', { pitch: 1.2 });
      haptic('light');
      this.sparkle();
    }
  }
  toggle() {
    const t = this.selected;
    if (!t) return;
    const { off: _, ...rest } = t;
    this.house.rooms.put(t.off ? rest : { ...rest, off: 1 });
    sfx(t.off ? 'homeLampOn' : 'homeLampOff');
    this.hooks?.selected(this.selected);
    this.keep('switch');
  }
  /** Back into the cupboard. What stood on it stays in the room. */
  store(): boolean {
    const t = this.selected;
    if (!t) return false;
    this.settleAll();
    const { rooms } = this.house;
    const need = FURN_MAP[t.id].need;
    if (need && t.n !== this.trial && !this.list().some((o) => o.n !== t.n && o.r === t.r && FURN_MAP[o.id].need === need) && ROOMS[t.r].id === (need === 'tub' ? 'bath' : 'bedroom')) {
      sfx('homeNope');
      this.hooks?.tell(need === 'tub' ? 'He needs a bathtub. Place another one first' : 'He needs a bed. Place another one first');
      return false;
    }
    const load = riders(t, rooms.all);
    this.sparkle();
    rooms.remove(t.n);
    for (const o of load) {
      const to = nearestFree({ ...o, y: 0 }, rooms.all);
      if (to) rooms.put(to);
      else rooms.remove(o.n);
    }
    if (this.trial === t.n) this.trial = null;
    sfx('homeBoxIn');
    haptic('light');
    this.select(null);
    this.keep('store');
    return true;
  }
  /** Finds a good place by itself. `swap`: when the wall is full, an ordinary picture makes room for it. */
  add(id: string, v?: number, trial = false, swap = false): Thing | null {
    const h = this.house;
    this.settleAll();
    const why = allowed(id, h.room);
    let t = why ? null : firstPlace(id, h.room, this.free(), h.rooms.all, v);
    // (low on the wall it would hang behind Dudley: that is no place for something to be proud of)
    if (swap && !why && bodyOf(id).mount === 'wall' && (!t || t.y < 3)) {
      const made = makeRoom(id, h.room, this.free(), h.rooms.all, v);
      if (made && made.t.y > (t?.y ?? 0)) {
        t = made.t;
        h.rooms.remove(made.away.n);
        this.hooks?.tell(`${FURN_MAP[made.away.id].name} is in your cupboard now`);
      }
    }
    if (!t) {
      sfx('error');
      this.hooks?.tell(why ?? 'This room is full. Put something away first');
      return null;
    }
    h.rooms.put(t, true);
    if (trial) this.trial = t.n;
    this.sel = t.n;
    this.hooks?.selected(t);
    sfx('itemPop');
    haptic('light');
    this.sparkle();
    if (!trial) this.keep('add');
    h.startle(t);
    return t;
  }
  /** the thing you tried on is yours now, or it goes back to the shop */
  endTrial(mine: boolean) {
    const n = this.trial;
    if (n === null) return;
    this.trial = null;
    this.cancel();
    if (!mine) {
      this.house.rooms.remove(n);
      this.select(null);
    } else this.keep('add');
  }

  private sparkle() {
    const t = this.selected;
    if (!t) return;
    const b = bodyOf(t.id);
    this.anchor(t, V);
    if (b.mount !== 'wall') V.y += b.h * 0.6;
    V.z += 0.3;
    this.house.bits.burst(V, 12, ['#ffffff', '#ffe39a', '#ffc4d8'], { size: 0.045, speed: 1.6, up: 1.2, max: 0.7 });
  }

  /* ---------------- every picture ---------------- */

  update(dt: number, t: number) {
    const { rooms, bits } = this.house;
    if (this.held) this.carry(dt);
    for (const g of [...this.glides]) {
      const it = rooms.items.get(g.n);
      if (!it) {
        this.glides = this.glides.filter((o) => o !== g);
        continue;
      }
      const k = 1 - Math.exp(-17 * dt);
      const a = it.t;
      g.lift = Math.max(0, g.lift - dt * 1.5);
      const now = { ...g.to, x: a.x + (g.to.x - a.x) * k, y: a.y + (g.to.y - a.y) * k, z: a.z + (g.to.z - a.z) * k };
      const there = Math.hypot(now.x - g.to.x, now.y - g.to.y, now.z - g.to.z) < 0.012 && g.lift === 0;
      rooms.pose(it, there ? g.to : now, g.lift);
      if (!there) continue;
      this.glides = this.glides.filter((o) => o !== g);
      rooms.poke(it);
      if (g.n !== this.sel) continue;
      const kind = FURN_MAP[g.to.id].pieces?.[0][0];
      const mat = kind ? itemDef(kind).mat : 'wood';
      sfx(mat === 'soft' || mat === 'textile' ? 'homeSoft' : mat === 'plant' ? 'homeLeaf' : mat === 'glass' || mat === 'ceramic' || mat === 'metal' ? 'homeJingle' : 'homeKnock');
      haptic('medium');
      const f = footOf(g.to);
      if (bodyOf(g.to.id).mount !== 'wall')
        for (const s of [-1, 1]) bits.burst(V.set(g.to.r * STEP + f.x + s * f.w * 0.8, g.to.y + 0.05, f.z + f.d * 0.6), 4, ['#ffffff', '#fff0e0'], { size: 0.05, speed: 0.9, up: 0.5, max: 0.4 });
    }
    this.mark(dt, t);
  }

  private mark(dt: number, t: number) {
    const s = this.selected;
    const { ring, grid } = this;
    const show = !!this.held;
    grid.material.opacity = damp(grid.material.opacity, show ? 0.75 : 0, 10, dt);
    grid.visible = grid.material.opacity > 0.02;
    if (this.held) {
      const wall = bodyOf(this.held.t.id).mount === 'wall';
      grid.position.set(this.house.room * STEP, wall ? 3 : 0.02, wall ? BACK + 0.02 : BACK + 2.5);
      grid.rotation.x = wall ? 0 : -Math.PI / 2;
    }
    ring.visible = !!s && this.active;
    if (!s) return;
    const b = bodyOf(s.id);
    const g = growth(s.s);
    const wall = b.mount === 'wall';
    const key = `${b.w * g}|${(wall ? b.h : b.d) * g}`;
    if (key !== this.ringSize) {
      this.ringSize = key;
      ring.geometry.dispose();
      ring.geometry = outline(b.w * g, (wall ? b.h : b.d) * g);
    }
    const p = this.house.rooms.items.get(s.n)!.t;
    ring.position.set(p.r * STEP + p.x, wall ? p.y : p.y + 0.03, wall ? BACK + 0.06 : p.z);
    ring.rotation.set(wall ? 0 : -Math.PI / 2, 0, wall ? 0 : (p.t * Math.PI) / 12);
    ring.material.color.copy(this.held?.bad ? BAD : GOOD);
    ring.material.opacity = this.held ? 0.95 : 0.7 + Math.sin(t * 5) * 0.2;
  }

  dispose() {
    this.ring.geometry.dispose();
    this.ring.material.dispose();
    this.grid.geometry.dispose();
    this.grid.material.map?.dispose();
    this.grid.material.dispose();
  }
}
