/**
 * The leaderboard script (supabase/setup.sql) checks results against a list of
 * facts per level. This test keeps that list in step with the game's levels:
 *   UPDATE_FACTS=1 npx vitest run tests/server-facts.test.ts   rewrites it.
 */
import { expect, test } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { ACCESSORIES, SKINS } from '../src/config/cosmetics';
import { LEVEL_GAMES, levelCount, levelId } from '../src/config/games';
import { MAX_PLACED, STICKER_SIZE, STICKERS } from '../src/config/stickers';
import { BLOCKS_MAX_TROPHIES, BLOCKS_POINTS_PER_TROPHY } from '../src/config/rewards';
import { roomLevel } from '../src/games/dreamrooms/levels';
import { jewelLevel } from '../src/games/jeweldreams/levels';
import { fridgeLevel } from '../src/games/fridgedreams/levels';

const path = (p: string) => decodeURIComponent(new URL(p, import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');
const FILE = path('../supabase/setup.sql');

function facts() {
  const out: Record<string, Record<string, number>> = {};
  for (const g of LEVEL_GAMES)
    for (let i = 0; i < levelCount(g); i++) {
      if (g === 'dreamrooms') {
        const r = roomLevel(i);
        // nobody places an object in under ~0.45 s; there is no clock to beat
        out[levelId(g, i)] = { minMs: r.slots.length * 450 };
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

/** the facts as the last statement of the script */
function factsSql() {
  const n = (v?: number) => (v === undefined ? 'null' : String(Math.round(v)));
  const rows = Object.entries(facts()).map(([id, f]) => `('${id}',${n(f.minMs)},${n(f.parMs)},${n(f.minMoves)},${n(f.parMoves)})`);
  const lines = [];
  for (let i = 0; i < rows.length; i += 5) lines.push('  ' + rows.slice(i, i + 5).join(', '));
  return `insert into public.level_facts (level_id, min_ms, par_ms, min_moves, par_moves) values\n${lines.join(',\n')}\non conflict (level_id) do update\n  set min_ms = excluded.min_ms, par_ms = excluded.par_ms, min_moves = excluded.min_moves, par_moves = excluded.par_moves;\n`;
}

test('the leaderboard script matches the game levels', () => {
  const sql = readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n');
  const [head, , tail] = sql.split(/-- facts:begin\n|-- facts:end\n/);
  const now = `${head}-- facts:begin\n${factsSql()}-- facts:end\n${tail}`;
  if (process.env.UPDATE_FACTS) writeFileSync(FILE, now);
  expect(Object.keys(facts()).length).toBe(375);
  expect(process.env.UPDATE_FACTS ? now : sql).toBe(now);
});

test('the server knows every outfit, accessory and sticker of the game', () => {
  const sql = readFileSync(FILE, 'utf8');
  const list = (from: RegExp) => [...(sql.match(from)?.[1] ?? '').matchAll(/'(\w+)'/g)].map((m) => m[1]).sort();
  expect(list(/look not in \(([^)]*)\)/)).toEqual(SKINS.map((s) => s.id).sort());
  expect(list(/e\.value in \(([^)]*)\)/)).toEqual(ACCESSORIES.map((a) => a.id).sort());
  expect(list(/->> 's' in \(([^)]*)\)/)).toEqual(STICKERS.map((s) => s.id).sort());
  expect(sql).toContain(`limit ${MAX_PLACED}\n`.replace('\n', sql.includes('\r\n') ? '\r\n' : '\n'));
  expect(sql).toContain(`least(${STICKER_SIZE.max}, greatest(${STICKER_SIZE.min}, `);
});

test('the goals leave room above the fastest possible run', () => {
  for (const [id, f] of Object.entries(facts())) {
    if (f.parMs) expect(f.parMs, id).toBeGreaterThan(f.minMs);
    if (f.parMoves) expect(f.parMoves, id).toBeGreaterThan(f.minMoves);
  }
});

test('the database turns Dream Blocks points into the same trophies as the game', () => {
  const sql = readFileSync(path('../supabase/setup.sql'), 'utf8');
  expect(sql).toContain(`least(${BLOCKS_MAX_TROPHIES}, coalesce(b.points, 0) / ${BLOCKS_POINTS_PER_TROPHY})`);
});
