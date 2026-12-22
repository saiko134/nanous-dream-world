/**
 * Still renders of the cat in any look, cached as data URLs. Used for the
 * profile avatar, leaderboard rows, podium, shop cards and locker tiles —
 * so the equipped skin appears everywhere, rendered from the same 3D model.
 */
import * as THREE from 'three';
import { Cat, type CatLook, type CatPose } from './CatRig';
import { dreamyLights, snapshot } from '../three/stage';
import { useEnv } from '../three/env';
import { useEffect, useState } from 'react';

/** head: avatar framing · bust: closer, chest to ear tips (accessory tiles) · full: whole cat */
export type PortraitKind = 'head' | 'bust' | 'full' | 'silhouette' | 'loaf';

const cache = new Map<string, string>();

export function lookKey(look: CatLook) {
  const acc = look.accessories ?? {};
  return `${look.skin}|${acc.head ?? ''}|${acc.face ?? ''}|${acc.neck ?? ''}`;
}

export function catPortrait(look: CatLook, kind: PortraitKind = 'head', size = 256): string {
  const key = `${lookKey(look)}|${kind}|${size}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const scene = new THREE.Scene();
  useEnv(scene, 0.5);
  const lights = dreamyLights({ shadow: kind !== 'silhouette', area: 3, shadowSize: 512 });
  scene.add(lights.group);
  const cat = new Cat(look, { lod: size <= 128 ? 'low' : 'high' });
  cat.idle = false;
  cat.fx.voice = false;
  const pose: CatPose = kind === 'loaf' ? 'loaf' : 'sit';
  cat.setPose(pose, 0);
  cat.lookAt(new THREE.Vector3(0.3, 1.6, 6));
  for (let i = 0; i < 40; i++) cat.update(1 / 30);
  scene.add(cat.root);

  // (the loaf portrait naps on the splash cloud, which draws its own soft contact shadow)
  if (kind === 'full') {
    const ground = new THREE.Mesh(new THREE.CircleGeometry(1.4, 40), new THREE.ShadowMaterial({ opacity: 0.22 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
  }

  const cam = new THREE.PerspectiveCamera(kind === 'head' || kind === 'bust' ? 26 : 30, 1, 0.1, 50);
  if (kind === 'head') {
    cam.position.set(0.55, 1.95, 5.2);
    cam.lookAt(0, 1.48, 0);
  } else if (kind === 'bust') {
    cam.position.set(0.45, 1.68, 4.25);
    cam.lookAt(0, 1.36, 0);
  } else if (kind === 'loaf') {
    cam.position.set(0.4, 1.6, 5.6);
    cam.lookAt(0, 0.62, 0);
  } else {
    cam.position.set(0.45, 1.6, 5.9);
    cam.lookAt(0, 1.02, 0);
  }

  if (kind === 'silhouette') {
    const sil = new THREE.MeshBasicMaterial({ color: '#170d33' });
    cat.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) m.material = sil;
      if ((o as THREE.Sprite).isSprite) o.visible = false;
    });
  }

  const url = snapshot(scene, cam, size, size);
  cat.dispose();
  cache.set(key, url);
  return url;
}

/* Portrait jobs are spread over frames (one render per frame) so a list
   full of new looks never causes a long stall. */
type Job = { key: string; run: () => void; alive: () => boolean };
const queue: Job[] = [];
let pumping = false;
function pump() {
  if (pumping) return;
  pumping = true;
  const step = () => {
    let job = queue.shift();
    while (job && !job.alive()) job = queue.shift();
    if (job) job.run();
    if (queue.length) requestAnimationFrame(step);
    else pumping = false;
  };
  requestAnimationFrame(step);
}

export function cachedPortrait(look: CatLook, kind: PortraitKind = 'head', size = 256): string | null {
  return cache.get(`${lookKey(look)}|${kind}|${size}`) ?? null;
}

/** React hook: portrait URL for a look (generated after first paint). */
export function usePortrait(look: CatLook, kind: PortraitKind = 'head', size = 256): string | null {
  const key = `${lookKey(look)}|${kind}|${size}`;
  const [url, setUrl] = useState<string | null>(() => cache.get(key) ?? null);
  useEffect(() => {
    const hit = cache.get(key);
    if (hit) {
      setUrl(hit);
      return;
    }
    let alive = true;
    queue.push({
      key,
      alive: () => alive,
      run: () => setUrl(catPortrait(look, kind, size)),
    });
    pump();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return url;
}
