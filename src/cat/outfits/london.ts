/** The outfits of the London 2027 pass: the queen, her guard, two students of Whiskerwick, and the clock tower. */
import * as THREE from 'three';
import type { SkinId } from '../../config/cosmetics';
import { H, V, bodyR, centred, chain, cuff, cutout, dice, drift, floorLight, frontLegs, furGeo, furMat, group, hindParts, lathe, mat, onBody, uvs, type SkinBuilder } from '../dress';
import { beadGeo, bodyShell, drape, embers, glowSprite, gold, headYP, lit, mesh, onHead, once, pack, pawCrest, quill, satin, slab, tube } from '../parts';
import { drawStar, make } from '../textures';
import { bubbleDot, petalDot, starDot } from './fabrics';

const TAU = Math.PI * 2;
const ball = beadGeo;
const gloss = (c: string, rough = 0.24, more: THREE.MeshPhysicalMaterialParameters = {}) => mat(`ld${c}${rough}${Object.keys(more).join('')}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, clearcoat: 0.9, clearcoatRoughness: 0.1, side: THREE.DoubleSide, ...more }));
const felt = (c: string, sheen = '#ffffff') => mat(`ldF${c}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.92, sheen: 0.8, sheenColor: new THREE.Color(sheen), sheenRoughness: 0.45, side: THREE.DoubleSide }));
const gemstone = (c: string) => mat(`ldG${c}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.04, clearcoat: 1, emissive: c, emissiveIntensity: 0.42 }));
const pearl = () => mat('ldPearl', () => new THREE.MeshPhysicalMaterial({ color: '#fffaf3', roughness: 0.14, iridescence: 1, iridescenceIOR: 1.6, clearcoat: 1 }));
const smoothProf = (prof: [number, number][], n = 30) => new THREE.SplineCurve(prof.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n).map((p) => [Math.max(0.0005, p.x), p.y] as [number, number]);
const ringAt = (R: number, y: number, n = 40, squash = 1) => Array.from({ length: n }, (_, i) => (i / n) * TAU).map((a) => V(Math.sin(a) * R, y, Math.cos(a) * R * squash));
const belt = (key: string, y: number, r: number, off = 0.05) => once(key, () => tube(Array.from({ length: 48 }, (_, i) => onBody((i / 48) * TAU, y, off)), r, 150, 9, true));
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
const boxy = (w: number, h: number, d: number, r: number) =>
  once(`ldBox${w}|${h}|${d}|${r}`, () => {
    const s = new THREE.Shape();
    const [a, b] = [w / 2 - r, h / 2 - r];
    s.moveTo(-a, -h / 2);
    s.lineTo(a, -h / 2);
    s.quadraticCurveTo(w / 2, -h / 2, w / 2, -b);
    s.lineTo(w / 2, b);
    s.quadraticCurveTo(w / 2, h / 2, a, h / 2);
    s.lineTo(-a, h / 2);
    s.quadraticCurveTo(-w / 2, h / 2, -w / 2, b);
    s.lineTo(-w / 2, -b);
    s.quadraticCurveTo(-w / 2, -h / 2, -a, -h / 2);
    const e = Math.min(r, d / 2) * 0.6;
    return cutout(s, d - e * 2, e, 6, 3).translate(0, 0, -d / 2 + e);
  });

/* ================================================================== */
/* A red double-decker bus                                              */
/* ================================================================== */

/** about 1 long (z), 0.32 wide and 0.6 high, standing on the floor and driving towards +z */
export function bus(parent: THREE.Object3D, parts: THREE.Object3D[], scale = 1, color = '#d81f2a') {
  const g = group(parent, parts, [0, 0, 0], [0, 0, 0], scale);
  const red = gloss(color, 0.2);
  const glass = gloss('#bfeaff', 0.06, { emissive: new THREE.Color('#ffe6a0'), emissiveIntensity: 0.35 });
  const dark = gloss('#221c30', 0.4);
  mesh(once('ldBusBody', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.48, 0.07);
    s.lineTo(0.47, 0.07);
    s.quadraticCurveTo(0.5, 0.07, 0.5, 0.1);
    s.lineTo(0.49, 0.32);
    s.quadraticCurveTo(0.485, 0.55, 0.45, 0.6);
    s.quadraticCurveTo(0.42, 0.62, 0.38, 0.62);
    s.lineTo(-0.42, 0.62);
    s.quadraticCurveTo(-0.5, 0.62, -0.5, 0.55);
    s.lineTo(-0.5, 0.1);
    s.quadraticCurveTo(-0.5, 0.07, -0.48, 0.07);
    return cutout(s, 0.26, 0.03, 8, 4).translate(0, 0, -0.13).rotateY(-H);
  }), red, g);
  const cream = gloss('#fff3dc', 0.35);
  for (const x of [1, -1]) {
    mesh(once('ldBusLine', () => new THREE.BoxGeometry(0.012, 0.028, 0.97)), cream, g, [0.157 * x, 0.345, 0]);
    for (let i = 0; i < 6; i++) {
      mesh(boxy(0.118, 0.13, 0.014, 0.02), glass, g, [0.16 * x, 0.475, -0.385 + i * 0.146], [0, H, 0]);
      if (i < 5) mesh(boxy(0.118, 0.125, 0.014, 0.02), glass, g, [0.16 * x, 0.245, -0.385 + i * 0.146], [0, H, 0]);
    }
    for (const z of [-0.3, 0.3]) {
      mesh(once('ldWheel', () => lathe([[0.001, -0.03], [0.075, -0.03], [0.088, -0.015], [0.088, 0.015], [0.075, 0.03], [0.001, 0.03]], 26).rotateZ(H)), dark, g, [0.145 * x, 0.088, z]);
      mesh(once('ldHub', () => new THREE.CylinderGeometry(0.036, 0.036, 0.068, 18).rotateZ(H)), cream, g, [0.145 * x, 0.088, z]);
    }
    mesh(ball(), lit('#fff3b0', 1.3), g, [0.105 * x, 0.14, 0.525], [0, 0, 0], [0.03, 0.03, 0.016]);
    mesh(ball(), lit('#ff4a3a', 1), g, [0.115 * x, 0.15, -0.525], [0, 0, 0], [0.022, 0.03, 0.014]);
  }
  mesh(boxy(0.25, 0.14, 0.014, 0.025), glass, g, [0, 0.475, 0.506], [-0.05, 0, 0]);
  mesh(boxy(0.25, 0.13, 0.014, 0.025), glass, g, [0, 0.25, 0.522]);
  mesh(boxy(0.25, 0.13, 0.014, 0.025), glass, g, [0, 0.475, -0.53]);
  mesh(once('ldBusSign', () => new THREE.PlaneGeometry(0.2, 0.05)), mat('ldBusSignM', () => new THREE.MeshBasicMaterial({ map: make('ldBusSignT', 256, (c, s) => {
    c.fillStyle = '#17121f';
    c.fillRect(0, 0, s, s);
    c.save();
    c.scale(1, 4);
    c.fillStyle = '#ffd23f';
    c.font = '800 46px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('27 NAPTON', s / 2, s / 8 + 2);
    c.restore();
  }) })), g, [0, 0.365, 0.536]);
  mesh(once('ldGrill', () => new THREE.BoxGeometry(0.13, 0.05, 0.01)), dark, g, [0, 0.125, 0.53]);
  pack(g);
  return g;
}

/* ================================================================== */
/* Her Meowjesty                                                        */
/* ================================================================== */

const ermine = () =>
  make('ldErmine', 512, (g, s) => {
    g.fillStyle = '#fffaf2';
    g.fillRect(0, 0, s, s);
    g.fillStyle = '#241a2c';
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 5; x++) {
        const px = (x + (y % 2 ? 0.75 : 0.25)) * (s / 5);
        const py = (y + 0.4) * (s / 5);
        for (const [dx, r] of [[-7, -0.3], [0, 0], [7, 0.3]]) {
          g.save();
          g.translate(px + dx, py);
          g.rotate(r);
          g.beginPath();
          g.ellipse(0, 12, 3.6, 15, 0, 0, TAU);
          g.fill();
          g.restore();
        }
      }
  });

const robeCloth = () =>
  woven('ldRobe', '#4b2394', (g, s) => {
    const d = g.createLinearGradient(0, 0, 0, s);
    d.addColorStop(0, 'rgba(30,8,70,.75)');
    d.addColorStop(0.6, 'rgba(110,60,200,.25)');
    d.addColorStop(1, 'rgba(150,90,235,.4)');
    g.fillStyle = d;
    g.fillRect(0, 0, s, s);
    // embroidery: paws, crowns and little roses in gold thread
    g.strokeStyle = g.fillStyle = '#ffd36a';
    const paw = (x: number, y: number, k: number) => {
      for (const [dx, dy, a, b] of [[0, 8, 13, 10], [-15, -6, 5, 7], [-5, -14, 5, 8], [6, -14, 5, 8], [16, -6, 5, 7]]) {
        g.beginPath();
        g.ellipse(x + dx * k, y + dy * k, a * k, b * k, 0, 0, TAU);
        g.fill();
      }
    };
    const crown = (x: number, y: number, k: number) => {
      g.beginPath();
      for (const [i, [px, py]] of [[-16, 10], [-19, -11], [-9, -2], [0, -16], [9, -2], [19, -11], [16, 10]].entries()) (i ? g.lineTo : g.moveTo).call(g, x + px * k, y + py * k);
      g.closePath();
      g.fill();
    };
    for (let y = 0; y < 6; y++)
      for (let x = 0; x < 14; x++) {
        const px = (x + (y % 2 ? 0.5 : 0)) * (s / 14);
        const py = s * (0.2 + y * 0.115);
        g.globalAlpha = 0.95;
        if ((x + y) % 2) paw(px, py, 0.7);
        else crown(px, py, 0.72);
      }
    g.globalAlpha = 1;
    g.lineWidth = 9;
    for (const y of [0.9, 0.94]) {
      g.beginPath();
      for (let x = 0; x <= s; x += 8) g.lineTo(x, s * y + Math.sin(x * 0.0736) * 11);
      g.stroke();
    }
  });

const herMeowjesty: SkinBuilder = (cat, parts) => {
  const dress = wears('ldDress', () => woven('ldDressT', '#a9c4f2', (g, s) => {
    // a coat of soft wool with a pattern of tiny lozenges
    for (let y = 0; y < 34; y++)
      for (let x = 0; x < 46; x++) {
        g.fillStyle = (x + y) % 2 ? 'rgba(255,255,255,.2)' : 'rgba(70,90,190,.13)';
        g.save();
        g.translate((x + 0.5) * (s / 46), (y + 0.5) * (s / 34));
        g.rotate(Math.PI / 4);
        g.fillRect(-8, -8, 16, 16);
        g.restore();
      }
    g.strokeStyle = 'rgba(60,80,170,.55)';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(s / 2, 0);
    g.lineTo(s / 2, s);
    g.stroke();
  }), { roughness: 0.85, sheen: 1, sheenColor: new THREE.Color('#e6f0ff'), sheenRoughness: 0.4 });
  parts.push(bodyShell(cat, dress, 0.03, 0.98));
  hindParts(cat, parts, felt('#a9c4f2', '#e6f0ff'), gloss('#1f1830', 0.2));
  const body = group(cat.anchors.body, parts);
  // the blue sash with her star, and big covered buttons
  const sash = satin('#2350c8');
  mesh(once('ldSash', () => slab(70, 4, (u, v, side) => {
    const a = -0.95 + u * 2.4;
    const y = 0.93 - 0.66 * u;
    return onBody(a, y + (v - 0.5) * 0.13, 0.044 + (side ? 0.012 : 0) + 0.006 * Math.sin(v * Math.PI));
  })), sash, body);
  for (const y of [0.24, 0.38, 0.52]) {
    const p = onBody(0.02, y, 0.058);
    mesh(once('ldButton', () => lathe([[0.001, 0.02], [0.03, 0.018], [0.036, 0.008], [0.036, 0], [0.001, 0]], 24).rotateX(H)), gloss('#6f8fe0', 0.3), body, [p.x, p.y, p.z], [-0.1, 0, 0]);
    mesh(ball(), gold(), body, [p.x, p.y, p.z + 0.02], [0, 0, 0], [0.011, 0.011, 0.008]);
  }
  mesh(belt('ldHem', 0.03, 0.03, 0.034), gold(), body);
  pack(body);
  const order = group(cat.anchors.body, parts, [onBody(0.62, 0.52, 0.07).x, 0.51, onBody(0.62, 0.52, 0.075).z], [-0.1, 0.62, 0]);
  for (let i = 0; i < 8; i++) mesh(once('ldRay', () => new THREE.ConeGeometry(0.026, 0.1, 4).translate(0, 0.055, 0)), i % 2 ? gold() : pearl(), order, [0, 0, 0], [0, 0, (i / 8) * TAU], [1, i % 2 ? 0.8 : 1, 0.5]);
  mesh(ball(), gemstone('#e0204a'), order, [0, 0, 0.012], [0, 0, 0], [0.036, 0.036, 0.022]);
  pack(order);
  // the robe: velvet with gold thread, lined with ermine
  const robe = group(cat.anchors.neck, parts, [0, -0.01, -0.03]);
  const d = drape({ arc: 3.75, path: [[0.4, 0.0], [0.6, -0.14], [0.78, -0.42], [0.92, -0.7], [1.12, -0.86], [1.4, -0.905]], folds: 8, amp: 0.08 });
  mesh(d.geo, mat('ldRobeM', () => new THREE.MeshPhysicalMaterial({ map: robeCloth(), vertexColors: true, roughness: 0.7, sheen: 1, sheenColor: new THREE.Color('#b48cff'), sheenRoughness: 0.4, side: THREE.DoubleSide })), robe);
  const fur = furMat('ldFur', '#fffaf2');
  mesh(furGeo(d.hem, 0.062, { n: 720, len: 0.05, flat: 0.75, seed: 3 }), fur, robe);
  for (const [k, e] of [d.left, d.right].entries()) mesh(furGeo(e, 0.052, { n: 240, len: 0.045, seed: 9 + k }), fur, robe);
  const spots = gloss('#241a2c', 0.6);
  d.hem.forEach((p, i) => i % 5 === 2 && mesh(ball(), spots, robe, [p.x * 1.03, p.y + 0.055, p.z * 1.03], [0, 0, 0], [0.016, 0.032, 0.016]));
  pack(robe);
  const cape = group(cat.anchors.neck, parts, [0, -0.02, 0], [0.12, 0, 0]);
  mesh(once('ldTippet', () => uvs(lathe(smoothProf([[0.63, -0.24], [0.6, -0.17], [0.5, -0.05], [0.4, 0.03], [0.36, 0.06]], 24), 64), 7, 1.4)), mat('ldErmineM', () => new THREE.MeshPhysicalMaterial({ map: (() => { const t = ermine(); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })(), roughness: 0.95, sheen: 1, sheenColor: new THREE.Color('#ffffff'), side: THREE.DoubleSide })), cape);
  mesh(once('ldTippetE', () => furGeo(ringAt(0.632, -0.245, 40), 0.036, { n: 460, len: 0.045, closed: true, seed: 12 })), fur, cape);
  // three rows of pearls and a brooch
  for (const [n, R, y] of [[30, 0.42, 0.05], [34, 0.475, 0.0], [38, 0.53, -0.06]] as const)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      mesh(ball(), pearl(), cape, [Math.sin(a) * R, y - 0.045 * Math.max(0, Math.cos(a)), Math.cos(a) * R + 0.02], [0, 0, 0], [0.027, 0.027, 0.027]);
    }
  pack(cape);
  const brooch = group(cat.anchors.neck, parts, [0, -0.19, 0.6], [-0.2, 0, 0]);
  for (let i = 0; i < 12; i++) mesh(ball(), gemstone('#ffffff'), brooch, [Math.sin((i / 12) * TAU) * 0.075, Math.cos((i / 12) * TAU) * 0.06, 0], [0, 0, 0], [0.017, 0.017, 0.014]);
  mesh(ball(), gemstone('#2f6bff'), brooch, [0, 0, 0.012], [0, 0, 0], [0.052, 0.04, 0.026]);
  mesh(ball(), pearl(), brooch, [0, -0.1, 0], [0, 0, 0], [0.022, 0.03, 0.022]);
  pack(brooch);
  frontLegs(cat, parts, (g) => {
    mesh(cuff('ldQueenS', [[0.135, 0.02], [0.142, -0.2], [0.152, -0.34], [0.158, -0.36]]), felt('#a9c4f2', '#e6f0ff'), g);
    mesh(once('ldQueenC', () => new THREE.TorusGeometry(0.152, 0.026, 10, 32).rotateX(H)), gold(), g, [0, -0.36, 0]);
    // long white gloves
    mesh(cuff('ldGlove', [[0.14, -0.4], [0.132, -0.43], [0.128, -0.6], [0.134, -0.68]]), satin('#fffaf4'), g);
    mesh(ball(), satin('#fffaf4'), g, [0, -0.715, 0.05], [0, 0, 0], [0.14, 0.102, 0.156]);
    mesh(ball(), gemstone('#2f6bff'), g, [0, -0.645, 0.17], [0, 0, 0], [0.028, 0.022, 0.016]);
  });
  // silver curls, neatly set
  const head = onHead(cat, parts);
  const curl = once('ldCurl', () => tube(Array.from({ length: 34 }, (_, i) => {
    const u = i / 33;
    const a = u * TAU * 1.9;
    const r = 0.072 * (1 - 0.72 * u);
    return V(Math.cos(a) * r, Math.sin(a) * r, 0.05 * u);
  }), 0.034, 70, 10));
  const silver = [gloss('#f1eef6', 0.42), gloss('#d9d5e4', 0.42)];
  let k = 0;
  const hair = group(head, parts);
  // (what is underneath, so no gap shows between two curls)
  mesh(once('ldHairCap', () => slab(64, 16, (u, v, side) => {
    const a = 1.0 + u * (TAU - 2.0);
    return headYP(a, -0.42 + 1.75 * v, side ? 0.03 : 0.004);
  })), silver[1], hair);
  for (const [pitch, from, to, n] of [[0.62, 0.86, TAU - 0.86, 13], [0.32, 1.12, TAU - 1.12, 12], [0.02, 1.24, TAU - 1.24, 11], [-0.28, 1.4, TAU - 1.4, 9], [0.92, 0.7, TAU - 0.7, 11]] as const)
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * i) / (n - 1);
      const p = headYP(a, pitch, 0.02);
      const o = mesh(curl, silver[k++ % 2], hair, [p.x, p.y, p.z]);
      const out = p.clone().sub(V(0, 0.38, 0.06)).normalize();
      o.quaternion.setFromUnitVectors(V(0, 0, 1), out);
      o.rotateZ(i * 1.3 + pitch * 4);
    }
  pack(hair);
  for (const s of [1, -1]) {
    const e = headYP(1.16 * s, -0.42, 0.05);
    mesh(ball(), gold(), head, [e.x, e.y + 0.04, e.z], [0, 0, 0], [0.018, 0.018, 0.018]);
    mesh(ball(), pearl(), head, [e.x, e.y, e.z], [0, 0, 0], [0.036, 0.042, 0.036]);
  }
  // the crown
  const crown = group(cat.anchors.headTop, parts, [0, -0.15, 0.0], [-0.1, 0, 0], 1.06);
  mesh(once('ldCrownFur', () => furGeo(ringAt(0.4, 0.0, 36), 0.05, { n: 480, len: 0.035, closed: true, seed: 15 })), fur, crown);
  mesh(once('ldCrownBand', () => lathe([[0.385, 0.03], [0.41, 0.03], [0.42, 0.05], [0.41, 0.065], [0.412, 0.14], [0.424, 0.155], [0.41, 0.17], [0.385, 0.17]], 64)), gold(), crown);
  mesh(once('ldCrownVelvet', () => lathe(smoothProf([[0.375, 0.1], [0.4, 0.24], [0.33, 0.38], [0.15, 0.42], [0.001, 0.36]], 26), 48)), felt('#5a2bb0', '#d8b8ff'), crown);
  const stones = ['#e0204a', '#2f6bff', '#18a86a', '#ffffff'];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    const big = i % 2 === 0;
    mesh(ball(), big ? gemstone(stones[(i / 2) % 4]) : pearl(), crown, [Math.sin(a) * 0.415, 0.102, Math.cos(a) * 0.415], [0, a, 0], big ? [0.036, 0.03, 0.02] : [0.018, 0.018, 0.016]);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const leaf = group(crown, parts, [Math.sin(a) * 0.408, 0.17, Math.cos(a) * 0.408], [0, a, 0]);
    if (i % 2) {
      for (const [x, y, r] of [[0, 0.085, 0.034], [-0.042, 0.045, 0.028], [0.042, 0.045, 0.028]]) mesh(ball(), gold(), leaf, [x, y, 0], [0, 0, 0], [r, r * 1.15, 0.016]);
      mesh(ball(), pearl(), leaf, [0, 0.135, 0], [0, 0, 0], [0.018, 0.018, 0.018]);
    } else {
      const paw = group(leaf, parts, [0, 0.075, 0]);
      pawCrest(paw, gold(), 0.085, 0);
    }
    pack(leaf);
  }
  for (const r of [0, H]) {
    const arch = Array.from({ length: 21 }, (_, i) => {
      const u = (i / 20) * 2 - 1;
      return V(0.405 * u * (1 + 0.06 * (1 - u * u)), 0.17 + 0.33 * (1 - Math.abs(u) ** 2.6) - 0.045 * Math.exp(-u * u * 40), 0).applyAxisAngle(V(0, 1, 0), r);
    });
    mesh(once('ldArch' + r, () => tube(arch, 0.02, 80, 9)), gold(), crown);
    arch.forEach((p, i) => i % 2 === 1 && mesh(ball(), pearl(), crown, [p.x * 1.035, p.y + 0.02, p.z * 1.035], [0, 0, 0], [0.018, 0.018, 0.018]));
  }
  mesh(ball(), gold(), crown, [0, 0.5, 0], [0, 0, 0], [0.056, 0.056, 0.056]);
  mesh(ball(), gemstone('#e0204a'), crown, [0, 0.575, 0], [0, 0, 0], [0.034, 0.04, 0.034]);
  pack(crown);
  // her handbag, and the smallest member of the family
  const bag = group(cat.root, parts, [-0.86, 0, 0.36], [0, 0.35, 0]);
  mesh(once('ldBag', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.19, 0.02);
    s.lineTo(0.19, 0.02);
    s.quadraticCurveTo(0.2, 0.2, 0.14, 0.26);
    s.lineTo(-0.14, 0.26);
    s.quadraticCurveTo(-0.2, 0.2, -0.19, 0.02);
    return cutout(s, 0.1, 0.022, 10, 4).translate(0, 0, -0.05);
  }), gloss('#1f1830', 0.12), bag);
  mesh(once('ldBagRim', () => new THREE.BoxGeometry(0.31, 0.024, 0.16)), gold(), bag, [0, 0.275, 0]);
  mesh(ball(), gold(), bag, [0, 0.27, 0.085], [0, 0, 0], [0.028, 0.028, 0.02]);
  mesh(once('ldBagGrip', () => tube([V(-0.11, 0.28, 0), V(-0.1, 0.42, 0), V(0, 0.47, 0), V(0.1, 0.42, 0), V(0.11, 0.28, 0)], 0.015, 40, 8)), gloss('#1f1830', 0.12), bag);
  pack(bag);
  const pup = group(cat.root, parts, [0.9, 0, 0.4], [0, -0.42, 0], 0.92);
  const tan = gloss('#e79a4c', 0.6);
  const white = gloss('#fff8ee', 0.6);
  mesh(ball(), tan, pup, [0, 0.17, -0.08], [0.1, 0, 0], [0.125, 0.12, 0.19]);
  mesh(ball(), white, pup, [0, 0.16, 0.05], [0, 0, 0], [0.1, 0.11, 0.09]);
  for (const [x, z] of [[0.065, 0.06], [-0.065, 0.06], [0.075, -0.19], [-0.075, -0.19]]) mesh(once('ldPupLeg', () => new THREE.CapsuleGeometry(0.034, 0.04, 4, 12)), white, pup, [x, 0.05, z]);
  const nose = group(pup, parts, [0, 0.33, 0.09]);
  mesh(ball(), tan, nose, [0, 0, 0], [0, 0, 0], [0.115, 0.1, 0.105]);
  mesh(ball(), white, nose, [0, -0.03, 0.08], [0, 0, 0], [0.055, 0.045, 0.062]);
  mesh(ball(), white, nose, [0, 0.03, 0.075], [0, 0, 0], [0.022, 0.06, 0.04]);
  mesh(ball(), gloss('#1a1020', 0.15), nose, [0, -0.012, 0.14], [0, 0, 0], [0.02, 0.015, 0.014]);
  for (const s of [1, -1]) {
    mesh(ball(), gloss('#1a1020', 0.1), nose, [0.045 * s, 0.022, 0.09], [0, 0, 0], [0.016, 0.019, 0.012]);
    mesh(once('ldPupEar', () => new THREE.ConeGeometry(0.05, 0.13, 14).scale(1, 1, 0.5)), tan, nose, [0.07 * s, 0.115, -0.01], [0, 0, -0.22 * s]);
  }
  pack(nose);
  mesh(once('ldPupBow', () => new THREE.TorusGeometry(0.092, 0.016, 8, 26).rotateX(1.3)), satin('#2350c8'), pup, [0, 0.245, 0.06]);
  const wag = mesh(ball(), tan, pup, [0, 0.24, -0.27], [0, 0, 0], [0.03, 0.055, 0.03]);
  wag.userData.loose = true;
  pack(pup);
  // roses on a red carpet
  floorLight(cat, parts, make('ldCarpet', 512, (g, s) => {
    g.translate(s / 2, s / 2);
    const r = g.createRadialGradient(0, 0, s * 0.1, 0, 0, s * 0.47);
    r.addColorStop(0, 'rgba(190,20,60,.9)');
    r.addColorStop(0.86, 'rgba(160,10,50,.75)');
    r.addColorStop(0.95, 'rgba(255,205,90,.9)');
    r.addColorStop(1, 'rgba(255,205,90,0)');
    g.fillStyle = r;
    g.fillRect(-s / 2, -s / 2, s, s);
    for (let i = 0; i < 20; i++) {
      g.save();
      g.rotate((i / 20) * TAU);
      drawStar(g, 0, -s * 0.37, 13, 5, 'rgba(255,220,130,.9)');
      g.restore();
    }
  }), '#ffffff', 2.75);
  const petals = drift(cat.root, parts, { map: petalDot(), colors: ['#ff6f94', '#ffd0dc', '#ffffff'], n: 16, inner: 0.7, radius: 1.3, height: 2.5, size: 0.1, speed: -0.09, swirl: 0.2, sway: 0.12, spin: 1.4, flip: true });
  return (t) => {
    petals(t);
    wag.rotation.z = Math.sin(t * 13) * 0.6;
    nose.rotation.z = Math.sin(t * 1.4) * 0.12;
    nose.rotation.y = Math.sin(t * 0.7) * 0.4;
  };
};

/* ================================================================== */
/* Palace Guard                                                         */
/* ================================================================== */

const palaceGuard: SkinBuilder = (cat, parts) => {
  const tunic = wears('ldTunic', () => woven('ldTunicT', '#c8102e', (g, s) => {
    g.fillStyle = 'rgba(80,0,20,.28)';
    for (let i = 0; i < 12; i++) g.fillRect(((i + 0.5) * s) / 12, 0, 3, s);
    // white piping down the front
    g.fillStyle = '#fff6ea';
    g.fillRect(s / 2 - 26, 0, 9, s);
  }), { roughness: 0.85, sheen: 0.9, sheenColor: new THREE.Color('#ff8a8a'), sheenRoughness: 0.45 });
  parts.push(bodyShell(cat, tunic, 0.032, 0.98));
  hindParts(cat, parts, felt('#1b2340', '#6a7ac0'), gloss('#120f1a', 0.12));
  const body = group(cat.anchors.body, parts);
  const white = gloss('#fffaf2', 0.3);
  mesh(once('ldWhiteBelt', () => slab(90, 4, (u, v, side) => onBody(u * TAU, 0.3 + v * 0.1, 0.05 + (side ? 0.014 : 0)))), white, body);
  const buckle = onBody(0, 0.35, 0.08);
  mesh(once('ldBuckle', () => lathe([[0.001, 0.018], [0.055, 0.018], [0.066, 0.008], [0.066, 0], [0.001, 0]], 32).rotateX(H)), gold(), body, [buckle.x, buckle.y, buckle.z]);
  const crest = group(body, parts, [buckle.x, buckle.y, buckle.z + 0.02]);
  pawCrest(crest, gloss('#8a5a12', 0.3), 0.05, 0);
  // eight brass buttons, in pairs
  for (const y of [0.5, 0.56, 0.74, 0.8]) {
    const p = onBody(0.05, y, 0.055);
    mesh(ball(), gold(), body, [p.x, p.y, p.z], [0, 0, 0], [0.024, 0.024, 0.018]);
  }
  mesh(belt('ldGuardHem', 0.03, 0.024, 0.036), white, body);
  pack(body);
  const neck = group(cat.anchors.neck, parts, [0, -0.02, 0], [0.16, 0, 0]);
  mesh(once('ldCollar', () => lathe([[0.4, -0.07], [0.425, -0.06], [0.41, 0.05], [0.39, 0.055]], 48)), felt('#22348a', '#8fa4ff'), neck);
  for (const y of [-0.06, 0.05]) mesh(once('ldCollarE' + y, () => new THREE.TorusGeometry(y < 0 ? 0.424 : 0.408, 0.012, 8, 60).rotateX(H)), white, neck, [0, y, 0]);
  for (const s of [1, -1]) {
    const leaf = group(neck, parts, [Math.sin(0.34 * s) * 0.425, -0.005, Math.cos(0.34) * 0.425], [0, 0.34 * s, 0]);
    pawCrest(leaf, gold(), 0.055, 0);
  }
  pack(neck);
  frontLegs(cat, parts, (g, side) => {
    mesh(cuff('ldGuardS', [[0.135, 0.02], [0.142, -0.2], [0.148, -0.44]]), felt('#c8102e', '#ff8a8a'), g);
    // epaulettes with a fringe
    mesh(once('ldEpau', () => new THREE.SphereGeometry(0.17, 28, 12, 0, TAU, 0, 1.15).scale(1, 0.55, 1)), felt('#22348a', '#8fa4ff'), g, [0.015 * side, 0.0, 0]);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU;
      mesh(once('ldFringe', () => new THREE.CapsuleGeometry(0.013, 0.05, 3, 8)), i % 2 ? white : gold(), g, [0.015 * side + Math.sin(a) * 0.158, 0.012, Math.cos(a) * 0.158]);
    }
    mesh(once('ldGuardC', () => lathe([[0.15, -0.47], [0.168, -0.465], [0.166, -0.35], [0.15, -0.345]], 34)), felt('#22348a', '#8fa4ff'), g);
    for (const y of [-0.37, -0.41, -0.45]) mesh(ball(), gold(), g, [0.09 * side, y, 0.142], [0, 0, 0], [0.013, 0.013, 0.01]);
    mesh(ball(), white, g, [0, -0.71, 0.05], [0, 0, 0], [0.142, 0.105, 0.158]);
    mesh(cuff('ldGuardG', [[0.13, -0.5], [0.128, -0.62]]), white, g);
  });
  // the tall fur hat
  const head = onHead(cat, parts);
  const hat = group(cat.anchors.headTop, parts, [0, -0.2, -0.02], [-0.08, 0, 0]);
  hat.scale.set(0.97, 1.24, 0.97);
  const black = furMat('ldBear', '#2d2738', '#8f86b8');
  mesh(once('ldBearIn', () => lathe(smoothProf([[0.5, 0], [0.56, 0.25], [0.56, 0.55], [0.43, 0.82], [0.2, 0.93], [0.001, 0.95]], 40), 48)), felt('#241f2e', '#6a6288'), hat);
  for (const [i, [R, y, r]] of ([[0.5, 0.02, 0.09], [0.535, 0.13, 0.1], [0.555, 0.25, 0.1], [0.562, 0.38, 0.1], [0.55, 0.51, 0.1], [0.51, 0.63, 0.1], [0.44, 0.74, 0.1], [0.33, 0.84, 0.1], [0.19, 0.9, 0.1], [0.06, 0.93, 0.09]] as const).entries()) mesh(once('ldBear' + i, () => furGeo(ringAt(R, y, 34), r, { n: Math.round(240 + R * 900), len: 0.085, closed: true, seed: 40 + i })), black, hat);
  const star = group(hat, parts, [0, 0.24, 0.66], [0.04, 0, 0]);
  star.scale.set(1, 0.8, 1);
  mesh(once('ldHatStar', () => {
    const s = new THREE.Shape();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      const q = i % 2 ? 0.075 : 0.13;
      if (i) s.lineTo(Math.sin(a) * q, Math.cos(a) * q);
      else s.moveTo(0, q);
    }
    s.closePath();
    return cutout(s, 0.015, 0.012, 3, 2);
  }), gold(), star);
  pawCrest(star, gloss('#c8102e', 0.3), 0.062, 0.035);
  pack(star);
  // a red plume at the side, and a golden chain under his chin
  const plume = group(hat, parts, [0.6, 0.2, 0.06], [0, 0, -0.16]);
  mesh(once('ldPlume', () => furGeo([V(0, 0, 0), V(0.03, 0.16, 0), V(0.02, 0.34, 0), V(-0.02, 0.46, 0)], 0.055, { n: 420, len: 0.075, seed: 61 })), furMat('ldPlumeM', '#e8203c', '#ff9aa4'), plume);
  mesh(once('ldPlumeR', () => lathe([[0.03, -0.05], [0.055, -0.04], [0.06, 0], [0.04, 0.03]], 24)), gold(), plume);
  pack(hat);
  const chin = Array.from({ length: 15 }, (_, i) => (i / 14) * 2 - 1).map((u) => {
    const p = headYP(u * 1.18, -0.62 + 1.2 * Math.abs(u) ** 2.2, 0.03);
    return p;
  });
  for (let i = 0; i < chin.length - 1; i++) chain(head, chin[i], chin[i + 1], 0.002, 3, 0.02);
  pack(head);
  // his sentry box stands behind him
  const hut = group(cat.root, parts, [0, 0, -0.72]);
  const blue = wears('ldHutM', () => woven('ldHutT', '#22348a', (g, s) => {
    g.fillStyle = 'rgba(0,0,30,.35)';
    for (let i = 0; i < 9; i++) g.fillRect(((i + 0.5) * s) / 9, 0, 4, s);
  }), { roughness: 0.5, clearcoat: 0.6 });
  const trim = gloss('#fff6ea', 0.35);
  for (const s of [1, -1]) {
    mesh(boxy(0.62, 2.1, 0.07, 0.02), blue, hut, [0.82 * s, 1.05, -0.05], [0, H, 0]);
    mesh(boxy(0.1, 2.12, 0.09, 0.03), trim, hut, [0.82 * s, 1.06, 0.28]);
  }
  mesh(boxy(1.64, 2.1, 0.06, 0.02), blue, hut, [0, 1.05, -0.36]);
  mesh(once('ldHutArch', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.87, 1.72);
    s.lineTo(-0.87, 2.16);
    s.lineTo(0, 2.66);
    s.lineTo(0.87, 2.16);
    s.lineTo(0.87, 1.72);
    s.absarc(0, 1.6, 0.78, 0.16, Math.PI - 0.16, false);
    s.closePath();
    return cutout(s, 0.05, 0.015, 20, 3);
  }), mat('ldHutFront', () => new THREE.MeshPhysicalMaterial({ color: '#22348a', roughness: 0.5, clearcoat: 0.6 })), hut, [0, 0, 0.27]);
  for (const s of [1, -1]) mesh(boxy(1.08, 0.08, 0.8, 0.02), gloss('#8f98b8', 0.35), hut, [0.46 * s, 2.44, 0], [0, 0, -0.52 * s]);
  mesh(ball(), gold(), hut, [0, 2.75, 0.05], [0, 0, 0], [0.075, 0.075, 0.075]);
  mesh(once('ldHutSpike', () => new THREE.ConeGeometry(0.03, 0.16, 12)), gold(), hut, [0, 2.88, 0.05]);
  const shield = group(hut, parts, [0, 2.2, 0.36]);
  mesh(once('ldShield', () => lathe([[0.001, 0.02], [0.13, 0.02], [0.15, 0.006], [0.15, -0.01], [0.001, -0.01]], 40).rotateX(H)), gold(), shield);
  pawCrest(shield, gloss('#c8102e', 0.3), 0.11, 0.025);
  pack(hut);
  // and a drum, for the changing of the guard
  const drum = group(cat.root, parts, [0.92, 0, 0.42], [0, -0.3, 0]);
  mesh(once('ldDrum', () => new THREE.CylinderGeometry(0.2, 0.2, 0.26, 40, 1, true)), gloss('#c8102e', 0.25), drum, [0, 0.17, 0]);
  for (const y of [0.05, 0.3]) mesh(once('ldDrumR', () => new THREE.TorusGeometry(0.205, 0.022, 10, 44).rotateX(H)), gold(), drum, [0, y, 0]);
  mesh(once('ldDrumTop', () => new THREE.CylinderGeometry(0.195, 0.195, 0.012, 36)), white, drum, [0, 0.31, 0]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const b = ((i + 0.5) / 12) * TAU;
    for (const [p, q] of [[a, b], [b, a + TAU / 12]]) mesh(tube([V(Math.sin(p) * 0.21, p === a ? 0.3 : 0.05, Math.cos(p) * 0.21), V(Math.sin(q) * 0.21, p === a ? 0.05 : 0.3, Math.cos(q) * 0.21)], 0.007, 3, 5), white, drum);
  }
  const sticks = [1, -1].map((s) => {
    const k = group(drum, parts, [0.06 * s, 0.33, 0.12], [0, 0, 0]);
    mesh(once('ldStick', () => new THREE.CylinderGeometry(0.009, 0.013, 0.26, 8).rotateX(H).translate(0, 0, 0.1)), gloss('#c98f56', 0.45), k);
    mesh(ball(), gloss('#e0b07a', 0.4), k, [0, 0, -0.03], [0, 0, 0], [0.02, 0.018, 0.024]);
    pack(k);
    return { k, s };
  });
  pack(drum);
  return (t) => {
    // a roll on the drum, then silence. He does not move a whisker
    const roll = t % 6 < 2.2;
    for (const { k, s } of sticks) {
      k.rotation.x = -0.12 - (roll ? Math.max(0, Math.sin(t * 22 + (s > 0 ? 0 : Math.PI))) * 0.3 : 0.05);
      k.rotation.y = 0.35 * s;
    }
    plume.rotation.z = -0.16 + Math.sin(t * 1.9) * 0.04;
  };
};

/* ================================================================== */
/* Whiskerwick: Barnaby Wick and Juniper Quill                          */
/* ================================================================== */

/** a wizard's hat with a bend in it: `lean` sideways, `brim` how wide */
function pointyHat(key: string, lean: number, brim: number, tall: number) {
  const cone = once(key + 'C', () => {
    const g = lathe(smoothProf([[0.4, 0], [0.36, 0.14], [0.26, 0.38], [0.15, 0.62], [0.07, 0.82], [0.001, 0.92]], 50), 60);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const v = p.getY(i) / 0.92;
      const crease = 1 + 0.07 * Math.sin(v * 21 + Math.atan2(p.getX(i), p.getZ(i))) * Math.sin(v * Math.PI);
      const b = Math.max(0, v - 0.32);
      p.setXYZ(i, p.getX(i) * crease + lean * b * b * 1.7, p.getY(i) * tall - Math.abs(lean) * b * b * 0.5, p.getZ(i) * crease - 0.12 * b);
    }
    g.computeVertexNormals();
    return uvs(g, 3, 1);
  });
  const rim = once(key + 'B', () => {
    const g = lathe([[0.375, 0.015], [0.46, 0.0], [brim * 0.8, -0.02], [brim, 0.0], [brim * 0.985, 0.018], [brim * 0.8, 0.004], [0.4, 0.03]], 90);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getX(i), p.getZ(i));
      const r = Math.max(0, Math.hypot(p.getX(i), p.getZ(i)) - 0.4);
      p.setY(i, p.getY(i) + r * (0.22 * Math.sin(a * 3 + lean) + 0.1 * Math.cos(a * 2)) - r * 0.12);
    }
    g.computeVertexNormals();
    return uvs(g, 5, 0.4);
  });
  return { cone, rim };
}

/** the school's badge: a crescent moon that holds a paw */
function badge(parent: THREE.Object3D, parts: THREE.Object3D[], p: THREE.Vector3, r: [number, number, number], size: number, field: string) {
  const g = group(parent, parts, [p.x, p.y, p.z], r, size);
  mesh(once('ldBadge', () => lathe([[0.001, 0.12], [0.86, 0.12], [0.93, 0.2], [1.04, 0.2], [1.1, 0.08], [1.1, 0], [0.001, 0]], 44).rotateX(H)), gold(), g);
  mesh(once('ldBadgeF', () => new THREE.CylinderGeometry(0.86, 0.86, 0.03, 40).rotateX(H)), gloss(field, 0.3), g, [0, 0, 0.13]);
  mesh(once('ldBadgeM', () => {
    const s = new THREE.Shape();
    s.absarc(0, 0, 0.72, 0.75, TAU - 0.75, false);
    s.absarc(0.3, 0, 0.55, TAU - 1.12, 1.12, true);
    return cutout(s, 0.04, 0.03, 24, 2);
  }), gloss('#fff3c4', 0.25, { emissive: new THREE.Color('#ffcf5a'), emissiveIntensity: 0.35 }), g, [0, 0, 0.14]);
  const paw = group(g, parts, [0.2, 0, 0.17]);
  pawCrest(paw, gold(), 0.42, 0);
  pack(g);
  return g;
}

const barnabyWick: SkinBuilder = (cat, parts) => {
  const copper = mat('ldCopper', () => new THREE.MeshStandardMaterial({ color: '#d98a4a', metalness: 0.9, roughness: 0.3, envMapIntensity: 1.4 }));
  const moons = (key: string, base: string) =>
    woven(key, base, (g, s) => {
      const d = g.createLinearGradient(0, 0, 0, s);
      d.addColorStop(0, 'rgba(0,25,40,.55)');
      d.addColorStop(1, 'rgba(60,200,190,.22)');
      g.fillStyle = d;
      g.fillRect(0, 0, s, s);
      const r = dice(21);
      for (let i = 0; i < 46; i++) {
        const x = r() * s;
        const y = r() * s;
        const q = 11 + r() * 13;
        g.fillStyle = '#e8a05e';
        g.beginPath();
        if (i % 3) {
          const a = r() * TAU;
          g.arc(x, y, q, a, a + 4.4);
          g.arc(x + Math.cos(a + 2.2 + Math.PI) * q * 0.55, y + Math.sin(a + 2.2 + Math.PI) * q * 0.55, q * 0.78, a + 4.1, a + 0.3, true);
        } else g.arc(x, y, q * 0.24, 0, TAU);
        g.fill();
      }
    });
  // a mustard waistcoat over a striped shirt
  parts.push(bodyShell(cat, wears('ldVest', () => woven('ldVestT', '#fff4e2', (g, s) => {
    for (let i = 0; i < 40; i++) {
      g.fillStyle = 'rgba(30,120,130,.35)';
      g.fillRect((i * s) / 40, 0, s / 110, s);
    }
    g.fillStyle = '#d9a02c';
    g.beginPath();
    g.moveTo(0, s * 0.12);
    g.lineTo(s * 0.4, s * 0.02);
    g.lineTo(s * 0.5, s * 0.34);
    g.lineTo(s * 0.6, s * 0.02);
    g.lineTo(s, s * 0.12);
    g.lineTo(s, s);
    g.lineTo(0, s);
    g.fill();
    g.strokeStyle = 'rgba(120,70,0,.6)';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(s / 2, s * 0.34);
    g.lineTo(s / 2, s);
    g.stroke();
    g.fillStyle = 'rgba(120,70,0,.16)';
    for (let y = 0; y < 30; y++) for (let x = 0; x < 40; x++) if ((x + y) % 2) g.fillRect((x * s) / 40, s * 0.3 + (y * s) / 42, s / 44, s / 46);
  }), { roughness: 0.85 }), 0.026, 0.98));
  hindParts(cat, parts, felt('#0f5a64', '#7fe0d8'), gloss('#5a3218', 0.4));
  const body = group(cat.anchors.body, parts);
  for (const y of [0.34, 0.46, 0.58]) {
    const p = onBody(0, y, 0.044);
    mesh(ball(), copper, body, [p.x, p.y, p.z], [0, 0, 0], [0.024, 0.024, 0.016]);
  }
  // a belt full of little bottles
  mesh(once('ldPotionBelt', () => tube(Array.from({ length: 48 }, (_, i) => (i / 48) * TAU).map((a) => onBody(a, 0.24 + 0.05 * Math.sin(a), 0.05)), 0.032, 150, 9, true)), gloss('#6b3a1c', 0.5), body);
  pack(body);
  const brews = ([[-0.78, '#7dff6a'], [-0.42, '#ff7ad0'], [0.42, '#5ad4ff'], [0.8, '#ffc23a']] as const).map(([a, c], i) => {
    const p = onBody(a, 0.24 + 0.05 * Math.sin(a), 0.095);
    const b = group(cat.anchors.body, parts, [p.x, p.y, p.z], [0, a, 0], 1.12);
    mesh(once('ldFlask', () => lathe(smoothProf([[0.001, -0.085], [0.05, -0.08], [0.062, -0.035], [0.045, 0.012], [0.02, 0.03], [0.02, 0.06], [0.028, 0.065]], 26), 28)), mat('ldGlass', () => new THREE.MeshPhysicalMaterial({ color: '#e8fbff', transparent: true, opacity: 0.35, roughness: 0.03, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide })), b).userData.loose = true;
    const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1, roughness: 0.25 });
    mesh(once('ldBrew', () => lathe(smoothProf([[0.001, -0.078], [0.044, -0.073], [0.055, -0.035], [0.042, 0.004], [0.001, 0.006]], 18), 24)), m, b);
    mesh(once('ldCork', () => new THREE.CylinderGeometry(0.024, 0.019, 0.04, 14)), gloss('#c98f56', 0.8), b, [0, 0.078, 0]);
    return { m, i };
  });
  // a big floppy bow
  const bow = group(cat.anchors.neck, parts, [0, -0.13, 0.43], [-0.2, 0, 0]);
  const silk = satin('#ff8a3a');
  for (const s of [1, -1]) {
    mesh(once('ldBowL', () => new THREE.SphereGeometry(1, 24, 16)), silk, bow, [0.1 * s, 0.01, 0], [0, 0, 0.28 * s], [0.105, 0.066, 0.04]);
    mesh(once('ldBowE' + s, () => slab(4, 12, (u, v, side) => V((u - 0.5) * (0.06 + 0.04 * v) + 0.075 * s * v, -0.03 - 0.17 * v, 0.02 * Math.sin(v * 5) + (side ? 0.01 : 0)))), silk, bow);
  }
  mesh(ball(), satin('#e06a1c'), bow, [0, 0, 0.02], [0, 0, 0], [0.036, 0.04, 0.032]);
  pack(bow);
  // the cloak: worn at the hem, with a patch he sewed on himself
  const cloak = group(cat.anchors.neck, parts, [0, 0, -0.02]);
  const d = drape({ arc: 4.1, path: [[0.38, 0.03], [0.58, -0.13], [0.76, -0.42], [0.9, -0.7], [1.04, -0.86], [1.2, -0.905]], folds: 9, amp: 0.085, dag: 19 });
  mesh(d.geo, mat('ldWickM', () => new THREE.MeshPhysicalMaterial({ map: moons('ldWickT', '#0f6a74'), vertexColors: true, roughness: 0.85, sheen: 0.8, sheenColor: new THREE.Color('#8ff0e4'), side: THREE.DoubleSide })), cloak);
  for (const e of [d.left, d.right]) mesh(tube(e, 0.02, 50, 8), copper, cloak);
  mesh(once('ldWickCollar', () => lathe(smoothProf([[0.4, -0.02], [0.47, 0.04], [0.56, 0.12], [0.6, 0.11]], 16), 56, 0.7, TAU - 1.4)), felt('#0b4a54', '#7fe0d8'), cloak);
  pack(cloak);
  badge(cat.anchors.body, parts, onBody(0.52, 0.62, 0.075), [-0.2, 0.52, 0], 0.062, '#0f6a74');
  frontLegs(cat, parts, (g) => {
    mesh(cuff('ldWickS', [[0.135, 0.02], [0.145, -0.2], [0.168, -0.44], [0.175, -0.45]]), mat('ldWickSl', () => new THREE.MeshPhysicalMaterial({ map: moons('ldWickT', '#0f6a74'), roughness: 0.85, side: THREE.DoubleSide })), g);
    mesh(once('ldWickCf', () => new THREE.TorusGeometry(0.17, 0.018, 9, 34).rotateX(H)), copper, g, [0, -0.45, 0]);
    mesh(ball(), gloss('#5a3218', 0.4), g, [0, -0.71, 0.05], [0, 0, 0], [0.142, 0.108, 0.162]);
    for (const y of [-0.63, -0.67]) mesh(once('ldLace' + y, () => tube([V(-0.06, y, 0.12), V(0, y + 0.012, 0.145), V(0.06, y, 0.12)], 0.009, 12, 6)), copper, g);
  });
  // the hat: crooked, with a candle on the brim that never drips where it should
  const hat = group(cat.anchors.headTop, parts, [0.02, -0.12, 0], [-0.14, 0, 0.09]);
  const { cone, rim } = pointyHat('ldWickH', 0.62, 0.74, 1);
  const cloth = mat('ldWickHM', () => new THREE.MeshPhysicalMaterial({ map: moons('ldWickHT', '#0f6a74'), roughness: 0.85, sheen: 0.8, sheenColor: new THREE.Color('#8ff0e4'), side: THREE.DoubleSide }));
  mesh(cone, cloth, hat);
  mesh(rim, cloth, hat);
  mesh(once('ldWickBand', () => lathe([[0.412, 0.02], [0.402, 0.06], [0.386, 0.105]], 56)), gloss('#6b3a1c', 0.5), hat);
  mesh(once('ldWickBuckle', () => new THREE.TorusGeometry(0.052, 0.014, 8, 4).rotateZ(Math.PI / 4)), copper, hat, [0, 0.062, 0.41]);
  mesh(once('ldHatPatch', () => boxy(0.15, 0.13, 0.012, 0.02)), felt('#d9a02c'), hat, [-0.2, 0.3, 0.27], [-0.35, -0.62, 0.2]);
  const wax = gloss('#fff3dc', 0.4);
  const candle = group(hat, parts, [0.52, -0.02, 0.27], [0.1, 0, -0.08]);
  mesh(once('ldCandle', () => new THREE.CylinderGeometry(0.05, 0.056, 0.2, 22)), wax, candle, [0, 0.12, 0]);
  for (const [a, y] of [[0.4, 0.1], [2.1, 0.06], [3.7, 0.12], [5.2, 0.07]]) mesh(once('ldDrip', () => new THREE.CapsuleGeometry(0.014, 0.07, 4, 8)), wax, candle, [Math.sin(a) * 0.052, y + 0.05, Math.cos(a) * 0.052]);
  mesh(once('ldPuddle', () => new THREE.SphereGeometry(1, 20, 10)), wax, candle, [0, 0.02, 0], [0, 0, 0], [0.09, 0.022, 0.085]);
  mesh(once('ldCandleW', () => new THREE.CylinderGeometry(0.005, 0.005, 0.04, 5)), gloss('#2a1c14', 0.8), candle, [0, 0.235, 0]);
  pack(candle);
  const flame = mesh(once('ldFlame', () => lathe(smoothProf([[0.001, 0], [0.03, 0.03], [0.026, 0.07], [0.001, 0.13]], 18), 18)), new THREE.MeshBasicMaterial({ color: '#ffd76a' }), candle, [0, 0.24, 0]);
  flame.castShadow = false;
  const light = glowSprite('#ffb84a', 0.55, 0.75);
  light.position.set(0, 0.3, 0);
  candle.add(light);
  pack(hat);
  // today's lesson bubbles over
  const kettle = group(cat.root, parts, [-0.9, 0, 0.36], [0, 0.3, 0]);
  mesh(once('ldKettle', () => lathe(smoothProf([[0.05, 0.07], [0.2, 0.1], [0.255, 0.22], [0.215, 0.35], [0.19, 0.38]], 28), 44)), copper, kettle);
  mesh(once('ldKettleR', () => new THREE.TorusGeometry(0.2, 0.026, 12, 44).rotateX(H)), copper, kettle, [0, 0.385, 0]);
  for (let i = 0; i < 3; i++) mesh(once('ldKettleL', () => new THREE.CapsuleGeometry(0.022, 0.09, 4, 10)), copper, kettle, [Math.sin((i / 3) * TAU) * 0.15, 0.06, Math.cos((i / 3) * TAU) * 0.15], [Math.cos((i / 3) * TAU) * -0.3, 0, Math.sin((i / 3) * TAU) * 0.3]);
  const slime = new THREE.MeshStandardMaterial({ color: '#8aff5a', emissive: '#4fe02a', emissiveIntensity: 0.9, roughness: 0.15 });
  mesh(once('ldSlime', () => new THREE.CylinderGeometry(0.185, 0.185, 0.02, 36)), slime, kettle, [0, 0.38, 0]);
  const blobs = Array.from({ length: 6 }, (_, i) => mesh(ball(), slime, kettle, [Math.sin(i * 2.4) * 0.11, 0.385, Math.cos(i * 2.4) * 0.11]));
  for (const b of blobs) b.userData.loose = true;
  pack(kettle);
  const steam = drift(cat.root, parts, { map: bubbleDot(), colors: ['#b8ff8a', '#d9ffb8', '#8affc0'], n: 15, inner: 0.0, radius: 0.2, height: 1.35, size: 0.11, speed: 0.26, swirl: 0.5, sway: 0.07, spin: 0.3 });
  parts[parts.length - 1].position.set(-0.9, 0.42, 0.36);
  const magic = embers(cat.root, parts, { color: '#8aff9a', hot: '#ffffff', n: 16, radius: 1.05, height: 2.1, size: 0.028, speed: 0.12, swirl: 0.6 });
  return (t) => {
    steam(t);
    magic(t);
    flame.scale.set(1 + Math.sin(t * 17) * 0.09, 1 + Math.sin(t * 13) * 0.16, 1);
    flame.rotation.z = Math.sin(t * 5) * 0.12;
    light.material.opacity = 0.6 + Math.sin(t * 15) * 0.1;
    for (const { m, i } of brews) m.emissiveIntensity = 0.7 + 0.5 * Math.sin(t * 2 + i * 1.7);
    blobs.forEach((b, i) => {
      const k = (t * 0.8 + i * 0.37) % 1;
      const r = Math.sin(k * Math.PI) * 0.055;
      b.scale.set(r + 0.001, r * 0.9 + 0.001, r + 0.001);
    });
  };
};

const juniperQuill: SkinBuilder = (cat, parts) => {
  const silver = mat('ldSilver', () => new THREE.MeshStandardMaterial({ color: '#eef0fb', metalness: 0.8, roughness: 0.2, envMapIntensity: 1.6 }));
  const night = (key: string, base: string) =>
    woven(key, base, (g, s) => {
      const d = g.createLinearGradient(0, 0, 0, s);
      d.addColorStop(0, 'rgba(28,8,60,.7)');
      d.addColorStop(0.7, 'rgba(150,70,170,.2)');
      d.addColorStop(1, 'rgba(255,150,200,.35)');
      g.fillStyle = d;
      g.fillRect(0, 0, s, s);
      // constellations of her own: the fish, the paw, the ball of wool
      const r = dice(33);
      const figures: [number, number][][] = [
        [[0, 0], [30, -22], [68, -20], [92, 2], [66, 24], [30, 24], [0, 0], [-26, -20], [-26, 22], [0, 0]],
        [[0, 0], [22, -34], [56, -44], [88, -26], [98, 8]],
        [[0, 0], [36, 14], [52, 48], [30, 80], [-8, 76], [-24, 40], [0, 0]],
        [[0, 0], [24, 30], [58, 26], [78, 58], [116, 50]],
      ];
      for (let i = 0; i < 20; i++) {
        const x = ((i % 5) + 0.12 + r() * 0.4) * (s / 5);
        const y = (Math.floor(i / 5) + 0.35 + r() * 0.35) * (s / 4);
        const f = figures[i % 4];
        g.strokeStyle = 'rgba(225,230,255,.6)';
        g.lineWidth = 2.5;
        g.beginPath();
        f.forEach(([a, b], k) => (k ? g.lineTo(x + a, y + b) : g.moveTo(x + a, y + b)));
        g.stroke();
        for (const [a, b] of f) drawStar(g, x + a, y + b, 9, 3.4, '#ffffff');
      }
      for (let i = 0; i < 420; i++) {
        g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.6})`;
        g.beginPath();
        g.arc(r() * s, r() * s, 0.8 + r() * 1.6, 0, TAU);
        g.fill();
      }
    });
  parts.push(bodyShell(cat, wears('ldQuillB', () => woven('ldQuillBT', '#fff6f0', (g, s) => {
    g.fillStyle = '#5c2f78';
    g.beginPath();
    g.moveTo(0, s * 0.05);
    g.lineTo(s * 0.44, 0);
    g.lineTo(s * 0.5, s * 0.26);
    g.lineTo(s * 0.56, 0);
    g.lineTo(s, s * 0.05);
    g.lineTo(s, s);
    g.lineTo(0, s);
    g.fill();
    // a pleated skirt from the waist down
    for (let i = 0; i < 36; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,190,240,.16)' : 'rgba(20,0,50,.3)';
      g.fillRect((i * s) / 36, s * 0.62, s / 36, s);
    }
    g.fillStyle = '#ffd76a';
    g.fillRect(0, s * 0.92, s, s * 0.018);
    g.fillRect(0, s * 0.95, s, s * 0.008);
  }), { roughness: 0.8, sheen: 0.7, sheenColor: new THREE.Color('#e6a8ff') }), 0.028, 0.98));
  hindParts(cat, parts, felt('#5c2f78', '#e6a8ff'), gloss('#3a1c50', 0.25));
  const body = group(cat.anchors.body, parts);
  mesh(belt('ldQuillW', 0.38, 0.036, 0.03), satin('#ffd76a'), body);
  const knot = onBody(0.0, 0.38, 0.075);
  const clasp = group(cat.anchors.body, parts, [knot.x, knot.y, knot.z]);
  mesh(once('ldMoonClasp', () => {
    const s = new THREE.Shape();
    s.absarc(0, 0, 0.075, 0.8, TAU - 0.8, false);
    s.absarc(0.034, 0, 0.056, TAU - 1.16, 1.16, true);
    return cutout(s, 0.012, 0.012, 20, 3);
  }), silver, clasp);
  mesh(ball(), gemstone('#ff8ad8'), clasp, [0.03, 0, 0.01], [0, 0, 0], [0.024, 0.024, 0.016]);
  const cape = group(cat.anchors.neck, parts, [0, 0, -0.02]);
  const d = drape({ arc: 3.9, path: [[0.38, 0.03], [0.58, -0.13], [0.76, -0.42], [0.88, -0.7], [1.04, -0.865], [1.24, -0.905]], folds: 8, amp: 0.08 });
  mesh(d.geo, mat('ldQuillM', () => new THREE.MeshPhysicalMaterial({ map: night('ldQuillT', '#6a3a8c'), vertexColors: true, roughness: 0.65, sheen: 1, sheenColor: new THREE.Color('#f0b8ff'), sheenRoughness: 0.4, side: THREE.DoubleSide })), cape);
  mesh(tube(d.hem, 0.021, 170, 8), silver, cape);
  for (const e of [d.left, d.right]) mesh(tube(e, 0.019, 50, 8), silver, cape);
  const star5 = once('ldStar5', () => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      const q = i % 2 ? 0.028 : 0.06;
      if (i) s.lineTo(Math.sin(a) * q, Math.cos(a) * q);
      else s.moveTo(0, q);
    }
    s.closePath();
    return cutout(s, 0.01, 0.01, 3, 2);
  });
  // little stars dangle from the hem
  d.hem.forEach((p, i) => i % 6 === 3 && mesh(star5, lit('#ffe27a', 0.7), cape, [p.x * 1.02, p.y + 0.075, p.z * 1.02], [0, Math.atan2(p.x, p.z), 0], [0.8, 0.8, 0.8]));
  mesh(once('ldQuillC', () => lathe(smoothProf([[0.4, -0.03], [0.5, 0.0], [0.6, -0.04], [0.62, -0.07]], 16), 60, 0.35, TAU - 0.7)), satin('#fff6f0'), cape);
  pack(cape);
  badge(cat.anchors.body, parts, onBody(-0.52, 0.62, 0.075), [-0.2, -0.52, 0], 0.062, '#5c2f78');
  const ribbon = group(cat.anchors.neck, parts, [0, -0.12, 0.46], [-0.2, 0, 0]);
  for (const s of [1, -1]) mesh(once('ldRib' + s, () => slab(4, 14, (u, v, side) => V((u - 0.5) * 0.055 + 0.07 * s * v, -0.02 - 0.24 * v, 0.03 * Math.sin(v * 4) + (side ? 0.009 : 0)))), satin('#ff8ac0'), ribbon);
  mesh(star5, lit('#ffe27a', 0.7), ribbon, [0, 0, 0.03], [0, 0, 0], [1.05, 1.05, 1.2]);
  pack(ribbon);
  frontLegs(cat, parts, (g) => {
    mesh(cuff('ldQuillS', [[0.135, 0.02], [0.142, -0.2], [0.16, -0.42], [0.166, -0.43]]), mat('ldQuillSl', () => new THREE.MeshPhysicalMaterial({ map: night('ldQuillT', '#6a3a8c'), roughness: 0.7, side: THREE.DoubleSide })), g);
    mesh(once('ldQuillCf', () => new THREE.TorusGeometry(0.161, 0.018, 9, 34).rotateX(H)), silver, g, [0, -0.43, 0]);
    // striped stockings and button boots
    for (let i = 0; i < 4; i++) mesh(once('ldStock', () => new THREE.TorusGeometry(0.122, 0.022, 9, 30).rotateX(H)), i % 2 ? gloss('#ff8ac0', 0.6) : gloss('#fff6f0', 0.6), g, [0, -0.485 - i * 0.034, 0]);
    mesh(ball(), gloss('#3a1c50', 0.22), g, [0, -0.71, 0.05], [0, 0, 0], [0.142, 0.106, 0.16]);
    mesh(star5, lit('#ffe27a', 0.6), g, [0, -0.66, 0.18], [-0.7, 0, 0], [0.55, 0.55, 0.6]);
  });
  // two ginger plaits, each with a bow
  const head = onHead(cat, parts);
  const ginger = [gloss('#e8743a', 0.45), gloss('#c9541f', 0.45)];
  for (const s of [1, -1]) {
    const from = headYP(1.32 * s, 0.05, 0.02);
    const path = new THREE.CatmullRomCurve3([from, V(from.x * 1.13, from.y - 0.22, from.z + 0.05), V(from.x * 1.05, from.y - 0.5, from.z + 0.17), V(from.x * 0.92, from.y - 0.78, from.z + 0.25)]);
    const plait = group(head, parts);
    for (let i = 0; i < 11; i++) {
      const u = i / 10;
      const p = path.getPoint(u);
      const r = 0.083 * (1 - 0.35 * u);
      for (const k of [1, -1]) mesh(ball(), ginger[(i + (k > 0 ? 0 : 1)) % 2], plait, [p.x + k * r * 0.42, p.y, p.z], [0, 0, k * 0.75], [r * 0.82, r * 0.62, r * 0.85]);
    }
    const end = path.getPoint(1);
    mesh(once('ldPlaitE', () => new THREE.ConeGeometry(0.055, 0.15, 14).rotateX(Math.PI)), ginger[0], plait, [end.x, end.y - 0.11, end.z]);
    for (const k of [1, -1]) mesh(ball(), satin('#ff8ac0'), plait, [end.x + 0.055 * k, end.y - 0.03, end.z + 0.035], [0, 0, 0.35 * k], [0.055, 0.035, 0.022]);
    mesh(ball(), satin('#ff6aa8'), plait, [end.x, end.y - 0.03, end.z + 0.05], [0, 0, 0], [0.022, 0.024, 0.02]);
    pack(plait);
  }
  // her hat: wide, with a charm of the moon that swings from the tip
  const hat = group(cat.anchors.headTop, parts, [0, -0.13, 0], [-0.16, 0, -0.05]);
  const { cone, rim } = pointyHat('ldQuillH', -0.55, 0.84, 1.06);
  const cloth = mat('ldQuillHM', () => new THREE.MeshPhysicalMaterial({ map: night('ldQuillHT', '#6a3a8c'), roughness: 0.7, sheen: 1, sheenColor: new THREE.Color('#f0b8ff'), side: THREE.DoubleSide }));
  mesh(cone, cloth, hat);
  mesh(rim, cloth, hat);
  mesh(once('ldQuillBand', () => lathe([[0.412, 0.02], [0.402, 0.07], [0.382, 0.12]], 56)), satin('#ff8ac0'), hat);
  for (const [a, k] of [[0.5, 1.3], [0.78, 0.85], [0.26, 0.8]]) mesh(star5, lit('#ffe27a', 0.8), hat, [Math.sin(a) * 0.425, 0.075, Math.cos(a) * 0.425], [0, a, 0.2], [k, k, 1]);
  pack(hat);
  const tip = group(hat, parts, [-0.43, 0.83, -0.08]);
  mesh(once('ldCharmS', () => new THREE.CylinderGeometry(0.005, 0.005, 0.15, 6).translate(0, -0.075, 0)), silver, tip);
  mesh(once('ldCharm', () => {
    const s = new THREE.Shape();
    s.absarc(0, 0, 0.085, 0.8, TAU - 0.8, false);
    s.absarc(0.038, 0, 0.064, TAU - 1.16, 1.16, true);
    return cutout(s, 0.014, 0.012, 20, 3);
  }), lit('#fff0b0', 0.9), tip, [0, -0.22, 0]);
  const shine = glowSprite('#ffe9a0', 0.45, 0.55);
  shine.position.y = -0.22;
  tip.add(shine);
  // a telescope looks at tonight's sky
  const scope = group(cat.root, parts, [0.92, 0, 0.3], [0, -0.5, 0]);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU;
    mesh(tube([V(0, 0.5, 0), V(Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2)], 0.016, 4, 8), gloss('#8a5a30', 0.45), scope);
  }
  mesh(ball(), gold(), scope, [0, 0.52, 0], [0, 0, 0], [0.045, 0.045, 0.045]);
  const barrel = group(scope, parts, [0, 0.58, 0], [-0.62, 0, 0]);
  mesh(once('ldScope', () => lathe([[0.03, -0.26], [0.045, -0.26], [0.045, -0.1], [0.06, -0.09], [0.06, 0.14], [0.08, 0.15], [0.08, 0.36], [0.068, 0.36]], 30).rotateX(H)), gloss('#5c2f78', 0.25), barrel);
  for (const [z, r] of [[-0.25, 0.048], [-0.095, 0.063], [0.145, 0.083], [0.355, 0.084]]) mesh(once(`ldScopeR${r}`, () => new THREE.TorusGeometry(r, 0.012, 9, 32)), gold(), barrel, [0, 0, z]);
  mesh(ball(), gloss('#bfeaff', 0.03, { emissive: new THREE.Color('#5ab8ff'), emissiveIntensity: 0.5 }), barrel, [0, 0, 0.345], [0, 0, 0], [0.066, 0.066, 0.02]);
  pack(barrel);
  pack(scope);
  // a quill that takes notes by itself, on a scroll in the air
  const desk = group(cat.root, parts, [-0.98, 0.78, 0.3], [0.1, 0.5, 0.06]);
  const paper = mat('ldPaper', () => new THREE.MeshStandardMaterial({ map: make('ldPaperT', 256, (g, s) => {
    g.fillStyle = '#fff0cf';
    g.fillRect(0, 0, s, s);
    g.strokeStyle = '#7a5a9c';
    g.lineWidth = 3;
    for (let y = 40; y < s * 0.72; y += 22) {
      g.beginPath();
      for (let x = 24; x < s - 24 - ((y * 7) % 60); x += 5) g.lineTo(x, y + Math.sin(x * 0.5 + y) * 4);
      g.stroke();
    }
    drawStar(g, s * 0.7, s * 0.85, 20, 8, '#ffb52e');
  }), roughness: 0.9, side: THREE.DoubleSide }));
  mesh(once('ldScroll', () => new THREE.CylinderGeometry(0.55, 0.55, 0.42, 20, 1, true, -0.32, 0.64).translate(0, 0, -0.55)), paper, desk);
  for (const y of [0.22, -0.22]) mesh(once('ldScrollR', () => new THREE.CylinderGeometry(0.026, 0.026, 0.42, 16).rotateZ(H)), gloss('#fff0cf', 0.7), desk, [0, y, -0.02]);
  const pen = group(desk, parts, [0, 0, 0.03]);
  const plumeM = gloss('#ff8ac0', 0.6);
  mesh(once('ldPen', () => slab(8, 20, (u, v, side) => {
    const w = 0.05 * Math.sin(Math.min(1, 0.05 + v) * Math.PI) ** 0.6 * (v < 0.2 ? 0.2 : 1);
    const x = (u * 2 - 1) * w;
    return V(x + 0.09 * v * v, v * 0.36, 0.06 * v + (side ? 0.004 : -0.004));
  })), plumeM, pen);
  mesh(once('ldNib', () => new THREE.ConeGeometry(0.011, 0.05, 10).rotateX(Math.PI)), gold(), pen, [0, -0.015, 0]);
  const dust = drift(cat.root, parts, { map: starDot(), colors: ['#ffe27a', '#ffffff', '#ffb8e4'], n: 18, inner: 0.7, radius: 1.25, height: 2.3, size: 0.085, speed: 0.1, swirl: 0.3, sway: 0.07, spin: 0.6 });
  return (t) => {
    dust(t);
    tip.rotation.z = Math.sin(t * 1.8) * 0.3;
    shine.material.opacity = 0.4 + 0.2 * Math.sin(t * 2.3);
    desk.position.y = 0.78 + Math.sin(t * 1.2) * 0.03;
    // line after line
    const line = (t * 0.5) % 5;
    const u = line % 1;
    pen.position.set(-0.13 + 0.25 * u, 0.13 - Math.floor(line) * 0.05 + Math.sin(t * 21) * 0.006, 0.03 - (u - 0.5) ** 2 * 0.1);
    pen.rotation.z = -0.25 + Math.sin(t * 21) * 0.05;
    barrel.rotation.y = Math.sin(t * 0.5) * 0.3;
  };
};

/* ================================================================== */
/* Big Dudley, the clock tower                                          */
/* ================================================================== */

const towerStone = () =>
  make('ldStone', 1024, (g, s) => {
    const d = g.createLinearGradient(0, 0, 0, s);
    d.addColorStop(0, '#e8cd96');
    d.addColorStop(1, '#c49a5c');
    g.fillStyle = d;
    g.fillRect(0, 0, s, s);
    const r = dice(17);
    // courses of stone
    for (let y = 0; y < 26; y++)
      for (let x = 0; x < 34; x++) {
        g.fillStyle = `rgba(${r() < 0.5 ? '255,240,200' : '110,70,30'},${0.05 + r() * 0.13})`;
        g.fillRect((x + (y % 2) * 0.5) * (s / 34), y * (s / 26), s / 34 - 2, s / 26 - 2);
      }
    // tall lancet windows with light behind them
    const lancet = (x: number, y: number, w: number, h: number) => {
      const p = (k: number) => {
        g.beginPath();
        g.moveTo(x - w * k, y + h * k);
        g.lineTo(x - w * k, y - h * 0.5 * k);
        g.quadraticCurveTo(x - w * k, y - h * 0.9 * k, x, y - h * 1.15 * k);
        g.quadraticCurveTo(x + w * k, y - h * 0.9 * k, x + w * k, y - h * 0.5 * k);
        g.lineTo(x + w * k, y + h * k);
        g.closePath();
      };
      g.fillStyle = '#8f6630';
      p(1.3);
      g.fill();
      const l = g.createLinearGradient(0, y - h, 0, y + h);
      l.addColorStop(0, '#fff3b0');
      l.addColorStop(1, '#ffb23a');
      g.fillStyle = l;
      p(1);
      g.fill();
      g.strokeStyle = '#7a5426';
      g.lineWidth = 4;
      for (const k of [-0.33, 0.33]) {
        g.beginPath();
        g.moveTo(x + w * k, y - h);
        g.lineTo(x + w * k, y + h);
        g.stroke();
      }
      for (let q = -0.5; q < 1; q += 0.45) {
        g.beginPath();
        g.moveTo(x - w, y + h * q);
        g.lineTo(x + w, y + h * q);
        g.stroke();
      }
    };
    for (let i = 0; i < 16; i++) lancet(((i + 0.5) * s) / 16, s * 0.68, s * 0.019, s * 0.12);
    for (let i = 0; i < 16; i++) lancet((i * s) / 16, s * 0.93, s * 0.013, s * 0.035);
    // carved bands with gold
    for (const y of [0.5, 0.86]) {
      g.fillStyle = '#a87c40';
      g.fillRect(0, s * y, s, s * 0.028);
      for (let i = 0; i < 48; i++) {
        g.fillStyle = i % 2 ? '#ffd76a' : '#fff0c0';
        g.beginPath();
        g.arc(((i + 0.5) * s) / 48, s * (y + 0.014), 6.5, 0, TAU);
        g.fill();
      }
    }
    for (let i = 0; i < 16; i++) {
      const x = (i * s) / 16;
      const c = g.createLinearGradient(x - 9, 0, x + 9, 0);
      c.addColorStop(0, 'rgba(90,55,20,.5)');
      c.addColorStop(0.4, 'rgba(255,244,205,.7)');
      c.addColorStop(1, 'rgba(90,55,20,.5)');
      g.fillStyle = c;
      g.fillRect(x - 9, 0, 18, s * 0.86);
    }
  });

const clockFace = () =>
  make('ldClock', 512, (g, s) => {
    g.translate(s / 2, s / 2);
    const disc = (r: number, c: string | CanvasGradient) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.fill();
    };
    disc(s / 2, '#1b2a66');
    disc(s * 0.47, '#ffd76a');
    const m = g.createRadialGradient(0, 0, 10, 0, 0, s * 0.45);
    m.addColorStop(0, '#fffef6');
    m.addColorStop(1, '#ffeec2');
    disc(s * 0.45, m);
    // panes of milk glass around the middle
    g.strokeStyle = 'rgba(27,42,102,.28)';
    g.lineWidth = 3;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      g.beginPath();
      g.moveTo(Math.cos(a) * s * 0.09, Math.sin(a) * s * 0.09);
      g.lineTo(Math.cos(a) * s * 0.29, Math.sin(a) * s * 0.29);
      g.stroke();
    }
    for (const r of [0.09, 0.17, 0.29]) {
      g.beginPath();
      g.arc(0, 0, s * r, 0, TAU);
      g.stroke();
    }
    g.strokeStyle = '#1b2a66';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(0, 0, s * 0.305, 0, TAU);
    g.stroke();
    for (let i = 0; i < 60; i++) {
      g.save();
      g.rotate((i / 60) * TAU);
      g.fillStyle = '#1b2a66';
      g.fillRect(-2, -s * 0.44, i % 5 ? 4 : 8, i % 5 ? 12 : 18);
      g.restore();
    }
    g.fillStyle = '#1b2a66';
    g.font = `800 ${s * 0.078}px Georgia, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => {
      g.save();
      g.rotate((i / 12) * TAU);
      g.fillText(n, 0, -s * 0.353);
      g.restore();
    });
  });

const bigDudley: SkinBuilder = (cat, parts) => {
  const stone = wears('ldStoneM', towerStone, { roughness: 0.75, emissive: new THREE.Color('#ffb84a'), emissiveIntensity: 0.05 });
  const sand = gloss('#d9b679', 0.65);
  const slate = gloss('#33406a', 0.35);
  parts.push(bodyShell(cat, stone, 0.04, 0.98));
  hindParts(cat, parts, sand, gloss('#b08a50', 0.6));
  const body = group(cat.anchors.body, parts);
  mesh(belt('ldTowerFoot', 0.02, 0.05, 0.05), sand, body);
  mesh(belt('ldTowerLedge', 0.93, 0.045, 0.06), gold(), body);
  // turrets on the corners of his shoulders
  for (const a of [0.95, -0.95, 2.35, -2.35]) {
    const p = onBody(a, 0.84, 0.05);
    const t = group(cat.anchors.body, parts, [p.x, p.y, p.z]);
    mesh(once('ldTurret', () => new THREE.CylinderGeometry(0.062, 0.075, 0.2, 8)), sand, t, [0, 0.04, 0]);
    mesh(once('ldTurretR', () => new THREE.ConeGeometry(0.088, 0.24, 8)), slate, t, [0, 0.255, 0]);
    mesh(once('ldTurretB', () => new THREE.CylinderGeometry(0.086, 0.086, 0.024, 8)), gold(), t, [0, 0.14, 0]);
    mesh(ball(), gold(), t, [0, 0.39, 0], [0, 0, 0], [0.024, 0.032, 0.024]);
    pack(t);
  }
  pack(body);
  // the clock on his chest shows the real time
  const clock = group(cat.anchors.body, parts, [0, 0.55, bodyR(0.55) + 0.1], [-0.16, 0, 0]);
  mesh(boxy(0.62, 0.62, 0.09, 0.05), sand, clock, [0, 0, -0.03]);
  for (const [x, y] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    mesh(ball(), gold(), clock, [0.265 * x, 0.265 * y, 0.025], [0, 0, 0], [0.03, 0.03, 0.02]);
    mesh(once('ldClockLeaf', () => new THREE.ConeGeometry(0.02, 0.07, 6)), gold(), clock, [0.215 * x, 0.225 * y, 0.02], [0, 0, x * y > 0 ? (x > 0 ? 2.35 : -0.78) : x > 0 ? 0.78 : -2.35]);
  }
  mesh(once('ldClockR', () => new THREE.TorusGeometry(0.262, 0.024, 12, 60)), gold(), clock, [0, 0, 0.025]);
  mesh(once('ldClockF', () => new THREE.CircleGeometry(0.25, 48)), mat('ldClockM', () => new THREE.MeshStandardMaterial({ map: clockFace(), emissiveMap: clockFace(), emissive: '#fff0c0', emissiveIntensity: 0.4, roughness: 0.35 })), clock, [0, 0, 0.026]);
  pack(clock);
  const navy = gloss('#16205a', 0.3);
  const hand = (key: string, len: number, w: number) => once(key, () => {
    const s = new THREE.Shape();
    s.moveTo(-w * 0.55, -0.045);
    s.lineTo(w * 0.55, -0.045);
    s.lineTo(w * 0.7, len * 0.62);
    s.lineTo(w * 1.7, len * 0.72);
    s.lineTo(0, len);
    s.lineTo(-w * 1.7, len * 0.72);
    s.lineTo(-w * 0.7, len * 0.62);
    s.closePath();
    return cutout(s, 0.005, 0.004, 3, 1);
  });
  const hour = mesh(hand('ldHour', 0.14, 0.012), navy, clock, [0, 0, 0.036]);
  const minute = mesh(hand('ldMin', 0.205, 0.0085), navy, clock, [0, 0, 0.046]);
  mesh(ball(), gold(), clock, [0, 0, 0.05], [0, 0, 0], [0.02, 0.02, 0.016]);
  frontLegs(cat, parts, (g) => {
    mesh(once('ldPillar', () => lathe([[0.16, -0.56], [0.165, -0.5], [0.142, -0.47], [0.138, -0.04], [0.16, -0.01], [0.16, 0.03]], 8)), sand, g);
    for (const y of [-0.5, -0.02]) mesh(once('ldPillarR', () => new THREE.TorusGeometry(0.158, 0.017, 8, 8).rotateX(H)), gold(), g, [0, y, 0]);
    mesh(ball(), gloss('#b08a50', 0.6), g, [0, -0.71, 0.05], [0, 0, 0], [0.145, 0.108, 0.16]);
  });
  // the top of the tower: a gallery with arches, a steep roof of slate, and gold on every edge
  const top = group(cat.anchors.headTop, parts, [0, -0.13, 0], [-0.05, 0, 0]);
  const sq = (key: string, a: number, b: number, h: number, y: number) => once(key, () => new THREE.CylinderGeometry(a * Math.SQRT2, b * Math.SQRT2, h, 4, 1).rotateY(Math.PI / 4).translate(0, y, 0).toNonIndexed());
  const flat = (g: THREE.BufferGeometry) => (g.computeVertexNormals(), g);
  mesh(flat(sq('ldGal0', 0.36, 0.4, 0.09, 0.03)), sand, top);
  mesh(flat(sq('ldGal1', 0.39, 0.37, 0.05, 0.1)), gold(), top);
  for (const x of [-1, 1]) for (const z of [-1, 1]) mesh(once('ldPost', () => new THREE.BoxGeometry(0.075, 0.26, 0.075)), sand, top, [0.3 * x, 0.25, 0.3 * z]);
  for (let f = 0; f < 4; f++) {
    const side = group(top, parts, [0, 0, 0], [0, f * H, 0]);
    for (const x of [-0.1, 0.1]) mesh(once('ldPostS', () => new THREE.CylinderGeometry(0.019, 0.019, 0.25, 10)), sand, side, [x, 0.245, 0.31]);
    for (const x of [-0.2, 0, 0.2]) mesh(once('ldGalArch', () => new THREE.TorusGeometry(0.082, 0.019, 8, 18, Math.PI)), sand, side, [x, 0.3, 0.31]);
    pack(side);
  }
  mesh(flat(sq('ldGal2', 0.37, 0.4, 0.06, 0.41)), sand, top);
  mesh(flat(sq('ldGal3', 0.42, 0.4, 0.03, 0.455)), gold(), top);
  mesh(flat(sq('ldRoof1', 0.14, 0.4, 0.42, 0.68)), slate, top);
  mesh(flat(sq('ldRoof2', 0.155, 0.15, 0.09, 0.93)), gold(), top);
  mesh(flat(sq('ldRoof3', 0.012, 0.145, 0.42, 1.18)), slate, top);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * H;
    mesh(tube([V(Math.sin(a) * 0.4 * Math.SQRT2, 0.475, Math.cos(a) * 0.4 * Math.SQRT2), V(Math.sin(a) * 0.14 * Math.SQRT2, 0.89, Math.cos(a) * 0.14 * Math.SQRT2)], 0.015, 4, 7), gold(), top);
    mesh(once('ldPin', () => new THREE.ConeGeometry(0.026, 0.14, 8)), gold(), top, [Math.sin(a) * 0.55, 0.54, Math.cos(a) * 0.55]);
    // dormer windows with light in them
    const b = i * H;
    const w = group(top, parts, [Math.sin(b) * 0.315, 0.6, Math.cos(b) * 0.315], [0, b, 0]);
    mesh(once('ldDormer', () => {
      const s = new THREE.Shape();
      s.moveTo(-0.06, -0.06);
      s.lineTo(0.06, -0.06);
      s.lineTo(0.06, 0.05);
      s.lineTo(0, 0.13);
      s.lineTo(-0.06, 0.05);
      s.closePath();
      return cutout(s, 0.09, 0.01, 3, 2).translate(0, 0, -0.06);
    }), sand, w);
    mesh(ball(), lit('#ffd76a', 1.3), w, [0, 0.015, 0.042], [0, 0, 0], [0.03, 0.042, 0.012]);
    pack(w);
  }
  mesh(once('ldMast', () => new THREE.CylinderGeometry(0.009, 0.012, 0.26, 8)), gold(), top, [0, 1.5, 0]);
  const vane = group(top, parts, [0, 1.6, 0]);
  const paw = group(vane, parts, [0, 0.07, 0]);
  pawCrest(paw, gold(), 0.1, 0);
  pack(paw);
  pack(top);
  // the bell between the arches
  const bell = group(top, parts, [0, 0.37, 0]);
  mesh(once('ldBell', () => lathe(smoothProf([[0.02, 0], [0.055, -0.015], [0.075, -0.09], [0.12, -0.17], [0.13, -0.19], [0.11, -0.19]], 24), 30)), gold(), bell);
  mesh(ball(), gloss('#5a3a12', 0.4), bell, [0, -0.2, 0], [0, 0, 0], [0.028, 0.03, 0.028]);
  pack(bell);
  const hush = glowSprite('#ffdf8a', 0.8, 0.4);
  hush.position.y = 0.26;
  top.add(hush);
  // the city goes about its business around him: a bus on its round, and two pigeons
  const road = floorLight(cat, parts, make('ldRoad', 512, (g, s) => {
    g.translate(s / 2, s / 2);
    g.strokeStyle = 'rgba(58,56,78,.92)';
    g.lineWidth = s * 0.115;
    g.beginPath();
    g.arc(0, 0, s * 0.4, 0, TAU);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.95)';
    g.lineWidth = 4;
    g.setLineDash([17, 15]);
    g.beginPath();
    g.arc(0, 0, s * 0.4, 0, TAU);
    g.stroke();
    g.setLineDash([]);
    g.strokeStyle = 'rgba(226,206,160,.95)';
    g.lineWidth = 8;
    for (const r of [0.338, 0.462]) {
      g.beginPath();
      g.arc(0, 0, s * r, 0, TAU);
      g.stroke();
    }
  }), '#ffffff', 3.0);
  void road;
  const round = group(cat.root, parts);
  const b1 = bus(round, parts, 0.42);
  b1.position.set(1.2, 0.012, 0);
  const b2 = bus(round, parts, 0.42, '#1f7d4f');
  b2.position.set(-1.2, 0.012, 0);
  b2.rotation.y = Math.PI;
  const birds = [0, 1].map((i) => {
    const b = group(cat.root, parts, [0, 0, 0], [0, 0, 0], 0.8);
    mesh(ball(), gloss('#8f9ac0', 0.5), b, [0, 0, 0], [0.2, 0, 0], [0.05, 0.046, 0.085]);
    mesh(ball(), gloss('#5f8f9c', 0.35), b, [0, 0.04, 0.07], [0, 0, 0], [0.034, 0.036, 0.036]);
    mesh(once('ldBeak', () => new THREE.ConeGeometry(0.012, 0.036, 8).rotateX(H)), gloss('#ffb04a', 0.4), b, [0, 0.034, 0.115]);
    pack(b);
    const w = [1, -1].map((s) => {
      const k = group(b, parts, [0.036 * s, 0.018, 0]);
      mesh(ball(), gloss('#c4cce6', 0.5), k, [0.075 * s, 0, -0.015], [0, 0.25 * s, 0], [0.085, 0.01, 0.042]);
      return k;
    });
    return { b, w, i };
  });
  return (t) => {
    const now = new Date();
    const m = now.getMinutes() + now.getSeconds() / 60;
    minute.rotation.z = -(m / 60) * TAU;
    hour.rotation.z = -(((now.getHours() % 12) + m / 60) / 12) * TAU;
    round.rotation.y = -t * 0.35;
    b1.rotation.y = Math.PI;
    b2.rotation.y = 0;
    // it strikes now and then
    const k = t % 7;
    bell.rotation.z = Math.sin(t * 6.5) * 0.55 * Math.max(0, 1 - k / 3.4);
    hush.material.opacity = 0.25 + 0.4 * Math.max(0, 1 - k / 3.4) * Math.abs(Math.sin(t * 6.5));
    vane.rotation.y = Math.sin(t * 0.5) * 1.1;
    for (const { b, w, i } of birds) {
      const a = -t * (0.55 + i * 0.12) + i * 2.6;
      b.position.set(Math.sin(a) * 1.08, 2.05 + i * 0.28 + Math.sin(t * 1.1 + i) * 0.1, Math.cos(a) * 0.95);
      b.rotation.y = a - H;
      w.forEach((q, n) => (q.rotation.z = (n ? -1 : 1) * Math.sin(t * 11 + i) * 0.65));
    }
  };
};

export const LONDON_SKINS: Partial<Record<SkinId, SkinBuilder>> = { herMeowjesty, palaceGuard, barnabyWick, juniperQuill, bigDudley };
