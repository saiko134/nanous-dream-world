/**
 * Black Widow, a set from the shop (config/shop.ts): the black suit of a spy,
 * zipped up to the chin, with quilted panels, red piping and a belt with the
 * red hourglass on its buckle, and a red web that glows on the floor below
 * him. Five things go with it, and also with anything else: red waves of hair
 * with a side parting, the little silver arrow on a chain, two batons crossed
 * on his back, the bites on his wrists that crackle blue, and a very small
 * black widow who rides on the tip of his tail.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { AccessoryId, SkinId } from '../../config/cosmetics';
import { H, V, bodyR, centred, cuff, dice, floorLight, frontLegs, group, hindParts, lathe, mat, onBody, type AccessoryBuilder, type SkinBuilder } from '../dress';
import { HEAD_MID, beadGeo, bodyShell, embers, glowSprite, headYP, mesh, onHead, once, pack, slab, tube } from '../parts';
import { make } from '../textures';
import { smoothProf } from './whiskerwick';

const TAU = Math.PI * 2;
const ball = beadGeo;
const RED = '#d0142b';
const BLUE = '#46d2ff';
const box = (key: string, w: number, h: number, d: number, r: number) => once(`bwBox${key}`, () => new RoundedBoxGeometry(w, h, d, 3, r));

/* ---------------- materials ---------------- */

const sheen = { roughness: 0.48, clearcoat: 0.55, clearcoatRoughness: 0.3, sheen: 0.75, sheenColor: new THREE.Color('#7f8ab8'), sheenRoughness: 0.42 };
/** the black of the suit: not the black of his fur, it shines where the light falls */
const suit = () => mat('bwSuit', () => new THREE.MeshPhysicalMaterial({ map: centred('bwSuitT', suitTexture), ...sheen }));
const plainSuit = () => mat('bwSuitP', () => new THREE.MeshPhysicalMaterial({ color: '#1c1f28', ...sheen, side: THREE.DoubleSide }));
const leather = () => mat('bwLeather', () => new THREE.MeshPhysicalMaterial({ color: '#0d0e13', roughness: 0.3, clearcoat: 0.85, clearcoatRoughness: 0.16, side: THREE.DoubleSide }));
const rubber = () => mat('bwRubber', () => new THREE.MeshStandardMaterial({ color: '#17181e', roughness: 0.88 }));
const chrome = () => mat('bwChrome', () => new THREE.MeshStandardMaterial({ color: '#e9ecf4', metalness: 1, roughness: 0.17, envMapIntensity: 1.7 }));
/** the chain: a deeper silver, so it still shows on a light picture */
const chain = () => mat('bwChain', () => new THREE.MeshStandardMaterial({ color: '#aab2c2', metalness: 1, roughness: 0.24, envMapIntensity: 1.25 }));
const gunmetal = () => mat('bwGun', () => new THREE.MeshStandardMaterial({ color: '#4b505e', metalness: 0.85, roughness: 0.34, envMapIntensity: 1.3 }));
const hourRed = () => mat('bwRed', () => new THREE.MeshPhysicalMaterial({ color: RED, roughness: 0.14, clearcoat: 1, emissive: '#ff1832', emissiveIntensity: 0.38 }));
const piping = () => mat('bwPiping', () => new THREE.MeshPhysicalMaterial({ color: '#a3111f', roughness: 0.35, clearcoat: 0.6 }));
/** the light of a bite or a baton */
const volt = () => mat('bwVolt', () => new THREE.MeshStandardMaterial({ color: '#bff3ff', emissive: BLUE, emissiveIntensity: 2.2, roughness: 0.3 }));
/** a spark: light only, it adds itself to what is behind it */
const spark = () => mat('bwSpark', () => new THREE.MeshBasicMaterial({ color: '#a8efff', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));

/* ---------------- drawings ---------------- */

/** the suit, unrolled: the front in the middle, the back at both edges, the collar at the top */
function suitTexture() {
  return make('bwSuitTex', 1024, (g, s) => {
    g.fillStyle = '#1e2129';
    g.fillRect(0, 0, s, s);
    const r = dice(41);
    // a fine, tough weave
    // (light and dark each in one go: one colour change instead of thousands)
    const light = new Path2D();
    const dark = new Path2D();
    for (let i = 0; i < 16000; i++) (r() < 0.5 ? light : dark).rect(r() * s, r() * s, 1 + r() * 4, 1);
    g.fillStyle = 'rgba(255,255,255,.032)';
    g.fill(light);
    g.fillStyle = 'rgba(0,0,0,.09)';
    g.fill(dark);
    for (let y = 0; y < s; y += 3) {
      g.fillStyle = 'rgba(0,0,0,.05)';
      g.fillRect(0, y, s, 1);
    }
    // a quilted panel down each side, in small diamonds
    for (const cx of [s * 0.25, s * 0.75]) {
      const w = s * 0.115;
      const edge = new Path2D();
      edge.moveTo(cx - w * 0.6, s * 0.2);
      edge.quadraticCurveTo(cx, s * 0.1, cx + w * 0.6, s * 0.2);
      edge.lineTo(cx + w, s);
      edge.lineTo(cx - w, s);
      edge.closePath();
      g.save();
      g.clip(edge);
      g.fillStyle = '#2a2e3a';
      g.fillRect(cx - w, 0, w * 2, s);
      for (let k = -s; k < s * 1.2; k += 28)
        for (const [dark, dy] of [['rgba(0,0,0,.6)', 0], ['rgba(255,255,255,.07)', 2.5]] as const) {
          g.strokeStyle = dark;
          g.lineWidth = dy ? 1.5 : 3;
          g.beginPath();
          g.moveTo(cx - w, k + dy);
          g.lineTo(cx + w, k + w * 1.4 + dy);
          g.moveTo(cx - w, k + w * 1.4 + dy);
          g.lineTo(cx + w, k + dy);
          g.stroke();
        }
      g.restore();
      g.strokeStyle = '#0b0c10';
      g.lineWidth = 6;
      g.stroke(edge);
      g.strokeStyle = 'rgba(150,160,190,.4)';
      g.lineWidth = 1.6;
      g.setLineDash([7, 6]);
      g.stroke(edge);
      g.setLineDash([]);
    }
    // the seams down the front, with thin red piping beside them
    for (const side of [1, -1]) {
      const seam = new Path2D();
      seam.moveTo(s / 2 + side * s * 0.12, 0);
      seam.bezierCurveTo(s / 2 + side * s * 0.1, s * 0.2, s / 2 + side * s * 0.045, s * 0.35, s / 2 + side * s * 0.05, s * 0.55);
      seam.bezierCurveTo(s / 2 + side * s * 0.055, s * 0.7, s / 2 + side * s * 0.07, s * 0.85, s / 2 + side * s * 0.075, s);
      g.strokeStyle = '#0a0b0f';
      g.lineWidth = 7;
      g.stroke(seam);
      g.save();
      g.translate(side * 5, 0);
      g.strokeStyle = '#a3111f';
      g.lineWidth = 4;
      g.stroke(seam);
      g.strokeStyle = 'rgba(255,140,150,.35)';
      g.lineWidth = 1.2;
      g.translate(-side * 1, -1);
      g.stroke(seam);
      g.restore();
    }
    // the seam down the spine and the shoulder blades (the back is at both edges)
    for (const x0 of [0, s])
      for (const side of [1, -1]) {
        const blade = new Path2D();
        blade.moveTo(x0 + side * s * 0.1, 0);
        blade.bezierCurveTo(x0 + side * s * 0.08, s * 0.25, x0 + side * s * 0.03, s * 0.4, x0 + side * s * 0.015, s * 0.6);
        g.strokeStyle = '#0a0b0f';
        g.lineWidth = 6;
        g.stroke(blade);
        g.strokeStyle = 'rgba(150,160,190,.3)';
        g.lineWidth = 1.4;
        g.setLineDash([7, 6]);
        g.stroke(blade);
        g.setLineDash([]);
      }
    g.fillStyle = '#0a0b0f';
    g.fillRect(0, 0, 4, s);
    g.fillRect(s - 4, 0, 4, s);
    // the tape of the zip
    g.fillStyle = '#0c0d12';
    g.fillRect(s / 2 - 9, 0, 18, s * 0.78);
    // a small red hourglass on his left shoulder
    hourglass(g, s * 0.5 + s * 0.15, s * 0.1, 30, RED);
  });
}

function hourglass(g: CanvasRenderingContext2D, x: number, y: number, h: number, color: string) {
  g.fillStyle = color;
  for (const k of [1, -1]) {
    g.beginPath();
    g.moveTo(x - h * 0.42, y - k * h * 0.5);
    g.lineTo(x + h * 0.42, y - k * h * 0.5);
    g.lineTo(x, y - k * h * 0.04);
    g.closePath();
    g.fill();
  }
}

/** a spider's web, white: the material gives it its colour */
const webTexture = () =>
  make('bwWebT', 512, (g, s) => {
    const c = s / 2;
    g.translate(c, c);
    g.strokeStyle = '#ffffff';
    g.shadowColor = '#ffffff';
    g.shadowBlur = 7;
    g.lineCap = 'round';
    const N = 14;
    const at = (i: number) => (i / N) * TAU + 0.12 + 0.05 * Math.sin(i * 2.3);
    for (let i = 0; i < N; i++) {
      g.lineWidth = 3.2;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.cos(at(i)) * c * 0.97, Math.sin(at(i)) * c * 0.97);
      g.stroke();
    }
    for (let k = 1; k <= 8; k++) {
      const R = c * (0.08 + k * 0.106);
      g.lineWidth = 2.8 - k * 0.18;
      g.beginPath();
      for (let i = 0; i <= N; i++) {
        const a = at(i % N);
        const b = at((i + 1) % N) + (i + 1 === N ? TAU : 0);
        if (i === 0) g.moveTo(Math.cos(a) * R, Math.sin(a) * R);
        if (i < N) {
          const m = (a + b) / 2;
          g.quadraticCurveTo(Math.cos(m) * R * 0.84, Math.sin(m) * R * 0.84, Math.cos(b) * R, Math.sin(b) * R);
        }
      }
      g.stroke();
    }
    g.shadowBlur = 0;
    hourglass(g, 0, 0, c * 0.16, '#ffffff');
    // it fades out towards the edge
    g.globalCompositeOperation = 'destination-in';
    const fade = g.createRadialGradient(0, 0, c * 0.1, 0, 0, c);
    fade.addColorStop(0, 'rgba(0,0,0,1)');
    fade.addColorStop(0.65, 'rgba(0,0,0,.75)');
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = fade;
    g.fillRect(-c, -c, s, s);
  });

/* ---------------- shapes ---------------- */

/** the red hourglass, as two triangles, facing +z */
const hourglassGeo = (w: number, h: number, depth: number) =>
  once(`bwHour${w}-${h}`, () => {
    const tri = (k: number) => {
      const t = new THREE.Shape();
      t.moveTo(-w / 2, k * h * 0.5);
      t.lineTo(w / 2, k * h * 0.5);
      t.lineTo(0, k * h * 0.05);
      t.closePath();
      return t;
    };
    return new THREE.ExtrudeGeometry([tri(1), tri(-1)], { depth, bevelEnabled: true, bevelSize: depth * 0.35, bevelThickness: depth * 0.35, bevelSegments: 2, curveSegments: 2 });
  });

/** a zip of real teeth along a line */
function zip(parent: THREE.Object3D, pts: THREE.Vector3[], n: number) {
  const c = new THREE.CatmullRomCurve3(pts);
  const tooth = once('bwTooth', () => new THREE.BoxGeometry(0.019, 0.009, 0.009));
  const p = new THREE.Vector3();
  const t = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    c.getPointAt(u, p);
    c.getTangentAt(u, t);
    const m = mesh(tooth, chrome(), parent, [p.x + (i % 2 ? 0.0045 : -0.0045), p.y, p.z]);
    m.rotation.x = Math.atan2(t.z, -t.y);
  }
}

/* ================================================================== */
/* The suit                                                             */
/* ================================================================== */

const BELT = 0.4;

export const blackWidow: SkinBuilder = (cat, parts) => {
  parts.push(bodyShell(cat, suit(), 0.026, 0.985));
  hindParts(cat, parts, plainSuit(), leather());

  // a high collar, zipped up to the chin
  const neck = group(cat.anchors.neck, parts, [0, -0.05, 0.02], [0.17, 0, 0]);
  const collar: [number, number][] = [[0.43, -0.12], [0.4, -0.07], [0.37, -0.02], [0.356, 0.025], [0.354, 0.055], [0.362, 0.07], [0.372, 0.074]];
  mesh(once('bwCollar', () => lathe(smoothProf(collar, 30), 72)), plainSuit(), neck);
  mesh(once('bwCollarRim', () => new THREE.TorusGeometry(0.368, 0.009, 8, 72).rotateX(H)), leather(), neck, [0, 0.07, 0]);
  const collarAt = (y: number) => {
    for (let i = 1; i < collar.length; i++)
      if (y <= collar[i][1]) {
        const [ra, ya] = collar[i - 1];
        const [rb, yb] = collar[i];
        return ra + ((rb - ra) * (y - ya)) / (yb - ya);
      }
    return collar.at(-1)![0];
  };
  zip(neck, Array.from({ length: 8 }, (_, i) => {
    const y = 0.062 - i * 0.024;
    return V(0, y, collarAt(y) + 0.004);
  }), 22);
  // the pull, at the very top
  const pull = new THREE.Group();
  pull.position.set(0, 0.045, collarAt(0.045) + 0.012);
  pull.rotation.x = -0.15;
  neck.add(pull);
  mesh(box('Slider', 0.036, 0.04, 0.018, 0.007), chrome(), pull);
  mesh(box('Tab', 0.026, 0.07, 0.008, 0.006), chrome(), pull, [0, -0.048, 0.012], [0.25, 0, 0]);
  mesh(once('bwTabHole', () => new THREE.TorusGeometry(0.008, 0.003, 6, 14)), gunmetal(), pull, [0, -0.07, 0.019], [0.25, 0, 0]);
  pack(pull);
  pack(neck);

  // the zip goes on down to the belt
  const front = group(cat.anchors.body, parts);
  zip(front, Array.from({ length: 10 }, (_, i) => onBody(0, 0.93 - i * ((0.93 - BELT - 0.05) / 9), 0.03)), 46);
  // the belt: black leather, stitched along both edges, with pouches and the buckle
  const R = bodyR(BELT) + 0.026;
  mesh(once('bwBelt', () => lathe(smoothProf([[R - 0.004, BELT - 0.05], [R + 0.022, BELT - 0.044], [R + 0.03, BELT], [R + 0.022, BELT + 0.044], [R - 0.004, BELT + 0.05]], 16), 84)), leather(), front);
  for (const dy of [-0.033, 0.033]) mesh(once('bwStitch' + dy, () => new THREE.TorusGeometry(R + 0.031, 0.0035, 5, 120).rotateX(H)), gunmetal(), front, [0, BELT + dy, 0]);
  for (const a of [0.95, 1.65, 2.45, -0.95, -1.65, -2.45]) {
    const p = onBody(a, BELT - 0.005, 0.075);
    const pouch = new THREE.Group();
    pouch.position.copy(p);
    pouch.rotation.y = a;
    front.add(pouch);
    mesh(box('Pouch', 0.12, 0.13, 0.065, 0.022), leather(), pouch);
    mesh(box('Flap', 0.126, 0.055, 0.072, 0.02), plainSuit(), pouch, [0, 0.045, 0.004]);
    mesh(ball(), chrome(), pouch, [0, 0.03, 0.042], [0, 0, 0], [0.013, 0.013, 0.008]);
    pack(pouch);
  }
  const buckle = new THREE.Group();
  buckle.position.copy(onBody(0, BELT, 0.06));
  buckle.rotation.x = -0.06;
  front.add(buckle);
  mesh(once('bwBuckle', () => lathe([[0.001, -0.012], [0.078, -0.012], [0.088, -0.004], [0.088, 0.006], [0.074, 0.014], [0.001, 0.016]], 48).rotateX(H)), chrome(), buckle);
  mesh(once('bwBuckleIn', () => new THREE.CylinderGeometry(0.062, 0.062, 0.01, 40).rotateX(H)), leather(), buckle, [0, 0, 0.014]);
  mesh(hourglassGeo(0.074, 0.098, 0.008), hourRed(), buckle, [0, 0, 0.016]);
  for (const s of [1, -1]) mesh(box('Bar', 0.03, 0.06, 0.02, 0.008), chrome(), buckle, [0.098 * s, 0, -0.004]);
  pack(buckle);
  pack(front);

  // sleeves with red piping down the outside, cuffs, and gloves of shiny leather
  frontLegs(cat, parts, (g, side) => {
    mesh(once('bwSleeve', () => lathe(smoothProf([[0.15, -0.47], [0.143, -0.42], [0.146, -0.25], [0.152, -0.08], [0.154, 0.06]], 20), 36)), suit(), g);
    mesh(once('bwCuff', () => lathe(smoothProf([[0.146, -0.53], [0.156, -0.52], [0.158, -0.47], [0.151, -0.455]], 10), 36)), leather(), g);
    mesh(once('bwPipe', () => tube([V(0.158, 0.04, 0), V(0.153, -0.15, 0.01), V(0.148, -0.3, 0.012), V(0.15, -0.45, 0.005)], 0.0065, 30, 6)), piping(), g, [0, 0, 0], [0, 0, 0], [side, 1, 1]);
    mesh(ball(), leather(), g, [0, -0.716, 0.047], [0, 0, 0], [0.135, 0.093, 0.17]);
    mesh(once('bwGloveRim', () => new THREE.TorusGeometry(0.132, 0.009, 6, 36).rotateX(H)), leather(), g, [0, -0.6, 0.014], [0.08, 0, 0]);
  });

  // the red web below him, slowly breathing
  const web = floorLight(cat, parts, webTexture(), '#ff2c46', 2.5);
  const red = embers(cat.root, parts, { color: '#ff2a3c', hot: '#ffd2d8', n: 12, radius: 1.0, height: 1.9, size: 0.022, speed: 0.1, swirl: 0.35 });
  return (t) => {
    const m = web.material as THREE.MeshBasicMaterial;
    m.opacity = 0.62 + 0.22 * Math.sin(t * 1.3);
    web.rotation.z = t * 0.05;
    red(t);
  };
};

/* ================================================================== */
/* Red Waves: hair with a side parting, down to his shoulders            */
/* ================================================================== */

const HAIR = { base: '#8a1a12', dark: '#470906', mid: '#a5271a', light: '#c9472d', shine: '#ec8460' };
const hairMat = (key: string, tint: string) =>
  mat(key, () => {
    const t = make('bwHairT', 512, (g, s) => {
      g.fillStyle = HAIR.base;
      g.fillRect(0, 0, s, s);
      const r = dice(23);
      const tones = [HAIR.dark, '#6e140d', HAIR.mid, HAIR.mid, HAIR.light, HAIR.shine];
      for (let i = 0; i < 900; i++) {
        const x = r() * s;
        const w = (r() - 0.5) * 16;
        g.strokeStyle = tones[Math.floor(r() ** 1.35 * tones.length)];
        g.globalAlpha = 0.3 + r() * 0.5;
        g.lineWidth = 1 + r() * 3.5;
        // a copy across the edge only where it reaches over
        for (const dx of [0, -s, s]) {
          if ((dx < 0 && x < s - 24) || (dx > 0 && x > 24)) continue;
          g.beginPath();
          g.moveTo(x + dx, -8);
          g.bezierCurveTo(x + dx + w, s * 0.33, x + dx - w, s * 0.66, x + dx + w * 0.5, s + 8);
          g.stroke();
        }
      }
      g.globalAlpha = 1;
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(4, 1);
    return new THREE.MeshPhysicalMaterial({ map: t, color: tint, roughness: 0.52, sheen: 0.75, sheenColor: new THREE.Color('#e04a34'), sheenRoughness: 0.38, clearcoat: 0.28, clearcoatRoughness: 0.4, side: THREE.DoubleSide });
  });

/** a point on the outside of the hair: u round from his left cheek, over the back, to his right one; v from the crown down to the ends */
function hairAt(u: number, v: number, lift = 0) {
  const pitch = 1.56 - v * 2.3;
  const open = 1.16 * Math.min(1, Math.max(0, (1.0 - pitch) / 0.5));
  const yaw = open + u * (TAU - 2 * open);
  const side = Math.atan2(Math.sin(yaw), Math.cos(yaw));
  // the parting, on his left
  const parting = pitch > 0.8 ? 0.014 * Math.exp(-(((side - 0.36) / 0.07) ** 2)) : 0;
  const wave = 0.03 * Math.sin(v * 12 - 0.9 + Math.sin(yaw * 3) * 0.6) * Math.min(1, v * 2.5) + 0.008 * Math.sin(yaw * 9 + v * 5);
  // the ends turn out
  const flick = Math.max(0, (v - 0.8) / 0.2) ** 2 * 0.085;
  const hang = Math.max(0, -0.38 - pitch);
  const p = headYP(yaw, Math.max(pitch, -0.38), 0.06 + 0.045 * v + wave - parting + lift);
  const out = V(p.x - HEAD_MID.x, 0, p.z - HEAD_MID.z).normalize();
  return p.addScaledVector(out, hang * 0.4 + flick).add(V(0, -hang * 0.85 + flick * 0.3, 0));
}

/** a lock of hair: a soft ribbon, thicker in the middle than at its edges */
const ribbon = (key: string, at: (a: number, b: number, lift: number) => THREE.Vector3, nv = 26) =>
  once(key, () => slab(5, nv, (a, b, side) => at(a, b, (side ? 0.006 : -0.006) + 0.014 * Math.sin(a * Math.PI))));

const widowHair: AccessoryBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  const hair = group(head, parts);
  const deep = hairMat('bwHairA', '#ffffff');
  const bright = hairMat('bwHairB', '#ffd9cf');
  const dark = hairMat('bwHairC', '#b8746c');
  mesh(once('bwHairShell', () => slab(88, 40, (u, v, side) => hairAt(u, v * 0.9, side ? 0 : -0.045))), deep, hair);
  // locks over the whole head, each in its own wave
  const rnd = dice(61);
  for (let i = 0; i < 24; i++) {
    const u0 = (i + 0.5) / 24 + (rnd() - 0.5) * 0.01;
    const v0 = 0.1 + rnd() * 0.16;
    // not all as long: the ends are layered
    const end = 0.92 + rnd() * 0.06 + (i % 2) * 0.03;
    const w = 0.056 + rnd() * 0.018;
    const k = rnd() * 6;
    const lift = 0.006 + rnd() * 0.012;
    mesh(
      ribbon(`bwLock${i}`, (a, b, l) => {
        const v = v0 + b * (end - v0);
        // round at the end, and every lock rolls in and out in waves of its own
        const taper = b > 0.86 ? Math.sqrt(Math.max(0, 1 - ((b - 0.86) / 0.14) ** 2)) * 0.6 + 0.4 : 0.72 + 0.28 * Math.min(1, b * 4);
        return hairAt(u0 + (a - 0.5) * w * taper + 0.01 * Math.sin(b * 7 + k), v, lift + l + 0.016 * Math.sin(b * 11 + k) * b);
      }),
      i % 3 === 0 ? bright : i % 3 === 1 ? deep : dark,
      hair,
    );
  }
  // and the sweep from the parting over his brow, falling past his cheeks
  const sweeps: [[number, number][], number, number][] = [
    [[[0.38, 1.28], [0.12, 1.12], [-0.28, 0.96], [-0.72, 0.76], [-1.0, 0.5], [-1.12, 0.12]], 0.34, 0.07],
    [[[0.32, 1.32], [-0.02, 1.18], [-0.46, 1.0], [-0.9, 0.74], [-1.16, 0.36]], 0.26, 0.095],
    [[[0.44, 1.22], [0.6, 1.04], [0.84, 0.84], [1.06, 0.56], [1.16, 0.22]], 0.26, 0.07],
  ];
  sweeps.forEach(([path, width, off], i) => {
    const line = new THREE.SplineCurve(path.map(([y, p]) => new THREE.Vector2(y, p)));
    const q = new THREE.Vector2();
    const d = new THREE.Vector2();
    mesh(
      ribbon(
        `bwSweep${i}`,
        (a, b, l) => {
          line.getPoint(b, q);
          line.getTangent(b, d);
          const w = width * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, 0.2 + b * 0.85)));
          return headYP(q.x - d.y * (a - 0.5) * w, q.y + d.x * (a - 0.5) * w, off + 0.012 * Math.sin(b * Math.PI) + l);
        },
        30,
      ),
      i === 1 ? bright : deep,
      hair,
    );
  });
  pack(hair);
  return (t) => {
    hair.scale.set(1 + Math.sin(t * 1.5) * 0.006, 1 + Math.sin(t * 1.5 + 1.2) * 0.008, 1);
  };
};

/* ================================================================== */
/* The arrow on a chain                                                  */
/* ================================================================== */

const arrowNecklace: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.neck, parts, [0, -0.05, 0.02], [0.17, 0, 0]);
  const chest = (y: number) => (y > -0.06 ? 0.36 + (-y / 0.06) * 0.14 : 0.5 + ((-0.06 - y) / 0.1) * 0.105);
  const pts = Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * TAU;
    const f = ((1 + Math.cos(a)) / 2) ** 3;
    const y = -0.02 - 0.112 * f;
    const r = chest(y) + 0.014;
    return V(Math.sin(a) * r, y, Math.cos(a) * r);
  });
  const line = new THREE.CatmullRomCurve3(pts, true);
  const link = once('bwLink', () => new THREE.TorusGeometry(0.0098, 0.004, 5, 10).scale(1.4, 1, 1));
  const p = new THREE.Vector3();
  const d = new THREE.Vector3();
  const twist = new THREE.Quaternion();
  for (let i = 0; i < 130; i++) {
    line.getPointAt(i / 130, p);
    line.getTangentAt(i / 130, d);
    const m = mesh(link, chain(), g, [p.x, p.y, p.z]);
    m.quaternion.setFromUnitVectors(V(1, 0, 0), d).multiply(twist.setFromAxisAngle(V(1, 0, 0), i % 2 ? H : 0));
  }
  pack(g);
  // the arrow, lying on his chest
  const y0 = -0.132;
  const hold = group(g, parts, [0, y0 - 0.012, chest(y0) + 0.026], [-0.62, 0, 0]);
  const arrow = new THREE.Group();
  arrow.scale.setScalar(1.25);
  hold.add(arrow);
  arrow.rotation.z = -0.32;
  mesh(once('bwShaft', () => new THREE.CylinderGeometry(0.0072, 0.0072, 0.19, 10).rotateZ(H)), chrome(), arrow);
  mesh(
    once('bwHead', () => {
      const s = new THREE.Shape();
      s.moveTo(0.058, 0);
      s.lineTo(0, 0.03);
      s.lineTo(0.012, 0);
      s.lineTo(0, -0.03);
      s.closePath();
      return new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelSize: 0.0028, bevelThickness: 0.0028, bevelSegments: 2 }).translate(0.09, 0, -0.003);
    }),
    chrome(),
    arrow,
  );
  for (const k of [1, -1])
    mesh(
      once('bwVane' + k, () => {
        const s = new THREE.Shape();
        s.moveTo(0, 0);
        s.quadraticCurveTo(-0.022, k * 0.032, -0.06, k * 0.036);
        s.lineTo(-0.048, 0);
        s.closePath();
        return new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1 }).translate(-0.05, 0, -0.002);
      }),
      chrome(),
      arrow,
    );
  mesh(once('bwBail', () => new THREE.TorusGeometry(0.011, 0.0032, 6, 16)), chrome(), arrow, [0, 0.016, 0], [0, 0, 0.32]);
  pack(arrow);
  const glint = glowSprite('#ffffff', 0.08, 0);
  glint.position.set(0.11, -0.01, 0.02);
  arrow.add(glint);
  return (t) => {
    arrow.rotation.z = -0.32 + Math.sin(t * 1.3) * 0.05;
    glint.material.opacity = Math.max(0, Math.sin(t * 0.9)) ** 10 * 0.95;
  };
};

/* ================================================================== */
/* Two batons, crossed on his back                                       */
/* ================================================================== */

/** a few crooked lines of light around a point, of which one at a time is lit */
function arcs(parent: THREE.Object3D, key: string, n: number, at: (r: () => number) => THREE.Vector3[]) {
  const rnd = dice(key.length * 97 + n);
  return Array.from({ length: n }, (_, i) => {
    const m = mesh(once(`${key}${i}`, () => tube(at(rnd), 0.0034, 24, 4)), spark(), parent);
    m.userData.loose = true;
    m.castShadow = false;
    m.visible = false;
    return m;
  });
}
/** which spark is lit: changes about fourteen times a second, and now and then none */
const flick = (t: number, salt: number, n: number) => {
  const k = Math.floor(t * 14 + salt * 3.1);
  const h = Math.abs(Math.sin(k * 12.9898 + salt * 78.233) * 43758.5453) % 1;
  return h < 0.3 ? -1 : Math.floor(h * 10) % n;
};

function baton(b: THREE.Group, parts: THREE.Object3D[]) {
  mesh(once('bwGrip', () => lathe(smoothProf([[0.034, -0.5], [0.038, -0.485], [0.036, -0.46], [0.035, -0.3], [0.036, -0.2]], 16), 20)), rubber(), b);
  for (let i = 0; i < 9; i++) mesh(once('bwRidge', () => new THREE.TorusGeometry(0.036, 0.0045, 5, 20).rotateX(H)), rubber(), b, [0, -0.45 + i * 0.028, 0]);
  mesh(once('bwPommel', () => lathe([[0.001, -0.535], [0.028, -0.53], [0.041, -0.515], [0.04, -0.497], [0.03, -0.49]], 20)), chrome(), b);
  mesh(once('bwGuard', () => new THREE.TorusGeometry(0.04, 0.011, 8, 22).rotateX(H)), chrome(), b, [0, -0.195, 0]);
  mesh(once('bwShaftB', () => new THREE.CylinderGeometry(0.026, 0.031, 0.58, 18).translate(0, 0.095, 0)), gunmetal(), b);
  for (const y of [0.02, 0.2]) mesh(once('bwSeg', () => new THREE.TorusGeometry(0.03, 0.006, 6, 20).rotateX(H)), chrome(), b, [0, y, 0]);
  mesh(once('bwEmit', () => lathe(smoothProf([[0.028, 0.38], [0.034, 0.395], [0.035, 0.46], [0.027, 0.49]], 10), 20)), chrome(), b);
  for (const y of [0.412, 0.446]) mesh(once('bwBand', () => new THREE.TorusGeometry(0.036, 0.0065, 6, 22).rotateX(H)), volt(), b, [0, y, 0]);
  mesh(ball(), volt(), b, [0, 0.494, 0], [0, 0, 0], [0.019, 0.016, 0.019]);
  pack(b);
  const glow = glowSprite(BLUE, 0.3, 0.7);
  glow.position.y = 0.47;
  b.add(glow);
  parts.push(glow);
  const zaps = arcs(b, 'bwZapB', 4, (r) => {
    const a0 = r() * TAU;
    const a1 = a0 + 1.2 + r() * 2;
    return Array.from({ length: 6 }, (_, i) => {
      const k = i / 5;
      const a = a0 + (a1 - a0) * k;
      const R = 0.04 + Math.sin(k * Math.PI) * (0.03 + r() * 0.03) + (r() - 0.5) * 0.012;
      return V(Math.cos(a) * R, 0.405 + k * 0.08 + (r() - 0.5) * 0.02, Math.sin(a) * R);
    });
  });
  return { glow, zaps };
}

const twinBatons: AccessoryBuilder = (cat, parts) => {
  // a harness over his shoulders
  const straps = group(cat.anchors.body, parts);
  for (const s of [1, -1])
    mesh(once(`bwStrap${s}`, () => tube([[2.75, 0.86], [2.1, 0.98], [1.35, 0.95], [0.98, 0.8], [1.0, 0.58], [1.4, 0.44], [2.05, 0.4], [2.75, 0.4]].map(([a, y]) => onBody(a * s, y, 0.024)), 0.03, 60, 8)), leather(), straps);
  for (const s of [1, -1]) {
    const at = onBody(0.99 * s, 0.7, 0.05);
    mesh(box('StrapBuckle', 0.06, 0.07, 0.016, 0.008), chrome(), straps, [at.x, at.y, at.z], [0, 0.99 * s, 0]);
  }
  pack(straps);
  const g = group(cat.anchors.back, parts, [0, 0.1, -0.07], [0.1, 0, 0]);
  const plate = new THREE.Group();
  g.add(plate);
  mesh(box('Plate', 0.19, 0.19, 0.05, 0.022), leather(), plate, [0, 0, 0], [0, 0, Math.PI / 4]);
  for (let i = 0; i < 4; i++) mesh(ball(), chrome(), plate, [Math.cos((i / 4) * TAU) * 0.092, Math.sin((i / 4) * TAU) * 0.092, -0.028], [0, 0, 0], [0.012, 0.012, 0.008]);
  mesh(hourglassGeo(0.05, 0.066, 0.006), hourRed(), plate, [0, 0, -0.03], [0, Math.PI, 0]);
  pack(plate);
  const lights: { glow: THREE.Sprite; zaps: THREE.Mesh[] }[] = [];
  for (const s of [1, -1]) {
    const b = group(g, parts, [0, 0, s > 0 ? -0.045 : -0.092], [0, 0, 0.78 * s], 1.25);
    lights.push(baton(b, parts));
    // a strap that holds it to the plate
    mesh(box('Hold', 0.1, 0.03, 0.09, 0.012), leather(), b, [0, -0.02, 0]);
  }
  return (t) =>
    lights.forEach((l, i) => {
      const on = flick(t, i + 1, l.zaps.length);
      l.zaps.forEach((z, k) => (z.visible = k === on));
      l.glow.material.opacity = 0.5 + 0.25 * Math.sin(t * 9 + i * 2) + (on >= 0 ? 0.25 : 0);
    });
};

/* ================================================================== */
/* Widow's Bite: on both wrists                                          */
/* ================================================================== */

const widowsBite: AccessoryBuilder = (cat, parts) => {
  const lights: { glow: THREE.Sprite; zaps: THREE.Mesh[] }[] = [];
  frontLegs(cat, parts, (g, side) => {
    mesh(once('bwBite', () => lathe(smoothProf([[0.151, -0.625], [0.162, -0.615], [0.167, -0.565], [0.166, -0.5], [0.159, -0.486], [0.151, -0.48]], 16), 40)), leather(), g);
    for (const y of [-0.492, -0.613]) mesh(once('bwBiteRim', () => new THREE.TorusGeometry(0.166, 0.0078, 8, 44).rotateX(H)), chrome(), g, [0, y, 0]);
    mesh(once('bwBiteLine', () => new THREE.TorusGeometry(0.17, 0.0042, 6, 48).rotateX(H)), volt(), g, [0, -0.553, 0]);
    const a = 0.6 * side;
    // little cartridges on either side of the bite
    for (const k of [-2, -1, 1, 2]) {
      const b = a + k * 0.4;
      const c = new THREE.Group();
      c.position.set(Math.sin(b) * 0.17, -0.553, Math.cos(b) * 0.17);
      c.rotation.y = b;
      g.add(c);
      mesh(once('bwCart', () => new THREE.CylinderGeometry(0.0145, 0.0145, 0.075, 12)), gunmetal(), c);
      for (const y of [0.031, -0.031]) mesh(once('bwCartCap', () => new THREE.CylinderGeometry(0.016, 0.016, 0.012, 12)), chrome(), c, [0, y, 0]);
      mesh(once('bwCartLight', () => new THREE.CylinderGeometry(0.0152, 0.0152, 0.01, 12)), k % 2 ? volt() : hourRed(), c);
      pack(c);
    }
    // the bite itself: a round emitter on the outside of the wrist
    const em = new THREE.Group();
    em.position.set(Math.sin(a) * 0.166, -0.553, Math.cos(a) * 0.166);
    em.rotation.y = a;
    g.add(em);
    mesh(once('bwEmitter', () => lathe([[0.062, -0.006], [0.066, 0.012], [0.06, 0.03], [0.05, 0.036], [0.001, 0.036]], 36).rotateX(H)), chrome(), em);
    mesh(once('bwEmitIn', () => new THREE.CylinderGeometry(0.044, 0.044, 0.01, 32).rotateX(H)), leather(), em, [0, 0, 0.036]);
    mesh(once('bwEmitRing', () => new THREE.TorusGeometry(0.035, 0.0055, 8, 32)), volt(), em, [0, 0, 0.042]);
    mesh(ball(), volt(), em, [0, 0, 0.04], [0, 0, 0], [0.019, 0.019, 0.01]);
    for (let i = 0; i < 6; i++) mesh(box('Notch', 0.008, 0.016, 0.01, 0.002), gunmetal(), em, [Math.cos((i / 6) * TAU) * 0.052, Math.sin((i / 6) * TAU) * 0.052, 0.034], [0, 0, (i / 6) * TAU + H]);
    pack(em);
    const glow = glowSprite(BLUE, 0.2, 0.7);
    glow.position.set(0, 0, 0.06);
    em.add(glow);
    const zaps = arcs(em, 'bwZapW', 4, (r) => {
      const a0 = r() * TAU;
      const a1 = a0 + 1.4 + r() * 1.8;
      return Array.from({ length: 6 }, (_, i) => {
        const k = i / 5;
        const ang = a0 + (a1 - a0) * k;
        const R = 0.04 + (r() - 0.5) * 0.016;
        return V(Math.cos(ang) * R, Math.sin(ang) * R, 0.044 + Math.sin(k * Math.PI) * (0.025 + r() * 0.025));
      });
    });
    lights.push({ glow, zaps });
  });
  return (t) =>
    lights.forEach((l, i) => {
      const on = flick(t, i + 4, l.zaps.length);
      l.zaps.forEach((z, k) => (z.visible = k === on));
      l.glow.material.opacity = 0.45 + 0.2 * Math.sin(t * 7 + i * 3) + (on >= 0 ? 0.3 : 0);
    });
};

/* ================================================================== */
/* Little Widow: rides on the tip of his tail                            */
/* ================================================================== */

const littleWidow: AccessoryBuilder = (cat, parts) => {
  const glossy = mat('bwSpiderM', () => new THREE.MeshPhysicalMaterial({ color: '#101016', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.6, sheenColor: new THREE.Color('#6a6aa0') }));
  const white = mat('bwEyeW', () => new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.1, clearcoat: 1 }));
  const black = mat('bwEyeB', () => new THREE.MeshStandardMaterial({ color: '#07070b', roughness: 0.2 }));
  const thread = mat('bwThread', () => new THREE.MeshBasicMaterial({ color: '#f4f2ff', transparent: true, opacity: 0.8 }));
  // she lives in the cat's own space: she stays upright, and hangs straight down on her thread
  const S = 1.5;
  const spot = group(cat.root, parts, [0, 0, 0], [0, 0, 0], S);
  const body = new THREE.Group();
  spot.add(body);
  // her round back with the hourglass on it, and her head in front
  mesh(ball(), glossy, body, [0, 0.062, -0.03], [-0.35, 0, 0], [0.068, 0.06, 0.078]);
  // (lying along the curve of her back)
  mesh(hourglassGeo(0.036, 0.05, 0.004), hourRed(), body, [0, 0.117, -0.05], [-1.92, 0, 0]);
  mesh(hourglassGeo(0.036, 0.048, 0.005), hourRed(), body, [0, 0.022, -0.06], [H - 0.2, 0, 0]);
  mesh(ball(), glossy, body, [0, 0.05, 0.05], [0, 0, 0], [0.044, 0.04, 0.046]);
  for (const s of [1, -1]) {
    mesh(ball(), white, body, [0.019 * s, 0.066, 0.085], [0, 0, 0], [0.017, 0.019, 0.012]);
    mesh(ball(), black, body, [0.019 * s, 0.064, 0.096], [0, 0, 0], [0.0095, 0.011, 0.004]);
    mesh(ball(), white, body, [0.016 * s, 0.069, 0.1], [0, 0, 0], [0.0035, 0.0035, 0.002]);
    mesh(ball(), black, body, [0.034 * s, 0.078, 0.07], [0, 0, 0], [0.006, 0.006, 0.005]);
  }
  pack(body);
  // four legs on each side, which never stop
  const legs: THREE.Group[] = [];
  for (const s of [1, -1]) {
    const side = new THREE.Group();
    side.position.set(0, 0.045, 0.045);
    body.add(side);
    for (let i = 0; i < 4; i++) {
      // from the front pair, reaching forwards, to the back pair
      const a = 0.75 - i * 0.45;
      const out = V(s * Math.cos(a), 0, Math.sin(a));
      const pts = [V(0, 0, 0), out.clone().multiplyScalar(0.06).add(V(0, 0.05, 0)), out.clone().multiplyScalar(0.11).add(V(0, 0.035, 0)), out.clone().multiplyScalar(0.135).add(V(0, -0.045, 0))];
      mesh(once(`bwLeg${s}${i}`, () => tube(pts, 0.0075, 18, 5)), glossy, side);
      const knee = pts[1];
      mesh(ball(), glossy, side, [knee.x, knee.y, knee.z], [0, 0, 0], [0.011, 0.011, 0.011]);
    }
    pack(side);
    legs.push(side);
  }
  const silk = mesh(once('bwSilk', () => new THREE.CylinderGeometry(0.0028, 0.0028, 1, 4).translate(0, 0.5, 0)), thread, spot);
  silk.castShadow = false;
  const tip = new THREE.Vector3();
  let hang = 0;
  return (t, dt = 1 / 60) => {
    cat.anchors.tailTip.getWorldPosition(tip);
    cat.root.worldToLocal(tip);
    // on top of the tail when it is low; on her thread when it is high enough
    const want = Math.min(1, Math.max(0, (tip.y - 0.45) / 0.25));
    hang += (want - hang) * Math.min(1, dt * 4);
    const drop = Math.min(0.32, Math.max(0, tip.y - 0.3)) * hang;
    spot.position.set(tip.x, tip.y + 0.07 * (1 - hang) - drop - 0.16 * hang + Math.sin(t * 2.1) * 0.006, tip.z);
    body.rotation.set(Math.sin(t * 1.1) * 0.12 * hang, Math.sin(t * 0.6) * 0.5, Math.sin(t * 1.3) * 0.1 * hang);
    silk.visible = hang > 0.05;
    silk.position.y = 0.11;
    silk.scale.y = Math.max(0.001, (tip.y - spot.position.y) / S - 0.11);
    legs[0].rotation.z = Math.sin(t * 7) * 0.08;
    legs[1].rotation.z = -Math.sin(t * 7 + 1.5) * 0.08;
  };
};

export const WIDOW_SKINS: Partial<Record<SkinId, SkinBuilder>> = { blackWidow };
export const WIDOW_WEAR: Partial<Record<AccessoryId, AccessoryBuilder>> = { widowHair, arrowNecklace, twinBatons, widowsBite, littleWidow };
