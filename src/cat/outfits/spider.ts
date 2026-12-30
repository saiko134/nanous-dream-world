/**
 * Spider-Man, a set from the shop (config/shop.ts), after the suit of Brand New
 * Day: made of cloth, not of nanotech. A deep matte red over his chest, his
 * shoulders and his back, with the webbing raised in black; a deeper blue on his
 * sides, his arms and his legs; a red belt that sits low; a slender spider with
 * pincers on his chest and the big red one on his back; red gloves and boots.
 * Five things go with it, and also with anything else: the mask with the big
 * white eyes, the homemade web-shooters, his spider-sense, four iron legs on his
 * back, and the little drone that lives in his chest emblem.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { AccessoryId, SkinId } from '../../config/cosmetics';
import { H, V, floorLight, frontLegs, group, hindParts, lathe, mat, type AccessoryBuilder, type SkinBuilder } from '../dress';
import { HEAD_MID, aim, beadGeo, glowSprite, headYP, mesh, onHead, once, pack, slab, tube } from '../parts';
import { make } from '../textures';
import { smoothProf } from './whiskerwick';

const TAU = Math.PI * 2;
const ball = beadGeo;
const RED = '#b5121e';
const BLUE = '#1c3584';
const INK = '#0b0a10';
const box = (key: string, w: number, h: number, d: number, r: number) => once(`smBox${key}`, () => new RoundedBoxGeometry(w, h, d, 3, r));

/* ---------------- drawings ---------------- */

/** a drawing of any size that stays in ordinary memory, as with make() (textures.ts) */
function drawing(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, colour: boolean) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d', { willReadFrequently: true })!);
  const t = new THREE.CanvasTexture(c);
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** the cloth: a very fine raised grid, as a pattern to fill with */
function weave(g: CanvasRenderingContext2D, light: string, dark: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 6;
  const p = c.getContext('2d')!;
  p.fillStyle = dark;
  p.fillRect(0, 5, 6, 1);
  p.fillRect(5, 0, 1, 6);
  p.fillStyle = light;
  p.fillRect(0, 0, 5, 1);
  p.fillRect(0, 0, 1, 5);
  return g.createPattern(c, 'repeat')!;
}

type Pt = [number, number];
const path = (pts: Pt[], close = false) => {
  const p = new Path2D();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  if (close) p.closePath();
  return p;
};

/** a raised line of the web: dark, with a little light along its top (for the bumps: only its height) */
function ridge(g: CanvasRenderingContext2D, p: Path2D, w: number, bump: boolean) {
  g.lineJoin = g.lineCap = 'round';
  if (bump) {
    g.strokeStyle = 'rgba(255,255,255,.3)';
    g.lineWidth = w * 2.2;
    g.stroke(p);
    g.strokeStyle = '#ffffff';
    g.lineWidth = w * 1.05;
    g.stroke(p);
    return;
  }
  g.strokeStyle = 'rgba(20,0,8,.3)';
  g.lineWidth = w * 2.2;
  g.stroke(p);
  g.strokeStyle = INK;
  g.lineWidth = w;
  g.stroke(p);
  g.save();
  g.translate(-w * 0.15, -w * 0.28);
  g.strokeStyle = 'rgba(255,200,205,.26)';
  g.lineWidth = w * 0.32;
  g.stroke(p);
  g.restore();
}

/** a polyline that jumps across the edge of a wrapped drawing is cut there */
function wrapped(pts: Pt[], w: number): Pt[][] {
  const out: Pt[][] = [[]];
  for (let i = 0; i < pts.length; i++) {
    if (i && Math.abs(pts[i][0] - pts[i - 1][0]) > w / 2) out.push([]);
    out.at(-1)!.push(pts[i]);
  }
  return out.filter((l) => l.length > 1);
}

/**
 * A web: spokes from a middle, and rings that sag between them. `at` turns a
 * spot of the web (direction θ, distance d from the middle) into the drawing.
 */
function web(g: CanvasRenderingContext2D, at: (theta: number, d: number) => Pt, o: { spokes: number; rings: number[]; reach: number; w: number; wide: number; bump: boolean; turn?: number }) {
  const lines: Pt[][] = [];
  for (let k = 0; k < o.spokes; k++) {
    const th = (k / o.spokes) * TAU + (o.turn ?? 0);
    const pts: Pt[] = [];
    for (let d = 0.02; d <= o.reach; d += o.reach / 90) pts.push(at(th, d));
    lines.push(pts);
  }
  for (const d of o.rings) {
    const pts: Pt[] = [];
    for (let k = 0; k <= o.spokes * 8; k++) {
      const f = (k % 8) / 8;
      pts.push(at((k / (o.spokes * 8)) * TAU + (o.turn ?? 0), d * (1 - 0.13 * Math.sin(Math.PI * f))));
    }
    lines.push(pts);
  }
  for (const l of lines) for (const part of wrapped(l, o.wide)) ridge(g, path(part), o.w, o.bump);
}

/* ---------------- the spiders ---------------- */

/** a leg of a spider: root, knee and tip, thick at the root and sharp at the tip */
function leg(root: Pt, knee: Pt, tip: Pt, w0: number, wk: number): Pt[] {
  const n = (a: Pt, b: Pt): Pt => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    return [-dy / l, dx / l];
  };
  const n0 = n(root, knee);
  const n1 = n(knee, tip);
  const nk: Pt = [(n0[0] + n1[0]) / 2, (n0[1] + n1[1]) / 2];
  return [
    [root[0] + n0[0] * w0, root[1] + n0[1] * w0],
    [knee[0] + nk[0] * wk, knee[1] + nk[1] * wk],
    tip,
    [knee[0] - nk[0] * wk, knee[1] - nk[1] * wk],
    [root[0] - n0[0] * w0, root[1] - n0[1] * w0],
  ];
}
const oval = (cx: number, cy: number, rx: number, ry: number, n = 28): Pt[] => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * TAU) * rx, cy + Math.sin((i / n) * TAU) * ry]);
const mirror = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [-x, y]);

/** The spider on his chest: slender, with pincers and sharp legs (units of the body, y up) */
function chestSpider(): Pt[][] {
  const out: Pt[][] = [];
  const legs: [Pt, Pt, Pt][] = [
    [[0.014, 0.062], [0.098, 0.178], [0.072, 0.302]],
    [[0.02, 0.046], [0.158, 0.102], [0.192, 0.214]],
    [[0.022, 0.018], [0.158, -0.042], [0.198, -0.168]],
    [[0.016, -0.004], [0.098, -0.124], [0.082, -0.272]],
  ];
  for (const [r, k, t] of legs) {
    const one = leg(r, k, t, 0.0105, 0.0085);
    out.push(one, mirror(one));
  }
  out.push(oval(0, 0.052, 0.026, 0.033));
  // the long body, ending in a point
  const body: Pt[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    body.push([0.036 * Math.sin(Math.PI * t ** 0.72), 0.032 - 0.2 * t]);
  }
  out.push([...body, ...mirror(body).reverse()]);
  // the pincers
  for (const s of [1, -1]) out.push([[0.004 * s, 0.076], [0.018 * s, 0.088], [0.024 * s, 0.112], [0.012 * s, 0.094]]);
  return out;
}

/** The spider on his back: bigger and rounder, red, drawn round in black */
function backSpider(): Pt[][] {
  const out: Pt[][] = [];
  const legs: [Pt, Pt, Pt][] = [
    [[0.03, 0.08], [0.12, 0.2], [0.1, 0.31]],
    [[0.04, 0.05], [0.2, 0.1], [0.25, 0.22]],
    [[0.045, -0.02], [0.2, -0.06], [0.25, -0.2]],
    [[0.035, -0.07], [0.12, -0.17], [0.1, -0.31]],
  ];
  for (const [r, k, t] of legs) {
    const one = leg(r, k, t, 0.017, 0.014);
    out.push(one, mirror(one));
  }
  out.push(oval(0, 0.065, 0.042, 0.043));
  out.push(oval(0, -0.045, 0.062, 0.09));
  return out;
}

/* ---------------- the suit, unrolled ---------------- */

const TOP = 1.11;
const INF = 0.026;
const BELT = 0.35;
const CHEST: Pt = [0, 0.875];
/** the shape of his body (parts.ts: bodyShell), a little bigger, with many more steps, and a collar up to his chin */
const PROF = smoothProf(([[0.47, 0], [0.62, 0.1], [0.66, 0.3], [0.62, 0.5], [0.53, 0.72], [0.41, 0.9], [0.356, 0.985], [0.31, 1.035], [0.24, 1.075], [0.14, 1.1], [0.001, TOP]] as Pt[]).map(([r, y], i) => [r + (i < 6 ? INF : 0), y] as Pt), 64);
const shellR = (y: number) => {
  for (let i = 1; i < PROF.length; i++)
    if (y <= PROF[i][1]) {
      const [ra, ya] = PROF[i - 1];
      const [rb, yb] = PROF[i];
      return ra + ((rb - ra) * (y - ya)) / Math.max(1e-6, yb - ya);
    }
  return PROF.at(-1)![0];
};
/** a max with soft corners, which is the plain max as soon as the two are further apart than k */
const softMax = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + (h * h * k) / 4;
};
/** the fluff on his chest (CatRig.ts), a little bigger: the suit goes over it */
const FLUFF = { c: V(0, 0.76, 0.32), s: V(0.33, 0.315, 0.216) };
function overFluff(x: number, y: number, z: number) {
  const r = Math.hypot(x, z);
  if (r < 1e-6) return r;
  // how far from the middle of the body, in this direction, the fluff reaches
  const nx = x / r;
  const nz = z / r;
  const { c, s } = FLUFF;
  const ax = nx / s.x;
  const az = nz / s.z;
  const bx = -c.x / s.x;
  const by = (y - c.y) / s.y;
  const bz = -c.z / s.z;
  const A = ax * ax + az * az;
  const B = 2 * (ax * bx + az * bz);
  const C = bx * bx + by * by + bz * bz - 1;
  const disc = B * B - 4 * A * C;
  if (disc < 0) return r;
  return softMax(r, (-B + Math.sqrt(disc)) / (2 * A), 0.045);
}
/** the body, with the height of the drawing true to the height of the body */
const torsoGeo = () =>
  once('smTorso', () => {
    const g = lathe(PROF, 80);
    const pos = g.getAttribute('position');
    const uv = g.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      const k = r > 1e-6 ? overFluff(x, y, z) / r : 1;
      pos.setXYZ(i, x * k, y, z * k);
      uv.setY(i, y / TOP);
    }
    g.computeVertexNormals();
    return g;
  });

const TW = 2048;
const TH = 512;
/** where a spot of the body (angle from the front, height) lands in the drawing */
const TX = (a: number) => (0.5 + a / TAU) * TW;
const TY = (y: number) => (1 - y / TOP) * TH;
/** a spot near a middle on the body, in units of the body */
const onTorso = (a0: number, y0: number) => (x: number, y: number): Pt => [TX(a0 + x / shellR(y0 + y)), TY(y0 + y)];

/** the blue down each side: from the belt up towards his arm */
function sidePanel(s: 1 | -1): Pt[] {
  const pts: Pt[] = [];
  const APEX = 0.8;
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    pts.push([TX(s * (1.0 - 0.06 * t ** 1.5)), TY(BELT - 0.03 + (APEX - BELT + 0.03) * t)]);
  }
  for (let i = 20; i >= 0; i--) {
    const t = i / 20;
    pts.push([TX(s * (2.32 - 1.38 * t ** 0.62)), TY(BELT - 0.03 + (APEX - BELT + 0.03) * t)]);
  }
  return pts;
}

function torso(g: CanvasRenderingContext2D, bump: boolean) {
  const W = TW;
  g.fillStyle = bump ? '#5c5c5c' : BLUE;
  g.fillRect(0, 0, W, TH);
  // red over the chest, the shoulders and the back
  g.fillStyle = bump ? '#5c5c5c' : RED;
  g.fillRect(0, 0, W, TY(BELT));
  // the webbing, from the spider on his chest and from the one on his back
  const ring = Array.from({ length: 16 }, (_, j) => 0.078 * (j + 1) * (1 + 0.035 * j));
  for (const [a0, y0, x0, x1] of [[0, CHEST[1], TX(-H), TX(H)], [Math.PI, 0.61, TX(H), W], [-Math.PI, 0.61, 0, TX(-H)]] as const) {
    g.save();
    g.beginPath();
    g.rect(x0, 0, x1 - x0, TY(BELT));
    g.clip();
    const at = onTorso(a0, y0);
    web(g, (th, d) => at(Math.cos(th) * d, Math.sin(th) * d), { spokes: 16, rings: ring, reach: 1.5, w: bump ? 4 : 3.6, wide: W, bump, turn: TAU / 32 });
    g.restore();
  }
  // the seams between red and blue are raised as well
  for (const s of [1, -1] as const) {
    const p = path(sidePanel(s), true);
    g.fillStyle = bump ? '#5c5c5c' : BLUE;
    g.fill(p);
    ridge(g, p, bump ? 6 : 5.5, bump);
  }
  // the collar is a piece of its own
  ridge(g, path([[0, TY(1.0)], [W, TY(1.0)]]), bump ? 6 : 5, bump);
  // the belt, low on his hips
  g.fillStyle = bump ? '#6a6a6a' : RED;
  g.fillRect(0, TY(BELT + 0.034), W, TY(BELT - 0.034) - TY(BELT + 0.034));
  for (const y of [BELT + 0.034, BELT - 0.034]) ridge(g, path([[0, TY(y)], [W, TY(y)]]), bump ? 6 : 5, bump);
  // the chest spider: black, a little raised
  const chest = onTorso(0, CHEST[1]);
  for (const shape of chestSpider()) {
    const p = path(shape.map(([x, y]) => chest(x * 0.74, y * 0.74)), true);
    g.fillStyle = bump ? '#d8d8d8' : INK;
    g.fill(p);
    if (!bump) {
      g.save();
      g.translate(-1, -1.5);
      g.strokeStyle = 'rgba(255,190,200,.22)';
      g.lineWidth = 1.2;
      g.stroke(p);
      g.restore();
    }
  }
  // the back spider: red, outlined, over the seam of the drawing (so twice)
  for (const shift of [0, -W]) {
    g.save();
    g.translate(shift, 0);
    const back = onTorso(Math.PI, 0.6);
    for (const shape of backSpider()) {
      const p = path(shape.map(([x, y]) => back(x * 1.3, y * 1.3)), true);
      g.fillStyle = bump ? '#8a8a8a' : '#c5182a';
      g.fill(p);
      ridge(g, p, bump ? 6 : 5, bump);
      g.fillStyle = bump ? '#8a8a8a' : '#c5182a';
      g.fill(p);
    }
    g.restore();
  }
  // and over everything, the fine cloth
  g.globalAlpha = bump ? 0.5 : 0.16;
  g.fillStyle = weave(g, bump ? '#808080' : '#ffffff', bump ? '#383838' : '#000000');
  g.fillRect(0, 0, W, TH);
  g.globalAlpha = 1;
}

const wide = (t: THREE.Texture) => {
  t.wrapS = THREE.RepeatWrapping;
  t.offset.x = 0.5;
  return t;
};

/** a small square of web: spokes that run along a sleeve or over a paw, rings between them */
function webTile(g: CanvasRenderingContext2D, s: number, bump: boolean) {
  g.fillStyle = bump ? '#5c5c5c' : RED;
  g.fillRect(0, 0, s, s);
  const n = 8;
  for (let k = 0; k <= n; k++) ridge(g, path([[(k / n) * s, -4], [(k / n) * s, s + 4]]), bump ? 7 : 6, bump);
  for (let j = 1; j < 7; j++) {
    const y = (j / 7) * s;
    const pts: Pt[] = [];
    for (let i = 0; i <= n * 8; i++) {
      const f = (i % 8) / 8;
      pts.push([(i / (n * 8)) * s, y + Math.sin(Math.PI * f) * s * 0.035]);
    }
    ridge(g, path(pts), bump ? 7 : 6, bump);
  }
  g.globalAlpha = bump ? 0.45 : 0.14;
  g.fillStyle = weave(g, bump ? '#808080' : '#ffffff', bump ? '#383838' : '#000000');
  g.fillRect(0, 0, s, s);
  g.globalAlpha = 1;
}

/* ---------------- materials ---------------- */

const cloth = { roughness: 0.64, sheen: 0.5, sheenColor: new THREE.Color('#c6c8e6'), sheenRoughness: 0.55 };
const suit = () =>
  mat('smSuit', () => {
    const map = wide(drawing(TW, TH, (g) => torso(g, false), true));
    const bumpMap = wide(drawing(TW / 2, TH / 2, (g) => (g.scale(0.5, 0.5), torso(g, true)), false));
    return new THREE.MeshPhysicalMaterial({ map, bumpMap, bumpScale: 2.2, ...cloth });
  });
/** red with webbing, for gloves, boots and the mask's ears */
const redWeb = (repeat: [number, number] = [1, 1]) =>
  mat(`smRedWeb${repeat}`, () => {
    const map = make('smWebT', 512, (g, s) => webTile(g, s, false)).clone();
    const bumpMap = make('smWebB', 256, (g, s) => webTile(g, s, true)).clone();
    bumpMap.colorSpace = THREE.NoColorSpace;
    for (const t of [map, bumpMap]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(...repeat);
      t.needsUpdate = true;
    }
    return new THREE.MeshPhysicalMaterial({ map, bumpMap, bumpScale: 2, ...cloth });
  });
const blue = () =>
  mat('smBlue', () => {
    const map = make('smBlueT', 128, (g, s) => {
      g.fillStyle = BLUE;
      g.fillRect(0, 0, s, s);
      g.globalAlpha = 0.18;
      g.fillStyle = weave(g, '#ffffff', '#000000');
      g.fillRect(0, 0, s, s);
    }).clone();
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(6, 4);
    map.needsUpdate = true;
    return new THREE.MeshPhysicalMaterial({ map, ...cloth, side: THREE.DoubleSide });
  });
const ink = () => mat('smInk', () => new THREE.MeshPhysicalMaterial({ color: INK, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.3 }));
const steelM = () => mat('smSteel', () => new THREE.MeshStandardMaterial({ color: '#c9ced8', metalness: 0.95, roughness: 0.26, envMapIntensity: 1.5 }));
const gunM = () => mat('smGun', () => new THREE.MeshStandardMaterial({ color: '#737a8a', metalness: 0.8, roughness: 0.38, envMapIntensity: 1.3 }));
const strapM = () => mat('smStrap', () => new THREE.MeshStandardMaterial({ color: '#23242b', roughness: 0.85 }));
const rubberRed = () => mat('smRubberR', () => new THREE.MeshPhysicalMaterial({ color: '#d4192a', roughness: 0.42, clearcoat: 0.4 }));
const silk = () => mat('smSilk', () => new THREE.MeshStandardMaterial({ color: '#f6f7ff', emissive: '#dfe6ff', emissiveIntensity: 0.35, roughness: 0.6 }));

/** the floor: a pale web, slowly turning */
const floorWeb = () =>
  make('smFloorWeb', 512, (g, s) => {
    const c = s / 2;
    const glow = g.createRadialGradient(c, c, 0, c, c, c);
    glow.addColorStop(0, 'rgba(255,255,255,.22)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, s, s);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 2.2;
    g.lineCap = 'round';
    const rings = Array.from({ length: 8 }, (_, j) => (j + 1) * 0.112 * c);
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * TAU;
      g.globalAlpha = 0.85;
      g.beginPath();
      g.moveTo(c, c);
      g.lineTo(c + Math.cos(a) * c * 0.97, c + Math.sin(a) * c * 0.97);
      g.stroke();
    }
    for (const r of rings) {
      g.globalAlpha = 0.85 * (1 - r / c) + 0.1;
      g.beginPath();
      for (let k = 0; k <= 14 * 8; k++) {
        const f = (k % 8) / 8;
        const a = (k / (14 * 8)) * TAU;
        const rr = r * (1 - 0.12 * Math.sin(Math.PI * f));
        g.lineTo(c + Math.cos(a) * rr, c + Math.sin(a) * rr);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  });

/* ================================================================== */
/* The suit                                                             */
/* ================================================================== */

/** all four legs; the ones at the back only show when he stands or walks */
function legs(cat: Parameters<SkinBuilder>[0], parts: THREE.Object3D[], dress: (g: THREE.Group, side: 1 | -1) => void) {
  frontLegs(cat, parts, dress);
  for (const [a, side] of [[cat.legs.BL, 1], [cat.legs.BR, -1]] as const) {
    const g = new THREE.Group();
    dress(g, side);
    pack(g);
    a.add(g);
    parts.push(g);
  }
}

const spiderMan: SkinBuilder = (cat, parts) => {
  parts.push(mesh(torsoGeo(), suit(), cat.anchors.body));
  hindParts(cat, parts, blue(), redWeb([2, 2]));
  // a raised black line along both edges of the belt
  const front = group(cat.anchors.body, parts);
  for (const dy of [0.034, -0.034]) mesh(once('smBeltEdge' + dy, () => new THREE.TorusGeometry(shellR(BELT + dy) + 0.003, 0.0055, 6, 96).rotateX(H)), ink(), front, [0, BELT + dy, 0]);
  pack(front);

  // blue sleeves, and red gloves with the web running down to his toes (the legs at the back only show when he walks)
  legs(cat, parts, (g) => {
    mesh(once('smSleeve', () => lathe(smoothProf([[0.15, -0.47], [0.143, -0.42], [0.146, -0.25], [0.152, -0.08], [0.147, -0.01], [0.128, 0.035], [0.09, 0.062], [0.001, 0.075]], 24), 36)), blue(), g);
    mesh(once('smGlove', () => lathe(smoothProf([[0.142, -0.64], [0.15, -0.58], [0.156, -0.52], [0.163, -0.465], [0.169, -0.44]], 14), 36)), redWeb([1, 1]), g);
    mesh(once('smGloveEdge', () => new THREE.TorusGeometry(0.168, 0.008, 6, 40).rotateX(H)), ink(), g, [0, -0.44, 0]);
    mesh(ball(), redWeb([2, 1]), g, [0, -0.716, 0.047], [0, 0, 0], [0.137, 0.095, 0.172]);
  });

  // a pale web on the floor
  const web = floorLight(cat, parts, floorWeb(), '#dbe6ff', 2.6);
  return (t) => {
    (web.material as THREE.MeshBasicMaterial).opacity = 0.3 + 0.08 * Math.sin(t * 1.1);
    web.rotation.z = t * 0.04;
  };
};

/* ================================================================== */
/* Spidey Mask: red, all over his head and his ears, with big white eyes */
/* ================================================================== */

const P0 = -1.12;
const MW = 1024;
const MH = 512;
/** where a direction from the middle of his head lands on the drawing of the mask */
const MX = (yaw: number) => ((yaw + Math.PI) / TAU) * MW;
const MY = (pitch: number) => (1 - (pitch - P0) / (H - P0)) * MH;
const WEB_MID = aim(0, 0.17);
const E1 = V(1, 0, 0);
const E2 = V(0, Math.cos(0.17), -Math.sin(0.17));
function maskWebAt(th: number, d: number, back = false): Pt {
  const mid = back ? WEB_MID.clone().negate() : WEB_MID;
  const q = mid.clone().multiplyScalar(Math.cos(d)).add(E1.clone().multiplyScalar(Math.cos(th) * Math.sin(d))).add(E2.clone().multiplyScalar(Math.sin(th) * Math.sin(d)));
  return [MX(Math.atan2(q.x, q.z)), MY(Math.asin(Math.max(-1, Math.min(1, q.y))))];
}
function maskDrawing(g: CanvasRenderingContext2D, bump: boolean) {
  g.fillStyle = bump ? '#5c5c5c' : RED;
  g.fillRect(0, 0, MW, MH);
  // one web from between his eyes, and a smaller one at the back of his head; they meet behind his ears
  const rings = [0.15, 0.31, 0.48, 0.66, 0.85, 1.05, 1.26, 1.48, 1.71, 1.95];
  web(g, maskWebAt, { spokes: 16, rings, reach: 1.95, w: bump ? 4.2 : 3.4, wide: MW, bump });
  web(g, (th, d) => maskWebAt(th, d, true), { spokes: 12, rings: [0.2, 0.42, 0.66, 0.92], reach: Math.PI - 1.95, w: bump ? 4.2 : 3.4, wide: MW, bump });
  g.globalAlpha = bump ? 0.5 : 0.15;
  g.fillStyle = weave(g, bump ? '#808080' : '#ffffff', bump ? '#383838' : '#000000');
  g.fillRect(0, 0, MW, MH);
  g.globalAlpha = 1;
}
const maskMat = () =>
  mat('smMask', () => {
    const map = drawing(MW, MH, (g) => maskDrawing(g, false), true);
    const bumpMap = drawing(MW / 2, MH / 2, (g) => (g.scale(0.5, 0.5), maskDrawing(g, true)), false);
    return new THREE.MeshPhysicalMaterial({ map, bumpMap, bumpScale: 2, ...cloth });
  });
const lensMat = () =>
  mat('smLens', () => {
    const map = make('smLensT', 256, (g, s) => {
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, s, s);
      // the fine mesh of a lens
      g.strokeStyle = 'rgba(120,130,160,.16)';
      g.lineWidth = 1;
      for (let i = -s; i < s * 2; i += 9) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i + s * 0.58, s);
        g.moveTo(i, s);
        g.lineTo(i + s * 0.58, 0);
        g.stroke();
      }
    });
    return new THREE.MeshPhysicalMaterial({ map, color: '#ffffff', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, emissive: '#e4ecff', emissiveIntensity: 0.16 });
  });
const frameMat = () => mat('smFrame', () => new THREE.MeshPhysicalMaterial({ color: '#09080d', roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.2 }));

/** his eyes (CatRig.ts): where they sit in his head, and how big they are with their lids */
const EYE_AT = (s: number) => V(0.255 * s, 0.465, 0.455);
const EYE_R = 0.222 * 1.12;
const maskDist = (yaw: number, pitch: number) => headYP(yaw, pitch, 0.03).distanceTo(HEAD_MID);
function eyeDist(d: THREE.Vector3, s: number) {
  const e = EYE_AT(s).sub(HEAD_MID);
  const b = d.dot(e);
  const disc = b * b - (e.lengthSq() - EYE_R * EYE_R);
  return disc > 0 ? b + Math.sqrt(disc) : 0;
}
const smax = (a: number, b: number, k = 0.035) => (a + b + Math.sqrt((a - b) ** 2 + k * k)) / 2;

/**
 * A lens: a white dome over the eye, its edge shaped like the eyes of the
 * suit (wide at the outside, a point towards the nose), and never smaller than
 * the eye under it. Directions from the middle of the head, as the mask is.
 */
function lensShape(s: number) {
  const e = EYE_AT(s).sub(HEAD_MID);
  const yawE = Math.atan2(e.x, e.z);
  const pitchE = Math.atan2(e.y, Math.hypot(e.x, e.z));
  const dirOf = (phi: number, r: number) => [yawE + s * Math.cos(phi) * r, pitchE + Math.sin(phi) * r] as const;
  const N = 72;
  const raw = Array.from({ length: N }, (_, i) => {
    const phi = (i / N) * TAU;
    // how far the eye shows above the mask in this direction
    let vis = 0;
    for (let r = 0.15; r < 0.75; r += 0.015) {
      const [y, p] = dirOf(phi, r);
      if (eyeDist(aim(y, p), s) > maskDist(y, p) - 0.004) vis = r;
    }
    // wide and pointed at the top outside, a point down beside the nose
    const shape = 0.41 + 0.03 * Math.cos(phi - 0.7) + 0.17 * Math.max(0, Math.cos(phi - 0.62)) ** 5 + 0.2 * Math.max(0, Math.cos(phi + 2.0)) ** 7;
    return Math.max(shape, vis + 0.035);
  });
  // a smooth edge
  const R = raw.map((_, i) => (raw[(i + N - 2) % N] + 2 * raw[(i + N - 1) % N] + 3 * raw[i] + 2 * raw[(i + 1) % N] + raw[(i + 2) % N]) / 9);
  const rAt = (phi: number) => {
    const f = (((phi / TAU) % 1) + 1) % 1 * N;
    const i = Math.floor(f);
    return R[i % N] + (R[(i + 1) % N] - R[i % N]) * (f - i);
  };
  /** the lens surface at (phi, rho): rho 0 in the middle, 1 at the edge */
  const lens = (phi: number, rho: number) => {
    const [y, p] = dirOf(phi, rAt(phi) * rho);
    const d = aim(y, p);
    const dist = smax(maskDist(y, p) + 0.014, eyeDist(d, s) + 0.016) + 0.022 * (1 - rho * rho);
    return d.multiplyScalar(dist).add(HEAD_MID);
  };
  /** the black frame: from on the lens, down the side, onto the mask */
  const frame = (phi: number, rho: number) => {
    const [y, p] = dirOf(phi, rAt(phi) * rho);
    const d = aim(y, p);
    const onLens = lens(phi, Math.min(rho, 1)).distanceTo(HEAD_MID) + 0.007;
    const dist = Math.max(maskDist(y, p) + 0.006, onLens - 0.35 * Math.max(0, rho - 1));
    return d.multiplyScalar(dist).add(HEAD_MID);
  };
  return { lens, frame };
}

/** a surface over (phi, rho), facing away from the middle of the head */
function dome(at: (phi: number, rho: number) => THREE.Vector3, r0: number, r1: number, nPhi: number, nRho: number) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= nRho; j++)
    for (let i = 0; i <= nPhi; i++) {
      const phi = (i / nPhi) * TAU;
      const rho = r0 + (r1 - r0) * (j / nRho);
      const p = at(phi, rho);
      pos.push(p.x, p.y, p.z);
      uv.push(0.5 + 0.5 * rho * Math.cos(phi), 0.5 + 0.5 * rho * Math.sin(phi));
    }
  const row = nPhi + 1;
  for (let j = 0; j < nRho; j++)
    for (let i = 0; i < nPhi; i++) {
      const a = j * row + i;
      idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  // which way is out? compare a face with the way from the middle of the head
  const m = Math.floor(nRho / 2) * row + Math.floor(nPhi / 4);
  const P = (k: number) => V(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
  const n = P(m + 1).sub(P(m)).cross(P(m + row).sub(P(m)));
  if (n.dot(P(m).sub(HEAD_MID)) < 0) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

const spideyMask: AccessoryBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  mesh(once('smMaskShell', () => slab(96, 56, (u, v, side) => headYP(-Math.PI + u * TAU, P0 + v * (H - P0), side ? 0.03 : 0.012))), maskMat(), head);
  for (const s of [1, -1]) {
    const { lens, frame } = lensShape(s);
    mesh(once('smLens' + s, () => dome(lens, 0, 1, 64, 12)), lensMat(), head);
    mesh(once('smFrame' + s, () => dome(frame, 0.93, 1.2, 64, 6)), frameMat(), head);
    mesh(once('smLip' + s, () => tube(Array.from({ length: 64 }, (_, i) => frame((i / 64) * TAU, 0.985)), 0.013, 128, 6, true)), frameMat(), head);
  }
  pack(head);
  // the ears get a red sock each
  for (const e of [cat.anchors.earL, cat.anchors.earR]) {
    const g = group(e, parts);
    mesh(once('smEar', () => lathe(smoothProf([[0.258, -0.075], [0.252, -0.02], [0.215, 0.1], [0.14, 0.25], [0.066, 0.37], [0.022, 0.425], [0.001, 0.442]], 20), 32).scale(1, 1, 0.58)), redWeb([1, 1]), g);
    pack(g);
  }
  return () => {};
};

/* ================================================================== */
/* Web-Shooters: homemade and a bit too big. Thwip!                     */
/* ================================================================== */

const shooterGeo = () =>
  once('smStrand', () => new THREE.CylinderGeometry(0.0065, 0.0065, 1, 5, 1, true).translate(0, 0.5, 0).rotateX(H));
const splatMat = () =>
  mat('smSplat', () => {
    const map = make('smSplatT', 128, (g, s) => {
      const c = s / 2;
      g.strokeStyle = '#ffffff';
      g.lineWidth = 3;
      g.lineCap = 'round';
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * TAU;
        g.beginPath();
        g.moveTo(c, c);
        g.lineTo(c + Math.cos(a) * c * 0.94, c + Math.sin(a) * c * 0.94);
        g.stroke();
      }
      for (const r of [0.3, 0.55, 0.8]) {
        g.beginPath();
        for (let k = 0; k <= 80; k++) {
          const f = (k % 8) / 8;
          const a = (k / 80) * TAU;
          const rr = r * c * (1 - 0.14 * Math.sin(Math.PI * f));
          g.lineTo(c + Math.cos(a) * rr, c + Math.sin(a) * rr);
        }
        g.stroke();
      }
    });
    return new THREE.MeshBasicMaterial({ map, color: '#f4f6ff', transparent: true, side: THREE.DoubleSide, depthWrite: false });
  });

const webShooters: AccessoryBuilder = (cat, parts) => {
  const shots: { g: THREE.Group; strand: THREE.Mesh; splat: THREE.Mesh; kick: THREE.Group }[] = [];
  frontLegs(cat, parts, (g, side) => {
    // a wide strap around his wrist, with a canister on each side
    mesh(once('smBand', () => lathe(smoothProf([[0.158, -0.548], [0.166, -0.54], [0.168, -0.5], [0.166, -0.462], [0.158, -0.455]], 10), 36)), strapM(), g);
    for (const y of [-0.462, -0.538]) mesh(once('smBandEdge', () => new THREE.TorusGeometry(0.167, 0.0045, 5, 36).rotateX(H)), gunM(), g, [0, y, 0]);
    for (const a of [1.35, -1.35]) {
      const can = new THREE.Group();
      can.position.set(Math.sin(a) * 0.178, -0.5, Math.cos(a) * 0.178);
      can.rotation.y = a;
      g.add(can);
      mesh(once('smCan', () => new THREE.CapsuleGeometry(0.026, 0.06, 4, 12)), steelM(), can, [0, 0, 0.008]);
      mesh(once('smCanCap', () => new THREE.CylinderGeometry(0.02, 0.02, 0.014, 12)), rubberRed(), can, [0, 0.052, 0.008]);
      pack(can);
    }
    // the box on top: bolted, a red button with a spider on it, a nozzle that points at the floor
    const kick = new THREE.Group();
    kick.position.set(0, -0.5, 0.168);
    g.add(kick);
    const dev = new THREE.Group();
    kick.add(dev);
    mesh(box('Dev', 0.175, 0.13, 0.072, 0.02), gunM(), dev, [0, 0, 0.026]);
    mesh(box('DevTop', 0.142, 0.1, 0.022, 0.01), steelM(), dev, [0, 0.004, 0.066]);
    for (const [x, y] of [[0.067, 0.047], [-0.067, 0.047], [0.067, -0.047], [-0.067, -0.047]]) mesh(ball(), steelM(), dev, [x, y, 0.064], [0, 0, 0], [0.0085, 0.0085, 0.006]);
    mesh(once('smButton', () => new THREE.CylinderGeometry(0.03, 0.033, 0.016, 20).rotateX(H)), rubberRed(), dev, [0, 0.012, 0.08]);
    mesh(ball(), ink(), dev, [0, 0.012, 0.089], [0, 0, 0], [0.009, 0.013, 0.003]);
    mesh(once('smDial', () => new THREE.TorusGeometry(0.013, 0.004, 6, 16)), steelM(), dev, [0.05 * side, -0.034, 0.077]);
    // a bit of tape, where it was mended
    mesh(box('Tape', 0.05, 0.13, 0.076, 0.004), mat('smTape', () => new THREE.MeshStandardMaterial({ color: '#c9c2a8', roughness: 0.9 })), dev, [-0.055 * side, 0, 0.026], [0, 0, 0.35 * side]);
    mesh(once('smNozzle', () => lathe([[0.019, 0], [0.021, 0.01], [0.017, 0.05], [0.011, 0.056], [0.009, 0.045]], 14)), steelM(), dev, [0, -0.07, 0.044], [Math.PI - 0.5, 0, 0]);
    // a little hose from a canister to the box
    mesh(once('smHose' + side, () => tube([V(0.16, 0.02, -0.12), V(0.13, 0.045, -0.04), V(0.075, 0.03, 0.01), V(0.06, 0.0, 0.03)], 0.006, 20, 6)), strapM(), dev, [0, 0, 0], [0, 0, 0], [side, 1, 1]);
    pack(dev);
    // the web it shoots: up and out to his side, as if he is off to swing, with a splat where it sticks
    const shot = new THREE.Group();
    shot.position.set(0, -0.1, 0.066);
    shot.rotation.set(-0.75, 0.6 * side, 0);
    kick.add(shot);
    const strand = mesh(shooterGeo(), silk(), shot);
    strand.castShadow = false;
    strand.userData.loose = true;
    const splat = mesh(once('smSplatG', () => new THREE.PlaneGeometry(1, 1)), splatMat(), shot);
    splat.castShadow = false;
    splat.userData.loose = true;
    shots.push({ g: shot, strand, splat, kick });
  });
  const LEN = 1.45;
  // (the first shot comes after a few seconds: a picture of them shows them, not the web)
  let life = 0;
  return (_t, dt = 1 / 60) => {
    life += dt;
    const t = life - 3;
    shots.forEach((s, i) => {
      // one after the other, every few seconds
      const k = t < 0 ? 4 : (t + i * 2.1) % 4.2;
      const out = Math.min(1, k / 0.12);
      const gone = k > 1.25 ? 1 : k > 0.95 ? (k - 0.95) / 0.3 : 0;
      const len = LEN * out * (1 - gone);
      s.strand.visible = s.splat.visible = len > 0.01;
      s.strand.scale.set(1, 1, Math.max(0.001, len));
      s.splat.position.z = len;
      const open = Math.min(1, Math.max(0, (k - 0.1) / 0.08)) * (1 - gone);
      s.splat.scale.setScalar(0.001 + 0.24 * open);
      s.kick.position.z = 0.168 - 0.012 * Math.max(0, 1 - k / 0.1) * (k < 0.1 ? 1 : 0);
    });
  };
};

/* ================================================================== */
/* Spider-Sense: when it tingles, you can see it                        */
/* ================================================================== */

/** the lines as in a comic: a bright core in an orange edge, to be seen on light and on dark */
const tingleMat = () => mat('smTingle', () => new THREE.MeshBasicMaterial({ color: '#ffe78a', transparent: true, opacity: 1 }));
const tingleGlow = () => mat('smTingleG', () => new THREE.MeshBasicMaterial({ color: '#ff6a21', transparent: true, opacity: 0.85, depthWrite: false }));
/** a glow along the outline of his head: strongest where you look past it */
const auraMat = () =>
  mat(
    'smAura',
    () =>
      new THREE.ShaderMaterial({
        uniforms: { color: { value: new THREE.Color('#ffbd6e') }, strength: { value: 0.5 } },
        vertexShader: 'varying vec3 vN; varying vec3 vV; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform vec3 color; uniform float strength; varying vec3 vN; varying vec3 vV; void main() { float r = 1.0 - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(color, clamp(pow(r, 2.0) * (1.0 - smoothstep(0.72, 1.0, r)) * strength * 1.8, 0.0, 1.0)); }',
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
  );

const spiderSense: AccessoryBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  // the squiggles stand on his head like the rays of a little sun, between and beside his ears
  const spots: [number, number, number][] = [
    [0, 1.3, 0.3],
    [0.66, 1.08, 0.27],
    [-0.66, 1.08, 0.27],
    [1.2, 0.62, 0.25],
    [-1.2, 0.62, 0.25],
    [1.5, 0.12, 0.21],
    [-1.5, 0.12, 0.21],
  ];
  /** a zigzag with sharp corners: straight bits, with many points on them so the curve stays straight */
  const zig = (len: number) => {
    const corners = [V(0, 0, 0)];
    for (let i = 1; i <= 5; i++) corners.push(V((i % 2 ? 1 : -1) * 0.034 * (1 - i / 8), (i / 5.4) * len, 0));
    corners.push(V(0, len, 0));
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < corners.length - 1; i++) for (let k = 0; k < 4; k++) pts.push(corners[i].clone().lerp(corners[i + 1], k / 4));
    pts.push(corners.at(-1)!);
    return pts;
  };
  const lines: { g: THREE.Group; base: THREE.Vector3; out: THREE.Vector3; ph: number }[] = [];
  spots.forEach(([yaw, pitch, len], i) => {
    const out = aim(yaw, pitch);
    const base = headYP(yaw, pitch, 0.11);
    const g = new THREE.Group();
    g.position.copy(base);
    g.quaternion.setFromUnitVectors(V(0, 1, 0), out);
    head.add(g);
    const core = mesh(once('smZig' + len, () => tube(zig(len), 0.014, 96, 6)), tingleMat(), g);
    const halo = mesh(once('smZigG' + len, () => tube(zig(len), 0.024, 96, 6)), tingleGlow(), g);
    for (const m of [core, halo]) {
      m.castShadow = false;
      m.userData.loose = true;
    }
    lines.push({ g, base, out, ph: i * 1.7 });
  });
  const glow = glowSprite('#ffb36b', 1.6, 0.0);
  glow.position.set(0, 1.0, 0.05);
  head.add(glow);
  // and around his head the air hums
  const AURA = V(0.62 * 1.08, 0.62 * 0.94, 0.62 * 0.98).multiplyScalar(1.2);
  const aura = mesh(once('smAuraG', () => new THREE.SphereGeometry(1, 40, 28)), auraMat(), head, [0, 0.42, 0.02], [0, 0, 0], [AURA.x, AURA.y, AURA.z]);
  aura.castShadow = false;
  aura.userData.loose = true;
  const strength = (auraMat() as THREE.ShaderMaterial).uniforms.strength;
  // (the hum only starts after a moment: a picture of it shows the tingles, not a glowing egg)
  let life = 0;
  return (t, dt = 1 / 60) => {
    life += dt;
    const on = Math.min(1, Math.max(0, life - 2.5));
    aura.visible = on > 0;
    // a soft tingle all the time, and every few seconds a big one
    const k = t % 3.4;
    const burst = k < 0.5 ? Math.sin((k / 0.5) * Math.PI) : 0;
    for (const l of lines) {
      const w = 0.5 + 0.5 * Math.sin(t * 9 + l.ph);
      const s = 0.82 + 0.14 * w + 0.35 * burst;
      l.g.scale.set(1 + 0.25 * Math.sin(t * 23 + l.ph), s, 1);
      l.g.position.copy(l.base).addScaledVector(l.out, 0.012 * w + 0.06 * burst);
    }
    tingleMat().opacity = 0.8 + 0.2 * Math.max(Math.sin(t * 13), burst);
    tingleGlow().opacity = 0.6 + 0.4 * burst;
    glow.material.opacity = 0.32 * burst * on;
    // and with the big one, a wave goes out from his head
    const wave = k < 0.6 ? k / 0.6 : 0;
    aura.scale.copy(AURA).multiplyScalar(1 + 0.3 * wave);
    strength.value = (0.4 + 0.08 * Math.sin(t * 5) + (k < 0.6 ? 0.75 * (1 - wave) : 0)) * on;
  };
};

/* ================================================================== */
/* Iron Legs: four golden legs of a spider, out of his back             */
/* ================================================================== */

const goldM = () => mat('smGold', () => new THREE.MeshStandardMaterial({ color: '#e9b450', metalness: 1, roughness: 0.22, envMapIntensity: 1.6 }));
const ironRed = () => mat('smIronRed', () => new THREE.MeshPhysicalMaterial({ color: '#b3111c', metalness: 0.55, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 1.3 }));
const eyeGlow = () => mat('smEyeGlow', () => new THREE.MeshStandardMaterial({ color: '#d9f6ff', emissive: '#7fdcff', emissiveIntensity: 1.8, roughness: 0.25 }));

/** one piece of a leg, along +y: red, with gold at both ends */
function bone(parent: THREE.Object3D, len: number, r: number) {
  const key = `smBone${len}${r}`;
  mesh(once(key, () => lathe(smoothProf([[r * 0.8, 0], [r * 1.1, len * 0.12], [r, len * 0.5], [r * 0.82, len * 0.88], [r * 0.7, len]], 18), 16)), ironRed(), parent);
  mesh(once(key + 'b', () => new THREE.TorusGeometry(r * 1.05, r * 0.26, 6, 18).rotateX(H)), goldM(), parent, [0, len * 0.13, 0]);
  mesh(once(key + 'c', () => new THREE.TorusGeometry(r * 0.86, r * 0.24, 6, 18).rotateX(H)), goldM(), parent, [0, len * 0.86, 0]);
  // a gold line down the top
  mesh(once(key + 'd', () => new THREE.CylinderGeometry(r * 0.2, r * 0.2, len * 0.6, 6)), goldM(), parent, [0, len * 0.5, r * 0.92]);
}

const ironLegs: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.back, parts, [0, 0.08, -0.05], [0.12, 0, 0]);
  // the pack they come out of
  const pack0 = new THREE.Group();
  g.add(pack0);
  mesh(once('smHub', () => lathe(smoothProf([[0.001, -0.07], [0.12, -0.065], [0.155, -0.03], [0.15, 0.02], [0.1, 0.055], [0.001, 0.06]], 16), 36).rotateX(-H)), ironRed(), pack0, [0, 0, -0.03]);
  mesh(once('smHubRim', () => new THREE.TorusGeometry(0.146, 0.014, 8, 40)), goldM(), pack0, [0, 0, -0.04]);
  // a golden spider on it
  const shapes = chestSpider().map((pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));
  mesh(once('smHubSpider', () => new THREE.ExtrudeGeometry(shapes, { depth: 0.012, bevelEnabled: false, curveSegments: 4 }).scale(0.42, 0.42, 1)), goldM(), pack0, [0, 0.0, -0.1], [0, Math.PI, 0]);
  for (const s of [1, -1]) for (const y of [0.06, -0.06]) mesh(ball(), goldM(), pack0, [0.115 * s, y, -0.05], [0, 0, 0], [0.032, 0.032, 0.032]);
  pack(pack0);
  // four legs: two go up and over, two go out to the sides
  const joints: { j: THREE.Group[]; rest: number[][]; ph: number }[] = [];
  for (const s of [1, -1] as const)
    for (const k of [0, 1]) {
      const rest = k === 0 ? [[-0.15, 0, -s * 0.32], [0.1, 0, -s * 0.95], [0, 0, -s * 1.15]] : [[-0.3, 0, -s * 1.2], [0, 0, -s * 0.75], [0, 0, -s * 0.95]];
      const j0 = new THREE.Group();
      j0.position.set(0.115 * s, k === 0 ? 0.06 : -0.06, -0.05);
      g.add(j0);
      bone(j0, 0.36, 0.03);
      const j1 = new THREE.Group();
      j1.position.y = 0.36;
      j0.add(j1);
      mesh(ball(), goldM(), j1, [0, 0, 0], [0, 0, 0], [0.036, 0.036, 0.036]);
      bone(j1, 0.4, 0.026);
      const j2 = new THREE.Group();
      j2.position.y = 0.4;
      j1.add(j2);
      mesh(ball(), goldM(), j2, [0, 0, 0], [0, 0, 0], [0.03, 0.03, 0.03]);
      bone(j2, 0.24, 0.021);
      // a sharp golden tip
      mesh(once('smClaw', () => lathe([[0.017, 0], [0.019, 0.02], [0.013, 0.09], [0.001, 0.17]], 12)), goldM(), j2, [0, 0.24, 0]);
      for (const j of [j0, j1, j2]) pack(j);
      joints.push({ j: [j0, j1, j2], rest, ph: s * 0.9 + k * 2.3 });
    }
  return (t) => {
    for (const { j, rest, ph } of joints)
      j.forEach((o, i) => {
        const [x, y, z] = rest[i];
        // they never stand quite still, and now and then one taps
        const tap = Math.max(0, Math.sin(t * 0.9 + ph)) ** 8 * 0.35;
        o.rotation.set(x + Math.sin(t * 1.4 + ph + i) * 0.05, y + Math.sin(t * 0.8 + ph) * 0.06, z + Math.sin(t * 1.1 + ph + i * 0.7) * 0.07 + (i === 2 ? tap * Math.sign(z) : 0));
      });
  };
};

/* ================================================================== */
/* Spider-Drone: the emblem from his chest, flying on a thread of web   */
/* ================================================================== */

const droneTop = () =>
  mat('smDroneTop', () => {
    const map = make('smDroneT', 256, (g, s) => {
      g.fillStyle = RED;
      g.fillRect(0, 0, s, s);
      const c = s / 2;
      g.translate(c, c);
      g.scale(s * 1.35, -s * 1.35);
      g.translate(0, -0.015);
      for (const shape of chestSpider()) {
        g.fillStyle = INK;
        g.fill(path(shape, true));
      }
    });
    return new THREE.MeshPhysicalMaterial({ map, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 });
  });
const propMat = () => mat('smProp', () => new THREE.MeshBasicMaterial({ color: '#dfe9ff', transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }));
const ledMat = () => mat('smLed', () => new THREE.MeshStandardMaterial({ color: '#ff4050', emissive: '#ff2030', emissiveIntensity: 2.4 }));

const spiderDrone: AccessoryBuilder = (cat, parts) => {
  const spot = group(cat.root, parts);
  const drone = new THREE.Group();
  drone.scale.setScalar(1.4);
  spot.add(drone);
  // its body: a red shell with the black spider, a dark belly, an eye in front
  const body = new THREE.Group();
  drone.add(body);
  mesh(once('smDroneShell', () => {
    const g = new THREE.SphereGeometry(1, 32, 14, 0, TAU, 0, H);
    const uv = g.getAttribute('uv');
    const pos = g.getAttribute('position');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + pos.getX(i) * 0.5, 0.5 + pos.getZ(i) * 0.5);
    return g.scale(0.11, 0.045, 0.13);
  }), droneTop(), body);
  mesh(once('smDroneBelly', () => new THREE.SphereGeometry(1, 28, 10, 0, TAU, H, H).scale(0.11, 0.035, 0.13)), ink(), body);
  mesh(once('smDroneRim', () => new THREE.TorusGeometry(1, 0.08, 6, 40).rotateX(H).scale(0.11, 0.11, 0.13)), gunM(), body);
  mesh(ball(), eyeGlow(), body, [0, 0.004, 0.125], [0, 0, 0], [0.026, 0.02, 0.014]);
  mesh(once('smDroneEyeRim', () => new THREE.TorusGeometry(0.027, 0.006, 6, 18)), ink(), body, [0, 0.004, 0.128]);
  // eight little legs, folded under it
  for (const s of [1, -1])
    for (let i = 0; i < 4; i++) {
      const a = 0.55 - i * 0.38;
      const o = V(Math.sin(a + 0.9) * s, 0, Math.cos(a + 0.9));
      const pts = [o.clone().multiplyScalar(0.07).add(V(0, -0.02, 0)), o.clone().multiplyScalar(0.12).add(V(0, -0.035, 0)), o.clone().multiplyScalar(0.13).add(V(0, -0.075, 0))];
      mesh(once(`smDroneLeg${s}${i}`, () => tube(pts, 0.0055, 10, 5)), ink(), body);
    }
  // four arms with propellers
  const props: THREE.Group[] = [];
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    mesh(once('smArm', () => new THREE.CylinderGeometry(0.009, 0.011, 0.13, 8).rotateZ(H)), gunM(), body, [x * 0.1, 0.01, z * 0.1], [0, Math.atan2(z, x) * -1, 0]);
    mesh(once('smMotor', () => new THREE.CylinderGeometry(0.02, 0.022, 0.03, 14)), ink(), body, [x * 0.15, 0.02, z * 0.15]);
    const p = new THREE.Group();
    p.position.set(x * 0.15, 0.042, z * 0.15);
    drone.add(p);
    const blur = mesh(once('smBlur', () => new THREE.CircleGeometry(0.075, 28).rotateX(-H)), propMat(), p);
    blur.castShadow = false;
    blur.userData.loose = true;
    mesh(once('smBlade', () => new THREE.BoxGeometry(0.15, 0.004, 0.016)), gunM(), p);
    props.push(p);
  }
  const led = mesh(ball(), ledMat(), drone, [0, 0.05, -0.1], [0, 0, 0], [0.012, 0.012, 0.012]);
  led.userData.loose = true;
  pack(body);
  // the thread of web from the tip of his tail
  const thread = mesh(once('smThread', () => new THREE.CylinderGeometry(0.004, 0.004, 1, 4).translate(0, 0.5, 0)), silk(), spot);
  thread.castShadow = false;
  const tip = new THREE.Vector3();
  const at = new THREE.Vector3();
  const up = V(0, 1, 0);
  let ready = false;
  return (t, dt = 1 / 60) => {
    cat.anchors.tailTip.getWorldPosition(tip);
    cat.root.worldToLocal(tip);
    // it hovers above and behind the tip of his tail, and goes round it slowly
    const a = t * 0.45;
    const want = V(tip.x + Math.sin(a) * 0.22, Math.max(tip.y + 0.34, 0.75) + Math.sin(t * 1.7) * 0.03, tip.z - 0.05 + Math.cos(a) * 0.12);
    if (!ready) at.copy(want);
    at.lerp(want, Math.min(1, dt * 3));
    ready = true;
    drone.position.copy(at);
    drone.rotation.set(Math.sin(t * 1.3) * 0.12, Math.sin(t * 0.5) * 0.6, Math.cos(t * 1.1) * 0.12);
    for (const p of props) p.rotation.y += dt * 40;
    led.visible = t % 1.2 < 0.15;
    // the thread: from his tail up to the belly of the drone
    const from = tip;
    const to = at.clone().add(V(0, -0.06, 0));
    const len = from.distanceTo(to);
    thread.position.copy(from);
    thread.quaternion.setFromUnitVectors(up, to.sub(from).normalize());
    thread.scale.set(1, Math.max(0.001, len), 1);
  };
};

export const SPIDER_SKINS: Partial<Record<SkinId, SkinBuilder>> = { spiderMan };
export const SPIDER_WEAR: Partial<Record<AccessoryId, AccessoryBuilder>> = { spideyMask, webShooters, spiderSense, ironLegs, spiderDrone };
