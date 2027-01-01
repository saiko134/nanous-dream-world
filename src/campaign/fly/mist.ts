/** Mission 5: mist everywhere, and one lamp that pushes it aside. */
import * as THREE from 'three';
import { haptic, sfx } from '../../core/feedback';
import { clamp, damp, mulberry32 } from '../../core/util';
import { tween } from '../diorama';
import type { Play } from '../director';
import { halo } from '../kit';
import { until } from '../plans/walk';
import { arc, cheer, useArcade } from '../run/arcade';
import { thing } from '../sets';
import { FRONT, haring, Pilot, starShape } from './air';

const NX = 30;
const NY = 56;
/** the picture is this large in the world, and a bit */
const W = 8.4;
const H = 15.68;
const CELL = W / NX;

class Mist {
  a = new Float32Array(NX * NY).fill(1);
  private bytes = new Uint8Array(NX * NY);
  private tex = new THREE.DataTexture(this.bytes, NX, NY, THREE.RedFormat);
  private m: THREE.ShaderMaterial;
  mesh: THREE.Mesh;
  private rest = 0;
  far = 0;
  constructor() {
    this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter;
    this.m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { map: { value: this.tex }, t: { value: 0 }, far: { value: 0 }, off: { value: 0 }, lamp: { value: new THREE.Vector2() }, dark: { value: 0 } },
      vertexShader: 'varying vec2 v; varying vec2 w; void main(){ v = uv; w = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 v; varying vec2 w; uniform sampler2D map; uniform float t, far, off, dark; uniform vec2 lamp;
        float h(vec2 a){ return fract(sin(dot(a, vec2(12.9898, 78.233))) * 43758.5453); }
        float n(vec2 a){ vec2 i = floor(a), f = fract(a); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        float fbm(vec2 p){ return n(p) * 0.5 + n(p * 2.1 + 3.1) * 0.28 + n(p * 4.3 + 7.7) * 0.15 + n(p * 8.9) * 0.07; }
        void main(){
          vec2 q = vec2(w.x, w.y + far);
          float curl = fbm(q * 0.55 + vec2(t * 0.06, -t * 0.03));
          vec2 bend = (vec2(fbm(q * 0.9 + t * 0.1), fbm(q * 0.9 + 9.0 - t * 0.08)) - 0.5) * 0.09;
          float d = texture2D(map, v + vec2(0.0, off) + bend).r;
          float a = smoothstep(0.16, 0.86, d * (0.62 + curl * 0.95));
          float near = exp(-dot(w - lamp, w - lamp) * 0.085);
          vec3 cold = mix(vec3(0.44, 0.5, 0.74), vec3(0.9, 0.92, 1.0), smoothstep(0.25, 0.75, curl));
          cold = mix(cold, vec3(0.3, 0.32, 0.56) * (0.6 + curl), dark);
          // the edge of the hole catches the light
          float edge = smoothstep(0.05, 0.4, a) * (1.0 - smoothstep(0.4, 0.95, a));
          vec3 c = cold + vec3(1.0, 0.66, 0.3) * (near * 0.34 + edge * near * 0.9);
          gl_FragColor = vec4(c, a * 0.97);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H), this.m);
    this.mesh.position.z = 0.9;
    this.mesh.renderOrder = 5;
  }
  /** the lamp on the nose burns a way through */
  shine(x: number, y: number, dt: number, k: number) {
    for (let j = 0; j < NY; j++) {
      const cy = (j + 0.5) * CELL - H / 2 - y;
      if (cy < -1.5 || cy > 6) continue;
      for (let i = 0; i < NX; i++) {
        const dx = Math.abs((i + 0.5) * CELL - W / 2 - x);
        const wide = cy < 0 ? 1.5 : 1.45 + cy * 0.36;
        if (dx > wide) continue;
        const s = (1 - dx / wide) * (cy > 0 ? 1 - cy / 6.4 : 1);
        this.a[j * NX + i] = Math.max(0, this.a[j * NX + i] - dt * k * s * 6);
      }
    }
  }
  at(x: number, y: number) {
    const i = Math.floor((x + W / 2) / CELL);
    const j = Math.floor((y + H / 2) / CELL);
    return i < 0 || j < 0 || i >= NX || j >= NY ? 1 : this.a[j * NX + i];
  }
  step(dt: number, t: number, go: number, back: number, lamp: THREE.Vector2, dark: number) {
    this.far += go;
    this.rest += go;
    while (this.rest >= CELL) {
      this.rest -= CELL;
      this.a.copyWithin(0, NX);
      this.a.fill(1, NX * (NY - 1));
    }
    for (let i = 0; i < this.a.length; i++) {
      if (this.a[i] < 1) this.a[i] = Math.min(1, this.a[i] + dt * back);
      this.bytes[i] = this.a[i] * 255;
    }
    this.tex.needsUpdate = true;
    const u = this.m.uniforms;
    u.t.value = t;
    u.far.value = this.far;
    u.off.value = this.rest / H;
    u.lamp.value.set(lamp.x, lamp.y + 1.6);
    u.dark.value = damp(u.dark.value, dark, 2, dt);
  }
}

/** behind the mist is the blue of the patch, with white stitches in it */
function patch() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1b2c78';
  g.fillRect(0, 0, 512, 512);
  const rnd = mulberry32(4);
  for (let i = 0; i < 26; i++) {
    const x = rnd() * 512, y = rnd() * 512, r = 60 + rnd() * 110;
    for (const [ox, oy] of [[0, 0], [0, 512], [0, -512], [512, 0], [-512, 0]]) {
      const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      q.addColorStop(0, ['rgba(70,110,220,.34)', 'rgba(110,70,200,.3)', 'rgba(14,20,70,.4)'][i % 3]);
      q.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = q;
      g.fillRect(0, 0, 512, 512);
    }
  }
  g.strokeStyle = 'rgba(240,244,255,.62)';
  g.lineWidth = 4;
  g.lineCap = 'round';
  g.setLineDash([17, 15]);
  for (const k of [64, 320]) {
    g.beginPath();
    g.moveTo(k, 0);
    g.lineTo(k, 512);
    g.moveTo(0, k);
    g.lineTo(512, k);
    g.stroke();
  }
  g.setLineDash([]);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.6})`;
    g.beginPath();
    g.arc(rnd() * 512, rnd() * 512, 0.8 + rnd() * 2.2, 0, 7);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 3);
  return new THREE.Mesh(new THREE.PlaneGeometry(14, 21), new THREE.MeshBasicMaterial({ map: t, fog: false }));
}

/** his face, if it is one: two closed eyes and a mouth that says hush */
function hush() {
  const g = thing((b) => {
    for (const s of [1, -1]) {
      b.torus(0.62, 0.075, { x: 1.25 * s, y: 0.3, arc: Math.PI, rz: Math.PI, color: '#f4f2ff', finish: 'glow' });
      for (const k of [-0.5, 0, 0.5]) b.capsule(0.04, 0.2, { x: (1.25 + k) * s, y: -0.36 + Math.abs(k) * 0.4, rz: k * s * 0.9, color: '#f4f2ff', finish: 'glow' });
    }
    b.torus(0.2, 0.06, { y: -1, color: '#f4f2ff', finish: 'glow' });
  });
  return g;
}

export async function mist(p: Play) {
  const { d } = p;
  d.out();
  d.look(FRONT, true);
  const ship = haring('dudley', p);
  const pilot = new Pilot(p, ship.g, { x: 2.7, y: [-4.6, 1.4] });
  const fog = new Mist();
  const blue = patch();
  blue.position.z = -3;
  d.scene.add(fog.mesh, blue);
  const beam = halo('#ffd48a', 7.5, [0, 3, -0.4], 0.55);
  beam.scale.set(4.6, 9, 1);
  ship.g.add(beam);
  const rnd = mulberry32(21);
  const geo = starShape(0.34);
  const mat = new THREE.MeshBasicMaterial({ color: '#fff0b8', toneMapped: false });
  // the white stitches of the blue patch: they only glimmer until you shine on them
  const N = 24;
  const stars = Array.from({ length: N }, (_, i) => {
    const m = new THREE.Mesh(geo, mat);
    const glim = halo('#fff4c8', 1.5, [0, 0, 0.9], 0.7);
    m.add(glim);
    d.scene.add(m);
    return { m, glim, x: Math.sin(i * 1.9 + Math.floor(i / 8)) * 2.3, y: 8 + i * 4.3 + (i >= 8 ? 9 : 0) + (i >= 16 ? 9 : 0), got: false };
  });
  const big = [30, 75, 118].map((y, i) => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#ffcf45', emissive: '#ff9d1e', emissiveIntensity: 0.9, roughness: 0.3 }));
    m.scale.setScalar(2.4);
    m.add(halo('#ffdf7a', 2, [0, 0, 0.3], 0.7));
    d.scene.add(m);
    return { m, x: [2.4, -2.5, 2.3][i], y, got: false };
  });
  // dark lumps of sleep; you have to go round them
  const lumps = Array.from({ length: 15 }, (_, i) => {
    const m = thing((b) => {
      for (let k = 0; k < 7; k++) b.sphere(0.5 + rnd() * 0.24, { x: Math.cos(k * 0.9) * 0.55, y: Math.sin(k * 0.9) * 0.4, sz: 0.7, color: '#3c3f78', top: '#7c82bc', finish: 'fabric', seg: 13 });
      for (const s of [1, -1]) b.torus(0.13, 0.03, { x: 0.25 * s, y: 0.02, z: 0.56, arc: Math.PI, rz: Math.PI, color: '#dfe4ff', finish: 'glow' });
    });
    d.scene.add(m);
    return { m, x: (rnd() * 2 - 1) * 2.4, y: 16 + i * 7.3, hit: false };
  });
  const face = hush();
  face.visible = false;
  face.position.z = 1.3;
  d.scene.add(face);
  const LONG = 8 + N * 4.3 + 24;
  const ACTS = [42, 84, LONG - 6];
  let act = 0;
  /** how much of him is still there, while he is there */
  let him = 0;
  let at = 0;
  let have = 0;
  let speed = 0;
  let begun = false;
  let warm = 0;
  let lull = 0;
  const marks = ACTS.map((y) => y / LONG);
  const road = () => arc({ road: { k: clamp(at / LONG, 0, 1), marks: marks.map((k, i) => ({ k, on: act > i && !(act === i + 1 && him > 0) })) } });
  arc({ ready: { title: 'Door de mist', text: 'Je lamp brandt een weg. Vang de lichtjes die in de mist glinsteren.', how: 'drag' }, stars: [false, false, false], score: 0 });
  road();
  const scr = (y: number) => y - at - 3.2;
  pilot.auto(() => {
    if (!begun) {
      begun = true;
      arc({ ready: null });
    }
    if (him > 0) return [face.position.x, -3.6];
    const near = lumps.find((l) => Math.abs(scr(l.y) - pilot.pos.y - 1.4) < 2 && Math.abs(l.x - pilot.pos.x) < 1.5);
    const s = [...big, ...stars].filter((q) => !q.got && scr(q.y) > pilot.pos.y - 0.4).sort((a, b) => a.y - b.y)[0];
    if (near) return [near.x > 0 ? near.x - 1.9 : near.x + 1.9, -3.2];
    return [s?.x ?? 0, -3.2];
  });
  await until(p, (dt, t) => {
    ship.prop.rotation.y += dt * 24;
    if (!begun && pilot.want.distanceTo(new THREE.Vector2(0, -3.2)) > 0.15) {
      begun = true;
      arc({ ready: null });
      sfx('homeLampOn');
    }
    const thick = Math.max(fog.at(pilot.pos.x, pilot.pos.y + 0.8), fog.at(pilot.pos.x, pilot.pos.y + 1.6));
    speed = damp(speed, !begun || him > 0 ? 0 : (pilot.dizzy > 0 ? 1.4 : 4.3) * (1 - thick * 0.55), 3, dt);
    at += speed * dt;
    fog.shine(pilot.pos.x, pilot.pos.y, dt, pilot.dizzy > 0 ? 0.25 : p.help ? 1.6 : 1);
    fog.step(dt, t, speed * dt, him > 0 ? 0.3 : 0.085, pilot.pos, him > 0 ? 0.6 : 0);
    (beam.material as THREE.SpriteMaterial).opacity = (pilot.dizzy > 0 ? 0.2 : 0.62) + Math.sin(t * 9) * 0.03;
    (blue.material as THREE.MeshBasicMaterial).map!.offset.y = at * 0.11;
    for (const [i, s] of stars.entries()) {
      const y = scr(s.y);
      s.m.visible = !s.got && y < 8 && y > -8;
      if (!s.m.visible) continue;
      s.m.position.set(s.x, y + Math.sin(t * 2 + i) * 0.1, 0.1);
      s.m.rotation.y = Math.sin(t * 2 + i) * 0.7;
      (s.glim.material as THREE.SpriteMaterial).opacity = 0.25 + Math.max(0, Math.sin(t * 3.4 + i * 1.7)) * 0.7;
      if (Math.hypot(s.x - pilot.pos.x, y - pilot.pos.y) < 1.1) {
        s.got = true;
        have++;
        arc({ score: have });
        sfx('storyNote', { pitch: 392 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][(have - 1) % 8] / 12), gain: 0.7 });
        haptic('light');
        d.fx.burst('star', new THREE.Vector3(s.x, y, 1.2), { n: 12, colors: ['#ffffff', '#ffe7a0', '#a9c4ff'], speed: 2.8, size: 0.3, life: 0.7 });
      }
    }
    for (const [i, s] of big.entries()) {
      const y = scr(s.y);
      s.m.visible = !s.got && y < 8 && y > -8;
      s.m.position.set(s.x, y, 0.2);
      s.m.rotation.y = Math.sin(t * 1.6 + i) * 0.6;
      if (s.m.visible && Math.hypot(s.x - pilot.pos.x, y - pilot.pos.y) < 1.25) {
        s.got = true;
        arc({ stars: big.map((q) => q.got) });
        sfx('djBigStar');
        haptic('success');
        cheer('Grote ster!', 0.5, 0.4, true);
        d.fx.burst('star', new THREE.Vector3(s.x, y, 1.2), { n: 26, colors: ['#ffd23c', '#ffffff'], speed: 4.4, size: 0.4, life: 1 });
      }
    }
    for (const l of lumps) {
      const y = scr(l.y);
      l.m.visible = y < 8.5 && y > -8.5;
      if (!l.m.visible) continue;
      l.m.position.set(l.x + Math.sin(t * 0.7 + l.y) * 0.35, y, 0);
      l.m.rotation.z = Math.sin(t * 0.9 + l.y) * 0.16;
      if (!l.hit && Math.hypot(l.m.position.x - pilot.pos.x, y - pilot.pos.y) < 1.2 && pilot.hit()) {
        l.hit = true;
        cheer('Gaaap…', 0.5, 0.56);
        p.oops();
      }
    }
    // he comes, and he only wants you to lie down again
    if (him <= 0 && act < 3 && at > ACTS[act]) {
      act++;
      him = 1;
      warm = 0;
      face.visible = true;
      face.position.x = 0;
      sfx('storyWind', { gain: 0.6 });
      haptic('medium');
      p.next();
      arc({ teach: 'Houd je licht op hem!' });
    }
    if (him > 0) {
      const wide = [1.1, 1.7, 2.2][act - 1];
      face.position.x = Math.sin(t * [0.7, 0.9, 1.15][act - 1]) * wide;
      face.position.y = damp(face.position.y, 2.1, 2.4, dt) + Math.sin(t * 1.1) * 0.006;
      const lit = Math.abs(face.position.x - pilot.pos.x) < 1.05 && pilot.dizzy <= 0;
      him = clamp(him + dt * (lit ? (p.help ? -0.42 : -0.24) : 0.05), 0, 1);
      if (lit) {
        warm += dt;
        if (warm > 0.16) {
          warm = 0;
          sfx('coinTick', { gain: 0.25, pitch: 1.6 - him * 0.8 });
          d.fx.burst('dot', new THREE.Vector3(face.position.x + (Math.random() - 0.5) * 3, face.position.y + (Math.random() - 0.5) * 2, 1.6), { n: 2, color: '#ffe2a0', speed: 1.4, size: 0.3, life: 0.6, up: 0.8 });
        }
      }
      lull += dt;
      if (lull > 2.4) {
        lull = 0;
        cheer(['slaap maar…', 'het is al laat…', 'morgen weer…', 'laat maar…'][Math.floor(rnd() * 4)], 0.3 + rnd() * 0.4, 0.2 + rnd() * 0.1);
      }
      const s = 0.72 + him * 0.5;
      face.scale.set(s, s * (0.9 + him * 0.1), s);
      face.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (m) {
          m.transparent = true;
          m.opacity = Math.min(1, him * 1.6);
        }
      });
      if (him <= 0) {
        face.visible = false;
        face.position.y = 9;
        arc({ teach: null });
        fog.a.fill(0);
        p.next();
        sfx('chime');
        sfx('djWhee', { gain: 0.4 });
        haptic('success');
        d.bump(0.2);
        cheer(['Weg mist!', 'Nog niet slapen!', 'Ik zie een licht!'][act - 1], 0.5, 0.36, true);
        d.fx.burst('star', new THREE.Vector3(0, 2, 1.4), { n: 34, colors: ['#ffffff', '#ffe7a0', '#a9c4ff'], speed: 6, size: 0.4, life: 1.1 });
      }
    } else face.position.y = 8;
    road();
    return at >= LONG && act === 3 && him <= 0;
  });
  const got = big.filter((q) => q.got).length;
  sfx('levelComplete');
  for (let i = 0; i < got; i++) sfx('streakStar', { delay: 0.25 + i * 0.28, pitch: 1 + i * 0.12 });
  arc({ result: { stars: got, of: 3, text: `${have} lichtjes uit de mist` }, road: null, score: null, stars: [] });
  pilot.out = true;
  const off = p.tick((dt, t) => fog.step(dt, t, dt * 5, 0, pilot.pos, 0));
  fog.a.fill(0);
  await tween(d, 2.5, (k) => ship.g.position.setY(pilot.pos.y + k * k * 11));
  off();
  for (const q of [...stars, ...big, ...lumps]) d.scene.remove(q.m);
  d.scene.remove(ship.g, fog.mesh, face, blue);
  arc({ ...useArcade.getInitialState() });
}
