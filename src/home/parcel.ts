/** The present a visitor leaves behind: it falls out of the air, bounces, and stands there with its bow. */
import * as THREE from 'three';
import { ModelBuilder, contactShadow, disposeObject } from '../three/builder';
import { haptic, sfx } from '../core/feedback';
import type { Bits } from './bits';

export const WRAPS: [paper: string, ribbon: string][] = [
  ['#ff7fae', '#fff3d6'],
  ['#7f8cff', '#ffd35e'],
  ['#57c9a6', '#ffffff'],
  ['#ffb84d', '#e2397f'],
];

export class Parcel {
  readonly group = new THREE.Group();
  private box: THREE.Group;
  private shadow = contactShadow(1.1, 0.9, 0.6);
  private v = 0;
  private y = 5.4;
  private squash = 0;
  private hits = 0;

  constructor(
    private bits: Bits,
    at: THREE.Vector3,
    wrap: number,
    private landed: () => void,
  ) {
    const [paper, ribbon] = WRAPS[wrap % WRAPS.length];
    const b = new ModelBuilder();
    b.box(0.74, 0.5, 0.6, { y: 0.25, color: paper, r: 0.04, finish: 'satin' });
    b.box(0.82, 0.13, 0.68, { y: 0.555, color: paper, r: 0.035, finish: 'satin' });
    b.box(0.13, 0.52, 0.615, { y: 0.25, color: ribbon, r: 0.01, finish: 'gloss' });
    b.box(0.755, 0.52, 0.13, { y: 0.25, color: ribbon, r: 0.01, finish: 'gloss' });
    b.box(0.13, 0.14, 0.695, { y: 0.557, color: ribbon, r: 0.01, finish: 'gloss' });
    b.box(0.835, 0.14, 0.13, { y: 0.557, color: ribbon, r: 0.01, finish: 'gloss' });
    // dots on the paper
    for (const [x, y] of [
      [-0.24, 0.36],
      [0.22, 0.4],
      [-0.2, 0.12],
      [0.26, 0.15],
    ] as const)
      b.sphere(0.035, { x, y, z: 0.3, sz: 0.2, color: '#ffffff', finish: 'gloss', seg: 10 });
    // the bow
    for (const s of [-1, 1]) {
      b.sphere(0.15, { x: s * 0.15, y: 0.72, sy: 0.72, sz: 0.5, rz: s * 0.45, color: ribbon, finish: 'gloss', seg: 16 });
      b.sphere(0.085, { x: s * 0.16, y: 0.72, z: 0.035, sy: 0.66, sz: 0.55, rz: s * 0.45, color: paper, finish: 'satin', seg: 12 });
    }
    b.sphere(0.075, { y: 0.69, z: 0.02, color: ribbon, finish: 'gloss', seg: 14 });
    this.box = b.build('parcel');
    this.box.traverse((o) => (o.castShadow = true));
    this.group.add(this.box, this.shadow);
    this.group.position.copy(at);
    this.box.rotation.y = -0.35;
    this.place();
  }
  private place() {
    this.box.position.y = this.y;
    const s = this.squash;
    this.box.scale.set(1 + s * 0.5, 1 - s, 1 + s * 0.5);
    const near = 1 - Math.min(1, this.y / 5);
    this.shadow.scale.setScalar(0.5 + near * 0.5);
    this.shadow.position.y = 0.012;
  }
  update(dt: number) {
    this.squash += (0 - this.squash) * Math.min(1, dt * 11);
    if (this.hits < 3) {
      this.v -= 15 * dt;
      this.y += this.v * dt;
      this.box.rotation.y += dt * (this.hits ? 0.4 : 1.7);
      if (this.y <= 0) {
        this.y = 0;
        this.hits++;
        const hard = Math.min(1, -this.v / 12);
        this.v *= -0.36;
        this.squash = 0.34 * hard;
        sfx('homeBoing', { pitch: 0.8 + this.hits * 0.16, gain: 0.4 + hard * 0.6 });
        haptic(this.hits === 1 ? 'medium' : 'light');
        this.bits.burst(this.group.position.clone().setY(0.15), 8 + Math.round(hard * 18), ['#ffffff', '#ffe39a', '#ffb3d3', '#b9e4ff'], { size: 0.05, speed: 2.4 * hard + 0.6, up: 2.4, max: 1 });
        if (this.hits === 1) this.landed();
        if (this.hits === 3) this.v = 0;
      }
    }
    this.place();
  }
  dispose() {
    this.group.removeFromParent();
    disposeObject(this.group);
  }
}
