// A fingerprint of everything that decides what the ready-made pictures look like.
// Used by bake-pics.mjs (writes it down) and tests/pics.test.ts (checks it).
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';

const LIGHT = ['src/three/builder.ts', 'src/three/softMaterial.ts', 'src/three/env.ts'];
const DR = 'src/games/dreamrooms';
const FD = 'src/games/fridgedreams';
const CLOTHES = [...['CatRig', 'skins', 'parts', 'doomsday', 'dress', 'textures'].map((f) => `src/cat/${f}.ts`), 'src/cat/outfits'];
export const SOURCES = {
  cats: [...LIGHT, ...CLOTHES, 'src/cat/portraits.ts', 'src/config/cosmetics.ts'],
  album: [...LIGHT, 'src/config/album.ts', 'src/config/chestLook.ts', 'src/scenes/chest.ts', 'src/scenes/chestPics.ts', `${DR}/items`, `${DR}/textures.ts`, `${DR}/itemThumbs.ts`],
  art: [...LIGHT, 'src/art', 'src/config/album.ts', ...['CatRig', 'parts', 'textures'].map((f) => `src/cat/${f}.ts`), `${DR}/items`, `${DR}/textures.ts`],
  wars: [...LIGHT, ...CLOTHES, ...['sheet', 'models', 'studio', 'card', 'cardStrip', 'bosses/parts', 'bosses/models'].map((f) => `src/games/dreamwars/${f}.ts`)],
  jump: [...LIGHT, ...CLOTHES, ...['sheet', 'models', 'scenery', 'studio', 'card', 'cardStrip'].map((f) => `src/games/dudleyjump/${f}.ts`), 'src/games/dreamwars/models.ts', 'src/games/dreamwars/sheet.ts'],
  rooms: [...LIGHT, `${DR}/items`, `${DR}/levels`, `${DR}/places`, `${DR}/roomShell.ts`, `${DR}/roomScene.ts`, `${DR}/textures.ts`, `${DR}/thumbs.ts`, `${DR}/itemThumbs.ts`],
  home: [...LIGHT, 'src/config/home.ts', 'src/config/furniture.ts', ...['food', 'props', 'rooms', 'pics', 'models', 'telly', 'body', 'outside', 'prizes', 'london', 'moon', 'paintings', 'plush', 'snow', 'story'].map((f) => `src/home/${f}.ts`), `${DR}/items`, `${DR}/textures.ts`],
  fridges: [...LIGHT, ...['cabinets', 'cabinetParts', 'moreCabinets', 'fridgeScene', 'goods', 'models', 'moreModels', 'dryModels', 'homeModels', 'shopModels', 'petModels', 'parts', 'storages', 'levels', 'variants', 'notes', 'noteList', 'noteModels', 'thumbs'].map((f) => `${FD}/${f}.ts`)],
};

const files = (p) => (statSync(p).isDirectory() ? readdirSync(p).sort().flatMap((f) => files(`${p}/${f}`)) : [p]);

export function stamp(group) {
  const h = createHash('sha256');
  // comments and blank lines change nothing about a picture
  const plain = (s) => s.replace(/\r/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\n\s*\n/g, '\n');
  for (const f of SOURCES[group].flatMap(files)) h.update(f + '\n' + plain(readFileSync(f, 'utf8')));
  return h.digest('hex').slice(0, 12);
}
