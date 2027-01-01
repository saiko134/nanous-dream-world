/**
 * The dream garden at the top of the main menu: Dudley on his velvet cushion
 * above the clouds, between blossom trees, with the dream castle in the
 * distance. It is a toy as well: shake the trees, switch the lantern, squash
 * the cushion, tap the castle for fireworks, or catch the little plane.
 * Since the season with the moon it is evening there: a deep sky with stars,
 * so that Dudley and the logo stand out.
 */
import * as THREE from 'three';
import { sfx } from '../core/feedback';
import { clamp, mulberry32 } from '../core/util';
import { MOON_ON } from '../config/seasons';
import { ModelBuilder, contactShadow, heartShape, type PartOpts } from '../three/builder';
import type { EnvBuild } from './environments';

/** the lowest thing in the picture, at Dudley's place */
const LOW = -0.95;
/** the camera looks at this height; the lens shifts for the rest */
const EYE = 1.13;
const FAR = 8.6;
/** the castle and its hill stand this far behind him */
const CASTLE = -13;
/** things that far away look this much smaller */
const farther = (z: number) => (FAR - z) / FAR;

/** in the evening everything takes on the colour of the sky */
const DUSK = MOON_ON;
const NIGHT = new THREE.Color('#2b0f74');
const shade = (c: THREE.ColorRepresentation, k: number) => new THREE.Color(c).lerp(NIGHT, k);
export class EveningBuilder extends ModelBuilder {
  private k: number;
  /** `k`: how much of the evening is in it, 0–1 */
  constructor(k: number, thrifty = false) {
    super(thrifty);
    this.k = DUSK ? k : 0;
  }
  add(geo: THREE.BufferGeometry, o: PartOpts = {}): this {
    if (!this.k || o.finish === 'glow') return super.add(geo, o);
    // what faces the sky keeps more of its colour than what faces the ground
    return super.add(geo, { ...o, color: shade(o.color ?? '#ffffff', this.k), top: o.top === undefined ? undefined : shade(o.top, this.k * 0.55) });
  }
}

/** Dudley's place in the picture, in pixels from the left (`--cat` in goals.css is the same place) */
export const dudleyAt = (w: number) => w / 2 + (DUSK ? Math.min(w * 0.05, 54) : Math.min(w * 0.085, 92));

/* ---------------- the sky ---------------- */

/** Deep purple with stars at the top, a glow around Dudley and the last light behind the castle. */
const EVENING = `
  uniform float uTime; uniform vec2 uSun; uniform float uCat; uniform float uAspect; varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  void main(){
    vec2 q = vec2(vUv.x * uAspect, vUv.y);
    vec3 top = vec3(0.115, 0.045, 0.300), high = vec3(0.270, 0.110, 0.560), mid = vec3(0.690, 0.270, 0.680), low = vec3(0.98, 0.480, 0.600);
    vec3 c = mix(low, mid, smoothstep(0.20, 0.50, vUv.y));
    c = mix(c, high, smoothstep(0.44, 0.74, vUv.y));
    c = mix(c, top, smoothstep(0.70, 1.0, vUv.y));
    // the last light behind the castle, with slow rays out of it
    vec2 d = (vUv - uSun) * vec2(uAspect, 1.0);
    float r = length(d), a = atan(d.y, d.x);
    c += vec3(1.0, 0.52, 0.42) * 0.62 * exp(-r * 3.4);
    float ray = pow(0.5 + 0.5 * sin(a * 9.0 + uTime * 0.10), 3.0) + 0.6 * pow(0.5 + 0.5 * sin(a * 14.0 - uTime * 0.07), 4.0);
    c += vec3(1.0, 0.55, 0.75) * ray * 0.10 * exp(-r * 1.5) * smoothstep(0.05, 0.5, r);
    // a soft light around Dudley: black fur needs something bright behind it
    vec2 e = (vUv - vec2(uCat, 0.56)) * vec2(uAspect, 1.0);
    c += vec3(0.98, 0.42, 0.78) * 0.54 * exp(-dot(e, e) * 7.0);
    // long thin clouds that drift by
    float w = sin(q.x * 3.1 + uTime * 0.03 + sin(vUv.y * 21.0) * 0.8) * sin(vUv.y * 26.0 + vUv.x * 2.4 + 1.4);
    c = mix(c, vec3(1.0, 0.60, 0.80), 0.30 * smoothstep(0.35, 1.0, w) * smoothstep(0.30, 0.5, vUv.y) * smoothstep(0.92, 0.70, vUv.y));
    // stars, more of them higher up
    vec2 g = q * 17.0, cell = floor(g);
    float h = hash(cell);
    vec2 s = fract(g) - 0.5 - (vec2(hash(cell + 7.0), hash(cell + 3.0)) - 0.5) * 0.6;
    float on = step(0.72, h) * smoothstep(0.44, 0.86, vUv.y);
    float size = 0.05 + 0.10 * hash(cell + 11.0);
    c += vec3(1.0, 0.93, 0.86) * on * (smoothstep(size, 0.0, length(s)) + 0.35 * smoothstep(size * 2.6, 0.0, length(s))) * (0.55 + 0.45 * sin(uTime * (0.8 + h) + h * 40.0));
    // it is drawn first, straight onto the see-through canvas: the top melts into the page
    float melt = smoothstep(1.0, 0.86, vUv.y);
    gl_FragColor = vec4(min(c, vec3(1.0)) * melt, melt);
  }`;

function sky() {
  const mat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: { uTime: { value: 0 }, uSun: { value: new THREE.Vector2(0.8, 0.5) }, uCat: { value: 0.55 }, uAspect: { value: 2 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }',
    fragmentShader: DUSK ? EVENING : `
      uniform float uTime; uniform vec2 uSun; uniform float uAspect; varying vec2 vUv;
      void main(){
        vec3 high = vec3(0.60, 0.42, 0.93), mid = vec3(0.95, 0.60, 0.90), low = vec3(1.0, 0.86, 0.90);
        vec3 c = mix(mix(low, mid, smoothstep(0.18, 0.56, vUv.y)), high, smoothstep(0.52, 1.02, vUv.y));
        vec2 d = (vUv - uSun) * vec2(uAspect, 1.0);
        float r = length(d), a = atan(d.y, d.x);
        // the glow behind the castle, and slow rays out of it
        c = mix(c, vec3(1.0, 0.95, 0.80), 0.72 * exp(-r * 3.0));
        float ray = pow(0.5 + 0.5 * sin(a * 9.0 + uTime * 0.10), 3.0) + 0.6 * pow(0.5 + 0.5 * sin(a * 14.0 - uTime * 0.07), 4.0);
        c += vec3(1.0, 0.86, 0.95) * ray * 0.11 * exp(-r * 1.25) * smoothstep(0.05, 0.5, r);
        // long thin clouds that drift by
        float w = sin(vUv.x * uAspect * 3.1 + uTime * 0.03 + sin(vUv.y * 21.0) * 0.8) * sin(vUv.y * 26.0 + vUv.x * 2.4 + 1.4);
        c = mix(c, vec3(1.0, 0.88, 0.98), 0.34 * smoothstep(0.35, 1.0, w) * smoothstep(0.35, 0.6, vUv.y));
        // it is drawn first, straight onto the see-through canvas: the top melts into the page
        float melt = smoothstep(1.0, 0.80, vUv.y);
        gl_FragColor = vec4(min(c, vec3(1.0)) * melt, melt);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, u: mat.uniforms };
}

/* ---------------- little lights and petals: all of them in one go ---------------- */

const POINT_FRAGMENT = `
  varying vec4 vC; varying float vR; varying float vFlip; varying float vKind;
  void main(){
    vec2 p = gl_PointCoord - 0.5;
    if (vKind < 0.5) {
      float r = length(p);
      float a = smoothstep(0.24, 0.0, r) + 0.75 * max(0.0, 1.0 - abs(p.x) * abs(p.y) * 90.0) * smoothstep(0.5, 0.02, r);
      gl_FragColor = vec4(vC.rgb, min(1.0, a) * vC.a);
    } else {
      float s = sin(vR), c = cos(vR);
      p = vec2(c * p.x - s * p.y, (s * p.x + c * p.y) / vFlip);
      // a petal: a drop with a small bite out of it
      float r = length(p * vec2(1.0, 1.0 + p.x * 0.9));
      float a = smoothstep(0.42, 0.36, r) * smoothstep(0.05, 0.10, length(p - vec2(0.46, 0.0)));
      gl_FragColor = vec4(mix(vC.rgb, vec3(1.0), 0.45 * smoothstep(0.3, -0.35, p.x)), a * vC.a);
    }
    if (gl_FragColor.a < 0.02) discard;
  }`;
const pointMaterial = (vertexShader: string, uniforms: Record<string, THREE.IUniform>) =>
  new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uTime: { value: 0 }, uPx: { value: 100 }, ...uniforms }, vertexShader, fragmentShader: POINT_FRAGMENT });

/** Petals that sail down and stars that twinkle, for ever. */
export function drift(petals: number, stars: number, rnd: () => number) {
  const n = petals + stars;
  const pos = new Float32Array(n * 3);
  const info = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const star = i >= petals;
    pos.set([(rnd() - 0.5) * 15, star ? 1.1 + rnd() * 2.4 : rnd() * 5, star ? -5 + rnd() * 5 : -3.5 + rnd() * 5.6], i * 3);
    info.set([rnd() * 20, 0.6 + rnd() * 0.7, star ? 0 : 1], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('info', new THREE.BufferAttribute(info, 3));
  const mat = pointMaterial(
    `attribute vec3 info; uniform float uTime; uniform float uPx;
     varying vec4 vC; varying float vR; varying float vFlip; varying float vKind;
     void main(){
       vec3 p = position; float t = uTime, f = info.x; vKind = info.z;
       if (vKind > 0.5) {
         p.y = mod(position.y - t * 0.22 * info.y, 5.0) - 0.9;
         p.x = mod(position.x + 7.5 + t * 0.16 + sin(t * 0.9 + f) * 0.35, 15.0) - 7.5;
         vR = f + t * (0.5 + info.y * 0.6); vFlip = 0.35 + 0.6 * abs(sin(t * 1.1 + f));
         vC = vec4(mix(vec3(1.0, 0.55, 0.78), vec3(1.0, 0.80, 0.92), fract(f * 1.7)), 0.95);
       } else {
         vR = 0.0; vFlip = 1.0;
         vC = vec4(1.0, 0.96, 0.82, 0.15 + 0.85 * pow(0.5 + 0.5 * sin(t * (1.2 + info.y) + f), 4.0));
       }
       vec4 mv = modelViewMatrix * vec4(p, 1.0);
       gl_PointSize = uPx * (vKind > 0.5 ? 0.13 : 0.24) * info.y * ${FAR.toFixed(1)} / -mv.z;
       gl_Position = projectionMatrix * mv;
     }`,
    {},
  );
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return { pts, u: mat.uniforms };
}

/** One burst of petals or stars, from a point: it is thrown up and falls down again. */
export class Burst {
  readonly pts: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  constructor(kind: 'petal' | 'star', n: number, rnd: () => number) {
    const dir = new Float32Array(n * 3);
    const info = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2;
      const up = kind === 'star' ? Math.asin(rnd() * 2 - 1) : 0.2 + rnd() * 1.1;
      const v = 0.45 + rnd() * 0.55;
      dir.set([Math.cos(a) * Math.cos(up) * v, Math.sin(up) * v, Math.sin(a) * Math.cos(up) * v], i * 3);
      info.set([rnd() * 20, 0.7 + rnd() * 0.7, kind === 'star' ? 0 : 1], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(dir, 3));
    geo.setAttribute('info', new THREE.BufferAttribute(info, 3));
    const mat = pointMaterial(
      `attribute vec3 info; uniform float uPx; uniform float uAge; uniform float uSize; uniform vec3 uTint;
       varying vec4 vC; varying float vR; varying float vFlip; varying float vKind;
       void main(){
         vKind = info.z; float t = uAge, petal = step(0.5, vKind);
         float out1 = 1.0 - exp(-t * 3.2);
         vec3 p = position * uSize * out1; p.y -= uSize * (petal > 0.5 ? 0.42 * t * t * 0.6 + 0.12 * t : 0.20 * t * t);
         p.x += petal * sin(t * 3.0 + info.x) * 0.14 * t;
         vR = info.x + t * 3.0; vFlip = 0.35 + 0.6 * abs(sin(t * 3.4 + info.x));
         vec3 pink = mix(vec3(1.0, 0.36, 0.68), vec3(1.0, 0.84, 0.94), fract(info.x * 1.7));
         vC = vec4(petal > 0.5 ? pink : mix(uTint, vec3(1.0), 0.8 * pow(fract(info.x), 3.0)), smoothstep(petal > 0.5 ? 2.3 : 1.5, 0.5, t));
         vec4 mv = modelViewMatrix * vec4(p, 1.0);
         gl_PointSize = uPx * (petal > 0.5 ? 0.19 : 0.46) * info.y * ${FAR.toFixed(1)} / -mv.z * (petal > 0.5 ? 1.0 : 1.6);
         gl_Position = projectionMatrix * mv;
       }`,
      { uAge: { value: 9 }, uSize: { value: 1 }, uTint: { value: new THREE.Color('#ffd45c') } },
    );
    this.pts = new THREE.Points(geo, mat);
    this.pts.frustumCulled = false;
    // seen until the first picture, so that it is warmed up with the rest and the first tap does not stutter
    this.pts.renderOrder = 6;
  }
  go(at: THREE.Vector3, size: number, tint = '#ffd45c') {
    this.pts.position.copy(at);
    this.pts.material.uniforms.uAge.value = 0;
    this.pts.material.uniforms.uSize.value = size;
    this.pts.material.uniforms.uTint.value.setStyle(tint, THREE.LinearSRGBColorSpace);
    this.pts.visible = true;
  }
  update(dt: number) {
    if (!this.pts.visible) return;
    if ((this.pts.material.uniforms.uAge.value += dt) > 2.4) this.pts.visible = false;
  }
}

/** A ball without its back: the camera never goes there, and it is half the work. */
const ball = (b: ModelBuilder, r: number, o: PartOpts, seg = 12, rows = 8) => b.add(new THREE.SphereGeometry(r, seg, rows, -0.45, Math.PI + 0.9, 0, 2.75), o);

/* ---------------- the velvet cushion ---------------- */

/** a square with very round corners: how far the edge is at this angle */
const square = (a: number) => {
  const n = 3.4;
  return (Math.abs(Math.cos(a)) ** n + Math.abs(Math.sin(a)) ** n) ** (-1 / n);
};
const CUSHION = { w: 1.4, d: 1.1, up: 0.5, down: 0.3, y: 0.34 };

function velvet(): THREE.BufferGeometry {
  const seg = 84;
  const pos: number[] = [];
  const idx: number[] = [];
  const point = (k: number, rings: number, i: number, top: boolean) => {
    const a = (i / seg) * Math.PI * 2;
    const r = Math.sin((k / rings) * Math.PI * 0.5);
    const e = square(a);
    const corner = clamp((e - 1) / 0.22, 0, 1);
    // folds that run from the corners to the middle
    const fold = Math.sin(a * 24) * 0.028 * corner * r * (1 - r) * 4;
    const h = Math.pow(1 - Math.pow(r, 2.5), 0.62) * (1 - corner * 0.3 * r) + fold;
    // it gives way under Dudley
    const dent = top ? 0.15 * Math.exp(-r * r * 5) : 0;
    return [Math.cos(a) * e * r * CUSHION.w, top ? (h - dent) * CUSHION.up : -h * CUSHION.down, Math.sin(a) * e * r * CUSHION.d];
  };
  for (const top of [true, false]) {
    const base = pos.length / 3;
    const rings = top ? 20 : 9;
    for (let k = 0; k <= rings; k++) for (let i = 0; i < seg; i++) pos.push(...point(k, rings, i, top));
    for (let k = 0; k < rings; k++)
      for (let i = 0; i < seg; i++) {
        const a = base + k * seg + i;
        const b = base + k * seg + ((i + 1) % seg);
        if (top) idx.push(a, b, a + seg, b, b + seg, a + seg);
        else idx.push(a, a + seg, b, b, a + seg, b + seg);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** two golden strands, twisted around the seam */
function rope(): THREE.BufferGeometry {
  const seg = 220;
  const round = 9;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    const e = square(a);
    for (let k = 0; k < round; k++) {
      const q = (k / round) * Math.PI * 2;
      const r = 0.06 * (1 + 0.3 * Math.cos(2 * q + a * 46));
      const out = Math.cos(q) * r;
      pos.push(Math.cos(a) * (e * CUSHION.w + out), Math.sin(q) * r, Math.sin(a) * (e * CUSHION.d + out));
    }
    if (i < seg)
      for (let k = 0; k < round; k++) {
        const p = i * round + k;
        const n = i * round + ((k + 1) % round);
        idx.push(p, n, p + round, n, n + round, p + round);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ---------------- the garden ---------------- */

/** where he sits on it, and how big he is */
const SEAT = CUSHION.y + CUSHION.up * 0.84;
const SIZE = 0.98;

export function garden(): EnvBuild {
  const group = new THREE.Group();
  const rnd = mulberry32(227);
  const heaven = sky();
  group.add(heaven.mesh);
  const still = (g: THREE.Group) => {
    g.traverse((o) => ((o as THREE.Mesh).castShadow = false));
    return g;
  };
  /** a soft bank of cloud */
  const puffs = (b: ModelBuilder, x: number, y: number, z: number, s: number, wide: number, low: string, high: string) => {
    for (let i = 0; i < wide; i++) {
      const u = wide > 1 ? (i / (wide - 1)) * 2 - 1 : 0;
      const r = s * (0.62 + rnd() * 0.36) * (1 - 0.35 * u * u);
      ball(b, r, { x: x + u * wide * s * 0.42, y: y + rnd() * s * 0.2 - Math.abs(u) * s * 0.2, z: z + (rnd() - 0.5) * s * 0.5, sy: 0.82, color: low, top: high, finish: 'fabric' }, 13, 10);
    }
  };

  /* far away: the castle on its hill */
  const far = new THREE.Group();
  // in the evening it floats higher: the wheel stands in front of it
  far.position.set(3.6, DUSK ? -0.35 : -1.75, CASTLE);
  const hb = new EveningBuilder(0.5);
  hb.sphere(4.2, { y: -2.75, z: 0, sx: 1.25, sy: 0.72, color: '#b98adf', top: '#ffc3e6', finish: 'matte', seg: 34 });
  hb.sphere(3.4, { x: -5.2, y: -2.5, z: -1.5, sx: 1.3, sy: 0.7, color: '#b691e6', top: '#e9b7f0', finish: 'matte', seg: 28 });
  hb.sphere(3.8, { x: 6.2, y: -2.8, z: -1, sx: 1.3, sy: 0.75, color: '#a987e2', top: '#e2b2f2', finish: 'matte', seg: 28 });
  // the road up the hill
  const onHill = (x: number, z: number) => -2.75 + 4.2 * 0.72 * Math.sqrt(Math.max(0, 1 - (x / (4.2 * 1.25)) ** 2 - (z / 4.2) ** 2));
  for (let i = 0; i < 26; i++) {
    const u = i / 25;
    const z = 0.6 + u * 3.3;
    const x = Math.sin(u * 5.4) * 0.95 * u - 0.05;
    const s = 0.2 + u * 0.26;
    hb.sphere(s, { x, y: onHill(x, z) + 0.02, z, sy: 0.16, color: '#ffe3cf', top: '#fff6e6', finish: 'matte', seg: 12 });
  }
  for (let i = 0; i < 34; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 1.7 + rnd() * 2.3;
    const x = Math.cos(a) * r * 1.2;
    const z = Math.sin(a) * r * 0.9;
    if (z > 0.2 && Math.abs(x - Math.sin(((z - 0.6) / 3.3) * 5.4) * 0.95 * ((z - 0.6) / 3.3)) < 0.55) continue;
    const c = [['#e46fae', '#ffb7da'], ['#a06be0', '#dcb8ff'], ['#f08cc4', '#ffd0ea']][i % 3];
    ball(hb, 0.24 + rnd() * 0.16, { x, y: onHill(x, z) + 0.14, z, color: c[0], top: c[1], finish: 'fabric' }, 8, 5);
  }
  far.add(still(hb.build('hill')));
  const kb = new EveningBuilder(0.2);
  const tower = (x: number, z: number, r: number, h: number, roof: number, c = 0) => {
    const y = 0.1;
    kb.cyl(r, r * 1.1, h, { x, y: y + h / 2, z, color: '#c59bee', top: '#ffeaf8', finish: 'satin', seg: 18 });
    kb.cyl(r * 1.24, r * 1.02, 0.16, { x, y: y + h, z, color: '#f3cdf3', top: '#ffffff', finish: 'satin', seg: 18 });
    for (let i = 0; i < 6; i++) kb.box(0.09, 0.12, 0.09, { x: x + Math.cos((i / 6) * Math.PI * 2) * r * 1.13, y: y + h + 0.13, z: z + Math.sin((i / 6) * Math.PI * 2) * r * 1.13, color: '#ffeefb', r: 0.01 });
    kb.cone(r * 1.2, roof, { x, y: y + h + 0.1 + roof / 2, z, color: c ? '#ef5f9f' : '#7f48d8', top: c ? '#ffb3d4' : '#c79bff', finish: 'satin', seg: 18 });
    kb.sphere(0.07, { x, y: y + h + 0.12 + roof, z, color: '#ffd45c', finish: 'metal', seg: 10 });
    kb.box(r * 0.5, r * 0.85, 0.04, { x, y: y + h * 0.66, z: z + r * 1.01, color: '#ffe08a', finish: 'glow', tag: 'light', r: 0.03 });
  };
  tower(0, -0.4, 0.62, 3.0, 1.5);
  tower(-0.95, 0.05, 0.42, 1.95, 1.05, 1);
  tower(0.98, 0.0, 0.44, 2.25, 1.15, 1);
  tower(-1.75, -0.2, 0.34, 1.35, 0.85);
  tower(1.8, -0.15, 0.34, 1.5, 0.9);
  tower(0.45, -0.95, 0.32, 3.45, 1.0, 1);
  kb.box(3.4, 1.0, 0.5, { y: 0.55, z: 0, color: '#c59bee', top: '#fbe0f7', finish: 'satin', r: 0.05 });
  for (let i = 0; i < 9; i++) kb.box(0.2, 0.18, 0.52, { x: -1.6 + i * 0.4, y: 1.1, color: '#fff0fb', r: 0.02 });
  kb.shape(gate(0.36, 0.72), 0.08, { y: 0.1, z: 0.27, color: '#ffc56e', finish: 'glow', tag: 'light' });
  const castle = still(kb.build('castle'));
  far.add(castle);
  const flagMat = new THREE.MeshBasicMaterial({ color: '#ff6fa8', side: THREE.DoubleSide, toneMapped: false });
  const flags = ([[0, 4.95, -0.4, 0.62], [0.98, 3.75, 0, 0.44], [-0.95, 3.35, 0.05, 0.42]] as const).map(([x, y, z, s]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, s * 0.75, 0, s * 1.2, s * 0.38, 0], 3));
    const m = new THREE.Mesh(g, flagMat);
    m.position.set(x, y - 0.1, z);
    far.add(m);
    return m;
  });
  group.add(far);

  /* clouds between here and there: three banks that slide past each other */
  const more: THREE.Object3D[] = [];
  const colors = DUSK ? (['#5b2fa8', '#f08cc6', '#6a36b4', '#ff9fc8', '#7a3fbd', '#ffb4d2'] as const) : (['#b487ea', '#ffd3f1', '#d79bea', '#ffe6f7', '#eab0ec', '#fff5fc'] as const);
  const banks = ([[-17, -0.9, 2.5, colors[0], colors[1], 15], [-7.6, -2.35, 1.2, colors[2], colors[3], 15], [-4.4, -1.65, 0.86, colors[4], colors[5], 17]] as const).map(([z, y, s, low, high, n]) => {
    const b = new ModelBuilder(true);
    for (let i = 0; i < n; i++) puffs(b, (i - (n - 1) / 2) * s * 1.65 + rnd() * s, y + rnd() * s * 0.42, z, s, 3, low, high);
    const g = still(b.build('bank'));
    group.add(g);
    // the same bank again on both sides, for very wide screens
    const sides = [g.clone(), g.clone()];
    sides.forEach((c, i) => (c.position.x = (i ? 1 : -1) * n * s * 1.65));
    g.add(...sides);
    more.push(...sides);
    return g;
  });

  /* the meadow */
  const mb = new EveningBuilder(0.46);
  mb.sphere(1, { y: -0.93, z: -0.2, sx: 4.6, sy: 0.95, sz: 3.0, color: DUSK ? '#2f9a86' : '#57b98a', top: DUSK ? '#8fdc7c' : '#bdf0a2', finish: 'matte', seg: 48 });
  const ground = (x: number, z: number) => -0.93 + 0.95 * Math.sqrt(Math.max(0, 1 - (x / 4.6) ** 2 - ((z + 0.2) / 3) ** 2));
  const petals = ['#ff7fb6', '#fff0a0', '#c9a2ff', '#ffffff', '#ff9c7a'];
  for (let i = 0; i < 74; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 0.36 + rnd() * 0.6;
    const x = Math.cos(a) * r * 4.4;
    const z = -0.2 + Math.sin(a) * r * 2.8;
    if (Math.hypot(x / 1.75, (z - 0.1) / 1.4) < 1) continue;
    const y = ground(x, z);
    if (i % 4 === 0) {
      for (let k = 0; k < 4; k++) mb.cone(0.035, 0.2 + rnd() * 0.12, { x: x + (k - 1.5) * 0.06, y: y + 0.08, z: z + rnd() * 0.08, rz: (1.5 - k) * 0.24, color: '#3fa878', top: '#a5eb8c', seg: 5 });
    } else {
      const c = petals[i % petals.length];
      const s = 0.8 + rnd() * 0.6;
      for (let k = 0; k < 5; k++) mb.add(new THREE.SphereGeometry(0.042 * s, 7, 3, 0, Math.PI * 2, 0, 1.7), { x: x + Math.cos(k * 1.257) * 0.055 * s, y: y + 0.09, z: z + Math.sin(k * 1.257) * 0.055 * s, sy: 0.6, color: c, finish: 'satin' });
      mb.add(new THREE.SphereGeometry(0.035 * s, 7, 3, 0, Math.PI * 2, 0, 1.7), { x, y: y + 0.115, z, color: c === '#fff0a0' ? '#ff9d4d' : '#ffd84f', finish: 'satin' });
    }
  }
  // stepping stones to the front
  for (let i = 0; i < 5; i++) mb.cyl(0.26 - i * 0.015, 0.28 - i * 0.015, 0.07, { x: 1.95 + Math.sin(i * 1.1) * 0.22, y: ground(1.95, 1.7 - i * 0.62) + 0.02, z: 1.7 - i * 0.62, sx: 1.15, color: '#e6c8e8', top: '#fff4fb', seg: 14 });
  group.add(mb.build('meadow'));

  /* a fence with golden knobs */
  const fb = new EveningBuilder(0.16);
  const fence = (spots: [number, number][]) => {
    spots.forEach(([x, z], i) => {
      const y = ground(x, z);
      fb.cyl(0.062, 0.075, 0.74, { x, y: y + 0.36, z, color: '#a45a34', top: '#e79a5c', finish: 'satin', seg: 12 });
      fb.sphere(0.092, { x, y: y + 0.79, z, color: '#ffce54', finish: 'metal', seg: 16 });
      fb.cyl(0.085, 0.085, 0.045, { x, y: y + 0.71, z, color: '#ffe08a', finish: 'metal', seg: 14 });
      const next = spots[i + 1];
      if (!next) return;
      const [x2, z2] = next;
      const y2 = ground(x2, z2);
      for (const h of [0.25, 0.52]) fb.tube([new THREE.Vector3(x, y + h, z), new THREE.Vector3((x + x2) / 2, (y + y2) / 2 + h - 0.015, (z + z2) / 2), new THREE.Vector3(x2, y2 + h, z2)], 0.043, { color: '#c97643', top: '#f2ae72', finish: 'satin', seg: 6 });
    });
  };
  fence([[-3.5, -0.55], [-2.85, -0.95], [-2.15, -1.25], [-1.42, -1.42]]);
  fence([[1.42, -1.42], [2.1, -1.22], [2.8, -0.92], [3.45, -0.5]]);
  group.add(fb.build('fence'));

  /* the lantern */
  const lb = new ModelBuilder();
  lb.cyl(0.05, 0.075, 1.62, { y: 0.81, color: '#5d3650', top: '#8d5470', finish: 'metal', seg: 14 });
  lb.cyl(0.15, 0.19, 0.12, { y: 0.05, color: '#5d3650', finish: 'metal', seg: 18 });
  lb.torus(0.075, 0.028, { y: 0.62, rx: Math.PI / 2, color: '#e9b04a', finish: 'metal', seg: 16 });
  lb.torus(0.07, 0.026, { y: 1.5, rx: Math.PI / 2, color: '#e9b04a', finish: 'metal', seg: 16 });
  lb.cyl(0.17, 0.09, 0.07, { y: 1.64, color: '#7a4560', finish: 'metal', seg: 6 });
  lb.cyl(0.185, 0.13, 0.36, { y: 1.85, color: '#ffdf8c', finish: 'glow', tag: 'lamp', seg: 6 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    lb.cyl(0.014, 0.014, 0.37, { x: Math.sin(a) * 0.16, y: 1.85, z: Math.cos(a) * 0.16, rz: -Math.sin(a) * 0.15, rx: Math.cos(a) * 0.15, color: '#7a4560', finish: 'metal', seg: 6 });
  }
  lb.cone(0.27, 0.2, { y: 2.13, color: '#7a4560', top: '#b06d86', finish: 'metal', seg: 6 });
  lb.sphere(0.05, { y: 2.26, color: '#ffce54', finish: 'metal', seg: 12 });
  const lamp = lb.build('lantern');
  lamp.position.set(-1.5, ground(-1.5, -0.95), -0.95);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: '#ffd27a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  halo.scale.setScalar(DUSK ? 2.7 : 1.7);
  halo.position.y = 1.86;
  lamp.add(halo);
  const lampLight = new THREE.PointLight('#ffc070', 5, 4.5, 2);
  lampLight.position.set(0, 1.8, 0.35);
  lamp.add(lampLight);
  group.add(lamp);

  /* blossom trees that sway */
  const tree = (x: number, z: number, s: number, low: string, mid: string, high: string, seed: number) => {
    const r = mulberry32(seed);
    const b = new EveningBuilder(0.52);
    const wood = { color: '#8a4b5c', top: '#c98389', finish: 'satin' as const };
    b.tube([new THREE.Vector3(0, -0.1, 0), new THREE.Vector3(0.05, 0.5, 0), new THREE.Vector3(-0.04, 1.05, 0), new THREE.Vector3(0.02, 1.6, 0)], 0.105, { ...wood, seg: 14 });
    b.cone(0.24, 0.42, { y: 0.08, ...wood, seg: 12 });
    b.tube([new THREE.Vector3(0, 0.85, 0), new THREE.Vector3(-0.3, 1.2, 0.08), new THREE.Vector3(-0.55, 1.62, 0.1)], 0.055, { ...wood, seg: 8 });
    b.tube([new THREE.Vector3(0, 1.0, 0), new THREE.Vector3(0.32, 1.3, -0.05), new THREE.Vector3(0.6, 1.72, 0)], 0.052, { ...wood, seg: 8 });
    const crown: [number, number, number, number][] = [[0, 2.15, 0, 0.66], [-0.62, 1.86, 0.1, 0.5], [0.64, 1.9, 0.02, 0.52], [-0.32, 2.5, -0.05, 0.46], [0.36, 2.52, 0.02, 0.44], [0.02, 1.72, 0.32, 0.44], [-0.98, 1.68, 0, 0.32], [1.0, 1.72, 0.05, 0.33], [0.02, 2.78, 0, 0.32]];
    crown.forEach(([cx, cy, cz, cr], i) => {
      ball(b, cr, { x: cx, y: cy, z: cz, color: low, top: i % 2 ? high : mid, finish: 'fabric' }, 14, 12);
      // blossom on the outside catches the light
      for (let k = 0; k < 7; k++) {
        const a = r() * Math.PI * 2;
        const u = r() * 1.5 - 0.35;
        ball(b, cr * (0.2 + r() * 0.14), { x: cx + Math.cos(a) * Math.cos(u) * cr * 0.93, y: cy + Math.sin(u) * cr * 0.93, z: cz + Math.abs(Math.sin(a)) * Math.cos(u) * cr * 0.93, color: mid, top: '#fff0f8', finish: 'fabric' }, 8, 5);
      }
    });
    const g = still(b.build('tree'));
    g.position.set(x, ground(x, z) - 0.04, z);
    g.scale.setScalar(s);
    group.add(g);
    return g;
  };
  const trees = [
    tree(-1.95, -2.1, 0.98, '#d9468f', '#ff8fc4', '#ffc4e0', 3),
    tree(4.05, -1.5, 0.8, '#c457c9', '#f08fe0', '#ffcdf2', 5),
    tree(-4.3, -0.95, 0.7, '#a95be0', '#d79bff', '#f1d6ff', 7),
    tree(0.98, -2.4, 0.8, '#e2508f', '#ff9ac6', '#ffd0e4', 9),
  ];

  /* on wide screens the garden goes on: islands of its own, left and right */
  const wings = [-1, 1].map((side) => {
    const g = new THREE.Group();
    const b = new EveningBuilder(0.4, true);
    b.sphere(1, { y: -0.95, sx: 3.4, sy: 0.9, sz: 2.1, color: '#57b98a', top: '#bdf0a2', finish: 'matte', seg: 36 });
    for (let i = 0; i < 12; i++) b.sphere(0.2 + rnd() * 0.16, { x: (rnd() - 0.5) * 4.6, y: -0.02, z: (rnd() - 0.4) * 1.6, sy: 0.8, color: i % 2 ? '#e46fae' : '#49ad82', top: i % 2 ? '#ffc0e0' : '#aaf09a', finish: 'fabric', seg: 12 });
    g.add(b.build('wing'));
    [trees[0], trees[1], trees[2]].forEach((t, i) => {
      const c = t.clone();
      c.position.set((i - 1) * 1.7 * side, -0.12, -0.7 + (i % 2) * 0.5);
      c.scale.setScalar([0.95, 0.75, 0.85][i]);
      g.add(c);
    });
    g.position.set(side * 7.4, -0.05, -1.2);
    group.add(g);
    return g;
  });

  /* the cushion */
  const cb = new ModelBuilder();
  cb.add(velvet(), { color: '#3c128c', top: '#8a3df0', finish: 'satin' });
  cb.add(rope(), { color: '#e59a2c', top: '#ffe08a', finish: 'metal' });
  const pillow = cb.build('cushion');
  pillow.position.set(0, CUSHION.y, 0);
  const tassels = [-1, 1].map((s) => {
    const b = new ModelBuilder(true);
    b.sphere(0.092, { color: '#ffce54', finish: 'metal', seg: 16 });
    b.torus(0.06, 0.024, { y: -0.09, rx: Math.PI / 2, color: '#e59a2c', finish: 'metal', seg: 16 });
    for (let i = 0; i < 11; i++) b.capsule(0.021, 0.2, { x: Math.cos(i * 0.571) * 0.062, y: -0.22, z: Math.sin(i * 0.571) * 0.062, rz: Math.cos(i * 0.571) * 0.16, rx: -Math.sin(i * 0.571) * 0.16, color: '#e8962e', top: '#ffdf8a', finish: 'satin' });
    const g = b.build('tassel');
    const e = square(Math.PI / 4) * Math.SQRT1_2;
    g.position.set(s * (e * CUSHION.w + 0.06), 0.02, e * CUSHION.d + 0.05);
    pillow.add(g);
    return g;
  });
  group.add(pillow);
  const under = contactShadow(4.0, 3.2, 0.55);
  under.position.y = 0.045;
  group.add(under);

  /* two blocks to play with: they belong to Dream Blocks */
  const block = (color: string, top: string, s: number) => {
    const b = new ModelBuilder();
    b.box(s, s, s, { y: s / 2, color, top, r: s * 0.2, seg: 4, finish: 'gloss' });
    b.shape(heartShape(s * 0.3), 0.02, { y: s * 0.5, z: s / 2, color: '#ffffff', finish: 'gloss', bevel: 0.012 });
    const g = b.build('block');
    group.add(g);
    return g;
  };
  const blocks = [block('#35c9b0', '#a4fbe6', 0.42), block('#ff5f98', '#ffb6d2', 0.33)];
  blocks[0].position.set(2.12, ground(2.12, 0.3), 0.3);
  blocks[0].rotation.y = -0.35;
  blocks[1].position.set(1.82, ground(1.82, 0.78), 0.78);
  blocks[1].rotation.y = 0.3;

  // in the evening the wheel stands in their place
  if (DUSK) blocks.forEach((b) => (b.visible = false));

  /* Dudley's little plane: Dream Wars */
  const pb = new ModelBuilder();
  pb.capsule(0.15, 0.42, { rz: Math.PI / 2, color: '#ff6fae', top: '#ffb8d8', finish: 'gloss' });
  pb.box(0.24, 0.045, 0.98, { x: 0.05, y: 0.02, color: '#ffc93f', top: '#fff0b0', r: 0.02, finish: 'gloss' });
  pb.box(0.13, 0.035, 0.42, { x: -0.36, y: 0.05, color: '#ffc93f', top: '#fff0b0', r: 0.015, finish: 'gloss' });
  pb.box(0.14, 0.2, 0.035, { x: -0.36, y: 0.15, color: '#8a55e6', r: 0.015, finish: 'gloss' });
  pb.sphere(0.115, { x: 0.02, y: 0.19, color: '#2f2740', seg: 14, finish: 'satin' });
  for (const s of [-1, 1]) pb.cone(0.045, 0.1, { x: 0.02, y: 0.3, z: s * 0.06, color: '#2f2740', seg: 8, finish: 'satin' });
  const plane = still(pb.build('plane'));
  const prop = new THREE.Mesh(new THREE.CircleGeometry(0.2, 18), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }));
  prop.position.x = 0.42;
  prop.rotation.y = Math.PI / 2;
  plane.add(prop);
  group.add(plane);

  /* butterflies: Dudley cannot keep his eyes off the first one */
  const flyers = ['#ffd45c', '#8fd8ff'].map((col) => {
    const root = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, toneMapped: false });
    const wings = [-1, 1].map((side) => {
      const pivot = new THREE.Group();
      const fore = new THREE.Mesh(new THREE.CircleGeometry(0.1, 14), mat);
      fore.scale.set(1.2, 1, 1);
      fore.position.set(side * 0.11, 0.03, 0);
      const hind = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), mat);
      hind.position.set(side * 0.08, -0.08, 0);
      pivot.add(fore, hind);
      root.add(pivot);
      return pivot;
    });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.14, 4, 8), new THREE.MeshBasicMaterial({ color: '#4a3560', toneMapped: false }));
    root.add(body);
    group.add(root);
    return { root, wings };
  });

  /* clouds in front, over the edge of the garden */
  const front = [-1, 1].map((side) => {
    const b = new ModelBuilder();
    for (let i = 0; i < 9; i++) puffs(b, side * (1.5 + i * 0.98), -0.3 + Math.min(i, 3) * 0.14 + rnd() * 0.12, 2.35 + rnd() * 0.3, 0.52 + rnd() * 0.16, 3, DUSK ? '#4a2496' : '#f0aee6', DUSK ? '#b569cf' : '#fffaff');
    if (side > 0) for (let i = 0; i < 4; i++) puffs(b, -1.4 + i * 0.95, -0.36, 2.5, 0.42, 3, DUSK ? '#4a2496' : '#f2b6e8', DUSK ? '#b569cf' : '#fffaff');
    const g = still(b.build('front'));
    group.add(g);
    return g;
  });

  const air = drift(46, 34, rnd);
  group.add(air.pts);
  const showers = [0, 1].map(() => new Burst('petal', 56, rnd));
  const works = [0, 1, 2, 3].map(() => new Burst('star', 60, rnd));
  [...showers, ...works].forEach((b) => group.add(b.pts));

  /* roomy invisible targets for fingers */
  const targets: THREE.Mesh[] = [];
  const target = (name: string, parent: THREE.Object3D, w: number, h: number, y = h / 2, d = w) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
    m.name = name;
    m.position.y = y;
    parent.add(m);
    targets.push(m);
    return m;
  };
  trees.forEach((t, i) => target(`tree-${i}`, t, 2.2, 2.1, 1.95, 1));
  target('lamp', lamp, 0.55, 2.3);
  target('castle', far, 4.4, 5);
  target('cushion', pillow, 2.9, 0.5, 0, 2.3);
  target('portal-dreamwars', plane, 1.3, 0.95, 0.05);
  if (!DUSK) {
    target('portal-dreamblocks', blocks[0], 0.6, 0.6);
    target('portal-dreamblocks', blocks[1], 0.5, 0.5);
  }
  front.forEach((f, i) => {
    const m = target(`cloud-${i}`, f, 6, 0.8, 0.05, 0.6);
    m.position.x = (i ? 1 : -1) * 4.6;
    m.position.z = 2.5;
  });

  const camera = new THREE.PerspectiveCamera(23, 1, 0.1, 60);
  camera.position.set(0, 1.75, FAR);
  camera.lookAt(0, EYE, 0);

  const lights: THREE.MeshStandardMaterial[] = [];
  castle.traverse((o) => o.userData.tag === 'light' && lights.push((o as THREE.Mesh).material as THREE.MeshStandardMaterial));
  let lampMat: THREE.MeshStandardMaterial | null = null;
  lamp.traverse((o) => o.userData.tag === 'lamp' && (lampMat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial));

  // what was touched last, and how long ago
  const shake = trees.map(() => 9);
  const puff = [9, 9];
  let squash = 9;
  let flash = 9;
  let on = true;
  let power = 1;
  let time = 0;
  const party: { at: number; x: number; y: number; tint: string }[] = [];
  const lampSpot = lamp.position.x;
  const eye = new THREE.Vector3();
  const spot = new THREE.Vector3();
  const wobble = (age: number, speed: number, fade: number) => (age > 3 ? 0 : Math.sin(age * speed) * Math.exp(-age * fade));

  return {
    group,
    camera,
    catPos: new THREE.Vector3(0, SEAT, 0.02),
    catScale: SIZE,
    catRotY: 0,
    tappables: targets,
    // evening: less light from the front, a lot along the edges of his fur
    light: DUSK
      ? (l) => {
          l.hemi.color.set('#ffdcf4');
          l.hemi.groundColor.set('#7a4cc0');
          l.hemi.intensity = 1.15;
          l.key.color.set('#ffe2c4');
          l.key.intensity = 1.85;
          l.fill.color.set('#a98bff');
          l.fill.intensity = 0.95;
          l.rim.color.set('#ff9ed2');
          l.rim.intensity = 3.4;
        }
      : undefined,
    frame(w, h, cat) {
      const aspect = w / Math.max(1, h);
      // a step back for tall hats
      const top = SEAT + Math.max(2.42, cat) * SIZE + 0.07;
      const tall = top - LOW;
      camera.fov = 2 * Math.atan(tall / 2 / FAR) * (180 / Math.PI);
      camera.aspect = aspect;
      // Dudley right of the middle: the logo is on the other side
      const unit = tall / h;
      camera.setViewOffset(w, h, w / 2 - dudleyAt(w), (EYE - (top + LOW) / 2) / unit, w, h);
      const room = (w - dudleyAt(w)) * unit;
      // the castle peeps out between Dudley and the edge, whatever the shape of the screen
      const castleX = clamp(room * (DUSK ? 0.66 : 0.63), 1.45, 2.75);
      far.position.x = castleX * farther(CASTLE);
      far.scale.setScalar(0.8);
      heaven.u.uAspect.value = aspect;
      heaven.u.uSun.value.set((dudleyAt(w) + castleX / unit) / w, 0.55);
      heaven.u.uCat.value = dudleyAt(w) / w;
      lamp.position.x = lampSpot + clamp((aspect - 2.2) * -0.12, -0.18, 0.06);
      wings.forEach((g) => (g.visible = aspect > 2.9));
      more.forEach((g) => (g.visible = aspect > 4));
      // a clear view of the castle
      trees[1].position.x = room > 3.4 ? 5.1 : 4.05;
      const px = Math.min(2, window.devicePixelRatio || 1) / unit;
      air.u.uPx.value = px;
      [...showers, ...works].forEach((b) => (b.pts.material.uniforms.uPx.value = px));
    },
    /** something in the garden was tapped; false when it is not one of its toys */
    poke(name) {
      const [what, n] = name.split('-');
      const i = Number(n);
      if (what === 'tree') {
        shake[i] = 0;
        trees[i].getWorldPosition(spot);
        group.worldToLocal(spot);
        spot.y += 1.75 * trees[i].scale.y;
        spot.z += 0.6;
        showers[i % 2].go(spot, 1.7);
        sfx('homeLeaf');
        sfx('sparkle', { pitch: i * 2 });
      } else if (what === 'lamp') {
        on = !on;
        sfx(on ? 'homeLampOn' : 'homeLampOff');
      } else if (what === 'castle') {
        flash = 0;
        sfx('rocketUp');
        const tints = ['#ffc928', '#ff3f9f', '#2fb8ff', '#8b46ff', '#2fd67c'];
        party.length = 0;
        for (let k = 0; k < 7; k++) party.push({ at: time + 0.35 + k * 0.3, x: [-0.6, -4.6, -2.4, -6.6, -3.4, 0.4, -5.4][k] + rnd() * 0.5, y: 2.6 + ((k * 0.37) % 1) * 1.5, tint: tints[k % tints.length] });
      } else if (what === 'cushion') {
        squash = 0;
        sfx('homeBoing');
      } else if (what === 'cloud') {
        puff[i] = 0;
        sfx('djPuff');
      } else return false;
      return true;
    },
    /** what there is to look at when no finger is around: the yellow butterfly, now and then */
    interest: () => (time % 14 > 5 ? eye : null),
    update(dt, t) {
      time = t;
      heaven.u.uTime.value = t;
      air.u.uTime.value = t;
      banks.forEach((b, i) => {
        b.position.x = Math.sin(t * (0.05 + i * 0.02) + i * 2) * (0.5 + i * 0.12);
        b.position.y = Math.sin(t * 0.4 + i) * 0.04;
      });
      front.forEach((f, i) => {
        puff[i] += dt;
        const p = wobble(puff[i], 11, 3.4);
        f.position.set(Math.sin(t * 0.21 + i * 2.6) * 0.14, Math.sin(t * 0.55 + i * 1.7) * 0.035 + p * 0.13, 0);
        f.scale.y = 1 + p * 0.1;
      });
      trees.forEach((g, i) => {
        shake[i] += dt;
        g.rotation.z = Math.sin(t * 0.9 + i * 1.6) * 0.018 + wobble(shake[i], 19, 2.8) * 0.09;
        g.rotation.x = Math.sin(t * 0.7 + i) * 0.01;
      });
      flags.forEach((f, i) => (f.rotation.y = Math.sin(t * 3.2 + i) * 0.5));
      // the lantern flickers a little; a tap puts it out, or lights it again
      power += ((on ? 1 : 0) - power) * Math.min(1, dt * 9);
      const burn = power * (0.93 + Math.sin(t * 5.1) * 0.03 + Math.sin(t * 13.7) * 0.03);
      if (lampMat) {
        lampMat.emissiveIntensity = 1.5 * burn;
        lampMat.color.setRGB(0.3 + 0.7 * power, 0.26 + 0.74 * power, 0.5 + 0.5 * power);
      }
      halo.material.opacity = 0.62 * burn;
      lampLight.intensity = (DUSK ? 9 : 5) * burn;
      flash += dt;
      const win = 0.85 + Math.sin(t * 1.4) * 0.12 + (flash < 2.4 ? (0.5 + 0.5 * Math.sin(flash * 17)) * 1.3 : 0);
      lights.forEach((m) => (m.emissiveIntensity = win));
      while (party.length && party[0].at <= t) {
        const p = party.shift()!;
        spot.set(far.position.x + p.x, p.y, CASTLE + 1.2);
        works[party.length % works.length].go(spot, 3.1, p.tint);
        sfx('fireBang', { gain: 0.5 });
      }
      showers.forEach((b) => b.update(dt));
      works.forEach((b) => b.update(dt));
      squash += dt;
      const s = wobble(squash, 15, 3.6);
      pillow.scale.set(1 + s * 0.05, 1 - s * 0.2, 1 + s * 0.05);
      tassels.forEach((g, i) => (g.rotation.z = Math.sin(t * 1.5 + i * 2.2) * 0.09 + s * 0.6 * (i ? 1 : -1)));
      blocks.forEach((b, i) => {
        const hop = Math.max(0, Math.sin(t * 1.1 + i * 2.4) - 0.93) * 9;
        b.position.y = ground(b.position.x, b.position.z) + hop * 0.12;
        b.scale.set(1 - hop * 0.06, 1 + hop * 0.1, 1 - hop * 0.06);
      });
      // from cloud to cloud behind him, with a loop on the way
      const lap = (t * 0.42) % 11;
      const u = lap / 7;
      plane.visible = u < 1;
      if (plane.visible) {
        const loop = clamp((u - 0.4) / 0.22, 0, 1);
        const a = loop * Math.PI * 2;
        plane.position.set(-6.2 + u * 12.4 + Math.sin(a) * 0.55, 2.25 + Math.sin(u * 9) * 0.14 + (1 - Math.cos(a)) * 0.34, -2.9);
        plane.rotation.set(Math.sin(t * 1.7) * 0.12 - 0.25, -0.22, a + Math.cos(u * 9) * 0.12);
      }
      prop.material.opacity = 0.35 + Math.sin(t * 40) * 0.1;
      flyers.forEach((f, i) => {
        const a = t * (0.42 + i * 0.09) + i * 2.6;
        f.root.position.set(Math.sin(a) * (1.75 + i * 0.5) + 0.3, 1.35 + i * 0.35 + Math.sin(t * 1.3 + i * 2) * 0.42, 0.95 + Math.cos(a) * 0.5 - i * 1.1);
        f.root.rotation.z = -Math.cos(a) * 0.5;
        const flap = 0.35 + (0.5 + 0.5 * Math.sin(t * 15 + i)) * 0.95;
        f.wings[0].rotation.y = flap;
        f.wings[1].rotation.y = -flap;
        if (!i) eye.copy(f.root.position);
      });
    },
  };
}

/** a door with a round top */
function gate(w: number, h: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-w, 0);
  s.lineTo(w, 0);
  s.lineTo(w, h - w);
  s.absarc(0, h - w, w, 0, Math.PI, false);
  s.lineTo(-w, 0);
  return s;
}
export function glow(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,0.95)');
  grd.addColorStop(0.3, 'rgba(255,255,255,0.4)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
