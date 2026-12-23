import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readdirSync, statSync, writeFileSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/**
 * Generates dist/sw.js after the build with a precache list of every emitted
 * file, so all game code and all levels are playable offline after the first
 * visit. Uses relative URLs so the app works from a GitHub Pages subdirectory.
 */
function serviceWorkerPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'nanou-service-worker',
    apply: 'build',
    configResolved(cfg) {
      outDir = cfg.build.outDir;
    },
    closeBundle() {
      const files: string[] = [];
      const walk = (dir: string) => {
        for (const name of readdirSync(dir)) {
          const full = join(dir, name);
          if (statSync(full).isDirectory()) walk(full);
          else files.push(relative(outDir, full).replace(/\\/g, '/'));
        }
      };
      walk(outDir);
      const precache = files
        // every browser with service workers reads woff2, so the .woff fallbacks stay out of the cache
        .filter((f) => f !== 'sw.js' && !f.endsWith('.map') && !f.endsWith('.woff') && !f.startsWith('screenshots/') && !f.startsWith('pics/'))
        .map((f) => './' + f);
      const hash = createHash('sha256');
      for (const f of precache) hash.update(f + statSync(join(outDir, f)).size);
      const version = hash.digest('hex').slice(0, 12);
      const template = readFileSync('src/pwa/sw-template.js', 'utf8');
      // the ready-made pictures: fetched later on, in a quiet moment, and only the ones that are new
      const pics = files.filter((f) => f.startsWith('pics/')).sort((a, b) => Number(b.includes('/cat-')) - Number(a.includes('/cat-')));
      const sw = template
        .replace('__VERSION__', version)
        .replace('__PICS__', JSON.stringify(pics.map((f) => './' + f)))
        .replace('__PRECACHE__', JSON.stringify(['./', ...precache], null, 0));
      writeFileSync(join(outDir, 'sw.js'), sw);
      // eslint-disable-next-line no-console
      console.log(`[sw] precached ${precache.length} files, version ${version}`);
    },
  };
}

export default defineConfig({
  // solving every level takes a while on GitHub's slower machines
  test: { testTimeout: 60000 },
  base: './',
  plugins: [react(), serviceWorkerPlugin()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1500,
    assetsInlineLimit: 0,
  },
  server: { port: 5173 },
  preview: { port: 4173 },
});
