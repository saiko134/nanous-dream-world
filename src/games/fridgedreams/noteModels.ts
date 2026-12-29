/** What a note of Dudley brings into the cabinet: his cushion, the golden shelf, and the star on everything it is about. */
import * as THREE from 'three';
import { ModelBuilder, starShape } from '../../three/builder';
import { CUSHION } from './notes';
import type { Bay } from './logic';
import { DEPTH } from './models';

const PINK = '#ff8fb8';
const GOLD = '#ffc93c';

/** his cushion: as wide as two cells, puffy, with a paw on it. It stands on y = 0. */
export function cushionModel(): THREE.Group {
  const b = new ModelBuilder(true);
  const w = CUSHION - 0.12;
  b.box(w, 0.3, 1.75, { y: 0.16, z: -0.98, color: PINK, top: '#ffb3cf', r: 0.15, seg: 5, finish: 'fabric' });
  b.box(w * 0.84, 0.2, 1.42, { y: 0.27, z: -0.98, color: '#ffc4da', top: '#ffd9e7', r: 0.1, seg: 4, finish: 'fabric' });
  // a braided edge and a bobble on every corner
  for (const s of [-1, 1]) {
    b.capsule(0.045, w - 0.3, { y: 0.15, z: -0.98 + s * 0.86, rz: Math.PI / 2, color: '#fff3d6', finish: 'satin' });
    b.capsule(0.045, 1.45, { x: (s * (w - 0.02)) / 2, y: 0.15, z: -0.98, rx: Math.PI / 2, color: '#fff3d6', finish: 'satin' });
    for (const q of [-1, 1]) b.sphere(0.1, { x: (s * (w - 0.05)) / 2, y: 0.15, z: -0.98 + q * 0.85, color: GOLD, finish: 'satin', seg: 12 });
  }
  // his paw, on the side you look at
  b.sphere(0.105, { y: 0.13, z: -0.1, sx: 1.25, sz: 0.34, color: '#fff', seg: 14 });
  for (const [x, y] of [[-0.15, 0.2], [-0.055, 0.255], [0.055, 0.255], [0.15, 0.2]]) b.sphere(0.045, { x, y, z: -0.11, sz: 0.5, color: '#fff', seg: 10 });
  return b.build('cushion');
}

/** a golden edge around one shelf, with a star on top */
export function goldenShelf(bay: Bay): THREE.Group {
  const b = new ModelBuilder(true);
  const { w, h } = bay;
  const t = 0.15;
  for (const s of [-1, 1]) {
    b.box(t, h + t, 0.13, { x: w / 2 + s * (w / 2 + 0.01), y: h / 2, z: 0.1, color: GOLD, top: '#ffe08a', r: 0.045, seg: 2, finish: 'metal' });
    b.box(w + t * 1.6, t, 0.13, { x: w / 2, y: h / 2 + s * (h / 2 + 0.01), z: 0.1, color: GOLD, top: '#ffe08a', r: 0.045, seg: 2, finish: 'metal' });
    for (const q of [0, 1]) b.sphere(0.1, { x: w / 2 + s * (w / 2 + 0.01), y: q * h, z: 0.13, color: '#ffe39a', finish: 'metal', seg: 14 });
  }
  const g = b.build('golden');
  g.traverse((o) => ((o as THREE.Mesh).castShadow = false));
  // the whole shelf glows, so it is not one of the golden cabinets' own edges
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#ffcf4a', transparent: true, opacity: 0.6, depthWrite: false }));
  glow.name = 'shine';
  glow.position.set(w / 2, h / 2, -DEPTH - 0.04);
  g.add(glow);
  const star = noteStar('#ff6f9f');
  star.name = 'star';
  star.scale.setScalar(0.74);
  star.position.set(w / 2, h, 0.3);
  g.add(star);
  g.position.set(bay.x, bay.y, 0);
  return g;
}

/** "this one!": a golden star on a round pin, one unit across */
export function noteStar(back = '#ff6f9f'): THREE.Group {
  const b = new ModelBuilder();
  b.cyl(0.5, 0.5, 0.1, { rx: Math.PI / 2, color: '#ffffff', seg: 28 });
  b.cyl(0.43, 0.43, 0.12, { rx: Math.PI / 2, color: back, seg: 28 });
  b.shape(starShape(0.35, 0.165), 0.06, { z: 0.06, color: '#ffd84a', bevel: 0.02 });
  const g = b.build('noteStar');
  g.traverse((o) => ((o as THREE.Mesh).castShadow = false));
  return g;
}
