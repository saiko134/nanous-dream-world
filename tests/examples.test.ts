import { expect, test, vi } from 'vitest';

vi.hoisted(() => {
  const m = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
});
import { NOTES, VISIT_GIFT_MAP } from '../src/core/visits';
import { examples } from '../src/services/houseExamples';

test('the example houses of the sandbox can be visited like real ones', async () => {
  const doors = await examples.doors();
  expect(doors).toHaveLength(2);
  for (const d of doors) {
    expect(d.example).toBe(true);
    const h = (await examples.visit(d.id))!;
    expect(h.home.stuff.length).toBeGreaterThan(20);
    expect(await examples.nice(d.id, 'pet')).toEqual({ ok: true });
    expect(await examples.nice(d.id, 'pet')).toEqual({ ok: false, reason: 'today' });
    expect(await examples.nice(d.id, 'gift', 'fish', 0)).toEqual({ ok: true });
    expect((await examples.visit(d.id))!).toMatchObject({ petted: true, gifted: true, pets: d.pets + 1 });
  }
  expect(await examples.visit('nobody')).toBeNull();
  for (const l of await examples.book()) if (l.kind === 'gift') expect(VISIT_GIFT_MAP[l.gift!] && NOTES[l.note!]).toBeTruthy();
});
