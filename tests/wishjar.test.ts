/** The Wish Jar of Color Sort: a star for every level where a wish came true, and presents along the way. */
import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.hoisted(() => {
  const m = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
});
import { rewardName } from '../src/config/battlepass';
import { FURN_MAP, WISH_DECOR } from '../src/config/furniture';
import { STYLE_ITEMS } from '../src/config/style';
import { have } from '../src/core/layout';
import { useGame } from '../src/core/store';
import { ITEMS } from '../src/games/dreamrooms/items';
import '../src/home/models';
import { WISH_GIFTS, WISH_LEVELS, giftsReady, starFlag, starsIn } from '../src/games/colorsort/special';

const g = useGame.getState;
const stars = (n: number) => Object.fromEntries(WISH_LEVELS.slice(0, n).map((i) => [starFlag(i), true]));

describe('the Wish Jar', () => {
  beforeEach(() => {
    g().resetAll();
    g().createProfile('Mila');
  });

  test('every present is real, and the last one needs every star', () => {
    expect(WISH_GIFTS.at(-1)!.at).toBe(WISH_LEVELS.length);
    for (let i = 1; i < WISH_GIFTS.length; i++) expect(WISH_GIFTS[i].at).toBeGreaterThan(WISH_GIFTS[i - 1].at);
    const ids = (kind: string) => WISH_GIFTS.flatMap((x) => (x.reward.kind === kind && 'id' in x.reward ? [x.reward.id as string] : [])).sort();
    expect(ids('decor')).toEqual(WISH_DECOR.map(([id]) => id).sort());
    expect(ids('style')).toEqual(STYLE_ITEMS.filter((s) => s.from === 'wish').map((s) => s.id).sort());
    for (const id of ids('decor')) {
      expect(ITEMS[id.split('~')[0]], id).toBeTruthy();
      expect(FURN_MAP[id].price, id).toBeNull();
    }
    for (const x of WISH_GIFTS) expect(rewardName(x.reward).length).toBeGreaterThan(2);
  });

  test('a present comes out once, and only when there are enough stars', () => {
    expect(giftsReady(g().flags)).toEqual([]);
    expect(g().claimWish(3)).toBeNull();
    useGame.setState({ flags: { ...g().flags, ...stars(6) } });
    expect(starsIn(g().flags)).toBe(6);
    expect(giftsReady(g().flags).map((x) => x.at)).toEqual([3, 6]);
    const coins = g().coins;
    expect(g().claimWish(3)).toEqual({ kind: 'coins', amount: 300 });
    expect(g().claimWish(3)).toBeNull();
    expect(g().coins).toBe(coins + 300);
    expect(g().claimWish(6)).toMatchObject({ kind: 'decor' });
    expect(have(g().home, 'wishStar~gold')).toBe(1);
    expect(g().claimWish(10)).toBeNull();
    expect(g().claimWish(7)).toBeNull();
  });

  test('a full jar gives everything', () => {
    useGame.setState({ flags: { ...g().flags, ...stars(WISH_LEVELS.length) } });
    for (const x of WISH_GIFTS) expect(g().claimWish(x.at), String(x.at)).toEqual(x.reward);
    expect(giftsReady(g().flags)).toEqual([]);
    expect(g().ownedStyle).toContain('eyes:starlight');
  });
});
