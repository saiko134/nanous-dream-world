/**
 * Tailoring tools shared by the big outfits (doomsday.ts, dreams.ts): metals,
 * covers for the legs, chains, clasps, light on the floor and drifting things.
 */
import * as THREE from 'three';
import type { Cat } from './CatRig';
import { gold, headYP, mesh, once, pack, pawCrest, shade } from './parts';
import { steelTexture, weaveTexture } from './textures';

export type Update = ((t: number, dt: number) => void) | undefined;
export type SkinBuilder = (cat: Cat, parts: THREE.Object3D[]) => Update;
export type AccessoryBuilder = (cat: Cat, parts: THREE.Object3D[]) => Update;

export const H = Math.PI / 2;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* ---------------- materials ---------------- */

const mats = new Map<string, THREE.Material>();
/** made once: outfits are put on and taken off all the time */
export function mat<T extends THREE.Material>(key: string, build: () => T): T {
  let m = mats.get(key) as T | undefined;
  if (!m) mats.set(key, (m = build()));
  return m;
}
export const steel = () => mat('steel', () => new THREE.MeshStandardMaterial({ map: steelTexture(), color: '#c2ccd5', metalness: 0.74, roughness: 0.4, envMapIntensity: 1.5 }));
export const darkSteel = () => mat('darkSteel', () => new THREE.MeshStandardMaterial({ map: steelTexture(), color: '#77828f', metalness: 0.7, roughness: 0.42, envMapIntensity: 1.2 }));
export const soot = () => mat('soot', () => new THREE.MeshStandardMaterial({ color: '#0c0f12', roughness: 0.9 }));
export const silver = () => mat('silver', () => new THREE.MeshStandardMaterial({ color: '#eef0fb', metalness: 0.75, roughness: 0.22, envMapIntensity: 1.6 }));
export const oldGold = () => mat('oldGold', () => new THREE.MeshStandardMaterial({ color: '#a8741f', metalness: 0.85, roughness: 0.4 }));
export const leather = () => mat('leather', () => new THREE.MeshStandardMaterial({ map: weaveTexture('#5b3a22', '#80563a', '#36200f'), roughness: 0.6 }));


export const centred = (key: string, tex: () => THREE.Texture) => {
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
export function hindParts(cat: Cat, parts: THREE.Object3D[], thigh: THREE.Material | null, paw: THREE.Material | null) {
  const ball = once('hind', () => new THREE.SphereGeometry(1, 26, 18));
  if (thigh) for (const h of [cat.haunchL, cat.haunchR]) parts.push(mesh(ball, thigh, h, [0, 0.02, 0], [0, 0, 0], [1.085, 1.07, 1.05]));
  if (paw) for (const p of [cat.pawBL, cat.pawBR]) parts.push(mesh(ball, paw, p, [0, 0.06, 0.02], [0, 0, 0], [1.13, 1.08, 1.08]));
}

/** both front legs: `dress` fills a group in the space of one leg (y down to the paw) */
export function frontLegs(cat: Cat, parts: THREE.Object3D[], dress: (g: THREE.Group, side: 1 | -1) => void) {
  for (const [a, side] of [[cat.anchors.legFL, 1], [cat.anchors.legFR, -1]] as const) {
    const g = new THREE.Group();
    dress(g, side);
    pack(g);
    a.add(g);
    parts.push(g);
  }
}

/** a cuff around a front leg: radii and heights from top to bottom */
export const cuff = (key: string, prof: [number, number][], seg = 22) => once(key, () => new THREE.LatheGeometry([...prof].reverse().map(([r, y]) => new THREE.Vector2(r, y)), seg));

/** loose cloth around the neck, lying in soft rolls */
export const rollGeo = (R: number, r: number) =>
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
export function clasp(parent: THREE.Object3D, p: [number, number, number], r: [number, number, number], size = 0.12) {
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
export function chain(parent: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, sag: number, n: number, r = 0.026) {
  chainAlong(parent, new THREE.QuadraticBezierCurve3(a, a.clone().add(b).multiplyScalar(0.5).add(V(0, -sag * 2, 0.02)), b), n, r);
}
export function chainAlong(parent: THREE.Object3D, c: THREE.Curve<THREE.Vector3>, n: number, r: number) {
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
export function floorLight(cat: Cat, parts: THREE.Object3D[], tex: THREE.Texture, color: string, size: number) {
  const m = new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m);
  p.rotation.x = -H;
  p.position.y = 0.022;
  p.renderOrder = 2;
  cat.root.add(p);
  parts.push(p);
  return p;
}

/** is this spot of the face covered by an eye? */
export function inEye(yaw: number, pitch: number, off: number, r: number) {
  const p = headYP(yaw, pitch, off);
  const s = p.x >= 0 ? 1 : -1;
  const x = p.x - 0.255 * s;
  const z = p.z - 0.455;
  const c = Math.cos(0.2 * s);
  const n = Math.sin(0.2 * s);
  return Math.hypot(x * c - z * n, p.y - 0.465) < r;
}

/** one curved claw, root at the origin, pointing down */
export const clawGeo = () =>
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


/* ---------------- shapes ---------------- */

export const lathe = (prof: [number, number][], seg = 48, from = 0, len = Math.PI * 2) => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg, from, len);

/** repeats a drawing over a shape, so every shape can share one material */
export function uvs<T extends THREE.BufferGeometry>(g: T, su: number, sv: number, du = 0, dv = 0): T {
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su + du, uv.getY(i) * sv + dv);
  return g;
}

/** a flat shape with soft edges */
export const cutout = (s: THREE.Shape, depth = 0.02, bevel = 0.012, curve = 8, round = 2) =>
  new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: round, curveSegments: curve });

const BODY: [number, number][] = [[0, 0.47], [0.1, 0.62], [0.3, 0.66], [0.5, 0.62], [0.72, 0.53], [0.9, 0.41], [0.97, 0.33], [1.05, 0.26]];
/** how wide the body is at this height (space of the body anchor) */
export function bodyR(y: number) {
  for (let i = 1; i < BODY.length; i++)
    if (y <= BODY[i][0]) {
      const [a, ra] = BODY[i - 1];
      const [b, rb] = BODY[i];
      return ra + (rb - ra) * Math.max(0, (y - a) / (b - a));
    }
  return BODY[BODY.length - 1][1];
}
/** a spot on the body: angle from the front (+ = the cat's left), height, distance from the coat */
export const onBody = (a: number, y: number, off = 0) => V(Math.sin(a) * (bodyR(y) + off), y, Math.cos(a) * (bodyR(y) + off));

/** a group on an anchor that disappears together with the outfit */
export function group(parent: THREE.Object3D, parts: THREE.Object3D[], p: [number, number, number] = [0, 0, 0], r: [number, number, number] = [0, 0, 0], s = 1) {
  const g = new THREE.Group();
  g.position.set(...p);
  g.rotation.set(...r);
  g.scale.setScalar(s);
  parent.add(g);
  parts.push(g);
  return g;
}

/** a small, repeatable dice: the same outfit always looks the same */
export function dice(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807 + 11) % 2147483647;
    return (s & 0xfffffff) / 0x10000000;
  };
}

/** a fluffy edge of fur: hundreds of soft tufts along a line */
export function furGeo(pts: THREE.Vector3[], r: number, o: { n: number; len: number; closed?: boolean; flat?: number; seed?: number }) {
  const { n, len, closed = false, flat = 1 } = o;
  const rnd = dice(o.seed ?? 7);
  const c = new THREE.CatmullRomCurve3(pts, closed);
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const core = new THREE.TubeGeometry(c, Math.max(24, Math.round(n / 9)), r * 0.92, 9, closed);
  const cp = core.getAttribute('position');
  const cn = core.getAttribute('normal');
  for (let i = 0; i < cp.count; i++) {
    pos.push(cp.getX(i), cp.getY(i), cp.getZ(i));
    nor.push(cn.getX(i), cn.getY(i), cn.getZ(i));
    uv.push(0, 0);
    col.push(0.74, 0.74, 0.74);
  }
  idx.push(...Array.from(core.index!.array));
  core.dispose();
  const p = new THREE.Vector3();
  const t = new THREE.Vector3();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const d = new THREE.Vector3();
  const q = new THREE.Vector3();
  const m = new THREE.Vector3();
  const SIDES = 4;
  for (let i = 0; i < n; i++) {
    const u = Math.min(1, (i + rnd()) / n);
    c.getPointAt(u, p);
    c.getTangentAt(u, t);
    a.set(0, 1, 0).cross(t);
    if (a.lengthSq() < 1e-4) a.set(1, 0, 0);
    a.normalize();
    b.crossVectors(t, a).normalize();
    const w = i * 2.39996 + rnd() * 0.7;
    d.copy(a).multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w) * flat).addScaledVector(t, (rnd() - 0.5) * 0.9);
    d.y -= 0.22;
    d.normalize();
    const L = len * (0.65 + rnd() * 0.7);
    const wide = r * (0.3 + rnd() * 0.16);
    a.crossVectors(d, t).normalize();
    b.crossVectors(d, a).normalize();
    const at = pos.length / 3;
    const tone = 0.86 + rnd() * 0.14;
    for (let k = 0; k < SIDES; k++) {
      const g = (k / SIDES) * Math.PI * 2;
      m.copy(a).multiplyScalar(Math.cos(g)).addScaledVector(b, Math.sin(g));
      q.copy(p).addScaledVector(d, r * 0.62).addScaledVector(m, wide);
      pos.push(q.x, q.y, q.z);
      m.multiplyScalar(0.45).addScaledVector(d, 0.9).normalize();
      nor.push(m.x, m.y, m.z);
      uv.push(0, 0);
      col.push(tone * 0.8, tone * 0.8, tone * 0.8);
    }
    // the tip bends down a little
    q.copy(p).addScaledVector(d, r + L);
    q.y -= L * 0.25;
    pos.push(q.x, q.y, q.z);
    nor.push(d.x, d.y, d.z);
    uv.push(0, 0);
    col.push(tone, tone, tone);
    for (let k = 0; k < SIDES; k++) idx.push(at + k, at + ((k + 1) % SIDES), at + SIDES);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}
export const furMat = (key: string, color: string, sheen = '#ffffff') =>
  mat('fur' + key, () => new THREE.MeshPhysicalMaterial({ color, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(sheen), sheenRoughness: 0.6, vertexColors: true, side: THREE.DoubleSide }));

/** a six-sided crystal that stands on its foot */
export const crystalGeo = () => once('crystal', () => lathe([[0.62, 0], [1, 0.12], [0.86, 0.72], [0.001, 1]], 6));

/** Everything that drifts through the air around the cat: petals, snow, bubbles, sprinkles. */
export function drift(
  parent: THREE.Object3D,
  parts: THREE.Object3D[],
  o: { map: THREE.Texture; colors: [string, string, string]; n: number; inner?: number; radius: number; height: number; size: number; /** below zero it falls */ speed: number; swirl?: number; sway?: number; spin?: number; /** turns over while it falls, like a petal */ flip?: boolean; add?: boolean; opacity?: number },
) {
  const rnd = dice(o.n * 31 + 5);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(o.n * 3), 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(Float32Array.from({ length: o.n * 4 }, rnd), 4));
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      uT: { value: 0 },
      uMap: { value: o.map },
      uC: { value: o.colors.map((c) => new THREE.Color(c)) },
      uR: { value: new THREE.Vector2(o.inner ?? 0.7, o.radius) },
      uH: { value: o.height },
      uS: { value: o.size },
      uV: { value: o.speed },
      uW: { value: new THREE.Vector3(o.swirl ?? 0.2, o.sway ?? 0.08, o.spin ?? 1) },
      uF: { value: o.flip ? 1 : 0 },
      uA: { value: o.opacity ?? 1 },
      uPx: { value: 400 },
    },
    vertexShader: `
      attribute vec4 seed; uniform float uT, uH, uS, uV, uF, uA, uPx; uniform vec2 uR; uniform vec3 uW; uniform vec3 uC[3];
      varying float vA; varying float vR; varying float vF; varying vec3 vC;
      void main(){
        float k = fract(seed.x + uT * abs(uV) * (0.65 + seed.y * 0.7));
        float a = seed.z * 6.2832 + uT * uW.x * (0.4 + seed.w * 0.6);
        float r = mix(uR.x, uR.y, sqrt(seed.w));
        float s = uT * (0.9 + seed.y) + seed.x * 30.0;
        vec3 p = vec3(cos(a) * r + sin(s) * uW.y, (uV > 0.0 ? k : 1.0 - k) * uH, sin(a) * r + cos(s * 0.8) * uW.y);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vA = uA * smoothstep(0.0, 0.1, k) * (1.0 - smoothstep(0.86, 1.0, k));
        vR = seed.y * 6.2832 + uT * uW.z * (seed.w - 0.5) * 2.0;
        vF = mix(1.0, 0.25 + 0.75 * abs(cos(s * 1.3 + seed.z * 6.0)), uF);
        float c = fract(seed.x * 7.3 + seed.w * 3.1) * 3.0;
        vC = c < 1.0 ? uC[0] : c < 2.0 ? uC[1] : uC[2];
        gl_PointSize = uS * (0.6 + 0.7 * seed.y) * projectionMatrix[1][1] * uPx * length(modelMatrix[0].xyz) / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D uMap; varying float vA; varying float vR; varying float vF; varying vec3 vC;
      void main(){
        vec2 q = gl_PointCoord - 0.5;
        float c = cos(vR), s = sin(vR);
        q = vec2(c * q.x - s * q.y, s * q.x + c * q.y) * 1.42;
        q.x /= vF;
        if (max(abs(q.x), abs(q.y)) > 0.5) discard;
        vec4 t = texture2D(uMap, vec2(q.x, -q.y) + 0.5);
        float a = t.a * vA;
        if (a < 0.02) discard;
        gl_FragColor = vec4(t.rgb * vC, a);
        #include <colorspace_fragment>
      }`,
  });
  const pts = new THREE.Points(geo, m);
  pts.frustumCulled = false;
  const px = new THREE.Vector2();
  pts.onBeforeRender = (r) => {
    m.uniforms.uPx.value = r.getDrawingBufferSize(px).y / 2;
  };
  parent.add(pts);
  parts.push(pts);
  return (t: number) => {
    m.uniforms.uT.value = t;
  };
}
