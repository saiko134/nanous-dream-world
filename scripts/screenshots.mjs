// QA run on the PRODUCTION build: serves dist/ under a GitHub-Pages-like
// subdirectory, walks through the app on four phone sizes, saves screenshots
// and collects console errors, then checks that the app reopens offline.
//
//   npm run build && node scripts/screenshots.mjs
//
// Output: screenshots/<w>x<h>/*.png and screenshots/report.json
// Everything runs locally; nothing is uploaded.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

const SUB = '/nanous-dream-world/';
/** the name the game saves under (src/core/store.ts) */
const SAVE = 'ndw-save';
const ALL_VIEWPORTS = [
  [375, 667],
  [390, 844],
  [393, 852],
  [430, 932],
];
// STEPS=home,road,chest runs only those parts (several runs side by side go faster)
// ONLY=390x844 runs a single size; SOFTWARE=1 draws without the graphics card
const VIEWPORTS = process.env.ONLY ? ALL_VIEWPORTS.filter(([w, h]) => `${w}x${h}` === process.env.ONLY) : ALL_VIEWPORTS;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
};

/* ---------- tiny static server for dist/ ---------- */
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (!url.pathname.startsWith(SUB)) {
      res.writeHead(404).end();
      return;
    }
    let p = normalize(decodeURIComponent(url.pathname.slice(SUB.length))).replace(/^([/\\])+/, '');
    if (p.includes('..')) throw new Error('bad path');
    let file = join('dist', p || 'index.html');
    if (!existsSync(file) || (await stat(file)).isDirectory()) file = join('dist', 'index.html');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache', Vary: 'Origin' });
    res.end(body);
  } catch {
    res.writeHead(500).end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}${SUB}`;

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

const gpu = process.env.SOFTWARE ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--enable-gpu', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ executablePath, args: [...gpu, '--autoplay-policy=no-user-gesture-required'] });
const report = { base, viewports: {} };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** all sizes side by side */
try {
  await Promise.all(
    VIEWPORTS.map(async ([w, h]) => {
      const dir = `screenshots/${w}x${h}`;
      await mkdir(dir, { recursive: true });
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      const page = await ctx.newPage();
      page.setDefaultTimeout(15000);
      const errors = [];
      const steps = [];
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      page.on('pageerror', (e) => errors.push(String(e)));
      const shot = async (name) => {
        await page.screenshot({ path: `${dir}/${name}.png` });
        steps.push(name);
      };
      const wanted = process.env.STEPS?.split(',');
      const step = async (name, fn) => {
        if (wanted && name !== 'splash' && name !== 'onboarding' && !wanted.includes(name)) return;
        try {
          // Dudley with a chest, or the wheel of the day: not now
          const later = page.getByText('Later', { exact: true });
          if (await later.count())
            await later
              .first()
              .click({ force: true, timeout: 3000 })
              .catch(() => undefined);
          const season = page.locator('.ss-close');
          if (name !== 'season' && (await season.count())) await season.click({ force: true }).catch(() => undefined);
          await fn();
        } catch (e) {
          errors.push(`step "${name}" failed: ${e.message.split('\n')[0]}`);
          await page.screenshot({ path: `${dir}/failed-${name.replace(/ /g, '-')}.png` });
          // whatever is open now may not be in the way of the next one
          await page.reload();
          await page.getByText('Tap to start').click({ force: true });
          await wait(1500);
        }
      };

      await page.goto(base);
      await step('splash', async () => {
        await page.getByText('Tap to start').waitFor({ timeout: 30000 });
        await wait(800);
        await shot('00-splash');
        await page.getByText('Tap to start').click({ force: true });
      });
      await step('onboarding', async () => {
        for (
          let i = 0;
          i < 6 &&
          !(await page
            .getByLabel('Player name')
            .isVisible()
            .catch(() => false));
          i++
        ) {
          await page.locator('.story-card button').click({ force: true });
          await wait(600);
        }
        await page.getByLabel('Player name').fill('Tester');
        await shot('01-join');
        await page.getByLabel('Join').click({ force: true });
        await page.locator('.gc-play').first().waitFor({ timeout: 30000 });
        await wait(2500);
        await shot('02-hub');
        // the free chest and the wheel of the day would come up by themselves
        await page.evaluate((key) => {
          const save = JSON.parse(localStorage.getItem(key));
          save.state.road = { ...save.state.road, opened: 1 };
          save.state.wheel = { ...save.state.wheel, date: new Date().toLocaleDateString('sv') };
          addEventListener('pagehide', () => localStorage.setItem(key, JSON.stringify(save)));
        }, SAVE);
        await page.reload();
        await page.getByText('Tap to start').click({ force: true });
        await page.locator('.gc-play').first().waitFor({ timeout: 30000 });
        await wait(1000);
      });
      for (const [tab, name] of [
        ['LOCKER', '03-locker'],
        ['SHOP', '04-shop'],
        ['PLAY', null],
      ]) {
        await step(tab, async () => {
          await page.locator('.bn-label', { hasText: tab }).click({ force: true });
          await wait(1800);
          if (name) await shot(name);
        });
      }
      await step('home', async () => {
        const need = (n) => page.locator(`.hm-need-${n}`).click({ force: true });
        // rub over Dudley until the tray says something else
        const rub = async (done, most = 500) => {
          const b = await page.locator('.home-view').boundingBox();
          const x = b.x + b.width * 0.5;
          const y = b.y + b.height * 0.38;
          await page.mouse.move(x, y);
          await page.mouse.down();
          for (let i = 0; i < most; i++) {
            await page.mouse.move(x + Math.sin(i * 0.9) * w * 0.2, y + Math.cos(i * 0.23) * h * 0.13);
            await wait(16);
            if (i % 20 === 19 && (await done())) break;
          }
          await page.mouse.up();
        };
        const at = () => page.locator('.hm-wash').count();
        const steps = () => page.locator('.hm-tick').count();
        await page.locator('.bn-label', { hasText: 'HOME' }).click({ force: true });
        await page.locator('.hm-needs').waitFor({ timeout: 30000 });
        await wait(2200);
        await shot('32-home');
        await need('food');
        await wait(1800);
        await page.locator('.hm-food').first().click({ force: true });
        await wait(1500);
        await shot('33-home-eat');
        await wait(3500);
        await need('fun');
        await wait(1800);
        await page.locator('.hm-tile').first().click({ force: true });
        await wait(1500);
        await shot('34-home-play');
        await need('clean');
        await wait(2200);
        await page.locator('.hm-line .btn').click({ force: true });
        await wait(3200);
        await rub(async () => (await steps()) >= 1);
        await shot('35-home-foam');
        await rub(async () => (await steps()) >= 2);
        await wait(1500);
        await rub(async () => (await at()) === 0);
        await wait(2600);
        await shot('36-home-clean');
        if (await at()) throw new Error('the bath did not end');
        await page.getByText('DECORATE', { exact: true }).click({ force: true });
        await wait(1500);
        // the tour greets everybody the first time
        const skip = page.locator('.hd-skip');
        if (await skip.count()) await skip.click({ force: true });
        await wait(700);
        await shot('37-home-decorate');
        await page.getByText('CARE', { exact: true }).click({ force: true });
        await wait(900);
        await need('sleep');
        await wait(2000);
        await page.locator('.hm-line .btn').click({ force: true });
        await wait(4500);
        await shot('38-home-asleep');
        await page.getByText('Wake him').click({ force: true });
        await wait(1500);
        await page.locator('.bn-label', { hasText: 'PLAY' }).click({ force: true });
        await wait(1200);
      });
      await step('leaderboard', async () => {
        await page.getByLabel('Leaderboard').click({ force: true });
        await wait(1800);
        await shot('05-leaderboard');
        for (const [i, g] of ['Blocks', 'Fridge'].entries()) {
          await page.locator('.lb-filters button, .seg button').filter({ hasText: g }).first().click({ force: true, timeout: 3000 });
          await wait(500);
          await shot(`05-leaderboard-${i + 2}`);
        }
        await page.getByLabel('Back').click({ force: true });
        await wait(800);
      });
      // the sandbox has a pretend server: every tab is a device of its own
      await step('backup', async () => {
        const device = async () => {
          const p = await ctx.newPage();
          p.setDefaultTimeout(15000);
          p.on('pageerror', (e) => errors.push(`backup: ${e}`));
          await p.goto(`${base}?sandbox`);
          await p.getByText('Tap to start').click({ force: true });
          await wait(1200);
          return p;
        };
        const see = async (p, name) => {
          await p.screenshot({ path: `${dir}/${name}.png` });
          steps.push(name);
        };
        const old = await device();
        for (let i = 0; i < 6 && !(await old.getByLabel('Player name').isVisible()); i++) {
          await old.locator('.story-card button').click({ force: true });
          await wait(600);
        }
        await old.getByLabel('Player name').fill('Traveller');
        await old.getByLabel('Join').click({ force: true });
        await old.locator('.gc-play').first().waitFor();
        await wait(1500);
        await old.getByLabel('Settings').click({ force: true });
        await wait(700);
        await old.getByText('Show', { exact: true }).click({ force: true });
        await old.getByText('Everything is saved').first().waitFor();
        await wait(900);
        await see(old, '05-dream-code');
        const code = (await old.locator('.bk-code').getAttribute('aria-label')).slice(-14);
        const fresh = await device();
        await fresh.getByText('I already have a dream code').click({ force: true });
        await fresh.getByLabel('Dream code', { exact: true }).fill(code);
        await wait(900);
        await see(fresh, '05-dream-code-2');
        await fresh.getByText('FIND MY DREAM').click({ force: true });
        await fresh.getByText('YES, WAKE HIM UP').waitFor();
        await wait(1200);
        await see(fresh, '05-dream-code-3');
        await fresh.getByText('YES, WAKE HIM UP').click({ force: true });
        await fresh.getByText('Welcome back, Traveller!').waitFor();
        await old.close();
        await fresh.close();
        await page.bringToFront();
      });
      await step('pass', async () => {
        await page.locator('.season-banner').click({ force: true });
        await page.locator('.ps-screen').waitFor({ timeout: 10000 });
        await wait(2600);
        await shot('22-pass');
        await page.locator('.ps-tabs button').nth(1).click({ force: true });
        await wait(700);
        await shot('23-pass-missions');
        await page.getByLabel('Back').click({ force: true });
        await wait(800);
      });
      await step('road', async () => {
        await page.locator('.road-banner').click({ force: true });
        await page.locator('.rd-screen').waitFor({ timeout: 10000 });
        await wait(2200);
        await shot('40-road');
        await page.locator('.rd-tabs button').nth(1).click({ force: true });
        await wait(1200);
        await shot('41-album');
        await page.locator('.al-cover').first().click({ force: true });
        await wait(2600);
        await shot('42-album-page');
        await page.getByLabel('Back').last().click({ force: true });
        await wait(700);
        await page.locator('.rd-tabs button').nth(2).click({ force: true });
        await wait(700);
        await shot('43-road-missions');
        await page.getByLabel('Back').last().click({ force: true });
        await wait(800);
      });
      await step('podium', async () => {
        await page.getByLabel('Leaderboard').click({ force: true });
        await wait(900);
        await page.getByLabel('Decorate my podium').click({ force: true });
        await wait(1500);
        await shot('24-podium-empty');
        await page.getByLabel('Back').last().click({ force: true });
        await wait(600);
        await page.getByLabel('Back').last().click({ force: true });
        await wait(800);
      });
      await step('jump game', async () => {
        await page.locator('.gc-dudleyjump .gc-play').click({ force: true });
        await page.getByText('Touch and drag to steer').waitFor({ timeout: 30000 });
        await wait(1200);
        await shot('06-jump-wait');
        // to and fro over the first steps
        await page.mouse.move(w / 2, h * 0.7);
        await page.mouse.down();
        for (let i = 0; i < 40; i++) await page.mouse.move(w / 2 + Math.sin(i / 7) * w * 0.2, h * 0.7, { steps: 4 });
        await shot('07-jump-game');
        await page.mouse.up();
        if (await page.getByLabel('Pause').isVisible()) {
          await page.getByLabel('Pause').click({ force: true });
          await wait(700);
          await shot('09-pause');
          await page.getByText('Land & leave').click({ force: true });
        } else {
          await page.getByText('All games').waitFor({ timeout: 10000 });
          await wait(3500);
          await shot('08-jump-results');
          await page.getByText('All games').click({ force: true });
        }
        await wait(1500);
      });
      // the announcement of the season comes after the first real result (that jump)
      await step('season', async () => {
        if (
          await page
            .locator('.ss-screen')
            .isVisible()
            .catch(() => false)
        ) {
          await wait(1500);
          await shot('31-season');
          await page.locator('.ss-close').click({ force: true });
          await wait(600);
        }
      });
      await step('rooms game', async () => {
        await page.locator('.gc-dreamrooms .gc-play').click({ force: true });
        await page.locator('.dr-box-hit').waitFor({ timeout: 30000 });
        await wait(3500);
        await shot('10-rooms-game');
        // open the box: its things fly up and float around the room
        await page.locator('.dr-box-hit').dispatchEvent('pointerdown');
        await wait(1400);
        await shot('11-rooms-unpacked');
        await page.getByLabel('Pause').click({ force: true });
        await wait(700);
        await page.getByText('Save & leave').click({ force: true });
        await wait(1500);
      });

      await step('blocks game', async () => {
        await page.locator('.gc-dreamblocks .gc-play').click({ force: true });
        await page.locator('.db-screen').waitFor({ timeout: 30000 });
        await wait(2200);
        await shot('13-blocks-game');
        // drag the middle piece onto the quilt
        const y = h - 90;
        await page.mouse.move(w / 2, y);
        await page.mouse.down();
        await page.mouse.move(w / 2, h * 0.55, { steps: 8 });
        await wait(150);
        await shot('14-blocks-drag');
        await page.mouse.up();
        await wait(900);
        await shot('15-blocks-placed');
        await page.getByLabel('Pause').click({ force: true });
        await wait(700);
        await shot('16-blocks-pause');
        await page.getByText('Save & leave').click({ force: true });
        await wait(1500);
      });
      await step('wars game', async () => {
        await page.locator('.gc-dreamwars .gc-play').click({ force: true });
        await page.getByText('Touch and drag to fly').waitFor({ timeout: 30000 });
        await wait(1200);
        await shot('25-wars-wait');
        // fly to and fro for a while
        await page.mouse.move(w / 2, h * 0.75);
        await page.mouse.down();
        const none = () => page.evaluate(() => document.querySelector('.dw-score b')?.textContent === '0');
        for (let i = 0; i < 26 || (i < 400 && (await none())); i++) await page.mouse.move(w / 2 + Math.sin(i / 9) * w * 0.32, h * 0.72, { steps: 6 });
        await shot('26-wars-game');
        await page.mouse.up();
        await wait(400);
        await page.getByLabel('Pause').click({ force: true });
        await wait(700);
        await shot('27-wars-pause');
        await page.getByText('Land & leave').click({ force: true });
        await wait(1500);
      });
      await step('sort levels', async () => {
        await page.getByLabel('Color Sort levels').click({ force: true });
        await wait(1500);
        await shot('28-sort-levels');
        await page.getByLabel('Back').click({ force: true });
        await wait(800);
      });
      await step('sort game', async () => {
        await page.locator('.gc-colorsort .gc-play').click({ force: true });
        await page.locator('.cs-stage canvas').first().waitFor({ timeout: 30000 });
        await wait(2200);
        await shot('29-sort-game');
        // tap about where the tubes are, one after the other: something gets poured
        for (const [x, y] of [
          [0.2, 0.4],
          [0.2, 0.75],
          [0.5, 0.4],
          [0.5, 0.75],
        ]) {
          await page.mouse.click(w * x, h * y);
          await wait(330);
        }
        await shot('30-sort-pour');
        await wait(1200);
        await page.locator('.hint-btn .btn').click({ force: true });
        await wait(600);
        await shot('44-hint');
        await page.getByText('No thanks').or(page.getByText('I will find it myself')).first().click({ force: true });
        await wait(400);
        await page.getByLabel('Pause').click({ force: true });
        await wait(700);
        await page.getByText('Save & leave').click({ force: true });
        await wait(1500);
      });
      await step('fridge levels', async () => {
        await page.getByLabel('Fridge Dreams levels').click({ force: true });
        await wait(1500);
        await shot('17-fridge-levels');
        await page.getByLabel('Back').click({ force: true });
        await wait(800);
      });
      await step('fridge game', async () => {
        await page.locator('.gc-fridgedreams .gc-play').click({ force: true });
        await page.locator('.fd-stage canvas').waitFor({ timeout: 30000 });
        await wait(3600);
        await shot('18-fridge-game');
        // carry something from the front row of the basket to the lowest shelf
        await page.mouse.move(w * 0.4, h - 78);
        await page.mouse.down();
        await page.mouse.move(w * 0.4, h * 0.6, { steps: 6 });
        await page.mouse.move(w * 0.55, h * 0.52, { steps: 6 });
        await wait(200);
        await shot('19-fridge-drag');
        await page.mouse.up();
        await wait(900);
        await shot('20-fridge-placed');
        await page.getByLabel('Pause').click({ force: true });
        await wait(700);
        await page.getByText('Save & leave').click({ force: true });
        await wait(1500);
        await shot('21-hub-after');
      });

      // a save with some way behind it: open a chest until the cards lie on the table
      await step('chest', async () => {
        await page.evaluate((key) => {
          const save = JSON.parse(localStorage.getItem(key));
          save.state.road = { ...save.state.road, steps: 1400 };
          localStorage.setItem(key, JSON.stringify(save));
        }, SAVE);
        await page.reload();
        await page.getByText('Tap to start').waitFor({ timeout: 30000 });
        await page.getByText('Tap to start').click({ force: true });
        await page.locator('.road-banner').waitFor({ timeout: 30000 });
        await wait(1500);
        await shot('45-hub-chests');
        await page.locator('.road-banner').click({ force: true });
        await wait(1600);
        await page.locator('.rd-panel .btn').first().click({ force: true });
        await page.locator('.chest-stage').waitFor({ timeout: 10000 });
        await wait(1600);
        await shot('46-chest');
        // three taps, the bang, and then the whole show (the button to skip it only comes after the third tap)
        for (let i = 0; i < 3; i++) {
          await page.locator('.is-ready .co-tap').click({ force: true });
          await wait(450);
        }
        await page.locator('.co-tray').waitFor({ timeout: 15000 });
        await wait(700);
        await shot('47-chest-bang');
        await page.locator('.rv-card').first().waitFor({ timeout: 20000 });
        await page.locator('.rv.is-show .rv-stamp').waitFor({ timeout: 10000 });
        await wait(900);
        await shot('48-chest-card');
        await page.locator('.co-row').waitFor({ timeout: 60000 });
        await wait(900);
        await shot('49-chest-table');
        await page.locator('.co-later').first().click({ force: true });
        await wait(700);
        await page.getByLabel('Back').last().click({ force: true });
        await wait(800);
      });

      if (w === VIEWPORTS[0][0] && h === VIEWPORTS[0][1]) {
        await step('offline', async () => {
          const sw = await page.evaluate(async () => {
            if (!('serviceWorker' in navigator)) return 'unsupported';
            const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 15000))]);
            return reg ? 'ready' : 'timeout';
          });
          steps.push(`service worker: ${sw}`);
          await wait(2500); // let the precache finish
          await ctx.setOffline(true);
          await page.reload();
          await page.getByText('Tap to start').waitFor({ timeout: 30000 });
          await page.getByText('Tap to start').click({ force: true });
          await page.locator('.gc-play').first().waitFor({ timeout: 30000 });
          await wait(1500);
          await shot('12-offline-hub');
          await ctx.setOffline(false);
        });
      }
      report.viewports[`${w}x${h}`] = { steps, errors };
      console.log(`${w}x${h}: ${steps.length} steps, ${errors.length} errors${errors.length ? '\n  ' + errors.join('\n  ') : ''}`);
      await ctx.close();
    }),
  );
} finally {
  await browser.close();
  server.close();
}
await writeFile('screenshots/report.json', JSON.stringify(report, null, 2));
console.log('report: screenshots/report.json');
