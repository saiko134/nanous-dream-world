/** Accessories that Duddley's own house gives: from friendship and house levels, and one from New Year's Eve. */
import * as THREE from 'three';
import type { AccessoryId } from '../../config/cosmetics';
import { mulberry32 } from '../../core/util';
import { H, V, cutout, lathe, mat, type AccessoryBuilder } from '../dress';
import { beadGeo, glowSprite, gold, headYP, lit, mesh, onHead, once, pack, slab, tube } from '../parts';
import { make } from '../textures';
import { starDot } from './fabrics';

const C = (s: string) => new THREE.Color(s);
const TAU = Math.PI * 2;
const ball = beadGeo;
const gloss = (c: string, rough = 0.22, more: THREE.MeshPhysicalMaterialParameters = {}) => mat(`hw${c}${rough}${more.side ?? ''}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, clearcoat: 0.9, clearcoatRoughness: 0.08, ...more }));
const cloth = (c: string, sheen = '#ffffff') => mat(`hwc${c}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.82, sheen: 1, sheenColor: C(sheen), sheenRoughness: 0.45, side: THREE.DoubleSide }));

function heart(s: number) {
  const q = new THREE.Shape();
  q.moveTo(0, -0.5 * s);
  q.bezierCurveTo(-0.62 * s, -0.06 * s, -0.56 * s, 0.5 * s, -0.26 * s, 0.5 * s);
  q.bezierCurveTo(-0.1 * s, 0.5 * s, 0, 0.38 * s, 0, 0.27 * s);
  q.bezierCurveTo(0, 0.38 * s, 0.1 * s, 0.5 * s, 0.26 * s, 0.5 * s);
  q.bezierCurveTo(0.56 * s, 0.5 * s, 0.62 * s, -0.06 * s, 0, -0.5 * s);
  return q;
}
function star(R: number, r: number, n = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * TAU + H;
    const k = i % 2 ? r : R;
    if (i) s.lineTo(Math.cos(a) * k, Math.sin(a) * k);
    else s.moveTo(Math.cos(a) * k, Math.sin(a) * k);
  }
  s.closePath();
  return s;
}
function pawOn(parent: THREE.Object3D, m: THREE.Material, s: number, z: number, y = 0) {
  mesh(ball(), m, parent, [0, y - 0.18 * s, z], [0, 0, 0], [0.36 * s, 0.28 * s, 0.12 * s]);
  for (const [x, t] of [
    [-0.42, 0.12],
    [-0.15, 0.34],
    [0.15, 0.34],
    [0.42, 0.12],
  ])
    mesh(ball(), m, parent, [x * s, y + t * s, z], [0, 0, 0], [0.13 * s, 0.17 * s, 0.09 * s]);
}
function gleams(parent: THREE.Object3D, at: [number, number, number][], size = 0.3) {
  const list = at.map((p) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starDot(), color: '#fffbe0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.position.set(...p);
    parent.add(s);
    return s;
  });
  return (t: number) =>
    list.forEach((s, i) => {
      const k = (t * 0.5 + i / list.length) % 1;
      const q = k < 0.35 ? Math.sin((k / 0.35) * Math.PI) : 0;
      s.scale.setScalar(0.001 + q * size);
      s.material.rotation = k * 2;
    });
}
/** a fine chain around his neck, lower in front */
function necklace(g: THREE.Object3D, key: string, m: THREE.Material, R = 0.46, r = 0.0185, n = 46) {
  const link = once(`hwLink${key}`, () => new THREE.TorusGeometry(r * 1.9, r * 0.62, 7, 14).scale(1.4, 1, 1));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const o = mesh(link, m, g, [Math.sin(a) * R, -0.035 * Math.max(0, Math.cos(a)) ** 3, Math.cos(a) * R]);
    o.rotation.set(i % 2 ? -1.2 : 0.35, a, 0, 'YXZ');
  }
}

/* ---------------- friendship ---------------- */

/** a gold heart with a paw on it; now and then it swings open: the two of you are inside */
const friendLocket: AccessoryBuilder = (cat, parts) => {
  const g = new THREE.Group();
  g.position.set(0, -0.05, 0.03);
  g.rotation.x = 0.24;
  cat.anchors.neck.add(g);
  parts.push(g);
  necklace(g, 'L', gold());
  pack(g);
  const swing = new THREE.Group();
  swing.position.set(0, -0.05, 0.505);
  swing.rotation.x = -0.4;
  g.add(swing);
  mesh(once('hwBail', () => new THREE.TorusGeometry(0.032, 0.011, 8, 20).rotateY(H)), gold(), swing, [0, 0.0, 0]);
  const body = new THREE.Group();
  body.position.y = -0.155;
  swing.add(body);
  mesh(once('hwHeart', () => cutout(heart(0.27), 0.022, 0.018, 18, 3)), gold(), body, [0, 0, -0.018]);
  mesh(once('hwHeartIn', () => cutout(heart(0.215), 0.006, 0.004, 18, 2)), gloss('#fff3e0', 0.5), body, [0, 0, 0.016]);
  // inside: a black cat, cheek to cheek with a pink one
  for (const [s, c] of [
    [-1, '#2b2340'],
    [1, '#ff9fc0'],
  ] as const) {
    mesh(ball(), gloss(c, 0.35), body, [s * 0.04, 0.0, 0.026], [0, 0, -s * 0.12], [0.043, 0.039, 0.012]);
    for (const e of [-1, 1]) mesh(once('hwEar', () => new THREE.ConeGeometry(0.016, 0.03, 4).scale(1, 1, 0.4)), gloss(c, 0.35), body, [s * 0.04 + e * 0.024 - s * 0.004, 0.04, 0.026], [0, 0, -e * 0.3 - s * 0.12]);
    for (const e of [-1, 1]) mesh(ball(), gloss(s < 0 ? '#ffe07a' : '#5b2447', 0.2), body, [s * 0.04 + e * 0.015, 0.003, 0.037], [0, 0, 0], [0.006, 0.007, 0.003]);
  }
  pack(body);
  const lid = new THREE.Group();
  lid.position.set(-0.125, 0, 0.024);
  body.add(lid);
  const front = new THREE.Group();
  front.position.set(0.125, 0, 0.012);
  lid.add(front);
  mesh(once('hwHeart', () => cutout(heart(0.27), 0.022, 0.018, 18, 3)), gold(), front, [0, 0, 0], [0, 0, 0], [1, 1, 0.8]);
  const pink = mat('hwPinkGem', () => new THREE.MeshPhysicalMaterial({ color: '#ff4f8f', roughness: 0.04, clearcoat: 1, emissive: '#ff2f7a', emissiveIntensity: 0.35, envMapIntensity: 1.6 }));
  pawOn(front, pink, 0.15, 0.038, 0.012);
  const dia = mat('hwDia', () => new THREE.MeshPhysicalMaterial({ color: '#eafcff', roughness: 0.02, metalness: 0.1, clearcoat: 1, emissive: '#9fe6ff', emissiveIntensity: 0.45, flatShading: true, envMapIntensity: 2 }));
  const rim = heart(0.235).getSpacedPoints(26);
  rim.slice(0, -1).forEach((p) => mesh(once('hwPave', () => new THREE.OctahedronGeometry(0.0085, 0)), dia, front, [p.x, p.y, 0.036]));
  pack(front);
  const shine = gleams(front, [[-0.07, 0.07, 0.06], [0.08, 0.05, 0.06], [0.01, -0.08, 0.06]], 0.24);
  return (t) => {
    swing.rotation.z = Math.sin(t * 1.6) * 0.07;
    const k = t % 9;
    const open = k > 6 ? Math.min(1, (k - 6) * 2.4) * Math.min(1, (9 - k) * 2.4) : 0;
    const e = open * open * (3 - 2 * open);
    lid.rotation.y = -2.2 * e;
    shine(t);
  };
};

/** pushed up on his forehead, because he is almost awake */
const sleepMask: AccessoryBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  const satin = mat('hwSatin', () => new THREE.MeshPhysicalMaterial({ color: '#8d76e0', roughness: 0.42, sheen: 1, sheenColor: C('#ffd6f2'), sheenRoughness: 0.35, clearcoat: 0.25, side: THREE.DoubleSide }));
  const mid = 0.62;
  const half = (u: number) => {
    // two round pads with a dip for his nose
    const a = Math.abs(u * 2 - 1);
    return { up: 0.2 * Math.sqrt(Math.max(0, 1 - a ** 5)) + 0.012, low: (0.23 - 0.115 * Math.exp(-((a / 0.2) ** 2))) * Math.sqrt(Math.max(0, 1 - a ** 5)) + 0.012 };
  };
  const at = (u: number, v: number, off: number) => {
    const { up, low } = half(u);
    return headYP((u * 2 - 1) * 0.78, mid - low + (up + low) * v, off);
  };
  mesh(once('hwMask', () => slab(64, 14, (u, v, side) => at(u, v, side ? 0.075 + 0.028 * Math.sin(v * Math.PI) * Math.sin(Math.min(1, Math.abs(u * 2 - 1) * 1.6) * Math.PI) : 0.012))), satin, head);
  const edge = (k: number, off: number) => [...Array.from({ length: 41 }, (_, i) => at(i / 40, 0.5 + k, off)), ...Array.from({ length: 41 }, (_, i) => at(1 - i / 40, 0.5 - k, off))];
  mesh(once('hwPipe', () => tube(edge(0.5, 0.052), 0.017, 200, 8, true)), gloss('#ffd9ef', 0.35), head);
  // lace all around
  mesh(once('hwLace', () => {
    const pts = edge(0.5, 0.044);
    const n = 62;
    const curve = new THREE.CatmullRomCurve3(pts, true);
    const c = V(0, 0, 0);
    pts.forEach((p) => c.add(p));
    c.multiplyScalar(1 / pts.length);
    return tube(
      Array.from({ length: n * 6 }, (_, i) => {
        const p = curve.getPointAt(i / (n * 6));
        const out = p.clone().sub(c).normalize();
        return p.addScaledVector(out, 0.012 + 0.024 * Math.abs(Math.sin((i / 6) * Math.PI)));
      }),
      0.0075,
      n * 9,
      5,
      true,
    );
  }), gloss('#fff6fb', 0.5), head);
  // eyes that sleep, embroidered in gold
  for (const s of [1, -1]) {
    const eye = (a: number, d = 0) => headYP(s * 0.385 + Math.cos(a) * 0.17, mid + 0.02 + Math.sin(a) * 0.1 + d, 0.115);
    mesh(once('hwLid' + s, () => tube(Array.from({ length: 17 }, (_, i) => eye(Math.PI + (i / 16) * Math.PI)), 0.0125, 50, 7)), gold(), head);
    for (let i = 0; i < 4; i++) {
      const a = Math.PI + ((i + 0.6) / 4.2) * Math.PI;
      const p = eye(a);
      const q = headYP(s * 0.385 + Math.cos(a) * 0.225, mid + 0.02 + Math.sin(a) * 0.165, 0.11);
      mesh(once(`hwLash${s}${i}`, () => tube([p, p.clone().lerp(q, 0.5).add(V(0, -0.006, 0.006)), q], 0.0095, 8, 6)), gold(), head);
    }
  }
  // the band around the back of his head
  mesh(once('hwBand', () => slab(64, 3, (u, v, side) => {
    const a = 0.74 + u * (TAU - 1.48);
    return headYP(a, mid + 0.02 + 0.1 * Math.sin(u * Math.PI) + (v - 0.5) * 0.11, side ? 0.035 : 0.012);
  })), cloth('#6f59c4', '#d9ccff'), head);
  pack(head);
  // a small z floats up from time to time
  const zz = make('hwZ', 64, (g) => {
    g.clearRect(0, 0, 64, 64);
    g.font = '900 52px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 9;
    g.strokeStyle = '#6f59c4';
    g.strokeText('z', 32, 30);
    g.fillStyle = '#fff6fb';
    g.fillText('z', 32, 30);
  });
  const zs = [0, 1, 2].map(() => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zz, transparent: true, depthWrite: false }));
    head.add(s);
    return s;
  });
  return (t) =>
    zs.forEach((s, i) => {
      const k = (t * 0.28 + i / 3) % 1;
      s.position.set(0.5 + k * 0.3 + Math.sin(k * 9) * 0.05, 1.05 + k * 0.7, 0.45);
      s.scale.setScalar(0.07 + k * 0.13);
      s.material.opacity = Math.sin(Math.min(1, k * 1.05) * Math.PI);
    });
};

/** a tall, puffy hat; something is boiling over */
const chefHat: AccessoryBuilder = (cat, parts) => {
  const g = new THREE.Group();
  g.position.set(0, -0.09, 0.03);
  g.rotation.set(-0.08, 0, -0.1);
  g.scale.setScalar(0.96);
  cat.anchors.headTop.add(g);
  parts.push(g);
  const linen = mat('hwLinen', () => new THREE.MeshPhysicalMaterial({ color: '#fffdf9', roughness: 0.78, sheen: 0.7, sheenColor: C('#dfe8ff'), sheenRoughness: 0.5, side: THREE.DoubleSide }));
  mesh(once('hwToqueB', () => slab(72, 6, (u, v, side) => {
    const a = u * TAU;
    const r = 0.345 + 0.012 * Math.sin(v * Math.PI) + (side ? 0.018 : 0);
    return V(Math.sin(a) * r, v * 0.24, Math.cos(a) * r);
  })), linen, g);
  // the puff: pleats that swell out and fold in
  mesh(once('hwToque', () => {
    const N = 144;
    const M = 26;
    return slab(N, M, (u, v, side) => {
      const a = u * TAU;
      const fold = Math.cos(a * 16);
      const bulge = Math.sin(Math.min(1, v * 1.06) * Math.PI * 0.94) ** 0.72;
      const r = 0.33 * (1 - v ** 6) + 0.17 * bulge * (1 - v ** 9) + 0.026 * fold * (0.35 + bulge) * (1 - v ** 4);
      const y = 0.23 + 0.4 * v ** 0.8 + 0.035 * Math.sin(a * 2 + 1) * v * (1 - v ** 3) + (v > 0.85 ? -0.09 * ((v - 0.85) / 0.15) ** 2 : 0);
      return V(Math.sin(a) * Math.max(0.004, r - side * 0.01), y, Math.cos(a) * Math.max(0.004, r - side * 0.01));
    });
  }), linen, g);
  mesh(once('hwToqueR', () => new THREE.TorusGeometry(0.363, 0.0125, 8, 64).rotateX(H)), gloss('#ff6f9f', 0.35), g, [0, 0.022, 0]);
  mesh(once('hwToqueR', () => new THREE.TorusGeometry(0.363, 0.0125, 8, 64).rotateX(H)), gloss('#ff6f9f', 0.35), g, [0, 0.215, 0]);
  // the badge: a fish on a golden plate
  const badge = new THREE.Group();
  badge.position.set(0, 0.12, 0.375);
  badge.rotation.x = -0.03;
  g.add(badge);
  mesh(once('hwPlate', () => lathe([[0.001, 0.018], [0.07, 0.016], [0.088, 0.026], [0.094, 0.012], [0.08, 0], [0.001, 0]], 36).rotateX(H)), gold(), badge, [0, 0, -0.012]);
  const blue = gloss('#3fa9f0', 0.18);
  mesh(ball(), blue, badge, [0.008, 0, 0.018], [0, 0, 0], [0.05, 0.027, 0.013]);
  mesh(once('hwFin', () => new THREE.ConeGeometry(0.026, 0.036, 4).rotateZ(-H).scale(1, 1, 0.35)), blue, badge, [-0.05, 0, 0.016]);
  mesh(ball(), gloss('#ffffff', 0.2), badge, [0.034, 0.007, 0.029], [0, 0, 0], [0.007, 0.007, 0.004]);
  mesh(ball(), gloss('#1d0f2b', 0.2), badge, [0.036, 0.007, 0.032], [0, 0, 0], [0.004, 0.0045, 0.003]);
  // a wooden spoon behind his ear
  const wood = gloss('#c98a4e', 0.55);
  mesh(once('hwSpoon', () => new THREE.CapsuleGeometry(0.0145, 0.36, 4, 10)), wood, g, [0.375, 0.1, 0.1], [0.25, 0, -0.42]);
  mesh(ball(), wood, g, [0.462, 0.3, 0.052], [0.25, 0, -0.42], [0.05, 0.068, 0.02]);
  mesh(ball(), gloss('#e8303f', 0.12), g, [0.464, 0.304, 0.066], [0.25, 0, -0.42], [0.036, 0.05, 0.014]);
  pack(g);
  const steam = [0, 1, 2, 3].map(() => {
    const s = glowSprite('#ffffff', 0.2, 0.5);
    s.material.blending = THREE.NormalBlending;
    g.add(s);
    return s;
  });
  return (t) =>
    steam.forEach((s, i) => {
      const k = (t * 0.22 + i / 4) % 1;
      s.position.set(0.12 * Math.sin(i * 2.3) + 0.06 * Math.sin(k * 7 + i), 0.62 + k * 0.45, 0.05 * Math.cos(i * 3));
      s.scale.setScalar(0.12 + k * 0.26);
      s.material.opacity = 0.42 * Math.sin(k * Math.PI);
    });
};

/* ---------------- the house ---------------- */

/** a yellow helmet with a lamp, for who builds a house this fine */
const builderHat: AccessoryBuilder = (cat, parts) => {
  const g = new THREE.Group();
  g.position.set(0, -0.1, 0.03);
  g.rotation.set(-0.06, 0, 0.06);
  cat.anchors.headTop.add(g);
  parts.push(g);
  const yel = gloss('#ffc21f', 0.16);
  mesh(once('hwHelm', () => {
    const q = new THREE.SphereGeometry(0.4, 56, 26, 0, TAU, 0, H);
    const p = q.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 0.96, p.getY(i) * 0.86, p.getZ(i) * 1.06);
    q.computeVertexNormals();
    return q;
  }), yel, g, [0, 0.03, 0]);
  // the ridges over the top
  for (const x of [-0.15, 0, 0.15])
    mesh(once('hwRidge' + x, () => tube(Array.from({ length: 25 }, (_, i) => {
      const a = 0.12 + (i / 24) * (Math.PI - 0.24);
      const w = Math.sqrt(Math.max(0, 1 - (x / 0.385) ** 2));
      return V(x, 0.03 + Math.sin(a) * 0.346 * w, Math.cos(a) * 0.426 * w);
    }), x ? 0.021 : 0.034, 70, 10)), yel, g);
  mesh(once('hwBrim', () => slab(96, 8, (u, v, side) => {
    const a = u * TAU;
    const out = 0.045 + 0.13 * Math.max(0, Math.cos(a)) ** 1.6;
    return V(Math.sin(a) * (0.38 + out * v), 0.032 - 0.03 * v * v + (side ? 0.014 : 0), Math.cos(a) * (0.42 + out * v));
  })), yel, g);
  mesh(once('hwBrimE', () => tube(Array.from({ length: 80 }, (_, i) => {
    const a = (i / 80) * TAU;
    const out = 0.045 + 0.13 * Math.max(0, Math.cos(a)) ** 1.6;
    return V(Math.sin(a) * (0.38 + out), 0.009, Math.cos(a) * (0.42 + out));
  }), 0.0125, 180, 7, true)), yel, g);
  // a sticker with a paw, and a pencil that is always lost
  const sign = new THREE.Group();
  sign.position.set(0, 0.135, 0.437);
  sign.rotation.x = -0.36;
  g.add(sign);
  mesh(once('hwLampR', () => lathe([[0.001, 0], [0.085, 0], [0.095, 0.02], [0.088, 0.06], [0.074, 0.068], [0.074, 0.03], [0.001, 0.022]], 32).rotateX(H)), gloss('#5d6480', 0.3), sign);
  const glass = mat('hwLampG', () => new THREE.MeshPhysicalMaterial({ color: '#fff7d8', emissive: '#ffe9a0', emissiveIntensity: 1.3, roughness: 0.1, clearcoat: 1 }));
  mesh(ball(), glass, sign, [0, 0, 0.034], [0, 0, 0], [0.073, 0.073, 0.034]);
  mesh(once('hwStrapL', () => new THREE.TorusGeometry(0.401, 0.0135, 6, 60).rotateX(H).scale(0.965, 1.7, 1.06)), gloss('#3a3550', 0.5), g, [0, 0.075, 0]);
  const pencil = new THREE.Group();
  pencil.position.set(0.41, 0.09, 0.06);
  pencil.rotation.set(H + 0.18, 0, 0.12);
  g.add(pencil);
  mesh(once('hwPen', () => new THREE.CylinderGeometry(0.0175, 0.0175, 0.3, 6)), gloss('#ff5f7f', 0.3), pencil);
  mesh(once('hwPenT', () => new THREE.ConeGeometry(0.0175, 0.05, 6)), gloss('#ffdcae', 0.6), pencil, [0, 0.175, 0]);
  mesh(once('hwPenP', () => new THREE.ConeGeometry(0.0065, 0.018, 6)), gloss('#2b2340', 0.4), pencil, [0, 0.192, 0]);
  mesh(once('hwPenE', () => new THREE.CylinderGeometry(0.018, 0.018, 0.035, 12)), gloss('#ffb7cd', 0.6), pencil, [0, -0.17, 0]);
  mesh(once('hwPenM', () => new THREE.CylinderGeometry(0.0185, 0.0185, 0.02, 12)), gold(), pencil, [0, -0.145, 0]);
  pack(pencil);
  pack(sign);
  pack(g);
  const beam = glowSprite('#ffedb0', 0.7, 0.55);
  beam.position.set(0, 0.16, 0.56);
  g.add(beam);
  return (t) => {
    const on = Math.sin(t * 0.7) > -0.9 || Math.sin(t * 40) > 0 ? 1 : 0.2;
    beam.material.opacity = on * (0.45 + 0.08 * Math.sin(t * 3));
    beam.scale.setScalar(0.68 + 0.05 * Math.sin(t * 3));
  };
};

/** the key of the finest house there is */
const goldenKey: AccessoryBuilder = (cat, parts) => {
  const g = new THREE.Group();
  g.position.set(0, -0.05, 0.03);
  g.rotation.x = 0.24;
  cat.anchors.neck.add(g);
  parts.push(g);
  const ribbon = mat('hwRibbon', () => new THREE.MeshPhysicalMaterial({ color: '#c2264f', roughness: 0.5, sheen: 1, sheenColor: C('#ffb0c8'), sheenRoughness: 0.3, side: THREE.DoubleSide }));
  mesh(once('hwRib', () => slab(96, 3, (u, v, side) => {
    const a = u * TAU;
    const r = 0.45 + (side ? 0.012 : 0) - 0.012 * v;
    return V(Math.sin(a) * r * 0.86, (v - 0.5) * 0.085 + 0.02 * (1 - Math.cos(a)) - 0.035 * Math.max(0, Math.cos(a)) ** 3, Math.cos(a) * r);
  })), ribbon, g);
  for (const v of [-0.045, 0.045]) mesh(once('hwRibE' + v, () => tube(Array.from({ length: 72 }, (_, i) => V(Math.sin((i / 72) * TAU) * 0.458 * 0.86, v + 0.02 * (1 - Math.cos((i / 72) * TAU)) - 0.035 * Math.max(0, Math.cos((i / 72) * TAU)) ** 3, Math.cos((i / 72) * TAU) * 0.458)), 0.0062, 160, 6, true)), gold(), g);
  pack(g);
  const key = new THREE.Group();
  key.position.set(0, -0.06, 0.5);
  key.rotation.x = -0.42;
  g.add(key);
  const au = gold();
  // the bow of the key is a cat's head
  mesh(once('hwKeyR', () => new THREE.TorusGeometry(0.078, 0.0205, 12, 40)), au, key, [0, -0.085, 0]);
  for (const s of [-1, 1]) {
    mesh(once('hwKeyEar', () => new THREE.ConeGeometry(0.034, 0.062, 4).rotateY(Math.PI / 4).scale(1, 1, 0.5)), au, key, [s * 0.057, -0.008, 0], [0, 0, -s * 0.5]);
    mesh(ball(), mat('hwEm', () => new THREE.MeshPhysicalMaterial({ color: '#25d98a', roughness: 0.04, clearcoat: 1, emissive: '#0fae66', emissiveIntensity: 0.6, envMapIntensity: 1.6 })), key, [s * 0.03, -0.083, 0.006], [0, 0, 0], [0.014, 0.019, 0.01]);
  }
  mesh(once('hwKeyN', () => cutout(heart(0.026), 0.008, 0.004, 8)), gloss('#ff5f8f', 0.1), key, [0, -0.108, -0.002]);
  mesh(once('hwKeyB', () => new THREE.CylinderGeometry(0.0062, 0.0062, 0.13, 8).rotateZ(H)), au, key, [0, -0.108, -0.004]);
  mesh(once('hwKeyS', () => lathe([[0.001, 0], [0.026, -0.004], [0.031, -0.02], [0.019, -0.032], [0.0165, -0.045], [0.0165, -0.21], [0.024, -0.215], [0.024, -0.232], [0.001, -0.24]], 22)), au, key, [0, -0.16, 0]);
  for (const [y, w] of [[-0.31, 0.062], [-0.345, 0.046], [-0.372, 0.066]] as const) mesh(once('hwKeyT' + y, () => new THREE.BoxGeometry(w, 0.02, 0.017)), au, key, [w / 2, y, 0]);
  mesh(once('hwKeyRing', () => new THREE.TorusGeometry(0.03, 0.009, 8, 22).rotateY(H)), au, key, [0, 0.005, 0]);
  pack(key);
  // a bow of the same ribbon
  const bow = new THREE.Group();
  bow.position.set(0, -0.03, 0.485);
  g.add(bow);
  for (const s of [-1, 1]) mesh(once('hwLoop' + s, () => slab(26, 6, (u, v, side) => {
    const a = u * TAU;
    return V(s * (0.012 + 0.075 * (1 - Math.cos(a))), 0.036 * Math.sin(a) * (0.8 + 0.4 * (1 - Math.cos(a)) * 0.5), (v - 0.5) * 0.05 * (0.5 + 0.5 * (1 - Math.cos(a))) + (side ? 0.004 : 0));
  })), ribbon, bow);
  mesh(ball(), ribbon, bow, [0, 0, 0.004], [0, 0, 0], [0.022, 0.026, 0.026]);
  pack(bow);
  const shine = gleams(key, [[-0.06, -0.03, 0.05], [0.05, -0.34, 0.05], [0.03, -0.2, 0.05]], 0.3);
  return (t) => {
    key.rotation.z = Math.sin(t * 1.5) * 0.09;
    key.rotation.y = Math.sin(t * 0.9) * 0.18;
    shine(t);
  };
};

/* ---------------- New Year's Eve ---------------- */

/** foil that catches every firework in the sky */
const foil = () =>
  make('hwFoil', 512, (g, s) => {
    const cols = ['#ffd23f', '#ff4f9a', '#7a4dff', '#22b8ff', '#28d98a'];
    const n = 10;
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[i % cols.length];
      g.beginPath();
      const x = (i / n) * s;
      const w = s / n;
      g.moveTo(x, 0);
      g.lineTo(x + w, 0);
      g.lineTo(x + w * 2, s);
      g.lineTo(x + w, s);
      g.fill();
      if (i === n - 1) {
        g.beginPath();
        g.moveTo(x - s, 0);
        g.lineTo(x + w - s, 0);
        g.lineTo(x + w * 2 - s, s);
        g.lineTo(x + w - s, s);
        g.fill();
      }
    }
    const r = mulberry32(27);
    for (let i = 0; i < 90; i++) {
      const x = r() * s;
      const y = r() * s;
      const q = 4 + r() * 9;
      g.fillStyle = r() > 0.4 ? 'rgba(255,255,255,0.92)' : 'rgba(255,240,170,0.95)';
      g.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * TAU;
        const d = k % 2 ? q * 0.42 : q;
        g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
      }
      g.fill();
    }
  });
const partyHat: AccessoryBuilder = (cat, parts) => {
  const g = new THREE.Group();
  g.position.set(0.02, -0.05, 0.05);
  g.rotation.set(-0.06, 0, -0.16);
  g.scale.setScalar(0.84);
  cat.anchors.headTop.add(g);
  parts.push(g);
  const skin = mat('hwFoilM', () => new THREE.MeshPhysicalMaterial({ map: foil(), roughness: 0.18, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 1, iridescenceIOR: 1.5, envMapIntensity: 1.5, emissive: '#ffffff', emissiveMap: foil(), emissiveIntensity: 0.1 }));
  mesh(once('hwCone', () => lathe([[0.292, 0], [0.284, 0.012], [0.005, 0.68]], 64)), skin, g);
  // tinsel around the edge
  const r = mulberry32(5);
  const strips = ['#ffe07a', '#ffffff', '#ffc22e'].map((c, k) => mat('hwTin' + k, () => new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.7, roughness: 0.18, side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.12 })));
  strips.forEach((m, k) =>
    mesh(once('hwTinsel' + k, () => {
      const pos: number[] = [];
      for (let i = 0; i < 130; i++) {
        const a = r() * TAU;
        const R = 0.29;
        const base = V(Math.sin(a) * R, 0.012 + (r() - 0.5) * 0.03, Math.cos(a) * R);
        const dir = V(Math.sin(a) * (0.5 + r()), (r() - 0.45) * 1.5, Math.cos(a) * (0.5 + r())).add(V(r() - 0.5, 0, r() - 0.5)).normalize();
        const side = dir.clone().cross(V(r() - 0.5, 1, r() - 0.5)).normalize().multiplyScalar(0.0065);
        const tip = base.clone().addScaledVector(dir, 0.055 + r() * 0.05);
        pos.push(...base.clone().sub(side).toArray(), ...base.clone().add(side).toArray(), ...tip.toArray());
      }
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      q.computeVertexNormals();
      return q;
    }), m, g),
  );
  mesh(once('hwConeE', () => new THREE.TorusGeometry(0.29, 0.014, 8, 56).rotateX(H)), gold(), g, [0, 0.01, 0]);
  // a clock that says it is almost time
  const clock = new THREE.Group();
  clock.position.set(0, 0.2, 0.216);
  clock.rotation.x = -0.41;
  g.add(clock);
  mesh(once('hwClk', () => lathe([[0.001, 0.02], [0.084, 0.02], [0.092, 0.034], [0.104, 0.028], [0.106, 0.008], [0.098, 0], [0.001, 0]], 40).rotateX(H)), gold(), clock);
  mesh(once('hwClkF', () => new THREE.CircleGeometry(0.086, 36)), gloss('#fffaf0', 0.35), clock, [0, 0, 0.0215]);
  const ink = gloss('#2b2340', 0.4);
  for (let i = 0; i < 12; i++) mesh(once('hwTick', () => new THREE.BoxGeometry(0.006, 0.016, 0.004)), i % 3 ? ink : gloss('#ff4f9a', 0.3), clock, [Math.sin((i / 12) * TAU) * 0.07, Math.cos((i / 12) * TAU) * 0.07, 0.023], [0, 0, -(i / 12) * TAU], [i % 3 ? 0.8 : 1.4, 1, 1]);
  mesh(once('hwHandH', () => new THREE.BoxGeometry(0.011, 0.042, 0.005).translate(0, 0.02, 0)), ink, clock, [0, 0, 0.026], [0, 0, 0.0]);
  pack(clock);
  const hand = mesh(once('hwHandM', () => new THREE.BoxGeometry(0.0075, 0.062, 0.005).translate(0, 0.029, 0)), gloss('#ff4f9a', 0.3), clock, [0, 0, 0.031]);
  mesh(ball(), gold(), clock, [0, 0, 0.033], [0, 0, 0], [0.01, 0.01, 0.006]);
  // a pompom of paper streamers
  const pom = new THREE.Group();
  pom.position.y = 0.68;
  g.add(pom);
  const PC = ['#ff4f9a', '#ffd23f', '#22b8ff', '#28d98a', '#ffffff'];
  PC.forEach((c, k) =>
    mesh(once('hwPom' + k, () => {
      const pos: number[] = [];
      const q = mulberry32(40 + k);
      for (let i = 0; i < 46; i++) {
        const z = q() * 2 - 1;
        const a = q() * TAU;
        const d = V(Math.sqrt(1 - z * z) * Math.cos(a), z, Math.sqrt(1 - z * z) * Math.sin(a));
        const side = d.clone().cross(V(q() - 0.5, q() - 0.5, q() - 0.5)).normalize().multiplyScalar(0.011);
        const L = 0.09 + q() * 0.045;
        const b = d.clone().multiplyScalar(0.012);
        const e = d.clone().multiplyScalar(L).add(V(0, -0.018, 0));
        for (const p of [b.clone().sub(side), b.clone().add(side), e.clone().add(side), b.clone().sub(side), e.clone().add(side), e.clone().sub(side)]) pos.push(...p.toArray());
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      geo.computeVertexNormals();
      return geo;
    }), mat('hwPomM' + k, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.35, side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.25 })), pom),
  );
  // the elastic under his chin
  pack(pom);
  const spark = new THREE.Group();
  spark.position.y = 0.72;
  g.add(spark);
  const bits = Array.from({ length: 9 }, (_, i) => {
    const s = glowSprite(PC[i % 4], 0.12, 0.9);
    spark.add(s);
    return s;
  });
  mesh(once('hwTopStar', () => cutout(star(0.06, 0.026), 0.012, 0.008, 2)), mat('hwTopStarM', () => lit('#ffe48a', 1)), g, [0, 0.8, -0.006]);
  return (t) => {
    // the last minute of the year, over and over
    hand.rotation.z = Math.max(0, 0.5 - (t % 4) * 0.166) + 0.02 * Math.sin(t * 22) * (t % 1 < 0.16 ? 1 : 0);
    pom.rotation.y = t * 0.8;
    pom.scale.setScalar(1 + 0.05 * Math.sin(t * 5));
    const k = (t % 4) / 4;
    const e = k > 0.76 ? (k - 0.76) / 0.24 : -1;
    bits.forEach((s, i) => {
      const a = (i / bits.length) * TAU + i;
      const d = e < 0 ? 0 : 0.42 * (1 - (1 - e) ** 3);
      s.position.set(Math.cos(a) * d, (0.25 + 0.55 * Math.abs(Math.sin(i * 1.9))) * d - (e < 0 ? 0 : e * e * 0.12), Math.sin(a) * d * 0.7);
      s.material.opacity = e < 0 ? 0 : (1 - e) * 0.95;
      s.scale.setScalar(e < 0 ? 0.001 : 0.16 * (1 - e * 0.5));
    });
  };
};

export const HOME_ACCESSORIES: Partial<Record<AccessoryId, AccessoryBuilder>> = { friendLocket, sleepMask, chefHat, builderHat, goldenKey, partyHat };
