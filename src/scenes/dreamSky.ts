/**
 * The start screen: Dudley on his cloud, high above a sea of clouds, in front
 * of an enormous moon with cat ears.
 *
 * While the game loads he sleeps and the moon fills up with light. Then he
 * wakes, the northern lights come on and the six games float around him in
 * dream bubbles. A finger spins the bubbles and leaves stardust; a tap sends
 * him straight through the moon, into the game.
 *
 * Nearly everything moves inside the graphics chip (clouds, stars, dust, the
 * whale), so a phone has very little to work out for every picture.
 */
import * as THREE from 'three';
import { Cat, type CatLook } from '../cat/CatRig';
import { power } from '../core/power';
import { clamp, damp, mulberry32, prefersReducedMotion } from '../core/util';
import { disposeObject } from '../three/builder';
import { useEnv } from '../three/env';
import { dreamyLights } from '../three/stage';
import { TOYS, type Toy } from './dreamToys';

/** how far the camera stands from Dudley, and how high */
const FAR = 12;
const EYE = 1;
/** where he sits on the screen, from the top */
const SEAT = 0.655;
const MOON_Z = -20;
const WHALE_Z = -13;
/** things that far away look this much smaller */
const farther = (z: number) => (FAR - z) / FAR;

/** the colours go to the screen exactly as they are written here */
const raw = (c: string) => {
  const n = parseInt(c.slice(1), 16);
  return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};
const glsl = (c: string) => {
  const v = raw(c);
  return `vec3(${v.x.toFixed(4)}, ${v.y.toFixed(4)}, ${v.z.toFixed(4)})`;
};
const HORIZON = '#f07fb4';

/** 0 before `from`, 1 after `to` */
const part = (t: number, from: number, to: number) => clamp((t - from) / (to - from), 0, 1);
const smooth = (u: number) => u * u * (3 - 2 * u);
/** shoots a little past its goal and comes back */
const spring = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 - Math.cos(u * Math.PI * 2.4) * Math.exp(-u * 5.2));

/* ---------------- the sky ---------------- */

const SKY = /* glsl */ `
  uniform float uTime; uniform float uAspect; uniform float uHorizon; uniform float uWake; uniform float uWarp;
  uniform vec2 uMoon; uniform float uDisc; uniform vec2 uPan; varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float stars(vec2 q, float many, float cut, float t){
    vec2 g = q * many, cell = floor(g);
    float h = hash(cell);
    if (h < cut) return 0.0;
    vec2 s = fract(g) - 0.5 - (vec2(hash(cell + 7.0), hash(cell + 3.0)) - 0.5) * 0.4;
    float size = 0.05 + 0.10 * hash(cell + 11.0);
    return (smoothstep(size, 0.0, length(s)) + 0.25 * smoothstep(size * 1.9, 0.0, length(s))) * (0.56 + 0.44 * sin(t * (0.9 + h * 1.4) + h * 90.0));
  }
  void main(){
    float up = vUv.y - uHorizon;                 // above the horizon, in screens
    vec2 q = vec2((vUv.x - 0.5) * uAspect, up);  // the same measure both ways
    vec2 m = (vUv - uMoon) * vec2(uAspect, 1.0);
    float r = length(m);
    // behind the moon there is nothing to see
    if (r < uDisc) { gl_FragColor = vec4(${glsl(HORIZON)}, 1.0); return; }
    float a = atan(m.y, m.x);

    vec3 c = mix(${glsl('#d9508f')}, ${glsl('#7a2796')}, smoothstep(0.0, 0.17, up));
    c = mix(c, ${glsl('#43189a')}, smoothstep(0.10, 0.34, up));
    c = mix(c, ${glsl('#160a48')}, smoothstep(0.28, 0.62, up));
    c += ${glsl('#ff9a6e')} * 0.36 * exp(-abs(up) * 17.0);

    // the northern lights: two curtains that wave
    float high = smoothstep(0.05, 0.22, up);
    for (int i = 0; i < 2; i++) {
      float f = float(i);
      float line = 0.24 + f * 0.15 + 0.055 * sin(q.x * (4.2 - f) + uTime * (0.32 + f * 0.13) + f * 2.0) + 0.03 * sin(q.x * 9.0 - uTime * 0.45 + f);
      float d = up - line;
      float curtain = d > 0.0 ? exp(-d * (9.0 - f * 2.0)) : exp(d * 60.0);
      float folds = 0.55 + 0.45 * sin(q.x * 34.0 + sin(q.x * 7.0 + uTime * 0.5) * 3.0 + uTime * (0.9 - f * 1.5));
      vec3 tint = mix(${glsl('#1fffb4')}, ${glsl('#9a5cff')}, clamp(d * 3.4 - 0.05 + f * 0.25, 0.0, 1.0));
      float glow = curtain * folds * high * uWake;
      c = mix(c, tint, glow * (0.55 - f * 0.12)) + tint * glow * 0.16;
    }

    // stars, near and far
    float night = smoothstep(0.03, 0.30, up);
    c += ${glsl('#fff0d8')} * (stars(q + uPan * 0.5, 16.0, 0.66, uTime) + 0.6 * stars(q + uPan * 0.25 + 3.7, 30.0, 0.62, uTime * 1.3)) * night * (0.55 + 0.45 * uWake);
    // a falling star, every few seconds a different one
    float turn = floor(uTime / 3.4), go = fract(uTime / 3.4) * 3.4;
    vec2 from = vec2((hash(vec2(turn, 1.0)) - 0.25) * uAspect, 0.40 + 0.22 * hash(vec2(turn, 2.0)));
    vec2 way = normalize(vec2(-1.0, -0.42 - 0.3 * hash(vec2(turn, 5.0))));
    vec2 k = q - from - way * go * 0.75;
    float along = dot(k, -way), off = abs(dot(k, vec2(way.y, -way.x)));
    c += ${glsl('#fff6df')} * smoothstep(0.0045 * (1.0 - along * 5.0), 0.0, off) * step(0.0, along) * smoothstep(0.20, 0.0, along) * smoothstep(0.75, 0.3, go) * uWake;

    // the light of the moon, with slow rays
    float ray = pow(0.5 + 0.5 * sin(a * 11.0 + uTime * 0.12), 3.0) + 0.7 * pow(0.5 + 0.5 * sin(a * 17.0 - uTime * 0.09), 4.0);
    c += ${glsl('#ff86cf')} * (0.24 * exp(-r * 4.6) + 0.20 * ray * exp(-r * 2.6)) * (0.25 + 0.75 * uWake);

    // under the horizon: the glow between the clouds
    c = mix(c, mix(${glsl(HORIZON)}, ${glsl('#5a2aa6')}, smoothstep(0.0, 0.26, -up)), smoothstep(0.035, -0.02, up));

    // through the moon: every star becomes a line
    if (uWarp > 0.0) {
      float n = floor(a * 26.0), h = hash(vec2(n, 4.0));
      float s = fract(r * 0.9 - uTime * (1.6 + h) + h * 7.0);
      c += mix(${glsl('#ffe9b8')}, ${glsl('#d9b8ff')}, h) * uWarp * step(0.45, h) * smoothstep(0.75, 1.0, s) * smoothstep(0.5, 0.05, abs(fract(a * 26.0) - 0.5)) * smoothstep(0.05, 0.4, r) * 1.2;
    }
    // asleep: dark and blue
    c = mix(c * vec3(0.42, 0.40, 0.68), c, 0.18 + 0.82 * uWake);
    // the letters at the top always stand out
    c *= 1.0 - 0.28 * smoothstep(0.62, 1.0, vUv.y);
    gl_FragColor = vec4(min(c, vec3(1.0)), 1.0);
  }`;

function sky() {
  const mat = new THREE.ShaderMaterial({
    depthWrite: false,
    toneMapped: false,
    uniforms: { uDisc: { value: 0 }, uTime: { value: 0 }, uAspect: { value: 0.5 }, uHorizon: { value: 0.42 }, uWake: { value: 0 }, uWarp: { value: 0 }, uMoon: { value: new THREE.Vector2(0.5, 0.5) }, uPan: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }',
    fragmentShader: SKY,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  // after the clouds and Dudley: only what is still empty is painted
  mesh.renderOrder = 20;
  return { mesh, u: mat.uniforms };
}

/* ---------------- the moon with cat ears ---------------- */

const MOON = /* glsl */ `
  uniform float uTime; uniform float uFill; uniform float uFlash; uniform float uEars; varying vec2 vP;
  float crater(vec2 p, vec2 at, float r){ float d = length(p - at) / r; return smoothstep(1.0, 0.82, d) - 0.55 * smoothstep(0.95, 0.35, length(p - at - vec2(-0.12, 0.14) * r) / r); }
  /** a triangle with soft corners: how far away its edge is */
  float ear(vec2 p, float side){
    p.x *= side;
    p -= vec2(0.545, 0.80);
    float c = 0.891, s = 0.454;
    p = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
    vec2 q = vec2(abs(p.x), p.y);
    return max(dot(q - vec2(0.0, 0.40 * uEars), vec2(0.890, 0.456)), -p.y - 0.4) - 0.055;
  }
  void main(){
    vec2 p = vP;
    float r = length(p);
    float d = min(r - 1.0, min(ear(p, 1.0), ear(p, -1.0)));
    float soft = fwidth(r) * 1.2;
    float in1 = smoothstep(soft, -soft, d);
    // the light in it is a little sea: it rises, and it has waves
    float level = -1.12 + uFill * 2.75;
    float calm = 1.0 - smoothstep(0.85, 1.0, uFill);
    float wave = (0.045 * sin(p.x * 5.0 + uTime * 2.4) + 0.025 * sin(p.x * 9.0 - uTime * 3.1)) * calm;
    float lit = smoothstep(0.02, -0.02, p.y - level - wave);
    float ball = clamp(1.0 - r * r, 0.0, 1.0);
    vec3 day = mix(${glsl('#ffb866')}, ${glsl('#fff6d8')}, smoothstep(-1.0, 1.0, p.y * 0.8 + p.x * -0.25 + ball * 0.35));
    float holes = crater(p, vec2(-0.42, 0.30), 0.20) + crater(p, vec2(0.50, 0.42), 0.15) + crater(p, vec2(0.62, -0.12), 0.11) + crater(p, vec2(-0.66, -0.16), 0.13) + crater(p, vec2(0.10, 0.66), 0.10) + crater(p, vec2(-0.30, -0.62), 0.17) + crater(p, vec2(0.40, -0.60), 0.13);
    day = mix(day, ${glsl('#eda15e')}, clamp(holes, 0.0, 1.0) * 0.38);
    // pink inside his ears
    float inner = min(ear((p - vec2(0.0, -0.09)) * 1.0, 1.0), ear(p - vec2(0.0, -0.09), -1.0)) + 0.085;
    day = mix(day, ${glsl('#ff9fb8')}, smoothstep(0.02, -0.02, inner) * smoothstep(0.96, 1.02, r) * 0.75);
    vec3 dark = mix(${glsl('#2a1470')}, ${glsl('#5a35b4')}, smoothstep(-1.0, 1.2, p.y)) + ${glsl('#8a6cff')} * 0.35 * pow(clamp(1.0 + d * 1.6, 0.0, 1.0), 6.0);
    dark -= clamp(holes, 0.0, 1.0) * 0.05;
    vec3 c = mix(dark, day, lit);
    // the edge of the rising light glows
    c += ${glsl('#fff3c4')} * calm * exp(-abs(p.y - level - wave) * 16.0) * 0.6;
    c = mix(c, vec3(1.0, 0.985, 0.95), uFlash);
    // a halo around it; without a colour of its own in the way it only adds light
    float shine = 0.30 + 0.70 * uFill;
    float halo = (0.50 * exp(-max(d, 0.0) * 8.0) + 0.17 * exp(-max(d, 0.0) * 2.2)) * (0.94 + 0.06 * sin(uTime * 1.3)) * smoothstep(2.0, 1.2, r);
    vec3 glow = mix(${glsl('#8a5cff')}, ${glsl('#ffb27a')}, uFill) * halo * shine * (1.0 + uFlash * 1.6);
    gl_FragColor = vec4(c * in1 + glow * (1.0 - in1), in1);
  }`;

function moon() {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uTime: { value: 0 }, uFill: { value: 0 }, uFlash: { value: 0 }, uEars: { value: 1 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: MOON,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, u: mat.uniforms };
}

/* ---------------- clouds ---------------- */

/** One way to draw every cloud: soft from above, and the moon behind it lights the edges. */
function cloudMaterial(shared: Record<string, THREE.IUniform>, own: { low: string; high: string; haze: number; base: number }) {
  return new THREE.ShaderMaterial({
    toneMapped: false,
    uniforms: { ...shared, uLow: { value: raw(own.low) }, uHigh: { value: raw(own.high) }, uHaze: { value: own.haze }, uBase: { value: own.base } },
    vertexShader: /* glsl */ `
      uniform float uTravel; varying vec3 vN; varying float vDeep; varying float vHue; varying float vUp;
      void main(){
        // partly the ball, partly the whole cloud: then there are no seams
        vec3 n = normalize(mix(normal, normalize(position * vec3(0.55, 1.0, 0.8) + vec3(0.0, 0.35, 0.0)), 0.52)); vec4 wp;
        #ifdef USE_INSTANCING
          // for ever from the front to the horizon: he is flying
          vec3 at = instanceMatrix[3].xyz;
          float z = 9.0 - mod(9.0 - at.z + uTravel, 52.0);
          float k = smoothstep(-43.0, -30.0, z);
          wp = modelMatrix * vec4(mat3(instanceMatrix) * position * k + vec3(at.xy, z), 1.0);
          vHue = fract(at.x * 3.17 + at.y);
        #else
          wp = modelMatrix * vec4(position, 1.0);
          vHue = 0.5;
        #endif
        vDeep = -wp.z; vUp = position.y;
        vN = normalize(normalMatrix * n);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uLow; uniform vec3 uHigh; uniform float uHaze; uniform float uBase; uniform float uWake; varying vec3 vN; varying float vDeep; varying float vHue; varying float vUp;
      void main(){
        vec3 n = normalize(vN);
        float up = smoothstep(-0.7, 0.95, n.y) * (0.55 + 0.45 * smoothstep(uBase, uBase + 1.3, vUp));
        vec3 c = mix(uLow, uHigh, up);
        c = mix(c, c * mix(vec3(1.05, 0.90, 1.0), vec3(0.88, 0.95, 1.08), vHue), 0.8);
        // the moon stands behind it
        float edge = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.4) * smoothstep(-0.35, 0.7, n.y);
        c += ${glsl('#ffd9b0')} * edge * (0.10 + 0.34 * uWake);
        c = mix(c, ${glsl(HORIZON)}, uHaze * smoothstep(4.0, 38.0, vDeep));
        c = mix(c * vec3(0.46, 0.44, 0.72), c, 0.2 + 0.8 * uWake);
        gl_FragColor = vec4(min(c, vec3(1.0)), 1.0);
      }`,
  });
}

/** balls in one go: [x, y, z, radius] */
function puffs(list: number[][], seg: number, rows: number, flat = 0.8): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const one = new THREE.SphereGeometry(1, seg, rows);
  const p = one.getAttribute('position');
  const i0 = one.getIndex()!;
  for (const [x, y, z, r] of list) {
    const base = pos.length / 3;
    for (let i = 0; i < p.count; i++) {
      pos.push(x + p.getX(i) * r, y + p.getY(i) * r * flat, z + p.getZ(i) * r);
      const n = new THREE.Vector3(p.getX(i), p.getY(i) / flat, p.getZ(i)).normalize();
      nor.push(n.x, n.y, n.z);
    }
    for (let i = 0; i < i0.count; i++) idx.push(base + i0.getX(i));
  }
  one.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/* ---------------- the star whale ---------------- */

/** A whale made of night: a long round body along x, two fins and a tail. */
function whale(shared: Record<string, THREE.IUniform>) {
  const pos: number[] = [];
  const idx: number[] = [];
  /** 0 body, 1 fin (flaps), 2 tail */
  const kind: number[] = [];
  const rings = 30;
  const seg = 18;
  const thick = (u: number) => 0.62 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(u, 0.62) * 0.985 + 0.004)), 0.72) + 0.035;
  for (let i = 0; i <= rings; i++) {
    // closer together at his nose, so that it is round
    const u = Math.pow(i / rings, 1.7);
    const r = i === 0 ? 0.001 : thick(u) * Math.sqrt(Math.min(1, u / 0.09) * (2 - Math.min(1, u / 0.09)));
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * Math.PI * 2;
      const y = Math.sin(a);
      // flat under his chin, slimmer to the tail
      pos.push(2.1 - u * 4.3, y * r * (y < 0 ? 0.78 - 0.1 * Math.sin(u * Math.PI) : 0.92) - 0.1 * (1 - u), Math.cos(a) * r * 1.02);
      kind.push(0);
      if (i < rings) {
        const p = i * seg + k;
        const n = i * seg + ((k + 1) % seg);
        idx.push(p, p + seg, n, n, p + seg, n + seg);
      }
    }
  }
  /** a flat, pointed leaf: from the root, out to the tip */
  const leaf = (x: number, y: number, z: number, dir: THREE.Vector3, back: THREE.Vector3, long: number, wide: number, what: number) => {
    const base = pos.length / 3;
    const n = 8;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const w = wide * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.16)), 0.8);
      for (const s of [-1, 1]) {
        const v = new THREE.Vector3(x, y, z).addScaledVector(dir, u * long).addScaledVector(back, u * u * long * 0.55 + (s * w) / 2);
        pos.push(v.x, v.y, v.z);
        kind.push(what);
      }
      if (i < n) {
        const p = base + i * 2;
        idx.push(p, p + 1, p + 2, p + 2, p + 1, p + 3);
      }
    }
  };
  for (const s of [-1, 1]) {
    leaf(0.95, -0.28, s * 0.42, new THREE.Vector3(-0.25, -0.5, s * 0.82).normalize(), new THREE.Vector3(-1, 0, 0), 1.0, 0.42, 1);
    leaf(-2.05, 0.02, s * 0.03, new THREE.Vector3(-0.35, 0.34, s * 0.87).normalize(), new THREE.Vector3(-1, 0.12, 0), 0.95, 0.46, 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('kind', new THREE.Float32BufferAttribute(kind, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    toneMapped: false,
    side: THREE.DoubleSide,
    uniforms: { ...shared, uShow: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float kind; uniform float uTime; varying vec3 vN; varying vec3 vP; varying vec3 vV; varying float vKind;
      void main(){
        vec3 p = position; float u = clamp((2.1 - p.x) / 4.3, 0.0, 1.3);
        float swim = uTime * 1.9;
        if (kind > 0.5 && kind < 1.5) p.y += (abs(p.z) - 0.42) * 0.55 * sin(swim * 0.8 - 0.6);
        p.y += 0.30 * u * u * sin(swim - u * 2.6) + 0.05 * sin(swim + 0.5);
        if (kind > 1.5) p.y += abs(p.z) * 0.42 * sin(swim - 3.4);
        vP = position; vKind = kind;
        vN = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uShow; varying vec3 vN; varying vec3 vP; varying vec3 vV; varying float vKind;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      void main(){
        vec3 n = normalize(vN); float face = abs(dot(n, vV));
        vec3 c = mix(${glsl('#2a1a96')}, ${glsl('#6a63f2')}, smoothstep(-0.5, 0.95, n.y));
        // his belly, with grooves
        float belly = vKind < 0.5 ? smoothstep(-0.16, -0.26, vP.y + 0.06 * vP.x * step(0.0, vP.x)) * smoothstep(-1.3, 0.2, vP.x) : 0.0;
        c = mix(c, ${glsl('#b9b4ff')} * (0.80 + 0.20 * sin(vP.y * 62.0)), belly * 0.75);
        // a whole sky inside him
        vec2 g = vec2(vP.x * 5.2, vP.y * 5.2 + vP.z * 2.0), cell = floor(g); float h = hash(cell);
        vec2 s = fract(g) - 0.5 - (vec2(hash(cell + 7.0), hash(cell + 3.0)) - 0.5) * 0.5;
        c += ${glsl('#fff2cf')} * step(0.55, h) * smoothstep(0.16, 0.0, length(s)) * (0.5 + 0.5 * sin(uTime * (1.0 + h) + h * 60.0)) * (1.0 - belly);
        c += mix(${glsl('#7df3ff')}, ${glsl('#ffa8ec')}, smoothstep(-1.5, 1.6, vP.x)) * pow(1.0 - face, 2.2) * 0.95;
        // a friendly eye
        float e = length((vP.xy - vec2(1.42, -0.12)) * vec2(1.0, 1.0));
        if (vKind < 0.5 && vP.z > 0.0) { c = mix(c, ${glsl('#120a3c')}, smoothstep(0.075, 0.062, e)); c = mix(c, vec3(1.0), smoothstep(0.026, 0.018, length(vP.xy - vec2(1.445, -0.095)))); }
        gl_FragColor = vec4(c, uShow * 0.96);
      }`,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -5;
  return { mesh, u: mat.uniforms };
}

/* ---------------- stardust ---------------- */

const SPARK = /* glsl */ `
  varying vec4 vC;
  void main(){
    vec2 p = gl_PointCoord - 0.5; float r = length(p);
    float a = smoothstep(0.22, 0.0, r) + 0.7 * max(0.0, 1.0 - abs(p.x) * abs(p.y) * 95.0) * smoothstep(0.5, 0.02, r);
    gl_FragColor = vec4(vC.rgb * vC.a * min(1.0, a), 0.0);
  }`;
const sparkMaterial = (vertexShader: string, uniforms: Record<string, THREE.IUniform>) =>
  new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms, vertexShader, fragmentShader: SPARK });

/** what streams past him, and the path of dust that the bubbles follow */
function dust(shared: Record<string, THREE.IUniform>, loose: number, ring: number, rnd: () => number) {
  const n = loose + ring;
  const pos = new Float32Array(n * 3);
  const info = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const on = i >= loose;
    if (on) pos.set([rnd() * Math.PI * 2, (rnd() - 0.5) * 0.24, 1 + (rnd() - 0.5) * 0.14], i * 3);
    else pos.set([(rnd() - 0.5) * 12, -2 + rnd() * 7.5, rnd() * 20], i * 3);
    info.set([rnd() * 20, 0.5 + rnd() * 0.9, on ? 1 : 0], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('info', new THREE.BufferAttribute(info, 3));
  const mat = sparkMaterial(
    `attribute vec3 info; uniform float uTime; uniform float uPx; uniform float uTravel; uniform float uSpin; uniform vec3 uRing; uniform float uWake; varying vec4 vC;
     void main(){
       vec3 p; float f = info.x, blink = 0.5 + 0.5 * sin(uTime * (1.3 + info.y) + f);
       if (info.z > 0.5) {
         float a = position.x + uSpin * (0.8 + 0.35 * info.y);
         p = vec3(cos(a) * uRing.x * position.z, uRing.y - sin(a) * uRing.z + position.y, sin(a) * 2.6 * position.z);
         vC = vec4(mix(vec3(1.0, 0.80, 0.45), vec3(1.0, 0.62, 0.90), fract(f * 1.7)), (0.25 + 0.75 * blink) * uWake);
       } else {
         float z = 8.0 - mod(position.z + uTravel * (0.45 + 0.4 * info.y), 20.0);
         p = vec3(position.x + sin(uTime * 0.5 + f) * 0.2, position.y + sin(uTime * 0.7 + f) * 0.15, z);
         vC = vec4(mix(vec3(1.0, 0.92, 0.72), vec3(0.80, 0.84, 1.0), fract(f * 2.3)), blink * smoothstep(8.0, 4.5, z) * smoothstep(-12.0, -7.0, z) * (0.35 + 0.65 * uWake));
       }
       vec4 mv = viewMatrix * vec4(p, 1.0);
       gl_PointSize = uPx * (info.z > 0.5 ? 0.125 : 0.22) * info.y * ${FAR.toFixed(1)} / max(1.0, -mv.z);
       gl_Position = projectionMatrix * mv;
     }`,
    shared,
  );
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.renderOrder = 4;
  return pts;
}

/** stardust that a finger leaves behind */
class Trail {
  readonly pts: THREE.Points;
  private at = 0;
  private born: THREE.BufferAttribute;
  private pos: THREE.BufferAttribute;
  private way: THREE.BufferAttribute;
  constructor(shared: Record<string, THREE.IUniform>, private n = 90) {
    const geo = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.way = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.born = new THREE.BufferAttribute(new Float32Array(n).fill(-99), 1).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', this.pos);
    geo.setAttribute('way', this.way);
    geo.setAttribute('born', this.born);
    this.pts = new THREE.Points(
      geo,
      sparkMaterial(
        `attribute vec3 way; attribute float born; uniform float uTime; uniform float uPx; varying vec4 vC;
         void main(){
           float t = uTime - born, on = step(t, 1.1);
           vec3 p = position + way * (1.0 - exp(-t * 3.0)); p.y -= 0.35 * t * t;
           vC = vec4(mix(vec3(1.0, 0.86, 0.45), vec3(1.0, 0.60, 0.92), fract(way.x * 7.0)), on * (1.0 - t / 1.1));
           vec4 mv = viewMatrix * vec4(p, 1.0);
           gl_PointSize = on * uPx * (0.20 + 0.20 * fract(way.y * 9.0)) * ${FAR.toFixed(1)} / max(1.0, -mv.z);
           gl_Position = projectionMatrix * mv;
         }`,
        shared,
      ),
    );
    this.pts.frustumCulled = false;
    this.pts.renderOrder = 9;
  }
  add(p: THREE.Vector3, time: number, count: number, wide = 0.45) {
    for (let k = 0; k < count; k++) {
      const i = (this.at = (this.at + 1) % this.n);
      const a = Math.random() * Math.PI * 2;
      const v = wide * (0.3 + Math.random() * 0.7);
      this.pos.setXYZ(i, p.x, p.y, p.z);
      this.way.setXYZ(i, Math.cos(a) * v, Math.sin(a) * v + wide * 0.3, (Math.random() - 0.5) * v);
      this.born.setX(i, time);
    }
    this.pos.needsUpdate = this.way.needsUpdate = this.born.needsUpdate = true;
  }
}

/* ---------------- dream bubbles ---------------- */

function bubbleMaterial(shared: Record<string, THREE.IUniform>, glow: string) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...shared, uGlow: { value: raw(glow) }, uSeed: { value: 0 }, uShow: { value: 1 } },
    vertexShader: /* glsl */ `
      uniform float uTime; uniform float uSeed; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){
        vec3 p = position * (1.0 + 0.022 * sin(position.y * 7.0 + uTime * 2.1 + uSeed) + 0.018 * sin(position.x * 8.0 - uTime * 1.7 + uSeed));
        vec4 mv = modelViewMatrix * vec4(p, 1.0); vP = normalize(position); vV = normalize(-mv.xyz); vN = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uSeed; uniform vec3 uGlow; uniform float uShow; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){
        vec3 n = normalize(vN); float f = 1.0 - clamp(dot(n, vV), 0.0, 1.0);
        float rim = pow(f, 2.6);
        // the colours of soap, that slowly run over it
        vec3 soap = 0.5 + 0.5 * cos(6.283 * (f * 1.3 + vP.y * 0.35 + uTime * 0.07 + uSeed + vec3(0.0, 0.33, 0.67)));
        vec3 c = mix(uGlow, soap, 0.42) * rim * 0.95 + uGlow * 0.035;
        // two windows that shine in it
        float a = smoothstep(0.16, 0.10, length((n.xy - vec2(-0.48, 0.55)) * vec2(1.0, 1.5)));
        float b = smoothstep(0.09, 0.05, length(n.xy - vec2(0.55, -0.52)));
        c += vec3(1.0) * (a * 0.78 + b * 0.42);
        gl_FragColor = vec4(c, rim * 0.16 + a * 0.4) * uShow;
      }`,
  });
}

/* ---------------- all of it together ---------------- */

export interface DreamSky {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  update(dt: number, t: number): void;
  resize(w: number, h: number): void;
  /** how much is loaded, 0–1: the moon fills up */
  load(p: number): void;
  /** he wakes up, and the lights go on */
  wake(): void;
  /** a finger is here (−1 to 1 both ways); `dx`: how far it dragged, in widths of the screen */
  touch(x: number, y: number, dx: number): void;
  /** straight through the moon; true every time this is the first call */
  leave(): boolean;
  dispose(): void;
}

/** so long does it take to fly through the moon, in seconds */
export const FLIGHT = 0.95;

export function dreamSky(look: CatLook): DreamSky {
  const scene = new THREE.Scene();
  useEnv(scene, 0.5);
  const rnd = mulberry32(2027);
  const calm = prefersReducedMotion();
  const eco = power.eco;
  // the same lamps as in the garden of the main menu: its shaders are ready when he gets there
  const lights = dreamyLights({ area: 3, shadowSize: 1024 });
  lights.hemi.color.set('#ffdcf4');
  lights.hemi.groundColor.set('#7a4cc0');
  lights.key.color.set('#ffe6d0');
  lights.fill.color.set('#a98bff');
  lights.fill.intensity = 0.95;
  lights.rim.color.set('#ffc49a');
  scene.add(lights.group);
  const back = new THREE.PointLight('#ffb478', 0, 9, 2);
  back.position.set(0, 3.2, -1.8);
  scene.add(back);

  const shared: Record<string, THREE.IUniform> = {
    uTime: { value: 0 },
    uTravel: { value: 0 },
    uWake: { value: 0 },
    uPx: { value: 100 },
    uSpin: { value: 0 },
    /** half its width, its height, and how much it leans to the front */
    uRing: { value: new THREE.Vector3(1.6, 0.35, 1.3) },
  };

  const heaven = sky();
  const luna = moon();
  scene.add(heaven.mesh, luna.mesh);

  /* the sea of clouds */
  const clump = puffs([[0, 0, 0, 1], [-0.95, -0.14, 0.1, 0.72], [0.98, -0.12, 0.05, 0.76], [-0.45, 0.32, -0.1, 0.66], [0.48, 0.3, 0.1, 0.62], [1.62, -0.3, 0, 0.46], [-1.6, -0.3, 0.1, 0.44]], eco ? 8 : 10, eco ? 6 : 7);
  const many = eco ? 60 : 84;
  const sea = new THREE.InstancedMesh(clump, cloudMaterial(shared, { low: '#5426ad', high: '#f3a9e2', haze: 0.8, base: -0.95 }), many);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < many; i++) {
    // spread evenly from the front to the horizon, wider the further it is seen
    const z = 9 - ((i + rnd() * 0.8) / many) * 52;
    const high = i % 9 === 4;
    const x = high ? (rnd() < 0.5 ? -1 : 1) * (5.5 + rnd() * 9) : (rnd() - 0.5) * 34;
    const y = high ? 0.4 + rnd() * 4.6 : -2.75 - rnd() * 0.75;
    const s = high ? 0.5 + rnd() * 0.5 : 1.0 + rnd() * 0.95;
    m4.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (rnd() - 0.5) * 1.2), new THREE.Vector3(s * 1.15, s * (high ? 0.7 : 0.85), s));
    sea.setMatrixAt(i, m4);
  }
  sea.frustumCulled = false;
  scene.add(sea);

  const fish = whale(shared);
  scene.add(fish.mesh);

  /* Dudley on his own cloud */
  const ride = new THREE.Group();
  const own: number[][] = [[0, -0.52, 0, 0.74]];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + 0.2;
    own.push([Math.cos(a) * (1.0 + (i % 2) * 0.1), -0.46 - (i % 3) * 0.05, Math.sin(a) * 0.72, 0.42 + (i % 3) * 0.06]);
  }
  own.push([-1.5, -0.55, 0.05, 0.34], [1.52, -0.52, -0.05, 0.36], [0.5, -0.42, 0.82, 0.4], [-0.42, -0.44, 0.86, 0.42], [-1.84, -0.62, 0, 0.2], [1.9, -0.6, 0, 0.22]);
  const cushion = new THREE.Mesh(puffs(own, eco ? 12 : 18, eco ? 9 : 13, 0.86), cloudMaterial(shared, { low: '#ab82ee', high: '#ffffff', haze: 0, base: -1.75 }));
  ride.add(cushion);
  const cat = new Cat(look, { lod: 'high' });
  cat.setPose('sleep', 0);
  cat.update(0.02);
  ride.add(cat.root);
  scene.add(ride);
  // tall hats and crowns: he sits a little further away, so the letters stay free
  cat.setPose('sit', 0);
  cat.update(0.02);
  const size = Math.min(1.04, 2.78 / tallOf(cat));
  cat.root.scale.setScalar(size);
  cat.root.position.set(0, -0.06, 0.05);
  cat.setPose('sleep', 0);
  cat.update(0.02);

  /* the games in their bubbles */
  const round = new THREE.SphereGeometry(0.5, eco ? 20 : 28, eco ? 14 : 20);
  const bubbles = TOYS.map((d, i) => {
    const group = new THREE.Group();
    const toy: Toy = d.make();
    toy.group.traverse((o) => ((o as THREE.Mesh).castShadow = false));
    const turn = new THREE.Group();
    turn.add(toy.group);
    // whatever hops stays inside the soap
    turn.scale.setScalar(d.game === 'dudleyjump' ? 0.84 : d.game === 'dreamblocks' ? 0.88 : 0.96);
    const mat = bubbleMaterial(shared, d.glow);
    mat.uniforms.uSeed.value = i * 0.37;
    const skin = new THREE.Mesh(round, mat);
    skin.renderOrder = 5;
    group.add(turn, skin);
    group.scale.setScalar(0.001);
    scene.add(group);
    return { group, turn, toy, mat };
  });

  scene.add(dust(shared, eco ? 40 : 74, eco ? 50 : 96, rnd));
  const trail = new Trail(shared);
  scene.add(trail.pts);

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);
  let time = 0;
  let loaded = 0;
  let fill = 0;
  /** since when he is awake, and since when he is leaving (seconds; −1: not yet) */
  let awake = -1;
  let away = -1;
  let spin = 0.4;
  let speed = 0;
  let nextTrick = 3.4;
  let trick = 0;
  let near = 0;
  let halfW = 1.85;
  const finger = new THREE.Vector2();
  const lean = new THREE.Vector2();
  const spot = new THREE.Vector3();
  const goal = new THREE.Vector3();
  let moonY = 2.6;

  /** the point under a finger, on a plane in front of him */
  const under = (x: number, y: number, z: number, out: THREE.Vector3) => {
    out.set(x, y, 0.5).unproject(camera).sub(camera.position);
    return out.multiplyScalar((z - camera.position.z) / out.z).add(camera.position);
  };

  const api: DreamSky = {
    scene,
    camera,
    load(p) {
      loaded = Math.max(loaded, p);
    },
    wake() {
      if (awake >= 0) return;
      awake = 0;
      loaded = 1;
      cat.setPose('sit', 0.75);
      cat.play('stretch');
    },
    touch(x, y, dx) {
      finger.set(x, y);
      near = 1.6;
      if (away >= 0) return;
      under(x, y, 1.2, spot);
      if (dx) {
        trail.add(spot, time, eco ? 1 : 2);
        // the front of the ring follows the finger
        const turn = (-dx * halfW * 2) / shared.uRing.value.x;
        spin += turn;
        speed = speed * 0.7 + turn * 60 * 0.3;
      }
    },
    leave() {
      if (away >= 0) return false;
      away = 0;
      cat.play('happy');
      under(finger.x, finger.y, 1.2, spot);
      trail.add(spot, time, 26, 1.3);
      return true;
    },
    resize(w, h) {
      const aspect = w / Math.max(1, h);
      // as wide as his cloud and the bubbles need, and never closer than that
      const tall = Math.max(7.7, 3.72 / aspect);
      halfW = (tall * aspect) / 2;
      camera.fov = 2 * Math.atan(tall / 2 / FAR) * (180 / Math.PI);
      camera.aspect = aspect;
      const down = 0.5 + EYE / tall - SEAT;
      camera.setViewOffset(w, h, 0, down * h, w, h);
      shared.uRing.value.set(Math.min(halfW - 0.42, 3.0), 0.42, 1.12);
      // the moon fills nearly the whole width of a phone
      const r = Math.min(1.72, halfW * 0.83);
      const my = 1.38;
      moonY = EYE + (my - EYE) * farther(MOON_Z);
      luna.mesh.position.set(0, moonY, MOON_Z);
      luna.mesh.scale.setScalar(r * farther(MOON_Z));
      heaven.u.uAspect.value = aspect;
      heaven.u.uHorizon.value = 1 - (SEAT - EYE / tall);
      heaven.u.uMoon.value.set(0.5, 1 - (SEAT - my / tall));
      heaven.u.uDisc.value = (r * 0.93) / tall;
      shared.uPx.value = (Math.min(2, window.devicePixelRatio || 1) * h) / tall;
    },
    update(dt, t) {
      time = t;
      if (awake >= 0) awake += dt;
      if (away >= 0) away += dt;
      const bright = awake < 0 ? 0 : smooth(part(awake, 0, 1.3));
      const go = away < 0 ? 0 : clamp(away / FLIGHT, 0, 1);
      const fly = go * go * go;
      shared.uTime.value = heaven.u.uTime.value = luna.u.uTime.value = t;
      shared.uTravel.value += dt * (calm ? 0.5 : 1.1 + 1.5 * bright + 30 * go * go);
      shared.uWake.value = heaven.u.uWake.value = bright;
      heaven.u.uWarp.value = calm ? 0 : smooth(part(go, 0.15, 0.7));

      // the moon follows what is loaded, never in jumps
      fill = damp(fill, awake < 0 ? loaded * 0.93 : 1, awake < 0 ? 5 : 7, dt);
      luna.u.uFill.value = fill;
      const flash = awake < 0 ? 0 : Math.exp(-awake * 2.6) * 0.75;
      luna.u.uFlash.value = Math.max(flash, smooth(part(go, 0.45, 1)));
      luna.u.uEars.value = 1 + (awake < 0 ? 0 : Math.max(0, Math.sin(t * 0.9) - 0.96) * 2.2 * Math.sin(t * 26));
      back.intensity = 20 * bright;
      lights.rim.intensity = 1.6 + 1.9 * bright;
      lights.hemi.intensity = 0.6 + 0.25 * bright;
      lights.key.intensity = 0.7 + 0.95 * bright;

      // the finger pulls the whole world along a little
      near = Math.max(0, near - dt);
      lean.x = damp(lean.x, near > 0 ? finger.x : Math.sin(t * 0.23) * 0.5, 2.2, dt);
      lean.y = damp(lean.y, near > 0 ? finger.y * 0.5 : Math.sin(t * 0.31 + 1) * 0.4, 2.2, dt);
      const close = awake < 0 ? 1 : 1 - smooth(part(awake, 0, 1.6));
      camera.position.set(lean.x * 0.42 * (1 - go), EYE + lean.y * 0.2 + (moonY - EYE) * fly, FAR - close * 0.9 - 24 * fly);
      camera.lookAt(camera.position.x * 0.35, EYE + (moonY - EYE) * fly, camera.position.z - FAR);
      if (go > 0) heaven.u.uDisc.value = 0;
      heaven.u.uPan.value.set(-lean.x * 0.03, -lean.y * 0.015);

      // his cloud rocks, dips for a moment, and shoots up into the moon
      const dip = away < 0 ? 0 : Math.sin(part(go, 0, 0.3) * Math.PI) * 0.34;
      const up = smooth(part(go, 0.2, 1));
      ride.position.set(Math.sin(t * 0.5) * 0.09 * (1 - up), Math.sin(t * 1.05) * 0.075 - dip + up * (moonY - 0.9), -up * up * 26);
      ride.rotation.set(-0.25 * up, Math.sin(t * 0.37) * 0.07 + up * Math.PI * 2, Math.sin(t * 0.62) * 0.035);
      const press = away < 0 ? 0 : Math.sin(part(go, 0, 0.3) * Math.PI) * 0.16;
      cushion.scale.set(1.02 + press, 1 + Math.sin(t * 1.9) * 0.015 - press, 1 + press);

      // the ring of bubbles turns by itself, and faster after a push
      speed *= Math.exp(-1.5 * dt);
      if (awake >= 0) spin += dt * ((calm ? 0.08 : 0.2) * bright + speed + 9 * go * go);
      shared.uSpin.value = spin;
      const ring = shared.uRing.value as THREE.Vector3;
      let front = -1;
      bubbles.forEach((b, i) => {
        const a = spin + (i / bubbles.length) * Math.PI * 2;
        const s = Math.sin(a);
        const born = awake < 0 ? 0 : spring(part(awake, 0.35 + i * 0.13, 1.35 + i * 0.13));
        b.group.visible = born > 0.002 && go < 0.96;
        if (!b.group.visible) return;
        const wide = 1 + go * 0.5;
        b.group.position.set(Math.cos(a) * ring.x * wide, ring.y - s * ring.z + Math.sin(t * 1.1 + i * 1.9) * 0.07, s * 2.6);
        // they come out of the moon
        if (born < 1) b.group.position.lerp(goal.set(0, 1.4, -2.6), 1 - Math.min(1, born));
        b.group.scale.setScalar(Math.max(0.001, born * 0.92));
        b.turn.rotation.set(Math.sin(t * 0.8 + i) * 0.08, Math.sin(t * 0.55 + i * 1.3) * 0.42 + speed * 0.12, Math.sin(t * 0.9 + i * 2) * 0.05);
        b.toy.move?.(t + i);
        if (s > 0.86) front = i;
      });

      // the whale comes by, in front of the moon, and later again
      const lap = awake < 1 ? -1 : (awake - 1) % 27;
      const w = lap / 17;
      const seen = lap >= 0 && w < 1 && go < 0.6;
      fish.mesh.visible = seen;
      if (seen) {
        const reach = halfW * farther(WHALE_Z) + 3.4;
        const x = -reach + w * reach * 2;
        fish.mesh.position.set(x, EYE + 1.72 * farther(WHALE_Z) + Math.sin(w * Math.PI) * 0.7 + Math.sin(t * 0.7) * 0.12, WHALE_Z);
        fish.mesh.rotation.set(0.24, 0.16, Math.cos(w * Math.PI) * 0.17 + Math.sin(t * 0.95) * 0.03);
        fish.mesh.scale.setScalar(1.12);
        fish.u.uShow.value = smooth(part(w, 0, 0.06)) * smooth(part(1 - w, 0, 0.06));
      }

      // what he looks at: a finger, a bubble right in front of him, or the whale
      if (awake > 0.5 && away < 0) {
        if (near > 0) cat.lookAt(under(finger.x, finger.y, 2.6, spot));
        else if (front >= 0 && trick % 2 === 0) cat.lookAt(bubbles[front].group.getWorldPosition(spot).setZ(3.2));
        else cat.lookAt(null);
        nextTrick -= dt;
        if (nextTrick <= 0) {
          nextTrick = 3.2 + rnd() * 3;
          cat.play((['happy', 'pawReach', 'nod', 'surprised', 'happy', 'yawn'] as const)[trick++ % 6]);
        }
      }
      cat.update(dt);
    },
    dispose() {
      // (his own things are used by the next one too: only he knows what may go)
      cat.root.removeFromParent();
      cat.dispose();
      disposeObject(scene);
    },
  };
  return api;
}

/** how far his ears, or the hat on top of them, reach above his feet */
function tallOf(cat: Cat): number {
  cat.root.updateWorldMatrix(true, true);
  const box = new THREE.Box3();
  let top = 0;
  cat.root.traverseVisible((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m === cat.hitbox) return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    top = Math.max(top, box.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld).max.y);
  });
  return Math.max(2.2, top);
}
