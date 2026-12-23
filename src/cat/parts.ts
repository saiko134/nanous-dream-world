/**
 * Building blocks for everything the cat can wear: shared materials, the
 * clothing that follows its body, and plates that follow the shape of its head.
 */
import * as THREE from 'three';

import type { Cat } from './CatRig';

/* ---------------- shared materials ---------------- */

let _gold: THREE.MeshStandardMaterial | null = null;
export const gold = () =>
  (_gold ??= new THREE.MeshStandardMaterial({ color: '#f4c867', metalness: 0.95, roughness: 0.26, emissive: '#5a3a08', emissiveIntensity: 0.18 }));
export const glowGold = () => new THREE.MeshStandardMaterial({ color: '#ffe7a3', metalness: 0.4, roughness: 0.3, emissive: '#ffcf6a', emissiveIntensity: 1.1 });
export const gem = (c: string) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.05, metalness: 0, clearcoat: 1, emissive: c, emissiveIntensity: 0.25 });
export const satin = (c: string) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.38, sheen: 1, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.3, clearcoat: 0.3 });
export const cloth = (map: THREE.Texture, rough = 0.92) => new THREE.MeshStandardMaterial({ map, roughness: rough, side: THREE.DoubleSide });
export const plain = (c: string, rough = 0.7) => new THREE.MeshStandardMaterial({ color: c, roughness: rough });

export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D, p: [number, number, number] = [0, 0, 0], r: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...p);
  m.rotation.set(...r);
  m.scale.set(...s);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** A clothing shell that follows the torso lathe, slightly inflated. */
export function bodyShell(cat: Cat, mat: THREE.Material, inflate = 0.05, top = 0.97): THREE.Mesh {
  const prof: [number, number][] = [
    [0.47, 0.0],
    [0.62, 0.1],
    [0.66, 0.3],
    [0.62, 0.5],
    [0.53, 0.72],
    [0.41, 0.9],
    [0.33, top],
  ];
  const geo = new THREE.LatheGeometry(
    prof.map(([r, y]) => new THREE.Vector2(r + inflate, y)),
    40,
  );
  return mesh(geo, mat, cat.anchors.body);
}

export function sleeves(cat: Cat, mat: THREE.Material, cuffMat?: THREE.Material) {
  const out: THREE.Mesh[] = [];
  for (const a of [cat.anchors.legFL, cat.anchors.legFR]) {
    out.push(mesh(new THREE.CylinderGeometry(0.135, 0.15, 0.46, 20, 1, true), mat, a, [0, -0.22, 0]));
    if (cuffMat) out.push(mesh(new THREE.TorusGeometry(0.145, 0.04, 8, 22), cuffMat, a, [0, -0.45, 0], [Math.PI / 2, 0, 0]));
  }
  return out;
}

/** Cape/cloak: open cone hanging from the neck around the back. */
export function cape(cat: Cat, mat: THREE.Material, trimMat: THREE.Material) {
  const g = new THREE.Group();
  g.position.set(0, -0.02, -0.02);
  cat.anchors.neck.add(g);
  const L = 3.7;
  const geo = new THREE.CylinderGeometry(0.36, 0.86, 1.02, 36, 6, true, Math.PI - L / 2, L);
  // gentle folds
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ang = Math.atan2(x, z);
    const k = (0.5 - y / 1.02) * 0.06;
    const r = Math.hypot(x, z) + Math.sin(ang * 7) * k;
    pos.setXYZ(i, Math.sin(ang) * r, y, Math.cos(ang) * r);
  }
  geo.computeVertexNormals();
  const c = mesh(geo, mat, g, [0, -0.5, 0]);
  const trim = mesh(new THREE.TorusGeometry(0.86, 0.035, 8, 48, L), trimMat, g, [0, -1.0, 0], [Math.PI / 2, 0, 0]);
  trim.rotation.z = -(Math.PI - L / 2) - Math.PI / 2 + Math.PI;
  trim.rotation.set(Math.PI / 2, 0, Math.PI / 2 - (Math.PI - L / 2) - L);
  return { group: g, mesh: c, trim };
}

/* ================================================================== */
/* Shapes that follow the cat                                           */
/* ================================================================== */

type V3 = [number, number, number];

/** shapes that take some work to compute are made once and then reused */
const made = new Map<string, THREE.BufferGeometry>();
export function once(key: string, build: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = made.get(key);
  if (!g) made.set(key, (g = build()));
  return g;
}

/** A round bead, one unit in radius. Pack it and it gets as many corners as its size needs. */
export const beadGeo = () =>
  once('dot', () => {
    const g = new THREE.SphereGeometry(1, 18, 13);
    g.userData.bead = true;
    return g;
  });
const BEADS = [
  [0.024, 8, 6],
  [0.046, 10, 7],
  [0.09, 14, 9],
] as const;
const beadFor = (r: number) => {
  const l = BEADS.find(([max]) => r < max);
  return l ? once(`dot${l[1]}`, () => new THREE.SphereGeometry(1, l[1], l[2])) : beadGeo();
};

/** a group in the head's own space (the head-top anchor sits 0.97 above it) */
export function onHead(cat: Cat, parts: THREE.Object3D[]): THREE.Group {
  const g = new THREE.Group();
  g.position.y = -0.97;
  cat.anchors.headTop.add(g);
  parts.push(g);
  return g;
}

/** middle of the head: every direction from here meets the head's surface once */
export const HEAD_MID = new THREE.Vector3(0, 0.38, 0.06);
/** the round shapes the head is made of (CatRig): middle and radii */
const HEAD_BALLS: [V3, V3][] = [
  [[0, 0.42, 0.02], [0.67, 0.583, 0.608]],
  [[0.3, 0.25, 0.2], [0.324, 0.246, 0.258]],
  [[-0.3, 0.25, 0.2], [0.324, 0.246, 0.258]],
  [[0, 0.23, 0.47], [0.221, 0.129, 0.112]],
  [[0, 0.1, 0.42], [0.12, 0.12, 0.12]],
];

/** roughly how far outside the head a point is (negative = inside), with soft transitions */
function headField(x: number, y: number, z: number): number {
  let d = 9;
  const k = 0.09;
  for (const [c, r] of HEAD_BALLS) {
    const px = x - c[0];
    const py = y - c[1];
    const pz = z - c[2];
    const k0 = Math.hypot(px / r[0], py / r[1], pz / r[2]);
    const k1 = Math.hypot(px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2]));
    const e = k1 < 1e-6 ? -r[0] : (k0 * (k0 - 1)) / k1;
    const h = Math.max(k - Math.abs(d - e), 0) / k;
    d = Math.min(d, e) - (h * h * k) / 4;
  }
  return d;
}

/** the point of the head's surface in this direction, lifted by `off` */
export function headAt(dir: THREE.Vector3, off = 0, out = new THREE.Vector3()): THREE.Vector3 {
  const at = (t: number) => headField(HEAD_MID.x + dir.x * t, HEAD_MID.y + dir.y * t, HEAD_MID.z + dir.z * t);
  // the field tells about how far the surface still is, so a few steps are enough
  let hi = 1.0;
  let dHi = at(hi);
  let lo = hi;
  let dLo = dHi;
  while (lo > 0.1 && dLo > 0) {
    hi = lo;
    dHi = dLo;
    lo -= Math.max(0.01, dLo * 1.05);
    dLo = at(lo);
  }
  for (let i = 0; i < 4 && hi - lo > 1e-4; i++) {
    const m = lo + (hi - lo) * Math.min(0.95, Math.max(0.05, dLo / (dLo - dHi)));
    const d = at(m);
    if (d > 0) {
      hi = m;
      dHi = d;
    } else {
      lo = m;
      dLo = d;
    }
    if (Math.abs(d) < 2e-4) {
      lo = hi = m;
      break;
    }
  }
  return out.copy(HEAD_MID).addScaledVector(dir, (hi === lo ? hi : lo + (hi - lo) * (dLo / (dLo - dHi || 1))) + off);
}

/** a direction from the middle of the head: yaw to the side (+ = the cat's left), pitch upwards */
export const aim = (yaw: number, pitch: number, out = new THREE.Vector3()) => out.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
export const headYP = (yaw: number, pitch: number, off = 0) => headAt(aim(yaw, pitch), off);

/** turns an object so that its +z looks away from the head at this spot */
export function faceOut(o: THREE.Object3D, yaw: number, pitch: number, off = 0) {
  const e = 0.03;
  const p = headYP(yaw, pitch, off);
  const a = headYP(yaw + e, pitch, off).sub(p);
  const b = headYP(yaw, pitch + e, off).sub(p);
  const n = a.clone().cross(b).normalize();
  const x = a.normalize();
  const y = n.clone().cross(x).normalize();
  o.position.copy(p);
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, n));
  return o;
}

/**
 * A solid plate: an outer and an inner surface over the same grid, closed all
 * around. `at(u, v, side)` gives the points (side 1 = outside, 0 = inside).
 */
export function slab(nu: number, nv: number, at: (u: number, v: number, side: 0 | 1) => THREE.Vector3, skip?: (u: number, v: number) => boolean): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const row = nu + 1;
  const grid: THREE.Vector3[][] = [[], []];
  for (const side of [1, 0] as const) {
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const p = at(i / nu, j / nv, side);
        grid[side].push(p);
        pos.push(p.x, p.y, p.z);
        uv.push(i / nu, j / nv);
      }
  }
  const N = row * (nv + 1);
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      if (skip?.((i + 0.5) / nu, (j + 0.5) / nv)) continue;
      const a = j * row + i;
      idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
      idx.push(N + a, N + a + row, N + a + 1, N + a + 1, N + a + row, N + a + row + 1);
    }
  // the edges get corners of their own, so they stay crisp
  const rim: number[] = [];
  for (let i = 0; i < nu; i++) rim.push(i);
  for (let j = 0; j < nv; j++) rim.push(j * row + nu);
  for (let i = nu; i > 0; i--) rim.push(nv * row + i);
  for (let j = nv; j > 0; j--) rim.push(j * row);
  const base = pos.length / 3;
  for (const k of [...rim, rim[0]]) {
    for (const side of [1, 0] as const) {
      const p = grid[side][k];
      pos.push(p.x, p.y, p.z);
      uv.push((k % row) / nu, Math.floor(k / row) / nv);
    }
  }
  for (let k = 0; k < rim.length; k++) {
    const a = base + k * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  // which way is out? compare one face in the middle with the direction of the plate
  const m = Math.floor(nv / 2) * row + Math.floor(nu / 2);
  const n = grid[1][m + 1].clone().sub(grid[1][m]).cross(grid[1][m + row].clone().sub(grid[1][m]));
  if (n.dot(grid[1][m].clone().sub(grid[0][m])) < 0) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** a plate on the head: the part between two pitches, for a range of yaws */
export function headPlate(o: { yaw: [number, number]; lo: (yaw: number) => number; hi: (yaw: number) => number; off: (yaw: number, pitch: number, v: number) => number; thick?: number; nu?: number; nv?: number; skip?: (yaw: number, pitch: number) => boolean }) {
  const { yaw, lo, hi, off, thick = 0.03, nu = 48, nv = 12 } = o;
  const spot = (u: number, v: number) => {
    const y = yaw[0] + (yaw[1] - yaw[0]) * u;
    const a = lo(y);
    return [y, a + (hi(y) - a) * v] as const;
  };
  return slab(
    nu,
    nv,
    (u, v, side) => {
      const [y, p] = spot(u, v);
      return headYP(y, p, off(y, p, v) - (side ? 0 : thick));
    },
    o.skip && ((u, v) => o.skip!(...spot(u, v))),
  );
}

/** Soft shadow in the folds: `at` gives the light (1 = full, 0 = none) for a point. */
export function shade<T extends THREE.BufferGeometry>(geo: T, at: (p: THREE.Vector3, i: number) => number): T {
  const pos = geo.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const k = Math.min(1, Math.max(0, at(p.fromBufferAttribute(pos, i), i)));
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

/** a tube through points */
export const tube = (pts: THREE.Vector3[], r: number, seg = pts.length * 3, sides = 8, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg, r, sides, closed);

/** a brush stroke: a tube whose thickness follows `w` (0..1 along the line) */
export function quill(pts: THREE.Vector3[], r: number, w: (u: number) => number, seg = pts.length * 3, sides = 8) {
  const c = new THREE.CatmullRomCurve3(pts);
  const g = new THREE.TubeGeometry(c, seg, r, sides, false);
  const pos = g.getAttribute('position');
  const mid = new THREE.Vector3();
  const p = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    c.getPointAt(i / seg, mid);
    const k = Math.max(0.02, w(i / seg));
    for (let j = 0; j <= sides; j++) {
      const n = i * (sides + 1) + j;
      p.fromBufferAttribute(pos, n).sub(mid).multiplyScalar(k).add(mid);
      pos.setXYZ(n, p.x, p.y, p.z);
    }
  }
  return g;
}

/** Where the eyes are: middle, turn and size of each socket (CatRig). */
export function eyeSpace(parent: THREE.Object3D, side: 1 | -1): THREE.Group {
  const g = new THREE.Group();
  g.position.set(0.255 * side, 0.465, 0.455);
  g.rotation.y = 0.2 * side;
  g.scale.setScalar(1.12);
  parent.add(g);
  return g;
}

/**
 * A cloak that falls from the neck, with folds, and spreads out where it
 * reaches the floor. Comes with its lower hem and its two front edges.
 */
export function drape(o: { arc: number; path: [number, number][]; folds: number; amp: number; /** this many ragged points along the hem */ dag?: number; nu?: number; nv?: number }) {
  const { arc, folds, amp, dag = 0, nu = dag ? 108 : 72, nv = 18 } = o;
  const curve = new THREE.CatmullRomCurve3(o.path.map(([r, y]) => new THREE.Vector3(r, y, 0)));
  const p = new THREE.Vector3();
  const at = (u: number, j: number) => {
    const a = (u - 0.5) * arc;
    const v = j / nv;
    const notch = dag ? 0.17 * Math.abs(((u * dag) % 1) * 2 - 1) ** 1.3 * v * v : 0;
    const { x: r0, y } = curve.getPoint(Math.min(1, v * (1 - notch)), p);
    // folds grow towards the hem; the two front edges stay calm
    const calm = 1 - Math.pow(Math.abs(u - 0.5) * 2, 6);
    const r = r0 + amp * v * (0.4 + 0.6 * v) * (Math.cos(a * folds) + 0.35 * Math.cos(a * folds * 2.3 + 1)) * calm;
    return new THREE.Vector3(Math.sin(a) * r, y + amp * 0.25 * v * Math.cos(a * folds) * calm, -Math.cos(a) * r);
  };
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const col: number[] = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const p = at(i / nu, j);
      pos.push(p.x, p.y, p.z);
      uv.push(i / nu, 1 - j / nv);
      // the valleys between the folds lie in the shade
      const v = j / nv;
      const w = (Math.cos((i / nu - 0.5) * arc * folds) + 1) / 2;
      const k = 0.5 + 0.5 * Math.pow(w, 0.8) * (0.35 + 0.65 * v) + 0.32 * (1 - v);
      col.push(...Array(3).fill(Math.min(1, k)));
      if (i < nu && j < nv) {
        const a = j * (nu + 1) + i;
        idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1);
      }
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const hem = Array.from({ length: nu + 1 }, (_, i) => at(i / nu, nv));
  const edge = (u: number) => Array.from({ length: nv + 1 }, (_, j) => at(u, j));
  return { geo, hem, left: edge(0), right: edge(1), line: edge };
}

/** One shape out of many, each where its own mesh stands. Written in one go: an outfit has hundreds of pieces. */
function weld(list: THREE.Mesh[], geos: THREE.BufferGeometry[], colors: boolean) {
  let nv = 0;
  let ni = 0;
  for (const g of geos) {
    nv += g.attributes.position.count;
    ni += g.index ? g.index.count : g.attributes.position.count;
  }
  const pos = new Float32Array(nv * 3);
  const nor = new Float32Array(nv * 3);
  const uv = new Float32Array(nv * 2);
  const col = colors ? new Float32Array(nv * 3).fill(1) : null;
  const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  const normal = new THREE.Matrix3();
  let v = 0;
  let k = 0;
  geos.forEach((g, n) => {
    const m = list[n];
    m.updateMatrix();
    const e = m.matrix.elements;
    const q = normal.getNormalMatrix(m.matrix).elements;
    const P = g.attributes.position;
    const N = g.attributes.normal;
    const U = g.attributes.uv;
    const C = g.attributes.color;
    for (let i = 0, o = v * 3; i < P.count; i++, o += 3) {
      const x = P.getX(i);
      const y = P.getY(i);
      const z = P.getZ(i);
      pos[o] = e[0] * x + e[4] * y + e[8] * z + e[12];
      pos[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      pos[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      const a = N.getX(i);
      const b = N.getY(i);
      const c = N.getZ(i);
      const nx = q[0] * a + q[3] * b + q[6] * c;
      const ny = q[1] * a + q[4] * b + q[7] * c;
      const nz = q[2] * a + q[5] * b + q[8] * c;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nor[o] = nx / l;
      nor[o + 1] = ny / l;
      nor[o + 2] = nz / l;
      if (U) {
        uv[(v + i) * 2] = U.getX(i);
        uv[(v + i) * 2 + 1] = U.getY(i);
      }
      if (col && C) {
        col[o] = C.getX(i);
        col[o + 1] = C.getY(i);
        col[o + 2] = C.getZ(i);
      }
    }
    const count = g.index ? g.index.count : P.count;
    // mirrored parts would turn inside out
    const flip = m.matrix.determinant() < 0 ? 1 : 0;
    for (let i = 0; i < count; i += 3) {
      const at = (j: number) => v + (g.index ? g.index.getX(i + j) : i + j);
      idx[k++] = at(flip);
      idx[k++] = at(1 - flip);
      idx[k++] = at(2);
    }
    v += P.count;
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

/** Everything in a group that shares a material becomes one mesh: far less work to draw. */
export function pack(group: THREE.Object3D) {
  const by = new Map<THREE.Material, THREE.Mesh[]>();
  for (const o of group.children) {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.children.length || m.userData.loose) continue;
    const list = by.get(m.material as THREE.Material) ?? [];
    list.push(m);
    by.set(m.material as THREE.Material, list);
  }
  for (const [mat, list] of by) {
    if (list.length < 2) continue;
    const geos = list.map((m) => (m.geometry.userData.bead ? beadFor(Math.max(m.scale.x, m.scale.y) * group.scale.y) : m.geometry));
    const one = new THREE.Mesh(weld(list, geos, !!(mat as THREE.MeshStandardMaterial).vertexColors), mat);
    one.castShadow = list[0].castShadow;
    one.receiveShadow = true;
    group.remove(...list);
    group.add(one);
  }
  return group;
}

/** the cat's own crest: one big pad and four toes, standing proud of a plate */
export function pawCrest(parent: THREE.Object3D, mat: THREE.Material, size: number, z = 0) {
  const ball = new THREE.SphereGeometry(1, 14, 10);
  mesh(ball, mat, parent, [0, -0.22 * size, z], [0, 0, 0], [0.4 * size, 0.32 * size, 0.14 * size]);
  for (const [x, y] of [[-0.46, 0.14], [-0.17, 0.42], [0.17, 0.42], [0.46, 0.14]]) mesh(ball, mat, parent, [x * size, y * size, z], [0, 0, 0], [0.15 * size, 0.2 * size, 0.12 * size]);
}

/* ---------------- light and magic ---------------- */

let _dot: THREE.Texture | null = null;
/** a soft round glow, white: the material gives it its colour */
export function glowDot(): THREE.Texture {
  if (_dot) return _dot;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.22, 'rgba(255,255,255,0.75)');
  grd.addColorStop(0.55, 'rgba(255,255,255,0.2)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  _dot = new THREE.CanvasTexture(c);
  _dot.colorSpace = THREE.SRGBColorSpace;
  return _dot;
}

export function glowSprite(color: string, size: number, opacity = 1): THREE.Sprite {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size);
  return s;
}

export const lit = (color: string, strength = 1.2) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: strength, roughness: 0.35 });

/**
 * A handful of sparks that keep rising around the cat. One little cloud of
 * points: a single thing to draw, moved by the graphics chip.
 */
export function embers(parent: THREE.Object3D, parts: THREE.Object3D[], o: { color: string; hot: string; n: number; radius: number; height: number; size: number; speed?: number; swirl?: number }) {
  const geo = new THREE.BufferGeometry();
  const seed = new Float32Array(o.n * 4);
  for (let i = 0; i < o.n * 4; i++) seed[i] = (Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1;
  for (let i = 0; i < seed.length; i++) seed[i] = Math.abs(seed[i]);
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(o.n * 3), 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uT: { value: 0 },
      uA: { value: new THREE.Color(o.color) },
      uB: { value: new THREE.Color(o.hot) },
      uR: { value: o.radius },
      uH: { value: o.height },
      uS: { value: o.size },
      uV: { value: o.speed ?? 0.25 },
      uW: { value: o.swirl ?? 1.2 },
      uPx: { value: 400 },
    },
    vertexShader: `
      attribute vec4 seed; uniform float uT, uR, uH, uS, uV, uW, uPx; varying float vA; varying float vK;
      void main(){
        float k = fract(seed.x + uT * uV * (0.6 + seed.y * 0.8));
        float a = seed.z * 6.2832 + uT * uW * (0.3 + seed.w * 0.7) + k * 1.6;
        float r = uR * (0.75 + 0.35 * seed.y) * (1.0 - 0.35 * k);
        vec3 p = vec3(cos(a) * r, k * uH, sin(a) * r);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vA = smoothstep(0.0, 0.12, k) * (1.0 - smoothstep(0.55, 1.0, k));
        vK = seed.w;
        gl_PointSize = uS * (0.5 + seed.w) * projectionMatrix[1][1] * uPx * length(modelMatrix[0].xyz) / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uA, uB; varying float vA; varying float vK;
      void main(){
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float core = smoothstep(0.5, 0.0, d);
        float a = (core + 0.45 * smoothstep(1.0, 0.0, d)) * vA;
        if (a < 0.01) discard;
        gl_FragColor = vec4(mix(uA, uB, core * (0.4 + 0.6 * vK)), a);
        #include <colorspace_fragment>
      }`,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  // in step with the size of the picture, so a tiny portrait gets tiny sparks
  const px = new THREE.Vector2();
  pts.onBeforeRender = (r) => {
    mat.uniforms.uPx.value = r.getDrawingBufferSize(px).y / 2;
  };
  parent.add(pts);
  parts.push(pts);
  return (t: number) => {
    mat.uniforms.uT.value = t;
  };
}
