/** The free pass: what is on it, what it costs, and that a reward is handed out exactly once. */
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { FULL_ENERGY, HEADLINERS, LAST_TIER, TIERS, cleanPass, freshPass, missionsFor, tierAt, tierProgress, waitingTiers } from '../src/config/battlepass';
import { ACCESSORIES, SHOP_ACCESSORIES, SKINS } from '../src/config/cosmetics';
import { STICKERS, cleanPodium } from '../src/config/stickers';

// the save lives in localStorage: give it one before the store wakes up
vi.hoisted(() => {
  const m = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
});
import { useGame } from '../src/core/store';

const ids = (kind: string) => TIERS.flatMap((t) => (t.reward.kind === kind && 'id' in t.reward ? [t.reward.id as string] : []));

describe('what is on the pass', () => {
  test('thirty tiers, with the big outfits on 10, 20 and 30', () => {
    expect(LAST_TIER).toBe(30);
    expect(HEADLINERS.map((t) => [t.tier, 'id' in t.reward && t.reward.id])).toEqual([[10, 'crimsonHex'], [20, 'pantherPrincess'], [30, 'drDuddley']]);
  });

  test('every reward that belongs to the pass is on it exactly once', () => {
    expect(ids('skin').sort()).toEqual(SKINS.filter((s) => s.unlock.type === 'pass').map((s) => s.id).sort());
    expect(ids('accessory').sort()).toEqual(ACCESSORIES.filter((a) => a.price === null).map((a) => a.id).sort());
    expect(ids('sticker').sort()).toEqual(STICKERS.map((s) => s.id).sort());
  });

  test('nothing on the pass is for sale', () => {
    for (const a of SHOP_ACCESSORIES) expect(ids('accessory')).not.toContain(a.id);
  });
});

describe('energy', () => {
  test('tiers cost more and more, and add up', () => {
    let sum = 0;
    TIERS.forEach((t, i) => {
      sum += t.cost;
      expect(t.total).toBe(sum);
      if (i) expect(t.cost).toBeGreaterThanOrEqual(TIERS[i - 1].cost);
      expect(tierAt(t.total)).toBe(t.tier);
      expect(tierAt(t.total - 1)).toBe(t.tier - 1);
    });
    expect(tierProgress(FULL_ENERGY)).toMatchObject({ tier: 30, part: 1, done: true });
    expect(tierProgress(0)).toMatchObject({ tier: 0, part: 0, done: false });
  });

  test('three different missions a day, the same ones all day long', () => {
    for (let d = 1; d <= 28; d++) {
      const day = `2027-02-${String(d).padStart(2, '0')}`;
      const m = missionsFor(day);
      expect(m).toHaveLength(3);
      expect(new Set(m.map((x) => x.id)).size).toBe(3);
      expect(missionsFor(day)).toEqual(m);
    }
  });
});

describe('claiming', () => {
  const start = useGame.getState();
  beforeEach(() => useGame.setState({ ...start, coins: 0, ownedStickers: [], podium: [], newItems: [], pass: freshPass() }));

  test('a locked tier gives nothing', () => {
    expect(useGame.getState().claimTier(1)).toBeNull();
    expect(useGame.getState().ownedStickers).toEqual([]);
  });

  test('a tier is handed out once', () => {
    useGame.setState({ pass: { ...freshPass(), energy: TIERS[1].total } });
    const g = useGame.getState;
    expect(waitingTiers(g().pass)).toHaveLength(2);
    expect(g().claimTier(2)).toEqual({ kind: 'coins', amount: 100 });
    expect(g().claimTier(2)).toBeNull();
    expect(g().coins).toBe(100);
    expect(g().claimTier(1)).toMatchObject({ kind: 'sticker', id: 'kaboom' });
    expect(g().ownedStickers).toEqual(['kaboom']);
    expect(waitingTiers(g().pass)).toHaveLength(0);
    for (const t of [0, -1, 31, 1.5, NaN]) expect(g().claimTier(t)).toBeNull();
  });

  test('the whole pass gives everything', () => {
    useGame.setState({ pass: { ...freshPass(), energy: FULL_ENERGY + 500 } });
    for (const t of TIERS) expect(useGame.getState().claimTier(t.tier), `tier ${t.tier}`).not.toBeNull();
    const g = useGame.getState();
    expect(g.ownedStickers.slice().sort()).toEqual(STICKERS.map((s) => s.id).sort());
    for (const id of ids('skin')) expect(g.ownedSkins).toContain(id);
    for (const id of ids('accessory')) expect(g.ownedAccessories).toContain(id);
    expect(g.coins).toBe(TIERS.reduce((n, t) => n + (t.reward.kind === 'coins' ? t.reward.amount : 0), 0));
  });

  test('only your own stickers fit on your podium', () => {
    useGame.setState({ ownedStickers: ['kaboom'] });
    useGame.getState().setPodium([{ s: 'kaboom', x: 50, y: 50, r: 0, z: 100 }, { s: 'ironMask', x: 50, y: 50, r: 0, z: 100 }]);
    expect(useGame.getState().podium.map((p) => p.s)).toEqual(['kaboom']);
  });
});

test('damaged saves are repaired instead of trusted', () => {
  for (const raw of [undefined, null, 7, 'x', [], { energy: -5 }, { energy: 'many', claimed: 'all' }, { energy: Infinity }]) {
    const p = cleanPass(raw as any);
    expect(p.energy).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(p.energy)).toBe(true);
    expect(Array.isArray(p.claimed)).toBe(true);
  }
  expect(cleanPodium([{ s: '__proto__' }, { s: 'toString' }, null, { s: 'meow', x: NaN, y: 1e9, r: -999, z: 0 }])).toEqual([{ s: 'meow', x: 50, y: 100, r: -180, z: 60 }]);
});
