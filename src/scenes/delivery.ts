/**
 * Dudley brings a present. He comes walking over the jetty at dusk, with a
 * parcel hanging from his mouth by its bow; the lamps go on where he passes.
 * He puts it down, sits behind it and pushes it towards you. Three taps, and
 * all the coins that were in it fly into the evening.
 *
 * The screen (src/screens/Delivery.tsx) tells it what to do next.
 */
import * as THREE from 'three';
import { Cat, type CatLook } from '../cat/CatRig';
import { haptic, sfx } from '../core/feedback';
import { clamp, damp, lerp, mulberry32 } from '../core/util';
import { Bits } from '../home/bits';
import { ModelBuilder, contactShadow, disposeObject } from '../three/builder';
import { useEnv } from '../three/env';
import { dreamyLights } from '../three/stage';
import { makePillar } from './chestFx';
import { Burst, EveningBuilder, drift, glow } from './garden';
import { backdrop, lighthouse } from './shore';
import { PICTURE_MAP, placeOf, setOf } from '../config/album';
import { drawPiece, loadPanel, pieceSides } from '../ui/puzzle';

/** he comes from that far away, and stops here */
const FROM = -11.4;
const STOP = -0.35;
/** how fast he walks: as fast as his paws go */
const PACE = 2.25;
/** where the parcel stands when he has pushed it to you */
const SPOT = new THREE.Vector3(0.34, 0, 1.22);
/** the jetty is this wide, its boards lie at 0 */
const WIDE = 3.5;
const LAMPS = [-9.6, -6.9, -4.2, -1.5];
const COINS = 110;
/** the box without the lid and the bow */
const BOX = { w: 0.86, h: 0.56, d: 0.7 };
/** how a parcel looks: the paper (dark, light), the ribbon (dark, light) and the paws */
interface Wrap {
  paper: [string, string];
  lid: [string, string];
  ribbon: [string, string];
  paw: string;
}
const PINK: Wrap = { paper: ['#f0508f', '#ff6fa8'], lid: ['#f65f9a', '#ff8dbb'], ribbon: ['#f2b02c', '#ffd35e'], paw: '#fff3f8' };
/** there is something golden in this one */
const GOLD: Wrap = { paper: ['#e8930e', '#ffcf45'], lid: ['#f2a51c', '#ffe07a'], ribbon: ['#8a3df0', '#b67bff'], paw: '#fff8dc' };

export type Part = 'walk' | 'put' | 'push' | 'ready' | 'open' | 'done';

export interface DeliveryEvents {
  /** he put it down in front of you */
  onPut?: () => void;
  /** it is yours: tap it */
  onReady?: () => void;
}

const easeOut = (u: number) => 1 - (1 - u) ** 3;
const smooth = (u: number) => u * u * (3 - 2 * u);

/** the present: a box, and a lid that carries the bow */
function parcel({ paper, lid: top, ribbon, paw: ink }: Wrap) {
  const RIBBON = ribbon[1];
  const group = new THREE.Group();
  const { w, h, d } = BOX;
  const b = new ModelBuilder();
  b.box(w, h, d, { y: h / 2, color: paper[0], top: paper[1], r: 0.045, finish: 'satin' });
  b.box(0.15, h + 0.006, d + 0.014, { y: h / 2, color: RIBBON, r: 0.012, finish: 'gloss' });
  b.box(w + 0.014, h + 0.006, 0.15, { y: h / 2, color: RIBBON, r: 0.012, finish: 'gloss' });
  // little paws on the paper
  const paw = (x: number, y: number, s: number, rz: number) => {
    const at = (dx: number, dy: number, r: number, sy = 1) => b.sphere(r * s, { x: x + (dx * Math.cos(rz) - dy * Math.sin(rz)) * s, y: y + (dx * Math.sin(rz) + dy * Math.cos(rz)) * s, z: d / 2 + 0.002, sz: 0.14, sy, rz, color: ink, finish: 'satin', seg: 12 });
    at(0, -0.02, 0.05, 0.82);
    at(-0.058, 0.032, 0.022);
    at(-0.021, 0.064, 0.024);
    at(0.021, 0.064, 0.024);
    at(0.058, 0.032, 0.022);
  };
  paw(-0.25, 0.4, 1, 0.3);
  paw(0.25, 0.42, 0.9, -0.35);
  paw(-0.24, 0.15, 0.85, -0.2);
  paw(0.26, 0.16, 1, 0.25);
  const box = b.build('box');
  // what you see when it is open: a dark inside full of light
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.08, d - 0.08), new THREE.MeshBasicMaterial({ color: '#fff0b0', toneMapped: false }));
  inside.rotation.x = -Math.PI / 2;
  inside.position.y = h + 0.004;
  inside.visible = false;

  const knot = '#' + new THREE.Color(RIBBON).lerp(new THREE.Color('#ffffff'), 0.35).getHexString();
  const l = new ModelBuilder();
  l.box(w + 0.1, 0.16, d + 0.1, { color: top[0], top: top[1], r: 0.04, finish: 'satin' });
  l.box(0.15, 0.172, d + 0.114, { color: RIBBON, r: 0.012, finish: 'gloss' });
  l.box(w + 0.114, 0.172, 0.15, { color: RIBBON, r: 0.012, finish: 'gloss' });
  // the bow: two loops of ribbon, two tails and the knot he holds it by
  for (const s of [-1, 1]) {
    const P = (x: number, y: number, z: number) => new THREE.Vector3(x * s, y, z);
    const loop = new THREE.CatmullRomCurve3([P(0, 0.1, 0), P(0.13, 0.25, 0), P(0.3, 0.3, 0), P(0.36, 0.2, 0), P(0.26, 0.11, 0), P(0.1, 0.09, 0)], true);
    const g = new THREE.TubeGeometry(loop, 36, 0.05, 8, true);
    l.add(g, { sz: 1.5, color: ribbon[0], top: knot, finish: 'gloss' });
    l.tube([P(0.02, 0.12, 0.05), P(0.16, 0.12, 0.17), P(0.25, 0.1, 0.3), P(0.3, 0.02, 0.39)], 0.03, { color: ribbon[0], top: knot, finish: 'gloss' });
  }
  l.sphere(0.085, { y: 0.13, sy: 0.9, color: ribbon[0], top: knot, finish: 'gloss', seg: 18 });
  // and a name tag
  l.within(1, [-0.2, 0.06, 0.34], (m) => {
    m.box(0.22, 0.14, 0.018, { rz: 0.16, rx: -0.5, color: '#fff8ea', r: 0.03, finish: 'satin' });
    m.sphere(0.02, { x: 0.085, y: 0.016, z: 0.012, color: '#e2397f', finish: 'satin', seg: 8 });
  });
  const lid = l.build('lid');
  lid.position.y = h + 0.07;
  group.add(box, inside, lid);
  for (const o of [box, lid]) o.traverse((m) => (m.castShadow = true));
  return { group, box, lid, inside };
}

/** the jetty, its posts and the ropes between them */
function jetty() {
  const rnd = mulberry32(77);
  const b = new EveningBuilder(0.34, true);
  for (let z = 4.2, i = 0; z > -15; z -= 0.43, i++) {
    const warm = rnd();
    b.box(WIDE + (rnd() - 0.5) * 0.14, 0.1, 0.4, { x: (rnd() - 0.5) * 0.06, y: -0.05 - rnd() * 0.012, z, ry: (rnd() - 0.5) * 0.016, color: warm > 0.5 ? '#8a5a62' : '#7c5068', top: warm > 0.5 ? '#d79a86' : '#c48a8c', r: 0.03 });
    if (i % 2 === 0) for (const s of [-1, 1]) b.cyl(0.022, 0.022, 0.02, { x: s * (WIDE / 2 - 0.2), y: 0.004, z, color: '#4a2d4c', finish: 'satin', seg: 8 });
  }
  for (const s of [-1, 1]) {
    b.box(0.16, 0.2, 19.4, { x: s * (WIDE / 2 - 0.3), y: -0.2, z: -5.3, color: '#54334e', r: 0.02 });
    const posts = [1.2, ...LAMPS.slice().reverse(), -12.3];
    posts.forEach((z, k) => {
      b.cyl(0.11, 0.125, 2.0, { x: s * (WIDE / 2), y: -0.45, z, color: '#4f3050', top: '#b57c80', seg: 14 });
      b.cyl(0.13, 0.12, 0.07, { x: s * (WIDE / 2), y: 0.56, z, color: '#7c4b62', top: '#e3ab94', finish: 'satin', seg: 14 });
      // rope, twice around the post
      for (const y of [0.36, 0.41]) b.torus(0.122, 0.024, { x: s * (WIDE / 2), y, z, rx: Math.PI / 2, color: '#c9a184', top: '#ffe2b8', seg: 16 });
      if (!k) return;
      const to = posts[k - 1];
      const pts = Array.from({ length: 9 }, (_, i) => new THREE.Vector3(s * (WIDE / 2), 0.385 - Math.sin((i / 8) * Math.PI) * 0.2, lerp(z, to, i / 8)));
      b.tube(pts, 0.026, { color: '#b98d78', top: '#ffdcae', seg: 20 });
    });
  }
  return b.build('jetty');
}

/** a lamp on a post: dark glass until he has passed */
function lamp() {
  const b = new EveningBuilder(0.04, true);
  const brass = { color: '#a8671f', top: '#ffd67a', finish: 'metal' as const };
  b.cyl(0.12, 0.14, 0.05, { y: 0.025, ...brass, seg: 18 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    b.cyl(0.012, 0.012, 0.27, { x: Math.cos(a) * 0.105, y: 0.18, z: Math.sin(a) * 0.105, ...brass, seg: 6 });
  }
  b.cyl(0.075, 0.082, 0.24, { y: 0.175, color: '#ffc05a', finish: 'glow', tag: 'flame', seg: 14 });
  b.cyl(0.06, 0.145, 0.09, { y: 0.35, ...brass, seg: 18 });
  b.sphere(0.045, { y: 0.41, ...brass, seg: 10 });
  const group = b.build('lamp');
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: '#ffa94a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 }));
  halo.scale.setScalar(1.7);
  halo.position.set(0, 0.19, 0.08);
  group.add(halo);
  let mat: THREE.MeshStandardMaterial | null = null;
  group.traverse((o) => o.userData.tag === 'flame' && (mat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial));
  let on = 0;
  return {
    group,
    lit: false,
    update(dt: number, t: number, seed: number) {
      on = damp(on, this.lit ? 1 : 0, 6, dt);
      const burn = on * (0.94 + Math.sin(t * 5.1 + seed) * 0.05);
      halo.material.opacity = burn * 0.72;
      if (!mat) return;
      mat.emissiveIntensity = 1.35 * burn;
      mat.color.setRGB(0.32 + 0.68 * on, 0.22 + 0.48 * on, 0.42 - 0.18 * on);
    },
  };
}

/** the coins: thrown up, they fall on the boards, bounce, and stay there */
class CoinRain {
  readonly mesh: THREE.InstancedMesh;
  private list: { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; w: THREE.Vector3; wait: number; rest: boolean }[] = [];
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private one = new THREE.Vector3(1, 1, 1);
  private heard = 0;
  constructor() {
    const b = new ModelBuilder(true);
    b.cyl(0.115, 0.115, 0.026, { color: '#ffc632', finish: 'metal', seg: 22 });
    for (const s of [-1, 1]) {
      b.torus(0.1, 0.013, { y: s * 0.013, rx: Math.PI / 2, color: '#ffe68a', finish: 'metal', seg: 22 });
      // a paw on both sides
      b.sphere(0.034, { y: s * 0.013, z: 0.02, sy: 0.2, sz: 0.85, color: '#fff1b0', finish: 'metal', seg: 10 });
      for (const [x, z] of [[-0.042, -0.012], [-0.015, -0.036], [0.015, -0.036], [0.042, -0.012]]) b.sphere(0.0145, { x, y: s * 0.013, z, sy: 0.4, color: '#fff1b0', finish: 'metal', seg: 8 });
    }
    const src = b.build('coin').children[0] as THREE.Mesh;
    this.mesh = new THREE.InstancedMesh(src.geometry, src.material, COINS);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    const none = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < COINS; i++) this.mesh.setMatrixAt(i, none);
  }
  go(at: THREE.Vector3) {
    const rnd = mulberry32(19);
    this.list = Array.from({ length: COINS }, (_, i) => {
      const a = rnd() * Math.PI * 2;
      const out = 0.35 + rnd() * 1.5;
      return {
        p: at.clone().add(new THREE.Vector3((rnd() - 0.5) * 0.4, 0, (rnd() - 0.5) * 0.3)),
        v: new THREE.Vector3(Math.cos(a) * out, 5.4 + rnd() * 3.4, Math.sin(a) * out * 0.75 - 0.25),
        r: new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6),
        w: new THREE.Vector3((rnd() - 0.5) * 18, (rnd() - 0.5) * 8, (rnd() - 0.5) * 18),
        wait: (i / COINS) * 1.25 * (0.6 + rnd() * 0.4),
        rest: false,
      };
    });
  }
  update(dt: number) {
    if (!this.list.length) return;
    this.heard -= dt;
    let moved = false;
    this.list.forEach((c, i) => {
      if (c.rest) return;
      moved = true;
      if ((c.wait -= dt) > 0) return;
      c.v.y -= 10.5 * dt;
      c.p.addScaledVector(c.v, dt);
      const board = Math.abs(c.p.x) < WIDE / 2 && c.p.z < 4.3;
      if (board && c.p.y < 0.03 && c.p.y > -0.4 && c.v.y < 0) {
        c.p.y = 0.03;
        if (c.v.y > -1.1) {
          // lies down flat
          c.rest = true;
          c.r.set(0, c.r.y, 0);
        } else {
          if (this.heard <= 0) {
            sfx('coinTick', { pitch: 0.9 + Math.random() * 0.5, gain: 0.5 });
            this.heard = 0.07;
          }
          c.v.set(c.v.x * 0.6, -c.v.y * 0.36, c.v.z * 0.6);
          c.w.multiplyScalar(0.5);
        }
      }
      if (c.p.y < -3) c.rest = true;
      if (!c.rest) {
        c.r.x += c.w.x * dt;
        c.r.y += c.w.y * dt;
        c.r.z += c.w.z * dt;
      }
      this.mesh.setMatrixAt(i, this.m.compose(c.p, this.q.setFromEuler(c.r), this.one));
    });
    if (moved) this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** how big a golden piece is: one cell of the painting */
const PIECE = 0.84;
/** A golden piece of the painting: a thick golden edge, and the picture on both sides. */
function goldenPiece(id: string) {
  const p = PICTURE_MAP[id];
  const [col, row] = placeOf(p);
  const [cw, ch] = [PIECE, PIECE * 1.25];
  const shape = new THREE.Shape();
  const X = (x: number) => x * PIECE - cw / 2;
  const Y = (y: number) => ch / 2 - y * PIECE;
  pieceSides(col, row).forEach((side, i) => {
    if (!i) shape.moveTo(X(side[0][0]), Y(side[0][1]));
    if (side.length === 2) shape.lineTo(X(side[1][0]), Y(side[1][1]));
    else for (let k = 1; k < 10; k += 3) shape.bezierCurveTo(X(side[k][0]), Y(side[k][1]), X(side[k + 1][0]), Y(side[k + 1][1]), X(side[k + 2][0]), Y(side[k + 2][1]));
  });
  const thick = 0.07;
  const body = new THREE.ExtrudeGeometry(shape, { depth: thick, curveSegments: 14, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.035, bevelSegments: 4 });
  body.translate(0, 0, -thick / 2);
  const b = new ModelBuilder();
  b.add(body, { color: '#f0a01a', top: '#ffe27a', finish: 'metal' });
  const g = b.build('piece');
  // the picture: the same drawing as in the album, with the margin for its knobs
  const S = 300;
  const M = 0.25;
  const cv = document.createElement('canvas');
  cv.width = S * (1 + M * 2);
  cv.height = S * (1.25 + M * 2);
  const c = cv.getContext('2d')!;
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const draw = () => {
    c.clearRect(0, 0, cv.width, cv.height);
    drawPiece(c, p, M * S, M * S, S);
    map.needsUpdate = true;
  };
  draw();
  void loadPanel(setOf(id).id).then(draw);
  const geo = new THREE.ShapeGeometry(shape, 14);
  const at = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < at.count; i++) uv.setXY(i, (at.getX(i) / PIECE + 0.5 + M) / (1 + M * 2), 1 - (0.625 - at.getY(i) / PIECE + M) / (1.25 + M * 2));
  const mat = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  for (const s of [1, -1]) {
    const face = new THREE.Mesh(geo, mat);
    face.position.z = s * (thick / 2 + 0.037);
    if (s < 0) face.rotation.y = Math.PI;
    g.add(face);
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: '#ffc13a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 }));
  halo.scale.setScalar(2.5);
  const group = new THREE.Group().add(g);
  group.visible = halo.visible = false;
  return { group, halo };
}

export class Delivery {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);
  readonly cat: Cat;
  part: Part = 'walk';
  private back = backdrop();
  private house = lighthouse(mulberry32(412));
  private gift: ReturnType<typeof parcel>;
  private pieces: ReturnType<typeof goldenPiece>[];
  private lamps = LAMPS.flatMap((z) => [-1, 1].map((s) => ({ ...lamp(), z, s })));
  private coins = new CoinRain();
  private bits = new Bits(160);
  private air = drift(20, 30, mulberry32(8));
  private stars = new Burst('star', 90, mulberry32(3));
  private pillar = makePillar('#ffd35e');
  private shine: THREE.Sprite;
  private shade = contactShadow(1.25, 1.05, 0.62);
  private catShade = contactShadow(1.5, 1.7, 0.6);
  private mouth = new THREE.Vector3();
  private tmp = new THREE.Vector3();
  /** seconds since this part began */
  private at = 0;
  private step = 0;
  private swing = 0;
  private swingV = 0;
  /** how the parcel reacts to a tap */
  private hop = 0;
  private hopV = 0;
  private squash = 0;
  private hits = 0;
  private from = new THREE.Vector3();
  private lidV = new THREE.Vector3();
  private cam = { y: 0.9, z: 7.4, look: 1.0, tilt: 0 };
  private tall = 1;
  private low = 0;
  private shakeT = 0;
  private spark = 0;

  constructor(
    look: CatLook,
    private ev: DeliveryEvents = {},
    /** golden pieces of the painting, in place of coins */
    gold: string[] = [],
  ) {
    const { scene } = this;
    this.gift = parcel(gold.length ? GOLD : PINK);
    this.pieces = gold.map(goldenPiece);
    for (const p of this.pieces) scene.add(p.halo, p.group);
    useEnv(scene, 0.5);
    const l = dreamyLights({ area: 3.4, shadowSize: 1024 });
    l.hemi.color.set('#ffd9ee');
    l.hemi.groundColor.set('#6a46c4');
    l.hemi.intensity = 1.1;
    l.key.color.set('#ffdcb8');
    l.key.intensity = 1.8;
    l.fill.color.set('#9f8cff');
    l.fill.intensity = 0.9;
    l.rim.color.set('#ff9cc4');
    l.rim.intensity = 3.6;
    scene.add(l.group);

    this.back.u.uMelt.value = 0;
    this.back.u.uCat.value = 0.5;
    scene.add(this.back.mesh);
    this.house.isle.position.set(5.4, -1.6, -26);
    this.house.isle.scale.setScalar(1.75);
    scene.add(this.house.isle);

    const wood = jetty();
    wood.traverse((o) => (o.castShadow = false));
    scene.add(wood);
    for (const q of this.lamps) {
      q.group.position.set(q.s * (WIDE / 2), 0.6, q.z);
      scene.add(q.group);
    }

    this.cat = new Cat(look, { lod: 'high' });
    this.cat.setPose('stand', 0);
    this.cat.idle = false;
    this.cat.walkAmount = 1;
    this.cat.root.position.set(0, 0, FROM);
    scene.add(this.cat.root, this.catShade, this.gift.group, this.shade);
    this.catShade.position.y = 0.006;

    this.shine = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: '#ffcf6a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 }));
    scene.add(this.shine, this.pillar.group, this.coins.mesh, this.bits.mesh, this.air.pts, this.stars.pts);
    this.pillar.group.visible = false;
    this.camera.position.set(0, this.cam.y, this.cam.z);
  }

  resize = (w: number, h: number) => {
    const aspect = w / Math.max(1, h);
    this.camera.aspect = aspect;
    // his ears and the present fit next to each other on the narrowest phone
    const need = 1.52 / 7.4;
    this.camera.fov = Math.min(54, Math.max(34, 2 * Math.atan(need / aspect) * (180 / Math.PI)));
    this.camera.updateProjectionMatrix();
    this.back.u.uAspect.value = aspect;
    this.tall = h;
    // a wide screen has less room below: everything a little higher
    this.low = clamp((aspect - 0.48) * 2.2, 0, 0.5);
  };

  /** he is there at once (a tap while he is still walking) */
  hurry() {
    if (this.part === 'walk' && this.cat.root.position.z < STOP - 2.4) this.cat.root.position.z = STOP - 2.4;
  }

  private go(p: Part) {
    this.part = p;
    this.at = 0;
  }

  /** a tap on the present: it jumps, and more light comes out of it */
  poke(): number {
    if (this.part !== 'ready') return this.hits;
    this.hits++;
    this.hopV = 2.1 + this.hits * 0.45;
    this.squash = 0.22 + this.hits * 0.04;
    const at = this.tmp.copy(this.gift.group.position).setY(BOX.h + 0.1);
    this.bits.burst(at, 12 + this.hits * 8, ['#ffffff', '#ffe39a', '#ffb3d3', '#b9a4ff'], { size: 0.045, speed: 1.8 + this.hits * 0.5, up: 2.6 + this.hits * 0.5, max: 1 });
    this.stars.go(at, 0.9 + this.hits * 0.45, '#ffe08a');
    this.cat.play(this.hits === 1 ? 'surprised' : 'happy');
    return this.hits;
  }

  /** the last tap: the lid flies off */
  open() {
    if (this.part !== 'ready') return;
    this.go('open');
    const g = this.gift;
    g.inside.visible = true;
    // the lid goes its own way from here
    this.scene.attach(g.lid);
    this.lidV.set(-1.7, 6.6, -2.2);
    this.squash = 0.36;
    this.shakeT = 0.5;
    const at = this.tmp.copy(g.group.position).setY(BOX.h);
    if (!this.pieces.length) this.coins.go(at);
    this.pieces.forEach((p) => (p.group.visible = p.halo.visible = true));
    this.bits.burst(at, 70, ['#ffffff', '#ffe39a', '#ff9cc8', '#b9a4ff', '#9fe6ff'], { size: 0.06, speed: 3.4, up: 5.4, max: 1.6, g: 6 });
    this.stars.go(at.setY(1.0), 3.2, '#ffd45c');
    this.pillar.group.position.copy(g.group.position).setY(BOX.h - 0.1);
    this.pillar.group.visible = true;
    this.cat.play('victory');
  }

  /** everybody is happy: he comes to sit closer and purrs */
  cosy() {
    this.cat.play('purr');
  }

  update = (dt: number, t: number) => {
    this.at += dt;
    const { cat } = this;
    const root = cat.root;
    const g = this.gift.group;

    if (this.part === 'walk') {
      const left = STOP - root.position.z;
      const v = PACE * clamp(left / 0.9 + 0.22, 0.25, 1);
      root.position.z = Math.min(STOP, root.position.z + v * dt);
      // not in a straight line: he is a cat
      root.position.x = Math.sin((root.position.z - STOP) * 0.55) * 0.34 * clamp(left / 3, 0, 1) - 0.3 * smooth(clamp(1 - left / 4, 0, 1));
      root.rotation.y = Math.cos((root.position.z - STOP) * 0.55) * 0.16 * clamp(left / 3, 0, 1);
      cat.walkAmount = clamp(left / 0.5, 0, 1) * 0.92 + 0.0;
      cat.walkSpeed = 0.55 + 0.45 * (v / PACE);
      cat.act.pitch = damp(cat.act.pitch, -0.12, 5, dt);
      cat.act.tail = damp(cat.act.tail, 0.75, 4, dt);
      cat.lookAt(this.tmp.set(0, 1.5, 7));
      // his paws on the boards
      const beat = Math.floor((root.position.z - FROM) / 0.56);
      if (beat !== this.step) {
        this.step = beat;
        sfx('homeStep', { pitch: 0.9 + (beat % 2) * 0.18, gain: 0.5 + 0.5 * clamp((root.position.z + 11) / 11, 0, 1) });
      }
      for (const q of this.lamps)
        if (!q.lit && root.position.z > q.z - 1.1) {
          q.lit = true;
          if (q.s > 0) sfx('homeLampOn', { gain: 0.7 });
        }
      if (left <= 0.001) {
        cat.walkAmount = 0;
        this.go('put');
        this.from.copy(g.position);
      }
    } else if (this.part === 'put') {
      // head down, and the parcel stands on the boards
      const down = smooth(clamp(this.at / 0.45, 0, 1));
      const up = smooth(clamp((this.at - 0.62) / 0.4, 0, 1));
      cat.act.pitch = lerp(-0.12, 0.5, down) * (1 - up);
      cat.act.tail = damp(cat.act.tail, 0.2, 4, dt);
      if (this.at >= 0.45 && this.at - dt < 0.45) {
        this.squash = 0.2;
        sfx('homeBoing', { pitch: 0.85, gain: 0.8 });
        haptic('medium');
        this.bits.burst(this.tmp.copy(g.position).setY(0.06), 14, ['#ffffff', '#ffe3c0', '#ffb3d3'], { size: 0.04, speed: 1.9, up: 1.1, max: 0.7 });
        this.ev.onPut?.();
      }
      if (this.at > 0.95) {
        cat.act.pitch = 0;
        cat.act.tail = 0;
        cat.setPose('sit', 0.5);
        cat.idle = true;
        this.from.copy(g.position);
        this.go('push');
      }
    } else if (this.part === 'push') {
      // he looks at you, and gives it a push with his paw
      cat.lookAt(this.tmp.set(0.2, 1.6, 7));
      if (this.at >= 0.55 && this.at - dt < 0.55) {
        cat.play('meow');
      }
      if (this.at >= 1.05 && this.at - dt < 1.05) cat.play('pawReach');
      const u = easeOut(clamp((this.at - 1.35) / 0.6, 0, 1));
      if (this.at >= 1.35 && this.at - dt < 1.35) sfx('homeSlide');
      g.position.lerpVectors(this.from, SPOT, u);
      g.rotation.y = lerp(0, -0.24, u);
      if (this.at > 2.05) {
        cat.lookAt(null);
        this.go('ready');
        this.ev.onReady?.();
      }
    } else if (this.part === 'ready') {
      // it cannot wait either
      const k = this.at % 2.2;
      if (!this.hits && k > 1.5 && k < 2.0) g.rotation.z = Math.sin((k - 1.5) * 38) * 0.035 * Math.sin(((k - 1.5) / 0.5) * Math.PI);
      else g.rotation.z = damp(g.rotation.z, 0, 12, dt);
      cat.lookAt(k < 1.1 ? this.tmp.copy(g.position).setY(0.5) : this.tmp.set(0.2, 1.6, 7));
    } else if (this.part === 'open') {
      const lid = this.gift.lid;
      if (lid.position.y > -4) {
        this.lidV.y -= 9 * dt;
        lid.position.addScaledVector(this.lidV, dt);
        lid.rotation.x -= 5 * dt;
        lid.rotation.z += 3.4 * dt;
      }
      cat.lookAt(this.at < 1.6 ? this.tmp.set(0.3, 3.4, 1.5) : this.at < 3.4 ? this.tmp.set(0.2, 1.6, 7) : null);
      if (this.at >= 1.7 && this.at - dt < 1.7) cat.play('happy');
      if (this.at > 3.6) this.go('done');
    }

    // the light that comes out of it
    const want = this.part === 'ready' ? 0.2 + this.hits * 0.26 + Math.sin(t * 4) * 0.05 : this.part === 'open' ? clamp(1.25 - this.at * 0.28, 0.5, 1) : this.part === 'done' ? 0.5 : 0;
    this.shine.material.opacity = damp(this.shine.material.opacity, want, 8, dt);
    this.shine.position.copy(g.position).add(this.tmp.set(0, BOX.h + 0.12, 0.1));
    this.shine.scale.setScalar(1.7 + this.hits * 0.35 + (this.part === 'open' ? 2.2 * Math.exp(-this.at * 1.5) : 0));
    if (this.pillar.group.visible) {
      const u = this.at;
      const on = this.part === 'open' ? clamp(u / 0.12, 0, 1) * clamp((2.7 - u) / 1.1, 0, 1) : 0;
      this.pillar.u.uT.value = t;
      this.pillar.u.uOn.value = on;
      this.pillar.u.uGrow.value = easeOut(clamp(u / 0.5, 0, 1));
      if (this.part === 'done') this.pillar.group.visible = false;
    }

    cat.update(dt);

    /* ---- the parcel: in his mouth, or on the boards ---- */
    if (this.part === 'walk' || (this.part === 'put' && this.at < 0.45)) {
      root.updateWorldMatrix(true, true);
      this.mouth.set(0, -0.31, 0.06);
      cat.anchors.face.localToWorld(this.mouth);
      // it swings a little behind every step
      const push = this.part === 'walk' ? Math.sin(t * 9) * 7.5 * cat.walkAmount : 0;
      this.swingV += (push - this.swing * 46 - this.swingV * 3.4) * dt;
      this.swing += this.swingV * dt;
      g.rotation.set(0, root.rotation.y * 0.6, this.swing);
      const hang = BOX.h + 0.2;
      const low = this.part === 'put' ? smooth(clamp(this.at / 0.45, 0, 1)) : 0;
      if (low) g.rotation.z *= 1 - low;
      g.position.set(this.mouth.x + Math.sin(this.swing) * hang, lerp(this.mouth.y - Math.cos(this.swing) * hang, 0, low), this.mouth.z + 0.16);
    } else {
      this.hopV -= 15 * dt;
      this.hop += this.hopV * dt;
      if (this.hop < 0) {
        if (this.hopV < -1.2) {
          this.squash = Math.max(this.squash, 0.16);
          this.hopV *= -0.28;
        } else this.hopV = 0;
        this.hop = 0;
      }
      g.position.y = this.hop;
    }
    this.squash = damp(this.squash, 0, 9, dt);
    g.scale.set(1 + this.squash * 0.5, 1 - this.squash, 1 + this.squash * 0.5);
    const high = clamp(g.position.y / 1.3, 0, 1);
    this.shade.position.set(g.position.x, 0.008, g.position.z);
    (this.shade.material as THREE.MeshBasicMaterial).opacity = 0.62 * (1 - high * 0.7);
    this.catShade.position.set(root.position.x, 0.006, root.position.z - (this.part === 'walk' || this.part === 'put' ? 0.1 : 0));

    /* ---- the golden pieces: out of the box, round and round, and there they are ---- */
    if (this.pieces[0]?.group.visible) {
      const all = this.pieces.length;
      const since = this.part === 'open' ? this.at : this.at + 3.6;
      this.pieces.forEach((p, i) => {
        const at = since - i * 0.34;
        const u = clamp(at / 1.15, 0, 1);
        const e = easeOut(u);
        const x = (i - (all - 1) / 2) * 1.34;
        const o = p.group;
        o.position.set(lerp(g.position.x, x, smooth(u)), lerp(BOX.h * 0.4, 2.76 - this.low, e) + Math.sin(u * Math.PI) * 0.5 + Math.sin(t * 1.7 + i * 2) * 0.045 * u, lerp(g.position.z, 1.1, e));
        // (a short screen has less room between the words and his ears)
        o.scale.setScalar(Math.max(0.001, smooth(clamp(at / 0.4, 0, 1)) * (1 - this.low * 0.9)));
        // it slows down with its picture towards you, and never lies quite still
        o.rotation.set(Math.sin(t * 1.1 + i) * 0.05, (1 - easeOut(clamp(at / 2.1, 0, 1))) * Math.PI * 8 + Math.sin(t * 0.9 + i * 1.7) * 0.26 * u, Math.sin(t * 0.8 + i) * 0.035 + (i - (all - 1) / 2) * -0.09);
        p.halo.position.copy(o.position).add(this.tmp.set(0, 0, -0.35));
        p.halo.material.opacity = u * (0.62 + Math.sin(t * 2.6 + i) * 0.1);
        if (at >= 0 && at - dt < 0) sfx('djWhee', { pitch: 1 + i * 0.16, gain: 0.7 });
        if (at >= 1.15 && at - dt < 1.15) {
          sfx('djBigStar', { pitch: 1 + i * 0.12 });
          haptic('medium');
          this.stars.go(this.tmp.copy(o.position), 1.5, '#ffe27a');
          this.bits.burst(o.position, 26, ['#ffffff', '#ffe39a', '#ffc13a'], { size: 0.05, speed: 2.4, up: 1.6, max: 1.1 });
        }
      });
      // little sparks keep coming off them
      this.spark -= dt;
      if (this.spark < 0 && since > 1.6) {
        this.spark = 0.28;
        const o = this.pieces[Math.floor(Math.random() * all)].group.position;
        this.bits.burst(this.tmp.set(o.x + (Math.random() - 0.5) * 0.9, o.y + (Math.random() - 0.5) * 1.1, o.z + 0.1), 2, ['#fff6cf', '#ffd35e'], { size: 0.04, speed: 0.4, up: 0.5, max: 0.9 });
      }
    }

    /* ---- everything around it ---- */
    this.lamps.forEach((q, i) => q.update(dt, t, i * 1.7));
    this.coins.update(dt);
    this.bits.update(dt);
    this.stars.update(dt);
    this.air.u.uTime.value = t;
    this.back.u.uTime.value = t;
    const beam = 0.86 + 0.14 * Math.sin(t * 0.9);
    this.back.u.uBeam.value = beam;
    this.house.shine(beam, t);

    /* ---- the camera: low by the water at first, then it comes closer ---- */
    const near = this.part === 'walk' ? smooth(clamp((root.position.z - FROM) / (STOP - FROM), 0, 1)) : 1;
    const c = this.cam;
    const close = this.part === 'open' || this.part === 'done' ? 1 : 0;
    c.y = damp(c.y, lerp(0.95, 1.75, near) + close * 0.25, 2.6, dt);
    c.z = damp(c.z, lerp(6.6, 7.4, near) + close * 0.5, 2.6, dt);
    c.look = damp(c.look, lerp(1.35, 1.42, near) + close * (this.pieces.length ? 0.42 : 0.3), 2.6, dt);
    this.shakeT = Math.max(0, this.shakeT - dt);
    const s = this.shakeT * 0.1;
    this.camera.position.set(Math.sin(t * 0.35) * 0.1 + Math.sin(t * 71) * s, c.y + Math.sin(t * 83) * s, c.z);
    this.camera.lookAt(0, c.look - this.low, 0);
    this.camera.updateMatrixWorld();
    // the sea ends where the camera looks straight ahead
    this.tmp.set(this.camera.position.x, this.camera.position.y, -400).project(this.camera);
    this.back.u.uSea.value = this.tmp.y * 0.5 + 0.5;
    this.house.lampAt(this.tmp).project(this.camera);
    this.back.u.uLamp.value.set(this.tmp.x * 0.5 + 0.5, this.tmp.y * 0.5 + 0.5);
    const unit = (2 * 8.6 * Math.tan((this.camera.fov * Math.PI) / 360)) / this.tall;
    const px = Math.min(2, window.devicePixelRatio || 1) / unit;
    this.air.u.uPx.value = px;
    this.stars.pts.material.uniforms.uPx.value = px * 0.5;
  };

  /** is the finger on the present? (a roomy place around it) */
  hit(ndc: THREE.Vector2): boolean {
    this.tmp.copy(this.gift.group.position).setY(0.45).project(this.camera);
    return Math.hypot((ndc.x - this.tmp.x) * this.camera.aspect, ndc.y - this.tmp.y) < 0.42;
  }

  dispose() {
    this.cat.dispose();
    this.bits.dispose();
    disposeObject(this.scene);
  }
}
