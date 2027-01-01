/**
 * The one who runs a mission from the title card to the last line of the
 * logbook. It knows nothing about single missions: what is on the stage and what
 * there is to do comes from plans/*.ts.
 */
import type { ReactNode } from 'react';
import * as THREE from 'three';
import { create } from 'zustand';
import type { CatPose } from '../cat/CatRig';
import { haptic, sfx } from '../core/feedback';
import { useGame } from '../core/store';
import type { CampGain } from '../core/campaign';
import type { MusicTheme } from '../core/audio/engine';
import { audio } from '../core/audio/engine';
import { ANIMS, MISSIONS } from './data';
import { Diorama, type MoodName, type View } from './diorama';
import type { SetName } from './sets';
import type { Who } from './actors';
import { readLine, type Anim, type Line, type Mission } from './types';

export type Cast = [who: Who, x: number, y: number, z: number, ry?: number, pose?: CatPose];
/** what somebody does at a line of the conversation; counted from 0 */
export type Beats = Record<number, (d: Diorama) => void>;
export interface Scene {
  set: SetName;
  mood?: MoodName;
  cast: Cast[];
  view?: View;
  /** parts of the place that are there from the beginning */
  show?: string[];
  beats?: Beats;
}
export interface Plan extends Scene {
  /** the part you play; finished when the promise is */
  play(p: Play): Promise<void>;
  /** the conversation afterwards is somewhere else */
  end?: Partial<Scene>;
  /** keep the stage exactly as the game left it */
  stay?: boolean;
  theme?: MusicTheme;
  /** the conversation before is seen from close by */
  sharp?: boolean;
}
export interface Hands {
  down?(x: number, y: number): void;
  move?(x: number, y: number): void;
  up?(x: number, y: number): void;
}
/** what a game gets to work with */
export interface Play {
  d: Diorama;
  m: Mission;
  /** Bobijn helps: everything a good deal easier */
  help: boolean;
  /** somebody left: stop */
  gone: boolean;
  on(h: Hands): void;
  tick(f: (dt: number, t: number) => void): () => void;
  count(have: number, of: number): void;
  /** how far you are, 0 to 1: the lines during the game follow it */
  cue(k: number): void;
  /** the next line, right now */
  next(): void;
  wait(s: number): Promise<void>;
  /** it went wrong; after three times Bobijn comes along */
  oops(): void;
  /** what the lamp button does */
  hint(f: (() => void) | null): void;
  /** a game that brings its own screen */
  mount(n: ReactNode): void;
  /** one short sentence under the task */
  tip(s: string): void;
  /** the game shows the goal and the score itself (run/arcade.tsx) */
  arcade(on: boolean): void;
}

export type Phase = 'title' | 'talk' | 'play' | 'anim' | 'done';
interface Ui {
  m: Mission | null;
  phase: Phase;
  line: (Line & { n: number; x: number }) | null;
  /** everything of this line is on the screen */
  full: boolean;
  aside: (Line & { n: number }) | null;
  have: number;
  of: number;
  tip: string;
  game: ReactNode;
  hint: (() => void) | null;
  /** no task card: the game has a screen of its own */
  own: boolean;
  /** Bobijn offers to help */
  offer: boolean;
  help: boolean;
  pause: boolean;
  gain: CampGain | null;
  anim: Anim | null;
  /** black in between two places */
  dark: boolean;
  /** an animation where you have to keep your finger on the screen: what it says */
  grip: string | null;
  gripped: boolean;
  /** how white the screen is */
  white: number;
  /** the name of the story, large */
  card: string | null;
}
const blank: Ui = { m: null, phase: 'title', line: null, full: false, aside: null, have: 0, of: 0, tip: '', game: null, hint: null, own: false, offer: false, help: false, pause: false, gain: null, anim: null, dark: true, grip: null, gripped: false, white: 0, card: null };
export const useUi = create<Ui>()(() => blank);
const ui = (x: Partial<Ui>) => useUi.setState(x);

const NAMES: Record<string, Who> = { Dudley: 'dudley', 'Dudley vertelt': 'dudley', Mama: 'mama', Papa: 'papa', Marigold: 'marigold', Otis: 'otis', Teal: 'teal', Wren: 'wren', Ambrose: 'ambrose', Visser: 'visser', Bakker: 'bakker', Ballonnenman: 'ballonnenman', Kapitein: 'kapitein', Bobijn: 'bobijn', Stem: 'bobijn' };
const V = new THREE.Vector3();

export class Director {
  d: Diorama;
  hands: Hands = {};
  dead = false;
  private answer: (() => void) | null = null;
  private line = 0;
  private asides: string[] = [];
  private shown = 0;
  private wanted = 0;
  private busyUntil = 0;
  private oopses = 0;
  private play: Play | null = null;
  private skip: (() => void) | null = null;
  private offs: (() => void)[] = [];

  constructor(host: HTMLElement) {
    this.d = new Diorama(host);
  }

  /* ---------------- a whole mission ---------------- */

  async run(m: Mission, plan: Plan, o: { again?: boolean; anims: (a: Anim, d: Director) => Promise<void> }): Promise<void> {
    ui({ ...blank, m });
    const anim = (side: Anim['side']) => ANIMS.find((a) => a.at === m.nr && a.side === side);
    const before = anim('before');
    if (before) await this.animation(before, o.anims);
    if (this.dead) return;
    audio.setTheme(plan.theme ?? themeOf(m));
    // the title card covers the moment the place is built
    ui({ phase: 'title', dark: false });
    if (!m.quiet) sfx('homeJingle', { gain: 0.5 });
    await this.wait(0.35);
    if (this.dead) return;
    this.d.paint(false);
    this.scene(plan);
    await this.wait(1.25);
    if (this.dead) return;
    ui({ phase: 'talk' });
    await this.talk(m.before, plan.beats);
    if (this.dead) return;
    // over to you
    this.asides = m.during;
    this.shown = this.wanted = 0;
    this.busyUntil = this.d.time + 1;
    this.oopses = 0;
    ui({ phase: 'play', line: null });
    this.d.skirt = 0.03;
    this.home = null;
    for (const a of this.d.actors.values()) a.look(null);
    sfx('whoosh', { gain: 0.35 });
    const p = this.begin(m);
    const wander = (dt: number) => this.murmur(dt);
    this.d.ticks.add(wander);
    await Promise.race([plan.play(p), new Promise<void>((r) => (this.skip = r))]);
    p.gone = true;
    this.skip = null;
    this.d.ticks.delete(wander);
    this.end();
    if (this.dead) return;
    ui({ game: null, hint: null, own: false, tip: '', aside: null, of: 0, offer: false, phase: 'talk' });
    if (!m.quiet) sfx('sparkle', { gain: 0.6 });
    haptic('success');
    // what was not said yet is said now
    const rest = m.during.slice(this.shown);
    const end = plan.end ? ({ ...plan, beats: undefined, ...plan.end } as Scene) : plan.stay ? null : ({ ...plan, beats: undefined } as Scene);
    if (end) {
      const same = end.set === this.d.name;
      if (!same) await this.fade(true);
      if (this.dead) return;
      this.scene(end, !same);
      if (!same) await this.fade(false);
    }
    else this.home = null;
    this.d.skirt = 0.3;
    await this.wait(0.35);
    await this.talk([...rest.slice(-4), ...m.after], shift(plan.end?.beats, Math.min(4, rest.length)));
    if (this.dead) return;
    const after = anim('after');
    if (after) await this.animation(after, o.anims);
    if (this.dead) return;
    const gain = useGame.getState().campDone(m.nr);
    ui({ phase: 'done', line: null, gain, dark: false });
  }

  private cut: (() => void) | null = null;
  /** somebody held the screen: no more of this */
  skipAnim() {
    this.cut?.();
  }
  /** the finger is on the screen */
  get gripped() {
    return useUi.getState().gripped;
  }
  /** changes when an animation stops; whoever still moves things should look at it */
  reel = 0;
  async animation(a: Anim, show: (a: Anim, d: Director) => Promise<void>) {
    await this.fade(true);
    if (this.dead) return;
    ui({ phase: 'anim', anim: a, line: null, aside: null, game: null, gripped: false });
    this.d.skirt = 0.12;
    await Promise.race([show(a, this), new Promise<void>((r) => (this.cut = r))]);
    // whatever still moved for it stops here (who waits for the stage waits forever)
    this.reel++;
    this.cut = null;
    this.answer = null;
    this.d.ticks.clear();
    ui({ line: null, grip: null, gripped: false, white: 0, card: null });
    if (this.dead) return;
    useGame.getState().campSeen(a.nr);
    await this.fade(true);
    this.d.paint(false);
    ui({ anim: null });
  }

  scene(s: Scene, cut = true) {
    const { d } = this;
    d.out();
    d.sweep();
    d.skirt = 0.3;
    const place = d.go(s.set, s.mood);
    for (const k of Object.keys(place.parts)) if (s.show?.includes(k)) place.parts[k].visible = true;
    for (const [who, x, y, z, ry, pose] of s.cast) {
      const a = d.cast(who, [x, y, z], ry ?? 0);
      if (pose) a.pose(pose, 0);
    }
    this.home = s.view ?? place.view;
    d.look(this.home, cut);
  }

  /* ---------------- talking ---------------- */

  async talk(lines: string[], beats?: Beats) {
    for (let i = 0; i < lines.length && !this.dead; i++) {
      beats?.[i]?.(this.d);
      await this.say(readLine(lines[i]));
    }
    ui({ line: null });
    this.face(null);
  }
  /** one line; waits for a tap */
  private say(l: Line): Promise<void> {
    const who = NAMES[l.who];
    // (who tells about it now is not there; his young self is)
    const a = l.who === 'Dudley vertelt' ? undefined : (this.d.actors.get(who) ?? (who === 'dudley' ? this.d.actors.get('klein') : undefined));
    const secs = Math.min(4, 0.4 + l.text.length * 0.034);
    let x = 0.5;
    if (a) {
      a.say(l.text.startsWith('(') ? 0.5 : secs);
      if (who === 'bobijn') sfx('homeSqueak', { gain: 0.16, pitch: 1.7 });
      else if (a.cat && Math.random() < 0.3) sfx('meow', { gain: 0.16, pitch: a.cat.root.scale.x < 0.8 ? 1.5 : 1 });
      const head = V.copy(a.root.position);
      head.y += a.tall * 0.8;
      x = this.d.spot(head).x / this.d.size.w;
      this.face(a.root);
    }
    ui({ line: { ...l, n: ++this.line, x: Math.max(0.12, Math.min(0.88, x)) }, full: false });
    return new Promise((r) => (this.answer = r));
  }
  /** everybody turns to who is speaking, and the camera leans over a little */
  private face(to: THREE.Object3D | null) {
    const { d } = this;
    for (const a of d.actors.values()) {
      if (!to) a.look(null);
      else if (a.root === to) a.look(new THREE.Vector3(d.camera.position.x * 0.3 + to.position.x * 0.7, to.position.y + a.tall * 0.8, to.position.z + 5));
      else a.look(V.copy(to.position).setY(to.position.y + 0.9).clone());
    }
    const v = this.home;
    if (!v) return;
    if (to) d.look({ ...v, at: [v.at[0] * 0.7 + to.position.x * 0.3, v.at[1], v.at[2]], w: v.w * 0.93, h: v.h * 0.93 }, false, 1.8);
    else d.look(v, false, 1.8);
  }
  /** the picture the camera comes back to; null: somebody else holds the camera */
  home: View | null = null;

  /** a tap during a conversation: first all the words, then the next line */
  tap() {
    const s = useUi.getState();
    if (!s.line) return;
    if (!s.full) return ui({ full: true });
    sfx('tap', { gain: 0.35, pitch: 1.2 });
    const a = this.answer;
    this.answer = null;
    a?.();
  }
  /** somebody says something without anybody having to tap (animations) */
  async speak(raw: string, seconds: number) {
    const l = readLine(raw);
    void this.say(l);
    ui({ full: false });
    await this.wait(seconds);
    this.answer = null;
  }
  hush() {
    ui({ line: null });
  }

  /* ---------------- during the game ---------------- */

  private begin(m: Mission): Play {
    const self = this;
    this.play = {
      d: this.d,
      m,
      help: false,
      gone: false,
      on: (h) => (this.hands = h),
      tick: (f) => {
        const g = (dt: number, t: number) => {
          if (!useUi.getState().pause) f(dt, t);
        };
        this.d.ticks.add(g);
        const off = () => void this.d.ticks.delete(g);
        this.offs.push(off);
        return off;
      },
      count: (have, of) => ui({ have, of }),
      cue: (k) => {
        const n = this.asides.length;
        this.wanted = Math.max(this.wanted, Math.min(n, Math.floor(k * (n - 0.001)) + 1));
      },
      next: () => (this.wanted = Math.min(this.asides.length, Math.max(this.wanted, this.shown) + 1)),
      wait: (s) => this.wait(s),
      oops: () => {
        if (self.play?.help) return;
        // in a game that goes on, help comes without stopping it
        if (useUi.getState().own) {
          if (++this.oopses < 5 || !self.play) return;
          this.oopses = 0;
          self.play.help = true;
          ui({ help: true });
          this.asides = [...this.asides.slice(0, this.shown), 'Bobijn: Ik licht even bij, meneer.', ...this.asides.slice(this.shown)];
          this.wanted = Math.max(this.wanted, this.shown) + 1;
          return;
        }
        if (++this.oopses >= 3) {
          this.oopses = 0;
          ui({ offer: true, pause: true });
        }
      },
      hint: (f) => ui({ hint: f }),
      mount: (n) => ui({ game: n }),
      tip: (s) => ui({ tip: s }),
      arcade: (own) => ui({ own }),
    };
    return this.play;
  }
  private end() {
    for (const f of this.offs) f();
    this.offs = [];
    this.hands = {};
  }
  /** shows the lines one after the other, each long enough to read */
  private murmur(_: number) {
    const t = this.d.time;
    if (useUi.getState().pause || t < this.busyUntil) return;
    if (this.shown < this.wanted) {
      const l = readLine(this.asides[this.shown++]);
      const secs = 1.5 + l.text.length * 0.048;
      this.busyUntil = t + secs + 0.35;
      ui({ aside: { ...l, n: this.shown } });
      const who = NAMES[l.who];
      const a = this.d.actors.get(who) ?? (who === 'dudley' ? this.d.actors.get('klein') : undefined);
      a?.say(Math.min(2.4, 0.4 + l.text.length * 0.03));
      if (l.who && l.who !== 'De Stilte') sfx('homeSqueak', { gain: 0.07, pitch: 1.5 });
    } else if (useUi.getState().aside) ui({ aside: null });
  }

  accept(help: boolean) {
    ui({ offer: false, pause: false });
    if (help && this.play) {
      this.play.help = true;
      ui({ help: true });
    }
  }
  skipIt() {
    ui({ offer: false, pause: false });
    this.skip?.();
  }

  /* ---------------- small things ---------------- */

  /** seconds on the clock of the stage (it stands still while you pause) */
  wait(s: number): Promise<void> {
    return new Promise((r) => {
      let left = s;
      const f = (dt: number) => {
        if (this.dead) return;
        left -= dt;
        if (left <= 0) {
          this.d.ticks.delete(f);
          r();
        }
      };
      this.d.ticks.add(f);
    });
  }
  /** (an animation that was skipped never gets past this) */
  async fade(dark: boolean) {
    const reel = this.reel;
    ui({ dark });
    await new Promise<void>((r) => setTimeout(() => reel === this.reel && r(), 340));
  }
  dispose() {
    this.dead = true;
    if (this.play) this.play.gone = true;
    this.answer = null;
    this.d.dispose();
    ui(blank);
  }
}

const shift = (b: Beats | undefined, n: number): Beats | undefined => (b ? Object.fromEntries(Object.entries(b).map(([k, f]) => [Number(k) + n, f])) : undefined);
const themeOf = (m: Mission): MusicTheme => (m.quiet ? 'lullaby' : m.when === 'now' ? 'dr3' : m.when === 'dream' ? 'fd3' : (['dr0', 'fd5', 'cs5', 'dr4', 'cs0'] as const)[m.nr % 5]);
export const missionOf = (nr: number) => MISSIONS[nr - 1];
