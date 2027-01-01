/**
 * Everybody in the story. The family is made from Dudley himself: the same
 * bones and the same way of moving, with a coat of their own painted by a small
 * shader (stripes, a white chest, one white paw). People, the harbour dog and
 * the old moth are built from scratch.
 */
import * as THREE from 'three';
import { Cat, type CatPose } from '../cat/CatRig';
import { irisTexture, type Iris } from '../cat/textures';
import { ModelBuilder, contactShadow } from '../three/builder';
import { clamp, damp } from '../core/util';

export type Who = 'dudley' | 'klein' | 'mama' | 'papa' | 'marigold' | 'otis' | 'teal' | 'wren' | 'ambrose' | 'visser' | 'bakker' | 'ballonnenman' | 'kapitein' | 'bobijn';

/** something on the stage that can walk, look, talk and go to sleep */
export interface Actor {
  who: Who;
  root: THREE.Group;
  /** how high a balloon or an exclamation mark hangs above the ground */
  tall: number;
  cat?: Cat;
  update(dt: number, t: number): void;
  look(at: THREE.Vector3 | null): void;
  /** moves the mouth and the head for a while, as if saying something */
  say(seconds: number): void;
  pose(p: CatPose, dur?: number): void;
  dispose(): void;
}

/* ---------------- coats ---------------- */

interface Coat {
  base: string;
  /** the second colour, for stripes */
  second?: string;
  stripes?: number;
  white?: string;
  /** bits: 1 chest, 2 muzzle, 4 front left paw, 8 front right, 16 both back paws, 32 tip of the tail, 64 a blaze on the head */
  on?: number;
  sheen: string;
  nose: string;
  ear: string;
  iris: Iris;
  glow?: number;
  ears?: 'fold';
  /** how big, and how big the head is on that body */
  size: number;
  head?: number;
  fat?: number;
}
const COATS: Record<string, Coat> = {
  dudley: { base: '#16131c', sheen: '#6a5d94', nose: '#33212a', ear: '#6d4352', iris: 'amber', size: 1 },
  klein: { base: '#16131c', sheen: '#6a5d94', nose: '#3a2530', ear: '#7d4f60', iris: 'amber', size: 0.56, head: 1.2 },
  mama: { base: '#6f83a6', second: '#5a6c8f', stripes: 0.35, white: '#e8eef8', on: 1 | 2, sheen: '#b9cbea', nose: '#4a4f66', ear: '#c79aa4', iris: 'moss', glow: 0.24, size: 1.02 },
  papa: { base: '#c8562f', second: '#8f3519', stripes: 0.85, white: '#fff3e4', on: 1 | 2 | 4 | 8 | 64, sheen: '#ffb284', nose: '#d4707a', ear: '#e9a48e', iris: 'glade', glow: 0.2, size: 1.1 },
  marigold: { base: '#f08f2c', second: '#cf6614', stripes: 0.7, white: '#fff1da', on: 1 | 32, sheen: '#ffd08a', nose: '#e58a7c', ear: '#f7bd94', iris: 'moss', glow: 0.24, size: 0.62, head: 1.16 },
  otis: { base: '#8d8a84', second: '#55524f', stripes: 1, white: '#efece4', on: 2 | 16, sheen: '#cfcabf', nose: '#a86a6a', ear: '#cf9f98', iris: 'sun', glow: 0.24, size: 0.66, head: 1.12, fat: 1.3 },
  teal: { base: '#f1eee8', second: '#e2ddd6', stripes: 0.2, white: '#ffffff', on: 1 | 2, sheen: '#ffffff', nose: '#f0a5ae', ear: '#f6c3c8', iris: 'lagoon', glow: 0.4, size: 0.56, head: 1.2 },
  wren: { base: '#1b1720', sheen: '#7a6a9c', white: '#fbf6f2', on: 4, nose: '#f58fa8', ear: '#a8687c', iris: 'sapphire', glow: 0.34, size: 0.42, head: 1.34 },
};

const PATTERN = /* glsl */ `
varying vec3 vAt;
uniform vec3 uSecond;
uniform vec3 uWhite;
uniform float uStripes;
uniform int uOn;
uniform int uPart;
float wobble(vec3 p) { return sin(p.x * 9.0 + 1.3) * 0.5 + sin(p.y * 11.0 + p.z * 7.0) * 0.5; }
vec3 coat(vec3 c) {
  float s = 0.0;
  float w = 0.0;
  vec3 p = vAt;
  float n = wobble(p) * 0.022;
  if (uPart == 0) {
    // the body: bands around it, thinner towards the tummy
    s = smoothstep(0.35, 0.75, sin((p.y + n * 2.0 + abs(p.x) * 0.16) * 23.0)) * smoothstep(0.34, -0.1, p.z);
    if ((uOn & 1) != 0) w = smoothstep(0.1, 0.16, p.z - abs(p.x) * 0.55 - abs(p.y - 0.62) * 0.3 + n);
  } else if (uPart == 1) {
    // the head: an M between the ears and two lines over the cheeks
    float top = smoothstep(0.62, 0.72, p.y + n);
    s = top * smoothstep(0.2, 0.7, sin(abs(p.x + n) * 26.0 + 0.4)) * smoothstep(0.52, 0.34, abs(p.x));
    s = max(s, smoothstep(0.3, 0.8, sin((p.y + abs(p.x) * 0.4 + n) * 30.0)) * smoothstep(0.38, 0.5, abs(p.x)) * step(p.y, 0.5));
    if ((uOn & 2) != 0) w = smoothstep(0.03, 0.0, length(vec3(p.x * 0.82, (p.y - 0.17) * 1.1, p.z - 0.5)) - 0.27 + n);
    if ((uOn & 64) != 0) w = max(w, smoothstep(0.02, 0.0, abs(p.x) - 0.045 - max(0.0, 0.62 - p.y) * 0.22 + n) * step(0.1, p.z) * smoothstep(0.86, 0.72, p.y));
  } else if (uPart == 2) {
    // a leg: bands, and a sock
    s = smoothstep(0.2, 0.7, sin(p.y * 30.0 + n * 8.0)) * step(-0.56, p.y);
  } else if (uPart == 3) {
    s = smoothstep(0.1, 0.6, sin(length(p) * 21.0));
  }
  if (uPart == 4 || uPart == 5) w = uPart == 5 ? 1.0 : smoothstep(-0.53, -0.57, p.y + n);
  c = mix(c, uSecond, s * uStripes);
  return mix(c, uWhite, w);
}`;

function furOf(c: Coat) {
  const look = {
    uSecond: { value: new THREE.Color(c.second ?? c.base) },
    uWhite: { value: new THREE.Color(c.white ?? c.base) },
    uStripes: { value: c.stripes ?? 0 },
    uOn: { value: c.on ?? 0 },
  };
  const rim = new THREE.Color(c.sheen);
  return (part: number) => {
    const m = new THREE.MeshStandardMaterial({ color: c.base, roughness: 0.82, envMapIntensity: 0.55 });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, look, { uPart: { value: part }, uRim: { value: rim } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform vec3 uRim;${PATTERN}`)
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = coat(diffuseColor.rgb);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uRim * pow(clamp(1.0 - abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.6) * 0.34;');
    };
    m.customProgramCacheKey = () => 'familyCoat';
    return m;
  };
}

class CatActor implements Actor {
  cat: Cat;
  root: THREE.Group;
  tall: number;
  private mouth = 0;
  private talk = 0;
  private own: THREE.Material[] = [];
  constructor(
    public who: Who,
    c: Coat,
    sharp: boolean,
  ) {
    const cat = new Cat({ skin: 'original' }, { lod: sharp ? 'high' : 'low' });
    this.cat = cat;
    this.root = cat.root;
    const make = furOf(c);
    const fur = cat.furMaterial as THREE.Material;
    const parts = new Map<number, THREE.Material>();
    const of = (n: number) => {
      let m = parts.get(n);
      if (!m) parts.set(n, (m = make(n)));
      return m;
    };
    const on = c.on ?? 0;
    const dress = (o: THREE.Object3D, n: number) =>
      o.traverse((x) => {
        const m = x as THREE.Mesh;
        if (m.isMesh && m.material === fur) m.material = of(n);
      });
    dress(cat.torso, 0);
    dress(cat.head, 1);
    dress(cat.legs.FL, on & 4 ? 4 : 2);
    dress(cat.legs.FR, on & 8 ? 4 : 2);
    dress(cat.legs.BL, on & 16 ? 4 : 2);
    dress(cat.legs.BR, on & 16 ? 4 : 2);
    for (const m of [cat.pawBL, cat.pawBR]) m.material = of(on & 16 ? 5 : 6);
    for (const m of [cat.haunchL, cat.haunchR]) m.material = of(6);
    cat.tail.mesh.material = of(3);
    cat.tail.base.material = of(6);
    cat.tail.tip.material = of(on & 32 ? 5 : 6);
    this.own = [...parts.values()];
    // nose, inner ears and eyes
    cat.head.traverse((x) => {
      const m = x as THREE.Mesh;
      const mat = m.material as THREE.MeshStandardMaterial | undefined;
      if (!m.isMesh || !mat?.color) return;
      const hex = mat.color.getHexString();
      if (hex === '33212a') mat.color.set(c.nose);
      else if (hex === '6d4352') mat.color.set(c.ear);
      if (mat.emissiveMap) {
        mat.map = mat.emissiveMap = irisTexture(c.iris);
        mat.emissiveIntensity = c.glow ?? 0.32;
      }
    });
    cat.root.scale.setScalar(c.size);
    cat.headInner.scale.setScalar(c.head ?? 1);
    this.fat = c.fat ?? 1;
    this.tall = (1.1 + 1.05 * (c.head ?? 1)) * c.size;
    // small cats move quicker
    cat.walkSpeed = 1 / Math.sqrt(c.size);
  }
  private fat: number;
  update(dt: number) {
    const { cat } = this;
    if (this.talk > 0) {
      this.talk -= dt;
      this.mouth = Math.abs(Math.sin(performance.now() / 74)) * 0.55 * clamp(this.talk * 4, 0, 1);
    } else this.mouth = damp(this.mouth, 0, 14, dt);
    cat.act.mouth = this.mouth;
    cat.act.pitch = this.talk > 0 ? Math.sin(performance.now() / 190) * 0.05 : damp(cat.act.pitch, 0, 8, dt);
    cat.update(dt);
    if (this.fat !== 1) cat.torsoScaled.scale.x *= this.fat;
  }
  look(at: THREE.Vector3 | null) {
    this.cat.lookAt(at);
  }
  say(s: number) {
    this.talk = s;
  }
  pose(p: CatPose, dur?: number) {
    this.cat.setPose(p, dur);
  }
  dispose() {
    this.cat.dispose();
    for (const m of this.own) m.dispose();
  }
}

/* ---------------- people ---------------- */

interface Person {
  jumper: string;
  deep: string;
  legs: string;
  hair: string;
  beard?: string;
  hat: 'cap' | 'rain' | 'baker' | 'top';
  hatColor: string;
  apron?: string;
  stripes?: string;
  glasses?: boolean;
  wide?: number;
}
const PEOPLE: Record<string, Person> = {
  ambrose: { jumper: '#33569c', deep: '#223d78', legs: '#4a4038', hair: '#eceef2', beard: '#f2f3f6', hat: 'cap', hatColor: '#26324a', glasses: true },
  visser: { jumper: '#e8b92f', deep: '#b98716', legs: '#3c4a44', hair: '#7a4a2a', beard: '#8a5530', hat: 'rain', hatColor: '#e2ae22', wide: 1.16 },
  bakker: { jumper: '#f6efe4', deep: '#d9cbb8', legs: '#5a6a86', hair: '#4a342a', hat: 'baker', hatColor: '#ffffff', apron: '#e9899a', wide: 1.24 },
  ballonnenman: { jumper: '#c4436a', deep: '#8f2b4c', legs: '#37507a', hair: '#2f2434', beard: '', hat: 'top', hatColor: '#3a2f55', stripes: '#ffe2a8' },
};
class PersonActor implements Actor {
  root = new THREE.Group();
  tall = 4.5;
  private body = new THREE.Group();
  private head = new THREE.Group();
  private arms: THREE.Group[] = [];
  private lids: THREE.Mesh[] = [];
  private jaw!: THREE.Mesh;
  private talk = 0;
  private blink = 2;
  private at: THREE.Vector3 | null = null;
  /** 0 standing, 1 crouching, for who bends down to a cat */
  bend = 0;
  /** an arm that reaches out (0 to 1) */
  reach = 0;
  walk = 0;
  private bendNow = 0;
  private reachNow = 0;
  private step = 0;
  private feet: THREE.Object3D[] = [];
  private own: THREE.Object3D[] = [];
  constructor(public who: Who) {
    const p = PEOPLE[who];
    const wide = p.wide ?? 1;
    this.root.add(this.body);
    const shadow = contactShadow(2.3 * wide, 1.7, 0.75);
    this.root.add(shadow);
    for (const s of [1, -1]) {
      const b = new ModelBuilder();
      b.cyl(0.25, 0.22, 1.2, { y: 0.78, color: p.legs, finish: 'fabric' });
      b.sphere(0.3, { y: 0.16, z: 0.1, sy: 0.55, sz: 1.4, color: '#2c2430', top: '#4a3d4c', finish: 'satin' });
      const g = b.build('leg');
      g.position.set(0.29 * s * wide, 0, 0);
      this.feet.push(g);
      this.root.add(g);
    }
    const t = new ModelBuilder();
    t.lathe([[0.001, 1.12], [0.62, 1.12], [0.74, 1.3], [0.76, 1.8], [0.68, 2.35], [0.5, 2.78], [0.27, 2.98], [0.001, 3.0]].map(([r, y]) => [r * wide, y] as [number, number]), { color: p.deep, top: p.jumper, finish: 'fabric', seg: 30 });
    t.torus(0.62 * wide, 0.085, { y: 1.18, rx: Math.PI / 2, color: p.deep, finish: 'fabric' });
    t.torus(0.3, 0.12, { y: 2.98, rx: Math.PI / 2, color: p.jumper, finish: 'fabric' });
    // knitted ribs
    if (who === 'ambrose') for (let i = -4; i <= 4; i++) t.tube([0, 1, 2, 3].map((k) => { const y = 1.35 + k * 0.45, a = i * 0.26, r = [0.755, 0.765, 0.7, 0.53][k]; return new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r + 0.008); }), 0.024, { color: '#4a70ba', finish: 'fabric' });
    if (p.stripes) for (let i = -3; i <= 3; i++) t.tube([0, 1, 2, 3].map((k) => { const y = 1.3 + k * 0.45, a = i * 0.36, r = [0.755, 0.765, 0.7, 0.53][k]; return new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r); }), 0.05, { color: p.stripes, finish: 'fabric' });
    if (p.apron) t.sphere(0.79 * wide, { y: 1.72, sy: 0.9, phi: [Math.PI * 0.18, Math.PI * 0.64], color: p.apron, finish: 'fabric' });
    if (who === 'visser') for (const y of [1.5, 1.95, 2.4]) t.sphere(0.06, { y, z: 0.78 * wide - (y > 2.2 ? 0.14 : 0), color: '#4a3a20', finish: 'gloss' });
    this.body.add(t.build('torso'));
    for (const s of [1, -1]) {
      const a = new ModelBuilder();
      a.capsule(0.19, 0.92, { y: -0.5, color: p.deep, top: p.jumper, finish: 'fabric' });
      a.torus(0.17, 0.06, { y: -1.0, rx: Math.PI / 2, color: p.deep, finish: 'fabric' });
      a.sphere(0.185, { y: -1.18, sy: 1.1, color: '#f0c0a2', top: '#f6cdb2', finish: 'satin' });
      const g = a.build('arm');
      g.position.set(0.56 * s * wide, 2.62, 0);
      g.rotation.z = 0.2 * s;
      this.arms.push(g);
      this.body.add(g);
    }
    // the head: round and kind, with very small eyes
    const h = new ModelBuilder();
    h.sphere(0.55, { y: 0.48, sy: 1.04, color: '#efbd9f', top: '#f7d2ba', finish: 'satin', seg: 28 });
    for (const s of [1, -1]) {
      h.sphere(0.12, { x: 0.54 * s, y: 0.46, sx: 0.55, color: '#eab092', finish: 'satin' });
      h.sphere(0.13, { x: 0.28 * s, y: 0.33, z: 0.42, sz: 0.4, color: '#f2a08c', finish: 'satin' });
      h.sphere(0.056, { x: 0.19 * s, y: 0.54, z: 0.505, sz: 0.6, color: '#2b1d28', finish: 'gloss', seg: 12 });
      h.sphere(0.018, { x: 0.19 * s - 0.018, y: 0.562, z: 0.545, color: '#ffffff', finish: 'glow', seg: 8 });
      h.capsule(0.04, 0.16, { x: 0.2 * s, y: 0.7, z: 0.47, rz: Math.PI / 2 + 0.16 * s, color: p.beard || p.hair, finish: 'fabric' });
      if (p.glasses) h.torus(0.125, 0.014, { x: 0.19 * s, y: 0.53, z: 0.56, color: '#d9a441', finish: 'metal' });
      // hair around the ears
      h.sphere(0.2, { x: 0.45 * s, y: 0.62, z: -0.1, sy: 1.2, color: p.hair, finish: 'fabric' });
    }
    if (p.glasses) h.capsule(0.013, 0.1, { y: 0.55, z: 0.57, rz: Math.PI / 2, color: '#d9a441', finish: 'metal' });
    h.sphere(0.14, { y: 0.42, z: 0.55, sy: 0.9, color: '#ec9f88', top: '#f4b49e', finish: 'satin' });
    h.sphere(0.5, { y: 0.5, z: -0.11, color: p.hair, finish: 'fabric' });
    if (p.beard) {
      for (let i = 0; i < 9; i++) {
        const a = ((i - 4) / 4) * 1.15;
        h.sphere(0.2 - Math.abs(i - 4) * 0.012, { x: Math.sin(a) * 0.46, y: 0.15 + Math.abs(i - 4) * 0.045, z: Math.cos(a) * 0.44 - 0.02, color: p.beard, finish: 'fabric' });
      }
      h.sphere(0.25, { y: -0.03, z: 0.38, sy: 1.1, color: p.beard, finish: 'fabric' });
    }
    if (p.beard !== undefined) for (const s of [1, -1]) h.sphere(0.13, { x: 0.12 * s, y: 0.3, z: 0.56, sx: 1.4, sy: 0.55, sz: 0.7, rz: -0.25 * s, color: p.beard || p.hair, finish: 'fabric' });
    const hc = p.hatColor;
    if (p.hat === 'cap') {
      h.sphere(0.6, { y: 0.68, sy: 0.66, theta: [0, Math.PI / 2], color: hc, top: '#3a4a68', finish: 'fabric' });
      h.cyl(0.6, 0.57, 0.16, { y: 0.72, color: '#1b2538', finish: 'fabric' });
      h.sphere(0.5, { y: 0.66, z: 0.36, sy: 0.12, sz: 0.72, color: '#15151f', finish: 'gloss' });
      h.torus(0.09, 0.022, { y: 0.84, z: 0.57, color: '#f2c04e', finish: 'metal' });
      h.sphere(0.04, { y: 0.84, z: 0.58, color: '#f2c04e', finish: 'metal' });
    } else if (p.hat === 'rain') {
      h.sphere(0.6, { y: 0.66, sy: 0.82, theta: [0, Math.PI / 2], color: hc, top: '#f8d45c', finish: 'gloss' });
      h.sphere(0.86, { y: 0.66, z: -0.12, sy: 0.16, color: '#c89416', top: hc, finish: 'gloss' });
    } else if (p.hat === 'baker') {
      h.cyl(0.52, 0.5, 0.34, { y: 0.92, color: hc, finish: 'fabric' });
      for (let i = 0; i < 7; i++) h.sphere(0.3, { x: Math.cos((i / 7) * 6.283) * 0.32, z: Math.sin((i / 7) * 6.283) * 0.32, y: 1.22, color: '#f3ece2', top: '#ffffff', finish: 'fabric' });
      h.sphere(0.36, { y: 1.36, color: '#ffffff', finish: 'fabric' });
    } else {
      h.cyl(0.46, 0.42, 0.62, { y: 1.12, color: hc, finish: 'fabric' });
      h.cyl(0.74, 0.74, 0.07, { y: 0.84, color: hc, finish: 'fabric' });
      h.cyl(0.445, 0.44, 0.14, { y: 0.96, color: '#f2c04e', finish: 'fabric' });
    }
    this.head.add(h.build('head'));
    this.jaw = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), new THREE.MeshStandardMaterial({ color: '#7a2f3a', roughness: 0.7 }));
    this.jaw.position.set(0, 0.2, 0.56);
    this.jaw.scale.set(1, 0.05, 0.5);
    this.head.add(this.jaw);
    const lidMat = new THREE.MeshStandardMaterial({ color: '#f2c4a8', roughness: 0.6 });
    for (const s of [1, -1]) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.066, 12, 8), lidMat);
      l.position.set(0.19 * s, 0.54, 0.505);
      l.scale.set(1.05, 1, 0.75);
      l.visible = false;
      this.lids.push(l);
      this.head.add(l);
    }
    this.head.position.y = 2.98;
    this.body.add(this.head);
    this.own = [this.root];
    this.root.scale.setScalar(1.06);
  }
  update(dt: number, t: number) {
    this.talk = Math.max(0, this.talk - dt);
    const say = this.talk > 0 ? Math.abs(Math.sin(t * 11)) * Math.min(1, this.talk * 4) : 0;
    this.jaw.scale.y = 0.05 + say * 0.8;
    this.jaw.visible = say > 0.05;
    this.blink -= dt;
    if (this.blink < 0) this.blink = 2 + Math.random() * 3.5;
    for (const l of this.lids) l.visible = this.blink < 0.13;
    this.bendNow = damp(this.bendNow, this.bend, 4, dt);
    this.reachNow = damp(this.reachNow, this.reach, 5, dt);
    const b = this.bendNow;
    const br = Math.sin(t * 1.5) * 0.012;
    this.body.position.y = -b * 1.05 + br;
    this.body.rotation.x = b * 0.32;
    this.step += dt * 7 * this.walk;
    this.feet.forEach((f, i) => {
      f.scale.y = 1 - b * 0.5;
      f.position.z = Math.sin(this.step + i * Math.PI) * 0.34 * this.walk;
    });
    this.arms.forEach((a, i) => {
      const s = i ? -1 : 1;
      a.rotation.x = Math.sin(t * 1.5 + i) * 0.03 - Math.sin(this.step + i * Math.PI) * 0.4 * this.walk - (i ? 0 : this.reachNow * 1.25) - say * 0.12 * (i ? 1 : 0.4) - b * 0.3;
      a.rotation.z = (0.2 + say * 0.06) * s;
    });
    let yaw = 0;
    let pitch = 0;
    if (this.at) {
      const d = this.root.worldToLocal(this.at.clone()).sub(new THREE.Vector3(0, 3.3, 0));
      yaw = clamp(Math.atan2(d.x, d.z), -0.8, 0.8);
      pitch = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.4, 0.55);
    }
    this.head.rotation.y = damp(this.head.rotation.y, yaw, 4, dt);
    this.head.rotation.x = damp(this.head.rotation.x, pitch * 0.8 - b * 0.1 + say * 0.06, 5, dt);
    this.head.rotation.z = Math.sin(t * 0.8) * 0.03;
  }
  look(at: THREE.Vector3 | null) {
    this.at = at ? at.clone() : null;
  }
  say(s: number) {
    this.talk = s;
  }
  pose() {}
  dispose() {
    for (const o of this.own) o.traverse((x) => (x as THREE.Mesh).geometry?.dispose());
  }
}

/* ---------------- the harbour dog ---------------- */

export class DogActor implements Actor {
  who: Who = 'kapitein';
  root = new THREE.Group();
  tall = 3.1;
  private head = new THREE.Group();
  private jaw = new THREE.Group();
  private lids: THREE.Mesh[] = [];
  private ears: THREE.Group[] = [];
  private tail = new THREE.Group();
  private body = new THREE.Group();
  /** 1: both eyes open and the head up */
  awake = 0;
  private now = 0;
  private bark = 0;
  private at: THREE.Vector3 | null = null;
  constructor() {
    const C = { base: '#7a4a28', top: '#9a6336', dark: '#4c2c18', cream: '#e7c79a' };
    const b = new ModelBuilder();
    b.sphere(1, { x: -0.5, y: 0.72, sx: 1.7, sy: 0.74, sz: 0.92, color: C.base, top: C.top, finish: 'fabric', seg: 30 });
    b.sphere(0.86, { x: 0.72, y: 0.8, sx: 1, sy: 0.92, sz: 0.94, color: C.base, top: C.top, finish: 'fabric', seg: 26 });
    b.sphere(0.72, { x: 0.98, y: 0.62, sx: 0.8, sy: 0.85, sz: 0.86, color: C.cream, finish: 'fabric' });
    b.sphere(0.66, { x: -1.55, y: 0.62, sx: 1, sy: 0.92, sz: 1.1, color: C.base, top: C.top, finish: 'fabric' });
    for (const s of [1, -1]) {
      b.capsule(0.27, 0.95, { x: 1.55, y: 0.27, z: 0.5 * s, rz: Math.PI / 2, color: C.base, finish: 'fabric' });
      b.sphere(0.33, { x: 2.14, y: 0.27, z: 0.5 * s, sy: 0.8, sx: 1.15, color: C.cream, finish: 'fabric' });
      b.capsule(0.22, 0.5, { x: -1.15, y: 0.24, z: 0.92 * s, rz: Math.PI / 2, color: C.base, finish: 'fabric' });
      b.sphere(0.27, { x: -0.72, y: 0.22, z: 0.94 * s, sy: 0.75, color: C.cream, finish: 'fabric' });
    }
    b.torus(0.66, 0.1, { x: 1.08, y: 1.16, rx: -Math.PI / 2, ry: 0.95, color: '#b8322e', finish: 'satin' });
    this.body.add(b.build('dog'));
    const h = new ModelBuilder();
    h.sphere(0.72, { y: 0.1, sy: 0.9, color: C.base, top: C.top, finish: 'fabric', seg: 28 });
    h.sphere(0.5, { z: 0.62, y: -0.1, sx: 0.94, sy: 0.72, sz: 1.05, color: C.cream, finish: 'fabric', seg: 24 });
    h.sphere(0.2, { z: 1.08, y: 0.08, sx: 1.25, sy: 0.8, color: '#1d1418', finish: 'gloss' });
    for (const s of [1, -1]) {
      h.sphere(0.3, { x: 0.22 * s, z: 0.84, y: -0.26, sy: 0.8, color: C.cream, finish: 'fabric' });
      h.sphere(0.105, { x: 0.3 * s, y: 0.3, z: 0.6, color: '#1a1016', finish: 'gloss', seg: 14 });
      h.sphere(0.03, { x: 0.3 * s - 0.03, y: 0.345, z: 0.69, color: '#ffffff', finish: 'glow', seg: 8 });
      h.capsule(0.06, 0.2, { x: 0.3 * s, y: 0.52, z: 0.56, rz: Math.PI / 2 - 0.3 * s, color: C.dark, finish: 'fabric' });
    }
    this.head.add(h.build('head'));
    const lid = new THREE.MeshStandardMaterial({ color: '#84522d', roughness: 0.9 });
    for (const s of [1, -1]) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 10), lid);
      l.position.set(0.3 * s, 0.3, 0.605);
      this.lids.push(l);
      this.head.add(l);
      const e = new ModelBuilder();
      e.sphere(0.34, { y: -0.36, sx: 0.34, sy: 1.25, sz: 0.86, color: C.dark, top: '#633a20', finish: 'fabric' });
      const g = e.build('ear');
      g.position.set(0.66 * s, 0.4, 0.02);
      this.ears.push(g);
      this.head.add(g);
    }
    const j = new ModelBuilder();
    j.sphere(0.34, { z: 0.34, sy: 0.4, sz: 1.15, color: C.base, finish: 'fabric' });
    j.sphere(0.24, { z: 0.38, y: 0.08, sy: 0.25, sz: 1.2, color: '#e8748c', finish: 'satin' });
    this.jaw.add(j.build('jaw'));
    this.jaw.position.set(0, -0.34, 0.42);
    this.head.add(this.jaw);
    this.head.position.set(1.42, 1.5, 0);
    this.head.rotation.y = Math.PI / 2;
    const tl = new ModelBuilder();
    tl.tube([new THREE.Vector3(0, 0, 0), new THREE.Vector3(-0.5, 0.12, 0), new THREE.Vector3(-0.95, 0.42, 0)], 0.13, { color: C.base, finish: 'fabric' });
    this.tail.add(tl.build('tail'));
    this.tail.position.set(-2.05, 0.7, 0);
    this.body.add(this.head, this.tail);
    this.root.add(this.body, contactShadow(5.4, 3, 0.8));
  }
  /** one bark, and everybody is gone */
  woof() {
    this.bark = 0.5;
  }
  update(dt: number, t: number) {
    this.now = damp(this.now, this.awake, 7, dt);
    const a = this.now;
    this.bark = Math.max(0, this.bark - dt);
    const open = Math.sin(clamp(this.bark / 0.5, 0, 1) * Math.PI);
    this.body.scale.y = 1 + Math.sin(t * 1.6) * 0.018 * (1 - a) + open * 0.05;
    this.head.position.y = 0.92 + a * 0.68 + open * 0.16;
    this.head.rotation.x = (1 - a) * 0.16 - open * 0.35;
    let yaw = Math.PI / 2;
    if (this.at && a > 0.3) {
      const d = this.root.worldToLocal(this.at.clone()).sub(this.head.position);
      yaw = clamp(Math.atan2(d.x, d.z), -0.5, Math.PI);
    }
    this.head.rotation.y = damp(this.head.rotation.y, yaw, 5, dt);
    this.jaw.rotation.x = open * 0.7;
    // one eye sleeps lighter than the other
    this.lids.forEach((l, i) => (l.scale.y = 1 - clamp(i ? a * 1.6 - 0.6 : a * 1.6, 0, 1) * 0.92));
    this.lids.forEach((l, i) => (l.position.y = 0.3 + clamp(i ? a * 1.6 - 0.6 : a * 1.6, 0, 1) * 0.1));
    this.ears.forEach((e, i) => (e.rotation.z = (i ? 1 : -1) * (-0.12 - a * 0.16 - open * 0.5) + Math.sin(t * 1.1 + i) * 0.02));
    this.tail.rotation.y = Math.sin(t * (2 + a * 7)) * (0.1 + a * 0.3);
  }
  look(at: THREE.Vector3 | null) {
    this.at = at ? at.clone() : null;
  }
  say(s: number) {
    this.bark = Math.min(0.5, s);
  }
  pose() {}
  dispose() {
    this.root.traverse((x) => (x as THREE.Mesh).geometry?.dispose());
  }
}

/* ---------------- the old moth ---------------- */

function wingTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(0, 180, 10, 40, 150, 260);
  grd.addColorStop(0, '#8a7150');
  grd.addColorStop(0.45, '#b99c72');
  grd.addColorStop(0.8, '#d9c29a');
  grd.addColorStop(1, '#8a6a48');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  // he has lived in a quilt for so long that his wings look like one
  g.globalAlpha = 0.5;
  for (const [x, y, w, h, k] of [[60, 30, 74, 62, '#6f5a86'], [138, 62, 66, 58, '#a8624a'], [72, 104, 70, 60, '#4f6a86'], [150, 132, 60, 56, '#8a7a4a']] as const) {
    g.fillStyle = k;
    g.fillRect(x, y, w, h);
  }
  g.globalAlpha = 0.9;
  g.strokeStyle = '#fff0d2';
  g.lineWidth = 3;
  g.setLineDash([9, 7]);
  for (const [x, y, w, h] of [[60, 30, 74, 62], [138, 62, 66, 58], [72, 104, 70, 60], [150, 132, 60, 56]] as const) g.strokeRect(x + 5, y + 5, w - 10, h - 10);
  g.setLineDash([]);
  g.fillStyle = '#4a3a2c';
  g.beginPath();
  g.arc(176, 92, 15, 0, 7);
  g.fill();
  g.fillStyle = '#f6e2b0';
  g.beginPath();
  g.arc(176, 92, 7, 0, 7);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
let wing: THREE.Texture | null = null;
export class MothActor implements Actor {
  who: Who = 'bobijn';
  root = new THREE.Group();
  tall = 1;
  private body = new THREE.Group();
  private wings: { g: THREE.Group; s: number; low: boolean }[] = [];
  private feelers: THREE.Group[] = [];
  private talk = 0;
  private beat = 0;
  /** flying, or sitting somewhere with folded wings */
  fly = true;
  /** wings inside out after a gust */
  ruffled = 0;
  private air = 1;
  constructor() {
    wing ??= wingTexture();
    const b = new ModelBuilder();
    b.sphere(0.2, { y: -0.16, sy: 1.5, sz: 0.95, color: '#6b573f', top: '#a8916c', finish: 'fabric' });
    for (let i = 0; i < 3; i++) b.torus(0.17 - i * 0.022, 0.026, { y: -0.16 - i * 0.1, rx: Math.PI / 2, color: '#5a4834', finish: 'fabric' });
    b.sphere(0.22, { y: 0.12, color: '#c9b48c', top: '#e9dabb', finish: 'fabric' });
    for (let i = 0; i < 9; i++) b.sphere(0.075, { x: Math.cos(i * 0.7) * 0.17, z: Math.sin(i * 0.7) * 0.17, y: 0.2, color: '#f2e6cb', finish: 'fabric', seg: 10 });
    b.sphere(0.19, { y: 0.36, z: 0.04, color: '#9a825e', top: '#c6ae86', finish: 'fabric' });
    for (const s of [1, -1]) {
      b.sphere(0.068, { x: 0.088 * s, y: 0.4, z: 0.185, color: '#1c1218', finish: 'gloss', seg: 14 });
      b.sphere(0.02, { x: 0.088 * s - 0.02, y: 0.43, z: 0.245, color: '#ffffff', finish: 'glow', seg: 8 });
      b.torus(0.088, 0.011, { x: 0.088 * s, y: 0.4, z: 0.215, color: '#e2b24a', finish: 'metal' });
      for (let i = 0; i < 2; i++) b.capsule(0.018, 0.16, { x: (0.1 + i * 0.05) * s, y: -0.06 - i * 0.14, z: 0.16, rx: 0.9, rz: 0.4 * s, color: '#5a4834', finish: 'fabric' });
    }
    // a knitted scarf: he feels the cold
    b.torus(0.155, 0.055, { y: 0.25, rx: Math.PI / 2, color: '#8a5fb8', finish: 'fabric' });
    b.capsule(0.05, 0.18, { x: 0.08, y: 0.12, z: 0.2, rz: 0.2, color: '#7a4fa8', finish: 'fabric' });
    this.body.add(b.build('moth'));
    const mat = new THREE.MeshStandardMaterial({ map: wing, side: THREE.DoubleSide, roughness: 0.9, emissive: '#7a6248', emissiveIntensity: 0.16 });
    const shape = (up: boolean) => {
      const s = new THREE.Shape();
      if (up) {
        s.moveTo(0, 0);
        s.bezierCurveTo(0.12, 0.36, 0.5, 0.66, 0.86, 0.6);
        s.bezierCurveTo(0.98, 0.5, 0.86, 0.1, 0.58, -0.02);
        s.bezierCurveTo(0.36, -0.1, 0.12, -0.1, 0, 0);
      } else {
        s.moveTo(0, 0);
        s.bezierCurveTo(0.24, 0.1, 0.56, 0.04, 0.62, -0.18);
        s.bezierCurveTo(0.6, -0.46, 0.3, -0.56, 0.14, -0.4);
        s.bezierCurveTo(0.04, -0.26, 0, -0.1, 0, 0);
      }
      const g = new THREE.ShapeGeometry(s, 16);
      const p = g.getAttribute('position');
      const uv = g.getAttribute('uv') as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        uv.setXY(i, p.getX(i) / 0.98, (p.getY(i) + 0.58) / 1.26);
        p.setZ(i, -Math.pow(p.getX(i), 2) * 0.16);
      }
      g.computeVertexNormals();
      return g;
    };
    for (const low of [true, false])
      for (const s of [1, -1]) {
        const g = new THREE.Group();
        const m = new THREE.Mesh(shape(!low), mat);
        m.castShadow = true;
        m.scale.x = s;
        g.add(m);
        g.position.set(0.1 * s, low ? 0.04 : 0.12, -0.08 - (low ? 0.02 : 0));
        this.wings.push({ g, s, low });
        this.body.add(g);
      }
    for (const s of [1, -1]) {
      const f = new ModelBuilder();
      const pts = [0, 1, 2, 3].map((i) => new THREE.Vector3(s * (0.03 + i * 0.06), i * 0.1, 0.03 * i));
      f.tube(pts, 0.011, { color: '#6b573f', finish: 'fabric' });
      for (let i = 1; i < 8; i++) for (const k of [1, -1]) f.capsule(0.009, 0.07, { x: s * (0.03 + i * 0.024) + k * 0.03, y: i * 0.04, z: 0.011 * i, rz: k * -0.9, color: '#8a7350', finish: 'fabric' });
      const g = f.build('feeler');
      g.position.set(0.06 * s, 0.5, 0.08);
      this.feelers.push(g);
      this.body.add(g);
    }
    this.root.add(this.body);
  }
  update(dt: number, t: number) {
    this.talk = Math.max(0, this.talk - dt);
    this.air = damp(this.air, this.fly ? 1 : 0, 5, dt);
    this.ruffled = Math.max(0, this.ruffled - dt);
    this.beat += dt * (3 + this.air * 21 + (this.ruffled > 0 ? 24 : 0));
    const flap = Math.sin(this.beat) * 0.72 * this.air;
    for (const w of this.wings) {
      w.g.rotation.y = w.s * (-0.2 - flap - (1 - this.air) * 0.95 + (this.talk > 0 ? Math.sin(t * 13) * 0.07 : 0));
      w.g.rotation.z = w.s * (1 - this.air) * (w.low ? 0.1 : -0.5);
    }
    this.body.position.y = 0.5 + Math.sin(this.beat * 0.5) * 0.06 * this.air + (this.talk > 0 ? Math.abs(Math.sin(t * 9)) * 0.03 : 0);
    this.body.rotation.z = Math.sin(t * 1.7) * 0.1 * this.air;
    this.body.rotation.x = Math.sin(t * 2.3) * 0.05;
    this.feelers.forEach((f, i) => (f.rotation.z = Math.sin(t * 2.1 + i) * 0.1 + (this.talk > 0 ? Math.sin(t * 15 + i) * 0.08 : 0)));
  }
  look(at: THREE.Vector3 | null) {
    if (at) this.root.rotation.y = clamp(Math.atan2(at.x - this.root.position.x, at.z - this.root.position.z), -0.7, 0.7);
  }
  say(s: number) {
    this.talk = s;
  }
  pose() {}
  dispose() {
    this.root.traverse((x) => (x as THREE.Mesh).geometry?.dispose());
  }
}

/** `sharp`: seen from close by */
export function actor(who: Who, sharp = false): Actor {
  if (who === 'bobijn') return new MothActor();
  if (who === 'kapitein') return new DogActor();
  if (PEOPLE[who]) return new PersonActor(who);
  const a = new CatActor(who, COATS[who], sharp);
  if (who === 'papa') pilotCap(a.cat);
  return a;
}
export type { PersonActor };

/** papa is the harbour's pilot, and wants everybody to see it */
function pilotCap(cat: Cat) {
  const b = new ModelBuilder();
  b.sphere(0.46, { y: 0.02, sy: 0.5, theta: [0, Math.PI / 2], color: '#2a3c66', top: '#3f5a92', finish: 'fabric' });
  b.sphere(0.56, { y: 0.16, sy: 0.24, color: '#33497a', top: '#4a69a8', finish: 'fabric' });
  b.cyl(0.45, 0.43, 0.13, { y: 0.02, color: '#1c2947', finish: 'fabric' });
  b.sphere(0.4, { y: -0.03, z: 0.28, sy: 0.12, sz: 0.72, color: '#10131c', finish: 'gloss' });
  b.torus(0.07, 0.018, { y: 0.08, z: 0.445, color: '#ffd05a', finish: 'metal' });
  b.capsule(0.016, 0.1, { y: 0.06, z: 0.45, color: '#ffd05a', finish: 'metal' });
  const g = b.build('cap');
  g.position.set(0.04, -0.04, 0.02);
  g.rotation.set(-0.06, 0, -0.1);
  cat.anchors.headTop.add(g);
}
