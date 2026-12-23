/** Looking after Duddley: time, care, friendship and everything it gives. */
import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
  CARE_TASKS,
  CRAVINGS,
  DECOR,
  DECOR_MAP,
  DREAMS_A_DAY,
  FIRST_DECOR,
  FOODS,
  FOOD_MAP,
  FRIEND_TOP,
  HAPPY,
  LOWEST,
  NEEDS,
  PLAY_GOAL,
  SLOTS,
  STAMPS,
  STAMP_PRIZES,
  TOYS,
  friendReward,
  heartsFor,
} from '../src/config/home';
import { ACCESSORY_MAP } from '../src/config/cosmetics';
import { HOUSE_MAP } from '../src/config/furniture';
import {
  afterGame,
  cleanHome,
  collectDream,
  craving,
  dayOf,
  eat,
  freshHome,
  friendship,
  giftReady,
  goodies,
  isHappy,
  lowNeeds,
  napLeft,
  openGift,
  openLevel,
  passTime,
  pet,
  playRound,
  toBed,
  waitingLevel,
  wake,
  wash,
  type HomeState,
} from '../src/core/care';
import { inUse, spare } from '../src/core/layout';
import { useGame } from '../src/core/store';
import { GAME_IDS } from '../src/config/games';
import { ITEMS } from '../src/games/dreamrooms/items';

// the save lives in localStorage: give it one before the store wakes up
vi.hoisted(() => {
  const m = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
});

const T0 = new Date(2026, 11, 24, 10, 0).getTime();
const HOUR = 3600_000;
const full = (h: HomeState): HomeState => ({ ...h, needs: { food: 100, fun: 100, clean: 100, sleep: 100 } });

describe('time', () => {
  test('needs go down slowly and never below the floor', () => {
    const h = full(freshHome(T0));
    const later = passTime(h, T0 + 3 * HOUR);
    expect(later.needs).toEqual({ food: 70, fun: 79, clean: 91, sleep: 82 });
    const week = passTime(h, T0 + 9 * 24 * HOUR);
    for (const n of NEEDS) expect(week.needs[n]).toBe(LOWEST);
    // many little steps make the same as one big one
    let s = h;
    for (let i = 1; i <= 180; i++) s = passTime(s, T0 + i * 60_000);
    for (const n of NEEDS) expect(s.needs[n]).toBeCloseTo(later.needs[n], 6);
  });

  test('a clock that goes back does nothing strange', () => {
    const h = full(freshHome(T0));
    expect(passTime(h, T0 - 1000).needs).toEqual(h.needs);
    const back = passTime(h, T0 - 5 * HOUR);
    expect(back.needs).toEqual(h.needs);
    expect(back.at).toBe(T0 - 5 * HOUR);
  });

  test('a nap goes on while the game is closed, ends by itself and leaves a dream', () => {
    const h = { ...full(freshHome(T0)), needs: { food: 90, fun: 90, clean: 90, sleep: 28 } };
    const bed = toBed(h, T0);
    expect(bed.done).toContain('nap');
    expect(napLeft(bed, T0)).toBeCloseTo(8, 5);
    const half = passTime(bed, T0 + 4 * 60_000);
    expect(half.needs.sleep).toBeCloseTo(64, 5);
    expect(half.asleep).toBe(T0);
    expect(half.dream).toBe(false);
    const after = passTime(bed, T0 + HOUR);
    expect(after.asleep).toBeNull();
    expect(after.dream).toBe(true);
    // the rest of the hour he was awake again
    expect(after.needs.sleep).toBeCloseTo(100 - 6 * (52 / 60), 5);
    // asleep nobody complains
    expect(lowNeeds({ ...bed, needs: { ...bed.needs, food: 10 } })).toEqual([]);
  });

  test('dreams pay a few times a day, not endlessly', () => {
    let h: HomeState = freshHome(T0);
    let coins = 0;
    for (let i = 0; i < DREAMS_A_DAY + 3; i++) {
      const got = collectDream({ ...h, dream: true });
      h = got.home;
      coins += got.coins;
    }
    expect(coins).toBe(DREAMS_A_DAY * 30);
    // woken at once: nothing dreamt
    expect(wake(toBed(h, T0), T0 + 20_000).dream).toBe(false);
    expect(wake(toBed(h, T0), T0 + 6 * 60_000).dream).toBe(true);
  });

  test('a new day brings new tasks and keeps everything else', () => {
    const h = { ...freshHome(T0), done: ['feed' as const], gift: true, plays: 5, hearts: 90, stamps: 2 };
    const next = passTime(h, T0 + 24 * HOUR);
    expect(next).toMatchObject({ day: dayOf(T0 + 24 * HOUR), done: [], gift: false, craved: false, plays: 0, hearts: 90, stamps: 2 });
  });
});

describe('care', () => {
  test('food fills him up, costs a snack and gives hearts only for what he needed', () => {
    const h = freshHome(T0);
    const a = eat(h, 'fish').home;
    expect(a.needs.food).toBe(86);
    expect(a.pantry.fish).toBe(0);
    expect(a.done).toEqual(['feed']);
    expect(a.hearts).toBeGreaterThan(h.hearts);
    const stuffed = { ...full(h), done: ['feed' as const], craved: true };
    expect(eat(stuffed, 'kibble').home.hearts).toBe(stuffed.hearts);
    // kibble never runs out
    expect(eat(h, 'kibble').home.pantry).toEqual(h.pantry);
  });

  test('the craving of the day: different every day, all of them get a turn, pays once', () => {
    const days = Array.from({ length: 8 }, (_, i) => dayOf(T0 + i * 24 * HOUR));
    expect(new Set(days.map(craving)).size).toBe(CRAVINGS.length);
    const h = { ...freshHome(T0), pantry: { [craving(dayOf(T0))]: 2 } };
    const one = eat(h, craving(h.day));
    expect(one.craved).toBe(true);
    expect(one.coins).toBeGreaterThan(0);
    expect(eat(one.home, craving(h.day)).coins).toBe(0);
  });

  test('playing, washing and stroking', () => {
    let h = { ...freshHome(T0), needs: { food: 50, fun: 20, clean: 30, sleep: 50 } };
    for (let i = 0; i < PLAY_GOAL; i++) h = playRound(h, true);
    expect(h.done).toContain('play');
    expect(h.needs.fun).toBe(60);
    expect(h.needs.sleep).toBeLessThan(50);
    h = wash(h);
    expect(h.needs.clean).toBe(100);
    expect(h.done).toContain('wash');
    const before = h.hearts;
    for (let i = 0; i < 100; i++) h = pet({ ...h, needs: { ...h.needs, fun: 100 } });
    expect(h.hearts - before).toBe(20);
  });

  test('happy is within reach and asks for all four', () => {
    const h = { ...freshHome(T0), needs: { food: HAPPY, fun: HAPPY, clean: HAPPY, sleep: HAPPY } };
    expect(isHappy(h)).toBe(true);
    expect(isHappy({ ...h, needs: { ...h.needs, clean: HAPPY - 1 } })).toBe(false);
  });
});

describe('friendship and presents', () => {
  test('levels follow the hearts, and every level has one present', () => {
    expect(friendship(0)).toEqual({ level: 1, into: 0, need: heartsFor(1) });
    expect(friendship(heartsFor(1))).toEqual({ level: 2, into: 0, need: heartsFor(2) });
    let h = { ...freshHome(T0), hearts: heartsFor(1) + heartsFor(2) + 3 };
    expect(waitingLevel(h)).toBe(2);
    const a = openLevel(h)!;
    expect(a).toMatchObject({ level: 2, prizes: [{ kind: 'toy', id: 'feather' }], coins: 0, wear: [] });
    h = openLevel(a.home)!.home;
    expect(h.level).toBe(3);
    expect(openLevel(h)).toBeNull();
    // presents that are furniture exist, and are not for sale
    const seen = new Set<string>();
    for (let l = 2; l <= FRIEND_TOP + 12; l++) {
      const list = friendReward(l);
      expect(list.length, `level ${l}`).toBeGreaterThan(0);
      for (const r of list) {
        if (r.kind === 'decor') expect(HOUSE_MAP[r.id]?.price, r.id).toBeNull();
        if (r.kind === 'toy') expect(TOYS.find((t) => t.id === r.id)?.level).toBe(l);
        if (r.kind === 'wear') expect(ACCESSORY_MAP[r.id]).toMatchObject({ price: null, from: 'home' });
        if (r.kind === 'food') expect(FOOD_MAP[r.id]).toBeDefined();
        // nothing is given twice
        if (r.kind !== 'coins' && r.kind !== 'food') {
          expect(seen, r.id).not.toContain(r.id);
          seen.add(r.id);
        }
      }
    }
    // no two levels in a row with only coins or food
    for (let l = 11; l < FRIEND_TOP; l++)
      expect(
        [l, l + 1].some((x) => friendReward(x).some((r) => r.kind !== 'coins' && r.kind !== 'food')),
        `level ${l}`,
      ).toBe(true);
  });

  test('sixty levels are a long way, but every step can be done in a few days', () => {
    let all = 0;
    for (let l = 1; l < FRIEND_TOP; l++) {
      expect(heartsFor(l)).toBeGreaterThanOrEqual(heartsFor(Math.max(1, l - 1)));
      expect(heartsFor(l)).toBeLessThanOrEqual(200);
      all += heartsFor(l);
    }
    expect(all).toBeGreaterThan(6000);
    expect(friendship(all).level).toBe(FRIEND_TOP);
    // the levels go on after that, with coins and snacks
    expect(friendship(all + 5000).level).toBeGreaterThan(FRIEND_TOP + 20);
  });

  test('things to wear go to the Locker, coins to the purse', () => {
    const s = useGame.getState();
    useGame.setState({
      coins: 0,
      ownedAccessories: [],
      newItems: [],
      home: { ...freshHome(Date.now()), level: 21, hearts: Array.from({ length: 21 }, (_, i) => heartsFor(i + 1)).reduce((a, b) => a + b, 0) },
    });
    const got = s.tend((h) => openLevel(h))!;
    expect(got.level).toBe(22);
    expect(useGame.getState()).toMatchObject({ ownedAccessories: ['friendLocket'], newItems: ['friendLocket'] });
    expect(useGame.getState().home.level).toBe(22);
  });

  test('all five tasks open the present of the day, five days fill the card', () => {
    let h: HomeState = freshHome(T0);
    const prizes: string[] = [];
    for (let day = 0; day < STAMPS * (STAMP_PRIZES.length + 1); day++) {
      // (days may be skipped: the card stays)
      h = passTime(h, T0 + day * 3 * 24 * HOUR);
      expect(giftReady(h)).toBe(false);
      h = { ...h, done: CARE_TASKS.map((t) => t.id) };
      const got = openGift(h)!;
      h = got.home;
      expect(openGift(h)).toBeNull();
      if (got.gift.prize) prizes.push(got.gift.prize.kind === 'decor' ? got.gift.prize.id : 'coins');
    }
    expect(prizes).toEqual([...STAMP_PRIZES, 'coins']);
    expect(h.cards).toBe(STAMP_PRIZES.length + 1);
  });
});

describe('the games', () => {
  test('every game brings something home, and every snack comes from somewhere', () => {
    const won = new Set<string>();
    for (const g of GAME_IDS) for (const index of [0, 1]) for (const f of goodies(g, { firstClear: true, index, points: 99_999 })) won.add(f);
    for (const f of FOODS) if (f.from && f.from !== 'gift') expect(won, f.id).toContain(f.id);
    // a run that never really started brings nothing
    expect(goodies('dreamwars', { points: 40 })).toEqual([]);
    expect(goodies('dreamrooms', { index: 3 })).toHaveLength(1);
  });

  test('playing counts for today and makes him cheerful', () => {
    const h = afterGame(freshHome(T0), ['fish', 'milk']);
    expect(h.pantry).toMatchObject({ fish: 2, milk: 2 });
    expect(h.done).toEqual(['game']);
    expect(h.needs.fun).toBeGreaterThan(freshHome(T0).needs.fun);
    expect(afterGame(freshHome(T0), []).done).toEqual([]);
  });
});

describe('in the save', () => {
  beforeEach(() => useGame.getState().resetAll());

  test('levels fill the pantry; a happy Duddley pays a fifth extra', () => {
    const g = () => useGame.getState();
    const run = { challenges: [false, false] as [boolean, boolean], timeMs: 1000, hintsUsed: 0 };
    const plain = g().completeLevel('dreamrooms', 0, run);
    expect(plain.home).toEqual({ foods: ['chicken', 'chicken'], bonus: 0 });
    expect(g().home.pantry.chicken).toBe(2);
    g().tend((h) => ({ home: full(h) }));
    const happy = g().completeLevel('dreamrooms', 1, run);
    expect(happy.home.bonus).toBe(8);
    expect(happy.coins).toBe(plain.coins + 8);
    const wars = g().finishWars({ points: 5000, wave: 4, pops: 30, bosses: 0, timeMs: 1000 });
    expect(wars.home.foods).toContain('cookie');
    const coins = g().coins;
    g().tend((h) => ({ home: h, coins: 25 }));
    expect(g().coins).toBe(coins + 25);
  });

  test('furniture: buy it, put it where you like, buy another one', () => {
    const g = () => useGame.getState();
    expect(g().buyDecor('bTub-gold').ok).toBe(false);
    expect(g().buyDecor('hGamer').reason).toMatch(/house level/);
    const before = g().coins;
    const cost = g().buyDecor('kBowl-mint');
    expect(cost.ok).toBe(true);
    expect(g().coins).toBe(before - cost.paid!);
    // it waits in the cupboard until it gets a place
    expect(spare(g().home, 'kBowl-mint')).toBe(1);
    const put = (id: string, n: number) => g().arrange([...g().home.stuff, { n, id, r: 0, x: 1, y: 0, z: 1, t: 0 }]);
    put('kBowl-mint', 90);
    expect(spare(g().home, 'kBowl-mint')).toBe(0);
    // one is one: a second one has to be bought
    put('kBowl-mint', 91);
    expect(inUse(g().home.stuff, 'kBowl-mint')).toBe(1);
    expect(g().buyDecor('kBowl-mint').ok).toBe(true);
    put('kBowl-mint', 91);
    expect(inUse(g().home.stuff, 'kBowl-mint')).toBe(2);
    // and what is not yours cannot stand there at all
    put('kBowl-gold', 92);
    expect(inUse(g().home.stuff, 'kBowl-gold')).toBe(0);
  });

  test('a damaged or older save becomes a house that works', () => {
    expect(cleanHome(undefined, T0)).toEqual(freshHome(T0));
    const h = cleanHome(
      {
        needs: { food: 'x', fun: 900 },
        owned: ['nope', 'kBowl-mint'],
        placed: { kBowl: 'kBowl-mint', lSeat: 'nope', kWall: 'kBowl-mint' },
        pantry: { fish: 3.7, rock: 4 },
        stamps: 99,
        at: T0 + HOUR,
        level: -2,
      },
      T0,
    );
    expect(h.needs.food).toBe(freshHome(T0).needs.food);
    expect(h.needs.fun).toBe(100);
    expect(h.at).toBe(T0);
    expect(h.placed.kWall).toBe('kWall-stripes');
    // a save from before you could move things: everything stands where it stood
    expect(h.stuff.map((t) => t.id)).toEqual(expect.arrayContaining(['kBowl-mint', 'lSeat-sofa', 'window']));
    expect(h.stuff.map((t) => t.id)).not.toContain('kBowl-duo');
    expect(h.pantry).toEqual({ fish: 3 });
    expect(h.stamps).toBe(STAMPS);
    expect(h.level).toBe(1);
  });
});

describe('the furniture list', () => {
  test('every place has a free first thing, and everything can be built', () => {
    expect(new Set(DECOR.map((x) => x.id)).size).toBe(DECOR.length);
    for (const s of SLOTS)
      expect(
        FIRST_DECOR.filter((id) => DECOR_MAP[id].slot === s.id),
        s.id,
      ).toHaveLength(1);
    for (const x of DECOR) {
      expect(!x.slot || SLOTS.some((s) => s.id === x.slot), x.id).toBe(true);
      expect(!!(x.pieces || x.wall || x.floor || x.tub || x.bowls || x.fence || x.view), x.id).toBe(true);
      for (const [kind] of x.pieces ?? []) expect(ITEMS[kind], `${x.id}: ${kind}`).toBeTruthy();
    }
    for (const id of STAMP_PRIZES) expect(DECOR_MAP[id]?.price, id).toBeNull();
    for (const c of CRAVINGS) expect(FOOD_MAP[c].from).toBeTruthy();
  });
});
