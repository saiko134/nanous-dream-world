/**
 * Shapes, colours and drawings of the outfits are kept under a name and used
 * again. Two different ones under one name would swap in some places and not in
 * others, depending on what was made first.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';

const FILES = ['src/cat', 'src/cat/outfits'].flatMap((d) =>
  readdirSync(d)
    .filter((f) => f.endsWith('.ts'))
    .map((f) => `${d}/${f}`),
);

test.each(['once', 'mat', 'make'])('every name given to %s() stands for one thing', (fn) => {
  const seen = new Map<string, string>();
  const twice: string[] = [];
  for (const f of FILES)
    for (const m of readFileSync(f, 'utf8').matchAll(new RegExp(`\\b${fn}\\('([^']+)',\\s*(.*)`, 'g'))) {
      // the start of the recipe is enough to tell two apart
      const code = m[2].slice(0, 36);
      const had = seen.get(m[1]);
      if (had !== undefined && had !== code && !code.includes('new THREE.BufferGeometry()')) twice.push(`${m[1]} in ${f}`);
      else if (had === undefined) seen.set(m[1], code);
    }
  expect(twice).toEqual([]);
  expect(seen.size).toBeGreaterThan(10);
});
