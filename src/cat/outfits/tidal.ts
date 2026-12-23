/** Tidal King: shimmering scales, fins like silk, a crown of coral and pearls, and a school of little fish. */
import * as THREE from 'three';
import { addRim } from '../../three/builder';
import { H, V, cuff, dice, drift, floorLight, frontLegs, group, hindParts, lathe, mat, uvs, type SkinBuilder } from '../dress';
import { beadGeo, bodyShell, drape, faceOut, glowSprite, gold, headYP, lit, mesh, onHead, once, pack, quill, slab, tube } from '../parts';
import { bubbleDot, causticFloor, finSkin, fishScales } from './fabrics';

const scales = (key: string, c: [string, string, string]) =>
  mat('tkScales' + key, () => {
    const m = new THREE.MeshPhysicalMaterial({ map: fishScales(key, c), roughness: 0.24, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15, iridescence: 1, iridescenceIOR: 1.7, envMapIntensity: 1.2, side: THREE.DoubleSide });
    addRim(m, 0.5, new THREE.Color('#7ffff0'));
    return m;
  });
const teal = () => scales('teal', ['#22c9bd', '#0f86a6', '#06345c']);
const violet = () => scales('violet', ['#b594ff', '#6a55c8', '#261a62']);
const fin = () => mat('tkFin', () => new THREE.MeshPhysicalMaterial({ map: finSkin(), emissiveMap: finSkin(), emissive: '#ffffff', emissiveIntensity: 0.3, roughness: 0.28, clearcoat: 1, iridescence: 0.7, iridescenceIOR: 1.5, transparent: true, opacity: 0.93, side: THREE.DoubleSide }));
const pearl = () => mat('tkPearl', () => new THREE.MeshPhysicalMaterial({ color: '#fff6f2', roughness: 0.14, iridescence: 1, iridescenceIOR: 1.6, clearcoat: 1, emissive: '#ffd9ea', emissiveIntensity: 0.12 }));
const coral = () => mat('tkCoral', () => new THREE.MeshPhysicalMaterial({ color: '#ff5d74', roughness: 0.42, clearcoat: 0.5, emissive: '#ff2f55', emissiveIntensity: 0.16 }));
const shellMat = () => mat('tkShell', () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.9, iridescence: 0.55, iridescenceIOR: 1.4, side: THREE.DoubleSide }));
const aqua = () => mat('tkAqua', () => lit('#3ff3e0', 1.25));
const ball = beadGeo;

/** a scallop: its hinge at the origin, the fan pointing up (+y), hollow side to the back */
const scallop = () =>
  once('tkScallop', () => {
    const RIBS = 9;
    const g = slab(72, 12, (u, v, side) => {
      const a = (u - 0.5) * 2.75;
      const rib = Math.cos((u * RIBS + 0.5) * Math.PI * 2);
      const edge = 1 - 0.13 * Math.abs(a / 1.4) ** 2.2 + 0.035 * rib;
      const r = 0.06 + (edge - 0.06) * v;
      const z = 0.36 * Math.sin(Math.min(1, v * 0.92 + 0.02) * Math.PI) ** 0.8 * (1 - 0.3 * (a / 1.4) ** 2) + 0.035 * rib * v;
      return V(Math.sin(a) * r, Math.cos(a) * r, side ? z : z - 0.05);
    });
    const p = g.getAttribute('position');
    const inner = new THREE.Color('#ff7fa8');
    const mid = new THREE.Color('#ffd3c4');
    const out = new THREE.Color('#fffaf0');
    const c = new THREE.Color();
    const col: number[] = [];
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i), p.getY(i));
      if (r < 0.55) c.copy(inner).lerp(mid, r / 0.55);
      else c.copy(mid).lerp(out, (r - 0.55) / 0.45);
      const ringTone = 1 - 0.14 * (Math.sin(r * 38) > 0.55 ? 1 : 0);
      col.push(c.r * ringTone, c.g * ringTone, c.b * ringTone);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  });
function shell(parent: THREE.Object3D, p: [number, number, number], r: [number, number, number], size: number, withPearl = true) {
  const g = new THREE.Group();
  g.position.set(...p);
  g.rotation.set(...r);
  g.scale.setScalar(size);
  parent.add(g);
  mesh(scallop(), shellMat(), g);
  // the hinge, with its two little ears
  mesh(once('tkHinge', () => new THREE.CapsuleGeometry(0.1, 0.34, 4, 10).rotateZ(H).scale(1, 0.8, 0.7)), shellMat2(), g, [0, 0.02, 0.05]);
  if (withPearl) mesh(ball(), pearl(), g, [0, 0.16, 0.36], [0, 0, 0], [0.17, 0.17, 0.17]);
  return g;
}
const shellMat2 = () => mat('tkShell2', () => new THREE.MeshPhysicalMaterial({ color: '#ff9bb8', roughness: 0.3, clearcoat: 0.9 }));

/** a branch of coral, growing up from the origin; about one unit high */
const coralGeo = (seed: number) =>
  once('tkCoral' + seed, () => {
    const rnd = dice(seed * 97);
    const holder = new THREE.Group();
    const m = new THREE.MeshBasicMaterial();
    const grow = (p: THREE.Vector3, a: number, len: number, r: number, depth: number) => {
      const bend = (rnd() - 0.5) * 0.5;
      const pts = [0, 0.33, 0.66, 1].map((k) => V(p.x + Math.sin(a + bend * k) * len * k, p.y + Math.cos(a + bend * k) * len * k, p.z + (rnd() - 0.5) * 0.05 * k));
      holder.add(new THREE.Mesh(quill(pts, r, (u) => 1 - 0.42 * u, 5, 6), m));
      const end = pts[3];
      if (depth === 0) {
        const tip = new THREE.Mesh(new THREE.SphereGeometry(r * 0.78, 6, 4), m);
        tip.position.copy(end);
        holder.add(tip);
        return;
      }
      const n = depth > 1 ? 3 : 2;
      for (let i = 0; i < n; i++) grow(end.clone().lerp(p, i === 1 && n === 3 ? 0 : 0.12 * i), a + (i - (n - 1) / 2) * (0.75 + rnd() * 0.25) * (n === 3 ? 0.8 : 1), len * (0.62 + rnd() * 0.22), r * 0.7, depth - 1);
    };
    grow(V(0, 0, 0), 0, 0.36, 0.062, 2);
    pack(holder);
    return (holder.children[0] as THREE.Mesh).geometry;
  });

/**
 * A fan of skin between bones: root at the origin, spreading in the x-y plane
 * from angle `from` to `to` (0 = straight up). `len` tells how long each bone is.
 */
function fan(key: string, o: { bones: number; from: number; to: number; len: (u: number) => number; root?: number; bulge?: number; notch?: number }) {
  const { bones, from, to, len, root = 0.04, bulge = 0.12, notch = 0.2 } = o;
  const at = (u: number, v: number) => {
    const a = from + (to - from) * u;
    const w = Math.abs(((u * (bones - 1)) % 1) * 2 - 1); // 1 on a bone, 0 in between
    const r = root + (len(u) * (1 - notch * (1 - w ** 1.4) * v) - root) * v;
    return V(Math.sin(a) * r, Math.cos(a) * r, bulge * Math.sin(v * Math.PI * 0.8) * len(u) + 0.035 * (w - 0.5) * v * len(u));
  };
  const skin = once('tkFan' + key, () => {
    const NU = (bones - 1) * 8;
    const NV = 12;
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let j = 0; j <= NV; j++)
      for (let i = 0; i <= NU; i++) {
        const p = at(i / NU, j / NV);
        pos.push(p.x, p.y, p.z);
        uv.push(((i / NU) * (bones - 1)) / 26, 1 - j / NV);
        if (i < NU && j < NV) {
          const k = j * (NU + 1) + i;
          idx.push(k, k + NU + 1, k + 1, k + 1, k + NU + 1, k + NU + 2);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });
  return (parent: THREE.Object3D, thick = 0.016, bone: THREE.Material = gold()) => {
    mesh(skin, fin(), parent).castShadow = true;
    for (let i = 0; i < bones; i++) {
      const u = i / (bones - 1);
      mesh(once(`tkBone${key}-${i}-${thick}`, () => quill([0, 0.2, 0.4, 0.6, 0.8, 1.05].map((v) => at(u, v)), thick, (k) => 1 - 0.75 * k, 14, 6)), bone, parent);
    }
  };
}
const crestFan = fan('crest', { bones: 13, from: -1.95, to: 1.95, len: (u) => 0.98 + 0.26 * Math.sin(Math.abs(u - 0.5) * 2 * Math.PI * 0.62) ** 2, root: 0.3, bulge: 0.1, notch: 0.17 });
const earFan = fan('ear', { bones: 6, from: -0.6, to: 0.95, len: (u) => 0.34 + 0.13 * Math.sin(u * Math.PI), notch: 0.24 });
const legFan = fan('leg', { bones: 5, from: 0.1, to: 1.7, len: (u) => 0.22 + 0.08 * Math.sin(u * Math.PI), notch: 0.26 });
const fluke = fan('fluke', { bones: 9, from: -1.25, to: 1.25, len: (u) => 0.3 + 0.24 * Math.abs(u - 0.5) * 2 ** 1.2, notch: 0.2, bulge: 0.02 });

/** a small fish that swims along +x */
function fish(parent: THREE.Object3D, body: string, stripe: string) {
  const g = new THREE.Group();
  parent.add(g);
  const m = mat('tkFish' + body, () => new THREE.MeshPhysicalMaterial({ color: body, roughness: 0.25, clearcoat: 1, emissive: body, emissiveIntensity: 0.22 }));
  const s = mat('tkFishS' + stripe, () => new THREE.MeshPhysicalMaterial({ color: stripe, roughness: 0.3, clearcoat: 1, emissive: stripe, emissiveIntensity: 0.15, side: THREE.DoubleSide }));
  mesh(ball(), m, g, [0, 0, 0], [0, 0, 0], [0.115, 0.082, 0.045]);
  for (const x of [0.035, -0.025]) mesh(once('tkFStripe' + x, () => new THREE.TorusGeometry(0.08 * Math.sqrt(1 - (x / 0.115) ** 2), 0.012, 6, 24).rotateY(H).scale(1, 1, 0.58)), s, g, [x, 0, 0]);
  const top = new THREE.Shape();
  top.moveTo(0.05, 0.06);
  top.quadraticCurveTo(0.0, 0.16, -0.075, 0.13);
  top.quadraticCurveTo(-0.04, 0.09, -0.06, 0.045);
  mesh(once('tkFTop', () => new THREE.ShapeGeometry(top, 8)), s, g);
  mesh(once('tkFTop', () => new THREE.ShapeGeometry(top, 8)), s, g, [0, 0, 0], [Math.PI, 0, 0], [0.8, 0.75, 1]);
  for (const z of [1, -1]) {
    mesh(ball(), mat('tkEyeW', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 })), g, [0.07, 0.018, 0.031 * z], [0, 0, 0], [0.02, 0.02, 0.012]);
    mesh(ball(), mat('tkEyeB', () => new THREE.MeshStandardMaterial({ color: '#0a0f1f', roughness: 0.1 })), g, [0.076, 0.018, 0.038 * z], [0, 0, 0], [0.012, 0.012, 0.009]);
  }
  pack(g);
  const t = new THREE.Group();
  t.position.x = -0.1;
  const sh = new THREE.Shape();
  sh.moveTo(0.01, 0);
  sh.quadraticCurveTo(-0.05, 0.03, -0.1, 0.09);
  sh.quadraticCurveTo(-0.07, 0, -0.1, -0.09);
  sh.quadraticCurveTo(-0.05, -0.03, 0.01, 0);
  mesh(once('tkFTail', () => new THREE.ShapeGeometry(sh, 8)), s, t);
  g.add(t);
  return { g, t };
}

export const tidalKing: SkinBuilder = (cat, parts) => {
  /* ---- crown of gold, coral and pearls ---- */
  const head = onHead(cat, parts);
  const low = (a: number) => 0.86 - 0.3 * (1 - Math.cos(a)) * 0.5;
  const band = (dp: number, off: number, r: number) => tube(Array.from({ length: 64 }, (_, i) => (i / 64) * Math.PI * 2).map((a) => headYP(a, low(a) + dp, off)), r, 100, 7, true);
  mesh(once('tkBandP', () => slab(90, 4, (u, v, side) => {
    const a = u * Math.PI * 2;
    return headYP(a, low(a) + 0.16 * v, side ? 0.042 : 0.01);
  })), gold(), head);
  mesh(once('tkBand1', () => band(0.0, 0.036, 0.022)), gold(), head);
  mesh(once('tkBand2', () => band(0.165, 0.04, 0.018)), gold(), head);
  const N = 16;
  const place = (o: THREE.Object3D, a: number, dp: number, off: number, lean: number) => {
    o.position.copy(headYP(a, low(a) + dp, off));
    o.quaternion.setFromUnitVectors(V(0, 1, 0), V(Math.sin(a) * lean, 1, Math.cos(a) * lean).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a));
  };
  const spear = once('tkSpear', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.05, 0);
    s.quadraticCurveTo(-0.02, 0.12, -0.085, 0.2);
    s.quadraticCurveTo(-0.03, 0.2, -0.022, 0.16);
    s.quadraticCurveTo(-0.02, 0.26, 0, 0.35);
    s.quadraticCurveTo(0.02, 0.26, 0.022, 0.16);
    s.quadraticCurveTo(0.03, 0.2, 0.085, 0.2);
    s.quadraticCurveTo(0.02, 0.12, 0.05, 0);
    return new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: true, bevelSize: 0.011, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -0.009);
  });
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    if (i === 0) continue;
    if (i % 2 === 0) {
      const m = mesh(spear, gold(), head);
      place(m, a, 0.14, 0.02, 0.4);
      m.scale.setScalar(0.92 + 0.22 * Math.max(0, Math.cos(a)));
      const tip = V(0, 0.385, 0).multiplyScalar(m.scale.x).applyQuaternion(m.quaternion).add(m.position);
      mesh(ball(), pearl(), head, [tip.x, tip.y, tip.z], [0, 0, 0], [0.036, 0.036, 0.036]);
    } else {
      const m = mesh(coralGeo(1 + (i % 3)), coral(), head);
      place(m, a, 0.13, 0.0, 0.55);
      m.scale.setScalar(0.36 + 0.1 * Math.max(0, Math.cos(a)));
    }
    // jewels in the band
    const j = mesh(ball(), i % 2 ? aqua() : pearl(), head);
    faceOut(j, a, low(a) + 0.08, 0.046);
    j.scale.set(0.03, 0.036, 0.018);
  }
  const front = shell(head, [0, 0, 0], [0, 0, 0], 0.34);
  faceOut(front, 0, 0.9, 0.035);
  front.rotation.x += 0.42;
  front.position.y -= 0.015;
  for (const s of [1, -1]) {
    const c = mesh(coralGeo(2), coral(), head);
    place(c, 0.33 * s, 0.1, 0.05, 0.35);
    c.rotateZ(-0.35 * s);
    c.scale.setScalar(0.4);
  }
  pack(head);
  // fins on the ears
  const ears = ([[cat.anchors.earL, 1], [cat.anchors.earR, -1]] as const).map(([e, s]) => {
    const g = group(e, parts, [0.1 * s, 0.02, -0.03]);
    g.scale.x = s;
    earFan(g, 0.013);
    pack(g);
    const t = group(e, parts);
    mesh(once('tkEarT', () => new THREE.ConeGeometry(0.125, 0.235, 22, 1).scale(1, 1, 0.55)), teal(), t, [0, 0.297, 0]);
    mesh(once('tkEarR', () => new THREE.TorusGeometry(0.124, 0.0125, 6, 26).rotateX(H).scale(1, 1, 0.56)), gold(), t, [0, 0.178, 0]);
    pack(t);
    return { g, s };
  });

  /* ---- collar of fins, spread out behind the head ---- */
  const ruff = group(cat.anchors.neck, parts, [0, 0.14, -0.3], [-0.2, 0, 0]);
  crestFan(ruff, 0.026);
  pack(ruff);

  /* ---- cloak ---- */
  const back = group(cat.anchors.neck, parts, [0, 0, -0.02]);
  const RIBS = 13;
  const d = drape({ arc: 4.0, path: [[0.38, -0.02], [0.56, -0.18], [0.76, -0.46], [0.9, -0.72], [1.1, -0.88], [1.34, -0.915]], folds: 9, amp: 0.075, dag: RIBS - 1 });
  mesh(d.geo, fin(), back);
  for (let i = 0; i < RIBS; i++) {
    const pts = d.line(i / (RIBS - 1));
    mesh(quill(pts.filter((_, k) => k % 2 === 0 || k === pts.length - 1), 0.02, (u) => 1 - 0.6 * u, 22, 6), gold(), back);
    mesh(ball(), pearl(), back, [pts[pts.length - 1].x, pts[pts.length - 1].y + 0.015, pts[pts.length - 1].z], [0, 0, 0], [0.032, 0.032, 0.032]);
  }
  mesh(tube(d.hem, 0.0095, 220, 5), aqua(), back);
  pack(back);

  /* ---- body ---- */
  const coat = once('tkCoat', () => uvs(lathe([[0.55, 0.0], [0.665, 0.1], [0.705, 0.3], [0.665, 0.5], [0.575, 0.72], [0.455, 0.9], [0.37, 0.98]], 56), 3, 1.4));
  parts.push(mesh(coat, teal(), cat.anchors.body));
  parts.push(bodyShell(cat, teal(), 0.02, 0.99));
  const body = group(cat.anchors.body, parts);
  mesh(once('tkBelt', () => lathe([[0.705, 0.31], [0.742, 0.32], [0.742, 0.4], [0.695, 0.41]], 60)), gold(), body);
  for (const y of [0.314, 0.405]) mesh(once('tkBeltE', () => new THREE.TorusGeometry(0.738, 0.0125, 6, 60).rotateX(H)), aqua(), body, [0, y, 0]);
  // a skirt of overlapping fins
  const leaf = once('tkLeaf', () => {
    const g = slab(6, 8, (u, v, side) => {
      const w = 0.125 * Math.sin(Math.min(1, 0.18 + v * 0.9) * Math.PI) ** 0.6;
      const x = (u * 2 - 1) * w;
      return V(x, -0.33 * v, 0.03 + 0.12 * v * v + 0.03 * (1 - (u * 2 - 1) ** 2) + (side ? 0.008 : 0));
    });
    return g;
  });
  for (const [n, y, r, m, k] of [[17, 0.33, 0.7, violet(), 1.02], [17, 0.35, 0.715, teal(), 0.78]] as const)
    for (let i = 0; i < n; i++) {
      const a = ((i + (k > 1 ? 0 : 0.5)) / n) * Math.PI * 2;
      if (Math.cos(a) > 0.93) continue;
      mesh(leaf, m, body, [Math.sin(a) * r, y, Math.cos(a) * r], [0, a, 0], [1, k, 1]);
    }
  pack(body);
  // the buckle: a starfish of gold
  const star = group(cat.anchors.body, parts, [0, 0.36, 0.79]);
  mesh(once('tkStar', () => {
    const s = new THREE.Shape();
    for (let i = 0; i <= 60; i++) {
      const a = (i / 60) * Math.PI * 2 + H;
      const r = 0.062 + 0.075 * Math.abs(Math.cos((a - H) * 2.5)) ** 1.7;
      if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    return new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.022, bevelSegments: 4, curveSegments: 4 });
  }), gold(), star);
  for (let i = 0; i < 5; i++) for (const r of [0.04, 0.075, 0.105]) mesh(ball(), r > 0.05 ? pearl() : aqua(), star, [Math.cos((i / 5) * Math.PI * 2 + H) * r, Math.sin((i / 5) * Math.PI * 2 + H) * r, 0.046], [0, 0, 0], [0.0105 - r * 0.03, 0.0105 - r * 0.03, 0.008]);
  mesh(ball(), aqua(), star, [0, 0, 0.044], [0, 0, 0], [0.026, 0.026, 0.02]);
  pack(star);

  /* ---- collar of pearls, with a great shell ---- */
  const neck = group(cat.anchors.neck, parts, [0, -0.04, 0.02], [0.17, 0, 0]);
  mesh(once('tkGorget', () => lathe([[0.64, -0.2], [0.645, -0.18], [0.52, -0.06], [0.4, 0.015], [0.385, 0.0]], 64)), violet(), neck);
  mesh(once('tkGorgetE', () => new THREE.TorusGeometry(0.642, 0.022, 8, 72).rotateX(H)), gold(), neck, [0, -0.19, 0]);
  mesh(once('tkGorgetI', () => new THREE.TorusGeometry(0.4, 0.026, 8, 60).rotateX(H)), gold(), neck, [0, 0.01, 0]);
  for (const [r, y, n, k] of [[0.45, -0.005, 34, 0.03], [0.55, -0.075, 34, 0.037]] as const)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      mesh(ball(), pearl(), neck, [Math.sin(a) * r, y, Math.cos(a) * r], [0, 0, 0], [k, k, k]);
    }
  // drops that hang from the rim
  for (let i = 0; i < 22; i++) {
    const a = ((i + 0.5) / 22) * Math.PI * 2;
    mesh(once('tkDrop', () => lathe([[0.001, -0.1], [0.024, -0.075], [0.02, -0.04], [0.001, 0]], 12)), i % 2 ? aqua() : pearl(), neck, [Math.sin(a) * 0.655, -0.2, Math.cos(a) * 0.655], [0, 0, 0], [1.15, 1.15, 1.15]);
  }
  pack(neck);
  const pend = shell(neck, [0, -0.32, 0.665], [-0.2, 0, 0], 0.235);
  for (const s of [1, -1]) {
    const p = group(cat.anchors.body, parts, [0.5 * s, 0.75, 0.1], [0, 0, 0]);
    p.rotation.set(0.35, H * s * 0.92, 0, 'YXZ');
    // shoulders: two shells over each other
    const a = shell(p, [0, 0.2, 0.02], [Math.PI - 0.52, 0, Math.PI], 0.3, false);
    a.rotation.set(0.55, 0, Math.PI);
    shell(p, [0, 0.13, 0.05], [0.4, 0, Math.PI], 0.23, true);
  }

  /* ---- legs ---- */
  frontLegs(cat, parts, (g) => {
    mesh(once('tkSleeve', () => uvs(cuff('tkSleeve0', [[0.11, 0.03], [0.142, -0.07], [0.138, -0.3], [0.133, -0.66], [0.11, -0.7]]).clone(), 0.75, 1.3)), teal(), g);
    for (const [y, r] of [[-0.17, 0.15], [-0.24, 0.15], [-0.6, 0.146]] as const) mesh(once('tkRing' + y, () => new THREE.TorusGeometry(r, 0.015, 7, 28).rotateX(H)), gold(), g, [0, y, 0]);
    for (let i = 0; i < 12; i++) mesh(ball(), pearl(), g, [Math.sin((i / 12) * Math.PI * 2) * 0.15, -0.205, Math.cos((i / 12) * Math.PI * 2) * 0.15], [0, 0, 0], [0.02, 0.02, 0.02]);
    mesh(cuff('tkCuff', [[0.135, -0.42], [0.165, -0.43], [0.152, -0.58], [0.13, -0.59]]), gold(), g);
    mesh(once('tkCuffG', () => new THREE.OctahedronGeometry(0.036, 1).scale(1, 1.3, 0.5)), aqua(), g, [0, -0.505, 0.165]);
    mesh(once('tkPaw', () => new THREE.SphereGeometry(0.139, 24, 12, 0, Math.PI * 2, 0, H * 0.96)), violet(), g, [0, -0.715, 0.05], [0.16, 0, 0], [1.02, 0.78, 1.27]);
    for (const x of [-0.068, 0, 0.068]) mesh(once('tkClaw', () => lathe([[0.55, 0], [1, 0.1], [0.62, 0.6], [0.001, 1]], 10)), pearl(), g, [x, -0.725, 0.168 - Math.abs(x) * 0.4], [1.75, 0, -x * 2.4], [0.026, 0.095, 0.026]);

  });
  const legFins = ([[cat.anchors.legFL, 1], [cat.anchors.legFR, -1]] as const).map(([l, s]) => {
    const g = group(l, parts, [0.12 * s, -0.5, -0.02]);
    g.scale.x = s;
    legFan(g, 0.011);
    pack(g);
    return g;
  });
  const thigh = mat('tkThigh', () => {
    const m = (teal() as THREE.MeshPhysicalMaterial).clone();
    m.map = m.map!.clone();
    m.map.repeat.set(2, 1.6);
    m.map.needsUpdate = true;
    return m;
  });
  hindParts(cat, parts, thigh, violet());
  for (const h of [cat.haunchL, cat.haunchR]) parts.push(mesh(once('tkHip', () => new THREE.TorusGeometry(1.09, 0.035, 6, 40).rotateY(H)), gold(), h, [0.1, 0.02, 0], [0, 0, 0], [1, 0.99, 0.97]));

  /* ---- a real fish tail on the tip of his tail ---- */
  const tip = group(cat.anchors.tailTip, parts);
  const tail = new THREE.Group();
  tip.add(tail);
  fluke(tail, 0.017);
  mesh(once('tkTailB', () => lathe([[0.076, -0.16], [0.094, -0.12], [0.085, 0.0], [0.045, 0.1], [0.001, 0.13]], 20)), teal(), tail);
  mesh(once('tkTailR', () => new THREE.TorusGeometry(0.088, 0.017, 7, 26).rotateX(H)), gold(), tail, [0, -0.14, 0]);
  pack(tail);

  /* ---- the trident ---- */
  const staff = group(cat.root, parts, [-1.02, 0.1, 0.42], [0, 0.35, 0.09]);
  mesh(once('tkRod', () => lathe([[0.001, 0], [0.034, 0.03], [0.024, 0.1], [0.024, 0.6], [0.038, 0.64], [0.024, 0.68], [0.024, 1.2], [0.05, 1.25], [0.03, 1.32], [0.001, 1.34]], 16)), gold(), staff);
  mesh(once('tkRodW', () => tube(Array.from({ length: 50 }, (_, i) => V(Math.cos(i * 0.55) * 0.031, 0.72 + i * 0.0092, Math.sin(i * 0.55) * 0.031)), 0.0085, 170, 5)), aqua(), staff);
  const prong = (x: number, h: number) => {
    mesh(once('tkProng' + x, () => quill(x ? [V(0, 1.27, 0), V(x * 0.7, 1.25, 0), V(x, 1.36, 0), V(x * 0.94, 1.5, 0), V(x * 0.98, 1.62, 0)] : [V(0, 1.28, 0), V(0, 1.45, 0), V(0, 1.6, 0), V(0, 1.7, 0)], 0.026, (u) => 1 - 0.4 * u, 24, 8)), gold(), staff);
    mesh(once('tkBarb', () => {
      const s = new THREE.Shape();
      s.moveTo(0, 0.16);
      s.quadraticCurveTo(0.028, 0.05, 0.062, 0);
      s.quadraticCurveTo(0.02, 0.012, 0, 0.026);
      s.quadraticCurveTo(-0.02, 0.012, -0.062, 0);
      s.quadraticCurveTo(-0.028, 0.05, 0, 0.16);
      return new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.012, bevelSegments: 2 }).translate(0, 0, -0.007);
    }), gold(), staff, [x * 0.98, h, 0]);
  };
  prong(0, 1.67);
  prong(0.17, 1.59);
  prong(-0.17, 1.59);
  mesh(once('tkOrb', () => new THREE.SphereGeometry(0.058, 20, 14)), aqua(), staff, [0, 1.3, 0.035]);
  pack(staff);
  const glow = glowSprite('#3ff3e0', 0.85, 0.5);
  glow.position.set(0, 1.32, 0.06);
  staff.add(glow);

  /* ---- the water around him ---- */
  const school = [['#ffb02e', '#ffffff'], ['#ff6f9f', '#ffe08a'], ['#5aa8ff', '#fff27a'], ['#ffb02e', '#ffffff']].map(([a, b], i) => {
    const f = fish(cat.root, a, b);
    parts.push(f.g);
    return { ...f, a: (i / 4) * Math.PI * 2 + (i % 2) * 0.5, r: 1.16 + (i % 2) * 0.2, y: [1.28, 0.62, 1.82, 0.95][i], k: [1.15, 0.95, 0.85, 0.8][i] };
  });
  const c1 = floorLight(cat, parts, causticFloor(), '#6ff0e6', 3.0);
  const c2 = floorLight(cat, parts, causticFloor(), '#3fa0ff', 2.7);
  c2.position.y = 0.017;
  for (const c of [c1, c2]) (c.material as THREE.MeshBasicMaterial).blending = THREE.AdditiveBlending;
  const rise = drift(cat.root, parts, { map: bubbleDot(), colors: ['#ffffff', '#c9fff6', '#ffd9f2'], n: 40, inner: 0.65, radius: 1.42, height: 2.6, size: 0.095, speed: 0.12, swirl: 0.25, sway: 0.09, spin: 0.2 });
  const light = aqua() as THREE.MeshStandardMaterial;
  const dir = V(0, 1, 0);
  const up = V(0, 1, 0);

  return (t) => {
    back.rotation.x = Math.sin(t * 1.1) * 0.02;
    back.rotation.z = Math.sin(t * 0.8) * 0.014;
    ruff.rotation.x = -0.2 + Math.sin(t * 1.3) * 0.035;
    ruff.scale.x = 1 + Math.sin(t * 1.3 + 0.6) * 0.018;
    for (const { g, s } of ears) g.rotation.y = (0.35 + Math.sin(t * 2.1) * 0.16) * s;
    legFins.forEach((g, i) => (g.rotation.y = (0.5 + Math.sin(t * 2.4 + i) * 0.14) * (i ? -1 : 1)));
    pend.rotation.z = Math.sin(t * 1.6) * 0.05;
    // the fin follows the direction of the tail, and waves a little
    const P = cat.tailPts;
    dir.copy(P[P.length - 1]).sub(P[P.length - 3]).normalize();
    tail.quaternion.setFromUnitVectors(up, dir);
    tail.rotateY(0.5 + Math.sin(t * 2.2) * 0.3);
    staff.position.y = 0.12 + Math.sin(t * 1.25) * 0.055;
    staff.rotation.z = 0.09 + Math.sin(t * 0.85) * 0.03;
    glow.material.opacity = 0.42 + Math.sin(t * 2.4) * 0.15;
    light.emissiveIntensity = 1.1 + Math.sin(t * 2.4) * 0.35;
    for (const f of school) {
      const a = f.a + t * 0.45;
      f.g.position.set(Math.cos(a) * f.r, f.y + Math.sin(t * 1.4 + f.a * 3) * 0.08, Math.sin(a) * f.r);
      f.g.rotation.set(0, -a - H, Math.sin(t * 1.4 + f.a * 3 + 1.2) * 0.12);
      f.g.scale.setScalar(f.k);
      f.t.rotation.y = Math.sin(t * 9 + f.a * 5) * 0.55;
    }
    c1.rotation.z = t * 0.06;
    c2.rotation.z = -t * 0.08;
    rise(t);
  };
};
