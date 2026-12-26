/**
 * ModelBuilder — composes stylised 3D models from soft primitives and merges
 * them into a handful of vertex-coloured meshes (one per material finish).
 * This keeps every furniture object to 1–4 draw calls, which matters with up
 * to 100 objects in a room on a phone GPU.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SoftMaterial, type SoftOpts } from './softMaterial';
import { power } from '../core/power';

export type Finish = 'matte' | 'satin' | 'gloss' | 'metal' | 'glass' | 'glow' | 'fabric';

export interface PartOpts {
  x?: number;
  y?: number;
  z?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  sx?: number;
  sy?: number;
  sz?: number;
  color?: THREE.ColorRepresentation;
  /** optional second colour: vertical gradient from `color` (bottom) to `top` */
  top?: THREE.ColorRepresentation;
  finish?: Finish;
  /** tag lets the game find sub-parts later (e.g. lamp shade that lights up) */
  tag?: string;
}

const tmpColor = new THREE.Color();
const tmpColor2 = new THREE.Color();

const finishProps: Record<Finish, SoftOpts> = {
  matte: { rough: 0.86, rim: 0.18 },
  fabric: { rough: 0.95, rim: 0.18 },
  satin: { rough: 0.55, rim: 0.18 },
  gloss: { rough: 0.22, rim: 0.18 },
  metal: { rough: 0.32, metal: 0.85, rim: 0.18 },
  glass: { rough: 0.08, transparent: true, opacity: 0.45, depthWrite: false },
  glow: { rough: 0.9, rim: 0.18 },
};

/**
 * Where a shared material is used. A material that is drawn in two scenes with
 * different lamps (or both loose and in a batch) makes the renderer look up its
 * shader again for every switch, in every picture. So each place has its own set.
 */
export type Where = 'scene' | 'batch' | 'air' | 'box' | 'wake';
const materialCache = new Map<string, SoftMaterial>();
const finishOf = new WeakMap<THREE.Material, Finish>();

/** Shared vertex-coloured material per finish (with a soft dreamy rim light). */
export function finishMaterial(finish: Finish, where: Where = 'scene'): SoftMaterial {
  const key = `${finish}|${where}`;
  let m = materialCache.get(key);
  if (!m) {
    materialCache.set(key, (m = new SoftMaterial({ vertexColors: true, ...finishProps[finish], wake: where === 'wake' })));
    finishOf.set(m, finish);
  }
  return m;
}
/** the same material for another place (materials of their own stay as they are) */
export function twin(m: THREE.Material, where: Where): THREE.Material {
  const f = finishOf.get(m);
  return f ? finishMaterial(f, where) : m;
}
export function moveTo<T extends THREE.Object3D>(obj: T, where: Where): T {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !Array.isArray(m.material)) m.material = twin(m.material, where);
  });
  return obj;
}
export const FINISHES = Object.keys(finishProps) as Finish[];
/** light goes straight through glass and lampshades */
export const casts = (f: Finish) => f !== 'glass' && f !== 'glow';

/**
 * An invisible stand-in for every finish. Put it in a scene before it is warmed
 * up: the shaders are then ready when the first real thing with that finish
 * arrives, instead of freezing the picture for a moment.
 */
export function standIns(list: Finish[] = FINISHES, where: Where = 'scene'): THREE.Group {
  const g = new THREE.Group();
  g.name = 'standIns';
  const geo = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) geo.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(9), 3));
  for (const f of list) {
    const m = new THREE.Mesh(geo, finishMaterial(f, where));
    m.receiveShadow = true;
    g.add(m);
  }
  g.visible = false;
  return g;
}

/** The cat keeps the full physical materials; this adds the same rim light to them. */
export function addRim(mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial, strength = 0.18, color = new THREE.Color('#ffe3f2')) {
  if (strength <= 0) return;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.rimColor = { value: color };
    shader.uniforms.rimStrength = { value: strength };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 rimColor;\nuniform float rimStrength;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += rimColor * pow(clamp(1.0 - abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 3.0) * rimStrength;`,
      );
  };
  mat.customProgramCacheKey = () => 'rim' + strength.toFixed(2) + color.getHexString();
}

/** Is this one of the materials every model uses? Those must never be thrown away. */
export const isShared = (m: THREE.Material) => finishOf.has(m);

/**
 * A box with rounded edges. The same shape as three's RoundedBoxGeometry, but
 * neighbouring triangles share their corners: a quarter of the work to draw.
 */
export function roundedBox(w: number, h: number, d: number, seg: number, r: number): THREE.BufferGeometry {
  const n = seg * 2 + 1;
  const g = new THREE.BoxGeometry(1, 1, 1, n, n, n);
  const pos = g.attributes.position.array as Float32Array;
  const nor = g.attributes.normal.array as Float32Array;
  const half = 0.5 / n;
  const bx = w / 2 - r;
  const by = h / 2 - r;
  const bz = d / 2 - r;
  for (let i = 0; i < pos.length; i += 3) {
    const sx = Math.sign(pos[i]);
    const sy = Math.sign(pos[i + 1]);
    const sz = Math.sign(pos[i + 2]);
    let x = pos[i] - sx * half;
    let y = pos[i + 1] - sy * half;
    let z = pos[i + 2] - sz * half;
    const l = Math.hypot(x, y, z) || 1;
    x /= l;
    y /= l;
    z /= l;
    pos[i] = bx * sx + x * r;
    pos[i + 1] = by * sy + y * r;
    pos[i + 2] = bz * sz + z * r;
    nor[i] = x;
    nor[i + 1] = y;
    nor[i + 2] = z;
  }
  return g;
}

/** Merging needs an index on every part: extruded shapes come without one. */
function withIndex(g: THREE.BufferGeometry) {
  if (g.index) return g;
  const n = g.getAttribute('position').count;
  const a = new Uint32Array(n);
  for (let i = 0; i < n; i++) a[i] = i;
  g.setIndex(new THREE.BufferAttribute(a, 1));
  return g;
}

export class ModelBuilder {
  private parts = new Map<string, THREE.BufferGeometry[]>();
  private tagged = new Map<string, { geo: THREE.BufferGeometry; finish: Finish }[]>();

  /** `thrifty`: small round parts get fewer corners. In a room full of things nobody can count them. */
  constructor(private thrifty = false) {}
  private frame: THREE.Matrix4 | null = null;
  private size = 1;
  /** how many corners a round part of radius r needs */
  private round(seg: number, r: number): number {
    if (!this.thrifty) return seg;
    const s = r * this.size;
    const n = Math.min(seg, s < 0.013 ? 6 : s < 0.027 ? 8 : s < 0.05 ? 11 : s < 0.1 ? 14 : s < 0.2 ? 18 : 26);
    return power.eco && n > 6 ? Math.max(6, Math.round(n * 0.72)) : n;
  }
  /** Everything built inside `make` comes out scaled and shifted: a model inside a model. */
  within(scale: number, at: [number, number, number], make: (b: this) => void, ry = 0): this {
    const before = this.frame;
    const size = this.size;
    this.size *= scale;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(scale, scale, scale));
    this.frame = before ? before.clone().multiply(m) : m;
    make(this);
    this.frame = before;
    this.size = size;
    return this;
  }

  add(geo: THREE.BufferGeometry, o: PartOpts = {}): this {
    const g = withIndex(geo);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0));
    m.compose(new THREE.Vector3(o.x ?? 0, o.y ?? 0, o.z ?? 0), q, new THREE.Vector3(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1));
    if (this.frame) m.premultiply(this.frame);
    // colour attribute (optionally a vertical gradient)
    g.computeBoundingBox();
    const bb = g.boundingBox!;
    const pos = g.getAttribute('position');
    const colors = new Float32Array(pos.count * 3);
    tmpColor.set(o.color ?? '#ffffff');
    if (o.top !== undefined) tmpColor2.set(o.top);
    const h = bb.max.y - bb.min.y || 1;
    for (let i = 0; i < pos.count; i++) {
      let c = tmpColor;
      if (o.top !== undefined) {
        const t = (pos.getY(i) - bb.min.y) / h;
        c = new THREE.Color().lerpColors(tmpColor, tmpColor2, t);
      }
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.applyMatrix4(m);
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    // strip uvs and groups so geometries merge cleanly
    if (g.getAttribute('uv')) g.deleteAttribute('uv');
    if (g.getAttribute('uv1')) g.deleteAttribute('uv1');
    g.clearGroups();
    const finish = o.finish ?? 'matte';
    if (o.tag) {
      let arr = this.tagged.get(o.tag);
      if (!arr) this.tagged.set(o.tag, (arr = []));
      arr.push({ geo: g, finish });
    } else {
      let arr = this.parts.get(finish);
      if (!arr) this.parts.set(finish, (arr = []));
      arr.push(g);
    }
    return this;
  }

  box(w: number, h: number, d: number, o: PartOpts & { r?: number; seg?: number } = {}) {
    const r = Math.min(o.r ?? 0.04, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
    // a very small rounding needs only one bevel: nobody can count them
    const s = r * this.size;
    const geo = r > 0.002 && !(this.thrifty && s < 0.006) ? roundedBox(w, h, d, this.thrifty && s < 0.04 ? 1 : (o.seg ?? (r < 0.032 ? 1 : 2)), r) : new THREE.BoxGeometry(w, h, d);
    return this.add(geo, o);
  }

  cyl(rt: number, rb: number, h: number, o: PartOpts & { seg?: number; open?: boolean } = {}) {
    return this.add(new THREE.CylinderGeometry(rt, rb, h, this.round(o.seg ?? 20, Math.max(rt, rb)), 1, o.open ?? false), o);
  }

  sphere(r: number, o: PartOpts & { seg?: number; phi?: [number, number]; theta?: [number, number] } = {}) {
    const seg = this.round(o.seg ?? 18, r * Math.max(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1));
    return this.add(
      new THREE.SphereGeometry(r, seg, Math.max(this.thrifty ? 4 : 6, Math.round(seg * 0.7)), o.phi?.[0] ?? 0, o.phi?.[1] ?? Math.PI * 2, o.theta?.[0] ?? 0, o.theta?.[1] ?? Math.PI),
      o,
    );
  }

  cone(r: number, h: number, o: PartOpts & { seg?: number } = {}) {
    return this.add(new THREE.ConeGeometry(r, h, this.round(o.seg ?? 18, r)), o);
  }

  torus(R: number, r: number, o: PartOpts & { seg?: number; arc?: number } = {}) {
    return this.add(new THREE.TorusGeometry(R, r, this.thrifty ? Math.max(4, Math.min(10, this.round(10, r) - (r * this.size < 0.027 ? 1 : 0))) : 10, this.round(o.seg ?? 28, R), o.arc ?? Math.PI * 2), o);
  }

  capsule(r: number, len: number, o: PartOpts = {}) {
    const seg = this.round(14, r);
    return this.add(new THREE.CapsuleGeometry(r, len, seg < 9 ? 2 : seg < 14 ? 3 : 6, seg), o);
  }

  /** Lathe from [radius, y] pairs. */
  lathe(profile: [number, number][], o: PartOpts & { seg?: number } = {}) {
    const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0001, r), y));
    return this.add(new THREE.LatheGeometry(pts, this.round(o.seg ?? 24, Math.max(...profile.map((p) => p[0])))), o);
  }

  /** Extruded 2D shape (drawn in XY, extruded along +Z by depth, centred). */
  shape(shape: THREE.Shape, depth: number, o: PartOpts & { bevel?: number; curveSeg?: number } = {}) {
    const bevel = o.bevel ?? Math.min(0.03, depth * 0.3);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: this.thrifty && bevel * this.size < 0.03 ? 1 : 2,
      curveSegments: this.thrifty ? Math.min(o.curveSeg ?? 12, 8) : (o.curveSeg ?? 12),
    });
    geo.translate(0, 0, -depth / 2);
    return this.add(geo, o);
  }

  /** Thin tube along points. */
  tube(points: THREE.Vector3[], radius: number, o: PartOpts & { seg?: number; closed?: boolean } = {}) {
    const curve = new THREE.CatmullRomCurve3(points, o.closed ?? false);
    return this.add(new THREE.TubeGeometry(curve, o.seg ?? Math.max(8, points.length * (this.thrifty ? 4 : 6)), radius, this.thrifty ? Math.max(4, Math.min(8, this.round(8, radius))) : 8, o.closed ?? false), o);
  }

  build(name = 'model'): THREE.Group {
    const group = new THREE.Group();
    group.name = name;
    for (const [finish, geos] of this.parts) {
      if (!geos.length) continue;
      const merged = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, finishMaterial(finish as Finish));
      mesh.castShadow = casts(finish as Finish);
      mesh.receiveShadow = true;
      mesh.name = finish;
      group.add(mesh);
    }
    for (const [tag, list] of this.tagged) {
      const byFinish = new Map<Finish, THREE.BufferGeometry[]>();
      for (const { geo, finish } of list) {
        let arr = byFinish.get(finish);
        if (!arr) byFinish.set(finish, (arr = []));
        arr.push(geo);
      }
      for (const [finish, geos] of byFinish) {
        const merged = mergeGeometries(geos, false);
        geos.forEach((g) => g.dispose());
        if (!merged) continue;
        // tagged parts get their own material instance so they can animate
        const mat = finishMaterial(finish).clone();
        if (finish === 'glow') {
          mat.emissive = new THREE.Color('#ffd89a');
          mat.emissiveIntensity = 0;
        }
        const mesh = new THREE.Mesh(merged, mat);
        mesh.name = tag;
        mesh.userData.tag = tag;
        mesh.userData.glow = finish === 'glow';
        mesh.castShadow = casts(finish);
        mesh.receiveShadow = true;
        group.add(mesh);
      }
    }
    return group;
  }
}

/** Rounded rectangle shape helper. */
export function roundRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function heartShape(size: number): THREE.Shape {
  const s = new THREE.Shape();
  const k = size;
  s.moveTo(0, -0.55 * k);
  s.bezierCurveTo(-0.15 * k, -0.4 * k, -0.6 * k, -0.15 * k, -0.6 * k, 0.15 * k);
  s.bezierCurveTo(-0.6 * k, 0.45 * k, -0.25 * k, 0.6 * k, 0, 0.32 * k);
  s.bezierCurveTo(0.25 * k, 0.6 * k, 0.6 * k, 0.45 * k, 0.6 * k, 0.15 * k);
  s.bezierCurveTo(0.6 * k, -0.15 * k, 0.15 * k, -0.4 * k, 0, -0.55 * k);
  return s;
}

export function starShape(outer: number, inner: number, points = 5): THREE.Shape {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

/** Soft radial blob used as a contact shadow under objects. */
let blobTex: THREE.Texture | null = null;
export function contactShadowTexture(): THREE.Texture {
  if (blobTex) return blobTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grd.addColorStop(0, 'rgba(40,20,60,0.55)');
  grd.addColorStop(0.5, 'rgba(40,20,60,0.25)');
  grd.addColorStop(1, 'rgba(40,20,60,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  blobTex = new THREE.CanvasTexture(c);
  blobTex.colorSpace = THREE.SRGBColorSpace;
  return blobTex;
}

export function contactShadow(w: number, d: number, opacity = 0.7): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: contactShadowTexture(), transparent: true, depthWrite: false, opacity }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.004;
  m.renderOrder = 1;
  m.name = 'contactShadow';
  return m;
}

export function disposeObject(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (mat) {
      const list = Array.isArray(mat) ? mat : [mat];
      for (const mm of list) {
        // never dispose shared cached materials
        if (isShared(mm)) continue;
        (mm as any).map?.dispose?.();
        mm.dispose();
      }
    }
  });
}
