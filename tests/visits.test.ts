/** Visiting each other: what travels, the guest book, and the rules on the real script in a local Postgres. */
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

vi.hoisted(() => {
  const m = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
});
import { FOOD_MAP, ROOMS } from '../src/config/home';
import { FURNITURE, ROOM_FULL } from '../src/config/furniture';
import { freshHome } from '../src/core/care';
import { FIRST_PAPERS } from '../src/core/layout';
import { useGame } from '../src/core/store';
import { NOTES, PET_HEARTS, THANKS, THANKS_A_DAY, VISIT_GIFTS, cleanCard, cleanPost, freshPost, houseCard, isOpened, openLines, thank, unopened, type GuestLine } from '../src/core/visits';

const line = (n: number, kind: 'pet' | 'gift' = 'pet', gift?: string): GuestLine => ({ n, kind, gift, note: 0, at: 1, guest: { id: 'g', name: 'Sam', skin: 'original', accessories: {} } });

describe('what others see', () => {
  test('a house travels there and back', () => {
    const h = { ...freshHome(), cosy: 900, house: 3, hearts: 77 };
    const card = houseCard(h);
    expect(card.placed).toEqual({});
    expect(Object.keys(card).sort()).toEqual(['cosy', 'hearts', 'house', 'placed', 'stuff']);
    const back = cleanCard(JSON.parse(JSON.stringify(card)));
    expect(back.stuff).toEqual(h.stuff);
    expect(back.placed).toEqual(FIRST_PAPERS);
    expect(back).toMatchObject({ house: 3, hearts: 77 });
  });

  test('rubbish becomes a house you can walk into', () => {
    for (const bad of [
      null,
      5,
      'x',
      [],
      {},
      { stuff: 'no', placed: 3 },
      { stuff: [null, { id: 'nope' }, { id: 'sofa', x: 1e9, y: NaN, r: 77, n: -4 }], placed: { __proto__: 'x', lWall: 'kWall-mint', nope: 1 }, cosy: Infinity, house: 1e9, hearts: -1 },
    ]) {
      const c = cleanCard(bad);
      expect(c.placed).toEqual(FIRST_PAPERS);
      expect(c.house).toBe(1);
      expect(c.hearts).toBe(0);
      for (const t of c.stuff) {
        expect(Math.abs(t.x)).toBeLessThanOrEqual(3);
        expect(t.r).toBeLessThan(ROOMS.length);
      }
      // nobody lives without a bath and a bed
      expect(c.stuff.length).toBeGreaterThan(1);
    }
  });

  test('the fullest house still fits through the door', () => {
    const stuff = ROOMS.flatMap((_, r) =>
      Array.from({ length: ROOM_FULL }, (_, i) => ({ n: r * 100 + i + 1000, id: FURNITURE[(r * 45 + i) % FURNITURE.length].id, r, x: -1.23, y: 3.45, z: -2.22, t: 23, v: 3, s: -2, off: 1 as const })),
    );
    expect(JSON.stringify(houseCard({ ...freshHome(), stuff })).length).toBeLessThan(45_000);
    expect(stuff.length).toBeLessThanOrEqual(400);
  });
});

describe('the guest book', () => {
  test('every line pays once, in any order', () => {
    const all = [line(9, 'gift', 'coins'), line(7), line(4, 'gift', 'cake'), line(2)];
    let p = freshPost();
    expect(unopened(p, all)).toHaveLength(4);
    const one = openLines(p, [all[2]], all);
    expect(one.haul).toEqual({ coins: 0, foods: ['cake'], hearts: 0 });
    p = one.post;
    expect(isOpened(p, all[2])).toBe(true);
    expect(isOpened(p, all[3])).toBe(false);
    expect(openLines(p, [all[2]], all).haul).toEqual({ coins: 0, foods: [], hearts: 0 });
    const rest = openLines(p, all, all);
    expect(rest.haul).toEqual({ coins: 60, foods: [], hearts: PET_HEARTS * 2 });
    expect(rest.post).toMatchObject({ upTo: 9, open: [] });
    expect(unopened(rest.post, [line(12), ...all])).toHaveLength(1);
  });
  test('an unknown present is not worth anything, and does no harm', () => {
    expect(openLines(freshPost(), [line(1, 'gift', '__proto__'), line(2, 'gift')], []).haul).toEqual({ coins: 0, foods: [], hearts: 0 });
  });
  test('a few thank-yous a day', () => {
    let p = freshPost();
    let coins = 0;
    for (let i = 0; i < 6; i++) {
      const t = thank(p, '2026-12-24');
      p = t.post;
      coins += t.coins;
    }
    expect(coins).toBe(THANKS * THANKS_A_DAY);
    expect(thank(p, '2026-12-25').coins).toBe(THANKS);
  });
  test('the save stays tidy', () => {
    expect(cleanPost(undefined)).toEqual(freshPost());
    expect(cleanPost({ upTo: -4, open: [3, 3, 'x', 8.2, null], day: 4, thanks: 'z' })).toEqual({ upTo: 0, open: [3, 8], day: '', thanks: 0 });
    expect(cleanPost({ open: Array.from({ length: 900 }, (_, i) => i + 1) }).open).toHaveLength(300);
  });
  test('the presents exist', () => {
    for (const g of VISIT_GIFTS) expect(g.food ? FOOD_MAP[g.food].name === g.name : g.coins).toBeTruthy();
  });
});

/* ---------------- on the server ---------------- */

const path = decodeURIComponent(new URL('../supabase/setup.sql', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');
const id = (n: number) => `00000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
let db: PGlite;
async function as<T>(uid: string | null, work: () => Promise<T>): Promise<T> {
  await db.exec(`select set_config('test.uid', '${uid ?? ''}', false); set role ${uid ? 'authenticated' : 'anon'};`);
  try {
    return await work();
  } finally {
    await db.exec('reset role;');
  }
}
const rpc = async (uid: string | null, fn: string, args: Record<string, unknown> = {}) => {
  const keys = Object.keys(args);
  const values = keys.map((k) => (args[k] !== null && typeof args[k] === 'object' ? JSON.stringify(args[k]) : args[k]));
  return (await as(uid, () => db.query<any>(`select public.${fn}(${keys.map((k, i) => `${k} => $${i + 1}`).join(', ')}) as r`, values))).rows[0].r;
};
const card = () => houseCard({ ...freshHome(), cosy: 500, house: 2, hearts: 12 });
const move = async (n: number, name: string) => {
  await rpc(id(n), 'submit_score', { payload: { name, skin: 'finalBoss', accessories: { head: 'partyHat' }, results: [] } });
  await rpc(id(n), 'save_house', { house: card() });
};
const later = () => db.exec(`update public.houses set updated_at = now() - interval '1 minute'; update public.players set updated_at = now() - interval '1 minute'`);

describe('on the server', () => {
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth; create table auth.users (id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
      grant usage on schema auth, public to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
      alter default privileges in schema public grant all on tables to anon, authenticated;
      alter default privileges in schema public grant execute on functions to anon, authenticated;
      insert into auth.users select ('00000000-0000-4000-8000-0000000000' || lpad(n::text, 2, '0'))::uuid from generate_series(1, 90) n;`);
    const sql = readFileSync(path, 'utf8');
    // running it again changes nothing
    await db.exec(sql);
    await db.exec(sql);
    await move(1, 'Mila');
    await move(2, 'Sam');
    await move(3, 'Noor');
  });

  test('knows the same presents and words as the game', () => {
    const sql = readFileSync(path, 'utf8');
    expect([...sql.match(/all_gifts\s+constant text\[\] := array\[([^\]]*)\]/)![1].matchAll(/'(\w+)'/g)].map((m) => m[1])).toEqual(VISIT_GIFTS.map((g) => g.id));
    expect(Number(sql.match(/all_notes\s+constant integer := (\d+)/)![1])).toBe(NOTES.length);
  });

  test('nobody gets at the tables, and strangers get nothing at all', async () => {
    for (const t of ['houses', 'house_visits']) {
      await expect(as(id(1), () => db.query(`select * from public.${t}`))).rejects.toThrow(/permission denied/);
      await expect(as(id(1), () => db.query(`delete from public.${t}`))).rejects.toThrow(/permission denied/);
    }
    for (const [fn, args] of [
      ['save_house', { house: card() }],
      ['open_doors', {}],
      ['visit_house', { host: id(1) }],
      ['be_nice', { host: id(1), what: 'pet' }],
      ['guest_book', {}],
    ] as const)
      await expect(rpc(null, fn, args)).rejects.toThrow(/permission denied/);
    await expect(rpc(id(1), 'visit_day')).rejects.toThrow(/permission denied/);
  });

  test('the street shows everybody but yourself', async () => {
    const { doors } = await rpc(id(1), 'open_doors');
    expect(doors.map((d: any) => d.name).sort()).toEqual(['Noor', 'Sam']);
    expect(doors[0]).toMatchObject({ skin: 'finalBoss', accessories: { head: 'partyHat' }, cosy: 500, hearts: 12, pets: 0, petted: false, gifted: false });
    expect(doors[0].home).toBeUndefined();
  });

  test('a visit: look inside, one stroke and one present a day', async () => {
    const v = await rpc(id(1), 'visit_house', { host: id(2) });
    expect(v).toMatchObject({ ok: true, name: 'Sam', petted: false, gifted: false });
    expect(cleanCard(v.home).stuff).toEqual(cleanCard(card()).stuff);
    expect(await rpc(id(1), 'be_nice', { host: id(2), what: 'pet' })).toEqual({ ok: true });
    expect(await rpc(id(1), 'be_nice', { host: id(2), what: 'pet' })).toEqual({ ok: false, reason: 'today' });
    expect(await rpc(id(1), 'be_nice', { host: id(2), what: 'gift', gift: 'cake', note: 5 })).toEqual({ ok: true });
    expect(await rpc(id(1), 'be_nice', { host: id(2), what: 'gift', gift: 'fish', note: 0 })).toEqual({ ok: false, reason: 'today' });
    expect(await rpc(id(1), 'visit_house', { host: id(2) })).toMatchObject({ pets: 1, petted: true, gifted: true });
    const book = await rpc(id(2), 'guest_book');
    expect(book.lines).toHaveLength(2);
    expect(book.lines[0]).toMatchObject({ kind: 'gift', gift: 'cake', note: 5, name: 'Mila', id: id(1) });
    expect(book.lines[1]).toMatchObject({ kind: 'pet', gift: null, note: null });
    expect(book.lines[0].n).toBeGreaterThan(book.lines[1].n);
    // nobody else reads it
    expect((await rpc(id(1), 'guest_book')).lines).toEqual([]);
    // a new day
    await db.exec(`update public.house_visits set day = day - 1`);
    expect(await rpc(id(1), 'be_nice', { host: id(2), what: 'pet' })).toEqual({ ok: true });
    expect((await rpc(id(1), 'visit_house', { host: id(2) })).pets).toBe(2);
  });

  test('what is not allowed', async () => {
    expect(await rpc(id(1), 'be_nice', { host: id(1), what: 'pet' })).toEqual({ ok: false, reason: 'own' });
    expect(await rpc(id(1), 'be_nice', { host: id(9), what: 'pet' })).toEqual({ ok: false, reason: 'closed' });
    expect(await rpc(id(9), 'be_nice', { host: id(1), what: 'pet' })).toEqual({ ok: false, reason: 'first' });
    expect(await rpc(id(9), 'save_house', { house: card() })).toMatchObject({ ok: false, reason: 'first' });
    expect(await rpc(id(1), 'visit_house', { host: id(9) })).toEqual({ ok: false, reason: 'closed' });
    for (const bad of [{ what: 'kick' }, { what: null }, { what: 'gift' }, { what: 'gift', gift: 'bomb', note: 1 }, { what: 'gift', gift: 'fish', note: 6 }, { what: 'gift', gift: 'fish', note: -1 }])
      await expect(rpc(id(1), 'be_nice', { host: id(3), ...bad })).rejects.toThrow(/bad request/);
    await later();
    for (const bad of [
      5,
      [],
      { stuff: [] },
      { ...card(), stuff: 'x' },
      { ...card(), cosy: '9' },
      { ...card(), stuff: Array.from({ length: 401 }, () => 1) },
      { ...card(), placed: { a: 'x'.repeat(70_000) } },
    ])
      await expect(rpc(id(1), 'save_house', { house: bad })).rejects.toThrow(/bad payload/);
  });

  test('only what belongs to a house is kept, and not too often', async () => {
    await later();
    await rpc(id(3), 'save_house', { house: { ...card(), secret: 'x' } });
    expect(Object.keys((await rpc(id(1), 'visit_house', { host: id(3) })).home).sort()).toEqual(['cosy', 'hearts', 'house', 'placed', 'stuff']);
    await expect(rpc(id(3), 'save_house', { house: card() })).rejects.toThrow(/slow down/);
  });

  test('closing the door, and opening it again', async () => {
    await rpc(id(3), 'save_house', { house: null });
    expect((await rpc(id(1), 'open_doors')).doors.map((d: any) => d.name)).toEqual(['Sam']);
    expect(await rpc(id(1), 'be_nice', { host: id(3), what: 'pet' })).toEqual({ ok: false, reason: 'closed' });
    expect(await rpc(id(3), 'save_house', { house: card() })).toMatchObject({ ok: true });
    expect((await rpc(id(1), 'open_doors')).doors).toHaveLength(2);
  });

  test('forty presents a day is enough for anybody', async () => {
    await db.exec(`
      insert into public.players (id, name) select ('00000000-0000-4000-8000-0000000000' || lpad(n::text, 2, '0'))::uuid, 'Guest ' || n from generate_series(40, 80) n;
      insert into public.house_visits (host, guest, day, kind, gift, note)
        select '${id(3)}', ('00000000-0000-4000-8000-0000000000' || lpad(n::text, 2, '0'))::uuid, public.visit_day(), 'gift', 'fish', 0 from generate_series(40, 79) n;`);
    expect(await rpc(id(80), 'be_nice', { host: id(3), what: 'gift', gift: 'fish', note: 0 })).toEqual({ ok: false, reason: 'enough' });
    expect(await rpc(id(80), 'be_nice', { host: id(3), what: 'pet' })).toEqual({ ok: true });
  });

  test('a dream on another device: the old one no longer changes the house', async () => {
    const code = 'ABCD1234EFGH';
    const save = { version: 3, state: { profile: { id: 'x', name: 'Sam' } } };
    await rpc(id(2), 'save_backup', { payload: { dream: '11111111-1111-4111-8111-111111111111', code, save } });
    await rpc(id(20), 'open_backup', { code, how: 'take' });
    await later();
    expect(await rpc(id(2), 'save_house', { house: null })).toMatchObject({ ok: false, reason: 'moved' });
    expect(await rpc(id(20), 'save_house', { house: { ...card(), cosy: 999 } })).toMatchObject({ ok: true, player: id(2) });
    expect((await rpc(id(1), 'visit_house', { host: id(2) })).home.cosy).toBe(999);
    // and the guest book came along
    expect((await rpc(id(20), 'guest_book')).lines.length).toBeGreaterThan(0);
  });

  test('whoever leaves the board takes the house along', async () => {
    await rpc(id(1), 'leave_board');
    expect((await rpc(id(3), 'open_doors')).doors.map((d: any) => d.name)).toEqual(['Sam']);
    expect((await rpc(id(20), 'guest_book')).lines).toEqual([]);
  });
});

describe('the guest book and your own purse', () => {
  test('presents land in the pantry and the purse, once', () => {
    useGame.getState().createProfile('Mila');
    const guest = { id: 'a', name: 'Sam', skin: 'original' as const, accessories: {} };
    const lines = [
      { n: 3, kind: 'gift' as const, gift: 'coins', note: 0, at: 3, guest },
      { n: 2, kind: 'gift' as const, gift: 'fish', note: 1, at: 2, guest },
      { n: 1, kind: 'pet' as const, at: 1, guest },
    ];
    const was = useGame.getState();
    const haul = useGame.getState().openPost(lines, lines);
    const now = useGame.getState();
    expect(haul).toMatchObject({ coins: 60, foods: ['fish'], hearts: 2 });
    expect(now.coins - was.coins).toBe(60);
    expect(now.home.pantry.fish ?? 0).toBe((was.home.pantry.fish ?? 0) + 1);
    expect(now.home.hearts - was.home.hearts).toBe(2);
    now.openPost(lines, lines);
    expect(useGame.getState().coins).toBe(now.coins);
  });

  test('being kind brings coins, three times a day', () => {
    const was = useGame.getState().coins;
    for (let i = 0; i < 5; i++) useGame.getState().leftPresent('2026-12-24');
    expect(useGame.getState().coins - was).toBe(THANKS * THANKS_A_DAY);
    expect(useGame.getState().leftPresent('2026-12-25')).toBe(THANKS);
  });
});
