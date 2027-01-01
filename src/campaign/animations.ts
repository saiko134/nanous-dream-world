/**
 * The animations between the missions. Every one is a small play on the same
 * stage: who stands where, what happens, and how long you look at it.
 */
import * as THREE from 'three';
import { audio } from '../core/audio/engine';
import { haptic, sfx } from '../core/feedback';
import type { Actor, PersonActor, Who } from './actors';
import type { Director } from './director';
import { MOODS, turn, tween, type Diorama } from './diorama';
import { PATCHES, boat, halo, lantern } from './kit';
import { thing } from './sets';
import { TUNE, note, sing } from './song';
import { readLine, type Anim } from './types';
import { beginning } from './opening';
import { weathercock } from './plans/climb';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** long enough to read it twice */
const long = (raw: string) => 1.15 + readLine(raw).text.length * 0.062;
const say = (d: Director, raw: string, extra = 0) => d.speak(raw, long(raw) + extra);
const smooth = (k: number) => k * k * (3 - 2 * k);
const fadeTo = (m: THREE.Object3D, k: number) => ((m as THREE.Sprite).material.opacity = k);

/** walks there; turns its nose first */
async function walk(s: Diorama, a: Actor, to: THREE.Vector3, speed = 1.9) {
  const from = a.root.position.clone();
  const far = Math.hypot(to.x - from.x, to.z - from.z);
  const face = Math.atan2(to.x - from.x, to.z - from.z);
  a.pose('stand', 0.25);
  await tween(s, Math.max(0.3, far / speed), (k) => {
    a.root.position.lerpVectors(from, to, k);
    a.root.rotation.y += turn(a.root.rotation.y, face) * 0.14;
    if (a.cat) a.cat.walkAmount = k < 1 ? Math.min(1, k * 8, (1 - k) * 8 + 0.1) : 0;
  });
  if (a.cat) a.cat.walkAmount = 0;
}
const face = (s: Diorama, a: Actor, ry: number, secs = 0.5) => {
  const from = a.root.rotation.y;
  const by = turn(from, ry);
  return tween(s, secs, (k) => (a.root.rotation.y = from + by * smooth(k)));
};
/** water, near or far, that goes on for a while */
async function waves(d: Director, n: number, gain = 0.2, gap = 2.6) {
  for (let i = 0; i < n; i++) {
    sfx('homeSplash', { gain, pitch: 0.45 });
    await d.wait(gap);
  }
}
type Show = (d: Director, s: Diorama, l: string[]) => Promise<void>;

/* ---------------- 2: into the blue ---------------- */

const a2: Show = async (d, s, l) => {
  audio.setTheme(null);
  d.scene({ set: 'lap', cast: [['dudley', 0, 0, 3.2, Math.PI, 'sit'], ['bobijn', -1.5, 1.2, 1.3, 0.6]] });
  d.home = null;
  const cat = s.actors.get('dudley')!;
  const { cloth, marks, water } = s.place.parts;
  s.look({ at: [0, 0.9, 1], w: 4.8, h: 6, pitch: 0.62 }, true);
  await d.fade(false);
  void waves(d, 5, 0.1, 2.4);
  const talk = say(d, l[0]);
  await tween(s, 1.4, (k) => cat.cat && (cat.cat.act.paw = smooth(k) * 0.8));
  await talk;
  await d.speak(l[1], 1.9);
  d.hush();
  sfx('sparkle', { gain: 0.5, pitch: 0.7 });
  const at = marks.children.map((m) => m.position.clone());
  const far = at.map((p, i) => V(p.x * 2.6, 4 + ((i * 37) % 50) / 10, p.z * 2.2 - 9));
  s.look({ at: [0, 1.6, -3], w: 7.4, h: 8, pitch: 0.16 }, false, 0.8);
  cat.look(V(0, 4, -6));
  await tween(s, 4.6, (k) => {
    marks.children.forEach((m, i) => {
      const q = smooth(Math.min(1, Math.max(0, k * 1.9 - (i % 22) * 0.03)));
      m.position.lerpVectors(at[i], far[i], q);
      m.scale.set(1 + q * 0.6, 1 - q * 0.72, 1 + q * 0.6);
    });
    cloth.position.y = -smooth(k) * 2.2;
    water.position.y = -3 + smooth(k) * 2.5;
    cat.root.position.y = smooth(k) * 0.25 + Math.sin(k * 9) * 0.05;
  });
  // and down it goes, as in water
  void waves(d, 2, 0.35, 1);
  s.look({ at: [0, -2.4, -2], w: 5, h: 6, pitch: -0.1 }, false, 1.1);
  s.fx.burst('bubble', V(0, 0.4, 2), { n: 30, color: '#cfe6ff', speed: 2.4, size: 0.3, life: 1.8 });
  await d.wait(1.5);
};

/* ---------------- 3: the fifth ---------------- */

const SMALL = 0.8;
const a3: Show = async (d, s, l) => {
  audio.setTheme(null);
  d.scene({
    set: 'toren',
    mood: 'night',
    cast: [['mama', -0.35, 0.4, 0.4, 0.2, 'loaf'], ['marigold', -1.15, 0.66, 1.2, 0.3, 'sleep'], ['otis', -0.65, 0.68, 1.75, 0.2, 'sleep'], ['teal', -1.35, 0.62, 0.6, 0.5, 'sleep'], ['klein', -0.05, 0.68, 1.7, 0.7, 'sleep'], ['wren', 1.05, 0.68, 1.5, -0.5, 'sleep'], ['ambrose', 2.9, 0, -0.6, -0.5]],
  });
  d.home = null;
  for (const w of ['marigold', 'otis', 'teal', 'klein', 'wren'] as Who[]) s.actors.get(w)!.root.scale.multiplyScalar(SMALL);
  const get = (w: Who) => s.actors.get(w)!;
  const mama = get('mama');
  const kit = get('klein');
  const wren = get('wren');
  (get('ambrose') as PersonActor).bend = 0.5;
  wren.look(V(3, 0, 3));
  // the light goes round: light, dark, light, dark
  let round = 0;
  let lit = 0;
  s.ticks.add((dt) => {
    round += dt * 1.15;
    lit = Math.max(0, Math.sin(round)) ** 1.4;
    s.light({ ...MOODS.night, hemi: 0.42 + lit * 0.7, keyK: 0.2 + lit * 0.3, lampK: 10 + lit * 46, lampFar: 12 });
    s.setLamp([Math.cos(round) * 2.2, 3.1, 1.9], 0.3 + lit);
  });
  let lick = true;
  s.ticks.add((_, t) => {
    if (!mama.cat || !lick) return;
    mama.cat.act.pitch = 0.16 + Math.sin(t * 5.5) * 0.12;
    mama.cat.act.mouth = Math.max(0, Math.sin(t * 5.5)) * 0.35;
  });
  mama.look(V(1.05, 0.5, 1.8));
  s.look({ at: [0, 1.4, 0.8], w: 5.4, h: 6.6, pitch: 0.4 }, true);
  await d.fade(false);
  s.look({ at: [0.1, 0.95, 1.2], w: 3.9, h: 4.8, pitch: 0.6 }, false, 0.5);
  for (let i = 0; i < 3; i++) {
    sfx('homeLap', { gain: 0.16, pitch: 0.8 });
    sfx('homeSplash', { gain: 0.05, pitch: 0.45 });
    await d.wait(2);
  }
  // the fourth one wakes up, and crawls
  kit.pose('loaf', 0.7);
  sfx('homeSqueak', { gain: 0.3, pitch: 2.1 });
  await d.wait(1.1);
  s.look({ at: [0.45, 0.95, 1.4], w: 3, h: 3.8, pitch: 0.6 }, false, 0.8);
  const from = kit.root.position.clone();
  const to = V(0.52, 0.68, 1.68);
  for (let i = 0; i < 4; i++) {
    sfx('homeSoft', { gain: 0.2, pitch: 1.6 });
    await tween(s, 0.85, (k) => {
      const q = (i + smooth(k)) / 4;
      kit.root.position.lerpVectors(from, to, q);
      kit.root.position.y += Math.sin(k * Math.PI) * 0.07;
      kit.root.rotation.z = Math.sin(k * Math.PI) * 0.09 * (i % 2 ? 1 : -1);
      if (kit.cat) kit.cat.act.squash = 1 - Math.sin(k * Math.PI) * 0.1;
    });
    await d.wait(0.3);
  }
  kit.root.rotation.z = 0;
  await tween(s, 0.9, (k) => (kit.root.rotation.z = -0.13 * smooth(k)));
  kit.pose('sleep', 0.8);
  // dark, and then it comes round again
  while (!(Math.sin(round) < 0 && Math.cos(round) > 0)) await d.wait(0.05);
  await d.wait(0.9);
  lick = false;
  sfx('storySneeze');
  haptic('soft');
  s.fx.burst('dot', wren.root.position.clone().add(V(0, 0.5, 0.5)), { n: 6, color: '#ffffff', speed: 0.9, size: 0.12, life: 0.5 });
  await tween(s, 0.3, (k) => {
    if (wren.cat) wren.cat.act.squash = 1 - Math.sin(k * Math.PI) * 0.22;
    wren.root.position.y = 0.68 + Math.sin(k * Math.PI) * 0.1;
  });
  wren.pose('loaf', 0.5);
  wren.look(mama.root.position.clone().setY(1.6));
  await d.wait(1.5);
  await say(d, l[0], 0.6);
  s.look({ at: [0.6, 1.9, 0.6], w: 5.2, h: 6.4, pitch: 0.22 }, false, 0.9);
  await say(d, l[1], 0.5);
  mama.look(V(0.3, 1.2, 4));
  await say(d, l[2], 1.6);
  d.hush();
  await d.wait(0.6);
};

/* ---------------- 4: a clear night ---------------- */

const a4: Show = async (d, s, l) => {
  audio.setTheme(null);
  d.scene({ set: 'toren', mood: 'night', cast: [['mama', 0.1, 0.34, 0.3, 0, 'loaf'], ['marigold', -0.95, 0.36, 1.05, 0.3, 'sleep'], ['otis', 1.1, 0.36, 1.15, -0.3, 'sleep'], ['teal', -0.5, 0.36, 1.75, 0.1, 'sleep'], ['klein', 0.15, 0.36, 1.85, 0, 'sleep'], ['wren', 0.7, 0.36, 1.8, -0.1, 'sleep'], ['papa', 4.4, 0, 2.6, -1.3, 'stand']] });
  d.home = null;
  const papa = s.actors.get('papa')!;
  const mama = s.actors.get('mama')!;
  s.look({ at: [0.4, 1.7, 0.6], w: 6.4, h: 7, pitch: 0.24 }, true);
  await d.fade(false);
  // the song goes on over everything; it stops halfway the eighth line
  const gap = 0.47;
  void (async () => {
    for (let i = 0; i < TUNE.length; i++) {
      if (s.actors.has('mama')) mama.say(TUNE[i].length * gap);
      await d.wait(sing(i, gap, i === 7 ? 0.9 : 0.7) + (i === 7 ? 0 : 0.35));
    }
  })();
  await walk(s, papa, V(2.5, 0, 2.3), 1.5);
  s.fx.burst('bubble', papa.root.position.clone().setY(0.9), { n: 12, color: '#cfe6ff', speed: 1.4, size: 0.14, life: 0.6, gravity: 5 });
  sfx('homeShake', { gain: 0.25 });
  await tween(s, 0.5, (k) => (papa.root.rotation.z = Math.sin(k * 20) * 0.07 * (1 - k)));
  const from = papa.root.position.clone();
  await tween(s, 0.7, (k) => {
    papa.root.position.lerpVectors(from, V(1.75, 0.36, 0.55), k);
    papa.root.position.y += Math.sin(k * Math.PI) * 0.6;
  });
  papa.pose('sleep', 0.8);
  await face(s, papa, -0.4, 0.5);
  await d.wait(1.2);
  // up along the lamp
  s.look({ at: [0, 5.2, -1], w: 4.6, h: 5.4, pitch: 0.02 }, false, 0.55);
  await d.wait(4.2);
  await d.fade(true);
  // five boats next to each other
  d.scene({ set: 'kade', cast: [], view: { at: [0, 1.5, -5], w: 8.2, h: 8, pitch: 0.2 } });
  d.home = null;
  const COLORS = ['#e58a2b', '#4b8038', '#1f857f', '#6b4fb0', '#c8527e'];
  const fleet = COLORS.map((c, i) => {
    const m = thing((b) => boat(b, [0, 0, 0], 0.92, c, 0, { light: true }), [(i - 2) * 1.5, -0.8, -5.2 + Math.abs(i - 2) * 0.35]);
    m.rotation.y = Math.PI / 2 + 0.12;
    s.scene.add(m);
    return m;
  });
  s.light({ ...MOODS.night, hemi: 1.9, keyK: 1.5 });
  s.ticks.add((_, t) => fleet.forEach((m, i) => ((m.position.y = -0.8 + Math.sin(t * 1.4 + i * 0.9) * 0.07), (m.rotation.z = Math.sin(t * 1.1 + i) * 0.05))));
  s.look({ at: [0, 1.1, -5], w: 7.2, h: 7, pitch: 0.16 }, false, 0.5);
  await d.fade(false);
  await d.wait(5.6);
  await d.fade(true);
  fleet.forEach((m) => s.scene.remove(m));
  d.scene({ set: 'ambrose', cast: [['ambrose', -1.2, 0, -2.5, -1.9]], view: { at: [-1.9, 2.6, -2.4], w: 4.2, h: 5, pitch: 0.3 } });
  d.home = null;
  s.light({ ...MOODS.night, hemi: 1.5, lampK: 15 });
  const man = s.actors.get('ambrose') as PersonActor;
  man.bend = 0.35;
  man.look(V(-2.4, 1.9, -2.7));
  await d.fade(false);
  void (async () => {
    for (let i = 0; i < 6; i++) {
      man.reach = i % 2 ? 0.55 : 0.8;
      sfx('homeScratch', { gain: 0.07, pitch: 1.6 });
      await d.wait(0.55);
    }
  })();
  s.look({ at: [-2.3, 2.2, -2.7], w: 2.9, h: 3.6, pitch: 0.46 }, false, 0.7);
  await say(d, l[0], 2.2);
};

/* ---------------- 5: back in a minute ---------------- */

const a5: Show = async (d, s, l) => {
  audio.setTheme(null);
  d.scene({ set: 'kamer', show: ['kist'], cast: [['dudley', -0.9, 0, 0.9, -0.6, 'sit'], ['bobijn', 1.5, 1.72, -0.1, -0.5]] });
  d.home = null;
  const cat = s.actors.get('dudley')!;
  const moth = s.actors.get('bobijn')!;
  const { kist, lantaarn } = s.place.parts;
  lantaarn.visible = false;
  // the little tin one with the star, by the door
  const light = thing((b) => lantern(b, [0, 0, 0], 0.95), [-4.2, 0, -2.2]);
  light.add(halo('#ffd98a', 2.2, [0, 0.4, 0.2], 0.6));
  const star = halo('#fff6cf', 0.7, [0, 0.36, 0.36], 1);
  light.add(star);
  // a door that can open, with the street behind it
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 4.6), new THREE.MeshBasicMaterial({ color: '#2b3a86', toneMapped: false }));
  hole.position.set(-5.6, 2.3, -3.56);
  const streetGlow = halo('#ffd48a', 2.6, [-5.3, 3.5, -3.5], 0);
  const door = new THREE.Group();
  const panel = thing((b) => {
    b.box(1.62, 4.6, 0.12, { x: 0.81, color: '#9a8cba', top: '#a89ac8', r: 0.04 });
    for (const y of [-1, 1.1]) b.box(1.1, 1.5, 0.06, { x: 0.81, y, z: 0.07, color: '#8a7caa', r: 0.04 });
    b.sphere(0.12, { x: 1.42, y: -0.2, z: 0.12, color: '#e0b24e', finish: 'metal' });
  });
  door.add(panel);
  door.position.set(-6.41, 2.3, -3.48);
  s.scene.add(light, hole, streetGlow, door);
  // who sleeps there is only ever a hill of blankets
  const hump = thing((b) => {
    b.sphere(0.98, { y: 0.35, sy: 1.25, sz: 0.8, color: '#6a62a8', top: '#8f88cc', finish: 'fabric', seg: 26 });
    b.cyl(0.24, 0.3, 0.5, { y: 1.6, color: '#3a3068' });
    b.sphere(0.66, { y: 2.15, sy: 1.08, color: '#2c2350', top: '#3d3270', finish: 'fabric', seg: 26 });
    for (let i = 0; i < 7; i++) b.sphere(0.34, { x: Math.cos(i * 0.9) * 0.46, y: 1.9 + (i % 3) * 0.26, z: -0.16 - (i % 2) * 0.16, color: '#2c2350', top: '#3d3270', finish: 'fabric', seg: 14 });
    b.sphere(1.5, { y: -0.75, z: 0.5, sy: 0.62, sz: 1.3, color: '#5a72b8', top: '#7f95dc', finish: 'fabric' });
  }, [5.7, 0.1, -1.7]);
  s.scene.add(hump);
  const lamp = (x: number, y: number, z: number) => s.setLamp([x, y, z], 0.5);
  lamp(-4.2, 0.9, -1.6);
  s.ticks.add((_, t) => {
    fadeTo(star, 0.85 + Math.sin(t * 6) * 0.15);
    // a clock, somewhere
    const n = Math.floor(t);
    if (n !== s.scene.userData.tick) {
      s.scene.userData.tick = n;
      if (light.visible || n % 2) sfx('tick', { gain: 0.12, pitch: n % 2 ? 0.55 : 0.62 });
    }
  });
  s.look({ at: [-1.5, 2, -0.5], w: 7, h: 7.2, pitch: 0.14 }, true);
  await d.fade(false);
  await d.wait(0.9);
  cat.look(light.position.clone().setY(0.6));
  await walk(s, cat, V(-3.3, 0, -1.3), 1.7);
  cat.pose('sit', 0.4);
  cat.look(light.position.clone().setY(0.5));
  await d.wait(0.9);
  // he looks at the bed. Nothing moves there
  cat.look(V(5, 2.4, -0.5));
  s.look({ at: [3.4, 2.2, -1], w: 6.4, h: 6.4, pitch: 0.14 }, false, 1.1);
  await d.wait(3);
  s.look({ at: [-1.8, 2, -0.5], w: 7, h: 7.2, pitch: 0.14 }, false, 1.3);
  await d.wait(1);
  // onto the chest with it
  cat.pose('stand', 0.2);
  const go = s.actors.get('dudley')!;
  const on = V(1.5, 1.45, 0.1);
  const moved = (async () => {
    await d.wait(0.45);
    await tween(s, 1.9, (k) => {
      const r = go.root;
      light.position.set(r.position.x + Math.sin(r.rotation.y) * 0.75, 0.42 + Math.abs(Math.sin(k * 18)) * 0.05, r.position.z + Math.cos(r.rotation.y) * 0.75);
      lamp(light.position.x, 1.3, light.position.z + 0.6);
    });
  })();
  void walk(s, cat, V(0.1, 0, 0.9), 1.55);
  await moved;
  const at = light.position.clone();
  void face(s, cat, 1.1, 0.3);
  await tween(s, 0.6, (k) => {
    light.position.lerpVectors(at, on, smooth(k));
    light.position.y += Math.sin(k * Math.PI) * 0.5;
    lamp(light.position.x, light.position.y + 0.7, light.position.z + 0.9);
  });
  sfx('homeKnock', { gain: 0.3 });
  s.look({ at: [0.9, 1.9, -0.3], w: 5.4, h: 6, pitch: 0.14 }, false, 1.1);
  cat.look(moth.root.position.clone());
  await say(d, l[0]);
  await say(d, l[1]);
  await say(d, l[2]);
  await say(d, l[3]);
  await say(d, l[4], 0.6);
  d.hush();
  // one wheel squeaks, all the way to the door
  cat.look(null);
  await walk(s, cat, V(2.8, 0, 0.2), 2.6);
  await face(s, cat, -Math.PI / 2, 0.3);
  s.look({ at: [-2.6, 2, -0.8], w: 7.4, h: 7.2, pitch: 0.14 }, false, 0.9);
  const push = async (x: number, z: number, secs: number) => {
    const k0 = kist.position.clone();
    const c0 = cat.root.position.clone();
    const off = V(light.position.x - k0.x, 0, light.position.z - k0.z);
    const dir = Math.atan2(x - k0.x, z - k0.z);
    await tween(s, secs, (k) => {
      kist.position.lerpVectors(k0, V(x, 0, z), k);
      light.position.set(kist.position.x + off.x, on.y, kist.position.z + off.z);
      moth.root.position.set(kist.position.x + 0.4, 1.72, kist.position.z);
      cat.root.position.lerpVectors(c0, V(x - Math.sin(dir) * 1.75, 0, z - Math.cos(dir) * 1.75), Math.min(1, k * 1.2));
      cat.root.rotation.y += turn(cat.root.rotation.y, dir) * 0.12;
      if (cat.cat) cat.cat.walkAmount = k < 0.99 ? 0.9 : 0;
      lamp(light.position.x, 2.2, light.position.z + 1);
      const q = Math.floor(k * secs * 1.7);
      if (q !== kist.userData.q) {
        kist.userData.q = q;
        sfx('homeSqueak', { gain: 0.12, pitch: q % 2 ? 1.25 : 1.1 });
      }
    });
  };
  await push(-4.2, -0.9, 3.4);
  sfx('cupboardOpen', { gain: 0.5, pitch: 0.7 });
  await tween(s, 1, (k) => {
    door.rotation.y = -smooth(k) * 1.5;
    fadeTo(streetGlow, k * 0.7);
  });
  await push(-5.6, -3.2, 1.2);
  // through it: behind the wall nobody can see them
  await tween(s, 0.9, (k) => {
    for (const o of [kist, light, moth.root, cat.root]) o.scale.multiplyScalar(1 - k * 0.055);
    kist.position.z = -3.2 - k * 0.9;
    light.position.z = kist.position.z + 0.2;
    moth.root.position.z = kist.position.z;
    cat.root.position.lerp(V(-5.6, 0, -3.3), 0.06);
  });
  for (const o of [kist, light, moth.root, cat.root]) o.visible = false;
  sfx('cupboardClose', { gain: 0.5, pitch: 0.7 });
  await tween(s, 0.8, (k) => {
    door.rotation.y = -(1 - smooth(k)) * 1.5;
    fadeTo(streetGlow, (1 - k) * 0.7);
    s.light({ ...MOODS.night, hemi: 1.2 - k * 0.6, keyK: 0.95 - k * 0.3, lampK: 20 * (1 - k) });
  });
  s.setLamp(null);
  await d.wait(0.9);
  // and then somebody sits up in the dark
  s.look({ at: [4.9, 3, -1.2], w: 5, h: 5.6, pitch: 0.08 }, false, 0.8);
  await d.wait(2.4);
  sfx('homeSoft', { gain: 0.5, pitch: 0.6 });
  await tween(s, 1.3, (k) => {
    hump.position.y = 0.1 + smooth(k) * 2;
    hump.rotation.z = Math.sin(k * 5) * 0.03;
  });
  await d.wait(2.6);
};

/* ---------------- 6: how many more mornings? ---------------- */

const a6: Show = async (d, s, l) => {
  audio.setTheme(null);
  d.scene({ set: 'nok', cast: [['klein', -0.75, 0.2, 0.1, 0.35, 'sit'], ['wren', 0.75, 0.2, 0.15, -0.1, 'sit']] });
  d.home = null;
  const cock = weathercock(0);
  cock.position.set(0, 0.1, -0.1);
  cock.scale.setScalar(0.86);
  s.scene.add(cock);
  const wren = s.actors.get('wren')!;
  const kit = s.actors.get('klein')!;
  s.ticks.add((_, t) => (cock.rotation.y = Math.sin(t * 0.5) * 0.16));
  const wind = async () => {
    for (let i = 0; i < 6; i++) {
      sfx('whoosh', { gain: 0.1, pitch: 0.4 });
      if (i % 2) sfx('homeSqueak', { gain: 0.06, pitch: 0.6 });
      await d.wait(2.6);
    }
  };
  void wind();
  s.look({ at: [0.1, 2.3, 0], w: 6.2, h: 6.8, pitch: 0.03 }, true);
  await d.fade(false);
  await d.wait(0.8);
  // from where you look she touches the moon
  const ray = s.sky(0.58, 0.44);
  wren.look(ray);
  kit.look(ray);
  const glow = halo('#fff2c0', 1.3, [0, 0, 0], 0);
  s.scene.add(glow);
  s.look({ at: [0.5, 2.2, 0], w: 4.8, h: 5.6, pitch: 0.02 }, false, 0.9);
  await tween(s, 1.8, (k) => {
    if (wren.cat) wren.cat.act.paw = smooth(k);
  });
  sfx('glint', { gain: 0.4, pitch: 1.3 });
  await say(d, l[0], 0.3);
  await say(d, l[1]);
  // a little line in the tail of the cock, and one next to it
  const cut = (x: number) => {
    const m = thing((b) => b.capsule(0.035, 0.3, { color: '#fff6d8', finish: 'glow' }), [x, 3.5, 0.2]);
    cock.add(m);
    sfx('homeScratch', { gain: 0.35, pitch: 1.5 });
    haptic('light');
    return m;
  };
  s.look({ at: [-0.3, 2.9, 0], w: 3.8, h: 4.4, pitch: 0.04 }, false, 1.2);
  await tween(s, 0.5, (k) => (wren.root.position.y = 0.2 + Math.sin(k * Math.PI) * 1.1));
  cut(-0.34);
  if (wren.cat) wren.cat.act.paw = 0;
  await d.wait(0.9);
  await tween(s, 0.5, (k) => (kit.root.position.y = 0.2 + Math.sin(k * Math.PI) * 1.1));
  cut(-0.16);
  await d.wait(0.5);
  await say(d, l[2], 1.6);
};

/* ---------------- 7: who is that one for? ---------------- */

const a7: Show = async (d, s, l) => {
  audio.setTheme(null);
  d.scene({ set: 'kade', cast: [['marigold', -2.6, 0.1, 1.0, 2.9, 'sit'], ['otis', -1.8, 0.1, 1.5, 3, 'sit'], ['teal', -1, 0.1, 1.1, 3.1, 'sit'], ['klein', -0.2, 0.1, 1.6, 3.1, 'sit'], ['wren', 0.55, 0.1, 1.2, 2.5, 'sit'], ['ambrose', 1.9, 0, 1.0, 2.7]] });
  d.home = null;
  const man = s.actors.get('ambrose') as PersonActor;
  const wren = s.actors.get('wren')!;
  const make = (x: number, z: number) => {
    const m = thing((b) => {
      b.box(0.62, 0.08, 0.62, { y: 0.02, color: '#a87a4a', r: 0.02 });
      b.box(0.44, 0.52, 0.44, { y: 0.34, color: '#ffe0a8', finish: 'glow', r: 0.06 });
      for (const q of [1, -1]) b.box(0.05, 0.56, 0.05, { x: 0.21 * q, y: 0.34, z: 0.21, color: '#8a5a36' });
    }, [x, -0.84, z]);
    m.add(halo('#ffc46a', 2.1, [0, 0.4, 0.2], 0.8));
    s.scene.add(m);
    return m;
  };
  const others = Array.from({ length: 26 }, (_, i) => make(Math.sin(i * 2.4) * (2.4 + (i % 7) * 0.9), -5.4 - (i % 9) * 2.1 - Math.cos(i * 1.7)));
  const mine = make(1.3, -0.5);
  s.ticks.add((_, t) => {
    [...others, mine].forEach((m, i) => {
      m.position.y = -0.84 + Math.sin(t * 1.3 + i * 1.4) * 0.05;
      m.rotation.z = Math.sin(t * 1.1 + i) * 0.05;
    });
  });
  let away = 0;
  s.ticks.add((dt) => {
    if (!away) return;
    away += dt;
    mine.position.z = Math.max(-11.5, mine.position.z - dt * (0.34 + Math.min(0.25, away * 0.02)));
    mine.position.x += dt * (0.03 - mine.position.x * 0.02);
    for (const w of ['marigold', 'otis', 'teal', 'klein'] as Who[]) s.actors.get(w)!.look(mine.position.clone());
  });
  s.look({ at: [0, 1.5, 0], w: 7.4, h: 7.6, pitch: 0.3 }, true);
  man.look(mine.position.clone());
  await d.fade(false);
  void waves(d, 14, 0.07, 3);
  await d.wait(0.6);
  man.bend = 1;
  await d.wait(1.2);
  s.look({ at: [0.9, 1.2, 0], w: 4.8, h: 5.4, pitch: 0.3 }, false, 0.9);
  man.reach = 1;
  await d.wait(0.8);
  sfx('homeSplash', { gain: 0.2, pitch: 0.8 });
  haptic('soft');
  away = 0.01;
  await d.wait(1.2);
  man.reach = 0;
  wren.look(man.root.position.clone().setY(3));
  await say(d, l[0]);
  man.look(wren.root.position.clone().setY(0.8));
  await say(d, l[1], 0.5);
  await say(d, l[2]);
  await say(d, l[3], 0.4);
  await say(d, l[4], 0.8);
  await say(d, l[5]);
  man.look(V(0, 1, -12));
  wren.look(V(0, 0, -12));
  s.look({ at: [0, 1.1, -3.6], w: 8.4, h: 8.4, pitch: 0.24 }, false, 0.5);
  await say(d, l[6], 2);
  d.hush();
  await d.wait(2.6);
};

/* ---------------- 8: simply here ---------------- */

const a8: Show = async (d, s, l) => {
  audio.setTheme('lullaby');
  d.scene({ set: 'toren', mood: 'night', cast: [['klein', -0.35, 0.34, 1.5, 0.3, 'loaf'], ['wren', 0.45, 0.34, 1.6, -0.3, 'loaf'], ['mama', -1.7, 0.3, 0.6, 0.2, 'sleep'], ['papa', 1.8, 0.34, 0.5, -0.3, 'sleep'], ['otis', 1.2, 0.34, 1.2, 0, 'sleep'], ['marigold', -0.9, 0.34, 0.9, 0.2, 'sleep'], ['teal', 0.3, 0.34, 0.6, 0, 'sleep'], ['ambrose', 3.2, 0, 0.4, -0.7]] });
  d.home = null;
  s.light({ ...MOODS.night, hemi: 0.7, lampK: 9 });
  s.look({ at: [0.4, 2.3, 0.3], w: 6.8, h: 7.4, pitch: 0.2 }, true);
  const kit = s.actors.get('klein')!;
  const show = async (x: number, y: number, z: number, size = 2.6) => {
    const h = halo('#ffd48a', size, [x, y, z], 0);
    s.scene.add(h);
    sfx('homeLampOn', { gain: 0.3, pitch: 0.8 + Math.random() * 0.3 });
    kit.look(V(x, y, z));
    void tween(s, 0.5, (k) => fadeTo(h, k * 0.55));
    await d.wait(0.95);
    return h;
  };
  await d.fade(false);
  sfx('homeSnore', { gain: 0.3 });
  const talk = d.speak(l[0], 6);
  const all: THREE.Sprite[] = [];
  all.push(await show(0.1, 0.6, 3.5, 3.6)); // the rope
  all.push(await show(0, 3.1, 0.2, 5)); // the lamp
  s.light({ ...MOODS.warm, hemi: 0.9 });
  all.push(await show(-1.7, 1, 1.4));
  all.push(await show(1.8, 1, 1.3));
  all.push(await show(3.2, 3, 1.1, 3));
  await talk;
  sfx('homeSnore', { gain: 0.3 });
  await d.speak(l[1], 1.5);
  kit.look(null);
  await say(d, l[2], 0.3);
  const wren = s.actors.get('wren')!;
  kit.look(wren.root.position.clone().setY(1));
  wren.look(kit.root.position.clone().setY(1));
  s.look({ at: [0.1, 1, 1.2], w: 3.6, h: 4.4, pitch: 0.3 }, false, 0.9);
  await say(d, l[3]);
  await say(d, l[4]);
  await say(d, l[5], 1.4);
};

/* ---------------- 9: I promise ---------------- */

const a9: Show = async (d, s, l) => {
  audio.setTheme(null);
  d.scene({ set: 'toren', mood: 'night', cast: [['mama', -0.95, 0.34, 0.75, 0.9, 'sit'], ['klein', -0.1, 0.72, 1.7, 0.25, 'loaf'], ['wren', 0.8, 0.74, 1.6, -0.25, 'loaf']] });
  d.home = null;
  const mama = s.actors.get('mama')!;
  const kit = s.actors.get('klein')!;
  const wren = s.actors.get('wren')!;
  // rolled in the quilt up to her nose; the rest of it hangs over the edge. It is still whole
  const roll = thing((b) => {
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const R = 0.5 - r * 0.045;
        b.box(0.3, 0.24, 0.1, { x: Math.sin(a) * R, y: -0.08 + r * 0.2, z: Math.cos(a) * R * 1.05 - 0.12, ry: a, color: PATCHES[(i * 3 + r * 5) % PATCHES.length], r: 0.04, finish: 'fabric' });
      }
  }, [0.8, 0.86, 1.6]);
  const edge = thing((b) => {
    for (let x = 0; x < 5; x++)
      for (let y = 0; y < 6; y++) {
        const a = Math.min(1, y / 2.2);
        b.box(0.36, 0.05, 0.36, { x: (x - 2) * 0.35, y: y < 2 ? 1.02 : 1.0 - (y - 2) * 0.3, z: y < 2 ? y * 0.3 : 0.55 + (y - 2) * 0.02, rx: a * 1.45, color: PATCHES[(x * 3 + y * 2) % PATCHES.length], r: 0.03, finish: 'fabric' });
        b.box(0.2, 0.06, 0.02, { x: (x - 2) * 0.35, y: y < 2 ? 1.05 : 1.0 - (y - 2) * 0.3 + 0.16, z: y < 2 ? y * 0.3 + 0.16 : 0.59, rx: a * 1.45, color: '#fff8ea' });
      }
  }, [-1.15, 0, 2.05]);
  edge.rotation.y = -0.45;
  s.scene.add(roll, edge);
  // rain on the glass
  const n = 90;
  const geo = new THREE.BufferGeometry();
  const at = Array.from({ length: n }, () => ({ x: (Math.random() - 0.5) * 12, y: Math.random() * 7, z: -5.6 - Math.random() * 3, v: 8 + Math.random() * 4 }));
  const pos = new Float32Array(n * 6);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#b9c8f0', transparent: true, opacity: 0.5 }));
  rain.frustumCulled = false;
  s.scene.add(rain);
  let lick = 1;
  let drip = 0;
  s.ticks.add((dt, t) => {
    at.forEach((q, i) => {
      q.y -= q.v * dt;
      if (q.y < 0.8) q.y = 7.6;
      pos.set([q.x, q.y, q.z, q.x - 0.03, q.y + 0.36, q.z], i * 6);
    });
    geo.getAttribute('position').needsUpdate = true;
    drip -= dt;
    if (drip < 0) {
      drip = 0.32 + Math.random() * 0.2;
      sfx('homeLap', { gain: 0.035, pitch: 2 + Math.random() });
    }
    if (mama.cat && lick) {
      mama.cat.act.pitch = 0.22 + Math.sin(t * 5) * 0.13;
      mama.cat.act.mouth = Math.max(0, Math.sin(t * 5)) * 0.35;
    }
    if (wren.cat) wren.cat.act.shiver = 0.25 * lick;
    const k = 0.5 + Math.sin(t * 0.9) * 0.5;
    s.light({ ...MOODS.night, hemi: 0.75 + k * 0.25, lampK: 14 + k * 22 });
  });
  s.look({ at: [-0.1, 1.9, 0.4], w: 5.6, h: 6.4, pitch: 0.24 }, true);
  mama.look(kit.root.position.clone().setY(1));
  await d.fade(false);
  await d.wait(2.4);
  mama.look(wren.root.position.clone().setY(1));
  await d.wait(2.6);
  mama.look(kit.root.position.clone().setY(1));
  await d.wait(1.8);
  // she says nothing, and that is worse
  lick = 0;
  mama.look(null);
  await d.wait(0.6);
  const from = mama.root.position.clone();
  mama.pose('stand', 0.3);
  await tween(s, 0.7, (k) => {
    mama.root.position.lerpVectors(from, V(-2.7, 0, 1.3), k);
    mama.root.position.y += Math.sin(k * Math.PI) * 0.5;
    mama.root.rotation.y += turn(mama.root.rotation.y, -1.4) * 0.12;
  });
  await walk(s, mama, V(-4.6, 0, 1.5), 1.5);
  mama.root.visible = false;
  await d.wait(0.5);
  s.look({ at: [0.2, 1.05, 1.3], w: 3.1, h: 4, pitch: 0.28 }, false, 0.7);
  kit.look(wren.root.position.clone().setY(1.2));
  wren.look(kit.root.position.clone().setY(1.2));
  await d.wait(1);
  for (let i = 0; i < 9; i++) {
    if (i === 5) s.look({ at: [0.2, 0.95, 1.4], w: 2.6, h: 3.4, pitch: 0.28 }, false, 0.5);
    await say(d, l[i], i === 5 ? 1 : 0.1);
  }
  d.hush();
  kit.pose('sleep', 0.8);
  wren.pose('sleep', 0.9);
  note(0, 0.35);
  s.look({ at: [0, 2.4, 0.2], w: 6.4, h: 7, pitch: 0.18 }, false, 0.4);
  await d.wait(3.4);
};

const SHOWS: Record<number, Show> = { 1: beginning, 2: a2, 3: a3, 4: a4, 5: a5, 6: a6, 7: a7, 8: a8, 9: a9 };
export async function playAnim(a: Anim, d: Director) {
  const show = SHOWS[a.nr];
  d.d.paint(!a.big);
  d.d.skirt = 0.16;
  if (show) await show(d, d.d, a.lines);
}
