/**
 * Writes down what stands where in every Dream Room, to read the levels with a
 * critical eye. Not part of the normal test run:
 *   OUT=rooms.txt FROM=0 TO=25 npx vitest run --config tests/tune/vitest.config.ts rooms
 */
import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { baseRoom, roomDef, roomLevel, roomWorld } from '../../src/games/dreamrooms/levels';
import { furnishRoom } from '../../src/games/dreamrooms/levels/furnish';
import { ITEMS } from '../../src/games/dreamrooms/items';
import { validateRoom } from '../../src/games/dreamrooms/validate';

test(
  'write the rooms down',
  () => {
    const from = Number(process.env.FROM ?? 0);
    const to = Number(process.env.TO ?? 125);
    const out: string[] = [];
    for (let i = from; i < to; i++) {
      let r;
      try {
        r = roomLevel(i);
      } catch (e) {
        const why: string[] = [];
        try {
          furnishRoom(baseRoom(i), roomWorld(i), why);
        } catch {
          /* told below */
        }
        out.push(`${i + 1}. FAILED ${e} ${why.slice(0, 2).join(' | ').slice(0, 260)}`);
        continue;
      }
      const def = roomDef(i);
      const errs = validateRoom(def, roomWorld(i)).filter((x) => x.severity === 'error');
      const all = [...r.fixed, ...r.slots];
      const edge = (s: (typeof all)[number]) => {
        const back = Math.min(s.pos[0] - s.foot[0] / 2, s.pos[2] - s.foot[1] / 2);
        const front = Math.min(r.W - s.pos[0] - s.foot[0] / 2, r.D - s.pos[2] - s.foot[1] / 2);
        return back < 0.25 ? '' : front < 0.3 ? '~' : '*';
      };
      const floor = all.filter((s) => s.depth === 0 && s.mount !== 'wall');
      const wall = all.filter((s) => s.mount === 'wall');
      const kids = new Map<string, string[]>();
      for (const s of all) if (s.parent) kids.set(s.parent, [...(kids.get(s.parent) ?? []), s.kind]);
      const line = (s: (typeof all)[number]) => `${s.kind}${s.mount === 'flat' ? '' : edge(s)}${kids.has(s.id) ? `(${kids.get(s.id)!.join(' ')})` : ''}`;
      out.push(`${i + 1}. ${def.name} [${r.slots.length}]${errs.length ? ' ERRORS ' + errs.map((e) => e.msg).join('; ') : ''}`);
      out.push(`  floor: ${floor.map(line).join(', ')}`);
      if (wall.length) out.push(`  wall: ${wall.map(line).join(', ')}`);
      const deep = all.filter((s) => s.depth > 0 && kids.has(s.id));
      if (deep.length) out.push(`  deeper: ${deep.map(line).join(', ')}`);
    }
    void ITEMS;
    writeFileSync(process.env.OUT ?? 'rooms.txt', out.join('\n'));
  },
  600_000,
);
