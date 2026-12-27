/**
 * Two showpieces out of the great clock (config/bigben.ts): a wall full of
 * wheels that turn each other, and Dudley's own Big Ben. That one tells the
 * real time, and its bell strikes when somebody taps it.
 */
import * as THREE from 'three';
import { ITEMS } from '../games/dreamrooms/items';
import { PI, item } from '../games/dreamrooms/items/outkit';
import type { ItemDef } from '../games/dreamrooms/itemTypes';
import { BELL_Y, BRASS, HALF, TOP_Y, bellBody, buildHands, paintFace, towerBody } from '../scenes/benTower';
import { ModelBuilder } from '../three/builder';
import { cogShape } from '../three/cog';
import { SoftMaterial } from '../three/softMaterial';

/** something that moves by itself: `tag` says how (Rooms.animate) */
function moving(g: THREE.Group, part: THREE.Group, tag: string, more: Record<string, number> = {}) {
  part.userData = { ...part.userData, tag, ...more };
  // (these do not belong to the batch of things that stand still)
  part.traverse((o) => (o as THREE.Mesh).isMesh && (o.userData.tag = 'turns'));
  g.add(part);
}

let face: THREE.CanvasTexture | null = null;
/** wide awake, with all its hours */
function faceTexture() {
  if (face) return face;
  const c = document.createElement('canvas');
  c.width = c.height = 384;
  paintFace(c.getContext('2d')!, 384, { at: 12, awake: true });
  face = new THREE.CanvasTexture(c);
  face.colorSpace = THREE.SRGBColorSpace;
  face.anisotropy = 4;
  return face;
}

/** the tower in radii of its face, and how big one of those is in the house */
const SHAFT = 3.1;
const FOOT = -HALF - 0.2 - SHAFT;
const K = 2.45 / (TOP_Y - FOOT);

const WALL: [x: number, y: number, R: number, teeth: number, turn: number, color: string, from?: number][] = [
  [-0.47, 0.71, 0.235, 14, 1, BRASS],
  [-0.075, 0.655, 0.185, 11, -1, '#b58cff', 0.1],
  [0.3, 0.735, 0.215, 13, 1, '#ff8fb8', 0.16],
  [-0.5, 0.29, 0.2, 12, -1, '#ff9e62', 0.13],
  [-0.12, 0.27, 0.195, 12, 1, BRASS, 0.05],
  [0.33, 0.32, 0.235, 14, -1, '#7fd0ff', 0.2],
];

const BEN_ITEMS: Record<string, ItemDef> = {
  bbCogs: item(
    'Wall of Cogs',
    'metal',
    [1.58, 1.11, 0.19],
    ['#4b2f8f', '#7a4a2c'],
    (b, c) => {
      const [w, h] = [1.5, 1.0];
      b.box(w, h, 0.05, { y: h / 2, z: 0.025, color: c, top: '#7a5fd0', r: 0.03, finish: 'satin' });
      for (const s of [-1, 1]) {
        b.box(w + 0.02, 0.07, 0.11, { y: h / 2 + s * (h / 2 - 0.02), z: 0.055, color: BRASS, r: 0.025, finish: 'metal' });
        b.box(0.07, h, 0.11, { x: s * (w / 2 - 0.02), y: h / 2, z: 0.055, color: BRASS, r: 0.025, finish: 'metal' });
        for (const q of [0, 1]) {
          b.sphere(0.06, { x: s * (w / 2 - 0.02), y: q * h + (q ? -0.02 : 0.02), z: 0.085, color: '#ffe39a', finish: 'metal', seg: 14 });
          b.sphere(0.026, { x: s * (w / 2 - 0.02), y: q * h + (q ? -0.02 : 0.02), z: 0.14, color: '#ff8fb8', finish: 'gloss', seg: 10 });
        }
      }
      // it looks out from between its wheels, with two ears over the edge
      for (const s of [-1, 1]) {
        b.cone(0.085, 0.13, { x: s * 0.17, y: h + 0.045, z: 0.06, rz: -s * 0.14, color: '#ffe39a', finish: 'metal', seg: 4, ry: PI / 4 });
        b.cone(0.045, 0.075, { x: s * 0.168, y: h + 0.03, z: 0.105, rz: -s * 0.14, color: '#ff8fb8', seg: 10 });
      }
      for (let i = 0; i < 26; i++) b.sphere(0.008, { x: -0.62 + ((i * 0.377) % 1.24), y: 0.12 + ((i * 0.233) % 0.76), z: 0.052, color: '#ffe9b0', finish: 'glow', tag: 'glow', seg: 6 });
      for (const [x, y, R] of WALL) b.cyl(R * 0.2, R * 0.24, 0.07, { x, y, z: 0.075, rx: PI / 2, color: '#6b4326', finish: 'satin', seg: 14 });
    },
    {
      mount: 'wall',
      glow: true,
      anim: 'spin',
      post: (g) => {
        for (const [i, [x, y, R, teeth, turn, color, from]] of WALL.entries()) {
          const b = new ModelBuilder(true);
          b.shape(cogShape(R, { teeth, tooth: 0.2, spokes: i % 2 ? 4 : 5, hole: 0.15 }), 0.036, { color, top: '#fff0c4', finish: i % 3 === 0 ? 'metal' : 'gloss', bevel: 0.006, curveSeg: 8 });
          b.torus(R * 0.62, 0.008, { z: 0.024, color: '#fff3cf', finish: 'metal', seg: 26 });
          b.sphere(R * 0.17, { z: 0.024, sz: 0.55, color: '#ffe39a', finish: 'metal', seg: 14 });
          b.sphere(R * 0.075, { z: 0.024 + R * 0.09, color: '#ff8fb8', finish: 'gloss', seg: 10 });
          const w = b.build('cog');
          w.position.set(x, y, i % 2 ? 0.118 : 0.112);
          w.rotation.z = from ?? 0;
          moving(g, w, 'cog', { k: (turn * 7.5) / teeth });
        }
      },
    },
  ),
  bbTower: item(
    'Big Ben of Our Own',
    'wood',
    [0.68, 2.56, 0.68],
    ['#e3b878'],
    (b) => {
      b.within(K, [0, -FOOT * K, 0], (m) => towerBody(m, { shaft: SHAFT, sides: 4, light: 'glow' }));
    },
    {
      glow: true,
      light: '#ffdf9a',
      anim: 'spin',
      post: (g) => {
        const y = -FOOT * K;
        const map = faceTexture();
        const skin = new SoftMaterial({ color: '#e9e4f2', map, emissive: new THREE.Color('#ffffff'), emissiveMap: map, emissiveIntensity: 0.32, rough: 0.8, rim: 0 });
        const disc = new THREE.CircleGeometry(K, 48);
        for (let f = 0; f < 4; f++) {
          const a = (f * PI) / 2;
          const out = (z: number): [number, number, number] => [Math.sin(a) * z * K, y, Math.cos(a) * z * K];
          const m = new THREE.Mesh(disc, skin);
          m.name = 'art';
          m.position.set(...out(HALF + 0.06));
          m.rotation.y = a;
          g.add(m);
          const { hour, minute } = buildHands();
          const nose = new ModelBuilder(true).sphere(0.075, { sz: 0.6, color: '#ff8fb8', finish: 'gloss', seg: 14 }).build('nose');
          for (const [part, z, tag] of [[hour, 0.1, 'hour'], [minute, 0.145, 'minute'], [nose, 0.18, 'nose']] as const) {
            part.scale.setScalar(K);
            part.position.set(...out(HALF + z));
            // (first the time, then the side of the tower)
            part.rotation.set(0, a, tag === 'hour' ? -0.9 : tag === 'minute' ? 0.9 : 0, 'YXZ');
            moving(g, part, tag);
          }
        }
        const bb = new ModelBuilder(true);
        bellBody(bb);
        const bell = bb.build('bell');
        bell.scale.setScalar(K);
        bell.position.set(0, y + BELL_Y * K, 0);
        moving(g, bell, 'bell');
      },
    },
  ),
};
Object.assign(ITEMS, BEN_ITEMS);
