/** Sakura Shogun: lacquered armour laced with silk, two swords and falling blossom. */
import * as THREE from 'three';
import { addRim } from '../../three/builder';
import { H, V, bodyR, clasp, cuff, cutout, drift, floorLight, frontLegs, group, hindParts, lathe, mat, uvs, type SkinBuilder } from '../dress';
import { bodyShell, faceOut, gold, headYP, mesh, onHead, once, pack, quill, slab, tube } from '../parts';
import { blossomSilk, lamellar, petalDot, petalFloor } from './fabrics';

const red = () => mat('skRed', () => new THREE.MeshPhysicalMaterial({ map: lamellar('red', ['#c30c20', '#8d0616', '#3a020a'], '#f7c98a'), roughness: 0.42, metalness: 0.1, clearcoat: 0.55, clearcoatRoughness: 0.22, envMapIntensity: 0.6, side: THREE.DoubleSide }));
const black = () =>
  mat('skBlack', () => {
    const m = new THREE.MeshPhysicalMaterial({ color: '#2a1420', roughness: 0.22, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.3, side: THREE.DoubleSide });
    addRim(m, 0.6, new THREE.Color('#ff6f9f'));
    return m;
  });
const lacquer = () => mat('skLacquer', () => new THREE.MeshPhysicalMaterial({ color: '#9c0a1c', roughness: 0.28, metalness: 0.1, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 0.7, side: THREE.DoubleSide }));
const silk = () => mat('skSilk', () => new THREE.MeshPhysicalMaterial({ map: blossomSilk(), roughness: 0.5, sheen: 1, sheenColor: new THREE.Color('#ff9fd0'), sheenRoughness: 0.4, side: THREE.DoubleSide }));
/** a warmer, softer gold for the big flat pieces, so they never turn white in the light */
const moonGold = () => mat('skMoonGold', () => new THREE.MeshStandardMaterial({ color: '#e9ab38', metalness: 0.7, roughness: 0.42, emissive: '#7a4a08', emissiveIntensity: 0.35, envMapIntensity: 0.75 }));
const cord = () => mat('skCord', () => new THREE.MeshStandardMaterial({ color: '#ff5b8a', roughness: 0.62 }));
const petalMat = () => mat('skPetal', () => new THREE.MeshPhysicalMaterial({ color: '#ffb3cd', roughness: 0.35, clearcoat: 0.7, sheen: 1, sheenColor: new THREE.Color('#ffffff') }));

/** a cherry blossom of enamel and gold, facing +z, one unit wide */
export function blossom(parent: THREE.Object3D, p: [number, number, number], r: [number, number, number], size: number) {
  const g = new THREE.Group();
  g.position.set(...p);
  g.rotation.set(...r);
  g.scale.setScalar(size);
  parent.add(g);
  const geo = once('skPetalG', () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.06);
    s.bezierCurveTo(-0.24, 0.16, -0.24, 0.44, -0.075, 0.5);
    s.lineTo(0, 0.42);
    s.lineTo(0.075, 0.5);
    s.bezierCurveTo(0.24, 0.44, 0.24, 0.16, 0, 0.06);
    const e = cutout(s, 0.03, 0.03, 10);
    // the petals curl up at the edge
    const q = e.getAttribute('position');
    for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) + 0.5 * (q.getX(i) ** 2 * 2 + Math.max(0, q.getY(i) - 0.1) ** 2 * 0.6));
    e.computeVertexNormals();
    return e;
  });
  for (let i = 0; i < 5; i++) mesh(geo, petalMat(), g, [0, 0, 0], [0, 0, (i / 5) * Math.PI * 2]);
  const ball = once('skDot', () => new THREE.SphereGeometry(1, 10, 8));
  mesh(ball, gold(), g, [0, 0, 0.06], [0, 0, 0], [0.085, 0.085, 0.06]);
  for (let i = 0; i < 5; i++) {
    const a = ((i + 0.5) / 5) * Math.PI * 2 + H;
    mesh(ball, gold(), g, [Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.085], [0, 0, 0], [0.032, 0.032, 0.03]);
  }
  pack(g);
  return g;
}

/** a hanging silk tassel with a golden cap */
export function tassel(parent: THREE.Object3D, p: [number, number, number], len: number, m: THREE.Material, r: [number, number, number] = [0, 0, 0]) {
  const g = new THREE.Group();
  g.position.set(...p);
  g.rotation.set(...r);
  parent.add(g);
  mesh(once('tasselCap', () => lathe([[0.03, -0.045], [0.034, -0.02], [0.024, 0], [0.001, 0.012]], 12)), gold(), g);
  const strands = once('tasselS', () => {
    const q = lathe([[0.001, -1], [0.05, -1], [0.042, -0.5], [0.028, 0]], 20);
    const a = q.getAttribute('position');
    for (let i = 0; i < a.count; i++) {
      const w = Math.atan2(a.getX(i), a.getZ(i));
      const k = 1 + 0.22 * Math.cos(w * 10);
      a.setXYZ(i, a.getX(i) * k, a.getY(i) - 0.04 * Math.cos(w * 5) * (a.getY(i) < -0.9 ? 1 : 0), a.getZ(i) * k);
    }
    q.computeVertexNormals();
    return q;
  });
  mesh(strands, m, g, [0, -0.03, 0], [0, 0, 0], [1, len, 1]);
  pack(g);
  return g;
}

/** the bowl of the helmet: its lower edge, all around */
const bowlLow = (a: number) => 0.84 - 0.36 * (1 - Math.cos(a)) * 0.5;

function katana(parent: THREE.Object3D) {
  // along +y: the sheath below, the handle above the guard
  const curve = (y: number) => 0.05 * (y * y);
  const sheath = once('skSheath', () => {
    const pts = Array.from({ length: 14 }, (_, i) => -1.02 + (i / 13) * 1.02).map((y) => V(curve(y), y, 0));
    const g = tube(pts, 0.04, 30, 12);
    g.scale(1, 1, 0.62);
    return g;
  });
  mesh(sheath, black(), parent);
  for (const y of [-1.02, -0.62, -0.3, -0.03]) mesh(once('skBandG', () => new THREE.CylinderGeometry(0.047, 0.047, 0.05, 16).scale(1, 1, 0.68)), gold(), parent, [curve(y), y, 0]);
  mesh(once('skTsuba', () => {
    const s = new THREE.Shape();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const r = 0.105 + 0.014 * Math.abs(Math.cos(a * 2.5));
      if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else s.moveTo(r, 0);
    }
    return cutout(s, 0.014, 0.01, 4).rotateX(H);
  }), gold(), parent, [0, 0.02, 0]);
  mesh(once('skGrip', () => tube(Array.from({ length: 8 }, (_, i) => V(0.05 * (i / 18) ** 2, 0.03 + (i / 7) * 0.4, 0)), 0.034, 16, 12).scale(1, 1, 0.75)), petalMat(), parent);
  // the silk wrap: crossing bands
  for (let i = 0; i < 7; i++) for (const k of [1, -1]) mesh(once('skWrap', () => new THREE.TorusGeometry(0.037, 0.0085, 5, 18).scale(1, 0.78, 1).rotateX(H)), black(), parent, [0.002, 0.07 + i * 0.05, 0], [0, 0, 0.5 * k]);
  mesh(once('skPommel', () => new THREE.SphereGeometry(0.043, 14, 10).scale(1, 0.8, 0.8)), gold(), parent, [0.006, 0.44, 0]);
}

export const sakuraShogun: SkinBuilder = (cat, parts) => {
  /* ---- helmet ---- */
  const head = onHead(cat, parts);
  mesh(
    once('skBowl', () =>
      slab(72, 14, (u, v, side) => {
        const a = u * Math.PI * 2;
        const lo = bowlLow(a);
        return headYP(a, lo + (H - 0.002 - lo) * v, (side ? 0.055 : 0.015) + 0.035 * v);
      }),
    ),
    black(),
    head,
  );
  // golden ribs with rows of rivets
  const RIBS = 16;
  for (let i = 0; i < RIBS; i++) {
    const a = ((i + 0.5) / RIBS) * Math.PI * 2;
    const lo = bowlLow(a);
    mesh(once('skRib' + i, () => quill(Array.from({ length: 9 }, (_, k) => headYP(a, lo + (H - 0.14 - lo) * (k / 8), 0.058 + 0.0045 * k)), 0.0125, (u) => 1 - 0.55 * u, 16, 6)), gold(), head);
    for (let k = 0; k < 4; k++) {
      const m = mesh(once('skRivet', () => new THREE.SphereGeometry(0.0145, 6, 4)), gold(), head);
      faceOut(m, a + Math.PI / RIBS, bowlLow(a + Math.PI / RIBS) + 0.13 + k * 0.13, 0.06 + 0.005 * k);
    }
  }
  const top = headYP(0, H - 0.001, 0.09);
  mesh(once('skTop', () => lathe([[0.13, 0], [0.125, 0.018], [0.085, 0.02], [0.08, 0.04], [0.045, 0.045], [0.04, 0.075], [0.001, 0.08]], 24)), gold(), head, [0, top.y - 0.012, 0.06]);
  // golden band, and the peak over the eyes
  mesh(once('skBand', () => tube(Array.from({ length: 64 }, (_, i) => (i / 64) * Math.PI * 2).map((a) => headYP(a, bowlLow(a) + 0.02, 0.055)), 0.026, 140, 8, true)), gold(), head);
  const peak = (u: number, v: number, off: number) => {
    const y = (u * 2 - 1) * 1.02;
    const p = headYP(y, bowlLow(y) + 0.02, 0.05);
    const out = 0.2 * v * (1 - 0.35 * (y / 1.02) ** 2);
    return V(p.x + Math.sin(y) * out, p.y - 0.05 * v - 0.12 * v * v * (0.4 + (y / 1.02) ** 2) + off, p.z + Math.cos(y) * out);
  };
  mesh(once('skPeak', () => slab(40, 6, (u, v, side) => peak(u, v, side ? 0.012 : -0.012))), lacquer(), head);
  mesh(once('skPeakE', () => tube(Array.from({ length: 33 }, (_, i) => peak(i / 32, 1, 0)), 0.0185, 80, 8)), gold(), head);
  // the neck guard: five laced rows that spread out
  const rows = 5;
  for (let k = 0; k < rows; k++) {
    const y1 = 0.72 - k * 0.12;
    const y0 = y1 - 0.16;
    const r1 = 0.67 + k * 0.045;
    const r0 = r1 + 0.085;
    const from = 1.16 + k * 0.05;
    const g = once('skGuard' + k, () => uvs(lathe([[r0 - 0.012, y0], [r0 + 0.008, y0 + 0.006], [(r0 + r1) / 2 + 0.012, (y0 + y1) / 2], [r1, y1]], 54, from, Math.PI * 2 - from * 2), 4, 1));
    mesh(g, red(), head, [0, 0, 0.0], [0, 0, 0], [1, 1, 0.94]);
    mesh(once('skGuardE' + k, () => tube(Array.from({ length: 40 }, (_, i) => from + ((Math.PI * 2 - from * 2) * i) / 39).map((a) => V(Math.sin(a) * r0, y0, Math.cos(a) * r0 * 0.94)), 0.0135, 90, 6)), gold(), head);
  }
  // the turned-back wings beside the face, with a blossom on each
  for (const s of [1, -1] as const) {
    const w = new THREE.Group();
    w.position.set(0.73 * s, 0.56, 0.3);
    w.rotation.set(0.05, 0.5 * s, -0.12 * s);
    head.add(w);
    const sh = once('skWing' + s, () => {
      const q = new THREE.Shape();
      q.moveTo(-0.1 * s, -0.16);
      q.quadraticCurveTo(0.12 * s, -0.17, 0.15 * s, -0.1);
      q.quadraticCurveTo(0.2 * s, 0.06, 0.14 * s, 0.16);
      q.quadraticCurveTo(0.02 * s, 0.2, -0.1 * s, 0.13);
      q.lineTo(-0.1 * s, -0.16);
      return cutout(q, 0.016, 0.012, 10);
    });
    mesh(sh, gold(), w, [0, 0, -0.012], [0, 0, 0], [1.1, 1.1, 1]);
    mesh(sh, black(), w, [0, 0, 0.006], [0, 0, 0], [0.96, 0.96, 1]);
    pack(w);
    blossom(w, [0.035 * s, 0.005, 0.045], [0, 0, 0.2 * s], 0.2);
  }
  // the crescent moon over the brow, a blossom in its middle
  const crest = new THREE.Group();
  crest.position.set(0, 0, 0.6);
  crest.rotation.x = -0.16;
  head.add(crest);
  mesh(
    once('skMoon', () => {
      const s = new THREE.Shape();
      const a0 = Math.asin((1.52 - 1.36) / 0.56);
      const b0 = Math.atan2(1.52 - 1.46, 0.537);
      s.absarc(0, 1.36, 0.56, Math.PI - a0, Math.PI * 2 + a0, false);
      s.absarc(0, 1.46, 0.54, b0, -Math.PI - b0, true);
      // a ridge along the middle, so it catches the light like a blade
      const e = cutout(s, 0.022, 0.014, 40);
      return e.translate(0, -0.8, 0).scale(0.93, 0.92, 1).translate(0, 0.8, 0);
    }),
    moonGold(),
    crest,
  );
  // a fine line engraved along the inner edge
  mesh(once('skMoonL', () => quill(Array.from({ length: 25 }, (_, i) => Math.PI * (1.08 + (0.84 * i) / 24)).map((a) => V(Math.cos(a) * 0.507, 0.8 + (1.408 + Math.sin(a) * 0.548 - 0.8) * 0.92, 0.042)), 0.0085, (u) => Math.sin(Math.PI * u) ** 0.5, 60, 6)), lacquer(), crest);
  pack(crest);
  blossom(crest, [0, 0.89, 0.05], [0, 0, 0], 0.27);
  // chin cords with a bow and two tassels
  for (const s of [1, -1]) mesh(once('skChin' + s, () => tube([headYP(1.32 * s, 0.1, 0.03), headYP(1.16 * s, -0.28, 0.03), headYP(0.88 * s, -0.62, 0.03), headYP(0.5 * s, -0.93, 0.03), headYP(0.12 * s, -1.12, 0.045)], 0.022, 30, 8)), cord(), head);
  pack(head);
  const bow = group(cat.anchors.neck, parts, [0, -0.02, 0.5], [-0.12, 0, 0]);
  for (const s of [1, -1]) mesh(once('skBow', () => new THREE.TorusGeometry(0.075, 0.021, 8, 24)), cord(), bow, [0.085 * s, 0, 0], [0, 0.25 * s, 0.35 * s], [1.15, 0.62, 1]);
  mesh(once('skKnot', () => new THREE.SphereGeometry(0.038, 14, 10)), cord(), bow, [0, 0, 0.012]);
  pack(bow);
  const tassels = [1, -1].map((s) => tassel(bow, [0.045 * s, -0.045, 0.02], 0.2, cord(), [0, 0, 0.16 * s]));

  /* ---- body ---- */
  parts.push(bodyShell(cat, silk(), 0.03, 0.99));
  const body = group(cat.anchors.body, parts);
  for (let k = 0; k < 4; k++) {
    const y1 = 0.92 - k * 0.135;
    const y0 = y1 - 0.17;
    const r1 = bodyR(y1) + 0.05;
    const r0 = bodyR(y0) + 0.082;
    mesh(once('skDo' + k, () => uvs(lathe([[r0 - 0.015, y0], [r0, y0 + 0.004], [(r0 + r1) / 2 + 0.014, (y0 + y1) / 2], [r1, y1]], 60), 6, 1)), red(), body);
    mesh(once('skDoE' + k, () => new THREE.TorusGeometry(r0, 0.0125, 6, 64).rotateX(H)), gold(), body, [0, y0, 0]);
  }
  mesh(once('skCollar', () => lathe([[0.45, 0.885], [0.485, 0.9], [0.46, 0.97], [0.4, 1.0], [0.385, 0.985]], 48)), black(), body);
  mesh(once('skCollarE', () => new THREE.TorusGeometry(0.478, 0.016, 7, 60).rotateX(H)), gold(), body, [0, 0.9, 0]);
  // sash with a golden clasp
  mesh(once('skSash', () => lathe([[0.72, 0.29], [0.765, 0.3], [0.775, 0.35], [0.76, 0.405], [0.71, 0.415]], 60)), cord(), body);
  // the skirt: eight laced panels with a gap in between
  const P = 9;
  for (let i = 0; i < P; i++) {
    const a = ((i + 0.5) / P) * Math.PI * 2;
    if (Math.cos(a) > 0.9) continue;
    for (let k = 0; k < 3; k++) {
      const y1 = 0.35 - k * 0.095;
      const y0 = y1 - 0.125;
      const r1 = 0.755 + k * 0.022;
      const r0 = r1 + 0.04;
      const arc = 0.6 - 0.02 * (2 - k);
      const m = mesh(once('skTa' + k, () => uvs(lathe([[r0 - 0.012, y0], [r0, y0 + 0.004], [(r0 + r1) / 2 + 0.008, (y0 + y1) / 2], [r1, y1]], 10, -arc / 2, arc), 0.75, 1)), red(), body);
      m.rotation.y = a;
      const e = mesh(once('skTaE' + k, () => tube(Array.from({ length: 9 }, (_, j) => -arc / 2 + (arc * j) / 8).map((w) => V(Math.sin(w) * r0, y0, Math.cos(w) * r0)), 0.0125, 14, 6)), gold(), body);
      e.rotation.y = a;
    }
  }
  pack(body);
  clasp(body, [0, 0.355, 0.79], [0, 0, 0], 0.1);

  // the big square shoulder plates
  const plates = ([1, -1] as const).map((s) => {
    const g = group(cat.anchors.body, parts, [0.44 * s, 0.93, 0.06]);
    g.rotation.set(-0.62, H * s, 0, 'YXZ');
    const W = 0.25;
    const curve = (x: number) => 0.075 * (1 - (x / W) ** 2);
    for (let k = 0; k < 5; k++) {
      const y1 = -0.03 - k * 0.092;
      const y0 = y1 - 0.118;
      const row = once('skSode' + k, () =>
        uvs(slab(14, 3, (u, v, side) => {
          const x = (u * 2 - 1) * W;
          return V(x, y0 + (y1 - y0) * v, curve(x) + 0.03 * (1 - v) + (side ? 0.012 : -0.004));
        }), 1, 1),
      );
      mesh(row, red(), g);
      mesh(once('skSodeE' + k, () => tube(Array.from({ length: 11 }, (_, i) => (i / 5 - 1) * W).map((x) => V(x, y0, curve(x) + 0.036)), 0.0115, 18, 6)), gold(), g);
    }
    // the crown plate with gold all around
    mesh(once('skSodeT', () => slab(16, 4, (u, v, side) => {
      const x = (u * 2 - 1) * (W + 0.02);
      return V(x, -0.05 + 0.13 * v, curve(x) * 1.05 + 0.03 - 0.03 * v + (side ? 0.016 : -0.006));
    })), black(), g);
    for (const y of [-0.05, 0.08]) mesh(once('skSodeTE' + y, () => tube(Array.from({ length: 11 }, (_, i) => (i / 5 - 1) * (W + 0.02)).map((x) => V(x, y, curve(x) * 1.05 + (y < 0 ? 0.04 : 0.01))), 0.015, 18, 7)), gold(), g);
    pack(g);
    blossom(g, [0, 0.017, 0.125], [-0.2, 0, 0], 0.155);
    tassel(g, [0.13, -0.05, 0.1], 0.17, cord());
    tassel(g, [-0.13, -0.05, 0.1], 0.17, cord());
    return { g, s };
  });

  /* ---- legs ---- */
  frontLegs(cat, parts, (g) => {
    mesh(once('skSleeve', () => uvs(cuff('skSleeve0', [[0.11, 0.03], [0.165, -0.07], [0.17, -0.24], [0.13, -0.32], [0.128, -0.5]]).clone(), 1.4, 1)), silk(), g);
    // splints of lacquer over the lower leg, tied with silk
    const splint = once('skSplint', () => slab(5, 8, (u, v, sd) => {
      const a = (u - 0.5) * 0.62;
      const r = 0.142 + (sd ? 0.018 : 0) + 0.012 * Math.sin(v * Math.PI);
      return V(Math.sin(a) * r, -0.62 + 0.32 * v, Math.cos(a) * r);
    }));
    for (const a of [-1.5, -0.75, 0, 0.75, 1.5]) mesh(splint, a === 0 ? black() : lacquer(), g, [0, 0, 0], [0, a, 0]);
    for (const y of [-0.35, -0.56]) mesh(once('skTie', () => new THREE.TorusGeometry(0.163, 0.014, 6, 28).rotateX(H)), cord(), g, [0, y, 0]);
    for (const y of [-0.29, -0.635]) mesh(once('skCuffE', () => new THREE.TorusGeometry(0.153, 0.0145, 6, 28).rotateX(H)), gold(), g, [0, y, 0]);
    // plated paw
    for (let i = 0; i < 3; i++) mesh(once('skPaw' + i, () => new THREE.SphereGeometry(0.138 - i * 0.003, 20, 10, 0, Math.PI * 2, 0, H * 0.86)), i % 2 ? lacquer() : black(), g, [0, -0.715 - i * 0.004, 0.03 + i * 0.034], [0.32 + i * 0.12, 0, 0], [1.02, 0.78, 1.12 + i * 0.05]);
    mesh(once('skPawE', () => new THREE.TorusGeometry(0.139, 0.0105, 6, 30).rotateX(H)), gold(), g, [0, -0.708, 0.052], [0.1, 0, 0], [1.02, 1, 1.25]);

  });
  hindParts(cat, parts, silk(), lacquer());
  for (const p of [cat.pawBL, cat.pawBR]) parts.push(mesh(once('skHindE', () => new THREE.TorusGeometry(1.12, 0.09, 6, 30).rotateX(H)), gold(), p, [0, 0.16, 0]));

  /* ---- two swords, crossed on the back ---- */
  for (const s of [1, -1]) {
    const g = group(cat.anchors.back, parts, [0.5 * s, 0.34, -0.26 - (s > 0 ? 0.1 : 0)], [-0.1, s > 0 ? 0 : Math.PI, -0.72 * (s > 0 ? 1 : 1)]);
    katana(g);
    pack(g);
    tassel(g, [0.0, 0.0, 0.05], 0.2, cord(), [0, 0, 0.72]);
  }

  /* ---- blossom in the wind ---- */
  const ground = floorLight(cat, parts, petalFloor(), '#ffffff', 2.9);
  const fall = drift(cat.root, parts, { map: petalDot(), colors: ['#ffffff', '#ffd0e0', '#ff9fc2'], n: 46, inner: 0.35, radius: 1.35, height: 2.75, size: 0.085, speed: -0.11, swirl: 0.35, sway: 0.16, spin: 2.4, flip: true });

  return (t) => {
    ground.rotation.z = t * 0.03;
    tassels.forEach((q, i) => (q.rotation.z = (i ? -0.16 : 0.16) + Math.sin(t * 1.9 + i) * 0.09));
    for (const { g, s } of plates) g.rotation.x = -0.62 + Math.sin(t * 1.4 + s) * 0.018;
    fall(t);
  };
};
