/**
 * Whiskerwick, the school of magic of the London pass: two of its students in
 * scarlet and gold (Barnaby, with his round specs, the bolt on his brow, his
 * scarf and his snowy owl; Juniper, with her cloud of curls and her books) and the things of the school, loose, to wear with
 * anything: specs, a scarf, a first wand, a practice broom and an owl with
 * the post. For the shop: the starry hat of the old days and a potion on a
 * ribbon.
 */
import * as THREE from 'three';
import type { AccessoryId, SkinId } from '../../config/cosmetics';
import type { Cat } from '../CatRig';
import { H, V, centred, cuff, cutout, dice, drift, frontLegs, group, hindParts, lathe, mat, onBody, uvs, type AccessoryBuilder, type SkinBuilder } from '../dress';
import { HEAD_MID, beadGeo, bodyShell, drape, embers, glowSprite, gold, headYP, lit, mesh, onHead, once, pack, pawCrest, quill, satin, slab, tube } from '../parts';
import { drawStar, make } from '../textures';
import { starDot } from './fabrics';
import { onTail } from './gear';

const TAU = Math.PI * 2;
const ball = beadGeo;
export const gloss = (c: string, rough = 0.24, more: THREE.MeshPhysicalMaterialParameters = {}) =>
  mat(`ww${c}${rough}${Object.keys(more).join('')}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, clearcoat: 0.9, clearcoatRoughness: 0.1, side: THREE.DoubleSide, ...more }));
export const felt = (c: string, sheen = '#ffffff') => mat(`wwF${c}${sheen}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.92, sheen: 0.8, sheenColor: new THREE.Color(sheen), sheenRoughness: 0.45, side: THREE.DoubleSide }));
export const metal = (c: string, rough = 0.28) => mat(`wwMe${c}${rough}`, () => new THREE.MeshStandardMaterial({ color: c, metalness: 0.9, roughness: rough, envMapIntensity: 1.5 }));
export const smoothProf = (prof: [number, number][], n = 30) => new THREE.SplineCurve(prof.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n).map((p) => [Math.max(0.0005, p.x), p.y] as [number, number]);
export const woven = (key: string, base: string, draw?: (g: CanvasRenderingContext2D, s: number) => void, size = 1024) =>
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
export const wears = (key: string, tex: () => THREE.Texture, more: THREE.MeshPhysicalMaterialParameters = {}) => mat(key, () => new THREE.MeshPhysicalMaterial({ map: centred(key, tex), roughness: 0.8, side: THREE.DoubleSide, ...more }));
/** a crescent moon, as a flat shape */
export const crescent = (R: number) => {
  const s = new THREE.Shape();
  s.absarc(0, 0, R, 0.8, TAU - 0.8, false);
  s.absarc(R * 0.45, 0, R * 0.75, TAU - 1.16, 1.16, true);
  return s;
};
export const star5 = () =>
  once('wwStar5', () => {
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

/** a knitted rib: little v's in rows, lighter on one edge */
function knit(g: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, step: number, dark: string, light: string) {
  g.save();
  g.beginPath();
  g.rect(x0, y0, w, h);
  g.clip();
  for (let y = y0; y < y0 + h; y += step)
    for (let x = x0; x < x0 + w; x += step) {
      g.strokeStyle = dark;
      g.lineWidth = step * 0.22;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + step / 2, y + step * 0.62);
      g.lineTo(x + step, y);
      g.stroke();
      g.strokeStyle = light;
      g.lineWidth = step * 0.14;
      g.beginPath();
      g.moveTo(x, y + step * 0.3);
      g.lineTo(x + step / 2, y + step * 0.92);
      g.lineTo(x + step, y + step * 0.3);
      g.stroke();
    }
  g.restore();
}

/* ================================================================== */
/* The school: things the two students share                           */
/* ================================================================== */

/**
 * Their uniform: a white shirt with a striped tie, a grey knitted jumper with
 * a V in the colours of the school, and below it trousers, or a pleated skirt.
 */
const uniform = (key: string, tie: [string, string], trim: [string, string], skirt: boolean) =>
  woven(key, '#f7f6f2', (g, s) => {
    const mid = s / 2;
    // the shirt, with fine creases
    g.fillStyle = 'rgba(120,130,170,.10)';
    for (let i = 0; i < 60; i++) g.fillRect((i * s) / 60, 0, 2, s * 0.4);
    // the tie: a knot, then down under the jumper, striped on the slant
    g.save();
    g.beginPath();
    g.moveTo(mid - s * 0.022, s * 0.035);
    g.lineTo(mid + s * 0.022, s * 0.035);
    g.lineTo(mid + s * 0.016, s * 0.075);
    g.lineTo(mid + s * 0.034, s * 0.36);
    g.lineTo(mid, s * 0.4);
    g.lineTo(mid - s * 0.034, s * 0.36);
    g.lineTo(mid - s * 0.016, s * 0.075);
    g.closePath();
    g.clip();
    g.fillStyle = tie[0];
    g.fillRect(mid - s * 0.05, 0, s * 0.1, s * 0.45);
    g.strokeStyle = tie[1];
    g.lineWidth = s * 0.011;
    for (let y = -s * 0.1; y < s * 0.5; y += s * 0.034) {
      g.beginPath();
      g.moveTo(mid - s * 0.06, y);
      g.lineTo(mid + s * 0.06, y + s * 0.05);
      g.stroke();
    }
    g.fillStyle = 'rgba(0,0,0,.22)';
    g.fillRect(mid - s * 0.022, s * 0.07, s * 0.044, s * 0.006);
    g.restore();
    // the points of the collar
    g.fillStyle = '#ffffff';
    g.strokeStyle = 'rgba(90,100,140,.45)';
    g.lineWidth = 3;
    for (const k of [-1, 1]) {
      g.beginPath();
      g.moveTo(mid + k * s * 0.02, s * 0.02);
      g.lineTo(mid + k * s * 0.075, s * 0.0);
      g.lineTo(mid + k * s * 0.058, s * 0.085);
      g.closePath();
      g.fill();
      g.stroke();
    }
    // the jumper, everywhere but the V
    const vee = (k: number) => {
      g.beginPath();
      g.moveTo(0, s * 0.09 - k);
      g.lineTo(mid - s * 0.1 - k, s * 0.03 - k);
      g.lineTo(mid, s * 0.38 + k);
      g.lineTo(mid + s * 0.1 + k, s * 0.03 - k);
      g.lineTo(s, s * 0.09 - k);
      g.lineTo(s, s * (skirt ? 0.64 : 0.8));
      g.lineTo(0, s * (skirt ? 0.64 : 0.8));
      g.closePath();
    };
    g.fillStyle = '#7f8394';
    vee(0);
    g.fill();
    g.save();
    vee(0);
    g.clip();
    knit(g, 0, 0, s, s, s / 64, 'rgba(40,44,64,.32)', 'rgba(255,255,255,.12)');
    g.restore();
    // the V and the hem in the colours of the school
    g.lineJoin = 'round';
    for (const [w, c] of [[s * 0.03, trim[0]], [s * 0.016, trim[1]], [s * 0.005, trim[0]]] as const) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(mid - s * 0.1, s * 0.03);
      g.lineTo(mid, s * 0.38);
      g.lineTo(mid + s * 0.1, s * 0.03);
      g.stroke();
    }
    const hem = s * (skirt ? 0.6 : 0.75);
    g.fillStyle = '#6c7082';
    g.fillRect(0, hem, s, s * 0.045);
    knit(g, 0, hem, s, s * 0.045, s / 90, 'rgba(30,34,54,.35)', 'rgba(255,255,255,.1)');
    g.fillStyle = trim[0];
    g.fillRect(0, hem + s * 0.008, s, s * 0.01);
    g.fillStyle = trim[1];
    g.fillRect(0, hem + s * 0.024, s, s * 0.008);
    if (skirt) {
      // a pleated skirt, grey, with a fine check
      const top = s * 0.645;
      g.fillStyle = '#5d6072';
      g.fillRect(0, top, s, s - top);
      for (let i = 0; i < 40; i++) {
        const x = (i * s) / 40;
        const d = g.createLinearGradient(x, 0, x + s / 40, 0);
        d.addColorStop(0, 'rgba(255,255,255,.14)');
        d.addColorStop(0.5, 'rgba(255,255,255,0)');
        d.addColorStop(1, 'rgba(10,10,30,.3)');
        g.fillStyle = d;
        g.fillRect(x, top, s / 40, s - top);
      }
      g.strokeStyle = 'rgba(200,200,230,.12)';
      g.lineWidth = 2;
      for (let y = top; y < s; y += s / 46) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(s, y);
        g.stroke();
      }
    } else {
      // grey flannel trousers
      g.fillStyle = '#3a3b48';
      g.fillRect(0, s * 0.795, s, s * 0.21);
      g.fillStyle = 'rgba(255,255,255,.05)';
      for (let i = 0; i < 300; i++) g.fillRect((i * 37) % s, s * 0.8 + ((i * 53) % (s * 0.2)), 3, 1.5);
    }
  });

/** the school robe: black wool outside, the colour of the student inside, piped at the edges */
function robe(cat: Cat, parts: THREE.Object3D[], key: string, lining: string, piping: THREE.Material, hood = true) {
  const cloak = group(cat.anchors.neck, parts, [0, 0, -0.02]);
  const d = drape({ arc: 4.25, path: [[0.38, 0.03], [0.58, -0.13], [0.76, -0.42], [0.9, -0.7], [1.04, -0.865], [1.2, -0.905]], folds: 9, amp: 0.072 });
  const wool = woven('wwRobeT', '#1f1c28', (g, s) => {
    for (let i = 0; i < 120; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.08)';
      g.fillRect((i * s) / 120, 0, s / 240, s);
    }
  });
  mesh(d.geo, mat('wwRobeO', () => new THREE.MeshPhysicalMaterial({ map: wool, vertexColors: true, roughness: 0.84, sheen: 0.6, sheenColor: new THREE.Color('#615d88'), sheenRoughness: 0.5, side: THREE.FrontSide })), cloak);
  mesh(d.geo, mat(`wwRobeI${key}`, () => new THREE.MeshPhysicalMaterial({ color: lining, vertexColors: true, roughness: 0.42, sheen: 1, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.3, side: THREE.BackSide })), cloak);
  for (const e of [d.left, d.right]) mesh(tube(e, 0.021, 50, 8), piping, cloak);
  mesh(tube(d.hem, 0.016, 170, 6), piping, cloak);
  // a hood that lies folded on the back
  if (hood) mesh(once('wwHood', () => lathe(smoothProf([[0.4, 0.02], [0.5, 0.06], [0.6, 0.05], [0.66, -0.02], [0.6, -0.1]], 18), 50, Math.PI - 1.05, 2.1)), mat('wwRobeH', () => new THREE.MeshPhysicalMaterial({ map: wool, roughness: 0.84, sheen: 0.6, sheenColor: new THREE.Color('#615d88'), side: THREE.DoubleSide })), cloak, [0, -0.02, -0.03]);
  if (hood) mesh(once('wwHoodE', () => tube(Array.from({ length: 30 }, (_, i) => {
    const a = Math.PI - 1.05 + (i / 29) * 2.1;
    return V(Math.sin(a) * 0.6, -0.08, Math.cos(a) * 0.6 - 0.03);
  }), 0.02, 40, 6)), piping, cloak);
  pack(cloak);
  return cloak;
}

/** the sleeves of the robe, a white cuff below, a stripe in the colour of the student, and polished shoes */
function sleeves(cat: Cat, parts: THREE.Object3D[], stripe: THREE.Material, shoe: THREE.Material, more?: (g: THREE.Group, side: 1 | -1) => void) {
  const wool = mat('wwSleeve', () => new THREE.MeshPhysicalMaterial({ color: '#1d1a24', roughness: 0.84, sheen: 0.6, sheenColor: new THREE.Color('#5e5a84'), side: THREE.DoubleSide }));
  frontLegs(cat, parts, (g, side) => {
    mesh(cuff('wwSleeveS', smoothProf([[0.118, 0.3], [0.138, 0.1], [0.152, -0.14], [0.182, -0.33], [0.212, -0.415], [0.205, -0.425]], 16)), wool, g);
    mesh(once('wwSleeveB', () => new THREE.TorusGeometry(0.21, 0.016, 8, 40).rotateX(H)), stripe, g, [0, -0.415, 0]);
    mesh(cuff('wwCuff', [[0.14, -0.4], [0.142, -0.47], [0.136, -0.48]]), gloss('#fbfaf6', 0.6), g);
    mesh(ball(), shoe, g, [0, -0.71, 0.05], [0, 0, 0], [0.144, 0.108, 0.164]);
    mesh(ball(), shoe, g, [0, -0.735, 0.13], [0, 0, 0], [0.11, 0.06, 0.1]);
    more?.(g, side);
  });
}

/** round specs of thin wire, a little gleam going across now and then */
function specs(cat: Cat, parts: THREE.Object3D[], wire: THREE.Material) {
  const g = group(cat.anchors.face, parts, [0, 0.0, 0.085]);
  const glass = mat('wwLensM', () => new THREE.MeshPhysicalMaterial({ color: '#eef8ff', transparent: true, opacity: 0.16, roughness: 0.02, clearcoat: 1, depthWrite: false }));
  for (const s of [1, -1]) {
    const one = group(g, parts, [0.258 * s, 0, 0], [0, 0.19 * s, 0]);
    mesh(once('wwRim', () => new THREE.TorusGeometry(0.205, 0.015, 10, 56)), wire, one);
    mesh(once('wwLens', () => new THREE.CircleGeometry(0.2, 40)), glass, one, [0, 0, -0.004]).castShadow = false;
    mesh(once('wwHinge', () => new THREE.CylinderGeometry(0.016, 0.016, 0.05, 8)), wire, one, [0.205 * s, 0.03, -0.01]);
    mesh(once('wwTemple' + s, () => tube([V(0.465 * s, 0.035, -0.04), V(0.57 * s, 0.07, -0.24), V(0.62 * s, 0.04, -0.5)], 0.011, 20, 6)), wire, g);
  }
  mesh(once('wwBridge', () => tube([V(-0.06, 0.02, -0.01), V(0, 0.065, 0.01), V(0.06, 0.02, -0.01)], 0.012, 14, 6)), wire, g);
  pack(g);
  const gleam = glowSprite('#ffffff', 0.26, 0);
  g.add(gleam);
  return (t: number) => {
    // a gleam slides across one lens, then the other
    const k = t % 4;
    const u = k < 0.8 ? k / 0.8 : 1;
    gleam.material.opacity = k < 0.8 ? Math.sin(u * Math.PI) * 0.85 : 0;
    gleam.position.set(-0.45 + u * 0.9, 0.1 - u * 0.08, 0.03);
  };
}

/** a long knitted scarf, wound round twice, its ends with a fringe */
function scarf(cat: Cat, parts: THREE.Object3D[], key: string, a: string, b: string) {
  const g = group(cat.anchors.neck, parts, [0, -0.05, 0.0], [0.2, 0, 0]);
  const wool = mat(`wwWool${key}`, () => {
    const t = make(`wwWoolT${key}`, 512, (c, s) => {
      for (let i = 0; i < 16; i++) {
        c.fillStyle = i % 4 < 2 ? a : b;
        c.fillRect((i * s) / 16, 0, s / 16 + 1, s);
      }
      knit(c, 0, 0, s, s, 14, 'rgba(30,0,10,.3)', 'rgba(255,240,200,.1)');
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.95, sheen: 0.35, sheenColor: new THREE.Color('#ffd9a0'), side: THREE.DoubleSide });
  });
  const loop = (k: string, R: number, r: number, y: number, tilt: number) => mesh(once(k, () => uvs(new THREE.TorusGeometry(R, r, 18, 80).rotateX(H), 1, 0.4)), wool, g, [0, y, 0], [tilt, 0, 0]);
  loop('wwScarfA', 0.425, 0.094, 0.03, 0.05);
  loop('wwScarfB', 0.46, 0.09, -0.08, -0.06);
  const ends = [[0.13, 0.66, 0.1], [-0.06, 0.52, -0.15]].map(([x, len, lean], i) => {
    const e = group(g, parts, [x + 0.05, -0.08, 0.5], [-0.12, 0, lean]);
    mesh(once('wwScarfE' + i, () => {
      const s = slab(8, 26, (u, v, side) => V((u - 0.5) * 0.2, -len * v, 0.05 * Math.sin(v * 5) + 0.03 * v + (side ? 0.026 : -0.012)));
      const uv = s.getAttribute('uv');
      // the stripes run across the ends
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getY(k) * len * 1.6, uv.getX(k) * 0.4);
      return s;
    }), wool, e);
    for (let k = 0; k < 7; k++) mesh(once('wwFringe', () => new THREE.CapsuleGeometry(0.011, 0.07, 3, 7)), felt(k % 2 ? a : b), e, [(k - 3) * 0.028, -len - 0.04, 0.05 * Math.sin(5) + 0.035]);
    pack(e);
    return { e, lean, i };
  });
  pack(g);
  return (t: number) => {
    for (const { e, lean, i } of ends) {
      e.rotation.z = lean + Math.sin(t * 1.4 + i) * 0.05;
      e.rotation.x = -0.12 + Math.sin(t * 1.1 + i * 2) * 0.03;
    }
  };
}

/** a wand of turned wood: a grip with rings, and a tip that shines */
function wand(parent: THREE.Object3D, parts: THREE.Object3D[], p: [number, number, number], r: [number, number, number], wood: string, light: string, size = 1) {
  const g = group(parent, parts, p, r, size);
  mesh(once(`wwWand`, () => lathe(smoothProf([[0.001, -0.15], [0.03, -0.148], [0.036, -0.12], [0.03, -0.09], [0.037, -0.06], [0.03, -0.03], [0.034, -0.01], [0.024, 0.02], [0.017, 0.2], [0.01, 0.36], [0.006, 0.42], [0.001, 0.43]], 40), 18)), gloss(wood, 0.35), g);
  for (const y of [-0.105, -0.045]) mesh(once('wwWandR', () => new THREE.TorusGeometry(0.034, 0.008, 6, 20).rotateX(H)), gold(), g, [0, y, 0]);
  const tip = glowSprite(light, 0.22, 0.9);
  tip.position.y = 0.44;
  g.add(tip);
  // sparks that circle the tip
  const sparks = Array.from({ length: 4 }, () => {
    const s = glowSprite(light, 0.09, 0);
    g.add(s);
    return s;
  });
  pack(g);
  return (t: number) => {
    tip.material.opacity = 0.65 + Math.sin(t * 5) * 0.2;
    tip.scale.setScalar(0.2 + Math.sin(t * 5) * 0.03);
    sparks.forEach((s, i) => {
      const k = (t * 0.7 + i / 4) % 1;
      const a = t * 3 + i * 1.7;
      s.position.set(Math.sin(a) * 0.08 * (1 - k), 0.44 + k * 0.28, Math.cos(a) * 0.08 * (1 - k));
      s.material.opacity = Math.sin(k * Math.PI) * 0.9;
    });
  };
}

/** a snowy owl, with a letter in its beak if you like; it turns its head right round, and blinks */
function owl(parent: THREE.Object3D, parts: THREE.Object3D[], p: [number, number, number], r: [number, number, number], size: number, letter: boolean) {
  const g = group(parent, parts, p, r, size);
  const plume = mat('wwOwlM', () => new THREE.MeshPhysicalMaterial({
    map: make('wwOwlT', 512, (c, s) => {
      c.fillStyle = '#fbfaf7';
      c.fillRect(0, 0, s, s);
      const rnd = dice(41);
      // little dark crescents, more of them low down
      for (let i = 0; i < 260; i++) {
        const x = rnd() * s;
        const y = Math.sqrt(rnd()) * s;
        c.strokeStyle = `rgba(60,55,70,${0.25 + rnd() * 0.45})`;
        c.lineWidth = 3 + rnd() * 3;
        c.beginPath();
        c.arc(x, y, 5 + rnd() * 5, 0.3, Math.PI - 0.3);
        c.stroke();
      }
    }),
    roughness: 0.95,
    sheen: 1,
    sheenColor: new THREE.Color('#ffffff'),
  }));
  const white = gloss('#fdfcf8', 0.85);
  mesh(once('wwOwlB', () => lathe(smoothProf([[0.001, -0.2], [0.14, -0.185], [0.2, -0.07], [0.195, 0.07], [0.14, 0.17], [0.001, 0.2]], 26), 32)), plume, g, [0, 0.2, 0]);
  const wings = [1, -1].map((s) => {
    const w = group(g, parts, [0.175 * s, 0.31, -0.01]);
    mesh(ball(), plume, w, [0.015 * s, -0.11, -0.02], [0.18, 0, 0.12 * s], [0.06, 0.15, 0.15]);
    pack(w);
    return { w, s };
  });
  mesh(ball(), plume, g, [0, 0.06, -0.17], [0.6, 0, 0], [0.11, 0.035, 0.1]);
  // feathered feet with dark claws
  for (const s of [1, -1]) {
    mesh(ball(), white, g, [0.075 * s, 0.015, 0.09], [0, 0, 0], [0.05, 0.035, 0.06]);
    for (const a of [-0.35, 0, 0.35]) mesh(once('wwClaw', () => new THREE.ConeGeometry(0.011, 0.045, 6).rotateX(H)), gloss('#2a2430', 0.3), g, [0.075 * s + Math.sin(a) * 0.035, 0.01, 0.145], [0.4, a, 0]);
  }
  pack(g);
  const head = group(g, parts, [0, 0.42, 0.01]);
  mesh(ball(), plume, head, [0, 0, 0], [0, 0, 0], [0.155, 0.135, 0.14]);
  // the face: a pale dish, two golden eyes, a little hooked beak
  mesh(ball(), white, head, [0, -0.005, 0.07], [0, 0, 0], [0.13, 0.11, 0.08]);
  const lids: THREE.Mesh[] = [];
  for (const s of [1, -1]) {
    mesh(ball(), gloss('#ffc934', 0.08), head, [0.058 * s, 0.015, 0.135], [0, 0, 0], [0.038, 0.04, 0.02]);
    mesh(ball(), gloss('#120e16', 0.05), head, [0.058 * s, 0.015, 0.15], [0, 0, 0], [0.019, 0.021, 0.01]);
    mesh(ball(), gloss('#ffffff', 0.05), head, [0.05 * s + 0.004, 0.028, 0.158], [0, 0, 0], [0.007, 0.007, 0.004]);
    lids.push(mesh(ball(), white, head, [0.058 * s, 0.04, 0.138], [0, 0, 0], [0.042, 0.03, 0.024]));
    // soft brows
    mesh(ball(), white, head, [0.06 * s, 0.065, 0.12], [0, 0, -0.35 * s], [0.055, 0.016, 0.03]);
  }
  mesh(once('wwBeak', () => new THREE.ConeGeometry(0.02, 0.06, 10).rotateX(H + 0.5)), gloss('#3a3540', 0.3), head, [0, -0.025, 0.155]);
  if (letter) {
    const post = group(head, parts, [0.02, -0.07, 0.18], [0.1, 0.2, 0.18]);
    mesh(once('wwLetter', () => new THREE.BoxGeometry(0.2, 0.13, 0.008)), gloss('#fff4dc', 0.7), post, [0.06, -0.02, 0]);
    // the flap, and a seal of red wax with a paw on it
    mesh(once('wwFlap', () => {
      const s = new THREE.Shape();
      s.moveTo(-0.1, 0.065);
      s.lineTo(0.1, 0.065);
      s.lineTo(0, -0.01);
      s.closePath();
      return new THREE.ShapeGeometry(s);
    }), gloss('#f2e2bf', 0.7), post, [0.06, -0.02, 0.005]);
    mesh(once('wwSeal', () => new THREE.CylinderGeometry(0.022, 0.022, 0.008, 16).rotateX(H)), gloss('#c8102e', 0.25), post, [0.06, -0.03, 0.009]);
    pack(post);
  }
  pack(head);
  const rest = lids.map((l) => l.scale.y);
  return (t: number) => {
    // a look round, as only owls can; a blink; a shuffle of the wings
    const k = t % 7;
    head.rotation.y = k < 1.2 ? 0 : k < 2.2 ? (k - 1.2) * 1.3 : k < 3.4 ? 1.3 : k < 4.4 ? 1.3 - (k - 3.4) * 2.4 : k < 5.6 ? -1.1 : -1.1 + Math.min(1, (k - 5.6) * 1.2) * 1.1;
    head.rotation.z = Math.sin(t * 0.9) * 0.08;
    const blink = t % 3.3 < 0.16;
    lids.forEach((l, i) => {
      l.scale.y = blink ? 0.042 : rest[i] * 0.4;
      l.position.y = blink ? 0.015 : 0.05;
    });
    const flap = k > 6.3 ? Math.abs(Math.sin((k - 6.3) * 9)) : 0;
    for (const { w, s } of wings) w.rotation.z = s * flap * 0.9;
  };
}

/** the school's badge: a crescent moon that holds a paw */
function badge(parent: THREE.Object3D, parts: THREE.Object3D[], p: THREE.Vector3, r: [number, number, number], size: number, field: string) {
  const g = group(parent, parts, [p.x, p.y, p.z], r, size);
  mesh(once('wwBadge', () => lathe([[0.001, 0.12], [0.86, 0.12], [0.93, 0.2], [1.04, 0.2], [1.1, 0.08], [1.1, 0], [0.001, 0]], 44).rotateX(H)), gold(), g);
  mesh(once('wwBadgeF', () => new THREE.CylinderGeometry(0.86, 0.86, 0.03, 40).rotateX(H)), gloss(field, 0.3), g, [0, 0, 0.13]);
  mesh(once('wwBadgeM', () => cutout(crescent(0.72), 0.04, 0.03, 24, 2)), gloss('#fff3c4', 0.25, { emissive: new THREE.Color('#ffcf5a'), emissiveIntensity: 0.35 }), g, [0, 0, 0.14]);
  const paw = group(g, parts, [0.2, 0, 0.17]);
  pawCrest(paw, gold(), 0.42, 0);
  pack(g);
  return g;
}

/** a heap of curls: balls and ringlets around a spot */
function curls(parent: THREE.Object3D, list: { p: THREE.Vector3; r: number }[], browns: THREE.Material[], seed: number) {
  const rnd = dice(seed);
  for (const { p, r } of list) {
    const m = browns[Math.floor(rnd() * browns.length)];
    mesh(ball(), m, parent, [p.x, p.y, p.z], [rnd() * 3, rnd() * 3, 0], [r, r * (0.8 + rnd() * 0.3), r]);
    // a ringlet on top of it, every now and then
    if (rnd() < 0.55) mesh(once('wwRinglet', () => new THREE.TorusGeometry(1, 0.42, 7, 14)), browns[(browns.indexOf(m) + 1) % browns.length], parent, [p.x + (rnd() - 0.5) * r, p.y + (rnd() - 0.5) * r, p.z + (rnd() - 0.5) * r], [rnd() * TAU, rnd() * TAU, 0], [r * 0.5, r * 0.5, r * 0.5]);
  }
}

/* ================================================================== */
/* Barnaby Wick                                                         */
/* ================================================================== */

export const barnabyWick: SkinBuilder = (cat, parts) => {
  const scarlet = '#9e1b26';
  const goldThread = '#e9b440';
  parts.push(bodyShell(cat, wears('wwBarnabyU', () => uniform('wwBarnabyUT', [scarlet, goldThread], [scarlet, goldThread], false), { roughness: 0.85, sheen: 0.5, sheenColor: new THREE.Color('#ffffff') }), 0.026, 0.98));
  hindParts(cat, parts, felt('#3a3b48', '#9aa0c0'), gloss('#17131c', 0.18));
  const piping = gloss(scarlet, 0.45);
  robe(cat, parts, 'r', scarlet, piping);
  badge(cat.anchors.body, parts, onBody(0.5, 0.6, 0.06), [-0.2, 0.5, 0], 0.06, scarlet);
  const wrap = scarf(cat, parts, 'r', scarlet, goldThread);
  sleeves(cat, parts, piping, gloss('#17131c', 0.16));
  const sparkle = wand(cat.anchors.legFR, parts, [-0.02, -0.64, 0.17], [0.6, 0, 0.38], '#9a6a3a', '#fff3c4', 1.25);
  const look = specs(cat, parts, metal('#c99a45', 0.3));
  // black hair that will not lie down, whatever he does to it
  const head = onHead(cat, parts);
  const fur = mat('wwMessy', () => new THREE.MeshPhysicalMaterial({ color: '#26222e', roughness: 0.42, sheen: 1, sheenColor: new THREE.Color('#8f8ac0'), sheenRoughness: 0.35, clearcoat: 0.4, clearcoatRoughness: 0.4, side: THREE.DoubleSide }));
  const mop = group(head, parts);
  // a short cap over the crown, as far as the brow in front and lower at the back
  mesh(once('wwMop', () => slab(64, 14, (u, v, side) => {
    const yaw = u * TAU;
    const edge = 0.98 - 0.62 * (1 - Math.cos(yaw)) * 0.5;
    const pitch = 1.56 - v * (1.56 - edge);
    const spike = 0.03 * Math.abs(Math.sin(yaw * 7 + pitch * 3) * Math.sin(pitch * 9 + yaw * 2)) + 0.012 * Math.sin(yaw * 19);
    return headYP(yaw, pitch, 0.03 + spike * (0.4 + v) + (side ? 0.012 : -0.012));
  })), fur, mop);
  const rnd = dice(5);
  const strand = (k: string, pts: THREE.Vector3[], r: number) => mesh(once(k, () => quill(pts, r, (u) => 1 - 0.92 * u ** 1.4, 14, 9)), fur, mop);
  // a fringe that falls over his brow, messy, and leaves the bolt just showing
  for (let i = 0; i < 11; i++) {
    const yaw = (i - 5) * 0.11 + (rnd() - 0.5) * 0.06;
    const from = headYP(yaw, 1.08 + rnd() * 0.12, 0.03);
    const mid = headYP(yaw * 1.05, 0.88, 0.1 + rnd() * 0.03);
    const end = headYP(yaw * 1.15 + (rnd() - 0.5) * 0.2, 0.66 + rnd() * 0.08 + (yaw < -0.1 && yaw > -0.3 ? 0.08 : 0), 0.05);
    strand('wwFringe' + i, [from, mid, end], 0.05 + rnd() * 0.012);
  }
  // and the rest sticks up and out in every direction
  for (let i = 0; i < 26; i++) {
    const yaw = (rnd() - 0.5) * TAU;
    const pitch = 0.62 + rnd() * 0.9;
    if (Math.abs(yaw) < 0.75 && pitch < 1.15) continue;
    const from = headYP(yaw, pitch, 0.02);
    const out = from.clone().sub(HEAD_MID).normalize();
    const go = out.clone().add(V((rnd() - 0.5) * 0.7, 0.35 + rnd() * 0.3, (rnd() - 0.5) * 0.7)).normalize();
    const len = 0.15 + rnd() * 0.15;
    const bend = V((rnd() - 0.5) * 0.1, -0.03 - rnd() * 0.04, (rnd() - 0.5) * 0.1);
    strand('wwSpike' + i, [from, from.clone().addScaledVector(go, len * 0.5), from.clone().addScaledVector(go, len).add(bend)], 0.046 + rnd() * 0.014);
  }
  pack(mop);
  // and the mark of a lightning bolt, half under his fringe
  const brow = headYP(-0.17, 0.5, 0.003);
  const scar = group(head, parts, [brow.x, brow.y, brow.z]);
  scar.quaternion.setFromUnitVectors(V(0, 0, 1), brow.clone().sub(HEAD_MID).normalize());
  mesh(once('wwBolt', () => {
    const s = new THREE.Shape();
    s.moveTo(0.012, 0.085);
    s.lineTo(-0.032, 0.0);
    s.lineTo(0.002, 0.004);
    s.lineTo(-0.024, -0.085);
    s.lineTo(0.036, 0.016);
    s.lineTo(0.01, 0.012);
    s.lineTo(0.038, 0.085);
    s.closePath();
    return cutout(s, 0.004, 0.003, 2, 1);
  }), gloss('#f6a39c', 0.4, { emissive: new THREE.Color('#ff5a48'), emissiveIntensity: 0.35 }), scar, [0, 0, 0], [0, 0, 0.22]);
  // his trunk, with the owl on top that brought the letter
  const trunk = group(cat.root, parts, [-0.95, 0, 0.32], [0, 0.42, 0]);
  const leather = gloss('#7a4326', 0.55);
  mesh(once('wwTrunk', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.3, 0);
    s.lineTo(0.3, 0);
    s.lineTo(0.3, 0.3);
    s.quadraticCurveTo(0, 0.38, -0.3, 0.3);
    s.closePath();
    return cutout(s, 0.36, 0.02, 12, 2).translate(0, 0, -0.18);
  }), leather, trunk);
  const brass = metal('#d9a24a', 0.3);
  for (const x of [-0.31, 0.31]) for (const y of [0.02, 0.29]) mesh(once('wwCorner', () => new THREE.BoxGeometry(0.06, 0.06, 0.4)), brass, trunk, [x * 0.97, y, 0]);
  for (const x of [-0.15, 0.15]) mesh(once('wwStrap', () => new THREE.BoxGeometry(0.06, 0.4, 0.4)), gloss('#4a2814', 0.6), trunk, [x, 0.17, 0], [0, 0, 0]);
  mesh(once('wwLock', () => new THREE.BoxGeometry(0.07, 0.07, 0.02)), brass, trunk, [0, 0.24, 0.2]);
  // a label of the school on the side
  mesh(once('wwLabel', () => new THREE.CircleGeometry(0.07, 24)), mat('wwLabelM', () => new THREE.MeshStandardMaterial({ map: make('wwLabelT', 128, (c, s) => {
    c.fillStyle = '#fff3d6';
    c.beginPath();
    c.arc(s / 2, s / 2, s / 2, 0, TAU);
    c.fill();
    c.fillStyle = scarlet;
    c.font = `bold ${s * 0.55}px serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('W', s / 2, s * 0.54);
  }), roughness: 0.8 })), trunk, [-0.23, 0.13, 0.182]);
  pack(trunk);
  const hoot = owl(trunk, parts, [0.02, 0.34, 0.02], [0, -0.3, 0], 0.95, true);
  const magic = embers(cat.root, parts, { color: '#ffd76a', hot: '#ffffff', n: 14, radius: 1.05, height: 2.1, size: 0.026, speed: 0.12, swirl: 0.6 });
  return (t) => {
    wrap(t);
    sparkle(t);
    look(t);
    hoot(t);
    magic(t);
  };
};

/* ================================================================== */
/* Juniper Quill                                                        */
/* ================================================================== */

export const juniperQuill: SkinBuilder = (cat, parts) => {
  const scarlet = '#9e1b26';
  const goldThread = '#e9b440';
  parts.push(bodyShell(cat, wears('wwJuniperU', () => uniform('wwJuniperUT', [scarlet, goldThread], [scarlet, goldThread], true), { roughness: 0.85, sheen: 0.5, sheenColor: new THREE.Color('#ffffff') }), 0.028, 0.98));
  hindParts(cat, parts, felt('#5d6072', '#b8bcd8'), gloss('#17131c', 0.16));
  const piping = gloss(scarlet, 0.45);
  robe(cat, parts, 'r', scarlet, piping, false);
  badge(cat.anchors.body, parts, onBody(-0.5, 0.6, 0.06), [-0.2, -0.5, 0], 0.06, scarlet);
  // the knot of her tie, and the points of the collar on either side
  const neck = group(cat.anchors.neck, parts, [0, -0.1, 0.43], [-0.25, 0, 0]);
  mesh(once('wwKnot', () => lathe(smoothProf([[0.001, -0.04], [0.04, -0.035], [0.05, 0.0], [0.042, 0.035], [0.001, 0.04]], 12), 14).scale(1, 1, 0.5)), satin(scarlet), neck);
  for (const s of [1, -1])
    mesh(once('wwCollar' + s, () => {
      const sh = new THREE.Shape();
      sh.moveTo(0.03 * s, 0.04);
      sh.lineTo(0.16 * s, 0.03);
      sh.lineTo(0.07 * s, -0.07);
      sh.closePath();
      return cutout(sh, 0.008, 0.006, 6, 2);
    }), gloss('#fbfaf6', 0.6), neck, [0, 0, -0.01], [0, -0.25 * s, 0]);
  pack(neck);
  sleeves(cat, parts, piping, gloss('#17131c', 0.16), (g) => {
    // grey knee socks under the robe
    for (let i = 0; i < 3; i++) mesh(once('wwSock', () => new THREE.TorusGeometry(0.124, 0.02, 8, 30).rotateX(H)), gloss(i === 1 ? goldThread : '#80839a', 0.7), g, [0, -0.5 - i * 0.035, 0]);
    // a strap across the shoe
    mesh(once('wwStrapJ', () => new THREE.TorusGeometry(0.12, 0.012, 6, 24, Math.PI).rotateZ(Math.PI)), gloss('#2a2430', 0.2), g, [0, -0.66, 0.08], [-0.6, 0, 0]);
  });
  const sparkle = wand(cat.anchors.legFR, parts, [-0.02, -0.64, 0.17], [0.6, 0, 0.38], '#c9a77a', '#ffe9ff', 1.25);
  // a big cloud of hair round her face, down past her shoulders, all curls
  const head = onHead(cat, parts);
  const hair = group(head, parts);
  const strands = mat('wwHairM', () => {
    const t = make('wwHairT', 512, (c, s) => {
      c.fillStyle = '#4a2814';
      c.fillRect(0, 0, s, s);
      const r = dice(19);
      for (let i = 0; i < 1100; i++) {
        const x = r() * s;
        const y = r() * s;
        const R = 5 + r() * 12;
        c.strokeStyle = ['#2a1408', '#6b3e20', '#7e4c2a', '#3b1f10', '#946038'][Math.floor(r() * 5)];
        c.lineWidth = 1.5 + r() * 3;
        c.beginPath();
        const a = r() * TAU;
        c.arc(x, y, R, a, a + 2.2 + r() * 2.5);
        c.stroke();
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(5, 3);
    return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.8, sheen: 0.7, sheenColor: new THREE.Color('#c89068'), sheenRoughness: 0.55, side: THREE.DoubleSide });
  });
  const bump = (y: number, p: number) => 0.032 * Math.sin(y * 9 + Math.sin(p * 7) * 2) * Math.sin(p * 10 + y * 3) + 0.016 * Math.sin(y * 23 + p * 17);
  /** a point on the outside of her hair: u round from one cheek to the other, v from the crown down */
  const hairAt = (u: number, v: number, lift = 0) => {
    const pitch = 1.55 - v * 2.5;
    const open = 1.12 * Math.min(1, Math.max(0, (1.02 - pitch) / 0.45));
    const yaw = open + u * (TAU - 2 * open);
    const hang = Math.max(0, -0.38 - pitch);
    const p = headYP(yaw, Math.max(pitch, -0.38), 0.075 + 0.05 * v + bump(yaw, pitch) + lift);
    const out = V(p.x - HEAD_MID.x, 0, p.z - HEAD_MID.z).normalize();
    return p.addScaledVector(out, hang * 0.42).add(V(0, -hang * 0.85, 0));
  };
  mesh(once('wwHairShell', () => slab(80, 42, (u, v, side) => hairAt(u, v, side ? 0 : -0.055))), strands, hair);
  // and the curls on top of it: all along her face, the ends, and here and there
  const rnd = dice(77);
  const spots: { p: THREE.Vector3; r: number }[] = [];
  for (let i = 0; i <= 24; i++) for (const u of [0.004, 0.996]) spots.push({ p: hairAt(u, i / 24, 0.01), r: 0.06 + rnd() * 0.035 });
  for (let i = 0; i <= 30; i++) spots.push({ p: hairAt(i / 30, 0.97 + rnd() * 0.03, 0.0), r: 0.07 + rnd() * 0.04 });
  for (let i = 0; i < 46; i++) spots.push({ p: hairAt(rnd(), 0.05 + rnd() * 0.85, 0.0), r: 0.05 + rnd() * 0.04 });
  curls(hair, spots, [strands, mat('wwCurlA', () => new THREE.MeshPhysicalMaterial({ color: '#5a321b', roughness: 0.72, sheen: 0.7, sheenColor: new THREE.Color('#c89068') })), mat('wwCurlB', () => new THREE.MeshPhysicalMaterial({ color: '#3c2111', roughness: 0.72, sheen: 0.7, sheenColor: new THREE.Color('#b07a58') }))], 12);
  pack(hair);
  // a stack of books, the top one open
  const books = group(cat.root, parts, [0.95, 0, 0.3], [0, -0.35, 0]);
  const pages = mat('wwPages', () => new THREE.MeshStandardMaterial({ map: make('wwPagesT', 128, (c, s) => {
    c.fillStyle = '#fff6e2';
    c.fillRect(0, 0, s, s);
    c.fillStyle = 'rgba(160,130,90,.35)';
    for (let y = 0; y < s; y += 4) c.fillRect(0, y, s, 1);
  }), roughness: 0.9 }));
  const covers: [string, number, number][] = [['#2f5aa8', 0.1, 0.0], ['#a8323a', 0.085, 0.3], ['#2f8a5a', 0.095, -0.2], ['#6a2f8c', 0.075, 0.12]];
  let y = 0;
  for (const [c, h, turn] of covers) {
    const b = group(books, parts, [0, y, 0], [0, turn, 0]);
    mesh(once('wwBookC' + h, () => new THREE.BoxGeometry(0.5, h, 0.36)), gloss(c, 0.5), b, [0, h / 2, 0]);
    mesh(once('wwBookP' + h, () => new THREE.BoxGeometry(0.48, h - 0.02, 0.35)), pages, b, [0.012, h / 2, 0.012]);
    for (const x of [-0.17, 0.17]) mesh(once('wwBookB' + h, () => new THREE.BoxGeometry(0.02, h + 0.004, 0.364)), gold(), b, [x, h / 2, 0]);
    pack(b);
    y += h;
  }
  const open = group(books, parts, [0, y + 0.01, 0], [0, 0.05, 0]);
  for (const s of [1, -1]) {
    mesh(once('wwOpenC', () => new THREE.BoxGeometry(0.26, 0.012, 0.36)), gloss('#8a5a2a', 0.5), open, [0.13 * s, 0, 0], [0, 0, -0.08 * s]);
    mesh(once('wwOpenP' + s, () => slab(8, 4, (u, v, side) => V(s * u * 0.24, 0.012 + 0.05 * Math.sin(u * Math.PI * 0.9) + (side ? 0.004 : 0), (v - 0.5) * 0.33))), pages, open);
  }
  const leaf = group(open, parts, [0, 0.016, 0]);
  mesh(once('wwLeaf', () => slab(8, 4, (u, v, side) => V(u * 0.235, 0.05 * Math.sin(u * Math.PI * 0.9) + (side ? 0.003 : 0), (v - 0.5) * 0.32))), pages, leaf);
  pack(open);
  // a quill that takes notes by itself, on a scroll in the air
  const desk = group(cat.root, parts, [-0.98, 0.78, 0.3], [0.1, 0.5, 0.06]);
  const paper = mat('wwPaper', () => new THREE.MeshStandardMaterial({ map: make('wwPaperT', 256, (g, s) => {
    g.fillStyle = '#fff0cf';
    g.fillRect(0, 0, s, s);
    g.strokeStyle = '#7a5a9c';
    g.lineWidth = 3;
    for (let yy = 40; yy < s * 0.72; yy += 22) {
      g.beginPath();
      for (let x = 24; x < s - 24 - ((yy * 7) % 60); x += 5) g.lineTo(x, yy + Math.sin(x * 0.5 + yy) * 4);
      g.stroke();
    }
    drawStar(g, s * 0.7, s * 0.85, 20, 8, '#ffb52e');
  }), roughness: 0.9, side: THREE.DoubleSide }));
  mesh(once('wwScroll', () => new THREE.CylinderGeometry(0.55, 0.55, 0.42, 20, 1, true, -0.32, 0.64).translate(0, 0, -0.55)), paper, desk);
  for (const yy of [0.22, -0.22]) mesh(once('wwScrollR', () => new THREE.CylinderGeometry(0.026, 0.026, 0.42, 16).rotateZ(H)), gloss('#fff0cf', 0.7), desk, [0, yy, -0.02]);
  const pen = group(desk, parts, [0, 0, 0.03]);
  mesh(once('wwPen', () => slab(8, 20, (u, v, side) => {
    const w = 0.05 * Math.sin(Math.min(1, 0.05 + v) * Math.PI) ** 0.6 * (v < 0.2 ? 0.2 : 1);
    const x = (u * 2 - 1) * w;
    return V(x + 0.09 * v * v, v * 0.36, 0.06 * v + (side ? 0.004 : -0.004));
  })), gloss('#ffffff', 0.6), pen);
  mesh(once('wwNib', () => new THREE.ConeGeometry(0.011, 0.05, 10).rotateX(Math.PI)), gold(), pen, [0, -0.015, 0]);
  const dust = drift(cat.root, parts, { map: starDot(), colors: ['#ffe27a', '#ffffff', '#e8b8ff'], n: 16, inner: 0.7, radius: 1.25, height: 2.3, size: 0.08, speed: 0.1, swirl: 0.3, sway: 0.07, spin: 0.6 });
  return (t) => {
    dust(t);
    sparkle(t);
    hair.scale.set(1 + Math.sin(t * 1.6) * 0.008, 1 + Math.sin(t * 1.6 + 1) * 0.01, 1);
    desk.position.y = 0.78 + Math.sin(t * 1.2) * 0.03;
    // line after line
    const line = (t * 0.5) % 5;
    const u = line % 1;
    pen.position.set(-0.13 + 0.25 * u, 0.13 - Math.floor(line) * 0.05 + Math.sin(t * 21) * 0.006, 0.03 - (u - 0.5) ** 2 * 0.1);
    pen.rotation.z = -0.25 + Math.sin(t * 21) * 0.05;
    // and a page turns, all by itself
    const k = (t * 0.35) % 1;
    leaf.rotation.z = k < 0.4 ? (k / 0.4) * Math.PI * 0.98 : Math.PI * 0.98;
    leaf.visible = k < 0.9;
  };
};

/* ================================================================== */
/* Things of the school, to wear with anything                           */
/* ================================================================== */

const roundSpecs: AccessoryBuilder = (cat, parts) => specs(cat, parts, metal('#c99a45', 0.3));

const schoolScarf: AccessoryBuilder = (cat, parts) => scarf(cat, parts, 'r', '#9e1b26', '#e9b440');

const firstWand: AccessoryBuilder = (cat, parts) => wand(cat.anchors.legFR, parts, [-0.02, -0.64, 0.17], [0.6, 0, 0.38], '#8a5a30', '#bff4ff', 1.25);

const postOwl: AccessoryBuilder = (cat, parts) => owl(cat.anchors.headTop, parts, [0.02, -0.05, -0.04], [0, 0, 0], 1.45, true);

const practiceBroom: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.back, parts, [0.05, 0.12, -0.32], [0.12, 0, -0.78]);
  const wood = gloss('#8a5a2e', 0.4);
  mesh(once('wwBroomS', () => tube([V(0, -0.62, 0), V(0.01, 0, 0.02), V(-0.01, 0.62, 0)], 0.026, 30, 10)), wood, g);
  mesh(ball(), wood, g, [-0.01, 0.63, 0], [0, 0, 0], [0.034, 0.034, 0.034]);
  // the twigs, bound twice with copper wire
  const twigs = mat('wwTwigs', () => new THREE.MeshStandardMaterial({ map: make('wwTwigsT', 256, (c, s) => {
    c.fillStyle = '#c99a52';
    c.fillRect(0, 0, s, s);
    const r = dice(3);
    for (let i = 0; i < 160; i++) {
      c.strokeStyle = r() < 0.5 ? 'rgba(90,55,20,.5)' : 'rgba(255,230,170,.4)';
      c.lineWidth = 1.5 + r() * 2;
      const x = r() * s;
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + (r() - 0.5) * 20, s);
      c.stroke();
    }
  }), roughness: 0.9, side: THREE.DoubleSide }));
  mesh(once('wwBristle', () => lathe(smoothProf([[0.03, 0.0], [0.07, -0.06], [0.13, -0.2], [0.15, -0.34], [0.12, -0.42], [0.001, -0.44]], 24), 24)), twigs, g, [0, -0.6, 0]);
  for (const y of [-0.62, -0.7]) mesh(once('wwBroomR', () => new THREE.TorusGeometry(0.065, 0.012, 6, 22).rotateX(H)), metal('#d98a4a'), g, [0, y, 0]);
  // a strap round him, to keep it on his back while he walks to class
  mesh(once('wwBroomStrap', () => new THREE.TorusGeometry(0.06, 0.016, 6, 18).rotateY(H)), gloss('#5a2f18', 0.5), g, [0, 0.1, 0]);
  pack(g);
  const shine = glowSprite('#fff3c4', 0.16, 0);
  shine.position.set(0, -1.0, 0);
  g.add(shine);
  return (t) => {
    // it wants to fly: a little tug upwards now and then
    const k = t % 4;
    g.position.y = 0.12 + (k < 0.6 ? Math.sin((k / 0.6) * Math.PI) * 0.04 : 0);
    g.rotation.z = -0.78 + Math.sin(t * 1.3) * 0.02;
    shine.material.opacity = k < 0.6 ? Math.sin((k / 0.6) * Math.PI) * 0.8 : 0;
  };
};

/* ---------------- for the shop ---------------- */

/** the hat of a real wizard: deep blue, full of stars, a moon on a chain that swings from the tip */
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

const wizardHat: AccessoryBuilder = (cat, parts) => {
  const night = woven('wwHatT', '#2a3a8c', (g, s) => {
    const d = g.createLinearGradient(0, 0, 0, s);
    d.addColorStop(0, 'rgba(20,10,60,.6)');
    d.addColorStop(1, 'rgba(120,80,220,.3)');
    g.fillStyle = d;
    g.fillRect(0, 0, s, s);
    const r = dice(33);
    for (let i = 0; i < 46; i++) drawStar(g, r() * s, r() * s, 9 + r() * 10, 3.5 + r() * 3, r() < 0.3 ? '#ffffff' : '#ffd76a');
    for (let i = 0; i < 380; i++) {
      g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.6})`;
      g.beginPath();
      g.arc(r() * s, r() * s, 0.8 + r() * 1.6, 0, TAU);
      g.fill();
    }
  });
  const hat = group(cat.anchors.headTop, parts, [0, -0.13, 0], [-0.16, 0, -0.05]);
  const { cone, rim } = pointyHat('wwHat', -0.55, 0.84, 1.06);
  const cloth = mat('wwHatM', () => new THREE.MeshPhysicalMaterial({ map: night, roughness: 0.7, sheen: 1, sheenColor: new THREE.Color('#b8c8ff'), side: THREE.DoubleSide }));
  mesh(cone, cloth, hat);
  mesh(rim, cloth, hat);
  mesh(once('wwHatBand', () => lathe([[0.412, 0.02], [0.402, 0.07], [0.382, 0.12]], 56)), satin('#ffd76a'), hat);
  for (const [a, k] of [[0.5, 1.3], [0.78, 0.85], [0.26, 0.8]]) mesh(star5(), lit('#ffe27a', 0.8), hat, [Math.sin(a) * 0.425, 0.075, Math.cos(a) * 0.425], [0, a, 0.2], [k, k, 1]);
  pack(hat);
  const tip = group(hat, parts, [-0.43, 0.83, -0.08]);
  mesh(once('wwCharmS', () => new THREE.CylinderGeometry(0.005, 0.005, 0.15, 6).translate(0, -0.075, 0)), metal('#eef0fb', 0.2), tip);
  mesh(once('wwCharm', () => cutout(crescent(0.085), 0.014, 0.012, 20, 3)), lit('#fff0b0', 0.9), tip, [0, -0.22, 0]);
  const shine = glowSprite('#ffe9a0', 0.45, 0.55);
  shine.position.y = -0.22;
  tip.add(shine);
  return (t) => {
    tip.rotation.z = Math.sin(t * 1.8) * 0.3;
    shine.material.opacity = 0.4 + 0.2 * Math.sin(t * 2.3);
  };
};

/** a little bottle of something green that bubbles, tied to the end of his tail with a pink bow */
const potionTail: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.tailGroup, parts);
  const glass = mat('wwFlaskG', () => new THREE.MeshPhysicalMaterial({ color: '#e8fbff', transparent: true, opacity: 0.35, roughness: 0.03, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }));
  const brew = new THREE.MeshStandardMaterial({ color: '#7dff6a', emissive: '#5ae04a', emissiveIntensity: 1, roughness: 0.2 });
  // it stands up straight on the tip of his tail, cork on top, whatever the tail does
  const flask = group(g, parts, [0, 0, 0], [0, 0, 0], 2.3);
  mesh(once('wwFlask', () => lathe(smoothProf([[0.001, -0.085], [0.05, -0.08], [0.062, -0.035], [0.045, 0.012], [0.02, 0.03], [0.02, 0.07], [0.027, 0.078], [0.024, 0.086]], 26), 28)), glass, flask).userData.loose = true;
  mesh(once('wwBrew', () => lathe(smoothProf([[0.001, -0.078], [0.044, -0.073], [0.055, -0.035], [0.042, 0.004], [0.001, 0.006]], 18), 24)), brew, flask);
  mesh(once('wwCork', () => new THREE.CylinderGeometry(0.023, 0.018, 0.04, 14)), gloss('#c98f56', 0.8), flask, [0, 0.072, 0]);
  // the bow round its neck
  mesh(once('wwFlaskTie', () => new THREE.TorusGeometry(0.023, 0.006, 6, 18).rotateX(H)), satin('#ff8ac0'), flask, [0, 0.045, 0]);
  for (const s of [1, -1]) mesh(ball(), satin('#ff8ac0'), flask, [0.03 * s, 0.045, 0.022], [0, 0, 0.5 * s], [0.03, 0.017, 0.011]);
  mesh(ball(), satin('#ff5aa0'), flask, [0, 0.045, 0.026], [0, 0, 0], [0.012, 0.012, 0.011]);
  const glow = glowSprite('#9aff7a', 0.3, 0.5);
  glow.position.y = -0.03;
  flask.add(glow);
  const bubbles = Array.from({ length: 4 }, () => {
    const b = mesh(ball(), brew, flask, [0, -0.05, 0], [0, 0, 0], [0.008, 0.008, 0.008]);
    b.userData.loose = true;
    return b;
  });
  // and above it, now and then, a puff of green
  const puffs = Array.from({ length: 3 }, () => {
    const s = glowSprite('#b8ff9a', 0.1, 0);
    flask.add(s);
    return s;
  });
  const inv = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const at = new THREE.Vector3();
  const size = new THREE.Vector3();
  return (t) => {
    onTail(cat, g, 1);
    g.updateWorldMatrix(true, false);
    g.matrixWorld.decompose(at, turn, size);
    at.y += 0.2 * size.y;
    flask.position.copy(at.applyMatrix4(inv.copy(g.matrixWorld).invert()));
    flask.quaternion.copy(turn.invert());
    flask.rotateZ(Math.sin(t * 2.2) * 0.08);
    brew.emissiveIntensity = 0.8 + Math.sin(t * 3) * 0.3;
    glow.material.opacity = 0.4 + Math.sin(t * 3) * 0.15;
    bubbles.forEach((b, i) => {
      const k = (t * 0.8 + i / 4) % 1;
      b.position.set(Math.sin(i * 2.1 + t * 2) * 0.022 * (1 - k), -0.07 + k * 0.075, Math.cos(i * 1.7) * 0.015);
      b.scale.setScalar(0.011 * Math.sin(k * Math.PI) + 0.001);
    });
    puffs.forEach((s, i) => {
      const k = (t * 0.45 + i / 3) % 1;
      s.position.set(Math.sin(t + i) * 0.03, 0.1 + k * 0.2, 0);
      s.material.opacity = Math.sin(k * Math.PI) * 0.55;
      s.scale.setScalar(0.06 + k * 0.1);
    });
  };
};

export const WHISKERWICK_SKINS: Partial<Record<SkinId, SkinBuilder>> = { barnabyWick, juniperQuill };
export const WHISKERWEAR: Partial<Record<AccessoryId, AccessoryBuilder>> = { roundSpecs, schoolScarf, firstWand, postOwl, practiceBroom, wizardHat, potionTail };
