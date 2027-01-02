/**
 * Dudley's moon, the way to 100%: what counts, what it brings, and that the
 * server (supabase/setup.sql, in a local Postgres) comes to the same number.
 */
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

vi.hoisted(() => {
  // the season of the moon has begun
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.UTC(2027, 0, 5, 12));
  const m = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
});
import { SEASONS, TIERS, leftBehind, tiersOf } from '../src/config/battlepass';
import { ACCESSORIES, ACCESSORY_MAP, SKINS, SKIN_MAP } from '../src/config/cosmetics';
import { FURN_MAP, PLUSHES, WISHES } from '../src/config/furniture';
import { ENDLESS_GAMES, LEVEL_GAMES, levelCount, levelId } from '../src/config/games';
import { MOON_STEPS, PART_IDS, RANKS, WEIGHT, openedFlag, reachedFlag } from '../src/config/moon';
import { ENDLESS_MAX_TROPHIES, POINTS_PER_TROPHY } from '../src/config/rewards';
import { LONDON_STARTS, MOON_ON } from '../src/config/seasons';
import { STICKERS } from '../src/config/stickers';
import { STYLE_EXTRAS } from '../src/config/style';
import { updatesAt } from '../src/config/updates';
import { NOTE_LEVELS, noteFlag } from '../src/games/fridgedreams/notePrizes';
import { BEN } from '../src/config/bigben';
import { OF, factsOf, moonFrom, moonOf, rankAt, rankOf, waitingSteps, watchMoon, type MoonFacts } from '../src/core/moon';
import { gameTrophies, useGame, type SaveState } from '../src/core/store';
import { ART_COUNT, WISH_LEVELS, artFlag, starFlag } from '../src/games/colorsort/special';
import { entryFromRow, myEntry, payloadOf } from '../src/services/leaderboard';
import { DREAM_MAX } from '../src/services/playerCard';
import { have } from '../src/core/layout';

const g = useGame.getState;
const start = g();
const everything: MoonFacts = {
  stars: { pawgolf: OF.pawgolf, colorsort: OF.colorsort, fridgedreams: OF.fridgedreams },
  trophies: { dreamblocks: 10_000, dreamwars: 10_000, dudleyjump: 10_000 },
  hearts: OF.friend,
  cosy: OF.house,
  wishes: WISHES.length,
  plushes: PLUSHES.length,
  things: 75,
};

/** a repeatable dream in which about this part (0 to 1) of everything is done */
function dream(seed: number, k: number): SaveState {
  let n = seed * 9301 + 7;
  const rnd = () => ((n = (n * 16807) % 2147483647) & 0xffff) / 0x10000;
  const some = <T>(list: readonly T[]) => list.filter(() => rnd() < k);
  const records: SaveState['records'] = {};
  for (const game of [...LEVEL_GAMES, 'dreamrooms'] as const)
    for (let i = 0; i < levelCount(game); i++)
      if (rnd() < k) {
        const challenges: [boolean, boolean] = [rnd() < 0.3 + k, rnd() < k];
        records[levelId(game, i)] = { completed: true, trophies: 30 + 5 * +challenges[0] + 5 * +challenges[1], challenges, bestTimeMs: 90_000, plays: 1 } as SaveState['records'][string];
      }
  const run = (game: (typeof ENDLESS_GAMES)[number]) => ({ lifetime: Math.floor(rnd() * k * 13_000 * POINTS_PER_TROPHY[game]), best: 10 });
  return {
    ...start,
    profile: { id: `00000000-0000-4000-8000-${String(seed).padStart(12, '0')}`, name: `Player ${seed}`, createdAt: 1 },
    records,
    flags: Object.fromEntries([...some(WISH_LEVELS).map((l) => [starFlag(l), true]), ...some(Array.from({ length: ART_COUNT }, (_, i) => i)).map((i) => [artFlag(i), true]), ...some([...NOTE_LEVELS]).map((l) => [noteFlag(l), true])]),
    blocks: { ...start.blocks, ...run('dreamblocks') },
    wars: { ...start.wars, ...run('dreamwars') },
    jump: { ...start.jump, ...run('dudleyjump') },
    ownedSkins: ['original', ...some(SKINS.slice(1)).map((s) => s.id)],
    ownedAccessories: some(ACCESSORIES).map((a) => a.id),
    ownedStickers: some(STICKERS).map((s) => s.id),
    ownedStyle: some(STYLE_EXTRAS).map((s) => s.id),
    home: { ...start.home, hearts: rnd() * k * 3000, cosy: Math.floor(rnd() * k * 2800), wishes: some(WISHES).map((w) => w.id), owned: [...start.home.owned, ...some(PLUSHES).map((p) => p.id)] },
  };
}

describe('how full it is', () => {
  test('the parts make 100 together, and nothing in it can run out', () => {
    expect(MOON_ON).toBe(true);
    expect(PART_IDS.reduce((n, id) => n + WEIGHT[id], 0)).toBe(100);
    expect(OF).toEqual({ pawgolf: 450, colorsort: 828, fridgedreams: 800, dreamblocks: 10_000, dreamwars: 10_000, dudleyjump: 10_000, friend: 2320, house: 2230, wishes: 33, things: 75 });
    expect(ENDLESS_MAX_TROPHIES).toBe(10_000);
    // what goes away again with a season is never needed for the 75
    const passing = new Set(Object.values(SEASONS).flatMap((s) => tiersOf(s).flatMap((t) => ('id' in t.reward ? [t.reward.id as string] : []))));
    const always = [...SKINS.slice(1), ...ACCESSORIES, ...STICKERS, ...STYLE_EXTRAS].filter((x) => !passing.has(x.id));
    expect(always.length).toBeGreaterThanOrEqual(75);
  });

  test('empty is 0, everything is exactly 100%, and one step short of it is not', () => {
    const none = moonFrom({ stars: { pawgolf: 0, colorsort: 0, fridgedreams: 0 }, trophies: { dreamblocks: 0, dreamwars: 0, dudleyjump: 0 }, hearts: 0, cosy: 0, wishes: 0, plushes: 0, things: 0 });
    expect(none.full).toBe(0);
    expect(moonFrom(everything).full).toBe(10_000);
    expect(moonFrom({ ...everything, things: 500, hearts: 99_999 }).full).toBe(10_000);
    expect(moonFrom({ ...everything, trophies: { ...everything.trophies, dreamwars: 9999 } }).full).toBe(9999);
    expect(moonFrom({ ...everything, stars: { ...everything.stars, colorsort: OF.colorsort - 1 } }).full).toBe(9997);
    // nonsense in a save counts for nothing
    expect(moonFrom({ ...everything, hearts: NaN, cosy: -8 }).full).toBe(9000);
  });

  test('the stars of Dream Rooms still count, now for Dudley Golf', () => {
    const rooms = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [levelId('dreamrooms', i), { completed: true, trophies: 40, challenges: [true, true] as [boolean, boolean], plays: 1 }]));
    const golf = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [levelId('pawgolf', i), { completed: true, trophies: 40, challenges: [true, true] as [boolean, boolean], plays: 1 }]));
    const stars = (records: SaveState['records']) => factsOf({ ...start, records }).stars.pawgolf;
    expect([stars({}), stars(golf(10)), stars(rooms(125)), stars({ ...rooms(125), ...golf(10) })]).toEqual([0, 30, 450, 450]);
    // whoever had a part of the rooms keeps at least that part
    for (let n = 0; n <= 125; n++) expect(stars(rooms(n)) / 450).toBeGreaterThanOrEqual((n * 3) / 375);
    expect(gameTrophies({ ...start, records: { ...rooms(125), ...golf(10) } }, 'pawgolf')).toBe(5400);
    expect(gameTrophies({ ...start, records: rooms(125) }, 'pawgolf')).toBe(5000);
  });

  test('every little step makes it fuller, never emptier', () => {
    let before = -1;
    for (let k = 0; k <= 60; k++) {
      const part = (n: number) => Math.floor((n * k) / 60);
      const now = moonFrom({
        stars: { pawgolf: part(450), colorsort: part(828), fridgedreams: part(800) },
        trophies: { dreamblocks: part(10_000), dreamwars: part(10_000), dudleyjump: part(10_000) },
        hearts: part(2320), cosy: part(2230), wishes: part(27), plushes: part(6), things: part(75),
      }).full;
      expect(now).toBeGreaterThan(before);
      before = now;
    }
    expect(before).toBe(10_000);
  });
});

describe('the ranks', () => {
  beforeEach(() => useGame.setState({ ...start, profile: { id: 'x', name: 'Mila', createdAt: 1 } }));

  test('five of them, each with something of its own', () => {
    expect(MOON_STEPS.map((s) => s.at)).toEqual([20, 40, 60, 80, 100]);
    expect([0, 1999, 2000, 3999, 4000, 6000, 8000, 9999, 10_000].map(rankAt)).toEqual([0, 0, 1, 1, 2, 3, 4, 4, 5]);
    expect(RANKS).toHaveLength(6);
    MOON_STEPS.forEach((s, i) => {
      // nowhere to buy and nowhere else to win
      if (s.prize.kind === 'skin') expect(SKIN_MAP[s.prize.id].unlock.type).toBe('moon');
      else expect(ACCESSORY_MAP[s.prize.id]).toMatchObject({ from: 'moon', price: null });
      expect(FURN_MAP[s.decor].price).toBeNull();
      expect(FURN_MAP[s.decor].from).toBeTruthy();
      if (i) expect(s.coins).toBeGreaterThan(MOON_STEPS[i - 1].coins);
    });
  });

  test('a reward opens once, only when it was reached, and a rank stays', () => {
    const stop = watchMoon();
    stop();
    expect(g().openMoon(20)).toBeNull();
    useGame.setState({ ...dream(3, 0.62), coins: 0 });
    const full = moonOf(g()).full;
    expect(full).toBeGreaterThan(4000);
    watchMoon()();
    const rank = rankOf(g());
    expect(rank).toBe(rankAt(full));
    expect(waitingSteps(g()).map((s) => s.at)).toEqual(MOON_STEPS.slice(0, rank).map((s) => s.at));
    expect(g().openMoon(20)!.title).toBe('Dream Walker');
    expect(g().openMoon(20)).toBeNull();
    expect(g().openMoon(100)).toBeNull();
    expect(g().coins).toBe(1000);
    expect(g().ownedAccessories).toContain('moonLantern');
    expect(have(g().home, 'mnCradle')).toBe(1);
    expect(g().openMoon(40)!.prize.id).toBe('dreamCatcher');
    expect(g().ownedSkins).toContain('dreamCatcher');
    expect(g().flags).toMatchObject({ [reachedFlag(40)]: true, [openedFlag(40)]: true });
    // new levels one day: less than 20% is done again, but nobody loses their name
    useGame.setState({ records: {}, blocks: start.blocks, wars: start.wars, jump: start.jump });
    expect(rankAt(moonOf(g()).full)).toBeLessThan(rank);
    expect(rankOf(g())).toBe(rank);
  });
});

/** is version a older than b? (2.10 comes after 2.9) */
const older = (a: string, b: string) => {
  const x = a.split('.').map(Number);
  const y = b.split('.').map(Number);
  const i = x.findIndex((n, k) => n !== y[k]);
  return i >= 0 && x[i] < y[i];
};

test('the news about it begins with the season', () => {
  // (what came later has no date of its own)
  expect([older('2.10.0', '2.8.0'), older('2.7.0', '2.8.0'), older('2.8.0', '2.8.0')]).toEqual([false, true, false]);
  const news = updatesAt(BEN.starts - 1).filter((u) => u.from || older(u.version, '2.8.0'));
  const at = news.findIndex((u) => u.version === '2.6.0');
  expect(at).toBeGreaterThanOrEqual(0);
  // it is the big picture on top until Big Ben takes its place, also when a small update came after it
  expect(news[0].show).toEqual(news[at].show);
  expect(updatesAt(BEN.starts).find((u) => u.from === BEN.starts)!.show?.clock).toBe(true);
});

test('what was reached in Doomsday and never picked up is not lost', () => {
  const old = tiersOf(SEASONS.doomsday);
  const got = leftBehind({ season: 'doomsday', energy: old[4].total, claimed: [1, 3] });
  expect(got).toEqual([old[1], old[3], old[4]].map((t) => t.reward));
  expect(leftBehind({ season: 'doomsday', energy: 1e9, claimed: old.map((t) => t.tier) })).toEqual([]);
  // nothing out of thin air: not from this season, not from nonsense
  for (const raw of [null, 'x', {}, { season: 'london2027', energy: 1e9, claimed: [] }, { season: 'toString', energy: 1e9 }, { season: 'doomsday', energy: NaN }]) expect(leftBehind(raw)).toEqual([]);
  expect(TIERS).toHaveLength(100);
});

describe('the server', () => {
  let db: PGlite;
  const N = 24;
  const saves = Array.from({ length: N }, (_, i) => dream(i + 1, i === N - 1 ? 1.01 : i / (N - 1)));
  const row = async (id: string) => (await db.query<any>('select * from public.leaderboard where player_id = $1', [id])).rows[0];

  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth; create table auth.users (id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
      grant usage on schema auth, public to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;`);
    await db.exec(readFileSync(decodeURIComponent(new URL('../supabase/setup.sql', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1'), 'utf8'));
    // the results go straight into the tables: what submit_score believes of a level is tests/leaderboard's business
    for (const s of saves) {
      const id = s.profile!.id;
      await db.exec(`insert into auth.users values ('${id}'); select set_config('test.uid', '${id}', false);`);
      await db.query('select public.submit_score($1::jsonb)', [JSON.stringify({ ...payloadOf(s), results: [], blocks: null, wars: null, jump: null })]);
      const levels = Object.entries(s.records).map(([l, r]) => `('${id}', '${l}', ${r.trophies})`);
      if (levels.length) await db.exec(`insert into public.level_results (player_id, level_id, trophies) values ${levels.join(',')};`);
      for (const [t, x] of [['blocks', s.blocks], ['wars', s.wars], ['jump', s.jump]] as const) if (x.lifetime >= 10) await db.exec(`insert into public.${t}_results (player_id, points, best) values ('${id}', ${x.lifetime}, 10);`);
      // and once more, now that the results are there: that is when the highest value is kept
      await db.exec(`update public.players set updated_at = now() - interval '10 s' where id = '${id}';`);
      await db.query('select public.submit_score($1::jsonb)', [JSON.stringify({ ...payloadOf(s), results: [], blocks: null, wars: null, jump: null })]);
    }
  }, 60_000);

  test('comes to the very same number for every player', async () => {
    const seen: number[] = [];
    for (const s of saves) {
      const r = await row(s.profile!.id);
      const mine = myEntry(s)!;
      const theirs = entryFromRow(r, null);
      expect(r.completion, s.profile!.name).toBe(moonFrom(factsOf(s)).full);
      expect(theirs.stars).toEqual(mine.stars);
      expect(theirs.card!.dream).toEqual(mine.card!.dream);
      expect([theirs.full, theirs.step]).toEqual([mine.full, mine.step]);
      seen.push(r.completion);
    }
    expect(seen[0]).toBe(0);
    expect(seen.at(-1)).toBeGreaterThan(8000);
    expect(new Set(seen).size).toBeGreaterThan(N / 2);
  });

  test('keeps the highest rank, and an older game does not empty the moon', async () => {
    const s = saves[N - 4];
    const id = s.profile!.id;
    const before = await row(id);
    expect(before.dream_peak).toBe(before.completion);
    await db.exec(`select set_config('test.uid', '${id}', false); update public.players set updated_at = now() - interval '10 s' where id = '${id}';`);
    const { dream: _, ...about } = payloadOf(s).about as unknown as Record<string, unknown>;
    await db.query('select public.submit_score($1::jsonb)', [JSON.stringify({ ...payloadOf(s), results: [], blocks: null, wars: null, jump: null, about })]);
    expect((await row(id)).completion).toBe(before.completion);
    // (levels never go away, but there may be more of them one day)
    await db.exec(`delete from public.level_results where player_id = '${id}';`);
    const after = await row(id);
    expect(after.completion).toBeLessThan(before.completion);
    expect(after.dream_peak).toBe(before.completion);
    expect(entryFromRow(after, null).step).toBe(rankAt(before.completion));
  });

  test('an update of the server never takes a rank from somebody who has not played since', async () => {
    const id = saves[N - 5].profile!.id;
    const before = await row(id);
    await db.exec(`update public.players set dream_peak = 0 where id = '${id}';`);
    await db.exec(readFileSync('supabase/setup.sql', 'utf8'));
    await db.exec(`delete from public.level_results where player_id = '${id}';`);
    const after = await row(id);
    expect(after.completion).toBeLessThan(before.completion);
    expect(after.dream_peak).toBe(before.completion);
  });

  test('gives 5,000 trophies a game at most until the season begins, and 10,000 from that second on', async () => {
    const most = async () => (await db.query<any>('select max(greatest(db_trophies, dw_trophies, dj_trophies)) as n from public.leaderboard')).rows[0].n;
    vi.setSystemTime(LONDON_STARTS - 1000);
    expect(await most()).toBe(5000);
    vi.setSystemTime(LONDON_STARTS);
    expect(await most()).toBe(10_000);
    vi.setSystemTime(Date.UTC(2027, 0, 5, 12));
  });

  test('never believes more than there is to get', async () => {
    const s = saves[0];
    const id = s.profile!.id;
    await db.exec(`select set_config('test.uid', '${id}', false); update public.players set updated_at = now() - interval '10 s' where id = '${id}';`);
    await db.query('select public.submit_score($1::jsonb)', [JSON.stringify({ name: 'Player 1', about: { dream: Object.fromEntries(Object.keys(DREAM_MAX).map((k) => [k, 1e9])), completion: 10_000 }, completion: 10_000, dream_peak: 10_000 })]);
    const r = await row(id);
    expect(r.about.dream).toEqual(DREAM_MAX);
    // the stars of wishes and paintings, the ones of his notes, friendship, the house, wishes and plushies, and the eyes in the collection
    expect(r.completion).toBe(Math.floor(((20 * 78) / 828 + (20 * 50) / 800 + 15 + (10 * DREAM_MAX.style) / 75) * 100));
  });
});
