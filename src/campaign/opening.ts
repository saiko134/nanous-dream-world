/**
 * The very beginning. You do not get told anything: you hold on. What this was
 * only becomes clear much later in the story.
 */
import * as THREE from 'three';
import { audio } from '../core/audio/engine';
import { haptic, sfx } from '../core/feedback';
import { clamp, damp, mulberry32 } from '../core/util';
import type { Director } from './director';
import { useUi } from './director';
import { MOODS, tween, type Diorama } from './diorama';
import { SetBuilder, halo, rock } from './kit';
import { garden } from './run/world';
import { readLine } from './types';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const long = (raw: string) => 1.1 + readLine(raw).text.length * 0.06;
const PATCH = ['#d9802a', '#4b8038', '#1f857f', '#7d5fc4', '#c8527e'];

/** the quilt between them: one long strip that pulls and flaps */
function strip() {
  const n = 60;
  const geo = new THREE.PlaneGeometry(1, 1, n, 6);
  const col = new Float32Array(geo.attributes.position.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < geo.attributes.position.count; i++) {
    const u = (i % (n + 1)) / n;
    const r = Math.floor(i / (n + 1));
    c.set(PATCH[Math.min(4, Math.floor(u * 5))]);
    const seam = Math.abs(((u * 5) % 1) - 0.5) > 0.44 || r === 0 || r === 6;
    c.multiplyScalar(seam ? 2.1 : 1.35);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
  mesh.frustumCulled = false;
  return {
    mesh,
    /** from the left, along his mouth, to the one behind him; loose: nobody holds that end any more */
    update(t: number, loose: number, mouth: THREE.Vector3, pull: number) {
      const p = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const u = (i % (n + 1)) / n;
        const w = Math.floor(i / (n + 1)) / 6;
        const side = (u - 0.62) / 0.38;
        const x = u < 0.62 ? mouth.x - (0.62 - u) * 8.4 : mouth.x + side * (2.15 + loose * 0.5);
        const sag = u < 0.62 ? Math.sin((u / 0.62) * Math.PI) * 0.34 : Math.sin(side * Math.PI) * 0.3 * (1 - loose);
        const flap = Math.sin(t * 13 - u * 26) * (0.07 + (u > 0.62 ? side * loose * 0.62 : 0));
        const y = mouth.y - sag + flap + (u > 0.62 ? side * loose * 0.9 : 0) - w * (0.95 + Math.sin(t * 9 + u * 17) * 0.08) * (1 - Math.exp(-Math.abs(u - 0.62) * 22) * 0.75);
        p.setXYZ(i, x + w * 0.3, y, mouth.z + Math.sin(t * 10 - u * 19 + w * 2) * (0.1 + w * 0.22) + pull * 0.05);
      }
      p.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}
function snow(n: number) {
  const geo = new THREE.BufferGeometry();
  const at = new Float32Array(n * 3);
  const r = mulberry32(4);
  for (let i = 0; i < n; i++) at.set([(r() - 0.5) * 16, r() * 11 - 1, r() * 12 - 7], i * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(at, 3));
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, '#fff');
  g.addColorStop(0.4, 'rgba(255,255,255,.8)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 32, 32);
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.17, map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, color: '#dfe8ff' }));
  pts.frustumCulled = false;
  return {
    pts,
    update(dt: number, t: number, wind: number) {
      for (let i = 0; i < n; i++) {
        let px = at[i * 3] + dt * wind * (9 + (i % 7) * 1.4);
        let py = at[i * 3 + 1] - dt * (1.6 + (i % 5) * 0.5) + Math.sin(t * 3 + i) * dt * 0.8;
        if (px > 8) px -= 16;
        if (py < -1) py += 11;
        at[i * 3] = px;
        at[i * 3 + 1] = py;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

/** five in a row, in a storm. Hold on. */
async function storm(d: Director, s: Diorama, l: string[]) {
  audio.setTheme(null);
  d.scene({ set: 'lucht', mood: 'night', cast: [['klein', 0, 0, 0, -1.15, 'stand'], ['teal', -2.3, 0, -0.4, -1.35, 'stand'], ['wren', 2.05, 0, -0.1, -1.1, 'stand']], view: { at: [0.25, 0.35, 0], w: 4.2, h: 5.2, pitch: 0.1 } });
  d.home = null;
  s.place.group.visible = false;
  if (s.skyMesh) s.skyMesh.visible = false;
  s.scene.background = new THREE.Color('#0f1738');
  const fog = s.scene.fog;
  s.scene.fog = new THREE.Fog('#16204a', 11, 24);
  s.light({ ...MOODS.night, hemi: 1.15, sky: '#a9bcf6', ground: '#2a3268', key: '#dfe8ff', keyAt: [-3, 6, 8], keyK: 2.5, fill: '#7f98ee', fillK: 1.1, env: 0.3 });
  const g = new THREE.Group();
  const b = new SetBuilder();
  const r = mulberry32(8);
  for (let i = 0; i < 16; i++) b.sphere(2.2 + r() * 1.6, { x: -10 + i * 1.4, y: -3.3 - r() * 0.5, z: 1.2 + r() * 1.6, sy: 0.62, color: '#22306a', top: '#8299e0', seg: 20 });
  for (let i = 0; i < 14; i++) b.sphere(1.8 + r() * 1.5, { x: -11 + i * 1.8, y: -1.6 + r() * 0.4, z: -5 - r() * 2, sy: 0.6, color: '#28346c', top: '#4c60a8', seg: 14 });
  for (let i = 0; i < 26; i++) rock(b, [-9 + i * 0.75, -0.62 - r() * 0.15, -1.8 + r() * 3.4], 0.8 + r() * 0.5, i, '#242c56', '#c9d6f6', 0.55);
  g.add(b.build());
  const cloth = strip();
  const flakes = snow(1100);
  const near = snow(150);
  (near.pts.material as THREE.PointsMaterial).size = 0.42;
  (near.pts.material as THREE.PointsMaterial).opacity = 0.55;
  near.pts.position.z = 4;
  g.add(cloth.mesh, flakes.pts, near.pts);
  s.scene.add(g);
  const me = s.actors.get('klein')!;
  const last = s.actors.get('wren')!;
  const teal = s.actors.get('teal')!;
  let loose = 0;
  let gone = 0;
  let wind = 1;
  let slide = 0;
  let pace = 1;
  const mouth = V(0, 0.62, 0.35);
  s.ticks.add((dt, t) => {
    const hold = d.gripped;
    slide = damp(slide, hold || !useUi.getState().grip ? 0 : 0.75, 2.2, dt);
    wind = damp(wind, hold ? 1 : 1.7, 3, dt);
    loose = damp(loose, gone, 3.2, dt);
    me.root.position.x = slide + Math.sin(t * 17) * 0.018 * wind;
    me.root.rotation.z = -0.1 * wind;
    last.root.position.x = 2.05 + slide * 1.3 + Math.sin(t * 2) * 0.08;
    mouth.x = me.root.position.x - 0.42;
    cloth.update(t, loose, mouth, slide);
    flakes.update(dt, t, wind);
    near.update(dt, t, wind * 1.5);
    for (const a of [me, teal, last]) {
      if (!a.cat) continue;
      a.cat.walkSpeed = 0.75;
      a.cat.walkAmount = hold ? 0.55 * pace : 0.1;
      a.cat.act.ears = 1;
      a.cat.act.shut = 0.12;
    }
  });
  let blow = true;
  void (async () => {
    while (blow && !d.dead) {
      sfx('storyWind', { gain: 0.55 * wind, pitch: 0.85 + Math.random() * 0.3 });
      await d.wait(1.5);
    }
  })();
  await d.fade(false);
  useUi.setState({ grip: 'Houd vast' });
  /** time only goes on while you hold */
  const held = (secs: number) =>
    new Promise<void>((done) => {
      let q = 0;
      let idle = 0;
      const f = (dt: number) => {
        idle += dt;
        if (d.gripped || (idle > 14 && !useUi.getState().gripped)) q += dt;
        if (q >= secs) {
          s.ticks.delete(f);
          done();
        }
      };
      s.ticks.add(f);
    });
  const voice = async (raw: string, secs: number) => {
    void d.speak(raw, secs);
    await held(secs);
  };
  await held(1);
  s.look({ at: [0.25, 0.3, 0], w: 3.9, h: 4.9, pitch: 0.09 }, false, 0.35);
  await voice(l[0], 1.9);
  await voice(l[1], 1.5);
  await voice(l[2], 1.3);
  sfx('storyTap');
  void d.wait(0.26).then(() => sfx('storyTap'));
  void d.wait(0.52).then(() => sfx('storyTap'));
  await voice(l[3], 1.5);
  await voice(l[4], 1.1);
  d.hush();
  // a wall of snow. When it is past, the quilt flaps
  useUi.setState({ white: 0.92 });
  s.bump(0.35);
  haptic('slam');
  sfx('storyWind', { gain: 1.1, pitch: 0.6 });
  await held(0.9);
  last.root.visible = false;
  gone = 1;
  await held(0.7);
  useUi.setState({ white: 0 });
  await held(1.7);
  pace = 0;
  s.look({ at: [0.9, 0.35, 0], w: 4.2, h: 5.2, pitch: 0.08 }, false, 1.1);
  me.look(V(4, 0.7, 1));
  await held(0.8);
  await voice(l[5], 1.9);
  d.hush();
  haptic('light');
  await held(0.5);
  blow = false;
  useUi.setState({ grip: null, white: 1 });
  sfx('whoosh');
  await d.wait(0.9);
  s.scene.remove(g);
  s.scene.fog = fog;
  s.place.group.visible = true;
}

/** and then the dream, which he made himself */
export async function beginning(d: Director, s: Diorama, l: string[]) {
  await storm(d, s, l);
  garden.front = 9999;
  d.scene({ set: 'eilanden', show: ['begin'], cast: [['dudley', -0.2, 0, 0.5, 0.35, 'sleep']], view: { at: [0.1, 1.5, 0], w: 4.4, h: 5.6, pitch: 0.1 } });
  d.home = null;
  const cat = s.actors.get('dudley')!;
  const far = [halo('#fff3c8', 2.2, [5.6, 12.4, -34], 0), halo('#ffe09a', 9, [5.6, 12.4, -34.5], 0)];
  far.forEach((h) => ((h.material.depthTest = false), (h.renderOrder = 2)));
  s.scene.add(...far);
  const flash = async (k = 1) => {
    sfx('glint', { gain: 0.45 * k, pitch: 0.8 });
    await tween(s, 0.45, (q) => far.forEach((h, i) => (h.material.opacity = Math.sin(q * Math.PI) * k * (i ? 0.55 : 1))));
  };
  const twice = async (k = 1) => {
    await flash(k);
    await d.wait(0.12);
    await flash(k);
  };
  await d.wait(0.5);
  useUi.setState({ white: 0 });
  await d.wait(0.9);
  // he starts up; and then he sees where he is
  haptic('medium');
  sfx('meow', { gain: 0.3, pitch: 1.3 });
  cat.pose('sit', 0.14);
  if (cat.cat) cat.cat.act.ears = 1;
  await d.wait(1.3);
  if (cat.cat) cat.cat.act.ears = 0;
  audio.setTheme('hub');
  await d.speak(l[6], long(l[6]));
  s.look({ at: [0.9, 2.9, 0], w: 7.4, h: 9.4, pitch: 0.12 }, false, 0.7);
  cat.look(V(4, 4, 5));
  void d.wait(0.5).then(() => cat.cat?.play('happy'));
  await d.speak(l[7], long(l[7]) + 0.4);
  d.hush();
  await d.wait(0.5);
  await twice(0.6);
  await d.wait(0.8);
  cat.look(V(5, 7, -14));
  audio.setTheme(null);
  await twice();
  // it goes out, from the edge of the world up to his paws
  sfx('storyWind', { gain: 0.5, pitch: 0.7 });
  haptic('medium');
  await tween(s, 1.9, (k) => (garden.front = 9 - clamp(k, 0, 1) * 19));
  await d.wait(0.5);
  s.look({ at: [0.5, 2.3, 0], w: 5.6, h: 7.2, pitch: 0.06 }, false, 0.9);
  await twice();
  await d.speak(l[8], long(l[8]) + 0.9);
  d.hush();
  await twice();
  useUi.setState({ card: 'Als eerste thuis' });
  sfx('chime', { gain: 0.5, pitch: 0.5 });
  await d.wait(3.4);
  useUi.setState({ card: null });
}
