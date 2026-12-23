/**
 * The special effects of the chest show: a living sky, sparks, a pillar of
 * light, shock waves and the signs on the floor. Everything moves on the
 * graphics chip; the code only turns a few knobs per picture.
 */
import * as THREE from 'three';

const TAU = Math.PI * 2;
const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);

/* ---------------- the sky behind everything ---------------- */

const SKY = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uA, uC, uBoomC;
uniform vec3 uIn, uOut, uHot, uCore;
uniform float uT, uRay, uWarp, uRun, uSwirl, uHush, uGlow, uBoom, uParty;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
/* lines that shoot out of the middle, or back into it */
float lines(float a, float d, float n, float run, float len) {
  vec2 c = vec2(a * n, d * 1.5 - run);
  float col = mod(floor(c.x), n);
  c.y += hash(vec2(col, 7.0)) * 9.0;
  vec2 i = vec2(col, floor(c.y));
  vec2 f = fract(c);
  float h = hash(i);
  float x = abs(f.x - 0.5);
  float y = smoothstep(0.0, 0.08, f.y) * smoothstep(len, len * 0.35, f.y);
  return step(0.6, h) * smoothstep(0.34 * h, 0.0, x) * y;
}
vec3 rainbow(float h) { return 0.62 + 0.38 * cos(6.2832 * (h + vec3(0.0, 0.33, 0.67))); }
void main() {
  vec2 p = (vUv - uC) * uA;
  float wave = 0.0;
  if (uBoom >= 0.0 && uBoom < 1.6) {
    float d = length((vUv - uBoomC) * uA) - uBoom * 1.7;
    wave = exp(-d * d * 90.0) * exp(-uBoom * 2.6);
    p *= 1.0 - wave * 0.16;
  }
  float r = length(p);
  float a = atan(p.y, p.x) / 6.28318 + 0.5;
  float s = a * 6.28318 + uSwirl / (0.35 + r * 2.2);
  vec3 hot = mix(uHot, rainbow(a * 2.0 + r * 0.7 - uT * 0.35), uParty);
  vec3 col = mix(uIn, uOut, smoothstep(0.0, 0.92, r));
  /* slow clouds of colour */
  float n = sin(p.x * 3.1 + uT * 0.23 + 1.9 * sin(p.y * 2.3 - uT * 0.17)) * sin(p.y * 2.7 - uT * 0.19 + 1.6 * sin(p.x * 2.1 + uT * 0.13));
  col += hot * smoothstep(0.1, 1.0, n) * 0.16;
  col *= 1.0 - 0.22 * smoothstep(0.1, 1.0, -n);
  /* rays */
  float ray = pow(0.5 + 0.5 * sin(s * 9.0 + uT * 0.5), 2.5) * 0.6 + pow(0.5 + 0.5 * sin(s * 14.0 - uT * 0.8 + 1.3), 4.0) * 0.6;
  col += hot * ray * uRay * smoothstep(1.35, 0.05, r);
  /* speed */
  float lr = log(r + 0.03);
  float w = lines(fract(s / 6.28318), lr, 46.0, uRun, 0.75) + 0.7 * lines(fract(s / 6.28318 + 0.37), lr, 78.0, uRun * 1.6, 0.6);
  col += mix(hot, vec3(1.0), 0.45) * w * uWarp * smoothstep(0.04, 0.3, r);
  col += mix(uCore, hot, 0.25 + 0.75 * uParty) * uGlow * 0.026 / (r * r + 0.045);
  col *= mix(1.0, 0.1 + 0.22 * smoothstep(0.5, 0.0, r), uHush);
  col += mix(hot, vec3(1.0), 0.35) * wave * 0.8;
  /* a lot of light stays coloured instead of turning white */
  col = 1.0 - exp(-col * 1.32);
  col = max(vec3(0.0), mix(vec3(dot(col, vec3(0.3, 0.55, 0.15))), col, 1.34));
  col += (hash(gl_FragCoord.xy * 0.713) - 0.5) / 200.0;
  gl_FragColor = vec4(col, 1.0);
}`;

export interface Sky {
  mesh: THREE.Mesh;
  u: Record<string, THREE.IUniform>;
}
const rgb = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace); // the shader mixes the colours as they are written
export const skyColor = rgb;

export function makeSky(inner: string, outer: string, hot: string, core: string): Sky {
  const u: Sky['u'] = {
    uA: { value: new THREE.Vector2(0.5, 1) },
    uC: { value: new THREE.Vector2(0.5, 0.35) },
    uBoomC: { value: new THREE.Vector2(0.5, 0.35) },
    uIn: { value: rgb(inner) },
    uOut: { value: rgb(outer) },
    uHot: { value: rgb(hot) },
    uCore: { value: rgb(core) },
    uT: { value: 0 },
    uRay: { value: 0.12 },
    uWarp: { value: 0 },
    uRun: { value: 0 },
    uSwirl: { value: 0 },
    uHush: { value: 0 },
    uGlow: { value: 0.2 },
    uBoom: { value: -1 },
    uParty: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }', fragmentShader: SKY, depthTest: false, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;
  return { mesh, u };
}

/* ---------------- sparks ---------------- */

const DOT = /* glsl */ `
precision mediump float;
varying vec3 vC;
varying float vK;
void main() {
  vec2 q = gl_PointCoord - 0.5;
  float d = dot(q, q);
  float a = exp(-d * 26.0) * 0.75 + smoothstep(0.02, 0.0, d);
  /* every third one is a little star */
  a += vK * max(0.0, 1.0 - abs(q.x * q.y) * 260.0) * exp(-d * 14.0) * 0.8;
  a *= smoothstep(0.25, 0.12, d);
  gl_FragColor = vec4(mix(vC, vec3(1.0), smoothstep(0.03, 0.0, d) * 0.8), 1.0) * a;
}`;
const sparkMat = (vertexShader: string, more: Record<string, THREE.IUniform>) =>
  new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uPx: { value: 800 }, ...more }, vertexShader, fragmentShader: DOT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });

export interface Sparks {
  points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  u: Record<string, THREE.IUniform>;
}
function cloud(n: number, mat: THREE.ShaderMaterial, colors: string[], fill: (i: number, dir: THREE.Vector3, p: [number, number, number, number]) => void): Sparks {
  const dir = new Float32Array(n * 3);
  const par = new Float32Array(n * 4);
  const col = new Float32Array(n * 3);
  const v = new THREE.Vector3();
  const pal = colors.map((c) => rgb(c));
  for (let i = 0; i < n; i++) {
    const p: [number, number, number, number] = [0, 0, 0, 0];
    fill(i, v, p);
    v.toArray(dir, i * 3);
    par.set(p, i * 4);
    pal[i % pal.length].toArray(col, i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(dir, 3));
  g.setAttribute('aP', new THREE.BufferAttribute(par, 4));
  g.setAttribute('aC', new THREE.BufferAttribute(col, 3));
  const points = new THREE.Points(g, mat);
  points.frustumCulled = false;
  points.renderOrder = 20;
  return { points, u: mat.uniforms };
}
const HEAD = /* glsl */ `
attribute vec4 aP;
attribute vec3 aC;
uniform float uT, uPx;
varying vec3 vC;
varying float vK;
`;

/** Sparks that fly apart: set uT to the time since the bang. */
export function makeBang(n: number, colors: string[], o: { speed: number; up?: number; size?: number; life?: number; g?: number; flat?: number }): Sparks {
  const { up = 0.5, size = 0.07, life = 1.6, flat = 1 } = o;
  return cloud(
    n,
    sparkMat(
      `${HEAD}
uniform vec3 uO; uniform float uG; uniform vec3 uTint; uniform float uMix;
void main() {
  float u = uT - aP.z;
  float k = clamp(u / aP.w, 0.0, 1.0);
  vec3 p = uO + position * aP.x * (1.0 - exp(-2.4 * u)) / 2.4;
  p.y = abs(p.y - uG * u * u - 0.03) + 0.03;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = u <= 0.0 || k >= 1.0 ? vec4(9.0, 9.0, 9.0, 1.0) : projectionMatrix * mv;
  gl_PointSize = aP.y * uPx / -mv.z * (1.0 - k * k) * (0.7 + 0.3 * sin(u * 34.0 + aP.y * 900.0)) * 2.6;
  vC = mix(aC, uTint, uMix);
  vK = step(0.66, fract(aP.y * 777.0));
}`,
      { uO: { value: new THREE.Vector3(0, 0.8, 0) }, uG: { value: o.g ?? 0.9 }, uTint: { value: new THREE.Color(1, 1, 1) }, uMix: { value: 0 } },
    ),
    colors,
    (_, d, p) => {
      const a = rnd(TAU);
      const y = up + (1 - up) * rnd(1, -1);
      const h = Math.sqrt(Math.max(0, 1 - y * y));
      d.set(Math.cos(a) * h, y * flat, Math.sin(a) * h);
      p[0] = o.speed * (0.25 + 0.75 * Math.pow(Math.random(), 0.6));
      p[1] = size * rnd(1.5, 0.35);
      p[2] = rnd(0.07);
      p[3] = life * rnd(1.15, 0.4);
    },
  );
}

/** Light that is sucked into the chest in a whirl. uPull 0–1 = how much. */
export function makePull(n: number, colors: string[]): Sparks {
  return cloud(
    n,
    sparkMat(
      `${HEAD}
uniform float uPull, uRun; uniform vec3 uO;
void main() {
  float ph = fract(uRun * aP.x + aP.z);
  float r = mix(2.6, 0.12, pow(ph, 1.35));
  float a = position.x + ph * ph * 5.0 + uRun * 0.8;
  vec3 p = uO + vec3(cos(a) * r, position.y * r * 0.62 + (1.0 - ph) * 0.2, sin(a) * r * 0.8);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = aP.w > uPull ? vec4(9.0, 9.0, 9.0, 1.0) : projectionMatrix * mv;
  gl_PointSize = aP.y * uPx / -mv.z * smoothstep(0.0, 0.2, ph) * (1.3 - ph * 0.8) * 2.6;
  vC = aC;
  vK = step(0.8, fract(aP.y * 777.0));
}`,
      { uPull: { value: 0 }, uRun: { value: 0 }, uO: { value: new THREE.Vector3(0, 0.7, 0) } },
    ),
    colors,
    (_, d, p) => {
      d.set(rnd(TAU), rnd(1.5, -0.7), 0);
      p[0] = rnd(1.1, 0.6);
      p[1] = rnd(0.085, 0.03);
      p[2] = Math.random();
      p[3] = Math.random();
    },
  );
}

/** Sparks that drift upwards out of the open chest, for as long as it lasts. */
export function makeEmbers(n: number, colors: string[]): Sparks {
  return cloud(
    n,
    sparkMat(
      `${HEAD}
uniform float uOn; uniform vec3 uTint;
void main() {
  float ph = fract(uT * aP.x + aP.z);
  vec3 p = vec3(position.x * (0.55 + ph * 1.9) + sin(uT * 1.3 + aP.z * 40.0) * 0.09, 0.55 + ph * 4.6, position.z * (0.4 + ph));
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = aP.w > uOn ? vec4(9.0, 9.0, 9.0, 1.0) : projectionMatrix * mv;
  gl_PointSize = aP.y * uPx / -mv.z * smoothstep(0.0, 0.08, ph) * (1.0 - ph) * (0.6 + 0.4 * sin(uT * 7.0 + aP.z * 90.0)) * 2.6;
  vC = mix(aC, uTint, 0.5);
  vK = step(0.6, fract(aP.y * 777.0));
}`,
      { uOn: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) } },
    ),
    colors,
    (_, d, p) => {
      d.set(rnd(1, -1), 0, rnd(0.6, -0.4));
      p[0] = rnd(0.34, 0.14);
      p[1] = rnd(0.085, 0.03);
      p[2] = Math.random();
      p[3] = Math.random();
    },
  );
}

/* ---------------- the pillar of light ---------------- */

export interface Pillar {
  group: THREE.Group;
  u: Record<string, THREE.IUniform>;
}
export function makePillar(color: string): Pillar {
  const u: Pillar['u'] = { uT: { value: 0 }, uOn: { value: 0 }, uGrow: { value: 0 }, uCol: { value: rgb(color) }, uParty: { value: 0 } };
  const beam = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: /* glsl */ `
varying vec2 vUv; varying float vF; uniform float uGrow;
void main() {
  vUv = uv;
  vec3 p = position; p.y *= uGrow; p.xz *= 0.75 + 0.55 * uv.y;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vF = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: /* glsl */ `
precision mediump float;
varying vec2 vUv; varying float vF; uniform float uT, uOn, uParty; uniform vec3 uCol;
void main() {
  float s = 0.72 + 0.28 * sin(vUv.x * 37.7 + vUv.y * 5.0 - uT * 6.0) * sin(vUv.x * 18.85 - vUv.y * 9.0 - uT * 4.0);
  float a = pow(vF, 2.6) * pow(1.0 - vUv.y, 0.7) * s * uOn * 0.4;
  vec3 c = mix(uCol, 0.62 + 0.38 * cos(6.2832 * (vUv.y * 1.6 - uT * 0.5 + vec3(0.0, 0.33, 0.67))), uParty);
  gl_FragColor = vec4(mix(c, vec3(1.0), pow(vF, 9.0) * 0.4) * a, a);
}`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const ribbon = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: /* glsl */ `
varying vec2 vUv; uniform float uGrow;
void main() { vUv = uv; vec3 p = position; p.y *= max(0.2, uGrow); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: /* glsl */ `
precision mediump float;
varying vec2 vUv; uniform float uT, uOn, uParty; uniform vec3 uCol;
void main() {
  float w = fract(vUv.x * 1.6 - uT * 0.9);
  float a = smoothstep(0.0, 0.7, w) * smoothstep(1.0, 0.93, w) * smoothstep(0.5, 0.1, abs(vUv.y - 0.5)) * (1.0 - vUv.x) * uOn;
  vec3 c = mix(uCol, 0.62 + 0.38 * cos(6.2832 * (vUv.x * 2.0 - uT + vec3(0.0, 0.33, 0.67))), uParty);
  gl_FragColor = vec4(mix(c, vec3(1.0), 0.45) * a * 1.5, a);
}`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const group = new THREE.Group();
  for (const [r, h] of [[0.62, 7], [0.36, 7.6]] as const) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.8, h, 40, 1, true).translate(0, h / 2, 0), beam);
    m.renderOrder = 12;
    group.add(m);
  }
  // ribbons that wind their way up around it
  for (let k = 0; k < 3; k++) {
    const N = 96;
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const a = t * 11 + (k * TAU) / 3;
      const r = 0.66 + t * 0.55;
      for (const e of [0, 1]) {
        pos.push(Math.cos(a) * r, t * 5.2 + e * (0.05 + t * 0.11), Math.sin(a) * r);
        uv.push(t, e);
      }
      if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, ribbon);
    m.renderOrder = 13;
    group.add(m);
  }
  group.position.y = 0.55;
  group.traverse((o) => (o.frustumCulled = false));
  return { group, u };
}

/* ---------------- shock waves ---------------- */

export interface Wave {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  t: number;
  dur: number;
}
export function makeWave(): Wave {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uP: { value: 1 }, uCol: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
precision mediump float;
varying vec2 vUv; uniform float uP; uniform vec3 uCol;
void main() {
  float r = length(vUv);
  float d = (uP * 0.94 - r) / (0.05 + 0.26 * (1.0 - uP));
  float a = (smoothstep(0.0, 0.12, d) * smoothstep(1.0, 0.1, d)) * (1.0 - uP);
  a += exp(-r * r * 12.0) * pow(1.0 - uP, 4.0) * 0.4;
  gl_FragColor = vec4(mix(uCol, vec3(1.0), 0.5) * a, a);
}`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  mesh.visible = false;
  mesh.renderOrder = 8;
  return { mesh, t: 9, dur: 1 };
}

/* ---------------- the signs on the floor ---------------- */

let signs: THREE.Texture[] | null = null;
/** two circles full of paws, stars, fish and moons; they turn against each other */
export function floorSigns(): THREE.Texture[] {
  if (signs) return signs;
  const S = 512;
  const draw = (f: (g: CanvasRenderingContext2D) => void) => {
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d')!;
    g.translate(S / 2, S / 2);
    g.strokeStyle = g.fillStyle = '#fff';
    g.lineCap = g.lineJoin = 'round';
    g.shadowColor = '#fff';
    g.shadowBlur = 9;
    f(g);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  };
  const circle = (g: CanvasRenderingContext2D, r: number, w: number) => {
    g.lineWidth = w;
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.stroke();
  };
  const around = (g: CanvasRenderingContext2D, n: number, r: number, f: (i: number) => void) => {
    for (let i = 0; i < n; i++) {
      g.save();
      g.rotate((i / n) * TAU);
      g.translate(0, -r);
      f(i);
      g.restore();
    }
  };
  const paw = (g: CanvasRenderingContext2D, k: number) => {
    const o = (x: number, y: number, rx: number, ry: number) => {
      g.beginPath();
      g.ellipse(x * k, y * k, rx * k, ry * k, 0, 0, TAU);
      g.fill();
    };
    o(0, 5, 9, 7.5);
    for (const [x, y] of [[-11, -4], [-4, -10], [4, -10], [11, -4]]) o(x, y, 3.6, 5);
  };
  const star = (g: CanvasRenderingContext2D, r: number, n = 5, inner = 0.45) => {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * TAU - Math.PI / 2;
      g.lineTo(Math.cos(a) * r * (i % 2 ? inner : 1), Math.sin(a) * r * (i % 2 ? inner : 1));
    }
    g.closePath();
  };
  signs = [
    draw((g) => {
      circle(g, 246, 5);
      circle(g, 190, 3);
      around(g, 72, 238, (i) => g.fillRect(-1.2, 0, 2.4, i % 6 ? 7 : 15));
      around(g, 8, 212, (i) => {
        if (i % 2) paw(g, 1.25);
        else {
          star(g, 17);
          g.fill();
        }
      });
    }),
    draw((g) => {
      circle(g, 246, 3);
      g.lineWidth = 3.5;
      // a big star out of two triangles, with a paw in the middle
      for (const a of [0, Math.PI / 3]) {
        g.save();
        g.rotate(a);
        star(g, 240, 3, 0.5);
        g.stroke();
        g.restore();
      }
      circle(g, 122, 4);
      paw(g, 6.2);
      around(g, 6, 172, (i) => {
        g.lineWidth = 3;
        if (i % 2) {
          // moon
          g.beginPath();
          g.arc(0, 0, 13, 0.6, TAU - 0.6);
          g.arc(6, 0, 9, TAU - 0.9, 0.9, true);
          g.closePath();
          g.fill();
        } else {
          // fish
          g.beginPath();
          g.ellipse(-2, 0, 13, 8, 0, 0, TAU);
          g.moveTo(9, 0);
          g.lineTo(20, -8);
          g.lineTo(20, 8);
          g.closePath();
          g.fill();
        }
      });
    }),
  ];
  return signs;
}
