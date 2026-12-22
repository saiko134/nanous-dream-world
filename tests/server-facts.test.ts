/**
 * The (not deployed) score function checks results against levels.json.
 * This test keeps that file in step with the game's own levels:
 *   UPDATE_FACTS=1 npx vitest run tests/server-facts.test.ts   rewrites it.
 */
import { expect, test } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { LEVEL_GAMES, levelCount, levelId } from '../src/config/games';
import { BLOCKS_MAX_TROPHIES, BLOCKS_POINTS_PER_TROPHY } from '../src/config/rewards';
import { roomLevel } from '../src/games/dreamrooms/levels';
import { jewelLevel } from '../src/games/jeweldreams/levels';
import { fridgeLevel } from '../src/games/fridgedreams/levels';

const path = (p: string) => decodeURIComponent(new URL(p, import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');
const FILE = path('../supabase/functions/submit-score/levels.json');

function facts() {
  const out: Record<string, Record<string, number>> = {};
  for (const g of LEVEL_GAMES)
    for (let i = 0; i < levelCount(g); i++) {
      if (g === 'dreamrooms') {
        const r = roomLevel(i);
        // nobody places an object in under ~0.45 s, and the clock ends the level
        out[levelId(g, i)] = { minMs: r.slots.length * 450, parMs: r.parMs };
      } else if (g === 'jeweldreams') {
        const l = jewelLevel(i);
        // every patch has to be picked up; allow two of them to have merged
        const minMoves = Math.ceil(l.patches / 2);
        out[levelId(g, i)] = { minMs: minMoves * 250, minMoves, parMoves: l.par };
      } else {
        const l = fridgeLevel(i);
        // every grocery is one drag
        out[levelId(g, i)] = { minMs: l.things.length * 300, parMs: l.parMs };
      }
    }
  return out;
}

test('levels.json matches the game levels', () => {
  const now = JSON.stringify(facts(), null, 2) + '\n';
  if (process.env.UPDATE_FACTS) writeFileSync(FILE, now);
  expect(Object.keys(JSON.parse(now)).length).toBe(375);
  expect(readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n')).toBe(now);
});

test('the goals leave room above the fastest possible run', () => {
  for (const [id, f] of Object.entries(facts())) {
    if (f.parMs) expect(f.parMs, id).toBeGreaterThan(f.minMs);
    if (f.parMoves) expect(f.parMoves, id).toBeGreaterThan(f.minMoves);
  }
});

test('the database turns Dream Blocks points into the same trophies as the game', () => {
  const sql = readFileSync(path('../supabase/schema.sql'), 'utf8');
  expect(sql).toContain(`least(${BLOCKS_MAX_TROPHIES}, coalesce(b.points, 0) / ${BLOCKS_POINTS_PER_TROPHY})`);
});
