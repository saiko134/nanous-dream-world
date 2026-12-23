/**
 * The holidays in Duddley's house: snow in the garden and outside every
 * window, and around New Year garlands, balloons you can pop and the new year
 * in golden foil. Nothing here takes a place in the house: it hangs, floats or
 * lies underneath, so your own things stay where they are.
 */
import * as THREE from 'three';
import { mulberry32 } from '../core/util';
import { ModelBuilder, isShared } from '../three/builder';
import { SoftMaterial } from '../three/softMaterial';
import { tint } from '../games/dreamrooms/items/kit';
import { ROOMS } from '../config/home';
import { BACK, HEIGHT, ROOM_W } from './body';
import { FarFire, SnowPane, canvasTexture, softDot } from './snow';

const TAU = Math.PI * 2;
const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const CHEER = ['#ff6fa8', '#ffd05e', '#7fc4ff', '#8fe0b8', '#b79bff', '#ff9f6b'];

/** a white blanket over the lawn, thinner towards you, with the blue of shadows in it */
function snowField(): THREE.Mesh {
  const map = canvasTexture(512, 512, (g) => {
    const r = mulberry32(8);
    for (let i = 0; i < 260; i++) {
      const [x, y, s] = [r() * 512, r() * 470, 34 + r() * 60];
      const k = g.createRadialGradient(x, y, 0, x, y, s);
      k.addColorStop(0, 'rgba(255,255,255,0.75)');
      k.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = k;
      g.fillRect(x - s, y - s, s * 2, s * 2);
    }
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 80; i++) {
      const [x, y, s] = [r() * 512, r() * 512, 18 + r() * 40];
      const k = g.createRadialGradient(x, y, 0, x, y, s);
      k.addColorStop(0, i % 3 ? 'rgba(214,224,252,0.5)' : 'rgba(255,255,255,0.9)');
      k.addColorStop(1, 'rgba(220,228,255,0)');
      g.fillStyle = k;
      g.fillRect(x - s, y - s, s * 2, s * 2);
    }
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 260; i++) g.fillRect(r() * 512, r() * 512, 1.4, 1.4);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(6.3, 9.6), new SoftMaterial({ map, transparent: true, rough: 0.95, rim: 0, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, 0.004, 0.6);
  m.receiveShadow = true;
  m.renderOrder = -1;
  return m;
}

/** he stands behind the fence and looks into the garden */
function snowman(party: boolean): THREE.Group {
  const b = new ModelBuilder();
  const w = '#f7f9ff';
  b.sphere(0.86, { y: 0.7, sy: 0.9, color: w, finish: 'fabric', seg: 30 });
  b.sphere(0.62, { y: 1.72, sy: 0.94, color: w, finish: 'fabric', seg: 28 });
  b.sphere(0.47, { y: 2.55, color: w, finish: 'fabric', seg: 26 });
  // coal, a carrot, a scarf and two twigs
  for (const s of [-1, 1]) {
    b.sphere(0.062, { x: s * 0.16, y: 2.66, z: 0.42, color: '#2c2440', finish: 'gloss', seg: 12 });
    b.sphere(0.02, { x: s * 0.16 + 0.02, y: 2.685, z: 0.475, color: '#ffffff', finish: 'gloss', seg: 6 });
    b.sphere(0.08, { x: s * 0.29, y: 2.52, z: 0.36, sz: 0.35, ry: s * 0.6, color: '#ffc0d4', finish: 'fabric', seg: 12 });
    b.tube([V3(s * 0.55, 1.85, 0.05), V3(s * 0.95, 2.15, 0.12), V3(s * 1.2, 2.55, 0.1)], 0.038, { color: '#7d563e', seg: 10 });
    b.tube([V3(s * 1.02, 2.25, 0.12), V3(s * 1.28, 2.3, 0.14)], 0.026, { color: '#7d563e', seg: 5 });
    b.tube([V3(s * 1.12, 2.42, 0.1), V3(s * 1.02, 2.62, 0.12)], 0.024, { color: '#7d563e', seg: 5 });
  }
  for (let i = 0; i < 6; i++) {
    const a = -0.75 + i * 0.3;
    b.sphere(0.03, { x: Math.sin(a) * 0.2, y: 2.42 - Math.cos(a) * 0.09, z: 0.43 - Math.abs(a) * 0.03, color: '#2c2440', finish: 'gloss', seg: 8 });
  }
  b.cone(0.075, 0.42, { y: 2.56, z: 0.64, rx: Math.PI / 2, color: '#ff8b3d', finish: 'satin', seg: 14 });
  for (let i = 0; i < 3; i++) b.sphere(0.055, { y: 1.95 - i * 0.24, z: 0.56 + (i === 1 ? 0.02 : 0), color: '#2c2440', finish: 'gloss', seg: 10 });
  b.torus(0.4, 0.12, { y: 2.17, rx: Math.PI / 2, sy: 0.96, color: '#ff5f98', finish: 'fabric', seg: 30 });
  b.box(0.2, 0.62, 0.1, { x: 0.26, y: 1.86, z: 0.5, rz: 0.14, rx: -0.12, color: '#ff5f98', r: 0.04, finish: 'fabric' });
  for (let i = 0; i < 3; i++) b.box(0.205, 0.07, 0.105, { x: 0.242 + i * 0.024, y: 1.99 - i * 0.17, z: 0.515 - i * 0.004, rz: 0.14, rx: -0.12, color: '#ffffff', r: 0.02, finish: 'fabric' });
  if (party) {
    b.cone(0.3, 0.78, { x: 0.05, y: 3.3, rz: -0.14, color: '#8f6bff', finish: 'satin', seg: 26 });
    for (let i = 0; i < 9; i++) b.sphere(0.045, { x: 0.05 + Math.sin(i * 2.3) * (0.24 - i * 0.022), y: 3.02 + i * 0.07, z: Math.abs(Math.cos(i * 2.3)) * (0.25 - i * 0.022), color: CHEER[i % 5], finish: 'gloss', seg: 9 });
    b.sphere(0.11, { x: 0.107, y: 3.7, color: '#ffe07a', finish: 'fabric', seg: 12 });
  } else {
    b.cyl(0.42, 0.42, 0.05, { x: 0.03, y: 2.93, rz: -0.1, color: '#3b2f63', finish: 'satin', seg: 26 });
    b.cyl(0.29, 0.27, 0.44, { x: 0.05, y: 3.15, rz: -0.1, color: '#3b2f63', finish: 'satin', seg: 26 });
    b.cyl(0.295, 0.29, 0.1, { x: 0.035, y: 3.01, rz: -0.1, color: '#ff5f98', finish: 'satin', seg: 26 });
  }
  const g = b.build('snowman');
  g.traverse((o) => ((o as THREE.Mesh).castShadow = false));
  return g;
}
function snowyPine(h: number, seed: number): THREE.Group {
  const b = new ModelBuilder(true);
  const r = mulberry32(seed);
  b.cyl(0.1, 0.13, 0.6, { y: 0.3, color: '#7d563e', seg: 9 });
  for (let i = 0; i < 4; i++) {
    const y = 0.5 + i * h * 0.21;
    const w = h * (0.36 - i * 0.07);
    b.cone(w, h * 0.38, { y: y + h * 0.19, color: tint('#5fa68a', i * 0.03), finish: 'fabric', seg: 14 });
    b.cone(w * 0.9, h * 0.25, { y: y + h * 0.265, color: '#f7f9ff', finish: 'fabric', seg: 14 });
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * TAU + r();
      b.sphere(w * 0.2, { x: Math.sin(a) * w * 0.84, y: y + h * 0.045, z: Math.cos(a) * w * 0.84, sy: 0.6, color: '#f7f9ff', finish: 'fabric', seg: 7 });
    }
  }
  const g = b.build('pine');
  g.traverse((o) => ((o as THREE.Mesh).castShadow = false));
  return g;
}

/* ---------------- the party ---------------- */

/** a rope in two bows along the ceiling, with paper flags and little lamps */
function garland(seed: number): { group: THREE.Group; lamps: SoftMaterial[] } {
  const rope = new ModelBuilder();
  const colours: string[] = [];
  const half = ROOM_W / 2 - 0.06;
  const z = 0.42;
  const y = (x: number) => {
    // two bows that meet in the middle
    const u = Math.abs(((x + half) / half) % 1 || 0);
    return HEIGHT - 0.62 - Math.sin(u * Math.PI) * 0.5;
  };
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 28; i++) pts.push(V3(-half + (i / 28) * half * 2, y(-half + (i / 28) * half * 2 * 0.9999), z));
  rope.tube(pts, 0.017, { color: '#fff3dc', finish: 'fabric', seg: 56 });
  const n = 19;
  const shape = new THREE.Shape();
  shape.moveTo(-0.15, 0);
  shape.lineTo(0.15, 0);
  shape.lineTo(0, -0.34);
  const flag = new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.006, bevelSegments: 1 });
  const r = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const x = -half + ((i + 0.5) / n) * half * 2;
    const slope = Math.atan2(y(x + 0.05) - y(x - 0.05), 0.1);
    if (i % 3 === 2) {
      const color = CHEER[(colours.length + seed) % CHEER.length];
      rope.sphere(0.085, { x, y: y(x) - 0.13, z: z + 0.02, sy: 1.15, color, finish: 'glow', seg: 14, tag: `bulb${colours.length}` });
      colours.push(color);
      rope.cyl(0.035, 0.035, 0.07, { x, y: y(x) - 0.03, z: z + 0.02, color: '#e8b04e', finish: 'metal', seg: 10 });
    } else {
      rope.add(flag.clone(), { x, y: y(x) - 0.01, z: z + 0.01, rz: slope + (r() - 0.5) * 0.08, rx: -0.06, color: CHEER[(i + seed) % CHEER.length], finish: 'satin' });
    }
  }
  flag.dispose();
  for (const s of [-1, 0, 1]) rope.sphere(0.07, { x: s * half * 0.985, y: HEIGHT - 0.6, z, color: '#ffd05e', finish: 'metal', seg: 12 });
  // paper spirals from the ceiling
  for (const [x, len, c] of [
    [-1.5, 1.15, '#ffd05e'],
    [-0.55, 0.8, '#ff6fa8'],
    [0.75, 0.95, '#7fc4ff'],
    [1.75, 1.25, '#b79bff'],
  ] as const) {
    const turns: THREE.Vector3[] = [];
    for (let i = 0; i <= 44; i++) turns.push(V3(x + Math.cos(i * 0.62) * (0.03 + i * 0.0022), HEIGHT - 0.04 - (i / 44) * len, 0.95 + Math.sin(i * 0.62) * (0.03 + i * 0.0022)));
    rope.tube(turns, 0.017, { color: c, finish: 'metal', seg: 110 });
  }
  const group = rope.build('garland');
  group.position.z = BACK;
  const lamps: SoftMaterial[] = [];
  group.traverse((o) => {
    const m = o as THREE.Mesh;
    m.castShadow = false;
    if (!m.userData.glow) return;
    // every lamp twinkles in its own colour
    const mat = m.material as SoftMaterial;
    mat.emissive.set(colours[Number(m.name.slice(4))]);
    lamps.push(mat);
  });
  return { group, lamps };
}

/** the strokes of the numbers on a foil balloon */
const DIGITS: Record<string, [number, number][]> = {
  '0': [[0, 0.5], [0.24, 0.36], [0.28, 0], [0.24, -0.36], [0, -0.5], [-0.24, -0.36], [-0.28, 0], [-0.24, 0.36], [0, 0.5]],
  '1': [[-0.16, 0.3], [0.04, 0.5], [0.04, 0], [0.04, -0.5]],
  '2': [[-0.27, 0.26], [-0.16, 0.45], [0.06, 0.5], [0.26, 0.32], [0.2, 0.06], [-0.04, -0.2], [-0.28, -0.46], [0, -0.48], [0.3, -0.47]],
  '3': [[-0.24, 0.4], [0, 0.5], [0.24, 0.36], [0.2, 0.12], [0, 0.03], [0.24, -0.1], [0.27, -0.34], [0, -0.5], [-0.26, -0.38]],
  '4': [[0.14, -0.5], [0.14, 0], [0.14, 0.48], [-0.1, 0.16], [-0.3, -0.16], [0, -0.17], [0.32, -0.17]],
  '5': [[0.26, 0.48], [0, 0.48], [-0.22, 0.46], [-0.24, 0.08], [0.04, 0.12], [0.27, -0.06], [0.24, -0.36], [0, -0.5], [-0.27, -0.38]],
  '6': [[0.2, 0.46], [-0.08, 0.36], [-0.26, 0.02], [-0.26, -0.3], [0, -0.5], [0.26, -0.3], [0.2, -0.02], [-0.04, 0.05], [-0.24, -0.14]],
  '7': [[-0.28, 0.46], [0, 0.47], [0.3, 0.46], [0.18, 0.16], [0.04, -0.16], [-0.04, -0.5]],
  '8': [[0, 0.04], [-0.22, 0.2], [-0.18, 0.44], [0, 0.5], [0.18, 0.44], [0.22, 0.2], [0, 0.04], [-0.25, -0.16], [-0.22, -0.42], [0, -0.5], [0.22, -0.42], [0.25, -0.16], [0, 0.04]],
  '9': [[-0.2, -0.46], [0.08, -0.36], [0.26, -0.02], [0.26, 0.3], [0, 0.5], [-0.26, 0.3], [-0.2, 0.02], [0.04, -0.05], [0.24, 0.14]],
};
function foilDigit(d: string): THREE.Group {
  const b = new ModelBuilder();
  const pts = DIGITS[d].map(([x, y]) => V3(x, y, 0));
  const gold = '#ffce54';
  b.tube(pts, 0.125, { color: gold, finish: 'metal', seg: pts.length * 9, sz: 0.85 });
  for (const p of [pts[0], pts[pts.length - 1]]) b.sphere(0.125, { x: p.x, y: p.y, sz: 0.85, color: gold, finish: 'metal', seg: 16 });
  // the seam all around, a knot and a ribbon
  b.tube(pts.map((p) => p.clone().setZ(0.108)), 0.012, { color: '#fff1b8', finish: 'metal', seg: pts.length * 7 });
  const g = b.build('digit');
  g.traverse((o) => ((o as THREE.Mesh).castShadow = false));
  return g;
}

interface Balloon {
  room: number;
  group: THREE.Group;
  home: THREE.Vector3;
  color: string;
  ph: number;
  /** seconds until a new one floats in; 0: it is there */
  away: number;
  v: THREE.Vector3;
  off: THREE.Vector3;
}
function balloonModel(color: string): THREE.Group {
  const b = new ModelBuilder();
  b.sphere(0.34, { sy: 1.2, color, finish: 'gloss', seg: 26 });
  b.cone(0.05, 0.08, { y: -0.43, color: tint(color, -0.08), finish: 'gloss', seg: 12 });
  b.sphere(0.085, { x: -0.13, y: 0.18, z: 0.255, sx: 0.7, sy: 1.25, sz: 0.3, ry: -0.45, rz: -0.4, color: '#ffffff', finish: 'gloss', seg: 10 });
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 8; i++) pts.push(V3(Math.sin(i * 1.1) * 0.05, -0.46 - i * 0.13, Math.cos(i * 0.9) * 0.03));
  b.tube(pts, 0.009, { color: '#fff3dc', finish: 'fabric', seg: 18 });
  const g = b.build('balloon');
  g.traverse((o) => ((o as THREE.Mesh).castShadow = false));
  return g;
}

export interface PartyMode {
  snow: boolean;
  party: boolean;
  /** the evening itself: bangs in the distance */
  eve: boolean;
  year: number;
}

export class Party {
  private made: THREE.Object3D[] = [];
  private lamps: { mat: SoftMaterial; k: number }[] = [];
  private digits: { o: THREE.Object3D; ph: number; x: number }[] = [];
  private balloons: Balloon[] = [];
  private field: { mesh: THREE.InstancedMesh; p: Float32Array } | null = null;
  private back: SnowPane | null = null;
  private far: FarFire | null = null;
  private garden = ROOMS.findIndex((r) => r.id === 'garden');
  private done = new Set<number>();

  constructor(readonly mode: PartyMode) {}

  /** decorates one room, as soon as that room stands */
  dress(room: number, group: THREE.Group) {
    if (this.done.has(room)) return;
    this.done.add(room);
    const { mode } = this;
    const put = (o: THREE.Object3D) => {
      group.add(o);
      this.made.push(o);
      return o;
    };
    if (room === this.garden) {
      if (mode.snow) {
        put(snowField());
        const man = put(snowman(mode.party));
        man.position.set(1.55, 0.1, BACK - 0.95);
        man.rotation.y = -0.2;
        for (const [x, z, h, s] of [
          [-2.6, BACK - 1.1, 4.2, 3],
          [-1.35, BACK - 1.3, 3.1, 5],
          [2.95, BACK - 1.25, 3.7, 9],
        ])
          put(snowyPine(h, s)).position.set(x, 0, z);
        this.back = new SnowPane(new THREE.PlaneGeometry(9.6, 12), 5);
        this.back.mesh.position.set(0, 3.2, BACK - 1.55);
        put(this.back.mesh);
        this.snowfall(put);
      }
      if (mode.eve) {
        this.far = new FarFire(6, 4.4);
        const box = new THREE.Group();
        box.add(this.far.mesh);
        box.position.set(0, 5, BACK - 1.52);
        put(box);
      }
      if (mode.party) this.bunch(room, put, [[-2.5, 3.3, -1.9], [-2.05, 3.75, -2.1], [-2.7, 4.1, -2.0]]);
      return;
    }
    if (!mode.party) return;
    const g = garland(room);
    put(g.group);
    g.lamps.forEach((mat, k) => this.lamps.push({ mat, k: k + room }));
    this.bunch(room, put, [[-2.62, 4.55, -1.55], [-2.2, 4.95, -1.9], [-2.66, 5.2, -1.1]]);
    this.bunch(room, put, [[2.6, 4.75, -1.5], [2.22, 5.12, -1.95]]);
    // two lower ones, where you see them from close by
    this.bunch(room, put, [[-2.02, 3.35, -1.5]]);
    this.bunch(room, put, [[2.0, 3.6, -1.7]]);
    if (ROOMS[room].id === 'living')
      String(mode.year)
        .split('')
        .forEach((d, i) => {
          const o = put(foilDigit(d));
          const x = (i - 1.5) * 0.84;
          o.position.set(x, 4.62, -0.9);
          this.digits.push({ o, ph: i * 1.1, x });
        });
  }

  private bunch(room: number, put: (o: THREE.Object3D) => THREE.Object3D, at: number[][]) {
    at.forEach(([x, y, z], i) => {
      const color = CHEER[(room * 2 + i + (x > 0 ? 3 : 0)) % CHEER.length];
      const group = put(balloonModel(color)) as THREE.Group;
      this.balloons.push({ room, group, home: V3(x, y, z), color, ph: x * 3 + i * 1.7 + room, away: 0, v: V3(0, 0, 0), off: V3(0, 0, 0) });
    });
  }

  private snowfall(put: (o: THREE.Object3D) => THREE.Object3D) {
    const n = 110;
    const mat = new THREE.MeshBasicMaterial({ map: softDot(), transparent: true, depthWrite: false, toneMapped: false });
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, n);
    mesh.frustumCulled = false;
    mesh.renderOrder = 6;
    const p = new Float32Array(n * 5);
    const r = mulberry32(31);
    for (let i = 0; i < n; i++) p.set([(r() - 0.5) * 6, r() * 6, -2.4 + r() * 5.2, 0.035 + r() * r() * 0.07, r() * TAU], i * 5);
    this.field = { mesh, p };
    put(mesh);
  }

  /** the balloon under the finger */
  pick(ray: THREE.Raycaster, room: number): Balloon | null {
    let best: Balloon | null = null;
    let near = 1e9;
    const s = new THREE.Sphere(new THREE.Vector3(), 0.42);
    const p = new THREE.Vector3();
    for (const b of this.balloons) {
      if (b.room !== room || b.away) continue;
      b.group.getWorldPosition(s.center);
      if (!ray.ray.intersectSphere(s, p)) continue;
      const d = p.distanceTo(ray.ray.origin);
      if (d < near) {
        near = d;
        best = b;
      }
    }
    return best;
  }
  pop(b: Balloon) {
    b.away = 5 + Math.random() * 3;
    b.group.visible = false;
    // the neighbours feel it
    for (const o of this.balloons) {
      if (o === b || o.room !== b.room) continue;
      const d = o.home.distanceTo(b.home);
      if (d < 1.4) o.v.add(o.home.clone().sub(b.home).normalize().multiplyScalar(2.2 / (0.5 + d)));
    }
  }

  private static M = new THREE.Matrix4();
  update(dt: number, t: number, seen: (room: number) => boolean) {
    for (const l of this.lamps) l.mat.emissiveIntensity = 0.6 + Math.sin(t * 2.2 + l.k * Math.PI) * 0.4;
    for (const d of this.digits) {
      d.o.position.y = 4.62 + Math.sin(t * 1.1 + d.ph) * 0.07;
      d.o.rotation.set(0, Math.sin(t * 0.7 + d.ph) * 0.28, Math.sin(t * 0.9 + d.ph * 2) * 0.06);
    }
    for (const b of this.balloons) {
      if (!seen(b.room)) continue;
      if (b.away > 0) {
        b.away = Math.max(0, b.away - dt);
        if (b.away) continue;
        // a new one comes up from below
        b.group.visible = true;
        b.off.set(0, -5, 0);
        b.v.set(0, 0, 0);
      }
      // a slow spring: it drifts, and comes back
      b.v.addScaledVector(b.off, -3.2 * dt).multiplyScalar(Math.exp(-1.5 * dt));
      b.off.addScaledVector(b.v, dt);
      const w = Math.sin(t * 0.9 + b.ph);
      b.group.position.set(b.home.x + b.off.x + w * 0.05, b.home.y + b.off.y + Math.sin(t * 1.3 + b.ph * 2) * 0.05, b.home.z + b.off.z);
      b.group.rotation.set(0, 0, -w * 0.07 - b.v.x * 0.15);
    }
    if (!seen(this.garden)) return;
    this.back?.update(t);
    this.far?.update(dt);
    if (!this.field) return;
    const { mesh, p } = this.field;
    const { M } = Party;
    for (let i = 0; i < mesh.count; i++) {
      const k = i * 5;
      const s = p[k + 3];
      p[k + 1] -= dt * (0.5 + s * 6);
      if (p[k + 1] < 0) p[k + 1] += 6;
      M.makeScale(s, s, s).setPosition(p[k] + Math.sin(t * 0.8 + p[k + 4]) * 0.22, p[k + 1], p[k + 2]);
      mesh.setMatrixAt(i, M);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    for (const o of this.made) {
      o.removeFromParent();
      const all: THREE.Mesh[] = [];
      o.traverse((x) => (x as THREE.Mesh).isMesh && all.push(x as THREE.Mesh));
      for (const m of all) {
        m.geometry?.dispose();
        for (const mat of [m.material].flat() as SoftMaterial[]) {
          if (!mat || isShared(mat)) continue;
          if (mat.map && mat.map !== softDot()) mat.map.dispose();
          mat.dispose();
        }
      }
    }
    this.back?.dispose();
    this.far?.dispose();
    this.field?.mesh.dispose();
  }
}
