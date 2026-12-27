/**
 * The Clockwork Wings, for everybody when Big Ben strikes six (config/bigben.ts):
 * feathers of brass and enamel on an arm full of rivets, wheels that turn each
 * other where they are fixed, and a key on his back that winds them up. They
 * move the way a clock does: a tick, and then rest.
 */
import * as THREE from 'three';
import type { AccessoryId } from '../../config/cosmetics';
import { cogShape } from '../../three/cog';
import type { Cat } from '../CatRig';
import { V, group, type AccessoryBuilder } from '../dress';
import { beadGeo, gold, lit, mesh, once, pack, quill } from '../parts';
import { gloss, metal, star5 } from './whiskerwick';

const P1 = new THREE.Quaternion();
const P2 = new THREE.Quaternion();
/** keeps something on his back pointing up */
function upright(cat: Cat, g: THREE.Object3D) {
  g.parent!.getWorldQuaternion(P1);
  g.quaternion.copy(P1.invert()).multiply(cat.root.getWorldQuaternion(P2));
}

/** one feather, pointing up from its root: a blade with a rounded tip */
const blade = (L: number, w: number) =>
  once(`ckBlade${L.toFixed(3)}-${w.toFixed(3)}`, () => {
    const s = new THREE.Shape();
    s.moveTo(-w * 0.18, 0);
    s.bezierCurveTo(-w * 0.62, L * 0.32, -w * 0.62, L * 0.78, -w * 0.08, L);
    s.bezierCurveTo(w * 0.5, L * 0.93, w * 0.6, L * 0.42, w * 0.18, 0);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.01, bevelSegments: 2, curveSegments: 12 });
  });
const cogGeo = (R: number, teeth: number, spokes: number, thick = 0.03) =>
  once(`ckCog${R}-${teeth}-${spokes}`, () => new THREE.ExtrudeGeometry(cogShape(R, { teeth, tooth: 0.21, spokes, hole: 0.18 }), { depth: thick, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -thick / 2));

const arm = (u: number): [number, number] => [0.03 + 0.66 * u, 0.02 + 0.5 * Math.sin(u * 1.8)];

const clockWings: AccessoryBuilder = (cat, parts) => {
  const brass = gold();
  const copper = metal('#e08a52', 0.26);
  const dark = metal('#7a4a2a', 0.36);
  const violet = gloss('#7a56e0', 0.16);
  const pearl = gloss('#fff1d6', 0.2);
  const rose = gloss('#ff7fb2', 0.14);
  const mount = group(cat.anchors.back, parts);

  const wings = ([1, -1] as const).map((s) => {
    const hinge = group(mount, parts, [0.13 * s, 0.17, -0.05]);
    const w = group(hinge, parts);
    w.scale.set(s, 1, 1);
    const still = group(w, parts);
    /* nine long feathers, a row of short ones over their roots */
    const fan = (n: number, long: number, short: number, wide: number, z: number, a0: number, a1: number, mats: THREE.Material[]) => {
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        const [x, y] = arm(1 - u * 0.92);
        const L = long + (short - long) * u ** 1.1;
        const a = a0 + (a1 - a0) * u;
        const f = group(still, parts, [x, y, z - i * 0.004], [0, 0, -a]);
        mesh(blade(L, wide * (1 - 0.2 * u)), mats[i % mats.length], f);
        // its shaft, with three rivets
        mesh(once('ckShaft', () => new THREE.CylinderGeometry(0.006, 0.011, 1, 8).translate(0, 0.5, 0)), dark, f, [0, 0, 0.026], [0, 0, 0], [1, L * 0.86, 1]);
        for (const k of [0.3, 0.55, 0.78]) mesh(beadGeo(), brass, f, [0, L * k, 0.028], [0, 0, 0], [0.017, 0.017, 0.01]);
      }
    };
    fan(9, 1.26, 0.5, 0.27, -0.02, 0.5, 2.3, [brass, violet, copper]);
    fan(8, 0.6, 0.28, 0.2, 0.03, 0.62, 2.35, [pearl, copper, brass]);
    /* the arm */
    mesh(once('ckArm', () => quill(Array.from({ length: 9 }, (_, i) => V(...arm(i / 8), 0)), 0.042, (u) => 1.1 - 0.5 * u, 40, 10)), dark, still, [0, 0, 0.08]);
    mesh(once('ckArm2', () => quill(Array.from({ length: 9 }, (_, i) => V(...arm(i / 8), 0)), 0.017, (u) => 1.1 - 0.4 * u, 40, 8)), brass, still, [0, 0.012, 0.114]);
    const [tx, ty] = arm(1);
    mesh(star5(), lit('#ffe6a0', 0.7), still, [tx, ty, 0.12], [0, 0, 0.3], [1.1, 1.1, 1]);
    pack(still);
    /* wheels that grip into each other along the arm */
    const wheels = ([[0.12, 0.12, 0.17, 12, 4, brass, 1, 0], [0.375, 0.28, 0.135, 10, 4, copper, -1, 0.16], [0.58, 0.44, 0.112, 8, 0, rose, 1, 0.1]] as const).map(([x, y, R, teeth, spokes, m, dir, from]) => {
      const g = group(w, parts, [x, y, 0.14], [0, 0, from]);
      mesh(cogGeo(R, teeth, spokes), m, g);
      mesh(beadGeo(), m === brass ? rose : brass, g, [0, 0, 0.018], [0, 0, 0], [R * 0.24, R * 0.24, 0.02]);
      return { g, speed: (dir * 9) / teeth };
    });
    return { hinge, s, wheels };
  });

  /* the key that winds it all up */
  const key = group(mount, parts, [0, 0.17, -0.1]);
  key.scale.setScalar(1.3);
  mesh(once('ckStem', () => new THREE.CylinderGeometry(0.026, 0.03, 0.2, 14).rotateX(Math.PI / 2)), dark, key, [0, 0, -0.08]);
  mesh(cogGeo(0.1, 10, 0, 0.03), brass, key, [0, 0, 0]);
  for (const s of [-1, 1]) mesh(once('ckBow', () => new THREE.TorusGeometry(0.082, 0.024, 10, 26)), brass, key, [s * 0.088, 0, -0.18], [0, 0, 0], [1, 0.82, 1]);
  mesh(beadGeo(), rose, key, [0, 0, -0.19], [0, 0, 0], [0.036, 0.036, 0.03]);
  pack(key);

  let turned = 0;
  return (t) => {
    upright(cat, mount);
    // a tick every second: a quick turn that shoots a little too far, and then rest
    const u = t % 1;
    const step = Math.floor(t) + (u < 0.3 ? 1 - Math.exp(-u * 16) * Math.cos(u * 26) : 1);
    turned = step * 0.36;
    // now and then they are wound up, and spread wide
    const c = t % 9;
    const go = c < 2.2 ? Math.sin((c / 2.2) * Math.PI) : 0;
    const beat = Math.sin(t * 1.4) * 0.05 + go * Math.sin(t * 11) * 0.24;
    for (const { hinge, s, wheels } of wings) {
      hinge.rotation.y = s * (0.3 - go * 0.12 + beat);
      hinge.rotation.z = s * (0.03 + beat * 0.25);
      for (const w of wheels) w.g.rotation.z = (turned + go * t * 0.2) * w.speed;
    }
    key.rotation.z = -turned * 1.4;
  };
};

export const CLOCKWEAR: Partial<Record<AccessoryId, AccessoryBuilder>> = { clockWings };
