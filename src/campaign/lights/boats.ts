/** You are the light of the tower: a boat sails to the middle of your beam, so you steer her around the rocks. */
import * as THREE from 'three';
import { haptic, sfx } from '../../core/feedback';
import { clamp, damp } from '../../core/util';
import { bot } from '../bot';
import type { Play } from '../director';
import { MOODS, turn } from '../diorama';
import { boat, halo, rock, star3, tower } from '../kit';
import { arc, cheer, useArcade } from '../run/arcade';
import { thing } from '../sets';
import { until } from '../plans/walk';

interface Ship {
  n: string;
  c: string;
  /** where she comes out of the mist */
  x: number;
  /** how fast, and how quickly she turns */
  v: number;
  turn: number;
  size: number;
  /** where the sea pushes her */
  drift: number;
  say: string;
}
const FLEET: Ship[] = [
  { n: 'Marigold', c: '#e58a2b', x: -2.4, v: 2.3, turn: 2.2, size: 0.95, drift: 0, say: 'De Marigold!' },
  { n: 'Otis', c: '#4b8038', x: 2.8, v: 1.8, turn: 1.5, size: 1.12, drift: 0, say: 'De Otis, vol met vis!' },
  { n: 'Teal', c: '#1f857f', x: 0.4, v: 2.3, turn: 2, size: 0.95, drift: -0.75, say: 'De Teal. Links, links!' },
  { n: 'Dudley', c: '#6b4fb0', x: -3, v: 2.7, turn: 2.6, size: 0.9, drift: 0.3, say: 'De Dudley. Netjes.' },
  { n: 'Wren', c: '#c8527e', x: 3.2, v: 2.5, turn: 2.6, size: 0.66, drift: 0.85, say: 'En de kleinste: de Wren!' },
];
const ROCKS: [number, number, number][] = [[-1.9, -8.7, 0.8], [2.1, -8.9, 0.75], [-4.4, -4.9, 0.95], [0.4, -5, 0.8], [4.4, -4.8, 1], [-2.3, -1, 0.85], [2.4, -0.8, 0.75], [0.2, 2.7, 0.7], [-4.5, 2.3, 0.95], [4.4, 2.4, 0.9]];
const LAMP = new THREE.Vector3(0, 1.7, 8.4);
const FAR = -11.5;

export async function guide(p: Play) {
  const { d } = p;
  const world = new THREE.Group();
  d.scene.add(world);
  world.add(
    thing((b) => {
      // a large one with a few smaller ones against it, so you see from above that it is stone
      ROCKS.forEach(([x, z, r], i) => {
        rock(b, [x, -0.3, z], r * 0.96, i * 3 + 1, '#5a5068', '#9a8fa6', 0.9);
        rock(b, [x - r * 0.24, 0.25, z + r * 0.16], r * 0.62, i * 3 + 2, '#6c6078', '#c9bccb', 1);
        rock(b, [x + r * 0.42, 0.1, z - r * 0.3], r * 0.44, i * 3 + 4, '#62566e', '#b4a7ba', 1);
        b.sphere(r * 0.2, { x: x + r * 0.5, y: 0.5, z: z + r * 0.45, sy: 0.5, color: '#3f7a5c', top: '#7fbf8a', finish: 'fabric', seg: 10 });
      });
      tower(b, [0, 0.2, 9], 0.42);
    }),
  );
  // white water around every rock: that is where it goes wrong
  const foam = ROCKS.map(([x, z, r]) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(r * 1.02, r * 1.26, 36), new THREE.MeshBasicMaterial({ color: '#dff0ff', transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.06, z);
    world.add(m);
    return m;
  });
  const geo = new THREE.BufferGeometry();
  const beam = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: { uDir: { value: new THREE.Vector2() }, uWide: { value: 0.2 }, uFrom: { value: new THREE.Vector2(LAMP.x, LAMP.z) } },
      vertexShader: 'varying vec2 vAt; void main(){ vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader:
        'varying vec2 vAt; uniform vec2 uDir; uniform vec2 uFrom; uniform float uWide; void main(){ vec2 q = vAt - uFrom; float r = length(q); float k = 1.0 - acos(clamp(dot(q / max(r, 0.01), uDir), -1.0, 1.0)) / uWide; if (k < 0.0) discard; float e = smoothstep(0.0, 0.35, k) * 0.55 + smoothstep(0.55, 1.0, k) * 0.4; gl_FragColor = vec4(vec3(1.0, 0.86, 0.52) * e * (0.35 + 0.75 * exp(-r * 0.075)), 1.0); }',
    }),
  );
  beam.frustumCulled = false;
  beam.renderOrder = 4;
  world.add(beam);

  const starGeo = (r: number) => new THREE.ExtrudeGeometry(star3(r), { depth: r * 0.3, bevelEnabled: true, bevelSize: r * 0.16, bevelThickness: r * 0.16, bevelSegments: 2 });
  const gold = new THREE.MeshStandardMaterial({ color: '#ffe06a', emissive: '#ffb52e', emissiveIntensity: 0.9, roughness: 0.3 });
  const small = starGeo(0.17);
  const bits: { m: THREE.Mesh; x: number; z: number }[] = [];
  const big = ([[-3.3, -6.6], [3.4, -2.4], [-2.3, 1.3]] as const).map(([x, z]) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(starGeo(0.42), gold), halo('#ffe48a', 2.8, [0, 0, -0.2], 0.7));
    g.position.set(x, 0.75, z);
    world.add(g);
    return { g, on: false };
  });
  const sow = (i: number) => {
    for (const b of bits.splice(0)) world.remove(b.m);
    for (let k = 0; k < 9; k++) {
      const z = -9.5 + k * 1.5;
      const x = clamp(FLEET[i].x * (1 - k / 9) + Math.sin(k * 0.9 + i * 1.7) * 2.3, -3.6, 3.6);
      if (ROCKS.some(([a, c, r]) => Math.hypot(a - x, c - z) < r + 0.5)) continue;
      const m = new THREE.Mesh(small, gold);
      m.position.set(x, 0.5, z);
      world.add(m);
      bits.push({ m, x, z });
    }
  };

  let want = Math.PI;
  let now = Math.PI;
  let begun = false;
  let score = 0;
  let have = 0;
  const aim = (x: number, y: number) => {
    const g = d.ground(x, y);
    if (!g || g.z > LAMP.z - 0.6) return;
    let a = Math.atan2(g.x - LAMP.x, g.z - LAMP.z);
    if (a < 0) a += Math.PI * 2;
    want = clamp(a, Math.PI - 1.1, Math.PI + 1.1);
  };
  p.on({
    down: (x, y) => {
      if (!begun) {
        begun = true;
        arc({ ready: null });
        sfx('djGo');
      }
      aim(x, y);
    },
    move: aim,
  });
  const road = () => arc({ road: { k: have / 5, marks: [1, 2, 3, 4, 5].map((k) => ({ k: k / 5, on: have >= k })) }, score, stars: big.map((b) => b.on) });
  arc({ ready: { title: 'Jij bent het licht', text: 'Een boot vaart naar het midden van je straal. Loods ze om de rotsen heen.', how: 'drag' } });
  road();

  const say = (at: THREE.Vector3, t: string, large = false) => {
    const q = d.spot(at.clone().setY(1.6));
    cheer(t, q.x / d.size.w, clamp(q.y / d.size.h, 0.2, 0.8), large);
  };
  const ships = FLEET.map((f) => {
    const m = thing((b) => boat(b, [0, 0, 0], f.size, f.c, 0, { light: true }));
    m.visible = false;
    const glow = halo('#ffe2a0', 3, [0, 0.6, 0], 0);
    m.add(glow);
    world.add(m);
    return { ...f, m, glow, at: new THREE.Vector3(f.x, 0, FAR), vx: 0, vz: 0, lit: 0, out: false, home: false, ow: 0, seen: 0 };
  });
  /** the first two come alone, after that somebody is already waiting */
  const may = (i: number) => i === 0 || ships[i - 1].home || (i > 1 && ships[i - 1].at.z > -1.5);
  bot(() => {
    const o = ships.find((s) => s.out && !s.home);
    if (!o) return begun ? { do: 'wait' } : { do: 'tap', x: d.size.w / 2, y: d.size.h * 0.5 };
    const z = o.at.z;
    const x = (z < -7.9 ? 0.15 : z < -4.2 ? -1.9 : z < -0.2 ? 0.1 : z < 3.2 ? -1.8 : -0.4) - o.drift * 0.4;
    // the light has to stay on her
    const reach = (LAMP.z - z) * 0.15;
    return { do: 'hold', ...d.spot(new THREE.Vector3(clamp(x, o.at.x - reach, o.at.x + reach), 0, z)) };
  });
  await until(p, (dt, t) => {
    now = damp(now, want, 11, dt);
    const w = p.help ? 0.3 : 0.21;
    const u = (beam.material as THREE.ShaderMaterial).uniforms;
    u.uDir.value.set(Math.sin(now), Math.cos(now));
    u.uWide.value = w;
    const pos: number[] = [];
    for (let i = 0; i < 8; i++) {
      const a0 = now - w + (i / 8) * 2 * w;
      const a1 = a0 + w / 4;
      for (const [a, r] of [[a0, 0], [a0, 27], [a1, 27]]) pos.push(LAMP.x + Math.sin(a) * r, 0.5, LAMP.z + Math.cos(a) * r);
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    foam.forEach((m, i) => {
      m.scale.setScalar(1 + Math.sin(t * 1.8 + i * 2) * 0.05);
      (m.material as THREE.MeshBasicMaterial).opacity = 0.36 + Math.sin(t * 1.8 + i * 2) * 0.14;
    });
    for (const b of bits) b.m.rotation.y = t * 2 + b.z;
    big.forEach((b, i) => {
      b.g.rotation.y = Math.sin(t * 1.5 + i) * 0.6;
      b.g.position.y = 0.75 + Math.sin(t * 2 + i) * 0.08;
    });
    if (!begun) return false;
    ships.forEach((o, i) => {
      if (o.home || !may(i)) return;
      if (!o.out) {
        o.out = true;
        o.m.visible = true;
        sow(i);
        sfx('homeKnock', { gain: 0.3, pitch: 0.6 });
        say(new THREE.Vector3(o.x, 0, FAR + 1.5), o.n + '!', true);
      }
      o.ow = Math.max(0, o.ow - dt);
      let a = Math.atan2(o.at.x - LAMP.x, o.at.z - LAMP.z);
      if (a < 0) a += Math.PI * 2;
      const r = Math.hypot(o.at.x - LAMP.x, o.at.z - LAMP.z);
      const on = o.ow <= 0 && Math.abs(a - now) < w;
      o.lit = damp(o.lit, on ? 1 : 0, 7, dt);
      // she sails for a point in the middle of the light, a little closer to the tower
      const tx = LAMP.x + Math.sin(now) * (r - 1.7);
      const tz = LAMP.z + Math.cos(now) * (r - 1.7);
      const far = Math.hypot(tx - o.at.x, tz - o.at.z) || 1;
      const gx = on ? ((tx - o.at.x) / far) * o.v : o.drift;
      const gz = on ? ((tz - o.at.z) / far) * o.v : o.at.z > FAR + 0.3 ? -0.35 : 0;
      if (o.ow <= 0) {
        o.vx = damp(o.vx, gx + (on ? o.drift * 0.5 : 0), o.turn * 1.7, dt);
        o.vz = damp(o.vz, gz, o.turn * 1.7, dt);
      } else {
        o.vx *= Math.exp(-2.2 * dt);
        o.vz *= Math.exp(-2.2 * dt);
      }
      o.at.x = clamp(o.at.x + o.vx * dt, -4.1, 4.1);
      o.at.z += o.vz * dt;
      for (const [x, z, q] of ROCKS) {
        const dx = o.at.x - x;
        const dz = o.at.z - z;
        const gap = Math.hypot(dx, dz) || 0.01;
        const min = q + 0.34 * o.size;
        if (gap > min) continue;
        o.at.x = x + (dx / gap) * min;
        o.at.z = z + (dz / gap) * min;
        if (o.ow > 0) continue;
        o.ow = 0.8;
        o.vx = (dx / gap) * 3;
        o.vz = Math.min(-1.6, (dz / gap) * 3);
        sfx('warsHit', { gain: 0.5, pitch: 0.7 });
        sfx('homeSplash', { gain: 0.4 });
        haptic('medium');
        d.bump(0.2);
        d.fx.burst('bubble', o.at.clone().setY(0.5), { n: 14, color: '#e8f4ff', speed: 3, size: 0.26, life: 0.7, gravity: 6 });
        say(o.at, 'Krak!');
        p.oops();
      }
      for (const b of [...bits]) {
        if (Math.hypot(b.x - o.at.x, b.z - o.at.z) > 0.85) continue;
        bits.splice(bits.indexOf(b), 1);
        world.remove(b.m);
        score++;
        road();
        sfx('coinTick', { gain: 0.5, pitch: 1 + (score % 9) * 0.06 });
        d.fx.burst('dot', b.m.position, { n: 5, color: '#fff0a8', speed: 1.8, size: 0.24, life: 0.4 });
      }
      for (const b of big) {
        if (b.on || Math.hypot(b.g.position.x - o.at.x, b.g.position.z - o.at.z) > 0.95) continue;
        b.on = true;
        b.g.visible = false;
        road();
        sfx('djBigStar');
        haptic('success');
        say(b.g.position, 'Grote ster!', true);
        d.fx.burst('star', b.g.position, { n: 24, colors: ['#ffd23c', '#ffffff'], speed: 4, size: 0.36, life: 0.9 });
      }
      o.m.position.set(o.at.x, 0.02 + Math.sin(t * 2 + i) * 0.05, o.at.z);
      if (Math.hypot(o.vx, o.vz) > 0.4 && o.ow <= 0 && on) o.m.rotation.y += turn(o.m.rotation.y, Math.atan2(o.vx, o.vz) - Math.PI / 2) * Math.min(1, dt * 5);
      o.m.rotation.z = Math.sin(t * 1.6 + i) * 0.06 + (o.ow > 0 ? Math.sin(t * 30) * 0.16 * o.ow : 0);
      (o.glow.material as THREE.SpriteMaterial).opacity = o.lit * 0.5;
      if (on && Math.random() < dt * 9) d.fx.burst('bubble', o.at.clone().setY(0.15), { n: 1, color: '#dff0ff', speed: 0.5, size: 0.24, life: 0.9 });
      if (o.at.z > 5.3) {
        o.home = true;
        have++;
        score += 5;
        road();
        p.next();
        sfx('homeTask', { pitch: 0.9 + have * 0.06 });
        sfx('homeLampOn', { gain: 0.6 });
        haptic('success');
        say(o.at.clone().setZ(3), o.say, true);
        d.fx.burst('confetti', o.at.clone().setY(1.4), { n: 26, speed: 3.6, size: 0.24, life: 1.4, gravity: 4 });
        // moored beside the tower
        o.m.position.set(-3.6 + i * 1.8, 0, i === 2 ? 6 : 6.8);
        o.m.rotation.set(0, 0.4, 0);
        (o.glow.material as THREE.SpriteMaterial).opacity = 0.5;
      }
    });
    return have === 5;
  });
  const got = big.filter((b) => b.on).length;
  sfx('levelComplete');
  haptic('success');
  for (let i = 0; i < got; i++) sfx('streakStar', { delay: 0.25 + i * 0.28, pitch: 1 + i * 0.12 });
  arc({ result: { stars: got, of: 3, text: 'Vijf uit, vijf in' }, road: null, score: null, stars: [] });
  await p.wait(2.5);
  arc({ ...useArcade.getInitialState() });
  d.scene.remove(world);
}
export const bayLight = { ...MOODS.night, hemi: 2.3, keyK: 1.5, env: 0.3 };
