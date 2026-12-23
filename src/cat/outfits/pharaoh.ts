/** Sun Pharaoh: gold and lapis, a collar of a hundred beads, the wings of Isis and the sun behind his head. */
import * as THREE from 'three';
import { addRim } from '../../three/builder';
import { H, V, clawGeo, cuff, cutout, drift, floorLight, frontLegs, group, hindParts, lathe, mat, uvs, type SkinBuilder } from '../dress';
import { beadGeo, bodyShell, embers, eyeSpace, faceOut, glowSprite, headYP, lit, mesh, onHead, once, pack, quill, slab, tube } from '../parts';
import { cartouche, linen, nemes, sparkDot, sunFloor } from './fabrics';

const gold = () => mat('phGold', () => new THREE.MeshStandardMaterial({ color: '#ffbf3f', metalness: 0.92, roughness: 0.27, emissive: '#8a5206', emissiveIntensity: 0.28, envMapIntensity: 1.25, side: THREE.DoubleSide }));
const stripes = () => mat('phNemes', () => new THREE.MeshPhysicalMaterial({ map: nemes(), roughness: 0.34, metalness: 0.35, clearcoat: 0.6, side: THREE.DoubleSide }));
const enamel = (key: string, c: string) =>
  mat('phEn' + key, () => {
    const m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06, emissive: c, emissiveIntensity: 0.14, side: THREE.DoubleSide });
    addRim(m, 0.25, new THREE.Color('#fff0c0'));
    return m;
  });
const lapis = () => enamel('lapis', '#1b46c4');
const turquoise = () => enamel('turq', '#12b3a6');
const carnelian = () => enamel('carn', '#e0431f');
const white = () => mat('phLinen', () => new THREE.MeshPhysicalMaterial({ map: linen(), roughness: 0.8, sheen: 0.6, sheenColor: new THREE.Color('#ffffff'), side: THREE.DoubleSide }));
const sunGlow = () => mat('phSun', () => lit('#ffcf4a', 1.2));
const ball = beadGeo;

/** a long feather, foot at the origin, pointing up, one unit long */
const feather = () =>
  once('phFeather', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.035, 0);
    s.bezierCurveTo(-0.13, 0.25, -0.13, 0.82, -0.05, 0.96);
    s.quadraticCurveTo(0, 1.02, 0.05, 0.96);
    s.bezierCurveTo(0.13, 0.82, 0.13, 0.25, 0.035, 0);
    const g = cutout(s, 0.012, 0.01, 10, 1);
    const p = g.getAttribute('position');
    // a ridge along the shaft, and a gentle bend
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.05 * (1 - Math.min(1, Math.abs(p.getX(i)) / 0.12)) - 0.07 * p.getY(i) ** 2);
    g.computeVertexNormals();
    return g;
  });
const shaft = () => once('phShaft', () => quill([V(0, 0, 0.055), V(0, 0.3, 0.062), V(0, 0.65, 0.042), V(0, 0.95, 0.005)], 0.014, (u) => 1 - 0.6 * u, 8, 5));
/** the coloured tip of a feather lies over the gold */
const tipGeo = () =>
  once('phTip', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.088, 0.52);
    s.quadraticCurveTo(0, 0.6, 0.088, 0.52);
    s.bezierCurveTo(0.1, 0.75, 0.085, 0.88, 0.036, 0.93);
    s.quadraticCurveTo(0, 0.965, -0.036, 0.93);
    s.bezierCurveTo(-0.085, 0.88, -0.1, 0.75, -0.088, 0.52);
    // it shows on both sides of the feather
    const g = cutout(s, 0.036, 0.008, 10, 1);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.05 * (1 - Math.min(1, Math.abs(p.getX(i)) / 0.12)) - 0.07 * p.getY(i) ** 2 - 0.014);
    g.computeVertexNormals();
    return g;
  });

/** the holy beetle, wings spread, facing +z; about one unit wide */
function scarab(parent: THREE.Object3D, p: [number, number, number], r: [number, number, number], size: number) {
  const g = new THREE.Group();
  g.position.set(...p);
  g.rotation.set(...r);
  g.scale.setScalar(size);
  parent.add(g);
  for (const s of [1, -1])
    for (const [n, len, m, y, z] of [[7, 0.62, lapis(), 0.0, 0], [6, 0.47, turquoise(), 0.015, 0.018], [5, 0.33, carnelian(), 0.03, 0.036]] as const)
      for (let i = 0; i < n; i++) {
        const a = -(1.95 - (i / (n - 1)) * 0.98) * s;
        mesh(feather(), i % 2 ? gold() : m, g, [0.06 * s, y - 0.02, z + 0.004 * i], [0, 0, a], [0.62, len * (1 - 0.05 * i), 0.6]);
      }
  mesh(ball(), lapis(), g, [0, -0.03, 0.09], [0, 0, 0], [0.13, 0.17, 0.09]);
  mesh(ball(), lapis(), g, [0, 0.13, 0.085], [0, 0, 0], [0.1, 0.07, 0.07]);
  mesh(once('phScLine', () => new THREE.CapsuleGeometry(0.008, 0.24, 3, 6)), gold(), g, [0, -0.05, 0.182]);
  mesh(once('phScRing', () => new THREE.TorusGeometry(0.115, 0.013, 6, 26).scale(1, 0.62, 1)), gold(), g, [0, 0.09, 0.12]);
  for (const s of [1, -1]) mesh(once('phScLeg' + s, () => quill([V(0.06 * s, 0.17, 0.08), V(0.12 * s, 0.23, 0.08), V(0.1 * s, 0.31, 0.08)], 0.016, (u) => 1 - 0.4 * u, 12, 6)), gold(), g);
  // the sun it carries
  mesh(ball(), sunGlow(), g, [0, 0.35, 0.08], [0, 0, 0], [0.1, 0.1, 0.055]);
  mesh(once('phScSun', () => new THREE.TorusGeometry(0.104, 0.016, 7, 28)), gold(), g, [0, 0.35, 0.08]);
  pack(g);
  return g;
}

export const sunPharaoh: SkinBuilder = (cat, parts) => {
  /* ---- the striped headdress ---- */
  const head = onHead(cat, parts);
  const low = (y: number) => {
    const a = Math.abs(y);
    const k = Math.min(1, Math.max(0, (a - 1.12) / 0.3));
    return 0.83 - 0.1 * Math.min(1, a / 1.1) ** 2 - 1.42 * k * k * (3 - 2 * k);
  };
  const byHeight = (g: THREE.BufferGeometry, k: number, d = 0) => {
    const p = g.getAttribute('position');
    const u = g.getAttribute('uv');
    // the bands run level around the sides and sweep back over the crown
    for (let i = 0; i < p.count; i++) u.setXY(i, u.getX(i) * 6, (p.getY(i) * 0.86 - p.getZ(i) * 0.42 + d) * k);
    return g;
  };
  mesh(once('phCap', () => byHeight(slab(120, 17, (u, v, side) => {
    const y = (u - 0.5) * Math.PI * 2;
    const lo = low(y);
    const p = lo + (H - 0.001 - lo) * v;
    const a = Math.abs(y);
    const loose = 0.1 * Math.max(0, 1 - Math.abs(a - 1.6) / 0.6) * Math.max(0, 1 - Math.abs(p - 0.25) / 0.9);
    return headYP(y, p, (side ? 0.05 : 0.014) + loose + 0.02 * Math.sin(v * Math.PI));
  }), 5.2)), stripes(), head);
  // the wide wings beside the face
  for (const s of [1, -1]) {
    const edge = (v: number) => {
      // from beside the ear down to the shoulder: outer edge and inner edge
      const out = V((0.56 + 0.5 * Math.sin(Math.min(1, v * 1.08) * H) ** 1.1 - 0.16 * Math.max(0, v - 0.8) * 4.2) * s, 0.96 - 1.16 * v, -0.06 + 0.12 * v);
      const inn = V((0.52 + 0.1 * v) * s, 0.9 - 1.05 * v, 0.03 + 0.12 * v);
      return [inn, out] as const;
    };
    mesh(once('phWing' + s, () => byHeight(slab(12, 34, (u, v, side) => {
      const [a, b] = edge(v);
      const p = a.clone().lerp(b, u);
      p.z += 0.075 * Math.sin(u * Math.PI) * (0.4 + v) + (side ? 0.022 : -0.022) * Math.sqrt(1 - u ** 4 * 0.8);
      return p;
    }), 5.2)), stripes(), head);
    const rim = Array.from({ length: 25 }, (_, i) => edge(i / 24)[1]);
    mesh(once('phWingE' + s, () => tube([...rim, edge(1)[0]], 0.021, 80, 8)), gold(), head);
  }
  // the brow band
  const front = Array.from({ length: 41 }, (_, i) => (i / 40 - 0.5) * 2 * 1.2);
  mesh(once('phBrow', () => slab(60, 5, (u, v, side) => {
    const y = (u - 0.5) * 2 * 1.2;
    return headYP(y, low(y) + 0.02 + 0.15 * v, side ? 0.078 : 0.03);
  })), gold(), head);
  for (const d of [0.02, 0.17]) mesh(once('phBrowE' + d, () => tube(front.map((y) => headYP(y, low(y) + d, 0.074)), 0.0165, 80, 8)), gold(), head);
  front.forEach((y, i) => {
    if (i % 2 || Math.abs(y) < 0.13) return;
    const m = mesh(once('phInlay', () => new THREE.BoxGeometry(0.052, 0.062, 0.016)), (i / 2) % 3 === 0 ? carnelian() : (i / 2) % 3 === 1 ? turquoise() : lapis(), head);
    faceOut(m, y, low(y) + 0.095, 0.078);
  });
  // the rearing cobra
  const cobra = new THREE.Group();
  head.add(cobra);
  cobra.position.copy(headYP(0, 0.92, 0.075));
  cobra.rotation.x = -0.1;
  cobra.scale.setScalar(0.8);
  mesh(once('phCobra', () => quill([V(0, -0.02, 0.0), V(0, 0.05, 0.07), V(0, 0.13, 0.075), V(0, 0.2, 0.04), V(0, 0.27, 0.05), V(0, 0.32, 0.1)], 0.036, (u) => 1.05 - 0.25 * u, 34, 12)), gold(), cobra);
  mesh(once('phHood', () => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.15);
    s.bezierCurveTo(0.1, -0.1, 0.115, 0.05, 0.04, 0.12);
    s.quadraticCurveTo(0, 0.14, -0.04, 0.12);
    s.bezierCurveTo(-0.115, 0.05, -0.1, -0.1, 0, -0.15);
    return cutout(s, 0.02, 0.014, 14);
  }), gold(), cobra, [0, 0.18, 0.045], [0.1, 0, 0]);
  for (let i = 0; i < 4; i++) mesh(once('phHoodL' + i, () => new THREE.CapsuleGeometry(0.0105, 0.095 - Math.abs(i - 1.4) * 0.028, 3, 8).rotateZ(H)), i % 2 ? carnelian() : lapis(), cobra, [0, 0.115 + i * 0.038, 0.092 - i * 0.002]);
  mesh(ball(), gold(), cobra, [0, 0.33, 0.11], [0.2, 0, 0], [0.044, 0.036, 0.062]);
  for (const s of [1, -1]) mesh(ball(), carnelian(), cobra, [0.03 * s, 0.342, 0.135], [0, 0, 0], [0.0115, 0.0115, 0.0115]);
  mesh(ball(), sunGlow(), cobra, [0, 0.425, 0.075], [0, 0, 0], [0.062, 0.062, 0.03]);
  mesh(once('phCobraS', () => new THREE.TorusGeometry(0.064, 0.012, 7, 26)), gold(), cobra, [0, 0.425, 0.075]);
  pack(cobra);
  // the tail of the headdress, wound with gold
  mesh(once('phBraid', () => {
    const g = lathe([[0.001, -0.62], [0.055, -0.6], [0.07, -0.45], [0.095, -0.2], [0.13, 0.02], [0.1, 0.12]], 20);
    return byHeight(g, 7);
  }), stripes(), head, [0, 0.0, -0.66], [-0.12, 0, 0]);
  for (const [y, r] of [[-0.02, 0.135], [-0.24, 0.1], [-0.46, 0.078]]) mesh(once('phBraidR' + y, () => new THREE.TorusGeometry(r, 0.016, 7, 26).rotateX(H)), gold(), head, [0, y, -0.66 - y * -0.12]);
  // lines of kohl and gold around the eyes, like the eye of Horus
  for (const s of [1, -1] as const) {
    const e = eyeSpace(head, s);
    const arc = (from: number, to: number, r: number) => Array.from({ length: 13 }, (_, i) => ((from + ((to - from) * i) / 12) * Math.PI) / 180).map((a) => V(Math.cos(a) * r * s, Math.sin(a) * r, 0.13));
    mesh(once('phLinT' + s, () => quill([...arc(196, 18, 0.207), V(0.25 * s, 0.075, 0.1), V(0.3 * s, 0.085, 0.045)], 0.0185, (u) => Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.04)) ** 0.5, 58, 9)), lapis(), e);
    mesh(once('phLinG' + s, () => quill([...arc(190, 30, 0.232), V(0.262 * s, 0.13, 0.08), V(0.312 * s, 0.135, 0.02)], 0.0125, (u) => Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.04)) ** 0.5, 58, 8)), gold(), e);
    mesh(once('phLinB' + s, () => quill([...arc(205, 345, 0.207), V(0.25 * s, -0.045, 0.1), V(0.3 * s, -0.035, 0.05)], 0.0125, (u) => Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.04)) ** 0.5, 58, 8)), gold(), e);
    pack(e);
    // the tear and the curl
    mesh(once('phTear' + s, () => quill([headYP(0.44 * s, -0.22, 0.02), headYP(0.45 * s, -0.36, 0.024), headYP(0.42 * s, -0.5, 0.024)], 0.017, (u) => 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)), 16, 7)), gold(), head);
    const curl = Array.from({ length: 22 }, (_, i) => {
      const u = i / 21;
      const a = -0.9 + u * 5.6;
      const r = 0.15 * (1 - u) ** 1.1 + 0.022;
      return u < 0.001 ? headYP(0.62 * s, -0.25, 0.02) : headYP((0.9 + Math.sin(a) * r * 1.1) * s, -0.42 + Math.cos(a) * r * -1, 0.024);
    });
    mesh(once('phCurl' + s, () => quill([headYP(0.6 * s, -0.24, 0.02), ...curl.slice(3)], 0.0145, (u) => 0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.08)), 70, 7)), gold(), head);
  }
  pack(head);
  // golden ears with great hoops
  const hoops = ([[cat.anchors.earL, 1], [cat.anchors.earR, -1]] as const).map(([e, s]) => {
    const g = group(e, parts);
    mesh(once('phEar', () => new THREE.ConeGeometry(0.132, 0.25, 26, 1).scale(1, 1, 0.56)), gold(), g, [0, 0.297, 0]);
    mesh(once('phEarR', () => new THREE.TorusGeometry(0.131, 0.0135, 6, 28).rotateX(H).scale(1, 1, 0.56)), turquoise(), g, [0, 0.172, 0]);
    mesh(once('phEarR2', () => new THREE.TorusGeometry(0.15, 0.0115, 6, 28).rotateX(H).scale(1, 1, 0.56)), gold(), g, [0, 0.135, 0]);
    pack(g);
    const h = group(e, parts, [0.165 * s, 0.05, 0.04]);
    mesh(once('phHoop', () => new THREE.TorusGeometry(0.066, 0.0125, 8, 32)), gold(), h, [0, -0.062, 0]);
    mesh(once('phAnkh', () => {
      const q = new THREE.Shape();
      q.absellipse(0, 0.034, 0.017, 0.025, 0, Math.PI * 2);
      return cutout(q, 0.004, 0.004, 8);
    }), turquoise(), h, [0, -0.085, 0]);
    pack(h);
    return h;
  });

  /* ---- the sun behind his head ---- */
  const sun = group(cat.anchors.neck, parts, [0, 0.62, -0.62]);
  const disc = new THREE.Group();
  disc.scale.setScalar(0.87);
  sun.add(disc);
  mesh(once('phHalo', () => new THREE.TorusGeometry(0.86, 0.026, 10, 90)), gold(), disc);
  mesh(once('phHalo2', () => new THREE.TorusGeometry(0.76, 0.0125, 8, 90)), sunGlow(), disc);
  const ray = once('phRay', () => {
    const g = new THREE.ConeGeometry(0.062, 0.3, 4, 1).scale(1, 1, 0.35);
    return g.translate(0, 0.15, 0);
  });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const k = i % 2 ? 0.6 : 1;
    mesh(ray, i % 2 ? sunGlow() : gold(), disc, [Math.sin(a) * 0.875, Math.cos(a) * 0.875, 0], [0, 0, -a], [k * 0.4 + 0.6, k, 1]);
    mesh(ball(), i % 2 ? carnelian() : turquoise(), disc, [Math.sin(a) * 0.811, Math.cos(a) * 0.811, 0.006], [0, 0, 0], [0.023, 0.023, 0.016]);
  }
  pack(disc);
  const shine = glowSprite('#ffb52e', 3.0, 0.42);
  shine.position.z = -0.12;
  shine.renderOrder = -1;
  sun.add(shine);

  /* ---- the broad collar ---- */
  const neck = group(cat.anchors.neck, parts, [0, 0.0, 0.03], [0.18, 0, 0]);
  mesh(once('phBib', () => lathe([[0.745, -0.275], [0.75, -0.255], [0.6, -0.13], [0.46, -0.03], [0.4, 0.015], [0.385, 0.0]], 72)), gold(), neck);
  const bead = once('phBead', () => new THREE.CapsuleGeometry(0.0175, 0.05, 2, 6).rotateX(H));
  // rows from the neck outwards: radius, height, tilt, how many, colours
  const rows: [number, number, number, number, THREE.Material[]][] = [
    [0.45, -0.013, 0.68, 40, [lapis(), lapis(), gold()]],
    [0.52, -0.066, 0.72, 46, [turquoise()]],
    [0.59, -0.122, 0.73, 50, [carnelian(), gold()]],
    [0.66, -0.18, 0.72, 56, [lapis(), turquoise()]],
  ];
  for (const [r, y, tilt, n, m] of rows) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      mesh(bead, m[i % m.length], neck, [Math.sin(a) * r, y + 0.012, Math.cos(a) * r]).rotation.set(tilt, a, 0, 'YXZ');
    }
    mesh(once('phRow' + r, () => new THREE.TorusGeometry(r + 0.034, 0.0095, 6, 80).rotateX(H)), gold(), neck, [0, y - 0.018, 0]);
  }
  mesh(once('phBibI', () => new THREE.TorusGeometry(0.4, 0.027, 8, 60).rotateX(H)), gold(), neck, [0, 0.012, 0]);
  mesh(once('phBibO', () => new THREE.TorusGeometry(0.748, 0.021, 8, 80).rotateX(H)), gold(), neck, [0, -0.265, 0]);
  for (let i = 0; i < 40; i++) {
    const a = ((i + 0.5) / 40) * Math.PI * 2;
    mesh(once('phDrop', () => lathe([[0.001, -0.095], [0.022, -0.078], [0.026, -0.055], [0.012, -0.012], [0.001, 0]], 10)), i % 2 ? turquoise() : gold(), neck, [Math.sin(a) * 0.752, -0.278, Math.cos(a) * 0.752]);
  }
  pack(neck);
  scarab(neck, [0, -0.2, 0.775], [-0.32, 0, 0], 0.66);
  // the ends of the headdress that fall over his chest
  for (const s of [1, -1]) {
    const f = group(cat.anchors.neck, parts, [0.47 * s, 0.03, 0.34], [-0.38, 0.4 * s, 0.06 * s]);
    mesh(once('phLap', () => byHeight(slab(8, 20, (u, v, side) => {
      const w = 0.125 - 0.025 * v;
      const x = (u * 2 - 1) * w;
      return V(x, -0.42 * v, 0.05 * Math.sin(v * 2.2) + 0.03 * (1 - (u * 2 - 1) ** 2) + (side ? 0.014 : -0.014));
    }), 6.2)), stripes(), f);
    mesh(once('phLapE', () => new THREE.CapsuleGeometry(0.024, 0.19, 4, 10).rotateZ(H)), gold(), f, [0, -0.42, 0.055]);
    pack(f);
  }

  /* ---- linen, belt and the golden apron ---- */
  parts.push(bodyShell(cat, white(), 0.02, 0.99));
  const body = group(cat.anchors.body, parts);
  mesh(once('phTunic', () => uvs(lathe([[0.655, 0.1], [0.698, 0.3], [0.658, 0.5], [0.568, 0.72], [0.45, 0.9]], 72), 8, 1)), white(), body);
  mesh(once('phKilt', () => {
    const g = uvs(lathe([[0.775, 0.02], [0.785, 0.12], [0.755, 0.27], [0.715, 0.38]], 160), 9, 1);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getX(i), p.getZ(i));
      const k = 1 + 0.022 * Math.abs(Math.sin(a * 36)) * (1 - p.getY(i) / 0.42);
      p.setX(i, p.getX(i) * k);
      p.setZ(i, p.getZ(i) * k);
    }
    g.computeVertexNormals();
    return g;
  }), white(), body);
  mesh(once('phKiltE', () => lathe([[0.778, 0.0], [0.802, 0.008], [0.806, 0.05], [0.782, 0.058]], 80)), gold(), body);
  mesh(once('phKiltT', () => new THREE.TorusGeometry(0.803, 0.0095, 6, 80).rotateX(H)), turquoise(), body, [0, 0.03, 0]);
  mesh(once('phBelt', () => lathe([[0.71, 0.335], [0.765, 0.345], [0.765, 0.45], [0.7, 0.46]], 72)), gold(), body);
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2;
    mesh(once('phBeltI', () => new THREE.BoxGeometry(0.06, 0.055, 0.016)), i % 4 === 0 ? carnelian() : i % 2 ? lapis() : turquoise(), body, [Math.sin(a) * 0.767, 0.398, Math.cos(a) * 0.767], [0, a, 0]);
  }
  for (const y of [0.348, 0.448]) mesh(once('phBeltE', () => new THREE.TorusGeometry(0.766, 0.012, 6, 72).rotateX(H)), gold(), body, [0, y, 0]);
  // sashes beside the legs
  for (const [a, m, len] of [[0.62, carnelian(), 0.34], [-0.62, carnelian(), 0.34], [0.82, lapis(), 0.3], [-0.82, lapis(), 0.3]] as const) {
    const q = mesh(once('phSash' + len, () => slab(6, 10, (u, v, side) => V((u - 0.5) * (0.1 + 0.035 * v), -len * v, 0.05 * v + 0.012 * Math.sin(u * Math.PI * 3) + (side ? 0.01 : 0)))), m, body, [Math.sin(a) * 0.775, 0.36, Math.cos(a) * 0.775]);
    q.rotation.y = a;
    const e = mesh(once('phSashE', () => new THREE.CapsuleGeometry(0.0145, 0.12, 4, 8).rotateZ(H)), gold(), body, [Math.sin(a) * 0.83, 0.36 - len, Math.cos(a) * 0.83]);
    e.rotation.y = a;
  }
  pack(body);
  const apron = mesh(once('phApron', () => {
    const g = slab(6, 14, (u, v, side) => V((u - 0.5) * (0.17 + 0.1 * v), -0.33 * v, 0.03 * v + 0.012 * (1 - (u * 2 - 1) ** 2) + (side ? 0.012 : 0)));
    const q = g.getAttribute('uv');
    for (let i = 0; i < q.count; i++) q.setY(i, 1 - q.getY(i));
    return g;
  }), mat('phApronM', () => new THREE.MeshStandardMaterial({ map: cartouche(), metalness: 0.5, roughness: 0.35, emissive: '#6a3f04', emissiveIntensity: 0.2 })), cat.anchors.body, [0, 0.38, 0.79]);
  parts.push(apron);

  /* ---- wings of gold and lapis ---- */
  const wings = ([1, -1] as const).map((s) => {
    const w = group(cat.anchors.back, parts, [0.26 * s, 0.1, -0.1], [0, 0, 0]);
    const layers: [number, number, number, number, THREE.Material, number][] = [
      // how many, longest, first angle, last angle, colour of the tip, distance to the front
      [12, 1.46, 0.5, 2.3, lapis(), 0],
      [10, 1.06, 0.48, 2.22, turquoise(), 0.045],
      [8, 0.68, 0.46, 2.1, carnelian(), 0.09],
    ];
    layers.forEach(([n, len, a0, a1, m, z], l) => {
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        const a = a0 + (a1 - a0) * u;
        const L = len * (0.9 + 0.1 * Math.sin(Math.min(1, u * 3) * H) - 0.46 * u ** 1.4);
        const at: [number, number, number] = [0.05 * s * (1 - u), 0.06 * (1 - u) - 0.1 * u, z - 0.012 * i];
        const wide = L * (0.8 - 0.1 * l) + 0.1;
        for (const [g, q] of [[feather(), gold()], [tipGeo(), m], [shaft(), gold()]] as const) mesh(g, q, w, at, [0, 0, -a * s], [wide, L, 0.9]);
      }
    });
    // the arm of the wing, with a row of jewels
    mesh(once('phArm' + s, () => quill([V(-0.02 * s, -0.12, 0.13), V(0.08 * s, 0.05, 0.16), V(0.22 * s, 0.2, 0.14), V(0.36 * s, 0.36, 0.08)], 0.06, (u) => 1 - 0.62 * u, 26, 10)), gold(), w);
    for (let i = 0; i < 4; i++) mesh(ball(), i % 2 ? turquoise() : carnelian(), w, [(0.06 + i * 0.075) * s, 0.02 + i * 0.075, 0.215 - i * 0.018], [0, 0, 0], [0.03 - i * 0.003, 0.03 - i * 0.003, 0.018]);
    pack(w);
    return { w, s };
  });

  /* ---- legs ---- */
  frontLegs(cat, parts, (g) => {
    mesh(once('phSleeve', () => uvs(cuff('phSleeve0', [[0.11, 0.03], [0.142, -0.06], [0.14, -0.34], [0.128, -0.36]]).clone(), 1.5, 1)), white(), g);
    // a broad bracelet: gold with three rows of inlay
    mesh(cuff('phCuff', [[0.128, -0.33], [0.158, -0.335], [0.162, -0.47], [0.158, -0.635], [0.13, -0.64]]), gold(), g);
    [lapis(), carnelian(), turquoise()].forEach((m, k) => {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        mesh(once('phCuffI', () => new THREE.BoxGeometry(0.044, 0.05, 0.014)), m, g, [Math.sin(a) * 0.161, -0.4 - k * 0.083, Math.cos(a) * 0.161], [0, a, 0]);
      }
    });
    for (const y of [-0.338, -0.442, -0.525, -0.632]) mesh(once('phCuffR', () => new THREE.TorusGeometry(0.163, 0.0085, 6, 28).rotateX(H)), gold(), g, [0, y, 0]);
    for (const y of [-0.13, -0.165]) mesh(once('phArmR', () => new THREE.TorusGeometry(0.147, 0.013, 7, 28).rotateX(H)), y < -0.15 ? turquoise() : gold(), g, [0, y, 0]);
    mesh(once('phPaw', () => new THREE.SphereGeometry(0.138, 24, 12, 0, Math.PI * 2, 0, H * 0.72)), gold(), g, [0, -0.715, 0.05], [0.1, 0, 0], [1.02, 0.8, 1.27]);
    for (const x of [-0.068, 0, 0.068]) mesh(clawGeo(), gold(), g, [x, -0.7, 0.165 - Math.abs(x) * 0.4], [-0.95, x * 3, 0], [0.12, 0.12, 0.12]);
  });
  hindParts(cat, parts, white(), null);
  for (const h of [cat.haunchL, cat.haunchR]) parts.push(mesh(once('phHip', () => new THREE.TorusGeometry(1.09, 0.045, 6, 40).rotateY(H)), gold(), h, [0.1, 0.02, 0], [0, 0, 0], [1, 0.99, 0.97]));
  for (const p of [cat.pawBL, cat.pawBR]) {
    parts.push(mesh(once('phHP', () => new THREE.SphereGeometry(1.1, 22, 12, 0, Math.PI * 2, 0, H * 0.8)), gold(), p, [0, 0.08, 0.02]));
    parts.push(mesh(once('phHPR', () => new THREE.TorusGeometry(1.07, 0.1, 6, 30).rotateX(H)), turquoise(), p, [0, 0.4, 0.02]));
  }
  // rings around his tail
  const rings = [0.3, 0.48, 0.66, 0.84].map((u, i) => {
    const g = group(cat.tailGroup, parts);
    mesh(once('phTail' + i, () => lathe([[0.105 - 0.032 * u, -0.045], [0.122 - 0.032 * u, -0.035], [0.122 - 0.032 * u, 0.035], [0.105 - 0.032 * u, 0.045]], 22)), i % 2 ? lapis() : gold(), g);
    for (const y of [-0.04, 0.04]) mesh(once('phTailR' + i, () => new THREE.TorusGeometry(0.12 - 0.032 * u, 0.0095, 6, 22).rotateX(H)), gold(), g, [0, y, 0]);
    pack(g);
    return { g, u };
  });

  const ground = floorLight(cat, parts, sunFloor(), '#ffc23f', 2.95);
  (ground.material as THREE.MeshBasicMaterial).blending = THREE.AdditiveBlending;
  const dust = drift(cat.root, parts, { map: sparkDot(), colors: ['#ffd76a', '#fff3c0', '#ffa62e'], n: 44, inner: 0.6, radius: 1.45, height: 2.5, size: 0.05, speed: 0.06, swirl: 0.35, sway: 0.08, add: true });
  const rise = embers(cat.root, parts, { color: '#ffae1f', hot: '#fff7d8', n: 20, radius: 1.1, height: 2.0, size: 0.036, speed: 0.17, swirl: 0.7 });
  const glow = sunGlow() as THREE.MeshStandardMaterial;
  const dir = V(0, 1, 0);
  const up = V(0, 1, 0);
  return (t) => {
    disc.rotation.z = t * 0.12;
    shine.material.opacity = 0.38 + Math.sin(t * 1.8) * 0.08;
    glow.emissiveIntensity = 1.05 + Math.sin(t * 1.8) * 0.35;
    for (const { w, s } of wings) {
      w.rotation.y = (-0.24 + Math.sin(t * 1.25) * 0.1) * s;
      w.rotation.z = (-0.03 + Math.sin(t * 1.25 + 0.5) * 0.035) * s;
    }
    hoops.forEach((h, i) => (h.rotation.z = Math.sin(t * 2 + i) * 0.14));
    const P = cat.tailPts;
    for (const { g, u } of rings) {
      const k = u * (P.length - 1);
      const i = Math.min(P.length - 2, Math.floor(k));
      g.position.copy(P[i]).lerp(P[i + 1], k - i);
      g.quaternion.setFromUnitVectors(up, dir.copy(P[i + 1]).sub(P[i]).normalize());
    }
    (ground.material as THREE.MeshBasicMaterial).opacity = 0.72 + Math.sin(t * 1.8) * 0.16;
    ground.rotation.z = -t * 0.06;
    dust(t);
    rise(t);
  };
};
