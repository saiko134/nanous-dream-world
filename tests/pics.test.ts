/** The ready-made pictures (scripts/bake-pics.mjs) must be complete and belong to the present rooms, fridges and outfits. */
import { existsSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { PICS } from '../src/core/pics';
import { ACCESSORIES, SKINS } from '../src/config/cosmetics';
import { levelCount } from '../src/config/games';
import { ALBUM, PICTURES } from '../src/config/album';
import { CHESTS } from '../src/config/road';
import { DECOR, FOODS } from '../src/config/home';
// @ts-expect-error plain script without types
import { SOURCES, stamp } from '../scripts/pic-stamp.mjs';

const pics = PICS.pics as Record<string, string>;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

describe('ready-made pictures', () => {
  test.each(Object.keys(SOURCES))('the %s look like they do in the game (otherwise run: node scripts/bake-pics.mjs)', (group) => {
    expect((PICS.stamps as Record<string, string>)[group]).toBe(stamp(group));
  });

  test('one for every outfit, accessory, room and fridge', () => {
    for (const s of SKINS) for (const kind of ['full', 'head']) expect(pics[`cat|${s.id}||||${kind}`], s.id).toBeTruthy();
    for (const { id, slot } of ACCESSORIES as { id: string; slot: string }[]) {
      expect(pics['acc|' + id], id).toBeTruthy();
      const at = ['head', 'face', 'neck'].indexOf(slot);
      if (at >= 0) expect(pics[['cat', 'original', ...[0, 1, 2].map((i) => (i === at ? id : '')), 'bust'].join('|')], id).toBeTruthy();
    }
    for (const f of FOODS) expect(pics[`food|${f.id}`], f.id).toBeTruthy();
    for (const d of DECOR) expect(pics[`decor|${d.id}`], d.id).toBeTruthy();
    for (const p of PICTURES) expect(pics[`album|${p.id}`], p.id).toBeTruthy();
    for (const s of ALBUM) expect(pics[`art|${s.id}`], s.id).toBeTruthy();
    for (const c of Object.keys(CHESTS)) for (const k of [c, `${c}-open`]) expect(pics[`chest|${k}`], k).toBeTruthy();
    for (const k of ['sheet', 'card', ...SKINS.map((s) => `plane|${s.id}`)]) expect(pics[`wars|${k}`], k).toBeTruthy();
    for (const k of ['sheet', 'isles', 'card', ...range(7).map((i) => `land${i}`), ...SKINS.map((s) => `cat|${s.id}`)]) expect(pics[`jump|${k}`], k).toBeTruthy();
    for (const i of range(levelCount('pawgolf'))) expect(existsSync(`src/games/pawgolf/pics/${i + 1}.webp`), `course ${i + 1}`).toBe(true);
    for (const g of ['dreamrooms', 'fridgedreams'] as const) {
      for (const i of range(levelCount(g))) {
        expect(pics[`level|${g}:${i}`], `${g} ${i + 1}`).toBeTruthy();
        const card = PICS.cards[g][i] as readonly string[];
        expect(card.length, `card ${g} ${i + 1}`).toBe(3);
        for (const k of card) expect(pics[`${g === 'dreamrooms' ? 'item' : 'good'}|${k}`], k).toBeTruthy();
      }
    }
  });

  test('all files are there, none is left over, and together they stay small', () => {
    for (const f of Object.values(pics)) expect(existsSync(`public/pics/${f}.webp`), f).toBe(true);
    const files = readdirSync('public/pics');
    expect(new Set(files)).toEqual(new Set(Object.values(pics).map((f) => `${f}.webp`)));
    // (a phone fetches them one by one in a quiet moment; 2.5 brought eleven outfits, a second painting and London, 2.6 the three of the moon and five showpieces, 2.9 and 2.10 two suits from the shop)
    expect(files.reduce((n, f) => n + statSync(`public/pics/${f}`).size, 0) / 1e6).toBeLessThan(19.45);
  });
});
