/** Little studio pictures of single items (made once, by scripts/bake-pics.mjs). */
import * as THREE from 'three';
import { snapshot, dreamyLights } from '../../three/stage';
import { useEnv } from '../../three/env';
import { ItemFactory } from './items';
import { paintingTexture } from './textures';
import type { PostCtx } from './itemTypes';

let studio: { scene: THREE.Scene; cam: THREE.PerspectiveCamera } | null = null;
const ctx: PostCtx = { color: '#fff', art: (seed) => paintingTexture(seed + 1) };
const factory = new ItemFactory(ctx);
const DIR = new THREE.Vector3(1, 0.75, 1.15).normalize();

function getStudio() {
  if (studio) return studio;
  const scene = new THREE.Scene();
  useEnv(scene, 0.55);
  const l = dreamyLights({ shadow: false });
  scene.add(l.group);
  const cam = new THREE.PerspectiveCamera(24, 1, 0.05, 60);
  studio = { scene, cam };
  return studio;
}

export function itemThumb(kind: string, v: number | string | undefined, size = 160): string {
  const { scene, cam } = getStudio();
  const obj = factory.make(kind, v);
  scene.add(obj);
  obj.rotation.y = 0;
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const dist = sphere.radius / Math.sin(THREE.MathUtils.degToRad(cam.fov / 2)) * 0.92;
  cam.position.copy(sphere.center).addScaledVector(DIR, dist);
  cam.lookAt(sphere.center);
  cam.near = Math.max(0.01, dist - sphere.radius * 2);
  cam.far = dist + sphere.radius * 2;
  cam.updateProjectionMatrix();
  const url = snapshot(scene, cam, size, size, 'image/png');
  scene.remove(obj);
  return url;
}
