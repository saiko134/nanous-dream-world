/** What Dudley wears on his back, on his paws and on his tail. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { AccessoryId } from '../../config/cosmetics';
import type { Cat } from '../CatRig';
import { H, V, cutout, dice, drift, frontLegs, group, hindParts, lathe, mat, onBody, uvs, type AccessoryBuilder } from '../dress';
import { beadGeo, drape, glowSprite, gold, lit, mesh, once, pack, quill, satin, tube } from '../parts';
import { drawStar, make } from '../textures';
import { sparkDot, starDot } from './fabrics';

const TAU = Math.PI * 2;
const ball = beadGeo;
const gloss = (c: string, rough = 0.24) => mat(`gear${c}${rough}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, clearcoat: 0.9, clearcoatRoughness: 0.1, side: THREE.DoubleSide }));
const matte = (c: string, rough = 0.75) => mat(`gearM${c}${rough}`, () => new THREE.MeshStandardMaterial({ color: c, roughness: rough, side: THREE.DoubleSide }));
const box = (key: string, w: number, h: number, d: number, r: number) => once(`gearBox${key}`, () => new RoundedBoxGeometry(w, h, d, 4, r));

const Q1 = new THREE.Quaternion();
const Q2 = new THREE.Quaternion();
/** balloons and flags point up, also when he stands on all fours or lies down */
function upright(cat: Cat, o: THREE.Object3D) {
  o.parent!.getWorldQuaternion(Q1).invert();
  o.quaternion.copy(Q1.multiply(cat.root.getWorldQuaternion(Q2)));
}

/** two straps over his shoulders and back under his arms */
function straps(cat: Cat, parts: THREE.Object3D[], m: THREE.Material, r = 0.034) {
  const g = group(cat.anchors.body, parts);
  for (const s of [1, -1])
    mesh(
      once(`gearStrap${s}${r}`, () => tube([[2.65, 0.9], [1.95, 1.0], [1.2, 0.955], [0.92, 0.8], [0.95, 0.58], [1.35, 0.42], [2, 0.36], [2.7, 0.34]].map(([a, y]) => onBody(a * s, y, 0.022)), r, 60, 8)),
      m,
      g,
    );
  for (const s of [1, -1]) {
    const at = onBody(0.92 * s, 0.7, 0.05);
    const b = mesh(once('gearBuckle', () => new THREE.TorusGeometry(0.048, 0.013, 8, 20)), gold(), g, [at.x, at.y, at.z], [0, 0.92 * s, 0]);
    b.scale.set(1, 0.8, 1);
  }
  pack(g);
}

/* ---------------- on his back ---------------- */

const canvasCloth = () =>
  make('gearCanvas', 256, (g, s) => {
    g.fillStyle = '#23877c';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < s; i += 4) {
      g.fillStyle = i % 8 ? 'rgba(255,255,255,.05)' : 'rgba(0,30,40,.1)';
      g.fillRect(i, 0, 2, s);
      g.fillRect(0, i, s, 2);
    }
  });

const flagCloth = () =>
  make('gearFlag', 256, (g, s) => {
    const d = g.createLinearGradient(0, 0, 0, s);
    d.addColorStop(0, '#ff8a4a');
    d.addColorStop(1, '#f2487a');
    g.fillStyle = d;
    g.fillRect(0, 0, s, s);
    g.fillStyle = '#fff6dc';
    const pad = (x: number, y: number, a: number, b: number, r = 0) => {
      g.beginPath();
      g.ellipse(x, y, a, b, r, 0, TAU);
      g.fill();
    };
    pad(108, 156, 36, 29);
    pad(62, 116, 14, 19, -0.5);
    pad(92, 88, 15, 21, -0.15);
    pad(126, 88, 15, 21, 0.15);
    pad(156, 116, 14, 19, 0.5);
  });

const explorerPack: AccessoryBuilder = (cat, parts) => {
  straps(cat, parts, matte('#8a5230'));
  const g = group(cat.anchors.back, parts, [0, 0.02, -0.2], [0.1, 0, 0]);
  const cloth = mat('gearCanvasM', () => new THREE.MeshStandardMaterial({ map: canvasCloth(), roughness: 0.9 }));
  const leather = matte('#a9683b', 0.55);
  mesh(box('pack', 0.66, 0.62, 0.34, 0.12), cloth, g);
  mesh(box('flap', 0.7, 0.28, 0.4, 0.11), leather, g, [0, 0.2, -0.01]);
  mesh(box('pocket', 0.44, 0.26, 0.14, 0.06), cloth, g, [0, -0.14, -0.19]);
  mesh(box('pocketF', 0.46, 0.1, 0.16, 0.045), leather, g, [0, -0.03, -0.195]);
  for (const s of [1, -1]) {
    mesh(box('side', 0.13, 0.32, 0.22, 0.055), cloth, g, [0.36 * s, -0.12, -0.01]);
    mesh(box('tie', 0.05, 0.3, 0.02, 0.009), matte('#6d3f22'), g, [0.17 * s, 0.13, -0.212]);
    mesh(once('gearBuckle', () => new THREE.TorusGeometry(0.048, 0.013, 8, 20)), gold(), g, [0.17 * s, 0.04, -0.23], [0, 0, 0], [0.8, 0.7, 1]);
  }
  mesh(ball(), gold(), g, [0, -0.06, -0.285], [0, 0, 0], [0.028, 0.028, 0.02]);
  // the bedroll, rolled up on top
  const roll = mat('gearRoll', () => new THREE.MeshStandardMaterial({ color: '#f3c667', roughness: 0.95 }));
  mesh(once('gearRollG', () => new THREE.CapsuleGeometry(0.125, 0.64, 8, 22).rotateZ(H)), roll, g, [0, 0.43, -0.03]);
  const spiral = once('gearSpiral', () => tube(Array.from({ length: 40 }, (_, i) => V(0, Math.sin(i * 0.42) * (0.012 + i * 0.0024), Math.cos(i * 0.42) * (0.012 + i * 0.0024))), 0.009, 120, 6));
  for (const s of [1, -1]) {
    mesh(once('gearRollEnd', () => new THREE.CylinderGeometry(0.108, 0.108, 0.02, 24).rotateZ(H)), matte('#fff0c4'), g, [0.44 * s, 0.43, -0.03]);
    mesh(spiral, matte('#d99a3a'), g, [0.452 * s, 0.43, -0.03]);
    mesh(once('gearRollTie', () => new THREE.TorusGeometry(0.128, 0.02, 8, 26).rotateY(H)), leather, g, [0.2 * s, 0.43, -0.03]);
  }
  // a lantern dangles from the side
  const lamp = group(g, parts, [-0.49, 0.06, -0.06]);
  mesh(once('gearLampCap', () => lathe([[0.001, 0.075], [0.03, 0.07], [0.062, 0.045], [0.062, 0.03], [0.001, 0.03]], 16)), gold(), lamp);
  mesh(once('gearLampBase', () => lathe([[0.001, -0.095], [0.062, -0.095], [0.06, -0.07], [0.001, -0.07]], 16)), gold(), lamp);
  mesh(once('gearLampGlass', () => new THREE.CylinderGeometry(0.046, 0.046, 0.1, 16)), lit('#ffcf6a', 1.5), lamp, [0, -0.02, 0]);
  mesh(once('gearLampRing', () => new THREE.TorusGeometry(0.03, 0.007, 6, 16)), gold(), lamp, [0, 0.1, 0]);
  pack(g);
  // and a flag, so nobody loses him
  const mast = group(g, parts, [0.3, 0.1, 0.02]);
  mesh(once('gearPole', () => tube([V(0, 0, 0), V(0.26, 0.65, -0.02), V(0.56, 1.4, -0.04)], 0.017, 20, 8)), matte('#c98f56', 0.5), mast);
  mesh(ball(), gold(), mast, [0.565, 1.42, -0.04], [0, 0, 0], [0.036, 0.036, 0.036]);
  const flag = group(mast, parts, [0.545, 1.37, -0.04], [0, 0, -0.38]);
  const W = 14;
  const geo = new THREE.PlaneGeometry(0.44, 0.3, W, 4).translate(0.22, -0.16, 0);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) * (1 - pos.getX(i) * 0.7) - pos.getX(i) * 0.06);
  const rest = Float32Array.from(pos.array);
  mesh(geo, mat('gearFlagM', () => new THREE.MeshStandardMaterial({ map: flagCloth(), roughness: 0.8, side: THREE.DoubleSide })), flag);
  return (t) => {
    upright(cat, mast);
    lamp.rotation.x = Math.sin(t * 2.1) * 0.14;
    lamp.rotation.z = Math.sin(t * 1.7 + 1) * 0.1;
    for (let i = 0; i < pos.count; i++) {
      const x = rest[i * 3];
      pos.setZ(i, Math.sin(x * 13 - t * 5) * 0.05 * (x / 0.44));
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  };
};

const nightSky = () =>
  make('gearNight', 1024, (g, s) => {
    const d = g.createLinearGradient(0, 0, 0, s);
    for (const [k, c] of [[0, '#12103c'], [0.45, '#2a1f7c'], [0.75, '#6a35b8'], [0.93, '#d466c8'], [1, '#ffb0c8']] as const) d.addColorStop(k, c);
    g.fillStyle = d;
    g.fillRect(0, 0, s, s);
    const r = dice(12);
    for (let i = 0; i < 520; i++) {
      g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.7})`;
      g.beginPath();
      g.arc(r() * s, r() * s, 0.7 + r() * 1.8, 0, TAU);
      g.fill();
    }
    for (let i = 0; i < 34; i++) drawStar(g, r() * s, s * (0.12 + 0.8 * r()), 10 + r() * 17, 4 + r() * 5, i % 3 ? '#ffe27a' : '#ffffff');
    // a sleeping moon in the middle of his back
    g.save();
    g.translate(s / 2, s * 0.6);
    // (the cloth is much wider than it is long)
    g.scale(0.42, 1);
    g.shadowColor = '#ffe9a6';
    g.shadowBlur = 40;
    g.fillStyle = '#ffedb0';
    g.beginPath();
    g.arc(0, 0, 92, 0.6, TAU - 0.6);
    g.bezierCurveTo(10, -46, 10, 46, 76, 52);
    g.fill();
    g.restore();
  });

const midnightCape: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.neck, parts, [0, 0, -0.02]);
  const d = drape({ arc: 3.9, path: [[0.36, 0.02], [0.56, -0.14], [0.74, -0.42], [0.86, -0.7], [1.0, -0.86], [1.16, -0.9]], folds: 8, amp: 0.075 });
  mesh(d.geo, mat('gearNightM', () => new THREE.MeshPhysicalMaterial({ map: nightSky(), vertexColors: true, roughness: 0.62, sheen: 0.7, sheenColor: new THREE.Color('#b9a0ff'), sheenRoughness: 0.4, side: THREE.DoubleSide, emissive: '#5a3fd0', emissiveIntensity: 0.12 })), g);
  mesh(tube(d.hem, 0.02, 160, 8), gold(), g);
  for (const e of [d.left, d.right]) mesh(tube(e, 0.018, 50, 8), gold(), g);
  // a high, soft collar and a star that keeps it closed
  const collar = group(cat.anchors.neck, parts, [0, -0.02, 0], [0.16, 0, 0]);
  mesh(once('gearCollar', () => {
    const c = lathe([[0.4, -0.03], [0.44, 0.03], [0.52, 0.13], [0.55, 0.15]], 60, 0.85, TAU - 1.7);
    return c;
  }), satin('#3a2596'), collar);
  mesh(once('gearCollarE', () => tube(Array.from({ length: 40 }, (_, i) => 0.85 + (i / 39) * (TAU - 1.7)).map((a) => V(Math.sin(a) * 0.55, 0.15, Math.cos(a) * 0.55)), 0.016, 120, 7)), gold(), collar);
  const star = group(cat.anchors.neck, parts, [0, -0.09, 0.46], [-0.18, 0, 0]);
  mesh(once('gearStar', () => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      const r = i % 2 ? 0.055 : 0.115;
      if (i) s.lineTo(Math.sin(a) * r, Math.cos(a) * r);
      else s.moveTo(0, r);
    }
    s.closePath();
    return cutout(s, 0.03, 0.018, 4, 3);
  }), lit('#ffd65a', 0.6), star);
  for (const s of [1, -1]) mesh(once('gearCord' + s, () => tube([V(0.08 * s, 0.01, 0), V(0.2 * s, 0.03, -0.03), V(0.33 * s, 0.1, -0.13)], 0.02, 18, 7)), gold(), star);
  pack(g);
  const dust = drift(g, parts, { map: starDot(), colors: ['#ffe27a', '#ffffff', '#c9b4ff'], n: 12, inner: 0.7, radius: 1.05, height: 1, size: 0.075, speed: 0.1, swirl: 0.3, sway: 0.05, spin: 0.6 });
  parts[parts.length - 1].position.set(0, -0.9, -0.1);
  return dust;
};

const balloonBunch: AccessoryBuilder = (cat, parts) => {
  const knot = group(cat.anchors.back, parts, [0, 0.12, -0.1]);
  const skin = once('gearBalloon', () => lathe([[0.001, -0.33], [0.03, -0.325], [0.022, -0.3], [0.075, -0.262], [0.165, -0.165], [0.235, -0.03], [0.255, 0.085], [0.23, 0.19], [0.155, 0.27], [0.07, 0.303], [0.001, 0.31]], 36));
  const list = ([['#ff4f86', -0.92, 1.42, 1.05, 0], ['#ffc22e', 0.98, 1.28, 0.95, 2.1], ['#3fa4ff', 0.62, 1.78, 0.9, 4.2], ['#8f63ff', -0.5, 1.86, 0.86, 1]] as const).map(([c, x, y, size, phase]) => {
    const g = group(knot, parts);
    const top = V(x, y, -0.12);
    mesh(tube([V(0, 0, 0), V(x * 0.35, y * 0.3, -0.1), V(x * 0.85, y * 0.66, -0.13), V(x, y - 0.32 * size, -0.12)], 0.008, 40, 5), matte('#fff6e8'), g);
    const b = mesh(skin, mat(`gearB${c}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, emissive: c, emissiveIntensity: 0.16, sheen: 0.5, sheenColor: new THREE.Color('#ffffff') })), g, [top.x, top.y, top.z]);
    b.scale.setScalar(size);
    // the light in the window, seen in every balloon
    mesh(once('gearShine', () => new THREE.SphereGeometry(1, 14, 10)), mat('gearShineM', () => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 })), g, [top.x - 0.09 * size, top.y + 0.15 * size, top.z + 0.19 * size], [-0.5, -0.35, 0.6], [0.05 * size, 0.026 * size, 0.012]);
    return { g, phase };
  });
  const bow = group(knot, parts, [0, -0.02, -0.05]);
  for (const s of [1, -1]) mesh(once('gearLoop', () => new THREE.TorusGeometry(0.085, 0.036, 10, 22)), satin('#ff9fc4'), bow, [0.1 * s, 0.02, 0], [0, 0, 0.3 * s], [1.1, 0.75, 0.6]);
  mesh(ball(), satin('#ff7fb0'), bow, [0, 0, -0.02], [0, 0, 0], [0.05, 0.05, 0.04]);
  const belt = group(cat.anchors.body, parts);
  mesh(once('gearBelt', () => tube(Array.from({ length: 40 }, (_, i) => onBody((i / 40) * TAU, 0.8 - 0.1 * Math.cos((i / 40) * TAU), 0.014)), 0.024, 120, 8, true)), satin('#ff9fc4'), belt);
  return (t) => {
    upright(cat, knot);
    for (const { g, phase } of list) {
      g.rotation.z = Math.sin(t * 0.9 + phase) * 0.055;
      g.rotation.x = Math.sin(t * 0.7 + phase * 1.7) * 0.05;
      g.position.y = Math.sin(t * 1.3 + phase) * 0.018;
    }
  };
};

const wingSkin = () =>
  make('gearWing', 512, (g, s) => {
    const d = g.createLinearGradient(0, s, s, 0);
    for (const [k, c] of [[0, '#7a1f5c'], [0.3, '#d8385e'], [0.65, '#ff7d4a'], [1, '#ffd36a']] as const) d.addColorStop(k, c);
    g.fillStyle = d;
    g.fillRect(0, 0, s, s);
    const r = dice(4);
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = 'rgba(120,10,50,.16)';
      g.lineWidth = 1 + r() * 2.5;
      g.beginPath();
      const x = r() * s;
      const y = r() * s;
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 30 * r(), y - 40 * r(), x + 90 * r(), y - 30 + 60 * r());
      g.stroke();
    }
  });

const dragonWings: AccessoryBuilder = (cat, parts) => {
  const wrist: [number, number] = [0.46, 0.52];
  const tips: [number, number][] = [[1.28, 0.86], [1.34, 0.3], [1.02, -0.12], [0.5, -0.3]];
  const sheet = once('gearWingG', () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.2, 0.36, ...wrist);
    s.quadraticCurveTo(0.9, 0.86, ...tips[0]);
    s.quadraticCurveTo(1.13, 0.52, ...tips[1]);
    s.quadraticCurveTo(1.04, 0.14, ...tips[2]);
    s.quadraticCurveTo(0.74, -0.06, ...tips[3]);
    s.quadraticCurveTo(0.24, -0.14, 0, -0.1);
    s.closePath();
    return uvs(cutout(s, 0.008, 0.005, 14, 1), 1 / 1.4, 1 / 1.4, 0, 0.25);
  });
  const skin = mat('gearWingM', () => new THREE.MeshPhysicalMaterial({ map: wingSkin(), roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.25, emissive: '#ff5a3a', emissiveIntensity: 0.14, side: THREE.DoubleSide }));
  const bone = gloss('#5c1546', 0.35);
  const horn = gloss('#fff0cf', 0.3);
  const wings = [1, -1].map((s) => {
    const hinge = group(cat.anchors.back, parts, [0.14 * s, 0.14, -0.02]);
    const w = group(hinge, parts);
    w.scale.set(s, 1, 1);
    mesh(sheet, skin, w);
    mesh(once('gearArm', () => quill([V(-0.02, -0.05, 0.004), V(0.18, 0.3, 0.012), V(wrist[0], wrist[1], 0.004)], 0.05, (u) => 1.15 - 0.4 * u, 24, 10)), bone, w);
    tips.forEach(([x, y], i) =>
      mesh(once(`gearBone${i}`, () => quill([V(wrist[0], wrist[1], 0.004), V((wrist[0] + x) / 2 + 0.04, (wrist[1] + y) / 2 + (i < 2 ? 0.07 : 0.03), 0.012), V(x, y, 0.004)], 0.034, (u) => 1 - 0.72 * u, 26, 8)), bone, w),
    );
    mesh(ball(), bone, w, [wrist[0], wrist[1], 0.004], [0, 0, 0], [0.056, 0.056, 0.056]);
    mesh(once('gearClaw', () => new THREE.ConeGeometry(0.032, 0.15, 12)), horn, w, [wrist[0] - 0.01, wrist[1] + 0.1, 0.01], [0, 0, 0.25]);
    for (const [x, y] of tips.slice(0, 3)) mesh(once('gearTip', () => new THREE.ConeGeometry(0.02, 0.085, 10)), horn, w, [x + 0.02, y + (y > 0.5 ? 0.02 : 0), 0.004], [0, 0, y > 0.5 ? -1.1 : y > 0 ? -1.75 : -2.4]);
    pack(w);
    return { hinge, s };
  });
  // three little spikes between them
  const spine = group(cat.anchors.back, parts, [0, 0.1, -0.02]);
  for (const [y, k] of [[0.18, 0.8], [0, 1], [-0.2, 0.8]]) mesh(once('gearSpike', () => new THREE.ConeGeometry(0.06, 0.16, 5)), gloss('#ff7d4a', 0.35), spine, [0, y, -0.06], [-H + 0.3, 0, 0], [k, k, k]);
  pack(spine);
  return (t) => {
    // mostly at rest, and now and then he tries to take off
    const round = t % 6;
    const go = round < 1.5 ? Math.sin((round / 1.5) * Math.PI) : 0;
    const beat = Math.sin(t * 1.6) * 0.07 + go * Math.sin(t * 17) * 0.42;
    for (const { hinge, s } of wings) {
      hinge.rotation.y = s * (0.34 + beat);
      hinge.rotation.z = s * (0.05 + beat * 0.35);
    }
  };
};

/* ---------------- on his paws ---------------- */

/** all four legs; the ones at the back only show when he stands or walks */
function legs(cat: Cat, parts: THREE.Object3D[], dress: (g: THREE.Group, side: 1 | -1) => void) {
  frontLegs(cat, parts, dress);
  for (const [a, side] of [[cat.legs.BL, 1], [cat.legs.BR, -1]] as const) {
    const g = new THREE.Group();
    dress(g, side);
    pack(g);
    a.add(g);
    parts.push(g);
  }
}

/** the foot of a boot: round in front, flat underneath */
const foot = () =>
  once('gearFoot', () => {
    const g = new THREE.SphereGeometry(1, 28, 18);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.62) p.setY(i, -0.62);
    g.computeVertexNormals();
    return g;
  });
const sole = () => once('gearSole', () => new THREE.CylinderGeometry(1, 1, 1, 32));

const rainBoots: AccessoryBuilder = (cat, parts) => {
  const yellow = gloss('#ffc21a', 0.2);
  const deep = gloss('#e88a12', 0.35);
  legs(cat, parts, (g, side) => {
    mesh(once('gearBoot', () => lathe([[0.128, -0.68], [0.142, -0.6], [0.142, -0.44], [0.152, -0.33], [0.158, -0.3], [0.145, -0.295], [0.136, -0.33]], 30)), yellow, g);
    mesh(once('gearBootRim', () => new THREE.TorusGeometry(0.152, 0.02, 10, 34).rotateX(H)), deep, g, [0, -0.315, 0]);
    mesh(foot(), yellow, g, [0, -0.71, 0.055], [0, 0, 0], [0.158, 0.13, 0.2]);
    mesh(sole(), deep, g, [0, -0.795, 0.055], [0, 0, 0], [0.166, 0.03, 0.208]);
    // a little daisy on the outside
    const f = V(0.147 * side, -0.47, 0.03);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      mesh(ball(), gloss('#ffffff', 0.4), g, [f.x, f.y + Math.sin(a) * 0.034, f.z + Math.cos(a) * 0.034], [0, 0, 0], [0.012, 0.022, 0.022]);
    }
    mesh(ball(), deep, g, [f.x + 0.008 * side, f.y, f.z], [0, 0, 0], [0.014, 0.018, 0.018]);
  });
  hindParts(cat, parts, null, yellow);
  return undefined;
};

const knit = () =>
  make('gearKnit', 512, (g, s) => {
    const rows = ['#ff7fa8', '#ffd27a', '#8fe0c0', '#8cc4ff', '#c4a2ff', '#ff7fa8', '#ffd27a', '#8fe0c0'];
    const h = s / rows.length;
    rows.forEach((c, i) => {
      g.fillStyle = c;
      g.fillRect(0, i * h, s, h + 1);
    });
    // stitches
    for (let y = 0; y < s; y += 16)
      for (let x = 0; x < s; x += 32) {
        g.strokeStyle = 'rgba(70,20,70,.2)';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + 16, y + 13);
        g.lineTo(x + 32, y);
        g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.35)';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(x, y + 5);
        g.lineTo(x + 16, y + 18);
        g.lineTo(x + 32, y + 5);
        g.stroke();
      }
  });

const legWarmers: AccessoryBuilder = (cat, parts) => {
  const wool = mat('gearWool', () => new THREE.MeshStandardMaterial({ map: knit(), roughness: 0.95, side: THREE.DoubleSide }));
  legs(cat, parts, (g) => {
    mesh(
      once('gearWarm', () => {
        const N = 40;
        const prof = Array.from({ length: N + 1 }, (_, i) => {
          const u = i / N;
          // slouching a little, more folds towards the paw
          return [0.142 + 0.034 * u + 0.017 * Math.sin(u * 23) * (0.4 + 0.6 * u), -0.24 - 0.42 * u] as [number, number];
        }).reverse();
        const l = lathe(prof, 56);
        const p = l.getAttribute('position');
        for (let i = 0; i < p.count; i++) {
          const a = Math.atan2(p.getX(i), p.getZ(i));
          const k = 1 + 0.018 * Math.cos(a * 18);
          p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
        }
        l.computeVertexNormals();
        return uvs(l, 2, 1);
      }),
      wool,
      g,
    );
    for (const [y, r] of [[-0.24, 0.146], [-0.66, 0.172]]) mesh(once(`gearWarmE${y}`, () => new THREE.TorusGeometry(r, 0.022, 9, 34).rotateX(H)), matte('#fff3e2', 0.95), g, [0, y, 0]);
  });
  return undefined;
};

const goldBangles: AccessoryBuilder = (cat, parts) => {
  const stones = ['#ff3f6e', '#2fc6a0', '#4a7bff'].map((c) => mat(`gearGem${c}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.05, clearcoat: 1, emissive: c, emissiveIntensity: 0.4 })));
  const rings: THREE.Group[] = [];
  for (const [a, side] of [[cat.anchors.legFL, 1], [cat.anchors.legFR, -1], [cat.legs.BL, 1], [cat.legs.BR, -1]] as const)
    [-0.4, -0.49, -0.58].forEach((y, k) => {
      const g = group(a, parts, [0, y, 0]);
      mesh(once(`gearBangle${k}`, () => new THREE.TorusGeometry(0.136 + k * 0.008, k === 1 ? 0.026 : 0.017, 12, 44).rotateX(H)), gold(), g);
      const n = k === 1 ? 8 : 0;
      for (let i = 0; i < n; i++) {
        const b = (i / n) * TAU;
        mesh(ball(), stones[i % 3], g, [Math.sin(b) * 0.168, 0, Math.cos(b) * 0.168], [0, 0, 0], [0.02, 0.022, 0.02]);
      }
      if (k !== 1)
        for (let i = 0; i < 18; i++) {
          const b = (i / 18) * TAU;
          mesh(ball(), gold(), g, [Math.sin(b) * (0.152 + k * 0.008), 0, Math.cos(b) * (0.152 + k * 0.008)], [0, 0, 0], [0.01, 0.01, 0.01]);
        }
      pack(g);
      g.userData.k = k + (side > 0 ? 0 : 1.4);
      rings.push(g);
    });
  const shine = glowSprite('#fff0b0', 0.1, 0.9);
  const spot = group(cat.anchors.legFL, parts, [0.05, -0.49, 0.18]);
  spot.add(shine);
  return (t) => {
    for (const g of rings) {
      g.rotation.x = Math.sin(t * 1.7 + g.userData.k) * 0.05;
      g.rotation.z = Math.cos(t * 1.4 + g.userData.k) * 0.05;
    }
    shine.material.opacity = Math.max(0, Math.sin(t * 1.3)) ** 6;
  };
};

const rollerSkates: AccessoryBuilder = (cat, parts) => {
  const white = gloss('#fff7fb', 0.25);
  const pink = gloss('#ff5fa2', 0.25);
  const wheels: THREE.Mesh[] = [];
  const wheel = once('gearWheel', () => lathe([[0.001, -0.026], [0.034, -0.026], [0.05, -0.016], [0.05, 0.016], [0.034, 0.026], [0.001, 0.026]], 22).rotateZ(H));
  const hub = once('gearHub', () => new THREE.CylinderGeometry(0.019, 0.019, 0.06, 12).rotateZ(H));
  legs(cat, parts, (g, side) => {
    mesh(once('gearSkate', () => lathe([[0.126, -0.64], [0.142, -0.58], [0.138, -0.46], [0.15, -0.37], [0.157, -0.35], [0.142, -0.345]], 30)), white, g);
    mesh(once('gearSkateRim', () => new THREE.TorusGeometry(0.15, 0.021, 10, 34).rotateX(H)), pink, g, [0, -0.36, 0]);
    mesh(foot(), white, g, [0, -0.66, 0.055], [0, 0, 0], [0.155, 0.13, 0.2]);
    mesh(once('gearToe', () => new THREE.SphereGeometry(1, 24, 12, 0, Math.PI, 0.5, 1.3)), pink, g, [0, -0.665, 0.07], [0, 0, 0], [0.16, 0.125, 0.195]);
    mesh(sole(), pink, g, [0, -0.742, 0.055], [0, 0, 0], [0.15, 0.028, 0.2]);
    for (let i = 0; i < 4; i++) mesh(once('gearLace', () => tube([V(-0.06, 0, -0.012), V(0, 0.012, 0.012), V(0.06, 0, -0.012)], 0.011, 14, 6)), pink, g, [0, -0.42 - i * 0.05, 0.146 + (i === 3 ? 0.012 : 0)]);
    for (const s of [1, -1]) mesh(once('gearLoopS', () => new THREE.TorusGeometry(0.034, 0.01, 7, 18)), pink, g, [0.036 * s, -0.4, 0.162], [0, 0, 0.5 * s], [1.1, 0.7, 1]);
    // a lightning-fast star on the side
    const st = mesh(once('gearStarS', () => {
      const s = new THREE.Shape();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        const r = i % 2 ? 0.024 : 0.05;
        if (i) s.lineTo(Math.sin(a) * r, Math.cos(a) * r);
        else s.moveTo(0, r);
      }
      s.closePath();
      return cutout(s, 0.008, 0.005, 3, 1);
    }), gloss('#ffcf3a', 0.25), g, [0.138 * side, -0.52, 0.02], [0, H * side, 0]);
    st.userData.loose = false;
  });
  for (const a of [cat.anchors.legFL, cat.anchors.legFR, cat.legs.BL, cat.legs.BR]) {
    const g = group(a, parts);
    for (const x of [0.105, -0.105])
      for (const z of [0.17, -0.055]) {
        wheels.push(mesh(wheel, lit('#46e0ff', 0.5), g, [x, -0.772, z]));
        mesh(hub, white, g, [x, -0.772, z]);
      }
  }
  hindParts(cat, parts, null, white);
  return (_t, dt) => {
    for (const w of wheels) w.rotation.x += dt * 5;
  };
};

/* ---------------- on his tail ---------------- */

const D = new THREE.Vector3();
const X = new THREE.Vector3();
const Y = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const M = new THREE.Matrix4();
/** Slides something onto his tail: `u` 0 at his back, 1 at the tip. Its z runs along the tail, its y points up. */
function onTail(cat: Cat, o: THREE.Object3D, u: number) {
  const pts = cat.tailPts;
  const n = pts.length - 1;
  const x = u * n;
  const i = Math.min(n - 1, Math.floor(x));
  o.position.copy(pts[i]).lerp(pts[i + 1], x - i);
  D.copy(pts[Math.min(n, i + 1)]).sub(pts[Math.max(0, i - 1)]);
  if (D.lengthSq() < 1e-8) return;
  D.normalize();
  X.crossVectors(UP, D);
  if (X.lengthSq() < 1e-4) X.set(1, 0, 0);
  X.normalize();
  Y.crossVectors(D, X);
  o.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, D));
  // as wide as the tail is here (some are fluffy)
  const r = cat.tail.radii;
  o.scale.setScalar((r[i] + (r[i + 1] - r[i]) * (x - i)) / 0.08);
}

const tailBow: AccessoryBuilder = (cat, parts) => {
  const hold = group(cat.tailGroup, parts);
  const g = group(hold, parts, [0, 0.022, 0], [0, 0, 0], 0.78);
  const silk = satin('#ff4f7f');
  const deep = satin('#d92f62');
  mesh(once('gearTailRing', () => new THREE.TorusGeometry(0.088, 0.022, 10, 28)), deep, hold);
  // two full loops and two loose ends
  const loop = once('gearTailLoop', () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.05, 0.12, 0.2, 0.17, 0.24, 0.1);
    s.bezierCurveTo(0.27, 0.03, 0.27, -0.03, 0.24, -0.08);
    s.bezierCurveTo(0.2, -0.13, 0.05, -0.08, 0, 0);
    const l = cutout(s, 0.02, 0.03, 16, 5).translate(0, 0, -0.01);
    // pulled together at the knot, full at the end
    const p = l.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      p.setZ(i, p.getZ(i) * (0.55 + 6 * x) * (1 - 0.35 * Math.cos((p.getY(i) - 0.02) * 60) * Math.max(0, 1 - x * 6)));
    }
    l.computeVertexNormals();
    return l;
  });
  const end = once('gearTailEnd', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.025, 0);
    s.lineTo(0.025, 0);
    s.lineTo(0.05, -0.2);
    s.lineTo(0, -0.165);
    s.lineTo(-0.05, -0.2);
    s.closePath();
    return cutout(s, 0.008, 0.008, 4, 2);
  });
  for (const s of [1, -1]) {
    mesh(loop, silk, g, [0, 0.115, 0], [0, 0.12 * s, 0.24 * s], [s, 1, 1]);
    mesh(end, deep, g, [0.02 * s, 0.1, 0.03], [-0.3, 0, 0.75 * s]);
  }
  mesh(ball(), silk, g, [0, 0.115, 0.012], [0, 0, 0], [0.046, 0.052, 0.046]);
  pack(g);
  return () => onTail(cat, hold, 0.86);
};

const tailRings: AccessoryBuilder = (cat, parts) => {
  const list = [0.34, 0.5, 0.66].map((u, k) => {
    const g = group(cat.tailGroup, parts);
    mesh(once('gearBand', () => lathe([[0.084, -0.045], [0.1, -0.045], [0.106, -0.03], [0.1, -0.022], [0.1, 0.022], [0.106, 0.03], [0.1, 0.045], [0.084, 0.045]], 40).rotateX(H)), gold(), g);
    const c = ['#25c3b4', '#ff476b', '#5a6bff'][k];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      mesh(ball(), mat(`gearGem${c}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.05, clearcoat: 1, emissive: c, emissiveIntensity: 0.4 })), g, [Math.sin(a) * 0.1, Math.cos(a) * 0.1, 0], [0, 0, 0], [0.018, 0.018, 0.018]);
    }
    pack(g);
    return { g, u };
  });
  return () => {
    for (const { g, u } of list) onTail(cat, g, u);
  };
};

const tailLight: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.tailGroup, parts);
  mesh(once('gearSocket', () => lathe([[0.078, -0.07], [0.1, -0.06], [0.1, -0.035], [0.092, -0.028], [0.1, -0.02], [0.092, -0.012], [0.1, -0.004], [0.092, 0.004], [0.098, 0.014], [0.06, 0.03]], 30).rotateX(H)), gold(), g);
  const glass = new THREE.MeshPhysicalMaterial({ color: '#ffe08a', roughness: 0.08, clearcoat: 1, emissive: '#ffb52e', emissiveIntensity: 1.6 });
  mesh(once('gearBulb', () => lathe(new THREE.SplineCurve([[0.07, 0.02], [0.085, 0.06], [0.13, 0.13], [0.142, 0.2], [0.118, 0.275], [0.062, 0.325], [0.001, 0.336]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(30).map((p) => [Math.max(0.001, p.x), p.y]), 40).rotateX(H)), glass, g);
  const halo = glowSprite('#ffce5a', 0.62, 0.6);
  halo.position.z = 0.18;
  g.add(halo);
  const dust = drift(g, parts, { map: sparkDot(), colors: ['#ffd76a', '#fff3c4', '#ffb52e'], n: 9, inner: 0.1, radius: 0.32, height: 0.5, size: 0.06, speed: 0.25, swirl: 0.8, sway: 0.05, spin: 0.4 });
  return (t) => {
    onTail(cat, g, 1);
    dust(t);
    // every now and then it flickers
    const f = t % 5 < 0.35 && Math.sin(t * 60) > 0 ? 0.35 : 1;
    glass.emissiveIntensity = (1.45 + 0.25 * Math.sin(t * 2.4)) * f;
    halo.material.opacity = 0.55 * f;
  };
};

export const GEAR: Partial<Record<AccessoryId, AccessoryBuilder>> = { explorerPack, midnightCape, balloonBunch, dragonWings, rainBoots, legWarmers, goldBangles, rollerSkates, tailBow, tailRings, tailLight };
export { onTail };
