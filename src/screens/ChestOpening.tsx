/**
 * Opening a chest: a show in acts. It drops out of the sky in chains; three
 * taps break it open; it lifts off, sucks up all the light, holds its breath
 * and bursts. Then everything in it gets its own entrance, the best one last,
 * and in the end it all lies on the table.
 *
 * What is in it goes into the save at the very first tap, so nothing gets lost
 * when somebody closes the game halfway. The show plays to the very end by
 * itself, on every phone; whoever has seen enough finds a SKIP button once the
 * three taps are done, and goes straight to the table. A device that asks for
 * less motion gets the same show with softer flashes and less shaking.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNav, usePlayerLook } from '../app/nav';
import { ALBUM, PAINTING, PICTURE_MAP } from '../config/album';
import { ACCESSORY_MAP, RARITIES, SKIN_OCCUPIES } from '../config/cosmetics';
import { isBig, type ChestKind } from '../config/road';
import { audio } from '../core/audio/engine';
import { bestOf, gradeOf, showOrder } from '../core/chestOrder';
import { haptic, sfx } from '../core/feedback';
import { chestsToOpen, isDone, itemFor, waitingChests, waitingPrizes, type Loot } from '../core/road';
import { Script, Stopped } from '../core/script';
import { useGame, type Opened } from '../core/store';
import { prefersReducedMotion } from '../core/util';
import { BREATH, type ChestShow } from '../scenes/chestShow';
import { ChestStage } from '../ui/ChestStage';
import { Btn } from '../ui/components';
import { confetti } from '../ui/confetti';
import { FxLayer } from '../ui/fxLayer';
import { CheckIcon, HangerIcon, PodiumIcon } from '../ui/icons';
import { CARD_COUNT_MS, Letters, LootReveal, LootToken, moodOf, shineOf, type Step } from '../ui/LootReveal';
import { PaintingArt, placeOf } from '../ui/painting';
import { CoinPile } from '../ui/pass';
import { ItemArt, PieceCard, chestTint, itemName, itemRarity, setStyle } from '../ui/road';

/** taps it takes */
const HITS = 3;
/** after the third tap: long enough that a fourth one does not skip by accident */
const SKIP_AFTER = 900;
/** how long it winds itself up */
const CHARGE = 3100;
/** the time between two things that land on the table */
const BEAT = 150;
/** where the cards appear, from the top of the screen */
const CARD_AT = 0.41;
/** the light in the chest says how good the best thing in it is */
const BEAM = ['#cfeeff', '#cfeeff', '#ff9ed2', '#ffd35c', '#ffe08a'];

const TITLE: Record<ChestKind, string> = { small: 'Chest', big: 'Big chest', week1: 'First chest of the week', week2: 'Second chest of the week', week3: 'Third chest of the week' };
const CALL = ['Tap to open!', 'Harder!', 'One more!'];

interface Props {
  which: 'road' | 'week';
  onClose: () => void;
  onPage: (set: string) => void;
}
export function ChestOpening({ which: first, onClose, onPage }: Props) {
  const [which, setWhich] = useState(first);
  const [turn, setTurn] = useState(0);
  const next = () => {
    const { road } = useGame.getState();
    // the road first, then the chests of the week
    setWhich(which === 'road' && waitingChests(road) ? 'road' : road.gifts.length ? 'week' : 'road');
    setTurn((n) => n + 1);
  };
  return <OneChest key={turn} which={which} onNext={next} onClose={onClose} onPage={onPage} />;
}

const pageOf = (id: string) => ALBUM.find((s) => s.pictures.some((p) => p.id === id))!;
/** the pieces you have at this moment: without the ones that are still to come out of this chest */
function ownedAt(list: readonly Loot[], i: number): string[] {
  const later = list.slice(i + 1).flatMap((x) => (x.kind === 'pieces' ? x.ids : x.kind === 'picture' && x.isNew ? [x.id] : []));
  return useGame.getState().road.pics.filter((id) => !later.includes(id));
}
const NONE: string[] = [];

type Act = 'drop' | 'ready' | 'charge' | 'open' | 'done';

function OneChest({ which, onNext, onClose, onPage }: Props & { onNext: () => void }) {
  const openChest = useGame((s) => s.openChest);
  const road = useGame((s) => s.road);
  const push = useNav((s) => s.push);
  const [act, setAct] = useState<Act>('drop');
  const [hits, setHits] = useState(0);
  const [got, setGot] = useState<Opened | null>(null);
  const [now, setNow] = useState<{ i: number; step: Step } | null>(null);
  const [taken, setTaken] = useState(0);
  const [withCat, setWithCat] = useState(false);
  /** a present: how many of its pieces are in the painting */
  const [filled, setFilled] = useState(0);
  const [canSkip, setCanSkip] = useState(false);
  /** how many of the things on the table have landed */
  const [landed, setLanded] = useState(0);

  const number = useRef(which === 'road' ? road.opened + 1 : 0).current;
  const kind = useRef<ChestKind>(which === 'road' ? (isBig(number) ? 'big' : 'small') : (road.gifts[0] ?? 'week1')).current;
  const before = useRef(waitingPrizes(road).map((s) => s.id)).current;
  const tint = chestTint(kind);
  const list = useMemo(() => (got ? showOrder(got.loot) : []), [got]);

  const root = useRef<HTMLDivElement>(null);
  const shaker = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const item = useRef<HTMLSpanElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  const show = useRef<ChestShow | null>(null);
  const fx = useRef<FxLayer | null>(null);
  const script = useRef(new Script());
  const catLands = useRef<(() => void) | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (ms: number, f: () => void) => timers.current.push(setTimeout(f, ms));
  const state = useRef({ hits: 0, done: false, started: false });
  const soft = useRef(prefersReducedMotion()).current;

  useEffect(() => {
    const layer = new FxLayer(canvas.current!);
    fx.current = layer;
    // the clock is made here, so it also works when React mounts twice
    script.current = new Script();
    const all = timers.current;
    window.addEventListener('resize', layer.fit);
    return () => {
      window.removeEventListener('resize', layer.fit);
      script.current.stop();
      layer.dispose();
      all.forEach(clearTimeout);
      audio.duck(1, 0);
    };
  }, []);

  /* ---------------- small things the show is made of ---------------- */

  const place = useCallback((p: { x: number; y: number }): [number, number] => {
    const a = (shaker.current?.querySelector('.chest-stage') ?? root.current)!.getBoundingClientRect();
    const b = root.current!.getBoundingClientRect();
    return [a.left - b.left + p.x * a.width, a.top - b.top + p.y * a.height];
  }, []);
  const middle = (): [number, number] => {
    const b = root.current!.getBoundingClientRect();
    return [b.width / 2, b.height * CARD_AT];
  };
  const shake = (strength: number, ms = 420) => {
    const px = soft ? strength * 0.25 : strength;
    const f = [0, 1, 2, 3, 4, 5, 6].map((i) => {
      const k = i === 6 ? 0 : px * (1 - i / 6);
      return { transform: `translate(${(i % 2 ? 1 : -1) * k * (0.6 + Math.random() * 0.4)}px, ${(i % 3 ? 1 : -1) * k * (0.5 + Math.random() * 0.4)}px) rotate(${(i % 2 ? 1 : -1) * k * 0.045}deg)` };
    });
    shaker.current?.animate?.(f, { duration: ms, easing: 'linear' });
  };
  const light = (peak: number, ms: number, color = '#ffffff') => {
    if (!flash.current) return;
    const top = soft ? peak * 0.4 : peak;
    flash.current.style.background = color;
    flash.current.animate?.([{ opacity: top }, { opacity: top * 0.85, offset: 0.12 }, { opacity: 0 }], { duration: ms, easing: 'ease-out' });
  };

  /* ---------------- act one: three taps ---------------- */

  const onLand = () => {
    setAct('ready');
    sfx('chestLand', { important: true });
    haptic('slam');
    shake(13);
    // for something to wear Dudley comes himself: he gets dressed in the wings
    if (kind === 'big') {
      const s = useGame.getState();
      const it = itemFor(number, { accessories: s.ownedAccessories, stickers: s.ownedStickers });
      if (it?.kind === 'accessory') later(500, () => void show.current?.bringCat({ skin: 'original', accessories: { [ACCESSORY_MAP[it.id].slot]: it.id } }));
    }
  };

  const hitIt = () => {
    const st = state.current;
    if (st.hits >= HITS || st.done) return;
    if (!st.started) {
      const o = openChest(which);
      if (!o) return onClose();
      st.started = true;
      setGot(o);
      play.current = o;
      // a lucky one: he gets dressed while you are still hitting it
      const wear = kind !== 'big' && o.loot.find((l) => l.kind === 'accessory');
      if (wear) void show.current?.bringCat({ skin: 'original', accessories: { [ACCESSORY_MAP[wear.id].slot]: wear.id } });
    }
    st.hits++;
    setHits(st.hits);
    const n = st.hits;
    const c = show.current;
    if (!c || !fx.current) return;
    c.hit(n);
    sfx('chestHit', { pitch: n - 1, important: true });
    haptic('slam');
    shake(8 + n * 5);
    light(0.08 + n * 0.06, 240, tint.glow);
    const [x, y] = place(c.middle());
    fx.current.ring(x, y, tint.glow, 130 + n * 60, 0.5, 14 + n * 6);
    fx.current.burst(x, y, { n: 16 + n * 10, kinds: ['spark', 'spark', 'star'], colors: [tint.glow, '#ffffff', tint.trim], speed: 560 + n * 130, size: 24 + n * 4, life: 0.65, g: 700 });
    if (n > 1) for (let i = 0; i < n; i++) fx.current.bolt(x, y, x + (Math.random() - 0.5) * 420, y - 120 - Math.random() * 260, tint.glow, 3 + n);
    if (n === HITS) {
      const o = play.current!;
      later(SKIP_AFTER, () => setCanSkip(true));
      // whatever goes wrong on some phone: it ends with everything on the table
      script.current
        .play(() => perform(o))
        .catch((e) => {
          console.warn('chest show', e);
          finish(o);
        });
    }
  };
  const play = useRef<Opened | null>(null);
  const order = useRef<Loot[]>([]);

  /* ---------------- act two: the bang, and everything that comes out ---------------- */

  const perform = async (o: Opened) => {
    const s = script.current;
    const c = show.current!;
    const f = fx.current!;
    const all = showOrder(o.loot);
    order.current = all;
    const best = bestOf(o.loot);
    await s.wait(520);

    setAct('charge');
    audio.duck(0.18, 90);
    c.charge(CHARGE / 1000);
    sfx('chestCharge', { dur: CHARGE / 1000 - BREATH, important: true });
    haptic('rumble');
    // lightning, more and more of it
    let left = CHARGE - BREATH * 1000;
    for (let gap = 620; left > gap; gap = Math.max(110, gap * 0.8)) {
      await s.wait(gap);
      left -= gap;
      const [x, y] = place(c.middle());
      const a = Math.random() * Math.PI * 2;
      const r = 150 + Math.random() * 150;
      f.bolt(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, x + (Math.random() - 0.5) * 70, y + (Math.random() - 0.5) * 40, best >= 3 ? '#ffd35c' : tint.glow, 3 + (1 - left / CHARGE) * 4);
    }
    // it holds its breath
    await s.wait(left + BREATH * 1000);

    setAct('open');
    c.setCardAt(CARD_AT);
    c.burst(BEAM[best], best === 4);
    sfx('chestBoom', { pitch: best >= 3 ? 2 : 1, important: true });
    haptic('slam');
    light(0.85, 380);
    shake(26, 760);
    const [x, y] = place(c.mouth());
    f.ring(x, y, BEAM[best], 420, 0.9, 40);
    f.ring(x, y, '#ffffff', 260, 0.6, 22);
    f.burst(x, y, { n: 60, kinds: ['spark', 'star', 'spark'], colors: [BEAM[best], '#ffffff', '#ffd35c', '#ff86b6', '#8fd8ff'], speed: 980, size: 34, life: 1.1, g: 420, drag: 1.3 });
    f.burst(x, y, { n: 34, kinds: ['paper'], colors: ['#ff86b6', '#8fd8ff', '#ffd35c', '#c9a6ff', '#9df0c8'], speed: 900, size: 17, life: 2.4, g: 460, drag: 1.4, up: 0.45 });
    if (best === 4) f.rain(['star', 'glow'], ['#ffd35c', '#ffffff', '#ff86b6'], 1.4, { rate: 26, size: 26 });
    await s.wait(1650);
    c.present();

    for (let i = 0; i < all.length; i++) {
      try {
        await reveal(all[i], i);
      } catch (e) {
        if (e instanceof Stopped) throw e;
        // one entrance that fails must not take the others along
        console.warn('chest show', e);
      }
      setTaken(i + 1);
    }
    finish(o);
  };

  const reveal = async (l: Loot, i: number) => {
    const s = script.current;
    const c = show.current!;
    const f = fx.current!;
    const g = gradeOf(l);
    const m = moodOf(l);
    const step = (x: Step) => setNow({ i, step: x });
    const mid = middle();
    const from = () => place(c.mouth());

    if (l.kind === 'coins') {
      c.mood(m);
      c.toss(m.c);
      c.gush(1.05, 1, 1.1);
      step('show');
      sfx('chestOpen');
      haptic('success');
      f.rain(['coin'], m.colors, (CARD_COUNT_MS / 1000) * (l.jackpot ? 2.6 : 1), { rate: l.jackpot ? 60 : 30, size: l.jackpot ? 38 : 30 });
      for (let k = 0; k < 5; k++) {
        const [x, y] = from();
        f.burst(x, y, { n: 9, kinds: ['coin', 'spark'], colors: ['#ffc93c', '#fff0b8'], speed: 1150, size: 30, life: 1.5, g: 1500, drag: 0.7, up: 0.75 });
        await s.wait(CARD_COUNT_MS / 5);
      }
      sfx('cardSlam', { pitch: 2 });
      haptic('slam');
      shake(9);
      c.slam(0.5);
      f.ring(...mid, m.c, 230, 0.6, 20);
      f.burst(...mid, { n: 26, kinds: ['star', 'spark'], colors: ['#ffd35c', '#ffffff'], speed: 620, size: 28, life: 0.8, g: 260, from: 60 });
      if (l.jackpot) {
        // five times as much: the whole sky joins in
        sfx('fanfare', { pitch: 3, important: true });
        haptic('success');
        light(0.8, 520, '#fff0b0');
        shake(20, 640);
        c.slam(1.1);
        confetti(70, ['#ffd35c', '#fff6cf', '#ffffff', '#ff86b6'], true);
        for (let k = 0; k < 6; k++) {
          const b = root.current!.getBoundingClientRect();
          f.burst(b.width * (0.1 + 0.16 * k), b.height * (k % 2 ? 0.2 : 0.3), { n: 18, kinds: ['coin', 'star'], colors: ['#ffc93c', '#fff0b8', '#ffffff'], speed: 460, size: 30, life: 1.1, g: 420 });
          sfx('confetti', { pitch: k });
          await s.wait(240);
        }
      }
      await s.wait(1150);
      await fly(i);
      c.rest();
      return;
    }

    if (l.kind === 'accessory' || l.kind === 'sticker') return special(l, i);
    if (l.kind === 'pieces') return present(l, i);

    // a picture, or a free choice: a comet, a card that spins, and a slam
    c.mood(m, g >= 3);
    c.toss(m.c, g >= 3);
    sfx('orbRise', { pitch: i, dur: 0.85 });
    step('fly');
    void f.orb(from(), mid, { ms: 860, colors: [m.c, '#ffffff', ...m.colors], size: g >= 3 ? 58 : 48, turns: g >= 3 ? 2.5 : 1.75, wide: 96 });
    await s.wait(860);
    f.calm();
    f.ring(...mid, '#ffffff', 150, 0.4, 14);
    step('spin');
    const spin = g >= 3 ? 1750 : g === 2 ? 1300 : 900;
    root.current?.style.setProperty('--spin', `${spin}ms`);
    sfx('cardSpin', { dur: (spin - 260) / 1000 });
    if (g >= 3) sfx('drumRoll', { dur: spin / 1000 });
    for (let t = 0; t < spin; t += 130) {
      f.burst(...mid, { n: g >= 3 ? 5 : 3, kinds: ['glow', 'star'], colors: [m.c, '#ffffff'], speed: 240, size: 24, life: 0.7, g: -80, from: 86 });
      await s.wait(130);
    }
    step('show');
    sfx('cardSlam', { pitch: g, important: true });
    haptic('slam');
    c.slam(0.45 + g * 0.2);
    shake(6 + g * 5);
    if (g >= 2) light(g >= 3 ? 0.7 : 0.4, 420, g >= 3 ? '#fff6d8' : '#ffffff');
    f.ring(...mid, m.c, 200 + g * 60, 0.65, 18 + g * 6);
    f.burst(...mid, { n: 16 + g * 14, kinds: ['spark', 'star'], colors: [m.c, '#ffffff', m.colors[0]], speed: 500 + g * 150, size: 28, life: 0.85, g: 200, from: 80 });
    if (g >= 2) {
      f.burst(...mid, { n: 8 + g * 8, kinds: m.bits, colors: m.colors, speed: 520, size: 30, life: 1.9, g: m.rise ? -160 : 340, drag: 1.7, from: 70 });
      f.rain(m.bits, m.colors, 2.4, { rate: g >= 3 ? 20 : 12, rise: m.rise, size: 26 });
    }
    await s.wait(430);
    if (l.kind === 'picture') {
      sfx(l.isNew ? 'stamp' : 'cardFlip');
      haptic('medium');
      shake(l.isNew ? 7 : 3, 260);
      const r = item.current?.getBoundingClientRect();
      const b = root.current!.getBoundingClientRect();
      if (r && l.isNew) f.burst(r.right - b.left - 14, r.top - b.top + 14, { n: 14, kinds: ['star', 'spark'], colors: ['#a6f7c8', '#ffffff'], speed: 420, size: 24, life: 0.6, g: 200 });
    }
    if (g >= 3) {
      confetti(36, [...m.colors, '#ffffff', '#ffd35c'], true);
      sfx('fanfare', { pitch: 1 });
      f.rain(['star', 'glow', 'star'], ['#ffd35c', '#fff6cf', '#ffffff'], 2.6, { rate: 20, size: 24 });
    }
    const page = l.kind === 'picture' && l.isNew ? pageOf(l.id) : null;
    const owned = page ? ownedAt(order.current, i) : NONE;
    if (page?.pictures.every((p) => owned.includes(p.id))) {
      // the last one of the page: that is a party of its own
      await s.wait(950);
      sfx('fanfare', { pitch: 3, important: true });
      haptic('success');
      shake(14, 420);
      c.slam(1);
      confetti(60, [page.color, page.sky[0], '#ffffff', '#ffd35c'], true);
      for (let k = 0; k < 5; k++) {
        const b = root.current!.getBoundingClientRect();
        const [x, y] = [b.width * (0.1 + 0.2 * k), b.height * (k % 2 ? 0.17 : 0.27)];
        f.ring(x, y, page.sky[0], 90, 0.5, 8);
        f.burst(x, y, { n: 18, kinds: ['spark', 'star'], colors: [page.color, '#ffffff', '#ffd35c'], speed: 420, size: 24, life: 0.95, g: 260, drag: 2 });
        sfx('confetti', { pitch: k });
        await s.wait(230);
      }
    }
    await s.wait(g >= 3 ? 2700 : g === 2 ? 2150 : 1500);
    await fly(i);
    c.rest();
  };

  /** Every missing piece of a painting: a swarm of comets, and then they rain into their places, the golden ones last. */
  const present = async (l: Extract<Loot, { kind: 'pieces' }>, i: number) => {
    const s = script.current;
    const c = show.current!;
    const f = fx.current!;
    const m = moodOf(l);
    const mid = middle();
    c.hush();
    c.mood({ a: m.a, b: '#07030f', c: m.c });
    setNow({ i, step: 'hush' });
    await s.wait(900);
    for (const gap of [860, 660, 480, 340]) {
      c.thump();
      sfx('heartbeat', { important: true });
      haptic('medium');
      shake(8, 260);
      const [x, y] = place(c.middle());
      f.ring(x, y, m.c, 150, 0.5, 12);
      f.burst(x, y, { n: 10, kinds: ['spark', 'star'], colors: m.colors, speed: 430, size: 24, life: 0.6, g: 500 });
      await s.wait(gap);
    }

    c.toss(m.c, true);
    c.mood(m, true);
    sfx('orbRise', { pitch: 4, dur: 1.3 });
    sfx('chestOpen', { pitch: 2 });
    shake(14);
    light(0.5, 420, m.c);
    setNow({ i, step: 'fly' });
    for (let k = 0; k < 5; k++) {
      void f.orb(place(c.mouth()), mid, { ms: 860 + k * 110, colors: [m.colors[k], '#ffffff', m.c], size: 50, turns: k % 2 ? 2.2 : -2.2, wide: 70 + k * 22 });
      await s.wait(90);
    }
    await s.wait(860);
    f.calm();

    setFilled(0);
    setNow({ i, step: 'show' });
    sfx('cardSlam', { pitch: 3, important: true });
    haptic('slam');
    c.slam(1);
    light(0.6, 420, '#fff6d8');
    shake(16, 420);
    f.ring(...mid, m.c, 320, 0.7, 26);
    f.rain(m.bits, m.colors, 5.5, { rate: 12, size: 22 });
    await s.wait(850);

    const wall = item.current?.querySelector('.pz-all')?.getBoundingClientRect();
    const b = root.current!.getBoundingClientRect();
    const sparks = (id: string, n: number, colors: string[]) => {
      if (!wall) return;
      const [x, y] = placeOf(id);
      f.burst(wall.left - b.left + ((x + 0.5) / PAINTING.across) * wall.width, wall.top - b.top + ((y + 0.5) / PAINTING.down) * wall.height, { n, kinds: ['spark', 'star'], colors, speed: 260 + n * 10, size: 18, life: 0.55, g: 240 });
    };
    const plain = l.ids.filter((id) => !PICTURE_MAP[id].gold).length;
    // never more than eighteen drops, however many there are
    const many = Math.max(1, Math.ceil(plain / 18));
    for (let k = 0, n = 0; k < plain; k += many, n++) {
      const to = Math.min(plain, k + many);
      setFilled(to);
      sfx('pieceClick');
      sfx('coinTick', { pitch: n });
      haptic('light');
      l.ids.slice(k, to).forEach((id) => sparks(id, 6, ['#ffffff', m.c, PICTURE_MAP[id].gold ? '#ffd35c' : '#ff86b6']));
      await s.wait(Math.max(90, 260 - n * 14));
    }
    for (let k = plain; k < l.ids.length; k++) {
      setFilled(k + 1);
      sfx('stamp');
      sfx('confetti', { pitch: k - plain });
      haptic('medium');
      shake(6, 200);
      sparks(l.ids[k], 16, ['#ffd35c', '#fff6cf', '#ffffff']);
      await s.wait(290);
    }

    // finished: the whole sky joins in
    c.slam(1.25);
    sfx('fanfare', { pitch: 3, important: true });
    haptic('success');
    light(0.85, 560, '#fff0b0');
    shake(22, 640);
    f.ring(...mid, m.c, 430, 0.9, 40);
    f.ring(...mid, '#ffffff', 280, 0.7, 20);
    f.burst(...mid, { n: 60, kinds: ['spark', 'star', 'petal'], colors: m.colors, speed: 1050, size: 34, life: 1.1, g: 240, from: 120 });
    confetti(70, m.colors, true);
    f.rain(m.bits, m.colors, 4, { rate: 16, size: 24 });
    for (let k = 0; k < 7; k++) {
      f.ring(b.width * (0.1 + 0.133 * k), b.height * (k % 2 ? 0.13 : 0.22), m.colors[k % 5], 90, 0.5, 8);
      f.burst(b.width * (0.1 + 0.133 * k), b.height * (k % 2 ? 0.13 : 0.22), { n: 18, kinds: ['spark', 'star'], colors: [m.colors[k % 5], '#ffffff'], speed: 420, size: 24, life: 0.95, g: 260, drag: 2 });
      sfx('confetti', { pitch: k });
      await s.wait(340);
    }
    await s.wait(2300);
    await fly(i);
    c.rest();
  };

  /** Something to wear or to stick. It takes its time, and it knows it. */
  const special = async (l: Extract<Loot, { kind: 'accessory' | 'sticker' }>, i: number) => {
    const s = script.current;
    const c = show.current!;
    const f = fx.current!;
    const m = moodOf(l);
    const mid = middle();
    const rarity = shineOf(l);
    const party = rarity.order >= 2;

    // everything goes quiet… but something is still knocking
    c.hush();
    c.mood({ a: m.a, b: '#07030f', c: m.c });
    setNow({ i, step: 'hush' });
    await s.wait(900);
    for (const gap of [900, 700, 520, 380]) {
      c.thump();
      sfx('heartbeat', { important: true });
      haptic('medium');
      shake(8, 260);
      const [x, y] = place(c.middle());
      f.ring(x, y, rarity.color, 150, 0.5, 12);
      f.burst(x, y, { n: 10, kinds: ['spark', 'star'], colors: [rarity.color, '#ffffff'], speed: 430, size: 24, life: 0.6, g: 500 });
      await s.wait(gap);
    }

    // a comet, bigger and slower than all the others
    c.toss(rarity.color, party);
    c.mood(m, party);
    sfx('orbRise', { pitch: 4, dur: 1.5 });
    sfx('chestOpen', { pitch: 2 });
    shake(14);
    light(0.5, 420, rarity.color);
    setNow({ i, step: 'fly' });
    void f.orb(place(c.mouth()), mid, { ms: 1500, colors: [rarity.color, '#ffffff', '#ffd35c'], size: 78, turns: 3, wide: 128 });
    await s.wait(1500);
    f.calm();

    // only its shadow
    setNow({ i, step: 'shadow' });
    sfx('drumRoll', { dur: 1.9 });
    f.ring(...mid, rarity.color, 260, 0.7, 24);
    for (let k = 0; k < 6; k++) {
      f.burst(...mid, { n: 6, kinds: ['glow', 'star'], colors: [rarity.color, '#ffffff'], speed: 280, size: 26, life: 0.8, g: -60, from: 110 });
      if (k > 2) f.bolt(mid[0] + (Math.random() - 0.5) * 360, mid[1] - 260, mid[0] + (Math.random() - 0.5) * 120, mid[1] + 60, rarity.color, 5);
      await s.wait(320);
    }

    // and there it is
    const cat = l.kind === 'accessory' && c.catOut(rarity.color);
    setWithCat(cat);
    setNow({ i, step: 'show' });
    if (cat) {
      light(0.55, 380);
      sfx('orbRise', { pitch: 6, dur: 0.8 });
      f.burst(...place(c.mouth()), { n: 24, kinds: ['spark', 'star'], colors: [rarity.color, '#ffffff'], speed: 800, size: 30, life: 0.9, g: 500, up: 0.6 });
      // until he is down (or a little longer, should he never get there)
      catLands.current = () => s.cut();
      await s.wait(3500);
      catLands.current = null;
    }
    c.slam(1.25);
    sfx('fanfare', { pitch: rarity.order, important: true });
    haptic('slam');
    light(0.85, 560);
    shake(24, 640);
    f.ring(...mid, rarity.color, 430, 0.9, 40);
    f.ring(...mid, '#ffffff', 280, 0.7, 20);
    f.burst(...mid, { n: 70, kinds: ['spark', 'star', 'spark'], colors: [rarity.color, '#ffffff', '#ffd35c'], speed: 1050, size: 36, life: 1.1, g: 240, from: 90 });
    confetti(70, [rarity.color, '#ffffff', '#ffd35c', '#ff86b6', '#8fd8ff'], true);
    f.rain(m.bits, m.colors, 4, { rate: 15, size: 22 });
    await s.wait(500);
    if (cat) c.catPlay('victory');
    // fireworks
    for (let k = 0; k < 7; k++) {
      const b = root.current!.getBoundingClientRect();
      const x = b.width * (0.12 + Math.random() * 0.76);
      const y = b.height * (0.1 + Math.random() * 0.42);
      const col = m.colors[k % m.colors.length];
      f.ring(x, y, col, 90, 0.5, 8);
      f.burst(x, y, { n: 20, kinds: ['spark', 'star'], colors: [col, '#ffffff'], speed: 430, size: 24, life: 0.95, g: 260, drag: 2 });
      sfx('confetti', { pitch: k });
      if (k === 4 && cat) c.catPlay('happy');
      await s.wait(430);
    }
    await s.wait(1700);
  };

  /** the card in the middle flies to its place on the tray */
  const fly = async (i: number) => {
    setNow({ i, step: 'out' });
    const a = item.current?.getBoundingClientRect();
    const slot = tray.current?.children[i];
    const b = slot?.getBoundingClientRect();
    if (a?.width && b) {
      const x = b.left + b.width / 2 - a.left - a.width / 2;
      const y = b.top + b.height / 2 - a.top - a.height / 2;
      item.current!.animate?.(
        [
          { transform: 'none' },
          { transform: `translate(${-x * 0.12}px, 26px) scale(1.06) rotate(-4deg)`, offset: 0.24, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
          { transform: `translate(${x}px, ${y}px) scale(0.14) rotate(26deg)` },
        ],
        { duration: 430, fill: 'forwards' },
      );
    }
    await script.current.wait(420);
    sfx('cardFlip', { pitch: i });
    haptic('light');
    const r = root.current!.getBoundingClientRect();
    if (b) fx.current?.burst(b.left + b.width / 2 - r.left, b.top + b.height / 2 - r.top, { n: 12, kinds: ['star', 'spark'], colors: ['#ffffff', '#ffd35c'], speed: 260, size: 18, life: 0.5, g: 200 });
    setTaken(i + 1);
  };

  /* ---------------- act three: the table ---------------- */

  const finish = (o: Opened) => {
    const st = state.current;
    if (st.done) return;
    st.done = true;
    script.current.stop();
    fx.current?.calm();
    show.current?.jump(BEAM[bestOf(o.loot)]);
    show.current?.finale();
    setNow(null);
    setAct('done');
    audio.duck(1, 0);
    o.loot.forEach((l, i) =>
      later(180 + i * BEAT + 170, () => {
        setLanded(i + 1);
        const g = gradeOf(l);
        sfx('cardFlip', { pitch: i });
        haptic(g >= 3 ? 'success' : 'light');
        shake(3 + g, 200);
        const el = root.current?.querySelectorAll('.lc')[i]?.getBoundingClientRect();
        const b = root.current?.getBoundingClientRect();
        if (el && b)
          fx.current?.burst(el.left + el.width / 2 - b.left, el.top + el.height / 2 - b.top, {
            n: 6 + g * 5,
            kinds: ['star', 'spark'],
            colors: [moodOf(l).c, '#ffffff'],
            speed: 330 + g * 60,
            size: 22,
            life: 0.6,
            g: 240,
            from: 34,
          });
      }),
    );
    later(320 + o.loot.length * BEAT, () => {
      sfx('unlock');
      if (gradeOf(o.loot[0]) >= 3 || bestOf(o.loot) >= 3) confetti(46, [tint.gem, tint.trim, tint.glow, '#ffffff'], true);
    });
  };

  const skip = () => {
    if (!play.current || state.current.done) return;
    sfx('whoosh', { important: true });
    haptic('medium');
    light(0.75, 420, tint.glow);
    finish(play.current);
  };

  /** during the show a finger makes sparks */
  const sparkle = (e: React.PointerEvent) => {
    if (act !== 'charge' && act !== 'open') return;
    const b = root.current!.getBoundingClientRect();
    fx.current?.burst(e.clientX - b.left, e.clientY - b.top, { n: 7, kinds: ['star', 'spark'], colors: ['#ffffff', '#ffd35c', tint.glow], speed: 260, size: 18, life: 0.5, g: 160 });
  };
  const more = chestsToOpen(road);
  const settled = act === 'done' && landed >= (got?.loot.length ?? 99);
  const fulls = settled ? waitingPrizes(road).filter((s) => !before.includes(s.id)) : [];
  const full = fulls[0];
  /** the last page of a painting: it may hang in his house now */
  const painting = !!full && isDone(road, full.vol);
  const special_ = got?.loot.find((l) => l.kind === 'accessory' || l.kind === 'sticker');
  const cur = now ? list[now.i] : null;

  const at = now?.i;
  const owned = useMemo(() => (at === undefined ? NONE : ownedAt(list, at)), [list, at]);

  return (
    <div
      ref={root}
      onPointerDown={sparkle}
      className={`co-screen is-abs is-${act} co-${kind}`}
      role="dialog"
      aria-label="Opening a chest"
      style={{ ['--glow' as string]: tint.glow, ['--w0' as string]: tint.wood[0], ['--wd' as string]: tint.dark, ['--at' as string]: `${CARD_AT * 100}%` }}
    >
      <div className="co-shake" ref={shaker}>
        <ChestStage kind={kind} api={show} className="co-stage" events={{ onFall: () => sfx('chestFall'), onLand, onCat: () => catLands.current?.(), onFrame: (ms) => script.current.tick(ms) }} />
        {cur && now && <LootReveal key={now.i} l={cur} step={now.step} itemRef={item} owned={owned} onCat={withCat} filled={filled} />}
      </div>
      <canvas ref={canvas} className="co-fx" aria-hidden />
      <div ref={flash} className="co-flash" aria-hidden />
      {act === 'ready' && <button className="co-tap" onClick={hitIt} aria-label="Hit the chest" />}
      {(act === 'drop' || act === 'ready' || act === 'done') && (
        <div className="co-head">
          <h2 className="t-stroke">{number ? `${TITLE[kind]} ${number}` : TITLE[kind]}</h2>
          {act === 'done' && <Letters text={bestOf(list) === 4 ? 'What a treasure!' : 'All yours!'} className="co-yours" from={260} />}
        </div>
      )}
      {act === 'ready' && hits < HITS && (
        <div className="co-hint" key={hits}>
          <b className="t-stroke-s">{CALL[hits]}</b>
          <span className="co-pips" aria-hidden>
            {CALL.map((c, i) => (
              <i key={c} className={i < hits ? 'on' : ''} />
            ))}
          </span>
        </div>
      )}
      {act === 'open' && got && (
        <div className="co-tray" ref={tray} aria-hidden>
          {list.map((l, i) => (
            <span key={i} className={`g${gradeOf(l)} ${i < taken ? 'is-in' : ''} ${now?.i === i ? 'is-now' : ''}`}>
              {i < taken ? <LootToken l={l} /> : '?'}
            </span>
          ))}
        </div>
      )}
      {canSkip && act !== 'done' && (
        <button className="co-skip" onClick={skip} onPointerDown={(e) => e.stopPropagation()}>
          SKIP
          <i />
        </button>
      )}
      {act === 'done' && got && (
        <Table>
          {got.loot.map((l, i) => (
            <LootCard key={i} l={l} i={i} />
          ))}
        </Table>
      )}
      <div className="co-foot">
        {settled && (
          <>
            {full && (
              <button
                className="co-full"
                style={setStyle(full)}
                onClick={() => {
                  sfx('open');
                  onPage(full.id);
                }}
              >
                <CheckIcon size={26} />
                <span>
                  <b>{painting ? 'The painting is finished!' : fulls.length > 1 ? `${fulls.length} pages are full!` : `${full.name} is full!`}</b>
                  <small>
                    {painting
                      ? `Get your ${fulls.length > 1 ? `${fulls.length} outfits` : 'outfit'}, and hang it in Dudley's house`
                      : fulls.length > 1
                        ? `Come and get your ${fulls.length} outfits`
                        : 'Come and get your present'}
                  </small>
                </span>
                <i>›</i>
              </button>
            )}
            <div className="co-row">
              {special_ && <UseIt l={special_} onPodium={() => push({ kind: 'podium' })} />}
              {more > 0 ? (
                <Btn variant="gold" size="l" shine sound="select" onClick={onNext}>
                  NEXT{more > 1 ? ` (${more})` : ''}
                </Btn>
              ) : (
                <Btn variant="gold" size="l" shine sound="close" onClick={onClose}>
                  NICE!
                </Btn>
              )}
            </div>
            {more > 0 && (
              <button className="co-later" onClick={() => (sfx('close'), onClose())}>
                Later
              </button>
            )}
          </>
        )}
        {(act === 'drop' || act === 'ready') && !got && (
          <button className="co-later" onClick={() => (sfx('close'), onClose())}>
            Later
          </button>
        )}
      </div>
    </div>
  );
}

/** Wear the new accessory at once, or put the new sticker on the podium. */
function UseIt({ l, onPodium }: { l: Loot; onPodium: () => void }) {
  const equip = useGame((s) => s.equipAccessory);
  const equipSkin = useGame((s) => s.equipSkin);
  const clearNew = useGame((s) => s.clearNew);
  const look = usePlayerLook();
  if (l.kind === 'sticker')
    return (
      <Btn variant="mint" icon={<PodiumIcon />} sound="open" onClick={onPodium}>
        STICK IT
      </Btn>
    );
  if (l.kind !== 'accessory') return null;
  const { slot } = ACCESSORY_MAP[l.id];
  const hidden = !!SKIN_OCCUPIES[look.skin]?.includes(slot);
  if (look.accessories?.[slot] === l.id && !hidden)
    return (
      <span className="equipped-badge">
        <CheckIcon /> ON
      </span>
    );
  return (
    <Btn
      variant="mint"
      icon={<HangerIcon />}
      sound={null}
      onClick={() => {
        // an outfit that covers this spot has to go first, or nothing would show
        if (hidden) equipSkin('original');
        equip(slot, l.id);
        clearNew(l.id);
        sfx('equip');
        haptic('success');
      }}
    >
      WEAR IT
    </Btn>
  );
}

/** The table: on a small screen, or with a lot on it, everything gets a little smaller until it fits. */
function Table({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const cloth = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const room = box.current!;
    const el = cloth.current!;
    for (let s = 1; s >= 0.45; s -= 0.05) {
      el.style.width = `${room.clientWidth / s}px`;
      el.style.transform = `translate(-50%, -50%) scale(${s})`;
      if (el.offsetHeight * s <= room.clientHeight) break;
    }
  }, []);
  return (
    <div className="co-table" ref={box}>
      <div ref={cloth}>{children}</div>
    </div>
  );
}

/** One thing on the table: it slams down from close by. */
function LootCard({ l, i }: { l: Loot; i: number }) {
  const delay = { ['--d' as string]: `${i * BEAT}ms`, ['--tilt' as string]: `${((i * 37) % 9) - 4}deg` };
  const body = useMemo(() => {
    if (l.kind === 'picture') {
      const p = PICTURE_MAP[l.id];
      return <PieceCard p={p} tag={l.isNew ? <span className="lc-new">NEW</span> : <span className="lc-double">{l.coins ? `+${l.coins} coins` : 'DOUBLE'}</span>} />;
    }
    if (l.kind === 'pieces')
      return (
        <span className="lc-wall">
          <PaintingArt vol={l.vol} owned={useGame.getState().road.pics} />
          <span className="lc-new">+{l.ids.length}</span>
          <b className="t-stroke-s">Painting finished!</b>
        </span>
      );
    if (l.kind === 'accessory' || l.kind === 'sticker') {
      const r = RARITIES[itemRarity(l)];
      return (
        <span className="lc-item" style={{ ['--rc' as string]: r.color, ['--rd' as string]: r.deep, ['--rg' as string]: r.glow }}>
          <i className="ps-halo" />
          <ItemArt item={l} size={118} />
          <b>{itemName(l)}</b>
          <small>{l.kind === 'sticker' ? 'Podium sticker' : 'To wear'}</small>
        </span>
      );
    }
    if (l.kind === 'decor') {
      const r = RARITIES[itemRarity(l)];
      return (
        <span className="lc-item is-decor" style={{ ['--rc' as string]: r.color, ['--rd' as string]: r.deep, ['--rg' as string]: r.glow }}>
          <ItemArt item={l} size={92} />
          <b>{itemName(l)}</b>
          <small>For his house</small>
        </span>
      );
    }
    return (
      <span className="lc-small is-coins">
        <CoinPile amount={l.amount} size={56} />
        <b>+{l.amount.toLocaleString('en-US')}</b>
        {l.jackpot && <small>JACKPOT!</small>}
      </span>
    );
  }, [l]);
  return (
    <span className={`lc is-${l.kind}`} style={delay}>
      {body}
    </span>
  );
}
