import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.hoisted(() => {
  const m = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
});
import { PICTURES, SET_MAP, piecesOf } from '../src/config/album';
import { have } from '../src/core/layout';
import { freshRoad } from '../src/core/road';
import { exportSave, importSave, useGame } from '../src/core/store';
import { GOLDEN_EVERY, PIECE_COINS, SLICES, canTurn, cleanWheel, freshWheel, isGolden, sliceAt, turnWheel } from '../src/core/wheel';

const noon = (d: number) => new Date(2026, 11, d, 12);
/** a dice that falls in the middle of the slice, and then anywhere */
const on = (kind: string) => {
  const i = SLICES.findIndex((s) => s.kind === kind);
  const mid = (sliceAt(i)[0] + sliceAt(i)[1]) / 720;
  let first = true;
  return () => (first ? ((first = false), mid) : 0.4);
};

describe('the Dream Wheel', () => {
  test('an honest wheel: the slices fill it exactly, and the arrow never lies', () => {
    expect(SLICES.reduce((a, s) => a + s.chance, 0)).toBe(100);
    expect(sliceAt(SLICES.length - 1)[1]).toBeCloseTo(360);
    const hits = SLICES.map(() => 0);
    for (let i = 0; i < 20000; i++) {
      const { turn } = turnWheel(freshWheel(), freshRoad(), Math.random, noon(23))!;
      const [from, to] = sliceAt(turn.slice);
      expect(turn.at).toBeGreaterThan(from);
      expect(turn.at).toBeLessThan(to);
      hits[turn.slice]++;
    }
    SLICES.forEach((s, i) => expect(Math.abs(hits[i] / 200 - s.chance)).toBeLessThan(1.8));
  });

  test('once a day, and a new day is a new turn', () => {
    const one = turnWheel(freshWheel(), freshRoad(), Math.random, noon(23))!;
    expect(canTurn(one.wheel, noon(23))).toBe(false);
    expect(turnWheel(one.wheel, one.road, Math.random, new Date(2026, 11, 23, 23, 59))).toBeNull();
    expect(turnWheel(one.wheel, one.road, Math.random, new Date(2026, 11, 24, 0, 1))!.wheel.turns).toBe(2);
  });

  test('every seventh turn pays double', () => {
    expect(Array.from({ length: 15 }, (_, i) => isGolden(i)).flatMap((g, i) => (g ? [i + 1] : []))).toEqual([GOLDEN_EVERY, GOLDEN_EVERY * 2]);
    const gold = { date: '', turns: GOLDEN_EVERY - 1 };
    expect(turnWheel(gold, freshRoad(), on('jackpot'), noon(23))!.turn).toMatchObject({ golden: true, coins: 5000 });
    expect(turnWheel(gold, freshRoad(), on('decor'), noon(23))!.turn.decor).toHaveLength(2);
    expect(new Set(turnWheel(gold, freshRoad(), on('piece'), noon(23))!.turn.pieces).size).toBe(2);
  });

  test('a piece is always a new one and never a golden one, and coins when there are none left', () => {
    let road = { ...freshRoad(), focus: 'sea' in SET_MAP ? 'sea' : null };
    const plain = piecesOf(1).filter((p) => !p.gold).length;
    for (let i = 0; i < plain; i++) {
      const r = turnWheel(freshWheel(), road, on('piece'), noon(23))!;
      expect(r.turn.pieces).toHaveLength(1);
      expect(road.pics).not.toContain(r.turn.pieces[0]);
      expect(PICTURES.find((p) => p.id === r.turn.pieces[0])!.gold).toBe(false);
      road = r.road as typeof road;
    }
    expect(road.pics).toHaveLength(plain);
    expect(turnWheel(freshWheel(), road, on('piece'), noon(23))!.turn).toMatchObject({ pieces: [], coins: PIECE_COINS });
  });

  test('nothing strange in the save', () => {
    expect(cleanWheel(undefined)).toEqual(freshWheel());
    expect(cleanWheel({ date: 5, turns: -3 })).toEqual(freshWheel());
    expect(cleanWheel({ date: '2026-12-23', turns: 8.7 })).toEqual({ date: '2026-12-23', turns: 8 });
  });

  describe('in the game', () => {
    beforeEach(() => {
      useGame.getState().resetAll();
      useGame.getState().createProfile('Mila');
      return () => void vi.restoreAllMocks();
    });
    test('furniture lands in the cupboard, coins in the purse, and never any food', () => {
      vi.spyOn(Math, 'random').mockImplementation(on('decor'));
      const before = useGame.getState().home;
      const turn = useGame.getState().turnWheel()!;
      expect(have(useGame.getState().home, turn.decor[0])).toBe(have(before, turn.decor[0]) + 1);
      expect(useGame.getState().home.pantry).toEqual(before.pantry);
      expect(useGame.getState().turnWheel()).toBeNull();
      useGame.setState({ wheel: freshWheel(), coins: 0 });
      vi.spyOn(Math, 'random').mockImplementation(on('jackpot'));
      expect(useGame.getState().turnWheel()!.coins).toBe(2500);
      expect(useGame.getState().coins).toBe(2500);
    });
    test('a backup does not give a second turn', () => {
      useGame.getState().turnWheel();
      const kept = exportSave();
      expect(kept.state.wheel!.turns).toBe(1);
      useGame.getState().resetAll();
      expect(importSave(kept)).toBe(true);
      expect(useGame.getState().turnWheel()).toBeNull();
    });
  });
});
