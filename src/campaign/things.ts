/** Small things from the story, to hold in your hand: each one is a picture of a model. */
import * as THREE from 'three';
import { photo, type Sprite } from '../art/models';
import { TAU, bowl, chest, fish, folded, heart, lantern, ropeCoil, shell, v, type B } from './kit';
import { thing } from './sets';

const ball = (c: string, c2: string) => (b: B) => {
  b.sphere(0.5, { color: c, finish: 'gloss', seg: 30 });
  b.torus(0.5, 0.06, { ry: 0.6, color: c2 });
  b.torus(0.5, 0.06, { rx: 1.3, color: c2 });
};
const glass = (c: string, n: number, h = 1) => (b: B) => {
  const r = 0.44;
  b.cyl(r, r * 0.86, h, { color: c, finish: 'glass', seg: n });
  b.cyl(r * 0.72, r * 0.7, h * 0.9, { y: 0.04, color: c, finish: 'gloss', seg: n });
};
const MAKE: Record<string, (b: B) => void> = {
  touw: (b) => ropeCoil(b, [0, 0, 0], 0.8, 3),
  touwlang: (b) => { for (const s of [-0.13, 0.13]) b.capsule(0.13, 2.1, { y: s, rz: Math.PI / 2, color: '#d9b57c', finish: 'fabric' }); for (let i = -4; i <= 4; i++) b.torus(0.22, 0.05, { x: i * 0.22, sy: 1.25, ry: Math.PI / 2, color: '#a87a42', finish: 'fabric' }); for (let i = 0; i < 4; i++) b.capsule(0.03, 0.3, { x: 1.3, y: -0.15 + i * 0.1, rz: Math.PI / 2 + (i - 1.5) * 0.2, color: '#e8cb96' }); },
  blikje: (b) => { b.cyl(0.5, 0.5, 0.42, { color: '#e9f4ee', finish: 'metal', seg: 36 }); b.cyl(0.53, 0.53, 0.16, { y: 0.2, color: '#3a9a78', top: '#62c69e', finish: 'metal', seg: 36 }); b.sphere(0.2, { y: 0.3, sy: 0.3, color: '#ffffff', finish: 'gloss' }); for (let i = 0; i < 3; i++) b.capsule(0.03, 0.26, { y: 0.36, ry: (i * Math.PI) / 3, rz: Math.PI / 2, color: '#3a9a78' }); },
  graat: (b) => { b.capsule(0.06, 2, { rz: Math.PI / 2, color: '#fff8e6', finish: 'gloss' }); for (let i = 0; i < 6; i++) for (const s of [1, -1]) b.capsule(0.045, 0.52 - i * 0.055, { x: 0.42 - i * 0.24, y: 0.25 * s * (1 - i * 0.09), rz: 0.5 * s, color: '#fff3d6', finish: 'gloss' }); b.sphere(0.34, { x: 0.98, sx: 1.1, sz: 0.5, color: '#fff8e6', finish: 'gloss' }); b.sphere(0.08, { x: 1.04, y: 0.1, z: 0.16, color: '#3a2c50' }); for (const s of [1, -1]) b.capsule(0.06, 0.4, { x: -1.12, y: 0.16 * s, rz: -0.9 * s, color: '#fff3d6', finish: 'gloss' }); },
  karton: (b) => { b.box(1.7, 1.6, 0.1, { color: '#c49a68', top: '#d9b482', r: 0.03, rz: 0.03 }); b.box(1.2, 0.14, 0.02, { y: 0.3, z: 0.07, color: '#5a3a24' }); b.box(0.9, 0.14, 0.02, { x: -0.12, y: 0, z: 0.07, color: '#5a3a24' }); b.box(1.05, 0.14, 0.02, { x: 0.02, y: -0.3, z: 0.07, color: '#5a3a24' }); b.cyl(0.07, 0.07, 0.12, { x: 0, y: 0.66, rx: Math.PI / 2, color: '#3a2618' }); },
  nummer: (b) => { b.cyl(0.55, 0.55, 0.18, { rx: Math.PI / 2, color: '#b5814e', top: '#d4a06c', seg: 34 }); b.torus(0.5, 0.05, { z: 0.09, color: '#8a5a30' }); const c = { z: 0.13, color: '#fff3d6' } as const; b.box(0.38, 0.09, 0.07, { y: 0.28, ...c }); b.box(0.09, 0.28, 0.07, { x: -0.15, y: 0.16, ...c }); b.torus(0.17, 0.05, { x: 0.01, y: -0.11, rz: -2.2, arc: 4.4, ...c }); },
  draadje: (b) => { b.tube([v(-0.2, 1, 0), v(0.25, 0.6, 0.1), v(-0.28, 0.2, 0), v(0.28, -0.2, 0.1), v(-0.25, -0.6, 0), v(0.16, -1, 0)], 0.08, { color: '#ff8fbc', finish: 'fabric' }); },
  kop: (b) => { b.sphere(0.46, { x: -0.05, sz: 0.55, sx: 1.05, color: '#7fa8c8', top: '#a8cbe2', finish: 'satin' }); b.cyl(0.4, 0.4, 0.06, { x: -0.36, rz: Math.PI / 2, sx: 1, sz: 0.55, color: '#f2a8a0' }); b.sphere(0.13, { x: 0.12, y: 0.13, z: 0.2, color: '#ffffff', finish: 'gloss' }); b.sphere(0.065, { x: 0.14, y: 0.13, z: 0.3, color: '#22203a', finish: 'gloss' }); b.capsule(0.03, 0.2, { x: 0.33, y: -0.12, z: 0.12, rz: 1.2, color: '#4f7ca4' }); },
  staart: (b) => { b.sphere(0.3, { x: 0.14, sz: 0.5, sx: 1.2, color: '#8fb3cf', finish: 'satin' }); for (const s of [1, -1]) b.cone(0.24, 0.56, { x: -0.3, y: 0.2 * s, rz: Math.PI / 2 + 0.75 * s, sz: 0.3, color: '#6f97ba' }); b.cyl(0.2, 0.2, 0.05, { x: 0.48, rz: Math.PI / 2, sz: 0.5, color: '#f2a8a0' }); },
  visje: (b) => fish(b, [0, 0, 0], 1),
  makreel: (b) => fish(b, [0, 0, 0], 1.6, 0, '#4f8a8c', '#e6f4ea'),
  moot: (b) => { b.cyl(0.9, 0.9, 0.5, { rx: 1.2, sx: 1.05, color: '#8fb3cf', seg: 32 }); b.cyl(0.82, 0.82, 0.53, { rx: 1.2, sx: 1.05, color: '#ffb59c', top: '#ffc8b2', seg: 32 }); b.cyl(0.15, 0.15, 0.56, { rx: 1.2, color: '#fff3e0' }); for (const r of [0.4, 0.62]) b.torus(r, 0.03, { y: 0.1, z: 0.26, rx: -0.37, color: '#fff0e4' }); },
  garnaal: (b) => { for (let i = 0; i < 6; i++) { const a = 0.4 + i * 0.62; b.sphere(0.34 - i * 0.03, { x: Math.cos(a) * 0.5, y: Math.sin(a) * 0.5, sz: 0.8, color: i % 2 ? '#ff9a78' : '#ff8360', finish: 'gloss' }); } for (const s of [1, -1]) b.cone(0.12, 0.34, { x: -0.42 + s * 0.12, y: -0.62, rz: Math.PI + 0.4 * s, color: '#ff7048' }); b.sphere(0.06, { x: 0.58, y: 0.28, z: 0.28, color: '#22203a', finish: 'gloss' }); for (const k of [0, 0.3]) b.tube([v(0.6, 0.2, 0.1), v(0.9, 0.1 - k, 0.1), v(1.0, -0.4 - k, 0.1)], 0.025, { color: '#ff7048' }); },
  deken: (b) => folded(b, [0, 0, 0], 1),
  hoed: (b) => { b.cyl(1, 1, 0.1, { color: '#4a3a6c', top: '#64509a', finish: 'fabric', seg: 34 }); b.cyl(0.56, 0.62, 0.72, { y: 0.4, color: '#4a3a6c', top: '#64509a', finish: 'fabric', seg: 30 }); b.cyl(0.64, 0.65, 0.18, { y: 0.16, color: '#ffc24a', finish: 'fabric', seg: 30 }); },
  strohoed: (b) => { b.cyl(1, 1, 0.1, { color: '#dcb064', top: '#f2d28e', finish: 'fabric', seg: 34 }); b.sphere(0.6, { y: 0.16, sy: 0.9, color: '#dcb064', top: '#f2d28e', finish: 'fabric' }); b.torus(0.58, 0.09, { y: 0.16, rx: Math.PI / 2, color: '#c23a34', finish: 'fabric' }); },
  bal1: ball('#4fa3d8', '#ffe08a'), bal2: ball('#e0607c', '#ffffff'), bal3: ball('#5cb85c', '#fff3c4'), bal4: ball('#f0a030', '#7a3aa0'), bal5: ball('#9a6fe0', '#ffd0ea'), bal6: ball('#38b8b0', '#fff3c4'), bal7: ball('#f2f0ea', '#e0485e'),
  lamp: (b) => lantern(b, [0, 0, 0], 1.4, '#5a86b8'),
  boek: (b) => { b.box(1.3, 0.28, 1.6, { color: '#fff3d8', r: 0.02 }); for (const y of [0.17, -0.17]) b.box(1.4, 0.07, 1.7, { y, x: 0.02, color: '#a8443e', top: '#c85a50', r: 0.03 }); b.box(0.08, 0.36, 1.7, { x: -0.7, color: '#8a342e', r: 0.03 }); b.box(0.7, 0.02, 0.5, { y: 0.21, color: '#ffd98a' }); },
  kussen: (b) => { b.sphere(1, { sy: 0.34, sz: 0.72, color: '#9a7fe0', top: '#c0acf6', finish: 'fabric', seg: 34 }); for (const x of [-0.92, 0.92]) for (const z of [-0.5, 0.5]) b.sphere(0.11, { x: x * 0.86, z, color: '#ffd76a', finish: 'fabric' }); b.sphere(0.08, { y: 0.34, color: '#ffd76a' }); },
  kussengroot: (b) => { b.sphere(1.9, { sy: 0.34, sz: 0.5, color: '#9a7fe0', top: '#c8b6fa', finish: 'fabric', seg: 44 }); for (const x of [-1.7, 1.7]) b.sphere(0.16, { x, z: 0.3, color: '#ffd76a', finish: 'fabric' }); for (const x of [-0.7, 0, 0.7]) b.sphere(0.1, { x, y: 0.5 - Math.abs(x) * 0.06, z: 0.4, color: '#ffd76a' }); },
  paraplu: (b) => { b.cone(0.5, 2.2, { rx: Math.PI, y: 0.3, color: '#e0524a', top: '#ff7a68', finish: 'fabric', seg: 10 }); b.cyl(0.05, 0.05, 3.4, { y: 0.1, color: '#8a5a36' }); b.torus(0.24, 0.06, { x: 0.24, y: 1.75, arc: Math.PI, color: '#8a5a36' }); b.torus(0.34, 0.05, { y: 0.9, rx: Math.PI / 2, color: '#ffd76a' }); },
  sok: (b) => { b.capsule(0.3, 0.9, { y: 0.3, color: '#4b9a70', finish: 'fabric' }); b.capsule(0.3, 0.5, { x: 0.3, y: -0.36, rz: Math.PI / 2, color: '#4b9a70', finish: 'fabric' }); for (const y of [0.8, 0.55]) b.torus(0.3, 0.05, { y, rx: Math.PI / 2, color: '#fff3d6', finish: 'fabric' }); b.sphere(0.3, { x: 0.7, y: -0.36, color: '#fff3d6', finish: 'fabric' }); },
  wekker: (b) => { b.cyl(0.6, 0.6, 0.35, { rx: Math.PI / 2, color: '#e0a23c', finish: 'metal', seg: 32 }); b.cyl(0.5, 0.5, 0.38, { rx: Math.PI / 2, color: '#fff8e6', seg: 32 }); b.capsule(0.04, 0.3, { y: 0.14, z: 0.2, color: '#3a2c50' }); b.capsule(0.04, 0.2, { x: 0.1, z: 0.2, rz: 1.3, color: '#3a2c50' }); for (const s of [1, -1]) { b.sphere(0.24, { x: 0.36 * s, y: 0.64, sy: 0.7, color: '#e0a23c', finish: 'metal' }); b.capsule(0.06, 0.2, { x: 0.36 * s, y: -0.64, rz: 0.4 * s, color: '#8a5a24' }); } },
  plant: (b) => { b.cyl(0.42, 0.3, 0.6, { y: -0.4, color: '#c8683e', top: '#e08a5c' }); for (let i = 0; i < 9; i++) b.sphere(0.3, { x: Math.cos(i * 0.7) * 0.34, y: 0.2 + (i % 3) * 0.24, z: Math.sin(i * 0.7) * 0.3, color: i % 2 ? '#4f9a52' : '#6cb866', finish: 'fabric', seg: 14 }); },
  bakje: (b) => bowl(b, [0, 0, 0], 0.7, '#7fb0e0', 'fish'),
  gieter: (b) => { b.cyl(0.55, 0.65, 0.9, { color: '#4fae9a', finish: 'gloss' }); b.capsule(0.09, 0.9, { x: 0.85, y: 0.2, rz: -0.9, color: '#4fae9a', finish: 'gloss' }); b.cone(0.26, 0.2, { x: 1.2, y: 0.5, rz: 2.2, color: '#3a8a78' }); b.torus(0.4, 0.07, { x: -0.55, y: 0.1, color: '#3a8a78' }); },
  schelp1: (b) => shell(b, [0, 0, 0], 2, '#ffb7a0'), schelp2: (b) => shell(b, [0, 0, 0], 2, '#ffd98a'), schelp3: (b) => shell(b, [0, 0, 0], 2, '#d8a8f0'), schelp4: (b) => shell(b, [0, 0, 0], 2, '#ff9ab8'),
  zeester: (b) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + Math.PI / 2; b.capsule(0.21, 0.6, { x: Math.cos(a) * 0.42, y: Math.sin(a) * 0.42, rz: a - Math.PI / 2, sz: 0.6, color: '#ff8a4c', top: '#ffb07c', finish: 'fabric' }); for (const k of [0.3, 0.55]) b.sphere(0.06, { x: Math.cos(a) * k, y: Math.sin(a) * k, z: 0.14, color: '#fff0d8' }); } },
  spek: (b) => { for (let i = 0; i < 5; i++) b.box(0.16, 0.5, 2.1, { x: -0.3 + i * 0.15, color: ['#c8483c', '#ffd8c4', '#d95a48', '#ffe4d2', '#b83a30'][i], r: 0.05 }); },
  kaas: (b) => { b.cyl(0.9, 0.9, 0.6, { color: '#ffcf4a', top: '#ffe08a', seg: 3, ry: 0.5 }); for (const [x, y, z] of [[0.1, 0.1, 0.5], [-0.3, -0.1, 0.48], [0.4, -0.12, 0.35]] as const) b.sphere(0.12, { x, y, z, color: '#e0a428' }); },
  worst: (b) => { b.tube([v(-0.9, 0.16, 0), v(-0.3, -0.18, 0.1), v(0.4, -0.14, 0.1), v(0.95, 0.24, 0)], 0.24, { color: '#b8553c', finish: 'gloss' }); for (const x of [-1, 1.04]) b.sphere(0.1, { x, y: x < 0 ? 0.24 : 0.32, color: '#f0dcb8' }); },
  taart: (b) => { b.cyl(0.8, 0.8, 0.34, { color: '#e8b878', top: '#f6d8a8', seg: 32 }); b.cyl(0.74, 0.74, 0.2, { y: 0.24, color: '#fff3e4', top: '#ffffff', seg: 32 }); for (let i = 0; i < 6; i++) b.sphere(0.13, { x: Math.cos(i) * 0.5, y: 0.4, z: Math.sin(i) * 0.5, color: '#e0405a', finish: 'gloss' }); },
  halfvis: (b) => { b.sphere(0.5, { x: 0.1, sx: 1.2, sz: 0.5, color: '#8fb3cf', finish: 'satin' }); for (const s of [1, -1]) b.cone(0.22, 0.5, { x: -0.72, y: 0.18 * s, rz: Math.PI / 2 + 0.7 * s, sz: 0.3, color: '#6f97ba' }); b.capsule(0.05, 0.7, { x: 0.74, rz: Math.PI / 2, color: '#fff3d6' }); for (const x of [0.66, 0.86, 1.04]) b.capsule(0.04, 0.34, { x, color: '#fff3d6' }); },
  glas1: glass('#5cc8b4', 5), glas2: glass('#7fc0f0', 6), glas3: glass('#a8e070', 4), glas4: glass('#ffb060', 7),
  flesje: (b) => { b.sphere(0.5, { y: -0.3, color: '#3fb0a8', finish: 'glass' }); b.cyl(0.42, 0.45, 0.9, { y: 0.1, color: '#3fb0a8', finish: 'glass' }); b.cyl(0.16, 0.2, 0.5, { y: 0.75, color: '#3fb0a8', finish: 'glass' }); b.cyl(0.18, 0.16, 0.22, { y: 1.05, color: '#b98a58' }); b.box(0.5, 0.24, 0.04, { y: 0, z: 0.44, color: '#fff3d6' }); },
  ladder: (b) => { for (const s of [-0.3, 0.3]) { b.box(0.11, 2.6, 0.1, { x: s, color: '#e8c890' }); b.sphere(0.13, { x: s, y: 1.36, color: '#e0485e' }); } for (let i = 0; i < 6; i++) b.box(0.62, 0.1, 0.1, { y: -1.05 + i * 0.42, z: 0.04, color: '#d8b070' }); },
  veer: (b) => { b.sphere(0.4, { sy: 2.3, sz: 0.14, rz: -0.3, color: '#f4f0ff', top: '#ffffff', finish: 'fabric' }); b.capsule(0.035, 2.3, { rz: -0.3, z: 0.05, color: '#b8a8d8' }); for (let i = 0; i < 5; i++) b.capsule(0.02, 0.36, { x: 0.12, y: -0.3 + i * 0.26, z: 0.06, rz: -1.1, color: '#cfc4e8' }); },
  maan: (b) => { b.torus(0.5, 0.2, { arc: 4.2, rz: 1.05, color: '#ffe08a', finish: 'gloss' }); b.sphere(0.16, { x: 0.3, y: 0.3, color: '#fff6d0', finish: 'glow' }); },
  knoop: (b) => { b.cyl(0.6, 0.6, 0.2, { rx: 1.1, color: '#ffb03c', finish: 'gloss', seg: 30 }); b.torus(0.52, 0.09, { rx: -0.47, y: 0.05, z: 0.1, color: '#ffcf70', finish: 'gloss' }); for (const x of [-0.16, 0.16]) for (const y of [-0.16, 0.16]) b.sphere(0.08, { x, y: y * 0.9 + 0.05, z: 0.12 - y * 0.4, color: '#6a3a12' }); },
  stof: (b) => { for (let i = 0; i < 16; i++) { const a = i * 2.4; const y = 1 - (i / 15) * 2; const q = Math.sqrt(1 - y * y); b.sphere(0.3, { x: Math.cos(a) * q * 0.4, y: y * 0.4, z: Math.sin(a) * q * 0.4, color: '#b9add6', top: '#efe6fa', finish: 'fabric', seg: 9 }); } for (const s of [1, -1]) { b.sphere(0.17, { x: 0.19 * s, y: 0.1, z: 0.6, sz: 0.5, color: '#ffffff', finish: 'gloss' }); b.sphere(0.09, { x: 0.18 * s, y: 0.1, z: 0.69, sz: 0.5, color: '#2a1c48', finish: 'gloss' }); } },
  kist: (b) => chest(b, [0, 0, 0], 0.2, { tied: true }),
  hart: (b) => heart(b, [0, 0, 0], 0.8, '#ff7aa8'),
  laars: (b) => { b.cyl(0.52, 0.5, 1.8, { y: 0.4, color: '#3f6a4a', finish: 'gloss' }); b.sphere(0.56, { x: 0.55, y: -0.55, sx: 1.3, sy: 0.75, color: '#3f6a4a', finish: 'gloss' }); b.box(1.9, 0.18, 1, { x: 0.4, y: -0.9, color: '#e8d8b0', r: 0.08 }); b.torus(0.53, 0.07, { y: 1.28, rx: Math.PI / 2, color: '#e8d8b0' }); },
  emmer: (b) => { b.cyl(0.75, 0.56, 1.1, { color: '#8fa8c0', finish: 'metal' }); b.torus(0.76, 0.06, { y: 0.55, rx: Math.PI / 2, color: '#c8d8e8', finish: 'metal' }); b.torus(0.72, 0.04, { y: 0.55, arc: Math.PI, color: '#c8d8e8', finish: 'metal' }); },
  twee: (b) => { fish(b, [0, 0.24, 0], 0.9); fish(b, [0.08, -0.24, 0.1], 0.9, 0, '#86a8c4'); },
  drie: (b) => { for (let i = 0; i < 3; i++) fish(b, [(i - 1) * 0.07, (i - 1) * 0.42, i * 0.05], 0.95, 0, ['#8fb3cf', '#9abfd6', '#7fa2c0'][i]); },
  bos: (b) => { for (let i = 0; i < 5; i++) fish(b, [(i % 2) * 0.35 - 0.1, (i - 2) * 0.3, (i % 2) * 0.15], 0.95, 0, ['#8fb3cf', '#9abfd6', '#7fa2c0', '#a4c6da', '#88adc8'][i], undefined, (i - 2) * 0.05); b.torus(0.66, 0.06, { x: -0.1, sz: 0.5, ry: Math.PI / 2, color: '#d9b57c' }); },
  staand: (b) => { fish(b, [0, 0, 0], 1, 0, '#9abfd6', '#eef6fa', Math.PI / 2); },
};
export type ThingName = string;
const YAW: Record<string, [number, number]> = { moot: [0, 14], deken: [-24, 30], hoed: [-16, 24], strohoed: [-16, 26], boek: [-28, 46], kaas: [-10, 34], spek: [66, 34], taart: [-10, 30], blikje: [-12, 40], touw: [0, 46], bakje: [0, 34], kussen: [-8, 30], kussengroot: [0, 26] };
const seen = new Map<string, Promise<Sprite>>();
export function picture(name: ThingName, px = 300): Promise<Sprite> {
  const key = `${name}:${px}`;
  let s = seen.get(key);
  if (!s) {
    const [yaw, pitch] = YAW[name] ?? [-12, 12];
    seen.set(key, (s = photo(thing(MAKE[name], [0, 0, 0]) as THREE.Object3D, yaw, pitch, px, '#fff0dc')));
  }
  return s;
}
/** the thing itself, to put down somewhere */
export const model = (name: ThingName) => thing(MAKE[name], [0, 0, 0]) as THREE.Object3D;
