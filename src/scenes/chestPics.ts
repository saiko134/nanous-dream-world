/** Studio pictures of the chests, made once by scripts/bake-pics.mjs: chest|small, chest|small-open ... */
import * as THREE from 'three';
import type { ChestKind } from '../config/road';
import { useEnv } from '../three/env';
import { dreamyLights, snapshot } from '../three/stage';
import { buildChest } from './chest';

export function chestPic(name: string, size = 512): string {
  const [kind, open] = name.split('-') as [ChestKind, string | undefined];
  const scene = new THREE.Scene();
  useEnv(scene, 0.6);
  scene.add(dreamyLights({ shadow: false }).group);
  const m = buildChest(kind);
  m.setOpen(open ? 1 : 0);
  m.group.rotation.y = -0.42;
  scene.add(m.group);
  const cam = new THREE.PerspectiveCamera(22, 1, 0.1, 30);
  cam.position.set(0, 2.0, 5.6);
  cam.lookAt(0, open ? 0.78 : 0.62, 0);
  const url = snapshot(scene, cam, size, size, 'image/png');
  m.dispose();
  return url;
}
