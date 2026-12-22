/** Per-renderer soft studio environment map (gives gold, gems and gloss real reflections). */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const envs = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();

export function envFor(renderer: THREE.WebGLRenderer): THREE.Texture {
  let t = envs.get(renderer);
  if (t) return t;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  t = pmrem.fromScene(room, 0.04).texture;
  pmrem.dispose();
  envs.set(renderer, t);
  return t;
}

/** Mark a scene so the stage/snapshot renderer gives it an environment. */
export function useEnv(scene: THREE.Scene, intensity = 0.55) {
  scene.userData.env = intensity;
}

export function applyEnv(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  const k = scene.userData.env;
  if (typeof k !== 'number') return;
  if (!scene.environment) scene.environment = envFor(renderer);
  (scene as any).environmentIntensity = k;
}
