// Makes the ready-made pictures: Dudley in every outfit, every finished room,
// every full fridge, everything that flies through Dream Wars, the food and
// furniture of Dudley's house, and the big painting of the album. Phones only have to show them, instead of drawing them all
// themselves after each update. Needs the dev server (npm run dev) and a
// Chromium-based browser. Run it after changing outfits, rooms or fridges:
//
//   node scripts/bake-pics.mjs [all|cats|rooms|fridges|wars|jump|home|album|art] [http://localhost:5173]
//
// (several groups at once: cats,wars)
//
// Output: public/pics/*.webp and src/core/pics.ts (both belong in the repository).
import { chromium } from 'playwright-core';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { stamp } from './pic-stamp.mjs';

const what = process.argv[2] ?? 'all';
const base = process.argv[3] ?? 'http://localhost:5173';
const candidates = [
  process.env.BROWSER_PATH,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
const executablePath = candidates.find((p) => existsSync(p));
if (!executablePath) throw new Error('No Chromium-based browser found; set BROWSER_PATH');

const OUT = 'public/pics';
const LIST = 'src/core/pics.ts';
mkdirSync(OUT, { recursive: true });
const old = existsSync(LIST) ? JSON.parse(/= (\{[\s\S]*\}) as const/.exec(readFileSync(LIST, 'utf8'))[1]) : { stamps: {}, pics: {}, cards: { dreamrooms: [], fridgedreams: [] } };

const groups = ['cats', 'rooms', 'fridges', 'wars', 'jump', 'home', 'album', 'art'].filter((g) => what === 'all' || what.split(',').includes(g));
const browser = await chromium.launch({ executablePath, args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const made = {};
const cards = { ...old.cards };
try {
  // the groups are independent: each has a page of its own
  await Promise.all(
    groups.map(async (group) => {
      const page = await browser.newPage({ viewport: { width: 700, height: 700 }, deviceScaleFactor: 1 });
      page.on('pageerror', (e) => console.error(group, e.message));
      await page.goto(`${base}/?sandbox&bake#/dev/bake`);
      await page.waitForFunction(() => window.__bake, null, { timeout: 60000 });
      const keys = await page.evaluate((g) => window.__bake.list(g), group);
      const card = await page.evaluate((g) => window.__bake.cards(g), group);
      if (card) Object.assign(cards, card);
      for (const key of keys) {
        const { name, data } = await page.evaluate((k) => window.__bake.make(k), key);
        const bytes = Buffer.from(data.split(',')[1], 'base64');
        const file = `${name}.${createHash('sha256').update(bytes).digest('hex').slice(0, 6)}`;
        made[key] = { group, file, bytes };
      }
      console.log(`${group}: ${keys.length} pictures`);
      await page.close();
    }),
  );
} finally {
  await browser.close();
}

// what was not made again keeps its picture
const pics = {};
const stamps = { ...old.stamps };
for (const g of groups) stamps[g] = stamp(g);
const groupOf = (key) => (key.startsWith('art|') ? 'art' : /^(album|chest)\|/.test(key) ? 'album' : /^(food|decor)\|/.test(key) ? 'home' : key.startsWith('wars|') ? 'wars' : key.startsWith('jump|') ? 'jump' : /^(cat|acc)\|/.test(key) ? 'cats' : key.includes('fridge') || key.startsWith('good|') ? 'fridges' : 'rooms');
for (const [k, f] of Object.entries(old.pics)) if (!groups.includes(groupOf(k))) pics[k] = f;
for (const [k, m] of Object.entries(made)) {
  pics[k] = m.file;
  writeFileSync(`${OUT}/${m.file}.webp`, m.bytes);
}
const keep = new Set(Object.values(pics).map((f) => f + '.webp'));
for (const f of readdirSync(OUT)) if (f.endsWith('.webp') && !keep.has(f)) rmSync(`${OUT}/${f}`);
const sorted = Object.fromEntries(Object.entries(pics).sort(([a], [b]) => (a < b ? -1 : 1)));
writeFileSync(LIST, `/** Made by scripts/bake-pics.mjs: which ready-made picture belongs to what. Do not edit. */\nexport const PICS = ${JSON.stringify({ stamps, cards, pics: sorted }, null, 1)} as const;\n`);
console.log(`${keep.size} pictures, ${Math.round(readdirSync(OUT).reduce((n, f) => n + readFileSync(`${OUT}/${f}`).length, 0) / 1024)} kB`);
