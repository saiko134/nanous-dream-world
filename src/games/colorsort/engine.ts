/**
 * Color Sort as a game: the finger, the sounds, the score, and saving. The
 * rules are in logic.ts, everything that moves is in view.ts.
 */
import { Sort, isDone, type SortSave, type Tube } from './logic';
import { canGoOn, search, solve, wayOut } from './solver';
import { judge, nextWish, readWish, type Wish, type WishSave } from './wishes';
import type { SortLevel } from './levels';
import { colorIn } from './palette';
import { SortView, type Area, type ViewEvent } from './view';
import { paintScene } from './scene';
import { Easel } from './easel';
import { PAINTINGS } from './paintings';
import { KIND } from './materials';
import { WISHES, WISH_LEVELS } from './special';
import { MOON_ON } from '../../config/seasons';
import { Pace, power } from '../../core/power';
import { haptic, sfx } from '../../core/feedback';
import { audio } from '../../core/audio/engine';
import type { CatAction } from '../../cat/CatRig';

export interface SortSnapshot {
  phase: 'play' | 'party' | 'done';
  finished: number;
  goal: number;
  moves: number;
  canUndo: boolean;
  extra: boolean;
  /** an undo or the extra tube was used */
  helped: boolean;
  selected: number;
  /** nothing more can be poured, all that is left is pouring back and forth, or it can never work out any more */
  stuck: '' | 'none' | 'circles' | 'lost';
  /** no more moves: a card says so (every time with a number of its own), and knows after how many steps back it works again */
  ask: { id: number; back: number } | null;
  /** how many pours the paw still points out (a bought hint) */
  help: number;
  toast: { id: number; text: string } | null;
  /** what Dudley wishes for */
  wish: WishView | null;
}
export interface WishView {
  /** every wish has a number of its own */
  id: number;
  /** the wish that is open (null: he is thinking, or there are no more) */
  now: Wish | null;
  done: number;
  left: number;
  /** wishes that are over, and how many of those came true */
  asked: number;
  got: number;
  over: boolean;
  /** where his star hangs, or his mouse sleeps: middle and top of that tube on the screen, and how wide it is */
  at: { x: number; y: number; w: number } | null;
}
export interface SortResult {
  timeMs: number;
  moves: number;
  helped: boolean;
  hints: number;
  /** wishes granted */
  wishes: number;
}
/** so many pours are shown for one hint */
export const HINT_POURS = 5;
export interface SortHooks {
  onSave(s: SortSave): void;
  /** a tube is full (every colour counts once per try) */
  onTube(): void;
  /** the place of the extra tube is tapped: it asks first */
  onAskTube(): void;
  onComplete(r: SortResult): void;
  onCat(a: CatAction): void;
  /** his wish came true (or not), and where on the screen that happened */
  onWish(granted: boolean, x: number, y: number): void;
}

export class SortGame {
  sort: Sort;
  view: SortView;
  private back = document.createElement('canvas');
  private front = document.createElement('canvas');
  private c: CanvasRenderingContext2D;
  private raf = 0;
  private last = 0;
  private pace = new Pace();
  private dpr = 1;
  private size = { w: 0, h: 0 };
  private area: Area | null = null;
  private floor = 0;
  private listeners = new Set<() => void>();
  private snap: SortSnapshot;
  private phase: SortSnapshot['phase'] = 'play';
  private paused = false;
  private timeMs = 0;
  private stamp = performance.now();
  private toast: SortSnapshot['toast'] = null;
  private stuck: SortSnapshot['stuck'] = '';
  private ask: SortSnapshot['ask'] = null;
  /** he has been told that he is stuck, and wanted to look around some more */
  private told = false;
  private ids = 1;
  private counted = new Set<number>();
  private check = 0;
  private press: { id: number; from: number; x: number; y: number; far: boolean } | null = null;
  private teach: boolean;
  private seen = 0;
  private gone = false;
  /** starting over: what was played no longer counts */
  private forgotten = false;
  /** a bought hint: so many pours to go, and the way they follow */
  private help = 0;
  private way: [number, number][] = [];
  private hints = 0;
  private easel: Easel | null = null;
  private wish: WishSave | null = null;
  /** the tubes as they were when he made his wish */
  private wishFrom: Tube[] = [];
  private wishId = 0;
  /** first there is something to celebrate (or to get over) */
  private wishNot = 0;
  private think = 0;

  constructor(
    private host: HTMLElement,
    private level: SortLevel,
    private world: number,
    saved: unknown,
    signs: boolean,
    teach: boolean,
    private hooks: SortHooks,
  ) {
    this.sort = Sort.load(level.tubes, saved) ?? new Sort(level.tubes);
    this.timeMs = this.sort.history.length ? ((saved as SortSave).timeMs ?? 0) : 0;
    this.view = new SortView(this.sort, level.material, { signs, eco: power.eco, ghost: true, on: this.on });
    this.teach = teach && !this.sort.history.length;
    const before = saved as Partial<SortSave> | null;
    if (before?.hints) {
      this.hints = before.hints;
      this.help = Math.min(HINT_POURS, before.help ?? 0);
      if (this.help) this.findWay();
    }
    this.sort.tubes.forEach((t, i) => this.view.corks && t.units.length === t.cap && t.whole && !this.sort.canTake(i) && this.counted.add(t.units[0]));
    if (level.art >= 0) {
      this.easel = new Easel(PAINTINGS[level.art]);
      this.easel.set(this.counted);
    }
    if (level.wishes) {
      this.wish = readWish(before?.wish, this.sort);
      if (this.wish.now) {
        const then = new Sort(level.tubes);
        if (this.sort.extra) then.addTube();
        for (const m of this.sort.history.slice(0, this.wish.from)) then.pour(m.from, m.to);
        this.wishFrom = then.tubes;
        this.wishId = this.wish.asked + 1;
        this.markWish();
      }
    }
    this.back.className = 'cs-back';
    this.front.className = 'cs-front';
    host.append(this.back, ...(this.easel ? [this.easel.el] : []), this.front);
    this.c = this.front.getContext('2d')!;
    this.snap = this.look();
    host.addEventListener('pointerdown', this.down);
    window.addEventListener('pointermove', this.move);
    window.addEventListener('pointerup', this.up);
    window.addEventListener('pointercancel', this.cancel);
    document.addEventListener('visibilitychange', this.away);
    this.later();
    this.askWish();
  }

  /** Starting over: from here on nothing of this try may be written down any more. */
  forget() {
    this.forgotten = true;
  }
  dispose() {
    this.gone = true;
    cancelAnimationFrame(this.raf);
    clearTimeout(this.check);
    clearTimeout(this.think);
    if (this.phase === 'play' && (this.sort.history.length || this.help)) this.save();
    this.host.removeEventListener('pointerdown', this.down);
    window.removeEventListener('pointermove', this.move);
    window.removeEventListener('pointerup', this.up);
    window.removeEventListener('pointercancel', this.cancel);
    document.removeEventListener('visibilitychange', this.away);
    this.back.remove();
    this.easel?.el.remove();
    this.front.remove();
  }

  /* ---------------- for the screen around it ---------------- */

  subscribe = (f: () => void) => {
    this.listeners.add(f);
    return () => void this.listeners.delete(f);
  };
  getSnapshot = () => this.snap;
  private look(): SortSnapshot {
    const s = this.sort;
    return {
      phase: this.phase,
      finished: this.view.corks,
      goal: s.goal,
      moves: s.history.length,
      canUndo: this.phase === 'play' && s.history.length > 0,
      extra: s.extra,
      helped: s.helped,
      selected: this.view.sel,
      stuck: this.stuck,
      ask: this.ask,
      help: this.help,
      toast: this.toast,
      wish: this.wishView(),
    };
  }
  private wishView(): WishView | null {
    const w = this.wish;
    if (!w) return null;
    const s = w.now ? this.weigh() : { done: 0, left: 0 };
    const i = w.now?.tube ?? -1;
    const spot = i >= 0 && this.area ? this.view.mouth(i) : null;
    return { id: this.wishId, now: w.now, done: s.done, left: s.left, asked: w.asked, got: w.got, over: w.asked >= WISHES, at: spot };
  }
  private emit() {
    this.snap = this.look();
    this.listeners.forEach((f) => f());
  }
  private say(text: string) {
    this.toast = { id: this.ids++, text };
  }

  /** `area` is where the shelves may be, `floor` the top of the counter, `sheet` the painting on the easel */
  setLayout(w: number, h: number, area: Area, floor: number, sheet?: Area) {
    this.size = { w, h };
    this.area = area;
    this.floor = floor;
    this.dpr = Math.min(power.eco ? 1.5 : 2.5, window.devicePixelRatio || 1);
    // a small phone has small tubes: they deserve every dot there is
    const back = Math.min(this.dpr, 2);
    this.back.width = Math.round(w * back);
    this.back.height = Math.round(h * back);
    this.front.width = Math.round(w * this.dpr);
    this.front.height = Math.round(h * this.dpr);
    this.view.resize(area, this.dpr);
    if (sheet) this.easel?.resize(sheet, this.dpr);
    const b = this.back.getContext('2d')!;
    b.setTransform(back, 0, 0, back, 0, 0);
    paintScene(b, this.world, w, h, this.view.where.rows, this.view.where.w, floor);
    // his star hangs somewhere else now
    if (this.wish?.now && this.wish.now.tube >= 0) this.emit();
    this.draw();
    this.wake();
  }
  setPaused(v: boolean) {
    if (this.paused === v) return;
    this.clock();
    this.paused = v;
    if (v && this.phase === 'play' && (this.sort.history.length || this.help)) this.save();
    if (!v) this.wake();
  }
  setSigns(on: boolean) {
    if (!this.area) return;
    this.view.setSigns(on);
    this.draw();
  }

  private clock() {
    const now = performance.now();
    if (!this.paused && !document.hidden && this.phase === 'play') this.timeMs += Math.min(5000, now - this.stamp);
    this.stamp = now;
  }
  private away = () => {
    if (document.hidden) {
      this.timeMs += this.paused || this.phase !== 'play' ? 0 : Math.min(5000, performance.now() - this.stamp);
      if (this.phase === 'play' && (this.sort.history.length || this.help)) this.save();
    }
    this.stamp = performance.now();
    if (!document.hidden) this.wake();
  };
  private save() {
    if (this.forgotten) return;
    this.clock();
    this.hooks.onSave({
      ...this.sort.save(Math.round(this.timeMs)),
      hints: this.hints,
      help: this.help,
      ...(this.wish && { wish: this.wish }),
    });
  }

  /* ---------------- frames ---------------- */

  private wake() {
    if (this.raf || this.gone || !this.area) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }
  private loop = (now: number) => {
    this.raf = 0;
    if (this.gone || this.paused) return;
    if (this.pace.due(now)) {
      const dt = Math.min(0.034, Math.max(0.001, (now - this.last) / 1000));
      this.last = now;
      const moving = this.view.step(dt);
      const wet = !!this.easel?.step(dt);
      this.draw();
      if (!moving && !wet) return;
    }
    this.raf = requestAnimationFrame(this.loop);
  };
  private draw() {
    const { c } = this;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.size.w, this.size.h);
    this.view.draw(c);
  }

  /* ---------------- the finger ---------------- */

  private at(e: PointerEvent) {
    const r = this.host.getBoundingClientRect();
    return this.view.hit(e.clientX - r.left, e.clientY - r.top);
  }
  private down = (e: PointerEvent) => {
    if (this.paused || this.phase !== 'play' || !this.area || this.press) return;
    if ((e.target as HTMLElement).closest?.('button')) return;
    const i = this.at(e);
    const before = this.view.sel;
    this.tap(i);
    // still holding it: it can be dragged to where it should go
    if (this.view.sel >= 0 && this.view.sel !== before) this.press = { id: e.pointerId, from: i, x: e.clientX, y: e.clientY, far: false };
  };
  private move = (e: PointerEvent) => {
    const p = this.press;
    if (p?.id === e.pointerId && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 22) p.far = true;
  };
  private up = (e: PointerEvent) => {
    const p = this.press;
    if (p?.id !== e.pointerId) return;
    this.press = null;
    if (!p.far || this.view.sel !== p.from) return;
    const i = this.at(e);
    if (i >= 0 && i !== p.from) this.tap(i, true);
  };
  private cancel = (e: PointerEvent) => {
    if (this.press?.id === e.pointerId) this.press = null;
  };

  /** Tap one tube, then the other. Whatever happens: afterwards nothing stays selected. */
  tap(i: number, dragged = false) {
    if (this.phase !== 'play') return;
    audio.unlock?.();
    const { sort, view } = this;
    const from = view.sel;
    if (i >= 0 && i === view.ghost) {
      view.sel = -1;
      this.emit();
      this.wake();
      return this.hooks.onAskTube();
    }
    if (from >= 0 && i >= 0 && i !== from && sort.fits(from, i)) return this.pour(from, i);
    if (i >= 0 && i !== from && sort.canTake(i) && !dragged) {
      view.sel = i;
      sfx('csPick', { pitch: 1 + (sort.tubes[i].units.length - 2) * 0.05 });
      haptic('soft');
    } else {
      view.sel = -1;
      if (from >= 0 && (i === from || i < 0)) sfx('csDown');
      else if (i >= 0) this.refuse(from, i);
    }
    this.guide();
    this.emit();
    this.wake();
  }

  private refuse(from: number, i: number) {
    const { sort, view } = this;
    const t = sort.tubes[i];
    if (sort.asleep(i)) {
      const left = t.sleep - sort.finished;
      this.say(`Zzz… wakes up after ${left} more full tube${left > 1 ? 's' : ''}`);
    } else if (from >= 0 && t.only >= 0 && t.units.length < t.cap) this.say(`This one only likes ${colorIn(this.level.material, t.only).name}`);
    else if (from < 0 && t.units.length === t.cap) {
      view.giggle(i);
      sfx('csPick', { pitch: 1.5 });
      return;
    } else if (from < 0) return;
    view.no(i);
    sfx('csNo');
    haptic('light');
  }

  private pour(from: number, to: number) {
    const m = this.sort.pour(from, to);
    if (!m) return;
    this.view.pour(from, to, m.n, m.color);
    haptic('soft');
    this.follow(from, to);
    // whoever wakes the mouse hears it at once
    if (this.wish?.now?.kind === 'nap') this.checkWish('no');
    this.moved();
  }
  undo() {
    if (this.phase !== 'play') return;
    const m = this.sort.undo();
    if (!m) return;
    this.view.pour(m.to, m.from, m.n, m.color, true);
    sfx('csUndo');
    haptic('soft');
    if (this.help) this.findWay();
    // back to before he made his wish: it starts from here now
    if (this.wish?.now && this.sort.history.length < this.wish.from) this.freeze();
    // a tube that is open again takes its paint back
    this.easel?.set(this.sort.tubes.filter(isDone).map((t) => t.units[0]));
    this.moved();
  }
  addTube() {
    if (this.phase !== 'play' || !this.sort.addTube()) return;
    this.view.sel = -1;
    this.view.grow();
    sfx('csTube');
    haptic('medium');
    this.hooks.onCat('happy');
    if (this.help) this.findWay();
    this.moved();
  }

  /** The paw points out the next pours. A text means: not now, because … */
  hint(): string | null {
    const { sort } = this;
    if (this.phase !== 'play' || sort.solved) return 'Every colour is home already!';
    if (this.help) return null;
    if (!this.findWay()) {
      const n = this.wayBack();
      if (n) return `This mix got stuck. ${n === 1 ? 'Undo one pour' : `Undo ${n} pours`} and it works again!`;
      return sort.extra ? 'This mix got stuck. Start again and I will help you!' : 'This mix got stuck. Add a tube, then ask me again!';
    }
    this.help = Math.min(HINT_POURS, this.way.length);
    this.hints++;
    this.view.sel = -1;
    sfx('hint');
    haptic('success');
    this.hooks.onCat('pawReach');
    this.guide();
    this.save();
    this.emit();
    this.wake();
    return null;
  }
  /** After how many steps back does it work again? (0: not at all) What works after a pour also worked before it, so halving finds it quickly. */
  private wayBack(): number {
    const moves = this.sort.history.map((m) => [m.from, m.to] as const);
    const works = (n: number) => {
      const g = new Sort(this.level.tubes);
      if (this.sort.extra) g.addTube();
      for (const [a, b] of moves.slice(0, moves.length - n)) if (!g.pour(a, b)) return false;
      return !!solve(g.tubes, 2500, 2).moves;
    };
    if (!moves.length || !works(moves.length)) return 0;
    let lo = 0;
    let hi = moves.length;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (works(mid)) hi = mid;
      else lo = mid;
    }
    return hi;
  }
  /** back to where it still worked, one pour after the other */
  goBack(n: number) {
    if (this.gone || this.phase !== 'play' || n <= 0) return;
    this.undo();
    setTimeout(() => this.goBack(n - 1), 170);
  }
  private findWay() {
    this.way = wayOut(this.sort.tubes).moves ?? [];
    return this.way.length > 0;
  }
  /** a pour has been made: was it the one that was pointed out? */
  private follow(from: number, to: number) {
    if (!this.help) return;
    const next = this.way[0];
    if (next?.[0] === from && next[1] === to) {
      this.way.shift();
      this.help = Math.min(this.help - 1, this.way.length);
    } else this.findWay();
  }
  private moved() {
    clearTimeout(this.check);
    this.stuck = '';
    this.ask = null;
    this.view.beckon = false;
    this.guide();
    if (!this.sort.solved) this.save();
    else this.clock();
    this.emit();
    this.wake();
  }

  /** a paw shows what to do: a bought hint, or the first two pours of the very first level */
  private guide() {
    const { sort, view } = this;
    view.point = -1;
    view.arc = null;
    if (this.help && !sort.solved) {
      const next = this.way[0];
      if (!next) return;
      view.arc = next;
      view.point = view.sel === next[0] ? next[1] : next[0];
      return;
    }
    if (!this.teach || sort.history.length >= 2 || sort.solved) return;
    const way = solve(sort.tubes, 3000, 1.2).moves?.[0];
    if (way) view.point = view.sel === way[0] ? way[1] : way[0];
  }

  /** a moment after the last pour: is there still a way out? */
  private later() {
    clearTimeout(this.check);
    this.guide();
    this.check = window.setTimeout(() => {
      if (this.gone || this.phase !== 'play' || this.sort.solved || !this.view.calm) return;
      if (!this.sort.useful().length) return this.dead('none');
      if (canGoOn(this.sort.tubes, power.eco ? 2500 : 6000) === false) return this.dead('circles');
      this.told = false;
      // looked at in small bites between two pictures
      const s = search(this.sort.tubes, power.eco ? 1500 : 4000, 1.6);
      const bite = () => {
        const until = performance.now() + 3;
        do {
          const r = s.next();
          if (!r.done) continue;
          if (r.value.hopeless) this.dead('lost');
          return;
        } while (performance.now() < until);
        this.check = window.setTimeout(bite, 14);
      };
      bite();
    }, 420);
  }
  private dead(why: 'none' | 'circles' | 'lost') {
    this.stuck = why;
    this.view.beckon = !this.sort.extra;
    if (why !== 'lost') {
      if (this.told) this.say(why === 'none' ? 'Still no more moves!' : 'Still going round in circles!');
      else this.ask = { id: this.ids++, back: this.wayBack() };
      this.told = true;
      sfx('csNo');
      this.hooks.onCat('surprised');
    }
    this.emit();
    this.wake();
  }

  /* ---------------- Dudley's wishes ---------------- */

  private weigh() {
    return judge(this.wish!.now!, this.wishFrom, this.sort.history.slice(this.wish!.from));
  }
  /** from this moment on it counts */
  private freeze() {
    this.wish!.from = this.sort.history.length;
    this.wishFrom = this.sort.tubes.map((t) => ({ ...t, units: [...t.units] }));
  }
  /** little stars on the colour it is about */
  private markWish() {
    const w = this.wish?.now;
    this.view.want = !w ? -1 : w.kind === 'order' ? (w.colors[this.weigh().done] ?? -1) : (w.colors[0] ?? -1);
    this.view.yuck = w?.kind === 'yuck';
  }
  /** He looks for a way to the end, and wishes for something that happens on it. */
  private askWish(wait = 260) {
    clearTimeout(this.think);
    if (wait > 1000) this.wishNot = performance.now() + wait;
    if (!this.wish || this.wish.now || this.wish.asked >= WISHES || this.sort.solved) return;
    const from = this.sort.history.length;
    const s = search(this.sort.tubes, 9000, 1.6);
    // in small bites between two pictures
    const bite = () => {
      if (this.gone || !this.wish) return;
      // something was poured in the meantime: look again
      if (this.sort.history.length !== from || !this.view.calm) return this.askWish();
      const until = performance.now() + 3;
      do {
        const r = s.next();
        if (!r.done) continue;
        // stuck: after a step back or an extra tube he thinks again
        if (!r.value.moves) return;
        const now = nextWish(WISH_LEVELS.indexOf(this.level.index) + this.wish.asked * 2, this.sort.tubes, r.value.moves, this.level.index >= 100, MOON_ON);
        // nearly everything is full already: no more wishes this time
        if (!now) this.wish.asked = WISHES;
        else {
          this.wish.now = now;
          this.wishId++;
          this.freeze();
          this.markWish();
        }
        this.emit();
        this.draw();
        return;
      } while (performance.now() < until);
      this.think = window.setTimeout(bite, 14);
    };
    this.think = window.setTimeout(bite, Math.max(260, this.wishNot - performance.now()));
  }
  /** Did it come true, or can it no longer? `only`: nothing but this answer counts right now. */
  private checkWish(only?: 'no', tube = -1) {
    const w = this.wish;
    if (!w?.now) return this.askWish();
    const { over } = this.weigh();
    this.markWish();
    // the level is over: what is not there by now does not come any more
    const how = over || (this.sort.solved && !only ? 'no' : '');
    if (!how || (only && how !== only)) return;
    const granted = how === 'yes';
    const at = this.view.mouth(tube >= 0 ? tube : Math.max(0, w.now.tube));
    w.now = null;
    w.asked++;
    if (granted) {
      w.got++;
      if (tube >= 0) this.view.hearts(tube);
      sfx('milestone');
      sfx('record', { delay: 0.18, gain: 0.7 });
      haptic('success');
      this.hooks.onCat('victory');
    } else this.hooks.onCat('surprised');
    this.markWish();
    this.hooks.onWish(granted, at.x, at.y);
    this.askWish(granted ? 2100 : 1500);
  }

  /* ---------------- what happens on the shelves ---------------- */

  private on = (e: ViewEvent) => {
    switch (e.e) {
      case 'stream':
        sfx(KIND[this.level.material] === 'sand' ? 'csSand' : 'csSyrup', { dur: e.dur + 0.12, pitch: 0.85 + e.from * 0.5, gain: e.undo ? 0.7 : 1 });
        haptic('soft');
        break;
      case 'hop':
        sfx('csHop');
        break;
      case 'bead':
        sfx('csPearl', { pitch: e.at + (e.undo ? -2 : 0), gain: e.undo ? 0.6 : 1, minGap: 0.03 });
        haptic('soft');
        break;
      case 'home':
        sfx('csDown', { gain: 0.7 });
        break;
      case 'cork': {
        const c = this.sort.tubes[e.tube].units[0];
        sfx('csCork', { pitch: e.count });
        haptic('medium');
        if (!this.counted.has(c)) {
          this.counted.add(c);
          this.hooks.onTube();
        }
        this.checkWish(undefined, e.tube);
        if (this.easel) {
          const to = this.easel.target(c);
          this.easel.expect(c);
          this.view.fling(e.tube, to.x, to.y);
        }
        if (!this.sort.solved) this.hooks.onCat(['happy', 'nod', 'meow'][this.seen++ % 3] as CatAction);
        this.emit();
        if (this.sort.solved && this.view.corks >= this.sort.goal) this.finish();
        break;
      }
      case 'reveal':
        sfx('csReveal');
        break;
      case 'wake':
        sfx('csWake');
        this.hooks.onCat('yawn');
        break;
      case 'splat':
        this.easel?.splash(e.color);
        sfx('csReveal');
        haptic('soft');
        break;
      case 'settled':
        this.checkWish();
        this.emit();
        this.later();
        break;
      case 'burst':
        sfx('csBurst', { pitch: e.step, minGap: 0.02 });
        if (e.step % 3 === 0) haptic('light');
        break;
      case 'done':
        this.phase = 'done';
        this.emit();
        this.hooks.onComplete({ timeMs: this.timeMs, moves: this.sort.history.length, helped: this.sort.helped, hints: this.hints, wishes: this.wish?.got ?? 0 });
    }
  };
  private finish() {
    if (this.phase !== 'play') return;
    this.phase = 'party';
    clearTimeout(this.check);
    this.view.point = -1;
    this.view.arc = null;
    this.view.finale();
    sfx('csDone');
    haptic('success');
    this.hooks.onCat('victory');
    this.emit();
    this.wake();
  }

  /** for testing: plays the next best pours (all of them without a number) */
  devSolve(n = 999) {
    const way = solve(this.sort.tubes, 60_000, 1.6).moves;
    for (const [a, b] of (way ?? []).slice(0, n)) this.pour(a, b);
    return way?.length ?? -1;
  }
}
