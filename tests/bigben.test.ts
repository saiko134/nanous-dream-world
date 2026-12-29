/**
 * Wake Big Ben: one clock that everybody turns together. The rules of the game,
 * and supabase/setup.sql in a real (local, in-memory) Postgres.
 */
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

vi.hoisted(() => {
  const m = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
});
import { BEN, BEN_GONE, CLOCK_HOURS, POINTS_PER_COG } from '../src/config/bigben';
import { ACCESSORY_MAP } from '../src/config/cosmetics';
import { CLOCK_DECOR, FURN_MAP } from '../src/config/furniture';
import { LONDON_ENDS, LONDON_STARTS } from '../src/config/seasons';
import { STICKER_MAP } from '../src/config/stickers';
import { updatesAt } from '../src/config/updates';
import { cleanBen, cogsFor, cogsOfRun, freshBen, heard, hidesPrize, hourOf, hoursWaiting, isThere, isTicking, openHours, readClock, totalOf, turnByLevel, turnByPoints } from '../src/core/bigben';
import { have } from '../src/core/layout';
import { useGame } from '../src/core/store';
import { helpersNow, hearClock, readHelpers, useClockHelpers } from '../src/services/bigben';
import { payloadOf } from '../src/services/leaderboard';

const DAY = 86400_000;
const on = BEN.starts + 2 * DAY;
const RUN = { challenges: [true, true] as [boolean, boolean], timeMs: 60_000, hintsUsed: 0 };
const g = () => useGame.getState();

describe('the clock', () => {
  test('runs for ten days, inside the season of London', () => {
    expect(BEN.starts).toBeGreaterThan(LONDON_STARTS);
    expect(BEN.ends).toBeLessThan(LONDON_ENDS);
    expect((BEN.ends - BEN.starts) / DAY).toBeCloseTo(10.375, 2);
    // a Sunday morning, and a Wednesday evening
    const at = (t: number) => new Date(t).toLocaleString('en-GB', { timeZone: 'Europe/Amsterdam', weekday: 'long', hour: '2-digit', minute: '2-digit' });
    expect(at(BEN.starts)).toMatch(/Sunday.*11:00/);
    expect(at(BEN.ends)).toMatch(/Wednesday.*20:00/);
  });

  test('takes everybody together about a week', () => {
    // what all players turned in a day around Christmas 2026, worked out with the same rules, and about half of it on a school day
    const holiday = 400;
    const school = 210;
    expect(BEN.goal / holiday).toBeGreaterThan(5.5);
    const week = 3 * holiday + 5 * school;
    expect(week).toBeLessThan(BEN.goal);
    // and it can be done before the end, also when it gets quieter after New Year
    expect(5 * holiday + 6 * school).toBeGreaterThan(BEN.goal);
  });

  test('strikes twelve times, with a present every time that really exists', () => {
    expect(CLOCK_HOURS.map((h) => h.hour)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    const cogs = CLOCK_HOURS.map((h) => cogsFor(h, BEN.goal));
    expect(cogs.at(-1)).toBe(BEN.goal);
    // every next hour asks for a little more
    const steps = cogs.map((c, i) => c - (cogs[i - 1] ?? 0));
    steps.forEach((s, i) => expect(s).toBeGreaterThanOrEqual(steps[i - 1] ?? 0));
    for (const r of CLOCK_HOURS.flatMap((h) => h.rewards)) {
      if (r.kind === 'accessory') expect(ACCESSORY_MAP[r.id].from).toBe('clock');
      if (r.kind === 'sticker') expect(STICKER_MAP[r.id].from).toBe('clock');
      if (r.kind === 'decor') expect(FURN_MAP[r.id].from).toContain('Big Ben');
      expect(r.kind).not.toBe('skin');
    }
    expect(hourOf(cogs[0] - 1, BEN.goal)).toBe(0);
    expect(hourOf(cogs[0], BEN.goal)).toBe(1);
    expect(hourOf(BEN.goal * 3, BEN.goal)).toBe(12);
  });

  test('a level is one cog, once, and only while the clock runs', () => {
    const b = freshBen();
    expect(isTicking(b, BEN.starts - 1)).toBe(false);
    expect(turnByLevel(b, 'dr-001', BEN.starts - 1)).toBe(b);
    const one = turnByLevel(b, 'dr-001', on);
    expect(one.cogs).toBe(1);
    expect(turnByLevel(one, 'dr-001', on)).toBe(one);
    expect(turnByLevel(one, 'cs-001', on).cogs).toBe(2);
    expect(turnByLevel(one, 'cs-001', BEN.ends)).toBe(one);
  });

  test('points turn cogs too, and nothing gets lost between two of them', () => {
    let b = freshBen();
    for (let i = 0; i < 10; i++) b = turnByPoints(b, 'dreamblocks', 250, on);
    expect(b.cogs).toBe(Math.floor(2500 / POINTS_PER_COG.dreamblocks));
    expect(b.part.dreamblocks).toBe(2500 % POINTS_PER_COG.dreamblocks);
    // a run knows what it turned
    let run = b;
    for (const p of [90, 333, 1200, 4]) run = turnByPoints(run, 'dreamblocks', p, on);
    expect(cogsOfRun(run, 'dreamblocks', 90 + 333 + 1200 + 4)).toBe(run.cogs - b.cogs);
    expect(turnByPoints(b, 'dreamwars', 15000, BEN.starts - 1)).toBe(b);
  });

  test('the cogs of the others and your own make one number that never goes back', () => {
    let b = turnByLevel(turnByLevel(freshBen(), 'dr-001', on), 'dr-002', on);
    expect(totalOf(b)).toBe(2);
    b = heard(b, { total: 100, mine: 0, facts: null });
    expect(totalOf(b)).toBe(102);
    b = heard(b, { total: 105, mine: 2, facts: null });
    expect(totalOf(b)).toBe(105);
    expect(heard(b, { total: 90, mine: 1, facts: null })).toBe(b);
    // a save that woke up on another device keeps what the server knows of you
    expect(heard(freshBen(), { total: 105, mine: 2, facts: null })).toMatchObject({ cogs: 2, sent: 2, total: 105 });
  });

  test('the owner can move the goal and the days', () => {
    const facts = { starts: BEN.starts - DAY, ends: BEN.ends + DAY, goal: 1000 };
    const b = heard(freshBen(), { total: 250, mine: 0, facts });
    expect(readClock(b)).toMatchObject({ hour: 5, goal: 1000, left: 80 });
    expect(isTicking(b, BEN.ends + 1000)).toBe(true);
    expect(isTicking(b, BEN.starts - 1000)).toBe(true);
  });

  test('presents wait until they are unpacked', () => {
    const b = { ...freshBen(), total: 310 };
    expect(hoursWaiting(b, on).map((h) => h.hour)).toEqual([1, 2, 3]);
    expect(hoursWaiting(openHours(b, [2]), on).map((h) => h.hour)).toEqual([1, 3]);
    expect(hoursWaiting(b, BEN.starts - 1)).toEqual([]);
    expect(hoursWaiting(b, BEN.ends + 1).length).toBe(3);
  });

  test('nobody hears a word about it before it begins', () => {
    const b = freshBen();
    const early = BEN.starts - 1000;
    expect(isThere(b, early)).toBe(false);
    expect(isThere(b, on)).toBe(true);
    // when it has stopped it stays for a while, for who still has a present in it
    expect(isThere(b, BEN.ends + DAY)).toBe(true);
    expect(isThere(b, BEN_GONE)).toBe(false);
    for (const [id] of CLOCK_DECOR) {
      expect([hidesPrize(b, id, 0, early), hidesPrize(b, id, 0, on), hidesPrize(b, id, 0, BEN_GONE), hidesPrize(b, id, 1, BEN_GONE)]).toEqual([true, false, true, false]);
    }
    expect(hidesPrize(b, 'moonThrone', 0, early)).toBe(false);
    expect(updatesAt(early).some((u) => u.from && /Big Ben/.test(JSON.stringify(u)))).toBe(false);
    expect(updatesAt(on).find((u) => u.version === '2.7.0')).toMatchObject({ title: 'Wake Big Ben together', show: { to: { kind: 'clock' } } });
  });

  test('a strange save does no harm', () => {
    expect(cleanBen(undefined)).toEqual(freshBen());
    expect(cleanBen({ id: 'another', cogs: 50 })).toEqual(freshBen());
    expect(cleanBen({ id: BEN.id, cogs: -3, done: ['a', 'a', 7], opened: [1, 1, 99, 'x'], total: Infinity, part: { dreamblocks: 1e9 }, facts: { starts: 5 } })).toEqual({ ...freshBen(), done: ['a'], opened: [1], part: { dreamblocks: 599 } });
  });
});

describe('in the game', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: on, toFake: ['Date'] });
    useGame.setState({ ...useGame.getInitialState() });
    g().createProfile('Mila');
  });

  test('playing turns the clock, and the results say so', () => {
    expect(g().completeLevel('dreamrooms', 0, RUN).cogs).toBe(1);
    expect(g().completeLevel('dreamrooms', 0, RUN).cogs).toBe(0);
    g().scoreJump(14000, 0, 0);
    g().scoreJump(17000, 0, 0);
    expect(g().finishJump({ points: 31000, height: 10, stomps: 0, twinkles: 0, timeMs: 1000 }).cogs).toBe(2);
    expect(g().ben.cogs).toBe(3);
    expect(payloadOf(g())).toMatchObject({ clock: { id: BEN.id, cogs: 3 } });
  });

  test('every hour gives its present once', () => {
    useGame.setState({ ben: { ...freshBen(), total: BEN.goal } });
    const { coins } = g();
    for (const h of CLOCK_HOURS) expect(g().openHour(h.hour)).toEqual(h.rewards);
    expect(g().openHour(1)).toBeNull();
    const money = CLOCK_HOURS.flatMap((h) => h.rewards).reduce((n, r) => n + (r.kind === 'coins' ? r.amount : 0), 0);
    expect(g().coins).toBe(coins + money);
    expect(g().ownedAccessories).toContain('clockWings');
    expect(g().ownedStickers).toContain('teamCog');
    expect(have(g().home, 'bbTower')).toBe(1);
    expect(have(g().home, 'bbCogs')).toBe(1);
    expect(g().road.gifts).toEqual(['small', 'big', 'big', 'week3']);
  });

  test('what nobody unpacked is put away after the season', () => {
    const merge = useGame.persist.getOptions().merge!;
    const save = { ...JSON.parse(JSON.stringify(g())), ben: { ...freshBen(), total: 700, opened: [1] } };
    expect((merge(save, useGame.getInitialState()) as any).ownedStickers).not.toContain('teamCog');
    vi.setSystemTime(BEN_GONE + 1000);
    const later = merge(save, useGame.getInitialState()) as ReturnType<typeof g>;
    expect(later.ownedStickers).toContain('teamCog');
    expect(later.coins).toBe(g().coins + 500);
    expect(later.ben.opened).toEqual([1, 2, 3, 4, 5]);
    // and only once
    expect((merge(JSON.parse(JSON.stringify(later)), useGame.getInitialState()) as any).coins).toBe(later.coins);
  });

  test('the list has everybody in it, and you with what you wear right now', () => {
    g().completeLevel('dreamrooms', 0, RUN);
    hearClock({ id: BEN.id, starts: BEN.starts, ends: BEN.ends, goal: 2500, total: 12, mine: 0, helpers: [{ id: 'x', name: 'Sam', skin: 'royal', accessories: {}, cogs: 12 }, { id: 'y', name: 'Eve', skin: 'nonsense', cogs: 'many' }] }, 'me');
    expect(helpersNow(useClockHelpers.getState().helpers, g()).map((h) => [h.name, h.cogs, h.isYou])).toEqual([['Sam', 12, false], ['Mila', 1, true]]);
    expect(totalOf(g().ben)).toBe(13);
    expect(readHelpers('nonsense', null)).toEqual([]);
    // another clock is none of our business
    const before = g().ben;
    hearClock({ id: 'other', total: 9999 }, 'me');
    expect(g().ben).toBe(before);
  });
});

/* ---------------- the server ---------------- */

const path = decodeURIComponent(new URL('../supabase/setup.sql', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');
const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const [MILA, SAM, NOOR] = [id(1), id(2), id(3)];
let db: PGlite;
async function as<T>(uid: string | null, work: () => Promise<T>): Promise<T> {
  await db.exec(`select set_config('test.uid', '${uid ?? ''}', false); set role ${uid ? 'authenticated' : 'anon'};`);
  try {
    return await work();
  } finally {
    await db.exec('reset role;');
  }
}
const send = async (uid: string, name: string, clock?: unknown) => {
  // (nobody may send twice in the same moment)
  await db.exec(`update public.players set updated_at = now() - interval '1 min' where id = '${uid}'`);
  return (await as(uid, () => db.query<any>('select public.submit_score($1::jsonb) as r', [JSON.stringify({ name, skin: 'original', accessories: {}, results: [], clock })]))).rows[0].r;
};
const look = async (uid: string) => (await as(uid, () => db.query<any>('select public.great_clock() as r'))).rows[0].r;
/** the clock began this long ago */
const began = (hours: number, length = 240) => db.exec(`update public.great_clocks set starts = now() - interval '${hours} h', ends = now() - interval '${hours} h' + interval '${length} h', goal = 2500;`);
const wait = (uid: string, seconds: number) => db.exec(`update public.clock_cogs set updated_at = updated_at - interval '${seconds} s' where player_id = '${uid}';`);

describe('on the server', () => {
  beforeAll(async () => {
    vi.useRealTimers();
    db = new PGlite();
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth; create table auth.users (id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
      grant usage on schema auth, public to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
      alter default privileges in schema public grant all on tables to anon, authenticated;
      insert into auth.users values ('${MILA}'), ('${SAM}'), ('${NOOR}');`);
    const sql = readFileSync(path, 'utf8');
    await db.exec(sql);
    // the same days and the same goal as the game itself
    expect((await db.query<any>('select id, extract(epoch from starts) * 1000 as s, extract(epoch from ends) * 1000 as e, goal from public.great_clocks')).rows.map((r) => [r.id, Number(r.s), Number(r.e), r.goal])).toEqual([[BEN.id, BEN.starts, BEN.ends, BEN.goal]]);
    // running the script again leaves a clock alone that the owner has changed
    await db.exec(`update public.great_clocks set goal = 3000;`);
    await db.exec(sql);
    expect((await db.query<any>('select goal from public.great_clocks')).rows).toEqual([{ goal: 3000 }]);
  });

  test('nothing counts before it begins', async () => {
    await db.exec(`update public.great_clocks set starts = now() + interval '1 h', ends = now() + interval '100 h', goal = 2500;`);
    const r = await send(MILA, 'Mila', { id: BEN.id, cogs: 40 });
    expect(r.ok).toBe(true);
    expect(r.clock).toMatchObject({ id: BEN.id, total: 0, mine: 0, helpers: [], goal: 2500 });
  });

  test('everybody turns the same clock, and everybody sees who did', async () => {
    await began(47);
    await send(MILA, 'Mila', { id: BEN.id, cogs: 40 });
    await send(SAM, 'Sam', { id: BEN.id, cogs: 65 });
    const r = await send(NOOR, 'Noor');
    expect(r.clock.total).toBe(105);
    expect(r.clock.mine).toBe(0);
    expect(r.clock.helpers.map((h: any) => [h.name, h.cogs])).toEqual([['Sam', 65], ['Mila', 40]]);
    expect((await look(SAM)).clock).toMatchObject({ mine: 65, total: 105 });
    // the game understands the answer
    expect(readHelpers(r.clock.helpers, SAM).find((h) => h.isYou)?.name).toBe('Sam');
    expect(r.clock.starts).toBeGreaterThan(Date.now() - 49 * 3600_000);
  });

  test('cogs never go back, and only as fast as somebody can play', async () => {
    expect((await send(MILA, 'Mila', { id: BEN.id, cogs: 3 })).clock.mine).toBe(40);
    // five at once is fine, thousands are not
    expect((await send(MILA, 'Mila', { id: BEN.id, cogs: 9000 })).clock.mine).toBe(45);
    await wait(MILA, 600);
    expect((await send(MILA, 'Mila', { id: BEN.id, cogs: 80 })).clock.mine).toBe(80);
    // no more than 300 for every day
    await wait(MILA, 200000);
    expect((await send(MILA, 'Mila', { id: BEN.id, cogs: 9000 })).clock.mine).toBe(600);
    for (const cogs of ['50', -4, null, 1e300]) expect((await send(SAM, 'Sam', { id: BEN.id, cogs })).ok).toBe(true);
    expect((await send(SAM, 'Sam', { id: 'another', cogs: 200 })).clock.mine).toBeLessThan(75);
  });

  test('what was played in the last minutes may come in later, but not the next day', async () => {
    const had = (await look(NOOR)).clock.mine;
    expect(had).toBe(0);
    await began(241);
    expect((await send(NOOR, 'Noor', { id: BEN.id, cogs: 12 })).clock.mine).toBe(12);
    await began(253);
    await wait(NOOR, 9000);
    expect((await send(NOOR, 'Noor', { id: BEN.id, cogs: 30 })).clock.mine).toBe(12);
    // an older game that knows nothing about a clock
    expect((await send(NOOR, 'Noor')).ok).toBe(true);
  });

  test('nobody can reach the tables, and visitors see nothing', async () => {
    for (const t of ['great_clocks', 'clock_cogs']) {
      await expect(as(MILA, () => db.query(`select * from public.${t}`))).rejects.toThrow(/permission denied/);
      await expect(as(null, () => db.query(`select * from public.${t}`))).rejects.toThrow(/permission denied/);
    }
    await expect(as(MILA, () => db.query(`select public.clock_now('${MILA}')`))).rejects.toThrow(/permission denied/);
    await expect(as(null, () => db.query('select public.great_clock()'))).rejects.toThrow(/permission denied/);
  });
});
