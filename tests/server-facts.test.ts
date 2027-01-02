/**
 * The leaderboard script (supabase/setup.sql) checks results against a list of
 * facts per level. This test keeps that list in step with the game's levels:
 *   UPDATE_FACTS=1 npx vitest run tests/server-facts.test.ts   rewrites it.
 */
import { expect, test } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { ACCESSORIES, SKINS } from '../src/config/cosmetics';
import { LEVEL_GAMES, levelCount, levelId, type WallId } from '../src/config/games';
import { MAX_PLACED, STICKER_SIZE, STICKERS } from '../src/config/stickers';
import { CARD_STATS, DREAM_MAX } from '../src/services/playerCard';
import { LONDON_STARTS, MOON_ON } from '../src/config/seasons';
import { ENDLESS_MAX_TROPHIES, GOLF_MAX_TROPHIES, GOLF_STARS, POINTS_PER_TROPHY } from '../src/config/rewards';
import { COURSES } from '../src/games/pawgolf/courses';
import { roomLevel } from '../src/games/dreamrooms/levels';
import { fridgeLevel } from '../src/games/fridgedreams/levels';
import { sortLevel } from '../src/games/colorsort/levels';
import { EARLIER_FRIDGE } from './earlierFridge';
import { EARLIER, EARLIER_FROM } from './earlierSort';

const path = (p: string) => decodeURIComponent(new URL(p, import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');
const FILE = path('../supabase/setup.sql');

function facts() {
  const out: Record<string, Record<string, number>> = {};
  // (results of Dream Rooms can still come in, from who was offline for a while)
  for (const g of ['dreamrooms', ...LEVEL_GAMES] as WallId[])
    for (let i = 0; i < levelCount(g); i++) {
      if (g === 'dreamrooms') {
        const r = roomLevel(i);
        // nobody places an object in under ~0.45 s; there is no clock to beat
        out[levelId(g, i)] = { minMs: r.slots.length * 450 };
      } else if (g === 'pawgolf') {
        // one swing and a short roll
        out[levelId(g, i)] = { minMs: 500, minMoves: 1, parMoves: COURSES[i].par };
      } else if (g === 'colorsort') {
        const l = sortLevel(i);
        // a pour joins at most two layers: so many are needed at least
        const layers = l.tubes.reduce((n, t) => n + t.units.filter((c, k) => c !== t.units[k - 1]).length, 0);
        const [least, goal] = EARLIER[i - EARLIER_FROM] ?? [Infinity, 0];
        const minMoves = Math.min(least, layers - l.colors);
        out[levelId(g, i)] = { minMs: minMoves * 250, minMoves, parMoves: Math.max(goal, l.par) };
      } else {
        const l = fridgeLevel(i);
        // every grocery is one drag
        const [least, par] = EARLIER_FRIDGE[i];
        out[levelId(g, i)] = { minMs: Math.min(least, l.things.length * 300), parMs: Math.max(par, l.parMs) };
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
  expect(Object.keys(facts()).length).toBe(650);
  expect(process.env.UPDATE_FACTS ? now : sql).toBe(now);
});

test('the server knows every outfit, accessory and sticker of the game', () => {
  const sql = readFileSync(FILE, 'utf8');
  const list = (from: RegExp) => [...(sql.match(from)?.[1] ?? '').matchAll(/'(\w+)'/g)].map((m) => m[1]).sort();
  expect(list(/all_skins\s+constant text\[\] := array\[([^\]]*)\]/)).toEqual(SKINS.map((s) => s.id).sort());
  expect(list(/all_wear\s+constant text\[\] := array\[([^\]]*)\]/)).toEqual(ACCESSORIES.map((a) => a.id).sort());
  expect(list(/all_stickers\s+constant text\[\] := array\[([^\]]*)\]/)).toEqual(STICKERS.map((s) => s.id).sort());
  expect(JSON.parse(sql.match(/all_dream\s+constant jsonb := '([^']*)'/)![1])).toEqual(DREAM_MAX);
  expect(list(/all_stats\s+constant text\[\] := array\[([^\]]*)\]/)).toEqual([...CARD_STATS].sort());
  expect(sql).toContain(`limit ${MAX_PLACED}\n`.replace('\n', sql.includes('\r\n') ? '\r\n' : '\n'));
  expect(sql).toContain(`least(${STICKER_SIZE.max}, greatest(${STICKER_SIZE.min}, `);
});

test('results of the older mixes of Color Sort keep their star', () => {
  const now = facts();
  expect(EARLIER_FROM + EARLIER.length).toBe(levelCount('colorsort'));
  EARLIER.forEach(([least, goal], k) => {
    const f = now[levelId('colorsort', EARLIER_FROM + k)];
    expect(f.minMoves).toBeLessThanOrEqual(least);
    expect(f.parMoves).toBeGreaterThanOrEqual(Math.max(goal, sortLevel(EARLIER_FROM + k).par));
  });
});

test('the goals leave room above the fastest possible run', () => {
  for (const [id, f] of Object.entries(facts())) {
    if (f.parMs) expect(f.parMs, id).toBeGreaterThan(f.minMs);
    if (f.parMoves) expect(f.parMoves, id).toBeGreaterThan(f.minMoves);
  }
});

test('the database turns points into the same trophies as the game', () => {
  const sql = readFileSync(path('../supabase/setup.sql'), 'utf8');
  // 5,000 until the season of London begins, 10,000 from then on
  expect(sql).toContain(`when now() >= timestamptz '${new Date(LONDON_STARTS).toISOString().slice(0, 19).replace('T', ' ')}+00' then 10000 else 5000 end as top`);
  expect(sql).toContain(`least(${GOLF_MAX_TROPHIES}, t.pg + t.dr) as trophies`);
  expect(sql).toContain(`least(${GOLF_STARS}, coalesce(r.pg_s, 0)`);
  expect(ENDLESS_MAX_TROPHIES).toBe(MOON_ON ? 10000 : 5000);
  expect(sql).toContain(`least(c.top, public.paced(p.id, 'db', coalesce(b.points, 0) / ${POINTS_PER_TROPHY.dreamblocks}))`);
  expect(sql).toContain(`least(c.top, public.paced(p.id, 'dw', coalesce(w.points, 0) / ${POINTS_PER_TROPHY.dreamwars}))`);
  expect(sql).toContain(`least(c.top, public.paced(p.id, 'dj', coalesce(j.points, 0) / ${POINTS_PER_TROPHY.dudleyjump}))`);
});
