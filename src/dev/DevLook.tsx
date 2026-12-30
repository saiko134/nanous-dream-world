/**
 * Development tool: one look from every side at once, to judge an outfit.
 *   #/dev/look?skin=drDuddley&head=ironCrown&face=…&neck=…&views=front,side&pose=sit&size=640&wait=2 (seconds later)
 */
import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { Cat, type CatAction, type CatLook, type CatPose } from '../cat/CatRig';
import { dreamyLights, snapshot } from '../three/stage';
import { useEnv } from '../three/env';

/** angle around the cat, camera height, distance, point it looks at, lens */
const VIEWS: Record<string, [number, number, number, number, number]> = {
  front: [0.08, 1.7, 5.9, 1.02, 30],
  three: [0.65, 1.9, 5.9, 1.02, 30],
  side: [1.57, 1.6, 5.9, 1.02, 30],
  back: [2.7, 2.1, 5.9, 1.02, 30],
  full: [0.08, 1.9, 7.4, 1.42, 30],
  full3: [0.65, 2.1, 7.4, 1.42, 30],
  hat: [0.25, 2.6, 4.2, 2.1, 24],
  ear: [1.25, 2.3, 3.6, 1.95, 24],
  face: [0.0, 1.62, 3.6, 1.5, 24],
  face3: [0.6, 1.75, 3.6, 1.5, 24],
  faceL: [-0.7, 1.75, 3.6, 1.5, 24],
  top: [0.3, 3.6, 4.6, 1.2, 30],
  body: [0.12, 1.2, 3.4, 0.62, 26],
};

export function shoot(look: CatLook, view: string, pose: CatPose, size: number, action?: CatAction, at = 0.4, wait = 0) {
  const scene = new THREE.Scene();
  useEnv(scene, 0.5);
  scene.add(dreamyLights({ area: 3, shadowSize: 1024 }).group);
  const cat = new Cat(look);
  cat.idle = false;
  cat.fx.voice = false;
  cat.setPose(pose, 0);
  cat.lookAt(new THREE.Vector3(0.3, 1.6, 6));
  for (let i = 0; i < 50 + wait * 30; i++) cat.update(1 / 30);
  if (action) {
    cat.play(action);
    for (let i = 0; i < at * 60; i++) cat.update(1 / 60);
  }
  scene.add(cat.root);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(1.6, 40), new THREE.ShadowMaterial({ opacity: 0.25 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const [a, h, d, y, fov] = VIEWS[view] ?? VIEWS.front;
  const cam = new THREE.PerspectiveCamera(fov, 1, 0.1, 50);
  cam.position.set(Math.sin(a) * d, h, Math.cos(a) * d);
  cam.lookAt(0, y, 0);
  const url = snapshot(scene, cam, size, size);
  cat.dispose();
  return url;
}

export function DevLook({ route }: { route: string }) {
  const q = new URLSearchParams(route.split('?')[1] ?? '');
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const g = (k: string) => q.get(k) ?? undefined;
    const size = Number(g('size') ?? 640);
    const looks = (g('skin') ?? 'original').split(',');
    const views = (g('views') ?? 'front,three,side,back,face,face3').split(',');
    const heads = (g('head') ?? '').split(',');
    const out: string[] = [];
    for (const skin of looks)
      for (const head of heads)
        for (const v of views)
          out.push(
            shoot(
              { skin, accessories: { head: head || undefined, face: g('face'), neck: g('neck'), back: g('back'), paws: g('paws'), tail: g('tail') } } as CatLook,
              v,
              (g('pose') ?? 'sit') as CatPose,
              size,
              g('action') as CatAction,
              Number(g('at') ?? 0.4),
              Number(g('wait') ?? 0),
            ),
          );
    setUrls(out);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);
  const cols = Number(q.get('cols') ?? 3);
  return (
    <div
      className="dev-look"
      style={{
        position: 'fixed',
        inset: 0,
        overflow: 'auto',
        background: q.get('bg') ?? 'linear-gradient(#b9a2ee, #6d58b8)',
        display: 'grid',
        gridTemplateColumns: `repeat(${cols}, 1fr)`,
        alignContent: 'start',
      }}
    >
      {urls.map((u, i) => (
        <img key={i} src={u} alt="" style={{ width: '100%' }} />
      ))}
    </div>
  );
}
