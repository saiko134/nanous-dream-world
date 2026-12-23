/** Measures the real size of every outdoor model: OUT=<file> gets a json list. */
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { it } from 'vitest';
import { ItemFactory, ITEMS, OUTDOOR } from '../../src/games/dreamrooms/items';

it('measures', () => {
  const f = new ItemFactory({ color: '#fff', art: () => new THREE.Texture() });
  const out: Record<string, { size: number[]; real: number[]; tris: number }> = {};
  for (const k of Object.keys(OUTDOOR)) {
    const g = f.make(k, 0);
    const b = new THREE.Box3().setFromObject(g);
    let tris = 0;
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) tris += (m.geometry.index?.count ?? 0) / 3;
    });
    out[k] = { size: ITEMS[k].size, real: [b.max.x - b.min.x, b.max.y, b.max.z - b.min.z], tris };
  }
  writeFileSync(process.env.OUT!, JSON.stringify(out));
});
