/**
 * Runs supabase/setup.sql in a real (local, in-memory) Postgres and checks
 * what players can and cannot do. Nothing here touches the internet.
 */
import { beforeAll, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { entryFromRow, leaderboard, rank } from '../src/services/leaderboard';
import { jewelLevel } from '../src/games/jeweldreams/levels';

const path = decodeURIComponent(new URL('../supabase/setup.sql', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');
const ANN = '00000000-0000-4000-8000-00000000000a';
const BOB = '00000000-0000-4000-8000-00000000000b';
let db: PGlite;

/** run something as a signed-in player (or as a visitor) */
async function as<T>(uid: string | null, work: () => Promise<T>): Promise<T> {
  await db.exec(`select set_config('test.uid', '${uid ?? ''}', false); set role ${uid ? 'authenticated' : 'anon'};`);
  try {
    return await work();
  } finally {
    await db.exec('reset role;');
  }
}
const submit = (uid: string | null, payload: unknown) => as(uid, () => db.query('select public.submit_score($1::jsonb)', [JSON.stringify(payload)]));
const row = async (uid: string) => (await as(null, () => db.query<any>('select * from public.leaderboard where player_id = $1', [uid]))).rows[0];
const later = (uid: string, seconds: number) =>
  db.exec(`update public.players set updated_at = now() - interval '${seconds} s' where id = '${uid}'; update public.blocks_results set updated_at = now() - interval '${seconds} s' where player_id = '${uid}';`);

beforeAll(async () => {
  db = new PGlite();
  // the parts of Supabase the script builds on
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    insert into auth.users values ('${ANN}'), ('${BOB}');`);
  const sql = readFileSync(path, 'utf8');
  await db.exec(sql);
  await db.exec(sql); // running it twice must be harmless
});

test('the script knows all 375 levels', async () => {
  expect((await db.query<any>('select count(*)::int as n from public.level_facts')).rows[0].n).toBe(375);
});

test('trophies are worked out by the server and impossible claims are ignored', async () => {
  const jd = jewelLevel(0);
  await submit(ANN, {
    name: '  Ann   Lee ',
    skin: 'cozy',
    accessories: { head: 'pinkBow', neck: 'stolen', tail: 'bowTie' },
    results: [
      { level_id: 'dr-001', challenges: [true, true], time_ms: 60_000, moves: null },
      { level_id: 'dr-002', challenges: [true, true], time_ms: 5, moves: null }, // faster than anybody
      { level_id: 'jd-001', challenges: [true, true], time_ms: 60_000, moves: jd.par },
      { level_id: 'jd-002', challenges: [false, true], time_ms: 60_000, moves: 9999 }, // goal claimed, not met
      { level_id: 'xx-999', challenges: [true, true], time_ms: 60_000, moves: 3 },
      'nonsense',
    ],
    blocks: { points: 6000, best: 900 },
    total_trophies: 99999,
  });
  const r = await row(ANN);
  expect(r).toMatchObject({ name: 'Ann Lee', skin: 'cozy', accessories: { head: 'pinkBow' }, jd_trophies: 70, jd_completed: 2, dr_completed: 1, db_trophies: 100, db_best: 900 });
  expect(r.dr_trophies).toBeGreaterThanOrEqual(35);
  expect(r.total_trophies).toBe(r.dr_trophies + 70 + 100);
});

test('only improvements count, and Dream Blocks points cannot jump', async () => {
  const before = await row(ANN);
  await expect(submit(ANN, { name: 'Ann Lee' })).rejects.toThrow(/slow down/);
  await later(ANN, 100);
  await submit(ANN, {
    name: 'Ann Lee',
    results: [{ level_id: 'jd-001', challenges: [false, false], time_ms: 60_000, moves: 9999 }],
    blocks: { points: 9_000_000, best: 9_000_000 },
  });
  const after = await row(ANN);
  expect(after.jd_trophies).toBe(before.jd_trophies);
  expect(after.db_trophies).toBeGreaterThanOrEqual(200); // 100 s of play at most
  expect(after.db_trophies).toBeLessThan(215);
});

test('a podium keeps its stickers, and only real ones', async () => {
  await later(ANN, 10);
  await submit(ANN, {
    name: 'Ann Lee',
    skin: 'drDuddley',
    accessories: { head: 'ironCrown' },
    podium: [
      { s: 'badFish', x: 50, y: 70, r: -12, z: 150 },
      { s: 'stolen', x: 1, y: 1, r: 0, z: 100 },
      { s: 'kaboom', x: 5000, y: -3, r: 999, z: 1e9 },
      { s: 'portal', x: 'left', y: null, z: '9' },
      'nonsense',
      ...Array.from({ length: 9 }, () => ({ s: 'meow', x: 10, y: 10, r: 0, z: 100 })),
    ],
  });
  const r = await row(ANN);
  expect(r).toMatchObject({ skin: 'drDuddley', accessories: { head: 'ironCrown' } });
  expect(r.podium).toHaveLength(6);
  expect(r.podium.slice(0, 3)).toEqual([
    { s: 'badFish', x: 50, y: 70, r: -12, z: 150 },
    { s: 'kaboom', x: 100, y: 0, r: 180, z: 170 },
    { s: 'portal', x: 50, y: 50, r: 0, z: 100 },
  ]);
  // what the server keeps is exactly what the game shows
  expect(entryFromRow(r, null).podium).toEqual(r.podium);
  // an older version of the game sends no podium: it stays as it was
  await later(ANN, 10);
  await submit(ANN, { name: 'Ann Lee' });
  expect((await row(ANN)).podium).toHaveLength(6);
  await later(ANN, 10);
  await submit(ANN, { name: 'Ann Lee', podium: [] });
  expect((await row(ANN)).podium).toEqual([]);
});

test('visitors can read but nobody can write around the rules', async () => {
  await expect(submit(null, { name: 'Ghost' })).rejects.toThrow(/permission denied/);
  await expect(as(BOB, () => db.exec(`insert into public.players (id, name) values ('${BOB}', 'Bob')`))).rejects.toThrow(/permission denied/);
  await expect(as(BOB, () => db.exec(`update public.level_results set trophies = 40`))).rejects.toThrow(/permission denied/);
  await expect(as(BOB, () => db.exec('delete from public.players'))).rejects.toThrow(/permission denied/);
  await expect(as(BOB, () => db.query('select * from public.level_facts'))).rejects.toThrow(/permission denied/);
  for (const name of ['', 'ab', '12345', 'x'.repeat(17), '<b>hi</b>', 'Hitler', 'f.u.c.k']) await expect(submit(BOB, { name })).rejects.toThrow(/bad name/);
  expect(await row(BOB)).toBeUndefined();
  await submit(BOB, { name: 'Zoë 7', results: 'none', blocks: { points: -5, best: 1 } });
  expect(await row(BOB)).toMatchObject({ name: 'Zoë 7', skin: 'original', total_trophies: 0 });
});

test('the game reads the rows: your own row is marked and the order is right', async () => {
  const rows = (await as(null, () => db.query<any>('select * from public.leaderboard'))).rows;
  const board = rank(rows.map((r) => entryFromRow(r, BOB)), 'all');
  expect(board.map((e) => [e.name, e.isYou, e.rank])).toEqual([
    ['Ann Lee', false, 1],
    ['Zoë 7', true, 2],
  ]);
});

test('without a server the board shows nobody but the player', async () => {
  expect(leaderboard.mode).toBe('offline');
  expect((await leaderboard.fetch('all', null)).entries).toEqual([]);
});
