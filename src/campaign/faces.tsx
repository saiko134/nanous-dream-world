/** Small portraits of everybody in the story, for the logbook and the menu: drawn once, from the same models. */
import * as THREE from 'three';
import { usePicture } from '../cat/portraits';
import { useEnv } from '../three/env';
import { disposeObject } from '../three/builder';
import { dreamyLights, snapshot } from '../three/stage';
import { actor, type Who } from './actors';

/** where the camera looks, and how much of it you see: [x, y, half of the height, from aside] */
const VIEW: Partial<Record<Who, [number, number, number, number]>> = {
  ambrose: [0, 3.86, 1.02, 0.25],
  kapitein: [1.25, 1.3, 1.25, 0.8],
  bobijn: [0, 0.62, 0.86, 0.15],
};

export function facePicture(who: Who, size = 192): string {
  const scene = new THREE.Scene();
  useEnv(scene, 0.5);
  scene.add(dreamyLights({ shadow: false }).group);
  const a = actor(who, true);
  scene.add(a.root);
  a.look(new THREE.Vector3(0.6, a.tall * 0.8, 6));
  for (let i = 0; i < 40; i++) a.update(1 / 30, i / 30);
  scene.updateMatrixWorld(true);
  let [x, y, half, yaw] = VIEW[who] ?? [0, a.tall * 0.72, 0.8, 0.14];
  if (a.cat) {
    // from his chin to the tips of his ears
    const box = new THREE.Box3().setFromObject(a.cat.head);
    const at = box.getCenter(new THREE.Vector3());
    [x, y, half] = [at.x, at.y, (box.max.y - box.min.y) * 0.56];
  }
  const cam = new THREE.PerspectiveCamera(22, 1, 0.1, 60);
  const dist = half / Math.tan((11 * Math.PI) / 180);
  cam.position.set(x + Math.sin(yaw) * dist, y + dist * 0.08, Math.cos(yaw) * dist);
  cam.lookAt(x, y, 0);
  const url = snapshot(scene, cam, size, size);
  a.dispose();
  disposeObject(a.root);
  return url;
}
export function Face({ who, size = 48, className }: { who: Who; size?: number; className?: string }) {
  const url = usePicture(`story|${who}`, () => facePicture(who), false);
  return url ? <img src={url} width={size} height={size} className={className} alt="" draggable={false} /> : null;
}
