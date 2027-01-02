/** Dudley's notes in Fridge Dreams: clear, possible, something special, and not too hard. */
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const m = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
});
import { rewardName } from '../src/config/battlepass';
import { FURN_MAP, NOTE_DECOR } from '../src/config/furniture';
import { PER_WORLD, levelId } from '../src/config/games';
import { goalsOf, stateOf, tally } from '../src/core/goals';
import { have } from '../src/core/layout';
import { OF } from '../src/core/moon';
import { useGame, type RunResult } from '../src/core/store';
import { mulberry32 } from '../src/core/util';
import { ITEMS } from '../src/games/dreamrooms/items';
import { GOODS, cellsOf } from '../src/games/fridgedreams/goods';
import { FRIDGE_COUNT, fridgeLevel } from '../src/games/fridgedreams/levels';
import { NOTE_LIST } from '../src/games/fridgedreams/noteList';
import { NOTE_GIFTS, NOTE_LEVELS, keepStars, noteCoins, noteFlag, noteGiftsReady, notesIn } from '../src/games/fridgedreams/notePrizes';
import { CUSHION, nameOf, noteHolds, noteState, noteText } from '../src/games/fridgedreams/notes';
import '../src/home/models';
import { careful, persist } from './fridgePlayer';

const levels = NOTE_LEVELS.map(fridgeLevel);

describe('the notes', () => {
  it('hang on fifty doors, five in every world, from the very first one', () => {
    expect(NOTE_LEVELS.length).toBe(50);
    expect(new Set(NOTE_LEVELS).size).toBe(50);
    for (let w = 0; w < 10; w++) expect(NOTE_LEVELS.filter((l) => Math.floor(l / PER_WORLD) === w).length, `world ${w + 1}`).toBe(5);
    expect(NOTE_LEVELS[0]).toBeLessThan(6);
    // the crowned level at the end of a world is special enough
    for (const l of NOTE_LEVELS) expect(l % PER_WORLD).not.toBe(PER_WORLD - 1);
    // all six kinds, and hardly ever the same one twice in a row
    expect(new Set(NOTE_LIST.map((n) => n[1])).size).toBe(6);
    for (let i = 1; i < NOTE_LIST.length; i++) expect(NOTE_LIST[i][1], `level ${NOTE_LIST[i][0]}`).not.toBe(NOTE_LIST[i - 1][1]);
    for (let i = 0; i < FRIDGE_COUNT; i++) expect(!!fridgeLevel(i).note, `level ${i + 1}`).toBe(NOTE_LEVELS.includes(i));
  });

  it('are about things you can tell apart', () => {
    for (const l of levels) {
      const n = l.note!;
      expect(n.things.length).toBe({ friends: 2, tower: 2, bare: 2, fight: 3, nap: 0, shelf: n.things.length }[n.kind]);
      if (n.kind === 'shelf') expect([2, 3]).toContain(n.things.length);
      expect(new Set(n.things.map((i) => l.things[i].good)).size).toBe(n.things.length);
      // "the Sandwich": there is only one in the whole level
      for (const i of n.things) expect(l.things.filter((t) => nameOf(t.good) === nameOf(l.things[i].good)).length, `level ${l.index + 1}: ${l.things[i].good}`).toBe(1);
    }
  });

  it('say in one short sentence what to do, with every name in it', () => {
    for (const l of levels) {
      const t = noteText(l, l.note!);
      expect(t.text.replaceAll('**', '').length, t.text).toBeLessThan(110);
      for (const i of l.note!.things) if (l.note!.things.length) expect(t.text).toContain(`**${nameOf(l.things[i].good)}**`);
      expect(t.short.length, t.short).toBeLessThanOrEqual(40);
      expect(t.oops.length, t.oops).toBeLessThanOrEqual(40);
      expect(t.title.length).toBeLessThan(22);
    }
  });

  it('can all come true: the packing every level was made from does it', () => {
    for (const l of levels) {
      expect(noteHolds(l, l.solution, l.note!), `level ${l.index + 1}`).toBe(true);
      expect(noteState(l, l.solution).mood).toBe('done');
      expect(noteState(l, l.solution.map(() => null)).mood, `level ${l.index + 1} empty`).toBe(l.note!.kind === 'nap' ? 'fine' : 'todo');
    }
  });

  it('leave room for a cat on the cushion', () => {
    for (const l of levels) {
      const n = l.note!;
      if (n.kind !== 'nap') continue;
      const b = l.bays[n.bay];
      expect(b.kind).not.toBe('drawer');
      expect(b.h).toBeGreaterThanOrEqual(2);
      expect(n.x + CUSHION).toBeLessThanOrEqual(b.w);
      l.solution.forEach((s, i) => {
        const c = cellsOf(l.things[i].good, s.turned);
        if (s.bay === n.bay) expect(s.x + c.w <= n.x || s.x >= n.x + CUSHION, `level ${l.index + 1}: ${l.things[i].good}`).toBe(true);
      });
    }
  });

  it('ask for something special: it hardly ever happens by accident', () => {
    let hit = 0;
    let all = 0;
    for (const l of levels) {
      const r = mulberry32(l.index * 3 + 11);
      let own = 0;
      const tries = 10;
      for (let k = 0; k < tries; k++) if (persist(l, r, null).note) own++;
      expect(own / tries, `level ${l.index + 1}`).toBeLessThanOrEqual(0.6);
      hit += own;
      all += tries;
    }
    expect(hit / all).toBeLessThan(0.1);
  });

  it('but are not hard for who thinks of them', () => {
    let first = 0;
    for (const l of levels) {
      const r = mulberry32(l.index + 5);
      const runs = [0, 1, 2, 3].map(() => persist(l, r, l.note));
      expect(runs.filter((x) => x.note).length, `level ${l.index + 1}`).toBeGreaterThanOrEqual(3);
      for (let k = 0; k < 10; k++) if (careful(l, r, l.note!)) first++;
    }
    // also without taking anything out again it works about as often as an ordinary level
    expect(first / 500).toBeGreaterThan(0.12);
  });

  it('see the difference between not yet and wrong', () => {
    const l = levels.find((x) => x.note!.kind === 'friends')!;
    const [a, b] = l.note!.things;
    const only = (...keep: number[]) => l.solution.map((s, i) => (keep.includes(i) ? s : null));
    expect(noteState(l, only(a)).mood).toBe('todo');
    expect(noteState(l, only(a, b)).mood).toBe('fine');
    const far = only(a, b);
    far[b] = { ...l.solution[b], bay: (l.solution[b].bay + 1) % l.bays.length };
    expect(noteState(l, far).mood).toBe('broken');
    expect(noteState(l, far).parts).toEqual([false, false]);
  });
});

describe('the stars and the presents', () => {
  const g = useGame.getState;
  const run = (note?: RunResult['note']): RunResult => ({ challenges: [true, true], timeMs: 60_000, misses: 0, hintsUsed: 0, note });
  const stars = (n: number) => Object.fromEntries(NOTE_LEVELS.slice(0, n).map((l) => [noteFlag(l), true]));
  beforeEach(() => {
    g().resetAll();
    g().createProfile('Mila');
  });

  it('a star brings coins, also in a level that was finished long ago', () => {
    const level = NOTE_LEVELS[0];
    const plain = g().completeLevel('fridgedreams', level, run()).coins;
    const again = g().completeLevel('fridgedreams', level, run()).coins;
    expect(plain).toBeGreaterThan(again);
    expect(g().completeLevel('fridgedreams', level, run('star')).coins).toBe(again + 60);
    expect(g().completeLevel('fridgedreams', level, run('again')).coins).toBe(again + 12);
    expect([noteCoins(undefined), noteCoins('again'), noteCoins('star')]).toEqual([0, 12, 60]);
  });

  it('the map knows what is still missing', () => {
    const level = NOTE_LEVELS[2];
    const id = levelId('fridgedreams', level);
    useGame.setState({ records: { [id]: { completed: true, trophies: 40, challenges: [true, true], bestTimeMs: 1, plays: 1 } } });
    expect(goalsOf(g(), 'fridgedreams', level).filter((x) => !x.got).map((x) => x.kind)).toEqual(['note']);
    expect(tally(g(), 'fridgedreams').missing).toEqual([level]);
    expect(tally(g(), 'fridgedreams').of).toBe(OF.fridgedreams);
    g().setFlag(noteFlag(level));
    expect(stateOf(goalsOf(g(), 'fridgedreams', level))).toBe('full');
    expect(goalsOf(g(), 'fridgedreams', 0).length).toBe(3);
  });

  it('every present is real, and comes out once', () => {
    expect(NOTE_GIFTS.at(-1)!.at).toBe(NOTE_LEVELS.length);
    for (let i = 1; i < NOTE_GIFTS.length; i++) expect(NOTE_GIFTS[i].at).toBeGreaterThan(NOTE_GIFTS[i - 1].at);
    const decor = NOTE_GIFTS.flatMap((x) => (x.reward.kind === 'decor' ? [x.reward.id] : []));
    expect(decor.slice().sort()).toEqual(NOTE_DECOR.map(([id]) => id).sort());
    for (const id of decor) {
      expect(ITEMS[id.split('~')[0]], id).toBeTruthy();
      expect(FURN_MAP[id].price, id).toBeNull();
    }
    for (const x of NOTE_GIFTS) expect(rewardName(x.reward).length).toBeGreaterThan(2);
    expect(g().claimNote(3)).toBeNull();
    useGame.setState({ flags: { ...g().flags, ...stars(6) } });
    expect(notesIn(g().flags)).toBe(6);
    expect(noteGiftsReady(g().flags).map((x) => x.at)).toEqual([3, 6]);
    const { coins } = g();
    expect(g().claimNote(3)).toEqual({ kind: 'coins', amount: 300 });
    expect(g().claimNote(3)).toBeNull();
    expect(g().coins).toBe(coins + 300);
    expect(g().claimNote(6)).toMatchObject({ kind: 'decor' });
    expect(have(g().home, 'cookieJar~gold')).toBe(1);
    // the jar of Color Sort is another one
    expect(g().claimWish(3)).toBeNull();
    useGame.setState({ flags: { ...g().flags, ...stars(50) } });
    for (const x of NOTE_GIFTS.slice(2)) expect(g().claimNote(x.at)).toEqual(x.reward);
    expect(noteGiftsReady(g().flags)).toEqual([]);
  });
});

it('nothing in a note is too small or too strange to find', () => {
  for (const l of levels) for (const i of l.note!.things) expect(GOODS[l.things[i].good].name.length, l.things[i].good).toBeLessThan(20);
});

describe('notes that moved to another door (3.1.1)', () => {
  it('a star you had stays a star, and nobody gets one for nothing', () => {
    expect(notesIn(keepStars({}))).toBe(0);
    // 3 in the first worlds, and levels 77, 204 and 248, which had a note before
    const had = Object.fromEntries([5, 7, 12, 77, 204, 248].map((l) => [noteFlag(l - 1), true]));
    const now = keepStars(had);
    expect(notesIn(now)).toBe(6);
    expect(keepStars(now)).toBe(now);
    // and everything stays everything
    const all = [5, 7, 12, 17, 24, 28, 34, 36, 45, 48, 54, 59, 64, 66, 73, 77, 82, 86, 95, 99, 101, 110, 111, 116, 124, 127, 135, 136, 145, 148, 151, 156, 162, 168, 174, 178, 185, 186, 195, 197, 204, 209, 211, 220, 222, 229, 233, 238, 241, 248];
    expect(notesIn(keepStars(Object.fromEntries(all.map((l) => [noteFlag(l - 1), true]))))).toBe(50);
    // winning a note now gives one star, not two
    for (const l of NOTE_LEVELS) expect(notesIn(keepStars({ [noteFlag(l)]: true }))).toBe(1);
  });
});
