/**
 * What he keeps from the story, to wear: mama's needle, carved out of a
 * fishbone, on a blue thread; and the five shells of Marigold, from large to
 * small, because that is how she counts.
 */
import * as THREE from 'three';
import type { AccessoryId } from '../../config/cosmetics';
import { V, group, type AccessoryBuilder } from '../dress';
import { beadGeo, mesh, once, pack, plain, tube } from '../parts';

const TAU = Math.PI * 2;
const ball = beadGeo;
/** how far his chest is from the middle of his neck, at this height */
const chest = (y: number) => (y > -0.06 ? 0.36 + (-y / 0.06) * 0.14 : 0.5 + ((-0.06 - y) / 0.1) * 0.105);
/** a line round his neck that hangs down in front */
const hang = (drop: number, off = 0.016, n = 64) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU;
    const y = -0.02 - drop * ((1 + Math.cos(a)) / 2) ** 3;
    const r = chest(y) + off;
    return V(Math.sin(a) * r, y, Math.cos(a) * r);
  });
/** strands that turn round each other */
function twine(g: THREE.Object3D, line: THREE.Vector3[], colors: string[], r: number, turns: number) {
  const c = new THREE.CatmullRomCurve3(line, true);
  const N = line.length * 5;
  colors.forEach((color, k) => {
    const pts = Array.from({ length: N }, (_, i) => {
      const u = i / N;
      const p = c.getPointAt(u);
      const out = V(p.x, 0, p.z).normalize();
      const a = u * TAU * turns + (k / colors.length) * TAU;
      return p.addScaledVector(out, Math.cos(a) * r * 0.85).add(V(0, Math.sin(a) * r * 0.85, 0));
    });
    mesh(tube(pts, r, N * 2, 6, true), plain(color, 0.9), g);
  });
}

const bone = () => new THREE.MeshPhysicalMaterial({ color: '#f6ead0', roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.3, sheen: 0.4, sheenColor: new THREE.Color('#ffd9a0') });
const BLUE = '#3f74dc';
const DEEP = '#2b53b0';

/** flat and pointed, with an eye at the top: length 1, the point at -0.5 */
const needleGeo = () =>
  once('stNeedle', () => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.5);
    s.bezierCurveTo(0.03, -0.32, 0.05, 0.04, 0.066, 0.2);
    s.bezierCurveTo(0.12, 0.34, 0.09, 0.5, 0, 0.5);
    s.bezierCurveTo(-0.09, 0.5, -0.12, 0.34, -0.066, 0.2);
    s.bezierCurveTo(-0.05, 0.04, -0.03, -0.32, 0, -0.5);
    const eye = new THREE.Path();
    eye.absellipse(0, 0.355, 0.046, 0.082, 0, TAU, true);
    s.holes.push(eye);
    return new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.016, bevelSegments: 4, curveSegments: 20 }).translate(0, 0, -0.01);
  });

const mamasNeedle: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.neck, parts, [0, -0.05, 0.02], [0.17, 0, 0]);
  twine(g, hang(0.118), [BLUE, DEEP], 0.0115, 26);
  const y0 = -0.14;
  const hold = group(g, parts, [0, y0, chest(y0) + 0.034], [-0.58, 0, 0]);
  const n = new THREE.Group();
  hold.add(n);
  const K = 0.42;
  n.rotation.z = -1.02;
  // it hangs by its middle
  mesh(needleGeo(), bone(), n, [0, 0, 0], [0, 0, 0], [K, K, K]);
  // three rings of ink, one for every winter
  const ink = plain('#8a6a4a', 0.8);
  for (let i = 0; i < 3; i++) mesh(once('stRing', () => new THREE.TorusGeometry(1, 0.13, 6, 24)), ink, n, [0, 0.055 + i * 0.017, 0], [Math.PI / 2, 0, 0], [0.0285, 0.0165, 0.018]);
  // the thread goes round the middle a few times, through the eye, and ends loose
  const wound = new THREE.MeshStandardMaterial({ color: BLUE, roughness: 0.85 });
  for (let i = 0; i < 6; i++) mesh(once('stWind', () => new THREE.TorusGeometry(1, 0.26, 8, 26)), wound, n, [0, -0.028 - i * 0.0095, 0], [Math.PI / 2, 0.16, 0], [0.028 - i * 0.0006, 0.019, 0.02]);
  mesh(tube([V(0.02, -0.03, 0.016), V(0.05, 0.03, 0.026), V(0.044, 0.1, 0.028), V(0.012, 0.136, 0.02), V(0, 0.14, -0.016)], 0.0062, 40, 7), wound, n);
  const tail = group(hold, parts, [0.135, 0.085, 0.012]);
  mesh(tube([V(0, 0, 0), V(0.026, -0.03, 0.014), V(0.012, -0.085, 0.022), V(0.034, -0.135, 0.018), V(0.02, -0.18, 0.02)], 0.0062, 40, 7), wound, tail);
  mesh(ball(), wound, tail, [0.02, -0.182, 0.02], [0, 0, 0], [0.011, 0.011, 0.011]);
  pack(g);
  let s = 0;
  return (t, dt) => {
    s += (cat.root.rotation.y - s) * Math.min(1, dt * 4);
    tail.rotation.z = Math.sin(t * 1.5) * 0.09 + Math.sin(t * 0.63) * 0.06;
    hold.rotation.z = Math.sin(t * 1.1) * 0.025;
  };
};

/** a scallop: a fan of ribs with a wavy edge, 1 wide */
const shellGeo = () =>
  once('stShell', () => {
    const NU = 54;
    const NV = 16;
    const pos: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    for (const side of [1, -1])
      for (let j = 0; j <= NV; j++) {
        const v = j / NV;
        for (let i = 0; i <= NU; i++) {
          const u = i / NU;
          const a = (u - 0.5) * 2.5;
          const rib = Math.cos(u * TAU * 9);
          const R = v * (0.86 + 0.14 * Math.cos(a)) * (1 + 0.028 * rib * v);
          const dome = Math.sqrt(Math.max(0, 1 - v * v * 0.96)) * (1 - 0.25 * Math.abs(a) / 1.25);
          const z = side > 0 ? 0.3 * dome * Math.sin(Math.min(1, v * 2.4) * Math.PI * 0.5) + 0.034 * rib * Math.min(1, v * 1.6) + 0.03 : -0.03;
          pos.push(Math.sin(a) * R * 0.62, -Math.cos(a) * R * 0.92, z);
          // growing rings, and lighter on the ribs
          const k = 0.8 + 0.13 * rib + 0.1 * Math.sin(v * 26) * v;
          col.push(k, k * (0.97 + 0.03 * v), k);
        }
      }
    const row = NU + 1;
    for (let s = 0; s < 2; s++)
      for (let j = 0; j < NV; j++)
        for (let i = 0; i < NU; i++) {
          const a = s * (NV + 1) * row + j * row + i;
          if (s === 0) idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
          else idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
        }
    // the edge that joins front and back
    for (let i = 0; i < NU; i++) {
      const a = NV * row + i;
      const b = a + (NV + 1) * row;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });
const bead = (c: string) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.2 });
const pearl = (c: string) => new THREE.MeshPhysicalMaterial({ color: c, vertexColors: true, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.24, iridescence: 0.5, iridescenceIOR: 1.4, side: THREE.DoubleSide });

const marigoldShells: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.neck, parts, [0, -0.05, 0.02], [0.17, 0, 0]);
  twine(g, hang(0.085, 0.014), ['#d9b074', '#b98a4e', '#efd09a'], 0.0088, 30);
  const kinds: [color: string, size: number, a: number][] = [
    ['#ff9c6b', 0.19, -0.66],
    ['#ffd08a', 0.163, -0.3],
    ['#fff0dc', 0.14, 0.01],
    ['#ffb3c0', 0.12, 0.28],
    ['#b9a6ff', 0.1, 0.51],
  ];
  const knot = plain('#c99a5c', 0.9);
  const swing: [THREE.Group, number][] = kinds.map(([color, size, a], i) => {
    const y = -0.02 - 0.085 * ((1 + Math.cos(a)) / 2) ** 3;
    const r = chest(y) + 0.03;
    const s = group(g, parts, [Math.sin(a) * r, y - 0.004, Math.cos(a) * r]);
    s.rotation.set(0, a, 0);
    const f = new THREE.Group();
    // they lie against his chest
    f.rotation.x = -0.62;
    f.position.z = 0.006;
    s.add(f);
    mesh(shellGeo(), pearl(color), f, [0, -0.008, 0.006], [0, 0, 0], [size, size, size]);
    for (const q of [1, -1]) mesh(ball(), bead(color), f, [q * size * 0.13, -0.014, 0.012], [0, 0, q * 0.5], [size * 0.16, size * 0.09, size * 0.07]);
    mesh(ball(), knot, f, [0, 0.002, 0.016], [0, 0, 0], [0.018, 0.016, 0.016]);
    if (i < 4) {
      const b = a + (kinds[i + 1][2] - a) * 0.55;
      const by = -0.02 - 0.085 * ((1 + Math.cos(b)) / 2) ** 3;
      const br = chest(by) + 0.024;
      mesh(ball(), bead(i % 2 ? '#7fd6cf' : '#fff6e8'), g, [Math.sin(b) * br, by, Math.cos(b) * br], [0, 0, 0], [0.017, 0.017, 0.017]);
    }
    return [s, i * 1.3];
  });
  pack(g);
  return (t) => {
    for (const [s, k] of swing) s.rotation.z = Math.sin(t * 1.7 + k) * 0.045;
  };
};

export const STORY_WEAR: Partial<Record<AccessoryId, AccessoryBuilder>> = { mamasNeedle, marigoldShells };
