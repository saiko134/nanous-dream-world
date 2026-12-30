/**
 * The photographer of Dream Wars. Normally all of this has been done ahead
 * (scripts/bake-pics.mjs); a phone only makes a picture itself when Dudley
 * wears a combination nobody photographed yet.
 */
import * as THREE from 'three';
import { Cat, type CatLook } from '../../cat/CatRig';
import { SKIN_MAP, type SkinId } from '../../config/cosmetics';
import { ModelBuilder, isShared } from '../../three/builder';
import { useEnv } from '../../three/env';
import { dreamyLights, snapshot } from '../../three/stage';
import { MODELS, planeHull, type Paint } from './models';
import { BOSS_MODELS } from './bosses/models';
import { PARTS, bossSheet } from './bosses/parts';
import { PLANE, SHEET, SHEET_W, SPRITE_NAMES, boxOf } from './sheet';
import type { BossKind } from './world';

const load = async (url: string) => {
  const im = new Image();
  im.src = url;
  await im.decode();
  return im;
};

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d')!;
  c.imageSmoothingQuality = 'high';
  return [cv, c];
}

function set(): THREE.Scene {
  const scene = new THREE.Scene();
  useEnv(scene, 0.5);
  const l = dreamyLights({ shadow: true, area: 2.4, shadowSize: 1024 });
  scene.add(l.group);
  return scene;
}
const lens = (x0: number, y0: number, x1: number, y1: number) => {
  const cam = new THREE.OrthographicCamera(x0, x1, y1, y0, 0.1, 40);
  cam.position.set(0, 0, 20);
  return cam;
};
const empty = (o: THREE.Object3D) =>
  o.traverse((q) => {
    const m = q as THREE.Mesh;
    if (!m.isMesh) return;
    m.geometry.dispose();
    if (!Array.isArray(m.material) && !isShared(m.material)) m.material.dispose();
  });

/** the whole sticker sheet */
export async function drawSheet(): Promise<HTMLCanvasElement> {
  const [cv, c] = canvas(SHEET_W, SHEET.height);
  const scene = set();
  for (const n of SPRITE_NAMES) {
    const { x0, y0, x1, y1 } = boxOf(n);
    const cell = SHEET.cells[n];
    const b = new ModelBuilder();
    MODELS[n](b);
    const g = b.build(n);
    // seen a little from above, like everything in the dream world
    g.rotation.x = 0.2;
    scene.add(g);
    const im = await load(snapshot(scene, lens(x0, y0, x1, y1), cell.w * 2, cell.h * 2));
    scene.remove(g);
    empty(g);
    // a soft dark edge keeps it readable in front of any sky
    c.save();
    c.beginPath();
    c.rect(cell.x, cell.y, cell.w, cell.h);
    c.clip();
    c.shadowColor = 'rgba(34, 12, 84, 0.6)';
    c.shadowBlur = 7;
    c.drawImage(im, cell.x, cell.y, cell.w, cell.h);
    c.restore();
  }
  return cv;
}

/** the parts of one boss: bigger and sharper than the rest, and he never leaves the picture */
export async function drawBoss(kind: BossKind): Promise<HTMLCanvasElement> {
  const sheet = bossSheet(kind);
  const [cv, c] = canvas(sheet.w, sheet.h);
  const scene = set();
  for (const [n, box] of Object.entries(PARTS[kind]) as [string, [number, number, number, number]][]) {
    const cell = sheet.cells[n];
    const b = new ModelBuilder();
    BOSS_MODELS[kind][n](b);
    const g = b.build(n);
    g.rotation.x = 0.14;
    scene.add(g);
    const im = await load(snapshot(scene, lens(...box), cell.w * 2, cell.h * 2));
    scene.remove(g);
    empty(g);
    c.save();
    c.beginPath();
    c.rect(cell.x, cell.y, cell.w, cell.h);
    c.clip();
    // the edge is a little darker than on the small ones: parts lie on top of each other
    c.shadowColor = 'rgba(26, 8, 66, 0.72)';
    c.shadowBlur = 8;
    c.drawImage(im, cell.x, cell.y, cell.w, cell.h);
    c.restore();
  }
  return cv;
}

/** the colours of the plane go with the outfit */
const PAINT: Record<SkinId, Paint> = {
  original: { main: '#8a6ae8', light: '#d6c4ff', trim: '#fff6ea', nose: '#ff7fae' },
  cozy: { main: '#f08fb6', light: '#ffdbe8', trim: '#fff6ea', nose: '#b77fe0' },
  dreamer: { main: '#5f7fe0', light: '#c4dcff', trim: '#fff0b0', nose: '#ffd45c' },
  strawberry: { main: '#e8405f', light: '#ff9fb0', trim: '#8fd46a', nose: '#5fb84a' },
  angel: { main: '#f3e6cf', light: '#ffffff', trim: '#f0c050', nose: '#f0c050' },
  royal: { main: '#a82848', light: '#ec7f98', trim: '#f6cd6a', nose: '#f6cd6a' },
  celestial: { main: '#3f2f9c', light: '#9f8cff', trim: '#ffe89a', nose: '#8df0ff' },
  crimsonHex: { main: '#a81830', light: '#ff6f7f', trim: '#3a0a16', nose: '#ff3f5f' },
  pantherPrincess: { main: '#2c2358', light: '#8f7ae0', trim: '#dfe4ff', nose: '#b79bff' },
  drDuddley: { main: '#2f7d4c', light: '#8fe0a8', trim: '#dfe4ea', nose: '#ffd45c' },
  sundaeBest: { main: '#ff8fbd', light: '#ffe0ec', trim: '#fff6ea', nose: '#e0304f' },
  tidalKing: { main: '#1590a8', light: '#7ff0e0', trim: '#f4c867', nose: '#ff9fd6' },
  frostPrince: { main: '#2b57c0', light: '#c2ecff', trim: '#ffffff', nose: '#8fdcff' },
  captainCosmo: { main: '#eef0f8', light: '#ffb067', trim: '#ff7a1c', nose: '#2f6bff' },
  sakuraShogun: { main: '#9c0a1c', light: '#ffb3cd', trim: '#f4c867', nose: '#ff7fae' },
  sunPharaoh: { main: '#1c43b0', light: '#ffe28a', trim: '#f5bd3c', nose: '#16a59a' },
  captainBlackpaw: { main: '#7a1428', light: '#ff9a6a', trim: '#f4c867', nose: '#1fb6a6' },
  moonwing: { main: '#5b3fc4', light: '#a9f5b0', trim: '#fff0b8', nose: '#ff8fd0' },
  finalBoss: { main: '#33225f', light: '#ff6fb0', trim: '#f4c867', nose: '#ff2f8f' },
  gardenGnome: { main: '#2f6fc4', light: '#a8dc8f', trim: '#fff6ea', nose: '#e5343c' },
  bumblebee: { main: '#f2b01c', light: '#fff0a0', trim: '#2a1c14', nose: '#e98a2b' },
  rockStar: { main: '#2a2036', light: '#ff7fae', trim: '#e8ebf4', nose: '#ff2f6d' },
  windUp: { main: '#2db6bd', light: '#c4fff6', trim: '#ffd65a', nose: '#ff7a45' },
  moonJelly: { main: '#3b3bb0', light: '#c9b4ff', trim: '#8ffff2', nose: '#ff8fe0' },
  phoenix: { main: '#c4261c', light: '#ffc45a', trim: '#ffe27a', nose: '#ff7a1c' },
  herMeowjesty: { main: '#5b3c9c', light: '#d9c4f7', trim: '#f4c867', nose: '#ff9fc4' },
  palaceGuard: { main: '#c8102e', light: '#ff8a8a', trim: '#f4c867', nose: '#1b2340' },
  barnabyWick: { main: '#7a1620', light: '#ffd27a', trim: '#e8b33c', nose: '#fff3c4' },
  juniperQuill: { main: '#6b3a22', light: '#f6d7a8', trim: '#b0202c', nose: '#ffd76a' },
  dreamCatcher: { main: '#1f8f8c', light: '#bff5e4', trim: '#ffd98a', nose: '#ff9f8a' },
  dreamKeeper: { main: '#3a2a9c', light: '#c9a4ff', trim: '#ffd47a', nose: '#b07bff' },
  dreamLegend: { main: '#2a1a78', light: '#ffe28a', trim: '#ffd45e', nose: '#ff9ad4' },
  bigDudley: { main: '#c9a56a', light: '#fff0cf', trim: '#f4c867', nose: '#2b3f7a' },
  blackWidow: { main: '#23252f', light: '#6c7388', trim: '#d0142b', nose: '#ff3048' },
  spiderMan: { main: '#c3121f', light: '#ff5a64', trim: '#1d3687', nose: '#1d3687' },
};

/** Three pictures next to each other: Dudley flying straight, leaning, leaning far. */
export async function drawPlane(look: CatLook): Promise<HTMLCanvasElement> {
  const d = PLANE.dots;
  const [cv, c] = canvas(d * PLANE.frames, d);
  const scene = set();
  const b = new ModelBuilder();
  const paint = PAINT[(SKIN_MAP[look.skin as SkinId] ? look.skin : 'original') as SkinId];
  planeHull(b, paint);
  // the seat: a round hole with a soft rim
  b.torus(0.58, 0.1, { y: 0.02, z: 0.48, sy: 1.02, color: paint.trim, finish: 'gloss', seg: 48 });
  b.sphere(0.56, { y: 0.02, z: 0.42, sz: 0.3, color: '#33204f' });
  const plane = new THREE.Group();
  plane.add(b.build('plane'));
  const cat = new Cat(look, { lod: 'high' });
  cat.idle = false;
  cat.fx.voice = false;
  cat.setPose('sit', 0);
  cat.lookAt(new THREE.Vector3(0, 1.6, 8));
  for (let i = 0; i < 40; i++) cat.update(1 / 30);
  // only his head sticks out
  for (const o of cat.body.children) o.visible = o === cat.head;
  for (const o of cat.root.children) o.visible = o === cat.body;
  cat.root.scale.setScalar(0.92);
  cat.root.position.set(0, -1.34, 0.62);
  plane.add(cat.root);
  scene.add(plane);
  const cam = lens(PLANE.x0, PLANE.y0, PLANE.x1, PLANE.y1);
  for (let i = 0; i < PLANE.frames; i++) {
    const k = i / (PLANE.frames - 1);
    plane.rotation.set(0.16, k * 0.5, -k * 0.15, 'YXZ');
    // he keeps his eyes on you
    cat.root.rotation.y = -k * 0.28;
    const im = await load(snapshot(scene, cam, d * 2, d * 2));
    c.save();
    c.beginPath();
    c.rect(i * d, 0, d, d);
    c.clip();
    c.shadowColor = 'rgba(34, 12, 84, 0.6)';
    c.shadowBlur = 7;
    c.drawImage(im, i * d, 0, d, d);
    c.restore();
  }
  cat.dispose();
  empty(plane.children[0]);
  return cv;
}
