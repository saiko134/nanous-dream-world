/**
 * The great clock, close by: Big Ben with its cat ears above the lights of
 * London, wheels of brass turning on both sides, and Dudley keeping it company.
 *
 * `set` moves the light over its face; `strike` swings the bell. Rings of
 * sound, sparks and the stars live inside the graphics chip or in one batch
 * each, so a phone has little to work out for every picture.
 */
import * as THREE from 'three';
import { Cat, type CatLook } from '../cat/CatRig';
import { power } from '../core/power';
import { clamp, damp, mulberry32, prefersReducedMotion } from '../core/util';
import { ModelBuilder, disposeObject } from '../three/builder';
import { cogShape } from '../three/cog';
import { tint } from '../games/dreamrooms/items/kit';
import { useEnv } from '../three/env';
import { dreamyLights } from '../three/stage';
import { BELL_Y, BRASS, HALF, TOP_Y, buildTower } from './benTower';
import { skyline } from './londonStage';

const TAU = Math.PI * 2;
const GOLD = '#f5a80a';
/** the camera stands this far from the face of the clock */
const FAR = 15;
const FOV = 26;

const SKY = /* glsl */ `
  uniform float uTime, uAspect, uFlash, uDawn; uniform vec2 uFace; varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  void main(){
    vec2 q = vec2(vUv.x * uAspect, vUv.y);
    vec3 c = mix(vec3(0.93, 0.42, 0.55), vec3(0.43, 0.17, 0.62), smoothstep(0.42, 0.66, vUv.y));
    c = mix(c, vec3(0.15, 0.08, 0.42), smoothstep(0.58, 0.86, vUv.y));
    c = mix(c, vec3(0.06, 0.04, 0.22), smoothstep(0.80, 1.05, vUv.y));
    // stars
    for (int i = 0; i < 2; i++) {
      float many = i == 0 ? 17.0 : 31.0;
      vec2 g = q * many, cell = floor(g);
      float h = hash(cell + float(i) * 9.0);
      vec2 s = fract(g) - 0.5 - (vec2(hash(cell + 7.0), hash(cell + 3.0)) - 0.5) * 0.5;
      float size = 0.05 + 0.09 * hash(cell + 11.0);
      c += vec3(1.0, 0.94, 0.86) * step(0.70, h) * smoothstep(0.55, 0.80, vUv.y) * (smoothstep(size, 0.0, length(s)) + 0.3 * smoothstep(size * 2.2, 0.0, length(s))) * (0.55 + 0.45 * sin(uTime * (0.9 + h) + h * 60.0));
    }
    // the light of the clock, with slow rays; at a strike it fills the sky
    vec2 d = (vUv - uFace) * vec2(uAspect, 1.0);
    float r = length(d), a = atan(d.y, d.x);
    float ray = pow(0.5 + 0.5 * sin(a * 12.0 + uTime * 0.16), 3.0) + 0.6 * pow(0.5 + 0.5 * sin(a * 19.0 - uTime * 0.11), 4.0);
    c += vec3(1.0, 0.62, 0.28) * ((0.30 + 0.35 * uDawn + 0.9 * uFlash) * exp(-r * 5.4) + (0.16 + 0.2 * uDawn + 0.7 * uFlash) * ray * exp(-r * 3.1));
    gl_FragColor = vec4(min(c, vec3(1.0)), 1.0);
  }`;

/** rings of sound that run away from the bell, all in one flat quad */
const RINGS = /* glsl */ `
  uniform float uAge[4]; uniform float uGain; varying vec2 vP;
  void main(){
    float r = length(vP), k = 0.0;
    for (int i = 0; i < 4; i++) {
      float at = uAge[i] * 3.6;
      float w = 0.05 + uAge[i] * 0.09;
      float fade = clamp(1.0 - uAge[i] / 1.7, 0.0, 1.0);
      k += smoothstep(w, 0.0, abs(r - at)) * fade * fade;
    }
    gl_FragColor = vec4(mix(vec3(1.0, 0.80, 0.42), vec3(1.0, 0.62, 0.86), clamp(r / 4.5, 0.0, 1.0)), k * uGain);
  }`;

/** little lights: sparks out of the clock, and dust in the air */
class Sparks {
  pts: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private born: THREE.BufferAttribute;
  private from: THREE.BufferAttribute;
  private way: THREE.BufferAttribute;
  private look: THREE.BufferAttribute;
  private next = 0;
  constructor(private n: number, private rnd: () => number) {
    const geo = new THREE.BufferGeometry();
    const attr = (name: string, size: number) => {
      const a = new THREE.BufferAttribute(new Float32Array(n * size), size);
      a.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute(name, a);
      return a;
    };
    this.from = attr('position', 3);
    this.way = attr('aWay', 3);
    this.look = attr('aLook', 4);
    this.born = attr('aBorn', 1);
    (this.born.array as Float32Array).fill(-99);
    this.pts = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uPx: { value: 60 } },
        vertexShader: `
          attribute vec3 aWay; attribute vec4 aLook; attribute float aBorn; uniform float uTime, uPx; varying vec3 vC; varying float vA;
          void main(){
            float t = uTime - aBorn, u = t / aLook.w;
            vec3 p = position + aWay * (1.0 - exp(-t * 2.2)) / 2.2 + vec3(sin(t * 3.0 + aBorn * 7.0) * 0.06, -0.42 * t * t, 0.0);
            vC = aLook.rgb; vA = u < 0.0 || u > 1.0 ? 0.0 : (1.0 - u * u) * min(1.0, t * 14.0);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = vA <= 0.0 ? 0.0 : uPx * (0.2 + 0.18 * fract(aBorn * 91.7 + aLook.w * 7.0)) * (1.0 - 0.5 * u);
          }`,
        fragmentShader: `
          varying vec3 vC; varying float vA;
          void main(){
            vec2 p = gl_PointCoord - 0.5; float r = length(p);
            float a = smoothstep(0.26, 0.0, r) + 0.8 * max(0.0, 1.0 - abs(p.x) * abs(p.y) * 110.0) * smoothstep(0.5, 0.03, r);
            gl_FragColor = vec4(mix(vC, vec3(1.0), smoothstep(0.16, 0.0, r)), min(1.0, a) * vA);
          }`,
      }),
    );
    this.pts.frustumCulled = false;
    this.pts.renderOrder = 8;
  }
  /** n lights from one place: how fast, and how long they live */
  burst(at: THREE.Vector3, n: number, speed: number, life: number, colors: string[], now: number, ring = 0) {
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const k = this.next++ % this.n;
      const a = this.rnd() * TAU;
      const v = speed * (0.35 + 0.65 * Math.sqrt(this.rnd()));
      this.from.setXYZ(k, at.x + Math.cos(a) * ring, at.y + Math.sin(a) * ring, at.z);
      this.way.setXYZ(k, Math.cos(a) * v, Math.sin(a) * v + speed * 0.12, (this.rnd() - 0.3) * speed * 0.4);
      c.set(colors[i % colors.length]);
      this.look.setXYZW(k, c.r, c.g, c.b, life * (0.6 + 0.4 * this.rnd()));
      this.born.setX(k, now + this.rnd() * 0.06);
    }
    for (const x of [this.from, this.way, this.look, this.born]) x.needsUpdate = true;
  }
}

/** letters of sleep that rise from a clock that is still asleep */
function snores() {
  const make = () => {
    const c = document.createElement('canvas');
    c.width = c.height = 96;
    const g = c.getContext('2d')!;
    g.font = "800 82px 'Baloo 2', sans-serif";
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(40,20,90,.85)';
    g.lineWidth = 12;
    g.strokeText('z', 48, 44);
    g.fillStyle = '#efe6ff';
    g.fillText('z', 48, 44);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const map = make();
  const group = new THREE.Group();
  const list = [0, 1, 2].map((i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
    s.renderOrder = 7;
    group.add(s);
    return { s, ph: i / 3 };
  });
  return {
    group,
    update(t: number, k: number) {
      group.visible = k > 0.01;
      for (const { s, ph } of list) {
        const u = (t * 0.22 + ph) % 1;
        s.position.set(0.62 + u * 0.75 + Math.sin(u * 7 + ph * 9) * 0.1, 0.55 + u * 1.5, HALF + 0.6);
        s.scale.setScalar(0.16 + u * 0.34);
        s.material.opacity = Math.sin(u * Math.PI) * 0.95 * k;
      }
    },
    dispose: () => map.dispose(),
  };
}

export interface BigBen {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  cat: Cat;
  /** where the light should be: 0 to 12. `jump` puts it there without a trip */
  set(at: number, awake: boolean, jump?: boolean): void;
  /** one stroke of the bell */
  strike(big?: boolean): void;
  /** new cogs have come in: sparks fly and the wheels run for a moment */
  spin(n: number): void;
  /** shows the whole tower, or its face */
  wide(on: boolean): void;
  /** where the light is right now */
  now(): number;
  resize(w: number, h: number): void;
  /** this much of the picture is free, in parts of its height: between the title and the page below */
  free(top: number, bottom: number): void;
  update(dt: number, t: number): void;
  /** what is under this place of the screen (−1 to 1) */
  hit(x: number, y: number): 'cat' | 'bell' | 'face' | 'cog' | null;
  dispose(): void;
}

export function bigBen(look: CatLook): BigBen {
  const scene = new THREE.Scene();
  useEnv(scene, 0.5);
  const rnd = mulberry32(1859);
  const eco = power.eco;
  const still = prefersReducedMotion();

  const lights = dreamyLights({ area: 4, shadowSize: 1024 });
  lights.hemi.color.set('#e8dcff');
  lights.hemi.groundColor.set('#ff9a6a');
  lights.hemi.intensity = 0.86;
  lights.key.color.set('#ffe3bd');
  lights.key.position.set(5, 7, 11);
  lights.key.intensity = 1.5;
  lights.fill.color.set('#a98bff');
  lights.fill.intensity = 0.75;
  lights.rim.color.set('#ff9ed2');
  lights.rim.intensity = 2.6;
  scene.add(lights.group);

  /* the sky */
  const skyMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: { uTime: { value: 0 }, uAspect: { value: 0.5 }, uFlash: { value: 0 }, uDawn: { value: 0 }, uFace: { value: new THREE.Vector2(0.5, 0.7) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }',
    fragmentShader: SKY,
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skyMat);
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);

  /* London, far below */
  const cityMap = skyline(false);
  const cityMat = new THREE.MeshBasicMaterial({ map: cityMap, transparent: true, depthWrite: false, toneMapped: false });
  const city = [-1, 0, 1].map((i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(34, 11.6), cityMat);
    m.position.set(i * 33.6 + 4.2, -5.6, -16);
    m.renderOrder = -5;
    scene.add(m);
    return m;
  });

  /* the tower itself */
  const tower = buildTower({ shaft: 9, sides: 1, foot: false, face: eco ? 512 : 800 });
  scene.add(tower.group);
  tower.shine(1);
  // a warm light where the bell hangs
  const inside = new THREE.PointLight('#ffb45a', 9, 5, 1.6);
  inside.position.set(0, BELL_Y - 0.4, 1.7);
  scene.add(inside);

  /* wheels of brass that grip into each other, half behind the tower */
  const wheels: { m: THREE.Group; speed: number }[] = [];
  const wheel = (x: number, y: number, z: number, R: number, teeth: number, turn: number, tone: string, o: { spokes?: number; from?: number } = {}) => {
    const b = new ModelBuilder(true);
    b.shape(cogShape(R, { teeth, tooth: 0.32 / R / teeth * 5, spokes: o.spokes ?? 5, hole: 0.17 }), 0.16, { color: tone, top: tint(tone, 0.12), finish: tone === GOLD ? 'metal' : 'gloss', bevel: 0.025, curveSeg: 10 });
    b.torus(R * 0.66, 0.03, { z: 0.1, color: '#ffe9b0', finish: 'metal', seg: 40 });
    b.cyl(R * 0.2, R * 0.2, 0.3, { rx: Math.PI / 2, color: '#8a5a34', finish: 'satin', seg: 20 });
    b.sphere(R * 0.14, { z: 0.16, color: '#ff8fb8', finish: 'gloss', seg: 16 });
    const m = b.build('wheel');
    m.traverse((c) => ((c as THREE.Mesh).castShadow = false));
    m.position.set(x, y, z);
    m.rotation.z = o.from ?? 0;
    scene.add(m);
    wheels.push({ m, speed: turn / teeth });
  };
  wheel(-2.0, 0.95, -0.7, 0.98, 18, 1, GOLD);
  wheel(-2.16, -0.74, -0.75, 0.74, 14, -1, '#ef7f45', { from: 0.12 });
  wheel(-1.86, 2.32, -0.95, 0.46, 9, -1, '#a56cf2', { spokes: 4, from: 0.1 });
  wheel(2.08, 0.62, -0.7, 0.86, 16, -1, '#ef7f45', { from: 0.06 });
  wheel(1.94, 2.14, -0.8, 0.68, 13, 1, GOLD);
  wheel(2.2, -0.82, -0.8, 0.6, 11, 1, '#a56cf2', { spokes: 4 });
  // and a row further out, for who has the room to see it
  wheel(-3.62, 0.5, -1.2, 0.86, 16, -1, '#a56cf2');
  wheel(-3.5, 2.2, -1.3, 0.84, 16, 1, '#ef7f45');
  wheel(3.55, 1.3, -1.2, 0.84, 16, 1, GOLD);
  wheel(3.5, -0.34, -1.3, 0.78, 15, -1, '#ef7f45');

  /* Dudley, on a little balcony next to the clock */
  const deck = new ModelBuilder(true);
  deck.shape(cogShape(0.62, { teeth: 14, tooth: 0.12, hole: 0 }), 0.12, { rx: Math.PI / 2, color: '#c9761c', top: GOLD, finish: 'metal', bevel: 0.02 });
  deck.cyl(0.46, 0.46, 0.06, { y: 0.09, color: '#7a4fd0', top: '#b48cff', finish: 'fabric', seg: 30 });
  deck.tube([new THREE.Vector3(-0.1, -0.06, 0), new THREE.Vector3(-0.35, -0.5, -0.2), new THREE.Vector3(-0.75, -0.72, -0.5)], 0.055, { color: BRASS, finish: 'metal', seg: 14 });
  const balcony = deck.build('balcony');
  balcony.position.set(1.52, -1.2, HALF + 0.55);
  scene.add(balcony);
  const cat = new Cat(look, { lod: 'high' });
  cat.setPose('sit', 0);
  cat.update(0.02);
  cat.root.scale.setScalar(0.4);
  cat.root.position.copy(balcony.position).add(new THREE.Vector3(0, 0.12, 0.02));
  cat.root.rotation.y = -0.3;
  scene.add(cat.root);

  /* rings of sound, sparks and the breath of a sleeper */
  const ringMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uAge: { value: [9, 9, 9, 9] }, uGain: { value: 0.75 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: RINGS,
  });
  const ages = ringMat.uniforms.uAge.value as number[];
  const rings = new THREE.Mesh(new THREE.PlaneGeometry(13, 13), ringMat);
  rings.position.set(0, BELL_Y - 0.5, HALF + 0.3);
  rings.renderOrder = 6;
  scene.add(rings);
  const sparks = new Sparks(eco ? 220 : 420, rnd);
  scene.add(sparks.pts);
  const zzz = snores();
  scene.add(zzz.group);

  const camera = new THREE.PerspectiveCamera(FOV, 0.5, 0.1, 80);
  let at = 0;
  let goal = 0;
  let awake = false;
  let time = 0;
  let swing = 0;
  let sv = 0;
  let flash = 0;
  let haste = 0;
  let out = still ? 0 : 1;
  let wide = false;
  let nextRing = 0;
  let nextSpark = 1.5;
  let [W, H] = [390, 844];
  let [top, bottom] = [0.1, 0.5];
  const face = new THREE.Vector3(0, 0, HALF + 0.1);
  const hot = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  const spots = ([['cat', 1.52, -0.7, 0.55], ['bell', 0, BELL_Y - 0.5, 0.72], ['face', 0, 0, 1.1], ['cog', -2, 0.6, 1.25], ['cog', 2, 1.2, 1.25]] as const).map(([name, x, y, r]) => ({ name, s: new THREE.Sphere(new THREE.Vector3(x, y, name === 'cog' ? -0.6 : HALF), r) }));

  /** aims the camera: this part of the tower fills the free part of the picture */
  const aim = () => {
    const e = out * out * (3 - 2 * out);
    // from the bell to just under the clock, or everything up to the moon on top
    const low = THREE.MathUtils.lerp(-1.62, -3.4, e);
    const high = THREE.MathUtils.lerp(2.98, TOP_Y + 0.5, e);
    // (never wider than a narrow phone can show)
    const room = H * Math.max(0.12, bottom - top);
    const wideEnough = THREE.MathUtils.lerp(3.95, 4.4, e);
    const unit = Math.max((high - low) / room, wideEnough / W);
    const dist = (unit * H) / 2 / Math.tan((FOV / 2) * (Math.PI / 180)) + HALF;
    const mid = (low + high) / 2;
    // the middle of that part belongs in the middle of the free part
    const eye = mid + ((top + bottom) / 2 - 0.5) * H * unit;
    camera.position.set(Math.sin(time * 0.21) * 0.16 * (still ? 0 : 1), eye - 0.35 + Math.sin(time * 0.3) * 0.05 * (still ? 0 : 1), dist);
    camera.lookAt(0, eye, 0);
    camera.updateMatrixWorld();
    hot.copy(face).project(camera);
    skyMat.uniforms.uFace.value.set(hot.x * 0.5 + 0.5, hot.y * 0.5 + 0.5);
    sparks.pts.material.uniforms.uPx.value = (Math.min(2, window.devicePixelRatio || 1) / unit) * 1.0;
  };

  const api: BigBen = {
    scene,
    camera,
    cat,
    set(next, open, jump) {
      goal = next;
      awake = open;
      if (jump || still) at = goal;
      tower.show({ at, awake: awake && at >= 11.99 });
      tower.hands(at);
    },
    strike(big) {
      sv += (swing >= 0 ? 1 : -1) * (big ? 6.4 : 5);
      flash = big ? 1.15 : 0.8;
      ages[nextRing++ % 4] = 0;
      const y = new THREE.Vector3(0, BELL_Y - 0.5, HALF + 0.5);
      sparks.burst(y, eco ? 26 : 46, big ? 5.4 : 4.2, 1.5, ['#ffd35c', '#ff8fc4', '#fff3c4', '#8fd8ff'], time, 0.4);
      sparks.burst(face, eco ? 16 : 30, 3.4, 1.3, ['#ffdf8a', '#fff6d8', '#ffb347'], time, 1.05);
    },
    spin(n) {
      haste = Math.min(3, haste + 1.2 + n * 0.02);
      for (const x of [-1.9, 2]) sparks.burst(new THREE.Vector3(x, 0.8, 0.2), eco ? 8 : 16, 2.6, 1.0, ['#ffdf8a', '#ffb347'], time, 0.6);
    },
    wide(on) {
      wide = on;
    },
    now: () => at,
    resize(w, h) {
      [W, H] = [w, h];
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      skyMat.uniforms.uAspect.value = camera.aspect;
      aim();
    },
    free(a, b) {
      [top, bottom] = [a, b];
      aim();
    },
    update(dt, t) {
      time = t;
      out = damp(out, wide ? 1 : 0, wide ? 1.6 : 2.3, dt);
      aim();
      skyMat.uniforms.uTime.value = t;
      sparks.pts.material.uniforms.uTime.value = t;
      // the light creeps on; hands and glass go together
      if (Math.abs(at - goal) > 0.0008) {
        at = damp(at, goal, 1.9, dt);
        if (Math.abs(at - goal) <= 0.0008) at = goal;
        haste = Math.max(haste, Math.min(2.4, Math.abs(goal - at) * 6));
      }
      const up = awake && at >= 11.99;
      tower.hands(at);
      // painting the glass is the only thing that costs something here: sixteen times a second is plenty
      if (Math.floor(t * 16) !== Math.floor((t - dt) * 16)) tower.show({ at, awake: up });
      flash = Math.max(0, flash - dt * 0.85);
      skyMat.uniforms.uFlash.value = flash * flash;
      skyMat.uniforms.uDawn.value = damp(skyMat.uniforms.uDawn.value, at / 12, 2, dt);
      tower.shine(1 + flash * 0.5 + Math.sin(t * 1.7) * 0.02);
      inside.intensity = 8 + flash * 30;
      // the bell is a pendulum
      sv += (-swing * 17 - sv * 0.62) * dt;
      swing = clamp(swing + sv * dt, -0.74, 0.74);
      tower.bell.rotation.z = swing;
      for (let i = 0; i < 4; i++) ages[i] += dt;
      rings.visible = ages.some((a) => a < 1.7);
      // a tick, then rest: that is how a clock turns
      haste = Math.max(0, haste - dt * 0.7);
      const tick = Math.max(0, Math.sin((t % 1) * Math.PI * 2)) ** 3;
      for (const w of wheels) w.m.rotation.z += dt * (0.4 + tick * 2.2 + haste * 7) * w.speed;
      zzz.update(t, up || flash > 0.05 ? 0 : 1);
      if (t > nextSpark) {
        nextSpark = t + 0.5 + rnd() * 0.9;
        const a = -(at / 12) * TAU + Math.PI / 2;
        if (at > 0.02) sparks.burst(new THREE.Vector3(Math.cos(a) * 0.95, Math.sin(a) * 0.95, HALF + 0.2), 3, 0.9, 1.2, ['#fff3c4', '#ffcf66'], t);
      }
      cat.update(dt);
      city.forEach((m, i) => (m.position.x = (i - 1) * 33.6 + 4.2 + Math.sin(t * 0.05) * 0.4));
    },
    hit(x, y) {
      ray.setFromCamera(new THREE.Vector2(x, y), camera);
      for (const { name, s } of spots) if (ray.ray.intersectsSphere(s)) return name;
      return null;
    },
    dispose() {
      cat.dispose();
      tower.dispose();
      zzz.dispose();
      cityMap.dispose();
      disposeObject(scene);
      lights.key.shadow.map?.dispose();
    },
  };
  return api;
}
