/**
 * Runs supabase/setup.sql in a real (local, in-memory) Postgres and checks
 * what players can and cannot do. Nothing here touches the internet.
 */
import { beforeAll, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

vi.hoisted(() => {
  const m = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
});
import { totalTrophies, useGame, type SaveState } from '../src/core/store';
import { COLUMN, byHighScore, entryFromRow, leaderboard, myEntry, newPresent, payloadOf, rank, readPace, scoreOf, type BoardFilter } from '../src/services/leaderboard';
import { follow } from '../src/services/leaderboard';
import { cleanGifts, giftOnItsWay, hearGifts, openedGifts } from '../src/core/gifts';
import { readPutBacks } from '../src/core/putBack';
import { useNav } from '../src/app/nav';
import { exportSave, importSave, isLevelUnlocked, loadResume, nextLevelIndex, saveResume } from '../src/core/store';
import { cardOf } from '../src/services/playerCard';
import { levelId } from '../src/config/games';
import { COURSES } from '../src/games/pawgolf/courses';
import { sortLevel } from '../src/games/colorsort/levels';

/** every answer also says how the great clock is doing (tests/bigben.test.ts) */
const CLOCK = expect.objectContaining({ total: expect.any(Number) });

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
  db.exec(['players', 'blocks_results', 'wars_results', 'jump_results'].map((t) => `update public.${t} set updated_at = now() - interval '${seconds} s' where ${t === 'players' ? 'id' : 'player_id'} = '${uid}';`).join(' '));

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

test('the script knows all 635 levels', async () => {
  expect((await db.query<any>('select count(*)::int as n from public.level_facts')).rows[0].n).toBe(635);
});

test('the endless games rank the best run, everything else ranks trophies', () => {
  const of = (name: string, more: object) => entryFromRow({ player_id: name, name, ...more }, null);
  // many small runs, or one great one
  const often = of('Sam', { db_trophies: 4000, db_best: 900, dw_trophies: 3000, dw_best: 12_000, dj_trophies: 50, dj_best: 7000, pg_trophies: 80, total_trophies: 7130 });
  const great = of('Vera', { db_trophies: 60, db_best: 8800, dw_trophies: 90, dw_best: 64_500, dj_trophies: 900, dj_best: 6900, pg_trophies: 40, total_trophies: 1090 });
  const first = (f: BoardFilter) => rank([often, great], f)[0];
  expect(first('dreamblocks')).toMatchObject({ name: 'Vera', score: 8800, rank: 1 });
  expect(first('dreamwars')).toMatchObject({ name: 'Vera', score: 64_500 });
  expect(first('dudleyjump')).toMatchObject({ name: 'Sam', score: 7000 });
  expect(first('pawgolf')).toMatchObject({ name: 'Sam', score: 80 });
  expect(first('all')).toMatchObject({ name: 'Sam', score: 7130 });
  expect((Object.keys(COLUMN) as BoardFilter[]).filter(byHighScore).sort()).toEqual(['dreamblocks', 'dreamwars', 'dudleyjump']);
});

test('trophies are worked out by the server and impossible claims are ignored', async () => {
  await submit(ANN, {
    name: '  Ann   Lee ',
    skin: 'cozy',
    accessories: { head: 'pinkBow', neck: 'stolen', tail: 'bowTie' },
    results: [
      { level_id: 'dr-001', challenges: [true, true], time_ms: 60_000, moves: null },
      { level_id: 'dr-002', challenges: [true, true], time_ms: 5, moves: null }, // faster than anybody
      { level_id: 'jd-001', challenges: [true, true], time_ms: 60_000, moves: 40 }, // a game that is no longer there
      { level_id: 'cs-001', challenges: [true, true], time_ms: 60_000, moves: sortLevel(0).par },
      { level_id: 'cs-002', challenges: [true, true], time_ms: 60_000, moves: sortLevel(1).par + 1 }, // one pour too many
      { level_id: 'cs-003', challenges: [true, true], time_ms: 60_000, moves: 1 }, // cannot be done
      { level_id: 'xx-999', challenges: [true, true], time_ms: 60_000, moves: 3 },
      'nonsense',
    ],
    blocks: { points: 6000, best: 900 },
    wars: { points: 50_200, best: 31_000 },
    jump: { points: 36_050, best: 27_000 },
    total_trophies: 99999,
  });
  const r = await row(ANN);
  expect(r).toMatchObject({ name: 'Ann Lee', skin: 'cozy', accessories: { head: 'pinkBow' }, dr_completed: 1, db_trophies: 352, db_best: 900 });
  expect(r).toMatchObject({ cs_trophies: 75, cs_completed: 2, dw_trophies: 143, dw_best: 31_000, dj_trophies: 122, dj_best: 27_000 });
  expect(r.jd_trophies).toBeUndefined();
  expect(r.dr_trophies).toBeGreaterThanOrEqual(35);
  expect(r.total_trophies).toBe(r.dr_trophies + 122 + 352 + 75 + 143);
  // the game adds them up in the same way
  expect(scoreOf(entryFromRow(r, null), 'all')).toBe(r.total_trophies);
  // the server sorts every list by exactly what the game shows in it
  for (const [f, column] of Object.entries(COLUMN)) expect(scoreOf(entryFromRow(r, null), f as BoardFilter), f).toBe(r[column]);
});

test('only improvements count, and the points of the endless games cannot jump', async () => {
  const before = await row(ANN);
  await expect(submit(ANN, { name: 'Ann Lee' })).rejects.toThrow(/slow down/);
  await later(ANN, 100);
  await submit(ANN, {
    name: 'Ann Lee',
    results: [{ level_id: 'cs-001', challenges: [false, false], time_ms: 60_000, moves: 9999 }],
    blocks: { points: 9_000_000, best: 9_000_000 },
    wars: { points: 9_000_000, best: 9_000_000 },
    jump: { points: 9_000_000, best: 9_000_000 },
  });
  const after = await row(ANN);
  expect(after.cs_trophies).toBe(before.cs_trophies);
  expect(after.db_trophies).toBeGreaterThanOrEqual(705); // 100 s of play at most
  expect(after.db_trophies).toBeLessThan(760);
  expect(after.dw_trophies).toBeGreaterThanOrEqual(214);
  expect(after.dw_trophies).toBeLessThan(227);
  expect(after.dj_trophies).toBeGreaterThanOrEqual(291);
  expect(after.dj_trophies).toBeLessThan(306);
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

test('a profile shows collection and stats, and only real ones', async () => {
  // before their game has sent it there is simply nothing to show
  expect(entryFromRow(await row(ANN), null).card).toBeNull();
  await later(ANN, 10);
  await submit(ANN, {
    name: 'Ann Lee',
    about: {
      tier: 990,
      skins: ['royal', 'stolen', 'cozy', 'royal', { a: 1 }],
      wear: 'pinkBow',
      stickers: ['meow', 7],
      stats: { objects: 120.7, twinkles: -4, lines: 'many', coins: 1e30, timeMs: 3_600_000, hacked: 5 },
      dream: { extra: 12.9, hearts: 99_999, cosy: -5, wishes: '7', hacked: 3 },
      note: '<b>hello</b>',
    },
  });
  const r = await row(ANN);
  expect(r.about).toEqual({
    // (a game from before the notes does not send them: that is none)
    dream: { extra: 12, notes: 0, hearts: 2320, cosy: 0, wishes: 0, plushes: 0, style: 0 },
    tier: 100,
    skins: ['original', 'cozy', 'royal'],
    wear: [],
    stickers: ['meow'],
    stats: { objects: 120, lines: 0, groceries: 0, coins: 1e12, combo: 0, runs: 0, timeMs: 3_600_000, meteors: 0, bosses: 0, wave: 0, tubes: 0, height: 0, stomps: 0, twinkles: 0 },
  });
  const e = entryFromRow(r, null);
  // what the server keeps is exactly what the game shows
  expect(e.card).toEqual(r.about);
  expect(Math.abs(Date.now() - e.joined!)).toBeLessThan(600_000);
  // an older version of the game sends no profile: it stays as it was
  await later(ANN, 10);
  await submit(ANN, { name: 'Ann Lee' });
  expect((await row(ANN)).about).toEqual(r.about);
});

test('what the game sends survives the server unchanged', async () => {
  await later(ANN, 10);
  const save = { ...useGame.getState(), profile: { id: ANN, name: 'Ann Lee', createdAt: 1 }, ownedSkins: ['original', 'dreamer'], ownedAccessories: ['bowTie'], ownedStickers: ['portal'] } as SaveState;
  save.stats = { ...save.stats, objectsPlaced: 44, playTimeMs: 9000 };
  await submit(ANN, payloadOf(save));
  expect(entryFromRow(await row(ANN), ANN).card).toEqual(cardOf(save));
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

test('another pace: what is there stays, what comes after counts half, and nobody else notices', async () => {
  const CAS = '00000000-0000-4000-8000-00000000000c';
  await db.exec(`insert into auth.users values ('${CAS}')`);
  const results = (n: number) => Array.from({ length: n }, (_, i) => ({ level_id: `dr-${String(i + 1).padStart(3, '0')}`, challenges: [true, true], time_ms: 3_000_000, moves: null }));
  const play = (n: number, points: number) => ({ name: 'Cas', results: results(n), blocks: { points, best: 100 }, wars: { points: points * 4, best: 100 }, jump: { points: points * 4, best: 100 } });
  const others = async () => (await as(null, () => db.query<any>('select * from public.leaderboard where player_id <> $1 order by name', [CAS]))).rows;
  const everybody = await others();
  await submit(CAS, play(3, 17_000));
  const before = await row(CAS);
  expect(before).toMatchObject({ dr_trophies: 120, db_trophies: 1000, dw_trophies: 194, dj_trophies: 230 });

  // only the owner of the database can do it, and nobody can look who it is
  await expect(as(CAS, () => db.query("select public.set_pace('Ann Lee', 0.5)"))).rejects.toThrow(/permission denied/);
  await expect(as(BOB, () => db.query('select * from public.trophy_pace'))).rejects.toThrow(/permission denied/);
  await expect(db.query("select public.set_pace('Nobody', 0.5)")).rejects.toThrow(/0 players/);
  await db.query("select public.set_pace('Cas', 0.5)");
  expect(await row(CAS)).toEqual(before);

  // sending the same again changes nothing; new things count half
  await later(CAS, 1000);
  expect(((await submit(CAS, play(3, 17_000))).rows[0] as any).submit_score.pace).toMatchObject({ rate: 0.5, start: { dr: [120, 120], db: [1000, 1000] } });
  expect((await row(CAS)).total_trophies).toBe(before.total_trophies);
  await later(CAS, 1000);
  const sent = (await submit(CAS, { ...play(5, 20_400), name: 'New name' })).rows[0] as any;
  const after = await row(CAS);
  expect(after).toMatchObject({ dr_trophies: 160, db_trophies: 1100, total_trophies: after.dr_trophies + after.db_trophies + after.dw_trophies + after.dj_trophies });
  expect(await others()).toEqual(everybody);

  // the game itself comes to the same numbers
  const save = { ...useGame.getState(), pace: readPace(sent.submit_score.pace), blocks: { ...useGame.getState().blocks, lifetime: 20_400 }, wars: { ...useGame.getState().wars, lifetime: 81_600 }, jump: { ...useGame.getState().jump, lifetime: 81_600 } } as SaveState;
  save.records = Object.fromEntries(results(5).map((r) => [r.level_id, { completed: true, trophies: 40, challenges: [true, true], plays: 1 }])) as SaveState['records'];
  expect(totalTrophies(save)).toBe(after.total_trophies);

  // back to normal: from now on whole again, and nothing is made up for
  await db.query("select public.set_pace('New name', 1)");
  expect((await row(CAS)).total_trophies).toBe(after.total_trophies);
  await later(CAS, 1000);
  await submit(CAS, { ...play(6, 20_400), name: 'New name' });
  expect((await row(CAS)).dr_trophies).toBe(200);

  // everybody else gets no pace at all
  await later(ANN, 10);
  expect(((await submit(ANN, { name: 'Ann Lee' })).rows[0] as any).submit_score).toEqual({ ok: true, clock: CLOCK, player: ANN });
  expect(readPace(undefined)).toBeNull();
});

test('a present for one player: the owner gives it, the game hears of it once, and nobody else does', async () => {
  const DOT = '00000000-0000-4000-8000-00000000000d';
  await db.exec(`insert into auth.users values ('${DOT}')`);
  const sent = async (uid: string, name: string) => ((await submit(uid, { name })).rows[0] as any).submit_score;
  expect(await sent(DOT, 'Dot')).toEqual({ ok: true, clock: CLOCK, player: DOT });
  const board = async () => (await as(null, () => db.query<any>('select * from public.leaderboard order by name'))).rows;
  const before = await board();

  await expect(as(DOT, () => db.query("select public.give_pieces('Dot')"))).rejects.toThrow(/permission denied/);
  await expect(as(DOT, () => db.query('select * from public.chest_presents'))).rejects.toThrow(/permission denied/);
  await expect(db.query("select public.give_pieces('Nobody')")).rejects.toThrow(/0 players/);
  const give = async () => (await db.query<any>("select public.give_pieces('Dot') as id")).rows[0].id as string;
  const id = await give();
  expect(id).toMatch(/^[0-9a-f-]{36}$/);
  // pressing the button twice is not a second present
  expect(await give()).toBe(id);
  expect((await db.query('select * from public.chest_presents')).rows).toHaveLength(1);
  expect(await board()).toEqual(before);

  await later(DOT, 10);
  await later(ANN, 10);
  expect(await sent(DOT, 'Dot')).toEqual({ ok: true, clock: CLOCK, player: DOT, present: id });
  expect(await sent(ANN, 'Ann Lee')).toEqual({ ok: true, clock: CLOCK, player: ANN });

  // the game: new, waiting, unpacked
  expect(newPresent(id, null)).toEqual({ id, open: true });
  expect(newPresent(id, { id, open: true })).toBeNull();
  expect(newPresent(id, { id, open: false })).toBeNull();
  for (const nothing of [undefined, null, '', 7]) expect(newPresent(nothing, null)).toBeNull();
});

test('coins as a present: only the owner gives them, and each present pays once', async () => {
  const GIL = '00000000-0000-4000-8000-0000000000f1';
  await db.exec(`insert into auth.users values ('${GIL}')`);
  const sent = async (uid: string, name: string, extra: object = {}) => ((await submit(uid, { name, levels: [], blocks: {}, ...extra })).rows[0] as any).submit_score;
  expect((await sent(GIL, 'Gil')).gifts).toBeUndefined();

  await expect(as(GIL, () => db.query("select public.give_coins('Gil', 500)"))).rejects.toThrow(/permission denied/);
  await expect(as(null, () => db.query("select public.give_coins('Gil', 500)"))).rejects.toThrow(/permission denied/);
  await expect(as(GIL, () => db.query('select * from public.coin_gifts'))).rejects.toThrow(/permission denied/);
  await expect(as(GIL, () => db.query("insert into public.coin_gifts (player_id, coins) values (auth.uid(), 500)"))).rejects.toThrow(/permission denied/);
  await expect(db.query("select public.give_coins('Nobody', 500)")).rejects.toThrow(/0 players/);
  for (const n of [0, -5, 20001]) await expect(db.query(`select public.give_coins('Gil', ${n})`)).rejects.toThrow(/check constraint/);
  const give = async (n: number) => (await db.query<any>(`select public.give_coins('Gil', ${n}) as id`)).rows[0].id as string;
  const one = await give(1250);
  const two = await give(300);

  await later(GIL, 10);
  await later(ANN, 10);
  const r = await sent(GIL, 'Gil');
  expect(r.gifts).toEqual([{ id: one, coins: 1250 }, { id: two, coins: 300 }]);
  const ann = (await as(null, () => db.query<any>('select name from public.players where id = $1', [ANN]))).rows[0].name;
  // nobody else hears of it, and nobody else can say it was opened
  expect((await sent(ANN, ann, { unpacked: [one] })).gifts).toBeUndefined();

  // the game: Dudley brings them one by one, and hearing it again changes nothing
  const g = () => useGame.getState();
  g().resetAll();
  g().createProfile('Gil');
  useGame.setState({ coins: 100, gifts: hearGifts([], r.gifts) });
  expect(hearGifts(g().gifts, r.gifts)).toBe(g().gifts);
  expect(giftOnItsWay(g().gifts)).toEqual({ id: one, coins: 1250, open: false });
  const earned = g().stats.coinsEarned;
  expect(g().openGift(one)).toBe(true);
  expect(g().openGift(one)).toBe(false);
  expect(g().openGift('nope')).toBe(false);
  expect(g().coins).toBe(1350);
  expect(g().stats.coinsEarned).toBe(earned + 1250);
  expect(giftOnItsWay(g().gifts)?.id).toBe(two);
  // told again before the server knows: still open, no second time
  expect(hearGifts(g().gifts, r.gifts)).toBe(g().gifts);
  expect(openedGifts(g().gifts)).toEqual([one]);

  // also after the save was closed and read again
  const back = exportSave();
  g().resetAll();
  importSave(back);
  expect(g().gifts).toEqual([{ id: one, coins: 1250, open: true }, { id: two, coins: 300, open: false }]);
  expect(g().openGift(one)).toBe(false);

  await later(GIL, 10);
  expect((await sent(GIL, 'Gil', { unpacked: payloadOf(g()).unpacked })).gifts).toEqual([{ id: two, coins: 300 }]);
  await later(GIL, 10);
  for (const unpacked of [[one, two], 'nonsense', 7, [null, {}]]) {
    await later(GIL, 10);
    expect((await sent(GIL, 'Gil', { unpacked })).gifts).toBeUndefined();
  }

  // nonsense is never a present
  for (const bad of [null, 5, {}, [null], [{ id: 1, coins: 5 }], [{ id: 'a', coins: 1e9 }], [{ id: 'a', coins: -5 }], [{ id: 'a', coins: 1.5 }], [{ id: '', coins: 5 }]]) {
    expect(hearGifts([], bad)).toEqual([]);
    expect(cleanGifts(bad)).toEqual([]);
  }
});

test('a game put back to an earlier level: also when the old save keeps coming', async () => {
  const EVE = '00000000-0000-4000-8000-00000000000e';
  await db.exec(`insert into auth.users values ('${EVE}')`);
  const g = () => useGame.getState();
  g().resetAll();
  const rec = { completed: true, trophies: 40, challenges: [true, true] as [boolean, boolean], bestTimeMs: 3_000_000, bestMoves: 60, plays: 1 };
  const ids = (p: string, n: number) => Array.from({ length: n }, (_, i) => `${p}-${String(i + 1).padStart(3, '0')}`);
  const all = [...ids('fd', 47), ...ids('dr', 6), ...ids('cs', 1)];
  useGame.setState({ profile: { id: EVE, name: 'Eve', createdAt: 1 }, coins: 777, records: Object.fromEntries(all.map((id) => [id, rec])) as SaveState['records'] });
  const send = async (save: object = {}) => {
    await later(EVE, 100);
    return ((await submit(EVE, { ...payloadOf(g()), ...save })).rows[0] as any).submit_score;
  };
  const others = async () => (await as(null, () => db.query<any>('select * from public.leaderboard where player_id <> $1 order by name', [EVE]))).rows;
  const everybody = await others();
  expect(await send()).toEqual({ ok: true, clock: CLOCK, player: EVE });
  const before = await row(EVE);
  expect(before).toMatchObject({ fd_completed: 47, dr_completed: 6, cs_completed: 1 });
  const first = (await db.query<any>("select trophies from public.level_results where player_id = $1 and level_id = 'fd-001'", [EVE])).rows[0].trophies;

  // only the owner can do it, for one player who exists, and nobody can look it up
  await expect(as(EVE, () => db.query("select public.put_back('Eve', 'fd', 2)"))).rejects.toThrow(/permission denied/);
  await expect(as(BOB, () => db.query('select * from public.put_backs'))).rejects.toThrow(/permission denied/);
  await expect(db.query("select public.put_back('Nobody', 'fd', 2)")).rejects.toThrow(/0 players/);
  await expect(db.query("select public.put_back('Eve', 'xx', 2)")).rejects.toThrow(/check/);
  expect(await row(EVE)).toEqual(before);

  const did = (await db.query<any>("select public.put_back('Eve', 'fd', 2) as r")).rows[0].r;
  expect(did).toMatchObject({ levels: 46, left: first });
  const after = await row(EVE);
  expect(after).toMatchObject({ fd_completed: 1, fd_trophies: first, dr_trophies: before.dr_trophies, cs_trophies: before.cs_trophies });
  expect(after.total_trophies).toBe(before.total_trophies - before.fd_trophies + first);
  // what there was is kept
  expect((await db.query<any>('select before, followed_at from public.put_backs')).rows).toMatchObject([{ followed_at: null, before: { results: expect.objectContaining({ length: 46 }) } }]);

  // the game still has everything, or is an older version: nothing of it comes back, the other games go on
  const old = await send({ followed: undefined, results: [...payloadOf(g()).results, { level_id: 'dr-007', challenges: [true, true], time_ms: 3_000_000, moves: null }] });
  expect(old.put_back).toEqual([{ id: did.id, game: 'fd', level: 2 }]);
  expect(await row(EVE)).toMatchObject({ fd_completed: 1, fd_trophies: first, dr_completed: 7 });

  // the game follows, but not in the middle of a level
  const back = readPutBacks(old.put_back);
  const wholeSave = exportSave();
  saveResume('fridgedreams', 47, {});
  useNav.setState({ session: { game: 'fridgedreams', level: 47, key: 1 } });
  follow(back);
  follow(back);
  expect(nextLevelIndex(g(), 'fridgedreams')).toBe(47);
  useNav.setState({ session: null });
  const followed = () => {
    expect(nextLevelIndex(g(), 'fridgedreams')).toBe(1);
    expect([0, 1, 2, 46, 47].map((i) => isLevelUnlocked(g(), 'fridgedreams', i))).toEqual([true, true, false, false, false]);
    expect(g()).toMatchObject({ coins: 777, putBacks: [did.id] });
    expect(Object.keys(g().records)).toHaveLength(8);
  };
  followed();
  expect(loadResume('fridgedreams')).toBeNull();

  // from now on everything counts again, and hearing of it once more changes nothing
  useGame.setState({ records: { ...g().records, 'fd-002': rec } as SaveState['records'] });
  await send();
  expect(await row(EVE)).toMatchObject({ fd_completed: 2 });
  expect((await db.query<any>('select followed_at from public.put_backs')).rows[0].followed_at).not.toBeNull();
  follow(back);
  expect(nextLevelIndex(g(), 'fridgedreams')).toBe(2);

  // an old backup from before it: that one has to follow as well
  expect(importSave(wholeSave)).toBe(true);
  expect(nextLevelIndex(g(), 'fridgedreams')).toBe(47);
  follow(readPutBacks((await send()).put_back));
  followed();
  expect(await row(EVE)).toMatchObject({ fd_completed: 2 });

  // and nobody else notices anything
  expect(await others()).toEqual(everybody);
  for (const odd of [undefined, null, 'x', [null], [{ id: 'a', game: 'xx', level: 2 }], [{ id: 'a', game: 'fd', level: 0 }]]) expect(readPutBacks(odd)).toEqual([]);
  g().resetAll();
});

test('put back for who earns at another pace: it goes on at that pace', async () => {
  const FAY = '00000000-0000-4000-8000-00000000000f';
  await db.exec(`insert into auth.users values ('${FAY}')`);
  const results = (n: number) => Array.from({ length: n }, (_, i) => ({ level_id: `dr-${String(i + 1).padStart(3, '0')}`, challenges: [true, true], time_ms: 3_000_000, moves: null }));
  await submit(FAY, { name: 'Fay', results: results(5) });
  await db.query("select public.set_pace('Fay', 0.5)");
  const { id } = (await db.query<any>("select public.put_back('Fay', 'dr', 2) as r")).rows[0].r;
  expect(await row(FAY)).toMatchObject({ dr_trophies: 40, dr_completed: 1 });
  await later(FAY, 100);
  await submit(FAY, { name: 'Fay', results: results(3), followed: [id] });
  expect(await row(FAY)).toMatchObject({ dr_trophies: 80, dr_completed: 3 });
});

test('Dudley Golf carries on with what was earned in Dream Rooms, here and on the server', async () => {
  const IVY = '00000000-0000-4000-8000-000000000010';
  await db.exec(`insert into auth.users values ('${IVY}')`);
  const g = () => useGame.getState();
  g().resetAll();
  const rec = (game: 'dreamrooms' | 'pawgolf', n: number, second = true) =>
    Object.fromEntries(Array.from({ length: n }, (_, i) => [levelId(game, i), { completed: true, trophies: second ? 40 : 35, challenges: [true, second] as [boolean, boolean], plays: 1, bestTimeMs: 3_000_000, bestMoves: game === 'pawgolf' ? COURSES[i].par : undefined }]));
  const send = async (records: SaveState['records']) => {
    useGame.setState({ records, profile: { id: 'ivy', name: 'Ivy', createdAt: 1 } });
    await later(IVY, 100);
    await submit(IVY, payloadOf(g()));
    const r = await row(IVY);
    const mine = myEntry(g())!;
    const theirs = entryFromRow(r, null);
    expect(theirs.trophies.pawgolf).toBe(mine.trophies.pawgolf);
    expect(theirs.stars).toEqual(mine.stars);
    expect([theirs.completed, theirs.rooms, theirs.full, r.total_trophies]).toEqual([mine.completed, mine.rooms, mine.full, totalTrophies(g())]);
    return r;
  };
  expect(await send(rec('dreamrooms', 7, false))).toMatchObject({ pg_trophies: 245, dr_trophies: 245, pg_completed: 0, pg_stars: 17 });
  expect(await send({ ...rec('dreamrooms', 7, false), ...rec('pawgolf', 4) })).toMatchObject({ pg_trophies: 405, pg_completed: 4, pg_stars: 29 });
  expect(await send({ ...rec('dreamrooms', 125), ...rec('pawgolf', 10) })).toMatchObject({ pg_trophies: 5400, dr_trophies: 5000, pg_completed: 10, pg_stars: 450 });
  // one stroke more than the goal: that star is not given
  const one = { level_id: 'pg-001', challenges: [true, true], time_ms: 9000, moves: COURSES[0].par + 1 };
  const JO = '00000000-0000-4000-8000-000000000011';
  await db.exec(`insert into auth.users values ('${JO}')`);
  await submit(JO, { name: 'Liv', results: [one, { ...one, level_id: 'pg-011' }] });
  expect(await row(JO)).toMatchObject({ pg_trophies: 35, pg_completed: 1 });
  // put back in Dudley Golf; and another pace for who had none of it yet
  await db.query("select public.set_pace('Liv', 0.5)");
  await later(JO, 100);
  await submit(JO, { name: 'Liv', results: [one, { ...one, level_id: 'pg-002', moves: COURSES[1].par }] });
  expect(await row(JO)).toMatchObject({ pg_trophies: 55 });
  const back = (await db.query<any>("select public.put_back('Ivy', 'pg', 3) as r")).rows[0].r;
  expect(back).toBeTruthy();
  expect(await row(IVY)).toMatchObject({ pg_completed: 2, dr_completed: 125 });
  g().resetAll();
});

test('a finished level shows what really counts', () => {
  const g = () => useGame.getState();
  g().resetAll();
  const run = { challenges: [true, true] as [boolean, boolean], timeMs: 200_000, hintsUsed: 0 };
  expect(g().completeLevel('pawgolf', 0, run).trophiesGained).toBe(40);
  useGame.setState({ pace: { rate: 0.5, start: { pawgolf: [40, 40] } } });
  expect(g().completeLevel('pawgolf', 1, run).trophiesGained).toBe(20);
  expect(totalTrophies(g())).toBe(60);
  expect(g().completeLevel('pawgolf', 1, run).trophiesGained).toBe(0);
  g().resetAll();
  expect(g().pace).toBeNull();
});
