/** The paint everything is made of while you run. */
import * as THREE from 'three';
import { ModelBuilder } from '../../three/builder';
import { SetBuilder, type B } from '../kit';

/** without the light a place is blue and cold; the colour follows him and every lamp he lights */
/** how far the colour comes on the first island, before you run */
export const garden = { front: -40 };
export const light = { front: { value: -50 }, hero: { value: new THREE.Vector3() }, r: { value: 5 }, t: { value: 0 } };
function paint(rough: number, glow = false) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uFront: light.front, uHero: light.hero, uR: light.r, uT: light.t });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      vec4 atW = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        atW = instanceMatrix * atW;
      #endif
      vAt = (modelMatrix * atW).xyz;`,
    );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAt;\nuniform float uFront; uniform vec3 uHero; uniform float uR; uniform float uT;\nfloat warmth;\nfloat ring;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          float w = sin(vAt.y * 1.7 + uT * 2.0) * 0.5 + sin(vAt.z * 2.3 + vAt.x) * 0.4;
          float d1 = uFront - vAt.x + w;
          float d2 = uR - distance(vAt.xy, uHero.xy) + w * 0.5;
          warmth = max(smoothstep(-0.4, 1.8, d1), smoothstep(-0.3, 1.9, d2));
          ring = smoothstep(-0.6, 0.3, d1) * (1.0 - smoothstep(0.3, 2.0, d1));
          float g = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
          vec3 cold = mix(vec3(0.03, 0.035, 0.15), vec3(0.2, 0.25, 0.56), g);
          diffuseColor.rgb = mix(cold, diffuseColor.rgb, warmth);
        }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float rim = pow(clamp(1.0 - abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.6);
        totalEmissiveRadiance += mix(vec3(0.16, 0.2, 0.55), vec3(1.0, 0.62, 0.78), warmth) * rim * 0.3;
        totalEmissiveRadiance += vec3(1.0, 0.75, 0.35) * ring * 0.7;${glow ? '\n        totalEmissiveRadiance += diffuseColor.rgb * mix(0.15, 1.1, warmth);' : ''}`,
      );
  };
  m.customProgramCacheKey = () => 'run' + rough + glow;
  return m;
}
export const SOFT = paint(0.88);
const SHINE = paint(0.35);
const GLOW = paint(0.6, true);
export function build(make: (b: B) => void): THREE.Group {
  const b = new SetBuilder(true);
  make(b as ModelBuilder);
  const g = b.build('run');
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) m.material = m.name === 'glow' ? GLOW : m.name === 'gloss' || m.name === 'metal' ? SHINE : SOFT;
  });
  return g;
}

/** far away the colour is never gone */
export const FAR = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
export function plain(make: (b: B) => void) {
  const g = build(make);
  g.traverse((o) => (o as THREE.Mesh).isMesh && ((o as THREE.Mesh).material = FAR));
  return g;
}
