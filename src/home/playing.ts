/** Seven ways to play: a ball of yarn, a feather, a red dot, hide-and-seek in cardboard boxes, soap bubbles, a wind-up mouse and a battle with a boss. */
import * as THREE from 'three';
import { PLUSHES } from '../config/furniture';
import type { ToyId } from '../config/home';
import { usualScale } from './body';
import { haptic, sfx } from '../core/feedback';
import { clamp, damp, lerp } from '../core/util';
import type { Bubble } from './bits';
import type { Activity, Finger, House } from './house';
import { makeBox, makeFeather, makeYarn } from './props';

const V = new THREE.Vector3();
const W = new THREE.Vector3();
const R = 0.3;
const BOX_X = 1.36;
const BOX_Z = 0.7;
const SMALL = 0.8;

function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,235,238,1)');
  grd.addColorStop(0.13, 'rgba(255,90,110,1)');
  grd.addColorStop(0.24, 'rgba(255,18,52,1)');
  grd.addColorStop(0.42, 'rgba(255,24,60,0.95)');
  grd.addColorStop(0.5, 'rgba(255,40,76,0.42)');
  grd.addColorStop(1, 'rgba(255,40,76,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

type BoxState = 'hide' | 'mix' | 'pick' | 'show';

export class Playing implements Activity {
  toy: ToyId | null = null;
  row = 0;
  private yarn = makeYarn();
  private feather = makeFeather();
  private string: THREE.Mesh;
  private dot: THREE.Mesh;
  private boxes = [makeBox(), makeBox(), makeBox()];

  private wind: THREE.Group;
  /** how long the mouse still runs */
  private spring = 0;
  private heading = 0;
  private turn = 0;
  /** the plushies he can fight with, and the one that is in the ring now */
  plushes: string[] = [];
  private ring = new Map<string, THREE.Group>();
  private foe: THREE.Group | null = null;
  private foeId = '';
  private lives = 0;
  private down4 = 0;
  private flat = 1;
  private whirl = 0;
  private prey: Bubble | null = null;
  private blown = 0;
  private breath = 0;

  private held = false;
  private pos = new THREE.Vector3();
  private vel = new THREE.Vector3();
  private aim = new THREE.Vector3();
  private trail: { x: number; y: number; t: number }[] = [];
  private cool = 0;
  private bored = 0;
  private high = 0;
  private wiggle = 0;
  private busyJump = false;
  private bounceAt = 0;

  // hide-and-seek
  private state: BoxState = 'hide';
  private order = [0, 1, 2];
  private inside = 1;
  private round = 0;
  private swaps = 0;
  private swap: { a: number; b: number; u: number; dur: number } | null = null;
  private clock = 0;
  private lids: { v: THREE.Vector3; up: number; spin: number }[] = [0, 1, 2].map(() => ({ v: new THREE.Vector3(), up: 0, spin: 0 }));
  private openAim = [0, 0, 0];
  /** he makes himself small to fit in a box */
  private small = 1;
  private smallAim = 1;
  /** where he is in the box: up (0) or ducked (-1.5) */
  private duck = 0;

  constructor(private house: House) {
    const line = new THREE.CylinderGeometry(0.012, 0.012, 1, 6);
    line.translate(0, 0.5, 0);
    this.string = new THREE.Mesh(line, new THREE.MeshBasicMaterial({ color: '#fff3e2' }));
    this.dot = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({ map: dotTexture(), transparent: true, depthWrite: false, toneMapped: false }));
    this.dot.rotation.x = -Math.PI / 2;
    this.dot.renderOrder = 4;
    this.wind = house.rooms.factory.make('mouseToy', 1);
    this.wind.scale.setScalar(1.75);
    this.feather.scale.setScalar(1.15);
    for (const o of [this.yarn, this.feather, this.string, this.dot, this.wind, ...this.boxes.map((b) => b.group)]) {
      o.visible = false;
      house.scene.add(o);
    }
  }

  start(toy: ToyId) {
    const h = this.house;
    if (this.toy === toy) return;
    this.hide();
    this.toy = toy;
    this.row = 0;
    this.cool = 0.4;
    this.bored = this.high = this.wiggle = 0;
    this.vel.set(0, 0, 0);
    const x = h.roomX;
    h.frame(
      toy === 'box'
        ? { y: 1.0, w: 4.4 }
        : toy === 'laser'
          ? { y: 1.0, w: 4.5 }
          : toy === 'ball' || toy === 'mouse' || toy === 'boss'
            ? { y: 1.05, w: 4.5 }
            : toy === 'bubbles'
              ? { y: 1.5, w: 4.4 }
              : { y: 1.35, w: 4.2 },
    );
    if (toy === 'ball') {
      this.yarn.visible = true;
      this.pos.set(x + 1.15, 2.6, 1.9);
      h.home();
    } else if (toy === 'feather') {
      this.feather.visible = this.string.visible = true;
      this.pos.set(x + 1.1, 3.4, 1.6);
      this.aim.set(x + 1.05, 2.3, 1.6);
      h.home();
      sfx('homeJingle');
    } else if (toy === 'laser') {
      this.pos.set(x + 0.9, 0.02, 1.4);
      this.aim.copy(this.pos);
      this.dot.visible = true;
      h.home();
    } else if (toy === 'bubbles') {
      this.prey = null;
      this.blown = this.breath = 0;
      h.home();
      // a few to begin with
      for (let i = 0; i < 5; i++) h.bubbles.blow(V.set(x - 1.2 + i * 0.6, 1.9 + Math.random() * 0.7, 1.1), 0.12 + Math.random() * 0.1);
    } else if (toy === 'mouse') {
      this.wind.visible = true;
      this.spring = 5;
      this.turn = 0;
      this.heading = -0.4;
      this.pos.set(x + 1.2, 0, 1.6);
      this.aim.copy(this.pos);
      h.home();
      sfx('homeSqueak');
    } else if (toy === 'boss') {
      h.home();
      this.challenger();
    } else {
      this.round = 0;
      this.boxes.forEach((b) => (b.group.visible = true));
      this.order = [0, 1, 2];
      this.boxes.forEach((b, i) => b.group.position.set(x + (i - 1) * BOX_X, 3.4 + i * 0.5, BOX_Z));
      this.hideAway();
    }
    sfx('itemPop');
  }

  private hide() {
    if (this.toy === 'bubbles') this.house.bubbles.clear();
    this.prey = null;
    if (this.foe) this.foe.visible = false;
    this.foe = null;
    for (const o of [this.yarn, this.feather, this.string, this.dot, this.wind, ...this.boxes.map((b) => b.group)]) o.visible = false;
    const { cat } = this.house;
    cat.root.visible = cat.tailGroup.visible = true;
    cat.root.scale.setScalar(1);
    if (cat.root.position.y < 0) cat.root.position.y = 0;
    this.small = this.smallAim = 1;
    cat.act.squash = 1;
    cat.act.twist = cat.act.shut = 0;
    cat.lookAt(null);
    this.held = this.busyJump = false;
    this.swap = null;
    this.toy = null;
  }

  private caught(at: THREE.Vector3) {
    const h = this.house;
    this.row++;
    this.bored = 0;
    h.bits.burst(at, 12, ['#ffe39a', '#ffb0ca', '#ffffff', '#b9e6ff'], { size: 0.05, speed: 2.2, up: 2.6, max: 0.75 });
    h.cat.fx.burst('heart', 1);
    if (this.row % 5 === 0) {
      h.cat.fx.burst('sparkle', 12);
      sfx('chime', { pitch: 3 });
    }
    sfx('homeKick', { pitch: Math.min(12, this.row - 1) });
    haptic('light');
    h.hooks.caught(this.row);
  }

  /* ---------------- fingers ---------------- */

  down(f: Finger): boolean {
    const h = this.house;
    this.trail = [{ x: f.x, y: f.y, t: performance.now() }];
    if (this.toy === 'ball') {
      const p = h.toScreen(this.pos);
      if (Math.hypot(p.x - f.x, p.y - f.y) > h.ppu * 0.85) return false;
      this.held = true;
      h.at(f, this.pos.z, this.aim);
      return true;
    }
    if (this.toy === 'feather') {
      this.held = true;
      this.move(f, true);
      return true;
    }
    if (this.toy === 'laser') {
      this.held = true;
      this.move(f, true);
      sfx('tick', { pitch: 1.6 });
      return true;
    }
    if (this.toy === 'bubbles') {
      this.held = true;
      this.breath = 0;
      this.move(f, true);
      return true;
    }
    if (this.toy === 'mouse') {
      const p = h.toScreen(V.copy(this.pos).setY(0.2));
      if (Math.hypot(p.x - f.x, p.y - f.y) < h.ppu * 0.7) {
        // three turns of the key
        this.spring = Math.min(14, this.spring + 6);
        this.wiggle = 0;
        sfx('homeSqueak', { pitch: 1.3 });
        haptic('light');
        h.bits.burst(W.copy(this.pos).setY(0.4), 6, ['#ffe39a', '#ffffff'], { size: 0.04, speed: 1.4, up: 1.6, max: 0.5 });
      }
      this.held = true;
      this.move(f, true);
      return true;
    }
    if (this.toy === 'boss') {
      const p = h.toScreen(V.copy(this.pos).setY(this.pos.y + 0.5));
      if (Math.hypot(p.x - f.x, p.y - f.y) < h.ppu * 0.75 && this.pos.y < 0.05 && this.down4 <= 0) {
        // a great leap, once around
        this.vel.set((Math.random() - 0.5) * 1.2, 6.2, 0);
        this.whirl = Math.PI * 2;
        this.turn = 1.2;
        this.wiggle = 0;
        this.growl(1.25);
        haptic('light');
      }
      this.held = true;
      this.move(f, true);
      return true;
    }
    if (this.toy === 'box') {
      if (this.state !== 'pick') return false;
      const hit = this.order.findIndex((_, i) => {
        const p = h.toScreen(V.set(h.roomX + (i - 1) * BOX_X, 0.55, BOX_Z + 0.5));
        return Math.abs(p.x - f.x) < h.ppu * 0.66 && Math.abs(p.y - f.y) < h.ppu * 0.85;
      });
      if (hit < 0) return false;
      this.choose(hit);
      return true;
    }
    return false;
  }

  move(f: Finger, held: boolean) {
    const h = this.house;
    if (!held) return;
    this.trail.push({ x: f.x, y: f.y, t: performance.now() });
    if (this.trail.length > 6) this.trail.shift();
    if (this.toy === 'ball') {
      h.at(f, this.pos.z, this.aim);
      this.aim.x = h.inside(this.aim.x, 0.9);
      this.aim.y = clamp(this.aim.y, R, 3.6);
    } else if (this.toy === 'feather') {
      h.at(f, 1.6, this.aim);
      this.aim.x = h.inside(this.aim.x, 0.8);
      this.aim.y = clamp(this.aim.y + 0.25, 0.6, 4);
    } else if (this.toy === 'bubbles') {
      h.at(f, 1.15, this.aim);
      this.aim.x = h.inside(this.aim.x, 0.5);
      this.aim.y = clamp(this.aim.y, 0.5, 3.8);
    } else if (this.toy === 'laser' || this.toy === 'mouse' || this.toy === 'boss') {
      h.onFloor(f, this.aim);
      this.aim.x = h.inside(this.aim.x, 0.9);
      this.aim.z = clamp(this.aim.z, -1.2, 2.7);
    }
  }

  up() {
    if (this.toy === 'ball' && this.held) {
      const h = this.house;
      const a = this.trail[0];
      const b = this.trail[this.trail.length - 1];
      const dt = Math.max(0.016, (performance.now() - a.t) / 1000);
      const vx = (b.x - a.x) / h.ppu / dt;
      const vy = -(b.y - a.y) / h.ppu / dt;
      this.vel.set(clamp(vx, -7, 7), clamp(vy * 0.7, 0.4, 6.5), clamp(-vy * 0.42, -4.6, 1.6));
      if (Math.hypot(vx, vy) > 1.2) sfx('pawSwipe');
      this.cool = 0.32;
      this.bored = 0;
    }
    this.held = false;
  }

  /* ---------------- every frame ---------------- */

  update(dt: number, t: number) {
    this.cool = Math.max(0, this.cool - dt);
    if (this.toy === 'ball') this.ball(dt, t);
    else if (this.toy === 'feather') this.wand(dt, t);
    else if (this.toy === 'laser') this.laser(dt, t);
    else if (this.toy === 'bubbles') this.soap(dt, t);
    else if (this.toy === 'mouse') this.mouse(dt, t);
    else if (this.toy === 'boss') this.battle(dt, t);
    else if (this.toy === 'box') this.box(dt);
  }

  /** Bubbles come from the finger; he goes after the one that is easiest to get. */
  private soap(dt: number, t: number) {
    const h = this.house;
    const { cat } = h;
    const root = cat.root.position;
    if (this.held) {
      this.breath -= dt;
      if (this.breath <= 0) {
        this.breath = 0.17;
        const size = 0.1 + Math.random() * 0.13;
        h.bubbles.blow(V.set(this.aim.x + (Math.random() - 0.5) * 0.24, this.aim.y + (Math.random() - 0.5) * 0.2, 1.05 + Math.random() * 0.2), size);
        sfx('homeBubble', { pitch: 0.7 + (this.blown++ % 7) * 0.06, gain: 0.55, minGap: 90 });
      }
    }
    if (this.busyJump) return;
    const easy = (p: THREE.Vector3) => Math.abs(p.x - root.x) + Math.max(0, p.y - 1.7) * 0.5 + (p.y > 3.25 ? 40 : 0);
    if (!this.prey || this.cool <= 0) this.prey = h.bubbles.best(easy);
    const b = this.prey;
    if (!b) {
      this.bored += dt;
      if (this.bored > 5) this.row = 0;
      cat.lookAt(null);
      cat.act.squash = damp(cat.act.squash, 1, 8, dt);
      return;
    }
    cat.lookAt(b.p);
    if (this.cool > 0) return;
    const dx = b.p.x - root.x;
    if (Math.abs(dx) > 0.62 && h.walking) return;
    if (Math.abs(dx) > 0.62) {
      h.walk(clamp(b.p.x - Math.sign(dx) * 0.2, h.roomX - 1.6, h.roomX + 1.6), clamp(root.z, 0, 0.7));
      return;
    }
    if (h.walking) h.walk(root.x, root.z);
    const got = () => {
      if (this.toy !== 'bubbles') return;
      const at = b.p.clone();
      if (h.bubbles.take(b)) this.caught(at);
      this.prey = null;
    };
    if (b.p.y < 1.85) {
      this.cool = 0.62;
      cat.play('pawReach');
      setTimeout(got, 240);
      return;
    }
    // up he goes
    cat.act.squash = damp(cat.act.squash, 0.86, 14, dt);
    cat.act.twist = Math.sin(t * 24) * 0.05;
    this.wiggle += dt;
    if (this.wiggle < 0.22) return;
    this.wiggle = 0;
    this.busyJump = true;
    cat.act.squash = 1;
    cat.act.twist = 0;
    sfx('blockPick', { pitch: 1.2 });
    const to = new THREE.Vector3(clamp(b.p.x, h.roomX - 1.6, h.roomX + 1.6), 0, root.z);
    void cat.jumpTo(to, clamp(b.p.y - 1.55, 0.35, 1.75), 0.58).then(() => {
      this.busyJump = false;
      this.cool = 0.16;
      sfx('homeBounce', { gain: 0.7 });
    });
    setTimeout(got, 270);
  }

  private growl(pitch = 1) {
    sfx('homeSqueak', { pitch: pitch * (0.62 + PLUSHES.findIndex((p) => p.id === this.foeId) * 0.07) });
  }

  /** the next boss falls out of the sky */
  private challenger() {
    const h = this.house;
    const all = this.plushes.length ? this.plushes : [PLUSHES[0].id];
    const next = all.filter((id) => id !== this.foeId);
    this.foeId = next.length ? next[Math.floor(Math.random() * next.length)] : all[0];
    if (this.foe) this.foe.visible = false;
    let o = this.ring.get(this.foeId);
    if (!o) {
      o = new THREE.Group();
      const m = h.rooms.factory.make(this.foeId, 0);
      m.scale.setScalar(usualScale(this.foeId) * 1.12);
      o.add(m);
      h.scene.add(o);
      this.ring.set(this.foeId, o);
    }
    this.foe = o;
    o.visible = true;
    o.rotation.set(0, -0.5, 0);
    this.lives = 5;
    this.down4 = this.whirl = 0;
    this.flat = 1;
    this.turn = 0.9;
    this.pos.set(h.roomX + (h.cat.root.position.x > h.roomX + 0.3 ? -1.25 : 1.25), 4.2, 1.35);
    this.vel.set(0, 0, 0);
    this.aim.copy(this.pos);
    this.growl(0.8);
  }

  /** The boss hops around the ring, Duddley pounces. After five hits he gives up. */
  private battle(dt: number, t: number) {
    const { house: h, pos, vel, aim, foe } = this;
    if (!foe) return;
    const { cat } = h;
    const root = cat.root.position;
    const beaten = this.down4 > 0;
    if (beaten) {
      this.down4 -= dt;
      if (Math.random() < dt * 5) h.bits.burst(W.set(pos.x + Math.sin(t * 5) * 0.4, 0.95, pos.z + Math.cos(t * 5) * 0.3), 1, ['#ffe39a', '#ffffff'], { size: 0.06, speed: 0.4, up: 0.5, max: 0.6 });
      if (this.down4 <= 0) {
        h.bits.burst(W.copy(pos).setY(0.5), 16, ['#ffffff', '#ffd0e2', '#e4d6ff'], { size: 0.08, speed: 2, up: 1.6, max: 0.7 });
        return this.challenger();
      }
    } else if (pos.y <= 0.001) {
      this.turn -= dt;
      // he sinks through his knees before every hop
      if (this.turn < 0.16) this.flat = damp(this.flat, 0.78, 22, dt);
      if (this.turn <= 0) {
        let x = aim.x;
        let z = aim.z;
        if (!this.held) {
          // never where the cat is
          for (let i = 0; i < 6; i++) {
            x = h.roomX + (Math.random() - 0.5) * 3.2;
            z = 0.5 + Math.random() * 1.6;
            if (Math.hypot(x - root.x, z - root.z) > 1.15) break;
          }
        }
        const far = Math.min(1, 1.5 / Math.max(0.01, Math.hypot(x - pos.x, z - pos.z)));
        vel.set(((x - pos.x) * far) / 0.5, 4, ((z - pos.z) * far) / 0.5);
        this.turn = this.held ? 0.3 : 0.55 + Math.random() * 0.6;
        this.flat = 1.16;
        sfx('homeKick', { pitch: 0.6, gain: 0.5, minGap: 120 });
      }
    }
    vel.y -= 16 * dt;
    const falling = pos.y > 0.05;
    pos.addScaledVector(vel, dt);
    if (pos.y <= 0) {
      pos.y = 0;
      vel.set(0, 0, 0);
      if (falling) {
        this.flat = 0.62;
        sfx('homeBounce', { gain: 0.8 });
        h.bits.burst(W.copy(pos).setY(0.06), 7, ['#ffffff', '#f3e3d0'], { size: 0.06, speed: 1.5, up: 0.7, max: 0.45 });
      }
    }
    pos.x = clamp(pos.x, h.roomX - 1.75, h.roomX + 1.75);
    pos.z = clamp(pos.z, 0, 2.3);
    this.flat = damp(this.flat, 1, 9, dt);
    foe.position.copy(pos);
    foe.scale.set(1 / Math.sqrt(this.flat), this.flat, 1 / Math.sqrt(this.flat));
    if (this.whirl > 0) this.whirl = Math.max(0, this.whirl - dt * 8.5);
    const look = clamp(Math.atan2(root.x - pos.x, root.z + 1.4 - pos.z), -1.1, 1.1);
    foe.rotation.y = damp(foe.rotation.y, beaten ? 0.3 : look, 7, dt);
    foe.children[0].rotation.y = this.whirl;
    foe.rotation.x = damp(foe.rotation.x, beaten ? -1.35 : 0, beaten ? 7 : 12, dt);
    if (beaten) foe.position.y = Math.max(0, -foe.rotation.x) * 0.2;
    foe.rotation.z = beaten ? 0 : Math.sin(t * 6) * 0.05;

    cat.lookAt(V.copy(pos).setY(pos.y + 0.55));
    if (this.busyJump || this.cool > 0 || beaten) return;
    const d = Math.hypot(pos.x - root.x, pos.z - 0.35 - root.z);
    if (d > 1.7) {
      this.wiggle = 0;
      cat.act.squash = damp(cat.act.squash, 1, 12, dt);
      cat.act.twist = 0;
      h.walk(clamp(pos.x - Math.sign(pos.x - root.x) * 0.9, h.roomX - 1.4, h.roomX + 1.4), clamp(pos.z - 0.4, -0.9, 1.7));
      return;
    }
    if (h.walking) h.walk(root.x, root.z);
    this.wiggle += dt;
    cat.act.squash = damp(cat.act.squash, 0.84, 14, dt);
    cat.act.twist = Math.sin(t * 27) * 0.08;
    if (this.wiggle < 0.42 || pos.y > 0.7) return;
    this.wiggle = 0;
    this.busyJump = true;
    cat.act.squash = 1;
    cat.act.twist = 0;
    const side = pos.x > root.x ? -1 : 1;
    const to = new THREE.Vector3(clamp(pos.x + vel.x * 0.3 + side * 0.42, h.roomX - 1.5, h.roomX + 1.5), 0, clamp(pos.z + vel.z * 0.3 - 0.35, -0.9, 1.7));
    sfx('pawSwipe');
    void cat.jumpTo(to, 0.75, 0.36).then(() => {
      this.busyJump = false;
      if (this.toy !== 'boss') return;
      this.cool = 0.7;
      sfx('homeBounce');
      if (Math.hypot(this.pos.x - to.x, this.pos.z - 0.35 - to.z) > 1.05 || this.down4 > 0) return this.miss();
      this.lives--;
      this.caught(this.pos.clone().setY(0.7));
      this.growl(this.lives ? 1.4 : 0.6);
      this.flat = 0.55;
      // he flies backwards
      this.vel.set(-side * 2.6, 3.6, 0.5);
      this.turn = 0.35;
      if (this.lives > 0) return;
      this.down4 = 2.6;
      h.bits.burst(W.copy(this.pos).setY(0.8), 26, ['#ffe39a', '#ff8fc4', '#ffffff', '#b9a2ff'], { size: 0.07, speed: 3, up: 3, max: 1 });
      cat.fx.burst('heart', 5);
      cat.play('victory');
      sfx('chime', { pitch: 5 });
      haptic('success');
      h.hooks.says(`${PLUSHES.find((p) => p.id === this.foeId)!.name.replace(' Plush', '')} gives up! Who is the boss now?`);
    });
  }

  /** The mouse runs by itself, away from the cat, or to where the finger is. */
  private mouse(dt: number, t: number) {
    const { house: h, pos, vel, aim } = this;
    const { cat } = h;
    const root = cat.root.position;
    const runs = this.spring > 0;
    if (runs) {
      this.spring -= dt;
      if (this.spring <= 0) {
        this.spring = 0;
        sfx('homeSqueak', { pitch: 0.7 });
      }
      this.turn -= dt;
      const away = Math.hypot(pos.x - root.x, pos.z - root.z);
      if (this.held) this.heading = Math.atan2(aim.x - pos.x, aim.z - pos.z);
      else if (away < 1.1) this.heading = Math.atan2(pos.x - root.x, pos.z - root.z) + Math.sin(t * 3) * 0.6;
      else if (this.turn <= 0) {
        this.turn = 0.5 + Math.random() * 0.8;
        this.heading += (Math.random() - 0.5) * 2.4;
      }
      const near = this.held ? Math.min(1, Math.hypot(aim.x - pos.x, aim.z - pos.z) * 2.2) : 1;
      const v = (2.1 + (away < 1.1 ? 0.7 : 0)) * near * Math.min(1, this.spring);
      vel.x = damp(vel.x, Math.sin(this.heading) * v, 6, dt);
      vel.z = damp(vel.z, Math.cos(this.heading) * v, 6, dt);
      const walk = Math.hypot(vel.x, vel.z);
      if (walk > 0.6) sfx('tick', { pitch: 1.5 + Math.sin(t * 9) * 0.2, gain: 0.5, minGap: 110 });
    } else {
      vel.x = damp(vel.x, 0, 7, dt);
      vel.z = damp(vel.z, 0, 7, dt);
    }
    vel.y -= 16 * dt;
    pos.addScaledVector(vel, dt);
    if (pos.y < 0) {
      pos.y = 0;
      vel.y = vel.y < -2 ? -vel.y * 0.35 : 0;
    }
    const x = clamp(pos.x, h.roomX - 1.8, h.roomX + 1.8);
    const z = clamp(pos.z, -1, 2.5);
    if (x !== pos.x || z !== pos.z) {
      pos.x = x;
      pos.z = z;
      this.heading = Math.atan2(h.roomX - x, 0.9 - z) + (Math.random() - 0.5) * 0.8;
      this.turn = 0.6;
    }
    this.wind.position.copy(pos);
    if (Math.hypot(vel.x, vel.z) > 0.15) {
      const to = Math.atan2(vel.x, vel.z);
      this.wind.rotation.y += Math.atan2(Math.sin(to - this.wind.rotation.y), Math.cos(to - this.wind.rotation.y)) * (1 - Math.exp(-14 * dt));
    }
    this.wind.rotation.x = pos.y > 0.02 ? this.wind.rotation.x + dt * 13 : damp(this.wind.rotation.x % (Math.PI * 2), 0, 14, dt);
    this.wind.rotation.z = runs && pos.y < 0.02 ? Math.sin(t * 34) * 0.045 : 0;
    cat.lookAt(V.copy(pos).setY(0.25));
    if (this.busyJump || this.cool > 0) return;
    const d = Math.hypot(pos.x - root.x, pos.z - 0.45 - root.z);
    if (!runs) {
      // broken? he gives it a careful push
      this.bored += dt;
      if (this.bored > 6) this.row = 0;
      cat.act.squash = damp(cat.act.squash, 1, 8, dt);
      cat.act.twist = 0;
      if (d > 1 && !h.walking) h.walk(h.inside(pos.x - 0.3, 1), clamp(pos.z - 0.6, -0.9, 1.7));
      else if (d < 1.1 && this.bored > 2.4) {
        this.bored = 0.6;
        this.cool = 1.6;
        cat.play('pawReach');
        vel.x += (Math.random() - 0.5) * 1.6;
        sfx('homeSqueak', { pitch: 0.85 });
      }
      return;
    }
    this.bored = 0;
    if (d > 1.25) {
      this.wiggle = 0;
      cat.act.squash = damp(cat.act.squash, 1, 12, dt);
      cat.act.twist = 0;
      h.walk(clamp(pos.x, h.roomX - 1.4, h.roomX + 1.4), clamp(pos.z - 0.5, -0.9, 1.8));
      return;
    }
    if (h.walking) h.walk(root.x, root.z);
    this.wiggle += dt;
    cat.act.squash = damp(cat.act.squash, 0.84, 14, dt);
    cat.act.twist = Math.sin(t * 27) * 0.08;
    if (this.wiggle < 0.3) return;
    this.wiggle = 0;
    this.busyJump = true;
    cat.act.squash = 1;
    cat.act.twist = 0;
    // he jumps to where it will be
    const to = new THREE.Vector3(clamp(pos.x + vel.x * 0.24, h.roomX - 1.5, h.roomX + 1.5), 0, clamp(pos.z + vel.z * 0.24 - 0.45, -0.9, 1.8));
    sfx('pawSwipe');
    void cat.jumpTo(to, 0.6, 0.34).then(() => {
      this.busyJump = false;
      if (this.toy !== 'mouse') return;
      this.cool = 0.75;
      sfx('homeBounce');
      if (Math.hypot(this.pos.x - to.x, this.pos.z - 0.45 - to.z) < 0.72) {
        this.caught(this.pos.clone().setY(0.3));
        sfx('homeSqueak', { pitch: 1.5 });
        // it flies through the air and runs on
        this.heading = Math.random() * 6.28;
        this.vel.set(Math.sin(this.heading) * 1.6, 4.6, Math.cos(this.heading) * 1.2);
        this.spring = Math.max(this.spring, 2.5);
      } else this.miss();
    });
  }

  private ball(dt: number, t: number) {
    const { house: h, pos, vel } = this;
    const { cat } = h;
    const root = cat.root.position;
    if (this.held) {
      W.copy(this.aim).sub(pos);
      pos.addScaledVector(W, 1 - Math.exp(-22 * dt));
      this.yarn.rotation.z -= W.x * 0.8;
      vel.set(0, 0, 0);
    } else {
      vel.y -= 14 * dt;
      pos.addScaledVector(vel, dt);
      if (pos.y < R) {
        pos.y = R;
        if (vel.y < -1.3 && t - this.bounceAt > 0.08) {
          this.bounceAt = t;
          sfx('homeBounce', { gain: clamp(-vel.y / 7, 0.2, 1) });
        }
        vel.y = Math.abs(vel.y) > 0.9 ? -vel.y * 0.52 : 0;
        const roll = Math.exp(-0.9 * dt);
        vel.x *= roll;
        vel.z *= roll;
      }
      const edge = h.inside(pos.x, 0.75);
      if (edge !== pos.x) {
        pos.x = edge;
        vel.x *= -0.72;
        sfx('homeBounce', { gain: 0.5, minGap: 120 });
      }
      if (pos.z < -1.5 || pos.z > 2.7) {
        pos.z = clamp(pos.z, -1.5, 2.7);
        vel.z *= -0.6;
      }
      // it rolls the way it goes
      this.yarn.rotation.z -= (vel.x * dt) / R;
      this.yarn.rotation.x += (vel.z * dt) / R;
    }
    this.yarn.position.copy(pos);
    cat.lookAt(pos);

    const speed = Math.hypot(vel.x, vel.z);
    if (this.held || h.walking) this.bored = 0;
    else this.bored += dt;
    if (this.held) {
      // ready to jump
      cat.act.squash = damp(cat.act.squash, 0.93, 8, dt);
      cat.act.twist = Math.sin(t * 13) * 0.05;
      return;
    }
    cat.act.squash = damp(cat.act.squash, 1, 10, dt);
    cat.act.twist = 0;
    if (this.cool > 0) return;
    const d = Math.hypot(pos.x - root.x, pos.z - 0.35 - root.z);
    if (d < 0.85 && pos.y < 1.7) {
      // his turn!
      cat.play('pawReach');
      this.caught(W.copy(pos));
      const back = this.row % 2 ? 1 : -1;
      vel.set((h.roomX + back * (0.5 + Math.random() * 0.8) - pos.x) * 1.5, 4.6 + Math.random() * 1.2, clamp((2.1 - pos.z) * 1.3, 0.4, 3.4));
      this.cool = 0.95;
      if (h.walking) h.walk(root.x, root.z);
      return;
    }
    // after it, as long as it moves; and when it lies still for a while he starts by himself
    if (speed > 0.5 || pos.y > 0.7 || this.bored > 3.4) h.walk(h.inside(pos.x, 1), clamp(pos.z - 0.45, -0.9, 1.7));
    if (this.bored > 9) this.row = 0;
  }

  private wand(dt: number, t: number) {
    const { house: h, pos, vel, aim } = this;
    const { cat } = h;
    if (!this.held) {
      aim.x = h.roomX + 1.0 + Math.sin(t * 0.8) * 0.2;
      aim.y = damp(aim.y, 2.35, 3, dt);
      aim.z = 1.6;
    }
    W.copy(aim).sub(pos).multiplyScalar(120);
    vel.addScaledVector(W, dt).multiplyScalar(Math.exp(-11 * dt));
    pos.addScaledVector(vel, dt);
    const { feather, string } = this;
    feather.position.copy(pos);
    feather.rotation.z = damp(feather.rotation.z, clamp(vel.x * 0.13, -1.1, 1.1), 10, dt);
    feather.rotation.y = Math.sin(t * 3) * 0.3;
    string.position.set(pos.x, pos.y + 0.12, pos.z);
    string.scale.y = 6;
    string.rotation.z = clamp(vel.x * 0.012, -0.12, 0.12);
    const speed = vel.length();
    if (speed > 3.2) sfx('homeJingle', { minGap: 220 });
    cat.lookAt(pos);
    if (this.busyJump) return;
    const root = cat.root.position;
    const dx = pos.x - root.x;
    // he goes and stands under it
    if (Math.abs(dx) > 1.0 && this.cool <= 0) {
      h.walk(clamp(pos.x - Math.sign(dx) * 0.35, h.roomX - 1.5, h.roomX + 1.5), root.z);
      return;
    }
    if (h.walking) return;
    cat.act.paw = damp(cat.act.paw, 0, 9, dt);
    if (pos.y > 2.05) {
      this.high += dt;
      cat.act.squash = damp(cat.act.squash, this.high > 0.35 ? 0.9 : 1, 8, dt);
      if (this.high > 0.7 && this.cool <= 0 && this.held) {
        this.high = 0;
        this.busyJump = true;
        cat.act.squash = 1;
        sfx('blockPick', { pitch: 1.2 });
        const up = clamp(pos.y - 1.75, 0.35, 1.7);
        const to = new THREE.Vector3(clamp(pos.x, h.roomX - 1.5, h.roomX + 1.5), 0, root.z);
        void cat.jumpTo(to, up, 0.62).then(() => {
          this.busyJump = false;
          sfx('homeBounce');
        });
        setTimeout(() => {
          if (this.toy !== 'feather') return;
          const top = cat.headInner.localToWorld(V.set(0, 0.7, 0.4));
          if (Math.hypot(top.x - this.pos.x, top.y - this.pos.y) < 1.0) {
            this.caught(this.pos.clone());
            this.vel.y -= 6;
          } else this.miss();
        }, 300);
        this.cool = 1.35;
      }
      return;
    }
    this.high = 0;
    cat.act.squash = damp(cat.act.squash, 1, 10, dt);
    // within reach of a paw
    const reach = Math.hypot(dx - 0.15, pos.y - 1.15);
    if (reach < 0.95 && this.cool <= 0 && this.held && (speed > 0.5 || reach < 0.6)) {
      cat.play('pawReach');
      this.cool = 0.85;
      setTimeout(() => {
        if (this.toy !== 'feather') return;
        const now = Math.hypot(this.pos.x - cat.root.position.x - 0.15, this.pos.y - 1.15);
        if (now < 0.85) {
          this.caught(this.pos.clone());
          this.vel.x += (Math.random() < 0.5 ? -1 : 1) * 9;
          this.vel.y += 4;
          cat.play('happy');
        } else this.miss();
      }, 330);
    }
  }

  private miss() {
    this.row = 0;
    sfx('pawSwipe');
    this.house.hooks.missed();
  }

  private laser(dt: number, t: number) {
    const { house: h, pos, aim } = this;
    const { cat } = h;
    pos.lerp(aim, 1 - Math.exp(-30 * dt));
    this.dot.position.set(pos.x, 0.03, pos.z);
    const mat = this.dot.material as THREE.MeshBasicMaterial;
    mat.opacity = damp(mat.opacity, this.held ? 1 : 0.35, 9, dt);
    this.dot.scale.setScalar(1 + Math.sin(t * 22) * 0.07);
    cat.lookAt(V.copy(pos).setY(0.1));
    if (this.busyJump || !this.held) {
      if (!this.held && !this.busyJump) cat.act.squash = damp(cat.act.squash, 1, 8, dt);
      return;
    }
    const root = cat.root.position;
    const dx = pos.x - root.x;
    const dz = pos.z - 0.5 - root.z;
    const d = Math.hypot(dx, dz);
    if (this.cool > 0) return;
    if (d > 1.15) {
      this.wiggle = 0;
      cat.act.squash = 1;
      cat.act.twist = 0;
      h.walk(h.inside(pos.x, 1), clamp(pos.z - 0.6, -1, 1.9));
      return;
    }
    // close enough: the famous wiggle, and then…
    if (h.walking) h.walk(root.x, root.z);
    this.wiggle += dt;
    cat.act.squash = damp(cat.act.squash, 0.84, 12, dt);
    cat.act.twist = Math.sin(t * 26) * 0.09;
    if (this.wiggle < 0.42) return;
    this.wiggle = 0;
    this.busyJump = true;
    cat.act.squash = 1;
    cat.act.twist = 0;
    const to = new THREE.Vector3(h.inside(pos.x, 1), 0, clamp(pos.z - 0.5, -1, 1.9));
    sfx('pawSwipe');
    void cat.jumpTo(to, 0.55, 0.34).then(() => {
      this.busyJump = false;
      if (this.toy !== 'laser') return;
      this.cool = 0.5;
      sfx('homeBounce');
      if (Math.hypot(this.pos.x - to.x, this.pos.z - 0.5 - to.z) < 0.62) this.caught(this.pos.clone().setY(0.25));
      else {
        this.miss();
        if (Math.random() < 0.4) cat.play('surprised');
      }
    });
  }

  /* ---------------- hide-and-seek ---------------- */

  private spotX(i: number) {
    return this.house.roomX + (i - 1) * BOX_X;
  }

  /** a new round: he picks a box and pulls the lid shut */
  private hideAway() {
    const h = this.house;
    const { cat } = h;
    this.state = 'hide';
    this.clock = 0;
    this.openAim = [1, 1, 1];
    const at = Math.floor(Math.random() * 3);
    this.inside = this.order[at];
    const x = this.spotX(at);
    setTimeout(() => {
      if (this.toy !== 'box') return;
      this.smallAim = 1;
      cat.tailGroup.visible = true;
    }, 240);
    const enter = () => {
      if (this.toy !== 'box') return;
      h.face(0);
      this.smallAim = SMALL;
      void cat.jumpTo(new THREE.Vector3(x, 0.05, BOX_Z - 0.06), 1.25, 0.55).then(() => {
        if (this.toy !== 'box') return;
        sfx('homeBoxIn');
        cat.tailGroup.visible = false;
        this.duck = 0;
        haptic('light');
        cat.play('happy');
        setTimeout(() => {
          if (this.toy !== 'box') return;
          this.clock = -1; // he ducks
        }, 700);
      });
    };
    h.walk(x, 2.0, enter);
  }

  private mix() {
    this.state = 'mix';
    this.swaps = 3 + Math.min(6, this.round);
    this.swap = null;
    this.clock = 0.25;
  }

  private choose(place: number) {
    const h = this.house;
    const { cat } = h;
    const right = this.order[place] === this.inside;
    const at = this.order.indexOf(this.inside);
    this.state = 'show';
    this.clock = 0;
    this.openAim[this.order[place]] = 1;
    sfx('boxOpen');
    haptic('medium');
    const appear = () => {
      if (this.toy !== 'box') return;
      this.openAim[this.inside] = 1;
      cat.root.visible = true;
      this.duck = -1.5;
      cat.root.position.set(this.spotX(at), this.duck, BOX_Z - 0.06);
      this.vel.y = 9.5;
      if (right) {
        this.round++;
        this.caught(V.set(this.spotX(at), 1.5, BOX_Z + 0.6).clone());
        cat.play('victory');
      } else {
        this.round = 0;
        cat.play('meow');
      }
    };
    if (right) appear();
    else {
      h.bits.burst(V.set(this.spotX(place), 1.1, BOX_Z), 10, ['#d9c3a3', '#efe0c8'], { size: 0.05, speed: 0.9, up: 1.4, g: 2, max: 0.9 });
      this.miss();
      setTimeout(appear, 650);
    }
    setTimeout(() => this.toy === 'box' && this.hideAway(), right ? 2300 : 2600);
  }

  private box(dt: number) {
    const h = this.house;
    const { cat } = h;
    if (Math.abs(this.small - this.smallAim) > 0.002) {
      this.small = damp(this.small, this.smallAim, 9, dt);
      cat.root.scale.setScalar(this.small);
    }
    // the boxes: falling in at the start, then changing places
    this.order.forEach((b, i) => {
      const g = this.boxes[b].group;
      const p = g.position;
      if (this.swap && (this.swap.a === i || this.swap.b === i)) return;
      p.x = damp(p.x, this.spotX(i), 18, dt);
      p.z = damp(p.z, BOX_Z, 18, dt);
      if (p.y > 0) {
        p.y = Math.max(0, p.y - dt * 7);
        if (p.y === 0) sfx('homeBoxIn', { minGap: 60 });
      }
    });
    this.boxes.forEach((b, i) => {
      const l = this.lids[i];
      l.up = damp(l.up, this.openAim[i], 9, dt);
      b.lid.position.set(0, 0.98 + l.up * 0.5, -l.up * 0.95);
      b.lid.rotation.x = -l.up * 1.25;
    });
    if (this.state === 'hide' && this.clock < 0) {
      // down he goes
      this.duck -= dt * 2.6;
      cat.root.position.y = 0.05 + this.duck;
      if (this.duck <= -1.5) {
        cat.root.visible = false;
        this.openAim = [0, 0, 0];
        sfx('homeSlide');
        this.mix();
        this.clock = 0.5;
      }
      return;
    }
    if (this.state === 'show' && cat.root.visible && this.duck < 0.0001 && !h.walking) {
      // up he pops, a little too high at first
      this.vel.y += (0.05 - cat.root.position.y) * 260 * dt;
      this.vel.y *= Math.exp(-9 * dt);
      cat.root.position.y += this.vel.y * dt;
      if (Math.abs(this.vel.y) < 0.05 && Math.abs(cat.root.position.y - 0.05) < 0.01) {
        cat.root.position.y = 0.05;
        this.duck = 1;
      }
    }
    if (this.state === 'pick') {
      // he cannot keep quite still in there
      const g = this.boxes[this.inside].group;
      this.clock += dt;
      const k = this.clock % 2.6;
      g.rotation.z = k < 0.3 && this.clock > 2.6 ? Math.sin(k * 40) * 0.035 : 0;
      return;
    }
    if (this.state !== 'mix') return;
    if (!this.swap) {
      this.clock -= dt;
      if (this.clock > 0) return;
      if (this.swaps-- <= 0) {
        this.state = 'pick';
        this.clock = 0;
        sfx('chime', { pitch: 1 });
        return;
      }
      const a = Math.floor(Math.random() * 3);
      const b = (a + 1 + Math.floor(Math.random() * 2)) % 3;
      this.swap = { a, b, u: 0, dur: Math.max(0.24, 0.56 - this.round * 0.05) };
      sfx('homeSlide', { pitch: 1 + this.round * 0.06 });
      return;
    }
    const s = this.swap;
    s.u = Math.min(1, s.u + dt / s.dur);
    const e = s.u * s.u * (3 - 2 * s.u);
    for (const [from, to, dir] of [
      [s.a, s.b, 1],
      [s.b, s.a, -1],
    ] as const) {
      const g = this.boxes[this.order[from]].group;
      g.position.x = lerp(this.spotX(from), this.spotX(to), e);
      g.position.z = BOX_Z + Math.sin(e * Math.PI) * 0.95 * dir;
      g.rotation.y = Math.sin(e * Math.PI) * 0.2 * dir;
    }
    if (s.u < 1) return;
    [this.order[s.a], this.order[s.b]] = [this.order[s.b], this.order[s.a]];
    this.swap = null;
    this.clock = 0.06;
  }

  stop() {
    this.hide();
    const h = this.house;
    h.frame();
    const p = h.cat.root.position;
    if (p.y > 0) p.y = 0;
  }

  dispose() {
    for (const o of [this.yarn, this.feather, this.string, this.dot, ...this.boxes.map((b) => b.group)]) {
      o.removeFromParent();
      o.traverse((c) => (c as THREE.Mesh).geometry?.dispose());
    }
    (this.string.material as THREE.Material).dispose();
    const d = this.dot.material as THREE.MeshBasicMaterial;
    d.map?.dispose();
    d.dispose();
  }
}
