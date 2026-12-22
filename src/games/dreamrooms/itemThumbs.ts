/** Little studio renders of single items for the unpacking tray. */
import * as THREE from 'three';
import { useEffect, useState } from 'react';
import { snapshot, dreamyLights } from '../../three/stage';
import { useEnv } from '../../three/env';
import { itemKey, ItemFactory } from './items';
import { paintingTexture } from './textures';
import type { PostCtx } from './itemTypes';

const cache = new Map<string, string>();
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
  const key = `${itemKey(kind, v)}|${size}`;
  const hit = cache.get(key);
  if (hit) return hit;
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
  cache.set(key, url);
  return url;
}

const queue: { key: string; run: () => void; alive: () => boolean }[] = [];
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

export function useItemThumb(kind: string, v: number | string | undefined): string | null {
  const key = `${itemKey(kind, v)}|160`;
  const [url, setUrl] = useState<string | null>(() => cache.get(key) ?? null);
  useEffect(() => {
    const hit = cache.get(key);
    if (hit) {
      setUrl(hit);
      return;
    }
    let alive = true;
    queue.push({ key, alive: () => alive, run: () => setUrl(itemThumb(kind, v)) });
    pump();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return url;
}

/** Warm the cache for a list of items (spread over frames). */
export function preloadThumbs(list: { kind: string; v?: number | string }[]) {
  for (const it of list) {
    const key = `${itemKey(it.kind, it.v)}|160`;
    if (cache.has(key)) continue;
    queue.push({ key, alive: () => true, run: () => void itemThumb(it.kind, it.v) });
  }
  pump();
}
