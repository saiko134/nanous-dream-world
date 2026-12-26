/** The new Dream Rooms: a room that wakes up, presents, wishes and Dudley's magic (games/dreamrooms/dream.ts). */
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { CHARGE, NIGHTS, airGoal, dawnLeft, magicCount, magicGoal, nightLeft, nightOf, presentsOf, wakeReach, warmth } from '../src/games/dreamrooms/dream';
import { N, paintBall } from '../src/games/dreamrooms/wake';
import { actOf } from '../src/games/dreamrooms/acts';
import { ITEMS, itemDef } from '../src/games/dreamrooms/items';
import { roomLevel } from '../src/games/dreamrooms/levels';
import type { ResolvedRoom } from '../src/games/dreamrooms/roomDef';

let rooms: ResolvedRoom[] = [];
beforeAll(() => {
  rooms = Array.from({ length: 125 }, (_, i) => roomLevel(i));
});

describe('presents', () => {
  it('are in every room, one in a box at most and never the first thing out of it', () => {
    for (const r of rooms) {
      const gifts = presentsOf(r);
      expect(gifts.size, r.def.name).toBeGreaterThanOrEqual(2);
      let at = 0;
      for (const size of r.boxes) {
        const here = [...gifts].filter((i) => i >= at && i < at + size);
        expect(here.length).toBeLessThanOrEqual(1);
        expect(here).not.toContain(at);
        at += size;
      }
      // the same ones when you come back to a room that was half done
      expect([...presentsOf(r)]).toEqual([...gifts]);
    }
  });
});

describe("Dudley's magic", () => {
  it('comes quickly in the first room, and a little slower every time after that', () => {
    expect(magicGoal(0, 35, 0)).toBeLessThan(magicGoal(1, 29, 0));
    for (const things of [26, 60, 137]) for (let c = 0; c < 6; c++) expect(magicGoal(9, things, c + 1)).toBeGreaterThanOrEqual(magicGoal(9, things, c));
  });
  it('helps, but leaves about half of every room to you at least, also when every wish comes true', () => {
    rooms.forEach((r, level) => {
      const all = r.slots.length;
      let placed = 0;
      let hands = 0;
      let charge = 0;
      let casts = 0;
      while (placed < all) {
        placed++;
        hands++;
        // a wish now and then (one in six is a lot), and the presents
        charge += CHARGE.place + (hands % 6 === 0 ? CHARGE.wish : 0) + (hands % 9 === 0 ? CHARGE.present : 0);
        if (charge >= magicGoal(level, all, casts)) {
          placed = Math.min(all, placed + magicCount(all));
          charge = 0;
          casts++;
        }
      }
      expect(casts, `level ${level + 1}`).toBeGreaterThanOrEqual(1);
      expect(hands / all, `level ${level + 1}`).toBeGreaterThan(0.47);
    });
  });
  it('never lets more float around than there is room for', () => {
    for (let l = 0; l < 125; l++) for (const spots of [3, 5, 8]) expect(airGoal(l, spots)).toBeLessThanOrEqual(spots);
  });
});

describe('the room wakes up', () => {
  /** how much of the floor and of both walls is awake */
  const awake = (r: ResolvedRoom, count: number) => {
    const data = new Uint8Array(N * N * 4);
    const slots = new Map(r.slots.map((s) => [s.id, s]));
    r.order.slice(0, count).forEach((id, i) => {
      const s = slots.get(id)!;
      paintBall(data, r, s.pos[0], s.pos[1] + s.height * 0.4, s.pos[2], wakeReach(s, !!itemDef(s.kind).light, r, i / r.slots.length), !r.def.site);
    });
    const part = (ch: number) => {
      let n = 0;
      for (let i = ch; i < data.length; i += 4) n += data[i];
      return n / (N * N * 255);
    };
    return { floor: part(0), walls: (part(1) + part(2)) / 2 };
  };
  it('a little with the first things and nearly everywhere with the last', () => {
    for (const r of rooms) {
      const few = awake(r, 3);
      const all = awake(r, r.slots.length);
      expect(few.floor, r.def.name).toBeLessThan(0.9);
      expect(few.floor, r.def.name).toBeLessThan(all.floor);
      expect(all.floor, r.def.name).toBeGreaterThan(0.75);
      if (!r.def.site) expect(all.walls, r.def.name).toBeGreaterThan(0.55);
    }
  });
  it('does not touch the walls out in the open', () => {
    const data = new Uint8Array(N * N * 4);
    paintBall(data, { W: 5, H: 3, D: 5 }, 0.2, 1, 0.2, 2, false);
    let floor = 0;
    let wall = 0;
    for (let i = 0; i < data.length; i += 4) {
      floor += data[i];
      wall += data[i + 1] + data[i + 2];
    }
    expect(floor).toBeGreaterThan(0);
    expect(wall).toBe(0);
  });
  it('goes from the night over the dawn to the day', () => {
    expect(nightLeft(0)).toBe(1);
    expect(dawnLeft(0)).toBe(1);
    expect(nightLeft(1)).toBe(0);
    expect(dawnLeft(1)).toBe(0);
    // the night is gone before the last of the dawn
    expect(nightLeft(0.75)).toBe(0);
    expect(dawnLeft(0.75)).toBeGreaterThan(0.4);
    for (let p = 0; p < 1; p += 0.05) {
      expect(nightLeft(p + 0.05)).toBeLessThanOrEqual(nightLeft(p));
      expect(dawnLeft(p + 0.05)).toBeLessThanOrEqual(dawnLeft(p));
    }
  });
  it('sleeps in another colour than the room before, with a sky that belongs to it', () => {
    for (let l = 1; l < 125; l++) expect(nightOf(l)).not.toBe(nightOf(l - 1));
    const css = readFileSync('src/styles/games.css', 'utf8');
    for (let i = 1; i < NIGHTS.length; i++) expect(css).toContain(`.dr-night.n${i} {`);
  });
  it('tells how close you are, more kindly in the first rooms', () => {
    expect(warmth(40, 50, 0)).toBe(1);
    expect(warmth(400, 50, 0)).toBe(0);
    expect(warmth(110, 50, 0)).toBeGreaterThan(warmth(110, 50, 4));
  });
});

describe('everything does something of its own', () => {
  it('with a rule for the kinds that exist, and enough different things to see in every room', () => {
    // every name in a rule belongs to a real thing
    const src = readFileSync('src/games/dreamrooms/acts.ts', 'utf8');
    const names = [...src.matchAll(/\^\(([^)]*)\)\$/g)].flatMap((m) => m[1].split('|')).filter((n) => /^[a-zA-Z0-9]+$/.test(n));
    const kinds = new Set(Object.keys(ITEMS));
    expect(names.filter((n) => !kinds.has(n))).toEqual([]);
    for (const r of rooms) {
      const acts = r.slots.map((s) => actOf(s.kind, itemDef(s.kind)));
      expect(new Set(acts).size, r.def.name).toBeGreaterThanOrEqual(6);
    }
  });
  it('knows its lamps, instruments and plants', () => {
    const act = (k: string) => actOf(k, itemDef(k));
    expect(act('tableLamp')).toBe('lamp');
    expect(act('fireplace')).toBe('fire');
    expect(act('piano')).toBe('music');
    expect(act('plantBig')).toBe('grow');
    expect(act('teddy')).toBe('play');
    expect(act('bed')).toBe('cosy');
  });
});
