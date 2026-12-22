// Dev probe: opens the DEV server in a headless browser (sandbox save), runs
// a list of steps and saves screenshots. Used during development only.
//
//   node scripts/probe.mjs <steps.json> [outDir]
//
// steps.json: [{ "game": "jeweldreams", "level": 0 } | { "eval": "js" } |
//              { "wait": ms } | { "shot": "name" } | { "click": [x, y] } |
//              { "drag": [x0, y0, x1, y1] } | { "hash": "#/dev/rooms" }]
// Env: SIZE=390x844 (default), DPR=2, DESKTOP=1, URL=http://localhost:5173/
import { chromium } from 'playwright-core';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const [stepsFile, outDir = 'screenshots/probe'] = process.argv.slice(2);
const steps = JSON.parse((await readFile(stepsFile, 'utf8')).replace(/^\uFEFF/, ''));
const [w, h] = (process.env.SIZE ?? '390x844').split('x').map(Number);
const url = process.env.URL ?? 'http://localhost:5173/';
const exe = [process.env.BROWSER_PATH, 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'].filter(Boolean).find((p) => existsSync(p));
await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ executablePath: exe, args: [...(process.env.SOFTWARE ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']), '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DPR ?? 2), isMobile: !process.env.DESKTOP, hasTouch: !process.env.DESKTOP });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
page.setDefaultTimeout(20000);
await page.goto(url + '?sandbox');
await page.waitForFunction(() => window.__game && window.__nav);
await page.evaluate(() => {
  const g = window.__game.getState();
  if (!g.profile) g.createProfile('Tester');
  window.__nav.getState().setPhase('hub');
});
const log = [];
for (const s of steps) {
  if (s.game) {
    await page.evaluate(([g, l]) => window.__nav.getState().startGame(g, l), [s.game, s.level ?? 0]);
    await page.waitForSelector('.game-screen', { timeout: 30000 });
    await page.waitForTimeout(s.settle ?? 1800);
  } else if (s.hash) {
    await page.evaluate((hh) => (location.hash = hh), s.hash);
    await page.waitForTimeout(s.settle ?? 1500);
  } else if (s.eval) log.push(await page.evaluate(s.eval));
  else if (s.wait) await page.waitForTimeout(s.wait);
  else if (s.waitFor) await page.waitForFunction(s.waitFor, null, { timeout: 30000 });
  else if (s.click || s.clickEval) {
    // clickEval: a page expression returning [x, y]
    const [x, y] = s.clickEval ? await page.evaluate(s.clickEval) : s.click;
    log.push(['click', Math.round(x), Math.round(y)]);
    await page.mouse.click(x, y);
    await page.waitForTimeout(s.settle ?? 300);
  } else if (s.drag || s.dragEval) {
    // dragEval: a page expression returning [x0, y0, x1, y1]; shotMid: screenshot before letting go
    const [x0, y0, x1, y1] = s.dragEval ? await page.evaluate(s.dragEval) : s.drag;
    log.push(['drag', Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1)]);
    await page.mouse.move(x0, y0);
    await page.mouse.down();
    for (let i = 1; i <= 16; i++) {
      await page.mouse.move(x0 + ((x1 - x0) * i) / 16, y0 + ((y1 - y0) * i) / 16);
      await page.waitForTimeout(16);
    }
    if (s.shotMid) {
      await page.waitForTimeout(350);
      await page.screenshot({ path: `${outDir}/${s.shotMid}.png` });
    }
    await page.mouse.up();
    await page.waitForTimeout(s.settle ?? 300);
  } else if (s.shotEl) {
    // screenshot one element: { "shotEl": "css selector", "name": "file" }
    const el = page.locator(s.shotEl).first();
    await el.scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
    await el.screenshot({ path: `${outDir}/${s.name ?? 'el'}.png` });
  } else if (s.shot) await page.screenshot({ path: `${outDir}/${s.shot}.png` });
}
await writeFile(`${outDir}/log.json`, JSON.stringify({ log, errors }, null, 2));
console.log(JSON.stringify({ log, errors }, null, 2).slice(0, 4000));
await browser.close();
