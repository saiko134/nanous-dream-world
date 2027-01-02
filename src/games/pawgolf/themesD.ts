/** Worlds 16 to 20: the coral reef, the castle, the Nile, the toy trains and the graveyard. */
import * as THREE from 'three';
import { lerp, mulberry32 } from '../../core/util';
import { TAU, V, along, dark, drift, fillAll, glow, halo, letters, mix, model, outline, pale, pool, shaded, specks, unlit } from './kit';
import { PI, catFace, shadedModel, sign, write, type B } from './props';
import type { Theme } from './theme';
import { palm } from './themesA';

/* ================= 16. the coral reef ================= */

const REEF = ['#ff5f8a', '#ff9a3d', '#b46bff', '#ffd23d', '#3fd8c8', '#ff7fc8'];
/** coral with arms and round ends */
function coral(b: B, x: number, y: number, z: number, s: number, col: string, seed: number, arms = 4, deep = 2) {
  const r = mulberry32(seed);
  const o = { color: dark(col, 0.18), top: pale(col, 0.3), finish: 'satin' as const };
  const arm = (px: number, py: number, pz: number, a: number, lean: number, long: number, w: number, deep: number) => {
    const [dx, dy, dz] = [Math.cos(a) * Math.sin(lean), Math.cos(lean), Math.sin(a) * Math.sin(lean)];
    const end = [px + dx * long, py + dy * long, pz + dz * long] as const;
    b.tube([V(px, py, pz), V((px + end[0]) / 2, (py + end[1]) / 2 + long * 0.06, (pz + end[2]) / 2), V(...end)], w, { ...o, seg: 2 });
    b.sphere(w * 1.25, { x: end[0], y: end[1], z: end[2], color: pale(col, 0.25), top: pale(col, 0.65), finish: 'satin', seg: 6 });
    if (deep) for (let i = 0; i < 2; i++) arm(end[0], end[1], end[2], a + (i ? 1 : -1) * (0.7 + r() * 0.7), lean * 0.7 + 0.25, long * 0.68, w * 0.74, deep - 1);
  };
  for (let i = 0; i < arms; i++) arm(x, y, z, (i / arms) * TAU + r(), 0.25 + r() * 0.4, 0.36 * s, 0.075 * s, deep);
}
function clownfish(col: string, stripe = '#ffffff') {
  const g = new THREE.Group();
  const tail = shadedModel((b) => { b.sphere(0.15, { x: -0.1, sx: 0.8, sz: 0.2, sy: 1.2, color: col, top: pale(col, 0.3), finish: 'gloss', seg: 12 }); });
  tail.position.x = -0.26;
  g.add(tail, shadedModel((b) => {
    b.sphere(0.27, { sx: 1.25, sz: 0.62, color: dark(col, 0.1), top: pale(col, 0.25), finish: 'gloss', seg: 20 });
    for (const [x, w] of [[0.1, 0.262], [-0.12, 0.255]]) b.torus(w * 0.93, 0.032, { x, ry: PI / 2, sx: 0.62, color: stripe, finish: 'gloss', seg: 24 });
    b.sphere(0.12, { y: 0.25, x: -0.03, sx: 1.4, sz: 0.25, color: col, top: pale(col, 0.3), finish: 'gloss', seg: 10 });
    for (const k of [-1, 1]) { b.sphere(0.07, { x: 0.22, y: 0.07, z: k * 0.115, color: '#ffffff', finish: 'gloss', seg: 10 }); b.sphere(0.04, { x: 0.26, y: 0.075, z: k * 0.15, color: '#140a24', finish: 'gloss', seg: 8 }); b.sphere(0.1, { x: 0, y: -0.05, z: k * 0.19, sy: 0.6, sz: 0.3, ry: k * 0.5, color: pale(col, 0.25), finish: 'gloss', seg: 8 }); }
  }));
  return { g, tail };
}
const reef: Theme = {
  music: 'dr0',
  sky: { top: '#0a4f9a', horizon: '#49d0e8', glsl: 'float r=pow(.5+.5*sin(s.x*5.+t*.35+sin(s.x*2.)*2.),5.); k+=vec3(.5,.9,1.)*r*.28*smoothstep(0.,.5,h);' },
  light: { key: '#dffcff', power: 2.0, from: [-3.5, 11, 4], up: '#a0f0ff', down: '#2a7aa8', soft: 1.2, fill: '#6fb8ff', rim: '#9fffe8', env: 0.45 },
  ground: {
    y: -1.1,
    colors: ['#49c4dc', '#0f5fb0', '#ffd8c8', '#0a3f96'],
    from: 10,
    // the bottom of the sea: ripples of sand, and light that dances
    glsl: `float deep=smoothstep(.3,4.,d+noise(p*.5)*1.4); float rip=sin(p.y*5.+sin(p.x*1.6)*1.4+noise(p*1.1)*3.)*.5+.5; vec3 k=mix(c*.92,a,.6+deep*.4); k=mix(k,b,smoothstep(2.,6.,d)); k*=.86+.2*rip*(1.-deep*.6);
vec2 v=cells(p*.9+vec2(t*.1,0.),t*.9); float net=smoothstep(.24,.0,v.y-v.x); k+=vec3(.6,.95,1.)*net*net*.4; float n=fbm(p*1.3); k=mix(k,e,smoothstep(.62,.75,n)*.3); k*=1.-.35*smoothstep(1.3,.1,land(p-vec2(.45,.45))); return k;`,
  },
  land: {
    edge: 0.16,
    paint(g, c) {
      const rnd = mulberry32(16);
      fillAll(g, c, '#ffe2cc');
      specks(g, c, rnd, 2400, ['#ffdc98', '#fff8e0', '#ffcfa8', '#f8d890'], 0.01, 0.03);
      // waves drawn in the sand
      for (let i = 0; i < 26; i++) {
        g.strokeStyle = i % 2 ? 'rgba(255,255,255,.5)' : 'rgba(238,190,120,.45)';
        g.lineWidth = 0.035;
        g.beginPath();
        for (let x = -3; x < 3; x += 0.1) g.lineTo(x, c.box.z0 + i * 0.44 + Math.sin(x * 2.4 + i) * 0.07);
        g.stroke();
      }
      // the current: bands of blue with arrows, so you see where it takes you
      for (const w of c.def.wind ?? []) {
        g.save();
        g.translate(w.at[0], w.at[1]);
        g.rotate(-w.angle);
        const k = g.createLinearGradient(-w.d / 2, 0, w.d / 2, 0);
        k.addColorStop(0, 'rgba(70,200,235,0)');
        k.addColorStop(0.2, 'rgba(70,200,235,.55)');
        k.addColorStop(0.8, 'rgba(70,200,235,.55)');
        k.addColorStop(1, 'rgba(70,200,235,0)');
        g.fillStyle = k;
        g.fillRect(-w.d / 2, -w.w / 2, w.d, w.w);
        g.strokeStyle = 'rgba(255,255,255,.9)';
        g.lineWidth = 0.1;
        g.lineCap = g.lineJoin = 'round';
        for (let x = -w.d / 2 + 0.55; x < w.d / 2 - 0.2; x += 0.5) { g.beginPath(); g.moveTo(x - 0.14, -0.2); g.lineTo(x + 0.06, 0); g.lineTo(x - 0.14, 0.2); g.stroke(); }
        g.restore();
      }
      // shells and starfish
      for (let i = 0; i < 26; i++) {
        const [x, z] = [lerp(c.box.x0, c.box.x1, rnd()), lerp(c.box.z0, c.box.z1, rnd())];
        if (c.field(x, z) > -0.3 || Math.hypot(x - c.def.hole[0], z - c.def.hole[1]) < 0.6) continue;
        g.save();
        g.translate(x, z);
        g.rotate(rnd() * TAU);
        g.fillStyle = REEF[i % 6];
        g.beginPath();
        if (i % 2) for (let k = 0; k < 10; k++) { const r = k % 2 ? 0.05 : 0.12; g.lineTo(Math.cos((k / 10) * TAU) * r, Math.sin((k / 10) * TAU) * r); }
        else g.arc(0, 0, 0.09, PI, 0);
        g.fill();
        g.restore();
      }
    },
    side: { out: (t, p) => 0.16 + t * 0.32 + Math.sin(p.x * 6 + p.z * 5 + t * 4) * 0.05, colors: ['#ffcf98', '#ff9a8a', '#c46ab0', '#5a4a9a'], rows: 8 },
  },
  rim: {
    r: 0.155,
    lift: 0.1,
    long: 0.42,
    wob: (i) => 0.92 + Math.sin(i * 1.1) * 0.14,
    paint(g) {
      const rnd = mulberry32(3);
      g.fillStyle = '#ff6f8f';
      g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 70; i++) { g.fillStyle = i % 2 ? '#ff94a8' : '#ffb8c0'; g.beginPath(); g.arc(rnd() * 128, rnd() * 128, 3 + rnd() * 4, 0, TAU); g.fill(); }
    },
  },
  ball: '#ffe23d',
  flag: '#ff5f8a',
  basket: ['#e8b89a', '#fff0e0', '#3fd8c8'],
  tee: ['#3fb8e8', '#ffffff'],
  wall: 0.3,
  dust: '#fff4d0',
  wind: '#eafcff',
  hero: [-0.2, 2.6, -7.0],
  build(s) {
    const { c, rnd } = s;
    s.group.add(shadedModel((b) => along(c, 0.52, (x, y, z, _a, i) => {
      const col = REEF[i % 6];
      if (i % 3 === 0) coral(b, x, y + 0.08, z, 0.46, col, i, 4, 1);
      else if (i % 3 === 1) for (let k = 0; k < 5; k++) b.cyl(0.05, 0.035, 0.16 + (k % 3) * 0.06, { x: x + Math.cos(k * 1.26) * 0.07, y: y + 0.18, z: z + Math.sin(k * 1.26) * 0.07, color: dark(col, 0.1), top: pale(col, 0.5), finish: 'satin', seg: 8 });
      else { b.sphere(0.12, { x, y: y + 0.13, z, sy: 0.85, color: dark(col, 0.12), top: pale(col, 0.4), finish: 'satin', seg: 14 }); }
    }, 0.16)));
    // the castle at the bottom of the sea
    const castle = new THREE.Group();
    castle.add(
      shadedModel((b) => {
        const wall = { color: '#e88aa8', top: '#ffd8dc', finish: 'satin' as const };
        const tower = (x: number, z: number, r: number, h: number, col: string) => {
          b.cyl(r * 0.9, r * 1.08, h, { x, y: h / 2, z, ...wall, seg: 26 });
          b.cyl(r * 1.18, r * 0.95, 0.2, { x, y: h, z, color: '#fff0e0', seg: 26 });
          // a roof like a shell
          for (let i = 0; i < 9; i++) b.cyl(r * 1.12 * (1 - (i + 1) / 10), r * 1.16 * (1 - i / 10), r * 0.24, { x, y: h + 0.14 + i * r * 0.22, z, ry: i * 0.3, color: dark(col, 0.1 + (i % 2) * 0.1), top: pale(col, 0.25), finish: 'gloss', seg: 22 });
          b.sphere(r * 0.17, { x, y: h + 0.14 + 9 * r * 0.23, z, color: '#fff4e0', top: '#ffffff', finish: 'gloss', seg: 12 });
        };
        b.box(3.1, 1.3, 1.0, { y: 0.65, ...wall, r: 0.12 });
        for (let i = 0; i < 8; i++) b.box(0.26, 0.24, 0.26, { x: -1.35 + i * 0.386, y: 1.4, z: 0.36, color: '#fff0e0', r: 0.05 });
        tower(-1.5, 0.1, 0.5, 1.9, '#3fc8d8');
        tower(1.5, 0.1, 0.5, 1.65, '#b46bff');
        tower(0, -0.5, 0.66, 2.5, '#ff9a3d');
        b.cyl(0.42, 0.42, 0.2, { y: 0.55, z: 0.45, rx: PI / 2, color: '#5a2a5a', seg: 26 });
        b.box(0.84, 0.56, 0.2, { y: 0.27, z: 0.45, color: '#5a2a5a' });
        b.torus(0.46, 0.075, { y: 0.55, z: 0.53, arc: PI, color: '#fff0e0', seg: 24 } as never);
      }),
      unlit(model((b) => { for (const [x, y, z, r] of [[-1.5, 1.35, 0.62, 0.14], [1.5, 1.15, 0.62, 0.14], [0, 1.9, 0.17, 0.17], [0, 0.45, 0.56, 0.3]]) b.cyl(r, r, 0.05, { x, y, z, rx: PI / 2, color: '#ffe27a', top: '#fffbd8', seg: 20 }); })),
      glow('#ffe28a', 2.6, V(0, 0.9, 1.0), 0.4),
    );
    s.add(castle, 0.5, -1.1, -7.3, -0.05, 1.05);
    s.take(0.5, -7.3, 2.2);
    // a school of fish that swims around, and a turtle that has all the time
    const fish = Array.from({ length: 9 }, (_, i) => { const f = clownfish(['#ff7a2e', '#ffc62e', '#ff5f9a', '#5f8fff'][i % 4], i % 4 === 1 ? '#3f6aff' : '#ffffff'); s.group.add(f.g); return f; });
    s.tick((t) => fish.forEach((f, i) => {
      const a = -t * (0.16 + (i % 3) * 0.03) + (i / 9) * TAU;
      const [R, Q] = [3.25 + (i % 3) * 0.3, 5.9 + (i % 2) * 0.4];
      const [dx, dz] = [-Math.sin(a) * R, Math.cos(a) * Q];
      f.g.position.set(Math.cos(a) * R, 0.1 + Math.sin(t * 1.1 + i * 2) * 0.22, Math.sin(a) * Q - 0.3);
      f.g.rotation.y = -Math.atan2(-dz, -dx);
      f.tail.rotation.y = Math.sin(t * 8 + i) * 0.55;
    }));
    const turtle = new THREE.Group();
    const fins: THREE.Object3D[] = [];
    turtle.add(shadedModel((b) => {
      b.sphere(0.62, { sy: 0.5, sx: 1.15, color: '#2f8a5a', top: '#7fd88a', finish: 'gloss', seg: 28 });
      b.sphere(0.6, { y: -0.05, sy: 0.3, sx: 1.17, color: '#ffe6a8', finish: 'satin', seg: 24 });
      for (const [x, z] of [[0, 0], [0.34, 0.2], [0.34, -0.2], [-0.34, 0.2], [-0.34, -0.2], [0, 0.36], [0, -0.36]]) b.cyl(0.1, 0.15, 0.03, { x, y: 0.305 - (x * x + z * z) * 0.55, z, rz: -x * 0.7, rx: z * 0.9, color: '#c8f08a', top: '#eaffb0', finish: 'gloss', seg: 6 });
      b.sphere(0.24, { x: 0.86, y: 0.06, sx: 1.1, color: '#6fc88a', top: '#c8f0b0', finish: 'gloss', seg: 18 });
      for (const k of [-1, 1]) b.sphere(0.05, { x: 0.98, y: 0.13, z: k * 0.15, color: '#14202a', finish: 'gloss', seg: 8 });
    }));
    for (const [x, z, k] of [[0.4, 0.55, 1], [0.4, -0.55, -1], [-0.5, 0.42, 0.6], [-0.5, -0.42, -0.6]]) { const f = new THREE.Group().add(shadedModel((b) => b.sphere(0.36 * Math.abs(k) ** 0.5, { z: Math.sign(k) * 0.25, x: -0.1, sx: 0.5, sy: 0.16, color: '#6fc88a', top: '#c8f0b0', finish: 'gloss', seg: 14 }))); f.position.set(x, 0, z); fins.push(f); turtle.add(f); }
    s.group.add(turtle);
    s.tick((t) => { const a = t * 0.13 + 2.4; turtle.position.set(Math.cos(a) * 3.5, 0.55 + Math.sin(t * 0.6) * 0.15, Math.sin(a) * 6.4 - 0.5); turtle.rotation.y = -Math.atan2(Math.cos(a) * 6.4, -Math.sin(a) * 3.5); fins.forEach((f, i) => (f.rotation.x = Math.sin(t * 1.7 + (i % 2) * 0) * 0.45 * (i % 2 ? -1 : 1))); });
    // jellyfish
    for (const [i, [x, z, col]] of ([[-3.1, 4.4, '#ff9ae0'], [-0.35, 3.45, '#a08aff'], [3.2, -0.2, '#8affea'], [-3.2, -4.6, '#ffb0c8']] as const).entries()) {
      const g = new THREE.Group();
      const bell = unlit(model((b) => { b.sphere(0.34, { theta: [0, PI / 2], sy: 0.95, color: dark(col, 0.06), top: pale(col, 0.6), seg: 24 }); b.cyl(0.33, 0.3, 0.06, { y: -0.02, color: pale(col, 0.4), seg: 24 }); }), 0.82);
      const legs = unlit(model((b) => { for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; b.tube([0, 1, 2, 3].map((n) => V(Math.cos(a) * (0.2 - n * 0.02) + Math.sin(n * 2 + k) * 0.05, -n * 0.22, Math.sin(a) * (0.2 - n * 0.02))), 0.022, { color: pale(col, 0.35), seg: 10 }); } }), 0.7);
      g.add(bell, legs, glow(col, 1.5, V(0, 0, 0), 0.4));
      s.add(g, x, 0.2, z);
      s.tick((t) => { const u = Math.sin(t * 1.5 + i * 1.7); g.position.y = 0.25 + Math.sin(t * 0.5 + i * 2) * 0.3; bell.scale.set(1 + u * 0.1, 1 - u * 0.12, 1 + u * 0.1); legs.scale.y = 1 + u * 0.15; });
    }
    s.scatter(20, 0.34, (i) => shadedModel((b) => {
      const col = REEF[(i * 2 + 1) % 6];
      if (i % 3 === 0) coral(b, 0, 0, 0, 1.15, col, i + 50);
      else if (i % 3 === 1) for (let k = 0; k < 6; k++) { const [a, h] = [(k / 6) * TAU, 0.5 + rnd() * 0.6]; b.cyl(0.1, 0.07, h, { x: Math.cos(a) * 0.16, y: h / 2, z: Math.sin(a) * 0.16, rz: -Math.cos(a) * 0.15, rx: Math.sin(a) * 0.15, color: dark(col, 0.15), top: pale(col, 0.4), finish: 'satin', seg: 12 }); }
      else { b.sphere(0.34, { y: 0.15, sy: 0.8, color: dark(col, 0.2), top: pale(col, 0.25), finish: 'satin', seg: 20 }); b.sphere(0.2, { x: 0.35, y: 0.08, color: '#8a7aa8', top: '#c8b8d8', seg: 12 }); }
    }), { gap: 0.35, far: 2.3 });
    const weed = s.scatter(14, 0.2, (i) => shaded(model((b) => { for (let k = 0; k < 4; k++) { const a = k * 1.6; b.tube([0, 1, 2, 3, 4].map((n) => V(Math.cos(a) * 0.08 + Math.sin(n * 1.3 + k + i) * 0.09, n * 0.28, Math.sin(a) * 0.08)), 0.045, { color: '#1f8a5a', top: '#9af07a', finish: 'satin', seg: 14 }); } }), false), { gap: 0.25, far: 2.2 });
    s.tick((t) => weed.forEach((w, i) => { w.rotation.z = Math.sin(t * 1.1 + i) * 0.12; w.rotation.x = Math.cos(t * 0.9 + i) * 0.08; }));
    s.group.add(drift(c, s.time, { n: 110, colors: ['#ffffff', '#c8f8ff'], size: 0.12, speed: 0.5, sway: 0.5, high: 4.5, low: -1, add: true }));
  },
  // a clam as big as he is
  seat: () => shadedModel((b) => {
    for (const [y, k] of [[-0.3, 1], [-0.06, 0.94]]) { b.sphere(0.95 * k, { y: y - 0.1, sy: 0.32, color: '#c86ab0', top: '#ffb8e0', finish: 'gloss', seg: 36 }); for (let i = 0; i < 16; i++) b.sphere(0.16, { x: Math.cos((i / 16) * TAU) * 0.86 * k, y: y - 0.1, z: Math.sin((i / 16) * TAU) * 0.86 * k, sy: 0.7, color: i % 2 ? '#c86ab0' : '#ff9ad0', top: '#ffd8ee', finish: 'gloss', seg: 10 }); }
    b.cyl(0.72, 0.72, 0.16, { y: -0.08, color: '#ffe0ec', top: '#ffffff', finish: 'satin', seg: 32 });
    b.sphere(0.17, { x: 0.62, y: 0.12, z: 0.42, color: '#f4ecff', top: '#ffffff', finish: 'gloss', seg: 20 });
  }),
  // a pufferfish: it does not like to be touched
  button: (r) => shadedModel((b) => {
    b.sphere(r * 1.05, { y: r * 0.72, sy: 0.92, color: '#f0a81e', top: '#ffe46a', finish: 'gloss', seg: 28 });
    b.sphere(r * 0.98, { y: r * 0.55, sy: 0.72, color: '#fff4d8', finish: 'gloss', seg: 24 });
    for (let i = 0; i < 34; i++) { const u = 0.06 + (i / 34) * 0.9; const a = i * 2.4; const q = Math.sqrt(1 - u * u); b.cone(0.028, 0.11, { x: Math.cos(a) * q * r * 1.1, y: r * 0.72 + u * r * 0.98, z: Math.sin(a) * q * r * 1.1, rz: -Math.cos(a) * q * 1.4, rx: Math.sin(a) * q * 1.4, color: '#ff8a1e', seg: 6 }); }
    for (const k of [-1, 1]) { b.sphere(r * 0.28, { x: k * r * 0.46, y: r * 1.15, z: r * 0.72, color: '#ffffff', finish: 'gloss', seg: 14 }); b.sphere(r * 0.15, { x: k * r * 0.47, y: r * 1.2, z: r * 0.93, color: '#1a1026', finish: 'gloss', seg: 10 }); b.sphere(r * 0.34, { x: k * r * 1.1, y: r * 0.7, sx: 0.7, sz: 0.25, color: '#ff8a1e', top: '#ffc86a', finish: 'gloss', seg: 10 }); }
    b.torus(r * 0.13, 0.025, { y: r * 0.78, z: r * 1.03, color: '#ff6a5a', finish: 'gloss', seg: 14 });
  }),
};

/* ================= 17. the castle ================= */

const BANNER = ['#d8334a', '#2b62c9', '#f0b02e', '#3f9a5a'];
const stones = (g: CanvasRenderingContext2D, a: string, b: string, line: string, w: number, h: number, x0: number, z0: number, x1: number, z1: number, seed: number) => {
  const rnd = mulberry32(seed);
  g.fillStyle = line;
  g.fillRect(x0, z0, x1 - x0, z1 - z0);
  for (let j = 0, z = z0; z < z1; z += h, j++) for (let x = x0 - (j % 2) * w * 0.5; x < x1; ) { const k = w * (0.75 + rnd() * 0.5); g.fillStyle = mix(a, b, rnd()); g.beginPath(); g.roundRect(x + w * 0.04, z + w * 0.04, k - w * 0.08, h - w * 0.08, w * 0.12); g.fill(); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x + w * 0.14, z + w * 0.07, k * 0.6, h * 0.1); x += k; }
};
function tower(b: B, x: number, y: number, z: number, r: number, h: number, roof: string) {
  const w = { color: '#9a90b0', top: '#e4dcea', finish: 'satin' as const };
  b.cyl(r, r * 1.12, h, { x, y: y + h / 2, z, ...w, seg: 24 });
  for (let i = 0; i < 16; i++) { const [a, q] = [i * 2.4, 0.1 + ((i * 0.37) % 0.8)]; b.box(r * 0.36, r * 0.2, 0.05, { x: x + Math.cos(a) * r * (1.11 - q * 0.11), y: y + h * q, z: z + Math.sin(a) * r * (1.11 - q * 0.11), ry: PI / 2 - a, color: i % 2 ? '#c4b8d2' : '#857a9e', r: 0.02 }); }
  b.cyl(r * 1.28, r * 1.02, r * 0.4, { x, y: y + h + r * 0.1, z, color: '#b8acc8', top: '#f0e8f4', seg: 24 });
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; b.box(r * 0.42, r * 0.42, r * 0.24, { x: x + Math.cos(a) * r * 1.16, y: y + h + r * 0.45, z: z + Math.sin(a) * r * 1.16, ry: PI / 2 - a, ...w, r: 0.03 }); }
  if (roof) { b.cone(r * 1.12, r * 2.1, { x, y: y + h + r * 1.5, z, color: dark(roof, 0.22), top: pale(roof, 0.2), finish: 'satin', seg: 24 }); b.cyl(0.02, 0.02, r * 0.9, { x, y: y + h + r * 2.9, z, color: '#f0c04a', seg: 6 }); b.sphere(0.055, { x, y: y + h + r * 3.35, z, color: '#ffd76a', finish: 'metal', seg: 10 }); }
}
const castle: Theme = {
  music: 'dr4',
  sky: { top: '#4a5fc8', horizon: '#ffd0a8', glsl: 'float cl=smoothstep(.42,.72,fbm(s*vec2(1.1,2.6)+t*.016)); k=mix(k,vec3(1.,.82,.78),cl*.75*smoothstep(.02,.2,h));' },
  light: { key: '#ffe6bc', power: 2.4, from: [-6, 9, 3.5], up: '#e0e0ff', down: '#7a8a5a', soft: 1.15, fill: '#9ab0ff', rim: '#ffd090', env: 0.48 },
  ground: {
    y: -1.05,
    colors: ['#6abf52', '#2f7fb8', '#8ee0e8', '#4a9a44'],
    from: 11,
    // a moat around the walls, and meadows behind it
    glsl: `float w=d-.15+(noise(p*1.2)-.5)*.3; vec3 wa=mix(c,b,smoothstep(0.,1.,w)); vec2 v=cells(p*1.3+t*.08,t*.9); wa+=smoothstep(.18,.0,v.y-v.x)*.22; wa*=1.-.3*smoothstep(1.,.1,land(p-vec2(.5,.45))); wa=mix(wa,vec3(1.),smoothstep(.08,.0,abs(w-.06-.05*sin(t+p.x*3.)))*.6);
float n=fbm(p*1.1); vec3 gr=mix(e,a,smoothstep(.3,.7,n)); gr*=.88+.25*noise(p*9.); vec2 q=p*2.3; vec2 o=hash2(floor(q))*.6+.2; float f=length(fract(q)-o); float h=hash(floor(q)+3.); vec3 fl=h<.3?vec3(1.,.95,.9):h<.6?vec3(1.,.82,.25):vec3(.95,.45,.6); gr=mix(gr,fl,smoothstep(.09,.05,f)*step(.45,hash(floor(q)+9.)));
float path=smoothstep(.5,.35,abs(p.x-sin(p.y*.5)*.8-.2))*step(p.y,-5.); gr=mix(gr,vec3(.88,.74,.52),path*.8);
float s=smoothstep(1.25,1.4,w); vec3 k=mix(wa,gr,s); k=mix(k,vec3(.55,.45,.35),smoothstep(.1,.0,abs(w-1.28))*.6); return k;`,
  },
  land: {
    edge: 0.18,
    paint(g, c) {
      stones(g, '#c4b8cc', '#e6dcea', '#8f84a2', 0.52, 0.4, c.box.x0 - 1, c.box.z0 - 1, c.box.x1 + 1, c.box.z1 + 1, 17);
      // the bridge: planks
      for (let z = -0.95; z < 1.0; z += 0.22) { g.fillStyle = Math.round(z * 9) % 2 ? '#b87a46' : '#a86a3a'; g.fillRect(-2, z, 4, 0.2); g.fillStyle = 'rgba(70,34,20,.55)'; for (const x of [-0.9, 0.9]) { g.beginPath(); g.arc(x, z + 0.1, 0.03, 0, TAU); g.fill(); } }
      for (const z of [-1.02, 1.0]) { g.fillStyle = '#6a5a7e'; g.fillRect(-2, z - 0.06, 4, 0.14); }
      // the carpet for the king
      g.strokeStyle = '#f0b94a';
      g.lineCap = 'round';
      for (const [w, col] of [[1.02, '#f0b94a'], [0.84, '#c92f48']] as const) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(0, -1.9); g.lineTo(0, -3.7); g.stroke(); }
      // a shield in the courtyard
      g.save();
      g.translate(0.3, 3.35);
      const shield = (k: number) => { g.beginPath(); g.moveTo(-0.62 * k, -0.62 * k); g.lineTo(0.62 * k, -0.62 * k); g.bezierCurveTo(0.66 * k, 0.2 * k, 0.4 * k, 0.6 * k, 0, 0.82 * k); g.bezierCurveTo(-0.4 * k, 0.6 * k, -0.66 * k, 0.2 * k, -0.62 * k, -0.62 * k); };
      g.fillStyle = '#f0b94a';
      shield(1.12);
      g.fill();
      g.save();
      shield(1);
      g.clip();
      g.fillStyle = '#2b62c9';
      g.fillRect(-1, -1, 1, 2);
      g.fillStyle = '#d8334a';
      g.fillRect(0, -1, 1, 2);
      g.restore();
      catFace(g, 0, 0.02, 0.3, '#fff2d8', '#2a1a40');
      g.restore();
    },
    side: { out: (t) => 0.2 + t * 0.14, colors: ['#b0a4c0', '#8a7f9e', '#6a6086', '#4a5a6a'], rows: 5 },
  },
  rim: {
    r: 0.15,
    lift: 0.1,
    long: 0.5,
    flat: 0.75,
    paint(g) { stones(g, '#b4a8c2', '#ddd2e2', '#857a98', 42, 26, 0, 0, 128, 128, 4); },
  },
  ball: '#3f8fff',
  flag: '#d8334a',
  basket: ['#b8862e', '#ffe48a', '#d8334a'],
  tee: ['#d8334a', '#ffd76a'],
  wall: 0.65,
  dust: '#efe6f4',
  hero: [0.2, 2.9, -7.4],
  build(s) {
    const { c, rnd } = s;
    // battlements all around
    s.group.add(shadedModel((b) => along(c, 0.33, (x, y, z, a) => b.box(0.19, 0.2, 0.2, { x, y: y + 0.24, z, ry: a, color: '#a89cb8', top: '#eee6f2', r: 0.035, finish: 'satin' }), 0.15)));
    // the two towers of the gate, they stay where they are
    s.group.add(shadedModel((b) => { for (const k of [-1, 1]) tower(b, k * 1.5, -0.6, 0.35, 0.28, 1.55, k < 0 ? '#2b62c9' : '#d8334a'); }));
    // the keep
    const keep = new THREE.Group();
    keep.add(
      shadedModel((b) => {
        b.box(3.0, 1.5, 1.2, { y: 0.75, color: '#8f84a6', top: '#d8cee0', r: 0.05 });
        for (let i = 0; i < 9; i++) b.box(0.2, 0.22, 0.24, { x: -1.3 + i * 0.325, y: 1.6, z: 0.48, color: '#a89cb8', top: '#eee6f2', r: 0.03 });
        tower(b, -1.75, 0, 0.15, 0.52, 2.0, '#2b62c9');
        tower(b, 1.75, 0, 0.15, 0.52, 2.0, '#d8334a');
        tower(b, -0.55, 0.6, -0.7, 0.44, 2.35, '#f0b02e');
        tower(b, 0.6, 0.6, -0.75, 0.5, 1.9, '#2b62c9');
        b.cyl(0.44, 0.44, 0.1, { y: 0.66, z: 0.6, rx: PI / 2, color: '#3a2a3f', seg: 26 });
        b.box(0.88, 0.66, 0.1, { y: 0.33, z: 0.6, color: '#3a2a3f' });
        for (let i = -2; i < 3; i++) b.box(0.05, 0.95, 0.05, { x: i * 0.16, y: 0.5, z: 0.67, color: '#c8a05a', r: 0.01 });
      }),
      unlit(model((b) => { for (const [x, y, z] of [[-1.75, 1.25, 0.7], [1.75, 1.25, 0.7], [-0.9, 1.0, 0.62], [0.9, 1.0, 0.62], [-0.55, 2.3, -0.22], [0.6, 1.95, -0.2]]) { b.box(0.13, 0.24, 0.04, { x, y, z, color: '#ffd35e', top: '#fff4b0', r: 0.02 }); b.cyl(0.065, 0.065, 0.04, { x, y: y + 0.12, z, rx: PI / 2, color: '#fff4b0', seg: 12 }); } })),
    );
    s.add(keep, 0.25, -1.05, -7.5, 0, 1.12);
    s.take(0.25, -7.5, 2.7);
    // flags on every tower
    const pennants: THREE.Mesh[] = [];
    for (const [x, y, z, col] of [[-1.7, 4.0, -7.3, 0], [2.2, 4.0, -7.3, 1], [-1.5, 2.15, 0.35, 2], [1.5, 2.15, 0.35, 3], [-0.35, 4.15, -8.3, 1]] as const) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.3, 10, 1).translate(0.31, 0, 0), new THREE.MeshBasicMaterial({ color: BANNER[col], side: THREE.DoubleSide }));
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 - p.getX(i) / 0.7));
      m.userData.x = Array.from({ length: p.count }, (_, i) => p.getX(i));
      m.position.set(x, y, z);
      s.group.add(m);
      pennants.push(m);
    }
    s.tick((t) => pennants.forEach((m, n) => { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = m.userData.x[i] as number; p.setZ(i, Math.sin(x * 9 - t * 6 + n) * 0.1 * x * 1.6); } p.needsUpdate = true; }));
    // a dragon that only wants to watch golf
    const dragon = new THREE.Group();
    const head = new THREE.Group();
    dragon.add(shadedModel((b) => {
      const o = { color: '#2f9a5f', top: '#8fe08a', finish: 'gloss' as const };
      b.sphere(0.85, { y: 0.25, sx: 0.95, ...o, seg: 28 });
      b.sphere(0.68, { y: 0.2, x: 0.26, sx: 0.85, color: '#ffe6a0', top: '#fff8d8', finish: 'satin', seg: 24 });
      b.tube([V(0.1, 0.7, 0), V(0.05, 1.3, 0), V(0.25, 1.75, 0)], 0.27, { ...o, seg: 16 });
      b.tube([V(-0.5, -0.1, 0), V(-1.2, -0.2, 0.4), V(-1.5, 0.1, 1.0), V(-1.15, 0.45, 1.3)], 0.17, { ...o, seg: 24 });
      for (let i = 0; i < 6; i++) b.cone(0.1, 0.22, { x: -0.22 - i * 0.12, y: 1.55 - i * 0.24, rz: 0.9, color: '#ffb52e', top: '#ffe07a', seg: 8 });
      for (const k of [-1, 1]) { b.sphere(0.2, { x: 0.72, y: 0.1, z: k * 0.35, ...o, seg: 12 }); b.sphere(0.27, { x: 0.45, y: -0.4, z: k * 0.5, sy: 0.6, ...o, seg: 14 }); }
    }), head);
    head.position.set(0.3, 1.95, 0);
    head.add(shadedModel((b) => {
      b.sphere(0.4, { color: '#2f9a5f', top: '#8fe08a', finish: 'gloss', seg: 24 });
      b.sphere(0.28, { x: 0.36, y: -0.09, sx: 1.1, sy: 0.75, color: '#57b86a', top: '#b8f0a0', finish: 'gloss', seg: 20 });
      for (const k of [-1, 1]) { b.sphere(0.15, { x: 0.2, y: 0.23, z: k * 0.2, color: '#ffffff', finish: 'gloss', seg: 14 }); b.sphere(0.08, { x: 0.31, y: 0.24, z: k * 0.21, color: '#1a1026', finish: 'gloss', seg: 10 }); b.cone(0.08, 0.3, { x: -0.16, y: 0.47, z: k * 0.17, rz: 0.4, color: '#ffe6b0', top: '#ffffff', seg: 10 }); b.sphere(0.03, { x: 0.63, y: 0.03, z: k * 0.1, color: '#1f5a3a', seg: 8 }); }
    }));
    const wings = [-1, 1].map((k) => { const w = new THREE.Group().add(shadedModel((b) => { for (let i = 0; i < 4; i++) b.sphere(0.42 - i * 0.07, { x: -0.25 - i * 0.05, y: 0.25 + i * 0.16, z: k * (0.3 + i * 0.24), sx: 0.12, rx: k * 0.5, color: '#f08a2e', top: '#ffd07a', finish: 'satin', seg: 16 }); })); w.position.set(-0.3, 0.5, k * 0.3); dragon.add(w); return w; });
    s.add(dragon, -3.3, -0.75, -1.0, -0.55, 0.9);
    s.take(-3.3, -1.0, 1.3);
    s.tick((t) => { head.rotation.y = Math.sin(t * 0.7) * 0.35; head.rotation.z = Math.sin(t * 1.3) * 0.06; wings.forEach((w, i) => (w.rotation.x = Math.sin(t * 2.6) * 0.22 * (i ? 1 : -1))); });
    // tents of the knights
    for (const [x, z, col, k] of [[3.35, 2.6, '#d8334a', 1], [-3.4, 3.6, '#2b62c9', 0.95], [3.3, -2.2, '#f0b02e', 0.9]] as const) {
      s.take(x, z, 0.95);
      s.add(shadedModel((b) => {
        for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; const c2 = i % 2 ? '#fff6e6' : col; b.box(0.43, 0.95, 0.06, { x: Math.cos(a) * 0.74, y: 0.47, z: Math.sin(a) * 0.74, ry: PI / 2 - a, color: dark(c2, 0.14), top: c2, r: 0.01 }); b.tube([V(Math.cos(a) * 0.84, 0.92, Math.sin(a) * 0.84), V(Math.cos(a) * 0.4, 1.35, Math.sin(a) * 0.4), V(0, 2.0, 0)], 0.15, { color: dark(c2, 0.08), top: pale(c2, 0.15), seg: 8 }); b.sphere(0.13, { x: Math.cos(a) * 0.86, y: 0.88, z: Math.sin(a) * 0.86, color: i % 2 ? col : '#fff6e6', seg: 8 }); }
        b.sphere(0.1, { y: 2.12, color: '#ffd76a', finish: 'metal', seg: 12 });
      }), x, -1.05, z, 0.2, k);
    }
    s.scatter(14, 0.36, (i) => shadedModel((b) => {
      if (i % 3) { b.cyl(0.07, 0.1, 0.4, { y: 0.2, color: '#8a5a3a', seg: 10 }); for (const [y, r] of [[0.6, 0.38], [0.95, 0.3], [1.22, 0.2]]) b.sphere(r, { y, sy: 0.85, color: '#3a8a44', top: '#9ae070', finish: 'satin', seg: 16 }); if (i % 2) for (let k = 0; k < 7; k++) b.sphere(0.055, { x: Math.cos(k * 2.4) * 0.34, y: 0.5 + k * 0.1, z: Math.sin(k * 2.4) * 0.34, color: '#e8354a', finish: 'gloss', seg: 8 }); }
      else for (let k = 0; k < 6; k++) { b.cyl(0.24, 0.24, 0.5, { x: (k % 3) * 0.02, y: 0.24, rz: PI / 2, z: 0, color: '#e0b04a', top: '#ffe28a', finish: 'fabric', seg: 18 }); break; }
    }), { gap: 1.55, far: 2.4, y: -1.05 });
    const swans = [0, 1].map(() => s.add(shadedModel((b) => { b.sphere(0.24, { sx: 1.35, sy: 0.7, color: '#e8eaf4', top: '#ffffff', finish: 'satin', seg: 18 }); b.tube([V(0.22, 0.05, 0), V(0.36, 0.3, 0), V(0.28, 0.5, 0), V(0.4, 0.54, 0)], 0.055, { color: '#f4f6ff', seg: 16 }); b.cone(0.045, 0.13, { x: 0.5, y: 0.53, rz: -PI / 2, color: '#ff8a2e', seg: 8 }); b.cone(0.13, 0.3, { x: -0.3, y: 0.12, rz: 0.9, color: '#ffffff', seg: 10 }); })));
    s.tick((t) => swans.forEach((w, i) => { const u = Math.sin(t * 0.22 + i * 2.4); w.position.set((i ? 1.9 : -1.95), -0.92 + Math.sin(t * 1.4 + i) * 0.02, -0.35 + u * 0.55); w.rotation.y = Math.cos(t * 0.22 + i * 2.4) > 0 ? -PI / 2 : PI / 2; }));
    void rnd;
    s.group.add(drift(c, s.time, { n: 50, colors: ['#ffe9b0', '#ffffff'], size: 0.08, speed: 0.2, sway: 0.7, add: true, high: 3.5, low: -0.5 }));
  },
  // a throne cushion
  seat: () => shadedModel((b) => {
    b.cyl(0.82, 0.9, 0.3, { y: -0.45, color: '#8f84a6', top: '#d8cee0', seg: 28 });
    b.sphere(0.9, { y: -0.16, sy: 0.24, color: '#a81f3a', top: '#e84a62', finish: 'fabric', seg: 34 });
    b.torus(0.88, 0.045, { y: -0.16, rx: PI / 2, color: '#f0b94a', top: '#ffe48a', finish: 'metal', seg: 40 });
    for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2; b.sphere(0.1, { x: Math.cos(a) * 0.93, y: -0.17, z: Math.sin(a) * 0.93, color: '#ffd76a', finish: 'metal', seg: 12 }); b.cone(0.07, 0.22, { x: Math.cos(a) * 0.97, y: -0.32, z: Math.sin(a) * 0.97, color: '#f0b94a', seg: 10 }); }
  }),
  // a knight without a knight in it
  spool: (r) => shadedModel((b) => {
    const o = { color: '#8a90b0', top: '#f0f4ff', finish: 'metal' as const };
    b.cyl(r * 0.8, r, 0.3, { y: 0.15, ...o, seg: 24 });
    b.sphere(r * 0.92, { y: 0.52, sy: 1.05, ...o, seg: 26 });
    b.cyl(r * 0.96, r * 0.96, 0.1, { y: 0.5, color: '#2a2440', seg: 24 });
    b.box(r * 1.5, 0.05, 0.1, { y: 0.5, z: r * 0.62, color: '#f0b94a', r: 0.02, finish: 'metal' });
    for (let i = 0; i < 6; i++) b.sphere(0.1 - i * 0.008, { y: 0.84 + Math.sin(i * 0.6) * 0.1, z: 0.1 - i * 0.09, color: '#d8334a', top: '#ff8a8a', finish: 'fabric', seg: 10 });
  }),
  gate: (long) => shadedModel((b) => {
    const w = long - 0.5;
    const n = Math.round(w / 0.2);
    for (let i = 0; i <= n; i++) { const x = -w / 2 + (i / n) * w; b.box(0.07, 1.1, 0.08, { x, y: 0.55, color: '#6a4630', top: '#b8824e', r: 0.015 }); b.cone(0.05, 0.14, { x, y: 1.16, color: '#f0b94a', finish: 'metal', seg: 6 }); }
    for (const y of [0.22, 0.56, 0.9]) b.box(w + 0.1, 0.08, 0.1, { y, color: '#565a78', top: '#a8aecc', r: 0.02, finish: 'metal' });
    b.cyl(0.19, 0.19, 0.08, { y: 0.56, z: 0.07, rx: PI / 2, color: '#f0b94a', top: '#ffe48a', finish: 'metal', seg: 22 });
  }),
  plate: () => {
    const g = new THREE.Group();
    const top = shadedModel((b) => { b.cyl(0.4, 0.43, 0.09, { y: 0.02, color: '#e0a02a', top: '#ffdf70', finish: 'metal', seg: 32 }); b.sphere(0.15, { y: 0.065, z: 0.07, sx: 1.15, sy: 0.18, color: '#fff6d0', seg: 16 }); for (const [x, z] of [[-0.19, -0.05], [-0.075, -0.17], [0.075, -0.17], [0.19, -0.05]]) b.sphere(0.07, { x, y: 0.065, z, sy: 0.3, color: '#fff6d0', seg: 12 }); });
    g.add(top, pool('#ffd24a', 2, 0, 0.03, 0, 0.6));
    return g;
  },
};

/* ================= 18. the Nile ================= */

function hiero(g: CanvasRenderingContext2D, kind: number, s: number) {
  g.lineWidth = s * 0.13;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  if (kind === 0) { g.ellipse(0, 0, s * 0.5, s * 0.25, 0, 0, TAU); g.moveTo(s * 0.13, 0); g.arc(0, 0, s * 0.13, 0, TAU); g.moveTo(s * 0.1, s * 0.25); g.lineTo(s * 0.2, s * 0.5); }
  else if (kind === 1) { for (let i = 0; i < 9; i++) g.lineTo(-s * 0.5 + i * s * 0.125, i % 2 ? -s * 0.12 : s * 0.12); }
  else if (kind === 2) { g.ellipse(0, -s * 0.25, s * 0.16, s * 0.24, 0, 0, TAU); g.moveTo(0, 0); g.lineTo(0, s * 0.5); g.moveTo(-s * 0.28, s * 0.12); g.lineTo(s * 0.28, s * 0.12); }
  else if (kind === 3) { g.arc(0, 0, s * 0.3, 0, TAU); for (let i = 0; i < 8; i++) { g.moveTo(Math.cos(i * 0.785) * s * 0.42, Math.sin(i * 0.785) * s * 0.42); g.lineTo(Math.cos(i * 0.785) * s * 0.55, Math.sin(i * 0.785) * s * 0.55); } }
  else if (kind === 4) { g.moveTo(-s * 0.4, s * 0.4); g.lineTo(0, -s * 0.4); g.lineTo(s * 0.4, s * 0.4); g.closePath(); g.moveTo(-s * 0.2, 0); g.lineTo(s * 0.2, 0); }
  else { g.moveTo(-s * 0.3, s * 0.5); g.lineTo(-s * 0.26, 0); g.lineTo(-s * 0.34, -s * 0.45); g.lineTo(-s * 0.12, -s * 0.26); g.lineTo(s * 0.1, -s * 0.45); g.lineTo(s * 0.06, 0); g.quadraticCurveTo(s * 0.4, s * 0.1, s * 0.34, s * 0.5); g.closePath(); }
  g.stroke();
}
const nile: Theme = {
  music: 'dw1',
  sky: { top: '#f08a4a', horizon: '#ffe6a8', glsl: 'k+=vec3(1.,.7,.3)*exp(-length(vec2(s.x*.6-.9,h-.22))*5.)*.6;' },
  light: { key: '#ffe2a0', power: 2.6, from: [5.5, 8.5, 3], up: '#ffe8c8', down: '#d09a5a', soft: 1.2, fill: '#8fc0ff', rim: '#ffcf70', env: 0.48 },
  ground: {
    y: -0.6,
    colors: ['#f4c878', '#e0a050', '#2fa8c0', '#7fe0d0'],
    from: 11,
    glsl: `float wav=p.y*1.1+sin(p.x*.7+noise(p*.4)*3.)*1.2; float dune=sin(wav*1.4)*.5+.5; vec3 k=mix(b,a,dune); float rip=sin(p.y*15.+sin(p.x*2.2+p.y*.6)*2.6)*.5+.5; k*=.92+.11*rip; k+=vec3(1.,.85,.6)*pow(dune,8.)*.16; k*=1.-.32*smoothstep(1.2,.1,land(p+vec2(.5,-.45)));
float riv=p.x*.94+p.y*.34-3.35-sin(p.y*.7)*.35; float w=smoothstep(-.1,.1,riv)*smoothstep(3.1,2.9,riv); vec3 wa=mix(e,c,smoothstep(0.,.9,riv)*smoothstep(3.,2.2,riv)); vec2 v=cells(p*1.2+vec2(0.,t*.22),t*.9); wa+=smoothstep(.18,0.,v.y-v.x)*.28; float gr=smoothstep(.42,.0,abs(riv+.16))*(.6+.5*noise(p*6.)); k=mix(k,vec3(.42,.72,.28),gr*.85); k=mix(k,wa,w); return k;`,
  },
  land: {
    edge: 0.16,
    paint(g, c) {
      const rnd = mulberry32(18);
      stones(g, '#f4d494', '#ffe6b4', '#d8a85e', 0.95, 0.72, c.box.x0 - 1, c.box.z0 - 1, c.box.x1 + 1, c.box.z1 + 1, 18);
      for (let i = 0; i < 44; i++) {
        const [x, z] = [lerp(c.box.x0, c.box.x1, rnd()), lerp(c.box.z0, c.box.z1, rnd())];
        if (c.field(x, z) > -0.45 || Math.hypot(x - 0.1, z) < 1.1 || Math.hypot(x - c.def.hole[0], z - c.def.hole[1]) < 0.75) continue;
        g.save();
        g.translate(x, z);
        g.strokeStyle = ['rgba(200,120,50,.6)', 'rgba(40,130,150,.55)', 'rgba(190,70,50,.5)'][i % 3];
        hiero(g, i % 6, 0.34);
        g.restore();
      }
      outline(g, c, -0.26);
      g.strokeStyle = '#2f9ab0';
      g.lineWidth = 0.1;
      g.stroke();
      outline(g, c, -0.37);
      g.strokeStyle = '#d8603a';
      g.lineWidth = 0.045;
      g.stroke();
      // deep, soft sand
      const r = c.def.rugs![0];
      if (r.kind === 'pill') {
        g.lineCap = 'round';
        for (const [w, col] of [[1.5, '#c8883e'], [1.38, '#e0a24e'], [1.2, '#eab660']] as const) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(r.a[0], r.a[1]); g.lineTo(r.b[0], r.b[1]); g.stroke(); }
        g.save();
        g.beginPath();
        g.lineWidth = 1.1;
        for (let i = 0; i < 9; i++) { g.strokeStyle = i % 2 ? 'rgba(255,224,150,.8)' : 'rgba(196,130,54,.6)'; g.lineWidth = 0.05; g.beginPath(); for (let x = -0.44; x <= 0.45; x += 0.06) { const z = -0.72 + i * 0.19; const near = Math.max(0, 1 - Math.abs(z) * 0.5); g.lineTo(0.12 + x * near * 1.15 + z * 0.3, z + 0.05 + Math.sin(x * 7 + i) * 0.045); } g.stroke(); }
        g.restore();
      }
    },
    side: { out: (t) => 0.2 + t * 0.2, colors: ['#eabf74', '#cf9650', '#b87e42'], rows: 4 },
  },
  rim: {
    r: 0.145,
    lift: 0.1,
    long: 0.66,
    flat: 0.85,
    paint(g) {
      for (let i = 0; i < 8; i++) { g.fillStyle = ['#e8b04a', '#2b8fb0', '#e8b04a', '#d8503a'][i % 4]; g.fillRect(0, i * 16, 128, 16); }
      g.fillStyle = 'rgba(255,246,200,.5)';
      for (let i = 0; i < 8; i++) g.fillRect(0, i * 16, 128, 2.5);
    },
  },
  ball: '#22b8c8',
  flag: '#2b8fb0',
  basket: ['#b8842e', '#ffe08a', '#2b8fb0'],
  tee: ['#2b8fb0', '#ffe08a'],
  wall: 0.5,
  dust: '#ffe6ac',
  hero: [-0.4, 2.8, -7.4],
  build(s) {
    const { c } = s;
    s.group.add(shadedModel((b) => along(c, 1.0, (x, y, z, _a, i) => { b.cyl(0.1, 0.13, 0.12, { x, y: y + 0.24, z, color: '#d89a3a', top: '#ffe08a', finish: 'metal', seg: 12 }); b.sphere(0.085, { x, y: y + 0.35, z, color: i % 2 ? '#1f9ab8' : '#d8503a', top: i % 2 ? '#8fe8f8' : '#ffb09a', finish: 'gloss', seg: 12 }); })));
    // pyramids, block by block
    const pyramid = (x: number, z: number, n: number, k: number) => {
      s.add(shadedModel((b) => { for (let i = 0; i < n; i++) { const w = (n - i) * 0.46; b.box(w, 0.34, w, { y: 0.17 + i * 0.33, color: mix('#c88a42', '#dca256', (i % 3) / 2), top: '#ffe2a0', r: 0.025 }); } b.cone(0.34, 0.42, { y: n * 0.33 + 0.14, ry: PI / 4, color: '#f0b02e', top: '#fff2a0', finish: 'metal', seg: 4 }); }), x, -0.6, z, 0.5, k);
      s.take(x, z, n * 0.26 * k);
    };
    pyramid(1.95, -8.9, 10, 1);
    pyramid(-3.6, -6.9, 7, 0.9);
    pyramid(3.9, -6.6, 5, 0.8);
    // the sphinx looks a lot like somebody we know
    const sphinx = new THREE.Group();
    sphinx.add(
      shadedModel((b) => {
        const o = { color: '#d09a50', top: '#ffdc98', finish: 'satin' as const };
        b.box(2.0, 0.3, 2.3, { y: 0.1, color: '#c08a44', top: '#f0c47a', r: 0.05 });
        b.sphere(0.8, { y: 0.75, z: -0.5, sy: 0.85, sz: 1.3, ...o, seg: 26 });
        for (const k of [-1, 1]) { b.capsule(0.22, 1.25, { x: k * 0.5, y: 0.42, z: 0.65, rx: PI / 2, ...o }); b.sphere(0.25, { x: k * 0.5, y: 0.4, z: 1.25, ...o, seg: 14 }); }
        b.sphere(0.72, { y: 1.75, z: 0.15, sy: 0.92, ...o, seg: 30 });
        for (const k of [-1, 1]) { b.cone(0.27, 0.56, { x: k * 0.42, y: 2.42, z: 0.1, rz: -k * 0.2, sz: 0.6, ...o, seg: 16 }); b.sphere(0.17, { x: k * 0.28, y: 1.8, z: 0.77, sz: 0.4, color: '#2b1a30', seg: 16 }); b.sphere(0.1, { x: k * 0.28, y: 1.8, z: 0.82, sz: 0.4, color: '#3fd0e0', top: '#c8fbff', finish: 'gloss', seg: 12 }); }
        b.sphere(0.075, { y: 1.58, z: 0.86, sy: 0.7, color: '#a8603a', seg: 10 });
        // the striped headdress
        for (let i = 0; i < 9; i++) for (const k of [-1, 1]) b.box(0.3, 0.125, 0.4, { x: k * (0.72 + Math.sin(i * 0.35) * 0.09), y: 2.05 - i * 0.125, z: 0.12, color: i % 2 ? '#2b8fb0' : '#f0b02e', r: 0.03, finish: 'gloss' });
        for (let i = 0; i < 4; i++) b.torus(0.62 - i * 0.035, 0.05, { y: 2.12 + i * 0.07, z: 0.1, rx: PI / 2, color: i % 2 ? '#2b8fb0' : '#f0b02e', finish: 'gloss', seg: 26 });
        b.sphere(0.09, { y: 2.3, z: 0.68, color: '#d8503a', finish: 'gloss', seg: 12 });
      }),
    );
    s.add(sphinx, -0.55, -0.6, -6.1, 0.16, 1.05);
    s.take(-0.55, -6.1, 1.6);
    // needles of stone with writing on them
    const text = (w: number, h: number) => sign(w, h, (g, W, H) => { g.strokeStyle = '#a8642e'; for (let i = 0; i < 5; i++) { g.save(); g.translate(W / 2, H * (0.12 + i * 0.19)); hiero(g, [5, 0, 1, 2, 3][i], W * 0.62); g.restore(); } }, false, 160);
    for (const [x, z, h] of [[-3.05, 1.6, 2.1], [2.75, 2.95, 1.9], [0.35, 5.2, 1.2]]) {
      const g = new THREE.Group().add(shadedModel((b) => { b.box(0.62, 0.2, 0.62, { y: 0.1, color: '#c08a44', top: '#f0c47a', r: 0.03 }); b.cyl(0.24, 0.35, h, { y: h / 2 + 0.2, ry: PI / 4, color: '#d8a256', top: '#ffe0a0', seg: 4 }); b.cone(0.25, 0.32, { y: h + 0.36, ry: PI / 4, color: '#f0b02e', top: '#fff2a0', finish: 'metal', seg: 4 }); }));
      const m = text(0.3, h * 0.8);
      m.position.set(0, h * 0.5 + 0.2, 0.222);
      m.rotation.x = -0.035;
      g.add(m);
      s.add(g, x, -0.6, z, 0.1);
      s.take(x, z, 0.5);
    }
    for (const [x, z, h, a] of [[3.75, 2.9, 2.2, 2.6], [2.55, 5.3, 1.7, 2.4], [-3.15, -2.6, 2.0, 0.4], [3.35, -4.4, 1.8, 3]]) {
      s.take(x, z, 0.5);
      const p = palm(mulberry32(Math.round(h * 70 + x)), h);
      s.add(p.g, x, -0.62, z, a, 0.85);
      s.tick((t) => p.crown.rotation.set(Math.sin(t * 1.1 + x) * 0.05, 0, Math.cos(t * 0.9 + z) * 0.05));
    }
    // camels, resting
    for (const [i, [x, z, a]] of [[1.15, 3.75, 0.5], [-3.55, -0.6, -0.3]].entries()) {
      s.take(x, z, 0.75);
      const g = new THREE.Group();
      const head = new THREE.Group().add(shadedModel((b) => { const o = { color: '#c88a4a', top: '#f4c888', finish: 'satin' as const }; b.sphere(0.2, { sx: 1.3, ...o, seg: 16 }); b.sphere(0.13, { x: 0.22, y: -0.05, color: '#e0ac70', top: '#ffe0b0', seg: 12 }); for (const k of [-1, 1]) { b.sphere(0.06, { x: -0.1, y: 0.2, z: k * 0.13, ...o, seg: 8 }); b.sphere(0.035, { x: 0.12, y: 0.08, z: k * 0.15, color: '#1a1026', finish: 'gloss', seg: 8 }); } }));
      g.add(shadedModel((b) => {
        const o = { color: '#c88a4a', top: '#f4c888', finish: 'satin' as const };
        b.sphere(0.45, { y: 0.35, sx: 1.4, sy: 0.85, ...o, seg: 22 });
        for (const q of [-0.26, 0.26]) b.sphere(0.24, { x: q, y: 0.72, sy: 1.15, ...o, seg: 16 });
        b.tube([V(0.5, 0.35, 0), V(0.85, 0.4, 0), V(0.92, 0.85, 0)], 0.13, { ...o, seg: 14 });
        b.sphere(0.3, { y: 0.66, sy: 0.55, sz: 1.5, color: '#c8324a', top: '#ff7a7a', finish: 'fabric', seg: 16 });
        for (let k = -3; k < 4; k++) for (const q of [-1, 1]) b.sphere(0.035, { x: k * 0.07, y: 0.48, z: q * 0.44, color: '#ffd24a', finish: 'metal', seg: 6 });
        for (const k of [-1, 1]) for (const q of [-0.4, 0.4]) b.capsule(0.09, 0.35, { x: q, y: 0.07, z: k * 0.33, rz: PI / 2, ...o });
      }), head);
      head.position.set(0.97, 1.02, 0);
      s.add(g, x, -0.6, z, a, 0.9);
      s.tick((t) => { head.rotation.y = Math.sin(t * 0.5 + i * 2) * 0.4; head.rotation.z = Math.sin(t * 2.2 + i) * 0.04; });
    }
    s.scatter(12, 0.28, (i) => shadedModel((b) => {
      if (i % 3 === 0) { b.capsule(0.15, 0.5, { y: 0.35, color: '#3f8a4a', top: '#9ad870', finish: 'satin' }); for (const k of [-1, 1]) { b.capsule(0.085, 0.22, { x: k * 0.26, y: 0.48 + k * 0.06, color: '#3f8a4a', top: '#9ad870', finish: 'satin' }); b.sphere(0.085, { x: k * 0.18, y: 0.34 + k * 0.06, color: '#3f8a4a', seg: 10 }); } b.sphere(0.08, { y: 0.78, color: '#ff5f9a', top: '#ffc0d8', seg: 10 }); }
      else if (i % 3 === 1) { const col = ['#2b8fb0', '#d8503a', '#f0b02e'][i % 2]; b.lathe([[0.001, 0], [0.13, 0], [0.24, 0.24], [0.2, 0.44], [0.09, 0.54], [0.14, 0.62], [0.001, 0.62]], { color: dark(col, 0.1), top: pale(col, 0.3), finish: 'gloss', seg: 22 }); b.torus(0.225, 0.02, { y: 0.32, rx: PI / 2, color: '#ffe08a', finish: 'metal', seg: 22 }); }
      else for (let k = 0; k < 3; k++) b.sphere(0.13 + k * 0.05, { x: Math.cos(k * 2.2) * 0.2, y: 0.05, z: Math.sin(k * 2.2) * 0.2, sy: 0.7, color: '#b8803e', top: '#eabf74', seg: 9 });
    }), { gap: 0.5, far: 2.0, y: -0.6 });
    const ship = s.add(shadedModel((b) => { b.sphere(0.7, { sx: 1.4, sy: 0.5, sz: 0.42, theta: [PI / 2, PI / 2], y: 0.25, color: '#b8722e', top: '#f0b862', finish: 'satin', seg: 22 }); for (const k of [-1, 1]) b.tube([V(k * 0.9, 0.22, 0), V(k * 1.15, 0.4, 0), V(k * 1.1, 0.7, 0)], 0.05, { color: '#2b8fb0', top: '#7fd8e8', finish: 'gloss', seg: 12 }); b.cyl(0.03, 0.04, 1.6, { y: 1.0, color: '#8a5a2e', seg: 8 }); b.sphere(0.5, { x: 0.08, y: 1.15, sx: 0.25, sy: 1.0, sz: 1.1, color: '#f0e0c0', top: '#fffaf0', finish: 'fabric', seg: 16 }); }), 4.1, -0.62, -1.9, 1.9, 0.85);
    s.tick((t) => { ship.rotation.z = Math.sin(t * 0.9) * 0.05; ship.position.z = -1.9 + Math.sin(t * 0.18) * 0.9; });
    s.group.add(drift(c, s.time, { n: 60, colors: ['#ffe6a8', '#fff6d8'], size: 0.07, speed: 0.1, sway: 1.2, add: true, high: 2.4, low: -0.3 }));
  },
  // a golden bed for a holy animal
  seat: () => shadedModel((b) => {
    b.box(1.7, 0.16, 1.25, { y: -0.2, color: '#d8951e', top: '#ffe07a', r: 0.05, finish: 'metal' });
    b.box(1.5, 0.14, 1.05, { y: -0.08, color: '#1f7f9e', top: '#4fc0d8', r: 0.07, finish: 'fabric' });
    for (const x of [-0.72, 0.72]) for (const z of [-0.5, 0.5]) { b.cyl(0.07, 0.09, 0.3, { x, y: -0.4, z, color: '#d8951e', finish: 'metal', seg: 10 }); b.sphere(0.1, { x, y: -0.53, z: z + 0.03, sz: 1.3, color: '#f0b02e', finish: 'metal', seg: 10 }); }
    for (let i = 0; i < 6; i++) b.box(0.14, 0.17, 0.02, { x: -0.62 + i * 0.25, y: -0.2, z: 0.632, color: i % 2 ? '#d8503a' : '#2b8fb0', r: 0.01, finish: 'gloss' });
  }),
  // a pillar like a lotus
  spool: (r) => shadedModel((b) => {
    b.cyl(r * 1.05, r * 1.1, 0.1, { y: 0.05, color: '#c08a44', top: '#f0c47a', seg: 24 });
    b.cyl(r * 0.72, r * 0.88, 0.62, { y: 0.38, color: '#e0ac5e', top: '#ffe2a4', seg: 24 });
    for (const y of [0.2, 0.52]) b.torus(r * 0.82, 0.03, { y, rx: PI / 2, color: '#2b8fb0', finish: 'gloss', seg: 24 });
    b.cyl(r * 1.1, r * 0.7, 0.2, { y: 0.76, color: '#2b8fb0', top: '#7fe0ee', finish: 'gloss', seg: 24 });
    for (let i = 0; i < 8; i++) b.sphere(0.075, { x: Math.cos(i * 0.785) * r * 0.86, y: 0.77, z: Math.sin(i * 0.785) * r * 0.86, sy: 1.5, color: '#d8503a', top: '#ffb09a', finish: 'gloss', seg: 8 });
    b.cyl(r * 0.95, r * 1.05, 0.06, { y: 0.88, color: '#f0b02e', top: '#fff2a0', finish: 'metal', seg: 24 });
  }),
};

/* ================= 19. the toy trains ================= */

const TOYS = ['#f0384a', '#ffc22e', '#2f8ff0', '#3fbf6a', '#ff8a2e', '#a05fe0'];
function block(b: B, x: number, y: number, z: number, s: number, col: string, turn: number) {
  b.box(s, s, s, { x, y: y + s / 2, z, ry: turn, color: dark(col, 0.1), top: pale(col, 0.18), r: s * 0.09, finish: 'satin' });
}
function train(engine: string, wagons: string[]) {
  const g = new THREE.Group();
  const wheel = (b: B, x: number, r: number) => { for (const k of [-1, 1]) { b.cyl(r, r, 0.06, { x, y: r - 0.3, z: k * 0.25, rx: PI / 2, color: '#2a2440', top: '#5a5478', finish: 'gloss', seg: 18 }); b.cyl(r * 0.5, r * 0.5, 0.07, { x, y: r - 0.3, z: k * 0.255, rx: PI / 2, color: '#ffd24a', finish: 'gloss', seg: 14 }); } };
  g.add(shadedModel((b) => {
    // the engine in front (+x)
    b.box(0.86, 0.1, 0.48, { x: 0.82, y: -0.12, color: '#2a2440', r: 0.03 });
    b.cyl(0.21, 0.21, 0.56, { x: 1.0, y: 0.13, rz: PI / 2, color: dark(engine, 0.15), top: pale(engine, 0.25), finish: 'gloss', seg: 26 });
    for (const x of [0.86, 1.14]) b.torus(0.212, 0.022, { x, y: 0.13, ry: PI / 2, color: '#ffd24a', finish: 'metal', seg: 26 });
    b.cyl(0.19, 0.19, 0.04, { x: 1.29, y: 0.13, rz: PI / 2, color: '#fff2d8', finish: 'gloss', seg: 24 });
    b.box(0.34, 0.5, 0.48, { x: 0.57, y: 0.2, color: dark(engine, 0.15), top: pale(engine, 0.2), r: 0.05, finish: 'gloss' });
    b.box(0.46, 0.07, 0.58, { x: 0.57, y: 0.48, color: '#ffc22e', top: '#ffe88a', r: 0.03, finish: 'gloss' });
    b.cyl(0.095, 0.06, 0.22, { x: 1.13, y: 0.41, color: '#2a2440', top: '#6a6488', finish: 'gloss', seg: 16 });
    b.sphere(0.07, { x: 0.9, y: 0.36, color: '#ffd24a', finish: 'metal', seg: 12 });
    for (const k of [-1, 1]) { b.sphere(0.055, { x: 1.31, y: 0.2, z: k * 0.085, color: '#1a1026', finish: 'gloss', seg: 10 }); b.box(0.16, 0.18, 0.02, { x: 0.57, y: 0.28, z: k * 0.245, color: '#bff0ff', r: 0.02, finish: 'gloss' }); }
    b.cone(0.22, 0.2, { x: 1.34, y: -0.15, rz: -PI / 2, sz: 1.1, color: '#ffc22e', finish: 'gloss', seg: 4 });
    for (const x of [0.58, 0.86, 1.12]) wheel(b, x, 0.13);
    // wagons with something nice in them
    wagons.forEach((col, i) => {
      const x = -0.02 - i * 0.78;
      b.box(0.64, 0.1, 0.44, { x, y: -0.12, color: '#2a2440', r: 0.03 });
      b.box(0.66, 0.26, 0.5, { x, y: 0.04, color: dark(col, 0.12), top: pale(col, 0.25), r: 0.04, finish: 'gloss' });
      b.box(0.2, 0.05, 0.06, { x: x + 0.4, y: -0.12, color: '#8a84a8', r: 0.01 });
      for (let k = 0; k < 8; k++) { const c2 = TOYS[(k + i * 3) % 6]; if (i) b.sphere(0.1, { x: x - 0.2 + (k % 4) * 0.135, y: 0.2, z: k < 4 ? -0.1 : 0.1, color: c2, top: pale(c2, 0.5), finish: 'gloss', seg: 12 }); else if (k < 5) block(b, x - 0.2 + (k % 3) * 0.19, 0.14 + (k > 2 ? 0.14 : 0), k > 2 ? 0 : 0.06 * (k % 2 ? 1 : -1), 0.17, c2, k * 0.5); }
      for (const q of [-0.19, 0.19]) wheel(b, x + q, 0.11);
    });
  }));
  return g;
}
const trains: Theme = {
  music: 'dr3',
  sky: { top: '#6ab8f0', horizon: '#fff0d8', glsl: 'vec2 g=fract(s*vec2(2.4,4.)+vec2(floor(s.y*4.)*.5,0.))-.5; float st=smoothstep(.16,.13,length(g)+.05*sin(atan(g.y,g.x)*5.)); k=mix(k,vec3(1.,.95,.7),st*.6);' },
  light: { key: '#fff0d0', power: 2.3, from: [-5, 10, 4.5], up: '#fff4e4', down: '#c89a78', soft: 1.35, fill: '#b8d8ff', rim: '#ffe4b0', env: 0.48 },
  ground: {
    y: -0.42,
    colors: ['#e8b47a', '#d89a5e', '#5f9fe0', '#ffffff'],
    from: 12,
    // the floor of the playroom, with a round carpet
    glsl: `float row=p.x/.95; float id=floor(row); float z=p.y+hash(vec2(id,3.))*5.; float cut=floor(z/3.4); float h=hash(vec2(id,cut)); vec3 wood=mix(b,a,h*.8+.1); wood*=.94+.1*noise(vec2(p.x*16.,z*1.1+h*9.)); float gap=min(abs(fract(row)-.5)*-1.+.5,1.); float line=smoothstep(.0,.025,min(fract(row),1.-fract(row)))*smoothstep(.0,.008,min(fract(z/3.4),1.-fract(z/3.4))); wood*=.72+.28*line; wood+=gap*0.;
float r=length((p-vec2(0.,.1))*vec2(1.28,.82)); vec3 rug=c; float st=floor(r*2.1); rug=mod(st,3.)<1.?vec3(.36,.62,.9):mod(st,3.)<2.?vec3(.98,.82,.45):vec3(.95,.5,.52); rug*=.9+.16*noise(p*26.); vec2 q=p*1.35; vec2 o=hash2(floor(q))*.4+.3; vec2 f=fract(q)-o; float star=smoothstep(.17,.13,length(f)+.045*sin(atan(f.y,f.x)*5.+hash(floor(q))*6.)); rug=mix(rug,e,star*.6*step(.5,hash(floor(q)+2.)));
float in1=smoothstep(5.62,5.58,r); vec3 k=mix(wood*(1.-.3*smoothstep(.35,.0,r-5.6)),rug,in1); k*=1.-.34*smoothstep(.95,.1,land(p-vec2(.35,.35))); return k;`,
  },
  land: {
    edge: 0.12,
    paint(g, c) {
      const rnd = mulberry32(19);
      fillAll(g, c, '#8fdc6a');
      for (let j = 0; j < 14; j++) for (let i = -4; i < 4; i++) if ((i + j) % 2) { g.fillStyle = '#82d25e'; g.fillRect(i * 0.8, c.box.z0 + j * 0.8, 0.8, 0.8); }
      // a little road, a pond and trees, as on a playing mat
      g.strokeStyle = '#8a90a8';
      g.lineWidth = 0.42;
      g.lineCap = 'round';
      const road = () => { g.beginPath(); g.moveTo(0, 4.9); g.bezierCurveTo(-1.6, 3.9, 1.6, 2.9, 0.2, 1.7); g.bezierCurveTo(-1.4, 0.6, -1.0, -0.4, 0.3, -1.3); g.bezierCurveTo(1.6, -2.3, 0.9, -3.4, 0.3, -4.05); g.stroke(); };
      road();
      g.strokeStyle = '#ffffff';
      g.lineWidth = 0.035;
      g.setLineDash([0.14, 0.12]);
      road();
      g.setLineDash([]);
      for (const [x, z, a] of [[-1.25, 3.2, 0.62], [1.35, -3.55, 0.45]]) { g.fillStyle = '#fff2c8'; g.beginPath(); g.ellipse(x, z, a, a * 0.66, 0.3, 0, TAU); g.fill(); g.fillStyle = '#5fc4f0'; g.beginPath(); g.ellipse(x, z, a * 0.84, a * 0.5, 0.3, 0, TAU); g.fill(); }
      for (let i = 0; i < 40; i++) { const [x, z] = [lerp(-1.8, 1.8, rnd()), lerp(c.box.z0, c.box.z1, rnd())]; if (c.field(x, z) > -0.25) continue; g.fillStyle = ['#ffffff', '#ffe04a', '#ff8fb0'][i % 3]; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.257) * 0.035, z + Math.sin(k * 1.257) * 0.035, 0.024, 0, TAU); g.fill(); } }
      // the rails
      for (const m of c.def.movers ?? []) {
        if (m.kind !== 'ride') continue;
        const z = m.a[1];
        g.fillStyle = '#d8c098';
        g.fillRect(-3, z - 0.36, 6, 0.72);
        g.fillStyle = '#a8703e';
        for (let x = -3; x < 3; x += 0.26) { g.beginPath(); g.roundRect(x, z - 0.33, 0.14, 0.66, 0.03); g.fill(); }
        for (const q of [-0.25, 0.25]) { g.fillStyle = '#5a6080'; g.fillRect(-3, z + q - 0.045, 6, 0.09); g.fillStyle = '#d8deee'; g.fillRect(-3, z + q - 0.03, 6, 0.035); }
      }
    },
    side: { out: (t) => 0.18 + t * 0.05, colors: ['#ff8a5a', '#f0503a'], rows: 2, mat: { rough: 0.4 } },
  },
  rim: {
    r: 0.14,
    lift: 0.1,
    long: 1.35,
    mat: { rough: 0.3 },
    paint(g) { TOYS.slice(0, 4).forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * 32, 128, 32); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, i * 32, 128, 3); }); },
  },
  ball: '#f0384a',
  flag: '#2f8ff0',
  tee: ['#ffc22e', '#ffffff'],
  wall: 0.4,
  dust: '#f6ffd8',
  hero: [0.5, 2.5, -7.1],
  build(s) {
    const { c, rnd } = s;
    // tunnels on both sides, so the trains come from somewhere
    for (const m of c.def.movers ?? []) {
      if (m.kind !== 'ride') continue;
      for (const k of [-1, 1]) {
        const g = shadedModel((b) => {
          for (let i = 0; i < 13; i++) { const a = (i / 12) * PI; const col = TOYS[i % 6]; b.box(0.26, 0.24, 0.5, { x: 0, y: 0.18 + Math.sin(a) * 0.64, z: Math.cos(a) * 0.54, rx: -a + PI / 2, ry: 0, color: dark(col, 0.08), top: pale(col, 0.18), r: 0.03, finish: 'satin' }); }
          b.sphere(1.0, { x: k * 1.05, y: -0.05, sx: 1.05, sy: 1.02, sz: 0.98, color: '#4aa84e', top: '#a8ec80', finish: 'fabric', seg: 28 });
          for (let i = 0; i < 5; i++) { const a = i * 1.35; b.cyl(0.03, 0.04, 0.14, { x: k * 1.05 + Math.cos(a) * 0.55, y: 0.86, z: Math.sin(a) * 0.45, color: '#8a5a3a', seg: 6 }); b.cone(0.15, 0.34, { x: k * 1.05 + Math.cos(a) * 0.55, y: 1.06, z: Math.sin(a) * 0.45, color: '#2f8a4a', top: '#7fd070', seg: 10 }); }
        });
        // the black inside of the tunnel
        g.add(unlit(model((b) => b.sphere(0.6, { x: k * 0.0, y: 0.1, sx: 0.25, sy: 1.1, sz: 0.82, color: '#1a1430', seg: 20 }))));
        s.add(g, k * 2.42, -0.35, m.a[1]);
        s.take(k * 3.3, m.a[1], 1.15);
      }
    }
    // the bear sits behind the basket and likes the trains
    const bear = new THREE.Group();
    const head = new THREE.Group();
    bear.add(shadedModel((b) => {
      const o = { color: '#b8703a', top: '#f0b878', finish: 'fabric' as const };
      b.sphere(1.05, { y: 0.9, sy: 1.02, ...o, seg: 32 });
      b.sphere(0.76, { y: 0.85, z: 0.42, sy: 1.05, sz: 0.85, color: '#f4d0a0', top: '#fff0d8', finish: 'fabric', seg: 28 });
      for (const k of [-1, 1]) { b.sphere(0.46, { x: k * 0.78, y: 0.3, z: 0.75, sz: 1.15, ...o, seg: 20 }); b.sphere(0.3, { x: k * 0.82, y: 0.35, z: 1.2, sz: 0.3, color: '#ffe6c8', finish: 'fabric', seg: 16 }); b.capsule(0.27, 0.55, { x: k * 1.02, y: 1.15, z: 0.3, rz: k * 0.7, ...o }); }
      b.cyl(0.62, 0.66, 0.2, { y: 1.75, color: '#d8334a', top: '#ff7a80', finish: 'fabric', seg: 26 });
      for (const k of [-1, 1]) b.sphere(0.26, { x: k * 0.27, y: 1.66, z: 0.66, sx: 1.25, sy: 0.85, sz: 0.5, color: '#d8334a', top: '#ff7a80', finish: 'fabric', seg: 14 });
    }), head);
    head.position.y = 2.35;
    head.add(shadedModel((b) => {
      const o = { color: '#b8703a', top: '#f0b878', finish: 'fabric' as const };
      b.sphere(0.8, { sy: 0.9, ...o, seg: 30 });
      b.sphere(0.36, { y: -0.16, z: 0.64, sy: 0.8, color: '#f4d0a0', top: '#fff0d8', finish: 'fabric', seg: 20 });
      b.sphere(0.13, { y: -0.02, z: 0.96, sy: 0.75, color: '#3a2030', finish: 'gloss', seg: 14 });
      for (const k of [-1, 1]) { b.sphere(0.3, { x: k * 0.6, y: 0.56, sz: 0.6, ...o, seg: 18 }); b.sphere(0.17, { x: k * 0.6, y: 0.56, z: 0.15, sz: 0.4, color: '#ffd8b8', seg: 12 }); b.sphere(0.1, { x: k * 0.3, y: 0.14, z: 0.68, color: '#1a1026', finish: 'gloss', seg: 14 }); }
    }));
    s.add(bear, 0.75, -0.42, -6.5, -0.05, 0.78);
    s.take(0.55, -6.85, 1.5);
    s.tick((t) => { head.rotation.z = Math.sin(t * 1.1) * 0.08; head.rotation.y = Math.sin(t * 0.6) * 0.28; });
    // towers of blocks with letters
    const letterBlock = (ch: string, col: string, size: number) => { const g = new THREE.Group().add(shadedModel((b) => block(b, 0, 0, 0, size, col, 0))); const m = sign(size * 0.8, size * 0.8, (q, W) => { q.fillStyle = '#fff6e4'; q.beginPath(); q.roundRect(0, 0, W, W, W * 0.15); q.fill(); write(q, ch, W / 2, W * 0.56, W * 0.82, col); }, false, 190); m.position.set(0, size / 2, size / 2 + 0.006); g.add(m); const n = m.clone(); n.rotation.x = -PI / 2; n.position.set(0, size + 0.006, 0); g.add(n); return g; };
    for (const [x, z, y, ch, col, a] of [[2.9, 3.75, 0, 'D', 0, -0.35], [3.55, 4.1, 0, 'U', 2, 0.2], [3.2, 3.85, 0.66, 'D', 1, -0.1], [-2.95, -3.4, 0, 'L', 3, 0.35], [-3.6, -3.1, 0, 'E', 4, -0.1], [-3.25, -3.25, 0.66, 'Y', 5, 0.25], [-3.0, 4.25, 0, 'A', 2, 0.5], [3.1, -3.55, 0, 'B', 0, -0.4]] as const) { s.take(x, z, 0.5); s.add(letterBlock(ch, TOYS[col], 0.66), x, -0.42 + y, z, a); }
    // a station, a ball, a duck and pencils
    s.take(-2.2, -7.1, 1.1);
    s.add(shadedModel((b) => { b.box(1.7, 1.0, 0.9, { y: 0.5, color: '#e88a5a', top: '#ffd0a0', r: 0.05 }); b.box(2.0, 0.14, 1.2, { y: 1.07, color: '#d8334a', top: '#ff8a80', r: 0.05, finish: 'gloss' }); b.box(0.56, 0.7, 0.56, { y: 1.5, color: '#e88a5a', top: '#ffd0a0', r: 0.04 }); b.cone(0.55, 0.5, { y: 2.08, ry: PI / 4, color: '#2f6fd0', top: '#8ac0ff', seg: 4, finish: 'gloss' }); b.cyl(0.2, 0.2, 0.05, { y: 1.55, z: 0.29, rx: PI / 2, color: '#ffffff', seg: 24 }); b.box(0.025, 0.13, 0.02, { y: 1.6, z: 0.32, color: '#2a2440' }); b.box(0.1, 0.025, 0.02, { x: 0.04, y: 1.55, z: 0.32, color: '#2a2440' }); for (const x of [-0.5, 0, 0.5]) { b.box(0.3, 0.5, 0.04, { x, y: 0.45, z: 0.46, color: x ? '#bff0ff' : '#3f8a5a', r: 0.05, finish: 'gloss' }); } }), -2.2, -0.42, -7.1, 0.25, 1.05);
    const ball = s.add(shadedModel((b) => { b.sphere(0.62, { color: '#f0384a', top: '#ff8a8a', finish: 'gloss', seg: 32 }); b.torus(0.62, 0.07, { rx: 0.5, color: '#ffffff', finish: 'gloss', seg: 40 }); b.torus(0.62, 0.07, { rx: 0.5, ry: 1.2, color: '#ffc22e', finish: 'gloss', seg: 40 }); }), 3.15, 0.2, -5.3);
    s.take(3.15, -5.3, 0.8);
    s.tick((t) => { ball.rotation.z = Math.sin(t * 0.8) * 0.2; ball.position.x = 3.15 - Math.sin(t * 0.8) * 0.12; });
    s.scatter(12, 0.3, (i) => shadedModel((b) => {
      const col = TOYS[i % 6];
      if (i % 3 === 0) { b.sphere(0.26, { y: 0.22, sx: 1.25, sy: 0.85, color: '#f0b01e', top: '#fff08a', finish: 'gloss', seg: 18 }); b.sphere(0.18, { x: 0.18, y: 0.52, color: '#f0b01e', top: '#fff08a', finish: 'gloss', seg: 16 }); b.sphere(0.08, { x: 0.38, y: 0.48, sy: 0.5, color: '#ff7a1e', finish: 'gloss', seg: 10 }); for (const k of [-1, 1]) b.sphere(0.03, { x: 0.29, y: 0.57, z: k * 0.1, color: '#1a1026', finish: 'gloss', seg: 8 }); }
      else if (i % 3 === 1) { b.cyl(0.075, 0.075, 1.0, { y: 0.075, rz: PI / 2, color: col, top: pale(col, 0.3), finish: 'satin', seg: 6 }); b.cone(0.075, 0.18, { x: 0.59, y: 0.075, rz: -PI / 2, color: '#ffe0b0', seg: 6 }); b.cyl(0.078, 0.078, 0.09, { x: -0.52, y: 0.075, rz: PI / 2, color: '#ff9ab0', seg: 10 }); }
      else for (let k = 0; k < 4; k++) { b.torus(0.24 - k * 0.04, 0.075, { y: 0.07 + k * 0.13, rx: PI / 2, color: TOYS[(k + i) % 6], top: pale(TOYS[(k + i) % 6], 0.3), finish: 'gloss', seg: 22 }); if (k === 3) b.sphere(0.1, { y: 0.58, color: '#f0384a', finish: 'gloss', seg: 12 }); }
    }), { gap: 0.55, far: 2, y: -0.42 });
    // the steam of the trains
    const puffs = Array.from({ length: 10 }, () => s.add(shaded(model((b) => b.sphere(0.15, { color: '#ffffff', finish: 'satin', seg: 10 })), false)));
    s.tick((t) => puffs.forEach((p, i) => { const m = c.def.movers![i % 2]; if (m.kind !== 'ride') return; const life = (t * 0.9 + i / 10) % 1; const born = t - life * 1.1; const u = (((born / m.time + (m.phase ?? 0)) % 1) + 1) % 1; const dir = Math.sign(m.b[0] - m.a[0]); const x = m.a[0] + (m.b[0] - m.a[0]) * u + dir * 1.13; p.position.set(x, 0.85 + life * 0.8, m.a[1]); p.scale.setScalar(Math.abs(x) > 2.3 ? 0.001 : Math.sin(life * PI) * (0.5 + life)); }));
    void [rnd, halo];
    s.group.add(drift(c, s.time, { n: 40, colors: ['#fff6d0', '#ffffff'], size: 0.07, speed: 0.15, sway: 0.8, add: true, high: 3.5, low: 0 }));
  },
  // the drum of the marching band
  seat: () => shadedModel((b) => {
    b.cyl(0.86, 0.86, 0.5, { y: -0.28, color: '#c8243a', top: '#f0485a', finish: 'gloss', seg: 40 });
    for (const y of [-0.05, -0.52]) b.torus(0.86, 0.055, { y, rx: PI / 2, color: '#ffc22e', top: '#fff0a0', finish: 'gloss', seg: 40 });
    b.cyl(0.84, 0.84, 0.03, { y: -0.015, color: '#fff6e4', seg: 40 });
    for (let i = 0; i < 20; i++) { const [a, q] = [(i / 20) * TAU, ((i + 1) / 20) * TAU]; b.tube([V(Math.cos(a) * 0.89, i % 2 ? -0.07 : -0.5, Math.sin(a) * 0.89), V(Math.cos(q) * 0.89, i % 2 ? -0.5 : -0.07, Math.sin(q) * 0.89)], 0.018, { color: '#ffffff', seg: 3 }); }
  }),
  // a spinning top
  spool: (r, i, s) => {
    const g = new THREE.Group();
    const top = shadedModel((b) => {
      const [a, q] = i ? ['#2f8ff0', '#ffc22e'] : ['#f0384a', '#3fbf6a'];
      b.lathe([[0.001, 0.02], [0.05, 0.03], [r * 0.7, 0.26], [r * 1.02, 0.42], [r * 0.95, 0.5], [r * 0.3, 0.62], [0.001, 0.63]], { color: dark(a, 0.12), top: pale(a, 0.25), finish: 'gloss', seg: 32 });
      b.torus(r * 1.0, 0.035, { y: 0.43, rx: PI / 2, color: q, finish: 'gloss', seg: 32 });
      for (let k = 0; k < 8; k++) b.sphere(0.05, { x: Math.cos(k * 0.785) * r * 0.66, y: 0.565, z: Math.sin(k * 0.785) * r * 0.66, sy: 0.5, color: k % 2 ? '#ffffff' : q, finish: 'gloss', seg: 8 });
      b.cyl(0.035, 0.035, 0.24, { y: 0.74, color: '#ffe0b0', seg: 10 });
      b.sphere(0.07, { y: 0.87, color: q, finish: 'gloss', seg: 12 });
    });
    g.add(top);
    s.tick((t) => { top.rotation.set(Math.sin(t * 3) * 0.05, t * 6, Math.cos(t * 3) * 0.05); });
    return g;
  },
  mover: (_m, i) => (i ? train('#2f8ff0', ['#ffc22e', '#f0384a']) : train('#f0384a', ['#3fbf6a', '#a05fe0'])),
};

/* ================= 20. the graveyard ================= */

function pumpkin(b: B, x: number, y: number, z: number, s: number, turn = 0) {
  b.within(s, [x, y, z], (m) => {
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; m.sphere(0.25, { x: Math.cos(a) * 0.17, y: 0.26, z: Math.sin(a) * 0.17, sy: 1.05, sx: 0.85, sz: 0.85, color: '#d8540e', top: '#ffa83e', finish: 'gloss', seg: 14 }); }
    m.cyl(0.035, 0.06, 0.16, { y: 0.56, rz: 0.25, color: '#4a7a2e', top: '#8ac05a', seg: 8 });
  }, turn);
}
function grin(b: B, s = 1) {
  for (const k of [-1, 1]) b.cone(0.07 * s, 0.11 * s, { x: k * 0.14 * s, y: 0.34 * s, z: 0.385 * s, sz: 0.4, color: '#ffd23d', top: '#fff6a0', seg: 3 });
  for (let i = -3; i < 4; i++) b.box(0.065 * s, (0.06 + (i % 2 ? 0.03 : 0)) * s, 0.03 * s, { x: i * 0.055 * s, y: (0.17 + Math.abs(i) * 0.016) * s, z: (0.405 - Math.abs(i) * 0.012) * s, color: '#ffd23d', top: '#fff6a0', r: 0.008 });
}
function ghost() {
  const g = new THREE.Group();
  const [body, arms] = [new THREE.Group(), new THREE.Group()];
  body.add(
    shadedModel((b) => {
      b.lathe([[0.001, 0.52], [0.12, 0.5], [0.24, 0.38], [0.29, 0.18], [0.3, -0.05], [0.33, -0.24], [0.28, -0.22], [0.001, -0.18]].map(([x, y]) => [x, y]).reverse() as [number, number][], { color: '#c8c0f4', top: '#ffffff', finish: 'satin', seg: 30 });
      for (let i = 0; i < 9; i++) b.sphere(0.085, { x: Math.cos((i / 9) * TAU) * 0.27, y: -0.23, z: Math.sin((i / 9) * TAU) * 0.27, color: '#c8c0f4', top: '#f4f0ff', seg: 10 });
      for (const k of [-1, 1]) { b.cone(0.11, 0.2, { x: k * 0.16, y: 0.53, rz: -k * 0.3, color: '#dcd4ff', top: '#ffffff', seg: 12 }); b.sphere(0.065, { x: k * 0.1, y: 0.25, z: 0.24, sy: 1.4, color: '#20143a', finish: 'gloss', seg: 12 }); b.sphere(0.045, { x: k * 0.17, y: 0.14, z: 0.245, sy: 0.6, color: '#ffa0c8', seg: 8 }); }
      b.sphere(0.055, { y: 0.1, z: 0.275, sy: 1.3, color: '#20143a', seg: 10 });
    }),
    glow('#b0a0ff', 1.7, V(0, 0.1, 0), 0.45),
  );
  for (const k of [-1, 1]) { const a = new THREE.Group().add(shadedModel((b) => b.sphere(0.1, { x: k * 0.08, sx: 1.5, color: '#dcd4ff', top: '#ffffff', seg: 12 }))); a.position.set(k * 0.3, 0.14, 0.08); arms.add(a); }
  body.add(arms);
  g.add(body);
  return { g, body, arms };
}
const spooky: Theme = {
  music: 'dw4',
  sky: { top: '#120a3a', horizon: '#7a3fa8', glsl: 'k+=step(.9975,hash(floor(s*40.)))*smoothstep(.2,.6,h); float cl=smoothstep(.5,.75,fbm(s*vec2(1.2,3.)+t*.02)); k=mix(k,vec3(.32,.16,.5),cl*.6);' },
  light: { key: '#d8d0ff', power: 1.9, from: [5, 10, 2.5], up: '#b8a8ff', down: '#3a2a6a', soft: 1.15, fill: '#ff9a4a', rim: '#b88aff', env: 0.4 },
  ground: {
    y: -0.55,
    colors: ['#3a3f6e', '#241a4e', '#8a6ad8', '#6fd88a'],
    from: 9,
    glsl: `float n=fbm(p*1.1); vec3 k=mix(b,a,smoothstep(.28,.72,n)); k*=.78+.4*noise(p*9.); float bl=smoothstep(.76,.9,noise(p*vec2(11.,4.)+n*3.)); k+=vec3(.06,.1,.13)*bl; vec2 q=p*1.7; vec2 o=hash2(floor(q))*.5+.25; vec2 f=fract(q)-o; float h=hash(floor(q)+5.); k=mix(k,h<.5?vec3(.75,.32,.14):vec3(.6,.2,.3),smoothstep(.11,.07,length(f*vec2(1.,1.8)+.03*sin(f.yx*40.)))*step(.45,hash(floor(q))));
float mist=smoothstep(.3,.8,fbm(p*.5+vec2(t*.06,t*.02)))*.75+smoothstep(.5,.9,fbm(p*.9-vec2(t*.05,0.)))*.3; k=mix(k,c*1.15,mist*.42); k*=1.-.4*smoothstep(.95,.1,land(p+vec2(.4,-.4))); k+=e*exp(-max(d,0.)*2.4)*.13; return k;`,
  },
  land: {
    edge: 0.2,
    paint(g, c) {
      const rnd = mulberry32(20);
      fillAll(g, c, '#6a62b0');
      // old paving stones with moss between them
      for (let i = 0; i < 560; i++) {
        const [x, z] = [lerp(c.box.x0, c.box.x1, rnd()), lerp(c.box.z0, c.box.z1, rnd())];
        const r = 0.14 + rnd() * 0.17;
        g.fillStyle = mix('#8a80cc', '#aaa0e4', rnd());
        g.beginPath();
        for (let k = 0; k < 7; k++) g.lineTo(x + Math.cos((k / 7) * TAU) * r * (0.82 + rnd() * 0.3), z + Math.sin((k / 7) * TAU) * r * (0.82 + rnd() * 0.3));
        g.closePath();
        g.fill();
        g.strokeStyle = 'rgba(74,62,140,.6)';
        g.lineWidth = 0.028;
        g.stroke();
      }
      specks(g, c, rnd, 260, ['#5fb878', '#7ad08a', '#4a9a6a'], 0.02, 0.06);
      for (let i = 0; i < 20; i++) { const [x, z] = [lerp(c.box.x0, c.box.x1, rnd()), lerp(c.box.z0, c.box.z1, rnd())]; if (c.field(x, z) > -0.3) continue; g.fillStyle = ['#e8742e', '#d8503a', '#f0a83e'][i % 3]; g.save(); g.translate(x, z); g.rotate(rnd() * 6); g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 0.05 : 0.11; g.lineTo(Math.cos(k * 0.628) * r, Math.sin(k * 0.628) * r); } g.fill(); g.restore(); }
    },
    side: { out: (t, p) => 0.14 + Math.sin(p.x * 6 + p.z * 7) * 0.03 + t * 0.14, colors: ['#4a4290', '#332a70', '#221a50'], rows: 4 },
  },
  rim: {
    r: 0.145,
    lift: 0.09,
    long: 0.5,
    wob: (i) => 0.86 + Math.sin(i * 0.9) * 0.16 + Math.sin(i * 2.3) * 0.08,
    paint(g) {
      const rnd = mulberry32(6);
      g.fillStyle = '#6a4a7a';
      g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 26; i++) { g.strokeStyle = i % 2 ? '#55396a' : '#8a6a98'; g.lineWidth = 2 + rnd() * 4; const x = rnd() * 128; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 12, 40, x - 12, 88, x, 128); g.stroke(); }
    },
  },
  ball: '#7dff5a',
  flag: '#ff7a1e',
  basket: ['#4a3a6a', '#b8a0e0', '#ff8a2e'],
  tee: ['#ff7a1e', '#2a1a4a'],
  wall: 0.35,
  dust: '#d8ccff',
  hero: [1.9, 2.9, -7.0],
  build(s) {
    const { c } = s;
    s.group.add(halo(c, '#9a7aff', 0.35, 0.9, 0.35));
    // lanterns on the roots
    s.group.add(
      shadedModel((b) => along(c, 1.15, (x, y, z) => { b.box(0.17, 0.05, 0.17, { x, y: y + 0.24, z, color: '#2a2040', r: 0.01 }); b.cone(0.15, 0.12, { x, y: y + 0.5, z, ry: PI / 4, color: '#2a2040', top: '#6a5a90', seg: 4 }); for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.cyl(0.012, 0.012, 0.2, { x: x + p * 0.065, y: y + 0.35, z: z + q * 0.065, color: '#2a2040', seg: 5 }); })),
      unlit(model((b) => along(c, 1.15, (x, y, z) => b.sphere(0.07, { x, y: y + 0.34, z, sy: 1.25, color: '#ffae3a', top: '#fff4a8', seg: 10 })))),
    );
    along(c, 1.15, (x, _y, z) => void s.group.add(pool('#ff9a3a', 1.1, x, 0.05, z, 0.28)));
    // the house on the hill
    const house = new THREE.Group();
    house.add(
      shadedModel((b) => {
        const w = { color: '#4a3a78', top: '#8a78c0', finish: 'satin' as const };
        const r = { color: '#241a44', top: '#5a4a90', finish: 'satin' as const };
        b.sphere(2.2, { y: -1.1, sy: 0.72, color: '#2a2a58', top: '#56609a', seg: 30 });
        b.box(1.9, 1.4, 1.2, { y: 1.1, rz: 0.03, ...w, r: 0.03 });
        b.cone(1.35, 1.1, { y: 2.3, ry: PI / 4, sz: 0.85, ...r, seg: 4 });
        b.box(0.8, 2.3, 0.8, { x: -1.05, y: 1.55, z: 0.15, rz: -0.05, ...w, r: 0.03 });
        b.cone(0.72, 1.35, { x: -0.97, y: 3.3, z: 0.15, rz: -0.05, ry: PI / 4, ...r, seg: 4 });
        b.box(0.7, 1.5, 0.7, { x: 1.1, y: 1.3, z: 0.2, rz: 0.07, ...w, r: 0.03 });
        b.cone(0.62, 1.0, { x: 1.02, y: 2.5, z: 0.2, rz: 0.07, ry: PI / 4, ...r, seg: 4 });
        b.box(0.24, 0.7, 0.24, { x: 0.45, y: 2.7, color: '#6a4a6a', r: 0.02 });
        b.box(0.42, 0.72, 0.06, { x: 0.15, y: 0.78, z: 0.62, color: '#20123a', r: 0.03 });
        for (let i = 0; i < 4; i++) b.box(0.7 + i * 0.08, 0.08, 0.2, { x: 0.15, y: 0.4 - i * 0.09, z: 0.74 + i * 0.17, color: '#5a5088', top: '#9a90c8', r: 0.02 });
      }),
      unlit(model((b) => { for (const [x, y, z, h] of [[-1.07, 2.1, 0.57, 0.36], [-1.1, 1.3, 0.57, 0.3], [0.65, 1.3, 0.62, 0.34], [-0.3, 1.35, 0.62, 0.34], [1.1, 1.6, 0.57, 0.3], [0.1, 2.05, 0.66, 0.24]]) { b.box(0.24, h, 0.04, { x, y, z, color: '#ff9a2e', top: '#ffe87a', r: 0.03 }); } })),
      shadedModel((b) => { for (const [x, y, z, h] of [[-1.07, 2.1, 0.6, 0.36], [-1.1, 1.3, 0.6, 0.3], [0.65, 1.3, 0.65, 0.34], [-0.3, 1.35, 0.65, 0.34], [1.1, 1.6, 0.6, 0.3]]) { b.box(0.025, h, 0.02, { x, y, z, color: '#20123a' }); b.box(0.24, 0.025, 0.02, { x, y, z, color: '#20123a' }); } }, false),
      glow('#ff9a3a', 3.4, V(0, 1.4, 1.1), 0.38),
    );
    s.add(house, 2.2, -0.2, -7.0, -0.12, 0.92);
    s.take(2.2, -7.0, 2.2);
    // a moon with ears
    const moon = sign(3.6, 3.6, (g, W) => { const k = g.createRadialGradient(W / 2, W / 2, W * 0.2, W / 2, W / 2, W * 0.5); k.addColorStop(0, 'rgba(255,240,180,.55)'); k.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = k; g.fillRect(0, 0, W, W); catFace(g, W / 2, W * 0.54, W * 0.25, '#fff0b8', '#4a3a78', '#4a3a78'); g.fillStyle = 'rgba(226,190,120,.5)'; for (const [x, y, r] of [[0.38, 0.68, 0.03], [0.62, 0.7, 0.04], [0.55, 0.4, 0.025]]) { g.beginPath(); g.arc(W * x, W * y, W * r, 0, TAU); g.fill(); } });
    moon.position.set(-1.6, 2.6, -9.4);
    moon.rotation.x = -0.5;
    s.group.add(moon);
    // the graveyard in the bend, with a tree that has a face
    const names = ['R.I.P.', 'MOUSE', 'YARN', 'SOCK', 'MY DIET', 'VASE'];
    const stone = (x: number, z: number, k: number, a: number, i: number) => {
      const g = new THREE.Group().add(shadedModel((b) => { b.box(0.62, 0.62, 0.17, { y: 0.3, color: '#7a78a8', top: '#c0bee0', r: 0.03 }); b.cyl(0.31, 0.31, 0.17, { y: 0.6, rx: PI / 2, color: '#8a88b8', top: '#d0ceec', seg: 24 }); b.box(0.78, 0.12, 0.34, { y: 0.05, color: '#5a5888', top: '#9a98c4', r: 0.03 }); b.sphere(0.45, { y: -0.03, z: 0.5, sy: 0.3, sz: 1.2, color: '#3a3468', top: '#6a62a0', seg: 16 }); for (let n = 0; n < 4; n++) b.sphere(0.06, { x: -0.3 + n * 0.16, y: 0.1, z: 0.1, color: '#4a9a6a', top: '#8ae08a', seg: 8 }); }));
      const m = sign(0.56, 0.5, (q, W, H) => { write(q, names[i % 6], W / 2, H * 0.34, W * (names[i % 6].length > 5 ? 0.2 : 0.27), '#3a3060'); catFace(q, W / 2, H * 0.75, H * 0.13, '#3a3060', '#c0bee0', '#c0bee0'); }, false);
      m.position.set(0, 0.48, 0.09);
      g.add(m);
      s.add(g, x, -0.55, z, a, k);
      s.take(x, z, 0.5);
    };
    stone(0.5, 1.45, 1.05, 0.1, 0);
    stone(1.75, 1.15, 0.95, -0.12, 1);
    stone(2.65, 1.35, 1, -0.25, 4);
    stone(2.75, -0.15, 0.95, -0.2, 2);
    stone(-3.35, 2.5, 1.05, 0.35, 3);
    stone(-3.45, -1.6, 1, 0.3, 5);
    const tree = new THREE.Group();
    tree.add(
      shadedModel((b) => {
        const o = { color: '#4a3060', top: '#8a6aa0', finish: 'satin' as const };
        b.tube([V(0, 0, 0), V(0.05, 0.6, 0), V(-0.05, 1.2, 0), V(0.1, 1.7, 0)], 0.3, { ...o, seg: 18 });
        for (let i = 0; i < 6; i++) { const a = i * 1.05; b.tube([V(0, 0.15, 0), V(Math.cos(a) * 0.4, 0.05, Math.sin(a) * 0.4), V(Math.cos(a) * 0.7, -0.08, Math.sin(a) * 0.7)], 0.11, { ...o, seg: 10 }); }
        for (const [x, y, l] of [[-1, 1.35, 0.95], [1, 1.5, 1.0], [-0.6, 1.75, 0.8], [0.7, 1.85, 0.75], [0.05, 1.85, 0.7]]) { b.tube([V(0.05, y - 0.15, 0), V(x * l * 0.55, y + 0.22, 0.1), V(x * l, y + 0.15, 0.05), V(x * l * 1.18, y + 0.5, 0)], 0.1, { ...o, seg: 14 }); b.tube([V(x * l * 0.7, y + 0.2, 0.08), V(x * l * 0.85, y + 0.55, 0.15)], 0.05, { ...o, seg: 6 }); }
        b.sphere(0.06, { y: 0.78, z: 0.32, color: '#8a6aa0', seg: 8 });
      }),
      unlit(model((b) => { for (const k of [-1, 1]) b.sphere(0.085, { x: 0.02 + k * 0.14, y: 0.98, z: 0.25, sy: 1.25, sz: 0.5, color: '#b8ff5a', top: '#f0ffb0', seg: 12 }); for (let i = -2; i < 3; i++) b.sphere(0.045, { x: 0.02 + i * 0.075, y: 0.6 + Math.abs(i) * 0.03, z: 0.27, sz: 0.5, color: '#b8ff5a', seg: 8 }); })),
      glow('#b8ff5a', 1.2, V(0, 0.9, 0.4), 0.4),
    );
    s.add(tree, 1.1, -0.55, -0.2, 0, 1.0);
    s.take(1.1, -0.2, 0.9);
    s.tick((t) => (tree.rotation.z = Math.sin(t * 0.8) * 0.025));
    // pumpkins that grin
    for (const [x, z, k, a] of [[-3.0, 0.5, 1.3, 0.4], [3.3, 2.9, 1.5, -0.4], [-2.7, 4.3, 1.5, 0.3], [0.05, -5.0, 0.01, 0], [-3.2, -4.4, 1.5, 0.35], [2.9, 4.9, 1.1, -0.5], [0.3, 4.9, 1.1, 0]]) {
      if (k < 0.1) continue;
      s.take(x, z, 0.4 * k);
      s.add(new THREE.Group().add(shadedModel((b) => pumpkin(b, 0, 0, 0, 1)), unlit(model((b) => grin(b))), glow('#ffb02e', 1.5, V(0, 0.28, 0.4), 0.5)), x, -0.5, z, a, k).rotateX(-0.55);
    }
    // bats
    const bats = Array.from({ length: 7 }, (_, i) => {
      const g = new THREE.Group().add(shadedModel((b) => { b.sphere(0.1, { sy: 1.1, color: '#2a1a44', top: '#6a5090', seg: 12 }); for (const k of [-1, 1]) { b.cone(0.035, 0.1, { x: k * 0.05, y: 0.12, color: '#4a3468', seg: 6 }); b.sphere(0.022, { x: k * 0.035, y: 0.03, z: 0.095, color: '#ffd23d', seg: 6 }); } }));
      const w = [-1, 1].map((k) => { const q = new THREE.Group().add(shadedModel((b) => { b.sphere(0.17, { x: k * 0.17, sy: 0.55, sz: 0.1, color: '#3a2658', top: '#7a5aa0', seg: 12 }); b.sphere(0.11, { x: k * 0.34, y: 0.02, sy: 0.5, sz: 0.1, color: '#3a2658', top: '#7a5aa0', seg: 10 }); })); g.add(q); return q; });
      s.group.add(g);
      return { g, w, i };
    });
    s.tick((t) => bats.forEach(({ g, w, i }) => { const a = t * (0.32 + (i % 3) * 0.06) + i * 0.9; g.position.set(Math.cos(a) * (2.6 + (i % 3) * 0.5), 1.5 + Math.sin(t * 1.3 + i) * 0.3, Math.sin(a) * 4.6 - 2.4); w.forEach((q, k) => (q.rotation.z = Math.sin(t * 15 + i) * 0.7 * (k ? 1 : -1))); }));
    s.scatter(14, 0.24, (i) => shadedModel((b) => { if (i % 2) for (let k = 0; k < 4; k++) { const a = k * 1.6; b.cyl(0.035, 0.05, 0.22 + k * 0.05, { x: Math.cos(a) * 0.12, y: 0.12, z: Math.sin(a) * 0.12, color: '#d8ccf0', seg: 8 }); b.sphere(0.13, { x: Math.cos(a) * 0.12, y: 0.22 + k * 0.05, z: Math.sin(a) * 0.12, theta: [0, PI / 2], color: '#7a3fd0', top: '#c89aff', finish: 'gloss', seg: 14 }); } else for (let k = 0; k < 7; k++) b.cone(0.045, 0.42, { x: Math.cos(k * 2.4) * 0.12, y: 0.18, z: Math.sin(k * 2.4) * 0.12, rz: -Math.cos(k * 2.4) * 0.35, rx: Math.sin(k * 2.4) * 0.35, color: '#3a4a7a', top: '#7a9ac0', seg: 5 }); }), { gap: 0.3, far: 2, y: -0.55 });
    s.group.add(drift(c, s.time, { n: 80, colors: ['#b8ff8a', '#c8a8ff', '#ffb86a'], size: 0.12, speed: 0.2, sway: 0.8, add: true, high: 3.2, low: -0.4 }));
    void letters;
  },
  seat: () => {
    const g = new THREE.Group();
    g.add(shadedModel((b) => { for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; b.sphere(0.48, { x: Math.cos(a) * 0.46, y: -0.5, z: Math.sin(a) * 0.46, color: '#d8540e', top: '#ffa83e', finish: 'gloss', seg: 20 }); } b.cyl(0.74, 0.78, 0.08, { y: -0.05, color: '#e8701e', top: '#ffb85a', seg: 28 }); }), unlit(model((b) => b.within(2.1, [0, -1.12, 0], (m) => grin(m)))), glow('#ffb02e', 2.2, V(0, -0.4, 1.0), 0.45));
    return g;
  },
  mover: (_m, i, s) => {
    const k = ghost();
    s.tick((t) => { k.body.position.y = 0.06 + Math.sin(t * 2.4 + i * 2) * 0.06; k.body.rotation.z = Math.sin(t * 1.7 + i) * 0.1; k.arms.children.forEach((a, n) => (a.rotation.z = Math.sin(t * 5 + n * 2) * 0.5)); });
    k.g.rotation.y = i ? 0 : PI / 2;
    return new THREE.Group().add(k.g);
  },
};

export const THEMES_D: Theme[] = [reef, castle, nile, trains, spooky];
