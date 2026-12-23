import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ALBUM, PICTURES } from '../src/config/album';
import { BIG_ITEMS, isBig } from '../src/config/road';
import { bestOf, gradeOf, showOrder } from '../src/core/chestOrder';
import { freshRoad, itemFor, openChest, type Loot } from '../src/core/road';
import { Script } from '../src/core/script';

const gold = PICTURES.find((p) => p.gold)!;
const plain = PICTURES.find((p) => !p.gold)!;
const none = { accessories: [], stickers: [] };

describe('the order of the chest show', () => {
  const loot: Loot[] = [BIG_ITEMS[0], { kind: 'picture', id: gold.id, isNew: true }, { kind: 'wild' }, { kind: 'picture', id: plain.id, isNew: true }, { kind: 'picture', id: plain.id, isNew: false }, { kind: 'food', id: 'iceCream' as never }, { kind: 'coins', amount: 40 }];

  it('keeps the best for last', () => {
    expect(showOrder(loot).map((l) => (l.kind === 'picture' ? (l.isNew ? (l.id === gold.id ? 'gold' : 'new') : 'double') : l.kind))).toEqual(['food', 'coins', 'double', 'new', 'gold', 'wild', BIG_ITEMS[0].kind]);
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
  it('is known before it opens, so Duddley can get dressed', () => {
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
    await vi.advanceTimersByTimeAsync(210);
    expect(seen).toEqual([0, 1]);
    await vi.advanceTimersByTimeAsync(100);
    expect(seen).toEqual([0, 1, 2]);
  });
  it('a tap ends a soft wait, never a hard one', async () => {
    const s = new Script();
    const seen: string[] = [];
    void s.play(async () => {
      await s.wait(5000);
      seen.push('hard');
      await s.wait(5000, true);
      seen.push('soft');
    });
    expect(s.next()).toBe(false);
    await flush();
    expect(seen).toEqual([]);
    await vi.advanceTimersByTimeAsync(5000);
    expect(s.next()).toBe(true);
    await flush();
    expect(seen).toEqual(['hard', 'soft']);
    expect(s.next()).toBe(false);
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
