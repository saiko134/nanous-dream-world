/** The accessories from the big chests of the Dream Road. Most of them move by themselves. */
import * as THREE from 'three';
import type { AccessoryId } from '../../config/cosmetics';
import { H, V, cutout, dice, drift, furGeo, furMat, lathe, mat, uvs, type AccessoryBuilder } from '../dress';
import { beadGeo, embers, faceOut, glowSprite, gold, headYP, lit, mesh, onHead, once, pack, quill, slab, tube } from '../parts';
import { make } from '../textures';
import { SoftMaterial } from '../../three/softMaterial';
import { bubbleDot, petalDot, starDot } from './fabrics';

const ball = beadGeo;
const gloss = (c: string, rough = 0.22, more: THREE.MeshPhysicalMaterialParameters = {}) => mat(`tr${c}${rough}${more.side ?? ''}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, clearcoat: 0.9, clearcoatRoughness: 0.08, ...more }));
const paint = () => mat('trPaint', () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.6, envMapIntensity: 0.55, side: THREE.DoubleSide }));
/** a colour for every corner of a shape */
function tinted<T extends THREE.BufferGeometry>(g: T, at: (i: number, p: THREE.Vector3) => THREE.Color): T {
  const p = g.getAttribute('position');
  const v = new THREE.Vector3();
  const c: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const k = at(i, v.fromBufferAttribute(p, i));
    c.push(k.r, k.g, k.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
}
const C = (s: string) => new THREE.Color(s);
const BRIGHT = ['#e01f1f', '#ffa800', '#0f6df0', '#12b052', '#8030e0', '#ff3f92'].map(C);

/* ---------------- on his head ---------------- */

const propellerCap: AccessoryBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  const low = (a: number) => 0.92 - 0.26 * (1 - Math.cos(a)) * 0.5;
  mesh(once('trCap', () => {
    const N = 96;
    const g = slab(N, 12, (u, v, side) => {
      const a = u * Math.PI * 2;
      const lo = low(a);
      const seam = Math.abs(((u * 6) % 1) - 0.5) * 2;
      return headYP(a, lo + (H - 0.002 - lo) * v, (side ? 0.055 : 0.01) + 0.05 * Math.sin(v * H) - 0.014 * seam ** 14);
    });
    const uv = g.getAttribute('uv');
    return tinted(g, (i) => BRIGHT[Math.min(5, Math.floor(((uv.getX(i) * 6 + 0.5) % 6) + 1e-4))]);
  }), paint(), head);
  mesh(once('trCapB', () => tube(Array.from({ length: 64 }, (_, i) => (i / 64) * Math.PI * 2).map((a) => headYP(a, low(a) + 0.01, 0.042)), 0.028, 140, 8, true)), gloss('#2b3aa8', 0.4), head);
  // a little peak
  mesh(once('trPeak', () => slab(28, 6, (u, v, side) => {
    const y = (u * 2 - 1) * 0.72;
    const p = headYP(y, low(y) + 0.02, 0.04);
    const out = 0.19 * v * (1 - 0.55 * Math.abs(y / 0.72) ** 2.4);
    return V(p.x + Math.sin(y) * out * 0.6, p.y - 0.02 - 0.05 * v * v + (side ? 0.012 : -0.008), p.z + out);
  })), gloss('#f0443f', 0.35, { side: THREE.DoubleSide }), head);
  mesh(once('trPeakE', () => tube(Array.from({ length: 25 }, (_, i) => {
    const y = ((i / 24) * 2 - 1) * 0.72;
    const p = headYP(y, low(y) + 0.02, 0.04);
    const out = 0.19 * (1 - 0.55 * Math.abs(y / 0.72) ** 2.4);
    return V(p.x + Math.sin(y) * out * 0.6, p.y - 0.07, p.z + out);
  }), 0.014, 60, 7)), gloss('#ffffff', 0.4), head);
  const top = headYP(0, H - 0.001, 0.1);
  mesh(once('trHub', () => lathe([[0.075, -0.01], [0.07, 0.03], [0.03, 0.045], [0.018, 0.06], [0.018, 0.16], [0.001, 0.16]], 22)), gloss('#ffc22e'), head, [0, top.y, 0.06]);
  pack(head);
  const prop = new THREE.Group();
  prop.position.set(0, top.y + 0.165, 0.06);
  head.add(prop);
  const blade = once('trBlade', () => slab(14, 8, (u, v, side) => {
    const x = 0.03 + 0.31 * u;
    const w = 0.075 * Math.sin(Math.min(1, u * 0.86 + 0.14) * Math.PI) ** 0.5 * 1.1;
    const z = (v * 2 - 1) * w;
    return V(x, z * 0.5 * (1 - u * 0.5) + (side ? 0.008 : -0.008), z);
  }));
  mesh(blade, gloss('#f0443f', 0.22, { side: THREE.DoubleSide }), prop);
  mesh(blade, gloss('#2f9bff', 0.22, { side: THREE.DoubleSide }), prop, [0, 0, 0], [0, Math.PI, 0]);
  mesh(ball(), gold(), prop, [0, 0.01, 0], [0, 0, 0], [0.045, 0.04, 0.045]);
  return (t) => {
    // a gust of wind comes and goes
    prop.rotation.y = t * 7 + Math.sin(t * 0.9) * 5;
  };
};

const rubberDuck: AccessoryBuilder = (cat, parts) => {
  const g = new THREE.Group();
  g.position.set(0, 0.02, 0.05);
  g.scale.setScalar(0.92);
  cat.anchors.headTop.add(g);
  parts.push(g);
  // a cushion of bath foam
  const foam = new THREE.Group();
  g.add(foam);
  const r = dice(19);
  const white = mat('trFoam', () => new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.25, iridescence: 0.9, iridescenceIOR: 1.35, clearcoat: 1, emissive: '#cfe8ff', emissiveIntensity: 0.12 }));
  for (let i = 0; i < 30; i++) {
    const a = i * 2.4;
    const d = 0.06 + 0.25 * Math.sqrt(i / 30);
    const s = 0.045 + r() * 0.05;
    mesh(ball(), white, foam, [Math.sin(a) * d, 0.0 - d * d * 0.55 + r() * 0.02, Math.cos(a) * d * 1.05], [0, 0, 0], [s, s, s]);
  }
  pack(foam);
  const duck = new THREE.Group();
  duck.position.y = 0.04;
  duck.rotation.y = 0.22;
  g.add(duck);
  const yel = gloss('#ffd21f', 0.16, { emissive: C('#ffb300'), emissiveIntensity: 0.12 });
  mesh(once('trDuck', () => {
    const q = new THREE.SphereGeometry(1, 34, 24);
    const p = q.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i);
      const y = p.getY(i);
      // a plump breast in front, a little tail that points up behind
      p.setXYZ(i, p.getX(i) * 0.185 * (1 - 0.25 * Math.max(0, -z) ** 2), y * 0.135 + 0.13 * Math.max(0, -z - 0.45) ** 1.3 + 0.12, z * 0.235);
    }
    q.computeVertexNormals();
    return q;
  }), yel, duck);
  mesh(ball(), yel, duck, [0, 0.315, 0.115], [0, 0, 0], [0.122, 0.116, 0.12]);
  for (const s of [1, -1]) {
    mesh(once('trDWing', () => {
      const q = new THREE.SphereGeometry(1, 20, 14);
      const p = q.getAttribute('position');
      for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 0.045, p.getY(i) * 0.07 + 0.045 * Math.max(0, -p.getZ(i)) ** 2, p.getZ(i) * 0.12);
      q.computeVertexNormals();
      return q;
    }), yel, duck, [0.178 * s, 0.14, -0.02], [0, 0.16 * s, 0.12 * s]);
    mesh(ball(), gloss('#15101c', 0.08), duck, [0.058 * s, 0.345, 0.212], [0, 0, 0], [0.021, 0.026, 0.014]);
    mesh(ball(), gloss('#ffffff', 0.1), duck, [0.063 * s, 0.355, 0.224], [0, 0, 0], [0.008, 0.008, 0.005]);
    mesh(ball(), gloss('#ff9d8a', 0.4), duck, [0.092 * s, 0.3, 0.19], [0, 0.5 * s, 0], [0.02, 0.013, 0.008]);
  }
  mesh(once('trBeak', () => {
    const q = new THREE.SphereGeometry(1, 22, 12);
    const p = q.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 0.062, p.getY(i) * 0.024 + 0.028 * Math.max(0, p.getZ(i) - 0.2) ** 2, p.getZ(i) * 0.075);
    q.computeVertexNormals();
    return q;
  }), gloss('#ff7a1c', 0.2), duck, [0, 0.298, 0.235]);
  mesh(ball(), gloss('#e85f0a', 0.25), duck, [0, 0.28, 0.225], [0, 0, 0], [0.045, 0.014, 0.05]);
  // a sailor's cap, a bit crooked
  const cap = new THREE.Group();
  cap.position.set(0.02, 0.415, 0.1);
  cap.rotation.set(-0.1, 0, -0.2);
  duck.add(cap);
  mesh(once('trSail', () => lathe([[0.072, 0], [0.078, 0.01], [0.078, 0.034], [0.098, 0.05], [0.1, 0.066], [0.06, 0.08], [0.001, 0.084]], 28)), gloss('#fbfdff', 0.5), cap);
  mesh(once('trSailB', () => lathe([[0.0795, 0.006], [0.0805, 0.012], [0.0805, 0.028], [0.0795, 0.034]], 28)), gloss('#2350c8', 0.4), cap);
  mesh(ball(), gloss('#e8303f', 0.3), cap, [0, 0.092, 0], [0, 0, 0], [0.02, 0.016, 0.02]);
  pack(cap);
  pack(duck);
  const up = drift(g, parts, { map: bubbleDot(), colors: ['#ffffff', '#d9f4ff', '#ffe0f3'], n: 9, inner: 0.1, radius: 0.36, height: 0.6, size: 0.06, speed: 0.2, swirl: 0.4, sway: 0.05, spin: 0.2 });
  return (t) => {
    duck.position.y = 0.04 + Math.sin(t * 1.9) * 0.012;
    duck.rotation.z = Math.sin(t * 1.9 + 0.8) * 0.06;
    duck.rotation.x = Math.sin(t * 1.4) * 0.04;
    up(t);
  };
};

/** one wing, painted: dark edge, bright cells, white spots */
const wingTexture = (key: string, a: string, b: string) =>
  make('trWing' + key, 256, (g, s) => {
    const grd = g.createRadialGradient(20, s * 0.55, 10, 40, s * 0.5, s);
    grd.addColorStop(0, '#ffffff');
    grd.addColorStop(0.25, a);
    grd.addColorStop(0.72, b);
    grd.addColorStop(0.9, '#1b0f3a');
    grd.addColorStop(1, '#1b0f3a');
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(27,15,58,0.85)';
    g.lineCap = 'round';
    for (const [x, y, w] of [[245, 30, 5], [250, 85, 5], [225, 135, 5], [190, 190, 4], [140, 235, 4], [90, 245, 3]]) {
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(4, 142);
      g.quadraticCurveTo(x * 0.5, (y + 142) / 2 - 10, x, y);
      g.stroke();
    }
    g.fillStyle = '#fff';
    for (const [x, y, r] of [[232, 28, 8], [244, 62, 6], [240, 98, 7], [214, 156, 6], [186, 210, 7], [140, 244, 6]]) {
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    }
  });
const butterflies: AccessoryBuilder = (cat, parts) => {
  const wing = once('trWingG', () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.05, 0.12, 0.2, 0.24, 0.27, 0.18);
    s.bezierCurveTo(0.33, 0.12, 0.25, 0.01, 0.14, -0.015);
    s.bezierCurveTo(0.24, -0.04, 0.22, -0.16, 0.14, -0.185);
    s.bezierCurveTo(0.07, -0.2, 0.01, -0.1, 0, -0.01);
    const g = new THREE.ShapeGeometry(s, 14);
    const p = g.getAttribute('position');
    const u = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) {
      u.setXY(i, p.getX(i) / 0.3, (p.getY(i) + 0.2) / 0.42);
      p.setZ(i, 0.35 * p.getX(i) ** 2);
    }
    g.computeVertexNormals();
    return g;
  });
  const dark = gloss('#241442', 0.4);
  const kinds: [string, string, string][] = [['pink', '#ffc2e2', '#ff4f9f'], ['blue', '#b8f0ff', '#2f8dff'], ['gold', '#fff3a8', '#ff9d1e'], ['violet', '#ecd0ff', '#9a4dff']];
  const all = kinds.map(([k, a, b], i) => {
    const m = mat('trWingM' + k, () => new THREE.MeshPhysicalMaterial({ map: wingTexture(k, a, b), emissiveMap: wingTexture(k, a, b), emissive: '#ffffff', emissiveIntensity: 0.35, roughness: 0.35, iridescence: 0.6, side: THREE.DoubleSide }));
    const g = new THREE.Group();
    const body = new THREE.Group();
    g.add(body);
    mesh(ball(), dark, body, [0, 0, 0], [0, 0, 0], [0.017, 0.085, 0.017]);
    mesh(ball(), dark, body, [0, 0.095, 0.004], [0, 0, 0], [0.024, 0.024, 0.024]);
    for (const s of [1, -1]) {
      mesh(once('trFeel' + s, () => quill([V(0.006 * s, 0.11, 0), V(0.03 * s, 0.16, 0.01), V(0.06 * s, 0.185, 0.015)], 0.0045, (u) => 1 - 0.3 * u, 10, 5)), dark, body);
      mesh(ball(), dark, body, [0.061 * s, 0.187, 0.015], [0, 0, 0], [0.0085, 0.0085, 0.0085]);
    }
    pack(body);
    const w = [1, -1].map((s) => {
      const q = new THREE.Group();
      q.scale.x = s;
      mesh(wing, m, q);
      g.add(q);
      return q;
    });
    if (i === 0) {
      // this one has found a place between his ears
      const seat = onHead(cat, parts);
      seat.add(g);
      faceOut(g, 0.52, 0.98, 0.045);
      g.rotateZ(0.35);
      g.scale.setScalar(1.05);
    } else {
      cat.anchors.headTop.add(g);
      parts.push(g);
    }
    return { g, w, i };
  });
  const dust = embers(cat.anchors.headTop, parts, { color: '#ff9fe0', hot: '#ffffff', n: 14, radius: 0.72, height: 0.7, size: 0.026, speed: 0.14, swirl: 0.9 });
  const at = (i: number, t: number) => {
    const a = t * (0.5 + i * 0.08) + i * 2.1;
    return V(Math.sin(a) * (0.72 + 0.1 * Math.sin(t * 0.9 + i)), 0.05 + 0.2 * Math.sin(t * 1.1 + i * 2.2) + 0.04 * Math.sin(t * 6 + i), Math.cos(a) * 0.62 + 0.12);
  };
  return (t) => {
    dust(t);
    for (const { g, w, i } of all) {
      const f = i === 0 ? 0.35 + 0.35 * Math.max(0, Math.sin(t * 2.1)) : 0.55 + 0.62 * Math.sin(t * 15 + i * 2);
      w[0].rotation.y = -f;
      w[1].rotation.y = f;
      if (i === 0) continue;
      const p = at(i, t);
      const q = at(i, t + 0.06).sub(p);
      g.position.copy(p);
      g.rotation.set(-0.75, Math.atan2(q.x, q.z) + Math.PI, 0, 'YXZ');
      g.scale.setScalar(0.72);
    }
  };
};

const captainHat: AccessoryBuilder = (cat, parts) => {
  const g = new THREE.Group();
  g.position.set(0, -0.085, 0.03);
  g.rotation.set(-0.1, 0, -0.07);
  g.scale.setScalar(0.98);
  cat.anchors.headTop.add(g);
  parts.push(g);
  const felt = mat('trFelt', () => new THREE.MeshPhysicalMaterial({ color: '#3a1d4f', roughness: 0.85, sheen: 1, sheenColor: C('#b07fe0'), sheenRoughness: 0.5, side: THREE.DoubleSide }));
  mesh(once('trCrown', () => lathe([[0.36, 0.0], [0.365, 0.08], [0.345, 0.2], [0.27, 0.29], [0.14, 0.325], [0.001, 0.33]], 48)), felt, g);
  // the brim: folded up on three sides
  const brim = (a: number, v: number) => {
    const f = Math.abs(Math.cos(a * 1.5)) ** 0.85;
    const r = 0.36 + (0.42 - 0.3 * f) * v ** 0.9;
    return V(Math.sin(a) * r, 0.012 - 0.05 * Math.sin(v * Math.PI) * (1 - f) + 0.36 * f * v ** 1.35 + 0.05 * (1 - f) * v * v, Math.cos(a) * r);
  };
  mesh(once('trBrim', () => slab(120, 12, (u, v, side) => {
    const p = brim(u * Math.PI * 2, v);
    return side ? p : p.add(V(0, 0.016, 0)).multiply(V(0.985, 1, 0.985));
  })), felt, g);
  mesh(once('trBrimE', () => tube(Array.from({ length: 120 }, (_, i) => brim((i / 120) * Math.PI * 2, 1)), 0.0185, 280, 7, true)), gold(), g);
  mesh(once('trBrimS', () => tube(Array.from({ length: 120 }, (_, i) => brim((i / 120) * Math.PI * 2, 0.86).multiply(V(1.012, 1, 1.012))), 0.0065, 280, 5, true)), gold(), g);
  mesh(once('trBand', () => new THREE.TorusGeometry(0.363, 0.024, 8, 60).rotateX(H)), gloss('#c9253f', 0.4), g, [0, 0.055, 0]);
  // the crest: a cat's skull over two crossed fish bones
  const crest = new THREE.Group();
  crest.position.set(0, 0.2, 0.505);
  crest.rotation.x = -0.2;
  g.add(crest);
  const bone = gloss('#fff6e4', 0.45);
  const hole = gloss('#1d0f2b', 0.6);
  mesh(ball(), bone, crest, [0, 0.02, 0], [0, 0, 0], [0.1, 0.085, 0.045]);
  mesh(ball(), bone, crest, [0, -0.045, 0.006], [0, 0, 0], [0.058, 0.045, 0.036]);
  for (const s of [1, -1]) {
    mesh(once('trSkEar', () => new THREE.ConeGeometry(0.034, 0.07, 4).scale(1, 1, 0.5)), bone, crest, [0.065 * s, 0.1, 0], [0, 0, -0.35 * s]);
    mesh(ball(), hole, crest, [0.042 * s, 0.018, 0.034], [0, 0, 0.3 * s], [0.028, 0.032, 0.018]);
    mesh(once('trFBone', () => new THREE.CapsuleGeometry(0.0115, 0.3, 4, 8)), bone, crest, [0, -0.035, -0.022], [0, 0, 1.02 * s]);
    for (let i = 0; i < 3; i++) mesh(once('trFRib', () => new THREE.CapsuleGeometry(0.0075, 0.05, 3, 6)), bone, crest, [(0.09 + i * 0.032) * s, -0.035 + (0.09 + i * 0.032) * -0.6, -0.02], [0, 0, (1.02 - H) * s]);
    mesh(once('trFTail' + s, () => {
      const q = new THREE.Shape();
      q.moveTo(0, 0);
      q.lineTo(0.05, 0.03);
      q.lineTo(0.036, 0);
      q.lineTo(0.05, -0.03);
      return cutout(q, 0.008, 0.005, 2);
    }), bone, crest, [0.14 * s, 0.05, -0.024], [0, 0, s > 0 ? 0.55 : Math.PI - 0.55]);
  }
  mesh(once('trNoseH', () => new THREE.ConeGeometry(0.0115, 0.02, 3).rotateX(Math.PI)), hole, crest, [0, -0.022, 0.045]);
  for (let i = -1; i <= 1; i++) mesh(once('trTooth', () => new THREE.CapsuleGeometry(0.0035, 0.024, 2, 5)), hole, crest, [i * 0.018, -0.066, 0.04]);
  pack(crest);
  pack(g);
  // a great plume
  const plume = new THREE.Group();
  plume.position.set(-0.3, 0.12, 0.16);
  g.add(plume);
  const line = [V(0, 0, 0), V(-0.12, 0.16, -0.05), V(-0.3, 0.24, -0.18), V(-0.48, 0.17, -0.34), V(-0.56, 0.02, -0.44)];
  const f1 = mesh(once('trPlume', () => furGeo(line, 0.052, { n: 420, len: 0.09, flat: 0.65, seed: 13 })), furMat('Plume', '#ff4f6d', '#ffd0d8'), plume);
  f1.scale.set(1, 1, 1);
  mesh(once('trPlumeQ', () => quill(line, 0.013, (u) => 1 - 0.7 * u, 30, 6)), gloss('#ffe9c8', 0.4), plume, [0, 0.035, 0.03]);
  mesh(once('trBuckle', () => new THREE.TorusGeometry(0.042, 0.012, 7, 22)), gold(), plume, [0.0, 0.0, 0.045]);
  return (t) => {
    plume.rotation.z = Math.sin(t * 1.5) * 0.06;
    plume.rotation.y = Math.sin(t * 1.1 + 1) * 0.05;
  };
};

const toadstool: AccessoryBuilder = (cat, parts) => {
  const g = new THREE.Group();
  g.position.set(0, -0.03, 0.0);
  g.rotation.set(-0.1, 0, 0.09);
  g.scale.setScalar(0.86);
  cat.anchors.headTop.add(g);
  parts.push(g);
  const red = gloss('#e02b32', 0.2, { emissive: C('#7a0010'), emissiveIntensity: 0.15 });
  const prof: [number, number][] = [[0.47, 0.055], [0.515, 0.07], [0.525, 0.105], [0.49, 0.2], [0.4, 0.31], [0.26, 0.395], [0.12, 0.43], [0.001, 0.437]];
  mesh(once('trShroom', () => lathe(new THREE.CatmullRomCurve3(prof.map(([r, y]) => V(r, y, 0))).getPoints(26).map((p) => [Math.max(0.0005, p.x), p.y] as [number, number]), 56)), red, g);
  // gills below
  mesh(once('trGill', () => {
    const q = lathe([[0.14, 0.035], [0.3, 0.045], [0.475, 0.058]], 168);
    const p = q.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getX(i), p.getZ(i));
      p.setY(i, p.getY(i) - 0.022 * Math.abs(Math.sin(a * 28)));
    }
    q.computeVertexNormals();
    return q;
  }), mat('trGillM', () => new THREE.MeshStandardMaterial({ color: '#ffe9cf', roughness: 0.8, side: THREE.DoubleSide })), g);
  mesh(once('trStalk', () => lathe([[0.2, -0.06], [0.16, 0.0], [0.15, 0.06]], 30)), gloss('#fff3e0', 0.6, { side: THREE.DoubleSide }), g);
  // the white spots lie on the curve
  const curve = new THREE.CatmullRomCurve3(prof.map(([r, y]) => V(r, y, 0)));
  const spot = (a: number, u: number, s: number, to: THREE.Object3D = g) => {
    const p = curve.getPoint(u);
    const d = curve.getTangent(u);
    const n = V(d.y, -d.x, 0).normalize();
    const m = mesh(ball(), gloss('#fffaf0', 0.5), to, [Math.sin(a) * p.x, p.y, Math.cos(a) * p.x]);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), V(Math.sin(a) * n.x, n.y, Math.cos(a) * n.x).normalize());
    m.scale.set(s, s * 0.28, s);
  };
  for (const [a, u, s] of [[0.15, 0.5, 0.082], [0.95, 0.38, 0.056], [1.6, 0.56, 0.075], [2.5, 0.42, 0.062], [3.3, 0.58, 0.08], [4.2, 0.4, 0.064], [5.0, 0.56, 0.07], [5.7, 0.37, 0.05], [0.55, 0.72, 0.05], [2.9, 0.76, 0.045], [4.7, 0.74, 0.048], [0.5, 0.29, 0.034], [5.35, 0.27, 0.036], [3.9, 0.27, 0.036], [2.0, 0.28, 0.034]] as const) spot(a, u, s);
  // three little ones grow beside it
  for (const [x, y, z, s, r] of [[-0.24, -0.19, 0.44, 0.34, 0.3], [-0.42, -0.24, 0.36, 0.24, 0.55], [0.36, -0.22, 0.4, 0.26, -0.45]] as const) {
    const m = new THREE.Group();
    m.position.set(x, y, z);
    m.rotation.set(0.35, 0, r);
    m.scale.setScalar(s);
    g.add(m);
    mesh(once('trShroom', () => new THREE.BufferGeometry()), red, m, [0, 0.22, 0]);
    mesh(once('trStalk2', () => lathe([[0.17, -0.12], [0.12, 0.06], [0.13, 0.28]], 18)), gloss('#fff3e0', 0.6, { side: THREE.DoubleSide }), m);
    const dots = new THREE.Group();
    for (let i = 0; i < 6; i++) spot(i * 1.05 + s * 9, i % 2 ? 0.42 : 0.66, i % 2 ? 0.075 : 0.095, dots);
    for (const d of [...dots.children]) {
      d.position.y += 0.22;
      m.add(d);
    }
    m.updateMatrix();
    for (const c of [...m.children]) {
      c.updateMatrix();
      c.applyMatrix4(m.matrix);
      g.add(c);
    }
    g.remove(m);
  }
  pack(g);
  // a ladybird that takes a walk over the cap
  const bug = new THREE.Group();
  g.add(bug);
  mesh(ball(), gloss('#ffb01f', 0.15), bug, [0, 0.018, 0], [0, 0, 0], [0.032, 0.026, 0.038]);
  mesh(ball(), gloss('#1d0f2b', 0.3), bug, [0, 0.014, 0.036], [0, 0, 0], [0.02, 0.017, 0.016]);
  for (const [x, z] of [[0.015, 0.012], [-0.015, 0.012], [0.017, -0.014], [-0.017, -0.014]]) mesh(ball(), gloss('#1d0f2b', 0.3), bug, [x, 0.037, z], [0, 0, 0], [0.007, 0.005, 0.007]);
  pack(bug);
  const flies = [0, 1, 2].map((i) => {
    const s = glowSprite('#fff27a', 0.17, 0.9);
    g.add(s);
    return { s, i };
  });
  const n = new THREE.Vector3();
  const x = new THREE.Vector3();
  const z = new THREE.Vector3();
  const m4 = new THREE.Matrix4();
  return (t) => {
    const a = 0.55 + Math.sin(t * 0.23) * 1.1;
    const u = 0.63;
    const p = curve.getPoint(u);
    const d = curve.getTangent(u);
    n.set(Math.sin(a) * d.y, -d.x, Math.cos(a) * d.y).normalize();
    z.set(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(Math.cos(t * 0.23) >= 0 ? 1 : -1);
    x.crossVectors(n, z).normalize();
    bug.position.set(Math.sin(a) * p.x, p.y, Math.cos(a) * p.x);
    bug.quaternion.setFromRotationMatrix(m4.makeBasis(x, n, z));
    for (const { s, i } of flies) {
      const b = t * (0.5 + i * 0.13) + i * 2.2;
      s.position.set(Math.sin(b) * 0.68, 0.16 + 0.16 * Math.sin(t * 0.9 + i * 2), Math.cos(b) * 0.6);
      s.material.opacity = 0.35 + 0.6 * Math.max(0, Math.sin(t * 2.3 + i * 2));
    }
  };
};

const rainCloud: AccessoryBuilder = (cat, parts) => {
  const HIGH = 0.25;
  const g = new THREE.Group();
  g.position.set(0, HIGH, 0.06);
  g.scale.setScalar(0.94);
  cat.anchors.headTop.add(g);
  parts.push(g);
  const puff = mat('trPuff', () => new THREE.MeshPhysicalMaterial({ color: '#eef3ff', roughness: 0.9, sheen: 1, sheenColor: C('#ffffff'), emissive: '#8fa8e8', emissiveIntensity: 0.2 }));
  const cloud = new THREE.Group();
  g.add(cloud);
  for (const [x, y, z, r] of [[0, 0.03, 0, 0.165], [0.17, 0.0, 0.02, 0.13], [-0.17, 0.0, 0.02, 0.135], [0.3, -0.03, 0, 0.09], [-0.3, -0.03, 0, 0.095], [0.08, 0.1, -0.02, 0.12], [-0.09, 0.09, -0.02, 0.115], [0.1, -0.04, 0.09, 0.1], [-0.1, -0.04, 0.09, 0.1], [0, -0.04, -0.1, 0.12], [0.2, -0.05, -0.05, 0.09], [-0.2, -0.05, -0.05, 0.09]] as const) mesh(ball(), puff, cloud, [x, y, z], [0, 0, 0], [r, r * 0.92, r]);
  // he is having a very good nap
  const ink = gloss('#4a5a9a', 0.5);
  for (const s of [1, -1]) {
    mesh(once('trShut', () => new THREE.TorusGeometry(0.026, 0.0065, 6, 16, Math.PI).rotateZ(Math.PI)), ink, cloud, [0.068 * s, 0.022, 0.172]);
    mesh(ball(), gloss('#ffa6c4', 0.6), cloud, [0.115 * s, -0.018, 0.168], [0, 0.4 * s, 0], [0.024, 0.014, 0.006]);
  }
  mesh(once('trSmile', () => new THREE.TorusGeometry(0.017, 0.0055, 6, 14, Math.PI).rotateZ(Math.PI)), ink, cloud, [0, -0.01, 0.188]);
  pack(cloud);
  // a rainbow behind it
  const bow = new THREE.Group();
  bow.position.set(0, -0.09, -0.09);
  g.add(bow);
  const COLS = ['#ff5f6d', '#ffa53c', '#ffe14d', '#5fd96f', '#4fb4ff', '#a07bff'];
  mesh(once('trRainbow', () => {
    const NU = 48;
    const g2 = slab(NU, 12, (u, v, side) => {
      const a = (u - 0.5) * Math.PI * 1.06;
      const r = 0.24 + 0.17 * v;
      return V(Math.sin(a) * r, Math.cos(a) * r, (side ? 0.02 : -0.012) + 0.008 * Math.abs(Math.sin(v * Math.PI * 6)));
    });
    const uv = g2.getAttribute('uv');
    return tinted(g2, (i) => C(COLS[5 - Math.min(5, Math.floor(uv.getY(i) * 5.999))]));
  }), mat('trRainbowM', () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.8, emissive: '#ffffff', emissiveIntensity: 0.08, side: THREE.DoubleSide })), bow);
  // a tiny flash of lightning, now and then
  const bolt = mesh(once('trBolt', () => {
    const s = new THREE.Shape();
    for (const [i, [x, y]] of [[0.02, 0.09], [-0.045, -0.015], [-0.005, -0.015], [-0.025, -0.11], [0.05, 0.015], [0.01, 0.015], [0.035, 0.09]].entries()) i ? s.lineTo(x, y) : s.moveTo(x, y);
    return cutout(s, 0.012, 0.007, 2);
  }), mat('trBoltM', () => lit('#ffe14d', 1.2)), g, [0.235, -0.16, 0.05], [0, 0, 0.1]);
  const rain = drift(g, parts, { map: dropDot(), colors: ['#7fc8ff', '#a9dcff', '#5fa8ff'], n: 26, inner: 0.02, radius: 0.32, height: 0.34, size: 0.075, speed: -1.0, swirl: 0, sway: 0.004, spin: 0 });
  const wet = parts[parts.length - 1];
  wet.position.set(0, -0.36, 0.1);
  return (t) => {
    g.position.y = HIGH + Math.sin(t * 1.3) * 0.02;
    cloud.scale.set(1 + Math.sin(t * 2.1) * 0.018, 1 - Math.sin(t * 2.1) * 0.025, 1);
    const k = t % 4.3;
    bolt.visible = k < 0.16 || (k > 0.26 && k < 0.5);
    rain(t);
  };
};
const dropDot = () =>
  make('trDrop', 64, (g) => {
    g.fillStyle = '#fff';
    g.beginPath();
    g.moveTo(32, 6);
    g.bezierCurveTo(36, 24, 44, 34, 44, 44);
    g.arc(32, 44, 12, 0, Math.PI);
    g.bezierCurveTo(20, 34, 28, 24, 32, 6);
    g.fill();
  });

/* ---------------- on his nose ---------------- */

const pixelShades: AccessoryBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  const S = 0.0675;
  const W = 21;
  const black = gloss('#14101f', 0.1);
  const shine = mat('trPixShine', () => new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  const soft = gloss('#5b4fa8', 0.1);
  const box = once('trPix', () => new THREE.BoxGeometry(S * 1.002, S * 1.002, 0.075));
  // mirrored by hand, so both glasses are the same
  const row = (r: number, c: number) => {
    const k = Math.abs(c - (W - 1) / 2);
    if (r < 2) return k <= 10;
    const inner = [0, 0, 1, 1, 2, 3][r];
    const outer = [10, 10, 9, 9, 8, 7][r];
    return k >= inner && k <= outer;
  };
  for (let r = 0; r < 6; r++)
    for (let c = 0; c < W; c++) {
      if (!row(r, c)) continue;
      const x = (c - (W - 1) / 2) * S;
      const k = Math.abs(c - (W - 1) / 2);
      const z = 0.795 - Math.max(0, Math.floor((k - 5) / 2)) * 0.045;
      // two slanting gleams in each glass
      const inGlass = r > 1 && r < 5;
      const d = (((c > 10 ? c - 11 : c) + r) % 21) as number;
      const m = inGlass && (d === 5 || d === 6) ? shine : inGlass && d === 8 ? soft : black;
      mesh(box, m, head, [x, 0.675 - r * S, z]);
    }
  for (const s of [1, -1]) for (let i = 0; i < 6; i++) mesh(once('trPixArm', () => new THREE.BoxGeometry(0.05, S * 1.4, S * 1.6)), black, head, [(10.4 * S + 0.005 - Math.max(0, i - 2) * 0.012) * s, 0.643, 0.65 - i * S * 1.36]);
  pack(head);
  const gleam = new THREE.Sprite(new THREE.SpriteMaterial({ map: starDot(), color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  gleam.position.set(0.5, 0.66, 0.85);
  head.add(gleam);
  return (t) => {
    const k = t % 3.4;
    const q = k < 0.7 ? Math.sin((k / 0.7) * Math.PI) : 0;
    gleam.scale.setScalar(0.001 + q * 0.42);
    gleam.material.rotation = k * 1.6;
  };
};

const snorkel: AccessoryBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  const A = 0.86;
  const at = (a: number, y: number, off: number) => V(Math.sin(a) * 0.66 * (1 + off), 0.475 + y, 0.03 + Math.cos(a) * 0.74 * (1 + off));
  // the outline of the mask: round corners, a notch for the nose
  const N = 88;
  const outline = Array.from({ length: N }, (_, i) => {
    const w = (i / N) * Math.PI * 2;
    const x = Math.sign(Math.cos(w)) * Math.abs(Math.cos(w)) ** 0.42 * A;
    let y = Math.sign(Math.sin(w)) * Math.abs(Math.sin(w)) ** 0.62 * 0.262;
    if (y < 0) y += 0.13 * Math.exp(-((x / 0.16) ** 2));
    return [x, y] as const;
  });
  const rubber = gloss('#13b9b0', 0.35);
  mesh(once('trMask', () => tube(outline.map(([a, y]) => at(a, y, 0.0)), 0.043, 200, 12, true)), rubber, head);
  mesh(once('trMaskI', () => tube(outline.map(([a, y]) => at(a * 0.955, y * 0.9, 0.05)), 0.017, 200, 8, true)), gloss('#ffd23f', 0.25), head);
  // skirt of soft rubber towards the face
  mesh(once('trSkirt', () => slab(N, 4, (u, v, side) => {
    const [a, y] = outline[Math.round(u * N) % N];
    const o = at(a, y, 0);
    const f = headYP(Math.atan2(o.x, o.z - 0.06), Math.atan2(o.y - 0.38, Math.hypot(o.x, o.z - 0.06)), 0.012);
    return o.lerp(f, v).multiplyScalar(side ? 1 : 0.995);
  })), gloss('#0d8f8a', 0.5, { side: THREE.DoubleSide }), head);
  // the glass
  const glass = mat('trGlass', () => new THREE.MeshPhysicalMaterial({ color: '#a6ecff', transparent: true, opacity: 0.2, roughness: 0.03, clearcoat: 1, depthWrite: false, emissive: '#5fd8ff', emissiveIntensity: 0.18, side: THREE.DoubleSide }));
  const pane = mesh(once('trPane', () => {
    const pos: number[] = [];
    const idx: number[] = [];
    const R = 7;
    for (let j = 0; j <= R; j++) for (const [a, y] of outline) {
      const k = j / R;
      const p = at(a * 0.955 * k, y * 0.9 * k, 0.05);
      pos.push(p.x, p.y, p.z);
    }
    for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) {
      const n = (i + 1) % N;
      idx.push(j * N + i, (j + 1) * N + i, j * N + n, j * N + n, (j + 1) * N + i, (j + 1) * N + n);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }), glass, head);
  pane.castShadow = false;
  pane.renderOrder = 3;
  const gleam = mat('trGleam', () => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.65, depthWrite: false }));
  for (const [a, l, w] of [[-0.6, 0.13, 0.017], [-0.52, 0.075, 0.011], [0.34, 0.1, 0.014]] as const) {
    const m = mesh(once('trGl' + l, () => new THREE.CapsuleGeometry(w, l, 3, 8).scale(1, 1, 0.2)), gleam, head);
    m.position.copy(at(a, 0.1, 0.062));
    m.rotation.set(0, a, -0.62, 'YXZ');
    m.castShadow = false;
    m.renderOrder = 4;
  }
  // strap
  mesh(once('trStrap', () => slab(64, 3, (u, v, side) => {
    const a = A * 1.06 + (Math.PI * 2 - A * 2.12) * u;
    return headYP(a, 0.14 + 0.1 * Math.sin(u * Math.PI) + (v - 0.5) * 0.15, side ? 0.03 : 0.004);
  })), rubber, head);
  for (const s of [1, -1]) {
    const b = mesh(once('trClip', () => new THREE.BoxGeometry(0.07, 0.12, 0.05)), gloss('#ffd23f', 0.25), head);
    faceOut(b, 1.0 * s, 0.14, 0.035);
  }
  // the snorkel runs from his mouth, past the mask and up
  const pipe = [V(0.05, 0.2, 0.7), V(0.24, 0.13, 0.73), V(0.5, 0.17, 0.6), V(0.71, 0.36, 0.34), V(0.78, 0.68, 0.18), V(0.78, 1.0, 0.1), V(0.76, 1.22, 0.05)];
  mesh(once('trPipe', () => tube(pipe, 0.045, 90, 14)), gloss('#ff7a2e', 0.2), head);
  const pc = new THREE.CatmullRomCurve3(pipe);
  for (const u of [0.72, 0.79, 0.86]) {
    const p = pc.getPointAt(u);
    const m = mesh(once('trPipeR', () => lathe([[0.046, -0.02], [0.049, -0.018], [0.049, 0.018], [0.046, 0.02]], 20)), gloss('#ffffff', 0.25), head, [p.x, p.y, p.z]);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), pc.getTangentAt(u));
  }
  mesh(ball(), gloss('#ffffff', 0.35), head, [0.045, 0.2, 0.69], [0, 0, 0], [0.06, 0.036, 0.03]);
  mesh(once('trTop', () => lathe([[0.046, -0.03], [0.062, 0.0], [0.062, 0.06], [0.05, 0.085], [0.028, 0.085], [0.026, 0.0]], 22)), gloss('#ffd23f', 0.25), head, [0.758, 1.21, 0.05]);
  pack(head);
  const air = drift(head, parts, { map: bubbleDot(), colors: ['#ffffff', '#c9f4ff', '#ffffff'], n: 7, inner: 0.0, radius: 0.06, height: 0.45, size: 0.075, speed: 0.36, swirl: 0.6, sway: 0.03, spin: 0.2 });
  parts[parts.length - 1].position.set(0.76, 1.28, 0.05);
  return air;
};

const roseForYou: AccessoryBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  const g = new THREE.Group();
  g.position.set(0.02, 0.185, 0.645);
  g.rotation.set(0.08, 0, 0.1);
  head.add(g);
  const green = gloss('#2f9a4a', 0.45);
  mesh(once('trStem', () => quill([V(-0.34, -0.02, -0.1), V(-0.15, 0.0, 0.0), V(0.05, 0.0, 0.02), V(0.25, 0.015, -0.01), V(0.4, 0.06, -0.06)], 0.0165, (u) => 0.8 + 0.3 * u, 40, 8)), green, g);
  for (const [x, a] of [[-0.24, 2.6], [-0.1, 0.4], [0.16, 2.9], [0.27, 0.3]]) mesh(once('trThorn', () => new THREE.ConeGeometry(0.011, 0.034, 6).translate(0, 0.024, 0)), green, g, [x, 0.0, -0.01], [0, 0, a]);
  const leaf = once('trLeaf', () => slab(10, 14, (u, v, side) => {
    const w = 0.052 * Math.sin(Math.min(1, v) * Math.PI) ** 0.75 * (1 + 0.1 * Math.sin(v * 40));
    const x = (u * 2 - 1) * w;
    return V(x, 0.17 * v, 0.35 * x * x * 8 - 0.05 * v * v + (side ? 0.005 : -0.003));
  }));
  mesh(leaf, green, g, [0.24, 0.01, -0.01], [0.3, 0, 0.55]);
  mesh(leaf, green, g, [0.19, 0.0, 0.0], [0.5, 0, 2.5], [0.85, 0.85, 1]);
  // the flower: petals that curl around each other
  const rose = new THREE.Group();
  rose.position.set(0.43, 0.085, -0.055);
  rose.rotation.set(0.95, 0.25, -0.42);
  g.add(rose);
  const petals = [1, 2, 3, 4].map((i) => mat('trPetalM' + i, () => new THREE.MeshPhysicalMaterial({ color: ['#6e0316', '#93061f', '#b80d2b', '#d41c3b'][i - 1], roughness: 0.62, sheen: 0.5, sheenColor: C('#ff6f86'), sheenRoughness: 0.4, envMapIntensity: 0.5, side: THREE.DoubleSide })));
  const petal = once('trPetal', () => slab(14, 10, (u, v, side) => {
    const a = (u - 0.5) * 1.9 * (0.55 + 0.45 * v);
    const r = 0.34 + 0.5 * v ** 1.5;
    const lip = 0.16 * Math.max(0, v - 0.72) * 3.5;
    return V(Math.sin(a) * (r + lip), v * 0.86 - 0.3 * lip - 0.09 * (Math.abs(u - 0.5) * 2) ** 2.5 * v, Math.cos(a) * (r + lip) + (side ? 0.02 : 0));
  }));
  for (const [n, s, h, m, open] of [[3, 0.04, 2.75, 0, -0.1], [3, 0.062, 1.8, 0, -0.06], [4, 0.086, 1.32, 1, 0.02], [5, 0.112, 1.02, 2, 0.12], [6, 0.142, 0.76, 3, 0.26], [6, 0.165, 0.54, 3, 0.46]] as const)
    for (let i = 0; i < n; i++) {
      const q = new THREE.Group();
      q.rotation.y = (i / n) * Math.PI * 2 + n * 0.7;
      const p = mesh(petal, petals[m], q, [0, -0.01, 0], [open, 0, 0.05 * Math.sin(i * 2.3)], [s, s * h * (1 + 0.07 * Math.sin(i * 1.7 + n)), s]);
      q.updateMatrix();
      p.updateMatrix();
      p.applyMatrix4(q.matrix);
      rose.add(p);
    }
  mesh(once('trBud', () => lathe([[0.001, 0], [0.02, 0.02], [0.022, 0.07], [0.012, 0.108], [0.001, 0.116]], 16)), petals[1], rose);
  for (let i = 0; i < 5; i++) mesh(once('trSepal', () => new THREE.ConeGeometry(0.02, 0.09, 6).scale(1, 1, 0.35).translate(0, 0.045, 0)), green, rose, [0, -0.01, 0], [1.75, (i / 5) * Math.PI * 2, 0]).rotation.set(1.8, (i / 5) * Math.PI * 2, 0, 'YXZ');
  // a drop of dew
  mesh(ball(), mat('trDew', () => new THREE.MeshPhysicalMaterial({ color: '#dff6ff', roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.75 })), rose, [0.03, 0.075, 0.118], [0, 0, 0], [0.013, 0.015, 0.009]);
  pack(rose);
  pack(g);
  const fall = drift(cat.root, parts, { map: petalDot(), colors: ['#e02340', '#ff5a72', '#c01030'], n: 7, inner: 0.35, radius: 0.85, height: 1.35, size: 0.075, speed: -0.13, swirl: 0.3, sway: 0.14, spin: 2, flip: true });
  return (t) => {
    g.rotation.z = 0.1 + Math.sin(t * 1.2) * 0.025;
    fall(t);
  };
};

/* ---------------- around his neck ---------------- */

const RAINBOW = ['#e01e30', '#ff7a10', '#ffc400', '#1fa845', '#0f7fe0', '#6236e0', '#e83a9c', '#fff0dc'].map(C);
/** The wool of the scarf: the colours are in the shape itself and the light is that of the furniture, which every phone draws well. */
const wool = () => mat('trWool', () => new SoftMaterial({ vertexColors: true, rough: 1, rim: 0.12 }));
/** a thick ring of knitted wool, one colour after another */
const woolRing = (R: number, r: number) => {
  const [stripes, along, around] = [24, 4, 28];
  const at = (a: number, b: number) => {
    const k = 1 + 0.13 * Math.sin(a * 4 + b * 2) + 0.06 * Math.sin(a * 9 - b) + 0.055 * Math.cos(b * 14);
    const q = R + Math.cos(b) * r * k;
    return V(Math.cos(a) * q, Math.sin(a) * q, Math.sin(b) * r * k);
  };
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const e = 0.012;
  for (let s = 0; s < stripes; s++) {
    const base = pos.length / 3;
    for (let i = 0; i <= along; i++)
      for (let j = 0; j <= around; j++) {
        const u = ((s + i / along) / stripes) * Math.PI * 2;
        const v = (j / around) * Math.PI * 2;
        const p = at(u, v);
        const n = at(u + e, v).sub(at(u - e, v)).cross(at(u, v + e).sub(at(u, v - e))).normalize();
        // the grooves between the stitches are a little darker
        const c = RAINBOW[s % 8].clone().multiplyScalar(j % 2 ? 0.8 : 1);
        pos.push(p.x, p.y, p.z);
        nor.push(n.x, n.y, n.z);
        col.push(c.r, c.g, c.b);
      }
    const row = around + 1;
    for (let i = 0; i < along; i++)
      for (let j = 0; j < around; j++) {
        const k = base + i * row + j;
        idx.push(k, k + row, k + 1, k + 1, k + row, k + row + 1);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
};
/** crisp stripes over any shape: every triangle has one colour */
const striped = (g: THREE.BufferGeometry, n: number, from = 0) => {
  const q = g.index ? g.toNonIndexed() : g;
  const uv = q.getAttribute('uv');
  const c: number[] = [];
  for (let i = 0; i < uv.count; i += 3) {
    const v = (uv.getY(i) + uv.getY(i + 1) + uv.getY(i + 2)) / 3;
    const k = RAINBOW[(from + Math.min(n - 1, Math.floor(v * n))) % 8];
    for (let j = 0; j < 3; j++) c.push(k.r, k.g, k.b);
  }
  q.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return q;
};
const rainbowScarf: AccessoryBuilder = (cat, parts) => {
  const g = new THREE.Group();
  cat.anchors.neck.add(g);
  parts.push(g);
  mesh(once('trScarf1', () => woolRing(0.42, 0.125)), wool(), g, [0, -0.03, 0], [H + 0.2, 0, 0], [1.04, 1, 1]);
  mesh(once('trScarf2', () => woolRing(0.45, 0.1)), wool(), g, [0, -0.13, 0.015], [H + 0.24, 0.06, 0.8]);
  mesh(once('trKnot', () => striped(new THREE.SphereGeometry(1, 24, 16), 4, 2)), wool(), g, [0.2, -0.17, 0.47], [0, 0.3, 0.3], [0.12, 0.105, 0.085]);
  const end = (key: string, L: number, flow: number) => {
    const q = new THREE.Group();
    const W = 0.115;
    const at = (u: number, v: number) => V((u - 0.5) * 2 * W * (0.75 + 0.3 * v), -L * v, 0.05 * Math.sin(v * 5) * flow + 0.02 * Math.sin(u * 6));
    const n = Math.round(L * 15);
    mesh(once(key, () => striped(slab(8, n * 3, (u, v, side) => at(u, v).add(V(0, 0, (side ? 0.017 : -0.017) * (1 + 0.35 * Math.cos(u * Math.PI * 16))))), n)), wool(), q);
    for (let i = 0; i < 9; i++) {
      const p = at((i + 0.5) / 9, 1);
      mesh(once('trFringe' + (i % 5), () => striped(lathe([[0.001, -0.095], [0.017, -0.085], [0.0125, -0.03], [0.007, 0]], 8), 1, i % 5)), wool(), q, [p.x, p.y, p.z], [0.1 * Math.sin(i * 3), 0, 0.12 * Math.sin(i * 5)]);
    }
    return pack(q);
  };
  pack(g);
  const a = end('trEnd1', 0.42, 0.6);
  a.position.set(0.23, -0.22, 0.52);
  a.rotation.set(-0.24, 0.32, 0.12);
  g.add(a);
  const b = end('trEnd2', 0.66, 1.2);
  b.position.set(-0.34, -0.09, -0.32);
  b.rotation.set(0, 0, 0);
  g.add(b);
  return (t) => {
    a.rotation.x = -0.24 + Math.sin(t * 1.6) * 0.03;
    // the long end flies in the wind behind him
    b.rotation.set(1.05 + Math.sin(t * 2.3) * 0.12, -0.7 + Math.sin(t * 1.5) * 0.16, -0.55 + Math.sin(t * 2.9) * 0.08, 'YXZ');
  };
};

const goldenCatch: AccessoryBuilder = (cat, parts) => {
  const g = new THREE.Group();
  g.position.set(0, -0.06, 0.03);
  g.rotation.x = 0.24;
  cat.anchors.neck.add(g);
  parts.push(g);
  // heavy links that lie flat against each other
  const link = once('trLink', () => {
    const q = new THREE.TorusGeometry(0.052, 0.0215, 9, 22);
    const p = q.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getY(i), p.getX(i));
      p.setXYZ(i, p.getX(i) * 1.35, p.getY(i), p.getZ(i) * 1.15 + 0.018 * Math.sin(a * 2));
    }
    q.computeVertexNormals();
    return q;
  });
  const N = 30;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const m = mesh(link, gold(), g, [Math.sin(a) * 0.46, 0, Math.cos(a) * 0.46]);
    m.rotation.set(-0.9, a, 0.35, 'YXZ');
  }
  const dia = mat('trDia', () => new THREE.MeshPhysicalMaterial({ color: '#eafcff', roughness: 0.02, metalness: 0.1, clearcoat: 1, emissive: '#9fe6ff', emissiveIntensity: 0.45, flatShading: true, envMapIntensity: 2 }));
  const cut = once('trCut', () => lathe([[0.001, 0], [1, 0.62], [0.98, 0.74], [0.6, 1.0], [0.001, 1.0]], 8).rotateX(H).translate(0, 0, -0.5));
  // the catch of the day
  const fish = new THREE.Group();
  fish.position.set(0, -0.15, 0.545);
  fish.rotation.set(-0.42, 0, 0);
  g.add(fish);
  const top = gold();
  const headS = new THREE.Shape();
  headS.moveTo(-0.13, 0);
  headS.quadraticCurveTo(-0.15, 0.1, -0.24, 0.105);
  headS.quadraticCurveTo(-0.33, 0.08, -0.36, -0.01);
  headS.lineTo(-0.3, -0.02);
  headS.lineTo(-0.345, -0.055);
  headS.quadraticCurveTo(-0.29, -0.115, -0.22, -0.105);
  headS.quadraticCurveTo(-0.14, -0.09, -0.13, 0);
  mesh(once('trFHead', () => cutout(headS, 0.03, 0.018, 12)), top, fish, [0.02, 0, 0]);
  mesh(once('trFSpine', () => quill([V(-0.14, 0, 0.02), V(0.05, 0.012, 0.03), V(0.24, 0, 0.02)], 0.025, (u) => 1 - 0.35 * u, 22, 9)), top, fish);
  [0.12, 0.105, 0.085, 0.062].forEach((h, i) => {
    for (const s of [1, -1]) mesh(once('trFR' + i + s, () => quill([V(-0.06 + i * 0.077, 0, 0.022), V(-0.045 + i * 0.077, h * 0.6 * s, 0.03), V(-0.01 + i * 0.077, h * s, 0.012)], 0.019, (u) => 1 - 0.25 * u, 14, 8)), top, fish);
  });
  const tailS = new THREE.Shape();
  tailS.moveTo(0.22, 0);
  tailS.quadraticCurveTo(0.27, 0.06, 0.36, 0.12);
  tailS.quadraticCurveTo(0.32, 0, 0.36, -0.12);
  tailS.quadraticCurveTo(0.27, -0.06, 0.22, 0);
  mesh(once('trFT', () => cutout(tailS, 0.026, 0.016, 10)), top, fish);
  mesh(cut, dia, fish, [-0.225, 0.028, 0.055], [0, 0, 0], [0.034, 0.034, 0.03]);
  for (const [x, y, s] of [[-0.28, 0.0, 0.0135], [-0.27, 0.055, 0.0125], [-0.2, -0.05, 0.0145], [-0.25, -0.045, 0.0115], [-0.17, 0.05, 0.0125], [0.3, 0.055, 0.0135], [0.3, -0.055, 0.0135], [0.27, 0, 0.0145], [-0.02, 0.012, 0.0125], [0.06, 0.012, 0.0125], [0.14, 0.01, 0.0115], [0.2, 0.004, 0.0105]] as const) mesh(cut, dia, fish, [x, y, 0.05], [0, 0, 0], [s, s, 0.02]);
  mesh(once('trBail', () => new THREE.TorusGeometry(0.032, 0.012, 8, 20).rotateY(H)), top, fish, [0, 0.055, 0.02]);
  pack(fish);
  pack(g);
  const glints = [[-0.24, 0.05], [0.31, 0.08], [0.05, -0.09]].map(([x, y]) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starDot(), color: '#fffbe0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.position.set(x, y, 0.1);
    fish.add(s);
    return s;
  });
  return (t) => {
    fish.rotation.z = Math.sin(t * 1.7) * 0.06;
    glints.forEach((s, i) => {
      const k = (t * 0.55 + i * 0.36) % 1;
      const q = k < 0.35 ? Math.sin((k / 0.35) * Math.PI) : 0;
      s.scale.setScalar(0.001 + q * 0.3);
      s.material.rotation = k * 2;
    });
  };
};

const fairyLights: AccessoryBuilder = (cat, parts) => {
  const g = new THREE.Group();
  g.position.set(0, -0.04, 0.075);
  g.rotation.x = 0.2;
  cat.anchors.neck.add(g);
  parts.push(g);
  const cord = gloss('#1f6b46', 0.5);
  const N = 14;
  const at = (a: number, d = 0) => {
    const k = Math.abs(Math.sin((a * N) / 2));
    return V(Math.sin(a) * (0.47 + 0.05 * k + d), -0.01 - 0.075 * k, Math.cos(a) * (0.47 + 0.05 * k + d));
  };
  const loop = Array.from({ length: N * 8 }, (_, i) => at((i / (N * 8)) * Math.PI * 2));
  mesh(once('trCord', () => tube(loop, 0.0115, N * 22, 6, true)), cord, g);
  mesh(once('trCord2', () => tube(loop.map((p, i) => V(p.x * 1.0, p.y + 0.016 * Math.sin(i * 1.4), p.z).add(V(p.x, 0, p.z).multiplyScalar(0.03 * Math.cos(i * 1.4)))), 0.0095, N * 22, 6, true)), cord, g);
  const COLS = ['#ff4f5f', '#ffd23f', '#4fd4ff', '#7dff8a'];
  const mats = COLS.map((c) => new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: 1.2, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.95 }));
  const bulb = once('trBulb', () => lathe([[0.001, -0.115], [0.018, -0.1], [0.036, -0.062], [0.034, -0.03], [0.022, -0.006], [0.016, 0]], 14));
  const cap = once('trCapB2', () => lathe([[0.021, -0.012], [0.0215, 0.022], [0.012, 0.03], [0.001, 0.03]], 12));
  const glows: { s: THREE.Sprite; c: number }[] = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + Math.PI / N;
    const p = at(a, 0.02);
    const lean: [number, number, number] = [0.5 * Math.cos(a) * -1, 0, 0.5 * Math.sin(a)];
    mesh(bulb, mats[i % 4], g, [p.x, p.y - 0.02, p.z], lean);
    mesh(cap, cord, g, [p.x, p.y - 0.018, p.z], lean);
    if (Math.cos(a) > -0.5) {
      const s = glowSprite(COLS[i % 4], 0.3, 0.6);
      s.position.set(p.x * 1.1, p.y - 0.09, p.z * 1.1);
      g.add(s);
      glows.push({ s, c: i % 4 });
    }
  }
  // a star in the middle
  mesh(once('trStar', () => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + H;
      const r = i % 2 ? 0.045 : 0.1;
      if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    return cutout(s, 0.018, 0.014, 2);
  }), mat('trStarM', () => lit('#ffd95a', 1.1)), g, [0, -0.13, 0.55], [-0.3, 0, 0]);
  const halo = glowSprite('#ffe27a', 0.55, 0.5);
  halo.position.set(0, -0.12, 0.62);
  g.add(halo);
  pack(g);
  return (t) => {
    // the lights run around, two by two
    const on = COLS.map((_, i) => 0.5 + 0.5 * Math.sin(t * 3.4 + i * H));
    mats.forEach((m, i) => (m.emissiveIntensity = 0.25 + on[i] * 1.5));
    for (const { s, c } of glows) s.material.opacity = 0.12 + on[c] * 0.6;
    halo.material.opacity = 0.35 + 0.25 * Math.sin(t * 2.1);
  };
};

export const ROAD_ACCESSORIES: Partial<Record<AccessoryId, AccessoryBuilder>> = {
  propellerCap,
  rubberDuck,
  butterflies,
  captainHat,
  toadstool,
  rainCloud,
  pixelShades,
  snorkel,
  roseForYou,
  rainbowScarf,
  goldenCatch,
  fairyLights,
};
