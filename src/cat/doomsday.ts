/**
 * The Doomsday season: three big outfits (Crimson Hex, Panther Princess and
 * Dr. Duddley) and the eight accessories of the pass. Same rules as skins.ts:
 * everything clips onto the cat's anchors, so it shows up in every screen.
 */
import * as THREE from 'three';
import type { AccessoryId, SkinId } from '../config/cosmetics';
import type { Cat } from './CatRig';
import {
  HEAD_MID,
  bodyShell,
  drape,
  embers,
  eyeSpace,
  faceOut,
  glowSprite,
  gold,
  headAt,
  headPlate,
  headYP,
  lit,
  mesh,
  once,
  onHead,
  pack,
  pawCrest,
  quill,
  shade,
  slab,
  tube,
} from './parts';
import { addRim } from '../three/builder';
import { hexLeatherTexture, pantherGlowTexture, pantherSuitTexture, runeTexture, steelTexture, visorTexture, weaveTexture } from './textures';

type Update = ((t: number, dt: number) => void) | undefined;
type SkinBuilder = (cat: Cat, parts: THREE.Object3D[]) => Update;
type AccessoryBuilder = (cat: Cat, parts: THREE.Object3D[]) => Update;

const H = Math.PI / 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* ---------------- materials ---------------- */

const mats = new Map<string, THREE.Material>();
/** made once: outfits are put on and taken off all the time */
function mat<T extends THREE.Material>(key: string, build: () => T): T {
  let m = mats.get(key) as T | undefined;
  if (!m) mats.set(key, (m = build()));
  return m;
}
const steel = () => mat('steel', () => new THREE.MeshStandardMaterial({ map: steelTexture(), color: '#c2ccd5', metalness: 0.74, roughness: 0.4, envMapIntensity: 1.5 }));
const darkSteel = () => mat('darkSteel', () => new THREE.MeshStandardMaterial({ map: steelTexture(), color: '#77828f', metalness: 0.7, roughness: 0.42, envMapIntensity: 1.2 }));
const soot = () => mat('soot', () => new THREE.MeshStandardMaterial({ color: '#0c0f12', roughness: 0.9 }));
const silver = () => mat('silver', () => new THREE.MeshStandardMaterial({ color: '#eef0fb', metalness: 0.75, roughness: 0.22, envMapIntensity: 1.6 }));
const oldGold = () => mat('oldGold', () => new THREE.MeshStandardMaterial({ color: '#a8741f', metalness: 0.85, roughness: 0.4 }));
const greenWeave = () => weaveTexture('#187a41', '#3fae69', '#0a4a26');
/** the two greens; the folded one takes its shadows from the shape (see `shade`) */
const green = () => mat('green', () => new THREE.MeshStandardMaterial({ map: greenWeave(), roughness: 0.86, side: THREE.DoubleSide }));
const greenFold = () => mat('greenFold', () => new THREE.MeshStandardMaterial({ map: greenWeave(), roughness: 0.86, side: THREE.DoubleSide, vertexColors: true }));
const deepGreen = () => mat('deepGreen', () => new THREE.MeshStandardMaterial({ map: weaveTexture('#0f4a28', '#23774a', '#062b15'), roughness: 0.92, side: THREE.DoubleSide }));
const leather = () => mat('leather', () => new THREE.MeshStandardMaterial({ map: weaveTexture('#5b3a22', '#80563a', '#36200f'), roughness: 0.6 }));

const centred = (key: string, tex: () => THREE.Texture) => {
  // a lathe starts at the front: shift the drawing so that its middle lands there
  const t = tex().clone();
  t.wrapS = THREE.RepeatWrapping;
  t.offset.x = 0.5;
  t.needsUpdate = true;
  t.name = key;
  return t;
};

/* ---------------- clothes shared by the three ---------------- */

/** covers for the thighs and hind paws, so an outfit does not stop halfway */
function hindParts(cat: Cat, parts: THREE.Object3D[], thigh: THREE.Material | null, paw: THREE.Material | null) {
  const ball = once('hind', () => new THREE.SphereGeometry(1, 26, 18));
  if (thigh) for (const h of [cat.haunchL, cat.haunchR]) parts.push(mesh(ball, thigh, h, [0, 0.02, 0], [0, 0, 0], [1.085, 1.07, 1.05]));
  if (paw) for (const p of [cat.pawBL, cat.pawBR]) parts.push(mesh(ball, paw, p, [0, 0.06, 0.02], [0, 0, 0], [1.13, 1.08, 1.08]));
}

/** both front legs: `dress` fills a group in the space of one leg (y down to the paw) */
function frontLegs(cat: Cat, parts: THREE.Object3D[], dress: (g: THREE.Group, side: 1 | -1) => void) {
  for (const [a, side] of [[cat.anchors.legFL, 1], [cat.anchors.legFR, -1]] as const) {
    const g = new THREE.Group();
    dress(g, side);
    pack(g);
    a.add(g);
    parts.push(g);
  }
}

/** a cuff around a front leg: radii and heights from top to bottom */
const cuff = (key: string, prof: [number, number][], seg = 22) => once(key, () => new THREE.LatheGeometry([...prof].reverse().map(([r, y]) => new THREE.Vector2(r, y)), seg));

/** loose cloth around the neck, lying in soft rolls */
const rollGeo = (R: number, r: number) =>
  once(`roll${R}-${r}`, () => {
    const g = new THREE.TorusGeometry(R, r, 16, 96);
    const p = g.getAttribute('position');
    const light: number[] = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const a = Math.atan2(y, x);
      const d = Math.hypot(x, y) - R;
      const b = Math.atan2(z, d);
      const w = Math.sin(a * 5 + b * 2);
      const k = 1 + 0.2 * w + 0.08 * Math.sin(a * 9 - b * 2 + 1);
      const rr = R + d * k;
      p.setXYZ(i, Math.cos(a) * rr, Math.sin(a) * rr, z * k * 0.86);
      light.push(0.76 + 0.3 * w);
    }
    g.computeVertexNormals();
    return shade(g, (_p, i) => light[i]);
  });

/** a round golden clasp with a paw on it, facing +z */
function clasp(parent: THREE.Object3D, p: [number, number, number], r: [number, number, number], size = 0.12) {
  const g = new THREE.Group();
  g.position.set(...p);
  g.rotation.set(...r);
  g.scale.setScalar(size);
  const disc = once('clasp', () => {
    const l = new THREE.LatheGeometry([[0.001, 0.16], [0.7, 0.16], [0.76, 0.24], [0.92, 0.24], [1, 0.12], [1, -0.1], [0.001, -0.1]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 36);
    return l.rotateX(H);
  });
  mesh(disc, gold(), g);
  const crest = new THREE.Group();
  pawCrest(crest, oldGold(), 0.95, 0.18);
  g.add(pack(crest));
  parent.add(g);
  return g;
}

/** a hanging chain of real links */
function chain(parent: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, sag: number, n: number, r = 0.026) {
  chainAlong(parent, new THREE.QuadraticBezierCurve3(a, a.clone().add(b).multiplyScalar(0.5).add(V(0, -sag * 2, 0.02)), b), n, r);
}
function chainAlong(parent: THREE.Object3D, c: THREE.Curve<THREE.Vector3>, n: number, r: number) {
  const link = once('link' + r, () => new THREE.TorusGeometry(r, r * 0.3, 6, 12).scale(1.35, 1, 1));
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const p = c.getPoint(u);
    const d = c.getTangent(u);
    // the links follow the line; every other one is turned a quarter
    const m = mesh(link, gold(), parent, [p.x, p.y, p.z]);
    m.quaternion.setFromUnitVectors(V(1, 0, 0), d).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), i % 2 ? H * 0.8 : 0.2));
  }
}

/** a drawing of light on the floor below the cat */
function floorLight(cat: Cat, parts: THREE.Object3D[], tex: THREE.Texture, color: string, size: number) {
  const m = new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m);
  p.rotation.x = -H;
  p.position.y = 0.022;
  p.renderOrder = 2;
  cat.root.add(p);
  parts.push(p);
  return p;
}

/* ================================================================== */
/* Dr. Duddley                                                          */
/* ================================================================== */

/** is this spot of the face covered by an eye? */
function inEye(yaw: number, pitch: number, off: number, r: number) {
  const p = headYP(yaw, pitch, off);
  const s = p.x >= 0 ? 1 : -1;
  const x = p.x - 0.255 * s;
  const z = p.z - 0.455;
  const c = Math.cos(0.2 * s);
  const n = Math.sin(0.2 * s);
  return Math.hypot(x * c - z * n, p.y - 0.465) < r;
}

/** the opening of the hood: how far from straight ahead it starts, all around the face */
const hoodEdge = (a: number) => {
  const up = Math.max(0, Math.sin(a));
  const down = Math.max(0, -Math.sin(a));
  return 1.2 - 0.27 * up ** 1.6 + 0.2 * down ** 1.5;
};
/** the cloth is gathered at the edge and at the neck: folds run from there and fade over the crown */
const hoodFold = (a: number, v: number) => Math.sin(a * 9 + v * 3) * Math.min(1, v * 6) * Math.max(0, 1 - v * 1.25) * (0.55 + 0.45 * Math.cos(2 * a + Math.PI));
/** direction of a spot on the hood: a = around the face, b = away from straight ahead */
const hoodDir = (a: number, b: number) => V(Math.cos(a) * Math.sin(b), Math.sin(a) * Math.sin(b), Math.cos(b));

const hoodGeo = () =>
  once('hood', () => {
    const g = slab(
      84,
      26,
      (u, v, side) => {
        const a = u * Math.PI * 2 - H;
        const e = hoodEdge(a);
        const b = e + (Math.PI - e) * v;
        const d = hoodDir(a, b);
        // loose at the sides, a soft point at the back of the head
        const low = Math.max(0, -d.y);
        const fold = 0.034 * hoodFold(a, v);
        const tip = 0.24 * Math.exp(-((d.y - 0.62) ** 2 * 9 + d.x ** 2 * 14)) * Math.max(0, -d.z);
        const off = 0.075 + 0.05 * Math.sin(Math.min(1, v * 2.2) * Math.PI) + 0.1 * low * (1 - v * 0.4) + fold + tip;
        return headAt(d, side ? off : off - 0.03);
      },
    );
    const d = new THREE.Vector3();
    return shade(g, (p) => {
      d.copy(p).sub(HEAD_MID).normalize();
      const a = Math.atan2(d.y, d.x);
      const e = hoodEdge(a);
      const v = Math.max(0, (Math.acos(d.z) - e) / (Math.PI - e));
      return 0.86 + 0.75 * hoodFold(a, v) - 0.12 * Math.max(0, -d.y);
    });
  });

const hoodHem = () =>
  once('hoodHem', () => {
    const pts = Array.from({ length: 60 }, (_, i) => {
      const a = (i / 60) * Math.PI * 2 - H;
      const d = hoodDir(a, hoodEdge(a));
      return headAt(d, 0.066 + 0.1 * Math.max(0, -d.y));
    });
    return tube(pts, 0.04, 140, 10, true);
  });

const maskGeo = () =>
  once('mask', () =>
    headPlate({
      yaw: [-1.32, 1.32],
      lo: (y) => -1.18 + 0.3 * (y / 1.32) ** 2,
      hi: () => 1.0,
      off: () => 0.034,
      thick: 0.03,
      nu: 96,
      nv: 60,
      skip: (y, p) => p > -0.35 && p < 0.72 && Math.abs(y) > 0.06 && Math.abs(y) < 1.12 && inEye(y, p, 0.034, 0.2),
    }),
  );

/** the frown: a plate that hangs over the top of the eye, low at the nose */
const browGeo = (s: 1 | -1) =>
  once('brow' + s, () => {
    const R = 0.244;
    return slab(24, 8, (u, v, side) => {
      const x = (u * 2 - 1) * 0.236;
      const out = x * s; // + = away from the nose
      const lo = 0.105 + out * 0.36;
      const top = Math.max(0.062, Math.sqrt(Math.max(0.0004, R * R - x * x)) * 0.985);
      const y = Math.min(top - 0.004, lo) + (top - Math.min(top - 0.004, lo)) * v;
      const r = side ? R + 0.02 * (1 - v) + 0.004 : R - 0.01;
      const z = Math.sqrt(Math.max(0.0001, r * r - x * x - y * y * 0.9));
      return V(x, y, z);
    });
  });

function doctorMask(head: THREE.Group) {
  const st = steel();
  const dk = darkSteel();
  mesh(maskGeo(), st, head);
  for (const s of [1, -1] as const) {
    const e = eyeSpace(head, s);
    mesh(once('rim', () => new THREE.TorusGeometry(0.196, 0.022, 12, 48)), st, e, [0, 0, 0.128]);
    mesh(once('rimIn', () => new THREE.CylinderGeometry(0.196, 0.206, 0.13, 40, 1, true).rotateX(H)), dk, e, [0, 0, 0.066]);
    // a sloping collar behind the ring: the eyelids stay inside the armour
    mesh(once('rimOut', () => new THREE.CylinderGeometry(0.212, 0.268, 0.12, 48, 1, true).rotateX(H)), st, e, [0, 0, 0.06]);
    mesh(browGeo(s), st, e);
    pack(e);
  }
  const rivet = once('rivet', () => new THREE.SphereGeometry(0.0165, 10, 8));
  const bolt = (yaw: number, pitch: number) => {
    const m = mesh(rivet, st, head);
    faceOut(m, yaw, pitch, 0.037);
    m.scale.set(1, 1, 0.7);
  };
  for (const s of [1, -1]) {
    for (const [y, p] of [[0.18, 0.76], [0.44, 0.8], [0.7, 0.8], [1.12, 0.05], [1.08, -0.2], [0.94, -0.42], [0.72, -0.6], [0.46, -0.78]] as const) bolt(y * s, p);
    // the seam from the eye down to the jaw
    const seam = Array.from({ length: 9 }, (_, i) => headYP((0.6 - 0.02 * i - 0.0035 * i * i) * s, -0.27 - i * 0.075, 0.036));
    mesh(once('seam' + s, () => tube(seam, 0.0085, 24, 6)), soot(), head);
  }
  // ridge between the eyes, up over the forehead
  mesh(
    once('ridge', () =>
      headPlate({
        yaw: [-0.12, 0.12],
        lo: () => -0.02,
        hi: () => 0.98,
        off: (y, p) => 0.036 + 0.036 * (1 - (Math.abs(y) / 0.12) ** 1.6) * (1 - 0.6 * Math.max(0, p - 0.5)),
        thick: 0.03,
        nu: 8,
        nv: 22,
      }),
    ),
    st,
    head,
  );
  // nose piece: a small shield with two breathing slits
  const nose = new THREE.Shape();
  nose.moveTo(0, -0.075);
  nose.quadraticCurveTo(0.03, -0.062, 0.088, 0.012);
  nose.quadraticCurveTo(0.09, 0.06, 0.05, 0.068);
  nose.lineTo(-0.05, 0.068);
  nose.quadraticCurveTo(-0.09, 0.06, -0.088, 0.012);
  nose.quadraticCurveTo(-0.03, -0.062, 0, -0.075);
  mesh(once('noseP', () => new THREE.ExtrudeGeometry(nose, { depth: 0.04, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.024, bevelSegments: 4, curveSegments: 8 })), st, head, [0, 0.312, 0.625], [-0.12, 0, 0]);
  for (const s of [1, -1]) mesh(once('nostril', () => new THREE.CapsuleGeometry(0.009, 0.026, 3, 8)), soot(), head, [0.036 * s, 0.292, 0.693], [-0.1, 0, 0.5 * s]);
  // the mouth: a darker plate with upright bars
  mesh(
    once('mouthFrame', () => headPlate({ yaw: [-0.5, 0.5], lo: (y) => -0.72 + 0.13 * Math.abs(y / 0.5) ** 2, hi: (y) => -0.4 - 0.09 * Math.abs(y / 0.5) ** 2, off: () => 0.042, thick: 0.02, nu: 30, nv: 8 })),
    dk,
    head,
  );
  const slot = once('slot', () => new THREE.CapsuleGeometry(0.0155, 0.075, 4, 10).scale(1, 1, 0.55));
  for (let i = -3; i <= 3; i++) {
    const m = mesh(slot, soot(), head);
    faceOut(m, i * 0.128, -0.555 + 0.008 * i * i * 0.5, 0.044);
    m.scale.y = 1 - Math.abs(i) * 0.09;
  }
}

const drDuddley: SkinBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  doctorMask(head);
  mesh(hoodGeo(), greenFold(), head);
  mesh(hoodHem(), green(), head);
  pack(head);

  // cloak, lying in folds on the floor behind him
  const cloak = new THREE.Group();
  cloak.position.set(0, 0, -0.02);
  cat.anchors.neck.add(cloak);
  parts.push(cloak);
  const d = drape({ arc: 4.2, path: [[0.34, 0.02], [0.56, -0.14], [0.78, -0.42], [0.88, -0.7], [1.02, -0.88], [1.24, -0.925]], folds: 10, amp: 0.085 });
  mesh(d.geo, greenFold(), cloak);
  mesh(tube(d.hem, 0.017, 150, 6), gold(), cloak);
  for (const e of [d.left, d.right]) mesh(tube(e, 0.021, 40, 6), gold(), cloak);
  pack(cloak);

  // cowl, clasps and chain
  const neck = new THREE.Group();
  neck.position.set(0, -0.02, 0);
  cat.anchors.neck.add(neck);
  parts.push(neck);
  mesh(rollGeo(0.42, 0.13), greenFold(), neck, [0, -0.02, 0.0], [H + 0.2, 0, 0], [1.06, 1, 1]);
  const c1 = V(0.3, -0.2, 0.455);
  const c2 = V(-0.3, -0.2, 0.455);
  chain(neck, c1, c2, 0.07, 11);
  pack(neck);
  clasp(neck, [0.32, -0.17, 0.44], [-0.12, 0.55, 0]);
  clasp(neck, [-0.32, -0.17, 0.44], [-0.12, -0.55, 0]);

  // tunic, belt and a short pleated skirt
  const body = new THREE.Group();
  cat.anchors.body.add(body);
  parts.push(body);
  parts.push(bodyShell(cat, deepGreen(), 0.05, 0.97));
  const skirt = once('skirt', () => {
    const g = new THREE.LatheGeometry([[0.72, 0.01], [0.765, 0.1], [0.745, 0.22], [0.715, 0.33]].map(([r, y]) => new THREE.Vector2(r, y)), 96);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getX(i), p.getZ(i));
      const k = 1 + 0.03 * Math.cos(a * 24) * (1 - p.getY(i) / 0.36);
      p.setX(i, p.getX(i) * k);
      p.setZ(i, p.getZ(i) * k);
    }
    g.computeVertexNormals();
    return g;
  });
  mesh(skirt, green(), body);
  mesh(once('belt', () => new THREE.LatheGeometry([[0.7, 0.3], [0.755, 0.315], [0.755, 0.425], [0.69, 0.44]].map(([r, y]) => new THREE.Vector2(r, y)), 60)), leather(), body);
  for (const y of [0.315, 0.425]) mesh(once('beltEdge', () => new THREE.TorusGeometry(0.752, 0.012, 6, 60)), gold(), body, [0, y, 0], [H, 0, 0]);
  pack(body);
  clasp(body, [0, 0.37, 0.765], [0.02, 0, 0], 0.115);

  // plated gauntlets over the front paws
  frontLegs(cat, parts, (g) => {
    mesh(cuff('drSleeve', [[0.12, 0.02], [0.17, -0.1], [0.165, -0.3]]), green(), g);
    mesh(cuff('drFlare', [[0.13, -0.24], [0.2, -0.235], [0.2, -0.25], [0.158, -0.36], [0.14, -0.36]]), steel(), g);
    const band = cuff('drBand', [[0.12, 0.012], [0.15, 0.012], [0.158, 0], [0.15, -0.085], [0.13, -0.09]]);
    for (let i = 0; i < 3; i++) mesh(band, i % 2 ? darkSteel() : steel(), g, [0, -0.355 - i * 0.082, 0]);
    const paw = once('drPaw', () => new THREE.SphereGeometry(0.142, 24, 16));
    mesh(paw, steel(), g, [0, -0.71, 0.05], [0, 0, 0], [1.02, 0.74, 1.27]);
    for (const x of [-0.07, 0, 0.07]) mesh(once('drToe', () => new THREE.SphereGeometry(0.05, 14, 10)), darkSteel(), g, [x, -0.725, 0.205 - Math.abs(x) * 0.35], [0, 0, 0], [0.82, 0.95, 1]);
    for (const s of [1, -1]) mesh(once('drStud', () => new THREE.SphereGeometry(0.018, 8, 6)), gold(), g, [0.09 * s, -0.27, 0.165]);
  });
  hindParts(cat, parts, green(), darkSteel());

  // the spell he is always working on
  const rune = floorLight(cat, parts, runeTexture(), '#3dff8f', 2.95);
  const rm = rune.material as THREE.MeshBasicMaterial;
  const glow = glowSprite('#1fd862', 3.4, 0.24);
  glow.position.set(0, 0.95, -0.75);
  glow.renderOrder = -1;
  cat.root.add(glow);
  parts.push(glow);
  const rise = embers(cat.root, parts, { color: '#1fd862', hot: '#eaffc8', n: 34, radius: 1.15, height: 2.3, size: 0.042, speed: 0.22, swirl: 0.8 });
  return (t) => {
    cloak.rotation.x = Math.sin(t * 1.2) * 0.02;
    cloak.rotation.z = Math.sin(t * 0.85) * 0.014;
    rune.rotation.z = t * 0.16;
    rm.opacity = 0.8 + Math.sin(t * 2.1) * 0.15;
    glow.material.opacity = 0.22 + Math.sin(t * 2.1) * 0.06;
    rise(t);
  };
};

/* ================================================================== */
/* Crimson Hex                                                          */
/* ================================================================== */

const crimson = () => mat('crimson', () => new THREE.MeshPhysicalMaterial({ color: '#b3122f', metalness: 0.35, roughness: 0.3, clearcoat: 0.8, emissive: '#5a0012', emissiveIntensity: 0.5 }));
const hexGlow = () => mat('hexGlow', () => new THREE.MeshBasicMaterial({ color: '#ff2140', transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide }));
const wineWeave = () => weaveTexture('#8a0c25', '#bd2440', '#4a0412');
const wine = () => mat('wine', () => new THREE.MeshStandardMaterial({ map: wineWeave(), roughness: 0.72, side: THREE.DoubleSide }));
const wineFold = () => mat('wineFold', () => new THREE.MeshStandardMaterial({ map: wineWeave(), roughness: 0.72, side: THREE.DoubleSide, vertexColors: true }));
const wineDark = () => mat('wineDark', () => new THREE.MeshStandardMaterial({ map: weaveTexture('#3a0512', '#64142a', '#1c0108'), roughness: 0.7, side: THREE.DoubleSide }));

/** upper edge of the witch's crown: two tall points and a small one in the middle */
const crownTop = (y: number) => {
  const a = Math.abs(y);
  const peak = 0.44 * Math.max(0, 1 - Math.abs(a - 0.46) / 0.2) ** 0.85;
  const mid = 0.17 * Math.max(0, 1 - a / 0.17);
  return 0.86 - 0.2 * Math.min(1, a / 1.25) ** 2 + peak + mid;
};
const crownLow = (y: number) => {
  const a = Math.abs(y);
  // dips between the eyes, arches over them and runs down the temples
  const dip = 0.36 * Math.max(0, 1 - a / 0.24) ** 1.3;
  const side = 0.95 * Math.max(0, a - 1.02) ** 1.1;
  return 0.71 - dip - side;
};

const crimsonHex: SkinBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  mesh(
    once('hexCrown', () =>
      headPlate({
        yaw: [-1.42, 1.42],
        lo: crownLow,
        hi: (y) => Math.max(crownLow(y) + 0.1, crownTop(y)),
        // the points stand up instead of following the skull
        off: (_y, p) => 0.05 + Math.max(0, p - 0.82) * 0.5,
        thick: 0.028,
        nu: 150,
        nv: 14,
      }),
    ),
    crimson(),
    head,
  );
  // golden outline along both edges
  const line = (f: (y: number) => number, extra: number) =>
    tube(Array.from({ length: 121 }, (_, i) => -1.42 + (2.84 * i) / 120).map((y) => headYP(y, f(y), 0.052 + Math.max(0, f(y) - 0.82) * 0.5 + extra)), 0.0105, 240, 6);
  mesh(once('hexLo', () => line(crownLow, 0)), gold(), head);
  mesh(once('hexHi', () => line((y) => Math.max(crownLow(y) + 0.1, crownTop(y)), 0)), gold(), head);
  const stone = lit('#ff3550', 1.1);
  const jewel = mesh(once('hexStone', () => new THREE.OctahedronGeometry(0.052, 0)), stone, head);
  faceOut(jewel, 0, 0.66, 0.066);
  jewel.scale.set(0.8, 1.45, 0.6);
  for (const s of [1, -1]) {
    const j = mesh(once('hexStone2', () => new THREE.OctahedronGeometry(0.03, 0)), stone, head);
    faceOut(j, 0.46 * s, 0.94, 0.12);
    j.scale.set(0.8, 1.5, 0.6);
  }
  pack(head);

  // corset
  const lea = mat('hexLeather', () => new THREE.MeshStandardMaterial({ map: centred('hexLeather', hexLeatherTexture), roughness: 0.42, metalness: 0.12, side: THREE.DoubleSide }));
  parts.push(bodyShell(cat, lea, 0.045, 0.95));
  const body = new THREE.Group();
  cat.anchors.body.add(body);
  parts.push(body);
  mesh(once('hexBelt', () => new THREE.LatheGeometry([[0.66, 0.33], [0.725, 0.345], [0.725, 0.41], [0.65, 0.425]].map(([r, y]) => new THREE.Vector2(r, y)), 60)), wineDark(), body);
  for (const y of [0.342, 0.413]) mesh(once('hexBeltE', () => new THREE.TorusGeometry(0.722, 0.011, 6, 60)), gold(), body, [0, y, 0], [H, 0, 0]);
  mesh(once('hexBuckle', () => new THREE.CylinderGeometry(0.1, 0.1, 0.04, 6).rotateX(H)), gold(), body, [0, 0.378, 0.73]);
  mesh(once('hexBuckleS', () => new THREE.OctahedronGeometry(0.062, 0).scale(1, 1.2, 0.55)), stone, body, [0, 0.378, 0.752]);
  pack(body);

  // cape with a ragged hem and a high collar
  const cloak = new THREE.Group();
  cloak.position.set(0, 0, -0.02);
  cat.anchors.neck.add(cloak);
  parts.push(cloak);
  const d = drape({ arc: 3.75, path: [[0.36, -0.02], [0.52, -0.2], [0.72, -0.5], [0.88, -0.74], [1.06, -0.88], [1.22, -0.915]], folds: 8, amp: 0.07, dag: 9 });
  mesh(d.geo, wineFold(), cloak);
  mesh(tube(d.hem, 0.014, 220, 6), crimson(), cloak);
  for (const e of [d.left, d.right]) mesh(tube(e, 0.019, 40, 6), gold(), cloak);
  const collar = once('hexCollar', () =>
    slab(44, 8, (u, v, side) => {
      const a = (u - 0.5) * 4.3;
      const k = Math.abs(u - 0.5) * 2;
      // tall wings at the sides, a little lower behind the head
      const h = 0.3 + 0.2 * k ** 1.5 - 0.42 * Math.max(0, k - 0.86) * 3.4;
      const r = 0.42 + 0.33 * v ** 0.9 + (side ? 0.012 : -0.012);
      return V(Math.sin(a) * r * 1.04, -0.06 + v * h, -Math.cos(a) * r + 0.03);
    }),
  );
  mesh(collar, wine(), cloak);
  pack(cloak);
  const brooch = mesh(once('hexBrooch', () => new THREE.OctahedronGeometry(0.075, 0).scale(0.9, 1.25, 0.6)), stone, cat.anchors.neck, [0, -0.17, 0.5]);
  parts.push(brooch, mesh(once('hexBroochR', () => new THREE.TorusGeometry(0.092, 0.017, 8, 6)), gold(), cat.anchors.neck, [0, -0.17, 0.49], [0, 0, H], [1.15, 0.95, 1]));

  // long gloves
  frontLegs(cat, parts, (g) => {
    mesh(cuff('hexSleeve', [[0.1, 0.02], [0.14, -0.08], [0.138, -0.62], [0.12, -0.66]]), wineDark(), g);
    // laced up the front
    for (let i = 0; i < 5; i++) for (const k of [1, -1]) mesh(once('hexLace', () => new THREE.CapsuleGeometry(0.0085, 0.09, 3, 6)), crimson(), g, [0, -0.29 - i * 0.062, 0.141], [0, 0, 0.95 * k]);
    mesh(cuff('hexCuff', [[0.13, -0.14], [0.172, -0.13], [0.172, -0.16], [0.145, -0.25]]), wine(), g);
    for (const y of [-0.13, -0.6]) mesh(once('hexRing', () => new THREE.TorusGeometry(0.147, 0.013, 6, 24)), gold(), g, [0, y - 0.02, 0], [H, 0, 0], y < -0.5 ? [0.97, 0.97, 1] : [1.12, 1.12, 1]);
  });
  hindParts(cat, parts, wineDark(), null);

  // the hex itself: two knots of red light beside him, and sparks in between
  const knots = ([1, -1] as const).map((s) => {
    const g = new THREE.Group();
    g.position.set(0.98 * s, 1.0, 0.42);
    cat.root.add(g);
    parts.push(g);
    const core = glowSprite('#ff2f49', 0.62, 0.95);
    const heart = glowSprite('#ffd0c4', 0.24, 1);
    g.add(core, heart);
    const rings = [0, 1, 2].map((i) => {
      const m = new THREE.Mesh(once('hexArc' + i, () => new THREE.TorusGeometry(0.15 + i * 0.045, 0.0085, 6, 40, 4.4 - i * 0.7)), hexGlow());
      g.add(m);
      return m;
    });
    return { g, core, rings, s };
  });
  const rise = embers(cat.root, parts, { color: '#ff2440', hot: '#ffd9c2', n: 26, radius: 1.05, height: 1.9, size: 0.038, speed: 0.26, swirl: 2.2 });
  return (t) => {
    cloak.rotation.x = Math.sin(t * 1.25) * 0.024;
    cloak.rotation.z = Math.sin(t * 0.9) * 0.018;
    stone.emissiveIntensity = 1.0 + Math.sin(t * 2.6) * 0.45;
    for (const k of knots) {
      k.g.position.y = 1.0 + Math.sin(t * 1.5 + k.s) * 0.07;
      k.core.material.opacity = 0.78 + Math.sin(t * 5.3 + k.s * 2) * 0.18;
      k.rings.forEach((r, i) => r.rotation.set(t * (1.1 + i * 0.5) * k.s, t * (0.8 + i * 0.35) + i * 2, i * 1.3));
    }
    rise(t);
  };
};

/* ================================================================== */
/* Panther Princess                                                     */
/* ================================================================== */

const suitBlack = () =>
  mat('suitBlack', () => {
    const m = new THREE.MeshPhysicalMaterial({ color: '#1b172a', metalness: 0.45, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.2, envMapIntensity: 1.2 });
    // violet along the edges, so the suit stands out from the black coat
    addRim(m, 0.75, new THREE.Color('#8a4dff'));
    return m;
  });
/** two strokes of silver around the eye: over the top, and from below out into a point */
const rimArc = (from: number, to: number, s: number, r = 0.206) =>
  Array.from({ length: 13 }, (_, i) => {
    const a = ((from + ((to - from) * i) / 12) * Math.PI) / 180;
    return V(Math.cos(a) * r * s, Math.sin(a) * r, 0.128);
  });
const eyelinerTop = (s: 1 | -1) => once('linerT' + s, () => quill(rimArc(196, 22, s), 0.019, (u) => Math.sin(Math.PI * Math.min(1, u * 0.94 + 0.03)) ** 0.55, 54, 9));
const eyelinerWing = (s: 1 | -1) =>
  once('linerW' + s, () => quill([...rimArc(276, 344, s), V(0.244 * s, 0.02, 0.106), V(0.283 * s, 0.1, 0.066), V(0.322 * s, 0.176, 0.02)], 0.0175, (u) => (u < 0.6 ? 0.9 * (u / 0.6) ** 1.1 + 0.03 : 0.93 - 0.92 * ((u - 0.6) / 0.4) ** 1.3), 60, 9));

/** one curved claw, root at the origin, pointing down */
const clawGeo = () =>
  once('claw', () => {
    const g = new THREE.ConeGeometry(0.2, 1, 12, 8);
    g.rotateX(Math.PI);
    g.translate(0, -0.5, 0);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const y = -p.getY(i);
      p.setZ(i, p.getZ(i) * 0.8 + 0.34 * y * y);
    }
    g.computeVertexNormals();
    return g;
  });

/** silver claws and glowing beads on a cord around the neck */
function clawString(g: THREE.Group, o: { r: number; n: number; size: number; lean?: number; bead: THREE.Material; cord: THREE.Material }) {
  mesh(new THREE.TorusGeometry(o.r, 0.02, 8, 60), o.cord, g, [0, 0, 0], [H, 0, 0]);
  const ball = once('bead', () => new THREE.SphereGeometry(0.034, 12, 9));
  const cap = once('clawCap', () => new THREE.CylinderGeometry(0.036, 0.042, 0.035, 12));
  for (let i = 0; i < o.n; i++) {
    const k = (i / (o.n - 1)) * 2 - 1;
    const a = k * 1.62;
    const z = o.size * (1 - 0.45 * Math.abs(k));
    const x = Math.sin(a);
    const c = Math.cos(a);
    mesh(clawGeo(), silver(), g, [x * (o.r + 0.02), -0.02, c * (o.r + 0.02)], [0, 0, 0], [z, z, z]).rotation.set(-(o.lean ?? 0.18), a, 0, 'YXZ');
    mesh(cap, gold(), g, [x * (o.r + 0.02), -0.015, c * (o.r + 0.02)]);
    if (i < o.n - 1) {
      const b = a + 1.62 / (o.n - 1);
      mesh(ball, o.bead, g, [Math.sin(b) * (o.r + 0.02), -0.01, Math.cos(b) * (o.r + 0.02)]);
    }
  }
}

/** lower edge of the cowl: free around nose and mouth, down over the cheeks, around the back */
const cowlLow = (y: number) => {
  const a = Math.abs(y);
  if (a < 0.24) return -0.01 - 0.05 * (a / 0.24) ** 2;
  const k = Math.min(1, (a - 0.24) / 0.5);
  return -0.06 - 0.76 * k * k * (3 - 2 * k) + 0.16 * Math.max(0, a - 1.0);
};

const pantherPrincess: SkinBuilder = (cat, parts) => {
  const vio = lit('#7a2bff', 1.5);
  const head = onHead(cat, parts);
  mesh(
    once('cowl', () =>
      headPlate({
        yaw: [-Math.PI, Math.PI],
        lo: cowlLow,
        hi: () => H - 0.01,
        off: () => 0.022,
        thick: 0.02,
        nu: 180,
        nv: 56,
        skip: (y, p) => p > -0.35 && p < 0.75 && Math.abs(y) > 0.05 && Math.abs(y) < 1.12 && inEye(y, p, 0.02, 0.2),
      }),
    ),
    suitBlack(),
    head,
  );
  mesh(once('cowlEdge', () => tube(Array.from({ length: 80 }, (_, i) => -Math.PI + (Math.PI * 2 * i) / 80).map((y) => headYP(y, cowlLow(y), 0.02)), 0.012, 260, 7, true)), suitBlack(), head);
  for (const s of [1, -1] as const) {
    const e = eyeSpace(head, s);
    mesh(eyelinerTop(s), silver(), e);
    mesh(eyelinerWing(s), silver(), e);
    mesh(once('catRim', () => new THREE.TorusGeometry(0.189, 0.0075, 8, 56)), vio, e, [0, 0, 0.138]);
    mesh(once('catRimB', () => new THREE.TorusGeometry(0.203, 0.0185, 10, 56)), suitBlack(), e, [0, 0, 0.12]);
    mesh(once('catRimIn', () => new THREE.CylinderGeometry(0.2, 0.207, 0.13, 40, 1, true).rotateX(H)), suitBlack(), e, [0, 0, 0.06]);
    pack(e);
    // light that runs from below the eye over the cheekbone to the ear, and a second one along the jaw
    const cheek = Array.from({ length: 14 }, (_, i) => headYP((0.62 + i * 0.075) * s, -0.36 + 0.0052 * i * i, 0.026));
    const thin = (u: number) => Math.sin(Math.PI * Math.min(0.99, u * 0.96 + 0.03)) ** 0.6;
    mesh(once('cheek' + s, () => quill(cheek, 0.0155, thin, 46, 7)), vio, head);
    const jaw = Array.from({ length: 12 }, (_, i) => headYP((0.82 + i * 0.08) * s, -0.6 + 0.006 * i * i, 0.026));
    mesh(once('jaw' + s, () => quill(jaw, 0.0105, thin, 40, 7)), silver(), head);
    // three lines of silver studs that fan out over the brow
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 5 - r; i++) {
        const m = mesh(once('stud', () => new THREE.SphereGeometry(0.0145, 10, 7)), i === 0 ? vio : silver(), head);
        faceOut(m, (0.13 + r * 0.17 + i * 0.035) * s, 0.74 + r * 0.035 + i * 0.085, 0.024);
        const k = 1.15 - i * 0.14;
        m.scale.set(k, k, k * 0.7);
      }
  }
  // the line of light over the middle of the head
  mesh(once('crest', () => tube(Array.from({ length: 14 }, (_, i) => headYP(0, 0.3 + i * 0.088, 0.026)), 0.013, 40, 7)), vio, head);
  const gemM = mesh(once('browGem', () => new THREE.OctahedronGeometry(0.046, 0).scale(0.85, 1.5, 0.6)), silver(), head);
  faceOut(gemM, 0, 0.62, 0.04);
  pack(head);

  // silver tips on the ears
  for (const e of [cat.anchors.earL, cat.anchors.earR]) {
    const g = new THREE.Group();
    e.add(g);
    parts.push(g);
    mesh(once('earTip', () => new THREE.ConeGeometry(0.125, 0.235, 22, 1).scale(1, 1, 0.55)), silver(), g, [0, 0.297, 0]);
    mesh(once('earRing', () => new THREE.TorusGeometry(0.124, 0.011, 6, 26).rotateX(H).scale(1, 1, 0.56)), vio, g, [0, 0.178, 0]);
  }

  // the suit
  const suit = mat('suit', () => new THREE.MeshPhysicalMaterial({ map: centred('suit', pantherSuitTexture), emissiveMap: centred('suitGlow', pantherGlowTexture), emissive: '#ffffff', emissiveIntensity: 1, metalness: 0.35, roughness: 0.36, clearcoat: 0.7, clearcoatRoughness: 0.25 }));
  parts.push(bodyShell(cat, suit, 0.028, 0.99));
  const neck = new THREE.Group();
  neck.position.set(0, -0.05, 0.02);
  neck.rotation.x = 0.17;
  cat.anchors.neck.add(neck);
  parts.push(neck);
  // broad collar: rows of silver scales that overlap like feathers, with a golden edge
  mesh(once('bib', () => new THREE.LatheGeometry([[0.6, -0.175], [0.605, -0.16], [0.5, -0.06], [0.36, 0.01], [0.345, 0.0]].map(([r, y]) => new THREE.Vector2(r, y)), 64)), suitBlack(), neck);
  mesh(once('bibE', () => new THREE.TorusGeometry(0.604, 0.02, 8, 72)), gold(), neck, [0, -0.166, 0], [H, 0, 0]);
  mesh(once('bibI', () => new THREE.TorusGeometry(0.36, 0.024, 8, 60)), gold(), neck, [0, 0.012, 0], [H, 0, 0]);
  const scale = once('scale', () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.075);
    s.quadraticCurveTo(0.05, 0.02, 0.043, -0.03);
    s.lineTo(0, -0.05);
    s.lineTo(-0.043, -0.03);
    s.quadraticCurveTo(-0.05, 0.02, 0, 0.075);
    // lies flat: its point (+y) becomes "outwards"
    return new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelSize: 0.007, bevelThickness: 0.007, bevelSegments: 2, curveSegments: 5 }).rotateX(H);
  });
  for (const [r, y, n, m, tilt] of [[0.545, -0.095, 30, silver(), 0.76], [0.455, -0.016, 26, vio, 0.62], [0.4, 0.014, 22, silver(), 0.5]] as const)
    for (let i = 0; i < n; i++) {
      const a = ((i + (n === 26 ? 0.5 : 0)) / n) * Math.PI * 2;
      const o = mesh(scale, m, neck, [Math.sin(a) * r, y, Math.cos(a) * r]);
      o.rotation.set(tilt, a, 0, 'YXZ');
    }
  const claws = new THREE.Group();
  claws.position.y = -0.165;
  neck.add(claws);
  clawString(claws, { r: 0.585, n: 9, size: 0.2, bead: vio, cord: gold() });
  pack(claws);
  pack(neck);
  // shoulder plates that end in a point
  for (const s of [1, -1]) {
    const g = new THREE.Group();
    g.position.set(0.5 * s, 0.7, 0.1);
    g.rotation.set(0.1, 0, -0.72 * s);
    cat.anchors.body.add(g);
    parts.push(g);
    const plate = once('pauldron', () => {
      const b = new THREE.SphereGeometry(0.2, 26, 12, 0, Math.PI * 2, 0, H * 0.96);
      const p = b.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i) / 0.2;
        p.setY(i, (y + 0.55 * Math.max(0, y - 0.55) ** 1.2) * 0.17);
        p.setZ(i, p.getZ(i) * 1.18);
      }
      b.computeVertexNormals();
      return b;
    });
    mesh(plate, suitBlack(), g);
    mesh(once('pauldronE', () => new THREE.TorusGeometry(0.2, 0.017, 7, 44).rotateX(H).scale(1, 1, 1.18)), silver(), g);
    mesh(once('pauldronG', () => new THREE.TorusGeometry(0.163, 0.0115, 6, 40).rotateX(H).scale(1, 1, 1.18)), vio, g, [0, 0.101, 0]);
    mesh(once('pauldronT', () => new THREE.ConeGeometry(0.062, 0.12, 18).scale(1, 1, 1.18)), silver(), g, [0, 0.215, 0]);
    pack(g);
  }

  frontLegs(cat, parts, (g) => {
    mesh(cuff('paSleeve', [[0.1, 0.03], [0.132, -0.06], [0.13, -0.64], [0.115, -0.68]]), suitBlack(), g);
    for (const y of [-0.2, -0.27]) mesh(once('paBand', () => new THREE.TorusGeometry(0.134, 0.014, 7, 26)), silver(), g, [0, y, 0], [H, 0, 0]);
    mesh(once('paBandG', () => new THREE.TorusGeometry(0.133, 0.01, 6, 26)), vio, g, [0, -0.235, 0], [H, 0, 0]);
    mesh(cuff('paCuff', [[0.12, -0.44], [0.152, -0.45], [0.16, -0.62], [0.13, -0.64]]), silver(), g);
    mesh(once('paCuffG', () => new THREE.TorusGeometry(0.158, 0.0105, 6, 26)), vio, g, [0, -0.535, 0], [H, 0, 0]);
    for (const x of [-0.068, 0, 0.068]) mesh(clawGeo(), silver(), g, [x, -0.7, 0.165 - Math.abs(x) * 0.4], [-0.95, x * 3, 0], [0.13, 0.13, 0.13]);
  });
  const thigh = mat('thigh', () => new THREE.MeshPhysicalMaterial({ map: pantherSuitTexture(), emissiveMap: pantherGlowTexture(), emissive: '#ffffff', emissiveIntensity: 0.8, metalness: 0.35, roughness: 0.36, clearcoat: 0.7, clearcoatRoughness: 0.25 }));
  hindParts(cat, parts, thigh, null);

  // a glowing ring behind the tip of the tail
  const tip = new THREE.Group();
  cat.anchors.tailTip.add(tip);
  parts.push(tip);
  mesh(once('tailTip', () => new THREE.SphereGeometry(0.086, 18, 14)), silver(), tip);
  tip.add(glowSprite('#8b4dff', 0.42, 0.55));

  // every now and then the suit lets go of the energy it has stored
  const wave = new THREE.Mesh(
    once('wave', () => new THREE.RingGeometry(0.86, 1, 72)),
    new THREE.MeshBasicMaterial({ color: '#8b4dff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
  );
  wave.rotation.x = -H;
  wave.position.y = 0.024;
  cat.root.add(wave);
  parts.push(wave);
  const rise = embers(cat.root, parts, { color: '#7d3dff', hot: '#efe2ff', n: 24, radius: 1.0, height: 1.9, size: 0.036, speed: 0.2, swirl: 0.6 });
  return (t) => {
    const beat = (t % 3.2) / 3.2;
    const charge = beat < 0.72 ? beat / 0.72 : Math.max(0, 1 - (beat - 0.72) / 0.1);
    suit.emissiveIntensity = 0.75 + charge * 1.15;
    thigh.emissiveIntensity = 0.6 + charge * 0.9;
    vio.emissiveIntensity = 1.0 + charge * 1.0;
    const w = Math.max(0, (beat - 0.72) / 0.28);
    wave.scale.setScalar(0.55 + w * 1.15);
    (wave.material as THREE.MeshBasicMaterial).opacity = w > 0 ? (1 - w) * 0.8 : 0;
    rise(t);
  };
};

/* ================================================================== */
/* Accessories                                                          */
/* ================================================================== */

const villainMonocle: AccessoryBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  const e = eyeSpace(head, 1);
  mesh(once('monoRim', () => new THREE.TorusGeometry(0.212, 0.0235, 12, 52)), gold(), e, [0, 0, 0.17]);
  mesh(once('monoIn', () => new THREE.TorusGeometry(0.19, 0.008, 6, 48)), oldGold(), e, [0, 0, 0.182]);
  const lens = mat('monoLens', () => new THREE.MeshPhysicalMaterial({ color: '#5dff9a', transparent: true, opacity: 0.2, roughness: 0.04, clearcoat: 1, depthWrite: false, emissive: '#1fd862', emissiveIntensity: 0.35 }));
  const l = mesh(once('monoLensG', () => new THREE.SphereGeometry(0.42, 28, 10, 0, Math.PI * 2, 0, 0.48).rotateX(H)), lens, e, [0, 0, -0.18]);
  l.castShadow = false;
  // a streak of light over the glass
  const streak = mat('streak', () => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }));
  const st = once('streakG', () => new THREE.CapsuleGeometry(0.012, 0.13, 3, 8).scale(1, 1, 0.2));
  mesh(st, streak, e, [0.075, 0.085, 0.222], [-0.3, 0.3, 0.72]).castShadow = false;
  mesh(st, streak, e, [0.105, 0.05, 0.215], [-0.2, 0.4, 0.72], [0.7, 0.55, 1]).castShadow = false;
  mesh(once('monoEye', () => new THREE.TorusGeometry(0.026, 0.009, 6, 14)), gold(), e, [0.215, -0.075, 0.165], [0, 0.4, 0]);
  // the chain runs over the cheek and disappears behind it
  const g = new THREE.Group();
  head.add(g);
  e.updateMatrix();
  const from = V(0.24, -0.082, 0.16).applyMatrix4(e.matrix).sub(HEAD_MID);
  const lift = from.length() - headAt(from.clone().normalize()).sub(HEAD_MID).length();
  const yaw = Math.atan2(from.x, from.z);
  const pitch = Math.asin(from.y / from.length());
  const line = Array.from({ length: 12 }, (_, i) => {
    const u = i / 11;
    const p = pitch + (0.36 - pitch) * u ** 1.6 - 0.3 * Math.sin(u * Math.PI);
    return headYP(yaw + (1.95 - yaw) * u, p, Math.max(0.045, lift * (1 - u * 2.2)) + 0.055 * Math.sin(Math.min(1, u * 1.5) * Math.PI));
  });
  chainAlong(g, new THREE.CatmullRomCurve3(line), 24, 0.019);
  pack(g);
  return undefined;
};

const emeraldCowl: AccessoryBuilder = (cat, parts) => {
  const g = new THREE.Group();
  cat.anchors.neck.add(g);
  parts.push(g);
  mesh(rollGeo(0.41, 0.115), greenFold(), g, [0, -0.03, 0], [H + 0.22, 0, 0], [1.04, 1, 1]);
  mesh(rollGeo(0.47, 0.075), deepGreen(), g, [0, -0.13, 0.01], [H + 0.24, 0, 0.5]);
  chain(g, V(0.27, -0.23, 0.485), V(-0.27, -0.23, 0.485), 0.07, 11);
  pack(g);
  clasp(g, [0.29, -0.19, 0.47], [-0.1, 0.5, 0], 0.105);
  clasp(g, [-0.29, -0.19, 0.47], [-0.1, -0.5, 0], 0.105);
  return undefined;
};

const hexHalo: AccessoryBuilder = (cat, parts) => {
  const halo = new THREE.Group();
  halo.position.set(0, 0.22, -0.02);
  halo.rotation.x = 0.16;
  cat.anchors.headTop.add(halo);
  parts.push(halo);
  const spin = new THREE.Group();
  halo.add(spin);
  const cry = mat('haloCrystal', () => new THREE.MeshPhysicalMaterial({ color: '#e0203c', emissive: '#ff1f3f', emissiveIntensity: 0.7, roughness: 0.12, metalness: 0.1, clearcoat: 1, flatShading: true }));
  const geo = once('shard', () => new THREE.OctahedronGeometry(0.07, 0).scale(0.62, 1.6, 0.62));
  const N = 9;
  const shards = Array.from({ length: N }, (_, i) => {
    const m = mesh(geo, cry, spin);
    const k = i % 3 === 0 ? 1.3 : 0.8;
    m.scale.setScalar(k);
    return m;
  });
  const glowRing = new THREE.Mesh(once('haloRing', () => new THREE.TorusGeometry(0.33, 0.011, 8, 64)), hexGlow());
  glowRing.rotation.x = H;
  halo.add(glowRing);
  const g = glowSprite('#ff2f49', 1.15, 0.3);
  halo.add(g);
  return (t) => {
    halo.position.y = 0.22 + Math.sin(t * 1.7) * 0.025;
    shards.forEach((m, i) => {
      const a = (i / N) * Math.PI * 2 + t * 0.55;
      m.position.set(Math.cos(a) * 0.33, Math.sin(t * 2.2 + i * 1.7) * 0.03, Math.sin(a) * 0.33);
      m.rotation.set(0.12, t * 1.3 + i, Math.sin(t + i) * 0.16);
    });
    g.material.opacity = 0.26 + Math.sin(t * 3) * 0.07;
    glowRing.rotation.z = -t * 0.8;
  };
};

const portalGoggles: AccessoryBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  // strap all around the head, just in front of the ears
  const strap = once('strap', () =>
    slab(80, 4, (u, v, side) => {
      const a = u * Math.PI * 2;
      const pitch = 0.88 - 0.42 * (1 - Math.cos(a)) * 0.5 + (v - 0.5) * 0.17;
      return headYP(a, pitch, side ? 0.032 : 0.004);
    }),
  );
  mesh(strap, leather(), head);
  const cup = once('cup', () => new THREE.LatheGeometry([[0.1, -0.07], [0.178, -0.06], [0.18, 0.03], [0.155, 0.05], [0.15, 0.085], [0.17, 0.095], [0.17, 0.115], [0.138, 0.118], [0.138, 0.06]].map(([r, y]) => new THREE.Vector2(r, y)), 40).rotateX(H));
  const glass = mat('portalGlass', () => new THREE.MeshPhysicalMaterial({ color: '#29d765', emissive: '#19c853', emissiveIntensity: 0.65, roughness: 0.06, clearcoat: 1 }));
  const swirls: THREE.Mesh[] = [];
  for (const s of [1, -1]) {
    const g = new THREE.Group();
    head.add(g);
    faceOut(g, 0.36 * s, 0.93, 0.055);
    mesh(cup, oldGold(), g);
    mesh(once('cupRim', () => new THREE.TorusGeometry(0.162, 0.02, 8, 40)), gold(), g, [0, 0, 0.105]);
    for (let i = 0; i < 6; i++) mesh(once('cupBolt', () => new THREE.SphereGeometry(0.016, 8, 6)), gold(), g, [Math.cos((i / 6) * Math.PI * 2) * 0.176, Math.sin((i / 6) * Math.PI * 2) * 0.176, 0.0]);
    mesh(once('cupGlass', () => new THREE.SphereGeometry(0.2, 28, 8, 0, Math.PI * 2, 0, 0.75).rotateX(H)), glass, g, [0, 0, -0.055]);
    pack(g);
    // a little portal turns behind the glass
    const arc = new THREE.Mesh(
      once('swirl', () => {
        const pts = Array.from({ length: 40 }, (_, i) => {
          const a = i * 0.32;
          const r = 0.012 + i * 0.0027;
          return V(Math.cos(a) * r, Math.sin(a) * r, Math.sqrt(0.0412 - r * r) - 0.055);
        });
        return tube(pts, 0.008, 120, 5);
      }),
      mat('swirlM', () => new THREE.MeshBasicMaterial({ color: '#dfffd0' })),
    );
    arc.userData.loose = true;
    g.add(arc);
    swirls.push(arc);
    mesh(once('gleam', () => new THREE.SphereGeometry(0.02, 10, 8).scale(1.5, 0.9, 0.4)), mat('white', () => new THREE.MeshBasicMaterial({ color: '#ffffff' })), g, [-0.05, 0.065, 0.13], [0, 0, 0.6]);
  }
  // bridge between the cups
  mesh(once('bridge', () => tube([headYP(-0.13, 0.93, 0.09), headYP(0, 0.96, 0.115), headYP(0.13, 0.93, 0.09)], 0.022, 14, 8)), oldGold(), head);
  return (t) => swirls.forEach((m, i) => (m.rotation.z = -t * 1.6 * (i ? 1 : -1)));
};

const stormHelm: AccessoryBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  const dome = once('dome', () =>
    slab(80, 14, (u, v, side) => {
      const a = u * Math.PI * 2;
      const lo = 0.8 - 0.32 * (1 - Math.cos(a)) * 0.5;
      const pitch = lo + (H - 0.002 - lo) * v;
      return headYP(a, pitch, (side ? 0.042 : 0.01) + 0.03 * v);
    }),
  );
  mesh(dome, steel(), head);
  const ring = (dp: number, off: number, r: number) => tube(Array.from({ length: 72 }, (_, i) => (i / 72) * Math.PI * 2).map((a) => headYP(a, 0.8 - 0.32 * (1 - Math.cos(a)) * 0.5 + dp, off)), r, 160, 8, true);
  mesh(once('helmBand', () => ring(0.045, 0.04, 0.036)), gold(), head);
  // ribs over the dome and a gem on the brow
  for (const a of [0, H, Math.PI, -H]) mesh(once('rib' + a, () => tube(Array.from({ length: 12 }, (_, i) => headYP(a, 0.86 - 0.32 * (1 - Math.cos(a)) * 0.5 + ((H - 0.02 - 0.86 + 0.32 * (1 - Math.cos(a)) * 0.5) * i) / 11, 0.05 + 0.0026 * i)), 0.019, 30, 7)), gold(), head);
  mesh(once('knob', () => new THREE.SphereGeometry(0.052, 16, 12)), gold(), head, [0, 1.085, 0.045]);
  const stone = lit('#59b9ff', 0.9);
  const gm = mesh(once('helmGem', () => new THREE.SphereGeometry(0.052, 18, 12).scale(1, 1.2, 0.6)), stone, head);
  faceOut(gm, 0, 0.85, 0.075);
  pack(head);
  // wings: long feathers fanned upwards, white with silver roots
  const white = mat('feather', () => new THREE.MeshPhysicalMaterial({ color: '#fbfdff', roughness: 0.45, sheen: 1, sheenColor: new THREE.Color('#bfe0ff') }));
  const plume = once('plume', () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.085, 0.16, 0.05, 0.4);
    s.quadraticCurveTo(0.035, 0.5, 0, 0.53);
    s.quadraticCurveTo(-0.055, 0.42, -0.06, 0.25);
    s.quadraticCurveTo(-0.055, 0.1, 0, 0);
    return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 8 });
  });
  const wings = ([1, -1] as const).map((s) => {
    const w = new THREE.Group();
    const p = headYP(1.18 * s, 0.5, 0.05);
    w.position.copy(p);
    w.rotation.set(-0.35, 0.3 * s, 0);
    head.add(w);
    for (let i = 0; i < 5; i++) mesh(plume, white, w, [0.012 * i * s, 0.012 * i, -0.012 * i], [0, 0, (-0.34 - i * 0.27) * s], [s * (1 - i * 0.05), 1.02 - i * 0.13, 1]);
    mesh(once('wingRoot', () => new THREE.SphereGeometry(0.085, 18, 12).scale(1, 1, 0.55)), gold(), w, [0.01 * s, 0.01, 0.03]);
    mesh(once('wingGem', () => new THREE.SphereGeometry(0.036, 12, 10).scale(1, 1, 0.6)), stone, w, [0.01 * s, 0.01, 0.075]);
    pack(w);
    return { w, s };
  });
  return (t) => {
    for (const { w, s } of wings) w.rotation.z = Math.sin(t * 2.1) * 0.05 * s;
    stone.emissiveIntensity = 0.8 + (Math.sin(t * 2.3) > 0.93 ? 1.6 : 0.2 * Math.sin(t * 3));
  };
};

const moonclaw: AccessoryBuilder = (cat, parts) => {
  const g = new THREE.Group();
  g.position.set(0, -0.08, 0.03);
  g.rotation.x = 0.13;
  cat.anchors.neck.add(g);
  parts.push(g);
  const vio = lit('#8a3dff', 1.2);
  clawString(g, { r: 0.43, n: 9, size: 0.25, lean: 0.82, bead: vio, cord: suitBlack() });
  pack(g);
  return (t) => {
    vio.emissiveIntensity = 1.1 + Math.sin(t * 2) * 0.45;
  };
};

const starVisor: AccessoryBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  /** the visor floats on a smooth curve in front of both eyes */
  const at = (a: number, y: number, off: number) => {
    const r = 1 + off;
    return V(Math.sin(a) * 0.69 * r, 0.475 + y, 0.02 + Math.cos(a) * 0.825 * r - 0.06 * Math.max(0, Math.abs(a) - 0.9));
  };
  const half = (a: number) => 0.155 - 0.075 * Math.max(0, Math.abs(a) - 0.75) ** 1.4 * 2;
  const nose = (a: number) => 0.075 * Math.max(0, 1 - Math.abs(a) / 0.24) ** 1.4;
  const lo = (a: number) => -half(a) + nose(a);
  const hi = (a: number) => half(a) + 0.03 * Math.max(0, Math.abs(a) - 0.3);
  const A = 1.32;
  const pane = once('visor', () => slab(60, 8, (u, v, side) => {
    const a = (u * 2 - 1) * A;
    return at(a, lo(a) + (hi(a) - lo(a)) * v, side ? 0.012 : 0);
  }));
  const m = new THREE.MeshPhysicalMaterial({ map: visorTexture(), emissiveMap: visorTexture(), emissive: '#ffffff', emissiveIntensity: 0.32, transparent: true, opacity: 0.62, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
  const p = mesh(pane, m, head);
  p.castShadow = false;
  p.renderOrder = 3;
  const frame = new THREE.Group();
  head.add(frame);
  const edge = (f: (a: number) => number) => Array.from({ length: 41 }, (_, i) => (i / 20 - 1) * A).map((a) => at(a, f(a), 0.008));
  mesh(once('visorHi', () => tube(edge(hi), 0.0175, 90, 8)), silver(), frame);
  mesh(once('visorLo', () => tube(edge(lo), 0.0125, 90, 8)), silver(), frame);
  for (const s of [1, -1]) {
    // round ear pieces with a small light
    const e = new THREE.Group();
    e.position.copy(at(A * s, 0.0, 0.01));
    e.rotation.y = (A + 0.18) * s;
    mesh(once('pod', () => new THREE.CylinderGeometry(0.105, 0.12, 0.07, 28).rotateX(H)), silver(), e);
    mesh(once('podIn', () => new THREE.CylinderGeometry(0.07, 0.07, 0.08, 24).rotateX(H)), suitBlack(), e);
    mesh(once('podLight', () => new THREE.TorusGeometry(0.048, 0.01, 6, 24)), mat('podL', () => lit('#ff5fae', 1.3)), e, [0, 0, 0.042]);
    frame.add(pack(e));
  }
  pack(frame);
  return (t) => {
    // a gleam that walks from side to side
    m.emissiveIntensity = 0.3 + 0.16 * Math.max(0, Math.sin(t * 1.6));
  };
};

const ironCrown: AccessoryBuilder = (cat, parts) => {
  const g = new THREE.Group();
  g.position.set(0, -0.07, 0.04);
  g.rotation.set(-0.08, 0, -0.08);
  g.scale.setScalar(1.12);
  cat.anchors.headTop.add(g);
  parts.push(g);
  const iron = mat('iron', () => new THREE.MeshStandardMaterial({ map: steelTexture(), color: '#66717e', metalness: 0.75, roughness: 0.36, envMapIntensity: 1.6 }));
  const stone = lit('#2ff07a', 1.3);
  mesh(once('icBand', () => new THREE.LatheGeometry([[0.3, -0.02], [0.325, -0.02], [0.335, 0.05], [0.325, 0.13], [0.3, 0.13]].map(([r, y]) => new THREE.Vector2(r, y)), 48)), iron, g);
  for (const y of [-0.012, 0.125]) mesh(once('icRing', () => new THREE.TorusGeometry(0.328, 0.017, 7, 48)), darkSteel(), g, [0, y, 0], [H, 0, 0]);
  const spike = once('icSpike', () => {
    const c = new THREE.ConeGeometry(0.072, 0.42, 4, 6).rotateY(Math.PI / 4).scale(1, 1, 0.55);
    c.translate(0, 0.21, 0);
    const p = c.getAttribute('position');
    // the points lean outwards, like claws around a throne
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.42 * p.getY(i) ** 2);
    c.computeVertexNormals();
    return c;
  });
  const N = 8;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const k = i % 2 ? 0.62 : 1;
    const s = new THREE.Group();
    s.rotation.y = a;
    mesh(spike, iron, s, [0, 0.1, 0.315], [0, 0, 0], [k * 0.3 + 0.7, k, 1]);
    if (i % 2 === 0) mesh(once('icGem', () => new THREE.OctahedronGeometry(0.045, 0).scale(0.8, 1.35, 0.6)), stone, s, [0, 0.058, 0.338]);
    else mesh(once('icStud', () => new THREE.SphereGeometry(0.022, 10, 8)), darkSteel(), s, [0, 0.058, 0.334]);
    g.add(pack(s));
  }
  const glow = glowSprite('#1fd862', 0.95, 0.28);
  glow.position.y = 0.12;
  g.add(glow);
  pack(g);
  return (t) => {
    stone.emissiveIntensity = 1.2 + Math.sin(t * 2.4) * 0.5;
    glow.material.opacity = 0.25 + Math.sin(t * 2.4) * 0.09;
  };
};

/* ================================================================== */

export const DOOMSDAY_SKINS: Partial<Record<SkinId, SkinBuilder>> = { crimsonHex, pantherPrincess, drDuddley };
export const DOOMSDAY_ACCESSORIES: Partial<Record<AccessoryId, AccessoryBuilder>> = {
  villainMonocle,
  emeraldCowl,
  hexHalo,
  portalGoggles,
  stormHelm,
  moonclaw,
  starVisor,
  ironCrown,
};

