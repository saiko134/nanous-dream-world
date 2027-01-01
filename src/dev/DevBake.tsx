/** Dev page behind scripts/bake-pics.mjs: draws the ready-made pictures one by one. */
import { useEffect } from 'react';
import { ACCESSORIES, SKINS, type AccessoryId, type SkinId } from '../config/cosmetics';
import { compose, painting, panel } from '../art/painting';
import { ALBUM, ART_EDGE, PICTURES, PICTURE_MAP, SET_MAP } from '../config/album';
import { CHESTS, type ChestKind } from '../config/road';
import { chestPic } from '../scenes/chestPics';
import { FURNITURE, PAPERS } from '../config/furniture';
import { FOODS } from '../config/home';
import { picturesReady } from '../home/paintings';
import { homePic } from '../home/pics';
import { accessoryPicture, catPortrait, type PortraitKind } from '../cat/portraits';
import { cardItems } from '../games/dreamrooms/cardItems';
import { itemThumb } from '../games/dreamrooms/itemThumbs';
import { roomThumb } from '../games/dreamrooms/thumbs';
import { ROOM_COUNT } from '../games/dreamrooms/levels';
import { fridgeThumb, goodThumb } from '../games/fridgedreams/thumbs';
import { FRIDGE_COUNT, fridgeLevel } from '../games/fridgedreams/levels';
import type { GoodId } from '../games/fridgedreams/goods';
import { NOTE_LEVELS } from '../games/fridgedreams/noteList';
import { cardStrip } from '../games/dreamwars/cardStrip';
import { drawBoss, drawPlane, drawSheet } from '../games/dreamwars/studio';
import { BOSSES, type BossKind } from '../games/dreamwars/world';
import { cardStrip as jumpStrip } from '../games/dudleyjump/cardStrip';
import { drawCat, drawIsles, drawLand, drawSheet as drawSteps } from '../games/dudleyjump/studio';
import { WORLDS } from '../games/dudleyjump/world';

type Group = 'cats' | 'rooms' | 'fridges' | 'wars' | 'jump' | 'home' | 'album' | 'art';

const CAT = (skin: string, acc: string, slot: string, kind: PortraitKind) => `cat|${skin}|${slot === 'head' ? acc : ''}|${slot === 'face' ? acc : ''}|${slot === 'neck' ? acc : ''}|${kind}`;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** three different groceries of a level for its card */
const goodsOf = (i: number) => {
  const t = fridgeLevel(i).things;
  return t
    .filter((a, k) => t.findIndex((b) => b.good === a.good) === k)
    .slice(0, 3)
    .map((a) => `good|${a.good}|0`);
};

/** everything Dudley writes about on his notes, in the very colour it has there */
const noteGoods = () => NOTE_LEVELS.map(fridgeLevel).flatMap((l) => l.note!.things.map((i) => `good|${l.things[i].good}|${l.things[i].v}`));

const list = (g: Group): string[] => {
  if (g === 'art') return ALBUM.map((s) => `art|${s.id}`);
  if (g === 'album') return [...PICTURES.map((p) => `album|${p.id}`), ...(Object.keys(CHESTS) as ChestKind[]).flatMap((c) => [`chest|${c}`, `chest|${c}-open`])];
  if (g === 'home') return [...FOODS.map((f) => `food|${f.id}`), ...[...PAPERS, ...FURNITURE].map((d) => `decor|${d.id}`)];
  if (g === 'wars') return ['wars|sheet', 'wars|card', ...BOSSES.map((k) => `wars|boss|${k}`), ...SKINS.map((s) => `wars|plane|${s.id}`)];
  if (g === 'jump') return ['jump|sheet', 'jump|isles', 'jump|card', ...range(WORLDS).map((i) => `jump|land${i}`), ...SKINS.map((s) => `jump|cat|${s.id}`)];
  if (g === 'cats')
    return [
      'cat|original||||loaf',
      'cat|original||||sleep',
      ...SKINS.flatMap((s) => [CAT(s.id, '', '', 'full'), CAT(s.id, '', '', 'head')]),
      // (what he wears on his back, paws and tail is always shown by itself)
      ...ACCESSORIES.filter((a) => a.slot === 'head' || a.slot === 'face' || a.slot === 'neck').map((a) => CAT('original', a.id, a.slot, 'bust')),
      ...ACCESSORIES.map((a) => `acc|${a.id}`),
    ];
  if (g === 'rooms')
    return [
      ...range(ROOM_COUNT).map((i) => `level|dreamrooms:${i}`),
      ...new Set(
        range(ROOM_COUNT)
          .flatMap(cardItems)
          .map((q) => q.key),
      ),
    ];
  return [...range(FRIDGE_COUNT).map((i) => `level|fridgedreams:${i}`), ...new Set([...range(FRIDGE_COUNT).flatMap(goodsOf), ...noteGoods()])];
};

/** a big picture made smaller: smooth edges without any trick on the phone */
async function shrink(url: string, w: number, h: number): Promise<string> {
  const img = new Image();
  img.src = url;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, w, h);
  return c.toDataURL('image/webp', 0.84);
}

/** glass and glow in steps nobody sees: webp keeps every shade of it otherwise, and that is what weighs most */
function lighter(cv: HTMLCanvasElement): HTMLCanvasElement {
  const c = cv.getContext('2d')!;
  const d = c.getImageData(0, 0, cv.width, cv.height);
  for (let i = 3; i < d.data.length; i += 4) {
    const v = d.data[i];
    if (v > 0 && v < 255) d.data[i] = v < 6 ? 0 : v > 249 ? 255 : Math.round(v / 12) * 12;
  }
  c.putImageData(d, 0, 0);
  return cv;
}

async function make(key: string): Promise<{ name: string; data: string }> {
  const [type, ...p] = key.split('|');
  if (type === 'wars') {
    const cv = p[0] === 'sheet' ? await drawSheet() : p[0] === 'card' ? await cardStrip() : p[0] === 'boss' ? await drawBoss(p[1] as BossKind) : await drawPlane({ skin: p[1] as SkinId });
    return { name: `wars-${p.join('-')}`, data: cv.toDataURL('image/webp', 0.86) };
  }
  if (type === 'jump') {
    const cv =
      p[0] === 'sheet'
        ? await drawSteps()
        : p[0] === 'isles'
          ? await drawIsles()
          : p[0] === 'card'
            ? await jumpStrip()
            : p[0] === 'cat'
              ? await drawCat({ skin: p[1] as SkinId })
              : await drawLand(Number(p[0].slice(4)));
    return { name: `jump-${p.join('-')}`, data: lighter(cv).toDataURL('image/webp', p[0] === 'cat' ? 0.75 : 0.82) };
  }
  if (type === 'art') return { name: `art-${p[0]}`, data: (await panel(SET_MAP[p[0]].at, ART_EDGE, SET_MAP[p[0]].vol)).toDataURL('image/webp', 0.86) };
  // for looking at it in the workshop: the whole painting, before and after the brushes
  if (type === 'sketch') return { name: 'sketch', data: (await compose()).toDataURL('image/webp', 0.92) };
  if (type === 'painting') return { name: 'painting', data: (await painting(p[0] === '2' ? 2 : 1)).toDataURL('image/webp', 0.92) };
  if (type === 'sketch2') return { name: 'sketch2', data: (await (await import('../art/painting2')).compose2()).toDataURL('image/webp', 0.92) };
  if (type === 'chest') return { name: `chest-${p[0]}`, data: await shrink(chestPic(p[0]), 240, 240) };
  if (type === 'album') {
    const q = PICTURE_MAP[p[0]];
    return { name: `album-${q.id}`, data: await shrink(itemThumb(q.kind, q.v, 480), 176, 176) };
  }
  if (type === 'decor') await picturesReady();
  if (type === 'food' || type === 'decor') return { name: `${type}-${p[0].toLowerCase()}`, data: await shrink(homePic(key, 320), 144, 144) };
  if (type === 'cat') {
    const [skin, head, face, neck, kind] = p as [SkinId, string, string, string, PortraitKind];
    const size = { loaf: 384, sleep: 384, full: 288, bust: 192, head: 160, eyes: 192, tail: 192, away: 128 }[kind];
    const accessories = Object.fromEntries(Object.entries({ head, face, neck }).filter(([, v]) => v)) as Partial<Record<'head' | 'face' | 'neck', AccessoryId>>;
    return { name: `cat-${skin}${head}${face}${neck ? neck : ''}-${kind}`, data: await shrink(catPortrait({ skin, accessories }, kind, size * 2), size, size) };
  }
  if (type === 'acc') return { name: `acc-${p[0]}`, data: await shrink(accessoryPicture(p[0] as AccessoryId, 480), 176, 176) };
  if (type === 'level') {
    const [game, i] = p[0].split(':');
    const url = game === 'dreamrooms' ? roomThumb(Number(i), 720, 600) : fridgeThumb(Number(i), 720, 600);
    return { name: `${game === 'dreamrooms' ? 'room' : 'fridge'}-${Number(i) + 1}`, data: await shrink(url, 360, 300) };
  }
  if (type === 'good') return { name: `good-${p[0]}-${p[1]}`, data: await shrink(goodThumb(p[0] as GoodId, Number(p[1]), 256), 128, 128) };
  const item = range(ROOM_COUNT)
    .flatMap(cardItems)
    .find((q) => q.key === key)!;
  return {
    name: `item-${key
      .slice(5)
      .replace(/[^\w]+/g, '-')
      .toLowerCase()}`,
    data: await shrink(itemThumb(item.kind, item.v, 288), 144, 144),
  };
}

export function DevBake() {
  useEffect(() => {
    const cards = (g: Group) =>
      g === 'rooms'
        ? { dreamrooms: range(ROOM_COUNT).map((i) => cardItems(i).map((q) => q.key.slice(5))) }
        : g === 'fridges'
          ? { fridgedreams: range(FRIDGE_COUNT).map((i) => goodsOf(i).map((k) => k.slice(5))) }
          : null;
    Object.assign(window, { __bake: { list, make, cards } });
  }, []);
  return <p style={{ padding: 20 }}>Ready to bake pictures (scripts/bake-pics.mjs).</p>;
}
