/** Sixteen things to wear from the London 2027 pass. */
import * as THREE from 'three';
import type { AccessoryId } from '../../config/cosmetics';
import type { Cat } from '../CatRig';
import { H, V, cutout, dice, drift, frontLegs, group, hindParts, lathe, mat, onBody, uvs, type AccessoryBuilder } from '../dress';
import { beadGeo, eyeSpace, glowDot, glowSprite, gold, headYP, mesh, onHead, once, pack, pawCrest, quill, satin, slab, tube } from '../parts';
import { make } from '../textures';
import { onTail } from './gear';
import { bus } from './london';

const TAU = Math.PI * 2;
const ball = beadGeo;
const gloss = (c: string, rough = 0.24, more: THREE.MeshPhysicalMaterialParameters = {}) => mat(`lw${c}${rough}${Object.keys(more).join('')}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, clearcoat: 0.9, clearcoatRoughness: 0.1, side: THREE.DoubleSide, ...more }));
const matte = (c: string, rough = 0.85) => mat(`lwM${c}${rough}`, () => new THREE.MeshStandardMaterial({ color: c, roughness: rough, side: THREE.DoubleSide }));
const smoothProf = (prof: [number, number][], n = 30) => new THREE.SplineCurve(prof.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n).map((p) => [Math.max(0.0005, p.x), p.y] as [number, number]);
const jewel = (c: string) => mat(`lwJ${c}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.04, clearcoat: 1, emissive: c, emissiveIntensity: 0.45 }));
const Q1 = new THREE.Quaternion();
const Q2 = new THREE.Quaternion();
const upright = (cat: Cat, o: THREE.Object3D) => {
  o.parent!.getWorldQuaternion(Q1).invert();
  o.quaternion.copy(Q1.multiply(cat.root.getWorldQuaternion(Q2)));
};

/** the flag of the country, with a fine weave */
const flag = (key = 'lwFlag', wide = 1) =>
  make(key, 512, (g, s) => {
    g.save();
    g.scale(s / (60 * wide), s / 30);
    for (let k = 0; k < wide; k++) {
      g.save();
      g.translate(k * 60, 0);
      g.beginPath();
      g.rect(0, 0, 60, 30);
      g.clip();
      g.fillStyle = '#123a8c';
      g.fillRect(0, 0, 60, 30);
      const line = (x0: number, y0: number, x1: number, y1: number, w: number, c: string) => {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.stroke();
      };
      line(0, 0, 60, 30, 6.5, '#fffaf2');
      line(60, 0, 0, 30, 6.5, '#fffaf2');
      line(0, 0, 60, 30, 2.4, '#d8182f');
      line(60, 0, 0, 30, 2.4, '#d8182f');
      line(30, -2, 30, 32, 10.5, '#fffaf2');
      line(-2, 15, 62, 15, 10.5, '#fffaf2');
      line(30, -2, 30, 32, 6, '#d8182f');
      line(-2, 15, 62, 15, 6, '#d8182f');
      g.restore();
    }
    g.restore();
    const r = dice(3);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,40,.07)';
      g.fillRect(r() * s, r() * s, 7, 1.4);
    }
  });
const flagCloth = () => mat('lwFlagM', () => new THREE.MeshPhysicalMaterial({ map: flag(), roughness: 0.75, sheen: 0.6, sheenColor: new THREE.Color('#ffffff'), side: THREE.DoubleSide }));

/* ---------------- on his head ---------------- */

const timeForTea: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.headTop, parts, [0.02, -0.08, 0.02], [-0.07, 0, 0.09]);
  const china = mat('lwChina', () => new THREE.MeshPhysicalMaterial({
    map: make('lwChinaT', 512, (c, s) => {
      c.fillStyle = '#fffaf4';
      c.fillRect(0, 0, s, s);
      // little roses with leaves, and a blue band
      for (let i = 0; i < 8; i++) {
        const x = ((i + 0.5) * s) / 8;
        const y = s * (i % 2 ? 0.52 : 0.38);
        for (const a of [0.5, 2.6]) {
          c.fillStyle = '#6cc07a';
          c.beginPath();
          c.ellipse(x + Math.cos(a) * 22, y + 12 + Math.sin(a) * 6, 13, 6, a, 0, TAU);
          c.fill();
        }
        for (const [q, col] of [[19, '#f0628a'], [13, '#ff94b0'], [7, '#e0406c']] as const) {
          c.fillStyle = col;
          c.beginPath();
          c.arc(x + (19 - q) * 0.2, y, q, 0, TAU);
          c.fill();
        }
      }
      c.fillStyle = '#4a7fe0';
      c.fillRect(0, s * 0.86, s, s * 0.05);
      c.fillRect(0, s * 0.08, s, s * 0.03);
    }), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide,
  }));
  mesh(once('lwSaucer', () => lathe(smoothProf([[0.001, 0.0], [0.2, 0.0], [0.34, 0.035], [0.43, 0.075], [0.425, 0.09], [0.33, 0.055], [0.19, 0.022], [0.001, 0.02]], 30), 60)), china, g);
  mesh(once('lwSaucerR', () => new THREE.TorusGeometry(0.428, 0.011, 8, 70).rotateX(H)), gold(), g, [0, 0.083, 0]);
  const cup = group(g, parts, [0, 0.03, 0]);
  mesh(once('lwCup', () => lathe(smoothProf([[0.001, 0], [0.13, 0.0], [0.15, 0.03], [0.235, 0.13], [0.27, 0.27], [0.29, 0.33]], 34), 60)), china, cup);
  mesh(once('lwCupR', () => new THREE.TorusGeometry(0.29, 0.012, 9, 70).rotateX(H)), gold(), cup, [0, 0.33, 0]);
  mesh(once('lwCupEar', () => tube([V(0.25, 0.25, 0), V(0.37, 0.29, 0), V(0.42, 0.2, 0), V(0.36, 0.11, 0), V(0.225, 0.11, 0)], 0.024, 40, 10)), china, cup);
  const tea = mesh(once('lwTea', () => new THREE.CylinderGeometry(0.272, 0.272, 0.01, 44)), gloss('#a8602c', 0.06), cup, [0, 0.285, 0]);
  tea.userData.loose = true;
  // a lump of sugar, a slice of lemon and a biscuit on the side
  const lemon = mesh(once('lwLemon', () => new THREE.CylinderGeometry(0.095, 0.095, 0.018, 26)), gloss('#ffe14a', 0.3), cup, [0.07, 0.298, 0.09]);
  lemon.userData.loose = true;
  mesh(once('lwSpoon', () => tube([V(0.36, 0.1, 0.12), V(0.2, 0.1, 0.3), V(0.02, 0.085, 0.37)], 0.011, 20, 7)), gold(), g);
  mesh(ball(), gold(), g, [0.4, 0.1, 0.075], [0, 0.6, 0], [0.05, 0.012, 0.034]);
  mesh(once('lwBiscuit', () => new THREE.CylinderGeometry(0.085, 0.085, 0.028, 26)), matte('#d99a54'), g, [-0.32, 0.105, 0.12], [0.14, 0, 0.2]);
  for (let i = 0; i < 6; i++) mesh(ball(), gloss('#5a2f18', 0.4), g, [-0.32 + Math.sin(i * 2.4) * 0.05, 0.125, 0.12 + Math.cos(i * 2.4) * 0.05], [0, 0, 0], [0.014, 0.01, 0.014]);
  pack(cup);
  pack(g);
  const steam = drift(g, parts, { map: glowDot(), colors: ['#ffffff', '#fff3e6', '#ffffff'], n: 12, inner: 0, radius: 0.13, height: 0.6, size: 0.17, speed: 0.4, swirl: 0.8, sway: 0.04, spin: 0.2, opacity: 0.5 });
  parts[parts.length - 1].position.y = 0.34;
  return (t) => {
    steam(t);
    g.rotation.z = 0.09 + Math.sin(t * 1.5) * 0.03;
    lemon.rotation.y = t * 0.5;
    tea.position.y = 0.285 + Math.sin(t * 2) * 0.003;
  };
};

const topDeck: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.headTop, parts, [0, -0.12, 0.02], [-0.08, 0, 0]);
  // a little round road for the bus: over his head, between his ears
  mesh(once('lwHill', () => lathe(smoothProf([[0.5, 0], [0.47, 0.09], [0.34, 0.15], [0.001, 0.17]], 24), 56)), matte('#6cc05a'), g);
  mesh(once('lwRoad', () => lathe([[0.47, 0.086], [0.485, 0.1], [0.3, 0.172], [0.29, 0.16]], 64)), matte('#4a465c'), g);
  for (let i = 0; i < 14; i++) mesh(once('lwDash', () => new THREE.BoxGeometry(0.07, 0.006, 0.014)), matte('#fffaf0'), g, [Math.sin((i / 14) * TAU) * 0.392, 0.141, Math.cos((i / 14) * TAU) * 0.392], [0.36, (i / 14) * TAU, 0]);
  // a street lamp and two trees in the park
  for (const [x, z, k] of [[-0.1, 0.05, 1], [0.12, -0.08, 0.8]]) {
    mesh(once('lwTrunk', () => new THREE.CylinderGeometry(0.014, 0.018, 0.1, 8)), matte('#7a4a2c'), g, [x, 0.21, z]);
    mesh(ball(), matte('#3f9a4a'), g, [x, 0.21 + 0.105 * k, z], [0, 0, 0], [0.07 * k, 0.08 * k, 0.07 * k]);
  }
  pack(g);
  const round = group(g, parts, [0, 0.128, 0]);
  const b = bus(round, parts, 0.56);
  b.position.set(0.395, 0, 0);
  b.rotation.set(0, Math.PI, -0.32);
  const honk = glowSprite('#fff3b0', 0.3, 0);
  honk.position.set(0.395, 0.12, -0.36);
  round.add(honk);
  return (t) => {
    // it stops at the stop, and off it goes again
    const lap = t % 7;
    const u = lap < 5.6 ? (1 - Math.cos((lap / 5.6) * Math.PI)) / 2 : 1;
    round.rotation.y = (Math.floor(t / 7) + u) * TAU + 0.8;
    b.position.y = Math.abs(Math.sin(t * 11)) * 0.006 * (lap < 5.6 ? 1 : 0.2);
    honk.material.opacity = lap > 5.5 && lap < 6.6 ? 0.8 * Math.abs(Math.sin(t * 8)) : 0.25;
  };
};

const bowlerRose: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.headTop, parts, [0.03, -0.1, 0.02], [-0.1, 0, 0.13]);
  const felt = mat('lwFelt', () => new THREE.MeshPhysicalMaterial({ color: '#2c2838', roughness: 0.8, sheen: 1, sheenColor: new THREE.Color('#9a8fc4'), sheenRoughness: 0.4, side: THREE.DoubleSide }));
  mesh(once('lwBowl', () => lathe(smoothProf([[0.4, 0.0], [0.41, 0.12], [0.36, 0.28], [0.2, 0.37], [0.001, 0.385]], 32), 56)), felt, g);
  mesh(once('lwBrim', () => {
    const b = lathe(smoothProf([[0.39, 0.0], [0.5, -0.015], [0.6, 0.03], [0.625, 0.075], [0.6, 0.07], [0.5, 0.012], [0.39, 0.025]], 34), 72);
    const p = b.getAttribute('position');
    // curled up at the sides, down in front
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getX(i), p.getZ(i));
      const r = Math.max(0, Math.hypot(p.getX(i), p.getZ(i)) - 0.4);
      p.setY(i, p.getY(i) + r * (0.34 * Math.abs(Math.sin(a)) - 0.2));
    }
    b.computeVertexNormals();
    return b;
  }), felt, g);
  mesh(once('lwHatBand', () => lathe([[0.412, 0.015], [0.418, 0.06], [0.414, 0.105]], 56)), satin('#c8102e'), g);
  // a real rose with two leaves
  const rose = group(g, parts, [0.34, 0.1, 0.27], [0.1, 0.9, -0.2]);
  const reds = [satin('#a80d28'), satin('#d8193a'), satin('#f04560')];
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4;
    const r = 0.012 + i * 0.0068;
    mesh(ball(), reds[i % 3], rose, [Math.cos(a) * r, Math.sin(a) * r, 0.055 - i * 0.0034], [Math.sin(a) * 0.7, -Math.cos(a) * 0.7, 0], [0.042 + i * 0.0014, 0.042 + i * 0.0014, 0.015]);
  }
  for (const a of [2.4, 3.6]) mesh(ball(), gloss('#3f9a4a', 0.45), rose, [Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0], [0, 0, a], [0.07, 0.034, 0.012]);
  pack(rose);
  pack(g);
  return (t) => {
    // good morning: he tips it
    const k = t % 6;
    g.rotation.x = -0.1 - (k < 1.4 ? Math.sin((k / 1.4) * Math.PI) * 0.22 : 0);
    g.position.y = -0.1 + (k < 1.4 ? Math.sin((k / 1.4) * Math.PI) * 0.1 : 0);
  };
};

const percyPigeon: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.headTop, parts, [0.02, 0.05, 0.02]);
  const grey = gloss('#93a0c8', 0.5);
  const pale = gloss('#c8d0ea', 0.5);
  mesh(once('lwPigeon', () => lathe(smoothProf([[0.001, -0.16], [0.13, -0.12], [0.2, 0.0], [0.17, 0.12], [0.08, 0.21], [0.001, 0.24]], 30), 36)), grey, g, [0, 0.14, 0.02], [0.45, 0, 0]);
  mesh(ball(), pale, g, [0, 0.12, 0.13], [0, 0, 0], [0.135, 0.13, 0.1]);
  for (const s of [-1, 0, 1]) mesh(ball(), s ? grey : gloss('#6d7aa8', 0.5), g, [0.045 * s, 0.13, -0.27], [0.25, 0.16 * s, 0], [0.045, 0.018, 0.14]);
  for (const x of [-0.06, 0.06]) for (const a of [-0.5, 0, 0.5]) mesh(once('lwToe', () => new THREE.CapsuleGeometry(0.011, 0.06, 3, 7).rotateX(H).translate(0, 0, 0.03)), gloss('#ff8a5a', 0.4), g, [x, -0.075, 0.05], [0.15, a, 0]);
  const wings = [1, -1].map((s) => {
    const w = group(g, parts, [0.165 * s, 0.19, 0.0]);
    mesh(ball(), pale, w, [0.015 * s, -0.045, -0.05], [0.25, 0, 0.1 * s], [0.035, 0.1, 0.165]);
    for (const z of [-0.03, -0.09]) mesh(ball(), gloss('#5a6494', 0.5), w, [0.034 * s, -0.05, z], [0.2, 0, 0.1 * s], [0.022, 0.085, 0.014]);
    pack(w);
    return { w, s };
  });
  const head = group(g, parts, [0, 0.36, 0.12]);
  mesh(once('lwNeck', () => lathe(smoothProf([[0.115, -0.13], [0.088, -0.04], [0.07, 0.02]], 16), 28)), gloss('#4fb09a', 0.2, { iridescence: 1, iridescenceIOR: 1.8 }), head, [0, 0, -0.015]);
  mesh(ball(), grey, head, [0, 0.05, 0], [0, 0, 0], [0.095, 0.09, 0.095]);
  mesh(once('lwBeakP', () => new THREE.ConeGeometry(0.026, 0.075, 12).rotateX(H)), gloss('#ffb04a', 0.35), head, [0, 0.04, 0.12]);
  mesh(ball(), gloss('#ffffff', 0.5), head, [0, 0.062, 0.092], [0, 0, 0], [0.026, 0.017, 0.017]);
  for (const s of [1, -1]) {
    mesh(ball(), gloss('#ff9a3a', 0.2), head, [0.07 * s, 0.07, 0.05], [0, 0, 0], [0.026, 0.028, 0.022]);
    mesh(ball(), gloss('#1a1020', 0.05), head, [0.082 * s, 0.071, 0.057], [0, 0, 0], [0.014, 0.016, 0.012]);
  }
  // he is a pigeon of importance: a tiny bow tie
  for (const s of [1, -1]) mesh(ball(), satin('#c8102e'), head, [0.036 * s, -0.075, 0.085], [0, 0, 0.35 * s], [0.036, 0.022, 0.014]);
  mesh(ball(), gold(), head, [0, -0.075, 0.095], [0, 0, 0], [0.013, 0.013, 0.012]);
  pack(head);
  pack(g);
  return (t) => {
    // coo … a peck, a look around, a shake of the wings
    const k = t % 5;
    head.rotation.y = Math.round(Math.sin(t * 0.9) * 2) * 0.35;
    head.position.z = 0.12 + Math.max(0, Math.sin(t * 6)) * 0.025;
    head.rotation.x = k > 3.4 && k < 4.2 ? Math.abs(Math.sin((k - 3.4) * 7.85)) * 0.8 : 0;
    const flap = k < 0.9 ? Math.abs(Math.sin(k * 14)) : 0;
    for (const { w, s } of wings) w.rotation.z = s * flap * 1.1;
    g.position.y = 0.05 + flap * 0.03;
  };
};

const crownJewels: AccessoryBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  const at = (a: number, up = 0, off = 0.03) => headYP(a, 0.95 - 0.12 * a * a + up, off);
  const line = Array.from({ length: 41 }, (_, i) => -1.12 + (i / 40) * 2.24);
  const silver = mat('lwSilver', () => new THREE.MeshStandardMaterial({ color: '#f2f4ff', metalness: 0.9, roughness: 0.14, envMapIntensity: 1.8 }));
  mesh(once('lwTiaraA', () => tube(line.map((a) => at(a)), 0.02, 120, 9)), silver, head);
  mesh(once('lwTiaraB', () => tube(line.map((a) => {
    const p = at(a, 0, 0.05);
    return V(p.x, p.y + 0.07, p.z);
  }), 0.011, 120, 7)), silver, head);
  const stones = ['#ff3f6e', '#3f7bff', '#2fd08a', '#c46bff'];
  const tips: THREE.Mesh[] = [];
  for (let i = 0; i < 11; i++) {
    const a = -1.0 + (i / 10) * 2.0;
    const k = 1 - Math.abs(a) * 0.62;
    const p = at(a, 0, 0.055);
    const g = group(head, parts, [p.x, p.y, p.z], [0, a, 0]);
    const h = 0.16 + 0.24 * k;
    if (i % 2) {
      mesh(once('lwLoop', () => new THREE.TorusGeometry(0.058, 0.01, 8, 26).scale(1, 1.6, 1)), silver, g, [0, 0.13, 0]);
      tips.push(mesh(once('lwDrop', () => lathe(smoothProf([[0.001, -0.05], [0.028, -0.02], [0.02, 0.015], [0.001, 0.045]], 16), 18)), jewel('#ffffff'), g, [0, 0.12, 0]));
    } else {
      mesh(once('lwSpire' + i, () => quill([V(0, 0, 0), V(0, h * 0.5, 0), V(0, h, 0)], 0.02, (u) => 1.15 - 0.75 * u, 16, 9)), silver, g);
      mesh(ball(), jewel(stones[(i / 2) % 4]), g, [0, 0.1, 0.02], [0, 0, 0], [0.036 * (0.7 + 0.4 * k), 0.046 * (0.7 + 0.4 * k), 0.02]);
      mesh(ball(), mat('lwPearl', () => new THREE.MeshPhysicalMaterial({ color: '#fffaf3', roughness: 0.14, iridescence: 1, iridescenceIOR: 1.6, clearcoat: 1 })), g, [0, h + 0.015, 0], [0, 0, 0], [0.026, 0.026, 0.026]);
    }
    for (const x of [-0.045, 0, 0.045]) mesh(ball(), jewel('#ffffff'), g, [x, 0.005, 0.012], [0, 0, 0], [0.011, 0.011, 0.009]);
  }
  const shine = glowSprite('#ffffff', 0.4, 0);
  head.add(shine);
  return (t) => {
    tips.forEach((m, i) => (m.rotation.z = Math.sin(t * 3 + i) * 0.22));
    // one stone after the other catches the light
    const n = Math.floor(t * 0.9) % 11;
    const p = at(-1 + (n / 10) * 2, 0.1, 0.1);
    shine.position.copy(p);
    shine.material.opacity = Math.max(0, Math.sin(((t * 0.9) % 1) * Math.PI)) * 0.9;
  };
};

/* ---------------- on his face ---------------- */

const unionShades: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.face, parts, [0, 0, 0.095]);
  const frame = gloss('#fffaf4', 0.16);
  const glass = (s: number) => mat('lwShade' + s, () => {
    const t = flag('lwFlagS').clone();
    t.repeat.set(0.5, 1);
    t.offset.set(s > 0 ? 0.5 : 0, 0);
    t.needsUpdate = true;
    return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02 });
  });
  const pane = (k: number) => {
    const s = new THREE.Shape();
    s.moveTo(-0.23 * k, 0.17 * k);
    s.quadraticCurveTo(0, 0.215 * k, 0.24 * k, 0.17 * k);
    s.quadraticCurveTo(0.27 * k, -0.04 * k, 0.14 * k, -0.17 * k);
    s.quadraticCurveTo(0, -0.22 * k, -0.14 * k, -0.17 * k);
    s.quadraticCurveTo(-0.26 * k, -0.05 * k, -0.23 * k, 0.17 * k);
    return s;
  };
  for (const s of [1, -1]) {
    const one = group(g, parts, [0.262 * s, 0, 0], [0, 0.19 * s, 0]);
    one.scale.x = s;
    mesh(once('lwShadeF', () => {
      const o = pane(1.14);
      o.holes.push(new THREE.Path(pane(0.94).getPoints(20)));
      return cutout(o, 0.035, 0.014, 16, 3);
    }), frame, one);
    const lens = mesh(once('lwShadeL', () => {
      const l = new THREE.ShapeGeometry(pane(0.97), 24);
      const p = l.getAttribute('position');
      const uv = l.getAttribute('uv');
      for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / 0.52, 0.5 + p.getY(i) / 0.42);
      return l;
    }), glass(s), one, [0, 0, 0.018]);
    lens.castShadow = false;
    mesh(once('lwShadeT' + s, () => tube([V(0.52 * s, 0.1, -0.06), V(0.66 * s, 0.09, -0.26), V(0.7 * s, 0.03, -0.56)], 0.02, 20, 8)), frame, g);
  }
  mesh(once('lwShadeB', () => tube([V(-0.05, 0.06, 0.02), V(0, 0.09, 0.03), V(0.05, 0.06, 0.02)], 0.018, 14, 8)), frame, g);
  const gleam = glowSprite('#ffffff', 0.32, 0);
  gleam.position.set(0.4, 0.13, 0.06);
  g.add(gleam);
  return (t) => {
    const k = t % 3;
    gleam.material.opacity = k < 0.6 ? Math.sin((k / 0.6) * Math.PI) : 0;
  };
};

const magnifier: AccessoryBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  const e = eyeSpace(head, 1);
  e.rotation.y += 0.05;
  const g = group(e, parts, [0.02, -0.01, 0.3]);
  mesh(once('lwLensR', () => new THREE.TorusGeometry(0.245, 0.026, 12, 60)), gold(), g);
  mesh(once('lwLensI', () => new THREE.TorusGeometry(0.228, 0.01, 8, 56)), gloss('#7a4a1c', 0.4), g, [0, 0, 0.012]);
  const lens = mesh(once('lwLens', () => new THREE.SphereGeometry(0.235, 40, 24).scale(1, 1, 0.13)), new THREE.MeshPhysicalMaterial({ color: '#dff4ff', transparent: true, opacity: 0.2, roughness: 0.02, clearcoat: 1, depthWrite: false }), g);
  lens.castShadow = false;
  mesh(once('lwGrip', () => lathe(smoothProf([[0.001, -0.62], [0.034, -0.61], [0.042, -0.5], [0.03, -0.38], [0.034, -0.3], [0.024, -0.262]], 26), 22)), gloss('#6b3a1c', 0.3), g, [0, 0, 0], [0, 0, 0.5]);
  mesh(once('lwGripR', () => new THREE.TorusGeometry(0.032, 0.011, 8, 22).rotateX(H)), gold(), g, [Math.sin(0.5) * 0.3, -Math.cos(0.5) * 0.3, 0], [0, 0, 0.5]);
  const shine = mesh(once('lwShineA', () => new THREE.TorusGeometry(0.165, 0.014, 8, 24, 0.9)), mat('lwShineM', () => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75 })), g, [0, 0, 0.04], [0, 0, 1.9]);
  shine.castShadow = false;
  // paw prints: the trail goes on
  const track = Array.from({ length: 5 }, (_, i) => {
    const m = new THREE.MeshBasicMaterial({ color: '#ffd35c', transparent: true, opacity: 0 });
    const p = group(cat.root, parts, [-0.95 + i * 0.32, 0.012, 0.98 + (i % 2) * 0.17], [-H, 0, -0.5]);
    pawCrest(p, m, 0.1, 0);
    p.scale.z = 0.05;
    return m;
  });
  return (t) => {
    g.position.x = 0.02 + Math.sin(t * 0.9) * 0.018;
    g.position.y = -0.01 + Math.cos(t * 1.2) * 0.014;
    g.rotation.z = Math.sin(t * 0.7) * 0.05;
    track.forEach((m, i) => (m.opacity = Math.max(0, Math.sin((t * 0.55 - i * 0.13) * TAU)) * 0.85));
  };
};

/* ---------------- around his neck ---------------- */

const unionScarf: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.neck, parts, [0, -0.05, 0.0], [0.2, 0, 0]);
  const wool = mat('lwWool', () => {
    const t = make('lwWoolT', 512, (c, s) => {
      const cols = ['#123a8c', '#123a8c', '#fffaf2', '#d8182f', '#d8182f', '#fffaf2'];
      for (let i = 0; i < 24; i++) {
        c.fillStyle = cols[i % 6];
        c.fillRect((i * s) / 24, 0, s / 24 + 1, s);
      }
      // ribs of a chunky knit
      for (let y = 0; y < s; y += 14)
        for (let x = 0; x < s; x += 14) {
          c.strokeStyle = 'rgba(0,0,30,.2)';
          c.lineWidth = 3;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + 7, y + 9);
          c.lineTo(x + 14, y);
          c.stroke();
          c.strokeStyle = 'rgba(255,255,255,.28)';
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(x, y + 4);
          c.lineTo(x + 7, y + 13);
          c.lineTo(x + 14, y + 4);
          c.stroke();
        }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.95, sheen: 0.8, sheenColor: new THREE.Color('#ffffff'), side: THREE.DoubleSide });
  });
  const loop = (key: string, R: number, r: number, y: number, tilt: number) => mesh(once(key, () => uvs(new THREE.TorusGeometry(R, r, 18, 80).rotateX(H), 1, 0.4)), wool, g, [0, y, 0], [tilt, 0, 0]);
  loop('lwScarfA', 0.425, 0.092, 0.03, 0.05);
  loop('lwScarfB', 0.46, 0.09, -0.075, -0.06);
  const ends = [[0.12, 0.62, 0.12], [-0.05, 0.5, -0.16]].map(([x, len, lean], i) => {
    const e = group(g, parts, [x + 0.05, -0.08, 0.5], [-0.12, 0, lean]);
    mesh(once('lwScarfE' + i, () => {
      const s = slab(8, 26, (u, v, side) => V((u - 0.5) * 0.2, -len * v, 0.05 * Math.sin(v * 5) + 0.03 * v + (side ? 0.026 : -0.012)));
      const uv = s.getAttribute('uv');
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getY(k) * len * 1.5, uv.getX(k) * 0.4);
      return s;
    }), wool, e);
    for (let k = 0; k < 7; k++) mesh(once('lwFringe', () => new THREE.CapsuleGeometry(0.011, 0.07, 3, 7)), matte(k % 2 ? '#d8182f' : '#fffaf2'), e, [(k - 3) * 0.028, -len - 0.04, 0.05 * Math.sin(5) + 0.035]);
    pack(e);
    return { e, lean, i };
  });
  pack(g);
  return (t) => {
    for (const { e, lean, i } of ends) {
      e.rotation.z = lean + Math.sin(t * 1.4 + i) * 0.05;
      e.rotation.x = -0.12 + Math.sin(t * 1.1 + i * 2) * 0.03;
    }
  };
};

const pocketWatch: AccessoryBuilder = (cat, parts) => {
  const body = group(cat.anchors.body, parts);
  mesh(once('lwWChain', () => tube(Array.from({ length: 44 }, (_, i) => -Math.PI + (i / 43) * TAU).map((a) => onBody(a, 0.985 - 0.29 * Math.max(0, Math.cos(a)) ** 1.6, 0.016)), 0.014, 140, 7)), gold(), body);
  const at = onBody(0, 0.55, 0.075);
  const hang = group(cat.anchors.body, parts, [at.x, at.y + 0.15, at.z], [-0.14, 0, 0]);
  const g = group(hang, parts, [0, -0.17, 0], [0, 0, 0], 1.05);
  mesh(once('lwWatch', () => lathe(smoothProf([[0.001, -0.035], [0.13, -0.033], [0.165, -0.012], [0.17, 0.012], [0.15, 0.03]], 24), 56).rotateX(H)), gold(), g);
  mesh(once('lwWatchR', () => new THREE.TorusGeometry(0.155, 0.017, 12, 56)), gold(), g, [0, 0, 0.028]);
  mesh(once('lwWatchF', () => new THREE.CircleGeometry(0.148, 48)), mat('lwWatchM', () => new THREE.MeshStandardMaterial({ map: make('lwWatchT', 256, (c, s) => {
    c.translate(s / 2, s / 2);
    const d = c.createRadialGradient(0, 0, 0, 0, 0, s / 2);
    d.addColorStop(0, '#ffffff');
    d.addColorStop(1, '#fff0cf');
    c.fillStyle = d;
    c.beginPath();
    c.arc(0, 0, s / 2, 0, TAU);
    c.fill();
    c.fillStyle = '#1b2a66';
    c.font = `800 ${s * 0.12}px Georgia, serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      c.fillText(String(i || 12), Math.sin(a) * s * 0.38, -Math.cos(a) * s * 0.38);
    }
    c.font = `800 ${s * 0.055}px system-ui, sans-serif`;
    c.fillText('NAP O’CLOCK', 0, s * 0.17);
  }), roughness: 0.3 })), g, [0, 0, 0.031]);
  mesh(once('lwCrownW', () => new THREE.CylinderGeometry(0.02, 0.024, 0.036, 14)), gold(), g, [0, 0.185, 0]);
  mesh(once('lwRingW', () => new THREE.TorusGeometry(0.036, 0.009, 8, 24)), gold(), g, [0, 0.225, 0]);
  pack(g);
  const navy = gloss('#1b2a66', 0.3);
  const hand = (key: string, len: number, w: number) => once(key, () => new THREE.BoxGeometry(w, len, 0.006).translate(0, len * 0.4, 0));
  const hour = mesh(hand('lwHr', 0.08, 0.013), navy, g, [0, 0, 0.038]);
  const minute = mesh(hand('lwMn', 0.12, 0.009), navy, g, [0, 0, 0.044]);
  const second = mesh(hand('lwSc', 0.125, 0.004), gloss('#d8182f', 0.3), g, [0, 0, 0.049]);
  mesh(ball(), gold(), g, [0, 0, 0.052], [0, 0, 0], [0.011, 0.011, 0.008]);
  const glass = mesh(once('lwWGlass', () => new THREE.SphereGeometry(0.15, 32, 16).scale(1, 1, 0.16)), mat('lwWGlassM', () => new THREE.MeshPhysicalMaterial({ color: '#eaf8ff', transparent: true, opacity: 0.16, roughness: 0.02, clearcoat: 1, depthWrite: false })), g, [0, 0, 0.044]);
  glass.castShadow = false;
  return (t) => {
    const n = new Date();
    const s = n.getSeconds();
    const m = n.getMinutes() + s / 60;
    second.rotation.z = (-s / 60) * TAU;
    minute.rotation.z = (-m / 60) * TAU;
    hour.rotation.z = -(((n.getHours() % 12) + m / 60) / 12) * TAU;
    hang.rotation.z = Math.sin(t * 2.1) * 0.07;
  };
};

const grandRuff: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.neck, parts, [0, -0.015, 0.01], [0.2, 0, 0]);
  const lace = mat('lwLace', () => new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.8, sheen: 1, sheenColor: new THREE.Color('#dfe6ff'), side: THREE.DoubleSide, vertexColors: true }));
  // pleats that stand up like a paper fan
  const pleats = (key: string, R0: number, R1: number, n: number, amp: number) =>
    once(key, () => {
      const N = n * 14;
      const s = slab(N, 8, (u, v, side) => {
        const a = u * TAU;
        const r = R0 + (R1 - R0) * v;
        const w = Math.sin(a * n);
        const y = amp * (0.35 + 0.65 * v) * w + (side ? 0.006 : -0.006);
        return V(Math.sin(a + 0.025 * Math.cos(a * n) * v) * r, y, Math.cos(a + 0.025 * Math.cos(a * n) * v) * r);
      });
      const p = s.getAttribute('position');
      const c: number[] = [];
      for (let i = 0; i < p.count; i++) {
        const r = Math.hypot(p.getX(i), p.getZ(i));
        const k = 0.66 + 0.34 * ((r - R0) / (R1 - R0)) + 0.12 * Math.sign(p.getY(i));
        c.push(Math.min(1, k * 0.98), Math.min(1, k * 0.98), Math.min(1, k * 1.04));
      }
      s.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      return s;
    });
  mesh(pleats('lwRuffA', 0.33, 0.76, 30, 0.062), lace, g);
  mesh(pleats('lwRuffB', 0.32, 0.6, 24, 0.05), lace, g, [0, 0.085, 0]);
  for (const [R, n, y, amp] of [[0.76, 30, 0, 0.062], [0.6, 24, 0.085, 0.05]] as const)
    mesh(once('lwRuffE' + n, () => tube(Array.from({ length: n * 10 }, (_, i) => (i / (n * 10)) * TAU).map((a) => V(Math.sin(a) * R, amp * Math.sin(a * n), Math.cos(a) * R)), 0.0075, n * 20, 5, true)), gold(), g, [0, y, 0]);
  // a jewel on a ribbon
  mesh(once('lwRuffBand', () => new THREE.TorusGeometry(0.36, 0.035, 10, 60).rotateX(H)), satin('#5b2a9c'), g, [0, 0.14, 0]);
  const j = group(g, parts, [0, 0.02, 0.76], [-0.3, 0, 0]);
  mesh(once('lwRuffJ', () => new THREE.TorusGeometry(0.058, 0.014, 10, 30)), gold(), j);
  mesh(ball(), jewel('#e0204a'), j, [0, 0, 0.004], [0, 0, 0], [0.05, 0.05, 0.028]);
  const drop = mesh(ball(), mat('lwPearl', () => new THREE.MeshPhysicalMaterial({ color: '#fffaf3', roughness: 0.14, iridescence: 1, iridescenceIOR: 1.6, clearcoat: 1 })), j, [0, -0.1, 0], [0, 0, 0], [0.03, 0.04, 0.03]);
  return (t) => {
    drop.position.x = Math.sin(t * 2.4) * 0.012;
  };
};

/* ---------------- on his back ---------------- */

const stormBrolly: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.back, parts, [0.1, 0.05, -0.1]);
  const up = group(g, parts, [0, 0, 0]);
  mesh(once('lwBrStick', () => tube([V(0, -0.25, 0), V(0.1, 0.6, -0.02), V(0.16, 1.72, 0.04)], 0.018, 24, 8)), gloss('#6b3a1c', 0.35), up);
  mesh(once('lwBrHook', () => tube([V(0, -0.25, 0), V(-0.01, -0.34, 0), V(0.05, -0.4, 0), V(0.11, -0.34, 0)], 0.024, 24, 9)), gloss('#8a4a22', 0.3), up);
  const top = group(up, parts, [0.16, 1.72, 0.04], [0.06, 0, -0.1]);
  // eight panels: the flag runs all the way round
  mesh(once('lwBrTop', () => {
    const N = 96;
    const s = slab(N, 16, (u, v, side) => {
      const a = u * TAU;
      const rib = Math.abs(Math.sin(a * 4));
      const r = 0.82 * Math.sin(v * 1.32) / Math.sin(1.32);
      const drop = 0.34 * v ** 2.1 - 0.05 * rib * v ** 3;
      return V(Math.sin(a) * r * (1 - 0.05 * rib * v), -drop + (side ? 0.006 : -0.002), Math.cos(a) * r * (1 - 0.05 * rib * v));
    });
    // seen from above, the whole flag lies over it
    const p = s.getAttribute('position');
    const uv = s.getAttribute('uv');
    for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / 1.72, 0.5 - p.getZ(i) / 1.72);
    return s;
  }), flagCloth(), top);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    mesh(once('lwBrRib' + i, () => tube(Array.from({ length: 9 }, (_, k) => k / 8).map((v) => V((Math.sin(a) * 0.82 * Math.sin(v * 1.32)) / Math.sin(1.32), -0.34 * v ** 2.1 - 0.012, (Math.cos(a) * 0.82 * Math.sin(v * 1.32)) / Math.sin(1.32))), 0.0075, 18, 5)), gold(), top);
    mesh(ball(), gold(), top, [Math.sin(a) * 0.83, -0.35, Math.cos(a) * 0.83], [0, 0, 0], [0.018, 0.018, 0.018]);
  }
  mesh(once('lwBrTip', () => new THREE.ConeGeometry(0.02, 0.14, 12)), gold(), top, [0, 0.06, 0]);
  pack(top);
  // it rains on the umbrella, never on him
  const rain = drift(up, parts, { map: make('lwDropT', 64, (c, s) => {
    const d = c.createLinearGradient(0, 6, 0, s - 6);
    d.addColorStop(0, 'rgba(255,255,255,0)');
    d.addColorStop(1, 'rgba(255,255,255,.95)');
    c.strokeStyle = d;
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(s / 2, 8);
    c.lineTo(s / 2, s - 8);
    c.stroke();
  }), colors: ['#bfe2ff', '#ffffff', '#9fd0ff'], n: 34, inner: 0.1, radius: 0.86, height: 0.5, size: 0.11, speed: -1.3, swirl: 0, sway: 0, spin: 0 });
  parts[parts.length - 1].position.set(0.16, 1.78, 0.04);
  mesh(once('lwBrBelt', () => tube(Array.from({ length: 40 }, (_, i) => (i / 40) * TAU).map((a) => onBody(a, 0.7 + 0.2 * Math.sin(a + 0.3), 0.018)), 0.02, 130, 8, true)), matte('#6b3a1c', 0.6), group(cat.anchors.body, parts));
  return (t) => {
    rain(t);
    upright(cat, up);
    up.rotateZ(Math.sin(t * 1.3) * 0.03);
    top.rotation.y = Math.sin(t * 0.6) * 0.12;
  };
};

const bagpipes: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.back, parts, [0.02, 0.08, -0.2]);
  const tartan = mat('lwTartan', () => {
    const t = make('lwTartanT', 256, (c, s) => {
      c.fillStyle = '#b8142c';
      c.fillRect(0, 0, s, s);
      const bar = (o: number, w: number, col: string) => {
        c.fillStyle = col;
        c.fillRect(o * s, 0, w * s, s);
        c.fillRect(0, o * s, s, w * s);
      };
      bar(0.08, 0.26, 'rgba(12,70,50,.72)');
      bar(0.56, 0.26, 'rgba(20,30,90,.66)');
      bar(0.2, 0.025, '#ffd35c');
      bar(0.68, 0.025, '#fff6ea');
      bar(0.44, 0.03, 'rgba(0,0,20,.6)');
    }, 1);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.85, sheen: 0.8, sheenColor: new THREE.Color('#ffb0a0'), side: THREE.DoubleSide });
  });
  const bag = mesh(once('lwBag', () => uvs(new THREE.SphereGeometry(1, 34, 22), 3, 2)), tartan, g, [0, 0, 0], [0, 0, 0.2], [0.4, 0.28, 0.24]);
  bag.userData.loose = true;
  const wood = gloss('#2c1c1c', 0.25);
  const ivory = gloss('#fff3dc', 0.35);
  // three pipes that rise over his shoulder, each with a tassel
  for (const [x, z, len, lean] of [[-0.16, -0.02, 1.3, -0.42], [0.02, -0.08, 1.12, -0.2], [0.2, -0.05, 0.98, 0.02]]) {
    const p = group(g, parts, [x, 0.18, z], [-0.12, 0, -lean]);
    mesh(once('lwPipe' + len, () => lathe([[0.03, 0], [0.034, len * 0.45], [0.024, len * 0.46], [0.03, len * 0.8], [0.055, len * 0.95], [0.06, len], [0.03, len]], 20)), wood, p);
    for (const k of [0.02, 0.45, 0.62, 0.82, 0.97]) mesh(once('lwPipeR' + k, () => new THREE.TorusGeometry(k > 0.9 ? 0.058 : 0.034, 0.012, 8, 24).rotateX(H)), k === 0.45 || k > 0.9 ? gold() : ivory, p, [0, len * k, 0]);
    mesh(once('lwPipeT', () => new THREE.ConeGeometry(0.03, 0.12, 12)), satin('#ffd35c'), p, [0.05, len * 0.52, 0.02]);
    pack(p);
  }
  mesh(once('lwChanter', () => tube([V(0.36, 0.05, 0.02), V(0.5, 0.02, 0.22), V(0.52, -0.12, 0.44)], 0.026, 20, 9)), wood, g);
  mesh(once('lwBagBelt', () => tube(Array.from({ length: 40 }, (_, i) => (i / 40) * TAU).map((a) => onBody(a, 0.72, 0.016)), 0.022, 130, 8, true)), gloss('#2c1c1c', 0.4), group(cat.anchors.body, parts));
  pack(g);
  const tune = drift(g, parts, { map: make('lwNoteT', 96, (c) => {
    c.translate(48, 48);
    c.fillStyle = c.strokeStyle = '#fff';
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    c.ellipse(-8, 26, 14, 10, -0.35, 0, TAU);
    c.fill();
    c.beginPath();
    c.moveTo(4, 24);
    c.lineTo(4, -32);
    c.quadraticCurveTo(10, -14, 26, -10);
    c.stroke();
  }), colors: ['#ffd35c', '#ff8aa0', '#8fd0ff'], n: 8, inner: 0.05, radius: 0.45, height: 0.8, size: 0.15, speed: 0.3, swirl: 0.4, sway: 0.07, spin: 0.3 });
  parts[parts.length - 1].position.set(-0.2, 1.15, 0);
  return (t) => {
    tune(t);
    const k = 1 + Math.sin(t * 2.6) * 0.05;
    bag.scale.set(0.4 * k, 0.28 * k, 0.24 * k);
  };
};

/* ---------------- on his paws ---------------- */

const unionBoots: AccessoryBuilder = (cat, parts) => {
  const red = gloss('#d8182f', 0.2);
  const flagged = mat('lwBootM', () => {
    const t = flag().clone();
    t.wrapS = THREE.RepeatWrapping;
    t.needsUpdate = true;
    return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide });
  });
  const navy = gloss('#123a8c', 0.2);
  const dress = (g: THREE.Group) => {
    mesh(once('lwBoot', () => uvs(lathe([[0.132, -0.67], [0.146, -0.6], [0.146, -0.44], [0.156, -0.31], [0.162, -0.28]], 36), 2, 1, 0.25)), flagged, g);
    mesh(once('lwBootR', () => new THREE.TorusGeometry(0.16, 0.02, 10, 36).rotateX(H)), red, g, [0, -0.285, 0]);
    mesh(ball(), navy, g, [0, -0.71, 0.058], [0, 0, 0], [0.16, 0.115, 0.2]);
    mesh(once('lwBootS', () => new THREE.CylinderGeometry(1, 1, 1, 32)), red, g, [0, -0.795, 0.056], [0, 0, 0], [0.168, 0.03, 0.21]);
    mesh(once('lwBootC', () => lathe([[0.15, -0.63], [0.158, -0.62], [0.156, -0.59], [0.147, -0.585]], 34)), gloss('#fffaf4', 0.3), g);
  };
  frontLegs(cat, parts, dress);
  for (const a of [cat.legs.BL, cat.legs.BR]) dress(group(a, parts));
  hindParts(cat, parts, null, navy);
  return undefined;
};

const shinySpats: AccessoryBuilder = (cat, parts) => {
  const black = gloss('#17131f', 0.05, { envMapIntensity: 1.6 });
  const white = mat('lwSpat', () => new THREE.MeshPhysicalMaterial({ color: '#fffaf2', roughness: 0.7, sheen: 1, sheenColor: new THREE.Color('#dfe6ff'), side: THREE.DoubleSide }));
  const dress = (g: THREE.Group, side: number) => {
    mesh(ball(), black, g, [0, -0.715, 0.065], [0, 0, 0], [0.152, 0.106, 0.205]);
    mesh(once('lwSpatS', () => new THREE.CylinderGeometry(1, 1, 1, 32)), black, g, [0, -0.796, 0.06], [0, 0, 0], [0.158, 0.026, 0.208]);
    mesh(once('lwSpatG', () => {
      const s = lathe(smoothProf([[0.185, -0.71], [0.158, -0.64], [0.138, -0.54], [0.142, -0.46]], 22), 44);
      const p = s.getAttribute('position');
      for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.6) p.setZ(i, p.getZ(i) * (1 + (-0.6 - p.getY(i)) * 1.8) + (-0.6 - p.getY(i)) * 0.35);
      s.computeVertexNormals();
      return s;
    }), white, g);
    mesh(once('lwSpatR', () => new THREE.TorusGeometry(0.141, 0.012, 8, 32).rotateX(H)), black, g, [0, -0.46, 0]);
    for (let i = 0; i < 4; i++) mesh(ball(), gold(), g, [0.148 * side, -0.5 - i * 0.05, 0.035 + i * 0.008], [0, 0, 0], [0.012, 0.015, 0.015]);
  };
  frontLegs(cat, parts, dress);
  dress(group(cat.legs.BL, parts), 1);
  dress(group(cat.legs.BR, parts), -1);
  hindParts(cat, parts, null, black);
  const stars = [cat.anchors.legFL, cat.anchors.legFR].map((a) => {
    const g = group(a, parts, [0.05, -0.66, 0.24]);
    const s = glowSprite('#ffffff', 0.22, 0);
    g.add(s);
    return s;
  });
  return (t) => stars.forEach((s, i) => (s.material.opacity = Math.max(0, Math.sin(t * 1.5 + i * 2)) ** 8));
};

/* ---------------- on his tail ---------------- */

const lampTail: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.tailGroup, parts);
  const iron = gloss('#232838', 0.3);
  mesh(once('lwLampH', () => lathe([[0.074, -0.06], [0.092, -0.055], [0.092, -0.02], [0.06, 0.0], [0.05, 0.03]], 26).rotateX(H)), iron, g);
  mesh(once('lwLampA', () => new THREE.CylinderGeometry(0.032, 0.04, 0.12, 12).rotateX(H)), iron, g, [0, 0, 0.07]);
  // a lantern with six panes
  const pane = new THREE.MeshPhysicalMaterial({ color: '#ffe6a0', emissive: '#ffc04a', emissiveIntensity: 1.5, roughness: 0.1, transparent: true, opacity: 0.88 });
  mesh(once('lwLampG', () => new THREE.CylinderGeometry(0.128, 0.085, 0.24, 6).rotateX(H)), pane, g, [0, 0, 0.25]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    mesh(once('lwLampB' + i, () => tube([V(Math.sin(a) * 0.087, Math.cos(a) * 0.087, 0.13), V(Math.sin(a) * 0.13, Math.cos(a) * 0.13, 0.37)], 0.0095, 3, 6)), iron, g);
  }
  mesh(once('lwLampR0', () => new THREE.CylinderGeometry(0.094, 0.094, 0.024, 6).rotateX(H)), iron, g, [0, 0, 0.13]);
  mesh(once('lwLampR1', () => new THREE.CylinderGeometry(0.145, 0.145, 0.026, 6).rotateX(H)), iron, g, [0, 0, 0.375]);
  mesh(once('lwLampT', () => new THREE.CylinderGeometry(0.035, 0.13, 0.1, 6).rotateX(H)), iron, g, [0, 0, 0.435]);
  mesh(ball(), gold(), g, [0, 0, 0.505], [0, 0, 0], [0.03, 0.03, 0.036]);
  const halo = glowSprite('#ffce6a', 0.8, 0.6);
  halo.position.z = 0.25;
  g.add(halo);
  // a moth that cannot stay away
  const moth = group(g, parts, [0, 0, 0.25]);
  const w = [1, -1].map((s) => mesh(ball(), gloss('#fff3dc', 0.6), moth, [0.26, 0.026 * s, 0], [0, 0, 0], [0.028, 0.036, 0.006]));
  return (t) => {
    onTail(cat, g, 1);
    const f = 1 + Math.sin(t * 3) * 0.08 + Math.sin(t * 11) * 0.03;
    pane.emissiveIntensity = 1.5 * f;
    halo.material.opacity = 0.52 * f;
    moth.rotation.set(Math.sin(t * 1.3) * 0.8, 0, t * 2.4);
    w.forEach((x, i) => (x.rotation.x = (i ? -1 : 1) * Math.sin(t * 32) * 0.9));
  };
};

const flagTail: AccessoryBuilder = (cat, parts) => {
  const hold = group(cat.tailGroup, parts);
  mesh(once('lwClipT', () => new THREE.TorusGeometry(0.086, 0.02, 9, 26)), gold(), hold);
  const g = group(hold, parts, [0, 0.08, 0]);
  mesh(once('lwPoleT', () => new THREE.CylinderGeometry(0.014, 0.014, 0.62, 10).translate(0, 0.31, 0)), gloss('#fff3e0', 0.4), g);
  mesh(ball(), gold(), g, [0, 0.635, 0], [0, 0, 0], [0.028, 0.028, 0.028]);
  const geo = new THREE.PlaneGeometry(0.52, 0.29, 18, 6).translate(0.27, 0.46, 0);
  const pos = geo.getAttribute('position');
  const rest = Float32Array.from(pos.array);
  mesh(geo, flagCloth(), g);
  return (t) => {
    onTail(cat, hold, 0.84);
    for (let i = 0; i < pos.count; i++) {
      const x = rest[i * 3];
      const k = x / 0.52;
      pos.setZ(i, Math.sin(x * 14 - t * 6) * 0.05 * k);
      pos.setY(i, rest[i * 3 + 1] - 0.03 * k * k + Math.sin(x * 9 - t * 4) * 0.008 * k);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  };
};

export const LONDONWEAR: Partial<Record<AccessoryId, AccessoryBuilder>> = {
  timeForTea, topDeck, bowlerRose, percyPigeon, crownJewels, unionShades, magnifier, unionScarf, pocketWatch, grandRuff, stormBrolly, bagpipes, unionBoots, shinySpats, lampTail, flagTail,
};
