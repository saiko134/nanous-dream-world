/** Four ways to play: a ball of yarn, a feather, a red dot, and hide-and-seek in cardboard boxes. */
import * as THREE from 'three';
import type { ToyId } from '../config/home';
import { haptic, sfx } from '../core/feedback';
import { clamp, damp, lerp } from '../core/util';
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
    this.feather.scale.setScalar(1.15);
    for (const o of [this.yarn, this.feather, this.string, this.dot, ...this.boxes.map((b) => b.group)]) {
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
    h.frame(toy === 'box' ? { y: 1.0, w: 4.4 } : toy === 'laser' ? { y: 1.0, w: 4.5 } : toy === 'ball' ? { y: 1.05, w: 4.5 } : { y: 1.35, w: 4.2 });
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
    for (const o of [this.yarn, this.feather, this.string, this.dot, ...this.boxes.map((b) => b.group)]) o.visible = false;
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
    } else if (this.toy === 'laser') {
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
    else if (this.toy === 'box') this.box(dt);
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
