/**
 * The mascot: a stylised 3D version of the player's black cat.
 *
 * Reference analysis (from the owner's photos):
 *  - jet-black coat with a faint warm/brown undertone in strong light
 *  - very large, round eyes; huge dark pupils ringed by a thin amber–gold iris
 *  - upright, pointed ears with mauve-pink inner skin and pale ear tufts
 *  - small dark nose, round full cheeks, long white whiskers
 *  - compact body, slim tail, curious "peeking" personality
 *
 * Built procedurally from soft primitives and animated with a small pose
 * blender + action layer (breathing, blinking, ears, tail, look-at, yawn,
 * jump, walk, purr, happy, surprised, paw reach, victory, sleep).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addRim } from '../three/builder';
import { irisTexture, type Iris } from './textures';
import { buildLook, type LookBuild } from './skins';
import type { SkinId, Worn } from '../config/cosmetics';
import { decodeStyle, type CatStyle } from '../config/style';
import { clamp, damp, lerp, mulberry32 } from '../core/util';
import { CatFX } from './fx';

export type CatPose = 'sit' | 'stand' | 'loaf' | 'sleep';
export type CatAction =
  | 'blink'
  | 'yawn'
  | 'happy'
  | 'surprised'
  | 'purr'
  | 'meow'
  | 'pawReach'
  | 'victory'
  | 'tap'
  | 'twitch'
  | 'stretch'
  | 'nod';

export interface CatLook {
  skin: SkinId;
  accessories?: Worn;
}

/** outfits that change the eyes: which iris, and how strongly it glows */
const EYES: Partial<Record<CatLook['skin'], [Iris, number]>> = {
  gardenGnome: ['moss', 0.2],
  bumblebee: ['sun', 0.45],
  rockStar: ['rainbow', 0.4],
  windUp: ['lagoon', 0.7],
  moonJelly: ['nebula', 0.7],
  phoenix: ['lava', 0.8],
  herMeowjesty: ['sapphire', 0.45],
  palaceGuard: ['silver', 0.3],
  barnabyWick: ['emerald', 0.4],
  blackWidow: ['emerald', 0.5],
  juniperQuill: ['sun', 0.3],
  bigDudley: ['crown', 0.4],
  celestial: ['celestial', 0.6],
  crimsonHex: ['crimson', 0.75],
  pantherPrincess: ['violet', 0.7],
  drDuddley: ['emerald', 0.95],
  sundaeBest: ['berry', 0.55],
  tidalKing: ['lagoon', 0.7],
  frostPrince: ['frost', 0.75],
  captainCosmo: ['nova', 0.55],
  sakuraShogun: ['blossom', 0.6],
  sunPharaoh: ['sun', 0.75],
  captainBlackpaw: ['tide', 0.7],
  moonwing: ['glade', 0.85],
  finalBoss: ['boss', 1],
  dreamCatcher: ['lagoon', 0.75],
  dreamKeeper: ['violet', 0.95],
  dreamLegend: ['starlight', 1],
};

/** the eyes a player can choose himself (src/config/style.ts) */
const CHOSEN_EYES: Record<string, [Iris, number]> = {
  amber: ['amber', 0.32],
  moss: ['moss', 0.2],
  sapphire: ['sapphire', 0.4],
  rose: ['blossom', 0.25],
  frost: ['frost', 0.4],
  emerald: ['emerald', 0.35],
  violet: ['violet', 0.3],
  silver: ['silver', 0.25],
  ruby: ['crimson', 0.4],
  lagoon: ['lagoon', 0.35],
  sunset: ['sunset', 0.45],
  rainbow: ['rainbow', 0.4],
  nebula: ['nebula', 0.5],
  lava: ['lava', 0.6],
  starlight: ['starlight', 0.5],
  crown: ['crown', 0.35],
  union: ['union', 0.35],
};
const PUPILS: Record<string, number> = { round: 0, slit: 1, heart: 2, star: 3, spiral: 4 };

/** how thick his tail is, from his back (0) to the tip (1), and how long */
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const TAILS: Record<string, { r: (t: number) => number; len: number }> = {
  classic: { r: (t) => lerp(0.1, 0.066, t) + 0.009 * smooth(0.74, 0.94, t), len: 1 },
  fluffy: { r: (t) => 0.095 + 0.06 * Math.sin(Math.PI * Math.min(1, t * 1.02) ** 0.9) + 0.012 * t, len: 1 },
  bob: { r: (t) => 0.105 + 0.03 * Math.sin(Math.PI * t), len: 0.3 },
  lion: { r: (t) => lerp(0.075, 0.046, t) + 0.095 * smooth(0.8, 0.9, t) * (1 - 0.3 * smooth(0.93, 1, t)), len: 1.05 },
  fox: { r: (t) => 0.085 + 0.12 * Math.sin(Math.PI * t ** 1.25) - 0.045 * smooth(0.7, 1, t), len: 1.08 },
};

type V3 = [number, number, number];
interface PartPose {
  p: V3;
  r: V3;
  s: V3;
}
interface TailPose {
  base: V3;
  yaw: number;
  pitch: number;
  yawCurl: number;
  pitchCurl: number;
  tipCurl: number;
  sway: number;
}
interface PoseDef {
  torso: PartPose;
  torsoScale: V3;
  head: PartPose;
  legFL: PartPose;
  legFR: PartPose;
  legBL: PartPose;
  legBR: PartPose;
  haunchL: PartPose;
  haunchR: PartPose;
  pawBL: PartPose;
  pawBR: PartPose;
  tail: TailPose;
  eyes: number;
}

const P = (p: V3, r: V3 = [0, 0, 0], s: V3 = [1, 1, 1]): PartPose => ({ p, r, s });
const H = Math.PI / 2;
const TINY: V3 = [0.001, 0.001, 0.001];

const POSES: Record<CatPose, PoseDef> = {
  sit: {
    torso: P([0, 0, 0]),
    torsoScale: [1, 1, 0.88],
    head: P([0, 1.1, 0.12]),
    legFL: P([0.17, 0.8, 0.47], [-0.06, 0, 0.02], [1.08, 1, 1.08]),
    legFR: P([-0.17, 0.8, 0.47], [-0.06, 0, -0.02], [1.08, 1, 1.08]),
    legBL: P([0.36, 0.3, 0.1], [0, 0, 0], TINY),
    legBR: P([-0.36, 0.3, 0.1], [0, 0, 0], TINY),
    haunchL: P([0.37, 0.27, 0.02], [0, 0, 0], [0.32, 0.31, 0.44]),
    haunchR: P([-0.37, 0.27, 0.02], [0, 0, 0], [0.32, 0.31, 0.44]),
    pawBL: P([0.38, 0.06, 0.38], [0, 0.25, 0], [0.13, 0.085, 0.19]),
    pawBR: P([-0.38, 0.06, 0.38], [0, -0.25, 0], [0.13, 0.085, 0.19]),
    tail: { base: [0.18, 0.1, -0.42], yaw: Math.PI * 0.58, pitch: 0.0, yawCurl: -2.75, pitchCurl: 0.0, tipCurl: 0.55, sway: 0.2 },
    eyes: 1,
  },
  stand: {
    torso: P([0, 0.8, -0.54], [H, 0, 0]),
    torsoScale: [0.8, 1.0, 0.7],
    head: P([0, 1.04, 0.42]),
    legFL: P([0.2, 0.74, 0.32]),
    legFR: P([-0.2, 0.74, 0.32]),
    legBL: P([0.22, 0.74, -0.36]),
    legBR: P([-0.22, 0.74, -0.36]),
    haunchL: P([0.24, 0.72, -0.34], [0, 0, 0], [0.2, 0.27, 0.3]),
    haunchR: P([-0.24, 0.72, -0.34], [0, 0, 0], [0.2, 0.27, 0.3]),
    pawBL: P([0.3, 0.06, -0.2], [0, 0, 0], TINY),
    pawBR: P([-0.3, 0.06, -0.2], [0, 0, 0], TINY),
    tail: { base: [0, 0.92, -0.56], yaw: Math.PI, pitch: 0.55, yawCurl: 0, pitchCurl: 1.35, tipCurl: 1.4, sway: 0.16 },
    eyes: 1,
  },
  loaf: {
    torso: P([0, 0.44, -0.5], [H, 0, 0]),
    torsoScale: [0.92, 1.0, 0.7],
    head: P([0, 0.62, 0.46], [-0.12, 0, 0]),
    legFL: P([0.2, 0.17, 0.3], [-1.49, 0, 0], [1, 0.5, 1]),
    legFR: P([-0.2, 0.17, 0.3], [-1.49, 0, 0], [1, 0.5, 1]),
    legBL: P([0.3, 0.2, -0.3], [0, 0, 0], TINY),
    legBR: P([-0.3, 0.2, -0.3], [0, 0, 0], TINY),
    haunchL: P([0.33, 0.3, -0.34], [0, 0, 0], [0.27, 0.26, 0.38]),
    haunchR: P([-0.33, 0.3, -0.34], [0, 0, 0], [0.27, 0.26, 0.38]),
    pawBL: P([0.3, 0.06, -0.2], [0, 0, 0], TINY),
    pawBR: P([-0.3, 0.06, -0.2], [0, 0, 0], TINY),
    tail: { base: [0.15, 0.2, -0.5], yaw: Math.PI * 0.72, pitch: -0.2, yawCurl: -2.2, pitchCurl: 0.18, tipCurl: 0.35, sway: 0.12 },
    eyes: 1,
  },
  sleep: {
    torso: P([0, 0.4, -0.5], [H, 0.2, 0]),
    torsoScale: [0.95, 1.0, 0.68],
    head: P([0.14, 0.46, 0.42], [0.3, 0.55, 0.22]),
    legFL: P([0.2, 0.15, 0.3], [-1.5, 0.2, 0], [1, 0.45, 1]),
    legFR: P([-0.2, 0.15, 0.3], [-1.5, 0.2, 0], [1, 0.45, 1]),
    legBL: P([0.3, 0.2, -0.3], [0, 0, 0], TINY),
    legBR: P([-0.3, 0.2, -0.3], [0, 0, 0], TINY),
    haunchL: P([0.33, 0.28, -0.36], [0, 0, 0], [0.27, 0.25, 0.38]),
    haunchR: P([-0.33, 0.28, -0.36], [0, 0, 0], [0.27, 0.25, 0.38]),
    pawBL: P([0.3, 0.06, -0.2], [0, 0, 0], TINY),
    pawBR: P([-0.3, 0.06, -0.2], [0, 0, 0], TINY),
    tail: { base: [0.15, 0.18, -0.5], yaw: Math.PI * 0.7, pitch: -0.2, yawCurl: -2.8, pitchCurl: 0.2, tipCurl: 0.1, sway: 0.05 },
    eyes: 0,
  },
};

const TAIL_SEGS = 26;
const TAIL_LEN = 0.054;

/**
 * The tail: one smooth tube re-skinned along the chain every frame (a row of
 * spheres showed ridges up close), capped with a sphere at the tip.
 */
class TailTube {
  readonly mesh: THREE.Mesh;
  readonly tip: THREE.Mesh;
  readonly base: THREE.Mesh;
  private readonly geo = new THREE.BufferGeometry();
  private readonly pos: Float32Array;
  private readonly nrm: Float32Array;
  private readonly T: THREE.Vector3[] = [];
  private readonly N = new THREE.Vector3();
  private readonly B = new THREE.Vector3();
  private readonly tmp = new THREE.Vector3();

  constructor(
    readonly radii: number[],
    private readonly radial: number,
    mat: THREE.Material,
    capSeg: number,
  ) {
    const rings = radii.length;
    const stride = radial + 1;
    this.pos = new Float32Array(rings * stride * 3);
    this.nrm = new Float32Array(rings * stride * 3);
    const uv = new Float32Array(rings * stride * 2);
    const index: number[] = [];
    for (let i = 0; i < rings; i++) {
      for (let j = 0; j <= radial; j++) {
        uv[(i * stride + j) * 2] = j / radial;
        uv[(i * stride + j) * 2 + 1] = i / (rings - 1);
      }
      if (i < rings - 1)
        for (let j = 0; j < radial; j++) {
          const a = i * stride + j;
          const b = a + stride;
          // counter-clockwise seen from outside
          index.push(a, a + 1, b, a + 1, b + 1, b);
        }
      this.T.push(new THREE.Vector3());
    }
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('normal', new THREE.BufferAttribute(this.nrm, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    this.geo.setIndex(index);
    const mk = (g: THREE.BufferGeometry) => {
      const m = new THREE.Mesh(g, mat);
      m.castShadow = true;
      m.receiveShadow = true;
      // the geometry moves every frame; its bounds would be stale
      m.frustumCulled = false;
      return m;
    };
    this.mesh = mk(this.geo);
    this.tip = mk(new THREE.SphereGeometry(radii[rings - 1], capSeg, Math.round(capSeg * 0.7)));
    this.base = mk(new THREE.SphereGeometry(radii[0], capSeg, Math.round(capSeg * 0.7)));
  }

  /** wrap the tube around the chain points (same space as the meshes) */
  update(pts: THREE.Vector3[]) {
    const n = pts.length;
    const { T, N, B, tmp, radial, radii, pos, nrm } = this;
    for (let i = 0; i < n; i++) T[i].subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
    // a start normal off the first tangent, then parallel-transported down the chain (no twisting)
    N.set(0, 1, 0);
    if (Math.abs(T[0].y) > 0.9) N.set(1, 0, 0);
    let k = 0;
    for (let i = 0; i < n; i++) {
      N.addScaledVector(T[i], -N.dot(T[i]));
      if (N.lengthSq() < 1e-8) N.set(T[i].z, 0, -T[i].x).add(tmp.set(0, 0.001, 0));
      N.normalize();
      B.crossVectors(T[i], N);
      const r = radii[i];
      const p = pts[i];
      for (let j = 0; j <= radial; j++) {
        const a = (j / radial) * Math.PI * 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const nx = N.x * c + B.x * s;
        const ny = N.y * c + B.y * s;
        const nz = N.z * c + B.z * s;
        pos[k] = p.x + nx * r;
        pos[k + 1] = p.y + ny * r;
        pos[k + 2] = p.z + nz * r;
        nrm[k] = nx;
        nrm[k + 1] = ny;
        nrm[k + 2] = nz;
        k += 3;
      }
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.normal.needsUpdate = true;
    this.tip.position.copy(pts[n - 1]);
    this.base.position.copy(pts[0]);
  }
}

/** Turns the direct children of a group that share a material into one mesh. */
function fuse(group: THREE.Group, mat: THREE.Material) {
  const kids = group.children.filter((o) => (o as THREE.Mesh).isMesh && (o as THREE.Mesh).material === mat) as THREE.Mesh[];
  if (kids.length < 2) return;
  const parts = kids.map((m) => {
    m.updateMatrix();
    return m.geometry.clone().applyMatrix4(m.matrix);
  });
  const all = mergeGeometries(parts, false);
  parts.forEach((g) => g.dispose());
  if (!all) return;
  const one = new THREE.Mesh(all, mat);
  one.castShadow = kids[0].castShadow;
  one.receiveShadow = kids[0].receiveShadow;
  group.remove(...kids);
  group.add(one);
}

interface ActionState {
  name: CatAction;
  t: number;
  dur: number;
  seed: number;
}

export interface CatOptions {
  /** lower-poly build for small/background usage */
  lod?: 'high' | 'low';
  /** react to the pointer (eyes follow) */
  shadows?: boolean;
}

export class Cat {
  root = new THREE.Group();
  /** everything that moves vertically (jump) lives under body */
  body = new THREE.Group();
  torso = new THREE.Group();
  torsoScaled = new THREE.Group();
  head = new THREE.Group();
  headInner = new THREE.Group();
  legs: Record<'FL' | 'FR' | 'BL' | 'BR', THREE.Group> = {
    FL: new THREE.Group(),
    FR: new THREE.Group(),
    BL: new THREE.Group(),
    BR: new THREE.Group(),
  };
  haunchL!: THREE.Mesh;
  haunchR!: THREE.Mesh;
  pawBL!: THREE.Mesh;
  pawBR!: THREE.Mesh;
  /** the tail's chain points, base to tip (tailGroup space) */
  tailPts: THREE.Vector3[] = Array.from({ length: TAIL_SEGS }, () => new THREE.Vector3());
  tail!: TailTube;
  tailGroup = new THREE.Group();
  anchors = {
    headTop: new THREE.Group(),
    face: new THREE.Group(),
    neck: new THREE.Group(),
    back: new THREE.Group(),
    body: new THREE.Group(),
    legFL: new THREE.Group(),
    legFR: new THREE.Group(),
    tailTip: new THREE.Group(),
    /** these two move along with the ears */
    earL: new THREE.Group(),
    earR: new THREE.Group(),
  };
  hitbox: THREE.Mesh;
  fx: CatFX;

  private ears: { pivot: THREE.Group; side: number }[] = [];
  private eyes: { look: THREE.Group; lidU: THREE.Mesh; lidL: THREE.Mesh; iris: THREE.Mesh; glints: THREE.Mesh[]; line: THREE.Mesh }[] = [];
  private irisMats: THREE.MeshStandardMaterial[] = [];
  private pupilUniform = { value: 0.62 };
  private mouth!: THREE.Group;
  private fur: THREE.MeshPhysicalMaterial;
  /** eyes, ears and tail as the player chose them */
  private style = '';
  private shape = { value: 0 };
  private earParts: { outer: THREE.Mesh; inner: THREE.Mesh; lynx: THREE.Mesh }[] = [];
  private tailLen = 1;
  private look: LookBuild | null = null;
  private lookDesc: CatLook = { skin: 'original' };

  // state
  private pose: CatPose = 'sit';
  private fromPose: PoseDef = POSES.sit;
  private toPose: PoseDef = POSES.sit;
  private poseT = 1;
  private poseDur = 0.5;
  private actions: ActionState[] = [];
  private time = 0;
  private nextBlink = 1.5;
  private nextTwitch = 3;
  private nextGlance = 2;
  private blinkT = -1;
  private twitchT = -1;
  private twitchSide = 1;
  private rand = mulberry32(Math.floor(Math.random() * 1e9));
  private headYaw = 0;
  private headPitch = 0;
  private headRoll = 0;
  private eyeYaw = 0;
  private eyePitch = 0;
  private lookTarget: THREE.Vector3 | null = null;
  private idleTarget = new THREE.Vector3(0, 1.4, 4);
  walkAmount = 0;
  private walkPhase = 0;
  walkSpeed = 1;
  /** idle behaviours on/off (e.g. off while posing for a snapshot) */
  idle = true;
  /** expressions somebody else holds on to while he is fed, washed or stroked; 0 (squash: 1) is nothing */
  act = { mouth: 0, shut: 0, joy: 0, ears: 0, tail: 0, paw: 0, shiver: 0, turn: 0, pitch: 0, roll: 0, twist: 0, squash: 1 };
  private purrT = 0;
  private jump: { from: THREE.Vector3; to: THREE.Vector3; t: number; dur: number; h: number; resolve: () => void } | null = null;
  private expressionHappy = 0;
  private hearts = 0;

  constructor(look: CatLook = { skin: 'original' }, opts: CatOptions = {}) {
    const lowSeg = opts.lod === 'low';
    this.root.name = 'cat';
    this.root.add(this.body);
    this.body.add(this.torso, this.head, this.legs.FL, this.legs.FR, this.legs.BL, this.legs.BR, this.tailGroup);
    this.torso.add(this.torsoScaled);

    this.fur = new THREE.MeshPhysicalMaterial({
      color: '#121016',
      roughness: 0.78,
      metalness: 0,
      sheen: 0.7,
      sheenColor: new THREE.Color('#544a6e'),
      sheenRoughness: 0.5,
      envMapIntensity: 0.4,
    });
    addRim(this.fur, 0.28, new THREE.Color('#d8c6ff'));
    const furDeep = this.fur;
    const seg = lowSeg ? 20 : 30;
    // on a cat of a few centimetres nobody can count the corners of an eye
    const fine = (n: number) => (lowSeg ? Math.round(n * 0.55) : n);

    const mk = (geo: THREE.BufferGeometry, mat: THREE.Material = furDeep) => {
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    };

    /* ---------------- torso (pear lathe) ---------------- */
    const profile: [number, number][] = [
      [0.001, 0.0],
      [0.42, 0.02],
      [0.6, 0.12],
      [0.66, 0.3],
      [0.62, 0.5],
      [0.53, 0.72],
      [0.41, 0.9],
      [0.3, 1.02],
      [0.001, 1.08],
    ];
    const torsoGeo = new THREE.LatheGeometry(
      profile.map(([r, y]) => new THREE.Vector2(r, y)),
      seg,
    );
    const torsoMesh = mk(torsoGeo);
    this.torsoScaled.add(torsoMesh);
    // chest fluff
    const chest = mk(new THREE.SphereGeometry(0.3, seg, seg));
    chest.scale.set(1.0, 0.95, 0.62);
    chest.position.set(0, 0.76, 0.32);
    this.torsoScaled.add(chest);
    this.torsoScaled.add(this.anchors.body);
    this.torso.add(this.anchors.neck, this.anchors.back);

    /* ---------------- haunches & back paws ---------------- */
    const unitSphere = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7));
    this.haunchL = mk(unitSphere);
    this.haunchR = mk(unitSphere);
    this.pawBL = mk(unitSphere);
    this.pawBR = mk(unitSphere);
    this.body.add(this.haunchL, this.haunchR, this.pawBL, this.pawBR);

    /* ---------------- legs ---------------- */
    const legGeo = new THREE.CapsuleGeometry(0.105, 0.5, 6, lowSeg ? 10 : 16);
    const pawGeo = new THREE.SphereGeometry(0.125, seg, Math.round(seg * 0.6));
    const padMat = new THREE.MeshStandardMaterial({ color: '#4a2c38', roughness: 0.6 });
    for (const k of ['FL', 'FR', 'BL', 'BR'] as const) {
      const g = this.legs[k];
      const leg = mk(legGeo);
      leg.position.y = -0.355;
      const paw = mk(pawGeo);
      paw.scale.set(1, 0.68, 1.28);
      paw.position.set(0, -0.72, 0.045);
      // little toe-bean pad (visible when the paw lifts)
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), padMat);
      pad.scale.set(1, 0.3, 1.1);
      pad.position.set(0, -0.795, 0.06);
      g.add(leg, paw);
      if (!lowSeg) g.add(pad);
      if (k === 'FL') g.add(this.anchors.legFL);
      if (k === 'FR') g.add(this.anchors.legFR);
    }

    /* ---------------- head ---------------- */
    this.head.add(this.headInner);
    const skull = mk(new THREE.SphereGeometry(0.62, seg + 6, seg));
    skull.scale.set(1.08, 0.94, 0.98);
    skull.position.set(0, 0.42, 0.02);
    this.headInner.add(skull);
    for (const s of [1, -1]) {
      const cheek = mk(new THREE.SphereGeometry(0.3, seg, seg));
      cheek.scale.set(1.08, 0.82, 0.86);
      cheek.position.set(0.3 * s, 0.25, 0.2);
      this.headInner.add(cheek);
    }
    const muzzle = mk(new THREE.SphereGeometry(0.17, seg, seg));
    muzzle.scale.set(1.3, 0.76, 0.66);
    muzzle.position.set(0, 0.23, 0.47);
    this.headInner.add(muzzle);
    const chin = mk(new THREE.SphereGeometry(0.12, 16, 12));
    chin.position.set(0, 0.1, 0.42);
    this.headInner.add(chin);

    // nose
    const noseMat = new THREE.MeshPhysicalMaterial({ color: '#33212a', roughness: 0.32, clearcoat: 0.6 });
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.062, 18, 12), noseMat);
    nose.scale.set(1.3, 0.72, 0.8);
    nose.position.set(0, 0.305, 0.62);
    nose.rotation.x = 0.25;
    this.headInner.add(nose);

    // mouth (closed line + opening for yawns/meows)
    this.mouth = new THREE.Group();
    this.mouth.position.set(0, 0.17, 0.56);
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), new THREE.MeshStandardMaterial({ color: '#5a1f33', roughness: 0.7 }));
    inner.scale.set(1, 0.05, 0.5);
    inner.name = 'mouthInner';
    const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), new THREE.MeshStandardMaterial({ color: '#ff8fb0', roughness: 0.5 }));
    tongue.scale.set(1, 0.45, 0.8);
    tongue.position.set(0, -0.02, 0.02);
    tongue.name = 'tongue';
    tongue.visible = false;
    this.mouth.add(inner, tongue);
    this.headInner.add(this.mouth);

    // eyes
    const irisTex = irisTexture('amber');
    for (const s of [1, -1]) {
      const socket = new THREE.Group();
      socket.position.set(0.255 * s, 0.465, 0.455);
      socket.rotation.y = 0.2 * s;
      socket.scale.setScalar(1.12);
      const look = new THREE.Group();
      socket.add(look);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, fine(24), fine(18)), new THREE.MeshStandardMaterial({ color: '#07060a', roughness: 0.2 }));
      look.add(ball);
      // iris cap facing +z with planar UVs
      const capTheta = 1.08;
      const capGeo = new THREE.SphereGeometry(0.2015, fine(40), fine(16), 0, Math.PI * 2, 0, capTheta);
      capGeo.rotateX(H);
      const capR = 0.2015 * Math.sin(capTheta);
      const pos = capGeo.getAttribute('position');
      const uv = capGeo.getAttribute('uv') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / (2 * capR), 0.5 + pos.getY(i) / (2 * capR));
      uv.needsUpdate = true;
      const irisMat = new THREE.MeshStandardMaterial({
        map: irisTex,
        roughness: 0.25,
        emissive: new THREE.Color('#ffffff'),
        emissiveMap: irisTex,
        emissiveIntensity: 0.32,
      });
      const pupil = this.pupilUniform;
      const shape = this.shape;
      irisMat.onBeforeCompile = (shader) => {
        shader.uniforms.uPupil = pupil;
        shader.uniforms.uShape = shape;
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>
uniform float uPupil;
uniform int uShape;
// how far a spot is from the middle, measured the way this pupil is shaped (1: at its edge)
float pupilAt(vec2 p) {
  float r = length(p);
  if (uShape == 1) return length(p * vec2(3.1, 0.92));
  if (uShape == 2) {
    p = p / 0.82 + vec2(0.0, 0.06);
    float x = abs(p.x);
    float y = p.y - 0.62 * sqrt(x) * 0.9 + 0.16;
    return length(vec2(x * 0.98, y * 1.12));
  }
  if (uShape == 3) {
    float a = atan(p.x, p.y) / 6.2831853 * 5.0;
    float k = abs(fract(a + 0.5) - 0.5) * 2.0;
    return r / mix(1.12, 0.55, k);
  }
  if (uShape == 4) {
    float a = atan(p.x, p.y) / 6.2831853;
    float turn = abs(fract(r * 2.6 - a) - 0.5) * 2.0;
    return r > 0.92 ? 2.0 : mix(0.2, 1.4, smoothstep(0.38, 0.62, turn));
  }
  return r;
}`)
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
            float pd = pupilAt((vMapUv - 0.5) * 2.0);
            float pupilMask = smoothstep(uPupil + 0.025, uPupil - 0.025, pd);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.01, 0.02), pupilMask);
            totalEmissiveRadiance *= (1.0 - pupilMask);`,
          );
      };
      irisMat.customProgramCacheKey = () => 'catIris';
      this.irisMats.push(irisMat);
      const iris = new THREE.Mesh(capGeo, irisMat);
      look.add(iris);
      // glossy cornea
      const corneaGeo = new THREE.SphereGeometry(0.212, 32, 14, 0, Math.PI * 2, 0, 1.15);
      corneaGeo.rotateX(H);
      const cornea = new THREE.Mesh(
        corneaGeo,
        new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, roughness: 0.04, clearcoat: 1, depthWrite: false }),
      );
      if (!lowSeg) socket.add(cornea);
      // catch-lights (stay fixed so they read as reflections)
      const hlMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
      const h1 = new THREE.Mesh(new THREE.SphereGeometry(0.05, fine(14), fine(10)), hlMat);
      h1.scale.set(1, 1, 0.3);
      h1.position.set(-0.065 * s * -1, 0.078, 0.185);
      h1.position.x = -0.07;
      const h2 = new THREE.Mesh(new THREE.SphereGeometry(0.024, fine(12), fine(8)), hlMat);
      h2.scale.set(1, 1, 0.3);
      h2.position.set(0.075, -0.06, 0.19);
      socket.add(h1, h2);
      // lids
      const lidGeoU = new THREE.SphereGeometry(0.222, fine(28), fine(12), 0, Math.PI * 2, 0, H);
      const lidU = mk(lidGeoU);
      lidU.castShadow = false;
      const lidGeoL = new THREE.SphereGeometry(0.22, fine(28), fine(12), 0, Math.PI * 2, H, H);
      const lidL = mk(lidGeoL);
      lidL.castShadow = false;
      socket.add(lidU, lidL);
      // the soft little curve of a closed eye, just in front of the shut lid
      const arc: THREE.Vector3[] = [];
      for (let i = 0; i <= 14; i++) {
        const u = (i / 14) * 2 - 1;
        const x = 0.155 * u;
        const y = 0.03 - 0.075 * (1 - u * u);
        arc.push(new THREE.Vector3(x, y, Math.sqrt(0.225 * 0.225 - x * x - y * y)));
      }
      const line = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc), 26, 0.012, 6), new THREE.MeshBasicMaterial({ color: '#cdbce8' }));
      line.visible = false;
      socket.add(line);
      this.headInner.add(socket);
      this.eyes.push({ look, lidU, lidL, iris, glints: [h1, h2], line });
    }

    // ears
    const innerEarMat = new THREE.MeshStandardMaterial({ color: '#6d4352', roughness: 0.62 });
    const tuftMat = new THREE.MeshStandardMaterial({ color: '#b8adc6', roughness: 0.8 });
    for (const s of [1, -1]) {
      const pivot = new THREE.Group();
      pivot.position.set(0.355 * s, 0.86, -0.02);
      pivot.rotation.set(-0.08, 0.12 * s, -0.3 * s);
      const outer = mk(new THREE.ConeGeometry(0.23, 0.46, fine(24), 1));
      outer.scale.set(1, 1, 0.5);
      outer.position.y = 0.17;
      const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.165, 0.34, 20, 1), innerEarMat);
      innerEar.scale.set(1, 1, 0.28);
      innerEar.position.set(0, 0.14, 0.06);
      // the long tufts of a lynx
      const lynx = mk(
        mergeGeometries(
          [-1, 0, 1].map((i) => new THREE.ConeGeometry(0.026, 0.3 - Math.abs(i) * 0.06, 7).rotateZ(-i * 0.3).translate(i * 0.035, 0.5 - Math.abs(i) * 0.03, 0)),
        )!,
      );
      lynx.visible = false;
      pivot.add(outer, innerEar, lynx);
      this.earParts.push({ outer, inner: innerEar, lynx });
      for (let i = -1; i <= 1; i++) {
        const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.19, 6), tuftMat);
        tuft.position.set(i * 0.05, 0.04, 0.085);
        tuft.rotation.set(0.25, 0, -i * 0.35);
        if (!lowSeg) pivot.add(tuft);
      }
      pivot.add(s > 0 ? this.anchors.earL : this.anchors.earR);
      this.headInner.add(pivot);
      this.ears.push({ pivot, side: s });
    }

    // whiskers
    const whiskerMat = new THREE.MeshBasicMaterial({ color: '#f2edf7', transparent: true, opacity: 0.92 });
    for (const s of [1, -1]) {
      for (let k = 0; k < 3; k++) {
        const a = new THREE.Vector3(0.15 * s, 0.25 + k * 0.035, 0.58);
        const b = new THREE.Vector3(0.48 * s, 0.25 + k * 0.03 - 0.01, 0.62 - k * 0.03);
        const c = new THREE.Vector3(0.82 * s, 0.18 + k * 0.07 - 0.07, 0.5 - k * 0.07);
        const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, b, c]), fine(14), 0.0065, fine(5)), whiskerMat);
        this.headInner.add(tube);
      }
      for (let k = 0; k < 2; k++) {
        const a = new THREE.Vector3(0.22 * s + k * 0.06 * s, 0.7, 0.52);
        const b = new THREE.Vector3(0.36 * s + k * 0.08 * s, 0.86, 0.5);
        const c = new THREE.Vector3(0.48 * s + k * 0.1 * s, 0.96, 0.42);
        this.headInner.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, b, c]), fine(10), 0.005, fine(5)), whiskerMat));
      }
    }

    this.anchors.headTop.position.set(0, 0.97, 0.0);
    this.anchors.face.position.set(0, 0.47, 0.6);
    this.headInner.add(this.anchors.headTop, this.anchors.face);

    /* ---------------- tail ---------------- */
    // tapering, with a slightly fluffier tip
    const tailRadii = Array.from({ length: TAIL_SEGS }, (_, i) => TAILS.classic.r(i / (TAIL_SEGS - 1)));
    this.tail = new TailTube(tailRadii, lowSeg ? 10 : 16, furDeep, lowSeg ? 12 : 18);
    this.tailGroup.add(this.tail.mesh, this.tail.tip, this.tail.base, this.anchors.tailTip);

    // parts that never move against each other are drawn as one
    fuse(this.torsoScaled, furDeep);
    fuse(this.headInner, furDeep);
    fuse(this.headInner, whiskerMat);
    for (const k of ['FL', 'FR', 'BL', 'BR'] as const) fuse(this.legs[k], furDeep);
    for (const e of this.ears) fuse(e.pivot, tuftMat);

    /* ---------------- hitbox for taps ---------------- */
    this.hitbox = new THREE.Mesh(new THREE.SphereGeometry(1.05, 12, 8), new THREE.MeshBasicMaterial({ visible: false }));
    this.hitbox.position.set(0, 1.1, 0.1);
    this.hitbox.scale.set(0.9, 1.15, 0.9);
    this.hitbox.name = 'catHitbox';
    this.root.add(this.hitbox);

    this.fx = new CatFX(this.root);

    this.applyPose(POSES.sit, 0);
    this.setLook(look);
  }

  /* ================================================================ */
  /* Look (skins + accessories)                                         */
  /* ================================================================ */

  setLook(look: CatLook) {
    this.lookDesc = look;
    this.look?.dispose();
    this.look = buildLook(this, look);
    const style = decodeStyle(look.accessories?.style);
    // the eyes he chose himself go before the eyes of an outfit
    const worn = EYES[look.skin] ?? ['amber', 0.32];
    const right = style.eyes ? (CHOSEN_EYES[style.eyes] ?? worn) : worn;
    const left = style.eyes2 ? (CHOSEN_EYES[style.eyes2] ?? right) : right;
    this.irisMats.forEach((m, i) => {
      const [iris, glow] = i ? left : right;
      m.map = irisTexture(iris);
      m.emissiveMap = m.map;
      m.emissiveIntensity = glow;
      m.needsUpdate = true;
    });
    this.reshape(style, look.accessories?.style ?? '');
  }

  /** the pupils, ears and tail he was given */
  private reshape(style: CatStyle, code: string) {
    if (code === this.style) return;
    this.style = code;
    this.shape.value = PUPILS[style.pupil ?? 'round'] ?? 0;
    for (const e of this.earParts) {
      const fold = style.ears === 'fold';
      const big = style.ears === 'bat' ? 1.42 : 1;
      e.outer.scale.set(big, big * (fold ? 0.72 : 1), 0.5 * big);
      e.outer.position.set(0, fold ? 0.09 : 0.17 * big, fold ? 0.075 : 0);
      e.outer.rotation.x = fold ? 1.02 : 0;
      e.inner.visible = !fold;
      e.inner.scale.set(big, big, 0.28 * big);
      e.inner.position.set(0, 0.14 * big, 0.06 * big);
      e.lynx.visible = style.ears === 'lynx';
    }
    const tail = TAILS[style.tail ?? 'classic'] ?? TAILS.classic;
    this.tailLen = tail.len;
    const radii = this.tail.radii;
    for (let i = 0; i < TAIL_SEGS; i++) radii[i] = tail.r(i / (TAIL_SEGS - 1));
    this.tail.tip.scale.setScalar(radii[TAIL_SEGS - 1] / TAILS.classic.r(1));
    this.tail.base.scale.setScalar(radii[0] / TAILS.classic.r(0));
  }

  getLook() {
    return this.lookDesc;
  }

  /** Material for skin parts that should match the coat. */
  get furMaterial() {
    return this.fur;
  }

  /* ================================================================ */
  /* Poses & actions                                                    */
  /* ================================================================ */

  setPose(p: CatPose, dur = 0.45) {
    if (p === this.pose && this.poseT >= 1) return;
    this.fromPose = this.currentPoseSnapshot();
    this.toPose = POSES[p];
    this.pose = p;
    this.poseT = dur <= 0 ? 1 : 0;
    this.poseDur = Math.max(0.01, dur);
    if (dur <= 0) this.applyPose(this.toPose, 1);
  }

  get currentPose() {
    return this.pose;
  }

  play(name: CatAction) {
    if (name === 'tap') {
      const options: CatAction[] = ['happy', 'meow', 'surprised', 'purr', 'nod'];
      if (this.pose === 'sleep') {
        this.setPose('sit', 0.6);
        this.play('surprised');
        return;
      }
      name = options[Math.floor(this.rand() * options.length)];
    }
    const durs: Record<CatAction, number> = {
      blink: 0.22,
      yawn: 1.9,
      happy: 0.9,
      surprised: 0.9,
      purr: 2.4,
      meow: 0.7,
      pawReach: 1.0,
      victory: 1.8,
      tap: 0.1,
      twitch: 0.35,
      stretch: 2.0,
      nod: 0.8,
    };
    this.actions = this.actions.filter((a) => a.name !== name);
    this.actions.push({ name, t: 0, dur: durs[name], seed: this.rand() });
    if (name === 'meow') this.fx.sound('meow', 0.9 + this.rand() * 0.3);
    if (name === 'purr') {
      this.fx.sound('purr');
      this.hearts = 3;
    }
    if (name === 'happy') this.fx.burst('heart', 2);
    if (name === 'victory') {
      this.fx.burst('sparkle', 14);
      this.fx.sound('meow', 1.15);
    }
    if (name === 'surprised') this.fx.burst('exclaim', 1);
  }

  /** World-space point to look at (null = idle glances). */
  lookAt(target: THREE.Vector3 | null) {
    this.lookTarget = target ? target.clone() : null;
  }

  /** Hop to a target position (world space of root.parent). */
  jumpTo(to: THREE.Vector3, height = 0.8, dur = 0.55): Promise<void> {
    return new Promise((resolve) => {
      this.jump = { from: this.root.position.clone(), to: to.clone(), t: 0, dur, h: height, resolve };
    });
  }

  get isJumping() {
    return !!this.jump;
  }

  private actionWeight(name: CatAction): { u: number; a: ActionState } | null {
    const a = this.actions.find((x) => x.name === name);
    if (!a) return null;
    return { u: clamp(a.t / a.dur, 0, 1), a };
  }

  /* ================================================================ */
  /* Update                                                             */
  /* ================================================================ */

  update(dt: number) {
    this.time += dt;
    const t = this.time;

    // pose blending
    if (this.poseT < 1) {
      this.poseT = Math.min(1, this.poseT + dt / this.poseDur);
    }
    const k = this.poseT < 1 ? easeInOut(this.poseT) : 1;
    const pose = blendPose(this.fromPose, this.toPose, k);

    // walking
    if (this.walkAmount > 0.001) this.walkPhase += dt * 9 * this.walkSpeed;

    // actions
    for (const a of this.actions) a.t += dt;
    this.actions = this.actions.filter((a) => a.t < a.dur);

    this.applyPose(pose, dt);

    // idle behaviours
    if (this.idle) {
      this.nextBlink -= dt;
      if (this.nextBlink <= 0) {
        this.blinkT = 0;
        this.nextBlink = 1.8 + this.rand() * 3.6;
        if (this.rand() < 0.2) this.nextBlink = 0.28; // double blink
      }
      this.nextTwitch -= dt;
      if (this.nextTwitch <= 0) {
        this.twitchT = 0;
        this.twitchSide = this.rand() < 0.5 ? 0 : 1;
        this.nextTwitch = 2.5 + this.rand() * 5;
      }
      this.nextGlance -= dt;
      if (this.nextGlance <= 0) {
        this.nextGlance = 1.6 + this.rand() * 3.2;
        this.idleTarget.set((this.rand() - 0.5) * 5, 0.6 + this.rand() * 2.2, 3 + this.rand() * 2);
        if (this.rand() < 0.4) this.idleTarget.set(0, 1.5, 5); // look at the player
      }
    }

    // pupils: dilate when surprised or in the dark-ish happy moments
    const surprised = this.actionWeight('surprised');
    // (wide, but a ring of amber always stays visible)
    const targetPupil = surprised ? 0.76 : this.pose === 'sleep' ? 0.5 : 0.64;
    this.pupilUniform.value = damp(this.pupilUniform.value, targetPupil, 6, dt);

    this.fx.update(dt);
    if (this.hearts > 0 && this.rand() < dt * 2.2) {
      this.fx.burst('heart', 1);
      this.hearts--;
    }
    if (this.pose === 'sleep' && this.rand() < dt * 0.55) this.fx.burst('zzz', 1);

    this.look?.update?.(t, dt);
  }

  private currentPoseSnapshot(): PoseDef {
    const k = this.poseT < 1 ? easeInOut(this.poseT) : 1;
    return blendPose(this.fromPose, this.toPose, k);
  }

  private applyPose(pose: PoseDef, dt: number) {
    const t = this.time;
    const w = this.walkAmount;
    const ph = this.walkPhase;

    // --- action overlays ---
    let rootY = 0;
    let squash = 1;
    let spin = 0;
    let headPitchAdd = 0;
    let headRollAdd = 0;
    let headYawAdd = 0;
    let lidU = 1 - pose.eyes; // 0 open, 1 closed
    let lidL = 0;
    /** eyes squeezed shut into two little arches */
    let joy = 0;
    let mouth = 0;
    let earsBack = 0;
    let tailUp = 0;
    let pawReach = 0;
    let shake = 0;
    let lean = 0;

    const happy = this.actionWeight('happy');
    if (happy) {
      const u = happy.u;
      rootY += Math.max(0, Math.sin(u * Math.PI * 2)) * 0.18 * (1 - u);
      squash *= 1 + Math.sin(u * Math.PI * 4) * 0.05 * (1 - u);
      joy = clamp(Math.min(u * 8, (1 - u) * 7), 0, 1);
      tailUp = Math.max(tailUp, Math.sin(u * Math.PI));
      headRollAdd += Math.sin(u * Math.PI * 2) * 0.12;
    }
    const surprised = this.actionWeight('surprised');
    if (surprised) {
      const u = surprised.u;
      const hop = u < 0.35 ? Math.sin((u / 0.35) * Math.PI) : 0;
      rootY += hop * 0.22;
      squash *= u < 0.1 ? 1 - u * 1.5 : 1 + hop * 0.06;
      earsBack -= Math.sin(u * Math.PI) * 0.4;
      headPitchAdd -= Math.sin(u * Math.PI) * 0.15;
      lean -= Math.sin(u * Math.PI) * 0.06;
    }
    const meow = this.actionWeight('meow');
    if (meow) {
      const u = meow.u;
      mouth = Math.max(mouth, Math.sin(u * Math.PI) * 0.75);
      headPitchAdd -= Math.sin(u * Math.PI) * 0.18;
      lidU = Math.max(lidU, Math.sin(u * Math.PI) * 0.25);
    }
    const yawn = this.actionWeight('yawn');
    if (yawn) {
      const u = yawn.u;
      const open = u < 0.6 ? Math.sin((u / 0.6) * H) : Math.cos(((u - 0.6) / 0.4) * H);
      mouth = Math.max(mouth, open);
      lidU = Math.max(lidU, open * 0.85);
      headPitchAdd -= open * 0.35;
      earsBack += open * 0.35;
    }
    const purr = this.actionWeight('purr');
    if (purr) {
      const u = purr.u;
      const env = Math.min(1, u * 4, (1 - u) * 4);
      shake = env * 0.006;
      // eyes shut with contentment
      lidU = Math.max(lidU, env * 0.95);
      headRollAdd += env * 0.16;
    }
    const nod = this.actionWeight('nod');
    if (nod) {
      const u = nod.u;
      headPitchAdd += Math.sin(u * Math.PI * 2) * 0.2 * (1 - u);
      headRollAdd += Math.sin(u * Math.PI) * 0.22;
    }
    const reach = this.actionWeight('pawReach');
    if (reach) pawReach = Math.sin(reach.u * Math.PI);
    const victory = this.actionWeight('victory');
    if (victory) {
      const u = victory.u;
      const jumpU = clamp(u / 0.55, 0, 1);
      rootY += Math.sin(jumpU * Math.PI) * 0.7;
      spin = jumpU < 1 ? easeInOut(jumpU) * Math.PI * 2 : 0;
      squash *= u < 0.06 ? 0.85 : u > 0.55 && u < 0.65 ? 0.88 : 1;
      joy = Math.max(joy, clamp(Math.min(u * 8, (1 - u) * 7), 0, 1));
      tailUp = 1;
      mouth = Math.max(mouth, u > 0.6 ? Math.sin(((u - 0.6) / 0.4) * Math.PI) * 0.5 : 0);
    }
    const stretch = this.actionWeight('stretch');
    if (stretch) {
      const u = stretch.u;
      lean += Math.sin(u * Math.PI) * 0.25;
      lidU = Math.max(lidU, Math.sin(u * Math.PI) * 0.7);
    }
    if (this.blinkT >= 0) {
      this.blinkT += dt;
      const b = this.blinkT / 0.2;
      lidU = Math.max(lidU, b < 0.5 ? b * 2 : Math.max(0, 2 - b * 2));
      if (b >= 1) this.blinkT = -1;
    }

    const act = this.act;
    mouth = Math.max(mouth, act.mouth);
    joy = Math.max(joy, act.joy);
    lidU = Math.max(lidU, act.shut);
    earsBack += act.ears;
    tailUp = Math.max(tailUp, act.tail);
    pawReach = Math.max(pawReach, act.paw);
    shake += act.shiver;
    headYawAdd += act.turn;
    headPitchAdd += act.pitch;
    headRollAdd += act.roll;
    spin += act.twist;
    squash *= act.squash;

    lidU = Math.max(lidU, joy);

    // --- jump (positional) ---
    if (this.jump) {
      const j = this.jump;
      j.t += dt;
      const u = clamp(j.t / j.dur, 0, 1);
      this.root.position.lerpVectors(j.from, j.to, u);
      this.root.position.y = lerp(j.from.y, j.to.y, u) + Math.sin(u * Math.PI) * j.h;
      squash *= u < 0.12 ? 0.9 : u > 0.9 ? 0.92 : 1.04;
      if (u >= 1) {
        this.jump = null;
        j.resolve();
      }
    }

    // --- body ---
    const breathe = Math.sin(t * (this.pose === 'sleep' ? 1.6 : 2.4)) * (this.pose === 'sleep' ? 0.03 : 0.018);
    this.body.position.set(Math.sin(t * 160) * shake, rootY + Math.abs(Math.sin(ph)) * 0.04 * w, 0);
    this.body.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
    this.body.rotation.set(lean, spin, 0);

    setPart(this.torso, pose.torso);
    this.torsoScaled.scale.set(pose.torsoScale[0] * (1 + breathe), pose.torsoScale[1], pose.torsoScale[2] * (1 + breathe));
    this.anchors.neck.position.set(0, 0.96, 0.06 * pose.torsoScale[2]);
    this.anchors.back.position.set(0, 0.66, -0.5 * pose.torsoScale[2]);

    // --- head look ---
    let tYaw = 0;
    let tPitch = 0;
    const target = this.lookTarget ?? (this.idle ? this.idleTarget : null);
    if (target && this.pose !== 'sleep') {
      const headWorld = new THREE.Vector3();
      this.head.getWorldPosition(headWorld);
      headWorld.y += 0.45 * this.root.scale.y;
      const local = target.clone();
      const inv = new THREE.Matrix4().copy(this.root.matrixWorld).invert();
      local.applyMatrix4(inv);
      const hw = headWorld.clone().applyMatrix4(inv);
      const d = local.sub(hw);
      tYaw = clamp(Math.atan2(d.x, d.z) - spin, -0.75, 0.75);
      tPitch = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.45, 0.4);
    }
    const lookSpeed = this.lookTarget ? 7 : 3.2;
    this.headYaw = damp(this.headYaw, tYaw * 0.7, lookSpeed, dt);
    this.headPitch = damp(this.headPitch, tPitch * 0.6, lookSpeed, dt);
    this.eyeYaw = damp(this.eyeYaw, clamp(tYaw * 0.45, -0.3, 0.3), 14, dt);
    this.eyePitch = damp(this.eyePitch, clamp(tPitch * 0.4, -0.22, 0.22), 14, dt);
    this.headRoll = damp(this.headRoll, headRollAdd + Math.sin(t * 0.7) * 0.03, 5, dt);

    setPart(this.head, pose.head);
    this.head.position.y += Math.abs(Math.sin(ph + 0.4)) * 0.03 * w + breathe * 0.4;
    this.head.rotation.x += this.headPitch + headPitchAdd;
    this.head.rotation.y += this.headYaw + headYawAdd;
    this.head.rotation.z += this.headRoll;

    for (const e of this.eyes) {
      e.look.rotation.set(this.eyePitch, this.eyeYaw, 0);
      const lu = clamp(lidU, 0, 1);
      e.lidU.rotation.x = lerp(-1.15, 1.52, lu);
      // no light catches a closed eye
      e.glints[0].visible = lu < 0.32;
      e.glints[1].visible = lu < 0.56;
      e.line.visible = lu >= 0.66;
      e.line.rotation.z = joy > 0 ? Math.PI : 0;
      e.lidL.rotation.x = lerp(1.05, -0.35, clamp(lidL, 0, 1));
    }
    const mo = clamp(mouth, 0, 1);
    const inner = this.mouth.getObjectByName('mouthInner')!;
    inner.scale.set(1, 0.05 + mo * 0.75, 0.5);
    inner.position.y = -mo * 0.04;
    this.mouth.getObjectByName('tongue')!.visible = mo > 0.35;

    // ears: twitch + listen
    if (this.twitchT >= 0) {
      this.twitchT += dt;
      if (this.twitchT > 0.32) this.twitchT = -1;
    }
    this.ears.forEach((ear, i) => {
      const tw = this.twitchT >= 0 && i === this.twitchSide ? Math.sin((this.twitchT / 0.32) * Math.PI * 2) * 0.35 : 0;
      ear.pivot.rotation.z = -0.3 * ear.side + tw * ear.side + earsBack * 0.6 * ear.side;
      ear.pivot.rotation.x = -0.08 - earsBack * 0.5 + Math.sin(t * 1.3 + i) * 0.02;
    });

    // legs
    const legSwing = (k: 'FL' | 'FR' | 'BL' | 'BR', pp: PartPose, phase: number) => {
      setPart(this.legs[k], pp);
      this.legs[k].rotation.x += Math.sin(ph + phase) * 0.55 * w;
    };
    legSwing('FL', pose.legFL, 0);
    legSwing('FR', pose.legFR, Math.PI);
    legSwing('BL', pose.legBL, Math.PI);
    legSwing('BR', pose.legBR, 0);
    if (pawReach > 0) {
      this.legs.FL.rotation.x -= pawReach * 1.45;
      this.legs.FL.position.y += pawReach * 0.12;
      this.legs.FL.position.z += pawReach * 0.06;
    }
    setPart(this.haunchL, pose.haunchL);
    setPart(this.haunchR, pose.haunchR);
    setPart(this.pawBL, pose.pawBL);
    setPart(this.pawBR, pose.pawBR);

    // tail chain
    const tp = pose.tail;
    const dir = new THREE.Vector3();
    const p = new THREE.Vector3(tp.base[0], tp.base[1], tp.base[2]);
    let yaw = tp.yaw;
    let pitch = tp.pitch + tailUp * 0.9;
    // a short tail has no room to curl
    const curl = Math.min(1, this.tailLen * 1.1);
    const swaySpeed = this.pose === 'sleep' ? 0.8 : 2.2 + w * 3;
    for (let i = 0; i < TAIL_SEGS; i++) {
      const u = i / (TAIL_SEGS - 1);
      this.tailPts[i].copy(p);
      yaw += (tp.yawCurl * curl * (1 - tailUp * 0.8)) / TAIL_SEGS + Math.sin(t * swaySpeed - i * 0.45) * tp.sway * u * 0.35;
      pitch += ((tp.pitchCurl + tailUp * 0.4) / TAIL_SEGS + (u > 0.7 ? (tp.tipCurl + tailUp * 0.8) / (TAIL_SEGS * 0.3) : 0)) * curl;
      dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
      p.addScaledVector(dir, TAIL_LEN * this.tailLen);
      // keep the tail above the floor
      const low = Math.max(0.07, this.tail.radii[i] * 0.8) - this.body.position.y;
      if (p.y < low) p.y = low;
    }
    this.tail.update(this.tailPts);
    this.anchors.tailTip.position.copy(this.tailPts[TAIL_SEGS - 1]);
  }

  dispose() {
    this.look?.dispose();
    this.root.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose?.();
    });
    this.fx.dispose();
  }
}

/* ---------------- helpers ---------------- */

function easeInOut(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function lerpV(a: V3, b: V3, k: number): V3 {
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
}
function lerpPart(a: PartPose, b: PartPose, k: number): PartPose {
  return { p: lerpV(a.p, b.p, k), r: lerpV(a.r, b.r, k), s: lerpV(a.s, b.s, k) };
}
function blendPose(a: PoseDef, b: PoseDef, k: number): PoseDef {
  if (k >= 1) return b;
  if (k <= 0) return a;
  return {
    torso: lerpPart(a.torso, b.torso, k),
    torsoScale: lerpV(a.torsoScale, b.torsoScale, k),
    head: lerpPart(a.head, b.head, k),
    legFL: lerpPart(a.legFL, b.legFL, k),
    legFR: lerpPart(a.legFR, b.legFR, k),
    legBL: lerpPart(a.legBL, b.legBL, k),
    legBR: lerpPart(a.legBR, b.legBR, k),
    haunchL: lerpPart(a.haunchL, b.haunchL, k),
    haunchR: lerpPart(a.haunchR, b.haunchR, k),
    pawBL: lerpPart(a.pawBL, b.pawBL, k),
    pawBR: lerpPart(a.pawBR, b.pawBR, k),
    tail: {
      base: lerpV(a.tail.base, b.tail.base, k),
      yaw: lerp(a.tail.yaw, b.tail.yaw, k),
      pitch: lerp(a.tail.pitch, b.tail.pitch, k),
      yawCurl: lerp(a.tail.yawCurl, b.tail.yawCurl, k),
      pitchCurl: lerp(a.tail.pitchCurl, b.tail.pitchCurl, k),
      tipCurl: lerp(a.tail.tipCurl, b.tail.tipCurl, k),
      sway: lerp(a.tail.sway, b.tail.sway, k),
    },
    eyes: lerp(a.eyes, b.eyes, k),
  };
}
function setPart(o: THREE.Object3D, pp: PartPose) {
  o.position.set(pp.p[0], pp.p[1], pp.p[2]);
  o.rotation.set(pp.r[0], pp.r[1], pp.r[2]);
  o.scale.set(pp.s[0], pp.s[1], pp.s[2]);
}
