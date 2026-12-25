/**
 * Special editions: every model of the library can also be made of gold, of
 * crystal, of chocolate … A kind is then written as `piano~gold`. The shape is
 * the same; every corner gets a colour from the material, by how light it was.
 */
import * as THREE from 'three';
import { finishMaterial, isShared, type Finish } from '../../../three/builder';

export type Edition = 'gold' | 'rose' | 'crystal' | 'night' | 'rainbow' | 'jade' | 'choco' | 'sakura' | 'london';
interface Look {
  /** from the darkest part to the lightest */
  ramp: string[];
  finish: Finish;
}
export const EDITIONS: Record<Edition, Look> = {
  gold: { ramp: ['#a2660f', '#e6a32f', '#fad066', '#fff3c9'], finish: 'metal' },
  rose: { ramp: ['#7a3648', '#dc8a93', '#f8c1bf', '#fff2ec'], finish: 'metal' },
  crystal: { ramp: ['#2f62bd', '#6fb0f0', '#b9e4ff', '#ffffff'], finish: 'gloss' },
  night: { ramp: ['#120e38', '#352a88', '#7466dd', '#ffe7a4'], finish: 'gloss' },
  jade: { ramp: ['#0c4d3d', '#2f9c7d', '#8be2c2', '#f2fff9'], finish: 'gloss' },
  choco: { ramp: ['#341a12', '#6b3922', '#a5643b', '#ffedd4'], finish: 'satin' },
  sakura: { ramp: ['#8e2f57', '#ee86ae', '#ffc6da', '#fffafc'], finish: 'gloss' },
  london: { ramp: ['#0f2468', '#2747a8', '#d8182f', '#f05a55', '#fff6e8'], finish: 'gloss' },
  rainbow: { ramp: [], finish: 'gloss' },
};

/** `piano~gold` is a piano, in gold */
export function splitKind(kind: string): [base: string, edition: Edition | null] {
  const i = kind.indexOf('~');
  return i < 0 ? [kind, null] : [kind.slice(0, i), kind.slice(i + 1) as Edition];
}

/** what a material becomes: glass stays glass, a light stays a light */
const KEEPS = new Set(['glass', 'glow']);

export function gild(g: THREE.Group, edition: Edition) {
  const { ramp, finish } = EDITIONS[edition];
  const stops = ramp.map((c) => new THREE.Color(c));
  const meshes: THREE.Mesh[] = [];
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m.geometry.getAttribute('color') && !m.userData.glow && m.name !== 'art' && m.name !== 'screen') meshes.push(m);
  });
  const light = (c: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number) => Math.sqrt(0.24 * c.getX(i) + 0.68 * c.getY(i) + 0.08 * c.getZ(i));
  let lo = 1;
  let hi = 0;
  for (const m of meshes) {
    const c = m.geometry.getAttribute('color');
    for (let i = 0; i < c.count; i += 3) {
      const l = light(c, i);
      lo = Math.min(lo, l);
      hi = Math.max(hi, l);
    }
  }
  const box = new THREE.Box3().setFromObject(g);
  const high = Math.max(0.01, box.max.y - box.min.y);
  const wide = Math.max(0.01, box.max.x - box.min.x);
  const out = new THREE.Color();
  for (const m of meshes) {
    const c = m.geometry.getAttribute('color');
    const p = m.geometry.getAttribute('position');
    for (let i = 0; i < c.count; i++) {
      // one plain colour stays plain; a model with much contrast uses all of it
      const l = light(c, i);
      let k = Math.min(1, Math.max(0, 0.35 * l + 0.65 * ((l - lo) / Math.max(0.25, hi - lo))));
      // dark wood in gold is still gold; only eyes and ink stay dark
      if (finish === 'metal' && l > 0.24) k = 0.3 + 0.7 * k;
      if (edition === 'rainbow') {
        const u = (p.getY(i) - box.min.y) / high + (0.3 * (p.getX(i) - box.min.x)) / wide;
        out.setHSL((0.93 + u * 0.72) % 1, 0.92, l < 0.22 ? 0.16 : 0.5 + 0.24 * k);
      } else {
        const x = k * (stops.length - 1);
        const n = Math.min(stops.length - 2, Math.floor(x));
        out.copy(stops[n]).lerp(stops[n + 1], x - n);
      }
      c.setXYZ(i, out.r, out.g, out.b);
    }
    c.needsUpdate = true;
    if (!KEEPS.has(m.name) && isShared(m.material as THREE.Material)) m.material = finishMaterial(finish);
  }
}
