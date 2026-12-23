/** Feeding: hold it in front of his mouth and he nibbles it out of your hand. */
import * as THREE from 'three';
import { FOOD_MAP, type FoodId } from '../config/home';
import { haptic, sfx } from '../core/feedback';
import { clamp, damp } from '../core/util';
import { FoodModel } from './food';
import type { Activity, Finger, House } from './house';

const SOUND = { crunch: 'homeCrunch', soft: 'homeSoft', lap: 'homeLap', ice: 'homeIce' } as const;
const V = new THREE.Vector3();
const HAND = 1.0;

type Mode = 'hand' | 'fly' | 'mouth' | 'fall' | 'floor';

export class Feeding implements Activity {
  private food: FoodModel | null = null;
  private mode: Mode = 'hand';
  private pos = new THREE.Vector3();
  private from = new THREE.Vector3();
  private aim = new THREE.Vector3();
  private vel = new THREE.Vector3();
  private u = 0;
  private bite = 0;
  private told = false;
  private nibbling = false;
  private size = 0;

  constructor(private house: House) {}

  /** what is in your hand (or in his mouth) now */
  get holding(): FoodId | null {
    return this.food?.id ?? null;
  }

  /** Takes it from the tray. `fly`: a tap, it goes there by itself. */
  take(id: FoodId, f: Finger, fly = false) {
    const h = this.house;
    if (this.food) {
      // he is still eating: that goes first
      if (this.nibbling || this.mode === 'mouth' || this.mode === 'floor') return false;
      this.drop();
    }
    h.begin('feed');
    this.food = new FoodModel(id);
    h.scene.add(this.food.group);
    h.at(f, h.cat.root.position.z + HAND, this.pos);
    this.aim.copy(this.pos);
    this.from.copy(this.pos);
    this.mode = fly ? 'fly' : 'hand';
    this.u = this.bite = this.size = 0;
    this.told = this.nibbling = false;
    sfx('blockPick', { minGap: 40 });
    haptic('light');
    return true;
  }

  down() {
    return false;
  }

  move(f: Finger, held: boolean) {
    if (!this.food || !held || this.mode !== 'hand') return;
    this.house.at(f, this.house.cat.root.position.z + HAND, this.aim);
  }

  /** the finger lets go */
  release(f: Finger): 'eaten' | 'back' | 'fell' {
    if (!this.food || this.mode !== 'hand') return 'eaten';
    const h = this.house;
    const far = V.copy(this.pos).sub(h.mouth(new THREE.Vector3())).setZ(0).length();
    if (h.full) {
      this.drop();
      return 'back';
    }
    if (this.food.eaten || far < 1.5) {
      this.mode = 'mouth';
      return 'eaten';
    }
    // back on the tray: nothing happened
    if (f.y > h.h - h.insets.bottom * 0.86) {
      this.drop();
      return 'back';
    }
    this.mode = 'fall';
    this.vel.set(0, 0.5, 0.2);
    this.pos.x = h.inside(this.pos.x, 1.1);
    return 'fell';
  }

  up() {
    /* the tray tells us (release) */
  }

  private drop() {
    if (!this.food) return;
    this.house.bits.burst(this.pos, 7, ['#ffffff', '#ffe39a'], { size: 0.03, max: 0.4 });
    this.food.dispose();
    this.food = null;
    this.calm();
  }

  private calm() {
    const { act } = this.house.cat;
    act.mouth = act.turn = act.pitch = act.ears = 0;
    act.squash = 1;
    this.nibbling = false;
  }

  update(dt: number) {
    const { house: h, food } = this;
    if (!food) return;
    const { cat } = h;
    const { act } = cat;
    const mouth = h.mouth(new THREE.Vector3());
    this.size = damp(this.size, 1, 16, dt);
    food.update(dt);
    if (this.mode === 'hand') {
      this.pos.lerp(this.aim, 1 - Math.exp(-24 * dt));
      const d = V.copy(this.pos).sub(mouth).setZ(0).length();
      const near = clamp(1 - (d - 0.55) / 1.5, 0, 1);
      cat.lookAt(this.pos);
      if (h.full) {
        // politely, but no
        act.turn = damp(act.turn, near * (this.pos.x > mouth.x ? -0.75 : 0.75), 8, dt);
        act.ears = near * 0.5;
        if (d < 0.95 && !this.told) {
          this.told = true;
          sfx('homeNope');
          haptic('medium');
          h.hooks.refused();
        }
      } else if (d < 0.66) this.nibble(dt, mouth);
      else {
        this.nibbling = false;
        act.mouth = damp(act.mouth, near * 0.95, 14, dt);
      }
    } else if (this.mode === 'fly') {
      this.u = Math.min(1, this.u + dt / 0.42);
      const u = this.u * this.u * (3 - 2 * this.u);
      this.pos.lerpVectors(this.from, V.copy(mouth).add(new THREE.Vector3(0, -0.1, 0.2)), u);
      this.pos.y += Math.sin(u * Math.PI) * 0.75;
      cat.lookAt(this.pos);
      act.mouth = damp(act.mouth, 0.9, 10, dt);
      if (this.u >= 1) {
        if (h.full) {
          sfx('homeNope');
          h.hooks.refused();
          this.drop();
          return;
        }
        this.mode = 'mouth';
      }
    } else if (this.mode === 'mouth') {
      this.pos.lerp(V.copy(mouth).add(new THREE.Vector3(0, -0.14, 0.16)), 1 - Math.exp(-14 * dt));
      this.nibble(dt, mouth);
    } else if (this.mode === 'fall') {
      this.vel.y -= 13 * dt;
      this.pos.addScaledVector(this.vel, dt);
      if (this.pos.y < 0.26) {
        this.pos.y = 0.26;
        if (this.vel.y < -1.4) sfx('homeBounce', { gain: Math.min(1, -this.vel.y / 6) });
        this.vel.y *= -0.38;
        if (Math.abs(this.vel.y) < 0.7) {
          this.mode = 'floor';
          h.walk(this.pos.x, Math.max(-0.4, this.pos.z - 1.05), () => {
            if (this.mode !== 'floor' || !this.food) return;
            cat.setPose('loaf', 0.25);
            this.mode = 'mouth';
          });
        }
      }
      cat.lookAt(this.pos);
    }
    food.group.position.copy(this.pos);
    // held up closer to you it is drawn a little bigger than on the tray
    food.group.scale.setScalar(this.size * 1.12);
  }

  /** bite by bite, as long as it is near enough */
  private nibble(dt: number, mouth: THREE.Vector3) {
    const { house: h, food } = this;
    if (!food) return;
    const { act } = h.cat;
    if (!this.nibbling) {
      this.nibbling = true;
      this.bite = 0.2;
    }
    this.bite += dt;
    const beat = this.bite / 0.36;
    act.mouth = 0.12 + Math.abs(Math.sin(beat * Math.PI)) * 0.6;
    act.squash = 1 + Math.sin(beat * Math.PI * 2) * 0.012;
    act.turn = act.ears = 0;
    if (this.mode === 'hand') this.pos.lerp(V.copy(mouth).setZ(this.pos.z), 1 - Math.exp(-5 * dt));
    if (this.bite < 0.36) return;
    this.bite = 0;
    const def = FOOD_MAP[food.id];
    const at = V.copy(mouth);
    at.z += 0.14;
    at.y -= 0.04;
    h.bits.burst(at, def.sound === 'lap' ? 4 : 8, [def.crumb, def.crumb, '#fff6e8'], { size: def.sound === 'lap' ? 0.03 : 0.036, max: 0.9, speed: 0.9, up: 1.1 });
    sfx(SOUND[def.sound], { pitch: 0.94 + food.eaten * 0.05 });
    haptic('soft');
    if (!food.bite()) return;
    // all gone
    const { id } = food;
    food.dispose();
    this.food = null;
    this.calm();
    h.cat.lookAt(null);
    h.cat.play(def.kind === 'treat' ? 'victory' : 'happy');
    h.cat.fx.burst('heart', 4);
    h.cat.fx.burst('sparkle', 6);
    sfx('homeYum');
    haptic('success');
    h.hooks.ate(id);
    if (h.cat.currentPose === 'loaf') setTimeout(() => !this.food && h.roomId === 'kitchen' && !h.asleep && h.home(), 900);
  }

  stop() {
    this.drop();
    this.house.cat.lookAt(null);
  }

  dispose() {
    this.food?.dispose();
    this.food = null;
  }
}
