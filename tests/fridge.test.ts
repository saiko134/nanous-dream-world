/** Fridge Dreams: every fridge can be packed, the rules hold, and it gets harder step by step up to level 100. */
import { describe, expect, it } from 'vitest';
import { GOODS, GOOD_IDS, areaOf, cellsOf } from '../src/games/fridgedreams/goods';
import { Fridge } from '../src/games/fridgedreams/logic';
import { FRIDGE_COUNT, fridgeLevel, fridgeTheme, storageOf } from '../src/games/fridgedreams/levels';
import { STORAGES, STORAGE_IDS } from '../src/games/fridgedreams/storages';
import { levelCount } from '../src/config/games';
import { mulberry32 } from '../src/core/util';
import { neat, stubborn } from './fridgePlayer';

const all = Array.from({ length: FRIDGE_COUNT }, (_, i) => fridgeLevel(i));

/** packs a level along its own solution, basket by basket */
function solve(index: number) {
  const l = fridgeLevel(index);
  const f = new Fridge(l);
  for (let guard = 0; guard < 400 && !f.done; guard++) {
    const todo = f.waiting.sort((a, b) => l.solution[a].y - l.solution[b].y);
    if (!todo.length) {
      if (!f.nextBasket()) break;
      continue;
    }
    const i = todo[0];
    const s = l.solution[i];
    if (f.turned[i] !== s.turned) f.turn(i);
    if (!f.place(i, s.bay, s.x, s.y)) return f;
  }
  return f;
}

describe('groceries', () => {
  it('stand on a full base and have sane facts', () => {
    for (const id of GOOD_IDS) {
      const d = GOODS[id];
      const base = d.cells.filter((c) => c[1] === 0).length;
      expect(base, id).toBe(d.w);
      for (const [x, y] of d.cells)
        if (y > 0)
          expect(
            d.cells.some((c) => c[0] === x && c[1] === y - 1),
            `${id} floats`,
          ).toBe(true);
      if (d.turn) expect(d.cells.length, `${id} can only turn as a box`).toBe(d.w * d.h);
      if (d.turn) expect(cellsOf(id, true)).toMatchObject({ w: d.h, h: d.w });
      expect(d.v).toBeGreaterThan(0);
    }
  });
});

describe('levels', () => {
  it('there is one for every name', () => expect(FRIDGE_COUNT).toBe(levelCount('fridgedreams')));

  it('every fridge can be packed without moving anything twice', () => {
    for (const l of all) {
      const f = solve(l.index);
      expect(f.done, `level ${l.index + 1}`).toBe(true);
      expect(f.repacks, `level ${l.index + 1}`).toBe(0);
      expect(f.gaps().length, `level ${l.index + 1} spare`).toBe(l.spare);
    }
  });

  it('is the same every time', () => {
    expect(JSON.stringify(fridgeLevel(40))).toBe(JSON.stringify(all[40]));
  });

  it('shows what the name promises', () => {
    let hit = 0;
    let n = 0;
    for (const l of all) {
      const th = new Set(fridgeTheme(l.index));
      for (const g of th) {
        expect(GOODS[g], `level ${l.index + 1}: ${g}`).toBeTruthy();
        n++;
        if (l.things.some((t) => t.good === g)) hit++;
      }
      expect(
        l.things.some((t) => th.has(t.good)),
        `level ${l.index + 1} has nothing of its theme`,
      ).toBe(true);
    }
    expect(hit / n).toBeGreaterThan(0.85);
  });

  it('only asks for what belongs in that kind of place', () => {
    for (const l of all) {
      const ok = new Set<string>(STORAGES[l.storage].goods);
      expect(l.storage).toBe(storageOf(l.index));
      for (const g of fridgeTheme(l.index)) expect(ok.has(g), `level ${l.index + 1} is about ${g}, not for a ${STORAGES[l.storage].name}`).toBe(true);
      for (const t of l.things) expect(ok.has(t.good), `level ${l.index + 1}: ${t.good} in a ${STORAGES[l.storage].name}`).toBe(true);
      if (l.bays.some((b) => b.kind === 'drawer')) expect(STORAGES[l.storage].fresh, `level ${l.index + 1}`).not.toBe('');
    }
    for (const id of STORAGE_IDS) for (const g of STORAGES[id].goods) expect(GOODS[g], `${id}: ${g}`).toBeTruthy();
    // frozen food never goes where nothing can be frozen
    for (const id of ['pantry', 'market', 'bakery', 'lunch', 'living', 'kitchen', 'bath', 'toys', 'fashion', 'pets', 'garden'] as const)
      for (const g of STORAGES[id].goods) expect(GOODS[g].cold, `${id}: ${g}`).toBeFalsy();
  });

  it('takes you to many kinds of places, right from the start', () => {
    const kinds = (a: number, b: number) => new Set(all.slice(a, b).map((l) => l.storage)).size;
    expect(kinds(0, 6)).toBe(6);
    expect(kinds(0, 15)).toBeGreaterThanOrEqual(12);
    expect(kinds(0, 25)).toBe(STORAGE_IDS.length);
    // it is not all about fridges
    const cold = (a: number, b: number) => all.slice(a, b).filter((l) => l.storage === 'fridge' || l.storage === 'drinks').length;
    expect(cold(0, 125)).toBeLessThanOrEqual(20);
    expect(cold(125, 250)).toBeLessThanOrEqual(25);
    for (let w = 0; w < 10; w++) expect(kinds(w * 25, w * 25 + 25), `world ${w + 1}`).toBeGreaterThanOrEqual(6);
    for (let i = 2; i < all.length; i++) expect(all[i].storage === all[i - 1].storage && all[i].storage === all[i - 2].storage, `level ${i + 1} is the third ${all[i].storage} in a row`).toBe(false);
  });

  it('grows step by step until level 100, and not after that', () => {
    const avg = (w: number, f: (l: (typeof all)[number]) => number) => all.filter((l) => l.world === w).reduce((s, l) => s + f(l), 0) / 25;
    const rows = Array.from({ length: 10 }, (_, w) => ({
      things: avg(w, (l) => l.things.length),
      cells: avg(w, (l) => l.things.reduce((n, t) => n + areaOf(t.good), 0)),
      kinds: avg(w, (l) => new Set(l.things.map((t) => t.good)).size),
      baskets: avg(w, (l) => l.baskets),
      spare: avg(w, (l) => l.spare / l.bays.reduce((n, b) => n + b.w * b.h, 0)),
      par: avg(w, (l) => l.parMs / 1000),
    }));
    if (process.env.SHOW) {
      console.table(rows);
      console.log(all.map((l) => `${l.index + 1}:${l.things.length}/${l.baskets}/${l.spare}`).join(' '));
    }
    for (let w = 1; w < 4; w++) {
      expect(rows[w].things).toBeGreaterThan(rows[w - 1].things);
      expect(rows[w].cells).toBeGreaterThan(rows[w - 1].cells);
      expect(rows[w].spare).toBeLessThan(rows[w - 1].spare + 0.005);
    }
    // from there on: never an easy cupboard, and never more than the fourth world asked
    for (let w = 4; w < 10; w++) {
      expect(rows[w].cells, `world ${w + 1}`).toBeGreaterThan(rows[2].cells * 0.97);
      expect(rows[w].cells, `world ${w + 1}`).toBeLessThan(rows[3].cells * 1.06);
      expect(rows[w].things, `world ${w + 1}`).toBeLessThan(rows[3].things * 1.08);
    }
    expect(all[0].things.length).toBeGreaterThanOrEqual(8);
    expect(all[0].baskets).toBeLessThanOrEqual(2);
    expect(all[99].things.length).toBeGreaterThanOrEqual(20);
    for (const l of all.slice(100)) expect(l.things.length, `level ${l.index + 1}`).toBeGreaterThanOrEqual(13);
    // always readable on a small phone
    for (const l of all) {
      expect(l.W).toBeLessThanOrEqual(8.8);
      expect(l.H).toBeLessThanOrEqual(11);
      expect(l.things.length).toBeLessThanOrEqual(44);
      for (let b = 0; b < l.baskets; b++) expect(l.things.filter((t) => t.basket === b).length).toBeLessThanOrEqual(10);
    }
  });
});

describe('the shopping', () => {
  it('is different in every level, from the very first one', () => {
    for (const l of all) {
      const n = new Map<string, number>();
      for (const t of l.things) n.set(t.good, (n.get(t.good) ?? 0) + 1);
      // hardly anything comes twice
      expect(Math.max(...n.values()), `level ${l.index + 1}`).toBeLessThanOrEqual(3);
      expect(n.size / l.things.length, `level ${l.index + 1}`).toBeGreaterThan(0.7);
    }
    const kinds = (a: number, b: number) => new Set(all.slice(a, b).flatMap((l) => l.things.map((t) => t.good))).size;
    expect(kinds(0, 5)).toBeGreaterThan(30);
    expect(kinds(0, 10)).toBeGreaterThan(50);
    expect(kinds(0, 25)).toBeGreaterThan(95);
    expect(kinds(0, 125)).toBeGreaterThan(250);
    expect(kinds(0, 250)).toBe(GOOD_IDS.length);
  });

  it('no two fridges in a row look alike', () => {
    const shape = (l: (typeof all)[number]) => l.bays.map((b) => `${b.kind}${b.w}x${b.h}`).join();
    for (let i = 1; i < all.length; i++) expect(shape(all[i])).not.toBe(shape(all[i - 1]));
    expect(new Set(all.map(shape)).size).toBeGreaterThan(200);
  });
});

describe('how hard it is', () => {
  it('starts friendly, slowly asks for a real plan, and stays as it is after level 100', () => {
    const tries = 12;
    const share = Array.from({ length: 10 }, (_, w) => {
      let ok = 0;
      for (const l of all.slice(w * 25, w * 25 + 25)) {
        const r = mulberry32(l.index + 77);
        for (let k = 0; k < tries; k++) if (neat(l, r)) ok++;
      }
      return ok / (25 * tries);
    });
    if (process.env.SHOW) console.log(share);
    // how often tidy stacking without a plan works at the first try
    expect(share[0]).toBeGreaterThan(0.55);
    expect(share[0]).toBeLessThan(0.85);
    for (let w = 1; w < 4; w++) expect(share[w]).toBeLessThan(share[w - 1]);
    expect(share[3]).toBeLessThan(0.3);
    // no world after that is harder than the end of the fourth, and none is a walk in the park
    for (let w = 4; w < 10; w++) {
      expect(share[w], `world ${w + 1}`).toBeGreaterThan(0.08);
      expect(share[w], `world ${w + 1}`).toBeLessThan(0.24);
    }
  });

  it('but someone who keeps trying gets there', () => {
    for (const i of [0, 4, 9, 24, 40, 60, 80, 100, 124, 140, 160, 180, 200, 220, 249]) {
      const r = mulberry32(i + 5);
      const n = [0, 1, 2].map(() => stubborn(all[i], r)).filter((m) => m >= 0);
      expect(n.length, `level ${i + 1}`).toBeGreaterThan(0);
    }
  });
});

describe('rules', () => {
  it('nothing floats, frozen food needs the freezer', () => {
    for (const l of all) {
      const f = solve(l.index);
      l.things.forEach((t, i) => {
        const s = f.spots[i]!;
        expect(Fridge.zone(t.good, l.bays[s.bay].kind)).toBeNull();
      });
    }
  });

  it('what carries something cannot be taken out, everything else can', () => {
    const f = solve(60);
    f.level.things.forEach((_, i) => {
      const heavy = f.carries(i).length > 0;
      const g = new Fridge(f.level, f.save());
      expect(g.takeOut(i)).toBe(!heavy);
      if (!heavy) expect(g.repacks).toBe(1);
    });
  });

  it('a fridge never gets stuck: from any mess you can get everything out again', () => {
    const r = mulberry32(5);
    for (const index of [12, 40, 66, 90, 124]) {
      const l = fridgeLevel(index);
      const f = new Fridge(l);
      f.basket = l.baskets - 1;
      for (let k = 0; k < 500; k++) {
        const i = Math.floor(r() * l.things.length);
        const bay = Math.floor(r() * l.bays.length);
        if (f.spots[i] === null && r() < 0.5) f.turn(i);
        f.place(i, bay, Math.floor(r() * l.bays[bay].w), Math.floor(r() * l.bays[bay].h));
      }
      expect(f.placed).toBeGreaterThan(3);
      for (let guard = 0; guard < 200 && f.placed; guard++) f.spots.forEach((s, i) => s && f.takeOut(i));
      expect(f.placed).toBe(0);
    }
  });

  it('undo goes back one step and still counts as moving twice', () => {
    const l = fridgeLevel(3);
    const f = new Fridge(l);
    const i = f.waiting.find((k) => l.solution[k].y === 0)!;
    const s = l.solution[i];
    if (f.turned[i] !== s.turned) f.turn(i);
    expect(f.place(i, s.bay, s.x, s.y)).toBe(true);
    expect(f.undo()).toBe(true);
    expect(f.spots[i]).toBeNull();
    expect(f.repacks).toBe(1);
    expect(f.undo()).toBe(false);
  });

  it('saves and loads, and refuses a broken save', () => {
    const l = fridgeLevel(50);
    const f = solve(50);
    const s = JSON.parse(JSON.stringify(f.save()));
    expect(Fridge.valid(s, l)).toBe(true);
    expect(new Fridge(l, s).done).toBe(true);
    expect(Fridge.valid(s, fridgeLevel(51))).toBe(false);
    const bad = JSON.parse(JSON.stringify(s));
    bad.spots[0] = { bay: 0, x: 40, y: 0, turned: false };
    expect(Fridge.valid(bad, l)).toBe(false);
    expect(Fridge.valid(null, l)).toBe(false);
  });
});
