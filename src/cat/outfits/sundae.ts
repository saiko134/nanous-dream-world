/** Sundae Best: pink icing that drips, whipped cream with a cherry, a waffle skirt and far too many sprinkles. */
import * as THREE from 'three';
import { addRim } from '../../three/builder';
import { H, V, bodyR, cuff, dice, drift, frontLegs, group, hindParts, lathe, mat, uvs, type SkinBuilder } from '../dress';
import { beadGeo, aim, headYP, mesh, onHead, once, pack, quill, slab, tube } from '../parts';
import { candyStripes, lollySwirl, sprinkleDot, waffle } from './fabrics';

const icing = () =>
  mat('sbIcing', () => {
    const m = new THREE.MeshPhysicalMaterial({ color: '#ff6fa8', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.6, sheenColor: new THREE.Color('#ffd0e4'), emissive: '#ff2f7f', emissiveIntensity: 0.1, envMapIntensity: 1.1, side: THREE.DoubleSide });
    addRim(m, 0.35, new THREE.Color('#ffe0ee'));
    return m;
  });
const cream = () => mat('sbCream', () => new THREE.MeshPhysicalMaterial({ color: '#fff4e0', roughness: 0.5, sheen: 1, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.5, emissive: '#ffcf9a', emissiveIntensity: 0.07 }));
const choco = () => mat('sbChoco', () => new THREE.MeshPhysicalMaterial({ color: '#4b2010', roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.3, side: THREE.DoubleSide }));
const wafer = () => mat('sbWaffle', () => new THREE.MeshStandardMaterial({ map: waffle(), roughness: 0.68, side: THREE.DoubleSide }));
const waferFold = () => mat('sbWaffleF', () => new THREE.MeshStandardMaterial({ map: waffle(), roughness: 0.68, side: THREE.DoubleSide, vertexColors: true }));
const cane = () => mat('sbCane', () => new THREE.MeshPhysicalMaterial({ map: candyStripes('red', '#fffaf4', '#ee2f56', '#ff8fae'), roughness: 0.16, clearcoat: 1, side: THREE.DoubleSide }));
const mint = () => mat('sbMint', () => new THREE.MeshPhysicalMaterial({ map: candyStripes('mint', '#ffe9f3', '#ff93bf', '#8fe6d0'), roughness: 0.3, clearcoat: 0.8, side: THREE.DoubleSide }));
const cherry = () => mat('sbCherry', () => new THREE.MeshPhysicalMaterial({ color: '#d4062a', roughness: 0.08, clearcoat: 1, emissive: '#7a0014', emissiveIntensity: 0.35, envMapIntensity: 1.4 }));
const stem = () => mat('sbStem', () => new THREE.MeshStandardMaterial({ color: '#5d8a2c', roughness: 0.6 }));
const sugar = () => mat('sbSugar', () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.25, clearcoat: 0.9 }));
const COLORS = ['#ffffff', '#ffe14d', '#58d4ff', '#8ff0a0', '#b98aff', '#ff9b3d', '#ff4f8f'].map((c) => new THREE.Color(c));
const ball = beadGeo;

/** hundreds of sprinkles in one shape: every one lies flat on its spot, turned some other way */
function sprinkles(spots: { p: THREE.Vector3; n: THREE.Vector3 }[], size: number, seed: number) {
  const rnd = dice(seed);
  const one = new THREE.CapsuleGeometry(0.24, 0.72, 1, 6).rotateZ(H).scale(size, size, size);
  const P = one.getAttribute('position');
  const N = one.getAttribute('normal');
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const q = new THREE.Quaternion();
  const spin = new THREE.Quaternion();
  const v = V(0, 0, 0);
  spots.forEach(({ p, n }, i) => {
    q.setFromUnitVectors(V(0, 0, 1), n).multiply(spin.setFromAxisAngle(V(0, 0, 1), rnd() * Math.PI));
    const c = COLORS[Math.floor(rnd() * COLORS.length)];
    const at = pos.length / 3;
    for (let k = 0; k < P.count; k++) {
      v.fromBufferAttribute(P, k).applyQuaternion(q).add(p).addScaledVector(n, size * 0.12);
      pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, k).applyQuaternion(q);
      nor.push(v.x, v.y, v.z);
      col.push(c.r, c.g, c.b);
      uv.push(0, 0);
    }
    for (const k of one.index!.array) idx.push(at + k);
    void i;
  });
  one.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** how far the icing has run down here: drops of different length around a circle */
const drops = (n: number, seed: number, long: number) => {
  const rnd = dice(seed);
  const list = Array.from({ length: n }, (_, i) => ({ a: ((i + (rnd() - 0.5) * 0.35) / n) * Math.PI * 2, w: (Math.PI / n) * (0.78 + rnd() * 0.3), l: long * (0.25 + rnd() * 0.75) }));
  return (a: number) => {
    let d = 0;
    for (const o of list) {
      const x = Math.abs(((a - o.a + Math.PI * 5) % (Math.PI * 2)) - Math.PI) / o.w;
      if (x < 1) d = Math.max(d, o.l * Math.sqrt(1 - x ** 2.6));
    }
    return d;
  };
};

/** a rosette of piped cream: a twisted star that ends in a curl; foot at the origin, one unit wide */
const rosette = () =>
  once('sbRosette', () => {
    const pts = Array.from({ length: 10 }, (_, i) => {
      const v = i / 9;
      return new THREE.Vector2(Math.max(0.001, 0.5 * (1 - v) ** 0.72 * (1 + 0.22 * Math.sin(v * Math.PI * 3.2))), v * 0.82);
    });
    const g = new THREE.LatheGeometry(pts, 28);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getX(i), p.getZ(i));
      const y = p.getY(i);
      const r = Math.hypot(p.getX(i), p.getZ(i)) * (1 + 0.17 * Math.cos(a * 7));
      const b = a + y * 2.3;
      p.setXYZ(i, Math.sin(b) * r + 0.09 * Math.max(0, y - 0.5) ** 1.5, y, Math.cos(b) * r);
    }
    g.computeVertexNormals();
    return g;
  });

/** a helix of cream from a wide foot to a tip, ridged like it comes from a piping bag */
const swirlGeo = () =>
  once('sbSwirl', () => {
    const TURNS = 3.6;
    const SEG = 120;
    const SIDES = 20;
    const at = (u: number) => {
      const a = u * TURNS * Math.PI * 2;
      const r = 0.285 * (1 - u) ** 0.85;
      return V(Math.sin(a) * r, 0.045 + 0.47 * u ** 0.86, Math.cos(a) * r);
    };
    const c = new THREE.CatmullRomCurve3(Array.from({ length: 60 }, (_, i) => at(i / 59)));
    const g = new THREE.TubeGeometry(c, SEG, 1, SIDES, false);
    const p = g.getAttribute('position');
    const m = V(0, 0, 0);
    const q = V(0, 0, 0);
    for (let i = 0; i <= SEG; i++) {
      const u = i / SEG;
      c.getPointAt(u, m);
      const R = (0.135 * (1 - u) ** 0.62 + 0.012) * Math.min(1, u * 14 + 0.25);
      for (let j = 0; j <= SIDES; j++) {
        const k = i * (SIDES + 1) + j;
        q.fromBufferAttribute(p, k).sub(m);
        q.multiplyScalar(R * (1 + 0.16 * Math.cos((j / SIDES) * Math.PI * 2 * 5 + u * 26))).add(m);
        p.setXYZ(k, q.x, q.y, q.z);
      }
    }
    g.computeVertexNormals();
    return g;
  });

function lollipop(parent: THREE.Object3D, size: number) {
  const disc = mat('sbLolly', () => new THREE.MeshPhysicalMaterial({ map: lollySwirl(), roughness: 0.1, clearcoat: 1, envMapIntensity: 1.2 }));
  const g = once('sbLollyG', () => {
    const q = new THREE.SphereGeometry(1, 36, 24).scale(1, 1, 0.26);
    const p = q.getAttribute('position');
    const u = q.getAttribute('uv');
    for (let i = 0; i < p.count; i++) u.setXY(i, 0.5 + p.getX(i) * 0.5, 0.5 + p.getY(i) * 0.5);
    return q;
  });
  mesh(g, disc, parent, [0, 0, 0], [0, 0, 0], [size, size, size]);
  mesh(once('sbLollyR', () => new THREE.TorusGeometry(1, 0.075, 10, 60)), icing(), parent, [0, 0, 0], [0, 0, 0], [size * 0.985, size * 0.985, size]);
}
/** a satin bow, one unit wide, facing +z */
function bow(parent: THREE.Object3D, p: [number, number, number], r: [number, number, number], size: number, m: THREE.Material) {
  const g = new THREE.Group();
  g.position.set(...p);
  g.rotation.set(...r);
  g.scale.setScalar(size);
  parent.add(g);
  // a plump loop: narrow at the knot, with a hollow in the middle
  const loop = once('sbLoop', () => {
    const q = new THREE.TorusGeometry(0.15, 0.088, 11, 26);
    const a = q.getAttribute('position');
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i) + 0.238;
      const k = 0.42 + 0.58 * Math.min(1, Math.max(0, x) / 0.3) ** 0.8;
      a.setXYZ(i, x * 1.04, a.getY(i) * k * 0.92, a.getZ(i) * (0.5 + 0.3 * k) + 0.05 * Math.sin(x * 6));
    }
    q.computeVertexNormals();
    return q;
  });
  const end = once('sbEnd', () =>
    slab(5, 12, (u, v, side) => {
      const w = 0.05 + 0.055 * v;
      return V(0.05 + 0.2 * v + (u - 0.5) * 2 * w, -0.04 - 0.34 * v + (Math.abs(u - 0.5) * 2 - 0.5) * -0.07 * v ** 4, 0.03 * Math.sin(v * 5) + (side ? 0.012 : 0));
    }),
  );
  for (const s of [1, -1]) {
    mesh(loop, m, g, [0, 0, 0], [0, 0, 0.18 * s], [s, 1, 1]);
    mesh(end, m, g, [0, 0, -0.01], [0, 0, 0], [s, 1, 1]);
  }
  mesh(ball(), m, g, [0, 0, 0.03], [0, 0, 0], [0.075, 0.085, 0.07]);
  pack(g);
  return g;
}

export const sundaeBest: SkinBuilder = (cat, parts) => {
  const satin = mat('sbSatin', () => new THREE.MeshPhysicalMaterial({ color: '#7fe3cf', roughness: 0.34, sheen: 1, sheenColor: new THREE.Color('#ffffff'), clearcoat: 0.4, side: THREE.DoubleSide }));

  /* ---- icing over his head ---- */
  const head = onHead(cat, parts);
  const run = drops(15, 41, 0.62);
  const edge = (y: number) => {
    const a = Math.abs(y);
    // short above the eyes, one brave drop between them, long at the back
    const base = 0.98 - 0.3 * Math.min(1, Math.max(0, a - 0.9) / 0.9);
    if (a < 0.16) return base - 0.33 * Math.sqrt(1 - (a / 0.16) ** 2.6);
    const room = a < 1.05 ? 0.16 : 0.16 + 0.84 * Math.min(1, (a - 1.05) / 0.35);
    return base - run(y) * room;
  };
  mesh(
    once('sbGlaze', () =>
      slab(150, 17, (u, v, side) => {
        const y = (u - 0.5) * Math.PI * 2;
        const lo = edge(y);
        // more rows near the edge, where the drops are round
        const w = v ** 1.5;
        const p = lo + (H - 0.001 - lo) * w;
        const thick = 0.052 * Math.sqrt(Math.min(1, w * 9)) + 0.02 * Math.exp(-((w - 0.045) ** 2) / 0.0016);
        return headYP(y, p, side ? 0.012 + thick : 0.002);
      }),
    ),
    icing(),
    head,
  );
  const rnd = dice(88);
  const spots: { p: THREE.Vector3; n: THREE.Vector3 }[] = [];
  while (spots.length < 130) {
    const y = (rnd() - 0.5) * Math.PI * 2;
    const p = 0.5 + rnd() * 0.75;
    if (p < edge(y) + 0.13) continue;
    const s = headYP(y, p, 0.064);
    spots.push({ p: s, n: aim(y, p).clone() });
  }
  mesh(once('sbSprH', () => sprinkles(spots, 0.044, 3)), sugar(), head);

  /* ---- whipped cream, a wafer, chocolate and the cherry ---- */
  const hat = new THREE.Group();
  hat.position.set(0, 0.935, 0.02);
  hat.rotation.set(-0.06, 0.4, 0);
  hat.scale.set(0.76, 0.68, 0.76);
  head.add(hat);
  mesh(swirlGeo(), cream(), hat);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    mesh(rosette(), cream(), hat, [Math.sin(a) * 0.31, -0.03, Math.cos(a) * 0.31], [Math.cos(a) * 0.5, a, -Math.sin(a) * 0.5], [0.2, 0.17, 0.2]);
  }
  // chocolate sauce over the cream
  const sauce = drops(7, 12, 0.3);
  mesh(
    once('sbSauce', () =>
      slab(84, 14, (u, v, side) => {
        const a = u * Math.PI * 2;
        const depth = (0.1 + sauce(a)) * v;
        const t = depth / 0.42;
        const r = 0.03 + 0.31 * Math.min(1, t) ** 0.85;
        const wave = 0.018 * Math.sin(depth * 34 + a);
        return V(Math.sin(a) * (r + wave), 0.56 - depth, Math.cos(a) * (r + wave)).add(V(Math.sin(a), 0.6, Math.cos(a)).multiplyScalar(side ? 0.018 * Math.sqrt(Math.max(0, 1 - v ** 5)) + 0.006 : 0));
      }),
    ),
    choco(),
    hat,
  );
  const extra: { p: THREE.Vector3; n: THREE.Vector3 }[] = [];
  for (let i = 0; i < 46; i++) {
    const a = rnd() * Math.PI * 2;
    const k = 0.25 + rnd() * 0.7;
    extra.push({ p: V(Math.sin(a) * 0.4 * k, 0.5 - 0.42 * k + 0.06, Math.cos(a) * 0.4 * k), n: V(Math.sin(a), 0.75, Math.cos(a)).normalize() });
  }
  mesh(once('sbSprC', () => sprinkles(extra, 0.04, 9)), sugar(), hat);
  mesh(ball(), cherry(), hat, [0, 0.635, 0], [0, 0, 0], [0.118, 0.11, 0.118]);
  mesh(ball(), mat('sbShine', () => new THREE.MeshBasicMaterial({ color: '#ffffff' })), hat, [-0.02, 0.69, 0.088], [0, 0, 0.5], [0.024, 0.014, 0.01]);
  mesh(once('sbStemG', () => quill([V(0, 0.72, 0), V(0.012, 0.8, 0), V(0.06, 0.9, -0.01), V(0.14, 0.95, -0.02)], 0.0125, (u) => 0.75 + 0.4 * u, 18, 7)), stem(), hat);
  // a wafer fan and a chocolate roll, stuck into the cream
  const fan = once('sbFan', () =>
    uvs(
      slab(28, 8, (u, v, side) => {
        const a = (u - 0.5) * 1.1;
        const r = 0.02 + 0.46 * v;
        return V(Math.sin(a) * r, Math.cos(a) * r, 0.012 * Math.cos(u * Math.PI * 14) * v + (side ? 0.018 : 0));
      }),
      1.6,
      1.3,
    ),
  );
  mesh(fan, wafer(), hat, [-0.13, 0.12, -0.16], [-0.32, -0.4, 0.42]);
  mesh(once('sbRoll', () => lathe([[0.001, 0], [0.036, 0], [0.036, 0.56], [0.022, 0.562], [0.02, 0.52], [0.001, 0.52]], 16)), cane(), hat, [0.12, 0.05, -0.15], [-0.35, 0, -0.5]);
  pack(hat);
  pack(head);

  /* ---- ears, dipped in chocolate ---- */
  for (const e of [cat.anchors.earL, cat.anchors.earR]) {
    const g = group(e, parts);
    const d = drops(6, e === cat.anchors.earL ? 5 : 8, 0.1);
    mesh(once('sbEar' + (e === cat.anchors.earL ? 1 : 2), () =>
      slab(40, 12, (u, v, side) => {
        const a = u * Math.PI * 2;
        const lo = 0.24 - d(a);
        const y = lo + (0.415 - lo) * v;
        const r = 0.23 * (0.4 - y) / 0.46 + (side ? 0.018 * Math.sqrt(Math.min(1, v * 8)) + 0.006 : 0);
        return V(Math.sin(a) * Math.max(0.001, r), y, Math.cos(a) * Math.max(0.001, r) * 0.52);
      })), choco(), g);
    const s = Array.from({ length: 13 }, (_, i) => {
      const a = i * 2.4;
      const y = 0.25 + (i / 13) * 0.12;
      const r = 0.23 * (0.4 - y) / 0.46 + 0.02;
      return { p: V(Math.sin(a) * r, y, Math.cos(a) * r * 0.52), n: V(Math.sin(a), 0.4, Math.cos(a) * 1.6).normalize() };
    });
    mesh(once('sbSprE', () => sprinkles(s, 0.036, 15)), sugar(), g);
  }

  /* ---- a ruff of piped cream ---- */
  const ruff = group(cat.anchors.neck, parts, [0, -0.07, 0.02], [0.16, 0, 0]);
  mesh(once('sbRuffC', () => new THREE.TorusGeometry(0.5, 0.1, 12, 60).rotateX(H)), cream(), ruff, [0, -0.02, 0]);
  const M = 15;
  for (let i = 0; i < M; i++) {
    const a = (i / M) * Math.PI * 2;
    const m = mesh(rosette(), cream(), ruff, [Math.sin(a) * 0.555, -0.02, Math.cos(a) * 0.555]);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), V(Math.sin(a), 0.55, Math.cos(a)).normalize());
    m.scale.setScalar(0.27);
    const b = a + Math.PI / M;
    // a berry between every two
    mesh(ball(), i % 2 ? cherry() : mat('sbBlue', () => new THREE.MeshPhysicalMaterial({ color: '#4a55d8', roughness: 0.3, clearcoat: 0.7 })), ruff, [Math.sin(b) * 0.645, -0.075, Math.cos(b) * 0.645], [0, 0, 0], [0.052, 0.052, 0.052]);
  }
  pack(ruff);
  bow(ruff, [0, -0.13, 0.7], [-0.22, 0, 0], 0.44, satin);

  /* ---- icing over the shoulders, waffle below ---- */
  const run2 = drops(17, 23, 0.36);
  const shellG = once('sbCoat', () =>
    slab(130, 14, (u, v, side) => {
      const a = (u - 0.5) * Math.PI * 2;
      const lo = 0.5 - run2(a);
      const y = lo + (0.95 - lo) * v ** 1.25;
      const thick = 0.045 * Math.sqrt(Math.min(1, v * 9)) + 0.018 * Math.exp(-((v - 0.07) ** 2) / 0.003);
      const r = bodyR(y) + 0.045 + (side ? thick : 0);
      return V(Math.sin(a) * r, y, Math.cos(a) * r);
    }),
  );
  const body = group(cat.anchors.body, parts);
  mesh(once('sbBody', () => uvs(lathe([[0.52, 0.0], [0.655, 0.1], [0.698, 0.3], [0.658, 0.5], [0.568, 0.72], [0.45, 0.9]], 56), 10, 2.6)), wafer(), body);
  mesh(shellG, icing(), body);
  const spots2: { p: THREE.Vector3; n: THREE.Vector3 }[] = [];
  while (spots2.length < 90) {
    const a = (rnd() - 0.5) * Math.PI * 2;
    const y = 0.42 + rnd() * 0.42;
    if (y < 0.5 - run2(a) + 0.09) continue;
    const r = bodyR(y) + 0.098;
    spots2.push({ p: V(Math.sin(a) * r, y, Math.cos(a) * r), n: V(Math.sin(a), 0.45, Math.cos(a)).normalize() });
  }
  mesh(once('sbSprB', () => sprinkles(spots2, 0.047, 27)), sugar(), body);
  pack(body);

  /* ---- the waffle skirt, open in front, its hem dipped in chocolate ---- */
  const skirt = group(cat.anchors.body, parts);
  const ARC = 5.05;
  const ruffle = (u: number, v: number) => {
    const a = Math.PI + (u - 0.5) * ARC;
    const k = v ** 1.4;
    const r = 0.71 + 0.36 * v ** 1.25 + 0.05 * k * Math.sin(u * Math.PI * 2 * 13);
    return V(Math.sin(a) * r, 0.44 - 0.4 * v + 0.022 * k * Math.cos(u * Math.PI * 2 * 13), Math.cos(a) * r);
  };
  mesh(
    once('sbSkirt', () => {
      const g = uvs(slab(117, 8, (u, v, side) => ruffle(u, v).multiplyScalar(side ? 1 : 0.98)), 13, 2.2);
      const c: number[] = [];
      for (let i = 0; i < g.getAttribute('position').count; i++) {
        const u = g.getAttribute('uv').getX(i) / 13;
        const v = g.getAttribute('uv').getY(i) / 2.2;
        const k = Math.min(1, 0.74 + 0.26 * Math.sin(u * Math.PI * 2 * 13) + 0.28 * (1 - v));
        c.push(k, k, k);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      return g;
    }),
    waferFold(),
    skirt,
  );
  const dip = drops(24, 61, 0.2);
  mesh(once('sbDip', () => slab(144, 6, (u, v, side) => {
    const from = 0.84 - dip(u * Math.PI * 2) * 0.9;
    const p = ruffle(u, from + (1.012 - from) * v);
    const out = V(p.x, 0, p.z).normalize();
    return p.addScaledVector(out, side ? 0.022 * Math.sqrt(Math.min(1, v * 7)) + 0.004 : -0.026).add(V(0, 0.006, 0));
  })), choco(), skirt);
  const hemSpots = Array.from({ length: 80 }, (_, i) => {
    const u = (i + 0.5) / 80;
    const p = ruffle(u, 0.93 + 0.05 * Math.sin(i * 7.7));
    const n = V(p.x, 0.75, p.z).normalize();
    return { p: p.add(V(p.x, 0, p.z).normalize().multiplyScalar(0.028)), n };
  });
  mesh(once('sbSprS', () => sprinkles(hemSpots, 0.043, 33)), sugar(), skirt);
  // cream along the waist
  for (let i = 0; i < 22; i++) {
    const a = ((i + 0.5) / 22) * Math.PI * 2;
    const m = mesh(rosette(), cream(), skirt, [Math.sin(a) * 0.7, 0.42, Math.cos(a) * 0.7]);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), V(Math.sin(a), 0.3, Math.cos(a)).normalize());
    m.scale.setScalar(0.17);
  }
  pack(skirt);

  /* ---- legs like candy canes, paws dipped in chocolate ---- */
  const macaron = ['#ff9cc4', '#8fe3cf'].map((c, i) => mat('sbMac' + i, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.55, sheen: 1, sheenColor: new THREE.Color('#ffffff') })));
  frontLegs(cat, parts, (g, side) => {
    mesh(once('sbSleeve', () => uvs(cuff('sbSleeve0', [[0.11, 0.03], [0.145, -0.07], [0.142, -0.3], [0.138, -0.58], [0.12, -0.6]]).clone(), 2, 1.8)), cane(), g);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const m = mesh(rosette(), cream(), g, [Math.sin(a) * 0.125, -0.585, Math.cos(a) * 0.125]);
      m.quaternion.setFromUnitVectors(V(0, 1, 0), V(Math.sin(a), 0.35, Math.cos(a)).normalize());
      m.scale.setScalar(0.12);
    }
    mesh(once('sbPaw', () => new THREE.SphereGeometry(0.139, 26, 14, 0, Math.PI * 2, 0, H * 1.02)), choco(), g, [0, -0.718, 0.05], [0.08, 0, 0], [1.02, 0.78, 1.27]);
    const s = Array.from({ length: 16 }, (_, i) => {
      const a = i * 2.4;
      const k = 0.25 + (i / 16) * 0.55;
      const n = V(Math.sin(a) * k, 1 - k * 0.5, Math.cos(a) * k).normalize();
      return { p: V(n.x * 0.143, -0.718 + n.y * 0.109, 0.05 + n.z * 0.178), n };
    });
    mesh(once('sbSprP', () => sprinkles(s, 0.034, 40)), sugar(), g);
    // a gumdrop button
    const drop = once('sbGum', () => lathe([[0.001, 0], [0.058, 0], [0.06, 0.02], [0.044, 0.055], [0.02, 0.07], [0.001, 0.072]], 18).rotateX(H));
    mesh(drop, macaron[side > 0 ? 0 : 1], g, [0, -0.17, 0.142]);
    mesh(drop, macaron[side > 0 ? 1 : 0], g, [0, -0.33, 0.14]);
  });
  hindParts(cat, parts, mint(), null);
  [cat.pawBL, cat.pawBR].forEach((p, i) => {
    const g = group(p, parts);
    g.scale.set(1 / 0.13, 1 / 0.085, 1 / 0.19);
    const dome = once('sbMacG', () => lathe([[0.155, 0.0], [0.17, 0.008], [0.168, 0.02], [0.176, 0.028], [0.17, 0.05], [0.13, 0.08], [0.06, 0.095], [0.001, 0.097]], 34));
    mesh(dome, macaron[i], g, [0, 0.024, 0.02], [0, 0, 0], [1, 1, 1.18]);
    mesh(once('sbMacC', () => new THREE.CylinderGeometry(0.156, 0.156, 0.05, 32)), cream(), g, [0, 0.005, 0.02], [0, 0, 0], [1, 1, 1.18]);
    mesh(dome, macaron[i], g, [0, -0.012, 0.02], [Math.PI, 0, 0], [1, 0.75, 1.18]);
    pack(g);
  });

  /* ---- sweets on his back ---- */
  const lol = group(cat.anchors.back, parts, [-0.34, 0.1, -0.16], [-0.16, 0.25, 0.56]);
  mesh(once('sbStick', () => new THREE.CylinderGeometry(0.026, 0.026, 1.2, 14)), cream(), lol, [0, 0.35, 0]);
  const pop = new THREE.Group();
  pop.position.set(0, 1.12, 0);
  lol.add(pop);
  lollipop(pop, 0.3);
  pack(lol);
  bow(lol, [0, 0.78, 0.05], [0, 0, 0], 0.32, satin);
  const hook = group(cat.anchors.back, parts, [0.36, 0.1, -0.2], [-0.16, -0.2, -0.52]);
  mesh(once('sbHook', () => {
    const pts = [V(0, -0.3, 0), V(0, 0.2, 0), V(0, 0.7, 0), V(0, 0.98, 0)];
    for (let i = 1; i <= 8; i++) {
      const a = (i / 8) * Math.PI * 1.02;
      pts.push(V(-0.17 + 0.17 * Math.cos(a), 0.98 + 0.19 * Math.sin(a), 0));
    }
    pts.push(V(-0.34, 0.86, 0));
    return uvs(tube(pts, 0.052, 90, 14), 13, 1);
  }), cane(), hook);
  for (const [x, y] of [[-0.34, 0.85], [0, -0.3]]) mesh(ball(), cream(), hook, [x, y, 0], [0, 0, 0], [0.052, 0.03, 0.052]);
  bow(hook, [0, 0.66, 0.06], [0, 0, 0], 0.3, mat('sbSatinP', () => new THREE.MeshPhysicalMaterial({ color: '#ffd24d', roughness: 0.34, sheen: 1, sheenColor: new THREE.Color('#ffffff'), clearcoat: 0.4, side: THREE.DoubleSide })));

  /* ---- a sweet on the tip of his tail ---- */
  const tip = group(cat.anchors.tailTip, parts);
  mesh(ball(), cherry(), tip, [0, 0.02, 0], [0, 0, 0], [0.125, 0.12, 0.125]);
  mesh(ball(), mat('sbShine', () => new THREE.MeshBasicMaterial({ color: '#ffffff' })), tip, [-0.045, 0.085, 0.085], [0, 0, 0.5], [0.024, 0.014, 0.012]);
  mesh(once('sbStemT', () => quill([V(0, 0.12, 0), V(0.012, 0.2, 0), V(0.05, 0.28, -0.01)], 0.0125, (u) => 0.75 + 0.4 * u, 14, 7)), stem(), tip);

  /* ---- a puddle of icing below him ---- */
  const pool = group(cat.root, parts);
  const spill = drops(13, 71, 0.24);
  const lip = (a: number) => 1.16 + spill(a) * 0.95;
  const poolM = mat('sbPool', () => new THREE.MeshPhysicalMaterial({ color: '#ff8fbd', roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, emissive: '#ff4f93', emissiveIntensity: 0.14, envMapIntensity: 1.2 }));
  const p1 = mesh(once('sbPoolG', () => {
    const pos: number[] = [0, 0.03, 0];
    const idx: number[] = [];
    const NU = 150;
    const rings: [number, number][] = [[0.6, 0.03], [0.92, 0.031], [0.97, 0.028], [0.995, 0.016], [1, 0.002]];
    rings.forEach(([k, y]) => {
      for (let i = 0; i < NU; i++) {
        const a = (i / NU) * Math.PI * 2;
        const r = lip(a) - (1 - k) * 0.9;
        pos.push(Math.sin(a) * r, y, Math.cos(a) * r);
      }
    });
    for (let i = 0; i < NU; i++) {
      const j = (i + 1) % NU;
      idx.push(0, 1 + i, 1 + j);
      for (let k = 0; k < rings.length - 1; k++) {
        const a = 1 + k * NU;
        const b = a + NU;
        idx.push(a + i, b + i, a + j, a + j, b + i, b + j);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }), poolM, pool);
  p1.castShadow = false;
  const floorSpots = Array.from({ length: 80 }, (_, i) => {
    const a = i * 2.39996;
    const r = 0.75 + 0.42 * ((i * 0.618) % 1);
    return { p: V(Math.sin(a) * r, 0.03, Math.cos(a) * r), n: V(0, 1, 0) };
  });
  mesh(once('sbSprF', () => sprinkles(floorSpots, 0.05, 55)), sugar(), pool).castShadow = false;

  const fall = drift(cat.root, parts, { map: sprinkleDot(), colors: ['#ff7fb2', '#ffe14d', '#6fd8ff'], n: 38, inner: 0.45, radius: 1.4, height: 2.7, size: 0.062, speed: -0.075, swirl: 0.3, sway: 0.05, spin: 2 });
  return (t) => {
    pop.rotation.z = Math.sin(t * 0.9) * 0.35;
    lol.rotation.z = 0.56 + Math.sin(t * 1.4) * 0.02;
    hook.rotation.z = -0.52 + Math.sin(t * 1.3 + 1) * 0.02;
    hat.rotation.z = Math.sin(t * 1.7) * 0.012;
    fall(t);
  };
};
