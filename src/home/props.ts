/** Everything in Duddley's house that is not in the furniture library: tub, sponge, shower, towel, toys, windows. */
import * as THREE from 'three';
import { ModelBuilder, heartShape } from '../three/builder';
import { tint } from '../games/dreamrooms/items/kit';
import { SoftMaterial } from '../three/softMaterial';
import { gardenView, type Sky } from './outside';
import { mulberry32 } from '../core/util';
import { partyHour } from '../config/newyear';
import { FarFire, SnowPane } from './snow';

const TAU = Math.PI * 2;

/* ---------------- bathroom ---------------- */

export const TUB = { r: 1.2, h: 0.6, floor: 0.16, water: 0.5 };

/** the royal version of his two bowls */
export function makeBowls(metal: string): THREE.Group {
  const b = new ModelBuilder();
  b.box(1.18, 0.035, 0.64, { y: 0.018, color: '#b04a6c', r: 0.015, finish: 'fabric' });
  b.box(1.06, 0.012, 0.52, { y: 0.038, color: '#c9607f', r: 0.01, finish: 'fabric' });
  for (const x of [-0.28, 0.28]) {
    b.lathe(
      [
        [0.235, 0.04],
        [0.225, 0.075],
        [0.185, 0.17],
        [0.2, 0.205],
        [0.185, 0.215],
        [0.165, 0.195],
      ],
      { x, color: metal, finish: 'metal', seg: 30 },
    );
    b.cyl(0.17, 0.17, 0.015, { x, y: 0.188, color: x < 0 ? '#b5794a' : '#8fd8ff', finish: x < 0 ? 'fabric' : 'gloss', seg: 22 });
    // a paw on both of them
    b.sphere(0.034, { x, y: 0.105, z: 0.212, sz: 0.4, sy: 0.85, color: '#fff3cd', finish: 'gloss', seg: 10 });
    for (const [dx, dy] of [
      [-0.04, 0.135],
      [-0.014, 0.153],
      [0.014, 0.153],
      [0.04, 0.135],
    ] as const)
      b.sphere(0.013, { x: x + dx, y: dy, z: 0.203, sz: 0.5, color: '#fff3cd', finish: 'gloss', seg: 8 });
  }
  for (let i = 0; i < 9; i++)
    b.sphere(0.036, { x: -0.28 + Math.cos(i * 2.4) * (i ? 0.09 : 0), y: 0.212 + (i % 3) * 0.008, z: Math.sin(i * 2.4) * (i ? 0.09 : 0), sy: 0.65, color: i % 2 ? '#c98a58' : '#a8683c', seg: 8 });
  return b.build('bowls');
}

export function makeTub(outer: string, inner: string): THREE.Group {
  const b = new ModelBuilder();
  const { r, h } = TUB;
  const gold = '#e8b04e';
  b.lathe(
    [
      [0, 0.1],
      [r * 0.66, 0.1],
      [r * 0.88, 0.18],
      [r * 0.99, 0.36],
      [r * 1.03, h - 0.04],
      [r * 1.09, h - 0.02],
      [r * 1.1, h + 0.04],
      [r * 1.04, h + 0.07],
      [r * 0.98, h + 0.03],
    ],
    { color: outer, finish: 'gloss', seg: 48 },
  );
  b.lathe(
    [
      [r * 0.99, h + 0.04],
      [r * 0.93, h - 0.06],
      [r * 0.9, 0.36],
      [r * 0.78, 0.2],
      [0, 0.15],
    ],
    { color: inner, finish: 'satin', seg: 48 },
  );
  // golden band, paw feet and a little paw on the front
  b.torus(r * 1.02, 0.02, { y: 0.47, rx: Math.PI / 2, color: gold, finish: 'metal', seg: 48 });
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const x = Math.cos(a) * r * 0.74;
    const z = Math.sin(a) * r * 0.74;
    b.sphere(0.12, { x, y: 0.09, z, sy: 0.8, color: gold, finish: 'metal', seg: 14 });
    for (const s of [-1, 0, 1]) b.sphere(0.05, { x: x + Math.cos(a + s * 0.5) * 0.12, y: 0.045, z: z + Math.sin(a + s * 0.5) * 0.12, color: gold, finish: 'metal', seg: 10 });
  }
  b.sphere(0.075, { y: 0.26, z: r * 0.95, sz: 0.3, sy: 0.85, rx: -0.4, color: '#ffffff', finish: 'gloss', seg: 14 });
  for (const [x, y] of [
    [-0.085, 0.33],
    [-0.03, 0.37],
    [0.03, 0.37],
    [0.085, 0.33],
  ] as const)
    b.sphere(0.029, { x, y, z: r * 0.985, sz: 0.4, color: '#ffffff', finish: 'gloss', seg: 10 });
  // tap at the back
  b.tube(
    [
      new THREE.Vector3(0.62, 0.1, -r * 1.05),
      new THREE.Vector3(0.62, 1.05, -r * 1.05),
      new THREE.Vector3(0.62, 1.22, -r * 0.95),
      new THREE.Vector3(0.62, 1.2, -r * 0.78),
      new THREE.Vector3(0.62, 1.08, -r * 0.74),
    ],
    0.045,
    { color: gold, finish: 'metal' },
  );
  for (const s of [-1, 1]) {
    b.cyl(0.03, 0.03, 0.18, { x: 0.62 + s * 0.13, y: 1.0, z: -r * 1.05, rz: Math.PI / 2, color: gold, finish: 'metal', seg: 10 });
    b.sphere(0.06, { x: 0.62 + s * 0.23, y: 1.0, z: -r * 1.05, color: s < 0 ? '#ff9fb8' : '#9fd3ff', finish: 'gloss', seg: 12 });
  }
  return b.build('tub');
}

/** the water in the tub, with a slow shimmer */
export function makeWater(): { mesh: THREE.Mesh; update(t: number): void } {
  const geo = new THREE.CircleGeometry(TUB.r * 0.9, 40);
  geo.rotateX(-Math.PI / 2);
  const mat = new SoftMaterial({ color: '#9fdcf5', rough: 0.12, transparent: true, opacity: 0.86, depthWrite: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return {
    mesh,
    update(t) {
      mesh.rotation.y = Math.sin(t * 0.3) * 0.2;
      mesh.position.y = TUB.water + Math.sin(t * 1.7) * 0.012;
    },
  };
}

export function makeSponge(): THREE.Group {
  const b = new ModelBuilder();
  b.box(0.5, 0.17, 0.34, { color: '#ffd76a', top: '#ffe39a', r: 0.07, seg: 3, finish: 'fabric' });
  b.box(0.5, 0.09, 0.34, { y: 0.12, color: '#ff9fbf', r: 0.045, seg: 3, finish: 'fabric' });
  const rand = mulberry32(4);
  for (let i = 0; i < 18; i++) b.sphere(0.016 + rand() * 0.02, { x: (rand() - 0.5) * 0.4, y: (rand() - 0.5) * 0.1, z: 0.168, sz: 0.25, color: '#e8b745', seg: 8 });
  // a cap of foam
  for (let i = 0; i < 9; i++) b.sphere(0.05 + rand() * 0.045, { x: (rand() - 0.5) * 0.42, y: -0.1 - rand() * 0.03, z: (rand() - 0.5) * 0.26, color: '#ffffff', finish: 'satin', seg: 12 });
  return b.build('sponge');
}

export function makeShower(): THREE.Group {
  const b = new ModelBuilder();
  const gold = '#e8b04e';
  b.cyl(0.13, 0.27, 0.12, { y: 0.06, color: '#ffffff', finish: 'gloss', seg: 28 });
  b.cyl(0.27, 0.27, 0.05, { y: -0.02, color: gold, finish: 'metal', seg: 28 });
  b.cyl(0.24, 0.24, 0.02, { y: -0.05, color: '#dfe9f7', finish: 'satin', seg: 28 });
  for (let i = 0; i < 13; i++) {
    const r = i === 0 ? 0 : i < 5 ? 0.09 : 0.18;
    const a = i * 0.785;
    b.sphere(0.014, { x: Math.cos(a) * r, y: -0.062, z: Math.sin(a) * r, color: '#8fa9cc', seg: 6 });
  }
  // the handle goes up and out of sight, with its hose
  b.capsule(0.07, 0.5, { x: 0.22, y: 0.36, rz: -0.7, color: '#ffb0ca', finish: 'gloss' });
  b.tube([new THREE.Vector3(0.4, 0.56, 0), new THREE.Vector3(0.62, 0.86, 0), new THREE.Vector3(0.66, 1.6, -0.1), new THREE.Vector3(0.5, 3.6, -0.3)], 0.04, {
    color: '#dfe5f0',
    finish: 'metal',
    seg: 26,
  });
  return b.build('shower');
}

export function makeTowel(): THREE.Group {
  const b = new ModelBuilder();
  const c = '#a9e8d5';
  b.box(0.72, 0.2, 0.42, { color: c, top: '#c9f3e6', r: 0.09, seg: 3, finish: 'fabric' });
  b.box(0.7, 0.16, 0.4, { y: 0.15, color: '#bdf0e0', top: '#dcf9f0', r: 0.075, seg: 3, finish: 'fabric' });
  for (const x of [-0.24, 0.24]) b.box(0.05, 0.215, 0.43, { x, color: '#ffffff', r: 0.02, finish: 'fabric' });
  b.shape(heartShape(0.13), 0.02, { y: 0.05, z: 0.215, color: '#ff9fbf', finish: 'fabric', bevel: 0.01 });
  return b.build('towel');
}

/* ---------------- toys ---------------- */

export function makeYarn(color = '#ff8fb3', dark = '#e8699a'): THREE.Group {
  const b = new ModelBuilder();
  b.sphere(0.3, { color, finish: 'fabric', seg: 26 });
  const rand = mulberry32(8);
  for (let i = 0; i < 15; i++) b.torus(0.288, 0.024, { rx: rand() * Math.PI, ry: rand() * Math.PI, rz: rand() * Math.PI, color: i % 3 ? color : dark, finish: 'fabric', seg: 26 });
  const g = b.build('yarn');
  g.traverse((o) => ((o as THREE.Mesh).castShadow = true));
  return g;
}

export function makeFeather(): THREE.Group {
  const b = new ModelBuilder();
  const leaf = (len: number, w: number) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(-w, -len * 0.25, -w, -len * 0.8, 0, -len);
    s.bezierCurveTo(w, -len * 0.8, w, -len * 0.25, 0, 0);
    return s;
  };
  const colors = ['#8fd3ff', '#ff9fc4', '#c6a9ff', '#ffe08a', '#9fe8cb'];
  colors.forEach((color, i) => {
    const a = (i - 2) * 0.34;
    b.shape(leaf(0.62 - Math.abs(i - 2) * 0.07, 0.1), 0.012, { y: -0.05, z: -Math.abs(i - 2) * 0.03, rz: a, color, top: color, finish: 'fabric', bevel: 0.008 });
    b.capsule(0.009, 0.4, { x: Math.sin(a) * 0.27, y: -0.05 - Math.cos(a) * 0.27, z: 0.016 - Math.abs(i - 2) * 0.03, rz: a, color: '#ffffff' });
  });
  b.sphere(0.075, { y: 0, color: '#f0bd55', finish: 'metal', seg: 16 });
  b.torus(0.03, 0.01, { y: 0.085, color: '#f0bd55', finish: 'metal', seg: 12 });
  return b.build('feather');
}

export function makeBox(): { group: THREE.Group; lid: THREE.Object3D } {
  const card = '#d9a874';
  const w = 1.16;
  const h = 0.98;
  const t = 0.05;
  const b = new ModelBuilder();
  b.box(w, t, w, { y: t / 2, color: '#b98653', r: 0.01 });
  b.box(w, h, t, { y: h / 2, z: w / 2, color: card, top: '#e2b582', r: 0.015 });
  b.box(w, h, t, { y: h / 2, z: -w / 2, color: '#c4935f', r: 0.015 });
  for (const s of [-1, 1]) b.box(t, h, w, { x: (s * w) / 2, y: h / 2, color: '#cf9d69', r: 0.015 });
  // tape and a paw stamp
  b.box(0.2, h * 0.34, 0.012, { y: h * 0.83, z: w / 2 + 0.028, color: '#f0d3a4', r: 0.004 });
  b.sphere(0.11, { y: 0.34, z: w / 2 + 0.02, sz: 0.12, sy: 0.85, color: '#8a5a34', seg: 14 });
  for (const [x, y] of [
    [-0.13, 0.46],
    [-0.05, 0.53],
    [0.05, 0.53],
    [0.13, 0.46],
  ] as const)
    b.sphere(0.042, { x, y, z: w / 2 + 0.022, sz: 0.2, color: '#8a5a34', seg: 9 });
  const group = b.build('box');
  const l = new ModelBuilder();
  l.box(w + 0.08, 0.09, w + 0.08, { y: 0.045, color: '#e2b582', top: '#ecc597', r: 0.02 });
  l.box(0.2, 0.012, w + 0.09, { y: 0.095, color: '#f0d3a4', r: 0.004 });
  const lid = l.build('lid');
  lid.position.y = h;
  group.add(lid);
  return { group, lid };
}

/* ---------------- bedroom ---------------- */

/** the blanket that is tucked over him */
export function makeBlanket(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(1, 30, 16, 0, TAU, 0, Math.PI * 0.52);
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#a894ea';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < 4; k++) {
      g.fillStyle = (i + k) % 2 ? '#b9a7f2' : '#9c87e2';
      g.fillRect(i * 64, k * 64, 64, 64);
      g.fillStyle = (i + k) % 2 ? '#ffe39a' : '#ffd0e2';
      g.beginPath();
      for (let p = 0; p < 10; p++) {
        const a = (p / 10) * TAU - Math.PI / 2;
        const r = p % 2 ? 6 : 14;
        g.lineTo(i * 64 + 32 + Math.cos(a) * r, k * 64 + 32 + Math.sin(a) * r);
      }
      g.fill();
    }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 1.6);
  const m = new THREE.Mesh(geo, new SoftMaterial({ map, rough: 0.95, rim: 0.2, side: THREE.DoubleSide }));
  m.castShadow = m.receiveShadow = true;
  m.name = 'blanket';
  return m;
}

/* ---------------- the house itself ---------------- */

/** what it looks like outside, by the player's own clock */
export const skyNow = (hour = partyHour()): 'dawn' | 'day' | 'sunset' | 'night' =>
  hour < 6 || hour >= 21 ? 'night' : hour < 9 ? 'dawn' : hour < 17 ? 'day' : hour < 20 ? 'sunset' : 'night';

/** the window looks out over the garden: the same painting, only the part you see from here */
function lookOut(geo: THREE.BufferGeometry) {
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.3 + uv.getX(i) * 0.56, 0.3 + uv.getY(i) * 0.5);
  return geo;
}

/** A round one for the attic feeling: no curtains, but a box full of flowers. */
function roundWindow(r: number, frame: string, bloom: string): THREE.Group {
  const b = new ModelBuilder();
  b.torus(r, 0.1, { y: r, z: 0.05, color: frame, finish: 'satin', seg: 48 });
  b.torus(r + 0.1, 0.035, { y: r, z: 0.03, color: tint(frame, -0.08), finish: 'satin', seg: 48 });
  b.box(0.06, r * 2, 0.05, { y: r, z: 0.05, color: frame, r: 0.015, finish: 'satin' });
  b.box(r * 2, 0.06, 0.05, { y: r, z: 0.05, color: frame, r: 0.015, finish: 'satin' });
  b.box(1.36, 0.26, 0.3, { y: -0.12, z: 0.18, color: tint(frame, -0.04), r: 0.04, finish: 'satin' });
  const rand = mulberry32(6);
  for (let i = 0; i < 26; i++)
    b.sphere(0.07 + rand() * 0.04, { x: (rand() - 0.5) * 1.24, y: 0.03 + rand() * 0.1, z: 0.12 + rand() * 0.18, sy: 0.8, color: tint('#7fc77a', (rand() - 0.5) * 0.12), finish: 'fabric', seg: 8 });
  for (let i = 0; i < 11; i++) b.sphere(0.055, { x: -0.56 + i * 0.112, y: 0.13 + (i % 3) * 0.05, z: 0.26 + (i % 2) * 0.05, sy: 0.75, color: i % 3 ? bloom : '#ffffff', finish: 'fabric', seg: 9 });
  return b.build('window');
}

export function makeWindow(w: number, h: number, frame: string, curtain: string, round = false): { group: THREE.Group; setSky(k: Sky, snow: boolean, eve?: boolean): void; close(k: number): void; tick(dt: number, t: number): void } {
  const group = new THREE.Group();
  /** what moves outside: only there in the holidays */
  let fall: SnowPane | null = null;
  let fire: FarFire | null = null;
  const outside = (snow: boolean, eve: boolean) => {
    const r = round ? h * 0.44 : 0;
    const y = round ? r + 0.16 : h / 2;
    if (snow && !fall) {
      fall = new SnowPane(round ? new THREE.CircleGeometry(r, 30) : new THREE.PlaneGeometry(w, h), 1.3);
      fall.mesh.position.set(0, y, 0.022);
      group.add(fall.mesh);
    }
    if (eve && !fire) {
      fire = round ? new FarFire(r * 1.3, r * 1.3) : new FarFire(w, h);
      const box = new THREE.Group();
      box.position.set(0, y, 0.021);
      box.add(fire.mesh);
      group.add(box);
    }
    if (fall) fall.mesh.visible = snow;
    if (!eve && fire) {
      fire.mesh.parent?.removeFromParent();
      fire.dispose();
      fire = null;
    }
  };
  const tick = (dt: number, t: number) => {
    fall?.update(t);
    fire?.update(dt);
  };
  const mat = new SoftMaterial({ emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.4 });
  const setSky = (k: Sky, snow: boolean, eve = false) => {
    outside(snow, eve);
    const t = gardenView(k, snow);
    mat.map = t;
    mat.emissiveMap = t;
    mat.needsUpdate = true;
  };
  if (round) {
    const r = h * 0.44;
    const pane = new THREE.Mesh(lookOut(new THREE.CircleGeometry(r, 40)), mat);
    pane.position.set(0, r + 0.16, 0.02);
    const parts = roundWindow(r, frame, curtain);
    parts.position.y = 0.16;
    parts.traverse((x) => ((x as THREE.Mesh).castShadow = false));
    group.add(pane, parts);
    return { group, setSky, tick, close: (k) => void (mat.emissiveIntensity = 0.4 - k * 0.3) };
  }
  const pane = new THREE.Mesh(lookOut(new THREE.PlaneGeometry(w, h)), mat);
  pane.position.set(0, h / 2, 0.02);
  group.add(pane);
  const b = new ModelBuilder();
  const f = 0.11;
  for (const s of [-1, 1]) b.box(f, h + f * 2, 0.12, { x: s * (w / 2 + f / 2), y: h / 2, z: 0.05, color: frame, r: 0.03, finish: 'satin' });
  b.box(w + f * 2, f, 0.12, { y: h + f / 2, z: 0.05, color: frame, r: 0.03, finish: 'satin' });
  b.box(0.06, h, 0.05, { y: h / 2, z: 0.05, color: frame, r: 0.015, finish: 'satin' });
  b.box(w, 0.06, 0.05, { y: h * 0.56, z: 0.05, color: frame, r: 0.015, finish: 'satin' });
  b.box(w + 0.42, 0.1, 0.36, { y: -0.05, z: 0.18, color: frame, r: 0.035, finish: 'satin' });
  // curtains in folds, tied back with a golden cord
  const c = new ModelBuilder();
  b.capsule(0.035, w + 0.7, { y: h + 0.3, z: 0.2, rz: Math.PI / 2, color: '#e8b04e', finish: 'metal' });
  for (const s of [-1, 1]) {
    b.sphere(0.075, { x: s * (w / 2 + 0.42), y: h + 0.3, z: 0.2, color: '#e8b04e', finish: 'metal', seg: 12 });
    for (let i = 0; i < 4; i++) {
      const x = s * (w / 2 + 0.24 - i * 0.12);
      const pull = i * 0.115;
      c.tube(
        [
          new THREE.Vector3(x, h + 0.27, 0.2),
          new THREE.Vector3(x + s * pull * 0.25, h * 0.75, 0.21),
          new THREE.Vector3(x + s * pull, h * 0.36, 0.2),
          new THREE.Vector3(x + s * pull * 0.75, -0.3, 0.2),
        ],
        0.082,
        { color: curtain, finish: 'fabric', seg: 14 },
      );
    }
    c.torus(0.15, 0.025, { x: s * (w / 2 + 0.25), y: h * 0.36, z: 0.2, rx: Math.PI / 2, sy: 0.8, color: '#e8b04e', finish: 'metal', seg: 16 });
  }
  const parts = b.build('window');
  const tied = c.build('curtains');
  for (const o of [parts, tied]) o.traverse((x) => ((x as THREE.Mesh).castShadow = false));
  group.add(parts, tied);
  /** the same curtains, drawn: made the first time somebody goes to sleep */
  let drawn: THREE.Object3D[] | null = null;
  const draw = () =>
    [-1, 1].map((s) => {
      const d = new ModelBuilder();
      const wide = w / 2 + 0.36;
      for (let i = 0; i < 8; i++) d.capsule(0.095, h + 0.42, { x: -s * (0.06 + (i / 8) * wide), y: h / 2, z: 0.2 + (i % 2) * 0.035, color: i % 2 ? curtain : tint(curtain, 0.05), finish: 'fabric' });
      const half = d.build('drawn');
      half.position.x = s * (w / 2 + 0.36);
      half.traverse((x) => ((x as THREE.Mesh).castShadow = false));
      group.add(half);
      return half;
    });
  return {
    group,
    /** 0: tied back · 1: closed */
    close(k) {
      if (!drawn && k < 0.05) return;
      drawn ??= draw();
      tied.visible = k < 0.05;
      for (const half of drawn) {
        half.visible = k >= 0.05;
        half.scale.x = 0.3 + 0.7 * k;
      }
      mat.emissiveIntensity = 0.4 - k * 0.3;
    },
    setSky,
    tick,
  };
}

/** a lamp on a cord; the shade is a part of its own, so it can go out */
export function makePendant(color: string): THREE.Group {
  const b = new ModelBuilder();
  b.cyl(0.018, 0.018, 1.2, { y: 1.0, color: '#7b6aa8', seg: 8 });
  b.cyl(0.12, 0.12, 0.05, { y: 1.58, color: '#fff6e8', seg: 16 });
  b.lathe(
    [
      [0.08, 0.42],
      [0.2, 0.38],
      [0.44, 0.1],
      [0.5, 0],
      [0.46, 0],
      [0.4, 0.1],
      [0.16, 0.34],
    ],
    { color, finish: 'satin', seg: 30 },
  );
  b.sphere(0.17, { y: 0.06, color: '#fff3cf', finish: 'glow', seg: 18, tag: 'bulb' });
  const g = b.build('pendant');
  g.traverse((o) => ((o as THREE.Mesh).castShadow = false));
  return g;
}
