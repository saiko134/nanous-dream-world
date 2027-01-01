/**
 * 3D environments the cat lives in outside the games:
 *  - garden:   the dream garden of the main menu (src/scenes/garden.ts)
 *  - shore:    the rocks by the sea, at the top of the main menu (src/scenes/shore.ts)
 *  - island:   the floating dream island of the very first visit, with two portals
 *  - pedestal: the velvet showroom pedestal of the Shop
 *  - closet:   Dudley's dressing room in the Locker (src/scenes/closet.ts)
 *  - cushion:  a small plush cushion (the companion corner of a game)
 *  - podium:   the celebratory results stage
 *  - doom:     the floating rock of the Doomsday pass (src/scenes/doom.ts)
 *  - london:   the square above the river of the London pass (src/scenes/londonStage.ts)
 */
import * as THREE from 'three';
import { ModelBuilder, contactShadow, heartShape, starShape } from '../three/builder';
import { mulberry32 } from '../core/util';
import type { dreamyLights } from '../three/stage';
import { closet } from './closet';
import { doom } from './doom';
import { garden } from './garden';
import { shore } from './shore';
import { london } from './londonStage';

export type EnvKind = 'garden' | 'shore' | 'island' | 'pedestal' | 'cushion' | 'podium' | 'perch' | 'doom' | 'london' | 'closet';

export interface EnvBuild {
  group: THREE.Group;
  camera: THREE.PerspectiveCamera;
  catPos: THREE.Vector3;
  catScale: number;
  catRotY: number;
  update: (dt: number, t: number) => void;
  /** objects that react to taps: name → callback id */
  tappables: THREE.Object3D[];
  /** gives everything that glows another colour (doom), or dyes the room: "light,deep" (closet) */
  tint?: (color: string) => void;
  /** a stroke of lightning, right now (doom only) */
  strike?: () => void;
  /** he puts something on: all lights at once (closet only) */
  cheer?: () => void;
  /** sets the camera by itself, for a picture of this size and a cat (with hat) this tall (garden only) */
  frame?: (w: number, h: number, tall: number) => void;
  /** one of its own toys was tapped; false when it is something else (garden only) */
  poke?: (name: string) => boolean;
  /** its own idea of the light (garden only) */
  light?: (l: ReturnType<typeof dreamyLights>) => void;
  /** what he likes to look at when no finger is around (garden only) */
  interest?: () => THREE.Vector3 | null;
}

function glowTexture(inner: string, outer: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(128, 128, 4, 128, 128, 128);
  grd.addColorStop(0, inner);
  grd.addColorStop(0.55, outer);
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function swirlTexture(a: string, b: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, '#ffffff');
  grd.addColorStop(0.35, a);
  grd.addColorStop(1, b);
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  g.globalAlpha = 0.35;
  g.strokeStyle = '#ffffff';
  for (let i = 0; i < 7; i++) {
    g.lineWidth = 3 + i;
    g.beginPath();
    for (let k = 0; k < 120; k++) {
      const ang = k * 0.12 + (i / 7) * Math.PI * 2;
      const r = k * 1.05;
      const x = 128 + Math.cos(ang) * r;
      const y = 128 + Math.sin(ang) * r;
      if (k === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function sparkleField(count: number, spread: THREE.Vector3, center: THREE.Vector3, color = '#fff6d6', size = 0.12) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const phase = new Float32Array(count);
  const r = mulberry32(9);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = center.x + (r() - 0.5) * spread.x;
    pos[i * 3 + 1] = center.y + (r() - 0.5) * spread.y;
    pos[i * 3 + 2] = center.z + (r() - 0.5) * spread.z;
    phase[i] = r() * Math.PI * 2;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('phase', new THREE.BufferAttribute(phase, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uSize: { value: size * 300 } },
    vertexShader: `
      attribute float phase; uniform float uTime; uniform float uSize; varying float vA;
      void main(){
        vec3 p = position; p.y += sin(uTime*0.6+phase)*0.15;
        vec4 mv = modelViewMatrix*vec4(p,1.0);
        vA = 0.35 + 0.65*pow(0.5+0.5*sin(uTime*2.2+phase*3.0), 3.0);
        gl_PointSize = uSize * vA / -mv.z;
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; varying float vA;
      void main(){
        vec2 d = gl_PointCoord-0.5; float r = length(d);
        float star = max(0.0, 1.0 - (abs(d.x)*abs(d.y))*60.0) * smoothstep(0.5,0.0,r);
        float core = smoothstep(0.22,0.0,r);
        float a = (core + star*0.6) * vA;
        if (a < 0.01) discard;
        gl_FragColor = vec4(uColor, a);
      }`,
  });
  const pts = new THREE.Points(geo, mat);
  return { pts, mat };
}

function cloud(b: ModelBuilder, x: number, y: number, z: number, s: number, rnd: () => number) {
  const n = 5 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    const r = s * (0.45 + rnd() * 0.4);
    b.sphere(r, { x: x + (i - n / 2) * s * 0.42, y: y + rnd() * s * 0.25, z: z + (rnd() - 0.5) * s * 0.5, sy: 0.72, color: '#f4ecff', top: '#ffffff', finish: 'satin', seg: 14 });
  }
}

/* ================================================================== */
/* Island                                                               */
/* ================================================================== */

function island(): EnvBuild {
  const group = new THREE.Group();
  const rnd = mulberry32(2026);
  const b = new ModelBuilder();
  // grassy top (two tiers for a soft edge)
  b.cyl(3.3, 3.15, 0.32, { y: -0.16, color: '#8fd3a6', top: '#bff0c8', seg: 48, finish: 'matte' });
  b.cyl(3.15, 3.0, 0.08, { y: 0.03, color: '#b6ecc0', top: '#d2f7d6', seg: 48 });
  // dirt/cream rim
  b.cyl(3.18, 2.95, 0.4, { y: -0.5, color: '#e8c3a8', top: '#f6dcc4', seg: 48 });
  // rocky underside with strata
  const under = new THREE.ConeGeometry(3.0, 3.2, 28, 8);
  under.rotateX(Math.PI);
  const pos = under.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = Math.sin(x * 2.3 + y * 1.7) * 0.12 + Math.cos(z * 2.9 - y * 1.1) * 0.1;
    const k = 1 + n * (0.5 - y / 3.2);
    pos.setXYZ(i, x * k, y, z * k);
  }
  b.add(under, { y: -2.3, color: '#9c7fc0', top: '#e7c6d8', finish: 'matte' });
  // floating crystals under the island
  for (let i = 0; i < 4; i++) {
    const a = rnd() * Math.PI * 2;
    b.add(new THREE.OctahedronGeometry(0.22 + rnd() * 0.12), {
      x: Math.cos(a) * 1.4,
      y: -3.9 - rnd() * 0.5,
      z: Math.sin(a) * 1.4,
      sy: 1.7,
      color: i % 2 ? '#c6b2ff' : '#ffc1dc',
      finish: 'gloss',
    });
  }
  // stone path
  for (let i = 0; i < 6; i++) {
    b.cyl(0.32 - i * 0.02, 0.34 - i * 0.02, 0.06, { x: Math.sin(i * 0.6) * 0.25, y: 0.06, z: 2.75 - i * 0.42, color: '#f6ead9', top: '#fffaf1', seg: 14 });
  }
  // blossom trees
  const tree = (x: number, z: number, s: number, col: string, top: string) => {
    b.cyl(0.09 * s, 0.14 * s, 1.1 * s, { x, y: 0.55 * s, z, color: '#9a6a5a', top: '#b98472', finish: 'matte' });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      b.sphere(0.42 * s, { x: x + Math.cos(a) * 0.38 * s, y: 1.35 * s + Math.sin(a * 2) * 0.12 * s, z: z + Math.sin(a) * 0.32 * s, color: col, top, finish: 'satin', seg: 16 });
    }
    b.sphere(0.5 * s, { x, y: 1.6 * s, z, color: col, top, finish: 'satin', seg: 18 });
  };
  tree(-2.35, -0.6, 1.0, '#f39dbf', '#ffd3e4');
  tree(2.4, -0.4, 0.85, '#c7b0f5', '#ebe0ff');
  tree(-2.45, 1.62, 0.55, '#ffc2a8', '#ffe4d4');
  // bushes & flowers
  for (let i = 0; i < 26; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 1.4 + rnd() * 1.55;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.abs(x) < 0.7 && z > 0.5) continue;
    const cols = ['#ff9ec4', '#fff2b3', '#d6c6ff', '#ffffff', '#ffb38a'];
    b.sphere(0.07 + rnd() * 0.05, { x, y: 0.12, z, color: cols[i % cols.length], finish: 'satin', seg: 8 });
    if (i % 3 === 0) b.sphere(0.22, { x: x * 1.02, y: 0.12, z: z * 1.02, sy: 0.7, color: '#7cc795', top: '#a8e3b6', seg: 10 });
  }
  // lanterns
  for (const [x, z] of [
    [-0.95, 2.4],
    [0.95, 2.3],
  ]) {
    b.cyl(0.04, 0.06, 0.9, { x, y: 0.45, z, color: '#c89235', finish: 'metal' });
    b.box(0.26, 0.04, 0.26, { x, y: 0.92, z, color: '#c89235', finish: 'metal', r: 0.01 });
    b.sphere(0.13, { x, y: 1.06, z, color: '#ffe9b0', finish: 'glow', tag: 'lantern' });
    b.cone(0.2, 0.16, { x, y: 1.26, z, color: '#a46f22', finish: 'metal', seg: 4, ry: Math.PI / 4 });
  }
  // portal arches (left: Dream Rooms — warm; right: Dudley Jump — the sky)
  const arch = (x: number, z: number, ry: number, stone: string, stoneTop: string) => {
    const g = new THREE.Group();
    const ab = new ModelBuilder();
    ab.box(0.26, 1.5, 0.26, { x: -0.72, y: 0.75, color: stone, top: stoneTop, r: 0.05, finish: 'satin' });
    ab.box(0.26, 1.5, 0.26, { x: 0.72, y: 0.75, color: stone, top: stoneTop, r: 0.05, finish: 'satin' });
    ab.torus(0.72, 0.14, { y: 1.5, arc: Math.PI, color: stoneTop, finish: 'satin', seg: 24 });
    ab.box(0.34, 0.1, 0.34, { x: -0.72, y: 0.05, color: '#f4e6d6', r: 0.03 });
    ab.box(0.34, 0.1, 0.34, { x: 0.72, y: 0.05, color: '#f4e6d6', r: 0.03 });
    ab.sphere(0.12, { y: 2.32, color: '#f6cb72', finish: 'metal' });
    g.add(ab.build('arch'));
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    return g;
  };
  const archL = arch(-1.45, -1.35, 0.45, '#f0c9b8', '#ffe6d8');
  const archR = arch(1.45, -1.35, -0.45, '#c9bdf3', '#ebe4ff');
  group.add(archL, archR);
  const portalMats: THREE.MeshBasicMaterial[] = [];
  const portal = (parent: THREE.Group, a: string, c: string) => {
    const tex = swirlTexture(a, c);
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92, depthWrite: false });
    const shape = new THREE.Shape();
    shape.moveTo(-0.6, 0.05);
    shape.lineTo(0.6, 0.05);
    shape.lineTo(0.6, 1.5);
    shape.absarc(0, 1.5, 0.6, 0, Math.PI, false);
    shape.lineTo(-0.6, 0.05);
    const geo = new THREE.ShapeGeometry(shape, 24);
    const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
    const p = geo.getAttribute('position');
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 1.05) / 2.1, (p.getY(i) - 0.05) / 2.1);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.z = 0.0;
    parent.add(mesh);
    portalMats.push(m);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,255,255,0.9)', a), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 }));
    glow.scale.set(3.2, 3.2, 1);
    glow.position.set(0, 1.2, -0.05);
    parent.add(glow);
    return { mesh, tex };
  };
  const pL = portal(archL, 'rgba(255,190,150,0.95)', 'rgba(255,130,170,0.85)');
  const pR = portal(archR, 'rgba(170,200,255,0.95)', 'rgba(150,110,255,0.85)');
  pL.mesh.name = 'portal-dreamrooms';
  pR.mesh.name = 'portal-dudleyjump';
  // tiny house by the left portal
  const hb = new ModelBuilder();
  hb.box(0.5, 0.42, 0.45, { y: 0.21, color: '#fff1e2', top: '#fffaf3', r: 0.03, finish: 'satin' });
  hb.add(new THREE.ConeGeometry(0.44, 0.34, 4), { y: 0.59, ry: Math.PI / 4, color: '#e3708f', top: '#f59ab5', finish: 'satin' });
  hb.box(0.12, 0.13, 0.02, { y: 0.24, z: 0.23, color: '#ffd27a', finish: 'glow', tag: 'window' });
  hb.box(0.1, 0.2, 0.02, { x: 0.15, y: 0.1, z: 0.23, color: '#a35a5a' });
  const house = hb.build('house');
  house.position.set(-2.45, 0, 0.75);
  house.rotation.y = 0.5;
  group.add(house);
  // a little fridge and a stack of quilt blocks: the other two games
  const fb = new ModelBuilder();
  fb.box(0.62, 0.98, 0.5, { y: 0.53, color: '#4fc7a4', top: '#8ff0d2', r: 0.09, seg: 3, finish: 'gloss' });
  fb.box(0.56, 0.02, 0.02, { y: 0.71, z: 0.25, color: '#2f9478', r: 0 });
  for (const [y, h] of [[0.82, 0.13], [0.52, 0.2]]) fb.capsule(0.022, h, { x: -0.2, y, z: 0.28, color: '#ffffff', finish: 'metal' });
  fb.shape(heartShape(0.17), 0.02, { x: 0.1, y: 0.47, z: 0.27, rz: -0.12, color: '#ff6f9f', finish: 'gloss', bevel: 0.01 });
  for (const s of [-1, 1]) fb.cyl(0.04, 0.05, 0.06, { x: s * 0.22, y: 0.03, z: 0.12, color: '#4a3a5c', seg: 10 });
  const fridge = fb.build('fridge');
  fridge.position.set(2.42, 0.05, 0.62);
  fridge.rotation.y = -0.42;
  const qb = new ModelBuilder();
  const cube = (x: number, y: number, z: number, color: string, top: string, ry = 0) => {
    qb.box(0.36, 0.36, 0.36, { x, y: y + 0.19, z, ry, color, top, r: 0.075, seg: 3, finish: 'gloss' });
    qb.sphere(0.075, { x: x + Math.sin(ry) * 0.18, y: y + 0.19, z: z + Math.cos(ry) * 0.18, sz: 0.28, color: '#ffffff', seg: 12 });
  };
  cube(-0.2, 0, 0, '#ff5f86', '#ff9db4', 0.12);
  cube(0.2, 0, 0.04, '#3f9bff', '#8cc6ff', -0.1);
  cube(0.0, 0.37, 0.02, '#ffc12e', '#ffe07a', 0.2);
  const quilt = qb.build('quilt');
  quilt.position.set(1.78, 0.05, 1.62);
  quilt.rotation.y = -0.3;
  group.add(fridge, quilt);
  // a rack of colourful tubes with a cat for a stopper
  const tb = new ModelBuilder();
  tb.box(1.02, 0.1, 0.34, { y: 0.07, color: '#f7a9c6', top: '#ffe1ec', r: 0.04, finish: 'satin' });
  tb.box(1.02, 0.07, 0.3, { y: 0.52, color: '#f7a9c6', top: '#ffe1ec', r: 0.03, finish: 'satin' });
  for (const s of [-1, 1]) tb.box(0.08, 0.56, 0.24, { x: s * 0.49, y: 0.32, color: '#e8709e', top: '#ff9fc2', r: 0.03, finish: 'satin' });
  const layers = [['#4bb0ff', '#4bb0ff', '#ffd92e'], ['#fb4163', '#fb4163', '#fb4163'], ['#93dc34', '#ff8b22', '#ff8b22']];
  layers.forEach((cols, i) => {
    const x = (i - 1) * 0.3;
    cols.forEach((color, k) => tb.cyl(0.092, 0.092, 0.17, { x, y: 0.2 + k * 0.17, color, seg: 14, finish: 'gloss' }));
    tb.cyl(0.115, 0.115, 0.68, { x, y: 0.46, color: '#ffffff', seg: 16, finish: 'glass' });
    tb.torus(0.115, 0.022, { x, y: 0.8, rx: Math.PI / 2, color: '#ffffff', seg: 18, finish: 'gloss' });
  });
  tb.sphere(0.135, { y: 0.89, sy: 0.8, color: '#2f2740', seg: 14, finish: 'satin' });
  for (const s of [-1, 1]) tb.cone(0.055, 0.12, { x: s * 0.075, y: 1.01, color: '#2f2740', seg: 8, finish: 'satin' });
  const rack = tb.build('rack');
  rack.position.set(-1.62, 0.05, 1.72);
  rack.rotation.y = 0.32;
  // Dudley's little plane does its rounds
  const pb = new ModelBuilder();
  pb.capsule(0.15, 0.42, { rx: Math.PI / 2, color: '#ff8fbd', finish: 'gloss' });
  pb.box(0.98, 0.045, 0.24, { y: 0.02, z: 0.05, color: '#ffd45c', top: '#fff0b0', r: 0.02, finish: 'gloss' });
  pb.box(0.42, 0.035, 0.13, { y: 0.05, z: -0.36, color: '#ffd45c', top: '#fff0b0', r: 0.015, finish: 'gloss' });
  pb.box(0.035, 0.2, 0.14, { y: 0.15, z: -0.36, color: '#ff6f9f', r: 0.015, finish: 'gloss' });
  pb.sphere(0.115, { y: 0.19, z: 0.02, color: '#2f2740', seg: 14, finish: 'satin' });
  for (const s of [-1, 1]) pb.cone(0.045, 0.1, { x: s * 0.06, y: 0.3, z: 0.02, color: '#2f2740', seg: 8, finish: 'satin' });
  pb.sphere(0.055, { z: 0.38, color: '#ffffff', seg: 10, finish: 'gloss' });
  const plane = pb.build('plane');
  const prop = new THREE.Mesh(new THREE.CircleGeometry(0.2, 18), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide }));
  prop.position.z = 0.4;
  plane.add(prop);
  plane.scale.setScalar(1.15);
  group.add(rack, plane);
  // roomy invisible targets for fingers
  const target = (name: string, at: THREE.Group, w: number, h: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
    m.name = name;
    m.position.copy(at.position);
    m.position.y += h / 2;
    group.add(m);
    return m;
  };
  const tapFridge = target('portal-fridgedreams', fridge, 0.8, 1.15);
  const tapBlocks = target('portal-dreamblocks', quilt, 0.85, 0.85);
  const tapSort = target('portal-colorsort', rack, 1.05, 1.15);
  const tapWars = target('portal-dreamwars', plane, 1.15, 1);
  // a staircase of springy little clouds above the right portal: up you go
  const steps = ['#ffd3e8', '#cfe6ff', '#fff0b8'].map((color, i) => {
    const cb = new ModelBuilder();
    for (const [x, y, r] of [[-0.17, 0, 0.11], [0, 0.035, 0.15], [0.17, 0, 0.115]]) cb.sphere(r, { x, y, sy: 0.72, color: '#ffffff', seg: 16, finish: 'satin' });
    cb.box(0.4, 0.05, 0.2, { y: 0.115, color, r: 0.024, finish: 'satin' });
    const m = cb.build('step');
    m.position.set(1.62 + (i % 2 ? 0.34 : -0.3), 2.62 + i * 0.4, -1.1);
    group.add(m);
    return m;
  });
  const starB = new ModelBuilder();
  starB.shape(starShape(0.17, 0.08), 0.05, { color: '#ffd45c', finish: 'gloss', bevel: 0.02 });
  const topStar = starB.build('star');
  topStar.position.set(1.5, 4.02, -1.1);
  group.add(topStar);
  // two butterflies flutter around the island
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#4a3560', roughness: 0.7 });
  const flyers = ['#ff9cc8', '#b9a4ff'].map((col) => {
    const root = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.3, roughness: 0.55, side: THREE.DoubleSide });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.12, 4, 8), bodyMat);
    body.rotation.x = Math.PI / 2;
    root.add(body);
    const wings: THREE.Group[] = [];
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      const fore = new THREE.Mesh(new THREE.CircleGeometry(0.1, 14), mat);
      fore.rotation.x = -Math.PI / 2;
      fore.scale.set(1.25, 1, 1);
      fore.position.set(side * 0.11, 0, -0.03);
      const hind = new THREE.Mesh(new THREE.CircleGeometry(0.068, 12), mat);
      hind.rotation.x = -Math.PI / 2;
      hind.position.set(side * 0.075, 0, 0.075);
      pivot.add(fore, hind);
      root.add(pivot);
      wings.push(pivot);
    }
    root.scale.setScalar(1.6);
    group.add(root);
    return { root, wings };
  });

  // cat cushion
  const cb = new ModelBuilder();
  cb.cyl(0.95, 1.0, 0.18, { y: 0.1, color: '#e88fb3', top: '#ffc6dc', seg: 40, finish: 'fabric' });
  cb.torus(0.97, 0.07, { y: 0.17, rx: Math.PI / 2, color: '#f6cb72', finish: 'metal', seg: 48 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    cb.sphere(0.08, { x: Math.cos(a) * 1.0, y: 0.1, z: Math.sin(a) * 1.0, color: '#f6cb72', finish: 'metal' });
  }
  const cushion = cb.build('cushion');
  cushion.position.set(0, 0.02, 0.75);
  group.add(cushion);

  const top = b.build('island');
  group.add(top);

  // clouds around and below
  const clouds = new ModelBuilder();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    cloud(clouds, Math.cos(a) * 4.4, -1.2 - rnd() * 1.4, Math.sin(a) * 3.2 - 0.5, 0.9 + rnd() * 0.5, rnd);
  }
  const cloudGroup = clouds.build('clouds');
  group.add(cloudGroup);

  const sp = sparkleField(70, new THREE.Vector3(9, 5, 6), new THREE.Vector3(0, 1.4, -0.5), '#fff2c9', 0.14);
  group.add(sp.pts);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 3.0, 10.5);
  camera.lookAt(0, 0.9, 0);

  const lanterns: THREE.Mesh[] = [];
  top.traverse((o) => {
    if (o.userData.tag === 'lantern') lanterns.push(o as THREE.Mesh);
  });
  house.traverse((o) => {
    if (o.userData.tag === 'window') lanterns.push(o as THREE.Mesh);
  });

  const lanternLight = new THREE.PointLight('#ffcf8a', 3, 4, 2);
  lanternLight.position.set(0, 1.2, 2.4);
  group.add(lanternLight);

  return {
    group,
    camera,
    catPos: new THREE.Vector3(0, 0.2, 0.75),
    catScale: 1,
    catRotY: 0,
    tappables: [pL.mesh, pR.mesh, tapFridge, tapBlocks, tapSort, tapWars],
    update(dt, t) {
      group.position.y = Math.sin(t * 0.6) * 0.08;
      cloudGroup.position.x = Math.sin(t * 0.12) * 0.3;
      cloudGroup.rotation.y = t * 0.01;
      sp.mat.uniforms.uTime.value = t;
      pL.tex.rotation = -t * 0.4;
      pL.tex.center.set(0.5, 0.5);
      pR.tex.rotation = t * 0.4;
      pR.tex.center.set(0.5, 0.5);
      steps.forEach((m, i) => {
        // one after the other they dip, as if somebody is bouncing up
        const dip = Math.max(0, Math.sin(t * 2.4 - i * 1.1) - 0.86) * 7;
        m.position.y = 2.62 + i * 0.4 + Math.sin(t * 1.1 + i * 2) * 0.03 - dip * 0.1;
        m.scale.set(1 + dip * 0.12, 1 - dip * 0.2, 1);
      });
      topStar.rotation.y = t * 1.6;
      topStar.position.y = 4.02 + Math.sin(t * 1.5) * 0.06;
      // the stack takes a small hop now and then
      const hop = Math.max(0, Math.sin(t * 1.1) - 0.93) * 9;
      quilt.position.y = 0.05 + hop * 0.09;
      quilt.scale.set(1 - hop * 0.05, 1 + hop * 0.09, 1 - hop * 0.05);
      const clink = Math.max(0, Math.sin(t * 0.8 + 4) - 0.95) * 16;
      rack.rotation.z = Math.sin(t * 22) * 0.03 * clink;
      // round the island, leaning into the turn
      const lap = t * 0.42 + 0.6;
      plane.position.set(Math.cos(lap) * 2.75, 2.55 + Math.sin(t * 0.9) * 0.22, -0.2 + Math.sin(lap) * 1.5);
      plane.rotation.set(-0.08 * Math.cos(t * 0.9), Math.atan2(-Math.sin(lap) * 2.75, Math.cos(lap) * 1.5), 0.32, 'YXZ');
      tapWars.position.copy(plane.position);
      const wob = Math.max(0, Math.sin(t * 0.9 + 2) - 0.94) * 14;
      fridge.rotation.z = Math.sin(t * 26) * 0.035 * wob;
      flyers.forEach((f, i) => {
        // a lazy loop around the island, bobbing as it goes
        const speed = 0.32 + i * 0.07;
        const a = t * speed + i * Math.PI;
        const rx = 2.4 + i * 0.35;
        const rz = 1.45;
        f.root.position.set(Math.cos(a) * rx, 1.55 + i * 0.3 + Math.sin(t * 1.7 + i * 2) * 0.22, 0.25 + Math.sin(a) * rz);
        f.root.rotation.y = Math.atan2(-Math.sin(a) * rx, Math.cos(a) * rz);
        f.root.rotation.z = Math.sin(t * 2.3 + i) * 0.15;
        // wings beat in a V, never quite flat, so they read from the camera
        const flap = 0.62 + Math.sin(t * 15 + i * 1.3) * 0.6;
        f.wings[0].rotation.z = -flap;
        f.wings[1].rotation.z = flap;
      });
      for (const l of lanterns) {
        const m = l.material as THREE.MeshStandardMaterial;
        m.emissiveIntensity = 1.4 + Math.sin(t * 3 + l.id) * 0.2;
      }
    },
  };
}

/* ================================================================== */
/* Pedestal                                                             */
/* ================================================================== */

function pedestal(): EnvBuild {
  const group = new THREE.Group();
  const b = new ModelBuilder();
  b.cyl(1.45, 1.55, 0.42, { y: -0.21, color: '#7a62d1', top: '#a891ef', seg: 56, finish: 'fabric' });
  b.cyl(1.55, 1.7, 0.16, { y: -0.5, color: '#4a3a8c', top: '#6450b6', seg: 56, finish: 'satin' });
  b.torus(1.47, 0.05, { y: 0.0, rx: Math.PI / 2, color: '#f6cb72', finish: 'metal', seg: 64 });
  b.torus(1.62, 0.045, { y: -0.42, rx: Math.PI / 2, color: '#f6cb72', finish: 'metal', seg: 64 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    b.sphere(0.05, { x: Math.cos(a) * 1.5, y: -0.21, z: Math.sin(a) * 1.5, color: '#ffe7a3', finish: 'metal' });
  }
  const ped = b.build('pedestal');
  group.add(ped);
  const shadow = contactShadow(2.6, 2.6, 0.5);
  shadow.position.y = 0.006;
  group.add(shadow);
  const sp = sparkleField(40, new THREE.Vector3(4.5, 3.6, 2.5), new THREE.Vector3(0, 1.6, -0.4), '#fff1c4', 0.12);
  group.add(sp.pts);
  const ringGeo = new THREE.RingGeometry(1.6, 1.75, 64);
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#ffe3a3', transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  ring.name = 'equipRing';
  group.add(ring);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 2.2, 8.2);
  camera.lookAt(0, 1.0, 0);
  return {
    group,
    camera,
    catPos: new THREE.Vector3(0, 0.0, 0),
    catScale: 1,
    catRotY: 0.25,
    tappables: [],
    update(dt, t) {
      sp.mat.uniforms.uTime.value = t;
    },
  };
}

function cushionEnv(): EnvBuild {
  const group = new THREE.Group();
  const b = new ModelBuilder();
  b.sphere(1.1, { y: 0.05, sy: 0.24, color: '#e48ab0', top: '#ffd0e2', finish: 'fabric', seg: 32 });
  b.torus(1.0, 0.06, { y: 0.1, rx: Math.PI / 2, color: '#f6cb72', finish: 'metal', seg: 48 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    b.cone(0.07, 0.25, { x: Math.cos(a) * 1.0, y: -0.05, z: Math.sin(a) * 1.0, rx: Math.PI, color: '#f6cb72', finish: 'metal' });
  }
  group.add(b.build('cushion'));
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  camera.position.set(0.0, 1.9, 6.6);
  camera.lookAt(0, 1.05, 0);
  return { group, camera, catPos: new THREE.Vector3(0, 0.22, 0), catScale: 1, catRotY: -0.35, tappables: [], update() {} };
}

/** nothing but the cat, sitting on the bottom edge of the view (Dream Blocks) */
function perch(): EnvBuild {
  const group = new THREE.Group();
  const shadow = contactShadow(2.1, 1.5, 0.4);
  shadow.position.y = 0.006;
  group.add(shadow);
  const camera = new THREE.PerspectiveCamera(27, 1, 0.1, 50);
  camera.position.set(0, 1.75, 6.6);
  camera.lookAt(0, 1.36, 0);
  return { group, camera, catPos: new THREE.Vector3(0, 0, 0), catScale: 1, catRotY: 0.22, tappables: [], update() {} };
}

function podium(): EnvBuild {
  const env = pedestal();
  env.camera.position.set(0, 2.0, 7.4);
  env.camera.lookAt(0, 1.1, 0);
  return env;
}

export function buildEnvironment(kind: EnvKind): EnvBuild {
  switch (kind) {
    case 'garden':
      return garden();
    case 'shore':
      return shore();
    case 'island':
      return island();
    case 'pedestal':
      return pedestal();
    case 'cushion':
      return cushionEnv();
    case 'podium':
      return podium();
    case 'perch':
      return perch();
    case 'doom':
      return doom();
    case 'london':
      return london();
    case 'closet':
      return closet();
  }
}
