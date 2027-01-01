/** Running and jumping, as you see and hear it. The rules are in sim.ts, the scenery in world.ts. */
import * as THREE from 'three';
import { haptic, sfx } from '../../core/feedback';
import { clamp, damp } from '../../core/util';
import { bot } from '../bot';
import type { Play } from '../director';
import { until } from '../plans/walk';
import { arc, cheer, useArcade } from './arcade';
import { plan, Sim, type Happening, type Learn, type Level } from './sim';
import { light, World } from './world';
import type { Actor, DogActor, Who } from '../actors';
import { chest } from '../kit';
import { build } from './parts';
import type { Theme } from './themes';

const TEACH: Record<Learn, string> = { jump: 'Tik! Spring!', hold: 'Houd vast: hoger!', double: 'Tik nog een keer in de lucht!', puff: 'Spring erbovenop!' };
const WOW = ['Mooi!', 'Hup!', 'Lekker!', 'Zo hé!', 'Ja!'];

export interface RunOpts {
  title: string;
  text: string;
  who?: Who;
  /** without one it is his own garden, where the light has to come back */
  theme?: Theme;
  /** who runs along behind him */
  pals?: Who[];
  /** what is right behind him, and comes closer when he stumbles */
  chase?: 'dog' | 'tide';
  /** he stands on the chest instead of running */
  ride?: boolean;
  /** what the small lights are called when you count them */
  bits?: string;
}
/** the sea that wants to have everything back */
const tideModel = () =>
  build((b) => {
    for (let i = 0; i < 12; i++) {
      const z = -6 + i;
      b.sphere(1.5, { x: -1.4, y: -1.1 + Math.sin(i * 1.7) * 0.18, z, sx: 1.5, sy: 1.15, color: '#4a4cb0', top: '#a88ae0', finish: 'gloss', seg: 14 });
      b.sphere(0.62, { x: 0.1 + Math.sin(i * 2.1) * 0.2, y: 0.15 + Math.sin(i * 1.3) * 0.2, z, color: '#f0e4ff', top: '#ffffff', seg: 12 });
      b.sphere(0.4, { x: 0.75 + Math.cos(i * 1.9) * 0.25, y: -0.5, z: z + 0.4, color: '#ffffff', seg: 10 });
    }
    b.box(26, 5, 13, { x: -14.2, y: -2.7, z: -0.5, color: '#4a4cb0', top: '#8a74cc', r: 0.5, finish: 'gloss' });
  });

export async function run(p: Play, l: Level, o: RunOpts) {
  const { d } = p;
  const th = o.theme ?? null;
  const s = new Sim(l);
  const w = new World(l, th);
  d.scene.add(w.group);
  const was = { fog: d.scene.fog, sky: d.skyMesh };
  d.scene.fog = new THREE.Fog(...((th ? th.fog : ['#c08ad4', 42, 92]) as [string, number, number]));
  if (th) {
    d.place.group.visible = false;
    if (d.skyMesh) d.scene.remove(d.skyMesh);
    d.skyMesh = th.sky();
    (d.skyMesh.material as THREE.MeshBasicMaterial).fog = false;
    d.scene.add(d.skyMesh);
    d.light(th.mood);
    d.setLamp(null);
  }
  light.front.value = th ? 9999 : l.plats[0].x0 + 1;
  const me = o.who ?? 'dudley';
  for (const k of [...d.actors.keys()]) if (k !== me) d.out(k);
  const hero = d.actors.get(me) ?? d.cast(me, [0, 0, 0]);
  // where he was a moment ago, for everybody who comes after him
  const path: [number, number][] = [];
  const ago = (far: number): number => {
    const x = s.x - far;
    for (let i = path.length - 1; i > 0; i--) if (path[i - 1][0] <= x) return path[i - 1][1] + ((path[i][1] - path[i - 1][1]) * clamp((x - path[i - 1][0]) / Math.max(0.001, path[i][0] - path[i - 1][0]), 0, 1));
    return l.plats[0].y;
  };
  const pals: { a: Actor; far: number; last: number }[] = (o.pals ?? []).map((who, i) => ({ a: d.cast(who, [s.x - 1.5 - i * 1.25, 0, -0.5], 1.2), far: 1.6 + i * 1.25, last: 0 }));
  for (const q of pals) {
    q.a.pose('stand', 0);
    q.a.root.scale.multiplyScalar(1.2);
  }
  const dog = o.chase === 'dog' ? (d.cast('kapitein', [s.x - 9, 0, -0.7], 0) as DogActor) : null;
  const tide = o.chase === 'tide' ? tideModel() : null;
  if (tide) w.group.add(tide);
  /** the normal distance, and the one now */
  const AWAY = 4.5;
  let gap = AWAY;
  let woof = 3;
  const cart = o.ride ? new THREE.Group() : null;
  const SIT = 1.02;
  if (cart) {
    cart.add(build((b) => b.within(0.68, [0, 0, 0], (k) => chest(k, [0, 0, 0], 0, { skate: true }))));
    w.group.add(cart);
    d.cast('bobijn', [s.x, 3, 0.3], 0.8);
  }
  hero.root.rotation.order = 'YXZ';
  // small cats are a little larger here, or you lose them
  const size = hero.root.scale.x;
  if (me === 'klein') hero.root.scale.setScalar(size * 1.28);
  hero.root.position.set(s.x, s.y, 0);
  hero.look(null);
  let camY = s.y;
  let zoom = 0;
  const aim = (cut = false) => {
    const room = o.chase ? 2.1 : o.pals ? 1.5 : 0;
    d.look({ at: [s.x + 2.9 + zoom - room, camY + 2.3, 0], w: 9.2 + room, h: 14.5 + room, pitch: 0.13, yaw: 0.16 }, cut, 9);
  };
  aim(true);
  const AT = new THREE.Vector3();
  const say = (x: number, y: number, t: string, big = false) => {
    const q = d.spot(AT.set(x, y, 0));
    cheer(t, clamp(q.x / d.size.w, t.length > 9 ? 0.4 : 0.22, 0.75), clamp(q.y / d.size.h, 0.2, 0.8), big);
  };
  let chain = 0;
  let chainT = 0;
  let squash = 0;
  let spin = 0;
  let wave = light.front.value;
  let pops = 0;
  let bits = 0;
  const road = () => arc({ road: { k: clamp((s.x - l.plats[0].x0) / (l.end - l.plats[0].x0), 0, 1), marks: l.lamps.map((q, i) => ({ k: (q.x - l.plats[0].x0) / (l.end - l.plats[0].x0), on: !!s.lit[i] })) } });
  /** whoever is behind you gets a little nearer */
  const closer = () => {
    if (!o.chase) return;
    gap = Math.max(3.1, gap - 1.2);
    woof = Math.min(woof, 0.15);
  };
  const on = (h: Happening) => {
    if (h.e === 'jump') {
      sfx('djHop');
      haptic('light');
      squash = -0.5;
      d.fx.burst('puff', AT.set(s.x, s.y + 0.1, 0.3), { n: 5, color: '#fff2ff', speed: 1.4, size: 0.34, life: 0.45, up: 0.4 });
    } else if (h.e === 'double') {
      sfx('djHop', { pitch: 1.35 });
      sfx('djTwinkle', { gain: 0.5 });
      haptic('light');
      spin = 1;
      d.fx.burst('star', AT.set(s.x, s.y + 0.4, 0.3), { n: 10, colors: ['#ffffff', '#ffd1ef', '#ffe79a'], speed: 2.4, size: 0.26, life: 0.55 });
    } else if (h.e === 'land') {
      sfx('homeStep', { gain: h.i ? 0.9 : 0.4 });
      squash = h.i ? 1 : 0.5;
      if (h.i) d.fx.burst('puff', AT.set(s.x, s.y + 0.1, 0.4), { n: 7, color: '#ffe9f6', speed: 2, size: 0.4, life: 0.5, up: 0.3 });
      pops = 0;
    } else if (h.e === 'cloud') {
      sfx('homeSoft', { pitch: 1.2 });
      d.fx.burst('puff', AT.set(s.x, s.y, 0.4), { n: 10, color: '#ffffff', speed: 1.8, size: 0.6, life: 0.7 });
    } else if (h.e === 'sheep') {
      sfx('djSpring');
      sfx('djWhee', { gain: 0.6 });
      haptic('medium');
      w.mobs[h.i].userData.hit = 1;
      squash = -1;
      d.fx.burst('heart', AT.set(l.mobs[h.i].x, l.mobs[h.i].y + 1.4, 0.4), { n: 6, color: '#ff9ac4', speed: 2, size: 0.34, life: 0.8 });
      say(l.mobs[h.i].x, l.mobs[h.i].y + 2.4, th ? th.words.bounce : 'Bèèè!');
      p.tip('');
    } else if (h.e === 'pop') {
      const m = l.mobs[h.i];
      pops++;
      sfx('djStomp', { pitch: 1 + pops * 0.1 });
      haptic('medium');
      w.mobs[h.i].visible = false;
      w.mobs[h.i].userData.gone = true;
      d.bump(0.12);
      AT.set(s.mobX(m), s.mobY(m) + 0.7, 0.3);
      d.fx.burst('puff', AT, { n: 12, colors: th ? ['#ffffff', '#ffe2b0'] : ['#8c8ab8', '#c8c4f0', '#ffffff'], speed: 3, size: 0.6, life: 0.6 });
      d.fx.burst('petal', AT, { n: 12, colors: ['#ff9ac8', '#ffe08a', '#ffffff'], speed: 3.4, size: 0.3, life: 1.1 });
      say(m.x, m.y + 2, pops > 1 ? `${pops} op een rij!` : th ? th.words.foe : 'Poef!');
      bits += 3;
      arc({ score: bits });
    } else if (h.e === 'bump') {
      sfx('warsOuch');
      haptic('slam');
      d.bump(0.4);
      w.mobs[h.i].visible = false;
      w.mobs[h.i].userData.gone = true;
      closer();
      const lost = Math.min(5, bits);
      bits -= lost;
      arc({ score: bits });
      if (lost) d.fx.burst('star', AT.set(s.x, s.y + 1, 0.5), { n: lost * 2, color: '#ffd257', speed: 4, size: 0.3, life: 0.9, gravity: 6 });
      say(s.x, s.y + 2.6, lost ? `−${lost}` : 'Au!');
      p.oops();
    } else if (h.e === 'bit') {
      chain = chainT > 0 ? Math.min(14, chain + 1) : 0;
      chainT = 0.7;
      bits++;
      sfx('coinTick', { pitch: 0.85 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 24, 24, 24, 24][chain] / 12), gain: 0.55 });
      const [x, y] = l.bits[h.i];
      d.fx.burst('dot', AT.set(x, y, 0.2), { n: 4, color: '#fff0a8', speed: 1.8, size: 0.26, life: 0.35 });
      arc({ score: bits });
    } else if (h.e === 'star') {
      sfx('djBigStar');
      haptic('success');
      w.stars[h.i].visible = false;
      const [x, y] = l.stars[h.i];
      d.fx.burst('star', AT.set(x, y, 0.2), { n: 26, colors: ['#ffd23c', '#fff6c2', '#ffffff'], speed: 4.6, size: 0.42, life: 1 });
      say(x, y, th ? th.words.big : 'Grote ster!', true);
      arc({ stars: l.stars.map((_, i) => !!s.gotStar[i]) });
    } else if (h.e === 'lamp') {
      const lamp = w.lamps[h.i];
      lamp.g.userData.lit = true;
      if (!th) wave = l.lamps[h.i].x + 30;
      sfx('homeLampOn');
      sfx('chime', { pitch: 1 + h.i * 0.12 });
      sfx('whoosh', { gain: 0.5 });
      haptic('success');
      d.bump(0.1);
      d.fx.burst('star', AT.set(l.lamps[h.i].x, l.lamps[h.i].y + (th?.lampAt ?? 4.5), 0), { n: 30, colors: ['#ffe9a0', '#ffffff', '#ffc0dc'], speed: 5, size: 0.4, life: 1.1 });
      d.fx.burst('petal', AT.set(s.x + 3, s.y + 5, 0), { n: 26, colors: ['#ff9ac8', '#ffe08a', '#ffffff', '#b8a0ff'], speed: 4, size: 0.34, life: 2, gravity: 1 });
      cheer(th ? th.words.lamp(h.i, l.lamps.length) : h.i === l.lamps.length - 1 ? 'De laatste lamp!' : `Lamp ${h.i + 1} van ${l.lamps.length}!`, 0.5, 0.3, true);
      gap = Math.min(AWAY, gap + 0.5);
      p.cue((h.i + 1) / l.lamps.length);
    } else if (h.e === 'fall') {
      if (th?.water) {
        sfx('homeSplash');
        d.fx.burst('bubble', AT.set(s.x, s.y + 1.4, 0.6), { n: 24, color: '#dff4ff', speed: 5, size: 0.4, life: 0.8, gravity: 9 });
      } else sfx('djPuff');
      closer();
      sfx('djSaved', { delay: 0.1 });
      haptic('medium');
      d.fx.burst('puff', AT.set(s.x, s.y, 0.4), { n: 18, color: '#ffffff', speed: 3, size: 0.9, life: 0.9 });
      say(s.x, s.y + 2.5, 'Hopla!');
      chain = 0;
      p.oops();
    }
  };

  const ready = { title: o.title, text: o.text, how: 'tap' as const };
  arc({ ready, score: 0, stars: l.stars.map(() => false) });
  road();
  let begun = false;
  let taught = 0;
  let still: Learn | null = null;
  p.on({
    down: () => {
      if (!begun) {
        begun = true;
        arc({ ready: null });
        sfx('djGo');
        hero.pose('stand', 0.15);
        return;
      }
      if (still) {
        arc({ teach: null });
        still = null;
      }
      s.press();
    },
    up: () => s.release(),
  });
  let n = 0;
  let free = 0;
  bot(() => {
    if (!begun) return { do: 'tap', x: d.size.w / 2, y: d.size.h * 0.7 };
    return { do: 'wait' };
  });
  let last = 0;
  let wash = 0;
  await until(p, (dt, t) => {
    // something new: the world waits until you have tried it
    if (begun && taught < l.learn.length && s.x > l.learn[taught].x && (l.learn[taught].what === 'double' ? s.on < 0 && s.vy < 1 : s.on >= 0)) {
      still = l.learn[taught++].what;
      arc({ teach: TEACH[still] });
      sfx('djTwinkle', { gain: 0.5 });
    }
    if (import.meta.env.DEV && (window as unknown as { __runbot?: boolean }).__runbot && begun && n++ % 2 === 0) {
      if (still) {
        arc({ teach: null });
        still = null;
      }
      const a = plan(s);
      if (a === 'letgo') s.release();
      if (a === 'hold' || a === 'tap') {
        s.press();
        free = a === 'tap' ? 3 : 0;
      }
    }
    if (free && !--free) s.release();
    const pace = !begun ? 0 : still ? 0.035 : p.help ? 0.84 : 1;
    s.step(dt * pace, on);
    chainT = Math.max(0, chainT - dt);
    // the colour runs ahead after a lamp, and otherwise walks along with him
    if (!th) light.front.value = damp(light.front.value, wave, 1.5, dt);
    light.hero.value.set(s.x, s.y + 1, 0);
    light.r.value = 4.2 + Math.sin(t * 2) * 0.15;
    w.update(dt, t, s.x, camY, s.gotBit);
    l.plats.forEach((q, i) => {
      const g = w.plats[i];
      if (!g.visible) return;
      const sink = s.sink[i];
      g.position.y = q.kind === 'cloud' ? s.platY(i) - Math.sin(Math.min(1, sink * 5) * Math.PI) * 0.22 : q.y;
      if (q.kind === 'cloud') g.scale.setScalar(sink > 1 ? Math.max(0.001, 1.6 - sink * 0.6) : 1);
    });
    l.mobs.forEach((m, i) => {
      const g = w.mobs[i];
      if (!g.visible) return;
      g.position.y = s.mobY(m);
      g.position.x = s.mobX(m);
      const hit = (g.userData.hit = Math.max(0, (g.userData.hit ?? 0) - dt * 2.4));
      if (m.kind === 'sheep') {
        const q = Math.sin(hit * 14) * hit * 0.45;
        const hop = th ? 0 : Math.abs(Math.sin(t * 3 + i)) * 0.1;
        g.scale.set(1 + q * 0.5, 1 - q, 1 + q * 0.5);
        g.position.y += hop * (1 - hit);
      } else {
        g.rotation.y = clamp((s.x - m.x) * 0.05, -0.6, 0.2) - 0.25;
        const b = Math.sin(t * 5 + i * 2) * 0.06;
        g.scale.set(1.12 + b, 1.12 - b, 1.12 + b);
        if (m.roam) g.rotation.z = Math.sin(t * 15) * 0.07;
      }
    });
    // Dudley
    squash = damp(squash, 0, 9, dt);
    spin = Math.max(0, spin - dt * 2.4);
    const air = s.on < 0 && !s.lift;
    const r = hero.root;
    r.position.set(s.x, s.y, 0.1);
    r.rotation.set(air ? clamp(-s.vy * 0.03, -0.42, 0.34) + spin * spin * -Math.PI * 2 : 0, begun ? 1.18 : 0.5, 0);
    if (s.lift) r.rotation.set(0, 0.3, Math.sin(t * 8) * 0.14);
    if (spin > 0 && air) r.position.y += Math.sin(spin * Math.PI) * 0.35;
    if (begun) path.push([s.x, s.y]);
    if (path.length > 400) path.splice(0, 200);
    if (s.lift) path.length = 0;
    r.visible = !s.hurt || Math.sin(t * 38) > -0.35;
    if (hero.cat) {
      hero.cat.walkSpeed = 1.75;
      hero.cat.walkAmount = cart ? 0 : begun && !air && !s.lift ? 1 : air ? 0.35 : 0;
      hero.cat.act.squash = 1 - squash * 0.24 + (air ? clamp(s.vy * 0.007, -0.05, 0.1) : 0);
      hero.cat.act.joy = s.gotStar.some((g, i) => g && Math.abs(l.stars[i][0] - s.x) < 6) ? 1 : 0;
      hero.cat.act.tail = air ? 1 : 0;
    }
    if (cart) {
      // he stands on it, a little too proud
      const tilt = air ? clamp(s.vy * 0.022, -0.3, 0.34) : Math.sin(t * 21) * 0.012;
      cart.position.set(s.x, s.y + (air ? 0 : Math.abs(Math.sin(s.x * 2.2)) * 0.04), 0.1);
      cart.rotation.z = s.lift ? Math.sin(t * 8) * 0.14 : tilt;
      cart.scale.y = 1 - squash * 0.14;
      r.position.y = s.y + SIT * cart.scale.y + (spin > 0 && air ? Math.sin(spin * Math.PI) * 0.9 : 0) + (air && s.vy < 0 ? 0.12 : 0);
      r.rotation.z += s.lift ? 0 : tilt;
      const moth = d.actors.get('bobijn');
      if (moth) moth.root.position.set(damp(moth.root.position.x, s.x + 1.5, 7, dt), damp(moth.root.position.y, s.y + 3.1 + Math.sin(t * 5) * 0.12, 5, dt), 0.5);
    }
    for (const q of pals) {
      const y = path.length ? ago(q.far) : l.plats[0].y;
      const up = y - q.last;
      q.last = y;
      const fly = Math.abs(up) > 0.02;
      q.a.root.position.set(s.x - q.far, y, -0.55);
      q.a.root.rotation.y = begun ? 1.25 : 0.6;
      q.a.root.visible = !s.lift;
      if (q.a.cat) {
        q.a.cat.walkSpeed = 1.9;
        q.a.cat.walkAmount = begun && !fly ? 1 : 0.2;
        q.a.cat.act.tail = fly ? 1 : 0;
      }
    }
    if (dog) {
      gap = Math.min(AWAY, gap + dt * 0.1);
      woof -= dt * pace;
      dog.awake = 1;
      const far = begun ? gap + Math.sin(t * 0.9) * 0.25 : 5.4;
      const jump = Math.abs(Math.sin(s.x * 0.62));
      dog.root.position.set(damp(dog.root.position.x, s.x - far + (still ? 0.6 : 0), 6, dt), damp(dog.root.position.y, (path.length ? ago(far) : 0) + (begun ? jump * 0.55 : 0), 12, dt), -0.9);
      dog.root.scale.setScalar(0.92);
      dog.root.rotation.z = begun ? (jump - 0.5) * 0.24 : 0;
      dog.look(hero.root.position);
      dog.root.visible = !s.lift;
      if (begun && woof < 0) {
        woof = gap < 4 ? 1.1 : 2.8;
        dog.woof();
        sfx('warsBark', { gain: gap < 4 ? 0.7 : 0.35 });
        d.bump(gap < 4 ? 0.14 : 0.05);
        if (gap < 4) say(s.x - gap + 2.4, s.y + 3, 'WOEF!');
      }
    }
    if (tide) {
      gap = Math.min(AWAY, gap + dt * 0.1);
      tide.position.set(damp(tide.position.x, s.x - (begun ? gap - 1 : 6) + Math.sin(t * 1.3) * 0.5, 5, dt), -0.1 + Math.sin(t * 1.7) * 0.25, 0);
      if (begun && t - wash > 0.12) {
        wash = t;
        d.fx.burst('puff', AT.set(tide.position.x + 0.7, 0.3, 1.2), { n: 1, color: '#ffffff', speed: 1.4, size: 0.5, life: 0.6, up: 0.6 });
      }
      woof -= dt * pace;
      if (begun && woof < 0) {
        woof = 3.4;
        sfx('homeSplash', { gain: 0.22, pitch: 0.7 });
      }
    }
    if (begun && !air && t - last > 0.17 && !s.lift) {
      last = t;
      d.fx.burst('puff', AT.set(s.x - 0.7, s.y + 0.08, 0.5), { n: 1, color: cart ? '#ffd98a' : '#ffe6f8', speed: 0.6, size: 0.3, life: 0.4, up: 0.3 });
    }
    camY = damp(camY, s.on >= 0 ? s.y : Math.max(s.y - 2.4, Math.min(camY, s.y)), s.on >= 0 ? 4.5 : 7, dt);
    zoom = damp(zoom, begun ? 0.7 : -2.0, 2, dt);
    aim();
    if (begun) road();
    return s.over;
  });
  // he stands still at the fence, and the whole garden is awake
  if (!th) wave = l.end + 60;
  const sat = hero.root.position.y;
  const got = s.gotStar.reduce((a, b) => a + b, 0);
  const off = p.tick((dt, t) => {
    if (!th) light.front.value = damp(light.front.value, wave, 2, dt);
    w.update(dt, t, s.x, camY, s.gotBit);
    for (const q of pals) {
      q.a.root.position.y = damp(q.a.root.position.y, s.y, 9, dt);
      if (q.a.cat) q.a.cat.walkAmount = damp(q.a.cat.walkAmount, 0, 9, dt);
    }
    if (dog) dog.root.position.x = damp(dog.root.position.x, s.x - 5.4, 3, dt);
    if (tide) tide.position.x = damp(tide.position.x, s.x - 8, 1.5, dt);
    hero.root.position.y = sat;
    if (hero.cat) {
      hero.cat.walkAmount = damp(hero.cat.walkAmount, 0, 9, dt);
      hero.cat.act.squash = 1;
      hero.cat.act.tail = 0;
    }
    hero.root.rotation.set(0, damp(hero.root.rotation.y, 0.35, 5, dt), 0);
  });
  hero.root.visible = true;
  hero.pose('sit', 0.4);
  for (const q of pals) q.a.pose('sit', 0.4);
  sfx('levelComplete');
  haptic('success');
  for (let i = 0; i < got; i++) sfx('streakStar', { delay: 0.25 + i * 0.28, pitch: 1 + i * 0.12 });
  d.fx.burst('confetti', AT.set(s.x + 1, s.y + 6, 1), { n: 50, colors: ['#ff8fc0', '#ffd257', '#9fe6dc', '#b690ff'], speed: 6, size: 0.3, life: 2.2, gravity: 4 });
  arc({ result: { stars: got, of: 3, text: got === 3 ? `Alles! ${WOW[bits % 5]}` : `${bits} ${o.bits ?? 'lichtjes gevonden'}` }, road: null, score: null, stars: [], teach: null });
  await p.wait(2.6);
  off();
  arc({ ...useArcade.getInitialState() });
  light.front.value = 9999;
  d.scene.remove(w.group);
  d.scene.fog = was.fog;
  w.group.traverse((q) => (q as THREE.Mesh).isMesh && (q as THREE.Mesh).geometry.dispose());
  if (th) {
    const mine = d.skyMesh!;
    d.scene.remove(mine);
    ((mine.material as THREE.MeshBasicMaterial).map as THREE.Texture).dispose();
    d.skyMesh = was.sky;
    if (was.sky) d.scene.add(was.sky);
    d.place.group.visible = true;
  }
  for (const k of [...d.actors.keys()]) if (k !== me) d.out(k);
  hero.root.rotation.order = 'XYZ';
  hero.root.scale.setScalar(size);
}
