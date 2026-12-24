/**
 * Puts the sheet of Dream Wars together: the ready-made models, Dudley's plane
 * and all the light (glows, rings, sparks, letters; see light.ts).
 */
import type { CatLook } from '../../cat/CatRig';
import { lookKey } from '../../cat/portraits';
import type { Pic } from './batch';
import { bossSheet } from './bosses/parts';
import { on, paper, picture, unpacked, type LightName } from './light';
import type { BossKind } from './world';
import { PLANE, PLANE_SIZE, SHEET, SHEET_W, SPRITE_NAMES, type SpriteName } from './sheet';

const FULL_H = 2048;

const GLYPHS = '0123456789+x!';
export type { LightName } from './light';

export interface Art {
  canvas: HTMLCanvasElement;
  s: Record<SpriteName, Pic>;
  l: Record<LightName, Pic>;
  plane: Pic[];
  digits: Record<string, Pic>;
}

export function planeKey(look: CatLook) {
  const dressed = Object.values(look.accessories ?? {}).some(Boolean);
  return dressed ? `wars|plane|${lookKey(look)}` : `wars|plane|${look.skin}`;
}
export const planePicture = (look: CatLook) => picture(planeKey(look), async () => (await import('./studio')).drawPlane(look));

let done: { key: string; art: Promise<Art> } | null = null;
/** the finished sheet for this outfit (kept until he changes clothes) */
export function warsArt(look: CatLook): Promise<Art> {
  const key = planeKey(look);
  if (done?.key !== key) {
    const art = make(look);
    done = { key, art };
    art.catch(() => (done = null));
  }
  return done!.art;
}

export interface BossArt {
  kind: BossKind;
  image: CanvasImageSource & TexImageSource;
  parts: Record<string, Pic>;
}
const bosses = new Map<BossKind, Promise<BossArt>>();
/** the parts of a boss; fetched while the waves before him are still coming */
export function bossArt(kind: BossKind): Promise<BossArt> {
  let art = bosses.get(kind);
  if (!art) {
    art = (async () => {
      let image = (await picture(`wars|boss|${kind}`, async () => (await import('./studio')).drawBoss(kind))) as BossArt['image'];
      image = await unpacked(image);
      const { w, h, cells } = bossSheet(kind);
      const parts: BossArt['parts'] = {};
      for (const [n, q] of Object.entries(cells)) parts[n] = { u0: q.x / w, v0: q.y / h, u1: (q.x + q.w) / w, v1: (q.y + q.h) / h, w: q.uw, h: q.uh, ax: q.ax, ay: q.ay, tex: 1 };
      return { kind, image, parts };
    })();
    bosses.set(kind, art);
    art.catch(() => bosses.delete(kind));
  }
  return art;
}

async function make(look: CatLook): Promise<Art> {
  const [sheet, plane] = await Promise.all([
    picture('wars|sheet', async () => (await import('./studio')).drawSheet()),
    planePicture(look),
    document.fonts?.load('800 30px Baloo 2').catch(() => undefined),
  ]);
  const canvas = document.createElement('canvas');
  canvas.width = SHEET_W;
  canvas.height = FULL_H;
  const c = canvas.getContext('2d')!;
  c.drawImage(sheet, 0, 0);
  const pic = on(SHEET_W, FULL_H);
  const s = {} as Art['s'];
  for (const n of SPRITE_NAMES) {
    const q = SHEET.cells[n];
    s[n] = pic(q.x, q.y, q.w, q.h, q.uw, q.uh, q.ax, q.ay);
  }
  // the rest goes below it, row by row
  const add = paper(c, SHEET_W, FULL_H, SHEET.height + 4);
  const frames: Pic[] = [];
  for (let i = 0; i < PLANE.frames; i++) frames.push(add.picture(plane, i * PLANE.dots, 0, PLANE.dots, PLANE.dots, PLANE_SIZE));
  const l = add.lights();
  const digits = add.letters(GLYPHS);
  add.check('Dream Wars');
  return { canvas, s, l, plane: frames, digits };
}
