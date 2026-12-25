/** The outfits from the shop: the garden gnome, the bumblebee, the rock star, the wind-up robot, the moon jelly and the phoenix. */
import * as THREE from 'three';
import type { SkinId } from '../../config/cosmetics';
import { H, V, centred, cuff, cutout, dice, drift, floorLight, frontLegs, furGeo, furMat, group, hindParts, lathe, mat, onBody, bodyR, uvs, type SkinBuilder } from '../dress';
import { beadGeo, bodyShell, embers, eyeSpace, glowDot, glowSprite, gold, headYP, lit, mesh, onHead, once, pack, quill, slab, tube } from '../parts';
import { drawStar, make } from '../textures';
import { bubbleDot, starDot } from './fabrics';

const TAU = Math.PI * 2;
const ball = beadGeo;
const gloss = (c: string, rough = 0.24, more: THREE.MeshPhysicalMaterialParameters = {}) => mat(`bq${c}${rough}${Object.keys(more).join('')}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, clearcoat: 0.9, clearcoatRoughness: 0.1, side: THREE.DoubleSide, ...more }));
const felt = (c: string, sheen = '#ffffff') => mat(`bqF${c}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.95, sheen: 0.8, sheenColor: new THREE.Color(sheen), sheenRoughness: 0.5, side: THREE.DoubleSide }));
const smoothProf = (prof: [number, number][], n = 30) => new THREE.SplineCurve(prof.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n).map((p) => [Math.max(0.0005, p.x), p.y] as [number, number]);
const circle = (R: number, y: number, n = 40, squash = 1) => Array.from({ length: n }, (_, i) => (i / n) * TAU).map((a) => V(Math.sin(a) * R, y, Math.cos(a) * R * squash));
/** a ring that lies on his body */
const belt = (key: string, y: number, r: number, off = 0.05) => once(key, () => tube(Array.from({ length: 48 }, (_, i) => onBody((i / 48) * TAU, y, off)), r, 150, 9, true));
/** cloth with a fine weave, and something drawn on top */
const woven = (key: string, base: string, draw?: (g: CanvasRenderingContext2D, s: number) => void, size = 1024) =>
  make(key, size, (g, s) => {
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    const r = dice(9);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,30,.06)';
      g.fillRect(r() * s, r() * s, 1 + r() * 5, 1.5);
    }
    draw?.(g, s);
  });
const wears = (key: string, tex: () => THREE.Texture, more: THREE.MeshPhysicalMaterialParameters = {}) => mat(key, () => new THREE.MeshPhysicalMaterial({ map: centred(key, tex), roughness: 0.8, side: THREE.DoubleSide, ...more }));

/* ================================================================== */
/* Garden gnome                                                         */
/* ================================================================== */

const gardenGnome: SkinBuilder = (cat, parts) => {
  const red = felt('#d92c34', '#ff9a8a');
  const coat = wears('bqGnomeCoat', () => woven('bqGnomeT', '#2b62b8', (g, s) => {
    // a seam down the middle, with stitches
    g.strokeStyle = 'rgba(10,25,70,.55)';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(s / 2, 0);
    g.lineTo(s / 2, s);
    g.stroke();
    g.strokeStyle = 'rgba(255,240,200,.85)';
    g.lineWidth = 4;
    g.setLineDash([12, 10]);
    for (const x of [s / 2 - 12, s / 2 + 12]) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, s);
      g.stroke();
    }
  }), { roughness: 0.92, sheen: 0.7, sheenColor: new THREE.Color('#8fb8ff'), sheenRoughness: 0.5 });
  parts.push(bodyShell(cat, coat, 0.03, 0.98));
  hindParts(cat, parts, felt('#6b4a2c'), gloss('#5a3218', 0.45));
  const body = group(cat.anchors.body, parts);
  mesh(belt('bqGnomeBelt', 0.4, 0.045, 0.028), gloss('#4a2a16', 0.4), body);
  const buckle = group(body, parts, [0, 0.4, bodyR(0.4) + 0.075], [-0.05, 0, 0]);
  mesh(once('bqBuckle', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.085, -0.07);
    s.lineTo(0.085, -0.07);
    s.lineTo(0.085, 0.07);
    s.lineTo(-0.085, 0.07);
    s.closePath();
    const h = new THREE.Path();
    h.moveTo(-0.05, -0.038);
    h.lineTo(-0.05, 0.038);
    h.lineTo(0.05, 0.038);
    h.lineTo(0.05, -0.038);
    h.closePath();
    s.holes.push(h);
    return cutout(s, 0.014, 0.012, 3, 3);
  }), gold(), buckle);
  mesh(once('bqPin', () => new THREE.CapsuleGeometry(0.01, 0.07, 4, 8).rotateZ(H)), gold(), buckle, [0.01, 0, 0.02]);
  mesh(belt('bqGnomeHem', 0.03, 0.034, 0.034), felt('#4f9a3d', '#c8f09a'), body);
  for (const y of [0.56, 0.7]) {
    const p = onBody(0, y, 0.055);
    mesh(ball(), gold(), body, [p.x, p.y, p.z], [0, 0, 0], [0.034, 0.034, 0.02]);
  }
  pack(body);
  frontLegs(cat, parts, (g) => {
    mesh(cuff('bqGnomeSl', [[0.135, 0.02], [0.142, -0.2], [0.152, -0.42]]), felt('#2b62b8', '#8fb8ff'), g);
    mesh(once('bqGnomeCuff', () => lathe([[0.15, -0.47], [0.166, -0.465], [0.168, -0.4], [0.152, -0.395]], 34)), felt('#4f9a3d', '#c8f09a'), g);
    mesh(ball(), gloss('#8a5a30', 0.6), g, [0, -0.71, 0.05], [0, 0, 0], [0.142, 0.108, 0.158]);
  });
  // the beard: wavy locks that hang from cheek to cheek
  const head = onHead(cat, parts);
  const beard = group(head, parts, [0, 0, 0]);
  const locks: [string, number][] = [['#fffaf0', 0], ['#efe4d2', 1]];
  for (const [c, k] of locks)
    mesh(once('bqBeard' + k, () => {
      const g = new THREE.BufferGeometry();
      const list: THREE.BufferGeometry[] = [];
      const n = 13;
      for (let i = 0; i < n; i++) {
        const u = ((i + (k ? 0.5 : 0)) / (n - (k ? 0 : 1))) * 2 - 1;
        const a = u * 1.02;
        const top = headYP(a, -0.42 + 0.3 * Math.abs(u) ** 1.6, -0.005);
        const len = (0.5 - 0.3 * Math.abs(u) ** 1.7) * (k ? 0.82 : 1);
        const sway = Math.sin(i * 2.3) * 0.03;
        const pts = [top, V(top.x * 1.03 + sway, top.y - len * 0.35, top.z + 0.055), V(top.x * 0.86 - sway, top.y - len * 0.72, top.z + 0.035), V(top.x * 0.66 + sway, top.y - len, top.z - 0.015)];
        list.push(quill(pts, 0.074, (q) => 0.62 + 0.62 * Math.sin(Math.min(1, q * 1.15) * Math.PI) - 0.55 * q ** 3, 22, 9));
      }
      const pos: number[] = [];
      const nor: number[] = [];
      const uv: number[] = [];
      const idx: number[] = [];
      for (const l of list) {
        l.computeVertexNormals();
        const o = pos.length / 3;
        pos.push(...(l.getAttribute('position').array as Float32Array));
        nor.push(...(l.getAttribute('normal').array as Float32Array));
        uv.push(...(l.getAttribute('uv').array as Float32Array));
        for (const x of Array.from(l.index!.array)) idx.push(x + o);
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      return g;
    }), felt(c), beard, [0, 0, k ? -0.03 : 0]);
  // a moustache on top of it
  for (const s of [1, -1]) mesh(once('bqGnomeM' + s, () => quill([V(0.01 * s, 0.21, 0.645), V(0.12 * s, 0.185, 0.655), V(0.24 * s, 0.17, 0.58), V(0.33 * s, 0.22, 0.5)], 0.055, (u) => 1.1 * Math.sin(Math.min(1, u + 0.2) * Math.PI) ** 0.6 + 0.1, 30, 10)), felt('#fffaf0'), beard);
  // the tall hat leans over
  const hat = group(cat.anchors.headTop, parts, [0, -0.13, -0.01], [-0.12, 0, 0]);
  mesh(once('bqGnomeHat', () => {
    const g = lathe(smoothProf([[0.47, 0], [0.42, 0.16], [0.3, 0.42], [0.17, 0.7], [0.07, 0.92], [0.001, 0.98]], 46), 56);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const v = y / 0.98;
      const fold = 1 + 0.045 * Math.sin(y * 26) * Math.sin(Math.min(1, v * 1.3) * Math.PI);
      p.setXYZ(i, p.getX(i) * fold + 0.26 * v ** 2.4, y - 0.06 * v ** 3, p.getZ(i) * fold - 0.05 * v ** 2);
    }
    g.computeVertexNormals();
    return g;
  }), red, hat);
  mesh(once('bqGnomeRim', () => lathe(smoothProf([[0.44, 0.03], [0.5, 0.005], [0.545, -0.045], [0.53, -0.065], [0.45, -0.03]], 18), 56)), red, hat);
  mesh(once('bqGnomeBand', () => lathe([[0.462, 0.035], [0.452, 0.085], [0.436, 0.12]], 56)), gloss('#6b4022', 0.5), hat);
  // a daisy and a feather behind the band
  const daisy = group(hat, parts, [Math.sin(0.62) * 0.47, 0.08, Math.cos(0.62) * 0.47], [0, 0.62, 0]);
  for (let i = 0; i < 9; i++) mesh(ball(), gloss('#ffffff', 0.5), daisy, [Math.sin((i / 9) * TAU) * 0.055, Math.cos((i / 9) * TAU) * 0.055, 0.008], [0, 0, (-i / 9) * TAU], [0.02, 0.036, 0.01]);
  mesh(ball(), gloss('#ffc62e', 0.5), daisy, [0, 0, 0.014], [0, 0, 0], [0.028, 0.028, 0.018]);
  const quilly = mesh(feather(), felt('#4f9a3d', '#c8f09a'), hat, [Math.sin(1.25) * 0.45, 0.06, Math.cos(1.25) * 0.45], [-0.2, 1.25, -0.35], [0.55, 0.42, 0.6]);
  quilly.rotation.order = 'YXZ';
  // a patch of garden beside him
  const yard = group(cat.root, parts, [0.78, 0, 0.42]);
  const stool = (x: number, z: number, k: number, r: number) => {
    const m = group(yard, parts, [x, 0, z], [0, 0, r], k);
    mesh(once('bqStem', () => lathe(smoothProf([[0.07, 0], [0.05, 0.08], [0.045, 0.2]]), 20)), gloss('#fff3e0', 0.6), m);
    mesh(once('bqCap', () => lathe(smoothProf([[0.05, 0.18], [0.155, 0.165], [0.165, 0.2], [0.12, 0.29], [0.001, 0.33]]), 32)), gloss('#e5343c', 0.22), m);
    for (const [a, y, s] of [[0.2, 0.26, 0.026], [1.5, 0.24, 0.022], [2.9, 0.27, 0.024], [4.3, 0.235, 0.027], [5.3, 0.29, 0.02]]) {
      const R = 0.158 * Math.sqrt(Math.max(0, 1 - ((y - 0.19) / 0.142) ** 2));
      mesh(ball(), gloss('#fffaf0', 0.5), m, [Math.sin(a) * R, y, Math.cos(a) * R], [0, 0, 0], [s, s, s]);
    }
    pack(m);
  };
  stool(0, 0, 1.15, 0.05);
  stool(0.2, 0.16, 0.7, -0.14);
  stool(-0.13, 0.2, 0.55, 0.2);
  // a fishing rod, and what he caught with it
  const rod = group(cat.root, parts, [-0.62, 0.06, 0.46], [0.12, 0, 0.2]);
  mesh(once('bqRod', () => quill([V(0, 0, 0), V(-0.02, 0.6, 0.02), V(-0.1, 1.2, 0.08), V(-0.3, 1.62, 0.2)], 0.024, (u) => 1.1 - 0.75 * u, 40, 8)), gloss('#a8703a', 0.5), rod);
  mesh(once('bqReel', () => new THREE.CylinderGeometry(0.06, 0.06, 0.035, 24).rotateX(H)), gold(), rod, [0.0, 0.34, 0.05]);
  mesh(once('bqLine', () => new THREE.CylinderGeometry(0.0035, 0.0035, 0.8, 5).translate(0, -0.4, 0)), gloss('#ffffff', 0.4), rod, [-0.3, 1.62, 0.2]).userData.loose = true;
  const fish = group(rod, parts, [-0.3, 1.62, 0.2]);
  mesh(ball(), gloss('#ffa92a', 0.2, { emissive: new THREE.Color('#c45a00'), emissiveIntensity: 0.25 }), fish, [0, -0.9, 0], [0, 0, 0], [0.062, 0.11, 0.042]);
  mesh(once('bqFishTail', () => new THREE.ConeGeometry(0.07, 0.11, 14).scale(1, 1, 0.35)), gloss('#ff7a2a', 0.25), fish, [0, -1.03, 0]);
  for (const s of [1, -1]) mesh(ball(), gloss('#1c1430', 0.15), fish, [0.02 * s, -0.84, 0.034], [0, 0, 0], [0.012, 0.012, 0.008]);
  const grass = gloss('#4fb35a', 0.6);
  const r = dice(5);
  for (let i = 0; i < 26; i++) mesh(once('bqGrass', () => new THREE.ConeGeometry(0.012, 0.13, 5).translate(0, 0.06, 0)), grass, yard, [-0.24 + r() * 0.6, 0, -0.12 + r() * 0.45], [(r() - 0.5) * 0.7, 0, (r() - 0.5) * 0.7], [1, 0.6 + r() * 0.8, 1]);
  pack(yard);
  return (t) => {
    hat.rotation.z = Math.sin(t * 1.2) * 0.025;
    rod.rotation.z = 0.2 + Math.sin(t * 0.9) * 0.02;
    fish.rotation.z = -0.2 + Math.sin(t * 2.1) * 0.12 + (t % 6 < 0.8 ? Math.sin(t * 40) * 0.12 : 0);
    beard.rotation.x = Math.sin(t * 1.5) * 0.02;
  };
};

/* ================================================================== */
/* Bumblebee                                                            */
/* ================================================================== */

const bumblebee: SkinBuilder = (cat, parts) => {
  const yellow = furMat('bqBeeY', '#ffc21c', '#fff0a0');
  const black = furMat('bqBeeB', '#2a1c14', '#a07850');
  parts.push(bodyShell(cat, wears('bqBee', () => woven('bqBeeT', '#ffc21c', (g, s) => {
    g.fillStyle = '#2a1c14';
    for (const [a, b] of [[0.16, 0.34], [0.52, 0.7], [0.88, 1]]) g.fillRect(0, s * (1 - b), s, s * (b - a));
  }, 256), { roughness: 0.95, sheen: 1, sheenColor: new THREE.Color('#fff0a0'), sheenRoughness: 0.5 }), 0.02, 0.97));
  const body = group(cat.anchors.body, parts);
  // the stripes are really furry
  const rings: [number, THREE.Material, number][] = [[0.06, yellow, 0.055], [0.2, black, 0.055], [0.3, black, 0.055], [0.41, yellow, 0.055], [0.51, yellow, 0.055], [0.61, black, 0.055], [0.71, black, 0.05], [0.8, yellow, 0.06], [0.9, yellow, 0.07], [0.98, yellow, 0.075]];
  rings.forEach(([y, m, r], i) => mesh(once('bqBeeR' + i, () => furGeo(Array.from({ length: 40 }, (_, k) => onBody((k / 40) * TAU, y, 0.008)), r, { n: 560, len: 0.052, closed: true, seed: 20 + i })), m, body));
  pack(body);
  hindParts(cat, parts, felt('#ffc21c', '#fff0a0'), felt('#2a1c14', '#a07850'));
  frontLegs(cat, parts, (g) => {
    mesh(cuff('bqBeeS', [[0.13, 0.02], [0.136, -0.2], [0.14, -0.36]]), felt('#2a1c14', '#a07850'), g);
    mesh(once('bqBeeC', () => furGeo(circle(0.138, -0.37, 20), 0.045, { n: 260, len: 0.045, closed: true, seed: 3 })), yellow, g);
    mesh(ball(), felt('#2a1c14', '#a07850'), g, [0, -0.71, 0.05], [0, 0, 0], [0.14, 0.105, 0.155]);
  });
  const head = onHead(cat, parts);
  // a hood with a fluffy edge around his face, and two feelers that bob
  mesh(once('bqBeeHood', () => slab(60, 16, (u, v, side) => {
    const a = 0.92 + u * (TAU - 1.84);
    return headYP(a, -0.75 + 2.2 * v, side ? 0.052 : 0.012);
  })), felt('#ffc21c', '#fff0a0'), head);
  mesh(once('bqBeeStripe', () => slab(60, 5, (u, v, side) => {
    const a = 1.0 + u * (TAU - 2.0);
    return headYP(a, 0.12 + 0.34 * v, side ? 0.064 : 0.02);
  })), felt('#2a1c14', '#a07850'), head);
  const rim = Array.from({ length: 30 }, (_, i) => -0.75 + (i / 29) * 2.2);
  mesh(once('bqBeeRim', () => furGeo([...rim.map((p) => headYP(0.92, p, 0.03)), ...[...rim].reverse().map((p) => headYP(-0.92, p, 0.03))], 0.052, { n: 640, len: 0.05, seed: 31 })), yellow, head);
  const feelers = [1, -1].map((s) => {
    const root = headYP(0.34 * s, 1.16, 0.02);
    const f = group(head, parts, [root.x, root.y, root.z]);
    mesh(once('bqFeeler' + s, () => tube([V(0, 0, 0), V(0.04 * s, 0.19, 0.05), V(0.16 * s, 0.33, 0.11), V(0.23 * s, 0.32, 0.15)], 0.015, 26, 8)), gloss('#2a1c14', 0.4), f);
    mesh(ball(), gloss('#ffc21c', 0.25), f, [0.235 * s, 0.315, 0.152], [0, 0, 0], [0.058, 0.058, 0.058]);
    pack(f);
    return { f, s };
  });
  // four glassy wings
  const glass = mat('bqBeeWing', () => new THREE.MeshPhysicalMaterial({
    map: make('bqBeeWingT', 512, (g, s) => {
      const d = g.createLinearGradient(0, 0, s, s);
      d.addColorStop(0, '#e6fbff');
      d.addColorStop(0.5, '#fff6e0');
      d.addColorStop(1, '#ffe3f6');
      g.fillStyle = d;
      g.fillRect(0, 0, s, s);
      g.strokeStyle = 'rgba(130,95,60,.7)';
      g.lineWidth = 4;
      const r = dice(4);
      for (let i = 0; i < 9; i++) {
        g.beginPath();
        g.moveTo(0, s * 0.5);
        g.bezierCurveTo(s * 0.3, s * (0.5 + (i - 4) * 0.05), s * 0.6, s * (0.5 + (i - 4) * 0.13), s, s * (0.5 + (i - 4) * 0.14));
        g.stroke();
      }
      g.lineWidth = 2.5;
      for (let i = 0; i < 40; i++) {
        const x = s * (0.25 + r() * 0.7);
        const y = r() * s;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + 24, y + 38 * (r() < 0.5 ? 1 : -1));
        g.stroke();
      }
    }), transparent: true, opacity: 0.72, roughness: 0.08, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.6, side: THREE.DoubleSide, depthWrite: false,
  }));
  const wing = once('bqBeeWingG', () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.1, 0.24, 0.5, 0.42, 0.82, 0.28);
    s.bezierCurveTo(1.0, 0.18, 0.92, -0.06, 0.66, -0.12);
    s.bezierCurveTo(0.4, -0.18, 0.14, -0.1, 0, 0);
    return uvs(new THREE.ShapeGeometry(s, 24), 1.05, 1.6, 0, 0.35);
  });
  const edge = once('bqBeeWingE', () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.1, 0.24, 0.5, 0.42, 0.82, 0.28);
    s.bezierCurveTo(1.0, 0.18, 0.92, -0.06, 0.66, -0.12);
    s.bezierCurveTo(0.4, -0.18, 0.14, -0.1, 0, 0);
    return tube(s.getSpacedPoints(60).slice(0, -1).map((p) => V(p.x, p.y, 0)), 0.011, 130, 6, true);
  });
  const wings = [1, -1].flatMap((s) => [[0.24, 1.12, 0.42], [-0.02, 0.8, -0.22]].map(([y, k, tilt]) => {
    const w = group(cat.anchors.back, parts, [0.1 * s, y, -0.1]);
    const inner = group(w, parts, [0, 0, 0], [0, 0, tilt * s]);
    inner.scale.set(s * k, k, k);
    mesh(wing, glass, inner).castShadow = false;
    mesh(edge, gloss('#6d4a26', 0.4), inner);
    return { w, s, tilt };
  }));
  // two little friends circle around him
  const bees = [0, 1].map((i) => {
    const b = group(cat.root, parts, [0, 0, 0], [0, 0, 0], 0.9 - i * 0.2);
    mesh(ball(), gloss('#ffc21c', 0.35), b, [0, 0, 0], [0, 0, 0], [0.062, 0.055, 0.078]);
    for (const z of [-0.025, 0.02]) mesh(once('bqBeeBand', () => new THREE.TorusGeometry(0.055, 0.011, 8, 22)), gloss('#2a1c14', 0.4), b, [0, 0, z], [0, 0, 0], [1.05, 0.93, 1.2]);
    mesh(ball(), gloss('#2a1c14', 0.35), b, [0, 0.006, 0.075], [0, 0, 0], [0.04, 0.038, 0.034]);
    pack(b);
    const f = [1, -1].map((s) => mesh(ball(), glass, b, [0.05 * s, 0.062, -0.01], [0, 0, 0.5 * s], [0.055, 0.008, 0.032]));
    return { b, f, i };
  });
  // and a pot of honey stands ready
  const pot = group(cat.root, parts, [-0.8, 0, 0.42], [0, 0.3, 0]);
  mesh(once('bqPot', () => lathe(smoothProf([[0.09, 0], [0.16, 0.05], [0.185, 0.14], [0.15, 0.24], [0.135, 0.27]]), 40)), gloss('#e98a2b', 0.25), pot);
  mesh(once('bqPotRim', () => new THREE.TorusGeometry(0.142, 0.026, 12, 40).rotateX(H)), gloss('#c96a16', 0.3), pot, [0, 0.275, 0]);
  const honey = gloss('#ffb21a', 0.06, { emissive: new THREE.Color('#c96a00'), emissiveIntensity: 0.35 });
  mesh(ball(), honey, pot, [0, 0.27, 0], [0, 0, 0], [0.135, 0.034, 0.135]);
  for (const [a, l] of [[0.1, 0.13], [0.62, 0.07], [-0.5, 0.1], [1.6, 0.09]]) mesh(once(`bqDrip${l}`, () => quill([V(0, 0.29, 0.13), V(0, 0.285, 0.172), V(0, 0.25, 0.178), V(0, 0.28 - l, 0.192)], 0.022, (u) => 0.9 + 0.5 * u, 20, 9)), honey, pot, [0, 0, 0], [0, a, 0]);
  mesh(once('bqDipStick', () => new THREE.CylinderGeometry(0.012, 0.012, 0.34, 10)), gloss('#a8703a', 0.5), pot, [0.06, 0.42, 0], [0, 0, -0.3]);
  for (let i = 0; i < 4; i++) mesh(once('bqDip', () => new THREE.TorusGeometry(0.03, 0.012, 8, 20).rotateX(H)), gloss('#a8703a', 0.5), pot, [0.1 + i * 0.0085, 0.55 + i * 0.027, 0], [0, 0, -0.3]);
  pack(pot);
  return (t) => {
    const buzz = t % 5 < 1.6 ? 1 : 0.18;
    for (const { w, s } of wings) w.rotation.y = s * (0.5 + Math.sin(t * 46) * 0.32 * buzz + Math.sin(t * 2) * 0.05);
    for (const { f, s } of feelers) f.rotation.set(Math.sin(t * 2.4 + s) * 0.1, 0, Math.sin(t * 2.9) * 0.09 * s);
    for (const { b, f, i } of bees) {
      const a = t * (0.9 + i * 0.25) + i * 3;
      b.position.set(Math.sin(a) * 1.05, 1.35 + 0.3 * Math.sin(t * 1.3 + i * 2) + i * 0.4, Math.cos(a) * 0.95);
      b.rotation.y = a + H;
      f.forEach((x, k) => (x.rotation.z = (k ? -1 : 1) * (0.5 + Math.sin(t * 60) * 0.5)));
    }
  };
};

/* ================================================================== */
/* Rock star                                                            */
/* ================================================================== */

const rockStar: SkinBuilder = (cat, parts) => {
  const hide = wears('bqLeather', () => woven('bqLeatherT', '#1b1622', (g, s) => {
    // a T-shirt with a lightning bolt shows between the two halves
    g.fillStyle = '#f7f2ea';
    g.beginPath();
    g.moveTo(s * 0.455, 0);
    g.lineTo(s * 0.545, 0);
    g.lineTo(s * 0.57, s);
    g.lineTo(s * 0.43, s);
    g.fill();
    g.fillStyle = '#ff2f6d';
    g.beginPath();
    for (const [i, [x, y]] of [[0.512, 0.3], [0.478, 0.52], [0.497, 0.52], [0.486, 0.72], [0.524, 0.46], [0.504, 0.46], [0.52, 0.3]].entries()) (i ? g.lineTo : g.moveTo).call(g, x * s, y * s);
    g.fill();
    // stitched panels
    g.strokeStyle = 'rgba(255,255,255,.22)';
    g.lineWidth = 3;
    g.setLineDash([9, 8]);
    for (const x of [0.4, 0.6, 0.3, 0.7, 0.12, 0.88]) {
      g.beginPath();
      g.moveTo(x * s, 0);
      g.lineTo(x * s, s);
      g.stroke();
    }
  }), { roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.25 });
  parts.push(bodyShell(cat, hide, 0.035, 0.97));
  hindParts(cat, parts, gloss('#1b1622', 0.34), gloss('#ff2f6d', 0.28));
  const steel = mat('bqSteel', () => new THREE.MeshStandardMaterial({ color: '#e8ebf4', metalness: 0.92, roughness: 0.18, envMapIntensity: 1.6 }));
  const body = group(cat.anchors.body, parts);
  for (const s of [1, -1]) {
    // lapels, with a row of studs
    mesh(once('bqLapel' + s, () => slab(12, 14, (u, v, side) => {
      const y = 0.95 - 0.5 * v;
      const a = s * (0.24 + 0.12 * v + (0.3 - 0.28 * v) * u);
      return onBody(a, y, 0.045 + (side ? 0.026 : 0.004) + 0.02 * u);
    })), gloss('#2a2233', 0.3), body);
    mesh(once('bqZip' + s, () => tube(Array.from({ length: 12 }, (_, i) => onBody(s * (0.23 + 0.012 * i), 0.94 - i * 0.08, 0.06)), 0.013, 40, 6)), steel, body);
    for (let i = 0; i < 6; i++) {
      const p = onBody(s * (0.5 - 0.03 * i), 0.89 - i * 0.075, 0.085);
      mesh(ball(), steel, body, [p.x, p.y, p.z], [0, 0, 0], [0.018, 0.018, 0.018]);
    }
  }
  mesh(belt('bqRockBelt', 0.17, 0.036, 0.045), gloss('#120d18', 0.4), body);
  for (let i = 0; i < 22; i++) {
    const p = onBody((i / 22) * TAU, 0.17, 0.088);
    const c = mesh(once('bqPyramid', () => new THREE.ConeGeometry(0.03, 0.036, 4).rotateX(H)), steel, body, [p.x, p.y, p.z]);
    c.rotation.y = (i / 22) * TAU;
  }
  pack(body);
  // a collar with real spikes
  const neck = group(cat.anchors.neck, parts, [0, -0.02, -0.01], [0.22, 0, 0]);
  mesh(once('bqCollar', () => lathe([[0.385, -0.045], [0.4, -0.05], [0.4, 0.05], [0.385, 0.045]], 48)), gloss('#120d18', 0.35), neck);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    mesh(once('bqSpike', () => new THREE.ConeGeometry(0.026, 0.095, 12).rotateX(H).translate(0, 0, 0.045)), steel, neck, [Math.sin(a) * 0.395, 0, Math.cos(a) * 0.395], [0, a, 0]);
  }
  pack(neck);
  frontLegs(cat, parts, (g, side) => {
    mesh(cuff('bqRockS', [[0.135, 0.02], [0.14, -0.2], [0.148, -0.4], [0.155, -0.42]]), gloss('#1b1622', 0.34), g);
    mesh(once('bqWrist', () => lathe([[0.125, -0.56], [0.14, -0.57], [0.142, -0.49], [0.127, -0.48]], 30)), gloss('#ff2f6d', 0.3), g);
    for (let i = 0; i < 9; i++) mesh(ball(), steel, g, [Math.sin((i / 9) * TAU) * 0.143, -0.525, Math.cos((i / 9) * TAU) * 0.143], [0, 0, 0], [0.015, 0.015, 0.015]);
    // shoulders
    for (let i = 0; i < 5; i++) mesh(once('bqSpikeS', () => new THREE.ConeGeometry(0.022, 0.07, 10)), steel, g, [0.118 * side, -0.02 - i * 0.05, (i % 2 ? 0.03 : -0.03)], [0, 0, -H * side]);
  });
  // a crest of hair that stands straight up
  const head = onHead(cat, parts);
  const hair = group(head, parts);
  const cols = ['#ff1f6a', '#ff4fa0', '#ff8a2a', '#ffd23f'];
  const r = dice(12);
  for (let i = 0; i < 34; i++) {
    const u = i / 33;
    const pitch = 0.95 + u * 1.75;
    const h = (0.24 + 0.24 * Math.sin(Math.min(1, u * 1.1 + 0.08) * Math.PI)) * (0.82 + 0.3 * r());
    const yaw = (r() - 0.5) * 0.17;
    const foot = pitch < H ? headYP(yaw, pitch, -0.03) : headYP(Math.PI + yaw, Math.PI - pitch, -0.03);
    const out = foot.clone().sub(V(0, 0.38, 0.06)).normalize();
    const tip = foot.clone().addScaledVector(out, h).add(V((r() - 0.5) * 0.09, 0.02, -0.05 * u));
    const mid = foot.clone().lerp(tip, 0.55).add(V((r() - 0.5) * 0.03, 0, 0.02));
    mesh(quill([foot, mid, tip], 0.062, (q) => 1 - 0.93 * q ** 1.4, 12, 7), gloss(cols[(i * 7 + (i >> 2)) % 4], 0.35), hair);
  }
  pack(hair);
  // a star painted around one eye
  mesh(once('bqStarEye', () => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      const q = i % 2 ? 0.232 : 0.375;
      if (i) s.lineTo(Math.sin(a) * q, Math.cos(a) * q);
      else s.moveTo(0, q);
    }
    s.closePath();
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.196, 0, TAU, true);
    s.holes.push(hole);
    const g = cutout(s, 0.006, 0.006, 24, 2);
    const p = g.getAttribute('position');
    // it lies on the curve of his cheek
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - 1.15 * (p.getX(i) ** 2 + p.getY(i) ** 2) + 0.085);
    g.computeVertexNormals();
    return g;
  }), gloss('#ff2f6d', 0.35), eyeSpace(head, 1));
  // two boxes that thump along
  const cones: THREE.Mesh[] = [];
  for (const s of [1, -1]) {
    const amp = group(cat.root, parts, [1.0 * s, 0, -0.42], [0, -0.34 * s, 0]);
    mesh(once('bqAmp', () => cutout(new THREE.Shape([[-0.25, 0], [0.25, 0], [0.25, 0.92], [-0.25, 0.92]].map(([x, y]) => new THREE.Vector2(x, y))), 0.34, 0.02, 2, 2).translate(0, 0.02, -0.17)), gloss('#241d30', 0.4), amp);
    mesh(once('bqAmpF', () => new THREE.PlaneGeometry(0.45, 0.85)), mat('bqGrille', () => new THREE.MeshStandardMaterial({ map: make('bqGrilleT', 128, (c, q) => {
      c.fillStyle = '#3a3048';
      c.fillRect(0, 0, q, q);
      c.fillStyle = '#17111f';
      for (let y = 0; y < q; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < q; x += 8) c.fillRect(x, y, 4, 4);
    }), roughness: 0.9 })), amp, [0, 0.48, 0.193]);
    for (const [y, r] of [[0.28, 0.17], [0.66, 0.115]]) {
      mesh(once('bqAmpR' + r, () => new THREE.TorusGeometry(r, 0.022, 10, 40)), steel, amp, [0, y, 0.2]);
      const cone = mesh(once('bqAmpC' + r, () => lathe([[0.001, 0.03], [r * 0.32, 0.045], [r * 0.34, 0.0], [r * 0.97, 0.05]], 36).rotateX(H)), gloss('#5a4a72', 0.35), amp, [0, y, 0.165]);
      cone.userData.loose = true;
      cones.push(cone);
    }
    for (let i = 0; i < 4; i++) mesh(ball(), lit(['#ff2f6d', '#ffd23f', '#3fd0ff', '#7dff8a'][i], 1.1), amp, [-0.15 + i * 0.1, 0.865, 0.2], [0, 0, 0], [0.018, 0.018, 0.014]);
    pack(amp);
  }
  // the guitar hangs in front
  const g = group(cat.anchors.body, parts, [0.02, 0.44, 0.77], [-0.12, 0, -0.5], 0.92);
  mesh(once('bqGuitar', () => {
    const s = new THREE.Shape();
    s.moveTo(0.02, -0.17);
    s.bezierCurveTo(0.2, -0.36, 0.42, -0.3, 0.36, -0.1);
    s.bezierCurveTo(0.33, 0.0, 0.22, 0.02, 0.2, 0.07);
    s.bezierCurveTo(0.24, 0.12, 0.2, 0.26, 0.1, 0.18);
    s.lineTo(0.0, 0.09);
    s.lineTo(-0.1, 0.24);
    s.bezierCurveTo(-0.2, 0.3, -0.24, 0.16, -0.19, 0.08);
    s.bezierCurveTo(-0.25, 0.0, -0.4, 0.0, -0.4, -0.14);
    s.bezierCurveTo(-0.38, -0.34, -0.14, -0.33, 0.02, -0.17);
    return cutout(s, 0.05, 0.02, 14, 4);
  }), gloss('#ff2f6d', 0.12), g);
  mesh(once('bqGuitarP', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.13, 0.05);
    s.quadraticCurveTo(0.05, 0.08, 0.15, 0.02);
    s.quadraticCurveTo(0.24, -0.08, 0.12, -0.13);
    s.quadraticCurveTo(-0.08, -0.09, -0.13, 0.05);
    return cutout(s, 0.006, 0.006, 10, 2);
  }), gloss('#fff4ec', 0.3), g, [0, 0, 0.072]);
  mesh(once('bqGuitarN', () => new THREE.BoxGeometry(0.062, 0.78, 0.034)), gloss('#4a2a1a', 0.35), g, [0, 0.42, 0.075]);
  mesh(once('bqGuitarH', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.032, 0);
    s.lineTo(0.032, 0);
    s.lineTo(0.09, 0.2);
    s.lineTo(-0.02, 0.15);
    s.lineTo(-0.07, 0.06);
    s.closePath();
    return cutout(s, 0.018, 0.01, 3, 2);
  }), gloss('#ff2f6d', 0.12), g, [0, 0.8, 0.058]);
  for (let i = 0; i < 9; i++) mesh(once('bqGFret', () => new THREE.BoxGeometry(0.063, 0.006, 0.008)), steel, g, [0, 0.12 + i * 0.075, 0.094]);
  for (const y of [-0.02, -0.075]) mesh(once('bqPickup', () => new THREE.BoxGeometry(0.11, 0.028, 0.02)), gloss('#120d18', 0.3), g, [0.0, y, 0.09]);
  for (let i = 0; i < 4; i++) mesh(once('bqGStr' + i, () => tube([V((i - 1.5) * 0.018, -0.13, 0.108), V((i - 1.5) * 0.014, 0.3, 0.104), V((i - 1.5) * 0.013, 0.8, 0.1)], 0.0025, 5, 4)), steel, g);
  for (const [x, y] of [[0.2, -0.17], [0.27, -0.12], [0.14, -0.21]]) mesh(ball(), gold(), g, [x, y, 0.085], [0, 0, 0], [0.024, 0.024, 0.018]);
  pack(g);
  mesh(once('bqGStrap', () => tube(Array.from({ length: 40 }, (_, i) => (i / 40) * TAU).map((a) => onBody(a, 0.62 + 0.3 * Math.sin(a + 0.25), 0.05)), 0.024, 130, 8, true)), gloss('#ffd23f', 0.4), body);
  // stage lights sweep over the floor, and the music floats away
  const lights = floorLight(cat, parts, make('bqStage', 512, (c, s) => {
    c.translate(s / 2, s / 2);
    ['#ff2f6d', '#3fd0ff', '#ffd23f', '#a05cff', '#ff2f6d', '#3fd0ff'].forEach((col, i) => {
      const a = (i / 6) * TAU;
      const d = c.createRadialGradient(Math.cos(a) * s * 0.29, Math.sin(a) * s * 0.29, 4, Math.cos(a) * s * 0.29, Math.sin(a) * s * 0.29, s * 0.17);
      d.addColorStop(0, col);
      d.addColorStop(0.5, col + '66');
      d.addColorStop(1, col + '00');
      c.fillStyle = d;
      c.fillRect(-s / 2, -s / 2, s, s);
    });
  }), '#ffffff', 2.9);
  const notes = drift(cat.root, parts, { map: make('bqNote', 96, (c) => {
    c.translate(48, 48);
    c.fillStyle = c.strokeStyle = '#fff';
    c.lineWidth = 7;
    c.lineCap = 'round';
    for (const [x, y] of [[-20, 27], [20, 19]]) {
      c.beginPath();
      c.ellipse(x, y, 13, 9.5, -0.35, 0, TAU);
      c.fill();
    }
    c.beginPath();
    c.moveTo(-9, 26);
    c.lineTo(-9, -26);
    c.lineTo(31, -34);
    c.lineTo(31, 18);
    c.stroke();
  }), colors: ['#ff2f6d', '#ffd23f', '#3fd0ff'], n: 11, inner: 0.75, radius: 1.15, height: 1.9, size: 0.17, speed: 0.16, swirl: 0.3, sway: 0.07, spin: 0.3 });
  return (t) => {
    notes(t);
    if (lights) (lights as unknown as { rotation: THREE.Euler }).rotation.z = t * 0.8;
    const thump = Math.max(0, Math.sin(t * 7.4)) ** 5;
    for (const c of cones) c.position.z = 0.165 + thump * 0.035;
    // he strums along
    g.rotation.z = -0.5 + Math.sin(t * 5.2) * 0.02;
    hair.rotation.x = Math.abs(Math.sin(t * 2.6)) * 0.02;
  };
};

/* ================================================================== */
/* Wind-up robot                                                        */
/* ================================================================== */

const tinPlate = () =>
  make('bqTin', 1024, (g, s) => {
    const d = g.createLinearGradient(0, 0, 0, s);
    d.addColorStop(0, '#58d6d0');
    d.addColorStop(1, '#1f9fb4');
    g.fillStyle = d;
    g.fillRect(0, 0, s, s);
    const r = dice(6);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = r() < 0.6 ? 'rgba(255,255,255,.07)' : 'rgba(0,50,70,.09)';
      g.fillRect(r() * s, r() * s, 10 + r() * 40, 1.5);
    }
    // painted bands, plates and rivets
    g.fillStyle = '#ff7a45';
    g.fillRect(0, s * 0.7, s, s * 0.07);
    g.fillStyle = '#ffd65a';
    g.fillRect(0, s * 0.77, s, s * 0.018);
    g.fillRect(0, s * 0.682, s, s * 0.018);
    for (let x = 0; x < 8; x++) {
      const px = ((x + 0.5) * s) / 8;
      g.fillStyle = 'rgba(0,45,65,.5)';
      g.fillRect(px - 2, 0, 4, s);
      g.fillStyle = 'rgba(255,255,255,.4)';
      g.fillRect(px + 2, 0, 2, s);
      for (let y = 0; y < 11; y++) {
        const py = (y + 0.5) * (s / 11);
        for (const o of [-14, 14]) {
          g.fillStyle = 'rgba(0,45,65,.45)';
          g.beginPath();
          g.arc(px + o + 1.5, py + 2, 6, 0, TAU);
          g.fill();
          g.fillStyle = '#e9fbf6';
          g.beginPath();
          g.arc(px + o, py, 5, 0, TAU);
          g.fill();
        }
      }
    }
  });

const windUp: SkinBuilder = (cat, parts) => {
  const tin = wears('bqTinM', tinPlate, { roughness: 0.32, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 1.2 });
  const teal = gloss('#2db6bd', 0.28, { metalness: 0.45, envMapIntensity: 1.2 });
  const orange = gloss('#ff7a45', 0.26, { metalness: 0.3 });
  const steel = mat('bqSteel', () => new THREE.MeshStandardMaterial({ color: '#e8ebf4', metalness: 0.92, roughness: 0.18, envMapIntensity: 1.6 }));
  parts.push(bodyShell(cat, tin, 0.045, 0.97));
  hindParts(cat, parts, teal, steel);
  const body = group(cat.anchors.body, parts);
  mesh(belt('bqTinRim', 0.03, 0.036, 0.045), steel, body);
  mesh(belt('bqTinTop', 0.94, 0.036, 0.04), steel, body);
  // the control panel on his chest: a dial, a row of lamps and a small screen with a heartbeat
  const panel = group(cat.anchors.body, parts, [0, 0.52, bodyR(0.52) + 0.05], [-0.16, 0, 0]);
  mesh(once('bqPanel', () => {
    const s = new THREE.Shape();
    const w = 0.25;
    const h = 0.19;
    const r = 0.06;
    s.moveTo(-w + r, -h);
    s.lineTo(w - r, -h);
    s.quadraticCurveTo(w, -h, w, -h + r);
    s.lineTo(w, h - r);
    s.quadraticCurveTo(w, h, w - r, h);
    s.lineTo(-w + r, h);
    s.quadraticCurveTo(-w, h, -w, h - r);
    s.lineTo(-w, -h + r);
    s.quadraticCurveTo(-w, -h, -w + r, -h);
    return cutout(s, 0.03, 0.022, 8, 4);
  }), gloss('#fff0d2', 0.3), panel);
  mesh(once('bqDial', () => new THREE.CylinderGeometry(0.085, 0.085, 0.02, 36).rotateX(H)), mat('bqDialM', () => new THREE.MeshStandardMaterial({ map: make('bqDialT', 128, (g, s) => {
    g.fillStyle = '#fffdf4';
    g.fillRect(0, 0, s, s);
    g.translate(s / 2, s / 2);
    ['#3fc06a', '#ffd23f', '#ff4f4f'].forEach((c, i) => {
      g.strokeStyle = c;
      g.lineWidth = 14;
      g.beginPath();
      g.arc(0, 0, 44, Math.PI * (0.85 + i * 0.44), Math.PI * (0.85 + (i + 1) * 0.44));
      g.stroke();
    });
  }), roughness: 0.4 })), panel, [-0.115, 0.055, 0.055]);
  mesh(once('bqDialR', () => new THREE.TorusGeometry(0.088, 0.013, 10, 40)), steel, panel, [-0.115, 0.055, 0.066]);
  const needle = mesh(once('bqNeedle', () => new THREE.BoxGeometry(0.01, 0.066, 0.008).translate(0, 0.03, 0)), gloss('#2a2233', 0.3), panel, [-0.115, 0.045, 0.074]);
  const lamps = ['#ff4f6a', '#ffd23f', '#4fe08a'].map((c, i) => {
    const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1, roughness: 0.25 });
    mesh(ball(), m, panel, [0.05 + i * 0.07, 0.09, 0.058], [0, 0, 0], [0.026, 0.026, 0.02]);
    return m;
  });
  const beat = make('bqBeat', 256, (g, s) => {
    g.fillStyle = '#0c2a2a';
    g.fillRect(0, 0, s, s);
    g.strokeStyle = '#6bffc0';
    g.shadowColor = '#3fffb0';
    g.shadowBlur = 12;
    g.lineWidth = 9;
    g.lineJoin = 'round';
    g.beginPath();
    for (const [i, [x, y]] of [[0, 0.5], [0.3, 0.5], [0.36, 0.38], [0.42, 0.5], [0.48, 0.5], [0.54, 0.12], [0.62, 0.88], [0.68, 0.5], [1, 0.5]].entries()) (i ? g.lineTo : g.moveTo).call(g, x * s, y * s);
    g.stroke();
  }).clone();
  beat.wrapS = THREE.RepeatWrapping;
  beat.needsUpdate = true;
  mesh(once('bqScreen', () => new THREE.PlaneGeometry(0.21, 0.1)), new THREE.MeshBasicMaterial({ map: beat }), panel, [0.115, -0.01, 0.055]);
  for (let i = 0; i < 5; i++) mesh(once('bqSlot', () => new THREE.CapsuleGeometry(0.009, 0.05, 4, 8)), gloss('#7a5a3a', 0.5), panel, [-0.17 + i * 0.03, -0.11, 0.053]);
  for (const [x, c] of [[0.07, '#ff7a45'], [0.15, '#2db6bd']] as const) mesh(once('bqKnob', () => lathe([[0.001, 0.03], [0.028, 0.03], [0.033, 0.018], [0.033, 0], [0.001, 0]], 20).rotateX(H)), gloss(c, 0.25), panel, [x, -0.115, 0.05]);
  for (const x of [-0.225, 0.225]) for (const y of [-0.165, 0.165]) mesh(ball(), steel, panel, [x, y, 0.045], [0, 0, 0], [0.015, 0.015, 0.012]);
  frontLegs(cat, parts, (g) => {
    // arms like a hose, with round joints and tin paws
    mesh(once('bqHose', () => lathe(Array.from({ length: 61 }, (_, i) => [0.128 + 0.012 * Math.cos((i / 60) * TAU * 9), 0.03 - (i / 60) * 0.53] as [number, number]).reverse(), 30)), steel, g);
    mesh(once('bqJoint', () => new THREE.TorusGeometry(0.128, 0.034, 12, 34).rotateX(H)), orange, g, [0, -0.5, 0]);
    mesh(once('bqTinPaw', () => lathe(smoothProf([[0.125, -0.5], [0.15, -0.58], [0.155, -0.68], [0.14, -0.79]]), 36)), teal, g);
    mesh(ball(), teal, g, [0, -0.71, 0.06], [0, 0, 0], [0.148, 0.1, 0.165]);
    for (const x of [-0.06, 0, 0.06]) mesh(ball(), steel, g, [x, -0.72, 0.213 - Math.abs(x) * 0.25], [0, 0, 0], [0.018, 0.028, 0.016]);
  });
  // his head: a cap of tin, bolts over his ears and a lamp that thinks along
  const head = onHead(cat, parts);
  mesh(once('bqTinCap', () => slab(72, 12, (u, v, side) => {
    const a = u * TAU;
    const lo = 0.98 - 0.2 * (1 - Math.cos(a)) * 0.5;
    return headYP(a, lo + (H - 0.002 - lo) * v, side ? 0.045 : 0.008);
  })), teal, head);
  mesh(once('bqTinCapR', () => tube(Array.from({ length: 60 }, (_, i) => (i / 60) * TAU).map((a) => headYP(a, 0.98 - 0.2 * (1 - Math.cos(a)) * 0.5, 0.035)), 0.026, 150, 9, true)), orange, head);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + 0.2;
    const p = headYP(a, 1.12 - 0.2 * (1 - Math.cos(a)) * 0.5, 0.05);
    mesh(ball(), steel, head, [p.x, p.y, p.z], [0, 0, 0], [0.018, 0.018, 0.018]);
  }
  for (const s of [1, -1]) {
    const b = group(head, parts, [0.7 * s, 0.36, 0.02], [0, H * s, 0]);
    mesh(once('bqBolt', () => lathe([[0.001, -0.05], [0.13, -0.05], [0.15, -0.03], [0.15, 0.01], [0.125, 0.03], [0.001, 0.035]], 36).rotateX(H)), orange, b);
    mesh(once('bqNut', () => new THREE.CylinderGeometry(0.07, 0.07, 0.07, 6).rotateX(H)), steel, b, [0, 0, 0.055]);
    pack(b);
  }
  pack(head);
  const top = headYP(0, H - 0.001, 0.03);
  const mast = group(head, parts, [0, top.y, 0.06]);
  mesh(once('bqSpring', () => tube(Array.from({ length: 90 }, (_, i) => V(Math.sin(i * 0.56) * 0.036, i * 0.0024, Math.cos(i * 0.56) * 0.036)), 0.0085, 260, 6)), steel, mast);
  mesh(once('bqMast', () => new THREE.CylinderGeometry(0.045, 0.07, 0.04, 24)), orange, mast);
  const bulb = new THREE.MeshPhysicalMaterial({ color: '#ff5a6a', emissive: '#ff2f4a', emissiveIntensity: 1.5, roughness: 0.1, clearcoat: 1 });
  mesh(ball(), bulb, mast, [0, 0.285, 0], [0, 0, 0], [0.075, 0.08, 0.075]);
  const halo = glowSprite('#ff5a6a', 0.5, 0.6);
  halo.position.y = 0.285;
  mast.add(halo);
  // the key in his back turns and turns
  const key = group(cat.anchors.back, parts, [0, 0.06, -0.12]);
  mesh(once('bqKeyStem', () => new THREE.CylinderGeometry(0.036, 0.036, 0.26, 20).rotateX(H)), gold(), key, [0, 0, -0.12]);
  mesh(once('bqKeyPlate', () => lathe([[0.001, 0.02], [0.1, 0.02], [0.115, 0], [0.115, -0.02], [0.001, -0.02]], 32).rotateX(-H)), orange, key, [0, 0, -0.01]);
  mesh(once('bqKeyBow', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.03, -0.045);
    s.lineTo(0.03, -0.045);
    s.bezierCurveTo(0.09, -0.16, 0.34, -0.17, 0.34, 0);
    s.bezierCurveTo(0.34, 0.17, 0.09, 0.16, 0.03, 0.045);
    s.lineTo(-0.03, 0.045);
    s.bezierCurveTo(-0.09, 0.16, -0.34, 0.17, -0.34, 0);
    s.bezierCurveTo(-0.34, -0.17, -0.09, -0.16, -0.03, -0.045);
    for (const k of [1, -1]) {
      const h = new THREE.Path();
      h.absellipse(0.205 * k, 0, 0.068, 0.056, 0, TAU, true, 0);
      s.holes.push(h);
    }
    return cutout(s, 0.045, 0.018, 16, 4).translate(0, 0, -0.022);
  }), gold(), key, [0, 0, -0.27]);
  pack(key);
  for (const s of [1, -1]) {
    const pipe = group(cat.anchors.back, parts, [0.3 * s, 0.06, -0.04], [-0.35, 0, -0.22 * s]);
    mesh(once('bqPipe', () => lathe([[0.05, 0], [0.05, 0.3], [0.068, 0.31], [0.068, 0.36], [0.045, 0.36], [0.04, 0.2]], 24)), steel, pipe);
    mesh(once('bqPipeR', () => new THREE.TorusGeometry(0.053, 0.014, 8, 24).rotateX(H)), orange, pipe, [0, 0.12, 0]);
    pack(pipe);
  }
  const steam = [1, -1].map((s) => {
    const g = drift(cat.anchors.back, parts, { map: glowDot(), colors: ['#ffffff', '#eafcff', '#ffffff'], n: 9, inner: 0.0, radius: 0.09, height: 0.75, size: 0.2, speed: 0.55, swirl: 0.3, sway: 0.05, spin: 0.2, opacity: 0.55 });
    parts[parts.length - 1].position.set(0.38 * s, 0.38, -0.16);
    return { g, at: parts[parts.length - 1], s };
  });
  return (t) => {
    // puff … puff
    for (const { g, at, s } of steam) {
      g(t);
      at.visible = (t + (s > 0 ? 0 : 1.6)) % 3.2 < 2.1;
    }
    // it ticks: a little further every time
    const k = t * 1.4;
    key.rotation.z = (Math.floor(k) + Math.min(1, (k % 1) * 2.2) ** 3) * (Math.PI / 4);
    needle.rotation.z = Math.sin(t * 1.3) * 0.9 + Math.sin(t * 11) * 0.06;
    lamps.forEach((m, i) => (m.emissiveIntensity = Math.floor(t * 2.6) % 3 === i ? 2 : 0.15));
    beat.offset.x = t * 0.5;
    mast.rotation.z = Math.sin(t * 3.1) * 0.09;
    mast.rotation.x = Math.cos(t * 2.6) * 0.06;
    const on = 0.5 + 0.5 * Math.sin(t * 3.4);
    bulb.emissiveIntensity = 0.5 + on * 1.7;
    halo.material.opacity = 0.2 + on * 0.55;
  };
};

/* ================================================================== */
/* Moon jelly                                                           */
/* ================================================================== */

const moonJelly: SkinBuilder = (cat, parts) => {
  const flesh = (c: string, o: number, glow: string) => mat(`bqJelly${c}${o}`, () => new THREE.MeshPhysicalMaterial({ color: c, transparent: true, opacity: o, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 1, iridescenceIOR: 1.45, emissive: glow, emissiveIntensity: 0.34, side: THREE.DoubleSide, depthWrite: false }));
  // water silk around his body, full of small lights
  parts.push(bodyShell(cat, wears('bqDeep', () => woven('bqDeepT', '#241a63', (g, s) => {
    const d = g.createLinearGradient(0, 0, 0, s);
    for (const [k, c] of [[0, '#7a5cf0'], [0.35, '#3b3bb0'], [0.75, '#1d2a80'], [1, '#2ad0d8']] as const) d.addColorStop(k, c);
    g.fillStyle = d;
    g.fillRect(0, 0, s, s);
    const r = dice(14);
    for (let i = 0; i < 260; i++) {
      const x = r() * s;
      const y = r() * s;
      const q = 2 + r() * 7;
      const h = g.createRadialGradient(x, y, 0, x, y, q * 2);
      h.addColorStop(0, i % 3 ? 'rgba(150,255,245,.95)' : 'rgba(255,190,250,.95)');
      h.addColorStop(1, 'rgba(120,200,255,0)');
      g.fillStyle = h;
      g.fillRect(x - q * 2, y - q * 2, q * 4, q * 4);
    }
  }), { roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15, iridescence: 0.6, emissive: new THREE.Color('#3b5cff'), emissiveIntensity: 0.18 }), 0.025, 0.98));
  hindParts(cat, parts, gloss('#2b33a0', 0.25, { iridescence: 0.7 }), gloss('#2ad0d8', 0.2, { iridescence: 0.7 }));
  frontLegs(cat, parts, (g) => {
    mesh(cuff('bqJellyS', [[0.13, 0.02], [0.135, -0.3], [0.142, -0.5]]), gloss('#3b3bb0', 0.25, { iridescence: 0.7 }), g);
    mesh(ball(), gloss('#2ad0d8', 0.2, { iridescence: 0.7 }), g, [0, -0.71, 0.05], [0, 0, 0], [0.138, 0.1, 0.152]);
    for (let i = 0; i < 10; i++) mesh(ball(), lit('#8ffff2', 1.1), g, [Math.sin((i / 10) * TAU) * 0.146, -0.5, Math.cos((i / 10) * TAU) * 0.146], [0, 0, 0], [0.016, 0.016, 0.016]);
  });
  // the bell: a soft dome above his head with a frill, breathing slowly
  const bell = group(cat.anchors.headTop, parts, [0, -0.06, 0.0]);
  const dome = once('bqBell', () => {
    const l = lathe(smoothProf([[0.86, -0.14], [0.9, -0.06], [0.84, 0.16], [0.62, 0.42], [0.32, 0.57], [0.001, 0.61]], 40), 96);
    const p = l.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getX(i), p.getZ(i));
      const low = THREE.MathUtils.smoothstep(0.2 - p.getY(i), 0, 0.34);
      const k = 1 + 0.045 * Math.cos(a * 12) * low;
      p.setXYZ(i, p.getX(i) * k, p.getY(i) - 0.035 * Math.cos(a * 12) * low, p.getZ(i) * k);
    }
    l.computeVertexNormals();
    return l;
  });
  mesh(dome, flesh('#b9a4ff', 0.4, '#8f6bff'), bell).castShadow = false;
  mesh(dome, flesh('#ffa8ec', 0.3, '#ff5fd0'), bell, [0, 0.03, 0], [0, 0.26, 0], [0.7, 0.72, 0.7]).castShadow = false;
  // the four rings every moon jelly has
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.785;
    mesh(once('bqMoonRing', () => new THREE.TorusGeometry(0.105, 0.026, 12, 34)), lit('#ffb0f0', 1.3), bell, [Math.sin(a) * 0.25, 0.4, Math.cos(a) * 0.25], [-H + Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0]);
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    mesh(ball(), lit(i % 2 ? '#8ffff2' : '#ffd0fa', 1.4), bell, [Math.sin(a) * 0.905, -0.12 - (i % 2 ? 0 : 0.035), Math.cos(a) * 0.905], [0, 0, 0], [0.026, 0.026, 0.026]);
  }
  pack(bell);
  // ribbons that sway in a current of their own, all moved by the graphics chip
  const time = { value: 0 };
  const wave = (m: THREE.MeshPhysicalMaterial, key: string) => {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uT = time;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
        float down = uv.y; float who = atan(position.x, position.z) * 3.0;
        float bend = down * down * 0.16;
        transformed.x += sin(uT * 1.7 + down * 5.0 + who) * bend;
        transformed.z += cos(uT * 1.4 + down * 4.3 + who) * bend;`);
    };
    m.customProgramCacheKey = () => 'bqWave' + key;
    return m;
  };
  const arms = group(cat.anchors.headTop, parts, [0, -0.06, 0]);
  const ribbons = (key: string, n: number, R: number, w: number, len: number, off: number) =>
    once(key, () => {
      const pos: number[] = [];
      const uv: number[] = [];
      const idx: number[] = [];
      for (let k = 0; k < n; k++) {
        // none of them in front of his face
        const a = 0.95 + ((k + off) / n) * (TAU - 1.9);
        const L = len * (0.75 + 0.35 * Math.abs(Math.sin(k * 2.7)));
        const base = pos.length / 3;
        for (let j = 0; j <= 30; j++) {
          const v = j / 30;
          const r = R * (1 - 0.16 * Math.sin(v * 3));
          const curl = Math.sin(v * 15 + k) * 0.035 * (0.3 + v);
          for (const s of [-1, 1]) {
            const ww = w * (1 - 0.75 * v) * (1 + 0.35 * Math.sin(v * 24 + k * 2));
            const q = a + (s * ww) / R;
            pos.push(Math.sin(q) * (r + curl * s), -0.1 - L * v, Math.cos(q) * (r + curl * s));
            uv.push(s < 0 ? 0 : 1, v);
          }
          if (j < 30) {
            const b = base + j * 2;
            idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
          }
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    });
  const silk = (c: string, glow: string, o: number) => wave(new THREE.MeshPhysicalMaterial({ color: c, emissive: glow, emissiveIntensity: 0.5, transparent: true, opacity: o, roughness: 0.2, iridescence: 1, side: THREE.DoubleSide, depthWrite: false }), c);
  mesh(ribbons('bqArmsA', 9, 0.72, 0.075, 1.35, 0), silk('#e0b8ff', '#a86bff', 0.62), arms).castShadow = false;
  mesh(ribbons('bqArmsB', 22, 0.88, 0.014, 1.5, 0.5), silk('#a8fff6', '#4fe8ff', 0.85), arms).castShadow = false;
  const water = floorLight(cat, parts, make('bqWater', 512, (g, s) => {
    g.translate(s / 2, s / 2);
    const d = g.createRadialGradient(0, 0, 10, 0, 0, s / 2);
    d.addColorStop(0, 'rgba(150,130,255,.85)');
    d.addColorStop(0.55, 'rgba(80,220,255,.4)');
    d.addColorStop(1, 'rgba(80,220,255,0)');
    g.fillStyle = d;
    g.fillRect(-s / 2, -s / 2, s, s);
    g.strokeStyle = 'rgba(230,255,255,.55)';
    g.lineWidth = 3;
    for (let i = 1; i < 6; i++) {
      g.beginPath();
      for (let k = 0; k <= 80; k++) {
        const a = (k / 80) * TAU;
        const R = i * 38 + Math.sin(a * (5 + i) + i) * 9;
        g.lineTo(Math.cos(a) * R, Math.sin(a) * R);
      }
      g.stroke();
    }
  }), '#a9b8ff', 2.7);
  void water;
  const bubbles = drift(cat.root, parts, { map: bubbleDot(), colors: ['#ffffff', '#c9f8ff', '#ffd9fb'], n: 20, inner: 0.7, radius: 1.2, height: 2.4, size: 0.11, speed: 0.14, swirl: 0.3, sway: 0.08, spin: 0.2 });
  const plankton = embers(cat.root, parts, { color: '#6bfff0', hot: '#ffffff', n: 26, radius: 1.1, height: 2.2, size: 0.03, speed: 0.08, swirl: 0.4 });
  return (t) => {
    time.value = t;
    bubbles(t);
    plankton(t);
    const b = Math.sin(t * 1.5);
    bell.scale.set(1 + b * 0.035, 1 - b * 0.05, 1 + b * 0.035);
    bell.position.y = -0.06 + Math.sin(t * 1.5 - 0.6) * 0.03;
    arms.position.y = bell.position.y;
  };
};

/* ================================================================== */
/* Phoenix                                                              */
/* ================================================================== */

const featherSkin = (key: string, c: [string, string, string, string]) =>
  make('bqFeather' + key, 256, (g, s) => {
    const d = g.createLinearGradient(0, s, 0, 0);
    c.forEach((x, i) => d.addColorStop(i / 3, x));
    g.fillStyle = d;
    g.fillRect(0, 0, s, s);
    // fine barbs, and a quill down the middle
    for (let i = 0; i < 60; i++) {
      const y = (i / 60) * s * 1.2;
      for (const k of [1, -1]) {
        g.strokeStyle = i % 2 ? 'rgba(255,245,190,.3)' : 'rgba(140,10,20,.22)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(s / 2, y);
        g.quadraticCurveTo(s / 2 + k * s * 0.3, y - 26, s / 2 + k * s * 0.52, y - 62);
        g.stroke();
      }
    }
    g.strokeStyle = 'rgba(255,250,210,.95)';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(s / 2, s);
    g.lineTo(s / 2, 0);
    g.stroke();
  });
/** one feather, foot at the origin, pointing up, a little hollow */
const feather = () =>
  once('bqFeatherG', () => slab(10, 22, (u, v, side) => {
    const w = 0.115 * Math.sin(Math.min(1, 0.06 + v * 0.94) * Math.PI) ** 0.62 * (1 - 0.18 * v);
    const x = (u * 2 - 1) * w;
    return V(x, v, 0.1 * v * v - x * x * 2.2 + (side ? 0.006 : -0.006));
  }));

const phoenix: SkinBuilder = (cat, parts) => {
  const burn = (key: string, c: [string, string, string, string], glow = 0.5) => mat('bqPh' + key, () => new THREE.MeshPhysicalMaterial({ map: featherSkin(key, c), emissiveMap: featherSkin(key, c), emissive: '#ffffff', emissiveIntensity: glow, roughness: 0.42, sheen: 0.6, sheenColor: new THREE.Color('#ffd98a'), side: THREE.DoubleSide }));
  const long = burn('L', ['#6a0614', '#c41218', '#f2480e', '#ffb81c'], 0.24);
  const mid = burn('M', ['#96101a', '#e8300e', '#ff7d10', '#ffd84a'], 0.28);
  const tiny = burn('S', ['#d02a10', '#ff6a10', '#ffb020', '#fff0a0'], 0.34);
  const blue = burn('B', ['#3a1080', '#a01c86', '#f2443c', '#ffc04a'], 0.28);
  parts.push(bodyShell(cat, wears('bqPhBody', () => woven('bqPhBodyT', '#c4261c', (g, s) => {
    // down: small overlapping feathers
    const cols = ['#a8161e', '#d8321c', '#f2571c', '#ff8a2a', '#ffb23a'];
    for (let y = s; y > -40; y -= 34)
      for (let x = -40; x < s + 40; x += 46) {
        const k = Math.round(y / 34) % 2 ? 23 : 0;
        const q = Math.min(4, Math.max(0, Math.round((1 - y / s) * 4 + Math.sin(x * 0.4 + y) * 0.7)));
        const d = g.createLinearGradient(0, y - 30, 0, y + 36);
        d.addColorStop(0, cols[q]);
        d.addColorStop(1, '#ffd98a');
        g.fillStyle = d;
        g.strokeStyle = 'rgba(110,8,16,.5)';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(x + k - 24, y - 26);
        g.bezierCurveTo(x + k - 26, y + 18, x + k - 8, y + 34, x + k, y + 38);
        g.bezierCurveTo(x + k + 8, y + 34, x + k + 26, y + 18, x + k + 24, y - 26);
        g.fill();
        g.stroke();
      }
  }), { roughness: 0.55, sheen: 1, sheenColor: new THREE.Color('#ffd98a'), emissive: new THREE.Color('#ff4a10'), emissiveIntensity: 0.12 }), 0.028, 0.98));
  hindParts(cat, parts, gloss('#c8301c', 0.45), gold());
  frontLegs(cat, parts, (g) => {
    mesh(cuff('bqPhS', [[0.13, 0.02], [0.136, -0.3], [0.14, -0.46]]), gloss('#d8401c', 0.45), g);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU;
      mesh(feather(), tiny, g, [Math.sin(a) * 0.12, -0.38, Math.cos(a) * 0.12], [Math.PI - 0.24, a + Math.PI, 0], [0.62, 0.22, 0.62]).rotation.order = 'YXZ';
    }
    mesh(once('bqPhBand', () => new THREE.TorusGeometry(0.138, 0.022, 10, 34).rotateX(H)), gold(), g, [0, -0.37, 0]);
    mesh(ball(), gold(), g, [0, -0.72, 0.05], [0, 0, 0], [0.134, 0.095, 0.15]);
  });
  // a collar of feathers in three rows, held by a burning stone
  const neck = group(cat.anchors.neck, parts, [0, -0.03, -0.01], [0.14, 0, 0]);
  for (const [n, y, R, len, m, lean] of [[24, -0.05, 0.4, 0.5, mid, 0.72], [22, 0.0, 0.37, 0.38, blue, 0.6], [20, 0.04, 0.34, 0.27, tiny, 0.45]] as const)
    for (let i = 0; i < n; i++) {
      const a = ((i + (len === 0.38 ? 0.5 : 0)) / n) * TAU;
      const f = mesh(feather(), m, neck, [Math.sin(a) * R, y, Math.cos(a) * R]);
      f.rotation.order = 'YXZ';
      f.rotation.set(Math.PI - lean, a, 0);
      f.scale.set(0.85, len, 0.7);
    }
  pack(neck);
  const stone = group(cat.anchors.neck, parts, [0, -0.13, 0.53], [-0.12, 0, 0]);
  mesh(once('bqPhSet', () => new THREE.TorusGeometry(0.085, 0.022, 12, 40)), gold(), stone);
  const heart = new THREE.MeshPhysicalMaterial({ color: '#ff5a1c', emissive: '#ff3a00', emissiveIntensity: 1.3, roughness: 0.04, clearcoat: 1 });
  mesh(ball(), heart, stone, [0, 0, 0.012], [0, 0, 0], [0.078, 0.078, 0.05]);
  const heat = glowSprite('#ff7a2a', 0.5, 0.6);
  heat.position.z = 0.06;
  stone.add(heat);
  // wings: long, middle and short feathers along one arm
  const wings = [1, -1].map((s) => {
    const hinge = group(cat.anchors.back, parts, [0.15 * s, 0.2, -0.05]);
    const w = group(hinge, parts);
    w.scale.set(s, 1, 1);
    const arm = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0.24, 0.32, 0), V(0.5, 0.56, -0.02), V(0.72, 0.62, -0.04)]);
    const put = (n: number, m: THREE.Material, len: [number, number], from: number, to: number, z: number, width: number) => {
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        const p = arm.getPoint(0.06 + 0.94 * u);
        const f = mesh(feather(), m, w, [p.x, p.y, p.z + z + i * 0.0025]);
        f.rotation.z = -(from + (to - from) * u ** 0.85);
        const l = len[0] + (len[1] - len[0]) * Math.sin(Math.min(1, u * 0.9 + 0.12) * H) ** 1.2;
        f.scale.set(width, l, 0.7);
      }
    };
    put(13, long, [0.55, 0.98], 2.75, 0.35, -0.03, 1.15);
    put(12, blue, [0.4, 0.68], 2.7, 0.5, 0.0, 1.0);
    put(12, mid, [0.3, 0.46], 2.65, 0.6, 0.028, 0.95);
    put(13, tiny, [0.18, 0.27], 2.5, 0.75, 0.055, 0.85);
    mesh(once('bqPhArm', () => quill(arm.getPoints(12), 0.05, (u) => 1.1 - 0.5 * u, 40, 10)), gold(), w, [0, 0, 0.06]);
    pack(w);
    return { hinge, s };
  });
  // a crest that burns, and a tail like a peacock on fire
  const head = onHead(cat, parts);
  const crest = group(head, parts);
  for (let i = 0; i < 9; i++) {
    const u = i / 8 - 0.5;
    const p = headYP(u * 0.7, 1.12 - Math.abs(u) * 0.2, 0.0);
    const f = mesh(feather(), i % 2 ? mid : tiny, crest, [p.x, p.y, p.z]);
    f.rotation.set(-0.42, 0, -u * 1.5);
    f.scale.set(0.62, 0.52 - Math.abs(u) * 0.36, 0.7);
  }
  pack(crest);
  mesh(once('bqPhBrow', () => tube(Array.from({ length: 24 }, (_, i) => ((i / 23) * 2 - 1) * 0.95).map((a) => headYP(a, 0.98 - 0.16 * a * a, 0.02)), 0.024, 60, 8)), gold(), head);
  mesh(ball(), heart, head, [headYP(0, 0.98, 0.045).x, headYP(0, 0.98, 0.045).y, headYP(0, 0.98, 0.045).z], [-0.6, 0, 0], [0.05, 0.062, 0.03]);
  const plume = group(cat.anchors.back, parts, [0, -0.5, -0.1], [-0.35, Math.PI, 0]);
  for (let i = 0; i < 9; i++) {
    const u = i / 8 - 0.5;
    const f = mesh(feather(), i % 2 ? blue : long, plume, [u * 0.24, 0, Math.abs(u) * 0.05]);
    f.rotation.z = -u * 2.7;
    f.scale.set(1.35, 1.08 - Math.abs(u) * 0.3, 1);
    const a = u * 2.7;
    const l = 0.93 - Math.abs(u) * 0.27;
    mesh(ball(), lit('#ffe27a', 1.2), plume, [u * 0.24 + Math.sin(a) * l, Math.cos(a) * l, 0.09], [0, 0, -a], [0.052, 0.066, 0.02]);
  }
  pack(plume);
  floorLight(cat, parts, make('bqAsh', 512, (g, s) => {
    g.translate(s / 2, s / 2);
    const d = g.createRadialGradient(0, 0, 8, 0, 0, s / 2);
    d.addColorStop(0, 'rgba(255,220,120,.95)');
    d.addColorStop(0.35, 'rgba(255,120,30,.6)');
    d.addColorStop(0.75, 'rgba(230,40,20,.22)');
    d.addColorStop(1, 'rgba(230,40,20,0)');
    g.fillStyle = d;
    g.fillRect(-s / 2, -s / 2, s, s);
    for (let i = 0; i < 16; i++) {
      g.save();
      g.rotate((i / 16) * TAU);
      drawStar(g, 0, -s * 0.4, 16, 5, 'rgba(255,240,180,.8)');
      g.restore();
    }
  }), '#ffb05a', 2.9);
  const sparks = embers(cat.root, parts, { color: '#ff8a2a', hot: '#fff3b0', n: 42, radius: 1.15, height: 2.4, size: 0.04, speed: 0.3, swirl: 0.9 });
  const down = drift(cat.root, parts, { map: starDot(), colors: ['#ffd84a', '#ff8a2a', '#fff3c4'], n: 12, inner: 0.8, radius: 1.25, height: 2.2, size: 0.09, speed: 0.12, swirl: 0.4, sway: 0.08, spin: 0.7 });
  return (t) => {
    sparks(t);
    down(t);
    const lift = Math.sin(t * 1.5);
    for (const { hinge, s } of wings) {
      hinge.rotation.y = s * (0.42 + lift * 0.1);
      hinge.rotation.z = s * (0.04 + lift * 0.07);
    }
    crest.rotation.x = Math.sin(t * 2.2) * 0.03;
    plume.rotation.z = Math.sin(t * 1.1) * 0.03;
    const k = 0.5 + 0.5 * Math.sin(t * 3.2);
    heart.emissiveIntensity = 0.9 + k * 0.9;
    heat.material.opacity = 0.35 + k * 0.4;
  };
};

export const BOUTIQUE: Partial<Record<SkinId, SkinBuilder>> = { gardenGnome, bumblebee, rockStar, windUp, moonJelly, phoenix };
