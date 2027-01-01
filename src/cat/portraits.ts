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
import { ACCESSORY_MAP, type AccessoryId } from '../config/cosmetics';
import { checkImage, getImage, putImage } from '../core/imageCache';
import { addJob } from '../core/idle';

/** eyes: his face from up close · tail: from the side, low down
 *  head: avatar framing · bust: closer, chest to ear tips (accessory tiles) · full: whole cat · loaf: lying down · sleep: eyes closed */
export type PortraitKind = 'head' | 'bust' | 'full' | 'loaf' | 'sleep' | 'eyes' | 'tail' | /** seen from behind */ 'away';
/** how to look at something he wears there */
export const KIND_OF = { head: 'bust', face: 'bust', neck: 'bust', back: 'full', paws: 'full', tail: 'tail' } as const;
/** crowns that need more air above them */
export const TALL: Partial<Record<CatLook['skin'], number>> = { finalBoss: 0.62, moonwing: 0.24, captainBlackpaw: 0.12, sundaeBest: 0.06, bigDudley: 0.4, palaceGuard: 0.16, gardenGnome: 0.1, herMeowjesty: 0.05, moonJelly: 0.05, phoenix: 0.04, royal: 0.24, celestial: 0.2, dreamCatcher: 0.2, dreamKeeper: 0.2, dreamLegend: 0.46 };
/** how much air a hat needs above the ears, compared with a normal one */
const AIR: Partial<Record<AccessoryId, number>> = { cactusHat: 2.1, littleUfo: 3.3, lavaLamp: 2.6, percyPigeon: 1.9, postOwl: 2.3, wizardHat: 3.3, partyHat: 1.5, jesterCap: 1.5, topDeck: 1.2, unicornHorn: 1.4 };

export function lookKey(look: CatLook) {
  const acc = look.accessories ?? {};
  // (only when there is something: the pictures that were made before keep their names)
  const more = [acc.back, acc.paws, acc.tail, acc.style].map((x) => x ?? '').join('|').replace(/\|+$/, '');
  return `${look.skin}|${acc.head ?? ''}|${acc.face ?? ''}|${acc.neck ?? ''}${more ? `|${more}` : ''}`;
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
  const turn = kind === 'tail' ? -0.85 : kind === 'away' ? Math.PI - 0.35 : 0;
  cat.root.rotation.y = turn;
  cat.lookAt(kind === 'tail' ? new THREE.Vector3(-3, 1.6, 5) : kind === 'away' ? new THREE.Vector3(3.2, 2.2, -5) : new THREE.Vector3(0.3, 1.6, 6));
  for (let i = 0; i < 40; i++) cat.update(1 / 30);
  cat.root.rotation.y = turn;
  // (the loaf portrait naps on the splash cloud, which draws its own soft contact shadow)
  ground.visible = kind === 'full' || kind === 'tail';

  const cam = new THREE.PerspectiveCamera(kind === 'head' || kind === 'bust' ? 26 : 30, 1, 0.1, 50);
  if (kind === 'head') {
    cam.position.set(0.55, 1.95, 5.2);
    cam.lookAt(0, 1.48, 0);
  } else if (kind === 'eyes') {
    cam.position.set(0.08, 1.62, 3.1);
    cam.lookAt(0, 1.53, 0);
  } else if (kind === 'tail') {
    cam.position.set(0.3, 1.62, 5.7);
    cam.lookAt(0.1, 1.06, 0);
  } else if (kind === 'bust') {
    // a hat or a crown needs a little more air above the ears
    const hat = look.accessories?.head ? (AIR[look.accessories.head] ?? 1) : 0;
    cam.position.set(0.45, 1.68 + hat * 0.14, 4.25 + hat * 0.62);
    cam.lookAt(0, 1.36 + hat * 0.16, 0);
  } else if (kind === 'loaf') {
    cam.position.set(0.4, 1.6, 5.6);
    cam.lookAt(0, 0.62, 0);
  } else if (kind === 'sleep') {
    cam.position.set(0.9, 1.5, 5.2);
    cam.lookAt(0, 0.6, 0);
  } else {
    const hat = look.accessories?.head ? (AIR[look.accessories.head] ?? 1) - 1 : 0;
    const more = Math.max(TALL[look.skin] ?? 0, hat * 0.21);
    cam.position.set(0.45, 1.68 + more * 1.2, 5.9 * (1 + more));
    cam.lookAt(0, 1.13 + more * 1.2, 0);
  }

  return snapshot(scene, cam, size, size);
}

/* ---------------- one thing by itself ---------------- */

/** only what is on this layer is drawn in a picture of a single accessory */
const ALONE = 1;
/** how a thing is turned towards you, where the front is not its best side */
const TURN: Partial<Record<AccessoryId, [yaw: number, pitch: number]>> = { explorerPack: [2.75, 0.16], midnightCape: [2.8, 0.1], balloonBunch: [0.2, 0.02], dragonWings: [0.12, 0.05], tailLight: [0.5, 0.2], snailShell: [1.85, 0.12], ukulele: [3.0, 0.05], tailRocket: [2.2, 0.2], bubbleGum: [0.5, 0.1], paperWings: [0.12, 0.05], hourglass: [0.2, 0.05], stormBrolly: [0.4, 0.3], bagpipes: [2.7, 0.08], magnifier: [0.15, 0.05], topDeck: [0.5, 0.3], timeForTea: [0.4, 0.26], twinBatons: [2.8, 0.14], widowHair: [0.45, 0.2], littleWidow: [0.25, 0.35], arrowNecklace: [0.1, 0.4], ironLegs: [2.75, 0.16], spiderDrone: [0.5, 0.25], spiderSense: [0.3, 0.12], spideyMask: [0.35, 0.08] };

const itemKey = (id: AccessoryId, size: number) => `acc|${id}|${size}`;

/** An accessory without the cat: the same model, taken off. */
export function accessoryPicture(id: AccessoryId, size = 256): string {
  const key = itemKey(id, size);
  const hit = getImage(key);
  if (hit) return hit;
  const { scene, cat, ground } = studio('high', { skin: 'original' });
  // whatever was not there before he put it on is the thing itself
  const bare = new Set<THREE.Object3D>();
  cat.root.traverse((o) => bare.add(o));
  cat.setLook({ skin: 'original', accessories: { [ACCESSORY_MAP[id].slot]: id } });
  cat.setPose('sit', 0);
  cat.lookAt(new THREE.Vector3(0, 1.5, 9));
  for (let i = 0; i < 40; i++) cat.update(1 / 30);
  ground.visible = false;
  scene.updateMatrixWorld(true);
  const all: THREE.Mesh[] = [];
  const big: THREE.Mesh[] = [];
  const ball = new THREE.Sphere();
  cat.root.traverse((o) => {
    if (bare.has(o)) return;
    o.layers.enable(ALONE);
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.visible) return;
    all.push(m);
    m.geometry.computeBoundingSphere();
    // (petals and bubbles that float around do not decide how big the picture is)
    if (ball.copy(m.geometry.boundingSphere!).applyMatrix4(m.matrixWorld).radius > 0.07) big.push(m);
  });
  scene.traverse((o) => (o as THREE.Light).isLight && o.layers.enable(ALONE));
  const [yaw, pitch] = TURN[id] ?? [0.32, 0.16];
  const cam = new THREE.PerspectiveCamera(20, 1, 0.1, 60);
  cam.layers.set(ALONE);
  const mid = new THREE.Vector3(0, 1.3, 0);
  const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  cam.position.copy(mid).addScaledVector(dir, 10);
  cam.lookAt(mid);
  cam.updateMatrixWorld(true);
  // what the camera sees of it, corner by corner: the picture fits around that
  const seen = new THREE.Box3();
  const p = new THREE.Vector3();
  const toCam = new THREE.Matrix4();
  for (const m of big.length ? big : all) {
    toCam.multiplyMatrices(cam.matrixWorldInverse, m.matrixWorld);
    const at = m.geometry.getAttribute('position');
    for (let i = 0; i < at.count; i += 2) seen.expandByPoint(p.fromBufferAttribute(at, i).applyMatrix4(toCam));
  }
  const half = Math.max(0.05, seen.max.x - seen.min.x, seen.max.y - seen.min.y) / 2;
  mid.copy(seen.getCenter(p)).applyMatrix4(cam.matrixWorld);
  cam.position.copy(mid).addScaledVector(dir, (half * 1.12) / Math.tan((10 * Math.PI) / 180) + (seen.max.z - seen.min.z) / 4);
  const url = snapshot(scene, cam, size, size);
  putImage(key, url);
  return url;
}

/** React hook: portrait URL for a look (generated after first paint). */
export function usePortrait(look: CatLook, kind: PortraitKind = 'head', size = 256, first = false): string | null {
  return usePicture(portraitKey(look, kind, size), () => catPortrait(look, kind, size), first);
}
/** the same for one accessory by itself */
export function useAccessoryPicture(id: AccessoryId, first = false): string | null {
  return usePicture(itemKey(id, 256), () => accessoryPicture(id), first);
}

export function usePicture(key: string, make: () => string, first: boolean): string | null {
  const [url, setUrl] = useState<string | null>(() => getImage(key) ?? null);
  useEffect(() => {
    let alive = true;
    // spread out, so a list full of new looks never causes a long stall
    const draw = () =>
      addJob(
        () => setUrl(make()),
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
