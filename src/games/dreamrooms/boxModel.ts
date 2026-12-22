/** The cardboard moving box: body, four hinged flaps, tape and a little heart sticker. */
import * as THREE from 'three';
import { ModelBuilder, heartShape } from '../../three/builder';

export interface BoxModel {
  group: THREE.Group;
  body: THREE.Group;
  flaps: THREE.Object3D[];
  tape: THREE.Object3D;
  /** 0 = closed, 1 = fully open */
  setOpen(t: number): void;
}

const CARD = '#d9a86c';
const CARD_D = '#c48f52';
const CARD_L = '#e9bf86';

export function makeBox(): BoxModel {
  const group = new THREE.Group();
  group.name = 'box';
  const body = new THREE.Group();
  group.add(body);

  const b = new ModelBuilder();
  const S = 1;
  const H = 0.78;
  b.box(S, H, S, { y: H / 2, color: CARD_D, top: CARD, r: 0.03, finish: 'matte' });
  // inner shadow so the open box reads as hollow
  b.box(S - 0.08, 0.02, S - 0.08, { y: H - 0.005, color: '#7a5532', r: 0.005 });
  // printed details
  b.shape(heartShape(0.26), 0.01, { x: 0.16, y: H * 0.45, z: S / 2 + 0.004, color: '#f07aa5', finish: 'satin', bevel: 0 });
  b.box(0.36, 0.035, 0.008, { x: -0.18, y: H * 0.62, z: S / 2 + 0.004, color: '#9b6a3a', r: 0 });
  b.box(0.26, 0.035, 0.008, { x: -0.23, y: H * 0.52, z: S / 2 + 0.004, color: '#9b6a3a', r: 0 });
  // arrows on the side
  b.box(0.008, 0.2, 0.05, { x: S / 2 + 0.004, y: H * 0.55, z: -0.15, color: '#9b6a3a', r: 0 });
  b.box(0.008, 0.2, 0.05, { x: S / 2 + 0.004, y: H * 0.55, z: 0.05, color: '#9b6a3a', r: 0 });
  body.add(b.build('boxBody'));

  const flaps: THREE.Object3D[] = [];
  const mkFlap = (axis: 'x' | 'z', sign: number) => {
    const pivot = new THREE.Group();
    const fb = new ModelBuilder();
    const len = S / 2;
    if (axis === 'z') fb.box(S - 0.01, 0.025, len, { z: sign * len / 2, color: CARD_L, r: 0.008 });
    else fb.box(len, 0.025, S - 0.01, { x: sign * len / 2, color: CARD, r: 0.008 });
    const m = fb.build('flap');
    pivot.add(m);
    if (axis === 'z') pivot.position.set(0, H + 0.012, -sign * S / 2);
    else pivot.position.set(-sign * S / 2, H + 0.014, 0);
    pivot.userData = { axis, sign };
    body.add(pivot);
    flaps.push(pivot);
  };
  mkFlap('z', 1);
  mkFlap('z', -1);
  mkFlap('x', 1);
  mkFlap('x', -1);

  const tb = new ModelBuilder();
  tb.box(0.22, 0.012, S + 0.02, { y: H + 0.04, color: '#f3e3c0', r: 0.004, finish: 'satin' });
  tb.box(0.22, 0.2, 0.012, { y: H - 0.06, z: S / 2 + 0.006, color: '#f3e3c0', r: 0.004, finish: 'satin' });
  const tape = tb.build('tape');
  body.add(tape);

  const setOpen = (t: number) => {
    const e = 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
    flaps.forEach((f, i) => {
      const { axis, sign } = f.userData as { axis: 'x' | 'z'; sign: number };
      const ang = e * (i < 2 ? 2.2 : 2.0);
      if (axis === 'z') f.rotation.x = -sign * ang;
      else f.rotation.z = sign * ang;
    });
    tape.visible = t < 0.05;
  };
  setOpen(0);
  return { group, body, flaps, tape, setOpen };
}
