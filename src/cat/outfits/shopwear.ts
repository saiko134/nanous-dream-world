/** More to wear from the shop: hats, glasses, things around his neck, on his back, his paws and his tail. */
import * as THREE from 'three';
import type { AccessoryId } from '../../config/cosmetics';
import { H, V, cutout, dice, drift, frontLegs, furGeo, furMat, group, hindParts, lathe, mat, onBody, uvs, type AccessoryBuilder } from '../dress';
import { beadGeo, embers, faceOut, glowSprite, gold, headYP, mesh, onHead, once, pack, quill, satin, slab, tube } from '../parts';
import { make } from '../textures';
import { onTail } from './gear';
import { bubbleDot, petalDot, starDot } from './fabrics';

const TAU = Math.PI * 2;
const ball = beadGeo;
const gloss = (c: string, rough = 0.24, more: THREE.MeshPhysicalMaterialParameters = {}) => mat(`sw${c}${rough}${Object.keys(more).join('')}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, clearcoat: 0.9, clearcoatRoughness: 0.1, side: THREE.DoubleSide, ...more }));
const matte = (c: string, rough = 0.8) => mat(`swM${c}${rough}`, () => new THREE.MeshStandardMaterial({ color: c, roughness: rough, side: THREE.DoubleSide }));
/** a smooth turned shape from a few points */
const turned = (key: string, prof: [number, number][], seg = 40, n = 34) =>
  once(key, () => lathe(new THREE.SplineCurve(prof.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n).map((p) => [Math.max(0.0005, p.x), p.y] as [number, number]), seg));
/** a flat star with soft points */
const starGeo = (key: string, R: number, r: number, depth = 0.02, bevel = 0.012, n = 5) =>
  once(key, () => {
    const s = new THREE.Shape();
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * TAU;
      const q = i % 2 ? r : R;
      if (i) s.lineTo(Math.sin(a) * q, Math.cos(a) * q);
      else s.moveTo(0, q);
    }
    s.closePath();
    return cutout(s, depth, bevel, 4, 3);
  });

/* ---------------- on his head ---------------- */

const straw = () =>
  make('swStraw', 512, (g, s) => {
    g.fillStyle = '#efc877';
    g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 16)
      for (let x = 0; x < s; x += 32) {
        const k = (y / 16) % 2 ? 16 : 0;
        const d = g.createLinearGradient(x + k, y, x + k + 32, y);
        d.addColorStop(0, '#c9933f');
        d.addColorStop(0.5, '#ffe4a4');
        d.addColorStop(1, '#c9933f');
        g.fillStyle = d;
        g.fillRect(x + k, y, 31, 14);
      }
  });

const sunHat: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.headTop, parts, [0.02, -0.1, 0.02], [-0.13, 0, 0.1]);
  const m = mat('swStrawM', () => new THREE.MeshStandardMaterial({ map: straw(), roughness: 0.85, side: THREE.DoubleSide }));
  mesh(once('swHatTop', () => uvs(lathe(new THREE.SplineCurve([[0.4, 0], [0.385, 0.12], [0.33, 0.24], [0.2, 0.3], [0.001, 0.315]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(24).map((p) => [Math.max(0.001, p.x), p.y]), 48), 6, 2)), m, g);
  mesh(once('swHatBrim', () => {
    const b = lathe([[0.38, 0.005], [0.5, -0.005], [0.66, -0.035], [0.8, -0.03], [0.82, -0.02]], 90);
    const p = b.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getX(i), p.getZ(i));
      const r = Math.hypot(p.getX(i), p.getZ(i));
      p.setY(i, p.getY(i) + (r - 0.38) * 0.16 * Math.sin(a * 3 + 0.6) - (r - 0.38) * 0.1);
    }
    b.computeVertexNormals();
    return uvs(b, 12, 2);
  }), m, g);
  const ribbon = satin('#ff6b94');
  mesh(once('swHatBand', () => lathe([[0.405, 0.005], [0.4, 0.05], [0.392, 0.095]], 48)), ribbon, g);
  // sunflowers on the band
  for (const [a, k] of [[0.55, 1], [0.98, 0.72], [0.16, 0.66]] as const) {
    const f = group(g, parts, [Math.sin(a) * 0.425, 0.06, Math.cos(a) * 0.425], [0, a, 0], k);
    for (let i = 0; i < 12; i++) mesh(ball(), i % 2 ? matte('#ffc21f', 0.6) : matte('#ffdb57', 0.6), f, [Math.sin((i / 12) * TAU) * 0.085, Math.cos((i / 12) * TAU) * 0.085, 0.01 + (i % 2) * 0.008], [0, 0, (-i / 12) * TAU], [0.026, 0.052, 0.012]);
    mesh(ball(), matte('#6d3d1a', 0.95), f, [0, 0, 0.018], [0, 0, 0], [0.052, 0.052, 0.028]);
    pack(f);
  }
  pack(g);
  return undefined;
};

const cactusHat: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.headTop, parts, [0, -0.07, 0.02], [-0.06, 0, 0.05]);
  const clay = matte('#d9713f', 0.75);
  mesh(turned('swPot', [[0.19, -0.03], [0.21, 0.04], [0.24, 0.15], [0.25, 0.19]], 36), clay, g);
  mesh(once('swPotRim', () => lathe([[0.235, 0.16], [0.285, 0.16], [0.29, 0.19], [0.285, 0.225], [0.235, 0.225]], 36)), clay, g);
  mesh(once('swSoil', () => new THREE.CylinderGeometry(0.235, 0.235, 0.02, 30)), matte('#5a3a26', 1), g, [0, 0.205, 0]);
  const green = gloss('#3fae62', 0.55);
  const rib = (key: string, R: number, h: number) =>
    once(key, () => {
      const l = lathe(new THREE.SplineCurve([[R * 0.72, 0], [R, h * 0.3], [R * 0.98, h * 0.7], [R * 0.6, h * 0.95], [0.001, h]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(24).map((p) => [Math.max(0.001, p.x), p.y]), 80);
      const p = l.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const k = 1 + 0.075 * Math.cos(Math.atan2(p.getX(i), p.getZ(i)) * 10);
        p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
      }
      l.computeVertexNormals();
      return l;
    });
  mesh(rib('swCactus', 0.155, 0.47), green, g, [0, 0.2, 0]);
  for (const s of [1, -1]) {
    const y = s > 0 ? 0.42 : 0.35;
    mesh(once('swArm' + s, () => tube([V(0.1 * s, 0, 0), V(0.21 * s, -0.01, 0), V(0.25 * s, 0.05, 0), V(0.25 * s, 0.15, 0)], 0.052, 24, 14)), green, g, [0, y, 0]);
    mesh(ball(), green, g, [0.25 * s, y + 0.15, 0], [0, 0, 0], [0.052, 0.052, 0.052]);
  }
  const r = dice(3);
  const thorn = once('swThorn', () => new THREE.ConeGeometry(0.006, 0.045, 5).translate(0, 0.02, 0));
  for (let i = 0; i < 46; i++) {
    const a = (Math.floor(r() * 10) / 10) * TAU;
    const u = 0.1 + r() * 0.72;
    const R = 0.163 * (0.86 + 0.18 * Math.sin(u * 3));
    const t = mesh(thorn, matte('#fff6d8', 0.6), g, [Math.sin(a) * R, 0.2 + u * 0.47, Math.cos(a) * R]);
    t.quaternion.setFromUnitVectors(V(0, 1, 0), V(Math.sin(a), 0.25, Math.cos(a)).normalize());
  }
  // it is in bloom
  for (const [x, y, z, k] of [[0, 0.685, 0.0, 1], [0.25, 0.63, 0, 0.6]] as const) {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      mesh(ball(), gloss('#ff5fa2', 0.4), g, [x + Math.sin(a) * 0.055 * k, y, z + Math.cos(a) * 0.055 * k], [Math.cos(a) * 0.7, 0, -Math.sin(a) * 0.7], [0.036 * k, 0.018 * k, 0.036 * k]);
    }
    mesh(ball(), gloss('#ffd23f', 0.5), g, [x, y + 0.02 * k, z], [0, 0, 0], [0.028 * k, 0.026 * k, 0.028 * k]);
  }
  pack(g);
  return (t) => {
    g.rotation.z = 0.05 + Math.sin(t * 1.5) * 0.025;
  };
};

const headphones: AccessoryBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  const white = gloss('#fdf6ff', 0.22);
  const lilac = gloss('#9a6bff', 0.25);
  const arc = (off: number, n = 40) => Array.from({ length: n + 1 }, (_, i) => -1.5 + (i / n) * 3).map((a) => {
    const p = headYP(a < 0 ? -H : H, H - Math.abs(a), off);
    return V(p.x, p.y, p.z - 0.02);
  });
  mesh(once('swBand', () => tube(arc(0.062), 0.036, 90, 12)), white, head);
  mesh(once('swBandIn', () => tube(arc(0.03), 0.034, 90, 10)), lilac, head);
  const bars: THREE.Mesh[] = [];
  const rings: THREE.MeshStandardMaterial[] = [];
  for (const s of [1, -1]) {
    const cup = group(head, parts, [0.715 * s, 0.38, 0.0], [0, H * s, 0]);
    mesh(once('swCup', () => lathe([[0.001, -0.06], [0.17, -0.06], [0.2, -0.03], [0.2, 0.03], [0.175, 0.06], [0.12, 0.075], [0.001, 0.078]], 40).rotateX(H)), white, cup);
    mesh(once('swPad', () => new THREE.TorusGeometry(0.15, 0.052, 14, 40)), lilac, cup, [0, 0, -0.06]);
    const glow = new THREE.MeshStandardMaterial({ color: '#5ef0ff', emissive: '#2fd8ff', emissiveIntensity: 1.3, roughness: 0.3 });
    rings.push(glow);
    mesh(once('swRing', () => new THREE.TorusGeometry(0.145, 0.013, 10, 44)), glow, cup, [0, 0, 0.068]);
    for (let i = 0; i < 5; i++) bars.push(mesh(once('swBar', () => new THREE.BoxGeometry(0.022, 1, 0.012).translate(0, 0, 0)), glow, cup, [(i - 2) * 0.036, 0, 0.082]));
    // two little cat ears on the band
    const e = mesh(once('swCatEar', () => {
      const t = new THREE.Shape();
      t.moveTo(-0.085, 0);
      t.quadraticCurveTo(-0.03, 0.13, 0, 0.16);
      t.quadraticCurveTo(0.03, 0.13, 0.085, 0);
      t.closePath();
      return cutout(t, 0.02, 0.016, 8, 3);
    }), lilac, head);
    const p = headYP(H * s, H - 0.36, 0.08);
    e.position.set(p.x, p.y, p.z - 0.03);
    e.rotation.z = -0.36 * s;
  }
  return (t) => {
    bars.forEach((b, i) => (b.scale.y = 0.03 + 0.1 * Math.abs(Math.sin(t * (4 + (i % 5) * 1.3) + i * 1.7))));
    for (const r of rings) r.emissive.setHSL((t * 0.09) % 1, 0.9, 0.55);
  };
};

const unicornHorn: AccessoryBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  const base = group(head, parts);
  faceOut(base, 0, 1.0, -0.02);
  const horn = once('swHorn', () => {
    const N = 90;
    const M = 26;
    const g = new THREE.CylinderGeometry(1, 1, 1, M, N, true);
    const p = g.getAttribute('position');
    const c: number[] = [];
    const k = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const v = p.getY(i) + 0.5;
      const a = Math.atan2(p.getX(i), p.getZ(i));
      const w = Math.cos(a + v * 26);
      const r = 0.088 * (1 - v) ** 0.9 * (1 + 0.11 * w) + 0.002;
      p.setXYZ(i, Math.sin(a) * r, v * 0.62, Math.cos(a) * r);
      k.setHSL((0.88 + v * 0.72) % 1, 0.85, 0.72 + 0.09 * w);
      c.push(k.r, k.g, k.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    g.computeVertexNormals();
    return g.rotateX(H);
  });
  mesh(horn, mat('swHornM', () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.16, clearcoat: 1, iridescence: 0.8, iridescenceIOR: 1.5, emissive: '#ff9ad8', emissiveIntensity: 0.14 })), base);
  // flowers around its foot
  const cols = ['#ff9cc4', '#fff3f8', '#b9a0ff', '#8fdcff', '#ffd27a'];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    const f = group(base, parts, [Math.sin(a) * 0.115, Math.cos(a) * 0.115, 0.03], [0, 0, 0], i % 2 ? 0.8 : 1);
    for (let j = 0; j < 5; j++) mesh(ball(), gloss(cols[i % 5], 0.45), f, [Math.sin((j / 5) * TAU) * 0.034, Math.cos((j / 5) * TAU) * 0.034, 0.01], [0, 0, 0], [0.026, 0.026, 0.013]);
    mesh(ball(), gloss('#ffcf3a', 0.4), f, [0, 0, 0.02], [0, 0, 0], [0.018, 0.018, 0.014]);
    pack(f);
  }
  const tip = glowSprite('#ffd9f4', 0.4, 0.7);
  tip.position.z = 0.62;
  base.add(tip);
  const dust = drift(cat.anchors.headTop, parts, { map: starDot(), colors: ['#ffb8e4', '#c9b4ff', '#fff3a8'], n: 14, inner: 0.1, radius: 0.55, height: 0.75, size: 0.075, speed: 0.2, swirl: 0.7, sway: 0.05, spin: 0.7 });
  return (t) => {
    dust(t);
    tip.material.opacity = 0.45 + 0.35 * Math.sin(t * 2.6);
  };
};

const littleUfo: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.headTop, parts, [0, 0.62, 0.02]);
  const ship = group(g, parts);
  const hull = mat('swHull', () => new THREE.MeshStandardMaterial({ color: '#cfd6ea', metalness: 0.85, roughness: 0.24, envMapIntensity: 1.5 }));
  mesh(turned('swSaucer', [[0.001, -0.085], [0.17, -0.08], [0.33, -0.03], [0.445, 0.012], [0.33, 0.055], [0.2, 0.09], [0.001, 0.1]], 56), hull, ship);
  mesh(once('swSaucerRim', () => new THREE.TorusGeometry(0.43, 0.022, 12, 64).rotateX(H)), gloss('#8b5cf0', 0.2), ship, [0, 0.012, 0]);
  mesh(once('swDome', () => new THREE.SphereGeometry(0.2, 32, 18, 0, TAU, 0, H)), new THREE.MeshPhysicalMaterial({ color: '#a8f4ff', transparent: true, opacity: 0.42, roughness: 0.03, clearcoat: 1, depthWrite: false }), ship, [0, 0.085, 0]);
  // its pilot: a small round mouse from far away
  const pilot = group(ship, parts, [0, 0.1, 0]);
  const fur = gloss('#7be08f', 0.45);
  mesh(ball(), fur, pilot, [0, 0.055, 0], [0, 0, 0], [0.085, 0.08, 0.08]);
  for (const s of [1, -1]) {
    mesh(ball(), fur, pilot, [0.07 * s, 0.13, 0], [0, 0, 0], [0.036, 0.036, 0.014]);
    mesh(ball(), gloss('#ffb3d0', 0.5), pilot, [0.07 * s, 0.13, 0.008], [0, 0, 0], [0.022, 0.022, 0.012]);
    mesh(ball(), gloss('#1a1030', 0.1), pilot, [0.032 * s, 0.07, 0.068], [0, 0, 0], [0.018, 0.026, 0.014]);
  }
  mesh(ball(), gloss('#ff7fae', 0.3), pilot, [0, 0.043, 0.08], [0, 0, 0], [0.011, 0.009, 0.009]);
  pack(pilot);
  const lamps = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * TAU;
    const m = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff', emissiveIntensity: 1, roughness: 0.3 });
    mesh(ball(), m, ship, [Math.sin(a) * 0.335, 0.058, Math.cos(a) * 0.335], [0, 0, 0], [0.026, 0.018, 0.026]);
    return m;
  });
  // the beam: does he want to be taken?
  const beam = mesh(once('swBeam', () => {
    const c = new THREE.CylinderGeometry(0.16, 0.66, 0.92, 40, 1, true).translate(0, -0.46, 0);
    return c;
  }), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform float uT; void main(){ float r = 0.55 + 0.45 * sin(vUv.y * 34.0 + uT * 7.0); gl_FragColor = vec4(vec3(0.45, 1.0, 0.75), vUv.y * vUv.y * 0.42 * (0.6 + 0.4 * r)); }',
  }), g, [0, -0.07, 0]);
  beam.castShadow = beam.receiveShadow = false;
  const up = embers(g, parts, { color: '#7dffc0', hot: '#ffffff', n: 12, radius: 0.36, height: 0.6, size: 0.024, speed: 0.4, swirl: 0.5 });
  parts[parts.length - 1].position.y = -0.7;
  return (t) => {
    up(t);
    ship.rotation.y = t * 0.9;
    ship.rotation.z = Math.sin(t * 1.4) * 0.07;
    ship.rotation.x = Math.cos(t * 1.1) * 0.05;
    g.position.y = 0.62 + Math.sin(t * 1.7) * 0.03;
    pilot.rotation.y = -t * 0.9 + Math.sin(t * 0.6) * 0.5;
    lamps.forEach((m, i) => m.emissive.setHSL((i / 10 + t * 0.25) % 1, 1, 0.55));
    (beam.material as THREE.ShaderMaterial).uniforms.uT.value = t;
  };
};

/* ---------------- on his face ---------------- */

const starGlasses: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.face, parts, [0, 0, 0.1]);
  const frame = gloss('#ffc62e', 0.16, { emissive: new THREE.Color('#7a4a00'), emissiveIntensity: 0.2 });
  const lens = mat('swLens', () => new THREE.MeshPhysicalMaterial({ color: '#ff8a2a', transparent: true, opacity: 0.42, roughness: 0.04, clearcoat: 1, depthWrite: false }));
  const pts = (R: number) => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      const q = i % 2 ? R * 0.62 : R;
      if (i) s.lineTo(Math.sin(a) * q, Math.cos(a) * q);
      else s.moveTo(0, q);
    }
    s.closePath();
    return s;
  };
  for (const s of [1, -1]) {
    mesh(once('swStarFrame', () => {
      const o = pts(0.32);
      o.holes.push(new THREE.Path(pts(0.235).getPoints()));
      return cutout(o, 0.03, 0.014, 4, 3);
    }), frame, g, [0.262 * s, 0, 0], [0, 0.18 * s, 0]);
    mesh(once('swStarLens', () => new THREE.ShapeGeometry(pts(0.25))), lens, g, [0.262 * s, 0, 0.012], [0, 0.18 * s, 0]);
    mesh(once('swTemple' + s, () => tube([V(0.52 * s, 0.09, -0.06), V(0.66 * s, 0.08, -0.26), V(0.7 * s, 0.03, -0.56)], 0.018, 20, 8)), frame, g);
  }
  mesh(once('swBridge', () => new THREE.TorusGeometry(0.05, 0.016, 8, 16, Math.PI)), frame, g, [0, 0.05, 0.02]);
  const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: starDot(), color: '#ffffff', transparent: true, depthWrite: false }));
  spark.position.set(0.44, 0.22, 0.06);
  g.add(spark);
  return (t) => {
    const k = t % 2.8;
    spark.scale.setScalar(0.001 + (k < 0.6 ? Math.sin((k / 0.6) * Math.PI) : 0) * 0.3);
    spark.material.rotation = k * 1.4;
  };
};

const grandMoustache: AccessoryBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  const g = group(head, parts, [0, 0.225, 0.612], [0.06, 0, 0]);
  const hair = gloss('#8a4a22', 0.42);
  const dark = gloss('#5e2f14', 0.5);
  for (const s of [1, -1]) {
    // it curls up at the ends, as a grand moustache should
    const path = (d: number) => [V(0.005 * s, -0.005 + d * 0.4, 0.02), V(0.1 * s, -0.036 + d, 0.034), V(0.21 * s, -0.052 + d, -0.012), V(0.31 * s, 0.0 + d * 0.6, -0.085), V(0.325 * s, 0.075, -0.115), V(0.262 * s, 0.098, -0.09), V(0.25 * s, 0.055, -0.07)];
    mesh(once('swMou' + s, () => quill(path(0), 0.052, (u) => Math.sin(Math.min(1, u * 1.15 + 0.12) * Math.PI) ** 0.7 * (1 - u * 0.55) + 0.12, 70, 14)), hair, g);
    for (const [d, z] of [[0.024, 0.032], [-0.018, 0.034]]) mesh(once(`swMouL${s}${d}`, () => quill(path(d).map((p) => p.add(V(0, 0, z))), 0.009, (u) => Math.sin(Math.min(1, u + 0.06) * Math.PI) ** 0.5, 60, 6)), dark, g);
  }
  pack(g);
  return (t) => {
    // very pleased with it
    const k = t % 4;
    g.rotation.z = k < 0.8 ? Math.sin((k / 0.8) * TAU * 2) * 0.05 : 0;
  };
};

const bubbleGum: AccessoryBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  const g = group(head, parts, [0, 0.165, 0.6]);
  const skin = new THREE.MeshPhysicalMaterial({ color: '#ff6fb0', roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.86, sheen: 0.6, sheenColor: new THREE.Color('#ffffff') });
  const b = mesh(once('swGum', () => new THREE.SphereGeometry(1, 34, 24)), skin, g);
  const shine = mesh(ball(), mat('swGumShine', () => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 })), g);
  const bits = drift(g, parts, { map: petalDot(), colors: ['#ff6fb0', '#ff9fd0', '#ff5aa0'], n: 14, inner: 0.05, radius: 0.34, height: 0.35, size: 0.08, speed: 0.9, swirl: 0.2, sway: 0.08, spin: 2 });
  const pop = parts[parts.length - 1];
  pop.position.set(0, -0.12, 0.2);
  return (t) => {
    // grows … grows … pop!
    const k = (t + 2.4) % 5.2;
    const R = k < 4.2 ? 0.035 + 0.215 * (1 - (1 - k / 4.2) ** 2) + Math.sin(t * 9) * 0.0035 : k < 4.28 ? 0.3 : 0.001;
    b.scale.set(R * 1.02, R, R * 1.04);
    b.position.z = R * 0.96;
    b.position.y = -R * 0.1;
    shine.position.set(-R * 0.42, R * 0.38, b.position.z + R * 0.76);
    shine.scale.set(R * 0.17, R * 0.1, R * 0.05);
    shine.rotation.z = 0.7;
    pop.visible = k > 4.24;
    if (pop.visible) bits(t);
  };
};

/* ---------------- around his neck ---------------- */

const flowerLei: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.neck, parts, [0, -0.06, 0.0], [0.24, 0, 0]);
  const cols = ['#ff5f8f', '#ffd23f', '#ffffff', '#ff8a3a', '#c06bff'];
  const petal = once('swLeiPetal', () => slab(8, 8, (u, v, side) => {
    const w = 0.046 * Math.sin(Math.min(1, 0.12 + v * 0.88) * Math.PI) ** 0.6;
    const x = (u * 2 - 1) * w;
    return V(x, 0.1 * v, 0.03 * Math.sin(v * 2.4) + x * x * 5 + (side ? 0.006 : -0.002));
  }));
  const N = 17;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU;
    const R = 0.43 + (i % 2) * 0.025;
    const f = group(g, parts, [Math.sin(a) * R, -0.05 * Math.cos(a) + (i % 2) * 0.025, Math.cos(a) * R], [0, 0, 0], 1.05);
    f.lookAt(f.position.x * 3, f.position.y + 0.5, f.position.z * 3);
    f.rotation.z += i;
    const c = gloss(cols[i % 5], 0.5);
    for (let j = 0; j < 5; j++) mesh(petal, c, f, [0, 0, 0], [0, 0, (j / 5) * TAU]);
    mesh(ball(), gloss('#ffe27a', 0.5), f, [0, 0, 0.026], [0, 0, 0], [0.02, 0.02, 0.028]);
    pack(f);
  }
  const leaf = matte('#3fa866', 0.7);
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * TAU;
    mesh(ball(), leaf, g, [Math.sin(a) * 0.42, -0.06 * Math.cos(a) - 0.03, Math.cos(a) * 0.42], [0, a, 0.7], [0.06, 0.012, 0.028]);
  }
  pack(g);
  return undefined;
};

const holidayCamera: AccessoryBuilder = (cat, parts) => {
  const body = group(cat.anchors.body, parts);
  const strap = matte('#c4472f', 0.7);
  const R = Array.from({ length: 34 }, (_, i) => -Math.PI + (i / 33) * TAU).map((a) => onBody(a, 0.985 - 0.33 * Math.max(0, Math.cos(a)) ** 1.6, 0.018));
  mesh(once('swCamStrap', () => tube(R, 0.017, 130, 7)), strap, body);
  const g = group(cat.anchors.body, parts, [0, 0.6, 0.63], [-0.2, 0, 0], 0.92);
  const red = gloss('#e94b4b', 0.25);
  mesh(once('swCam', () => {
    const s = new THREE.Shape();
    const w = 0.2;
    const h = 0.12;
    const r = 0.04;
    s.moveTo(-w + r, -h);
    s.lineTo(w - r, -h);
    s.quadraticCurveTo(w, -h, w, -h + r);
    s.lineTo(w, h - r);
    s.quadraticCurveTo(w, h, w - r, h);
    s.lineTo(-w + r, h);
    s.quadraticCurveTo(-w, h, -w, h - r);
    s.lineTo(-w, -h + r);
    s.quadraticCurveTo(-w, -h, -w + r, -h);
    return cutout(s, 0.1, 0.016, 6, 3).translate(0, 0, -0.05);
  }), red, g);
  mesh(once('swCamBand', () => new THREE.BoxGeometry(0.436, 0.1, 0.142)), gloss('#fff4e4', 0.4), g, [0, -0.01, 0.0]);
  mesh(once('swCamLens', () => lathe([[0.001, 0], [0.1, 0], [0.105, 0.02], [0.105, 0.075], [0.09, 0.09], [0.076, 0.09], [0.07, 0.06], [0.001, 0.05]], 40).rotateX(H)), gloss('#2b2440', 0.2), g, [-0.02, -0.01, 0.06]);
  mesh(ball(), gloss('#6fd3ff', 0.03, { emissive: new THREE.Color('#1c6fb8'), emissiveIntensity: 0.4 }), g, [-0.02, -0.01, 0.112], [0, 0, 0], [0.066, 0.066, 0.022]);
  mesh(once('swCamRing', () => new THREE.TorusGeometry(0.098, 0.01, 10, 40)), gold(), g, [-0.02, -0.01, 0.135]);
  mesh(once('swCamTop', () => new THREE.CylinderGeometry(0.032, 0.036, 0.05, 20)), gold(), g, [0.13, 0.15, 0]);
  mesh(once('swCamView', () => new THREE.BoxGeometry(0.1, 0.05, 0.08)), gloss('#2b2440', 0.3), g, [-0.02, 0.155, 0]);
  pack(g);
  const flash = new THREE.MeshStandardMaterial({ color: '#fffbe8', emissive: '#fff3b8', emissiveIntensity: 0.2, roughness: 0.2 });
  mesh(once('swCamFlash', () => new THREE.BoxGeometry(0.07, 0.05, 0.02)), flash, g, [-0.13, 0.075, 0.075]);
  const burst = glowSprite('#ffffff', 0.9, 0);
  burst.position.set(-0.13, 0.075, 0.14);
  g.add(burst);
  return (t) => {
    // smile!
    const k = t % 4.6;
    const f = k < 0.22 ? 1 - k / 0.22 : 0;
    flash.emissiveIntensity = 0.2 + f * 5;
    burst.material.opacity = f * 0.95;
    g.rotation.z = Math.sin(t * 1.6) * 0.03;
  };
};

const firstPlace: AccessoryBuilder = (cat, parts) => {
  const body = group(cat.anchors.body, parts);
  const stripes = mat('swRibbon', () => new THREE.MeshStandardMaterial({
    map: make('swRibbonT', 64, (g, s) => {
      ['#2f6df0', '#2f6df0', '#ffffff', '#f0304a', '#f0304a', '#ffffff', '#2f6df0', '#2f6df0'].forEach((c, i) => {
        g.fillStyle = c;
        g.fillRect(0, (i * s) / 8, s, s / 8 + 1);
      });
    }),
    roughness: 0.6, side: THREE.DoubleSide,
  }));
  for (const s of [1, -1])
    mesh(once('swMedalR' + s, () => slab(26, 4, (u, v, side) => {
      const a = (1 - u) * 2.5 * s;
      const y = 0.99 - 0.36 * u ** 1.5;
      const p = onBody(a, y + (v - 0.5) * 0.075 * (1 - 0.3 * u), 0.016 + (side ? 0.01 : 0));
      return p;
    })), stripes, body);
  const at = onBody(0, 0.5, 0.05);
  const m = group(cat.anchors.body, parts, [at.x, at.y + 0.02, at.z], [-0.12, 0, 0]);
  mesh(once('swMedal', () => lathe([[0.001, -0.02], [0.125, -0.02], [0.14, 0], [0.125, 0.02], [0.112, 0.02], [0.105, 0.01], [0.001, 0.01]], 48).rotateX(H)), gold(), m);
  mesh(starGeo('swMedalS', 0.075, 0.033, 0.01, 0.007), gloss('#fff3c4', 0.2, { emissive: new THREE.Color('#ffb52e'), emissiveIntensity: 0.4 }), m, [0, 0, 0.012]);
  mesh(once('swMedalEye', () => new THREE.TorusGeometry(0.03, 0.01, 8, 18)), gold(), m, [0, 0.155, 0]);
  for (let i = 0; i < 24; i++) mesh(ball(), gold(), m, [Math.sin((i / 24) * TAU) * 0.13, Math.cos((i / 24) * TAU) * 0.13, 0.016], [0, 0, 0], [0.009, 0.009, 0.009]);
  pack(m);
  return (t) => {
    m.rotation.y = Math.sin(t * 1.3) * 0.22;
  };
};

/* ---------------- on his back ---------------- */

const snailShell: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.back, parts, [0, 0.16, -0.16], [0, H, 0], 1.14);
  // a tube that winds inwards and gets thinner
  const N = 220;
  const M = 22;
  const geo = once('swShell', () => {
    const pos: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    const k = new THREE.Color();
    const turns = 2.6;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const a = u * turns * TAU - 0.9;
      const R = 0.36 * (1 - u) ** 1.25 + 0.012;
      const r = 0.235 * (1 - u) ** 1.12 + 0.018;
      const c = V(Math.cos(a) * R, Math.sin(a) * R, 0.09 * u);
      const out = V(Math.cos(a), Math.sin(a), 0);
      for (let j = 0; j <= M; j++) {
        const b = (j / M) * TAU;
        const rib = 1 + 0.035 * Math.max(0, Math.cos(u * 150)) ** 4;
        const p = c.clone().addScaledVector(out, Math.cos(b) * r * rib).add(V(0, 0, Math.sin(b) * r * 1.02 * rib));
        pos.push(p.x, p.y, p.z);
        const band = 0.5 + 0.5 * Math.sin(b * 2 + 0.6);
        k.set('#ff9a5a').lerp(new THREE.Color('#ffe3b0'), band * 0.85).lerp(new THREE.Color('#e0528a'), u * 0.75);
        col.push(k.r, k.g, k.b);
        if (i < N && j < M) {
          const q = i * (M + 1) + j;
          idx.push(q, q + M + 1, q + 1, q + 1, q + M + 1, q + M + 2);
        }
      }
    }
    const s = new THREE.BufferGeometry();
    s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    s.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    s.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
    s.setIndex(idx);
    s.computeVertexNormals();
    return s;
  });
  const shell = mat('swShellM', () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1, iridescence: 0.5, iridescenceIOR: 1.5, side: THREE.DoubleSide }));
  mesh(geo, shell, g, [0, 0.06, 0.0]);
  mesh(geo, shell, g, [0, 0.06, -0.001], [0, 0, 0], [1, 1, -1]);
  mesh(once('swShellBelt', () => tube(Array.from({ length: 40 }, (_, i) => onBody((i / 40) * TAU, 0.62, 0.014)), 0.026, 120, 8, true)), matte('#b5653a', 0.6), group(cat.anchors.body, parts));
  return (t) => {
    g.rotation.z = Math.sin(t * 1.2) * 0.02;
  };
};

const ukulele: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.back, parts, [0.02, 0.1, -0.24], [0.06, Math.PI, 0.62]);
  const wood = mat('swWood', () => new THREE.MeshPhysicalMaterial({
    map: make('swWoodT', 256, (c, s) => {
      c.fillStyle = '#d88b45';
      c.fillRect(0, 0, s, s);
      const r = dice(8);
      for (let i = 0; i < 90; i++) {
        c.strokeStyle = r() < 0.5 ? 'rgba(130,65,20,.25)' : 'rgba(255,215,150,.25)';
        c.lineWidth = 1 + r() * 3;
        c.beginPath();
        const y = r() * s;
        c.moveTo(0, y);
        c.bezierCurveTo(s * 0.3, y + 12 * r(), s * 0.6, y - 12 * r(), s, y);
        c.stroke();
      }
    }), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12,
  }));
  const body = once('swUke', () => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.34);
    s.bezierCurveTo(0.3, -0.35, 0.3, -0.02, 0.16, 0.0);
    s.bezierCurveTo(0.1, 0.02, 0.22, 0.06, 0.2, 0.18);
    s.bezierCurveTo(0.18, 0.3, 0.06, 0.29, 0, 0.29);
    s.bezierCurveTo(-0.06, 0.29, -0.18, 0.3, -0.2, 0.18);
    s.bezierCurveTo(-0.22, 0.06, -0.1, 0.02, -0.16, 0);
    s.bezierCurveTo(-0.3, -0.02, -0.3, -0.35, 0, -0.34);
    return uvs(cutout(s, 0.11, 0.02, 14, 4), 1.4, 1.4, 0.5, 0.5);
  });
  mesh(body, wood, g);
  const dark = gloss('#5a2f16', 0.35);
  mesh(once('swUkeHole', () => new THREE.CylinderGeometry(0.072, 0.072, 0.012, 30).rotateX(H)), matte('#2a130a', 1), g, [0, 0.06, 0.13]);
  mesh(once('swUkeRos', () => new THREE.TorusGeometry(0.082, 0.011, 8, 36)), gloss('#fff0cf', 0.4), g, [0, 0.06, 0.133]);
  mesh(once('swUkeNeck', () => new THREE.BoxGeometry(0.075, 0.62, 0.04)), dark, g, [0, 0.54, 0.125]);
  mesh(once('swUkeHead', () => new THREE.BoxGeometry(0.125, 0.19, 0.035)), wood, g, [0, 0.93, 0.115], [-0.12, 0, 0]);
  mesh(once('swUkeBridge', () => new THREE.BoxGeometry(0.15, 0.03, 0.03)), dark, g, [0, -0.15, 0.14]);
  for (let i = 0; i < 7; i++) mesh(once('swFret', () => new THREE.BoxGeometry(0.077, 0.007, 0.01)), gold(), g, [0, 0.32 + i * 0.078, 0.148]);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.017;
    mesh(once('swString' + i, () => tube([V(x * 1.6, -0.15, 0.158), V(x, 0.3, 0.156), V(x, 0.85, 0.15)], 0.0028, 6, 4)), gloss('#ffffff', 0.3), g);
    mesh(ball(), gold(), g, [(i % 2 ? 1 : -1) * 0.082, 0.885 + (i > 1 ? 0.075 : 0), 0.115], [0, 0, 0], [0.026, 0.018, 0.018]);
  }
  pack(g);
  const body2 = group(cat.anchors.body, parts);
  mesh(once('swUkeStrap', () => tube(Array.from({ length: 40 }, (_, i) => (i / 40) * TAU).map((a) => onBody(a, 0.66 + 0.26 * Math.sin(a + 0.2), 0.02)), 0.022, 130, 8, true)), matte('#ff6b94', 0.7), body2);
  return undefined;
};

/* ---------------- on his paws ---------------- */

const bunnySlippers: AccessoryBuilder = (cat, parts) => {
  const fluff = matte('#fff4f7', 0.95);
  const pink = matte('#ffb3cb', 0.85);
  const ears: THREE.Group[] = [];
  const slipper = (g: THREE.Group, side: number) => {
    mesh(ball(), fluff, g, [0, -0.7, 0.065], [0, 0, 0], [0.172, 0.12, 0.215]);
    mesh(once('swSole', () => new THREE.CylinderGeometry(1, 1, 1, 30)), pink, g, [0, -0.795, 0.06], [0, 0, 0], [0.165, 0.03, 0.21]);
    for (const s of [1, -1]) mesh(ball(), gloss('#2a1a3a', 0.15), g, [0.06 * s, -0.668, 0.248], [0, 0, 0], [0.018, 0.024, 0.014]);
    mesh(ball(), gloss('#ff7fa6', 0.3), g, [0, -0.705, 0.276], [0, 0, 0], [0.02, 0.015, 0.014]);
    for (const s of [1, -1]) mesh(ball(), pink, g, [0.1 * s, -0.712, 0.228], [0, 0, 0], [0.024, 0.016, 0.012]);
    void side;
  };
  frontLegs(cat, parts, (g, side) => slipper(g, side));
  for (const [a, side] of [[cat.anchors.legFL, 1], [cat.anchors.legFR, -1]] as const) {
    mesh(once('swSlipFur', () => furGeo(Array.from({ length: 18 }, (_, i) => V(Math.sin((i / 18) * TAU) * 0.128, -0.585, Math.cos((i / 18) * TAU) * 0.128)), 0.042, { n: 220, len: 0.045, closed: true, seed: 5 })), furMat('swSlip', '#fff4f7'), group(a, parts));
    for (const s of [1, -1]) {
      const e = group(a, parts, [0.062 * s, -0.6, 0.12], [-0.5, 0, -0.22 * s]);
      mesh(ball(), fluff, e, [0, 0.1, 0], [0, 0, 0], [0.036, 0.115, 0.022]);
      mesh(ball(), pink, e, [0, 0.1, 0.012], [0, 0, 0], [0.02, 0.085, 0.016]);
      e.userData = { s, side };
      ears.push(e);
    }
  }
  hindParts(cat, parts, null, fluff);
  return (t) => {
    for (const e of ears) {
      const { s, side } = e.userData;
      e.rotation.x = -0.5 + Math.sin(t * 2.3 + side) * 0.07;
      // one of them droops now and then
      const k = (t + side) % 5;
      e.rotation.z = -0.22 * s - (s === side && k < 1 ? Math.sin(k * Math.PI) * 0.7 * s : 0);
    }
  };
};

/* ---------------- on his tail ---------------- */

const tailRocket: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.tailGroup, parts);
  const r = group(g, parts, [0, 0, 0.02]);
  mesh(once('swRocket', () => lathe(new THREE.SplineCurve([[0.085, -0.16], [0.125, -0.06], [0.135, 0.07], [0.1, 0.22], [0.001, 0.35]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(28).map((p) => [Math.max(0.001, p.x), p.y]), 36).rotateX(-H)), gloss('#fff7fb', 0.2), r);
  mesh(once('swRocketNose', () => lathe(new THREE.SplineCurve([[0.106, 0.205], [0.085, 0.262], [0.05, 0.312], [0.001, 0.36]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(14).map((p) => [Math.max(0.001, p.x + 0.004), p.y]), 36).rotateX(-H)), gloss('#ff4f6e', 0.2), r);
  mesh(once('swRocketBand', () => new THREE.TorusGeometry(0.133, 0.014, 10, 40)), gloss('#ff4f6e', 0.2), r, [0, 0, 0.03]);
  mesh(once('swRocketBell', () => lathe([[0.06, -0.15], [0.075, -0.19], [0.1, -0.235], [0.09, -0.235], [0.05, -0.17]], 28).rotateX(-H)), gloss('#4a4568', 0.35), r);
  for (let i = 0; i < 4; i++) {
    const f = mesh(once('swRocketFin', () => {
      const s = new THREE.Shape();
      s.moveTo(0, 0.05);
      s.quadraticCurveTo(0.14, 0.02, 0.16, -0.15);
      s.quadraticCurveTo(0.07, -0.08, 0, -0.08);
      s.closePath();
      return cutout(s, 0.014, 0.01, 8, 2).rotateX(-H);
    }), gloss('#ff4f6e', 0.25), r, [0, 0, 0]);
    const a = (i / 4) * TAU + 0.4;
    f.position.set(Math.cos(a) * 0.115, Math.sin(a) * 0.115, 0.06);
    f.rotation.z = a;
  }
  mesh(ball(), gold(), r, [0, 0.118, -0.1], [0.4, 0, 0], [0.05, 0.03, 0.05]);
  mesh(ball(), gloss('#6fd3ff', 0.05, { emissive: new THREE.Color('#1f86d8'), emissiveIntensity: 0.5 }), r, [0, 0.13, -0.1], [0.4, 0, 0], [0.036, 0.025, 0.036]);
  pack(r);
  // its nose points towards him: the fire comes out at the end of his tail
  const fire = (key: string, c: string, k: number) => mesh(turned(key, [[0.001, 0], [0.055 * k, 0.03], [0.062 * k, 0.09], [0.03 * k, 0.19], [0.001, 0.3 * k]], 20, 20), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.88, depthWrite: false }), g, [0, 0, 0.24], [H, 0, 0]);
  const flames = [fire('swFireA', '#ff8a2a', 1), fire('swFireB', '#ffe27a', 0.62)];
  for (const f of flames) f.castShadow = false;
  const puffs = drift(g, parts, { map: bubbleDot(), colors: ['#ffffff', '#ffe9c8', '#ffd9d0'], n: 8, inner: 0.02, radius: 0.12, height: 0.4, size: 0.09, speed: 0.6, swirl: 0.3, sway: 0.03, spin: 0.4 });
  parts[parts.length - 1].position.set(0, 0, 0.34);
  return (t) => {
    onTail(cat, g, 1);
    puffs(t);
    flames.forEach((f, i) => f.scale.set(1 + Math.sin(t * 31 + i) * 0.1, 0.85 + Math.sin(t * 23 + i * 2) * 0.22, 1 + Math.cos(t * 27 + i) * 0.1));
  };
};

export const SHOPWEAR: Partial<Record<AccessoryId, AccessoryBuilder>> = {
  sunHat, cactusHat, headphones, unicornHorn, littleUfo, starGlasses, grandMoustache, bubbleGum, flowerLei, holidayCamera, firstPlace, snailShell, ukulele, bunnySlippers, tailRocket,
};
