/**
 * Bath time, in the order it goes at home: soap him in, rinse him off, let him
 * shake himself (watch out!) and rub him dry. The right thing is always in
 * your hand already; you only have to rub.
 */
import * as THREE from 'three';
import { finishMaterial } from '../three/builder';
import { FURN_MAP } from '../config/furniture';
import { haptic, sfx } from '../core/feedback';
import { clamp, damp, mulberry32 } from '../core/util';
import type { CatLook } from '../cat/CatRig';
import type { Wipe } from './coat';
import type { Activity, Finger, House } from './house';
import { TUB, makeShower, makeSponge, makeTowel, makeWater } from './props';
import { footOf, growth, reach, sitSpot } from './body';
import { STEP } from './rooms';

const V = new THREE.Vector3();
const M = new THREE.Matrix4();
const STEPS: Wipe[] = ['soap', 'rinse', 'towel'];
const ISLES = 46;
/** is there anything to take off? */
const dressed = (l: CatLook) => l.skin !== 'original' || Object.entries(l.accessories ?? {}).some(([k, v]) => k !== 'style' && v);

export class Washing implements Activity {
  /** 0 soap · 1 shower · 2 towel; -1: not washing */
  step = -1;
  /** his clothes are hanging over a chair */
  bare = false;
  private tools: THREE.Group[];
  private water = makeWater();
  private isles: THREE.InstancedMesh;
  private isle: { a: number; r: number; s: number }[] = [];
  private level = 0;
  private suds = 0;
  private ready = false;
  private held = false;
  private pos = new THREE.Vector3();
  private aim = new THREE.Vector3();
  private last = { x: 0, y: 0 };
  private tilt = 0;
  private part = 0;
  private spray = 0;
  private shake = 0;
  private puff = 0;
  private kiss = 0;
  /** where the bathtub stands, and how big it is */
  private center = new THREE.Vector3(2 * STEP, 0, 0);
  private g = 1;

  constructor(private house: House) {
    this.tools = [makeSponge(), makeShower(), makeTowel()];
    for (const t of this.tools) {
      t.visible = false;
      t.scale.setScalar(1.25);
      house.scene.add(t);
    }
    this.water.mesh.visible = false;
    house.scene.add(this.water.mesh);
    // floating islands of foam
    this.isles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7), finishMaterial('satin').clone(), ISLES);
    (this.isles.material as THREE.MeshLambertMaterial).vertexColors = false;
    (this.isles.material as THREE.MeshLambertMaterial).needsUpdate = true;
    this.isles.visible = false;
    this.isles.frustumCulled = false;
    const rand = mulberry32(31);
    for (let i = 0; i < ISLES; i++) this.isle.push({ a: rand() * Math.PI * 2, r: 0.7 + rand() * 0.34, s: 0.1 + rand() * 0.13 });
    house.scene.add(this.isles);
  }

  get active() {
    return this.step >= 0;
  }

  /** Runs the bath; he hops in by himself. */
  start() {
    const h = this.house;
    if (this.active) return;
    const tub = h.rooms.find(2, (t) => !!FURN_MAP[t.id].tub);
    if (!tub) return;
    h.begin('wash');
    this.center.set(2 * STEP + tub.t.x, 0, tub.t.z);
    this.g = growth(tub.t.s);
    this.water.mesh.position.set(this.center.x, 0, this.center.z);
    this.water.mesh.scale.setScalar(this.g);
    // nothing in front of the tub: there will be a lot of splashing
    const { t } = tub;
    h.rooms.aside((o) => {
      if (o.r !== 2 || o.n === t.n || o.y > 0.02) return false;
      const f = footOf(o);
      const [rx, rz] = reach(f);
      return f.z + rz > t.z + 0.35 && Math.abs(f.x - t.x) - rx < 1.9;
    });
    this.step = 0;
    this.part = 0;
    this.ready = false;
    this.water.mesh.visible = true;
    this.level = 0;
    sfx('homeSplash', { gain: 0.6 });
    h.frame({ x: this.center.x - 0.05, y: 1.42, w: 3.5, tall: 2.95 });
    const { cat } = h;
    // the outfit comes off first
    this.bare = true;
    if (dressed(h.look)) {
      // (his eyes, ears and tail are his own: those stay on)
      cat.setLook({ skin: 'original', accessories: { style: h.look.accessories?.style } });
      cat.fx.burst('sparkle', 12);
      sfx('equip');
    }
    const [px, pz] = sitSpot(2, [tub.t.x - 1.25, tub.t.z + 1.35 * this.g], h.rooms.standing);
    h.walk(2 * STEP + px, pz, () => {
      if (!this.active) return;
      h.face(0);
      void cat.jumpTo(new THREE.Vector3(this.center.x, (TUB.floor + 0.06) * this.g, this.center.z - 0.02), 0.85, 0.5).then(() => {
        if (!this.active) return;
        cat.play('surprised');
        this.splash(1);
        this.ready = true;
        h.hooks.washing(0, 0);
        const p = h.toScreen(this.rest(V));
        this.last = p;
        this.pos.copy(this.rest(V));
        this.aim.copy(this.pos);
      });
    });
  }

  private splash(k: number) {
    const h = this.house;
    sfx('homeSplash', { gain: k });
    haptic('medium');
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      h.bits.burst(V.set(this.center.x + Math.cos(a) * 0.7, TUB.h * this.g + 0.1, this.center.z + Math.sin(a) * 0.5 + 0.3), Math.round(9 * k), ['#bfe9ff', '#e6f7ff', '#8fd0f2'], {
        size: 0.045,
        speed: 1.6,
        up: 3.2,
        max: 0.9,
      });
    }
  }

  /** where the tool waits for a hand */
  private rest(out: THREE.Vector3) {
    return out.set(this.center.x + 1.12, this.step === 1 ? 2.35 : 1.75, this.center.z + 1.05);
  }

  down(f: Finger) {
    if (!this.active) return false;
    if (!this.ready) return true;
    this.held = true;
    this.last = { x: f.x, y: f.y };
    this.move(f, true);
    return true;
  }

  move(f: Finger, held: boolean) {
    if (!held || !this.ready) return;
    const h = this.house;
    h.at(f, this.center.z + 1.02, this.aim);
    if (this.step === 1) this.aim.y += 0.42;
    const dx = f.x - this.last.x;
    const dy = f.y - this.last.y;
    const dist = Math.hypot(dx, dy);
    this.last = { x: f.x, y: f.y };
    this.tilt = clamp(dx / 26, -0.5, 0.5);
    if (this.step === 1 || !dist || !this.held) return;
    h.coat.project(h.camera, h.w, h.h);
    const done = h.coat.wipe(STEPS[this.step], f.x, f.y, h.ppu * 0.52, (dist / h.ppu) * (this.step ? 0.62 : 0.66));
    if (!done) return;
    if (this.step === 0) {
      sfx('homeScrub', { minGap: 120 });
      const p = h.at(f, this.center.z + 0.75, V);
      if (Math.random() < 0.3) h.bubbles.add(p);
      if (Math.random() < 0.4) h.bits.burst(p, 1, ['#ffffff'], { size: 0.05, max: 0.7, speed: 0.8, up: 1.2, g: 4 });
    } else sfx('homeRub', { minGap: 130 });
    this.enjoy();
  }

  /** being rubbed is nice */
  private enjoy() {
    const { cat } = this.house;
    this.kiss += 1;
    cat.act.joy = 1;
    cat.act.tail = 0.5;
    if (this.kiss % 46 === 0) {
      cat.fx.burst('heart', 1);
      sfx('purr', { minGap: 2400 });
    }
  }

  up() {
    this.held = false;
    this.spray = 0;
  }

  update(dt: number, t: number) {
    const h = this.house;
    const { cat, coat } = h;
    const { act } = cat;
    const fill = this.active ? 1 : 0;
    this.level = damp(this.level, fill, this.active ? 1.8 : 3, dt);
    this.water.update(t);
    this.water.mesh.position.y = (0.2 + (this.water.mesh.position.y - 0.2) * this.level) * this.g;
    if (!this.active) return;

    // the tool follows the hand, or bobs beside the tub until there is one
    const tool = this.tools[this.step];
    for (const x of this.tools) x.visible = x === tool && this.ready && this.shake <= 0 && this.puff <= 0;
    if (!this.held) {
      this.rest(this.aim);
      this.aim.y += Math.sin(t * 2.4) * 0.06;
      this.tilt = damp(this.tilt, 0, 6, dt);
    }
    this.pos.lerp(this.aim, 1 - Math.exp(-(this.held ? 26 : 7) * dt));
    tool.position.copy(this.pos);
    tool.rotation.set(this.step === 1 ? 0.12 : 0.5, 0, damp(tool.rotation.z, -this.tilt, 12, dt));

    // faces while it happens
    act.joy = this.held && this.step !== 1 ? act.joy : damp(act.joy, 0, 6, dt);
    act.tail = damp(act.tail, 0, 2, dt);
    if (this.step === 1 && this.held && this.ready) {
      const at = h.toScreen(V.copy(this.pos).setY(this.pos.y - 0.1));
      coat.project(h.camera, h.w, h.h);
      const got = coat.wipe('rinse', at.x, at.y, h.ppu * 0.62, dt * 2.3);
      act.shut = damp(act.shut, 0.92, 9, dt);
      act.ears = damp(act.ears, 0.75, 6, dt);
      this.spray -= dt;
      if (this.spray <= 0) {
        this.spray = 0.4;
        sfx('homeShower');
        if (got) haptic('soft');
      }
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * 0.27;
        h.bits.add(
          V.set(this.pos.x + Math.cos(a) * r, this.pos.y - 0.08, this.pos.z - 0.35 + Math.sin(a) * r),
          new THREE.Vector3((Math.random() - 0.5) * 0.25, -5.2, -0.5),
          i % 2 ? '#bfe9ff' : '#e9f8ff',
          { size: 0.019, long: 5, max: 0.36, g: 5, floor: TUB.water },
        );
      }
    } else if (this.shake <= 0) {
      act.shut = damp(act.shut, 0, 9, dt);
      act.ears = damp(act.ears, 0, 6, dt);
    }

    // suds on the water come with the soap and go with the shower
    this.suds = damp(this.suds, this.step === 0 ? coat.mean('foam') : this.step === 1 ? 0.35 + coat.mean('foam') * 0.65 : 0.22, 2.4, dt);
    this.isles.visible = this.suds > 0.03;
    if (this.isles.visible) {
      this.isle.forEach((p, i) => {
        const k = clamp(this.suds * 1.5 - (i / ISLES) * 0.5, 0, 1) * p.s * this.g;
        const a = p.a + Math.sin(t * 0.25 + i) * 0.12;
        this.isles.setMatrixAt(
          i,
          M.makeScale(k, k * 0.7, k).setPosition(
            this.center.x + Math.cos(a) * p.r * this.g,
            this.water.mesh.position.y + 0.02 + Math.sin(t * 1.7 + i) * 0.01,
            this.center.z + Math.sin(a) * p.r * this.g,
          ),
        );
      });
      this.isles.instanceMatrix.needsUpdate = true;
    }

    // how far along?
    if (this.ready && this.shake <= 0 && this.puff <= 0) {
      const foam = coat.mean('foam');
      const wet = coat.mean('wet');
      const part = this.step === 0 ? foam / 0.88 : this.step === 1 ? 1 - Math.max(0, foam - 0.05) / 0.95 : 1 - Math.max(0, wet - 0.1) / 0.9;
      if (Math.abs(part - this.part) > 0.012 || part >= 1) {
        this.part = clamp(part, 0, 1);
        h.hooks.washing(this.step as 0 | 1 | 2, this.part);
      }
      if (part >= 1) this.next();
    }

    if (this.shake > 0) this.shaking(dt, t);
    if (this.puff > 0) this.fluffing(dt);
  }

  private next() {
    const h = this.house;
    h.coat.finish(STEPS[this.step]);
    this.part = 0;
    haptic('success');
    sfx('homeTask');
    h.cat.fx.burst('sparkle', 8);
    if (this.step === 0) {
      this.step = 1;
      this.pos.copy(this.rest(V)).setY(3.4);
      h.hooks.washing(1, 0);
      for (let i = 0; i < 6; i++) h.bubbles.add(V.set(this.center.x + (Math.random() - 0.5) * 1.8, 1 + Math.random(), this.center.z + 0.9));
    } else if (this.step === 1) {
      this.held = false;
      this.shake = 0.95;
      sfx('homeShake', { delay: 0.12 });
    } else {
      this.held = false;
      this.puff = 1.5;
      sfx('homeClean');
      h.hooks.washing(2, 1);
    }
  }

  /** wet cat: from his nose to the tip of his tail, and everything around him */
  private shaking(dt: number, t: number) {
    const { cat, bits } = this.house;
    this.shake -= dt;
    const u = clamp(1 - this.shake / 0.95, 0, 1);
    const k = Math.sin(u * Math.PI);
    cat.act.twist = Math.sin(t * 46) * 0.36 * k;
    cat.act.roll = Math.sin(t * 46 + 1) * 0.3 * k;
    cat.act.shut = 1;
    cat.act.ears = 0.6;
    for (let i = 0; i < 3; i++) {
      const a = Math.random() * Math.PI * 2;
      bits.add(
        V.set(this.center.x + Math.cos(a) * 0.55, 1 + Math.random() * 1.1, this.center.z + 0.4),
        new THREE.Vector3(Math.cos(a) * 3.4, 1 + Math.random() * 2, 0.6 + Math.random() * 1.4),
        i % 2 ? '#c9ecff' : '#8fd0f2',
        { size: 0.04, max: 0.7 },
      );
    }
    if (this.shake > 0) return;
    cat.act.twist = cat.act.roll = cat.act.shut = cat.act.ears = 0;
    this.step = 2;
    this.pos.copy(this.rest(V)).setY(3.2);
    this.house.hooks.washing(2, 0);
  }

  /** dry again: twice the cat for a moment, then his clothes and out he goes */
  private fluffing(dt: number) {
    const h = this.house;
    const { cat } = h;
    const before = this.puff;
    this.puff -= dt;
    const u = 1.5 - this.puff;
    cat.act.squash = 1 + Math.exp(-u * 3.2) * Math.sin(u * 13) * 0.16;
    cat.act.joy = 1;
    cat.act.tail = 1;
    if (before === 1.5) {
      h.bits.burst(V.set(this.center.x, 1.5, this.center.z + 0.7), 22, ['#ffffff', '#ffd6e6', '#fff1b8', '#cfeeff'], { size: 0.045, speed: 2.6, up: 3, g: 4, max: 1.1 });
      cat.fx.burst('sparkle', 18);
      cat.fx.burst('heart', 4);
    }
    if (this.puff > 0) return;
    cat.act.squash = 1;
    cat.act.joy = cat.act.tail = 0;
    this.dress();
    this.over();
    this.splash(0.5);
    h.frame();
    h.begin(null);
    h.home(() => cat.play('victory'));
    h.hooks.washed();
  }

  private dress() {
    if (!this.bare) return;
    this.bare = false;
    const { cat, look } = this.house;
    if (dressed(look)) {
      cat.setLook(look);
      cat.fx.burst('sparkle', 12);
    }
  }

  private over() {
    this.step = -1;
    this.ready = this.held = false;
    this.shake = this.puff = 0;
    this.suds = 0;
    this.isles.visible = false;
    this.water.mesh.visible = false;
    for (const t of this.tools) t.visible = false;
  }

  /** He was called away in the middle of it. */
  stop() {
    if (!this.active) return;
    const { act } = this.house.cat;
    act.joy = act.tail = act.shut = act.ears = act.twist = act.roll = 0;
    act.squash = 1;
    this.house.coat.clear();
    this.dress();
    this.over();
  }

  dispose() {
    this.isles.geometry.dispose();
    (this.isles.material as THREE.Material).dispose();
    this.isles.dispose();
    for (const o of [...this.tools, this.water.mesh]) {
      o.removeFromParent();
      o.traverse((c) => (c as THREE.Mesh).geometry?.dispose());
    }
    (this.water.mesh.material as THREE.Material).dispose();
  }
}
