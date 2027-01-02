/** The tools the ten worlds of Dudley Golf are made with. */
import * as THREE from 'three';
import { clamp, lerp, mulberry32 } from '../../core/util';
import { ModelBuilder } from '../../three/builder';
import { SoftMaterial, type SoftOpts } from '../../three/softMaterial';
import { HOLE, SIZES, type Course, type EdgePoint, type P } from './physics';

export type G = CanvasRenderingContext2D;
export const TAU = Math.PI * 2;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!] as const;
};
export const texture = (c: HTMLCanvasElement, repeat = true) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
export const mix = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
export const pale = (a: string, t = 0.4) => mix(a, '#ffffff', t);
export const dark = (a: string, t = 0.3) => mix(a, '#2a1050', t);
export const smooth = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const geometry = (pos: number[], nor: number[], uv: number[], col: number[], idx: number[]) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
};
/** the same model, but it gives light itself */
export function unlit<T extends THREE.Object3D>(g: T, opacity = 1): T {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: opacity < 1, opacity });
  g.traverse((o) => {
    const k = o as THREE.Mesh;
    if (!k.isMesh) return;
    k.material = m;
    k.castShadow = k.receiveShadow = false;
  });
  return g;
}
export const shaded = <T extends THREE.Object3D>(g: T, cast = true): T => {
  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = cast;
      o.receiveShadow = true;
    }
  });
  return g;
};
export const model = (make: (b: ModelBuilder) => void, name = 'thing') => {
  const b = new ModelBuilder();
  make(b);
  return b.build(name);
};

/* ---------------- light ---------------- */

let round: THREE.Texture | null = null;
const glowTexture = () => {
  if (round) return round;
  const [c, g] = canvas(128, 128);
  const k = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  k.addColorStop(0, 'rgba(255,255,255,1)');
  k.addColorStop(0.18, 'rgba(255,255,255,0.62)');
  k.addColorStop(0.45, 'rgba(255,255,255,0.2)');
  k.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = k;
  g.fillRect(0, 0, 128, 128);
  round = texture(c, false);
  return round;
};
/** a soft light in the air */
export function glow(color: string, size: number, at: THREE.Vector3, opacity = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture().clone(), color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity, toneMapped: false }));
  s.scale.setScalar(size);
  s.position.copy(at);
  return s;
}
/** and a pool of it on the floor */
export function pool(color: string, size: number, x: number, y: number, z: number, opacity = 0.6) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTexture().clone(), color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity, toneMapped: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.renderOrder = 1;
  return m;
}

/* ---------------- what lies around the course ---------------- */

const SPAN = 26;
/** how far every spot is from the land (or from an islet next to it) */
function shoreMap(c: Course, more: readonly (readonly [number, number, number])[]) {
  const N = 176;
  const cx = (c.box.x0 + c.box.x1) / 2;
  const cz = (c.box.z0 + c.box.z1) / 2;
  const data = new Uint16Array(N * N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = cx + ((i + 0.5) / N - 0.5) * SPAN;
      const z = cz + ((j + 0.5) / N - 0.5) * SPAN;
      let d = c.field(x, z);
      for (const [a, b, r] of more) d = Math.min(d, Math.hypot(x - a, z - b) - r);
      data[j * N + i] = THREE.DataUtils.toHalfFloat(clamp(d, -3, 12));
    }
  const t = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.HalfFloatType);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return { t, at: new THREE.Vector3(cx, cz, SPAN) };
}
const NOISE = /* glsl */ `
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 hash2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return noise(p)*.5+noise(p*2.03+7.1)*.27+noise(p*4.1+3.7)*.15+noise(p*8.3)*.08; }
// nearest and second nearest of points that float about
vec2 cells(vec2 p, float t){ vec2 i=floor(p), f=fract(p); vec2 r=vec2(9.); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 o=hash2(i+g); o=.5+.38*sin(t+6.2831*o); float d=length(g+o-f); if(d<r.x){ r.y=r.x; r.x=d; } else if(d<r.y) r.y=d; } return r; }
`;
export interface Ground {
  /** the body of: vec3 ground(vec2 p, float d): p = where, d = how far from the land */
  glsl: string;
  colors: [string, string, string, string];
  y: number;
  islets?: readonly (readonly [number, number, number])[];
  /** lights on the floor: x, z, size */
  lamps?: readonly (readonly [number, number, number])[];
  from?: number;
}
export function groundMesh(c: Course, o: Ground, horizon: string, time: { value: number }) {
  const shore = shoreMap(c, o.islets ?? []);
  const [a, b, e, f] = o.colors.map((x) => new THREE.Color(x));
  const lamps = Array.from({ length: 8 }, (_, i) => new THREE.Vector3(...((o.lamps?.[i] as [number, number, number]) ?? [99, 99, 0.01])));
  const mat = new THREE.ShaderMaterial({
    uniforms: { t: time, shore: { value: shore.t }, at: { value: shore.at }, a: { value: a }, b: { value: b }, c: { value: e }, e: { value: f }, horizon: { value: new THREE.Color(horizon) }, lamps: { value: lamps }, hole: { value: new THREE.Vector2(...c.def.hole) } },
    vertexShader: 'varying vec2 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float t; uniform sampler2D shore; uniform vec3 at,a,b,c,e,horizon; uniform vec3 lamps[8]; uniform vec2 hole; varying vec2 vP;
${NOISE}
float land(vec2 p){ vec2 q=(p-at.xy)/at.z+.5; float o=length(max(abs(q-.5)-.497,0.))*at.z; return texture2D(shore,clamp(q,.003,.997)).r+o; }
float lit(vec2 p){ float s=0.; for(int i=0;i<8;i++){ float d=length(p-lamps[i].xy)/lamps[i].z; s+=exp(-d*d*2.2); } return s; }
vec3 ground(vec2 p, float d){
${o.glsl}
}
void main(){ if(length(vP-hole)<${(HOLE + 0.08).toFixed(2)}) discard; float d=land(vP); vec3 k=ground(vP,d); k=mix(k,horizon,smoothstep(${(o.from ?? 13).toFixed(1)},30.,length(vP-at.xy))); gl_FragColor=vec4(k,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(shore.at.x, o.y, shore.at.y);
  return m;
}
/** the sky: only seen at the beginning, when the view comes down */
export function dome(top: string, horizon: string, glsl: string, time: { value: number }) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { t: time, top: { value: new THREE.Color(top) }, low: { value: new THREE.Color(horizon) } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float t; uniform vec3 top,low; varying vec3 vD; ${NOISE}
void main(){ vec3 d=normalize(vD); float h=max(d.y,0.); vec3 k=mix(low,top,pow(smoothstep(0.,.75,h),.7)); vec2 s=vec2(atan(d.x,-d.z)*4.,d.y*6.); ${glsl} gl_FragColor=vec4(k,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(44, 32, 16), mat);
  m.renderOrder = -5;
  return m;
}

/** a cloud of little things that drift: snow, sparks, bubbles */
export function drift(c: Course, time: { value: number }, o: { n: number; colors: string[]; size: number; speed: number; sway?: number; high?: number; low?: number; add?: boolean; soft?: boolean; wide?: number }) {
  const rnd = mulberry32(21);
  const at = new Float32Array(o.n * 3);
  const col = new Float32Array(o.n * 3);
  const k = new Float32Array(o.n * 2);
  const w = o.wide ?? 7;
  const cx = (c.box.x0 + c.box.x1) / 2;
  const cz = (c.box.z0 + c.box.z1) / 2;
  const q = new THREE.Color();
  for (let i = 0; i < o.n; i++) {
    at.set([cx + (rnd() - 0.5) * w * 2, rnd(), cz + (rnd() - 0.5) * 20], i * 3);
    q.set(o.colors[i % o.colors.length]);
    col.set([q.r, q.g, q.b], i * 3);
    k.set([0.5 + rnd() * 0.9, rnd() * 9], i * 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(at, 3));
  g.setAttribute('tint', new THREE.BufferAttribute(col, 3));
  g.setAttribute('k', new THREE.BufferAttribute(k, 2));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { t: time, zoom: { value: 1 } },
      vertexShader: `uniform float t,zoom; attribute vec3 tint; attribute vec2 k; varying vec4 vT;
void main(){ float u=fract(position.y+t*${(o.speed / ((o.high ?? 6) - (o.low ?? 0))).toFixed(4)}*(.6+k.x*.5)); vec3 p=vec3(position.x+sin(t*.7+k.y*3.)*${(o.sway ?? 0.4).toFixed(2)},mix(${(o.low ?? 0).toFixed(2)},${(o.high ?? 6).toFixed(2)},u),position.z+cos(t*.5+k.y*2.)*${((o.sway ?? 0.4) * 0.7).toFixed(2)});
 vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=${o.size.toFixed(2)}*k.x*zoom/-v.z; vT=vec4(tint,smoothstep(0.,.12,u)*smoothstep(1.,.82,u)*(.65+.35*sin(t*3.+k.y*5.))); }`,
      fragmentShader: `varying vec4 vT; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=${o.soft === false ? 'smoothstep(1.,.8,d)' : 'pow(max(0.,1.-d),1.5)'}; gl_FragColor=vec4(vT.rgb,vT.a*a);
#include <colorspace_fragment>
}`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 4;
  m.onBeforeRender = (r, _s, cam) => {
    const size = r.getDrawingBufferSize(new THREE.Vector2());
    (m.material as THREE.ShaderMaterial).uniforms.zoom.value = (size.y * (cam as THREE.PerspectiveCamera).projectionMatrix.elements[5]) / 2;
  };
  return m;
}

/* ---------------- the land itself ---------------- */

export const DEEP = 0.5;
export interface LandStyle {
  /** paints the whole course from above, in its own measure: 1 = 1 */
  paint: (g: G, c: Course) => void;
  /** the parts of it that give light */
  lit?: (g: G, c: Course) => void;
  litStrength?: number;
  mat?: SoftOpts;
  /** the way down: how far out at every depth (0 to 1), and the colours from top to bottom */
  side: { out: (t: number, p: EdgePoint) => number; colors: string[]; rows?: number; mat?: SoftOpts };
  /** dark along the edge */
  edge?: number;
}
function painting(c: Course, paint: (g: G, c: Course) => void, base = '') {
  const pad = 0.15;
  const x = c.box.x0 - pad;
  const z = c.box.z0 - pad;
  const w = c.box.x1 - c.box.x0 + pad * 2;
  const d = c.box.z1 - c.box.z0 + pad * 2;
  const S = Math.min(168, 2040 / d);
  const [cv, g] = canvas(Math.round(w * S), Math.round(d * S));
  if (base) {
    g.fillStyle = base;
    g.fillRect(0, 0, cv.width, cv.height);
  }
  g.scale(S, S);
  g.translate(-x, -z);
  paint(g, c);
  return { t: texture(cv, false), x, z, w, d };
}
/** the outline of the land, to fill or to draw in a painting; `grow` < 0: further in */
export function outline(g: G, c: Course, grow = 0) {
  g.beginPath();
  for (const l of c.loops) {
    l.forEach((p, i) => (i ? g.lineTo(p.x - p.nx * grow, p.z - p.nz * grow) : g.moveTo(p.x - p.nx * grow, p.z - p.nz * grow)));
    g.closePath();
  }
}
export function landMesh(c: Course, style: LandStyle): THREE.Object3D[] {
  const { def } = c;
  const holes: [P, number][] = [[def.hole, HOLE], ...(def.thimbles ?? []).map((t): [P, number] => [t.in, SIZES.thimble])];
  const f = (x: number, z: number) => {
    let d = c.field(x, z);
    for (const [[hx, hz], r] of holes) d = Math.max(d, r - Math.hypot(x - hx, z - hz));
    return d;
  };
  const pic = painting(c, style.paint);
  const s = 0.11;
  const x0 = c.box.x0 - s;
  const z0 = c.box.z0 - s;
  const nx = Math.ceil((c.box.x1 - x0) / s) + 2;
  const nz = Math.ceil((c.box.z1 - z0) / s) + 2;
  const v = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = f(x0 + i * s, z0 + j * s);
  const at = new Int32Array(nx * nz).fill(-1);
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const e = 0.015;
  const dim = style.edge ?? 0.2;
  const vert = (i: number, j: number) => {
    const k = j * nx + i;
    if (at[k] >= 0) return at[k];
    let x = x0 + i * s;
    let z = z0 + j * s;
    // a corner that sticks out is pulled back to the edge
    for (let n = 0, d = v[k]; n < 3 && d > 0; n++, d = f(x, z)) {
      const gx = (f(x + e, z) - f(x - e, z)) / (2 * e);
      const gz = (f(x, z + e) - f(x, z - e)) / (2 * e);
      const q = gx * gx + gz * gz || 1;
      x -= (gx * d) / q;
      z -= (gz * d) / q;
    }
    const y = c.height(x, z);
    // the slopes are drawn a little steeper than they are: easier to read
    const ax = clamp((c.height(x + 0.05, z) - c.height(x - 0.05, z)) * 10, -1.2, 1.2) * 1.6;
    const az = clamp((c.height(x, z + 0.05) - c.height(x, z - 0.05)) * 10, -1.2, 1.2) * 1.6;
    const l = Math.hypot(ax, 1, az);
    pos.push(x, y, z);
    nor.push(-ax / l, 1 / l, -az / l);
    uv.push((x - pic.x) / pic.w, 1 - (z - pic.z) / pic.d);
    let shade = 1 - dim * smooth(c.field(x, z), -0.42, 0.02);
    for (const [[hx, hz], r] of holes) shade *= 1 - 0.16 * (1 - smooth(Math.hypot(x - hx, z - hz), r, r + 0.3));
    shade *= 0.9 + 0.2 * clamp(y, 0, 1.1);
    // (shadows are a little purple)
    col.push(shade, shade * (0.97 + 0.03 * shade), Math.min(1.1, shade + (1 - shade) * 0.3));
    return (at[k] = pos.length / 3 - 1);
  };
  for (let j = 0; j + 1 < nz; j++)
    for (let i = 0; i + 1 < nx; i++) {
      const k = j * nx + i;
      if (v[k] >= 0 && v[k + 1] >= 0 && v[k + nx] >= 0 && v[k + nx + 1] >= 0) continue;
      const a = vert(i, j);
      const b = vert(i + 1, j);
      const d = vert(i, j + 1);
      const o = vert(i + 1, j + 1);
      idx.push(a, d, b, b, d, o);
    }
  const light = style.lit && painting(c, style.lit, '#000000');
  const top = new THREE.Mesh(
    geometry(pos, nor, uv, col, idx),
    new SoftMaterial({ map: pic.t, vertexColors: true, rough: 0.95, rim: 0.06, ...style.mat, ...(light ? { emissiveMap: light.t, emissive: new THREE.Color('#ffffff'), emissiveIntensity: style.litStrength ?? 1 } : {}) }),
  );
  top.receiveShadow = true;
  top.castShadow = true;

  const sp: number[] = [];
  const sn: number[] = [];
  const su: number[] = [];
  const sc: number[] = [];
  const si: number[] = [];
  const { out, colors } = style.side;
  const tones = colors.map((x) => new THREE.Color(x));
  const tint = new THREE.Color();
  const ROWS = style.side.rows ?? 7;
  for (const l of c.loops) {
    const n = l.length;
    const base = sp.length / 3;
    for (let i = 0; i <= n; i++) {
      const p = l[i % n];
      const h = c.height(p.x + p.nx * 0.02, p.z + p.nz * 0.02);
      for (let r = 0; r <= ROWS; r++) {
        const t = r / ROWS;
        const o = out(t, p);
        sp.push(p.x - p.nx * o, lerp(h, def.floor - 0.05, t), p.z - p.nz * o);
        const up = (out(Math.min(1, t + 0.1), p) - out(Math.max(0, t - 0.1), p)) / (Math.max(0.3, h - def.floor) * 0.2);
        const q = Math.hypot(1, up);
        sn.push(-p.nx / q, up / q, -p.nz / q);
        su.push(i * 0.1, t);
        const k = t * (tones.length - 1);
        const m = Math.min(tones.length - 2, Math.floor(k));
        tint.copy(tones[m]).lerp(tones[m + 1], k - m);
        sc.push(tint.r, tint.g, tint.b);
        if (i < n && r < ROWS) {
          const a = base + i * (ROWS + 1) + r;
          si.push(a, a + ROWS + 1, a + 1, a + 1, a + ROWS + 1, a + ROWS + 2);
        }
      }
    }
  }
  const flank = new THREE.Mesh(geometry(sp, sn, su, sc, si), new SoftMaterial({ vertexColors: true, rough: 0.95, rim: 0.1, side: THREE.DoubleSide, ...style.side.mat }));
  flank.receiveShadow = true;
  return [top, flank];
}

/** where the edge has its wall: 1, where you can fall off: 0, soft in between */
const wallOf = (l: EdgePoint[]) => {
  const n = l.length;
  const wall: number[] = l.map((p) => (p.open ? 0 : 1));
  for (let k = 0; k < 2; k++) {
    const old = wall.slice();
    for (let i = 0; i < n; i++) wall[i] = (old[(i + n - 1) % n] + old[i] * 2 + old[(i + 1) % n]) / 4;
  }
  return wall;
};
export interface TubeStyle {
  r: number;
  /** thickness at every point, times r */
  wob?: (i: number, x: number, z: number) => number;
  lift?: number;
  /** a pattern of 128 by 128, and how long one of it is */
  paint?: (g: G) => void;
  long?: number;
  color?: string;
  unlit?: boolean;
  mat?: SoftOpts;
  /** flat on top (1 = a round tube) */
  flat?: number;
  open?: number;
}
/** the wall: a tube along the whole edge */
export function edgeTube(c: Course, o: TubeStyle) {
  const rp: number[] = [];
  const rn: number[] = [];
  const ru: number[] = [];
  const rc: number[] = [];
  const ri: number[] = [];
  const RING = 10;
  const flat = o.flat ?? 1;
  for (const l of c.loops) {
    const n = l.length;
    const base = rp.length / 3;
    const reps = Math.max(1, Math.round((n * 0.1) / (o.long ?? 0.62)));
    const wall = wallOf(l);
    for (let i = 0; i <= n; i++) {
      const p = l[i % n];
      const h = c.height(p.x + p.nx * 0.02, p.z + p.nz * 0.02);
      const w = wall[i % n];
      const rad = lerp(o.open ?? 0.04, o.r * (o.wob?.(i % n, p.x, p.z) ?? 1), w);
      const cy = h + lerp(-0.02, o.lift ?? 0.07, w);
      const off = lerp(0.02, rad * 0.9, w);
      for (let r = 0; r <= RING; r++) {
        const a = (r / RING) * TAU;
        const ou = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** flat;
        const up = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** flat;
        rp.push(p.x - p.nx * (off + ou * rad), cy + up * rad, p.z - p.nz * (off + ou * rad));
        const q = Math.hypot(ou, up) || 1;
        rn.push((-p.nx * ou) / q, up / q, (-p.nz * ou) / q);
        ru.push((i / n) * reps, r / RING);
        const shade = o.unlit ? 1 : 0.8 + 0.2 * clamp(up + 0.6, 0, 1);
        rc.push(shade, shade, shade);
        if (i < n && r < RING) {
          const k = base + i * (RING + 1) + r;
          ri.push(k, k + 1, k + RING + 1, k + 1, k + RING + 2, k + RING + 1);
        }
      }
    }
  }
  let map: THREE.Texture | undefined;
  if (o.paint) {
    const [cv, g] = canvas(128, 128);
    o.paint(g);
    map = texture(cv);
  }
  const look = { ...(map ? { map } : {}), color: new THREE.Color(o.color ?? '#ffffff'), vertexColors: true, side: THREE.DoubleSide as THREE.Side };
  const m = new THREE.Mesh(geometry(rp, rn, ru, rc, ri), o.unlit ? new THREE.MeshBasicMaterial({ ...look, toneMapped: false }) : new SoftMaterial({ ...look, rough: 0.5, rim: 0.2, ...o.mat }));
  m.castShadow = m.receiveShadow = !o.unlit;
  return m;
}
/** something at every step along the edge */
export function along(c: Course, gap: number, f: (x: number, y: number, z: number, turn: number, i: number) => void, out = 0.14, opens = false) {
  let i = 0;
  for (const l of c.loops) {
    const n = Math.max(4, Math.round((l.length * 0.1) / gap));
    for (let k = 0; k < n; k++) {
      const p = l[Math.floor((k / n) * l.length)];
      if (p.open && !opens) continue;
      f(p.x - p.nx * out, c.height(p.x + p.nx * 0.02, p.z + p.nz * 0.02), p.z - p.nz * out, Math.atan2(p.nx, p.nz), i++);
    }
  }
}
/** light that shines over the land and over the floor from the edge */
export function halo(c: Course, color: string, inside: number, outside: number, opacity: number, y = 0.03) {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  for (const l of c.loops) {
    const n = l.length;
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const p = l[i % n];
      for (const [d, k] of [[inside, 0], [inside * 0.4, 0.34], [0, 1], [-outside * 0.4, 0.34], [-outside, 0]]) {
        const x = p.x + p.nx * d;
        const z = p.z + p.nz * d;
        pos.push(x, c.height(p.x + p.nx * Math.max(0.02, d), p.z + p.nz * Math.max(0.02, d)) + y, z);
        nor.push(0, 1, 0);
        uv.push(0, 0);
        col.push(k, k, k);
      }
      if (i < n) for (let r = 0; r < 4; r++) {
        const a = base + i * 5 + r;
        idx.push(a, a + 1, a + 5, a + 1, a + 6, a + 5);
      }
    }
  }
  const m = new THREE.Mesh(geometry(pos, nor, uv, col, idx), new THREE.MeshBasicMaterial({ color, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity, toneMapped: false, side: THREE.DoubleSide }));
  m.renderOrder = 1;
  return m;
}

/* ---------------- finding room for things ---------------- */

export function places(c: Course, seed: number, taken: [number, number, number][]) {
  const rnd = mulberry32(seed);
  return {
    rnd,
    /** a free spot next to the course; `gap` from the edge */
    spot(r: number, gap = 0.42, far = 2.1): P | null {
      for (let n = 0; n < 120; n++) {
        const x = lerp(c.box.x0 - far, c.box.x1 + far, rnd());
        const z = lerp(c.box.z0 - far - 0.6, c.box.z1 + far * 0.8, rnd());
        if (c.field(x, z) < r + gap) continue;
        if (taken.some(([px, pz, pr]) => Math.hypot(px - x, pz - z) < pr + r + 0.08)) continue;
        taken.push([x, z, r]);
        return [x, z];
      }
      return null;
    },
    take: (x: number, z: number, r: number) => void taken.push([x, z, r]),
  };
}

/* ---------------- painting helpers ---------------- */

export function specks(g: G, c: Course, rnd: () => number, n: number, colors: string[], r0: number, r1: number) {
  const { x0, x1, z0, z1 } = c.box;
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[Math.floor(rnd() * colors.length)];
    g.beginPath();
    g.ellipse(lerp(x0, x1, rnd()), lerp(z0, z1, rnd()), lerp(r0, r1, rnd()), lerp(r0, r1, rnd()) * 0.8, rnd() * 3, 0, TAU);
    g.fill();
  }
}
export function fillAll(g: G, c: Course, color: string) {
  g.fillStyle = color;
  g.fillRect(c.box.x0 - 1, c.box.z0 - 1, c.box.x1 - c.box.x0 + 2, c.box.z1 - c.box.z0 + 2);
}
/** letters in the measure of the course */
export function letters(g: G, text: string, x: number, z: number, size: number, color: string, turn = 0, font = '900 100px "Baloo 2", system-ui, sans-serif') {
  g.save();
  g.translate(x, z);
  g.rotate(turn);
  g.scale(size / 100, size / 100);
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(text, 0, 0);
  g.restore();
}
export function pawPrint(g: G, x: number, z: number, s: number, color: string, turn = 0) {
  g.save();
  g.translate(x, z);
  g.rotate(turn);
  g.scale(s, s);
  g.fillStyle = color;
  for (const [a, b, r, q] of [[0, 0.18, 0.34, 0.28], [-0.36, -0.12, 0.13, 0.17], [-0.13, -0.32, 0.13, 0.18], [0.13, -0.32, 0.13, 0.18], [0.36, -0.12, 0.13, 0.17]]) {
    g.beginPath();
    g.ellipse(a, b, r, q, 0, 0, TAU);
    g.fill();
  }
  g.restore();
}
