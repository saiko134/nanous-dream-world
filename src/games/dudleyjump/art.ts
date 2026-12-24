/**
 * Puts the sheets of Dudley Jump together. Three kinds: the big one with
 * everything that moves (slot 0), the islands (1) and the two landmarks he is
 * between (2 and 3). Slot 4 holds the flags of the other players.
 */
import type { CatLook } from '../../cat/CatRig';
import { lookKey } from '../../cat/portraits';
import type { Pic } from '../dreamwars/batch';
import { on, paper, picture, unpacked, type LightName } from '../dreamwars/light';
import { CAT, CAT_FRAMES, ISLES, LAND, LAND_H, LAND_W, SHEET, SHEET_W, SPRITE_NAMES, type CatFrame, type SpriteName } from './sheet';

const FULL_H = 3072;
const GLYPHS = '0123456789+x!.,mABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghiklnoprstuvwyz';

type Sheet = CanvasImageSource & TexImageSource;
export interface Art {
  canvas: HTMLCanvasElement;
  isles: Sheet;
  s: Record<SpriteName, Pic>;
  l: Record<LightName, Pic>;
  cat: Record<CatFrame, Pic>;
  isle: Record<string, Pic>;
  letters: Record<string, Pic>;
}

const studio = () => import('./studio');

export function jumpKey(look: CatLook) {
  const dressed = Object.values(look.accessories ?? {}).some(Boolean);
  return dressed ? `jump|cat|${lookKey(look)}` : `jump|cat|${look.skin}`;
}
export const catSheet = (look: CatLook) => picture(jumpKey(look), async () => (await studio()).drawCat(look));

let done: { key: string; art: Promise<Art> } | null = null;
/** the finished sheets for this outfit (kept until he changes clothes) */
export function jumpArt(look: CatLook): Promise<Art> {
  const key = jumpKey(look);
  if (done?.key !== key) {
    const art = make(look);
    done = { key, art };
    art.catch(() => (done = null));
  }
  return done!.art;
}

const lands = new Map<number, Promise<Sheet>>();
/** the landmark of a world; fetched while he is still on his way there */
export function landArt(i: number): Promise<Sheet> {
  let art = lands.get(i);
  if (!art) {
    art = (async () => unpacked((await picture(`jump|land${i}`, async () => (await studio()).drawLand(i))) as Sheet))();
    lands.set(i, art);
    art.catch(() => lands.delete(i));
  }
  return art;
}
/** a landmark in the sky: 0,0 is the ground it stands on */
export const landPic = (tex: number): Pic => ({ u0: 0, v0: 0, u1: 1, v1: 1, w: LAND_W, h: LAND_H, ax: 0.5, ay: LAND.y1 / (LAND.y1 - LAND.y0), tex });

async function make(look: CatLook): Promise<Art> {
  const [sheet, isles, cat] = await Promise.all([
    picture('jump|sheet', async () => (await studio()).drawSheet()),
    picture('jump|isles', async () => (await studio()).drawIsles()).then((q) => unpacked(q as Sheet)),
    catSheet(look),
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
  const add = paper(c, SHEET_W, FULL_H, SHEET.height + 4);
  const frames = {} as Art['cat'];
  const wide = (CAT.x1 - CAT.x0) * CAT.unit;
  CAT_FRAMES.forEach((n, i) => {
    // he turns around his belly, but `y` is where his paws are
    frames[n] = add.picture(cat, (i % CAT.cols) * CAT.w, Math.floor(i / CAT.cols) * CAT.h, CAT.w, CAT.h, wide, 0.5, (CAT.y1 - 0.8) / (CAT.y1 - CAT.y0));
  });
  const l = add.lights();
  const letters = add.letters(GLYPHS);
  add.check('Dudley Jump');
  const at = on(SHEET_W, ISLES.height);
  const isle: Art['isle'] = {};
  for (const [n, q] of Object.entries(ISLES.cells)) isle[n] = { ...at(q.x, q.y, q.w, q.h, q.uw, q.uh, q.ax, q.ay), tex: 1 };
  return { canvas, isles, s, l, cat: frames, isle, letters };
}
