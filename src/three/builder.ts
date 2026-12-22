/**
 * ModelBuilder — composes stylised 3D models from soft primitives and merges
 * them into a handful of vertex-coloured meshes (one per material finish).
 * This keeps every furniture object to 1–4 draw calls, which matters with up
 * to 100 objects in a room on a phone GPU.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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

const finishProps: Record<Finish, Partial<THREE.MeshStandardMaterialParameters>> = {
  matte: { roughness: 0.86, metalness: 0 },
  fabric: { roughness: 0.95, metalness: 0 },
  satin: { roughness: 0.55, metalness: 0 },
  gloss: { roughness: 0.22, metalness: 0 },
  metal: { roughness: 0.32, metalness: 0.85 },
  glass: { roughness: 0.08, metalness: 0, transparent: true, opacity: 0.45 },
  glow: { roughness: 0.6, metalness: 0 },
};

const materialCache = new Map<string, THREE.Material>();

/** Shared vertex-coloured material per finish (adds a soft dreamy rim light). */
export function finishMaterial(finish: Finish, emissive = 0): THREE.Material {
  const key = finish + ':' + emissive;
  let m = materialCache.get(key);
  if (m) return m;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, ...finishProps[finish] });
  if (finish === 'glow') {
    mat.emissive = new THREE.Color(0xffffff);
    mat.emissiveIntensity = emissive || 0.0;
  }
  addRim(mat, finish === 'glass' ? 0 : 0.18);
  if (finish === 'glass') {
    mat.depthWrite = false;
  }
  materialCache.set(key, mat);
  return mat;
}

/** Inject a subtle fresnel rim so forms read beautifully against dreamy backgrounds. */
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

export class ModelBuilder {
  private parts = new Map<string, THREE.BufferGeometry[]>();
  private tagged = new Map<string, { geo: THREE.BufferGeometry; finish: Finish }[]>();

  add(geo: THREE.BufferGeometry, o: PartOpts = {}): this {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (geo.index) geo.dispose();
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0));
    m.compose(new THREE.Vector3(o.x ?? 0, o.y ?? 0, o.z ?? 0), q, new THREE.Vector3(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1));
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
    // strip uvs so geometries merge cleanly
    if (g.getAttribute('uv')) g.deleteAttribute('uv');
    if (g.getAttribute('uv1')) g.deleteAttribute('uv1');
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
    const geo = r > 0.002 ? new RoundedBoxGeometry(w, h, d, o.seg ?? 2, r) : new THREE.BoxGeometry(w, h, d);
    return this.add(geo, o);
  }

  cyl(rt: number, rb: number, h: number, o: PartOpts & { seg?: number; open?: boolean } = {}) {
    return this.add(new THREE.CylinderGeometry(rt, rb, h, o.seg ?? 20, 1, o.open ?? false), o);
  }

  sphere(r: number, o: PartOpts & { seg?: number; phi?: [number, number]; theta?: [number, number] } = {}) {
    const seg = o.seg ?? 18;
    return this.add(
      new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.7)), o.phi?.[0] ?? 0, o.phi?.[1] ?? Math.PI * 2, o.theta?.[0] ?? 0, o.theta?.[1] ?? Math.PI),
      o,
    );
  }

  cone(r: number, h: number, o: PartOpts & { seg?: number } = {}) {
    return this.add(new THREE.ConeGeometry(r, h, o.seg ?? 18), o);
  }

  torus(R: number, r: number, o: PartOpts & { seg?: number; arc?: number } = {}) {
    return this.add(new THREE.TorusGeometry(R, r, 10, o.seg ?? 28, o.arc ?? Math.PI * 2), o);
  }

  capsule(r: number, len: number, o: PartOpts = {}) {
    return this.add(new THREE.CapsuleGeometry(r, len, 6, 14), o);
  }

  /** Lathe from [radius, y] pairs. */
  lathe(profile: [number, number][], o: PartOpts & { seg?: number } = {}) {
    const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0001, r), y));
    return this.add(new THREE.LatheGeometry(pts, o.seg ?? 24), o);
  }

  /** Extruded 2D shape (drawn in XY, extruded along +Z by depth, centred). */
  shape(shape: THREE.Shape, depth: number, o: PartOpts & { bevel?: number; curveSeg?: number } = {}) {
    const bevel = o.bevel ?? Math.min(0.03, depth * 0.3);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
      curveSegments: o.curveSeg ?? 12,
    });
    geo.translate(0, 0, -depth / 2);
    return this.add(geo, o);
  }

  /** Thin tube along points. */
  tube(points: THREE.Vector3[], radius: number, o: PartOpts & { seg?: number; closed?: boolean } = {}) {
    const curve = new THREE.CatmullRomCurve3(points, o.closed ?? false);
    return this.add(new THREE.TubeGeometry(curve, o.seg ?? Math.max(8, points.length * 6), radius, 8, o.closed ?? false), o);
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
      mesh.castShadow = finish !== 'glass' && finish !== 'glow';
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
        const base = finishMaterial(finish) as THREE.MeshStandardMaterial;
        const mat = base.clone();
        mat.onBeforeCompile = base.onBeforeCompile;
        mat.customProgramCacheKey = base.customProgramCacheKey;
        if (finish === 'glow') {
          mat.emissive = new THREE.Color('#ffd89a');
          mat.emissiveIntensity = 0;
        }
        const mesh = new THREE.Mesh(merged, mat);
        mesh.name = tag;
        mesh.userData.tag = tag;
        mesh.userData.glow = finish === 'glow';
        mesh.castShadow = finish !== 'glass' && finish !== 'glow';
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
        if ([...materialCache.values()].includes(mm)) continue;
        (mm as any).map?.dispose?.();
        mm.dispose();
      }
    }
  });
}
