/** Models for the painting: anything from the furniture library, and Dudley himself, seen from any side on a transparent ground. */
import * as THREE from 'three';
import { Cat, type CatPose } from '../cat/CatRig';
import { ItemFactory } from '../games/dreamrooms/items';
import { paintingTexture } from '../games/dreamrooms/textures';
import { useEnv } from '../three/env';
import { dreamyLights, snapshot } from '../three/stage';

/** a cut-out picture; `foot` is where it touches the ground, as a part of its height */
export interface Sprite {
  img: HTMLCanvasElement;
  w: number;
  h: number;
}
const factory = new ItemFactory({ color: '#fff', art: (seed) => paintingTexture(seed + 1) });
const rad = THREE.MathUtils.degToRad;

export async function photo(o: THREE.Object3D, yaw: number, pitch: number, px: number, light: string): Promise<Sprite> {
  const scene = new THREE.Scene();
  useEnv(scene, 0.5);
  const rig = dreamyLights({ shadow: true, area: 4, shadowSize: 2048, keyIntensity: 2.5 });
  // the light in the painting comes from the upper left, for everything
  rig.key.color.set(light);
  scene.add(rig.group);
  scene.add(o);
  o.updateMatrixWorld(true);
  const ball = new THREE.Box3().setFromObject(o).getBoundingSphere(new THREE.Sphere());
  const cam = new THREE.PerspectiveCamera(16, 1, 0.05, 200);
  const d = (ball.radius / Math.sin(rad(8))) * 1.02;
  const dir = new THREE.Vector3(Math.sin(rad(yaw)) * Math.cos(rad(pitch)), Math.sin(rad(pitch)), Math.cos(rad(yaw)) * Math.cos(rad(pitch)));
  cam.position.copy(ball.center).addScaledVector(dir, d);
  cam.lookAt(ball.center);
  cam.near = Math.max(0.02, d - ball.radius * 2);
  cam.far = d + ball.radius * 2;
  const r = ball.radius;
  rig.key.position.copy(ball.center).addScaledVector(new THREE.Vector3(Math.sin(rad(yaw - 48)) * 0.8, 1.15, Math.cos(rad(yaw - 48)) * 0.8), r * 5);
  rig.key.target.position.copy(ball.center);
  const sc = rig.key.shadow.camera as THREE.OrthographicCamera;
  sc.left = sc.bottom = -r * 1.2;
  sc.right = sc.top = r * 1.2;
  sc.near = r;
  sc.far = r * 12;
  const im = new Image();
  im.src = snapshot(scene, cam, px, px);
  await im.decode();
  scene.remove(o);
  return trim(im, px);
}

/** cuts away the empty edges */
function trim(im: HTMLImageElement, px: number): Sprite {
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, px, px).data;
  let [x0, y0, x1, y1] = [px, px, 0, 0];
  for (let y = 0; y < px; y++)
    for (let x = 0; x < px; x++)
      if (d[(y * px + x) * 4 + 3] > 20) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  const w = Math.max(1, x1 - x0 + 1);
  const h = Math.max(1, y1 - y0 + 1);
  const img = document.createElement('canvas');
  img.width = w;
  img.height = h;
  img.getContext('2d')!.drawImage(c, x0, y0, w, h, 0, 0, w, h);
  return { img, w, h };
}

const seen = new Map<string, Promise<Sprite>>();
export function thing(kind: string, v: number, yaw: number, pitch: number, px: number, light = '#fff0dc') {
  const key = [kind, v, yaw, pitch, px, light].join();
  let s = seen.get(key);
  if (!s) seen.set(key, (s = photo(factory.make(kind, v), yaw, pitch, Math.min(1400, Math.round(px)), light)));
  return s;
}
export async function dudley(pose: CatPose, yaw: number, pitch: number, px: number, light: string) {
  const cat = new Cat({ skin: 'original' });
  cat.idle = false;
  cat.fx.voice = false;
  cat.setPose(pose, 0);
  for (let i = 0; i < 90; i++) cat.update(1 / 30);
  // little things in the air around him (his zzz) do not belong in the cut-out
  cat.root.traverse((o) => {
    if ((o as THREE.Points).isPoints || (o as THREE.Sprite).isSprite) o.visible = false;
  });
  const s = await photo(cat.root, yaw, pitch, px, light);
  cat.dispose();
  return s;
}
