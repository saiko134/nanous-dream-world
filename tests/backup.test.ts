/**
 * Backups: the code, the rules on the server (setup.sql in a local Postgres),
 * the same rules in the sandbox, and what the game does with them.
 * Nothing here touches the internet.
 */
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const here = vi.hoisted(() => {
  const m = new Map<string, string>();
  const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
  (globalThis as any).localStorage = store;
  return { m, store, device: 'phone', offline: false, refuses: false };
});
vi.mock('../src/services/vault', async (load) => {
  const real = await load<typeof import('../src/services/vault')>();
  const v = real.localVault(here.store, () => here.device);
  const online =
    <A extends unknown[], R>(f: (...a: A) => Promise<R>) =>
    (...a: A) =>
      here.offline ? Promise.reject(new Error('offline')) : f(...a);
  return {
    ...real,
    vault: { save: online(async (x: Parameters<Vault['save']>[0]) => (here.refuses ? { ok: false as const, reason: 'code' as const } : v.save(x))), open: online(v.open), leave: online(v.leave) },
  };
});

import { levelId } from '../src/config/games';
import { CODE_LENGTH, isCode, makeCode, readCode, showCode } from '../src/core/dreamCode';
import { SAVE_VERSION, exportSave, importSave, loadResume, saveResume, useGame } from '../src/core/store';
import { backupNow, cardOfDream, checkMoved, findDream, forgetDream, keepThisOne, sayGoodbye, useBackup, wakeDream } from '../src/services/backup';
import { localVault, type Vault } from '../src/services/vault';

/** every answer also says how the great clock is doing (tests/bigben.test.ts) */
const CLOCK = expect.objectContaining({ total: expect.any(Number) });

describe('the code of a dream', () => {
  test('is random, has no lookalikes, and can be typed in any way', () => {
    const many = new Set(Array.from({ length: 500 }, makeCode));
    expect(many.size).toBe(500);
    for (const c of many) {
      expect(isCode(c)).toBe(true);
      expect(readCode(showCode(c))).toBe(c);
      expect(readCode(showCode(c).toLowerCase())).toBe(c);
      expect(readCode(` ${c.slice(0, 4)} ${c.slice(4, 8)} ${c.slice(8)} `)).toBe(c);
      expect(readCode(`My dream code is ${showCode(c)}. Keep it safe!`)).toBe(c);
    }
    expect(showCode('ABCD1234EFGH')).toBe('ABCD-1234-EFGH');
    expect(showCode('ABCD1')).toBe('ABCD-1');
    expect(readCode('oIl0-ABCD-EFGH')).toBe('0110ABCDEFGH');
    expect(readCode('ABCDEFGHJKMNPQRST')).toHaveLength(CODE_LENGTH);
    expect(isCode('ABCD1234EFG')).toBe(false);
  });
});

/* ------------------------------------------------------------------ */

const path = decodeURIComponent(new URL('../supabase/setup.sql', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');
const id = (n: number) => `00000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
const save = (name: string, coins = 1) => ({ version: SAVE_VERSION, state: { profile: { id: 'x', name, createdAt: 1 }, coins } });
let db: PGlite;
async function as<T>(uid: string | null, work: () => Promise<T>): Promise<T> {
  await db.exec(`select set_config('test.uid', '${uid ?? ''}', false); set role ${uid ? 'authenticated' : 'anon'};`);
  try {
    return await work();
  } finally {
    await db.exec('reset role;');
  }
}
const rpc = async (uid: string | null, fn: string, ...args: unknown[]) =>
  (
    await as(uid, () =>
      db.query<any>(
        `select public.${fn}(${args.map((_, i) => `$${i + 1}`).join(', ')}) as r`,
        args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))),
      ),
    )
  ).rows[0].r;
/** the vault of one device, on the real script */
const sqlVault = (uid: string): Vault => ({
  save: (p) => rpc(uid, 'save_backup', p),
  open: async (code, how) => {
    const r = await rpc(uid, 'open_backup', code, how);
    return r.ok ? { ok: true, dream: r.dream, here: r.here, savedAt: Date.parse(r.saved_at), save: r.save } : r;
  },
  leave: () => rpc(uid, 'leave_board'),
});
const board = async () => (await as(null, () => db.query<any>('select player_id, name, skin, dr_completed from public.leaderboard order by name'))).rows;
const play = (uid: string, name: string, levels: number, skin = 'original') =>
  rpc(uid, 'submit_score', { name, skin, results: Array.from({ length: levels }, (_, i) => ({ level_id: levelId('dreamrooms', i), challenges: [true, true], time_ms: 200_000 })) });
const later = () => db.exec(`update public.players set updated_at = now() - interval '1 minute'`);

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
    insert into auth.users select ('00000000-0000-4000-8000-0000000000' || lpad(n::text, 2, '0'))::uuid from generate_series(1, 40) n;`);
  const sql = readFileSync(path, 'utf8');
  await db.exec(sql);
  await db.exec(sql);
});

const D = '11111111-1111-4111-8111-111111111111';
const m = new Map<string, string>();
const memory = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
describe.each([
  ['on the server', () => [sqlVault(id(1)), sqlVault(id(2))]],
  ['in the sandbox', () => [localVault(memory, () => 'a'), localVault(memory, () => 'b')]],
] as [string, () => Vault[]][])('the rules %s', (_, make) => {
  test('a dream is awake on one device, and moves with its code', async () => {
    const [phone, tablet] = make();
    const code = makeCode();
    expect(await phone.save({ dream: D, code, save: save('Ann', 5) })).toMatchObject({ ok: true });
    expect(await phone.save({ dream: D, code, save: save('Ann', 6) })).toMatchObject({ ok: true });

    // a wrong code finds nothing, and does not let anybody write either
    expect(await tablet.open(makeCode(), 'take')).toEqual({ ok: false, reason: 'unknown' });
    expect(await tablet.save({ dream: D, code: makeCode(), save: save('Eve'), take: true })).toEqual({ ok: false, reason: 'code' });

    // looking changes nothing
    expect(await tablet.open(code, 'look')).toMatchObject({ ok: true, dream: D, here: false, save: save('Ann', 6) });
    expect((await tablet.open(code, 'check')) as any).not.toHaveProperty('save.state');
    expect(await phone.open(code, 'check')).toMatchObject({ ok: true, here: true });

    // the tablet wakes it up: the phone may no longer write over it
    expect(await tablet.open(code, 'take')).toMatchObject({ ok: true, save: save('Ann', 6) });
    expect(await tablet.save({ dream: D, code, save: save('Ann', 9) })).toMatchObject({ ok: true });
    expect(await phone.save({ dream: D, code, save: save('Ann', 1) })).toEqual({ ok: false, reason: 'moved' });
    expect(await phone.open(code, 'check')).toMatchObject({ ok: true, here: false });

    // and back again
    expect(await phone.open(code, 'take')).toMatchObject({ save: save('Ann', 9) });
    expect(await tablet.save({ dream: D, code, save: save('Ann', 2) })).toEqual({ ok: false, reason: 'moved' });
    // unless the player chooses the one on the tablet
    expect(await tablet.save({ dream: D, code, save: save('Ann', 2), take: true })).toMatchObject({ ok: true });
    expect(await phone.open(code, 'look')).toMatchObject({ here: false, save: save('Ann', 2) });
  });
});

describe('the server', () => {
  const dream = (n: number) => `22222222-2222-4222-8222-2222222222${String(n).padStart(2, '0')}`;

  test('keeps the backups to itself, and never stores a code', async () => {
    const code = makeCode();
    await sqlVault(id(3)).save({ dream: dream(1), code, save: save('Bob') });
    for (const t of ['dream_backups', 'player_devices', 'code_misses'])
      for (const who of [null, id(3)]) {
        await expect(
          as(who, () => db.query(`select * from public.${t}`)),
          t,
        ).rejects.toThrow(/permission denied/);
        await expect(
          as(who, () => db.query(`delete from public.${t}`)),
          t,
        ).rejects.toThrow(/permission denied/);
      }
    await expect(as(id(3), () => db.query(`select public.play_as('${id(3)}', '${id(1)}')`))).rejects.toThrow(/permission denied/);
    await expect(as(id(3), () => db.query(`select public.player_of('${id(3)}')`))).rejects.toThrow(/permission denied/);
    for (const [fn, ...args] of [['save_backup', {}], ['open_backup', code, 'look'], ['leave_board']] as [string, ...unknown[]][])
      await expect(rpc(null, fn, ...args)).rejects.toThrow(/permission denied/);
    const all = (await db.query<any>('select b::text as t from public.dream_backups b')).rows.map((r) => r.t).join();
    expect(all).toContain('Bob');
    expect(all).not.toContain(code);
  });

  test('refuses nonsense', async () => {
    const good = { dream: dream(2), code: makeCode(), save: save('Cas') };
    for (const bad of [{}, [], { ...good, code: 'abc' }, { ...good, dream: 'x' }, { ...good, save: 'x' }, { ...good, save: { version: 3 } }, { ...good, save: save('x'.repeat(500_000)) }])
      await expect(rpc(id(4), 'save_backup', bad)).rejects.toThrow(/bad payload/);
    await expect(rpc(id(4), 'open_backup', good.code, 'steal')).rejects.toThrow(/bad request/);
  });

  test('guessing stops after twenty tries, for an hour', async () => {
    const code = makeCode();
    await sqlVault(id(5)).save({ dream: dream(3), code, save: save('Dee') });
    const thief = sqlVault(id(6));
    for (let i = 0; i < 20; i++) expect(await thief.open(makeCode(), 'look')).toEqual({ ok: false, reason: 'unknown' });
    expect(await thief.open(code, 'look')).toEqual({ ok: false, reason: 'wait' });
    await db.exec(`update public.code_misses set since = now() - interval '61 minutes'`);
    expect(await thief.open(makeCode(), 'look')).toEqual({ ok: false, reason: 'unknown' });
    expect(await thief.open(code, 'look')).toMatchObject({ ok: true });
  });

  test('a player on two devices is on the leaderboard once', async () => {
    const [a, b] = [sqlVault(id(7)), sqlVault(id(8))];
    const code = makeCode();
    await play(id(7), 'Nina', 4);
    await a.save({ dream: dream(4), code, save: save('Nina') });
    // the new phone already had somebody who had just started
    await play(id(8), 'Nina', 1);
    await b.save({ dream: dream(5), code: makeCode(), save: save('Nina') });
    expect((await board()).filter((r) => r.name === 'Nina')).toHaveLength(2);

    await b.open(code, 'take');
    expect((await board()).filter((r) => r.name === 'Nina')).toMatchObject([{ player_id: id(7), dr_completed: 4 }]);
    await later();
    expect(await play(id(8), 'Nina', 6, 'cozy')).toEqual({ ok: true, clock: CLOCK, player: id(7) });
    expect((await board()).filter((r) => r.name === 'Nina')).toMatchObject([{ player_id: id(7), dr_completed: 6, skin: 'cozy' }]);
    // the old phone is behind now: it does not put its old outfit back
    await later();
    expect(await play(id(7), 'Nina', 4)).toEqual({ ok: false, reason: 'moved', player: id(7) });
    expect((await board()).filter((r) => r.name === 'Nina')).toMatchObject([{ skin: 'cozy' }]);
    // until it wakes the dream up again
    await a.open(code, 'take');
    expect(await play(id(7), 'Nina', 7)).toMatchObject({ ok: true });
    await later();
    expect(await play(id(8), 'Nina', 6)).toMatchObject({ reason: 'moved' });
  });

  test('starting over leaves the board, and the code brings everything back', async () => {
    const old = sqlVault(id(9));
    const code = makeCode();
    await play(id(9), 'Omar', 3);
    await old.save({ dream: dream(6), code, save: save('Omar') });
    await old.leave();
    expect((await board()).some((r) => r.name === 'Omar')).toBe(false);
    // the same phone, a new account
    const fresh = sqlVault(id(10));
    expect(await fresh.open(code, 'take')).toMatchObject({ ok: true, save: save('Omar') });
    await play(id(10), 'Omar', 3);
    expect((await board()).filter((r) => r.name === 'Omar')).toMatchObject([{ player_id: id(9), dr_completed: 3 }]);
  });

  test('starting over on an old phone does not touch the dream that lives on elsewhere', async () => {
    const [a, b] = [sqlVault(id(11)), sqlVault(id(12))];
    const code = makeCode();
    await play(id(11), 'Pia', 2);
    await a.save({ dream: dream(7), code, save: save('Pia') });
    await b.open(code, 'take');
    await a.leave();
    expect((await board()).filter((r) => r.name === 'Pia')).toHaveLength(1);
    expect(await b.save({ dream: dream(7), code, save: save('Pia', 3) })).toMatchObject({ ok: true });
  });

  test('a player keeps five dreams at most', async () => {
    const v = sqlVault(id(13));
    for (let i = 0; i < 7; i++) {
      await v.save({ dream: dream(20 + i), code: makeCode(), save: save(`Dream ${i}`) });
      await db.exec(`update public.dream_backups set saved_at = saved_at - interval '1 minute' where player_id = '${id(13)}'`);
    }
    const kept = (await db.query<any>(`select save -> 'state' -> 'profile' ->> 'name' as n from public.dream_backups where player_id = '${id(13)}' order by n`)).rows.map((r) => r.n);
    expect(kept).toEqual(['Dream 2', 'Dream 3', 'Dream 4', 'Dream 5', 'Dream 6']);
  });

  test('somebody without a backup plays on as before', async () => {
    expect(await play(id(14), 'Quin', 2)).toEqual({ ok: true, clock: CLOCK, player: id(14) });
  });
});

/* ------------------------------------------------------------------ */

describe('in the game', () => {
  const g = () => useGame.getState();
  const run = { challenges: [true, true] as [boolean, boolean], timeMs: 200_000, hintsUsed: 0 };
  beforeEach(() => {
    here.m.clear();
    here.device = 'phone';
    here.offline = false;
    g().resetAll();
    forgetDream();
  });

  test('a save goes out and comes back exactly the same', () => {
    g().createProfile('Nanou');
    g().completeLevel('dreamrooms', 0, run);
    g().grantCoins(1234);
    const out = exportSave();
    expect(JSON.stringify(out)).not.toMatch(/"code"/);
    g().resetAll();
    g().createProfile('Somebody');
    g().completeLevel('colorsort', 4, { ...run, moves: 30 });
    saveResume('colorsort', 5, {});
    expect(importSave(out)).toBe(true);
    expect(exportSave()).toEqual(out);
    expect(g().records['cs-005']).toBeUndefined();
    expect(loadResume('colorsort')).toBeNull();
    // what cannot be read changes nothing
    for (const bad of [null, {}, { version: 1 }, { version: 3, state: {} }, { version: SAVE_VERSION + 1, state: out.state }]) expect(importSave(bad as any)).toBe(false);
    expect(g().profile?.name).toBe('Nanou');
  });

  test('a backup of an old version gets the new things', () => {
    g().createProfile('Nanou');
    const { home: _h, road: _r, favs: _f, ...old } = exportSave().state;
    g().grantCoins(5);
    expect(importSave({ version: 3, state: old })).toBe(true);
    expect(g().home.owned.length).toBeGreaterThan(0);
    expect(g().road.steps).toBe(0);
  });

  test('lost phone: the code brings the dream to a new one', async () => {
    g().createProfile('Nanou');
    g().completeLevel('dreamrooms', 0, run);
    expect(await backupNow()).toBe(true);
    const { code } = useBackup.getState();
    const before = exportSave();
    expect(isCode(code!)).toBe(true);

    // another device: nothing here
    here.device = 'new phone';
    g().resetAll();
    forgetDream();
    expect(await findDream(makeCode())).toEqual({ ok: false, reason: 'unknown' });
    expect(await findDream(code!)).toMatchObject({ ok: true, same: false, card: { name: 'Nanou', levels: 1, trophies: 40 } });
    expect(g().profile).toBeNull();
    expect(await wakeDream(code!)).toEqual({ ok: true });
    expect(exportSave()).toEqual(before);
    // the same code goes on working, and there is nothing left to send
    expect(useBackup.getState().code).toBe(code);
    expect(await backupNow()).toBe(true);
  });

  test('two devices: the one that was left behind is told, and catches up', async () => {
    g().createProfile('Nanou');
    await backupNow();
    const code = useBackup.getState().code!;
    const phone = new Map(here.m);
    // it is woken up on the tablet and played there
    here.device = 'tablet';
    await wakeDream(code);
    g().completeLevel('dreamrooms', 0, run);
    g().completeLevel('dreamrooms', 1, run);
    expect(await backupNow()).toBe(true);
    const vaultNow = here.m.get('ndw-sandbox-vault')!;

    // back to the phone, as it was
    here.device = 'phone';
    here.m.clear();
    phone.forEach((v, k) => here.m.set(k, v));
    here.m.set('ndw-sandbox-vault', vaultNow);
    await useGame.persist.rehydrate();
    expect(g().records['dr-001']).toBeUndefined();
    await checkMoved();
    expect(useBackup.getState().moved).toMatchObject({ both: false, card: { levels: 2 } });
    // nothing is sent while the player has not chosen
    expect(await backupNow()).toBe(false);
    expect(here.m.get('ndw-sandbox-vault')).toBe(vaultNow);
    expect(await wakeDream(code)).toEqual({ ok: true });
    expect(g().records['dr-002'].completed).toBe(true);
    expect(useBackup.getState().moved).toBeNull();
  });

  test('played on both: the player chooses, and can keep this one', async () => {
    g().createProfile('Nanou');
    await backupNow();
    const code = useBackup.getState().code!;
    const tablet = localVault(here.store, () => 'tablet');
    await tablet.open(code, 'take');
    g().completeLevel('colorsort', 0, { ...run, moves: 10 });
    expect(await backupNow()).toBe(false);
    expect(useBackup.getState().moved).toMatchObject({ both: true, card: { levels: 0 } });
    expect(await keepThisOne()).toBe(true);
    expect(useBackup.getState().moved).toBeNull();
    const now = await tablet.open(code, 'look');
    expect(now).toMatchObject({ ok: true, here: false });
    expect(cardOfDream((now as any).save)).toMatchObject({ levels: 1 });
  });

  test('no internet: nothing breaks, and it is sent later', async () => {
    here.offline = true;
    g().createProfile('Nanou');
    expect(await backupNow()).toBe(false);
    expect(useBackup.getState()).toMatchObject({ state: 'failed', savedAt: 0 });
    expect(await findDream(makeCode())).toEqual({ ok: false, reason: 'offline' });
    const before = exportSave();
    expect(await wakeDream(makeCode())).toEqual({ ok: false, reason: 'offline' });
    expect(exportSave()).toEqual(before);
    here.offline = false;
    expect(await backupNow()).toBe(true);
    expect(useBackup.getState().state).toBe('idle');
  });

  test('starting over: the old dream keeps its code, the new one gets its own', async () => {
    g().createProfile('Nanou');
    g().completeLevel('dreamrooms', 0, run);
    await backupNow();
    const code = useBackup.getState().code!;
    await sayGoodbye();
    g().resetAll();
    forgetDream();
    expect(useBackup.getState().code).toBeNull();
    g().createProfile('Mila');
    expect(await backupNow()).toBe(true);
    expect(useBackup.getState().code).not.toBe(code);
    expect(await findDream(code)).toMatchObject({ ok: true, card: { name: 'Nanou', levels: 1 } });
    // and the one that makes room is safe as well
    const second = useBackup.getState().code!;
    g().grantCoins(77);
    await wakeDream(code);
    expect(g().profile?.name).toBe('Nanou');
    expect(await findDream(second)).toMatchObject({ ok: true, card: { name: 'Mila', coins: g().coins && expect.any(Number) } });
  });

  test('a dream that cannot be saved is never replaced by another one', async () => {
    g().createProfile('Nanou');
    const v = localVault(here.store, () => 'tablet');
    const code = makeCode();
    await v.save({ dream: D, code, save: exportSave() });
    g().createProfile('Mila');
    g().completeLevel('dreamrooms', 0, { challenges: [true, true], timeMs: 60_000, hintsUsed: 0 });
    here.refuses = true;
    expect(await wakeDream(code)).toEqual({ ok: false, reason: 'unsaved' });
    expect(g().profile?.name).toBe('Mila');
    expect(await v.open(code, 'check')).toMatchObject({ here: true });
    here.refuses = false;
    expect(await wakeDream(code)).toEqual({ ok: true });
    expect(g().profile?.name).toBe('Nanou');
  });

  test('a dream from a newer version stays where it is', async () => {
    g().createProfile('Nanou');
    const v = localVault(here.store, () => 'tablet');
    const code = makeCode();
    await v.save({ dream: D, code, save: { ...exportSave(), version: SAVE_VERSION + 1 } });
    expect(await wakeDream(code)).toEqual({ ok: false, reason: 'newer' });
    expect(await v.open(code, 'check')).toMatchObject({ here: true });
  });
});
