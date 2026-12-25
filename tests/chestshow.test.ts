import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// before London 2027 begins: one painting, and the Doomsday pass
vi.hoisted(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.UTC(2026, 11, 25, 12));
});
import { ALBUM, PICTURES } from '../src/config/album';
import { BIG_ITEMS, isBig } from '../src/config/road';
import { bestOf, gradeOf, showOrder } from '../src/core/chestOrder';
import { freshRoad, itemFor, openChest, type Loot } from '../src/core/road';
import { Script } from '../src/core/script';

const gold = PICTURES.find((p) => p.gold)!;
const plain = PICTURES.find((p) => !p.gold)!;
const none = { accessories: [], stickers: [] };

describe('the order of the chest show', () => {
  const loot: Loot[] = [BIG_ITEMS[0], { kind: 'picture', id: gold.id, isNew: true }, { kind: 'coins', amount: 900, jackpot: true }, { kind: 'decor', id: 'cactus' }, { kind: 'picture', id: plain.id, isNew: true }, { kind: 'picture', id: plain.id, isNew: false }, { kind: 'coins', amount: 40 }];

  it('keeps the best for last', () => {
    expect(showOrder(loot).map((l) => (l.kind === 'picture' ? (l.isNew ? (l.id === gold.id ? 'gold' : 'new') : 'double') : l.kind))).toEqual(['coins', 'double', 'new', 'decor', 'gold', 'coins', BIG_ITEMS[0].kind]);
    expect(bestOf(loot)).toBe(4);
    expect(bestOf([{ kind: 'coins', amount: 1 }])).toBe(0);
  });
  it('shows everything that is in it, once', () => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    let road = { ...freshRoad(), steps: 60000 };
    for (let i = 0; i < 40; i++) {
      const o = openChest(road, 'road', none, rnd)!;
      const order = showOrder(o.loot);
      expect(order).toHaveLength(o.loot.length);
      for (const l of o.loot) expect(order).toContain(l);
      const grades = order.map(gradeOf);
      expect(grades).toEqual([...grades].sort());
      road = o.road;
    }
  });
});

describe('what waits in a big chest', () => {
  it('is known before it opens, so Dudley can get dressed', () => {
    const big = Array.from({ length: 60 }, (_, i) => i + 1).filter(isBig);
    for (const n of big.slice(0, 8)) {
      const o = openChest({ ...freshRoad(), steps: 90000, opened: n - 1 }, 'road', none, () => 0.3)!;
      expect(o.loot).toContainEqual(itemFor(n, none));
    }
  });
  it('skips what is owned already, and stops when there is nothing left', () => {
    const first = BIG_ITEMS[0];
    const mine = { accessories: first.kind === 'accessory' ? [first.id] : [], stickers: first.kind === 'sticker' ? [first.id] : [] };
    expect(itemFor(5, mine)).toEqual(BIG_ITEMS[1]);
    const all = { accessories: BIG_ITEMS.flatMap((x) => (x.kind === 'accessory' ? [x.id] : [])), stickers: BIG_ITEMS.flatMap((x) => (x.kind === 'sticker' ? [x.id] : [])) };
    expect(itemFor(5, all)).toBeNull();
  });
});

describe('the clock of the show', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());
  const flush = () => vi.advanceTimersByTimeAsync(0);

  it('plays on by itself', async () => {
    const s = new Script();
    const seen: number[] = [];
    void s.play(async () => {
      for (let i = 0; i < 3; i++) {
        await s.wait(100);
        seen.push(i);
      }
    });
    for (let i = 0; i < 13; i++) {
      s.tick(16);
      await flush();
    }
    expect(seen).toEqual([0, 1]);
    for (let i = 0; i < 7; i++) {
      s.tick(16);
      await flush();
    }
    expect(seen).toEqual([0, 1, 2]);
  });
  it('runs on the pictures: a slow phone takes longer, and nothing runs ahead of what you see', async () => {
    const s = new Script();
    const seen: string[] = [];
    void s.play(async () => {
      await s.wait(1000);
      seen.push('a');
      await s.wait(1000);
      seen.push('b');
    });
    // every fifth of a second a picture, that moves only a tenth of a second on
    for (let i = 0; i < 9; i++) {
      await vi.advanceTimersByTimeAsync(200);
      s.tick(100);
    }
    await flush();
    expect(seen).toEqual([]);
    s.tick(100);
    await flush();
    expect(seen).toEqual(['a']);
    for (let i = 0; i < 10; i++) {
      s.tick(100);
      await flush();
    }
    expect(seen).toEqual(['a', 'b']);
  });
  it('waits while nobody looks, and goes on where it was', async () => {
    let awake = true;
    const s = new Script(() => awake);
    const seen: string[] = [];
    void s.play(async () => {
      await s.wait(1000);
      seen.push('a');
    });
    await vi.advanceTimersByTimeAsync(500);
    awake = false;
    await vi.advanceTimersByTimeAsync(60_000);
    expect(seen).toEqual([]);
    awake = true;
    await vi.advanceTimersByTimeAsync(1200);
    expect(seen).toEqual(['a']);
  });
  it('reaches the end without a single picture', async () => {
    const s = new Script();
    let end = false;
    void s.play(async () => {
      for (let i = 0; i < 40; i++) await s.wait(500);
      end = true;
    });
    await vi.advanceTimersByTimeAsync(24_000);
    expect(end).toBe(true);
  });
  it('goes on at once when what it waited for has happened', async () => {
    const s = new Script();
    const seen: string[] = [];
    void s.play(async () => {
      await s.wait(3500);
      seen.push('down');
    });
    s.cut();
    await flush();
    expect(seen).toEqual(['down']);
    expect(() => s.cut()).not.toThrow();
  });
  it('stops for good, also halfway a wait', async () => {
    const s = new Script();
    const seen: string[] = [];
    const end = s.play(async () => {
      seen.push('a');
      await s.wait(100);
      seen.push('b');
    });
    s.stop();
    await end;
    await vi.advanceTimersByTimeAsync(500);
    expect(seen).toEqual(['a']);
    await s.play(async () => {
      await s.wait(1);
      seen.push('c');
    });
    expect(seen).toEqual(['a']);
  });
  it('passes real mistakes on', async () => {
    const s = new Script();
    await expect(
      s.play(async () => {
        throw new Error('oops');
      }),
    ).rejects.toThrow('oops');
  });
});

it('every page of the album has pictures the show can name', () => {
  for (const s of ALBUM) for (const p of s.pictures) expect(p.name.length).toBeGreaterThan(2);
});
