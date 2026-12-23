/** Frost Prince: a cloak of northern lights, a crown of living ice and soft white fur. */
import * as THREE from 'three';
import { addRim } from '../../three/builder';
import { H, V, crystalGeo, cuff, cutout, dice, drift, floorLight, frontLegs, furGeo, furMat, group, hindParts, lathe, mat, silver, uvs, type SkinBuilder } from '../dress';
import { bodyShell, drape, embers, faceOut, glowSprite, headYP, lit, mesh, onHead, once, pack, tube } from '../parts';
import { flakeDot, flakeFloor, frostCloak, frostVelvet } from './fabrics';

const ice = () =>
  mat('fpIce', () => {
    const m = new THREE.MeshPhysicalMaterial({ color: '#a9e2ff', roughness: 0.06, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, emissive: '#2f8fe8', emissiveIntensity: 0.32, transparent: true, opacity: 0.86, flatShading: true, envMapIntensity: 1.7 });
    addRim(m, 0.9, new THREE.Color('#e9fbff'));
    return m;
  });
const deepIce = () => mat('fpDeep', () => new THREE.MeshPhysicalMaterial({ color: '#3f8fe6', roughness: 0.1, clearcoat: 1, emissive: '#1656c8', emissiveIntensity: 0.45, flatShading: true, envMapIntensity: 1.4 }));
const cloak = () => mat('fpCloak', () => new THREE.MeshPhysicalMaterial({ map: frostCloak(), emissiveMap: frostCloak(), emissive: '#ffffff', emissiveIntensity: 0.13, roughness: 0.62, sheen: 1, sheenColor: new THREE.Color('#9fd8ff'), sheenRoughness: 0.4, side: THREE.DoubleSide, vertexColors: true }));
const velvet = () => mat('fpVelvet', () => new THREE.MeshPhysicalMaterial({ map: frostVelvet(), roughness: 0.7, sheen: 1, sheenColor: new THREE.Color('#7fb2ff'), sheenRoughness: 0.45, side: THREE.DoubleSide }));
const fur = () => furMat('Frost', '#ffffff', '#cfeaff');
const frostGlow = () => mat('fpGlow', () => lit('#8fe4ff', 1.15));

/** a snow crystal of silver, one unit across, facing +z */
const flakeGeo = () =>
  once('fpFlake', () => {
    const s = new THREE.Shape();
    const pts: [number, number][] = [];
    const arm: [number, number][] = [[0.035, 0.1], [0.035, 0.2], [0.15, 0.28], [0.17, 0.24], [0.2, 0.25], [0.2, 0.335], [0.12, 0.33], [0.035, 0.285], [0.035, 0.36], [0.1, 0.41], [0.12, 0.38], [0.145, 0.39], [0.14, 0.45], [0.09, 0.45], [0.035, 0.425], [0.0, 0.5]];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const turn = (x: number, y: number) => pts.push([x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
      for (const [x, y] of arm) turn(x, y);
      for (const [x, y] of [...arm].reverse().slice(1)) turn(-x, y);
    }
    // each arm was drawn from right to left, so the outline runs round
    pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    return cutout(s, 0.02, 0.012, 2);
  });
function snowCrystal(parent: THREE.Object3D, p: [number, number, number], r: [number, number, number], size: number, m: THREE.Material = silver()) {
  const g = new THREE.Group();
  g.position.set(...p);
  g.rotation.set(...r);
  g.scale.setScalar(size);
  parent.add(g);
  mesh(flakeGeo(), m, g, [0, 0, 0], [0, 0, 0], [1, 1, 1]);
  mesh(once('fpFlakeGem', () => new THREE.OctahedronGeometry(0.1, 0).scale(1, 1, 0.7)), frostGlow(), g, [0, 0, 0.03]);
  return g;
}
/** a bunch of crystals that grows out of one spot (+y) */
function cluster(parent: THREE.Object3D, seed: number, n: number, size: number, wide: number) {
  const r = dice(seed);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r();
    const k = i === 0 ? 1 : 0.42 + r() * 0.42;
    const lean = i === 0 ? 0.05 : wide * (0.6 + r() * 0.6);
    const m = mesh(crystalGeo(), i % 3 === 1 ? deepIce() : ice(), parent, [Math.sin(a) * size * 0.12 * (i ? 1 : 0), 0, Math.cos(a) * size * 0.12 * (i ? 1 : 0)]);
    m.rotation.set(Math.cos(a) * lean, r() * 3, -Math.sin(a) * lean);
    m.scale.set(size * 0.15 * (0.7 + k * 0.4), size * k, size * 0.15 * (0.7 + k * 0.4));
  }
}

export const frostPrince: SkinBuilder = (cat, parts) => {
  /* ---- the crown ---- */
  const head = onHead(cat, parts);
  const low = (a: number) => 0.86 - 0.3 * (1 - Math.cos(a)) * 0.5;
  const band = (dp: number, off: number, r: number) => tube(Array.from({ length: 64 }, (_, i) => (i / 64) * Math.PI * 2).map((a) => headYP(a, low(a) + dp, off)), r, 130, 8, true);
  mesh(once('fpBand', () => band(0.0, 0.03, 0.026)), silver(), head);
  mesh(once('fpBand2', () => band(0.13, 0.036, 0.014)), silver(), head);
  mesh(once('fpBandG', () => band(0.065, 0.026, 0.021)), frostGlow(), head);
  const spike = (a: number, h: number, r: number, m: THREE.Material, lean: number) => {
    const g = new THREE.Group();
    g.position.copy(headYP(a, low(a) + 0.07, 0.01));
    // out and up: each crystal leans away from the middle
    g.quaternion.setFromUnitVectors(V(0, 1, 0), V(Math.sin(a) * lean, 1, Math.cos(a) * lean).normalize());
    head.add(g);
    mesh(crystalGeo(), m, g, [0, 0, 0], [0, a, 0], [r, h, r]);
    g.updateMatrix();
    const c = g.children[0] as THREE.Mesh;
    c.updateMatrix();
    c.applyMatrix4(g.matrix);
    head.add(c);
    head.remove(g);
  };
  const N = 18;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const front = (Math.cos(a) + 1) / 2;
    const big = i % 2 === 0;
    spike(a, (big ? 0.27 : 0.16) + front ** 3 * (big ? 0.2 : 0.12), big ? 0.056 : 0.042, big ? ice() : deepIce(), 0.5);
  }
  // little shards at the foot of the big ones
  for (let i = 0; i < 24; i++) spike(((i + 0.5) / 24) * Math.PI * 2, 0.1, 0.026, ice(), 0.8);
  pack(head);
  const badge = snowCrystal(head, [0, 0, 0], [0, 0, 0], 0.34);
  faceOut(badge, 0, 0.93, 0.115);
  const star = glowSprite('#8fe0ff', 0.7, 0.4);
  star.position.copy(headYP(0, 0.93, 0.2));
  head.add(star);

  // frost on the tips of the ears, and a drop of ice
  for (const [e, s] of [[cat.anchors.earL, 1], [cat.anchors.earR, -1]] as const) {
    const g = group(e, parts);
    mesh(once('fpEar', () => new THREE.ConeGeometry(0.128, 0.25, 7, 1).scale(1, 1, 0.56)), ice(), g, [0, 0.297, 0]);
    mesh(once('fpEarR', () => new THREE.TorusGeometry(0.125, 0.0115, 6, 26).rotateX(H).scale(1, 1, 0.56)), silver(), g, [0, 0.172, 0]);
    mesh(once('fpDrop', () => lathe([[0.001, -0.16], [0.032, -0.11], [0.02, -0.03], [0.001, 0]], 6)), ice(), g, [0.13 * s, 0.05, 0.05]);
    mesh(once('fpDropR', () => new THREE.TorusGeometry(0.022, 0.006, 6, 14)), silver(), g, [0.13 * s, 0.065, 0.05]);
    pack(g);
  }

  /* ---- cloak and fur ---- */
  const back = group(cat.anchors.neck, parts, [0, 0, -0.02]);
  const d = drape({ arc: 4.3, path: [[0.36, 0.02], [0.58, -0.14], [0.8, -0.42], [0.92, -0.68], [1.08, -0.86], [1.3, -0.905]], folds: 9, amp: 0.085 });
  mesh(d.geo, cloak(), back);
  mesh(furGeo(d.hem, 0.05, { n: 620, len: 0.055, flat: 0.8, seed: 3 }), fur(), back);
  for (const [k, e] of [d.left, d.right].entries()) mesh(furGeo(e, 0.044, { n: 190, len: 0.05, seed: 9 + k }), fur(), back);
  pack(back);
  const collar = group(cat.anchors.neck, parts, [0, -0.01, 0.02], [0.2, 0, 0]);
  const ringAt = (R: number, y: number, squash = 1) => Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2).map((a) => V(Math.sin(a) * R, y + 0.03 * Math.cos(a * 2), Math.cos(a) * R * squash));
  mesh(once('fpRuff', () => furGeo(ringAt(0.46, -0.02, 0.98), 0.115, { n: 760, len: 0.1, closed: true, flat: 0.85, seed: 21 })), fur(), collar);
  // the clasp: two snow crystals and a chain of drops
  const claspG = group(cat.anchors.neck, parts, [0, -0.12, 0.6], [-0.08, 0, 0]);
  const gemMid = snowCrystal(claspG, [0, 0, 0.02], [0, 0, 0], 0.27);
  for (const s of [1, -1]) {
    mesh(once('fpChain' + s, () => tube([V(0.06 * s, 0, 0), V(0.17 * s, -0.045, -0.01), V(0.29 * s, 0.015, -0.1)], 0.011, 18, 6)), silver(), claspG);
    for (let i = 0; i < 3; i++) mesh(once('fpBead', () => lathe([[0.001, -0.075], [0.017, -0.05], [0.011, -0.012], [0.001, 0]], 6)), ice(), claspG, [(0.1 + i * 0.07) * s, -0.03 - 0.012 * Math.sin(i * 1.4), -0.005 - i * 0.03]);
  }

  /* ---- coat ---- */
  const coat = once('fpCoat', () => uvs(lathe([[0.7, 0.0], [0.73, 0.1], [0.72, 0.3], [0.672, 0.5], [0.585, 0.72], [0.465, 0.9], [0.38, 0.97]], 48), 4, 1.5));
  parts.push(mesh(coat, velvet(), cat.anchors.body));
  parts.push(bodyShell(cat, velvet(), 0.02, 0.99));
  const body = group(cat.anchors.body, parts);
  mesh(once('fpBelt', () => lathe([[0.715, 0.3], [0.748, 0.31], [0.748, 0.41], [0.7, 0.42]], 60)), mat('fpBeltM', () => new THREE.MeshPhysicalMaterial({ color: '#dfeaf8', roughness: 0.35, metalness: 0.4, clearcoat: 0.6 })), body);
  for (const y of [0.306, 0.415]) mesh(once('fpBeltE', () => new THREE.TorusGeometry(0.744, 0.012, 6, 60).rotateX(H)), silver(), body, [0, y, 0]);
  for (let i = 0; i < 14; i++) {
    const a = ((i + 0.5) / 14) * Math.PI * 2;
    mesh(once('fpBeltG', () => new THREE.OctahedronGeometry(0.032, 0).scale(0.8, 1.2, 0.6)), i % 2 ? ice() : deepIce(), body, [Math.sin(a) * 0.752, 0.36, Math.cos(a) * 0.752], [0, a, 0]);
  }
  mesh(furGeo(ringAt(0.72, 0.03), 0.05, { n: 420, len: 0.05, closed: true, flat: 0.7, seed: 5 }), fur(), body);
  pack(body);
  snowCrystal(body, [0, 0.36, 0.79], [0, 0, 0.26], 0.24);

  // shoulders from which the ice grows
  for (const s of [1, -1] as const) {
    const g = group(cat.anchors.neck, parts, [0.6 * s, -0.12, 0.08], [0.05, 0, -0.62 * s]);
    mesh(once('fpPauld', () => lathe([[0.215, -0.01], [0.225, 0.01], [0.19, 0.075], [0.11, 0.125], [0.001, 0.14]], 32)), silver(), g, [0, 0, 0], [0, 0, 0], [1, 1, 1.12]);
    mesh(once('fpPauldG', () => new THREE.TorusGeometry(0.2, 0.013, 6, 40).rotateX(H)), frostGlow(), g, [0, 0.055, 0], [0, 0, 0], [1, 1, 1.12]);
    cluster(g, 11 + s, 9, 0.46, 0.8);
    // fringe of icicles
    for (let i = 0; i < 9; i++) {
      const a = (i / 8 - 0.5) * 3 + H * s;
      mesh(once('fpIcicle', () => lathe([[0.001, -1], [0.55, -0.35], [1, 0]], 6)), ice(), g, [Math.sin(a) * 0.215, 0, Math.cos(a) * 0.24], [0, 0, 0], [0.02, 0.09 + 0.05 * (i % 2), 0.02]);
    }
    pack(g);
  }

  /* ---- legs ---- */
  frontLegs(cat, parts, (g) => {
    mesh(once('fpSleeve', () => uvs(cuff('fpSleeve0', [[0.11, 0.03], [0.15, -0.08], [0.158, -0.26], [0.15, -0.42]]).clone(), 1, 0.6)), velvet(), g);
    mesh(once('fpCuffFur', () => furGeo(ringAt(0.142, 0, 1), 0.046, { n: 150, len: 0.045, closed: true, seed: 4 })), fur(), g, [0, -0.42, 0]);
    mesh(cuff('fpGlove', [[0.128, -0.44], [0.138, -0.47], [0.14, -0.64], [0.12, -0.68]]), silver(), g);
    for (const y of [-0.5, -0.545, -0.59]) mesh(once('fpGloveR', () => new THREE.TorusGeometry(0.14, 0.0085, 6, 26).rotateX(H)), frostGlow(), g, [0, y, 0]);
    mesh(once('fpPaw', () => new THREE.SphereGeometry(0.14, 24, 14, 0, Math.PI * 2, 0, H * 1.05)), silver(), g, [0, -0.715, 0.05], [0.1, 0, 0], [1.02, 0.76, 1.27]);
    for (const x of [-0.068, 0, 0.068]) mesh(crystalGeo(), ice(), g, [x, -0.72, 0.17 - Math.abs(x) * 0.4], [1.75, 0, -x * 2.4], [0.024, 0.12, 0.024]);
  });
  const crest = once('fpFlakeS', () => flakeGeo().clone().scale(0.2, 0.2, 0.3));
  for (const l of [cat.anchors.legFL, cat.anchors.legFR]) parts.push(mesh(crest, silver(), l, [0, -0.2, 0.158]));
  hindParts(cat, parts, velvet(), null);
  for (const p of [cat.pawBL, cat.pawBR]) {
    const g = group(p, parts);
    // the paw is a stretched ball: keep the fur round
    g.scale.set(1 / 0.13, 1 / 0.085, 1 / 0.19);
    mesh(once('fpBoot', () => furGeo(Array.from({ length: 14 }, (_, i) => (i / 14) * Math.PI * 2).map((a) => V(Math.sin(a) * 0.115, 0.045, Math.cos(a) * 0.165 - 0.02)), 0.042, { n: 130, len: 0.04, closed: true, seed: 6 })), fur(), g);
    mesh(once('fpToe', () => new THREE.SphereGeometry(1, 20, 14)), silver(), g, [0, 0, 0.01], [0, 0, 0], [0.142, 0.09, 0.204]);
  }

  /* ---- a sceptre that floats beside him ---- */
  const staff = group(cat.root, parts, [0.98, 0.1, 0.5], [0, 0, -0.1]);
  const rod = new THREE.Group();
  staff.add(rod);
  mesh(once('fpRod', () => lathe([[0.001, 0], [0.03, 0.03], [0.022, 0.1], [0.022, 0.62], [0.034, 0.66], [0.022, 0.7], [0.022, 1.18], [0.045, 1.24], [0.03, 1.3], [0.001, 1.32]], 14)), silver(), rod);
  mesh(once('fpRodW', () => tube(Array.from({ length: 60 }, (_, i) => V(Math.cos(i * 0.5) * 0.029, 0.12 + i * 0.0175, Math.sin(i * 0.5) * 0.029)), 0.0075, 200, 5)), frostGlow(), rod);
  mesh(crystalGeo(), ice(), rod, [0, 0.04, 0], [Math.PI, 0, 0], [0.034, 0.17, 0.034]);
  for (const s of [1, -1]) for (const k of [0, 1]) mesh(crystalGeo(), k ? deepIce() : ice(), rod, [0.03 * s, 1.24, 0], [0, 0, (-0.75 - k * 0.65) * s], [0.028, 0.21 - k * 0.05, 0.028]);
  pack(rod);
  const big = snowCrystal(staff, [0, 1.6, 0], [0, 0, 0], 0.54, ice());
  const halo = glowSprite('#7fd6ff', 1.0, 0.5);
  halo.position.set(0, 1.6, 0);
  staff.add(halo);

  /* ---- ice that grows from the floor behind him ---- */
  const thron = group(cat.root, parts);
  for (const [a, h, sd] of [[1.95, 0.4, 3], [2.4, 0.78, 5], [2.85, 0.36, 8], [-2.85, 0.4, 9], [-2.4, 0.82, 12], [-1.95, 0.42, 15]] as const) {
    const g = new THREE.Group();
    g.position.set(Math.sin(a) * 1.38, 0, Math.cos(a) * 1.38);
    g.rotation.set(-0.16, a, 0, 'YXZ');
    thron.add(g);
    cluster(g, sd, 7, h, 0.5);
    g.updateMatrix();
    for (const m of [...g.children]) {
      m.applyMatrix4(g.matrix);
      thron.add(m);
    }
    thron.remove(g);
  }
  pack(thron);

  const ground = floorLight(cat, parts, flakeFloor(), '#d5f1ff', 3.0);
  const snow = drift(cat.root, parts, { map: flakeDot(), colors: ['#ffffff', '#dff4ff', '#b8e6ff'], n: 54, inner: 0.3, radius: 1.4, height: 2.7, size: 0.075, speed: -0.09, swirl: 0.25, sway: 0.1, spin: 1.6 });
  const rise = embers(cat.root, parts, { color: '#5fc8ff', hot: '#ffffff', n: 18, radius: 1.1, height: 1.8, size: 0.032, speed: 0.16, swirl: 0.9 });
  const glow = frostGlow() as THREE.MeshStandardMaterial;
  return (t) => {
    back.rotation.x = Math.sin(t * 1.15) * 0.018;
    back.rotation.z = Math.sin(t * 0.8) * 0.013;
    gemMid.rotation.z = Math.sin(t * 0.7) * 0.2;
    big.rotation.set(0, Math.sin(t * 0.8) * 0.7, t * 0.25);
    staff.position.y = 0.12 + Math.sin(t * 1.3) * 0.06;
    staff.rotation.z = -0.1 + Math.sin(t * 0.9) * 0.03;
    halo.material.opacity = 0.42 + Math.sin(t * 2.2) * 0.14;
    star.material.opacity = 0.32 + Math.sin(t * 2.2 + 1) * 0.12;
    glow.emissiveIntensity = 1.05 + Math.sin(t * 2.2) * 0.35;
    ground.rotation.z = t * 0.02;
    snow(t);
    rise(t);
  };
};
