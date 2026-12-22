// Renders the PWA icons from the dev icon page (#/dev/icon), which composes
// the real 3D cat portrait. Needs the dev server running (npm run dev) and a
// Chromium-based browser (Edge or Chrome).
//
//   node scripts/make-icons.mjs [http://localhost:5173]
//
// Output: public/icons/*.png
import { chromium } from 'playwright-core';
import { mkdirSync, existsSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:5173';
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

const ICONS = [
  { file: 'icon-192.png', size: 192, mask: false },
  { file: 'icon-512.png', size: 512, mask: false },
  { file: 'maskable-192.png', size: 192, mask: true },
  { file: 'maskable-512.png', size: 512, mask: true },
  { file: 'apple-touch-icon.png', size: 180, mask: true },
  { file: 'favicon-48.png', size: 48, mask: false },
];

mkdirSync('public/icons', { recursive: true });
const browser = await chromium.launch({ executablePath, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 700, height: 700 }, deviceScaleFactor: 1 });
  for (const icon of ICONS) {
    await page.goto(`${base}/?sandbox#/dev/icon?size=${icon.size}&mask=${icon.mask ? 1 : 0}`);
    await page.waitForSelector('#icon[data-ready="1"]', { timeout: 30000 });
    await page.waitForTimeout(300);
    await page.locator('#icon').screenshot({ path: `public/icons/${icon.file}` });
    console.log('wrote public/icons/' + icon.file);
  }
} finally {
  await browser.close();
}
