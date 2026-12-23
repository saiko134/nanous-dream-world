/**
 * Not a test: writes down what stands in every place (gardens, islands, ships…)
 * and what did not fit. OUT=<file> npx vitest run --config tests/tune/vitest.config.ts places
 */
import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { GAMES, PER_WORLD } from '../../src/config/games';
import { isPlace, placeDef } from '../../src/games/dreamrooms/places';
import { PLACE_RANGES } from '../../src/games/dreamrooms/places/compose';
import { validateRoom } from '../../src/games/dreamrooms/validate';

it('lists the places', () => {
  const out: string[] = [];
  let n = 0;
  GAMES.dreamrooms.worlds.forEach((w, world) =>
    w.levels.forEach((name, i) => {
      n++;
      if (!isPlace(name)) return;
      const why: string[] = [];
      try {
        const t0 = performance.now();
        const def = placeDef(name, world, i / (PER_WORLD - 1), why);
        const ms = Math.round(performance.now() - t0);
        const errs = validateRoom(def, world, PLACE_RANGES[world]).filter((x) => x.severity === 'error');
        const ground = def.items.filter((p) => !p.on);
        out.push(`${n}. ${name} [${def.items.length}] ground ${ground.length} ${ms}ms ${why.join('; ')}`);
        if (process.env.FULL) out.push(`  ${ground.map((p) => { const kids = def.items.filter((q) => q.on === p.id).map((q) => q.k); return p.k + (kids.length ? `(${kids.join(' ')})` : ''); }).join(', ')}`);
        for (const e of errs.slice(0, 6)) out.push(`  ERROR ${e.msg}`);
      } catch (e) {
        out.push(`${n}. ${name} FAILED ${String(e).slice(0, 300)}`);
      }
    }),
  );
  writeFileSync(process.env.OUT ?? 'places.txt', out.join('\n'));
});
