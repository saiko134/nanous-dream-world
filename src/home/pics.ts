/** Studio pictures of food and furniture (scripts/bake-pics.mjs makes them once; here when one is missing). */
import * as THREE from 'three';
import { HOUSE_MAP } from '../config/furniture';
import type { FoodId } from '../config/home';
import { ItemFactory, itemDef } from '../games/dreamrooms/items';
import { floorTexture, paintingTexture, wallTexture } from '../games/dreamrooms/textures';
import { disposeObject } from '../three/builder';
import { useEnv } from '../three/env';
import { SoftMaterial } from '../three/softMaterial';
import { dreamyLights, snapshot } from '../three/stage';
import { FoodModel } from './food';
import { decorModel } from './rooms';

let studio: { scene: THREE.Scene; cam: THREE.PerspectiveCamera; factory: ItemFactory } | null = null;
function getStudio() {
  if (studio) return studio;
  const scene = new THREE.Scene();
  useEnv(scene, 0.55);
  scene.add(dreamyLights({ shadow: false }).group);
  return (studio = { scene, cam: new THREE.PerspectiveCamera(24, 1, 0.05, 80), factory: new ItemFactory({ color: '#fff', art: (seed) => paintingTexture(seed + 1) }) });
}

/** a sample of wallpaper or flooring, with a soft edge */
function sample(tex: THREE.Texture, floor: boolean): THREE.Group {
  const g = new THREE.Group();
  const t = tex.clone();
  t.needsUpdate = true;
  t.repeat.set(1.15, 1.15);
  const mat = new SoftMaterial({ map: t, rough: 0.85 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 8, 8), mat);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(2.02, 2.02, 0.16), new SoftMaterial({ color: '#fff6ee', rough: 0.8 }));
  slab.position.z = -0.085;
  g.add(m, slab);
  if (floor) g.rotation.x = -Math.PI / 2;
  const out = new THREE.Group();
  out.add(g);
  return out;
}

/** keys: food|fish · decor|kSide-stove · decor|chair|2 (in its third colour) */
export function homePic(key: string, size = 192): string {
  const { scene, cam, factory } = getStudio();
  const [type, id, v] = key.split('|');
  let obj: THREE.Object3D;
  let dir = new THREE.Vector3(1, 0.75, 1.15);
  let throwAway = true;
  let tight = 0.92;
  if (type === 'food') {
    obj = new FoodModel(id as FoodId).group;
    dir = new THREE.Vector3(0.05, 0.12, 1);
    tight = 0.86;
  } else {
    const d = HOUSE_MAP[id];
    if (d.wall) {
      obj = sample(wallTexture(...d.wall), false);
      dir = new THREE.Vector3(0.35, 0.15, 1);
      tight = 0.82;
    } else if (d.floor) {
      obj = sample(floorTexture(...d.floor), true);
      dir = new THREE.Vector3(0.4, 1.1, 1);
      tight = 0.82;
    } else {
      obj = decorModel(factory, d, v === undefined ? undefined : Number(v));
      obj.traverse((o) => {
        if (o.name === 'contactShadow') o.visible = false;
      });
      throwAway = !!(d.tub ?? d.bowls ?? d.fence ?? d.view);
      const mount = d.pieces ? itemDef(d.pieces[0][0]).mount : undefined;
      // what hangs on a wall is seen from the front, a rug from above
      if (mount === 'wall' || d.view) dir = new THREE.Vector3(0.45, 0.2, 1);
      else if (mount === 'flat') dir = new THREE.Vector3(0.3, 1.25, 1);
      else if (d.fence) dir = new THREE.Vector3(0.4, 0.3, 1);
    }
  }
  scene.add(obj);
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3();
  obj.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && o.visible) box.expandByObject(o);
  });
  const ball = box.getBoundingSphere(new THREE.Sphere());
  const dist = (ball.radius / Math.sin(THREE.MathUtils.degToRad(cam.fov / 2))) * tight;
  cam.position.copy(ball.center).addScaledVector(dir.normalize(), dist);
  cam.lookAt(ball.center);
  cam.near = Math.max(0.01, dist - ball.radius * 2);
  cam.far = dist + ball.radius * 2;
  const url = snapshot(scene, cam, size, size, 'image/png');
  scene.remove(obj);
  if (throwAway) disposeObject(obj);
  return url;
}
