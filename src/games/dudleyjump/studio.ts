/**
 * The photographer of Dudley Jump. Normally all of this has been done ahead
 * (scripts/bake-pics.mjs); a phone only makes a picture itself of Dudley in a
 * combination of clothes that nobody photographed yet.
 */
import * as THREE from 'three';
import { Cat, type CatLook } from '../../cat/CatRig';
import { ModelBuilder, isShared } from '../../three/builder';
import { useEnv } from '../../three/env';
import { dreamyLights, snapshot } from '../../three/stage';
import { MODELS } from './models';
import { ISLANDS, LANDMARKS } from './scenery';
import { CAT, CAT_FRAMES, ISLES, ISLE_BOX, LAND, SHEET, SHEET_W, SPRITE_NAMES, boxOf, type CatFrame } from './sheet';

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
function set(area = 2.4): THREE.Scene {
  const scene = new THREE.Scene();
  useEnv(scene, 0.5);
  scene.add(dreamyLights({ shadow: true, area, shadowSize: 2048 }).group);
  return scene;
}
const lens = (x0: number, y0: number, x1: number, y1: number) => {
  const cam = new THREE.OrthographicCamera(x0, x1, y1, y0, 0.1, 60);
  cam.position.set(0, 0, 30);
  return cam;
};
const empty = (o: THREE.Object3D) =>
  o.traverse((q) => {
    const m = q as THREE.Mesh;
    if (!m.isMesh) return;
    m.geometry.dispose();
    if (!Array.isArray(m.material) && !isShared(m.material)) m.material.dispose();
  });
/** a picture in its place, with a soft dark edge that keeps it readable in front of any sky */
function stick(c: CanvasRenderingContext2D, im: CanvasImageSource, x: number, y: number, w: number, h: number, edge = 'rgba(34, 16, 84, 0.6)', blur = 7) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.shadowColor = edge;
  c.shadowBlur = blur;
  c.drawImage(im, x, y, w, h);
  c.restore();
}

/** the camera is a bit shy with colour; these pictures hang in front of bright skies (only used while baking) */
const VIVID = 'saturate(1.32) contrast(1.06)';

/** the steps, the springs and everything there is to catch */
export async function drawSheet(): Promise<HTMLCanvasElement> {
  const [cv, c] = canvas(SHEET_W, SHEET.height);
  const scene = set();
  for (const n of SPRITE_NAMES) {
    const [, x0, y0, x1, y1] = boxOf(n);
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
    const [one, d] = canvas(cell.w * 2, cell.h * 2);
    d.filter = VIVID;
    d.drawImage(im, 0, 0);
    stick(c, one, cell.x, cell.y, cell.w, cell.h);
  }
  return cv;
}

/** the little islands that drift by, two for every world */
export async function drawIsles(): Promise<HTMLCanvasElement> {
  const [cv, c] = canvas(SHEET_W, ISLES.height);
  const scene = set(3.2);
  const [, x0, y0, x1, y1] = ISLE_BOX;
  for (const [n, make] of Object.entries(ISLANDS)) {
    const cell = ISLES.cells[n];
    const b = new ModelBuilder();
    make(b);
    const g = b.build(n);
    g.rotation.set(0.24, 0, 0);
    scene.add(g);
    const im = await load(snapshot(scene, lens(x0, y0, x1, y1), cell.w * 2, cell.h * 2));
    scene.remove(g);
    empty(g);
    c.filter = VIVID;
    c.drawImage(im, cell.x, cell.y, cell.w, cell.h);
  }
  return cv;
}

/** the place a world leads to */
export async function drawLand(i: number): Promise<HTMLCanvasElement> {
  const [cv, c] = canvas(LAND.w, LAND.h);
  const scene = set(5);
  const b = new ModelBuilder();
  LANDMARKS[i](b);
  const g = b.build(`land${i}`);
  g.rotation.set(0.22, 0, 0);
  // whatever sticks out makes the whole place a little smaller
  const box = new THREE.Box3().setFromObject(g, true);
  g.scale.setScalar(Math.min(1, ...[LAND.x0 / box.min.x, LAND.x1 / box.max.x, LAND.y0 / box.min.y, LAND.y1 / box.max.y].map((f) => f * 0.985)));
  scene.add(g);
  const im = await load(snapshot(scene, lens(LAND.x0, LAND.y0, LAND.x1, LAND.y1), LAND.w * 2, LAND.h * 2));
  empty(g);
  c.filter = VIVID;
  c.drawImage(im, 0, 0, LAND.w, LAND.h);
  return cv;
}

/* ---------------- Dudley ---------------- */

type Limb = [px: number, py: number, pz: number, rx: number, rz: number, len: number];
interface Stance {
  /** front paws: left and right */
  FL: Limb;
  FR: Limb;
  /** hind paws: x, y, z */
  BL: [number, number, number];
  BR: [number, number, number];
  /** the whole body: leaning, turning and stretching */
  lean?: number;
  roll?: number;
  turn?: number;
  squash?: number;
  y?: number;
  head?: [pitch: number, yaw: number, roll: number];
  joy?: number;
  shut?: number;
  mouth?: number;
  ears?: number;
  tail?: number;
}
/** a front paw: where the shoulder is, how far forward it swings (-PI/2 is ahead, -PI is up), how far out, how long */
const STANCES: Record<CatFrame, Stance> = {
  rise: {
    FL: [0.34, 0.84, 0.16, -2.75, 0.72, 1.0],
    FR: [-0.34, 0.84, 0.16, -2.75, -0.72, 1.0],
    BL: [0.24, -0.26, 0.04],
    BR: [-0.24, -0.3, 0.02],
    squash: 1.07,
    turn: 0.42,
    head: [-0.2, 0.1, 0],
    ears: 0.35,
    tail: 0.1,
  },
  rise2: {
    FL: [0.34, 0.86, 0.16, -2.9, 0.56, 1.06],
    FR: [-0.34, 0.8, 0.2, -2.3, -1.0, 0.96],
    BL: [0.3, -0.18, 0.16],
    BR: [-0.22, -0.38, -0.02],
    squash: 1.09,
    turn: 0.42,
    head: [-0.24, 0.12, 0.06],
    ears: 0.4,
    tail: 0.05,
    mouth: 0.35,
  },
  top: {
    FL: [0.36, 0.8, 0.16, -1.7, 1.2, 1.02],
    FR: [-0.36, 0.8, 0.16, -1.7, -1.2, 1.02],
    BL: [0.5, -0.02, 0.24],
    BR: [-0.5, -0.02, 0.24],
    turn: 0.3,
    head: [-0.06, 0.06, 0.1],
    joy: 1,
    mouth: 0.6,
    tail: 1,
  },
  fall: {
    FL: [0.36, 0.84, 0.14, -2.7, 1.02, 1.02],
    FR: [-0.36, 0.84, 0.14, -2.7, -1.02, 1.02],
    BL: [0.4, 0.0, 0.28],
    BR: [-0.4, 0.05, 0.28],
    squash: 0.98,
    turn: 0.36,
    head: [0.14, 0.1, 0],
    ears: -0.35,
    tail: 1,
    mouth: 0.3,
  },
  fall2: {
    FL: [0.36, 0.86, 0.14, -2.9, 0.84, 1.02],
    FR: [-0.36, 0.82, 0.14, -2.4, -1.18, 1.02],
    BL: [0.34, 0.08, 0.3],
    BR: [-0.44, -0.04, 0.24],
    squash: 0.98,
    turn: 0.36,
    head: [0.16, 0.1, -0.06],
    ears: -0.35,
    tail: 1,
    mouth: 0.45,
  },
  squash: {
    FL: [0.2, 0.74, 0.5, -0.12, 0.08, 0.9],
    FR: [-0.2, 0.74, 0.5, -0.12, -0.08, 0.9],
    BL: [0.44, 0.06, 0.4],
    BR: [-0.44, 0.06, 0.4],
    squash: 0.74,
    turn: 0.3,
    head: [0.05, 0, 0],
    joy: 1,
    ears: 0.4,
    tail: 0.3,
  },
  hero: {
    FL: [0.4, 0.9, 0.1, -3.0, 0.5, 1.2],
    FR: [-0.36, 0.74, 0.26, -0.55, -0.7, 0.86],
    BL: [0.18, -0.4, -0.06],
    BR: [-0.22, -0.34, -0.06],
    squash: 1.1,
    turn: 0.4,
    roll: -0.1,
    head: [-0.24, 0.1, 0.04],
    joy: 1,
    mouth: 0.5,
    ears: 0.45,
    tail: 0,
  },
  hero2: {
    FL: [0.4, 0.92, 0.1, -3.0, 0.42, 1.24],
    FR: [-0.36, 0.74, 0.26, -0.5, -0.84, 0.86],
    BL: [0.24, -0.32, -0.02],
    BR: [-0.18, -0.44, -0.08],
    squash: 1.12,
    turn: 0.4,
    roll: -0.1,
    head: [-0.28, 0.08, -0.04],
    mouth: 0.75,
    ears: 0.5,
    tail: 0,
  },
  dizzy: {
    FL: [0.38, 0.78, 0.18, -1.3, 1.35, 0.98],
    FR: [-0.38, 0.78, 0.18, -2.1, -1.2, 0.98],
    BL: [0.46, -0.06, 0.18],
    BR: [-0.38, 0.06, 0.26],
    turn: -0.15,
    roll: 0.12,
    head: [0.1, 0, 0.36],
    shut: 0.45,
    mouth: 0.6,
    ears: 0.9,
    tail: 0.6,
  },
  throw: {
    FL: [0.4, 0.9, 0.18, -2.85, 0.6, 1.18],
    FR: [-0.36, 0.78, 0.2, -1.5, -1.1, 0.96],
    BL: [0.36, -0.06, 0.18],
    BR: [-0.34, -0.18, 0.12],
    turn: 0.45,
    head: [-0.18, 0.12, 0.1],
    mouth: 0.8,
    ears: 0.15,
    tail: 0.7,
  },
};

/** Ten pictures of a jump, in two rows. He looks to the right; the game mirrors them for the other side. */
export async function drawCat(look: CatLook): Promise<HTMLCanvasElement> {
  const rows = Math.ceil(CAT_FRAMES.length / CAT.cols);
  const [cv, c] = canvas(CAT.w * CAT.cols, CAT.h * rows);
  const scene = set();
  const cat = new Cat(look, { lod: 'high' });
  cat.idle = false;
  cat.fx.voice = false;
  cat.setPose('sit', 0);
  scene.add(cat.root);
  const cam = lens(CAT.x0, CAT.y0, CAT.x1, CAT.y1);
  let i = 0;
  for (const n of CAT_FRAMES) {
    const s = STANCES[n];
    Object.assign(cat.act, {
      mouth: s.mouth ?? 0,
      shut: s.shut ?? 0,
      joy: s.joy ?? 0,
      ears: s.ears ?? 0,
      tail: s.tail ?? 0,
      pitch: s.head?.[0] ?? 0,
      turn: s.head?.[1] ?? 0,
      roll: s.head?.[2] ?? 0,
      squash: s.squash ?? 1,
    });
    cat.lookAt(new THREE.Vector3(1.4, 1.5, 9));
    // long enough for the tail, the cape and everything that hangs to come to rest
    for (let k = 0; k < 40; k++) cat.update(1 / 30);
    for (const [leg, l] of [
      [cat.legs.FL, s.FL],
      [cat.legs.FR, s.FR],
    ] as const) {
      leg.position.set(l[0], l[1], l[2]);
      leg.rotation.set(l[3], 0, l[4]);
      leg.scale.set(1.12, l[5], 1.12);
    }
    for (const [paw, haunch, p] of [
      [cat.pawBL, cat.haunchL, s.BL],
      [cat.pawBR, cat.haunchR, s.BR],
    ] as const) {
      paw.position.set(p[0], p[1], p[2] + 0.1);
      paw.scale.set(0.15, 0.13, 0.19);
      // the thigh reaches from his belly to the paw
      const hip = new THREE.Vector3(Math.sign(p[0]) * 0.26, 0.34, 0.04);
      const foot = new THREE.Vector3(p[0], p[1] + 0.02, p[2]);
      haunch.position.copy(hip).lerp(foot, 0.45);
      const d = foot.clone().sub(hip);
      haunch.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.clone().normalize());
      haunch.scale.set(0.24, 0.2 + d.length() * 0.5, 0.27);
    }
    cat.root.rotation.set(0.1 + (s.lean ?? 0), s.turn ?? 0, s.roll ?? 0);
    cat.root.position.y = s.y ?? 0;
    cat.root.updateMatrixWorld(true);
    const im = await load(snapshot(scene, cam, CAT.w * 2, CAT.h * 2));
    stick(c, im, (i % CAT.cols) * CAT.w, Math.floor(i / CAT.cols) * CAT.h, CAT.w, CAT.h, 'rgba(255, 240, 255, 0.95)', 6);
    i++;
  }
  cat.dispose();
  return cv;
}
