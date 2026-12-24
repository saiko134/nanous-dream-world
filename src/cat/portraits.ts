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
import { checkImage, getImage, putImage } from '../core/imageCache';
import { addJob } from '../core/idle';

/** head: avatar framing · bust: closer, chest to ear tips (accessory tiles) · full: whole cat · loaf: lying down · sleep: eyes closed */
export type PortraitKind = 'head' | 'bust' | 'full' | 'loaf' | 'sleep';
/** crowns that need more air above them */
export const TALL: Partial<Record<CatLook['skin'], number>> = { finalBoss: 0.62, moonwing: 0.24, captainBlackpaw: 0.12, sundaeBest: 0.06 };

export function lookKey(look: CatLook) {
  const acc = look.accessories ?? {};
  return `${look.skin}|${acc.head ?? ''}|${acc.face ?? ''}|${acc.neck ?? ''}`;
}

const portraitKey = (look: CatLook, kind: PortraitKind, size: number) => `cat|${lookKey(look)}|${kind}|${size}`;

/**
 * The little photo studio: the same cat changes clothes for picture after
 * picture. Building a new cat for every one took most of the time.
 */
interface Studio {
  scene: THREE.Scene;
  cat: Cat;
  ground: THREE.Mesh;
}
const studios: Partial<Record<'low' | 'high', Studio>> = {};
let closing: ReturnType<typeof setTimeout> | undefined;

function studio(lod: 'low' | 'high', look: CatLook): Studio {
  clearTimeout(closing);
  // nobody asked for a picture in a while: give the memory back
  closing = setTimeout(() => {
    for (const k of ['low', 'high'] as const) {
      const s = studios[k];
      if (!s) continue;
      s.cat.dispose();
      s.ground.geometry.dispose();
      (s.ground.material as THREE.Material).dispose();
      delete studios[k];
    }
  }, 12_000);
  const known = studios[lod];
  if (known) {
    known.cat.setLook(look);
    return known;
  }
  const scene = new THREE.Scene();
  useEnv(scene, 0.5);
  scene.add(dreamyLights({ shadow: true, area: 3, shadowSize: 512 }).group);
  const cat = new Cat(look, { lod });
  cat.idle = false;
  cat.fx.voice = false;
  scene.add(cat.root);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(1.4, 40), new THREE.ShadowMaterial({ opacity: 0.22 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  return (studios[lod] = { scene, cat, ground });
}

export function catPortrait(look: CatLook, kind: PortraitKind = 'head', size = 256): string {
  const key = portraitKey(look, kind, size);
  const hit = getImage(key);
  if (hit) return hit;
  const url = drawPortrait(look, kind, size);
  putImage(key, url);
  return url;
}

/** Always a new picture, as sharp as you ask for. */
export function drawPortrait(look: CatLook, kind: PortraitKind, size: number): string {
  const { scene, cat, ground } = studio(size <= 128 ? 'low' : 'high', look);
  const pose: CatPose = kind === 'loaf' || kind === 'sleep' ? kind : 'sit';
  cat.setPose(pose, 0);
  cat.lookAt(new THREE.Vector3(0.3, 1.6, 6));
  for (let i = 0; i < 40; i++) cat.update(1 / 30);
  // (the loaf portrait naps on the splash cloud, which draws its own soft contact shadow)
  ground.visible = kind === 'full';

  const cam = new THREE.PerspectiveCamera(kind === 'head' || kind === 'bust' ? 26 : 30, 1, 0.1, 50);
  if (kind === 'head') {
    cam.position.set(0.55, 1.95, 5.2);
    cam.lookAt(0, 1.48, 0);
  } else if (kind === 'bust') {
    // a hat or a crown needs a little more air above the ears
    const hat = look.accessories?.head ? 1 : 0;
    cam.position.set(0.45, 1.68 + hat * 0.14, 4.25 + hat * 0.62);
    cam.lookAt(0, 1.36 + hat * 0.16, 0);
  } else if (kind === 'loaf') {
    cam.position.set(0.4, 1.6, 5.6);
    cam.lookAt(0, 0.62, 0);
  } else if (kind === 'sleep') {
    cam.position.set(0.9, 1.5, 5.2);
    cam.lookAt(0, 0.6, 0);
  } else {
    const more = TALL[look.skin] ?? 0;
    cam.position.set(0.45, 1.68 + more * 1.2, 5.9 * (1 + more));
    cam.lookAt(0, 1.13 + more * 1.2, 0);
  }

  return snapshot(scene, cam, size, size);
}

/** React hook: portrait URL for a look (generated after first paint). */
export function usePortrait(look: CatLook, kind: PortraitKind = 'head', size = 256, first = false): string | null {
  const key = portraitKey(look, kind, size);
  const [url, setUrl] = useState<string | null>(() => getImage(key) ?? null);
  useEffect(() => {
    let alive = true;
    // spread out, so a list full of new looks never causes a long stall
    const draw = () =>
      addJob(
        () => setUrl(catPortrait(look, kind, size)),
        () => alive,
        first,
      );
    const hit = getImage(key);
    if (hit) {
      setUrl(hit);
      checkImage(hit, key, draw);
    } else draw();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return url;
}

/** his head in just this outfit, if that picture is ready; nothing is drawn for it */
export const headOf = (skin: CatLook['skin']): string | null => getImage(portraitKey({ skin }, 'head', 160)) ?? null;
