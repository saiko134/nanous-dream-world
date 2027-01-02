/**
 * The top of the main menu: Dudley on the rocks by the sea at dusk, with a
 * lantern next to him and a lighthouse that turns its light across the bay.
 * A few things can be touched: the lantern, the lighthouse and the flowers.
 */
import * as THREE from 'three';
import { sfx } from '../core/feedback';
import { clamp, mulberry32 } from '../core/util';
import { contactShadow } from '../three/builder';
import { Burst, EveningBuilder, drift, glow } from './garden';
import type { EnvBuild } from './environments';

const FAR = 8.6;
/** the picture is this high at Dudley's place, and its lowest point lies here */
const TALL = 4.95;
const LOW = -0.98;
const EYE = 1.5;
/** how far away the lighthouse stands */
const ROCK = -9;
const SIZE = 0.96;
/** where the lantern stands */
const LAMP = new THREE.Vector3(-0.98, -0.2, 0.78);
const SEAT = 0.02;
/** his moon hangs there, up in the sky on the left */
const MOON = new THREE.Vector3(-2.4, 5, 2.6);
const farther = (z: number) => (FAR - z) / FAR;

/** Dudley's place in the picture, in pixels from the left (`--cat` in hero.css is the same place) */
export const catAt = (w: number) => w / 2 + Math.min(w * 0.19, 190);

const DUSK = `
  uniform float uTime; uniform vec2 uLamp; uniform float uBeam; uniform float uCat; uniform float uAspect; uniform float uSea; uniform float uMelt;
  varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float cone(vec2 d, float dir, float wide){
    float r = length(d);
    float a = abs(atan(d.x * sin(dir) - d.y * cos(dir), d.x * cos(dir) + d.y * sin(dir)));
    return smoothstep(wide, wide * 0.25, a) * exp(-r * 0.85) * smoothstep(0.0, 0.05, r);
  }
  void main(){
    vec2 q = vec2(vUv.x * uAspect, vUv.y);
    float up = (vUv.y - uSea) / (1.0 - uSea);
    vec3 top = vec3(0.115, 0.045, 0.300), high = vec3(0.235, 0.100, 0.520), mid = vec3(0.600, 0.240, 0.640), low = vec3(1.0, 0.56, 0.52);
    vec3 c;
    vec2 lamp = (vUv - uLamp) * vec2(uAspect, 1.0);
    if (up > 0.0) {
      c = mix(low, mid, smoothstep(0.0, 0.26, up));
      c = mix(c, high, smoothstep(0.15, 0.48, up));
      c = mix(c, top, smoothstep(0.42, 0.95, up));
      // black fur needs something bright behind it
      vec2 e = (vUv - vec2(uCat, uSea + 0.05)) * vec2(uAspect, 1.0);
      c += vec3(0.95, 0.36, 0.55) * 0.42 * exp(-dot(e, e) * 9.0);
      // stars
      vec2 g = q * 15.0, cell = floor(g);
      float h = hash(cell);
      vec2 s = fract(g) - 0.5 - (vec2(hash(cell + 7.0), hash(cell + 3.0)) - 0.5) * 0.6;
      float size = 0.05 + 0.09 * hash(cell + 11.0);
      c += vec3(1.0, 0.93, 0.86) * step(0.74, h) * smoothstep(0.30, 0.62, up) * (smoothstep(size, 0.0, length(s)) + 0.3 * smoothstep(size * 2.8, 0.0, length(s))) * (0.55 + 0.45 * sin(uTime * (0.8 + h) + h * 40.0));
      // round evening clouds above the water
      vec2 p = vec2(q.x * 3.2 + uTime * 0.012, up * 5.2);
      float n = noise(p) * 0.56 + noise(p * 2.1 + 4.0) * 0.29 + noise(p * 4.3 + 9.0) * 0.15;
      float cloud = smoothstep(0.50, 0.60, n + 0.13 * smoothstep(0.34, 0.06, up) - 0.34 * smoothstep(0.30, 0.66, up));
      float lit = smoothstep(0.50, 0.80, n);
      c = mix(c, mix(vec3(0.99, 0.55, 0.66), vec3(0.56, 0.25, 0.66), clamp(lit * 0.9 + up * 0.8, 0.0, 1.0)), cloud * 0.72);
      // the light of the tower, to both sides
      c += vec3(1.0, 0.80, 0.50) * uBeam * (cone(lamp, 2.96 + 0.10 * sin(uTime * 0.35), 0.17) * 0.95 + cone(lamp, 0.16 + 0.10 * sin(uTime * 0.35), 0.24) * 0.85);
      // hills along the bay, with a village that has its lamps on
      float land = 0.085 + 0.05 * sin(q.x * 3.7 + 0.8) + 0.022 * sin(q.x * 11.0) + 0.06 * smoothstep(0.35, 0.0, vUv.x);
      float in1 = smoothstep(land + 0.006, land - 0.006, up);
      c = mix(c, mix(vec3(0.50, 0.22, 0.56), vec3(0.30, 0.13, 0.44), smoothstep(land, 0.0, up)), in1);
      vec2 w = vec2(q.x * 46.0, up * 52.0), wc = floor(w);
      float on = step(0.80, hash(wc + 2.0)) * step(up, land * 0.55) * smoothstep(0.0, 0.01, up);
      vec2 wp = fract(w) - 0.5;
      c += vec3(1.0, 0.74, 0.36) * on * smoothstep(0.34, 0.10, length(wp)) * 0.95;
    } else {
      float d = -up * (1.0 - uSea) / uSea;
      c = mix(vec3(0.80, 0.38, 0.56), vec3(0.34, 0.15, 0.52), smoothstep(0.0, 0.26, d));
      c = mix(c, vec3(0.105, 0.055, 0.31), smoothstep(0.18, 0.85, d));
      // waves that lie closer together in the distance
      float z = 1.0 / (d + 0.07);
      vec2 p = vec2((q.x - uCat * uAspect) * z * 1.3, z * 2.1);
      float n = noise(p * vec2(1.0, 2.3) + vec2(uTime * 0.22, uTime * 0.42)) * 0.6 + noise(p * vec2(2.3, 4.6) - vec2(uTime * 0.3, -uTime * 0.25)) * 0.4;
      float glint = smoothstep(0.60, 0.74, n);
      c = mix(c, c * 0.72, smoothstep(0.52, 0.34, n) * 0.55);
      c += vec3(0.95, 0.50, 0.66) * glint * 0.26 * exp(-d * 1.8);
      // the lamps of the tower and of the village on the water
      float road = exp(-pow((vUv.x - uLamp.x) * uAspect / (0.045 + d * 0.17), 2.0));
      c += vec3(1.0, 0.72, 0.38) * road * (0.16 + 0.95 * glint) * exp(-d * 1.0) * (0.55 + 0.45 * uBeam);
      float shore = exp(-pow((vUv.x - 0.16) * uAspect / (0.13 + d * 0.16), 2.0));
      c += vec3(1.0, 0.62, 0.42) * shore * glint * 0.55 * exp(-d * 2.2);
    }
    // the lamp itself
    c += vec3(1.0, 0.78, 0.48) * uBeam * (0.42 * exp(-length(lamp) * 9.0) + 0.16 * exp(-length(lamp) * 3.0));
    // (on the menu the sky melts into the page above it)
    float melt = mix(1.0, smoothstep(1.0, 0.90, vUv.y), uMelt);
    gl_FragColor = vec4(min(c, vec3(1.0)) * melt, melt);
  }`;

export function backdrop() {
  const mat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: { uTime: { value: 0 }, uLamp: { value: new THREE.Vector2(0.9, 0.8) }, uBeam: { value: 1 }, uCat: { value: 0.7 }, uAspect: { value: 1.2 }, uSea: { value: 0.44 }, uMelt: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }',
    fragmentShader: DUSK,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, u: mat.uniforms };
}

/** a weathered stone: a ball with dents, always the same for the same number */
function stone(seed: number, rough = 0.2, chips = 9): THREE.BufferGeometry {
  const r = mulberry32(seed);
  const g = new THREE.IcosahedronGeometry(1, 3);
  const p = g.getAttribute('position');
  // a few flat sides, as if pieces broke off
  const cuts = Array.from({ length: chips }, () => ({ n: new THREE.Vector3(r() - 0.5, r() - 0.35, r() - 0.5).normalize(), d: 0.72 + r() * 0.2 }));
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    for (const c of cuts) {
      const over = v.dot(c.n) - c.d;
      if (over > 0) v.addScaledVector(c.n, -over * (0.7 + rough));
    }
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

const wobble = (age: number, speed: number, fade: number) => (age > 3 ? 0 : Math.sin(age * speed) * Math.exp(-age * fade));

const still = (g: THREE.Group) => {
  g.traverse((o) => ((o as THREE.Mesh).castShadow = false));
  return g;
};
const sprite = (color: string, size: number) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  s.scale.setScalar(size);
  return s;
};
const lit = (g: THREE.Object3D, tag: string) => {
  const list: THREE.MeshStandardMaterial[] = [];
  g.traverse((o) => o.userData.tag === tag && list.push((o as THREE.Mesh).material as THREE.MeshStandardMaterial));
  return list;
};

/** the lighthouse on its island, also in the distance when Dudley brings something (delivery.ts) */
export function lighthouse(rnd: () => number) {
  const isle = new THREE.Group();
  const ib = new EveningBuilder(0.42);
  const rocks: [number, number, number, number, number][] = [[0, -0.42, 0, 2.0, 0.85], [-1.7, -0.62, 0.3, 1.15, 0.6], [1.7, -0.55, 0.1, 1.5, 0.8], [-2.7, -0.78, 0.2, 0.7, 0.4], [3.2, -0.6, -0.2, 1.5, 0.95], [0.7, -0.72, 1.0, 0.9, 0.5], [-0.8, -0.72, 0.9, 0.8, 0.45]];
  rocks.forEach(([x, y, z, sx, sy], i) => ib.add(stone(20 + i), { x, y, z, sx, sy, sz: sx * 0.8, ry: i * 1.3, color: '#4a3168', top: '#c58cae', finish: 'matte' }));
  for (let i = 0; i < 44; i++) {
    const a = rnd() * Math.PI * 2;
    ib.sphere(0.08 + rnd() * 0.12, { x: 0.4 + Math.cos(a) * 1.9, y: 0.02 + rnd() * 0.1, z: 0.4 + Math.sin(a) * 0.9, sy: 0.85, color: i % 4 ? '#1d5358' : '#8a3a80', top: i % 4 ? '#4f9f86' : '#e07fb8', finish: 'matte', seg: 8 });
  }
  // steps up to the door
  for (let i = 0; i < 7; i++) ib.box(0.44, 0.09, 0.22, { x: -0.95 + i * 0.13, y: -0.38 + i * 0.085, z: 1.3 - i * 0.1, color: '#9a78a8', top: '#f0cfe0', r: 0.02 });
  isle.add(still(ib.build('isle')));

  const tb = new EveningBuilder(0.14);
  // white, with red bands: wide at the foot and narrow at the lamp
  const wide = (u: number) => 0.62 - 0.27 * u ** 0.8;
  const H = 3.5;
  const bands = 6;
  for (let i = 0; i < bands; i++) {
    const a = i / bands;
    const b = (i + 1) / bands;
    tb.cyl(wide(b), wide(a), H / bands + 0.002, { y: 0.28 + (a + b) * 0.5 * H, color: i % 2 ? '#e8d6ea' : '#c43f6c', top: i % 2 ? '#fff6f2' : '#f0688d', finish: 'satin', seg: 30 });
  }
  tb.cyl(0.72, 0.8, 0.16, { y: 0.26, color: '#a98bb8', top: '#ead4ea', finish: 'satin', seg: 30 });
  tb.cyl(0.58, 0.4, 0.2, { y: 0.28 + H + 0.05, color: '#8c5a90', top: '#f4d8e6', finish: 'satin', seg: 30 });
  tb.cyl(0.62, 0.62, 0.05, { y: 0.28 + H + 0.17, color: '#6a3f78', top: '#b886b8', finish: 'satin', seg: 30 });
  const deck = 0.28 + H + 0.2;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    tb.cyl(0.014, 0.014, 0.24, { x: Math.cos(a) * 0.58, y: deck + 0.11, z: Math.sin(a) * 0.58, color: '#f0cfe4', finish: 'satin', seg: 5 });
  }
  for (const y of [0.12, 0.23]) tb.torus(0.58, 0.016, { y: deck + y, rx: Math.PI / 2, color: '#f7dcec', finish: 'satin', seg: 30 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    tb.cyl(0.02, 0.02, 0.56, { x: Math.cos(a) * 0.34, y: deck + 0.28, z: Math.sin(a) * 0.34, color: '#5d2f5c', finish: 'satin', seg: 6 });
  }
  tb.cyl(0.37, 0.37, 0.06, { y: deck + 0.57, color: '#5d2f5c', finish: 'satin', seg: 24 });
  tb.cone(0.47, 0.46, { y: deck + 0.82, color: '#b52f5e', top: '#ff8aa6', finish: 'satin', seg: 24 });
  tb.sphere(0.07, { y: deck + 1.08, color: '#ffd060', finish: 'metal', seg: 12 });
  tb.cyl(0.25, 0.25, 0.48, { y: deck + 0.29, color: '#fff0b8', finish: 'glow', tag: 'lamp', seg: 20 });
  // the door and the windows
  tb.box(0.26, 0.44, 0.06, { y: 0.56, z: 0.6, color: '#7a3f5a', top: '#b06a72', r: 0.03 });
  for (const [y, x] of [[1.35, -0.06], [2.05, 0.05], [2.78, -0.04]] as const) {
    const z = wide((y - 0.28) / H);
    tb.box(0.17, 0.27, 0.05, { x, y, z, color: '#7a3f5a', r: 0.05 });
    tb.box(0.11, 0.2, 0.05, { x, y, z: z + 0.02, color: '#ffd577', finish: 'glow', tag: 'light', r: 0.03 });
  }
  // the keeper's house
  tb.box(1.15, 0.62, 0.8, { x: 1.3, y: 0.42, z: 0.1, color: '#dcc2e2', top: '#fff0f2', r: 0.04 });
  const roof = new THREE.CylinderGeometry(0.62, 0.62, 1.3, 3, 1);
  tb.add(roof, { x: 1.3, y: 0.92, z: 0.1, rz: Math.PI / 2, rx: Math.PI / 2, sx: 0.62, color: '#9c2f5c', top: '#ef7594', finish: 'satin' });
  tb.box(0.16, 0.4, 0.16, { x: 1.66, y: 1.18, z: 0, color: '#b88aa8', top: '#f0d2e0', r: 0.02 });
  for (const x of [1.04, 1.52]) tb.box(0.2, 0.24, 0.05, { x, y: 0.46, z: 0.5, color: '#ffd577', finish: 'glow', tag: 'light', r: 0.03 });
  const tower = still(tb.build('tower'));
  isle.add(tower);
  const beacon = sprite('#ffe2a0', 3.0);
  beacon.position.set(0, deck + 0.3, 0.5);
  isle.add(beacon);
  const windows = lit(tower, 'light');
  const lamp = lit(tower, 'lamp');
  return {
    isle,
    /** how bright the lamp is, 0 to 1 and a bit */
    shine(b: number, t: number) {
      beacon.material.opacity = 0.85 * b;
      beacon.scale.setScalar(2.7 + b * 0.5);
      lamp.forEach((m) => (m.emissiveIntensity = 1.5 * b));
      windows.forEach((m) => (m.emissiveIntensity = 0.95 + Math.sin(t * 1.3) * 0.08));
    },
    /** where the lamp is, this far in front of the tower */
    lampAt(v: THREE.Vector3, z = 0) {
      isle.updateWorldMatrix(true, false);
      return v.set(0, deck + 0.3, z).applyMatrix4(isle.matrixWorld);
    },
  };
}

export function shore(): EnvBuild {
  const group = new THREE.Group();
  const rnd = mulberry32(412);
  const back = backdrop();
  group.add(back.mesh);

  const house = lighthouse(rnd);
  const { isle } = house;
  isle.position.z = ROCK;
  group.add(isle);

  /* ---------------- the rocks he sits on ---------------- */
  const rb = new EveningBuilder(0.3);
  const big: [number, number, number, number, number, number][] = [
    [0, -0.72, 0, 1.95, 0.74, 1.35],
    [-1.75, -0.98, 0.25, 1.35, 0.62, 1.1],
    [1.9, -0.82, -0.1, 1.5, 0.78, 1.2],
    [-3.2, -1.22, 0.2, 1.3, 0.6, 1.0],
    [3.6, -0.86, 0, 1.6, 0.9, 1.2],
    [0.9, -1.02, 1.2, 1.2, 0.5, 0.7],
    [-0.9, -1.1, 1.2, 1.1, 0.5, 0.7],
    [-4.9, -1.3, 0.2, 1.6, 0.6, 1.0],
    [5.6, -1.0, 0, 1.8, 0.9, 1.2],
  ];
  big.forEach(([x, y, z, sx, sy, sz], i) => rb.add(stone(50 + i, 0.3, 26), { x, y, z, sx, sy, sz, ry: i * 2.1, color: '#190d38', top: '#553a78', finish: 'matte' }));
  // soft moss on top, where he sits
  rb.sphere(1, { y: -0.3, z: 0.02, sx: 1.16, sy: 0.33, sz: 0.86, color: '#1b3f52', top: '#4c9a80', finish: 'matte', seg: 34 });
  rb.sphere(1, { x: 1.75, y: -0.33, z: 0.1, sx: 1.05, sy: 0.33, sz: 0.7, color: '#1b3f52', top: '#47907c', finish: 'matte', seg: 26 });
  for (let i = 0; i < 70; i++) {
    const side = i % 3 ? 1 : -1;
    const x = side > 0 ? 0.75 + rnd() * 3.4 : -(0.8 + rnd() * 1.5);
    const z = 0.35 + rnd() * 0.75;
    const y = (Math.abs(x) < 2.8 ? -0.22 : -0.3) - (z - 0.3) * 0.26 - (side < 0 ? 0.2 : 0);
    for (let k = 0; k < 4; k++) rb.cone(0.032, 0.2 + rnd() * 0.17, { x: x + (k - 1.5) * 0.06, y: y + 0.08, z: z + rnd() * 0.08, rz: (1.5 - k) * 0.26, color: '#1d5a60', top: '#6fc28a', seg: 5 });
  }
  const ground = rb.build('rocks');
  ground.traverse((o) => ((o as THREE.Mesh).castShadow = false));
  group.add(ground);
  const under = contactShadow(2.5, 1.9, 0.62);
  under.position.set(0, 0.035, 0.05);
  group.add(under);

  /* ---------------- flowers, in two bunches that sway ---------------- */
  const bunch = (n: number, spread: number, seed: number, scale = 1) => {
    const r = mulberry32(seed);
    const b = new EveningBuilder(0.13);
    const tints = [['#e84f97', '#ffb0d4'], ['#f478ae', '#ffd3e6'], ['#c969d8', '#f0baff'], ['#ff8fb8', '#ffe4ee']];
    for (let i = 0; i < n; i++) {
      const x = (r() - 0.5) * spread;
      const z = (r() - 0.5) * 0.7;
      const y = 0.16 + r() * 0.42 * (1 - Math.abs(x) / spread);
      b.tube([new THREE.Vector3(x * 0.6, -0.25, z), new THREE.Vector3(x * 0.85, y * 0.5, z), new THREE.Vector3(x, y, z)], 0.014, { color: '#2c7a70', top: '#7fcf90', seg: 5 });
      const [c, top] = tints[Math.floor(r() * tints.length)];
      const s = (0.066 + r() * 0.036) * scale;
      const lean = (r() - 0.5) * 0.7;
      b.within(1, [x, y, z + 0.05], (m) => {
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2 + i;
          m.add(new THREE.SphereGeometry(s, 9, 6), { x: Math.cos(a) * s * 0.95, y: Math.sin(a) * s * 0.95, sz: 0.42, color: c, top, finish: 'satin' });
        }
        m.add(new THREE.SphereGeometry(s * 0.55, 8, 6), { z: s * 0.36, sz: 0.6, color: '#ffb43c', top: '#ffe9a0', finish: 'satin' });
      }, lean);
      b.add(new THREE.SphereGeometry(0.1, 8, 6), { x: x + (i % 2 ? 0.1 : -0.1), y: y * 0.45 + 0.02, z: z + 0.06, sx: 1.35, sy: 0.3, rz: (i % 2 ? 1 : -1) * (0.3 + r() * 0.5), color: '#1a5a5e', top: '#55ac80', finish: 'satin' });
    }
    return still(b.build('flowers'));
  };
  const flowers = [bunch(30, 1.9, 5), bunch(11, 0.95, 8, 0.9), bunch(30, 2.4, 13)];
  flowers[0].position.set(1.62, -0.52, 1.25);
  flowers[1].position.set(-2.0, -0.86, 1.0);
  flowers[2].position.set(3.9, -0.5, 0.9);
  flowers.forEach((f) => group.add(f));

  /* ---------------- the lantern ---------------- */
  const lb = new EveningBuilder(0.04);
  const brass = { color: '#a8671f', top: '#ffd67a', finish: 'metal' as const };
  lb.cyl(0.25, 0.28, 0.09, { y: 0.045, ...brass, seg: 24 });
  lb.cyl(0.21, 0.23, 0.05, { y: 0.11, ...brass, seg: 24 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    lb.cyl(0.02, 0.02, 0.48, { x: Math.cos(a) * 0.2, y: 0.36, z: Math.sin(a) * 0.2, ...brass, seg: 8 });
  }
  lb.cyl(0.16, 0.17, 0.44, { y: 0.35, color: '#ffc05a', finish: 'glow', tag: 'flame', seg: 20 });
  lb.torus(0.2, 0.018, { y: 0.36, rx: Math.PI / 2, ...brass, seg: 24 });
  lb.cyl(0.14, 0.27, 0.15, { y: 0.66, ...brass, seg: 24 });
  lb.cyl(0.1, 0.13, 0.08, { y: 0.77, ...brass, seg: 18 });
  lb.sphere(0.1, { y: 0.82, sy: 0.55, ...brass, seg: 16 });
  lb.torus(0.17, 0.02, { y: 0.93, arc: Math.PI, ...brass, seg: 20 });
  const lantern = lb.build('lantern');
  lantern.position.copy(LAMP);
  lantern.rotation.y = 0.25;
  const core = sprite('#fff0bc', 0.62);
  core.position.set(0, 0.34, 0.26);
  lantern.add(core);
  const halo = sprite('#ffa94a', 3.1);
  halo.position.set(0, 0.38, 0.1);
  lantern.add(halo);
  const warm = new THREE.PointLight('#ffae55', 9, 4.6, 2);
  warm.position.set(0.1, 0.5, 0.5);
  lantern.add(warm);
  group.add(lantern);
  const foot = contactShadow(0.9, 0.7, 0.6);
  foot.position.set(LAMP.x, LAMP.y + 0.05, LAMP.z);
  group.add(foot);

  /* ---------------- a moth that likes the lantern ---------------- */
  const moth = new THREE.Group();
  const wingMat = new THREE.MeshBasicMaterial({ color: '#ffe3a6', side: THREE.DoubleSide, toneMapped: false });
  const wings = [-1, 1].map((side) => {
    const pivot = new THREE.Group();
    const fore = new THREE.Mesh(new THREE.CircleGeometry(0.085, 14), wingMat);
    fore.scale.set(1.25, 0.9, 1);
    fore.position.set(side * 0.1, 0.03, 0);
    const hind = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), wingMat);
    hind.position.set(side * 0.07, -0.06, 0);
    pivot.add(fore, hind);
    moth.add(pivot);
    return pivot;
  });
  moth.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.11, 4, 8), new THREE.MeshBasicMaterial({ color: '#7a5a3a', toneMapped: false })));
  group.add(moth);

  const air = drift(16, 26, rnd);
  group.add(air.pts);
  const showers = [0, 1].map(() => new Burst('petal', 46, rnd));
  const sparks = new Burst('star', 60, rnd);
  [...showers, sparks].forEach((b) => group.add(b.pts));

  /* ---------------- roomy places for fingers ---------------- */
  const targets: THREE.Mesh[] = [];
  const target = (name: string, parent: THREE.Object3D, w: number, h: number, y: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.5), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
    m.name = name;
    m.position.y = y;
    parent.add(m);
    targets.push(m);
  };
  target('lantern', lantern, 0.85, 1.25, 0.5);
  target('tower', isle, 2.4, 5.6, 2.4);
  target('flower-0', flowers[0], 1.9, 0.9, 0.2);
  target('flower-1', flowers[1], 1.1, 0.8, 0.15);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.set(0, EYE + 0.35, FAR);
  camera.lookAt(0, EYE, 0);

  const flame = lit(lantern, 'flame');

  const shake = flowers.map(() => 9);
  let call = 9;
  let on = true;
  let power = 1;
  let time = 0;
  const eye = new THREE.Vector3();
  const spot = new THREE.Vector3();
  const size = new THREE.Vector2(1, 1);
  /** where the lamp of the tower is in the picture, for the beams in the sky */
  const aim = () => {
    house.lampAt(spot);
    camera.updateMatrixWorld();
    spot.project(camera);
    back.u.uLamp.value.set(spot.x * 0.5 + 0.5, spot.y * 0.5 + 0.5);
  };

  return {
    group,
    camera,
    catPos: new THREE.Vector3(0, SEAT, 0.02),
    catScale: SIZE,
    catRotY: -0.42,
    tappables: targets,
    light(l) {
      l.hemi.color.set('#ffd9ee');
      l.hemi.groundColor.set('#6a46c4');
      l.hemi.intensity = 1.1;
      l.key.color.set('#ffdcb8');
      l.key.intensity = 1.75;
      l.fill.color.set('#9f8cff');
      l.fill.intensity = 0.9;
      l.rim.color.set('#ff9cc4');
      l.rim.intensity = 3.6;
    },
    frame(w, h, cat) {
      size.set(w, h);
      // a step back for tall hats
      const tall = TALL + Math.max(0, cat - 2.75) * SIZE;
      camera.fov = 2 * Math.atan(tall / 2 / FAR) * (180 / Math.PI);
      camera.aspect = w / Math.max(1, h);
      const unit = tall / h;
      const mid = LOW + tall / 2;
      camera.setViewOffset(w, h, w / 2 - catAt(w), (EYE - mid) / unit, w, h);
      camera.updateProjectionMatrix();
      const room = (w - catAt(w)) * unit;
      // the tower stands between Dudley and the edge, its foot in the water
      isle.position.x = clamp(room * 0.62, 1.05, 3.1) * farther(ROCK);
      isle.position.y = 1.02 * farther(ROCK) - 1.5;
      back.u.uAspect.value = w / Math.max(1, h);
      back.u.uCat.value = catAt(w) / w;
      aim();
      const px = Math.min(2, window.devicePixelRatio || 1) / unit;
      air.u.uPx.value = px;
      [...showers, sparks].forEach((b) => (b.pts.material.uniforms.uPx.value = px));
    },
    poke(name) {
      const [what, n] = name.split('-');
      if (what === 'lantern') {
        on = !on;
        sfx(on ? 'homeLampOn' : 'homeLampOff');
      } else if (what === 'tower') {
        call = 0;
        house.lampAt(spot, 1);
        group.worldToLocal(spot);
        sparks.go(spot, 3.0, '#ffd45c');
        sfx('sparkle', { pitch: 3 });
        sfx('homeLampOn');
      } else if (what === 'flower') {
        const i = Number(n);
        shake[i] = 0;
        flowers[i].getWorldPosition(spot);
        spot.y += 0.4;
        spot.z += 0.3;
        showers[i % 2].go(spot, 1.1);
        sfx('homeLeaf');
      } else return false;
      return true;
    },
    // he looks up at his moon, follows the moth for a while, and looks at you
    interest: () => (time % 18 < 7 ? MOON : time % 18 < 12 ? eye : null),
    update(dt, t) {
      time = t;
      back.u.uTime.value = t;
      air.u.uTime.value = t;
      call += dt;
      // a tap on the tower: it calls back with two short flashes
      const flash = call < 1.9 ? (call < 0.28 || (call > 0.5 && call < 0.78) ? 1.7 : 0.12) : 1;
      const beam = flash * (0.86 + 0.14 * Math.sin(t * 0.9));
      back.u.uBeam.value += (beam - back.u.uBeam.value) * Math.min(1, dt * 16);
      const b = back.u.uBeam.value;
      house.shine(b, t);
      power += ((on ? 1 : 0) - power) * Math.min(1, dt * 9);
      const burn = power * (0.93 + Math.sin(t * 5.3) * 0.035 + Math.sin(t * 13.1) * 0.03);
      flame.forEach((m) => {
        m.emissiveIntensity = 1.35 * burn;
        m.color.setRGB(0.3 + 0.7 * power, 0.2 + 0.5 * power, 0.4 - 0.16 * power);
      });
      halo.material.opacity = 0.8 * burn;
      core.material.opacity = burn;
      warm.intensity = 9 * burn;
      flowers.forEach((f, i) => {
        shake[i] += dt;
        f.rotation.z = Math.sin(t * 1.0 + i * 1.9) * 0.03 + wobble(shake[i], 17, 2.8) * 0.13;
      });
      showers.forEach((s) => s.update(dt));
      sparks.update(dt);
      // around the lantern, and now and then a visit to Dudley's nose
      const a = t * 1.15;
      const away = Math.sin(clamp(((t % 18) - 6.5) / 6, 0, 1) * Math.PI);
      moth.position.set(LAMP.x + Math.cos(a) * 0.42 - away * 0.02, 0.62 + Math.sin(a * 1.7) * 0.2 + away * 1.15, 0.95 + Math.sin(a) * 0.25);
      moth.rotation.z = -Math.sin(a) * 0.45;
      const flap = 0.3 + (0.5 + 0.5 * Math.sin(t * 21)) * 1.0;
      wings[0].rotation.y = flap;
      wings[1].rotation.y = -flap;
      eye.copy(moth.position);
    },
  };
}
