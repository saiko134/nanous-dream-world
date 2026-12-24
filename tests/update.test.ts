/** A newer version comes first: no game starts until this device has it. */
import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.hoisted(() => {
  const m = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
});
import { useNav } from '../src/app/nav';
import { mustUpdate, mayPlayOn, playOn, readLatest, useUpdate } from '../src/pwa/update';

const next = { build: 'abcdef123456', version: '9.9.9', title: 'Later', files: 60 };
const nav = useNav.getState;

beforeEach(() => {
  useUpdate.setState({ next: null, step: 'ask', part: 0, freeUntil: 0 });
  useNav.setState({ phase: 'hub', session: null, overlays: [] });
});

describe('update first, then play', () => {
  test('with the newest version everything simply starts', () => {
    nav().startGame('dreamrooms', 3);
    expect(nav().session).toMatchObject({ game: 'dreamrooms', level: 3 });
  });

  test('no game starts while there is a newer one, from wherever you try', () => {
    useUpdate.setState({ next });
    nav().push({ kind: 'levels', game: 'fridgedreams' });
    nav().startGame('fridgedreams', 1);
    expect(nav().session).toBeNull();
    expect(nav().overlays).toEqual([]); // so the update screen is in view
  });

  test('a level may be finished; the next one waits for the update', () => {
    nav().startGame('colorsort', 5);
    useUpdate.setState({ next });
    expect(nav().session).toMatchObject({ level: 5 });
    nav().startGame('colorsort', 6);
    expect(nav().session).toBeNull();
  });

  test('without internet nobody is locked out, for a while', () => {
    useUpdate.setState({ next });
    expect(mayPlayOn()).toBe(false);
    useUpdate.setState({ step: 'offline' });
    expect(mayPlayOn()).toBe(true);
    playOn();
    expect(mustUpdate()).toBe(false);
    nav().startGame('dreamblocks');
    expect(nav().session).not.toBeNull();
    expect(mustUpdate(useUpdate.getState(), Date.now() + 11 * 60_000)).toBe(true);
  });

  test('a strange answer never locks the game', () => {
    for (const raw of [null, undefined, 4, 'x', [], {}, { build: 7 }, { build: 'dev' }, { build: '<html>' }]) expect(readLatest(raw)).toBeNull();
    expect(readLatest({ build: 'abcdef123456', version: '1.8.0' })).toEqual({ build: 'abcdef123456', version: '1.8.0', title: '', files: 0 });
  });
});
