/**
 * The cat living in a Dream Room: wanders on a walkable grid (A*), hops onto
 * furniture and window sills, naps, reacts to the player and always gets
 * out of the way of the object being placed.
 */
import * as THREE from 'three';
import { Cat, type CatLook, type CatPose } from '../../cat/CatRig';
import { itemDef } from './items';
import type { CatSpot, ResolvedRoom, Slot } from './roomDef';
import { groundOf } from './places';
import { ISO_DIR } from './roomScene';
import { sfx, haptic } from '../../core/feedback';
import { power } from '../../core/power';
import { contactShadow } from '../../three/builder';

export const CAT_SCALE = 0.24;
const CELL = 0.25;
const SPEED = 0.95;

type State = 'rest' | 'walk' | 'jump';

interface Target {
  floor: THREE.Vector3;
  spot?: CatSpot;
  pose: CatPose;
  rest: number;
}

export class RoomCat {
  cat: Cat;
  private cols: number;
  private rows: number;
  private blocked: Uint8Array;
  private reserved: Uint8Array;
  private state: State = 'rest';
  private restT = 2.5;
  private path: THREE.Vector3[] = [];
  private target: Target | null = null;
  private spot: CatSpot | null = null;
  private yaw = 0.6;
  private speedMul = 1;
  private lookT = 1;
  private lookTimer = 0;
  private spots: CatSpot[];
  private ready = new Set<string>();
  paused = false;
  /** spots the cat must not use right now (the player is placing something there) */
  private avoid: THREE.Vector3[] = [];
  private avoidT = 0;

  constructor(
    private room: ResolvedRoom,
    look: CatLook,
    private sills: [number, number, number, number][],
  ) {
    this.cat = new Cat(look, { lod: 'low' });
    this.cat.root.scale.setScalar(CAT_SCALE);
    this.cat.fx.voice = true;
    // on a slow phone the shadows are not drawn again for every step of a cat: it walks on a soft spot
    if (power.eco) {
      this.cat.root.traverse((o) => (o.castShadow = false));
      const spot = contactShadow(2, 1.9, 0.75);
      spot.position.y = 0.03;
      this.cat.root.add(spot);
    }
    this.cols = Math.max(1, Math.floor(room.W / CELL));
    this.rows = Math.max(1, Math.floor(room.D / CELL));
    this.blocked = new Uint8Array(this.cols * this.rows);
    this.reserved = new Uint8Array(this.cols * this.rows);
    this.spots = [
      ...room.cat,
      ...sills.map(([x, y, z, r]) => ({ pos: [x, y, z] as [number, number, number], pose: 'loaf' as const, rotY: r + 0 })),
    ];
  }

  /** Recompute walkable cells from the placed objects. */
  rebuild(placed: Set<string>) {
    this.blocked.fill(0);
    this.reserved.fill(0);
    this.ready = placed;
    const mark = (s: Slot, arr: Uint8Array, pad: number) => {
      if (s.mount === 'wall' || s.mount === 'flat' || s.depth > 0 || s.pos[1] > 0.05) return;
      const hw = s.foot[0] / 2 + pad;
      const hd = s.foot[1] / 2 + pad;
      const c0 = Math.floor((s.pos[0] - hw) / CELL);
      const c1 = Math.floor((s.pos[0] + hw) / CELL);
      const r0 = Math.floor((s.pos[2] - hd) / CELL);
      const r1 = Math.floor((s.pos[2] + hd) / CELL);
      for (let r = Math.max(0, r0); r <= Math.min(this.rows - 1, r1); r++)
        for (let c = Math.max(0, c0); c <= Math.min(this.cols - 1, c1); c++) arr[r * this.cols + c] = 1;
    };
    for (const s of this.room.fixed) mark(s, this.blocked, 0.08);
    for (const s of this.room.slots) {
      if (placed.has(s.id)) mark(s, this.blocked, 0.08);
      else mark(s, this.reserved, 0.15);
    }
    // out in the open: no walking off the edge or into the water
    if (this.room.def.site) {
      const g = groundOf(this.room.def.site);
      for (let r = 0; r < this.rows; r++)
        for (let c = 0; c < this.cols; c++) {
          const x = (c + 0.5) * CELL;
          const z = (r + 0.5) * CELL;
          if (!g.fits({ x0: x - 0.06, x1: x + 0.06, z0: z - 0.06, z1: z + 0.06 })) this.blocked[r * this.cols + c] = 1;
        }
    }
    // the outer ring hugs the walls — fine to walk, but not to idle in
    for (let c = 0; c < this.cols; c++) {
      this.reserved[c] = 1;
    }
    for (let r = 0; r < this.rows; r++) this.reserved[r * this.cols] = 1;
    // if the cat now stands inside something, hop out
    const here = this.cellOf(this.cat.root.position);
    if (this.state !== 'jump' && !this.spot && this.isBlocked(here.c, here.r)) {
      const free = this.nearestFree(here.c, here.r, true);
      if (free) {
        this.cat.play('surprised');
        this.hopTo(this.cellCenter(free.c, free.r), 0.35);
      }
    }
  }

  private cellOf(p: THREE.Vector3) {
    return { c: Math.max(0, Math.min(this.cols - 1, Math.floor(p.x / CELL))), r: Math.max(0, Math.min(this.rows - 1, Math.floor(p.z / CELL))) };
  }
  private cellCenter(c: number, r: number) {
    return new THREE.Vector3((c + 0.5) * CELL, 0, (r + 0.5) * CELL);
  }
  private isBlocked(c: number, r: number) {
    if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return true;
    return this.blocked[r * this.cols + c] === 1;
  }
  private isIdleOk(c: number, r: number) {
    if (this.isBlocked(c, r) || this.reserved[r * this.cols + c]) return false;
    const p = this.cellCenter(c, r);
    return !this.avoid.some((a) => Math.hypot(a.x - p.x, a.z - p.z) < 1.0);
  }

  private nearestFree(c0: number, r0: number, idle = false): { c: number; r: number } | null {
    const seen = new Uint8Array(this.cols * this.rows);
    const q: [number, number][] = [[c0, r0]];
    seen[r0 * this.cols + c0] = 1;
    while (q.length) {
      const [c, r] = q.shift()!;
      if (idle ? this.isIdleOk(c, r) : !this.isBlocked(c, r)) return { c, r };
      for (const [dc, dr] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nc = c + dc;
        const nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= this.cols || nr >= this.rows) continue;
        const k = nr * this.cols + nc;
        if (seen[k]) continue;
        seen[k] = 1;
        q.push([nc, nr]);
      }
    }
    return null;
  }

  /** A* over the floor grid; returns smoothed world points. */
  private findPath(from: THREE.Vector3, to: THREE.Vector3): THREE.Vector3[] | null {
    const s = this.cellOf(from);
    const g = this.cellOf(to);
    const N = this.cols * this.rows;
    const cost = new Float32Array(N).fill(Infinity);
    const prev = new Int32Array(N).fill(-1);
    const open: number[] = [];
    const k0 = s.r * this.cols + s.c;
    const kg = g.r * this.cols + g.c;
    cost[k0] = 0;
    open.push(k0);
    const h = (k: number) => {
      const c = k % this.cols;
      const r = (k / this.cols) | 0;
      const dx = Math.abs(c - g.c);
      const dy = Math.abs(r - g.r);
      return Math.max(dx, dy) + 0.41 * Math.min(dx, dy);
    };
    const closed = new Uint8Array(N);
    let guard = 0;
    while (open.length && guard++ < 4000) {
      let bi = 0;
      for (let i = 1; i < open.length; i++) if (cost[open[i]] + h(open[i]) < cost[open[bi]] + h(open[bi])) bi = i;
      const k = open.splice(bi, 1)[0];
      if (k === kg) break;
      closed[k] = 1;
      const c = k % this.cols;
      const r = (k / this.cols) | 0;
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) {
          if (!dc && !dr) continue;
          const nc = c + dc;
          const nr = r + dr;
          if (this.isBlocked(nc, nr) && !(nc === g.c && nr === g.r)) continue;
          if (dc && dr && (this.isBlocked(c + dc, r) || this.isBlocked(c, r + dr))) continue;
          const nk = nr * this.cols + nc;
          if (closed[nk]) continue;
          const nc2 = cost[k] + (dc && dr ? 1.41 : 1);
          if (nc2 < cost[nk]) {
            cost[nk] = nc2;
            prev[nk] = k;
            if (!open.includes(nk)) open.push(nk);
          }
        }
    }
    if (prev[kg] === -1 && kg !== k0) return null;
    const cells: number[] = [];
    for (let k = kg; k !== -1 && k !== k0; k = prev[k]) cells.push(k);
    cells.reverse();
    const pts = cells.map((k) => this.cellCenter(k % this.cols, (k / this.cols) | 0));
    if (pts.length) pts[pts.length - 1] = to.clone().setY(0);
    else pts.push(to.clone().setY(0));
    // string pulling: skip points that are in direct line of sight
    const out: THREE.Vector3[] = [];
    let cur = from.clone().setY(0);
    let i = 0;
    while (i < pts.length) {
      let j = pts.length - 1;
      while (j > i && !this.lineFree(cur, pts[j])) j--;
      out.push(pts[j]);
      cur = pts[j];
      i = j + 1;
    }
    return out;
  }

  private lineFree(a: THREE.Vector3, b: THREE.Vector3) {
    const d = a.distanceTo(b);
    const n = Math.ceil(d / (CELL * 0.5));
    for (let i = 1; i < n; i++) {
      const p = a.clone().lerp(b, i / n);
      const { c, r } = this.cellOf(p);
      if (this.isBlocked(c, r)) return false;
    }
    return true;
  }

  private spotAvailable(sp: CatSpot) {
    if (sp.needs && !this.ready.has(sp.needs)) return false;
    return !this.avoid.some((a) => Math.hypot(a.x - sp.pos[0], a.z - sp.pos[2]) < 1.0);
  }

  /** floor point next to an elevated spot */
  private approach(sp: CatSpot) {
    const p = new THREE.Vector3(sp.pos[0], 0, sp.pos[2]);
    // step toward the room centre so the hop goes "up and back"
    const dir = new THREE.Vector3(this.room.W / 2, 0, this.room.D / 2).sub(p).setY(0).normalize();
    const probe = p.clone().addScaledVector(dir, 0.35);
    const { c, r } = this.cellOf(probe);
    const f = this.nearestFree(c, r);
    return f ? this.cellCenter(f.c, f.r) : null;
  }

  private chooseNext(prefer?: CatSpot) {
    const options: Target[] = [];
    const spots = prefer ? [prefer] : this.spots.filter((s) => s !== this.spot && this.spotAvailable(s));
    for (const sp of spots) {
      const elevated = sp.pos[1] > 0.05;
      const floor = elevated ? this.approach(sp) : new THREE.Vector3(sp.pos[0], 0, sp.pos[2]);
      if (!floor) continue;
      options.push({ floor, spot: sp, pose: sp.pose, rest: sp.pose === 'sleep' ? 14 + Math.random() * 8 : 6 + Math.random() * 6 });
    }
    if (!prefer) {
      for (let i = 0; i < 4; i++) {
        const c = 1 + Math.floor(Math.random() * (this.cols - 2));
        const r = 1 + Math.floor(Math.random() * (this.rows - 2));
        if (this.isIdleOk(c, r)) options.push({ floor: this.cellCenter(c, r), pose: Math.random() < 0.6 ? 'sit' : 'loaf', rest: 4 + Math.random() * 5 });
      }
    }
    if (!options.length) {
      this.restT = 3;
      return;
    }
    const pick = prefer ? options[0] : Math.random() < 0.55 && options.some((o) => o.spot) ? options.filter((o) => o.spot)[Math.floor(Math.random() * options.filter((o) => o.spot).length)] : options[Math.floor(Math.random() * options.length)];
    this.goTo(pick);
  }

  private async leaveSpot() {
    if (!this.spot) return;
    const sp = this.spot;
    this.spot = null;
    if (sp.pos[1] > 0.05) {
      const f = this.approach(sp);
      if (f) await this.hopTo(f, 0.3);
    }
  }

  private async goTo(t: Target, fast = false) {
    this.target = t;
    this.speedMul = fast ? 1.6 : 1;
    if (this.spot) {
      this.cat.setPose('stand', 0.25);
      await this.leaveSpot();
    }
    if (this.target !== t) return;
    const path = this.findPath(this.cat.root.position, t.floor);
    if (!path) {
      this.target = null;
      this.restT = 2;
      return;
    }
    this.path = path;
    this.state = 'walk';
    this.cat.setPose('stand', 0.25);
  }

  private hopTo(to: THREE.Vector3, h: number) {
    this.state = 'jump';
    const dx = to.x - this.cat.root.position.x;
    const dz = to.z - this.cat.root.position.z;
    if (Math.hypot(dx, dz) > 0.05) this.yaw = Math.atan2(dx, dz);
    this.cat.setPose('stand', 0.15);
    const dy = Math.abs(to.y - this.cat.root.position.y);
    return this.cat.jumpTo(to, h + dy * 0.45, 0.42 + dy * 0.18).then(() => {
      this.state = 'rest';
    });
  }

  private async arrive() {
    const t = this.target;
    this.target = null;
    this.path = [];
    this.cat.walkAmount = 0;
    if (!t) return;
    if (t.spot && t.spot.pos[1] > 0.05) {
      await this.hopTo(new THREE.Vector3(...t.spot.pos), 0.3);
    }
    this.spot = t.spot ?? null;
    this.state = 'rest';
    if (t.spot) this.yaw = t.spot.rotY;
    this.cat.setPose(t.pose, 0.5);
    this.restT = t.rest;
    if (t.pose === 'sleep') this.cat.lookAt(null);
  }

  /** Called when the player starts dragging: clear the targets. */
  makeRoom(points: THREE.Vector3[]) {
    this.avoid = points.map((p) => p.clone());
    this.avoidT = 0;
    const me = this.cat.root.position;
    const close = points.some((p) => Math.hypot(p.x - me.x, p.z - me.z) < 1.0);
    const tgtClose = this.target && points.some((p) => Math.hypot(p.x - this.target!.floor.x, p.z - this.target!.floor.z) < 1.0);
    if (!close && !tgtClose) return;
    // find a quiet corner far from where the item goes
    let best: { c: number; r: number; d: number } | null = null;
    for (let r = 1; r < this.rows - 1; r++)
      for (let c = 1; c < this.cols - 1; c++) {
        if (!this.isIdleOk(c, r)) continue;
        const p = this.cellCenter(c, r);
        const d = Math.min(...points.map((q) => Math.hypot(q.x - p.x, q.z - p.z))) - p.distanceTo(new THREE.Vector3(me.x, 0, me.z)) * 0.25;
        if (!best || d > best.d) best = { c, r, d };
      }
    if (best) {
      if (this.cat.currentPose === 'sleep') this.cat.play('surprised');
      this.goTo({ floor: this.cellCenter(best.c, best.r), pose: 'sit', rest: 5 }, true);
    }
  }

  /** something nice to lie on has just arrived: he tries it out right away */
  tryOut(id: string): boolean {
    const sp = this.room.cat.find((s) => s.needs === id);
    if (!sp || this.state === 'jump' || this.paused) return false;
    this.avoid = [];
    if (!this.spotAvailable(sp)) return false;
    const floor = sp.pos[1] > 0.05 ? this.approach(sp) : new THREE.Vector3(sp.pos[0], 0, sp.pos[2]);
    if (!floor) return false;
    this.goTo({ floor, spot: sp, pose: sp.pose, rest: 7 }, true);
    return true;
  }

  /** he has seen something he would love to have */
  wishFor(p: THREE.Vector3) {
    if (this.cat.currentPose === 'sleep' || this.cat.currentPose === 'loaf') this.cat.setPose('sit', 0.35);
    if (this.state === 'rest') this.restT = Math.max(this.restT, 4);
    this.cat.play('pawReach');
    this.lookAtPoint(p, 3);
  }

  clearAvoid() {
    this.avoidT = 2.5;
  }

  lookAtPoint(p: THREE.Vector3, secs = 1.6) {
    if (this.cat.currentPose === 'sleep') return;
    this.cat.lookAt(p);
    this.lookTimer = secs;
  }

  tap() {
    if (this.cat.currentPose === 'sleep') {
      this.cat.play('surprised');
      this.cat.setPose('sit', 0.4);
      this.restT = 3;
    } else {
      const r = Math.random();
      this.cat.play(r < 0.4 ? 'happy' : r < 0.7 ? 'purr' : 'meow');
      this.cat.play('tap');
    }
    this.cat.fx.burst('heart', 2);
    sfx(Math.random() < 0.5 ? 'meow' : 'purr', { pitch: 1.05 + Math.random() * 0.2 });
    haptic('light');
  }

  /** Celebrate the finished room at the favourite spot. */
  celebrate() {
    this.cat.play('happy');
    this.cat.fx.burst('heart', 3);
    const fav = this.room.cat.find((s) => this.spotAvailable(s)) ?? null;
    if (fav) setTimeout(() => this.chooseNext(fav), 900);
    setTimeout(() => {
      if (this.state === 'rest') this.cat.play('victory');
    }, 3600);
  }

  hitTest(rc: THREE.Raycaster) {
    return rc.intersectObject(this.cat.hitbox, false).length > 0;
  }

  update(dt: number) {
    const c = this.cat;
    if (this.avoidT > 0) {
      this.avoidT -= dt;
      if (this.avoidT <= 0) this.avoid = [];
    }
    if (!this.paused) {
      if (this.state === 'rest') {
        this.restT -= dt;
        if (this.restT <= 0) this.chooseNext();
      } else if (this.state === 'walk') {
        const next = this.path[0];
        if (!next) this.arrive();
        else {
          const p = c.root.position;
          const dx = next.x - p.x;
          const dz = next.z - p.z;
          const d = Math.hypot(dx, dz);
          const step = SPEED * this.speedMul * dt;
          this.yaw = Math.atan2(dx, dz);
          if (d <= step) {
            p.x = next.x;
            p.z = next.z;
            this.path.shift();
            if (!this.path.length) this.arrive();
          } else {
            p.x += (dx / d) * step;
            p.z += (dz / d) * step;
          }
          c.walkAmount = Math.min(1, c.walkAmount + dt * 5);
          c.walkSpeed = this.speedMul * 1.05;
        }
      }
    }
    if (this.state !== 'walk') c.walkAmount = Math.max(0, c.walkAmount - dt * 5);
    // smooth turning
    let dy = this.yaw - c.root.rotation.y;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    c.root.rotation.y += dy * Math.min(1, dt * 8);

    // where to look
    this.lookTimer -= dt;
    if (this.lookTimer <= 0 && c.currentPose !== 'sleep') {
      this.lookT = 2 + Math.random() * 3;
      this.lookTimer = this.lookT;
      const cam = new THREE.Vector3(this.room.W / 2, 1.2, this.room.D / 2).addScaledVector(ISO_DIR, 6);
      if (Math.random() < 0.45) c.lookAt(cam);
      else c.lookAt(new THREE.Vector3(Math.random() * this.room.W, 0.3 + Math.random() * 1.6, Math.random() * this.room.D));
    }
    c.update(dt);
  }

  placeAtStart() {
    const want = this.cellOf(new THREE.Vector3(this.room.W * 0.62, 0, this.room.D * 0.78));
    const f = this.nearestFree(want.c, want.r, true) ?? this.nearestFree(want.c, want.r);
    const p = f ? this.cellCenter(f.c, f.r) : new THREE.Vector3(this.room.W / 2, 0, this.room.D - 0.4);
    this.cat.root.position.copy(p);
    this.yaw = Math.PI / 4;
    this.cat.root.rotation.y = this.yaw;
    this.cat.setPose('sit', 0.01);
    this.restT = 3 + Math.random() * 2;
  }

  /** item heights the cat should not stand inside (used by `rebuild`). */
  static footOf(slot: Slot) {
    return itemDef(slot.kind).size;
  }

  dispose() {
    this.cat.dispose();
  }
}
