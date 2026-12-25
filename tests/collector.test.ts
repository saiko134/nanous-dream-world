import { beforeEach, describe, expect, test, vi } from 'vitest';

// the save lives in localStorage: give it one before the store wakes up
vi.hoisted(() => {
  const m = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
});
import { STYLE_EXTRAS } from '../src/config/style';
import { COLLECTABLE, MILESTONES, collected, collectorProgress, waitingMilestones } from '../src/config/collector';
import { ACCESSORIES, SKINS } from '../src/config/cosmetics';
import { STICKERS } from '../src/config/stickers';
import { useGame } from '../src/core/store';

const skins = SKINS.map((s) => s.id);
const accs = ACCESSORIES.map((a) => a.id);
const sticks = STICKERS.map((s) => s.id);
const eyes = STYLE_EXTRAS.map((s) => s.id);

describe('the collector', () => {
  beforeEach(() => {
    useGame.setState({ ownedSkins: ['original'], ownedAccessories: [], ownedStickers: [], ownedStyle: [], flags: {}, coins: 0 });
  });

  test('the ladder goes up, ends with everything and never asks for more than there is', () => {
    MILESTONES.forEach((m, i) => {
      if (!i) return;
      expect(m.at).toBeGreaterThan(MILESTONES[i - 1].at);
      expect(m.coins).toBeGreaterThan(MILESTONES[i - 1].coins);
    });
    expect(MILESTONES.at(-1)!.at).toBe(COLLECTABLE);
    expect(collected({ ownedSkins: skins, ownedAccessories: accs, ownedStickers: sticks, ownedStyle: eyes })).toBe(COLLECTABLE);
    expect(collectorProgress(COLLECTABLE)).toEqual({ next: null, part: 1 });
    for (let n = 0; n < COLLECTABLE; n++) {
      const p = collectorProgress(n);
      expect(p.next!.at).toBeGreaterThan(n);
      expect(p.part).toBeGreaterThanOrEqual(0);
      expect(p.part).toBeLessThan(1);
    }
  });

  test("Dudley's own fur does not count", () => {
    expect(collected(useGame.getState())).toBe(0);
    expect(waitingMilestones(useGame.getState())).toEqual([]);
  });

  test('a present is there once, pays once, and stays paid', () => {
    const g = useGame.getState;
    expect(g().claimMilestone(3)).toBe(false);
    useGame.setState({ ownedAccessories: accs.slice(0, 2), ownedStickers: sticks.slice(0, 1) });
    expect(waitingMilestones(g()).map((m) => m.at)).toEqual([3]);
    expect(g().claimMilestone(6)).toBe(false);
    expect(g().claimMilestone(3)).toBe(true);
    expect(g().coins).toBe(MILESTONES[0].coins);
    expect(g().claimMilestone(3)).toBe(false);
    expect(g().coins).toBe(MILESTONES[0].coins);
    expect(waitingMilestones(g())).toEqual([]);
    // somebody with a full closet gets everything he earned
    useGame.setState({ ownedSkins: skins, ownedAccessories: accs, ownedStickers: sticks, ownedStyle: eyes });
    expect(waitingMilestones(g()).length).toBe(MILESTONES.length - 1);
  });

  test('the outfits that used to be in the shop are presents now, once', () => {
    const g = useGame.getState;
    const first = MILESTONES.find((m) => m.skin)!;
    useGame.setState({ ownedAccessories: accs.slice(0, first.at), coins: 0 });
    expect(g().claimMilestone(first.at)).toBe(true);
    expect(g().ownedSkins).toContain(first.skin);
    expect(g().newItems).toContain(first.skin);
    expect(g().coins).toBe(first.coins);
    const gifts = MILESTONES.flatMap((m) => m.skin ?? []);
    expect(gifts.slice().sort()).toEqual(SKINS.filter((s) => s.unlock.type === 'collector').map((s) => s.id).sort());
  });
});
